import { createHash, randomBytes } from "node:crypto";

export const projectJoinCodePattern = /^ORCH-[A-Z0-9]{6}-[A-Z0-9]{6}$/;

export function normalizeProjectJoinCode(code: string) {
  return code.trim().toUpperCase();
}

export function hashProjectJoinCode(code: string) {
  return createHash("sha256").update(normalizeProjectJoinCode(code)).digest("hex");
}

export function getProjectJoinCodePrefix(code: string) {
  return normalizeProjectJoinCode(code).slice(0, 10);
}

export function generateProjectJoinCode() {
  let body = "";
  while (body.length < 12) {
    body += randomBytes(9).toString("base64url").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  }
  const normalized = body.slice(0, 12);
  return `ORCH-${normalized.slice(0, 6)}-${normalized.slice(6, 12)}`;
}
