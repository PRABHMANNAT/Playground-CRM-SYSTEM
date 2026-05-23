import { describe, expect, it, vi } from "vitest";
import { AppError } from "../src/app/errors.js";
import { ChangeProposalService } from "../src/modules/changes/service.js";

describe("ChangeProposalService", () => {
  it("blocks users without truth-approval authority before accepting authoritative truth changes", async () => {
    const prisma = {
      project: {
        findUniqueOrThrow: vi.fn()
      },
      specChangeProposal: {
        findFirstOrThrow: vi.fn()
      }
    } as any;
    const projectService = {
      ensureProjectTruthApprover: vi.fn().mockRejectedValue(new AppError(403, "Truth approval authority required", "truth_approver_required")),
      ensureProjectManager: vi.fn().mockRejectedValue(new AppError(403, "Manager required", "manager_access_required")),
      ensureProjectAccess: vi.fn()
    };
    const brainService = {
      generateProductBrain: vi.fn()
    };

    const service = new ChangeProposalService(
      prisma,
      { enqueue: vi.fn() } as any,
      projectService as any,
      brainService as any,
      { record: vi.fn() } as any
    );

    await expect(service.accept("project-1", "proposal-1", "dev-1")).rejects.toMatchObject({
      code: "truth_approver_required",
      statusCode: 403
    });
    expect(prisma.specChangeProposal.findFirstOrThrow).not.toHaveBeenCalled();
    expect(brainService.generateProductBrain).not.toHaveBeenCalled();
  });

  it("rejects proposal creation when linked targets do not belong to the project", async () => {
    const prisma = {
      project: {
        findUniqueOrThrow: vi.fn().mockResolvedValue({ id: "project-1", orgId: "org-1" })
      },
      documentSection: {
        count: vi.fn().mockResolvedValue(0)
      },
      brainNode: {
        count: vi.fn().mockResolvedValue(1)
      },
      communicationMessage: {
        count: vi.fn().mockResolvedValue(1)
      }
    } as any;

    const service = new ChangeProposalService(
      prisma,
      { enqueue: vi.fn() } as any,
      { ensureProjectManager: vi.fn().mockResolvedValue(undefined), ensureProjectTruthApprover: vi.fn().mockResolvedValue({ authority: "manager", delegatedApproverGrantId: null }), ensureProjectAccess: vi.fn() } as any,
      {} as any,
      { record: vi.fn() } as any
    );

    await expect(
      service.create("project-1", "manager-1", {
        title: "Change payments copy",
        summary: "Update the CTA wording",
        proposalType: "clarification",
        affectedDocumentSectionIds: ["sec-1"],
        affectedBrainNodeIds: ["node-1"],
        communicationMessageIds: ["msg-1"],
        externalEvidenceRefs: []
      })
    ).rejects.toMatchObject({
      code: "invalid_document_section_links",
      statusCode: 422
    });
  });

  it("creates a decision record and enqueues application when accepting a decision change", async () => {
    const enqueue = vi.fn().mockResolvedValue(undefined);
    const tx = {
      decisionRecord: {
        create: vi.fn().mockResolvedValue({ id: "decision-1" })
      },
      specChangeProposal: {
        update: vi.fn().mockResolvedValue(undefined)
      },
      liveDocSectionDraft: {
        findFirst: vi.fn().mockResolvedValue(null)
      },
      documentSection: {
        findFirst: vi.fn().mockResolvedValue({
          id: "sec-1",
          projectId: "project-1",
          documentId: "doc-1",
          documentVersionId: "doc-version-1",
          documentVersion: { documentId: "doc-1" },
          anchorId: "decision",
          headingPath: ["Decision"],
          normalizedText: "Original decision text"
        })
      },
      liveDocSectionRevision: {
        upsert: vi.fn().mockResolvedValue(undefined)
      }
    };

    const prisma = {
      project: {
        findUniqueOrThrow: vi.fn().mockResolvedValue({ id: "project-1", orgId: "org-1" })
      },
      specChangeProposal: {
        findFirstOrThrow: vi.fn().mockResolvedValue({
          id: "proposal-1",
          projectId: "project-1",
          proposalType: "decision_change",
          status: "needs_review",
          sourceMessageCount: 1,
          externalEvidenceRefsJson: [],
          decisionRecordId: null,
          links: [
            { linkType: "document_section", linkRefId: "sec-1" },
            { linkType: "brain_node", linkRefId: "node-1" },
            { linkType: "message", linkRefId: "msg-1" },
            { linkType: "thread", linkRefId: "thread-1" }
          ]
        })
      },
      documentSection: {
        count: vi.fn().mockResolvedValue(1)
      },
      brainNode: {
        count: vi.fn().mockResolvedValue(1)
      },
      communicationMessage: {
        count: vi.fn().mockResolvedValue(1)
      },
      communicationThread: {
        count: vi.fn().mockResolvedValue(1)
      },
      $transaction: vi.fn(async (callback) => callback(tx)),
      jobRun: {
        upsert: vi.fn().mockResolvedValue(undefined)
      }
    } as any;

    const service = new ChangeProposalService(
      prisma,
      { enqueue } as any,
      { ensureProjectManager: vi.fn().mockResolvedValue(undefined), ensureProjectTruthApprover: vi.fn().mockResolvedValue({ authority: "manager", delegatedApproverGrantId: null }), ensureProjectAccess: vi.fn() } as any,
      {} as any,
      { record: vi.fn() } as any
    );

    prisma.specChangeProposal.findFirstOrThrow.mockResolvedValue({
      id: "proposal-1",
      projectId: "project-1",
      proposalType: "decision_change",
      status: "needs_review",
      sourceMessageCount: 1,
      externalEvidenceRefsJson: [],
      decisionRecordId: null,
      links: [
        { linkType: "document_section", linkRefId: "sec-1" },
        { linkType: "brain_node", linkRefId: "node-1" },
        { linkType: "message", linkRefId: "msg-1" },
        { linkType: "thread", linkRefId: "thread-1" }
      ]
    });

    prisma.specChangeProposal.findFirstOrThrow.mockResolvedValueOnce({
      id: "proposal-1",
      projectId: "project-1",
      proposalType: "decision_change",
      status: "needs_review",
      sourceMessageCount: 1,
      externalEvidenceRefsJson: [],
      decisionRecordId: null,
      links: [
        { linkType: "document_section", linkRefId: "sec-1" },
        { linkType: "brain_node", linkRefId: "node-1" },
        { linkType: "message", linkRefId: "msg-1" },
        { linkType: "thread", linkRefId: "thread-1" }
      ]
    });
    prisma.specChangeProposal.findFirstOrThrow.mockResolvedValueOnce({
      id: "proposal-1",
      projectId: "project-1",
      proposalType: "decision_change",
      status: "accepted"
    });

    prisma.specChangeProposal.findFirstOrThrow.mockImplementation(async () => ({
      id: "proposal-1",
      projectId: "project-1",
      proposalType: "decision_change",
      status: "accepted",
      sourceMessageCount: 1,
      externalEvidenceRefsJson: [],
      decisionRecordId: "decision-1",
      links: [
        { linkType: "document_section", linkRefId: "sec-1" },
        { linkType: "brain_node", linkRefId: "node-1" },
        { linkType: "message", linkRefId: "msg-1" },
        { linkType: "thread", linkRefId: "thread-1" }
      ]
    }));

    await service.accept("project-1", "proposal-1", "manager-1");

    expect(tx.decisionRecord.create).toHaveBeenCalledTimes(1);
    expect(enqueue).toHaveBeenCalledWith(
      "apply_accepted_change",
      { projectId: "project-1", proposalId: "proposal-1" },
      "apply-change:proposal-1"
    );
  });

  it("returns the existing accepted brain version during duplicate apply runs", async () => {
    const brainService = {
      generateBrainGraph: vi.fn(),
      generateProductBrain: vi.fn()
    };

    const prisma = {
      specChangeProposal: {
        findFirst: vi.fn().mockResolvedValue({
          id: "proposal-1",
          projectId: "project-1",
          status: "accepted",
          acceptedBrainVersionId: "brain-1",
          acceptedBy: "manager-1",
          links: [{ linkType: "document_section" }]
        })
      },
      artifactVersion: {
        findUnique: vi.fn().mockResolvedValue({
          id: "brain-1",
          artifactType: "product_brain"
        })
      }
    } as any;

    const service = new ChangeProposalService(
      prisma,
      { enqueue: vi.fn() } as any,
      { ensureProjectManager: vi.fn(), ensureProjectTruthApprover: vi.fn().mockResolvedValue({ authority: "manager", delegatedApproverGrantId: null }), ensureProjectAccess: vi.fn() } as any,
      brainService as any,
      { record: vi.fn() } as any
    );

    const result = await service.applyAcceptedProposal("project-1", "proposal-1");

    expect(result).toEqual({
      id: "brain-1",
      artifactType: "product_brain"
    });
    expect(brainService.generateProductBrain).not.toHaveBeenCalled();
  });

  it("re-enqueues accepted-change application when retrying an accepted proposal without a brain version", async () => {
    const enqueue = vi.fn().mockResolvedValue(undefined);
    const prisma = {
      project: {
        findUniqueOrThrow: vi.fn().mockResolvedValue({ id: "project-1", orgId: "org-1" }),
        findUnique: vi.fn().mockResolvedValue({ id: "project-1", orgId: "org-1" })
      },
      specChangeProposal: {
        findFirstOrThrow: vi.fn().mockResolvedValue({
          id: "proposal-retry",
          projectId: "project-1",
          proposalType: "requirement_change",
          status: "accepted",
          acceptedBrainVersionId: null,
          sourceMessageCount: 1,
          externalEvidenceRefsJson: [],
          decisionRecordId: null,
          links: [
            { linkType: "document_section", linkRefId: "sec-1" },
            { linkType: "brain_node", linkRefId: "node-1" },
            { linkType: "message", linkRefId: "msg-1" }
          ]
        })
      },
      jobRun: {
        upsert: vi.fn().mockResolvedValue(undefined)
      }
    } as any;

    const service = new ChangeProposalService(
      prisma,
      { enqueue } as any,
      { ensureProjectManager: vi.fn().mockResolvedValue(undefined), ensureProjectTruthApprover: vi.fn().mockResolvedValue({ authority: "manager", delegatedApproverGrantId: null }), ensureProjectAccess: vi.fn() } as any,
      {} as any,
      { record: vi.fn() } as any
    );

    await service.accept("project-1", "proposal-retry", "manager-1");

    expect(prisma.jobRun.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { idempotencyKey: "apply-change:proposal-retry" }
      })
    );
    expect(enqueue).toHaveBeenCalledWith(
      "apply_accepted_change",
      { projectId: "project-1", proposalId: "proposal-retry" },
      "apply-change:proposal-retry"
    );
  });

  it("accepts an existing open decision candidate instead of creating a second decision record", async () => {
    const enqueue = vi.fn().mockResolvedValue(undefined);
    const tx = {
      decisionRecord: {
        update: vi.fn().mockResolvedValue({ id: "decision-open-1" }),
        create: vi.fn()
      },
      specChangeProposal: {
        update: vi.fn().mockResolvedValue(undefined)
      },
      liveDocSectionDraft: {
        findFirst: vi.fn().mockResolvedValue(null)
      },
      documentSection: {
        findFirst: vi.fn().mockResolvedValue({
          id: "sec-1",
          projectId: "project-1",
          documentId: "doc-1",
          documentVersionId: "doc-version-1",
          documentVersion: { documentId: "doc-1" },
          anchorId: "decision",
          headingPath: ["Decision"],
          normalizedText: "Original decision text"
        })
      },
      liveDocSectionRevision: {
        upsert: vi.fn().mockResolvedValue(undefined)
      }
    };

    const prisma = {
      project: {
        findUniqueOrThrow: vi.fn().mockResolvedValue({ id: "project-1", orgId: "org-1" })
      },
      specChangeProposal: {
        findFirstOrThrow: vi.fn().mockResolvedValue({
          id: "proposal-2",
          projectId: "project-1",
          proposalType: "decision_change",
          status: "needs_review",
          sourceMessageCount: 1,
          externalEvidenceRefsJson: [],
          decisionRecordId: "decision-open-1",
          links: [
            { linkType: "document_section", linkRefId: "sec-1" },
            { linkType: "brain_node", linkRefId: "node-1" },
            { linkType: "message", linkRefId: "msg-1" },
            { linkType: "thread", linkRefId: "thread-1" }
          ]
        })
      },
      documentSection: {
        count: vi.fn().mockResolvedValue(1)
      },
      brainNode: {
        count: vi.fn().mockResolvedValue(1)
      },
      communicationMessage: {
        count: vi.fn().mockResolvedValue(1)
      },
      communicationThread: {
        count: vi.fn().mockResolvedValue(1)
      },
      $transaction: vi.fn(async (callback) => callback(tx)),
      jobRun: {
        upsert: vi.fn().mockResolvedValue(undefined)
      }
    } as any;

    const service = new ChangeProposalService(
      prisma,
      { enqueue } as any,
      { ensureProjectManager: vi.fn().mockResolvedValue(undefined), ensureProjectTruthApprover: vi.fn().mockResolvedValue({ authority: "manager", delegatedApproverGrantId: null }), ensureProjectAccess: vi.fn() } as any,
      {} as any,
      { record: vi.fn() } as any
    );

    await service.accept("project-1", "proposal-2", "manager-1");

    expect(tx.decisionRecord.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "decision-open-1" },
        data: expect.objectContaining({
          status: "accepted",
          acceptedBy: "manager-1"
        })
      })
    );
    expect(tx.decisionRecord.create).not.toHaveBeenCalled();
  });

  it("rejects acceptance when persisted proposal links do not resolve inside the project", async () => {
    const prisma = {
      project: {
        findUniqueOrThrow: vi.fn().mockResolvedValue({ id: "project-1", orgId: "org-1" })
      },
      specChangeProposal: {
        findFirstOrThrow: vi.fn().mockResolvedValue({
          id: "proposal-invalid-links",
          projectId: "project-1",
          proposalType: "requirement_change",
          status: "needs_review",
          sourceMessageCount: 1,
          externalEvidenceRefsJson: [],
          decisionRecordId: null,
          links: [
            { linkType: "document_section", linkRefId: "sec-1" },
            { linkType: "brain_node", linkRefId: "node-1" },
            { linkType: "message", linkRefId: "msg-cross-project" },
            { linkType: "thread", linkRefId: "thread-1" }
          ]
        })
      },
      documentSection: {
        count: vi.fn().mockResolvedValue(1)
      },
      brainNode: {
        count: vi.fn().mockResolvedValue(1)
      },
      communicationMessage: {
        count: vi.fn().mockResolvedValue(0)
      },
      communicationThread: {
        count: vi.fn().mockResolvedValue(1)
      },
      $transaction: vi.fn()
    } as any;

    const service = new ChangeProposalService(
      prisma,
      { enqueue: vi.fn() } as any,
      { ensureProjectManager: vi.fn().mockResolvedValue(undefined), ensureProjectTruthApprover: vi.fn().mockResolvedValue({ authority: "manager", delegatedApproverGrantId: null }), ensureProjectAccess: vi.fn() } as any,
      {} as any,
      { record: vi.fn() } as any
    );

    await expect(service.accept("project-1", "proposal-invalid-links", "manager-1")).rejects.toMatchObject({
      code: "invalid_message_links",
      statusCode: 422
    });
    expect(prisma.communicationMessage.count).toHaveBeenCalledWith({
      where: {
        projectId: "project-1",
        id: { in: ["msg-cross-project"] },
        isDeletedByProvider: false
      }
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("does not generate a Product Brain version when rejecting a proposal", async () => {
    const tx = {
      liveDocSectionDraft: {
        findFirst: vi.fn().mockResolvedValue(null)
      }
    };
    const prisma = {
      project: {
        findUniqueOrThrow: vi.fn().mockResolvedValue({ id: "project-1", orgId: "org-1" }),
        findUnique: vi.fn().mockResolvedValue({ id: "project-1", orgId: "org-1" })
      },
      specChangeProposal: {
        findFirstOrThrow: vi.fn().mockResolvedValue({
          id: "proposal-1",
          projectId: "project-1",
          status: "needs_review"
        }),
        update: vi.fn().mockResolvedValue(undefined)
      },
      liveDocSectionDraft: tx.liveDocSectionDraft,
      jobRun: {
        upsert: vi.fn().mockResolvedValue(undefined)
      }
    } as any;
    const brainService = {
      generateBrainGraph: vi.fn(),
      generateProductBrain: vi.fn()
    };

    const service = new ChangeProposalService(
      prisma,
      { enqueue: vi.fn().mockResolvedValue(undefined) } as any,
      { ensureProjectManager: vi.fn().mockResolvedValue(undefined), ensureProjectTruthApprover: vi.fn().mockResolvedValue({ authority: "manager", delegatedApproverGrantId: null }), ensureProjectAccess: vi.fn() } as any,
      brainService as any,
      { record: vi.fn() } as any
    );

    await service.reject("project-1", "proposal-1", "manager-1");

    expect(prisma.specChangeProposal.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "proposal-1" },
        data: { status: "rejected" }
      })
    );
    expect(brainService.generateBrainGraph).not.toHaveBeenCalled();
    expect(brainService.generateProductBrain).not.toHaveBeenCalled();
  });
});
