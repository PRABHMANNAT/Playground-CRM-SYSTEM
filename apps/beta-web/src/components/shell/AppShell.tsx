import { RecordsProvider } from "../../features/workspace/RecordsContext";
import { CopilotProvider } from "../../features/copilot/CopilotProvider";
import { CopilotPanel } from "../../features/copilot/Copilot";
import { motion, useReducedMotion } from "framer-motion";
import { Outlet, useLocation } from "react-router-dom";
import { NavRail } from "./NavRail";
import { CompanyProvider } from "../../features/company/CompanyContext";
import { WorkspaceStatus } from "../../features/company/WorkspaceStatus";

export function AppShell() {
  const { pathname } = useLocation();
  const prefersReducedMotion = useReducedMotion();

  return (
    <CompanyProvider><RecordsProvider><CopilotProvider><div className="flex h-screen overflow-hidden bg-[var(--bg-page)] text-[var(--text-default)]">
      <NavRail />

      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[var(--bg-page)]">
        <WorkspaceStatus />
        <motion.div
          key={pathname.split("/")[1]}
          initial={false}
          animate={{ opacity: 1 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.15 }}
          className="hq-page-enter min-h-0 flex-1"
        >
          <Outlet />
        </motion.div>
      </main>
      <CopilotPanel />
    </div></CopilotProvider></RecordsProvider></CompanyProvider>
  );
}
