import { motion } from "framer-motion";
import { useCallback, useEffect, useState, type PointerEvent as ReactPointerEvent } from "react";
import { TbChevronLeft, TbChevronRight } from "react-icons/tb";
import { Outlet, useLocation } from "react-router-dom";
import { RAIL_WIDTH, FloatingRail } from "./FloatingRail";
import { SocratesPanel } from "./SocratesPanel";

const navTransition = {
  type: "spring",
  stiffness: 300,
  damping: 30
} as const;

const DEFAULT_SOCRATES_WIDTH = 360;
const MIN_SOCRATES_WIDTH = 280;
const MAX_SOCRATES_WIDTH = 720;
const MIN_MAIN_WIDTH = 520;
const WIDTH_STORAGE_KEY = "orchestra.beta.socratesPanelWidth";

function readStoredWidth() {
  if (typeof window === "undefined") return DEFAULT_SOCRATES_WIDTH;
  const parsed = Number(window.localStorage.getItem(WIDTH_STORAGE_KEY));
  return Number.isFinite(parsed) ? parsed : DEFAULT_SOCRATES_WIDTH;
}

function maxPanelWidth() {
  if (typeof window === "undefined") return MAX_SOCRATES_WIDTH;
  const preferred = window.innerWidth - RAIL_WIDTH - MIN_MAIN_WIDTH;
  const viewportSafe = Math.max(0, window.innerWidth - RAIL_WIDTH - 48);
  const available = preferred >= MIN_SOCRATES_WIDTH ? preferred : viewportSafe;
  return Math.min(MAX_SOCRATES_WIDTH, available);
}

function clampPanelWidth(width: number) {
  const maxWidth = maxPanelWidth();
  const minWidth = Math.min(MIN_SOCRATES_WIDTH, maxWidth);
  return Math.min(Math.max(width, minWidth), maxWidth);
}

export function AppShell() {
  const { pathname } = useLocation();
  const isFullSocratesRoute = pathname === "/socrates" || pathname === "/socrates/";
  const [socratesOpen, setSocratesOpen] = useState(true);
  const [panelWidth, setPanelWidth] = useState(() => clampPanelWidth(readStoredWidth()));
  const socratesWidth = socratesOpen && !isFullSocratesRoute ? panelWidth : 0;

  useEffect(() => {
    const handleResize = () => {
      setPanelWidth((current) => clampPanelWidth(current));
    };
    window.addEventListener("resize", handleResize);
    handleResize();
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    window.localStorage.setItem(WIDTH_STORAGE_KEY, String(panelWidth));
  }, [panelWidth]);

  const handleResizeStart = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = panelWidth;

    const handleMove = (moveEvent: PointerEvent) => {
      setPanelWidth(clampPanelWidth(startWidth + moveEvent.clientX - startX));
    };

    const handleUp = () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp, { once: true });
  }, [panelWidth]);

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg-page)] text-[var(--text-default)]">
      <FloatingRail />

      <div className="relative flex min-h-0 min-w-0 flex-1">
        <motion.div
          initial={false}
          animate={{ width: socratesWidth }}
          transition={navTransition}
          className="h-full flex-shrink-0 overflow-hidden"
        >
          {!isFullSocratesRoute ? <SocratesPanel width={panelWidth} /> : null}
        </motion.div>

        {socratesOpen && !isFullSocratesRoute ? (
          <motion.div
            role="separator"
            aria-label="Resize Socrates panel"
            aria-orientation="vertical"
            initial={false}
            animate={{ left: socratesWidth }}
            transition={navTransition}
            onPointerDown={handleResizeStart}
            className="absolute inset-y-0 z-[55] w-2 -translate-x-1/2 cursor-col-resize bg-transparent transition-colors hover:bg-[var(--tint-terracotta)]"
          />
        ) : null}

        {!isFullSocratesRoute ? (
        <motion.button
          type="button"
          initial={false}
          animate={{ left: socratesWidth }}
          transition={navTransition}
          onClick={() => setSocratesOpen((open) => !open)}
          className="absolute top-1/2 z-[60] flex h-9 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-r-md border border-l-0 border-[var(--border-soft)] bg-[var(--bg-elevated)] text-[var(--text-muted)] shadow-[2px_0_8px_rgba(26,22,18,0.06)] transition-colors hover:border-[var(--terracotta)] hover:text-[var(--terracotta)]"
          aria-label={socratesOpen ? "Hide Socrates panel" : "Show Socrates panel"}
          aria-expanded={socratesOpen}
        >
          {socratesOpen ? <TbChevronLeft size={16} strokeWidth={1.8} /> : <TbChevronRight size={16} strokeWidth={1.8} />}
        </motion.button>
        ) : null}

        <main className="min-h-0 min-w-0 flex-1 overflow-hidden bg-[var(--bg-page)]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
