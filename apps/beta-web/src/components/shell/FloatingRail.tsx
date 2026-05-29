import { motion } from "framer-motion";
import { Brain, FileText, LayoutGrid, Moon, Search, Settings, Users } from "lucide-react";
import { SocratesLogo } from "../ui/SocratesLogo";
import type { LucideIcon } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export const RAIL_WIDTH = 96; // 16px gap + 64px pill + 16px gap

type RailItem = {
  key: string;
  Icon: LucideIcon;
  route: string;
  label: string;
  checkActive: (pathname: string) => boolean;
};

const RAIL_ITEMS: RailItem[] = [
  {
    key: "dashboard",
    Icon: LayoutGrid,
    route: "/dashboard",
    label: "DASHBOARD",
    checkActive: (p) => p === "/dashboard",
  },
  {
    key: "memory",
    Icon: FileText,
    route: "/memory",
    label: "MEMORY",
    checkActive: (p) => p === "/memory" || p.startsWith("/memory/"),
  },
  {
    key: "search",
    Icon: Search,
    route: "/memory",
    label: "SEARCH",
    checkActive: () => false,
  },
  {
    key: "socrates",
    Icon: Brain,
    route: "/socrates",
    label: "SOCRATES",
    checkActive: (p) => p === "/socrates",
  },
  {
    key: "timeline",
    Icon: Users,
    route: "/timeline",
    label: "TIMELINE",
    checkActive: () => false,
  },
  {
    key: "integrations",
    Icon: Settings,
    route: "/connectors",
    label: "INTEGRATIONS",
    checkActive: (p) => p === "/connectors" || p === "/integrations",
  },
];

function Tooltip({ label }: { label: string }) {
  return (
    <div className="pointer-events-none absolute left-[calc(100%+14px)] top-1/2 z-[200] -translate-y-1/2 whitespace-nowrap rounded-full bg-[#1A1714] px-3 py-1.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white">{label}</span>
    </div>
  );
}

export function FloatingRail() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const initials =
    user?.displayName
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() ?? "U";

  return (
    <div
      className="fixed z-[100]"
      style={{ left: 16, top: "50%", transform: "translateY(-50%)", width: 64 }}
    >
      <div
        className="flex flex-col items-center py-5"
        style={{
          background: "#FAF7F1",
          borderRadius: 32,
          border: "1px solid #E8E0D3",
          boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
        }}
      >
        {/* Logo */}
        <div className="mb-1 flex items-center justify-center">
          <SocratesLogo size={18} className="text-[#1A1714]" />
        </div>

        {/* Nav items */}
        <div className="flex w-full flex-col items-center">
          {RAIL_ITEMS.map((item) => {
            const active = item.checkActive(pathname);
            return (
              <div key={item.key} className="group relative flex w-full items-center justify-center py-[3px]">
                {active && (
                  <motion.span
                    layoutId="rail-indicator"
                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                    className="pointer-events-none absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-[#C84A1F]"
                  />
                )}
                <button
                  type="button"
                  onClick={() => navigate(item.route)}
                  className={[
                    "flex h-10 w-10 items-center justify-center rounded-xl transition-colors duration-150",
                    active ? "text-[#C84A1F]" : "text-[#8A8378] hover:text-[#1A1714]",
                  ].join(" ")}
                >
                  <item.Icon size={20} strokeWidth={1.6} />
                </button>
                <Tooltip label={item.label} />
              </div>
            );
          })}
        </div>

        {/* Moon — no-op theme toggle */}
        <div className="group relative mt-3 flex w-full items-center justify-center py-[3px]">
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#8A8378] transition-colors duration-150 hover:text-[#1A1714]"
          >
            <Moon size={20} strokeWidth={1.6} />
          </button>
          <Tooltip label="THEME" />
        </div>

        {/* Avatar */}
        <div className="group relative mt-2 flex w-full items-center justify-center py-[3px]">
          <button
            type="button"
            onClick={() => navigate("/profile")}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8E0D3] font-mono text-[11px] font-medium text-[#1A1714] ring-2 ring-transparent transition-all duration-150 hover:ring-[#C84A1F]/40"
          >
            {initials}
          </button>
          <Tooltip label="PROFILE" />
        </div>
      </div>
    </div>
  );
}
