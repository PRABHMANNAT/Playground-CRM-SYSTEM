import bcrypt from "bcryptjs";
import { pbkdf2 as pbkdf2Callback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const pbkdf2 = promisify(pbkdf2Callback);

export async function hashPassword(password: string, rounds: number) {
  return bcrypt.hash(password, rounds);
}

export async function verifyPassword(password: string, hash: string) {
  if (hash.startsWith("pbkdf2-sha256$")) {
    const [, rawIterations, salt, expected] = hash.split("$");
    const iterations = Number(rawIterations);
    if (!Number.isInteger(iterations) || iterations < 100000 || iterations > 1000000 || !/^[a-f0-9]{32}$/.test(salt ?? "") || !/^[a-f0-9]{64}$/.test(expected ?? "")) return false;
    const derived = await pbkdf2(password, Buffer.from(salt, "hex"), iterations, 32, "sha256");
    return timingSafeEqual(derived, Buffer.from(expected, "hex"));
  }
  return bcrypt.compare(password, hash);
}
