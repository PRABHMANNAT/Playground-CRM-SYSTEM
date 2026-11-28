import type { PrismaClient } from "@prisma/client";
import type { RetrievalCandidate } from "../../lib/retrieval/types.js";
import type { WorkspaceContext, WorkspaceRecord } from "../../../shared/workspace.js";
import { relationshipDto, taskDto } from "./service.js";
import { AppError } from "../../app/errors.js";
import { dateParts } from "../../../shared/calendar.js";
/** Resolve IDs on the server. Browser selections and filters are never authority. */
export async function workspaceEvidence(prisma: PrismaClient, projectId: string, context: WorkspaceContext, query: string): Promise<RetrievalCandidate[]> {
  const selected = context.selection;
  const ids = selected?.ids ?? [];
  if (ids.length) {
    const count = selected!.kind === "task" ? await prisma.projectResponsibility.count({ where: { projectId, id: { in: ids }, deletedAt: null } }) : await prisma.projectRelationship.count({ where: { projectId, id: { in: ids }, deletedAt: null } });
    if (count !== new Set(ids).size) throw new AppError(422, "A selected record is unavailable in this workspace", "invalid_selection");
  }
  const queryOwner = ["adhiraj", "veer", "prabh"].find((name) => new RegExp(`\\b${name}\\b`, "i").test(query));
  const ownerKey = queryOwner || context.filters?.owner || context.founder;
  const taskStatus = ({ "To do": "open", "In progress": "in_progress", Blocked: "blocked", Done: "done" } as const)[context.filters?.status as "To do"];
  const [project, relationships, tasks, meetings, relationshipCounts, taskCounts] = await Promise.all([
    prisma.project.findUniqueOrThrow({ where: { id: projectId }, select: { orgId: true } }),
    prisma.projectRelationship.findMany({ where: { projectId, deletedAt: null, ...(selected?.kind === "relationship" && ids.length ? { id: { in: ids } } : { ...(ownerKey ? { ownerKey } : {}), ...(context.page === "pipeline" && context.filters?.category ? { category: context.filters.category } : {}), ...(context.page === "pipeline" && context.filters?.status ? { status: context.filters.status } : {}) }) }, orderBy: [{ followUpDate: { sort: "asc", nulls: "last" } }, { updatedAt: "desc" }], take: 200 }),
    prisma.projectResponsibility.findMany({ where: { projectId, deletedAt: null, ...(selected?.kind === "task" && ids.length ? { id: { in: ids } } : { ...(ownerKey ? { ownerKey } : {}), ...(context.page === "tasks" && context.filters?.category ? { category: context.filters.category } : {}), ...(context.page === "tasks" && context.filters?.workType ? { workType: context.filters.workType } : {}), ...(context.page === "tasks" && taskStatus ? { status: taskStatus } : {}) }) }, orderBy: [{ deadline: { sort: "asc", nulls: "last" } }, { updatedAt: "desc" }], take: 200 }),
    prisma.projectEvent.findMany({ where: { projectId, startsAt: { gte: new Date(Date.now() - 7 * 86400000), lte: new Date(Date.now() + 14 * 86400000) } }, orderBy: { startsAt: "asc" }, take: 30 }),
    prisma.projectRelationship.groupBy({ by: ["ownerKey", "category", "status"], where: { projectId, deletedAt: null }, _count: { _all: true } }),
    prisma.projectResponsibility.groupBy({ by: ["ownerKey", "category", "status", "workType"], where: { projectId, deletedAt: null }, _count: { _all: true } }),
  ]);
  const terms = `${query} ${context.filters?.query ?? ""}`.toLowerCase().split(/\W+/).filter((w) => w.length > 2);
  const rank = (rows: WorkspaceRecord[], kind: string) => rows.map((row) => ({ row, score: (selected?.kind === kind && ids.includes(row.id) ? 1000 : 0) + (row.status === "Blocked" ? 8 : 0) + ((row.deadline || row.followUpDate || "9999") <= dateParts(new Date(), "Australia/Sydney").date && !["Done", "Converted", "Archived / lost"].includes(row.status) ? 5 : 0) + terms.filter((term) => JSON.stringify(row).toLowerCase().includes(term)).length })).sort((a, b) => b.score - a.score).slice(0, 30).map(({row}) => row);
  const make = (id: string, label: string, data: unknown, citationType: string, targetType: string, targetRef: Record<string, unknown>): RetrievalCandidate => ({ id, sourceType: "project_context", domain: "project_context", label, content: JSON.stringify(data), finalScore: 1, lexicalScore: 1, selectedObjectScore: ids.includes(id) ? 1 : 0, isClientSafe: false, isInternalOnly: true, sourcePrecedence: "source_evidence", evidenceRole: "source_evidence", citationRef: { type: citationType, id, label }, openTarget: { targetType, targetRef }, retrievalStage: "structured", evidenceCompleteness: "complete" });
  const counts: Record<string, Record<string, number>> = {};
  for (const group of relationshipCounts) { const owner = group.ownerKey || "unassigned"; const metrics = counts[owner] ??= {}; metrics.relationships = (metrics.relationships ?? 0) + group._count._all; metrics[group.category] = (metrics[group.category] ?? 0) + group._count._all; metrics[group.status] = (metrics[group.status] ?? 0) + group._count._all; }
  for (const group of taskCounts) { const owner = group.ownerKey || "unassigned"; const metrics = counts[owner] ??= {}; metrics.tasks = (metrics.tasks ?? 0) + group._count._all; metrics[`task_${group.status}`] = (metrics[`task_${group.status}`] ?? 0) + group._count._all; if (group.status !== "done") { metrics[`open_${group.category}`] = (metrics[`open_${group.category}`] ?? 0) + group._count._all; metrics[`open_${group.workType}`] = (metrics[`open_${group.workType}`] ?? 0) + group._count._all; } }
  // Existing dashboard snapshots preserve the exact numerical evidence used by a reply.
  const snapshot = await prisma.dashboardSnapshot.create({ data: { projectId, orgId: project.orgId, scope: "workspace", computedAt: new Date(), payloadJson: { source: "workspace_records", today: dateParts(new Date(), "Australia/Sydney").date, timezone: "Australia/Sydney", context: JSON.parse(JSON.stringify(context)), relationshipCounts, taskCounts, limitations: ["Counts cover the whole workspace; individual evidence is limited to 30 ranked records per table from 200 retrieved records and 8 calendar events. Further token-budget limits may apply. External web research and sending outreach are not connected. Revenue is not recorded by Pipeline conversions."] } } });
  const stats = make(snapshot.id, "Live company record counts", { counts, computedAt: snapshot.computedAt.toISOString(), note: "Exact whole-company counts by owner. Relationships include archived/lost unless specified. Task counts include done; open_* excludes done. Revenue is not recorded. No external web research or message sending is connected." }, "dashboard_snapshot", "dashboard_filter", { filter: "snapshot", value: snapshot.id });
  stats.sourceType = "dashboard_snapshot"; stats.domain = "dashboard_snapshots"; stats.dashboardSnapshotId = snapshot.id; stats.sourcePrecedence = "dashboard_facts"; stats.evidenceRole = "dashboard_fact";
  const records = [
    ...rank(relationships.map(relationshipDto), "relationship").map((r) => make(r.id, `Pipeline · ${r.name}`, r, "project_relationship", "project_relationship", { projectId, relationshipId: r.id })),
    ...rank(tasks.map(taskDto), "task").map((r) => make(r.id, `Task · ${r.name}`, r, "project_responsibility", "project_responsibility", { projectId, responsibilityId: r.id })),
  ];
  records.sort((a, b) => Number(ids.includes(b.id)) - Number(ids.includes(a.id)));
  return [stats, ...records,
    ...meetings.slice(0, 8).map((r) => make(r.id, `Calendar · ${r.title}`, { id: r.id, title: r.title, startsAt: r.startsAt, endsAt: r.endsAt, description: r.description }, "project_event", "project_event", { projectId, eventId: r.id })),
  ];
}
