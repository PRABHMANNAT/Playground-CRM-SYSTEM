import { create } from "zustand";
import type { AuthUser } from "../../lib/api";

export type LocalProfile = { id: string; userId?: string; username: string; displayName: string; email: string; bio: string; timezone: string; theme: "light" | "dark" | "auto"; avatar?: string };
type Credential = { salt: string; hash: string; iterations: number };
type LocalAccount = LocalProfile & { credential: Credential };
export const ACCOUNTS_KEY = "playground-local-accounts-v1";
const SESSION_KEY = "playground-local-session-v1";
const IDS = ["adhiraj", "veer", "prabh"];
let accounts: LocalAccount[] = [];
let initialization: Promise<void> | undefined;
export const useLocalProfiles = create<{ profiles: LocalProfile[] }>(() => ({ profiles: [] }));

function validAccounts(value: unknown): value is LocalAccount[] {
  return Array.isArray(value) && value.length === 3 && IDS.every((id) => value.some((a) => a.id === id)) && value.every((a) =>
    typeof a.username === "string" && typeof a.displayName === "string" && typeof a.timezone === "string" && ["light", "dark", "auto"].includes(a.theme) &&
    /^[a-f0-9]{32}$/.test(a.credential?.salt) && /^[a-f0-9]{64}$/.test(a.credential?.hash) && Number.isInteger(a.credential?.iterations) && a.credential.iterations >= 100000 && a.credential.iterations <= 1000000);
}
function publish(next: LocalAccount[]) {
  accounts = next;
  useLocalProfiles.setState({ profiles: next.map(({ credential: _credential, ...profile }) => profile) });
}
function persist(next: LocalAccount[]) {
  try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(next)); }
  catch { throw new Error("Your changes could not be saved. Free some browser storage and try again."); }
  publish(next);
}
export function syncLocalAccounts() {
  const saved = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) ?? "null");
  if (validAccounts(saved)) publish(saved);
}
export async function initializeLocalAccounts() {
  if (!initialization) initialization = (async () => {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (raw) {
      const saved: unknown = JSON.parse(raw);
      if (!validAccounts(saved)) throw new Error("Local account data could not be read. Your workspace data has not been changed.");
      publish(saved); return;
    }
    const response = await fetch("/local-accounts.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Local accounts need setup. Run node scripts/setup-local-accounts.mjs in the project folder.");
    const seed = await response.json();
    if (!validAccounts(seed.accounts)) throw new Error("Local account setup is incomplete. Check the local account seed file.");
    persist(seed.accounts);
  })().catch((error) => { initialization = undefined; throw error; });
  return initialization;
}
const bytes = (hex: string) => new Uint8Array(hex.match(/.{2}/g)!.map((part) => parseInt(part, 16)));
const hex = (buffer: ArrayBuffer) => Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
export async function passwordHash(password: string, credential: Pick<Credential, "salt" | "iterations">) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes(credential.salt), iterations: credential.iterations }, key, 256));
}
export function asAuthUser(profile: LocalProfile): AuthUser {
  return { id: profile.id, orgId: "local-org", email: profile.email, displayName: profile.displayName, globalRole: "member", workspaceRoleDefault: "manager" };
}
export function sessionProfile() {
  const id = sessionStorage.getItem(SESSION_KEY);
  return useLocalProfiles.getState().profiles.find((profile) => profile.id === id) ?? null;
}
export async function localSignIn(username: string, password: string) {
  await initializeLocalAccounts(); syncLocalAccounts();
  const account = accounts.find((a) => a.username.toLowerCase() === username.trim().toLowerCase());
  if (!account || await passwordHash(password, account.credential) !== account.credential.hash) throw new Error("Username or password is incorrect.");
  sessionStorage.setItem(SESSION_KEY, account.id);
  return asAuthUser(account);
}
export function localSignOut() { sessionStorage.removeItem(SESSION_KEY); }
export function rememberLocalTheme(theme: LocalProfile["theme"]) {
  if (!accounts.length) return;
  const profile = sessionProfile();
  if (profile && profile.theme !== theme) {
    syncLocalAccounts();
    persist(accounts.map((account) => account.id === profile.id ? { ...account, theme } : account));
  }
}
export function saveLocalProfile(id: string, input: Omit<LocalProfile, "id">) {
  if (sessionProfile()?.id !== id) throw new Error("Sign in to edit your own profile.");
  syncLocalAccounts();
  const username = input.username.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(username)) throw new Error("Use 3–32 letters, numbers, dots, underscores, or hyphens for your username.");
  if (accounts.some((a) => a.id !== id && a.username === username)) throw new Error("This username is already in use.");
  if (!input.displayName.trim() || input.displayName.trim().length > 60) throw new Error("Enter a display name of 1–60 characters.");
  if (input.bio.length > 240) throw new Error("Keep your bio under 240 characters.");
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) throw new Error("Enter a valid email address.");
  if (input.avatar && (!/^data:image\/(jpeg|png|webp);base64,/.test(input.avatar) || input.avatar.length > 400000)) throw new Error("Choose a smaller JPEG, PNG, or WebP photo.");
  try { new Intl.DateTimeFormat(undefined, { timeZone: input.timezone }); } catch { throw new Error("Choose a valid time zone."); }
  if (!["light", "dark", "auto"].includes(input.theme)) throw new Error("Choose an appearance.");
  persist(accounts.map((account) => account.id === id ? { ...account, ...input, id, username, displayName: input.displayName.trim(), email: input.email.trim(), bio: input.bio.trim() } : account));
}
export async function changeLocalPassword(id: string, current: string, next: string) {
  if (sessionProfile()?.id !== id) throw new Error("Sign in to change your password.");
  syncLocalAccounts();
  const account = accounts.find((a) => a.id === id)!;
  if (await passwordHash(current, account.credential) !== account.credential.hash) throw new Error("Current password is incorrect.");
  if (next.length < 12 || next.length > 128) throw new Error("Use a password of 12–128 characters.");
  if (next === current) throw new Error("Choose a different password.");
  const credential = { salt: hex(crypto.getRandomValues(new Uint8Array(16)).buffer), iterations: 600000, hash: "" };
  credential.hash = await passwordHash(next, credential);
  syncLocalAccounts();
  persist(accounts.map((a) => a.id === id ? { ...a, credential } : a));
}
