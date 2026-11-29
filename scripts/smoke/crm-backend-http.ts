import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const base = process.env.CRM_API_URL ?? "http://127.0.0.1:5177";
assert(["localhost", "127.0.0.1"].includes(new URL(base).hostname), "This smoke test only mutates the isolated local CRM backend.");
const text = readFileSync(".playground/local-login-credentials.txt", "utf8");
const credentials = Object.fromEntries([...text.matchAll(/Username: ([^\r\n]+)\r?\nPassword: ([^\r\n]+)/g)].map((match) => [match[1], match[2]]));
const db = new PrismaClient();
const fixtureName = `setup-check-${Date.now().toString(36)}`;
let createdTask: { id: string; version: number } | undefined;
let projectId = "";
let originalPasswordHash: string | null | undefined;
let prabhId = "";
const messageIds: string[] = [];

async function request(path: string, token?: string, method = "GET", body?: unknown) {
  const result = await fetch(base + path, { method, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { "content-type": "application/json" } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const payload = await result.json() as { data: any; error?: { message?: string } };
  return { status: result.status, ...payload };
}
async function login(username: string, password = credentials[username]) {
  const result = await request("/v1/auth/login", undefined, "POST", { email: username, password });
  assert.equal(result.status, 200, `Login failed for ${username}: ${result.error?.message}`);
  assert(!JSON.stringify(result.data.user).includes("passwordHash"));
  return result.data as { user: { id: string; founderId: string }; accessToken: string; refreshToken: string };
}
try {
  const adi = await login("adi"), veer = await login("veer"), prabh = await login("prabh");
  prabhId = prabh.user.id;
  const projects = await request("/v1/projects", adi.accessToken); assert.equal(projects.status, 200);
  projectId = projects.data[0].id;
  const recordsPath = `/v1/projects/${projectId}/workspace/records`;
  assert.equal((await request(recordsPath)).status, 401);
  assert([403, 404].includes((await request(`/v1/projects/${randomUUID()}/workspace/records`, adi.accessToken)).status));
  const directory = await request("/v1/auth/directory", prabh.accessToken);
  assert.equal(directory.status, 200); assert.equal(directory.data.length, 3);
  assert(!JSON.stringify(directory).includes("credential"));
  console.log("PASS: all three real accounts, anonymous denial, organization/project isolation, and safe profile directory.");

  const created = await request(recordsPath + "/batch", adi.accessToken, "POST", { operations: [{ op: "create", kind: "task", values: { name: fixtureName, owner: "prabh", status: "To do", category: "Operations", priority: "Medium" } }] });
  assert.equal(created.status, 200, created.error?.message);
  const task = created.data.records[0].record; createdTask = task;
  assert.equal(task.assignment.assignedBy.id, adi.user.id);
  assert.equal((await request(recordsPath, prabh.accessToken)).data.tasks.find((row: any) => row.id === task.id).assignment.createdBy.id, adi.user.id);
  const changed = await request(recordsPath + "/batch", prabh.accessToken, "POST", { operations: [{ op: "update", kind: "task", id: task.id, version: task.version, values: { owner: "veer" } }] });
  assert.equal(changed.status, 200, changed.error?.message);
  createdTask = changed.data.records[0].record;
  assert.equal(changed.data.records[0].record.assignment.assignedBy.id, prabh.user.id);
  assert.equal(changed.data.records[0].record.assignment.createdBy.id, adi.user.id);
  const stale = await request(recordsPath + "/batch", adi.accessToken, "POST", { operations: [{ op: "update", kind: "task", id: task.id, version: task.version, values: { owner: "adhiraj" } }] });
  assert.equal(stale.status, 409);
  const spoof = await request(recordsPath + "/batch", adi.accessToken, "POST", { operations: [{ op: "update", kind: "task", id: task.id, version: createdTask!.version, values: { assignment: { assignedBy: { id: veer.user.id } } } }] });
  assert.equal(spoof.status, 400);
  console.log("PASS: shared task persistence, server-derived assigner, original creator, reassignment history, and stale/spoofed edit rejection.");

  const chatPath = `/v1/projects/${projectId}/team-chat`;
  const conversations = await request(chatPath, adi.accessToken); assert.equal(conversations.status, 200, conversations.error?.message);
  const channel = await request(chatPath + "/channels", adi.accessToken, "POST", { name: fixtureName, description: "Temporary automated verification" }); assert.equal(channel.status, 200);
  const channelPath = `${chatPath}/${encodeURIComponent(channel.data.id)}`;
  const sent = await request(channelPath + "/messages", adi.accessToken, "POST", { text: fixtureName }); assert.equal(sent.status, 200); messageIds.push(sent.data.id);
  assert.equal((await request(chatPath, veer.accessToken)).data.conversations.find((c: any) => c.id === channel.data.id).messages[0].sender, "adhiraj");
  assert.equal((await request(channelPath + `/messages/${sent.data.id}/reaction`, prabh.accessToken, "POST", { emoji: "👍" })).status, 200);
  assert.equal((await request(channelPath + `/messages/${sent.data.id}/pin`, veer.accessToken, "POST", {})).status, 200);
  const saved = (await request(chatPath, adi.accessToken)).data.conversations.find((c: any) => c.id === channel.data.id).messages[0];
  assert.equal(saved.pinned, true); assert.deepEqual(saved.reactions["👍"], ["prabh"]);
  const directKey = "dm:adhiraj:prabh";
  assert(!(await request(chatPath, veer.accessToken)).data.conversations.some((c: any) => c.id === directKey));
  assert.equal((await request(`${chatPath}/${encodeURIComponent(directKey)}/messages`, veer.accessToken, "POST", { text: "denied" })).status, 404);
  assert.equal((await request(channelPath + "/messages", prabh.accessToken, "POST", { text: "spoofed", sender: "adhiraj" })).status, 400);
  console.log("PASS: shared channels, authenticated senders, reactions, pins, and private-DM membership enforcement.");

  const profile = directory.data.find((p: any) => p.userId === prabh.user.id);
  const { id: _id, userId: _userId, ...profileInput } = profile;
  const update = await request("/v1/auth/me", prabh.accessToken, "PATCH", { ...profileInput, bio: fixtureName, avatar: null }); assert.equal(update.status, 200, update.error?.message);
  assert.equal((await request("/v1/auth/directory", adi.accessToken)).data.find((p: any) => p.userId === prabh.user.id).bio, fixtureName);
  assert.equal((await request("/v1/auth/me", prabh.accessToken, "PATCH", { ...profileInput, avatar: profile.avatar ?? null })).status, 200);
  const original = await db.user.findUniqueOrThrow({ where: { id: prabh.user.id } }); originalPasswordHash = original.passwordHash;
  const temporaryPassword = randomUUID() + "-Test";
  assert.equal((await request("/v1/auth/password", prabh.accessToken, "POST", { currentPassword: credentials.prabh, newPassword: temporaryPassword })).status, 200);
  assert.equal((await request("/v1/auth/me", prabh.accessToken)).status, 401);
  const newLogin = await login("prabh", temporaryPassword);
  assert.equal((await request("/v1/auth/password", newLogin.accessToken, "POST", { currentPassword: temporaryPassword, newPassword: credentials.prabh })).status, 200);
  const restored = await login("prabh"); assert.equal((await request("/v1/auth/me", restored.accessToken)).status, 200);
  originalPasswordHash = undefined;
  console.log("PASS: profile edits persist across accounts; password changes invalidate old sessions; original password restored and verified.");
} finally {
  if (originalPasswordHash !== undefined && prabhId) await db.user.update({ where: { id: prabhId }, data: { passwordHash: originalPasswordHash, sessionVersion: { increment: 1 } } });
  if (projectId) {
    if (createdTask) await db.projectResponsibility.updateMany({ where: { id: createdTask.id, projectId, title: fixtureName }, data: { deletedAt: new Date() } });
    await db.teamMessage.deleteMany({ where: { id: { in: messageIds }, text: fixtureName } });
    await db.teamThread.deleteMany({ where: { projectId, key: fixtureName, kind: "channel" } });
  }
  await db.$disconnect();
}
