#!/usr/bin/env node
/* tap-audit — 全ゲームの「戻る」「下タブ」「閉じる」を iPhone 相当で機械的に押して、画面が本当に変わるかを確かめる巡回テスト。
   (2026-12-04 ユーザー「戻るボタンが効かないのが複数のゲームで多発」「下タブも効かない」)

   使い方:
     node tools/tap-audit.js                 … トップページ index.html に載っている全ゲーム＋大百科ポータル
     node tools/tap-audit.js nobiru hashi     … 指定のフォルダだけ
     オプション: --steps=40 (1ゲームの操作回数)  --seed=1  --browser=chromium|webkit  --out=/tmp/tap-audit  --landscape
   サーバーは不要（リポジトリのファイルを request routing で返す。外部への通信は止める）。

   やること（1ゲームごと、iPhone 13 相当 390×844・DPR3・タッチ）:
   - 画面上の押せるもの（button・a・role=button・role=tab）を集め、「戻る」「タブ」「閉じる」に分類する。
   - それぞれを page.touchscreen.tap（タッチ）で押し、0.7 秒後に画面の指紋（URL・body[data-screen]・見えている id 付き要素・
     選択中のタブ）が変わったかを見る。変わらなければマウスの click でもう一度押し、結果を記録する。
     押す前に、ボタンの中心で elementFromPoint を取り、上に別の要素（透明なオーバーレイなど）が被っていないかも記録する。
   - 戻る系以外のボタン（カード・▶・ステージ等）も押して奥の画面へ進み、進んだ直後にブラウザの戻る（history.back = iOS の端スワイプ）
     を試す。戻っても何も変わらない（履歴が空振りする）・ゲームの外へ飛ぶ、を記録する。
   - ときどき盤（大きい canvas）をタッチでドラッグし、ときどき画面を横向き→縦向きに回してから続ける（状態を経たあとでも効くか）。
   失敗の判定:
     FAIL  戻る／タブ／閉じる が タップでもクリックでも画面を変えない
     TAPONLY  クリックでは効くがタップでは効かない（touchstart の preventDefault 等）
     COVERED  ボタンの中心が別の要素に覆われている（押せない）
     HISTSTUCK  history.back で何も変わらない（URL も画面も同じ）
   新作は公開前にこのテストを通す（claude/game-conventions-addendum.md）。 */
'use strict';
const path = require('path'), fs = require('fs');
const { dirOf } = require('./gamedirs.js');   // (a game id → its folder, also after a move into a category folder)
const PW = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const ROOT = path.join(__dirname, '..');
const HOST = 'tap.test', BASE = `http://${HOST}/`;
const args = process.argv.slice(2), opt = {}, only = [];
for (const a of args) { const m = a.match(/^--([\w-]+)(?:=(.*))?$/); if (m) opt[m[1]] = m[2] == null ? true : m[2]; else only.push(a.replace(/\/$/, '')); }
const STEPS = +(opt.steps || 40), OUT = opt.out || '/tmp/tap-audit';
let seed = +(opt.seed || 1); const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain', '.wasm': 'application/wasm', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };

function games() {
  if (only.length) return only;
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const s = new Set(); for (const m of html.matchAll(/href:\s*'\.\/([a-z0-9-]+)\/'/g)) s.add(m[1]);
  return ['atlas', ...[...s].filter(g => g !== 'atlas' && fs.existsSync(path.join(ROOT, dirOf(g), 'index.html')))];
}

// ---- in-page helpers (strings so that they run as-is in the page)
const PAGE_HELPERS = () => {
  window.__ta = {
    vis(e) { if (e.checkVisibility) { if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false; const r = e.getBoundingClientRect(); return r.width >= 4 && r.height >= 4; } const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; } return true; },
    fp() {
      const ids = []; document.querySelectorAll('body [id]').forEach(e => { if (ids.length < 400 && !/^(ta-|__)/.test(e.id) && e.offsetParent !== null && __ta.big(e) && __ta.vis(e)) ids.push(e.id); });
      const sel = []; document.querySelectorAll('[aria-selected="true"], [role=tab].on, [role=tab].active, .tabs .on, .tabs .active, .tabs .sel, .tabbar .on, .tabbar .active, nav .on, nav .active, [aria-current="page"], [aria-current="true"]').forEach(e => sel.push((e.dataset.t || e.dataset.tab || e.id || e.textContent || '').trim().slice(0, 20)));
      const dlg = __ta.overlays();
      return [location.pathname + location.search + location.hash, document.body.dataset.screen || '', document.body.dataset.view || '', document.documentElement.dataset.screen || '', ids.join(','), sel.join(','), dlg.join(','), Math.round(scrollY / 200)].join('|');
    },
    seen(top, e) {
      for (let n = top; n && n !== document.body && !n.contains(e); n = n.parentElement) {
        const s = getComputedStyle(n), bg = s.backgroundColor, m = bg.match(/rgba?\(([^)]+)\)/);
        const a = m ? (m[1].split(',')[3] == null ? 1 : +m[1].split(',')[3]) : 0;
        if (+s.opacity < 0.05) { if (n.getAnimations && n.getAnimations().some(a => a.playState === 'running')) return true; continue; }   // (fading in: it will be seen — a slow machine can be seconds behind)
        if (a > 0.04 || (s.backgroundImage && s.backgroundImage !== 'none') || (s.backdropFilter && s.backdropFilter !== 'none') || (s.webkitBackdropFilter && s.webkitBackdropFilter !== 'none') || /^(CANVAS|IMG|SVG|VIDEO|svg)$/.test(n.tagName) || (n.childNodes.length && [...n.childNodes].some(t => t.nodeType === 3 && t.textContent.trim()))) return true;
      }
      return false;
    },
    // what lies over the page: open dialogs, and any fixed layer that covers most of the window (rules courses, results, gacha …)
    overlays() {
      const out = new Set(), W = innerWidth * innerHeight;
      const name = e => (e.id ? '#' + e.id : '') + '.' + String(e.className).split(' ')[0] + ':' + (e.innerText || '').trim().replace(/\s+/g, ' ').replace(/[0-9,|]/g, '').slice(0, 24);
      const real = e => !!(e.querySelector('button, a[href], input, canvas, [role=button], [role=dialog]') || (e.innerText || '').trim());   // (a background picture or an empty layer is not a dialog)
      document.querySelectorAll('dialog[open], [role=dialog], .modal, .mw, .ov, .overlay, .sheet').forEach(e => { if (__ta.vis(e) && __ta.big(e) && real(e) && getComputedStyle(e).pointerEvents !== 'none' && !(e.classList.contains('overlay') && !e.classList.contains('show'))) out.add(name(e)); });   // (a dialog fading out — the class already gone — is closed)
      const scan = (n, d) => { for (const e of n.children) { if (/^(SCRIPT|STYLE|LINK|svg)$/i.test(e.tagName)) continue; const s = getComputedStyle(e); if ((s.position === 'fixed' || s.position === 'absolute' && d === 0) && s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > .05 && s.pointerEvents !== 'none') { const r = e.getBoundingClientRect(); if (r.width * r.height > W * .5 && real(e)) out.add(name(e)); } else if (d < 2 && s.display !== 'none') scan(e, d + 1); } };
      scan(document.body, 0);
      return [...out].sort();
    },
    big(e) { const r = e.getBoundingClientRect(); return r.width >= 40 && r.height >= 24; },
    kind(e) {
      const lab = [e.id, e.className && e.className.baseVal == null ? e.className : '', e.getAttribute('aria-label'), e.getAttribute('title'), e.getAttribute('data-i18n-title'), e.getAttribute('data-act'), e.getAttribute('data-k'), (e.textContent || '').trim().slice(0, 12)].join(' ');
      if (e.getAttribute('role') === 'tab' || e.closest('[role=tablist], .tabs, .mtabs, #mtabs, .tabbar, .btabs, .bnav, .bottom-tabs, .navtabs, nav.tabs, .ntabs, .gtabs, .atabs')) return 'tab';
      if (/(^|[\s_-])(close|mclose)([\s_-]|$)|閉じる|×|✕|✖|dismiss/i.test(lab) || /^(mX|close|btnClose|xBtn)$/i.test(e.id)) return 'close';
      if (/盤面|to-board|toboard|手戻る|手進む|undo|redo/i.test(lab)) return 'other';
      if (/back|戻る|もどる|‹|←|〈/i.test(lab)) return 'back';
      if (/home|ホーム/i.test(lab)) return 'home';
      return 'other';
    },
    list() {
      document.querySelectorAll('[data-ta]').forEach(e => e.removeAttribute('data-ta'));
      const out = []; let i = 0;
      document.querySelectorAll('button, a[href], [role=button], [role=tab], .btn, [onclick]').forEach(e => {
        if (e.disabled || e.closest('[disabled], [inert]') || !__ta.vis(e)) return;
        const r = e.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        if (cx < 1 || cy < 1 || cx > innerWidth - 1 || cy > innerHeight - 1) return;
        if (e.tagName === 'A') { const h = e.getAttribute('href') || ''; if (e.target === '_blank' || /^(mailto|tel|javascript):/.test(h) || e.hasAttribute('download')) return; }
        if (e.closest('button, a[href], [role=button]') !== e && e.closest('button, a[href], [role=button]')) return;   // nested: take the outer one
        const top = document.elementFromPoint(cx, cy); let covered = !!top && top !== e && !e.contains(top) && !top.contains(e) && !(top.closest('label') && top.closest('label').contains(e));
        // covered by something one can see (an open dialog and its dimmed backdrop) is fine; covered by something invisible is the bug
        let blocked = false; if (covered && __ta.seen(top, e) && !top.closest('.atlas-ach, .msnf, .toast, [role=status]')) { covered = false; blocked = true; }   // (a toast must never take a tap meant for a button)
        const leaves = e.tagName === 'A' && (() => { try { const u = new URL(e.href, location.href); return u.pathname.split('/')[1] !== location.pathname.split('/')[1] || (u.pathname !== location.pathname && !u.hash); } catch (er) { return true; } })();
        e.setAttribute('data-ta', String(i));
        out.push({ i: i++, kind: __ta.kind(e), leaves, covered, blocked, cover: covered ? (top.tagName.toLowerCase() + (top.id ? '#' + top.id : '') + (typeof top.className === 'string' && top.className ? '.' + top.className.trim().split(/\s+/).slice(0, 3).join('.') : '')) : '',
          label: ((e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24)), id: e.id, cls: (typeof e.className === 'string' ? e.className : '').slice(0, 40), x: cx, y: cy, w: r.width, h: r.height });
      });
      return out;
    },
    canvas() { let best = null, a = 0; document.querySelectorAll('canvas').forEach(c => { if (!__ta.vis(c)) return; const r = c.getBoundingClientRect(); const ar = r.width * r.height; if (ar > a && r.width > 150) { a = ar; best = { x: r.left, y: r.top, w: r.width, h: r.height }; } }); return best; },
  };
};

async function touchDrag(page, x0, y0, x1, y1) {
  const c = await page.context().newCDPSession(page).catch(() => null); if (!c) return;
  const n = 8; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
  for (let k = 1; k <= n; k++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * k / n, y: y0 + (y1 - y0) * k / n }] }); await page.waitForTimeout(16); }
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach().catch(() => {});
}

async function audit(browser, game, dev) {
  const res = { game, fails: [], info: [], tested: 0, errors: [], trail: [] };
  const ctx = await browser.newContext(Object.assign({}, dev, { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 } }));
  await ctx.route('**/*', async r => {
    const u = new URL(r.request().url());
    if (u.host !== HOST) return r.abort();
    let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'not found' });
    r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' } });
  });
  await ctx.addInitScript(PAGE_HELPERS);
  await ctx.addInitScript(() => { try { localStorage.setItem('aicoding-lang', 'ja'); } catch (e) {} });
  // what a tap became (for the report): the events that reached the page, and whether someone cancelled them
  await ctx.addInitScript(() => {
    window.__taEv = []; const nm = t => t ? (t.id ? '#' + t.id : (t.tagName || '?').toLowerCase()) : '?';
    for (const t of ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'click']) {
      addEventListener(t, e => { if (__taEv.length < 30) __taEv.push(t + ':' + nm(e.target)); }, true);
      addEventListener(t, e => { if (e.defaultPrevented && __taEv.length < 30) __taEv.push(t + '(preventDefault)'); }, false);
    }
  });
  // Safari (WebKit) allows pushState + replaceState 100 times per 30 seconds, then throws SecurityError; Chromium under playwright has
  // no such limit (--disable-ipc-flooding-protection) — the limit is put back here so that a game that leans on it fails as on an iPhone
  await ctx.addInitScript(() => {
    const H = History.prototype, ts = []; window.__taHist = { n: 0, err: 0, max: 0 };
    for (const k of ['pushState', 'replaceState']) { const f = H[k]; H[k] = function () { const now = Date.now(); while (ts.length && now - ts[0] > 30000) ts.shift(); __taHist.n++; if (ts.length >= 100) { __taHist.err++; throw new DOMException('Attempt to use history.' + k + '() more than 100 times per 30 seconds', 'SecurityError'); } ts.push(now); __taHist.max = Math.max(__taHist.max, ts.length); return f.apply(this, arguments); }; }
  });
  const page = await ctx.newPage();
  page.on('dialog', d => d.dismiss().catch(() => {}));
  page.on('pageerror', e => { if (res.errors.length < 8) res.errors.push(e.message.slice(0, 160)); });
  page.on('popup', p => p.close().catch(() => {}));
  const home = BASE + game + '/';
  const inGame = () => { try { return new URL(page.url()).pathname.split('/')[1] === game; } catch (e) { return false; } };
  const fp = () => page.evaluate(() => window.__ta ? __ta.fp() : location.href).catch(() => 'ERR');
  const settle = ms => page.waitForTimeout(ms);
  const tried = new Set();   // fp + key of buttons already tried in that state
  const key = c => `${c.kind}:${c.id || c.label || c.cls}`;
  const failSeen = new Set();
  const rec = (type, c, f, extra) => { const k = type + '|' + (c ? key(c) : '') + '|' + (f || '').split('|')[1]; if (failSeen.has(k)) return; failSeen.add(k); const scr = f ? (f.split('|')[1] || f.split('|')[0]) : ''; res.fails.push(Object.assign({ type, screen: scr, url: page.url().replace(BASE, ''), btn: c ? `${c.kind} ${c.id ? '#' + c.id : ''} "${c.label}" .${c.cls}` : '' }, extra || {})); };
  try {
    await page.goto(home, { timeout: 180000, waitUntil: 'domcontentloaded' }); await page.waitForLoadState('load', { timeout: 120000 }).catch(() => {});
  } catch (e) { res.errors.push('goto: ' + e.message.slice(0, 120)); await ctx.close(); return res; }
  await settle(2500);
  let lastFwd = null;
  // an achievement toast (shared/atlas.js) over the header: the buttons under it must still take taps (checked by the COVERED test below)
  const toast = () => page.evaluate(() => { if (!window.Atlas || !window.AtlasAchievements || !Atlas.achievements) return; const f = Atlas.achievements; try { localStorage.setItem('atlas-ach-seen', '[]'); Atlas.achievements = () => [{ id: 'ta-test', done: true, key: 'x', tier: 1 }]; AtlasAchievements.check(true); } finally { Atlas.achievements = f; } }).catch(() => {});   // the fp before the last forward step that changed the screen
  for (let step = 0; step < STEPS; step++) {
    if (step === 2 || step === Math.floor(STEPS * .6)) { await toast(); await settle(1200); }
    if (!inGame()) { await page.goto(home, { timeout: 180000, waitUntil: 'domcontentloaded' }).catch(() => {}); await settle(1800); }
    const f0 = await fp();
    const cs = await page.evaluate(() => window.__ta ? __ta.list() : []).catch(() => []);
    if (cs.some(c => c.covered && c.kind !== 'other')) {
      // (a dialog fading in or out is see-through for a moment: look again a little later, and keep only what is still covered)
      await settle(900); const again = await page.evaluate(() => window.__ta ? __ta.list() : []).catch(() => []);
      for (const c of again) if (c.covered && c.kind !== 'other') {
        const n = res.fails.length; rec('COVERED', c, f0, { cover: c.cover });
        if (res.fails.length > n) await page.screenshot({ path: path.join(OUT, `${game}-covered-${n}.png`) }).catch(() => {});
      }
      cs.length = 0; cs.push(...again);
    }
    const fresh = cs.filter(c => !c.covered && !c.blocked && !tried.has(f0 + '#' + key(c)));
    // what to press: a back / tab / close first (what is audited), else a button that goes deeper (to reach more screens)
    let pick = fresh.filter(c => (c.kind === 'back' || c.kind === 'tab' || c.kind === 'close') && !c.leaves);
    let mode = 'audit';
    if (!pick.length || rnd() < 0.35) { const o = fresh.filter(c => c.kind === 'other' && !c.leaves); if (o.length) { pick = o; mode = 'fwd'; } }
    if (!pick.length) {
      // nothing new here: a home link that leaves the page (checked once), else the browser's back, else reload
      const hl = cs.find(c => !c.covered && !c.blocked && (c.kind === 'home' || c.kind === 'back') && c.leaves && !tried.has('LEAVE#' + key(c)));
      if (hl) { tried.add('LEAVE#' + key(hl)); res.tested++; const u0 = page.url(); await page.touchscreen.tap(hl.x, hl.y).catch(() => {}); await settle(1500); if (page.url() === u0 && (await fp()) === f0) rec('FAIL', hl, f0, { how: 'ゲームの外へのリンクがタップで動かない' }); continue; }
      if (rnd() < 0.5) { await page.goBack({ timeout: 8000 }).catch(() => {}); await settle(900); } else { await page.goto(home, { timeout: 180000, waitUntil: 'domcontentloaded' }).catch(() => {}); await settle(1800); }
      continue;
    }
    const c = pick[Math.floor(rnd() * pick.length)];
    tried.add(f0 + '#' + key(c));
    if (mode === 'audit') res.tested++;
    res.trail.push(key(c));
    await page.evaluate(() => { window.__taEv = []; }).catch(() => {});
    await page.touchscreen.tap(c.x, c.y).catch(() => {});
    if (mode === 'fwd' && rnd() < 0.25) {   // a quick second tap somewhere else of the new screen (people tap fast)
      await settle(120); const c2 = await page.evaluate(() => { const l = window.__ta ? __ta.list().filter(c => !c.covered && !c.blocked && !c.leaves) : []; return l[Math.floor(Math.random() * l.length)] || null; }).catch(() => null);
      if (c2) { res.trail.push('+' + c2.kind + ':' + (c2.id || c2.label)); await page.touchscreen.tap(c2.x, c2.y).catch(() => {}); }
    }
    await settle(750);
    let f1 = await fp();
    if (!inGame()) { if (mode === 'audit' && c.kind !== 'home') res.info.push(`ゲーム外へ: ${key(c)} → ${page.url().replace(BASE, '')}`); continue; }
    if (mode === 'audit' && f1 === f0) {
      // the tap did nothing: a mouse click instead
      await settle(500); f1 = await fp();
      const ev = await page.evaluate(() => (window.__taEv || []).join(' ')).catch(() => '');
      if (f1 === f0) {
        const ok = await page.evaluate(i => { const e = document.querySelector(`[data-ta="${i}"]`); if (!e) return false; e.click(); return true; }, c.i).catch(() => false);
        await settle(750); const f2 = await fp();
        const selectedTab = c.kind === 'tab' && await page.evaluate(i => { const e = document.querySelector(`[data-ta="${i}"]`); return !!e && (e.getAttribute('aria-selected') === 'true' || /\b(on|active|sel|cur)\b/.test(e.className)); }, c.i).catch(() => false);
        if (f2 === f0 || true) await page.screenshot({ path: path.join(OUT, `${game}-fail-${res.fails.length}.png`) }).catch(() => {});
        if (f2 !== f0) rec('TAPONLY', c, f0, { how: 'クリックでは効くがタップでは効かない', ev, prev: res.trail.slice(-4).join(' > ') });
        else if (!selectedTab && ok) rec('FAIL', c, f0, { how: 'タップでもクリックでも画面が変わらない', ev, prev: res.trail.slice(-4).join(' > ') });
      }
    }
    if (mode === 'fwd' && f1 !== f0) lastFwd = f0;
    // after a forward step that changed the screen: the browser's back (iOS edge swipe) must do something, inside the game
    if (mode === 'fwd' && f1 !== f0 && rnd() < 0.8) {
      const ov0 = f0.split('|')[6] || '', ov1 = f1.split('|')[6] || '';
      const u0 = page.url();
      await page.goBack({ timeout: 8000 }).catch(() => {}); await settle(900);
      const f2 = await fp();
      const nm = x => x.split(':')[0], o0 = ov0.split(',').map(nm), o2 = () => f2.split('|')[6].split(',').map(nm);
      const added = [...new Set(ov1.split(',').map(nm).filter(x => x && !o0.includes(x)))];
      if (!inGame()) { if (added.length) rec('HISTLEAVE', c, f1, { how: `重なり（${added.join(' ')}）を開いた状態でブラウザの戻る → 閉じずにゲームの外へ出た` }); else res.info.push(`ブラウザの戻るでゲーム外へ（${f1.split('|')[1] || f1.split('|')[0]} から）`); }
      else if (added.length && f2 !== f1 && added.some(x => o2().includes(x))) rec('HISTOVERLAY', c, f1, { how: `ブラウザの戻る（端スワイプ）で重なり（${added.join(' ')}）が閉じず、裏の画面だけが変わった` });
      else if (f2 === f1 && page.url() === u0) {
        // one more (some games keep a spare entry): still nothing → stuck
        await page.goBack({ timeout: 8000 }).catch(() => {}); await settle(900);
        if (inGame() && (await fp()) === f1) rec('HISTSTUCK', null, f1, { how: 'ブラウザの戻る（端スワイプ）を2回しても画面が変わらない', after: key(c) });
      }
    }
    // states in between: drag on the board, turn the phone
    if (rnd() < 0.15) { const cv = await page.evaluate(() => window.__ta && __ta.canvas()).catch(() => null); if (cv) { res.trail.push('DRAG'); await touchDrag(page, cv.x + cv.w * .3, cv.y + cv.h * .4, cv.x + cv.w * .7, cv.y + cv.h * .55); await settle(400); } }
    if (rnd() < 0.06) { res.trail.push('ROTATE'); await page.setViewportSize({ width: 844, height: 390 }).catch(() => {}); await settle(700); await page.setViewportSize({ width: 390, height: 844 }).catch(() => {}); await settle(700); }
  }
  const hs = await page.evaluate(() => window.__taHist).catch(() => null);
  if (hs && hs.err) rec('HISTLIMIT', null, await fp(), { how: `history.pushState/replaceState が30秒に100回を超えた（Safari では例外になり履歴が壊れる）: ${hs.n}回` });
  if (hs) res.info.push(`history API 呼び出し ${hs.n} 回（30秒の最大 ${hs.max}）`);
  await page.screenshot({ path: path.join(OUT, game + '.png') }).catch(() => {});
  await ctx.close();
  return res;
}

(async () => {
  const bt = opt.browser === 'webkit' ? PW.webkit : PW.chromium;
  const browser = await bt.launch({ args: opt.browser === 'webkit' ? [] : ['--disable-gpu-vsync', '--js-flags=--max-old-space-size=512'] });
  const dev = Object.assign({}, PW.devices['iPhone 13']); delete dev.defaultBrowserType;
  const list = games(); const all = [];
  for (const g of list) {
    const t0 = Date.now(); let r;
    try { r = await audit(browser, g, dev); } catch (e) { r = { game: g, fails: [], info: [], tested: 0, errors: ['audit: ' + e.message.slice(0, 160)] }; }
    all.push(r);
    console.log(`${g}: 押した ${r.tested}  失敗 ${r.fails.length}  (${((Date.now() - t0) / 1000) | 0}s)`);
    for (const f of r.fails) { console.log(`   ${f.type} [${f.screen}] ${f.btn}${f.cover ? ' 覆い:' + f.cover : ''}${f.how ? ' — ' + f.how : ''}${f.after ? ' (' + f.after + ' の後)' : ''}`); if (f.ev != null) console.log(`        events: ${f.ev}\n        直前: ${f.prev}`); }
    for (const e of r.errors.slice(0, 3)) console.log('   err', e);
    fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(all, null, 1));
  }
  await browser.close();
  const n = all.reduce((a, r) => a + r.fails.length, 0);
  console.log(`\n合計 失敗 ${n}（${all.filter(r => r.fails.length).map(r => r.game).join(' ') || 'なし'}）`);
  process.exit(n ? 1 : 0);
})();
