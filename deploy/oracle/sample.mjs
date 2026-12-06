import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

assert.equal(process.env.CRM_SAMPLE_ONLY, "true", "Requires the isolated sample environment");
const database = new URL(process.env.DATABASE_URL);
assert.ok(["postgres", "127.0.0.1"].includes(database.hostname), "Requires a private sample database");
assert.ok(database.hostname === "postgres" || database.port === "55491", "Refusing the normal local database");

const prisma = new PrismaClient();
const username = "oracle-sample";
const password = "Oracle-sample-only-421!";
const sampleSlug = "oracle-arm-sample";

async function seed() {
  await prisma.$transaction(async (db) => {
    const org = await db.organization.upsert({
      where: { slug: sampleSlug }, update: {}, create: { slug: sampleSlug, name: "Oracle ARM sample" }
    });
    const actor = await db.user.upsert({
      where: { orgId_email: { orgId: org.id, email: "oracle-sample@example.invalid" } }, update: {},
      create: {
        orgId: org.id, username, email: "oracle-sample@example.invalid", displayName: "Sample user",
        passwordHash: await bcrypt.hash(password, 10), globalRole: "owner", workspaceRoleDefault: "manager"
      }
    });
    const project = await db.project.upsert({
      where: { orgId_slug: { orgId: org.id, slug: sampleSlug } }, update: {},
      create: { orgId: org.id, slug: sampleSlug, name: "Sample CRM", status: "active", createdBy: actor.id }
    });
    await db.projectMember.upsert({
      where: { projectId_userId: { projectId: project.id, userId: actor.id } }, update: {},
      create: { projectId: project.id, userId: actor.id, projectRole: "manager", canApproveTruthChanges: true }
    });
  });
  console.log("Seeded isolated sample account and project.");
}

async function smoke() {
  const base = new URL(process.env.CRM_SAMPLE_URL);
  assert.ok(["web", "127.0.0.1", "localhost"].includes(base.hostname), "Refusing a public CRM URL");
  let token;
  async function request(path, payload) {
    const response = await fetch(new URL(path, base), {
      redirect: "error",
      method: payload ? "POST" : "GET",
      headers: {
        ...(payload ? { "content-type": "application/json" } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {})
      },
      body: payload ? JSON.stringify(payload) : undefined,
      signal: AbortSignal.timeout(15_000)
    });
    assert.equal(response.status, 200, `${path} HTTP ${response.status}`);
    return (await response.json()).data;
  }
  ({ accessToken: token } = await request("/v1/auth/login", { email: username, password }));
  const projects = await request("/v1/projects");
  const project = projects.find((row) => row.slug === sampleSlug);
  assert.ok(project);
  const chat = `/v1/projects/${project.id}/team-chat`;
  await request(chat);
  const path = chat + "/general/messages";
  const marker = randomUUID();
  const immediate = await request(path, { text: `Ordinary message ${marker}` });
  const mention = await request(path, { text: `@Socrates Can you suggest a name for a sample orchard? ${marker}` });
  assert.ok(immediate.id && mention.id);
  const fileText = `Sample private file ${marker}`;
  const uploads = chat + "/general/attachments";
  const upload = await request(uploads, { name: "sample.txt", mime: "text/plain", size: Buffer.byteLength(fileText) });
  assert.equal(upload.strategy, "multipart");
  const content = uploads + "/" + upload.id + "/content";
  const form = new FormData();
  form.append("file", new Blob([fileText], { type: "text/plain" }), "sample.txt");
  const headers = { authorization: `Bearer ${token}` };
  const uploaded = await fetch(new URL(content, base), { method: "POST", body: form, headers, signal: AbortSignal.timeout(15_000) });
  assert.equal(uploaded.status, 200);
  await request(path, { text: "Sample attachment", attachment: { id: upload.id } });
  const downloaded = await fetch(new URL(content, base), { headers, signal: AbortSignal.timeout(15_000) });
  assert.equal(downloaded.status, 200);
  assert.equal(await downloaded.text(), fileText);
  const scheduled = await request(path, {
    text: `Scheduled message ${marker}`, scheduledFor: new Date(Date.now() + 12_000).toISOString()
  });
  const pending = await prisma.teamMessage.findUniqueOrThrow({ where: { id: scheduled.id } });
  assert.equal(pending.deliveryStatus, "pending");
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    const row = await prisma.teamMessage.findUniqueOrThrow({ where: { id: scheduled.id } });
    if (row.deliveryStatus === "sent") {
      assert.equal((await request(chat + "/general/messages/" + scheduled.id)).id, scheduled.id);
      console.log("Verified login, projects, chat, AI mention persistence, private file round-trip, and scheduled delivery.");
      return;
    }
    await delay(250);
  }
  throw new Error("Scheduled sample message failed to deliver before the deadline");
}

try {
  if (process.argv[2] === "seed") await seed();
  else if (process.argv[2] === "smoke") await smoke();
  else throw new Error("Use seed or smoke");
} finally {
  await prisma.$disconnect();
}
