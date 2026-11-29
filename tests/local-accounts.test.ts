import { pbkdf2Sync } from "node:crypto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ACCOUNTS_KEY, changeLocalPassword, initializeLocalAccounts, localSignIn, localSignOut, rememberLocalTheme, saveLocalProfile, sessionProfile, syncLocalAccounts, useLocalProfiles } from "../apps/beta-web/src/features/accounts/localAccounts";

const initialPassword = "Preview-test-password-42";
const seed = ["adhiraj", "veer", "prabh"].map((id, index) => {
  const salt = String(index + 1).repeat(32);
  return { id, username: id === "adhiraj" ? "adi" : id, displayName: id, email: "", bio: "", timezone: "Asia/Kolkata", theme: "light" as const, credential: { salt, iterations: 100000, hash: pbkdf2Sync(initialPassword, Buffer.from(salt, "hex"), 100000, 32, "sha256").toString("hex") } };
});
let saved: Map<string, string>;
let session: Map<string, string>;
const storage = (data: Map<string, string>) => ({ getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => data.set(key, value), removeItem: (key: string) => data.delete(key) });
describe("personal local accounts", () => {
  beforeAll(async () => {
    vi.stubGlobal("localStorage", storage(new Map()));
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ accounts: seed }) })));
    await initializeLocalAccounts();
  });
  beforeEach(() => {
    saved = new Map([[ACCOUNTS_KEY, JSON.stringify(seed)]]); session = new Map();
    vi.stubGlobal("localStorage", storage(saved)); vi.stubGlobal("sessionStorage", storage(session));
    syncLocalAccounts();
  });
  it("checks credentials, restores the selected identity, and actually signs out", async () => {
    await expect(localSignIn("adi", "incorrect")).rejects.toThrow("incorrect");
    expect(sessionProfile()).toBeNull();
    expect(await localSignIn(" ADI ", initialPassword)).toMatchObject({ id: "adhiraj", displayName: "adhiraj" });
    expect(sessionProfile()?.id).toBe("adhiraj");
    localSignOut(); expect(sessionProfile()).toBeNull();
  });
  it("saves only the signed-in person's profile and rejects duplicate usernames", async () => {
    await localSignIn("veer", initialPassword);
    const profile = sessionProfile()!;
    expect(() => saveLocalProfile("prabh", { ...profile, username: "newname" })).toThrow("own profile");
    expect(() => saveLocalProfile("veer", { ...profile, username: "adi" })).toThrow("already in use");
    saveLocalProfile("veer", { ...profile, username: "veer.updated", displayName: "Veer V", bio: "Operations", avatar: "data:image/jpeg;base64,YQ==" });
    syncLocalAccounts(); expect(sessionProfile()).toMatchObject({ displayName: "Veer V", username: "veer.updated", bio: "Operations" });
    expect(useLocalProfiles.getState().profiles.find((p) => p.id === "prabh")?.username).toBe("prabh");
    expect(useLocalProfiles.getState().profiles[0]).not.toHaveProperty("credential");
    localSignOut(); expect((await localSignIn("veer.updated", initialPassword)).id).toBe("veer");
  });
  it("verifies the current password and replaces its salted hash without resetting other accounts", async () => {
    await localSignIn("prabh", initialPassword);
    await expect(changeLocalPassword("prabh", "wrong", "Replacement-password-43")).rejects.toThrow("incorrect");
    await expect(changeLocalPassword("prabh", initialPassword, "short")).rejects.toThrow("12–128");
    await changeLocalPassword("prabh", initialPassword, "Replacement-password-43");
    expect(saved.get(ACCOUNTS_KEY)).not.toContain("Replacement-password-43");
    localSignOut(); await expect(localSignIn("prabh", initialPassword)).rejects.toThrow("incorrect");
    expect((await localSignIn("prabh", "Replacement-password-43")).id).toBe("prabh");
    expect((await localSignIn("adi", initialPassword)).id).toBe("adhiraj");
  });
  it("keeps appearance preferences per person and rejects unsafe avatar formats", async () => {
    await localSignIn("adi", initialPassword);
    rememberLocalTheme("dark"); expect(sessionProfile()?.theme).toBe("dark");
    expect(() => saveLocalProfile("adhiraj", { ...sessionProfile()!, avatar: "data:image/svg+xml,<svg/>" })).toThrow("JPEG");
    await localSignIn("veer", initialPassword); expect(sessionProfile()?.theme).toBe("light");
    expect(useLocalProfiles.getState().profiles.find((p) => p.id === "adhiraj")?.theme).toBe("dark");
  });
  it("reports storage failures without changing the profile in memory", async () => {
    await localSignIn("adi", initialPassword);
    const before = useLocalProfiles.getState().profiles;
    vi.stubGlobal("localStorage", { getItem: storage(saved).getItem, setItem: () => { throw new Error("quota"); } });
    expect(() => saveLocalProfile("adhiraj", { ...sessionProfile()!, displayName: "Unsaved" })).toThrow("could not be saved");
    expect(useLocalProfiles.getState().profiles).toEqual(before);
  });
});
