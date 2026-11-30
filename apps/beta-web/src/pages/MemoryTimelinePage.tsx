import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Database, History } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { MemoryPage } from "./MemoryPage";
import { TimelinePage } from "./TimelinePage";
import "../styles/memory.css";

type Panel = "memory" | "timeline";
export function MemoryTimelinePage() {
  const [params, setParams] = useSearchParams();
  const reduced = useReducedMotion();
  const active: Panel = params.get("panel") === "timeline" ? "timeline" : "memory";
  function select(panel: Panel) { const next = new URLSearchParams(params); next.set("panel", panel); setParams(next); }
  return <div className="pg-memory-workspace">
    <nav className="pg-memory-navigation" aria-label="Memory views">
      <div className="pg-memory-switch">{([{ id: "memory", label: "Memory", Icon: Database }, { id: "timeline", label: "Timeline", Icon: History }] as const).map(({ id, label, Icon }) =>
        <button key={id} type="button" aria-current={active === id ? "page" : undefined} onClick={() => select(id)}>
          {active === id && <motion.span className="pg-memory-switch-active" layoutId="memory-view-pill" transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 460, damping: 36 }} />}
          <span><Icon size={16} aria-hidden="true" />{label}</span>
        </button>)}</div>
    </nav>
    <div className="pg-memory-panel"><AnimatePresence mode="wait" initial={false}>
      <motion.div key={active} className="pg-memory-panel-content" initial={{ opacity: reduced ? 1 : 0, y: reduced ? 0 : 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: reduced ? 1 : 0 }} transition={{ duration: reduced ? 0 : 0.16 }}>
        {active === "memory" ? <MemoryPage /> : <TimelinePage />}
      </motion.div>
    </AnimatePresence></div>
  </div>;
}
