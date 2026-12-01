// The portal's offline cache (2026-12-01, claude/atlas-portal-spec.md「ポータルのキャッシュ」).
// GitHub Pages lets the browser keep a file for 10 minutes only, so every later visit asked again for the ~110 files of the portal.
//  • a same-origin file asked for with ?v=…: cache first (its address changes whenever it changes — the ?v rule of CLAUDE.md);
//    when a new ?v of the same file is stored, the older ones go
//  • the page itself (navigation): network first, the cache when offline
//  • everything else (no ?v, other sites — fonts, Firebase): straight to the network, untouched
// Bump CACHE to throw everything away (e.g. a file that changed without its ?v going up).
const CACHE = 'atlas-v1';
self.addEventListener('install', () => self.skipWaiting());
let cacheP = null;
const cache = () => cacheP || (cacheP = caches.open(CACHE));
self.addEventListener('activate', e => { e.waitUntil(Promise.resolve(self.registration.navigationPreload && self.registration.navigationPreload.enable()).catch(() => {}).then(() => caches.keys()).then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('atlas-v')).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
async function versioned(req) {
  const c = await cache(), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok && r.type === 'basic') {
    const cl = r.clone(), u = new URL(req.url);
    c.put(req, cl).then(() => c.keys()).then(ks => ks.forEach(k => { const o = new URL(k.url); if (o.pathname === u.pathname && o.search !== u.search) c.delete(k); })).catch(() => {});
  }
  return r;
}
async function page(e) {
  const req = e.request;
  try {
    const r = (await e.preloadResponse) || await fetch(req);
    if (r.ok && r.type === 'basic') { const cl = r.clone(); cache().then(c => c.put(self.registration.scope, cl)).catch(() => {}); }
    return r;
  } catch (e) {
    const hit = await (await cache()).match(self.registration.scope);
    if (hit) return hit;
    throw e;
  }
}
// the page sends the files it loaded before this worker took over (first visit), so the next visit already finds them here
self.addEventListener('message', e => {
  const d = e.data;
  if (!d || d.type !== 'warm' || !Array.isArray(d.urls)) return;
  e.waitUntil(cache().then(async c => {
    for (const s of d.urls.slice(0, 400)) {
      try { const u = new URL(s); if (u.origin !== location.origin || !/[?&]v=/.test(u.search) || await c.match(s)) continue; const r = await fetch(s); if (r.ok && r.type === 'basic') await c.put(s, r); } catch (err) {}
    }
  }));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) return;
  if (req.mode === 'navigate') { if (u.pathname.endsWith('/atlas/') || u.pathname.endsWith('/atlas/index.html')) e.respondWith(page(e)); return; }
  if (/[?&]v=/.test(u.search)) e.respondWith(versioned(req));
});
