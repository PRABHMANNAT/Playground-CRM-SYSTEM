import { Suspense } from "react";
import { RecordsProvider } from "../../features/workspace/RecordsContext";
import { CopilotProvider } from "../../features/copilot/CopilotProvider";
import { CopilotPanel } from "../../features/copilot/Copilot";
import { motion, useReducedMotion } from "framer-motion";
import { Outlet, useLocation } from "react-router-dom";
import { NavRail } from "./NavRail";
import { CompanyProvider } from "../../features/company/CompanyContext";
import { WorkspaceStatus } from "../../features/company/WorkspaceStatus";
import { WorkspaceTopbar } from "./WorkspaceTopbar";
import { TeamChatSync } from "../../features/team-chat/store";

export function AppShell() {
  const { pathname } = useLocation();
  const prefersReducedMotion = useReducedMotion();

  return (
    <CompanyProvider><RecordsProvider><CopilotProvider><div className="pg-app">
      <TeamChatSync />
      <a className="pg-skip-link" href="#workspace-content">Skip to content</a>
      <NavRail />

      <div className="pg-main-surface">
        <WorkspaceTopbar />
        <WorkspaceStatus />
        <motion.main
          key={pathname.split("/")[1]}
          initial={false}
          animate={{ opacity: 1 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.15 }}
          id="workspace-content"
          tabIndex={-1}
          className="hq-page-enter pg-page-content"
        >
          <Suspense fallback={<div role="status">Opening workspace…</div>}><Outlet /></Suspense>
        </motion.main>
      </div>
      <CopilotPanel />
    </div></CopilotProvider></RecordsProvider></CompanyProvider>
  );
}
