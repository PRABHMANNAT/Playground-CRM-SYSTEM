export type DesktopAlert = {
  id: string;
  kind: "chat" | "task" | "meeting";
  target: string;
  body?: string | null;
};

export function desktopAlertTitle(kind: DesktopAlert["kind"]) {
  if (kind === "meeting") return "Priority Playground meeting";
  return kind === "chat" ? "New Playground chat message" : "New Playground task assignment";
}

export function desktopAlertPath(alert: DesktopAlert) {
  if (alert.kind === "meeting") return "/dashboard";
  return alert.kind === "chat"
    ? `/team-chat?channel=${encodeURIComponent(alert.target)}`
    : `/tasks?record=${encodeURIComponent(alert.target)}`;
}
