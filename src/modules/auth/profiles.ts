import type { User } from "@prisma/client";
import { z } from "zod";

export const profileSchema = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9._-]{2,31}$/),
  displayName: z.string().trim().min(1).max(60),
  email: z.union([z.literal(""), z.string().trim().email().max(254)]),
  bio: z.string().trim().max(240),
  timezone: z.string().refine((zone) => { try { new Intl.DateTimeFormat("en", { timeZone: zone }); return true; } catch { return false; } }, "Choose a valid time zone"),
  theme: z.enum(["light", "dark", "auto"]),
  avatar: z.string().max(400000).regex(/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/).nullable().optional(),
}).strict();
export function publicProfile(user: User) {
  const saved = user.profileJson && typeof user.profileJson === "object" && !Array.isArray(user.profileJson) ? user.profileJson as Record<string, unknown> : {};
  return { id: user.founderKey ?? user.id, userId: user.id, username: user.username ?? user.email, displayName: user.displayName,
    email: typeof saved.email === "string" ? saved.email : user.email,
    bio: typeof saved.bio === "string" ? saved.bio : "", timezone: typeof saved.timezone === "string" ? saved.timezone : "Asia/Kolkata",
    theme: ["light", "dark", "auto"].includes(String(saved.theme)) ? saved.theme as "light" | "dark" | "auto" : "light" as const,
    ...(typeof saved.avatar === "string" ? { avatar: saved.avatar } : {}),
  };
}
export function publicAuthUser(user: User) {
  return { id: user.id, orgId: user.orgId, email: publicProfile(user).email, displayName: user.displayName, username: user.username, founderId: user.founderKey, globalRole: user.globalRole, workspaceRoleDefault: user.workspaceRoleDefault, profile: publicProfile(user) };
}
