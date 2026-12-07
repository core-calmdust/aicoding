/* 共有リンクのスコア表示のページ（/g/・/r/、期限切れ）を手元で描いて測る (2026-12-08)。KV は偽物。node workers/atlas-share/tools/score-page.mjs
   → 320×568・390×844・1440×900 で、画像とボタンが画面に収まるか・ボタンが押せるか・すぐに移らないか・og:image を出す。OUT=<dir> で画像を保存。 */
import path from 'path'; import { execSync } from 'child_process'; import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const W = (await import(new URL('../src/index.js', import.meta.url))).default;
const OUT = process.env.OUT || '/tmp';
const b = await chromium.launch();
// a 1200×630 card picture to keep in the mock KV
let pg = await b.newPage(); const png = Buffer.from(await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 1200; c.height = 630; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 1200, 630); gr.addColorStop(0, '#f26b1d'); gr.addColorStop(1, '#ffe28a'); g.fillStyle = gr; g.fillRect(0, 0, 1200, 630); g.fillStyle = '#fffdf7'; g.fillRect(40, 40, 1120, 550); g.fillStyle = '#f26b1d'; g.font = '900 120px sans-serif'; g.fillText('11,255', 480, 360); return c.toDataURL('image/png').split(',')[1]; }), 'base64'); await pg.close();
const KV = { 'AAAAAAAAAA': { g: 'jailbreak', t: 'image/png', l: 'ja', ti: 'だつごくスライダー！ — 11,255', d: 'デイリー脱獄 · 12/8 · むずかしい · 金メダル · 世界のボドゲ大百科', n: '', p: 1 },
  'BBBBBBBBBB': { g: 'chess', t: 'image/png', l: 'en', ti: 'Chess — Win', d: 'vs AI Lv 5 · World Board Game Atlas', n: '', p: 0 },
  'CCCCCCCCCC': { g: 'samegame', t: 'image/png', l: 'ar', ti: 'SameGame POP! — 263', d: 'x', n: '', p: 1 } };
const env = { SITE: 'https://core-calmdust.github.io/aicoding/', SHOTS: { async getWithMetadata(id, o) { const m = KV[id]; if (!m) return { value: null, metadata: null }; return { value: o.type === 'stream' ? { cancel() {} } : png, metadata: m }; } } };
const ctx0 = { waitUntil() {} }; globalThis.caches = { default: { match: async () => null, put: async () => {} } };
const cases = [['/g/jailbreak/AAAAAAAAAA', 'ja'], ['/r/chess/BBBBBBBBBB', 'en'], ['/g/samegame/CCCCCCCCCC', 'ar'], ['/g/slither/ZZZZZZZZZZ', 'en'], ['/r/chess/ZZZZZZZZZZ', 'ja']];
for (const [p, al] of cases) {
  const res = await W.fetch(new Request('https://w.test' + p, { headers: { 'accept-language': al } }), env, ctx0); const h = await res.text();
  console.log(p, res.status, (h.match(/<meta (property|name)="(og:image|twitter:card|og:title)" content="[^"]*"/g) || []).join(' | '), '→', (h.match(/class="play" href="([^"]*)"/) || [])[1], /location\.replace/.test(h) ? 'REDIRECT!' : '');
  for (const [w, hh] of [[320, 568], [390, 844], [1440, 900]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: hh }, isMobile: w < 900, hasTouch: w < 900, deviceScaleFactor: 1 });
    await ctx.route('**/*', async r => { const u = new URL(r.request().url()); if (u.host !== 'w.test') return r.abort(); const x = await W.fetch(new Request(u.href, { headers: { 'accept-language': al } }), env, ctx0); r.fulfill({ status: x.status, headers: Object.fromEntries(x.headers), body: Buffer.from(await x.arrayBuffer()) }); });
    const q = await ctx.newPage(); await q.goto('https://w.test' + p); await q.waitForTimeout(300);
    const m = await q.evaluate(() => { const R = s => document.querySelector(s).getBoundingClientRect(), c = R('.card'), a = R('.play'), br = R('.brand'); const t = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
      return { card: [Math.round(c.width), Math.round(c.height)], fits: br.top >= 0 && a.bottom <= innerHeight && c.left >= 0 && c.right <= innerWidth, btnH: Math.round(a.height), hit: !!(t && t.closest('.play')), scroll: document.documentElement.scrollHeight > innerHeight, overflow: document.querySelector('.play').scrollWidth > document.querySelector('.play').clientWidth }; });
    console.log('  ', w + 'x' + hh, JSON.stringify(m));
    await q.screenshot({ path: `${OUT}/score${p.replace(/\//g, '-')}-${w}.png` }); await ctx.close();
  }
}
await b.close();
