import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { askSocrates } from "../lib/api";
import { useWorkspaceStore } from "../store/workspaceStore";

export type PageContext = "memory" | "connectors" | "socrates";

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  type: "text" | "citation";
  contextPreview?: string;
  citations?: {
    source: string;
    excerpt: string;
    anchor: string;
    refId?: string;
    documentId?: string;
  }[];
  timestamp: Date;
};

type SocratesContextType = {
  messages: Message[];
  isStreaming: boolean;
  pageContext: PageContext;
  projectId: string | null;
  suggestions: string[];
  sendMessage: (content: string, options?: { selectedContext?: string }) => Promise<void>;
  setPageContext: (ctx: PageContext) => void;
};

const PAGE_SUGGESTIONS: Record<PageContext, string[]> = {
  memory: [
    "Summarize the uploaded project docs",
    "What requirements are in project memory?",
    "Which uploaded document supports this?"
  ],
  connectors: [
    "How do I connect VS Code?",
    "Can VS Code ask from uploaded docs?",
    "What does the connector access?"
  ],
  socrates: [
    "Summarize this workspace memory",
    "Compare source docs and Slack discussions",
    "What should a PM review next?"
  ]
};

let persistedMessages: Message[] = [];
let persistedPageContext: PageContext = "memory";

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `msg_${Math.random().toString(36).slice(2, 10)}`;
}

function resolvePageContext(pathname: string): PageContext {
  if (pathname.includes("/socrates")) return "socrates";
  return pathname.includes("/connectors") ? "connectors" : "memory";
}

export const SocratesContext = createContext<SocratesContextType | null>(null);

export function SocratesProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [messages, setMessages] = useState<Message[]>(persistedMessages);
  const [isStreaming, setIsStreaming] = useState(false);
  const [pageContext, setPageContextState] = useState<PageContext>(persistedPageContext);
  const projectId = useWorkspaceStore((state) => state.activeProjectId);

  const derivedPageContext = useMemo(() => resolvePageContext(location.pathname), [location.pathname]);

  useEffect(() => {
    setPageContextState(derivedPageContext);
  }, [derivedPageContext]);

  useEffect(() => {
    persistedMessages = messages;
  }, [messages]);

  useEffect(() => {
    persistedPageContext = pageContext;
  }, [pageContext]);

  const suggestions = PAGE_SUGGESTIONS[pageContext];

  const sendMessage = useCallback(
    async (content: string, options?: { selectedContext?: string }) => {
      const trimmed = content.trim();
      if (!trimmed || isStreaming) return;
      if (!projectId) {
        setMessages((currentMessages) => [
          ...currentMessages,
          {
            id: createId(),
            role: "assistant",
            content: "Open or create a beta project before asking Socrates.",
            type: "text",
            timestamp: new Date()
          }
        ]);
        return;
      }

      const selectedContext = options?.selectedContext?.trim().slice(0, 2000);
      const modelContent = selectedContext
        ? `Use this selected context:\n"${selectedContext}"\n\n${trimmed}`
        : trimmed;
      const userMessage: Message = {
        id: createId(),
        role: "user",
        content: trimmed,
        type: "text",
        contextPreview: selectedContext ? selectedContext.replace(/\s+/g, " ").slice(0, 180) : undefined,
        timestamp: new Date()
      };
      const assistantId = createId();
      setMessages((currentMessages) => [
        ...currentMessages,
        userMessage,
        {
          id: assistantId,
          role: "assistant",
          content: "",
          type: "text",
          timestamp: new Date()
        }
      ]);
      setIsStreaming(true);

      try {
        const answer = await askSocrates(projectId, modelContent);
        setMessages((currentMessages) =>
          currentMessages.map((message) =>
            message.id === assistantId
              ? {
                  ...message,
                  content: answer.answer_md,
                  type: answer.citations.length > 0 ? "citation" : "text",
                  citations: answer.citations.map((citation, index) => ({
                    source: citation.label,
                    excerpt: citation.label,
                    refId: citation.refId,
                    documentId: answer.open_targets[index]?.targetRef?.documentId as string | undefined,
                    anchor:
                      (answer.open_targets[index]?.targetRef?.anchorId as string | undefined) ??
                      citation.refId
                  }))
                }
              : message
          )
        );
      } catch {
        setMessages((currentMessages) =>
          currentMessages.map((message) =>
            message.id === assistantId
              ? {
                  ...message,
                  content:
                    "I don't have enough project memory to answer that yet. Upload the relevant PDF or DOCX docs, then ask again.",
                  type: "text"
                }
              : message
          )
        );
      } finally {
        setIsStreaming(false);
      }
    },
    [isStreaming, projectId]
  );

  return (
    <SocratesContext.Provider
      value={{
        messages,
        isStreaming,
        pageContext,
        projectId,
        suggestions,
        sendMessage,
        setPageContext: setPageContextState
      }}
    >
      {children}
    </SocratesContext.Provider>
  );
}

export function useSocrates() {
  const context = useContext(SocratesContext);
  if (!context) {
    throw new Error("useSocrates must be used within SocratesProvider");
  }
  return context;
}
