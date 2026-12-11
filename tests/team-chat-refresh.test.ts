import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("../apps/beta-web/src/context/AuthContext", () => ({ useAuth: vi.fn() }));
vi.mock("../apps/beta-web/src/lib/api", () => ({ apiJson: vi.fn(), ApiError: class extends Error {} }));
import { apiJson } from "../apps/beta-web/src/lib/api";
import { useTeamChatStore } from "../apps/beta-web/src/features/team-chat/store";

describe("live chat refresh", () => {
  const scope = "user:project";
  beforeEach(() => {
    vi.resetAllMocks();
    useTeamChatStore.setState({ workspaces: {}, errors: {} });
  });
  it("retains references for identical responses and clears a recovered error", async () => {
    const workspace = { conversations: [], people: [], mentions: [] };
    useTeamChatStore.setState({ workspaces: { [scope]: workspace }, errors: { [scope]: "offline" } });
    vi.mocked(apiJson).mockResolvedValue(structuredClone(workspace));
    await useTeamChatStore.getState().refreshLive(scope);
    expect(useTeamChatStore.getState().workspaces[scope]).toBe(workspace);
    expect(useTeamChatStore.getState().errors[scope]).toBe("");
    const before = useTeamChatStore.getState();
    await useTeamChatStore.getState().refreshLive(scope);
    expect(useTeamChatStore.getState()).toBe(before);
  });
  it("ignores a stale poll that finishes after a newer refresh", async () => {
    let resolveOld!: (value: unknown) => void;
    vi.mocked(apiJson).mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; }));
    const old = useTeamChatStore.getState().refreshLive(scope);
    const current = { conversations: [], mentions: [{ id: "new", channel: "general", sender: "Adi", text: "hello" }] };
    vi.mocked(apiJson).mockResolvedValueOnce(current);
    await useTeamChatStore.getState().refreshLive(scope);
    resolveOld({ conversations: [] });
    await old;
    expect(useTeamChatStore.getState().workspaces[scope]).toBe(current);
  });
});
