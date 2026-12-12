// Backgammon V2 — page logic
'use strict';
// ====================================================================== i18n
const SUPPORTED = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
function detectLang() {
  const n = (navigator.language || 'en').toLowerCase();
  if (/^zh-(tw|hk|mo|hant)/.test(n)) return 'zh-TW';
  for (const l of SUPPORTED) if (n.startsWith(l.toLowerCase())) return l;
  return 'en';
}
let LANG = detectLang();
const AIW = () => ({ ru: 'ИИ', tr: 'YZ' })[LANG] || 'AI';   // the word "AI" in displayed player labels (ru / tr use their own abbreviation; saved records keep 'AI')
function t(k, v) {
  let x = (I18N[LANG] || {})[k];
  if (x === undefined) x = I18N.en[k];
  if (x === undefined) x = I18N.ja[k];
  if (x === undefined) return k;
  if (v && typeof x === 'string') x = x.replace(/\{(\w+)\}/g, (_, y) => v[y] !== undefined ? v[y] : '');
  return x;
}
let CKV = null;               // online: the colours as shown (my own colour on my side), else settings.ck
const pname = s => t('ng.' + (((CKV || settings.ck) && (CKV || settings.ck)[s]) || (s ? 'black' : 'gold')));
const LV = i => t('lv')[i], LVD = i => t('lvd')[i];
const mvb = s => `<bdi class="mv">${s}</bdi>`;
function applyI18n() {
  document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : LANG;
  document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); });
  document.querySelectorAll('[data-i18n-ph]').forEach(e => { e.placeholder = t(e.dataset.i18nPh); });
  const sel = document.getElementById('langSel'); if (sel) sel.value = LANG;
  document.title = t('meta.title');
  const rb = document.querySelector('#btnResign span'); if (rb && window.Resign) { rb.textContent = Resign.label(LANG); rb.parentNode.title = Resign.label(LANG); }
}

// ====================================================================== settings / state
const STORE = 'aicoding-backgammon-v2';
const settings = { pro: null, pro2: null, mode: 'ai', color: 0, ck: ['gold', 'black'], skin: 'classic', level: 6, level2: 6, matchLen: 0, cube: true, eval: true, forced: true, autoRoll: true, coach: true, anim: true, sound: true, hint: false, lang: '' };
const $ = s => document.querySelector(s);
// the game's own animation setting is the only switch (the OS "reduce motion" preference is not used: the user
// asked for dice / checker animations to play regardless)
const anim = () => !!settings.anim;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// match: {seed, len, cube, games:[{actions, start:[a,b], crawford}]}
let match = null;
let humanSide = 0;          // vs AI: the human's colour
let view = 0;               // side shown at the bottom
let cur = 0;                // index into timeline()
let reviewing = false;
let turn = null;            // interactive turn in progress {side, dice, left, steps, pos, start}
let busyToken = 0;
let thinking = -1;
let lesson = null, puzzle = null;
let evals = new Map();      // "g:a" -> P(gold wins) & probs
let gameOverShown = new Set();
let streams = new Map();
let hintData = null;        // {key, list} or {key, cube}
let previewPlay = null;     // moves to draw as arrows {side, start, moves, cls}
let extraArrows = [];
let marks = [];             // lesson marks [{side, p, cls}]
let commitHash = '';
var bxReady = false, bxRowsData = null;   // (bxRowsData: {side, start, list} of the candidate rows shown in the box)
let study = null, bxHover = null;   // 検討 (study) mode of the PC review box; candidate hovered in the box (arrows)
function inStudy() { return !!(study && study.m === match && match && study.ng === match.games.length && study.na === match.games[match.games.length - 1].actions.length && !lesson && !puzzle); }
const liveTurn = () => !!turn && (inStudy() || (isLatest() && !reviewing));

function newMatch(seed, len, cube) {
  // the portal card's 手番 (atlas/skin/backgammon.js sets __bgFirst = the side that should start): a seed whose opening roll makes it so
  let sd = seed || BG.randomSeed();
  if (!seed && window.__bgFirst != null) { const want = window.__bgFirst; window.__bgFirst = null;
    for (let i = 0; i < 200; i++) { const d = new BG.DiceStream(sd, 0).get(0); if (d[0] !== d[1] && (d[0] > d[1] ? 0 : 1) === want) break; sd = BG.randomSeed(); } }
  return { seed: sd, len: len || 0, cube: cube !== false, games: [{ actions: [], start: [0, 0], crawford: false }] };
}
function stream(g) {
  const k = match.seed + '|' + g;
  if (!streams.has(k)) streams.set(k, new BG.DiceStream(match.seed, g));
  return streams.get(k);
}
function timeline() {
  const tl = [];
  match.games.forEach((gm, g) => { for (let a = 0; a <= gm.actions.length; a++) tl.push([g, a]); });
  return tl;
}
function tlIndex(g, a) { let i = 0; for (let k = 0; k < g; k++) i += match.games[k].actions.length + 1; return i + a; }
function latestIdx() { return tlIndex(match.games.length - 1, match.games[match.games.length - 1].actions.length); }
function at(i) { const tl = timeline(); i = Math.max(0, Math.min(tl.length - 1, i)); return tl[i]; }
function stateAt(g, a) { return BG.replay(match.games[g].actions, a); }
function curGA() { return at(cur); }
function curState() { const [g, a] = curGA(); return stateAt(g, a); }
function isLatest() { return cur === latestIdx(); }
function ctxFor(g, side) {
  const gm = match.games[g], st = stateAt(g, gm.actions.length);
  const len = match.len;
  const atLen1 = len > 0 && (gm.start[0] === len - 1 || gm.start[1] === len - 1);
  return { cube: st.cube, owner: st.owner, me: side, matchLen: len, score: gm.start.slice(), crawford: !!gm.crawford, postCrawford: atLen1 && !gm.crawford, cubeOn: match.cube && !(len === 1), x: 0.68 };
}
function ctxAt(g, a, side) {
  const gm = match.games[g], st = stateAt(g, a), len = match.len;
  const atLen1 = len > 0 && (gm.start[0] === len - 1 || gm.start[1] === len - 1);
  return { cube: st.cube, owner: st.owner, me: side, matchLen: len, score: gm.start.slice(), crawford: !!gm.crawford, postCrawford: atLen1 && !gm.crawford, cubeOn: match.cube, x: 0.68 };
}
function scoreAfter(g) {
  const gm = match.games[g], st = stateAt(g, gm.actions.length), s = gm.start.slice();
  if (st.over) s[st.winner] += st.points;
  return s;
}
function matchOver() {
  const g = match.games.length - 1, st = stateAt(g, match.games[g].actions.length);
  if (!st.over) return false;
  if (!match.len) return false;
  const s = scoreAfter(g); return s[0] >= match.len || s[1] >= match.len;
}
function isAI(s) { if (lesson || puzzle) return false; if (settings.mode === 'online') return !(window.olMine && olMine(s)); return settings.mode === 'watch' || (settings.mode === 'ai' && s !== humanSide); }
function levelFor(s) { return settings.mode === 'watch' ? (s === 0 ? settings.level : settings.level2) : settings.level; }
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function playerName(s) {
  if (puzzle || lesson) return s === (lesson || puzzle).side ? t('you') : '';
  if (settings.mode === 'pvp') return '';
  if (settings.mode === 'online') return window.olPlayerName ? olPlayerName(s) : '';
  if (settings.mode === 'watch') return `${AIW()} ${LV(levelFor(s))}${proTag(s)}`;
  return s === humanSide ? t('you') : `${AIW()} ${LV(settings.level)}${proTag(s)}`;
}

// ====================================================================== storage
function save() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE) || '{}');
    if (settings.mode === 'online') { d.settings = Object.assign({}, settings, { mode: window.olSavedMode ? olSavedMode() : 'ai' }); localStorage.setItem(STORE, JSON.stringify(d)); return; }   // an online match is not kept as the local game
    d.settings = settings;
    if (!lesson && !puzzle && match) d.match = { seed: match.seed, len: match.len, cube: match.cube, games: match.games.map(gm => ({ k: BG.encodeGame(gm.actions), start: gm.start, crawford: gm.crawford })), humanSide, rt: match.rt || undefined };
    localStorage.setItem(STORE, JSON.stringify(d));
  } catch (e) {}
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (!d) return false;
    Object.assign(settings, d.settings || {});
    if (d.match && d.match.games) {
      const m = { seed: String(d.match.seed || '').replace(/[^a-z0-9]/g, '') || BG.randomSeed(), len: +d.match.len || 0, cube: d.match.cube !== false, games: [] };
      for (const gm of d.match.games) {
        const r = BG.decodeGame(gm.k || '');
        if (r.error) return false;
        m.games.push({ actions: r.actions, start: gm.start || [0, 0], crawford: !!gm.crawford });
      }
      if (!m.games.length) return false;
      if (d.match.rt && d.match.rt.id) m.rt = d.match.rt;   // (a rated game against the AI: its settlement, 2026-11-15)
      match = m; humanSide = d.match.humanSide || 0;
      return true;
    }
  } catch (e) {}
  return false;
}

// ====================================================================== workers
let jobId = 0;
function makeWorker() {
  const w = new Worker('engine.js?v=20261115p');
  w.jobs = new Map();
  w.onmessage = e => { const m = e.data, j = w.jobs.get(m.id); if (!j) return; w.jobs.delete(m.id); if (m.error) console.warn(m.error); j.resolve(m); };
  w.onerror = e => console.warn('worker error', e.message);
  return w;
}
let aiW = makeWorker(), anaW = makeWorker();
async function request(which, msg) {
  if (msg.pos) msg.pos = Array.from(msg.pos);
  // the threads (mt.js): the candidates of a searched level / an analysis are valued side by side first (msg.pre)
  if ((which === 'ai' || which === 'ana') && window.BGMT && (msg.type === 'move' || msg.type === 'analyze')) {
    const gen = which === 'ai' ? aiGen : anaGen;
    msg = await BGMT.prep(msg, which === 'ai' ? 'ai' : undefined);
    if (gen !== (which === 'ai' ? aiGen : anaGen)) return null;   // (cancelled meanwhile)
  }
  const w = which === 'ai' ? aiW : which === 'ana' ? anaW : which;
  return new Promise(resolve => { const id = ++jobId; w.jobs.set(id, { resolve }); w.postMessage({ ...msg, id }); });
}
let aiGen = 0, anaGen = 0;
function cancelWorker(which) {
  if (which === 'ai') aiGen++; else anaGen++;
  if (window.BGMT) BGMT.cancel(which === 'ai' ? 'ai' : 'ana');
  const w = which === 'ai' ? aiW : anaW;
  if (!w.jobs.size) return;
  w.terminate(); w.jobs.forEach(j => j.resolve(null));
  if (which === 'ai') aiW = makeWorker(); else anaW = makeWorker();
}

// ====================================================================== sound
let actx = null;
// audio may only start after a user gesture (avoids the browser's autoplay warning when a saved game resumes)
let userGestured = false;
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => { userGestured = true; }, { capture: true, passive: true });
function ctx() { if (!userGestured && (!navigator.userActivation || !navigator.userActivation.hasBeenActive)) return null; if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (actx && actx.state === 'suspended') actx.resume(); return actx; }
function noise(a, dur, freq, q, vol, t0) {
  const n = a.createBufferSource(), len = Math.max(1, Math.floor(a.sampleRate * dur)), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  n.buffer = buf; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = a.createGain(); g.gain.value = vol; n.connect(f).connect(g).connect(a.destination); n.start(t0 || a.currentTime);
}
function tone(a, f0, f1, dur, vol, type, t0) {
  const o = a.createOscillator(), g = a.createGain(); t0 = t0 || a.currentTime;
  o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.8);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
const SFX = {
  clack() { if (!settings.sound) return; const a = ctx(); if (!a) return; tone(a, 420, 180, 0.09, 0.28); noise(a, 0.035, 2600, 1.4, 0.5); },
  hit() { if (!settings.sound) return; const a = ctx(); if (!a) return; tone(a, 300, 90, 0.16, 0.4); noise(a, 0.05, 1500, 1, 0.7); noise(a, 0.03, 3800, 2, 0.35, a.currentTime + 0.05); },
  off() { if (!settings.sound) return; const a = ctx(); if (!a) return; noise(a, 0.12, 900, 0.8, 0.35); tone(a, 520, 330, 0.12, 0.12, 'triangle'); },
  dice() { if (!settings.sound) return; const a = ctx(); if (!a) return; const t0 = a.currentTime; for (let i = 0; i < 7; i++) noise(a, 0.025, 2200 + Math.random() * 2400, 2, 0.32 * (1 - i / 9), t0 + i * 0.055 + Math.random() * 0.02); tone(a, 260, 140, 0.08, 0.15, 'sine', t0 + 0.4); },
  cube() { if (!settings.sound) return; const a = ctx(); if (!a) return; tone(a, 180, 70, 0.22, 0.45); noise(a, 0.06, 700, 1, 0.5); },
  land(g = 1) { if (!settings.sound) return; const a = ctx(); if (!a) return; tone(a, 210, 120, 0.07, 0.22 * g); noise(a, 0.03, 1800, 1.2, 0.35 * g); },
  tick() { if (!settings.sound) return; const a = ctx(); if (!a) return; tone(a, 880, 880, 0.08, 0.05, 'triangle'); },
  chime(win) {
    if (!settings.sound) return; const a = ctx(); if (!a) return;
    const t0 = a.currentTime + 0.05, notes = win ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [392, 349.23, 311.13, 261.63];
    notes.forEach((fr, i) => { const tt = t0 + i * (win ? 0.1 : 0.16); tone(a, fr, fr * 0.999, 0.7, 0.14, win ? 'triangle' : 'sine', tt); });
  },
};

// ====================================================================== board geometry (units)
const G = { W: 15.85, H: 12, LX: 0.5, BX: 6.5, B: 1.2, RX: 7.7, RE: 13.7, TX: 14.05, TW: 1.3, TOP: 0.5, BOT: 11.5, MID: 6, C: 0.94, PL: 4.6, FLAT: false };
// phone landscape uses a flatter board (shorter points, stacks compress earlier) so it can span the full width;
// its height (in board units) is fitted to the space left under the slim top row
function setGeom(flat, h, u) {
  G.FLAT = flat; document.body.classList.toggle('flat-geo', flat); G.H = flat ? h : 12; G.BOT = G.H - 0.5; G.MID = G.H / 2; G.PL = (G.MID - G.TOP) * 0.836;
  const st = document.documentElement.style;
  if (flat) { st.setProperty('--gh', h.toFixed(3)); if (u) { st.setProperty('--u', u.toFixed(2) + 'px'); st.setProperty('--fw', (u * 15.85).toFixed(1) + 'px'); st.setProperty('--fh', (u * h).toFixed(1) + 'px'); } }
  else for (const k of ['--gh', '--u', '--fw', '--fh']) st.removeProperty(k);
}
// flat geometry: the board spans the width; its height (board units) fits the space under the top row, which may be
// a taller lesson / puzzle strip — then the board also gets narrower (u) so it still fits without scrolling
function flatFit() {
  const w = ROT ? innerHeight : innerWidth, hgt = ROT ? innerWidth : innerHeight;
  if (document.documentElement.classList.contains('lnd')) {   // (land.js) the board as large as it fits beside the tab rail (the info is a drawer over it)
    const tp = document.getElementById('lndTop'), th = tp && tp.offsetHeight ? tp.offsetHeight : 36;
    const availH = hgt - th - 6 - 10, boardW = Math.max(300, w - 60 - 8 - 16 - 8);
    const u = Math.min(boardW / 15.85, availH / 6.4, 60);
    return { h: Math.max(6.4, Math.min(12, availH / u)), u };
  }
  let top = 34;
  const app = document.querySelector('.app');
  if (app && typeof lrect === 'function') {
    const a0 = lrect(app).top;
    for (const sel of ['.brand', '.players', '.controls', '#lessonCard', '#puzzleCard']) {
      const el = document.querySelector(sel);
      if (el && el.offsetParent && getComputedStyle(el).display !== 'none') { const r = lrect(el); if (r.height) top = Math.max(top, r.top - a0 + r.height); }
    }
  }
  const avail = hgt - top - 4 - 5 - 6 - (window.olTabH ? olTabH() : 0) - (!ROT && window.olDockH ? olDockH() : 0);   // (olDockH: the dock bar of a PC window in this layout)
  const u = Math.min((w - 12) / 15.85, avail / 6.4, 60);
  return { h: Math.max(6.4, Math.min(10, avail / u)), u };
}
const frameEl = $('#frame'), ckLayer = $('#ckLayer'), dstLayer = $('#dstLayer'), diceLayer = $('#diceLayer'), glowLayer = $('#glowLayer'), lblLayer = $('#lblLayer'), cubeEl = $('#cube'), arrowsEl = $('#arrows'), bbtns = $('#bbtns');
const uPx = () => frameEl.clientWidth / G.W;
const toV = (s, p) => (p === 0 || p === 25) ? p : (s === view ? p : 25 - p);       // side-s point -> view point
const fromV = (s, vp) => (vp === 0 || vp === 25) ? vp : (s === view ? vp : 25 - vp);
function slotX(vp) {
  if (vp <= 6) return G.RX + (6 - vp) + 0.5;
  if (vp <= 12) return G.LX + (12 - vp) + 0.5;
  if (vp <= 18) return G.LX + (vp - 13) + 0.5;
  return G.RX + (vp - 19) + 0.5;
}
function stackStep(n) { const avail = G.FLAT ? G.MID - G.TOP - 0.12 : 5 * G.C; return n <= 1 ? G.C : Math.min(G.C, (avail - G.C) / (n - 1)); }
// flat board: how many checkers of a stack are drawn (the rest sit under the bottom one; the top shows the count)
function stackCap() { return G.FLAT ? Math.max(2, Math.floor((G.MID - G.TOP - 0.12 - G.C) / (G.C * 0.7)) + 1) : 99; }
function slotXY(vp, k, n) {
  const cap = stackCap(); if (n > cap) { k = Math.max(0, k - (n - cap)); n = cap; }
  const st = stackStep(n);
  if (vp >= 13) return [slotX(vp), G.TOP + G.C / 2 + k * st];
  return [slotX(vp), G.BOT - G.C / 2 - k * st];
}
function barXY(s, k, n) {
  const ba = G.MID - G.TOP - 1.6, st = n <= 1 ? G.C : Math.min(G.C, (ba - G.C) / (n - 1)), x = G.BX + G.B / 2;
  return s === view ? [x, G.MID - 1.02 - k * st] : [x, G.MID + 1.02 + k * st];
}
function offXY(s, k) {
  const x = G.TX + G.TW / 2;
  const st = Math.min(0.28, (G.MID - G.TOP - 0.55) / 15);
  return s === view ? [x, G.BOT - 0.17 - k * st - 0.25] : [x, G.TOP + 0.17 + k * st];
}
// checker position of the k-th checker (0 = bottom of the stack) of side s on its point p, with n checkers there
function ckXY(s, p, k, n) { if (p === 25) return barXY(s, k, n); return slotXY(toV(s, p), k, n); }
const U = v => `calc(var(--u) * ${+v.toFixed(4)})`;
// 盤面反転 (shared/flipbtn.js): the main board turned round 180° on top of the automatic view (own side at the bottom).
// Positions are worked out unturned (ckXY, slotX…) and mapped to the screen here; the mapping is its own inverse.
const bgFlip = () => !!(window.FlipBtn && FlipBtn.on());
const MX = x => bgFlip() ? G.W - x : x, MY = y => bgFlip() ? G.H - y : y, MP = a => [MX(a[0]), MY(a[1])];

// static board drawing (SVG, 100 user units per board unit)
const curSkin = () => (window.BGTheme ? BGTheme.skin(settings.skin) : { frame: ['#3a2416', '#24150c', '#3b2517'], grain: 'rgba(255,220,170,.05)', felt: ['#1d6a4b', '#145238', '#0b3424'], noise: .9, ptA: ['#efe5cc', '#c8b994'], ptB: ['#7a2a24', '#4a1612'], bar: ['#1f130a', '#3a2416', '#1f130a'], tray: ['#08251a', '#0d2f21', '#08251a'], inlay: ['#f0d68f', '#b8934e', '#e2c275'], hinge: true, mini: { frame: '#2b1a10', felt: '#17573f', a: '#e6dbc2', b: '#6b2420', tray: '#0d2f21' } });
function drawBoardSvg() {
  const w = G.W * 100, h = G.H * 100;
  $('#boardSvg').setAttribute('viewBox', `0 0 ${w} ${h}`); $('#arrows').setAttribute('viewBox', `0 0 ${w} ${h}`);
  const mk = window.BGTheme ? BGTheme.boardMarkup(settings.skin, G, 'b') : `<rect width="${w}" height="${h}" rx="28" fill="#2b1a10"/>`;
  $('#boardSvg').innerHTML = bgFlip() ? `<g transform="rotate(180 ${w / 2} ${h / 2})">${mk}</g>` : mk;
}
function drawLabels() {
  let h = '';
  for (let vp = 1; vp <= 24; vp++) {
    const x = slotX(vp), y = vp >= 13 ? 0.24 : G.H - 0.24;
    h += `<div class="lbl" style="left:${U(MX(x))};top:${U(MY(y))}">${vp}</div>`;
  }
  const st = shownState();
  const p = st.pos;
  const bx = G.BX + G.B / 2;
  h += `<div class="lbl pip" style="left:${U(MX(bx))};top:${U(MY(G.H - 0.24))}">${BG.pips(p, view)}</div>`;
  h += `<div class="lbl pip" style="left:${U(MX(bx))};top:${U(MY(0.24))}">${BG.pips(p, 1 - view)}</div>`;
  lblLayer.innerHTML = h;
}

// ====================================================================== shown position
// what is on the board: the record state at cur, or the interactive turn's partial position
function shownState() {
  if (inStudy()) {
    const pos = turn ? turn.pos : study.pos, w = BG.winner(pos);
    return Object.assign({}, study.base, { pos, turn: w >= 0 ? -1 : study.side, turnSide: turn ? turn.side : undefined, dice: study.dice, lastSide: study.lastSide, lastMoves: study.lastMoves,
      offered: false, over: w >= 0, winner: w, points: w >= 0 ? BG.winKind(pos, w) * study.base.cube : 0, nRolls: (study.base.nRolls || 0) + study.hist.length + 1 });
  }
  const [g, a] = curGA();
  const st = stateAt(g, a);
  if (lesson && lesson.posOverride) return Object.assign(st, { pos: lesson.posOverride });
  if (puzzle && puzzle.posOverride) return Object.assign(st, { pos: puzzle.posOverride });
  if (turn && isLatest() && !reviewing) return Object.assign(st, { pos: turn.pos, turnSide: turn.side });
  return st;
}
function renderCheckers(p, opts) {
  opts = opts || {};
  ckLayer.innerHTML = '';
  const movable = opts.movable || new Set();
  const last = opts.last || new Map();
  for (const s of [0, 1]) {
    const m = s * 26;
    for (let pt = 1; pt <= 25; pt++) {
      const n = p[m + pt];
      for (let k = 0; k < n; k++) {
        const [x, y] = MP(ckXY(s, pt, k, n));
        const el = document.createElement('div');
        el.className = 'ck p' + s;
        el.dataset.s = s; el.dataset.p = pt; el.dataset.k = k;
        el.style.left = U(x); el.style.top = U(y);
        if (k === n - 1) {
          if (n > Math.min(5, pt === 25 ? 99 : stackCap()) || (pt === 25 && n > 1)) el.innerHTML = `<b>${n}</b>`;
          if (movable.has(s * 100 + pt)) el.classList.add('movable');
          if (opts.sel && opts.sel.s === s && opts.sel.p === pt) el.classList.add('sel');
          if (last.has(s * 100 + pt)) el.classList.add('last');
        }
        ckLayer.appendChild(el);
      }
    }
    for (let k = 0; k < p[m]; k++) {
      const [x, y] = MP(offXY(s, k));
      const el = document.createElement('div'); el.className = 'slab p' + s; el.dataset.s = s; el.dataset.off = k;
      el.style.left = U(x); el.style.top = U(y);
      ckLayer.appendChild(el);
    }
  }
}
function topChecker(s, pt) {
  const els = ckLayer.querySelectorAll(`.ck[data-s="${s}"][data-p="${pt}"]`);
  return els.length ? els[els.length - 1] : null;
}
function renderCube(st, offeredBy) {
  const v = st.cube;
  let x = G.BX + G.B / 2, y = G.MID, txt = v === 1 ? '64' : String(v), cls = 'cube';
  if (st.owner === view) { x = G.TX + G.TW / 2; y = G.MID + 0.75; }
  else if (st.owner === 1 - view) { x = G.TX + G.TW / 2; y = G.MID - 0.75; }
  if (st.offered) { const d = st.doubler; x = d === view ? G.RX + 3 : G.LX + 3; y = G.MID; txt = String(v * 2); cls += ' offer'; }
  const CQ = (lesson && lesson.cubeQ) ? lesson : (puzzle && puzzle.cubeQ) ? puzzle : null;
  if (CQ) {   // cube lessons / puzzles: centred cube, or a pending double by the opponent
    x = G.BX + G.B / 2; y = G.MID; txt = '64'; cls = 'cube';
    if (CQ.cubeQ === 'take') { x = CQ.side === view ? G.LX + 3 : G.RX + 3; txt = '2'; cls += ' offer'; }
  }
  cubeEl.className = cls; cubeEl.textContent = txt;
  cubeEl.style.left = U(MX(x)); cubeEl.style.top = U(MY(y));
  cubeEl.style.display = (match && match.cube && !lesson && !puzzle) || CQ ? '' : 'none';
}
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function dieHTML(s, v, x, y, used, size, yaw) {
  const on = new Set(PIPS[v] || []);
  // yaw: the angle a thrown die came to rest at; the drop shadow is turned back so it still falls straight down
  const rot = yaw ? `transform:rotate(${yaw.toFixed(4)}rad);--sx:${(0.08 * Math.sin(yaw)).toFixed(4)};--sy:${(0.08 * Math.cos(yaw)).toFixed(4)};` : '';
  let h = `<div class="die p${s}${used ? ' used' : ''}" style="left:${U(MX(x))};top:${U(MY(y))};${size ? `--ds:${size};` : ''}${rot}">`;
  for (let i = 0; i < 9; i++) h += `<i class="${on.has(i) ? (+v === 1 ? 'on ace' : 'on') : ''}"></i>`;   // (the ace in red, 2026-11-15)
  return h + '</div>';
}
// dice of side s: values, which are used
function diceLayout(s, dice, usedCount) {
  const cx = s === view ? G.RX + 3 : G.LX + 3, y = G.MID;
  if (dice[0] === dice[1]) {
    let h = ''; const xs = [-1.38, -0.46, 0.46, 1.38];
    for (let i = 0; i < 4; i++) h += dieHTML(s, dice[0], cx + xs[i], y, i < usedCount, 0.74);
    if (performance.now() < dblFlashUntil) h = h.replace(/class="die /g, 'class="die dbl ');
    return h;
  }
  return null;
}
function renderDice(s, dice, used) {
  if (rollAnimating) return;
  // used: array of booleans per die (non-double) or count (double)
  if (!dice) { diceLayer.innerHTML = ''; return; }
  const cx = s === view ? G.RX + 3 : G.LX + 3, y = G.MID;
  if (dice[0] === dice[1]) { diceLayer.innerHTML = diceLayout(s, dice, used || 0); return; }
  const u = used || [false, false];
  const rp = restFor(s, dice);
  if (rp) { diceLayer.innerHTML = rp.map((r, i) => dieHTML(s, dice[i], r.x, r.y, u[i], 0, r.yaw)).join(''); return; }
  diceLayer.innerHTML = dieHTML(s, dice[0], cx - 0.55, y, u[0]) + dieHTML(s, dice[1], cx + 0.55, y, u[1]);
}
// where the dice of the latest throw came to rest (non-doubles keep that place for the whole turn)
let restPose = null;
function restFor(s, dice) {
  const r = restPose;
  if (!r || r.opening || reviewing || !isLatest() || r.s !== s || r.dice[0] !== dice[0] || r.dice[1] !== dice[1] || dice[0] === dice[1]) return null;
  return r.pos;
}
// dice roll (dice3d.js): the whole throw is laid out first — a drop from the hand, three bounces of decreasing height
// under constant gravity while tumbling, then rolling over the edges, a last tip and a little rock — with the faces
// labelled so the rolled number ends on top; it is then played back, drawn in 3D on a canvas.
// Non-doubles stay where they came to rest; doubles slide together into the four-dice row afterwards.
// Tapping anywhere skips to the result; nothing is animated when animations are off in the settings.
let rollSkip = false, rollAnimating = false, dblFlashUntil = 0;
addEventListener('pointerdown', () => { if (rollAnimating) rollSkip = true; }, { capture: true, passive: true });
async function rollAnim(s, dice, opening) {
  SFX.dice();
  restPose = null;
  if (!settings.anim || !window.Dice3D || !Dice3D.ready) return;      // animations switched off in the settings: instant
  const F = bgFlip(), half = side => side === view ? (F ? { hx0: G.W - G.RE, hx1: G.W - G.RX, dir: -1 } : { hx0: G.RX, hx1: G.RE, dir: 1 }) : (F ? { hx0: G.W - G.BX, hx1: G.W - G.LX, dir: 1 } : { hx0: G.LX, hx1: G.BX, dir: -1 });   // (the throw is planned on the screen: turned round with 盤面反転)
  const specDice = opening ? [Object.assign({ v: dice[0], side: 0 }, half(0)), Object.assign({ v: dice[1], side: 1 }, half(1))]
    : [Object.assign({ v: dice[0], side: s }, half(s)), Object.assign({ v: dice[1], side: s }, half(s))];
  const plan = Dice3D.plan({ dice: specDice, yMid: G.MID, yMin: G.TOP, yMax: G.BOT, band: Math.max(0.7, G.MID - G.TOP - G.PL + 0.15) });
  if (!plan) return;
  // a knock at every impact, louder for harder ones
  const hits = plan.dice.flatMap(d => d.impacts).sort((a, b) => a[0] - b[0]);
  const sfx = []; for (const [t, v] of hits) if (!sfx.length || t - sfx[sfx.length - 1][0] > 0.07) sfx.push([t, Math.min(1, v / 6)]);
  let si = 0;
  const cv = document.createElement('canvas'); cv.className = 'dice3d';
  const ctx = cv.getContext('2d');
  rollAnimating = true; rollSkip = false;
  diceLayer.replaceChildren(cv);
  const t0 = performance.now();
  const end = plan.dice.map(d => F ? { x: G.W - d.rest.x, y: G.H - d.rest.y, yaw: d.rest.yaw } : d.rest);   // where they came to rest, unturned (dieHTML turns it back)
  try {
    for (;;) {
      const t = (performance.now() - t0) / 1000;
      if (rollSkip || t >= plan.dur) break;
      if (!diceLayer.contains(cv)) diceLayer.replaceChildren(cv);   // re-attach if something cleared the layer
      const k = uPx() * Math.min(2, window.devicePixelRatio || 1), W = Math.round(G.W * k), Hh = Math.round(G.H * k);
      if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; cv.style.width = U(G.W); cv.style.height = U(G.H); }
      else ctx.clearRect(0, 0, W, Hh);
      Dice3D.draw(ctx, k, plan.dice.map(d => ({ d, t })));
      while (si < sfx.length && sfx[si][0] <= t) { if (si < 6) SFX.land(sfx[si][1]); si++; }
      await new Promise(r => requestAnimationFrame(r));
    }
    // resting dice as normal dice elements, exactly where (and at the angle) the simulation left them
    diceLayer.innerHTML = plan.dice.map((d, i) => dieHTML(d.side, dice[i], end[i].x, end[i].y, false, 0, end[i].yaw)).join('');
    if (!opening && dice[0] === dice[1] && !rollSkip) {
      // doubles: the two dice slide together into the middle of the four-dice row
      const cx = s === view ? G.RX + 3 : G.LX + 3, order = end[0].x <= end[1].x ? [0, 1] : [1, 0];
      const els = [...diceLayer.querySelectorAll('.die')];
      const tgt = i => cx + (order.indexOf(i) ? 0.46 : -0.46);
      const sym = (dice[0] === 2 || dice[0] === 3 || dice[0] === 6) ? Math.PI : Math.PI / 2;
      const yawT = end.map(e => Math.round(e.yaw / sym) * sym);
      const g0 = performance.now();
      for (;;) {
        const q = Math.min(1, (performance.now() - g0) / 240), e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
        if (rollSkip) break;
        els.forEach((el, i) => {
          const yaw = end[i].yaw + (yawT[i] - end[i].yaw) * e, sc = 1 + (0.74 / 0.82 - 1) * e;
          el.style.left = U(MX(end[i].x + (tgt(i) - end[i].x) * e)); el.style.top = U(MY(end[i].y + (G.MID - end[i].y) * e));
          el.style.transform = `rotate(${yaw.toFixed(4)}rad) scale(${sc.toFixed(4)})`;
        });
        if (q >= 1) break;
        await new Promise(r => requestAnimationFrame(r));
      }
    }
  } finally { rollAnimating = false; }
  if (!sfx.length) SFX.land();
  restPose = { s, opening, dice: dice.slice(), pos: end.map(e => ({ x: e.x, y: e.y, yaw: e.yaw })) };
  if (!opening && dice[0] === dice[1]) dblFlashUntil = performance.now() + 1100;
}

// ====================================================================== render
function lastMap(st) {
  const m = new Map();
  if (st.lastMoves && st.lastSide >= 0) for (const c of st.lastMoves) { const to = BG.mvTo(c); if (to >= 1) m.set(st.lastSide * 100 + to, 1); }
  return m;
}
let selected = null;     // {s, p}
function render() {
  document.body.classList.toggle('no-anim', !settings.anim);   // CSS effects follow the game's animation setting
  const st = shownState();
  const opts = {};
  if (liveTurn() && canInteract()) {
    const steps = legalNow();
    opts.movable = new Set(steps.map(x => turn.side * 100 + x.from));
    if (selected) opts.sel = selected;
  } else if (settings.anim !== null) opts.last = lastMap(st);
  if (!liveTurn()) opts.last = lastMap(st);
  renderCheckers(st.pos, opts);
  renderCube(st);
  // dice (left alone while the roll animation owns the dice layer)
  if (rollAnimating) {}
  else if (liveTurn()) renderTurnDice();
  else if (bxShowNext()) { const nx = bxNext(); renderDice(nx.side, nx.act.d, nx.act.d[0] === nx.act.d[1] ? 0 : [false, false]); }
  else if (st.dice && st.lastSide >= 0 && !st.over && !st.offered) renderDice(st.lastSide, st.dice, st.dice[0] === st.dice[1] ? 4 : [true, true]);
  else diceLayer.innerHTML = '';
  if (!rollAnimating && st.dice && !turn && diceLayer.innerHTML && !reviewing) diceLayer.querySelectorAll('.die').forEach(d => d.classList.add('used'));
  renderDests();
  drawLabels();
  renderArrows();
  renderButtons();
}
function renderTurnDice() {
  const d = turn.dice;
  if (d[0] === d[1]) renderDice(turn.side, d, 4 - turn.left.length);
  else { const left = turn.left.slice(); const used = d.map(v => { const i = left.indexOf(v); if (i >= 0) { left.splice(i, 1); return false; } return true; }); renderDice(turn.side, d, used); }
}

// ====================================================================== interactive turn
function canInteract() {
  if (turn && inStudy()) return !turn.locked;
  if (!turn || reviewing || !isLatest()) return false;
  if (turn.locked) return false;
  if (lesson) return !lesson.answered;
  if (puzzle) return puzzle.state === 'play';
  return !isAI(turn.side);
}
function legalNow() { return turn ? BG.legalSteps(turn.pos, turn.side, turn.left, turn.dice, turn.steps.length) : []; }
// destinations reachable by the checker on `from` (side s point): Map dest -> path [{from,to,die}]
function destsFrom(from) {
  const res = new Map();
  const dfs = (q, left, used, pt, path) => {
    const steps = BG.legalSteps(q, turn.side, left, turn.dice, used).filter(x => x.from === pt);
    for (const x of steps) {
      const r = q.slice(); const code = BG.apply(r, turn.side, x.from, x.to);
      const np = path.concat([{ from: x.from, to: x.to, die: x.die, hit: BG.mvHit(code) }]);
      const prev = res.get(x.to);
      const hits = np.filter(y => y.hit).length;
      if (!prev || np.length < prev.length || (np.length === prev.length && hits > prev.filter(y => y.hit).length)) res.set(x.to, np);
      if (x.to !== 0) { const i = left.indexOf(x.die); dfs(r, left.slice(0, i).concat(left.slice(i + 1)), used + 1, x.to, np); }
    }
  };
  dfs(turn.pos, turn.left, turn.steps.length, from, []);
  return res;
}
function renderDests() {
  dstLayer.innerHTML = ''; glowLayer.innerHTML = '';
  // lesson / puzzle marks
  for (const mk of marks) {
    const s = mk.side, p = mk.p, pos = shownState().pos, n = p === 0 ? 0 : pos[s * 26 + p];
    if (p === 0) continue;
    const [x, y] = MP(ckXY(s, p, Math.max(0, n - 1), Math.max(1, n)));
    const d = document.createElement('div'); d.className = 'dst ' + (mk.cls || 'far'); d.style.left = U(x); d.style.top = U(y);
    if (mk.cls === 'blot') { d.style.borderColor = '#ff9b90'; d.style.boxShadow = '0 0 12px rgba(255,107,91,.6)'; d.style.animation = 'none'; }
    dstLayer.appendChild(d);
  }
  if (!selected || !canInteract()) return;
  const ds = destsFrom(selected.p);
  for (const [to, path] of ds) {
    const s = turn.side;
    if (to === 0) {
      const g = document.createElement('div'); g.className = 'trayglow';
      const top = s === view ? G.MID + 0.1 : G.TOP + 0.05, h = s === view ? G.BOT - G.MID - 0.15 : G.MID - G.TOP - 0.15;
      g.style.left = U(bgFlip() ? G.W - G.TX - G.TW + 0.05 : G.TX + 0.05); g.style.top = U(bgFlip() ? G.H - top - h : top); g.style.width = U(G.TW - 0.1); g.style.height = U(h); g.dataset.p = 0;
      dstLayer.appendChild(g); continue;
    }
    const n = turn.pos[s * 26 + to], oppHere = turn.pos[(1 - s) * 26 + 25 - to];
    const [x, y] = MP(ckXY(s, to, n, n + 1));
    const d = document.createElement('div'); d.className = 'dst' + (path.length > 1 ? ' far' : '') + (oppHere === 1 ? ' hitd' : '');
    d.style.left = U(x); d.style.top = U(y); d.dataset.p = to; dstLayer.appendChild(d);
    const vp = toV(s, to), gl = document.createElement('div'); gl.className = 'ptglow';
    const gtop = (vp >= 13) !== bgFlip();   // the point's triangle is at the top of the screen
    gl.style.left = U(MX(slotX(vp)) - 0.5); gl.style.top = U(gtop ? G.TOP : G.MID + 0.2); gl.style.height = U(G.MID - G.TOP - 0.2);
    gl.style.setProperty('--dir', gtop ? '0deg' : '180deg');
    glowLayer.appendChild(gl);
  }
}
// animate one checker step on the board (DOM of the position before the step is rendered)
async function animStep(p, s, from, to) {
  const el = topChecker(s, from);
  const q = p.slice(); const code = BG.apply(q, s, from, to); const hit = BG.mvHit(code);
  if (!el || !anim()) { if (hit) SFX.hit(); else if (to === 0) SFX.off(); else SFX.clack(); return q; }
  const u = uPx();
  const [x0, y0] = MP((() => { const n = p[s * 26 + from]; return ckXY(s, from, n - 1, n); })());
  let x1, y1;
  if (to === 0) { [x1, y1] = offXY(s, q[s * 26]); y1 += 0.125; }
  else { const n = q[s * 26 + to]; [x1, y1] = ckXY(s, to, n - 1, n); }
  [x1, y1] = MP([x1, y1]);
  el.classList.add('flying');
  const dx = (x1 - x0) * u, dy = (y1 - y0) * u, dist = Math.hypot(dx, dy);
  const dur = Math.min(420, 170 + dist * 0.55);
  const lift = Math.min(0.9 * u, dist * 0.18);
  await el.animate([
    { transform: 'translate(0,0) scale(1)' },
    { transform: `translate(${dx * 0.5}px,${dy * 0.5 - lift}px) scale(1.1)`, offset: 0.5 },
    { transform: `translate(${dx}px,${dy}px) scale(1)` }], { duration: dur, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'forwards' }).finished.catch(() => {});
  if (to === 0) SFX.off(); else SFX.clack();
  if (hit) {
    const o = 1 - s, victim = topChecker(o, 25 - to);
    if (victim) {
      const [bx, by] = MP(barXY(o, q[o * 26 + 25] - 1, q[o * 26 + 25]));
      const [vx, vy] = MP(ckXY(o, 25 - to, 0, 1));
      SFX.hit();
      await victim.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${(bx - vx) * u}px,${(by - vy) * u}px)` }], { duration: 300, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards' }).finished.catch(() => {});
    }
  }
  return q;
}
async function startTurn(side, dice, opts) {
  opts = opts || {};
  turn = { side, dice, left: dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : dice.slice(), steps: [], pos: curState().pos.slice(), start: curState().pos.slice() };
  selected = null; hintData = null; previewPlay = null;
  turn.plays = BG.genPlays(turn.start, side, dice[0], dice[1]);
  render(); renderInfo();
  const tok = busyToken, my = turn;
  if (lesson || puzzle) return;
  if (turn.plays.length === 1 && turn.plays[0].moves.length === 0) {
    toast(t('nomove'), 1500); turn.locked = true;
    await sleep(1500); if (tok !== busyToken || !turn || turn !== my) return;
    commitTurn(); return;
  }
  if (settings.forced && turn.plays.length === 1 && !isAI(side)) {
    turn.locked = true; renderButtons();
    toast(t('forced'), 900);
    await sleep(500); if (tok !== busyToken || !turn || turn !== my) return;
    await playMovesAnimated(turn.plays[0].moves);
    if (tok !== busyToken || !turn || turn !== my) return;
    turn.locked = false;
    commitTurn(); return;
  }
  maybeHint();
}
async function playMovesAnimated(moves) {
  for (const c of moves) {
    const from = BG.mvFrom(c), to = BG.mvTo(c);
    await doStep({ from, to, die: from === 25 ? 25 - to : from - to }, true);
  }
}
function dieFor(from, to) {
  // which remaining die realises this step (bear-offs may use a larger die)
  const d = from - to;
  if (turn.left.includes(d)) return d;
  const cand = turn.left.filter(v => v > d).sort((a, b) => a - b);
  return cand.length ? cand[0] : d;
}
async function doStep(st, animate) {
  const legal = legalNow().find(x => x.from === st.from && x.to === st.to);
  if (!legal) return false;
  const before = turn.pos;
  if (animate) await animStep(before, turn.side, st.from, st.to);
  else { const q = before.slice(); const c = BG.apply(q, turn.side, st.from, st.to); if (BG.mvHit(c)) SFX.hit(); else if (st.to === 0) SFX.off(); else SFX.clack(); }
  if (!turn || turn.pos !== before) return false;
  const q = before.slice(); const code = BG.apply(q, turn.side, st.from, st.to);
  turn.pos = q; turn.steps.push({ code, die: legal.die, from: st.from, to: st.to });
  const i = turn.left.indexOf(legal.die); turn.left.splice(i, 1);
  selected = null;
  render(); renderInfo();
  if (puzzle && puzzle.state === 'play') pzAfterStep();
  return true;
}
async function doPath(path, animateFirst) {
  turn.locked = true;
  for (let i = 0; i < path.length; i++) { if (!turn) return; await doStep(path[i], i > 0 || animateFirst); }
  if (turn) turn.locked = false;
  render();
  if (turn && legalNow().length === 0 && (lesson || puzzle) && (settings.autoConfirmSpecial)) commitTurn();
}
function undoStep() {
  if (!turn || !turn.steps.length || turn.locked) return false;
  turn.steps.pop();
  const q = turn.start.slice(); turn.left = turn.dice[0] === turn.dice[1] ? [turn.dice[0], turn.dice[0], turn.dice[0], turn.dice[0]] : turn.dice.slice();
  for (const s of turn.steps) { BG.apply(q, turn.side, s.from, s.to); turn.left.splice(turn.left.indexOf(s.die), 1); }
  turn.pos = q; selected = null; SFX.tick();
  render(); renderInfo();
  if (puzzle && puzzle.state === 'play') pzAfterStep();
  return true;
}
function commitTurn() {
  if (!turn) return;
  if (legalNow().length) return;
  const moves = turn.steps.map(s => s.code);
  // safety: the result must be one of the legal plays
  const k = BG.key(turn.pos);
  if (!turn.plays.some(x => BG.key(x.pos) === k)) { console.warn('illegal play rejected'); return; }
  if (inStudy()) { studyCommit(turn); return; }
  if (lesson && lesson.op) { if (window.OPH) OPH.submit(turn); return; }
  if (lesson && lesson.ramp) { rampSubmit(turn); return; }
  if (lesson) { lessonSubmit(turn); return; }
  if (puzzle) { puzzleSubmit(turn); return; }
  const tt = turn; turn = null; selected = null;
  const rateAt = settings.coach && !isAI(tt.side) && settings.mode !== 'watch' && settings.mode !== 'online' && tt.plays.length > 1 ? { g: curGA()[0], a: match.games[curGA()[0]].actions.length, nRolls: curState().nRolls } : null;
  pushAction({ t: 'r', d: tt.dice, m: moves });
  if (rateAt) coachRate(tt, moves, rateAt);
}
// ---- pointer interaction
// ---- forced landscape: when the page is CSS-rotated 90deg, map screen coordinates into the page's own frame
let ROT = false;
function lp(e) { return ROT ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]; }
function lrect(el) { const r = el.getBoundingClientRect(); return ROT ? { left: r.top, top: innerWidth - r.right, width: r.height, height: r.width } : r; }
function unitXY(e) { const r = lrect(frameEl), [x, y] = lp(e); return MP([(x - r.left) / r.width * G.W, (y - r.top) / r.height * G.H]); }   // (unturned board units)
function hitPoint(ux, uy) {
  // returns view point (1..24), 25 bar, 0 tray, or -1
  if (ux >= G.TX - 0.15 && ux <= G.TX + G.TW + 0.3) return 0;
  if (ux >= G.BX && ux < G.RX) return 25;
  if (uy < G.TOP - 0.3 || uy > G.BOT + 0.3) return -1;
  const top = uy < G.MID;
  if (ux >= G.LX && ux < G.BX) { const col = Math.floor(ux - G.LX); return top ? 13 + col : 12 - col; }
  if (ux >= G.RX && ux < G.RE) { const col = Math.floor(ux - G.RX); return top ? 19 + col : 6 - col; }
  return -1;
}
let drag = null;
frameEl.addEventListener('pointerdown', e => {
  ctx();
  if (e.button !== undefined && e.button !== 0) return;
  if (!canInteract()) { if (inStudy()) return; if (reviewing && !lesson && !puzzle && isPlayingMatch()) rsOpen(); return; }
  const [ux, uy] = unitXY(e), vp = hitPoint(ux, uy);
  if (vp < 0) { selected = null; render(); return; }
  const s = turn.side, p = vp === 0 ? 0 : fromV(s, vp);
  const steps = legalNow();
  // clicking a destination of the current selection
  if (selected) {
    const ds = destsFrom(selected.p);
    if (ds.has(p) && p !== selected.p) { const path = ds.get(p); selected = null; doPath(path, true); e.preventDefault(); return; }
  }
  if (p !== 0 && steps.some(x => x.from === p)) {
    const el = topChecker(s, p);
    drag = { s, p, el, x: lp(e)[0], y: lp(e)[1], moved: false, pid: e.pointerId, wasSel: selected && selected.p === p };
    selected = { s, p }; render();
    drag.el = topChecker(s, p);
    try { frameEl.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
    return;
  }
  selected = null; render();
});
frameEl.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pid) return;
  const [ex, ey] = lp(e), dx = ex - drag.x, dy = ey - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) > 6) { drag.moved = true; if (drag.el) drag.el.classList.add('drag'); }
  if (drag.moved && drag.el) drag.el.style.transform = `translate(${dx}px,${dy}px) scale(1.08)`;
});
const endDrag = e => {
  if (!drag || (e && e.pointerId !== drag.pid)) return;
  const d = drag; drag = null;
  try { frameEl.releasePointerCapture(d.pid); } catch (_) {}
  if (!turn) return;
  if (d.moved) {
    const [ux, uy] = unitXY(e), vp = hitPoint(ux, uy), p = vp < 0 ? -1 : vp === 0 ? 0 : fromV(d.s, vp);
    const ds = destsFrom(d.p);
    if (p >= 0 && ds.has(p) && p !== d.p) { selected = null; render(); doPath(ds.get(p), false).then(() => {}); const path = ds.get(p); if (path.length === 1) {} return; }
    selected = { s: d.s, p: d.p }; render(); return;
  }
  // click on a source: single destination -> move at once
  const ds = destsFrom(d.p);
  if (ds.size === 1) { const path = [...ds.values()][0]; selected = null; doPath(path, true); return; }
  if (d.wasSel) { selected = null; render(); }
};
frameEl.addEventListener('pointerup', endDrag);
frameEl.addEventListener('pointercancel', e => { if (drag) { drag = null; render(); } });
// Phone landscape: the board lets vertical swipes scroll the page (touch-action: pan-y), except while a checker is
// being dragged — then the first touchmove is cancelled so the drag keeps the gesture.
frameEl.addEventListener('touchmove', e => { if (drag && e.cancelable) e.preventDefault(); }, { passive: false });
// Rotated page (CSS-rotated body): native scrolling cannot follow the rotated axis, so swipes are turned into
// scrolling of the nearest scrollable element (or the page) in the page's own frame, with a little momentum.
(() => {
  let sc = null, last = null, vy = 0, moved = false, raf = 0, start = null;
  const scroller = el => {
    for (; el && el !== document.body; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) return el;
    }
    return document.body;
  };
  addEventListener('touchstart', e => {
    cancelAnimationFrame(raf);
    if (!ROT || e.touches.length !== 1) { sc = null; return; }
    const t = e.touches[0]; sc = scroller(e.target); last = lp(t); start = last; vy = 0; moved = false;
  }, { passive: true, capture: true });
  addEventListener('touchmove', e => {
    if (!ROT || !sc || e.touches.length !== 1) return;
    if (drag) { sc = null; return; }                       // a checker drag owns this gesture
    const p = lp(e.touches[0]), dy = p[1] - last[1];
    if (!moved) { const tx = Math.abs(p[0] - start[0]), ty = Math.abs(p[1] - start[1]); if (ty < 6 || ty < tx) return; moved = true; }
    if (e.cancelable) e.preventDefault();
    sc.scrollTop -= dy; vy = 0.8 * vy + 0.2 * dy; last = p;
  }, { passive: false, capture: true });
  addEventListener('touchend', () => {
    if (!ROT || !sc || !moved) { sc = null; return; }
    const el = sc; sc = null;
    const step = () => { if (Math.abs(vy) < 0.4) return; el.scrollTop -= vy; vy *= 0.94; raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }, { capture: true });
})();

// ====================================================================== on-board buttons
function setButtons(list, side, own) {
  // list: [{id, label, cls, fn}]; own: place them in the half where this side's dice appear
  bbtns.innerHTML = '';
  if (!list.length) { bbtns.style.display = 'none'; return; }
  bbtns.style.display = '';
  const right = own ? side === view : side !== view;
  const x = right ? G.RX + 3 : G.LX + 3;
  bbtns.style.left = U(MX(x)); bbtns.style.top = U(G.MID);
  for (const b of list) {
    const el = document.createElement('button'); el.className = 'bbtn ' + (b.cls || ''); el.textContent = b.label; el.id = 'bb-' + b.id;
    el.addEventListener('pointerdown', ev => ev.stopPropagation());
    el.addEventListener('click', ev => { ev.stopPropagation(); ctx(); b.fn(); });
    bbtns.appendChild(el);
  }
}
function renderButtons() {
  renderStatusBox();
  if (!match) { setButtons([]); return; }
  if (lesson || puzzle || inStudy()) {
    if (turn && canInteract()) {
      const b = [];
      if (turn.steps.length) b.push({ id: 'undo', label: t('bb.undo'), fn: undoStep });
      if (!legalNow().length) b.push({ id: 'confirm', label: t('bb.confirm'), cls: 'go', fn: commitTurn });
      setButtons(b, turn.side);
    } else setButtons([]);
    return;
  }
  if (reviewing || !isLatest()) { setButtons([]); return; }
  const [g] = curGA(); const st = stateAt(g, match.games[g].actions.length);
  if (st.over) {
    if (settings.mode === 'watch' || settings.mode === 'online' || matchOver()) { setButtons([]); return; }
    setButtons([{ id: 'next', label: match.len ? t('bb.nextGame') : t('bb.again'), cls: 'go', fn: nextGame }], view);
    return;
  }
  if (turn) {
    if (!canInteract()) { setButtons([]); return; }
    const b = [];
    if (turn.steps.length) b.push({ id: 'undo', label: t('bb.undo'), fn: undoStep });
    if (!legalNow().length) b.push({ id: 'confirm', label: t('bb.confirm'), cls: 'go', fn: commitTurn });
    setButtons(b, turn.side); return;
  }
  if (thinking >= 0 || busyRolling) { setButtons([]); return; }
  if (settings.mode === 'online' && window.olCanAct && !olCanAct()) { setButtons([]); return; }
  if (st.offered) {
    if (isAI(st.turn)) { setButtons([]); return; }
    setButtons([{ id: 'take', label: t('bb.take'), cls: 'go', fn: () => cubeAnswer(true) }, { id: 'pass', label: t('bb.pass'), cls: 'red', fn: () => cubeAnswer(false) }], st.turn, true);
    return;
  }
  if (st.nRolls === 0) { setButtons([]); return; }
  const s = st.turn;
  if (isAI(s)) { setButtons([]); return; }
  const b = [];
  if (BG.cubeAvailable(st, ctxFor(g, s), s)) b.push({ id: 'double', label: t('bb.double'), fn: humanDouble });
  b.push({ id: 'roll', label: t('bb.roll'), cls: 'go', fn: humanRoll });
  setButtons(b, s, true);
}

// ====================================================================== game flow
let busyRolling = false;
function pushAction(a) {
  if (settings.mode === 'online' && window.olPush) { olPush(a); return; }
  const [g] = curGA();
  match.games[g].actions.push(a);
  cur = latestIdx(); reviewing = false;
  save();
  afterAction();
}
function afterAction() {
  hintData = null; previewPlay = null; extraArrows = [];
  render(); renderInfo();
  analyzeCurrent();
  drive();
}
async function drive() {
  if (inStudy()) { renderButtons(); return; }
  if (settings.mode === 'online') { if (window.olDrive) olDrive(); else renderButtons(); return; }
  const tok = ++busyToken;
  if (!match || lesson || puzzle || reviewing || wpPaused || !isLatest()) { renderButtons(); return; }
  const [g] = curGA(); const gm = match.games[g];
  const st = stateAt(g, gm.actions.length);
  if (st.over) { onGameOver(g); return; }
  if (turn) { renderButtons(); return; }
  if (st.offered) {
    const taker = st.turn;
    if (isAI(taker)) {
      thinking = taker; renderInfo(); renderButtons();
      const r = await request('ai', { type: 'take', pos: st.pos, side: st.doubler, level: levelFor(taker), ctx: ctxFor(g, st.doubler) });
      await sleep(settings.mode === 'watch' ? 700 : 500);
      if (tok !== busyToken || !r) { if (tok === busyToken) { thinking = -1; renderInfo(); } return; }
      thinking = -1;
      toast(r.take ? t('toast.takes', { c: pname(taker) }) : t('toast.passes', { c: pname(taker) }), 1300);
      SFX.cube();
      pushAction({ t: r.take ? 'k' : 'p' });
    } else { renderButtons(); maybeHint(); }
    return;
  }
  if (st.nRolls === 0) {
    await sleep(anim() ? 350 : 50); if (tok !== busyToken) return;
    await doRoll(g, true); return;
  }
  const s = st.turn;
  if (isAI(s)) {
    thinking = s; renderInfo(); renderButtons();
    if (BG.cubeAvailable(st, ctxFor(g, s), s)) {
      const r = await request('ai', { type: 'cube', pos: st.pos, side: s, level: levelFor(s), ctx: ctxFor(g, s) });
      if (tok !== busyToken || !r) return;
      if (r.double) {
        await sleep(350); if (tok !== busyToken) return;
        thinking = -1; SFX.cube(); toast(t('toast.doubles', { c: pname(s), n: st.cube * 2 }), 1400);
        pushAction({ t: 'd' }); return;
      }
    }
    thinking = -1;
    if (settings.mode === 'watch') { await sleep(250); if (tok !== busyToken) return; }   // AIの着手は即時（観戦だけ間を取る）
    await doRoll(g, false); return;
  }
  // human
  renderButtons(); maybeHint();
  if (settings.autoRoll && !BG.cubeAvailable(st, ctxFor(g, s), s)) { await sleep(anim() ? 380 : 60); if (tok !== busyToken) return; humanRoll(); }
}
async function doRoll(g, opening) {
  const tok = busyToken;
  const gm = match.games[g];
  const k = gm.actions.filter(a => a.t === 'r').length;
  const dice = stream(g).get(k);
  const st = stateAt(g, gm.actions.length);
  const s = opening ? (dice[0] > dice[1] ? 0 : 1) : st.turn;
  busyRolling = true; renderButtons();
  await rollAnim(s, dice, opening);
  if (tok !== busyToken) { busyRolling = false; return; }
  if (opening) {
    const rp = restPose && restPose.opening ? restPose.pos : null;
    diceLayer.innerHTML = rp ? rp.map((r, i) => dieHTML(i, dice[i], r.x, r.y, false, 0, r.yaw)).join('')
      : dieHTML(0, dice[0], 0 === view ? G.RX + 3 : G.LX + 3, G.MID) + dieHTML(1, dice[1], 1 === view ? G.RX + 3 : G.LX + 3, G.MID);
    toast(t('toast.opening', { c: pname(s), a: dice[0], b: dice[1] }), 1300);
    await sleep(anim() ? 1100 : 400);
    if (tok !== busyToken) { busyRolling = false; return; }
  }
  busyRolling = false;
  if (isAI(s)) {
    renderDice(s, dice, dice[0] === dice[1] ? 0 : [false, false]);
    thinking = s; renderInfo();
    const t0 = Date.now();
    const r = await request('ai', { type: 'move', pos: st.pos, side: s, dice, level: levelFor(s), cfg: proCfg(s), tag: match.seed + g + ':' + k });
    if (tok !== busyToken || !r) { if (tok === busyToken) { thinking = -1; renderInfo(); } return; }
    const wait = (settings.mode === 'watch' ? 500 : 0) - (Date.now() - t0);   // AIの着手は即時：さいころはもう止まっている（観戦だけ間を取る）
    if (wait > 0) await sleep(wait);
    if (tok !== busyToken) return;
    thinking = -1;
    // animate the AI's moves
    turn = { side: s, dice, left: dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : dice.slice(), steps: [], pos: st.pos.slice(), start: st.pos.slice(), locked: true, ai: true };
    turn.plays = BG.genPlays(st.pos, s, dice[0], dice[1]);
    render(); renderInfo();
    if (!r.moves.length) { toast(t('toast.dance', { c: pname(s) }), 1100); await sleep(1100); }
    for (const c of r.moves) {
      if (tok !== busyToken || !turn) return;
      const from = BG.mvFrom(c), to = BG.mvTo(c);
      const q = await animStep(turn.pos, s, from, to);
      if (tok !== busyToken || !turn) return;
      turn.pos = q; turn.steps.push({ code: c, from, to, die: dieFor(from, to) });
      const i = turn.left.indexOf(turn.steps[turn.steps.length - 1].die); if (i >= 0) turn.left.splice(i, 1); else turn.left.pop();
      render();
      await sleep(anim() ? 120 : 10);
    }
    await sleep(settings.mode === 'watch' ? 350 : 200);
    if (tok !== busyToken) return;
    turn = null;
    pushAction({ t: 'r', d: dice, m: r.moves });
    return;
  }
  startTurn(s, dice);
}
function humanRoll() {
  if (!match || turn || busyRolling) return;
  if (settings.mode === 'online') { if (window.olRoll) olRoll(); return; }
  const [g] = curGA(); const st = stateAt(g, match.games[g].actions.length);
  if (st.over || st.offered || isAI(st.turn) || st.nRolls === 0) return;
  hintData = null;
  busyToken++;
  doRoll(g, false);
}
function humanDouble() {
  const [g] = curGA(); const st = stateAt(g, match.games[g].actions.length);
  if (turn || !BG.cubeAvailable(st, ctxFor(g, st.turn), st.turn)) return;
  SFX.cube();
  pushAction({ t: 'd' });
}
function cubeAnswer(take) {
  const [g] = curGA(); const st = stateAt(g, match.games[g].actions.length);
  if (!st.offered || isAI(st.turn)) return;
  SFX.cube();
  if (settings.coach && settings.mode !== 'watch' && settings.mode !== 'online') coachCube(g, st, take);
  pushAction({ t: take ? 'k' : 'p' });
}
function onGameOver(g) {
  const key = g + ':' + match.games[g].actions.length;
  renderButtons(); renderInfo();
  if (gameOverShown.has(key)) return;
  gameOverShown.add(key);
  const st = stateAt(g, match.games[g].actions.length), sc = scoreAfter(g);
  const mOver = matchOver();
  const youWin = settings.mode === 'ai' && st.winner === humanSide;
  const aiWin = settings.mode === 'ai' && st.winner !== humanSide;
  SFX.chime(!aiWin);
  const kindTxt = st.dropped ? t('res.drop') : st.kind >= 3 ? t('res.bg') : st.kind === 2 ? t('res.gammon') : st.resigned ? t('res.resign') : t('res.single');
  if (settings.mode === 'watch' && !mOver && match.len) {
    toast(t('res.pWinPts', { c: pname(st.winner), n: st.points }) + ' · ' + kindTxt, 2200);
    setTimeout(() => { if (match && !wpPaused && isLatest() && !lesson && !puzzle && stateAt(match.games.length - 1, match.games[match.games.length - 1].actions.length).over && !matchOver()) nextGame(); }, 2600);
    return;
  }
  const rtX = match.rt ? rtSettle(st) : null;
  recordGame(g, st);
  if (youWin || settings.mode === 'pvp') confetti();
  $('#resultDisc').innerHTML = `<span class="pdisc p${st.winner}"></span>`;
  let title;
  if (mOver) title = youWin ? t('res.youMatch') : aiWin ? t('res.aiMatch') : t('res.pMatch', { c: pname(st.winner) });
  else title = youWin ? t('res.youWin') : aiWin ? t('res.aiWin') : t('res.pWin', { c: pname(st.winner) });
  $('#resultTitle').textContent = title;
  let sub = t('res.points', { n: st.points, k: kindTxt });
  if (match.len) sub += '<br>' + t('res.score', { a: sc[0], b: sc[1], n: match.len, c0: pname(0), c1: pname(1) });
  else if (match.games.length > 1) sub += '<br>' + t('res.total', { a: sc[0], b: sc[1], c0: pname(0), c1: pname(1) });
  if (settings.mode === 'ai') { const lv = match.rt ? match.rt.lv : settings.level; sub += '<br>' + t('res.vs', { name: LV(lv), lv }); }
  if (rtX) sub += `<br><b>${esc(t('ng.rated'))}</b>　R ${rtX.old} → <b>R ${rtX.now}</b>（${rtD(rtX.d)}）`;
  sub += `<br><span style="font-size:12px;color:var(--dim)">${t('res.seed')}</span> <code>${match.seed}</code>`;
  $('#resultSub').innerHTML = sub;
  $('#btnAgain').textContent = match.rt ? t('rt.start') : mOver || !match.len ? (match.len ? t('res.again') : t('bb.again')) : t('bb.nextGame');
  setTimeout(() => { if (isLatest()) showOverlay('#resultOverlay'); }, 900);
}
// 勝敗記録 (shared/record.js): each finished game against the AI (online matches: online-ui.js finishOnline)
function recordGame(g, st) {
  if (!window.GameRecord || settings.mode !== 'ai' || settings.rsNoRec || lesson || puzzle || !match) return;
  const acts = match.games[g].actions;
  if (st.resigned && !acts.some((a, i) => a.t === 'r' && actorOf(g, i) === humanSide)) return;   // resigned before playing a move
  const why = st.dropped ? t('res.drop') : st.kind >= 3 ? t('res.bg') : st.kind === 2 ? t('res.gammon') : st.resigned ? t('res.resign') : t('res.single');
  const lvR = match.rt ? match.rt.lv : settings.level;
  GameRecord.add({ mode: match.rt ? 'rated' : 'ai', res: st.winner === humanSide ? 'w' : 'l', side: humanSide, opp: 'AI Lv.' + lvR + ' ' + LV(lvR) + proTag(1 - humanSide), key: match.rt ? 'rt:' + match.rt.lv : (proFor(1 - humanSide) ? 'ai:pro' : 'ai:') + lvR, n: acts.filter(a => a.t === 'r').length, why: why + ' · ' + st.points + t('pt') });
}
function nextGame() {
  hideOverlay('#resultOverlay');
  if (!match) return;
  if (match.rt) { rtStart(); return; }   // (after a rated game: the next rated game)
  const g = match.games.length - 1, st = stateAt(g, match.games[g].actions.length);
  if (!st.over) return;
  if (matchOver()) { startNewMatch(); return; }
  const sc = scoreAfter(g), len = match.len;
  const crawUsed = match.games.some(x => x.crawford);
  const craw = len > 0 && !crawUsed && (sc[0] === len - 1 || sc[1] === len - 1);
  match.games.push({ actions: [], start: sc, crawford: craw });
  cur = latestIdx(); reviewing = false; turn = null;
  if (craw) setTimeout(() => toast(t('toast.crawford'), 1800), 300);
  save(); updateCommit(); afterAction();
}
// ====================================================================== rated games against the AI (2026-11-15)
// One single game without the cube (as the online rated game g1) against a level picked near your rating; no taking back,
// hints, evaluation or coach. The first 3 games place you (shared/placement.js). The store is shared with the 3D table
// (atlas/app.js RTG.backgammon). The levels' ratings: tools/ladder.js (adjacent levels, the same dice with seats swapped).
const RT_STORE = STORE + '-rated', RT_START = 1000;
const RT_LV = window.BG_RT_LV;   // (= rt-levels.js: index = level 1..10)
function rtLoad() {
  let s = null; try { s = JSON.parse(localStorage.getItem(RT_STORE) || 'null'); } catch (e) {}
  if (!s || typeof s.r !== 'number' || !isFinite(s.r)) s = { r: RT_START, n: 0, w: 0, l: 0, d: 0, hist: [] };
  if (!Array.isArray(s.hist)) s.hist = [];
  return s;
}
function rtStore(s) { try { localStorage.setItem(RT_STORE, JSON.stringify(s)); } catch (e) {} }
const RT_MAXLV = 10, rtD = d => (d >= 0 ? '+' : '−') + Math.abs(d);
function rtRank(r) { let k = 0; for (let i = 1; i <= RT_MAXLV; i++) if (r >= RT_LV[i] - 50) k = i; return k ? 'Lv.' + k + ' ' + LV(k) : t('rt.below'); }
function rtPick(r) {
  { const S0 = rtLoad(); if (window.Placement && Placement.on(S0)) { const x = Placement.pick(S0, RT_LV.map((v, i) => [i, v]).slice(1)); if (x) return Object.assign({ tag: 'even' }, x); } }
  const u = Math.random(), v = Math.random(), off = u < 0.1 ? 150 + v * 150 : u < 0.2 ? -(150 + v * 150) : (v * 2 - 1) * 100, target = r + off;
  let lv = 1; for (let i = 1; i <= RT_MAXLV; i++) if (Math.abs(RT_LV[i] - target) < Math.abs(RT_LV[lv] - target)) lv = i;
  const diff = RT_LV[lv] - r;
  return { lv, or: RT_LV[lv], tag: diff > 150 ? 'up' : diff < -150 ? 'down' : 'even' };
}
function rtLive() {
  if (!match || !match.rt || match.rt.done || lesson || puzzle || settings.mode !== 'ai') return false;
  const g = match.games.length - 1; return !stateAt(g, match.games[g].actions.length).over;
}
function rtRestore() { const R = match && match.rt; if (R && R.prev) { Object.assign(settings, R.prev); R.prev = null; save(); } }
function rtSettle(st) {   // once per game: the game id stays in the history, so a reload never counts twice
  const R = match && match.rt; if (!R || !st || !st.over) return null;
  if (R.done) return R.done;
  const S = rtLoad(), prev = S.hist.find(h => h.id === R.id);
  if (prev) { R.done = { old: prev.r - prev.d, now: prev.r, d: prev.d }; rtRestore(); return R.done; }
  const sc = st.winner === humanSide ? 1 : 0, old = S.r, pl = window.Placement && Placement.on(S) ? Placement.record(S, R.or, sc) : null;
  const K = S.n < 10 ? 48 : 24, Ex = 1 / (1 + Math.pow(10, (R.or - old) / 400)), now = pl ? pl.r : Math.max(0, Math.round(old + K * (sc - Ex)));
  S.r = now; S.n++; if (sc === 1) S.w++; else S.l++;
  S.hist.push({ id: R.id, t: Date.now(), lv: R.lv, or: R.or, s: sc, d: now - old, r: now, why: st.resigned ? 'resign' : st.kind >= 2 ? 'gammon' : '', pl: pl ? pl.k : undefined });
  if (S.hist.length > 100) S.hist = S.hist.slice(-100);
  rtStore(S); R.done = { old, now, d: now - old }; rtRestore();
  if (pl && pl.final && window.Placement) Placement.reveal(S, rtRank(now));
  save(); return R.done;
}
function rtStart() {
  if (window.Placement && Placement.gate(rtLoad(), rtStore, () => rtStart())) return;
  const S = rtLoad(), pk = rtPick(S.r);
  exitSpecial(); hideOverlay('#resultOverlay');
  const keep = match && match.rt && match.rt.prev;   // (rated after rated: the player's own settings are still the ones kept)
  const prev = keep || { level: settings.level, color: settings.color, matchLen: settings.matchLen, cube: settings.cube, eval: settings.eval, hint: settings.hint, coach: settings.coach };
  Object.assign(settings, { mode: 'ai', level: pk.lv, color: 2, matchLen: 0, cube: false, eval: false, hint: false, coach: false });
  hintData = null; previewPlay = null;
  startNewMatch();
  match.rt = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), lv: pk.lv, or: pk.or, my: S.r, prev };
  save(); renderInfo();
  toast(t('rt.vs', { lv: 'Lv.' + pk.lv + ' ' + LV(pk.lv), r: pk.or, tag: t('rt.' + pk.tag) }), 4000);
}
function rtForfeit() {   // leaving a rated game before its end = a loss
  if (!rtLive()) return null;
  const g = match.games.length - 1;
  busyToken++; cancelWorker('ai'); thinking = -1; busyRolling = false; stopPlay(); turn = null;
  match.games[g].actions.push({ t: 'x', w: 1 - humanSide, n: 1 });
  const st = stateAt(g, match.games[g].actions.length), x = rtSettle(st);
  gameOverShown.add(g + ':' + match.games[g].actions.length); recordGame(g, st); save();
  if (x) toast(t('rt.abandoned', { o: x.old, n: x.now, d: rtD(x.d) }), 3200);
  return x;
}
function rtStatsHtml() {
  const S = rtLoad(), h = S.hist.slice(-10).reverse(), P = window.Placement;
  let html = `<p style="font-size:13px;color:var(--muted);line-height:1.7;margin:0 0 8px">${esc(t('rt.desc'))}</p><div class="rt-card"><div class="rt-head"><span class="rt-lbl">${t('rt.title')}</span><b class="rt-r">R ${S.r}</b><span class="rt-rank">${esc(rtRank(S.r))}</span>${P && P.on(S) ? P.badge(S) : S.n < 10 ? `<span class="rt-prov">${t('rt.prov')}</span>` : ''}</div>`;
  html += `<div class="rt-rec">${S.n ? t('rt.rec', { n: S.n, w: S.w, l: S.l, d: S.d }) : t('rt.none')}</div>`;
  if (P) html += P.note(S);
  if (h.length) html += `<div class="rt-lbl2">${t('rt.recent')}</div><div class="rt-hist">` + h.map(x => { const c = x.s === 1 ? 'w' : 'l'; return `<span class="rt-chip ${c}" title="Lv.${x.lv} · R${x.or}"><i>${t('rt.' + c.toUpperCase())}</i><b>${rtD(x.d)}</b></span>`; }).join('') + '</div>';
  return html + (window.Placement ? Placement.resetBtn({ key: RT_STORE, start: RT_START, html: rtStatsHtml, live: rtLive }) : '') + '</div>';   // (レートのリセット 2026-12-09)
}
// buttons that leave a rated game in progress ask first (the game is then lost)
const RT_GUARD = '#btnNew, #btnLesson, #btnPuzzle, #btnStart';
let rtPass = false;
document.addEventListener('click', e => {
  if (rtPass || !rtLive()) return;
  const b = e.target.closest && e.target.closest(RT_GUARD); if (!b || b.disabled) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const go = () => { rtPass = true; try { b.click(); } finally { rtPass = false; } };
  Resign.confirm({ lang: LANG, question: t('ng.rated'), note: t('rt.abandonQ') }).then(ok => { if (ok && rtForfeit()) { renderInfo(); go(); } });
}, true);
function startNewMatch() {
  restPose = null; wpPaused = false; settings.rsNoRec = false;
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); thinking = -1;
  if (settings.mode === 'ai') humanSide = settings.color === 2 ? (Math.random() < 0.5 ? 0 : 1) : settings.color;
  view = settings.mode === 'ai' ? humanSide : 0;
  const seed = (pendingSeed || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24);
  pendingSeed = '';
  match = newMatch(seed || null, settings.matchLen, settings.cube);
  cur = 0; reviewing = false; turn = null; evals = new Map(); gameOverShown = new Set(); rv = null; rvOpen = false;
  hideOverlay('#resultOverlay');
  save(); updateCommit(); afterAction();
}
let pendingSeed = '';
function updateCommit() { commitHash = match ? BG.sha256('bg2|' + match.seed).slice(0, 16) : ''; }

// ====================================================================== undo / navigation
// ====================================================================== resign (common 投了 button)
// Resigning ends the current game as a loss: vs AI you lose, in a 2-player game the side to move resigns. The winner
// gets the game's value: a single game, or the gammon / backgammon when it is already obvious (the winner is bearing
// off and the loser has borne off nothing), times the cube. In a match the next game then follows as usual.
function canResign() {
  if (inStudy()) return false;
  if (settings.mode === 'online') return !!(window.olLive && olLive());
  if (!match || lesson || puzzle || settings.mode === 'watch') return false;
  const g = match.games.length - 1;
  return !stateAt(g, match.games[g].actions.length).over;
}
function resignValue(st, w) {
  const p = st.pos, l = 1 - w;
  return p[l * 26] === 0 && p[w * 26] > 0 && BG.allHome(p, w) ? BG.winKind(p, w) : 1;
}
function resignGame() {
  if (!canResign() || settings.mode === 'online') return;
  const g = match.games.length - 1, st = stateAt(g, match.games[g].actions.length);
  const toMove = turn ? turn.side : st.turn >= 0 ? st.turn : view;
  const loser = settings.mode === 'ai' ? humanSide : toMove, w = 1 - loser;
  busyToken++; cancelWorker('ai'); thinking = -1; busyRolling = false; stopPlay();
  turn = null; selected = null; hintData = null; previewPlay = null; extraArrows = [];
  cur = latestIdx(); reviewing = false;
  pushAction({ t: 'x', w, n: resignValue(st, w) });
}
function resignClick() { if (canResign()) Resign.confirm({ lang: LANG }).then(ok => { if (ok) resignGame(); }); }
$('#btnResign').innerHTML = Resign.icon + '<span></span>';
$('#btnResign').onclick = () => resignClick();
function canUndo() {
  if (inStudy()) return !!(turn && turn.steps.length && !turn.locked);
  if (!match || settings.mode === 'watch') return false;
  if (lesson || puzzle) return !!(turn && turn.steps.length);
  if (turn && turn.steps.length && canInteract()) return true;
  if (reviewing || settings.mode === 'online' || rtLive()) return false;   // (rated: no taking back — only this turn's own steps, above)
  const [g] = curGA(); const acts = match.games[g].actions;
  if (settings.mode === 'pvp') return acts.length > 0;
  // vs AI: some action by the human in this game
  return lastHumanAction(g) >= 0;
}
function actorOf(g, i) {
  const st = stateAt(g, i), a = match.games[g].actions[i];
  if (a.t === 'r') return st.nRolls === 0 ? (a.d[0] > a.d[1] ? 0 : 1) : st.turn;
  return st.turn;
}
function lastHumanAction(g) {
  const acts = match.games[g].actions;
  for (let i = acts.length - 1; i >= 0; i--) if (actorOf(g, i) === humanSide && !(acts[i].t === 'r' && stateAt(g, i).nRolls === 0 && false)) return i;
  return -1;
}
// AI同士 (watch): the 待った button is 停止 / 再開 (shared/watchpause.js); Ctrl+Z toggles it too
var wpPaused = false;
function wpActive() { return settings.mode === 'watch' && !!match && !lesson && !puzzle && !inStudy(); }
function wpOver() { const g = match.games.length - 1; return stateAt(g, match.games[g].actions.length).over && (!match.len || matchOver()); }
function wpRender() {
  if (settings.mode !== 'watch') wpPaused = false;
  const over = wpActive() && wpOver(), on = wpActive() && (!over || cur < latestIdx()), b = $('#btnUndo');   // a finished game / match can be continued from an earlier position
  if (window.WatchPause) WatchPause.set(b, on ? (wpPaused || over ? 'resume' : 'pause') : null, LANG);
  if (on) b.disabled = false;
}
function wpToggle() {
  if (!wpActive()) return;
  const over = wpOver(), back = cur < latestIdx();
  if (over && !back) return;
  if (!wpPaused && !over) {
    wpPaused = true; busyToken++; cancelWorker('ai'); thinking = -1; busyRolling = false;
    if (turn && turn.ai) turn = null;   // an AI move being animated is dropped (it was not pushed yet); resuming plays it again
    render(); renderInfo(); renderButtons(); return;
  }
  if (back && window.WatchPause) {   // an earlier position is shown: ask where to resume from (n = later turns / cube actions, over every later game of the match)
    stopPlay();
    const g = curGA()[0];
    WatchPause.ask({ lang: LANG, n: latestIdx() - cur - (match.games.length - 1 - g), latest: over ? null : wpLatest, here: wpHere });
    return;
  }
  wpLatest();
}
function wpLatest() {   // resume from the latest position
  wpPaused = false; stopPlay(); cur = latestIdx(); reviewing = false; turn = null; hintData = null;
  const g = match.games.length - 1;
  if (stateAt(g, match.games[g].actions.length).over) { nextGame(); return; }   // paused between two games of a match
  afterAction();
}
function wpHere() {   // resume from the shown position: every action is a whole turn (roll + move) or a cube action, so any position is a turn boundary;
  // the later actions and games of the match, their evals and results are dropped; the dice come from the seed (roll k of game g), so the same dice follow
  if (!wpActive() || cur >= latestIdx()) { wpLatest(); return; }
  const [g, a] = curGA();
  wpPaused = false; stopPlay(); busyToken++; cancelWorker('ai'); thinking = -1; busyRolling = false;
  match.games = match.games.slice(0, g + 1);
  match.games[g].actions = match.games[g].actions.slice(0, a);
  for (const k of [...evals.keys()]) { const [kg, ka] = k.split(':').map(Number); if (kg > g || (kg === g && ka > a)) evals.delete(k); }
  gameOverShown = new Set([...gameOverShown].filter(k => +k.split(':')[0] < g));
  turn = null; reviewing = false; cur = latestIdx(); hintData = null; selected = null; previewPlay = null; extraArrows = [];
  hideOverlay('#resultOverlay');
  save(); afterAction();
}
function undo() {
  if (wpActive()) { wpToggle(); return; }
  if (!canUndo()) return;
  if (turn && turn.steps.length && canInteract()) { undoStep(); return; }
  if (lesson || puzzle || settings.mode === 'online') return;
  busyToken++; cancelWorker('ai'); thinking = -1;
  const [g] = curGA(); const acts = match.games[g].actions;
  let i = settings.mode === 'pvp' ? acts.length - 1 : lastHumanAction(g);
  if (i < 0) return;
  const removed = acts[i];
  const side = actorOf(g, i);
  match.games[g].actions = acts.slice(0, i);
  gameOverShown.forEach(k => { if (k.startsWith(g + ':')) gameOverShown.delete(k); });
  cur = latestIdx(); reviewing = false; turn = null; hintData = null;
  hideOverlay('#resultOverlay');
  save();
  // undoing a roll gives the same dice back (they come from the seed), so resume that turn at once
  if (removed.t === 'r' && i > 0) { render(); renderInfo(); analyzeCurrent(); busyToken++; startTurn(side, removed.d); renderButtons(); return; }
  afterAction();
}
function viewAt(i) {
  if (lesson || puzzle || !match) return;
  i = Math.max(0, Math.min(latestIdx(), i));
  if (study && studyDrop() && i === cur) { busyToken++; render(); renderInfo(); analyzeCurrent(); if (!reviewing) { if (turn) { renderButtons(); maybeHint(); } else drive(); } return; }
  if (i === cur && !(turn && i === latestIdx() && reviewing)) return;
  busyToken++; cancelWorker('ai'); thinking = -1;
  if (turn && !turn.ai) { turn.steps = []; turn.pos = turn.start.slice(); turn.left = turn.dice[0] === turn.dice[1] ? [turn.dice[0], turn.dice[0], turn.dice[0], turn.dice[0]] : turn.dice.slice(); }
  if (turn && turn.ai) turn = null;
  cur = i; reviewing = i !== latestIdx(); selected = null; hintData = null; previewPlay = null; extraArrows = [];
  render(); renderInfo(); analyzeCurrent();
  if (!reviewing) { if (turn) { renderButtons(); maybeHint(); } else drive(); }
}
function resumeHere() {
  if (!reviewing || settings.mode === 'online') return;
  const [g, a] = curGA();
  match.games = match.games.slice(0, g + 1);
  match.games[g].actions = match.games[g].actions.slice(0, a);
  gameOverShown = new Set([...gameOverShown].filter(k => +k.split(':')[0] < g));
  turn = null; reviewing = false; cur = latestIdx();
  if (settings.mode === 'watch') settings.mode = 'pvp';
  save(); afterAction();
}
function isPlayingMatch() { return !!match; }


// one-line status box (phone landscape header): whose turn / what to do, the last move, the game result
function statusText(st) {
  if (lesson) return `${$('#lsStep').textContent} · ${$('#lsTitle').textContent}`;
  if (puzzle) return $('#pzStep').textContent;
  if (!match) return '';
  const name = s => settings.mode === 'online' && window.olShortName ? olShortName(s) : isAI(s) ? `${AIW()} Lv${levelFor(s)}` : settings.mode === 'pvp' ? pname(s) : t('you');
  if (st.over) return `${name(st.winner)} ${t('st.win', { n: st.points })}`;
  let last = '';
  if (st.lastMoves && st.lastSide >= 0) last = `${name(st.lastSide)}: ${st.lastMoves.length ? BG.notation(st.lastMoves) : t('nomove')}`;
  let now = '';
  if (!isLatest()) now = '';
  else if (thinking >= 0) now = isAI(thinking) ? t('sb.aiThinking') : t('thinking');
  else if (st.offered) now = isAI(st.doubler) ? t('sb.offered') : t('st.offer');
  else if (turn && !isAI(turn.side)) now = !legalNow().length && !turn.steps.length ? t('nomove') : settings.mode === 'pvp' ? `${pname(turn.side)}: ${t('sb.yourTurn')}` : t('sb.yourTurn');
  else if (!turn && !busyRolling && !isAI(st.turn)) now = settings.mode === 'pvp' ? `${pname(st.turn)}: ${t('sb.roll')}` : t('sb.roll');
  else if (!turn && isAI(st.turn)) now = t('sb.aiThinking');
  if (settings.mode === 'online' && isLatest() && window.olStatusNow && !(turn && !isAI(turn.side))) { const o = olStatusNow(); if (o != null) now = o; }
  return [last, now].filter(Boolean).join(' · ');
}
function renderStatusBox(st) { const el = $('#statusBox'); if (!el || (!match && !lesson && !puzzle)) return; const txt = statusText(st || shownState()); if (el.textContent !== txt) { el.textContent = txt; el.title = txt; } if (window.BGLand) BGLand.say(txt); }
$('#statusBox').addEventListener('click', () => { const txt = $('#statusBox').textContent; if (txt) toast(txt, 2600); });
// ====================================================================== info panel
function renderInfo() {
  if (!match) return;
  const st = shownState(), [g, a] = curGA(), gm = match.games[g];
  const sc = gm.start;
  for (const s of [0, 1]) {
    const nm = playerName(s);
    const full = nm ? nm + ' · ' + pname(s) : pname(s);
    const short = (lesson || puzzle) ? (nm || pname(s)) : settings.mode === 'online' && window.olShortName ? olShortName(s) : settings.mode === 'pvp' ? pname(s) : isAI(s) ? `${AIW()} Lv${levelFor(s)}` : t('you');
    $('#name' + s).innerHTML = `<span class="nl">${esc(full)}</span><span class="ns">${esc(short)}</span>`;
    $('#pl' + s).title = full;
    $('#pip' + s).textContent = BG.pips(st.pos, s);
    $('#score' + s).innerHTML = match.len ? `${sc[s]}<small>/${match.len}</small>` : (match.games.length > 1 || st.over ? `${scoreAfterShown(g, a)[s]}<small> ${t('pt')}</small>` : '');
    const el = $('#pl' + s);
    const toMove = liveTurn() ? turn.side : st.over ? -1 : st.turn;
    el.classList.toggle('active', !st.over && toMove === s);
    el.classList.toggle('won', st.over && st.winner === s);
    el.classList.toggle('thinking', thinking === s);
    let status = '';
    if (st.over && st.winner === s) status = t('st.win', { n: st.points });
    else if (thinking === s) status = t('thinking');
    else if (!st.over && toMove === s) status = st.offered ? t('st.offer') : liveTurn() ? t('st.moving', { d: '\u2066' + turn.dice.join('-') + '\u2069' }) : '';
    $('#status' + s).textContent = status;
  }
  renderStatusBox(st);
  // eval
  $('#evalCard').classList.toggle('hidden', !settings.eval);
  const ev = inStudy() ? (st.over ? { p: st.winner === 0 ? 1 : 0, final: true } : studyEval(study.pos, study.side)) : evalOf(g, a);
  $('#evalText').textContent = evalText(ev, st);
  $('#evalFill').style.width = (ev ? ev.p * 100 : 50) + '%';
  renderGraph(); renderKifu();
  $('#btnUndo').disabled = !canUndo();
  wpRender();
  $('#btnResign').disabled = !canResign();
  $('#btnHint').classList.toggle('on', settings.hint); $('#btnHint').disabled = rtLive();
  document.body.classList.toggle('rated-live', rtLive());
  $('#btnSound').classList.toggle('on', settings.sound);
  renderReview(); renderHintCard(); renderBox();
  const mode = settings.mode === 'ai' ? `${AIW()} Lv.${settings.level}` : settings.mode === 'watch' ? `Lv.${settings.level} vs Lv.${settings.level2}` : t('ng.pvp');
  const mt = match.len ? t('info.match', { n: match.len }) + (gm.crawford ? ' · ' + t('info.crawford') : '') : t('info.single');
  const over = matchOver() || settings.mode !== 'ai' || (stateAt(match.games.length - 1, match.games[match.games.length - 1].actions.length).over && !match.len);
  const fair = over ? `seed ${match.seed}` : `SHA-256 ${commitHash}…`;
  $('#infoLine').textContent = `${mt} · ${mode} · ${match.cube ? t('info.cube') : t('info.nocube')} · ${fair}`;
  $('#infoLine').title = over ? t('fair.seed') : t('fair.commit');
  $('#plInfo').textContent = $('#infoLine').textContent; $('#plInfo').title = $('#infoLine').title;
  $('#plMeta').textContent = match.len ? `${t('info.match', { n: match.len })} ${gm.start[0]}–${gm.start[1]}` : '';
  hbInfo(st, g, ev);
  if (window.olAfterInfo) olAfterInfo();
  if (window.BGCoach) BGCoach.render();
  if (window.BGLand) BGLand.info();
}
// PC header bar: whose turn + dice, pip counts, win chance (only when the evaluation display is on), match score
var HB = null;
function hbInfo(st, g, ev) {
  if (!HB || !HB.on) return;
  const toMove = liveTurn() ? turn.side : st.over ? -1 : st.turn;
  let h = st.over ? `<span class="hb-chip"><i class="hb-disc p${st.winner}"></i><b>${esc(pname(st.winner))} ${esc(t('st.win', { n: st.points }))}</b></span>`
    : toMove >= 0 ? `<span class="hb-chip"><i class="hb-disc p${toMove}"></i><b>${esc(t('hb.turn', { c: pname(toMove) }))}</b>${liveTurn() ? ' ' + turn.dice.map(d => `<i class="hb-die p${turn.side}">${d}</i>`).join('') : ''}</span>` : '';
  h += `<span class="hb-chip"><i class="hb-disc p0"></i><b>${BG.pips(st.pos, 0)}</b> – <b>${BG.pips(st.pos, 1)}</b><i class="hb-disc p1"></i> ${esc(t('pips'))}</span>`;
  if (settings.eval && !lesson && !puzzle && ev) h += `<span class="hb-chip">${esc(evalText(ev, st))}</span>`;
  if (match.len && !lesson && !puzzle) h += `<span class="hb-chip">${esc(t('info.match', { n: match.len }))} <b>${match.games[g].start[0]}–${match.games[g].start[1]}</b></span>`;
  HB.setInfo(h);
}
function scoreAfterShown(g, a) {
  const st = stateAt(g, a), s = match.games[g].start.slice();
  if (st.over) s[st.winner] += st.points;
  return s;
}
function evalOf(g, a) {
  const st = stateAt(g, a);
  if (st.over) return { p: st.winner === 0 ? 1 : 0, final: true };
  const e = evals.get(g + ':' + a);
  if (e) return e;
  for (let k = a - 1; k >= 0; k--) { const x = evals.get(g + ':' + k); if (x) return x; }
  return null;
}
function evalText(ev, st) {
  if (!ev) return '—';
  if (ev.final) return t('ev.won', { c: pname(st.winner), n: st.points });
  const p = ev.p, lead = p >= 0.5 ? 0 : 1, pct = (Math.max(p, 1 - p) * 100).toFixed(1);
  const gm = ev.v ? ` · G ${(ev.g0 * 100).toFixed(0)}/${(ev.g1 * 100).toFixed(0)}%` : '';
  return Math.abs(p - 0.5) < 0.02 ? t('ev.even') + gm : t('ev.win', { c: pname(lead), p: pct }) + gm;
}
function renderGraph() {
  const svg = $('#graph'), W = 300, H = 74;
  const tl = timeline(), n = Math.max(tl.length, 30);
  const pts = []; let last = 0.5;
  const seps = [];
  tl.forEach(([g, a], i) => {
    if (a === 0 && g > 0) seps.push(i);
    const e = evalOf(g, a); let v = e ? e.p : last; last = v;
    pts.push([i / (n - 1) * W, H - v * H]);
  });
  let path = '', area = '';
  if (pts.length) { path = 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L'); area = path + `L${pts[pts.length - 1][0].toFixed(1)},${H / 2}L0,${H / 2}Z`; }
  const cx = cur / (n - 1) * W;
  svg.innerHTML = `<defs><clipPath id="ctop"><rect x="0" y="0" width="${W}" height="${H / 2}"/></clipPath><clipPath id="cbot"><rect x="0" y="${H / 2}" width="${W}" height="${H / 2}"/></clipPath></defs>
    <path d="${area}" fill="${ckFlat(0)}" fill-opacity=".5" clip-path="url(#ctop)"/>
    <path d="${area}" fill="${ckFlat(1) === '#202328' ? '#787e8a' : ckFlat(1)}" fill-opacity=".5" clip-path="url(#cbot)"/>
    <line class="zero" vector-effect="non-scaling-stroke" x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}"/>
    ${seps.map(i => `<line class="sep" vector-effect="non-scaling-stroke" x1="${i / (n - 1) * W}" x2="${i / (n - 1) * W}" y1="0" y2="${H}"/>`).join('')}
    <path d="${path}" fill="none" stroke="rgba(240,230,200,.85)" stroke-width="1.4" vector-effect="non-scaling-stroke"/>
    <line class="cur" x1="${cx}" x2="${cx}" y1="0" y2="${H}" vector-effect="non-scaling-stroke"/>`;
}
(() => {
  const g = $('#graph'); let dragging = false;
  const idxAt = x => { const r = lrect(g), n = Math.max(timeline().length, 30); return Math.max(0, Math.min(latestIdx(), Math.round((x - r.left) / r.width * (n - 1)))); };
  const go = x => { const i = idxAt(x); if (i !== cur) viewAt(i); };
  g.addEventListener('pointerdown', e => { if (lesson || puzzle || !match) return; dragging = true; try { g.setPointerCapture(e.pointerId); } catch (_) {} go(lp(e)[0]); e.preventDefault(); });
  g.addEventListener('pointermove', e => { if (dragging) go(lp(e)[0]); });
  const end = e => { dragging = false; try { g.releasePointerCapture(e.pointerId); } catch (_) {} };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
})();
function actionLabel(g, i) {
  const a = match.games[g].actions[i];
  if (a.t === 'r') return `<em>${a.d[0]}${a.d[1]}</em>${a.m.length ? BG.notation(a.m) : t('k.dance')}`;
  if (a.t === 'd') return `<em>⧉</em>${t('k.double', { n: stateAt(g, i).cube * 2 })}`;
  if (a.t === 'k') return `<em>✓</em>${t('k.take')}`;
  if (a.t === 'p') return `<em>✕</em>${t('k.pass')}`;
  if (a.t === 'x') return t('k.resign');
  return '?';
}
function renderKifu() {
  const k = $('#kifu');
  if (!match) return;
  const total = match.games.reduce((s, gm) => s + gm.actions.length, 0);
  if (!total) { k.innerHTML = `<div class="empty">${t('kifu.empty')}</div>`; return; }
  let html = '';
  match.games.forEach((gm, g) => {
    if (match.games.length > 1 || match.len) html += `<div class="gh">${t('k.game', { n: g + 1 })} · ${gm.start[0]}–${gm.start[1]}${gm.crawford ? ' · ' + t('info.crawford') : ''}</div>`;
    let col = 0;
    gm.actions.forEach((a, i) => {
      const side = actorOf(g, i);
      if (side !== col) { html += `<span class="ph"></span>`; col = 1 - col; }
      const idx = tlIndex(g, i + 1);
      const j = rvJudgeAt(g, i), qc = j && j.q ? ' q-' + j.q : '';
      html += `<button data-i="${idx}" class="${idx === cur ? 'cur' : ''}${qc}" title="${j && j.q ? t('q.' + j.q) + ' −' + j.loss.toFixed(3) : ''}"><i class="p${side}"></i>${actionLabel(g, i)}</button>`;
      col = 1 - col;
    });
    const st = stateAt(g, gm.actions.length);
    if (st.over) { if (col === 1) html += `<span class="ph"></span>`; html += `<div class="gh" style="border:none;color:var(--accent)">${t('k.result', { c: pname(st.winner), n: st.points })}</div>`; }
  });
  k.innerHTML = html;
  const c = k.querySelector('.cur'); if (c) { const top = c.offsetTop - k.offsetTop; if (top < k.scrollTop || top > k.scrollTop + k.clientHeight - 24) k.scrollTop = top - k.clientHeight / 2; }
  else if (isLatest()) k.scrollTop = k.scrollHeight;
}
$('#kifu').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) viewAt(+b.dataset.i); });
let toastTimer = 0;
function toast(msg, ms = 1500) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms); }

// ====================================================================== analysis: eval bar, hints, coach
let evalQueueBusy = false;
async function analyzeCurrent() {
  if (!match || lesson || puzzle || !settings.eval) return;
  if (settings.mode === 'online' && window.olLiveNow && olLiveNow()) return;   // no evaluation while an online match is live
  // evaluate every state of the match that is missing (cheap static net evaluations), current first
  if (evalQueueBusy) { evalQueueBusy = 'again'; return; }
  evalQueueBusy = true;
  try {
    for (let pass = 0; pass < 3; pass++) {
      const tl = timeline(), [cg, ca] = curGA();
      const todo = [[cg, ca], ...tl.filter(([g, a]) => !(g === cg && a === ca))].filter(([g, a]) => !evals.has(g + ':' + a));
      const items = [];
      for (const [g, a] of todo) {
        const st = stateAt(g, a);
        if (st.over) continue;
        if (st.offered) { items.push({ g, a, side: st.doubler, pos: st.pos }); continue; }
        if (st.nRolls === 0) { evals.set(g + ':' + a, { p: 0.5, v: null }); continue; }
        items.push({ g, a, side: st.turn, pos: st.pos });
        if (items.length >= 400) break;
      }
      if (!items.length) break;
      const res = await request('ana', { type: 'evalMany', items: items.map(x => ({ pos: Array.from(x.pos), side: x.side })) });
      if (!res || !res.list) break;
      items.forEach((x, i) => {
        const v = res.list[i]; // on-roll perspective
        const g0 = x.side === 0 ? v : BG.flip(v);
        evals.set(x.g + ':' + x.a, { p: g0[0], v: g0, g0: g0[1], g1: g0[3] });
      });
      renderInfo();
      if (evalQueueBusy !== 'again') break;
      evalQueueBusy = true;
    }
  } finally { evalQueueBusy = false; }
}
function hintKey() { if (!turn) return ''; return BG.key(turn.start) + '|' + turn.side + '|' + turn.dice.join(''); }
async function maybeHint() {
  if (settings.mode === 'online') { hintData = null; renderHintCard(); return; }
  if (!settings.hint || lesson || puzzle || !match || reviewing) { renderHintCard(); return; }
  const [g] = curGA(); const st = stateAt(g, match.games[g].actions.length);
  if (turn && !isAI(turn.side)) {
    const key = hintKey();
    if (hintData && hintData.key === key) { renderHintCard(); renderArrows(); return; }
    hintData = { key, loading: true }; renderHintCard();
    const r = await request('ana', { type: 'analyze', pos: turn.start, side: turn.side, dice: turn.dice, ply: 1, keep: 8, max: 6, time: 1500 });
    if (!r || !turn || hintKey() !== key) return;
    hintData = { key, list: r.list, side: turn.side, start: turn.start.slice(), n: r.n };
    renderHintCard(); renderArrows();
    return;
  }
  if (!turn && !st.over && st.nRolls > 0) {
    const human = st.offered ? !isAI(st.turn) : !isAI(st.turn);
    if (!human) return;
    const canD = !st.offered && BG.cubeAvailable(st, ctxFor(g, st.turn), st.turn);
    if (!canD && !st.offered) { hintData = null; renderHintCard(); return; }
    const side = st.offered ? st.doubler : st.turn;
    const key = 'cube|' + BG.key(st.pos) + side + st.offered;
    if (hintData && hintData.key === key) { renderHintCard(); return; }
    hintData = { key, loading: true }; renderHintCard();
    const r = await request('ana', { type: 'cubeinfo', pos: st.pos, side, depth: 1, ctx: ctxFor(g, side) });
    if (!r || !hintData || hintData.key !== key) return;
    hintData = { key, cube: r.cube, v: r.v, offered: st.offered, side };
    renderHintCard();
  }
}
const fmtE = e => (e >= 0 ? '+' : '−') + Math.abs(e).toFixed(3);
function renderHintCard() {
  const card = $('#hintCard');
  const show = settings.hint && !lesson && !puzzle && hintData && !reviewing;
  card.classList.toggle('show', !!show);
  if (!show) return;
  if (hintData.loading) { $('#hintBody').innerHTML = `<div class="hint-note">${t('hint.thinking')}</div>`; return; }
  if (hintData.list) {
    const best = hintData.list[0].e;
    $('#hintBody').innerHTML = `<div class="hl">${hintData.list.map((x, i) => `<button data-i="${i}" class="${i === 0 ? 'best' : ''}${previewPlay && previewPlay.i === i ? ' sel' : ''}"><span class="r">${i + 1}</span><span class="mv">${BG.notation(x.moves)}</span><span class="eq">${fmtE(x.e)}</span><span class="d">${i ? (x.e - best).toFixed(3) : ''}</span></button>`).join('')}</div><div class="hint-note">${t('hint.note', { n: hintData.n })}</div>`;
    return;
  }
  if (hintData.cube) {
    const c = hintData.cube, v = hintData.v;
    let rec;
    if (hintData.offered) rec = c.take ? t('hint.take') : t('hint.pass');
    else rec = c.double ? (c.take ? t('hint.dt') : t('hint.dp')) : t('hint.nd');
    $('#hintBody').innerHTML = `<div class="cubeline"><b>${rec}</b><br>${t('hint.win', { p: (v[0] * 100).toFixed(1), g: (v[1] * 100).toFixed(1), l: (v[3] * 100).toFixed(1) })}<br><span style="font-family:'JetBrains Mono',monospace;font-size:12px;color:var(--muted)">ND ${fmtE(c.nd)} · D/T ${fmtE(c.dt)} · D/P ${fmtE(c.dp)}</span></div><div class="hint-note">${c.mode === 'match' ? t('hint.cubeMatch') : t('hint.cubeMoney')}</div>`;
  }
}
$('#hintBody').addEventListener('click', e => {
  const b = e.target.closest('button[data-i]'); if (!b || !hintData || !hintData.list) return;
  const i = +b.dataset.i;
  previewPlay = previewPlay && previewPlay.i === i ? null : { i, side: hintData.side, start: hintData.start, moves: hintData.list[i].moves, cls: 'hint' };
  renderHintCard(); renderArrows();
});
$('#hintClose').onclick = () => { settings.hint = false; save(); hintData = null; previewPlay = null; renderHintCard(); renderArrows(); renderInfo(); };
// arrows for a play: from the turn's start position
function playArrows(side, start, moves, color, dashed) {
  const q = start.slice(); let h = '';
  const S = 100;
  for (const c of moves) {
    const f = BG.mvFrom(c), to = BG.mvTo(c);
    const nf = q[side * 26 + f];
    let [x0, y0] = ckXY(side, f, nf - 1, nf);
    BG.apply(q, side, f, to);
    let x1, y1;
    if (to === 0) { [x1, y1] = offXY(side, q[side * 26] - 1); y1 += 0.12; }
    else { const n = q[side * 26 + to]; [x1, y1] = ckXY(side, to, n - 1, n); }
    [x0, y0] = MP([x0, y0]); [x1, y1] = MP([x1, y1]);
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - Math.min(1.2, Math.abs(x1 - x0) * 0.18 + 0.2) * (y0 < G.MID && y1 < G.MID ? -1 : 1);
    const id = 'ah' + color.replace(/[^a-z0-9]/gi, '');
    h += `<path d="M${x0 * S} ${y0 * S} Q${mx * S} ${my * S} ${x1 * S} ${y1 * S}" stroke="#08120c" stroke-width="15" fill="none" opacity=".85" ${dashed ? 'stroke-dasharray="20 12" stroke-dashoffset="1"' : ''}/>`;
    h += `<path d="M${x0 * S} ${y0 * S} Q${mx * S} ${my * S} ${x1 * S} ${y1 * S}" stroke="${color}" stroke-width="9" ${dashed ? 'stroke-dasharray="18 14"' : ''} marker-end="url(#${id})"/>`;
  }
  return h;
}
function renderArrows() {
  let h = '';
  // (common rule: every arrow has a dark rim so it reads on every skin — light leather, camel, marble …)
  const defs = c => `<marker id="ah${c.replace(/[^a-z0-9]/gi, '')}" viewBox="-2 -2 14 14" refX="6" refY="5" markerWidth="4.6" markerHeight="4.6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${c}" stroke="#08120c" stroke-width="1.4" stroke-linejoin="round"/></marker>`;
  const colors = new Set();
  const arr = [];
  if (bxHover) arr.push(bxHover);
  else if (window.BGCoach && BGCoach.arrow) arr.push(BGCoach.arrow);
  else if (previewPlay) arr.push(previewPlay);
  else if (settings.hint && hintData && hintData.list && turn && hintData.key === hintKey() && !turn.steps.length && !lesson && !puzzle) arr.push({ side: hintData.side, start: hintData.start, moves: hintData.list[0].moves, cls: 'hint' });
  for (const a of extraArrows) arr.push(a);
  for (const a of arr) {
    // coach candidates: bright green (common rule); hint / best: bright gold; mistake: red (dashed); played: white (dashed)
    const col = a.cls === 'cand' ? '#3df59a' : a.cls === 'bad' ? '#ff6b5b' : a.cls === 'played' ? '#ffffff' : '#ffd54a';
    colors.add(col);
    h += playArrows(a.side, a.start, a.moves, col, a.cls === 'bad' || a.cls === 'played');
  }
  arrowsEl.innerHTML = `<defs>${[...colors].map(defs).join('')}</defs>` + h;
}
async function coachRate(tt, moves, at) {
  const k = BG.key(tt.pos);
  const r = await request('ana', { type: 'analyze', pos: tt.start, side: tt.side, dice: tt.dice, ply: 1, keep: 6, max: 3, played: k, time: 1200 });
  if (!r || !r.list || !r.played) return;
  const loss = Math.max(0, r.list[0].e - r.played.e);
  let cls = qualOf(loss, r.list[0].key === k);
  // the coach card (coach.js): the previous-play verdict; a book play (openings.json) is never called a mistake
  if (window.BGCoach && at) cls = BGCoach.rated({ m: match, g: at.g, a: at.a, nRolls: at.nRolls, side: tt.side, dice: tt.dice, moves, start: tt.start, key: k, cls, loss, bestMoves: r.list[0].moves }) || cls;
  showCoach(cls, cls === 'best' ? t('q.best') : `${t('q.' + cls)}  −${loss.toFixed(3)}  (${t('q.bestIs', { m: BG.notation(r.list[0].moves) })})`);
}
async function coachCube(g, st, take) {
  const r = await request('ana', { type: 'cubeinfo', pos: st.pos, side: st.doubler, depth: 1, ctx: ctxFor(g, st.doubler) });
  if (!r || !r.cube) return;
  const c = r.cube, right = c.take === take, loss = Math.abs(c.dt - c.dp) / (c.mode === 'money' ? st.cube : 1);
  const cls = right ? 'best' : qualOf(loss, false);
  showCoach(cls, right ? t('q.best') : `${t('q.' + cls)}  −${loss.toFixed(3)}  (${t(c.take ? 'hint.take' : 'hint.pass')})`);
}
function qualOf(loss, isBest) { return isBest || loss < 0.002 ? 'best' : loss < 0.04 ? 'good' : loss < 0.08 ? 'dubious' : 'bad'; }
let coachTimer = 0;
function showCoach(cls, text) { const el = $('#coach'); el.className = 'coach show q-' + cls; el.textContent = text; clearTimeout(coachTimer); coachTimer = setTimeout(() => el.classList.remove('show'), 3200); }

// ====================================================================== controls
function showOverlay(s) { const o = $(s); if (!o.classList.contains('show')) { const m = o.querySelector('.modal'); if (m) m.scrollTop = 0; } o.classList.add('show'); }
function hideOverlay(s) { $(s).classList.remove('show'); }
function confetti() {
  if (!anim()) return;
  const cols = ['#e6cd8c', '#fff6dc', '#b39249', '#33363d', '#c9ccd2'];
  for (let i = 0; i < 70; i++) {
    const c = document.createElement('div'); c.className = 'confetti';
    c.style.left = Math.random() * 100 + '%'; c.style.background = cols[i % cols.length];
    c.style.setProperty('--dx', (Math.random() - 0.5) * 200 + 'px'); c.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
    c.style.animationDuration = 1.8 + Math.random() * 1.6 + 's'; c.style.animationDelay = Math.random() * 0.4 + 's';
    document.body.appendChild(c); setTimeout(() => c.remove(), 4200);
  }
}
$('#btnNew').onclick = () => (lesson || puzzle) ? openNewDialog() : rsOpen();
$('#btnUndo').onclick = undo;
$('#btnHint').onclick = () => {
  if (rtLive()) { toast(t('rt.noHint'), 1800); return; }
  settings.hint = !settings.hint; save();
  if (!settings.hint) { hintData = null; previewPlay = null; }
  else maybeHint();
  renderInfo(); renderArrows();
};
// ---- landscape option for phones: real orientation lock where supported (Android, fullscreen), otherwise rotate the page
const LAND_STORE = STORE + '-land';
let landOn = false, landLocked = false;
try { landOn = localStorage.getItem(LAND_STORE) === '1'; } catch (e) {}
const mqPortrait = matchMedia('(orientation: portrait)'), mqCoarse = matchMedia('(pointer: coarse)');
let geomReady = false;
// flat board in any phone-landscape layout (physical landscape or the rotated page)
// PC (common spec: mouse, >= 1040px wide, not a tall window — the same condition as the shared header bar): three columns,
// fixed-width info columns left and right, the board between them (flat geometry: its height fits the window, its width
// the room left between the columns); everything else uses the phone layouts (portrait / landscape)
const mqPCW = matchMedia(window.HeaderBar ? HeaderBar.MEDIA : '(hover: hover) and (pointer: fine) and (min-width: 1040px) and (min-aspect-ratio: 3/4)');
const mqLand = matchMedia('(min-aspect-ratio: 1/1)');
const landPhone = () => mqLand.matches && !mqPCW.matches;   // the phone landscape layout (phones, tablets, small PC windows)
let PCW = false;
function pcFit() {
  // (the 3D board in the portal: its 64px bar, plus room above the case and below the info — 24px over, 16px under)
  const de = document.documentElement, p3d = de.classList.contains('hb-atlas') && !de.classList.contains('atlas-2d');
  const w = innerWidth, hgt = innerHeight, hb = (HB && HB.on) ? (p3d ? 104 : 56) : 0;
  const dfx = (window.DockFit && DockFit.extra) || 0;   // the opened online dock leaves less room (shared/headerbar.js)
  const px = w < 1300 ? 16 : 24;   // (= the CSS --px)
  const H = hgt - hb, B = document.body.classList;
  // the info row under the board (対局者 | 形勢 | 振り返り | 棋譜); lessons / puzzles and the PC review box need a taller one
  const bxh = B.contains('rvbox-on') ? Math.round(Math.max(170, Math.min(340, H * 0.28))) : 0;
  const ckOn = !!document.querySelector('#coachCard:not(.hidden):not(.ck-off)');   // the coach (coach.js) needs a taller row
  const ich = bxh || Math.round(B.contains('in-lesson') || B.contains('in-puzzle') ? Math.max(190, Math.min(380, H * 0.32)) : ckOn ? Math.max(200, Math.min(360, H * 0.33)) : Math.max(150, Math.min(320, H * 0.25)));
  document.documentElement.style.setProperty('--bxh', bxh + 'px');
  document.documentElement.style.setProperty('--ich', ich + 'px');
  const dockSide = B.contains('dock-open') && !B.contains('ol-soon');   // online dock open: the info goes beside the board (CSS: body.dock-open)
  const wide = !dockSide && w / hgt >= 1.6;   // a wide window (16:10 or wider): board on the left, the info in a column on the right (CSS: body.wide-side)
  B.toggle('wide-side', wide);
  const side = dockSide || wide;
  const rw = dockSide ? (w < 1300 ? 310 : 330) : (w < 1300 ? 310 : w < 1700 ? 340 : 380);   // (= the CSS --rw)
  // (side: measured from the opened dock itself — bar + panel, min(46vh, 380px) in online.css — so the board never runs under it)
  const base = dockSide ? H - 24 - 47 - Math.min(hgt * 0.46, 380) : wide ? H - 24 - (window.olDockH ? olDockH() : 0) : H - 24 - 12 - ich - (window.olDockH ? olDockH() : 0);   // height left for the board
  const availW = w - 2 * px - (side ? rw + 16 : 0);
  let u = Math.min(availW / 15.85, 170), h = base / u;   // (big windows: the board grows with the window)
  if (h < 7.2) { u = base / 7.2; h = 7.2; }
  return { h: Math.min(12, h), u: Math.max(dfx ? 16 : 30, u) };   // with the online dock open the board may get smaller
}
function updateGeom() {
  if (window.BGLand) BGLand.sync();   // phone landscape layout (land.js) first: it decides the room the board gets
  const pcw = mqPCW.matches && !ROT && !mqCoarse.matches;
  if (pcw !== PCW) { PCW = pcw; document.documentElement.classList.toggle('pcw', pcw); }
  if (!pcw) document.body.classList.remove('wide-side');
  const flat = ROT || landPhone() || PCW, f = flat ? (PCW ? pcFit() : flatFit()) : { h: 12, u: 0 };
  if (flat === G.FLAT && Math.abs(f.h - G.H) < 0.05 && Math.abs(f.u - (G.U || 0)) < 0.3 && geomReady) return;
  G.U = f.u; setGeom(flat, f.h, f.u);
  if (geomReady) { try { drawBoardSvg(); render(); } catch (e) {} }
}
function applyLand() {
  const rot = landOn && !landLocked && mqCoarse.matches && mqPortrait.matches;
  if (rot !== ROT) { ROT = rot; document.documentElement.classList.toggle('rot', rot); selected = null; updateGeom(); requestAnimationFrame(() => { try { render(); } catch (e) {} }); }
  $('#btnLand').classList.toggle('on', landOn);
}
(mqLand.addEventListener ? mqLand.addEventListener('change', updateGeom) : mqLand.addListener(updateGeom));
addEventListener('resize', () => { if (G.FLAT || landPhone() || mqPCW.matches !== PCW) updateGeom(); });
(mqPCW.addEventListener ? mqPCW.addEventListener('change', updateGeom) : mqPCW.addListener(updateGeom));
// PC wide: lessons / puzzles (body class) change the board's room
let pcwRaf = 0;
function pcwRefit() { if (!PCW || pcwRaf) return; pcwRaf = requestAnimationFrame(() => { pcwRaf = 0; updateGeom(); }); }
new MutationObserver(pcwRefit).observe(document.body, { attributes: true, attributeFilter: ['class'] });
if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (G.FLAT) requestAnimationFrame(updateGeom); }); for (const sel of ['#lessonCard', '#puzzleCard', '.brand', '.players']) { const el = document.querySelector(sel); if (el) ro.observe(el); } }
async function setLand(on) {
  landOn = on; try { localStorage.setItem(LAND_STORE, on ? '1' : '0'); } catch (e) {}
  if (on) {
    landLocked = false;
    try {
      if (mqPortrait.matches && screen.orientation && screen.orientation.lock && document.documentElement.requestFullscreen) {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
        await screen.orientation.lock('landscape'); landLocked = true;
        // some browsers resolve the lock without rotating: fall back to the CSS rotation
        await sleep(700); if (mqPortrait.matches) landLocked = false;
      }
    } catch (e) { landLocked = false; if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch (_) {} } }
  } else {
    if (landLocked) { try { screen.orientation.unlock(); } catch (e) {} if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch (_) {} } }
    landLocked = false;
  }
  applyLand();
  toast(t(on ? 'land.on' : 'land.off'), 1100);
}
$('#btnLand').onclick = () => setLand(!landOn);
(mqPortrait.addEventListener ? mqPortrait.addEventListener('change', applyLand) : mqPortrait.addListener(applyLand));
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && landLocked) { landLocked = false; applyLand(); } });
// the rotated page must never scroll (focus / scrollIntoView could shift it)
// (the rotated body itself scrolls vertically in its own frame; only sideways shifts are undone)
for (const el of [document.documentElement, document.body]) el.addEventListener('scroll', () => { if (!ROT) return; if (el.scrollLeft) el.scrollLeft = 0; if (el === document.documentElement && el.scrollTop) el.scrollTop = 0; });
applyLand();
// ---- phone landscape: "▼ Info" / "▲ Board" jump button (the panels sit below the full-width board)
(() => {
  const btn = $('#scrollJump');
  const scroller = () => ROT ? document.body : document.scrollingElement;
  const atTop = () => scroller().scrollTop < 60;
  const upd = () => {
    btn.textContent = atTop() ? '▼ ' + t('land.info') : '▲ ' + t('land.board');
    // in the rotated page, fixed elements live inside the (scrolling) rotated body: keep the button at its bottom edge
    if (ROT) { const b = document.body; btn.style.bottom = 'auto'; btn.style.top = (b.scrollTop + b.clientHeight - btn.offsetHeight - 4) + 'px'; }
    else { btn.style.top = ''; btn.style.bottom = ''; }
  };
  btn.onclick = () => {
    const sc = scroller();
    if (atTop()) { const tgt = document.querySelector('.hint-card.show, .review-card.show') || $('#evalCard'); const top = lrect(tgt).top - lrect(document.querySelector('.app')).top - 8; sc.scrollTo({ top, behavior: 'smooth' }); }
    else sc.scrollTo({ top: 0, behavior: 'smooth' });
  };
  addEventListener('scroll', upd, { passive: true }); document.body.addEventListener('scroll', upd, { passive: true });
  setInterval(upd, 1000); upd();
})();
// ---- one-time tip for phone users in portrait: landscape play is available (queued behind any open dialog)
const LAND_TIP = STORE + '-landtip';
function landTipWanted() { return !landOn && mqCoarse.matches && mqPortrait.matches; }   // shown on every visit in portrait (once per page load)
function pulseLand() { const b = $('#btnLand'); b.classList.add('pulse'); setTimeout(() => b.classList.remove('pulse'), 4500); }
function closeLandTip(on) { hideOverlay('#landTipOverlay'); if (on) setLand(true); setTimeout(pulseLand, 250); }
$('#ltKeep').onclick = () => closeLandTip(false);
$('#ltOn').onclick = () => closeLandTip(true);
if (landTipWanted()) {
  const iv = setInterval(() => {
    if (!landTipWanted()) { clearInterval(iv); return; }
    if (document.querySelector('.overlay.show') || lesson || puzzle) return;
    clearInterval(iv);
    document.body.classList.toggle('no-anim', !settings.anim);
    showOverlay('#landTipOverlay');
  }, 700);
}
$('#btnSound').onclick = () => { settings.sound = !settings.sound; try { localStorage.setItem('atlas-sfx', settings.sound ? '1' : '0'); } catch (e) {} save(); renderInfo(); if (settings.sound) SFX.tick(); };
$('#btnLesson').onclick = () => openLessons();
$('#btnPuzzle').onclick = () => openPuzzles();
$('#btnReview').onclick = () => hideOverlay('#resultOverlay');
$('#btnAgain').onclick = () => { hideOverlay('#resultOverlay'); if (matchOver()) startNewMatch(); else nextGame(); };
document.addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  const ov = [...document.querySelectorAll('.overlay.show')];
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
    if (ov.some(o => o.id !== 'resultOverlay') || lesson || puzzle) return;
    e.preventDefault(); undo(); return;
  }
  if (ov.length) { if (e.key === 'Escape') ov.forEach(o => o.classList.remove('show')); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'enter') { const b = $('#bb-confirm') || $('#bb-roll') || $('#bb-next') || $('#bb-take'); if (b) { e.preventDefault(); b.click(); } }
  else if (k === 'r') { const b = $('#bb-roll'); if (b) b.click(); }
  else if (k === 'd') { const b = $('#bb-double'); if (b) b.click(); }
  else if (k === 'backspace' || k === 'u') { if (turn && turn.steps.length) undoStep(); }
});

// ---------------------------------------------------------------- new game dialog
let draft = {};
function levelLabelHTML(v) { return `Lv.${v} ${LV(v)}<small>${LVD(v)}</small>`; }
function segSync() {
  document.querySelectorAll('#segMode button').forEach(b => b.classList.toggle('sel', b.dataset.v === draft.mode));
  ckSync(); skinSync();
  document.querySelectorAll('#segMatch button').forEach(b => b.classList.toggle('sel', +b.dataset.v === draft.matchLen));
  const m = draft.mode, game = m === 'ai' || m === 'pvp' || m === 'watch';
  if ($('#fRatedInfo')) { $('#fRatedInfo').classList.toggle('hidden', m !== 'rated'); if (m === 'rated') $('#rtStats').innerHTML = rtStatsHtml(); }
  $('#fSide').classList.toggle('hidden', !(draft.resume && m === 'ai'));
  if (draft.resume) { $('#sideLabel').textContent = window.ResumeNG ? ResumeNG.t('side') : ''; document.querySelectorAll('#segSide button').forEach(b => { const s = +b.dataset.v; b.textContent = t('ng.' + draft.ck[s]); b.classList.toggle('sel', s === draft.side); }); }
  $('#fColor').classList.toggle('hidden', !game);
  $('#fLevel').classList.toggle('hidden', !(m === 'ai' || m === 'watch'));
  $('#fLevel2').classList.toggle('hidden', m !== 'watch');
  $('#fDisplay').classList.toggle('hidden', !game);
  $('#fMatch').classList.toggle('hidden', !game);
  $('#fSeed').classList.toggle('hidden', !game);
  $('#fInfo').classList.toggle('hidden', game || m === 'rated');
  $('#fInfoText').textContent = m === 'lesson' ? t('ls.desc2', { n: LESSONS ? LESSONS.steps.length : 23 }) : m === 'puzzle' ? t('pz.desc') : '';
  $('#btnStart').textContent = m === 'lesson' ? t('ng.toLessons') : m === 'puzzle' ? t('ng.toPuzzles') : m === 'rated' ? t('rt.start') : t('start');
  $('#levelLabel').textContent = m === 'watch' ? t('ng.levelC', { c: t('ng.' + draft.ck[0]) }) : t('ng.level');
  if ($('#level2Label')) $('#level2Label').textContent = t('ng.levelC', { c: t('ng.' + draft.ck[1]) });
  $('#levelRange').value = draft.level; $('#levelName').innerHTML = levelLabelHTML(draft.level);
  $('#levelRange2').value = draft.level2; $('#levelName2').innerHTML = levelLabelHTML(draft.level2);
}
// checker colours: one row per side (AI game: you / AI), four swatches each; the two sides always differ
function ckSync() {
  const T = window.BGTheme; if (!T) return;
  const m = draft.mode, lab = s => m === 'ai' ? (s === (draft.resume ? draft.side : 0) ? t('you') : AIW()) : m === 'watch' ? AIW() + ' ' + (s + 1) : t('ng.pl', { n: s + 1 });
  document.querySelectorAll('#ckRows .ckrow').forEach(row => {
    const s = +row.dataset.s;
    row.querySelector('.ckl').textContent = lab(s);
    row.querySelector('.cksw').innerHTML = T.CK_IDS.map(id => { const c = T.CK[id]; return `<button data-c="${id}" class="${draft.ck[s] === id ? 'sel' : draft.ck[1 - s] === id ? 'dim' : ''}" title="${esc(t('ng.' + id))}"><i class="sw" style="background:radial-gradient(circle at 35% 30%,${c.c1},${c.c2} 40%,${c.c3} 80%,${c.c4});box-shadow:inset 0 0 0 1.5px ${c.ring},0 1px 3px rgba(0,0,0,.5)"></i><span>${esc(t('ng.' + id))}</span></button>`; }).join('');
  });
}
$('#ckRows').onclick = e => {
  const b = e.target.closest('button[data-c]'); if (!b) return;
  const s = +b.closest('.ckrow').dataset.s, ck = draft.ck.slice(); ck[s] = b.dataset.c;
  draft.ck = BGTheme.fixPair(ck[0], ck[1], s); segSync(); skinSync();
};
// board skins: small previews in the new-game dialog; a click applies (and keeps) the skin at once
function skinPreview(id) { const ck = (draft && draft.ck) || settings.ck; return BGTheme.thumbSVG(id, ck[0], ck[1]); }
function skinSync() {
  if (!window.BGTheme) return;
  $('#skinRow').innerHTML = BGTheme.SKIN_IDS.map(id => `<button data-skin="${id}" class="${BGTheme.skinId(settings.skin) === id ? 'sel' : ''}">${skinPreview(id)}<span>${esc(t('skin.' + id))}</span></button>`).join('');
}
$('#skinRow').onclick = e => { const b = e.target.closest('button[data-skin]'); if (!b) return; settings.skin = b.dataset.skin; save(); applySkinNow(); skinSync(); };
function applySkinNow() { if (window.BGTheme) BGTheme.applySkin(settings.skin); drawBoardSvg(); try { render(); } catch (e) {} }
function applyCk() { if (window.BGTheme) { settings.ck = BGTheme.fixPair(settings.ck[0], settings.ck[1]); BGTheme.applyCheckers(CKV || settings.ck); } }
function openNewDialog(resume) {
  draft = { mode: lesson ? 'lesson' : puzzle ? 'puzzle' : match && match.rt && !resume ? 'rated' : settings.mode, color: 0, ck: (settings.ck || ['gold', 'black']).slice(), level: settings.level, level2: settings.level2, matchLen: settings.matchLen };
  if (resume) { draft.resume = true; if (!['ai', 'pvp', 'watch'].includes(draft.mode)) draft.mode = 'ai'; draft.side = humanSide; }   // 「ここから再開」: the same dialog, only what fits going on from this position (+ which side you take)
  $('#optCube').checked = settings.cube; $('#optEval').checked = settings.eval; $('#optForced').checked = settings.forced;
  $('#optRoll').checked = settings.autoRoll; $('#optCoach').checked = settings.coach; $('#optAnim').checked = settings.anim;
  $('#seedInput').value = '';
  if (window.ResumeNG) { if (resume) { ResumeNG.open({ modes: ['ai', 'pvp', 'watch'], hide: '#fMatch, #fSeed' }); $('#optCube').closest('label').classList.add('rsng-x'); } else ResumeNG.close(); }
  segSync(); showOverlay('#newOverlay');
}
$('#segSide').onclick = e => { const b = e.target.closest('button'); if (b) { draft.side = +b.dataset.v; segSync(); } };
// 「ここから再開」 with the chosen settings: the match and the moves up to the shown position are kept, who is to move stays
function resumeWith() {
  const pm = settings.mode, ph = humanSide;
  Object.assign(settings, { mode: draft.mode, ck: draft.ck.slice(), level: draft.level, level2: draft.level2,
    eval: $('#optEval').checked, forced: $('#optForced').checked, autoRoll: $('#optRoll').checked, coach: $('#optCoach').checked, anim: $('#optAnim').checked });
  applyCk(); drawBoardSvg();
  stopPlay(); restPose = null; wpPaused = false; busyToken++; cancelWorker('ai'); thinking = -1;
  if (settings.mode === 'ai') { humanSide = draft.side | 0; settings.color = humanSide; }
  view = settings.mode === 'ai' ? humanSide : 0;
  if (settings.mode === 'ai' && (pm !== 'ai' || ph !== humanSide)) settings.rsNoRec = true;   // taken over midway: not a game of the player's for the record
  if (reviewing) {
    const [g, a] = curGA();
    match.games = match.games.slice(0, g + 1);
    match.games[g].actions = match.games[g].actions.slice(0, a);
    gameOverShown = new Set([...gameOverShown].filter(k => +k.split(':')[0] < g));
  }
  turn = null; reviewing = false; cur = latestIdx();
  hideOverlay('#resultOverlay');
  save(); afterAction();
}
$('#segMode').onclick = e => { const b = e.target.closest('button'); if (b) { draft.mode = b.dataset.v; segSync(); } };
$('#segMatch').onclick = e => { const b = e.target.closest('button'); if (b) { draft.matchLen = +b.dataset.v; segSync(); } };
$('#levelRange').oninput = e => { draft.level = +e.target.value; segSync(); };
$('#levelRange2').oninput = e => { draft.level2 = +e.target.value; segSync(); };
// PRO mode (shared/proset.js; common rule「対局設定の Pro モード」, 2026-11-15): beside the level — vs the AI / AI vs AI. 読みの深さ
// (0-ply = the evaluator, 1-ply = level 8's search, 2-ply = level 10's — the threads read it as for level 10) and 手のばらつき
// (noise on the equities, bg.js NOISE). The doubling cube stays the level's. bg.js aiChoosePlay(…, cfg).
const PRO_NOISE = [0, 0.06, 0.25];   // 手のばらつき なし／小（≈ Lv.5）／大（≈ Lv.3）
const PRO_UNIT = { depth: { ja: '手先（ply）', en: 'ply', zh: '层（ply）', 'zh-TW': '層（ply）', ko: '수 앞(ply)', es: 'ply', fr: 'ply', pt: 'ply', de: 'Ply', ru: 'ply', tr: 'ply', id: 'ply', hi: 'ply', ar: 'ply' } };
const proPly = lv => lv >= 9 ? 2 : lv >= 8 ? 1 : 0;
const proDefaults = lv => { const n = lv <= 1 ? 1 : BG.NOISE[lv] || 0; return { limit: { k: 'depth', v: proPly(lv) }, var: n >= 0.12 ? 2 : n > 0 ? 1 : 0 }; };
const proParams = () => [{ key: 'limit', kinds: { depth: [0, 2] }, kunit: PRO_UNIT }, { key: 'var' }];
var PRO = window.ProSet ? ProSet.init({ game: 'backgammon', lang: () => LANG, level: () => draft.level || settings.level, show: () => draft.mode === 'ai' || draft.mode === 'watch',
  store: { get: () => settings.pro, set: v => { settings.pro = v; save(); } }, defaults: proDefaults, params: proParams() }) : null;
var PRO2 = window.ProSet ? ProSet.init({ game: 'backgammon-w2', field: '#fLevel2', lang: () => LANG, level: () => draft.level2 || settings.level2, show: () => draft.mode === 'watch',
  store: { get: () => settings.pro2, set: v => { settings.pro2 = v; save(); } }, defaults: proDefaults, params: proParams() }) : null;
function proFor(side) {
  if (lesson || puzzle || !(settings.mode === 'ai' || settings.mode === 'watch') || (match && match.rt)) return null;
  const P = settings.mode === 'watch' && side === 1 ? window.PRO2 : window.PRO;
  return P ? P.get(levelFor(side)) : null;
}
function proCfg(side) {
  const e = proFor(side); if (!e) return null;
  const lv = levelFor(side), ply = e.limit.v;
  return { ply, noise: e.changed.includes('var') ? PRO_NOISE[e.var] : lv <= 1 ? 1 : BG.NOISE[lv] || 0, fast: ply === 0 && lv < 7 && !e.changed.includes('limit') };
}
function proTag(side) { return proFor(side) ? ' PRO' : ''; }
$('#btnCancelNew').onclick = () => hideOverlay('#newOverlay');
$('#btnStart').onclick = () => {
  hideOverlay('#newOverlay');
  if (draft.mode === 'lesson') { openLessons(); return; }
  if (draft.mode === 'puzzle') { openPuzzles(); return; }
  if (draft.mode === 'rated') { rtStart(); return; }
  if (draft.resume) { if (match) resumeWith(); return; }
  exitSpecial();
  Object.assign(settings, { mode: draft.mode, color: 0, ck: draft.ck.slice(), level: draft.level, level2: draft.level2, matchLen: draft.matchLen,
    cube: $('#optCube').checked, eval: $('#optEval').checked, forced: $('#optForced').checked, autoRoll: $('#optRoll').checked, coach: $('#optCoach').checked, anim: $('#optAnim').checked });
  pendingSeed = $('#seedInput').value;
  applyCk(); drawBoardSvg();
  startNewMatch();   // (a new match: no rated game any more — match.rt goes with the old match)
};

// ====================================================================== post-game review
const RV_WORKERS0 = Math.max(1, Math.min(2, (navigator.hardwareConcurrency || 2) - 1));
const rvWorkers = () => window.BGMT && BGMT.on() ? Math.max(RV_WORKERS0, BGMT.threads) : RV_WORKERS0;   // (threads on: one per thread)
let rv = null, rvOpen = false;
function rvSig() { return match ? match.seed + '|' + match.games.map(gm => BG.encodeGame(gm.actions)).join('~') : ''; }
function rvCancel() {
  if (rv && rv.ws) { rv.ws.forEach(w => { w.terminate(); w.jobs.forEach(j => j.resolve(null)); }); rv.ws = null; }
  if (rv && rv.running) rv = null;
}
async function runReview() {
  if (lesson || puzzle || !match) return;
  const total = match.games.reduce((s, gm) => s + gm.actions.length, 0);
  if (!total) { toast(t('nokifu')); return; }
  const sig = rvSig();
  if (rv && rv.sig === sig) { rvOpen = true; renderReview(); renderBox(); revealReview(); return; }   // (the box comes back too)
  rvCancel();
  // jobs: plays and cube decisions
  const jobs = [];
  match.games.forEach((gm, g) => {
    gm.actions.forEach((a, i) => {
      const st = stateAt(g, i);
      if (a.t === 'r') {
        const s = st.nRolls === 0 ? (a.d[0] > a.d[1] ? 0 : 1) : st.turn;
        const plays = BG.genPlays(st.pos, s, a.d[0], a.d[1]);
        const after = st.pos.slice(); for (const c of a.m) BG.apply(after, s, BG.mvFrom(c), BG.mvTo(c));
        if (plays.length > 1) jobs.push({ kind: 'play', g, i, side: s, msg: { type: 'analyze', pos: st.pos, side: s, dice: a.d, ply: 1, keep: 6, max: 3, played: BG.key(after), time: 2500, explain: true } });
        if (st.nRolls > 0 && BG.cubeAvailable(st, ctxAt(g, i, s), s)) jobs.push({ kind: 'nodouble', g, i, side: s, cube: st.cube, msg: { type: 'cubeinfo', pos: st.pos, side: s, depth: 1, ctx: ctxAt(g, i, s) } });
      } else if (a.t === 'd') {
        jobs.push({ kind: 'double', g, i, side: st.turn, cube: st.cube, msg: { type: 'cubeinfo', pos: st.pos, side: st.turn, depth: 1, ctx: ctxAt(g, i, st.turn) } });
      } else if (a.t === 'k' || a.t === 'p') {
        jobs.push({ kind: a.t === 'k' ? 'take' : 'pass', g, i, side: st.turn, cube: st.cube, msg: { type: 'cubeinfo', pos: st.pos, side: st.doubler, depth: 1, ctx: ctxAt(g, i, st.doubler) } });
      }
    });
  });
  const run = rv = { sig, items: new Map(), done: 0, total: jobs.length, running: true, ws: [] };
  for (let k = 0, nw = rvWorkers(); k < nw; k++) run.ws.push(makeWorker());
  rvOpen = true; renderReview(); revealReview();
  let next = 0;
  const loop = async w => {
    while (next < jobs.length && rv === run) {
      const j = jobs[next++];
      const res = await request(w, j.msg);
      if (rv !== run || !res) return;
      const key = j.g + ':' + j.i;
      let item = null;
      if (j.kind === 'play' && res.list && res.played) {
        const loss = Math.max(0, res.list[0].e - res.played.e);
        item = { kind: 'play', side: j.side, loss, best: res.list[0].moves, played: res.played.moves, isBest: res.list[0].key === res.played.key, x: res.x || null, sit: res.sit || null, wb: res.list[0].v, wp: res.played.v };
      } else if (res.cube) {
        const c = res.cube, norm = c.mode === 'money' ? j.cube : 1;
        let loss = 0, bestTxt = '';
        if (j.kind === 'nodouble') { loss = c.double ? Math.max(0, Math.min(c.dt, c.dp) - c.nd) / norm : 0; bestTxt = c.double ? t('rv.shouldDouble') : ''; }
        else if (j.kind === 'double') { loss = !c.double ? Math.max(0, c.nd - Math.min(c.dt, c.dp)) / norm : 0; bestTxt = t('rv.noDouble'); }
        else if (j.kind === 'take') { loss = !c.take ? Math.max(0, c.dt - c.dp) / norm : 0; bestTxt = t('hint.pass'); }
        else if (j.kind === 'pass') { loss = c.take ? Math.max(0, c.dp - c.dt) / norm : 0; bestTxt = t('hint.take'); }
        item = { kind: 'cube', sub: j.kind, side: j.side, loss, isBest: loss < 0.002, bestTxt, cx: window.BGX && res.v ? BGX.cube(res.v, c, j.kind) : null };
      }
      if (item) {
        item.q = item.isBest || item.loss < 0.04 ? null : item.loss < 0.08 ? 'dubious' : 'bad';
        const prev = run.items.get(key);
        if (!prev || item.loss > prev.loss || (j.kind === 'play')) {
          if (prev && prev.kind === 'cube' && prev.loss > item.loss) { prev.play = item; }
          else { if (prev) item.cube = prev; run.items.set(key, item); }
        }
        (run.all || (run.all = [])).push(item);
      }
      run.done++; renderReview(); if (run.done % 4 === 0) renderKifu();
    }
  };
  await Promise.all(run.ws.map(loop));
  if (rv !== run) return;
  run.ws.forEach(w => w.terminate()); run.ws = null; run.running = false;
  renderInfo(); toast(t('rv.done'), 1200);
}
function revealReview() { if (!ROT && matchMedia('(max-aspect-ratio: 1/1) and (pointer: coarse)').matches) setTimeout(() => $('#reviewCard').scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); }
function rvJudgeAt(g, i) { if (!rv || rv.running || !rvOpen || rv.sig !== rvSig()) return null; return rv.items.get(g + ':' + i) || null; }
function sideLabel(s) { return settings.mode === 'ai' ? (s === humanSide ? t('you') : AIW()) : pname(s); }
let rvSel = null;   // the move picked in the review list {g, i} (the board then shows the position before it, with arrows)
function rvCurrent() {
  if (!rv || rv.running || !match) return null;
  const [g, a] = curGA();
  if (rvSel && tlIndex(rvSel.g, rvSel.i) === cur) return rvSel;
  rvSel = null;
  return a > 0 ? { g, i: a - 1 } : null;
}
const rxt = r => t(r.k, r.a);
// commentary for one analysed action: played vs best, the reasons (computed features -> templates) and the situation
function rvCommentHTML(g, i, opts) {
  const it = rv && rv.items.get(g + ':' + i), a = match.games[g] && match.games[g].actions[i];
  if (!it || !a) return `<div class="rv-cur empty">${t('rv.noMove')}</div>`;
  const main = it, other = it.play || it.cube || null;
  const q = main.q || (other && other.q) || null;
  const loss = Math.max(main.loss, other ? other.loss : 0);
  const head = `<div class="h"><b>${t('rv.cur')}</b><span class="pdisc p${main.side}" style="width:12px;height:12px"></span>${esc(sideLabel(main.side))}${match.games.length > 1 ? ' · G' + (g + 1) : ''}` +
    (q ? `<span class="tag ${q}">${t('q.' + q)}</span><span style="font-family:'JetBrains Mono',monospace">−${loss.toFixed(3)}</span>` : `<span class="tag ok">${t('q.best')}</span>`) + `</div>`;
  let body = '';
  const playIt = main.kind === 'play' ? main : other && other.kind === 'play' ? other : null;
  const cubeIt = main.kind === 'cube' ? main : other && other.kind === 'cube' ? other : null;
  if (playIt) {
    const pl = BG.notation(playIt.played), bs = BG.notation(playIt.best), dice = a.t === 'r' ? a.d.join('') + ' ' : '';
    body += `<div class="mvs"><span>${t('rv.played')}</span><bdi class="mv pld">${dice}${pl}</bdi>` + (playIt.isBest || playIt.loss < 0.004 ? '' : `<span>${t('rv.best')}</span><bdi class="mv bst">${dice}${bs}</bdi>`) + `</div>`;
    if (playIt.x && playIt.x.length && playIt.loss >= 0.02) body += `<ul>${playIt.x.map(r => `<li class="${r.k === 'x.win' ? 'num' : ''}">${rxt(r)}</li>`).join('')}</ul>`;
    else body += `<ul><li>${t('rv.goodMove')}</li></ul>`;
  }
  if (cubeIt && cubeIt.cx && (cubeIt.q || cubeIt.sub !== 'nodouble')) {
    if (!playIt) body += `<div class="mvs"><span>${t('rv.played')}</span><bdi class="mv pld">${t('rv.cube.' + cubeIt.sub)}</bdi>${cubeIt.q ? `<span>${t('rv.best')}</span><bdi class="mv bst">${esc(cubeIt.bestTxt)}</bdi>` : ''}</div>`;
    body += `<ul>${cubeIt.cx.map(r => `<li>${rxt(r)}</li>`).join('')}</ul>`;
  }
  const sit = playIt && playIt.sit;
  if (sit) body += `<div class="sit"><b>${t('rv.sitLbl')}</b>${t(sit.k, sit.a)}</div>`;
  return `<div class="rv-cur">${head}${body}</div>`;
}
function rvShortWhy(it) {
  const p = it.kind === 'play' ? it : it.play && it.play.q ? it.play : null;
  if (p && p.x) { const r = p.x.find(r => r.k !== 'x.win'); if (r) return rxt(r); }
  const c = it.kind === 'cube' ? it : it.cube;
  if (c && c.cx && c.cx.length) return rxt(c.cx[0]);
  return '';
}
function renderReview() {
  const card = $('#reviewCard');
  if (rv && !lesson && !puzzle && rv.sig !== rvSig() && !rv.running) { rv = null; rvOpen = false; }
  const show = !lesson && !puzzle && rvOpen && rv;
  if (card.classList.contains('show') !== !!show) { card.classList.toggle('show', !!show); pcwRefit(); }
  if (!show) return;
  let html;
  if (rv.running) {
    html = `<div style="font-size:13px;color:var(--muted)">${t('rv.running', { a: rv.done, b: rv.total })}</div><div class="rv-prog"><i style="width:${rv.total ? rv.done / rv.total * 100 : 0}%"></i></div>`;
  } else {
    const st = { 0: { n: 0, best: 0, bad: 0, dubious: 0, loss: 0 }, 1: { n: 0, best: 0, bad: 0, dubious: 0, loss: 0 } };
    for (const it of rv.all || []) {
      const s = st[it.side];
      if (it.kind === 'play') { s.n++; if (it.isBest) s.best++; }
      s.loss += it.loss;
    }
    const list = [];
    for (const [key, it] of rv.items) { const [g, i] = key.split(':').map(Number); if (it.q) { st[it.side][it.q]++; list.push({ g, i, it, ...it }); } }
    // compact overview: one stats row per side, then at most 3 key moments (the biggest losses) with jump buttons
    const chip = s => { const x = st[s], pr = x.n ? (x.loss / x.n * 500) : 0; return `<span class="rv-st"><span class="pdisc p${s}"></span><b>${esc(sideLabel(s))}</b> ${t('rv.acc')} <b>${x.n ? Math.round(x.best / x.n * 100) : 0}%</b> · PR <b title="${t('rv.prTitle')}">${pr.toFixed(1)}</b> · <span class="bad">${t('q.bad')} ${x.bad}</span> <span class="dubious">${t('q.dubious')} ${x.dubious}</span></span>`; };
    const cr = rvCurrent();
    html = bxAllowed() ? '' : cr ? rvCommentHTML(cr.g, cr.i) : `<div class="rv-cur empty">${t('rv.pick')}</div>`;   // (PC review box: the commentary is in the box)
    html += `<div class="rv-sum2">${chip(0)}${chip(1)}</div>`;
    const key = list.slice().sort((a, b) => b.loss - a.loss).slice(0, 3).sort((a, b) => a.g - b.g || a.i - b.i);
    const curKey = cr ? cr.g + ':' + cr.i : '';
    if (key.length) html += `<div class="rv-kh">${t('rv.key')}</div><div class="rv-list">${key.map(x => {
      const lbl = x.kind === 'play' ? `${match.games[x.g].actions[x.i].d.join('')} ${BG.notation(x.played)} → ${BG.notation(x.best)}` : `${t('rv.cube.' + x.sub)} → ${x.bestTxt}`;
      return `<button data-g="${x.g}" data-i="${x.i}" class="${curKey === x.g + ':' + x.i ? 'cur' : ''}"><span class="row"><span class="tag ${x.q}">${t('q.' + x.q)}</span><span class="mv">${match.games.length > 1 ? 'G' + (x.g + 1) + ' ' : ''}<i class="p${x.side}"></i>${lbl}</span><span class="ls">−${x.loss.toFixed(3)}</span></span></button>`;
    }).join('')}</div>`;
    else html += `<div class="rv-note" style="color:#8fe3b8">${t('rv.clean')}</div>`;
  }
  $('#rvBody').innerHTML = html;
}
$('#rvBody').addEventListener('click', e => {
  const b = e.target.closest('button[data-g]'); if (!b) return;
  const g = +b.dataset.g, i = +b.dataset.i;
  rvSel = { g, i };
  viewAt(tlIndex(g, i));
  const it = rv && rv.items.get(g + ':' + i);
  extraArrows = [];
  if (it && it.kind === 'play') {
    const st = stateAt(g, i), a = match.games[g].actions[i];
    const s = st.nRolls === 0 ? (a.d[0] > a.d[1] ? 0 : 1) : st.turn;
    extraArrows = [{ side: s, start: st.pos, moves: it.best, cls: 'hint' }, { side: s, start: st.pos, moves: it.played, cls: 'bad' }];
    renderDice(s, a.d, a.d[0] === a.d[1] ? 0 : [false, false]);
  }
  renderArrows(); renderReview();
});
$('#rvClose').onclick = () => { rvOpen = false; rvSel = null; if (rv && rv.running) rvCancel(); extraArrows = []; renderReview(); renderArrows(); renderKifu(); renderBox(); };   // (the commentary box closes too, as in every game)
$('#btnAnalyze').onclick = () => runReview();
$('#btnResAnalyze').onclick = () => { hideOverlay('#resultOverlay'); runReview(); };

// ====================================================================== PC review box (below the board + right column) and 検討 (study) mode
// While a finished game is reviewed on a PC, a wide box under the board shows the commentary for the next action from
// the shown position (left) and the candidate plays for its roll (right: win chance, equity, gammon chances — the
// "line" of a dice game is its expected outcome). [検討する] lets both sides play on from the shown position with a roll
// chosen or thrown; the record and the graph stay as they are, and [元に戻す] returns at once.
const BX_T = {
  ja: { title: '解説', cand: '候補手', loading: '読み込み中…', running: '分析中… {a}/{b}', study: '検討する', restore: '元に戻す', back: '1手戻す', studying: '検討中', played: '実戦', head: '検討中：{p}の局面から +{m}手', hint: '盤上で駒を動かすか、候補手をクリックして検討できます。出目は選ぶか振ってください。◀ で1手戻し、［元に戻す］で元の局面に戻ります。', over: '終局', last: '直前の手：', none: '—', clickHint: 'クリックでこの手を指して検討', dice: '出目', roll: '振る', win: '勝率', eq: '期待値', gam: 'G {g}% · 被G {l}%', mv: '{n}手目', start: '開始局面', bestIs: '最善：', noMove: '動かせる駒がありません', cube: 'キューブ判断', sum: '{w}の勝ち（{n}点）', acc: '一致率', winOf: '{c} {p}%' },
  en: { title: 'Commentary', cand: 'Candidate plays', loading: 'Loading…', running: 'Analysing… {a}/{b}', study: 'Explore', restore: 'Back to game', back: 'Take back one move', studying: 'Exploring', played: 'played', head: 'Exploring: from {p}, +{m} moves', hint: 'Move checkers on the board or click a candidate to explore. Pick the dice or roll them. ◀ takes one move back, [Back to game] returns to the game position.', over: 'Game over', last: 'Last move: ', none: '—', clickHint: 'Click to play this and explore', dice: 'Dice', roll: 'Roll', win: 'Win', eq: 'Equity', gam: 'G {g}% · opp. G {l}%', mv: 'move {n}', start: 'the start', bestIs: 'Best: ', noMove: 'No legal move', cube: 'Cube decision', sum: '{w} wins ({n} pt)', acc: 'Accuracy', winOf: '{c} {p}%' },
  zh: { title: '解说', cand: '候选着法', loading: '计算中…', running: '分析中… {a}/{b}', study: '研究', restore: '复原', back: '退一步', studying: '研究中', played: '实战', head: '研究中：从{p}的局面起 +{m}手', hint: '可在棋盘上移动棋子，或点击候选着法进行研究。点数可选择或掷骰。◀ 退一步，［复原］回到原局面。', over: '终局', last: '上一手：', none: '—', clickHint: '点击走这一手并研究', dice: '点数', roll: '掷骰', win: '胜率', eq: '期望值', gam: 'G {g}% · 被G {l}%', mv: '第{n}手', start: '开局', bestIs: '最佳：', noMove: '没有可走的棋子', cube: '倍数决策', sum: '{w}获胜（{n}分）', acc: '一致率', winOf: '{c} {p}%' },
  ko: { title: '해설', cand: '후보수', loading: '계산 중…', running: '분석 중… {a}/{b}', study: '검토하기', restore: '되돌리기', back: '한 수 무르기', studying: '검토 중', played: '실전', head: '검토 중: {p} 국면에서 +{m}수', hint: '판 위에서 말을 움직이거나 후보수를 클릭해 검토할 수 있습니다. 주사위 눈은 고르거나 굴리세요. ◀ 로 한 수 무르고, [되돌리기]로 원래 국면으로 돌아갑니다.', over: '종국', last: '직전 수: ', none: '—', clickHint: '클릭하면 이 수를 두고 검토', dice: '눈', roll: '굴리기', win: '승률', eq: '기대값', gam: 'G {g}% · 상대 G {l}%', mv: '{n}수째', start: '시작', bestIs: '최선: ', noMove: '움직일 수 있는 말이 없습니다', cube: '큐브 판단', sum: '{w} 승리 ({n}점)', acc: '일치율', winOf: '{c} {p}%' },
  es: { title: 'Comentario', cand: 'Jugadas candidatas', loading: 'Cargando…', running: 'Analizando… {a}/{b}', study: 'Explorar', restore: 'Volver a la partida', back: 'Deshacer una jugada', studying: 'Explorando', played: 'jugada', head: 'Explorando: desde {p}, +{m}', hint: 'Mueve fichas en el tablero o haz clic en una candidata para explorar. Elige los dados o tíralos. ◀ deshace una jugada, [Volver a la partida] vuelve a la posición original.', over: 'Fin de la partida', last: 'Última jugada: ', none: '—', clickHint: 'Clic para jugar esto y explorar', dice: 'Dados', roll: 'Tirar', win: 'Victoria', eq: 'Equidad', gam: 'G {g}% · G rival {l}%', mv: 'jugada {n}', start: 'el inicio', bestIs: 'Mejor: ', noMove: 'No hay jugada legal', cube: 'Decisión de cubo', sum: 'Gana {w} ({n} pt)', acc: 'Precisión', winOf: '{c} {p}%' },
  fr: { title: 'Commentaire', cand: 'Coups candidats', loading: 'Chargement…', running: 'Analyse… {a}/{b}', study: 'Explorer', restore: 'Revenir à la partie', back: 'Annuler un coup', studying: 'Exploration', played: 'joué', head: 'Exploration : depuis {p}, +{m}', hint: 'Déplacez les dames sur le plateau ou cliquez sur un candidat pour explorer. Choisissez les dés ou lancez-les. ◀ annule un coup, [Revenir à la partie] rétablit la position.', over: 'Partie terminée', last: 'Dernier coup : ', none: '—', clickHint: 'Cliquer pour jouer ceci et explorer', dice: 'Dés', roll: 'Lancer', win: 'Victoire', eq: 'Équité', gam: 'G {g} % · G adv. {l} %', mv: 'coup {n}', start: 'le départ', bestIs: 'Meilleur : ', noMove: 'Aucun coup légal', cube: 'Décision du videau', sum: '{w} gagne ({n} pt)', acc: 'Précision', winOf: '{c} {p} %' },
  pt: { title: 'Comentário', cand: 'Lances candidatos', loading: 'Carregando…', running: 'Analisando… {a}/{b}', study: 'Explorar', restore: 'Voltar à partida', back: 'Voltar um lance', studying: 'Explorando', played: 'jogado', head: 'Explorando: a partir de {p}, +{m}', hint: 'Mova as peças no tabuleiro ou clique em um candidato para explorar. Escolha os dados ou role-os. ◀ volta um lance, [Voltar à partida] retorna à posição original.', over: 'Fim de jogo', last: 'Último lance: ', none: '—', clickHint: 'Clique para jogar isto e explorar', dice: 'Dados', roll: 'Rolar', win: 'Vitória', eq: 'Equidade', gam: 'G {g}% · G adv. {l}%', mv: 'lance {n}', start: 'o início', bestIs: 'Melhor: ', noMove: 'Nenhum lance legal', cube: 'Decisão do cubo', sum: '{w} vence ({n} pt)', acc: 'Precisão', winOf: '{c} {p}%' },
  de: { title: 'Kommentar', cand: 'Kandidatenzüge', loading: 'Wird berechnet…', running: 'Analyse… {a}/{b}', study: 'Untersuchen', restore: 'Zurück zur Partie', back: 'Einen Zug zurück', studying: 'Analysemodus', played: 'gespielt', head: 'Analysemodus: ab {p}, +{m}', hint: 'Ziehe Steine auf dem Brett oder klicke einen Kandidaten an. Wähle die Würfel oder würfle. ◀ nimmt einen Zug zurück, [Zurück zur Partie] stellt die Stellung wieder her.', over: 'Partie beendet', last: 'Letzter Zug: ', none: '—', clickHint: 'Klicken, um dies zu spielen', dice: 'Würfel', roll: 'Würfeln', win: 'Sieg', eq: 'Equity', gam: 'G {g} % · Gegner-G {l} %', mv: 'Zug {n}', start: 'dem Start', bestIs: 'Bester: ', noMove: 'Kein legaler Zug', cube: 'Dopplerentscheidung', sum: '{w} gewinnt ({n} P.)', acc: 'Genauigkeit', winOf: '{c} {p} %' },
  hi: { title: 'टिप्पणी', cand: 'संभावित चालें', loading: 'लोड हो रहा है…', running: 'विश्लेषण… {a}/{b}', study: 'जाँचें', restore: 'वापस खेल पर', back: 'एक चाल वापस', studying: 'जाँच जारी', played: 'खेली गई', head: 'जाँच: {p} से +{m}', hint: 'बोर्ड पर गोटियाँ चलाएँ या किसी संभावित चाल पर क्लिक करें। पासे चुनें या फेंकें। ◀ एक चाल वापस, [वापस खेल पर] मूल स्थिति पर लौटाता है।', over: 'खेल समाप्त', last: 'पिछली चाल: ', none: '—', clickHint: 'यह चाल चलकर जाँचने के लिए क्लिक करें', dice: 'पासे', roll: 'फेंकें', win: 'जीत', eq: 'इक्विटी', gam: 'G {g}% · विरोधी G {l}%', mv: 'चाल {n}', start: 'शुरुआत', bestIs: 'सर्वश्रेष्ठ: ', noMove: 'कोई वैध चाल नहीं', cube: 'क्यूब निर्णय', sum: '{w} जीते ({n} अंक)', acc: 'सटीकता', winOf: '{c} {p}%' },
  ar: { title: 'الشرح', cand: 'النقلات المرشحة', loading: 'جارٍ التحميل…', running: 'جارٍ التحليل… {a}/{b}', study: 'استكشاف', restore: 'العودة إلى المباراة', back: 'التراجع نقلة', studying: 'وضع الاستكشاف', played: 'المُلعوبة', head: 'استكشاف: من {p}، ‎+{m}', hint: 'حرّك القطع على اللوحة أو انقر على نقلة مرشحة للاستكشاف. اختر النرد أو ارمه. ◀ للتراجع نقلة، و[العودة إلى المباراة] للرجوع إلى الوضع الأصلي.', over: 'انتهت المباراة', last: 'النقلة الأخيرة: ', none: '—', clickHint: 'انقر للعب هذه النقلة والاستكشاف', dice: 'النرد', roll: 'ارمِ', win: 'الفوز', eq: 'القيمة المتوقعة', gam: 'G ‏{g}% · G للخصم {l}%', mv: 'النقلة {n}', start: 'البداية', bestIs: 'الأفضل: ', noMove: 'لا توجد نقلة قانونية', cube: 'قرار المكعب', sum: 'فوز {w} ({n} نقطة)', acc: 'الدقة', winOf: '{c} {p}%' },
  ru: { title: 'Комментарий', cand: 'Ходы-кандидаты', loading: 'Загрузка…', running: 'Анализ… {a}/{b}', study: 'Исследовать', restore: 'К партии', back: 'Вернуть ход', studying: 'Исследование', played: 'сыграно', head: 'Исследование: с позиции «{p}», +{m}', hint: 'Двигайте шашки на доске или нажмите на кандидата, чтобы исследовать. Выберите кости или бросьте их. ◀ возвращает один ход, [К партии] — к позиции партии.', over: 'Партия окончена', last: 'Последний ход: ', none: '—', clickHint: 'Нажмите, чтобы сыграть этот ход и исследовать', dice: 'Кости', roll: 'Бросить', win: 'Победа', eq: 'Эквити', gam: 'Марс {g}% · у соп. {l}%', mv: 'ход {n}', start: 'начало', bestIs: 'Лучший: ', noMove: 'Нет возможных ходов', cube: 'Решение по кубу', sum: '{w} побеждает ({n} оч.)', acc: 'Точность', winOf: '{c} {p}%' },
  'zh-TW': { title: '解說', cand: '候選著法', loading: '計算中…', running: '分析中… {a}/{b}', study: '研究', restore: '回到對局', back: '退一步', studying: '研究中', played: '實戰', head: '研究中：從{p}起 +{m}步', hint: '可在棋盤上移動棋子，或點選候選著法來研究。骰子可自選或擲出。◀ 退一步，［回到對局］回到原本的局面。', over: '終局', last: '上一步：', none: '—', clickHint: '點選以走這步並研究', dice: '骰子', roll: '擲骰', win: '勝率', eq: '期望值', gam: 'G {g}% · 被G {l}%', mv: '第{n}步', start: '開局局面', bestIs: '最佳：', noMove: '沒有可走的棋子', cube: '加倍判斷', sum: '{w}獲勝（{n}分）', acc: '一致率', winOf: '{c} {p}%' },
  id: { title: 'Komentar', cand: 'Langkah kandidat', loading: 'Memuat…', running: 'Menganalisis… {a}/{b}', study: 'Jelajahi', restore: 'Kembali ke game', back: 'Mundur satu langkah', studying: 'Menjelajah', played: 'dimainkan', head: 'Menjelajah: dari {p}, +{m} langkah', hint: 'Gerakkan bidak di papan atau klik kandidat untuk menjelajah. Pilih dadu atau lempar. ◀ mundur satu langkah, [Kembali ke game] kembali ke posisi permainan.', over: 'Permainan selesai', last: 'Langkah terakhir: ', none: '—', clickHint: 'Klik untuk memainkan ini dan menjelajah', dice: 'Dadu', roll: 'Lempar', win: 'Menang', eq: 'Ekuitas', gam: 'G {g}% · lawan G {l}%', mv: 'langkah {n}', start: 'awal', bestIs: 'Terbaik: ', noMove: 'Tidak ada langkah sah', cube: 'Keputusan kubus', sum: '{w} menang ({n} poin)', acc: 'Akurasi', winOf: '{c} {p}%' },
  tr: { title: 'Yorum', cand: 'Aday hamleler', loading: 'Yükleniyor…', running: 'Analiz… {a}/{b}', study: 'İncele', restore: 'Oyuna dön', back: 'Bir hamle geri', studying: 'İnceleniyor', played: 'oynanan', head: 'İnceleme: {p} konumundan +{m} hamle', hint: 'Tahtada pulları oynatın veya incelemek için bir adaya tıklayın. Zarları seçin ya da atın. ◀ bir hamle geri alır, [Oyuna dön] oyun konumuna döner.', over: 'Oyun bitti', last: 'Son hamle: ', none: '—', clickHint: 'Bu hamleyi oynayıp incelemek için tıklayın', dice: 'Zar', roll: 'At', win: 'Kazanma', eq: 'Ekuite', gam: 'M {g}% · rakip M {l}%', mv: '{n}. hamle', start: 'başlangıç', bestIs: 'En iyi: ', noMove: 'Yasal hamle yok', cube: 'Küp kararı', sum: '{w} kazandı ({n} sayı)', acc: 'İsabet', winOf: '{c} {p}%' },
};
function bxT(k, v) { let s = (BX_T[LANG] || BX_T.en)[k]; if (s === undefined) s = BX_T.en[k]; return v ? s.replace(/\{(\w+)\}/g, (_, x) => v[x] !== undefined ? v[x] : '') : s; }
function bxAllowed() {
  if (!(HB && HB.on && PCW && !ROT && !lesson && !puzzle && match && rvOpen && rv && rv.sig === rvSig())) return false;
  if (settings.mode === 'online' && window.olLiveNow && olLiveNow()) return false;
  const g = match.games.length - 1;
  return true;   // 分析を押したら手数・対局中かどうかに関係なく下の検討ボックスを出す（共通・2026-11-06）
}
// the action played from the shown position (the box describes it): roll + play, or a cube action
function bxNext() {
  if (!match) return null;
  const [g, a] = curGA(), act = match.games[g].actions[a];
  if (!act) return null;
  const st = stateAt(g, a);
  const side = act.t === 'r' ? (st.nRolls === 0 ? (act.d[0] > act.d[1] ? 0 : 1) : st.turn) : st.turn;
  return { g, a, act, st, side };
}
const bxCache = new Map();
let bxW = null, bxBusy = '', bxWant = null;
// one analysis worker of its own; a newer request replaces a waiting one and a stale answer is dropped
function bxQueue(key, msg) {
  if (bxCache.has(key) || bxBusy === key || (bxWant && bxWant.key === key)) return;
  bxWant = { key, msg }; bxPump();
}
function bxPump() {
  if (bxBusy || !bxWant) return;
  if (!bxW) bxW = makeWorker();
  const { key, msg } = bxWant; bxWant = null; bxBusy = key;
  request(bxW, msg).then(res => {
    bxBusy = '';
    if (res && !res.error) { bxCache.set(key, res); if (bxCache.size > 300) bxCache.delete(bxCache.keys().next().value); }
    if (bxWant) bxPump();
    else if (res) { renderInfo(); renderArrows(); }
  });
}
const bxPlayKey = (pos, side, d) => 'p|' + BG.key(pos) + side + d.join('');
function bxPlays(pos, side, d, played) {
  const key = bxPlayKey(pos, side, d), r = bxCache.get(key);
  if (r) return r;
  const msg = { type: 'analyze', pos: Array.from(pos), side, dice: d.slice(), ply: 1, keep: 8, max: 5, time: 2500 };
  if (played) msg.played = played;
  bxQueue(key, msg); return null;
}
function bxCube(st, g, a, side, kind) {
  const key = 'c|' + BG.key(st.pos) + side + st.cube + kind + g + ':' + a, r = bxCache.get(key);
  if (r) return r;
  bxQueue(key, { type: 'cubeinfo', pos: Array.from(st.pos), side, depth: 1, ctx: ctxAt(g, a, side) }); return null;
}
function studyEval(pos, side) {
  const key = 'e|' + BG.key(pos) + side, r = bxCache.get(key);
  if (r) { const v = r.v, g0 = side === 0 ? v : BG.flip(v); return { p: g0[0], v: g0, g0: g0[1], g1: g0[3] }; }
  bxQueue(key, { type: 'eval', pos: Array.from(pos), side, depth: 0 }); return null;
}
const bxDieRoll = () => [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
function studyTurn() {
  const d = study.dice, side = study.side;
  turn = { side, dice: d.slice(), left: d[0] === d[1] ? [d[0], d[0], d[0], d[0]] : d.slice(), steps: [], pos: study.pos.slice(), start: study.pos.slice(), study: true };
  turn.plays = BG.genPlays(turn.start, side, d[0], d[1]);
  selected = null;
}
function studyStart(moves) {
  if (!bxAllowed() || inStudy() || rollAnimating) return;
  const [g, a] = curGA(), st = stateAt(g, a); if (st.over) return;
  const nx = bxNext();
  if (nx && nx.act.t !== 'r' && moves) return;
  busyToken++; cancelWorker('ai'); thinking = -1; stopPlay();
  const side = st.offered ? st.doubler : nx ? nx.side : st.turn >= 0 ? st.turn : 0;
  const dice = nx && nx.act.t === 'r' ? nx.act.d.slice() : bxDieRoll();
  study = { m: match, ng: match.games.length, na: match.games[match.games.length - 1].actions.length, g, a, base: st, side, pos: st.pos.slice(), dice, hist: [],
    lastSide: st.lastSide, lastMoves: st.lastMoves, savedTurn: turn };
  hintData = null; previewPlay = null; extraArrows = []; rvSel = null; bxHover = null;
  studyTurn(); render(); renderInfo();
  if (moves) studyPlay(moves);
}
async function studyPlay(moves) {
  if (!inStudy() || !turn || turn.locked) return;
  const my = turn;
  if (turn.steps.length) { turn.steps = []; turn.pos = turn.start.slice(); turn.left = turn.dice[0] === turn.dice[1] ? [turn.dice[0], turn.dice[0], turn.dice[0], turn.dice[0]] : turn.dice.slice(); render(); }
  bxHover = null; renderArrows();
  turn.locked = true;
  await playMovesAnimated(moves);
  if (turn !== my || !inStudy()) return;
  turn.locked = false;
  commitTurn();
}
function studyCommit(tt) {
  const moves = tt.steps.map(s => s.code);
  study.hist.push({ pos: tt.start.slice(), side: tt.side, dice: tt.dice.slice(), moves, lastSide: study.lastSide, lastMoves: study.lastMoves });
  study.pos = tt.pos.slice(); study.lastSide = tt.side; study.lastMoves = moves;
  turn = null; selected = null; bxHover = null;
  if (BG.winner(study.pos) < 0) { study.side = 1 - tt.side; study.dice = bxDieRoll(); studyTurn(); }
  render(); renderInfo();
}
function studyBack() {
  if (!inStudy() || (turn && turn.locked)) return;
  if (turn && turn.steps.length) { studyTurn(); SFX.tick(); render(); renderInfo(); return; }
  const h = study.hist.pop(); if (!h) return;
  study.pos = h.pos; study.side = h.side; study.dice = h.dice; study.lastSide = h.lastSide; study.lastMoves = h.lastMoves;
  bxHover = null; studyTurn(); SFX.tick(); render(); renderInfo();
}
function studyDice(d) {
  if (!inStudy() || (turn && turn.locked) || BG.winner(study.pos) >= 0) return;
  study.dice = d; bxHover = null; studyTurn(); render(); renderInfo();
}
// leave study mode: the game's own turn (if one was in progress) comes back as it was
function studyDrop() {
  const was = inStudy(), saved = study ? study.savedTurn : null;
  study = null; bxHover = null;
  if (!was) return false;
  turn = saved;
  if (turn && !turn.ai) { turn.locked = false; turn.steps = []; turn.pos = turn.start.slice(); turn.left = turn.dice[0] === turn.dice[1] ? [turn.dice[0], turn.dice[0], turn.dice[0], turn.dice[0]] : turn.dice.slice(); }
  selected = null;
  return true;
}
function studyExit() {
  if (!studyDrop()) return;
  busyToken++;
  render(); renderInfo(); analyzeCurrent();
  if (!reviewing) { if (turn) { renderButtons(); maybeHint(); } else drive(); }
}
const bxDice = d => `<span class="bx-dice">${d.map(v => `<i>${v}</i>`).join('')}</span>`;
const bxPct = x => (x * 100).toFixed(1) + '%';
function bxRows(list, played, side) {
  const best = list[0].e;
  return list.map((x, j) => `<button class="bx-c${played && x.key === played ? ' played' : ''}${j === 0 ? ' top' : ''}" data-j="${j}" title="${esc(bxT('clickHint'))}"><span class="rk">${j + 1}</span><bdi class="mv">${x.moves.length ? BG.notation(x.moves) : '—'}</bdi>` +
    `<span class="wp">${bxPct(x.v[0])}</span><span class="eq">${fmtE(x.e)}${j ? `<small>${(x.e - best).toFixed(3)}</small>` : ''}</span><span class="pv">${esc(bxT('gam', { g: Math.round(x.v[1] * 100), l: Math.round(x.v[3] * 100) }))}</span>` +
    (played && x.key === played ? `<span class="pl">${esc(bxT('played'))}</span>` : '') + `</button>`).join('');
}
function renderBox() {
  if (!bxReady) return;
  const on = bxAllowed();
  if (!on && study) { if (studyDrop()) setTimeout(() => { render(); renderInfo(); }, 0); }
  if (study && !inStudy()) { study = null; bxHover = null; }
  const was = document.body.classList.contains('rvbox-on');
  document.body.classList.toggle('rvbox-on', on);
  document.body.classList.toggle('in-study', inStudy());
  if (was !== on) pcwRefit();
  $('#studyBadge').textContent = bxT('studying');
  if (!on) { bxRowsData = null; return; }
  const st = inStudy();
  let left = '', right = '', diceRow = '';
  bxRowsData = null;
  if (st) {
    const [g] = curGA(), p0 = study.a ? bxT('mv', { n: study.a + 1 }) : bxT('start');
    left = `<p class="bx-hd"><b>${esc(bxT('head', { p: (match.games.length > 1 ? 'G' + (g + 1) + ' ' : '') + p0, m: study.hist.length }))}</b></p>`;
    const h = study.hist[study.hist.length - 1];
    if (h) {
      let tag = '', bestTxt = '';
      const r = bxCache.get(bxPlayKey(h.pos, h.side, h.dice));
      if (r && r.list && r.list.length) {
        const q = h.pos.slice(); for (const c of h.moves) BG.apply(q, h.side, BG.mvFrom(c), BG.mvTo(c));
        const k = BG.key(q), mine = r.list.find(x => x.key === k);
        if (mine) { const loss = Math.max(0, r.list[0].e - mine.e), cls = qualOf(loss, r.list[0].key === k); tag = `<span class="tag ${cls}">${esc(t('q.' + cls))}</span>${cls !== 'best' ? `<span class="ls">−${loss.toFixed(3)}</span>` : ''}`; if (cls !== 'best') bestTxt = `<p>${esc(bxT('bestIs'))}<bdi class="mv">${h.dice.join('')} ${BG.notation(r.list[0].moves)}</bdi></p>`; }
      }
      left += `<p>${esc(bxT('last'))}<span class="pdisc p${h.side}"></span> <bdi class="mv">${h.dice.join('')} ${h.moves.length ? BG.notation(h.moves) : esc(t('nomove'))}</bdi> ${tag}</p>${bestTxt}`;
    } else left += `<p class="bx-note">${esc(bxT('hint'))}</p>`;
    // right: the dice (pick or roll) and the candidates for them
    const over = BG.winner(study.pos) >= 0;
    if (over) right = `<p class="bx-note">${esc(bxT('over'))}</p>`;
    else {
      const d = study.dice;
      diceRow = `<div class="bx-dsel"><span class="lb">${esc(bxT('dice'))}</span>${[0, 1].map(i => `<span class="dg">${[1, 2, 3, 4, 5, 6].map(v => `<button data-di="${i}" data-dv="${v}" class="${d[i] === v ? 'sel' : ''}">${v}</button>`).join('')}</span>`).join('')}<button class="bx-roll" id="bxRoll">🎲 ${esc(bxT('roll'))}</button></div>`;
      const r = bxPlays(study.pos, study.side, d);
      if (!r) right = `<p class="bx-note bx-load">${esc(bxT('loading'))}</p>`;
      else if (!r.list || !r.list.length || (r.list.length === 1 && !r.list[0].moves.length)) right = `<p class="bx-note">${esc(bxT('noMove'))}</p>`;
      else { right = bxRows(r.list, '', study.side); bxRowsData = { side: study.side, start: study.pos, list: r.list }; }
    }
  } else {
    const nx = bxNext();
    if (rv.running) left = `<p class="bx-note">${esc(bxT('running', { a: rv.done, b: rv.total }))}</p>`;
    else if (nx) {
      const lbl = (match.games.length > 1 ? 'G' + (nx.g + 1) + ' · ' : '') + bxT('mv', { n: nx.a + 1 });
      left = `<p class="bx-hd"><b>${esc(lbl)}</b> <span class="pdisc p${nx.side}"></span> ${esc(sideLabel(nx.side))}${nx.act.t === 'r' ? ' ' + bxDice(nx.act.d) : ''}</p>` + rvCommentHTML(nx.g, nx.a);
    } else {
      const [g, a] = curGA(), s = stateAt(g, a);
      if (s.over) left = `<p class="bx-hd"><b>${esc(bxT('sum', { w: sideLabel(s.winner), n: s.points }))}</b></p>`;
      const acc = [0, 1].map(sd => { let n = 0, b = 0; for (const it of rv.all || []) if (it.side === sd && it.kind === 'play') { n++; if (it.isBest) b++; } return `<p><span class="pdisc p${sd}"></span> ${esc(sideLabel(sd))} · ${esc(bxT('acc'))} <b>${n ? Math.round(b / n * 100) : 0}%</b></p>`; }).join('');
      left += acc;
    }
    if (!nx) right = `<p class="bx-note">${esc(bxT('over'))}</p>`;
    else if (nx.act.t === 'r') {
      const after = nx.st.pos.slice(); for (const c of nx.act.m) BG.apply(after, nx.side, BG.mvFrom(c), BG.mvTo(c));
      const pk = BG.key(after), r = bxPlays(nx.st.pos, nx.side, nx.act.d, pk);
      if (!r) right = `<p class="bx-note bx-load">${esc(bxT('loading'))}</p>`;
      else if (!r.list || r.list.length < 1 || !r.list[0].moves.length) right = `<p class="bx-note">${esc(bxT('noMove'))}</p>`;
      else { right = bxRows(r.list, pk, nx.side); bxRowsData = { side: nx.side, start: nx.st.pos, list: r.list }; if (r.played && !r.list.some(x => x.key === pk)) right += `<div class="bx-c played other"><span class="rk">…</span><bdi class="mv">${BG.notation(r.played.moves)}</bdi><span class="wp">${bxPct(r.played.v[0])}</span><span class="eq">${fmtE(r.played.e)}<small>${(r.played.e - r.list[0].e).toFixed(3)}</small></span><span class="pv"></span><span class="pl">${esc(bxT('played'))}</span></div>`; }
    } else {
      // cube action: the cube analysis of the doubler's position
      const doubler = nx.act.t === 'd' ? nx.side : nx.st.doubler;
      const r = bxCube(nx.st, nx.g, nx.a, doubler, nx.act.t);
      if (!r) right = `<p class="bx-note bx-load">${esc(bxT('loading'))}</p>`;
      else if (r.cube) {
        const c = r.cube, v = r.v;
        const rec = nx.act.t === 'd' ? (c.double ? (c.take ? t('hint.dt') : t('hint.dp')) : t('hint.nd')) : (c.take ? t('hint.take') : t('hint.pass'));
        right = `<div class="bx-cube"><p><b>${esc(bxT('cube'))}</b> · ${esc(rec)}</p><p>${t('hint.win', { p: (v[0] * 100).toFixed(1), g: (v[1] * 100).toFixed(1), l: (v[3] * 100).toFixed(1) })}</p><p class="mono">ND ${fmtE(c.nd)} · D/T ${fmtE(c.dt)} · D/P ${fmtE(c.dp)}</p></div>`;
      }
    }
  }
  $('#bxCoach').innerHTML = left;
  $('#bxCands').innerHTML = diceRow + `<div class="bx-list">${right}</div>`;
  $('#bxTitle').textContent = bxT('title'); $('#bxCandT').textContent = bxT('cand');
  const bs = $('#bxStudy'), br = $('#bxRestore'), bb = $('#bxBack');
  bs.textContent = bxT('study'); br.textContent = bxT('restore'); bb.title = bxT('back');
  const [g0, a0] = curGA();
  bs.disabled = !st && stateAt(g0, a0).over;
  bs.classList.toggle('hidden', st); br.classList.toggle('hidden', !st); bb.classList.toggle('hidden', !st);
  bb.disabled = !st || (!study.hist.length && !(turn && turn.steps.length));
}
$('#bxCands').addEventListener('pointerover', e => {
  const b = e.target.closest('.bx-c[data-j]'), j = b ? +b.dataset.j : -1;
  const want = j >= 0 && bxRowsData && bxRowsData.list[j] ? { side: bxRowsData.side, start: bxRowsData.start, moves: bxRowsData.list[j].moves, cls: 'cand', j } : null;
  if ((want && want.j) !== (bxHover && bxHover.j) || !!want !== !!bxHover) { bxHover = want; renderArrows(); }
});
$('#bxCands').addEventListener('pointerleave', () => { if (bxHover) { bxHover = null; renderArrows(); } });
$('#bxCands').addEventListener('click', e => {
  const dv = e.target.closest('button[data-dv]');
  if (dv) { const d = study ? study.dice.slice() : [1, 1]; d[+dv.dataset.di] = +dv.dataset.dv; studyDice(d); return; }
  if (e.target.closest('#bxRoll')) { SFX.tick(); studyDice(bxDieRoll()); return; }
  const b = e.target.closest('.bx-c[data-j]'); if (!b || !bxRowsData) return;
  const x = bxRowsData.list[+b.dataset.j]; if (!x) return;
  if (inStudy()) studyPlay(x.moves); else studyStart(x.moves);
});
$('#bxStudy').onclick = () => studyStart();
$('#bxRestore').onclick = () => studyExit();
$('#bxBack').onclick = () => studyBack();
bxReady = true;
// review (not exploring): the board shows the dice of the roll the box describes
function bxShowNext() { if (inStudy() || !document.body.classList.contains('rvbox-on') || rvSel) return false; const nx = bxNext(); return !!(nx && nx.act.t === 'r'); }

// ====================================================================== share / load
function encodeMatch() { return `${match.seed}.${match.len}.${match.cube ? 1 : 0}.` + match.games.map(gm => BG.encodeGame(gm.actions)).join('~'); }
function parseMatchText(v) {
  v = (v || '').trim(); let n;
  const h = v.match(/#(.*)$/);
  if (h) { const q = new URLSearchParams(h[1]); if (!q.has('k')) return null; v = q.get('k') || ''; if (q.has('n')) n = parseInt(q.get('n'), 10); }
  const m = v.match(/^([a-z0-9]{1,24})\.(\d{1,2})\.([01])\.([0-9A-Za-z~\-]*)$/);
  if (!m) return null;
  return { seed: m[1], len: +m[2], cube: m[3] === '1', games: m[4] ? m[4].split('~') : [''], n };
}
function buildMatch(r) {
  const mt = { seed: r.seed, len: r.len, cube: r.cube, games: [] };
  let score = [0, 0], crawUsed = false;
  for (let g = 0; g < r.games.length; g++) {
    const d = BG.decodeGame(r.games[g]);
    if (d.error) return { error: d.error, g };
    const craw = r.len > 0 && !crawUsed && (score[0] === r.len - 1 || score[1] === r.len - 1);
    if (craw) crawUsed = true;
    mt.games.push({ actions: d.actions, start: score.slice(), crawford: craw });
    const st = BG.replay(d.actions);
    if (g < r.games.length - 1) { if (!st.over) return { error: d.actions.length + 1, g }; score[st.winner] += st.points; }
  }
  return { match: mt };
}
function openLoaded(mt, n) {
  ['#resultOverlay', '#newOverlay', '#lessonOverlay', '#puzzleOverlay', '#pasteOverlay'].forEach(hideOverlay);
  if (lesson || puzzle) { savedGame = null; exitSpecial(); }
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); rvCancel(); rv = null; rvOpen = false; thinking = -1;
  settings.mode = 'pvp'; view = 0;
  match = mt; evals = new Map(); turn = null; hintData = null;
  gameOverShown = new Set();
  match.games.forEach((gm, g) => { if (BG.replay(gm.actions).over) gameOverShown.add(g + ':' + gm.actions.length); });
  cur = n === undefined || isNaN(n) ? latestIdx() : Math.max(0, Math.min(latestIdx(), n));
  reviewing = cur !== latestIdx();
  updateCommit(); save(); render(); renderInfo(); analyzeCurrent(); if (!reviewing) drive();
}
function loadText(v) {
  const r = parseMatchText(v);
  if (!r) { toast(t('paste.invalid'), 2200); return false; }
  const b = buildMatch(r);
  if (b.error) { toast(t('paste.bad', { n: b.error, g: b.g + 1 }), 2500); return false; }
  openLoaded(b.match, r.n);
  toast(t('paste.loaded', { n: b.match.games.reduce((s, gm) => s + gm.actions.length, 0) }), 1800);
  return true;
}
function loadFromHash() {
  const h = location.hash.slice(1); if (!h) return false;
  if (!new URLSearchParams(h).has('k')) return false;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  return loadText('#' + h);
}
window.addEventListener('hashchange', () => { if (/[#&]k=/.test(location.hash)) loadFromHash(); });
function shareUrl() { return location.origin + location.pathname + '#k=' + encodeMatch() + (cur < latestIdx() ? '&n=' + cur : ''); }
// 共有: GNU Backgammon / Jellyfish match text (.mat), URL, board diagram (shared/export.js)
function bgMat() {
  const nm = s => String(RecordExport.name(s, playerName(s)) || pname(s)).replace(/[\s:]+/g, '_').slice(0, 20) || ('Player' + (s + 1));
  const d = new Date(), date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  let txt = `; [Site "core-calmdust.github.io/aicoding/board/backgammon"]\n; [Player 1 "${nm(0)}"]\n; [Player 2 "${nm(1)}"]\n; [EventDate "${date}"]\n; [Variation "Backgammon"]\n${match.len ? '' : '; [Jacoby "Off"]\n'}\n ${match.len || 0} point match\n`;
  match.games.forEach((gm, g) => {
    txt += `\n Game ${g + 1}\n ${(nm(0) + ' : ' + gm.start[0]).padEnd(32)}${nm(1)} : ${gm.start[1]}\n`;
    const p = BG.initial(), rows = []; let row = null, first = true;
    gm.actions.forEach((a, i) => {
      const s = actorOf(g, i); let x;
      if (a.t === 'r') {
        const mv = a.m.map(c => { const f = BG.mvFrom(c), to = BG.mvTo(c), code = BG.apply(p, s, f, to); return `${f}/${to}${BG.mvHit(code) ? '*' : ''}`; });
        const dd = first && s === 1 ? `${a.d[1]}${a.d[0]}` : `${a.d[0]}${a.d[1]}`; first = false;
        x = `${dd}: ${mv.join(' ')}`.trim();
      } else if (a.t === 'd') x = ` Doubles => ${stateAt(g, i).cube * 2}`;
      else if (a.t === 'k') x = ' Takes';
      else if (a.t === 'p') x = ' Drops';
      else return;
      if (s === 0 || !row || row[1] != null) { row = [s === 0 ? x : null, s === 1 ? x : null]; rows.push(row); if (s === 1) return; }
      else row[1] = x;
    });
    rows.forEach((r, k) => { txt += `${String(k + 1).padStart(3)}) ${(r[0] || '').padEnd(28)}${r[1] || ''}`.replace(/\s+$/, '') + '\n'; });
    const st = stateAt(g, gm.actions.length);
    if (st.over) { const sc = scoreAfter(g), won = match.len && sc[st.winner] >= match.len; txt += `${st.winner ? ' '.repeat(38) : '      '}Wins ${st.points} point${st.points > 1 ? 's' : ''}${won ? ' and the match' : ''}\n`; }
  });
  return txt;
}
// the moves of game g up to action ai for the diagram's move list: "1. 31: 8/5 6/5 42: 13/9 24/22", one row per pair of turns
function bgTokens(g, ai) {
  const gm = match.games[g], rows = []; let row = null;
  gm.actions.slice(0, ai).forEach((a, i) => {
    const s = actorOf(g, i), x = a.t === 'r' ? `${a.d[0]}${a.d[1]}: ${a.m.length ? BG.notation(a.m) : '—'}` : a.t === 'd' ? `Doubles ${stateAt(g, i).cube * 2}` : a.t === 'k' ? 'Takes' : a.t === 'p' ? 'Drops' : '';
    if (!x) return;
    if (s === 0 || !row || row[1] != null) { row = [s === 0 ? x : null, s === 1 ? x : null]; rows.push(row); } else row[1] = x;
  });
  const tk = []; rows.forEach((r, k) => { tk.push((k + 1) + '.', r[0] || '…'); if (r[1]) tk.push(r[1]); });
  return tk;
}
async function bgDiagram(mode) {
  const RX = RecordExport, [g, ai] = curGA(), st = stateAt(g, ai), pos = st.pos, P = 40, R = P / 2 - 1.5, gm = match.games[g];
  await RX.fonts();
  const TW = P * 1.3, BW = P * 12 + P + TW * 2, BH = P * 11.4, ink = '#161616';
  let cap = RX.tx('start');
  if (ai) { const a = gm.actions[ai - 1], s = actorOf(g, ai - 1); cap = `${pname(s)} ` + (a.t === 'r' ? `${a.d[0]}${a.d[1]}: ${a.m.length ? BG.notation(a.m) : '—'}` : a.t === 'd' ? `Doubles => ${stateAt(g, ai - 1).cube * 2}` : a.t === 'k' ? 'Takes' : a.t === 'p' ? 'Drops' : ''); }
  if (st.over) cap += `　${pname(st.winner)} +${st.points}`;
  if (match.len) cap += `　${match.len}-pt · ${gm.start[0]}–${gm.start[1]}${match.games.length > 1 ? ` · Game ${g + 1}` : ''}`;
  const col = s => s ? '#1d1d1d' : '#ffffff';
  const pl = [0, 1].map(s => ({ name: `${pname(s)}${RX.name(s, playerName(s)) ? ' ' + RX.name(s, playerName(s)) : ''} · ${BG.pips(pos, s)} pips`, swatch: (gg, x, y, r) => RX.disc(gg, x, y, r, col(s), ink, 1.3) }));
  return RX.sheet({ bw: BW + 4, bh: BH + 50, title: t('meta.title').split(/[|｜—–]/)[0].trim() || 'Backgammon', caption: cap, players: pl, moves: mode === 'moves' ? bgTokens(g, ai) : null, path: 'backgammon', titleFont: RX.SERIF, draw: (gg, x0, y0) => {
    const ox = x0 + 2 + TW, oy = y0 + 22, half = P * 6, bar = P, H = BH;
    const colX = c => ox + (c < 6 ? c * P : c * P + bar) + P / 2;
    gg.fillStyle = '#fbfaf6'; gg.fillRect(ox - TW, oy, BW, H);
    gg.strokeStyle = ink; gg.lineWidth = 2.4; gg.strokeRect(ox - TW, oy, BW, H);
    gg.lineWidth = 1.2; gg.strokeRect(ox, oy, half * 2 + bar, H);
    gg.fillStyle = '#ecebe5'; gg.fillRect(ox + half, oy, bar, H); gg.strokeRect(ox + half, oy, bar, H);
    gg.strokeRect(ox + half * 2 + bar, oy, TW, H);
    // points: column c (0..11 left to right); bottom = side 0's points 12..1, top = 13..24
    for (let c = 0; c < 12; c++) for (const top of [true, false]) {
      const x = colX(c) - P / 2, yb = top ? oy : oy + H, dir = top ? 1 : -1, pt = top ? 13 + c : 12 - c;
      gg.beginPath(); gg.moveTo(x + 1, yb); gg.lineTo(x + P / 2, yb + dir * P * 4.6); gg.lineTo(x + P - 1, yb); gg.closePath();
      gg.fillStyle = (c + (top ? 0 : 1)) & 1 ? '#bdbdb6' : '#fff'; gg.fill(); gg.lineWidth = 1; gg.strokeStyle = '#555'; gg.stroke();
      gg.fillStyle = '#333'; gg.font = `600 12px ${RX.SANS}`; gg.textAlign = 'center'; gg.textBaseline = 'middle';
      gg.fillText(String(pt), x + P / 2, top ? oy - 11 : oy + H + 12);
    }
    const stack = (x, n, top, s, ybase) => {
      const shown = Math.min(n, 5);
      for (let k = 0; k < shown; k++) { const y = top ? ybase + R + 1 + k * (2 * R + 1) : ybase - R - 1 - k * (2 * R + 1); RX.disc(gg, x, y, R, col(s), ink, 1.3); }
      if (n > 5) { const y = top ? ybase + R + 1 + 4 * (2 * R + 1) : ybase - R - 1 - 4 * (2 * R + 1); gg.fillStyle = s ? '#fff' : ink; gg.font = `700 15px ${RX.SANS}`; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(String(n), x, y + 0.5); }
    };
    for (let i = 1; i <= 24; i++) for (const s of [0, 1]) {
      const n = pos[s * 26 + i]; if (!n) continue;
      const q = s ? 25 - i : i, top = q >= 13, c = top ? q - 13 : 12 - q;
      stack(colX(c), n, top, s, top ? oy : oy + H);
    }
    // bar: side 0 waits in the upper half, side 1 in the lower half; borne-off checkers as slabs in the right tray
    for (const s of [0, 1]) { const n = pos[s * 26 + 25]; if (n) stack(ox + half + bar / 2, n, false, s, s ? oy + H - P * 0.6 : oy + H / 2 - 4); }
    for (const s of [0, 1]) {
      const n = pos[s * 26]; if (!n) continue; const tx = ox + half * 2 + bar + 5, w = TW - 10;
      for (let k = 0; k < n; k++) { const y = s ? oy + 6 + k * 9 : oy + H - 14 - k * 9; gg.fillStyle = col(s); gg.strokeStyle = ink; gg.lineWidth = 1; gg.fillRect(tx, y, w, 7); gg.strokeRect(tx, y, w, 7); }
    }
    // cube: centred on the left when nobody owns it, else beside its owner
    if (match.cube && match.len !== 1) { const cs = P * 0.82, cx = ox - TW / 2 - cs / 2, cy = st.owner < 0 ? oy + H / 2 - cs / 2 : st.owner === 0 ? oy + H - cs - 8 : oy + 8; gg.fillStyle = '#fff'; gg.strokeStyle = ink; gg.lineWidth = 1.6; gg.beginPath(); gg.roundRect(cx, cy, cs, cs, 5); gg.fill(); gg.stroke(); gg.fillStyle = ink; gg.font = `800 ${cs * 0.48}px ${RX.SANS}`; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(String(st.cube === 1 ? 64 : st.cube), cx + cs / 2, cy + cs / 2 + 1); }
    // dice of the last roll, on the mover's half
    if (st.dice && st.lastSide >= 0 && !st.offered) {
      const ds = P * 0.7, cx = st.lastSide === 0 ? ox + half + bar + half / 2 : ox + half / 2, cy = oy + H / 2;
      st.dice.forEach((d, k) => { const x = cx + (k ? 4 : -ds - 4), y = cy - ds / 2; gg.fillStyle = col(st.lastSide); gg.strokeStyle = ink; gg.lineWidth = 1.4; gg.beginPath(); gg.roundRect(x, y, ds, ds, 5); gg.fill(); gg.stroke();
        const pip = [[], [[.5, .5]], [[.25, .25], [.75, .75]], [[.25, .25], [.5, .5], [.75, .75]], [[.25, .25], [.75, .25], [.25, .75], [.75, .75]], [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], [[.25, .22], [.75, .22], [.25, .5], [.75, .5], [.25, .78], [.75, .78]]][d];
        gg.fillStyle = d === 1 ? '#d0121c' : st.lastSide ? '#fff' : ink; for (const [u, v] of pip) { gg.beginPath(); gg.arc(x + u * ds, y + v * ds, ds * (d === 1 ? 0.11 : 0.085), 0, 7); gg.fill(); } });
    }
  } });
}
RecordExport.attach({ btn: '#btnShare', key: 'backgammon', title: 'Backgammon', lang: () => LANG, toast: m => toast(m, 1500),
  empty: () => !match || !match.games.some(gm => gm.actions.length) || !!lesson || !!puzzle, emptyMsg: () => t('nokifu'),
  formats: () => [{ id: 'mat', label: 'MAT (GNU BG)', ext: 'mat', text: bgMat }],
  sides: () => [{ label: pname(0), name: playerName(0) }, { label: pname(1), name: playerName(1) }],
  url: shareUrl, image: { modes: ['board', 'moves'], draw: bgDiagram } });
$('#btnPaste').onclick = () => { $('#pasteText').value = ''; showOverlay('#pasteOverlay'); setTimeout(() => $('#pasteText').focus(), 50); };
$('#pasteCancel').onclick = () => hideOverlay('#pasteOverlay');
$('#pasteOk').onclick = () => { const v = $('#pasteText').value; if (!v.trim()) { toast(t('nokifu')); return; } loadText(v); };
$('#pasteText').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#pasteOk').click(); } else if (e.key === 'Escape') hideOverlay('#pasteOverlay'); });
$('#btnCopy').onclick = async () => {
  if (!match || !match.games.some(gm => gm.actions.length)) { toast(t('nokifu')); return; }
  let txt = `Backgammon V2 — ${match.len ? match.len + '-point match' : 'money game'} · seed ${match.seed}\n`;
  match.games.forEach((gm, g) => {
    txt += `\nGame ${g + 1} (${pname(0)} ${gm.start[0]} - ${pname(1)} ${gm.start[1]})${gm.crawford ? ' Crawford' : ''}\n`;
    gm.actions.forEach((a, i) => {
      const s = actorOf(g, i);
      const line = a.t === 'r' ? `${a.d[0]}${a.d[1]}: ${a.m.length ? BG.notation(a.m) : '(no move)'}` : a.t === 'd' ? `Doubles => ${stateAt(g, i).cube * 2}` : a.t === 'k' ? 'Takes' : a.t === 'p' ? 'Passes' : 'Resigns';
      txt += `${pname(s)} ${line}\n`;
    });
    const st = stateAt(g, gm.actions.length);
    if (st.over) txt += `${pname(st.winner)} wins ${st.points} point(s)\n`;
  });
  txt += `\n${location.origin + location.pathname}#k=${encodeMatch()}\n`;
  try { await navigator.clipboard.writeText(txt); toast(t('copied')); } catch (e) { toast(t('copyFail'), 2000); }
};

// ====================================================================== "対局" popup and nav
function rsInProgress() { if (lesson || puzzle || !match) return false; const g = match.games.length - 1, gm = match.games[g]; return !matchOver() && (gm.actions.length > 0 || g > 0) && !(match.len === 0 && stateAt(g, gm.actions.length).over); }
function rsViewing() { return !lesson && !puzzle && reviewing; }
function rsOpen() {
  if (inStudy()) studyExit();
  if (settings.mode === 'online') { viewAt(latestIdx()); return; }
  if (!rsInProgress() && !rsViewing()) { openNewDialog(); return; }
  $('#rsText').textContent = rsViewing() ? t('rs.viewing') : t('rs.playing');
  showOverlay('#resumeOverlay');
}
$('#rsCancel').onclick = () => hideOverlay('#resumeOverlay');
$('#rsRestart').onclick = () => { hideOverlay('#resumeOverlay'); openNewDialog(); };
$('#rsResume').onclick = () => { hideOverlay('#resumeOverlay'); if (settings.mode === 'online') { if (reviewing) resumeHere(); return; } openNewDialog(true); };   // the settings dialog in resume mode
let playTimer = 0;
function stopPlay() { clearInterval(playTimer); playTimer = 0; $('#navPlay').classList.remove('playing'); }
function navGo(what) {
  if (lesson || puzzle || !match) return;
  if (inStudy()) studyExit();
  const N = latestIdx();
  if (what === 'play') {
    if (playTimer) { stopPlay(); return; }
    if (cur >= N) viewAt(0);
    $('#navPlay').classList.add('playing');
    playTimer = setInterval(() => { if (lesson || puzzle || cur >= latestIdx()) { stopPlay(); return; } viewAt(cur + 1); }, 900);
    return;
  }
  stopPlay();
  const to = what === 'first' ? 0 : what === 'last' ? N : what === 'prev' ? cur - 1 : cur + 1;
  if (to < 0 || to > N || to === cur) return;
  viewAt(to);
}
$('#navBar').addEventListener('click', e => { const b = e.target.closest('button[data-n]'); if (b) navGo(b.dataset.n); });
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
  if (document.querySelector('.overlay.show') || lesson || puzzle || inStudy()) return;   // (no record navigation while exploring)
  const k = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'last', ArrowDown: 'first', ' ': 'play' }[e.key];
  if (!k) return;
  e.preventDefault(); if (tg && tg.blur && tg !== document.body) tg.blur();
  navGo(k);
});
// clicking outside a dialog = its close button
(() => {
  const OUTSIDE = { landTipOverlay: '#ltKeep', newOverlay: '#btnCancelNew', resultOverlay: '#btnReview', pasteOverlay: '#pasteCancel', puzzleOverlay: '#pzClose', resumeOverlay: '#rsCancel', rulesOverlay: '#rulesClose' };
  document.querySelectorAll('.overlay').forEach(o => {
    let down = false;
    o.addEventListener('pointerdown', e => { down = e.target === o; });
    o.addEventListener('click', e => {
      if (e.target !== o || !down) return; down = false;
      if (o.id === 'lessonOverlay') { if (!$('#lessonDoneView').classList.contains('hidden')) $('#btnLessonQuit2').click(); else $('#btnLessonClose').click(); return; }
      const b = OUTSIDE[o.id] && $(OUTSIDE[o.id]);
      if (b) b.click(); else o.classList.remove('show');
    });
  });
})();

// ====================================================================== lessons & puzzles (shared helpers)
// positions in data files: 52 hex digits (side 0 then side 1, index 0..25 each); plays: moves as letter pairs (from, to)
function decPos(s) { const p = new Int8Array(52); for (let i = 0; i < 52; i++) p[i] = parseInt(s[i], 16); return p; }
function decMoves(p, side, s) { const q = p.slice(), out = []; for (let i = 0; i < s.length; i += 2) { const f = s.charCodeAt(i) - 65, to = s.charCodeAt(i + 1) - 65; out.push(BG.apply(q, side, f, to)); } return { moves: out, pos: q }; }
let savedGame = null;
function stashGame() { if (!lesson && !puzzle && match) savedGame = { match, cur, view, humanSide, evals, gameOverShown }; }
function exitSpecial() {
  if (!lesson && !puzzle) return;
  if (lesson && lesson.op && window.OPH) OPH.stop();
  lesson = null; puzzle = null; marks = []; extraArrows = []; previewPlay = null; turn = null; document.body.classList.remove('in-ramp');
  document.body.classList.remove('in-lesson', 'in-puzzle', 'in-study', 'st-end');
  $('#lessonCard').style.minHeight = ''; $('#lsHint').style.display = ''; $('#lsNext').style.display = ''; $('#lsNext').style.opacity = ''; $('#lsAuto').classList.add('hidden');
  busyToken++; cancelWorker('ai'); cancelWorker('ana');
  if (savedGame) { ({ match, cur, view, humanSide, evals, gameOverShown } = savedGame); savedGame = null; }
  if (!match) match = newMatch(null, settings.matchLen, settings.cube);
  // the game we come back to: a game that is already over never shows its result again (only a game ending right now does)
  try { match.games.forEach((gm, g) => { if (stateAt(g, gm.actions.length).over) gameOverShown.add(g + ':' + gm.actions.length); }); } catch (e) {}
  reviewing = cur !== latestIdx(); hintData = null;
}
function quitSpecial() { exitSpecial(); render(); renderInfo(); analyzeCurrent(); if (!reviewing) drive(); }
// set up a problem position on the board: a one-off match whose state is the given position
function setupProblem(p, side, dice) {
  match = { seed: 'lesson', len: 0, cube: false, games: [{ actions: [], start: [0, 0], crawford: false }] };
  cur = 0; reviewing = false; view = side; evals = new Map();
  lesson && (lesson.posOverride = null);
  // a fake state: we drive the interactive turn directly from p
  turn = { side, dice, left: dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : dice.slice(), steps: [], pos: p.slice(), start: p.slice() };
  turn.plays = BG.genPlays(p, side, dice[0], dice[1]);
  selected = null; marks = []; extraArrows = []; previewPlay = null;
}
// shownState() for special modes uses turn.pos; the cube/scores come from the dummy match
function problemPoints(n, rank) { if (n <= 1 || rank === 0) return 20; return Math.max(0, Math.round(20 * (n - 1 - rank) / (n - 1))); }
function miniBoardSVG(p, side, opts) {   // always drawn with the standard (tall) geometry
  const flat = G.FLAT, fh = G.H, fu = G.U; if (flat) setGeom(false);
  try { return miniBoardSVG0(p, side, opts); } finally { if (flat) setGeom(true, fh, fu); }
}
// the board of the small diagrams in the current skin's flat colours: fields (marquetry rings as bands), points, tray, gold line
function miniBase(S) {
  const m = curSkin().mini, ln = m.line;
  let s = '';
  for (const x0 of [G.LX, G.RX]) {
    s += `<rect x="${x0 * S}" y="${G.TOP * S}" width="${6 * S}" height="${11 * S}" fill="${m.felt}"/>`;
    if (m.rings) m.rings.forEach((c, k) => { s += `<rect x="${x0 * S}" y="${(G.TOP + 3.3 + k * 0.9) * S}" width="${6 * S}" height="${0.9 * S}" fill="${c}" opacity=".85"/>`; });
    for (let i = 0; i < 6; i++) { const x = (x0 + i) * S, st = ln ? ` stroke="${ln}" stroke-width=".5" stroke-opacity=".7"` : ''; s += `<path d="M${x + 1} ${G.TOP * S}L${x + S - 1} ${G.TOP * S}L${x + S / 2} ${(G.TOP + 4.6) * S}Z" fill="${i % 2 ? m.b : m.a}"${st}/><path d="M${x + 1} ${G.BOT * S}L${x + S - 1} ${G.BOT * S}L${x + S / 2} ${(G.BOT - 4.6) * S}Z" fill="${i % 2 ? m.a : m.b}"${st}/>`; }
  }
  s += `<rect x="${G.TX * S}" y="${G.TOP * S}" width="${G.TW * S}" height="${11 * S}" rx="3" fill="${m.tray}"/>`;
  if (ln) s += `<rect x="${G.LX * S - 2}" y="${G.TOP * S - 2}" width="${(G.RE - G.LX) * S + 4}" height="${11 * S + 4}" rx="2" fill="none" stroke="${ln}" stroke-width="1"/>`;
  return s;
}
const ckPal = sd => (window.BGTheme && BGTheme.CK[settings.ck[sd]]) || null;
const ckFlat = sd => { const c = ckPal(sd); return c ? c.flat : sd ? '#202328' : '#e2c275'; };
const ckEdge = sd => { const c = ckPal(sd); return c ? c.edge : sd ? '#c9ccd2' : '#7a5c22'; };
function miniBoardSVG0(p, side, opts) {
  opts = opts || {};
  const S = 20, W = 15.85 * S, H = 12 * S;
  let s = `<svg class="mini" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" rx="8" fill="${curSkin().mini.frame}"/>`;
  s += miniBase(S);
  const v0 = view; view = side;
  // highlighted zones [side, fromPt, toPt, colour] (points in that side's numbering)
  for (const z of opts.zones || []) for (let pt = Math.min(z[1], z[2]); pt <= Math.max(z[1], z[2]); pt++) {
    const vp = toV(z[0], pt), x = slotX(vp), top = vp >= 13;
    s += `<rect x="${(x - .5) * S + 1}" y="${(top ? G.TOP : G.MID + .15) * S}" width="${S - 2}" height="${(G.MID - G.TOP - .15) * S}" rx="3" fill="${z[3] || 'rgba(255,226,140,.28)'}"/>`;
  }
  if (p) for (const sd of [0, 1]) for (let pt = 1; pt <= 25; pt++) { const n = p[sd * 26 + pt]; for (let k = 0; k < n; k++) { const [x, y] = ckXY(sd, pt, k, n); s += `<circle cx="${x * S}" cy="${y * S}" r="${0.45 * S}" fill="${ckFlat(sd)}" stroke="${ckEdge(sd)}" stroke-width="1"/>`; } }
  for (const lb of opts.labels || []) {   // [side, pt, text]: a tag beside the point's base
    const vp = toV(lb[0], lb[1]), x = slotX(vp), top = vp >= 13, y = top ? G.TOP + 5.3 : G.BOT - 5.3;
    s += `<text x="${x * S}" y="${y * S}" font-size="9" font-weight="700" font-family="JetBrains Mono,sans-serif" fill="#fff3cf" text-anchor="middle" stroke="#0b1110" stroke-width="2.4" paint-order="stroke">${esc(lb[2])}</text>`;
  }
  if (opts.pips && p) {   // pip counts in the tray: the opponent at the top, the side at the bottom
    const tx = (G.TX + G.TW / 2) * S;
    s += `<text x="${tx}" y="${(G.TOP + .9) * S}" font-size="9.5" font-weight="700" font-family="JetBrains Mono,monospace" fill="${ckFlat(1 - side) === '#202328' ? '#c9ccd2' : ckFlat(1 - side)}" text-anchor="middle">${BG.pips(p, 1 - side)}</text>`;
    s += `<text x="${tx}" y="${(G.BOT - .5) * S}" font-size="9.5" font-weight="700" font-family="JetBrains Mono,monospace" fill="${ckFlat(side) === '#202328' ? '#c9ccd2' : ckFlat(side)}" text-anchor="middle">${BG.pips(p, side)}</text>`;
  }
  for (const mk of opts.marks || []) { const n = p[mk[0] * 26 + mk[1]]; const [x, y] = ckXY(mk[0], mk[1], Math.max(0, n - 1), Math.max(1, n)); s += `<circle cx="${x * S}" cy="${y * S}" r="${0.5 * S}" fill="none" stroke="${mk[2] || '#fff3cf'}" stroke-width="2.4" stroke-dasharray="${mk[3] ? '4 3' : ''}"/>`; }
  for (const ar of opts.arrows || []) {
    const q = p.slice(); for (const c of ar.moves) { const f = BG.mvFrom(c), to = BG.mvTo(c); const nf = q[ar.side * 26 + f]; const [x0, y0] = ckXY(ar.side, f, nf - 1, nf); BG.apply(q, ar.side, f, to); const n = to ? q[ar.side * 26 + to] : 1; const [x1, y1] = to ? ckXY(ar.side, to, n - 1, n) : [G.TX + .65, G.MID]; s += `<line x1="${x0 * S}" y1="${y0 * S}" x2="${x1 * S}" y2="${y1 * S}" stroke="#ffe6a0" stroke-width="2.4" stroke-linecap="round"/><circle cx="${x1 * S}" cy="${y1 * S}" r="3" fill="#ffe6a0"/>`; }
  }
  view = v0;
  return s + '</svg>';
}

// ====================================================================== rules (illustrated)
// positions for the pictures: gold by its own points, black by the view (= gold) point numbers
function rlPos(g, b, o) {
  o = o || {}; const p = new Int8Array(52);
  for (const k in g) p[+k] = g[k];
  for (const k in b) p[26 + 25 - +k] = b[k];
  if (o.gOff) p[0] = o.gOff; if (o.bOff) p[26] = o.bOff; if (o.gBar) p[25] = o.gBar; if (o.bBar) p[51] = o.bBar;
  return p;
}
const RL_INIT = () => rlPos({ 24: 2, 13: 5, 8: 3, 6: 5 }, { 1: 2, 12: 5, 17: 3, 19: 5 });
function rulesSVG(p, o) {
  const flat = G.FLAT, fh = G.H, fu = G.U; if (flat) setGeom(false);
  const v0 = view; view = 0;
  try { return rulesSVG0(p, o || {}); } finally { view = v0; if (flat) setGeom(true, fh, fu); }
}
function rlDie(x, y, n, dark, sz) {
  const S = 20, z = (sz || 0.8) * S, x0 = x * S - z / 2, y0 = y * S - z / 2, r = z * 0.09;
  const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
  let s = `<rect x="${x0}" y="${y0}" width="${z}" height="${z}" rx="${z * .18}" fill="${dark ? '#24272d' : '#f6eedb'}" stroke="${dark ? '#8a8f99' : '#b8a882'}" stroke-width=".8"/>`;
  for (const [i, j] of PIPS[n]) s += `<circle cx="${x0 + z * (0.24 + i * 0.26)}" cy="${y0 + z * (0.24 + j * 0.26)}" r="${r}" fill="${dark ? '#e2c275' : '#6b2420'}"/>`;
  return s;
}
function rulesSVG0(p, o) {
  const S = 20, W = G.W * S, H = G.H * S, q = p ? p.slice() : null;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img"><rect width="${W}" height="${H}" rx="8" fill="${curSkin().mini.frame}"/>`;
  s += miniBase(S);
  if (o.homes) {
    s += `<rect x="${G.RX * S}" y="${G.MID * S}" width="${6 * S}" height="${(G.BOT - G.MID) * S}" fill="rgba(226,194,117,.22)" stroke="#e2c275" stroke-width="1.6" stroke-dasharray="4 3"/>`;
    s += `<rect x="${G.RX * S}" y="${G.TOP * S}" width="${6 * S}" height="${(G.MID - G.TOP) * S}" fill="rgba(201,204,210,.16)" stroke="#c9ccd2" stroke-width="1.6" stroke-dasharray="4 3"/>`;
  }
  if (o.nums) for (let vp = 1; vp <= 24; vp++) s += `<text x="${slotX(vp) * S}" y="${(vp >= 13 ? G.TOP - 0.1 : G.BOT + 0.42) * S}" font-size="7.5" font-family="JetBrains Mono,monospace" fill="rgba(226,194,117,.85)" text-anchor="middle">${vp}</text>`;
  const ck = (sd, x, y) => `<circle cx="${x * S}" cy="${y * S}" r="${0.45 * S}" fill="${sd ? '#202328' : '#e2c275'}" stroke="${sd ? '#c9ccd2' : '#7a5c22'}" stroke-width="1"/>`;
  const slab = (sd, k) => { const [x, y] = offXY(sd, k); return `<rect x="${(x - 0.5) * S}" y="${(y - 0.12) * S}" width="${S}" height="${0.24 * S}" rx="1.5" fill="${sd ? '#33363d' : '#e2c275'}" stroke="${sd ? '#9aa0aa' : '#7a5c22'}" stroke-width=".6"/>`; };
  if (p) for (const sd of [0, 1]) {
    for (let pt = 1; pt <= 25; pt++) { const n = p[sd * 26 + pt]; for (let k = 0; k < n; k++) { const [x, y] = ckXY(sd, pt, k, n); s += ck(sd, x, y); } }
    for (let k = 0; k < p[sd * 26]; k++) s += slab(sd, k);
  }
  // track arrows (direction of play)
  if (o.track) {
    const yT = G.TOP + 3.1, yB = G.BOT - 3.1, xL = G.LX + 0.5, xR = G.RE - 0.5, ex = G.TX + G.TW / 2;
    const gold = `M${xR * S} ${yT * S}L${xL * S} ${yT * S}Q${(xL - 0.35) * S} ${G.MID * S} ${xL * S} ${yB * S}L${(xR + 0.2) * S} ${yB * S}L${ex * S} ${(yB + 1.6) * S}`;
    const yT2 = G.TOP + 1.2, yB2 = G.BOT - 1.2;
    const blk = `M${xR * S} ${yB2 * S}L${xL * S} ${yB2 * S}Q${(xL - 0.35) * S} ${G.MID * S} ${xL * S} ${yT2 * S}L${(xR + 0.2) * S} ${yT2 * S}L${ex * S} ${(yT2 - 0.3) * S}`;
    s += `<defs><marker id="rlA0" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ffe6a0"/></marker><marker id="rlA1" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#dfe3ea"/></marker></defs>`;
    s += `<path d="${blk}" fill="none" stroke="#dfe3ea" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="7 4" marker-end="url(#rlA1)" opacity=".9"/>`;
    s += `<path d="${gold}" fill="none" stroke="#ffe6a0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#rlA0)"/>`;
    const lab = (x, y, txt, c) => `<text x="${x * S}" y="${y * S}" font-size="10" font-weight="700" fill="${c}" text-anchor="middle" stroke="#0b1110" stroke-width="2.6" paint-order="stroke">${txt}</text>`;
    s += lab(G.RX + 3, G.MID + 1.25, t('rl.home', { c: pname(0) }), '#ffe6a0') + lab(G.RX + 3, G.MID - 0.9, t('rl.home', { c: pname(1) }), '#e6e9ee');
  }
  // checker moves, played in order on a copy: [side, from, to, kind]  (own point numbers; 25 = bar, 0 = off)
  for (const [sd, f, to, kind] of o.moves || []) {
    const b = sd * 26, nf = q[b + f];
    const [x0, y0] = ckXY(sd, f, Math.max(0, nf - 1), Math.max(1, nf));
    q[b + f]--;
    let x1, y1;
    if (to === 0) [x1, y1] = offXY(sd, q[b]);
    else { const nt = q[b + to]; [x1, y1] = ckXY(sd, to, nt, nt + 1); }
    if (kind !== 'ng') q[b + to]++;
    const col = kind === 'ng' || kind === 'hit' ? '#ff9b90' : '#ffe6a0';
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, bend = Math.min(1.4, L * 0.22);
    const cx = (x0 + x1) / 2 + dy / L * bend, cy = (y0 + y1) / 2 - dx / L * bend;
    const tx = x1 - cx, ty = y1 - cy, tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl, h = 0.34;
    const ex = x1 - ux * 0.32, ey = y1 - uy * 0.32;
    s += `<path d="M${x0 * S} ${y0 * S}Q${cx * S} ${cy * S} ${ex * S} ${ey * S}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round"${kind === 'hit' || kind === 'ng' ? ' stroke-dasharray="4 3"' : ''}/>`;
    s += `<path d="M${(ex - ux * h - uy * h) * S} ${(ey - uy * h + ux * h) * S}L${ex * S} ${ey * S}L${(ex - ux * h + uy * h) * S} ${(ey - uy * h - ux * h) * S}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (kind === 'ng') s += `<path d="M${(x1 - .32) * S} ${(y1 - .32) * S}L${(x1 + .32) * S} ${(y1 + .32) * S}M${(x1 + .32) * S} ${(y1 - .32) * S}L${(x1 - .32) * S} ${(y1 + .32) * S}" stroke="#ff6b5b" stroke-width="3" stroke-linecap="round"/>`;
  }
  // rings / crosses on a view point's top checker: [vp, kind]
  for (const [vp, kind] of o.marks || []) {
    const n0 = p[vp], n1 = p[26 + 25 - vp], sd = n1 ? 1 : 0, n = n0 + n1;
    const [x, y] = ckXY(sd, sd ? 25 - vp : vp, Math.max(0, n - 1), Math.max(1, n));
    if (kind === 'x') s += `<path d="M${(x - .3) * S} ${(y - .3) * S}L${(x + .3) * S} ${(y + .3) * S}M${(x + .3) * S} ${(y - .3) * S}L${(x - .3) * S} ${(y + .3) * S}" stroke="#ff6b5b" stroke-width="3" stroke-linecap="round"/>`;
    else s += `<circle cx="${x * S}" cy="${y * S}" r="${0.56 * S}" fill="none" stroke="${kind === 'ng' ? '#ff6b5b' : '#fff3cf'}" stroke-width="2.2"/>`;
  }
  // dice: [[n, dark, x?]]
  (o.dice || []).forEach((d, i, a) => { const x = d[2] !== undefined ? d[2] : G.RX + 3 + (i - (a.length - 1) / 2) * 0.95; s += rlDie(x, G.MID, d[0], d[1]); });
  if (o.extra) s += o.extra(S);
  if (o.cube) { const x = o.cube[1], z = 0.86 * S; s += `<rect x="${x * S - z / 2}" y="${G.MID * S - z / 2}" width="${z}" height="${z}" rx="${z * .16}" fill="#e2c275" stroke="${o.cube[2] ? '#fff3cf' : '#8e7440'}" stroke-width="${o.cube[2] ? 2.2 : 1}"/><text x="${x * S}" y="${G.MID * S + 4}" font-size="11" font-weight="700" font-family="JetBrains Mono,monospace" fill="#2a1e08" text-anchor="middle">${o.cube[0]}</text>`; }
  return s + '</svg>';
}
function rlMatchSVG() {
  const W = 317, H = 130;
  const disc = (x, sd) => `<circle cx="${x}" cy="52" r="17" fill="${sd ? '#202328' : '#e2c275'}" stroke="${sd ? '#c9ccd2' : '#7a5c22'}" stroke-width="1.5"/>`;
  const num = (x, n) => `<text x="${x}" y="64" font-size="32" font-weight="800" font-family="Shippori Mincho B1,serif" fill="#e8eee9" text-anchor="middle">${n}</text>`;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img"><rect width="${W}" height="${H}" rx="10" fill="${curSkin().mini.frame}"/><rect x="8" y="8" width="${W - 16}" height="${H - 16}" rx="7" fill="${curSkin().mini.felt}"/>`;
  s += `<text x="${W / 2}" y="27" font-size="12" font-weight="700" fill="#e2c275" text-anchor="middle">${t('info.match', { n: 5 })}</text>`;
  s += disc(46, 0) + num(96, 4) + `<text x="${W / 2 - 40}" y="62" font-size="22" fill="#8fa39a" text-anchor="middle">–</text>` + num(W / 2 - 4, 2) + disc(W / 2 + 34, 1);
  const cx = 262, cy = 56, z = 30;
  s += `<rect x="${cx - z / 2}" y="${cy - z / 2}" width="${z}" height="${z}" rx="5" fill="#e2c275" stroke="#8e7440"/><text x="${cx}" y="${cy + 5}" font-size="13" font-weight="700" font-family="JetBrains Mono,monospace" fill="#2a1e08" text-anchor="middle">64</text>`;
  s += `<path d="M${cx - 21} ${cy + 21}L${cx + 21} ${cy - 21}" stroke="#ff6b5b" stroke-width="4" stroke-linecap="round"/>`;
  s += `<text x="${W / 2}" y="107" font-size="11.5" fill="#cfd8d2" text-anchor="middle">${t('rl.crawLbl')}</text>`;
  return s + '</svg>';
}
// ---- hands-on rules tutorial (shared/ruletour.js): small boards where the player really moves the checkers.
// Only what is needed to play; tactics / cube strategy are in the lessons.
const RT_X = 7.1;   // bar centre (board units), where the cube sits
function rtStd(fn) { const flat = G.FLAT, fh = G.H, fu = G.U; if (flat) setGeom(false); try { return fn(); } finally { if (flat) setGeom(true, fh, fu); } }
// board units under a tap; the svg fills the fixed board box (shared/ruletour.js), so allow for letterboxing
function rtUnits(e, svg) { const r = lrect(svg), [x, y] = lp(e), k = Math.min(r.width / 15.85, r.height / 12); return [(x - r.left - (r.width - 15.85 * k) / 2) / k, (y - r.top - (r.height - 12 * k) / 2) / k]; }
function rtHit(e, svg) { const [ux, uy] = rtUnits(e, svg); return rtStd(() => hitPoint(ux, uy)); }
const rtx = k => t('rt.' + k, { c: t('ng.gold'), o: t('ng.black') });   // the rules pictures keep gold / black
// a tiny interactive turn for gold (side 0, view 0): tap a checker, then one of the marked points
function rtGame(api, cfg) {
  const dice = cfg.dice, st = { pos: cfg.pos.slice(), dice, left: dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : dice.slice(), used: 0, sel: null, hits: 0, fin: false };
  let svg = null;
  const steps = () => {
    if (!st.left.length) return [];
    let a = BG.legalSteps(st.pos, 0, st.left, st.dice, st.used);
    if (cfg.order) a = a.filter(x => x.die === st.left[0]);
    return a;
  };
  const from = p => steps().filter(x => x.from === p);
  const marks = S => {
    let h = '';
    if (st.sel !== null) {
      const n = st.pos[st.sel], [x, y] = ckXY(0, st.sel, n - 1, n);
      h += `<circle cx="${x * S}" cy="${y * S}" r="${0.56 * S}" fill="none" stroke="#fff3cf" stroke-width="2.4"/>`;
      for (const s of from(st.sel)) {
        if (s.to === 0) { h += `<rect x="${(G.TX + 0.05) * S}" y="${(G.MID + 0.1) * S}" width="${(G.TW - 0.1) * S}" height="${(G.BOT - G.MID - 0.15) * S}" rx="3" fill="rgba(226,194,117,.25)" stroke="#e2c275" stroke-width="2" stroke-dasharray="4 3"/>`; continue; }
        const m = st.pos[s.to], [dx, dy] = ckXY(0, s.to, m, m + 1), hit = st.pos[26 + 25 - s.to] === 1;
        h += `<circle cx="${dx * S}" cy="${dy * S}" r="${0.42 * S}" fill="${hit ? 'rgba(255,107,91,.25)' : 'rgba(226,194,117,.22)'}" stroke="${hit ? '#ff9b90' : '#ffe6a0'}" stroke-width="2" stroke-dasharray="4 3"/>`;
      }
    } else if (!st.fin) {
      const fr = new Set(steps().map(x => x.from));
      for (const p of fr) { const n = st.pos[p], [x, y] = ckXY(0, p, n - 1, n); h += `<circle cx="${x * S}" cy="${y * S}" r="${0.5 * S}" fill="none" stroke="rgba(255,243,207,.55)" stroke-width="1.6" stroke-dasharray="3 3"/>`; }
    }
    return h;
  };
  const draw = () => {
    api.board.innerHTML = rulesSVG(st.pos, Object.assign({ nums: true, dice: st.left.map(d => [d]), extra: marks }, cfg.svg || {}));
    svg = api.board.querySelector('svg');
    if (!st.fin) api.setTask(st.left.length ? `<div class="rt-msg">${esc(t('rt.left', { d: st.left.join(' · ') }))}</div>` : '');
  };
  const finish = () => { st.fin = true; st.sel = null; draw(); api.setTask(''); cfg.end(st); };
  api.board.onclick = e => {
    if (st.fin || !api.alive()) return;
    const p = rtHit(e, svg); if (p < 0) return;
    ctx();
    if (st.sel !== null) {
      const mv = from(st.sel).find(x => x.to === p);
      if (mv) {
        const code = BG.apply(st.pos, 0, mv.from, mv.to);
        if (BG.mvHit(code)) { st.hits++; SFX.hit(); } else if (mv.to === 0) SFX.off(); else SFX.clack();
        st.left.splice(st.left.indexOf(mv.die), 1); st.used++;
        st.sel = mv.to > 0 && from(mv.to).length ? mv.to : null;
        if (cfg.step) cfg.step(st, mv, code);
        if (!steps().length) { finish(); return; }
        api.say(''); draw(); return;
      }
    }
    if (p > 0 && st.pos[p] && from(p).length) { st.sel = st.sel === p ? null : p; api.say(''); draw(); return; }
    // why not?
    if (st.pos[25] && p !== 25 && st.pos[p]) api.ng(esc(rtx('barFirst')), { reset: false });
    else if (st.sel !== null && p > 0 && p < 25 && st.pos[26 + 25 - p] >= 2) api.ng(esc(rtx('blocked')), { reset: false });
    else if (p > 0 && st.pos[p]) api.ng(esc(rtx('cant')), { reset: false });
  };
  draw();
  return st;
}
const RT_PAGES = [
  { id: 'board', setup(api) {
      api.board.innerHTML = rulesSVG(RL_INIT(), { nums: true, track: true });
      const svg = api.board.querySelector('svg');
      api.board.onclick = e => {
        const p = rtHit(e, svg); if (p < 0) return;
        if (p >= 1 && p <= 6) { api.board.innerHTML = rulesSVG(RL_INIT(), { nums: true, track: true, homes: true }); api.ok(esc(rtx('board.ok'))); api.board.onclick = null; }
        else api.ng(esc(rtx('board.ng')), { reset: false });
      };
    } },
  { id: 'move', setup(api) {
      rtGame(api, { pos: RL_INIT(), dice: [3, 5], order: true, end: () => api.ok(esc(rtx('move.ok'))) });
    } },
  { id: 'dbl', setup(api) {
      rtGame(api, { pos: RL_INIT(), dice: [6, 6], end: () => api.ok(esc(rtx('dbl.ok'))) });
    } },
  { id: 'block', setup(api) {
      rtGame(api, { pos: rlPos({ 13: 2, 6: 5, 8: 3, 24: 2 }, { 9: 2, 7: 2, 12: 3, 17: 3, 19: 3 }), dice: [4, 6], end: () => api.ok(esc(rtx('block.ok'))) });
    } },
  { id: 'hit', setup(api) {
      rtGame(api, { pos: rlPos({ 13: 4, 8: 3, 6: 5, 24: 2, 4: 1 }, { 9: 1, 12: 5, 17: 3, 19: 4, 20: 2 }), dice: [4, 1],
        end: st => st.hits ? api.ok(esc(rtx('hit.ok'))) : api.ng(esc(rtx('hit.ng'))) });
    } },
  { id: 'enter', setup(api) {
      rtGame(api, { pos: rlPos({ 13: 4, 8: 3, 6: 5, 5: 2 }, { 19: 3, 21: 2, 22: 2, 23: 1, 12: 4, 17: 3 }, { gBar: 1 }), dice: [5, 3],
        end: st => st.pos[25] ? api.ng(esc(rtx('enter.ng'))) : api.ok(esc(rtx('enter.ok'))) });
    } },
  { id: 'off', setup(api) {
      const P = rlPos({ 6: 3, 5: 3, 4: 3, 3: 2, 2: 2 }, { 19: 3, 20: 3, 21: 2, 22: 2, 24: 1 }, { gOff: 2, bOff: 4 });
      rtGame(api, { pos: P, dice: [6, 4], end: st => st.pos[0] - P[0] >= 2 ? api.ok(esc(rtx('off.ok'))) : api.ng(esc(rtx('off.ng'))) });
    } },
  { id: 'win', setup(api) {
      const P = rlPos({ 3: 1, 1: 1 }, { 9: 2, 12: 3, 17: 4, 19: 3, 20: 3 }, { gOff: 13 });
      rtGame(api, { pos: P, dice: [3, 1], end: st => st.pos[0] === 15 ? api.ok(esc(rtx('win.ok'))) : api.ng(esc(rtx('win.ng'))) });
    } },
  { id: 'cube', setup(api) {
      const P = rlPos({ 13: 3, 8: 3, 6: 4, 5: 2, 4: 2, 3: 1 }, { 1: 2, 12: 3, 17: 3, 19: 4, 20: 3 });
      let done = false;
      const draw = () => { api.board.innerHTML = rulesSVG(P, done ? { cube: [2, G.LX + 3, true] } : { cube: [64, RT_X, false] }); };
      draw();
      api.board.onclick = e => {
        if (done) return;
        const [ux, uy] = rtUnits(e, api.board.querySelector('svg'));
        if (Math.abs(ux - RT_X) < 0.9 && Math.abs(uy - 6) < 0.9) { done = true; SFX.cube(); draw(); api.ok(esc(rtx('cube.ok'))); }
        else api.ng(esc(rtx('cube.ng')), { reset: false });
      };
    } },
].map(P => Object.assign({ title: () => esc(rtx(P.id + '.t')), body: () => `<p>${rtx(P.id + '.b')}</p>`, task: () => esc(rtx(P.id + '.task')) }, P));
// page 1: what the game is (history / how to win / culture), read only — common spec
if (window.RuleTour) RT_PAGES.unshift({ id: 'intro', title: () => esc(t('intro.t')), body: '', html: () => RuleTour.intro({ lang: LANG, img: '../../images/atlas/backgammon.webp', origin: t('intro.origin'), players: t('intro.players'), time: t('intro.time'), history: t('intro.hist'), win: t('intro.win'), culture: t('intro.cult') }) });
const rulesTour = window.RuleTour ? RuleTour.create({
  mount: '#rulesBody', store: STORE + '-rules-v2', lang: () => LANG, pages: RT_PAGES, aspect: 15.85 / 12,
  close: () => hideOverlay('#rulesOverlay'),
  play: () => { hideOverlay('#rulesOverlay'); openNewDialog(); },
  lessons: () => { hideOverlay('#rulesOverlay'); openLessons(); },
  sound: k => SFX.chime(k === 'ok'),
}) : null;
let rulesOpened = false;
function openRules(page) { selTab('rules'); showOverlay('#rulesOverlay'); if (rulesTour) rulesTour.open(page != null ? page : rulesOpened ? rulesTour.page : 0); rulesOpened = true; }
function renderRules() { if (rulesTour) rulesTour.render(); }
$('#btnRules').onclick = () => openRules();
$('#rulesClose').onclick = () => { if (rulesTour) rulesTour.stop(); hideOverlay('#rulesOverlay'); };

// ====================================================================== lessons
let LESSONS = null;
const lessonsReady = fetch('lessons.json?v=20261204a3g-r63').then(r => r.json()).then(d => {
  LESSONS = d;
  if (d.cats) { LS_COURSES = {}; for (const c of d.cats) LS_COURSES[c.id] = c.steps; }
  return d;
}).catch(() => null);
const LS_STORE = STORE + '-lessons', PZ_STORE = STORE + '-puzzles';
function lsProgress() { try { return JSON.parse(localStorage.getItem(LS_STORE) || '{}'); } catch (e) { return {}; } }
function pzProgress() { try { return JSON.parse(localStorage.getItem(PZ_STORE) || '{}'); } catch (e) { return {}; } }
let introIdx = 0;
function selTab(v) { document.querySelectorAll('.ls-tabs').forEach(g => g.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.v === v))); }
document.querySelectorAll('.ls-tabs').forEach(g => g.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const inst = on => ['#lessonOverlay', '#puzzleOverlay', '#rulesOverlay'].forEach(x => $(x).classList.toggle('instant', on));
  inst(true);
  if (b.dataset.v === 'rules') { hideOverlay('#lessonOverlay'); hideOverlay('#puzzleOverlay'); openRules(); }
  else if (b.dataset.v === 'puzzle') { hideOverlay('#lessonOverlay'); hideOverlay('#rulesOverlay'); openPuzzles(); }
  else if (b.dataset.v === 'open' && window.OPH) { hideOverlay('#puzzleOverlay'); hideOverlay('#rulesOverlay'); OPH.open(); }
  else { hideOverlay('#puzzleOverlay'); hideOverlay('#rulesOverlay'); openLessons(); }
  setTimeout(() => inst(false), 150);
}));
function showLessonView(v) { ['lessonListView', 'lessonIntroView', 'lessonDoneView'].forEach(id => $('#' + id).classList.toggle('hidden', id !== v)); }
// lesson / puzzle lists: course tabs, a banner, cards with a board picture and a short explanation (same layout as gomoku)
// list-card picture: the existing mini board (flat, no ids) plus the dice to play, in the side's own view
function bgThumb(pos, side, dice, opts) {
  const p = typeof pos === 'string' ? decPos(pos) : pos, sd = side || 0;
  let s = miniBoardSVG(p, sd, opts);
  if (dice && dice.length) { const y = G.MID, x = G.RX + 3, dark = sd === 1; s = s.replace(/<\/svg>$/, rlDie(x - .6, y, dice[0], dark, 1.05) + rlDie(x + .6, y, dice[1], dark, 1.05) + '</svg>'); }
  return s;
}
const plainText = html => String(html || '').replace(/\{fig\d\}/g, ' ').replace(/<br\s*\/?>|<\/p>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const lxBar = (p, cls) => `<span class="lx-bar ${cls || ''}"><i style="width:${Math.round(Math.max(0, Math.min(1, p)) * 100)}%"></i></span>`;
// lessons in two courses: moving and fighting, then the race home and the cube
// lessons in categories (tabs): from lessons.json (v2: cats), with the old two courses as the fallback
let LS_COURSES = { basic: ['move', 'hit', 'prime', 'safe'], home: ['bearoff', 'race', 'cube'] };
const LS_ICON = { basic: '⚀', home: '⚑', rules: '⚀', opening: '⚁', middle: '⛓', safety: '⛨', race: '⚑', cube: '⧉', adv: '♛' };
const lsCourseOf = id => Object.keys(LS_COURSES).find(c => LS_COURSES[c].includes(id)) || Object.keys(LS_COURSES)[0];
let lsCourseSel = '';
function lsThumb(s) {
  const d = s.diagram || (s.figs && s.figs[0]);
  if (d) { const p = decPos(d.pos), sd = d.side || 0; return bgThumb(p, sd, null, { marks: d.marks || [], arrows: d.play ? [{ side: sd, moves: decMoves(p, sd, d.play).moves }] : [] }); }
  const P = s.problems[0]; return bgThumb(P.pos, P.side, P.dice);
}
async function openLessons(course) {
  await lessonsReady; selTab('lesson');
  if (!LESSONS) { toast(t('ls.fail')); return; }
  const pr = lsProgress(), courses = Object.keys(LS_COURSES);
  const stat = c => { const st = LESSONS.steps.filter(s => lsCourseOf(s.id) === c); return { n: st.length, ok: st.filter(s => pr[s.id] && pr[s.id].pass).length }; };
  if (course) lsCourseSel = course;
  if (!courses.includes(lsCourseSel)) lsCourseSel = courses.find(c => { const q = stat(c); return q.ok < q.n; }) || courses[0];
  const c = lsCourseSel, q = stat(c);
  const cards = LESSONS.steps.map((s, i) => {
    if (lsCourseOf(s.id) !== c) return '';
    const r = pr[s.id];
    const st = r ? (r.pass ? `<span class="lx-st ok">✓ ${t('u.pt', { n: r.best })}</span>` : `<span class="lx-st">${t('u.pt', { n: r.best })}</span>`) : `<span class="lx-st new">${t('ls.notyet')}</span>`;
    return `<button class="lx-card${r && r.pass ? ' clear' : ''}" data-i="${i}"><span class="lx-th">${lsThumb(s)}</span><span class="lx-tx">` +
      `<span class="lx-top"><span class="lx-no">STEP ${i + 1}</span>${st}</span><b class="lx-t">${t('ls.' + s.id + '.title')}</b><small class="lx-sub">${t('ls.' + s.id + '.sub')}</small>` +
      `<span class="lx-desc">${plainText(t('ls.' + s.id + '.intro'))}</span>${lxBar(r ? r.best / 100 : 0, r && r.pass ? 'ok' : '')}</span></button>`;
  }).join('');
  $('#lsDesc').textContent = t('ls.desc2', { n: LESSONS.steps.length });
  $('#lsH2').textContent = t('ls.title'); $('#lessonList').dataset.mode = 'ls'; if (window.OPH) OPH.leave();
  $('#lessonList').innerHTML = `<div class="lx">` +
    `<div class="lx-tabs${courses.length > 3 ? ' many' : ''}">${courses.map(k => { const z = stat(k); return `<button data-course="${k}" class="${k === c ? 'sel' : ''}"><span class="ic">${LS_ICON[k]}</span><span class="nm">${t('lx.c.' + k)}</span><span class="ct${z.ok === z.n ? ' ok' : ''}">${z.ok}/${z.n}</span></button>`; }).join('')}</div>` +
    `<div class="lx-banner"><span class="ic">${LS_ICON[c]}</span><span class="tx"><b>${t('lx.c.' + c)}</b><small>${t('lx.c.' + c + '.d')}</small></span><span class="pg">${t('lx.cleared', { a: q.ok, b: q.n })}${lxBar(q.ok / q.n, 'ok')}</span></div>` +
    `<div class="lx-grid">${cards}</div></div>`;
  showLessonView('lessonListView'); showOverlay('#lessonOverlay');
}
$('#lessonList').onclick = e => {
  if ($('#lessonList').dataset.mode === 'op') { if (window.OPH) OPH.list(e); return; }
  const tb = e.target.closest('[data-course]'); if (tb) { openLessons(tb.dataset.course); return; }
  const b = e.target.closest('.lx-card'); if (b) openIntro(+b.dataset.i);
};
function openIntro(i) {
  if (window.OPH) OPH.leave();
  introIdx = i; const s = LESSONS.steps[i];
  $('#liStep').textContent = 'STEP ' + (i + 1);
  $('#liTitle').textContent = t('ls.' + s.id + '.title');
  let dia = '';
  if (s.diagram) { const p = decPos(s.diagram.pos); const ar = s.diagram.play ? [{ side: s.diagram.side || 0, moves: decMoves(p, s.diagram.side || 0, s.diagram.play).moves }] : []; dia = miniBoardSVG(p, s.diagram.side || 0, { marks: s.diagram.marks || [], arrows: ar }); }
  let body = t('ls.' + s.id + '.intro', { c: pname(0), o: pname(1), fig0: '{fig0}', fig1: '{fig1}' });
  if (s.figs) body = body.replace(/\{fig(\d)\}/g, (_, i) => s.figs[+i] ? lsFigHTML(s.figs[+i], t('ls.' + s.id + '.cap' + i)) : '');
  else body = dia + body;
  if (window.BGLsKeys) body += BGLsKeys(s.id, t);   // (2026-11-15: three principles for the step)
  // the common lesson page (shared/luxintro.js, 2026-11-11): board · facts · how to think · trivia — as much as shogi's page
  if (window.LuxIntro) {
    const THK = s.figs ? body : body.replace(dia, ''), FG = s.figs ? '' : dia || lsThumb(s);   // (no diagram: the first problem's position)
    LuxIntro.load('lux.json?v=1').then(X => {
      if (introIdx !== i || $('#lessonIntroView').classList.contains('hidden')) return;
      const P = LuxIntro.pick, U = P(X.ui || {}) || {}, x = (X.lessons || {})[s.id] || {}, H = k => LuxIntro.head(k, LANG), tr = P(x.trivia), n = (s.problems || []).length;
      LuxIntro.lesson({ step: $('#liStep').textContent, title: $('#liTitle').textContent, fig: FG, cap: U.figL, chips: [[U.kind, (U.probs || '').replace('{n}', n)], [U.pass, U.passPts]],
        secs: [{ h: H('think'), html: THK }, tr && { h: H('trivia'), html: tr, cls: 'lx-trivia' }].filter(Boolean) });
    });
    showLessonView('lessonIntroView'); return;
  }
  $('#liBody').innerHTML = body;
  showLessonView('lessonIntroView');
}
$('#btnLessonBack').onclick = () => (window.OPH && OPH.isItem()) ? OPH.back() : openLessons(LESSONS.steps[introIdx] && lsCourseOf(LESSONS.steps[introIdx].id));
$('#btnLessonClose').onclick = () => hideOverlay('#lessonOverlay');
$('#btnLessonStart').onclick = () => (window.OPH && OPH.isItem()) ? OPH.start() : startLesson(introIdx);
// finished screen: 「レッスンに戻る」 ends the lesson and reopens the lesson list on its course, scrolled to the step
$('#btnLessonQuit2').onclick = async () => {
  const L = lesson; quitSpecial();
  await openLessons(L && !L.op ? lsCourseOf(LESSONS.steps[L.step].id) : undefined);
  const el = L && !L.op && $('#lessonList').querySelector(`[data-i="${L.step}"]`); if (el) el.scrollIntoView({ block: 'center' });
};
$('#btnLessonRetry').onclick = () => startLesson(lesson ? lesson.step : introIdx);
$('#btnLessonNextStep').onclick = () => { const n = (lesson ? lesson.step : introIdx) + 1; if (n < LESSONS.steps.length) openIntro(n); else { hideOverlay('#lessonOverlay'); quitSpecial(); } };
// an illustrated figure of a lesson intro: board + arrows of the play + marks / highlighted zones / labels / pip counts
function lsFigHTML(f, cap) {
  const p = decPos(f.pos), sd = f.side || 0;
  const ar = f.play ? [{ side: sd, moves: decMoves(p, sd, f.play).moves }] : [];
  let svg = miniBoardSVG(p, sd, { marks: f.marks || [], arrows: ar, zones: f.zones || [], labels: f.labels || [], pips: !!f.pips });
  if (f.dice) { const y = 6, x = 7.7 + 3, dark = sd === 1; svg = svg.replace(/<\/svg>$/, rlDie(x - .6, y, f.dice[0], dark, 1.05) + rlDie(x + .6, y, f.dice[1], dark, 1.05) + '</svg>'); }
  return `<figure class="ls-fig">${svg}${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
}
function startLesson(step) {
  hideOverlay('#lessonOverlay');
  if (lesson && lesson.op) exitSpecial();
  stashGame(); puzzle = null; document.body.classList.remove('in-puzzle'); $('#toast').classList.remove('show');
  if (G.FLAT) { scrollTo(0, 0); document.body.scrollTop = 0; }   // landscape: keep the board in view (the card is below)
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); thinking = -1; rvOpen = false;
  lesson = { step, i: 0, results: [], answered: false, side: 0 };
  document.body.classList.add('in-lesson');
  const R = RAMPS && RAMPS.steps && RAMPS.steps[LESSONS.steps[step].id];   // (2026-11-15) the warm-up first, as on the 3D table
  document.body.classList.toggle('in-ramp', !!(R && R.length));
  if (R && R.length) { lesson.ramp = R; lesson.ri = 0; loadRamp(); return; }
  loadLessonProblem();
}
// ---- warm-up before a lesson's scored problems (backgammon/ramps.json, the same as the 3D table's; not scored, 2026-11-15)
//   explain: a board to look at (marks: points glowing / green arrows of a play) · try: dice to play, judged by ok (any / hit /
//   enter / make:N / off:N / has:N / keep:N / slot:N / race / allhome / safe / plays:…, joined by &). Hints: h → the marked
//   checkers (look) → the answer's arrows (ans).
let RAMPS = null;
const LL = o => !o ? '' : typeof o === 'string' ? o : o[LANG] != null ? o[LANG] : o.en != null ? o.en : o.ja || '';
fetch('ramps.json?v=4').then(r => r.json()).then(d => { RAMPS = d; }).catch(() => {});
const RU = (k, v) => { let x = LL(RAMPS && RAMPS.ui && RAMPS.ui[k]) || ''; if (v) x = x.replace(/\{(\w+)\}/g, (_, y) => v[y] !== undefined ? v[y] : ''); return x; };
const rampItem = () => lesson && lesson.ramp ? lesson.ramp[lesson.ri] : null;
function rampMarks(it, p) {
  marks = []; extraArrows = [];
  for (const m of it.marks || []) {
    if (m.pt != null) marks.push({ side: 0, p: m.pt, cls: m.cls === 'ng' ? 'blot' : 'far' });
    else if (m.m) { try { extraArrows.push({ side: 0, start: p, moves: decMoves(p, 0, m.m).moves, cls: m.cls === 'ng' ? 'bad' : 'cand' }); } catch (e) {} }
    else if (m.froms) for (const f of m.froms) marks.push({ side: 0, p: f, cls: 'far' });
  }
}
function loadRamp() {
  const it = rampItem(); if (!it) return;
  const p = decPos(it.pos);
  lesson.answered = it.k === 'explain'; lesson.rh = 0; lesson.rok = false; lesson.fb = null; lesson.side = 0;
  if (it.k === 'try') setupProblem(p, 0, it.dice.slice()); else { setupProblem(p, 0, [1, 2]); turn = null; lesson.posOverride = p; diceLayer.innerHTML = ''; }
  rampMarks(it, p);
  render(); renderInfo(); renderLessonCard();
  if (it.k !== 'try') setButtons([]);
  $('#lsFb').innerHTML = it.k === 'explain' ? '' : `<small style="color:var(--dim)">${RU('note')}</small>`;
}
function renderRampCard() {
  const it = rampItem(), n = lesson.ramp.length, last = lesson.ri + 1 >= n, s = LESSONS.steps[lesson.step];
  $('#lsStep').textContent = RU('step', { i: lesson.ri + 1, n });
  $('#lsTitle').textContent = stepTitle(s);
  const skip = `<button type="button" class="ls-skip" style="margin-top:6px;font-size:12px;background:none;border:0;color:var(--dim);text-decoration:underline;cursor:pointer;padding:0">${RU('skip')} »</button>`;
  $('#lsPrompt').innerHTML = it.k === 'explain' ? `<div class="ls-goal"><span>💡</span><span><b>${LL(it.t)}</b></span></div><div class="ls-explain">${LL(it.b)}</div>${skip}` : `<div class="ls-goal"><span class="pdisc p0"></span><span>${LL(it.g)}</span></div>${skip}`;
  const sk = $('#lsPrompt').querySelector('.ls-skip'); if (sk) sk.onclick = rampDone;
  $('#lsChoices').innerHTML = '';
  $('#lsDots').innerHTML = lesson.ramp.map((_, i) => `<i class="${i < lesson.ri ? 'ok' : ''} ${i === lesson.ri ? 'cur' : ''}"></i>`).join('');
  $('#lsNext').textContent = last ? RU('main') : RU('next');
  $('#lsNext').disabled = !(it.k === 'explain' || lesson.rok);
  $('#lsHint').disabled = it.k === 'explain' || lesson.rok;
}
function rampDone() { if (!lesson || !lesson.ramp) return; lesson.ramp = null; document.body.classList.remove('in-ramp'); lesson.i = 0; lesson.results = []; marks = []; extraArrows = []; loadLessonProblem(); }
function rampOk(it, q, mv) {
  const p0 = decPos(it.pos);
  return String(it.ok).split('&').every(c => { const [k, a] = c.split(':');
    if (k === 'any') return true; if (k === 'hit') return mv.some(x => BG.mvHit(x)); if (k === 'enter') return q[25] < p0[25];
    if (k === 'make') return q[+a] >= 2 && p0[+a] < 2; if (k === 'off') return q[0] - p0[0] >= +a; if (k === 'has') return q[+a] >= 1; if (k === 'keep') return q[+a] >= 2;
    if (k === 'slot') return q[+a] === 1 && p0[+a] === 0; if (k === 'race') return !BG.contact(q);
    if (k === 'allhome') { for (let i = 7; i <= 25; i++) if (q[i]) return false; return true; }
    if (k === 'safe') { for (let i = 1; i <= 24; i++) if (q[i] === 1) return false; return true; }
    if (k === 'plays') { const K = BG.key(q); return a.split(',').some(tk => { const r = p0.slice(); for (let i = 0; i + 1 < tk.length; i += 2) BG.apply(r, 0, tk.charCodeAt(i) - 65, tk.charCodeAt(i + 1) - 65); return BG.key(r) === K; }); }
    return false; });
}
function rampSubmit(tt) {
  const it = rampItem(), L = lesson, ri = L.ri, good = rampOk(it, tt.pos, tt.steps.map(x => x.code));
  SFX.chime(good);
  if (good) { L.rok = true; L.answered = true; marks = []; extraArrows = []; render(); $('#lsFb').innerHTML = `<b class="ok">✓</b> ${LL(it.y)}`; renderLessonCard(); return; }
  $('#lsFb').innerHTML = `<b class="ng">✗</b> ${RU('ng')}`;
  setTimeout(() => { if (lesson !== L || !L.ramp || L.ri !== ri || L.rok) return; const p = decPos(it.pos); setupProblem(p, 0, it.dice.slice()); rampMarks(it, p); render(); renderLessonCard(); }, 1400);
}
function rampHint() {
  const it = rampItem(); if (!it || it.k !== 'try' || lesson.rok) return;
  lesson.rh = Math.min(3, (lesson.rh || 0) + 1);
  const p = decPos(it.pos); rampMarks(it, p);
  if (lesson.rh === 1) $('#lsFb').innerHTML = LL(it.h);
  else if (lesson.rh === 2 || !it.ans) { $('#lsFb').innerHTML = LL(it.h) + '<br>' + RU('look'); for (const m of it.look || []) { if (m.pt != null) marks.push({ side: 0, p: m.pt, cls: 'far' }); for (const f of m.froms || []) marks.push({ side: 0, p: f, cls: 'far' }); } }
  else { $('#lsFb').innerHTML = RU('ans', { m: '' }); try { extraArrows.push({ side: 0, start: p, moves: decMoves(p, 0, it.ans).moves, cls: 'cand' }); } catch (e) {} }
  render();
}
function lessonProblem() { return LESSONS.steps[lesson.step].problems[lesson.i]; }
function loadLessonProblem() {
  const P = lessonProblem();
  const p = decPos(P.pos);
  lesson.answered = false; lesson.hinted = false; lesson.side = P.side; lesson.choice = null;
  lesson.cubeQ = P.kind === 'choice' && (P.q === 'double' || P.q === 'take') ? P.q : null;
  if (P.kind === 'play') { setupProblem(p, P.side, P.dice); lesson.posOverride = null; }
  else { setupProblem(p, P.side, [1, 2]); turn = null; lesson.posOverride = p; }
  // tutorial aids on the first problem
  if (P.aid && lesson.i === 0) marks = P.aid.map(([s, pt, cls]) => ({ side: s, p: pt, cls }));
  if (P.mk) marks = P.mk.map(([s, pt, cls]) => ({ side: s, p: pt, cls: cls || 'blot' }));
  if (P.kind !== 'play') { diceLayer.innerHTML = ''; }
  render(); renderInfo(); renderLessonCard();
  if (P.kind !== 'play') { diceLayer.innerHTML = ''; setButtons([]); }
  $('#lsFb').innerHTML = '';
}
const QV = P => Object.assign({ c: pname(P.side), o: pname(1 - P.side) }, P.qv || {});
function stepTitle(s) { return t('ls.' + s.id + '.title'); }
function renderLessonCard() {
  if (lesson && lesson.ramp) return renderRampCard();
  const s = LESSONS.steps[lesson.step], n = s.problems.length, P = lessonProblem();
  $('#lsStep').textContent = t('ls.stepq', { s: lesson.step + 1, i: lesson.i + 1, n });
  $('#lsTitle').textContent = stepTitle(s);
  const goal = P.kind === 'play' ? t('ls.' + s.id + '.goal', { d: P.dice.join('-') }) : t('ls.q.' + P.q, QV(P));
  $('#lsPrompt').innerHTML = `<div class="ls-goal"><span class="pdisc p${P.side}"></span><span>${P.kind === 'play' ? t('ls.turn', { c: pname(P.side) }) + ' ' : ''}${goal}</span></div>` + (lesson.i >= 3 ? `<div style="font-size:12.5px;color:var(--brass)">${t('ls.exam')}</div>` : '');
  const ch = $('#lsChoices');
  if (P.kind === 'choice') {
    ch.innerHTML = P.opts.map((o, i) => { const [ok, on] = Array.isArray(o) ? o : [o]; return `<button data-i="${i}" ${lesson.answered ? 'disabled' : ''} class="${lesson.answered ? (i === P.ans ? 'right' : i === lesson.choice ? 'wrong' : '') : ''}">${t('ls.opt.' + ok, Object.assign(QV(P), { n: on }))}</button>`; }).join('');
  } else ch.innerHTML = '';
  $('#lsDots').innerHTML = s.problems.map((_, i) => { const r = lesson.results[i]; return `<i class="${r === undefined ? '' : r >= 16 ? 'ok' : r >= 10 ? 'mid' : 'ng'} ${i === lesson.i ? 'cur' : ''}"></i>`; }).join('');
  $('#lsNext').textContent = lesson.i + 1 < n ? t('ls.next') : t('ls.result');
  $('#lsNext').disabled = !lesson.answered;
  $('#lsHint').disabled = lesson.answered;
}
// a solved problem moves on to the next one by itself after a short success beat (shared/cardbar.js; any tap cancels it).
// The last problem of a lesson / drill keeps the usual 結果 button.
function lsAuto(good, ms) {
  const L = lesson; if (!good || !L || L.op || !window.CardBar || !CardBar.autoNext) return;
  const i = L.i; if (i + 1 >= LESSONS.steps[L.step].problems.length) return;
  CardBar.autoNext({ ms: Math.max(1300, ms || 0), ok: () => lesson === L && L.i === i && L.answered });
}
$('#lsChoices').addEventListener('click', e => {
  const b = e.target.closest('button[data-i]'); if (!b || !lesson || lesson.answered) return;
  const P = lessonProblem(), i = +b.dataset.i;
  lesson.answered = true; lesson.choice = i;
  const ok = i === P.ans, pts = ok ? (lesson.hinted ? 16 : 20) : 0;
  lesson.results[lesson.i] = pts;
  SFX.chime(ok);
  lesson.fb = { pts, ok, kind: 'choice' };
  renderLessonFb(); renderLessonCard();
  lsAuto(pts >= 16, 1500);
});
function lessonSubmit(tt) {
  const P = lessonProblem(), s = LESSONS.steps[lesson.step];
  const k = BG.key(tt.pos);
  const plays = P.plays.map(([m, e]) => { const d = decMoves(decPos(P.pos), P.side, m); return { moves: d.moves, key: BG.key(d.pos), pos: d.pos, e }; });
  const best = plays[0].e;
  let rank = plays.findIndex(x => x.key === k);
  if (rank < 0) rank = plays.length - 1;
  const mine = plays[rank];
  // equal-equity plays share the best rank
  const effRank = plays.filter(x => x.e > mine.e + 0.004).length;
  let pts = problemPoints(plays.length, effRank);
  if (lesson.hinted && pts === 20) pts = 16;
  lesson.answered = true; lesson.results[lesson.i] = pts;
  lesson.fb = { pts, ok: pts >= 16, kind: 'play', plays, mine: rank, loss: best - mine.e };
  SFX.chime(pts >= 16);
  // show the best play (gold arrows) and the chosen one (dashed) from the start position
  turn.pos = turn.start.slice(); turn.steps = []; turn.left = [];
  extraArrows = [{ side: P.side, start: turn.start, moves: plays[0].moves, cls: 'hint' }];
  if (effRank > 0) extraArrows.push({ side: P.side, start: turn.start, moves: mine.moves, cls: 'bad' });
  render(); renderLessonFb(); renderLessonCard();
  lsAuto(pts >= 16, 1500);
}
function renderLessonFb() {
  const P = lessonProblem(), s = LESSONS.steps[lesson.step], F = lesson.fb;
  $('#lessonCard').classList.toggle('answered', !!F);
  if (!F) { $('#lsFb').innerHTML = ''; return; }
  const lbl = F.pts === 20 ? 'fb.perfect' : F.pts >= 16 ? 'fb.good' : F.pts >= 10 ? 'fb.ng' : 'fb.bad';
  let h = `<span class="pts ${F.pts >= 16 ? 'ok' : F.pts >= 10 ? 'mid' : 'ng'}">+${t('u.pt', { n: F.pts })}</span> <b class="${F.pts >= 16 ? 'ok' : 'ng'}">${t(lbl)}</b> `;
  if (F.kind === 'play') {
    const bestN = BG.notation(F.plays[0].moves);
    if (F.pts < 20) h += t('fb.answerIs', { m: mvb(bestN) }) + ' ' + tagText(P);
    else h += whyText(P, bestN);
    h += `<div class="plays-table">${F.plays.slice(0, 4).map((x, i) => `<div class="${i === 0 ? 'best' : ''} ${i === F.mine ? 'mine' : ''}"><span>${i + 1}</span><span>${BG.notation(x.moves)}</span><span>${fmtE(x.e)}</span></div>`).join('')}${F.mine >= 4 ? `<div class="mine"><span>${F.mine + 1}</span><span>${BG.notation(F.plays[F.mine].moves)}</span><span>${fmtE(F.plays[F.mine].e)}</span></div>` : ''}</div><div style="font-size:12px;color:var(--dim);margin-top:4px">${t('fb.eqNote', { n: F.plays.length })}</div>`;
    h += lsWhyHTML(P, F);
  } else {
    const qv = QV(P), C = window.BGChoice;
    if (P.q === 'shots') qv.m = C && (P.qv || {}).ds ? C.shotsWhy(P, t, qv) : t('ls.why.shotsD', { d: (P.qv || {}).d });   // (2026-11-24 担当A: the count from its parts — direct numbers, sums, blocked rolls)
    if (!F.ok && C && lesson.choice != null) { const x = C.ng(P, lesson.choice, t, qv); if (x) h += x + ' '; }   // (追22: what the wrong choice overlooks)
    h += t('ls.why.' + (P.why || P.q), qv);
  }
  $('#lsFb').innerHTML = h;
}
// why the best play is better (computed features -> the same templates as the review), plus what kind of position it is
function lsWhyHTML(P, F) {   // (2026-11-15) what the best play is for and what the chosen play gives up (explain.js teach), then the kind of position
  if (!window.BGX || !F.plays || !F.plays.length) return '';
  try {
    const p = decPos(P.pos), mineBest = F.mine === 0 || F.pts === 20;
    const T = BGX.teach(p, P.side, F.plays[0], mineBest ? null : F.plays[F.mine]), x = BGX.situation(p, P.side);
    return (window.BGTeachHTML ? BGTeachHTML(T, t, true) : '') + `<div class="ls-why"><div class="sit"><b>${t('rv.sitLbl')}</b>${t(x.k, x.a)}</div></div>`;
  } catch (e) { return ''; }
}
function tagText(P) { return P.tags && P.tags.length ? P.tags.map(tg => t('tag.' + tg[0], { n: tg[1] })).join(' ') : ''; }
function whyText(P, bestN) {
  const s = LESSONS.steps[lesson.step];
  return t('ls.' + s.id + '.why', { m: mvb(bestN) }) + ' ' + tagText(P);
}
$('#lsHint').onclick = () => {
  if (lesson && lesson.op) { OPH.hint(); return; }
  if (lesson && lesson.ramp) { rampHint(); return; }
  if (!lesson || lesson.answered) return;
  lesson.hinted = true;
  const P = lessonProblem(), s = LESSONS.steps[lesson.step];
  $('#lsFb').innerHTML = t('ls.' + s.id + '.hint');
  if (P.kind === 'play' && P.plays) {
    const d = decMoves(decPos(P.pos), P.side, P.plays[0][0]);
    const froms = new Set(d.moves.map(c => BG.mvFrom(c)));
    marks = [...froms].map(f => ({ side: P.side, p: f, cls: 'far' }));
    render();
  }
};
$('#lsNext').onclick = () => {
  if (lesson && lesson.op) { OPH.next(); return; }
  if (lesson && lesson.ramp) { const it = rampItem(); if (!(it.k === 'explain' || lesson.rok)) return; if (lesson.ri + 1 < lesson.ramp.length) { lesson.ri++; loadRamp(); } else rampDone(); return; }
  if (!lesson || !lesson.answered) return;
  const s = LESSONS.steps[lesson.step];
  lesson.fb = null; extraArrows = []; marks = [];
  if (lesson.i + 1 < s.problems.length) { lesson.i++; loadLessonProblem(); return; }
  const score = lesson.results.reduce((a, b) => a + (b || 0), 0), pass = score >= 75;
  const pr = lsProgress(); const old = pr[s.id] || { best: 0, pass: false };
  pr[s.id] = { best: Math.max(old.best, score), pass: old.pass || pass };
  try { localStorage.setItem(LS_STORE, JSON.stringify(pr)); } catch (e) {}
  $('#ldTitle').textContent = pass ? t('ls.passed') : t('ls.almost');
  $('#ldSub').innerHTML = t('ls.total', { n: score }) + (pass ? '' : '<br>' + t('ls.needPass'));
  $('#btnLessonNextStep').classList.toggle('hidden', lesson.step + 1 >= LESSONS.steps.length);
  showLessonView('lessonDoneView'); showOverlay('#lessonOverlay');
  if (pass) confetti();
};
$('#lsQuit').onclick = () => quitSpecial();
$('#lsList').onclick = () => { if (!lesson) return; if (lesson.op) { OPH.toList(); return; } const id = LESSONS.steps[lesson.step].id; openLessons(lsCourseOf(id)); };

// ====================================================================== puzzles
let PUZZLES = null;
// puzzles v3: categories (tabs / cards) of stages of 10 (shared PZBook: stars, medals, unlocks). Each puzzle has an id;
// the 16 original puzzles keep their old progress keys ("L-j") as ids. Progress: PZ_STORE {id: stars (1–3) | true (old = 3)}.
const puzzlesReady = fetch('puzzles.json?v=20261021fz').then(r => r.json()).then(d => {
  if (!d.cats && d.levels) d.cats = [{ id: 'mix', puzzles: d.levels.flatMap((L, i) => L.puzzles.map((P, j) => Object.assign({ id: i + '-' + j }, P))) }];
  return (PUZZLES = d);
}).catch(() => null);
let pzCat = 0;
const pzcName = id => id === 'mix' ? t('btn.puzzle') : t('pzc.' + id), pzcText = (id, k) => id === 'mix' ? '' : t('pzc.' + id + k);
const pzStars = v => v === true ? 3 : (+v || 0);
// Puzzles replaced on 2026-10-21 (fun refresh, tools/refresh_fun.js) keep their id; the previous content is in
// PUZZLES.old[id]. A player who already had a record for the id when this version first ran keeps the old puzzle
// (snapshot in PZ_KEEP), and dailies up to PUZZLES.cut keep theirs; everyone else gets the new one.
const PZ_KEEP = STORE + '-pz-keep';
function pzKeep() {
  if (!PUZZLES || !PUZZLES.old || !PUZZLES.cut) return [];
  let s = null; try { s = JSON.parse(localStorage.getItem(PZ_KEEP) || 'null'); } catch (e) {}
  if (!s || s.cut !== PUZZLES.cut) {
    const pr = pzProgress(); s = { cut: PUZZLES.cut, ids: Object.keys(PUZZLES.old).filter(id => pr[id] !== undefined && pr[id] !== null) };
    try { localStorage.setItem(PZ_KEEP, JSON.stringify(s)); } catch (e) {}
  }
  return s.ids;
}
function pzAt(ci, j, daily) {
  const P = PUZZLES.cats[ci].puzzles[j], o = P && PUZZLES.old && PUZZLES.old[P.id];
  return o && ((daily && daily <= PUZZLES.cut) || pzKeep().includes(P.id)) ? o : P;
}
function pzRecs(C, pr) { pr = pr || pzProgress(); return C.puzzles.map(P => pzStars(pr[P.id])); }
function showPzView(v) { ['pzListView', 'pzGridView'].forEach(id => $('#' + id).classList.toggle('hidden', id !== v)); }
// collection layout (same as Reversi's): hero with overall progress + continue, daily card, group tabs, theme cards with a board, stage grid
const PZ_GROUPS = [['mid', ['opening', 'hit', 'point', 'prime', 'blitz']], ['def', ['safe', 'defense']], ['end', ['race', 'bearoff']], ['cube', ['cube']]];
const PZ_LAST = 'aicoding-backgammon-pz-last', PZ_GTAB = 'aicoding-backgammon-pz-tab';
const PZI = {
  mid: '<path d="M4 20 20 4M14 4h6v6"/><path d="M4 14l6 6"/>', def: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>', end: '<path d="M5 21V4h13l-2.5 4L18 12H5"/>', cube: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h.01M15 15h.01M15 9h.01M9 15h.01" stroke-width="3.2"/>',
  opening: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/><path d="M7 7h.01M17 17h.01" stroke-width="3"/>', hit: '<path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5 19 19M19 5l-3.5 3.5M8.5 15.5 5 19"/><circle cx="12" cy="12" r="2.4"/>',
  point: '<path d="M5 20 12 4l7 16z"/><circle cx="12" cy="16.5" r="1.8"/>', prime: '<path d="M3 20 6 6l3 14 3-14 3 14 3-14 3 14"/>', blitz: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  safe: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>', defense: '<path d="M12 3v14M7 8h10M5 13c0 4 3 7 7 7s7-3 7-7"/><circle cx="12" cy="4.5" r="1.6"/>',
  race: '<path d="M3 12h13M12 6l6 6-6 6"/><path d="M3 7h5M3 17h5"/>', bearoff: '<path d="M4 20h16M7 16h10M9 12h6M12 3v6M9.5 6.5 12 9l2.5-2.5"/>',
};
const pzSvg = k => `<svg viewBox="0 0 24 24">${PZI[k] || PZI.point}</svg>`;
const PZ_HUE = { opening: ['#6fd3a0', '#2f7d5a'], hit: ['#ff8f7a', '#9a3f2a'], point: ['#f2c060', '#8e6a26'], prime: ['#c0a0ff', '#5b3f99'], blitz: ['#ffd36b', '#8e7426'],
  safe: ['#73d9c6', '#26786b'], defense: ['#9fb8ff', '#3f5299'], race: ['#5ec6d8', '#2a6f7f'], bearoff: ['#a6dd6c', '#4d7a26'], cube: ['#ff9fd0', '#8f2a6f'], mix: ['#f2c060', '#8e6a26'] };
const PZ_DIFF = { opening: 2, hit: 2, point: 2, prime: 3, blitz: 3, safe: 3, defense: 4, race: 3, bearoff: 3, cube: 4, mix: 3 };
const pzGroupOf = id => (PZ_GROUPS.find(g => g[1].includes(id)) || PZ_GROUPS[0])[0];
function pzThumb(P) { return P.kind === 'cube' ? bgThumb(P.pos, P.side, null) : bgThumb(P.pos, P.side, P.dice); }
async function openPuzzles() {
  await puzzlesReady; selTab('puzzle');
  if (!PUZZLES) { toast(t('ls.fail')); return; }
  PZBook.setLang(LANG);
  const cats = PUZZLES.cats, recsOf = i => pzRecs(cats[i]);
  const groups = PZ_GROUPS.map(([g, ids]) => [g, cats.map((C, i) => ids.includes(C.id) ? i : -1).filter(i => i >= 0)]).filter(g => g[1].length);
  let cur = ''; try { cur = localStorage.getItem(PZ_GTAB) || ''; } catch (e) {}
  if (!groups.some(g => g[0] === cur)) cur = groups.length ? groups[0][0] : '';
  const shown = groups.length > 1 ? (groups.find(g => g[0] === cur) || groups[0])[1] : cats.map((_, i) => i);
  const cont = PZBook.resume(cats.map((C, i) => ({ key: i, recs: recsOf(i), cat: pzGroupOf(C.id) })), PZ_LAST);
  const dl = dailyPick(), di = dailyInfo();
  const box = $('#pzLevels');
  box.innerHTML = PZBook.home({
    title: t('pz.title'), lead: t('pz.desc'), all: cats.map((_, i) => recsOf(i)),
    cont: cont && { key: cont.key + ':' + cont.j, no: cont.j + 1, name: pzcName(cats[cont.key].id) },
    daily: dl ? [{ key: '1', board: pzThumb(pzAt(dl.c, dl.j, dl.date)), title: '★ ' + t('daily.title'), date: dl.date.slice(5).replace('-', '/'), done: di.today, go: t('daily.go'),
      sub: `${pzcName(cats[dl.c].id)} · ${PZBook.t('stage', { n: Math.floor(dl.j / PZBook.STAGE) + 1 })} · No.${dl.j + 1} · 🔥 ${t('daily.streak', { n: di.streak })}${di.best > 1 ? ' · ' + t('daily.best', { n: di.best }) : ''}` }] : [],
    cats: groups.length > 1 ? groups.map(([g, ii]) => { const r = ii.map(recsOf).flat(); return { key: g, icon: pzSvg(g), name: t('pzg.' + g), done: r.filter(x => x > 0).length, total: r.length }; }) : [],
    cur, catDesc: groups.length > 1 ? t('pzg.' + cur + '.d') : '',
    cards: shown.map(i => { const C = cats[i], r = recsOf(i), j = PZBook.nextIndex(r), P = pzAt(i, j >= 0 ? j : r.length - 1);
      return { key: String(i), board: P ? pzThumb(P) : '', badge: pzSvg(C.id), name: pzcName(C.id), desc: pzcText(C.id, '.d'), recs: r, diff: PZ_DIFF[C.id] || 3, c: PZ_HUE[C.id] }; }),
  });
  PZBook.bindHome(box, {
    cat: k => { try { localStorage.setItem(PZ_GTAB, k); } catch (e) {} openPuzzles(); },
    cont: v => { const [i, j] = v.split(':').map(Number); startPuzzle(i, j); },
    daily: () => { const d = dailyPick(); if (d) startPuzzle(d.c, d.j, d.date); },
    card: k => openPzGrid(+k),
  });
  showPzView('pzListView'); showOverlay('#puzzleOverlay');
}
function openPzGrid(i, cur) {
  pzCat = i; const C = PUZZLES.cats[i];
  PZBook.setLang(LANG);
  $('#pzLevelHead').innerHTML = PZBook.ghead({ badge: pzSvg(C.id), name: pzcName(C.id), desc: pzcText(C.id, '.long'), chips: [t('pzg.' + pzGroupOf(C.id)), PZBook.t('count', { n: C.puzzles.length })], diff: PZ_DIFF[C.id] || 3, c: PZ_HUE[C.id] });
  const g = $('#pzGrid'); g.innerHTML = PZBook.grid({ recs: pzRecs(C), cur });
  // each tile shows its position (a small board) under the number and stars
  g.querySelectorAll('.pb-tile[data-j]').forEach(el => { const P = pzAt(i, +el.dataset.j); if (!P) return; el.insertAdjacentHTML('afterbegin', `<span class="th">${pzThumb(P)}</span>`); el.classList.add('hasth'); });
  showPzView('pzGridView'); showOverlay('#puzzleOverlay');
  const c = g.querySelector('.pb-tile.cur') || g.querySelector('.pb-tile.next'); if (c && c.offsetTop > g.parentNode.clientHeight * 0.6) c.scrollIntoView({ block: 'center' });
}
$('#pzGrid').onclick = e => {
  const b = e.target.closest('[data-j]'); if (!b) return;
  if (b.getAttribute('aria-disabled')) { toast(PZBook.t('locked')); return; }
  startPuzzle(pzCat, +b.dataset.j);
};
$('#pzBack').onclick = () => openPuzzles();
$('#pzClose').onclick = () => hideOverlay('#puzzleOverlay');
function startPuzzle(ci, j, daily, keep) {
  hideOverlay('#puzzleOverlay');
  if (lesson && lesson.op) exitSpecial();
  stashGame(); lesson = null; document.body.classList.remove('in-lesson'); $('#toast').classList.remove('show');
  if (G.FLAT && !PCW) { scrollTo(0, 0); document.body.scrollTop = 0; }
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); thinking = -1; rvOpen = false;
  pzKeep();   // take the keep-old snapshot before this play can add a record
  const P = pzAt(ci, j, daily);
  if (!daily) PZBook.lastSet(PZ_LAST, ci);
  puzzle = Object.assign({ ci, j, P, side: P.side, state: 'play', daily: daily || null, hinted: false, failed: false, answered: false, cubeQ: P.kind === 'cube' ? P.q : null, posOverride: null }, keep || {});
  document.body.classList.add('in-puzzle');
  if (P.kind === 'cube') { setupProblem(decPos(P.pos), P.side, [1, 2]); turn = null; puzzle.posOverride = decPos(P.pos); }
  else setupProblem(decPos(P.pos), P.side, P.dice);
  render(); if (P.kind === 'cube') { diceLayer.innerHTML = ''; setButtons([]); }
  renderInfo(); renderPuzzleCard();
  if (P.kind === 'cube') pzStatus(pzCubeChoices()); else pzAfterStep();
}
const pzCatId = Pz => PUZZLES.cats[Pz.ci].id;
function renderPuzzleCard() {
  const Pz = puzzle, C = PUZZLES.cats[Pz.ci];
  if (window.PZBook) PZBook.setLang(LANG);
  $('#pzStep').textContent = (Pz.daily ? `★ ${t('daily.title')} ${Pz.daily.slice(5).replace('-', '/')} · ` : '') + `${pzcName(C.id)} · ${PZBook.t('stage', { n: Math.floor(Pz.j / PZBook.STAGE) + 1 })} · No.${Pz.j + 1}`;
  $('#pzTitle').textContent = t('pz.theme.' + (Pz.P.theme || 'best'));
  const goal = Pz.P.kind === 'cube' ? t(Pz.P.q === 'take' ? 'ls.q.take' : 'ls.q.double', { c: pname(Pz.side), o: pname(1 - Pz.side) }) : t('pz.goal', { c: pname(Pz.side), d: Pz.P.dice.join('-') });
  $('#pzGoal').innerHTML = `<span class="pdisc p${Pz.side}"></span><span>${goal}</span>`;
  $('#pzNext').disabled = !!Pz.daily || Pz.j + 1 >= C.puzzles.length || !PZBook.isOpen(pzRecs(C), Pz.j + 1);
  $('#pzHint').disabled = Pz.state !== 'play'; $('#pzAnswer').disabled = Pz.state === 'answer' || Pz.state === 'solved';
  renderInfo();
}
function pzStatus(html) { $('#pzStatus').innerHTML = html; }
function pzPlays() { const P = puzzle.P, p = decPos(P.pos); return P.plays.map(([m, e]) => { const d = decMoves(p, P.side, m); return { moves: d.moves, key: BG.key(d.pos), pos: d.pos, e }; }); }
function pzTable(plays, mine) { return `<div class="plays-table">${plays.slice(0, 5).map((x, i) => `<div class="${i === 0 ? 'best' : ''} ${i === mine ? 'mine' : ''}"><span>${i + 1}</span><span>${BG.notation(x.moves)}</span><span>${fmtE(x.e)}</span></div>`).join('')}</div>`; }
// positional explanation stored with the puzzle (computed from features at generation with the 2-ply values):
// the situation (what this kind of position asks for), why the best play is right, and how it beats the tempting alternative
function pzExplainHTML(mine) {
  const P = puzzle.P; if (!P.r && !P.sit && !P.cx) return '';
  const plays = P.kind === 'cube' ? null : pzPlays();
  let h = '<div class="ls-why pz-why">';
  if (P.sit) h += `<div class="sit" style="margin:0 0 6px"><b>${t('rv.sitLbl')}</b>${t(P.sit[0], P.sit[1])}</div>`;
  if (P.cx) h += `<ul>${P.cx.map(r => `<li>${t(r[0], r[1])}</li>`).join('')}</ul>`;
  if (plays && window.BGX && BGX.teach && window.BGTeachHTML) { try { const mi = mine > 0 && mine < plays.length ? mine : -1; h += BGTeachHTML(BGX.teach(decPos(P.pos), P.side, plays[0], mi > 0 ? plays[mi] : null), t, true); } catch (e) {} }
  if (plays && P.r) {
    const alt = mine > 0 && mine < plays.length ? mine : (P.alt || 1), altP = plays[alt];
    const rs = (alt === (P.alt || 1) ? P.r : null);
    if (altP) h += `<div class="pz-alt">${t('pz.altIs', { m: mvb(BG.notation(altP.moves)), d: (plays[0].e - altP.e).toFixed(3) })}</div>`;
    let list = rs;
    if (!list && window.BGX) { try { list = BGX.compare(decPos(P.pos), P.side, plays[0], altP).r.map(z => [z.k, z.a]); } catch (e) { list = P.r; } }
    if (list && list.length && !(window.BGX && BGX.teach && window.BGTeachHTML)) h += `<ul>${list.map(r => `<li class="${r[0] === 'x.win' ? 'num' : ''}">${t(r[0], r[1])}</li>`).join('')}</ul>`;   // (the old feature list: only without the teaching comment below)
  }
  return h + '</div>';
}
// ---- puzzles v2 (common spec): a puzzle is one play (all the dice of the roll). The player keeps moving checkers
// until the whole play is made (status shows the dice still to play) and it is judged on "Confirm" as before.
// OBVIOUS MISTAKE (flagged at once, mid-play): a checker move after which none of the stored candidate plays (the
// engine's top plays for this roll, up to six) can be reached any more — however the rest of the roll is played,
// the result is worse than all of them. Illegal uses of the dice cannot happen: the board only offers legal steps.
function pzReach(q, left, used) {   // final positions reachable from a part-played turn
  const out = new Set(), seen = new Set(), side = turn.side, dice = turn.dice;
  const rec = (q, left, used) => {
    const k = BG.key(q) + left.join(''); if (seen.has(k)) return; seen.add(k);
    const st = BG.legalSteps(q, side, left, dice, used);
    if (!st.length) { out.add(BG.key(q)); return; }
    for (const x of st) { const r = q.slice(); BG.apply(r, side, x.from, x.to); const i = left.indexOf(x.die); rec(r, left.slice(0, i).concat(left.slice(i + 1)), used + 1); }
  };
  rec(q, left, used);
  return out;
}
function pzFail(html) {
  const Pz = puzzle; Pz.state = 'fail'; Pz.failed = true; SFX.chime(false);
  pzStatus(html); render(); renderPuzzleCard();
}
function pzAfterStep() {
  const Pz = puzzle; if (!Pz || !turn || Pz.state !== 'play') return;
  const plays = pzPlays().slice(0, 6), reach = pzReach(turn.pos, turn.left, turn.steps.length);
  if (turn.steps.length && !plays.some(x => reach.has(x.key))) {   // obvious mistake: fail now
    turn.locked = true;
    const steps = turn.steps.map(s => s.code);
    turn.pos = turn.start.slice(); turn.steps = []; turn.left = [];
    extraArrows = [{ side: Pz.side, start: turn.start, moves: plays[0].moves, cls: 'hint' }, { side: Pz.side, start: turn.start, moves: steps, cls: 'bad' }];
    pzFail(`<b class="ng">${PZBook.t('blunder')}</b> ${t('pz.failWhy', { m: mvb(BG.notation(plays[0].moves)), l: '>' + (plays[0].e - plays[plays.length - 1].e).toFixed(3) })}` + pzExplainHTML(-1) + pzTable(pzPlays(), -1));
    return;
  }
  const n = BG.maxUse(turn.pos, turn.side, turn.left);
  pzStatus(t('pz.start') + (n ? ` <b>${PZBook.t('movesLeft', { n })}</b>` : ''));
}
function pzSolved(extra) {
  const Pz = puzzle, C = PUZZLES.cats[Pz.ci], pr = pzProgress(), stars = PZBook.starsFor(Pz);
  const before = pzRecs(C, pr);
  pr[Pz.P.id] = Math.max(pzStars(pr[Pz.P.id]), stars); try { localStorage.setItem(PZ_STORE, JSON.stringify(pr)); } catch (e) {}
  const after = pzRecs(C, pr), ev = PZBook.events(before, after, Pz.j);
  Pz.state = 'solved';
  if (Pz.daily) dailySolved(Pz.daily, Pz.hinted || Pz.failed);
  SFX.chime(true); confetti(); if (ev.length) setTimeout(confetti, 650);
  pzStatus(`<b class="ok">${t('pz.solved')}</b> ${extra || ''}` + (Pz.daily ? `<br>🔥 ${t('daily.streak', { n: dailyInfo().streak })}` : '') + PZBook.solved({ stars, recs: after, j: Pz.j, events: ev }) + pzExplainHTML(0));
  render(); renderPuzzleCard();
}
function puzzleSubmit(tt) {
  const Pz = puzzle, plays = pzPlays(), k = BG.key(tt.pos);
  const mine = plays.findIndex(x => x.key === k);
  const ok = mine === 0 || (mine > 0 && plays[mine].e >= plays[0].e - 0.004);
  turn.locked = true;
  if (ok) { pzSolved(t('pz.solvedSub', { m: mvb(BG.notation(plays[0].moves)), g: (plays[0].e - plays[1].e).toFixed(3) }) + pzTable(plays, 0)); return; }
  const myE = mine >= 0 ? plays[mine].e : null;
  turn.pos = turn.start.slice(); turn.steps = []; turn.left = [];
  extraArrows = [{ side: Pz.side, start: turn.start, moves: plays[0].moves, cls: 'hint' }, { side: Pz.side, start: turn.start, moves: tt.steps.map(s => s.code), cls: 'bad' }];
  pzFail(`<b class="ng">${t('pz.fail')}</b> ${t('pz.failWhy', { m: mvb(BG.notation(plays[0].moves)), l: myE === null ? '>' + (plays[0].e - plays[plays.length - 1].e).toFixed(3) : (plays[0].e - myE).toFixed(3) })}` + pzExplainHTML(mine) + pzTable(plays, mine));
}
// cube puzzles: the decision buttons live in the status area
function pzCubeChoices() {
  const P = puzzle.P;
  return `<div class="choices pz-choices">${P.opts.map((o, i) => `<button data-ci="${i}">${t('ls.opt.' + o)}</button>`).join('')}</div>`;
}
$('#pzStatus').addEventListener('click', e => {
  const b = e.target.closest('button[data-ci]'); const Pz = puzzle; if (!b || !Pz || Pz.state !== 'play' || Pz.P.kind !== 'cube') return;
  const i = +b.dataset.ci, P = Pz.P;
  if (i === P.ans) pzSolved(`${t('pz.cubeAns', { a: t('ls.opt.' + P.opts[P.ans]) })}`);
  else pzFail(`<b class="ng">${t('pz.fail')}</b> ${t('pz.cubeAns', { a: t('ls.opt.' + P.opts[P.ans]) })}` + pzExplainHTML(-1));
});
$('#pzRetry').onclick = () => { if (puzzle) startPuzzle(puzzle.ci, puzzle.j, puzzle.daily, { hinted: puzzle.hinted, failed: puzzle.failed, answered: puzzle.answered }); };
$('#pzNext').onclick = () => {
  if (!puzzle) return;
  const { ci, j } = puzzle, C = PUZZLES.cats[ci];
  if (j + 1 < C.puzzles.length && PZBook.isOpen(pzRecs(C), j + 1)) startPuzzle(ci, j + 1);
};
$('#pzList').onclick = () => { if (!puzzle) return; if (puzzle.daily) openPuzzles(); else openPzGrid(puzzle.ci, puzzle.j); };
$('#pzQuit').onclick = () => quitSpecial();
$('#pzHint').onclick = () => {
  const Pz = puzzle; if (!Pz || Pz.state !== 'play') return;
  Pz.hinted = true;
  if (Pz.P.kind === 'cube') { pzStatus(t('ls.' + (Pz.P.q === 'take' ? 'takepoint' : 'racecube') + '.hint') + pzCubeChoices()); return; }
  const plays = pzPlays(); const froms = new Set(plays[0].moves.map(c => BG.mvFrom(c)));
  marks = [...froms].map(f => ({ side: Pz.side, p: f, cls: 'far' }));
  render(); pzStatus(t('pz.hintText', { n: froms.size }) + (Pz.P.sit ? ' ' + t(Pz.P.sit[0], Pz.P.sit[1]) : Pz.P.theme ? ' ' + t('pz.themeHint.' + Pz.P.theme) : ''));
};
$('#pzAnswer').onclick = async () => {
  const Pz = puzzle; if (!Pz) return;
  Pz.state = 'answer'; Pz.hinted = true; Pz.answered = true; marks = []; extraArrows = [];
  if (Pz.P.kind === 'cube') { pzStatus(`${t('pz.cubeAns', { a: t('ls.opt.' + Pz.P.opts[Pz.P.ans]) })}` + pzExplainHTML(-1)); renderPuzzleCard(); return; }
  const plays = pzPlays();
  setupProblem(decPos(Pz.P.pos), Pz.side, Pz.P.dice); render(); renderPuzzleCard();
  pzStatus(t('pz.showing'));
  await sleep(400);
  if (puzzle !== Pz) return;
  turn.locked = false;
  await playMovesAnimated(plays[0].moves);
  if (puzzle !== Pz || !turn) return;
  turn.locked = true; render();
  pzStatus(t('pz.answerDone', { m: mvb(BG.notation(plays[0].moves)) }) + pzExplainHTML(0) + pzTable(plays, -1));
  renderPuzzleCard();
};
// ---- daily puzzle
const DAILY_STORE = STORE + '-daily';
let daily = { last: '', streak: 0, best: 0, days: {} };
try { Object.assign(daily, JSON.parse(localStorage.getItem(DAILY_STORE) || '{}')); } catch (e) {}
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// a different category every day; weekdays get easier stages early in the week, the weekend the hardest
function dailyPick() {
  if (!PUZZLES || !PUZZLES.cats || !PUZZLES.cats.length) return null;
  const now = new Date(), date = ymd(now);
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  let h = Math.imul(day, 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; h >>>= 0;
  const cats = PUZZLES.cats, c = day % cats.length, n = cats[c].puzzles.length, wd = now.getDay();
  const st = Math.max(1, Math.ceil(n / PZBook.STAGE)), stage = Math.min(st - 1, wd === 0 || wd === 6 ? st - 1 : Math.floor((wd - 1) * st / 5));
  const a = stage * PZBook.STAGE, b = Math.min(n, a + PZBook.STAGE);
  return { date, c, j: a + h % Math.max(1, b - a) };
}
function dailyInfo() {
  const today = ymd(new Date()), y = new Date(); y.setDate(y.getDate() - 1);
  const alive = daily.last === today || daily.last === ymd(y);
  return { streak: alive ? daily.streak : 0, best: daily.best || 0, today: !!daily.days[today] };
}
function dailySolved(date, hinted) {
  if (daily.days[date]) return;
  const y = new Date(date + 'T12:00:00'); y.setDate(y.getDate() - 1);
  daily.streak = daily.last === ymd(y) ? daily.streak + 1 : 1;
  daily.last = date; daily.best = Math.max(daily.best || 0, daily.streak); daily.days[date] = hinted ? 'h' : 1;
  try { localStorage.setItem(DAILY_STORE, JSON.stringify(daily)); } catch (e) {}
}

// ====================================================================== boot
updateGeom(); geomReady = true;
const hadSave = load();
try { const sp = localStorage.getItem('atlas-sfx'); if (sp === '0' || sp === '1') settings.sound = sp === '1'; } catch (e) {} // サイト共通のサウンド設定（トップページと連動）
applyCk();
if (window.BGTheme) { settings.skin = BGTheme.skinId(settings.skin); BGTheme.applySkin(settings.skin); }
if (window.FlipBtn) FlipBtn.init({ game: 'backgammon', lang: () => LANG, onChange: () => { drawBoardSvg(); try { render(); renderInfo(); } catch (e) {} } });   // 盤面反転
drawBoardSvg();
// a game that was already finished when the page was saved: don't show its result (win condition) again on every visit
try { if (hadSave && match) match.games.forEach((gm, g) => { if (stateAt(g, gm.actions.length).over) gameOverShown.add(g + ':' + gm.actions.length); }); } catch (e) {}
if (settings.lang && SUPPORTED.includes(settings.lang)) LANG = settings.lang;
try { const g = localStorage.getItem('aicoding-lang'); if (SUPPORTED.includes(g)) LANG = g; } catch (e) {}
try { const q = new URLSearchParams(location.search).get('lang'); if (q && SUPPORTED.includes(q)) LANG = q; } catch (e) {}
applyI18n();
$('#langSel').onchange = e => {
  LANG = e.target.value; settings.lang = LANG; save(); applyI18n();
  try { localStorage.setItem('aicoding-lang', LANG); } catch (_) {}
  render(); renderInfo();
  if ($('#newOverlay').classList.contains('show')) segSync();
  if (lesson && lesson.op) { if (window.OPH) OPH.relang(); }
  else if (lesson) { renderLessonCard(); renderLessonFb(); }
  if (puzzle) renderPuzzleCard();
  if (window.OPH && (OPH.isList() || OPH.isItem())) { if (!(lesson && lesson.op)) OPH.relang(); }
  else if ($('#lessonOverlay').classList.contains('show')) { if (!$('#lessonListView').classList.contains('hidden')) openLessons(); else if (!$('#lessonIntroView').classList.contains('hidden')) openIntro(introIdx); }
  if ($('#puzzleOverlay').classList.contains('show')) { if (!$('#pzListView').classList.contains('hidden')) openPuzzles(); else openPzGrid(pzCat); }
  if ($('#rulesOverlay').classList.contains('show')) renderRules();
  if (window.PZBook) PZBook.setLang(LANG);
  if (HB) HB.relabel();
  if (window.BGCoach) BGCoach.relabel();
  if (window.GameRecord) GameRecord.relabel();
};
if (window.PZBook) PZBook.setLang(LANG);
// PC header bar: title left, menu (new > undo > hint > rules > lessons > puzzles) + icons right, game info in between
// 勝敗記録 (shared/record.js) and the coach switch (coach.js): both go into the menu / icon set before the header bar takes them
const recFmt = () => { const n = match ? match.len : settings.matchLen; return n ? 'm' + n : 'g1'; };
const recFmtName = k => k === 'g1' ? t('ng.single') : ['m3', 'm5', 'm7'].includes(k) ? t('ng.' + k) : t('info.match', { n: +String(k).slice(1) });
if (window.GameRecord) GameRecord.init({ game: 'backgammon', lang: () => LANG, menu: '.controls', sides: () => [pname(0), pname(1)], variant: () => { const k = recFmt(); return { k, n: recFmtName(k) }; }, variants: () => ['g1', 'm3', 'm5', 'm7'], variantName: k => recFmtName(k), defVariant: 'g1' });   // 戦績 by format (single game / n-point match; same keys as online)
if (window.BGCoach) BGCoach.init();
HB = window.HeaderBar ? HeaderBar.init({ order: ['#btnNew', '#btnUndo', '#btnResign', '#btnHint', '#btnRules', '#btnLesson', '#btnPuzzle'], lang: () => LANG }) : null;
// 途中セーブ (shared/gamesave.js page(), 2026-12-10): the menu's セーブ, the question on leaving in the middle of a game, the portal's 続きから
if (window.GameSave) GameSave.page({ id: 'backgammon', keys: [STORE], flush: save, lang: () => LANG,
  can: () => !lesson && !puzzle && !inStudy() && !!match && !match.rt && (settings.mode === 'ai' || settings.mode === 'pvp'),
  live: () => canResign(), ply: () => match ? match.games.reduce((n, gm) => n + gm.actions.length, 0) : 0, info: () => ({ mode: settings.mode, level: settings.level }),
  drop: () => { try { const d = JSON.parse(localStorage.getItem(STORE) || '{}'); delete d.match; localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} match = null; } });
if (HB) HB.onChange(() => { try { updateGeom(); if (match) renderInfo(); } catch (e) {} });
updateGeom();
if (window.RulesOffer) RulesOffer.init({ game: 'backgammon', lang: () => LANG, open: () => openRules(0), watch: '#rulesOverlay' });
if (hadSave) { view = settings.mode === 'ai' ? humanSide : 0; cur = latestIdx(); updateCommit(); }
if (loadFromHash()) { /* shared match opened */ }
else if (!hadSave) startNewMatch();   // no new-game dialog on load: a game with the default settings is ready (対局 opens the settings)
else { render(); renderInfo(); analyzeCurrent(); drive(); }
// for tests
window.__bg = {
  get match() { return match; }, get cur() { return cur; }, get turn() { return turn; }, settings, get lesson() { return lesson; }, get puzzle() { return puzzle; }, get rv() { return rv; },
  BG, startNewMatch, humanRoll, commitTurn, undoStep, viewAt, latestIdx, encodeMatch, loadText, stateAt, curState, legalNow, doStep: s => (turn && !turn.locked ? doStep(s, false) : false), runReview,
  get busy() { return thinking >= 0 || busyRolling || !!(turn && turn.locked); }, dailyPick, setSeed: s => { pendingSeed = s; },
};
// the portal's card (2026-11-14): open a part of the page directly — puzzles (cont: the next one · d1: today's), lessons (open: the
// openings), the online match search. null = not ready yet (the caller tries again).
window.AtlasDeep = function (mode, sub) {
  if (typeof openPuzzles !== 'function' || !$('#btnStart')) return null;
  const click = (sel, n = 0) => { const b = document.querySelector(sel); if (b) b.click(); else if (n < 30) setTimeout(() => click(sel, n + 1), 150); };
  if (mode === 'puzzle') { Promise.resolve(openPuzzles()).then(() => { if (sub === 'd1') click('#pzLevels [data-pbh-daily]'); else if (sub === 'cont') click('#pzLevels [data-pbh-cont]'); }); return true; }
  if (mode === 'lesson') { if (sub === 'open' && window.OPH) Promise.resolve(lessonsReady).then(() => OPH.open()); else openLessons(); return true; }
  if (mode === 'online') { if (typeof window.olStartSearch !== 'function') return null; window.olStartSearch(); return true; }
  if (mode === 'rated') { rtStart(); return true; }
  return false;
};
{ const q = new URLSearchParams(location.search), m = q.get('mode');
  if (m && /^(puzzle|lesson|online|rated)$/.test(m) && q.get('skin') !== 'atlas') {   // the plain 2D page opened at a part of it
    let n = 0; const go = () => { const r = window.AtlasDeep(m, q.get('sub')); if (r === null && ++n < 60) return setTimeout(go, 200);
      ['mode', 'sub', 'tc'].forEach(k => q.delete(k)); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); };
    if (document.readyState === 'complete') setTimeout(go, 1200); else addEventListener('load', () => setTimeout(go, 1200));
  }
}
