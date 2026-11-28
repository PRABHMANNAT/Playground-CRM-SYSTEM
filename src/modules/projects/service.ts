import type { PrismaClient } from "@prisma/client";
import type { ProjectRole } from "@prisma/client";
import type { AppEnv } from "../../config/env.js";
import { AppError } from "../../app/errors.js";
import { isMvpBetaMode } from "../../lib/beta/policy.js";
import { enqueueProjectDashboardRefreshByProjectId } from "../../lib/dashboard/refresh.js";
import type { JobDispatcher } from "../../lib/jobs/types.js";
import {
  canProjectMemberManageTeamContext,
  canProjectMemberMutate,
  canProjectMemberUploadContext,
  canProjectMemberUseSocrates
} from "../../lib/mvp/policy.js";
import { toSlug } from "../../lib/utils/slug.js";
import { AuditService } from "../audit/service.js";
import {
  generateProjectJoinCode,
  getProjectJoinCodePrefix,
  hashProjectJoinCode
} from "./join-codes.js";

const safeProjectMemberUserSelect = {
  id: true,
  email: true,
  displayName: true,
  jobTitle: true,
  isActive: true
} as const;

export class ProjectService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly auditService: AuditService,
    private readonly jobs: JobDispatcher,
    private readonly env?: AppEnv
  ) {}

  async createProject(input: {
    orgId: string;
    actorUserId: string;
    name: string;
    description?: string | null;
    previewUrl?: string | null;
  }) {
    const slug = await this.generateUniqueProjectSlug(input.orgId, input.name);
    const project = await this.prisma.project.create({
      data: {
        orgId: input.orgId,
        name: input.name,
        slug,
        description: input.description ?? null,
        previewUrl: input.previewUrl ?? null,
        status: "active",
        createdBy: input.actorUserId,
        members: {
          create: {
            userId: input.actorUserId,
            projectRole: "manager",
            isActive: true,
            canApproveTruthChanges: true,
            truthApprovalGrantedByUserId: input.actorUserId,
            truthApprovalGrantedAt: new Date()
          }
        }
      }
    });

    await this.auditService.record({
      orgId: input.orgId,
      projectId: project.id,
      actorUserId: input.actorUserId,
      eventType: "project_created",
      entityType: "project",
      entityId: project.id,
      payload: { name: project.name }
    });

    await enqueueProjectDashboardRefreshByProjectId(this.prisma, this.jobs, project.id, "project_created", {
      skip: this.shouldSkipDashboardRefresh()
    });

    return project;
  }

  async listProjects(userId: string, orgId: string) {
    void orgId;
    return this.prisma.project.findMany({
      where: {
        members: {
          some: {
            userId,
            isActive: true
          }
        }
      },
      include: {
        members: true
      },
      orderBy: {
        createdAt: "desc"
      }
    });
  }

  async createJoinCode(
    projectId: string,
    actorUserId: string,
    input?: {
      projectRole?: ProjectRole;
      canApproveTruthChanges?: boolean;
      maxUses?: number;
      expiresAt?: Date;
    }
  ) {
    await this.ensureProjectManager(projectId, actorUserId);
    const projectRole = input?.projectRole ?? "dev";
    const canApproveTruthChanges = input?.canApproveTruthChanges ?? false;
    if (projectRole === "client" && canApproveTruthChanges) {
      throw new AppError(403, "Client invitees cannot approve internal truth changes", "client_truth_approval_forbidden");
    }
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, orgId: true, name: true }
    });

    if (!project) {
      throw new AppError(404, "Project not found", "project_not_found");
    }

    const expiresAt = input?.expiresAt ?? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const maxUses = input?.maxUses ?? 1;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = generateProjectJoinCode();
      try {
        const created = await this.prisma.projectJoinCode.create({
          data: {
            projectId,
            orgId: project.orgId,
            codeHash: hashProjectJoinCode(code),
            codePrefix: getProjectJoinCodePrefix(code),
            projectRole,
            canApproveTruthChanges,
            maxUses,
            useCount: 0,
            expiresAt,
            createdBy: actorUserId
          }
        });

        await this.auditService.record({
          orgId: project.orgId,
          projectId,
          actorUserId,
          eventType: "team_invite_created",
          entityType: "project_join_code",
          entityId: created.id,
          payload: {
            codePrefix: created.codePrefix,
            projectRole: created.projectRole,
            canApproveTruthChanges: created.canApproveTruthChanges ?? canApproveTruthChanges,
            maxUses: created.maxUses,
            expiresAt: created.expiresAt.toISOString()
          }
        });

        return {
          id: created.id,
          projectId: created.projectId,
          code,
          codePrefix: created.codePrefix,
          projectRole: created.projectRole,
          canApproveTruthChanges: created.canApproveTruthChanges ?? canApproveTruthChanges,
          maxUses: created.maxUses,
          useCount: created.useCount,
          expiresAt: created.expiresAt,
          revokedAt: created.revokedAt,
          createdAt: created.createdAt
        };
      } catch (error) {
        const maybePrismaError = error as { code?: string };
        if (maybePrismaError.code !== "P2002" || attempt === 4) {
          throw error;
        }
      }
    }

    throw new AppError(500, "Could not generate workspace join code", "join_code_generation_failed");
  }

  async listJoinCodes(projectId: string, actorUserId: string) {
    await this.ensureProjectManager(projectId, actorUserId);
    return this.prisma.projectJoinCode.findMany({
      where: { projectId },
      select: {
        id: true,
        projectId: true,
        codePrefix: true,
        projectRole: true,
        canApproveTruthChanges: true,
        maxUses: true,
        useCount: true,
        expiresAt: true,
        revokedAt: true,
        createdAt: true
      },
      orderBy: { createdAt: "desc" }
    });
  }

  async revokeJoinCode(projectId: string, codeId: string, actorUserId: string) {
    await this.ensureProjectManager(projectId, actorUserId);
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { orgId: true }
    });
    if (!project) {
      throw new AppError(404, "Project not found", "project_not_found");
    }

    const updated = await this.prisma.projectJoinCode.updateMany({
      where: { id: codeId, projectId, revokedAt: null },
      data: { revokedAt: new Date(), revokedBy: actorUserId }
    });

    if (updated.count !== 1) {
      throw new AppError(404, "Workspace join code not found", "join_code_not_found");
    }

    const code = await this.prisma.projectJoinCode.findFirst({
      where: { id: codeId, projectId },
      select: {
        id: true,
        projectId: true,
        codePrefix: true,
        projectRole: true,
        canApproveTruthChanges: true,
        maxUses: true,
        useCount: true,
        expiresAt: true,
        revokedAt: true,
        createdAt: true
      }
    });

    await this.auditService.record({
      orgId: project.orgId,
      projectId,
      actorUserId,
      eventType: "team_invite_revoked",
      entityType: "project_join_code",
      entityId: codeId,
      payload: { codePrefix: code?.codePrefix ?? null }
    });

    return code;
  }

  async getProject(projectId: string, userId: string) {
    await this.ensureProjectAccess(projectId, userId);
    return this.prisma.project.findUniqueOrThrow({
      where: { id: projectId }
    });
  }

  async getMembers(projectId: string, userId: string) {
    await this.ensureProjectAccess(projectId, userId);
    const members = await this.prisma.projectMember.findMany({
      where: {
        projectId,
        isActive: true
      },
      include: {
        user: {
          select: safeProjectMemberUserSelect
        },
        responsibilities: {
          where: { deletedAt: null,
            status: { in: ["open", "in_progress", "blocked"] }
          },
          select: {
            area: true,
            status: true
          }
        }
      }
    });

    const headcount = members.length;
    const roleSummary = members.reduce<Record<string, number>>((accumulator, member) => {
      accumulator[member.projectRole] = (accumulator[member.projectRole] ?? 0) + 1;
      return accumulator;
    }, {});

    return {
      members: members.map((member) => this.toProjectMemberDto(member)),
      summary: {
        headcount,
        roleSummary
      }
    };
  }

  async addMember(
    projectId: string,
    actorUserId: string,
    input: {
      email: string;
      projectRole: ProjectRole;
      roleInProject?: string | null;
      allocationPercent?: number | null;
      weeklyCapacityHours?: number | null;
    }
  ) {
    await this.ensureProjectManager(projectId, actorUserId);
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, orgId: true }
    });

    if (!project) {
      throw new AppError(404, "Project not found", "project_not_found");
    }

    const user = await this.prisma.user.findFirst({
      where: {
        orgId: project.orgId,
        email: input.email.trim().toLowerCase(),
        isActive: true
      }
    });

    if (!user) {
      throw new AppError(404, "User not found in organization", "project_member_user_not_found");
    }

    const existing = await this.prisma.projectMember.findFirst({
      where: {
        projectId,
        userId: user.id
      }
    });

    const member = await this.prisma.projectMember.upsert({
      where: {
        projectId_userId: {
          projectId,
          userId: user.id
        }
      },
      create: {
        projectId,
        userId: user.id,
        projectRole: input.projectRole,
        roleInProject: input.roleInProject ?? null,
        allocationPercent: input.allocationPercent ?? null,
        weeklyCapacityHours: input.weeklyCapacityHours ?? null,
        isActive: true
      },
      update: {
        projectRole: input.projectRole,
        roleInProject: input.roleInProject ?? null,
        allocationPercent: input.allocationPercent ?? null,
        weeklyCapacityHours: input.weeklyCapacityHours ?? null,
        isActive: true
      },
      include: {
        user: {
          select: safeProjectMemberUserSelect
        }
      }
    });

    await this.auditService.record({
      orgId: project.orgId,
      projectId,
      actorUserId,
      eventType:
        existing?.isActive === false
          ? "team_member_joined"
          : existing
            ? "team_member_role_updated"
            : "team_member_joined",
      entityType: "project_member",
      entityId: member.id,
      payload: {
        userId: user.id,
        projectRole: member.projectRole,
        roleInProject: member.roleInProject,
        allocationPercent: member.allocationPercent,
        weeklyCapacityHours: member.weeklyCapacityHours
      }
    });

    await enqueueProjectDashboardRefreshByProjectId(this.prisma, this.jobs, projectId, "project_member_changed", {
      skip: this.shouldSkipDashboardRefresh()
    });

    return this.toProjectMemberDto(member);
  }

  async updateMember(
    projectId: string,
    memberId: string,
    actorUserId: string,
    input: {
      projectRole?: ProjectRole;
      roleInProject?: string | null;
      allocationPercent?: number | null;
      weeklyCapacityHours?: number | null;
      isActive?: boolean;
    }
  ) {
    await this.ensureProjectManager(projectId, actorUserId);

    const existing = await this.prisma.projectMember.findFirst({
      where: {
        id: memberId,
        projectId
      },
      include: {
        project: { select: { orgId: true } },
        user: true
      }
    });

    if (!existing) {
      throw new AppError(404, "Project member not found", "project_member_not_found");
    }

    const nextRole = input.projectRole ?? existing.projectRole;
    const nextIsActive = input.isActive ?? existing.isActive;
    if (existing.projectRole === "manager" && existing.isActive && (nextRole !== "manager" || !nextIsActive)) {
      const otherManagerCount = await this.prisma.projectMember.count({
        where: {
          projectId,
          id: { not: memberId },
          projectRole: "manager",
          isActive: true
        }
      });

      if (otherManagerCount === 0) {
        throw new AppError(409, "Project must keep at least one active manager", "project_final_manager_required");
      }
    }
    const existingApprover =
      existing.isActive &&
      existing.projectRole !== "client" &&
      (existing.projectRole === "manager" || existing.canApproveTruthChanges);
    const nextApprover =
      nextIsActive &&
      nextRole !== "client" &&
      (nextRole === "manager" || existing.canApproveTruthChanges);
    if (existingApprover && !nextApprover) {
      await this.ensureOtherTruthApproverExists(projectId, memberId);
    }

    const data: {
      projectRole?: ProjectRole;
      roleInProject?: string | null;
      allocationPercent?: number | null;
      weeklyCapacityHours?: number | null;
      isActive?: boolean;
      canApproveTruthChanges?: boolean;
      truthApprovalRevokedByUserId?: string | null;
      truthApprovalRevokedAt?: Date | null;
    } = {};

    if (input.projectRole !== undefined) data.projectRole = input.projectRole;
    if (input.roleInProject !== undefined) data.roleInProject = input.roleInProject;
    if (input.allocationPercent !== undefined) data.allocationPercent = input.allocationPercent;
    if (input.weeklyCapacityHours !== undefined) data.weeklyCapacityHours = input.weeklyCapacityHours;
    if (input.isActive !== undefined) data.isActive = input.isActive;
    if (nextRole === "client") {
      data.canApproveTruthChanges = false;
      data.truthApprovalRevokedByUserId = actorUserId;
      data.truthApprovalRevokedAt = new Date();
    }

    const member = await this.prisma.projectMember.update({
      where: { id: memberId },
      data,
      include: {
        user: {
          select: safeProjectMemberUserSelect
        }
      }
    });

    const eventType =
      existing.isActive === false && member.isActive
        ? "team_member_role_updated"
        : member.isActive === false
          ? "team_member_role_updated"
          : "team_member_role_updated";

    await this.auditService.record({
      orgId: existing.project.orgId,
      projectId,
      actorUserId,
      eventType,
      entityType: "project_member",
      entityId: member.id,
      payload: {
        userId: member.userId,
        projectRole: member.projectRole,
        roleInProject: member.roleInProject,
        allocationPercent: member.allocationPercent,
        weeklyCapacityHours: member.weeklyCapacityHours,
        isActive: member.isActive
      }
    });

    await enqueueProjectDashboardRefreshByProjectId(this.prisma, this.jobs, projectId, "project_member_changed", {
      skip: this.shouldSkipDashboardRefresh()
    });

    return this.toProjectMemberDto(member);
  }

  async ensureProjectAccess(projectId: string, userId: string) {
    const member = await this.prisma.projectMember.findFirst({
      where: {
        projectId,
        userId,
        isActive: true
      },
      include: {
        user: {
          select: {
            workspaceRoleDefault: true
          }
        }
      }
    });

    if (!member) {
      throw new AppError(403, "Project access denied", "project_access_denied");
    }

    return member;
  }

  async ensureProjectManager(projectId: string, userId: string) {
    const member = await this.ensureProjectAccess(projectId, userId);
    if (member.projectRole !== "manager") {
      throw new AppError(403, "Manager access required", "manager_access_required");
    }

    return member;
  }

  async ensureProjectTruthApprover(projectId: string, userId: string) {
    const member = await this.ensureProjectAccess(projectId, userId);
    if (member.projectRole === "manager") {
      return {
        member,
        authority: "manager" as const,
        delegatedApproverGrantId: null
      };
    }

    if (member.projectRole !== "client" && member.canApproveTruthChanges) {
      return {
        member,
        authority: "delegated_truth_approver" as const,
        delegatedApproverGrantId: member.id
      };
    }

    throw new AppError(403, "Truth approval authority required", "truth_approver_required");
  }

  async ensureCanManageTruthApprovers(projectId: string, userId: string) {
    return this.ensureProjectManager(projectId, userId);
  }

  async listTruthApprovers(projectId: string, actorUserId: string) {
    await this.ensureProjectAccess(projectId, actorUserId);
    const members = await this.prisma.projectMember.findMany({
      where: {
        projectId,
        isActive: true,
        OR: [{ projectRole: "manager" }, { canApproveTruthChanges: true }]
      },
      include: {
        user: {
          select: safeProjectMemberUserSelect
        },
        responsibilities: {
          where: { deletedAt: null,
            status: { in: ["open", "in_progress", "blocked"] }
          },
          select: {
            area: true,
            status: true
          }
        }
      },
      orderBy: [{ projectRole: "asc" }, { joinedAt: "asc" }]
    });

    return members.map((member) => this.toProjectMemberDto(member));
  }

  async grantTruthApprover(projectId: string, actorUserId: string, memberId: string) {
    await this.ensureCanManageTruthApprovers(projectId, actorUserId);
    const existing = await this.prisma.projectMember.findFirst({
      where: { id: memberId, projectId },
      include: {
        project: { select: { orgId: true } },
        user: { select: safeProjectMemberUserSelect }
      }
    });
    if (!existing) {
      throw new AppError(404, "Project member not found", "project_member_not_found");
    }
    if (!existing.isActive) {
      throw new AppError(409, "Inactive project members cannot approve truth changes", "truth_approver_member_inactive");
    }
    if (existing.projectRole === "client") {
      throw new AppError(403, "Client members cannot approve internal truth changes", "client_truth_approval_forbidden");
    }

    const member = await this.prisma.projectMember.update({
      where: { id: memberId },
      data: {
        canApproveTruthChanges: true,
        truthApprovalGrantedByUserId: actorUserId,
        truthApprovalGrantedAt: new Date(),
        truthApprovalRevokedByUserId: null,
        truthApprovalRevokedAt: null
      },
      include: {
        user: { select: safeProjectMemberUserSelect },
        responsibilities: {
          where: { deletedAt: null,
            status: { in: ["open", "in_progress", "blocked"] }
          },
          select: {
            area: true,
            status: true
          }
        }
      }
    });

    await this.auditService.record({
      orgId: existing.project.orgId,
      projectId,
      actorUserId,
      eventType: "truth_approval_granted",
      entityType: "project_member",
      entityId: member.id,
      payload: {
        memberId: member.id,
        userId: member.userId,
        projectRole: member.projectRole
      }
    });

    return this.toProjectMemberDto(member);
  }

  async revokeTruthApprover(projectId: string, actorUserId: string, memberId: string) {
    await this.ensureCanManageTruthApprovers(projectId, actorUserId);
    const existing = await this.prisma.projectMember.findFirst({
      where: { id: memberId, projectId },
      include: {
        project: { select: { orgId: true } },
        user: { select: safeProjectMemberUserSelect }
      }
    });
    if (!existing) {
      throw new AppError(404, "Project member not found", "project_member_not_found");
    }
    if (existing.isActive && existing.projectRole !== "client" && existing.canApproveTruthChanges) {
      await this.ensureOtherTruthApproverExists(projectId, memberId);
    }

    const member = await this.prisma.projectMember.update({
      where: { id: memberId },
      data: {
        canApproveTruthChanges: false,
        truthApprovalRevokedByUserId: actorUserId,
        truthApprovalRevokedAt: new Date()
      },
      include: {
        user: { select: safeProjectMemberUserSelect },
        responsibilities: {
          where: { deletedAt: null,
            status: { in: ["open", "in_progress", "blocked"] }
          },
          select: {
            area: true,
            status: true
          }
        }
      }
    });

    await this.auditService.record({
      orgId: existing.project.orgId,
      projectId,
      actorUserId,
      eventType: "truth_approval_revoked",
      entityType: "project_member",
      entityId: member.id,
      payload: {
        memberId: member.id,
        userId: member.userId,
        projectRole: member.projectRole
      }
    });

    return this.toProjectMemberDto(member);
  }

  async ensureProjectMemberCanMutate(projectId: string, userId: string, _action = "mutate_project") {
    const member = await this.ensureProjectAccess(projectId, userId);
    if (!canProjectMemberMutate(this.env, this.toPolicyMembership(member))) {
      throw new AppError(403, "Manager access required", "manager_access_required");
    }
    return member;
  }

  async ensureProjectMemberCanUploadContext(projectId: string, userId: string) {
    const member = await this.ensureProjectAccess(projectId, userId);
    if (!canProjectMemberUploadContext(this.env, this.toPolicyMembership(member))) {
      throw new AppError(403, "Manager access required", "manager_access_required");
    }
    return member;
  }

  async ensureProjectMemberCanUseSocrates(projectId: string, userId: string) {
    const member = await this.ensureProjectAccess(projectId, userId);
    if (!canProjectMemberUseSocrates(this.env, this.toPolicyMembership(member))) {
      throw new AppError(403, "Project access denied", "project_access_denied");
    }
    return member;
  }

  async ensureProjectMemberCanManageTeamContext(projectId: string, userId: string) {
    const member = await this.ensureProjectAccess(projectId, userId);
    if (!canProjectMemberManageTeamContext(this.env, this.toPolicyMembership(member))) {
      throw new AppError(403, "Manager access required", "manager_access_required");
    }
    return member;
  }

  async ensureProjectMemberCanViewProjectAudit(projectId: string, userId: string) {
    return this.ensureProjectMemberCanManageTeamContext(projectId, userId);
  }

  private async generateUniqueProjectSlug(orgId: string, name: string) {
    const baseSlug = toSlug(name);
    let candidate = baseSlug;
    let suffix = 1;

    while (true) {
      const existing = await this.prisma.project.findFirst({
        where: {
          orgId,
          slug: candidate
        },
        select: {
          id: true
        }
      });

      if (!existing) {
        return candidate;
      }

      suffix += 1;
      candidate = `${baseSlug}-${suffix}`;
    }
  }

  private shouldSkipDashboardRefresh() {
    return this.env ? isMvpBetaMode(this.env) : false;
  }

  private async ensureOtherTruthApproverExists(projectId: string, excludingMemberId: string) {
    const otherApproverCount = await this.prisma.projectMember.count({
      where: {
        projectId,
        id: { not: excludingMemberId },
        isActive: true,
        projectRole: { not: "client" },
        OR: [{ projectRole: "manager" }, { canApproveTruthChanges: true }]
      }
    });

    if (otherApproverCount === 0) {
      throw new AppError(409, "Project must keep at least one active truth approver", "project_final_truth_approver_required");
    }
  }

  private toPolicyMembership(member: {
    projectRole: ProjectRole;
    isActive?: boolean | null;
    user?: {
      workspaceRoleDefault?: "manager" | "dev" | "client" | null;
    } | null;
  }) {
    return {
      projectRole: member.projectRole,
      isActive: member.isActive ?? true,
      workspaceRoleDefault: member.user?.workspaceRoleDefault ?? null
    };
  }

  private toProjectMemberDto(member: {
    id: string;
    projectId: string;
    userId: string;
    projectRole: ProjectRole;
    roleInProject?: string | null;
    allocationPercent?: number | null;
    weeklyCapacityHours?: number | null;
    canApproveTruthChanges?: boolean;
    truthApprovalGrantedByUserId?: string | null;
    truthApprovalGrantedAt?: Date | null;
    truthApprovalRevokedByUserId?: string | null;
    truthApprovalRevokedAt?: Date | null;
    isActive: boolean;
    joinedAt?: Date;
    updatedAt?: Date;
    responsibilities?: Array<{
      area: string;
      status: string;
    }>;
    user?: {
      id: string;
      email: string;
      displayName: string;
      jobTitle?: string | null;
      isActive: boolean;
    } | null;
  }) {
    return {
      id: member.id,
      projectId: member.projectId,
      userId: member.userId,
      projectRole: member.projectRole,
      roleInProject: member.roleInProject ?? null,
      allocationPercent: member.allocationPercent ?? null,
      weeklyCapacityHours: member.weeklyCapacityHours ?? null,
      canApproveTruthChanges: member.projectRole === "manager" || Boolean(member.canApproveTruthChanges),
      truthApprovalGrantedByUserId: member.truthApprovalGrantedByUserId ?? null,
      truthApprovalGrantedAt: member.truthApprovalGrantedAt ?? null,
      truthApprovalRevokedByUserId: member.truthApprovalRevokedByUserId ?? null,
      truthApprovalRevokedAt: member.truthApprovalRevokedAt ?? null,
      isActive: member.isActive,
      joinedAt: member.joinedAt,
      updatedAt: member.updatedAt,
      activeResponsibilitiesCount: member.responsibilities?.length ?? 0,
      blockedResponsibilitiesCount:
        member.responsibilities?.filter((responsibility) => responsibility.status === "blocked").length ?? 0,
      primaryResponsibilityAreas: this.primaryResponsibilityAreas(member.responsibilities ?? []),
      user: member.user
        ? {
            id: member.user.id,
            email: member.user.email,
            displayName: member.user.displayName,
            jobTitle: member.user.jobTitle ?? null,
            isActive: member.user.isActive
          }
        : null
    };
  }

  private primaryResponsibilityAreas(responsibilities: Array<{ area: string }>) {
    return Object.entries(
      responsibilities.reduce<Record<string, number>>((accumulator, responsibility) => {
        accumulator[responsibility.area] = (accumulator[responsibility.area] ?? 0) + 1;
        return accumulator;
      }, {})
    )
      .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
      .slice(0, 3)
      .map(([area]) => area);
  }
}
