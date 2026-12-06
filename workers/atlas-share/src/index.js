/* 世界のボドゲ大百科：結果ごとのシェア画像 (2026-12-01)
   The app draws the result card itself (atlas/share.js, 1200×630) and sends it here; this Worker keeps it in KV for TTL_DAYS
   and answers the link the player shares:
     POST /up                 the card (image/jpeg or image/png, 1200×630, ≤ 300 KB) + a Turnstile token → { url }
     GET  /r/<game>/<id>      a small page whose og:image is that card, which sends a person on to atlas/#games/<game>
     GET  /i/<id>             the card itself
   Once a card has expired, /r/<game>/<id> goes to the game's own share page (atlas/s/<game>.html, its per-game picture).
   Nothing here draws a picture: drawing one on the Worker takes ~110 ms of CPU, past the free plan's 10 ms.
   (2026-12-07 ユーザー「リンクのプレビューを画像にする」, the puzzles' own pages — shared/sharecard.js) A card sent from a game's own
   page (meta p: 1, a game of PAGES) gets the link /g/<game>/<id>: a person who opens it goes on to that page (slither/ …), and
   once the card has expired the link goes to that page too (its own og:image, the game's picture).
   Free plan budget: KV 1,000 writes/day (one per share), 100,000 reads/day, 1 GB; the app falls back to atlas/s/<game>.html
   whenever this answers anything but 200. */

const MAX_BYTES = 300 * 1024, W = 1200, H = 630;
const GAME_RE = /^[a-z0-9][a-z0-9-]{0,31}$/, ID_RE = /^[A-Za-z0-9]{10}$/;
// the puzzles that share from their own page (the folder a person is sent to)
const PAGES = { slither: 'slither/', mines: 'mines/', hashi: 'hashi/', hitofude: 'hitofude/', mathcross: 'mathcross/', nobiru: 'nobiru/', sudoku: 'sudoku/', 'speed-sudoku': 'speed-sudoku/' };
const LOCALE = { ja: 'ja_JP', en: 'en_US', zh: 'zh_CN', 'zh-TW': 'zh_TW', ko: 'ko_KR', es: 'es_ES', fr: 'fr_FR', pt: 'pt_BR', de: 'de_DE', hi: 'hi_IN', ar: 'ar_AR', ru: 'ru_RU', id: 'id_ID', tr: 'tr_TR' };
const OPEN = { ja: '遊ぶ', en: 'Play', zh: '开始玩', 'zh-TW': '開始玩', ko: '플레이', es: 'Jugar', fr: 'Jouer', pt: 'Jogar', de: 'Spielen', hi: 'खेलें', ar: 'العب', ru: 'Играть', id: 'Main', tr: 'Oyna' };

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
const json = (o, st, h) => new Response(JSON.stringify(o), { status: st || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h } });

function newId() {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', b = crypto.getRandomValues(new Uint8Array(10));
  let s = ''; for (const x of b) s += A[x % 62]; return s;
}
// The picture's own type and size, read from its bytes (the content-type header is only a claim).
function imageInfo(u) {
  if (u.length > 24 && u[0] === 0x89 && u[1] === 0x50 && u[2] === 0x4e && u[3] === 0x47) {   // PNG: IHDR
    const v = new DataView(u.buffer, u.byteOffset); return { type: 'image/png', ext: 'png', w: v.getUint32(16), h: v.getUint32(20) };
  }
  if (u.length > 4 && u[0] === 0xff && u[1] === 0xd8) {   // JPEG: the first SOFn marker
    let i = 2;
    while (i + 9 < u.length) {
      if (u[i] !== 0xff) { i++; continue; }
      const m = u[i + 1];
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
      const len = (u[i + 2] << 8) | u[i + 3];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { type: 'image/jpeg', ext: 'jpg', h: (u[i + 5] << 8) | u[i + 6], w: (u[i + 7] << 8) | u[i + 8] };
      i += 2 + len;
    }
  }
  return null;
}
function cors(req, env) {
  const o = req.headers.get('origin') || '', ok = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  return ok.includes(o) ? { 'access-control-allow-origin': o, 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type, x-share-meta, x-turnstile', 'access-control-max-age': '86400', vary: 'origin' } : null;
}
async function turnstileOk(token, ip, env) {
  if (!token || !env.TURNSTILE_SECRET) return false;
  const f = new FormData(); f.append('secret', env.TURNSTILE_SECRET); f.append('response', token); if (ip) f.append('remoteip', ip);
  let d;
  try { const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: f }); if (!r.ok) { console.log('siteverify http ' + r.status); return false; } d = await r.json(); } catch (e) { console.log('siteverify failed'); return false; }
  const hosts = (env.TURNSTILE_HOSTS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!d.success) console.log('siteverify: ' + (d['error-codes'] || []).join(','));
  else if (hosts.length && !hosts.includes(d.hostname)) console.log('siteverify host: ' + d.hostname);
  return !!d.success && (!hosts.length || hosts.includes(d.hostname));
}

async function upload(req, env) {
  const h0 = cors(req, env), no = (e, st, h) => { console.log('up refused: ' + e); return json({ error: e }, st, h); };
  if (!h0) return no('origin', 403);
  const h = h0;
  let meta;
  try { meta = JSON.parse(decodeURIComponent(req.headers.get('x-share-meta') || '')); } catch (e) { return no('meta', 400, h); }
  const g = String(meta.g || ''); if (g !== 'atlas' && !GAME_RE.test(g)) return no('game', 400, h);
  const len = +req.headers.get('content-length') || 0; if (len > MAX_BYTES) return no('size', 413, h);
  if (!(await turnstileOk(req.headers.get('x-turnstile'), req.headers.get('cf-connecting-ip'), env))) return no('turnstile', 403, h);
  const u = new Uint8Array(await req.arrayBuffer());
  if (!u.length || u.length > MAX_BYTES) return no('size', 413, h);
  const im = imageInfo(u); if (!im || im.w !== W || im.h !== H) return no('image ' + (im ? im.w + 'x' + im.h : 'unknown'), 415, h);
  const id = newId(), lang = LOCALE[meta.l] ? meta.l : 'ja';
  const pg = meta.p === 1 && Object.prototype.hasOwnProperty.call(PAGES, g);
  const md = { g, t: im.type, l: lang, ti: clip(meta.t, 120), d: clip(meta.d, 200), n: clip(meta.n, 60), p: pg ? 1 : 0 };
  try {
    await env.SHOTS.put(id, u, { expirationTtl: Math.max(60, (+env.TTL_DAYS || 30) * 86400), metadata: md });
  } catch (e) { return no('store ' + (e && e.message || ''), 503, h); }   // (the day's free writes used up, or KV down: the app keeps its own link)
  return json({ url: new URL(`/${pg ? 'g' : 'r'}/${g}/${id}`, req.url).href }, 200, h);
}

function gamePage(env, g) { return g === 'atlas' ? env.SITE + 'atlas/' : `${env.SITE}atlas/s/${g}.html`; }
function playUrl(env, g) { return g === 'atlas' ? env.SITE + 'atlas/' : `${env.SITE}atlas/#games/${g}`; }

async function page(req, env, g, id, own) {
  if (own && !Object.prototype.hasOwnProperty.call(PAGES, g)) return Response.redirect(env.SITE, 302);
  if ((g !== 'atlas' && !GAME_RE.test(g)) || !ID_RE.test(id)) return Response.redirect(own ? env.SITE + PAGES[g] : env.SITE + 'atlas/', 302);
  const r = await env.SHOTS.getWithMetadata(id, { type: 'stream' });
  if (r.value) r.value.cancel();
  const m = r.metadata;
  // expired (or a mistyped link): the game's own share page — a puzzle's own page (with its og:image) for /g/
  if (!m || m.g !== g || (own && m.p !== 1)) return Response.redirect(own ? env.SITE + PAGES[g] : gamePage(env, g), 302);
  const self = new URL(req.url), img = new URL(`/i/${id}.${m.t === 'image/png' ? 'png' : 'jpg'}`, self).href, to = own ? env.SITE + PAGES[g] : playUrl(env, g);
  const title = m.ti || (own ? 'CALMDUST COLLECTION' : '世界のボドゲ大百科'), desc = m.d || '';
  const html = `<!doctype html>
<html lang="${esc(m.l)}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(self.origin + self.pathname)}">
<meta property="og:site_name" content="CALMDUST COLLECTION">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:type" content="${esc(m.t)}">
<meta property="og:image:width" content="${W}">
<meta property="og:image:height" content="${H}">
<meta property="og:image:alt" content="${esc(title)}">
<meta property="og:locale" content="${LOCALE[m.l] || 'ja_JP'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(img)}">
<script>location.replace(${JSON.stringify(to)});</script>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fff3d6;font:700 18px system-ui,sans-serif;color:#2b2b33;padding:16px;box-sizing:border-box}main{max-width:600px;width:100%;text-align:center}img{width:100%;height:auto;border-radius:16px;display:block;margin:0 0 16px}a{color:#3b8a5f}</style>
</head><body><main><img src="${esc(img)}" alt="${esc(title)}" width="${W}" height="${H}"><a href="${esc(to)}">${esc(OPEN[m.l] || OPEN.ja)} — ${own ? 'CALMDUST COLLECTION' : '世界のボドゲ大百科'}</a></main></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300', 'x-robots-tag': 'noindex' } });
}

async function image(req, env, ctx, id) {
  if (!ID_RE.test(id)) return new Response('not found', { status: 404 });
  const cache = caches.default, key = new Request(new URL(req.url).origin + '/i/' + id);
  const hit = await cache.match(key); if (hit) return hit;
  const r = await env.SHOTS.getWithMetadata(id, { type: 'arrayBuffer' });
  if (!r.value) return new Response('not found', { status: 404, headers: { 'cache-control': 'public, max-age=300' } });
  const res = new Response(r.value, { headers: { 'content-type': (r.metadata && r.metadata.t) || 'image/jpeg', 'cache-control': 'public, max-age=86400, immutable', 'x-robots-tag': 'noindex', 'access-control-allow-origin': '*' } });
  ctx.waitUntil(cache.put(key, res.clone()).catch(() => {}));   // (a no-op where the cache isn't available)
  return res;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), p = url.pathname;
    if (p === '/up') {
      if (req.method === 'OPTIONS') { const h = cors(req, env); return new Response(null, { status: h ? 204 : 403, headers: h || {} }); }
      if (req.method === 'POST') return upload(req, env);
      return new Response('method', { status: 405 });
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('method', { status: 405 });
    let m;
    if ((m = /^\/r\/([^/]+)\/([^/.]+)\/?$/.exec(p))) return page(req, env, m[1], m[2], false);
    if ((m = /^\/g\/([^/]+)\/([^/.]+)\/?$/.exec(p))) return page(req, env, m[1], m[2], true);
    if ((m = /^\/i\/([A-Za-z0-9]+)(?:\.(?:jpg|png))?$/.exec(p))) return image(req, env, ctx, m[1]);
    if (p === '/robots.txt') return new Response('User-agent: *\nAllow: /\n', { headers: { 'content-type': 'text/plain' } });
    return Response.redirect(env.SITE + 'atlas/', 302);
  }
};
