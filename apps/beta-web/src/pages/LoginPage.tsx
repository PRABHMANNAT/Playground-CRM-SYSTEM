import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRightIcon } from "../components/ui/AppIcons";
import OmniLogo from "../components/ui/OmniLogo";
import { useAuth } from "../context/AuthContext";

const cardTransition = {
  duration: 0.4,
  ease: [0.22, 1, 0.36, 1] as const
};

export function LoginPage() {
  const navigate = useNavigate();
  const { status, activeProject, signIn, createAccount, joinWorkspace } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup" | "join">("signin");
  const [displayName, setDisplayName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status === "authenticated" && activeProject) {
      navigate("/memory", { replace: true });
    }
  }, [activeProject, navigate, status]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "signup") {
        await createAccount({
          orgName: orgName.trim(),
          displayName: displayName.trim(),
          email: email.trim(),
          password,
          projectName: projectName.trim()
        });
      } else if (mode === "join") {
        await joinWorkspace({
          email: email.trim(),
          password,
          code: inviteCode.trim().toUpperCase()
        });
      } else {
        await signIn({
          email: email.trim(),
          password,
          projectName: projectName.trim() || undefined
        });
      }
      navigate("/memory", { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  const canSubmit =
    email.trim().length > 0 &&
    password.length >= 8 &&
    (mode === "signin" ||
      (mode === "join" && /^ORCH-[A-Z0-9]{6}-[A-Z0-9]{6}$/i.test(inviteCode.trim())) ||
      (displayName.trim().length >= 2 && orgName.trim().length >= 2 && projectName.trim().length >= 2));

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-6 py-10">
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={cardTransition}
        className="solid-card w-full max-w-[520px] p-10"
      >
        <div className="text-center">
          <div className="flex justify-center">
            <OmniLogo size={58} />
          </div>
          <h1 className="mt-4 font-sans text-[48px] leading-none text-[#1A1612]">OrchestraOS</h1>
          <p className="mt-2 font-sans text-[14px] text-[#78716C]">Project memory, Socrates, and VS Code.</p>
        </div>

        <div className="mt-10 grid grid-cols-3 rounded-2xl bg-[#FAF8F5] p-1">
          {(["signin", "join", "signup"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setMode(item);
                setError(null);
              }}
              className={[
                "rounded-xl px-4 py-2.5 font-sans text-[13px] transition-colors",
                mode === item ? "bg-white text-[#1A1612] shadow-sm" : "text-[#78716C] hover:text-[#1A1612]"
              ].join(" ")}
            >
              {item === "signin" ? "Sign in" : item === "join" ? "Join workspace" : "Create beta workspace"}
            </button>
          ))}
        </div>

        <form onSubmit={(event) => void submit(event)} className="mt-8 space-y-4">
          {mode === "signup" ? (
            <>
              <Field label="Your name" value={displayName} onChange={setDisplayName} autoComplete="name" />
              <Field label="Organization" value={orgName} onChange={setOrgName} autoComplete="organization" />
              <Field label="Project name" value={projectName} onChange={setProjectName} autoComplete="off" />
            </>
          ) : mode === "join" ? (
            <Field
              label="Workspace invite code"
              value={inviteCode}
              onChange={(value) => setInviteCode(value.toUpperCase())}
              autoComplete="off"
              placeholder="ORCH-ABC123-DEF456"
            />
          ) : (
            <Field
              label="Project name if this account has no project yet"
              value={projectName}
              onChange={setProjectName}
              autoComplete="off"
              required={false}
            />
          )}

          <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
          <Field label="Password" type="password" value={password} onChange={setPassword} autoComplete={mode === "signin" ? "current-password" : "new-password"} />

          {error ? (
            <div className="rounded-xl border border-[#9E3B2E]/20 bg-[#9E3B2E]/5 px-4 py-3">
              <p className="font-sans text-[13px] leading-5 text-[#9E3B2E]">{error}</p>
            </div>
          ) : null}

          <motion.button
            type="submit"
            disabled={!canSubmit || busy}
            whileHover={canSubmit && !busy ? { scale: 1.01 } : undefined}
            whileTap={canSubmit && !busy ? { scale: 0.98 } : undefined}
            className="flex h-[54px] w-full items-center justify-center gap-3 rounded-2xl bg-[#1A1612] font-sans text-[15px] font-medium text-white transition-colors hover:bg-[#2A241F] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Connecting..." : mode === "signin" ? "Open beta" : mode === "join" ? "Join workspace" : "Create beta"}
            <ArrowRightIcon className="h-[18px] w-[18px]" />
          </motion.button>
        </form>
      </motion.section>
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
  placeholder,
  required = true
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="font-sans text-[12px] text-[#78716C]">{label}</span>
      <input
        required={required}
        type={type}
        value={value}
        autoComplete={autoComplete}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 w-full rounded-xl border border-[rgba(26,22,18,0.08)] bg-white px-3.5 py-2.5 font-sans text-[14px] text-[#1A1612] outline-none transition-colors focus:border-[#B8543D]"
      />
    </label>
  );
}
