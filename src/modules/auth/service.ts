import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import type { PrismaClient, WorkspaceRoleDefault } from "@prisma/client";
import { AppError } from "../../app/errors.js";
import type { AppEnv } from "../../config/env.js";
import { hashToken, type JwtUser, type TypedJwtUser } from "../../lib/auth/jwt.js";
import { hashPassword, verifyPassword } from "../../lib/auth/password.js";
import { toSlug } from "../../lib/utils/slug.js";
import { AuditService } from "../audit/service.js";
import { hashProjectJoinCode, normalizeProjectJoinCode } from "../projects/join-codes.js";
import { publicAuthUser, publicProfile, profileSchema } from "./profiles.js";

export class AuthService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly env: AppEnv,
    private readonly auditService: AuditService
  ) {}

  async signup(input: {
    orgName: string;
    email: string;
    password: string;
    displayName: string;
  }) {
    const email = normalizeEmail(input.email);
    this.assertSignupAllowed(email);

    const existing = await this.prisma.user.findFirst({
      where: {
        email
      }
    });

    if (existing) {
      throw new AppError(409, "User already exists", "user_exists");
    }

    const organization = await this.prisma.organization.create({
      data: {
        name: input.orgName,
        slug: toSlug(input.orgName)
      }
    });

    const passwordHash = await hashPassword(input.password, this.env.PASSWORD_HASH_COST);

    const user = await this.prisma.user.create({
      data: {
        orgId: organization.id,
        email,
        passwordHash,
        displayName: input.displayName,
        globalRole: "owner",
        workspaceRoleDefault: "manager"
      }
    });

    await this.auditService.record({
      orgId: organization.id,
      actorUserId: user.id,
      eventType: "user_signed_up",
      entityType: "user",
      entityId: user.id,
      payload: { email: user.email }
    });

    const tokens = await this.issueTokens({
      userId: user.id,
      orgId: organization.id,
      workspaceRoleDefault: "manager",
      globalRole: "owner"
    });

    return {
      organization,
      user,
      ...tokens
    };
  }

  async login(input: { email: string; password: string }) {
    const email = normalizeEmail(input.email);
    const users = await this.prisma.user.findMany({
      where: {
        OR: [{ email }, { username: email }],
        isActive: true
      }
    });

    if (users.length !== 1) {
      throw new AppError(401, "Invalid credentials", "invalid_credentials");
    }

    const user = users[0];
    if (!user.passwordHash) {
      throw new AppError(401, "Invalid credentials", "invalid_credentials");
    }

    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, "Invalid credentials", "invalid_credentials");
    }

    const tokens = await this.issueTokens({
      userId: user.id,
      orgId: user.orgId,
      workspaceRoleDefault: user.workspaceRoleDefault as WorkspaceRoleDefault,
      globalRole: user.globalRole,
      sessionVersion: user.sessionVersion
    });

    return { user, ...tokens };
  }

  async joinWorkspace(input: { email: string; code: string }) {
    const email = normalizeEmail(input.email);
    const normalizedCode = normalizeProjectJoinCode(input.code);
    const now = new Date();
    const joinCode = await this.prisma.projectJoinCode.findUnique({
      where: { codeHash: hashProjectJoinCode(normalizedCode) },
      include: {
        project: {
          select: {
            id: true,
            orgId: true,
            name: true
          }
        }
      }
    });

    if (
      !joinCode ||
      joinCode.revokedAt ||
      joinCode.expiresAt <= now ||
      joinCode.useCount >= joinCode.maxUses
    ) {
      throw new AppError(410, "Workspace invite code is expired, revoked, or already used", "join_code_unavailable");
    }
    if (joinCode.projectRole === "client" && joinCode.canApproveTruthChanges) {
      throw new AppError(403, "Client invitees cannot approve internal truth changes", "client_truth_approval_forbidden");
    }
    const canApproveTruthChanges = Boolean(joinCode.canApproveTruthChanges);

    const users = await this.prisma.user.findMany({
      where: {
        email,
        isActive: true
      }
    });

    if (users.length > 1) {
      throw new AppError(401, "Invalid credentials", "invalid_credentials");
    }

    let user = users[0] ?? null;

    user = await this.prisma.$transaction(async (tx) => {
      const consumed = await tx.projectJoinCode.updateMany({
        where: {
          id: joinCode.id,
          revokedAt: null,
          expiresAt: { gt: new Date() },
          useCount: { lt: joinCode.maxUses }
        },
        data: { useCount: { increment: 1 } }
      });

      if (consumed.count !== 1) {
        throw new AppError(410, "Workspace invite code is expired, revoked, or already used", "join_code_unavailable");
      }

      const nextUser =
        user ??
        (await tx.user.create({
          data: {
            orgId: joinCode.orgId,
            email,
            passwordHash: null,
            displayName: displayNameFromEmail(email),
            globalRole: "member",
            workspaceRoleDefault: "dev"
          }
        }));

      await tx.projectMember.upsert({
        where: {
          projectId_userId: {
            projectId: joinCode.projectId,
            userId: nextUser.id
          }
        },
        create: {
          projectId: joinCode.projectId,
          userId: nextUser.id,
          projectRole: joinCode.projectRole,
          canApproveTruthChanges,
          truthApprovalGrantedByUserId: canApproveTruthChanges ? joinCode.createdBy : null,
          truthApprovalGrantedAt: canApproveTruthChanges ? new Date() : null,
          isActive: true,
          roleInProject: "Beta teammate"
        },
        update: {
          projectRole: joinCode.projectRole,
          canApproveTruthChanges,
          truthApprovalGrantedByUserId: canApproveTruthChanges ? joinCode.createdBy : null,
          truthApprovalGrantedAt: canApproveTruthChanges ? new Date() : null,
          truthApprovalRevokedByUserId: null,
          truthApprovalRevokedAt: null,
          isActive: true
        }
      });

      return nextUser;
    });

    await this.auditService.record({
      orgId: joinCode.orgId,
      projectId: joinCode.projectId,
      actorUserId: user.id,
      eventType: "team_member_joined",
      entityType: "project_join_code",
      entityId: joinCode.id,
      payload: {
        userId: user.id,
        projectRole: joinCode.projectRole,
        canApproveTruthChanges
      }
    });

    const tokens = await this.issueTokens({
      userId: user.id,
      orgId: user.orgId,
      workspaceRoleDefault: user.workspaceRoleDefault as WorkspaceRoleDefault,
      globalRole: user.globalRole,
      sessionVersion: user.sessionVersion
    });

    return { user, ...tokens };
  }

  async refresh(refreshToken: string) {
    let payload: TypedJwtUser;
    try {
      payload = jwt.verify(refreshToken, this.env.JWT_REFRESH_SECRET) as TypedJwtUser;
    } catch {
      throw new AppError(401, "Invalid refresh token", "refresh_invalid");
    }
    if (payload.typ !== "refresh") {
      throw new AppError(401, "Invalid refresh token", "refresh_invalid");
    }
    const tokenHash = hashToken(refreshToken);
    const record = await this.prisma.refreshToken.findFirst({
      where: {
        tokenHash
      }
    });

    if (!record || record.revokedAt || record.expiresAt < new Date()) {
      throw new AppError(401, "Refresh token expired", "refresh_expired");
    }
    if (record.userId !== payload.userId || record.orgId !== payload.orgId) {
      throw new AppError(401, "Invalid refresh token", "refresh_invalid");
    }

    return this.prisma.$transaction(async (tx) => {
      const rotated = await tx.refreshToken.updateMany({
        where: { id: record.id, revokedAt: null },
        data: { revokedAt: new Date() }
      });
      if (rotated.count !== 1) {
        throw new AppError(401, "Invalid refresh token", "refresh_reused");
      }

      const user = await tx.user.findFirst({
        where: { id: record.userId, orgId: record.orgId, isActive: true }
      });
      if (!user) {
        throw new AppError(401, "Refresh token user is inactive", "refresh_user_inactive");
      }
      if ((payload.sessionVersion ?? 0) !== user.sessionVersion) {
        throw new AppError(401, "Session expired. Sign in again", "session_expired");
      }

      return this.issueTokens({
        userId: user.id,
        orgId: user.orgId,
        workspaceRoleDefault: user.workspaceRoleDefault as WorkspaceRoleDefault,
        globalRole: user.globalRole,
        sessionVersion: user.sessionVersion
      }, tx);
    });
  }

  async logout(refreshToken: string) {
    const tokenHash = hashToken(refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash },
      data: { revokedAt: new Date() }
    });
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, isActive: true }
    });

    if (!user) {
      throw new AppError(404, "User not found", "user_not_found");
    }

    return { ...publicAuthUser(user), createdAt: user.createdAt };
  }

  async directory(userId: string) {
    const actor = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    return (await this.prisma.user.findMany({ where: { orgId: actor.orgId, isActive: true, workspaceRoleDefault: { not: "client" } }, orderBy: { createdAt: "asc" } })).map(publicProfile);
  }

  async updateProfile(userId: string, input: unknown) {
    const { username, displayName, ...profile } = profileSchema.parse(input);
    try {
      await this.prisma.user.update({ where: { id: userId }, data: { username, displayName, profileJson: profile } });
    } catch (error) {
      if ((error as { code?: string }).code === "P2002") throw new AppError(409, "This username is already in use", "username_in_use");
      throw error;
    }
    return this.getMe(userId);
  }

  async changePassword(userId: string, current: string, next: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.passwordHash || !await verifyPassword(current, user.passwordHash)) throw new AppError(401, "Current password is incorrect", "invalid_credentials");
    if (current === next) throw new AppError(422, "Choose a different password", "password_unchanged");
    if (next.length < 12 || Buffer.byteLength(next, "utf8") > 72) throw new AppError(422, "Use at least 12 characters and at most 72 UTF-8 bytes", "password_length");
    const passwordHash = await hashPassword(next, this.env.PASSWORD_HASH_COST);
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { passwordHash, sessionVersion: { increment: 1 } } });
      await tx.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
    });
    return { ok: true };
  }

  private async issueTokens(user: JwtUser, store: Pick<PrismaClient, "refreshToken"> = this.prisma) {
    const accessToken = jwt.sign({ ...user, typ: "access" } satisfies TypedJwtUser<"access">, this.env.JWT_ACCESS_SECRET, {
      expiresIn: this.env.JWT_ACCESS_TTL as jwt.SignOptions["expiresIn"]
    });
    const refreshToken = jwt.sign({ ...user, typ: "refresh" } satisfies TypedJwtUser<"refresh">, this.env.JWT_REFRESH_SECRET, {
      jwtid: randomUUID(),
      expiresIn: this.env.JWT_REFRESH_TTL as jwt.SignOptions["expiresIn"]
    });

    const decoded = jwt.decode(refreshToken) as { exp?: number } | null;
    await store.refreshToken.create({
      data: {
        userId: user.userId,
        orgId: user.orgId,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date((decoded?.exp ?? 0) * 1000)
      }
    });

    return { accessToken, refreshToken };
  }

  private assertSignupAllowed(email: string) {
    if (this.env.SIGNUP_MODE === "disabled") {
      throw new AppError(403, "Public signup is disabled", "signup_disabled");
    }

    if (this.env.SIGNUP_MODE !== "invite_only") {
      return;
    }

    const allowedDomains = this.env.SIGNUP_ALLOWED_EMAIL_DOMAINS.split(",")
      .map((domain) => domain.trim().toLowerCase())
      .filter(Boolean);
    const emailDomain = email.split("@").pop()?.toLowerCase() ?? "";
    if (!emailDomain || !allowedDomains.includes(emailDomain)) {
      throw new AppError(403, "Signup requires an invitation or approved email domain", "signup_invite_required");
    }
  }
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function displayNameFromEmail(email: string) {
  const localPart = email.split("@")[0]?.trim();
  return localPart && localPart.length >= 2 ? localPart : "Beta teammate";
}
