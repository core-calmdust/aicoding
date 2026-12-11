'use strict';
// Janggi (Korean chess) — page script, forked from board/xiangqi/app.js (the same structure: board + side panel, AI (20 steps)
// in Web Workers, rated games vs the AI, lessons, puzzles (PZBook v2), post-game review with a coach, share / paste,
// daily puzzle; online play: online.js + online-ui.js, 準備中). Janggi differences: the horse / elephant set-up (상차림)
// chosen before the game (settings.setup; the AI picks its own), no draws (repetition / long games are decided by the
// points), a pass only when a side cannot move.
// ====================================================================== rules (shared with the engine)
const E = window.JanggiEngine, WIN = E.WIN, WINT = E.WINT;
const P1 = 1, P2 = 2;                 // P1 = Cho 楚 (blue, moves first), P2 = Han 漢 (red)
const mFrom = E.mFrom, mTo = E.mTo;
const colorOf = E.colorOf, typeOf = E.typeOf;
let gv = 'standard';
let HB = null;                        // PC header bar (shared/headerbar.js)
let startSpec = null;                 // lesson / puzzle start position (FEN; null = the normal starting position)
let moves = [];                       // game record (move numbers, see engine.js)
let cur = 0;                          // number of moves shown
let flip = false;                     // board seen from Black's side (Black at the bottom)
function setVariant() { gv = 'standard'; }
const startKey = () => startSpec || '';
const keyOf = i => startKey() + '|' + moves.slice(0, i).join(',');
let posCache = { key: '' };
function posAt(i) {
  const key = keyOf(i);
  if (posCache.key === key) return posCache;
  const r = E.replay(startSpec, moves.slice(0, i));
  posCache = { key, pos: r.pos, hashes: r.hashes };
  return posCache;
}
const judgeCache = new Map();
// {over, winner, draw, why}
function statusAt(i) {
  if (!inStudy()) {
    if (manualEnd && manualEnd.n === moves.length && i === moves.length && !lesson && !puzzle && settings.mode !== 'online') return manualEnd;
    if (settings.mode === 'online' && window.olOver && i === moves.length && !lesson && !puzzle) { const o = olOver(); if (o) return o; }
    if (rgame && rgame.over && i === moves.length && !lesson && !puzzle) return rgame.over;
  }
  const key = keyOf(i);
  if (judgeCache.has(key)) return judgeCache.get(key);
  const { pos, hashes } = posAt(i);
  const st = E.judge(pos, hashes, startSpec, moves.slice(0, i));
  if (judgeCache.size > 3000) judgeCache.clear();
  judgeCache.set(key, st);
  return st;
}
const toMoveAt = i => posAt(i).pos.turn;
// notation: Korean coordinates (row 1..0 from the top, file 1..9 from the left, Cho's view) with the piece: hanja, or hangul in Korean
const notaStyle = () => settings.nota && settings.nota !== 'auto' ? settings.nota : LANG === 'ko' ? 'kr' : 'hj';
function mvAt(i) { return E.name(posAt(i).pos, moves[i], notaStyle()); }
function mvIn(pos, m) { return E.name(pos, m, notaStyle()); }
const isCapAt = i => !E.isPass(moves[i]) && !!posAt(i).pos.at(mTo(moves[i]));

// ====================================================================== state
const STORE = 'aicoding-janggi';
const settings = { mode: 'ai', rule: 'standard', setup: 3, color: 1, level: 6, level2: 6, anim: true, sound: true, hint: false, eval: true, coach: true, last: true, threat: false, num: true, lang: '', bd: 'wood', pcs: 'wood', nota: 'auto' };
const SUPPORTED = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
function detectLang() { const n = (navigator.language || 'ja').toLowerCase(); if (/^zh-(tw|hk|mo|hant)/.test(n)) return 'zh-TW'; return ['ja', 'zh', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'].find(c => n.startsWith(c)) || 'en'; }
let LANG = detectLang();
const AIW = () => ({ ru: 'ИИ', tr: 'YZ' })[LANG] || 'AI';   // the word "AI" in displayed player labels (ru / tr use their own abbreviation; saved records keep 'AI')
function t(k, v) { let x = (I18N[LANG] || I18N.en)[k]; if (x === undefined) x = I18N.en[k]; if (x === undefined) x = I18N.ja[k]; if (x === undefined) return k; if (v && typeof x === 'string') x = x.replace(/\{(\w+)\}/g, (_, y) => v[y] !== undefined ? v[y] : ''); return x; }
const pname = p => t(p === P1 ? 'p1' : 'p2');
// AI strength: 20 steps, 15級 (1) … 1級 (15), 初段 (16) … 五段 (20)
const LV_MAX = 23;
// 天上 (2026-11-22, common rule: claude/game-conventions-addendum.md「天上レベル」): Lv.1–20 are the levels people play; 天上Ⅰ〜Ⅲ
// (the learned evaluation: Lv.19・20's settings and 20 s) are the AI's benchmark / research — not for people, no rewards
const LV_HUMAN = 20;
const TENJO_W = {"ja": "天上", "en": "Celestial", "zh": "天上", "zh-TW": "天上", "ko": "천상", "es": "Celestial", "fr": "Céleste", "pt": "Celestial", "de": "Himmlisch", "hi": "दिव्य", "ar": "سماوي", "ru": "Небесный", "id": "Surgawi", "tr": "Semavi"};
const tenjoName = (n, l) => (TENJO_W[l] || TENJO_W.en) + (/^(ja|zh|zh-TW)$/.test(l) ? 'ⅠⅡⅢⅣⅤⅥⅦⅧ'[n - LV_HUMAN - 1] : ' ' + ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][n - LV_HUMAN - 1]);
const LVD_TOP = { ja: '最強：全CPUコアで長時間、深く読む', en: 'Strongest: long, deep search on every CPU core', zh: '最强：用所有CPU核心长时间深入计算', 'zh-TW': '最強：用所有CPU核心長時間深入計算', ko: '최강: 모든 CPU 코어로 오래, 깊이 읽음', es: 'Máximo: búsqueda larga y profunda con todos los núcleos', fr: 'Ultime : calcul long et profond sur tous les cœurs', pt: 'Máximo: busca longa e profunda com todos os núcleos', de: 'Höchststufe: lange, tiefe Suche auf allen CPU-Kernen', ru: 'Сильнейший: долгий глубокий расчёт на всех ядрах', tr: 'En güçlü: tüm CPU çekirdekleriyle uzun, derin arama', id: 'Terkuat: pencarian panjang dan dalam dengan semua inti CPU', hi: 'सबसे मज़बूत: सभी CPU कोर पर लंबी, गहरी खोज', ar: 'الأقوى: بحث طويل وعميق بكل أنوية المعالج' };
const LV = i => i > LV_HUMAN ? tenjoName(i, LANG) : 'Lv.' + i;
const LVD = i => i > LV_HUMAN ? LVD_TOP[LANG] || LVD_TOP.en : t('lvd')[i <= 4 ? 0 : i <= 10 ? 1 : i <= 15 ? 2 : 3];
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
function renderBrand() { const tt = t('title'); $('#brandTitle').textContent = tt; $('#brandSub').textContent = t('sub'); const h1 = $('#brandTitle').closest('h1'); if (h1) h1.style.setProperty('--tl', Math.max(14, tt.length)); }   // (the portal skin moves the h1 into its top bar)
let humanColor = P1;
let reviewing = false;
let manualEnd = null;    // resignation / agreed draw in a game vs the AI or between two players: { over, winner, draw, why, n }
let aiVals = [];         // the AI's own search values (its view), newest last: for its draw offers and resignations
let evals = [];          // evals[i] = evaluation after i moves (Red's view)
let busyToken = 0;
let lesson = null, puzzle = null;
let rtHold = false;      // a rated game restored on page load: its clock waits for the first move
let rgame = null;        // rated game vs the AI: { id, lv, or, my, tag, ct: [ms, ms], t, over, done }
let gameOverShown = false;
let sel = null;          // human input in progress: { from, cands: [moves] }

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
    if (Array.isArray(d.moves)) {
      startSpec = typeof d.start === 'string' ? d.start : null;
      if (!validMoves(d.moves)) return false;
      moves = d.moves; humanColor = d.humanColor || 1; manualEnd = d.end && d.end.n === d.moves.length ? d.end : null; evals = Array.isArray(d.evals) ? d.evals : [];
      rgame = d.rated && d.rated.id ? d.rated : null; if (rgame && !rgame.over) { rgame.t = Date.now(); rtHold = true; }
      cur = moves.length; gameOverShown = statusAt(cur).over;
      return true;
    }
  } catch (e) {}
  return false;
}
function save() {
  if (inStudy()) return;
  if (settings.mode === 'online') { try { const d = JSON.parse(localStorage.getItem(STORE) || '{}'); d.settings = Object.assign({}, settings, { mode: 'pvp' }); localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} return; }
  if (lesson || puzzle) { try { const d = JSON.parse(localStorage.getItem(STORE) || '{}'); d.settings = settings; localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} return; }
  try { localStorage.setItem(STORE, JSON.stringify({ settings, rule: gv, start: startSpec, moves, humanColor, evals: evals.slice(0, moves.length + 1), rated: rgame, end: manualEnd })); } catch (e) {}
}

// ====================================================================== engine workers
let jobId = 0;
const ENGINE_URL = 'engine.js?v=8';
function makeWorker() {
  const w = new Worker(ENGINE_URL);
  w.jobs = new Map();
  w.onmessage = e => {
    const m = e.data, j = w.jobs.get(m.id); if (!j) return;
    if (m.type === 'progress') { j.onProgress && j.onProgress(m); return; }
    w.jobs.delete(m.id); noteNps(m.nodes, performance.now() - j.t0); j.resolve(m);
  };
  return w;
}
// search speed of the last engine search (nodes per second, all threads), shown quietly at the end of the info line
let lastNps = 0;
const npsText = () => lastNps ? '  ·  ' + (lastNps >= 1e6 ? (lastNps / 1e6).toFixed(1) + 'M' : Math.round(lastNps / 1e3) + 'k') + ' nps' : '';
function noteNps(nodes, ms) {
  if (!(nodes > 50000 && ms > 20)) return;
  lastNps = nodes / ms * 1000;
  const el = document.getElementById('infoLine'); if (el && el.dataset.base !== undefined) el.textContent = el.dataset.base + npsText();
}
let aiW = makeWorker(), anaW = makeWorker();
// multi-threaded search (shared/mtengine.js; common rule 2026-11-08「本編のマルチスレッド」): analysis, hints, the coach, the
// review box and the levels with a time limit (Lv.19・20, rated games too) go to the pool of threads when it is free (the
// lead keeps the level's own limits; the helpers fill the shared table, so it reads deeper in the same time). The levels
// decided by depth / positions only (Lv.1–18) stay on the one-thread workers.
const MTP = window.MTEngine ? MTEngine.use({
  wasm: 'engine_mt.wasm?v=9', lead: ENGINE_URL + '&mt=1', helper: 'mt-helper.js?v=4', slot: 2 << 20, initial: 1152, maximum: 16384,   // maximum = engine_mt.wasm's (1 GiB)
  imports: mem => ({ env: { memory: mem, now: () => Date.now(), progress: () => {} } }),
  help: m => { const L = m.type === 'think' ? m.cfg || E.LEVELS[m.level] || {} : { s: 1 }; return { io: E.setupIO(m.start, m.moves || [], []), nn: m.type === 'think' ? (E.netFor(L) ? 1 : 0) : 1 }; },   // (the evaluation the lead uses: engine.js wNN)
}) : null;
const mtLevel = lv => { const L = E.LEVELS[lv]; return !!(L && L.s && L.ms); };   // a level with a time limit (Lv.19・20)
function mtWants(which, msg) {
  if (msg.type === 'analyze' || msg.type === 'multipv' || msg.type === 'mpvLoop') return true;
  if (msg.type !== 'think') return false;
  if (msg.cfg) return msg.cfg.threads > 1 || !!msg.cfg.ponder;   // PRO: its own thread count with any limit (ponder: on the pool, whose table pondering filled)
  return mtLevel(msg.level) || (which === 'ana' && msg.level === COACH_DEEP);   // (rated games too: the user's decision 2026-11-08; the coach's deeper pass)
}
function request(which, msg, onProgress) {
  const mp = MTP && mtWants(which, msg) && MTP.pool(which === 'ai' ? 'ai' : null);
  if (mp) { const t0 = performance.now(), full = { start: startSpec, ...msg, ...(msg.cfg ? { mtThreads: msg.cfg.threads } : {}) }; return mp.run(full, onProgress, which).then(r => { if (r) noteNps(r.nodes, performance.now() - t0); return r === undefined ? requestW(which, full, onProgress) : r; }); }
  return requestW(which, msg, onProgress);
}
function requestW(which, msg, onProgress) {   // (the one-thread workers)
  const w = which === 'ai' ? aiW : anaW;
  return new Promise(resolve => { const id = ++jobId; w.jobs.set(id, { resolve, onProgress, t0: performance.now() }); w.postMessage({ start: startSpec, ...msg, id }); });
}
function cancelWorker(which) {
  if (MTP) MTP.cancel(which);
  const w = which === 'ai' ? aiW : anaW;
  if (!w.jobs.size) return;
  w.terminate();
  w.jobs.forEach(j => j.resolve(null));
  if (which === 'ai') aiW = makeWorker(); else anaW = makeWorker();
}
const anaCache = new Map();
// PRO's 先読み (ponder, shared/ponder.js): on the human's turn the threads read on — after the reply the AI expects, else here
let aiReply = null;   // { key: the position after the AI's move, reply }
const pdAI = () => humanColor === P1 ? P2 : P1;
const PONDER = window.Ponder && MTP ? Ponder.attach({ mtp: MTP,
  want: () => { if (settings.mode !== 'ai' || rgame || lesson || puzzle || reviewing || thinking || inStudy() || cur !== moves.length || isAIColor(toMoveAt(cur)) || gameOver(cur)) return false; const c = proCfg(levelFor(pdAI())); return !!(c && c.ponder); },
  key: () => keyOf(cur),
  job: cap => {
    const pc = proCfg(levelFor(pdAI())); if (!pc || !pc.s) return null;   // (not for the root-scoring weak steps)
    const cfg = Object.assign({}, pc, { d: 99, ms: cap }); ['nk', 'dx', 'book', 'noise', 'blunder', 'look', 'hand'].forEach(k => delete cfg[k]);
    let mv = moves.slice(0, cur), target = null;
    if (aiReply && aiReply.key === keyOf(cur) && aiReply.reply != null) {
      try { const p = E.replay(startSpec, mv).pos, m = aiReply.reply; if (p.moves().includes(m) && E.replay(startSpec, mv.concat([m])).pos.moves().length) { mv = mv.concat([m]); target = keyOf(cur) + (cur ? ',' : '') + m; } } catch (e) {}
    }
    return { msg: { type: 'think', start: startSpec, moves: mv, level: levelFor(pdAI()), cfg, mtThreads: pc.threads }, target };
  } }) : null;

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
// wooden "clack" of a disc set down on the board; delay in ms
function sPlace(soft, delay) { if (!settings.sound) return; const a = ctx(); if (!a) return; const t0 = a.currentTime + (delay || 0) / 1000, v = soft ? 0.12 : 0.36; tone(a, t0, 340, 130, 0.12, v); noise(a, t0, 0.035, v * 1.2, 2200, 1.2); }
function sTake(delay) { if (!settings.sound) return; const a = ctx(); if (!a) return; const t0 = a.currentTime + (delay || 0) / 1000; tone(a, t0, 210, 80, 0.2, 0.28); noise(a, t0, 0.08, 0.2, 700, 0.8, 'lowpass'); }
function sCheck(delay) { if (!settings.sound) return; const a = ctx(); if (!a) return; const t0 = a.currentTime + (delay || 0) / 1000; [880, 1174.7].forEach((f, i) => tone(a, t0 + i * 0.09, f, 0, 0.35, 0.09, 'triangle')); }
function sOk() { if (!settings.sound) return; const a = ctx(); if (!a) return; const t0 = a.currentTime; [659.25, 880, 1318.5].forEach((f, i) => tone(a, t0 + i * 0.07, f, 0, 0.5, 0.1, 'triangle')); }
function playChime(win) {
  if (!settings.sound) return;
  const a = ctx(); if (!a) return;
  const t0 = a.currentTime + 0.05, notes = win ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [392, 349.23, 311.13, 261.63];
  notes.forEach((fr, i) => tone(a, t0 + i * (win ? 0.1 : 0.16), fr, 0, 0.7, 0.16, win ? 'triangle' : 'sine'));
}
function playTick() { if (!settings.sound) return; const a = ctx(); if (!a) return; tone(a, a.currentTime, 880, 0, 0.08, 0.05, 'triangle'); }

// ====================================================================== DOM / board
const $ = s => document.querySelector(s);
const boardEl = $('#board'), piecesEl = $('#pieces'), fxEl = $('#fx'), linesEl = $('#lines');
const reduceMotion = false /* site rule: animations are never skipped for the OS reduce-motion setting */;
const animOn = () => settings.anim && !reduceMotion;
// display row / column of a point (Black's back rank on top unless flipped)
const dRC = i => { const r = Math.floor(i / 9), c = i % 9; return flip ? [9 - r, 8 - c] : [r, c]; };
const ptX = i => (dRC(i)[1] + 0.5) / 9 * 100, ptY = i => (dRC(i)[0] + 0.5) / 10 * 100;
function placeAt(el, i) { el.style.left = ptX(i) + '%'; el.style.top = ptY(i) + '%'; }
// piece glyphs: the hanja of the pieces (Cho 楚 / Han 漢) and simple icons for the "modern" set
const GLYPH = { r: ' 楚士象馬車包卒', b: ' 漢士象馬車包兵' };
const glyph = p => GLYPH[colorOf(p) ? 'b' : 'r'][typeOf(p)];
const ICON = {
  1: '<path d="M4 18 5 8l4 4 3-6 3 6 4-4 1 10z"/><path d="M4 21h16"/>',
  2: '<path d="M12 3 20 7v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/><path d="M8.5 8.5 15.5 15.5M15.5 8.5 8.5 15.5"/>',
  3: '<path d="M5 15c0-6 4-10 9-10 4 0 6 3 6 6 0 2-1 3-3 3h-1v4c0 2-1 3-2 3"/><path d="M14 14c0 3-2 5-5 5"/><circle class="f" cx="15.5" cy="9" r="1.2"/>',
  4: '<path d="M7 21c0-4 1-6 3-8-2 0-4-1-4-3 0-3 3-6 7-7l1 2c3 1 5 4 5 8v8"/><circle class="f" cx="11.5" cy="8" r="1.1"/>',
  5: '<path d="M6 21V10h12v11M6 10V5h2.5v2h2V5h3v2h2V5H18v5"/><path d="M4 21h16"/>',
  6: '<circle cx="8" cy="17" r="3.2"/><path d="M10 14 20 7l1 2-9 7"/><path d="M4 21h9"/>',
  7: '<circle cx="12" cy="7" r="3"/><path d="M8.5 21c0-5 1.5-8 3.5-10 2 2 3.5 5 3.5 10z"/><path d="M6 21h12"/>',
};
const iconSvg = tp => `<svg viewBox="0 0 24 24">${ICON[tp]}</svg>`;
function drawLines() {
  boardEl.style.setProperty('--S', 9);
  const L = (x1, y1, x2, y2, c) => `<line class="${c || 'ln'}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  let s = '';
  s += `<rect class="ln2" x="0.4" y="0.4" width="8.2" height="9.2"/>`;
  for (let r = 0; r < 10; r++) s += L(0.5, r + 0.5, 8.5, r + 0.5);
  for (let c = 0; c < 9; c++) s += L(c + 0.5, 0.5, c + 0.5, 9.5);   // (no river: the files run through)
  // the palaces: both diagonals (the generals, guards, chariots, cannons and soldiers move along them)
  s += L(3.5, 0.5, 5.5, 2.5, 'ln pl') + L(5.5, 0.5, 3.5, 2.5, 'ln pl') + L(3.5, 7.5, 5.5, 9.5, 'ln pl') + L(5.5, 7.5, 3.5, 9.5, 'ln pl');
  // the starting points of the soldiers and cannons: small cross marks (as many janggi boards)
  const mk = (r, c) => { let o = ''; const x = c + 0.5, y = r + 0.5, a = 0.08, b = 0.2; for (const dx of [-1, 1]) { if ((dx < 0 && c === 0) || (dx > 0 && c === 8)) continue; for (const dy of [-1, 1]) o += `<path class="mk" d="M${x + dx * a} ${y + dy * b}V${y + dy * a}H${x + dx * b}"/>`; } return o; };
  for (const [r, c] of [[2, 1], [2, 7], [7, 1], [7, 7], [3, 0], [3, 2], [3, 4], [3, 6], [3, 8], [6, 0], [6, 2], [6, 4], [6, 6], [6, 8]]) { const [dr, dc] = flip ? [9 - r, 8 - c] : [r, c]; s += mk(dr, dc); }
  // the files (1..9 from the left) and rows (1..9, 0 from the top) of the Korean notation, from Cho's view
  let top = '', bot = '';
  for (let c = 0; c < 9; c++) { const f = flip ? 9 - c : c + 1; top += `<span>${f}</span>`; bot += `<span>${f}</span>`; }
  $('#fnumTop').innerHTML = top; $('#fnumBot').innerHTML = bot;
  $('#frame').classList.toggle('no-num', !settings.num);
  linesEl.setAttribute('viewBox', '0 0 9 10');
  linesEl.innerHTML = s;
  boardEl.classList.toggle('no-num', !settings.num);
}
function setFlip(f) { if (f === flip) return; flip = f; drawLines(); syncPieces(posAt(cur).pos, true); }
const flipFor = () => flipAuto() !== !!(window.FlipBtn && FlipBtn.on());   // + the 盤面反転 button (shared/flipbtn.js)
function flipAuto() {   // own pieces at the bottom: the human's colour in games vs the AI, the solver in lessons / puzzles
  if (puzzle) return puzzle.me === P2;
  if (lesson) return lesson.me === P2;
  if (settings.mode === 'online' && window.olMyColor) return olMyColor() === P2;
  if (settings.mode === 'ai') return humanColor === P2;
  return false;
}
const pcEls = new Map();      // point -> element
let shownKey = '';
function newPiece(code) {
  const el = document.createElement('div'); el.className = 'pc p' + (colorOf(code) ? 2 : 1) + ' t' + typeOf(code);   // (t1 general: big, t2 / t7 guard / soldier: small)
  el.innerHTML = `<span class="ch">${glyph(code)}</span><i class="ic">${iconSvg(typeOf(code))}</i><i class="a3d"></i>`; el.dataset.k = code; return el;
}
function syncPieces(pos, force) {
  for (const [i, el] of pcEls) if (force || pos.at(i) !== +el.dataset.k) { el.remove(); pcEls.delete(i); }
  for (let i = 0; i < 90; i++) { const k = pos.at(i); if (k && !pcEls.has(i)) { const el = newPiece(k); placeAt(el, i); piecesEl.appendChild(el); pcEls.set(i, el); } }
  for (const [i, el] of pcEls) { placeAt(el, i); el.getAnimations && el.getAnimations().forEach(a => a.cancel()); el.classList.remove('sel', 'dim', 'threat', 'incheck'); el.style.opacity = ''; }
}
const SLIDE = 300;
function moveDur(m, pos) { return animOn() ? SLIDE + (pos && pos.at(mTo(m)) ? 60 : 0) : 60; }
// animate move m from position `before` (the pieces map shows `before`)
function animateMove(m, before) {
  if (E.isPass(m)) return false;
  const f = mFrom(m), tt = mTo(m), el = pcEls.get(f);
  if (!el) return false;
  const r0 = boardEl.getBoundingClientRect(), ux = r0.width / 9, uy = r0.height / 10;
  const pt = i => { const [r, c] = dRC(i); return [(c + 0.5) * ux, (r + 0.5) * uy]; };
  const vic = pcEls.get(tt);
  pcEls.delete(f); placeAt(el, tt); pcEls.set(tt, el);
  el.classList.remove('sel'); el.style.zIndex = 5;
  const [ex, ey] = pt(tt), [sx, sy] = pt(f);
  const hop = typeOf(before.at(f)) === E.HORSE || typeOf(before.at(f)) === E.ELEPHANT;
  if (el.animate) el.animate(hop ? [{ transform: `translate(${sx - ex}px,${sy - ey}px)` }, { transform: `translate(${(sx - ex) / 2}px,${(sy - ey) / 2}px) scale(1.12)` }, { transform: 'none' }] : [{ transform: `translate(${sx - ex}px,${sy - ey}px)` }, { transform: 'none' }], { duration: SLIDE, easing: 'cubic-bezier(.3,.7,.3,1)' });
  if (vic) {
    if (vic.animate) { const an = vic.animate([{ transform: 'none', opacity: 1, filter: 'brightness(1)' }, { transform: 'scale(1.1)', opacity: 1, filter: 'brightness(1.4)', offset: 0.4 }, { transform: 'scale(.3)', opacity: 0, filter: 'brightness(.6)' }], { duration: 300, delay: SLIDE - 90, easing: 'ease-in', fill: 'forwards' }); an.onfinish = () => vic.remove(); }
    else vic.remove();
    sTake(SLIDE - 60);
  }
  sPlace(false, SLIDE - 40);
  setTimeout(() => { el.style.zIndex = ''; }, moveDur(m, before));
  return true;
}
function capturedOf(pos) {   // pieces of each colour missing against the start position: { 0: [types], 1: [types] }
  const st = E.Pos.from(startSpec), out = { 0: [], 1: [] };
  for (const c of [0, 1]) for (let tp = 2; tp <= 7; tp++) { let a = 0, b = 0; for (let s = 0; s < 90; s++) { if (st.at(s) === (tp | (c << 3))) a++; if (pos.at(s) === (tp | (c << 3))) b++; } for (let k = 0; k < a - b; k++) out[c].push(tp); }
  return out;
}
function renderReserves(pos) {
  // captured pieces, shown on the capturer's side of the board (bottom row = the player at the bottom)
  const cap = capturedOf(pos), ORDER = [5, 6, 4, 3, 2, 7];
  for (const p of [P1, P2]) {
    const c = p - 1, list = cap[c].slice().sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
    const bottom = flip ? P2 : P1, el = $(3 - p === bottom ? '#res1' : '#res2');   // next to the player who captured them
    const west = settings.pcs === 'west';
    let s = ''; for (const tp of list) s += `<span class="rv p${p}" data-k="${tp | (c << 3)}">${west ? iconSvg(tp) : glyph(tp | (c << 3))}</span>`;
    el.innerHTML = s;
    el.title = list.length ? t('captured', { c: pname(p), n: list.length }) : '';
    el.classList.remove('turn');
  }
}
function renderBoard(anim) {
  const want = flipFor(); if (want !== flip) { flip = want; drawLines(); pcEls.forEach(el => el.remove()); pcEls.clear(); }
  const { pos } = posAt(cur), key = keyOf(cur);
  const prev = shownKey; shownKey = key;
  const m = cur > 0 ? moves[cur - 1] : -1;
  let done = false;
  if (anim && animOn() && m >= 0 && prev === keyOf(cur - 1)) {
    const before = posAt(cur - 1).pos;
    done = animateMove(m, before);
    if (done) for (let i = 0; i < 90; i++) if (!!pos.at(i) !== pcEls.has(i)) { done = false; break; }
    if (done && pos.inCheck()) sCheck(SLIDE + 40);
  } else if (anim && m >= 0 && prev === keyOf(cur - 1)) {
    sPlace(); if (isCapAt(cur - 1)) sTake(80); if (pos.inCheck()) sCheck(120);
  }
  if (!done) syncPieces(pos);
  boardEl.classList.toggle('hide-last', !settings.last);
  $('#frame').classList.toggle('no-num', !settings.num);
  renderReserves(pos);
  renderFx();
  boardEl.classList.toggle('can', canHumanPlay());
}

// ---------------------------------------------------------------- fx: last move, selection, hints, marks
let hintList = null;
let lessonMarks = [];          // {at, cls} rings / {arrow: [from, to], cls}
let labelList = null;          // explicit labels: [{at, big, small, cls}]
const NS = 'http://www.w3.org/2000/svg';
function fxDiv(cls, i) { const d = document.createElement('div'); d.className = cls; placeAt(d, i); fxEl.appendChild(d); return d; }
function fxSvg() { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'fxsvg'); s.setAttribute('viewBox', '0 0 9 10'); fxEl.appendChild(s); return s; }
const cXY = i => { const [r, c] = dRC(i); return [c + 0.5, r + 0.5]; };
function svgArrow(svg, path, cls) {
  if (!path || path.length < 2) return;
  const pts = path.map(cXY);
  const [x1, y1] = pts[0], [x2, y2] = pts[1], d0 = Math.hypot(x2 - x1, y2 - y1) || 1;
  pts[0] = [x1 + (x2 - x1) / d0 * 0.3, y1 + (y2 - y1) / d0 * 0.3];
  const n = pts.length, [ax, ay] = pts[n - 2], [bx, by] = pts[n - 1], dl = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / dl, uy = (by - ay) / dl;
  const ex = bx - ux * 0.32, ey = by - uy * 0.32; pts[n - 1] = [ex, ey];
  const h = 0.2;
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', 'M' + pts.map(q => q[0].toFixed(3) + ',' + q[1].toFixed(3)).join('L') + `M${ex - ux * h - uy * h * 0.8},${ey - uy * h + ux * h * 0.8}L${ex},${ey}L${ex - ux * h + uy * h * 0.8},${ey - uy * h - ux * h * 0.8}`);
  p.setAttribute('class', 'arrow ' + (cls || '')); p.setAttribute('stroke-width', 0.08); p.setAttribute('stroke-linejoin', 'round'); svg.appendChild(p);
}
const mPath = m => [mFrom(m), mTo(m)];
function renderFx() {
  fxEl.innerHTML = '';
  const { pos } = posAt(cur), st = statusAt(cur), m = cur > 0 ? moves[cur - 1] : -1;
  const svg = fxSvg(); $('#millfx').innerHTML = '';
  for (const [, el] of pcEls) el.classList.remove('dim', 'sel', 'threat', 'incheck');
  if (m >= 0 && !sel && !E.isPass(m)) { fxDiv('sqfx lastf', mFrom(m)); fxDiv('sqfx last', mTo(m)); }
  if (!st.over && pos.inCheck()) { const k = pos.k[pos.side]; if (k >= 0) { fxDiv('sqfx chk', k); const el = pcEls.get(k); if (el) el.classList.add('incheck'); } }
  if (st.over && st.winner) for (const [i, el] of pcEls) if ((colorOf(pos.at(i)) ? P2 : P1) !== st.winner) el.classList.add('dim');
  if (settings.threat && !st.over && !lesson && !puzzle && !sel) for (const c of [0, 1]) for (const i of E.threats(pos, c)) { const el = pcEls.get(i); if (el) el.classList.add('threat'); }
  if (sel) {
    const el = pcEls.get(sel.from); if (el) el.classList.add('sel');
    for (const c of sel.cands) fxDiv(pos.at(mTo(c)) ? 'dest cap' : 'dest', mTo(c));
  }
  for (const k of lessonMarks) { if (k.arrow) svgArrow(svg, k.arrow, k.cls); else fxDiv('mark ' + k.cls, k.at); }
  if (labelList) drawLabels(labelList);
  else if (!drawRvbFx(svg) && !drawReviewFx(svg) && hintList && !st.over) drawHints(hintList, svg);
  if (window.XqCoach && !labelList) XqCoach.fx(svg);   // coach: the hovered candidate's arrow
  renderPrompt();
}
function renderPrompt() {
  const el = $('#prompt'); let s = '';
  if (canHumanPlay() && !lesson) { const { pos } = posAt(cur); if (pos.inCheck()) s = t('pick.inCheck'); }
  el.textContent = s; el.classList.toggle('show', !!s);
}
// value label for an engine value (mover's view)
function valLabel(v) {
  if (v > WINT) return { cls: 'win', big: t('h.win'), small: v < WINT + 1000 ? t('h.in', { n: (WIN - v + 1) >> 1 }) : '' };
  if (v < -WINT) return { cls: 'loss', big: t('h.loss'), small: -v < WINT + 1000 ? t('h.in', { n: (WIN + v) >> 1 }) : '' };
  if (v > WINT - 1000) return { cls: 'win', big: t('h.win'), small: '' };
  if (v < -(WINT - 1000)) return { cls: 'loss', big: t('h.loss'), small: '' };
  const x = v / 100; return { cls: 'heur' + (x < -0.05 ? ' neg' : ''), big: (x > 0.05 ? '+' : '') + (Math.abs(x) < 0.05 ? '0' : x.toFixed(1)), small: '' };
}
// labels on the landing points: the selected piece's moves, or the best few moves
function hintGroups(list) {
  let L = list;
  if (sel) L = list.filter(e => mFrom(e.m) === sel.from);
  else L = list.slice().sort((a, b) => b.v - a.v).slice(0, 4);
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
  if (!sel) { let bm = null; for (const e of list) if (!bm || e.v > bm.v) bm = e; if (bm) svgArrow(svg, mPath(bm.m), 'ok'); }
}
function drawLabels(list) { for (const L of list) { const d = fxDiv('hintlbl ' + L.cls + (pcEls.has(L.at) ? ' on-pc' : ''), L.at); d.innerHTML = `<b>${L.big}</b>${L.small ? `<small>${L.small}</small>` : ''}`; } }

// evaluation (Red's view): {s in [-1,1], kind, side, n}
function sOfV(v) { return v > WINT ? 0.9 + 0.1 * Math.min(1, 6 / (WIN - v + 1)) : v < -WINT ? -(0.9 + 0.1 * Math.min(1, 6 / (WIN + v + 1))) : v > WINT - 1000 ? 0.88 : v < -(WINT - 1000) ? -0.88 : Math.tanh(v / 800) * 0.82; }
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
  if (gameOver(cur)) return false;
  if (animating) return false;
  if (inStudy()) return true;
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
  if (settings.mode === 'pvp') return '';
  if (settings.mode === 'watch') return `${AIW()} ${LV(levelFor(p))}${proTag(levelFor(p))}`;
  if (rgame) return p === humanColor ? t('you') + ' · R' + rgame.my : `${AIW()} ${rtLvName(rgame.lv)} · R${rgame.or}`;
  return p === humanColor ? t('you') : `${AIW()} ${LV(settings.level)}${proTag(settings.level)}`;
}
// the pieces of a colour, e.g. "車2 馬2 炮2 兵5"
function handText(pos, p) {
  const c = p - 1, n = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let s = 0; s < 90; s++) { const x = pos.at(s); if (x && colorOf(x) === c) n[typeOf(x)]++; }
  return [5, 4, 6, 7].filter(tp => n[tp]).map(tp => t('pc.' + tp) + n[tp]).join(' ');
}
let thinking = 0, animating = false;
function renderInfo() {
  const { pos } = posAt(cur), st = statusAt(cur), tm = pos.turn, chk = !st.over && pos.inCheck();
  for (const p of [P1, P2]) {
    $('#count' + p).textContent = pos.count(p);
    $('#hand' + p).textContent = handText(pos, p);
    const n = playerName(p); $('#name' + p).textContent = n ? n + ' · ' + pname(p) : pname(p);
    const el = $('#pl' + p);
    el.classList.toggle('active', !st.over && tm === p);
    el.classList.toggle('won', st.winner === p);
    el.classList.toggle('thinking', thinking === p);
    $('#status' + p).textContent = st.winner === p ? t('st.win') : thinking === p ? t('thinking') : (!st.over && tm === p ? (chk ? t('st.check') : '') : '');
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
  renderReview(); rvbRender();
  if (window.XqCoach) XqCoach.render();
  { const il = $('#infoLine'); il.dataset.base = `${t('info.moves', { n: moves.length })}  ·  ${settings.mode === 'ai' ? AIW() + ' ' + LV(levelFor(0)) + (rgame ? ' · ' + t('ng.rated') : '') : settings.mode === 'watch' ? `${LV(settings.level)} vs ${LV(settings.level2)}` : t('ng.pvp')}  ·  ← → ${t('info.browse')}`; il.textContent = il.dataset.base + npsText(); }
  renderBrand();
  if (window.olAfterInfo) olAfterInfo();
  hbInfo(pos, st);
}
// PC header bar: whose turn, pieces of each side, evaluation (when shown), move number
const escHb = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function hbInfo(pos, st) {
  if (!HB || !HB.on) return;
  const tm = pos.turn;
  let h = `<span class="hb-chip"><i class="pdisc p${st.over ? (st.winner || tm) : tm}"></i><b>${escHb(st.over ? (st.winner ? t('hb.won', { c: pname(st.winner) }) : t('res.draw')) : t('hb.turn', { c: pname(tm) }))}</b>${!st.over && pos.inCheck() ? `<small>${escHb(t('st.check'))}</small>` : ''}</span>`;
  for (const p of [P1, P2]) h += `<span class="hb-chip cnt"><i class="pdisc p${p}"></i><b>${pos.count(p)}</b><small>${escHb(handText(pos, p))}</small></span>`;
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
  if (inStudy()) return;
  const svg = $('#graph'), W = 300, H = 74, n = Math.max(moves.length + 1, 30);
  const pts = []; let last = 0;
  for (let i = 0; i <= moves.length; i++) { let v = evalAt(i); if (v == null) v = last; last = v; pts.push([i / (n - 1) * W, H / 2 - v * (H / 2 - 4)]); }
  let path = '', area = '';
  if (pts.length) { path = 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L'); area = path + `L${pts[pts.length - 1][0].toFixed(1)},${H / 2}L0,${H / 2}Z`; }
  const cx = cur / (n - 1) * W;
  svg.innerHTML = `<defs><clipPath id="ctop"><rect x="0" y="0" width="${W}" height="${H / 2}"/></clipPath><clipPath id="cbot"><rect x="0" y="${H / 2}" width="${W}" height="${H / 2}"/></clipPath></defs>
    <path d="${area}" fill="rgba(214,70,55,.55)" clip-path="url(#ctop)"/>
    <path d="${area}" fill="rgba(150,140,130,.42)" clip-path="url(#cbot)"/>
    <line class="zero" vector-effect="non-scaling-stroke" x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}"/>
    <path d="${path}" fill="none" stroke="rgba(240,230,200,.85)" stroke-width="1.4" vector-effect="non-scaling-stroke"/>
    <line class="cur" x1="${cx}" x2="${cx}" y1="0" y2="${H}" vector-effect="non-scaling-stroke"/>`;
}
function renderKifu() {
  if (inStudy()) return;
  const k = $('#kifu');
  if (!moves.length) { k.innerHTML = `<div class="empty">${t('kifu.empty')}</div>`; return; }
  const s0 = E.Pos.from(startSpec).turn;
  let html = '';
  for (let i = 1; i <= moves.length; i++) {
    const p = (i - 1) % 2 === 0 ? s0 : 3 - s0;
    const j = rvOpen && rv && !rv.running ? rvJudge(i - 1) : null, qc = j && j.q ? (j.q === 'bad' ? ' q-bad' : ' q-dub') : '';
    html += `<button data-i="${i}" class="${i === cur ? 'cur' : ''}${qc}" title="${i}${j && j.q ? ' ' + t('q.' + j.q) : ''}"><em>${i}</em><i class="p${p}"></i>${escHb(mvAt(i - 1))}${isCapAt(i - 1) ? '<span class="x">×</span>' : ''}</button>`;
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
function update(anim) { if (!anim) sel = null; renderBoard(anim); renderInfo(); stSync(); document.body.classList.toggle('ai-live', aiGameLive()); if (window.DrawOffer) DrawOffer.sync(); }

// ====================================================================== input (click a piece, then its destination)
function squareAt(clientX, clientY) {
  const r = boardEl.getBoundingClientRect(), ux = r.width / 9, uy = r.height / 10;
  let c = Math.floor((clientX - r.left) / ux), rr = Math.floor((clientY - r.top) / uy);
  if (c < 0 || c > 8 || rr < 0 || rr > 9) return -1;
  if (flip) { c = 8 - c; rr = 9 - rr; }
  return rr * 9 + c;
}
let hoverEl = null;
function setHover(i) {
  if (hoverEl) { hoverEl.remove(); hoverEl = null; }
  if (i < 0 || !canHumanPlay() || !sel) return;
  if (!sel.cands.some(c => mTo(c) === i)) return;
  const { pos } = posAt(cur);
  hoverEl = document.createElement('div'); hoverEl.className = 'hov pc p' + pos.turn; placeAt(hoverEl, i); piecesEl.appendChild(hoverEl);
}
boardEl.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') setHover(squareAt(e.clientX, e.clientY)); });
boardEl.addEventListener('pointerleave', () => setHover(-1));
boardEl.addEventListener('click', e => { const i = squareAt(e.clientX, e.clientY); setHover(-1); onSquare(i); });
function cancelSel() { if (!sel) return; sel = null; renderFx(); }
function onSquare(i) {
  ctx();
  if (!canHumanPlay()) { if (reviewing && !lesson && !puzzle) rsOpen(); return; }
  const { pos } = posAt(cur), me = pos.side;
  if (i < 0) { cancelSel(); return; }
  const v = pos.at(i), mine = v && colorOf(v) === me;
  if (sel) {
    const m = sel.cands.find(c => mTo(c) === i);
    if (m !== undefined) { commit(m); return; }
  }
  if (mine) {
    if (sel && sel.from === i) { cancelSel(); return; }
    const c = pos.movesFrom(i);
    if (!c.length) { toast(pos.inCheck() ? t('cant.check') : t('cant.stuck')); sel = null; renderFx(); return; }
    sel = { from: i, cands: c }; playTick(); renderFx(); return;
  }
  if (!sel) { if (v) toast(t('pick.own')); return; }
  // an illegal destination: explain the common cases
  const pseudo = pos.pseudo(me, false, sel.from).find(x => mTo(x) === i);
  toast(pseudo !== undefined ? (pos.inCheck() ? t('cant.check') : t('cant.self')) : t('cant.move'), 1800);
}
function commit(m) {
  sel = null; setHover(-1);
  if (inStudy()) return studyMove(m);
  if (lesson) return lessonAnswer(m);
  if (puzzle) return puzzleMove(m);
  if (settings.mode === 'online' && window.olHumanMove) return olHumanMove(m);
  playMove(m);
}

// ====================================================================== flow
function newGame(rated) {
  studyEnd(true); wpPaused = false;
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); thinking = 0; animating = false;
  rgame = null; rtHold = false; settings.rsNoRec = false;
  if (rated) rgame = Object.assign(rated, { ct: [RT_CLOCK.base, RT_CLOCK.base], t: Date.now() });
  if (settings.mode === 'ai') humanColor = rated ? (Math.random() < 0.5 ? P1 : P2) : settings.color === 0 ? (Math.random() < 0.5 ? P1 : P2) : settings.color;
  startSpec = gameStartFen();
  moves = []; cur = 0; reviewing = false; evals = []; hintList = null; gameOverShown = false; sel = null; manualEnd = null; aiVals = []; drawAsked = -99;
  hideOverlay('#resultOverlay');
  request('ai', { type: 'newgame' });
  update(false); save();
  afterPosition();
}
// the starting position: each side's horse / elephant set-up (상차림). Yours from the settings; the AI picks its own
// (at random among the four), two players on one device both use the chosen one
function gameStartFen() {
  const mine = settings.setup >= 0 && settings.setup <= 3 ? settings.setup : 3, rnd = () => Math.floor(Math.random() * 4);
  if (settings.mode === 'ai') return humanColor === P1 ? E.startFen(mine, rnd()) : E.startFen(rnd(), mine);
  if (settings.mode === 'watch') return E.startFen(rnd(), rnd());
  return E.startFen(mine, mine);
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
  const st = statusAt(cur), mv = moves;
  // (the dialog only for this game: not when a lesson / puzzle / another game was opened in the meantime)
  if (st.over) setTimeout(() => { if (moves === mv && !lesson && !puzzle) onGameEnd(st); }, d + 450);
  else if (posAt(cur).pos.inCheck() && !lesson && !puzzle) setTimeout(() => toast(t('toast.check'), 900, true), d);
  afterPosition();
}
function afterPosition() {
  const tok = ++busyToken;
  analyzeCurrent(tok);
  maybeAI(tok);
}
async function maybeAI(tok) {
  if (lesson || puzzle || reviewing || wpPaused || inStudy() || gameOver(cur)) return;
  const p = toMoveAt(cur);
  if (!isAIColor(p)) return;
  thinking = p; renderInfo(); boardEl.classList.remove('can');
  const t0 = Date.now(), shown = moves.slice(0, cur);
  const res = await request('ai', { type: 'think', moves: shown, level: levelFor(p), cfg: proCfg(levelFor(p)) });
  if (!res || tok !== busyToken) { if (tok === busyToken) { thinking = 0; renderInfo(); } return; }
  const prevDur = cur > 0 ? moveDur(moves[cur - 1], posAt(cur - 1).pos) : 0;
  const wait = (settings.mode === 'watch' ? Math.max(700, prevDur + 120) : animating ? prevDur : 0) - (Date.now() - t0);   // AIの着手は即時：前の手のアニメが終わるのを待つだけ（観戦だけ間を取る）
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  if (tok !== busyToken) return;
  thinking = 0;
  if (res.move === undefined || res.move < 0) { renderInfo(); return; }
  if (typeof res.v === 'number') { aiVals[cur] = res.v; }
  if (settings.mode === 'ai' && aiResigns(p)) return;
  aiReply = res.reply != null ? { key: keyOf(cur) + (cur ? ',' : '') + res.move, reply: res.reply } : null;
  playMove(res.move);
  if (PONDER) PONDER.kick();
  if (settings.mode === 'ai') aiMaybeOfferDraw(p);
}
// ---------------------------------------------------------------- resignation and draw offers in games vs the AI
let drawAsked = -99;   // ply of the last draw offer (either side), so offers are not repeated every move
const pieces = pos => pos.count(P1) + pos.count(P2);
function aiGameLive() { return settings.mode === 'ai' && !lesson && !puzzle && !gameOver(moves.length) && cur === moves.length; }
// 引き分けの提案（shared/drawoffer.js）：AI 対局（AI が判定）と同じ端末の2人対局（合意）でもメニューから出せる
function drawLiveKind() { return ''; }   // janggi has no draws (repetitions and long games are decided by the points)
window.drawLiveKind = drawLiveKind;
window.drawAgree = () => { if (drawLiveKind() === 'pvp') endManually({ over: true, winner: 0, draw: true, why: 'agree' }); };
function endManually(st) {
  busyToken++; cancelWorker('ai'); thinking = 0;
  st.n = moves.length;
  if (rgame) rgame.over = st; else manualEnd = st;
  save(); update(false); onGameEnd(st);
}
// the AI resigns when it sees a forced mate against it, or is far behind for two moves in a row; not the weakest levels
function aiResigns(p) {
  const lv = levelFor(p), v = aiVals[cur]; if (lv < 6 || typeof v !== 'number') return false;
  const prev = aiVals.slice(0, cur).filter(x => typeof x === 'number').slice(-1)[0];
  const lost = (v < -WINT && WIN + v <= 12) || (v <= -900 && prev !== undefined && prev <= -900);
  if (!lost) return false;
  endManually({ over: true, winner: p === P1 ? P2 : P1, why: 'resign', aiResigned: true });
  return true;
}
// the AI offers a draw in a dead-level ending (nobody can make progress); the player answers in a small dialog
function aiMaybeOfferDraw(p) {
  return;
  const v = aiVals[cur - 1]; if (typeof v !== 'number' || !aiGameLive()) return;
  const pos = posAt(cur).pos;
  if (Math.abs(v) > 25 || pieces(pos) > 12 || pos.quiet < 30 || cur - drawAsked < 30) return;
  drawAsked = cur;
  setTimeout(() => {
    if (!aiGameLive()) return;
    olConfirmAny(t('dr.aiOffer'), t('dr.accept'), () => { if (aiGameLive()) endManually({ over: true, winner: 0, draw: true, why: 'agree' }); }, t('dr.decline'));
  }, 900);
}
// 投了 (common spec, shared/resign.js): "投了しますか？" → はい ends the game as your loss
function canResign() {
  if (lesson || puzzle || inStudy()) return false;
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
// the player: offer a draw (the AI accepts when it is not better)
function playerDraw() {
  return;
  if (cur - drawAsked < 6) { toast(t('dr.wait'), 1800); return; }
  drawAsked = cur;
  const vs = aiVals.filter(x => typeof x === 'number'), v = vs.length ? vs[vs.length - 1] : 0, pos = posAt(cur).pos;
  const ok = cur >= 30 && v <= 30 && (pieces(pos) <= 12 || pos.quiet >= 30 || v <= -150);
  if (ok) { toast(t('dr.accepted'), 1600); endManually({ over: true, winner: 0, draw: true, why: 'agree' }); }
  else toast(t('dr.declined'), 2000);
}
window.aiGameLive = aiGameLive; window.playerResign = playerResign; window.playerDraw = playerDraw;
async function analyzeCurrent(tok) {
  const idx = cur, key = keyOf(idx);
  if (gameOver(idx) || lesson || puzzle) { hintList = null; return; }
  if (rtLive() || (window.olLive && olLive())) { hintList = null; return; }
  if (!settings.eval && !settings.hint && !(window.XqCoach && XqCoach.active())) return;
  const mover = toMoveAt(idx);
  const apply = list => {
    if (keyOf(idx) !== key || !list) return;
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
// coach: a second, deeper pass. The all-moves analysis above is quick but shallow (its first choice only
// matched the 初段 AI level),
// so the coach then runs the AI's own stronger search and puts that move at the top of the candidates.
const COACH_DEEP = 17;   // engine LEVELS: Lv.17, 210,000 positions (search v2: as strong as 350,000 before)
async function coachDeep(idx, key, apply) {
  const list = anaCache.get(key);
  if (!list || !list.length || list.deep || !(window.XqCoach && XqCoach.active() && (settings.mode === 'pvp' || toMoveAt(idx) === humanColor))) return;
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
function onGameEnd(st) {
  if (moves.length !== cur || gameOverShown || lesson || puzzle) return;   // the result dialog only for a game that has just ended on the board
  if (settings.mode === 'online') return;   // online: the result comes from online-ui.js
  gameOverShown = true;
  recordGame(st);
  const youWin = settings.mode === 'ai' && st.winner === humanColor;
  const aiWin = settings.mode === 'ai' && st.winner && st.winner !== humanColor;
  playChime(!aiWin);
  if (youWin || (settings.mode === 'pvp' && st.winner)) confetti();
  $('#resultDisc').innerHTML = st.winner ? `<div class="pdisc p${st.winner}"></div>` : '';
  $('#resultTitle').textContent = st.draw ? t('res.draw') : youWin ? t('res.youWin') : aiWin ? t('res.aiWin') : t('res.pWin', { c: pname(st.winner) });
  let sub = (st.aiResigned ? t('dr.aiResigned') : t('res.why.' + st.why)) + (st.points ? ' ' + t('res.points', { a: st.points[0], b: st.points[1] }) : '') + '<br>' + t('res.sub', { n: moves.length });
  if (rgame) {
    const rx = rtSettle(st);
    if (rx) sub += `<br>${rx.pl ? Placement.resHtml(rx.pl) : `<span class="rt-res">R ${rx.old} → <b>${rx.now}</b> (${rtD(rx.d)})</span>`} · ${rtRank(rx.now)}<br><small style="color:var(--muted)">${t('rt.opp', { lv: rtLvName(rgame.lv), r: rgame.or })}</small>`;
  } else if (settings.mode === 'ai') sub += '<br>' + t('res.vs', { name: LV(settings.level) });
  $('#resultSub').innerHTML = sub;
  setTimeout(() => showOverlay('#resultOverlay'), 700);
}
// 勝敗記録 (shared/record.js): games against the AI (free / rated); online games are recorded in online-ui.js finishOnline()
function recordGame(st) {
  if (!window.GameRecord || settings.mode !== 'ai' || settings.rsNoRec || inStudy() || !st || !st.over) return;
  if (st.why === 'resign' && moves.length < 2) return;   // (resigned before playing: not a game)
  const why = st.aiResigned ? t('dr.aiResigned') : t('res.why.' + st.why);
  GameRecord.add({ mode: rgame ? 'rated' : 'ai', res: st.draw || !st.winner ? 'd' : st.winner === humanColor ? 'w' : 'l', side: humanColor - 1, opp: rgame ? 'AI ' + rtLvName(rgame.lv) : 'AI ' + LV(settings.level), key: rgame ? 'rt:' + rgame.lv : (proCfg(settings.level) ? 'ai:pro' : 'ai:') + settings.level, n: moves.length, why });
}
function canUndo() {
  if (lesson || puzzle || rgame || settings.mode === 'online') return false;
  if (settings.mode === 'pvp') return cur > 0;
  if (settings.mode === 'ai') { for (let i = cur - 1; i >= 0; i--) if (toMoveAt(i) === humanColor) return true; return false; }
  return false;
}
// AI同士 (watch): the 待った button is 停止 / 再開 (shared/watchpause.js); Ctrl+Z toggles it too
var wpPaused = false;
function wpActive() { return settings.mode === 'watch' && !lesson && !puzzle && !inStudy(); }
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
  studyEnd();
  if (!canUndo()) return;
  busyToken++; cancelWorker('ai'); thinking = 0; animating = false;
  let i = cur - 1;
  if (settings.mode === 'ai') { while (i > 0 && toMoveAt(i) !== humanColor) i--; }
  moves = moves.slice(0, i); cur = i; reviewing = false; evals.length = i + 1; hintList = null; gameOverShown = false; manualEnd = null;
  hideOverlay('#resultOverlay');
  update(false); save(); afterPosition();
}
function viewAt(i) {
  studyEnd();
  if (lesson || puzzle) return;
  i = Math.max(0, Math.min(moves.length, i));
  if (i === cur) return;
  busyToken++; cancelWorker('ai'); thinking = 0; animating = false;
  const step = i === cur + 1;
  cur = i; reviewing = i !== moves.length; hintList = null;
  update(step);
  afterPosition();
}
function resumeHere() {
  studyEnd();
  if (!reviewing) return;
  if (rgame) { viewAt(moves.length); return; }
  moves = moves.slice(0, cur); evals.length = cur + 1; reviewing = false; gameOverShown = false; manualEnd = null;
  update(false); save(); afterPosition();
}
function showOverlay(s) { $(s).classList.add('show'); }
function hideOverlay(s) { $(s).classList.remove('show'); }
function confetti() {
  if (!animOn()) return;
  const cols = ['#e6cd8c', '#fff6dc', '#d9473a', '#211b17', '#b39249', '#7fd6a4'];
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
$('#btnAgain').onclick = () => { hideOverlay('#resultOverlay'); if (rgame) rtStart(); else newGame(); };
function recordText() {
  const pos = E.Pos.from(startSpec), out = [];
  if (startSpec) out.push('[FEN "' + startSpec + '"]');
  moves.forEach((m, i) => { out.push((i % 2 === 0 ? (i / 2 + 1) + '. ' : '') + mvIn(pos, m)); pos.play(m); });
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

// ---------------------------------------------------------------- 2D board designs and piece sets (CSS: html[data-bd] / html[data-pcs]; mini boards: BD_PAL / PC_PAL)
// 'lacq3d' / 'box3d': the 3D page's board and discs as pictures (tools/render2d.html + tools/gen_3d2d.py: img/, pieces/box3d/)
const BD_KEYS = ['wood', 'hanji', 'najeon', 'celadon'], PC_KEYS = ['wood', 'ivory', 'lacquer', 'west'];
const BD3D_IMG = 'img/bd-lacq3d.webp?v=1', pc3dImg = p => `pieces/box3d/${colorOf(p) ? 'b' : 'r'}${typeOf(p)}.webp?v=1`;
const BD_PAL = { wood: ['#e8c88d', '#3a2410', '#2a1a0c'], hanji: ['#f2ead6', '#2d3b4a', '#3b2a1c'], najeon: ['#151317', '#cfe4ea', '#050406'], celadon: ['#a9ccbb', '#24453b', '#173129'] };
const PC_PAL = { wood: ['#f3e2bd', '#7d5a2c', '#13705c', '#b8231b'], ivory: ['#f8f4ea', '#8f8166', '#0f5f8a', '#c0281f'], lacquer: ['#2d2725', '#c9a961', '#7fe0c4', '#ff8a73'], west: ['#f4f6f6', '#5a6a72', '#13705c', '#c0281f'] };
function designApply() {
  if (!BD_KEYS.includes(settings.bd)) settings.bd = 'wood';
  if (!PC_KEYS.includes(settings.pcs)) settings.pcs = 'wood';
  document.documentElement.dataset.bd = settings.bd; document.documentElement.dataset.pcs = settings.pcs;
}
const DESIGN_SPEC = 'rnba1abnr/4k4/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C2B2C1/4K4/RN1A1ABNR w';
function designPickers() {
  const r1 = $('#bdRow'), r2 = $('#pcRow'); if (!r1 || !r2) return;
  r1.innerHTML = BD_KEYS.map(k => `<button type="button" data-bd="${k}" class="${k === settings.bd ? 'sel' : ''}" aria-pressed="${k === settings.bd}">${miniSVG(DESIGN_SPEC, { cls: 'bdm', bd: k, crop: [4, 9, 0, 8] })}<span>${escHb(t('bd.' + k))}</span></button>`).join('');
  r2.innerHTML = PC_KEYS.map(k => `<button type="button" data-pcs="${k}" class="${k === settings.pcs ? 'sel' : ''}" aria-pressed="${k === settings.pcs}">${miniSVG(DESIGN_SPEC, { cls: 'bdm', pcs: k, crop: [4, 9, 0, 8] })}<span>${escHb(t('pcs.' + k))}</span></button>`).join('');
}
// ---------------------------------------------------------------- small board pictures (rules, lesson / puzzle lists)
// spec: FEN ; o: { cls, marks: {pt: 'ring'|'ng'|'x'|'dash'}, arrows: [[from, to]], flip, click, sel, dest: [], last: [from, to], crop: [r0, r1, c0, c1] }
var CROP_UID = 0;
function miniSVG(spec, o) {
  o = o || {};
  const fl = !!o.flip, P = i => { const r = Math.floor(i / 9), c = i % 9; return fl ? [9 - r, 8 - c] : [r, c]; };
  const u = 30, pad = 10, W = 9 * u + pad * 2, H = 10 * u + pad * 2, X = i => pad + (P(i)[1] + 0.5) * u, Y = i => pad + (P(i)[0] + 0.5) * u;
  const BP = BD_PAL[o.bd || settings.bd] || BD_PAL.wood, PP = PC_PAL[o.pcs || settings.pcs] || PC_PAL.wood, west = (o.pcs || settings.pcs) === 'west';
  const cr = Array.isArray(o.crop) ? o.crop : null;
  let s = cr ? '' : `<svg class="${o.cls || 'mini'}" viewBox="0 0 ${W} ${H}">`;
  const bd3 = (o.bd || settings.bd) === 'lacq3d', pc3 = (o.pcs || settings.pcs) === 'box3d';
  s += `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="${bd3 ? 3 : 8}" fill="${bd3 ? BP[2] : BP[0]}" stroke="${BP[2]}" stroke-width="2"/>`;
  if (bd3) s += `<image href="${BD3D_IMG}" x="${pad}" y="${pad}" width="${9 * u}" height="${10 * u}" preserveAspectRatio="none"/><rect x="${pad}" y="${pad}" width="${9 * u}" height="${10 * u}" fill="none" stroke="#c89a48" stroke-width="1.6"/>`;
  const x0 = pad + u / 2, y0 = pad + u / 2, ln = (a, b, c, d) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`;
  let g = `<g stroke="${BP[1]}" stroke-width="1.2" fill="none">`;
  for (let r = 0; r < 10; r++) g += ln(x0, y0 + r * u, x0 + 8 * u, y0 + r * u);
  for (let c = 0; c < 9; c++) g += ln(x0 + c * u, y0, x0 + c * u, y0 + 9 * u);   // (no river)
  g += ln(x0 + 3 * u, y0, x0 + 5 * u, y0 + 2 * u) + ln(x0 + 5 * u, y0, x0 + 3 * u, y0 + 2 * u) + ln(x0 + 3 * u, y0 + 7 * u, x0 + 5 * u, y0 + 9 * u) + ln(x0 + 5 * u, y0 + 7 * u, x0 + 3 * u, y0 + 9 * u);
  if (!bd3) s += g + '</g>';
  if (Array.isArray(o.last)) for (const i of o.last) s += `<circle cx="${X(i)}" cy="${Y(i)}" r="${u * 0.47}" fill="none" stroke="rgba(40,130,220,.8)" stroke-width="2"/>`;
  for (const i of o.dest || []) s += `<circle cx="${X(i)}" cy="${Y(i)}" r="4.5" fill="rgba(30,140,230,.9)"/>`;
  let pos = null; try { pos = E.Pos.from(spec); } catch (e) {}
  if (pos) for (let i = 0; i < 90; i++) {
    const p = pos.at(i); if (!p) continue;
    if (cr) { const [r, c] = [Math.floor(i / 9), i % 9]; if (r < cr[0] || r > cr[1] || c < cr[2] || c > cr[3]) continue; }
    const tp = typeOf(p), x = X(i), y = Y(i), r = u * (tp === 1 ? 0.48 : tp === 2 || tp === 7 ? 0.35 : 0.42), col = colorOf(p) ? PP[3] : PP[2];
    if (pc3) { const w = u * .9; s += `<image href="${pc3dImg(p)}" x="${x - w / 2}" y="${y - w * .558}" width="${w}" height="${w * 1.057}"/>`; continue; }
    s += `<path d="${oct(x, y, r)}" fill="${PP[0]}" stroke="${PP[1]}" stroke-width="1.4"/>`;
    if (west) s += `<g transform="translate(${x - r * 0.62},${y - r * 0.62}) scale(${r * 1.24 / 24})" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON[typeOf(p)].replace(/class="f"/g, `fill="${col}" stroke="none"`)}</g>`;
    else s += `<text x="${x}" y="${y + 1}" font-size="${r * 1.12}" text-anchor="middle" dominant-baseline="central" fill="${col}" font-family="Shippori Mincho B1,Noto Serif SC,serif" font-weight="800">${glyph(p)}</text>`;
  }
  if (o.sel != null && o.sel >= 0) s += `<circle cx="${X(o.sel)}" cy="${Y(o.sel)}" r="${u * 0.5}" fill="none" stroke="#3aa0ff" stroke-width="2.6"/>`;
  for (const k in o.marks || {}) {
    const v = o.marks[k], x = X(+k), y = Y(+k);
    if (v === 'x') s += `<path d="M${x - 7},${y - 7}L${x + 7},${y + 7}M${x + 7},${y - 7}L${x - 7},${y + 7}" stroke="#ff4b3b" stroke-width="3" stroke-linecap="round"/>`;
    else s += `<circle cx="${x}" cy="${y}" r="${u * 0.5}" fill="none" stroke="${v === 'ng' ? '#ff4b3b' : v === 'dash' ? 'rgba(30,30,30,.7)' : '#d89a14'}" stroke-width="2.6" ${v === 'dash' ? 'stroke-dasharray="4 3"' : ''}/>`;
  }
  for (const a of o.arrows || []) {
    const pts = a.map(i => [X(i), Y(i)]); if (pts.length < 2) continue;
    const n = pts.length, [ax, ay] = pts[n - 2], [bx, by] = pts[n - 1], Lh = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / Lh, uy = (by - ay) / Lh;
    const ex = bx - ux * 11, ey = by - uy * 11, h = 7; pts[n - 1] = [ex, ey];
    const [sx0, sy0] = pts[0], [sx1, sy1] = pts[1], L0 = Math.hypot(sx1 - sx0, sy1 - sy0); pts[0] = [sx0 + (sx1 - sx0) / L0 * 9, sy0 + (sy1 - sy0) / L0 * 9];
    s += `<path d="M${pts.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join('L')}M${ex - ux * h - uy * h},${ey - uy * h + ux * h}L${ex},${ey}L${ex - ux * h + uy * h},${ey - uy * h - ux * h}" stroke="#d89a14" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (o.click) for (let i = 0; i < 90; i++) s += `<rect data-p="${i}" x="${X(i) - u / 2}" y="${Y(i) - u / 2}" width="${u}" height="${u}" fill="transparent"/>`;
  if (!cr) return s + '</svg>';
  // cropped: only the rows / columns cr (board coordinates, red at the bottom) are shown, enlarged; a cut side fades out
  const [r0, r1, c0, c1] = fl ? [9 - cr[1], 9 - cr[0], 8 - cr[3], 8 - cr[2]] : cr, FADE = .6 * u, id = 'xqc' + (++CROP_UID);
  const eT = r0 === 0, eB = r1 === 9, eL = c0 === 0, eR = c1 === 8;
  const xa = eL ? 0 : pad + c0 * u - FADE, xb = eR ? W : pad + (c1 + 1) * u + FADE, ya = eT ? 0 : pad + r0 * u - FADE, yb = eB ? H : pad + (r1 + 1) * u + FADE;
  const k = 100 / Math.max(xb - xa, yb - ya), bw = (xb - xa) * k, bh = (yb - ya) * k, ox = (100 - bw) / 2, oy = (100 - bh) / 2, f = FADE * k * .9, n = v => +v.toFixed(2);
  const stops = (len, s0, s1) => `<stop offset="0" stop-color="#fff" stop-opacity="${s0 ? 1 : 0}"/><stop offset="${n(s0 ? 0 : f / len)}" stop-color="#fff"/><stop offset="${n(s1 ? 1 : 1 - f / len)}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="${s1 ? 1 : 0}"/>`;
  return `<svg class="${o.cls || 'mini'} crop" viewBox="0 0 100 100"><defs>` +
    `<linearGradient id="${id}h" gradientUnits="userSpaceOnUse" x1="${n(ox)}" y1="0" x2="${n(ox + bw)}" y2="0">${stops(bw, eL, eR)}</linearGradient>` +
    `<linearGradient id="${id}v" gradientUnits="userSpaceOnUse" x1="0" y1="${n(oy)}" x2="0" y2="${n(oy + bh)}">${stops(bh, eT, eB)}</linearGradient>` +
    `<mask id="${id}H"><rect width="100" height="100" fill="url(#${id}h)"/></mask><mask id="${id}V"><rect width="100" height="100" fill="url(#${id}v)"/></mask></defs>` +
    `<g mask="url(#${id}V)"><g mask="url(#${id}H)"><svg x="${n(ox)}" y="${n(oy)}" width="${n(bw)}" height="${n(bh)}" viewBox="${n(xa)} ${n(ya)} ${n(xb - xa)} ${n(yb - ya)}">${s}</svg></g></g></svg>`;
}
// crop for list thumbnails: positions with few pieces show only the part around them (at least 5 x 5 points, taken to the
// board's edge when only one row / column would be left); 7 or more rows and columns → the whole board
const CROP = {};
function cropOf(spec, extra, key, data) {
  const m = CROP[key] !== undefined ? CROP[key] : data && data.crop !== undefined ? data.crop : null;
  if (m === false) return null;
  if (Array.isArray(m) && m.length === 4) return m;
  let pos = null; try { pos = E.Pos.from(spec); } catch (e) { return null; }
  const S = []; for (let i = 0; i < 90; i++) if (pos.at(i)) S.push(i);
  for (const i of extra || []) if (i >= 0 && i < 90) S.push(i);
  if (!S.length) return null;
  const rs = S.map(i => Math.floor(i / 9)), cs = S.map(i => i % 9);
  let r0 = Math.max(0, Math.min(...rs) - 1), r1 = Math.min(9, Math.max(...rs) + 1), c0 = Math.max(0, Math.min(...cs) - 1), c1 = Math.min(8, Math.max(...cs) + 1);
  const grow = (a, b, len, mx) => { while (b - a + 1 < len) { if (b < mx && (a <= 0 || mx - b <= a)) b++; else a--; } return [a, b]; };
  const snap = () => { if (r0 === 1) r0 = 0; if (r1 === 8) r1 = 9; if (c0 === 1) c0 = 0; if (c1 === 7) c1 = 8; };
  [r0, r1] = grow(r0, r1, 5, 9); [c0, c1] = grow(c0, c1, 5, 8); snap();
  const Wd = c1 - c0 + 1, Ht = r1 - r0 + 1;
  if (Wd < Ht - 1) [c0, c1] = grow(c0, c1, Ht - 1, 8); else if (Ht < Wd - 1) [r0, r1] = grow(r0, r1, Wd - 1, 9);
  snap();
  return Math.max(c1 - c0, r1 - r0) + 1 >= 8 ? null : [r0, r1, c0, c1];
}

// ---------------------------------------------------------------- rules: hands-on tutorial (shared/ruletour.js)
// The player has Cho (at the bottom). Each piece's moves, the palace and its diagonals, the cannon's jump, the 상차림, check and mate, the points.
function tourPage(id, spec, o) {
  return {
    id, title: () => t('tr.' + id + '.t'), body: () => t('tr.' + id + '.b').split('\n').map(x => `<p>${x}</p>`).join(''),
    task: () => t('tr.' + id + '.task'),
    setup(api) {
      const pos = E.Pos.from(spec);
      const st = { sel: -1, last: null, busy: false, done: false };
      const draw = () => {
        if (!api.alive()) return;
        const dest = st.sel >= 0 ? pos.movesFrom(st.sel).map(mTo) : [];
        api.board.innerHTML = miniSVG(pos.fen(), { cls: 'tour', sel: st.sel, dest, last: st.last, click: !st.done && !st.busy, marks: o.marks && !st.last ? o.marks : null });
      };
      function commit(m) {
        const cap = pos.at(mTo(m));
        const before = pos.clone();
        pos.play(m); st.sel = -1; st.last = [mFrom(m), mTo(m)];
        if (cap) sTake(); else sPlace();
        if (pos.inCheck()) setTimeout(() => sCheck(), 120);
        const r = o.check ? o.check(m, pos, before) : null;
        if (r === 'ok') { st.done = true; draw(); api.ok(t('tr.' + id + '.ok')); return; }
        if (typeof r === 'string') { st.done = true; draw(); api.ng(r); return; }
        draw();
        if (o.reply && pos.status() === 0) {   // Black answers (a random move)
          st.busy = true; draw(); api.say(t('thinking'));
          api.sleep(600).then(() => {
            const all = pos.moves(), pick = all[Math.floor(Math.random() * all.length)];
            pos.play(pick); st.last = [mFrom(pick), mTo(pick)]; sPlace(true); st.busy = false;
            api.say(''); draw();
          });
        }
      }
      function click(i) {
        const me = pos.side, v = pos.at(i), mine = v && colorOf(v) === me;
        if (st.sel >= 0) { const m = pos.movesFrom(st.sel).find(x => mTo(x) === i); if (m !== undefined) { commit(m); return; } }
        if (mine) {
          if (st.sel === i) { st.sel = -1; draw(); return; }
          if (!pos.movesFrom(i).length) { api.say(pos.inCheck() ? t('cant.check') : t('cant.stuck'), 'ng'); return; }
          st.sel = i; playTick(); api.say(''); draw(); return;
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
// page 1: what the game is (history / how to win / culture), read only — common spec
const introPage = () => ({ id: 'intro', title: () => t('intro.t'), body: '', html: () => RuleTour.intro({ lang: LANG, img: '../../images/atlas/janggi.webp', origin: t('intro.origin'), players: t('intro.players'), time: t('intro.time'), history: t('intro.hist'), win: t('intro.win'), culture: t('intro.cult') }) });
const sq = n => (9 - +n[1]) * 9 + 'abcdefghi'.indexOf(n[0]);   // 'e0' → point (ICCS: files a-i, ranks 0-9 from Red's side)
const TOUR_PAGES = [
  introPage(),
  tourRead('board', () => `<div class="tour-pic">${miniSVG(null, { cls: '' })}</div>`),
  tourPage('king', '9/4k4/9/9/9/9/9/9/4K4/9 w', { check: (m, a, b) => typeOf(b.at(mFrom(m))) === E.KING ? 'ok' : null, marks: { [sq('e1')]: 'ring' } }),
  tourPage('advisor', '9/4k4/9/9/9/9/9/9/4K4/3A5 w', { check: (m, a, b) => typeOf(b.at(mFrom(m))) === E.ADVISOR ? 'ok' : t('tr.advisor.ng'), marks: { [sq('d0')]: 'ring' } }),
  tourPage('elephant', '9/4k4/9/9/9/9/9/9/4K4/2B6 w', { check: (m, a, b) => typeOf(b.at(mFrom(m))) === E.ELEPHANT ? 'ok' : t('tr.elephant.ng'), marks: { [sq('c0')]: 'ring' } }),
  tourPage('horse', '9/4k4/9/9/9/3p5/9/4N4/3K5/9 w', { check: (m, a, b) => typeOf(b.at(mFrom(m))) === E.HORSE && b.at(mTo(m)) ? 'ok' : t('tr.horse.ng'), marks: { [sq('e2')]: 'ring' } }),
  tourPage('leg', '9/4k4/9/9/9/2r6/3P5/3N5/4K4/9 w', { check: (m, a, b) => typeOf(b.at(mFrom(m))) === E.HORSE ? 'ok' : t('tr.leg.ng'), marks: { [sq('d3')]: 'dash' } }),
  tourPage('rook', '9/4k4/9/1n7/9/9/1R5p1/9/4K4/9 w', { check: (m, a, b) => typeOf(b.at(mFrom(m))) === E.ROOK && b.at(mTo(m)) ? 'ok' : t('tr.rook.ng') }),
  tourPage('rookdiag', '9/4k4/9/9/9/9/9/3R5/9/4Kn3 w', { check: (m, a, b) => typeOf(b.at(mFrom(m))) === E.ROOK && b.at(mTo(m)) ? 'ok' : t('tr.rookdiag.ng'), marks: { [sq('e1')]: 'dash' } }),
  tourPage('cannon', '9/4k4/1r7/9/9/9/1P7/1C7/4K4/9 w', { check: (m, a, b) => typeOf(b.at(mFrom(m))) === E.CANNON && b.at(mTo(m)) ? 'ok' : t('tr.cannon.ng'), marks: { [sq('b3')]: 'ring' } }),
  tourPage('pawn', '9/4k4/9/9/9/3nP4/9/9/4K4/9 w', { check: (m, a, b) => typeOf(b.at(mFrom(m))) === E.PAWN && b.at(mTo(m)) ? 'ok' : t('tr.pawn.ng') }),
  tourRead('setup', () => `<div class="tour-pic setup-pic">${[0, 1, 2, 3].map(k => `<div class="setupcard">${setupRowSvg(k)}<b>${escHb(t('setup.' + k))}</b></div>`).join('')}</div>`),
  tourPage('check', '9/4k4/9/9/9/9/9/9/4K4/7R1 w', { check: (m, a) => a.inCheck() ? 'ok' : t('tr.check.ng') }),
  tourPage('mate', '4k4/R8/9/9/9/9/9/9/4K4/8R w', { check: (m, a) => a.status() === -1 ? 'ok' : t('tr.mate.ng') }),
  tourRead('draw', () => `<div class="tour-pic">${miniSVG(null, { cls: '' })}</div>`),
];
let TOUR = null;
function tourFor() {
  if (TOUR) return TOUR;
  const el = document.createElement('div'); el.className = 'tour-mount'; $('#rulesBody').appendChild(el);
  return (TOUR = RuleTour.create({
    mount: el, store: STORE + '-rules', lang: () => LANG, pages: TOUR_PAGES,
    close: () => closeRules(),
    play: () => { closeRules(); if (lesson || puzzle) quitSpecial(); openNewDialog(); },
    lessons: () => { closeRules(); openLessons(); },
    sound: k => { if (k === 'ok') sOk(); },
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
  document.querySelectorAll('#segColor button').forEach(b => b.classList.toggle('sel', +b.dataset.v === draft.color));
  const m = draft.mode, game = m === 'ai' || m === 'pvp' || m === 'watch';
  $('#fRatedInfo').classList.toggle('hidden', m !== 'rated');
  if (m === 'rated') $('#rtStats').innerHTML = rtStatsHtml();
  $('#fRules').classList.toggle('hidden', !(m === 'ai' || m === 'pvp') || !!draft.resume);
  setupCards();
  $('#fColor').classList.toggle('hidden', m !== 'ai');
  $('#fLevel').classList.toggle('hidden', !(m === 'ai' || m === 'watch'));
  $('#fLevel2').classList.toggle('hidden', m !== 'watch');
  $('#fDisplay').classList.toggle('hidden', !game);
  $('#fInfo').classList.toggle('hidden', game || m === 'rated');
  $('#fInfoText').textContent = m === 'lesson' ? t('ls.desc') : m === 'puzzle' ? t('pz.desc') : '';
  $('#btnStart').textContent = m === 'lesson' ? t('ng.toLessons') : m === 'puzzle' ? t('ng.toPuzzles') : m === 'rated' ? t('rt.start') : t('start');
  $('#levelLabel').textContent = m === 'watch' ? t('ng.level1') : t('ng.level');
  $('#levelRange').value = draft.level; $('#levelName').innerHTML = levelLabelHTML(draft.level);
  $('#levelRange2').value = draft.level2; $('#levelName2').innerHTML = levelLabelHTML(draft.level2);
}
function openNewDialog(resume) {
  draft = { mode: lesson ? 'lesson' : puzzle ? 'puzzle' : rgame && settings.mode === 'ai' ? 'rated' : settings.mode === 'online' ? 'pvp' : settings.mode, color: settings.color, level: settings.level, level2: settings.level2, setup: settings.setup };
  if (resume) { draft.resume = true; if (!['ai', 'pvp', 'watch'].includes(draft.mode)) draft.mode = 'ai'; draft.color = humanColor; }   // 「ここから再開」: the same dialog, only what fits going on from this position
  $('#optEval').checked = settings.eval; $('#optLast').checked = settings.last; $('#optAnim').checked = settings.anim; $('#optThreat').checked = settings.threat; $('#optNum').checked = settings.num;
  if (window.ResumeNG) { if (resume) ResumeNG.open({ modes: ['ai', 'pvp', 'watch'], hide: '#fRules' }); else ResumeNG.close(); }
  segSync(); designPickers(); showOverlay('#newOverlay');
}
// 상차림 (the horse / elephant set-up): four cards, each with the back rank drawn from the player's own side
function setupRowSvg(k) {
  const a = E.SETUPS[k], row = ['R', a[0], a[1], 'A', '', 'A', a[2], a[3], 'R'], G = { R: '車', N: '馬', B: '象', A: '士' };
  let o = '<svg viewBox="0 0 90 22" aria-hidden="true">';
  row.forEach((x, i) => { if (!x) return; const cx = 5 + i * 10, big = x === 'R'; o += `<path class="sp${x === 'N' ? ' n' : x === 'B' ? ' e' : ''}" d="${oct(cx, 11, big ? 4.6 : 4.2)}"/><text x="${cx}" y="12.2" text-anchor="middle" dominant-baseline="middle" font-size="${big ? 5.6 : 5.2}">${G[x]}</text>`; });
  return o + '</svg>';
}
const oct = (x, y, r) => { const k = r * 0.414; return `M${x - k} ${y - r}H${x + k}L${x + r} ${y - k}V${y + k}L${x + k} ${y + r}H${x - k}L${x - r} ${y + k}V${y - k}Z`; };
function setupCards() {
  const el = $('#ruleCards'); if (!el) return;
  const cur0 = draft.setup >= 0 ? draft.setup : settings.setup;
  el.innerHTML = [0, 1, 2, 3].map(k => `<button type="button" class="rulecard setupcard${k === cur0 ? ' sel' : ''}" data-setup="${k}">${setupRowSvg(k)}<b>${escHb(t("setup." + k))}</b><small>${escHb(t("setup." + k + ".d"))}</small></button>`).join('');
}
$('#ruleCards').addEventListener('click', e => { const b = e.target.closest('[data-setup]'); if (!b) return; draft.setup = +b.dataset.setup; setupCards(); });
// 「ここから再開」 with the chosen settings: the position and the moves up to it are kept, who is to move stays
function resumeWith() {
  const pm = settings.mode, ph = humanColor;
  Object.assign(settings, { mode: draft.mode, color: draft.color, level: draft.level, level2: draft.level2, eval: $('#optEval').checked, last: $('#optLast').checked, anim: $('#optAnim').checked, threat: $('#optThreat').checked, num: $('#optNum').checked });
  if (typeof stopPlay === 'function') stopPlay(); busyToken++; cancelWorker('ai'); thinking = 0; animating = false; wpPaused = false; sel = null; studyEnd();
  if (settings.mode === 'ai') humanColor = settings.color === 0 ? (Math.random() < 0.5 ? P1 : P2) : settings.color;
  if (settings.mode === 'ai' && (pm !== 'ai' || ph !== humanColor)) settings.rsNoRec = true;   // taken over midway: not a game of the player's for the record
  hideOverlay('#resultOverlay');
  if (reviewing) resumeHere(); else { gameOverShown = false; update(false); save(); afterPosition(); }
}
$('#bdRow').addEventListener('click', e => { const b = e.target.closest('button[data-bd]'); if (!b) return; settings.bd = b.dataset.bd; designApply(); designPickers(); save(); });
$('#pcRow').addEventListener('click', e => { const b = e.target.closest('button[data-pcs]'); if (!b) return; settings.pcs = b.dataset.pcs; designApply(); designPickers(); save(); renderReserves(posAt(cur).pos); });
$('#segMode').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v) { draft.mode = b.dataset.v; segSync(); } };
$('#segColor').onclick = e => { const b = e.target.closest('button'); if (b) { draft.color = +b.dataset.v; segSync(); } };
$('#levelRange').oninput = e => { draft.level = +e.target.value; segSync(); };
// PRO mode (shared/proset.js; common rule「対局設定の Pro モード」): advanced settings for the AI beside the level — vs the AI /
// AI vs AI, never rated. ProSet.ladder() turns the changed values into a step of this engine's ladder (engine.js think: cfg).
const PRO_L = window.ProSet ? ProSet.ladder(E.LEVELS, { dmax: 30, nmax: 50000000 }) : null;
// threads (本編のマルチスレッド): with any limit; the default is every thread for the levels with a time limit, else one
var PRO = PRO_L ? ProSet.init({ game: 'janggi', lang: () => LANG, level: () => draft.level || settings.level, show: () => draft.mode === 'ai' || draft.mode === 'watch',
  store: { get: () => settings.pro, set: v => { settings.pro = v; } }, defaults: lv => Object.assign(PRO_L.defaults(lv), { threads: mtLevel(lv) ? ProSet.defThreads() : 1, ponder: false }),
  params: [PRO_L.params[0], { key: 'threads' }, { key: 'ponder' }].concat(PRO_L.params.slice(1)) }) : null;
function proCfg(lv) { if (!PRO || rgame || !(settings.mode === 'ai' || settings.mode === 'watch')) return null; const e = PRO.get(lv); return e ? Object.assign(PRO_L.cfg(e, lv), { threads: e.threads || 1 }, e.ponder ? { ponder: 1 } : {}) : null; }
function proTag(lv) { return proCfg(lv) ? ' PRO' : ''; }
$('#levelRange2').oninput = e => { draft.level2 = +e.target.value; segSync(); };
$('#btnCancelNew').onclick = () => hideOverlay('#newOverlay');
$('#btnStart').onclick = () => {
  if (draft.mode === 'online') return;   // handled by online-ui.js
  hideOverlay('#newOverlay');
  if (draft.mode === 'lesson') { openLessons(); return; }
  if (draft.mode === 'puzzle') { openPuzzles(); return; }
  Object.assign(settings, { eval: $('#optEval').checked, last: $('#optLast').checked, anim: $('#optAnim').checked, threat: $('#optThreat').checked, num: $('#optNum').checked });
  if (draft.mode === 'rated') { rtStart(); return; }
  if (draft.resume) { resumeWith(); return; }
  exitSpecial();
  Object.assign(settings, { mode: draft.mode, color: draft.color, level: draft.level, level2: draft.level2 });
  if (draft.setup >= 0) settings.setup = draft.setup;
  newGame();
};

// ====================================================================== rated games vs the AI (solo)
const RT_STORE = STORE + '-rated', RT_START = 1000, RT_CLOCK = { base: 600000, inc: 5000 };
// rating of each AI step on the kyu / dan scale, from the calibration matches (tools/native.c match, see MODEL_CARD.md)
const RT_LV = [0, 100, 195, 350, 475, 610, 805, 965, 1130, 1255, 1495, 1600, 1660, 1765, 1885, 2020, 2120, 2155, 2185, 2430, 2500, 2730, 2800, 2850];   // (2026-11-13, search v2: Lv.19-20 +100, an estimate from +142 Elo at 100k positions)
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
function rtClockLeft(c) {   // c: 0 Red, 1 Black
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
  if (!gameOverShown) { gameOverShown = true; recordGame(rgame.over); }
  if (x) toast(t('rt.abandoned', { o: x.old, n: x.now, d: rtD(x.d) }), 3200);
  return x;
}
function rtStart() {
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
  html += `<div class="rt-rec">${S.n ? t('rt.rec', { n: S.n, w: S.w, l: S.l, d: S.d }) : t('rt.none')}</div>`;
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
const lessonsReady = fetch('lessons.json?v=10').then(r => r.json()).then(d => (LESSONS = d)).catch(() => null);
const LS_STORE = STORE + '-lessons', PZ_STORE = STORE + '-puzzles';
function lsProgress() { try { return JSON.parse(localStorage.getItem(LS_STORE) || '{}'); } catch (e) { return {}; } }
function pzProgress() { try { return JSON.parse(localStorage.getItem(PZ_STORE) || '{}'); } catch (e) { return {}; } }
let introIdx = 0;
let savedGame = null;
function stashGame() { studyEnd(true); if (!lesson && !puzzle) savedGame = { moves, cur, evals: evals.slice(), humanColor }; }
function exitSpecial() {
  if (window.SeqPrac) SeqPrac.stop();
  if (!lesson && !puzzle) return;
  lesson = null; puzzle = null; lessonMarks = []; labelList = null;
  document.body.classList.remove('in-lesson', 'in-puzzle');
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); thinking = 0; animating = false;
  startSpec = null;
  if (savedGame) { moves = savedGame.moves; cur = savedGame.cur; evals = savedGame.evals; humanColor = savedGame.humanColor; savedGame = null; }
  else { moves = []; cur = 0; evals = []; }
  reviewing = cur !== moves.length; hintList = null;
  gameOverShown = gameOver(moves.length);
}
function quitSpecial() { exitSpecial(); update(false); afterPosition(); }
function showLessonView(v) { ['lessonListView', 'lessonIntroView', 'lessonDoneView'].forEach(id => $('#' + id).classList.toggle('hidden', id !== v)); if (v === 'lessonDoneView') lsDoneLabel(); }
// lesson list (same layout as Gomoku / Morris / Checkers): a tab per course, a banner, cards with a board picture and a short explanation
const discIcon = (ch, red) => `<svg viewBox="0 0 24 24"><polygon points="22.0,16.1 16.1,22.0 7.9,22.0 2.0,16.1 2.0,7.9 7.9,2.0 16.1,2.0 22.0,7.9" fill="#f3d9a6" stroke="#7a5326" stroke-width="1.4"/><polygon points="19.9,15.3 15.3,19.9 8.7,19.9 4.1,15.3 4.1,8.7 8.7,4.1 15.3,4.1 19.9,8.7" fill="none" stroke="${red ? '#b8231b' : '#13705c'}" stroke-opacity=".5"/><text x="12" y="12.8" font-size="11" text-anchor="middle" dominant-baseline="central" fill="${red ? '#b8231b' : '#13705c'}" font-family="Noto Serif KR,Shippori Mincho B1,serif" font-weight="800">${ch}</text></svg>`;   // octagonal janggi pieces: red = Han, green = Cho
const LS_ICON = { basics: discIcon('卒', false), tactics: discIcon('馬', true), mates: discIcon('楚', false), endgame: discIcon('車', true) };
const lsIcon = k => `<span class="ic sv">${LS_ICON[k] || '●'}</span>`;
const plainText = html => String(html || '').replace(/<br\s*\/?>|<\/p>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const lxBar = (p, cls) => `<span class="lx-bar ${cls || ''}"><i style="width:${Math.round(Math.max(0, Math.min(1, p)) * 100)}%"></i></span>`;
const lxSt = (r, okTxt) => r ? (r[okTxt ? 'pass' : 'clear'] ? `<span class="lx-st ok">✓ ${okTxt ? '' : t('ls.clear') + ' '}${t('u.pt', { n: r.best })}</span>` : `<span class="lx-st">${t('u.pt', { n: r.best })}</span>`) : `<span class="lx-st new">${t('ls.notyet')}</span>`;
function lessonThumb(s) {
  const P = s.problems[0]; return P && P.s ? miniSVG(P.s, { cls: 'lxb', flip: E.Pos.from(P.s).turn === P2, crop: cropOf(P.s, null, 'ls:' + s.id, P) }) : '';
}
const pzThumbSVG = (T, j, P) => miniSVG(P.s, { cls: 'lxb', flip: E.Pos.from(P.s).turn === P2, crop: cropOf(P.s, null, 'pz:' + T.id + ':' + j, P) });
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
  const P = s.problems[0];
  const step = t('course.' + (s.course || 'tactics')) + ' · STEP ' + stepNo(i), title = t('ls.' + s.id + '.title'), fig = (P ? miniSVG(P.s, { cls: 'mini', flip: E.Pos.from(P.s).turn === P2 }) : '');
  $('#liStep').textContent = step; $('#liTitle').textContent = title;
  // the common lesson page (shared/luxintro.js, 2026-11-11): board · facts · goal · how to think · trivia — as much as shogi's page
  if (window.LuxIntro) {
    LuxIntro.load('lux.json?v=1').then(X => {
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
//   explain: read-only position + the idea as arrows (seq, iccs moves) + marks [sq, cls] + a short explanation (次へ)
//   try: a guided position, any move in ok (iccs) is right; hints go concept → squares to look at → the answer
const RU = (k, v) => { let x = LL(LESSONS.rampUi && LESSONS.rampUi[k]) || ''; if (v) x = x.replace(/\{(\w+)\}/g, (_, y) => v[y] !== undefined ? v[y] : ''); return x; };
const rampItem = () => lesson.ramp[lesson.ri];
const rampSq = q => (9 - +q[1]) * 9 + 'abcdefghi'.indexOf(q[0]);
const rampByName = (pos, s) => pos.moves().find(m => E.name(pos, m, 'iccs') === s);
function rampMarks(it) {
  const out = [];
  if (it.seq) { let p = E.Pos.from(it.s); it.seq.forEach((nm, k) => { const m = rampByName(p, nm); if (!m) return; out.push({ arrow: mPath(m), cls: k % 2 ? 'ng' : 'ok' }); p = p.clone().play(m); }); }
  for (const [q, c] of it.marks || []) out.push({ at: rampSq(q), cls: c });
  return out;
}
function loadRamp() {
  const it = rampItem();
  lesson.me = E.Pos.from(it.s).turn;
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
  else if (lesson.rh === 2) { $('#lsFb').innerHTML = LL(it.h) + '<br>' + RU('look'); lessonMarks = (it.look || []).map(q => ({ at: rampSq(q), cls: 'ok' })); }
  else { $('#lsFb').innerHTML = RU('ans', { m: '<bdi>' + mvIn(pos, best) + '</bdi>' }); lessonMarks = []; markMove(pos, best, 'ok'); }
  renderFx();
}
function rampMove(m) {
  const L = lesson, it = rampItem(), ri = L.ri, pos0 = posAt(0).pos;
  if (L.answered) return;
  L.answered = true;
  const good = it.ok.includes(E.name(pos0, m, 'iccs'));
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
  lesson.me = E.Pos.from(P.s).turn;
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
  const me = E.Pos.from(P.s).turn;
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
  if (mine >= best - 10 && !(best > WINT && mine < best)) return 20;
  if (best > WINT && mine > WINT) return 16;          // a slower forced mate
  if (best > WINT && mine <= WINT) return mine > -WINT && mine >= 300 ? 8 : mine > -100 ? 4 : 0;
  if (mine < -WINT && best >= -WINT) return 0;
  const loss = sOfV(best) - sOfV(mine);
  return Math.max(0, Math.round(20 * (1 - loss / 0.5)));
}
function markMove(pos, mm, cls) { lessonMarks.push({ arrow: mPath(mm), cls }); lessonMarks.push({ at: mTo(mm), cls }); }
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
  fb += lesson.virt ? t('op.why', { m: '<bdi>' + mvIn(pos0, best) + '</bdi>' }) : t('ls.' + s.id + '.why', { m: '<bdi>' + mvIn(pos0, best) + '</bdi>', x: '<bdi>' + mvIn(pos0, m) + '</bdi>' });
  const val = new Map(P.sc), fmt = v => valLabel(v).big + (valLabel(v).small ? ' ' + valLabel(v).small : '');
  fb += `<br><small style="color:var(--dim)">${t('fb.values', { a: fmt(val.has(m) ? val.get(m) : -WIN), b: fmt(val.get(best)) })}</small>`;
  $('#lsFb').innerHTML = fb;
  playChime(pts >= 16);
  playMove2(m);
  lsAuto(pts >= 16, moveDur(m, pos0) + 1100);
  const tok = busyToken;
  setTimeout(() => {
    if (!lesson || tok !== busyToken) return;
    // back to the problem: the answer (gold), your move (red) and the value of the best few moves
    moves = []; cur = 0; sel = null; lessonMarks = [];
    markMove(pos0, best, 'ok'); if (m !== best) markMove(pos0, m, 'ng');
    const g = new Map(); for (const [mm, v] of P.sc.slice(0, 5)) { const k = mTo(mm); if (!g.has(k) || v > g.get(k)) g.set(k, v); }
    if (val.has(m)) { const k = mTo(m); if (!g.has(k)) g.set(k, val.get(m)); }
    const bv = Math.max(...g.values());
    labelList = [...g].map(([at, v]) => { const L = valLabel(v); return { at, big: L.big, small: L.small, cls: L.cls + (v === bv ? ' best' : '') }; });
    update(false);
  }, moveDur(m, pos0) + 700);
}
function okAnswer(P, s, m, pts) {
  const pos0 = posAt(0).pos;
  lesson.results[lesson.i] = pts; renderLessonCard();
  const best = P.ok.includes(m) ? m : P.best;
  $('#lsFb').innerHTML = `<span class="pts ${pts ? 'ok' : 'ng'}">+${t('u.pt', { n: pts })}</span> <b class="${pts ? 'ok' : 'ng'}">${t(pts ? 'fb.perfect' : 'fb.bad')}</b> ` + (pts ? t('ls.' + s.id + '.why', { m: '<bdi>' + mvIn(pos0, m) + '</bdi>' }) : t('ls.' + s.id + '.ng', { m: '<bdi>' + mvIn(pos0, best) + '</bdi>', x: '<bdi>' + mvIn(pos0, m) + '</bdi>' }));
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
  const good = P.ok || [P.best];
  for (const f of new Set(good.map(mFrom))) lessonMarks.push({ at: f, cls: 'ok' });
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
function OPEN_DATA() { return OPEN; }   // (coach.js: the named first moves of each opening)
const openReady = Promise.resolve(null)   // (no opening book for janggi yet)
  .then(() => { if (!OPEN) document.querySelectorAll('.ls-tabs button[data-v=open]').forEach(b => b.remove()); });
const OP_STORE = STORE + '-open';
function opProg() { try { return JSON.parse(localStorage.getItem(OP_STORE) || '{}'); } catch (e) { return {}; } }
const LL = o => o ? (o[LANG] !== undefined ? o[LANG] : o.en !== undefined ? o.en : o.ja) : '';
const opShort = g => g.short ? LL(g.short) : t('op.' + g.id + '.short');
const opIntro = g => g.intro ? LL(g.intro) : String(t('op.' + g.id + '.intro')).split('\n');
let opGrpSel = '';
function lineSpec(line) { return E.replay(null, line).pos.fen(); }
function opMovesText(g) { const pos = E.Pos.from(null), out = []; g.study.line.slice(0, g.named || g.show || 3).forEach((m, i) => { out.push((i % 2 === 0 ? (i / 2 + 1) + '.' : '') + mvIn(pos, m)); pos.play(m); }); return out.join(' '); }
function opThumb(g) {
  const k = g.show || 3, pre = g.study.line.slice(0, k), key = pre[pre.length - 1];
  return miniSVG(lineSpec(pre), { cls: 'lxb', last: key !== undefined ? mPath(key) : null, flip: g.side === P2 });
}
async function openOpenings(grp) {
  await openReady; selTab('open');
  if (!OPEN) { toast(t('ls.fail')); return; }
  $('#lsListTitle').textContent = t('op.title'); $('#lsListDesc').textContent = t('op.desc');
  const pr = opProg(), grps = [...new Set(OPEN.sets.map(g => g.grp))];
  if (grp) opGrpSel = grp; if (!grps.includes(opGrpSel)) opGrpSel = grps[0];
  const G0 = opGrpSel, stat = k => { const L = OPEN.sets.filter(g => g.grp === k); return { n: L.length, ok: L.filter(g => pr[g.id] && pr[g.id].pass).length }; }, q = stat(G0);
  const icon = k => `<span class="ic sv">${k === 'a' ? discIcon('炮', true) : k === 'b' ? discIcon('相', true) : discIcon('兵', true)}</span>`;
  const cards = OPEN.sets.map((g, i) => {
    if (g.grp !== G0) return '';
    const r = pr[g.id];
    return `<button class="lx-card${r && r.pass ? ' clear' : ''}" data-o="${i}"><span class="lx-th">${opThumb(g)}</span><span class="lx-tx">` +
      `<span class="lx-top"><span class="lx-no">${escHb(opMovesText(g))}</span>${lxSt(r, true)}</span>` +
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
  $('#liStep').textContent = t('op.title') + ' · ' + opMovesText(g);
  $('#liTitle').textContent = LL(g.title);
  if (window.LuxIntro) {   // the common opening page (shared/luxintro.js, 2026-11-11): board · lead · the two ways in · history (with trivia)
    const fig = miniSVG(lineSpec(pre), { last: last !== undefined ? mPath(last) : null, flip: g.side === P2 });
    LuxIntro.load('lux.json?v=1').then(X => {
      if (openChoiceIdx !== i) return;
      const U = LL(X.ui || {}) || {}, x = (X.openings || {})[g.id] || {};
      LuxIntro.opening({ step: $('#liStep').textContent, title: LL(g.title), fig, cap: U.figO, lead: opIntro(g),
        choices: [{ ic: '📖', b: t('op.study'), small: t('op.studyDesc', { n: g.study.line.length }), attrs: 'data-study="1"' }, { ic: '✎', b: t('op.practice'), small: t('op.practiceDesc'), attrs: 'data-practice="1"' }],
        secs: [LL(x.hist) && { h: LuxIntro.head('hist', LANG), html: [LL(x.hist), LL(x.trivia)].filter(Boolean) }].filter(Boolean) });
    });
    $('#btnLessonStart').classList.add('hidden');
    showLessonView('lessonIntroView'); showOverlay('#lessonOverlay'); return;
  }
  $('#liBody').innerHTML = miniSVG(lineSpec(pre), { last: last !== undefined ? mPath(last) : null, flip: g.side === P2 }) + opIntro(g).map(x => `<p>${x}</p>`).join('') +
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
    pr = `<span class="pdisc p${side}"></span><b style="font-size:16px"><bdi>${Math.floor((i - 1) / 2) + 1}${side === P1 ? '.' : '...'} ${escHb(mvAt(i - 1))}</bdi></b>`;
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
  savedGame = null; exitSpecial();
  busyToken++; cancelWorker('ai'); cancelWorker('ana');
  Object.assign(settings, { mode: 'ai' }); humanColor = side; rgame = null; manualEnd = null;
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

// ====================================================================== puzzles: mate in N (杀法), PZBook v2
let PUZZLES = null;
const puzzlesReady = fetch('puzzles.json?v=3').then(r => r.json()).then(d => (PUZZLES = d)).catch(() => null);
let pzLevel = 0;
const pzKey = (id, j) => id + '-' + j;
const starVal = x => x === true ? 3 : (+x || 0);
const pzAt = (T, j) => T.puzzles[j];
function pzRecs(T, pr) { pr = pr || pzProgress(); return T.puzzles.map((_, j) => starVal(pr[pzKey(T.id, j)])); }
function themeTier(T) { const n = T.puzzles.reduce((a, P) => a + (P.n || 1), 0) / Math.max(1, T.puzzles.length); return Math.max(0, Math.min(5, Math.round((n - 1) * 1.1))); }
function showPzView(v) { ['pzListView', 'pzGridView'].forEach(id => $('#' + id).classList.toggle('hidden', id !== v)); }
// collection home (PZBook.home): hero → daily → tabs (詰め / 連将 / 杀法) → theme cards with the position
const PZ_LAST = STORE + '-pz-last', PZ_TAB = STORE + '-pz-tab', PZ_GRPS = ['Mate', 'Check', 'Pattern'], PZ_GIC = { Mate: 'trophy', Check: 'bolt', Pattern: 'crown' };
const PZ_GLY = { hc: '馬', dc: '炮', mg: '砲', wc: '傌', face: '帥', rr: '俥' };
const pzBadge = T => PZ_GLY[T.id] ? `<b class="gl">${PZ_GLY[T.id]}</b>` : `<b class="gl">${(T.id.match(/\d+$/) || [''])[0]}</b>`;
function pzThumbOf(T, j) { if (j < 0) j = T.puzzles.length - 1; const P = pzAt(T, j); return P && P.s ? { board: pzThumbSVG(T, j, P), tm: `<span class="pdisc p${E.Pos.from(P.s).turn}"></span>` } : { board: '' }; }
async function openPuzzles() {
  const d = await puzzlesReady; selTab('puzzle');
  if (!d) { toast(t('ls.fail')); return; }
  PZBook.setLang(LANG);
  const pr = pzProgress(), dl = dailyPick(), di = dailyInfo(), Ts = PUZZLES.themes, idx = Ts.map((_, i) => i);
  const cats = PZ_GRPS.filter(g => Ts.some(T => T.grp === g));
  let curT = ''; try { curT = localStorage.getItem(PZ_TAB) || ''; } catch (e) {} if (!cats.includes(curT)) curT = cats[0];
  const cont = PZBook.resume(idx.map(i => ({ key: String(i), recs: pzRecs(Ts[i], pr), cat: Ts[i].grp })), PZ_LAST);
  const box = $('#pzLevels');
  box.innerHTML = PZBook.home({
    title: t('pz.title'), lead: t('pz.desc'), all: idx.map(i => pzRecs(Ts[i], pr)),
    cont: cont && { key: cont.key + ':' + cont.j, no: cont.j + 1, name: t('pz.th.' + Ts[+cont.key].id) },
    daily: dl ? [{ key: '1', board: pzThumbOf(Ts[dl.L], dl.j).board, title: '★ ' + t('daily.title'), date: dl.date.slice(5).replace('-', '/'), done: di.today, go: t('daily.go'),
      sub: `${t('pz.th.' + Ts[dl.L].id)} · 🔥 ${t('daily.streak', { n: di.streak })}${di.best > 1 ? ' · ' + t('daily.best', { n: di.best }) : ''}` }] : [],
    cats: cats.map(g => { const r = idx.filter(i => Ts[i].grp === g).map(i => pzRecs(Ts[i], pr)).flat(); return { key: g, icon: PZBook.icon(PZ_GIC[g]), name: t('pz.grp' + g), done: r.filter(x => x > 0).length, total: r.length }; }),
    cur: curT, catDesc: t('pz.grp' + curT + 'Sub'),
    cards: idx.filter(i => Ts[i].grp === curT).map(i => { const T = Ts[i], r = pzRecs(T, pr); return Object.assign({ key: i, badge: pzBadge(T), name: t('pz.th.' + T.id), desc: t('pz.th.' + T.id + '.sub'), recs: r, tier: themeTier(T) }, pzThumbOf(T, PZBook.nextIndex(r))); }),
  });
  PZBook.bindHome(box, {
    cat: k => { try { localStorage.setItem(PZ_TAB, k); } catch (e) {} openPuzzles(); },
    cont: x => { const [i, j] = x.split(':'); startPuzzle(+i, +j); },
    daily: () => { const dl = dailyPick(); if (dl) startPuzzle(dl.L, dl.j, dl.date); },
    card: i => openPzGrid(+i),
  });
  showPzView('pzListView'); showOverlay('#puzzleOverlay');
}
function openPzGrid(i, curJ) {
  pzLevel = i; const L = PUZZLES.themes[i];
  PZBook.setLang(LANG);
  $('#pzLevelHead').innerHTML = PZBook.ghead({ badge: pzBadge(L), name: t('pz.th.' + L.id), desc: t('pz.th.' + L.id + '.sub'), chips: [t('pz.grp' + L.grp), PZBook.t('count', { n: L.puzzles.length })], tier: themeTier(L) });
  $('#pzGrid').innerHTML = PZBook.grid({ recs: pzRecs(L), cur: curJ });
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
function startPuzzle(L, j, daily) {
  hideOverlay('#puzzleOverlay');
  stashGame(); lesson = null; document.body.classList.remove('in-lesson');
  const T = PUZZLES.themes[L], P = pzAt(T, j);
  if (!daily) PZBook.lastSet(PZ_LAST, L);
  puzzle = { L, j, P, T, ck: !!(P.ck || T.ck), me: E.Pos.from(P.s).turn, n: P.n, state: 'play', busy: false, used: 0, daily: daily || null, hinted: false, failed: false, answered: false };
  document.body.classList.add('in-puzzle');
  enterSpecial(P.s);
  update(false); renderPuzzleCard(); pzStatus(t(puzzle.ck ? 'pz.startCk' : 'pz.start'));
}
function renderPuzzleCard() {
  const Pz = puzzle, L = Pz.T;
  $('#pzStep').textContent = Pz.daily ? `★ ${t('daily.title')} · ${Pz.daily.slice(5).replace('-', '/')}` : `${t('pz.th.' + L.id)} · ${PZBook.t('stage', { n: Math.floor(Pz.j / PZBook.STAGE) + 1 })} · No.${Pz.j + 1}`;
  $('#pzTitle').textContent = t(Pz.ck ? 'pz.ckIn' : 'pz.winIn', { n: Pz.n });
  $('#pzGoal').innerHTML = `<span class="pdisc p${Pz.me}"></span><span>${t(Pz.ck ? 'pz.goalCk' : 'pz.goal', { c: pname(Pz.me), n: Pz.n })}</span>`;
  $('#pzDots').innerHTML = Array.from({ length: Pz.n }, (_, i) => `<i class="${i < Pz.used ? (Pz.bad && Pz.bad.includes(i) ? 'ng' : 'ok') : ''} ${i === Pz.used && Pz.state === 'play' ? 'cur' : ''}"></i>`).join('');
  $('#pzNext').disabled = !!Pz.daily || Pz.j + 1 >= L.puzzles.length || !PZBook.isOpen(pzRecs(L), Pz.j + 1);
  $('#pzHint').disabled = Pz.state !== 'play'; $('#pzAnswer').disabled = Pz.busy;
  renderInfo();
}
function pzStatus(html) { $('#pzStatus').innerHTML = html; }
function mateReq(n, defend) { return request('ai', { type: 'puzzle', moves: moves.slice(0, cur), n, defend: !!defend, checks: puzzle ? puzzle.ck : false }).then(r => r && r.list); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
function pickDefence(list) { let best = null; for (const e of list) { const v = e.need === 0 ? 99 : e.need < 0 ? 50 : e.need; if (!best || v > best.v) best = { m: e.m, v }; } return best.m; }
// the defender's reply: the longest resistance; among replies that resist equally long, the one the engine values best
// (the first one in generation order could be a needless sacrifice — tools/audit_puzzles.js "tie")
async function pickDefenceBest(list) {
  const sc = e => e.need === 0 ? 99 : e.need < 0 ? 50 : e.need, top = Math.max(...list.map(sc)), tied = list.filter(e => sc(e) === top);
  if (tied.length < 2) return pickDefence(list);
  const r = await request('ai', { type: 'analyze', moves: moves.slice(0, cur), time: 400 });
  const an = (r && r.list) || [], v = m => { const e = an.find(x => x.m === m); return e ? e.v : -1e9; };
  return tied.reduce((a, b) => v(b.m) > v(a.m) ? b : a).m;
}
function pickAttack(list, left) { let best = null; for (const e of list) if (e.need > 0 && e.need <= left && (!best || e.need < best.need)) best = e; return best && best.m; }
const pzReached = (Pz, pos) => pos.status() === -1;
// ---- puzzles v2: a wrong move does not end the puzzle at once. The defender (the engine's best reply) answers and the
// player may keep going until the puzzle's move count is used up; mating within it still counts (★★).
// "Obvious mistake" (the puzzle ends after the defender's reply; nothing is taken back, the right move is not shown — 追88):
//   1. losing at once: after the move the opponent mates with its very next move (or the own king is left facing mate);
//   2. a checks-only puzzle (連将): a move that is not a check.
function pzBlunder(Pz, before, m) {
  const after = before.clone().play(m);
  if (after.status() !== 0) return null;
  if (Pz.ck && !after.inCheck()) return 'nock';
  for (const x of after.moves()) { const q = after.clone().play(x); if (q.status() === -1) return 'lose'; }
  return null;
}
async function puzzleMove(m) {
  const Pz = puzzle; Pz.busy = true; lessonMarks = [];
  const left = Pz.n - Pz.used, tok = busyToken;
  pzStatus(t('pz.checking'));
  const list = await mateReq(left);       // values of the position before the move
  if (!list || puzzle !== Pz || tok !== busyToken) return;
  const before = posAt(cur).pos.clone();
  playMove2(m);
  Pz.used++;
  renderPuzzleCard();
  const e = list.find(x => x.m === m), dm = moveDur(m, before);
  if (pzReached(Pz, posAt(cur).pos)) { setTimeout(() => puzzleSolved(), dm + 200); return; }
  // (追88, 2026-11-27 担当D) the 詰め rule of the 3D table (atlas/puzzles.js jgMoved): a move off the solution is not taken back and the
  // right move is not shown — the defender answers (after a move that lets it mate at once, pz.bl.lose, with that mate: JanggiPzWhy.mateReply;
  // otherwise the engine's move) and the words say what it did on the board (janggi/pzwhy.js); the solution only with 「答えを見る」.
  // A move that is not a check in a checks-only puzzle (pz.bl.nock), the last move of the count, or a mate against you end the puzzle.
  if (!e || !(e.need > 0) || e.need > left) {
    const W = window.JanggiPzWhy, bl = pzBlunder(Pz, before, m), b2 = posAt(cur).pos.clone();
    Pz.failed = true; Pz.strayed = true; (Pz.bad = Pz.bad || []).push(Pz.used - 1);
    renderPuzzleCard();
    pzStatus(t('pz.checking'));
    let rm = bl === 'lose' && W ? W.mateReply(E, b2) : null;
    if (rm == null) { const res = await request('ai', { type: 'think', moves: moves.slice(0, cur), level: 17 }); if (!res || puzzle !== Pz || tok !== busyToken) return; rm = res.move; }
    await sleep(Math.max(0, dm + 250));
    if (puzzle !== Pz || tok !== busyToken) return;
    if (rm === undefined || rm === null || rm < 0) { Pz.state = 'fail'; Pz.busy = false; renderPuzzleCard(); pzStatus(`<b class="ng">${t('pz.fail')}</b> ${PZBook.t('outOfMoves', { n: Pz.n })}`); return; }
    playMove2(rm);
    await sleep(moveDur(rm, b2));
    if (puzzle !== Pz) return;
    Pz.busy = false;
    // (追42) what the reply did on the board (marked red) and whether a mate is still there in the moves left (janggi/pzwhy.js)
    const wy = W ? W.why(E, b2, rm) : null, left2 = Pz.n - Pz.used;
    if (wy && wy.k !== 'pass') { lessonMarks = []; markMove(posAt(cur).pos, rm, 'ng'); update(false); }
    if (bl || left2 <= 0 || statusAt(cur).over) {
      Pz.state = 'fail'; playChime(false); renderPuzzleCard();
      pzStatus(`<b class="ng">${t('pz.fail')}</b> ${bl === 'nock' ? t('pz.bl.nock', { n: Pz.n }) + ' ' : ''}${W ? W.say(LANG, wy, null, 0) : ''}${wy && wy.k === 'mated' ? '' : ' ' + PZBook.t('outOfMoves', { n: Pz.n })}`);
      return;
    }
    let reach = null;
    if (W) { const L2 = await mateReq(left2, false); if (puzzle !== Pz) return; reach = (L2 || []).some(x => x.need > 0 && x.need <= left2); }
    renderPuzzleCard(); boardEl.classList.toggle('can', canHumanPlay());
    pzStatus(W ? `<b class="ng">${t('pz.stray')}</b> ${W.say(LANG, wy, reach, left2)}` : `<b class="ng">${t('pz.stray')}</b> ${PZBook.t('movesLeft', { n: Pz.n - Pz.used })}`);
    return;
  }
  pzStatus(t('pz.checking'));   // (追88: nothing is judged on the way — no 「良い手です」)
  const dl = await mateReq(Pz.n - Pz.used, true);
  if (!dl || puzzle !== Pz || tok !== busyToken) return;
  await sleep(Math.max(0, dm + 250));
  if (puzzle !== Pz) return;
  if (!dl.length) { puzzleSolved(); return; }
  const r = await pickDefenceBest(dl), b3 = posAt(cur).pos;
  if (puzzle !== Pz || tok !== busyToken) return;
  playMove2(r);
  await sleep(moveDur(r, b3));
  if (puzzle !== Pz) return;
  Pz.busy = false;
  renderPuzzleCard(); boardEl.classList.toggle('can', canHumanPlay());
  pzStatus(t('pz.yourMove', { n: Pz.n - Pz.used }));
}
function playMove2(m) { moves = moves.slice(0, cur); moves.push(m); cur = moves.length; hintList = null; update(true); }
function puzzleSolved() {
  const Pz = puzzle; if (!Pz) return;
  Pz.state = 'solved'; Pz.busy = false;
  const pr = pzProgress(), k = pzKey(Pz.T.id, Pz.j), stars = PZBook.starsFor(Pz);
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
$('#pzHint').onclick = async () => {
  const Pz = puzzle; if (!Pz || Pz.state !== 'play' || Pz.busy) return;
  const left = Pz.n - Pz.used, list = await mateReq(left); if (puzzle !== Pz || !list) return;
  Pz.hinted = true;
  const good = list.filter(x => x.need > 0 && x.need <= left);
  lessonMarks = [];
  for (const f of new Set(good.map(x => mFrom(x.m)))) lessonMarks.push({ at: f, cls: 'ok' });   // the piece to move, not the whole move
  renderFx();
  pzStatus(t('pz.hintText'));
};
$('#pzAnswer').onclick = async () => {
  const Pz = puzzle; if (!Pz || Pz.busy) return;
  Pz.busy = true; Pz.state = 'answer'; Pz.hinted = true; Pz.answered = true; lessonMarks = []; hintList = null;
  moves = []; cur = 0; Pz.used = 0; Pz.bad = []; update(false); renderPuzzleCard();
  pzStatus(t('pz.showing'));
  for (let step = 0; step < 24; step++) {
    if (puzzle !== Pz) return;
    const pos = posAt(cur).pos;
    if (statusAt(cur).over || (cur > 0 && pzReached(Pz, pos))) break;
    const att = toMoveAt(cur) === Pz.me, left = Pz.n - Pz.used;
    let m;
    if (att && step === 0) m = Pz.P.a;
    else { const list = await mateReq(left, !att); if (puzzle !== Pz || !list) return; m = att ? pickAttack(list, left) : (list.length ? await pickDefenceBest(list) : null); if (puzzle !== Pz) return; }
    if (m == null) break;
    await sleep(700); if (puzzle !== Pz) return;
    playMove2(m); if (att) Pz.used++;
    renderPuzzleCard();
    await sleep(moveDur(m, pos));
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
  studyEnd();
  if (lesson || puzzle) return;
  if (moves.length < 1) { toast(t('nokifu')); return; }
  if (rv && rv.key === gameKey() && (rv.running || rv.done === rv.total)) { rvOpen = true; renderReview(); rvbRender(); revealReview(); return; }   // (the box under the board comes back too)
  rvCancel();
  const game = moves.slice(), key = gameKey(), st0 = startSpec;
  const run = rv = { key, list: [], done: 0, total: game.length, running: true, ws: [] };
  for (let k = 0; k < RV_WORKERS; k++) run.ws.push(makeWorker());
  rvOpen = true; renderReview(); revealReview();
  let next = 0;
  const loop = async w => {
    while (next < game.length && rv === run) {
      const i = next++, pk = startKey() + '|' + game.slice(0, i).join(',');
      let list = anaCache.get(pk);
      if (!list) {
        const res = await new Promise(resolve => { const id = ++jobId; w.jobs.set(id, { resolve }); w.postMessage({ type: 'analyze', start: st0, moves: game.slice(0, i), time: i < 10 ? 500 : 800, id }); });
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
  if (!matchMedia(window.HeaderBar ? HeaderBar.MEDIA : '(hover: hover) and (pointer: fine) and (min-width: 1040px) and (min-aspect-ratio: 3/4)').matches) setTimeout(() => $('#reviewCard').scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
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
  const ok = !q && mine.v >= best.v - 15;
  return { q, ok, desc, best: best.m, m, loss };
}
// material after a move once the opponent's best immediate recapture is played (mover's view, rough points)
const PV = [0, 0, 2, 2, 4, 9, 4.5, 1];
const pval = (pos, s) => { const p = pos.at(s); return p ? PV[typeOf(p)] + (typeOf(p) === E.PAWN && (colorOf(p) ? s >= 45 : s < 45) ? 1 : 0) : 0; };
function bestCapture(pos) { let b = 0; for (const m of pos.moves()) { const v = pval(pos, mTo(m)); if (v > b) { const q = pos.clone().play(m); const back = q.moves().some(x => mTo(x) === mTo(m)) ? PV[typeOf(pos.at(mFrom(m)))] : 0; b = Math.max(b, v - back); } } return b; }
const matAfter = (pos, m) => pval(pos, mTo(m)) - bestCapture(pos.clone().play(m));
// 振り返り解説: the move being viewed is explained; at the end of the game a short summary
const crName = (pos, x) => '<bdi>' + escHb(mvIn(pos, x)) + '</bdi>';
function crExplain(i, j) {   // { kind, txt } for move i (played from position i)
  const pos = posAt(i).pos, m = j.m, b = j.best, L = rv.list[i], vb = (L.find(e => e.m === b) || {}).v, vm = (L.find(e => e.m === m) || {}).v;
  if (pos.moves().length === 1) return { kind: '', txt: t('cr.forced') };
  if (!j.q) {
    if (j.ok) return { kind: vm > WINT ? 'mate' : '', txt: vm > WINT ? t('cr.bestMate') : t('cr.best') };
    return { kind: '', txt: t('cr.good', { b: crName(pos, b) }) };
  }
  if (vb > WINT && !(vm > WINT)) return { kind: 'missMate', txt: t('cr.missMate', { b: crName(pos, b) }) };
  if (vm < -WINT && !(vb < -WINT)) return { kind: 'allowMate', txt: t('cr.allowMate', { b: crName(pos, b) }) };
  const gm = matAfter(pos, m), gb = matAfter(pos, b);
  if (gb >= gm + 1.5 && gb >= 1.5) return { kind: 'missWin', txt: t('cr.missWin', { b: crName(pos, b) }) };
  if (gm <= -1.5 && gb >= gm + 1.5) return { kind: 'hang', txt: t('cr.hang', { b: crName(pos, b) }) };
  const after = pos.clone().play(m), me = pos.side;
  const myCount = c => { let n = 0; for (let s = 0; s < 90; s++) { const p = after.at(s); if (p && colorOf(p) === c && (typeOf(p) === E.ADVISOR || typeOf(p) === E.ELEPHANT)) n++; } return n; };
  if ((typeOf(pos.at(mFrom(m))) === E.KING) && !pos.inCheck()) return { kind: 'king', txt: t('cr.king', { b: crName(pos, b) }) };
  if (myCount(me) < 4 && typeOf(pos.at(mTo(m))) === 0 && (typeOf(pos.at(mFrom(m))) === E.ADVISOR || typeOf(pos.at(mFrom(m))) === E.ELEPHANT) && !pos.inCheck()) return { kind: 'gen', txt: t('cr.gen', { d: j.desc, b: crName(pos, b) }) };
  return { kind: 'gen', txt: t('cr.gen', { d: j.desc, b: crName(pos, b) }) };
}
function rvCoach() {
  let h = `<div class="cr-box"><div class="cr-h">${t('cr.title')}</div>`;
  if (cur < moves.length) {   // one move
    const i = cur, j = rvJudge(i), who = toMoveAt(i);
    h += `<p class="cr-mv"><b>${t('cr.move', { n: i + 1, who: sideLabel(who), m: '<bdi>' + escHb(mvAt(i)) + '</bdi>' })}</b>${j && j.q ? ` <span class="tag ${j.q}">${t('q.' + j.q)}</span>` : j && j.ok ? ` <span class="tag best">${t('q.best')}</span>` : ''}</p>`;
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
    h += `<p class="cr-mv"><span class="cr-turn">${t('cr.turn')}</span> <b>${t('cr.move', { n: top.i + 1, who: sideLabel(top.who), m: '<bdi>' + escHb(mvAt(top.i)) + '</bdi>' })}</b> <span class="tag ${top.q}">${t('q.' + top.q)}</span> <button class="cr-see" data-i="${top.i}">${t('cr.see')}</button></p>`;
  }
  return h + `<p class="cr-more">${t('cr.nav')}</p></div>`;
}
function sideLabel(p) { return settings.mode === 'ai' ? (p === humanColor ? t('you') : AIW()) : pname(p); }
function renderReview() {
  if (inStudy()) return;
  const card = $('#reviewCard');
  if (rv && !lesson && !puzzle && rv.key !== gameKey()) { rvCancel(); rv = null; rvOpen = false; }
  const show = !lesson && !puzzle && rvOpen && rv;
  card.classList.toggle('show', !!show);
  document.body.classList.toggle('rv-on', !!show);
  if (!show) return;
  let html;
  if (rv.running) {
    html = `<div style="font-size:12px;color:var(--muted)">${t('rv.running', { a: rv.done, b: rv.total })}</div><div class="rv-prog"><i style="width:${rv.total ? rv.done / rv.total * 100 : 0}%"></i></div>`;
  } else {
    const list = [];
    for (let i = 0; i < moves.length; i++) { const j = rvJudge(i); if (j && j.q) list.push({ i, ...j }); }
    html = rvbShow() && RVB.pc() ? '' : rvCoach();
    const shown = list.length > 10 ? list.slice().sort((a, b) => (b.q === 'bad') - (a.q === 'bad') || b.loss - a.loss).slice(0, 10).sort((a, b) => a.i - b.i) : list;
    if (shown.length) html += `<div class="rv-list">${shown.map(x => `<button data-i="${x.i}" class="${cur === x.i ? 'cur' : ''}"><span class="tag ${x.q}">${t('q.' + x.q)}</span><span class="mv">${x.i + 1}. <i class="p${toMoveAt(x.i)}"></i>${escHb(mvAt(x.i))} → ${escHb(mvIn(posAt(x.i).pos, x.best))}</span><span class="ls">${x.desc}</span></button>`).join('')}</div>`;
    else html += `<div class="rv-note" style="color:#8fe3b8">${t('rv.clean')}</div>`;
    html += `<div class="rv-note" style="color:var(--dim);font-size:11px;line-height:1.6">${t('rv.note')}</div>`;
  }
  const keepTop = card.scrollTop;
  $('#rvBody').innerHTML = html;
  { const cb = $('#rvBody > .cr-box'); if (cb) card.style.setProperty('--rvh', Math.round(cb.getBoundingClientRect().bottom - card.getBoundingClientRect().top + card.scrollTop + 14) + 'px'); else card.style.removeProperty('--rvh'); card.scrollTop = keepTop; }
}
// on the board: the analysis of the viewed position, the move actually played and the best move
function drawReviewFx(svg) {
  if (lesson || puzzle || !rvOpen || !rv || rv.running || rv.key !== gameKey() || cur >= moves.length || sel) return false;
  const L = rv.list[cur]; if (!L) return false;
  drawHints(L, svg);
  const j = rvJudge(cur), m = moves[cur];
  fxDiv('mark played' + (j && j.q ? ' ' + j.q : ''), mTo(m));
  svgArrow(svg, mPath(m), 'pl');
  return true;
}
$('#rvBody').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) viewAt(+b.dataset.i); });
$('#rvClose').onclick = () => { rvOpen = false; if (rv && rv.running) rvCancel(); renderReview(); renderFx(); renderKifu(); rvbRender(); };   // (閉じる also closes the box under the board, as in every game)
$('#btnAnalyze').onclick = () => runReview();
// strongest analysis (pro/, several threads): the displayed position in a new tab (that page is cross-origin isolated)
$('#btnPro').onclick = () => {
  if (rtLive() || settings.mode === 'online') return;
  const q = new URLSearchParams(); if (startSpec) q.set('start', startSpec); if (cur) q.set('moves', moves.slice(0, cur).join(','));
  window.open('pro/' + (q.toString() ? '?' + q : ''), '_blank', 'noopener');
};
$('#btnResAnalyze').onclick = () => { hideOverlay('#resultOverlay'); runReview(); };

// ---------------------------------------------------------------- PC review box (rvbox.js): commentary, candidate moves with lines, study mode
// study mode: `moves` is swapped for a copy of the game up to the studied position (the game itself is kept in rvStudy);
// the record, graph and review card are not redrawn meanwhile, nothing is saved, and "back to game" puts everything back.
var rvStudy = null, rvbHover = null, rvbW = null, RVB = null;
function inStudy() { return !!(rvStudy && moves === rvStudy.line); }
function rvbGameKey() { return inStudy() ? startKey() + '|' + rvStudy.orig.join(',') : gameKey(); }
function rvbShow() {
  if (!RVB || lesson || puzzle || settings.mode === 'online' || rtLive() || !rvOpen || !rv || rv.running || rv.key !== rvbGameKey()) return false;
  return true;   // 分析を押したら手数・対局中かどうかに関係なく下の検討ボックスを出す（共通・2026-11-06）
}
function rvbStart() {
  if (inStudy() || !rvbShow()) return false;
  stopPlay(); busyToken++; cancelWorker('ai'); thinking = 0; animating = false; sel = null; setHover(-1);
  rvStudy = { orig: moves, cur, evals, reviewing, gameOverShown, base: cur };
  moves = moves.slice(0, cur); rvStudy.line = moves; evals = evals.slice(0, cur + 1); reviewing = false; hintList = null;
  update(false); afterPosition();
  return true;
}
function studyMove(m) {
  const before = posAt(cur).pos;
  moves.length = cur; moves.push(m); cur = moves.length; evals.length = cur; hintList = null; rvbHover = null;
  const d = moveDur(m, before);
  animating = animOn(); setTimeout(() => { animating = false; renderFx(); boardEl.classList.toggle('can', canHumanPlay()); }, d);
  update(true); afterPosition();
}
function studyBack() {
  if (!inStudy() || cur <= rvStudy.base) return;
  busyToken++; animating = false; moves.length = cur - 1; cur = moves.length; evals.length = cur + 1; hintList = null; rvbHover = null;
  update(false); afterPosition();
}
// back to the game position (quiet: the caller redraws)
function studyEnd(quiet) {
  if (!rvStudy) return;
  const S = rvStudy; rvStudy = null; rvbHover = null;
  if (moves !== S.line) return;   // the game was replaced meanwhile: nothing to restore
  busyToken++; cancelWorker('ai'); thinking = 0; animating = false; sel = null;
  moves = S.orig; cur = S.cur; evals = S.evals; reviewing = S.reviewing; gameOverShown = S.gameOverShown; hintList = null;
  if (!quiet) { shownKey = ''; update(false); afterPosition(); }
}
function rvbWorker() { if (!rvbW) rvbW = makeWorker(); return rvbW; }
function rvbCands(push, done) {
  const w = rvbWorker(), id = ++jobId, mv = moves.slice(0, cur), st0 = startSpec, idx = cur;
  const played = !inStudy() && idx < moves.length ? moves[idx] : -1;
  const conv = list => (list || []).map(e => {
    const lb = valLabel(e.v), p = E.replay(st0, mv).pos, names = [];
    for (let j = 0; j < e.pv.length && j < 10; j++) { const m = e.pv[j]; if (!p.moves().includes(m)) break; names.push(mvIn(p, m)); p.play(m); }
    return { id: e.m, move: `<bdi>${escHb(names[0] || '')}</bdi>`, val: lb.big + (lb.small ? ' ' + lb.small : ''), cls: e.v > 25 ? 'pos' : e.v < -25 ? 'neg' : '', pv: names.slice(1).map(x => `<bdi>${escHb(x)}</bdi>`).join(' '), played: e.m === played, ref: { m: e.m, pv: e.pv, key: keyOf(idx) } };
  });
  const info = m => ({ depth: m.depth || 0, nodes: m.nodes || 0, partial: !!m.partial });
  const mp = MTP && MTP.pool();   // (the threads when free)
  if (mp) {
    mp.run({ type: 'mpvLoop', start: st0, moves: mv, n: 4, depth: 40 }, m => push(conv(m.list), info(m)), 'rvb').then(r => done(r && r.list ? conv(r.list) : null, r ? info(r) : {}));
    return () => MTP.cancel('rvb');
  }
  w.jobs.set(id, { resolve: r => done(r && r.list ? conv(r.list) : null, r ? info(r) : {}), onProgress: m => push(conv(m.list), info(m)) });
  w.postMessage({ type: 'mpvLoop', start: st0, moves: mv, n: 4, depth: 40, id });   // continuous analysis: RVB terminates it to stop
  return () => { if (rvbW === w) { w.terminate(); w.jobs.forEach(j => j.resolve(null)); rvbW = null; } };
}
function rvbRender() {
  if (!RVB) return;
  if (rvStudy && !inStudy()) { rvStudy = null; rvbHover = null; }
  if (!rvbShow()) { RVB.render({ show: false }); return; }
  const key = keyOf(cur), over = gameOver(cur), pos = posAt(cur).pos;
  let head, explain = '';
  if (inStudy()) {
    const k = cur - rvStudy.base;
    head = `${escHb(RVB.T('from', { n: rvStudy.base, k }))}${k ? ` · <bdi>${escHb(mvAt(cur - 1))}</bdi>` : ''}`;
    const st = statusAt(cur), ev = evals[cur];
    explain = over ? `<p><b>${escHb(st.winner ? t('hb.won', { c: pname(st.winner) }) : t('res.draw'))}</b></p>` : `<p>${escHb(t('hb.turn', { c: pname(pos.turn) }))}${ev ? ' · ' + escHb(evalText(ev)) : ''}</p>`;
  } else if (cur < moves.length) {
    const j = rvJudge(cur), who = toMoveAt(cur);
    const q = !j ? '' : j.q || (j.ok ? 'best' : '');
    head = `<b>${t('cr.move', { n: cur + 1, who: sideLabel(who), m: '<bdi>' + escHb(mvAt(cur)) + '</bdi>' })}</b>${q ? `<span class="tag ${q}">${t('q.' + q)}</span>` : ''}`;
    if (!j) explain = `<p>${t('cr.noData')}</p>`;
    else { const x = crExplain(cur, j); explain = `<p>${x.txt}</p>` + (x.kind ? `<p class="cr-tip">${t('cr.tip.' + x.kind)}</p>` : ''); }
  } else {
    head = escHb(RVB.T(gameOver(moves.length) ? 'final' : 'now'));   // (対局の途中で分析したときは「現在の局面」)
    explain = rvCoach().replace(/<div class="cr-h">[\s\S]*?<\/div>/, '').replace(/<p class="cr-more">[\s\S]*?<\/p>/, '');
  }
  RVB.render({ show: true, study: inStudy(), canBack: inStudy() && cur > rvStudy.base, head, explain, unit: RVB.T('unit'), key: over ? '' : key, start: over ? null : rvbCands });
}
// the hovered candidate on the board: its arrow, then the reply
function drawRvbFx(svg) {
  const h = rvbHover; if (!h || !RVB || !RVB.on || h.key !== keyOf(cur)) return false;
  const pv = h.pv && h.pv.length ? h.pv : [h.m];
  svgArrow(svg, mPath(pv[0]), 'ok');
  if (pv[1] !== undefined) svgArrow(svg, mPath(pv[1]), 'rvb2');
  fxDiv('mark rvbsel', mFrom(pv[0]));
  return true;
}
if (window.RvBox && window.HeaderBar && !document.documentElement.classList.contains('atlas-skin')) RVB = RvBox.create({
  app: document.querySelector('.app'), media: HeaderBar.MEDIA, lang: () => LANG, boardWrap: $('#frame'), boardRing: $('#board'),
  refresh: () => { renderFx(); rvbRender(); },
  onStudy: () => rvbStart(),
  onRestore: () => studyEnd(),
  onBack: () => studyBack(),
  onHover: ref => { rvbHover = ref; renderFx(); },
  onPick: ref => {
    if (!ref || ref.key !== keyOf(cur)) return;
    if (!inStudy() && !rvbStart()) return;
    if (posAt(cur).pos.moves().includes(ref.m) && canHumanPlay()) studyMove(ref.m);
  },
});
document.addEventListener('click', e => { const b = e.target.closest('.rvbox .cr-see[data-i]'); if (b) viewAt(+b.dataset.i); });

// ====================================================================== share / load
const K64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
// 3 characters per move: from * 90 + to in base 64
function encMoves(list) { let s = ''; for (const m of list) { const n = mFrom(m) * 90 + mTo(m); s += K64[n >> 12] + K64[(n >> 6) & 63] + K64[n & 63]; } return s; }
function decMoves(s, start) {
  if (!/^[A-Za-z0-9_-]*$/.test(s) || s.length % 3) return null;
  const pos = E.Pos.from(start || null), out = [];
  for (let i = 0; i < s.length; i += 3) {
    const n = (K64.indexOf(s[i]) << 12) | (K64.indexOf(s[i + 1]) << 6) | K64.indexOf(s[i + 2]), f = Math.floor(n / 90), to = n % 90, m = E.mv(f, to);
    if (f > 89 || !pos.moves().includes(m)) return null;
    out.push(m); pos.play(m);
  }
  return out;
}
// "1. 炮二平五 马8进7 2. …" (Chinese / Japanese), WXF ("C2=5 H8+7"), ICCS ("h2e2 h9g7") or a share URL
function parseGameText(v) {
  v = (v || '').trim();
  const h = v.match(/#(.*)$/);
  if (h) { const q = new URLSearchParams(h[1]); if (!q.has('k')) return null; const list = decMoves(q.get('k') || ''); if (!list) return null; return { list, n: q.has('n') ? parseInt(q.get('n'), 10) : undefined }; }
  v = v.replace(/\[[^\]]*\]/g, ' ').replace(/\{[^}]*\}/g, ' ').replace(/(^|\s)\d+\s*\.(\.\.)?/g, ' ').replace(/\*|1-0|0-1|1\/2-1\/2/g, ' ');
  const toks = v.split(/[\s,;、，]+/).filter(Boolean);
  if (!toks.length) return null;
  const pos = E.Pos.from(null), out = [];
  for (let k = 0; k < toks.length; k++) {
    const m = E.parse(pos, toks[k]); if (m == null) return { bad: k + 1 };
    pos.play(m); out.push(m);
  }
  return { list: out };
}
function openLoaded(list, n) {
  studyEnd(true);
  ['#resultOverlay', '#newOverlay', '#lessonOverlay', '#puzzleOverlay', '#pasteOverlay'].forEach(hideOverlay);
  if (lesson || puzzle) { savedGame = null; exitSpecial(); }
  busyToken++; cancelWorker('ai'); cancelWorker('ana'); rvCancel(); rv = null; rvOpen = false; thinking = 0; animating = false;
  settings.mode = 'pvp'; rgame = null; startSpec = null; manualEnd = null;
  moves = list; evals = []; hintList = null;
  cur = n === undefined || isNaN(n) ? moves.length : Math.max(0, Math.min(moves.length, n));
  reviewing = cur !== moves.length; gameOverShown = gameOver(moves.length);
  update(false); save(); afterPosition();
}
function loadText(v) {
  const r = parseGameText(v);
  if (!r) { toast(t('paste.invalid'), 2200); return false; }
  if (r.bad) { toast(t('paste.bad', { n: r.bad }), 2500); return false; }
  openLoaded(r.list, r.n); toast(t('paste.loaded', { n: r.list.length }), 1800);
  return true;
}
function loadFromHash() {
  const h = location.hash.slice(1); if (!h) return false;
  if (!new URLSearchParams(h).has('k')) return false;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  return loadText('#' + h);
}
window.addEventListener('hashchange', () => { if (/[#&]k=/.test(location.hash)) loadFromHash(); });
function shareUrl() { return location.origin + location.pathname + '#k=' + encMoves(moves) + (cur < moves.length ? '&n=' + cur : ''); }
// 共有: Chinese Chess PGN (xqbase spec: Game / Red / Black / Format = WXF · ICCS · Chinese), FEN, URL and a printed diagram
function xqPgn(fmt) {
  const st = statusAt(moves.length), res = st.over ? (st.winner === P1 ? '1-0' : st.winner === P2 ? '0-1' : '1/2-1/2') : '*';
  const pos = E.Pos.from(startSpec), tk = [], FW = d => String.fromCharCode(d.charCodeAt(0) + 0xFEE0);
  moves.forEach((m, i) => {
    if (i % 2 === 0) tk.push((i / 2 + 1) + '.');
    let n;
    if (fmt === 'ICCS') { const x = E.name(pos, m, 'iccs').toUpperCase(); n = x.slice(0, 2) + '-' + x.slice(2); }
    else if (fmt === 'WXF') n = E.name(pos, m, 'wxf').replace('=', '.');
    else { n = E.name(pos, m, 'zh'); if (colorOf(pos.b[mFrom(m)])) n = n.replace(/[1-9]/g, FW); }
    tk.push(n); pos.play(m);
  });
  tk.push(res);
  const d = new Date(), date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`, q = v => String(v || '?').replace(/["\\]/g, '');
  return `[Game "Janggi"]\n[Event "World Board Game Atlas"]\n[Site "core-calmdust.github.io/aicoding/board/janggi"]\n[Date "${date}"]\n[Round "-"]\n[Red "${q(playerName(P1))}"]\n[Black "${q(playerName(P2))}"]\n[Result "${res}"]\n${startSpec ? `[FEN "${xqFen(E.Pos.from(startSpec), 0)}"]\n` : ''}[Format "${fmt}"]\n\n${RecordExport.lines(tk)}\n`;
}
function xqFen(pos, ply) { return pos.fen() + ' - - 0 ' + (1 + (ply >> 1)); }
async function xqDiagram(mode) {
  const RX = RecordExport, S = 54, pos = posAt(cur).pos, BW = S * 8, BH = S * 9, ink = '#1b1712', red = '#b4231a';
  await RX.fonts();
  const serif = "'Shippori Mincho B1','Noto Serif SC','Songti SC',serif";
  let cap = RX.tx('start');
  if (cur) { const q = posAt(cur - 1).pos; cap = `${((cur - 1) >> 1) + 1}.${(cur - 1) & 1 ? '..' : ''} ${E.name(q, moves[cur - 1], notaStyle())}`; }
  const st = statusAt(cur);
  cap += '　' + (st.over ? (st.winner === P1 ? '1-0' : st.winner === P2 ? '0-1' : '½-½') : RX.tx('toMove', { s: pname(pos.turn) }));
  const tokens = []; if (mode === 'moves') { const q = E.Pos.from(startSpec); moves.slice(0, cur).forEach((m, i) => { tokens.push((i % 2 === 0 ? (i / 2 + 1) + '. ' : '') + E.name(q, m, notaStyle())); q.play(m); }); }
  const lt = cur ? mTo(moves[cur - 1]) : -1, lf = cur ? mFrom(moves[cur - 1]) : -1;
  const pl = [P1, P2].map(p => ({ name: pname(p) + (RX.name(p - 1, playerName(p)) ? ' ' + RX.name(p - 1, playerName(p)) : ''), swatch: (g, x, y, r) => RX.disc(g, x, y, r, '#fbf6ea', p === P1 ? red : ink, 1.8) }));
  return RX.sheet({ bw: BW + 2.3 * S, bh: BH + 2.3 * S, title: t('meta.title').split(/[|｜—–]/)[0].trim(), caption: cap, players: pl, moves: tokens, path: 'janggi', font: "'Zen Kaku Gothic New'," + serif, titleFont: serif, draw: (g, x0, y0) => {
    const ox = x0 + 1.15 * S, oy = y0 + 1.15 * S, X = c => ox + c * S, Y = r => oy + r * S, F = S * 0.6;
    g.strokeStyle = ink; g.lineWidth = 2.6; g.strokeRect(ox - F, oy - F, BW + 2 * F, BH + 2 * F);
    g.lineWidth = 1.2; g.strokeRect(ox, oy, BW, BH);
    for (let r = 1; r < 9; r++) { g.beginPath(); g.moveTo(X(0), Y(r)); g.lineTo(X(8), Y(r)); g.stroke(); }
    for (let c = 1; c < 8; c++) { g.beginPath(); g.moveTo(X(c), Y(0)); g.lineTo(X(c), Y(4)); g.moveTo(X(c), Y(5)); g.lineTo(X(c), Y(9)); g.stroke(); }
    for (const r0 of [0, 7]) { g.beginPath(); g.moveTo(X(3), Y(r0)); g.lineTo(X(5), Y(r0 + 2)); g.moveTo(X(5), Y(r0)); g.lineTo(X(3), Y(r0 + 2)); g.stroke(); }
    // position marks (cannons / soldiers)
    const mark = (c, r) => { const d = 5, l = 10; for (const sx of [-1, 1]) { if ((sx < 0 && c === 0) || (sx > 0 && c === 8)) continue; for (const sy of [-1, 1]) { const x = X(c) + sx * d, y = Y(r) + sy * d; g.beginPath(); g.moveTo(x + sx * l, y); g.lineTo(x, y); g.lineTo(x, y + sy * l); g.stroke(); } } };
    for (const [c, r] of [[1, 2], [7, 2], [1, 7], [7, 7], [0, 3], [2, 3], [4, 3], [6, 3], [8, 3], [0, 6], [2, 6], [4, 6], [6, 6], [8, 6]]) mark(c, r);
    g.fillStyle = ink; g.font = `700 ${S * 0.44}px ${serif}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    [['楚', 1.5], ['河', 2.5], ['漢', 5.5], ['界', 6.5]].forEach(([ch, c]) => g.fillText(ch, X(c), Y(4.5)));
    g.font = `500 15px ${serif}`;
    for (let c = 0; c < 9; c++) { g.fillText(String(c + 1), X(c), oy - S * 0.92); g.fillText('九八七六五四三二一'[c], X(c), oy + BH + S * 0.92); }
    for (let s = 0; s < 90; s++) {
      const r = Math.floor(s / 9), c = s % 9, x = X(c), y = Y(r);
      if (s === lf) { g.save(); g.strokeStyle = 'rgba(190,140,40,.9)'; g.lineWidth = 1.6; g.setLineDash([4, 3]); g.beginPath(); g.arc(x, y, S * 0.42, 0, 7); g.stroke(); g.restore(); }
      const pc = pos.b[s]; if (!pc) continue;
      const col = colorOf(pc), cc = col ? ink : red;
      if (s === lt) RX.disc(g, x, y, S * 0.49, 'rgba(214,170,70,.45)');
      RX.disc(g, x, y, S * 0.44, '#fffaf0', cc, 2);
      g.beginPath(); g.arc(x, y, S * 0.36, 0, 7); g.lineWidth = 1; g.strokeStyle = cc; g.stroke();
      g.fillStyle = cc; g.font = `800 ${S * 0.46}px ${serif}`; g.fillText(GLYPH[col ? 'b' : 'r'][typeOf(pc)], x, y + 1.5);
    }
  } });
}
RecordExport.attach({ btn: '#btnShare', key: 'janggi', title: t('meta.title'), lang: () => LANG, toast: m => toast(m, 1500),
  empty: () => !moves.length || !!lesson || !!puzzle, emptyMsg: () => t('nokifu'),
  formats: () => [{ id: 'wxf', label: 'PGN (WXF)', ext: 'pgn', text: () => xqPgn('WXF') }, { id: 'iccs', label: 'PGN (ICCS)', ext: 'pgn', text: () => xqPgn('ICCS') }, { id: 'zh', label: 'PGN (中文)', ext: 'pgn', text: () => xqPgn('Chinese') }, { id: 'fen', label: 'FEN', ext: 'fen', meta: false, text: () => xqFen(posAt(cur).pos, cur) + '\n' }],
  sides: () => [{ label: pname(P1), name: playerName(P1), tag: 'Red' }, { label: pname(P2), name: playerName(P2), tag: 'Black' }],
  url: () => startSpec ? null : shareUrl(), image: { modes: ['board', 'moves'], draw: xqDiagram } });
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
if (window.RulesOffer) RulesOffer.init({ game: 'janggi', lang: () => LANG, open: () => openRules(null, 0), watch: '#rulesOverlay' });
const hadSave = load();
try { const sp = localStorage.getItem('atlas-sfx'); if (sp === '0' || sp === '1') settings.sound = sp === '1'; } catch (e) {} // サイト共通のサウンド設定（トップページと連動）
designApply();
if (settings.lang && SUPPORTED.includes(settings.lang)) LANG = settings.lang;
try { const g = localStorage.getItem('aicoding-lang'); if (SUPPORTED.includes(g)) LANG = g; } catch (e) {}
{ const q = new URLSearchParams(location.search).get('lang'); if (SUPPORTED.includes(q)) { LANG = q; try { localStorage.setItem('aicoding-lang', q); } catch (e) {} } }
applyI18n();
if (window.FlipBtn) FlipBtn.init({ game: 'janggi', lang: () => LANG, onChange: () => { renderBoard(); renderInfo(); } });
flip = flipFor(); drawLines();
// PC header bar: title left, menu (new > undo > hint > rules > lessons > puzzles) + icons right, game info in between
if (window.GameRecord) GameRecord.init({ game: 'janggi', lang: () => LANG, menu: '.controls', sides: () => [pname(P1), pname(P2)] });   // 勝敗記録 (shared/record.js): before the header bar takes the menu
if (window.XqCoach) XqCoach.init();   // coach (coach.js): the switch goes into the icon set before the header bar takes it
HB = window.HeaderBar ? HeaderBar.init({ order: ['#btnNew', '#btnUndo', '#btnResign', '#btnHint', '#btnRules', '#btnLesson', '#btnPuzzle'], lang: () => LANG }) : null;
// 途中セーブ (shared/gamesave.js page(), 2026-12-10): the menu's セーブ, the question on leaving in the middle of a game, the portal's 続きから
if (window.GameSave) GameSave.page({ id: 'janggi', keys: [STORE], flush: save, lang: () => LANG,
  can: () => !lesson && !puzzle && !rgame && !inStudy() && (settings.mode === 'ai' || settings.mode === 'pvp'),
  live: () => canResign(), ply: () => moves.length, info: () => ({ mode: settings.mode, level: settings.level }),
  drop: () => { moves = []; cur = 0; save(); } });
if (HB) HB.onChange(() => { renderInfo(); renderFx(); });
if (window.CountTick) CountTick.setMuted(() => !settings.sound);
$('#langSel').onchange = e => {
  LANG = e.target.value; settings.lang = LANG; save(); applyI18n();
  try { localStorage.setItem('aicoding-lang', LANG); } catch (_) {}
  drawLines(); renderInfo(); renderFx();
  if ($('#newOverlay').classList.contains('show')) { segSync(); designPickers(); }
  if ($('#rulesOverlay').classList.contains('show')) renderRules();
  if (HB) HB.relabel();
  if (window.XqCoach) XqCoach.relabel();
  if (window.GameRecord) GameRecord.relabel();
  if (lesson) { if (lesson.study) showStudy(false); else renderLessonCard(); }
  if (puzzle) renderPuzzleCard();
  if ($('#lessonOverlay').classList.contains('show')) { if (!$('#lessonListView').classList.contains('hidden')) (document.querySelector('.ls-tabs button.sel[data-v=open]') ? openOpenings() : openLessons()); else if (!$('#lessonIntroView').classList.contains('hidden')) (openChoiceIdx >= 0 ? openOpeningChoice(openChoiceIdx) : openIntro(introIdx)); }
  if ($('#puzzleOverlay').classList.contains('show')) { if (!$('#pzListView').classList.contains('hidden')) openPuzzles(); else openPzGrid(pzLevel); }
};
if (loadFromHash()) { /* shared game opened */ }
else if (!hadSave) { update(false); afterPosition(); }   // no saved game: the starting position waits (the new-game dialog opens from the menu)
else { update(false); afterPosition(); }
// expose for tests
window.__xq = { get moves() { return moves; }, get cur() { return cur; }, settings, get rv() { return rv; }, rvJudge, dailyPick, parseGameText, encMoves, decMoves, onSquare, statusAt, posAt, newGame, get lesson() { return lesson; }, get puzzle() { return puzzle; }, get sel() { return sel; }, startLesson, startPuzzle, lessonsReady, puzzlesReady, openReady, get LESSONS() { return LESSONS; }, get PUZZLES() { return PUZZLES; }, get OPEN() { return OPEN; }, playMove, viewAt, E, startStudy, startPractice, runReview, recordText, get thinking() { return thinking; } };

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
  studyEnd();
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
  if (inStudy()) studyEnd();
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
  if (inStudy()) { e.preventDefault(); return; }
  e.preventDefault(); if (tg && tg.blur && tg !== document.body) tg.blur();
  navGo(k);
});
window.addEventListener('resize', () => renderFx());
