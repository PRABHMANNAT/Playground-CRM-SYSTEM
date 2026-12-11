import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { desktopAlertPath, desktopAlertTitle, type DesktopAlert } from "../../../../../shared/desktop-alerts";
import { apiJson, ApiError } from "../../lib/api";
import { disableBackgroundAlerts, enableBackgroundAlerts, ownsBackgroundAlerts, playAlertSound, PRIORITY_MEETING_ALERT_EVENT, resumeAlertSound } from "./browser";

const empty = { enabled: false, sound: true, background: false };
const seenInTab = new Map<string, number>();
const ttl = 5 * 60_000;

async function claimAlert(key: string, id: string, notify: () => void) {
  const claim = () => {
    const now = Date.now();
    for (const [entry, expiresAt] of seenInTab) if (expiresAt <= now) seenInTab.delete(entry);
    if (seenInTab.has(id)) return;
    seenInTab.set(id, now + ttl);
    try {
      const recent = JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, number>;
      if (recent[id] > now) return;
      const current = Object.fromEntries(Object.entries(recent).filter(([, expiresAt]) => expiresAt > now));
      localStorage.setItem(key, JSON.stringify({ ...current, [id]: now + ttl }));
    } catch { /* Keep tab-local deduplication when storage is unavailable. */ }
    notify();
  };
  if (navigator.locks) await navigator.locks.request(key, claim);
  else claim();
}

function readSettings(key: string) {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(key) ?? "{}") } as typeof empty; }
  catch { return empty; }
}

export function useDesktopAlerts(projectId: string, userId: string, reloadTasks: () => void) {
  const key = `playground:desktop-alerts:${userId}`;
  const [settings, setSettings] = useState(() => readSettings(key));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const supported = window.isSecureContext && "Notification" in window;
  const background = settings.background && ownsBackgroundAlerts(userId);
  const delivery = useRef({ navigate, sound: settings.sound, background, reloadTasks });
  delivery.current = { navigate, sound: settings.sound, background, reloadTasks };

  function save(value: typeof settings) {
    setSettings(value);
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Settings remain active for this tab. */ }
  }

  useEffect(() => {
    setSettings(readSettings(key));
    const onStorage = (event: StorageEvent) => { if (event.key === key) setSettings(readSettings(key)); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key]);

  useEffect(() => {
    if (!settings.enabled || !settings.sound || !userId) return;
    window.addEventListener("pointerdown", resumeAlertSound);
    window.addEventListener("keydown", resumeAlertSound);
    return () => {
      window.removeEventListener("pointerdown", resumeAlertSound);
      window.removeEventListener("keydown", resumeAlertSound);
    };
  }, [settings.enabled, settings.sound, userId]);

  useEffect(() => {
    if (!projectId || !userId || !settings.enabled || !supported) return;
    const abort = new AbortController();
    const seen = new Set<string>();
    let first = true;
    let timer: ReturnType<typeof setTimeout>;
    let checking = false;
    let retryAt = 0;
    let failures = 0;
    const sound = (id: string, kind: DesktopAlert["kind"], show?: (played: boolean) => void) => {
      void claimAlert(`${key}:seen`, id, () => {
        if (abort.signal.aborted) return;
        if (kind === "meeting") window.dispatchEvent(new Event(PRIORITY_MEETING_ALERT_EVENT));
        const played = delivery.current.sound && playAlertSound(kind);
        show?.(played);
      }).catch(() => undefined);
    };
    const poll = async () => {
      if (abort.signal.aborted || checking || Date.now() < retryAt) return;
      clearTimeout(timer);
      // Push already delivers hidden-tab alerts. Keep a fallback for devices without push.
      if (!navigator.onLine || document.hidden && delivery.current.background) return;
      checking = true;
      try {
        const alerts = await apiJson<DesktopAlert[]>(`/v1/projects/${projectId}/desktop-alerts`, { signal: abort.signal });
        if (abort.signal.aborted) return;
        failures = 0; retryAt = 0;
        const fresh = alerts.filter((alert) => !seen.has(alert.id) && (!first || alert.kind === "meeting"));
        first = false;
        seen.clear();
        alerts.forEach((alert) => seen.add(alert.id));
        for (const alert of fresh) sound(alert.id, alert.kind, (played) => {
          if (delivery.current.background || Notification.permission !== "granted") return;
          const notification = new Notification(desktopAlertTitle(alert.kind), {
            icon: "/favicon.svg", tag: `playground-alert-${alert.id}`, silent: played || !delivery.current.sound,
            body: alert.body ?? undefined,
          });
          notification.onclick = () => {
            window.focus();
            if (alert.kind === "task") delivery.current.reloadTasks();
            delivery.current.navigate(desktopAlertPath(alert));
            notification.close();
          };
        });
      } catch (error) {
        failures++;
        retryAt = Date.now() + (error instanceof ApiError && error.status === 429
          ? Math.max(10, error.retryAfter) * 1000
          : Math.min(60000, 10000 * 2 ** Math.min(failures, 3)));
      } finally {
        checking = false;
        if (!abort.signal.aborted) timer = setTimeout(poll, Math.max(document.hidden ? 15000 : 10000, retryAt - Date.now()));
      }
    };
    const onPush = (event: MessageEvent) => {
      const data = event.data;
      if (data?.type === "playground-desktop-alert" && data.userId === userId && typeof data.id === "string" &&
        (data.kind === "chat" || data.kind === "task" || data.kind === "meeting")) sound(data.id, data.kind);
    };
    void poll();
    document.addEventListener("visibilitychange", poll);
    window.addEventListener("online", poll);
    navigator.serviceWorker?.addEventListener("message", onPush);
    return () => {
      abort.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", poll);
      window.removeEventListener("online", poll);
      navigator.serviceWorker?.removeEventListener("message", onPush);
    };
  }, [projectId, userId, key, settings.enabled, supported]);

  async function toggle() {
    if (busy || !userId || !supported) return;
    setBusy(true);
    setMessage("");
    try {
      if (settings.enabled) {
        if (ownsBackgroundAlerts(userId)) await disableBackgroundAlerts();
        save({ ...settings, enabled: false, background: false });
        return;
      }
      if (settings.sound) resumeAlertSound();
      if (await Notification.requestPermission() !== "granted") {
        setMessage("Allow notifications for this site in Chrome to turn on desktop alerts.");
        return;
      }
      let background = false;
      try { background = await enableBackgroundAlerts(userId); } catch { /* Open-tab alerts are still available. */ }
      save({ ...settings, enabled: true, background });
      if (settings.sound) playAlertSound("chat");
    } catch {
      setMessage("Could not change desktop alerts. Try again.");
    } finally { setBusy(false); }
  }

  function toggleSound() {
    if (!settings.sound) resumeAlertSound();
    save({ ...settings, sound: !settings.sound });
  }

  return { ...settings, background, supported, busy, message, toggle, toggleSound };
}
