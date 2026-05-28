import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import {
  connectSlack,
  createVsCodePairing,
  getCommunicationReadiness,
  getIntegrationStatuses,
  listCommunicationConnectors,
  listSlackChannels,
  revokeCommunicationConnector,
  revokeVsCodeConnector,
  syncCommunicationConnector,
  updateCommunicationConnector,
  type CommunicationConnector,
  type CommunicationConnectorReadiness,
  type SlackChannel
} from "../lib/api";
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

const VS_CODE_LOGO = <VsCodeLogo />;

const SLACK_LOGO = <SlackLogo />;

export function ConnectorsPage() {
  const projectId = useWorkspaceStore((state) => state.activeProjectId);
  const [vscode, setVscode] = useState<IntegrationStatus | null>(null);
  const [pairing, setPairing] = useState<{ pairingCode: string; expiresAt: string } | null>(null);
  const [slackReadiness, setSlackReadiness] = useState<CommunicationConnectorReadiness | null>(null);
  const [slackConnector, setSlackConnector] = useState<CommunicationConnector | null>(null);
  const [channels, setChannels] = useState<SlackChannel[]>([]);
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const slackConnected = slackConnector != null && ["connected", "syncing"].includes(slackConnector.status);
  const slackConfigured = slackReadiness?.readiness.canConnect === true || slackConnected;
  const selectedChannelSet = useMemo(() => new Set(selectedChannels), [selectedChannels]);

  const refresh = async () => {
    if (!projectId) return;
    setLoading(true);
    const [statuses, readiness, connectors] = await Promise.all([
      getIntegrationStatuses(projectId),
      getCommunicationReadiness(projectId),
      listCommunicationConnectors(projectId)
    ]);
    const slack = connectors.find((connector) => connector.provider === "slack") ?? null;
    const ready = readiness.find((item) => item.provider === "slack") ?? null;
    setVscode(statuses[0] ?? null);
    setSlackReadiness(ready);
    setSlackConnector(slack);
    setSelectedChannels(readStringArray((slack?.config?.channelIds ?? []) as unknown));
    setError(null);
    setLoading(false);
  };

  useEffect(() => {
    void refresh()
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load connector status."))
      .finally(() => setLoading(false));
  }, [projectId]);

  useEffect(() => {
    let isCancelled = false;
    if (!projectId || !slackConnector || !slackConnected) {
      setChannels([]);
      return;
    }
    void listSlackChannels(projectId, slackConnector.id)
      .then((items) => {
        if (!isCancelled) setChannels(items.filter((channel) => !channel.isArchived));
      })
      .catch((caught) => {
        if (!isCancelled) setError(caught instanceof Error ? caught.message : "Could not load Slack channels.");
      });
    return () => {
      isCancelled = true;
    };
  }, [projectId, slackConnector?.id, slackConnected]);

  const handleVsCodeConnect = async () => {
    setBusy("vscode");
    setError(null);
    try {
      if (!projectId) throw new Error("No active beta project is selected.");
      const next = await createVsCodePairing(projectId);
      setPairing(next);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create pairing code.");
    } finally {
      setBusy(null);
      void refresh().catch(() => undefined);
    }
  };

  const handleVsCodeRevoke = async () => {
    setBusy("vscode");
    setError(null);
    try {
      if (!projectId) throw new Error("No active beta project is selected.");
      await revokeVsCodeConnector(projectId);
      setPairing(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not revoke connector.");
    } finally {
      setBusy(null);
      void refresh().catch(() => undefined);
    }
  };

  const handleSlackConnect = async () => {
    setBusy("slack-connect");
    setError(null);
    try {
      if (!projectId) throw new Error("No active beta project is selected.");
      const result = await connectSlack(projectId);
      if (!result.redirectUrl) throw new Error("Slack did not return an OAuth redirect URL.");
      window.location.assign(result.redirectUrl);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not start Slack OAuth.");
      setBusy(null);
    }
  };

  const toggleChannel = (channelId: string) => {
    setSelectedChannels((current) =>
      current.includes(channelId) ? current.filter((id) => id !== channelId) : [...current, channelId]
    );
  };

  const handleSaveSlackChannels = async () => {
    if (!projectId || !slackConnector) return;
    setBusy("slack-save");
    setError(null);
    try {
      const channelNames = channels
        .filter((channel) => selectedChannelSet.has(channel.id))
        .map((channel) => channel.name);
      await updateCommunicationConnector(projectId, slackConnector.id, {
        config: {
          channelIds: selectedChannels,
          channelNames,
          includeThreads: true,
          includeDms: false,
          includeBotMessages: false
        }
      });
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save Slack channel selection.");
    } finally {
      setBusy(null);
    }
  };

  const handleSlackSync = async () => {
    if (!projectId || !slackConnector) return;
    setBusy("slack-sync");
    setError(null);
    try {
      await syncCommunicationConnector(projectId, slackConnector.id);
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not sync Slack messages.");
    } finally {
      setBusy(null);
    }
  };

  const handleSlackRevoke = async () => {
    if (!projectId || !slackConnector) return;
    setBusy("slack-revoke");
    setError(null);
    try {
      await revokeCommunicationConnector(projectId, slackConnector.id);
      setChannels([]);
      setSelectedChannels([]);
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not disconnect Slack.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="h-full overflow-y-auto bg-bg px-8 py-10">
      <div className="mb-8 max-w-[720px]">
        <p className="font-mono text-[11px] tracking-[0.18em] text-[#B8543D]">CONNECTORS</p>
        <h1 className="mt-2 font-sans text-[40px] font-light leading-none tracking-tight text-[#1A1612]">Connectors</h1>
        <p className="mt-2 font-sans text-[13px] leading-6 text-[#78716C]">
          Connect VS Code and selected Slack channels to the same project memory Socrates uses.
        </p>
        {error ? (
          <p className="mt-4 rounded-xl border border-[#9E3B2E]/20 bg-white px-4 py-3 font-sans text-[13px] text-[#9E3B2E]">
            {error}
          </p>
        ) : null}
      </div>

      <motion.div
        initial="hidden"
        animate="visible"
        variants={{ visible: { transition: { staggerChildren: 0.05 } } }}
        className="grid max-w-[980px] gap-5 lg:grid-cols-2"
      >
        <motion.div variants={cardVariants} className={connectorCardClass(vscode?.connected === true)}>
          <ConnectorHeader
            logo={VS_CODE_LOGO}
            title="VS Code"
            description="Ask Socrates from your editor using uploaded project memory."
          />

          {vscode?.connected ? (
            <div className="mt-4 space-y-3">
              <StatusPill tone="success">Connected</StatusPill>
              <button
                type="button"
                disabled={busy === "vscode"}
                className="orch-btn-secondary w-full disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => void handleVsCodeRevoke()}
              >
                Revoke
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy === "vscode"}
              className="orch-btn-secondary mt-4 w-full disabled:cursor-not-allowed disabled:opacity-50"
              onClick={() => void handleVsCodeConnect()}
            >
              {busy === "vscode" ? "Creating code..." : "Connect"}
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

        <motion.div variants={cardVariants} className={connectorCardClass(slackConnected)}>
          <ConnectorHeader
            logo={SLACK_LOGO}
            title="Slack"
            description="Connect selected Slack channels so Socrates can answer from project discussions."
          />

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {slackConnected ? <StatusPill tone="success">Connected</StatusPill> : null}
            {!slackConfigured ? <StatusPill tone="warning">Not configured</StatusPill> : null}
            {slackConnector?.status === "syncing" ? <StatusPill tone="neutral">Syncing</StatusPill> : null}
            {slackConnector?.lastError ? <StatusPill tone="warning">Needs attention</StatusPill> : null}
          </div>

          {!slackConnected ? (
            <button
              type="button"
              disabled={loading || !slackConfigured || busy === "slack-connect"}
              className="orch-btn-secondary mt-4 w-full disabled:cursor-not-allowed disabled:opacity-50"
              onClick={() => void handleSlackConnect()}
            >
              {loading ? "Checking Slack..." : busy === "slack-connect" ? "Opening Slack..." : "Connect Slack"}
            </button>
          ) : (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-[rgba(26,22,18,0.08)] bg-[#FAF8F5] p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.16em] text-[#78716C]">CHANNELS</p>
                    <p className="mt-1 font-sans text-[13px] text-[#1A1612]">
                      {selectedChannels.length ? `${selectedChannels.length} selected` : "Choose channels to sync"}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy === "slack-save"}
                    className="rounded-lg border border-[rgba(26,22,18,0.08)] bg-white px-3 py-2 font-sans text-[12px] text-[#1A1612] hover:bg-[#FAF8F5] disabled:opacity-50"
                    onClick={() => void handleSaveSlackChannels()}
                  >
                    Save
                  </button>
                </div>
                <div className="mt-3 max-h-[210px] space-y-2 overflow-y-auto">
                  {channels.length ? (
                    channels.map((channel) => (
                      <label
                        key={channel.id}
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-lg bg-white px-3 py-2 font-sans text-[12px] text-[#3D3834]"
                      >
                        <span className="truncate">#{channel.name}</span>
                        <input
                          type="checkbox"
                          checked={selectedChannelSet.has(channel.id)}
                          onChange={() => toggleChannel(channel.id)}
                        />
                      </label>
                    ))
                  ) : (
                    <p className="font-sans text-[12px] leading-5 text-[#78716C]">
                      No channels loaded yet. Slack must be authorized with channel read scopes.
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={busy === "slack-sync" || selectedChannels.length === 0}
                  className="orch-btn-secondary disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={() => void handleSlackSync()}
                >
                  {busy === "slack-sync" ? "Syncing..." : "Sync selected"}
                </button>
                <button
                  type="button"
                  disabled={busy === "slack-revoke"}
                  className="rounded-xl border border-[#9E3B2E]/20 px-4 py-3 font-sans text-[13px] font-medium text-[#9E3B2E] transition-colors hover:bg-[#9E3B2E]/5 disabled:opacity-50"
                  onClick={() => void handleSlackRevoke()}
                >
                  Disconnect
                </button>
              </div>

              {slackConnector?.lastSyncedAt ? (
                <p className="font-sans text-[12px] text-[#78716C]">
                  Last synced {new Date(slackConnector.lastSyncedAt).toLocaleString()}.
                </p>
              ) : null}
            </div>
          )}

          {!slackConfigured ? (
            <p className="mt-3 font-sans text-[12px] leading-5 text-[#78716C]">
              Slack app credentials are not configured on the beta API yet. The card is visible, but OAuth is gated.
            </p>
          ) : null}
        </motion.div>
      </motion.div>
    </section>
  );
}

function ConnectorHeader({ logo, title, description }: { logo: ReactNode; title: string; description: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[#FAF8F5]">{logo}</span>
      <div>
        <p className="font-sans text-[16px] font-medium text-[#1A1612]">{title}</p>
        <p className="mt-0.5 font-sans text-[12px] leading-5 text-[#78716C]">{description}</p>
      </div>
    </div>
  );
}

function StatusPill({ children, tone }: { children: ReactNode; tone: "success" | "warning" | "neutral" }) {
  const className =
    tone === "success"
      ? "bg-[#2D4A3E]/10 text-[#2D4A3E]"
      : tone === "warning"
        ? "bg-[#B8543D]/10 text-[#B8543D]"
        : "bg-[rgba(26,22,18,0.06)] text-[#5A5450]";
  return <span className={`rounded-full px-3 py-1 font-sans text-[12px] ${className}`}>{children}</span>;
}

function connectorCardClass(active: boolean) {
  return [
    "rounded-xl border bg-white p-5",
    active ? "border-[#2D4A3E]" : "border-[rgba(26,22,18,0.08)]"
  ].join(" ");
}

function readStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function SlackLogo() {
  return (
    <svg viewBox="0 0 122.8 122.8" className="h-[24px] w-[24px]" role="img" aria-label="Slack">
      <path
        fill="#36C5F0"
        d="M26.4 77.2c0 7.3-5.9 13.2-13.2 13.2S0 84.5 0 77.2C0 69.9 5.9 64 13.2 64h13.2v13.2Zm6.6 0c0-7.3 5.9-13.2 13.2-13.2s13.2 5.9 13.2 13.2v33c0 7.3-5.9 13.2-13.2 13.2S33 117.5 33 110.2v-33Z"
      />
      <path
        fill="#2EB67D"
        d="M45.9 26.4c-7.3 0-13.2-5.9-13.2-13.2S38.6 0 45.9 0s13.2 5.9 13.2 13.2v13.2H45.9Zm0 6.6c7.3 0 13.2 5.9 13.2 13.2s-5.9 13.2-13.2 13.2h-33C5.6 59.4-.3 53.5-.3 46.2S5.6 33 12.9 33h33Z"
      />
      <path
        fill="#ECB22E"
        d="M96.4 45.9c0-7.3 5.9-13.2 13.2-13.2s13.2 5.9 13.2 13.2-5.9 13.2-13.2 13.2H96.4V45.9Zm-6.6 0c0 7.3-5.9 13.2-13.2 13.2s-13.2-5.9-13.2-13.2v-33C63.4 5.6 69.3-.3 76.6-.3s13.2 5.9 13.2 13.2v33Z"
      />
      <path
        fill="#E01E5A"
        d="M76.9 96.4c7.3 0 13.2 5.9 13.2 13.2s-5.9 13.2-13.2 13.2-13.2-5.9-13.2-13.2V96.4h13.2Zm0-6.6c-7.3 0-13.2-5.9-13.2-13.2s5.9-13.2 13.2-13.2h33c7.3 0 13.2 5.9 13.2 13.2s-5.9 13.2-13.2 13.2h-33Z"
      />
    </svg>
  );
}

function VsCodeLogo() {
  return (
    <svg viewBox="0 0 256 256" className="h-[24px] w-[24px]" role="img" aria-label="Visual Studio Code">
      <path fill="#2489CA" d="M246.6 35.7 195.2 11a15.1 15.1 0 0 0-17.2 3L28.7 150.2 8.7 135a10.1 10.1 0 0 0-12.9.6l-6.4 5.8a10.1 10.1 0 0 0-.1 14.9l28.1 25.5-28.1 25.5a10.1 10.1 0 0 0 .1 14.9l6.4 5.8a10.1 10.1 0 0 0 12.9.6l20-15.2L178 242.1a15.1 15.1 0 0 0 17.2 3l51.4-24.7a15.1 15.1 0 0 0 8.6-13.6V49.3a15.1 15.1 0 0 0-8.6-13.6Z" />
      <path fill="#1070B3" d="M191.4 61.5 78.1 181.8l113.3 120.3V61.5Z" opacity=".45" transform="translate(0 -53)" />
      <path fill="#3C99D4" d="M195.2 11a15.1 15.1 0 0 0-17.2 3L34 145.5l43.9 36.3L191.4 61.5v132.9L77.9 74.1 34 110.4 178 242.1a15.1 15.1 0 0 0 17.2 3l51.4-24.7a15.1 15.1 0 0 0 8.6-13.6V49.3a15.1 15.1 0 0 0-8.6-13.6L195.2 11Z" />
    </svg>
  );
}
