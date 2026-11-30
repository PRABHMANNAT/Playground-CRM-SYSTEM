import { SocratesNavIcon } from "../ui/SocratesLogo";
import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Avatar from "../ui/Avatar";
import { ArrowLeftIcon, BooksIcon, MessageSquareIcon } from "../ui/AppIcons";
import OmniLogo from "../ui/OmniLogo";
import { useAuth } from "../../context/AuthContext";
import { useWorkspaceStore } from "../../store/workspaceStore";

export const NAV_BAR_WIDTH = 148;

type NavItem = {
  key: string;
  label: string;
  icon: ReactNode;
  route: string;
  active: boolean;
};

const viewerByRole = {
  manager: { initials: "PM", label: "Manager", seed: "Project Manager" },
  dev: { initials: "BE", label: "Beta user", seed: "Beta Engineer" }
} as const;

function NavItemButton({ item, onClick }: { item: NavItem; onClick: () => void }) {
  return (
    <button
      type="button"
      title={item.label}
      onClick={onClick}
      className={[
        "relative flex h-9 w-full items-center gap-2 px-3 text-left transition-colors",
        item.active ? "bg-[rgba(184,84,61,0.18)]" : "hover:bg-[rgba(255,255,255,0.06)]"
      ].join(" ")}
    >
      {item.active ? <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-[#B8543D]" /> : null}

      <span className={item.active ? "text-[#E8A090]" : "text-[rgba(250,248,245,0.45)]"}>{item.icon}</span>
      <span className="truncate font-sans text-[13px] text-[#FAF8F5]">{item.label}</span>
    </button>
  );
}

export function NavBar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { signOut } = useAuth();
  const userRole = useWorkspaceStore((state) => state.userRole);
  const profileName = useWorkspaceStore((state) => state.profileName);
  const role = userRole === "developer" ? "dev" : "manager";
  const viewer = viewerByRole[role];

  const items: NavItem[] = [
    {
      key: "memory",
      label: "MEMORY",
      icon: <BooksIcon />,
      route: "/memory",
      active: pathname === "/memory" || pathname.startsWith("/memory/docs/")
    },
    {
      key: "connectors",
      label: "CONNECTORS",
      icon: <MessageSquareIcon />,
      route: "/connectors",
      active: pathname === "/connectors"
    },
    {
      key: "socrates",
      label: "SOCRATES",
      icon: <SocratesNavIcon size={20} />,
      route: "/socrates",
      active: pathname === "/socrates"
    },
    {
      key: "back",
      label: "LOG OUT",
      icon: <ArrowLeftIcon />,
      route: "/memory",
      active: false
    }
  ];

  return (
    <aside
      style={{ width: NAV_BAR_WIDTH }}
      className="fixed left-0 top-0 z-50 flex h-screen flex-col overflow-hidden border-r border-[rgba(255,255,255,0.08)] bg-[#1A1612]"
    >
      <div className="flex h-12 items-center gap-2 px-3">
        <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center">
          <OmniLogo size={26} />
        </div>

        <span className="truncate font-sans text-[14px] text-[#FAF8F5]">Playground HQ</span>
      </div>

      <div className="flex-1 pt-1">
        {items.map((item) => (
          <NavItemButton key={item.key} item={item} onClick={() => (item.key === "back" ? void signOut() : navigate(item.route))} />
        ))}
      </div>

      <div className="mb-3 px-3">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex-shrink-0">
            <Avatar seed={viewer.seed} size={24} name={viewer.seed} role={viewer.label} />
          </div>

          <span className="truncate font-sans text-[12px] text-[rgba(250,248,245,0.5)]">{profileName || viewer.label}</span>
        </div>
      </div>
    </aside>
  );
}
