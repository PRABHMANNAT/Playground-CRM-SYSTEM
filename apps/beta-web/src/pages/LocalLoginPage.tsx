import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ArrowUpRight, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { FounderAvatar } from "../components/ui/FounderAvatar";
import { PlaygroundMark } from "../components/shell/NavRail";
import { FOUNDERS } from "../features/company/types";
import { useLocalProfiles } from "../features/accounts/localAccounts";
import "../styles/accounts.css";

export function LocalLoginPage() {
  const { status, signIn, error: setupError, retry } = useAuth();
  const profiles = useLocalProfiles((state) => state.profiles);
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (status === "authenticated") return <Navigate to="/dashboard" replace />;
  if (status === "loading") return <main className="grid min-h-screen place-items-center" role="status">Opening Playground HQ…</main>;
  return <main className="pg-login"><section className="pg-login-story"><div className="pg-login-watermark" aria-hidden="true"><PlaygroundMark /></div><div className="pg-login-brand"><span><img src="/playground-mark-white.png" alt="" aria-hidden="true" /></span>playground.</div><div className="pg-login-story-copy"><span className="pg-account-kicker">Your team. Your workspace.</span><h1>Good work<br />starts together<span>.</span></h1><p>Everything you need, in one place.</p><div className="pg-login-team">{(profiles.length ? profiles : FOUNDERS).map((profile) => <FounderAvatar person={profile.id} key={profile.id} size={54} />)}<span>Built together.<br />Ready for what's next.</span></div></div></section><section className="pg-login-panel"><div className="pg-login-form"><span className="pg-account-kicker">Welcome back</span><h2>Make yourself at home.</h2><p>Sign in with your personal workspace account.</p><form onSubmit={async (event) => { event.preventDefault(); if (busy) return; setBusy(true); setError(""); try { await signIn({ email: username, password }); setPassword(""); navigate("/dashboard", { replace: true }); } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not sign in."); } finally { setBusy(false); } }}><label>Username<input autoComplete="username" autoCapitalize="none" spellCheck={false} required value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Your username" disabled={busy} /></label><label>Password<span className="pg-password-input"><input type={visible ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" disabled={busy} /><button type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>{(error || setupError) && <p role="alert" className="pg-account-error">{error || setupError}</p>}<button className="pg-account-primary" type="submit" disabled={busy || status === "error"}>{busy ? "Signing in…" : "Enter workspace"}<ArrowUpRight size={19} /></button>{status === "error" && <button type="button" className="workspace-button" onClick={() => void retry()}>Retry connection</button>}</form></div></section></main>;
}
