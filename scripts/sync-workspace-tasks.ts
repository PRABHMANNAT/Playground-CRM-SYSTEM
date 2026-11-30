import { parseArgs } from "node:util";
import { PrismaClient } from "@prisma/client";
import { taskDto } from "../src/modules/workspace/service.js";
import { batchSchema } from "../src/modules/workspace/schemas.js";
import type { WorkspaceRecord, WorkspaceSnapshot } from "../shared/workspace.js";

const { values } = parseArgs({ options: {
  project: { type: "string" },
  target: { type: "string" },
  title: { type: "string", multiple: true },
  apply: { type: "boolean" },
} });
const { project, target, apply, title: titles = [] } = values;
if (!project || !target || !titles.length || titles.length > 200 || new Set(titles).size !== titles.length) {
  throw new Error("Provide --project, --target, and one --title per task (up to 200 unique titles).");
}
const origin = new URL(target);
if (origin.protocol !== "https:" || origin.origin !== target.replace(/\/$/, "")) {
  throw new Error("Provide the destination CRM's HTTPS origin.");
}
const token = process.env.CRM_TASK_SYNC_ACCESS_TOKEN;
if (!token) throw new Error("Set CRM_TASK_SYNC_ACCESS_TOKEN for the destination account.");
const source = new URL(process.env.DATABASE_URL ?? "");
if (!["localhost", "127.0.0.1", "[::1]"].includes(source.hostname)) {
  throw new Error("DATABASE_URL must point to the local CRM database.");
}

async function request<T>(path: string, body?: object): Promise<T> {
  const response = await fetch(new URL(path, origin), {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "error",
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Destination ${path} returned HTTP ${response.status}.`);
  return (await response.json() as { data: T }).data;
}

const db = new PrismaClient();
try {
  const [projects, actor, sourceProjects] = await Promise.all([
    request<{ id: string; slug: string }[]>("/v1/projects"),
    request<{ id: string; founderId: string | null }>("/v1/auth/me"),
    db.project.findMany({ where: { slug: project }, select: { id: true, orgId: true } }),
  ]);
  const targets = projects.filter(p => p.slug === project);
  if (sourceProjects.length !== 1 || targets.length !== 1 || !actor.founderId) {
    throw new Error("The project must identify one workspace in each environment and the destination session must be a founder.");
  }
  const sourceProject = sourceProjects[0];
  const path = `/v1/projects/${targets[0].id}/workspace/records`;
  const [sourceActor, sourceRows, destination] = await Promise.all([
    db.user.findFirstOrThrow({ where: { orgId: sourceProject.orgId, founderKey: actor.founderId }, select: { id: true } }),
    db.projectResponsibility.findMany({
      where: { projectId: sourceProject.id, title: { in: titles }, deletedAt: null },
      orderBy: { createdAt: "asc" },
    }),
    request<WorkspaceSnapshot>(path),
  ]);
  if (destination.truncated || sourceRows.length !== titles.length || new Set(sourceRows.map(row => row.title)).size !== titles.length) {
    throw new Error("Each title must identify one local task and the destination list must be complete.");
  }
  const operations = sourceRows.flatMap(row => {
    const { name, owner, status, category, notes, priority, deadline, plannedDate, planLocked, workType, links, assignment } = taskDto(row);
    const matches = destination.tasks.filter(task => task.name === name);
    if (matches.length > 1) throw new Error(`Multiple destination tasks have title ${JSON.stringify(name)}.`);
    if (matches.length) return [];
    if (links.length || assignment?.createdBy?.id !== sourceActor.id || (owner && assignment.assignedBy?.id !== sourceActor.id)) {
      throw new Error(`Cannot copy ${JSON.stringify(name)} with foreign links or different attribution using this session.`);
    }
    return [{ kind: "task", op: "create", values: { name, owner, status, category, notes, priority, deadline, plannedDate, planLocked, workType } }];
  });

  console.log(`${operations.length} to add, ${titles.length - operations.length} already present.`);
  if (apply && operations.length) {
    const batch = batchSchema.parse({ operations });
    const result = await request<{ records: { record: WorkspaceRecord }[] }>(`${path}/batch`, batch);
    if (result.records.length !== operations.length) throw new Error("The destination returned an unexpected number of saved tasks.");
    const after = await request<WorkspaceSnapshot>(path);
    for (const { values: expected } of operations) {
      const matches = after.tasks.filter(task => task.name === expected.name);
      const saved = matches[0];
      if (matches.length !== 1 || Object.entries(expected).some(([key, value]) => saved[key as keyof WorkspaceRecord] !== value)
        || saved.assignment?.createdBy?.id !== actor.id || (saved.owner && saved.assignment.assignedBy?.id !== actor.id)) {
        throw new Error("The destination did not return one saved task with the expected fields and attribution.");
      }
    }
    console.log(`Verified ${result.records.length} new destination tasks.`);
  }
} finally {
  await db.$disconnect();
}
