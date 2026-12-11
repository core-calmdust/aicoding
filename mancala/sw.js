// mancala/ moved to board/mancala/ (2026-12-11). This worker only removes the old one and reloads its pages,
// which then land on 404.html and are sent to the new address. Delete this folder a few months after the move.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.includes('mancala')) await caches.delete(k);   // only this game's caches (the origin's other games share caches)
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));
