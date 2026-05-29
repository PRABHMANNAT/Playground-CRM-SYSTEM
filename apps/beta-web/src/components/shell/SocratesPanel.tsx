import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { TbFileText } from "react-icons/tb";
import { TbArrowUp } from "react-icons/tb";
import { useNavigate } from "react-router-dom";
import { SocratesProvider, useSocrates, type Message } from "../../context/SocratesContext";
import { useAddSelectionToChat } from "../../hooks/useAddSelectionToChat";
import { SocratesLogo } from "../ui/SocratesLogo";

const rotatingSuggestionPools = {
  memory: [
    "Summarize the uploaded project docs",
    "What requirements are in project memory?",
    "Which uploaded document supports this?",
    "What does the uploaded SRS say?",
    "What is missing from project memory?",
    "Explain this from the source docs"
  ],
  connectors: [
    "Can VS Code ask from uploaded docs?",
    "What does the connector access?",
    "How do I connect VS Code?",
    "Does it upload my workspace?",
    "How do citations open in the web app?",
    "How do I revoke VS Code?"
  ],
  socrates: [
    "Summarize this workspace memory",
    "What should a PM review next?",
    "Compare source docs and Slack discussions",
    "What decisions are supported by evidence?",
    "Where are the risks or gaps?",
    "Explain this using the selected source"
  ]
} as const;

function formatTimestamp(timestamp: Date) {
  return new Intl.DateTimeFormat("en-AU", {
    hour: "numeric",
    minute: "2-digit"
  }).format(timestamp);
}

type MarkdownBlock =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] };

function renderInlineText(content: string) {
  return content.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={`${part}-${index}`} className="font-medium text-[#1A1612]">
          {part.slice(2, -2)}
        </strong>
      );
    }

    return <span key={`${part}-${index}`}>{part}</span>;
  });
}

function normalizeMarkdown(content: string) {
  return content
    .replace(/\r/g, "")
    .replace(/([^\n])\s+(\d+)\.\s+(?=(\*\*)?[A-Z])/g, "$1\n$2. ")
    .replace(/([:.])\s+[-*]\s+(?=\S)/g, "$1\n- ")
    .trim();
}

function parseMarkdownBlocks(content: string): MarkdownBlock[] {
  const lines = normalizeMarkdown(content).split("\n");
  const blocks: MarkdownBlock[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    const text = paragraph.join(" ").trim();
    if (text) blocks.push({ type: "paragraph", text });
    paragraph = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line) {
      flushParagraph();
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      blocks.push({ type: "heading", level: heading[1].length, text: heading[2].trim() });
      continue;
    }

    const listItem = line.match(/^((\d+)\.|[-*])\s+(.+)$/);
    if (listItem) {
      flushParagraph();
      const ordered = Boolean(listItem[2]);
      const items = [listItem[3].trim()];
      while (index + 1 < lines.length) {
        const next = lines[index + 1].trim();
        const nextItem = next.match(/^((\d+)\.|[-*])\s+(.+)$/);
        if (!nextItem || Boolean(nextItem[2]) !== ordered) break;
        items.push(nextItem[3].trim());
        index += 1;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    paragraph.push(line);
  }

  flushParagraph();
  return blocks;
}

function renderMarkdown(content: string) {
  const blocks = parseMarkdownBlocks(content);
  return blocks.map((block, index): ReactNode => {
    if (block.type === "heading") {
      const Tag = block.level === 1 ? "h3" : "h4";
      return (
        <Tag key={`${block.type}-${index}`} className="mt-3 first:mt-0 font-sans text-[14px] font-semibold leading-6 text-[#1A1612]">
          {renderInlineText(block.text)}
        </Tag>
      );
    }

    if (block.type === "list") {
      const Tag = block.ordered ? "ol" : "ul";
      return (
        <Tag
          key={`${block.type}-${index}`}
          className={`mt-2 space-y-1 pl-5 font-sans text-[13px] leading-6 text-[#3D3834] ${block.ordered ? "list-decimal" : "list-disc"}`}
        >
          {block.items.map((item, itemIndex) => (
            <li key={`${item}-${itemIndex}`} className="pl-1">
              {renderInlineText(item)}
            </li>
          ))}
        </Tag>
      );
    }

    return (
      <p key={`${block.type}-${index}`} className="mt-2 first:mt-0 font-sans text-[13px] leading-6 text-[#3D3834]">
        {renderInlineText(block.text)}
      </p>
    );
  });
}

function StreamingDots() {
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: 3 }).map((_, index) => (
        <motion.span
          key={`dot-${index}`}
          animate={{ y: [0, -4, 0], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 0.75, repeat: Infinity, ease: "easeInOut", delay: index * 0.15 }}
          className="h-1 w-1 rounded-full bg-[#B8543D]"
        />
      ))}
    </div>
  );
}

function AssistantMessage({
  message,
  onOpenCitation
}: {
  message: Message;
  onOpenCitation: (citation: NonNullable<Message["citations"]>[number]) => void;
}) {
  return (
    <div className="max-w-[100%]">
      <div className="rounded-2xl rounded-bl-sm border border-[rgba(26,22,18,0.08)] bg-[#FAF8F5] px-4 py-4 text-[#1A1612] shadow-[0_10px_28px_rgba(26,22,18,0.04)]">
        {renderMarkdown(message.content)}
      </div>

      {message.citations?.length ? (
        <div className="mt-3 space-y-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#B8543D]">Citations</p>
          {dedupeCitations(message.citations).map((citation) => (
            <button
              key={`${message.id}-${citation.anchor}`}
              type="button"
              onClick={() => onOpenCitation(citation)}
              className="block w-full rounded-xl border border-[rgba(26,22,18,0.08)] bg-white p-3 text-left transition-colors hover:border-[#B8543D]/50 hover:bg-[#FFF7F2]"
            >
              <div className="flex items-start gap-2">
                <TbFileText className="mt-0.5 flex-shrink-0 text-[#B8543D]" size={13} strokeWidth={1.5} />
                <div className="min-w-0">
                  <p className="font-mono text-[10px] leading-4 text-[#78716C]">{citation.source}</p>
                  <p className="mt-1 line-clamp-2 font-sans text-[11px] leading-5 text-[#5A5450]">{citation.excerpt}</p>
                  <p className="mt-2 font-sans text-[10px] font-medium text-[#B8543D]">OPEN SOURCE</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function MessageRow({
  message,
  isStreamingPlaceholder,
  onOpenCitation
}: {
  message: Message;
  isStreamingPlaceholder: boolean;
  onOpenCitation: (citation: NonNullable<Message["citations"]>[number]) => void;
}) {
  if (isStreamingPlaceholder) {
    return null;
  }

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%]">
          <div className="rounded-2xl rounded-br-sm border border-[rgba(255,255,255,0.8)] bg-white px-[14px] py-[10px] font-sans text-[13px] leading-[18px] text-[#254842]">
            {message.content}
          </div>
          {message.contextPreview ? (
            <div className="mt-1 inline-flex max-w-full items-center gap-1 rounded-full border border-[rgba(26,22,18,0.08)] bg-white px-2 py-1 font-sans text-[10px] text-[#5A5450] shadow-sm">
              <span className="text-[#B8543D]">▣</span>
              <span className="truncate">1 selection</span>
            </div>
          ) : null}
          <p className="mt-1 text-right font-mono text-[9px] text-[rgba(37,72,66,0.45)]">{formatTimestamp(message.timestamp)}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <AssistantMessage message={message} onOpenCitation={onOpenCitation} />
    </div>
  );
}

function SuggestionChips({ onSelect }: { onSelect: (value: string) => void }) {
  const { pageContext, suggestions, isStreaming, messages } = useSocrates();
  const [visibleStart, setVisibleStart] = useState(0);

  const suggestionPool = useMemo(
    () => [...new Set([...suggestions, ...rotatingSuggestionPools[pageContext]])],
    [pageContext, suggestions]
  );

  useEffect(() => {
    setVisibleStart(0);
  }, [pageContext]);

  useEffect(() => {
    if (suggestionPool.length <= 3) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setVisibleStart((current) => (current + 1) % suggestionPool.length);
    }, 3200);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [suggestionPool]);

  useEffect(() => {
    if (messages.length === 0 || suggestionPool.length <= 3) {
      return;
    }

    setVisibleStart((current) => (current + 1) % suggestionPool.length);
  }, [messages.length, suggestionPool]);

  const visibleSuggestions = useMemo(() => {
    if (suggestionPool.length === 0) {
      return [];
    }

    return [suggestionPool[visibleStart % suggestionPool.length]];
  }, [suggestionPool, visibleStart]);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={`${pageContext}-${visibleStart}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        className="flex flex-wrap gap-2"
      >
        {visibleSuggestions.map((suggestion, index) => (
          <motion.button
            key={suggestion}
            type="button"
            onClick={() => onSelect(suggestion)}
            disabled={isStreaming}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ duration: 0.2, delay: index * 0.05 }}
            className="rounded-full border border-[rgba(26,22,18,0.08)] bg-white px-3 py-2 font-sans text-[11px] text-[#5A5450] transition-colors hover:border-[#B8543D] hover:text-[#1A1612] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {suggestion}
          </motion.button>
        ))}
      </motion.div>
    </AnimatePresence>
  );
}

function SocratesPanelContent({ onClose, width, variant = "panel" }: { onClose?: () => void; width: number | "full"; variant?: "panel" | "full" }) {
  const navigate = useNavigate();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState("");
  const [selectedContext, setSelectedContext] = useState<string | null>(null);
  const selectionChat = useAddSelectionToChat();
  const { messages, isStreaming, sendMessage, projectId } = useSocrates();

  const lastMessage = messages[messages.length - 1];
  const showStreamingIndicator = isStreaming && lastMessage?.role === "assistant";

  useEffect(() => {
    if (!textareaRef.current) {
      return;
    }

    textareaRef.current.style.height = "0px";
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 104)}px`;
  }, [query]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isStreaming]);

  useEffect(() => {
    const handler = (event: Event) => {
      const text = (event as CustomEvent<{ text?: string }>).detail?.text?.trim();
      if (!text) return;
      setSelectedContext(text.slice(0, 2000));
      window.setTimeout(() => textareaRef.current?.focus(), 0);
    };
    window.addEventListener("orchestra:add-to-socrates", handler);
    return () => window.removeEventListener("orchestra:add-to-socrates", handler);
  }, []);

  const emptyStateLabel = useMemo(() => {
    return "Ask about this project memory or uploaded documents.";
  }, []);

  const handleSubmit = async () => {
    const trimmed = query.trim();

    if (!trimmed || isStreaming) {
      return;
    }

    const context = selectedContext ?? undefined;
    setQuery("");
    setSelectedContext(null);
    await sendMessage(trimmed, { selectedContext: context });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSubmit();
    }
  };

  const handleSuggestionSelect = (suggestion: string) => {
    void sendMessage(suggestion);
    setQuery("");
  };

  const handleOpenCitation = (citation: NonNullable<Message["citations"]>[number]) => {
    if (!projectId || !citation.documentId) {
      return;
    }

    const query = citation.refId ? `?chunkId=${encodeURIComponent(citation.refId)}` : "";
    void navigate(`/memory/docs/${citation.documentId}/view${query}#${citation.anchor}`);
  };

  const Root = variant === "full" ? "section" : "aside";

  return (
    <Root
      style={variant === "full" ? undefined : { width }}
      className={[
        "flex h-full flex-col bg-white",
        variant === "full" ? "w-full" : "flex-shrink-0"
      ].join(" ")}
      onMouseUp={selectionChat.captureSelection}
      onKeyUp={selectionChat.captureSelection}
      onBlur={selectionChat.clearSelectionBubble}
    >
      {selectionChat.bubbleElement}
      <header className={variant === "full" ? "relative border-b border-[rgba(26,22,18,0.08)] px-8 pb-7 pt-10 text-center" : "relative px-6 pb-5 pt-8 text-center"}>
        {onClose ? (
          <button type="button" onClick={onClose} className="absolute right-4 top-4 font-sans text-[12px] text-[#78716C] hover:text-[#1A1612]">
            Close
          </button>
        ) : null}
        <div className="mt-8 flex justify-center">
          <SocratesLogo size={28} className="text-[#1A1612]" />
        </div>
        <p className="mt-3 font-sans text-[11px] tracking-[3px] text-[rgba(120,113,108,0.6)]">SOCRATES</p>
        <div className="mt-1 flex items-center justify-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#B8543D]" />
          <p className="font-sans text-[12px] font-medium text-[#B8543D]">online</p>
        </div>
      </header>

      <div className={variant === "full" ? "mx-auto w-full max-w-[900px] flex-1 overflow-y-auto px-6 py-8" : "flex-1 overflow-y-auto px-4 py-4"}>
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-3 text-center">
            <p className="font-sans text-[30px] leading-none text-[#1A1612]">Ready.</p>
            <p className="mt-2 font-sans text-[13px] text-[#78716C]">{emptyStateLabel}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((message, index) => (
              <MessageRow
                key={message.id}
                message={message}
                onOpenCitation={handleOpenCitation}
                isStreamingPlaceholder={showStreamingIndicator && index === messages.length - 1 && message.role === "assistant" && message.content.length === 0}
              />
            ))}

            {showStreamingIndicator ? (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm border border-[rgba(26,22,18,0.08)] bg-[#FAF8F5] px-[14px] py-3">
                  <StreamingDots />
                </div>
              </div>
            ) : null}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className={variant === "full" ? "border-t border-[rgba(26,22,18,0.08)] px-6 py-5" : "border-t border-[rgba(26,22,18,0.08)] px-4 py-4"}>
        <div className={variant === "full" ? "mx-auto max-w-[900px]" : ""}>
        <div className="mb-3">
          <SuggestionChips onSelect={handleSuggestionSelect} />
        </div>

        {selectedContext ? (
          <div className="mb-3 inline-flex max-w-full items-center gap-2 rounded-full border border-[rgba(26,22,18,0.08)] bg-white px-3 py-2 font-sans text-[12px] text-[#3D3834] shadow-[0_8px_24px_rgba(26,22,18,0.08)]">
            <span className="text-[#B8543D]">▣</span>
            <span className="font-medium">1 selection</span>
            <span className="max-w-[260px] truncate text-[#78716C]">{selectedContext.replace(/\s+/g, " ")}</span>
            <button type="button" onClick={() => setSelectedContext(null)} className="ml-1 text-[#78716C] hover:text-[#1A1612]">
              ×
            </button>
          </div>
        ) : null}

        <div className="relative rounded-[18px] border-[1.5px] border-[rgba(26,22,18,0.08)] bg-[rgba(255,255,255,0.8)] px-4 pb-3 pr-[52px] pt-3">
          <textarea
            ref={textareaRef}
            rows={2}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about uploaded project docs..."
            className="max-h-[104px] min-h-[38px] w-full resize-none bg-transparent pr-10 font-sans text-[13px] text-[#1A1612] outline-none"
          />

          <motion.button
            type="button"
            onClick={() => void handleSubmit()}
            whileHover={{ scale: isStreaming ? 1 : 1.03 }}
            whileTap={{ scale: isStreaming ? 1 : 0.96 }}
            disabled={isStreaming}
            className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#e8e8e2] text-[#1a1a1a] transition-colors hover:bg-[#ddddd6] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <TbArrowUp size={20} strokeWidth={1.6} />
          </motion.button>
        </div>
        </div>
      </div>
    </Root>
  );
}

export function SocratesPanel({ onClose, width = 360 }: { onClose?: () => void; width?: number }) {
  return (
    <SocratesProvider>
      <SocratesPanelContent onClose={onClose} width={width} />
    </SocratesProvider>
  );
}

export function SocratesFullPage() {
  return (
    <SocratesProvider>
      <SocratesPanelContent width="full" variant="full" />
    </SocratesProvider>
  );
}

function dedupeCitations(citations: NonNullable<Message["citations"]>) {
  const seen = new Set<string>();
  return citations.filter((citation) => {
    const key = `${citation.documentId ?? "unknown"}:${citation.anchor}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
