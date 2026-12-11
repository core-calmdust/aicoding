'use strict';
// Kōnane (Hawaiʻi) — page script, built on the Ugolki page (same structure as Nine Men's Morris, the site's reference page):
// board + side panel, AI (20 steps) in Web Workers, rated games vs the AI (予備選), lessons, puzzles ("win in N": the
// opponent is left without a capture, PZBook v2), post-game review with a coach, share / paste, daily puzzle.
// ====================================================================== rules (shared with the engine)
const E = window.FoxEngine, WIN = E.WIN, WINT = E.WINT;
const P1 = 1, P2 = 2;                 // P1 = Black (moves first), P2 = White
const RULE_ORDER = E.RULE_ORDER;
const mFrom = E.mFrom, mTo = E.mTo, mRm = E.mRm;
const pathStarts = (m, pre) => { const p = E.path(m); return pre.every((x, k) => p[k] === x); };
const hopsOf = (pos, m) => Math.max(0, E.path(pos, m).length - 1);   // squares along the move: 1 = a step, 2+ = leaps (a slide counts 1)
const NS_ = () => E.N, NN_ = () => E.NN;   // board size of the current rule (6 / 8 / 10)
let gq = E.DEFAULT_QUIET;           // the quiet-move limit in play (moves each without a capture before the fox wins)
let gv = E.DEFAULT_RULE;            // the rule set in play (g15 = 15 geese, no retreat: the default)
let HB = null;                        // PC header bar (shared/headerbar.js)
let startSpec = null;                 // lesson / puzzle start position (null = the normal starting position)
let moves = [];                       // game record (move numbers, see engine.js)
let cur = 0;                          // number of moves shown
let flip = false;                     // board seen from Black's side (Black at the bottom)
let gfirst = P1;                      // who moves first in this game (P1 the fox = the default, or P2 the geese); lessons / puzzles carry their own side to move
function setFirst(p) { gfirst = p === P2 ? P2 : P1; E.setFirst(gfirst); if (typeof anaCache !== 'undefined') anaCache.clear(); }
function setQuietG(n) { gq = E.QUIET_OPTS.includes(+n) ? +n : E.DEFAULT_QUIET; E.setQuiet(gq); if (typeof anaCache !== 'undefined') anaCache.clear(); }   // the quiet-move limit in play, moves each (2026-11-19: 30 / 40 / 50, the default 40)
function setVariant(k) { gv = RULE_ORDER.includes(k || settings.rule) ? (k || settings.rule) : E.DEFAULT_RULE; settings.rule = gv; E.setRule(gv); anaCache.clear(); document.documentElement.dataset.rule = gv; }
const startKey = () => gv + ':' + gq + ':' + (startSpec ? JSON.stringify(startSpec) : 'f' + gfirst);
const keyOf = i => startKey() + '|' + moves.slice(0, i).join(',');
let posCache = { key: '' };
function posAt(i) {
  const key = keyOf(i);
  if (posCache.key === key) return posCache;
  const r = E.replay(startSpec, moves.slice(0, i));
  posCache = { key, pos: r.pos, hashes: r.hashes };
  return posCache;
}
// {over, winner, draw, why}
function statusAt(i) {
  if (manualEnd && !kenSw && manualEnd.n === moves.length && i === moves.length && !lesson && !puzzle && settings.mode !== 'online') return manualEnd;
  if (settings.mode === 'online' && !kenSw && window.olOver && i === moves.length && !lesson && !puzzle) { const o = olOver(); if (o) return o; }
  if (rgame && rgame.over && !kenSw && i === moves.length && !lesson && !puzzle) return rgame.over;
  const pc = posAt(i), j = E.judge(pc.pos, pc.hashes);   // 同じ局面3回目・取りのない60手ずつは狐の勝ち
  // 交代2局戦の2局目：狐の取った数が1局目を上回ったらそこで決着（2026-11-20 user）
  if (!j.over && mt && mt.g === 2 && mt.r1 && !kenSw && !lesson && !puzzle && settings.mode !== 'online' && pc.pos.cap > mt.r1.caps) return { over: true, winner: P1, why: 'mtCaps' };
  return j;
}
const toMoveAt = i => posAt(i).pos.turn;
// move name in standard notation (needs the position before the move)
function mvAt(i, html) { const p = posAt(i).pos, s = E.name(p, moves[i]); return html ? s.replace(/x/g, '<span class="x">×</span>') : s; }
function mvIn(pos, m) { return E.name(pos, m); }
const isPass = m => m < 0;

// ====================================================================== state
const STORE = 'aicoding-foxgeese';
const settings = { mode: 'ai', rule: E.DEFAULT_RULE, first: P1, color: 1, level: 6, level2: 6, anim: true, sound: true, hint: false, eval: true, last: true, threat: true, num: true, coach: true, lang: '', bd: 'meadow', pcs: 'cute', dv: 2, quiet: 40, fmt: 'match' };
const SUPPORTED_ALL = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
// the languages whose game texts are complete (i18n-fg.js / i18n-fg-more.js: a language without its own 'title' is not offered)
const SUPPORTED = SUPPORTED_ALL.filter(l => l === 'ja' || l === 'en' || (window.FG_LANGS || []).includes(l));
function detectLang() { const n = (navigator.language || 'ja').toLowerCase(); if (/^zh-(tw|hk|mo|hant)/.test(n)) return SUPPORTED.includes('zh-TW') ? 'zh-TW' : 'en'; const l = ['ja', 'zh', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'].find(c => n.startsWith(c)) || 'en'; return SUPPORTED.includes(l) ? l : 'en'; }
let LANG = detectLang();
const AIW = () => ({ ru: 'ИИ', tr: 'YZ' })[LANG] || 'AI';   // the word "AI" in displayed player labels (ru / tr use their own abbreviation; saved records keep 'AI')
function t(k, v) { let x = (I18N[LANG] || I18N.en)[k]; if (x === undefined) x = I18N.en[k]; if (x === undefined) x = I18N.ja[k]; if (x === undefined) return k; if (typeof x === 'string' && x.indexOf('{q}') >= 0 && !(v && v.q !== undefined)) x = x.replace(/\{q\}/g, gq);   /* (the quiet-move limit in play) */ if (v && typeof x === 'string') x = x.replace(/\{(\w+)\}/g, (_, y) => v[y] !== undefined ? v[y] : ''); return x; }
const pname = p => t(p === P1 ? 'p1' : 'p2');
// AI strength: 20 steps, Lv.1 … Lv.20
const LV_MAX = 20;   // (Lv.21〜23: the top levels on every thread, 2026-11-09)
const LV = i => 'Lv.' + i;   // levels 1 … 20 (kyu / dan names are kept for the Japanese games: shogi, go, gomoku)
const LVD_TOP = { ja: '最強：全CPUコアで長時間、深く読む', en: 'Strongest: long, deep search on every CPU core', zh: '最强：用所有CPU核心长时间深入计算', 'zh-TW': '最強：用所有CPU核心長時間深入計算', ko: '최강: 모든 CPU 코어로 오래, 깊이 읽음', es: 'Máximo: búsqueda larga y profunda con todos los núcleos', fr: 'Ultime : calcul long et profond sur tous les cœurs', pt: 'Máximo: busca longa e profunda com todos os núcleos', de: 'Höchststufe: lange, tiefe Suche auf allen CPU-Kernen', ru: 'Сильнейший: долгий глубокий расчёт на всех ядрах', tr: 'En güçlü: tüm CPU çekirdekleriyle uzun, derin arama', id: 'Terkuat: pencarian panjang dan dalam dengan semua inti CPU', hi: 'सबसे मज़बूत: सभी CPU कोर पर लंबी, गहरी खोज', ar: 'الأقوى: بحث طويل وعميق بكل أنوية المعالج' };
const LVD = i => i > 20 ? LVD_TOP[LANG] || LVD_TOP.en : t('lvd')[i <= 4 ? 0 : i <= 9 ? 1 : i <= 15 ? 2 : 3];
function applyI18n() {
  document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : LANG;
  document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach(e => { e.innerHTML = t(e.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); });
  { const b = document.getElementById('btnResign'); if (b && window.Resign) { b.innerHTML = Resign.icon + '<span></span>'; b.lastChild.textContent = Resign.label(LANG); b.title = Resign.label(LANG); } }
  const sel = document.getElementById('langSel'); if (sel) sel.value = LANG;
  document.title = t('meta.title');
  renderBrand();
}
function renderBrand() { const tt = t('title'); $('#brandTitle').textContent = tt; $('#brandSub').textContent = t('sub'); const h1 = $('#brandTitle').closest('h1'); if (h1) h1.style.setProperty('--tl', Math.max(14, tt.length)); }   // (the portal skin moves the title into its top bar)
let humanColor = P1;
let reviewing = false;
let ken = null, kenSw = false, rvbHov = null, BOX = null;   // PC review box: exploring (検討) state, swap flag, hovered candidate, the box
let manualEnd = null;    // resignation / agreed draw in a game vs the AI or between two players: { over, winner, draw, why, n }
let aiVals = [];         // the AI's own search values (its view), newest last: for its draw offers and resignations
let evals = [];          // evals[i] = evaluation after i moves (P1 = Black's view)
let busyToken = 0;
let lesson = null, puzzle = null;
let rtHold = false;      // a rated game restored on page load: its clock waits for the first move
let rgame = null;        // rated game vs the AI: { id, lv, or, my, tag, ct: [ms, ms], t, over, done }
let gameOverShown = false;
let sel = null;          // human input in progress: { from, trail: [squares], cands: [moves] }
let pendRm = -1;         // seneca: the blocked enemy counter chosen to be removed this turn (several to choose from)

function validMoves(list) {
  try { const pos = E.Pos.from(startSpec); for (const m of list) { if (typeof m !== 'number' || !pos.moves().includes(m)) return false; pos.play(m); } return true; } catch (e) { return false; }
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (!d) return false;
    Object.assign(settings, d.settings || {});
    if (settings.mode === 'online') settings.mode = 'pvp';
    if (!(settings.level >= 1 && settings.level <= LV_MAX)) settings.level = 6;
    if (!(settings.level2 >= 1 && settings.level2 <= LV_MAX)) settings.level2 = 6;
    setVariant(d.rule || settings.rule);
    if (settings.color !== P2) settings.color = P1;   // (the old 「ランダム」 choice: the side pulldown has the fox and the geese)
    setFirst(d.first); if (!E.QUIET_OPTS.includes(settings.quiet)) settings.quiet = E.DEFAULT_QUIET; setQuietG(d.quiet || settings.quiet);   // (saves before 2026-11-19 had no limit stored: the new default)
    if (Array.isArray(d.moves)) {
      startSpec = null;
      if (!validMoves(d.moves)) return false;
      moves = d.moves; humanColor = d.humanColor || 1; manualEnd = d.end && d.end.n === d.moves.length ? d.end : null; evals = Array.isArray(d.evals) ? d.evals : [];
      rgame = d.rated && d.rated.id ? d.rated : null; if (rgame && !rgame.over) { rgame.t = Date.now(); rtHold = true; }
      mt = d.mt && d.mt.g ? d.mt : null;
      cur = moves.length; gameOverShown = statusAt(cur).over;
      return true;
    }
  } catch (e) {}
  return false;
}
function save() {
  if (settings.mode === 'online') { try { const d = JSON.parse(localStorage.getItem(STORE) || '{}'); d.settings = Object.assign({}, settings, { mode: 'pvp' }); localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} return; }
  if (lesson || puzzle) { try { const d = JSON.parse(localStorage.getItem(STORE) || '{}'); d.settings = settings; localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} return; }
  try { localStorage.setItem(STORE, JSON.stringify({ settings, rule: gv, first: gfirst, quiet: gq, moves, humanColor, evals: evals.slice(0, moves.length + 1), rated: rgame, end: manualEnd, mt })); } catch (e) {}
}

// ====================================================================== engine workers
let jobId = 0;
const ENGINE_URL = 'engine.js?v=13';
function makeWorker() {
  const w = new Worker(ENGINE_URL);
  w.jobs = new Map();
  w.onmessage = e => {
    const m = e.data, j = w.jobs.get(m.id); if (!j) return;
    if (m.type === 'progress') { j.onProgress && j.onProgress(m); return; }
    w.jobs.delete(m.id); j.resolve(m);
  };
  return w;
}
// search speed of the last search on several threads (nodes per second, all threads), shown quietly at the end of the info line
let lastNps = 0;
const npsText = () => lastNps ? '  ·  ' + (lastNps >= 1e6 ? (lastNps / 1e6).toFixed(1) + 'M' : Math.round(lastNps / 1e3) + 'k') + ' nps' : '';
function noteNps(nodes, ms) {
  if (!(nodes > 20000 && ms > 20)) return;
  lastNps = nodes / ms * 1000;
  const el = document.getElementById('infoLine'); if (el && el.dataset.base !== undefined) el.textContent = el.dataset.base + npsText();
}
let aiW = makeWorker(), anaW = makeWorker();
// multi-threaded search (shared/mtsplit.js; common rule 2026-11-08「本編のマルチスレッド」全タイトル対応): several plain workers of this
// engine share the root moves and the main line (Young Brothers Wait) — no shared memory, so no isolation, no reload, and sign-in /
// online play are untouched. Analysis, hints, the coach, the review box and the levels that think by time (Lv.19・20, rated games
// too) go to the threads when they are free; the levels decided by depth / positions stay on the one-thread workers.
// Shared mode (2026-11-09): on a cross-origin isolated page (sw.js: Document-Isolation-Policy on Chromium; elsewhere the COOP mode
// once the option is turned on, without sign-in / online play — the same choice as the mtengine.js games) the workers share one
// transposition table (shared/mttt.js); otherwise they run as before, each with its own.
// (latrunculi: the engine is plain JS on one thread for now — no worker pool, no shared table)
// (2026-11-18: the engine speaks the ladder protocol now — the root moves are shared by plain workers, each with its own table)
if (window.MTSplit) MTSplit.init();
const MTP = window.MTSplit ? MTSplit.use({ url: ENGINE_URL, drive: MTSplit.ladder.drive }) : null;
// (2026-11-11) On an isolated page the threads are core_mt.wasm's instead (shared/mtengine.js: the lead engine.js?…&mt=1, the helpers
// mt-helper.js): Praline's Young Brothers Wait in C splits every node of the search (and the root), one table in the shared memory
// (claude/konane-spec.md「αβ を C に」). mtsplit.js stays for a page that is not isolated, and while that pool is busy.
const MCP = null;
const mtLevel = lv => { const L = E.LEVELS[lv]; return !!(L && L.s && L.ms && !L.nk); };   // a level that thinks by time
function mtWants(which, msg) {
  if (msg.type === 'analyze' || msg.type === 'cands') return true;
  if (msg.type !== 'think') return false;
  if (msg.cfg) return !!msg.cfg.s && msg.cfg.threads > 1;   // PRO: its own thread count with any limit of the search (not the weak steps' root values)
  return mtLevel(msg.level) || (which === 'ana' && msg.level === 19);   // (rated games too: the user's decision 2026-11-08; 19 = COACH_DEEP, the coach's deeper pass)
}
function request(which, msg, onProgress) {
  // a top level (Lv.21〜) right after the page has opened: wait up to 4 s for the threads rather than start on one
  const cOn = MCP && MTEngine.on();
  if ((cOn || (MTP && MTSplit.on())) && which === 'ai' && msg.type === 'think' && msg.level > 20 && !msg.waited) {
    const P = cOn ? MCP : MTP;
    return (async () => { const t0 = Date.now(); while (!P.pool('ai') && Date.now() - t0 < 4000) await new Promise(r => setTimeout(r, 100)); return request(which, Object.assign({}, msg, { waited: 1 }), onProgress); })();
  }
  const cp = cOn && mtWants(which, msg) && MCP.pool(which === 'ai' ? 'ai' : null);
  if (cp) { const t0 = performance.now(), full = { start: startSpec, rule: gv, first: gfirst, quiet: gq, ...msg, ...(msg.cfg ? { mtThreads: msg.cfg.threads } : {}) }; return cp.run(full, onProgress, which).then(r => { if (r) noteNps(r.nodes, performance.now() - t0); return r === undefined ? requestW(which, full, onProgress) : r; }); }
  const mp = MTP && mtWants(which, msg) && MTP.pool(which === 'ai' ? 'ai' : null);
  if (mp) { const t0 = performance.now(), full = { start: startSpec, rule: gv, first: gfirst, quiet: gq, ...msg, ...(msg.cfg ? { mtThreads: msg.cfg.threads } : {}) }; return mp.run(full, onProgress, which).then(r => { if (r) noteNps(r.nodes, performance.now() - t0); return r === undefined ? requestW(which, full, onProgress) : r; }); }
  return requestW(which, msg, onProgress);
}
function requestW(which, msg, onProgress) {   // (the one-thread workers)
  const w = which === 'ai' ? aiW : anaW;
  return new Promise(resolve => { const id = ++jobId; w.jobs.set(id, { resolve, onProgress }); w.postMessage({ start: startSpec, rule: gv, first: gfirst, quiet: gq, ...msg, id }); });
}
function cancelWorker(which) {
  if (MTP) MTP.cancel(which);
  if (MCP) MCP.cancel(which);
  const w = which === 'ai' ? aiW : anaW;
  if (!w.jobs.size) return;
  w.terminate();
  w.jobs.forEach(j => j.resolve(null));
  if (which === 'ai') aiW = makeWorker(); else anaW = makeWorker();
}
const anaCache = new Map();

// ====================================================================== sound
let actx = null;
function ctx() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (actx && actx.state === 'suspended') actx.resume(); return actx; }
function noise(a, t0, dur, vol, freq, q, type) {
  const len = Math.max(1, Math.floor(a.sampleRate * dur)), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const n = a.createBufferSource(); n.buffer = buf; const f = a.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
  const g = a.createGain(); g.gain.value = vol; n.connect(f).connect(g).connect(a.destination); n.start(t0);
}
function tone(a, t0, f0, f1, dur, vol, type) {
  const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine';
  o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.7);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
// wooden "clack" of a piece set down; delay in ms
function sPlace(soft, delay) { if (!settings.sound) return; const a = ctx(); if (!a) return; const t0 = a.currentTime + (delay || 0) / 1000, v = soft ? 0.12 : 0.36; tone(a, t0, 300, 120, 0.12, v); noise(a, t0, 0.03, v * 1.1, 2400, 1.3); }
function sHop(delay) { if (!settings.sound) return; const a = ctx(); if (!a) return; const t0 = a.currentTime + (delay || 0) / 1000; tone(a, t0, 420, 180, 0.1, 0.22); noise(a, t0, 0.025, 0.3, 2800, 1.4); }
function sTake(delay) { if (!settings.sound) return; const a = ctx(); if (!a) return; const t0 = a.currentTime + (delay || 0) / 1000; tone(a, t0, 190, 70, 0.2, 0.26); noise(a, t0, 0.07, 0.18, 600, 0.8, 'lowpass'); }
function sBlock(delay) { if (!settings.sound) return; const a = ctx(); if (!a) return; const t0 = a.currentTime + (delay || 0) / 1000; tone(a, t0, 240, 150, 0.16, 0.22, 'triangle'); noise(a, t0 + 0.05, 0.04, 0.22, 1500, 1.2); }
function sFree(delay) { if (!settings.sound) return; const a = ctx(); if (!a) return; const t0 = a.currentTime + (delay || 0) / 1000; tone(a, t0, 520, 0, 0.14, 0.12, 'triangle'); tone(a, t0 + 0.08, 780, 0, 0.18, 0.1, 'triangle'); }
function sCrown(delay) { if (!settings.sound) return; const a = ctx(); if (!a) return; const t0 = a.currentTime + (delay || 0) / 1000; [659.25, 880, 1318.5].forEach((f, i) => tone(a, t0 + i * 0.07, f, 0, 0.5, 0.1, 'triangle')); }
function playChime(win) {
  if (!settings.sound) return;
  const a = ctx(); if (!a) return;
  const t0 = a.currentTime + 0.05, notes = win ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [392, 349.23, 311.13, 261.63];
  notes.forEach((fr, i) => tone(a, t0 + i * (win ? 0.1 : 0.16), fr, 0, 0.7, 0.16, win ? 'triangle' : 'sine'));
}
function playTick() { if (!settings.sound) return; const a = ctx(); if (!a) return; tone(a, a.currentTime, 880, 0, 0.08, 0.05, 'triangle'); }
const sMill = () => sCrown();   // the rules tutorial's "ok" sound

// ====================================================================== DOM / board
const $ = s => document.querySelector(s);
const boardEl = $('#board'), piecesEl = $('#pieces'), fxEl = $('#fx'), linesEl = $('#lines');
document.querySelectorAll('#langSel option').forEach(o => { if (!SUPPORTED.includes(o.value)) o.remove(); });
const reduceMotion = false /* site rule: animations are never skipped for the OS reduce-motion setting */;
const animOn = () => settings.anim && !reduceMotion;
// display row / column of a square (Black's side at the bottom unless flipped)
const dRC = i => { const [r, c] = E.RC[i], n = NS_() - 1; return flip ? [n - r, n - c] : [r, c]; };
const ptX = i => (dRC(i)[1] + 0.5) / NS_() * 100, ptY = i => (dRC(i)[0] + 0.5) / NS_() * 100;
function placeAt(el, i) { el.style.left = ptX(i) + '%'; el.style.top = ptY(i) + '%'; el.style.setProperty('--zr', dRC(i)[0]); }   // --zr: the row (lower rows in front, for the figures seen from the side)
// the papamū: a puka (a shallow hole where a stone sits) on every square, carved / stitched / woven in the style of the
// board design (html[data-bd] sets the colours); coordinates a… along the bottom and 1… up the left
function drawLines() {
  const N = NS_(); document.documentElement.style.setProperty('--S', N);
  // the lines of the cross board (drawn over the art) and a small hollow on each of the 33 points
  const PX = i => dRC(i)[1] + 0.5, PY = i => dRC(i)[0] + 0.5;
  let s = `<path class="grv-hl" d="${boardPath(i => PX(i) + 0.02, i => PY(i) + 0.02)}"/><path class="grv" d="${boardPath(PX, PY)}"/>`;
  s = `<path class="off" d="M0,0h2v2h-2zM5,0h2v2h-2zM0,5h2v2h-2zM5,5h2v2h-2z"/>` + s;   // the four corners outside the cross
  for (const i of E.POINTS) s += `<circle class="pt" cx="${PX(i)}" cy="${PY(i)}" r="0.11"/>`;
  for (let k = 0; k < N; k++) {
    s += `<text class="num" x="${k + 0.5}" y="${N - 0.06}" font-size="0.17" text-anchor="middle">${'abcdefg'[flip ? N - 1 - k : k]}</text>`;
    s += `<text class="num" x="${0.05}" y="${k + 0.56}" font-size="0.17">${flip ? k + 1 : N - k}</text>`;
  }
  linesEl.setAttribute('viewBox', `0 0 ${N} ${N}`);
  linesEl.innerHTML = s;
  boardEl.classList.toggle('no-num', !settings.num);
}
function setFlip(f) { if (f === flip) return; flip = f; drawLines(); syncPieces(posAt(cur).pos, true); }
const flipFor = () => flipAuto() !== !!(window.FlipBtn && FlipBtn.on());   // + the 盤面反転 button (shared/flipbtn.js)
function flipAuto() { return false; }   // (the geese always start on the near side; the 盤面反転 button still turns the board)
const pcEls = new Map();      // square -> element
let shownKey = '';
function newPiece(kind) {     // kind: 1 Black (P1), 3 White (P2)
  const el = document.createElement('div'); el.className = 'pc p' + (kind <= 2 ? 1 : 2);
  el.innerHTML = '<i class="orn"></i>'; el.dataset.k = kind; return el;
}
function syncPieces(pos, force) {
  for (const [i, el] of pcEls) if (force || pos.at(i) !== +el.dataset.k) { el.remove(); pcEls.delete(i); }
  for (let i = 0; i < NN_(); i++) { const k = pos.at(i); if (k && !pcEls.has(i)) { const el = newPiece(k); placeAt(el, i); piecesEl.appendChild(el); pcEls.set(i, el); } }
  for (const [i, el] of pcEls) { placeAt(el, i); el.getAnimations && el.getAnimations().forEach(a => a.cancel()); el.classList.remove('sel', 'dim', 'threat', 'mustjump', 'arrived', 'mov', 'rmable'); el.style.opacity = ''; }
  syncInc(pos);
}
function syncInc(pos) { for (const [i, el] of pcEls) el.classList.toggle('inc', pos.blocked(i)); }
const HOP = 260, LIFT = 380;
function moveDur(m, pos) {
  if (!animOn() || isPass(m)) return 60;
  if (pos.placing) return 300;
  return (mRm(m) >= 0 ? LIFT * 0.6 : 0) + (hopsOf(pos, m) < 1 ? 0 : hopsOf(pos, m) * HOP + 120);   // (a ring of jumps can end where it began: 2026-11-18 fix)
}
// a captured stone (or the stone lifted off in the opening) pops up and fades out
function liftOff(el, delay) {
  if (!el) return;
  if (!el.animate) { el.remove(); return; }
  const a = el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-14%) scale(1.12)', opacity: 1, offset: .35 }, { transform: 'translateY(-30%) scale(.7)', opacity: 0 }], { duration: 360, delay, easing: 'ease-in', fill: 'forwards' });
  a.onfinish = () => el.remove();
}
// animate move m from position `before` (the pieces map shows `before`): a removal, or hop by hop along the jump line
function animateMove(m, before) {
  if (isPass(m)) return true;
  const f = mFrom(m), tt = mTo(m), rm = mRm(m);
  if (before.placing) {   // a counter is set down on the empty square
    const el = newPiece(before.turn === P1 ? 1 : 3); placeAt(el, tt); piecesEl.appendChild(el); pcEls.set(tt, el);
    if (el.animate) el.animate([{ transform: 'translateY(-22%) scale(1.25)', opacity: 0 }, { transform: 'translateY(-10%) scale(1.12)', opacity: 1, offset: .5 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-in' });
    sPlace(false, 200); return true;
  }
  const d0 = rm >= 0 ? LIFT * 0.6 : 0;
  if (rm >= 0) { const c = pcEls.get(rm); if (c) { pcEls.delete(rm); c.style.zIndex = 5; liftOff(c, 0); sTake(60); } }
  if (E.path(m).length < 2) return true;   // (not f === tt: a ring of jumps can end on the point it began — the hops must still play)
  const el = pcEls.get(f);
  if (!el) return false;
  const fx = E.effect(before, m), path = fx.path, caps = fx.takes;
  const r0 = boardEl.getBoundingClientRect(), u = r0.width / NS_();
  const pt = i => { const [r, c] = dRC(i); return [(c + 0.5) * u, (r + 0.5) * u]; };
  pcEls.delete(f); placeAt(el, tt); pcEls.set(tt, el);
  el.classList.remove('sel'); el.style.zIndex = 5;
  const [ex, ey] = pt(tt);
  caps.forEach((q, k) => { const c = pcEls.get(q); if (c) { pcEls.delete(q); liftOff(c, k * HOP + HOP * 0.45); sTake(k * HOP + HOP * 0.45 + 40); } });
  const dur0 = d0 + (path.length - 1) * HOP;
  if (fx.blocks.length || fx.frees.length) setTimeout(() => { for (const q of fx.blocks) { const c = pcEls.get(q); if (c) c.classList.add('inc'); } for (const q of fx.frees) { const c = pcEls.get(q); if (c) c.classList.remove('inc'); } if (fx.blocks.length) sBlock(); else sFree(); }, dur0 + 40);
  {
    const frames = [];
    for (let k = 0; k < path.length; k++) {
      const [x, y] = pt(path[k]);
      if (k > 0) { const [px, py] = pt(path[k - 1]); frames.push({ transform: `translate(${(x + px) / 2 - ex}px,${(y + py) / 2 - ey}px) scale(1.2)`, offset: (k - 0.5) / (path.length - 1) }); }
      frames.push({ transform: k === path.length - 1 ? 'none' : `translate(${x - ex}px,${y - ey}px)`, offset: k / (path.length - 1) });
    }
    const dur = (path.length - 1) * HOP;
    if (el.animate) el.animate(frames, { duration: dur, delay: d0, easing: 'linear', fill: 'backwards' });
    for (let k = 1; k < path.length; k++) sHop(d0 + (k - 1) * HOP + 40);
    sPlace(false, d0 + dur - 30);
  }
  setTimeout(() => { el.style.zIndex = ''; }, moveDur(m, before));
  return true;
}
// above / below the board: each side's stones taken off and how many jumps it has now (the whole game in one number:
// whoever runs out of jumps first loses)
function renderReserves(pos) {
  const st = statusAt(cur);
  for (const p of [P1, P2]) {
    const bottom = flip ? P1 : P2, el = $(p === bottom ? '#res1' : '#res2');   // (the geese start on the near side)
    const tm = !st.over && pos.turn === p, left = pos.geese - E.FOX_WINS_AT;
    let s = p === P1 ? `<span class="rsv-l"><i class="pdisc p1"></i>${t('rsv.took', { n: `<b>${pos.cap}</b>` })}</span>` : `<span class="rsv-l"><i class="pdisc p2"></i>${t('rsv.left', { n: `<b>${pos.geese}</b>` })}</span><span class="rsv-w${left <= 2 ? ' hot' : ''}">${t('rsv.need', { n: `<b>${Math.max(0, left)}</b>` })}</span>`;
    // the quiet-move clock on the fox's plate (2026-11-18 user: 2D にも残り手数を見やすく。3D の HUD と同じ値): moves each left
    // without a capture before the fox wins; red in the last 10. Not in lessons / puzzles (they start from set positions).
    let q = '';
    if (p === P1 && !st.over && !startSpec) {
      const n = Math.max(0, Math.ceil((E.QUIET_MAX - pos.quiet) / 2));
      q = `<span class="rsv-plate rsv-q${n <= 10 ? ' lo' : ''}" title="${escHb(t('rsv.quietT'))}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 1.5h9M3.5 14.5h9M4.5 1.5c0 4 3.5 4.5 3.5 6.5S4.5 10.5 4.5 14.5M11.5 1.5c0 4-3.5 4.5-3.5 6.5s3.5 2.5 3.5 6.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M6 13.2c.6-1.6 1.4-2.2 2-2.2s1.4.6 2 2.2z" fill="currentColor"/></svg>${t('rsv.quiet', { n: `<b>${n}</b>` })}</span>`;
    }
    el.innerHTML = `<span class="rsv-plate">${s}</span>${q}`;
    el.title = p === P1 ? t('rsv.titleF', { a: pos.cap }) : t('rsv.titleG', { a: pos.geese, b: Math.max(0, left) });
    el.classList.toggle('turn', tm);
  }
}
function renderBoard(anim) {
  if (ken && !kenSw) { if (kenOk()) return kenSwap(() => renderBoard(anim)); ken = null; }
  const want = flipFor(); if (want !== flip) { flip = want; drawLines(); pcEls.forEach(el => el.remove()); pcEls.clear(); }
  const { pos } = posAt(cur), key = keyOf(cur);
  const prev = shownKey; shownKey = key;
  const m = cur > 0 ? moves[cur - 1] : -1;
  let done = false;
  if (anim && animOn() && m >= 0 && prev === keyOf(cur - 1)) {
    const before = posAt(cur - 1).pos;
    done = animateMove(m, before);
    if (done) for (let i = 0; i < NN_(); i++) if (!!pos.at(i) !== pcEls.has(i)) { done = false; break; }
  } else if (anim && m >= 0 && prev === keyOf(cur - 1)) {
    sPlace();
  }
  if (!done) syncPieces(pos); else if (!(anim && animOn())) syncInc(pos);
  boardEl.classList.toggle('hide-last', !settings.last);
  boardEl.classList.toggle('no-num', !settings.num);
  renderReserves(pos);
  renderFx();
  boardEl.classList.toggle('can', canHumanPlay());
}

// ---------------------------------------------------------------- fx: last move, selection, hints, marks
let hintList = null;
let lessonMarks = [];          // {at, cls} rings / {arrow: [squares], cls}
let labelList = null;          // explicit labels: [{at, big, small, cls}]
const NS = 'http://www.w3.org/2000/svg';
function fxDiv(cls, i) { const d = document.createElement('div'); d.className = cls; placeAt(d, i); fxEl.appendChild(d); return d; }
function fxSvg() { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'fxsvg'); s.setAttribute('viewBox', `0 0 ${NS_()} ${NS_()}`); fxEl.appendChild(s); return s; }
const cXY = i => { const [r, c] = dRC(i); return [c + 0.5, r + 0.5]; };
// an arrow along a path of squares (a move or a multiple jump)
function svgArrow(svg, path, cls) {
  if (!path || path.length < 2) return;
  const pts = path.map(cXY);
  const [x1, y1] = pts[0], [x2, y2] = pts[1], d0 = Math.hypot(x2 - x1, y2 - y1) || 1;
  pts[0] = [x1 + (x2 - x1) / d0 * 0.28, y1 + (y2 - y1) / d0 * 0.28];
  const n = pts.length, [ax, ay] = pts[n - 2], [bx, by] = pts[n - 1], dl = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / dl, uy = (by - ay) / dl;
  const ex = bx - ux * 0.3, ey = by - uy * 0.3; pts[n - 1] = [ex, ey];
  const h = 0.18;
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', 'M' + pts.map(q => q[0].toFixed(3) + ',' + q[1].toFixed(3)).join('L') + `M${ex - ux * h - uy * h * 0.8},${ey - uy * h + ux * h * 0.8}L${ex},${ey}L${ex - ux * h + uy * h * 0.8},${ey - uy * h - ux * h * 0.8}`);
  p.setAttribute('class', 'arrow ' + (cls || '')); p.setAttribute('stroke-width', 0.07); p.setAttribute('stroke-linejoin', 'round'); svg.appendChild(p);
}
function renderFx() {
  if (ken && !kenSw) { if (kenOk()) return kenSwap(renderFx); ken = null; }
  fxEl.innerHTML = '';
  const { pos } = posAt(cur), st = statusAt(cur), m = cur > 0 ? moves[cur - 1] : -1;
  const svg = fxSvg(); $('#millfx').innerHTML = '';
  for (const [, el] of pcEls) el.classList.remove('dim', 'sel', 'threat', 'mustjump', 'rmable', 'mov');
  // last move: the square a stone was lifted from, or the jump: where it started, where it landed, the stones it took
  if (m >= 0 && !isPass(m) && !sel) {
    const before = posAt(cur - 1).pos, fx = E.effect(before, m), path = fx.path || [fx.to];
    if (path.length > 1) fxDiv('sqfx lastf', path[0]);
    if (path.length > 1 || fx.place) fxDiv('sqfx last', mTo(m));
    if (settings.last) { for (let k = 1; k < path.length - 1; k++) fxDiv('sqfx trail', path[k]); for (const q of E.captured(before, m)) fxDiv('mark took', q); }
  }
  if (st.over && st.winner) for (const [i, el] of pcEls) if ((pos.at(i) <= 2 ? P1 : P2) !== st.winner) el.classList.add('dim');
  // the opening: the stones the side to move may lift off pulse; later (option) the stones that can jump glow softly
  const canPlay = canHumanPlay();
  const rmv = !st.over && (canPlay || lesson) ? pos.removable() : [];
  if (rmv.length > 1 && pendRm < 0) { for (const x of rmv) { const el = pcEls.get(x); if (el) el.classList.add('rmable'); } }
  else if (rmv.length && (rmv.length === 1 || pendRm >= 0)) fxDiv('mark took will', rmv.length === 1 ? rmv[0] : pendRm);
  if (rmv.length > 1 && pendRm < 0) {}
  else if (settings.threat && !pos.placing && canPlay && !st.over && !sel && !puzzle && !(lesson && !lesson.study)) { const fr = new Set(pos.moves().filter(x => mFrom(x) !== mTo(x)).map(mFrom)); for (const f of fr) { const el = pcEls.get(f); if (el) el.classList.add('mov'); } }
  if (sel) {
    const el = pcEls.get(sel.from); if (el) el.classList.add('sel');
    const L = sel.trail.length, nxt = new Map();
    for (const c of sel.cands) { const p = E.path(c); if (p.length > L && !nxt.has(p[L])) nxt.set(p[L], E.jumped(E.pack(p.slice(0, L + 1))).length > E.jumped(E.pack(sel.trail.length > 1 ? sel.trail : [p[0], p[0]])).length); }
    for (const [tq, hit] of nxt) fxDiv('dest jmp' + (hit ? ' hit' : ''), tq);
    if (L > 1) { svgArrow(svg, sel.trail, 'pl'); for (const q of E.jumped(E.pack(sel.trail))) fxDiv('mark took will', q); fxDiv('mark stop', sel.trail[L - 1]); }
  }
  for (const k of lessonMarks) { if (k.arrow) svgArrow(svg, k.arrow, k.cls); else fxDiv('mark ' + k.cls, k.at); }
  if (labelList) drawLabels(labelList);
  else if (!(rvbHov && BOX && BOX.shown) && !drawReviewFx(svg) && hintList && !st.over) drawHints(hintList, svg);
  rvbFx(svg, pos);
  if (window.FoxCoach && !labelList && !lessonMarks.length) FoxCoach.fx(svg, pos);
  renderPrompt();
}
// the opening (the first two moves lift a stone off) and a side with a single jump left get a line under the board
function renderPrompt() {
  const el = $('#prompt'); let s = '';
  if (canHumanPlay() && !puzzle && !(lesson && !lesson.study)) {
    const { pos } = posAt(cur);
    const rmv = pos.removable();
    if (sel && sel.trail.length > 1) s = t('jump.more');
    else if (!startSpec && pos.quiet >= E.QUIET_MAX - 30) s = t('pr.quiet', { n: Math.ceil((E.QUIET_MAX - pos.quiet) / 2) });
  }
  el.textContent = s; el.classList.toggle('show', !!s);
  fitPrompt();
}
// the prompt is one line beside the reserve plate: when the board is small (a phone held sideways) or the language is long, the
// text steps down until it fits (never cut with an ellipsis)
function fitPrompt() {
  const el = $('#prompt'); if (!el) return;
  el.style.fontSize = ''; el.style.letterSpacing = '';
  if (!el.textContent || el.scrollWidth <= el.clientWidth + .5) return;
  el.style.letterSpacing = '0';
  for (let i = 0; i < 4 && el.scrollWidth > el.clientWidth + .5; i++) { const fs = parseFloat(getComputedStyle(el).fontSize), k = el.clientWidth / el.scrollWidth; if (fs <= 8) break; el.style.fontSize = Math.max(8, fs * k * .98).toFixed(2) + 'px'; }
}
window.addEventListener('resize', () => requestAnimationFrame(fitPrompt));
// value label for an engine value (mover's view)
function valLabel(v) {
  if (v > WINT) return { cls: 'win', big: t('h.win'), small: v < WINT + 1000 ? t('h.in', { n: (WIN - v + 1) >> 1 }) : '' };
  if (v < -WINT) return { cls: 'loss', big: t('h.loss'), small: -v < WINT + 1000 ? t('h.in', { n: (WIN + v) >> 1 }) : '' };
  if (v > WINT - 1000) return { cls: 'win', big: t('h.win'), small: '' };   // endgame database win (distance unknown)
  if (v < -(WINT - 1000)) return { cls: 'loss', big: t('h.loss'), small: '' };
  const x = v / 100; return { cls: 'heur' + (x < -0.05 ? ' neg' : ''), big: (x > 0.05 ? '+' : '') + (Math.abs(x) < 0.05 ? '0' : x.toFixed(1)), small: '' };
}
// labels on the landing squares (the best value per square); while selecting, only the selected piece's moves
function hintGroups(list) {
  let L = list;
  if (sel) L = list.filter(e => mFrom(e.m) === sel.from);
  const g = new Map();
  for (const e of L) { const k = mTo(e.m); const o = g.get(k); if (!o || e.v > o.v) g.set(k, e); }
  return g;
}
function drawHints(list, svg) {
  const g = hintGroups(list); if (!g.size) return;
  let best = -Infinity; for (const e of g.values()) best = Math.max(best, e.v);
  for (const [at, e] of g) {
    const L = valLabel(e.v), d = fxDiv('hintlbl ' + L.cls + (e.v === best ? ' best' : '') + (pcEls.has(at) ? ' on-pc' : ''), at);
    d.innerHTML = `<b>${L.big}</b>${L.small ? `<small>${L.small}</small>` : ''}`;
  }
  if (!sel) { let bm = null; for (const e of list) if (!bm || e.v > bm.v) bm = e; if (bm) { const pth = E.path(posAt(cur).pos, bm.m); if (pth.length > 1) svgArrow(svg, pth, 'ok'); } }
}
function drawLabels(list) { for (const L of list) { const d = fxDiv('hintlbl ' + L.cls + (pcEls.has(L.at) ? ' on-pc' : ''), L.at); d.innerHTML = `<b>${L.big}</b>${L.small ? `<small>${L.small}</small>` : ''}`; } }

// evaluation (Black's view): {s in [-1,1], kind, side, n}
function sOfV(v) { return v > WINT ? 0.9 + 0.1 * Math.min(1, 6 / (WIN - v + 1)) : v < -WINT ? -(0.9 + 0.1 * Math.min(1, 6 / (WIN + v + 1))) : v > WINT - 1000 ? 0.88 : v < -(WINT - 1000) ? -0.88 : Math.tanh(v / 260) * 0.82; }
function evalFromList(list, mover) {
  if (!list || !list.length) return null;
  let best = -Infinity; for (const e of list) best = Math.max(best, e.v);
  const sign = mover === P1 ? 1 : -1;
  if (best > WINT) return { s: sOfV(best) * sign, kind: 'win', side: mover, n: (WIN - best + 1) >> 1 };
  if (best < -WINT) return { s: sOfV(best) * sign, kind: 'win', side: 3 - mover, n: (WIN + best) >> 1 };
  if (best > WINT - 1000) return { s: sOfV(best) * sign, kind: 'win', side: mover, n: 0 };
  if (best < -(WINT - 1000)) return { s: sOfV(best) * sign, kind: 'win', side: 3 - mover, n: 0 };
  return { s: sOfV(best) * sign, kind: 'heur' };
}
function evalText(ev) {
  if (!ev) return '—';
  if (ev.kind === 'final') return ev.side ? t('ev.won', { c: pname(ev.side) }) : t('res.draw');
  if (ev.kind === 'win') return ev.n ? t('ev.winIn', { c: pname(ev.side), n: ev.n }) : t('ev.winning', { c: pname(ev.side) });
  const a = Math.abs(ev.s), c = pname(ev.s > 0 ? P1 : P2);
  return a < 0.08 ? t('ev.even') : t(a < 0.25 ? 'ev.slight' : a < 0.5 ? 'ev.adv' : 'ev.sup', { c });
}

// ====================================================================== players / panel
function isAIColor(p) { return settings.mode === 'watch' || (settings.mode === 'ai' && p !== humanColor); }
function levelFor(p) { if (rgame && settings.mode === 'ai') return rgame.lv; return settings.mode === 'watch' ? (p === P1 ? settings.level : settings.level2) : settings.level; }
function gameOver(i) { return statusAt(i).over; }
function canHumanPlay() {
  if (ken && kenOk()) return kenSwap(() => !gameOver(cur) && !animating);
  if (gameOver(cur)) return false;
  if (animating) return false;
  if (puzzle) return puzzle.state === 'play' && !puzzle.busy && toMoveAt(cur) === puzzle.me;
  if (lesson && window.SeqPrac && SeqPrac.active()) return SeqPrac.state().waiting;   // the 3-move opening practice
  if (lesson) return !lesson.answered && !lesson.study;
  if (reviewing) return false;
  if (settings.mode === 'online') return !!(window.olCanMove && olCanMove());
  return !isAIColor(toMoveAt(cur)) && !thinking;
}
function playerName(p) {
  if (puzzle) return p === puzzle.me ? t('you') : t('defender');
  if (lesson) return '';
  if (settings.mode === 'online' && window.olPlayerName) return olPlayerName(p);
  if (settings.mode === 'pvp') return mt ? t('mt.p' + mtParty(p)) : '';
  if (settings.mode === 'watch') return `${AIW()} ${LV(levelFor(p))}${proTag(levelFor(p), p)}`;
  if (rgame) return p === humanColor ? t('you') + ' · R' + rgame.my : `${AIW()} ${rtLvName(rgame.lv)} · R${rgame.or}`;
  return p === humanColor ? t('you') : `${AIW()} ${LV(settings.level)}${proTag(settings.level)}`;
}
let thinking = 0, animating = false;
function renderInfo() {
  const { pos } = posAt(cur), st = statusAt(cur), tm = pos.turn;
  for (const p of [P1, P2]) {
    $('#count' + p).textContent = p === P1 ? pos.cap : pos.geese;
    $('#hand' + p).textContent = t(p === P1 ? 'pcs.fox' : 'pcs.geese');
    const n = playerName(p); $('#name' + p).textContent = n || pname(p); $('#name' + p).title = n ? n + ' · ' + pname(p) : pname(p);   // (2026-11-18 user: the icon already shows the side — just あなた / AI Lv.N, no wrapping)
    const el = $('#pl' + p);
    el.classList.toggle('active', !st.over && tm === p);
    el.classList.toggle('won', st.winner === p);
    el.classList.toggle('thinking', thinking === p);
    $('#status' + p).textContent = st.winner === p ? t('st.win') : thinking === p ? t('thinking') : '';
  }
  $('#evalCard').classList.toggle('hidden', (!settings.eval && !rtLive()) || !!(window.olLive && olLive()));
  document.body.classList.toggle('rated-live', rtLive());
  for (const p of [P1, P2]) { const c = $('#clk' + p); if (rgame && settings.mode === 'ai' && !lesson && !puzzle) { const ms = rtClockLeft(p - 1); c.textContent = fmtClock(ms); c.classList.toggle('low', ms < 30000 && rtLive()); } else if (settings.mode !== 'online') c.textContent = ''; }
  let ev = st.over ? { s: st.winner === P1 ? 1 : st.winner === P2 ? -1 : 0, kind: 'final', side: st.winner } : evals[cur];
  if (!ev && cur > 0 && evals[cur - 1]) ev = evals[cur - 1];
  $('#evalText').textContent = evalText(ev);
  $('#evalFill').style.width = (50 + 50 * (ev ? ev.s : 0)) + '%';
  renderGraph(); renderKifu();
  $('#btnUndo').disabled = settings.mode === 'watch' || !canUndo();
  wpRender();
  $('#btnResign').disabled = !canResign();
  $('#btnHint').disabled = rtLive() || settings.mode === 'online';
  $('#btnHint').classList.toggle('on', settings.hint);
  $('#btnSound').classList.toggle('on', settings.sound);
  $('#reviewBar').classList.toggle('show', reviewing && !lesson && !puzzle);
  renderReview();
  { const il = $('#infoLine'); il.dataset.base = `${t('info.moves', { n: moves.length })}  ·  ${settings.mode === 'ai' ? AIW() + ' ' + LV(levelFor(0)) + (rgame ? ' · ' + t('ng.rated') : '') : settings.mode === 'watch' ? `${LV(settings.level)} vs ${LV(settings.level2)}` : t('ng.pvp')}${mt && !lesson && !puzzle ? '  ·  ' + mtChip() : ''}  ·  ← → ${t('info.browse')}`; il.textContent = il.dataset.base + npsText(); }
  renderBrand();
  if (window.olAfterInfo) olAfterInfo();
  hbInfo(pos, st);
  if (window.FoxCoach) FoxCoach.render();
}
// PC header bar: whose turn, pieces of each side, evaluation (when shown), move number
const escHb = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function hbInfo(pos, st) {
  if (!HB || !HB.on) return;
  const tm = pos.turn;
  let h = `<span class="hb-chip"><i class="pdisc p${st.over ? (st.winner || tm) : tm}"></i><b>${escHb(st.over ? (st.winner ? t('hb.won', { c: pname(st.winner) }) : t('res.draw')) : pos.placing ? t('hb.place', { c: pname(tm) }) : t('hb.turn', { c: pname(tm) }))}</b></span>`;
  for (const p of [P1, P2]) h += `<span class="hb-chip cnt"><i class="pdisc p${p}"></i><b>${p === P1 ? pos.cap : pos.geese}</b><small>${escHb(t(p === P1 ? 'pcs.fox' : 'pcs.geese'))}</small></span>`;
  h += `<span class="hb-chip opt">${escHb(t('rule.' + gv))}</span>`;
  if (mt && !lesson && !puzzle) h += `<span class="hb-chip">${escHb(mtChip())}</span>`;
  if (gq !== E.DEFAULT_QUIET) h += `<span class="hb-chip opt">${escHb(t('ng.quietN', { n: gq }))}</span>`;
  const evOn = settings.eval && !lesson && !puzzle && !rtLive() && !(window.olLive && olLive());
  if (evOn && $('#evalText').textContent && $('#evalText').textContent !== '—') h += `<span class="hb-chip opt">${escHb(t('eval'))} <b>${escHb($('#evalText').textContent)}</b></span>`;
  if (puzzle) h += `<span class="hb-chip">${escHb(PZBook.t('movesLeft', { n: Math.max(0, puzzle.n - puzzle.used) }))}</span>`;
  else h += `<span class="hb-chip opt">${escHb(t('info.moves', { n: cur }))}</span>`;
  HB.setInfo(h);
}
function evalAt(i) {
  const st = statusAt(i);
  if (st.over) return st.winner === P1 ? 1 : st.winner === P2 ? -1 : 0;
  return evals[i] ? evals[i].s : null;
}
function renderGraph() {
  const svg = $('#graph'), W = 300, H = 74, n = Math.max(moves.length + 1, 30);
  const pts = []; let last = 0;
  for (let i = 0; i <= moves.length; i++) { let v = evalAt(i); if (v == null) v = last; last = v; pts.push([i / (n - 1) * W, H / 2 - v * (H / 2 - 4)]); }
  let path = '', area = '';
  if (pts.length) { path = 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L'); area = path + `L${pts[pts.length - 1][0].toFixed(1)},${H / 2}L0,${H / 2}Z`; }
  const cx = cur / (n - 1) * W;
  svg.innerHTML = `<defs><clipPath id="ctop"><rect x="0" y="0" width="${W}" height="${H / 2}"/></clipPath><clipPath id="cbot"><rect x="0" y="${H / 2}" width="${W}" height="${H / 2}"/></clipPath></defs>
    <path d="${area}" fill="rgba(120,100,92,.55)" clip-path="url(#ctop)"/>
    <path d="${area}" fill="rgba(236,226,200,.42)" clip-path="url(#cbot)"/>
    <line class="zero" vector-effect="non-scaling-stroke" x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}"/>
    <path d="${path}" fill="none" stroke="rgba(240,230,200,.85)" stroke-width="1.4" vector-effect="non-scaling-stroke"/>
    <line class="cur" x1="${cx}" x2="${cx}" y1="0" y2="${H}" vector-effect="non-scaling-stroke"/>`;
}
function renderKifu() {
  const k = $('#kifu');
  if (!moves.length) { k.innerHTML = `<div class="empty">${t('kifu.empty')}</div>`; return; }
  const s0 = posAt(0).pos.turn;
  let html = '';
  for (let i = 1; i <= moves.length; i++) {
    const p = (i - 1) % 2 === 0 ? s0 : 3 - s0;
    const j = rvOpen && rv && !rv.running ? rvJudge(i - 1) : null, qc = j && j.q ? (j.q === 'bad' ? ' q-bad' : ' q-dub') : '';
    html += `<button data-i="${i}" class="${i === cur ? 'cur' : ''}${qc}" title="${i}${j && j.q ? ' ' + t('q.' + j.q) : ''}"><em>${i}</em><i class="p${p}"></i>${mvAt(i - 1, true)}</button>`;
  }
  k.innerHTML = html;
  const c = k.querySelector('.cur'); if (c) { const top = c.offsetTop - k.offsetTop; if (top < k.scrollTop || top > k.scrollTop + k.clientHeight - 24) k.scrollTop = top - k.clientHeight / 2; }
}
$('#kifu').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) viewAt(+b.dataset.i); });
(() => {
  const g = $('#graph'); let dragging = false;
  const idxAt = x => { const r = g.getBoundingClientRect(), n = Math.max(moves.length + 1, 30); return Math.max(0, Math.min(moves.length, Math.round((x - r.left) / r.width * (n - 1)))); };
  const go = x => { const i = idxAt(x); if (i !== cur) viewAt(i); };
  g.addEventListener('pointerdown', e => { if (lesson || puzzle) return; dragging = true; try { g.setPointerCapture(e.pointerId); } catch (_) {} go(e.clientX); e.preventDefault(); });
  g.addEventListener('pointermove', e => { if (dragging) go(e.clientX); });
  const end = e => { dragging = false; try { g.releasePointerCapture(e.pointerId); } catch (_) {} };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
})();
let toastTimer = 0;
function toast(msg, ms = 1500, big) { const el = $('#toast'); el.textContent = msg; el.classList.toggle('big', !!big); el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms); }
function update(anim) { if (!anim) sel = null; pendRm = -1; renderBoard(anim); renderInfo(); stSync(); document.body.classList.toggle("ai-live", aiGameLive()); }

// ====================================================================== input (the opening: tap the stone to lift off; then a stone, then where it lands)
function squareAt(clientX, clientY) {
  const N = NS_(), r = boardEl.getBoundingClientRect(), u = r.width / N;
  let c = Math.floor((clientX - r.left) / u), rr = Math.floor((clientY - r.top) / u);
  if (c < 0 || c >= N || rr < 0 || rr >= N) return -1;
  if (flip) { c = N - 1 - c; rr = N - 1 - rr; }
  return E.sqAt(rr, c);
}
let hoverEl = null, hoverTo = -1;
function setHover(i) {
  if (ken && !kenSw && kenOk()) return kenSwap(() => setHover(i));
  if (hoverEl) { hoverEl.remove(); hoverEl = null; }
  const prev = hoverTo; hoverTo = -1;
  if (i < 0 || !canHumanPlay() || !sel) { if (prev >= 0) renderFx(); return; }
  if (!sel.cands.some(c => mTo(c) === i)) { if (prev >= 0) renderFx(); return; }
  const { pos } = posAt(cur);
  hoverTo = i;
  hoverEl = document.createElement('div'); hoverEl.className = 'hov pc p' + pos.turn; placeAt(hoverEl, i); piecesEl.appendChild(hoverEl);
  if (prev !== i) renderFx();
}
boardEl.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') setHover(squareAt(e.clientX, e.clientY)); });
boardEl.addEventListener('pointerleave', () => setHover(-1));
boardEl.addEventListener('click', e => { const i = squareAt(e.clientX, e.clientY); setHover(-1); onSquare(i); });
function cancelSel() { if (!sel) return; sel = null; renderFx(); }
// the legal moves that go with the removal chosen so far (one blocked counter: that one)
function legalNow(pos) { const L = pos.moves(), rmv = pos.removable(); if (rmv.length <= 1) return L; return pendRm >= 0 ? L.filter(x => mRm(x) === pendRm) : []; }
// opening: tap one of the stones you may lift off. Then: tap one of your stones, then any landing square of its jump line
// (stopping after the first jump, or going on in the same direction)
function onSquare(i) {
  ctx();
  if (ken && !kenSw && kenOk()) { kenSwap(() => onSquare(i)); kenFlush(); return; }
  if (!canHumanPlay()) { if (reviewing && !lesson && !puzzle) rsOpen(); return; }
  const { pos } = posAt(cur), me = pos.turn, rmv = pos.removable();
  if (i < 0) { cancelSel(); return; }
  if (pos.placing) {
    const m = pos.moves().find(x => mTo(x) === i);
    if (m !== undefined) { commit(m); return; }
    toast(t('place.ng'), 1800); return;
  }
  if (rmv.length > 1 && (pendRm < 0 || (rmv.includes(i) && !sel))) {   // several blocked counters: first choose the one to take off
    if (!rmv.includes(i)) { toast(t('rm.ng'), 2200); return; }
    pendRm = pendRm === i ? -1 : i; sel = null; playTick(); renderFx(); return;
  }
  const legal = pos.moves();
  if (sel && sel.trail.length > 1) {   // the fox is in the middle of its jumps
    const end = sel.trail[sel.trail.length - 1];
    if (i === end) { commit(E.pack(sel.trail)); return; }   // tap it where it stands: stop here
  }
  if (sel) {
    const pre = sel.trail.concat([i]), C = sel.cands.filter(m => pathStarts(m, pre));
    if (C.length) {
      if (C.length === 1 && E.path(C[0]).length === pre.length) { commit(C[0]); return; }
      sel = { from: sel.from, trail: pre, cands: C }; playTick(); renderFx(); return;   // more jumps are possible from here
    }
    if (sel.trail.length > 1) { toast(t('jump.more'), 2200); return; }
  }
  const mine = pos.owner(i) === me;
  if (mine) {
    if (sel && sel.from === i) { cancelSel(); return; }
    const c = legal.filter(m => mFrom(m) === i);
    if (!c.length) { toast(t(pos.blocked(i) ? 'cant.inc' : 'cant.stuck')); return; }
    // a stone with a single jump: tap and go (the second tap is not needed)
    sel = { from: i, trail: [i], cands: c }; playTick(); renderFx(); return;
  }
  if (!sel) { if (pos.at(i)) toast(t('pick.own')); return; }
  if (pos.at(i)) { cancelSel(); return; }
  toast(t('cant.move'));
}
function commit(m) {
  sel = null; pendRm = -1; setHover(-1);
  if (ken && kenSw) { ken.before = posAt(cur).pos; ken.line.push(m); ken.dirty = true; return; }
  if (lesson) return lessonAnswer(m);
  if (puzzle) return puzzleMove(m);
  if (settings.mode === 'online' && window.olHumanMove) return olHumanMove(m);
  playMove(m);
}

// ====================================================================== flow
function newGame(rated, next) {   // next: the second game of a 交代2局戦 ({ hc }: the human's side in it)
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); thinking = 0; animating = false; wpPaused = false;
  if (!next) mt = mtWanted() ? { g: 1 } : null;
  rgame = null; rtHold = false; settings.rsNoRec = false;
  if (rated) rgame = Object.assign(rated, { ct: [RT_CLOCK.base, RT_CLOCK.base], t: Date.now() });
  startSpec = null; setFirst(rated ? P1 : settings.first); setQuietG(rated ? E.DEFAULT_QUIET : settings.quiet);   // (rated games: the fox always moves first, the sides are drawn; the default quiet-move limit)
  if (settings.mode === 'ai') humanColor = rated ? (Math.random() < 0.5 ? P1 : P2) : settings.color === 0 ? (Math.random() < 0.5 ? P1 : P2) : settings.color;
  if (next) humanColor = next.hc;
  moves = []; cur = 0; reviewing = false; evals = []; hintList = null; gameOverShown = false; sel = null; manualEnd = null; aiVals = []; drawAsked = -99;
  hideOverlay('#resultOverlay');
  request('ai', { type: 'newgame' });
  update(false); save();
  afterPosition();
}
function playMove(m) {
  if (rtHold) { rtHold = false; if (rgame) rgame.t = Date.now(); }   // first move after a reload: no time was charged while held
  if (rtLive()) { const side = toMoveAt(moves.length) - 1, now = Date.now(); rgame.ct[side] = Math.max(0, rgame.ct[side] - (now - rgame.t)) + RT_CLOCK.inc; rgame.t = now; }
  const before = posAt(cur).pos;
  moves = moves.slice(0, cur); moves.push(m); cur = moves.length; reviewing = false;
  evals.length = moves.length;
  hintList = null;
  const d = moveDur(m, before);
  animating = animOn(); setTimeout(() => { animating = false; renderInfo(); renderFx(); boardEl.classList.toggle('can', canHumanPlay()); }, d);
  update(true); save();
  const st = statusAt(cur);
  if (st.over) { const ref = moves; setTimeout(() => { if (moves === ref) onGameEnd(st); }, d + 450); }   // only if this game is still on the board
  afterPosition(animating ? d : 0);
}
// (2026-11-21) after an animated move the searches (the AI's reply, the coach's analysis — many threads) start once the piece
// has landed: started at once, they took every core and the move was choppy (the 3D full version above all)
function afterPosition(delay) {
  const tok = ++busyToken;
  const go = () => { if (tok !== busyToken) return; analyzeCurrent(tok); maybeAI(tok); };
  if (delay > 0) setTimeout(go, delay); else go();
}
async function maybeAI(tok) {
  if (lesson || puzzle || reviewing || wpPaused || gameOver(cur)) return;
  const p = toMoveAt(cur);
  if (!isAIColor(p)) return;
  thinking = p; renderInfo(); boardEl.classList.remove('can');
  const t0 = Date.now(), shown = moves.slice(0, cur);
  const res = await request('ai', { type: 'think', moves: shown, level: levelFor(p), cfg: proCfg(levelFor(p), p) || rtCap(levelFor(p)) });
  if (!res || tok !== busyToken) { if (tok === busyToken) { thinking = 0; renderInfo(); } return; }
  const prevDur = cur > 0 ? moveDur(moves[cur - 1], posAt(cur - 1).pos) : 0;
  const wait = (settings.mode === 'watch' ? Math.max(700, prevDur + 120) : animating ? prevDur : 0) - (Date.now() - t0);   // AIの着手は即時：前の手のアニメが終わるのを待つだけ（観戦だけ間を取る）
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  if (tok !== busyToken) return;
  thinking = 0;
  if (res.move === undefined || res.move < 0) { renderInfo(); return; }
  if (typeof res.v === 'number') {
    aiVals[cur] = res.v;
    // AI同士: the analysis worker is starved while both AIs think in turn, so the playing AI's own value is the 形勢 of the
    // position when the analysis has not given one (2026-11-14, as amazons)
    if (settings.mode === 'watch' && !evals[cur]) { const ev = evalFromList([{ v: res.v }], p); if (ev) { evals[cur] = ev; renderInfo(); } }
  }
  if (settings.mode === 'ai' && aiResigns(p)) return;
  playMove(res.move);
  if (settings.mode === 'ai') aiMaybeOfferDraw(p);
}
// ---------------------------------------------------------------- resignation and draw offers in games vs the AI
const WINT_JS = 29000;
let drawAsked = -99;   // ply of the last draw offer (either side), so offers are not repeated every move

function aiGameLive() { return settings.mode === 'ai' && !lesson && !puzzle && !gameOver(moves.length) && cur === moves.length; }
function endManually(st) {
  busyToken++; cancelWorker('ai'); thinking = 0;
  st.n = moves.length;
  if (rgame) rgame.over = st; else manualEnd = st;
  save(); update(false); onGameEnd(st);
}
// the AI resigns when it is lost for sure (database / forced) or far behind with little left; not the weakest levels
function aiResigns(p) {
  const lv = levelFor(p), v = aiVals[cur]; if (lv < 6 || typeof v !== 'number') return false;
  const prev = aiVals.slice(0, cur).filter(x => typeof x === 'number').slice(-1)[0];
  const lost = v < -WINT_JS + 1000 && prev !== undefined && prev < -WINT_JS + 1000;   // lost for sure, two moves in a row
  if (!lost) return false;
  endManually({ over: true, winner: p === P1 ? P2 : P1, why: 'resign', aiResigned: true });
  return true;
}
// Kōnane has no draws (every move takes a stone, so the game always ends): the AI never offers one
function aiMaybeOfferDraw() {}
// 投了 (common spec, shared/resign.js): "投了しますか？" → はい ends the game as your loss
// (vs the AI / rated: you lose; 2 players on one device: the side to move resigns; online: the existing resign is sent)
function canResign() {
  if (lesson || puzzle) return false;
  if (settings.mode === 'online') return !!(window.olLive && olLive());
  if (settings.mode === 'watch') return false;
  if (rtLive()) return true;
  return moves.length > 0 && !gameOver(moves.length);
}
function resignGame() {
  if (!canResign()) return;
  if (settings.mode === 'online') { if (window.olResignBtn) olResignBtn(); return; }
  cur = moves.length; reviewing = false; animating = false; sel = null; hintList = null;
  const loser = settings.mode === 'ai' ? humanColor : toMoveAt(moves.length);
  endManually({ over: true, winner: loser === P1 ? P2 : P1, why: 'resign' });
}
function playerResign() { $('#btnResign').click(); }
$('#btnResign').onclick = () => { if (canResign()) Resign.confirm({ lang: LANG }).then(ok => { if (ok) resignGame(); }); };
// the player asks for a draw: there are none in Kōnane
function playerDraw() { if (aiGameLive()) toast(t('dr.none'), 2200); }
window.aiGameLive = aiGameLive; window.playerResign = playerResign; window.playerDraw = playerDraw;
async function analyzeCurrent(tok) {
  const idx = cur, key = keyOf(idx);
  if (gameOver(idx) || lesson || puzzle) { hintList = null; return; }
  if (rtLive() || (window.olLive && olLive())) { hintList = null; return; }
  const coachOn = !!(window.FoxCoach && FoxCoach.active());
  if (!settings.eval && !settings.hint && !coachOn) return;
  const mover = toMoveAt(idx);
  const apply = list => {
    if (keyOf(idx) !== key || !list) return;
    if (window.FoxCoach) FoxCoach.cands(key, list);
    const ev = evalFromList(list, mover);
    if (ev) evals[idx] = ev;
    if (cur === idx) { hintList = settings.hint ? list : null; renderFx(); renderInfo(); }
  };
  if (anaCache.has(key)) { apply(anaCache.get(key)); coachDeep(idx, key, apply); return; }
  cancelWorker('ana');
  const res = await request('ana', { type: 'analyze', moves: moves.slice(0, idx), time: settings.hint ? 1500 : 900 }, m => apply(m.list));
  if (!res || res.error) return;
  anaCache.set(key, res.list);
  apply(res.list);
  save();
  coachDeep(idx, key, apply);
}
// coach: a second, deeper pass. The all-moves analysis above is quick but shallow,
// and its first choice was weaker than the AI's own search at the top levels,
// so the coach then runs the AI's own stronger search and puts that move at the top of the candidates.
const COACH_DEEP = 19;   // engine LEVELS: 四段, about 1 s
async function coachDeep(idx, key, apply) {
  const list = anaCache.get(key);
  if (!list || !list.length || list.deep || !(window.FoxCoach && FoxCoach.active() && (settings.mode === 'pvp' || toMoveAt(idx) === humanColor))) return;
  const r = await request('ana', { type: 'think', moves: moves.slice(0, idx), level: COACH_DEEP });
  if (!r || r.error || r.book || r.move === undefined || r.move === null || r.move < 0 || keyOf(idx) !== key || anaCache.get(key) !== list) return;
  const out = deepTop(list, r.move, e => e.v > WINT); out.deep = true;
  anaCache.set(key, out); apply(out); save();
}
// the deep search's move first, valued as the best; a forced win already in the list stays first
function deepTop(list, m, won) {
  let top = list[0]; for (const e of list) if (e.v > top.v) top = e;
  if (won(top)) return list.slice();
  const i = list.findIndex(e => e.m === m), e = Object.assign({}, i >= 0 ? list[i] : top, { m, v: top.v }, top.kind !== undefined ? { kind: top.kind } : {}, top.n !== undefined ? { n: Math.max(...list.map(x => x.n || 0)) } : {});
  return [e].concat(list.filter((x, k) => k !== i));
}
// the result dialog only when a game ends right now on the board (never for a lesson / puzzle, nor for a finished game that is restored)
function onGameEnd(st) {
  if (lesson || puzzle) return;
  if (moves.length !== cur || gameOverShown) return;
  if (settings.mode === 'online') return;   // online: the result comes from online-ui.js
  gameOverShown = true;
  if (mt && (settings.mode === 'ai' || settings.mode === 'pvp')) { mtEnd(st); return; }
  recordGame(st); $('#btnAgain').textContent = t('res.again');
  const youWin = settings.mode === 'ai' && st.winner === humanColor;
  const aiWin = settings.mode === 'ai' && st.winner && st.winner !== humanColor;
  playChime(!aiWin);
  if (youWin || (settings.mode === 'pvp' && st.winner)) confetti();
  $('#resultDisc').innerHTML = st.winner ? `<div class="pdisc p${st.winner}"></div>` : '';
  $('#resultTitle').textContent = st.draw ? t('res.draw') : youWin ? t('res.youWin') : aiWin ? t('res.aiWin') : t('res.pWin', { c: pname(st.winner) });
  let sub = (st.aiResigned ? t('dr.aiResigned') : t('res.why.' + st.why)) + '<br>' + t('res.sub', { n: moves.length });
  if (rgame) {
    const rx = rtSettle(st);
    if (rx) sub += `<br>${rx.pl ? Placement.resHtml(rx.pl) : `<span class="rt-res">R ${rx.old} → <b>${rx.now}</b> (${rtD(rx.d)})</span>`} · ${rtRank(rx.now)}<br><small style="color:var(--muted)">${t('rt.opp', { lv: rtLvName(rgame.lv), r: rgame.or })}</small>`;
  } else if (settings.mode === 'ai') sub += '<br>' + t('res.vs', { name: LV(settings.level) });
  $('#resultSub').innerHTML = sub;
  { const ref = moves; setTimeout(() => { if (moves === ref && !lesson && !puzzle) showOverlay('#resultOverlay'); }, 700); }
}
// ====================================================================== 交代2局戦 (2026-11-20 user: the game is lopsided — the geese win
// with correct play — so by default two games are played with the roles swapped; whoever took more geese as the fox wins, a tie goes
// to whoever trapped the fox in fewer moves). AI, two-player and rated games (the rated ones may choose 1局); not AI-vs-AI / online.
// Parties: A = you (AI games) / the fox of game 1 (two players); B = the AI / the other player.
var mt = null;   // (var: statusAt reads it) { g: 1 | 2, r1: { fox: 'A' | 'B', caps, trap: plies to trap the fox or 0, n }, res }
function mtWanted() { return settings.fmt !== 'single' && (settings.mode === 'ai' || settings.mode === 'pvp') && !lesson && !puzzle; }
function mtParty(p) {   // the party playing colour p in the current game
  if (settings.mode === 'ai') return p === humanColor ? 'A' : 'B';
  return (p === P1) === (!mt || mt.g === 1) ? 'A' : 'B';
}
function mtName(x) { if (settings.mode !== 'ai') return t('mt.p' + x); return x === 'A' ? t('you') : rgame ? `${AIW()} ${rtLvName(rgame.lv)}` : `${AIW()} ${LV(settings.level)}${proTag(settings.level)}`; }
function mtResult(st) {   // (a fox that resigns counts as trapped then; geese that resign give the fox the captures that win it the game)
  const { pos } = posAt(moves.length), foxWon = st.winner === P1, cap = foxWon && (st.why === 'resign' || st.aiResigned) ? Math.max(pos.cap, pos.geese + pos.cap - E.FOX_WINS_AT) : pos.cap;
  return { fox: mtParty(P1), caps: cap, trap: st.winner === P2 ? moves.length : 0, n: moves.length, why: st.aiResigned ? 'aiResigned' : st.why };
}
function mtEnd(st) {
  const r = mtResult(st), aiGame = settings.mode === 'ai', why = r.why === 'aiResigned' ? t('dr.aiResigned') : t('res.why.' + r.why);
  $('#resultDisc').innerHTML = st.winner ? `<div class="pdisc p${st.winner}"></div>` : '';
  if (mt.g === 1) {
    mt.r1 = r; save();
    playChime(true);
    $('#resultTitle').textContent = t('mt.g1done');
    $('#resultSub').innerHTML = `${why}<br><b>${escHb(t('mt.caps', { p: mtName(r.fox), n: r.caps }))}</b><br><small style="color:var(--muted)">${escHb(t('mt.swap'))}</small>`;
    $('#btnAgain').textContent = t('mt.next');
  } else {
    const r1 = mt.r1, r2 = r, cap = x => (r1.fox === x ? r1.caps : r2.caps), trap = x => { const g = r1.fox === x ? r2 : r1; return g.trap || Infinity; };
    const cA = cap('A'), cB = cap('B'), tA = trap('A'), tB = trap('B');
    const win = cA !== cB ? (cA > cB ? 'A' : 'B') : tA !== tB ? (tA < tB ? 'A' : 'B') : null;
    mt.res = win || 'draw'; save();
    const youWin = aiGame && win === 'A', aiWin = aiGame && win === 'B';
    playChime(!aiWin); if (youWin || (!aiGame && win)) confetti();
    $('#resultDisc').innerHTML = '';
    $('#resultTitle').textContent = !win ? t('res.draw') : youWin ? t('res.youWin') : aiWin ? t('res.aiWin') : t('mt.pWin', { p: mtName(win) });
    let sub = `<div class="mt-tbl"><div><span></span><b>${escHb(mtName('A'))}</b><b>${escHb(mtName('B'))}</b></div><div><span>${escHb(t('mt.rowCaps'))}</span><b class="${win === 'A' && cA !== cB ? 'w' : ''}">${cA}</b><b class="${win === 'B' && cA !== cB ? 'w' : ''}">${cB}</b></div>` +
      (cA === cB ? `<div><span>${escHb(t('mt.rowTrap'))}</span><b class="${win === 'A' ? 'w' : ''}">${tA === Infinity ? '—' : tA}</b><b class="${win === 'B' ? 'w' : ''}">${tB === Infinity ? '—' : tB}</b></div>` : '') + `</div>` +
      `<div><small style="color:var(--muted)">${escHb(cA !== cB ? t('mt.byCaps') : win ? t('mt.byTrap') : t('mt.tie'))}</small></div>`;
    // the record and the rating: one result for the match
    const stM = { over: true, why: 'match', winner: win ? (win === 'A' ? humanColor : 3 - humanColor) : 0, draw: !win };
    if (aiGame) recordMatch(stM, r1.n + r2.n);
    if (rgame) {
      const rx = rtSettle(stM);
      if (rx) sub += `<br>${rx.pl ? Placement.resHtml(rx.pl) : `<span class="rt-res">R ${rx.old} → <b>${rx.now}</b> (${rtD(rx.d)})</span>`} · ${rtRank(rx.now)}<br><small style="color:var(--muted)">${t('rt.opp', { lv: rtLvName(rgame.lv), r: rgame.or })}</small>`;
    }
    $('#resultSub').innerHTML = sub;
    $('#btnAgain').textContent = t('mt.again');
  }
  { const ref = moves; setTimeout(() => { if (moves === ref && !lesson && !puzzle) showOverlay('#resultOverlay'); }, 700); }
}
function mtChip() { return t('mt.chip', { g: mt.g }) + (mt.g === 2 && mt.r1 ? ' · ' + t('mt.caps', { p: mtName(mt.r1.fox), n: mt.r1.caps }) : ''); }
function mtNext() {   // the second game: the roles swapped (AI games: you take the other side; the fox still moves first)
  mt.g = 2; const hc = 3 - humanColor;
  newGame(rgame || undefined, { hc });
  toast(t('mt.g2start', { p: pname(settings.mode === 'ai' ? hc : P1) }), 2600);
}
function recordMatch(st, n) {
  if (!window.GameRecord || settings.rsNoRec) return;
  const opp = rgame ? `AI ${rtLvName(rgame.lv)} · R${rgame.or}` : `AI ${LV(settings.level)}${proTag(settings.level)}`;
  GameRecord.add({ mode: rgame ? 'rated' : 'ai', res: st.draw ? 'd' : st.winner === humanColor ? 'w' : 'l', side: humanColor - 1, opp, key: rgame ? 'rt:' + rgame.lv : (proCfg(settings.level) ? 'ai:pro' : 'ai:') + settings.level, n, why: t('mt.why') });
}
// 勝敗記録 (shared/record.js): games against the AI (free / rated); online games are recorded in online-ui.js finishOnline()
function recordGame(st) {
  if (!window.GameRecord || settings.mode !== 'ai' || settings.rsNoRec || !st || !st.over || !moves.length) return;
  const h = humanColor, opp = rgame ? `AI ${rtLvName(rgame.lv)} · R${rgame.or}` : `AI ${LV(settings.level)}${proTag(settings.level)}`;
  const why = st.aiResigned ? t('dr.aiResigned') : t('res.why.' + st.why);
  GameRecord.add({ mode: rgame ? 'rated' : 'ai', res: !st.winner ? 'd' : st.winner === h ? 'w' : 'l', side: h - 1, opp, key: rgame ? 'rt:' + rgame.lv : (proCfg(settings.level) ? 'ai:pro' : 'ai:') + settings.level, n: moves.length, why });
}
function canUndo() {
  if (lesson || puzzle || rgame || settings.mode === 'online') return false;
  if (settings.mode === 'pvp') return cur > 0;
  if (settings.mode === 'ai') { for (let i = cur - 1; i >= 0; i--) if (toMoveAt(i) === humanColor) return true; return false; }
  return false;
}
// AI同士 (watch): the 待った button is 停止 / 再開 (shared/watchpause.js); Ctrl+Z toggles it too
var wpPaused = false;
function wpActive() { return settings.mode === 'watch' && !lesson && !puzzle; }
function wpRender() {
  if (settings.mode !== 'watch') wpPaused = false;
  const over = gameOver(moves.length), on = wpActive() && (!over || cur < moves.length), b = $('#btnUndo');   // a finished game can be continued from an earlier position
  if (window.WatchPause) WatchPause.set(b, on ? (wpPaused || over ? 'resume' : 'pause') : null, LANG);
  if (on) b.disabled = false;
}
function wpToggle() {
  const over = gameOver(moves.length);
  if (!wpActive() || (over && cur >= moves.length)) return;
  if (!wpPaused && !over) { wpPaused = true; busyToken++; cancelWorker('ai'); thinking = 0; renderInfo(); return; }
  if (cur < moves.length && window.WatchPause) { if (typeof stopPlay === 'function') stopPlay(); WatchPause.ask({ lang: LANG, n: moves.length - cur, latest: over ? null : wpLatest, here: wpHere }); return; }   // an earlier position is shown: ask where to resume from
  wpLatest();
}
function wpLatest() { wpPaused = false; cur = moves.length; reviewing = false; hintList = null; update(false); afterPosition(); }   // resume from the latest position
function wpHere() {   // resume from the shown position: the later moves, their evals and any result are dropped (the kifu's この局面から再開 path)
  if (!wpActive() || cur >= moves.length) { wpLatest(); return; }
  wpPaused = false; reviewing = true; hideOverlay('#resultOverlay'); resumeHere();
}
function undo() {
  if (wpActive()) { wpToggle(); return; }
  if (!canUndo()) return;
  busyToken++; cancelWorker('ai'); thinking = 0; animating = false;
  let i = cur - 1;
  if (settings.mode === 'ai') { while (i > 0 && toMoveAt(i) !== humanColor) i--; }
  moves = moves.slice(0, i); cur = i; reviewing = false; evals.length = i + 1; hintList = null; gameOverShown = false;
  hideOverlay('#resultOverlay');
  update(false); save(); afterPosition();
}
function viewAt(i) {
  if (lesson || puzzle) return;
  i = Math.max(0, Math.min(moves.length, i));
  if (ken) { kenStop(); if (i === cur) { update(false); afterPosition(); return; } }
  if (i === cur) return;
  busyToken++; cancelWorker('ai'); thinking = 0; animating = false;
  const step = i === cur + 1;
  cur = i; reviewing = i !== moves.length; hintList = null;
  update(step);
  afterPosition();
}
function resumeHere() {
  if (!reviewing) return;
  if (rgame) { viewAt(moves.length); return; }
  moves = moves.slice(0, cur); evals.length = cur + 1; reviewing = false; gameOverShown = false;
  update(false); save(); afterPosition();
}
function showOverlay(s) { $(s).classList.add('show'); }
function hideOverlay(s) { $(s).classList.remove('show'); }
function confetti() {
  if (!animOn()) return;
  const cols = ['#ffcf9e', '#fff6dc', '#ff8a6b', '#2a2622', '#2fb5a8', '#f7d77a'];
  for (let i = 0; i < 70; i++) {
    const c = document.createElement('div'); c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length];
    c.style.setProperty('--dx', (Math.random() - 0.5) * 200 + 'px'); c.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
    c.style.animationDuration = 1.8 + Math.random() * 1.6 + 's'; c.style.animationDelay = Math.random() * 0.4 + 's';
    document.body.appendChild(c); setTimeout(() => c.remove(), 4200);
  }
}

// ====================================================================== controls
$('#btnNew').onclick = () => (lesson || puzzle) ? openNewDialog() : rsOpen();
$('#btnUndo').onclick = undo;
$('#btnHint').onclick = () => {
  if (rtLive()) { toast(t('rt.noEval')); return; }
  settings.hint = !settings.hint; save();
  if (!settings.hint) { hintList = null; renderFx(); renderInfo(); }
  else { const k = keyOf(cur); if (anaCache.has(k)) { hintList = anaCache.get(k); renderFx(); } else analyzeCurrent(busyToken); renderInfo(); }
};
$('#btnSound').onclick = () => { settings.sound = !settings.sound; try { localStorage.setItem('atlas-sfx', settings.sound ? '1' : '0'); } catch (e) {} save(); renderInfo(); if (settings.sound) playTick(); };
$('#btnLesson').onclick = () => openLessons();
$('#btnPuzzle').onclick = () => openPuzzles();
$('#btnRules').onclick = () => openRules();
function selTab(v) { document.querySelectorAll('.ls-tabs').forEach(g => g.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.v === v))); }
document.querySelectorAll('.ls-tabs').forEach(g => g.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const inst = on => ['#lessonOverlay', '#puzzleOverlay', '#rulesOverlay'].forEach(x => $(x).classList.toggle('instant', on));
  inst(true);
  if (b.dataset.v !== 'rules') $('#rulesOverlay').classList.remove('show');
  if (b.dataset.v === 'rules') { $('#lessonOverlay').classList.remove('show'); $('#puzzleOverlay').classList.remove('show'); openRules(); }
  if (b.dataset.v === 'puzzle' && !$('#puzzleOverlay').classList.contains('show')) { $('#lessonOverlay').classList.remove('show'); openPuzzles(); }
  if (b.dataset.v === 'lesson') { $('#puzzleOverlay').classList.remove('show'); openLessons(); }
  if (b.dataset.v === 'open') { $('#puzzleOverlay').classList.remove('show'); openOpenings(); }
  setTimeout(() => inst(false), 150);
}));
$('#btnResume').onclick = () => { if (rgame || settings.mode === 'online' || lesson || puzzle || !reviewing) { resumeHere(); return; } openNewDialog(true); };
$('#btnLatest').onclick = () => viewAt(moves.length);
$('#btnReview').onclick = () => hideOverlay('#resultOverlay');
$('#btnAgain').onclick = () => { hideOverlay('#resultOverlay'); if (mt && mt.g === 1 && mt.r1 && !(rgame && rgame.over)) { mtNext(); return; } if (rgame) rtStart(); else newGame(); };
function recordText() {
  const pos = E.Pos.from(startSpec), out = [];
  const s0 = pos.turn; moves.forEach((m, i) => { const k = i + (s0 === P2 ? 1 : 0); out.push((k % 2 === 0 ? (k / 2 + 1) + '. ' : i === 0 ? '1... ' : '') + mvIn(pos, m)); pos.play(m); });
  return out.join(' ');
}
$('#btnCopy').onclick = async () => {
  if (!moves.length) { toast(t('nokifu')); return; }
  const txt = recordText();
  try { await navigator.clipboard.writeText(txt); toast(t('copied')); } catch (e) { toast(txt, 3000); }
};
document.addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && ![...document.querySelectorAll('.overlay.show')].some(o => o.id !== 'resultOverlay')) { e.preventDefault(); undo(); return; }
  if (document.querySelector('.overlay.show')) { if (e.key === 'Escape') document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')); return; }
  if (e.key === 'Escape') { cancelSel(); return; }
  if (e.key === 'Home') viewAt(0);
  else if (e.key === 'End') viewAt(moves.length);
});

// ---------------------------------------------------------------- 2D board designs and stone sets (CSS: html[data-bd] / html[data-pcs]; mini boards: BD_PAL / PC_PAL)
// 2026-11-18 (user: 木目の質感のアナログ／アブストラクト／可愛いキャラクター／Luxury の4つ＋2つ、合計6種): boards img/2d/bd-<key>.webp
// carry their own lines and points; pieces img/2d/pc-<set>-f|g.webp (tools/gen_art2.py). The fifth and sixth are the game's own
// history (a Norse stone slab with bone and amber — 『グレティルのサガ』) and Delft blue (the English and Dutch boards of later times).
// v2 (2026-11-18, user: ひだまり牧場を既定に・並びの先頭に): the meadow first and the default; the page's UI follows the board (uitheme.js:
// html[data-ui=meadow] a light cute UI for the meadow, html[data-ui=oak] the dark UI in oak colours for the others). dv 2 = the
// settings know the new default (older saves, which only held the old default, move to the meadow once).
const BD_KEYS = ['meadow', 'oak', 'bauhaus', 'lux', 'norse', 'delft'], PC_KEYS = ['cute', 'wood', 'bauhaus', 'lux', 'norse', 'delft'];
// where the board's point is in each piece picture (0.5 = the middle: seen from above; the figures seen from the side stand on a plinth)
const ANCHOR = { lux: .8 };   // (wood: front-facing carved faces again since v3, 2026-11-18)
const BD_OLD = { slate: 'norse', linen: 'delft', night: 'lux', paper: 'bauhaus' }, PC_OLD = { marble: 'lux', pewter: 'norse', paint: 'bauhaus' };
const ART = (k, v) => `img/2d/${k}.webp?v=${v || 5}`;
// [frame colour behind the mini boards]
const BD_PAL = { meadow: ['#e2c79c'], oak: ['#4a2e18'], bauhaus: ['#262628'], lux: ['#1a0f08'], norse: ['#5c5850'], delft: ['#2a1d14'] };
function designApply() {
  if (settings.dv !== 2) { settings.dv = 2; settings.bd = 'meadow'; settings.pcs = 'cute'; }
  if (BD_OLD[settings.bd]) settings.bd = BD_OLD[settings.bd];
  if (PC_OLD[settings.pcs]) settings.pcs = PC_OLD[settings.pcs];
  if (!BD_KEYS.includes(settings.bd)) settings.bd = 'meadow';
  if (!PC_KEYS.includes(settings.pcs)) settings.pcs = 'cute';
  const H = document.documentElement; H.dataset.bd = settings.bd; H.dataset.pcs = settings.pcs; H.dataset.ui = settings.bd === 'meadow' ? 'meadow' : 'oak';
}
function designSpec() { return ruleStart(E.DEFAULT_RULE); }
function designPickers() {
  const r1 = $('#bdRow'), r2 = $('#pcRow'); if (!r1 || !r2) return;
  const sp = designSpec();
  r1.innerHTML = BD_KEYS.map(k => `<button type="button" data-bd="${k}" class="${k === settings.bd ? 'sel' : ''}" aria-pressed="${k === settings.bd}">${miniSVG(sp, { cls: 'bdm', bd: k })}<span>${escHb(t('bd.' + k))}</span></button>`).join('');
  r2.innerHTML = PC_KEYS.map(k => `<button type="button" data-pcs="${k}" class="${k === settings.pcs ? 'sel' : ''}" aria-pressed="${k === settings.pcs}">${pcSwatch(k)}<span>${escHb(t('pcs.' + k))}</span></button>`).join('');
}
// a piece-set tile: the fox and two geese on the middle of the current board
function pcSwatch(k) {
  const bd = BD_KEYS.includes(settings.bd) ? settings.bd : 'meadow', u = 104 / 2.9, W = 7 * u, x0 = 8 - 2.05 * u, id = 'pcs' + k;
  const at = (c, r) => [8 + (c + .5 - 2.05) * u, 8 + (r + .5 - 2.05) * u];
  const [fx, fy] = at(3, 2), g1 = at(2, 4), g2 = at(4, 4), F = u * .98, G = u * .74;
  return `<svg class="bdm" viewBox="0 0 120 120"><defs><clipPath id="${id}"><rect x="8" y="8" width="104" height="104" rx="6"/></clipPath></defs><rect x="1" y="1" width="118" height="118" rx="10" fill="${BD_PAL[bd][0]}"/>` +
    `<g clip-path="url(#${id})"><image href="${ART('bd-' + bd)}" x="${x0}" y="${x0}" width="${W}" height="${W}"/></g>` +
    [g1, g2].map(([x, y]) => `<image href="${ART('pc-' + k + '-g')}" x="${x - G / 2}" y="${y - G * (ANCHOR[k] || .5)}" width="${G}" height="${G}"/>`).join('') +
    `<image href="${ART('pc-' + k + '-f')}" x="${fx - F / 2}" y="${fy - F * (ANCHOR[k] || (k === 'cute' ? .52 : .55))}" width="${F}" height="${F}"/></svg>`;
}
// the lines of the board as one SVG path (unit = one step, origin = the centre of point a7's cell at .5,.5)
function boardPath(X, Y) {
  let d = '';
  for (const i of E.POINTS) for (const [n] of E.NBR[i]) if (n > i) d += `M${X(i).toFixed(2)},${Y(i).toFixed(2)}L${X(n).toFixed(2)},${Y(n).toFixed(2)}`;
  return d;
}
// spec: engine position spec (b: 49 chars) ; o: { cls, marks: {sq: 'ring'|'ng'|'x'|'dash'|'ok'}, arrows: [[points...]], click, sel, dest: [], last, took: [] }
const sizeOf = () => 7;
function miniSVG(spec, o) {
  o = o || {};
  const u = 240 / 7, pad = 8, W = 240 + pad * 2, X = i => pad + (E.RC[i][1] + 0.5) * u, Y = i => pad + (E.RC[i][0] + 0.5) * u;
  let bdk = o.bd || settings.bd, pk = o.pcs || settings.pcs;
  if (!BD_KEYS.includes(bdk)) bdk = BD_OLD[bdk] || 'meadow'; if (!PC_KEYS.includes(pk)) pk = PC_OLD[pk] || 'cute';
  let s = `<svg class="${o.cls || 'mini'}" viewBox="0 0 ${W} ${W}">`;
  s += `<rect x="1" y="1" width="${W - 2}" height="${W - 2}" rx="8" fill="${BD_PAL[bdk][0]}"/><image href="${ART('bd-' + bdk)}" x="${pad}" y="${pad}" width="240" height="240" preserveAspectRatio="none"/>`;   // (the lines are in the picture)
  if (o.last != null && o.last >= 0) s += `<circle cx="${X(o.last)}" cy="${Y(o.last)}" r="${u * 0.46}" fill="rgba(255,222,130,.4)"/>`;
  for (const i of o.trail || []) s += `<circle cx="${X(i)}" cy="${Y(i)}" r="${u * 0.2}" fill="rgba(255,236,170,.6)"/>`;
  const b = spec && spec.b ? spec.b : '';
  for (const i of E.POINTS) { const ch = b[i]; if (ch === 'g') s += `<image href="${ART('pc-' + pk + '-g')}" x="${(X(i) - u * .37).toFixed(1)}" y="${(Y(i) - u * .74 * (ANCHOR[pk] || .5)).toFixed(1)}" width="${(u * .74).toFixed(1)}" height="${(u * .74).toFixed(1)}"/>`; }
  for (const i of E.POINTS) { const ch = b[i]; if (ch === 'f') s += `<image href="${ART('pc-' + pk + '-f')}" x="${(X(i) - u * .49).toFixed(1)}" y="${(Y(i) - u * .98 * (ANCHOR[pk] || (pk === 'cute' ? .52 : .55))).toFixed(1)}" width="${(u * .98).toFixed(1)}" height="${(u * .98).toFixed(1)}"/>`; }
  for (const i of o.took || []) { const x = X(i), y = Y(i), h = u * 0.2; s += `<path d="M${x - h},${y - h}L${x + h},${y + h}M${x + h},${y - h}L${x - h},${y + h}" stroke="#ff5a48" stroke-width="${Math.max(2, u * .07)}" stroke-linecap="round"/>`; }
  for (const i of o.dest || []) s += `<circle cx="${X(i)}" cy="${Y(i)}" r="${Math.max(4, u * 0.16)}" fill="rgba(255,236,170,.95)" stroke="rgba(0,0,0,.5)" stroke-width="1"/>`;
  if (o.sel != null && o.sel >= 0) s += `<circle cx="${X(o.sel)}" cy="${Y(o.sel)}" r="${u * 0.46}" fill="none" stroke="#ffe9a8" stroke-width="2.8"/>`;
  for (const k in o.marks || {}) {
    const v = o.marks[k], x = X(+k), y = Y(+k);
    if (v === 'x') s += `<path d="M${x - 7},${y - 7}L${x + 7},${y + 7}M${x + 7},${y - 7}L${x - 7},${y + 7}" stroke="#ff6b5b" stroke-width="3" stroke-linecap="round"/>`;
    else s += `<circle cx="${x}" cy="${y}" r="${u * 0.45}" fill="none" stroke="${v === 'ng' ? '#ff6b5b' : v === 'dash' ? 'rgba(255,255,255,.9)' : v === 'ok' ? '#3df59a' : '#e2c275'}" stroke-width="2.8" ${v === 'dash' ? 'stroke-dasharray="4 3"' : ''} filter="drop-shadow(0 0 1px rgba(0,0,0,.8))"/>`;
  }
  for (const a of o.arrows || []) {
    const pts = a.map(i => [X(i), Y(i)]); if (pts.length < 2) continue;
    const n = pts.length, [ax, ay] = pts[n - 2], [bx, by] = pts[n - 1], L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L;
    const ex = bx - ux * 10, ey = by - uy * 10, h = 6; pts[n - 1] = [ex, ey];
    const [sx0, sy0] = pts[0], [sx1, sy1] = pts[1], L0 = Math.hypot(sx1 - sx0, sy1 - sy0); pts[0] = [sx0 + (sx1 - sx0) / L0 * 8, sy0 + (sy1 - sy0) / L0 * 8];
    s += `<path d="M${pts.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join('L')}M${ex - ux * h - uy * h},${ey - uy * h + ux * h}L${ex},${ey}L${ex - ux * h + uy * h},${ey - uy * h - ux * h}" stroke="#ffe9a8" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" filter="drop-shadow(0 1px 1px rgba(0,0,0,.7))"/>`;
  }
  if (o.click) for (const i of E.POINTS) s += `<rect data-p="${i}" x="${X(i) - u / 2}" y="${Y(i) - u / 2}" width="${u}" height="${u}" fill="transparent"/>`;
  return s + '</svg>';
}
// the whole board is always shown in the lists (the cross is small, and where the geese stand matters everywhere)
var CROP_UID = 0;
const CROP = {};
function cropOf() { return null; }
// position spec from point names: { f: 'd4' (the fox), g: [...] (the geese), side, cap, rule }
const sqIdxN = nm => (7 - +nm.slice(1)) * 7 + 'abcdefg'.indexOf(nm[0]);
const sqIdx = sqIdxN;
function specOf(o) {
  const a = Array(49).fill('.');
  for (const x of o.g || []) a[sqIdxN(x)] = 'g'; if (o.f) a[sqIdxN(o.f)] = 'f';
  const sp = { b: a.join(''), side: o.side || P1, cap: o.cap || 0, n: o.n != null ? o.n : 20 };
  if (o.rule) sp.rule = o.rule;
  return sp;
}

// ---------------------------------------------------------------- rules: hands-on tutorial on the real board (shared/ruletour.js)
// Only what is needed to play the traditional game: the board and the two sides, the fox steps, the fox jumps and takes,
// several jumps in a row, the geese step, the geese win by shutting the fox in, the fox wins when too few geese are left;
// then the two rule sets.
function tourPage(id, spec, o) {
  return {
    id, title: () => t('tr.' + id + '.t'), body: () => t('tr.' + id + '.b').split('\n').map(x => `<p>${x}</p>`).join(''),
    task: () => t('tr.' + id + '.task'),
    setup(api) {
      const rl = spec.rule || E.DEFAULT_RULE, keep = E.rule;   // (the tour teaches the default rules: the geese never step back)
      const W = f => { E.setRule(rl); try { return f(); } finally { E.setRule(keep); } };
      const pos = W(() => E.Pos.from(spec)), me = pos.turn;
      const st = { sel: -1, trail: [], last: -1, took: [], busy: false, done: false };
      const marks = () => { const m = {}; for (const q of (o.marks || [])) m[sqIdx(q)] = 'ok'; return m; };
      const starts = (p, pre) => pre.every((x, k) => p[k] === x);
      const cands = () => W(() => pos.moves().filter(m => starts(E.path(m), st.trail)));
      const draw = () => {
        if (!api.alive()) return;
        const dest = st.sel >= 0 ? [...new Set(cands().map(m => E.path(m)[st.trail.length]).filter(x => x !== undefined))] : [];
        const arrows = !st.done && o.arrows ? o.arrows.map(a => a.map(sqIdx)) : [];
        const sp = pos.spec();
        if (st.trail.length > 1) { const a = sp.b.split(''); a[st.trail[0]] = '.'; a[st.trail[st.trail.length - 1]] = 'f'; sp.b = a.join(''); }   // the fox shown where it stands mid-move
        RuleTour.paint(api.board, miniSVG(sp, { cls: 'tour', sel: st.sel >= 0 ? st.trail[st.trail.length - 1] : -1, dest, last: st.last, trail: st.trail.slice(0, -1), took: st.took, marks: st.done ? {} : marks(), arrows, click: !st.done && !st.busy }));
      };
      function commit(m) {
        const r = W(() => {
          const before = pos.clone(), fx = E.effect(pos, m);
          pos.play(m); st.sel = -1; st.trail = []; st.last = mTo(m); st.took = fx.takes;
          for (let k = 1; k < fx.path.length; k++) { sHop((k - 1) * 120); if (fx.takes.length) sTake((k - 1) * 120 + 60); } sPlace(false, (fx.path.length - 1) * 120);
          return o.check ? o.check(m, pos, before, fx) : 'ok';
        });
        if (r === 'ok') { st.done = true; draw(); api.ok(t('tr.' + id + '.ok')); return; }
        if (typeof r === 'string') { st.done = true; draw(); api.ng(r); return; }
        draw();
      }
      function click(i) {
        const mine = pos.owner(i) === me;
        if (st.sel >= 0) {
          const end = st.trail[st.trail.length - 1];
          if (i === end && st.trail.length > 1) { commit(E.pack(st.trail)); return; }   // tap the fox where it stands: stop here
          const C = cands().filter(m => E.path(m)[st.trail.length] === i);
          if (C.length) {
            st.trail.push(i);
            const more = cands().filter(m => E.path(m).length > st.trail.length);
            if (!more.length) { commit(E.pack(st.trail)); return; }
            api.say(t('jump.more')); playTick(); draw(); return;
          }
        }
        if (mine && st.trail.length <= 1) {
          if (st.sel === i) { st.sel = -1; st.trail = []; draw(); return; }
          if (!W(() => pos.moves()).some(m => mFrom(m) === i)) { api.say(t('cant.stuck'), 'ng'); return; }
          st.sel = i; st.trail = [i]; playTick(); api.say(''); draw(); return;
        }
        if (st.sel < 0) { api.say(t('pick.own')); return; }
        api.say(t('cant.move'));
      }
      api.board.onclick = e => { const el = e.target.closest('[data-p]'); if (!el || st.busy || st.done || !api.alive()) return; ctx(); click(+el.dataset.p); };
      draw();
    },
  };
}
const tourRead = (id, html) => ({ id, title: () => t('tr.' + id + '.t'), body: () => t('tr.' + id + '.b').split('\n').map(x => `<p>${x}</p>`).join(''), html });
const tourPic = (spec, o) => `<div class="tour-pic">${miniSVG(spec, Object.assign({ cls: '' }, o || {}))}</div>`;
const sq8 = nm => sqIdxN(nm);
// page 1: what the game is (history / how to win / culture), read only — common spec
const introPage = () => ({ id: 'intro', title: () => t('intro.t'), body: '', html: () => RuleTour.intro({ lang: LANG, img: '../../images/atlas/foxgeese.webp?v=2', origin: t('intro.origin'), players: t('intro.players'), time: t('intro.time'), history: t('intro.hist'), win: t('intro.win'), culture: t('intro.cult') }) });
const TOUR_PAGES = [
  introPage(),
  // the board: 33 points, the fox in the middle, 15 geese on the near side (the default rules)
  tourRead('board', () => tourPic(ruleStart(E.DEFAULT_RULE), { marks: { [sq8('d4')]: 'ok' } })),
  // the fox steps along a line
  tourPage('fstep', specOf({ f: 'd4', g: ['a3', 'b3', 'c3', 'd3', 'e3', 'f3', 'g3', 'c2', 'd2', 'e2', 'c1', 'd1', 'e1'], side: P1 }), { check: (m, pos, before, fx) => fx.path.length === 2 && !fx.takes.length ? 'ok' : t('tr.fstep.ng') }),
  // the fox jumps over a goose and takes it
  tourPage('jump', specOf({ f: 'd5', g: ['d4', 'a3', 'b3', 'c3', 'e3', 'f3', 'g3', 'c2', 'e2', 'c1', 'd1', 'e1'], side: P1 }), { marks: ['d3'], check: (m, pos, before, fx) => fx.takes.length ? 'ok' : t('tr.jump.ng') }),
  // two jumps in one move
  tourPage('double', specOf({ f: 'd6', g: ['d5', 'd3', 'a3', 'b3', 'f3', 'g3', 'c2', 'e2', 'c1', 'd1', 'e1'], side: P1 }), { marks: ['d2'], arrows: [['d6', 'd4', 'd2']], check: (m, pos, before, fx) => fx.takes.length >= 2 ? 'ok' : t('tr.double.ng') }),
  // the geese step (they never jump)
  tourPage('gstep', specOf({ f: 'd6', g: ['a3', 'b3', 'c3', 'd3', 'e3', 'f3', 'g3', 'c2', 'd2', 'e2', 'c1', 'd1', 'e1'], side: P2 }), { check: () => 'ok' }),
  // a goose with a friend straight behind it cannot be jumped
  tourPage('back', specOf({ f: 'd5', g: ['d4', 'c3', 'e3', 'a3', 'b3', 'f3', 'g3', 'c2', 'd2', 'e2', 'c1', 'e1'], side: P2 }), { marks: ['d3'], check: (m, pos) => !pos.moves().some(x => E.jumped(x).length) ? 'ok' : t('tr.back.ng') }),
  // the geese win: the fox cannot move
  tourPage('trap', specOf({ f: 'd7', g: ['c7', 'e7', 'c6', 'e6', 'd5', 'd4', 'c5', 'e5', 'b5'], side: P2, cap: 4 }), { marks: ['d6'], check: (m, pos) => E.judge(pos).winner === P2 ? 'ok' : t('tr.trap.ng') }),
  // the fox wins: five geese or fewer
  tourRead('foxwin', () => tourPic(specOf({ f: 'd4', g: ['c3', 'e3', 'd2', 'c1', 'e1'], cap: 8 }))),
  // the four rule sets
  tourRead('vars', () => `<div class="tour-pic tour-vars">${RULE_ORDER.map(r => `<figure>${miniSVG(ruleStart(r), { cls: '' })}<figcaption>${t('rule.' + r)}</figcaption></figure>`).join('')}</div>`),
];
const TOUR_VARS = TOUR_PAGES.findIndex(p => p.id === 'vars');
let TOUR = null;
function tourFor() {
  if (TOUR) return TOUR;
  const el = document.createElement('div'); el.className = 'tour-mount'; $('#rulesBody').appendChild(el);
  return (TOUR = RuleTour.create({
    mount: el, store: STORE + '-rules', lang: () => LANG, pages: TOUR_PAGES,
    close: () => closeRules(),
    play: () => { closeRules(); if (lesson || puzzle) quitSpecial(); openNewDialog(); },
    lessons: () => { closeRules(); openLessons(); },
    sound: k => { if (k === 'ok') sCrown(); },
  }));
}
function openRules(r, page) { selTab('rules'); showOverlay('#rulesOverlay'); if (page != null) tourFor().page = page; renderRules(); }
function closeRules() { if (TOUR) TOUR.stop(); hideOverlay('#rulesOverlay'); }
function renderRules() { const tour = tourFor(); tour.open(tour.page); }
$('#rulesClose').onclick = () => closeRules();

// ---------------------------------------------------------------- new game dialog
let draft = {};
function levelLabelHTML(v) { return `${LV(v)}<small>${LVD(v)}</small>`; }
function segSync() {
  document.querySelectorAll('#segMode button').forEach(b => b.classList.toggle('sel', b.dataset.v === draft.mode));
  const m = draft.mode, game = m === 'ai' || m === 'pvp' || m === 'watch';
  $('#fRatedInfo').classList.toggle('hidden', m !== 'rated');
  if (m === 'rated') $('#rtStats').innerHTML = rtStatsHtml();
  $('#fRules').classList.toggle('hidden', !(game || m === 'online'));   // (rated games: always the default rules, g15 — named on the rating card)
  $('#ruleCards').innerHTML = RULE_ORDER.map(r => `<button type="button" class="ngt-gcard${draft.rule === r ? ' sel' : ''}" data-r="${r}"><span class="gart">${ruleCardSVG(r)}</span><b>${t('rule.' + r)}</b><p>${r === E.DEFAULT_RULE ? `<span class="gtag">${t('rule.std')}</span>` : ''}${t('rule.' + r + '.d')}</p><small class="gshort">${r === E.DEFAULT_RULE ? `<span class="gtag">${t('rule.std')}</span>` : ''}${t('rule.' + r + '.s')}</small><span class="gpick"></span></button>`).join('');   // (.gshort: phones show the short line, 4 cards in one row — 2026-11-20 user)
  $('#fQuiet').classList.toggle('hidden', !game);   // (rated and online games: always the default limit)
  $('#fFormat').classList.toggle('hidden', !(m === 'ai' || m === 'pvp' || m === 'rated') || !!draft.resume);   // 交代2局戦 / 1局 (not for AI-vs-AI, online, 「ここから再開」)
  document.querySelectorAll('#segFmt button').forEach(b => { const v = b.dataset.v; b.classList.toggle('sel', v === draft.fmt); b.innerHTML = escHb(t('fmt.' + v)) + (v === 'match' ? `<small class="q-std"> ${escHb(t('rule.std'))}</small>` : ''); });
  $('#fmtNote').textContent = t(draft.fmt === 'match' ? 'fmt.noteM' : 'fmt.noteS');
  document.querySelectorAll('#segQuiet button').forEach(b => { const n = +b.dataset.v; b.classList.toggle('sel', n === draft.quiet); b.innerHTML = escHb(t('ng.quietN', { n })) + (n === E.DEFAULT_QUIET ? `<small class="q-std"> ${escHb(t('rule.std'))}</small>` : ''); });
  $('#fColor').classList.toggle('hidden', !game); ordSync();
  $('#fLevel').classList.toggle('hidden', !(m === 'ai' || m === 'watch'));
  $('#fLevel2').classList.toggle('hidden', m !== 'watch');
  $('#fDisplay').classList.toggle('hidden', !game);
  $('#fInfo').classList.toggle('hidden', game || m === 'rated');
  $('#fInfoText').textContent = m === 'lesson' ? t('ls.desc') : m === 'puzzle' ? t('pz.desc') + ' ' + t('pz.rule') : '';
  $('#btnStart').textContent = m === 'lesson' ? t('ng.toLessons') : m === 'puzzle' ? t('ng.toPuzzles') : m === 'rated' ? t('rt.start') : t('start');
  $('#levelLabel').textContent = m === 'watch' ? t('ng.level1') : t('ng.level');
  $('#levelRange').value = draft.level; $('#levelName').innerHTML = levelLabelHTML(draft.level);
  $('#levelRange2').value = draft.level2; $('#levelName2').innerHTML = levelLabelHTML(draft.level2);
}
function openNewDialog(resume) {
  draft = { mode: lesson ? 'lesson' : puzzle ? 'puzzle' : rgame && settings.mode === 'ai' ? 'rated' : settings.mode === 'online' ? 'pvp' : settings.mode, color: settings.color === P2 ? P2 : P1, first: settings.first === P2 ? P2 : P1, level: settings.level, level2: settings.level2, rule: settings.rule, quiet: settings.quiet , fmt: settings.fmt === 'single' ? 'single' : 'match' };
  if (resume) { draft.resume = true; if (!['ai', 'pvp', 'watch'].includes(draft.mode)) draft.mode = 'ai'; draft.color = humanColor; draft.first = gfirst; }   // 「ここから再開」: the same dialog, only what fits going on from this position
  $('#optEval').checked = settings.eval; $('#optLast').checked = settings.last; $('#optAnim').checked = settings.anim; $('#optThreat').checked = settings.threat; $('#optNum').checked = settings.num;
  if (window.ResumeNG) { if (resume) ResumeNG.open({ modes: ['ai', 'pvp', 'watch'], hide: '#fRules, #fQuiet' }); else ResumeNG.close(); }
  segSync(); designPickers(); showOverlay('#newOverlay');
}
// 「ここから再開」 with the chosen settings: the position and the moves up to it are kept, who is to move stays
function resumeWith() {
  const pm = settings.mode, ph = humanColor;
  Object.assign(settings, { mode: draft.mode, color: draft.color, level: draft.level, level2: draft.level2 });   // (who moved first stays: the game goes on)
  stopPlay(); busyToken++; cancelWorker('ai'); thinking = 0; animating = false; wpPaused = false; sel = null;
  if (settings.mode === 'ai') humanColor = settings.color === 0 ? (Math.random() < 0.5 ? P1 : P2) : settings.color;
  if (settings.mode === 'ai' && (pm !== 'ai' || ph !== humanColor)) settings.rsNoRec = true;   // taken over midway: not a game of the player's for the record
  hideOverlay('#resultOverlay');
  if (reviewing) resumeHere(); else { gameOverShown = false; update(false); save(); afterPosition(); }
}
$('#bdRow').addEventListener('click', e => { const b = e.target.closest('button[data-bd]'); if (!b) return; settings.bd = b.dataset.bd; designApply(); designPickers(); save(); });
$('#pcRow').addEventListener('click', e => { const b = e.target.closest('button[data-pcs]'); if (!b) return; settings.pcs = b.dataset.pcs; designApply(); designPickers(); save(); });
$('#segFmt').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v) { draft.fmt = b.dataset.v; segSync(); } };
$('#segQuiet').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v) { draft.quiet = +b.dataset.v; segSync(); } };
$('#segMode').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v) { draft.mode = b.dataset.v; segSync(); } };
// the ルール button on every card (shared/ngtabs.js): the tutorial, or the board-size page
$('#ruleCards').onclick = e => { const b = e.target.closest('.ngt-gcard'); if (b) { draft.rule = b.dataset.r; segSync(); } };
$('#ruleCards').ngtRules = r => openRules(null, r === E.DEFAULT_RULE ? 0 : TOUR_VARS);
function ruleStart(r) { const keep = E.rule; E.setRule(r); const sp = E.Pos.from(null).spec(); E.setRule(keep); return sp; }
// the picture of a rule set on its card: what makes it different (a blocked counter and a leap / a capture / the two rows)
function ruleArt(r) { return ruleStart(r); }
// the rule cards of the new-game dialog (2026-11-20 user: the whole board was too small): only the rows where the pieces start,
// drawn large, and the number of geese beside it
const RC_PAL = { meadow: ['#a6d477', '#f7e9c0', '#8cbf5f'], oak: ['#c99c64', '#6b4423', '#a97c46'], bauhaus: ['#ece7da', '#262628', '#cfc8b6'], lux: ['#231812', '#c9a24a', '#3a2a1c'], norse: ['#8c877c', '#ece4d0', '#6f6a60'], delft: ['#f5f2ea', '#2c4f9e', '#c9d3ea'] };
function ruleCardSVG(r) {   // a simple board of its own (only the rows where the pieces start, framed all round), not a cut of the picture
  const sp = ruleStart(r), b = sp.b, n = [...b].filter(c => c === 'g').length;
  let r0 = 7; for (let i = 0; i < 49; i++) if (b[i] === 'g' || b[i] === 'f') r0 = Math.min(r0, Math.floor(i / 7));
  let bdk = settings.bd; if (!BD_KEYS.includes(bdk)) bdk = BD_OLD[bdk] || 'meadow';
  const [bg, ln, bd] = RC_PAL[bdk] || RC_PAL.meadow, pk = PC_KEYS.includes(settings.pcs) ? settings.pcs : 'cute';
  const u = 34, m = 8, W = 7 * u + m * 2, h = (7 - r0) * u + m * 2, X = c => m + (c + .5) * u, Y = rr => m + (rr - r0 + .5) * u, pw = 250;
  const inB = i => E.ON[i] && E.RC[i][0] >= r0;
  // the board's shape: the full-width arm rows and the middle column band, rounded
  let s = `<svg class="gmini grule" viewBox="0 0 ${W + pw} ${h}" overflow="visible"><g stroke="${bd}" stroke-width="3" fill="${bg}">`;
  const arm = r0 <= 4 ? [m - 4, m - 4, 7 * u + 8, (5 - r0) * u + 8] : null, band = [m + 2 * u - 4, m - 4, 3 * u + 8, (7 - r0) * u + 8];
  for (const q of [arm, band]) if (q) s += `<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}" rx="12"/>`;
  s += `</g>`; for (const q of [arm, band]) if (q) s += `<rect x="${q[0] + 1.5}" y="${q[1] + 1.5}" width="${q[2] - 3}" height="${q[3] - 3}" rx="10.5" fill="${bg}"/>`;   // (no seam where the two meet)
  s += `<g stroke="${ln}" stroke-width="3.2" stroke-linecap="round" opacity=".95">`;
  for (const i of E.POINTS) if (inB(i)) for (const [j] of E.NBR[i]) if (j > i && inB(j)) s += `<line x1="${X(E.RC[i][1])}" y1="${Y(E.RC[i][0])}" x2="${X(E.RC[j][1])}" y2="${Y(E.RC[j][0])}"/>`;
  s += `</g>`;
  for (const i of E.POINTS) if (inB(i)) s += `<circle cx="${X(E.RC[i][1])}" cy="${Y(E.RC[i][0])}" r="${u * .13}" fill="${ln}"/>`;
  for (const ch of 'gf') for (const i of E.POINTS) if (b[i] === ch && inB(i)) {
    const sz = u * (ch === 'g' ? .78 : 1), an = ANCHOR[pk] || (ch === 'g' ? .5 : pk === 'cute' ? .52 : .55);
    s += `<image href="${ART('pc-' + pk + '-' + ch)}" x="${(X(E.RC[i][1]) - sz / 2).toFixed(1)}" y="${(Y(E.RC[i][0]) - sz * an).toFixed(1)}" width="${sz.toFixed(1)}" height="${sz.toFixed(1)}"/>`;
  }
  const gs = Math.min(80, h * .62), fs = Math.round(Math.min(52, h * .4)), tx = W + 14 + gs + 8;   // (the number in the page's own font, with room to spare on the right)
  return s + `<image href="${ART('pc-' + pk + '-g')}" x="${W + 14}" y="${(h / 2 - gs / 2).toFixed(1)}" width="${gs.toFixed(1)}" height="${gs.toFixed(1)}"/><text x="${tx.toFixed(1)}" y="${(h / 2).toFixed(1)}" dy=".36em" font-size="${fs}" font-weight="800" fill="currentColor">×${n}</text></svg>`;
}
// your side and who moves first — one pulldown (vs the AI: 狐・先手 / 狐・後手 / ガチョウ・先手 / ガチョウ・後手; two players and
// AI vs AI: only who moves first; 「ここから再開」: the order of the game on the board stays). The icons: img/ic-fox.svg / ic-goose.svg
const fgIcon = p => `<img class="fgic" src="img/ic-${p === P1 ? 'fox' : 'goose'}.svg" alt="">`;
function ordOpts() {
  const m = draft.mode, firsts = draft.resume ? [draft.first] : [P1, P2];
  if (m === 'ai') { const o = []; for (const c of [P1, P2]) for (const f of c === P1 ? firsts : firsts.slice().reverse()) o.push({ c, f, html: `${fgIcon(c)}<span>${escHb(t('ord.opt', { p: pname(c), o: t(c === f ? 'ord.first' : 'ord.second') }))}</span>` }); return o; }
  return firsts.map(f => ({ c: draft.color, f, html: `${fgIcon(f)}<span>${escHb(t('ord.optPvp', { p: pname(f) }))}</span>` }));
}
function ordSync() {
  const dd = $('#ddOrder'); if (!dd) return;
  $('#ordLabel').textContent = t(draft.mode === 'ai' ? 'ord.label' : 'ord.labelPvp');
  const L = ordOpts(), isSel = o => o.f === draft.first && (draft.mode !== 'ai' || o.c === draft.color), cur = L.find(isSel) || L[0];
  dd.querySelector('.pd-cur').innerHTML = cur ? cur.html : '';
  dd.querySelector('[role=listbox]').innerHTML = L.map((o, i) => `<button type="button" role="option" class="pd-opt${isSel(o) ? ' sel' : ''}" data-i="${i}" aria-selected="${isSel(o)}"><span class="pd-lb">${o.html}</span><svg class="pd-ck" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>`).join('');
  dd._opts = L;
}
$('#ddOrder').addEventListener('click', e => {
  const dd = $('#ddOrder'), op = e.target.closest('.pd-opt');
  e.stopPropagation();
  if (op) { const o = dd._opts[+op.dataset.i]; if (o) { draft.color = o.c; draft.first = o.f; } dd.classList.remove('open'); dd.querySelector('.pd-btn').setAttribute('aria-expanded', 'false'); segSync(); return; }
  if (e.target.closest('.pd-btn')) { const on = !dd.classList.contains('open'); dd.classList.toggle('open', on); dd.querySelector('.pd-btn').setAttribute('aria-expanded', String(on)); }
});
document.addEventListener('click', e => { const dd = $('#ddOrder'); if (dd && dd.classList.contains('open') && !dd.contains(e.target)) { dd.classList.remove('open'); dd.querySelector('.pd-btn').setAttribute('aria-expanded', 'false'); } });
$('#levelRange').oninput = e => { draft.level = +e.target.value; segSync(); };
// PRO mode (shared/proset.js; common rule「対局設定の Pro モード」): advanced settings for the AI beside the level — vs the AI /
// AI vs AI, never rated. ProSet.ladder() turns the changed values into a step of this engine's ladder (engine.js think: cfg).
const PRO_L = window.ProSet ? ProSet.ladder(E.LEVELS, { dmax: 20, nmax: 20000000 }) : null;
var PRO = PRO_L ? ProSet.init({ game: 'foxgeese', lang: () => LANG, level: () => draft.level || settings.level, show: () => draft.mode === 'ai' || draft.mode === 'watch',
  store: { get: () => settings.pro, set: v => { settings.pro = v; } },
  // threads (本編のマルチスレッド, shared/mtsplit.js): with any limit of the search; the default is the levels' own count for the
  // levels that think by time, else one
  defaults: MTP ? lv => Object.assign(PRO_L.defaults(lv), { threads: mtLevel(lv) ? ProSet.defThreads() : 1 }) : PRO_L.defaults,   // (threads: up to the performance cores, MTEngine.perfThreads() — 10 on the user's Mac — as the other games; 2026-11-11, the Mac's bench-all: 10 threads as fast as 8 or faster. Before: min(cores − 1, 7) + 1 = 8)
  params: MTP ? [PRO_L.params[0], { key: 'threads' }].concat(PRO_L.params.slice(1)) : PRO_L.params }) : null;
// AI同士: the second AI has a PRO of its own beside its level (#fLevel2), as reversi / shogi (2026-11-14)
var PRO2 = PRO_L ? ProSet.init({ game: 'foxgeese-w2', field: '#fLevel2', lang: () => LANG, level: () => draft.level2 || settings.level2, show: () => draft.mode === 'watch',
  store: { get: () => settings.pro2, set: v => { settings.pro2 = v; } },
  // threads (本編のマルチスレッド, shared/mtsplit.js): with any limit of the search; the default is the levels' own count for the
  // levels that think by time, else one
  defaults: MTP ? lv => Object.assign(PRO_L.defaults(lv), { threads: mtLevel(lv) ? ProSet.defThreads() : 1 }) : PRO_L.defaults,   // (threads: up to the performance cores, MTEngine.perfThreads() — 10 on the user's Mac — as the other games; 2026-11-11, the Mac's bench-all: 10 threads as fast as 8 or faster. Before: min(cores − 1, 7) + 1 = 8)
  params: MTP ? [PRO_L.params[0], { key: 'threads' }].concat(PRO_L.params.slice(1)) : PRO_L.params }) : null;
// a rated game (5 min + 3 s): the timed top levels (Lv.21〜) never think longer than the clock allows — about a twentieth of the
// time left plus most of the increment (on every thread, as without the cap)
function rtCap(lv) {
  const L = E.LEVELS[lv]; if (!rgame || lv <= 20 || !L || !L.ms) return null;
  const left = rtClockLeft(toMoveAt(moves.length) - 1), ms = Math.min(L.ms, Math.max(800, left / 20 + RT_CLOCK.inc * 0.8));
  return ms >= L.ms ? null : Object.assign({}, L, { ms, threads: MTP && MTSplit.on() ? 1 + MTSplit.helpers() : 1 });
}
function proCfg(lv, p) { const PRO = settings.mode === 'watch' && p !== undefined && p !== P1 && window.PRO2 ? window.PRO2 : window.PRO; if (!PRO || rgame || !(settings.mode === 'ai' || settings.mode === 'watch')) return null; const e = PRO.get(lv); return e ? Object.assign(PRO_L.cfg(e, lv), MTP ? { threads: e.threads || 1 } : {}) : null; }
function proTag(lv, p) { return proCfg(lv, p) ? ' PRO' : ''; }
$('#levelRange2').oninput = e => { draft.level2 = +e.target.value; segSync(); };
$('#btnCancelNew').onclick = () => hideOverlay('#newOverlay');
$('#btnStart').onclick = () => {
  if (draft.mode === 'online') return;   // handled by online-ui.js
  hideOverlay('#newOverlay');
  if (draft.mode === 'lesson') { openLessons(); return; }
  if (draft.mode === 'puzzle') { openPuzzles(); return; }
  Object.assign(settings, { eval: $('#optEval').checked, last: $('#optLast').checked, anim: $('#optAnim').checked, threat: $('#optThreat').checked, num: $('#optNum').checked, fmt: draft.fmt });
  if (draft.mode === 'rated') { rtStart(); return; }
  if (draft.resume) { resumeWith(); return; }
  exitSpecial();
  Object.assign(settings, { mode: draft.mode, color: draft.color, first: draft.first, level: draft.level, level2: draft.level2, quiet: draft.quiet });
  setVariant(draft.rule); drawLines();
  newGame();
};

// ====================================================================== rated games vs the AI (solo)
const RT_STORE = STORE + '-rated', RT_START = 1000, RT_CLOCK = { base: 300000, inc: 3000 };
// rating of each AI step on the kyu / dan scale (100 points per kyu: 15級 = 450 … 1級 = 1850, then 200 per dan)
// measured: adjacent levels played each other (tools/native.c lv, see MODEL_CARD.md); about +125 per step up to 3級, smaller above
const RT_LV = [0, 100, 245, 395, 540, 685, 830, 980, 1125, 1270, 1415, 1565, 1710, 1855, 1950, 2020, 2090, 2150, 2205, 2440, 2500, 2700, 2800, 2900];   // (2026-11-13, search v2: Lv.19-23 +50, an estimate)   // (Lv.21〜23: measured steps, see the spec「最上位レベル」)
function rtLoad() {
  let s = null; try { s = JSON.parse(localStorage.getItem(RT_STORE) || 'null'); } catch (e) {}
  if (!s || typeof s.r !== 'number' || !isFinite(s.r)) s = { r: RT_START, n: 0, w: 0, l: 0, d: 0, hist: [] };
  if (!Array.isArray(s.hist)) s.hist = [];
  return s;
}
function rtStore(s) { try { localStorage.setItem(RT_STORE, JSON.stringify(s)); } catch (e) {} }
function rtRank(r) { let k = 0; for (let i = 1; i <= LV_MAX; i++) if (r >= RT_LV[i] - 50) k = i; return k ? LV(k) : t('rt.below'); }
const rtD = d => (d >= 0 ? '+' : '−') + Math.abs(d);
const rtLvName = lv => LV(lv);
function rtPick(r) {
  { const S0 = rtLoad(); if (Placement.on(S0)) return Placement.pick(S0, RT_LV.map((x, i) => [i, x]).slice(1)); }
  const u = Math.random(), v = Math.random();
  const off = u < 0.1 ? 150 + v * 150 : u < 0.2 ? -(150 + v * 150) : (v * 2 - 1) * 100, target = r + off;
  let lv = 1; for (let i = 1; i <= LV_MAX; i++) if (Math.abs(RT_LV[i] - target) < Math.abs(RT_LV[lv] - target)) lv = i;
  const diff = RT_LV[lv] - r;
  return { lv, or: RT_LV[lv], tag: diff > 150 ? 'up' : diff < -150 ? 'down' : 'even' };
}
function statusAtRaw(i) { const keep = rgame; rgame = null; try { return statusAt(i); } finally { rgame = keep; } }
function rtLive() { return !!(rgame && !rgame.over && !statusAtRaw(moves.length).over && !lesson && !puzzle && settings.mode === 'ai'); }
function rtClockLeft(c) {   // c: 0 Black, 1 White
  if (!rgame || !rgame.ct) return 0;
  let v = rgame.ct[c];
  if (rtLive() && !rtHold && toMoveAt(moves.length) - 1 === c) v -= Date.now() - rgame.t;
  return Math.max(0, v);
}
function fmtClock(ms) { const s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); }
setInterval(() => {
  if (!rtLive()) return;
  if (rtHold) { rgame.t = Date.now(); return; }
  const c = toMoveAt(moves.length) - 1, left = rtClockLeft(c), el = $('#clk' + (c + 1));
  if (el) { el.textContent = fmtClock(left); el.classList.toggle('low', left < 30000); }
  if (window.CountTick) { if (c + 1 === humanColor) CountTick.feed(left, 'rt' + moves.length); }
  if (left <= 0) { rgame.over = { over: true, winner: c ? P1 : P2, why: 'time' }; busyToken++; cancelWorker('ai'); thinking = 0; save(); update(false); onGameEnd(rgame.over); }
}, 250);
// the result of a finished rated game is applied once (the game id is kept in the history, so a reload never counts twice)
function rtSettle(st) {
  const R = rgame; if (!R || !st || !st.over) return null;
  if (R.done) return R.done;
  const S = rtLoad(), prev = S.hist.find(h => h.id === R.id);
  if (prev) { R.done = { old: prev.r - prev.d, now: prev.r, d: prev.d }; return R.done; }
  const sc = st.draw || !st.winner ? 0.5 : st.winner === humanColor ? 1 : 0;
  const old = S.r, pl = Placement.on(S) ? Placement.record(S, R.or, sc) : null;   // 予備選: the first 3 games set the rating
  const K = S.n < 10 ? 48 : 24, Ex = 1 / (1 + Math.pow(10, (R.or - old) / 400));
  const now = pl ? pl.r : Math.max(0, Math.round(old + K * (sc - Ex)));
  S.r = now; S.n++; if (sc === 1) S.w++; else if (sc === 0) S.l++; else S.d++;
  S.hist.push({ id: R.id, t: Date.now(), lv: R.lv, or: R.or, s: sc, d: now - old, r: now, why: st.why, pl: pl ? pl.k : undefined });
  if (S.hist.length > 100) S.hist = S.hist.slice(-100);
  rtStore(S); R.done = { old, now, d: now - old, pl }; if (pl && pl.final) Placement.reveal(S, rtRank(now)); if (!R.over) R.over = st; save();
  return R.done;
}
function rtForfeit() {
  if (!rtLive()) return null;
  busyToken++; cancelWorker('ai'); thinking = 0;
  rgame.over = { over: true, winner: humanColor === P1 ? P2 : P1, why: 'abandon' };
  const x = rtSettle(rgame.over); save();
  if (moves.length) recordGame(rgame.over);
  if (x) toast(t('rt.abandoned', { o: x.old, n: x.now, d: rtD(x.d) }), 3200);
  return x;
}
// rated games are always played with the default rules (15 geese, no retreat); RT_LV was measured on the 13 geese
function rtStart() {
  setVariant(E.DEFAULT_RULE); drawLines();   // (newGame(rated) also puts the fox first: the rated games keep the traditional order)
  if (Placement.gate(rtLoad(), rtStore, () => rtStart())) return;
  const S = rtLoad(), pk = rtPick(S.r);
  exitSpecial();
  settings.mode = 'ai';
  newGame({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), lv: pk.lv, or: pk.or, my: S.r, tag: pk.tag });
  toast(t('rt.vs', { lv: rtLvName(pk.lv), r: pk.or, tag: t('rt.' + pk.tag) }), 4000);
}
function rtStatsHtml() {
  const S = rtLoad(), h = S.hist.slice(-10).reverse();
  let html = `<div class="rt-card"><div class="rt-head"><span class="rt-lbl">${t('rt.title')}</span><b class="rt-r">R ${S.r}</b><span class="rt-rank">${rtRank(S.r)}</span>${Placement.on(S) ? Placement.badge(S) : S.n < 10 ? `<span class="rt-prov">${t('rt.prov')}</span>` : ''}</div>`;
  html += `<div class="rt-rec">${S.n ? t('rt.rec', { n: S.n, w: S.w, l: S.l, d: S.d }) : t('rt.none')}</div><div class="rt-rec">${t('ng.rules')}: ${t('rule.' + E.DEFAULT_RULE)}</div>`;
  html += Placement.note(S);
  let rsH = (window.Placement ? Placement.resetBtn({ key: RT_STORE, start: RT_START, html: rtStatsHtml, live: rtLive }) : '');
  const sp = S.hist.slice(-30);
  if (sp.length >= 2) {
    const pts = [sp[0].r - sp[0].d].concat(sp.map(x => x.r)), lo = Math.min(...pts) - 10, hi = Math.max(...pts) + 10, W = 300, H = 34;
    const y = v => (H - 3 - (v - lo) / (hi - lo) * (H - 6)).toFixed(1);
    html += `<svg class="rt-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><line x1="0" x2="${W}" y1="${y(pts[0])}" y2="${y(pts[0])}" vector-effect="non-scaling-stroke"/><polyline vector-effect="non-scaling-stroke" points="${pts.map((v, i) => (i / (pts.length - 1) * W).toFixed(1) + ',' + y(v)).join(' ')}"/></svg>`;
    html += rsH; rsH = '';   // (リセットは折れ線の右下 2026-12-10)
  }
  if (h.length) html += `<div class="rt-lbl2">${t('rt.recent')}</div><div class="rt-hist">` + h.map(x => { const c = x.s === 1 ? 'w' : x.s === 0 ? 'l' : 'd'; return `<span class="rt-chip ${c}" title="${rtLvName(x.lv)} · R${x.or}"><i>${t('rt.' + c.toUpperCase())}</i><b>${rtD(x.d)}</b></span>`; }).join('') + '</div>';
  return html + rsH + '</div>';   // (レートのリセット 2026-12-09)
}
// buttons that leave a rated game in progress ask first (the game is then lost)
const RT_GUARD = '#btnNew, #btnLesson, #btnPuzzle, #btnStart, #btnPaste';
let rtPass = false;
document.addEventListener('click', e => {
  if (rtPass || !rtLive()) return;
  const b = e.target.closest && e.target.closest(RT_GUARD); if (!b || b.disabled) return;
  if (b.id === 'btnNew') { e.preventDefault(); e.stopImmediatePropagation(); rtConfirm(() => { update(false); onGameEnd(rgame.over); }); return; }
  e.preventDefault(); e.stopImmediatePropagation();
  rtConfirm(() => { gameOverShown = true; rtPass = true; try { b.click(); } finally { rtPass = false; } });
}, true);
function rtConfirm(after) {
  $('#rtConfirmHead').textContent = t('ng.rated'); $('#rtConfirmText').textContent = t('rt.abandonQ'); $('#rtConfirmYes').textContent = t('rt.abandonYes');
  showOverlay('#rtConfirm');
  $('#rtConfirmYes').onclick = () => { hideOverlay('#rtConfirm'); const x = rtForfeit(); renderInfo(); if (x) after(); };
}

// ====================================================================== lessons (20 points per problem, 75 to pass)
let LESSONS = null;
const lessonsReady = fetch('lessons.json?v=6').then(r => r.json()).then(d => (LESSONS = d)).catch(() => null);
const LS_STORE = STORE + '-lessons', PZ_STORE = STORE + '-puzzles';
function lsProgress() { try { return JSON.parse(localStorage.getItem(LS_STORE) || '{}'); } catch (e) { return {}; } }
function pzProgress() { let pr; try { pr = JSON.parse(localStorage.getItem(PZ_STORE) || '{}') || {}; } catch (e) { return {}; } return pzMigrate(pr); }
let introIdx = 0;
let savedGame = null;
function stashGame() { if (!lesson && !puzzle) savedGame = { moves, cur, evals: evals.slice(), humanColor, first: gfirst, quiet: gq }; }
function exitSpecial() {
  if (window.SeqPrac) SeqPrac.stop();
  if (!lesson && !puzzle) return;
  lesson = null; puzzle = null; lessonMarks = []; labelList = null;
  document.body.classList.remove('in-lesson', 'in-puzzle');
  if (gv !== settings.rule) { setVariant(settings.rule); drawLines(); }
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); thinking = 0; animating = false;
  startSpec = null;
  if (savedGame) { setFirst(savedGame.first); setQuietG(savedGame.quiet); moves = savedGame.moves; cur = savedGame.cur; evals = savedGame.evals; humanColor = savedGame.humanColor; savedGame = null; }
  else { moves = []; cur = 0; evals = []; setQuietG(settings.quiet); }
  reviewing = cur !== moves.length; hintList = null;
  gameOverShown = gameOver(moves.length);
}
function quitSpecial() { exitSpecial(); update(false); afterPosition(); }
function showLessonView(v) { ['lessonListView', 'lessonIntroView', 'lessonDoneView'].forEach(id => $('#' + id).classList.toggle('hidden', id !== v)); if (v === 'lessonDoneView') lsDoneLabel(); }
// lesson list (same layout as Gomoku / Morris): a tab per course, a banner, cards with a board picture and a short explanation
const LS_ICON = {
  basics: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#efe5cf" stroke="#8f8166" stroke-width="1.5"/><circle cx="12" cy="12" r="5" fill="none" stroke="#b9ab8e" stroke-width="1.2"/></svg>',
  tactics: '<svg viewBox="0 0 24 24"><circle cx="7" cy="16" r="5" fill="#3b302b" stroke="#0d0a09"/><circle cx="17" cy="8" r="5" fill="#efe5cf" stroke="#8f8166"/><path d="M4 21 20 3" stroke="#ffe9a8" stroke-width="2" stroke-linecap="round"/></svg>',
  endgame: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8" fill="#3b302b" stroke="#0d0a09"/><path d="M6 15 7 8l3 3 2-4 2 4 3-3 1 7z" fill="#f2d27a" stroke="#7a5a1c" stroke-width=".8"/></svg>',
  strategy: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" fill="#d3be93"/><path d="M3 3h6v6H3zM15 3h6v6h-6zM9 9h6v6H9zM3 15h6v6H3zM15 15h6v6h-6z" fill="#2c5440"/></svg>',
};
const lsIcon = k => `<span class="ic sv">${LS_ICON[k] || '●'}</span>`;
const plainText = html => String(html || '').replace(/<br\s*\/?>|<\/p>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const lxBar = (p, cls) => `<span class="lx-bar ${cls || ''}"><i style="width:${Math.round(Math.max(0, Math.min(1, p)) * 100)}%"></i></span>`;
const lxSt = (r, okTxt) => r ? (r[okTxt ? 'pass' : 'clear'] ? `<span class="lx-st ok">✓ ${okTxt ? '' : t('ls.clear') + ' '}${t('u.pt', { n: r.best })}</span>` : `<span class="lx-st">${t('u.pt', { n: r.best })}</span>`) : `<span class="lx-st new">${t('ls.notyet')}</span>`;
function diagSVG(d, cls, crop) {
  const marks = {}; for (const [n, k] of d.marks || []) marks[n - 1] = k;
  return miniSVG(d.s || specOf(d), { cls, marks, arrows: (d.arrows || []).map(a => a.map(x => x - 1)), flip: !!d.flip });
}
function lessonThumb(s) {
  const d = s.diagram;
  if (d) return diagSVG(d, 'lxb');
  const P = s.problems[0]; return P && P.s ? miniSVG(P.s, { cls: 'lxb', crop: cropOf(P.s) }) : '';
}
const pzThumbSVG = (T, j, P) => miniSVG(P.s, { cls: 'lxb', crop: cropOf(P.s) });
const lsCourseSel = {};
async function openLessons(v, course) {
  const d = await lessonsReady; selTab('lesson');
  if (!d) { toast(t('ls.fail')); return; }
  openChoiceIdx = -1; $('#btnLessonStart').classList.remove('hidden');
  $('#lsListTitle').textContent = t('ls.title'); $('#lsListDesc').textContent = t('ls.desc');
  const pr = lsProgress(), cOf = s => s.course || 'tactics', courses = [...new Set(LESSONS.steps.map(cOf))];
  const stat = c => { const st = LESSONS.steps.filter(s => cOf(s) === c); return { n: st.length, ok: st.filter(s => { const r = pr[s.id]; return r && r.clear; }).length }; };
  if (course) lsCourseSel.c = course;
  let c = lsCourseSel.c;
  if (!courses.includes(c)) c = lsCourseSel.c = courses.find(k => { const q = stat(k); return q.ok < q.n; }) || courses[0];
  const q = stat(c);
  const cards = LESSONS.steps.map((s, i) => {
    if (cOf(s) !== c) return '';
    const r = pr[s.id];
    return `<button class="lx-card${r && r.clear ? ' clear' : ''}" data-i="${i}"><span class="lx-th">${lessonThumb(s)}</span><span class="lx-tx">` +
      `<span class="lx-top"><span class="lx-no">STEP ${stepNo(i)}</span>${lxSt(r)}</span><b class="lx-t">${t('ls.' + s.id + '.title')}</b><small class="lx-sub">${t('ls.' + s.id + '.sub')}</small>` +
      `<span class="lx-desc">${plainText(t('ls.' + s.id + '.intro'))}</span>${lxBar(r ? r.best / 100 : 0, r && r.clear ? 'ok' : '')}</span></button>`;
  }).join('');
  $('#lessonList').innerHTML = `<div class="lx">` +
    `<div class="lx-tabs">${courses.map(k => { const z = stat(k); return `<button data-course="${k}" class="${k === c ? 'sel' : ''}">${lsIcon(k)}<span class="nm">${t('course.' + k)}</span><span class="ct${z.ok === z.n ? ' ok' : ''}">${z.ok}/${z.n}</span></button>`; }).join('')}</div>` +
    `<div class="lx-banner">${lsIcon(c)}<span class="tx"><b>${t('course.' + c)}</b><small>${t('course.' + c + '.sub')}</small></span><span class="pg">${t('lx.cleared', { a: q.ok, b: q.n })}${lxBar(q.ok / q.n, 'ok')}</span></div>` +
    `<div class="lx-grid">${cards}</div></div>`;
  showLessonView('lessonListView'); showOverlay('#lessonOverlay');
}
$('#lessonList').onclick = e => {
  const tb = e.target.closest('[data-course],[data-grp]'); if (tb) { if (tb.dataset.course) openLessons(null, tb.dataset.course); else openOpenings(tb.dataset.grp); return; }
  const b = e.target.closest('.lx-card[data-i]'); if (b) openIntro(+b.dataset.i);
};
function stepNo(i) { const c = LESSONS.steps[i].course || 'tactics'; let n = 0; for (let k = 0; k <= i; k++) if ((LESSONS.steps[k].course || 'tactics') === c) n++; return n; }
function openIntro(i) {
  introIdx = i; openChoiceIdx = -1; $('#btnLessonStart').classList.remove('hidden'); const s = LESSONS.steps[i];
  const step = t('course.' + (s.course || 'tactics')) + ' · STEP ' + stepNo(i), title = t('ls.' + s.id + '.title'), fig = s.diagram ? diagSVG(s.diagram, 'mini') : lessonThumb(s);   // (no diagram: the first problem's position)
  $('#liStep').textContent = step; $('#liTitle').textContent = title;
  // the common lesson page (shared/luxintro.js, 2026-11-11): board · facts · goal · how to think · trivia — as much as shogi's page
  if (window.LuxIntro) {
    LuxIntro.load('lux.json?v=2').then(X => {
      if (introIdx !== i || openChoiceIdx >= 0) return;
      const U = LL(X.ui || {}) || {}, x = (X.lessons || {})[s.id] || {}, H = k => LuxIntro.head(k, LANG), n = (s.problems || []).length;
      const gk = 'ls.' + s.id + '.goal', goal = t(gk) !== gk ? t(gk) : '', tr = LL(x.trivia);
      LuxIntro.lesson({ step, title, fig, cap: U.figL, chips: [[U.kind, (U.probs || '').replace('{n}', n)], [U.pass, U.passPts]],
        secs: [goal && { h: H('goal'), html: goal }, { h: H('think'), html: t('ls.' + s.id + '.intro') }, tr && { h: H('trivia'), html: tr, cls: 'lx-trivia' }].filter(Boolean) });
    });
    showLessonView('lessonIntroView'); return;
  }
  $('#liBody').innerHTML = fig + t('ls.' + s.id + '.intro');
  showLessonView('lessonIntroView');
}
$('#btnLessonBack').onclick = () => openChoiceIdx >= 0 ? openOpenings(OPEN.sets[openChoiceIdx] && OPEN.sets[openChoiceIdx].grp) : openLessons(null, LESSONS.steps[introIdx] && (LESSONS.steps[introIdx].course || 'tactics'));
$('#btnLessonClose').onclick = () => hideOverlay('#lessonOverlay');
$('#btnLessonStart').onclick = () => startLesson(introIdx);
// finished screen: 「レッスンに戻る」/「定跡に戻る」 ends the lesson and reopens the list it came from, on its tab, scrolled to the item
const lsDoneSrc = () => !lesson || !lesson.virt ? 'lesson' : lesson.virt.id === 'mk' ? 'game' : 'open';
function lsDoneLabel() { const b = $('#btnLessonQuit2'), k = { lesson: 'ls.toList', open: 'ls.toOpen', game: 'ls.toGame' }[lsDoneSrc()]; b.dataset.i18n = k; b.textContent = t(k); }
function lsReveal(sel) { const el = $('#lessonList').querySelector(sel); if (el) el.scrollIntoView({ block: 'center' }); }
$('#btnLessonQuit2').onclick = async () => {
  const L = lesson, src = lsDoneSrc();
  if (src === 'game') { hideOverlay('#lessonOverlay'); quitSpecial(); return; }
  quitSpecial();
  if (src === 'open') { await openOpenings(OPEN.sets[L.gi] && OPEN.sets[L.gi].grp); lsReveal(`[data-o="${L.gi}"]`); }
  else { const st = L && LESSONS.steps[L.step]; await openLessons(null, st && (st.course || 'tactics')); if (L) lsReveal(`[data-i="${L.step}"]`); }
};
$('#btnLessonRetry').onclick = () => { if (lesson && lesson.virt) startPractice(lesson.gi); else startLesson(lesson ? lesson.step : introIdx); };
$('#btnLessonNextStep').onclick = () => { const n = (lesson ? lesson.step : introIdx) + 1; if (n < LESSONS.steps.length) openIntro(n); else { hideOverlay('#lessonOverlay'); quitSpecial(); } };
function enterSpecial(spec) {
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); thinking = 0; animating = false; stopPlay();
  { const rl = spec && spec.rule || 'g13'; /* (content without a rule is the old 13-geese content) */ if (gv !== rl) { gv = rl; E.setRule(rl); drawLines(); } }
  setQuietG(E.DEFAULT_QUIET);   // (lessons and puzzles: the default limit)
  startSpec = spec;
  moves = []; cur = 0; reviewing = false; hintList = null; lessonMarks = []; labelList = null; evals = [];
}
function startLesson(step) {
  hideOverlay('#lessonOverlay');
  stashGame(); puzzle = null; document.body.classList.remove('in-puzzle');
  lesson = { step, i: 0, results: [], answered: false, hinted: false };
  document.body.classList.add('in-lesson');
  const R = LESSONS.steps[step].ramp;
  if (R && R.length) { lesson.ramp = R; lesson.ri = 0; loadRamp(); return; }
  loadLessonProblem();
}
// ---- warm-up ramp before a lesson's scored problems (lessons.json step.ramp, built by tools/ramps.js; not scored)
//   explain: read-only position + the idea as arrows (seq) + marks + a short explanation (次へ)
//   try: a guided position, any move in ok is right; hints go concept → where to look → the answer
const RU = (k, v) => { let x = LL(LESSONS.rampUi && LESSONS.rampUi[k]) || ''; if (v) x = x.replace(/\{(\w+)\}/g, (_, y) => v[y] !== undefined ? v[y] : ''); return x; };
const rampItem = () => lesson.ramp[lesson.ri];
const rampByName = (pos, s) => pos.moves().find(m => E.name(pos, m) === s);
function rampMarks(it) {
  const out = [];
  if (it.seq) { let p = E.Pos.from(it.s); it.seq.forEach((nm, k) => { const m = rampByName(p, nm); if (!m) return; out.push({ arrow: E.path(p, m), cls: k % 2 ? 'ng' : 'ok' }); p = p.clone().play(m); }); }
  for (const [q, c] of it.marks || []) out.push({ at: q - 1, cls: c });
  return out;
}
function loadRamp() {
  const it = rampItem();
  lesson.me = it.s.side;
  enterSpecial(it.s);
  lesson.rh = 0; lesson.rok = false; lesson.answered = it.k === 'explain';
  lessonMarks = it.k === 'explain' ? rampMarks(it) : [];
  update(false); renderLessonCard();
  $('#lsFb').innerHTML = it.k === 'explain' ? '' : `<small style="color:var(--dim)">${RU('note')}</small>`;
}
function renderRampCard() {
  const it = rampItem(), n = lesson.ramp.length, last = lesson.ri + 1 >= n;
  $('#lsStep').textContent = RU('step', { i: lesson.ri + 1, n });
  $('#lsTitle').textContent = t('ls.' + curStep().id + '.title');
  const skip = `<button type="button" class="ls-skip" style="margin-top:6px;font-size:12px;background:none;border:0;color:var(--dim);text-decoration:underline;cursor:pointer;padding:0">${RU('skip')} »</button>`;
  $('#lsPrompt').innerHTML = it.k === 'explain'
    ? `<div class="ls-goal"><span>💡</span><span><b>${LL(it.t)}</b></span></div><div class="ls-explain">${LL(it.body)}</div>${skip}`
    : `<div class="ls-goal"><span class="pdisc p${lesson.me}"></span><span>${t('ls.turn', { c: pname(lesson.me) })} ${LL(it.g)}</span></div>${skip}`;
  const sk = $('#lsPrompt').querySelector('.ls-skip'); if (sk) sk.onclick = rampDone;
  $('#lsDots').innerHTML = lesson.ramp.map((_, i) => `<i class="${i < lesson.ri ? 'ok' : ''} ${i === lesson.ri ? 'cur' : ''}"></i>`).join('');
  $('#lsHint').textContent = t('ls.hint'); $('#lsHint').disabled = it.k === 'explain' || lesson.answered;
  $('#lsNext').textContent = last ? RU('main') : RU('next');
  $('#lsNext').disabled = !(it.k === 'explain' || lesson.rok);
}
function rampDone() { if (!lesson || !lesson.ramp) return; lesson.ramp = null; lesson.i = 0; lesson.results = []; loadLessonProblem(); }
function rampHint() {
  const it = rampItem(); if (it.k !== 'try' || lesson.answered) return;
  lesson.rh = Math.min(3, lesson.rh + 1);
  const pos = E.Pos.from(it.s), best = rampByName(pos, it.ok[0]);
  if (lesson.rh === 1) { $('#lsFb').innerHTML = LL(it.h); lessonMarks = []; }
  else if (lesson.rh === 2) { $('#lsFb').innerHTML = LL(it.h) + '<br>' + RU('look'); lessonMarks = (it.look || []).map(q => ({ at: q - 1, cls: 'ok' })); }
  else { $('#lsFb').innerHTML = RU('ans', { m: it.ok[0] }); lessonMarks = []; markMove(pos, best, 'ok'); }
  renderFx();
}
function rampMove(m) {
  const L = lesson, it = rampItem(), ri = L.ri, pos0 = posAt(0).pos;
  if (L.answered) return;
  L.answered = true;
  const good = it.ok.includes(E.name(pos0, m));
  $('#lsFb').innerHTML = good ? `<b class="ok">✓</b> ${LL(it.y)}` : `<b class="ng">✗</b> ${RU('ng')}`;
  L.rok = good; playChime(good); lessonMarks = []; playMove2(m); renderLessonCard();
  if (good) return;
  const tok = busyToken;
  setTimeout(() => {
    if (lesson !== L || !L.ramp || L.ri !== ri || tok !== busyToken) return;
    moves = []; cur = 0; sel = null; L.answered = false; update(false); renderLessonCard();
  }, moveDur(m, pos0) + 1100);
}
const curStep = () => lesson.virt || LESSONS.steps[lesson.step];
function lessonProblem() { return curStep().problems[lesson.i]; }
function loadLessonProblem() {
  if (window.SeqPrac) SeqPrac.stop();
  const P = lessonProblem();
  lesson.me = P.s.side;
  enterSpecial(P.s);
  lesson.answered = false; lesson.hinted = false;
  update(false); renderLessonCard();
  $('#lsFb').innerHTML = '';
  if (lesson.virt && lesson.virt.id !== 'mk' && window.seqGameStart && !lesson.ramp) seqGameStart(lessonProblem(), window.SEQ_CFG);   // opening practice: 3 moves in a row (shared/seqgame.js)
}
function renderLessonCard() {
  if (lesson && lesson.ramp) return renderRampCard();
  const s = curStep(), n = s.problems.length, P = lessonProblem();
  $('#lsStep').textContent = lesson.virt ? t('op.practiceStep', { i: lesson.i + 1, n }) : t('ls.stepq', { s: stepNo(lesson.step), i: lesson.i + 1, n });
  $('#lsTitle').textContent = lesson.virt ? LL(s.title) : t('ls.' + s.id + '.title');
  const me = P.s.side;
  $('#lsPrompt').innerHTML = `<div class="ls-goal"><span class="pdisc p${me}"></span><span>${t('ls.turn', { c: pname(me) })} ${lesson.virt ? t('op.goal') : t('ls.' + s.id + '.goal')}</span></div>`;
  $('#lsHint').textContent = t('ls.hint');
  $('#lsDots').innerHTML = s.problems.map((_, i) => { const r = lesson.results[i]; return `<i class="${r === undefined ? '' : r >= 16 ? 'ok' : r >= 10 ? 'mid' : 'ng'} ${i === lesson.i ? 'cur' : ''}"></i>`; }).join('');
  $('#lsNext').textContent = lesson.i + 1 < n ? t('ls.next') : t('ls.result');
  $('#lsNext').disabled = !lesson.answered;
  $('#lsHint').disabled = lesson.answered;
}
function problemPoints(P, m) {
  if (P.ok) return P.ok.includes(m) ? 20 : 0;
  const val = new Map(P.sc), best = Math.max(...P.sc.map(e => e[1])), mine = val.has(m) ? val.get(m) : -WIN;
  if (mine >= best - 6 && !(best > WINT && mine < best)) return 20;
  if (best > WINT && mine > WINT) return 16;          // a slower forced win
  if (best > WINT && mine <= WINT) return mine > -WINT && mine >= 150 ? 8 : mine > -60 ? 4 : 0;
  if (mine < -WINT && best >= -WINT) return 0;
  const loss = sOfV(best) - sOfV(mine);
  return Math.max(0, Math.round(20 * (1 - loss / 0.5)));
}
function markMove(pos, mm, cls) { const pth = E.path(pos, mm); if (pth.length > 1) lessonMarks.push({ arrow: pth, cls }); lessonMarks.push({ at: mTo(mm), cls }); }
// a solved problem moves on to the next one by itself after a short success beat (shared/cardbar.js; any tap cancels it).
// The last problem of a lesson / drill keeps the usual 結果 button.
function lsAuto(good, ms) {
  const L = lesson; if (!good || !L || L.study || !window.CardBar || !CardBar.autoNext) return;
  const i = L.i; if (i + 1 >= curStep().problems.length) return;
  CardBar.autoNext({ ms: Math.max(1300, ms || 0), ok: () => lesson === L && L.i === i && L.answered });
}
function lessonAnswer(m) {
  if (window.SeqPrac && SeqPrac.active()) { SeqPrac.move(String(m)); return; }
  if (lesson.ramp) return rampMove(m);
  const P = lessonProblem(), s = curStep(), pos0 = posAt(0).pos;
  lesson.answered = true;
  const pts = problemPoints(P, m);
  if (P.ok) return okAnswer(P, s, m, pts);
  lesson.results[lesson.i] = pts;
  renderLessonCard();
  const best = P.best, lbl = pts === 20 ? 'fb.perfect' : pts >= 16 ? 'fb.good' : pts >= 10 ? 'fb.ng' : 'fb.bad';
  let fb = `<span class="pts ${pts >= 16 ? 'ok' : pts >= 10 ? 'mid' : 'ng'}">+${t('u.pt', { n: pts })}</span> <b class="${pts >= 16 ? 'ok' : 'ng'}">${t(lbl)}</b> `;
  fb += lesson.virt ? t('op.why', { m: mvIn(pos0, best) }) : t('ls.' + s.id + '.why', { m: mvIn(pos0, best), x: mvIn(pos0, m) });
  const val = new Map(P.sc), fmt = v => valLabel(v).big + (valLabel(v).small ? ' ' + valLabel(v).small : '');
  fb += `<br><small style="color:var(--dim)">${t('fb.values', { a: fmt(val.has(m) ? val.get(m) : -WIN), b: fmt(val.get(best)) })}</small>`;
  $('#lsFb').innerHTML = fb;
  playChime(pts >= 16);
  playMove2(m);
  lsAuto(pts >= 16, moveDur(m, pos0) + 1100);
  const tok = busyToken;
  setTimeout(() => {
    if (!lesson || tok !== busyToken) return;
    // back to the problem: the answer (gold), your move (red) and the value of each landing square
    moves = []; cur = 0; sel = null; lessonMarks = [];
    markMove(pos0, best, 'ok'); if (m !== best) markMove(pos0, m, 'ng');
    const g = new Map(); for (const [mm, v] of P.sc) { const k = mTo(mm); if (!g.has(k) || v > g.get(k)) g.set(k, v); }
    const bv = Math.max(...g.values());
    labelList = [...g].map(([at, v]) => { const L = valLabel(v); return { at, big: L.big, small: L.small, cls: L.cls + (v === bv ? ' best' : '') }; });
    update(false);
  }, moveDur(m, pos0) + 700);
}
// the fox lessons (2026-11-24 担当C): the words name what the move does on the board (foxgeese/ls-facts.js; every legal move is checked by
// tools/lesson-verify-foxgeese.js) — a step takes nothing, a jump stopped early, the geese's reply that covers, the geese attacked at once
const LF_KEY = { take: 'lf.take', step: 'lf.step', most: 'lf.most', stop: 'lf.stop', other: 'lf.other', fork: 'lf.fork', t0: 'lf.t0', t1: 'lf.t1', tdef: 'lf.tdef', trap: 'lf.trap' };
const LG_KEY = { safeF: 'lf.safeF', safeA: 'lf.safeA', trap: 'lf.gtrap', net: 'lf.net', jself: 'lf.jself', jopen: 'lf.jopen', jstill: 'lf.jstill', free: 'lf.free', freeO: 'lf.freeO', wide: 'lf.wide', hole: 'lf.hole', reach0: 'lf.reach0' };
function lfText(s, P, m) {
  if (window.FoxLsFacts && /^g_(safe|trap|net)$/.test(s.id)) {   // the geese lessons (2026-11-24 23:32 担当C): {r} the fox's reply, {n} the geese it takes, {e} its points
    const pos0 = E.Pos.from(P.s), best = P.ok.includes(m) ? m : P.best, f = FoxLsFacts.fact(E, s.id, P.s, m), k = LG_KEY[f.k]; if (!k) return null;
    return t(k, { m: mvIn(pos0, best), x: mvIn(pos0, m), r: f.r != null ? mvIn(pos0.clone().play(m), f.r) : '', n: f.n, e: f.e });
  }
  if (!window.FoxLsFacts || !/^f_(jump|double|fork)$/.test(s.id)) return null;
  const pos0 = E.Pos.from(P.s), best = P.ok.includes(m) ? m : P.best, f = FoxLsFacts.fact(E, s.id, P.s, m), fb = FoxLsFacts.fact(E, s.id, P.s, best);
  const k = f.k === 'step' && s.id === 'f_double' ? 'lf.stepD' : LF_KEY[f.k]; if (!k) return null;
  return t(k, { m: mvIn(pos0, best), x: mvIn(pos0, m), r: f.r != null ? mvIn(pos0.clone().play(m), f.r) : '', n: f.k === 'most' ? f.n : fb.n != null ? fb.n : f.n, c: f.k === 'tdef' ? f.t : f.c, t: fb.t });
}
function lfHint(s, P) {   // the geese the step's hint talks about (never the answer itself)
  if (window.FoxLsFacts && /^g_(safe|trap|net)$/.test(s.id)) return FoxLsFacts.hintPts(E, s.id, P.s);   // (the geese lessons: the attacked goose / the fox's points)
  if (!window.FoxLsFacts || !/^f_(jump|double|fork)$/.test(s.id)) return null;
  const pos = E.Pos.from(P.s);
  if (s.id === 'f_jump') return E.NBR[pos.fox].filter(([x]) => pos.sq[x] === E.P2).map(([x]) => x);
  if (s.id === 'f_double') return FoxLsFacts.aimed(E, pos);
  return FoxLsFacts.aimed(E, pos.clone().play(P.best));
}
function okAnswer(P, s, m, pts) {
  const pos0 = posAt(0).pos;
  lesson.results[lesson.i] = pts; renderLessonCard();
  const best = P.ok.includes(m) ? m : P.best, lf = lfText(s, P, m);
  $('#lsFb').innerHTML = `<span class="pts ${pts ? 'ok' : 'ng'}">+${t('u.pt', { n: pts })}</span> <b class="${pts ? 'ok' : 'ng'}">${t(pts ? 'fb.perfect' : 'fb.bad')}</b> ` + (lf || (pts ? t('ls.' + s.id + '.why', { m: mvIn(pos0, m) }) : t('ls.' + s.id + '.ng', { m: mvIn(pos0, best), x: mvIn(pos0, m) })));
  playChime(!!pts); playMove2(m);
  lsAuto(!!pts, moveDur(m, pos0) + 1100);
  const tok = busyToken;
  setTimeout(() => {
    if (!lesson || tok !== busyToken) return;
    moves = []; cur = 0; sel = null; lessonMarks = [];
    markMove(pos0, best, 'ok'); if (!pts) markMove(pos0, m, 'ng');
    update(false);
  }, moveDur(m, pos0) + 700);
}
$('#lsHint').onclick = () => {
  if (lesson && lesson.ramp) { rampHint(); return; }
  if (lesson && lesson.study) { if (lesson.i > 0) { lesson.i--; showStudy(false); } return; }
  if (!lesson || lesson.answered) return;
  lesson.hinted = true;
  const s = curStep(), P = lessonProblem();
  lessonMarks = [];
  const good = P.ok || [P.best], lh = lfHint(s, P);
  if (lh) for (const q of lh) lessonMarks.push({ at: q, cls: 'ok' });   // (the fox lessons: the geese to look at, not the fox — there is one fox)
  else for (const f of new Set(good.map(mFrom))) lessonMarks.push({ at: f, cls: 'ok' });
  $('#lsFb').innerHTML = lesson.virt ? t('op.hint') : t('ls.' + s.id + '.hint');
  renderFx();
};
$('#lsNext').onclick = () => {
  if (lesson && lesson.ramp) { if (!(rampItem().k === 'explain' || lesson.rok)) return; if (lesson.ri + 1 < lesson.ramp.length) { lesson.ri++; loadRamp(); } else rampDone(); return; }
  if (lesson && lesson.study) { if (lesson.i < lesson.g.study.line.length) { lesson.i++; showStudy(true); } else startPractice(lesson.gi); return; }
  if (!lesson || !lesson.answered) return;
  const s = curStep();
  if (lesson.i + 1 < s.problems.length) { lesson.i++; loadLessonProblem(); return; }
  const n = lesson.results.reduce((a, b) => a + b, 0), pass = n >= 75;
  const score = `<div class="ld-score ${pass ? 'ok' : 'ng'}">${t('u.pt', { n })}<small> / ${s.problems.length * 20}</small></div>` + lesson.results.map((x, k) => `${k + 1}: ${t('u.pt', { n: x })}`).join('　') + (pass ? '' : `<br>${t('ls.needPass')}`);
  if (lesson.virt) {
    const op = opProg(), old = op[s.id] || { best: 0, pass: false }; op[s.id] = { best: Math.max(old.best, n), pass: old.pass || pass };
    try { localStorage.setItem(OP_STORE, JSON.stringify(op)); } catch (e) {}
    $('#ldTitle').textContent = t(pass ? 'op.pass' : n + 20 >= 75 ? 'ls.failed' : 'ls.failedFar');
    $('#ldSub').innerHTML = score;
    $('#btnLessonNextStep').classList.add('hidden');
    showLessonView('lessonDoneView'); showOverlay('#lessonOverlay');
    if (pass) confetti();
    return;
  }
  const pr = lsProgress(), old = pr[s.id] || { best: 0, clear: false };
  pr[s.id] = { best: Math.max(old.best, n), clear: old.clear || pass };
  try { localStorage.setItem(LS_STORE, JSON.stringify(pr)); } catch (e) {}
  $('#ldTitle').textContent = t(pass ? 'ls.passed' : n + 20 >= 75 ? 'ls.failed' : 'ls.failedFar');
  $('#ldSub').innerHTML = score;
  $('#btnLessonNextStep').classList.toggle('hidden', lesson.step + 1 >= LESSONS.steps.length);
  const nx = LESSONS.steps[lesson.step + 1];
  if (pass && s.course === 'basics' && !(nx && nx.course === 'basics')) $('#ldSub').innerHTML += `<p class="ls-grad">${t('course.graduate')}</p>`;
  showLessonView('lessonDoneView'); showOverlay('#lessonOverlay');
  if (pass) confetti();
};
$('#lsQuit').onclick = () => quitSpecial();
$('#lsList').onclick = () => { if (!lesson) return; if (lesson.study || lesson.virt) openOpenings(); else openLessons(null, LESSONS && LESSONS.steps[lesson.step] && (LESSONS.steps[lesson.step].course || 'tactics')); };

// ====================================================================== openings (famous lines, studied move by move, then practice)
let OPEN = null, openChoiceIdx = -1;
const openReady = Promise.resolve(null);   // Kōnane has no recorded opening theory to teach (the lists show no 定跡 tab)
const OP_STORE = STORE + '-open';
function opProg() { try { return JSON.parse(localStorage.getItem(OP_STORE) || '{}'); } catch (e) { return {}; } }
const LL = o => o ? (o[LANG] !== undefined ? o[LANG] : o.en !== undefined ? o.en : o.ja) : '';
const opShort = g => g.short ? LL(g.short) : t('op.' + g.id + '.short');
const opIntro = g => g.intro ? LL(g.intro) : String(t('op.' + g.id + '.intro')).split('\n');
let opGrpSel = '';
function lineSpec(line) { const keep = E.rule; E.setRule('g13'); const sp = E.replay(null, line).pos.spec(); E.setRule(keep); return sp; }
function opThumb(g) {
  const k = g.show || 3, pre = g.study.line.slice(0, k), key = pre[pre.length - 1];
  return miniSVG(lineSpec(pre), { cls: 'lxb', last: key !== undefined ? mTo(key) : -1 });
}
async function openOpenings(grp) {
  await openReady; selTab('open');
  if (!OPEN) { toast(t('ls.fail')); return; }
  $('#lsListTitle').textContent = t('op.title'); $('#lsListDesc').textContent = t('op.desc');
  const pr = opProg(), grps = [...new Set(OPEN.sets.map(g => g.grp))];
  if (grp) opGrpSel = grp; if (!grps.includes(opGrpSel)) opGrpSel = grps[0];
  const G0 = opGrpSel, stat = k => { const L = OPEN.sets.filter(g => g.grp === k); return { n: L.length, ok: L.filter(g => pr[g.id] && pr[g.id].pass).length }; }, q = stat(G0);
  const icon = k => `<span class="ic"><span class="pdisc p1"></span></span>`;
  const cards = OPEN.sets.map((g, i) => {
    if (g.grp !== G0) return '';
    const r = pr[g.id];
    return `<button class="lx-card${r && r.pass ? ' clear' : ''}" data-o="${i}"><span class="lx-th">${opThumb(g)}</span><span class="lx-tx">` +
      `<span class="lx-top"><span class="lx-no">${g.moves}</span>${LANG !== 'en' ? `<span class="lx-bd b1">${LL(g.label)}</span>` : ''}${lxSt(r, true)}</span>` +
      `<b class="lx-t">${LL(g.title)}</b><small class="lx-sub">${opShort(g)}</small><span class="lx-desc">${plainText(opIntro(g)[0])}</span>${lxBar(r ? r.best / 100 : 0, r && r.pass ? 'ok' : '')}</span></button>`;
  }).join('');
  $('#lessonList').innerHTML = `<div class="lx">` +
    `<div class="lx-tabs">${grps.map(k => { const z = stat(k); return `<button data-grp="${k}" class="${k === G0 ? 'sel' : ''}">${icon(k)}<span class="nm">${t('op.grp.' + k)}</span><span class="ct${z.ok === z.n ? ' ok' : ''}">${z.ok}/${z.n}</span></button>`; }).join('')}</div>` +
    `<div class="lx-banner">${icon(G0)}<span class="tx"><b>${t('op.grp.' + G0)}</b><small>${t('op.grp.' + G0 + '.sub')}</small></span><span class="pg">${t('lx.cleared', { a: q.ok, b: q.n })}${lxBar(q.ok / q.n, 'ok')}</span></div>` +
    `<div class="lx-grid">${cards}</div><p class="lx-credit">${t('op.credit')}</p></div>`;
  showLessonView('lessonListView'); showOverlay('#lessonOverlay');
}
$('#lessonList').addEventListener('click', e => { const b = e.target.closest('.lx-card[data-o]'); if (b) openOpeningChoice(+b.dataset.o); });
function openOpeningChoice(i) {
  openChoiceIdx = i; const g = OPEN.sets[i], pre = g.study.line.slice(0, g.show || 3), last = pre[pre.length - 1];
  $('#liStep').textContent = t('op.title') + ' · ' + g.moves;
  $('#liTitle').textContent = LL(g.title);
  if (window.LuxIntro) {   // the common opening page (shared/luxintro.js, 2026-11-11): board · lead · the two ways in · history (with trivia)
    const fig = miniSVG(lineSpec(pre), { last: last !== undefined ? mTo(last) : -1 });
    LuxIntro.load('lux.json?v=2').then(X => {
      if (openChoiceIdx !== i) return;
      const U = LL(X.ui || {}) || {}, x = (X.openings || {})[g.id] || {};
      LuxIntro.opening({ step: $('#liStep').textContent, title: LL(g.title), fig, cap: U.figO, lead: opIntro(g),
        choices: [{ ic: '📖', b: t('op.study'), small: t('op.studyDesc', { n: g.study.line.length }), attrs: 'data-study="1"' }, { ic: '✎', b: t('op.practice'), small: t('op.practiceDesc'), attrs: 'data-practice="1"' }],
        secs: [LL(x.hist) && { h: LuxIntro.head('hist', LANG), html: [LL(x.hist), LL(x.trivia)].filter(Boolean) }].filter(Boolean) });
    });
    $('#btnLessonStart').classList.add('hidden');
    showLessonView('lessonIntroView'); showOverlay('#lessonOverlay'); return;
  }
  $('#liBody').innerHTML = miniSVG(lineSpec(pre), { last: last !== undefined ? mTo(last) : -1 }) + opIntro(g).map(x => `<p>${x}</p>`).join('') +
    `<div class="op-choice"><button class="lesson-item" data-study="1"><span class="no">📖</span><span class="tx"><b>${t('op.study')}</b><small>${t('op.studyDesc', { n: g.study.line.length })}</small></span></button>` +
    `<button class="lesson-item" data-practice="1"><span class="no">✎</span><span class="tx"><b>${t('op.practice')}</b><small>${t('op.practiceDesc')}</small></span></button></div>`;
  $('#btnLessonStart').classList.add('hidden');
  showLessonView('lessonIntroView'); showOverlay('#lessonOverlay');
}
$('#liBody').addEventListener('click', e => {
  const b = e.target.closest('.lesson-item'); if (!b || openChoiceIdx < 0) return;
  hideOverlay('#lessonOverlay');
  if (b.dataset.study) startStudy(openChoiceIdx); else startPractice(openChoiceIdx);
});
function startStudy(gi) {
  const g = OPEN.sets[gi];
  stashGame(); puzzle = null; document.body.classList.remove('in-puzzle');
  lesson = { study: true, gi, g, i: 0, results: [], answered: true, me: g.side };
  document.body.classList.add('in-lesson');
  enterSpecial(null);
  showStudy(false);
}
function showStudy(anim) {
  const L = lesson, g = L.g, st = g.study, i = L.i, N = st.line.length;
  moves = st.line.slice(0, i); cur = i; lessonMarks = []; labelList = null; hintList = null;
  update(anim);
  $('#lsStep').textContent = `${t('op.study')} · ${i}/${N}`;
  $('#lsTitle').textContent = LL(g.title);
  $('#lsDots').innerHTML = `<span class="study-bar"><span style="width:${Math.round(i * 100 / N)}%"></span></span>`;
  let pr, fb = '';
  if (i === 0) { pr = t('op.studyStart'); fb = opIntro(g).join('<br>'); }
  else {
    const side = (i - 1) % 2 ? P2 : P1;
    pr = `<span class="pdisc p${side}"></span><b style="font-size:16px"><bdi>${Math.floor((i - 1) / 2) + 1}${side === P1 ? '.' : '...'} ${mvAt(i - 1)}</bdi></b>`;
    const note = st.notes && st.notes[i - 1]; fb = note ? LL(note) : '';
  }
  if (i === N) fb += (fb ? '<br>' : '') + `<b style="color:var(--brass)">${t('op.studyEnd')}</b>`;
  fb += `<br><button class="op-play" id="lsPlayHere">${t('op.playHere')}</button>`;
  $('#lsPrompt').innerHTML = `<div class="ls-goal">${pr}</div>`; $('#lsFb').innerHTML = fb;
  { const c = $('#lessonCard'); lesson.cardMin = Math.max(lesson.cardMin || 0, c.offsetHeight); c.style.minHeight = lesson.cardMin + 'px'; }
  $('#lsHint').textContent = t('op.prev'); $('#lsHint').disabled = i === 0;
  $('#lsNext').textContent = i === N ? t('op.toPractice') : t('op.next'); $('#lsNext').disabled = false;
  stSync();
}
// ---- opening study: compact step bar (phones) + autoplay (about one move every 1.2 s; any tap / key stops it)
var stTimer = 0;
function stStop() { if (stTimer) { clearInterval(stTimer); stTimer = 0; } stSync(); }
function stTo(to) {
  const N = lesson.g.study.line.length;
  if (to < 0 || to > N || to === lesson.i) return;
  const one = to === lesson.i + 1; lesson.i = to; showStudy(one);
}
function stGo(what) {
  if (!lesson || !lesson.study) return;
  const N = lesson.g.study.line.length;
  if (what === 'auto') {
    if (stTimer) { stStop(); return; }
    if (lesson.i >= N) { lesson.i = 0; showStudy(false); }
    const L0 = lesson;
    stTimer = setInterval(() => { if (lesson !== L0 || !lesson.study || lesson.i >= N) { stStop(); return; } stTo(lesson.i + 1); if (lesson.i >= N) stStop(); }, 1200);
    stSync(); return;
  }
  if (stTimer) stStop();
  stTo(what === 'first' ? 0 : what === 'last' ? N : what === 'prev' ? lesson.i - 1 : lesson.i + 1);
}
function stSync() {
  const on = !!(lesson && lesson.study), nav = document.getElementById('stNav'), au = document.getElementById('lsAuto');
  if (!nav || !au) return;
  document.body.classList.toggle('in-study', on);
  au.classList.toggle('hidden', !on);
  if (!on) { document.body.classList.remove('st-end'); const lc = document.getElementById('lessonCard'); if (lc) lc.style.minHeight = ''; if (stTimer) { clearInterval(stTimer); stTimer = 0; } return; }
  const N = lesson.g.study.line.length, i = lesson.i, q = k => nav.querySelector('[data-sn="' + k + '"]');
  document.body.classList.toggle('st-end', i >= N);
  document.getElementById('stPos').textContent = i + ' / ' + N;
  q('first').disabled = q('prev').disabled = i === 0;
  q('next').disabled = q('last').disabled = i >= N;
  for (const b of [q('auto'), au]) { b.classList.toggle('on', !!stTimer); b.title = t('op.auto'); b.setAttribute('aria-label', t('op.auto')); }
  for (const k of ['first', 'prev', 'next', 'last']) q(k).title = t('nav.' + k);
}
$('#stNav').addEventListener('click', e => { const b = e.target.closest('button[data-sn]'); if (b) stGo(b.dataset.sn); });
$('#lsAuto').onclick = () => stGo('auto');
document.addEventListener('click', e => { if (stTimer && !e.target.closest('[data-sn="auto"],#lsAuto')) stStop(); }, true);
$('#lsFb').addEventListener('click', e => {
  if (!e.target.closest('#lsPlayHere') || !lesson || !lesson.study) return;
  const mv = lesson.g.study.line.slice(0, lesson.i), side = mv.length % 2 === 0 ? P1 : P2;
  savedGame = null; exitSpecial(); setVariant(settings.rule); drawLines();
  busyToken++; cancelWorker('ai'); cancelWorker('ana');
  Object.assign(settings, { mode: 'ai' }); humanColor = side; rgame = null;
  moves = mv; cur = mv.length; evals = []; reviewing = false; gameOverShown = false;
  update(false); save(); afterPosition();
  toast(t('op.playing'));
});
function startPractice(gi) {
  const g = OPEN.sets[gi], pool = g.problems.slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  hideOverlay('#lessonOverlay');
  stashGame(); puzzle = null; document.body.classList.remove('in-puzzle');
  lesson = { step: 0, gi, virt: { id: g.id, title: g.title, problems: pool.slice(0, 5) }, i: 0, results: [], answered: false, hinted: false };
  document.body.classList.add('in-lesson');
  loadLessonProblem();
}

// ====================================================================== puzzles: win / win material within N moves (PZBook v2)
let PUZZLES = null;
const puzzlesReady = fetch('puzzles.json?v=6').then(r => r.json()).then(d => { PUZZLES = d; pzProgress(); return d; }).catch(() => null);
let pzLevel = 0;
const pzKey = (id, j) => id + '-' + j;
const starVal = x => x === true ? 3 : (+x || 0);
// v3 (2026-10-28, tools/pzcurate.js): the collection was rebuilt as 10 mixed courses. A record of a v2 slot (old theme ids)
// moves to the slot that now holds the same position (PUZZLES.mig, the best stars kept; "~" = a slot replaced on 2026-10-21,
// moved only when this device had played the new puzzle there). All v2 records are kept aside in PZ_STORE-v2. Runs again
// whenever v2 keys show up (a cloud merge with a device that synced before the update).
const PZ_V2_KEY = /^$^/;
function pzMigrate(pr) {
  let M = null; try { M = PUZZLES && PUZZLES.mig; } catch (e) { return pr; }
  if (!M) return pr;
  const olds = Object.keys(pr).filter(k => PZ_V2_KEY.test(k));
  if (!olds.length) return pr;
  let frozen = null, bak = {};
  try { frozen = JSON.parse(localStorage.getItem(STORE + '-pz-old-2026-10-21') || 'null'); } catch (e) {}
  try { bak = JSON.parse(localStorage.getItem(PZ_STORE + '-v2') || '{}') || {}; } catch (e) {}
  for (const k of olds) {
    const v = starVal(pr[k]); delete pr[k];
    bak[k] = Math.max(v, starVal(bak[k]));
    let to = M[k]; if (!to || !v) continue;
    if (to[0] === '~') { if (!Array.isArray(frozen) || frozen.includes(k)) continue; to = to.slice(1); }
    if (v > starVal(pr[to])) pr[to] = v;
  }
  pr._v = 3;
  try { localStorage.setItem(PZ_STORE, JSON.stringify(pr)); localStorage.setItem(PZ_STORE + '-v2', JSON.stringify(bak)); } catch (e) {}
  return pr;
}
// puzzles replaced on 2026-11-04 (tools/audit_puzzles.js: the material won was lost right back): PUZZLES.old["id-j"] keeps
// the previous puzzle of the slot (as board/chess/ since 2026-10-21). A player who already has a record for the slot keeps the
// old puzzle; records of the new one go to "id-j~2". The daily puzzle keeps the old one for dates up to PUZZLES.cut.
function pzSlot(T, j, pr, date) {
  const k = pzKey(T.id, j), o = PUZZLES.old && PUZZLES.old[k];
  if (!o) return { P: T.puzzles[j], rk: k };
  pr = pr || pzProgress();
  return pr[k] != null || (date && date <= PUZZLES.cut) ? { P: o, rk: k } : { P: T.puzzles[j], rk: k + '~2' };
}
const pzAt = (T, j, date, pr) => pzSlot(T, j, pr, date).P;
function pzRecs(T, pr) { pr = pr || pzProgress(); return T.puzzles.map((_, j) => starVal(pr[pzSlot(T, j, pr).rk])); }
function themeTier(T) { const n = T.puzzles.reduce((a, P) => a + (P.n || 1), 0) / Math.max(1, T.puzzles.length); return Math.max(0, Math.min(5, Math.round((n - 1) * 1.2))); }
function showPzView(v) { ['pzListView', 'pzGridView'].forEach(id => $('#' + id).classList.toggle('hidden', id !== v)); }
// collection home (the layout of 詰めオセロ, PZBook.home): hero → daily → tabs 勝ち / ショット / 終盤 → theme cards with the position
const PZ_LAST = STORE + '-pz-last', PZ_TAB = STORE + '-pz-tab', PZ_GRPS = ['Win', 'Tac'], PZ_GIC = { Win: 'crown', Tac: 'bolt' };
const PZ_TSVG = {   // theme badges (w1..w5 show their number)
  leap: '<circle cx="5" cy="16" r="3"/><circle cx="12" cy="16" r="3"/><path d="M5 11c2-7 12-7 14 0"/><path d="M19 11l-3-1M19 11l1-3"/>',
  corner: '<path d="M4 20V4h16"/><circle cx="9" cy="9" r="2.6"/><path d="M15 9h4M9 15v4"/>',
  double: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="4.5" r="2"/><circle cx="19.5" cy="12" r="2"/><path d="M12 20v-3M4 12h3"/>',
};
const pzBadge = T => PZ_TSVG[T.id] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${PZ_TSVG[T.id]}</svg>` : `<b class="gl">${(T.id.match(/\d+$/) || [''])[0]}</b>`;
function pzThumbOf(T, j, date) { if (j < 0) j = T.puzzles.length - 1; const P = pzAt(T, j, date); return P && P.s ? { board: pzThumbSVG(T, j, P), tm: `<span class="pdisc p${P.s.side === P2 ? 2 : 1}"></span>` } : { board: '' }; }
async function openPuzzles() {
  const d = await puzzlesReady; selTab('puzzle');
  if (!d) { toast(t('ls.fail')); return; }
  PZBook.setLang(LANG);
  const pr = pzProgress(), dl = dailyPick(), di = dailyInfo(), Ts = PUZZLES.themes, idx = Ts.map((_, i) => i);
  const cats = PZ_GRPS.filter(g => Ts.some(T => T.grp === g));
  let cur = ''; try { cur = localStorage.getItem(PZ_TAB) || ''; } catch (e) {} if (!cats.includes(cur)) cur = cats[0];
  const cont = PZBook.resume(idx.map(i => ({ key: String(i), recs: pzRecs(Ts[i], pr), cat: Ts[i].grp })), PZ_LAST);
  const box = $('#pzLevels');
  box.innerHTML = PZBook.home({
    title: t('pz.title'), lead: t('pz.desc') + ' ' + t('pz.rule'), all: idx.map(i => pzRecs(Ts[i], pr)),
    cont: cont && { key: cont.key + ':' + cont.j, no: cont.j + 1, name: t('pz.th.' + Ts[+cont.key].id) },
    daily: dl ? [{ key: '1', board: pzThumbOf(Ts[dl.L], dl.j, dl.date).board, title: '★ ' + t('daily.title'), date: dl.date.slice(5).replace('-', '/'), done: di.today, go: t('daily.go'),
      sub: `${t('pz.th.' + Ts[dl.L].id)} · 🔥 ${t('daily.streak', { n: di.streak })}${di.best > 1 ? ' · ' + t('daily.best', { n: di.best }) : ''}` }] : [],
    cats: cats.map(g => { const r = idx.filter(i => Ts[i].grp === g).map(i => pzRecs(Ts[i], pr)).flat(); return { key: g, icon: PZBook.icon(PZ_GIC[g]), name: t('pz.grp' + g), done: r.filter(x => x > 0).length, total: r.length }; }),
    cur, catDesc: t('pz.grp' + cur + 'Sub'),
    cards: idx.filter(i => Ts[i].grp === cur).map(i => { const T = Ts[i], r = pzRecs(T, pr); return Object.assign({ key: i, badge: pzBadge(T), name: t('pz.th.' + T.id), desc: t('pz.th.' + T.id + '.sub'), recs: r, tier: themeTier(T) }, pzThumbOf(T, PZBook.nextIndex(r))); }),
  });
  PZBook.bindHome(box, {
    cat: k => { try { localStorage.setItem(PZ_TAB, k); } catch (e) {} openPuzzles(); },
    cont: x => { const [i, j] = x.split(':'); startPuzzle(+i, +j); },
    daily: () => { const dl = dailyPick(); if (dl) startPuzzle(dl.L, dl.j, dl.date); },
    card: i => openPzGrid(+i),
  });
  showPzView('pzListView'); showOverlay('#puzzleOverlay');
}
function openPzGrid(i, cur) {
  pzLevel = i; const L = PUZZLES.themes[i];
  PZBook.setLang(LANG);
  $('#pzLevelHead').innerHTML = PZBook.ghead({ badge: pzBadge(L), name: t('pz.th.' + L.id), desc: t('pz.th.' + L.id + '.sub'), chips: [t('pz.grp' + L.grp), PZBook.t('count', { n: L.puzzles.length })], tier: themeTier(L) });
  $('#pzGrid').innerHTML = PZBook.grid({ recs: pzRecs(L), cur });
  $('#pzGrid').querySelectorAll('.pb-tile[data-j]').forEach(el => { const P = pzAt(L, +el.dataset.j); if (P && P.s) el.insertAdjacentHTML('afterbegin', `<span class="th">${pzThumbSVG(L, +el.dataset.j, P)}</span>`); });
  showPzView('pzGridView'); showOverlay('#puzzleOverlay');
}
$('#pzGrid').onclick = e => {
  const b = e.target.closest('button[data-j]'); if (!b) return;
  if (b.getAttribute('aria-disabled')) { toast(PZBook.t('locked')); return; }
  startPuzzle(pzLevel, +b.dataset.j);
};
$('#pzBack').onclick = () => openPuzzles();
$('#pzClose').onclick = () => hideOverlay('#puzzleOverlay');
// "win in N" puzzles: the side to move forces a win within N of its moves, and the opponent defends (it replies with its
// most stubborn move, worked out by the engine's exact solver — duelGood / duelReply in engine.js). Positions come from
// real games (tools/gen_duel.js), with the 40 / 80-move rules and Black's last move in force; every puzzle has one (rarely
// two) winning first moves, and the obvious move (the biggest step towards the corner) does not win.
function startPuzzle(L, j, daily) {
  hideOverlay('#puzzleOverlay');
  stashGame(); lesson = null; document.body.classList.remove('in-lesson');
  const T = PUZZLES.themes[L], { P, rk } = pzSlot(T, j, null, daily);
  if (!daily) PZBook.lastSet(PZ_LAST, L);
  PZBook.setLang(LANG);
  const me = P.s.side === P2 ? P2 : P1;
  puzzle = { L, j, P, rk, T, goal: P.g || 'take', g: 0, me, n: P.n, state: 'play', busy: false, used: 0, daily: daily || null, hinted: false, failed: false, answered: false };
  document.body.classList.add('in-puzzle');
  enterSpecial(Object.assign({}, P.s));
  puzzle.G = E.goalOf(posAt(0).pos, { goal: puzzle.goal });
  update(false); renderPuzzleCard(); pzStatus(t('pz.start'));
}
function renderPuzzleCard() {
  const Pz = puzzle, L = Pz.T;
  $('#pzStep').textContent = Pz.daily ? `★ ${t('daily.title')} · ${Pz.daily.slice(5).replace('-', '/')}` : `${t('pz.th.' + L.id)} · ${PZBook.t('stage', { n: Math.floor(Pz.j / PZBook.STAGE) + 1 })} · No.${Pz.j + 1}`;
  $('#pzTitle').textContent = t(Pz.goal === 'win' ? 'pz.winIn' : 'pz.takeIn', { n: Pz.n });
  $('#pzGoal').innerHTML = `<span class="pdisc p${Pz.me}"></span><span>${t(Pz.goal === 'win' ? 'pz.goalWin' : 'pz.goal', { c: pname(Pz.me), n: Pz.n })}</span>`;
  $('#pzDots').innerHTML = Array.from({ length: Pz.n }, (_, i) => `<i class="${i < Pz.used ? 'ok' : ''} ${i === Pz.used && Pz.state === 'play' ? 'cur' : ''}"></i>`).join('');
  $('#pzNext').disabled = !!Pz.daily || Pz.j + 1 >= L.puzzles.length || !PZBook.isOpen(pzRecs(L), Pz.j + 1);
  $('#pzHint').disabled = Pz.state !== 'play'; $('#pzAnswer').disabled = Pz.busy;
  renderInfo();
}
function pzStatus(html) { $('#pzStatus').innerHTML = html; }
// the moves of the puzzle side that still force a win within n of its moves from the shown position
function mateReq(n) { return request('ai', { type: 'goal', moves: moves.slice(0, cur), n, g: puzzle.G }).then(r => r ? (r.list ? r.list.map(e => e.m) : []) : null); }
function replyReq(n) { return request('ai', { type: 'goalReply', moves: moves.slice(0, cur), n, g: puzzle.G }).then(r => r && r.move != null && r.move >= 0 ? r.move : null); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pzWon = Pz => E.goalMet(posAt(cur).pos, Pz.me, Pz.G);
function playMove2(m) { moves = moves.slice(0, cur); moves.push(m); cur = moves.length; hintList = null; update(true); }
// the opponent answers (its most stubborn reply); true when the puzzle is solved by then
async function pzOpponent(Pz, tok) {
  if (pzWon(Pz)) return true;
  const st = statusAt(cur); if (st.over) return false;
  const r = await replyReq(Pz.n - Pz.used);
  if (r == null || puzzle !== Pz || tok !== busyToken) return false;
  const before = posAt(cur).pos.clone();
  await sleep(380); if (puzzle !== Pz || tok !== busyToken) return false;
  playMove2(r); Pz.lastReply = mvIn(before, r);
  await sleep(moveDur(r, before) + 120);
  return pzWon(Pz);
}
async function puzzleMove(m) {
  const Pz = puzzle; Pz.busy = true; lessonMarks = [];
  const left = Pz.n - Pz.used, tok = busyToken;
  pzStatus(t('pz.checking'));
  const good = await mateReq(left);
  if (!good || puzzle !== Pz || tok !== busyToken) return;
  const before = posAt(cur).pos.clone(), dm = moveDur(m, before);
  playMove2(m); Pz.used++; renderPuzzleCard();
  // a move off the solution is not called a mistake: play goes on until the moves run out (the user's rule for every
  // 詰め problem, 2026-11) — it only costs the three stars
  const off = !good.includes(m), mid = posAt(cur).pos.clone();
  if (off) Pz.failed = true;
  await sleep(dm + 60);
  if (puzzle !== Pz || tok !== busyToken) return;
  if (pzWon(Pz) || await pzOpponent(Pz, tok)) { if (puzzle === Pz) puzzleSolved(); return; }
  if (puzzle !== Pz || tok !== busyToken) return;
  // (2026-11-24 担当C) a move off the solution: say what happened on the board — the reply took a goose / escaped / shut the fox in /
  // defended (pz.why.*, the same facts as the 3D ドミダック's words, tools/lesson-verify-foxgeese.js ⑦⑧); the last move: the fox can still
  // move / no goose taken, and the answer
  const why = off ? pzWhy(Pz, before, mid, posAt(cur).pos, m, left, good) : '';
  if (Pz.used >= Pz.n || statusAt(cur).over) {   // out of moves: back to the start for another try
    pzStatus(`${why || PZBook.t('outOfMoves', { n: Pz.n })} ${t('pz.retry')}`); playChime(false);
    await sleep(1500); if (puzzle !== Pz || tok !== busyToken) return;
    moves = []; cur = 0; Pz.used = 0; Pz.busy = false; Pz.lastReply = ''; lessonMarks = []; update(false); renderPuzzleCard(); return;
  }
  Pz.busy = false; renderPuzzleCard(); boardEl.classList.toggle('can', canHumanPlay());
  pzStatus(why || t('pz.reply', { m: Pz.lastReply || '', n: Pz.n - Pz.used }));
}
function pzWhy(Pz, before, mid, after, m, left, good) {
  const v = { m: mvIn(before, m), r: Pz.lastReply || '', n: Pz.n - Pz.used, b: good.length ? mvIn(before, good[0]) : '' };
  if (left <= 1) return t(Pz.goal === 'win' ? 'pz.why.lastWin' : 'pz.why.lastTake', v);
  if (Pz.goal === 'win') return after.cap > mid.cap ? t('pz.why.cap', Object.assign(v, { k: after.cap - mid.cap })) : t('pz.why.farWin', v);
  return !after.foxMoves([]).length ? t('pz.why.trap', v) : t('pz.why.farTake', v);
}
function puzzleSolved() {
  const Pz = puzzle; if (!Pz) return;
  Pz.state = 'solved'; Pz.busy = false;
  const pr = pzProgress(), k = Pz.rk || pzKey(Pz.T.id, Pz.j), stars = PZBook.starsFor(Pz);
  const before = pzRecs(Pz.T, pr);
  pr[k] = Math.max(starVal(pr[k]), stars);
  try { localStorage.setItem(PZ_STORE, JSON.stringify(pr)); } catch (e) {}
  const after = pzRecs(Pz.T, pr), ev = PZBook.events(before, after, Pz.j);
  if (Pz.daily) dailySolved(Pz.daily, Pz.hinted);
  PZBook.setLang(LANG);
  pzStatus(`<b class="ok">${t('pz.solved')}</b> ${t('pz.solvedSub', { n: Pz.used })}` + (Pz.daily ? `<br>🔥 ${t('daily.streak', { n: dailyInfo().streak })}` : '') + PZBook.solved({ stars, recs: after, j: Pz.j, events: ev }));
  playChime(true); confetti(); if (ev.length) setTimeout(confetti, 600); renderPuzzleCard();
}
$('#pzRetry').onclick = () => { if (puzzle) { const { hinted: h, failed: f, answered: a } = puzzle; startPuzzle(puzzle.L, puzzle.j, puzzle.daily); Object.assign(puzzle, { hinted: h, failed: f || puzzle.state !== 'play', answered: a }); } };
$('#pzNext').onclick = () => {
  if (!puzzle) return;
  const { L, j, T } = puzzle;
  if (j + 1 < T.puzzles.length && PZBook.isOpen(pzRecs(T), j + 1)) startPuzzle(L, j + 1);
};
$('#pzList').onclick = () => { if (!puzzle) return; if (puzzle.daily) openPuzzles(); else openPzGrid(puzzle.L, puzzle.j); };
$('#pzQuit').onclick = () => quitSpecial();
// hints: 1) the idea of the theme, 2) the pieces that can start a solution, 3) the move
$('#pzHint').onclick = async () => {
  const Pz = puzzle; if (!Pz || Pz.state !== 'play' || Pz.busy) return;
  const left = Pz.n - Pz.used, good = await mateReq(left); if (puzzle !== Pz || !good) return;
  Pz.hinted = true; Pz.hl = Math.min(3, (Pz.hl || 0) + 1);
  lessonMarks = [];
  if (Pz.hl === 1) pzStatus(t('pz.hint1', { n: left }));
  else if (Pz.hl === 2) { for (const f of new Set(good.map(mFrom))) lessonMarks.push({ at: f, cls: 'ok' }); pzStatus(t('pz.hintText')); }
  else { markMove(posAt(cur).pos, good[0], 'ok'); pzStatus(t('pz.best', { b: mvIn(posAt(cur).pos, good[0]) })); }
  renderFx();
};
$('#pzAnswer').onclick = async () => {
  const Pz = puzzle; if (!Pz || Pz.busy) return;
  Pz.busy = true; Pz.state = 'answer'; Pz.hinted = true; Pz.answered = true; lessonMarks = []; hintList = null;
  moves = []; cur = 0; Pz.used = 0; update(false); renderPuzzleCard();
  pzStatus(t('pz.showing'));
  const tok = busyToken;
  for (let step = 0; step < 8; step++) {
    if (puzzle !== Pz) return;
    const pos = posAt(cur).pos;
    const good = await mateReq(Pz.n - Pz.used); if (puzzle !== Pz || !good || !good.length) break;
    await sleep(650); if (puzzle !== Pz) return;
    playMove2(good[0]); Pz.used++;
    renderPuzzleCard();
    await sleep(moveDur(good[0], pos));
    if (pzWon(Pz) || await pzOpponent(Pz, tok)) break;
    if (puzzle !== Pz || statusAt(cur).over) break;
  }
  Pz.busy = false; renderPuzzleCard(); pzStatus(t('pz.answerDone'));
};

// ====================================================================== post-game review
const RV_WORKERS = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
let rv = null;        // { key, list: [], done, total, running, ws }
let rvOpen = false;
const gameKey = () => keyOf(moves.length);
function rvCancel() {
  if (rv && rv.ws) { rv.ws.forEach(w => { w.terminate(); w.jobs.forEach(j => j.resolve(null)); }); rv.ws = null; }
  if (rv && rv.running) rv = null;
}
async function runReview() {
  if (lesson || puzzle) return;
  if (moves.length < 1) { toast(t('nokifu')); return; }
  if (rv && rv.key === gameKey() && (rv.running || rv.done === rv.total)) { rvOpen = true; renderReview(); revealReview(); return; }
  rvCancel();
  const game = moves.slice(), key = gameKey(), st0 = startSpec, f0 = gfirst;
  const run = rv = { key, list: [], done: 0, total: game.length, running: true, ws: [] };
  for (let k = 0; k < RV_WORKERS; k++) run.ws.push(makeWorker());
  rvOpen = true; renderReview(); revealReview();
  let next = 0;
  const loop = async w => {
    while (next < game.length && rv === run) {
      const i = next++, pk = startKey() + '|' + game.slice(0, i).join(',');
      let list = anaCache.get(pk);
      if (!list) {
        const res = await new Promise(resolve => { const id = ++jobId; w.jobs.set(id, { resolve }); w.postMessage({ type: 'analyze', start: st0, rule: gv, first: f0, quiet: gq, moves: game.slice(0, i), time: i < 10 ? 500 : 800, id }); });   // (first: 2026-11-18 fix — without it a game the geese began was replayed with the fox to move, and no move was found)
        if (rv !== run || !res) return;
        list = res.list; anaCache.set(pk, list);
      }
      run.list[i] = list;
      if (gameKey() === key && (!evals[i] || evals[i].kind === 'heur')) { const ev = evalFromList(list, toMoveAt(i)); if (ev) evals[i] = ev; }
      run.done++; renderReview(); renderGraph(); renderKifu();
    }
  };
  await Promise.all(run.ws.map(loop));
  if (rv !== run) return;
  run.ws.forEach(w => w.terminate()); run.ws = null; run.running = false;
  if (gameKey() === key) save();
  renderInfo(); renderFx(); toast(t('rv.done'), 1200);
}
function revealReview() {
  if (getComputedStyle($('.app > .side')).display === 'contents') setTimeout(() => $('#reviewCard').scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
}
// judgement of move i+1 (played from position i)
function rvJudge(i) {
  if (!rv || rv.key !== gameKey()) return null;
  const L = rv.list[i]; if (!L || !L.length) return null;
  const m = moves[i], mine = L.find(e => e.m === m); if (!mine) return null;
  let best = L[0]; for (const e of L) if (e.v > best.v) best = e;
  const loss = sOfV(best.v) - sOfV(mine.v);
  let q = null, desc = '';
  const word = v => t(v > WINT - 1000 ? 'rv.win' : v < -(WINT - 1000) ? 'rv.loss' : 'rv.even');
  if ((best.v > WINT - 1000 && mine.v <= WINT - 1000) || (best.v >= -(WINT - 1000) && mine.v < -(WINT - 1000))) { q = 'bad'; desc = `${word(best.v)}→${word(mine.v)}`; }
  else if (loss >= 0.3) { q = 'bad'; desc = t('rv.eval', { l: ((best.v - mine.v) / 100).toFixed(1) }); }
  else if (loss >= 0.12) { q = 'dubious'; desc = t('rv.eval', { l: ((best.v - mine.v) / 100).toFixed(1) }); }
  const ok = !q && mine.v >= best.v - 10;
  return { q, ok, desc, best: best.m, m, loss };
}
// 振り返り解説 (latrunculi terms): a counter enclosed / missed, a counter left where it can be enclosed, a rescue missed
const crName = (pos, x) => '<bdi>' + mvIn(pos, x) + '</bdi>';
const crHits = (pos, x) => { const fx = E.effect(pos, x); return fx.takes.length + fx.blocks.length; };
const crThreat = pos => pos.moves().some(x => E.path(x).length > 1 && crHits(pos, x) > 0);   // the side to move can enclose something
function crExplain(i, j) {   // { kind, txt } for move i (played from position i)
  const pos = posAt(i).pos, m = j.m, b = j.best;
  if (pos.moves().length === 1) return { kind: '', txt: t('cr.forced') };
  if (pos.placing) return j.q ? { kind: 'place', txt: t('cr.place', { b: crName(pos, b) }) } : { kind: '', txt: t(j.ok ? 'cr.placeOk' : 'cr.good', { b: crName(pos, b) }) };
  const hm = crHits(pos, m), hb = crHits(pos, b), fm = E.effect(pos, m), fb = E.effect(pos, b);
  if (!j.q) {
    if (j.ok) return hm ? { kind: 'goodHit', txt: t('cr.bestHit') } : fm.frees.length ? { kind: 'goodFree', txt: t('cr.bestFree') } : { kind: '', txt: t('cr.best') };
    return { kind: '', txt: t('cr.good', { b: crName(pos, b) }) };
  }
  if (hb > hm) return { kind: 'missed', txt: t('cr.missed', { b: crName(pos, b) }) };
  if (fb.frees.length && !fm.frees.length) return { kind: 'rescue', txt: t('cr.noRescue', { b: crName(pos, b) }) };
  const am = pos.clone().play(m), ab = pos.clone().play(b);
  if (crThreat(am) && !crThreat(ab)) return { kind: 'hung', txt: t('cr.hung', { b: crName(pos, b) }) };
  return { kind: 'gen', txt: t('cr.gen', { d: j.desc, b: crName(pos, b) }) };
}
function rvCoach() {
  let h = `<div class="cr-box"><div class="cr-h">${t('cr.title')}</div>`;
  if (cur < moves.length) {   // one move
    const i = cur, j = rvJudge(i), who = toMoveAt(i);
    h += `<p class="cr-mv"><b>${t('cr.move', { n: i + 1, who: sideLabel(who), m: '<bdi>' + mvAt(i) + '</bdi>' })}</b>${j && j.q ? ` <span class="tag ${j.q}">${t('q.' + j.q)}</span>` : j && j.ok ? ` <span class="tag best">${t('q.best')}</span>` : ''}</p>`;
    if (!j) return h + `<p>${t('cr.noData')}</p></div>`;
    const x = crExplain(i, j);
    h += `<p>${x.txt}</p>`;
    if (x.kind) h += `<p class="cr-tip">${t('cr.tip.' + x.kind)}</p>`;
    return h + `<p class="cr-more">${t('cr.nav')}</p></div>`;
  }
  const sides = settings.mode === 'ai' ? [humanColor] : [P1, P2], all = [];
  const st = {}; sides.forEach(p => (st[p] = { n: 0, ok: 0, bad: 0, dubious: 0 }));
  for (let i = 0; i < moves.length; i++) {
    const who = toMoveAt(i); if (!st[who]) continue;
    const j = rvJudge(i); if (!j) continue;
    const x = st[who]; x.n++; if (j.ok) x.ok++; if (j.q) { x[j.q]++; all.push({ i, who, ...j }); }
  }
  for (const p of sides) { const x = st[p]; h += `<p>${t('cr.sum', { who: sideLabel(p), p: x.n ? Math.round(x.ok / x.n * 100) : 0, b: x.bad, d: x.dubious })}</p>`; }
  if (!all.length) h += `<p>${t('cr.clean')}</p>`;
  else {
    const top = all.slice().sort((a, b) => b.loss - a.loss)[0];
    h += `<p class="cr-mv"><span class="cr-turn">${t('cr.turn')}</span> <b>${t('cr.move', { n: top.i + 1, who: sideLabel(top.who), m: '<bdi>' + mvAt(top.i) + '</bdi>' })}</b> <span class="tag ${top.q}">${t('q.' + top.q)}</span> <button class="cr-see" data-i="${top.i}">${t('cr.see')}</button></p>`;
  }
  return h + `<p class="cr-more">${t('cr.nav')}</p></div>`;
}
function sideLabel(p) { return settings.mode === 'ai' ? (p === humanColor ? t('you') : AIW()) : pname(p); }
function renderReview() {
  if (kenSw) return;
  const card = $('#reviewCard');
  if (rv && !lesson && !puzzle && rv.key !== gameKey()) { rvCancel(); rv = null; rvOpen = false; }
  const show = !lesson && !puzzle && rvOpen && rv;
  card.classList.toggle('show', !!show);
  document.body.classList.toggle('rv-on', !!show);
  if (!show) { rvbUpdate(); return; }
  let html;
  if (rv.running) {
    html = `<div style="font-size:12px;color:var(--muted)">${t('rv.running', { a: rv.done, b: rv.total })}</div><div class="rv-prog"><i style="width:${rv.total ? rv.done / rv.total * 100 : 0}%"></i></div>`;
  } else {
    const list = [];
    for (let i = 0; i < moves.length; i++) { const j = rvJudge(i); if (j && j.q) list.push({ i, ...j }); }
    html = rvbWant() ? '' : rvCoach();
    const shown = list.length > 10 ? list.slice().sort((a, b) => (b.q === 'bad') - (a.q === 'bad') || b.loss - a.loss).slice(0, 10).sort((a, b) => a.i - b.i) : list;
    if (shown.length) html += `<div class="rv-list">${shown.map(x => `<button data-i="${x.i}" class="${cur === x.i ? 'cur' : ''}"><span class="tag ${x.q}">${t('q.' + x.q)}</span><span class="mv">${x.i + 1}. <i class="p${toMoveAt(x.i)}"></i>${mvAt(x.i)} → ${mvIn(posAt(x.i).pos, x.best)}</span><span class="ls">${x.desc}</span></button>`).join('')}</div>`;
    else html += `<div class="rv-note" style="color:#8fe3b8">${t('rv.clean')}</div>`;
    html += `<div class="rv-note" style="color:var(--dim);font-size:11px;line-height:1.6">${t('rv.note')}</div>`;
  }
  const keepTop = card.scrollTop;
  $('#rvBody').innerHTML = html;
  { const cb = $('#rvBody > .cr-box'); if (cb) card.style.setProperty('--rvh', Math.round(cb.getBoundingClientRect().bottom - card.getBoundingClientRect().top + card.scrollTop + 14) + 'px'); else card.style.removeProperty('--rvh'); card.scrollTop = keepTop; }
  rvbUpdate();
}
// on the board: the analysis of the viewed position, the move actually played and the best move
function drawReviewFx(svg) {
  if (lesson || puzzle || !rvOpen || !rv || rv.running || rv.key !== gameKey() || cur >= moves.length || sel) return false;
  const L = rv.list[cur]; if (!L) return false;
  drawHints(L, svg);
  const j = rvJudge(cur), m = moves[cur];
  fxDiv('mark played' + (j && j.q ? ' ' + j.q : ''), mTo(m));
  svgArrow(svg, E.path(posAt(cur).pos, m), 'pl');
  return true;
}
$('#rvBody').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) viewAt(+b.dataset.i); });
$('#rvClose').onclick = () => { rvOpen = false; if (rv && rv.running) rvCancel(); renderReview(); renderFx(); renderKifu(); };
$('#btnAnalyze').onclick = () => runReview();
$('#btnResAnalyze').onclick = () => { hideOverlay('#resultOverlay'); runReview(); };

// ====================================================================== PC review box (振り返りボックス: 解説 + 候補手と読み筋 + 検討モード)
// Under the board and the info column while a reviewed game is shown on a PC (rvbox.js). 検討: from the position on the board
// both sides' moves can be tried; the record, the graph and the review stay those of the game. While exploring, the board
// functions run with the explored line swapped in for the record (kenSwap), so the game itself is never touched.
const kenMoves = () => moves.slice(0, ken.base).concat(ken.line);
function kenOk() { return !!(ken && ken.gk === gameKey() && rvOpen && rv && !lesson && !puzzle && BOX && BOX.pc()); }
function kenSwap(fn) {
  if (!ken || kenSw) return fn();
  const sm = moves, sc = cur, sr = reviewing, sh = hintList;
  moves = kenMoves(); cur = moves.length; reviewing = false; hintList = null; kenSw = true;
  try { return fn(); } finally { kenSw = false; moves = sm; cur = sc; reviewing = sr; hintList = sh; }
}
const rvbPath = (p, m) => E.path(p, m);
function kenStart(first) {
  if (ken || !rvbWant()) return;
  stopPlay(); busyToken++; cancelWorker('ai'); thinking = 0; animating = false; sel = null;
  ken = { base: cur, line: [], gk: gameKey(), dirty: false };
  rvbHov = null; if (BOX) BOX.clearHover();
  if (first !== undefined && posAt(cur).pos.moves().includes(first)) { ken.before = posAt(cur).pos; ken.line.push(first); ken.dirty = true; kenFlush(); }
  else update(false);
}
function kenFlush() {
  if (!ken || !ken.dirty) return;
  ken.dirty = false; rvbHov = null;
  const m = ken.line[ken.line.length - 1], d = moveDur(m, ken.before);
  animating = animOn(); setTimeout(() => { animating = false; renderFx(); boardEl.classList.toggle('can', canHumanPlay()); }, d);
  update(true);
}
function kenStop() { if (!ken) return; ken = null; rvbHov = null; sel = null; animating = false; if (BOX) BOX.clearHover(); }
function kenBack() { if (!ken || !ken.line.length) return; ken.line.pop(); rvbHov = null; sel = null; animating = false; update(false); }
function kenReset() { if (!ken) return; kenStop(); update(false); afterPosition(); }
function kenPick(e) {
  if (!ken) { kenStart(e.m); return; }
  kenSwap(() => { if (canHumanPlay() && posAt(cur).pos.moves().includes(e.m)) { sel = null; ken.before = posAt(cur).pos; ken.line.push(e.m); ken.dirty = true; } });
  kenFlush();
}
function rvbWant() { return !!(BOX && BOX.pc() && rvOpen && rv && rv.key === gameKey() && !lesson && !puzzle && !rtLive() && settings.mode !== 'online' && !(window.olLive && olLive())); }
function rvbFx(svg, pos) {
  if (!rvbHov || !BOX || !BOX.shown || rvbHov.k !== keyOf(cur) || sel) return;
  const e = rvbHov.e;
  if (!pos.moves().includes(e.m)) return;
  svgArrow(svg, rvbPath(pos, e.m), 'rvb1');
  let p = pos.clone().play(e.m);
  (e.pv || []).slice(0, 3).forEach((m, k) => { if (!p.moves().includes(m)) return; svgArrow(svg, rvbPath(p, m), 'rvb2'); const d = fxDiv('rvb-n', mTo(m)); d.textContent = String(k + 2); p = p.clone().play(m); });
  const d0 = fxDiv('rvb-n first', mTo(e.m)); d0.textContent = '1';
}
const rvbDot = p => `<i style="background:${p === P1 ? '#2e2b2a;box-shadow:inset 0 0 0 1.5px #0c0b0b' : '#f3eee2;box-shadow:inset 0 0 0 1.5px #b8ab92'}"></i>`;
function rvbLine(pos, list, n0) { let p = pos.clone(), out = []; for (const m of list) { if (!p.moves().includes(m)) break; out.push((n0 ? (n0 + out.length) + '.' : '') + mvIn(p, m)); p = p.clone().play(m); } return out.join(' '); }
function rvbLeft() {
  if (rv.running) return `<p class="rvb-dim">${BOX.t('analyzing', { a: rv.done, b: rv.total })}</p>`;
  let h = rvCoach().replace(/class="cr-see" data-i=/g, 'class="cr-see rvb-see" data-goto=');
  if (cur >= moves.length) { const st = statusAt(moves.length); h = `<div class="rvb-h">${st.over ? (st.winner ? t('res.pWin', { c: pname(st.winner) }) : t('res.draw')) + ' · ' : BOX.t('now') + ' · '}${t('info.moves', { n: moves.length })}</div>` + h; }
  return h;
}
function rvbKenLeft(key) {
  const L = BOX.cached(key), { pos } = posAt(cur), ev = L && L.length ? evalFromList(L, pos.turn) : null, st = statusAt(cur);
  let h = `<div class="rvb-h">${BOX.t('kenFrom', { n: ken.base + 1 })}</div>`;
  h += `<p>${BOX.t('kenEval')}: <b>${st.over ? (st.winner ? t('res.pWin', { c: pname(st.winner) }) : t('res.draw')) : ev ? evalText(ev) : '…'}</b></p>`;
  h += `<p class="rvb-dim">${BOX.t('kenLine')}: <span class="rvb-kl"><bdi>${ken.line.length ? rvbLine(posAt(ken.base).pos, ken.line, ken.base + 1) : BOX.t('kenNone')}</bdi></span></p>`;
  h += `<p class="rvb-dim">${BOX.t('kenHelp')}</p>`;
  return h;
}
function rvbUpdate() {
  if (!BOX || kenSw) return;
  if (!rvbWant()) { if (ken) { kenStop(); setTimeout(() => update(false), 0); } BOX.update(null); return; }
  kenSwap(() => {
    const { pos } = posAt(cur), key = keyOf(cur), me = pos.turn, over = statusAt(cur).over, at = cur;
    const playedM = !ken && cur < moves.length ? moves[cur] : -1;
    BOX.update({
      key, over, k: 5,
      req: { start: startSpec, rule: gv, first: gfirst, quiet: gq, moves: moves.slice(0, cur), time: 1200, k: 5, plies: 7 },
      seed: !ken && rv.list[at] ? rv.list[at] : null,
      sub: over ? '' : t('hb.turn', { c: pname(me) }),
      left: ken ? () => kenSwap(() => rvbKenLeft(key)) : () => rvbLeft(),
      ken: ken ? { from: ken.base + 1, canBack: ken.line.length > 0 } : null,
      fmt: e => { const lb = valLabel(e.v); return { mv: rvbDot(me) + '<bdi>' + mvIn(pos, e.m) + '</bdi>', val: lb.big, small: lb.small, cls: /loss/.test(lb.cls) ? 'loss' : /win/.test(lb.cls) ? 'win' : /neg/.test(lb.cls) ? 'neg' : '', pv: e.pv ? rvbLine(pos.clone().play(e.m), e.pv) : '', played: e.m === playedM }; }
    });
  });
}
if (window.RvBox) BOX = RvBox.create({
  app: '.app', frame: '#frame', lang: () => LANG, worker: () => ENGINE_URL,
  pool: () => MTP && MTP.pool(), cancel: () => { if (MTP) MTP.cancel('rvb'); },   // (the threads when free)
  onHover: e => { rvbHov = e ? { e, k: kenSwap(() => keyOf(cur)) } : null; renderFx(); },
  onPick: e => kenPick(e), onKen: () => kenStart(), onBack: () => kenBack(), onReset: () => kenReset(),
  onGoto: i => viewAt(i), onLayout: () => { renderInfo(); renderFx(); }
});

// ====================================================================== share / load
// 2 characters per move: the from square and the to square (one character each, 0-9 a-z A-Z … up to 100 squares)
function encMoves(list, start) {
  let s = '';
  for (const m of list) s += E.path(m).map(p => String.fromCharCode(48 + p)).join('') + '!';
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decMoves(s, start) {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) return null;
  let raw; try { raw = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); } catch (e) { return null; }
  const pos = E.Pos.from(start || null), out = [];
  for (const part of raw.split('!')) {
    if (!part) continue;
    const m = E.pack([...part].map(ch => ch.charCodeAt(0) - 48));
    if (!pos.moves().includes(m)) return null;
    out.push(m); pos.play(m);
  }
  return out;
}
// "1. d4 e4 2. f4-d4 c4-e4 ..." or a share URL (#r=<rule>&k=<moves>)
function parseGameText(v) {
  v = (v || '').trim(); const vq = v;
  const h = v.match(/#(.*)$/);
  if (h) { const q = new URLSearchParams(h[1]); if (!q.has('k')) return null; const rl = q.get('r'); if (rl && RULE_ORDER.includes(rl)) { setVariant(rl); drawLines(); } const first = q.get('f') === '2' ? P2 : P1, keep = gfirst; setFirst(first); const list = decMoves(q.get('k') || ''); setFirst(keep); if (!list) return null; return { list, first, quiet: q.get('q'), n: q.has('n') ? parseInt(q.get('n'), 10) : undefined }; }   // (&q=30/50: a non-default quiet-move limit)   // (&f=2: the geese moved first)
  const rm = v.match(/\[Variant\s+"(\w+)"\]/); if (rm && RULE_ORDER.includes(rm[1])) { setVariant(rm[1]); drawLines(); }
  // who moved first: the [First "Geese"] tag, or a record that starts with 「1...」 (the geese's move); without either the fox
  const fm = v.match(/\[First\s+"(\w+)"\]/), first = fm ? (/^g/i.test(fm[1]) ? P2 : P1) : /^\s*(\[[^\]]*\]\s*)*1\.\.\./.test(v) ? P2 : P1;
  v = v.replace(/\[[^\]]*\]/g, ' ').replace(/\{[^}]*\}/g, ' ').replace(/\d+\.(\.\.)?/g, ' ').replace(/(^|\s)(\*|1-0|0-1|1\/2-1\/2)(?=\s|$)/g, ' ');
  const toks = v.split(/[\s,;]+/).filter(Boolean);
  if (!toks.length) return null;
  const keep = gfirst; setFirst(first); const pos = E.Pos.from(null); setFirst(keep); const out = [];
  for (let k = 0; k < toks.length; k++) {
    if (!/^[a-j](10|[1-9])([-x][a-j](10|[1-9]))*$/i.test(toks[k])) return { bad: k + 1 };
    const m = E.parse(pos, toks[k]); if (m == null || m < 0) return { bad: k + 1 };
    pos.play(m); out.push(m);
  }
  const qm = vq.match(/\[QuietLimit\s+"(\d+)"\]/);
  return { list: out, first, quiet: qm && qm[1] };
}
function openLoaded(list, n, first, quiet) {
  ['#resultOverlay', '#newOverlay', '#lessonOverlay', '#puzzleOverlay', '#pasteOverlay'].forEach(hideOverlay);
  if (lesson || puzzle) { savedGame = null; exitSpecial(); }
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); rvCancel(); rv = null; rvOpen = false; thinking = 0; animating = false;
  settings.mode = 'pvp'; rgame = null; startSpec = null; setFirst(first); setQuietG(quiet);
  moves = list; evals = []; hintList = null;
  cur = n === undefined || isNaN(n) ? moves.length : Math.max(0, Math.min(moves.length, n));
  reviewing = cur !== moves.length; gameOverShown = gameOver(moves.length);
  update(false); save(); afterPosition();
}
function loadText(v) {
  const r = parseGameText(v);
  if (!r) { toast(t('paste.invalid'), 2200); return false; }
  if (r.bad) { toast(t('paste.bad', { n: r.bad }), 2500); return false; }
  openLoaded(r.list, r.n, r.first, r.quiet); toast(t('paste.loaded', { n: r.list.length }), 1800);
  return true;
}
function loadFromHash() {
  const h = location.hash.slice(1); if (!h) return false;
  if (!new URLSearchParams(h).has('k')) return false;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  return loadText('#' + h);
}
window.addEventListener('hashchange', () => { if (/[#&]k=/.test(location.hash)) loadFromHash(); });
function shareUrl() { return startSpec ? '' : location.origin + location.pathname + '#r=' + gv + (gfirst === P2 ? '&f=2' : '') + (gq !== E.DEFAULT_QUIET ? '&q=' + gq : '') + '&k=' + encMoves(moves) + (cur < moves.length ? '&n=' + cur : ''); }
// 共有: a PGN-like record (a removal "d4", a jump "f4-d4", a double jump "f4-d4-b4"), a position line, URL, diagram
function knPos(pos) { const L = p => { const o = []; for (let i = 0; i < NN_(); i++) if (pos.owner(i) === p) o.push(E.sqName(i)); return o.join(','); }; return `${pos.side ? 'W' : 'B'}:B${L(1)}:W${L(2)}`; }
function knRec() {
  const st = statusAt(moves.length), res = st.over ? (st.draw ? '1/2-1/2' : st.winner === P1 ? '1-0' : '0-1') : '*';
  const tk = recordText().split(' ');
  const d = new Date(), date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`, q = v => String(v || '?').replace(/["\\]/g, '');
  return `[Event "World Board Game Atlas"]\n[Site "core-calmdust.github.io/aicoding/board/foxgeese"]\n[Date "${date}"]\n[Fox "${q(playerName(P1))}"]\n[Geese "${q(playerName(P2))}"]\n[Result "${res}"]\n[Variant "${gv}"]\n${gq !== E.DEFAULT_QUIET ? `[QuietLimit "${gq}"]\n` : ''}${gfirst === P2 ? '[First "Geese"]\n' : ''}\n${tk.concat([res]).join(' ')}\n`;
}
async function knDiagram(mode) {
  const RX = RecordExport, N = NS_(), S = Math.round(480 / N), B = S * N, pos = posAt(cur).pos;
  await RX.fonts();
  let cap = RX.tx('start');
  if (cur) cap = `${((cur - 1) >> 1) + 1}.${(cur - 1) & 1 ? '..' : ''} ${E.name(posAt(cur - 1).pos, moves[cur - 1])}`;
  const st = statusAt(cur);
  cap += '　' + (st.over && cur === moves.length ? (st.draw ? '1/2-1/2' : st.winner === P1 ? '1-0' : '0-1') : RX.tx('toMove', { s: pname(pos.side ? P2 : P1) }));
  const lt = cur ? mTo(moves[cur - 1]) : -1, lf = cur ? mFrom(moves[cur - 1]) : -1;
  const pl = [P1, P2].map(p => ({ name: pname(p) + (RX.name(p - 1, playerName(p)) ? ' ' + RX.name(p - 1, playerName(p)) : ''), swatch: (g, x, y, r) => RX.disc(g, x, y, r, p === P1 ? '#c8501e' : '#fff', '#111', 1.3) }));
  return RX.sheet({ bw: B + 8, bh: B + 8, title: t('meta.title').split(/[|｜—–]/)[0].trim(), caption: cap, players: pl, moves: mode === 'moves' ? recordText().split(' ') : null, path: 'foxgeese', titleFont: RX.SERIF, draw: (g, x0, y0) => {
    const ox = x0 + 4, oy = y0 + 4;
    g.fillStyle = '#efe4cf'; g.fillRect(ox, oy, B, B);
    g.strokeStyle = 'rgba(60,40,20,.75)'; g.lineWidth = 1.6; g.beginPath(); for (const a of E.POINTS) for (const [b] of E.NBR[a]) if (b > a) { g.moveTo(ox + (E.RC[a][1] + .5) * S, oy + (E.RC[a][0] + .5) * S); g.lineTo(ox + (E.RC[b][1] + .5) * S, oy + (E.RC[b][0] + .5) * S); } g.stroke();
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = ox + c * S, y = oy + r * S, i = r * N + c; if (!E.ON[i]) continue;
      if (i === lt || i === lf) { g.fillStyle = 'rgba(232,196,90,.6)'; g.beginPath(); g.arc(x + S / 2, y + S / 2, S * .44, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(60,40,20,.8)'; g.beginPath(); g.arc(x + S / 2, y + S / 2, S * .07, 0, 7); g.fill();
      if (mode === 'num') { g.fillStyle = 'rgba(20,30,15,.7)'; g.font = `600 10px ${RX.SANS}`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(E.sqName(i), x + 2, y + 2); }
      const o = pos.owner(i);
      if (o) RX.disc(g, x + S / 2, y + S / 2 + 1, o === P1 ? S * 0.4 : S * 0.32, o === P1 ? '#c8501e' : '#ffffff', '#111', 1.6);
    }
    g.strokeStyle = '#111'; g.lineWidth = 2.4; g.strokeRect(ox - 1.2, oy - 1.2, B + 2.4, B + 2.4);
  } });
}
RecordExport.attach({ btn: '#btnShare', key: 'foxgeese', title: t('meta.title'), lang: () => LANG, toast: m => toast(m, 1500),
  empty: () => !moves.length || !!lesson || !!puzzle, emptyMsg: () => t('nokifu'),
  formats: () => [{ id: 'pgn', label: 'PGN', ext: 'pgn', text: knRec }, { id: 'pos', label: 'FEN', ext: 'txt', meta: false, text: () => knPos(posAt(cur).pos) + '\n' }],
  sides: () => [{ label: pname(P1), name: playerName(P1), tag: 'Black' }, { label: pname(P2), name: playerName(P2), tag: 'White' }],
  url: shareUrl, image: { modes: ['board', 'num', 'moves'], draw: knDiagram } });
$('#btnPaste').onclick = () => { $('#pasteText').value = ''; showOverlay('#pasteOverlay'); setTimeout(() => $('#pasteText').focus(), 50); };
$('#pasteCancel').onclick = () => hideOverlay('#pasteOverlay');
$('#pasteOk').onclick = () => { const v = $('#pasteText').value; if (!v.trim()) { toast(t('nokifu')); return; } loadText(v); };
$('#pasteText').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || !e.shiftKey)) { e.preventDefault(); $('#pasteOk').click(); } else if (e.key === 'Escape') hideOverlay('#pasteOverlay'); });

// ====================================================================== daily puzzle
const DAILY_STORE = STORE + '-daily';
let daily = { last: '', streak: 0, best: 0, days: {} };
try { Object.assign(daily, JSON.parse(localStorage.getItem(DAILY_STORE) || '{}')); } catch (e) {}
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function dailyPick() {
  if (!PUZZLES || !PUZZLES.themes) return null;
  const now = new Date(), date = ymd(now);
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  const ids = PUZZLES.daily || PUZZLES.themes.map(x => x.id), id = ids[now.getDay() % ids.length];
  const L = Math.max(0, PUZZLES.themes.findIndex(x => x.id === id));
  const n = PUZZLES.themes[L].puzzles.length;
  let h = Math.imul(day, 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13;
  return { date, L, j: (h >>> 0) % n };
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
if (window.RulesOffer) RulesOffer.init({ game: 'foxgeese', lang: () => LANG, open: () => openRules(null, 0), watch: '#rulesOverlay' });
const hadSave = load();
try { const sp = localStorage.getItem('atlas-sfx'); if (sp === '0' || sp === '1') settings.sound = sp === '1'; } catch (e) {} // サイト共通のサウンド設定（トップページと連動）
designApply();
if (settings.lang && SUPPORTED.includes(settings.lang)) LANG = settings.lang;
try { const g = localStorage.getItem('aicoding-lang'); if (SUPPORTED.includes(g)) LANG = g; } catch (e) {}
{ const q = new URLSearchParams(location.search).get('lang'); if (SUPPORTED.includes(q)) { LANG = q; try { localStorage.setItem('aicoding-lang', q); } catch (e) {} } }
applyI18n();
if (window.FlipBtn) FlipBtn.init({ game: 'foxgeese', lang: () => LANG, onChange: () => { renderBoard(); renderInfo(); } });
flip = flipFor(); drawLines();
// PC header bar: title left, menu (new > undo > hint > rules > lessons > puzzles) + icons right, game info in between
// 勝敗記録 (shared/record.js) and the coach's switch (coach.js): before the header bar takes the menu / icons
if (window.GameRecord) GameRecord.init({ game: 'foxgeese', lang: () => LANG, menu: '.controls', sides: () => [pname(P1), pname(P2)] });
if (window.FoxCoach) FoxCoach.init();
HB = window.HeaderBar ? HeaderBar.init({ order: ['#btnNew', '#btnUndo', '#btnResign', '#btnHint', '#btnRules', '#btnLesson'], lang: () => LANG }) : null;   // (2026-11-19 user: the online draw offer took the place — パズル leaves the top menu; the puzzles stay, from the 授業 / ルール tabs and the new-game dialog)
// 途中セーブ (shared/gamesave.js page(), 2026-12-10): the menu's セーブ, the question on leaving in the middle of a game, the portal's 続きから
if (window.GameSave) GameSave.page({ id: 'foxgeese', keys: [STORE], flush: save, lang: () => LANG,
  can: () => !lesson && !puzzle && !rgame && (settings.mode === 'ai' || settings.mode === 'pvp'),
  live: () => canResign(), ply: () => moves.length, info: () => ({ mode: settings.mode, level: settings.level }),
  drop: () => { moves = []; cur = 0; save(); } });

if (HB) HB.onChange(() => { renderInfo(); renderFx(); });
if (window.CountTick) CountTick.setMuted(() => !settings.sound);
$('#langSel').onchange = e => {
  LANG = e.target.value; settings.lang = LANG; save(); applyI18n();
  try { localStorage.setItem('aicoding-lang', LANG); } catch (_) {}
  renderInfo(); renderFx(); renderReserves(posAt(cur).pos);   // the plates above / below the board (取った / 残り)
  if ($('#newOverlay').classList.contains('show')) { segSync(); designPickers(); }
  if ($('#rulesOverlay').classList.contains('show')) renderRules();
  if (HB) HB.relabel();
  if (window.FoxCoach) FoxCoach.relabel();
  if (window.GameRecord) GameRecord.relabel();
  if (lesson) { if (lesson.study) showStudy(false); else renderLessonCard(); }
  if (puzzle) renderPuzzleCard();
  if ($('#lessonOverlay').classList.contains('show')) { if (!$('#lessonListView').classList.contains('hidden')) (document.querySelector('.ls-tabs button.sel[data-v=open]') ? openOpenings() : openLessons()); else if (!$('#lessonIntroView').classList.contains('hidden')) (openChoiceIdx >= 0 ? openOpeningChoice(openChoiceIdx) : openIntro(introIdx)); }
  if ($('#puzzleOverlay').classList.contains('show')) { if (!$('#pzListView').classList.contains('hidden')) openPuzzles(); else openPzGrid(pzLevel); }
};
if (loadFromHash()) { /* shared game opened */ }
else if (!hadSave) { update(false); afterPosition(); }   // no saved game: the starting position, waiting (the settings dialog opens from 対局)
else { update(false); afterPosition(); }
// expose for tests
window.__kn = { get moves() { return moves; }, get cur() { return cur; }, settings, get rv() { return rv; }, rvJudge, dailyPick, parseGameText, encMoves, decMoves, onSquare, statusAt, posAt, newGame, get lesson() { return lesson; }, get puzzle() { return puzzle; }, get sel() { return sel; }, startLesson, startPuzzle, lessonsReady, puzzlesReady, get LESSONS() { return LESSONS; }, get PUZZLES() { return PUZZLES; }, playMove, viewAt };

// clicking the dimmed area outside a dialog does the same as its close button
function dismissOverlay(o) {
  const OUTSIDE = { newOverlay: '#btnCancelNew', resultOverlay: '#btnReview', pasteOverlay: '#pasteCancel', puzzleOverlay: '#pzClose', rulesOverlay: '#rulesClose' };
  if (o.id === 'lessonOverlay') { const done = document.querySelector('#lessonDoneView'); if (done && !done.classList.contains('hidden')) document.querySelector('#btnLessonQuit2').click(); else document.querySelector('#btnLessonClose').click(); return; }
  const b = OUTSIDE[o.id] && document.querySelector(OUTSIDE[o.id]);
  if (b) b.click(); else o.classList.remove('show');
}
document.querySelectorAll('.overlay').forEach(o => {
  let down = false;
  o.addEventListener('pointerdown', e => { down = e.target === o; });
  o.addEventListener('click', e => { if (e.target !== o || !down) return; down = false; dismissOverlay(o); });
});
// the game title in the header: back to the board from lessons, puzzles and dialogs
function backToBoard() {
  document.querySelectorAll('.overlay.show').forEach(o => dismissOverlay(o));
  if (lesson || puzzle) quitSpecial();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
(() => {
  const h = document.querySelector('.brand h1.to-board'); if (!h) return;
  h.addEventListener('click', backToBoard);
  h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); backToBoard(); } });
})();
// "対局" button: if a game is in progress (or a past move is on screen) ask whether to continue from here or start over
function rsInProgress() { return !lesson && !puzzle && moves.length > 0 && !gameOver(moves.length); }
function rsViewing() { return !lesson && !puzzle && reviewing; }
function rsOpen() {
  if (settings.mode === 'online') { openNewDialog(); return; }
  if (!rsInProgress() && !rsViewing()) { openNewDialog(); return; }
  document.querySelector('#rsText').textContent = rsViewing() ? t('rs.viewing', { n: cur }) : t('rs.playing', { n: moves.length });
  document.querySelector('#resumeOverlay').classList.add('show');
}
document.querySelector('#rsCancel').onclick = () => document.querySelector('#resumeOverlay').classList.remove('show');
document.querySelector('#rsRestart').onclick = () => { document.querySelector('#resumeOverlay').classList.remove('show'); openNewDialog(); };
document.querySelector('#rsResume').onclick = () => { document.querySelector('#resumeOverlay').classList.remove('show'); if (rgame || settings.mode === 'online') { if (reviewing) resumeHere(); return; } openNewDialog(true); };   // the settings dialog in resume mode (rated games go on as they are)
// record navigation (first / prev / play / next / last) under the evaluation graph, with ← → ↑ ↓ and Space
let playTimer = 0;
function stopPlay() { clearInterval(playTimer); playTimer = 0; const b = document.querySelector('#navPlay'); if (b) b.classList.remove('playing'); }
function navGo(what) {
  if (lesson || puzzle) return;
  if (ken && kenOk()) { if (what === 'prev') kenBack(); return; }   // exploring: ◀ takes one explored move back, the rest waits for 元に戻す
  const N = moves.length;
  if (what === 'play') {
    if (playTimer) { stopPlay(); return; }
    if (cur >= N) viewAt(0);
    document.querySelector('#navPlay').classList.add('playing');
    playTimer = setInterval(() => { if (lesson || puzzle || cur >= moves.length) { stopPlay(); return; } viewAt(cur + 1); }, 1000);
    return;
  }
  stopPlay();
  const to = what === 'first' ? 0 : what === 'last' ? N : what === 'prev' ? cur - 1 : cur + 1;
  if (to < 0 || to > N || to === cur) return;
  viewAt(to);
}
document.querySelector('#navBar').addEventListener('click', e => { const b = e.target.closest('button[data-n]'); if (b) navGo(b.dataset.n); });
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
  if (document.querySelector('.overlay.show')) return;
  if (lesson && lesson.study) {
    const k = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowDown: 'first', ArrowUp: 'last', ' ': 'auto' }[e.key];
    if (k === undefined) return;
    e.preventDefault(); if (tg && tg.blur && tg !== document.body) tg.blur();
    stGo(k);
    return;
  }
  if (lesson || puzzle) return;
  const k = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'last', ArrowDown: 'first', ' ': 'play' }[e.key];
  if (!k) return;
  if (ken && kenOk()) { e.preventDefault(); return; }   // exploring: the record keys are off (use ◀ / 元に戻す in the box)
  e.preventDefault(); if (tg && tg.blur && tg !== document.body) tg.blur();
  navGo(k);
});
window.addEventListener('resize', () => renderFx());
