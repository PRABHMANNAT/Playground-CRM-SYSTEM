import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("../apps/beta-web/src/context/AuthContext", () => ({ useAuth: vi.fn() }));
import { useTeamChatStore } from "../apps/beta-web/src/features/team-chat/store";
import { stickerAttachment } from '../shared/chat-stickers.js';

describe("local team chat", () => {
  let saved: Map<string, string>;
  beforeEach(() => {
    saved = new Map();
    vi.stubGlobal("localStorage", { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => saved.set(key, value) });
    useTeamChatStore.setState({ workspaces: {} });
    useTeamChatStore.getState().ensure("alice:workspace-one", false);
    useTeamChatStore.getState().ensure("alice:workspace-two", false);
  });
  it("saves messages locally and keeps workspace conversations separate", () => {
    useTeamChatStore.getState().send("alice:workspace-one", "general", "  Review the task board  ");
    expect(useTeamChatStore.getState().workspaces["alice:workspace-one"].conversations[0].messages[0].text).toBe("Review the task board");
    expect(useTeamChatStore.getState().workspaces["alice:workspace-two"].conversations[0].messages).toHaveLength(0);
    useTeamChatStore.setState({ workspaces: {} });
    useTeamChatStore.getState().sync();
    expect(useTeamChatStore.getState().workspaces["alice:workspace-one"].conversations[0].messages).toHaveLength(1);
  });
  it("normalizes channel names and rejects duplicates or invalid names", () => {
    const id = useTeamChatStore.getState().createChannel("alice:workspace-one", "Design Feedback", "Design discussions");
    expect(useTeamChatStore.getState().workspaces["alice:workspace-one"].conversations.find((conversation) => conversation.id === id)?.name).toBe("design-feedback");
    expect(() => useTeamChatStore.getState().createChannel("alice:workspace-one", "design-feedback", "")).toThrow("already exists");
    expect(() => useTeamChatStore.getState().createChannel("alice:workspace-one", "a", "")).toThrow("2–32");
  });
  it('keeps a sticker-only message after reloading browser storage', () => {
    const scope = 'alice:workspace-one';
    useTeamChatStore.getState().send(scope, 'dm:adhiraj:prabh', '', stickerAttachment('jensen'), 'prabh');
    useTeamChatStore.setState({ workspaces: {} });
    useTeamChatStore.getState().sync();
    const message = useTeamChatStore.getState().workspaces[scope].conversations.find((conversation) => conversation.id === 'dm:adhiraj:prabh')?.messages[0];
    expect(message).toMatchObject({ text: '', sender: 'prabh', attachment: stickerAttachment('jensen') });
  });
  it("pins messages and toggles a reaction without duplicating the sender", () => {
    const scope = "alice:workspace-one";
    useTeamChatStore.getState().send(scope, "general", "Keep this decision close");
    const id = useTeamChatStore.getState().workspaces[scope].conversations[0].messages[0].id;
    useTeamChatStore.getState().setPin(scope, "general", id, true);
    useTeamChatStore.getState().setPin(scope, "general", id, true);
    useTeamChatStore.getState().toggleReaction(scope, "general", id, "👍");
    expect(useTeamChatStore.getState().workspaces[scope].conversations[0].messages[0]).toMatchObject({ pinned: true, reactions: { "👍": ["you"] } });
    useTeamChatStore.getState().setPin(scope, "general", id, false);
    useTeamChatStore.getState().sync();
    expect(useTeamChatStore.getState().workspaces[scope].conversations[0].messages[0].pinned).toBe(false);
    useTeamChatStore.getState().toggleReaction(scope, "general", id, "👍");
    expect(useTeamChatStore.getState().workspaces[scope].conversations[0].messages[0].reactions["👍"]).toEqual([]);
  });
  it("does not report a saved message when browser storage fails", () => {
    const before = useTeamChatStore.getState().workspaces;
    vi.stubGlobal("localStorage", { setItem: () => { throw new Error("Storage full"); } });
    expect(() => useTeamChatStore.getState().send("alice:workspace-one", "general", "Unsaved message")).toThrow("could not save");
    expect(useTeamChatStore.getState().workspaces).toBe(before);
  });
  it("starts live workspaces empty and seeds example messages only in preview", () => {
    expect(useTeamChatStore.getState().workspaces["alice:workspace-one"].conversations.every((conversation) => !conversation.messages.length)).toBe(true);
    useTeamChatStore.getState().ensure("preview", true);
    expect(useTeamChatStore.getState().workspaces.preview.conversations[0].messages.length).toBeGreaterThan(0);
  });
  it("records each signed-in sender and keeps their reactions separate", () => {
    const scope = "alice:workspace-one";
    useTeamChatStore.getState().send(scope, "general", "Veer's message", undefined, "veer");
    const message = useTeamChatStore.getState().workspaces[scope].conversations[0].messages[0];
    expect(message.sender).toBe("veer");
    useTeamChatStore.getState().toggleReaction(scope, "general", message.id, "👍", "adhiraj");
    useTeamChatStore.getState().toggleReaction(scope, "general", message.id, "👍", "prabh");
    useTeamChatStore.getState().toggleReaction(scope, "general", message.id, "👍", "adhiraj");
    expect(useTeamChatStore.getState().workspaces[scope].conversations[0].messages[0].reactions["👍"]).toEqual(["prabh"]);
  });
  it("creates one conversation per pair and rejects messages from the third teammate", () => {
    const scope = "alice:workspace-one";
    const direct = useTeamChatStore.getState().workspaces[scope].conversations.filter((conversation) => conversation.id.startsWith("dm:"));
    expect(direct).toHaveLength(3);
    expect(direct.filter((conversation) => conversation.members.includes("veer"))).toHaveLength(2);
    useTeamChatStore.getState().send(scope, "dm:adhiraj:prabh", "A paired conversation", undefined, "prabh");
    expect(() => useTeamChatStore.getState().send(scope, "dm:adhiraj:prabh", "Wrong conversation", undefined, "veer")).toThrow("not a member");
    useTeamChatStore.getState().ensure(scope, false);
    expect(useTeamChatStore.getState().workspaces[scope].conversations.find((conversation) => conversation.id === "dm:adhiraj:prabh")?.messages).toHaveLength(1);
  });
});
