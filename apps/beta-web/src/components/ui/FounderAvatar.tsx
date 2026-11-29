import type { CSSProperties } from "react";
import { FOUNDERS } from "../../features/company/types";

export function findFounder(person: string) {
  const normalized = person.trim().toLowerCase();
  return FOUNDERS.find((founder) => founder.id === normalized || founder.name.toLowerCase() === normalized || normalized === "adi" && founder.id === "adhiraj");
}

export function FounderAvatar({ person, className = "", size, decorative = false }: {
  person: string;
  className?: string;
  size?: number;
  decorative?: boolean;
}) {
  const founder = findFounder(person);
  const label = founder?.name ?? person;
  const style = {
    ...(size ? { width: size, height: size } : {}),
    ...(founder ? { "--photo-scale": founder.photoScale, "--photo-left": founder.photoLeft, "--photo-top": founder.photoTop } : {}),
  } as CSSProperties;
  return <span
    className={`pg-founder-avatar ${className}`}
    data-person={founder?.id ?? person}
    style={style}
    role={decorative ? undefined : "img"}
    aria-label={decorative ? undefined : label}
    aria-hidden={decorative || undefined}
    title={founder ? `${founder.name} · ${founder.role}` : label}
  >
    <span className="pg-founder-initials" aria-hidden="true">{label.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>
    {founder && <img src={founder.avatar} alt="" decoding="async" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />}
  </span>;
}
