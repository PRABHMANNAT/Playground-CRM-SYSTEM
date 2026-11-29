import type { CSSProperties } from "react";
import { FOUNDERS } from "../../features/company/types";
import { useLocalProfiles } from "../../features/accounts/localAccounts";

export function findFounder(person: string) {
  const normalized = person.trim().toLowerCase();
  return FOUNDERS.find((founder) => founder.id === normalized || founder.name.toLowerCase() === normalized || normalized === "adi" && founder.id === "adhiraj");
}

export function FounderAvatar({ person, className = "", size, decorative = false, original = false }: {
  person: string;
  className?: string;
  size?: number;
  decorative?: boolean;
  original?: boolean;
}) {
  const founder = findFounder(person);
  const profile = useLocalProfiles((state) => state.profiles.find((p) => p.id === founder?.id || p.id === person || p.displayName === person));
  const label = profile?.displayName ?? founder?.name ?? person;
  const custom = original ? undefined : profile?.avatar;
  const style = {
    ...(size ? { width: size, height: size } : {}),
    ...(founder && !custom ? { "--photo-scale": founder.photoScale, "--photo-left": founder.photoLeft, "--photo-top": founder.photoTop } : {}),
  } as CSSProperties;
  return <span
    className={`pg-founder-avatar ${className}`}
    data-person={founder?.id ?? person}
    style={style}
    role={decorative ? undefined : "img"}
    aria-label={decorative ? undefined : label}
    aria-hidden={decorative || undefined}
    title={founder ? `${label} · ${founder.role}` : label}
  >
    <span className="pg-founder-initials" aria-hidden="true">{label.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>
    {(custom || founder) && <img key={custom ?? founder?.avatar} src={custom ?? founder?.avatar} style={custom ? { width: "100%", height: "100%", left: 0, top: 0, objectFit: "cover" } : undefined} alt="" decoding="async" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />}
  </span>;
}
