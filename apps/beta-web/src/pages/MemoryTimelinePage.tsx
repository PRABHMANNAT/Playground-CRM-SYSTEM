import { AnimatePresence, motion } from "framer-motion";
import { useSearchParams } from "react-router-dom";
import { MemoryPage } from "./MemoryPage";
import { TimelinePage } from "./TimelinePage";

type Panel = "memory" | "timeline";

export function MemoryTimelinePage() {
  const [params, setParams] = useSearchParams();
  const active: Panel = params.get("panel") === "timeline" ? "timeline" : "memory";
  const setActive = (panel: Panel) => { const next = new URLSearchParams(params); next.set("panel", panel); setParams(next); };

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ background: "var(--bg-page)" }}>
      {/* Toggle bar */}
      <div
        className="flex flex-shrink-0 items-center gap-1 px-5 py-3"
        style={{ borderBottom: "1px solid var(--border-soft)" }}
      >
        <div
          className="relative flex items-center gap-0.5 rounded-full p-1"
          style={{ background: "var(--bg-inset)", border: "1px solid var(--border-soft)" }}
        >
          {(["memory", "timeline"] as Panel[]).map((panel) => {
            const isActive = active === panel;
            return (
              <button
                key={panel}
                type="button"
                onClick={() => setActive(panel)}
                className="relative z-10 rounded-full px-5 py-1.5 font-mono text-[12px] uppercase tracking-[0.14em] transition-colors duration-150"
                style={{
                  color: isActive ? "var(--bg-page)" : "var(--text-muted)",
                }}
              >
                {isActive && (
                  <motion.span
                    layoutId="memory-toggle-pill"
                    className="absolute inset-0 rounded-full"
                    style={{ background: "var(--terracotta)" }}
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative z-10">{panel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Panels */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          {active === "memory" ? (
            <motion.div
              key="memory"
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="absolute inset-0 overflow-hidden"
            >
              <MemoryPage />
            </motion.div>
          ) : (
            <motion.div
              key="timeline"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="absolute inset-0 overflow-hidden"
            >
              <TimelinePage />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
