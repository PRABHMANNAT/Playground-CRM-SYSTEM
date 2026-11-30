self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

function alertURL(path) {
  if (typeof path !== "string" || !/^\/(team-chat|tasks)\?/.test(path)) return null;
  return new URL(path, self.location.origin);
}

self.addEventListener("push", (event) => {
  let payload;
  try { payload = event.data?.json(); } catch { return; }
  const url = alertURL(payload?.path);
  if (!url || typeof payload.id !== "string" || !["chat", "task"].includes(payload.kind)) return;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const title = payload.kind === "chat" ? "New Playground chat message" : "New Playground task assignment";
    await self.registration.showNotification(title, {
      icon: "/favicon.svg",
      tag: `playground-alert-${payload.id}`,
      data: { path: url.pathname + url.search },
    });
    for (const client of windows) client.postMessage({
      type: "playground-desktop-alert", id: payload.id, kind: payload.kind, userId: payload.userId,
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = alertURL(event.notification.data?.path);
  if (!url) return;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const current = windows.find((client) => client.url === url.href);
    if (current) return current.focus();
    return self.clients.openWindow(url.href);
  })());
});
