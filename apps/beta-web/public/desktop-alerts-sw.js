self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

function alertURL(path) {
  if (typeof path !== "string" || (path !== "/dashboard" && !/^\/(team-chat|tasks)\?/.test(path))) return null;
  return new URL(path, self.location.origin);
}

self.addEventListener("push", (event) => {
  let payload;
  try { payload = event.data?.json(); } catch { return; }
  const url = alertURL(payload?.path);
  const titles = {
    chat: "New Playground chat message",
    task: "New Playground task assignment",
    meeting: "Priority Playground meeting",
  };
  if (!url || typeof payload.id !== "string" || !Object.hasOwn(titles, payload.kind)) return;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    await self.registration.showNotification(titles[payload.kind], {
      icon: "/favicon.svg",
      tag: `playground-alert-${payload.id}`,
      body: typeof payload.body === "string" ? payload.body : undefined,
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
