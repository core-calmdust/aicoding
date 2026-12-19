/* 世界のボドゲ大百科：結果ごとのシェア画像 (2026-12-01)
   The app draws the result card itself (atlas/share.js, 1200×630) and sends it here; this Worker keeps it in KV for TTL_DAYS
   and answers the link the player shares:
     POST /up                 the card (image/jpeg or image/png, 1200×630, ≤ 300 KB) + a Turnstile token → { url }
     GET  /r/<game>/<id>      a page whose og:image is that card; a person sees the card (the score) and a button to atlas/#games/<game>
     GET  /i/<id>             the card itself
   Once a card has expired, the page says so (with the game's picture as its preview) and keeps the button to the game.
   Nothing here draws a picture: drawing one on the Worker takes ~110 ms of CPU, past the free plan's 10 ms.
   (2026-12-07 ユーザー「リンクのプレビューを画像にする」, the puzzles' own pages — shared/sharecard.js) A card sent from a game's own
   page (meta p: 1, a game of PAGES) gets the link /g/<game>/<id>: the same score page, whose button goes to that page (puzzle/slither/ …).
   Free plan budget: KV 1,000 writes/day (one per share), 100,000 reads/day, 1 GB; the app falls back to atlas/s/<game>.html
   whenever this answers anything but 200. */

const MAX_BYTES = 300 * 1024, W = 1200, H = 630;
const GAME_RE = /^[a-z0-9][a-z0-9-]{0,31}$/, ID_RE = /^[A-Za-z0-9]{10}$/;
// the puzzles that share from their own page (the folder a person is sent to)
const PAGES = { slither: 'puzzle/slither/', mines: 'puzzle/mines/', hashi: 'puzzle/hashi/', sumcross: 'puzzle/sumcross/', zeroone: 'puzzle/zeroone/', gallery: 'puzzle/gallery/', hotaru: 'puzzle/hotaru/', potion: 'puzzle/potion/', camp: 'puzzle/camp/', floe: 'puzzle/floe/', hitofude: 'puzzle/hitofude/', mathcross: 'puzzle/mathcross/', nobiru: 'puzzle/nobiru/', sudoku: 'puzzle/sudoku/', 'speed-sudoku': 'puzzle/speed-sudoku/', jailbreak: 'puzzle/jailbreak/', samegame: 'puzzle/samegame/' };
const LOCALE = { ja: 'ja_JP', en: 'en_US', zh: 'zh_CN', 'zh-TW': 'zh_TW', ko: 'ko_KR', es: 'es_ES', fr: 'fr_FR', pt: 'pt_BR', de: 'de_DE', hi: 'hi_IN', ar: 'ar_AR', ru: 'ru_RU', id: 'id_ID', tr: 'tr_TR' };
// (2026-12-08 ユーザー「ゲーム紹介ではなくスコア表示で」「共有ボタンは全てスコア」) the page a person opens shows the card itself (the score), with a
// button to the game: no more sending them on at once. The words of that page, in the 14 languages of the apps.
const OPEN = { ja: 'このゲームで遊ぶ', en: 'Play this game', zh: '玩这个游戏', 'zh-TW': '玩這個遊戲', ko: '이 게임 하기', es: 'Jugar a este juego', fr: 'Jouer à ce jeu', pt: 'Jogar este jogo', de: 'Dieses Spiel spielen', hi: 'यह खेल खेलें', ar: 'العب هذه اللعبة', ru: 'Играть в эту игру', id: 'Mainkan game ini', tr: 'Bu oyunu oyna' };
const GONE = { ja: 'この結果の画像は保存期間（30日）が過ぎました。', en: 'This result picture has expired (kept for 30 days).', zh: '此结果图片已过保存期（30天）。', 'zh-TW': '此結果圖片已超過保存期限（30天）。', ko: '이 결과 이미지는 보관 기간(30일)이 지났어요.', es: 'La imagen de este resultado ha caducado (se guarda 30 días).', fr: 'L’image de ce résultat a expiré (conservée 30 jours).', pt: 'A imagem deste resultado expirou (guardada por 30 dias).', de: 'Das Ergebnisbild ist abgelaufen (30 Tage gespeichert).', hi: 'इस नतीजे का चित्र समाप्त हो गया है (30 दिन तक रखा जाता है)।', ar: 'انتهت صلاحية صورة هذه النتيجة (تُحفظ 30 يومًا).', ru: 'Срок хранения картинки с результатом истёк (30 дней).', id: 'Gambar hasil ini sudah kedaluwarsa (disimpan 30 hari).', tr: 'Bu sonucun resminin süresi doldu (30 gün saklanır).' };
const SERIES = { ja: '世界のボドゲ大百科', en: 'World Board Game Atlas', zh: '世界桌游大全', 'zh-TW': '世界桌遊大百科', ko: '세계의 보드게임 대전', es: 'Atlas Mundial de Juegos de Mesa', fr: 'Atlas mondial des jeux de société', pt: 'Atlas Mundial de Jogos de Tabuleiro', de: 'Welt-Brettspielatlas', hi: 'विश्व बोर्ड गेम एटलस', ar: 'أطلس ألعاب الطاولة', ru: 'Атлас настольных игр', id: 'Atlas Permainan Papan Dunia', tr: 'Dünya Masa Oyunları Atlası' };
// the language of a page with no card behind it (expired): the browser's first language the apps know, else Japanese
function langOf(req) {
  for (const part of (req.headers.get('accept-language') || '').split(',')) {
    const t = part.split(';')[0].trim(); if (!t) continue;
    if (/^zh-(tw|hk|mo|hant)/i.test(t)) return 'zh-TW';
    const b = t.slice(0, 2).toLowerCase(); if (LOCALE[b]) return b;
  }
  return 'ja';
}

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

function playUrl(env, g) { return g === 'atlas' ? env.SITE + 'atlas/' : `${env.SITE}atlas/#games/${g}`; }

// The score page: the card as large as the screen allows (phone and PC), the series' name, and one button to the game —
// the game's own page (PAGES, /g/) or the 大百科's page of that game (/r/). An expired card shows a short note in the same frame.
// Its og:/twitter: meta is what the social sites read for the preview (the card; once expired, the game's picture as before).
function shell({ lang, title, desc, ogUrl, img, imgType, alt, to, body }) {
  const L = LOCALE[lang] ? lang : 'ja', series = SERIES[L];
  return `<!doctype html>
<html lang="${esc(L)}" dir="${L === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(ogUrl)}">
<meta property="og:site_name" content="CALMDUST COLLECTION">
${img ? `<meta property="og:image" content="${esc(img)}">
${imgType ? `<meta property="og:image:type" content="${esc(imgType)}">
<meta property="og:image:width" content="${W}">
<meta property="og:image:height" content="${H}">
` : ''}<meta property="og:image:alt" content="${esc(alt)}">
` : ''}<meta property="og:locale" content="${LOCALE[L]}">
<meta name="twitter:card" content="${img ? 'summary_large_image' : 'summary'}">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
${img ? `<meta name="twitter:image" content="${esc(img)}">
` : ''}<style>
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:max(14px,env(safe-area-inset-top)) 14px max(16px,env(safe-area-inset-bottom));background:radial-gradient(circle at 20% 10%,#fff8e6,#f3e3bd);color:#2b2b33;font:700 16px "Zen Maru Gothic","Noto Sans JP","Noto Sans Devanagari","Noto Sans Arabic",system-ui,sans-serif}
.brand{font-size:15px;font-weight:900;letter-spacing:.04em;color:#7a5a2a}
.card{width:min(100%,1200px,calc((100vh - 170px) * 1.905));width:min(100%,1200px,calc((100dvh - 170px) * 1.905));aspect-ratio:1200/630;border-radius:18px;overflow:hidden;box-shadow:0 18px 50px rgba(60,40,10,.28);background:#fffdf7;display:flex;align-items:center;justify-content:center}
.card img{width:100%;height:100%;display:block}
.gone{padding:24px;text-align:center;font-size:17px;line-height:1.6;color:#6b6658}
.play{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:0 30px;border-radius:999px;background:#2fa36b;color:#fff;text-decoration:none;font-size:18px;font-weight:900;box-shadow:0 4px 0 #1f7a4e}
.play:active{transform:translateY(2px);box-shadow:0 2px 0 #1f7a4e}
.play:focus-visible{outline:3px solid #2b2b33;outline-offset:3px}
.play svg{width:20px;height:20px;fill:currentColor}
</style>
</head><body><div class="brand">${esc(series)}</div><main class="card">${body}</main><a class="play" href="${esc(to)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>${esc(OPEN[L])}</a></body></html>`;
}
const htmlRes = (html, age) => new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': `public, max-age=${age}`, 'x-robots-tag': 'noindex' } });

async function page(req, env, g, id, own) {
  if (own && !Object.prototype.hasOwnProperty.call(PAGES, g)) return Response.redirect(env.SITE, 302);
  if ((g !== 'atlas' && !GAME_RE.test(g)) || !ID_RE.test(id)) return Response.redirect(own ? env.SITE + PAGES[g] : env.SITE + 'atlas/', 302);
  const r = await env.SHOTS.getWithMetadata(id, { type: 'stream' });
  if (r.value) r.value.cancel();
  const m = r.metadata, self = new URL(req.url), to = own ? env.SITE + PAGES[g] : playUrl(env, g);
  // expired (or a mistyped link): a note in the card's place, the button to the game; the preview is the game's picture
  if (!m || m.g !== g || (own && m.p !== 1)) {
    const lang = langOf(req), title = own ? 'CALMDUST COLLECTION' : SERIES[lang];
    const pic = own ? `${env.SITE}images/${g}.webp` : g === 'atlas' ? `${env.SITE}images/atlas/og-atlas.jpg` : `${env.SITE}images/atlas/og/${g}.jpg`;
    return htmlRes(shell({ lang, title, desc: GONE[lang], ogUrl: self.origin + self.pathname, img: pic, imgType: '', alt: title, to, body: `<p class="gone">${esc(GONE[lang])}</p>` }), 300);
  }
  const img = new URL(`/i/${id}.${m.t === 'image/png' ? 'png' : 'jpg'}`, self).href;
  const title = m.ti || (own ? 'CALMDUST COLLECTION' : '世界のボドゲ大百科'), desc = m.d || '';
  return htmlRes(shell({ lang: m.l, title, desc, ogUrl: self.origin + self.pathname, img, imgType: m.t, alt: title, to, body: `<img src="${esc(img)}" alt="${esc(title)}" width="${W}" height="${H}">` }), 300);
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
