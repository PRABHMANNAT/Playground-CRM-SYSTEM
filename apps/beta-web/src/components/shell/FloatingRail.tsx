import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, ChevronLeft, ChevronRight, FileText, LayoutGrid, MonitorSmartphone, Moon, Search, Settings, Sun, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { SiGithub } from "react-icons/si";
import { useLocation, useNavigate } from "react-router-dom";
import { create } from "zustand";
import Avatar from "../ui/Avatar";
import { SocratesNavIcon } from "../ui/SocratesLogo";
import { useAuth } from "../../context/AuthContext";
import { useThemeStore } from "../../store/themeStore";

// ─── Rail expand/collapse store ───────────────────────────────────────────────

type RailState = { isExpanded: boolean; setExpanded: (v: boolean) => void };
export const useRailStore = create<RailState>((set) => ({
  isExpanded: false,
  setExpanded: (isExpanded) => set({ isExpanded }),
}));

// ─── Dimension exports ────────────────────────────────────────────────────────

// These are the COLUMN widths (the rail is a flex column, not a floating overlay)
export const COLLAPSED_RAIL_WIDTH = 88;   // column: 88px → pill: 72px (88 - 8px margin each side)
export const EXPANDED_RAIL_WIDTH = 256;   // column: 256px → pill: 240px
export const RAIL_WIDTH = COLLAPSED_RAIL_WIDTH; // backward-compat export

// ─── Nav items ────────────────────────────────────────────────────────────────

type RailItem = {
  key: string;
  Icon: LucideIcon | typeof SiGithub | typeof SocratesNavIcon;
  route: string;
  label: string;
  checkActive: (pathname: string) => boolean;
};

const RAIL_ITEMS: RailItem[] = [
  { key: "dashboard", Icon: LayoutGrid, route: "/dashboard", label: "Dashboard", checkActive: (p) => p === "/dashboard" },
  { key: "memory", Icon: FileText, route: "/memory", label: "Memory", checkActive: (p) => p === "/memory" || p.startsWith("/memory/") },
  { key: "search", Icon: Search, route: "/memory", label: "Search", checkActive: () => false },
  { key: "socrates", Icon: SocratesNavIcon, route: "/socrates", label: "Socrates", checkActive: (p) => p === "/socrates" },
  { key: "timeline", Icon: Users, route: "/timeline", label: "Timeline", checkActive: (p) => p === "/timeline" },
  { key: "suggestions", Icon: AlertTriangle, route: "/suggestions", label: "Suggestions", checkActive: (p) => p === "/suggestions" },
  { key: "github", Icon: SiGithub, route: "/github", label: "GitHub", checkActive: (p) => p === "/github" },
  { key: "integrations", Icon: Settings, route: "/connectors", label: "Integrations", checkActive: (p) => p === "/connectors" || p === "/integrations" },
];

const PILL_SPRING = { type: "spring", stiffness: 280, damping: 30 } as const;
const INDICATOR_SPRING = { type: "spring", stiffness: 400, damping: 30 } as const;

function NavbarStaticLogo({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="text-[var(--text-default)]"
    >
      <g fill="currentColor">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <rect
            key={angle}
            x="13.35"
            y="2.75"
            width="5.3"
            height="9.7"
            rx="2.65"
            transform={`rotate(${angle} 16 16)`}
          />
        ))}
      </g>
    </svg>
  );
}

// ─── Floating Rail ────────────────────────────────────────────────────────────

export function FloatingRail() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isExpanded, setExpanded } = useRailStore();
  const { mode: themeMode, cycleMode } = useThemeStore();

  const ThemeIcon = themeMode === "dark" ? Sun : themeMode === "auto" ? MonitorSmartphone : Moon;
  const themeLabel = themeMode === "dark" ? "DARK" : themeMode === "auto" ? "AUTO" : "LIGHT";
  const prefersReducedMotion = useReducedMotion();

  const displayName = user?.displayName ?? "Local Dev";

  const LabelIn = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => (
    <AnimatePresence>
      {isExpanded && (
        <motion.span
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -6 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.14, delay }}
          className="min-w-0"
        >
          {children}
        </motion.span>
      )}
    </AnimatePresence>
  );

  return (
    // ── Outer column: this IS the flex layout element (not fixed/absolute) ──
    <motion.div
      className="relative flex h-full flex-shrink-0 flex-col items-stretch justify-center"
      animate={{ width: isExpanded ? EXPANDED_RAIL_WIDTH : COLLAPSED_RAIL_WIDTH }}
      transition={prefersReducedMotion ? { duration: 0 } : PILL_SPRING}
    >
      {/* ── Pill: visual container, centered in the column via mx-2 ── */}
      <motion.div
        className="mx-2 flex flex-col overflow-hidden px-3 py-4"
        animate={{ borderRadius: isExpanded ? 28 : 36 }}
        transition={prefersReducedMotion ? { duration: 0 } : PILL_SPRING}
        style={{
          background: "var(--bg-elevated)",
          border: "1px solid var(--border-soft)",
          boxShadow: "var(--shadow-elevated)",
        }}
      >
        {/* ── Brand section ── */}
        <div className="mb-2 flex items-center pb-3" style={{ borderBottom: "1px solid var(--border-soft)" }}>
          <div className="flex h-10 w-12 flex-shrink-0 items-center justify-center">
            <NavbarStaticLogo size={28} />
          </div>
          <LabelIn delay={0.05}>
            <div className="ml-1 whitespace-nowrap">
              <p className="font-sans text-[14px] font-semibold leading-none text-[var(--text-default)]">Playground HQ</p>
              <p className="mt-[3px] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">Project Memory</p>
            </div>
          </LabelIn>
        </div>

        {/* ── Nav items ── */}
        <div className="flex flex-col gap-px">
          {RAIL_ITEMS.map((item, index) => {
            const active = item.checkActive(pathname);
            return (
              <div key={item.key} className="relative">
                {active && (
                  <motion.span
                    layoutId="rail-active-indicator"
                    transition={INDICATOR_SPRING}
                    className="pointer-events-none absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-[var(--terracotta)]"
                  />
                )}
                <button
                  type="button"
                  aria-label={item.label}
                  onClick={() => navigate(item.route)}
                  className={[
                    "group flex h-11 w-full items-center gap-[14px] rounded-xl transition-colors duration-150",
                    active ? "bg-[var(--tint-terracotta)]" : "hover:bg-[var(--bg-hover)]",
                  ].join(" ")}
                >
                  <div className="flex w-12 flex-shrink-0 items-center justify-center">
                    <item.Icon
                      size={20}
                      strokeWidth={1.6}
                      className={active ? "text-[var(--terracotta)]" : "text-[var(--text-muted)] transition-colors duration-150 group-hover:text-[var(--text-default)]"}
                    />
                  </div>
                  <LabelIn delay={0.08 + index * 0.025}>
                    <span className={[
                      "whitespace-nowrap font-sans text-[14px]",
                      active ? "font-medium text-[var(--terracotta)]" : "font-normal text-[var(--text-default)]",
                    ].join(" ")}>
                      {item.label}
                    </span>
                  </LabelIn>
                </button>
              </div>
            );
          })}
        </div>

        {/* ── Divider ── */}
        <div className="my-2 h-px bg-[var(--border-soft)]" />

        {/* ── Theme toggle ── */}
        <button
          type="button"
          aria-label={`Theme: ${themeLabel}`}
          onClick={cycleMode}
          className="group flex h-11 w-full items-center gap-[14px] rounded-xl transition-colors duration-150 hover:bg-[var(--bg-hover)]"
        >
          <div className="flex w-12 flex-shrink-0 items-center justify-center">
            <ThemeIcon size={20} strokeWidth={1.6} className="text-[var(--text-muted)] transition-colors duration-150 group-hover:text-[var(--text-default)]" />
          </div>
          <LabelIn delay={0.08 + RAIL_ITEMS.length * 0.025}>
            <span className="whitespace-nowrap font-sans text-[14px] text-[var(--text-default)]">
              Theme{" "}
              <span className="font-mono text-[11px] text-[var(--text-muted)]">· {themeLabel}</span>
            </span>
          </LabelIn>
        </button>

        {/* ── Divider ── */}
        <div className="mt-2 h-px bg-[var(--border-soft)]" />

        {/* ── User / Profile ── */}
        <button
          type="button"
          aria-label="Profile"
          onClick={() => navigate("/profile")}
          className="group mt-2 flex h-11 w-full items-center gap-[14px] rounded-xl transition-all duration-150 hover:bg-[var(--bg-hover)]"
        >
          <div className="flex w-12 flex-shrink-0 items-center justify-center">
            <div
              className="overflow-hidden rounded-full"
              style={{ outline: pathname === "/profile" ? "2px solid var(--terracotta)" : "2px solid transparent", outlineOffset: 2 }}
            >
              <Avatar seed={displayName} size={30} name={displayName} />
            </div>
          </div>
          <LabelIn delay={0.08 + (RAIL_ITEMS.length + 1) * 0.025}>
            <div className="whitespace-nowrap">
              <p className="font-sans text-[13px] font-medium leading-none text-[var(--text-default)]">{displayName}</p>
              <p className="mt-[3px] font-mono text-[11px] text-[var(--text-muted)]">
                {user?.globalRole === "admin" || user?.globalRole === "owner" ? "Admin" : "Member"}
              </p>
            </div>
          </LabelIn>
        </button>
      </motion.div>
      <button
        type="button"
        aria-label={isExpanded ? "Collapse navigation" : "Expand navigation"}
        aria-expanded={isExpanded}
        onClick={() => setExpanded(!isExpanded)}
        className="absolute right-[-6px] top-1/2 z-[70] flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--bg-elevated)] text-[var(--text-muted)] shadow-[var(--shadow-elevated)] transition-colors hover:text-[var(--text-default)]"
      >
        {isExpanded ? <ChevronLeft size={14} strokeWidth={2} /> : <ChevronRight size={14} strokeWidth={2} />}
      </button>
    </motion.div>
  );
}
