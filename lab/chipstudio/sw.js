// BIT8YTE: makes the page cross-origin isolated (SharedArrayBuffer) for the parallel playback — the song rendered ahead
// by helper threads (js/core/par.js) — as shared/mtengine.js does for the games (shared/mt-sw.js). No offline cache.
importScripts('../../shared/mt-sw.js?v=7');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { MTSW.handle(e, null); });
