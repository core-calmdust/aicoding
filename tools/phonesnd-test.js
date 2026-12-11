#!/usr/bin/env node
/* shared/phonesnd.js — does the sound start on an iPhone? (2026-12-06 ユーザー「音はしばらく触ってたりすると出たりします」)
   Headless Chrome cannot apply Safari's audio rules, so an init script puts a model of WebKit's rules (read from
   WebKit's AudioContext.cpp / Document.cpp) in front of the page's AudioContext:
   - a context starts locked, unless it is made inside a user activation;
   - an activation is: the touchend of a TAP (a dragged touch is not one), click, keydown, a mouse press; a finger's
     touchstart / pointerdown is not. MODE=token: only during that event (older iOS). MODE=transient: also for 5 s after
     (recent WebKit, window.hasTransientActivation);
   - resume() of a locked context outside an activation is not rejected: it waits; starting a source node inside an
     activation also unlocks (AudioContext::startRendering); once unlocked, a context stays unlocked;
   - STUCK=1: after the page was hidden, a context that comes back 'running' has a clock that stands still and is silent
     (WebKit bugs 263627 / 276687) until it goes through suspend → resume.
   Every sound started (a source node's start(), not the 1-sample unlock buffers) is counted as heard or lost.
   The page is hidden / shown through a fake document.hidden (+ blur / focus, as on an iPhone switching apps).
   Scenarios (iPhone 13, touch):
     nobiru  — にょろろんアナゴン: drag before any tap, tap, drag, hide → show → drag (its context is rebuilt), tap, drag
     mathcross — さんすうクロス (a tap game): tap, hide → show → tap … with STUCK
     games   — the 5 ひとふでライン-type sound.js: tap, hide → show → drag, each game's own sound
     comet-plus pause — a context the game suspends on purpose must stay suspended through clicks
   node tools/phonesnd-test.js            (the working tree's phonesnd.js)
   OLD=1 node tools/phonesnd-test.js      (origin/main's phonesnd.js, or OLD=<commit>, for comparison; OLDGAME=1: origin/main's sound.js of each game)
   ONLY=nobiru MODE=token node tools/phonesnd-test.js */
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
const { fixUrl } = require('./gamedirs.js');   // (games moved into category folders: open them where they are now)
const { chromium, devices } = require(path.join(cp.execSync('npm root -g').toString().trim(), 'playwright'));
const ROOT = path.join(__dirname, '..'), BASE = 'http://snd.test/';
const OLD = process.env.OLD ? cp.execSync('git show ' + (process.env.OLD === '1' ? 'origin/main' : process.env.OLD) + ':shared/phonesnd.js', { cwd: ROOT }).toString() : null;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
async function route(ctx) {
  await ctx.route('**/*', async r => {
    const u = new URL(r.request().url());
    if (u.host !== 'snd.test') return r.abort();
    let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
    if (process.env.OLDGAME && /^\/[a-z]+\/sound\.js$/.test(p)) return r.fulfill({ status: 200, body: cp.execSync('git show origin/main:' + p.slice(1), { cwd: ROOT }), headers: { 'content-type': 'text/javascript' } });
    if (OLD && p === '/shared/phonesnd.js') return r.fulfill({ status: 200, body: OLD, headers: { 'content-type': 'text/javascript' } });
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'not found' });
    r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' } });
  });
}
// the model of WebKit's rules (runs before every page script)
function webkitModel(o) {
  const R = window.AudioContext; if (!R) return;
  const now = () => Date.now();
  let inEvent = false, until = 0, hidden = false;
  const act = () => inEvent || (o.mode === 'transient' && now() < until);
  const W = window.__WK = { ctxs: [], heard: 0, lost: 0, events: [], acts: 0 };
  const note = (s) => { W.events.push(Math.round(performance.now()) + ' ' + s); if (W.events.length > 200) W.events.shift(); };
  const mark = why => { inEvent = true; until = now() + 5000; W.acts++; setTimeout(() => { inEvent = false; }, 0); };
  const T = new Map();
  addEventListener('touchstart', e => { for (const t of e.changedTouches) T.set(t.identifier, { x: t.clientX, y: t.clientY, m: false }); }, true);
  addEventListener('touchmove', e => { for (const t of e.changedTouches) { const q = T.get(t.identifier); if (q && Math.hypot(t.clientX - q.x, t.clientY - q.y) > 10) q.m = true; } }, true);
  addEventListener('touchend', e => { let tap = false; for (const t of e.changedTouches) { const q = T.get(t.identifier); T.delete(t.identifier); if (q && !q.m) tap = true; } if (tap) mark('tap'); }, true);
  addEventListener('click', () => mark('click'), true);
  addEventListener('keydown', () => mark('key'), true);
  addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') mark('mouse'); }, true);
  let seq = 0;
  class F extends R {
    constructor(...a) {
      super(...a);
      this._id = ++seq; this._locked = !act(); this._st = this._locked ? 'suspended' : 'running'; this._script = false; this._stuck = false;
      this._acc = 0; this._since = this._st === 'running' ? now() : null; this._wait = []; this._pend = [];
      // (the real context underneath runs from the start: its own statechange events must not reach the page)
      this.addEventListener('statechange', e => { if (!e.__fake) e.stopImmediatePropagation(); });
      W.ctxs.push(this); note('new #' + this._id + ' ' + this._st + (this._locked ? ' (locked)' : ''));
    }
    get state() { return this._st; }
    get currentTime() { return this._acc + (this._since != null ? (now() - this._since) / 1000 : 0); }
    _set(s) {
      if (this._st === s) return;
      if (this._since != null) { this._acc += (now() - this._since) / 1000; this._since = null; }
      this._st = s; if (s === 'running' && !this._stuck) this._since = now();
      note('#' + this._id + ' → ' + s); { const ev = new Event('statechange'); ev.__fake = true; this.dispatchEvent(ev); }
      if (s === 'running') { this._wait.splice(0).forEach(f => f()); for (const t of this._pend.splice(0)) { if (now() - t <= 150) W.heard++; else W.lost++; } }
    }
    _stick(v) { if (this._since != null) { this._acc += (now() - this._since) / 1000; this._since = null; } this._stuck = v; if (!v && this._st === 'running') this._since = now(); }
    _start() { this._locked = false; setTimeout(() => { if (this._st !== 'closed') { if (this._stuck) this._stick(false); this._set('running'); } }, 15); }
    resume() {
      if (this._st === 'closed') return Promise.reject(new DOMException('closed', 'InvalidStateError'));
      this._script = false;
      if (this._locked && !act()) { note('#' + this._id + ' resume waits (no activation)'); return new Promise(res => this._wait.push(res)); }
      return new Promise(res => { this._start(); setTimeout(res, 16); });
    }
    suspend() {
      if (this._st === 'closed') return Promise.reject(new DOMException('closed', 'InvalidStateError'));
      this._script = true;
      return new Promise(res => setTimeout(() => { if (this._st !== 'closed' && this._script) { if (this._stuck) this._stick(false); this._set('suspended'); } res(); }, 15));
    }
    close() { this._set('closed'); return super.close().catch(() => {}); }
  }
  window.AudioContext = F; window.webkitAudioContext = F;
  // (v4: counted where the start really reaches the audio engine — on the prototype, under shared/phonesnd.js's guard, which holds
  //  a sound asked for while its context does not run and drops it if it would come out late. A sound that comes out more than
  //  150 ms after it was asked for counts as lost: late is as bad as silent.)
  for (const K of ['AudioScheduledSourceNode', 'AudioBufferSourceNode', 'OscillatorNode', 'ConstantSourceNode']) {
    const pr = window[K] && window[K].prototype; if (!pr || !Object.prototype.hasOwnProperty.call(pr, 'start')) continue;
    const s0 = pr.start;
    pr.start = function (...a) {
      const c = this.context, blip = this.buffer && this.buffer.length <= 1;
      if (c instanceof F) {
        if (c._locked && act() && !c._script) { note('#' + c._id + ' unlocked by start()'); c._start(); }
        if (!blip) { const ok = c._st === 'running' && !c._stuck && !c._locked; if (ok) W.heard++; else if (c._st === 'suspended' && !c._stuck) c._pend.push(now()); else W.lost++; }
      }
      return s0.apply(this, a);
    };
  }
  Object.defineProperty(Document.prototype, 'hidden', { configurable: true, get: () => hidden });
  Object.defineProperty(Document.prototype, 'visibilityState', { configurable: true, get: () => (hidden ? 'hidden' : 'visible') });
  Document.prototype.hasFocus = function () { return !hidden; };
  W.hide = h => {
    hidden = h;
    if (h) { window.dispatchEvent(new Event('blur')); document.dispatchEvent(new Event('visibilitychange')); }
    else {
      if (o.stuck) for (const c of W.ctxs) if (c._st === 'running') { c._stick(true); note('#' + c._id + ' stuck (running, silent)'); }
      document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus'));
    }
  };
}
let bad = 0; const chk = (c, m) => { console.log((c ? 'OK  ' : 'NG! ') + m); if (!c) bad++; };
async function page(b, url, opts) {
  const ctx = await b.newContext(Object.assign({}, devices['iPhone 13']));
  await route(ctx);
  const pg = await ctx.newPage(); pg.on('pageerror', e => console.log('  JS', e.message));
  await pg.addInitScript(webkitModel, opts);
  if (opts.storage) await pg.addInitScript(s => { for (const k in s) localStorage.setItem(k, typeof s[k] === 'string' ? s[k] : JSON.stringify(s[k])); }, opts.storage);
  await pg.goto(fixUrl(BASE + url), { timeout: 180000 });
  const cdp = await ctx.newCDPSession(pg);
  return { ctx, pg, cdp };
}
const count = pg => pg.evaluate(() => { const t = Date.now(); for (const c of __WK.ctxs) c._pend = c._pend.filter(x => { if (t - x > 150) { __WK.lost++; return false; } return true; }); return { heard: __WK.heard, lost: __WK.lost }; });
async function drag(cdp, pts) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0][0], y: pts[0][1], id: 1 }] });
  for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; for (let k = 1; k <= 4; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a[0] + (b[0] - a[0]) * k / 4, y: a[1] + (b[1] - a[1]) * k / 4, id: 1 }] }); await new Promise(r => setTimeout(r, 25)); } }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
async function phase(pg, name, fn, want) {
  const a = await count(pg); await fn(); await pg.waitForTimeout(500); const z = await count(pg);
  const h = z.heard - a.heard, l = z.lost - a.lost;
  const ok = want === 'heard' ? h > 0 && l === 0 : want === 'silent' ? true : true;
  console.log(`   ${name}: heard ${h}, lost ${l}` + (want === 'silent' ? ' (no tap yet: iPhone cannot sound here)' : ''));
  return { h, l, ok };
}
async function nobiru(b, mode) {
  const d = (x => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'))(new Date());
  const { ctx, pg, cdp } = await page(b, 'puzzle/nobiru/?mock=1&stage=3-5', { mode, stuck: false, storage: { 'aicoding-nobiru': { name: 'x', gift: 1, migSeen: 1, auto: 0, snd: true, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: d, n: 1 } } } });
  await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 }); await pg.waitForTimeout(1200);
  const geo = await pg.evaluate(() => { const B = NobiApp.board, m = B.metrics, r = document.getElementById('pBoardWrap').getBoundingClientRect(), dp = (m.dpr || window.devicePixelRatio || 1); return { x: r.left, y: r.top, x0: m.x0, y0: m.y0, cs: m.cs, sol: B.puzzle.sol, w: B.puzzle.w, dpr: dp }; });
  // (metrics are CSS px)
  const at = c => { const k = 1; return [geo.x + (geo.x0 + (c % geo.w + .5) * geo.cs) / k, geo.y + (geo.y0 + (Math.floor(c / geo.w) + .5) * geo.cs) / k]; };
  const len = () => pg.evaluate(() => NobiApp.board.state.path.length);
  const dragN = async n => { const L = await len(); await drag(cdp, geo.sol.slice(L - 1, L + n).map(at)); };
  const tapN = async () => { const L = await len(); const [x, y] = at(geo.sol[L]); await pg.touchscreen.tap(x, y); };
  const r = {};
  r.drag0 = await phase(pg, 'drag before any tap', () => dragN(3), 'silent');
  r.tap1 = await phase(pg, 'first tap', () => tapN(), 'heard');
  r.drag1 = await phase(pg, 'drag after the tap', () => dragN(3), 'heard');
  await pg.waitForTimeout(mode === 'transient' ? 5600 : 300);
  await pg.evaluate(() => __WK.hide(true)); await pg.waitForTimeout(400); await pg.evaluate(() => __WK.hide(false)); await pg.waitForTimeout(400);
  r.dragBack = await phase(pg, 'hidden → shown, then a drag (its context is rebuilt)', () => dragN(3), 'heard');
  r.drag2 = await phase(pg, 'a second drag', () => dragN(2), 'heard');
  r.tap2 = await phase(pg, 'a tap', () => tapN(), 'heard');
  const st = await pg.evaluate(() => ({ list: window.PhoneSnd && PhoneSnd.audio ? PhoneSnd.audio.list() : null, log: window.PhoneSnd && PhoneSnd.audio ? PhoneSnd.audio.log.slice(-30) : null, wk: __WK.events.slice(-40), ctxs: __WK.ctxs.length }));
  if (process.env.DBG) console.log(JSON.stringify(st, null, 1));
  console.log(`   contexts made: ${st.ctxs}; phonesnd sees: ${st.list ? JSON.stringify(st.list) : '(old)'}`);
  await ctx.close();
  return r;
}
async function tapGame(b, mode) {
  // さんすうクロス: the home screen; every tap on a button sounds (its sfx) — the context is made inside a click
  const { ctx, pg } = await page(b, 'puzzle/mathcross/', { mode, stuck: true });
  await pg.waitForTimeout(2500);
  // the way the games do it: a click handler makes the context (once), resumes it if needed and plays a short tone
  await pg.evaluate(() => { addEventListener('click', () => { if (!window.__myc) window.__myc = new AudioContext(); const c = __myc; if (c.state !== 'running') c.resume();
    setTimeout(() => { const o = c.createOscillator(), g = c.createGain(); g.gain.value = 0.0001; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.05); }, 120); }); });
  const r = {};
  const tapAndRing = () => pg.touchscreen.tap(195, 30);
  r.first = await phase(pg, 'tap (context made in the tap)', tapAndRing, 'heard');
  await pg.evaluate(() => __WK.hide(true)); await pg.waitForTimeout(300); await pg.evaluate(() => __WK.hide(false)); await pg.waitForTimeout(300);
  r.back = await phase(pg, 'hidden → shown (STUCK: running but silent), first tap', tapAndRing, 'heard');
  r.again = await phase(pg, 'next tap', tapAndRing, 'heard');
  await ctx.close();
  return r;
}
async function late(b, mode) {
  // v4 (2026-12-07 ユーザー「すごい遅延が音に起きる事がある」): the context is interrupted (iOS: back from another app — suspended,
  // and only a real tap can start it again). A drag asks for a sound: it must not come out a second later, when the next tap
  // starts the context (before v4 it did — counted lost here). The tap's own sound must be heard.
  const { ctx, pg, cdp } = await page(b, 'puzzle/mathcross/', { mode, stuck: false });
  await pg.waitForTimeout(2500);
  await pg.evaluate(() => { const ring = () => { if (!window.__lc) window.__lc = new AudioContext(); const c = __lc; if (c.state !== 'running') c.resume();
      const o = c.createOscillator(), g = c.createGain(); g.gain.value = 0.0001; o.connect(g); g.connect(c.destination); o.start(c.currentTime); o.stop(c.currentTime + 0.05); };
    window.__ring = ring; addEventListener('touchend', ring); });
  const r = {};
  r.first = await phase(pg, 'tap: the context is made and sounds', () => pg.touchscreen.tap(195, 30), 'heard');
  await pg.waitForTimeout(mode === 'transient' ? 5600 : 300);
  await pg.evaluate(() => { const c = __lc; c._locked = true; c._set('suspended'); });   // interrupted
  r.drag = await phase(pg, 'interrupted: a drag asks for a sound', () => drag(cdp, [[120, 520], [200, 530], [280, 540]]), 'silent');
  await pg.waitForTimeout(900);
  r.tap = await phase(pg, 'a tap a second later', () => pg.touchscreen.tap(195, 30), 'heard');
  r.log = await pg.evaluate(() => window.PhoneSnd && PhoneSnd.audio ? PhoneSnd.audio.log.filter(e => /hold|flush/.test(e.ev)).map(e => e.ev + ' ' + e.x).join(', ') : '');
  await ctx.close();
  return r;
}
async function pause(b, mode) {
  // a context the game suspends on purpose (COMET OUTBURST+'s pause) must not be resumed by phonesnd on a click
  const { ctx, pg } = await page(b, 'puzzle/mathcross/', { mode, stuck: false });
  await pg.waitForTimeout(1500);
  await pg.touchscreen.tap(195, 40);
  await pg.evaluate(() => { window.__pc = new AudioContext(); });   // (made in a tap's wake: transient mode unlocks it; token mode: resume in the next tap)
  await pg.touchscreen.tap(195, 40); await pg.waitForTimeout(200);
  const s1 = await pg.evaluate(() => __pc.state);
  await pg.evaluate(() => __pc.suspend()); await pg.waitForTimeout(100);
  for (let i = 0; i < 3; i++) { await pg.touchscreen.tap(195, 40); await pg.waitForTimeout(100); }
  const s2 = await pg.evaluate(() => __pc.state);
  await pg.evaluate(() => __pc.resume()); await pg.waitForTimeout(100);
  const s3 = await pg.evaluate(() => __pc.state);
  await ctx.close();
  return { s1, s2, s3 };
}
// the ひとふでライン-type sound.js (hitofude · hashi · slither · mines · nobiru · blackhole · neonmirror): tap once, hide → show, then the first thing is a drag
// (anywhere: their window listeners see it) and a sound from the game's own sound object — it must be heard
const GAMES = [['hitofude', 'HitoSound'], ['hashi', 'HashiSound'], ['slither', 'SlitherSound'], ['mines', 'MineSound'], ['nobiru', 'NobiSound'], ['blackhole', 'BlackHoleSound'], ['neonmirror', 'NeonMirrorSound']];
async function game(b, mode, dir, obj) {
  const { ctx, pg, cdp } = await page(b, dir + '/', { mode, stuck: false });
  await pg.waitForTimeout(3000);
  const ring = () => pg.evaluate(o => { const S = window[o]; if (!S) return 'none'; (S.tap || S.start).call(S); return 'ok'; }, obj);
  const r = {};
  r.tap = await phase(pg, dir + ': a tap, then its sound', async () => { await pg.touchscreen.tap(195, 30); await pg.waitForTimeout(150); await ring(); }, 'heard');
  await pg.waitForTimeout(mode === 'transient' ? 5600 : 300);
  await pg.evaluate(() => __WK.hide(true)); await pg.waitForTimeout(400); await pg.evaluate(() => __WK.hide(false)); await pg.waitForTimeout(400);
  r.back = await phase(pg, dir + ': hidden → shown, a drag, its sound', async () => { await drag(cdp, [[120, 520], [200, 530], [280, 540]]); await ring(); await pg.waitForTimeout(100); await ring(); }, 'heard');
  r.again = await phase(pg, dir + ': another drag', async () => { await drag(cdp, [[280, 540], [120, 520]]); await ring(); }, 'heard');
  await ctx.close();
  return r;
}
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--disable-gpu'] });
  const only = process.env.ONLY;
  const modes = process.env.MODE ? [process.env.MODE] : ['token', 'transient'];
  console.log(OLD ? '== origin/main phonesnd.js (before) ==' : '== working tree phonesnd.js ==');
  try {
    for (const mode of modes) {
      if (!only || only === 'nobiru') {
        console.log(`-- nobiru, WebKit model: ${mode}`);
        const r = await nobiru(b, mode);
        chk(r.tap1.h > 0 && r.tap1.l === 0, `puzzle/nobiru/${mode}: the first tap sounds (${r.tap1.h} heard, ${r.tap1.l} lost)`);
        chk(r.drag1.l === 0, `puzzle/nobiru/${mode}: drags after it sound (${r.drag1.h} heard, ${r.drag1.l} lost)`);
        chk(r.dragBack.h > 0 && r.dragBack.l === 0, `puzzle/nobiru/${mode}: after hidden → shown the first drag sounds (${r.dragBack.h} heard, ${r.dragBack.l} lost)`);
        chk(r.drag2.l === 0 && r.tap2.l === 0, `puzzle/nobiru/${mode}: and keeps sounding (${r.drag2.h + r.tap2.h} heard, ${r.drag2.l + r.tap2.l} lost)`);
      }
      if (!only || only === 'tap') {
        console.log(`-- a tap game (STUCK after hidden), WebKit model: ${mode}`);
        const r = await tapGame(b, mode);
        chk(r.first.h > 0 && r.first.l === 0, `tap/${mode}: the first tap sounds (${r.first.h}/${r.first.l})`);
        chk(r.back.h > 0 && r.back.l === 0, `tap/${mode}: the first tap after hidden → shown sounds (${r.back.h}/${r.back.l})`);
        chk(r.again.l === 0, `tap/${mode}: the next tap sounds (${r.again.h}/${r.again.l})`);
      }
      if (!only || only === 'games') for (const [dir, obj] of GAMES) {
        const r = await game(b, mode, dir, obj);
        chk(r.tap.h > 0 && r.tap.l === 0, `${dir}/${mode}: sounds after a tap (${r.tap.h}/${r.tap.l})`);
        chk(r.back.h > 0 && r.back.l === 0 && r.again.l === 0, `${dir}/${mode}: hidden → shown → the first drag sounds (${r.back.h + r.again.h} heard, ${r.back.l + r.again.l} lost)`);
      }
      if (!only || only === 'late') {
        console.log(`-- late: interrupted, a drag asks for a sound, a tap a second later, WebKit model: ${mode}`);
        const r = await late(b, mode);
        chk(r.drag.l + r.tap.l === 0, `late/${mode}: the drag's sound does not come out late (lost ${r.drag.l + r.tap.l})`);
        chk(r.tap.h > 0, `late/${mode}: the tap sounds (${r.tap.h} heard)  [${r.log}]`);
      }
      if (!only || only === 'pause') {
        const r = await pause(b, mode);
        chk(r.s2 === 'suspended' && r.s3 === 'running', `pause/${mode}: a context the game suspended stays suspended through 3 taps (${r.s1} → ${r.s2}), and the game's resume works (${r.s3})`);
      }
    }
  } finally { await b.close(); }
  console.log(bad ? `phonesnd-test: ${bad} NG` : 'phonesnd-test: all OK'); process.exit(bad ? 1 : 0);
})();
