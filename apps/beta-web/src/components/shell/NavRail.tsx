import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Database,
  LayoutGrid,
  MessageCircle,
  MonitorSmartphone,
  Moon,
  Plus,
  Settings2,
  Sun,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { create } from "zustand";
import Avatar from "../ui/Avatar";
import { OmniLogo } from "../socrates/OmniLogo";
import { useAuth } from "../../context/AuthContext";
import { useThemeStore } from "../../store/themeStore";
import { useChatStore } from "../../store/chatStore";
import { formatDistanceToNow } from "../../lib/dateUtils";

// ─── Rail store ───────────────────────────────────────────────────────────────

type RailState = { isExpanded: boolean; setExpanded: (v: boolean) => void };
export const useRailStore = create<RailState>((set) => ({
  isExpanded: false,
  setExpanded: (isExpanded) => set({ isExpanded }),
}));

// ─── Dimensions ───────────────────────────────────────────────────────────────

export const COLLAPSED_WIDTH = 52;
export const EXPANDED_WIDTH = 200;

// ─── Nav items ────────────────────────────────────────────────────────────────

type NavItem = {
  key: string;
  Icon: LucideIcon;
  route: string;
  label: string;
  checkActive: (pathname: string) => boolean;
};

const NAV_ITEMS: NavItem[] = [
  {
    key: "dashboard",
    Icon: LayoutGrid,
    route: "/dashboard",
    label: "Dashboard",
    checkActive: (p) => p === "/dashboard" || p === "/dashboard/",
  },
  {
    key: "chat",
    Icon: MessageCircle,
    route: "/chat",
    label: "Chat",
    checkActive: (p) => p === "/chat" || p.startsWith("/chat/"),
  },
  {
    key: "memory",
    Icon: Database,
    route: "/memory",
    label: "Memory",
    checkActive: (p) =>
      p === "/memory" || p === "/memory/" || p.startsWith("/memory/"),
  },
  {
    key: "settings",
    Icon: Settings2,
    route: "/settings",
    label: "Settings",
    checkActive: (p) => p === "/settings" || p === "/settings/",
  },
];

const SPRING = { type: "spring", stiffness: 300, damping: 30 } as const;
const INDICATOR_SPRING = { type: "spring", stiffness: 400, damping: 30 } as const;

// ─── NavRail ──────────────────────────────────────────────────────────────────

export function NavRail() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isExpanded, setExpanded } = useRailStore();
  const { mode: themeMode, cycleMode } = useThemeStore();
  const { conversations, newChat, setActiveId } = useChatStore();
  const prefersReducedMotion = useReducedMotion();

  const isChat = pathname === "/chat" || pathname.startsWith("/chat/");

  const ThemeIcon =
    themeMode === "dark" ? Sun : themeMode === "auto" ? MonitorSmartphone : Moon;
  const themeLabel =
    themeMode === "dark" ? "DARK" : themeMode === "auto" ? "AUTO" : "LIGHT";

  const displayName = user?.displayName ?? "Local Dev";

  const LabelIn = ({
    children,
    delay = 0,
  }: {
    children: React.ReactNode;
    delay?: number;
  }) => (
    <AnimatePresence>
      {isExpanded && (
        <motion.span
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -6 }}
          transition={
            prefersReducedMotion ? { duration: 0 } : { duration: 0.14, delay }
          }
          className="min-w-0 overflow-hidden"
        >
          {children}
        </motion.span>
      )}
    </AnimatePresence>
  );

  const handleNewChat = () => {
    const id = newChat();
    navigate(`/chat/${id}`);
  };

  return (
    <motion.div
      className="relative flex h-full flex-shrink-0 flex-col"
      animate={{ width: isExpanded ? EXPANDED_WIDTH : COLLAPSED_WIDTH }}
      transition={prefersReducedMotion ? { duration: 0 } : SPRING}
      style={{
        background: "var(--bg-elevated)",
        borderRight: "1px solid var(--border-soft)",
      }}
    >
      {/* ── Brand ── */}
      <div
        className="flex h-12 flex-shrink-0 items-center overflow-hidden px-3"
        style={{ borderBottom: "1px solid var(--border-soft)" }}
      >
        <div className="flex h-9 w-[28px] flex-shrink-0 items-center justify-center">
          <OmniLogo size={14} className="text-[var(--text-default)]" />
        </div>
        <LabelIn delay={0.04}>
          <div className="ml-2 whitespace-nowrap">
            <p className="font-sans text-[12px] font-semibold leading-none text-[var(--text-default)]">
              OrchestraOS
            </p>
          </div>
        </LabelIn>
      </div>

      {/* ── Nav items ── */}
      <div className="flex flex-col gap-px px-1.5 pt-2">
        {NAV_ITEMS.map((item, index) => {
          const active = item.checkActive(pathname);
          return (
            <div key={item.key} className="relative">
              {active && (
                <motion.span
                  layoutId="rail-active-bar"
                  transition={INDICATOR_SPRING}
                  className="pointer-events-none absolute left-0 top-1/2 h-6 w-[2px] -translate-y-1/2 rounded-r-full"
                  style={{ background: "var(--terracotta)" }}
                />
              )}
              <button
                type="button"
                aria-label={item.label}
                title={isExpanded ? undefined : item.label}
                onClick={() => navigate(item.route)}
                className={[
                  "flex h-9 w-full items-center gap-3 rounded-lg transition-colors duration-150",
                  isExpanded ? "px-2.5" : "justify-center",
                  active
                    ? "bg-[var(--tint-terracotta)]"
                    : "hover:bg-[var(--bg-hover)]",
                ].join(" ")}
              >
                <item.Icon
                  size={18}
                  strokeWidth={1.6}
                  style={{
                    color: active ? "var(--terracotta)" : "var(--text-muted)",
                    flexShrink: 0,
                  }}
                />
                <LabelIn delay={0.08 + index * 0.025}>
                  <span
                    className="whitespace-nowrap font-sans text-[13px]"
                    style={{
                      color: active ? "var(--terracotta)" : "var(--text-default)",
                      fontWeight: active ? 500 : 400,
                    }}
                  >
                    {item.label}
                  </span>
                </LabelIn>
              </button>
            </div>
          );
        })}
      </div>

      {/* ── Chat history sub-list (only on /chat) ── */}
      <AnimatePresence>
        {isChat && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.15 }}
            className="flex flex-col overflow-hidden px-1.5 pt-1"
            style={{ maxHeight: "calc(100vh - 280px)" }}
          >
            {/* New chat button */}
            <button
              type="button"
              onClick={handleNewChat}
              className={[
                "mb-1 flex h-7 w-full items-center rounded-md transition-colors hover:bg-[var(--bg-hover)]",
                isExpanded ? "gap-2 px-2" : "justify-center",
              ].join(" ")}
            >
              <Plus
                size={13}
                strokeWidth={1.8}
                style={{ color: "var(--text-muted)", flexShrink: 0 }}
              />
              <AnimatePresence>
                {isExpanded && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="whitespace-nowrap font-sans text-[11px] text-[var(--text-muted)]"
                  >
                    New chat
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            {/* Conversation list */}
            <div className="flex-1 overflow-y-auto">
              {conversations.slice(0, 20).map((conv) => (
                <NavLink
                  key={conv.id}
                  to={`/chat/${conv.id}`}
                  onClick={() => setActiveId(conv.id)}
                  className={({ isActive }) =>
                    [
                      "block rounded-md transition-colors",
                      isExpanded ? "px-2 py-1.5" : "p-1.5",
                      isActive
                        ? "bg-[var(--bg-inset)]"
                        : "hover:bg-[var(--bg-hover)]",
                    ].join(" ")
                  }
                >
                  {isExpanded ? (
                    <>
                      <span className="block truncate font-sans text-[11px] text-[var(--text-default)]">
                        {conv.title}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--text-faint)]">
                        {formatDistanceToNow(conv.timestamp)}
                      </span>
                    </>
                  ) : (
                    <span
                      className="block h-1.5 w-1.5 rounded-full"
                      style={{ background: "var(--border-stronger)" }}
                    />
                  )}
                </NavLink>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Spacer ── */}
      <div className="flex-1" />

      {/* ── Bottom controls ── */}
      <div
        className="flex flex-col gap-px px-1.5 pb-3 pt-2"
        style={{ borderTop: "1px solid var(--border-soft)" }}
      >
        {/* Theme toggle */}
        <button
          type="button"
          aria-label={`Theme: ${themeLabel}`}
          title={isExpanded ? undefined : `Theme: ${themeLabel}`}
          onClick={cycleMode}
          className={[
            "flex h-9 w-full items-center gap-3 rounded-lg transition-colors hover:bg-[var(--bg-hover)]",
            isExpanded ? "px-2.5" : "justify-center",
          ].join(" ")}
        >
          <ThemeIcon
            size={18}
            strokeWidth={1.6}
            style={{ color: "var(--text-muted)", flexShrink: 0 }}
          />
          <AnimatePresence>
            {isExpanded && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="whitespace-nowrap font-sans text-[13px] text-[var(--text-default)]"
              >
                Theme{" "}
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  · {themeLabel}
                </span>
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        {/* Avatar / profile */}
        <button
          type="button"
          aria-label="Profile"
          title={isExpanded ? undefined : displayName}
          onClick={() => navigate("/settings")}
          className={[
            "flex h-9 w-full items-center gap-3 rounded-lg transition-colors hover:bg-[var(--bg-hover)]",
            isExpanded ? "px-2.5" : "justify-center",
          ].join(" ")}
        >
          <div
            className="overflow-hidden rounded-full flex-shrink-0"
            style={{
              outline:
                pathname === "/settings"
                  ? "2px solid var(--terracotta)"
                  : "2px solid transparent",
              outlineOffset: 2,
            }}
          >
            <Avatar seed={displayName} size={22} name={displayName} />
          </div>
          <AnimatePresence>
            {isExpanded && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="min-w-0 truncate whitespace-nowrap font-sans text-[12px] font-medium text-[var(--text-default)]"
              >
                {displayName}
              </motion.p>
            )}
          </AnimatePresence>
        </button>
      </div>

      {/* ── Expand/collapse toggle ── */}
      <button
        type="button"
        aria-label={isExpanded ? "Collapse navigation" : "Expand navigation"}
        aria-expanded={isExpanded}
        onClick={() => setExpanded(!isExpanded)}
        className="absolute right-[-10px] top-[56px] z-[70] flex h-5 w-5 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--bg-elevated)] text-[var(--text-muted)] shadow-[var(--shadow-elevated)] transition-colors hover:text-[var(--text-default)]"
        style={{ fontSize: 10 }}
      >
        {isExpanded ? "‹" : "›"}
      </button>
    </motion.div>
  );
}
