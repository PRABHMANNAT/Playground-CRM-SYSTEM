import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Camera, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiJson, canUseMockFallback } from "../lib/api";
import { changeLocalPassword, saveLocalProfile, useLocalProfiles, type LocalProfile } from "../features/accounts/localAccounts";
import { FounderAvatar } from "../components/ui/FounderAvatar";
import { FOUNDERS } from "../features/company/types";
import "../styles/accounts.css";

async function readPhoto(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose a JPEG, PNG, or WebP image.");
  if (file.size > 5_000_000) throw new Error("Choose a photo smaller than 5 MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image(); image.src = url; await image.decode();
    const canvas = document.createElement("canvas"); canvas.width = 256; canvas.height = 256;
    const context = canvas.getContext("2d"); if (!context) throw new Error("This browser could not process the photo.");
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, 256, 256);
    return canvas.toDataURL("image/jpeg", 0.88);
  } finally { URL.revokeObjectURL(url); }
}

function ProfileEditor({ profile }: { profile: LocalProfile }) {
  const { signOut, refreshUser } = useAuth();
  const local = canUseMockFallback();
  const [profileBusy, setProfileBusy] = useState(false);
  const [draft, setDraft] = useState(profile);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const update = <K extends keyof LocalProfile>(key: K, value: LocalProfile[K]) => { setDraft((state) => ({ ...state, [key]: value })); setMessage(""); };
  const role = FOUNDERS.find((founder) => founder.id === profile.id)?.role;
  return <div className="orch-page pg-personal-settings"><header className="pg-account-header"><div><Link to="/settings"><ArrowLeft size={14} />Workspace settings</Link><h1>Personal settings<span>.</span></h1><p>A workspace profile that feels like you.</p></div><button className="workspace-button" onClick={() => void signOut()}><LogOut size={15} />Sign out</button></header><div className="pg-settings-layout"><aside className="pg-settings-identity"><FounderAvatar person={profile.id} size={86} /><h2>{profile.displayName}</h2><p>@{profile.username} · {role}</p><nav aria-label="Personal settings sections"><a href="#profile-details"><UserRound size={16} />Profile & preferences</a><a href="#profile-password"><ShieldCheck size={16} />Password</a></nav><small>Changes belong to your account. Tasks and company records stay shared.</small></aside><div className="pg-settings-forms"><form id="profile-details" className="pg-profile-card" onSubmit={async (event) => { event.preventDefault(); if (profileBusy) return; setProfileBusy(true); setError(""); setMessage(""); try { if (local) saveLocalProfile(profile.id, draft); else { const { id: _id, userId: _userId, ...input } = draft; await apiJson("/v1/auth/me", { method: "PATCH", body: JSON.stringify({ ...input, avatar: draft.avatar ?? null }) }); await refreshUser(); } setMessage("Profile and preferences saved."); } catch (caught) { setError((caught as Error).message); } finally { setProfileBusy(false); } }}><header><span className="pg-account-kicker">Make it yours</span><h2>Profile & preferences</h2></header><div className="pg-photo-editor">{draft.avatar ? <img src={draft.avatar} alt="New profile preview" /> : <FounderAvatar person={profile.id} size={76} original />}<div><button className="workspace-button" type="button" disabled={photoBusy} onClick={() => input.current?.click()}><Camera size={15} />{photoBusy ? "Reading photo…" : "Change photo"}</button><button type="button" className="pg-text-button" disabled={photoBusy || !draft.avatar} onClick={() => update("avatar", undefined)}>Use original photo</button><small>JPEG, PNG, or WebP. Up to 5 MB. Cropped to a square.</small></div><input ref={input} type="file" hidden accept="image/jpeg,image/png,image/webp" aria-label="Upload profile photo" onChange={async (event) => { const file = event.target.files?.[0]; event.target.value = ""; if (!file) return; setPhotoBusy(true); setError(""); try { update("avatar", await readPhoto(file)); } catch (caught) { setError((caught as Error).message); } finally { setPhotoBusy(false); } }} /></div><div className="pg-profile-fields"><label>Display name<input required maxLength={60} autoComplete="name" value={draft.displayName} onChange={(event) => update("displayName", event.target.value)} /></label><label>Username<input required minLength={3} maxLength={32} autoComplete="username" autoCapitalize="none" spellCheck={false} value={draft.username} onChange={(event) => update("username", event.target.value)} /></label><label className="pg-field-wide">Contact email <small>Optional · no email is sent</small><input type="email" autoComplete="email" maxLength={254} value={draft.email} onChange={(event) => update("email", event.target.value)} placeholder="Add an email address" /></label><label className="pg-field-wide">About you<textarea rows={2} maxLength={240} value={draft.bio} onChange={(event) => update("bio", event.target.value)} placeholder="A little about your work…" /></label><label>Appearance<select value={draft.theme} onChange={(event) => update("theme", event.target.value as LocalProfile["theme"])}><option value="light">Light</option><option value="dark">Dark</option><option value="auto">Follow system</option></select></label><label>Time zone<select value={draft.timezone} onChange={(event) => update("timezone", event.target.value)}>{Array.from(new Set([draft.timezone, "Asia/Kolkata", "Australia/Sydney", "Europe/London", "America/New_York", "America/Los_Angeles", "UTC"])).map((zone) => <option key={zone} value={zone}>{zone.replace(/_/g, " ")}</option>)}</select></label></div>{error && <p className="pg-account-error" role="alert">{error}</p>}{message && <p className="pg-account-success" role="status">{message}</p>}<footer><small>{local ? "Saved only in this browser." : "Saved to your workspace account."}</small><button className="pg-account-primary" disabled={photoBusy || profileBusy} type="submit">{profileBusy ? "Saving…" : "Save changes"}</button></footer></form><form id="profile-password" className="pg-profile-card" onSubmit={async (event) => { event.preventDefault(); if (passwordBusy) return; setPasswordError(""); setPasswordMessage(""); if (newPassword !== confirmPassword) { setPasswordError("New passwords do not match."); return; } setPasswordBusy(true); try { if (local) await changeLocalPassword(profile.id, currentPassword, newPassword); else { await apiJson("/v1/auth/password", { method: "POST", body: JSON.stringify({ currentPassword, newPassword }) }); await signOut(); } setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); setPasswordMessage("Password changed. Use your new password next time you sign in."); } catch (caught) { setPasswordError((caught as Error).message); } finally { setPasswordBusy(false); } }}><header><span className="pg-account-kicker">Your account</span><h2>Change password</h2><p>Use at least 12 characters. Each teammate has their own password.</p></header><label>Current password<input type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></label><div className="pg-profile-fields"><label>New password<input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></label><label>Confirm new password<input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label></div>{passwordError && <p className="pg-account-error" role="alert">{passwordError}</p>}{passwordMessage && <p className="pg-account-success" role="status">{passwordMessage}</p>}<footer><small>{local ? "Browser data clearing resets local accounts." : "Changing your password revokes existing refresh sessions."}</small><button className="workspace-button" disabled={passwordBusy} type="submit">{passwordBusy ? "Updating…" : "Update password"}</button></footer></form></div></div></div>;
}
export function ProfileSettingsPage() {
  const { user } = useAuth();
  const profile = useLocalProfiles((state) => state.profiles.find((p) => p.id === user?.id || p.userId === user?.id));
  if (!profile) return <div className="orch-page"><h1>Personal settings</h1><p>Loading your workspace profile…</p><Link to="/settings">Workspace settings</Link></div>;
  return <ProfileEditor key={profile.id} profile={profile} />;
}
