// latrunculi/ moved to board/latrunculi/ (2026-12-11). This worker only removes the old one and reloads its pages,
// which then land on 404.html and are sent to the new address. Delete this folder a few months after the move.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));
