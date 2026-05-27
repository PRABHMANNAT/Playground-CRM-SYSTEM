import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { TbFileText } from "react-icons/tb";
import { TbArrowUp } from "react-icons/tb";
import { useNavigate } from "react-router-dom";
import { SocratesProvider, useSocrates, type Message } from "../../context/SocratesContext";
import OmniLogo from "../ui/OmniLogo";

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
  ]
} as const;

function formatTimestamp(timestamp: Date) {
  return new Intl.DateTimeFormat("en-AU", {
    hour: "numeric",
    minute: "2-digit"
  }).format(timestamp);
}

function renderFormattedText(content: string) {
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
      <div className="rounded-2xl rounded-bl-sm border border-[rgba(26,22,18,0.08)] bg-[#FAF8F5] px-[14px] py-3 font-sans text-[13px] leading-[1.6] text-[#1A1612]">
        {renderFormattedText(message.content)}
      </div>

      {message.citations?.map((citation) => (
        <div key={`${message.id}-${citation.anchor}`} className="mt-2 rounded-xl border border-[rgba(26,22,18,0.08)] bg-white p-[10px]">
          <div className="flex items-center">
            <TbFileText size={12} color="#B8543D" strokeWidth={1.5} />
            <span className="ml-1.5 font-mono text-[10px] text-[#78716C]">{citation.source}</span>
          </div>

          <p className="mt-1 line-clamp-2 font-sans text-[11px] italic text-[#5A5450]">{citation.excerpt}</p>

          <button type="button" onClick={() => onOpenCitation(citation)} className="mt-1 font-sans text-[10px] text-[#B8543D]">
            OPEN →
          </button>
        </div>
      ))}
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
          <div className="rounded-2xl rounded-br-sm border border-[rgba(255,255,255,0.8)] bg-white px-[14px] py-[10px] font-sans text-[13px] text-[#254842]-[18px]">
            {message.content}
          </div>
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

function SocratesPanelContent({ onClose }: { onClose?: () => void }) {
  const navigate = useNavigate();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState("");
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

  const emptyStateLabel = useMemo(() => {
    return "Ask about this project memory or uploaded documents.";
  }, []);

  const handleSubmit = async () => {
    const trimmed = query.trim();

    if (!trimmed || isStreaming) {
      return;
    }

    setQuery("");
    await sendMessage(trimmed);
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

    void navigate(`/memory/docs/${citation.documentId}/view#${citation.anchor}`);
  };

  return (
    <aside className="flex h-full w-[300px] flex-shrink-0 flex-col bg-white">
      <header className="relative px-6 pb-5 pt-8 text-center">
        {onClose ? (
          <button type="button" onClick={onClose} className="absolute right-4 top-4 font-sans text-[12px] text-[#78716C] hover:text-[#1A1612]">
            Close
          </button>
        ) : null}
        <div className="mt-8 flex justify-center">
          <OmniLogo size={56} />
        </div>
        <p className="mt-3 font-sans text-[11px] tracking-[3px] text-[rgba(120,113,108,0.6)]">SOCRATES</p>
        <div className="mt-1 flex items-center justify-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#B8543D]" />
          <p className="font-sans text-[12px] font-medium text-[#B8543D]">online</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4">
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

      <div className="border-t border-[rgba(26,22,18,0.08)] px-4 py-4">
        <div className="mb-3">
          <SuggestionChips onSelect={handleSuggestionSelect} />
        </div>

        <div className="relative rounded-[18px] border-[1.5px] border-[rgba(255,255,255,0.9)] bg-[rgba(255,255,255,0.8)] px-4 pb-3 pr-[52px] pt-3-[16px]">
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
    </aside>
  );
}

export function SocratesPanel({ onClose }: { onClose?: () => void }) {
  return (
    <SocratesProvider>
      <SocratesPanelContent onClose={onClose} />
    </SocratesProvider>
  );
}
