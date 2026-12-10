/* キノコスイーパー — the page: home (continue, today's three boards, the 20 chapters), a chapter's stage map, time attack, the
   lessons (手筋), the play screen, the clear card, settings, rankings. Saves in localStorage 'aicoding-mines' (+ '-daily').
   The board itself is board.js, the engine (generator, solver, hints) engine.js, the rules tour and the lessons rules.js.
   The shell (home, tabs, rewards, gacha, rankings, history) follows ひとふでライン (hitofude/app.js), the same family of puzzles. */
(function () {
'use strict';
const HE = window.MinesEngine, HB = window.MineBoard, SND = window.MineSound, I = window.MINES_I18N;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const LNAME = { ja: '日本語', en: 'English', zh: '简体中文', 'zh-TW': '繁體中文', ko: '한국어', es: 'Español', fr: 'Français', pt: 'Português', de: 'Deutsch', ru: 'Русский', tr: 'Türkçe', id: 'Indonesian', hi: 'हिन्दी', ar: 'العربية' };
function detect() {
  let l = null; try { l = localStorage.getItem('aicoding-lang'); } catch (e) {}
  if (!l) { const n = (navigator.language || 'ja').toLowerCase(); l = /^zh-(tw|hk|mo|hant)/.test(n) ? 'zh-TW' : n.slice(0, 2); }
  return LANGS.includes(l) ? l : 'en';
}
let LANG = detect();
const t = (k, v) => { let s = (I[LANG] && I[LANG][k] != null ? I[LANG][k] : I.en[k] != null ? I.en[k] : I.ja[k]); if (s == null) return k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };

// ---------------------------------------------------------------- save
// st: 'C-S' → { s: ★, t: best ms } · ta: { s|m|l: { b: best ms, n: plays, w: wins } } · les: { id: 1 } · cur: a board left half-way
const KEY = 'aicoding-mines';
const DEF = { v: 1, set: 'hive', lastH: null, st: {}, ta: {}, les: {}, claim: {}, last: null, hints: 5, theme: 'leaf', snd: true, vib: true, auto: true, name: '', seenTech: {}, vseen: {}, lastV: null, cur: null, tot: 0, lp: 340 };
let DB = (() => { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return Object.assign({}, DEF); } })();
if (!DB.ta) DB.ta = {}; if (!DB.les) DB.les = {}; if (!DB.seenTech) DB.seenTech = {}; if (!DB.vseen) DB.vseen = {};
// (2026-12-08) the prank course (変わり種 chapters 7〜9) was taken out: its records go
if (!DB.vmig) { Object.keys(DB.st).forEach(k => { if (/^v[789]-/.test(k)) delete DB.st[k]; }); DB.lastV = null; if (DB.vseen) delete DB.vseen.prank; if (DB.cur && /^v1:[678]-/.test(DB.cur.k || '')) DB.cur = null; DB.vmig = 1; }
// (2026-12-08 3回目) once: ほし（章13〜15）は外した — its records go, so nothing counts toward a course that is no longer there
if (!DB.vmig2) { Object.keys(DB.st).forEach(k => { if (/^v1[345]-/.test(k)) delete DB.st[k]; }); if (DB.vseen) delete DB.vseen.star; DB.lastV = null; if (DB.cur && /^v1:1[234]-/.test(DB.cur.k || '')) DB.cur = null; DB.vmig2 = 1; }
// (2026-12-10) once: the courses got more chapters between the old ones, so the remembered position in the list no longer points at the same chapter
if (!DB.vmig3) { DB.lastV = null; DB.vmig3 = 1; }   // once: chapters 7〜9 are new courses now
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} };
const DKEY = 'aicoding-mines-daily';
let DD = (() => { try { return JSON.parse(localStorage.getItem(DKEY) || '{}') || {}; } catch (e) { return {}; } })();   // { days: { date: { e: {t, h}, … } }, streak, best, last }
DD.days = DD.days || {};
const saveD = () => { try { localStorage.setItem(DKEY, JSON.stringify(DD)); } catch (e) {} };
const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const fmt = ms => { if (ms == null) return '—'; const s = Math.floor(ms / 1000), m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0') + (ms < 600000 ? '.' + Math.floor(ms % 1000 / 100) : ''); };

// ---------------------------------------------------------------- data
let STAGES = null;   // { levels: [{ g, w, h, n, s: [board…] }] } — a "level" here is a chapter (章)
let M = null;   // rewards, gacha and the character book (meta.js)
const dailyCache = {};
/* today's boards (独立レビュー 2026-12-04: the hard one took over 0.6 s on the page): built in a worker, never on the page's thread, and
   kept for the day (localStorage aicoding-mines-dboards), so the next visit has them at once. dailyGet(d, k, cb): cb(P) when ready (at once if known).
   Only without workers (or if the worker fails) is the board built on the page, as before. */
const BKEY = 'aicoding-mines-dboards';   // today's boards (not the daily records, which are DKEY)
let dWorker = null, dWait = {};
function dailyStore(d, k, J) { try { const o = JSON.parse(localStorage.getItem(BKEY) || '{}'); const t0 = today(); Object.keys(o).forEach(x => { if (x < t0) delete o[x]; }); (o[d] = o[d] || {})[k] = J; localStorage.setItem(BKEY, JSON.stringify(o)); } catch (e) {} }
// (2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合はデイリーのふつう〜難しいに取り入れて欲しい」) 変わり種の日: on the days
// shared/dailyvar.js names (engine.js DVAR_PLAN), ふつう / むずかしい come from daily-var.json (tools/gen-daily-var.js), the same board on every
// device; the other days (and かんたん) are made as before
const DVAR_V = 1;
let DVAR = null, dvLoading = null;
const dvPick = (d, k) => window.DailyVar && window.MinesVariant && HE.DVAR_PLAN ? DailyVar.pick('mines', d, k, HE.DVAR_PLAN) : null;
function dvLoad() { if (DVAR) return Promise.resolve(DVAR); return dvLoading || (dvLoading = fetch('daily-var.json?v=' + DVAR_V).then(r => r.json()).then(j => (DVAR = j)).catch(e => { dvLoading = null; logErr('daily-var', e); return null; })); }
function dvBoard(d, k, x) { const L = DVAR && DVAR[k] && DVAR[k][x.r]; if (!L || !L.length) return null; const J = L[x.j % L.length], P = MinesVariant.parse(J); P.id = 'd:' + d + ':' + k; P.n = P.n || J.m.length / 2; return P; }
function dailyKnown(d, k) {
  const key = d + ':' + k; if (dailyCache[key]) return dailyCache[key];
  const x = dvPick(d, k); if (x) { const P = DVAR && dvBoard(d, k, x); return P ? (dailyCache[key] = P) : null; }
  try { const o = JSON.parse(localStorage.getItem(BKEY) || '{}'), J = o[d] && o[d][k]; if (J && J.v === HE.GEN_V && (J.s2 || 1) === (HE.DSUB || 1)) { const P = HE.parse(J); P.n = P.n || J.m.length / 2; return (dailyCache[key] = P); } } catch (e) {}
  return null;
}
function dailyNow(d, k) { const P = dailyCache[d + ':' + k] || (dvPick(d, k) ? null : dailyKnown(d, k)); if (P) return P; const Q = HE.daily(d, k); if (Q) { dailyCache[d + ':' + k] = Q; dailyStore(d, k, Object.assign(HE.pack(Q), { v: HE.GEN_V, s2: HE.DSUB })); } return Q; }
function dailyGet(d, k, cb) {
  const P = dailyKnown(d, k); if (P) { cb(P); return; }
  // a rule day: the pool file (only if it cannot be read, the ordinary board of the day, so the day can still be played)
  if (dvPick(d, k) && !DVAR) { dvLoad().then(() => { const Q = dailyKnown(d, k); if (Q) cb(Q); else dailyGen(d, k, cb); }); return; }
  dailyGen(d, k, cb);
}
function dailyGen(d, k, cb) {
  const key = d + ':' + k; if (dWait[key]) { dWait[key].push(cb); return; } dWait[key] = [cb];
  const done = Q => { const l = dWait[key] || []; delete dWait[key]; l.forEach(f => f(Q)); };
  try {
    if (!dWorker) { const se = document.querySelector('script[src^="engine.js"]'), src = se ? se.src : new URL('engine.js', location.href).href;
      dWorker = new Worker(URL.createObjectURL(new Blob([`importScripts(${JSON.stringify(src)});onmessage=e=>{const[d,k]=e.data,E=self.MinesEngine,P=E.daily(d,k);postMessage([d,k,P?Object.assign(E.pack(P),{v:E.GEN_V,s2:E.DSUB}):null]);};`], { type: 'text/javascript' })));
      dWorker.onmessage = e => { const [d2, k2, J] = e.data; if (!J) { done2(d2, k2, dailyNow(d2, k2)); return; } dailyStore(d2, k2, J); done2(d2, k2, dailyKnown(d2, k2) || (() => { const P = HE.parse(J); P.n = P.n || J.m.length / 2; return (dailyCache[d2 + ':' + k2] = P); })()); };
      dWorker.onerror = () => { const ks = Object.keys(dWait); dWorker = null; ks.forEach(x => { const [a, b] = x.split(':'); done2(a, b, dailyNow(a, b)); }); }; }
    dWorker.postMessage([d, k]);
  } catch (e) { done(dailyNow(d, k)); }
}
function done2(d, k, P) { const key = d + ':' + k, l = dWait[key] || []; delete dWait[key]; l.forEach(f => f(P)); }
// the techniques (the solver's 1–4), with their marks
const TECH_IC = {
  1: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 12h6"/></svg>',
  2: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="8" height="10" rx="2"/><rect x="13" y="7" width="8" height="10" rx="2"/><path d="M11 12h2"/></svg>',
  3: '<svg viewBox="0 0 24 24"><circle cx="5.5" cy="12" r="2.5"/><circle cx="12" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><circle cx="18.5" cy="12" r="2.5"/><path d="M7.5 10.5 10 7.5M7.5 13.5l2.5 3M14 7.5l2.5 3M14 16.5l2.5-3"/></svg>',
  4: '<svg viewBox="0 0 24 24"><path d="M5 19c0-6 3-10 7-10s7 4 7 10z"/><path d="M12 9V5M9.5 5h5"/><path d="M9 15h6"/></svg>',
};
// (2026-12-05 ハチの巣版) the mark of a hidden bee: a round striped bee (the old mushroom mark's place and size)
const MUSH_IC = '<svg viewBox="0 0 24 24" class="mic"><ellipse class="w" cx="9.5" cy="6.5" rx="3.6" ry="2.6" transform="rotate(-20 9.5 6.5)"/><ellipse class="w" cx="14.5" cy="6.3" rx="3.4" ry="2.5" transform="rotate(18 14.5 6.3)"/><ellipse class="c" cx="12" cy="13.5" rx="7.5" ry="6"/><path class="t" d="M10 7.8q-1.2 5.7 0 11.4M14 7.8q1.2 5.7 0 11.4"/><circle class="s" cx="7.6" cy="12.5" r="1"/></svg>';
// (2026-12-05 ハチの巣版) two sets of 600: the hive (main) and the classic square boards (the old stages; their records keep their keys
// '1-1'…; the hive's are 'h1-1'…). STAGES is the set on show (DB.set), SETS holds both.
// (2026-12-08 変わり種) a third set: boards with one extra rule each (variants.json, variant.js), their records 'v1-1'…
let SETS = { hive: null, classic: null, var: null };
const setPre = () => DB.set === 'classic' ? '' : DB.set === 'var' ? 'v' : 'h';
// (2026-12-05) ネクタ's face (the guide; her name is the i18n key 'necta'): on hints, the result card and the lessons' tasks
// (2026-12-05 ユーザーが選んだ「B もちふわ」) drawn by bee.js: にっこり on hints and lessons, the result card's face follows the stars
// (応援 for ★★★ and a finished chapter, にっこり otherwise), がっかり on the card after a bee
// (2026-12-05 独立レビュー「顔だけでなく体も見える大きさに」) the whole bee — wings, the white fluffy collar, the scarf — at 44〜64 px
const nectaFace = e => window.NectaBee ? NectaBee.svg(e, { fx: false }, 'nface nfull') : '';
const NECTA_FACE = nectaFace('happy');
// (変わり種) a chapter keeps its own number in the records (kn: the order the rules were added), whatever order the list shows
const kOf = l => (STAGES.levels[l] && STAGES.levels[l].kn) || l + 1;
const stKey = (l, s) => setPre() + kOf(l) + '-' + (s + 1);
const keysOf = set => Object.keys(DB.st).filter(k => set === 'classic' ? /^\d/.test(k) : k[0] === (set === 'var' ? 'v' : 'h'));
const clearedSet = () => keysOf(DB.set).length;
// the ★ of both sets together (the ranking and the achievements count every board ever cleared)
const totalStarsAll = () => Object.values(DB.st).reduce((a, r) => a + ((r && r.s) || 0), 0);
function useSet(k) { if (!SETS[k]) return; DB.set = k; STAGES = SETS[k]; G0 = []; let a = 0; G0 = STAGES.levels.map(L => { const x = a; a += L.s.length; return x; }); }
const rec = (l, s) => DB.st[stKey(l, s)];
const clearedIn = l => STAGES.levels[l].s.filter((_, s) => rec(l, s)).length;
const starsIn = l => STAGES.levels[l].s.reduce((a, _, s) => a + ((rec(l, s) || {}).s || 0), 0);
const totalStars = () => STAGES.levels.reduce((a, _, l) => a + starsIn(l), 0);
// a chapter opens when 20 of the 30 before are cleared
const OPEN_AT = 20;
// (2026-12-07 ユーザー「ステージのロックが厳しい。最初からある程度は遊ばせる」: the first chapter of every course is open from the start)
const grpHead = l => { const g = grpOf(STAGES.levels[l]); return STAGES.levels.findIndex(L => grpOf(L) === g) === l; };
// (変わり種: chapters of 10) the chapter before needs 7 of its 10
// (変わり種, 2026-12-10: twenty boards a chapter now) the next chapter still opens at 7 cleared, as when a chapter had ten (nothing opened before locks again)
const openAt = l => Math.min(STAGES.levels[l] && STAGES.levels[l].r ? 7 : OPEN_AT, Math.ceil(STAGES.levels[Math.max(0, l - 1)].s.length * .7));
const levelOpen = l => l === 0 || grpHead(l) || clearedIn(l - 1) >= openAt(l) || clearedIn(l) > 0;
let G0 = [];
const gIdx = (l, s) => (G0[l] || 0) + s;
const nStages = () => STAGES.levels.reduce((a, L) => a + L.s.length, 0);
// ★3 target time of a stage (tenths of a second in stages.json; ms here)
const parOf = J => J && J.tm ? J.tm * 100 : 0;
function stageOpen(l, s) { if (!levelOpen(l)) return false; let first = STAGES.levels[l].s.findIndex((_, i) => !rec(l, i)); if (first < 0) return true; return s <= first + 2 || !!rec(l, s); }
function nextStage(l, s) { if (s + 1 < STAGES.levels[l].s.length) return [l, s + 1]; if (l + 1 < STAGES.levels.length) return [l + 1, 0]; return null; }
const LVW = () => t('lvw');   // CHAPTER / 章
const pz = J => J.v && window.MinesVariant ? MinesVariant.parse(J) : HE.parse(J);
// the skin's board palette (skins.js) for the thumbnails
const pal = () => (M && M.boardPal ? M.boardPal() : null);

// the hive's boards (hive.json): 3 = 2026-12-06, the later chapters need more than the basic reading (独立レビュー1); 4 = 2026-12-06, chapters 5・8・11・19・20 rebuilt with three shapes and every chapter reordered (独立レビュー2)
const HIVE_V = 4;
// the classic boards (stages.json): 4 = 2026-12-06, chapters 15〜20 keep to 15 rows (独立レビュー8)
const CLASSIC_V = 4;
// the variant boards (variants.json): 1 = 2026-12-08, the first three rules (ひまわり・ビーム・いたずら)
const VAR_V = 1;
const VARJ_V = 7;   // 7: twenty boards a chapter (ten more after the ten), the chapters' own names
// ミックス by the number of rules (2 → 5), its records under v201〜206; 5: ミックス added, ならびの最難関の章 rebuilt (only boards where the mark is the key); 4: three more chapters a course (z 4〜6; the first 30 boards unchanged)   // the file's version (2: わっか・つらぬき・ほし added; the boards already there are the same, so VAR_V stays)
// ---------------------------------------------------------------- errors (2026-12-06 ユーザー「ステージ一覧を開いた後、戻る・下タブが一切反応しない
// （効果音だけ出る）」): a tap that throws half-way leaves the screen as it was. Every error is kept (the last 12, with where and when) and
// shown at the foot of 設定 (「エラーの記録」) for the next report; the tabs, ‹ and the back are guarded so a throw still brings ホーム.
const ERRK = 'aicoding-mines-errlog';
function logErr(where, e) {
  try { const L = JSON.parse(localStorage.getItem(ERRK) || '[]'), m = String((e && e.message) || e || '?').slice(0, 300), s = String((e && e.stack) || '').split('\n').slice(0, 4).join(' | ').slice(0, 600);
    L.push({ t: new Date().toISOString(), w: where, m, s, v: (document.querySelector('script[src^="app.js"]') || {}).src ? document.querySelector('script[src^="app.js"]').src.split('?v=')[1] : '', ua: navigator.userAgent.slice(0, 160) });
    localStorage.setItem(ERRK, JSON.stringify(L.slice(-12))); } catch (er) {}
}
addEventListener('error', e => logErr('window', e.error || e.message));
addEventListener('unhandledrejection', e => logErr('promise', e.reason));
// the last word after a throw: ホーム with its tabs, nothing over it, the history bookkeeping cleared
function rescueHome() {
  try { const pv = document.getElementById('pauseOv'); if (pv) pv.hidden = true; } catch (e) {}
  try { if (typeof closeOverlays === 'function') closeOverlays(); } catch (e) {}
  try { navIgnore = 0; navFix = null; navPop = false; appDepth = 0; navStack.length = 1; } catch (e) {}
  try { G = null; stopTimer(); } catch (e) {}
  try { document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== 'home'; }); document.body.dataset.screen = 'home'; moveTabs(); } catch (e) {}
  try { const k = curTab || 'daily'; document.querySelectorAll('.tabp').forEach(p => { p.hidden = p.dataset.p !== k; }); document.querySelectorAll('#tabs button').forEach(b => { const on = b.dataset.t === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); } catch (e) {}
}
// (2026-12-06 独立レビュー2) the last 30 taps, for a report of "a tap did nothing": what was under the finger, whether its click came,
// the scroll (where, and how long after the last move), the history (length, state), the screen and tab, the visual viewport.
// Kept in localStorage; 設定 shows it beside 「エラーの記録」 with a copy button.
const TAPK = 'aicoding-mines-taplog';
const tapLog = (() => { try { return JSON.parse(localStorage.getItem(TAPK) || '[]'); } catch (e) { return []; } })();
let lastScrollT = 0, tapSaveT = 0, lastInputT = 0;
addEventListener('keydown', () => { lastInputT = Date.now(); }, { capture: true, passive: true });
addEventListener('scroll', () => { lastScrollT = Date.now(); }, { passive: true, capture: true });
const tapDesc = e => { if (!e || !e.tagName) return '?'; const b = e.closest('button, a, [data-t], canvas') || e; return (b.tagName.toLowerCase() + (b.id ? '#' + b.id : '') + (b.dataset && b.dataset.t ? '[t=' + b.dataset.t + ']' : '') + (typeof b.className === 'string' && b.className ? '.' + b.className.trim().split(/\s+/).slice(0, 2).join('.') : '')).slice(0, 60); };
const tapSave = () => { clearTimeout(tapSaveT); tapSaveT = setTimeout(() => { try { localStorage.setItem(TAPK, JSON.stringify(tapLog.slice(-30))); } catch (e) {} }, 300); };
document.addEventListener('pointerdown', e => {
  lastInputT = Date.now();
  try { const vv = window.visualViewport, st = history.state;
    tapLog.push({ t: new Date().toISOString().slice(11, 23), on: tapDesc(e.target), x: Math.round(e.clientX), y: Math.round(e.clientY), pt: e.pointerType, up: 0, click: 0,
      sy: Math.round(scrollY), sinceScroll: lastScrollT ? Date.now() - lastScrollT : -1, hl: history.length, hs: st ? JSON.stringify(st).slice(0, 80) : 'null',
      scr: document.body.dataset.screen, tab: typeof curTab === 'string' ? curTab : '', vv: vv ? [Math.round(vv.width), Math.round(vv.height), Math.round(vv.offsetTop), +vv.scale.toFixed(2)].join(',') : '' });
    if (tapLog.length > 30) tapLog.splice(0, tapLog.length - 30); tapSave(); } catch (er) {} }, { capture: true, passive: true });
document.addEventListener('pointerup', () => { const l = tapLog[tapLog.length - 1]; if (l) { l.up = 1; tapSave(); } }, { capture: true, passive: true });
document.addEventListener('click', () => { const l = tapLog[tapLog.length - 1]; if (l) { l.click = 1; l.after = { scr: document.body.dataset.screen, tab: typeof curTab === 'string' ? curTab : '' }; tapSave(); } }, { capture: true, passive: true });
const guard = (fn, where) => function () { try { return fn.apply(this, arguments); } catch (e) { logErr(where, e); rescueHome(); } };
// ---------------------------------------------------------------- screens
// ---- history (2026-12-02 ユーザー「スワイプで前の画面に戻りたい」): home → a level's stages → a stage. Going deeper pushes an entry,
// so the browser's back (iOS edge swipe, Android back button) comes back inside the game, never off the site; going back inside
// the game (the ← buttons, the edge swipe below) is history.back(), and popstate shows the screen the entry names.
const DEPTH = { home: 0, level: 1, play: 2 };
let navPop = false, navIgnore = 0, navIgnoreT = 0, appDepth = 0, navFix = null;
// the depths of this game's own entries, oldest first (home → a level → a stage is [0, 1, 2]; the hero's ▶ straight to a stage, [0, 2])
const navStack = [0];
const navState = id => id === 'level' ? { scr: 'level', l: curLevel, set: DB.set } : id === 'play' ? (G && G.mode === 'daily' ? { scr: 'play', d: G.tier } : G && G.mode === 'ta' ? { scr: 'play', ta: G.tier } : { scr: 'play', l: G ? G.l : 0, s: G ? G.s : 0, set: DB.set }) : { scr: 'home' };
function navNote(id) {
  if (navPop) return;
  const d = DEPTH[id] || 0, st = navState(id);
  // going up by a button (the clear card's 「ステージ一覧」, home): the deeper entries are taken off, not overwritten — overwriting left
  // the stage's entry under the list, so the list's ← came back to the same list once (2026-12-02 ユーザー「はじめの一歩から戻るボタンを
  // 押しても再度はじめの〜に戻ってしまう」). history.go() lands later: that popstate only puts this screen's state on the entry (or a new one over it: ▶ went home → stage, the list comes in between)
  let n = 0; if (d < appDepth && !mHist) while (n < navStack.length - 1 && navStack[navStack.length - 1 - n] > d) n++;
  try {
    if (d > appDepth) { history.pushState(st, ''); navStack.push(d); }
    else if (n) { navStack.length -= n; const add = navStack[navStack.length - 1] < d; if (add) navStack.push(d); navIgnore++; navIgnoreT = Date.now(); navFix = { st, add }; history.go(-n); }
    else history.replaceState(st, '');
  } catch (e) {}
  appDepth = d;
}
function appBack() { if (appDepth > 0 && history.state && history.state.scr && history.state.scr !== 'home') histBack(() => { renderHome(); show('home'); }); else { renderHome(); show('home'); } }
// (2026-12-04 ユーザー「戻るボタンが効かない」) the ← buttons go back through the history, and the popstate shows the screen. A back that
// never shows anything new — a history move still on its way swallowed it, or it landed on a leftover entry of the same screen (a dialog's)
// — left the button dead: after 650 ms on the same screen, the screen above is shown directly.
function histBack(up) { const s0 = document.body.dataset.screen; clearTimeout(histBack.t); try { history.back(); } catch (e) { up(); return; } histBack.t = setTimeout(() => { if (document.body.dataset.screen === s0) up(); }, 650); }
addEventListener('popstate', e => { try { onPop(e); } catch (er) { logErr('popstate', er); rescueHome(); } });
function onPop(e) {
  cancelAuto(); const wasHome = document.body.dataset.screen === 'home';
  // a dialog first: the shared ones (gacha, book, skins — shared code with its own history entry and close) are left to their own
  // handler; this game's own dialog is closed and the screen's entry put back — no screen change either way
  // (a move of our own that never came — Safari drops a history.go() that another one overtakes — must not eat the user's next back)
  if (navIgnore > 0 && Date.now() - navIgnoreT > 1500) { navIgnore = 0; navFix = null; }
  if (navIgnore > 0) { navIgnore--; if (navFix) { try { if (navFix.add) history.pushState(navFix.st, ''); else history.replaceState(navFix.st, ''); } catch (er) {} navFix = null; } return; }   // a go(-n) of navNote: the screen is already shown
  if (e.state && e.state.scr == null) return;   // not one of this game's entries
  if ([...document.querySelectorAll('.ssk-ov, [data-hmodal]')].some(x => !x.hidden && x.getClientRects().length)) return;   // (only one on screen: a left-over hidden one held every back)
  if (!$('#mw').hidden) { closeModal(true); return; }
  const st = e.state || { scr: 'home' };
  closeOverlays();
  if (document.body.dataset.screen === 'play') { saveCur(); stopTimer(); }
  navPop = true;
  try {
    if (st.set && st.set !== DB.set && SETS[st.set]) useSet(st.set);
    if (st.scr === 'level' && STAGES && STAGES.levels[st.l]) openLevel(st.l);
    else if (st.scr === 'play' && STAGES) { if (st.d) playDaily(st.d); else if (st.ta) { G = null; renderHome(); show('home'); setTab('ta', true); } else play(st.l | 0, st.s | 0); }
    else { G = null; renderHome(); show('home'); if (wasHome && !st.htab && curTab !== 'daily') setTab('daily'); }
  } finally { navPop = false; }
  appDepth = DEPTH[st.scr] || 0;
  while (navStack.length > 1 && navStack[navStack.length - 1] > appDepth) navStack.pop();
  if (navStack[navStack.length - 1] < appDepth) navStack.push(appDepth);
}
// home tabs (2026-12-02 ユーザー「左右スワイプで一つ前のページに戻る」): away from ホーム, one spare entry, pushed on the tap, so the back
// swipe / back button comes to ホーム first, like まいにち数独; back on ホーム to it again takes the spare entry off
function tabNav() {
  if (document.body.dataset.screen !== 'home' || appDepth !== 0) return;
  const spare = !!(history.state && history.state.htab), away = curTab !== 'daily';
  try { if (away && !spare) history.pushState({ scr: 'home', htab: 1 }, ''); else if (!away && spare) { navIgnore++; navIgnoreT = Date.now(); history.back(); } } catch (e) {}
}
function closeOverlays() {
  if (!$('#mw').hidden) closeModal();
  if (!$('#clearOv').hidden) closeClear();
  const lx = $('#lvx'); if (lx && !lx.hidden) { lx.hidden = true; lx.classList.remove('on', 'out', 'ff'); }
}
/* the bottom tabs (phone) stay out, fixed to the window, on every screen but the stage being played (2026-12-02 ユーザー「下タブはステージ中以外
   固定で出したままにしてください」). On a phone the bar hangs from the body: inside a screen, the screen's enter animation made the screen
   its containing block, so after coming back home the bar sat at the end of the page, not the bottom of the window. On PC the tabs are
   the row under the profile, at home only. */
const narrowTabs = () => matchMedia('(max-width:760px)').matches;
/* a real change of the window's size, not the phone's address bar sliding away while the page scrolls (2026-12-02 ユーザー「ライン、変わり種を
   スクロールすると書き直しが発生」: iPhone Safari sends resize as its bars hide and show, and the home tab and the stage map were rebuilt each time) */
function onRealResize(fn) { let w = innerWidth, h = innerHeight; addEventListener('resize', () => { if (innerWidth === w && Math.abs(innerHeight - h) < 160) return; w = innerWidth; h = innerHeight; fn(); }); }
function moveTabs() { const tb = $('#tabs'); if (!tb) return; if (narrowTabs()) { if (tb.parentNode !== document.body) document.body.append(tb); } else if (tb.parentNode !== $('.hwrap')) $('#prof').after(tb); }
addEventListener('resize', moveTabs);
// (2026-12-02 ユーザー「下タブが固定されない事がある」) iPhone Safari can leave its fixed layer short of the screen's bottom (after the
// keyboard closes, or when its bars change size): the tab bar then floats with the page showing under it. When the visible area
// reaches below the layout viewport, the bar (and the skin's backdrop) move down by the gap (--vvb); after typing, the page is
// nudged by a pixel so Safari measures its viewport again. Not while zoomed in or typing (the keyboard moves the view on purpose).
(function () {
  const vv = window.visualViewport; if (!vv) return; let last = '';
  const typing = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); };
  const fix = () => { const gap = vv.scale > 1.01 || typing() ? 0 : Math.round(vv.offsetTop + vv.height - innerHeight), v = gap > 1 ? -gap + 'px' : '';
    if (v === last) return; last = v; const de = document.documentElement; v ? de.style.setProperty('--vvb', v) : de.style.removeProperty('--vvb'); };
  vv.addEventListener('resize', fix); vv.addEventListener('scroll', fix); addEventListener('scroll', fix, { passive: true }); addEventListener('pageshow', fix);
  addEventListener('focusout', e => { if (!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target && e.target.tagName)) return;
    [80, 450].forEach(ms => setTimeout(() => { if (typing()) return; const y = scrollY; window.scrollTo(scrollX, y + 1); window.scrollTo(scrollX, y); fix(); }, ms)); });
})();
function show(id) { if (window.ShareCard && ShareCard.isOpen) ShareCard.close(); cancelAuto(); if (id !== 'play') { const ov = document.getElementById('clearOv'), lx = document.getElementById('lvx'); if (ov && !ov.hidden) closeClear(); if (lx && !lx.hidden) { lvxT.forEach(clearTimeout); lvxT = []; lx.classList.remove('on', 'out', 'ff'); lx.hidden = true; lx.innerHTML = ''; } } moveTabs(); navNote(id); $$('.screen').forEach(e => { const on = e.id === id; if (on && e.hidden) { e.classList.remove('enter'); void e.offsetWidth; e.classList.add('enter'); } e.hidden = !on; }); document.body.dataset.screen = id; if (id !== 'play') stopTimer(); if (STAGES) renderSG(); window.scrollTo(0, 0); }
// the page's colours follow the skin worn (2026-12-02 ユーザー「ボタンカラーなどはスキンで変わるように（デフォは今のリーフでもいいけど）」):
// the bars, the buttons and the soft fills take the hue of the skin's page colour (light skins: the leaf page; dark skins: the night
// page); no skin, or a skin with almost no colour, keeps the leaf colours. The theme is no longer chosen in the settings.
function hexOklch(h) {
  const n = parseInt(String(h).replace('#', ''), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const l = Math.cbrt(.4122214708 * c[0] + .5363325363 * c[1] + .0514459929 * c[2]), m = Math.cbrt(.2119034982 * c[0] + .6806995451 * c[1] + .1073969566 * c[2]), s = Math.cbrt(.0883024619 * c[0] + .2817188376 * c[1] + .6299787005 * c[2]);
  const a = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, b = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360];
}
const SKIN_VARS = ['--bar', '--bar2', '--acc', '--acc2', '--soft', '--bg', '--card', '--board', '--line', '--mute', '--hfb'];
/* (2026-12-04 ユーザー「デザインはネオン系じゃなくて森をイメージした感じにした方がよい」) the whole app is a wood by day: every skin
   gets a pale parchment in its own hue (the page colour's hue; no skin = the moss green), moss-dark bars, a deep accent of the hue
   that reads on the light page, and an ochre second accent. The same paper on home, the stage map, play and the rules. */
function skinVars(I) {
  let h = 78;   // (no skin yet: honey — 2026-12-05 ハチの巣版)
  if (I && typeof I.hue === 'number') h = I.hue;   // this game's own skins (skins.js) give their hue
  else if (I && I.page) { const [, C0, h0] = hexOklch(I.page); if (C0 >= .01) h = Math.round(h0); }
  const o = (L, C, hh = h) => `oklch(${L} ${C} ${Math.round(hh) % 360})`;
  // (2026-12-05 独立レビュー4「コントラスト」: white on the bar / the accent was 3.6〜4.3) one step darker, so white reads at 4.5 or more
  return { '--bar': o(.5, .11), '--bar2': o(.44, .1), '--acc': o(.5, .12), '--acc2': o(.52, .11, 60), '--soft': o(.92, .035), '--bg': o(.93, .025), '--card': o(.985, .01, 90), '--board': o(.96, .015), '--line': o(.86, .025), '--mute': o(.45, .03), '--hfb': o(.92, .03) };
}
let themeKey = '';
function applyTheme(I) {
  if (I === undefined) I = M && M.skinNow ? M.skinNow() : null;
  const b = document.body, th = 'leaf', v = skinVars(I), key = th + JSON.stringify(v || {});
  if (key === themeKey) return; const flip = themeKey && DB.theme !== th; themeKey = key;
  DB.theme = th; b.dataset.theme = th;
  SKIN_VARS.forEach(k => b.style.setProperty(k, v[k]));
  const mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = getComputedStyle(b).getPropertyValue('--bar').trim() || '#33b35d';
  // light ↔ dark: the still pictures of the home and the level are drawn on the other paper
  if (flip && b.dataset.screen === 'home') renderHome();
}
function applyLang() {
  document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  $$('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); e.setAttribute('aria-label', t(e.dataset.i18nTitle)); });
  document.title = t('title');
}

// ---------------------------------------------------------------- home
let curTab = null;
function nextOpen() {
  const lastS = DB.set === 'classic' ? DB.last : DB.set === 'var' ? DB.lastV : DB.lastH, last = lastS && STAGES.levels[lastS[0]] ? lastS : [0, 0];
  let [cl, cs] = last; if (rec(cl, cs)) { const n = nextStage(cl, cs); if (n && stageOpen(n[0], n[1])) [cl, cs] = n; }
  return [cl, cs];
}
function renderHome() {
  const [cl, cs] = nextOpen(), fresh = !Object.keys(DB.st).length, J = STAGES.levels[cl].s[cs], L = STAGES.levels[cl];
  $('#heroCap').textContent = fresh ? t('h.first') : LVW() + ' ' + (cl + 1) + ' · STAGE ' + (cs + 1);
  $('#heroTitle').textContent = lvName(cl);
  $('#heroSub').innerHTML = `<span>${MUSH_IC}${esc(J.g ? t('h.hsize', { c: J.w * J.h - HE.geom(J.g, J.w, J.h).voids, n: nOf(J) }) : t('h.size', { w: J.w, h: J.h, n: nOf(J) }))}</span>${J.v ? `<i class="ric vr ${J.v}">${RULE_IC[J.v]}</i><em>${esc(t('vr.' + J.v))}</em>` : `<i class="ric t${J.k}" title="${esc(t('tech.' + J.k))}">${TECH_IC[J.k]}</i><em>${esc(t('tech.' + J.k))}</em>`}`;
  $('#heroGo').innerHTML = `${esc(fresh ? t('h.start') : t('h.cont'))} <span class="arw">▶</span>`;
  $('#heroGo').onclick = () => play(cl, cs);
  { const hs = $('#heroSide'), c = clearedIn(cl), n = L.s.length;
    if (hs) hs.innerHTML = `<div class="hsr"><svg class="bigring" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="v" cx="22" cy="22" r="19" style="stroke-dasharray:${(c / n * 119.4).toFixed(1)} 119.4"/></svg><b class="num">${c}</b><small class="num">/${n}</small></div>
      <div class="hsl"><span>${esc(LVW())} ${cl + 1} ★</span><b class="num">${starsIn(cl)}<small>/${n * 3}</small></b></div><div class="hsl"><span>${esc(t('r.cleared'))}</span><b class="num">${clearedSet()}<small>/${nStages()}</small></b></div>`; }
  $('#heroTag').innerHTML = esc(LVW()) + ' <bdi dir="ltr">' + (cl + 1) + '-' + (cs + 1) + '</bdi>';
  try { startDemo(J); } catch (e) { logErr('startDemo', e); }
  try { renderProfile(); } catch (e) { logErr('renderProfile', e); }
  try { renderLevels(); } catch (e) { logErr('renderLevels', e); }
  // build today's three boards while the page is idle (a phone needs a moment for the hard one)
  const idle = window.requestIdleCallback || (f => setTimeout(f, 400)), d = today();
  ['e', 'm', 'h'].forEach((k, i) => idle(() => dailyGet(d, k, () => {}), { timeout: 1500 + i * 500 }));
  // and tomorrow's, quietly afterwards (the worker takes them one by one), so the next day opens with its boards ready
  { const tm = new Date(); tm.setDate(tm.getDate() + 1); const q = n => String(n).padStart(2, '0'), d2 = `${tm.getFullYear()}-${q(tm.getMonth() + 1)}-${q(tm.getDate())}`;
    setTimeout(() => ['e', 'm', 'h'].forEach(k => idle(() => dailyGet(d2, k, () => {}), { timeout: 20000 })), 8000); }
  // (2026-12-06 独立レビュー2「起動時の pushState」) the game opens on ホーム, always: no history entry is made without a tap
  const first = !curTab; if (first) curTab = 'daily';
  setTab(curTab, true);
  // (2026-12-05 ユーザー「ステージ一覧で戻るが効かない」、何度も再発) opened again on the remembered ステージ一覧 (or another tab): the spare
  // entry was pushed only by a tab tap, so the first back left the game (or did nothing on a fresh tab / the home-screen app)
}
// the pill follows its tab when the tab's size changes (web fonts arriving, language, window size)
function placePill() { const b = $(`#tabs button[data-t="${curTab}"]`), pill = $('#tabs .tabpill'); if (b && pill) { pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft}px)`; } }
if (window.ResizeObserver) addEventListener('DOMContentLoaded', () => { const tb = document.getElementById('tabs'); if (tb) { const ro = new ResizeObserver(placePill); tb.querySelectorAll('button').forEach(x => ro.observe(x)); } });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placePill());
// phones (2026-12-02 ユーザー「カレンダーとかをマイページに」, like まいにち数独): a マイページ tab holds the profile, the shortcuts
// (gacha, characters, rankings, achievements, settings, rules), the month's calendar, today's ranking and 「もうすぐ達成」; the
// 今日の問題 tab keeps only today's card and the profile band is not shown above every tab. PC keeps the band and the two columns.
const narrowHome = () => matchMedia('(max-width:760px)').matches;
function renderMe() {
  const box = $('#meP'); if (!box) return;
  renderDailyTab();   // builds the calendar / ranking / 「もうすぐ達成」 parts, which move here
  const free = M && M.ok && M.freeTen(), np = pendingAch().length;
  const ic = { ga: '<svg viewBox="0 0 24 24"><circle cx="12" cy="10" r="8" fill="#ffd0e0"/><circle cx="9" cy="8" r="2.4" fill="#ffcd4d"/><circle cx="14" cy="11" r="2.4" fill="#8fc4ff"/><rect x="7" y="17" width="10" height="5" rx="1.5" fill="#f07a8f"/></svg>',
    zk: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="#c7a8ff"/><circle cx="12" cy="11" r="4.5" fill="#fff"/><circle cx="10.4" cy="10.6" r=".9" fill="#43385a"/><circle cx="13.6" cy="10.6" r=".9" fill="#43385a"/></svg>',
    rk: '<svg viewBox="0 0 24 24"><rect x="9" y="6" width="6" height="15" rx="1.5" fill="#ffcd4d"/><rect x="2.5" y="11" width="6" height="10" rx="1.5" fill="#c9d3e0"/><rect x="15.5" y="13" width="6" height="8" rx="1.5" fill="#e09a62"/></svg>',
    ach: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0z" fill="#ffcd4d"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4" stroke="#e8a20f" stroke-width="2" fill="none"/><path d="M10 13h4v3h-4zM8 18h8v2H8z" fill="#e8a20f"/></svg>',
    set: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#cfe3ff"/><circle cx="12" cy="12" r="3.2" fill="none" stroke="#5f86c9" stroke-width="2.2"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3" stroke="#5f86c9" stroke-width="2.2" stroke-linecap="round"/></svg>',
    help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#ffe3b3"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5" fill="none" stroke="#d9891a" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.2" fill="#d9891a"/></svg>' };
  const items = (M && M.ok ? [['ga', t('ga.btn'), free], ['zk', M.skT('sk.dress'), 0]] : []).concat([['rk', t('rk.title'), 0], ['ach', t('a.title'), np], ['set', t('s.title'), 0], ['help', t('h.rules'), 0]]);
  box.innerHTML = `<div class="card mecard"><div class="megrid">${items.map(([k, l, dot]) => `<button type="button" data-me="${k}">${ic[k]}<b>${esc(l)}</b>${dot ? '<i class="gdot"></i>' : ''}</button>`).join('')}</div></div><div class="card mecal" id="meCal"></div><div class="card mesec" id="meSec"></div><div id="meRec"></div>`;
  renderRecords($('#meRec'));
  const cal = $('#dCal'), secs = $$('#dailyP .dlow .dsec');
  if (cal) { $('#meCal').replaceWith(cal); cal.classList.add('mecal'); }
  secs.forEach(x => $('#meSec').appendChild(x)); if (!secs.length) $('#meSec').remove();
  $$('#meP [data-me]').forEach(b => b.onclick = () => { const k = b.dataset.me; if (k === 'ga') M.openGacha(); else if (k === 'zk') M.openZukan(); else if (k === 'rk') openRank('e'); else if (k === 'ach') { DB.achSeen = achList().filter(a => a.done).length; save(); openAch(); } else if (k === 'set') openSettings(); else openRules(0); });
}
function meDot() { try { meDot0(); } catch (e) { logErr('meDot', e); } }
function meDot0() { const b = $('#tabs button[data-t="me"]'); if (!b || !STAGES) return; b.classList.toggle('dot', !!(pendingAch().length || (M && M.ok && M.freeTen()))); }
addEventListener('resize', () => { if (curTab === 'me' && !narrowHome() && document.body.dataset.screen === 'home') setTab('daily', true); });
function setTab(k, quiet) {
  if (k === 'me' && !narrowHome()) k = 'rec';
  if (k === 'rec' && narrowHome()) k = 'me';
  curTab = k; if (DB.tab !== k) { DB.tab = k; save(); }
  const hw = $('.hwrap'); if (hw) hw.dataset.tab = k; if (k === 'daily') requestAnimationFrame(() => fitRkB()); meDot();
  $$('#tabs button').forEach(b => { const on = b.dataset.t === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $$('.tabp').forEach(p => { p.hidden = p.dataset.p !== k; if (!p.hidden && !quiet) { p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); } });
  const b = $(`#tabs button[data-t="${k}"]`), pill = $('#tabs .tabpill');
  if (b && pill) { pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft}px)`; }
  // (2026-12-06) the tab has changed already: a panel that cannot draw is logged and the rest still works
  try { if (k === 'daily') renderDailyTab(); else if (k === 'rec') renderRecords(); else if (k === 'me') renderMe(); else if (k === 'ta') renderTA(); else if (k === 'les') renderLessons(); } catch (e) { logErr('tab ' + k, e); }
  try { if (STAGES) renderSG(); } catch (e) { logErr('renderSG', e); }
}
// ---- the stage list (2026-12-02, まいにち数独's コレクション): one panel with the overall bar, the five groups (by rule) with their
// progress, and a card per LEVEL with its own bar. Phones: two columns, and a row of group chips fixed above the tab bar shows one group.
const GROUPS = [['b', '#8fd6a6'], ['p', '#86c3e8'], ['c', '#b8a4ee'], ['n', '#f0b98a'], ['x', '#ecd08a'], ['vc', '#f0a184'], ['vl', '#73c0e6'], ['va', '#8fd3ae'], ['vf', '#f2bf45'], ['vr', '#b9a2ea'], ['vm', '#e9a3c6']];
// (変わり種) the rules: their marks, the group (one course a rule) and the cell they show on the board
// (2026-12-08 ユーザー「直線的に推理出来ないルールは実装すべきではない」: いたずら（±1の数字）は外した)
// (2026-12-08 2回目) わっか（2つ先の輪だけ）・つらぬき（両向きの一直線）・ほし（6本の直線）を追加。章の番号は追加順（記録キーを変えない）
// (2026-12-08 3回目 ユーザー「ルールが複雑すぎる。考え抜いたアイディアの光るルールを」) つながり・ばらばら（数字はそのまま、ハチの並び方も
// 教える印）を追加し、ほし（6本の直線：数える範囲が広すぎて読みにくい）を外した。VRULES の並びは記録キーの番号なので 'star' の席は残す
// (2026-12-10 ユーザー「ミックスのコースは作れますか」) ミックス: the five rules' cells on one board, last in the list
const VRULES = ['far', 'line', 'ring', 'axis', 'star', 'shape', 'mix'], VGRP = { far: 'vf', line: 'vl', ring: 'vr', axis: 'va', shape: 'vc', mix: 'vm' };
const VORDER = ['shape', 'line', 'axis', 'far', 'ring', 'mix'];   // the order the courses show: the gentlest first (ならび: its numbers count as always)
const RULE_IC = {
  far: '<svg viewBox="0 0 24 24" class="vric far"><g class="pt">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<ellipse cx="12" cy="4.6" rx="2" ry="3.4" transform="rotate(${k * 36} 12 12)"/>`).join('') + '</g><circle class="dc" cx="12" cy="12" r="4.4"/></svg>',
  line: '<svg viewBox="0 0 24 24" class="vric line"><path class="bm" d="M3 12h13"/><path class="ah" d="M14.5 6.5 21 12l-6.5 5.5z"/><circle class="dc" cx="5" cy="12" r="2.6"/></svg>',
  ring: '<svg viewBox="0 0 24 24" class="vric ring"><circle class="dc" cx="12" cy="12" r="10"/><circle class="rg" cx="12" cy="12" r="5.6"/></svg>',
  axis: '<svg viewBox="0 0 24 24" class="vric axis"><path class="bm" d="M6 12h12"/><path class="ah" d="M17 6.5 23 12l-6 5.5zM7 6.5 1 12l6 5.5z"/><circle class="dc" cx="12" cy="12" r="2.6"/></svg>',
  mix: '<svg viewBox="0 0 24 24" class="vric mix"><circle class="m1" cx="12" cy="5" r="3.6"/><circle class="m2" cx="19" cy="12" r="3.6"/><circle class="m3" cx="12" cy="19" r="3.6"/><circle class="m4" cx="5" cy="12" r="3.6"/><circle class="m5" cx="12" cy="12" r="3.3"/></svg>',
  shape: '<svg viewBox="0 0 24 24" class="vric shape"><path class="cb" d="M5 7.5h14"/><circle class="cd" cx="5" cy="7.5" r="3"/><circle class="cd" cx="12" cy="7.5" r="3"/><circle class="cd" cx="19" cy="7.5" r="3"/><circle class="ad" cx="5" cy="17" r="3"/><circle class="ad" cx="12" cy="17" r="3"/><circle class="ad" cx="19" cy="17" r="3"/></svg>',
  prank: '<svg viewBox="0 0 24 24" class="vric prank"><circle class="dc" cx="12" cy="12" r="9"/><path class="pm" d="M12 6.8v6.4M8.8 10h6.4M8.8 16.6h6.4"/></svg>',
};
const lvRule = L => L && L.r;
const grpOf = L => L.g || 'b';
const grpName = g => t('g.' + g);
const SET_IC = { var: '<svg viewBox="0 0 24 24"><path d="M12 2.5 20.2 7.2v9.6L12 21.5 3.8 16.8V7.2z"/><circle cx="12" cy="12" r="2.4"/><path d="M12 6.4v2.2M12 15.4v2.2M7.2 9.2l1.9 1.1M14.9 13.7l1.9 1.1M7.2 14.8l1.9-1.1M14.9 10.3l1.9-1.1"/></svg>', hive: '<svg viewBox="0 0 24 24"><path d="M12 2.5 20.2 7.2v9.6L12 21.5 3.8 16.8V7.2z"/><path d="M12 8l3.5 2v4L12 16l-3.5-2v-4z"/></svg>', classic: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16"/></svg>' };
// chapter names: the hive's own (hv.n), the classic's (lv.n)
// (2026-12-10) a variant chapter's name: its course's own (vn.<rule>.<place>); vz./vzm. (size, number of rules) stay as the fallback
const lvName = l => { const L = STAGES.levels[l]; if (lvRule(L)) return L.q && t('vn.' + L.r + '.' + L.q) !== 'vn.' + L.r + '.' + L.q ? t('vn.' + L.r + '.' + L.q) : t((L.r === 'mix' ? 'vzm.' : 'vz.') + L.z); return t((DB.set === 'classic' ? 'lv.' : 'hv.') + (l + 1)); };
// the mark beside a chapter's name: its rule (変わり種) or its hardest technique
const lvMark = L => lvRule(L) ? `<i class="ric vr ${L.r}" title="${esc(t('vr.' + L.r))}">${RULE_IC[L.r]}</i>` : `<i class="ric t${lvTech(L)}" title="${esc(t('tech.' + lvTech(L)))}">${TECH_IC[lvTech(L)]}</i>`;
function grpList() {
  return GROUPS.map(([g, col]) => { const ls = STAGES.levels.map((L, l) => l).filter(l => grpOf(STAGES.levels[l]) === g);
    return { g, col, ls, n: ls.reduce((a, l) => a + clearedIn(l), 0), L: ls.reduce((a, l) => a + STAGES.levels[l].s.length, 0), open: ls.some(levelOpen) }; }).filter(x => x.ls.length);
}
const lvTech = L => L.s.reduce((m, J) => Math.max(m, J.k || 1), 1);
// (2026-12-04) a chapter's stages come in three board shapes: its cards show the range of mushrooms, a stage its own size
const nOf = J => J.m.length / 2;
const lvRange = L => { const a = L.s.map(nOf), lo = Math.min(...a), hi = Math.max(...a); return lo === hi ? String(lo) : `<bdi dir="ltr">${lo}–${hi}</bdi>`; };
function lvCard(l) {
  const L = STAGES.levels[l], open = levelOpen(l), c = clearedIn(l), s = starsIn(l), n = L.s.length, pct = c / n, k = lvTech(L);
  return `<button class="lv${open ? '' : ' lock'}${c === n ? ' full' : ''}" data-l="${l}" style="--i:${l}" ${open ? '' : 'aria-disabled="true"'}>
      <span class="lvart"><canvas class="lvcv"></canvas>${open ? `<svg class="lvring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5"/><circle class="v" cx="18" cy="18" r="15.5" style="stroke-dasharray:${(pct * 97.4).toFixed(1)} 97.4"/></svg>` : ''}</span>
      <span class="lvtx"><span class="lvno">${esc(LVW())} ${l + 1}</span><b class="lvnm">${esc(lvName(l))}</b><span class="lvr">${lvMark(L)}<span class="lvsz num">${MUSH_IC}${lvRange(L)}</span>${open && c ? `<span class="lvst">★ ${s}<small>/${n * 3}</small></span>` : ''}</span>
        <span class="lvpg"><span class="lvpb"><i style="width:${(pct * 100).toFixed(1)}%"></i></span><small class="num">${c}/${n}</small></span></span>
      ${open ? '' : '<span class="lk"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>'}</button>`;
}
function renderLevels() {
  // (2026-12-06 独立レビュー13「キャンバスの作り直し」) the list is drawn again only when something on it changed (the set, the language, the
  // skin, a chapter's progress or lock): coming back from a stage used to build 20 new pictures each time
  const sig = [DB.set, LANG, (M && M.skinNow ? JSON.stringify(M.skinNow()) : '').slice(0, 80), DB.theme || '', narrowHome(), STAGES.levels.map((L, l) => clearedIn(l) + ':' + starsIn(l) + (levelOpen(l) ? '' : 'x')).join(',')].join('|');
  if (sig === renderLevels.sig && $('#lvGrid').children.length) { renderSG(); return; }
  renderLevels.sig = sig;
  const g = $('#lvGrid'), gs = grpList(), all = nStages(), done = clearedSet();
  g.innerHTML = `<div class="setsw">${['hive', 'classic', 'var'].filter(k => SETS[k]).map(k => `<button type="button" data-set="${k}" class="${DB.set === k ? 'on' : ''}" aria-pressed="${DB.set === k}">${SET_IC[k]}<span><b>${esc(t('set.' + k))}</b><small>${esc(t('set.' + k + '.s'))}</small></span></button>`).join('')}</div>
    <div class="sth"><h2>${esc(t('h.levels'))}</h2><small>${esc(t('h.stcount', { l: STAGES.levels.length, n: STAGES.levels[0].s.length }))}</small></div>
    <div class="stbar"><b class="stl">${esc(t('h.levels'))}</b><span class="lvpb"><i style="width:${(done / all * 100).toFixed(1)}%"></i></span><b class="num">${done} / ${all}</b></div>
    <div class="stjump">${gs.map(x => `<button type="button" data-j="${x.g}" style="--tc:${x.col}" class="${x.n >= x.L ? 'done' : ''}${x.open ? '' : ' lkd'}"><b>${esc(grpName(x.g))}</b><small class="num">${x.n}/${x.L}</small></button>`).join('')}</div>
    ${gs.map(x => `<section class="stg" data-sg="${x.g}" style="--tc:${x.col}"><div class="stgh"><b>${esc(grpName(x.g))}</b><span>${esc(t('g.' + x.g + '.s'))}</span><small class="num">${x.n}/${x.L}</small></div>
      <div class="lvgrid">${x.ls.map(lvCard).join('')}</div></section>`).join('')}`;
  $$('#lvGrid .setsw button').forEach(b => { b.onclick = () => { if (b.dataset.set === DB.set) return; useSet(b.dataset.set); save(); renderHome(); }; });
  $$('#lvGrid .lv').forEach(b => { b.onclick = () => { const l = +b.dataset.l; if (!levelOpen(l)) { toastHome(t('h.locked', { n: l, k: openAt(l) }), b); return; } openLevel(l); }; });
  $$('#lvGrid .stjump button').forEach(b => { b.onclick = () => { const e = $(`#lvGrid .stg[data-sg="${b.dataset.j}"]`); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
  // (phones, one row a chapter) a long name (de, ru …) steps down to 12 px rather than being cut
  requestAnimationFrame(fitNames);
  requestAnimationFrame(() => $$('#lvGrid .lv').forEach(b => { const l = +b.dataset.l, L = STAGES.levels[l]; HB.thumb(b.querySelector('canvas'), pz(L.s[Math.min(L.s.length - 1, 9)]), pal(), { open: levelOpen(l) ? clearedIn(l) / L.s.length : 0 }); }));
  renderSG();
}
// (phones, one row a chapter) a long name (de, ru …) steps down to 12 px rather than being cut — the shown group's cards (again when the group changes)
function fitNames() { if (!narrowHome()) return; $$('#lvGrid .stg .lvnm').forEach(n => { if (!n.clientWidth) return; n.style.fontSize = ''; for (let f = 14.5; n.scrollWidth > n.clientWidth + 1 && f >= 12; f -= .5) n.style.fontSize = f + 'px'; }); }
// phones: the group chips above the tab bar (まいにち数独's row); the choice is kept in the save (DB.sg)
function renderSG() {
  let bar = $('#sgBar'); if (!bar) { document.body.insertAdjacentHTML('beforeend', '<nav class="sgbar" id="sgBar" hidden></nav>'); bar = $('#sgBar'); }
  const on = narrowHome() && curTab === 'stages' && document.body.dataset.screen === 'home' && STAGES;
  document.body.classList.toggle('has-sg', !!on); bar.hidden = !on;
  const hw = $('.hwrap'); if (!on) { if (hw) delete hw.dataset.sg; $$('#lvGrid .stg').forEach(e => e.classList.remove('sgoff')); return; }
  const gs = grpList(); let sel = DB.sg;
  if (!gs.some(x => x.g === sel)) sel = (gs.find(x => x.open && x.n < x.L) || gs[0]).g;
  if (hw) hw.dataset.sg = sel;
  // (2026-12-08 ユーザー「もしもの一手が独立したページになってない」: groups missing from the CSS list showed under the one before) the
  // sections not chosen are hidden by a class, whatever the game's group letters
  $$('#lvGrid .stg').forEach(e => e.classList.toggle('sgoff', e.dataset.sg !== sel));
  if (!bar.dataset.fade) { bar.dataset.fade = 1; const upd = () => bar.classList.toggle('end', bar.scrollLeft + bar.clientWidth >= bar.scrollWidth - 4); bar.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); setTimeout(upd, 50); }
  bar.innerHTML = gs.map(x => `<button type="button" data-sg="${x.g}" style="--tc:${x.col}" class="${x.g === sel ? 'on' : ''}${x.n >= x.L ? ' done' : ''}${x.open ? '' : ' lkd'}" aria-pressed="${x.g === sel}"><b>${esc(grpName(x.g))}</b><small class="num">${x.n}/${x.L}</small></button>`).join('');
  const cur = bar.querySelector('.on'); if (cur) bar.scrollLeft = Math.max(0, cur.offsetLeft - (bar.clientWidth - cur.offsetWidth) / 2);
  bar.querySelectorAll('button').forEach(b => { b.onclick = () => { if (b.dataset.sg === sel) return; DB.sg = b.dataset.sg; save(); renderSG(); window.scrollTo(0, 0); requestAnimationFrame(fitNames); }; });
  requestAnimationFrame(fitNames);
}
addEventListener('resize', () => { if (STAGES) renderSG(); });
let htT = 0;
function toastHome(s, at) {   // (2026-12-07 ユーザー「Level X を何問クリアすると〜のポップアップが最下部に出て見切れる」) with `at` (the tapped card): beside that card, inside the screen and clear of the bottom tabs
  const e = $('#homeToast'); e.textContent = s; e.classList.remove('at'); e.style.top = e.style.bottom = '';
  if (at && at.getBoundingClientRect) { const r = at.getBoundingClientRect(), tb = document.querySelector('.tabs'), tr = tb && getComputedStyle(tb).position === 'fixed' ? tb.getBoundingClientRect() : null, lim = Math.min(innerHeight, tr && tr.height && tr.top > innerHeight / 2 ? tr.top : innerHeight) - 12;
    e.classList.add('at'); const h = e.offsetHeight; let y = r.bottom + 10; if (y + h > lim) y = r.top - 10 - h; e.style.top = Math.round(Math.max(12, Math.min(lim - h, y))) + 'px'; e.style.bottom = 'auto'; }
  e.classList.add('on'); clearTimeout(htT); htT = setTimeout(() => e.classList.remove('on'), 2200); }
const ymd = d => { const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
// ---- achievements (computed from the saves): the nearest few show as "almost there"
function achList() {
  const cl = Object.keys(DB.st).length, tot = totalStars(), three = Object.values(DB.st).filter(r => r && r.s === 3).length;
  const days = Object.keys(DD.days).length, best = Math.max(DD.best || 0, DD.streak || 0), full = STAGES.levels.filter((L, l) => clearedIn(l) === L.s.length).length;
  const A = [];
  const add = (k, tpl, v, goals, ic) => goals.forEach((g, i) => { const tier = Math.round(i * 3 / Math.max(1, goals.length - 1)); A.push({ id: k + g, g: k, tpl, n: g, v: Math.min(v, g), done: v >= g, tier, ic, coins: achRew(tier) }); });
  add('c', 'a.c', cl, [10, 50, 150, 300, 600], 'c');
  add('s', 'a.s', tot, [30, 150, 600, 1200, 1800], 's');
  add('p', 'a.p', three, [10, 60, 200, 450], 'p');
  add('l', 'a.l', full, [1, 5, 10, 20], 'l');
  add('d', 'a.d', days, [1, 7, 30, 100], 'd');
  add('k', 'a.k', best, [3, 7, 30], 'k');
  const taW = Object.values(DB.ta).reduce((a, x) => a + ((x && x.w) || 0), 0), lesN = Object.keys(DB.les).length, lesAll = window.MinesRules ? MinesRules.lessonCount() : 12;
  add('t', 'a.t', taW, [1, 10, 50], 'tm');
  add('e', 'a.e', lesN, [3, lesAll], 'les');
  if (M) M.extraAch().forEach(a => A.push(a));
  return A;
}
const ACH_IC = {
  // (2026-12-05 独立レビュー6) the hive's own marks: a comb cell with a tick (boards cleared), a hive box (chapters), a bee's face
  c: '<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><path d="M8.5 12.2l2.4 2.4 4.6-4.8"/>', s: '<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8 6.8 19.5l1-5.8-4.2-4.1 5.8-.8z"/>',
  p: '<path d="M4 17l3-9 5 6 5-6 3 9z"/>', l: '<path d="M4.5 10.5L12 5l7.5 5.5"/><rect x="6" y="10" width="12" height="9.5" rx="1.5"/><path d="M6 14.5h12M10.5 19.5v-2.6h3v2.6"/>', d: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 15l2 2 4-4"/>',
  k: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 1 2 2 3 3 2-1-2-1-5 0-7z"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 14h2M12 14h2M16 14h0M8 17h2"/>',
  rk: '<path d="M10 20V9h4v11M4 20v-6h4v6M16 20v-8h4v8"/>',
  face: '<circle cx="12" cy="13.5" r="7"/><path d="M9.5 7.2C8.8 5.4 7.6 4.5 6.4 4.4M14.5 7.2c.7-1.8 1.9-2.7 3.1-2.8M9.6 12.5h0M14.4 12.5h0M9.6 15.6c1.4 1.3 3.4 1.3 4.8 0"/>',
  stamp: '<rect x="4.5" y="4.5" width="15" height="15" rx="3"/><path d="M8 12.5l2.6 2.6L16 9.5"/>',
  gacha: '<circle cx="12" cy="10" r="6"/><path d="M6 10h12M8 20h8l-1-4H9z"/>',
  tm: '<circle cx="12" cy="13.5" r="7"/><path d="M12 10v3.5l2.5 1.5M9.5 3.5h5"/>', les: '<path d="M4 6.5C6.5 5 9.5 5 12 6.8 14.5 5 17.5 5 20 6.5V19c-2.5-1.5-5.5-1.5-8 .3-2.5-1.8-5.5-1.8-8-.3z"/><path d="M12 6.8v12.5"/>',
};
// a medal: achieved — the full metal of its rank (bronze / silver / gold / purple); not yet — a pale grey disc whose rim keeps a
// thin ring of the rank's colour (you can tell which medal it will be, and at a glance that it is not yours yet)
const medal = (a, big) => `<span class="medal t${Math.min(3, a.tier)}${a.done ? ' done' : ' lock'}${big ? ' big' : ''}"><svg viewBox="0 0 24 24">${ACH_IC[a.ic]}</svg></span>`;
const ACH_GROUPS = [['c', ['c']], ['s', ['s', 'p']], ['l', ['l']], ['d', ['d']], ['k', ['k']], ['t', ['t', 'e']], ['coll', ['coll']]];
const achName = a => a.name || t(a.tpl, { n: a.n });

// ---- coins: shared with まいにち数独 and さんすうクロス through shared/chars (SharedChars): まいにち数独 owns its save and this game
// never writes it; coins earned here go into the shared ledger (one new key per change, SC.writeLedger), which まいにち数独 folds
// into its save when it next runs. Amounts come from shared/gacha-econ.js (AtlasGachaEcon), the same for the three games.
const SC = window.SharedChars || null, GE = window.AtlasGachaEcon || null;
// achievement rewards by medal (tier 0 bronze … 3 purple here = GE.ACH_REW[1…4])
const achRew = tier => GE ? GE.ACH_REW[tier + 1] : [400, 1000, 3000, 9000][tier];
function wallet() { if (SC) return { pts: SC.view().pts }; return { pts: 0 }; }
function earn(n) { n = Math.round(n); if (n <= 0 || !SC) return 0; SC.writeLedger(L => { L.earn = (L.earn | 0) + n; }); DB.coinsAll = (DB.coinsAll || 0) + n; save(); return n; }
addEventListener('storage', e => { if (SC && (SC.isLedgerKey(e.key) || e.key === SC.SAVE)) bumpCoins(); });
const COIN = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12.6" r="10.2" fill="#d8961c"/><circle cx="12" cy="11.6" r="10" fill="#f5bf3c"/><circle cx="12" cy="11.6" r="7" fill="#f9cf5a" stroke="#fff" stroke-opacity=".65" stroke-width="1.2"/><path d="M12 7.3v8.6M7.7 11.6h8.6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="8.6" cy="6.6" rx="2.6" ry="1.3" fill="#fff" opacity=".45" transform="rotate(-30 8.6 6.6)"/></svg>';
const fmtN = n => Math.round(n).toLocaleString(['ar', 'hi'].includes(LANG) ? 'en' : LANG);
const coinPill = less => { const w = Math.max(0, wallet().pts - (less || 0)); return `<span class="coinpill" title="${esc(t('a.coinNote'))}">${COIN}<b class="num" data-v="${w}">${fmtN(w)}</b></span>`; };
// what an achievement still owes: all of it if not claimed; a month medal whose colour rose later, the difference
const owed = a => !a.done ? 0 : !DB.claim[a.id] ? a.coins : (a.month && DB.claim[a.id] > 1 && DB.claim[a.id] < a.coins ? a.coins - DB.claim[a.id] : 0);
const pendingAch = () => achList().filter(a => owed(a) > 0);
function coinFly(from, n) {
  const to = [...document.querySelectorAll('.coinpill')].reverse().find(e => e.getBoundingClientRect().width > 0);
  if (SND.coin) SND.coin(0); if (DB.vib && navigator.vibrate) try { navigator.vibrate([10, 30, 10]); } catch (e) {}
  if (!to || !from) { bumpCoins(); return; }
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), k = Math.min(14, 4 + Math.round(Math.log2(1 + n / 50)));
  for (let i = 0; i < k; i++) {
    const c = document.createElement('i'); c.className = 'flycoin'; c.innerHTML = COIN; document.body.appendChild(c);
    const x0 = a.left + a.width / 2 + (Math.random() - .5) * a.width * .6, y0 = a.top + a.height / 2 + (Math.random() - .5) * 20, x1 = b.left + 14, y1 = b.top + b.height / 2;
    const mx = (x0 + x1) / 2 + (Math.random() - .5) * 160, my = Math.min(y0, y1) - 70 - Math.random() * 70;
    Object.assign(c.style, { left: x0 + 'px', top: y0 + 'px' });
    const an = c.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: `translate(calc(-50% + ${mx - x0}px),calc(-50% + ${my - y0}px)) scale(1.15) rotate(180deg)`, opacity: 1, offset: .45 }, { transform: `translate(calc(-50% + ${x1 - x0}px),calc(-50% + ${y1 - y0}px)) scale(.7) rotate(360deg)`, opacity: .9 }], { duration: 620 + i * 45, easing: 'cubic-bezier(.3,.6,.3,1)' });
    an.onfinish = () => { c.remove(); if (SND.coin) SND.coin(i + 1); if (i === k - 1) bumpCoins(); };
  }
}
function bumpCoins() {
  const to = wallet().pts;
  document.querySelectorAll('.coinpill').forEach(pill => { const el = pill.querySelector('b'); if (!el) return; const from = +(el.dataset.v || 0), t0 = performance.now();
    pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
    const step = now => { const k = Math.min(1, (now - t0) / 700), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); el.textContent = fmtN(v); if (k < 1) requestAnimationFrame(step); else el.dataset.v = to; };
    requestAnimationFrame(step); });
}
function claimAch(ids, fromEl) {
  const list = achList().filter(a => ids.includes(a.id) && owed(a) > 0); if (!list.length) return 0;
  let n = 0; list.forEach(a => { n += owed(a); DB.claim[a.id] = a.coins; }); save(); earn(n); coinFly(fromEl, n);
  toastHome(t('a.coinGot', { n: fmtN(n) }));
  return n;
}
function soonHtml(n) {
  const A = achList().filter(a => !a.done).sort((x, y) => y.v / y.n - x.v / x.n).slice(0, n);
  return A.map(a => `<div class="soon1">${medal(a)}<div class="soonb"><div class="soont"><b>${esc(achName(a))}</b><span class="num">${a.v}/${a.n}</span></div><span class="abar"><i style="width:${Math.max(2, a.v / a.n * 100).toFixed(1)}%"></i></span></div></div>`).join('');
}
// the achievements: tabs by kind (stages / ★ / LEVEL / daily / streak) — in each, the ones ready to claim first, then "almost there", then the rest
function openAch(tab) {
  // (2026-12-09 ユーザー「他のパズルゲームなども同様のレイアウトで実績や図鑑を作り直して」) the portal missions' two panes,
  // shared with the other puzzles (shared/axbook.js): the kinds on the side, the chosen kind's band (its pattern = this board) over cards
  if (!window.AxBook) return;
  AxBook.ach({ open: openModal, $, $$, esc, t, lang: () => LANG, game: t('title'), av: () => M ? M.avatarHtml() : LINE_AV, motif: 'hive', groups: ACH_GROUPS,
    tabIc: k => ACH_IC[ACH_TABIC[k] || k], list: achList, owed, claimed: a => DB.claim[a.id], medal, name: achName, COIN, fmtN, coinPill,
    claim: claimAch, after: renderProfile, tap: () => { if (SND.tap) SND.tap(); }, tab });
}
const ACH_TABIC = { coll: 'face', t: 'tm' };
// ---- the profile card: who, how far, and the shortcuts
// the default avatar (no character chosen yet): ネクタ's face on the honey gradient (2026-12-05 独立レビュー6: it was a mushroom)
const LINE_AV = `<svg viewBox="0 0 64 64"><defs><linearGradient id="pavg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--acc)"/><stop offset="1" stop-color="var(--acc2)"/></linearGradient></defs><rect width="64" height="64" rx="18" fill="url(#pavg)"/></svg>${window.NectaBee ? NectaBee.face('happy', 'pavn') : ''}`;
// when the band's buttons don't fit (a narrow phone, a long language), the short labels (キャラ図鑑 → キャラ), then a tighter row
function fitPact() {
  const el = $('#prof .pact'), card = $('#prof'); if (!el || !card) return;
  el.classList.remove('short', 'tight');
  const over = () => { const cb = card.getBoundingClientRect(); return [...el.children].some(b => { const r = b.getBoundingClientRect(); if (r.right > cb.right - 4 || r.left < cb.left + 4) return true; if (b.tagName !== 'BUTTON') return false; const d = b.querySelector('.gdot'); if (d) d.style.display = 'none'; const cut = b.scrollWidth > b.clientWidth + 1; if (d) d.style.display = ''; return cut; }); };
  if (over()) { el.classList.add('short'); if (over()) el.classList.add('tight'); }
}
addEventListener('resize', () => { clearTimeout(fitPact.t); fitPact.t = setTimeout(fitPact, 120); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitPact());
// 実績 is a cup in the top bar (2026-12-02 ユーザー「実績はメニューバーにアイコン（カップの）に」), with the red dot while a reward waits
function achDot() { const b = $('#btnAch'); if (b) b.classList.toggle('dot', pendingAch().length > 0); }
// the profile band, like まいにち数独's: icon (a character from the shared book once you have one — tap for the book), name, title
// (tap to choose), ★ total / cleared / ★ rank, then the coins and the gacha / ranking / book / achievements buttons in one line on PC
function renderProfile() {
  const el = $('#prof'); if (!el) return;
  const tot = totalStars(), cl = clearedSet();
  const A = achList(), doneA = A.filter(a => a.done).length, np = pendingAch().length, free = M && M.freeTen();
  el.innerHTML = `<button type="button" class="pav" id="pAv" aria-label="${esc(t('zk.title'))}">${M ? M.avatarHtml() : LINE_AV}</button>
    <div class="pnm"><button class="pname" id="pName" type="button">${esc(DB.name || t('p.guest'))}<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button><button type="button" class="ptitle" id="pTitle">${esc(M ? t('tt.' + M.titleNow()) : t('tt.sprout'))}</button></div>
    <div class="pstats"><div><small>${esc(t('p.s'))}</small><b class="num">${tot}</b></div><div><small>${esc(t('p.c'))}</small><b class="num">${cl}<em>/${nStages()}</em></b></div><div><small>${esc(t('p.rank'))}</small><b class="num" id="pRank">—</b></div></div>
    <div class="pact">${M && M.ok ? coinPill() + `<button class="btn sm gach" id="pGa" type="button">${esc(t('ga.btn'))}${free ? '<i class="gdot"></i>' : ''}</button>` : ''}<button class="btn ghost sm" id="pRk" type="button">${esc(t('rk.title'))}</button>${M && M.ok ? `<button class="btn ghost sm" id="pZk" type="button"><span class="lf">${esc(M.skT('sk.dress'))}</span><span class="ls">${esc(M.skT('sk.dress'))}</span></button>` : ''}</div>`;
  achDot();
  fitPact();
  $('#pName').onclick = () => { const b = $('#pName'), inp = document.createElement('input'); inp.className = 'pnin'; inp.maxLength = 12; inp.value = DB.name; inp.placeholder = t('s.nameph'); b.replaceWith(inp); inp.focus();
    let fin = false; const end = () => { if (fin) return; fin = true; DB.name = inp.value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); save(); pushStars(); renderProfile(); }; inp.onblur = end; inp.onkeydown = e => { if (e.key === 'Enter') end(); }; };
  $('#pRk').onclick = () => openRank(curTab === 'daily' ? 'e' : 's');
  $('#pTitle').onclick = () => { if (M) M.openTitles(); };
  $('#pAv').onclick = () => { if (!(M && M.ok)) return; const i = M.myIcon(); if (i >= 0 && window.SharedTalk) M.talk(i, $('#pAv img') || $('#pAv'), true); else M.openZukan(); };
  if ($('#pGa')) $('#pGa').onclick = () => M.openGacha();
  if ($('#pZk')) $('#pZk').onclick = () => M.openZukan();
  if (ON && ON.available && DB.name) ON.mine('mines/s', 's', false).then(m => { const e = $('#pRank'); if (e && m) { e.textContent = '#' + m.rank; if (!DB.bestRank || m.rank < DB.bestRank) { DB.bestRank = m.rank; save(); achDot(); } } }).catch(() => {});
}
// ---- today's puzzles: the three on the left with today's ranking and "almost there"; the month's calendar on the right
let calMonth = null;
function monthCal() {
  const now = new Date(); if (!calMonth) calMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const y = calMonth.getFullYear(), m = calMonth.getMonth(), first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(), lead = first.getDay();
  const loc = LANG === 'zh-TW' ? 'zh-TW' : LANG, wk = [...Array(7)].map((_, i) => new Intl.DateTimeFormat(loc, { weekday: 'narrow' }).format(new Date(2026, 10, 1 + i)));   // 2026-11-01 is a Sunday
  const title = new Intl.DateTimeFormat(loc, { year: 'numeric', month: 'long' }).format(first);
  let h = `<div class="mch"><button class="ib flat sm" id="calPrev" type="button" aria-label="prev"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><b>${esc(title)}</b><button class="ib flat sm" id="calNext" type="button" aria-label="next"${y === now.getFullYear() && m === now.getMonth() ? ' disabled' : ''}><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div><div class="mcal">`;
  h += wk.map((w, i) => `<span class="wd${i === 0 ? ' sun' : i === 6 ? ' sat' : ''}">${esc(w)}</span>`).join('');
  for (let i = 0; i < lead; i++) h += '<span class="dd blank"></span>';
  for (let d = 1; d <= days; d++) { const k = ymd(new Date(y, m, d)), r = DD.days[k] || {}, n = Object.keys(r).length, fut = new Date(y, m, d) > now;
    h += `<span class="dd${k === today() ? ' td' : ''}${fut ? ' fut' : ''}${n === 3 ? ' all' : ''}"><em>${d}</em><span class="ddots">${['e', 'm', 'h'].map(x => `<i class="${r[x] ? 'on' : ''}"></i>`).join('')}</span></span>`; }
  // この月の実績 (まいにち数独's row): 3 days / 7 days / the whole month in a row; the colour = the level kept up (bronze かんたん · silver ふつう · gold むずかしい)
  const mm = M && M.monthMedals ? M.monthMedals(ymd(first).slice(0, 7)) : null;
  const med = mm ? `<div class="mmed"><b>${esc(t('m.title'))}</b><div>${[['3', '3'], ['7', '7'], ['all', String(days)]].map(([k, n]) => `<span class="mm${mm[k] ? ' on t' + mm[k] : ''}" title="${esc(t('m.' + k))}"><i>${n}</i><small>${esc(t('m.' + k + 's'))}</small></span>`).join('')}</div></div>` : '';
  return h + `</div>${med}<p class="mnote">${esc(t('cal.note'))}</p>`;
}
function renderDailyTab() {
  const d = today(), r0 = DD.days[d] || {}, tiers = ['e', 'm', 'h'], dvx = { m: dvPick(d, 'm'), h: dvPick(d, 'h') };   // (変わり種の日: a badge on the card)
  const live = DD.last && (DD.last === d || DD.last === ymd(new Date(Date.now() - 864e5))), stk = live ? DD.streak || 0 : 0;
  const dateL = new Intl.DateTimeFormat(LANG === 'zh-TW' ? 'zh-TW' : LANG, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' }).format(new Date());
  $('#dailyP').innerHTML = `<div class="dcols"><div class="card dmain">
      <div class="dtop"><h3><svg viewBox="0 0 24 24"><path d="M4 18 10 6l4 8 3-5 3 9"/></svg>${esc(t('d.title'))}</h3><button type="button" class="drkb" id="dRkB" aria-label="${esc(t('d.todayRank'))}" title="${esc(t('d.todayRank'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="6" width="6" height="15" rx="1.5" fill="#ffcd4d"/><rect x="2.5" y="11" width="6" height="10" rx="1.5" fill="#c9d3e0"/><rect x="15.5" y="13" width="6" height="8" rx="1.5" fill="#e09a62"/></svg><span>${esc(t('rk.title'))}</span></button></div>
      <div class="dsub"><b>${esc(dateL)}</b><span class="dchip">${stk ? `<span class="flame sm"></span>${esc(t('d.streak', { n: stk }))}` : `<span class="flame sm"></span>${esc(t('d.start'))}`}</span></div>
      <div class="dcards">${tiers.map((k, i) => { const r = r0[k]; return `<div class="dcw">${r && window.ShareCard ? `<button type="button" class="dshr" data-k="${k}" aria-label="${esc((ShareCard.TX[LANG] || ShareCard.TX.en).btn)}" title="${esc((ShareCard.TX[LANG] || ShareCard.TX.en).btn)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/></svg></button>` : ''}<button class="dcard${r ? ' ok' : ''}${dvx[k] ? ' dv' : ''} t${i}" data-k="${k}" style="--i:${i}"><span class="dart${dailyKnown(d, k) ? '' : ' wait'}"><canvas></canvas><i class="dwait" aria-hidden="true"><b></b><b></b><b></b></i>${r ? '<span class="dchk">✓</span>' : ''}${dvx[k] ? `<span class="dvr vr ${dvx[k].r}" title="${esc(t('set.var') + ' · ' + t('vr.' + dvx[k].r))}"><i class="ric vr ${dvx[k].r}">${RULE_IC[dvx[k].r]}</i><b>${esc(t('vr.' + dvx[k].r))}</b></span>` : ''}</span>
        <span class="dlab">${esc(t('d.' + k))}</span><span class="ddots">${[0, 1, 2].map(j => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</span><span class="dval">${r ? fmt(r.t) : esc(t('d.none'))}</span></button></div>`; }).join('')}</div>
      <div class="drules" id="dRules"></div>
    </div><div class="card dcalc" id="dCal">${monthCal()}</div></div>
    <div class="card dlow"><div class="dsec"><div class="dsech"><h4><svg viewBox="0 0 24 24"><path d="M7 4h10v4a5 5 0 0 1-10 0zM5 5H3v1a4 4 0 0 0 4 4M19 5h2v1a4 4 0 0 1-4 4M10 13h4v3h-4zM8 20h8"/></svg>${esc(t('d.todayRank'))}</h4><span class="segs" id="dRkT">${tiers.map((k, i) => `<button type="button" data-k="${k}" class="${i === 0 ? 'on' : ''}">${esc(t('d.' + k))}</button>`).join('')}</span></div><div id="dRk" class="drk"></div></div>
      <div class="dsec"><div class="dsech"><h4><svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="5"/><path d="M8.5 13 7 21l5-3 5 3-1.5-8"/></svg>${esc(t('a.soon'))}</h4></div>${soonHtml(3)}</div>
    </div>`;
  // (2026-12-10 ユーザー「スマホ→ホームから今日のランキングを見られるように」) phones: the 今日の問題 title row carries a ランキング button
  // (today's ranking itself sits in マイページ there); it opens on the hardest tier solved today, else かんたん. PC shows the ranking below and hides it.
  const rkB = $('#dRkB'); if (rkB) rkB.onclick = () => openRank(['h', 'm', 'e'].find(x => r0[x]) || 'e');
  // the title keeps one line: when the button crowds it (long titles, other languages) the button tightens, then shows the podium alone
  fitRkB();
  $$('#dailyP .dcard').forEach(b => { b.onclick = () => playDaily(b.dataset.k); });
  $$('#dRkT button').forEach(b => { b.onclick = () => { $$('#dRkT button').forEach(x => x.classList.toggle('on', x === b)); miniRank(b.dataset.k); }; });
  const wireCal = () => { const p = $('#calPrev'), n = $('#calNext'); if (p) p.onclick = () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); $('#dCal').innerHTML = monthCal(); wireCal(); }; if (n) n.onclick = () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); $('#dCal').innerHTML = monthCal(); wireCal(); }; };
  wireCal(); miniRank('e');
  // the day's figures and their rules (built while idle, or now)
  const idle = window.requestIdleCallback || (f => setTimeout(f, 60)), rules = {};
  tiers.forEach((k, i) => idle(() => dailyGet(d, k, P => { const cv = $(`#dailyP .dcard[data-k="${k}"] canvas`); if (!P || !cv) return; HB.thumb(cv, P, pal(), { open: r0[k] ? 1 : 0 }); cv.parentNode.classList.remove('wait');
    rules[k] = P;
    if (Object.keys(rules).length === 3) { const el = $('#dRules'); if (el) el.innerHTML = `<h4>${esc(t('d.rules'))}</h4>` + tiers.map(x => { const Q = rules[x]; return Q.v ? `<button type="button" class="drule dvar vr ${Q.v}" data-vr="${Q.v}"><i class="ric vr ${Q.v}">${RULE_IC[Q.v]}</i><div><b>${esc(t('d.' + x))} · ${Q.hex ? (Q.N - Q.voids) + ' ⬡' : Q.w + '×' + Q.h}</b><span>${MUSH_IC}${Q.n} · ${esc(t('set.var'))} · ${esc(t('vr.' + Q.v))}</span></div></button>` : `<div class="drule"><i class="ric t${Q.k}">${TECH_IC[Q.k]}</i><div><b>${esc(t('d.' + x))} · ${Q.hex ? (Q.N - Q.voids) + ' ⬡' : Q.w + '×' + Q.h}</b><span>${MUSH_IC}${Q.n} · ${esc(t('tech.' + Q.k))}</span></div></div>`; }).join(''); el.querySelectorAll('[data-vr]').forEach(b => { b.onclick = () => ruleCard(b.dataset.vr); }); } }), { timeout: 500 + i * 250 }));
}
async function miniRank(k) {
  const el = $('#dRk'); if (!el) return;
  if (!ON || !ON.available) { el.innerHTML = `<p class="rmsg sm">${esc(t('rk.prep'))}</p>`; return; }
  el.innerHTML = `<p class="rmsg sm">${esc(t('rk.loading'))}</p>`;
  try { const rows = await ON.top(`mines/d/${today()}/${k}`, 5, 't', true); if ($('#dRk') !== el) return;
    el.innerHTML = rows.length ? `<ol>${rows.map((r, i) => `<li class="${r.uid === ON.uid ? 'me' : ''}"><span class="rk">${i + 1}</span>${M ? M.rankAvatar(r.i) : ''}<span class="rn">${esc(r.n)}</span><b class="num">${fmt(r.t)}</b></li>`).join('')}</ol>` : `<p class="rmsg sm">${esc(t('d.rankNone', { d: t('d.' + k) }))}</p>`; }
  catch (e) { if ($('#dRk') === el) el.innerHTML = `<p class="rmsg sm">${esc(t('rk.err'))}</p>`; }
}
function renderRecords(box) {
  box = box || $('#recP'); if (!box) return;
  const tot = totalStars(), cl = clearedSet(), days = Object.keys(DD.days).length, max = nStages() * 3;
  const ring = (v, m) => `<svg class="bigring" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="v" cx="22" cy="22" r="19" style="stroke-dasharray:${(v / m * 119.4).toFixed(1)} 119.4"/></svg>`;
  const tile = (n, l, extra = '') => `<div class="rtile card">${extra}<b class="num">${n}</b><small>${esc(l)}</small></div>`;
  const A = achList();
  box.innerHTML = `<div class="rtiles">${tile(tot, t('r.stars'), ring(tot, max))}${tile(cl + '<small>/' + nStages() + '</small>', t('r.cleared'))}${tile(days, t('r.days'))}${tile(DD.best || DD.streak || 0, t('r.best'))}${tile(DB.hints, t('r.hints'))}</div>
    <div class="card rbars"><div class="dch"><b>${esc(t('r.levels'))}</b></div><div class="bars">${STAGES.levels.map((L, l) => { const s = starsIn(l); return `<span class="bar${levelOpen(l) ? '' : ' lock'}" title="${esc(LVW())} ${l + 1} ★${s}"><i style="height:${(s / (L.s.length * 3) * 100).toFixed(1)}%"></i><em>${l + 1}</em></span>`; }).join('')}</div></div>
    <div class="card rach"><div class="dch"><b>${esc(t('a.title'))}</b><span class="num">${A.filter(a => a.done).length}/${A.length}</span></div>
      ${pendingAch().length ? `<button type="button" class="claimbar" id="recClaim">${COIN}<span>${esc(t('a.claimN', { n: pendingAch().length }))}</span><b>${esc(t('a.claimAll'))}</b></button>` : ''}
      <div class="rachg">${ACH_GROUPS.map(([k, gs]) => { const L = A.filter(a => gs.includes(a.g)); return `<button type="button" class="rach1" data-k="${k}"><span class="rachn">${esc(t('at.' + k))}<small class="num">${L.filter(a => a.done).length}/${L.length}</small></span><span class="rachm">${L.map(a => medal(a)).join('')}</span></button>`; }).join('')}</div></div>`;
  box.querySelectorAll('.rach1').forEach(b => b.onclick = () => openAch(b.dataset.k));
  const rc = box.querySelector('#recClaim'); if (rc) rc.onclick = () => { claimAch(pendingAch().map(a => a.id), rc); renderRecords(box); renderProfile(); };
}
// the hero's live board: a ghost player solves the next stage by itself — taps the sprout, the field opens, flags go up one by one,
// then the clear wave; it rests after a few rounds (silent; it never plays while the home is hidden)
let demoB = null, demoRun = 0, demoLoops = 0;
function startDemo(J) {
  const cv = $('#heroDemo'); if (!cv) return;
  if (!demoB) demoB = HB.create(cv, { mini: true, readOnly: true, noRot: false, topGap: () => { const g = $('#heroTag'); return g && g.textContent ? g.offsetTop + g.offsetHeight + 8 : 0; }, sound: null, haptics: () => false, onDone: () => { const id = demoRun; setTimeout(() => { if (id !== demoRun) return; demoB.reset(); setTimeout(() => { if (id === demoRun) demoLoop(id); }, 900); }, 1700); } });
  demoB.setSkin(pal());
  const id = ++demoRun; demoLoops = 0;
  requestAnimationFrame(() => { demoB.load(pz(J)); setTimeout(() => { if (id === demoRun) demoLoop(id); }, 800); });
}
function demoLoop(id) {
  if (id !== demoRun || !demoB || !demoB.puzzle) return;
  const alive = () => id === demoRun && document.body.dataset.screen === 'home' && curTab === 'daily' && !document.hidden;
  if (!alive() || demoLoops++ >= 3) return;
  const P = demoB.puzzle;
  demoB.act('open', P.s);
  const next = () => {
    if (!alive() || !demoB.puzzle || demoB.cleared) return;
    const st = demoB.state, K = HE.knowFrom(P, st.open); for (let i = 0; i < P.N; i++) if (st.flag[i]) K[i] = 2;
    const s = P.v ? MinesVariant.step(P, K) : HE.step(P, K); if (!s) return;
    const acts = s.mines.filter(i => !st.flag[i]).map(i => ['flag', i]).concat(s.safe.filter(i => !st.open[i]).map(i => ['open', i]));
    let k = 0; const go = () => { if (!alive() || demoB.cleared) return; if (k >= acts.length) { setTimeout(next, 260); return; } const [a, i] = acts[k++]; if (a === 'open' && demoB.state.open[i]) { go(); return; } demoB.act(a, i); setTimeout(go, a === 'flag' ? 210 : 300); };
    go();
  };
  setTimeout(next, 900);
}

// ---------------------------------------------------------------- level (a stage map: the tiles joined by one stroke, inked as far as cleared)
let curLevel = 0;
const stPool = [];
function openLevel(l) {
  curLevel = l; show('level');
  const L = STAGES.levels[l];
  $('#lvTitle').innerHTML = `<small>${esc(LVW())} ${l + 1} · ${clearedIn(l)}/${L.s.length} · ★ ${starsIn(l)}/${L.s.length * 3}</small><b>${esc(lvName(l))}</b>`;
  { const k = lvTech(L), r = lvRule(L); $('#lvInfo').innerHTML = (r ? `<button type="button" class="rtag vr ${r}" id="lvRule">${RULE_IC[r]}${esc(t('vr.' + r))}</button>` : '') + `<span class="rtag t${k}">${TECH_IC[k]}${esc(t('tech.' + k))}</span><span class="rtag sz">${MUSH_IC}${lvRange(L)}</span>`;
    const rb = $('#lvRule'); if (rb) rb.onclick = () => ruleCard(r); }
  let nextS = L.s.findIndex((_, s) => !rec(l, s));
  const g = $('#stGrid'); g.innerHTML = L.s.map((J, s) => { const r = rec(l, s), open = stageOpen(l, s);
    return `<button class="stt${r ? ' done' : ''}${open ? '' : ' lock'}${s === nextS ? ' next' : ''}" data-s="${s}" style="--i:${s}"><i class="stcv"></i><span class="sno">${s + 1}</span><span class="sst">${r ? '★'.repeat(r.s) + '<em>' + '★'.repeat(3 - r.s) + '</em>' : ''}</span>${r && r.t ? `<span class="stm">${fmt(r.t)}</span>` : ''}</button>`; }).join('');
  // (2026-12-06 独立レビュー2「キャンバスの作り直し」) the tiles' canvases are kept and used again (one per place, for every chapter):
  // opening chapters one after another makes no new canvas, and a canvas already showing the same board at the same size is not redrawn
  $$('#stGrid .stt').forEach(b => { const s = +b.dataset.s, cv = stPool[s] || (stPool[s] = document.createElement('canvas')); b.querySelector('.stcv').replaceWith(cv); });
  $$('#stGrid .stt').forEach(b => { b.onclick = () => { const s = +b.dataset.s; if (!stageOpen(l, s)) { toastHome(t('h.slock'), b); return; } play(l, s); }; });
  snake();
  requestAnimationFrame(() => { const ps = JSON.stringify(pal()) + ':' + (DB.theme || '') + ':' + (window.devicePixelRatio || 1);
    $$('#stGrid .stt').forEach(b => { const s = +b.dataset.s, cv = b.querySelector('canvas'), r = cv.getBoundingClientRect(), k = [DB.set, l, s, rec(l, s) ? 1 : 0, ps, Math.round(r.width), Math.round(r.height)].join(':');
      if (cv._k === k) return; cv._k = k; HB.thumb(cv, pz(L.s[s]), pal(), { open: rec(l, s) ? 1 : 0 }); }); drawMap(l); toNext(); });
}
// rows snake (left→right, then right→left) so the stroke through the tiles runs along a row and turns down at its end, instead of
// cutting back across the map; the reading order (the numbers, the tab order) stays 1, 2, 3 …
function snake() {
  const g = $('#stGrid'); if (!g) return; const tiles = $$('#stGrid .stt'); if (!tiles.length) return;
  const cols = Math.max(1, getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length);
  tiles.forEach((b, i) => { const r = Math.floor(i / cols), c = i % cols; b.style.gridRow = r + 1; b.style.gridColumn = (r % 2 ? cols - c : c + 1); });
}
// the next stage to play: in view when the map opens (50 tiles run far below the fold on a phone)
function toNext() { const n = $('#stGrid .stt.next'); if (!n) return; const r = n.getBoundingClientRect(); if (r.bottom > innerHeight - 24 || r.top < 0) window.scrollTo(0, Math.max(0, scrollY + r.top - (innerHeight - r.height) / 2)); }
function drawMap(l, recs) {
  // one smooth stroke through the tile centres in order (rows snake left→right, right→left); inked to the last cleared stage
  const map = $('#stMap'), svg = $('#stPath'), tiles = $$('#stGrid .stt'); if (!map || !tiles.length) return;
  // (2026-12-08) in the map's own CSS px: on a big PC window the stage list is zoomed (shared/pcscale.js) and getBoundingClientRect reads the zoomed size
  const z = window.PCZ ? PCZ.of(map) : 1, R1 = map.getBoundingClientRect(), R0 = { left: R1.left, top: R1.top, width: R1.width / z, height: R1.height / z }, C = tiles.map(b => { const r = b.getBoundingClientRect(); return [(r.left - R0.left + r.width / 2) / z, (r.top - R0.top + r.height / 2) / z]; });
  svg.setAttribute('viewBox', `0 0 ${R0.width} ${R0.height}`); svg.style.width = R0.width + 'px'; svg.style.height = R0.height + 'px';
  let d = `M${C[0][0]} ${C[0][1]}`; for (let i = 1; i < C.length; i++) { const a = C[i - 1], b = C[i]; if (Math.abs(a[1] - b[1]) < 4) d += ` L${b[0]} ${b[1]}`; else { const my = (a[1] + b[1]) / 2; d += ` C${a[0]} ${my} ${b[0]} ${my} ${b[0]} ${b[1]}`; } }
  let k = -1; (recs || STAGES.levels[l].s.map((_, s) => rec(l, s))).forEach((r, s) => { if (r) k = s; });
  svg.innerHTML = `<path class="base" d="${d}"/><path class="ink" d="${d}" pathLength="${C.length - 1}" style="--to:${C.length - 1 - Math.max(0, k)}"/>`;
  const ink = svg.querySelector('.ink'); ink.style.strokeDasharray = `${Math.max(0, k)} ${C.length}`; ink.style.strokeDashoffset = Math.max(0, k);
  requestAnimationFrame(() => { ink.style.transition = 'stroke-dashoffset 1.1s cubic-bezier(.5,0,.2,1)'; ink.style.strokeDashoffset = 0; });
  svg.classList.toggle('none', k < 1);
}
onRealResize(() => { if (document.body.dataset.screen === 'level') { snake(); drawMap(curLevel); } if (document.body.dataset.screen === 'home') setTab(curTab, true); });


// ---------------------------------------------------------------- タイムアタック (time attack)
// three sizes; each try is a fresh board (a random seed, still solvable by reasoning alone). Best time, tries and wins are kept in
// DB.ta; the best times go to a ranking per size (mines/ta/<k>). No stars here; coins for a win (M.taCoins).
const TA_K = ['s', 'm', 'l2'], TA_H = ['hs', 'hm', 'hl'];   // the classic squares, the hive (2026-12-05)
const TA_COL = { s: ['#bfe8c8', '#4f9d6b'], m: ['#bcdcf2', '#4a83b5'], l: ['#f2d6b0', '#b9783f'], l2: ['#f2d6b0', '#b9783f'], hs: ['#ffe9a8', '#d99a1c'], hm: ['#ffd9a0', '#d07a1a'], hl: ['#f6c98a', '#b0601a'] };
function renderTA() {
  const sec = $('#taSec'); if (!sec) return;
  sec.innerHTML = `<div class="card vpanel tapanel"><div class="vhead"><h2><svg class="hic" viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4.5l3 2M9.5 3h5M18.5 6.5l1.5-1.5"/></svg>${esc(t('ta.title'))}</h2><span class="vsub">${esc(t('ta.sub'))}</span></div>
    ${[['hive', TA_H], ['classic', TA_K]].map(([fam, ks]) => `<h3 class="tafam">${SET_IC[fam]}<span>${esc(t('set.' + fam))}</span></h3><div class="tagrid">${ks.map((k, i) => { const D = HE.TA[k], R = DB.ta[k] || {}, c = TA_COL[k];
      return `<button type="button" class="tacard" data-k="${k}" style="--v1:${c[0]};--v2:${c[1]};--i:${i}"><span class="tapic"><canvas></canvas></span>
        <span class="tatx"><b class="vnm">${esc(t('ta.' + k))}</b><span class="vds">${D.g ? esc(t('h.hsize', { c: D.w * D.h - HE.geom(D.g, D.w, D.h).voids, n: D.n })) : `${D.w}×${D.h} · ${MUSH_IC}${D.n}`}</span>
        <span class="tabest"><small>${esc(t('c.best'))}</small><b class="num">${R.b ? fmt(R.b) : '—'}</b></span><span class="tameta num">${esc(t('ta.wins', { w: R.w || 0, n: R.n || 0 }))}</span></span>
        <span class="tago">${esc(t('ta.go'))} ▶</span></button>`; }).join('')}</div>`).join('')}
    <div class="tafoot"><button type="button" class="btn ghost sm" id="taRank">${esc(t('rk.title'))}</button><p class="anote">${esc(t('ta.note'))}</p></div></div>`;
  $$('#taSec .tacard').forEach(b => { b.onclick = () => playTA(b.dataset.k); });
  $('#taRank').onclick = () => openRank('ta-hs');
  requestAnimationFrame(() => $$('#taSec .tacard').forEach(b => { const k = b.dataset.k, P = HE.timeAttack(k, 4242 + TA_K.concat(TA_H).indexOf(k)); if (P) HB.thumb(b.querySelector('canvas'), P, pal(), { open: .55 }); }));
}
function playTA(k) {
  const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, P = HE.timeAttack(k, seed);
  if (!P) { toastHome('…'); return; }
  const r = HE.solveFrom(P); P.tm = Math.round(HE.parTime(P, r) / 100);
  DB.ta[k] = DB.ta[k] || { b: 0, n: 0, w: 0 }; DB.ta[k].n++; save();
  G = { mode: 'ta', tier: k, P, acc: 0, running: false, hintUsed: 0, dead: 0, undos: 0, done: false, par: 0 };
  setupPlay(P, [t('ta.' + k), P.hex ? String(P.N - P.voids) : P.w + '×' + P.h, t('ta.short'), t(P.hex ? 'h.cells' : 'ta.size')]);
}

// ---------------------------------------------------------------- レッスン (the techniques: rules.js holds the lessons)
function renderLessons() {
  const sec = $('#lesSec'); if (!sec || !window.MinesRules) return;
  sec.innerHTML = MinesRules.listHtml(DB.les);
  MinesRules.wireList(sec, id => MinesRules.lesson(id));
}
window.__minesLessonDone = id => { if (!DB.les[id]) { DB.les[id] = 1; save(); } if (curTab === 'les' && document.body.dataset.screen === 'home') renderLessons(); };

// ---------------------------------------------------------------- play
let board = null, G = null;   // G: { mode: 'stage'|'daily'|'ta', l, s, tier, P, t0, acc, running, hintUsed, dead, done }
let timerI = 0;
function ensureBoard() {
  if (board) return board;
  board = HB.create($('#board'), {
    sound: SND, haptics: () => DB.vib, longPress: () => DB.lp || 340, maxCs: () => PCW.matches ? PC_CS : 0, fill: () => PCW.matches, onLayout: () => alignCtl(),
    onStart: () => { if (G && !G.running && !G.done) startTimer(); hideTip(); },
    onWrongStart: () => tip(t('g.startHere'), 2400),
    onChange: ev => { if (!G) return; if (ev.type === 'chordNo') tip(t('g.chordNo'), 2200); updCtl(); saveCur(); },
    onBoom: () => { if (!G || G.done) return; G.dead++; stopTimer(); failCard(); },
    onDone: () => { if (G && board && board.puzzle === G.bp) cleared(); },
  });
  board.setSkin(pal());
  return board;
}
// the clock runs from the first tap (the start sprout): before it there is nothing to read. It stops while the page is hidden, on
// the pause button, while a card is over the board and after a mushroom went off (until one step back)
function startTimer() { if (!G) return; G.running = true; G.held = false; G.t0 = performance.now(); clearInterval(timerI); timerI = setInterval(tick, 100); tick(); }
function stopTimer() { if (G && G.running) { G.acc += performance.now() - G.t0; G.running = false; } if (G) G.held = false; clearInterval(timerI); timerI = 0; }
const elapsed = () => G ? G.acc + (G.running ? performance.now() - G.t0 : 0) + (G.pen || 0) : 0;
function tick() {
  if (G && !G.done && document.body.dataset.screen === 'play') { const card = !$('#mw').hidden, now = performance.now();
    if (card && G.running) { G.acc += now - G.t0; G.running = false; G.held = true; } else if (!card && G.held) { G.held = false; G.running = true; G.t0 = now; } }
  const e = $('#pTime'), ms = elapsed(); if (e) e.textContent = fmt(ms).replace(/\.\d$/, '');
  const p = $('#pPar'); if (p && G) p.classList.toggle('over', G.par > 0 && ms > G.par);
  const p2 = $('#pPar2'); if (p2 && G) { p2.classList.toggle('over', G.par > 0 && ms > G.par); const m = $('#pParM'); if (m) m.style.setProperty('--f', G.par > 0 ? Math.max(0, 1 - ms / G.par).toFixed(3) : 0); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAuto(); if (!G || G.done) return; if (document.hidden) { if (G.running || G.held) { stopTimer(); G.autoPaused = true; } } else if (G.autoPaused && document.body.dataset.screen === 'play' && !G.paused && board && board.started && !board.dead) { G.autoPaused = false; startTimer(); } });
function updCtl() {
  const st = board && board.state;
  $('#cReset').disabled = !st || !st.opened;
  $('#hintN').textContent = G && G.mode !== 'stage' ? '+15s' : DB.hints;
  $('#cHint').classList.toggle('empty', G && G.mode === 'stage' && DB.hints <= 0);
  const fl = $('#cFlag'), on = !!(board && board.flagMode); fl.classList.toggle('on', on); fl.setAttribute('aria-pressed', on);
  const ml = $('#mLeft'); if (ml && board && board.puzzle) { let f = 0; for (let i = 0; i < board.puzzle.N; i++) f += board.state.flag[i]; ml.textContent = board.puzzle.n - f; }
}
let tipT = 0;
function tip(s, ms = 2600, nec) { const e = $('#pToast'); if (nec) e.innerHTML = NECTA_FACE + `<span>${esc(s)}</span>`; else e.textContent = s; e.classList.toggle('nec', !!nec); e.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => e.classList.remove('on'), ms); }
function hideTip() { $('#pToast').classList.remove('on'); }
// the mushrooms left (the count minus your flags) sit in the top bar beside CHAPTER · STAGE, and the ★3 time under the clock
// (nothing over the board: the biggest boards get every pixel on a phone)
function showPal() {
  const ic = $('#play .pmic'); if (ic && !ic.innerHTML) ic.innerHTML = MUSH_IC;
  const ml = $('#mLeft'); if (ml) ml.textContent = G.P.n;
  const pp = $('#pPar'); if (pp) { pp.textContent = G.mode === 'stage' && G.par ? '★★★ ' + fmt(G.par) : ''; pp.title = t('c.par'); pp.classList.remove('over'); }
}
// 上の帯の値を1行に収める（2026-12-07 ユーザー「ひとふでででむずかしいが折り返し」）：入らなければ ラベルの字間を詰め → 区切りの間を
// 10px に → 値の文字を同じ割合で（いちばん大きい値が 14px になるまで）。文字が変わったとき・幅が変わったとき・フォントが来たときに測り直す。
function fitBar() {
  const pi = document.querySelector('#play .pinfo'); if (!pi || !pi.offsetParent) return;
  const bs = [...pi.querySelectorAll(':scope > div > b')], sm = [...pi.querySelectorAll(':scope > div > small')];
  bs.forEach(e => { e.style.fontSize = ''; }); sm.forEach(e => { e.style.letterSpacing = ''; }); pi.style.gap = '';
  const kids = [...pi.children].filter(k => k.getClientRects().length), room = () => pi.clientWidth;
  const col = getComputedStyle(pi).flexDirection === 'column', w = k => Math.max(k.scrollWidth, k.offsetWidth);   // (sideways phone: a column)
  const need = () => col ? Math.max(...kids.map(w)) : kids.reduce((s, k) => s + w(k), 0) + (parseFloat(getComputedStyle(pi).columnGap) || 0) * (kids.length - 1);
  if (need() <= room() + 1.5) return;   // (1.5: widths are rounded — a bar as wide as its words, PC 上下, must not shrink by rounding)
  if (sm.some(e => e.scrollWidth > (e.nextElementSibling ? e.nextElementSibling.scrollWidth : 0))) sm.forEach(e => { e.style.letterSpacing = '.04em'; });
  if (need() > room() + 1.5 && (parseFloat(getComputedStyle(pi).columnGap) || 0) > 10) pi.style.gap = '10px';
  const f0 = bs.map(e => parseFloat(getComputedStyle(e).fontSize)), top = Math.max(0, ...f0);
  for (let k = 1; need() > room() + 1.5 && top * k > 14; ) { k -= .04; bs.forEach((e, i) => { e.style.fontSize = Math.max(12, f0[i] * k).toFixed(1) + 'px'; }); }
}
{ let fbR = 0; const fbQ = () => { if (!fbR) fbR = requestAnimationFrame(() => { fbR = 0; fitBar(); }); };
  const pi = document.querySelector('#play .pinfo'); if (pi) new MutationObserver(fbQ).observe(pi, { childList: true, subtree: true, characterData: true });
  addEventListener('resize', fbQ); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fbQ);
  const pl = document.getElementById('play'); if (pl) new MutationObserver(fbQ).observe(pl, { attributes: true, attributeFilter: ['hidden'] }); }
function setupPlay(P, head) {
  if (!$('#clearOv').hidden) closeClear();   // (2026-12-05) a new board never keeps the last one's clear card over it
  $('#pauseOv').hidden = true; hideTip();   // nor the pause veil (paused, then ‹: the next board opened under it) or the last tip
  show('play'); ensureBoard(); closeFail();
  $('#play').dataset.pm = G.mode;   // (PC) today's puzzle / time attack: the date and the tier are in the card beside the bar, not in the bar
  $('#pLv').textContent = head[0]; $('#pSt').textContent = head[1];
  [$('#pLv'), $('#pSt')].forEach(e => e.parentNode.classList.toggle('plong', String(e.textContent).length > (/[\u3000-\u9fff]/.test(e.textContent) ? 4 : 5)));   // (PC) a word, not a number: a smaller size
  $('#pLvL').textContent = head[2] || LVW(); $('#pStL').textContent = head[3] || 'STAGE';
  board.setSkin(pal()); board.flagMode = false;
  G.bp = P; showPal();
  sideInfo(); pcFit();
  requestAnimationFrame(() => { if (G && G.bp === P) { const st = restoreCur(P); pcFit(); board.load(P, st || undefined); if (st && st.opened) startTimer(); } updCtl(); tick(); });
  $('#pTime').textContent = '0:00';
  // a technique met for the first time (stages): a card that explains it, with its lesson
  const k = P.k || 1;
  // (2026-12-07: a course's first chapter is open from the start) the techniques up to this one that were skipped are explained with it
  const vr = (G.mode === 'stage' || G.mode === 'daily') && G.P.v;   // (a rule first met on today's board: its card too)
  if (vr && !DB.vseen[vr]) { DB.vseen[vr] = 1; save(); setTimeout(() => ruleCard(vr, true), 380); return; }
  const ks = []; if (G.mode === 'stage' && !vr) for (let j = 2; j <= k; j++) if (!DB.seenTech[j] && !STAGES.levels.some((L, i) => L.s.some((J, s) => rec(i, s) && (J.k || 1) >= j))) ks.push(j);
  if (ks.length) { ks.forEach(j => { DB.seenTech[j] = 1; }); save(); setTimeout(() => techCard(ks), 380); }
  else if (G.mode === 'stage' && G.l === 0 && G.s < 2) setTimeout(() => tip(t('g.first'), 4200), 500);
}
// ---------------------------------------------------------------- PC play layout (2026-12-05 ユーザー「PCで盤・文字が小さすぎる」、
// 橋をかけろ PR #5034 と同じ型): the common header stays on top (its buttons work during play), under it one centred row — the left
// column (the bar: ‹, CHAPTER · STAGE · mushrooms left, the clock, pause; and an information card: the ★★★ target as a bar that empties,
// the chapter, its technique, the chapter's progress), the board as large as the window allows, the right column (the controls with
// their names and keys, the rules). app.css "PC play". Phones and tablets keep their bars (.pleft is display:contents there).
const PCW = matchMedia('(min-width:1000px) and (min-height:560px)');
// the largest cell on PC (css px; a hex cell up to 2/√3 of it), in proportion to the window: 12% of its shorter side, 96〜220 px
// (2026-12-05 ユーザー「盤面のサイズを大きくできるはず」: a fixed 112 kept a 7×7 comb at 129 px on a 1820×1870 window)
let PC_CS = 112; const pcCap = () => (PC_CS = Math.round(Math.max(96, Math.min(220, Math.min(innerWidth, innerHeight) * .12))));
// the common header's height (--topH): PC and tablets keep it fixed on every screen (app.css, 2026-12-05 「共通ヘッダーは常に出ているように」)
const HDRW = matchMedia('(min-width:761px) and (min-height:500px)');
function pcFit() { const top = $('#home .top'); if ((PCW.matches || HDRW.matches) && top && top.offsetHeight) document.body.style.setProperty('--topH', top.offsetHeight + 'px'); pcLayout(); }
// ---- PC: the bands beside the board (左右) or above and under it (上下), whichever gives the bigger cells (2026-12-05 ユーザー「PCでは
// ブラウザサイズによってUIを盤の上下に回して盤を大きく表示したい」). Both layouts are worked out from this board's own shape (board.js fitFor:
// the comb's bounding box, the same rules as the board's layout) and 上下 is taken when its cells are bigger. (2026-12-05 ユーザー「こうやって
// 長くしてくれと言ってるわけではない」) the frame is cut to the board — the board and a fixed margin, never stretched — and the bands are as
// tall as what they hold. 左右: the columns stand at the top of the area, at fixed places, the frame's top on their tops; 上下: the bar,
// the frame and the controls share their left and right edges (a column at least 720 px wide), the three in the middle of the window.
let PCV = false;
function pcLayout() {
  const pl = $('#play'), P = G && G.bp;
  if (!pl) return;
  if (!PCW.matches || !P) { if (PCV) { PCV = false; document.body.classList.remove('pv', 'pvn'); } ['--fw', '--fhh', '--tb', '--bb', '--colw'].forEach(k => pl.style.removeProperty(k)); return; }
  const W = Math.min(1880, document.documentElement.clientWidth), H = innerHeight, vw = innerWidth / 100, cl = (a, v, b) => Math.max(a, Math.min(b, v));
  const topH = parseFloat(document.body.style.getPropertyValue('--topH')) || 60, padT = topH + 16, padB = 20, px = cl(20, 2 * vw, 40);
  const side = cl(230, 15.5 * vw, 310), gap = cl(16, 1.6 * vw, 28), rg = 16;
  // (2026-12-07 ユーザー「ステージステータスが文字が大きすぎ」) the top band as low as すうじループ・ひとふでラインの帯 (62px) — 64〜72px; the controls keep their height
  const tb = Math.round(cl(64, Math.min(innerWidth, H) * .05, 72)), bb = Math.round(cl(76, Math.min(innerWidth, H) * .09, 96)) - 8;
  const ahH = Math.floor(H - padT - padB), awH = Math.floor(W - 2 * px - 2 * side - 2 * gap);
  const ahV = Math.floor(H - padT - padB - tb - bb - 2 * rg), awV = Math.floor(W - 2 * px);
  pcCap(); const fH = HB.fitFor(P, awH, ahH, PC_CS), fV = HB.fitFor(P, awV, ahV, PC_CS);
  // 上下 when its cells are bigger; on a window about as tall as wide (height ≥ 0.9 × width) also when they are nearly as big (≥ 97%)
  const v = ahV > 240 && (fV.cs > fH.cs * 1.01 || (H >= innerWidth * .9 && fV.cs >= fH.cs * .97)), f = v ? fV : fH;
  const bw = Math.min(v ? awV : awH, f.w), bh = Math.min(v ? ahV : ahH, f.h), colw = v ? Math.max(bw, Math.min(720, awV)) : bw;
  PCV = v; document.body.classList.toggle('pv', v); document.body.classList.toggle('pvn', v && colw < 1150);   // 上下 on a narrow column: the bar alone (the info strip would cut its words)
  pl.style.setProperty('--fw', colw + 'px'); pl.style.setProperty('--fhh', bh + 'px');
  pl.style.setProperty('--tb', tb + 'px'); pl.style.setProperty('--bb', bb + 'px');
  pcLayout.last = { v, cH: { cs: Math.round(fH.cs) }, cV: { cs: Math.round(fV.cs) }, bw: colw, bh, tb, bb };
}
addEventListener('resize', () => { clearTimeout(pcFit.t); pcFit.t = setTimeout(() => { pcFit(); if (document.body.dataset.screen === 'play' && board) board.resize(); }, 60); });
addEventListener('DOMContentLoaded', () => { pcFit(); if (window.ResizeObserver) { const t = $('#home .top'); if (t) new ResizeObserver(() => pcFit()).observe(t); } });
HDRW.addEventListener && HDRW.addEventListener('change', () => { pcFit(); if (board) setTimeout(() => board.resize(), 30); });
PCW.addEventListener && PCW.addEventListener('change', () => { pcFit(); sideInfo(); if (board) setTimeout(() => board.resize(), 30); });
window.MinesPcLayout = () => pcLayout.last;   // (checks) the last layout choice and both sizes
// (quality-bar 2026-12-05「ボタン帯が盤より細く浮く」の再発防止) phones and tablets: the control tray takes exactly the board frame's width and
// edges (the board, not the screen, decides the column); PC keeps its right-hand column
function alignCtl() {
  const c = $('#play .pctl'); if (!c || !board) return;
  if (PCW.matches) { c.style.width = c.style.marginLeft = c.style.marginRight = ''; const f = board.frame(); if (f) $('#play').style.setProperty('--fh', Math.round(f.h) + 'px'); return; }   // the side columns as tall as the board frame (their tops on its top edge)
  const f = board.frame(), host = $('#pBoardWrap').getBoundingClientRect(), pl = $('#play').getBoundingClientRect(); if (!f || !host.width) return;
  const land = matchMedia('(max-height:500px) and (orientation:landscape)').matches; if (land) { c.style.width = c.style.marginLeft = c.style.marginRight = ''; return; }
  // (2026-12-05 独立レビュー7) phones: the tray keeps the screen's width (its edges no longer move with each board's frame); tablets follow the frame
  if (matchMedia('(max-width:760px)').matches) { c.style.width = c.style.marginLeft = c.style.marginRight = ''; return; }
  c.style.width = Math.round(f.w) + 'px'; c.style.marginLeft = Math.round(host.left - pl.left + f.x) + 'px'; c.style.marginRight = '0';
}
function sideInfo() {
  const el = $('#pSide'); if (!el || !G) return;
  let h = '';
  if (G.mode === 'stage') {
    const L = STAGES.levels[G.l], n = L.s.length, k = lvTech(L), g = GROUPS.find(x => x[0] === grpOf(L)) || GROUPS[0]; let cl = 0; for (let i = 0; i < n; i++) if (rec(G.l, i)) cl++;
    h += `<div class="psbox pshead"><small style="--tc:${g[1]}">${esc(LVW())} ${G.l + 1} · ${esc(grpName(grpOf(L)))}</small><b>${esc(lvName(G.l))}</b></div>`;
    if (G.par) h += `<div class="psbox"><small>${esc(t('c.par'))}</small><b class="num" id="pPar2">${fmt(G.par)}</b><span class="psm" id="pParM"><i></i></span></div>`;
    if (lvRule(L)) h += `<div class="psbox"><small>${esc(t('vr.this'))}</small><button type="button" class="pstech" data-vr="${L.r}"><span class="rcic vr ${L.r}">${RULE_IC[L.r]}</span><span>${esc(t('vr.' + L.r))}</span></button></div>`;
    h += `<div class="psbox"><small>${esc(t('lx.tech'))}</small><button type="button" class="pstech" data-tk="${k}"><span class="rcic t${k}">${TECH_IC[k]}</span><span>${esc(t('tech.' + k))}</span></button></div>`;
    h += `<div class="psbox"><small>${esc(t('r.cleared'))}</small><b class="num">${cl}<small> / ${n}</small></b><span class="psm" style="--f:${(cl / n).toFixed(3)}"><i></i></span></div>`;
  } else if (G.mode === 'daily') h += `<div class="psbox pshead"><small>${esc(t('d.short'))} · ${esc(G.date.slice(5).replace('-', '/'))}</small><b>${esc(t('d.' + G.tier))}</b></div>${G.P.v ? `<div class="psbox"><small>${esc(t('set.var'))}</small><button type="button" class="pstech" data-vr="${G.P.v}"><span class="rcic vr ${G.P.v}">${RULE_IC[G.P.v]}</span><span>${esc(t('vr.' + G.P.v))}</span></button></div>` : ''}<div class="psbox"><small>${esc(t('ta.size'))}</small><b>${esc(G.P.hex ? t('h.hsize', { c: G.P.N - G.P.voids, n: G.P.n }) : t('h.size', { w: G.P.w, h: G.P.h, n: G.P.n }))}</b></div>`;
  else if (G.mode === 'ta') h += `<div class="psbox pshead"><small>${esc(t('ta.short'))}</small><b>${esc(t('ta.' + G.tier))}</b></div><div class="psbox"><small>${esc(t('ta.size'))}</small><b>${esc(G.P.hex ? t('h.hsize', { c: G.P.N - G.P.voids, n: G.P.n }) : t('h.size', { w: G.P.w, h: G.P.h, n: G.P.n }))}</b></div>`;
  el.innerHTML = h;
  el.querySelectorAll('[data-vr]').forEach(b => { b.onclick = () => ruleCard(b.dataset.vr); });
  el.querySelectorAll('[data-tk]').forEach(b => { b.onclick = () => { if (window.MinesRules) MinesRules.lesson(MinesRules.firstOfTech(+b.dataset.tk)); }; });
}
function play(l, s) {
  const J = STAGES.levels[l].s[s], P = pz(J);
  G = { mode: 'stage', set: DB.set, l, s, par: parOf(J), P, acc: 0, running: false, hintUsed: 0, dead: 0, done: false };
  if (DB.set === 'classic') DB.last = [l, s]; else if (DB.set === 'var') DB.lastV = [l, s]; else DB.lastH = [l, s]; save();
  setupPlay(P, [l + 1, s + 1]);
}
function playDaily(k) {
  const d = today(), key = d + ':' + k;
  const P0 = dailyKnown(d, k);
  if (!P0) { toastHome('…'); dailyGet(d, k, Q => { if (Q && document.body.dataset.screen === 'home') playDaily(k); }); return; }
  const P = P0;
  G = { mode: 'daily', tier: k, date: d, P, acc: 0, running: false, hintUsed: 0, dead: 0, done: false, pen: 0 };
  setupPlay(P, [d.slice(5).replace('-', '/'), t('d.' + k), t('d.short'), t('d.tier')]);
}
// a board left half-way (back to the list or home, a swipe, the browser's back) is kept: coming back to the same board puts the opened
// cells, the flags and the time back (one at a time; cleared when the board is solved). Time attack boards are not kept.
// the key names the board's data too (stages.json v3 2026-12-04, the daily generator GEN_V): a game in progress on an old board is not put on a new one
const curKey = () => G ? (G.mode === 'daily' ? 'd' + HE.GEN_V + ':' + G.date + ':' + G.tier + (G.P.v ? ':' + G.P.v : '') : G.mode === 'ta' ? '' : (G.set === 'classic' ? 's3:' : G.set === 'var' ? 'v' + VAR_V + ':' : 'h1:') + (kOf(G.l) - 1) + '-' + G.s) : '';
const bits = a => { let s = ''; for (let i = 0; i < a.length; i += 5) { let v = 0; for (let k = 0; k < 5; k++) v |= (a[i + k] ? 1 : 0) << k; s += v.toString(32); } return s; };
const unbits = (s, n) => { const a = new Uint8Array(n); for (let i = 0; i < s.length; i++) { const v = parseInt(s[i], 32); for (let k = 0; k < 5; k++) if (i * 5 + k < n) a[i * 5 + k] = (v >> k) & 1; } return a; };
function saveCur() {
  if (!G || G.done || !board || board.puzzle !== G.bp || !curKey()) return;
  const st = board.state; if (!st || !st.opened || board.dead) { if (DB.cur && DB.cur.k === curKey() && (!st || !st.opened)) { DB.cur = null; save(); } return; }
  DB.cur = { k: curKey(), hv: HIVE_V, cv: CLASSIC_V, o: bits(st.open), f: bits(st.flag), ms: Math.round(elapsed() - (G.pen || 0)), h: G.hintUsed, d: G.dead }; save();
}
function restoreCur(P) {
  const c = DB.cur; if (!c || c.k !== curKey()) return null;
  if (G && G.mode === 'stage' && DB.set === 'hive' && (c.hv || 2) !== HIVE_V) return null;
  if (G && G.mode === 'stage' && DB.set === 'classic' && (c.cv || 3) !== CLASSIC_V) return null;   // a board of the hive half-way before its boards were made again
  try { const st = HE.newState(P), o = unbits(c.o, P.N), f = unbits(c.f, P.N); for (let i = 0; i < P.N; i++) { if (o[i]) { if (P.mines[i]) return null; if (!st.open[i]) { st.open[i] = 1; st.opened++; } }   /* (2026-12-06) a hive board's voids are open already in a new state: counted twice, a resumed board cleared 12〜30 cells early */ if (f[i] && !o[i]) st.flag[i] = 1; } G.acc = c.ms || 0; G.hintUsed = c.h || 0; G.dead = c.d || 0; return st; } catch (e) { return null; }
}
function techCard(ks) {
  ks = [].concat(ks); const k = ks[0];
  openModal(`<div class="rcard tcc">${ks.map(k => `<div class="rc1"><div class="rcic t${k}">${TECH_IC[k]}</div><div><small class="rcnew">${esc(t('lx.new'))}</small><b>${esc(t('tech.' + k))}</b><em class="tcgist">${esc(t('tech.' + k + '.s'))}</em><p>${esc(t('tech.' + k + '.l'))}</p></div></div>`).join('')}
    <div class="mact"><button class="btn ghost" id="rcRules">${esc(t('les.open'))}</button><button class="btn go" id="rcOk">${esc(t('ok'))}</button></div></div>`, 'tcm');
  $('#rcOk').onclick = closeModal; $('#rcRules').onclick = () => { closeModal(); if (window.MinesRules) MinesRules.lesson(MinesRules.firstOfTech(k)); };
}
// (変わり種) a rule's card: what its special cell counts, with a small picture of the cells it counts (the first board of the rule
// opens with it; the rule's tag in the list and beside the board open it again)
// つながり・ばらばら: two small flowers of cells side by side — a 3 whose bees sit in one run, a 3 whose bees are all apart
function shapeSvg() {
  const R = 13, S3 = Math.sqrt(3), at = (x, y) => [16 + (x + (y & 1) * .5) * S3 * R, 16 + y * 1.5 * R], f = v => v.toFixed(1);
  const hex = (x, y, rr) => { const [px, py] = at(x, y); return Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 3 * k - Math.PI / 2; return f(px + rr * Math.cos(a)) + ',' + f(py + rr * Math.sin(a)); }).join(' '); };
  let h = '';
  [[1, 'c', [[1, 0], [2, 0], [2, 1]]], [5, 'a', [[5, 0], [6, 1], [5, 2]]]].forEach(([cx, k, bees]) => {
    [[cx, 0], [cx + 1, 0], [cx + 1, 1], [cx + 1, 2], [cx, 2], [cx - 1, 1]].forEach(([x, y]) => { const [px, py] = at(x, y), b = bees.some(([a, c]) => a === x && c === y);
      h += `<polygon points="${hex(x, y, R * .93)}" class="${b ? 'cnt ' + k : 'cap'}"/>`;
      if (b) h += `<circle cx="${f(px)}" cy="${f(py)}" r="${R * .42}" class="bee"/><path d="M${f(px - R * .14)} ${f(py - R * .38)}v${R * .76}M${f(px + R * .14)} ${f(py - R * .38)}v${R * .76}" class="bst"/>`; });
    const [px, py] = at(cx, 1), by = py + R * .44, bx = R * .4;
    h += `<polygon points="${hex(cx, 1, R * .93)}" class="mid ${k}"/><text x="${f(px)}" y="${f(py + R * .08)}" class="n ${k}">3</text>`;
    if (k === 'c') h += `<path d="M${f(px - bx)} ${f(by)}h${f(bx * 2)}" class="sb"/>`;
    h += [-1, 0, 1].map(q => `<circle cx="${f(px + q * bx)}" cy="${f(by)}" r="${f(R * .135)}" class="sd ${k}"/>`).join('');
  });
  return `<svg class="vrpic shape" viewBox="0 0 ${Math.ceil(at(6, 1)[0] + R + 16)} ${Math.ceil(at(0, 2)[1] + R + 14)}" style="--ar:${(Math.ceil(at(6, 1)[0] + R + 16) / Math.ceil(at(0, 2)[1] + R + 14)).toFixed(3)}" aria-hidden="true">${h}</svg>`;
}
function ruleSvg(r) {
  if (r === 'shape') return shapeSvg();
  // a patch of the hive (pointy top, odd rows half a cell right): the special cell in the middle, the cells it counts tinted
  const W = 7, H = 5, cx = 3, cy = 2, R = 10, S3 = Math.sqrt(3), at = (x, y) => [14 + (x + (y & 1) * .5) * S3 * R, 14 + y * 1.5 * R];
  const id = (x, y) => y * W + x, nbr = (x, y) => (y & 1 ? [[1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [1, 1]] : [[1, 0], [-1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]]).map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H);
  // a straight line from a cell to the patch's edge (the ways in the engine's order: E, W, NW, NE, SW, SE)
  const walk = (x, y, k) => { const out = []; for (;;) { const o = (y & 1 ? [[1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [1, 1]] : [[1, 0], [-1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]])[k]; x += o[0]; y += o[1]; if (x < 0 || y < 0 || x >= W || y >= H) return out; out.push(id(x, y)); } };
  const cnt = new Set(), bees = new Set();
  if (r === 'far') { nbr(cx, cy).forEach(([a, b]) => { cnt.add(id(a, b)); nbr(a, b).forEach(([c, d]) => cnt.add(id(c, d))); }); cnt.delete(id(cx, cy)); [[1, 1], [4, 3], [5, 2], [0, 4]].forEach(([a, b]) => bees.add(id(a, b))); }
  else if (r === 'line') { for (let x = cx + 1; x < W; x++) cnt.add(id(x, cy)); [[5, 2], [2, 1], [4, 3]].forEach(([a, b]) => bees.add(id(a, b))); }
  else if (r === 'axis') { walk(cx, cy, 3).concat(walk(cx, cy, 4)).forEach(c => cnt.add(c)); [[4, 0], [2, 4], [4, 2], [1, 2]].forEach(([a, b]) => bees.add(id(a, b))); }
  else if (r === 'ring') { const n1 = new Set(nbr(cx, cy).map(([a, b]) => id(a, b))); n1.forEach(c => nbr(c % W, (c / W) | 0).forEach(([a, b]) => { if (!n1.has(id(a, b))) cnt.add(id(a, b)); })); cnt.delete(id(cx, cy)); [[2, 1], [5, 2], [1, 1], [0, 4]].forEach(([a, b]) => bees.add(id(a, b))); }
  else { nbr(cx, cy).forEach(([a, b]) => cnt.add(id(a, b))); [[2, 1], [4, 2]].forEach(([a, b]) => bees.add(id(a, b))); }
  const num = [...bees].filter(i => cnt.has(i)).length + (r === 'prank' ? 1 : 0);   // the bees it counts (a prank says one more)
  const hex = (x, y, rr) => { const [px, py] = at(x, y); return Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 3 * k - Math.PI / 2; return (px + rr * Math.cos(a)).toFixed(1) + ',' + (py + rr * Math.sin(a)).toFixed(1); }).join(' '); };
  let h = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = id(x, y), [px, py] = at(x, y), mid = x === cx && y === cy;
    h += `<polygon points="${hex(x, y, R * .93)}" class="${mid ? 'mid' : cnt.has(i) ? 'cnt' : 'cap'}"/>`;
    if (bees.has(i)) h += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${R * .42}" class="bee${cnt.has(i) ? '' : ' out'}"/><path d="M${(px - R * .14).toFixed(1)} ${(py - R * .38).toFixed(1)}v${R * .76}M${(px + R * .14).toFixed(1)} ${(py - R * .38).toFixed(1)}v${R * .76}" class="bst${cnt.has(i) ? '' : ' out'}"/>`;
    if (mid && r === 'far') for (let q = 0; q < 12; q++) { const a = q / 12 * 6.283 + .26; h += `<ellipse cx="${(px + Math.cos(a) * R * .58).toFixed(1)}" cy="${(py + Math.sin(a) * R * .58).toFixed(1)}" rx="${(R * .27).toFixed(1)}" ry="${(R * .12).toFixed(1)}" transform="rotate(${(a * 57.3).toFixed(0)} ${(px + Math.cos(a) * R * .58).toFixed(1)} ${(py + Math.sin(a) * R * .58).toFixed(1)})" class="pt"/>`; }
    if (mid && r === 'far') h += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(R * .46).toFixed(1)}" class="dc"/>`;
    if (mid) h += `<text x="${(px - (r === 'line' ? R * .2 : 0)).toFixed(1)}" y="${(py + R * .36).toFixed(1)}" class="n">${num}</text>`; }
  if (r === 'line') { const [px, py] = at(cx, cy); h += `<path d="M${(px + R * .55).toFixed(1)} ${(py - R * .3).toFixed(1)}l${R * .4} ${R * .3}l${-R * .4} ${R * .3}z" class="ah"/>`; }
  if (r === 'axis') { const [px, py] = at(cx, cy); h += `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(-60)"><path d="M${R * .5} ${-R * .28}L${R * .92} 0L${R * .5} ${R * .28}zM${-R * .5} ${-R * .28}L${-R * .92} 0L${-R * .5} ${R * .28}z" class="ah"/></g>`; }
  if (r === 'ring') { const [px, py] = at(cx, cy); h += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(R * .62).toFixed(1)}" class="rgc"/>`; }
  if (r === 'prank') { const [px, py] = at(cx, cy); h += `<circle cx="${(px + R * .5).toFixed(1)}" cy="${(py - R * .45).toFixed(1)}" r="${R * .26}" class="tg"/>`; }
  const [mx] = at(W - 1, 1);
  return `<svg class="vrpic ${r}" viewBox="0 0 ${Math.ceil(mx + R + 14)} ${Math.ceil(at(0, H - 1)[1] + R + 12)}" style="--ar:${(Math.ceil(mx + R + 14) / Math.ceil(at(0, H - 1)[1] + R + 12)).toFixed(3)}" aria-hidden="true">${h}</svg>`;
}
// (2026-12-09 ユーザー「ルール説明を大きめに（PC）、レイアウトもいい感じに（スマホともども）」) the rule's card in two panes on a PC —
// the words on the side (the mark, its name, the one-line gist on the rule's colour, the full rule) and, on a stage with the hive's
// pattern, the picture large with what is counted and what is not and the picture's own line; the × on the box's corner. On a phone
// one column that fits without scrolling: the head, the gist, the picture, the rule, the line, OK across.
// ミックス: its card lists the five rules (a tap on one opens that rule's own card)
const MIXR = ['shape', 'line', 'axis', 'far', 'ring'];
function mixCard(first) {
  openModal(`<div class="vrc vr mix"><div class="vrside"><div class="vrhd"><div class="rcic vr mix">${RULE_IC.mix}</div><div class="vrht"><small class="rcnew">${esc(t(first ? 'lx.new' : 'vr.this'))}</small><h3>${esc(t('vr.mix'))}</h3></div></div>
    <p class="vrgist">${esc(t('vr.mix.s'))}</p><p class="vrl">${esc(t('vr.mix.l'))}</p></div>
    <div class="vrfig"><div class="vrmix">${MIXR.map(r => `<button type="button" class="vrmr vr ${r}" data-r="${r}"><span class="rcic vr ${r}">${RULE_IC[r]}</span><span class="vrmt"><b>${esc(t('vr.' + r))}</b><small>${esc(t('vr.' + r + '.s'))}</small></span><i aria-hidden="true">›</i></button>`).join('')}</div></div>
    <div class="mact"><button class="btn go" id="rcOk">${esc(t('ok'))}</button></div></div>`, 'vrm');
  $('#rcOk').onclick = closeModal;
  $$('.vrmr').forEach(b => { b.onclick = () => { closeModal(); setTimeout(() => ruleCard(b.dataset.r), 60); }; });
}
function ruleCard(r, first) {
  if (r === 'mix') return mixCard(first);
  // the key under the picture: a tinted cell = counted, a faint bee = not counted (ならび: its two kinds of mark)
  const sw = (cls, bee) => `<svg class="vrpic ${r} vrsw" viewBox="0 0 22 22" aria-hidden="true"><polygon points="11,1.5 19.2,6.25 19.2,15.75 11,20.5 2.8,15.75 2.8,6.25" class="${cls}"/>${bee ? '<circle cx="11" cy="11" r="4.6" class="bee out"/><path d="M9.5 7v8M12.5 7v8" class="bst out"/>' : ''}</svg>`;
  const lg = r === 'shape' ? `<div class="vrlg"><span>${sw('mid c')}${esc(t('vr.shape.c'))}</span><span>${sw('mid a')}${esc(t('vr.shape.a'))}</span></div>`
    : `<div class="vrlg"><span>${sw('cnt')}${esc(t('vr.lg.cnt'))}</span>${r === 'prank' ? '' : `<span>${sw('cap', 1)}${esc(t('vr.lg.out'))}</span>`}</div>`;
  openModal(`<div class="vrc vr ${r}"><div class="vrside"><div class="vrhd"><div class="rcic vr ${r}">${RULE_IC[r]}</div><div class="vrht">${first ? `<small class="rcnew">${esc(t('lx.new'))}</small>` : `<small class="rcnew">${esc(t('vr.this'))}</small>`}<h3>${esc(t('vr.' + r))}</h3></div></div>
    <p class="vrgist">${esc(t('vr.' + r + '.s'))}</p><p class="vrl">${esc(t('vr.' + r + '.l'))}</p></div>
    <div class="vrfig">${ruleSvg(r)}${lg}<p class="vrex">${esc(t('vr.' + r + '.ex'))}</p></div>
    <div class="mact"><button class="btn go" id="rcOk">${esc(t('ok'))}</button></div></div>`, 'vrm');
  $('#rcOk').onclick = closeModal;
}
// a mushroom went off: one step back (★ up to 2 on a stage; +10 s on today's boards and time attack), see the answer, or start again
function failCard() {
  const el = $('#pFail'); if (!el) return;
  const pen = G.mode !== 'stage';
  el.innerHTML = `<div class="pfc"><b class="pft">${nectaFace('sad')}<span>${esc(t('f.title'))}</span></b><p>${esc(t('f.msg'))}</p><div class="pfb"><button type="button" class="btn ghost" id="fGive">${esc(t('f.give'))}</button><button type="button" class="btn ghost" id="fAgain">${esc(t('f.again'))}</button><button type="button" class="btn go" id="fUndo">${esc(t('f.undo'))}${pen ? ' <small>+10s</small>' : ''}</button></div>${G.mode === 'stage' ? `<small class="pfn">${esc(t('f.note'))}</small>` : ''}</div>`;
  { const r = board.cellRect(board.state.boom), host = $('#pBoardWrap'); el.classList.toggle('top', !!(r && host && r.y + r.s / 2 > host.clientHeight * .55)); }
  el.hidden = false; void el.offsetWidth; el.classList.add('on');
  $('#fUndo').onclick = () => { closeFail(); if (!board.undoBoom()) return; if (pen) G.pen = (G.pen || 0) + 10000; startTimer(); updCtl(); saveCur(); tip(t('f.undone'), 2400); };
  $('#fAgain').onclick = () => { closeFail(); if (G.mode === 'ta') { playTA(G.tier); return; } if (DB.cur && DB.cur.k === curKey()) { DB.cur = null; save(); } const g = G; g.acc = 0; g.pen = 0; g.running = false; g.hintUsed = 0; board.load(g.P); updCtl(); tick(); };
  $('#fGive').onclick = () => { closeFail(); G.done = true; if (DB.cur && DB.cur.k === curKey()) { DB.cur = null; save(); } board.giveUp(); setTimeout(() => giveUpCard(), 1300); };
}
function giveUpCard() {
  const el = $('#pFail'); if (!el || !G) return;
  el.innerHTML = `<div class="pfc sm"><b>${esc(t('f.shown'))}</b><div class="pfb"><button type="button" class="btn ghost" id="fBack">${esc(G.mode === 'stage' ? t('c.list') : t('home'))}</button><button type="button" class="btn go" id="fAgain2">${esc(t('f.again'))}</button></div></div>`;
  el.hidden = false; void el.offsetWidth; el.classList.add('on');
  $('#fAgain2').onclick = () => { closeFail(); if (G.mode === 'ta') playTA(G.tier); else if (G.mode === 'stage') play(G.l, G.s); else playDaily(G.tier); };
  $('#fBack').onclick = () => { closeFail(); if (G.mode === 'stage') openLevel(G.l); else goHome(); };
}
function closeFail() { const el = $('#pFail'); if (el) { el.classList.remove('on'); el.hidden = true; el.innerHTML = ''; } }

// ---------------------------------------------------------------- clear
let autoT = 0;
// the automatic "next" of the clear card (2026-12-03 ユーザー「直して」: waiting for it and going home, to the list, back or to a
// dialog started the next stage later on its own): any change of screen, the back button, a dialog or the page hidden cancels it,
// and when it fires it checks that the clear card of the same game is still what is on screen
// ---------------------------------------------------------------- share (2026-12-07 ユーザー「共有ボタンが欲しい」、すうじループと同じ形)
// shared/sharecard.js: the 1200×630 card (the game's picture, the result, the player) and the sheet; the card goes to the share Worker
// so the link's preview is this card (…/g/mines/<id>, opening the game's page). Today's puzzle shares a line that gives nothing of the
// answer away: 「<title> 12/8 ふつう ⏱1:23.4 ★★★」 and the link.
let lastClear = null;
function shareResult(R0) {
  if (!window.ShareCard || !R0) return;
  cancelAuto();
  const has = k => t(k) !== k, T = t('title'), S = '★'.repeat(R0.stars) + '☆'.repeat(3 - R0.stars), time = fmt(R0.ms), st = '★'.repeat(R0.stars), md = d => { const [, m, dd] = String(d).split('-'); return (+m) + '/' + (+dd); };
  let tag, sub, line;
  if (R0.mode === 'daily') { tag = `${t('d.title')} · ${md(R0.date)}`; sub = `${t('d.' + R0.tier)} · ${S}`; line = `${T} ${md(R0.date)} ${t('d.' + R0.tier)} ⏱${time} ${st}`; }
  else if (R0.mode === 'var') { const nm = has('v.' + R0.vk) ? t('v.' + R0.vk) : R0.vk; tag = has('v.title') ? `${t('v.title')} · ${nm}` : nm; sub = `${nm} ${R0.s + 1} · ${S}`; line = `${T} ${nm} ${R0.s + 1} ⏱${time} ${st}`; }
  else if (R0.mode === 'ta') { const nm = t('ta.' + R0.tier); tag = `${t('ta.title')} · ${nm}`; sub = t(R0.clean ? 'ta.clean' : 'ta.dirty'); line = `${T} ${t('ta.title')} ${nm} ⏱${time}`; }
  else { tag = `${LVW()} ${R0.l + 1} · ${lvName(R0.l)}`; sub = `${LVW()} ${R0.l + 1}-${R0.s + 1} · ${S}`; line = `${T} ${LVW()} ${R0.l + 1}-${R0.s + 1} ⏱${time} ${st}`; }
  let av = ''; try { const h = M && M.avatarHtml ? M.avatarHtml() : ''; av = h || ''; /* (an <svg>, or a character bust's <img>: ShareCard draws either) */ } catch (e) {}
  ShareCard.open({ id: 'mines', lang: LANG, color: '#c97a0a', color2: '#ffe9a8', brandColor: '#9a5a08', pic: '../images/atlas/mines.webp', game: T, tag, head: time, sub, name: DB.name || '', avatar: av,
    text: line, url: location.origin + location.pathname.replace(/index\.html$/, ''), file: 'honeycomb-sweeper.png', brand: 'CALMDUST COLLECTION', toast: s => (document.body.dataset.screen === 'play' ? tip(s, 2000) : toastHome(s)) });
}
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('#clearOv .cshr .scbtn'); if (c) { shareResult(lastClear); return; }
  const d = e.target.closest && e.target.closest('#dailyP .dshr'); if (d) { e.stopPropagation(); const r = (DD.days[today()] || {})[d.dataset.k]; if (r) shareResult({ mode: 'daily', date: today(), tier: d.dataset.k, ms: r.t, stars: r.h ? 1 : 3 }); }
});
function cancelAuto() { if (autoT) { clearTimeout(autoT); autoT = 0; } const b = document.getElementById('cNext'); if (b) b.classList.remove('run'); }
function cleared() {
  if (!G || G.done) return; setTimeout(() => { try { sideInfo(); } catch (e) {} }, 0); stopTimer(); G.done = true; updCtl(); if (DB.cur && DB.cur.k === curKey()) { DB.cur = null; save(); }
  const ms = Math.round(elapsed());
  // ★1 clear · ★2 no hint · ★3 no hint, no dead end and within the stage's target time (2026-12-02 ユーザー「序盤の問題が☆を取り
  // やすすぎる」: the target comes from a model of each stage's real work, tools/quality.js). Stars already won stay (best kept).
  const late = G.mode === 'stage' && G.par > 0 && ms > G.par;
  let stars = G.hintUsed ? 1 : (G.dead || late ? 2 : 3);
  lastClear = { mode: G.mode, date: G.date, tier: G.tier, vk: G.vk, l: G.l, s: G.s, ms, stars };   // (the clear card's share button)
  let best = false, first = false, gain = 0, title = 'CLEAR!', coins = 0, cBonus = 0, cLv = 0;
  if (G.mode === 'stage') {
    const k = stKey(G.l, G.s), r = DB.st[k];
    first = !r;
    if (M) coins = M.stageCoins(r ? r.s : 0, stars, first);
    if (!r || stars > r.s) { DB.st[k] = Object.assign(r || {}, { s: stars }); }
    if (!r || !r.t || ms < r.t) { DB.st[k].t = ms; best = !!r; }
    if (first) { DB.tot = (DB.tot || 0) + 1; if (DB.tot % 5 === 0) { DB.hints = Math.min(99, DB.hints + 1); gain = 1; } }
    if (first && clearedIn(G.l) === STAGES.levels[G.l].s.length) { title = 'CHAPTER ' + (G.l + 1) + ' COMPLETE'; G.lvDone = true; if (M) { cLv = M.LEVEL_DONE; coins += cLv; } }
    save(); pushStars();
  } else if (G.mode === 'ta') {
    // time attack: a win without a mushroom going off and without hints counts for the best time and the ranking
    const R = DB.ta[G.tier] = DB.ta[G.tier] || { b: 0, n: 0, w: 0 }, clean = !G.hintUsed && !G.dead;
    stars = 0; first = true;
    if (clean) { R.w = (R.w || 0) + 1; if (!R.b || ms < R.b) { best = !!R.b; R.b = ms; } pushTA(G.tier, R.b); }
    G.taClean = clean; lastClear.clean = clean; lastClear.stars = 0;
    if (M && clean) coins = M.taCoins(G.tier);
    save();
  } else {
    const day = DD.days[G.date] = DD.days[G.date] || {}, r = day[G.tier];
    first = !r; if (!r || ms < r.t) { day[G.tier] = { t: ms, h: G.hintUsed, f: r ? (r.f != null ? r.f : r.t) : ms }; best = !!r; }   // (2026-12-07 ユーザー「今日の問題のランキングは1回目だけ登録できる（2回目以降は無効、全てのゲーム）」) the first clear of the day is the time on the board: f = that time (t stays the best time, shown on the page)
    // the streak: days with at least one of today's puzzles cleared
    if (first && Object.keys(day).length === 1) { const y = new Date(); y.setDate(y.getDate() - 1); const p = n => String(n).padStart(2, '0'), yd = `${y.getFullYear()}-${p(y.getMonth() + 1)}-${p(y.getDate())}`; DD.streak = DD.last === yd ? (DD.streak || 0) + 1 : (DD.last === G.date ? DD.streak : 1); DD.last = G.date; DD.best = Math.max(DD.best || 0, DD.streak); }
    if (first) { DB.hints = Math.min(99, DB.hints + 1); gain = 1; save(); }
    // today's puzzle, the first clear: coins with the streak bonus
    if (first && M) { const c = M.dailyCoins(G.tier, G.hintUsed, DD.streak || 1); coins = c.total; cBonus = c.bonus; }
    saveD(); if (first) pushDaily(G.tier, ms);
  }
  const ov = $('#clearOv'), nxt = G.mode === 'stage' ? nextStage(G.l, G.s) : G.mode === 'ta' ? G.tier : (['e', 'm', 'h'][['e', 'm', 'h'].indexOf(G.tier) + 1] || null);
  const bestMs = G.mode === 'stage' ? DB.st[stKey(G.l, G.s)].t : G.mode === 'ta' ? DB.ta[G.tier].b : DD.days[G.date][G.tier].t;
  const spark = '<i></i>'.repeat(8);
  ov.innerHTML = `<div class="cbox${G.lvDone ? ' lvd' : ''}"><div class="cglow"></div><div class="ctitle${title.length > 10 ? ' long' : ''}">${(() => { let i = 0; return title.split(' ').map(w => `<span class="cw">${[...w].map(c => `<span style="--d:${(i++) * 40}ms">${esc(c)}</span>`).join('')}</span>`).join(' '); })()}</div>
    <svg class="cswash" viewBox="0 0 220 18" aria-hidden="true"><path d="M8 11C52 3 92 16 134 8S190 5 212 10"/><circle cx="8" cy="11" r="3.2"/><circle cx="212" cy="10" r="3.2"/></svg>
    <div class="cnecta">${nectaFace(G.lvDone || (G.mode === 'ta' ? G.taClean : stars >= 3) ? 'cheer' : 'happy')}<span>${esc(t(G.lvDone ? 'necta.lv' : G.mode === 'ta' ? (G.taClean ? 'necta.c3' : 'necta.c1') : stars >= 3 ? 'necta.c3' : stars === 2 ? 'necta.c2' : 'necta.c1'))}</span></div>
    ${G.mode === 'ta' ? `<div class="cta">${esc(t(G.taClean ? 'ta.clean' : 'ta.dirty'))}</div>` : `<div class="cstars">${[0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}" style="--d:${i * 170 + 380}ms"><b>★</b>${i < stars ? `<span class="sp">${spark}</span>` : ''}</span>`).join('')}</div>`}
    <div class="cline"><span>${esc(t('c.time'))}</span><b class="cnt" data-ms="${ms}">${fmt(0)}</b>${best ? `<em class="nb">${esc(t('c.newBest'))}</em>` : ''}</div>
    ${bestMs ? `<div class="cline sub"><span>${esc(t('c.best'))}</span><b>${fmt(bestMs)}</b></div>` : ''}
    ${G.lvDone ? lvDoneHtml(G.l) : ''}
    ${coins ? `<div class="ccoin" id="cCoin">${COIN}<b class="num">${esc(t('c.coins', { n: fmtN(coins) }))}</b>${cBonus ? `<small>${esc(t('c.bonus', { n: DD.streak || 1, p: cBonus }))}</small>` : ''}${cLv ? `<small>${esc(t('c.lvBonus', { n: fmtN(cLv) }))}</small>` : ''}${coinPill(coins)}</div>` : ''}
    ${gain ? `<div class="cgain">${esc(t('c.hintGain'))}</div>` : ''}
    ${G.mode === 'stage' && G.par ? `<div class="cline sub cpar${late ? ' late' : ''}"><span>${esc(t('c.par'))}</span><b>${fmt(G.par)}</b></div>` : ''}
    ${G.mode === 'stage' && stars < 3 ? `<div class="cnote">${esc(t(stars === 1 ? 'c.n1' : G.dead ? 'c.n2' : 'c.n3', { t: fmt(G.par) }))}</div>` : ''}
    ${window.ShareCard ? `<div class="cshr">${ShareCard.btn(null, 'btn ghost scbtn', LANG)}</div>` : ''}
    <div class="cact">${nxt ? `<button class="btn ghost" id="cHomeL">${esc(t('home'))}</button>` : `<button class="btn ghost" id="cAgain">${esc(t('c.again'))}</button>`}${G.mode !== 'stage' ? `<button class="btn ghost" id="cRank">${esc(t('rk.title'))}</button>` : `<button class="btn ghost" id="cList">${esc(t('c.list'))}</button>`}
    ${nxt ? `<button class="btn go" id="cNext"><i class="meter"></i><span>${esc(G.mode === 'daily' ? t('d.' + nxt) : G.mode === 'ta' ? t('ta.next') : t('c.next'))} ▶</span></button>` : `<button class="btn go" id="cHome">${esc(t('home'))}</button>`}</div></div>`;
  ov.hidden = false; void ov.offsetWidth; ov.classList.add('on'); if (window.ClearCenter) ClearCenter(ov, { card: '.cbox', top: 'header.top, #play .pbar, #play .pleft', band: '#play .pctl' });   // (2026-12-07 ユーザー「CLEARのボックスを中央に」: the middle of the free area; PC 上下: the bar and its card beside it, .pleft, are one row over the board)
  fitClear(ov);
  if (coins) { earn(coins); setTimeout(() => { const c = $('#cCoin'); if (c && !ov.hidden) coinFly(c.querySelector('b'), coins); }, 900); }
  if (G.lvDone) lvDoneRun(ov, G.l);
  // the time counts up to the result
  { const el = ov.querySelector('.cnt'), t0 = performance.now() + 250, dur = 650; const up = now => { const f = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - f, 3); el.textContent = fmt(Math.round(ms * e)); if (f < 1 && !ov.hidden) requestAnimationFrame(up); }; requestAnimationFrame(up); }
  // into a new LEVEL: the intermission first (levelIntro), then the stage
  const G0 = G, P0 = G && G.bp;
  const go = () => { autoT = 0; const mw = document.getElementById('mw'); if (ov.hidden || !G || G !== G0 || G.bp !== P0 || document.body.dataset.screen !== 'play' || document.hidden || (mw && !mw.hidden)) return; closeClear(); if (G.mode === 'ta') { playTA(G.tier); return; } if (G.mode === 'stage') { if (nxt) { if (nxt[0] !== G.l) levelIntro(nxt[0], () => { if (document.body.dataset.screen === 'play' && G === G0) play(nxt[0], nxt[1]); }); else play(nxt[0], nxt[1]); } } else playDaily(nxt); };
  if ($('#cNext')) $('#cNext').onclick = go;
  if ($('#cHome')) $('#cHome').onclick = () => { closeClear(); goHome(); };
  if ($('#cHomeL')) $('#cHomeL').onclick = () => { closeClear(); goHome(); };   // (2026-12-09 ユーザー「CLEARボックスの「もう一度」を「ホームへ」に」: 次へがあるときは左にホーム、最後の面だけもう一度)
  if ($('#cAgain')) $('#cAgain').onclick = () => { closeClear(); if (G.mode === 'ta') playTA(G.tier); else if (G.mode === 'stage') play(G.l, G.s); else playDaily(G.tier); };
  if ($('#cList')) $('#cList').onclick = () => { closeClear(); openLevel(G.l); };
  if ($('#cRank')) $('#cRank').onclick = () => { closeClear(); openRank(G.mode === 'ta' ? 'ta-' + G.tier : G.tier); };
  if (G.mode === 'ta' && $('#cAgain')) $('#cAgain').hidden = true;
  ov.onclick = e => { if (e.target === ov) { clearTimeout(autoT); $('#cNext') && $('#cNext').classList.remove('run'); } };
  clearTimeout(autoT);
  if (DB.auto && nxt && G.mode === 'stage' && stars === 3 && !G.lvDone) { const b = $('#cNext'); requestAnimationFrame(() => b.classList.add('run')); autoT = setTimeout(go, 3000); }
}
// ---------------------------------------------------------------- LEVEL complete / the way into a new LEVEL
// (2026-12-01 ユーザー「レベルが変わったら、次のステージに移ったとわかるような演出」)
// LEVEL complete (the clear card of the stage that finishes a level): the level's twenty figures light up one by one in the level's
// colours, the ★ total counts up, a rising chord. Then, on the way into the next level, an intermission in the new level's
// colours: LEVEL n in large letters, its name, the colour journey of the level drawn as a ribbon, and the new rule if the level
// brings one. A tap anywhere fast-forwards; the whole stays within ~2.5 s (3.3 s with a new rule).
// a chapter's technique (the hardest its boards ask for); a chapter whose technique none before needed brings it as new
const RULES_OF = l => [lvTech(STAGES.levels[l])];
function newRules(l) { let before = 1; for (let i = 0; i < l; i++) before = Math.max(before, lvTech(STAGES.levels[i])); return RULES_OF(l).filter(k => k > before); }
const jCss = l => { const g = GROUPS.find(x => x[0] === grpOf(STAGES.levels[l])) || GROUPS[0], c = g[1]; return [`color-mix(in oklab, ${c} 55%, #fff)`, `color-mix(in oklab, ${c} 80%, #fff)`, c, `color-mix(in oklab, ${c} 82%, #2b2020)`, `color-mix(in oklab, ${c} 65%, #f2c879)`]; };
function lvDoneHtml(l) {
  const L = STAGES.levels[l], st = starsIn(l), max = L.s.length * 3, c = jCss(l);
  return `<div class="clv" style="--j0:${c[0]};--j2:${c[2]};--j4:${c[4]}"><div class="clvg">${L.s.map((_, i) => `<span style="--i:${i}"></span>`).join('')}<canvas class="clvc"></canvas></div>
    <div class="clvs"><b class="clvn" data-n="${st}">★ 0</b><small>/ ${max}</small></div></div>`;
}
function lvDoneRun(ov, l) {
  const L = STAGES.levels[l], cells = [...ov.querySelectorAll('.clvg span')], n = ov.querySelector('.clvn'), st = +n.dataset.n, T0 = 650, STEP = Math.max(22, Math.round(1100 / Math.max(1, cells.length)));
  let ff = false, timers = [];
  // one canvas over the grid holds the twenty figures (one layer, not twenty); each is drawn into its cell when the cell lights up
  const cv = ov.querySelector('.clvc'), gr = cv.parentNode.getBoundingClientRect(), dpr = devicePixelRatio || 1;
  cv.width = Math.round(gr.width * dpr); cv.height = Math.round(gr.height * dpr);
  const boxes = cells.map(c => { const b = c.getBoundingClientRect(); return { x: b.left - gr.left + 2, y: b.top - gr.top + 2, w: b.width - 4, h: b.height - 4, d: dpr }; });
  const light = i => { const c = cells[i]; if (!c || c.classList.contains('on')) return; c.classList.add('on'); HB.thumb(cv, pz(L.s[i]), pal(), { open: 1, at: boxes[i] }); if (!ff && i % 2 === 0) SND.tap && SND.tap(); };
  cells.forEach((_, i) => timers.push(setTimeout(() => light(i), T0 + i * STEP)));
  const t0 = performance.now() + T0, dur = cells.length * STEP + 200;
  const up = now => { if (ov.hidden) return; const f = ff ? 1 : Math.max(0, Math.min(1, (now - t0) / dur)); n.textContent = '★ ' + Math.round(st * (1 - Math.pow(1 - f, 2))); if (f < 1) requestAnimationFrame(up); else { n.parentNode.classList.add('done'); } };
  requestAnimationFrame(up);
  timers.push(setTimeout(() => { if (!ov.hidden && SND.lvDone) SND.lvDone(); hapt([12, 40, 12, 40, 30]); }, T0 + dur - 120));
  // a tap on the card: everything at once
  ov.querySelector('.cbox').addEventListener('pointerdown', () => { if (ff) return; ff = true; timers.forEach(clearTimeout); cells.forEach((_, i) => light(i)); ov.classList.add('ff'); }, { once: true });
}
function hapt(p) { if (DB.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} }
let lvxT = [];
function levelIntro(l, done) {
  let el = $('#lvx'); if (!el) { el = document.createElement('div'); el.id = 'lvx'; el.className = 'lvx'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  lvxT.forEach(clearTimeout); lvxT = [];
  const c = jCss(l), vr = lvRule(STAGES.levels[l]), nr = vr ? [] : newRules(l), rs = vr || l === 0 ? [] : RULES_OF(l), word = t('lvw').toUpperCase();
  el.style.cssText = `--j0:${c[0]};--j1:${c[1]};--j2:${c[2]};--j3:${c[3]};--j4:${c[4]}`;
  el.innerHTML = `<div class="lvxbg"></div><div class="lvxin">
    <div class="lvxw">${[...word].map((ch, i) => `<span style="--d:${80 + i * 35}ms">${ch}</span>`).join('')}</div>
    <div class="lvxn">${String(l + 1).split('').map((ch, i) => `<span style="--d:${260 + i * 60}ms">${ch}</span>`).join('')}</div>
    <svg class="lvxr" viewBox="0 0 300 40" aria-hidden="true"><defs><linearGradient id="lvxg" x1="0" x2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".25" stop-color="${c[1]}"/><stop offset=".5" stop-color="${c[2]}"/><stop offset=".75" stop-color="${c[3]}"/><stop offset="1" stop-color="${c[4]}"/></linearGradient></defs>
      <path d="M10 26C60 8 104 34 150 20S236 6 290 18" pathLength="1"/><circle class="h" cx="290" cy="18" r="5"/></svg>
    <div class="lvxname">${esc(lvName(l))}</div>
    ${rs.length ? `<div class="lvxrule${nr.length ? ' new' : ''}">${nr.length ? `<em>${esc(t('lx.new'))}</em>` : `<em class="mix">${esc(t('lx.tech'))}</em>`}${(nr.length ? nr : rs).map(x => `<div class="lvxr1"><span class="rcic t${x}">${TECH_IC[x]}</span><span><b>${esc(t('tech.' + x))}</b>${nr.length ? `<small>${esc(t('tech.' + x + '.s'))}</small>` : ''}</span></div>`).join('')}</div>` : ''}
    ${vr ? `<div class="lvxrule${grpHead(l) ? ' new' : ''}"><em${grpHead(l) ? '' : ' class="mix"'}>${esc(t(grpHead(l) ? 'lx.new' : 'vr.this'))}</em><div class="lvxr1"><span class="rcic vr ${vr}">${RULE_IC[vr]}</span><span><b>${esc(t('vr.' + vr))}</b><small>${esc(t('vr.' + vr + '.s'))}</small></span></div></div>` : ''}
    <div class="lvxskip">${esc(t('lx.skip'))}</div></div>`;
  el.hidden = false; el.classList.remove('out', 'ff'); void el.offsetWidth; el.classList.add('on');
  if (SND.level) SND.level(l); hapt([10, 50, 18]);
  const hold = nr.length ? 3100 : 2250;
  let ended = false;
  const end = () => { if (ended) return; ended = true; lvxT.forEach(clearTimeout); el.classList.add('out'); done();
    lvxT = [setTimeout(() => { el.classList.remove('on', 'out'); el.hidden = true; el.innerHTML = ''; }, 420)]; };
  lvxT.push(setTimeout(end, hold));
  el.onpointerdown = () => { if (ended) return; if (!el.classList.contains('ff')) { el.classList.add('ff'); lvxT.forEach(clearTimeout); lvxT = [setTimeout(end, nr.length ? 650 : 220)]; } else end(); };
  // keys skip too (Enter / Space / Esc …)
  const kd = e => { if (ended) { removeEventListener('keydown', kd, true); return; } e.preventDefault(); e.stopPropagation(); el.onpointerdown(); if (ended) removeEventListener('keydown', kd, true); };
  addEventListener('keydown', kd, true);
}
window.__minesLevelIntro = levelIntro;
// the clear card never scrolls (2026-12-10 ユーザー「スクロールが必要になることがあるのでスクロールしないでいいように」): measured in the
// height ClearCenter gives it, the card is made more compact step by step (fit1 → fit3) until it fits; again on resize / rotation.
const FIT_STEPS = ['fit1', 'fit2', 'fit3'];
function fitClear(ov) {
  const run = () => { const c = ov.querySelector('.cbox'); if (!c || ov.hidden) return; c.classList.remove(...FIT_STEPS); c.scrollTop = 0;
    for (const k of FIT_STEPS) { if (c.scrollHeight <= c.clientHeight + 1) break; c.classList.add(k); } };
  run(); requestAnimationFrame(() => requestAnimationFrame(run)); setTimeout(run, 340); if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
  if (!ov.__fit) { ov.__fit = 1; const again = () => setTimeout(() => { if (!ov.hidden) run(); }, 60); addEventListener('resize', again); addEventListener('orientationchange', () => setTimeout(again, 250)); if (window.visualViewport) visualViewport.addEventListener('resize', again); }
}
function closeClear() { cancelAuto(); const ov = $('#clearOv'); ov.classList.remove('on'); ov.hidden = true; }

// ---------------------------------------------------------------- controls
// a hint: first a wrong flag, else the easiest deduction from the opened numbers — the numbers it comes from glow, the cells it
// decides are marked (sprout = safe to open, ring = a mushroom to flag), and a line says how to read it. Stages: one of your hints;
// today's boards and time attack: +15 s.
function doHint() {
  if (!G || G.done || !board || board.dead) return;
  if (!board.started) { tip(t('g.startHere'), 2600); board.showHint({ safe: [G.P.s], from: [], mines: [] }); return; }
  if (G.mode === 'stage' && DB.hints <= 0) { tip(t('g.noHint')); return; }
  const h = HE.hint(G.P, board.state);
  if (!h) { tip(t('g.noHint2')); return; }
  if (G.mode !== 'stage') G.pen = (G.pen || 0) + 15000; else { DB.hints--; save(); }
  G.hintUsed++;
  let say = h.tech === 0 ? t('hint.0') : t('hint.' + h.tech + (h.safe.length ? 's' : 'm'));
  // (変わり種) when a special number is among those it reads: what that number counts, and its cells shown on the board
  // (つながり・ばらばら: only when the step leans on the mark — its number counts as always, so the plain words fit the rest)
  const vf = G.P.mk && h.tech ? (h.shape >= 0 ? h.shape : (h.from || []).find(i => G.P.mk[i] >= 3 && G.P.mk[i] < 10)) : undefined;
  if (vf != null) { const sep = /^(ja|zh)/.test(LANG) ? '' : ' '; say = t('vh.' + { 3: 'far', 5: 'line', 7: 'axis', 8: 'ring', 10: 'chain', 11: 'apart' }[G.P.mk[vf]]) + sep + t(h.safe.length ? 'vh.s' : 'vh.m'); if (board.peek) board.peek(vf, 4600); }
  tip(say, 4600, true);   // ネクタ reads the hint
  board.showHint(h); updCtl(); saveCur();
  if (SND.hint) SND.hint();
}
function goHome() { stopTimer(); G = null; renderHome(); show('home'); }

// ---------------------------------------------------------------- modal / settings
/* modals: a close button always in the top corner (stays put while the sheet scrolls), outside tap, Esc and the back
   button / back swipe all close it. Opening pushes one history entry (copying the screen's own state, so the screen
   history underneath is untouched); closing by a button takes it back off. A modal replaced by another keeps the entry. */
let mHist = false, mSkipPop = false, mBackT = 0, mId = '';   // mId: our entry; history.state.mTop names the newest modal entry of any layer
const xLabel = () => (window.SharedCharsI18n ? SharedCharsI18n.t('x', LANG) : '×');
function openModal(html, cls) {
  cancelAuto();
  const w = $('#mw'); $('#mBody').innerHTML = html; $('#modal').className = 'modal ' + (cls || '');
  let x = $('#mX'); if (!x) { x = document.createElement('div'); x.className = 'mxbar'; x.innerHTML = '<button type="button" class="mclose" id="mX"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>'; $('#modal').prepend(x); x = $('#mX'); x.onclick = () => dismissModal(); }
  x.setAttribute('aria-label', xLabel()); x.title = xLabel();
  w.hidden = false; $('#modal').scrollTop = 0; void w.offsetWidth; w.classList.add('on');   // (2026-12-05 独立レビュー: on a busy PC the next frame came 1〜2.5 s late and the dialog stayed transparent — the class now goes on at once, after a reflow so the fade still plays)
  clearTimeout(mBackT);
  // (2026-12-06 独立レビュー2「起動時の pushState」) a dialog that opens by itself (the day's gift at startup) makes no history entry: Chrome marks
  // the page's entry as one to skip when an entry is pushed with no tap, and the next ‹ (history.back) jumped over the game to the portal
  const byTap = Date.now() - lastInputT < 5000;
  if (!mHist && byTap) { try { mId = 'hf' + Date.now(); history.pushState(Object.assign({}, history.state, { hfModal: mId, mTop: mId }), ''); mHist = true; } catch (e) {} }
}
function closeModal(how) {
  closeLangPick();
  const w = $('#mw'); w.classList.remove('on'); w.hidden = true; $('#mBody').innerHTML = '';
  if (how === 'pop' || how === true) { mHist = false; return; }   // closed by the back button (also the screen history's popstate: closeModal(true))
  clearTimeout(mBackT);
  if (mHist) mBackT = setTimeout(() => { if ($('#mw').hidden && mHist) { mHist = false; if (history.state && history.state.mTop === mId) { mSkipPop = Date.now(); window.__mPend = (window.__mPend || 0) + 1; history.back(); } } }, 90);
}
function dismissModal() { closeModal(); try { renderProfile(); } catch (e) {} }
addEventListener('popstate', e => {
  cancelAuto();
  if (mSkipPop && Date.now() - mSkipPop > 1500) mSkipPop = false;   // (our own back that never came: not the user's next one)
  if (mSkipPop) { mSkipPop = false; window.__mPend = Math.max(0, (window.__mPend || 0) - 1); e.stopImmediatePropagation(); return; }
  if (!mHist || (history.state && history.state.hfModal === mId)) return;   // not our entry that went
  mHist = false; if (!$('#mw').hidden) { e.stopImmediatePropagation(); closeModal('pop'); try { renderProfile(); } catch (er) {} }
}, true);
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#lpk')) { e.preventDefault(); e.stopImmediatePropagation(); closeLangPick(); return; } if (e.key === 'Escape' && !(window.SharedTalk && SharedTalk.isOpen) && !$('#mw').hidden && !document.querySelector('.greveal.on')) { e.preventDefault(); e.stopImmediatePropagation(); dismissModal(); } }, true);
$('#mw').addEventListener('click', e => { if (e.target.id === 'mw') dismissModal(); });
// the language list (the portal's style): a popup over the settings, two columns of cards, the native name over "JA · Japanese"
const LEN = { ja: 'Japanese', en: 'English', zh: 'Chinese', 'zh-TW': 'Chinese', ko: 'Korean', es: 'Spanish', fr: 'French', pt: 'Portuguese', de: 'German', ru: 'Russian', tr: 'Turkish', id: 'Indonesian', hi: 'Hindi', ar: 'Arabic' };
function langPick(onPick) {
  closeLangPick();
  const w = document.createElement('div'); w.className = 'lpk'; w.id = 'lpk';
  w.innerHTML = `<div class="lpkc" role="dialog" aria-modal="true" aria-label="${esc(t('s.lang'))}"><div class="lpkh"><b>${esc(t('s.lang'))}</b><button type="button" class="lpkx" aria-label="${esc(xLabel())}" title="${esc(xLabel())}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 6l12 12M18 6 6 18" stroke-width="2.6"/></svg></button></div>
    <div class="lpkg" role="listbox">${LANGS.map(l => `<button type="button" role="option" data-l="${l}" aria-selected="${l === LANG}"><b lang="${l}">${LNAME[l]}</b><small>${l === 'zh-TW' ? 'TW' : l.toUpperCase()} · ${LEN[l]}</small></button>`).join('')}</div></div>`;
  document.body.append(w);
  w.onclick = e => { if (e.target === w) closeLangPick(); };
  w.querySelector('.lpkx').onclick = closeLangPick;
  w.querySelectorAll('[data-l]').forEach(b => { b.onclick = () => { closeLangPick(); if (b.dataset.l !== LANG) onPick(b.dataset.l); }; });
}
function closeLangPick() { const w = $('#lpk'); if (w) w.remove(); }
const isPhone = () => matchMedia('(hover: none) and (pointer: coarse)').matches;
// 高画質モード (2026-12-03): smoother light on the board; on by default on a PC, off on a phone (lighter there), a switch in the settings
function hqOn() { return DB.hq != null ? !!DB.hq : !matchMedia('(hover: none) and (pointer: coarse)').matches; }
function openSettings() {
  const sw = (k, on) => `<button class="sw${on ? ' on' : ''}" data-k="${k}" role="switch" aria-checked="${on}"><i></i></button>`;
  openModal(`<h3>${esc(t('s.title'))}</h3>
    ${M && M.hasSkins ? `<div class="srow"><span>${esc(M.hsT('title'))}</span><button type="button" class="btn ghost sm" id="sSkin">${esc(M.hsT('pick'))}</button></div>` : ''}
    ${isPhone() ? '' : `<div class="srow"><span>${esc(t('s.sound'))}</span>${sw('snd', DB.snd)}</div>`}
    <div class="srow"><span>${esc(t('s.vib'))}</span>${sw('vib', DB.vib)}</div>
    <div class="srow"><span>${esc(t('s.lp'))}</span><span class="segs" id="sLp">${[[260, 's.lp1'], [340, 's.lp2'], [460, 's.lp3']].map(([v, k]) => `<button type="button" data-v="${v}" class="${(DB.lp || 340) === v ? 'on' : ''}">${esc(t(k))}</button>`).join('')}</span></div>
    <div class="srow"><span>${esc(t('s.auto'))}</span>${sw('auto', DB.auto)}</div>
    <div class="srow"><span>${esc(t('s.name'))}</span><input id="sName" maxlength="12" value="${esc(DB.name)}" placeholder="${esc(t('s.nameph'))}"></div>
    <button type="button" class="srow lrow" id="sLang" aria-haspopup="dialog"><span>${esc(t('s.lang'))}</span><span class="lval"><b lang="${LANG}">${LNAME[LANG]}</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></span></button>
    ${syncBox()}
    ${(() => { const T = tapLog.slice(-30); if (!T.length) return '';   // (2026-12-06) the taps, for a report
      const txt = T.slice().reverse().map(x => `${x.t} ${x.pt} ${x.on} (${x.x},${x.y}) up${x.up} click${x.click} sy${x.sy} scroll-${x.sinceScroll}ms hl${x.hl} ${x.scr}/${x.tab}${x.after ? ' → ' + x.after.scr + '/' + x.after.tab : ''} vv${x.vv} st${x.hs}`).join('\n');
      return `<details class="serr"><summary>${esc(t('s.taplog'))} (${T.length})</summary><p>${esc(t('s.errhow'))}</p><pre id="sTapTxt">${esc(txt)}</pre><div class="serrb"><button type="button" class="btn ghost sm" id="sTapCopy">${esc(t('s.errcopy'))}</button></div></details>`; })()}
    ${(() => { let L = []; try { L = JSON.parse(localStorage.getItem(ERRK) || '[]'); } catch (e) {} if (!L.length) return '';   // (2026-12-06) what went wrong, for the next report
      const txt = L.slice().reverse().map(x => `${x.t} [${x.w}] ${x.m}${x.s ? '\n  ' + x.s : ''}${x.v ? '\n  v' + x.v : ''}`).join('\n');
      return `<details class="serr"><summary>${esc(t('s.errlog'))} (${L.length})</summary><p>${esc(t('s.errhow'))}</p><pre id="sErrTxt">${esc(txt)}</pre><div class="serrb"><button type="button" class="btn ghost sm" id="sErrCopy">${esc(t('s.errcopy'))}</button><button type="button" class="btn ghost sm" id="sErrClear">${esc(t('s.errclear'))}</button></div></details>`; })()}
    <div class="mact"><button class="btn go" id="sClose">${esc(t('close'))}</button></div>`, 'set');
  wireSync();
  if ($('#sSkin')) $('#sSkin').onclick = () => M.openSkinPicker();
  $$('#sLp button').forEach(b => { b.onclick = () => { DB.lp = +b.dataset.v; save(); $$('#sLp button').forEach(x => x.classList.toggle('on', x === b)); }; });
  $$('.sw').forEach(b => { b.onclick = () => { const k = b.dataset.k; DB[k] = !DB[k]; save(); b.classList.toggle('on', DB[k]); b.setAttribute('aria-checked', DB[k]); if (k === 'snd') { SND.on = DB.snd; try { localStorage.setItem('atlas-sfx', DB.snd ? '1' : '0'); } catch (e) {} } if (k === 'vib' && DB.vib && navigator.vibrate) navigator.vibrate(12); }; });
  $('#sLang').onclick = () => langPick(l => { LANG = l; try { localStorage.setItem('aicoding-lang', LANG); } catch (e) {} applyLang(); openSettings(); if (document.body.dataset.screen === 'home') renderHome(); else if (document.body.dataset.screen === 'level') openLevel(curLevel); });
  const nm = $('#sName'); nm.onchange = () => { DB.name = nm.value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); save(); pushStars(); };
  { const tc = $('#sTapCopy'); if (tc) tc.onclick = () => { try { navigator.clipboard.writeText($('#sTapTxt').textContent).then(() => toastHome(t('s.errcopied')), () => {}); } catch (e) {} }; }
  { const cp = $('#sErrCopy'), cl = $('#sErrClear'); if (cp) cp.onclick = () => { const s = $('#sErrTxt').textContent; try { navigator.clipboard.writeText(s).then(() => toastHome(t('s.errcopied')), () => {}); } catch (e) {} }; if (cl) cl.onclick = () => { try { localStorage.removeItem(ERRK); } catch (e) {} const d = cl.closest('details'); if (d) d.remove(); }; }
  $('#sClose').onclick = () => { nm.onchange(); closeModal(); };
}

// ---- Google連携 (2026-12-02, like まいにち数独): the shared Atlas account (shared/atlas-account.js) keeps this game's saves, the
// characters and the coins in the cloud; one sign-in covers every game (and signs the rankings' Firebase in with the same Google user)
const GLOGO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.4-1 7.2-2.7l-3.5-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.2v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.2a11 11 0 0 0 0 9.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.2 1.6l3.1-3.1A11 11 0 0 0 2.2 7.1l3.6 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>';
function syncBox() {
  const A = window.AtlasAccount; if (!A) return '';
  const st = A.state(); if (!st.available) return '';
  const u = st.user;
  return `<div class="ssync" id="sSync"><b>${esc(t('sync.title'))}</b><p>${esc(u ? t('sync.on', { e: u.email || u.name }) : t('gs.desc'))}</p>
    ${u ? `<div class="sbtns"><button type="button" class="btn ghost sm" id="syNow"${st.syncing ? ' disabled' : ''}>${esc(t('sync.now'))}</button><button type="button" class="btn ghost sm" id="syOut">${esc(t('sync.logout'))}</button></div>`
      : `<button type="button" class="btn gsign" id="syIn">${GLOGO}<span>${esc(t('sync.google'))}</span></button>`}</div>`;
}
function wireSync() {
  const A = window.AtlasAccount; if (!A) return;
  const a = $('#syIn'); if (a) a.onclick = async () => { a.disabled = true; await A.signIn(); const st = A.state(); if (st.user) { syncedReload(); pushStars(); toastHome(t('sync.done')); } else if (st.err) toastHome(t('sync.err')); redrawSync(); };
  const b = $('#syNow'); if (b) b.onclick = async () => { b.disabled = true; await A.sync(); toastHome(t(A.state().err ? 'sync.err' : 'sync.done')); redrawSync(); };
  const c = $('#syOut'); if (c) c.onclick = async () => { if (!confirm(t('sync.logout.q'))) return; await A.sync(); await A.signOut(); toastHome(t('sync.out')); redrawSync(); };
}
function redrawSync() { const e = $('#sSync'); if (e) { e.outerHTML = syncBox(); wireSync(); } }
// the account wrote newer saves (another device): read them again, unless a stage is being played (then the next visit does)
function syncedReload() {
  if (document.body.dataset.screen === 'play') return;
  try { DB = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); DD = JSON.parse(localStorage.getItem(DKEY) || '{}') || {}; } catch (e) { return; }
  if (STAGES && document.body.dataset.screen === 'home') renderHome();
}
addEventListener('atlas-synced', syncedReload);
(function hookAcc(n) { if (window.AtlasAccount && AtlasAccount.on) { AtlasAccount.on(() => redrawSync()); return; } if (n < 40) setTimeout(() => hookAcc(n + 1), 250); })(0);

// ---------------------------------------------------------------- rankings (shared まいにち数独 Firebase, hito/)
const ON = window.MinesOnline;
function pushDaily(k, ms) { if (!ON || !ON.available || !DB.name) return; ON.putDaily(today(), k, { n: DB.name, i: M ? M.iconNum() : 0, t: ms }).catch(() => {}); }
function pushStars() { if (!ON || !ON.available || !DB.name) return; ON.putStars({ n: DB.name, i: M ? M.iconNum() : 0, s: totalStarsAll() }).catch(() => {}); }
function pushTA(k, ms) { if (!ON || !ON.available || !DB.name || !ms) return; ON.putTA(k, { n: DB.name, i: M ? M.iconNum() : 0, t: ms }).catch(() => {}); }
// 今日の問題の見出しのランキングボタン: keep the title on one line — tighten the button (.cmp), then show the podium alone (.ic)
function fitRkB() {
  const b = document.getElementById('dRkB'); if (!b || !b.offsetWidth) return;
  const h = b.parentNode.querySelector('h3'), over = () => h && (h.scrollWidth > h.clientWidth + 1 || h.offsetHeight > parseFloat(getComputedStyle(h).fontSize) * 1.9);
  b.classList.remove('cmp', 'ic'); if (over()) { b.classList.add('cmp'); if (over()) { b.classList.remove('cmp'); b.classList.add('ic'); } }
}
addEventListener('resize', () => fitRkB()); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitRkB());
function openRank(tab) {
  const ta = /^ta-/.test(tab || ''), tabs = ta ? (/^ta-h/.test(tab) ? ['ta-hs', 'ta-hm', 'ta-hl'] : ['ta-s', 'ta-m', 'ta-l2']) : ['e', 'm', 'h', 's'];
  const lab = k => k === 's' ? t('rk.stars') : /^ta-/.test(k) ? t('ta.' + k.slice(3)) : t('d.' + k);
  openModal(`<h3>${esc(ta ? t('ta.title') + ' · ' + t('rk.title') : t('rk.title'))}</h3><div class="rtabs">${tabs.map(k => `<button data-k="${k}" class="${k === tab ? 'on' : ''}">${esc(lab(k))}</button>`).join('')}</div>
    <div class="rlist" id="rList"></div><div class="rme" id="rMe"></div><div class="mact"><button class="btn go" id="rClose">${esc(t('close'))}</button></div>`, 'rank');
  $('#rClose').onclick = closeModal;
  $$('.rtabs button').forEach(b => { b.onclick = () => { $$('.rtabs button').forEach(x => x.classList.toggle('on', x === b)); loadRank(b.dataset.k); }; });
  loadRank(tab);
}
const meHold = () => `<div class="rmine pend"><span>${esc(t('rk.me'))}</span><b>—</b><span>—</span></div>`;
async function loadRank(k) {
  const L = $('#rList'), me = $('#rMe'); if (!L) return;
  if (!ON || !ON.available) { L.innerHTML = `<p class="rmsg">${esc(t('rk.prep'))}</p>`; me.innerHTML = ''; return; }
  L.innerHTML = `<p class="rmsg">${esc(t('rk.loading'))}</p>`;
  // (2026-12-10 ユーザー「順位表示でボックスサイズが変わるので、順位ありきのボックスサイズに最初からしておいて」) the row under the list is
  // there from the start, the same height whatever comes: your rank (— while loading or without a record), or the join row
  if (!DB.name) { if (!$('#rJoin')) { me.innerHTML = `<div class="rjoin"><span>${esc(t('rk.name'))}</span><input id="rName" maxlength="12" placeholder="${esc(t('s.nameph'))}"><button class="btn go sm" id="rJoin">${esc(t('rk.join'))}</button></div>`; $('#rJoin').onclick = () => { const v = $('#rName').value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (!v) return; DB.name = v; save(); pushStars(); const r = (DD.days[today()] || {}); ['e', 'm', 'h'].forEach(x => { if (r[x]) pushDaily(x, r[x].f != null ? r[x].f : r[x].t); }); setTimeout(() => loadRank((($('.rtabs button.on') || {}).dataset || {}).k || k), 600); }; } } else me.innerHTML = meHold();
  const isS = k === 's', isT = /^ta-/.test(k), path = isS ? 'mines/s' : isT ? `mines/ta/${k.slice(3)}` : `mines/d/${today()}/${k}`;
  try {
    if (DB.name) { if (isS) await ON.putStars({ n: DB.name, i: M ? M.iconNum() : 0, s: totalStarsAll() }).catch(() => {}); else if (isT) { const R = DB.ta[k.slice(3)]; if (R && R.b) await ON.putTA(k.slice(3), { n: DB.name, i: M ? M.iconNum() : 0, t: R.b }).catch(() => {}); } else { const r = (DD.days[today()] || {})[k]; if (r) await ON.putDaily(today(), k, { n: DB.name, i: M ? M.iconNum() : 0, t: r.f != null ? r.f : r.t }).catch(() => {}); } }
    const rows = await ON.top(path, 50, isS ? 's' : 't', !isS);
    if ($('#rList') !== L) return;
    L.innerHTML = rows.length ? `<ol>${rows.map((r, i) => `<li class="${r.uid === ON.uid ? 'me' : ''}"><span class="rk">${i + 1}</span>${M ? M.rankAvatar(r.i) : ''}<span class="rn">${esc(r.n)}</span><b>${isS ? '★ ' + r.s : fmt(r.t)}</b></li>`).join('')}</ol>` : `<p class="rmsg">${esc(t('rk.none'))}</p>`;
    // (the join row was put up at the start: re-drawing it here would wipe a name being typed)
    if (DB.name) { const m = await ON.mine(path, isS ? 's' : 't', !isS); me.innerHTML = m ? `<div class="rmine"><span>${esc(t('rk.me'))}</span><b>${m.rank}${esc(t('rk.th'))}</b><span>${isS ? '★ ' + m.me.s : fmt(m.me.t)}</span></div>` : meHold(); }
  } catch (e) { if ($('#rList') === L) L.innerHTML = `<p class="rmsg">${esc(t('rk.err'))}</p>`; }
}

// ---------------------------------------------------------------- rules
function openRules(page) { try { localStorage.setItem('aicoding-mines-rules-seen', '1'); } catch (e) {} if (window.MinesRules) MinesRules.open(page || 0); }

// ---------------------------------------------------------------- wiring
const IC = {
  help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 1 1 3.8 2.6c-.7.3-1.1.9-1.1 1.6v.8"/><circle cx="12" cy="17.3" r=".6" fill="currentColor"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v2.6M12 18.9v2.6M4.6 4.6l1.9 1.9M17.5 17.5l1.9 1.9M2.5 12h2.6M18.9 12h2.6M4.6 19.4l1.9-1.9M17.5 6.5l1.9-1.9"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M3.5 11 12 4l8.5 7M6 9.5V20h4.5v-5.5h3V20H18V9.5"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 7 4.5 11.5 9 16"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-3"/></svg>',
  reset: '<svg viewBox="0 0 24 24"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4v4.5H15"/></svg>',
  hint: '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>',
  flag: '<svg viewBox="0 0 24 24"><ellipse cx="12.00" cy="4.50" rx="2.8" ry="3.2" transform="rotate(0 12.00 4.50)"/><ellipse cx="18.50" cy="8.25" rx="2.8" ry="3.2" transform="rotate(60 18.50 8.25)"/><ellipse cx="18.50" cy="15.75" rx="2.8" ry="3.2" transform="rotate(120 18.50 15.75)"/><ellipse cx="12.00" cy="19.50" rx="2.8" ry="3.2" transform="rotate(180 12.00 19.50)"/><ellipse cx="5.50" cy="15.75" rx="2.8" ry="3.2" transform="rotate(240 5.50 15.75)"/><ellipse cx="5.50" cy="8.25" rx="2.8" ry="3.2" transform="rotate(300 5.50 8.25)"/><circle cx="12" cy="12" r="2.0" fill="currentColor"/></svg>',   // (2026-12-05) a flower, not a flag; (2026-12-08 ユーザー「もっと花っぽいアイコンに🌼」) a daisy: petals round a filled centre
  rank: '<svg viewBox="0 0 24 24"><path d="M7 4h10v4a5 5 0 0 1-10 0zM5 5H3v1a4 4 0 0 0 4 4M19 5h2v1a4 4 0 0 1-4 4M10 13h4v3h-4zM8 20h8"/></svg>',
};
function wire() {
  [['btnAch', 'rank'], ['btnHelp', 'help'], ['btnSet', 'gear'], ['homeLink', 'home'], ['lvBack', 'back'], ['pBack', 'back'], ['cFlag', 'flag'], ['cReset', 'reset'], ['cHint', 'hint'], ['pPause', 'pause'], ['cRules', 'help'], ['btnRank', 'rank']].forEach(([id, k]) => { const e = document.getElementById(id); if (e) e.insertAdjacentHTML('afterbegin', IC[k]); });
  $('#btnHelp').onclick = () => openRules(0);
  $('#btnAch').onclick = () => { DB.achSeen = achList().filter(x => x.done).length; save(); openAch(); };
  $('#btnSet').onclick = openSettings;
  // (2026-12-06 独立レビュー2「効果音だけ出る」) the tap sound comes when a button really acts (its click, or tapAct's pointerup), not on the
  // finger landing — a tap swallowed by a scroll no longer sounds as if it did something
  const tapFx = () => { SND.tap(); if (DB.vib && navigator.vibrate) try { navigator.vibrate(4); } catch (er) {} };
  document.addEventListener('click', e => { const b = e.target.closest('button, a.ib'); if (!b || b.disabled || b.id === 'board' || b._tapAct) return; tapFx(); }, true);
  // the bottom tabs and the ‹ buttons act on the finger's release on the same element (within 10 px), once — iOS can drop the click of a
  // tap that lands while the page still glides (momentum scroll); the click that may follow is not acted on twice
  const tapAct = (el, fn) => { if (!el) return; el._tapAct = true; let d = null, done = 0, pend = 0;
    const run = e => { done = Date.now(); tapFx(); fn(e); };
    el.addEventListener('pointerdown', e => { if (e.button > 0) return; d = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    el.addEventListener('pointercancel', () => { d = null; });
    el.addEventListener('pointerup', e => { if (!d || e.pointerId !== d.id) return; const ok = Math.hypot(e.clientX - d.x, e.clientY - d.y) <= 10 && el.contains(document.elementFromPoint(e.clientX, e.clientY)); d = null; if (!ok) return;
      // a finger: the click that follows runs it (a history.back() from the pointerup itself, before Chrome had the tap as the user's,
      // skipped the game's own entries — the ‹ of a stage went out to the portal); a click that never comes (lost after a scroll, the
      // bug this is for): the pointerup's own run, a moment later
      if (e.pointerType === 'touch') { clearTimeout(pend); pend = setTimeout(() => { pend = 0; run(e); }, 350); return; }
      run(e); });
    el.addEventListener('click', e => { if (pend) { clearTimeout(pend); pend = 0; run(e); return; } if (Date.now() - done < 800) { e.preventDefault(); return; } run(e); });   // the keyboard, a mouse without pointer events, or a click that came alone
  };
  $$('#tabs button').forEach(b => { tapAct(b, guard(() => { if (document.body.dataset.screen !== 'home') { setTab(b.dataset.t, true); renderHome(); show('home'); } else { setTab(b.dataset.t); tabNav(); return; } setTab(b.dataset.t); }, 'tab')); });
  // every button answers the finger: a soft tick and (where the phone can) a tiny tap
  tapAct($('#lvBack'), guard(() => appBack(), 'lvBack'));
  // (2026-12-06) ‹ while paused: the shared pause veil (shared/pauseveil.js) holds a history entry of its own and answers the next back with
  // つづける — so the veil goes first (its entry comes off), then the way up
  const pBack0 = () => { saveCur(); stopTimer(); const up = () => { if (G && G.mode === 'stage') openLevel(G.l); else { renderHome(); show('home'); } G = null; }; if (appDepth > 0 && history.state && history.state.scr === 'play') { histBack(up); return; } up(); };
  tapAct($('#pBack'), guard(() => { const pv = $('#pauseOv'); if (pv && !pv.hidden) { pv.hidden = true; if (G) G.paused = false; setTimeout(guard(pBack0, 'pBack'), 160); return; } pBack0(); }, 'pBack'));
  $('#cFlag').onclick = () => { if (!board) return; board.flagMode = !board.flagMode; updCtl(); hapt(8); tip(t(board.flagMode ? 'g.flagOn' : 'g.flagOff'), 1500); };
  $('#cReset').onclick = () => { if (!board || !G || G.done || !board.state.opened) return; openModal(`<div class="rcard"><p class="rq">${esc(t('g.resetQ'))}</p><div class="mact"><button class="btn ghost" id="rsNo">${esc(t('no'))}</button><button class="btn go" id="rsYes">${esc(t('yes'))}</button></div></div>`, 'sm');
    $('#rsNo').onclick = closeModal; $('#rsYes').onclick = () => { closeModal(); closeFail(); if (G.mode === 'ta') { playTA(G.tier); return; } if (DB.cur && DB.cur.k === curKey()) { DB.cur = null; save(); } stopTimer(); G.acc = 0; G.pen = 0; G.hintUsed = 0; G.dead = 0; board.load(G.P); updCtl(); tick(); }; };
  $('#cHint').onclick = doHint;
  $('#cRules').onclick = () => openRules(0);
  // (2026-12-06) PC: the veil starts right of the left column (the bar with ‹ and the clock stays in reach while paused)
  $('#pPause').onclick = () => { if (!G || G.done) return; G.paused = true; stopTimer(); const pv = $('#pauseOv'), pl = $('#play .pleft'); pv.style.setProperty('--pvL', PCW.matches && !PCV && pl ? Math.round(pl.getBoundingClientRect().right + 8) + 'px' : '0px'); pv.style.setProperty('--pvT2', PCW.matches && PCV && pl ? Math.round(pl.getBoundingClientRect().bottom + 8) + 'px' : '0px'); pv.hidden = false; };
  $('#pauseGo').onclick = () => { $('#pauseOv').hidden = true; if (!G) return; G.paused = false; if (!G.wait) startTimer(); };
  // (2026-12-05 独立レビュー10: phones had no way to the rules while playing) the rules from the pause card; the game stays paused
  { const pr = $('#pauseRules'); if (pr) pr.onclick = () => openRules(0); }
  document.addEventListener('keydown', e => {
    if (document.body.dataset.screen !== 'play' || !$('#mw').hidden || e.target.tagName === 'INPUT') return;
    if (/^Arrow/.test(e.key) && board && $('#clearOv').hidden) { if (board.key(e.key)) e.preventDefault(); }
    else if ((e.key === ' ' || e.key === 'Enter') && $('#clearOv').hidden && board) { e.preventDefault(); board.key('open'); }
    else if ((e.key === 'f' || e.key === 'F') && board) board.key('flag');
    else if ((e.key === 'z' && (e.ctrlKey || e.metaKey)) && board && board.dead) { e.preventDefault(); const u = $('#fUndo'); if (u) u.click(); }
    else if (e.key === 'r' || e.key === 'R') $('#cReset').click();
    else if (e.key === 'h' || e.key === 'H') doHint();
    else if ((e.key === 'Enter' || e.key === ' ') && !$('#clearOv').hidden && $('#cNext')) { e.preventDefault(); $('#cNext').click(); }
    else if (e.key === 'Escape') { if (!$('#clearOv').hidden) closeClear(); else $('#pBack').click(); }
  });
  // the logo (2026-12-09 ユーザー「どのタブにいてもタイトル名をクリックするとホームに戻る」): elsewhere → home; on home → the home tab and the top, with a little bounce
  $('#logo').onclick = () => { if (document.body.dataset.screen !== 'home') { goHome(); } else { const l = $('#logo'); l.classList.remove('bump'); void l.offsetWidth; l.classList.add('bump'); setTimeout(() => l.classList.remove('bump'), 700); } if (curTab !== 'daily') { setTab('daily'); tabNav(); } window.scrollTo({ top: 0, behavior: 'smooth' }); };
  // the edge swipe (for the home-screen app, which has no browser back gesture): a finger that starts within 20 px of the left edge
  // and moves right drags the screen along; past a third of the width (or a quick flick) it goes back, otherwise it springs back.
  // Never a stroke on the board: if the touch started a line (the board's pen is down), the swipe is dropped.
  let sw = null;
  const swEnd = (back) => { if (!sw) return; const el = sw.el, w = innerWidth; el.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .22s'; el.style.transform = back ? `translateX(${w}px)` : '';
    if (back) setTimeout(() => { el.style.transition = 'none'; el.style.transform = ''; el.style.boxShadow = ''; appBack(); requestAnimationFrame(() => { el.style.transition = ''; }); }, 220);
    else setTimeout(() => { el.style.transition = ''; el.style.boxShadow = ''; }, 240);
    sw = null; };
  // (2026-12-05 ユーザー「ステージ一覧で戻るが効かない」、何度も再発) only in the home-screen app (no browser around it): in Safari or Chrome the
  // browser's own back swipe from the edge is there, and this one blocked it (preventDefault on the move) and then, on a short quick
  // swipe that the browser would have taken, sprang back without going anywhere — the back swipe seemed dead
  const STANDALONE = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  addEventListener('touchstart', e => {
    sw = null; if (!STANDALONE || e.touches.length !== 1) return; const t0 = e.touches[0], scr = document.body.dataset.screen;
    if (scr === 'home' || t0.clientX > 20 || !$('#mw').hidden || !$('#clearOv').hidden || !$('#rulesWrap').hidden || document.querySelector('.ssk-ov')) return;
    sw = { x0: t0.clientX, y0: t0.clientY, el: document.getElementById(scr), on: false, t0: performance.now(), dx: 0 };
  }, { passive: true, capture: true });
  addEventListener('touchmove', e => {
    if (!sw) return; const t0 = e.touches[0], dx = t0.clientX - sw.x0, dy = t0.clientY - sw.y0;
    if (board && board.penActive) { if (sw.on) swEnd(false); sw = null; return; }
    if (!sw.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > dx) { sw = null; return; } if (dx < 10) return; sw.on = true; sw.el.classList.remove('enter'); sw.el.style.transition = 'none'; sw.el.style.boxShadow = '-10px 0 30px rgba(0,0,0,.18)'; }
    e.preventDefault(); sw.dx = dx; sw.el.style.transform = `translateX(${Math.max(0, dx)}px)`;
  }, { passive: false, capture: true });
  const swUp = () => { if (!sw) return; if (!sw.on) { sw = null; return; } const v = sw.dx / Math.max(1, performance.now() - sw.t0); swEnd(sw.dx > innerWidth / 3 || (v > .6 && sw.dx > 50)); };
  addEventListener('touchend', swUp, { capture: true }); addEventListener('touchcancel', () => swEnd(false), { capture: true });
  // PC: the trackpad's two-finger swipe to the right, the same step back (the screen slides with it); on ホーム's other tabs, back to ホーム
  const openOv = () => !$('#mw').hidden || !$('#clearOv').hidden || !$('#rulesWrap').hidden || document.querySelector('.ssk-ov, [data-hmodal]');
  if (window.WheelBack) WheelBack.init({
    skip: '.hfr-board',   // the board itself is fine: a stroke is a press and drag, never a two-finger swipe (and a stroke in progress blocks it)
    can: () => { const scr = document.body.dataset.screen; if (openOv() || (board && board.penActive)) return false; return scr !== 'home' || curTab !== 'daily'; },
    el: () => { const scr = document.body.dataset.screen, e = scr === 'home' ? null : document.getElementById(scr); if (e) e.classList.remove('enter'); return e; },   // the entrance's fill would hold the transform
    back: () => { if (document.body.dataset.screen !== 'home') appBack(); else if (history.state && history.state.htab) history.back(); else setTab('daily'); },
  });
}
async function boot() {
  applyLang(); applyTheme(); wire();
  SND.on = DB.snd && (isPhone() || (() => { try { return localStorage.getItem('atlas-sfx') !== '0'; } catch (e) { return true; } })());
  try {
    const [C, Hv] = await Promise.all([fetch('stages.json?v=' + (window.MINES_STAGES_V || CLASSIC_V)).then(r => r.json()), fetch('hive.json?v=' + (window.MINES_HIVE_V || HIVE_V)).then(r => r.json())]);
    [C, Hv].forEach(X => { if (X.chapters && !X.levels) X.levels = X.chapters; });
    SETS = { classic: C, hive: Hv, var: null };
  } catch (e) { document.body.insertAdjacentHTML('beforeend', '<p style="padding:20px">stages …</p>'); return; }
  // (変わり種) a chapter a size of each rule's 30 boards (10 small, 10 middle, 10 large), each rule its own course
  // (2026-12-10) a course's chapters in S.ch's order (by difficulty); the added ones (z 4〜6) keep their records under v101〜
  // (2026-12-10 ユーザー「1コース20面を目標に」) a chapter: its first ten (s[a…]) then ten more (s[b…]), so its records 1〜10 stay; q: its place in the course (the chapter's name)
  try { if (window.MinesVariant) { const V = await fetch('variants.json?v=' + VARJ_V).then(r => r.json()); const lv = []; VORDER.forEach(r => { const S = V.sets.find(x => x.k === r), ri = VRULES.indexOf(r); if (!S || ri < 0) return; (S.ch || [[1, 0], [2, 10], [3, 20]]).forEach(([z, a, b], q) => lv.push({ g: VGRP[r], r, z, q: q + 1, kn: r === 'mix' ? 200 + z : z <= 3 ? ri * 3 + z : 100 + ri * 3 + z - 3, s: S.s.slice(a, a + 10).concat(b != null ? S.s.slice(b, b + 10) : []) })); }); if (lv.length) SETS.var = { levels: lv }; } } catch (e) { logErr('variants', e); }
  useSet(SETS[DB.set] ? DB.set : 'hive');
  try { history.replaceState({ scr: 'home' }, ''); } catch (e) {}
  if (window.MinesMetaInit) M = MinesMetaInit({ t, esc, motif: 'hive', achIc: ACH_IC, claimAch, owed, achName, save, SND, openModal, closeModal, toast: toastHome, COIN, fmtN, coinPill, coinFly, bumpCoins, earn, wallet, achList, medal, renderProfile, lineAvatar: () => LINE_AV, onSkin: (I, bp) => { applyTheme(I); if (board) board.setSkin(bp); if (demoB) demoB.setSkin(bp); }, get DB() { return DB; }, get DD() { return DD; }, get LANG() { return LANG; } });
  renderHome(); show('home');
  // first visit of the day: the old book's notice or the welcome gift, then the stamp card (not when a link opens a puzzle)
  const q0 = new URLSearchParams(location.search);
  if (M && !q0.get('stage') && !q0.get('daily') && !q0.get('hive')) { M.migNote() || M.welcomeGift(); M.loginCheck(); }
  // ?stage=L-S / ?daily=e opens straight into a puzzle (links from the portal and the tests)
  const q = new URLSearchParams(location.search);
  if (q.get('hive') && HE.TA[q.get('hive')]) playTA(q.get('hive'));   // (2026-12-05 ハチの巣版の段階1) a hive board, for the checks
  else if (q.get('stage')) { const [l, s] = q.get('stage').split('-').map(n => +n - 1); if (STAGES.levels[l] && STAGES.levels[l].s[s]) play(l, s); }
  else if (q.get('daily')) playDaily(q.get('daily'));
  document.body.classList.add('ready');
}
// (2026-12-06 独立レビュー13) the Atlas's achievement toasts (shared/atlas.js) wait while a dialog, the result card, the rules, the pause
// or a card after a bee is up — they come once it closes
window.atlasAchHold = () => { const up = id => { const e = document.getElementById(id); return !!(e && !e.hidden && e.getClientRects().length); };
  return up('mw') || up('rulesWrap') || up('clearOv') || up('pauseOv') || up('pFail') || [...document.querySelectorAll('.ssk-ov, [data-hmodal], .lpkw, #lvx')].some(x => !x.hidden && x.getClientRects().length); };
window.MinesApp = { NECTA_FACE, playTA, closeClear, get LANG() { return LANG; }, t, get board() { return board; }, ensureBoard, get G() { return G; }, play, playDaily, openRules, ruleCard, techCard, show, E: HE, B: HB, SND, get theme() { return DB.theme; }, applyTheme, get DB() { return DB; }, get M() { return M; } };
boot();
})();
