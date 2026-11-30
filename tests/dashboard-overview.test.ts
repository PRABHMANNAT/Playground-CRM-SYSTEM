import { describe, expect, it, vi } from "vitest";
import {
  dailyStartupQuote,
  STARTUP_QUOTES,
  upcomingTasks,
  yearEndProgress,
} from "../shared/dashboard.js";
import { dateParts } from "../shared/calendar.js";
import type { WorkspaceRecord } from "../shared/workspace.js";
import {
  saveDashboardDecision,
  dashboardAnswerSchema,
} from "../src/modules/changes/dashboard-resolution.js";
import { ChangeProposalService } from "../src/modules/changes/service.js";
const submissionId = "4df88017-f89e-4b58-884b-ad49dbb6d28e";
const at = new Date("2026-11-30T03:30:00Z");
const input = {
  submissionId,
  answer: "Ship the smaller release on Friday.",
  expectedUpdatedAt: at.toISOString(),
};
const row = (
  id: string,
  overrides: Partial<WorkspaceRecord> = {},
): WorkspaceRecord => ({
  id,
  name: id,
  owner: "prabh",
  status: "To do",
  category: "Engineering",
  notes: "",
  links: [],
  version: 1,
  createdAt: at.toISOString(),
  updatedAt: at.toISOString(),
  ...overrides,
});
function setup(previous: any = null, changed = 1) {
  const tx = {
    specChangeProposal: {
      findFirst: vi.fn().mockResolvedValue(previous),
      updateMany: vi.fn().mockResolvedValue({ count: changed }),
      update: vi
        .fn()
        .mockResolvedValue({ id: previous?.id, status: "accepted" }),
      create: vi.fn().mockImplementation(async ({ data }) => data),
    },
    decisionRecord: {
      create: vi.fn().mockImplementation(async ({ data }) => data),
    },
    auditEvent: { create: vi.fn().mockResolvedValue({}) },
  };
  const context = {
    prisma: {
      project: {
        findUniqueOrThrow: vi.fn().mockResolvedValue({ orgId: "org-1" }),
      },
      $transaction: vi.fn().mockImplementation((work) => work(tx)),
    },
    services: {
      projectService: {
        ensureProjectTruthApprover: vi
          .fn()
          .mockResolvedValue({ authority: "manager" }),
      },
    },
  } as any;
  return { tx, context };
}
describe("Overview clock and task views", () => {
  it("counts calendar days across year end and leap years", () => {
    expect(yearEndProgress("2026-11-30").daysLeft).toBe(31);
    expect(yearEndProgress("2026-12-31").daysLeft).toBe(0);
    expect(yearEndProgress("2027-01-01")).toMatchObject({
      year: 2027,
      daysLeft: 364,
      percentage: 0,
    });
    expect(yearEndProgress("2028-01-01").daysLeft).toBe(365);
  });
  it("selects a new quote at profile-local midnight, even when India and Sydney differ", () => {
    const instant = new Date("2026-11-30T14:00:00Z");
    const india = dateParts(instant, "Asia/Kolkata").date;
    const sydney = dateParts(instant, "Australia/Sydney").date;
    expect(india).toBe("2026-11-30");
    expect(sydney).toBe("2026-12-01");
    expect(dailyStartupQuote(india)).not.toBe(dailyStartupQuote(sydney));
    expect(new Set(STARTUP_QUOTES).size).toBe(40);
    expect(dailyStartupQuote("2026-11-30")).toBe(
      dailyStartupQuote("2027-01-09"),
    );
  });
  it("shows the selected person’s unfinished tasks by nearest deadline without mutating records", () => {
    const rows = [
      row("later", { deadline: "2026-12-02" }),
      row("veer", { owner: "veer", deadline: "2026-11-29" }),
      row("done", { status: "Done" }),
      row("no-date"),
      row("overdue", { deadline: "2026-11-28" }),
      row("today", { deadline: "2026-11-30" }),
    ];
    expect(upcomingTasks(rows, "prabh").map((task) => task.id)).toEqual([
      "overdue",
      "today",
      "later",
      "no-date",
    ]);
    expect(upcomingTasks(rows, "veer").map((task) => task.id)).toEqual([
      "veer",
    ]);
    expect(upcomingTasks(rows, "all")).toHaveLength(5);
    expect(rows[0].id).toBe("later");
  });
});
describe("Dashboard human decision submission", () => {
  it("requires truth approval authority before any database access", async () => {
    const { context, tx } = setup();
    context.services.projectService.ensureProjectTruthApprover.mockRejectedValue(
      Object.assign(new Error("Forbidden"), { statusCode: 403 }),
    );
    await expect(
      saveDashboardDecision(context, "project-1", "actor-1", input),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(context.prisma.$transaction).not.toHaveBeenCalled();
    expect(tx.decisionRecord.create).not.toHaveBeenCalled();
  });
  it("does not resolve a proposal from another workspace", async () => {
    const { context, tx } = setup();
    await expect(
      saveDashboardDecision(
        context,
        "project-1",
        "actor-1",
        input,
        "foreign-id",
      ),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(tx.specChangeProposal.findFirst).toHaveBeenCalledWith({
      where: { id: "foreign-id", projectId: "project-1" },
    });
    expect(tx.decisionRecord.create).not.toHaveBeenCalled();
  });
  it("preserves the original evidence and records the authenticated person and answer", async () => {
    const previous = {
      id: "proposal-1",
      title: "Launch scope",
      summary: "What should we ship?",
      status: "needs_review",
      updatedAt: at,
      newUnderstandingJson: { content: "Unreviewed suggestion" },
    };
    const { context, tx } = setup(previous);
    await saveDashboardDecision(
      context,
      "project-1",
      "actor-1",
      input,
      previous.id,
    );
    expect(tx.specChangeProposal.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: previous.id,
          projectId: "project-1",
          status: "needs_review",
          updatedAt: at,
        },
        data: expect.objectContaining({
          acceptedBy: "actor-1",
          summary: input.answer,
          newUnderstandingJson: expect.objectContaining({
            manualResolution: expect.objectContaining({
              originalSummary: previous.summary,
              originalUnderstanding: previous.newUnderstandingJson,
            }),
          }),
        }),
      }),
    );
    expect(tx.decisionRecord.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        statement: input.answer,
        acceptedBy: "actor-1",
      }),
    });
    expect(tx.auditEvent.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorUserId: "actor-1",
        payloadJson: expect.objectContaining({
          originalSummary: previous.summary,
          answer: input.answer,
        }),
      }),
    });
  });
  it("rejects stale or already resolved answers instead of overwriting them", async () => {
    for (const previous of [
      { status: "needs_review", updatedAt: new Date("2026-11-30T04:00Z") },
      { status: "accepted", updatedAt: at },
    ]) {
      const { context, tx } = setup({ id: "proposal-1", ...previous });
      await expect(
        saveDashboardDecision(
          context,
          "project-1",
          "actor-1",
          input,
          "proposal-1",
        ),
      ).rejects.toMatchObject({ statusCode: 409 });
      expect(tx.decisionRecord.create).not.toHaveBeenCalled();
    }
  });
  it("detects a concurrent change inside the transaction", async () => {
    const { context, tx } = setup(
      {
        id: "proposal-1",
        title: "Scope",
        summary: "Question",
        status: "needs_review",
        updatedAt: at,
      },
      0,
    );
    await expect(
      saveDashboardDecision(
        context,
        "project-1",
        "actor-1",
        input,
        "proposal-1",
      ),
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(tx.decisionRecord.create).not.toHaveBeenCalled();
  });
  it("makes retries idempotent for the same authenticated author", async () => {
    const previous = {
      id: "proposal-1",
      status: "accepted",
      acceptedBy: "actor-1",
      newUnderstandingJson: { manualResolution: { submissionId } },
    };
    const { context, tx } = setup(previous);
    expect(
      await saveDashboardDecision(
        context,
        "project-1",
        "actor-1",
        input,
        "proposal-1",
      ),
    ).toBe(previous);
    expect(tx.decisionRecord.create).not.toHaveBeenCalled();
  });
  it("adds a new human decision to Timeline and does not auto-apply product edits", async () => {
    const { context, tx } = setup();
    await saveDashboardDecision(context, "project-1", "actor-1", {
      ...input,
      title: "Launch scope",
    });
    expect(tx.specChangeProposal.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        title: "Launch scope",
        status: "accepted",
        decisionRecordId: submissionId,
        newUnderstandingJson: expect.objectContaining({
          manualResolution: expect.any(Object),
        }),
      }),
    });
    const service = new ChangeProposalService(
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );
    expect(
      (service as any).shouldApplyAcceptedProposalToProductBrain({
        newUnderstandingJson: { manualResolution: { submissionId } },
      }),
    ).toBe(false);
  });
  it("rejects empty answers and excessive content", () => {
    expect(
      dashboardAnswerSchema.safeParse({ ...input, answer: "   " }).success,
    ).toBe(false);
    expect(
      dashboardAnswerSchema.safeParse({ ...input, answer: "x".repeat(8001) })
        .success,
    ).toBe(false);
  });
});
