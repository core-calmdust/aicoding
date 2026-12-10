/* すうじループ — the page: home (continue, today's puzzles, the 20 levels), a level's stages, the play screen, the clear card,
   settings, rankings. Saves in localStorage 'aicoding-slither' (+ '-daily'). The board itself is board.js, the rules tour rules.js. */
(function () {
'use strict';
const HE = window.SlitherEngine, HB = window.SlitherBoard, I = window.SLITHER_I18N;
// the sounds never stop the game (board.js safeSound: a call that throws is noted in the error log, the game goes on)
const SND = HB.safeSound ? HB.safeSound(window.SlitherSound || {}) : (window.SlitherSound || {});
const logErr = HB.logErr || ((w, e) => { try { console.error(w, e); } catch (er) {} });
addEventListener('error', e => logErr('window', e.error || e.message));
addEventListener('unhandledrejection', e => logErr('promise', e.reason));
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
const KEY = 'aicoding-slither';
const DEF = { v: 1, st: {}, vst: {}, vseen: {}, claim: {}, last: null, hints: 5, theme: 'night', snd: true, vib: true, auto: true, name: '', seenRule: {}, cur: null, tot: 0 };
let DB = (() => { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return Object.assign({}, DEF); } })();
if (!DB.vst) DB.vst = {}; if (!DB.vseen) DB.vseen = {};
delete DB.bgm; delete DB.bgmVol;   // the BGM (#4545) was removed (2026-12-03 ユーザー判断): its saved settings are dropped
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} };
/* (2026-12-06 ユーザー「入門をLEVEL1にする」) the small boards' level 「ちいさな輪」 came in front as LEVEL 1, and the LEVEL 1–20 before are
   LEVEL 2–21 now. The stage records (st: clear, ★, time) keep their keys: LEVEL n's stage s is stored under '<n-1>-<s>', the key it had
   as LEVEL n-1 (stKey below), and 「ちいさな輪」 under '0-<s>' — so a save from before shows the same records on the same stages with
   nothing moved, and the account sync (shared/atlas-account.js merges st key by key between devices, old version or new) never mixes two
   numberings. What names a level by its place is moved once, on the first start of this version: the half-done board (cur: 's:0-3' →
   's:1-3'), the 「つづきから」 place (last) and the highest level kept open (op). lvv: 2 says that was done (never twice). The
   LEVEL-complete medals and the ★ ranking count cleared levels and stars: they come out the same. */
const LVV = 2;
function migrateLevels(D) {
  if ((D.lvv || 1) >= LVV) return false;
  if (Array.isArray(D.last) && D.last.length === 2) D.last = [(+D.last[0] || 0) + 1, +D.last[1] || 0];
  if (D.cur && typeof D.cur.k === 'string') { const m = /^s:(\d+)-(\d+)$/.exec(D.cur.k); if (m) D.cur.k = 's:' + (+m[1] + 1) + '-' + m[2]; }
  if (D.op) D.op = (+D.op || 0) + 1;
  D.lvv = LVV; return true;
}
if (migrateLevels(DB)) save();
// (2026-12-07 ユーザー判断「全部作り直す。クリアと★は残し、途中の盤は捨てる。ベストタイムは消す」) the puzzles of every stage and variant are new
// (pv 3): the clears and ★ stay; the best times of the puzzles before (t) are no longer read (the new ones are kept in b); the
// half-done board is dropped (and any half-done board without the puzzle it was drawn on is never restored: restoreCur)
if ((DB.pv || 1) < 3) { DB.cur = null; DB.pv = 3; save(); }
const DKEY = 'aicoding-slither-daily';
let DD = (() => { try { return JSON.parse(localStorage.getItem(DKEY) || '{}') || {}; } catch (e) { return {}; } })();   // { days: { date: { e: {t, h}, … } }, streak, best, last }
DD.days = DD.days || {};
const saveD = () => { try { localStorage.setItem(DKEY, JSON.stringify(DD)); } catch (e) {} };
const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const fmt = ms => { if (ms == null) return '—'; const s = Math.floor(ms / 1000), m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0') + (ms < 600000 ? '.' + Math.floor(ms % 1000 / 100) : ''); };

// ---------------------------------------------------------------- data
let STAGES = null;
let M = null;   // rewards, gacha and the character book (meta.js)
const dailyCache = {};
let DAILY = null;   // daily.json: the three pools (each device shows the same puzzle for a date)
// (2026-12-06 ユーザー「5x4 6x4とかのちょっとコンパクトので良いかも」) かんたん from 2026-12-07: the small boards (daily.json e2, 5×4 and
// 6×4 day by day); the days before keep their 5×5 puzzle (records, rankings and the streak are by date and tier: nothing moves)
const SMALL_FROM = '2026-12-07';
// (2026-12-07 ユーザー「最初からハードルが高い」→ 全部作り直し・今日の問題は公開したその日から) from NEW_FROM the three tiers come from the
// puzzles made from their entrances (daily.json e3 / m3 / h3, tools/gen-small.js · gen-hooks.js); the days before keep theirs
const NEW_FROM = window.SLIT_NEW_FROM || '2026-12-07';
// (2026-12-08 ユーザー「ふつうがちょっと簡単寄り」) ふつう from M4_FROM: 7×7 between かんたん and むずかしい (daily.json m4; band 'normal')
const M4_FROM = window.SLIT_M4_FROM || '2026-12-08';
const poolOf = (d, k) => { if (k === 'm' && d >= M4_FROM && DAILY.m4 && DAILY.m4.length) return 'm4'; if (d >= NEW_FROM && DAILY[k + '3'] && DAILY[k + '3'].length) return k + '3'; if (k === 'e' && d >= SMALL_FROM && DAILY.e2 && DAILY.e2.length) return 'e2'; return k; };
// (2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合はデイリーのふつう〜難しいに取り入れて欲しい」) 変わり種の日: on the days
// shared/dailyvar.js names (engine.js DVAR_PLAN), ふつう / むずかしい come from daily-var.json (tools/gen-daily-var.js: かたち盤・すくない数字,
// read with daily.json) with the rule in J.vr; the other days and かんたん from the pools as before
let DVAR = null;
const dvPick = (d, k) => window.DailyVar && HE.DVAR_PLAN ? DailyVar.pick('slither', d, k, HE.DVAR_PLAN) : null;
const dvOf = (d, k) => { const x = DVAR && dvPick(d, k), L = x && DVAR[k] && DVAR[k][x.r]; return L && L.length ? Object.assign({ vr: x.r }, L[x.j % L.length]) : null; };
const dailyOf = (d, k) => { if (!DAILY) return null; const V = dvOf(d, k); if (V) return V; const p = poolOf(d, k); if (!DAILY[p] || !DAILY[p].length) return null; return DAILY[p][HE.dailyIndex(d, p, DAILY[p].length)]; };
const newDaily = d => d >= NEW_FROM;
const RULE_IC = {
  p: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2.5" stroke-dasharray="3 3"/><path d="M4 4h16v8"/><path d="M10.5 11.5h3"/></svg>',
  c: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M3.5 12h8.5V3.5" /><path d="M5.5 5.5l4 4M8 5.5l1.5 1.5" /></svg>',
  t: '<svg viewBox="0 0 24 24"><path d="M5 19 12 5l7 14"/><path d="M8.5 12.5h7"/><circle cx="12" cy="5" r="1.6"/></svg>',
};
// a level's board size (LEVEL 1 「ちいさな輪」 has two: 5–6×4)
const lvSize = (L, x) => { const ws = [...new Set(L.s.map(J => J.w))].sort((a, b) => a - b); return (ws.length > 1 ? ws[0] + '–' + ws[ws.length - 1] : L.w) + x + L.h; };
const stKey = (l, s) => (STAGES && STAGES.levels[l] && STAGES.levels[l].intro ? 0 : l) + '-' + (s + 1);   // (see migrateLevels: the keys from before stay)
const rec = (l, s) => DB.st[stKey(l, s)];
const clearedIn = l => STAGES.levels[l].s.filter((_, s) => rec(l, s)).length;
const starsIn = l => STAGES.levels[l].s.reduce((a, _, s) => a + ((rec(l, s) || {}).s || 0), 0);
const totalStars = () => STAGES.levels.reduce((a, _, l) => a + starsIn(l), 0);
// (2026-12-02: 50 stages a level) a level opens when 30 of the one before are cleared; levels opened under the old rule (14 of 20)
// stay open (DB.op: the highest level open when the stages grew, set once)
const OPEN_AT = 20;   // (すうじループ: 30 stages a level; 20 of them open the next)
// (2026-12-06) LEVEL 1 「ちいさな輪」 (15 stages) and LEVEL 2 are open from the start (the small boards can be skipped); a level of fewer
// stages opens the next at two thirds of it
const openAt = l => Math.min(OPEN_AT, Math.ceil(STAGES.levels[l].s.length * 2 / 3));
// (2026-12-07 ユーザー「ステージのロックが厳しい。最初からある程度は遊ばせる」: the first chapter of every course is open from the start)
const grpHead = l => { const g = grpOf(STAGES.levels[l]); return STAGES.levels.findIndex(L => grpOf(L) === g) === l; };
const levelOpen = l => l <= 1 || grpHead(l) || l <= (DB.op || 0) || clearedIn(l - 1) >= openAt(l - 1) || clearedIn(l) > 0;
// stage number over all levels (the colour theme of a stage)
let G0 = [];
const gIdx = (l, s) => (G0[l] || 0) + s;
const nStages = () => STAGES.levels.reduce((a, L) => a + L.s.length, 0);
// ★3 target time of a stage (tenths of a second in stages.json; ms here)
const parOf = J => J && J.tm ? J.tm * 100 : 0;
function stageOpen(l, s) { if (!levelOpen(l)) return false; let first = STAGES.levels[l].s.findIndex((_, i) => !rec(l, i)); if (first < 0) return true; return s <= first + 2 || !!rec(l, s); }
function nextStage(l, s) { if (s + 1 < STAGES.levels[l].s.length) return [l, s + 1]; if (l + 1 < STAGES.levels.length) return [l + 1, 0]; return null; }

// ---------------------------------------------------------------- screens
// ---- history (2026-12-02 ユーザー「スワイプで前の画面に戻りたい」): home → a level's stages → a stage. Going deeper pushes an entry,
// so the browser's back (iOS edge swipe, Android back button) comes back inside the game, never off the site; going back inside
// the game (the ← buttons, the edge swipe below) is history.back(), and popstate shows the screen the entry names.
const DEPTH = { home: 0, level: 1, play: 2 };
let navPop = false, navIgnore = 0, appDepth = 0, navFix = null;
// the depths of this game's own entries, oldest first (home → a level → a stage is [0, 1, 2]; the hero's ▶ straight to a stage, [0, 2])
const navStack = [0];
const navState = id => id === 'level' ? { scr: 'level', l: curLevel, lv: LVV } : id === 'play' ? (G && G.mode === 'daily' ? { scr: 'play', d: G.tier } : G && G.mode === 'var' ? { scr: 'play', v: G.vk, s: G.s } : { scr: 'play', l: G ? G.l : 0, s: G ? G.s : 0, lv: LVV }) : { scr: 'home' };
function navNote(id) {
  if (navPop) return;
  const d = DEPTH[id] || 0, st = navState(id);
  // going up by a button (the clear card's 「ステージ一覧」, home): the deeper entries are taken off, not overwritten — overwriting left
  // the stage's entry under the list, so the list's ← came back to the same list once (2026-12-02 ユーザー「はじめの一歩から戻るボタンを
  // 押しても再度はじめの〜に戻ってしまう」). history.go() lands later: that popstate only puts this screen's state on the entry (or a new one over it: ▶ went home → stage, the list comes in between)
  let n = 0; if (d < appDepth && !mHist) while (n < navStack.length - 1 && navStack[navStack.length - 1 - n] > d) n++;
  try {
    if (d > appDepth) { history.pushState(st, ''); navStack.push(d); }
    else if (n) { navStack.length -= n; const add = navStack[navStack.length - 1] < d; if (add) navStack.push(d); navIgnore++; navFix = { st, add }; history.go(-n); }
    else history.replaceState(st, '');
  } catch (e) {}
  appDepth = d;
}
function appBack() { if (appDepth > 0 && history.state && history.state.scr && history.state.scr !== 'home') history.back(); else { renderHome(); show('home'); } }
addEventListener('popstate', e => {
  cancelAuto(); const wasHome = document.body.dataset.screen === 'home';
  // a dialog first: the shared ones (gacha, book, skins — shared code with its own history entry and close) are left to their own
  // handler; this game's own dialog is closed and the screen's entry put back — no screen change either way
  if (navIgnore > 0) { navIgnore--; if (navFix) { try { if (navFix.add) history.pushState(navFix.st, ''); else history.replaceState(navFix.st, ''); } catch (er) {} navFix = null; } return; }   // a go(-n) of navNote: the screen is already shown
  if (e.state && e.state.scr == null) return;   // not one of this game's entries
  if (document.querySelector('.ssk-ov, [data-hmodal]')) return;
  if (!$('#mw').hidden) { closeModal(true); return; }
  const st = Object.assign({}, e.state || { scr: 'home' });
  // (an entry left from before LEVEL 1 「ちいさな輪」 came in front names a level one lower)
  if (typeof st.l === 'number' && st.lv !== LVV && (st.scr === 'level' || st.scr === 'play')) st.l += 1;
  closeOverlays();
  const wasStage = document.body.dataset.screen === 'play' && G && G.mode === 'stage' ? G.l : null;
  if (document.body.dataset.screen === 'play') { saveCur(); stopTimer(); }
  navPop = true;
  try {
    if (st.scr === 'level' && STAGES && typeof st.l === 'string' && VAR) openVSet(st.l.slice(2));
    // the automatic next (or ▶) went on into the next LEVEL on the same entry: back is that level's list, not the one under it
    else if (st.scr === 'level' && STAGES && STAGES.levels[st.l]) { const l = wasStage != null && STAGES.levels[wasStage] ? wasStage : st.l; openLevel(l); if (l !== st.l) try { history.replaceState(navState('level'), ''); } catch (er) {} }
    else if (st.scr === 'play' && STAGES) { if (st.d) playDaily(st.d); else if (st.v && VAR) playVar(st.v, st.s | 0); else play(st.l | 0, st.s | 0); }
    else { G = null; renderHome(); show('home'); if (wasHome && !st.htab && curTab !== 'daily') setTab('daily'); }
  } finally { navPop = false; }
  appDepth = DEPTH[st.scr] || 0;
  while (navStack.length > 1 && navStack[navStack.length - 1] > appDepth) navStack.pop();
  if (navStack[navStack.length - 1] < appDepth) navStack.push(appDepth);
});
// home tabs (2026-12-02 ユーザー「左右スワイプで一つ前のページに戻る」): away from ホーム, one spare entry, pushed on the tap, so the back
// swipe / back button comes to ホーム first, like まいにち数独; back on ホーム to it again takes the spare entry off
function tabNav() {
  if (document.body.dataset.screen !== 'home' || appDepth !== 0) return;
  const spare = !!(history.state && history.state.htab), away = curTab !== 'daily';
  try { if (away && !spare) history.pushState({ scr: 'home', htab: 1 }, ''); else if (!away && spare) { navIgnore++; history.back(); } } catch (e) {}
}
function unpause() { const o = document.getElementById('pauseOv'); if (o) o.hidden = true; if (G) G.paused = false; }
function closeOverlays() {
  unpause();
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
function show(id) { cancelAuto(); if (window.ShareCard && ShareCard.isOpen) ShareCard.close(); if (id !== 'play' || !G || !G.paused) unpause(); if (id !== 'play') { const ov = document.getElementById('clearOv'), lx = document.getElementById('lvx'); if (ov && !ov.hidden) closeClear(); if (lx && !lx.hidden) { lvxT.forEach(clearTimeout); lvxT = []; lx.classList.remove('on', 'out', 'ff'); lx.hidden = true; lx.innerHTML = ''; } } moveTabs(); navNote(id); $$('.screen').forEach(e => { const on = e.id === id; if (on && e.hidden) { e.classList.remove('enter'); void e.offsetWidth; e.classList.add('enter'); } e.hidden = !on; }); document.body.dataset.screen = id; if (id !== 'play') stopTimer(); if (id === 'home') requestAnimationFrame(fitTabs); if (STAGES) renderSG(); window.scrollTo(0, 0); }
// the page's colours follow the skin worn (2026-12-02 ユーザー「ボタンカラーなどはスキンで変わるように（デフォは今のリーフでもいいけど）」):
// the bars, the buttons and the soft fills take the hue of the skin's page colour (light skins: the leaf page; dark skins: the night
// page); no skin, or a skin with almost no colour, keeps the leaf colours. The theme is no longer chosen in the settings.
function hexOklch(h) {
  const n = parseInt(String(h).replace('#', ''), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const l = Math.cbrt(.4122214708 * c[0] + .5363325363 * c[1] + .0514459929 * c[2]), m = Math.cbrt(.2119034982 * c[0] + .6806995451 * c[1] + .1073969566 * c[2]), s = Math.cbrt(.0883024619 * c[0] + .2817188376 * c[1] + .6299787005 * c[2]);
  const a = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, b = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360];
}
const SKIN_VARS = ['--bar', '--bar2', '--acc', '--acc2', '--soft', '--bg', '--card', '--board', '--line', '--mute'];
/* (2026-12-02 ユーザー「ゲーム中は完璧だけどポータル側との見た目の乖離が大きいのでポータルの雰囲気を合わせて欲しい」) the whole app is
   the dark neon of the play screen: every skin gets the night paper in its own hue (the page colour's hue; no skin = the leaf's
   green), the accent a bright tint of that hue. Before, only the dark skins were dark and the rest were white pages. */
function skinVars(I) {
  let h = 178;   // (no skin yet: 緑青 — a verdigris teal, the colour of the icon's ink; 2026-12-04 not the neon cyan of ひとふでライン)
  if (I && typeof I.hue === 'number') h = I.hue;   // this game's own skins (skins.js) give their hue
  else if (I && I.page) { const [, C0, h0] = hexOklch(I.page); if (C0 >= .01) h = Math.round(h0); }
  const o = (L, C, hh = h) => `oklch(${L} ${C} ${Math.round(hh) % 360})`;
  // a light skin (skins.js lite-…): the paper pages, the accent a deeper ink of the hue
  if (I && I.dark === 0) return { '--bar': o(.9, .025), '--bar2': o(.86, .03), '--acc': o(.55, .085), '--acc2': o(.48, .07, h + 50), '--soft': o(.93, .02), '--bg': o(.965, .01), '--card': o(.99, .006), '--board': o(.99, .006), '--line': o(.88, .015), '--mute': o(.5, .02) };
  return { '--bar': o(.3, .05), '--bar2': o(.24, .04), '--acc': o(.78, .095), '--acc2': o(.74, .08, h + 50),   /* (2026-12-04 レビュー「原色寄り」: the accent a muted tint, not a neon) */ '--soft': o(.26, .035), '--bg': o(.15, .02), '--card': o(.2, .022), '--board': o(.18, .02), '--line': o(.31, .03), '--mute': o(.72, .03) };
}
let themeKey = '';
function applyTheme(I) {
  if (I === undefined) I = M && M.skinNow ? M.skinNow() : null;
  const b = document.body, th = I && I.dark === 0 ? 'leaf' : 'night', v = skinVars(I), key = th + JSON.stringify(v || {});
  if (key === themeKey) return; const flip = themeKey && DB.theme !== th; themeKey = key;
  DB.theme = th; b.dataset.theme = th;
  SKIN_VARS.forEach(k => b.style.setProperty(k, v[k]));
  const mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = getComputedStyle(b).getPropertyValue('--bar').trim() || '#33b35d';
  // light ↔ dark: the still pictures of the home and the level are drawn on the other paper
  if (flip && b.dataset.screen === 'home') renderHome();
}
// the bottom tabs on a phone (addendum: スマホの上部メニューと下部タブ): a name that does not fit its button gets smaller, down to 78 %
// (no ellipsis); a name of several words then goes onto two lines at a word break; one long word, down to 70 %
function fitTabs() {
  $$('#tabs button span').forEach(sp => {
    sp.style.fontSize = ''; sp.style.whiteSpace = ''; sp.style.lineHeight = '';
    const b = sp.parentElement; if (!b || !b.offsetWidth) return;
    const room = () => b.clientWidth - 4, base = parseFloat(getComputedStyle(sp).fontSize) || 12;
    if (sp.scrollWidth <= room()) return;
    let k = 1; while (k > .78 && sp.scrollWidth > room()) { k -= .02; sp.style.fontSize = (base * k).toFixed(2) + 'px'; }
    if (sp.scrollWidth <= room()) return;
    if (/\s/.test(sp.textContent.trim())) { sp.style.whiteSpace = 'normal'; sp.style.lineHeight = '1.05'; sp.style.fontSize = (base * .86).toFixed(2) + 'px'; return; }
    while (k > .7 && sp.scrollWidth > room()) { k -= .02; sp.style.fontSize = (base * k).toFixed(2) + 'px'; }
  });
}
// the series line over the logo: never under 12 px (2026-12-04 レビュー); a name that does not fit at 12 px is left out (as under 370 px)
function fitSeries() {
  const se = document.querySelector('.top .series'); if (!se) return; se.style.fontSize = ''; se.style.display = '';
  if (!se.offsetWidth || se.scrollWidth <= se.clientWidth) return;
  const base = parseFloat(getComputedStyle(se).fontSize) || 12;
  for (let f = base; f >= 12 && se.scrollWidth > se.clientWidth; f -= .25) se.style.fontSize = Math.max(12, f) + 'px';
  if (se.scrollWidth > se.clientWidth) se.style.display = 'none';
}
addEventListener('resize', () => { clearTimeout(fitTabs.t); fitTabs.t = setTimeout(() => { fitTabs(); fitSeries(); }, 80); });
function applyLang() {
  document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  $$('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); e.setAttribute('aria-label', t(e.dataset.i18nTitle)); });
  document.title = t('title');
  requestAnimationFrame(() => { fitTabs(); fitSeries(); });
}

// ---------------------------------------------------------------- home
let curTab = null;
function nextOpen() {
  const last = DB.last && STAGES.levels[DB.last[0]] ? DB.last : [0, 0];
  let [cl, cs] = last; if (rec(cl, cs)) { const n = nextStage(cl, cs); if (n && stageOpen(n[0], n[1])) [cl, cs] = n; }
  return [cl, cs];
}
// a part of home that throws never keeps the way home shut (‹, ホーム, back all call this before show('home'))
function renderHome() { try { renderHome0(); } catch (e) { logErr('renderHome', e); } }
function renderHome0() {
  const [cl, cs] = nextOpen(), fresh = !Object.keys(DB.st).length, J = STAGES.levels[cl].s[cs];
  $('#heroCap').textContent = fresh ? t('h.first') : 'LEVEL ' + (cl + 1) + ' · STAGE ' + (cs + 1);
  $('#heroTitle').textContent = t('lv.' + (cl + 1));
  const P = HE.parse(J);
  $('#heroSub').innerHTML = `<span>${P.w} × ${P.h}</span><span>${esc(t('h.nums', { n: [...P.clue].filter(x => x >= 0).length }))}</span>${(STAGES.levels[cl].r || '') ? `<i class="ric r${STAGES.levels[cl].r}" role="img" title="${esc(t('rule.' + STAGES.levels[cl].r))}" aria-label="${esc(t('rule.' + STAGES.levels[cl].r))}">${RULE_IC[STAGES.levels[cl].r]}</i>` : ''}`;
  $('#heroGo').innerHTML = `${esc(fresh ? t('h.start') : t('h.cont'))} <span class="arw">▶</span>`;
  $('#heroGo').onclick = () => play(cl, cs);
  // the hero's right side (PC): this LEVEL's progress and the whole count
  { const hs = $('#heroSide'), c = clearedIn(cl), n = STAGES.levels[cl].s.length;
    if (hs) hs.innerHTML = `<div class="hsr"><svg class="bigring" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="v" cx="22" cy="22" r="19" style="stroke-dasharray:${(c / n * 119.4).toFixed(1)} 119.4"/></svg><b class="num">${c}</b><small class="num">/${n}</small></div>
      <div class="hsl"><span>LEVEL ${cl + 1} ★</span><b class="num">${starsIn(cl)}<small>/${n * 3}</small></b></div><div class="hsl"><span>${esc(t('r.cleared'))}</span><b class="num">${Object.keys(DB.st).length}<small>/${nStages()}</small></b></div>`; }
  // the live figure: this stage, or — while the stages are tiny — a fuller hand-made figure from the levels just ahead
  let DJ = J, tag = '';   // (2026-12-06 ユーザー「盤面表示のところのレベル表記は不要（下にあるし）」) no LEVEL on the picture: the line under it says it
  $('#heroTag').textContent = tag;
  startDemo(DJ, HB.sceneOf(gIdx(cl, cs)));
  renderProfile();
  renderLevels();
  if (!curTab) curTab = DB.tab || 'daily';   // ホーム holds つづきから too, so a first visit starts there
  setTab(curTab, true);
}
// the pill follows its tab when the tab's size changes (web fonts arriving, language, window size)
function placePill() { const b = $(`#tabs button[data-t="${curTab}"]`), pill = $('#tabs .tabpill'); if (b && pill) { pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft}px)`; } }
if (window.ResizeObserver) addEventListener('DOMContentLoaded', () => { const tb = document.getElementById('tabs'); if (tb) { const ro = new ResizeObserver(placePill); tb.querySelectorAll('button').forEach(x => ro.observe(x)); } });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placePill());
// the little boards' numbers are in Jost (canvas): once it is here, the home's pictures are drawn again
if (document.fonts && document.fonts.load) document.fonts.load('600 20px "Jost"').then(() => { if (STAGES && document.body.dataset.screen === 'home') try { renderHome(); } catch (e) {} }).catch(() => {});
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
  box.innerHTML = `<div class="card mecard"><div class="megrid">${items.map(([k, l, dot]) => `<button type="button" data-me="${k}">${ic[k]}<b>${esc(l)}</b>${dot ? '<i class="gdot"></i>' : ''}</button>`).join('')}</div></div><div class="card mecal" id="meCal"></div><div class="card mesec" id="meSec"></div>`;
  const cal = $('#dCal'), secs = $$('#dailyP .dlow .dsec');
  if (cal) { $('#meCal').replaceWith(cal); cal.classList.add('mecal'); }
  secs.forEach(x => $('#meSec').appendChild(x)); if (!secs.length) $('#meSec').remove();
  $$('#meP [data-me]').forEach(b => b.onclick = () => { const k = b.dataset.me; if (k === 'ga') M.openGacha(); else if (k === 'zk') M.openZukan(); else if (k === 'rk') openRank('e'); else if (k === 'ach') { DB.achSeen = achList().filter(a => a.done).length; save(); openAch(); } else if (k === 'set') openSettings(); else openRules(0); });
}
function meDot() { const b = $('#tabs button[data-t="me"]'); if (!b || !STAGES) return; b.classList.toggle('dot', !!(pendingAch().length || (M && M.ok && M.freeTen()))); }
addEventListener('resize', () => { if (curTab === 'me' && !narrowHome() && document.body.dataset.screen === 'home') setTab('daily', true); });
function setTab(k, quiet) {
  if (k === 'me' && !narrowHome()) k = 'daily';
  curTab = k; if (DB.tab !== k) { DB.tab = k; save(); }
  const hw = $('.hwrap'); if (hw) hw.dataset.tab = k; if (k === 'daily') requestAnimationFrame(() => fitRkB()); meDot();
  $$('#tabs button').forEach(b => { const on = b.dataset.t === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $$('.tabp').forEach(p => { p.hidden = p.dataset.p !== k; if (!p.hidden && !quiet) { p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); } });
  const b = $(`#tabs button[data-t="${k}"]`), pill = $('#tabs .tabpill');
  if (b && pill) { pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft}px)`; }
  if (k === 'daily') renderDailyTab(); else if (k === 'rec') renderRecords(); else if (k === 'me') renderMe(); else if (k === 'var') renderVar();
  if (STAGES) renderSG();
}
// ---- the stage list (2026-12-02, まいにち数独's コレクション): one panel with the overall bar, the five groups (by rule) with their
// progress, and a card per LEVEL with its own bar. Phones: two columns, and a row of group chips fixed above the tab bar shows one group.
const GROUPS = [['p', '#7fd6a0'], ['c', '#6fb4ff'], ['t', '#ff9a6b']];
const grpOf = L => (L.g >= 4 ? 't' : L.g >= 3 ? 'c' : 'p');
const grpName = g => t('g.' + g);
// the stage tab's chapters follow the LEVELs in order (2026-12-04: grade-2 and grade-3 LEVELs now take turns): a chapter starts at the
// LEVEL that brings its technique (STAGES.levels[l].r) and runs to the next one; each LEVEL's card keeps the mark of its own grade
const chapOf = l => { let g = 'p'; for (let i = 0; i <= l && i < STAGES.levels.length; i++) if (STAGES.levels[i].r) g = STAGES.levels[i].r.slice(-1); return g; };
function grpList() {
  return GROUPS.map(([g, col]) => { const ls = STAGES.levels.map((L, l) => l).filter(l => chapOf(l) === g);
    return { g, col, ls, n: ls.reduce((a, l) => a + clearedIn(l), 0), L: ls.reduce((a, l) => a + STAGES.levels[l].s.length, 0), open: ls.some(levelOpen) }; }).filter(x => x.ls.length);
}
function lvCard(l) {
  const L = STAGES.levels[l], open = levelOpen(l), c = clearedIn(l), s = starsIn(l), n = L.s.length, pct = c / n;
  const ic = `<i class="ric r${grpOf(L)}" title="${esc(t('g.' + grpOf(L)))}">${RULE_IC[grpOf(L)]}</i><span class="lvsz num">${lvSize(L, '×')}</span>`;
  return `<button class="lv${open ? '' : ' lock'}${c === n ? ' full' : ''}" data-l="${l}" style="--i:${l}" ${open ? '' : 'aria-disabled="true"'}>
      <span class="lvart"><canvas class="lvcv"></canvas>${open ? `<svg class="lvring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5"/><circle class="v" cx="18" cy="18" r="15.5" style="stroke-dasharray:${(pct * 97.4).toFixed(1)} 97.4"/></svg>` : ''}</span>
      <span class="lvtx"><span class="lvno">LEVEL ${l + 1}</span><b class="lvnm">${esc(t('lv.' + (l + 1)))}</b><span class="lvr">${ic}${open && c ? `<span class="lvst">★ ${s}<small>/${n * 3}</small></span>` : ''}</span>
        <span class="lvpg"><span class="lvpb"><i style="width:${(pct * 100).toFixed(1)}%"></i></span><small class="num">${c}/${n}</small></span></span>
      ${open ? '' : '<span class="lk"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>'}</button>`;
}
function renderLevels() {
  const g = $('#lvGrid'), gs = grpList(), all = nStages(), done = Object.keys(DB.st).length;
  g.innerHTML = `<div class="sth"><h2>${esc(t('h.levels'))}</h2><small>${esc(t('h.stcount', { l: STAGES.levels.length, n: nStages() }))}</small></div>
    <div class="stbar"><span class="lvpb"><i style="width:${(done / all * 100).toFixed(1)}%"></i></span><b class="num">${done} / ${all}</b></div>
    <div class="stjump">${gs.map(x => `<button type="button" data-j="${x.g}" style="--tc:${x.col}" class="${x.n >= x.L ? 'done' : ''}${x.open ? '' : ' lkd'}"><b>${esc(grpName(x.g))}</b><small class="num">${x.n}/${x.L}</small></button>`).join('')}</div>
    ${gs.map(x => `<section class="stg" data-sg="${x.g}" style="--tc:${x.col}"><div class="stgh"><b>${esc(grpName(x.g))}</b><span>${esc(t('g.' + x.g + '.s'))}</span><small class="num">${x.n}/${x.L}</small></div>
      <div class="lvgrid">${x.ls.map(lvCard).join('')}</div></section>`).join('')}`;
  $$('#lvGrid .lv').forEach(b => { b.onclick = () => { const l = +b.dataset.l; if (!levelOpen(l)) { toastHome(t('h.locked', { n: l }), b); return; } openLevel(l); }; });
  $$('#lvGrid .stjump button').forEach(b => { b.onclick = () => { const e = $(`#lvGrid .stg[data-sg="${b.dataset.j}"]`); if (e) e.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }; });
  requestAnimationFrame(() => $$('#lvGrid .lv').forEach(b => { const l = +b.dataset.l, L = STAGES.levels[l], pick = L.s[Math.min(L.s.length - 1, 12)]; HB.thumb(b.querySelector('canvas'), HE.parse(pick), 'night', { ink: clearedIn(l) >= L.s.length ? 1 : 0, pal: HB.palOfStage(gIdx(l, 0)), pad: 6 }); }));
  renderSG();
}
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
  bar.innerHTML = gs.map(x => `<button type="button" data-sg="${x.g}" style="--tc:${x.col}" class="${x.g === sel ? 'on' : ''}${x.n >= x.L ? ' done' : ''}${x.open ? '' : ' lkd'}" aria-pressed="${x.g === sel}"><b>${esc(grpName(x.g))}</b><small class="num">${x.n}/${x.L}</small></button>`).join('');
  const cur = bar.querySelector('.on'); if (cur) bar.scrollLeft = Math.max(0, cur.offsetLeft - (bar.clientWidth - cur.offsetWidth) / 2);
  bar.querySelectorAll('button').forEach(b => { b.onclick = () => { if (b.dataset.sg === sel) return; DB.sg = b.dataset.sg; save(); renderSG(); window.scrollTo(0, 0); }; });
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
  add('s', 'a.s', tot, [30, 150, 450, 900, 1800], 's');
  add('p', 'a.p', three, [10, 60, 200, 600], 'p');
  add('l', 'a.l', full, [1, 5, 10, 20], 'l');
  add('d', 'a.d', days, [1, 7, 30, 100], 'd');
  add('k', 'a.k', best, [3, 7, 30], 'k');
  if (M) M.extraAch().forEach(a => A.push(a));
  return A;
}
const ACH_IC = {
  c: '<path d="M5 13l4 4L19 7"/>', s: '<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8 6.8 19.5l1-5.8-4.2-4.1 5.8-.8z"/>',
  p: '<path d="M4 17l3-9 5 6 5-6 3 9z"/>', l: '<path d="M5 20V5h10l-2 4 2 4H5"/>', d: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 15l2 2 4-4"/>',
  k: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 1 2 2 3 3 2-1-2-1-5 0-7z"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 14h2M12 14h2M16 14h0M8 17h2"/>',
  rk: '<path d="M10 20V9h4v11M4 20v-6h4v6M16 20v-8h4v8"/>',
  face: '<circle cx="12" cy="12" r="8"/><path d="M9 10h0M15 10h0M9 14.5c1.6 1.6 4.4 1.6 6 0"/>',
  stamp: '<rect x="4.5" y="4.5" width="15" height="15" rx="3"/><path d="M8 12.5l2.6 2.6L16 9.5"/>',
  gacha: '<circle cx="12" cy="10" r="6"/><path d="M6 10h12M8 20h8l-1-4H9z"/>',
};
// a medal: achieved — the full metal of its rank (bronze / silver / gold / purple); not yet — a pale grey disc whose rim keeps a
// thin ring of the rank's colour (you can tell which medal it will be, and at a glance that it is not yours yet)
const medal = (a, big) => `<span class="medal t${Math.min(3, a.tier)}${a.done ? ' done' : ' lock'}${big ? ' big' : ''}"><svg viewBox="0 0 24 24">${ACH_IC[a.ic]}</svg></span>`;
const ACH_GROUPS = [['c', ['c']], ['s', ['s', 'p']], ['l', ['l']], ['d', ['d']], ['k', ['k']], ['coll', ['coll']]];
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
  AxBook.ach({ open: openModal, $, $$, esc, t, lang: () => LANG, game: t('title'), av: () => M ? M.avatarHtml() : LINE_AV, motif: 'loop', groups: ACH_GROUPS,
    tabIc: k => ACH_IC[ACH_TABIC[k] || k], list: achList, owed, claimed: a => DB.claim[a.id], medal, name: achName, COIN, fmtN, coinPill,
    claim: claimAch, after: renderProfile, tap: () => { if (SND.tap) SND.tap(); }, tab });
}
const ACH_TABIC = { coll: 'face', t: 'tm' };
// ---- the profile card: who, how far, and the shortcuts
const LINE_AV = '<svg viewBox="0 0 64 64"><defs><linearGradient id="pavg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--acc)"/><stop offset="1" stop-color="var(--acc2)"/></linearGradient></defs><rect width="64" height="64" rx="18" fill="url(#pavg)"/><path d="M12 44C17 18 29 16 33 31S49 49 53 21" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="12" cy="44" r="4.5" fill="#fff"/><circle cx="53" cy="21" r="4.5" fill="#fff"/></svg>';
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
  const tot = totalStars(), cl = Object.keys(DB.st).length;
  const A = achList(), doneA = A.filter(a => a.done).length, np = pendingAch().length, free = M && M.freeTen();
  el.innerHTML = `<button type="button" class="pav" id="pAv" aria-label="${esc(t('zk.title'))}">${M ? M.avatarHtml() : LINE_AV}</button>
    <div class="pnm"><button class="pname" id="pName" type="button">${esc(DB.name || t('p.guest'))}<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button><button type="button" class="ptitle" id="pTitle">${esc(M ? t('tt.' + M.titleNow()) : 'LEVEL 1')}</button></div>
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
  if (ON && ON.available && DB.name) ON.mine('slit/s', 's', false).then(m => { const e = $('#pRank'); if (e && m) { e.textContent = '#' + m.rank; if (!DB.bestRank || m.rank < DB.bestRank) { DB.bestRank = m.rank; save(); achDot(); } } }).catch(() => {});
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
  const d = today(), r0 = DD.days[d] || {}, tiers = ['e', 'm', 'h'], dvx = { m: dvOf(d, 'm'), h: dvOf(d, 'h') };   // (変わり種の日: a badge on the card)
  const live = DD.last && (DD.last === d || DD.last === ymd(new Date(Date.now() - 864e5))), stk = live ? DD.streak || 0 : 0;
  const dateL = new Intl.DateTimeFormat(LANG === 'zh-TW' ? 'zh-TW' : LANG, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' }).format(new Date());
  $('#dailyP').innerHTML = `<div class="dcols"><div class="card dmain">
      <div class="dtop"><h3><svg viewBox="0 0 24 24"><path d="M4 18 10 6l4 8 3-5 3 9"/></svg>${esc(t('d.title'))}</h3><button type="button" class="drkb" id="dRkB" aria-label="${esc(t('d.todayRank'))}" title="${esc(t('d.todayRank'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="6" width="6" height="15" rx="1.5" fill="#ffcd4d"/><rect x="2.5" y="11" width="6" height="10" rx="1.5" fill="#c9d3e0"/><rect x="15.5" y="13" width="6" height="8" rx="1.5" fill="#e09a62"/></svg><span>${esc(t('rk.title'))}</span></button></div>
      <div class="dsub"><b>${esc(dateL)}</b><span class="dchip">${stk ? `<span class="flame sm"></span>${esc(t('d.streak', { n: stk }))}` : `<span class="flame sm"></span>${esc(t('d.start'))}`}</span></div>
      <div class="dcards">${tiers.map((k, i) => { const r = r0[k]; return `<div class="dcw">${r && window.ShareCard ? `<button type="button" class="dshr" data-k="${k}" aria-label="${esc(ShareCard.TX[LANG] ? ShareCard.TX[LANG].btn : ShareCard.TX.en.btn)}" title="${esc(ShareCard.TX[LANG] ? ShareCard.TX[LANG].btn : ShareCard.TX.en.btn)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/></svg></button>` : ''}<button class="dcard${r ? ' ok' : ''}${dvx[k] ? ' dv' : ''} t${i}" data-k="${k}" style="--i:${i}${dvx[k] ? `;--v1:${VCOL[dvx[k].vr][0]};--v2:${VCOL[dvx[k].vr][1]}` : ''}"><span class="dart"><canvas></canvas>${r ? '<span class="dchk">✓</span>' : ''}${dvx[k] ? `<span class="dvr" title="${esc(t('v.title') + ' · ' + t('v.' + dvx[k].vr))}"><i class="ric rv">${VIC[dvx[k].vr]}</i><b>${esc(t('v.' + dvx[k].vr + '.s'))}</b></span>` : ''}</span>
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
  $$('#dailyP .dshr').forEach(b => { b.onclick = e => { e.stopPropagation(); const r = (DD.days[today()] || {})[b.dataset.k]; if (r) shareResult({ mode: 'daily', date: today(), tier: b.dataset.k, ms: r.t, stars: r.h ? 1 : 3 }); }; });
  $$('#dRkT button').forEach(b => { b.onclick = () => { $$('#dRkT button').forEach(x => x.classList.toggle('on', x === b)); miniRank(b.dataset.k); }; });
  const wireCal = () => { const p = $('#calPrev'), n = $('#calNext'); if (p) p.onclick = () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); $('#dCal').innerHTML = monthCal(); wireCal(); }; if (n) n.onclick = () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); $('#dCal').innerHTML = monthCal(); wireCal(); }; };
  wireCal(); miniRank('e');
  // the day's figures and their rules (built while idle, or now)
  const idle = window.requestIdleCallback || (f => setTimeout(f, 60)), rules = {};
  tiers.forEach((k, i) => idle(() => { const J = dailyOf(d, k), cv = $(`#dailyP .dcard[data-k="${k}"] canvas`); if (!J || !cv) return; HB.thumb(cv, HE.parse(J), 'night', { ink: r0[k] ? 1 : 0, pal: HB.palOfDaily(d, k), win: { e: 4, m: 5, h: 5 }[k] || 5 }); }, { timeout: 500 + i * 250 }));
  // (a rule day: the board's line names its rule, and a tap opens the rule's card with the small board to try)
  { const el = $('#dRules'); if (el) { el.innerHTML = `<h4>${esc(t('d.boards'))}</h4>` + tiers.map(k => { const J = dailyOf(d, k); if (!J) return ''; const g = J.g >= 4 ? 't' : J.g >= 3 ? 'c' : 'p';
    if (J.vr) return `<button type="button" class="drule dvar" data-vk="${J.vr}" style="--v1:${VCOL[J.vr][0]};--v2:${VCOL[J.vr][1]}"><i class="ric rv">${VIC[J.vr]}</i><div><b>${esc(t('d.' + k))} · ${J.w}×${J.h}</b><span>${esc(t('v.title'))} · ${esc(t('v.' + J.vr))} · ${esc(t('g.' + g))}</span></div></button>`;
    return `<div class="drule"><i class="ric r${g}">${RULE_IC[g]}</i><div><b>${esc(t('d.' + k))} · ${J.w}×${J.h}</b><span>${esc(t('g.' + g))}</span></div></div>`; }).join(''); el.querySelectorAll('[data-vk]').forEach(b => { b.onclick = () => vTutor(b.dataset.vk); }); } }
}
async function miniRank(k) {
  const el = $('#dRk'); if (!el) return;
  if (!ON || !ON.available) { el.innerHTML = `<p class="rmsg sm">${esc(t('rk.prep'))}</p>`; return; }
  el.innerHTML = `<p class="rmsg sm">${esc(t('rk.loading'))}</p>`;
  try { const rows = await ON.top(`slit/d/${today()}/${k}`, 5, 't', true); if ($('#dRk') !== el) return;
    el.innerHTML = rows.length ? `<ol>${rows.map((r, i) => `<li class="${r.uid === ON.uid ? 'me' : ''}"><span class="rk">${i + 1}</span>${M ? M.rankAvatar(r.i) : ''}<span class="rn">${esc(r.n)}</span><b class="num">${fmt(r.t)}</b></li>`).join('')}</ol>` : `<p class="rmsg sm">${esc(t('d.rankNone', { d: t('d.' + k) }))}</p>`; }
  catch (e) { if ($('#dRk') === el) el.innerHTML = `<p class="rmsg sm">${esc(t('rk.err'))}</p>`; }
}
function renderRecords() {
  const tot = totalStars(), cl = Object.keys(DB.st).length, days = Object.keys(DD.days).length, max = nStages() * 3;
  const ring = (v, m) => `<svg class="bigring" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="v" cx="22" cy="22" r="19" style="stroke-dasharray:${(v / m * 119.4).toFixed(1)} 119.4"/></svg>`;
  const tile = (n, l, extra = '') => `<div class="rtile card">${extra}<b class="num">${n}</b><small>${esc(l)}</small></div>`;
  const A = achList();
  $('#recP').innerHTML = `<div class="rtiles">${tile(tot, t('r.stars'), ring(tot, max))}${tile(cl + '<small>/' + nStages() + '</small>', t('r.cleared'))}${tile(days, t('r.days'))}${tile(DD.best || DD.streak || 0, t('r.best'))}${tile(DB.hints, t('r.hints'))}</div>
    <div class="card rbars"><div class="dch"><b>${esc(t('r.levels'))}</b></div><div class="bars">${STAGES.levels.map((L, l) => { const s = starsIn(l); return `<span class="bar${levelOpen(l) ? '' : ' lock'}" title="LEVEL ${l + 1} ★${s}"><i style="height:${(s / (L.s.length * 3) * 100).toFixed(1)}%"></i><em>${l + 1}</em></span>`; }).join('')}</div></div>
    <div class="card rach"><div class="dch"><b>${esc(t('a.title'))}</b><span class="num">${A.filter(a => a.done).length}/${A.length}</span></div>
      ${pendingAch().length ? `<button type="button" class="claimbar" id="recClaim">${COIN}<span>${esc(t('a.claimN', { n: pendingAch().length }))}</span><b>${esc(t('a.claimAll'))}</b></button>` : ''}
      <div class="rachg">${ACH_GROUPS.map(([k, gs]) => { const L = A.filter(a => gs.includes(a.g)); return `<button type="button" class="rach1" data-k="${k}"><span class="rachn">${esc(t('at.' + k))}<small class="num">${L.filter(a => a.done).length}/${L.length}</small></span><span class="rachm">${L.map(a => medal(a)).join('')}</span></button>`; }).join('')}</div></div>`;
  $$('#recP .rach1').forEach(b => b.onclick = () => openAch(b.dataset.k));
  const rc = $('#recClaim'); if (rc) rc.onclick = () => { claimAch(pendingAch().map(a => a.id), rc); renderRecords(); renderProfile(); };
}
// the hero's live figure: a pen draws the next stage by itself, glows, rewinds and starts again (silent; it rests after a few rounds)
let demoB = null, demoRun = 0, demoLoops = 0;
function startDemo(J, scene) {
  const cv = $('#heroDemo'); if (!cv) return;
  if (!demoB) demoB = HB.create(cv, { mini: true, topGap: () => { const g = $('#heroTag'); return g && g.textContent ? g.offsetTop + g.offsetHeight + 14 : 0; }, theme: DB.theme, sound: null, haptics: () => false, onDone: () => { const id = demoRun; setTimeout(() => { if (id !== demoRun) return; demoB.load(demoB.puzzle); setTimeout(() => { if (id === demoRun) demoLoop(id); }, 900); }, 1500); } });
  demoB.setTheme(scene || 'leaf'); const hd = cv.closest('.hdemo'); if (hd) hd.style.setProperty('--hfb', HB.SCENES[scene || 'leaf'].bg);
  const id = ++demoRun; demoLoops = 0;
  requestAnimationFrame(() => { demoB.load(HE.parse(J)); setTimeout(() => { if (id === demoRun) demoLoop(id); }, 700); });
}
function demoLoop(id) {
  if (id !== demoRun || !demoB || !demoB.puzzle) return;
  const alive = () => id === demoRun && document.body.dataset.screen === 'home' && !document.hidden;
  if (!alive() || demoLoops++ >= 3) return;
  const P = demoB.puzzle, sol = HE.solution(P), G2 = P.G, order = [], used = new Uint8Array(sol.length);
  // the answer's edges in walking order
  let e = sol.findIndex(v => v), p = e >= 0 ? G2.edgeP[e * 2 + 1] : -1;
  while (e >= 0 && !used[e]) { used[e] = 1; order.push(e); let nx = -1; for (const f of G2.ptList[p]) if (f !== e && sol[f] && !used[f]) { nx = f; break; } if (nx < 0) break; p = G2.edgeP[nx * 2] === p ? G2.edgeP[nx * 2 + 1] : G2.edgeP[nx * 2]; e = nx; }
  const dt = Math.max(55, Math.min(140, 3200 / Math.max(1, order.length)));
  let i = 0; const step = () => { if (!alive()) return; if (i < order.length) { demoB.set([[order[i++], 1]], 'demo'); setTimeout(step, dt); } };
  setTimeout(step, 200);
}

// ---------------------------------------------------------------- level (a stage map: the tiles joined by one stroke, inked as far as cleared)
let curLevel = 0;
function openLevel(l) {
  curLevel = l; show('level');
  const L = STAGES.levels[l];
  $('#lvTitle').innerHTML = `<small>LEVEL ${l + 1} · ${clearedIn(l)}/${L.s.length} · ★ ${starsIn(l)}/${L.s.length * 3}</small><b>${esc(t('lv.' + (l + 1)))}</b>`;
  $('#lvInfo').innerHTML = `<span class="rtag r${grpOf(L)}">${RULE_IC[grpOf(L)]}${esc(t('g.' + grpOf(L)))}</span><span class="rtag">${lvSize(L, ' × ')}</span>`;
  let nextS = L.s.findIndex((_, s) => !rec(l, s));
  const g = $('#stGrid'); g.innerHTML = L.s.map((J, s) => { const r = rec(l, s), open = stageOpen(l, s);
    return `<button class="stt${r ? ' done' : ''}${open ? '' : ' lock'}${s === nextS ? ' next' : ''}${J.t ? ' hand' : ''}" data-s="${s}" style="--i:${s}"><canvas></canvas><span class="sno">${s + 1}</span><span class="sst">${r ? '★'.repeat(r.s) + '<em>' + '★'.repeat(3 - r.s) + '</em>' : ''}</span>${r && r.t ? `<span class="stm">${fmt(r.t)}</span>` : ''}${J.t ? `<span class="sname">${esc(t('shape.' + J.t))}</span>` : ''}</button>`; }).join('');
  $$('#stGrid .stt').forEach(b => { b.onclick = () => { const s = +b.dataset.s; if (!stageOpen(l, s)) { toastHome(t('h.slock'), b); return; } play(l, s); }; });
  snake();
  requestAnimationFrame(() => { $$('#stGrid .stt').forEach(b => { const s = +b.dataset.s; HB.thumb(b.querySelector('canvas'), HE.parse(L.s[s]), 'night', { ink: rec(l, s) ? 1 : 0, pal: HB.palOfStage(gIdx(l, s)) }); }); drawMap(l); toNext(); });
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
onRealResize(() => { if (document.body.dataset.screen === 'level') { snake(); if (typeof curLevel === 'string') { const k = curLevel.slice(2), S = vSet(k); if (S) drawMap(null, S.s.map((_, s) => vRec(k, s))); } else drawMap(curLevel); } if (document.body.dataset.screen === 'home') setTab(curTab, true); });


// ---------------------------------------------------------------- 変わり種 (variant sets, 2026-12-02 ユーザー「ひとふで：こちらも変わり種問題集が欲しい」)
// variants.json (loaded when the stage tab first shows): 8 rules × 60 puzzles. A set opens after a number of stages are cleared;
// inside a set the stages open like a level's (the first not cleared and two more). Records DB.vst['<rule>-<n>'] = { s, t }.
// The first time a set is opened, a short tutorial with a small board of the rule (vTutor).
let VAR = null, varLoading = null;
const VKEYS = ['shape', 'time', 'few'];
const VOPEN = [0, 30, 60];   // stages cleared to open each set (2026-12-07: the first set is open from the start)
const VBASE = 600;            // the variants' numbers after the 600 stages (colour themes and sounds)
const VIC = {
  shape: '<svg viewBox="0 0 24 24"><path d="M12 20.5 4.2 12.7a4.6 4.6 0 0 1 6.5-6.5L12 7.5l1.3-1.3a4.6 4.6 0 0 1 6.5 6.5z"/></svg>',
  time: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4.5l3 2M9.5 2.5h5"/></svg>',
  few: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="3" stroke-dasharray="3.2 2.6"/><path d="M11 9.5l1.6-1.2v7.4"/></svg>',
};
// the colour of each set's card (a pair, light → deep)
const VCOL = { shape: ['#ffb3c2', '#e0466b'], time: ['#ffc4a3', '#e2622d'], few: ['#c8b6ff', '#7b5cd6'] };
function loadVar() {
  if (VAR || varLoading) return varLoading;
  varLoading = fetch('variants.json?v=' + (window.SLIT_VAR_V || 1)).then(r => r.ok ? r.json() : null).catch(() => null).then(j => { VAR = j; return j; });
  return varLoading;
}
const vSet = k => VAR && VAR.sets.find(x => x.k === k);
const vRec = (k, s) => DB.vst[k + '-' + (s + 1)];
const vCleared = k => { const S = vSet(k); return S ? S.s.filter((_, s) => vRec(k, s)).length : 0; };
const vStars = k => { const S = vSet(k); return S ? S.s.reduce((a, _, s) => a + ((vRec(k, s) || {}).s || 0), 0) : 0; };
const vOpen = k => Object.keys(DB.st).length >= VOPEN[VKEYS.indexOf(k)] || Object.keys(DB.vst).some(x => x.startsWith(k + '-'));
function vStageOpen(k, s) { if (!vOpen(k)) return false; const S = vSet(k); const first = S.s.findIndex((_, i) => !vRec(k, i)); if (first < 0) return true; return s <= first + 2 || !!vRec(k, s); }
// 2026-12-02 ユーザー「ライン変わり種：ステージの横にタブで移すようにしてください」: the sets have their own home tab next to ステージ
// (まいにち数独 の 変わり種 tab), instead of a section under the 24 LEVEL cards
function renderVar() {
  const sec = $('#varSec'); if (!sec) return;
  if (!VAR) { loadVar().then(j => { if (j && curTab === 'var') renderVar(); }); return; }
  const tot = VAR.sets.reduce((a, S) => a + S.s.length, 0), done = VAR.sets.reduce((a, S) => a + vCleared(S.k), 0), cl = Object.keys(DB.st).length;
  // (2026-12-02 ユーザー「ラインの変わり種もさんすうと同じスタイルに」) さんすうクロス's 変わり種: the head (title, rules · puzzles, ★ chip),
  // the whole bar, then picture cards (the set's figure large on its colour, the rule's mark, name, two lines, ★ and clears, a bar)
  const allSt = VAR.sets.reduce((a, S) => a + vStars(S.k), 0);
  sec.innerHTML = `<div class="card vpanel"><div class="vhead"><h2><svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2"/><circle cx="17" cy="7.2" r="3.8"/><path d="M7.2 13.5 11 20.5H3.4z"/><path d="M14 14l6 6M20 14l-6 6"/></svg>${esc(t('v.title'))}</h2><span class="vsub">${esc(t('v.sub', { k: VAR.sets.length, n: tot }))}</span><span class="vchip">★ <b class="num">${allSt}</b></span></div>
    <div class="stbar"><span class="lvpb"><i style="width:${(done / tot * 100).toFixed(1)}%"></i></span><b class="num">${done} / ${tot}</b></div>
    <div class="vgrid">${VAR.sets.map((S, i) => { const open = vOpen(S.k), n = vCleared(S.k), L = S.s.length, st = vStars(S.k), c = VCOL[S.k] || ['#ddd', '#888'];
      return `<button type="button" class="vcard${open ? '' : ' lock'}${n === L ? ' full' : ''}" data-k="${S.k}" style="--v1:${c[0]};--v2:${c[1]};--i:${i}" ${open ? '' : 'aria-disabled="true"'}>
        <span class="vpic"><canvas></canvas><span class="vic">${VIC[S.k]}</span>${open ? '' : '<span class="vlkp"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>'}</span>
        <span class="vtx"><b class="vnm">${esc(t('v.' + S.k))}</b><span class="vds">${esc(t('v.' + S.k + '.d'))}</span>
        ${open ? `<span class="vmeta num"><span>★ ${st}<small>/${L * 3}</small></span><span>${n}<small>/${L}</small></span></span><span class="vpg"><span class="vbar"><i style="width:${(n / L * 100).toFixed(1)}%"></i></span></span>` : `<span class="vlk">${esc(t('v.lock', { n: Math.max(0, VOPEN[VKEYS.indexOf(S.k)] - cl) }))}</span>`}</span></button>`; }).join('')}</div></div>`;
  $$('#varSec .vcard').forEach(b => { b.onclick = () => { const k = b.dataset.k; if (!vOpen(k)) { toastHome(t('v.lock', { n: Math.max(0, VOPEN[VKEYS.indexOf(k)] - cl) }), b); return; } SND.tap && SND.tap(); openVSet(k); }; });
  requestAnimationFrame(() => $$('#varSec .vcard').forEach(b => { const S = vSet(b.dataset.k); const J = S.s[Math.min(S.s.length - 1, 4)], cv = b.querySelector('canvas'), h = cv.getBoundingClientRect().height || 80; HB.thumb(cv, HE.parse(J), 'night', { ink: 1, pad: h * .12, pal: HB.palOfStage(VBASE + VKEYS.indexOf(S.k) * 30) }); }));
}
// a set: the same stage map as a level
function openVSet(k) {
  const S = vSet(k); if (!S) { loadVar().then(j => { if (j && vSet(k)) openVSet(k); }); return; }
  curLevel = 'v:' + k; show('level');
  $('#lvTitle').innerHTML = `<small>${esc(t('v.title'))} · ${vCleared(k)}/${S.s.length} · ★ ${vStars(k)}/${S.s.length * 3}</small><b>${esc(t('v.' + k))}</b>`;
  $('#lvInfo').innerHTML = `<button type="button" class="rtag rv vhelp" id="vHelp">${VIC[k]}${esc(t('v.how'))}</button>`;
  $('#vHelp').onclick = () => vTutor(k);
  const nextS = S.s.findIndex((_, s) => !vRec(k, s));
  $('#stGrid').innerHTML = S.s.map((J, s) => { const r = vRec(k, s), open = vStageOpen(k, s);
    return `<button class="stt${r ? ' done' : ''}${open ? '' : ' lock'}${s === nextS ? ' next' : ''}" data-s="${s}" style="--i:${Math.min(s, 30)}"><canvas></canvas><span class="sno">${s + 1}</span><span class="sst">${r ? '★'.repeat(r.s) + '<em>' + '★'.repeat(3 - r.s) + '</em>' : ''}</span>${r && r.t ? `<span class="stm">${fmt(r.t)}</span>` : ''}</button>`; }).join('');
  $$('#stGrid .stt').forEach(b => { b.onclick = () => { const s = +b.dataset.s; if (!vStageOpen(k, s)) { toastHome(t('h.slock'), b); return; } playVar(k, s); }; });
  snake();
  requestAnimationFrame(() => { $$('#stGrid .stt').forEach(b => { const s = +b.dataset.s; HB.thumb(b.querySelector('canvas'), HE.parse(S.s[s]), 'night', { ink: vRec(k, s) ? 1 : 0, pal: HB.palOfStage(VBASE + VKEYS.indexOf(k) * 30 + s) }); }); drawMap(null, S.s.map((_, s) => vRec(k, s))); toNext(); });
  if (!DB.vseen[k]) { DB.vseen[k] = 1; save(); setTimeout(() => vTutor(k), 380); }
}
function playVar(k, s) {
  const S = vSet(k); if (!S) return; const J = S.s[s], P = HE.parse(J);
  const g = VBASE + VKEYS.indexOf(k) * 30 + s;
  G = { mode: 'var', vk: k, s, snd: g, pal: HB.palOfStage(g), scene: HB.sceneOf(g), par: parOf(J), tl: J.tl ? J.tl * 1000 : 0, P, acc: 0, running: false, hintUsed: 0, dead: 0, undos: 0, done: false };
  setupPlay(P, [t('v.' + k + '.s'), s + 1, t('v.title'), 'STAGE']);
}
function vChip() {}
// time attack: the countdown ran out — the figure is wiped and the clock starts again at the next touch
function timeUp() {
  if (!G || G.done) return; stopTimer(); G.acc = 0; G.wait = true; G.dead++; board.reset(); G.resetAt = board.history; tip(t('v.timeup'), 2400); hapt([20, 60, 20]); if (SND.dead) SND.dead();
  const e = $('#pTime'); if (e) { e.textContent = fmt(G.tl).replace(/\.\d$/, ''); e.classList.remove('cd'); }
}
// the first look at a rule: what it is in one line, and a small board to try it on (the real board, checked by the engine)
const VTUT = {
  shape: { w: 4, h: 4, c: '#1.#01.....3#.3#' },
  time: { w: 3, h: 3, c: '231...221' },
  few: { w: 4, h: 4, c: '1.21...31...02.3' },
};
let vtB = null;
function vTutor(k) {
  openModal(`<div class="vtut" style="--v1:${VCOL[k][0]};--v2:${VCOL[k][1]}"><div class="vth"><span class="vic">${VIC[k]}</span><div><small>${esc(t('v.title'))}</small><b>${esc(t('v.' + k))}</b></div></div>
    <p class="vtl">${esc(t('v.' + k + '.l'))}</p><div class="vtb"><canvas></canvas></div><p class="vtm" id="vtMsg">${esc(t('v.try'))}</p>
    <div class="mact"><button class="btn go" id="vtOk" type="button">${esc(t('ok'))}</button></div></div>`, 'sm vtw');   // (2026-12-07 ユーザー「お試し盤面が小さいです」: vtw = the wide dialog, the board as big as the screen allows)
  $('#vtOk').onclick = closeModal;
  if (vtB) { vtB.destroy(); vtB = null; }
  const cv = $('.vtb canvas'), P = HE.parse(VTUT[k]);
  const say = (m, cls) => { const e = $('#vtMsg'); if (e) { e.textContent = m; e.className = 'vtm ' + (cls || ''); } };
  vtB = HB.create(cv, { mini: true, uMax: Math.max(70, Math.min(innerWidth, innerHeight) / 7.5), theme: 'night', sound: SND, haptics: () => DB.vib, onDone: () => say(t('v.good'), 'ok') });
  requestAnimationFrame(() => vtB && vtB.load(P));
}

// ---------------------------------------------------------------- play
let board = null, G = null;   // G: { mode: 'stage'|'daily', l, s, tier, P, t0, acc, running, hints, dead, undos }
let timerI = 0;
// a phone held upright (2026-12-04 レビュー「スマホ縦で盤の上に約140pxの空き」): the cells are as wide as the screen allows, so a
// board that is not tall enough to fill the card left an empty band in it — the card hugs the board (its label, the grid, the margin)
// and stands in the middle of the free height. PC and phones held sideways keep the card filling the space (the board turns there).
function fitBoardCard(P) {
  const w = $('#pBoardWrap'); if (!w) return; w.style.maxHeight = ''; w.style.marginTop = w.style.marginBottom = '';
  if (!P || innerWidth >= 1040 || innerWidth > innerHeight) return;
  const W = w.clientWidth, H = w.clientHeight; if (W < 100 || H < 100) return;
  const pad = W < 420 ? 9 : Math.max(14, Math.min(40, Math.min(W, H) * .05)), pe = $('#pPal');
  const top = Math.max(pad, pe && pe.childElementCount && pe.offsetHeight ? pe.offsetTop + pe.offsetHeight + 22 : 0);
  const u = Math.min((W - pad * 2) / P.w, (H - pad - top) / P.h, Math.max(70, Math.min(W, H) / 7.5)), need = Math.ceil(top + u * P.h + pad + 12);
  // (2026-12-05 再レビュー「小さい盤の上の空き」) the card sits high (a quarter of the spare height above it, the rest below, where the
  // notes appear), not in the middle
  if (need < H - 24) { w.style.maxHeight = need + 'px'; w.style.marginTop = Math.round(6 + (H - need) * .22) + 'px'; w.style.marginBottom = 'auto'; }
}
onRealResize(() => { if (document.body.dataset.screen === 'play' && G && G.P) fitBoardCard(G.P); });
function ensureBoard() {
  if (board) return board;
  board = HB.create($('#board'), {
    theme: DB.theme, sound: SND, haptics: () => DB.vib, hq: hqOn,
    // the theme label over the board's top-left: its bottom edge + room for a node's glow (the figure stays below it)
    topGap: () => { const e = $('#pPal'); return e && e.childElementCount && e.offsetHeight ? e.offsetTop + e.offsetHeight + 22 : 0; },
    onStart: () => { if (G && !G.running && !G.done && !G.paused) startTimer(); hideTip(); },
    onMove: ev => { if (!G) return; clearWatch(); if (ev.type === 'undo' || ev.type === 'reset') G.undos++; if (ev.type !== 'undo' && board) { const n = HE.badClues(G.P, board.marks).length + HE.badPoints(G.P, board.marks).length; if (n && !G.warned) { G.warned = 1; tip(t('g.bad'), 2600); } if (!n) G.warned = 0; } saveCur(); updCtl(); },
    onDone: () => { if (G && board && board.puzzle === G.bp) cleared(); },
  });
  return board;
}
// the clock runs from the moment the puzzle opens (2026-12-02 ユーザー「ライン、時間計測は問題を開いた時からにして良い」; before, from
// the first stroke): it stops while the page is hidden, on the pause button, and holds while a card (#mw, e.g. a new rule's) is
// over the board. After a time attack's time-up it waits for the next touch (G.wait).
function startTimer() { if (!G) return; G.running = true; G.held = false; G.wait = false; G.t0 = performance.now(); clearTimeout(timerI); tick(); }
function stopTimer() { if (G && G.running) { G.acc += performance.now() - G.t0; G.running = false; } if (G) G.held = false; clearInterval(timerI); timerI = 0; }
const elapsed = () => G ? G.acc + (G.running ? performance.now() - G.t0 : 0) + (G.pen || 0) : 0;
function tick() {
  if (G && !G.done && document.body.dataset.screen === 'play') { const card = !$('#mw').hidden, now = performance.now();
    if (card && G.running) { G.acc += now - G.t0; G.running = false; G.held = true; } else if (!card && G.held) { G.held = false; G.running = true; G.t0 = now; } }
  const e = $('#pTime'), ms = elapsed(), put = x => { if (e && e.textContent !== x) e.textContent = x; }; if (G && G.tl && !G.done) { const left = G.tl - ms; if (e) { put(fmt(Math.max(0, left) + 999).replace(/\.\d$/, '')); e.classList.toggle('cd', left < 5000); } if (left <= 0 && G.running) timeUp(); } else if (e) { put(fmt(ms).replace(/\.\d$/, '')); e.classList.remove('cd'); } const p = $('#pPar'); if (p && G) p.classList.toggle('over', G.par > 0 && ms > G.par); 
  // (2026-12-05 再レビュー「待機中も時計で1秒に4回以上動く」) the clock shows whole seconds: the next look is at the next second's
  // turn (a page or a card hiding it stops it; openModal / closeModal look at once), and the text is written only when it changes
  clearTimeout(timerI); timerI = 0;
  if (G && !G.done && (G.running || G.held) && !document.hidden && document.body.dataset.screen === 'play') {
    const t = G.tl ? ((G.tl - ms) % 1000 + 1000) % 1000 || 1000 : 1000 - ms % 1000;
    timerI = setTimeout(tick, G.running ? Math.max(40, t + 6) : 1000);
  }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAuto(); if (!G || G.done) return; if (document.hidden) { if (G.running || G.held) { stopTimer(); G.autoPaused = true; } } else if (G.autoPaused && document.body.dataset.screen === 'play' && !G.paused) { G.autoPaused = false; startTimer(); } });
function updCtl() {
  const m = board && board.marks;
  $('#cUndo').disabled = !board || !board.history || (board.cleared);
  $('#cReset').disabled = !m || !m.some(v => v);
  const md = $('#cMode'); if (md && board) { const x = board.mode === 'x'; md.classList.toggle('on', x); md.setAttribute('aria-pressed', x); md.title = t(x ? 'g.modeX' : 'g.modeL'); md.setAttribute('aria-label', md.title); }
  $('#hintN').textContent = G && G.mode === 'daily' ? '+15s' : DB.hints;
  vChip();
  $('#cHint').classList.toggle('empty', !(G && G.mode === 'daily') && DB.hints <= 0);
}
let tipT = 0;
// (2026-12-04 レビュー「PCでヒントが盤の下の行を隠す」): the note stands off the board — in the free band between the board and the
// controls when there is room for it, else over the controls; with the controls at the side (a phone held sideways), over the board's top
function placeTip(e) {
  const pl = $('#play'), bw = $('#pBoardWrap'), ct = $('.pctl'); if (!pl || !bw || !ct) return;
  const P = pl.getBoundingClientRect(), B = bw.getBoundingClientRect(), C = ct.getBoundingClientRect(), h = e.offsetHeight || 40;
  e.style.top = e.style.bottom = '';
  const at = y => { e.style.top = Math.round(y - P.top) + 'px'; e.style.bottom = 'auto'; };
  // (2026-12-05 再レビュー「PCで吹き出しが操作バーを隠す」) first choice: the empty band inside the board's card, above the grid (under the
  // theme label) or below it; then the band between the card and the controls; then over the slim top bar
  if (board && board.puzzle && board.pointXY) {
    const G = board.puzzle.G, a = board.pointXY(0), z = board.pointXY(G.nP - 1), top = Math.min(a[1], z[1]), bot = Math.max(a[1], z[1]);
    const pe = $('#pPal'), lab = pe && pe.offsetHeight && getComputedStyle(pe).display !== 'none' ? pe.getBoundingClientRect().bottom : B.top;
    if (top - 10 - lab >= h + 8) { at((lab + top - 10 - h) / 2); return; }
    if (B.bottom - (bot + 10) >= h + 8) { at((bot + 10 + B.bottom - h) / 2); return; }
  }
  if (C.top < B.bottom - 4) { e.style.top = '6px'; e.style.bottom = 'auto'; return; }   // (the controls at the side: over the slim top bar)
  const gap = C.top - B.bottom;
  if (gap >= h + 8) { at(B.bottom + (gap - h) / 2); return; }
  e.style.top = '6px'; e.style.bottom = 'auto';   // (no room anywhere: over the top bar, never over the board or the controls)
}
function tip(s, ms = 2600) { const e = $('#pToast'); e.textContent = s; placeTip(e); e.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => e.classList.remove('on'), ms); }
function hideTip() { $('#pToast').classList.remove('on'); }
// the stage's colour theme: a small chip under the bar (a swatch of its four colours and its name); it slides in anew with each
// stage, so a new theme is noticed (2026-12-02 ユーザー「ステージによってテーマが変わる感じ」)
function showPal(k) {
  const el = $('#pPal'); if (!el) return;
  const c = HB.stops(DB.theme, k, true), sw = [0, 1, 2, 3].map(i => `rgb(${c[i].map(v => Math.round(v)).join(',')})`);
  el.innerHTML = `<i style="background:linear-gradient(90deg,${sw[0]} 0 25%,${sw[1]} 25% 50%,${sw[2]} 50% 75%,${sw[3]} 75%)"></i><span>${esc(t('pal.' + HB.PALETTES[k].k))}</span>${G && (G.mode === 'stage' || G.mode === 'var') && G.par ? `<b class="ppar" id="pPar" title="${esc(t('c.par'))}">★★★ ${fmt(G.par)}</b>` : ''}`;
  el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
}
function setupPlay(P, head) {
  show('play'); ensureBoard();
  $('#pLv').textContent = head[0]; $('#pSt').textContent = head[1];
  $('#pLvL').textContent = head[2] || 'LEVEL'; $('#pStL').textContent = head[3] || 'STAGE';
  // the technique line under the bar: only a variant's rule
  const r = [];
  // (a rule day of 今日の問題 shows its rule the same way, and its card the first time)
  const vk = G.mode === 'var' ? G.vk : G.dv;
  $('#pRule').innerHTML = r.map(x => `<span class="rtag r${x}">${RULE_IC[x]}${esc(t('rule.' + x + '.s'))}</span>`).join('') + (vk ? `<span class="rtag rv">${VIC[vk]}${esc(t('v.' + vk + '.s'))}</span><span class="rtag rv" id="vChip" hidden></span>` : '');
  $('#pRule').hidden = !r.length && !vk;
  if (G.mode === 'daily' && vk && !DB.vseen[vk]) { DB.vseen[vk] = 1; save(); setTimeout(() => vTutor(vk), 380); }
  const sc = HB.SCENES[G.scene] ? G.scene : 'leaf'; board.setTheme(sc); $('#play').style.setProperty('--hfb', HB.SCENES[sc].bg); document.body.style.setProperty('--hfb', HB.SCENES[sc].bg);
  G.bp = P; board.setPalette(G.pal); if (SND.setTheme) SND.setTheme(G.pal, G.snd); showPal(G.pal); fitBoardCard(P); requestAnimationFrame(() => { if (G && G.bp === P) { const st = restoreCur(P); board.load(P, st || undefined); board.setMode(DB.mode === 'x' ? 'x' : 'line'); startTimer(); } updCtl(); tick(); });
  $('#pTime').textContent = G.tl ? fmt(G.tl).replace(/\.\d$/, '') : '0:00'; requestAnimationFrame(vChip);
  $('#cUndo').classList.remove('pulse');
  // a rule seen for the first time: a card that explains it
  // a level that brings a new technique: the first time, a card that explains it (with a way into the rules course)
  const fresh = G.mode === 'stage' ? unknownRulesTo(G.l) : [];
  if (fresh.length) { fresh.forEach(x => { DB.seenRule[x] = 1; }); save(); setTimeout(() => ruleCard(fresh), 350); }
  else if (G.mode === 'stage' && G.l === 0 && G.s === 0) setTimeout(() => tip(t(isPhone() ? 'g.firstT' : 'g.first'), 5200), 500);
}
function play(l, s) {
  const J = STAGES.levels[l].s[s], P = HE.parse(J);
  G = { mode: 'stage', l, s, snd: gIdx(l, s), pal: HB.palOfStage(gIdx(l, s)), scene: HB.sceneOf(gIdx(l, s)), par: parOf(J), P, acc: 0, running: false, hintUsed: 0, dead: 0, undos: 0, done: false };
  DB.last = [l, s]; save();
  setupPlay(P, [l + 1, s + 1]);
}
function playDaily(k) {
  const d = today(), key = d + ':' + k;
  const J = dailyOf(d, k);
  if (!J) { toastHome('…'); return; }
  const P = HE.parse(J);
  G = { mode: 'daily', dv: J.vr || '', tier: k, date: d, snd: [...(d + k)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 100003, 7), pal: HB.palOfDaily(d, k), scene: HB.sceneOf((HB.palOfDaily(d, k) + 'emh'.indexOf(k) * 2) * 10), P, acc: 0, running: false, hintUsed: 0, dead: 0, undos: 0, done: false, pen: 0 };
  setupPlay(P, [d.slice(5).replace('-', '/'), t('d.' + k), t('d.short'), t('d.tier')]);
}
// a stroke left half-way (back to the list or home, a swipe, the browser's back) is kept: coming back to the same puzzle puts the
// lines and the time back (one at a time; cleared when the puzzle is solved)
const curKey = () => G ? (G.mode === 'daily' ? 'd:' + G.date + ':' + G.tier + (G.dv ? ':' + G.dv : '') : G.mode === 'var' ? 'v:' + G.vk + '-' + G.s : 's:' + G.l + '-' + G.s) : '';
function saveCur() {
  if (!G || G.done || !board || board.puzzle !== G.bp) return;
  const m = board.marks; if (!m || !m.some(v => v)) { if (DB.cur && DB.cur.k === curKey()) { DB.cur = null; save(); } return; }
  DB.cur = { k: curKey(), m: Array.from(m).join(''), ms: Math.round(elapsed()), p: HE.hash(G.P.c) }; save();
}
function restoreCur(P) {
  const c = DB.cur; if (!c || c.k !== curKey() || !c.m || c.m.length !== P.G.nE || c.p !== HE.hash(P.c)) return null;   // (p: the puzzle it was drawn on)
  const m = new Uint8Array(P.G.nE); for (let e = 0; e < m.length; e++) m[e] = +c.m[e] || 0;
  if (HE.isDone(P, m)) return null;
  G.acc = c.ms || 0; return m;
}
function ruleCard(rs) {
  openModal(`<div class="rcard">${rs.map(x => `<div class="rc1"><div class="rcic r${x}">${RULE_IC[x]}</div><div><b>${esc(t('rule.' + x))}</b><p>${esc(t('rule.' + x + '.l'))}</p></div></div>`).join('')}
    <div class="mact"><button class="btn ghost" id="rcRules">${esc(t('h.rules'))}</button><button class="btn go" id="rcOk">${esc(t('ok'))}</button></div></div>`, 'sm');
  $('#rcOk').onclick = closeModal; $('#rcRules').onclick = () => { closeModal(); openRules(rs[0] === 'c' ? 6 : 7); };
}

// ---------------------------------------------------------------- clear
let autoT = 0;
// the automatic "next" of the clear card (2026-12-03 ユーザー「直して」: waiting for it and going home, to the list, back or to a
// dialog started the next stage later on its own): any change of screen, the back button, a dialog or the page hidden cancels it,
// and when it fires it checks that the clear card of the same game is still what is on screen
// ---------------------------------------------------------------- share (2026-12-07 ユーザー「共有ボタンが欲しい」)
// shared/sharecard.js (the 大百科's share card and sheet, as a part for the puzzle pages): a 1200×630 card with the game's picture,
// the result and the player, and the sheet (共有する · 画像を保存 · 画像をコピー · テキストをコピー · the social sites). Today's
// puzzle shares a Wordle-like line that gives nothing of the answer away: 「すうじループ 12/8 ふつう ⏱1:23.4 ★★★」 and the link.
function shareResult(R0) {
  if (!window.ShareCard) return;
  cancelAuto();
  const S = '★'.repeat(R0.stars) + '☆'.repeat(3 - R0.stars), time = fmt(R0.ms), md = d => { const [, m, dd] = d.split('-'); return (+m) + '/' + (+dd); };
  let tag, sub, line;
  if (R0.mode === 'daily') { tag = `${t('d.title')} · ${md(R0.date)}`; sub = `${t('d.' + R0.tier)} · ${S}`; line = `${t('title')} ${md(R0.date)} ${t('d.' + R0.tier)} ⏱${time} ${'★'.repeat(R0.stars)}`; }
  else if (R0.mode === 'var') { tag = `${t('v.title')} · ${t('v.' + R0.vk)}`; sub = `${t('v.' + R0.vk)} ${R0.s + 1} · ${S}`; line = `${t('title')} ${t('v.' + R0.vk)} ${R0.s + 1} ⏱${time} ${'★'.repeat(R0.stars)}`; }
  else { tag = `LEVEL ${R0.l + 1} · ${t('lv.' + (R0.l + 1))}`; sub = `STAGE ${R0.l + 1}-${R0.s + 1} · ${S}`; line = `${t('title')} LEVEL ${R0.l + 1}-${R0.s + 1} ⏱${time} ${'★'.repeat(R0.stars)}`; }
  let av = ''; try { const h = M && M.avatarHtml ? M.avatarHtml() : ''; av = h || ''; /* (an <svg>, or a character bust's <img>: ShareCard draws either) */ } catch (e) {}
  const url = location.origin + location.pathname.replace(/index\.html$/, '');
  ShareCard.open({ id: 'slither', lang: LANG, color: '#3fb8c8', color2: '#e9f6f8', brandColor: '#2a8f9c', pic: '../images/atlas/slither.webp', game: t('title'), tag, head: time, sub, name: DB.name || '', avatar: av,
    text: line, url, file: 'number-loop.png', brand: 'CALMDUST COLLECTION', toast: s => (document.body.dataset.screen === 'play' ? tip(s, 2000) : toastHome(s)) });
}
function cancelAuto() { if (autoT) { clearTimeout(autoT); autoT = 0; } const b = document.getElementById('cNext'); if (b) b.classList.remove('run'); }
/* (2026-12-06 ユーザー「すうじループ、相変わらず成功すると演出後止まります&他のボタンも押せません」) after a clear the card always comes:
   the records and coins are kept in a try (an error there is noted and the card still shows), and if the card itself cannot be
   built a plain one (CLEAR! · again · list / home) takes its place. A watchdog (clearWatch) calls this if the board says solved and
   the card never came. */
function cleared() {
  if (!G || G.done) return;
  try { cleared0(); }
  catch (e) { logErr('cleared', e); try { clearFallback(); } catch (er) { logErr('clearFallback', er); } }
}
function clearFallback() {
  if (!G) return; G.done = true; stopTimer();
  const ov = $('#clearOv'), g = G;
  ov.innerHTML = `<div class="cbox"><div class="ctitle">CLEAR!</div><div class="cact"><button class="btn ghost" id="cAgain">${esc(t('c.again'))}</button>${g.mode === 'daily' ? '' : `<button class="btn ghost" id="cList">${esc(t('c.list'))}</button>`}<button class="btn go" id="cHome">${esc(t('home'))}</button></div></div>`;
  ov.style.top = ov.style.insetInlineStart = '';
  { const pb = $('#play .pbar'), r = pb && pb.getBoundingClientRect(); if (r && r.height) { if (r.width >= r.height) ov.style.top = Math.round(r.bottom) + 'px'; else ov.style.insetInlineStart = Math.round(r.right) + 'px'; } }
  ov.hidden = false; ov.classList.add('on'); if (window.ClearCenter) ClearCenter(ov, { card: '.cbox', top: 'header.top, #play .pbar', band: '#play .pctl' });   // (2026-12-07 ユーザー「CLEARのボックスを中央に」: the middle of the free area)
  fitClear(ov);
  $('#cHome').onclick = () => { closeClear(); goHome(); };
  $('#cAgain').onclick = () => { closeClear(); if (g.mode === 'var') playVar(g.vk, g.s); else if (g.mode === 'stage') play(g.l, g.s); else playDaily(g.tier); };
  if ($('#cList')) $('#cList').onclick = () => { closeClear(); if (g.mode === 'var') openVSet(g.vk); else openLevel(g.l); };
}
let clearWatchT = 0;
function clearWatch() {
  clearTimeout(clearWatchT);
  clearWatchT = setTimeout(() => { if (G && !G.done && board && board.cleared && board.puzzle === G.bp && document.body.dataset.screen === 'play') { logErr('clearWatch', 'the card did not come'); cleared(); } }, 1600);
}
function cleared0() {
  stopTimer(); G.done = true; try { if (DB.cur && DB.cur.k === curKey()) { DB.cur = null; save(); } } catch (e) { logErr('cleared.cur', e); }
  const ms = Math.round(elapsed());
  // ★1 clear · ★2 no hint · ★3 no hint, no dead end and within the stage's target time (2026-12-02 ユーザー「序盤の問題が☆を取り
  // やすすぎる」: the target comes from a model of each stage's real work, tools/quality.js). Stars already won stay (best kept).
  const late = (G.mode === 'stage' || G.mode === 'var') && G.par > 0 && ms > G.par;
  let stars = G.hintUsed ? 1 : (late ? 2 : 3);
  let best = false, first = false, gain = 0, title = 'CLEAR!', coins = 0, cBonus = 0, cLv = 0;
  try {
  if (G.mode === 'stage') {
    const k = stKey(G.l, G.s), r = DB.st[k];
    first = !r;
    if (M) coins = M.stageCoins(r ? r.s : 0, stars, first);
    if (!r || stars > r.s) { DB.st[k] = Object.assign(r || {}, { s: stars }); }
    // (2026-12-07: every stage was made anew — the best time is kept in b; t, the time of the puzzle before, is no longer read)
    if (!r || !r.b || ms < r.b) { DB.st[k].b = ms; best = !!(r && r.b); }
    if (first) { DB.tot = (DB.tot || 0) + 1; if (DB.tot % 5 === 0) { DB.hints = Math.min(99, DB.hints + 1); gain = 1; } }
    if (first && clearedIn(G.l) === STAGES.levels[G.l].s.length) { title = 'LEVEL ' + (G.l + 1) + ' COMPLETE'; G.lvDone = true; if (M) { cLv = M.LEVEL_DONE; coins += cLv; } }
    save(); pushStars();
  } else if (G.mode === 'var') {
    const k = G.vk + '-' + (G.s + 1), r = DB.vst[k];
    first = !r;
    if (M) coins = M.stageCoins(r ? r.s : 0, stars, first);
    if (!r || stars > r.s) DB.vst[k] = Object.assign(r || {}, { s: stars });
    if (!r || !r.b || ms < r.b) { DB.vst[k].b = ms; best = !!(r && r.b); }
    if (first && vCleared(G.vk) === vSet(G.vk).s.length) title = 'COMPLETE';
    save();
  } else {
    const day = DD.days[G.date] = DD.days[G.date] || {}, r = day[G.tier];
    first = !r; if (!r || ms < r.t) { day[G.tier] = Object.assign({ t: ms, h: G.hintUsed, f: r ? (r.f != null ? r.f : r.t) : ms }, newDaily(G.date) ? { v: 3 } : {}); best = !!r; }   // (2026-12-07 ユーザー「今日の問題のランキングは1回目だけ登録できる（2回目以降は無効、全てのゲーム）」) the first clear of the day is the time on the board: f = that time (t stays the best time, shown on the page)
    // the streak: days with at least one of today's puzzles cleared
    if (first && Object.keys(day).length === 1) { const y = new Date(); y.setDate(y.getDate() - 1); const p = n => String(n).padStart(2, '0'), yd = `${y.getFullYear()}-${p(y.getMonth() + 1)}-${p(y.getDate())}`; DD.streak = DD.last === yd ? (DD.streak || 0) + 1 : (DD.last === G.date ? DD.streak : 1); DD.last = G.date; DD.best = Math.max(DD.best || 0, DD.streak); }
    if (first) { DB.hints = Math.min(99, DB.hints + 1); gain = 1; save(); }
    // today's puzzle, the first clear: coins with the streak bonus
    if (first && M) { const c = M.dailyCoins(G.tier, G.hintUsed, DD.streak || 1); coins = c.total; cBonus = c.bonus; }
    saveD(); if (first) pushDaily(G.tier, ms);
  }
  } catch (e) { logErr('cleared.records', e); }
  const ov = $('#clearOv'), nxt = G.mode === 'stage' ? nextStage(G.l, G.s) : G.mode === 'var' ? (G.s + 1 < vSet(G.vk).s.length ? [G.vk, G.s + 1] : null) : (['e', 'm', 'h'][['e', 'm', 'h'].indexOf(G.tier) + 1] || null);
  const bestMs = (() => { try { return G.mode === 'stage' ? DB.st[stKey(G.l, G.s)].b : G.mode === 'var' ? DB.vst[G.vk + '-' + (G.s + 1)].b : DD.days[G.date][G.tier].t; } catch (e) { return ms; } })();
  const spark = '<i></i>'.repeat(8);
  ov.innerHTML = `<div class="cbox${G.lvDone ? ' lvd' : ''}"><div class="cglow"></div><div class="ctitle${title.length > 10 ? ' long' : ''}">${(() => { let i = 0; return title.split(' ').map(w => `<span class="cw">${[...w].map(c => `<span style="--d:${(i++) * 40}ms">${esc(c)}</span>`).join('')}</span>`).join(' '); })()}</div>
    <svg class="cswash" viewBox="0 0 220 18" aria-hidden="true"><path d="M8 11C52 3 92 16 134 8S190 5 212 10"/><circle cx="8" cy="11" r="3.2"/><circle cx="212" cy="10" r="3.2"/></svg>
    <div class="cstars">${[0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}" style="--d:${i * 170 + 380}ms"><b>★</b>${i < stars ? `<span class="sp">${spark}</span>` : ''}</span>`).join('')}</div>
    <div class="cline"><span>${esc(t('c.time'))}</span><b class="cnt" data-ms="${ms}">${fmt(0)}</b>${best ? `<em class="nb">${esc(t('c.newBest'))}</em>` : ''}</div>
    <div class="cline sub"><span>${esc(t('c.best'))}</span><b>${fmt(bestMs)}</b></div>
    ${G.lvDone ? lvDoneHtml(G.l) : ''}
    ${coins ? `<div class="ccoin" id="cCoin">${COIN}<b class="num">${esc(t('c.coins', { n: fmtN(coins) }))}</b>${cBonus ? `<small>${esc(t('c.bonus', { n: DD.streak || 1, p: cBonus }))}</small>` : ''}${cLv ? `<small>${esc(t('c.lvBonus', { n: fmtN(cLv) }))}</small>` : ''}${coinPill(coins)}</div>` : ''}
    ${gain ? `<div class="cgain">${esc(t('c.hintGain'))}</div>` : ''}
    ${(G.mode === 'stage' || G.mode === 'var') && G.par ? `<div class="cline sub cpar${late ? ' late' : ''}"><span>${esc(t('c.par'))}</span><b>${fmt(G.par)}</b></div>` : ''}
    ${(G.mode === 'stage' || G.mode === 'var') && stars < 3 ? `<div class="cnote">${esc(t(stars === 1 ? 'c.n1' : 'c.n3', { t: fmt(G.par) }))}</div>` : ''}
    ${window.ShareCard ? `<div class="cshr">${ShareCard.btn(null, 'scbtn', LANG)}</div>` : ''}
    <div class="cact">${nxt ? `<button class="btn ghost" id="cHomeL">${esc(t('home'))}</button>` : `<button class="btn ghost" id="cAgain">${esc(t('c.again'))}</button>`}${G.mode === 'daily' ? `<button class="btn ghost" id="cRank">${esc(t('rk.title'))}</button>` : `<button class="btn ghost" id="cList">${esc(t('c.list'))}</button>`}
    ${nxt ? `<button class="btn go" id="cNext"><i class="meter"></i><span>${esc(G.mode === 'daily' ? t('d.' + nxt) : t('c.next'))} ▶</span></button>` : `<button class="btn go" id="cHome">${esc(t('home'))}</button>`}</div></div>`;
  // (2026-12-05 COMMON「クリア後もヘッダーの戻るが効くこと」) the veil leaves the play screen's top bar uncovered (a phone held sideways:
  // the bar is the left column), so its ‹ still answers while the card is up
  { const pb = $('#play .pbar'), r = pb && pb.getBoundingClientRect(); ov.style.top = ov.style.insetInlineStart = '';
    if (r && r.height) { if (r.width >= r.height) ov.style.top = Math.round(r.bottom) + 'px'; else ov.style.insetInlineStart = Math.round(r.right) + 'px'; } }
  ov.hidden = false; requestAnimationFrame(() => ov.classList.add('on')); if (window.ClearCenter) ClearCenter(ov, { card: '.cbox', top: 'header.top, #play .pbar', band: '#play .pctl' });   // (2026-12-07 ユーザー「CLEARのボックスを中央に」: the middle of the free area)
  fitClear(ov);
  setTimeout(() => { if (!ov.hidden) ov.classList.add('on'); }, 120);   // (the fade-in never waits on a frame that does not come)
  // into a new LEVEL: the intermission first (levelIntro), then the stage
  const G0 = G, P0 = G && G.bp;
  const go = () => { autoT = 0; const mw = document.getElementById('mw'); if (ov.hidden || !G || G !== G0 || G.bp !== P0 || document.body.dataset.screen !== 'play' || document.hidden || (mw && !mw.hidden)) return; closeClear(); if (G.mode === 'var') { if (nxt) playVar(nxt[0], nxt[1]); return; } if (G.mode === 'stage') { if (nxt) { if (nxt[0] !== G.l) levelIntro(nxt[0], () => { if (document.body.dataset.screen === 'play' && G === G0) play(nxt[0], nxt[1]); }); else play(nxt[0], nxt[1]); } } else playDaily(nxt); };
  if ($('#cNext')) $('#cNext').onclick = go;
  if ($('#cHome')) $('#cHome').onclick = () => { closeClear(); goHome(); };
  if ($('#cHomeL')) $('#cHomeL').onclick = () => { closeClear(); goHome(); };   // (2026-12-09 ユーザー「CLEARボックスの「もう一度」を「ホームへ」に」: 次へがあるときは左にホーム、最後の面だけもう一度)
  if ($('#cAgain')) $('#cAgain').onclick = () => { closeClear(); if (G.mode === 'var') playVar(G.vk, G.s); else if (G.mode === 'stage') play(G.l, G.s); else playDaily(G.tier); };
  { const sb = ov.querySelector('.cshr .scbtn'), g0 = G; if (sb) sb.onclick = () => shareResult(g0.mode === 'daily' ? { mode: 'daily', date: g0.date, tier: g0.tier, ms, stars } : g0.mode === 'var' ? { mode: 'var', vk: g0.vk, s: g0.s, ms, stars } : { mode: 'stage', l: g0.l, s: g0.s, ms, stars }); }
  if ($('#cList')) $('#cList').onclick = () => { closeClear(); if (G.mode === 'var') openVSet(G.vk); else openLevel(G.l); };
  if ($('#cRank')) $('#cRank').onclick = () => { closeClear(); openRank(G.tier); };
  // the card's own effects come after its buttons work (an error in one of them leaves the buttons answering)
  if (coins) { try { earn(coins); } catch (e) { logErr('cleared.earn', e); } setTimeout(() => { try { const c = $('#cCoin'); if (c && !ov.hidden) coinFly(c.querySelector('b'), coins); } catch (e) { logErr('cleared.coinFly', e); } }, 900); }
  if (G.lvDone) { try { lvDoneRun(ov, G.l); } catch (e) { logErr('cleared.lvDone', e); } }
  // the time counts up to the result
  { const el = ov.querySelector('.cnt'), t0 = performance.now() + 250, dur = 650; if (el) { const up = now => { const f = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - f, 3); el.textContent = fmt(Math.round(ms * e)); if (f < 1 && !ov.hidden) requestAnimationFrame(up); else el.textContent = fmt(ms); }; requestAnimationFrame(up); } }
  ov.onclick = e => { if (e.target === ov) { clearTimeout(autoT); $('#cNext') && $('#cNext').classList.remove('run'); } };
  clearTimeout(autoT);
  if (DB.auto && nxt && (G.mode === 'stage' || G.mode === 'var') && stars === 3 && !G.lvDone) { const b = $('#cNext'); requestAnimationFrame(() => b.classList.add('run')); autoT = setTimeout(go, 3000); }
}
// ---------------------------------------------------------------- LEVEL complete / the way into a new LEVEL
// (2026-12-01 ユーザー「レベルが変わったら、次のステージに移ったとわかるような演出」)
// LEVEL complete (the clear card of the stage that finishes a level): the level's twenty figures light up one by one in the level's
// colours, the ★ total counts up, a rising chord. Then, on the way into the next level, an intermission in the new level's
// colours: LEVEL n in large letters, its name, the colour journey of the level drawn as a ribbon, and the new rule if the level
// brings one. A tap anywhere fast-forwards; the whole stays within ~2.5 s (3.3 s with a new rule).
const RULES_OF = l => (STAGES.levels[l].r || '').split('').filter(Boolean);
// (2026-12-07: a course's first chapter is open from the start, so a player can skip ahead) the rules met up to this chapter that are
// not known yet — known: explained before, or used in a chapter already played
const knownRule = x => DB.seenRule[x] || STAGES.levels.some((L, i) => clearedIn(i) > 0 && RULES_OF(i).includes(x));
const unknownRulesTo = l => [...new Set(Array.from({ length: l + 1 }, (_, i) => RULES_OF(i)).flat())].filter(x => !knownRule(x));
function newRules(l) { const before = new Set(); for (let i = 0; i < l; i++) RULES_OF(i).forEach(r => before.add(r)); return RULES_OF(l).filter(r => !before.has(r)); }
const jCss = (l, a = 1) => { const L = HB.journey(DB.theme, HB.palOfStage(gIdx(l, 0))); return [0, 16, 32, 48, 64].map(i => `rgba(${L[i].map(v => Math.round(v)).join(',')},${a})`); };
function lvDoneHtml(l) {
  const L = STAGES.levels[l], st = starsIn(l), max = L.s.length * 3, c = jCss(l);
  return `<div class="clv" style="--j0:${c[0]};--j2:${c[2]};--j4:${c[4]}"><div class="clvg">${L.s.map((_, i) => `<span style="--i:${i}"></span>`).join('')}<canvas class="clvc"></canvas></div>
    <div class="clvs"><b class="clvn" data-n="${st}">★ 0</b><small>/ ${max}</small></div></div>`;
}
function lvDoneRun(ov, l) {
  const L = STAGES.levels[l], cells = [...ov.querySelectorAll('.clvg span')], n = ov.querySelector('.clvn'), st = +n.dataset.n, T0 = 650, STEP = Math.max(22, Math.round(1100 / Math.max(1, cells.length)));
  let ff = false, timers = [];
  // one canvas over the grid holds the twenty figures (one layer, not twenty); each is drawn into its cell when the cell lights up
  const cv = ov.querySelector('.clvc'), gr = cv.parentNode.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(gr.width * dpr); cv.height = Math.round(gr.height * dpr);
  const boxes = cells.map(c => { const b = c.getBoundingClientRect(); return { x: b.left - gr.left + 2, y: b.top - gr.top + 2, w: b.width - 4, h: b.height - 4, d: dpr }; });
  const light = i => { const c = cells[i]; if (!c || c.classList.contains('on')) return; c.classList.add('on'); HB.thumb(cv, HE.parse(L.s[i]), 'night', { ink: 1, pad: 3, noNums: true, noDots: true, pal: HB.palOfStage(gIdx(l, i)), at: boxes[i] }); if (!ff && i % 2 === 0) SND.tap && SND.tap(); };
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
  const c = jCss(l), nr = newRules(l), rs = RULES_OF(l), word = 'LEVEL';
  el.style.cssText = `--j0:${c[0]};--j1:${c[1]};--j2:${c[2]};--j3:${c[3]};--j4:${c[4]}`;
  el.innerHTML = `<div class="lvxbg"></div><div class="lvxin">
    <div class="lvxw">${[...word].map((ch, i) => `<span style="--d:${80 + i * 35}ms">${ch}</span>`).join('')}</div>
    <div class="lvxn">${String(l + 1).split('').map((ch, i) => `<span style="--d:${260 + i * 60}ms">${ch}</span>`).join('')}</div>
    <svg class="lvxr" viewBox="0 0 300 40" aria-hidden="true"><defs><linearGradient id="lvxg" x1="0" x2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".25" stop-color="${c[1]}"/><stop offset=".5" stop-color="${c[2]}"/><stop offset=".75" stop-color="${c[3]}"/><stop offset="1" stop-color="${c[4]}"/></linearGradient></defs>
      <path d="M10 26C60 8 104 34 150 20S236 6 290 18" pathLength="1"/><circle class="h" cx="290" cy="18" r="5"/></svg>
    <div class="lvxname">${esc(t('lv.' + (l + 1)))}</div>
    ${rs.length ? `<div class="lvxrule${nr.length ? ' new' : ''}">${nr.length ? `<em>${esc(t('lx.new'))}</em>` : `<em class="mix">${esc(t('lx.mix'))}</em>`}${(nr.length ? nr : rs).map(x => `<div class="lvxr1"><span class="rcic r${x}">${RULE_IC[x]}</span><span><b>${esc(t('rule.' + x))}</b>${nr.length ? `<small>${esc(t('rule.' + x + '.s'))}</small>` : ''}</span></div>`).join('')}</div>` : ''}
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
window.__slitLevelIntro = levelIntro;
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
function doHint() {
  if (!G || G.done || !board) return;
  if (G.mode !== 'daily' && DB.hints <= 0) { tip(t('g.noHint')); return; }
  $('#cHint').classList.add('busy');
  setTimeout(() => {
    const h = HE.hint(G.P, board.marks);
    $('#cHint').classList.remove('busy');
    if (!h) { tip(t('g.noHint')); return; }
    if (G.mode === 'daily') G.pen = (G.pen || 0) + 15000; else { DB.hints--; save(); }
    G.hintUsed++;
    if (h.type === 'wrong') tip(t('g.hintWrong', { n: h.edges.length }), 3600);
    else tip(t('tech.' + h.tech), 4200);
    board.showHint(h); updCtl();
  }, 30);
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
  w.hidden = false; $('#modal').scrollTop = 0; requestAnimationFrame(() => w.classList.add('on'));
  try { if (G && document.body.dataset.screen === 'play') tick(); } catch (e) {}   // (the clock holds while a card is up)
  clearTimeout(mBackT);
  if (!mHist) { try { mId = 'hf' + Date.now(); history.pushState(Object.assign({}, history.state, { hfModal: mId, mTop: mId }), ''); mHist = true; } catch (e) {} }
}
function closeModal(how) {
  closeLangPick();
  const w = $('#mw'); w.classList.remove('on'); w.hidden = true; $('#mBody').innerHTML = '';
  try { if (G && document.body.dataset.screen === 'play') setTimeout(tick, 0); } catch (e) {}
  if (how === 'pop' || how === true) { mHist = false; return; }   // closed by the back button (also the screen history's popstate: closeModal(true))
  clearTimeout(mBackT);
  if (mHist) mBackT = setTimeout(() => { if ($('#mw').hidden && mHist) { mHist = false; if (history.state && history.state.mTop === mId) { mSkipPop = true; window.__mPend = (window.__mPend || 0) + 1; history.back(); } } }, 90);
}
function dismissModal() { closeModal(); try { renderProfile(); } catch (e) {} }
addEventListener('popstate', e => {
  cancelAuto();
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
    <div class="srow"><span>${esc(t('s.hq'))}</span>${sw('hq', hqOn())}</div>
    <div class="srow"><span>${esc(t('s.auto'))}</span>${sw('auto', DB.auto)}</div>
    <div class="srow"><span>${esc(t('s.name'))}</span><input id="sName" maxlength="12" value="${esc(DB.name)}" placeholder="${esc(t('s.nameph'))}"></div>
    <button type="button" class="srow lrow" id="sLang" aria-haspopup="dialog"><span>${esc(t('s.lang'))}</span><span class="lval"><b lang="${LANG}">${LNAME[LANG]}</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></span></button>
    ${syncBox()}
    <div class="mact"><button class="btn go" id="sClose">${esc(t('close'))}</button></div>`, 'set');
  wireSync();
  if ($('#sSkin')) $('#sSkin').onclick = () => M.openSkinPicker();
  $$('.sw').forEach(b => { b.onclick = () => { const k = b.dataset.k; DB[k] = k === 'hq' ? !hqOn() : !DB[k]; save(); if (k === 'hq' && board) board.resize(); b.classList.toggle('on', DB[k]); b.setAttribute('aria-checked', DB[k]); if (k === 'snd') { SND.on = DB.snd; try { localStorage.setItem('atlas-sfx', DB.snd ? '1' : '0'); } catch (e) {} } if (k === 'vib' && DB.vib && navigator.vibrate) navigator.vibrate(12); }; });
  $('#sLang').onclick = () => langPick(l => { LANG = l; try { localStorage.setItem('aicoding-lang', LANG); } catch (e) {} applyLang(); openSettings(); if (document.body.dataset.screen === 'home') renderHome(); else if (document.body.dataset.screen === 'level') { if (typeof curLevel === 'string') openVSet(curLevel.slice(2)); else openLevel(curLevel); } });
  const nm = $('#sName'); nm.onchange = () => { DB.name = nm.value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); save(); pushStars(); };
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
const ON = window.SlitherOnline;
function pushDaily(k, ms) { if (!ON || !ON.available || !DB.name) return; const d = today(); ON.putDaily(d, k, Object.assign({ n: DB.name, i: M ? M.iconNum() : 0, t: ms }, newDaily(d) ? { v: 3 } : {})).catch(() => {}); }
function pushStars() { if (!ON || !ON.available || !DB.name) return; ON.putStars({ n: DB.name, i: M ? M.iconNum() : 0, s: totalStars() }).catch(() => {}); }
// 今日の問題の見出しのランキングボタン: keep the title on one line — tighten the button (.cmp), then show the podium alone (.ic)
function fitRkB() {
  const b = document.getElementById('dRkB'); if (!b || !b.offsetWidth) return;
  const h = b.parentNode.querySelector('h3'), over = () => h && (h.scrollWidth > h.clientWidth + 1 || h.offsetHeight > parseFloat(getComputedStyle(h).fontSize) * 1.9);
  b.classList.remove('cmp', 'ic'); if (over()) { b.classList.add('cmp'); if (over()) { b.classList.remove('cmp'); b.classList.add('ic'); } }
}
addEventListener('resize', () => fitRkB()); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitRkB());
function openRank(tab) {
  const tabs = ['e', 'm', 'h', 's'];
  openModal(`<h3>${esc(t('rk.title'))}</h3><div class="rtabs">${tabs.map(k => `<button data-k="${k}" class="${k === tab ? 'on' : ''}">${esc(k === 's' ? t('rk.stars') : t('d.' + k))}</button>`).join('')}</div>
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
  const isS = k === 's', path = isS ? 'slit/s' : `slit/d/${today()}/${k}`;
  try {
    if (DB.name) { if (isS) await ON.putStars({ n: DB.name, i: M ? M.iconNum() : 0, s: totalStars() }).catch(() => {}); else { const r = (DD.days[today()] || {})[k]; if (r && (!newDaily(today()) || r.v === 3)) await ON.putDaily(today(), k, Object.assign({ n: DB.name, i: M ? M.iconNum() : 0, t: r.f != null ? r.f : r.t }, r.v ? { v: r.v } : {})).catch(() => {}); } }
    // (2026-12-07) the release day of the new puzzles (NEW_FROM): the board holds times of the day's puzzle before too — only the
    // times of the new one (v: 3) are shown and ranked
    const mixed = !isS && today() === NEW_FROM;
    let rows = await ON.top(path, mixed ? 200 : 50, isS ? 's' : 't', !isS);
    if (mixed) rows = rows.filter(r => r.v === 3).slice(0, 50);
    if ($('#rList') !== L) return;
    L.innerHTML = rows.length ? `<ol>${rows.map((r, i) => `<li class="${r.uid === ON.uid ? 'me' : ''}"><span class="rk">${i + 1}</span>${M ? M.rankAvatar(r.i) : ''}<span class="rn">${esc(r.n)}</span><b>${isS ? '★ ' + r.s : fmt(r.t)}</b></li>`).join('')}</ol>` : `<p class="rmsg">${esc(t('rk.none'))}</p>`;
    // (the join row was put up at the start: re-drawing it here would wipe a name being typed)
    if (DB.name) { let m = await ON.mine(path, isS ? 's' : 't', !isS); if (m && mixed) { const ix = rows.findIndex(r => r.uid === ON.uid); m = m.me.v === 3 ? { me: m.me, rank: ix >= 0 ? ix + 1 : rows.filter(r => r.t < m.me.t).length + 1 } : null; } me.innerHTML = m ? `<div class="rmine"><span>${esc(t('rk.me'))}</span><b>${m.rank}${esc(t('rk.th'))}</b><span>${isS ? '★ ' + m.me.s : fmt(m.me.t)}</span></div>` : meHold(); }
  } catch (e) { if ($('#rList') === L) L.innerHTML = `<p class="rmsg">${esc(t('rk.err'))}</p>`; }
}

// ---------------------------------------------------------------- rules
function openRules(page) { try { localStorage.setItem('aicoding-slither-rules-seen', '1'); } catch (e) {} if (window.SlitherRules) SlitherRules.open(page || 0); }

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
  xmode: '<svg viewBox="0 0 24 24"><path d="M7.5 7.5l9 9M16.5 7.5l-9 9"/><rect x="3" y="3" width="18" height="18" rx="5" stroke-dasharray="2.5 3"/></svg>',
  rank: '<svg viewBox="0 0 24 24"><path d="M7 4h10v4a5 5 0 0 1-10 0zM5 5H3v1a4 4 0 0 0 4 4M19 5h2v1a4 4 0 0 1-4 4M10 13h4v3h-4zM8 20h8"/></svg>',
};
function wire() {
  [['btnAch', 'rank'], ['btnHelp', 'help'], ['btnSet', 'gear'], ['homeLink', 'home'], ['lvBack', 'back'], ['pBack', 'back'], ['cUndo', 'undo'], ['cReset', 'reset'], ['cHint', 'hint'], ['cMode', 'xmode'], ['pPause', 'pause'], ['btnRank', 'rank']].forEach(([id, k]) => { const e = document.getElementById(id); if (e) e.insertAdjacentHTML('afterbegin', IC[k]); });
  $('#btnHelp').onclick = () => openRules(0);
  $('#btnAch').onclick = () => { DB.achSeen = achList().filter(x => x.done).length; save(); openAch(); };
  $('#btnSet').onclick = openSettings;
  $$('#tabs button').forEach(b => { b.onclick = () => { if (document.body.dataset.screen !== 'home') { setTab(b.dataset.t, true); renderHome(); show('home'); } else { setTab(b.dataset.t); tabNav(); return; } setTab(b.dataset.t); }; });
  // every button answers the finger: a soft tick and (where the phone can) a tiny tap
  document.addEventListener('pointerdown', e => { const b = e.target.closest('button, a.ib'); if (!b || b.disabled || b.id === 'board') return; SND.tap(); if (DB.vib && navigator.vibrate) try { navigator.vibrate(4); } catch (er) {} }, { passive: true });
  $('#lvBack').onclick = () => appBack();
  // (2026-12-06) ‹ while paused: the shared pause veil (shared/pauseveil.js) keeps a history entry of its own and answers the next back with
  // つづける — so the veil goes first and its entry comes off (history.state.pv gone), then the way up
  const leaveVeil = then => { const pv = $('#pauseOv'); if (!pv || pv.hidden) { then(); return; } unpause(); let n = 0; const w = () => { if (!(history.state && history.state.pv) || ++n > 16) then(); else setTimeout(w, 50); }; setTimeout(w, 80); };
  $('#pBack').onclick = () => leaveVeil(pBack0);
  const pBack0 = () => { saveCur(); stopTimer(); if (appDepth > 0 && history.state && history.state.scr === 'play') { history.back(); return; } if (G && G.mode === 'stage') openLevel(G.l); else { renderHome(); show('home'); } G = null; };
  $('#cUndo').onclick = () => { if (board) board.undo(); updCtl(); };
  $('#cReset').onclick = () => { if (board) board.reset(); updCtl(); };
  $('#cHint').onclick = doHint;
  $('#cMode').onclick = () => { if (!board) return; board.setMode(board.mode === 'x' ? 'line' : 'x'); DB.mode = board.mode; save(); updCtl(); tip(t(board.mode === 'x' ? 'g.modeXTip' : 'g.modeLTip'), 2000); };
  $('#pPause').onclick = () => { if (!G || G.done) return; G.paused = true; stopTimer(); $('#pauseOv').hidden = false; };
  $('#pauseGo').onclick = () => { $('#pauseOv').hidden = true; if (!G) return; G.paused = false; if (!G.wait) startTimer(); };
  // leaving while paused (its ← / the browser back / a swipe): the stage's list (a daily: home), and the veil never stays over the next stage
  $('#pauseQuit').onclick = () => leaveVeil(pBack0);
  document.addEventListener('keydown', e => {
    if (document.body.dataset.screen !== 'play' || !$('#mw').hidden || e.target.tagName === 'INPUT') return;
    if ((e.key === 'z' && (e.ctrlKey || e.metaKey)) || e.key === 'Backspace' || e.key === 'ArrowLeft') { e.preventDefault(); $('#cUndo').click(); }
    else if (e.key === 'r' || e.key === 'R') $('#cReset').click();
    else if (e.key === 'h' || e.key === 'H') doHint();
    else if (e.key === 'x' || e.key === 'X') $('#cMode').click();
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
  addEventListener('touchstart', e => {
    sw = null; if (e.touches.length !== 1) return; const t0 = e.touches[0], scr = document.body.dataset.screen;
    if (scr === 'home' || t0.clientX > 20 || !$('#mw').hidden || !$('#clearOv').hidden || document.querySelector('.ssk-ov')) return;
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
  const openOv = () => !$('#mw').hidden || !$('#clearOv').hidden || document.querySelector('.ssk-ov, [data-hmodal]');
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
  try { [STAGES, DAILY] = await Promise.all([fetch('stages.json?v=' + (window.SLIT_STAGES_V || 1)).then(r => r.json()), fetch('daily.json?v=' + (window.SLIT_DAILY_V || 1)).then(r => r.json()), fetch('daily-var.json?v=' + (window.SLIT_DVAR_V || 1)).then(r => r.json()).catch(() => null).then(j => { DVAR = j; })]); } catch (e) { document.body.insertAdjacentHTML('beforeend', '<p style="padding:20px">stages.json …</p>'); return; }
  // (the stage numbers that pick each stage's colours and sounds stay as before LEVEL 1 「ちいさな輪」 came in front; its own stages take
  // the numbers after the variants, VBASE + 90 …)
  { let a = 0; G0 = STAGES.levels.map(L => { if (L.intro) return VBASE + 90; const x = a; a += L.s.length; return x; }); }
  // the stages grew from 20 to 50 a level (2026-12-02): levels already open under the old rule (14 of the 20 before) stay open
  if (DB.op == null) { DB.op = 0; save(); }
  try { history.replaceState({ scr: 'home' }, ''); } catch (e) {}
  if (window.SlitherMetaInit) M = SlitherMetaInit({ t, esc, motif: 'loop', achIc: ACH_IC, claimAch, owed, achName, save, SND, openModal, closeModal, toast: toastHome, COIN, fmtN, coinPill, coinFly, bumpCoins, earn, wallet, achList, medal, renderProfile, lineAvatar: () => LINE_AV, onSkin: I => applyTheme(I), get DB() { return DB; }, get DD() { return DD; }, get LANG() { return LANG; } });
  renderHome(); show('home');
  // first visit of the day: the old book's notice or the welcome gift, then the stamp card (not when a link opens a puzzle)
  const q0 = new URLSearchParams(location.search);
  if (M && !q0.get('stage') && !q0.get('daily')) { M.migNote() || M.welcomeGift(); M.loginCheck(); }
  // ?stage=L-S / ?daily=e opens straight into a puzzle (links from the portal and the tests)
  const q = new URLSearchParams(location.search);
  if (q.get('stage')) { const [l, s] = q.get('stage').split('-').map(n => +n - 1); if (STAGES.levels[l] && STAGES.levels[l].s[s]) play(l, s); }
  else if (q.get('daily')) playDaily(q.get('daily'));
  document.body.classList.add('ready');
}
window.SlitherApp = { vTutor, get vtB() { return vtB; }, playVar: (k, s) => loadVar().then(() => playVar(k, s)), closeClear, get LANG() { return LANG; }, t, get board() { return board; }, ensureBoard, get G() { return G; }, play, playDaily, openRules, show, E: HE, B: HB, SND, get theme() { return DB.theme; }, applyTheme, get DB() { return DB; }, get M() { return M; } };
// (2026-12-05 ユーザー「上のメニューバー（共通ヘッダー）は常に出ているように」) PC・タブレット: the home's top bar (series · logo ·
// 実績・ルール・設定・ホーム) stays at the top of every screen — the stage list, the game, the clear card; the screens below take the
// height that is left (--toph). Phones keep it on the home only (the board needs the height).
(function keepTop() {
  const top = document.querySelector('#home > header.top'); if (!top) return;
  document.body.insertBefore(top, document.body.firstChild); document.body.classList.add('gtop');
  const set = () => document.documentElement.style.setProperty('--toph', (top.getClientRects().length ? top.offsetHeight : 0) + 'px');
  try { new ResizeObserver(set).observe(top); } catch (e) {} addEventListener('resize', set); set();
})();
boot();
})();
