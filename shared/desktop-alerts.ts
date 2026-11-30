export type DesktopAlert = {
  id: string;
  kind: "chat" | "task";
  target: string;
};

export function desktopAlertTitle(kind: DesktopAlert["kind"]) {
  return kind === "chat" ? "New Playground chat message" : "New Playground task assignment";
}

export function desktopAlertPath(alert: DesktopAlert) {
  return alert.kind === "chat"
    ? `/team-chat?channel=${encodeURIComponent(alert.target)}`
    : `/tasks?record=${encodeURIComponent(alert.target)}`;
}
