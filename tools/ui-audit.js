#!/usr/bin/env node
/* ui-audit — 1局（1問）を最後まで終えたあとの「戻る」「ホーム」「結果ポップアップのボタン」と、ルールコース（チュートリアル）を
   iPhone 13 相当（390×844・DPR3・タッチ・モバイル）の実タップで確かめる検査。
   (2026-12-05 ユーザー「クリア後に『もう一度』『ランキング』『次の問題』以外で、上の戻るボタンが効かずホームに戻れない」
    「クリア後のポップアップが出なくなっている」「スマホでチュートリアルが操作しにくい」)

   使い方:
     node tools/ui-audit.js                    … トップページの全ゲーム＋大百科（atlas）
     node tools/ui-audit.js hitofude reversi    … 指定のゲームだけ（大百科の3D卓は atlas:<id>、例 atlas:reversi）
     オプション: --only=result|tour|align   --acts=back,hist,tab（結果で試す操作を絞る）   --out=/tmp/ui-audit   --v（詳しく）
     --vp=1440x900 / 1920x1080 / 1024x768t（t = タッチのタブレット）: 画面の大きさ（既定は iPhone 13）
     --only=pause: 一時停止の幕（shared/pauseveil.js）— 出る・上のバーにかからない・ぼかし・Esc／戻る／つづけるで再開
     --only=hdr（--vp と）: ホーム・ルール・設定・遊ぶ画面・結果で共通ヘッダーが出ているか（不透明な画面に隠れていないか）
     --skins=式 --skin=式（$ID を置き換え）: JS で切り替える見た目（スキン）を同じページで全部着て測る（align と）
     --themes（align と）: CSS にある盤・画面のテーマ（html/body の data-bd・data-theme・data-skin）をすべて切り替えて測る
     align: 遊ぶ画面の「揃い」（幅の広い札・盤・下のボタン帯の左右の端 ±2px、同じ行の札の上端・高さ ±2px。claude/quality-bar.md）
   サーバーは不要（リポジトリのファイルを request routing で返す。外への通信は止める）。

   1. 結果（result）: ゲームごとの手順（下の R）で対局・問題を始め、最後まで終える（投了・クリア・失敗・時間切れ）。
      → 結果ポップアップ（画面の半分以上を覆う重なり）が出ること（NORESULT）。
      → 出た状態から、毎回やり直して次を1つずつ実タップ（page.touchscreen.tap）で押す:
         ・ヘッダーの戻る（‹）／ホーム … 結果が閉じ、遊んでいた画面から出ること（BACKDEAD：何も起きない、BACKHALF：結果が閉じただけ）
         ・ブラウザの戻る（iOS の端スワイプ） … 少なくとも結果が閉じること（HISTDEAD）、ゲームの外へ飛ばないこと（HISTLEAVE）
         ・結果ポップアップの各ボタン（もう一度・次へ・ランキング・閉じる・盤面を見る …） … 画面が変わること（BTNDEAD）。
           そのあとヘッダーの戻る／ホームでゲームのホームか一覧へ戻れること（AFTERDEAD）
   2. ルールコース（tour）: ルールボタンからコースを開き、「次へ」と、盤の上で光っている（指示された）所を実タップで押して最後まで進める。
      押す物が 44px 未満（SMALL）、画面の外・スクロールしないと見えない（OFFSCREEN）、別の要素の下（COVERED）、
      光っている所を押しても進まない（STUCK）を数値で拾う。
   失敗が1つでもあれば終了コード 1。新作・修正の公開前に通す（claude/game-conventions-addendum.md）。 */
'use strict';
const path = require('path'), fs = require('fs');
const { fixUrl, dirOf } = require('./gamedirs.js');   // (games moved into category folders: open them where they are now)
const PW = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const ROOT = path.join(__dirname, '..');
const HOST = 'uia.test', BASE = `http://${HOST}/`;
const args = process.argv.slice(2), opt = {}, only = [];
for (const a of args) { const m = a.match(/^--([\w-]+)(?:=(.*))?$/); if (m) opt[m[1]] = m[2] == null ? true : m[2]; else only.push(a.replace(/\/$/, '')); }
const OUT = opt.out || '/tmp/ui-audit'; fs.mkdirSync(OUT, { recursive: true });
const V = !!opt.v;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain', '.wasm': 'application/wasm', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.webmanifest': 'application/manifest+json' };

// ---------------------------------------------------------------- how to play each game to its end
// src: files whose closure gets a test door (window.__uiaE = s => eval(s), put before the closure's last "})();") — only in this test
// start / finish: steps. A string is evaluated in the page (through the door when the game has one); { tap: sel } taps it for real;
// 'resign' plays a few random taps on the board until 投了 can be pressed, then 投了 → はい (real taps). 'wait:ms'.
// back: the header's back / home (the first visible one is tapped). ends: several ways a game ends (each is audited).
// (the clear card: #clearOv .cbox — in some of them a card at the bottom with no dimmed backdrop, not a layer over the window)
const PUZ5 = (api) => ({ src: ['app.js'], back: '#pBack, #homeLink', result: '#clearOv .cbox', ends: {
  stage: { start: [`DB.auto=false`, `play(0,0)`], finish: [`cleared()`] },
  daily: { start: [`playDaily('e')`], finish: [`cleared()`] } } });
const R = {
  hitofude: PUZ5(), hashi: PUZ5(), nobiru: PUZ5(), slither: PUZ5(),
  mines: PUZ5(),
  sudoku: { src: ['app.js'], back: '#gBack, a.homebtn', ends: {
    daily: { start: [`DB.seenTut=1`, `go('d/'+today()+'/'+DIFFS[0])`], finish: [`G.grid=G.sol.slice();finish()`] },
    stage: { start: [`DB.seenTut=1`, `go('c/1/1')`], finish: [`G.grid=G.sol.slice();finish()`] } } },
  'speed-sudoku': { src: ['/puzzle/sudoku/speed.js'], back: '#sBack, #gBack, a.homebtn', ends: {
    stage: { start: [`location.hash='s/c/1/1'`, 'wait:5000'], finish: [`finish(true)`] } } },
  mathcross: { back0: 1, src: ['app.js'], patch: [['  function finish() {', '  window.__uiaFin = () => finish();\n  function finish() {']], back: '#pBack, a.home', ends: {
    daily: { start: [{ tap: '[data-lv]' }, 'wait:2500'], finish: [`__uiaFin()`] },
    stage: { start: [`startStage(0,0)`, 'wait:2500'], finish: [`__uiaFin()`] } } },
  samegame: { src: ['app.js'], back: '#gBack, #homeLink', result: '#gameMsg', ends: {
    daily: { start: [`startDaily('m')`, 'wait:4000'], finish: [`finishPuzzle(false)`] } } },
  jailbreak: { src: ['app.js'], back: '#gBack, #homeLink', result: '#gameMsg', ends: {
    daily: { start: [{ tap: '[data-dl]' }, 'wait:4000'], finish: [`win()`] } } },
  solitaire: { src: ['app.js'], back: 'a.home', ends: {
    win: { start: ['wait:1500', `if(!G||!st) startGame('klondike',{})`, 'wait:2500'], finish: [`win()`, 'wait:4000'] } } },
};
const BOARD = { back: 'a.home, .hb-home', ends: { resign: { start: [], finish: ['resign'] } } };
// the trick / dice games: the match's result card (#resOverlay) shown as the game shows it (its content is not what is checked here:
// the header's back / home, the browser's back and the card's buttons over it). The casino games have no result card (each hand's
// result is on the table; 投了 cashes out with a toast): only the rules course.
const CARDRES = { back: 'a.home, .hb-home', ends: { result: { start: ['wait:1500'], finish: [`document.getElementById('resOverlay').classList.add('show')`] } } };
for (const g of ['hearts', 'bridge', 'guandan', 'liarsdice']) R[g] = CARDRES;
// ダイヤモンドゲーム: 投了は最初の1手のあと（resign() は閉じた関数の中）
// セネト・ウル: 投了はさいころを振って1手指したあと — 手が運次第なので、投了と同じ終わり方を直接（resign() の go と同じ処理）
for (const g of ['senet', 'ur']) R[g] = { back: 'a.home, .hb-home', ends: { resign: { start: ['wait:1500'], finish: [`busyToken++; thinking = 0; game.end = { winner: 1 - game.human, why: 'resign' }; game.roll = null; cur = game.plies.length; reviewing = false; update(); onGameEnd()`, 'wait:2500'] } } };
R.diamond = { src: ['app.js'], back: 'a.home, .hb-home', ends: { resign: { start: ['wait:1500'], finish: ['resign()', 'wait:600', { tap: '.rsg-ov.show .yes' }, 'wait:2500'] } } };
for (const g of ['poker', 'blackjack', 'baccarat']) R[g] = { back: 'a.home, .hb-home', ends: {} };
// the games with their own title screen (arcade, story, mahjong portal): the home (title), rules and settings only — no end to play to here
for (const g of ['comet', 'comet-plus', 'lampblack', 'mahjong', 'dreadnoughts', 'stormshade', 'hexdeck', 'wyrm', 'overkill']) R[g] = R[g] || { back: 'a.home, .hb-home, #homeLink, a.homebtn', ends: {}, tour: false };
for (const g of ['agon', 'alquerque', 'amazons', 'backgammon', 'breakthrough', 'checkers', 'chess', 'connect4', 'dots', 'fanorona', 'foxgeese', 'go', 'gomoku', 'hex', 'janggi', 'konane', 'latrunculi', 'mancala', 'morris', 'patolli', 'reversi', 'senet', 'shogi', 'tafl', 'ugolki', 'ur', 'uttt', 'xiangqi', 'ludo',
  'baccarat', 'blackjack', 'bridge', 'chaturaji', 'diamond', 'domino', 'guandan', 'hearts', 'liarsdice', 'poker', 'hanafuda']) R[g] = R[g] || BOARD;

function themesOf(g) {
  const dir = path.join(ROOT, dirOf(g)); let txt = '';
  for (const f of fs.readdirSync(dir)) if (/\.(html|css)$/.test(f)) txt += fs.readFileSync(path.join(dir, f), 'utf8');
  const out = new Map(); for (const m of txt.matchAll(/\b(html|body)\[data-(bd|theme|skin)="?([a-z0-9_-]+)"?\]/g)) out.set(m[2] + '=' + m[3], { el: m[1], k: m[2], v: m[3] });
  return [...out.values()];
}
function games() {
  if (only.length) return only;
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const s = new Set(); for (const m of html.matchAll(/href:\s*'\.\/([a-z0-9-]+)\/'/g)) s.add(m[1]);
  return [...s].filter(g => fs.existsSync(path.join(ROOT, dirOf(g), 'index.html')));
}

// ---------------------------------------------------------------- in the page
const HELPERS = () => {
  window.__ua = {
    vis(e) { if (!e || !e.isConnected) return false; const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05 || n.hidden) return false; } return true; },
    real(e) { return !!(e.querySelector('button, a[href], input, canvas, [role=button]') || (e.innerText || '').trim()); },
    name(e) { return (e.id ? '#' + e.id : e.tagName.toLowerCase()) + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : ''); },
    // the layers over the page: fixed, covering ≥ 40 % of the window, with something in them
    layers() {
      const out = [], W = innerWidth * innerHeight;
      const scan = (n, d) => { for (const e of n.children) { if (/^(SCRIPT|STYLE|LINK|svg|CANVAS)$/i.test(e.tagName)) continue; const s = getComputedStyle(e); if (s.display === 'none') continue;
        if (s.position === 'fixed' && s.visibility !== 'hidden' && +s.opacity > .05 && s.pointerEvents !== 'none' && !e.hidden) { const r = e.getBoundingClientRect(); if (r.width * r.height > W * .4 && __ua.real(e)) { out.push(e); continue; } }
        if (d < 4) scan(e, d + 1); } };
      scan(document.body, 0); return out;
    },
    top() { const l = __ua.layers(); if (!l.length) return null; const z = e => { let v = 0; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n).zIndex; if (s !== 'auto') v = Math.max(v, +s); } return v; }; l.sort((a, b) => z(a) - z(b)); return l[l.length - 1]; },
    fp() { const l = __ua.layers().map(e => __ua.name(e) + ':' + (e.innerText || '').replace(/\s+/g, '').slice(0, 40)).join(','); return [location.pathname + location.search + location.hash, document.body.dataset.screen || '', document.body.dataset.view || '', l, [...document.querySelectorAll('.screen:not([hidden]), section[id]:not([hidden])')].filter(__ua.vis).map(e => e.id).join(',')].join('|'); },
    btns(root) {
      const o = []; (root || document).querySelectorAll('button, a[href], [role=button], .btn').forEach(e => {
        if (e.disabled || !__ua.vis(e)) return; if (e.closest('button, a[href], [role=button]') !== e && e.closest('button, a[href], [role=button]')) return;
        const r = e.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const t = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, cx)), Math.min(innerHeight - 1, Math.max(0, cy)));
        const hs = __ua.hit(e);
        o.push({ hw: hs.w, hh: hs.h, sel: __ua.mark(e), label: (e.getAttribute('aria-label') || e.textContent || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 24), id: e.id, x: cx, y: cy, w: r.width, h: r.height, off: cy < 0 || cy > innerHeight || cx < 0 || cx > innerWidth, cov: !!t && t !== e && !e.contains(t) ? __ua.name(t) : '' });
      }); return o;
    },
    // the size a finger really has: from the centre outwards, as far as a tap still lands on it (a ::after can make it larger than the box)
    hit(e) { const r = e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; const on = (x, y) => { const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); };
      if (!on(cx, cy)) return { w: r.width, h: r.height }; const span = (dx, dy) => { let k = 1; while (k < 40 && on(cx + dx * k, cy + dy * k)) k++; return k - 1; };
      return { w: Math.max(r.width, span(-1, 0) + span(1, 0) + 1), h: Math.max(r.height, span(0, -1) + span(0, 1) + 1) }; },
    mark(e) { if (!e.dataset.ua) e.dataset.ua = String(++__ua.n); return `[data-ua="${e.dataset.ua}"]`; }, n: 0,
    find(sel) { for (const q of sel.split(/\s*,\s*/)) { const l = [...document.querySelectorAll(q)].filter(__ua.vis); if (l.length) return __ua.mark(l[0]); } return null; },
    board() { let best = null, a = 0; document.querySelectorAll('canvas, #board, .board, svg.board, #boardWrap').forEach(c => { if (!__ua.vis(c)) return; const r = c.getBoundingClientRect(); if (r.width * r.height > a && r.width > 150 && r.top < innerHeight && r.bottom > 0) { a = r.width * r.height; best = { x: r.left, y: Math.max(0, r.top), w: r.width, h: Math.min(r.bottom, innerHeight) - Math.max(0, r.top) }; } }); return best; },
  };
};

async function newCtx(browser) {
  // --vp=1440x900 (PC: mouse, DPR 1) / --vp=1024x768t (tablet: touch, DPR 2); default the iPhone 13
  let ctx;
  const vp = /^(\d+)x(\d+)(t?)$/.exec(opt.vp || '');
  if (vp) ctx = await browser.newContext({ viewport: { width: +vp[1], height: +vp[2] }, screen: { width: +vp[1], height: +vp[2] }, deviceScaleFactor: vp[3] ? 2 : 1, hasTouch: !!vp[3], isMobile: false, locale: 'ja-JP' });
  else { const dev = Object.assign({}, PW.devices['iPhone 13']); delete dev.defaultBrowserType;
    ctx = await browser.newContext(Object.assign(dev, { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: 'ja-JP' })); }
  await ctx.addInitScript(HELPERS);
  await ctx.addInitScript(() => { try { localStorage.setItem('aicoding-lang', 'ja'); } catch (e) {} });
  return ctx;
}
async function routeFor(ctx, game, rec) {
  await ctx.route('**/*', async r => {
    const u = new URL(r.request().url());
    if (u.host !== HOST) return r.abort();
    let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'not found' });
    let body = fs.readFileSync(f);
    if (rec && rec.src && rec.src.some(s => p === (s[0] === '/' ? s : `/${game}/${s}`))) {
      let s = body.toString(); const i = s.lastIndexOf('})();');
      if (i > 0) s = s.slice(0, i) + ';window.__uiaE = s => eval(s);\n' + s.slice(i);
      for (const [a, b] of (rec.patch || [])) s = s.replace(a, b);
      body = s;
    }
    r.fulfill({ status: 200, body, headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' } });
  });
}

const sleep = (page, ms) => page.waitForTimeout(ms);
// a real tap (touch contexts) or a mouse click (PC: --vp without t)
const tapAt = (page, x, y) => (/^\d+x\d+$/.test(opt.vp || '') ? page.mouse.click(x, y) : page.touchscreen.tap(x, y));
async function tapSel(page, sel) {
  const s = await page.evaluate(q => __ua.find(q), sel).catch(() => null); if (!s) return null;
  const b = await page.$(s).then(e => e && e.boundingBox()).catch(() => null); if (!b) return null;
  await tapAt(page, b.x + b.width / 2, b.y + b.height / 2); return b;
}
// first-run dialogs (profile, daily stamp, what's new …): closed by their own buttons before the game starts
async function dismiss(page) {
  for (let k = 0; k < 4; k++) {
    const hit = await page.evaluate(() => {
      const t = __ua.top(); if (!t) return false;
      const b = [...t.querySelectorAll('#pfLater, .later, [data-close], .close, .mclose, #mX, .x, [aria-label="閉じる"], button')].filter(__ua.vis)
        .find(e => /pfLater|later|mX|close|閉じる|あとで|×|✕|OK|受け取る|はじめる|スキップ|とじる|このまま/i.test(e.id + ' ' + e.className + ' ' + (e.getAttribute('aria-label') || '') + ' ' + e.textContent));
      if (!b) return false; return __ua.mark(b);
    }).catch(() => false);
    if (!hit) return;
    await tapSel(page, hit); await sleep(page, 700);
  }
}
async function run(page, steps, rec) {
  for (const s of steps) {
    if (s === 'resign') { await resign(page); continue; }
    if (typeof s === 'string' && s.startsWith('wait:')) { await sleep(page, +s.slice(5)); continue; }
    if (s && s.tap) { await tapSel(page, s.tap); await sleep(page, 600); continue; }
    const r = await page.evaluate(([code, door]) => { try { const v = door && window.__uiaE ? __uiaE(code) : (0, eval)(code); return 'ok'; } catch (e) { return 'ERR ' + e.message; } }, [s, !!(rec.src && rec.src.length)]);
    if (r !== 'ok') throw new Error(`step "${s.slice(0, 60)}": ${r}`);
    await sleep(page, 900);
  }
}
async function resign(page) {
  const en = () => page.evaluate(() => { const b = document.getElementById('btnResign'); return !!b && !b.disabled && __ua.vis(b); }).catch(() => false);
  let last = null;
  for (let n = 0; n < 60 && !(await en()); n++) {
    const bd = await page.evaluate(() => __ua.board()); if (!bd) break;
    // the centre first (連珠's first stone), then pairs (a piece, then where it goes), and now and then the same point twice (a stone placed by a second tap)
    let px, py; if (n < 2) { px = .5; py = .5; } else if (n % 5 === 4 && last) { [px, py] = last; } else { px = .06 + .88 * Math.random(); py = n % 2 ? .62 + .32 * Math.random() : (n % 3 === 2 ? .3 + .4 * Math.random() : .06 + .88 * Math.random()); }
    last = [px, py]; await tapAt(page, bd.x + bd.w * px, bd.y + bd.h * py); await sleep(page, 260);
    if (n % 10 === 9) await dismiss(page);
  }
  if (await en()) {
    for (let k = 0; k < 4; k++) { await tapSel(page, '#btnResign'); for (let w = 0; w < 6; w++) { await sleep(page, 500); if (await tapSel(page, '.rsg-ov.show .yes, #confirmOverlay.show #btnConfirmYes')) { await sleep(page, 2600); return; } } await dismiss(page); }
    throw new Error('投了の確認が出ない');
  }
  // no move could be made by tapping: one legal move through the game's own functions (the board games' common shape:
  // posAt(cur) → pos.legal() / pos.moves(), playMove(m)), then the 投了 button by a real tap as above
  if (!(await en()) && await tapSel(page, '#btnPass')) { for (let w = 0; w < 30 && !(await en()); w++) await sleep(page, 500); if (await en()) { await tapSel(page, '#btnResign'); for (let w = 0; w < 8; w++) { await sleep(page, 500); if (await tapSel(page, '.rsg-ov.show .yes, #confirmOverlay.show #btnConfirmYes')) { await sleep(page, 2600); return; } } } }   // (囲碁: パス is a move)
  const moved = await page.evaluate(() => { try { const ev = (0, eval); if (typeof ev('playMove') !== 'function' || typeof ev('posAt') !== 'function') return false;
    let p = ev('posAt(cur)'); p = p && p.pos || p; const L = p.legal ? p.legal() : p.moves ? p.moves() : []; if (!L || !L.length) return false;
    ev('playMove')(L[Math.floor(L.length / 2)]); return true; } catch (e) { return false; } }).catch(() => false);
  if (moved) { for (let w = 0; w < 30 && !(await en()); w++) await sleep(page, 500); if (await en()) { await tapSel(page, '#btnResign'); for (let w = 0; w < 8; w++) { await sleep(page, 500); if (await tapSel(page, '.rsg-ov.show .yes, #confirmOverlay.show #btnConfirmYes')) { await sleep(page, 2600); return; } } } }
  // the game's own resign function (logged)
  const how = await page.evaluate(() => { for (const f of ['resignGame', 'resignNow', 'doResign', 'resign']) { try { const fn = (0, eval)(f); if (typeof fn === 'function') { fn(); return f; } } catch (e) {} } return ''; });
  if (!how) throw new Error('投了できる状態にならない');
  for (let w = 0; w < 6; w++) { await sleep(page, 400); if (await tapSel(page, '.rsg-ov.show .yes, #confirmOverlay.show #btnConfirmYes')) break; }
  await sleep(page, 2600);
}

// ---------------------------------------------------------------- 1. results
async function auditResult(browser, game, rec, res) {
  for (const [endName, end] of Object.entries(rec.ends || {})) {
    // which actions to try on the result: back, the browser's back, then each button of the result (found on the first pass)
    let acts = opt.acts ? String(opt.acts).split(',') : ['back', 'hist', 'tab'], btnList = null;   // (--acts=tab: only those)
    for (let ai = 0; ai < acts.length; ai++) {
      const act = acts[ai];
      const ctx = await newCtx(browser); await routeFor(ctx, game, rec);
      const page = await ctx.newPage(); page.on('dialog', d => d.dismiss().catch(() => {})); page.on('pageerror', e => { if (res.errors.length < 6) res.errors.push(e.message.slice(0, 140)); });
      const tag = `${game}/${endName}/${act}`;
      try {
        await page.goto(fixUrl(BASE + game + '/'), { timeout: 180000, waitUntil: 'load' }); await sleep(page, 2500);
        await dismiss(page);
        await run(page, end.start || [], rec); await sleep(page, 1500); await dismiss(page); await sleep(page, 800); await dismiss(page);
        const fPlay = await page.evaluate(() => __ua.fp());
        const before = await page.evaluate(() => __ua.layers().map(e => __ua.mark(e)));
        await run(page, end.finish || [], rec);
        // the result: a layer that was not there while playing
        let lay = null;
        for (let k = 0; k < 8 && !lay; k++) { await sleep(page, 600); lay = rec.result ? await page.evaluate(q => { const s = __ua.find(q); return s ? { sel: s, name: q, inline: 1 } : null; }, rec.result) : await page.evaluate(b => { const l = __ua.layers().filter(e => !b.includes(__ua.mark(e))); const t = __ua.top(); const e = l.includes(t) ? t : l[l.length - 1]; return e ? { sel: __ua.mark(e), name: __ua.name(e) } : null; }, before); }
        if (!lay) { if (ai === 0) { res.fails.push({ type: 'NORESULT', where: tag, how: '終えたあと結果ポップアップが出ない' }); await page.screenshot({ path: path.join(OUT, `${game}-${endName}-noresult.png`) }); } await ctx.close(); break; }
        await sleep(page, 1200);
        if (!btnList) {
          btnList = await page.evaluate(s => __ua.btns(document.querySelector(s)), lay.sel);
          res.info.push(`${endName}: 結果 ${lay.name} ボタン [${btnList.map(b => b.label || b.id).join(' / ')}]`);
          for (const b of btnList) { if (b.off) res.fails.push({ type: 'OFFSCREEN', where: tag, how: `結果のボタン「${b.label}」が画面の外` }); else if (b.cov) res.fails.push({ type: 'COVERED', where: tag, how: `結果のボタン「${b.label}」が ${b.cov} の下` }); else if (b.hw < 44 && b.hh < 44 || Math.min(b.hw, b.hh) < 32) res.warn.push(`${tag}: 結果のボタン「${b.label}」が小さい ${b.hw | 0}×${b.hh | 0}`); }
          if (!opt.acts) btnList.forEach((b, i) => { if (!b.off && !b.cov && !/シェア|共有|share/i.test(b.label)) acts.push('btn:' + i); });
          await page.screenshot({ path: path.join(OUT, `${game}-${endName}-result.png`) });
        }
        const f0 = await page.evaluate(() => __ua.fp()), u0 = page.url();
        const inGame = () => { try { return new URL(page.url()).pathname.split('/')[1] === game; } catch (e) { return false; } };
        const layOpen = () => page.evaluate(([s, inl]) => { const e = document.querySelector(s); return !!e && __ua.vis(e) && (inl || __ua.layers().includes(e)); }, [lay.sel, !!lay.inline]).catch(() => false);
        if (act === 'back') {
          // the first back / home one can see: not under the result card itself (a dimmed backdrop over it is fine — that is the point)
          const hb = await page.evaluate(q => { let first = null; for (const x of q.split(/\s*,\s*/)) for (const e of document.querySelectorAll(x)) { if (!__ua.vis(e)) continue; const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const cov = t && t !== e && !e.contains(t) ? t : null; const bare = !cov || (getComputedStyle(cov).position === 'fixed' && cov.getBoundingClientRect().width * cov.getBoundingClientRect().height > innerWidth * innerHeight * .4); const hs = __ua.hit(e); const o = { s: __ua.mark(e), w: hs.w, h: hs.h, cov: cov ? __ua.name(cov) : '', bare }; if (bare) return o; first = first || o; } return first; }, rec.back);
          if (!hb || !hb.bare) { res.fails.push({ type: 'NOBACK', where: tag, how: `結果の表示中にヘッダーの戻る／ホーム（${rec.back}）が見えない${hb ? '（' + hb.cov + ' の下）' : ''}` }); }
          else {
            if (hb.w < 44 && hb.h < 44) res.warn.push(`${tag}: ヘッダーの戻る／ホームが小さい ${hb.w | 0}×${hb.h | 0}`);
            await tapSel(page, hb.s); await sleep(page, 1800);
            const left = page.url() !== u0;
            const f1 = left ? '' : await page.evaluate(() => __ua.fp());
            const same = (a, b) => [1, 2, 4].every(i => a.split('|')[i] === b.split('|')[i]);
            if (!left && (f1 === f0 || await layOpen())) res.fails.push({ type: 'BACKDEAD', where: tag, how: `ヘッダーの戻る／ホームを押しても結果が閉じない・何も起きない${hb.cov ? '（' + hb.cov + ' の下）' : ''}` });
            else if (!left && same(f1, fPlay)) res.fails.push({ type: 'BACKHALF', where: tag, how: 'ヘッダーの戻る／ホームで結果が閉じただけで、遊んでいた画面から出ない' });
          }
        } else if (act === 'tab') {
          // the bottom tab bar (phones): another tab, tapped while the result is up — it must answer (not be eaten by the backdrop)
          const tb = await page.evaluate(() => { const bar = [...document.querySelectorAll('#mtabs, .mtabs, .tabbar, .btabs, .bnav, nav.tabs, #tabs, .tabs-bottom, #tabbar, .navbar')].find(e => { if (!__ua.vis(e)) return false; const r = e.getBoundingClientRect(); return r.bottom > innerHeight - 4 && r.top > innerHeight * .7; }); if (!bar) return null;
            const l = [...bar.querySelectorAll('button, a[href], [role=tab]')].filter(__ua.vis).filter(e => !(e.classList.contains('on') || e.classList.contains('cur') || e.classList.contains('active') || e.classList.contains('sel') || e.getAttribute('aria-current') === 'page' || e.getAttribute('aria-selected') === 'true')); const e = l[l.length - 1]; if (!e) return null;
            const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { s: __ua.mark(e), label: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 12), cov: t && t !== e && !e.contains(t) ? __ua.name(t) : '' }; });
          if (!tb) { if (V) console.log('   (下タブなし)', tag); }
          else {
            await tapSel(page, tb.s); await sleep(page, 1500);
            const left = page.url() !== u0, f1 = left ? '' : await page.evaluate(() => __ua.fp()).catch(() => '');
            const sel = await page.evaluate(s => { const e = document.querySelector(s); return !!e && (e.classList.contains('on') || e.classList.contains('cur') || e.classList.contains('active') || e.classList.contains('sel') || e.getAttribute('aria-current') === 'page' || e.getAttribute('aria-selected') === 'true'); }, tb.s).catch(() => false);
            const other = await page.evaluate(s => { const t = __ua.top(); return !!t && t !== document.querySelector(s); }, lay.sel).catch(() => false);   // (a tab that opens its own dialog — オンライン before you are online — answered too)
            if (!left && !sel && !other) res.fails.push({ type: 'TABDEAD', where: tag, how: `結果の表示中に下タブ「${tb.label}」を押しても切り替わらない${await layOpen() ? '（結果も開いたまま）' : '（結果が閉じただけ）'}${tb.cov ? '（' + tb.cov + ' の下）' : ''}` });
            else if (!left && await layOpen()) res.warn.push(`${tag}: 下タブ「${tb.label}」は切り替わるが結果が開いたまま`);
          }
        } else if (act === 'hist') {
          await page.goBack({ timeout: 8000 }).catch(() => {}); await sleep(page, 1500);
          if (!inGame()) res.fails.push({ type: 'HISTLEAVE', where: tag, how: `ブラウザの戻るで結果を閉じずにゲームの外へ（${page.url().replace(BASE, '/')}）` });
          else if (await layOpen()) res.fails.push({ type: 'HISTDEAD', where: tag, how: 'ブラウザの戻る（端スワイプ）で結果ポップアップが閉じない' });
        } else {
          const b = btnList[+act.slice(4)];
          const cur = await page.evaluate(s => __ua.btns(document.querySelector(s)), lay.sel).catch(() => []);
          const me = cur.find(c => c.label === b.label && (c.id || '') === (b.id || '')) || cur.find(c => c.label === b.label);
          if (!me) { res.warn.push(`${tag}: 結果のボタン「${b.label}」が2回目に見つからない`); await ctx.close(); continue; }
          await tapAt(page, me.x, me.y); await sleep(page, 1800);
          const left = page.url() !== u0; const f1 = left ? '' : await page.evaluate(() => __ua.fp()).catch(() => '');
          const stillOpen = !left && await layOpen();
          const form = await page.evaluate(s => { const e = document.querySelector(s); return !!e && !!e.querySelector('input, textarea'); }, lay.sel).catch(() => false);
          if (!left && f1 === f0 && stillOpen) { if (form && /^(OK|決定|保存|登録)$/i.test(b.label)) res.warn.push(`${tag}: 「${b.label}」（入力欄の確定）は空欄では何も起きない`); else res.fails.push({ type: 'BTNDEAD', where: tag, how: `結果のボタン「${b.label}」を押しても画面が変わらない` }); }
          else if (!left && inGame()) {
            // from where the button led: the header's back / home still leads out (to the game's home or a list)
            await dismiss(page);
            // a full-screen sheet over the header (phones' 新しい対局): its own 閉じる first — one more tap, but a way home
            const cl = await page.evaluate(q => { const h = __ua.find(q); const e = h && document.querySelector(h); if (!e) return null; const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!t || t === e || e.contains(t)) return null; const top = __ua.top(); if (!top) return null; const c = [...top.querySelectorAll('button, [role=button]')].filter(__ua.vis).find(x => /^(閉じる|とじる|×|✕|キャンセル)$/.test((x.textContent || '').trim()) || /閉じる|close/i.test(x.getAttribute('aria-label') || '')); return c ? __ua.mark(c) : null; }, rec.back).catch(() => null);
            if (cl) { await tapSel(page, cl); await sleep(page, 1200); res.info.push(`${tag}: 「${b.label}」のあとの全画面の画面は自分の「閉じる」で閉じてからホームへ`); }
            const f2 = await page.evaluate(() => __ua.fp()).catch(() => '');
            const s = await page.evaluate(q => __ua.find(q), rec.back).catch(() => null);
            if (s) { await tapSel(page, s); await sleep(page, 1800); const f3 = page.url() !== u0 ? 'left' : await page.evaluate(() => __ua.fp()).catch(() => ''); if (f3 === f2) { res.fails.push({ type: 'AFTERDEAD', where: tag, how: `「${b.label}」のあと、ヘッダーの戻る／ホームが効かない（${f2.split('|')[3].slice(0, 60)}）` }); await page.screenshot({ path: path.join(OUT, `${game}-${endName}-${act.replace(':', '')}-afterdead.png`) }).catch(() => {}); } }
          }
        }
        if (V) console.log('  ok', tag);
      } catch (e) { res.errors.push(`${tag}: ${e.message.slice(0, 160)}`); await page.screenshot({ path: path.join(OUT, `${game}-${endName}-${act.replace(':', '')}-err.png`) }).catch(() => {}); }
      await ctx.close();
    }
  }
}


// ---------------------------------------------------------------- 2. rules course / tutorial
// rules: the button that opens it (default: #btnRules, #btnHelp, then a button whose text is ルール / 遊び方)
const NEXT_RE = /^(次へ|つぎへ|次|next|▶|›|>|進む|すすむ)$|次へ|つぎへ/i;
async function auditTour(browser, game, rec, res) {
  const ctx = await newCtx(browser); await routeFor(ctx, game, rec);
  const page = await ctx.newPage(); page.on('dialog', d => d.dismiss().catch(() => {})); page.on('pageerror', e => { if (res.errors.length < 6) res.errors.push(e.message.slice(0, 140)); });
  const tag = `${game}/tour`;
  try {
    await page.goto(fixUrl(BASE + game + '/'), { timeout: 180000, waitUntil: 'load' }); await sleep(page, 2500); await dismiss(page);
    for (const s of (rec.tourStart || [])) { if (s.tap) { await tapSel(page, s.tap); await sleep(page, 900); } else await run(page, [s], rec); }
    const opener = await page.evaluate(q => { if (q) return __ua.find(q); const l = [...document.querySelectorAll('#btnRules, #btnHelp, #btnRule, [data-act=rules], button, a[role=button]')].filter(__ua.vis); const b = l.find(e => /^(btnRules|btnHelp|btnRule)$/.test(e.id)) || l.find(e => /^(ルール|遊び方|あそびかた|ルールコース)$/.test((e.textContent || e.getAttribute('aria-label') || '').trim())); return b ? __ua.mark(b) : null; }, rec.rules || null);
    if (!opener) { res.info.push('ルールコースの入口が見つからない'); await ctx.close(); return; }
    await tapSel(page, opener); await sleep(page, 1600);
    const lay0 = await page.evaluate(() => { const t = __ua.top(); return t ? __ua.mark(t) : null; });
    if (!lay0) { res.fails.push({ type: 'TOURNONE', where: tag, how: 'ルールボタンを押しても何も開かない' }); await ctx.close(); return; }
    let steps = 0, solved = 0, tasks = 0, lastSig = '';
    const small = new Set();
    for (let k = 0; k < 40; k++) {
      // one page: what can be pressed, where the board and the task are
      const m = await page.evaluate(() => {
        const t = __ua.top(); if (!t) return null;
        const bs = __ua.btns(t);
        const rt = t.querySelector('.rt') || t;
        const bd = rt.querySelector('.rt-board, .board, canvas, svg'); const br = bd && __ua.vis(bd) ? bd.getBoundingClientRect() : null;
        const tk = rt.querySelector('.rt-task'); const tr = tk && __ua.vis(tk) ? tk.getBoundingClientRect() : null;
        // the board's own targets: repeated same-size shapes (cells / points) that can be tapped
        let pitch = 0;
        if (bd && br && br.width > 60) {
          const sz = {}; bd.querySelectorAll('rect, circle, .cell, .pt, .sq, [data-i], [data-r], [data-x], button').forEach(e => { const r = e.getBoundingClientRect(); if (r.width < 6 || r.width > br.width * .6) return; const k = Math.round(r.width) + 'x' + Math.round(r.height); sz[k] = (sz[k] || 0) + 1; });
          const best = Object.entries(sz).sort((a, b) => b[1] - a[1])[0]; if (best && best[1] >= 6) pitch = Math.min(...best[0].split('x').map(Number));
        }
        const sig = (rt.querySelector('.rt-title, h2, h3') || rt).textContent.trim().slice(0, 40) + '|' + (rt.querySelector('.rt-dots .on, .rt-steps .on, [aria-current]') || { textContent: '' }).textContent;
        const ok = !!rt.querySelector('.rt-ok, .rt-msg.ok, .ok-msg') || /✓/.test((rt.querySelector('.rt-msg') || { textContent: '' }).textContent);
        return { sig, bs, board: br && { x: br.left, y: br.top, w: br.width, h: br.height, b: br.bottom }, task: tr && { y: tr.top, b: tr.bottom }, pitch, ok, scroll: t.scrollHeight > t.clientHeight + 4 || rt.scrollHeight > rt.clientHeight + 4, H: innerHeight, W: innerWidth, drag: /ドラッグ|なぞ|スワイプ|引っぱ/.test(rt.textContent) };
      });
      if (!m) break;
      if (m.sig === lastSig) { res.fails.push({ type: 'TOURSTUCK', where: `${tag}#${steps}`, how: `「次へ」を押してもページが進まない（${m.sig.split('|')[0]}）` }); break; }
      lastSig = m.sig; steps++;
      const where = `${tag}#${steps}「${m.sig.split('|')[0].slice(0, 16)}」`;
      for (const b of m.bs) {
        if (b.off) res.fails.push({ type: 'OFFSCREEN', where, how: `「${b.label}」が画面の外（y=${b.y | 0}）` });
        else if (b.cov) res.fails.push({ type: 'COVERED', where, how: `「${b.label}」が ${b.cov} の下` });
        else if (Math.min(b.hw, b.hh) < 44 && !small.has(b.label)) { small.add(b.label); (Math.min(b.hw, b.hh) < 32 ? res.fails : res.warn).push(Math.min(b.hw, b.hh) < 32 ? { type: 'SMALL', where, how: `「${b.label}」が小さい ${b.hw | 0}×${b.hh | 0}px` } : `${where}: 「${b.label}」がやや小さい ${b.hw | 0}×${b.hh | 0}px`); }
      }
      if (m.board) {
        if (m.board.b > m.H + 2 || m.board.y < -2) res.fails.push({ type: 'OFFSCREEN', where, how: `盤が画面に収まらない（上 ${m.board.y | 0} 下 ${m.board.b | 0} / 画面 ${m.H}）` });
        if (m.task && (m.task.b > m.H + 2 || m.task.y < -2)) res.fails.push({ type: 'OFFSCREEN', where, how: '課題（👉）の文が画面の外' });
        if (m.pitch && m.pitch < 30) res.fails.push({ type: 'SMALLCELL', where, how: `盤のマス・点が小さい ${m.pitch}px（指で押しにくい）` });
        else if (m.pitch && m.pitch < 40) res.warn.push(`${where}: 盤のマス・点がやや小さい ${m.pitch}px`);
        if (m.drag) res.info.push(`${where}: なぞる・ドラッグの操作あり`);
        // the task, tried by real taps on what the board marks (a lit target), at most a few taps
        tasks++;
        for (let j = 0; j < 4 && !m.ok; j++) {
          const tg = await page.evaluate(() => { const t = __ua.top(); const bd = t && t.querySelector('.rt-board, .board, canvas, svg'); if (!bd) return null; const l = [...bd.querySelectorAll('[class*=hint], [class*=tgt], [class*=target], [class*=glow], [class*=cand], [class*=legal], [class*=dest], [class*=pulse], [class*=blink]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 3 && r.height > 3; }); const e = l[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; });
          if (!tg) break;
          await tapAt(page, tg.x, tg.y); await sleep(page, 900);
          if (await page.evaluate(() => { const t = __ua.top(); return !!t && (!!t.querySelector('.rt-ok, .rt-msg.ok') || /✓/.test((t.querySelector('.rt-msg') || { textContent: '' }).textContent)); })) { solved++; break; }
        }
      }
      // next: the real tap
      const nx = m.bs.find(b => NEXT_RE.test(b.label)) || m.bs.find(b => /next/i.test(b.id));
      if (!nx) break;
      if (nx.off || nx.cov) break;
      const cur = await page.evaluate(() => { const t = __ua.top(); return t ? __ua.btns(t) : []; });
      const me = cur.find(b => b.label === nx.label); if (!me || me.off) break;
      await tapAt(page, me.x, me.y); await sleep(page, 1300);
    }
    res.info.push(`ルールコース ${steps} ページ（盤のある課題 ${tasks}、光る所のタップで解けた ${solved}）`);
    // the last page: the browser's back closes it, the game's page stays
    const u0 = page.url();
    await page.goBack({ timeout: 8000 }).catch(() => {}); await sleep(page, 1400);
    const inGame = (() => { try { return new URL(page.url()).pathname.split('/')[1] === game; } catch (e) { return false; } })();
    if (!inGame) res.fails.push({ type: 'HISTLEAVE', where: tag, how: 'ルールコースを開いたままブラウザの戻る → ゲームの外へ' });
    else if (await page.evaluate(s => { const e = document.querySelector(s); return !!e && __ua.vis(e) && __ua.layers().includes(e); }, lay0)) res.fails.push({ type: 'HISTDEAD', where: tag, how: 'ルールコースがブラウザの戻る（端スワイプ）で閉じない' });
    await page.screenshot({ path: path.join(OUT, `${game}-tour-end.png`) }).catch(() => {});
  } catch (e) { res.errors.push(`${tag}: ${e.message.slice(0, 160)}`); }
  await ctx.close();
}

// ---------------------------------------------------------------- 3. alignment (揃い) — claude/quality-bar.md 4.
// The play screen (after the first end's start steps), phone 390×844: the wide blocks (top cards, board, bottom button strip) share
// one left and one right edge (±2 px), and cards in one row share top and height (±2 px). Measured, listed; each miss is ALIGN.
async function auditAlign(browser, game, rec, res) {
  const ctx = await newCtx(browser); await routeFor(ctx, game, rec);
  const page = await ctx.newPage(); page.on('dialog', d => d.dismiss().catch(() => {}));
  const tag = `${game}/align`;
  try {
    await page.goto(fixUrl(BASE + game + '/'), { timeout: 180000, waitUntil: 'load' }); await sleep(page, 2500); await dismiss(page);
    // the common top bar (series / logo / home): on every screen on PC・タブレット (2026-12-05 ユーザー「上のメニューバーは常に出ているように」)
    const hdr = () => page.evaluate(() => { const l = [...document.querySelectorAll('header.top, .hb, .atlas-top, header.hdr, .brand')].filter(e => { const r = e.getBoundingClientRect(); if (r.width < Math.min(innerWidth * .3, 340) || r.height < 20 || r.top > 70 || r.bottom < 20) return false; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const st = getComputedStyle(n); if (st.display === 'none' || st.visibility === 'hidden') return false; } return !!e.querySelector('a[href], .series, .logo, h1'); }); return l.length ? (l[0].className || l[0].tagName).toString().split(' ')[0] : ''; }).catch(() => '');
    const h0 = await hdr();
    const end = Object.values(rec.ends || {})[0]; if (end) { await run(page, end.start || [], rec); await sleep(page, 1500); await dismiss(page); }
    const h1 = await hdr();
    res.info.push(`共通ヘッダー: ホーム ${h0 || 'なし'} / 遊ぶ画面 ${h1 || 'なし'}`);
    if (opt.vp && (!h0 || !h1)) res.fails.push({ type: 'NOHEADER', where: tag, how: `共通ヘッダーが出ていない画面：${[!h0 && 'ホーム', !h1 && '遊ぶ画面'].filter(Boolean).join('・')}` });
    if (opt.eval) { await run(page, [String(opt.eval)], rec); await sleep(page, 1200); }   // (--eval=…: e.g. a theme, document.body.dataset.skin='night')
    // --skins=EXPR (a list of ids, in the page) and --skin=EXPR with $ID (wears one): every look measured in the same page
    const variants = opt.skins ? await page.evaluate(x => { try { return (0, eval)(x); } catch (e) { return []; } }, String(opt.skins)).catch(() => []) : [null];
    for (const vid of variants) {
    if (vid != null) { await page.evaluate(x => { try { (0, eval)(x); } catch (e) {} }, String(opt.skin).replace(/\$ID/g, JSON.stringify(vid))).catch(() => {}); await sleep(page, 500); }
    const nf0 = res.fails.length;
    const m = await page.evaluate((MINW) => {
      const W = innerWidth, H = innerHeight;
      const card = e => { const s = getComputedStyle(e); const bg = s.backgroundColor, a = /rgba?\(([^)]+)\)/.exec(bg); const alpha = a ? (a[1].split(',')[3] === undefined ? 1 : +a[1].split(',')[3]) : 0; return alpha > .04 || s.backgroundImage !== 'none' || parseFloat(s.borderTopWidth) > 0 || s.boxShadow !== 'none' || e.tagName === 'CANVAS'; };
      const shown = e => { const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < .05) return false; } return true; };
      const nm = e => (e.id ? '#' + e.id : e.tagName.toLowerCase()) + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '');
      // wide blocks: the outermost card-like elements ≥ 60 % of the width, not a full-window layer, not the page's own background
      const blocks = [];
      // a frame drawn as a box-shadow ring (0 0 0 Npx, not inset) is the block's visible edge
      const ring = s => { let m = 0; if (!s.boxShadow || s.boxShadow === 'none') return 0; for (const part of s.boxShadow.split(/,(?![^()]*\))/)) { if (/inset/.test(part)) continue; const n = (part.replace(/rgba?\([^)]*\)/g, '').match(/-?[\d.]+px/g) || []).map(parseFloat); if (n.length >= 4 && n[0] === 0 && n[1] === 0 && n[2] === 0) m = Math.max(m, n[3]); } return m; };
      const walk = (n, d) => { for (const e of n.children) { if (/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(e.tagName)) continue; if (getComputedStyle(e).display === 'contents') { if (d < 10) walk(e, d + 1); continue; } if (!shown(e)) continue; const r = e.getBoundingClientRect(), s = getComputedStyle(e);
        const full = (r.width >= W - 1 && r.height >= H * .9) || s.pointerEvents === 'none' || /toast|tip|fx/i.test(typeof e.className === 'string' ? e.className + ' ' + e.id : e.id) || !!e.closest('#mtabs, .mtabs, .hb-info');   // (passing toasts, effect layers: not part of the layout)
        if (!full && (s.position !== 'fixed' || r.height < H * .4) && r.width >= W * MINW && r.width < W - 1 && r.height >= 24 && card(e)) { const sp = ring(s); const side = [e, e.parentElement, e.parentElement && e.parentElement.parentElement].filter(Boolean).some(x => [...(x.parentElement ? x.parentElement.children : [])].some(o => { if (o === x || !shown(o)) return false; const q = o.getBoundingClientRect(); return q.width >= 20 && q.bottom > r.top + 4 && q.top < r.bottom - 4 && (q.right <= r.left + 2 || q.left >= r.right - 2); }));   // (beside another item in its row — a back button and a title — a row, not a band)
          if (!side) blocks.push({ e, n: nm(e), l: Math.round(r.left - sp), r: Math.round(r.right + sp), t: Math.round(r.top), h: Math.round(r.height) }); }
        if (d < 10) walk(e, d + 1); } };
      walk(document.body, 0);
      let own = blocks;
      own = own.filter(b => !own.some(o => o !== b && o.e.contains(b.e))).map(b => { delete b.e; return b; });   // (a block inside another — the board in its frame — is that one's content)
      blocks.length = 0; own.forEach(b => blocks.push(b));
      // rows: two or more card-like siblings side by side
      const rows = [];
      document.querySelectorAll('body *').forEach(p => { if (!shown(p)) return; const ks0 = [...p.children].filter(c => shown(c) && card(c) && getComputedStyle(c).position !== 'absolute' && getComputedStyle(c).position !== 'fixed');
        // the same kind of card only (same tag and first class): an icon button beside a title is not a row of cards
        const kind = c => c.tagName + '.' + (typeof c.className === 'string' ? c.className.trim().split(/\s+/)[0] : ''); const kc = {}; ks0.forEach(c => kc[kind(c)] = (kc[kind(c)] || 0) + 1); const ks = ks0.filter(c => kc[kind(c)] >= 2); if (ks.length < 2) return;
        const rs = ks.map(c => ({ c, r: c.getBoundingClientRect() })).filter(x => x.r.width < W * .7 && x.r.height >= 20 && x.r.height < H * .5);
        // in one row: overlapping vertical ranges, side by side
        const grp = []; rs.forEach(x => { const g = grp.find(g => Math.abs(g[0].r.top + g[0].r.height / 2 - (x.r.top + x.r.height / 2)) < Math.min(g[0].r.height, x.r.height) / 2); if (g) g.push(x); else grp.push([x]); });
        grp.filter(g => g.length >= 2).forEach(g => { const tops = g.map(x => x.r.top), hs = g.map(x => x.r.height); const dt = Math.max(...tops) - Math.min(...tops), dh = Math.max(...hs) - Math.min(...hs);
          rows.push({ p: nm(p), n: g.length, dt: Math.round(dt * 10) / 10, dh: Math.round(dh * 10) / 10, k: g.map(x => nm(x.c)).slice(0, 4).join(' ') }); }); });
      return { blocks, rows, W };
    }, opt.vp ? .18 : .6);
    // the common edge: the most frequent left (and right) among the blocks
    var mode = (a, wide) => { const c = {}; a.forEach(v => c[v] = (c[v] || 0) + 1); const top = Math.max(...Object.values(c)); const t = Object.keys(c).filter(k => c[k] === top).map(Number); return t.length === 1 ? t[0] : wide; };   // (a tie: the widest block's edge)
    // columns (PC / tablet: left panel · board · right panel): blocks that overlap sideways by more than half the narrower one
    const cols = [];
    // blocks side by side at one height (two buttons, a card beside the buttons) are a row — the row check sees them, not the columns
    m.blocks = m.blocks.filter(b => !m.blocks.some(o => o !== b && Math.abs(o.t - b.t) < 6 && (o.r <= b.l + 2 || o.l >= b.r - 2)));
    for (const bl of m.blocks.sort((x, y) => x.t - y.t)) { const wide = bl.r - bl.l > m.W * .7; const c = cols.find(c => c.wide === wide && c.some(o => Math.min(o.r, bl.r) - Math.max(o.l, bl.l) > Math.min(o.r - o.l, bl.r - bl.l) / 2)); if (c) c.push(bl); else { const n = [bl]; n.wide = wide; cols.push(n); } }   // (page-wide bands — a dock, a header — only with each other)
    let cmp = 0;
    for (const col of cols) {
      if (col.length < 2) continue; cmp++;
      const wb = col.slice().sort((x, y) => (y.r - y.l) - (x.r - x.l))[0]; const L = mode(col.map(b => b.l), wb.l), Rr = mode(col.map(b => b.r), wb.r);
      res.info.push(`揃い: 列 ${L}–${Rr} に ${col.length} 個（${col.map(b => `${b.n} ${b.l}–${b.r}`).join(', ')}）`);
      for (const b of col) if (Math.abs(b.l - L) > 2 || Math.abs(b.r - Rr) > 2) res.fails.push({ type: Math.abs((b.l - L) + (b.r - Rr)) <= 2 && b.l - L > 2 ? 'ALIGNW' : 'ALIGN', where: tag, how: `${b.n}（y=${b.t}）の端が 左 ${b.l}（${b.l - L >= 0 ? '+' : ''}${b.l - L}）右 ${b.r}（${b.r - Rr >= 0 ? '+' : ''}${b.r - Rr}）` });
    }
    if (!cmp) res.info.push(`揃い: 比べられる列なし（${m.blocks.map(b => ` ${b.n} ${b.l}–${b.r}`).join(',')}）`);
    for (const r of m.rows) if (r.dt > 2 || r.dh > 2) res.fails.push({ type: 'ALIGNROW', where: tag, how: `${r.p} の同じ行の札 ${r.n} 個（${r.k}）で 上端の差 ${r.dt}px・高さの差 ${r.dh}px` });
    await page.screenshot({ path: path.join(OUT, `${game}-align.png`) }).catch(() => {});
    if (vid != null) { for (const f of res.fails.slice(nf0)) f.where += ` [skin=${vid}]`; }
    }
    if (opt.skins) res.info.push(`見た目 ${variants.length} 種を測定`);
  } catch (e) { res.errors.push(`${tag}: ${e.message.slice(0, 160)}`); }
  await ctx.close();
}

// ---------------------------------------------------------------- 4. the common top bar on every screen (--only=hdr, PC・タブレット)
// home, the game, its result, the rules, the settings: the bar (series / logo / home) is laid out and not hidden under an opaque
// screen (a dimmed backdrop over it is fine). 2026-12-05 ユーザー「上のメニューバー（共通ヘッダー）は常に出ているように」
async function auditHdr(browser, game, rec, res) {
  const ctx = await newCtx(browser); await routeFor(ctx, game, rec);
  const page = await ctx.newPage(); page.on('dialog', d => d.dismiss().catch(() => {}));
  const tag = `${game}/hdr`;
  const look = () => page.evaluate(() => {
    const l = [...document.querySelectorAll('header.top, .hb, .atlas-top, header.hdr, .brand')].filter(e => { const r = e.getBoundingClientRect(); if (r.width < Math.min(innerWidth * .3, 340) || r.height < 20 || r.top > 70 || r.bottom < 20) return false; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const st = getComputedStyle(n); if (st.display === 'none' || st.visibility === 'hidden') return false; } return !!e.querySelector('a[href], .series, .logo, h1'); });
    if (!l.length) return 'なし';
    // its title and its home button, each seen (directly, or under a see-through backdrop) — not under an opaque screen or a card
    const h = l[0], W = innerWidth * innerHeight;
    const keys = [h.querySelector('.series, .logo, h1, .hb-title, .lg1') || h, [...document.querySelectorAll('a.home, #homeLink, .hb-home, a.homebtn')].find(e => e.getClientRects().length && e.getBoundingClientRect().top < 80) || null].filter(Boolean);
    for (const k of keys) {
      const r = k.getBoundingClientRect(), t = document.elementFromPoint(Math.min(innerWidth - 2, r.left + Math.min(r.width / 2, 40)), r.top + r.height / 2);
      if (!t || k.contains(t) || t.contains(k)) continue;
      for (let n = t; n && n.nodeType === 1; n = n.parentElement) { const st = getComputedStyle(n), b = n.getBoundingClientRect(); const a = /rgba?\(([^)]+)\)/.exec(st.backgroundColor); const al = a ? (a[1].split(',')[3] === undefined ? 1 : +a[1].split(',')[3]) : 0;
        const layer = st.position === 'fixed' && b.width * b.height > W * .5;
        if (layer) { if (al >= .9) return '隠れる(' + (n.id || n.className || n.tagName).toString().split(' ')[0] + ')'; break; }   // (a full-window backdrop: see-through is fine)
        if (al >= .9 || st.backgroundImage !== 'none') return '隠れる(' + (n.id || n.className || n.tagName).toString().split(' ')[0] + ')'; }
    }
    return 'ok';
  }).catch(() => 'err');
  const shot = async (k, v) => { res.info.push(`共通ヘッダー ${k}: ${v}`); if (v !== 'ok') { res.fails.push({ type: 'NOHEADER', where: `${tag}/${k}`, how: `共通ヘッダーが ${v}` }); await page.screenshot({ path: path.join(OUT, `${game}-hdr-${k}.png`) }).catch(() => {}); } };
  const openBy = async (sels, re) => { const s = await page.evaluate(([q, rx]) => { const l = [...document.querySelectorAll(q + ', button, a[role=button]')].filter(__ua.vis); const r = new RegExp(rx); const b = l.find(e => e.matches(q)) || l.find(e => r.test((e.textContent || e.getAttribute('aria-label') || e.title || '').trim())); return b ? __ua.mark(b) : null; }, [sels, re]).catch(() => null); if (!s) return false; await tapSel(page, s); await sleep(page, 1300); return true; };
  const closeAll = async () => { for (let k = 0; k < 3; k++) { await page.keyboard.press('Escape').catch(() => {}); await sleep(page, 300); } await dismiss(page); };
  try {
    await page.goto(fixUrl(BASE + game + '/'), { timeout: 180000, waitUntil: 'load' }); await sleep(page, 2500); await dismiss(page);
    await shot('ホーム', await look());
    if (await openBy('#btnRules, #btnHelp, #btnRule, [data-act=rules]', '^(ルール|遊び方|あそびかた|ルールコース)$')) { await shot('ルール', await look()); await closeAll(); }
    if (await openBy('#btnSet, #btnSettings, #setBtn, .hbo-gear, #btnOpts', '^(設定|オプション)$')) { await shot('設定', await look()); await closeAll(); }
    const end = Object.values(rec.ends || {})[0];
    if (end) {
      await run(page, end.start || [], rec); await sleep(page, 1500); await dismiss(page);
      await shot('遊ぶ画面', await look());
      await run(page, end.finish || [], rec); await sleep(page, 2500);
      await shot('結果', await look());
    }
  } catch (e) { res.errors.push(`${tag}: ${e.message.slice(0, 160)}`); }
  await ctx.close();
}

// ---------------------------------------------------------------- 5. the pause veil (--only=pause, shared/pauseveil.js)
// pause by the game's own button → the veil is shown under the top bars (the bars not covered), the board blurred; Esc resumes;
// pause again → the browser's back resumes and the game stays; pause again → つづける resumes.
async function auditPause(browser, game, rec, res) {
  const ctx = await newCtx(browser); await routeFor(ctx, game, rec);
  const page = await ctx.newPage(); page.on('dialog', d => d.dismiss().catch(() => {}));
  const tag = `${game}/pause`; const PB = '#pPause, #sPause, #pClock, #gTime, #btnPause';
  const veil = () => page.evaluate(() => { const v = [...document.querySelectorAll('[data-pveil].pv-on')].find(e => e.getClientRects().length && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden'); /* (not the opacity: it fades in) */ if (!v) return null; const r = v.getBoundingClientRect(); const s = getComputedStyle(v); const bars = [...document.querySelectorAll('header.top, .pbar, .gbar, .sgbar, .hb')].filter(__ua.vis).map(b => b.getBoundingClientRect()).filter(b => b.top < 4 || b.top < r.top); const cover = bars.some(b => b.bottom > r.top + 2); return { top: Math.round(r.top), blur: s.backdropFilter || s.webkitBackdropFilter, cover }; }).catch(() => null);
  const pause = async () => { const s = await page.evaluate(q => __ua.find(q), PB).catch(() => null); if (!s) return false; await tapSel(page, s); await sleep(page, 900); return true; };
  try {
    await page.goto(fixUrl(BASE + game + '/'), { timeout: 180000, waitUntil: 'load' }); await sleep(page, 2500); await dismiss(page);
    const end = Object.values(rec.ends || {})[0]; await run(page, end.start || [], rec); await sleep(page, 1500); await dismiss(page);
    { const go = await page.evaluate(() => { const b = [...document.querySelectorAll('.scov.on button, .sbrief button')].filter(__ua.vis).find(e => /スタート|はじめる|start/i.test(e.textContent)); return b ? __ua.mark(b) : null; }).catch(() => null); if (go) { await tapSel(page, go); await sleep(page, 4500); } }   // (すぴーど数独: the brief's スタート and its count-down first)
    if (!await pause()) { res.fails.push({ type: 'PAUSE', where: tag, how: '一時停止のボタンが見つからない' }); await ctx.close(); return; }
    if (V) console.log('   bars', await page.evaluate(() => JSON.stringify([...document.querySelectorAll('header.top, .hb, .atlas-top, .pbar, .gbar, .sgbar, .lbar, .tbar, header.bar, [role=banner]')].map(b => { const r = b.getBoundingClientRect(); return (b.className || b.tagName).toString().slice(0, 12) + ' ' + Math.round(r.top) + '-' + Math.round(r.bottom) + ' w' + Math.round(r.width) + ' ' + getComputedStyle(b).display; }))).catch(() => ''));
    const v1 = await veil(); await page.screenshot({ path: path.join(OUT, `${game}-pause.png`) }).catch(() => {});
    if (!v1) res.fails.push({ type: 'PAUSE', where: tag, how: '一時停止の幕が出ない' });
    else { res.info.push(`幕 上端 ${v1.top}px・${v1.blur}`); if (v1.cover) res.fails.push({ type: 'PAUSE', where: tag, how: '幕が上のバーにかかっている' }); if (!/blur\((1[6-9]|[2-9]\d)/.test(v1.blur || '')) res.fails.push({ type: 'PAUSE', where: tag, how: `ぼかしが弱い（${v1.blur}）` }); }
    await page.keyboard.press('Escape'); await sleep(page, 700);
    if (await veil()) res.fails.push({ type: 'PAUSE', where: tag, how: 'Esc で再開しない' });
    const fp0 = await page.evaluate(() => __ua.fp());
    await pause(); await page.goBack({ timeout: 6000 }).catch(() => {}); await sleep(page, 1200);
    if (await veil()) res.fails.push({ type: 'PAUSE', where: tag, how: 'ブラウザの戻るで再開しない' });
    else if (!page.url().includes('/' + game + '/') || await page.evaluate(() => __ua.fp()) !== fp0) res.fails.push({ type: 'PAUSE', where: tag, how: 'ブラウザの戻るで遊ぶ画面から出てしまう' });
    await pause(); const g = await page.evaluate(() => { const v = document.querySelector('[data-pveil].pv-on'); const b = v && (v.querySelector('[data-pveil-go]') || v.querySelector('button')); return b ? __ua.mark(b) : null; });
    if (g) { await tapSel(page, g); await sleep(page, 900); if (await veil()) res.fails.push({ type: 'PAUSE', where: tag, how: '「つづける」で再開しない' + (V ? ' ' + await page.evaluate(s => { const b = document.querySelector(s); const r = b.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return (t ? (t.id || t.className) : '-') + ' ' + document.querySelector('[data-pveil]').hidden; }, g) : '') }); }
    // nothing left in the history: one back leaves the screen as before (no dead back)
  } catch (e) { res.errors.push(`${tag}: ${e.message.slice(0, 160)}`); }
  await ctx.close();
}

(async () => {
  const browser = await PW.chromium.launch({ args: ['--disable-gpu-vsync', '--js-flags=--max-old-space-size=512'] });
  const all = [];
  for (const g of games()) {
    const t0 = Date.now(), res = { game: g, fails: [], warn: [], info: [], errors: [] };
    const rec = R[g];
    if (!rec) { res.info.push('手順なし（未対応）'); }
    else {
      if (!['tour', 'align', 'hdr', 'pause'].includes(opt.only)) await auditResult(browser, g, rec, res).catch(e => res.errors.push('result: ' + e.message.slice(0, 160)));
      if (opt.only === 'pause') await auditPause(browser, g, rec, res).catch(e => res.errors.push('pause: ' + e.message.slice(0, 160)));
      else if (opt.only === 'hdr') await auditHdr(browser, g, rec, res).catch(e => res.errors.push('hdr: ' + e.message.slice(0, 160)));
      else if (opt.only === 'align' && opt.themes) {
        // --themes: every board / page theme the game's CSS knows (html|body [data-bd|data-theme|data-skin=…]), one after another
        for (const th of themesOf(g)) { opt.eval = `document.${th.el === 'html' ? 'documentElement' : 'body'}.dataset.${th.k} = '${th.v}'`; const r0 = res.fails.length; await auditAlign(browser, g, rec, res).catch(e => res.errors.push('align: ' + e.message.slice(0, 160))); for (const f of res.fails.slice(r0)) f.where += ` [${th.k}=${th.v}]`; res.info.push(`テーマ ${th.k}=${th.v}: 失敗 ${res.fails.length - r0}`); }
        delete opt.eval;
      } else if (opt.only === 'align') await auditAlign(browser, g, rec, res).catch(e => res.errors.push('align: ' + e.message.slice(0, 160)));
      else if (opt.only !== 'result' && rec.tour !== false) await auditTour(browser, g, rec, res).catch(e => res.errors.push('tour: ' + e.message.slice(0, 160)));
    }
    all.push(res);
    console.log(`${g}: 失敗 ${res.fails.length}  注意 ${res.warn.length}  (${((Date.now() - t0) / 1000) | 0}s)`);
    for (const f of res.fails) console.log(`   ${f.type} [${f.where}] ${f.how}`);
    if (V) { for (const w of res.warn) console.log('   warn', w); for (const i of res.info) console.log('   info', i); }
    for (const e of res.errors) console.log('   err', e);
    fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(all, null, 1));
  }
  await browser.close();
  const n = all.reduce((a, r) => a + r.fails.length + r.errors.length, 0);
  console.log(`\n合計 失敗 ${n}（${all.filter(r => r.fails.length || r.errors.length).map(r => r.game).join(' ') || 'なし'}）`);
  process.exit(n ? 1 : 0);
})();
