import { apiJson } from "../../lib/api";
import type { DesktopAlert } from "../../../../../shared/desktop-alerts";

export const PRIORITY_MEETING_ALERT_EVENT = "playground:priority-meeting-alert";
const ownerKey = "playground:desktop-push-owner";
const workerPath = "/desktop-alerts-sw.js";
let audio: AudioContext | undefined;
let nextBeep = 0;

export function resumeAlertSound() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume().catch(() => undefined);
}

const alertNotes = { chat: [880, 1175], task: [659, 880, 1319], meeting: [659, 988, 1175] };

export function playAlertSound(kind: DesktopAlert["kind"]) {
  const context = audio;
  if (context?.state !== "running") return false;
  const start = Math.max(context.currentTime, nextBeep);
  const notes = alertNotes[kind];
  notes.forEach((frequency, index) => {
    const playAt = start + index * 0.085;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, playAt);
    gain.gain.linearRampToValueAtTime(0.16, playAt + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, playAt + 0.085);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(playAt);
    oscillator.stop(playAt + 0.09);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  });
  nextBeep = start + notes.length * 0.085 + 0.07;
  return true;
}

export async function enableBackgroundAlerts(userId: string) {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return false;
  const { publicKey } = await apiJson<{ publicKey: string | null }>("/v1/desktop-alerts/config");
  if (!publicKey) return false;
  await navigator.serviceWorker.register(workerPath);
  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (subscription && localStorage.getItem(ownerKey) !== userId) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
  const { endpoint, keys } = subscription.toJSON();
  try {
    await apiJson("/v1/desktop-alerts/subscribe", { method: "POST", body: JSON.stringify({ endpoint, keys }) });
    localStorage.setItem(ownerKey, userId);
    return true;
  } catch (error) {
    await subscription.unsubscribe().catch(() => undefined);
    throw error;
  }
}

export async function disableBackgroundAlerts() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
  const registration = await navigator.serviceWorker.getRegistration(workerPath);
  if (!registration?.active?.scriptURL.endsWith(workerPath)) return;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return;
  await subscription.unsubscribe();
  localStorage.removeItem(ownerKey);
  await apiJson("/v1/desktop-alerts/unsubscribe", {
    method: "POST", body: JSON.stringify({ endpoint: subscription.endpoint }),
  }).catch(() => undefined);
}

export function ownsBackgroundAlerts(userId: string) {
  try { return localStorage.getItem(ownerKey) === userId; } catch { return false; }
}
