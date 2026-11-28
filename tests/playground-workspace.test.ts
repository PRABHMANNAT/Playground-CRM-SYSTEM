import { describe, expect, it } from "vitest";
import { useChatStore } from "../apps/beta-web/src/store/chatStore.js";

describe("Playground conversation workspace isolation", () => {
  it("clears sample and private conversation data when account or workspace changes", () => {
    useChatStore.getState().resetWorkspace("local:preview", true);
    expect(useChatStore.getState().conversations.length).toBeGreaterThan(0);
    useChatStore.getState().resetWorkspace("founder-a:company", false);
    expect(useChatStore.getState().conversations).toEqual([]);
    const id = useChatStore.getState().newChat();
    useChatStore.getState().updateConversation(id, (conversation) => ({ ...conversation, title: "Private company context" }));
    useChatStore.getState().setActiveId(id);
    // Switching only the founder dashboard keeps the same account/workspace key.
    useChatStore.getState().resetWorkspace("founder-a:company", false);
    expect(useChatStore.getState().conversations[0].title).toBe("Private company context");
    useChatStore.getState().resetWorkspace("founder-b:other-company", false);
    expect(useChatStore.getState().conversations).toEqual([]);
    expect(useChatStore.getState().activeId).toBeNull();
  });
  it("creates distinct conversations even within the same millisecond", () => {
    useChatStore.getState().resetWorkspace("test:unique-conversations", false);
    const ids = new Set(Array.from({ length: 20 }, () => useChatStore.getState().newChat()));
    expect(ids.size).toBe(20);
  });
});
