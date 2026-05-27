import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { createVsCodePairing, getIntegrationStatuses, revokeVsCodeConnector } from "../lib/api";
import type { IntegrationStatus } from "../lib/types";
import { useWorkspaceStore } from "../store/workspaceStore";

const cardVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const }
  }
};

const VS_CODE_LOGO = (
  <img src="https://cdn.simpleicons.org/visualstudiocode/007ACC" alt="" className="h-[22px] w-[22px]" />
);

export function ConnectorsPage() {
  const projectId = useWorkspaceStore((state) => state.activeProjectId);
  const [vscode, setVscode] = useState<IntegrationStatus | null>(null);
  const [pairing, setPairing] = useState<{ pairingCode: string; expiresAt: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    if (!projectId) return;
    const statuses = await getIntegrationStatuses(projectId);
    setVscode(statuses[0] ?? null);
    setError(null);
  };

  useEffect(() => {
    void refresh().catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load connector status."));
  }, [projectId]);

  const handleConnect = async () => {
    setBusy(true);
    setError(null);
    try {
      if (!projectId) throw new Error("No active beta project is selected.");
      const next = await createVsCodePairing(projectId);
      setPairing(next);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create pairing code.");
    } finally {
      setBusy(false);
      void refresh().catch(() => undefined);
    }
  };

  const handleRevoke = async () => {
    setBusy(true);
    setError(null);
    try {
      if (!projectId) throw new Error("No active beta project is selected.");
      await revokeVsCodeConnector(projectId);
      setPairing(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not revoke connector.");
    } finally {
      setBusy(false);
      void refresh().catch(() => undefined);
    }
  };

  return (
    <section className="h-full overflow-y-auto bg-bg px-8 py-10">
      <div className="mb-8 max-w-[680px]">
        <p className="font-mono text-[11px] tracking-[0.18em] text-[#B8543D]">CONNECTORS</p>
        <h1 className="mt-2 font-sans text-[40px] font-light leading-none tracking-tight text-[#1A1612]">Connectors</h1>
        <p className="mt-2 font-sans text-[13px] leading-6 text-[#78716C]">
          Ask Socrates from your editor using this project's uploaded docs. The connector is read-only and never uploads your workspace automatically.
        </p>
        {error ? (
          <p className="mt-4 rounded-xl border border-[#9E3B2E]/20 bg-white px-4 py-3 font-sans text-[13px] text-[#9E3B2E]">
            {error}
          </p>
        ) : null}
      </div>

      <motion.div initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.05 } } }}>
        <motion.div
          variants={cardVariants}
          className={[
            "max-w-[420px] rounded-xl border bg-white p-5",
            vscode?.connected ? "border-[#2D4A3E]" : "border-[rgba(26,22,18,0.08)]"
          ].join(" ")}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[#FAF8F5]">
              {VS_CODE_LOGO}
            </span>
            <div>
              <p className="font-sans text-[16px] font-medium text-[#1A1612]">VS Code</p>
              <p className="mt-0.5 font-sans text-[12px] text-[#78716C]">
                Ask Socrates from your editor using uploaded project memory.
              </p>
            </div>
          </div>

          {vscode?.connected ? (
            <div className="mt-4 space-y-3">
              <p className="font-sans text-[12px] text-[#2D4A3E]">Connected</p>
              <button
                type="button"
                disabled={busy}
                className="orch-btn-secondary w-full disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => void handleRevoke()}
              >
                Revoke
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              className="orch-btn-secondary mt-4 w-full disabled:cursor-not-allowed disabled:opacity-50"
              onClick={() => void handleConnect()}
            >
              {busy ? "Creating code..." : "Connect"}
            </button>
          )}

          {pairing ? (
            <div className="mt-5 rounded-xl border border-[rgba(26,22,18,0.08)] bg-[#FAF8F5] p-4">
              <p className="font-mono text-[10px] tracking-[0.16em] text-[#78716C]">PAIRING CODE</p>
              <p className="mt-2 select-all font-mono text-[20px] tracking-[0.08em] text-[#1A1612]">{pairing.pairingCode}</p>
              <p className="mt-2 font-sans text-[12px] leading-5 text-[#78716C]">
                In VS Code, run Orchestra: Connect Project and enter this one-time code. It expires at{" "}
                {new Date(pairing.expiresAt).toLocaleTimeString()}.
              </p>
            </div>
          ) : null}
        </motion.div>
      </motion.div>
    </section>
  );
}
