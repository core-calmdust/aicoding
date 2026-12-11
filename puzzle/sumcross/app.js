/* サムクロス — the page: home (continue, today's puzzles, the 20 levels), a level's stages, the variants, the play screen, the clear
   card, settings, rankings. Saves in localStorage 'aicoding-sumcross' (+ '-daily'). The board itself is board.js, the rules tour rules.js.
   (The page is built on ひとふでライン's: the same portal, history, rewards and shared gacha.) */
(function () {
'use strict';
const HE = window.SumEngine, HB = window.SumBoard, SND = window.SumSound, I = window.SUM_I18N;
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
const KEY = 'aicoding-sumcross';
const DEF = { v: 1, st: {}, vst: {}, vseen: {}, claim: {}, last: null, hints: 5, theme: 'sea', snd: true, vib: true, auto: true, dim: true, tidy: true, name: '', seenRule: {}, cur: null, tot: 0 };
let DB = (() => { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return Object.assign({}, DEF); } })();
if (!DB.vst) DB.vst = {}; if (!DB.vseen) DB.vseen = {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} };
const DKEY = 'aicoding-sumcross-daily';
let DD = (() => { try { return JSON.parse(localStorage.getItem(DKEY) || '{}') || {}; } catch (e) { return {}; } })();   // { days: { date: { e: {t, h}, … } }, streak, best, last }
DD.days = DD.days || {};
const saveD = () => { try { localStorage.setItem(DKEY, JSON.stringify(DD)); } catch (e) {} };
const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const fmt = ms => { if (ms == null) return '—'; const s = Math.floor(ms / 1000), m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0') + (ms < 600000 ? '.' + Math.floor(ms % 1000 / 100) : ''); };

// ---------------------------------------------------------------- data
let STAGES = null;
let M = null;   // rewards, gacha and the character book (meta.js)
const dailyCache = {};
// (2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合はデイリーのふつう〜難しいに取り入れて欲しい」) 変わり種の日: on the days
// shared/dailyvar.js names (engine.js DVAR_PLAN), ふつう / むずかしい come from daily-var.json (tools/gen-daily-var.js) with the rule's key
// in J.vr; the other days (and かんたん) are made on the device as before. dailyJ(d, k): the puzzle, or null while the file is on its way
const DVAR_V = 1;
let DVAR = null, dvLoading = null;
const dvPick = (d, k) => window.DailyVar && HE.DVAR_PLAN ? DailyVar.pick('sumcross', d, k, HE.DVAR_PLAN) : null;
function dvLoad() { if (DVAR) return Promise.resolve(DVAR); return dvLoading || (dvLoading = fetch('daily-var.json?v=' + DVAR_V).then(r => r.json()).then(j => (DVAR = j)).catch(() => (DVAR = { m: {}, h: {} }))); }
function dailyJ(d, k) {
  const key = d + ':' + k; if (dailyCache[key]) return dailyCache[key];
  const x = dvPick(d, k);
  if (x) { if (!DVAR) return null; const L = DVAR[k] && DVAR[k][x.r]; if (L && L.length) return (dailyCache[key] = Object.assign({ vr: x.r }, L[x.j % L.length])); }   // (a pool that cannot be read: the ordinary puzzle)
  return (dailyCache[key] = HE.daily(d, k));
}
// the techniques (a level's letters, stages.json L.r): f のこり1マス · u ひとつだけの組 · r 入る数のはば · k 組み合わせ · t もしも;
// and the variant rules: x かけ算 · e 偶数マス · n 大小 · q かくれ数 · p (mix) たし算とかけ算
const RULE_IC = {
  f: '<svg viewBox="0 0 24 24"><rect x="2.5" y="8" width="6" height="8" rx="1.6"/><rect x="9" y="8" width="6" height="8" rx="1.6"/><rect x="15.5" y="8" width="6" height="8" rx="1.6" fill="currentColor" fill-opacity=".28"/></svg>',
  u: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="8" height="10" rx="2"/><rect x="13" y="7" width="8" height="10" rx="2"/><path d="M7 10.5v3M15.5 10.5h3v1.5h-3v1.5h3"/></svg>',
  r: '<svg viewBox="0 0 24 24"><path d="M4 12h16M7 8.5 3.5 12 7 15.5M17 8.5l3.5 3.5-3.5 3.5"/><path d="M12 6v12" stroke-dasharray="1.6 2"/></svg>',
  k: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/><path d="M14.5 17.2l2 2 3.6-3.8"/></svg>',
  t: '<svg viewBox="0 0 24 24"><path d="M9.3 9.2a2.8 2.8 0 1 1 3.8 2.6c-.7.3-1.1.9-1.1 1.6v.8"/><circle cx="12" cy="17.3" r=".6" fill="currentColor"/><circle cx="12" cy="12" r="9.5"/></svg>',
  x: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/></svg>',
  e: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="8.5" height="14" rx="2"/><rect x="13" y="5" width="8.5" height="14" rx="2"/><circle cx="17.25" cy="12" r="2.8" fill="currentColor" fill-opacity=".45" stroke="none"/></svg>',
  n: '<svg viewBox="0 0 24 24"><rect x="2" y="6" width="8" height="12" rx="2"/><rect x="14" y="6" width="8" height="12" rx="2"/><path d="M13.2 9.5 10.8 12l2.4 2.5"/></svg>',
  q: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5"/><circle cx="12" cy="16.8" r=".5" fill="currentColor"/></svg>',
  p: '<svg viewBox="0 0 24 24"><path d="M7 3.5v7M3.5 7h7"/><path d="M14 14l6 6M20 14l-6 6"/><path d="M4 20 20 4" stroke-dasharray="1.5 2.2"/></svg>',
};
const TOP = L => (L.r || 'f').slice(-1);   // a level's newest technique
const stKey = (l, s) => (l + 1) + '-' + (s + 1);
const rec = (l, s) => DB.st[stKey(l, s)];
const clearedIn = l => STAGES.levels[l].s.filter((_, s) => rec(l, s)).length;
const starsIn = l => STAGES.levels[l].s.reduce((a, _, s) => a + ((rec(l, s) || {}).s || 0), 0);
const totalStars = () => STAGES.levels.reduce((a, _, l) => a + starsIn(l), 0);
// (2026-12-02: 50 stages a level) a level opens when 30 of the one before are cleared; levels opened under the old rule (14 of 20)
// stay open (DB.op: the highest level open when the stages grew, set once)
const OPEN_AT = 30;
// (2026-12-07 ユーザー「ステージのロックが厳しい。最初からある程度は遊ばせる」: the first chapter of every course is open from the start)
const grpHead = l => { const g = grpOf(STAGES.levels[l]); return STAGES.levels.findIndex(L => grpOf(L) === g) === l; };
const levelOpen = l => l === 0 || grpHead(l) || clearedIn(l - 1) >= OPEN_AT || clearedIn(l) > 0;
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
let navPop = false, navIgnore = 0, navIgnoreT = 0, appDepth = 0, navFix = null;
// the depths of this game's own entries, oldest first (home → a level → a stage is [0, 1, 2]; the hero's ▶ straight to a stage, [0, 2])
const navStack = [0];
const navState = id => id === 'level' ? { scr: 'level', l: curLevel } : id === 'play' ? (G && G.mode === 'daily' ? { scr: 'play', d: G.tier } : G && G.mode === 'var' ? { scr: 'play', v: G.vk, s: G.s } : { scr: 'play', l: G ? G.l : 0, s: G ? G.s : 0 }) : { scr: 'home' };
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
// (2026-12-05) "the same screen" is told by a count of screen changes, not the screen's name: a level opened again within the 650 ms
// (‹ then a quick tap on the next LEVEL) was taken for a dead back and thrown home
let showN = 0;
// A dialog just closed by its button still has its own entry on top for 90 ms (closeModal): a ‹ pressed in that moment takes both
// entries at once (before, the dialog's late back was read as the screen's and the ‹ did nothing — the ranking from the clear card, ×, ‹)
function histBack(up) { const n0 = showN; clearTimeout(histBack.t); let k = 1;
  if (mHist && $('#mw').hidden && history.state && history.state.mTop === mId) { clearTimeout(mBackT); mHist = false; k = 2; }
  if (window.PauseVeil && PauseVeil.leave) k += PauseVeil.leave();   // (2026-12-11) paused: the veil's own entry goes with this back (before, the veil ate the move and ‹ waited for the 650 ms fallback)
  try { history.go(-k); } catch (e) { up(); return; } histBack.t = setTimeout(() => { if (showN === n0) up(); }, 650); }
addEventListener('popstate', e => {
  cancelAuto(); const wasHome = document.body.dataset.screen === 'home';
  // a dialog first: the shared ones (gacha, book, skins — shared code with its own history entry and close) are left to their own
  // handler; this game's own dialog is closed and the screen's entry put back — no screen change either way
  // (a move of our own that never came — Safari drops a history.go() that another one overtakes — must not eat the user's next back)
  if (navIgnore > 0 && Date.now() - navIgnoreT > 1500) { navIgnore = 0; navFix = null; }
  if (navIgnore > 0) { navIgnore--; if (navFix) { try { if (navFix.add) history.pushState(navFix.st, ''); else history.replaceState(navFix.st, ''); } catch (er) {} navFix = null; } return; }   // a go(-n) of navNote: the screen is already shown
  if (e.state && e.state.scr == null) return;   // not one of this game's entries
  if (document.querySelector('.ssk-ov, [data-hmodal]')) return;
  if (!$('#mw').hidden) { closeModal(true); return; }
  // (2026-12-11 ユーザー「ポップアップが出るやつ全てダメそう」: 設定・実績・ルールコースなどを閉じるとデイリーとランキングが書き直し) a dialog closed by
  // its ✕ / Esc / backdrop takes its own history entry off with a back. Where that back reaches this handler before the dialog's own
  // (the order the listeners run in differs between browsers), it lands on the screen already shown: nothing is drawn again
  // (the home tabs' spare entry going still brings ホーム back)
  { const s0 = e.state || { scr: 'home' }; if (s0.scr === document.body.dataset.screen) { const ns = navState(s0.scr); if (Object.keys(ns).every(k => ns[k] === s0[k])) { if (s0.scr === 'home' && wasHome && !s0.htab && curTab !== 'daily') setTab('daily'); return; } } }
  const st = e.state || { scr: 'home' };
  closeOverlays();
  if (document.body.dataset.screen === 'play') { saveCur(); stopTimer(); }
  navPop = true;
  try {
    if (st.scr === 'level' && STAGES && typeof st.l === 'string' && VAR) openVSet(st.l.slice(2));
    else if (st.scr === 'level' && STAGES && STAGES.levels[st.l]) openLevel(st.l);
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
// (2026-12-05 PC の新しい配置で ‹ がステージ一覧の1面目と同じ位置に来た) a double click on ‹ must not open the stage under it on the list
// (only a press on the spot where ‹ was: a quick, deliberate tap elsewhere on the list still opens its stage — back.js taps right away)
let leftPlayT = 0, leftPlayR = null;
const fromPlayJust = ev => { if (performance.now() - leftPlayT >= 400 || !leftPlayR || !ev) return false; const r = leftPlayR, m = 6; return ev.clientX >= r.left - m && ev.clientX <= r.right + m && ev.clientY >= r.top - m && ev.clientY <= r.bottom + m; };
function show(id) { if (window.ShareCard && ShareCard.isOpen) ShareCard.close(); if (document.body.dataset.screen === 'play' && id !== 'play') { leftPlayT = performance.now(); const b = document.getElementById('pBack'); leftPlayR = b ? b.getBoundingClientRect() : null; } showN++; cancelAuto(); if (id !== 'play') { const ov = document.getElementById('clearOv'), lx = document.getElementById('lvx'); if (ov && !ov.hidden) closeClear(); if (lx && !lx.hidden) { lvxT.forEach(clearTimeout); lvxT = []; lx.classList.remove('on', 'out', 'ff'); lx.hidden = true; lx.innerHTML = ''; } } moveTabs(); navNote(id); $$('.screen').forEach(e => { const on = e.id === id; if (on && e.hidden) { e.classList.remove('enter'); void e.offsetWidth; e.classList.add('enter'); } e.hidden = !on; }); document.body.dataset.screen = id; if (id !== 'play') stopTimer(); requestAnimationFrame(() => { const t = document.querySelector('#home .top'); if (t && t.offsetHeight) document.body.style.setProperty('--topH', t.offsetHeight + 'px'); }); if (STAGES) renderSG(); window.scrollTo(0, 0); }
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
/* the page: a light sea-and-sand paper (cards white, the bars and buttons the sea's teal, a coral second colour). A shared skin with a
   colour moves the hue of the bars and soft fills to its page colour (a skin with almost no colour keeps the sea). */
function skinVars(I) {
  let h = 178;
  if (I && I.page) { const [, C0, h0] = hexOklch(I.page); if (C0 >= .02) h = Math.round(h0); }
  const o = (L, C, hh = h) => `oklch(${L} ${C} ${Math.round(hh) % 360})`;
  return { '--bar': o(.62, .085), '--bar2': o(.54, .085), '--acc': o(.6, .1), '--acc2': o(.7, .12, 35), '--soft': o(.955, .022), '--bg': o(.968, .014), '--card': o(.997, .004), '--board': o(.985, .01), '--line': o(.905, .02), '--mute': o(.52, .03) };
}
let themeKey = '';
function applyTheme(I) {
  if (I === undefined) I = M && M.skinNow ? M.skinNow() : null;
  const b = document.body, th = 'sea', v = skinVars(I), key = th + JSON.stringify(v || {});
  if (key === themeKey) return; themeKey = key;
  DB.theme = th; b.dataset.theme = th;
  SKIN_VARS.forEach(k => b.style.setProperty(k, v[k]));
  const mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = '#e4f1ee';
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
  const last = DB.last && STAGES.levels[DB.last[0]] ? DB.last : [0, 0];
  let [cl, cs] = last; if (rec(cl, cs)) { const n = nextStage(cl, cs); if (n && stageOpen(n[0], n[1])) [cl, cs] = n; }
  return [cl, cs];
}
function renderHome() {
  const [cl, cs] = nextOpen(), fresh = !Object.keys(DB.st).length, J = STAGES.levels[cl].s[cs];
  $('#heroCap').textContent = fresh ? t('h.first') : 'LEVEL ' + (cl + 1) + ' · STAGE ' + (cs + 1);
  $('#heroTitle').textContent = t('lv.' + (cl + 1));
  const P = HE.parse(J), tk = TOP(STAGES.levels[cl]);
  $('#heroSub').innerHTML = `<span>${esc(t('h.isl', { n: P.N }))}</span><i class="ric r${tk}" role="img" title="${esc(t('rule.' + tk))}" aria-label="${esc(t('rule.' + tk))}">${RULE_IC[tk]}</i>`;   // (2026-12-06 ユーザー「B」) the rule: its icon only (its name on a long press / hover), so the tags stay on one row
  $('#heroGo').innerHTML = `${esc(fresh ? t('h.start') : t('h.cont'))} <span class="arw">▶</span>`;
  $('#heroGo').onclick = () => play(cl, cs);
  // the hero's right side (PC): this LEVEL's progress and the whole count
  { const hs = $('#heroSide'), c = clearedIn(cl), n = STAGES.levels[cl].s.length;
    if (hs) hs.innerHTML = `<div class="hsr"><svg class="bigring" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="v" cx="22" cy="22" r="19" style="stroke-dasharray:${(c / n * 119.4).toFixed(1)} 119.4"/></svg><b class="num">${c}</b><small class="num">/${n}</small></div>
      <div class="hsl"><span>LEVEL ${cl + 1} ★</span><b class="num">${starsIn(cl)}<small>/${n * 3}</small></b></div><div class="hsl"><span>${esc(t('r.cleared'))}</span><b class="num">${Object.keys(DB.st).length}<small>/${nStages()}</small></b></div>`; }
  // the live board: this stage, or — while the stages are tiny — a fuller one from the levels just ahead
  let DJ = J, tag = '';   // (2026-12-06 ユーザー「盤面表示のところのレベル表記は不要（下にあるし）」) no LEVEL on the picture: the line under it says it
  if (P.N < 9) { const L2 = STAGES.levels[Math.min(STAGES.levels.length - 1, cl + 1)]; DJ = L2.s[Math.min(L2.s.length - 1, 4)]; tag = t('h.preview'); }
  $('#heroTag').textContent = tag;
  startDemo(DJ, HB.sceneOf(gIdx(cl, cs)));
  renderProfile();
  renderLevels();
  // build today's three puzzles while the page is idle (a phone needs a moment for the hard one)
  const idle = window.requestIdleCallback || (f => setTimeout(f, 400)), d = today();
  if (dvPick(d, 'm') || dvPick(d, 'h')) dvLoad().then(() => { if (curTab === 'daily' && document.body.dataset.screen === 'home') renderDailyTab(); });
  ['e', 'm', 'h'].forEach((k, i) => idle(() => dailyJ(d, k), { timeout: 3000 + i * 1000 }));
  if (!curTab) curTab = DB.tab || 'daily';   // ホーム holds つづきから too, so a first visit starts there
  setTab(curTab, true);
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
  box.innerHTML = `<div class="card mecard"><div class="megrid">${items.map(([k, l, dot]) => `<button type="button" data-me="${k}">${ic[k]}<b>${esc(l)}</b>${dot ? '<i class="gdot"></i>' : ''}</button>`).join('')}</div></div><div class="card mecal" id="meCal"></div><div class="card mesec" id="meSec"></div>`;
  fitWords('#meP .megrid button b');
  const cal = $('#dCal'), secs = $$('#dailyP .dlow .dsec');
  if (cal) { $('#meCal').replaceWith(cal); cal.classList.add('mecal'); }
  secs.forEach(x => $('#meSec').appendChild(x)); if (!secs.length) $('#meSec').remove();
  $$('#meP [data-me]').forEach(b => b.onclick = () => { const k = b.dataset.me; if (k === 'ga') M.openGacha(); else if (k === 'zk') M.openZukan(); else if (k === 'rk') openRank('e'); else if (k === 'ach') { DB.achSeen = achList().filter(a => a.done).length; save(); openAch(); } else if (k === 'set') openSettings(); else openRules(0); });
}
// (2026-12-04 re-review) a label never breaks inside a word (de 「Einstellunge／n」, en 「Achievement／s」 on a 360px phone): the
// longest word is fitted by stepping the size down, never below 12px; still laid out later (a hidden tab) → tried again next frames
function fitWords(sel, tries) {
  const els = $$(sel); if (!els.length) return;
  if (els.some(e => !e.clientWidth)) { if ((tries | 0) < 60) requestAnimationFrame(() => fitWords(sel, (tries | 0) + 1)); return; }
  els.forEach(e => { e.style.fontSize = ''; let fs = parseFloat(getComputedStyle(e).fontSize) || 15; while (e.scrollWidth > e.clientWidth + .5 && fs > 12) { fs -= .5; e.style.fontSize = fs + 'px'; } });
}
addEventListener('resize', () => { if ($('#meP .megrid')) fitWords('#meP .megrid button b'); });
function meDot() { const b = $('#tabs button[data-t="me"]'); if (!b || !STAGES) return; b.classList.toggle('dot', !!(pendingAch().length || (M && M.ok && M.freeTen()))); }
addEventListener('resize', () => { if (curTab === 'me' && !narrowHome() && document.body.dataset.screen === 'home') setTab('daily', true); });
function setTab(k, quiet) {
  if (k === 'me' && !narrowHome()) k = 'daily';
  curTab = k; if (DB.tab !== k) { DB.tab = k; save(); }
  const hw = $('.hwrap'); if (hw) hw.dataset.tab = k; if (k === 'daily') requestAnimationFrame(() => fitRkB()); meDot(); if (k === 'me') requestAnimationFrame(() => fitWords('#meP .megrid button b'));
  $$('#tabs button').forEach(b => { const on = b.dataset.t === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $$('.tabp').forEach(p => { p.hidden = p.dataset.p !== k; if (!p.hidden && !quiet) { p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); } });
  const b = $(`#tabs button[data-t="${k}"]`), pill = $('#tabs .tabpill');
  if (b && pill) { pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft}px)`; }
  if (k === 'daily') renderDailyTab(); else if (k === 'rec') renderRecords(); else if (k === 'me') renderMe(); else if (k === 'var') renderVar();
  if (STAGES) renderSG();
}
// ---- the stage list (2026-12-02, まいにち数独's コレクション): one panel with the overall bar, the five groups (by rule) with their
// progress, and a card per LEVEL with its own bar. Phones: two columns, and a row of group chips fixed above the tab bar shows one group.
// the five groups (stages.json L.g): 入門 · 初級 · 中級 · 上級 · 達人, each its own sea colour
const GROUPS = [['a', '#5cc6b4'], ['b', '#5aa9d6'], ['c', '#8f8fe0'], ['d', '#e48f78'], ['e', '#d9a94a']];
const grpOf = L => L.g || 'a';
const grpName = g => t('g.' + g);
function grpList() {
  return GROUPS.map(([g, col]) => { const ls = STAGES.levels.map((L, l) => l).filter(l => grpOf(STAGES.levels[l]) === g);
    return { g, col, ls, n: ls.reduce((a, l) => a + clearedIn(l), 0), L: ls.reduce((a, l) => a + STAGES.levels[l].s.length, 0), open: ls.some(levelOpen) }; }).filter(x => x.ls.length);
}
function lvCard(l) {
  const L = STAGES.levels[l], open = levelOpen(l), c = clearedIn(l), s = starsIn(l), n = L.s.length, pct = c / n;
  const tk = TOP(L), ic = `<i class="ric r${tk}" title="${esc(t('rule.' + tk))}">${RULE_IC[tk]}</i>`;
  return `<button class="lv${open ? '' : ' lock'}${c === n ? ' full' : ''}" data-l="${l}" style="--i:${l}" ${open ? '' : 'aria-disabled="true"'}>
      <span class="lvart"><canvas class="lvcv"></canvas>${open ? `<svg class="lvring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5"/><circle class="v" cx="18" cy="18" r="15.5" style="stroke-dasharray:${(pct * 97.4).toFixed(1)} 97.4"/></svg>` : ''}</span>
      <span class="lvtx"><span class="lvno">LEVEL ${l + 1}</span><b class="lvnm">${esc(t('lv.' + (l + 1)))}</b><span class="lvr">${ic}${open && c ? `<span class="lvst">★ ${s}<small>/${n * 3}</small></span>` : ''}</span>
        <span class="lvpg"><span class="lvpb"><i style="width:${(pct * 100).toFixed(1)}%"></i></span><small class="num">${c}/${n}</small></span></span>
      ${open ? '' : '<span class="lk"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>'}</button>`;
}
function renderLevels() {
  const g = $('#lvGrid'), gs = grpList(), all = nStages(), done = Object.keys(DB.st).length;
  g.innerHTML = `<div class="sth"><h2>${esc(t('h.levels'))}</h2><small>${esc(t('h.stcount', { l: STAGES.levels.length, n: STAGES.levels[0].s.length }))}</small></div>
    <div class="stbar"><span class="lvpb"><i style="width:${(done / all * 100).toFixed(1)}%"></i></span><b class="num">${done} / ${all}</b></div>
    <div class="stjump">${gs.map(x => `<button type="button" data-j="${x.g}" style="--tc:${x.col}" class="${x.n >= x.L ? 'done' : ''}${x.open ? '' : ' lkd'}"><b>${esc(grpName(x.g))}</b><small class="num">${x.n}/${x.L}</small></button>`).join('')}</div>
    ${gs.map(x => `<section class="stg" data-sg="${x.g}" style="--tc:${x.col}"><div class="stgh"><b>${esc(grpName(x.g))}</b><span>${esc(t('g.' + x.g + '.s'))}</span><small class="num">${x.n}/${x.L}</small></div>
      <div class="lvgrid">${x.ls.map(lvCard).join('')}</div></section>`).join('')}`;
  $$('#lvGrid .lv').forEach(b => { b.onclick = () => { const l = +b.dataset.l; if (!levelOpen(l)) { toastHome(t('h.locked', { n: l }), b); return; } openLevel(l); }; });
  $$('#lvGrid .stjump button').forEach(b => { b.onclick = () => { const e = $(`#lvGrid .stg[data-sg="${b.dataset.j}"]`); if (e) e.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }; });
  requestAnimationFrame(() => $$('#lvGrid .lv').forEach(b => { const l = +b.dataset.l, L = STAGES.levels[l], pick = L.s[Math.min(L.s.length - 1, 9)]; HB.thumb(b.querySelector('canvas'), HE.parse(pick), HB.sceneOf(gIdx(l, 9)), { ink: clearedIn(l) / L.s.length, num: false, pad: 3 }); }));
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
  add('c', 'a.c', cl, [10, 50, 150, 400, 1000], 'c');
  add('s', 'a.s', tot, [30, 150, 600, 1500, 3000], 's');
  add('p', 'a.p', three, [10, 60, 250, 600], 'p');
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
  AxBook.ach({ open: openModal, $, $$, esc, t, lang: () => LANG, game: t('title'), av: () => M ? M.avatarHtml() : LINE_AV, motif: 'sumcross', groups: ACH_GROUPS,
    tabIc: k => ACH_IC[ACH_TABIC[k] || k], list: achList, owed, claimed: a => DB.claim[a.id], medal, name: achName, COIN, fmtN, coinPill,
    claim: claimAch, after: renderProfile, tap: () => { if (SND.tap) SND.tap(); }, tab });
}
const ACH_TABIC = { coll: 'face', t: 'tm' };
// ---- the profile card: who, how far, and the shortcuts
const LINE_AV = '<svg viewBox="0 0 64 64"><defs><linearGradient id="smavg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e57a5f"/><stop offset="1" stop-color="#c2452f"/></linearGradient></defs><rect width="64" height="64" rx="18" fill="url(#smavg)"/><rect x="13" y="13" width="18" height="18" rx="3.5" fill="#34405a"/><path d="M15.5 15.5 28.5 28.5" stroke="#fbf3df" stroke-width="1.8" stroke-linecap="round"/><rect x="33" y="13" width="18" height="18" rx="3.5" fill="#fbf3df"/><rect x="13" y="33" width="18" height="18" rx="3.5" fill="#fbf3df"/><rect x="33" y="33" width="18" height="18" rx="3.5" fill="#ffd56a"/><g font-family="Jost,sans-serif" font-weight="800" font-size="13" text-anchor="middle" fill="#c2452f"><text x="42" y="26.5">1</text><text x="22" y="46.5">3</text><text x="42" y="46.5">5</text></g></svg>';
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
  if (ON && ON.available && DB.name) ON.mine('sumcross/s', 's', false).then(m => { const e = $('#pRank'); if (e && m) { e.textContent = '#' + m.rank; if (!DB.bestRank || m.rank < DB.bestRank) { DB.bestRank = m.rank; save(); achDot(); } } }).catch(() => {});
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
      <div class="dcards">${tiers.map((k, i) => { const r = r0[k]; return `<div class="dcw">${r && window.ShareCard ? `<button type="button" class="dshr" data-k="${k}" aria-label="${esc((ShareCard.TX[LANG] || ShareCard.TX.en).btn)}" title="${esc((ShareCard.TX[LANG] || ShareCard.TX.en).btn)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/></svg></button>` : ''}<button class="dcard${r ? ' ok' : ''}${dvx[k] ? ' dv' : ''} t${i}" data-k="${k}" style="--i:${i}${dvx[k] ? `;--v1:${VCOL[dvx[k].r][0]};--v2:${VCOL[dvx[k].r][1]}` : ''}"><span class="dart"><canvas></canvas>${r ? '<span class="dchk">✓</span>' : ''}${dvx[k] ? `<span class="dvr" title="${esc(t('v.title') + ' · ' + t('v.' + dvx[k].r))}"><i class="ric rv">${VIC[dvx[k].r]}</i><b>${esc(t('v.' + dvx[k].r + '.s'))}</b></span>` : ''}</span>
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
  const idle = window.requestIdleCallback || (f => setTimeout(f, 60)), rules = {}, vrs = {};
  tiers.forEach((k, i) => idle(() => { const J = dailyJ(d, k), cv = $(`#dailyP .dcard[data-k="${k}"] canvas`); if (!J || !cv) return; HB.thumb(cv, HE.parse(J), HB.SC_ORDER[HB.palOfDaily(d, k)], { ink: r0[k] ? 1 : 0, num: false, pad: 6 });
    { const x = 'furkt'[Math.max(0, (J.k || 1) - 1)]; (rules[x] = rules[x] || []).push(t('d.' + k)); }
    if (J.vr) (vrs[J.vr] = vrs[J.vr] || []).push(t('d.' + k));
    // the day's rules: a variant rule first (tap: its card with the small board to try), then the techniques
    if (i === 2 || k === 'h') { const el = $('#dRules'); if (el) el.innerHTML = Object.keys(rules).length ? `<h4>${esc(t('d.rules'))}</h4>` + Object.keys(vrs).map(x => `<button type="button" class="drule dvar" data-vk="${x}" style="--v1:${VCOL[x][0]};--v2:${VCOL[x][1]}"><i class="ric rv">${VIC[x]}</i><div><b>${esc(t('v.title'))} · ${esc(t('v.' + x))}</b><span>${esc(t('v.' + x + '.d'))}</span></div><em>${vrs[x].map(esc).join(' · ')}</em></button>`).join('') + Object.keys(rules).map(x => `<div class="drule"><i class="ric r${x}">${RULE_IC[x]}</i><div><b>${esc(t('rule.' + x))}</b><span>${esc(t('rule.' + x + '.s'))}</span></div><em>${rules[x].map(esc).join(' · ')}</em></div>`).join('') : ''; if (el) el.querySelectorAll('[data-vk]').forEach(b => { b.onclick = () => vTutor(b.dataset.vk); }); } }, { timeout: 500 + i * 250 }));
}
async function miniRank(k) {
  const el = $('#dRk'); if (!el) return;
  if (!ON || !ON.available) { el.innerHTML = `<p class="rmsg sm">${esc(t('rk.prep'))}</p>`; return; }
  el.innerHTML = `<p class="rmsg sm">${esc(t('rk.loading'))}</p>`;
  try { const rows = await ON.top(`sumcross/d/${today()}/${k}`, 5, 't', true); if ($('#dRk') !== el) return;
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
// the hero's live board: the digits of the next stage go in one by one by themselves (silent), a run that adds up lights up;
// then the board is cleared and it starts again (it rests after a few rounds, and when home is left or hidden)
let demoB = null, demoRun = 0, demoLoops = 0, demoKey = '', keepDemo = false;
function startDemo(J, scene) {
  const cv = $('#heroDemo'); if (!cv) return;
  const dk = JSON.stringify(J) + '|' + (scene || 'mint'); if (keepDemo && demoB && dk === demoKey) return; demoKey = dk;
  if (!demoB) demoB = HB.create(cv, { mini: true, passive: true, topGap: () => { const g = $('#heroTag'); return g && g.textContent ? g.offsetTop + g.offsetHeight + 6 : 0; }, theme: scene, sound: null, haptics: () => false,
    onDone: () => { const id = demoRun; setTimeout(() => { if (id !== demoRun) return; demoB.reset(); setTimeout(() => { if (id === demoRun) demoLoop(id); }, 900); }, 1900); } });
  demoB.setTheme(scene || 'mint'); const hd = cv.closest('.hdemo'); if (hd) hd.style.setProperty('--hfb', HB.SCENES[scene || 'mint'].bg);
  const id = ++demoRun; demoLoops = 0;
  requestAnimationFrame(() => { const P = HE.parse(J); P.sol = HE.solve(P); demoB.load(P); setTimeout(() => { if (id === demoRun) demoLoop(id); }, 700); });
}
function demoLoop(id) {
  if (id !== demoRun || !demoB || !demoB.puzzle) return;
  const alive = () => id === demoRun && document.body.dataset.screen === 'home' && !document.hidden;
  // a phone that switches apps hides the page mid-demo: pick the demo up again when it comes back, instead of leaving it frozen half-filled
  const later = f => { if (id === demoRun && document.hidden) document.addEventListener('visibilitychange', function h() { if (document.hidden) return; document.removeEventListener('visibilitychange', h); f(); }); };
  if (!alive()) { later(() => demoLoop(id)); return; }
  if (demoLoops++ >= 3) return;
  const P = demoB.puzzle, sol = P.sol || (P.sol = HE.solve(P)); if (!sol) return;
  // the order a person might fill them: the solve's rounds (easy first), then whatever is left
  const L = HE.solveLogic(P), order = []; L.rounds.forEach(r => r.placed.forEach(i => { if (!order.includes(i)) order.push(i); }));
  for (let i = 0; i < P.N; i++) if (!order.includes(i)) order.push(i);
  const moves = order.map(i => [i, sol[i]]);
  const gap = Math.max(170, Math.min(420, 7000 / moves.length));
  let i = 0; const step = () => { if (!alive()) { later(step); return; } if (i >= moves.length) return; const [c, d] = moves[i++]; demoB.set(c, d); setTimeout(step, gap); };
  step();
}

// ---------------------------------------------------------------- level (a stage map: the tiles joined by one stroke, inked as far as cleared)
let curLevel = 0;
function openLevel(l) {
  curLevel = l; show('level');
  const L = STAGES.levels[l];
  $('#lvTitle').innerHTML = `<small>LEVEL ${l + 1} · ${clearedIn(l)}/${L.s.length} · ★ ${starsIn(l)}/${L.s.length * 3}</small><b>${esc(t('lv.' + (l + 1)))}</b>`;
  { const tk = TOP(L); $('#lvInfo').innerHTML = `<button type="button" class="rtag r${tk} vhelp" id="lvHelp">${RULE_IC[tk]}${esc(t('rule.' + tk))}</button>`; $('#lvHelp').onclick = () => openRules(RULE_PAGE[tk] || 0); }
  let nextS = L.s.findIndex((_, s) => !rec(l, s));
  const g = $('#stGrid'); g.innerHTML = L.s.map((J, s) => { const r = rec(l, s), open = stageOpen(l, s);
    return `<button class="stt${r ? ' done' : ''}${open ? '' : ' lock'}${s === nextS ? ' next' : ''}" data-s="${s}" style="--i:${s}"><canvas></canvas><span class="sno">${s + 1}</span><span class="sst">${r ? '★'.repeat(r.s) + '<em>' + '★'.repeat(3 - r.s) + '</em>' : ''}</span>${r && r.t ? `<span class="stm">${fmt(r.t)}</span>` : ''}</button>`; }).join('');
  $$('#stGrid .stt').forEach(b => { b.onclick = ev => { if (fromPlayJust(ev)) return; const s = +b.dataset.s; if (!stageOpen(l, s)) { toastHome(t('h.slock'), b); return; } play(l, s); }; });
  snake();
  requestAnimationFrame(() => { $$('#stGrid .stt').forEach(b => { const s = +b.dataset.s; HB.thumb(b.querySelector('canvas'), HE.parse(L.s[s]), HB.sceneOf(gIdx(l, s)), { ink: rec(l, s) ? 1 : 0, num: false, pad: 6 }); }); drawMap(l); toNext(); });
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
// variants.json (loaded when the stage tab first shows): 6 rules × 70 puzzles. A set opens after a number of stages are cleared;
// inside a set the stages open like a level's (the first not cleared and two more). Records DB.vst['<rule>-<n>'] = { s, t }.
// The first time a set is opened, a short tutorial with a small board of the rule (vTutor).
let VAR = null, varLoading = null;
const VKEYS = ['x', 'e', 'n', 'q', 'mix', 'time'];
const VOPEN = [0, 30, 60, 100, 150, 200];   // stages cleared to open each set (the first set is open from the start)
const VIC = { x: RULE_IC.x, e: RULE_IC.e, n: RULE_IC.n, q: RULE_IC.q, mix: RULE_IC.p,
  time: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4.5l3 2M9.5 2.5h5"/></svg>' };
// the colour of each set's card (a pair, light → deep)
const VCOL = { x: ['#ffd9a0', '#d98a3a'], e: ['#d5dde8', '#5b6f8c'], n: ['#bfe6d4', '#2f9a78'], q: ['#d7ccff', '#7b62d0'], mix: ['#bfe1f5', '#3a86c0'], time: ['#ffc8b4', '#e0643c'] };
function loadVar() {
  if (VAR || varLoading) return varLoading;
  varLoading = fetch('variants.json?v=' + (window.SUM_VAR_V || 1)).then(r => r.ok ? r.json() : null).catch(() => null).then(j => { VAR = j; return j; });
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
  requestAnimationFrame(() => $$('#varSec .vcard').forEach(b => { const S = vSet(b.dataset.k), vi = VKEYS.indexOf(S.k); const J = S.s[Math.min(S.s.length - 1, 9 + vi * 6)], cv = b.querySelector('canvas'), h = cv.getBoundingClientRect().height || 80; HB.thumb(cv, HE.parse(J), HB.sceneOf(1000 + VKEYS.indexOf(S.k) * 100), { ink: 1, num: false, pad: h * .1 }); }));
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
  $$('#stGrid .stt').forEach(b => { b.onclick = ev => { if (fromPlayJust(ev)) return; const s = +b.dataset.s; if (!vStageOpen(k, s)) { toastHome(t('h.slock'), b); return; } playVar(k, s); }; });
  snake();
  requestAnimationFrame(() => { $$('#stGrid .stt').forEach(b => { const s = +b.dataset.s; HB.thumb(b.querySelector('canvas'), HE.parse(S.s[s]), HB.sceneOf(1000 + VKEYS.indexOf(k) * 100 + s), { ink: vRec(k, s) ? 1 : 0, num: false, pad: 6 }); }); drawMap(null, S.s.map((_, s) => vRec(k, s))); toNext(); });
  if (!DB.vseen[k]) { DB.vseen[k] = 1; save(); setTimeout(() => vTutor(k), 380); }
}
// ---------------------------------------------------------------- PC play layout (2026-12-05 ユーザー「PCだとゲーム画面がスカスカなので
// ブラウザサイズを活かしたゲーム画面に」): the common header stays on top, the bar and an information panel stand in the left column,
// the board in the middle is cut to the grid's box (board.js frame mode: a margin round the grid) and as large as the
// window allows, the controls with their names in the right column. app.css "PC play".
// Three wide shapes (2026-12-05 ユーザー「タブレット横も PC と同じ考え方で」「縦長の PC 画面で盤の上下に大きな余白」), phones unchanged:
//  - PCW  (a wide window, tablets held sideways too): the left column | the board | the right column (slim under 1280 px);
//  - TALLW (a PC window about as tall as it is wide or taller): the bar and the information strip above the board, the controls
//    under it, all as wide as the board;
//  - TABP (a tablet held upright): the phone's bars, the board cut to the grid's box between them (the theme chip on top of it).
const PCW = matchMedia('(min-width:960px) and (min-height:560px) and (min-aspect-ratio:1201/1000)');
const TALLW = matchMedia('(min-width:1040px) and (min-height:560px) and (max-aspect-ratio:6/5)');
const TABP = matchMedia('(min-width:700px) and (max-width:1039px) and (min-height:560px) and (max-aspect-ratio:6/5)');
const framed = () => PCW.matches || TALLW.matches || TABP.matches;
function fitFrame(P) {
  const w = $('#pBoardWrap'), pl = $('#play'); P = P || (G && G.bp);
  w.style.width = w.style.height = w.style.flex = w.style.alignSelf = ''; pl.style.removeProperty('--fw');
  if (!framed() || !board || !P) { if (board) board.unframe(); return; }
  const cs = getComputedStyle(pl), top = $('#home .top');
  if (top && top.offsetHeight) document.body.style.setProperty('--topH', top.offsetHeight + 'px');
  const px = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), py = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
  let aw, ah, chip = 0;
  if (PCW.matches) { const gap = parseFloat(cs.columnGap) || 20; const own = getComputedStyle($('.pctl')).gridColumnStart === '3'; aw = pl.clientWidth - px - $('.pleft').offsetWidth - (own ? $('.pctl').offsetWidth + gap * 2 : gap); ah = pl.clientHeight - py; }
  else if (TALLW.matches) { const gap = parseFloat(cs.rowGap) || 16; aw = pl.clientWidth - px; ah = pl.clientHeight - py - $('.pleft').offsetHeight - $('.pctl').offsetHeight - gap * 2; }
  else { const r = w.getBoundingClientRect(); aw = r.width; ah = r.height; const pal = $('#pPal'); if (pal && pal.offsetHeight) chip = pal.offsetTop + pal.offsetHeight + 6; }
  // (2026-12-05 ユーザー「上や下のUI部が問題によって大きさが左右されすぎる。2枚目のサイズ感で統一」) the frame no longer follows
  // the figure: it is the free area of the window (the same for every puzzle), and the grid sits in its middle. Cells: the
  // shorter side over the grid's cells (at least seven), between 36 and 96 px, so a small grid does not grow clumsy.
  let fw = 0, fh = 0;
  const place = (fw, fh) => {
    const cap = Math.max(36, Math.min(96, Math.min(fw, fh - chip) / Math.max(7, P.W, P.H)));
    board.frameFor(P, Math.max(200, fw), Math.max(160, fh), cap, chip);
    if (!TABP.matches) { w.style.width = Math.round(fw) + 'px'; w.style.height = Math.round(fh) + 'px'; }
  };
  if (TALLW.matches) {
    // the strips above and under the board are as wide as the board: as wide as the window allows, but no wider than the board is tall
    const gap = parseFloat(cs.rowGap) || 16, free = () => pl.clientHeight - py - $('.pleft').offsetHeight - $('.pctl').offsetHeight - gap * 2;
    // (2026-12-05 ユーザー「2枚目のサイズ感」: at 1820×1870 the board is about 1271 px square)
    // the strips are a fixed share of the board's width, so the square board that fills the height has a closed form:
    // fw + fw·k = the free height (k measured at a trial width); never wider than the window allows
    fw = Math.floor(Math.min(aw, 1270)); pl.style.setProperty('--fw', fw + 'px');
    const k = ($('.pleft').offsetHeight + $('.pctl').offsetHeight) / fw, room = free() + $('.pleft').offsetHeight + $('.pctl').offsetHeight;
    fw = Math.floor(Math.max(320, Math.min(aw, room / (1 + k))));
    pl.style.setProperty('--fw', fw + 'px'); fh = Math.min(fw, Math.floor(free()));
  } else if (PCW.matches) { fw = Math.floor(Math.min(aw, ah * 1.4)); fh = Math.floor(ah); }
  else { fw = aw; fh = ah; }
  ah = fh; aw = fw;
  place(aw, ah);
  // the last word: nothing may hide under the header or below the window (the board gives way)
  for (let k = 0; k < 4; k++) {
    const hb = top ? top.getBoundingClientRect().bottom : 0, vh = window.innerHeight;
    // (the screen may still be sliding in — its entrance animation moves it; measure from where it will rest)
    const dy = pl.getBoundingClientRect().top - (pl.offsetTop - window.scrollY);
    const items = [$('.pleft'), $('.pctl'), w].map(e => { const r = e.getBoundingClientRect(); return { top: r.top - dy, bottom: r.bottom - dy, height: r.height }; }).filter(r => r.height > 0);
    const over = Math.max(0, Math.max(...items.map(r => r.bottom)) - (vh - 6), (hb + 6) - Math.min(...items.map(r => r.top)));
    if (over < 1) break; ah -= over * (TALLW.matches || TABP.matches ? 1 : 2) + 2; place(aw, ah);
  }
}
addEventListener('resize', () => { clearTimeout(fitFrame.t); fitFrame.t = setTimeout(() => { if (document.body.dataset.screen === 'play' && G) fitFrame(); }, 60); });
[PCW, TALLW, TABP].forEach(m => m.addEventListener && m.addEventListener('change', () => { if (G) { fitFrame(); if (board) board.resize(); } }));
// the left panel under the bar: the sea of this stage, the ★★★ target (a bar that empties as the clock runs), the level, its techniques
// (each opens its page of the rules tour) and how much of the level is cleared. Hidden on phones and tablets (app.css).
function sideInfo() {
  const el = $('#pSide'); if (!el || !G) return;
  const c = HB.stops(DB.theme, G.pal, true), sw = [0, 1, 2, 3].map(i => `rgb(${c[i].map(v => Math.round(v)).join(',')})`);
  let h = `<div class="psc"><i style="background:linear-gradient(90deg,${sw[0]} 0 25%,${sw[1]} 25% 50%,${sw[2]} 50% 75%,${sw[3]} 75%)"></i><span>${esc(t('pal.' + HB.PALETTES[G.pal].k))}</span></div>`;
  if (G.par) h += `<div class="psbox"><small>${esc(t('c.par'))}</small><b class="num" id="pPar2">${fmt(G.par)}</b><span class="psm" id="pParM"><i></i></span></div>`;
  if (G.mode === 'stage') {
    const L = STAGES.levels[G.l], n = L.s.length; let cl = 0; for (let i = 0; i < n; i++) if (rec(G.l, i)) cl++;
    h += `<div class="psbox"><small>LEVEL ${G.l + 1} · ${esc(grpName(grpOf(L)))}</small><b>${esc(t('lv.' + (G.l + 1)))}</b></div>`;
    // all five techniques in their fixed order, the ones this level does not use dimmed — the card is the same on every stage
    const rs = RULES_OF(G.l);
    h += `<div class="psbox"><small>${esc(t('p.tech'))}</small><div class="pstech">${['f', 'u', 'r', 'k', 't'].map(x => `<button type="button" class="rtag r${x}${rs.includes(x) ? '' : ' off'}" data-rp="${x}">${RULE_IC[x]}${esc(t('rule.' + x))}</button>`).join('')}</div></div>`;
    h += `<div class="psbox"><small>${esc(t('r.cleared'))}</small><b class="num">${cl}<small> / ${n}</small></b><span class="psm" style="--f:${(cl / n).toFixed(3)}"><i></i></span></div>`;
  } else if (G.mode === 'daily') h += `<div class="psbox"><small>${esc(t('d.short'))}</small><b>${esc(t('d.' + G.tier))}</b></div>` + (G.dv ? `<div class="psbox"><small>${esc(t('v.title'))}</small><button type="button" class="rtag rv" data-vk="${G.dv}">${VIC[G.dv]}${esc(t('v.' + G.dv))}</button></div>` : '');
  else if (G.mode === 'var') h += `<div class="psbox"><small>${esc(t('v.title'))}</small><b>${esc(t('v.' + G.vk + '.s'))}</b></div>`;
  el.innerHTML = h;
  el.querySelectorAll('[data-rp]').forEach(b => { b.onclick = () => openRules(RULE_PAGE[b.dataset.rp] || 0); });
  el.querySelectorAll('[data-vk]').forEach(b => { b.onclick = () => vTutor(b.dataset.vk); });
}
function playVar(k, s) {
  const S = vSet(k); if (!S) return; const J = S.s[s], P = HE.parse(J);
  const gi = 1000 + VKEYS.indexOf(k) * 100 + s;
  G = { mode: 'var', vk: k, s, snd: gi, pal: HB.palOfStage(gi), scene: HB.sceneOf(gi), par: parOf(J), tl: J.tl ? J.tl * 1000 : 0, P, acc: 0, running: false, hintUsed: 0, dead: 0, undos: 0, done: false };
  setupPlay(P, [t('v.' + k + '.s'), s + 1, t('v.title'), 'STAGE']);
}
function vChip() {}
// time attack: the countdown ran out — the figure is wiped and the clock starts again at the next touch
function timeUp() {
  if (!G || G.done) return; stopTimer(); G.acc = 0; G.wait = true; G.dead++; board.reset(); tip(t('v.timeup'), 2400); hapt([20, 60, 20]); if (SND.dead) SND.dead();
  // the clock starts again with the next touch of the board
  const go = () => { $('#board').removeEventListener('pointerdown', go); if (G && G.wait && !G.done) startTimer(); }; $('#board').addEventListener('pointerdown', go);
  const e = $('#pTime'); if (e) { e.textContent = fmt(G.tl).replace(/\.\d$/, ''); e.classList.remove('cd'); }
}
// the first look at a rule: what it is in one line, and a small board to try it on (the real board, checked by the engine)
const VTUT = {
  x: { w: 4, h: 4, a: '#####782#517#859', x: 1 },
  e: { w: 4, h: 4, a: '#####648#175#214', e: 1 },
  n: { w: 4, h: 4, a: '#####321#892#945', iq: [10, 26, 28] },
  q: { w: 4, h: 4, a: '#####631#812#946', qh: [5] },
  mix: { w: 4, h: 4, a: '#####479#567#958', p: [2, 4] },
  time: { w: 4, h: 4, a: '#####957#731#412', tl: 45 },
};
let vtB = null;
function vTutor(k) {
  openModal(`<div class="vtut" style="--v1:${VCOL[k][0]};--v2:${VCOL[k][1]}"><div class="vth"><span class="vic">${VIC[k]}</span><div><small>${esc(t('v.title'))}</small><b>${esc(t('v.' + k))}</b></div></div>
    <p class="vtl">${esc(t('v.' + k + '.l'))}</p><div class="vtb"><canvas></canvas></div>
    <div class="vtpad" role="group">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button type="button" class="vk num" data-d="${d}">${d}</button>`).join('')}<button type="button" class="vk vx" data-d="0" aria-label="${esc(t('g.erase'))}">${IC.erase}</button></div>
    <p class="vtm" id="vtMsg">${esc(t('v.try'))}</p>
    <div class="mact"><button class="btn go" id="vtOk" type="button">${esc(t('ok'))}</button></div></div>`, 'sm vtw');   // (2026-12-07 ユーザー「お試し盤面が小さいです」: vtw = the wide dialog, the board as big as the screen allows)
  $('#vtOk').onclick = closeModal;
  if (vtB) { vtB.destroy(); vtB = null; }
  const cv = $('.vtb canvas'), P = HE.parse(VTUT[k]);
  const say = (m, cls) => { const e = $('#vtMsg'); if (e) { e.textContent = m; e.className = 'vtm ' + (cls || ''); } };
  vtB = HB.create(cv, { mini: true, cellMax: 110, theme: 'mint', sound: SND, haptics: () => DB.vib, tidy: () => DB.tidy !== false,
    onDone: () => say(t('v.good'), 'ok') });
  $$('.vtpad .vk').forEach(b => { b.onclick = () => { if (!vtB || vtB.cleared) return; if (vtB.sel < 0) vtB.select(0, true); vtB.input(+b.dataset.d); }; });
  requestAnimationFrame(() => { if (vtB) { vtB.load(P); vtB.select(0, true); } });
}

// ---------------------------------------------------------------- play
let board = null, G = null;   // G: { mode: 'stage'|'daily', l, s, tier, P, t0, acc, running, hints, dead, undos }
let timerI = 0;
function ensureBoard() {
  if (board) return board;
  board = HB.create($('#board'), {
    theme: DB.theme, sound: SND, haptics: () => DB.vib, hq: hqOn,
    // the theme label over the board's top-left: its bottom edge + room for a node's glow (the figure stays below it)
    // (a phone on its side: the chip sits in the left column, off the sea — app.css)
    frame: () => framed(),
    topGap: () => { const e = $('#pPal'); return e && e.childElementCount && e.offsetHeight && !LAND_LOW.matches ? e.offsetTop + e.offsetHeight + 10 : 0; },
    topGapW: () => { const e = $('#pPal'); return e && e.offsetWidth && !LAND_LOW.matches ? e.offsetLeft + e.offsetWidth : 0; },
    tidy: () => DB.tidy !== false,
    onSelect: () => updPad(),
    onMove: (st, ev) => { if (!G) return; hideTip(); if (ev.type === 'back' || ev.type === 'reset') G.undos++;
      if (G.wait && ev.type !== 'reset') startTimer();
      if (ev.type === 'put' && G.mode === 'stage' && G.l === 0 && G.s === 0 && !G.taught) { G.taught = 1; setTimeout(() => { if (G && !G.done) tip(t('g.first2'), 3600); }, 900); }
      saveCur(); updCtl(); updPad();
      // a safety net for the clear card: the board reported done but no card came (1.6 s)
      if (ev.type === 'put' && board && board.puzzle === G.bp && HE.done(G.bp, board.state)) { const G1 = G; setTimeout(() => { if (G === G1 && !G.done && board && board.cleared && board.puzzle === G.bp) cleared(); }, 1600); } },
    onDone: () => { if (G && board && board.puzzle === G.bp) cleared(); },
  });
  return board;
}
// the clock runs from the moment the puzzle opens (2026-12-02 ユーザー「ライン、時間計測は問題を開いた時からにして良い」; before, from
// the first stroke): it stops while the page is hidden, on the pause button, and holds while a card (#mw, e.g. a new rule's) is
// over the board. After a time attack's time-up it waits for the next touch (G.wait).
function startTimer() { if (!G) return; G.running = true; G.held = false; G.wait = false; G.t0 = performance.now(); clearInterval(timerI); timerI = setInterval(tick, 100); tick(); }
function stopTimer() { if (G && G.running) { G.acc += performance.now() - G.t0; G.running = false; } if (G) G.held = false; clearInterval(timerI); timerI = 0; }
const elapsed = () => G ? G.acc + (G.running ? performance.now() - G.t0 : 0) + (G.pen || 0) : 0;
function tick() {
  if (G && !G.done && document.body.dataset.screen === 'play') { const card = !$('#mw').hidden || !$('#rulesWrap').hidden, now = performance.now();
    if (card && G.running) { G.acc += now - G.t0; G.running = false; G.held = true; } else if (!card && G.held) { G.held = false; G.running = true; G.t0 = now; } }
  const e = $('#pTime'), ms = elapsed(); if (G && G.tl && !G.done) { const left = G.tl - ms; if (e) { e.textContent = fmt(Math.max(0, left) + 999).replace(/\.\d$/, ''); e.classList.toggle('cd', left < 5000); } if (left <= 0 && G.running) timeUp(); } else if (e) { e.textContent = fmt(ms).replace(/\.\d$/, ''); e.classList.remove('cd'); } const p = $('#pPar'); if (p && G) p.classList.toggle('over', G.par > 0 && ms > G.par);
  const p2 = $('#pPar2'); if (p2 && G) { p2.classList.toggle('over', G.par > 0 && ms > G.par); const m = $('#pParM'); if (m) m.style.setProperty('--f', G.par > 0 ? Math.max(0, 1 - ms / G.par).toFixed(3) : 0); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAuto(); if (!G || G.done) return; if (document.hidden) { if (G.running || G.held) { stopTimer(); G.autoPaused = true; } } else if (G.autoPaused && document.body.dataset.screen === 'play' && !G.paused) { G.autoPaused = false; startTimer(); } });
function updCtl() {
  const st = board && board.state;
  $('#cUndo').disabled = !st || !st.hist.length;
  $('#cReset').disabled = !st || (!st.v.some(v => v > 0) && !st.m.some(v => v > 0));
  $('#cErase').disabled = !st || !board || board.sel < 0 || (!st.v[board.sel] && !st.m[board.sel]);
  $('#hintN').textContent = G && G.mode === 'daily' ? '+15s' : DB.hints;
  vChip();
  $('#cHint').classList.toggle('empty', !(G && G.mode === 'daily') && DB.hints <= 0);
}
// the number pad: the digits already in the chosen cell's runs are dimmed (they would repeat; still allowed, the board marks the
// clash), the chosen cell's own digit is lit; in memo mode the keys show small digits and the cell's pencil marks are lit
let memoOn = false;
function updPad() {
  const st = board && board.state, P = board && board.puzzle, i = board ? board.sel : -1, used = new Set();
  if (st && P && i >= 0 && DB.dim !== false) for (const r of P.cr[i]) if (r >= 0) for (const j of P.runs[r].cells) if (j !== i && st.v[j]) used.add(st.v[j]);
  $$('#pNum .nk').forEach(b => { const d = +b.dataset.d; b.classList.toggle('used', used.has(d)); b.classList.toggle('cur', !!(st && i >= 0 && (memoOn ? !st.v[i] && (st.m[i] & (1 << d)) : st.v[i] === d))); });
  $('#pNum').classList.toggle('memo', memoOn); $('#cMemo').classList.toggle('on', memoOn); $('#cMemo').setAttribute('aria-pressed', memoOn); $('#memoS').textContent = memoOn ? 'ON' : 'OFF';
  const e = $('#cErase'); if (e) e.disabled = !st || i < 0 || (!st.v[i] && !st.m[i]);
}
function padInput(d) {
  if (!board || !G || G.done) return;
  if (board.sel < 0) { tip(t('g.pick'), 1800); return; }
  if (G.wait) startTimer();
  board.input(d, memoOn); updPad(); updCtl();
}
function memoKey(d) { if (board && board.sel >= 0 && G && !G.done) { board.input(d, true); updPad(); hapt(10); } }
function setMemo(on) { memoOn = on == null ? !memoOn : !!on; updPad(); }
let tipT = 0;
function tip(s, ms = 2600) { const e = $('#pToast'); e.textContent = s; placeTip(e); e.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => e.classList.remove('on'), ms); }
// (2026-12-05 iPhone with Safari's bars: the first tip lay over a cell of stage 1-1) the tip sits at the bottom of the sea, or at
// the top (under the theme chip) when that hides fewer cells
function placeTip(e) {
  e.style.top = ''; e.style.bottom = '';
  const B = board, P = B && B.puzzle; if (!P || !B.metrics) return;
  const r = B.metrics.cell * .45, hid = () => { const t = e.getBoundingClientRect(); let n = 0; for (let k = 0; k < P.N; k++) { const [x, y] = B.nodeXY(k); if (x + r > t.left && x - r < t.right && y + r > t.top && y - r < t.bottom) n++; } return n; };
  const low = hid(); if (!low) return;
  // a free band of the sea, from the bottom up (the tip's own height, between the theme chip and the bottom)
  const wrap = e.offsetParent || e.parentNode, H0 = wrap.clientHeight, th = e.offsetHeight, pal = $('#pPal'), top0 = pal && pal.offsetHeight ? pal.offsetTop + pal.offsetHeight + 6 : 8;
  e.style.bottom = 'auto';
  for (let y = H0 - th - 8; y >= top0; y -= 6) { e.style.top = y + 'px'; if (!hid()) return; }
  e.style.top = ''; e.style.bottom = '';
}
function hideTip() { $('#pToast').classList.remove('on'); }
// the stage's colour theme: a small chip under the bar (a swatch of its four colours and its name); it slides in anew with each
// stage, so a new theme is noticed (2026-12-02 ユーザー「ステージによってテーマが変わる感じ」)
const LAND_LOW = matchMedia('(max-height:500px) and (orientation:landscape)');
function showPal(k) {
  const el = $('#pPal'); if (!el) return;
  const c = HB.stops(DB.theme, k, true), sw = [0, 1, 2, 3].map(i => `rgb(${c[i].map(v => Math.round(v)).join(',')})`);
  el.innerHTML = `<i style="background:linear-gradient(90deg,${sw[0]} 0 25%,${sw[1]} 25% 50%,${sw[2]} 50% 75%,${sw[3]} 75%)"></i><span>${esc(t('pal.' + HB.PALETTES[k].k))}</span>${G && (G.mode === 'stage' || G.mode === 'var') && G.par ? `<b class="ppar" id="pPar" title="${esc(t('c.par'))}">★★★ ${fmt(G.par)}</b>` : ''}`;
  el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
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
  if (need() <= room() + .5) return;
  if (sm.some(e => e.scrollWidth > (e.nextElementSibling ? e.nextElementSibling.scrollWidth : 0))) sm.forEach(e => { e.style.letterSpacing = '.04em'; });
  if (need() > room() + .5 && (parseFloat(getComputedStyle(pi).columnGap) || 0) > 10) pi.style.gap = '10px';
  const f0 = bs.map(e => parseFloat(getComputedStyle(e).fontSize)), top = Math.max(0, ...f0);
  for (let k = 1; need() > room() + .5 && top * k > 14; ) { k -= .04; bs.forEach((e, i) => { e.style.fontSize = Math.max(12, f0[i] * k).toFixed(1) + 'px'; }); }
}
{ let fbR = 0; const fbQ = () => { if (!fbR) fbR = requestAnimationFrame(() => { fbR = 0; fitBar(); }); };
  const pi = document.querySelector('#play .pinfo'); if (pi) new MutationObserver(fbQ).observe(pi, { childList: true, subtree: true, characterData: true });
  addEventListener('resize', fbQ); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fbQ);
  const pl = document.getElementById('play'); if (pl) new MutationObserver(fbQ).observe(pl, { attributes: true, attributeFilter: ['hidden'] }); }
function setupPlay(P, head) {
  show('play'); ensureBoard(); $('#pauseOv').hidden = true;
  $('#pLv').textContent = head[0]; $('#pSt').textContent = head[1];
  $('#pLvL').textContent = head[2] || 'LEVEL'; $('#pStL').textContent = head[3] || 'STAGE';
  // the rule line under the bar
  // the rule line under the bar: only the variants have rules of their own
  const r = [];
  // (a rule day of 今日の問題 shows its rule the same way, and its card the first time)
  const vk = G.mode === 'var' ? G.vk : G.dv;
  $('#pRule').innerHTML = vk ? `<span class="rtag rv">${VIC[vk]}${esc(t('v.' + vk + '.s'))}</span>` : '';
  $('#pRule').hidden = !vk;
  if (G.mode === 'daily' && vk && !DB.vseen[vk]) { DB.vseen[vk] = 1; save(); setTimeout(() => vTutor(vk), 380); }
  const sc = HB.SCENES[G.scene] ? G.scene : 'mint'; P.sol = P.sol || HE.solve(P); board.setTheme(sc); $('#play').style.setProperty('--hfb', HB.SCENES[sc].bg); document.body.style.setProperty('--hfb', HB.SCENES[sc].bg);
  G.bp = P; board.setPalette(G.pal); if (SND.setTheme) SND.setTheme(G.pal, G.snd); showPal(G.pal); requestAnimationFrame(() => { if (G && G.bp === P) { const st = restoreCur(P); fitFrame(P); board.load(P, st || undefined); const bs = board.state; let f0 = 0; while (f0 < P.N - 1 && bs.v[f0]) f0++; board.select(f0); startTimer(); } updCtl(); updPad(); tick(); });
  $('#pTime').textContent = G.tl ? fmt(G.tl).replace(/\.\d$/, '') : '0:00'; requestAnimationFrame(vChip);
  $('#cUndo').classList.remove('pulse'); memoOn = false;
  // a rule seen for the first time: a card that explains it
  // a technique met for the first time (the first stage of the level that brings it): a card that explains it
  sideInfo();
  const fresh = G.mode === 'stage' ? (G.s === 0 ? unknownRulesTo(G.l) : []) : [];
  if (fresh.length) { fresh.forEach(x => { DB.seenRule[x] = 1; }); save(); setTimeout(() => ruleCard(fresh), 350); }
  else if (G.mode === 'stage' && G.l === 0 && G.s === 0) setTimeout(() => tip(t(isPhone() ? 'g.first' : 'g.firstPc'), 4600), 500);
}
function play(l, s) {
  const J = STAGES.levels[l].s[s], P = HE.parse(J);
  G = { mode: 'stage', l, s, snd: gIdx(l, s), pal: HB.palOfStage(gIdx(l, s)), scene: HB.sceneOf(gIdx(l, s)), par: parOf(J), P, acc: 0, running: false, hintUsed: 0, dead: 0, undos: 0, done: false };
  DB.last = [l, s]; save();
  setupPlay(P, [l + 1, s + 1]);
}
function playDaily(k) {
  const d = today(), key = d + ':' + k;
  const J = dailyJ(d, k);
  if (!J) { toastHome('…'); dvLoad().then(() => { if (document.body.dataset.screen === 'home') playDaily(k); }); return; }
  const P = HE.parse(J);
  G = { mode: 'daily', dv: J.vr || '', tier: k, date: d, snd: [...(d + k)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 100003, 7), pal: HB.palOfDaily(d, k), scene: HB.sceneOf((HB.palOfDaily(d, k) + 'emh'.indexOf(k) * 2) * 10), P, acc: 0, running: false, hintUsed: 0, dead: 0, undos: 0, done: false, pen: 0 };
  setupPlay(P, [d.slice(5).replace('-', '/'), t('d.' + k), t('d.short'), t('d.tier')]);
}
// a stroke left half-way (back to the list or home, a swipe, the browser's back) is kept: coming back to the same puzzle puts the
// lines and the time back (one at a time; cleared when the puzzle is solved)
const curKey = () => G ? (G.mode === 'daily' ? 'd:' + G.date + ':' + G.tier + (G.dv ? ':' + G.dv : '') : G.mode === 'var' ? 'v:' + G.vk + '-' + G.s : 's:' + G.l + '-' + G.s) : '';
function saveCur() {
  if (!G || G.done || !board || board.puzzle !== G.bp) return;
  const st = board.state; if (!st || (!st.v.some(v => v > 0) && !st.m.some(v => v > 0))) { if (DB.cur && DB.cur.k === curKey()) { DB.cur = null; save(); } return; }
  DB.cur = { k: curKey(), v: Array.from(st.v).join(''), m: Array.from(st.m), ms: Math.round(elapsed()) }; save();
}
function restoreCur(P) {
  const c = DB.cur; if (!c || c.k !== curKey()) return null;
  try { if (typeof c.v !== 'string' || c.v.length !== P.N || !Array.isArray(c.m) || c.m.length !== P.N) return null; const st = HE.newState(P);
    for (let i = 0; i < P.N; i++) { st.v[i] = +c.v[i] || 0; st.m[i] = (c.m[i] | 0) & 0x3fe; } G.acc = c.ms || 0; return st; } catch (e) { return null; }
}
function ruleCard(rs) {
  openModal(`<div class="rcard">${rs.map(x => `<div class="rc1"><div class="rcic r${x}">${RULE_IC[x]}</div><div><b>${esc(t('rule.' + x))}</b><p>${esc(t('rule.' + x + '.l'))}</p></div></div>`).join('')}
    <div class="mact"><button class="btn ghost" id="rcRules">${esc(t('h.rules'))}</button><button class="btn go" id="rcOk">${esc(t('ok'))}</button></div></div>`, 'sm');
  $('#rcOk').onclick = closeModal; $('#rcRules').onclick = () => { closeModal(); openRules(RULE_PAGE[rs[0]] || 0); };
}

// ---------------------------------------------------------------- clear
let autoT = 0;
// the automatic "next" of the clear card (2026-12-03 ユーザー「直して」: waiting for it and going home, to the list, back or to a
// dialog started the next stage later on its own): any change of screen, the back button, a dialog or the page hidden cancels it,
// and when it fires it checks that the clear card of the same game is still what is on screen
// ---------------------------------------------------------------- share (2026-12-07 ユーザー「共有ボタンが欲しい」、すうじループと同じ形)
// shared/sharecard.js: the 1200×630 card (the game's picture, the result, the player) and the sheet; the card goes to the share Worker
// so the link's preview is this card (…/g/sumcross/<id>, opening the game's page). Today's puzzle shares a line that gives nothing of the
// answer away: 「<title> 12/8 ふつう ⏱1:23.4 ★★★」 and the link.
let lastClear = null;
function shareResult(R0) {
  if (!window.ShareCard || !R0) return;
  cancelAuto();
  const has = k => t(k) !== k, T = t('title'), S = '★'.repeat(R0.stars) + '☆'.repeat(3 - R0.stars), time = fmt(R0.ms), st = '★'.repeat(R0.stars), md = d => { const [, m, dd] = String(d).split('-'); return (+m) + '/' + (+dd); };
  let tag, sub, line;
  if (R0.mode === 'daily') { tag = `${t('d.title')} · ${md(R0.date)}`; sub = `${t('d.' + R0.tier)} · ${S}`; line = `${T} ${md(R0.date)} ${t('d.' + R0.tier)} ⏱${time} ${st}`; }
  else if (R0.mode === 'var') { const nm = has('v.' + R0.vk) ? t('v.' + R0.vk) : R0.vk; tag = has('v.title') ? `${t('v.title')} · ${nm}` : nm; sub = `${nm} ${R0.s + 1} · ${S}`; line = `${T} ${nm} ${R0.s + 1} ⏱${time} ${st}`; }
  else if (R0.mode === 'ta') { const nm = has('ta.' + R0.tier) ? t('ta.' + R0.tier) : ''; tag = `${t('ta.title')}${nm ? ' · ' + nm : ''}`; sub = `${nm ? nm + ' · ' : ''}${S}`; line = `${T} ${t('ta.title')} ${nm} ⏱${time} ${st}`.replace(/  +/g, ' '); }
  else { tag = `LEVEL ${R0.l + 1}${has('lv.' + (R0.l + 1)) ? ' · ' + t('lv.' + (R0.l + 1)) : ''}`; sub = `STAGE ${R0.l + 1}-${R0.s + 1} · ${S}`; line = `${T} LEVEL ${R0.l + 1}-${R0.s + 1} ⏱${time} ${st}`; }
  let av = ''; try { const h = M && M.avatarHtml ? M.avatarHtml() : ''; av = h || ''; /* (an <svg>, or a character bust's <img>: ShareCard draws either) */ } catch (e) {}
  ShareCard.open({ id: 'sumcross', lang: LANG, color: '#2b97a0', color2: '#e8f5f6', brandColor: '#1f7a82', pic: '../../images/atlas/sumcross.webp', game: T, tag, head: time, sub, name: DB.name || '', avatar: av,
    text: line, url: location.origin + location.pathname.replace(/index\.html$/, ''), file: 'sum-cross.png', brand: 'CALMDUST COLLECTION', toast: s => (document.body.dataset.screen === 'play' ? tip(s, 2000) : toastHome(s)) });
}
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('#clearOv .cshr .scbtn'); if (c) { shareResult(lastClear); return; }
  const d = e.target.closest && e.target.closest('#dailyP .dshr'); if (d) { e.stopPropagation(); const r = (DD.days[today()] || {})[d.dataset.k]; if (r) shareResult({ mode: 'daily', date: today(), tier: d.dataset.k, ms: r.t, stars: r.h ? 1 : 3 }); }
});
function cancelAuto() { if (autoT) { clearTimeout(autoT); autoT = 0; } const b = document.getElementById('cNext'); if (b) b.classList.remove('run'); }
// (2026-12-05 ユーザー「クリア後のポップアップが出なくなっている」) the card always comes: if anything on the way to it fails (a save, a
// reward, the rankings), a plain card with the same buttons is shown instead of nothing
function cleared() {
  if (!G || G.done) return;
  try { clearedCard(); } catch (e) { try { console.error(e); } catch (er) {} clearFallback(); }
  try { sideInfo(); } catch (e) {}
}
function clearFallback() {
  const ov = $('#clearOv'); if (!G) return; G.done = true;
  ov.innerHTML = `<div class="cbox"><div class="ctitle">CLEAR!</div><div class="cact"><button class="btn ghost" id="cAgain">${esc(t('c.again'))}</button><button class="btn go" id="cHome">${esc(t('home'))}</button></div></div>`;
  ov.hidden = false; document.body.classList.add('clr'); requestAnimationFrame(() => ov.classList.add('on')); if (window.ClearCenter) ClearCenter(ov, { card: '.cbox', top: 'header.top, #play .pbar', band: '#play .pctl' });   // (2026-12-07 ユーザー「CLEARのボックスを中央に」: the middle of the free area)
  fitClear(ov);
  $('#cHome').onclick = () => { closeClear(); goHome(); };
  $('#cAgain').onclick = () => { closeClear(); if (G.mode === 'var') playVar(G.vk, G.s); else if (G.mode === 'stage') play(G.l, G.s); else playDaily(G.tier); };
}
function clearedCard() {
  stopTimer(); G.done = true; if (DB.cur && DB.cur.k === curKey()) { DB.cur = null; save(); }
  const ms = Math.round(elapsed());
  // ★1 clear · ★2 no hint · ★3 no hint, no dead end and within the stage's target time (2026-12-02 ユーザー「序盤の問題が☆を取り
  // やすすぎる」: the target comes from a model of each stage's real work, tools/quality.js). Stars already won stay (best kept).
  const late = (G.mode === 'stage' || G.mode === 'var') && G.par > 0 && ms > G.par;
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
    if (first && clearedIn(G.l) === STAGES.levels[G.l].s.length) { title = 'LEVEL ' + (G.l + 1) + ' COMPLETE'; G.lvDone = true; if (M) { cLv = M.LEVEL_DONE; coins += cLv; } }
    save(); pushStars();
  } else if (G.mode === 'var') {
    const k = G.vk + '-' + (G.s + 1), r = DB.vst[k];
    first = !r;
    if (M) coins = M.stageCoins(r ? r.s : 0, stars, first);
    if (!r || stars > r.s) DB.vst[k] = Object.assign(r || {}, { s: stars });
    if (!r || !r.t || ms < r.t) { DB.vst[k].t = ms; best = !!r; }
    if (first && vCleared(G.vk) === vSet(G.vk).s.length) title = 'COMPLETE';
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
  const ov = $('#clearOv'), nxt = G.mode === 'stage' ? nextStage(G.l, G.s) : G.mode === 'var' ? (G.s + 1 < vSet(G.vk).s.length ? [G.vk, G.s + 1] : null) : (['e', 'm', 'h'][['e', 'm', 'h'].indexOf(G.tier) + 1] || null);
  const bestMs = G.mode === 'stage' ? DB.st[stKey(G.l, G.s)].t : G.mode === 'var' ? DB.vst[G.vk + '-' + (G.s + 1)].t : DD.days[G.date][G.tier].t;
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
    ${(G.mode === 'stage' || G.mode === 'var') && stars < 3 ? `<div class="cnote">${esc(t(stars === 1 ? 'c.n1' : G.dead ? 'c.n2' : 'c.n3', { t: fmt(G.par) }))}</div>` : ''}
    ${window.ShareCard ? `<div class="cshr">${ShareCard.btn(null, 'btn ghost scbtn', LANG)}</div>` : ''}
    <div class="cact">${nxt ? `<button class="btn ghost" id="cHomeL">${esc(t('home'))}</button>` : `<button class="btn ghost" id="cAgain">${esc(t('c.again'))}</button>`}${G.mode === 'daily' ? `<button class="btn ghost" id="cRank">${esc(t('rk.title'))}</button>` : `<button class="btn ghost" id="cList">${esc(t('c.list'))}</button>`}
    ${nxt ? `<button class="btn go" id="cNext"><i class="meter"></i><span>${esc(G.mode === 'daily' ? t('d.' + nxt) : t('c.next'))} ▶</span></button>` : `<button class="btn go" id="cHome">${esc(t('home'))}</button>`}</div></div>`;
  ov.hidden = false; document.body.classList.add('clr'); requestAnimationFrame(() => ov.classList.add('on')); if (window.ClearCenter) ClearCenter(ov, { card: '.cbox', top: 'header.top, #play .pbar', band: '#play .pctl' });   // (2026-12-07 ユーザー「CLEARのボックスを中央に」: the middle of the free area)
  fitClear(ov);
  if (coins) { earn(coins); setTimeout(() => { const c = $('#cCoin'); if (c && !ov.hidden) coinFly(c.querySelector('b'), coins); }, 900); }
  if (G.lvDone) lvDoneRun(ov, G.l);
  // the time counts up to the result
  { const el = ov.querySelector('.cnt'), t0 = performance.now() + 250, dur = 650; const up = now => { const f = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - f, 3); el.textContent = fmt(Math.round(ms * e)); if (f < 1 && !ov.hidden) requestAnimationFrame(up); }; requestAnimationFrame(up); }
  // into a new LEVEL: the intermission first (levelIntro), then the stage
  const G0 = G, P0 = G && G.bp;
  const go = () => { autoT = 0; const mw = document.getElementById('mw'); if (ov.hidden || !G || G !== G0 || G.bp !== P0 || document.body.dataset.screen !== 'play' || document.hidden || (mw && !mw.hidden)) return; closeClear(); if (G.mode === 'var') { if (nxt) playVar(nxt[0], nxt[1]); return; } if (G.mode === 'stage') { if (nxt) { if (nxt[0] !== G.l) levelIntro(nxt[0], () => { if (document.body.dataset.screen === 'play' && G === G0) play(nxt[0], nxt[1]); }); else play(nxt[0], nxt[1]); } } else playDaily(nxt); };
  if ($('#cNext')) $('#cNext').onclick = go;
  if ($('#cHome')) $('#cHome').onclick = () => { closeClear(); goHome(); };
  if ($('#cHomeL')) $('#cHomeL').onclick = () => { closeClear(); goHome(); };   // (2026-12-09 ユーザー「CLEARボックスの「もう一度」を「ホームへ」に」: 次へがあるときは左にホーム、最後の面だけもう一度)
  if ($('#cAgain')) $('#cAgain').onclick = () => { closeClear(); if (G.mode === 'var') playVar(G.vk, G.s); else if (G.mode === 'stage') play(G.l, G.s); else playDaily(G.tier); };
  if ($('#cList')) $('#cList').onclick = () => { closeClear(); if (G.mode === 'var') openVSet(G.vk); else openLevel(G.l); };
  if ($('#cRank')) $('#cRank').onclick = () => { closeClear(); openRank(G.tier); };
  // (2026-12-05 ユーザー「クリア後に上の戻るボタンでホームへ戻れない」) the card's backdrop lets taps through to the header (‹, the
  // pause is off): a tap anywhere but the card's own 「次へ」 stops the automatic next (app.css body.clr keeps the board and its buttons still)
  ov.onclick = null;
  clearTimeout(autoT);
  if (DB.auto && nxt && (G.mode === 'stage' || G.mode === 'var') && stars === 3 && !G.lvDone) { const b = $('#cNext'); requestAnimationFrame(() => b.classList.add('run')); autoT = setTimeout(go, 3000); }
}
// ---------------------------------------------------------------- LEVEL complete / the way into a new LEVEL
// (2026-12-01 ユーザー「レベルが変わったら、次のステージに移ったとわかるような演出」)
// LEVEL complete (the clear card of the stage that finishes a level): the level's twenty figures light up one by one in the level's
// colours, the ★ total counts up, a rising chord. Then, on the way into the next level, an intermission in the new level's
// colours: LEVEL n in large letters, its name, the colour journey of the level drawn as a ribbon, and the new rule if the level
// brings one. A tap anywhere fast-forwards; the whole stays within ~2.5 s (3.3 s with a new rule).
const RULES_OF = l => (STAGES.levels[l].r || 'f').split('').filter(Boolean);
// the rules tour's page of each technique
const RULE_PAGE = { f: 3, u: 4, r: 5, k: 6, t: 7 };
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
  const cv = ov.querySelector('.clvc'), gr = cv.parentNode.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 3);
  cv.width = Math.round(gr.width * dpr); cv.height = Math.round(gr.height * dpr);
  const boxes = cells.map(c => { const b = c.getBoundingClientRect(); return { x: b.left - gr.left + 2, y: b.top - gr.top + 2, w: b.width - 4, h: b.height - 4, d: dpr }; });
  const light = i => { const c = cells[i]; if (!c || c.classList.contains('on')) return; c.classList.add('on'); HB.thumb(cv, HE.parse(L.s[i]), HB.sceneOf(gIdx(l, i)), { ink: 1, num: false, pad: 3, at: boxes[i] }); if (!ff && i % 2 === 0) SND.tap && SND.tap(); };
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
window.__sumLevelIntro = levelIntro;
// the clear card never scrolls (2026-12-10 ユーザー「スクロールが必要になることがあるのでスクロールしないでいいように」): measured in the
// height ClearCenter gives it, the card is made more compact step by step (fit1 → fit3) until it fits; again on resize / rotation.
const FIT_STEPS = ['fit1', 'fit2', 'fit3'];
function fitClear(ov) {
  const run = () => { const c = ov.querySelector('.cbox'); if (!c || ov.hidden) return; c.classList.remove(...FIT_STEPS); c.scrollTop = 0;
    for (const k of FIT_STEPS) { if (c.scrollHeight <= c.clientHeight + 1) break; c.classList.add(k); } };
  run(); requestAnimationFrame(() => requestAnimationFrame(run)); setTimeout(run, 340); if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
  if (!ov.__fit) { ov.__fit = 1; const again = () => setTimeout(() => { if (!ov.hidden) run(); }, 60); addEventListener('resize', again); addEventListener('orientationchange', () => setTimeout(again, 250)); if (window.visualViewport) visualViewport.addEventListener('resize', again); }
}
function closeClear() { cancelAuto(); const ov = $('#clearOv'); ov.classList.remove('on'); ov.hidden = true; document.body.classList.remove('clr'); }

// ---------------------------------------------------------------- controls
function doHint() {
  if (!G || G.done || !board) return;
  if (G.mode !== 'daily' && DB.hints <= 0) { tip(t('g.noHint')); return; }
  $('#cHint').classList.add('busy');
  setTimeout(() => {
    const h = HE.hint(G.P, board.state, G.P.sol);
    $('#cHint').classList.remove('busy');
    if (!h || h.kind === 'done') { tip(t('g.noHint')); return; }
    if (G.mode === 'daily') G.pen = (G.pen || 0) + 15000; else { DB.hints--; save(); }
    G.hintUsed++;
    // what the hint says: a digit that is wrong, or the cell to read and why (its technique, in words)
    if (h.kind === 'wrong') tip(t('g.hintWrong'), 3600);
    else { const P = G.P, R = h.r >= 0 ? P.runs[h.r] : null, c = R ? (R.op === 'h' ? '?' : (R.op === 'p' ? '×' : '') + R.c) : '';
      const set = h.sets && h.sets.length === 1 ? h.sets[0].join(R && R.op === 'p' ? '×' : '+') : '', lo = h.sets && h.sets.length ? Math.min(...h.sets.flat()) : 1, hi = h.sets && h.sets.length ? Math.max(...h.sets.flat()) : 9;
      const key = h.r <= -2 ? 'n' : !R ? 'x' : ('xfurkt'[h.t] || 'x');
      tip(t('g.hint.' + key, { c, n: R ? R.n : '', set, lo, hi, d: h.d }), 4600); }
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
  clearTimeout(mBackT);
  if (!mHist) { try { mId = 'hf' + Date.now(); history.pushState(Object.assign({}, history.state, { hfModal: mId, mTop: mId }), ''); mHist = true; } catch (e) {} }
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
  const sw = (k, on) => `<button type="button" class="sxsw${on ? ' on' : ''}" data-k="${k}" role="switch" aria-checked="${on}"><i></i></button>`;
  // (2026-12-11 ユーザー「設定パネルのデザイン性が貧弱（他のパズルゲームも）」) the puzzles' shared two-pane settings (AxBook.settings):
  // 見た目・あそび・音と振動・全般 の箱、色タイルのアイコン。部品の id / data-k はそのまま
  const r = (ic, k, c) => ({ ic, l: t(k), c });
  AxBook.settings({ open: openModal, $, $$, esc, lang: () => LANG, game: t('title'), title: t('s.title'), av: () => M ? M.avatarHtml() : LINE_AV, motif: 'sumcross', groups: [
      { k: 'look', rows: [M && M.hasSkins ? { ic: 'skin', l: M.hsT('title'), id: 'sSkin', btn: true, skin: true } : null, r('dim', 's.dim', sw('dim', DB.dim !== false))] },
      { k: 'play', rows: [r('auto', 's.auto', sw('auto', DB.auto)), r('clean', 's.tidy', sw('tidy', DB.tidy !== false))] },
      { k: 'sound', rows: [isPhone() ? null : r('snd', 's.sound', sw('snd', DB.snd)), r('vib', 's.vib', sw('vib', DB.vib))] },
      { k: 'gen', rows: [{ ic: 'lang', l: t('s.lang'), id: 'sLang', btn: true, attrs: ' aria-haspopup="dialog"', val: `<b lang="${LANG}">${LNAME[LANG]}</b>` }, r('name', 's.name', `<input class="sxin" id="sName" maxlength="12" value="${esc(DB.name)}" placeholder="${esc(t('s.nameph'))}" enterkeyhint="done">`), { sync: syncBox() }] }] });
  wireSync();
  if ($('#sSkin')) $('#sSkin').onclick = () => M.openSkinPicker();
  $$('#mBody .sxsw').forEach(b => { b.onclick = () => { const k = b.dataset.k; DB[k] = k === 'hq' ? !hqOn() : !DB[k]; save(); if (k === 'hq' && board) board.resize(); b.classList.toggle('on', DB[k]); b.setAttribute('aria-checked', DB[k]); if (k === 'snd') { SND.on = DB.snd; try { localStorage.setItem('atlas-sfx', DB.snd ? '1' : '0'); } catch (e) {} } if (k === 'vib' && DB.vib && navigator.vibrate) navigator.vibrate(12); }; });
  $('#sLang').onclick = () => langPick(l => { LANG = l; try { localStorage.setItem('aicoding-lang', LANG); } catch (e) {} applyLang(); openSettings(); if (document.body.dataset.screen === 'home') renderHome(); else if (document.body.dataset.screen === 'level') { if (typeof curLevel === 'string') openVSet(curLevel.slice(2)); else openLevel(curLevel); } });
  const nm = $('#sName'); nm.onchange = () => { DB.name = nm.value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); save(); pushStars(); };
  let nmT = 0; nm.oninput = () => { clearTimeout(nmT); nmT = setTimeout(() => nm.onchange(), 700); };   // (no 閉じる button now: the × may close it first)
  nm.onkeydown = e => { if (e.key === 'Enter') nm.blur(); };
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
// (2026-12-11 ユーザー「書き直しが起こらないよう今回作ってるものは全部チェックして対応してください」, as ほしぞら #5815) the account's merge can
// write the same save back with its keys in another order: nothing really changed, so the page is left as it is. A real change draws home
// again, but the hero's board keeps running when its puzzle is the same (it used to start over, a visible redraw a moment after opening).
const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, q) => (o[q] = x[q], o), {}) : x);
function syncedReload() {
  if (document.body.dataset.screen === 'play') return;
  let nDB, nDD; try { nDB = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); nDD = JSON.parse(localStorage.getItem(DKEY) || '{}') || {}; } catch (e) { return; }
  if (canon(nDB) === canon(DB) && canon(nDD) === canon(DD)) return;
  DB = nDB; DD = nDD;
  if (STAGES && document.body.dataset.screen === 'home') { keepDemo = true; try { renderHome(); } finally { keepDemo = false; } }
}
addEventListener('atlas-synced', syncedReload);
(function hookAcc(n) { if (window.AtlasAccount && AtlasAccount.on) { AtlasAccount.on(() => redrawSync()); return; } if (n < 40) setTimeout(() => hookAcc(n + 1), 250); })(0);

// ---------------------------------------------------------------- rankings (shared まいにち数独 Firebase, hito/)
const ON = window.SumOnline;
function pushDaily(k, ms) { if (!ON || !ON.available || !DB.name) return; ON.putDaily(today(), k, { n: DB.name, i: M ? M.iconNum() : 0, t: ms }).catch(() => {}); }
function pushStars() { if (!ON || !ON.available || !DB.name) return; ON.putStars({ n: DB.name, i: M ? M.iconNum() : 0, s: totalStars() }).catch(() => {}); }
// 今日の問題の見出しのランキングボタン: keep the title on one line — tighten the button (.cmp), then show the podium alone (.ic)
function fitRkB() {
  const b = document.getElementById('dRkB'); if (!b || !b.offsetWidth) return;
  const h = b.parentNode.querySelector('h3'), over = () => h && (h.scrollWidth > h.clientWidth + 1 || h.offsetHeight > parseFloat(getComputedStyle(h).fontSize) * 1.9);
  b.classList.remove('cmp', 'ic'); if (over()) { b.classList.add('cmp'); if (over()) { b.classList.remove('cmp'); b.classList.add('ic'); } }
}
addEventListener('resize', () => fitRkB()); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitRkB());
function openRank(tab) {
  // (2026-12-11, as in the other puzzles: ユーザー「ポータルのランキングボックスが他と比べると貧弱なので、デザイン性が高い物にしてください」)
  // the shared 2-pane (AxBook.rank): the podium for the top three, your rank on every tab, the same size whatever comes
  const tabs = ['e', 'm', 'h', 's'];
  const val = (r, isS) => isS ? '★ ' + r.s : fmt(r.t);
  AxBook.rank({ open: openModal, $, $$, esc, t, lang: () => LANG, game: t('title'), title: t('rk.title'), av: () => M ? M.avatarHtml() : LINE_AV, motif: 'sumcross', tab,
    tabs: tabs.map(k => ({ k, label: k === 's' ? t('rk.stars') : t('d.' + k) })), available: !!(ON && ON.available), avatar: i => M ? M.rankAvatar(i) : '',
    joined: () => !!DB.name, name: () => DB.name, join: v => { DB.name = v; save(); pushStars(); const r = (DD.days[today()] || {}); ['e', 'm', 'h'].forEach(x => { if (r[x]) pushDaily(x, r[x].f != null ? r[x].f : r[x].t); }); },
    load: async k => {
      const isS = k === 's', path = isS ? 'sumcross/s' : `sumcross/d/${today()}/${k}`;
      if (DB.name) { if (isS) await ON.putStars({ n: DB.name, i: M ? M.iconNum() : 0, s: totalStars() }).catch(() => {}); else { const r = (DD.days[today()] || {})[k]; if (r) await ON.putDaily(today(), k, { n: DB.name, i: M ? M.iconNum() : 0, t: r.f != null ? r.f : r.t }).catch(() => {}); } }
      const rows = await ON.top(path, 50, isS ? 's' : 't', !isS);
      let m = null;
      if (DB.name) { m = await ON.mine(path, isS ? 's' : 't', !isS).catch(() => null); }
      return { rows: rows.map(r => ({ n: r.n, i: r.i, v: val(r, isS), me: r.uid === ON.uid })), mine: m ? { rank: m.rank, v: val(m.me, isS), i: m.me.i } : null };
    } });
}

// ---------------------------------------------------------------- rules
function openRules(page) { try { localStorage.setItem('aicoding-sumcross-rules-seen', '1'); } catch (e) {} if (window.SumRules) SumRules.open(page || 0); }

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
  erase: '<svg viewBox="0 0 24 24"><path d="M20 20H9L4.5 15.5a2 2 0 0 1 0-2.8L13.7 3.5a2 2 0 0 1 2.8 0l4 4a2 2 0 0 1 0 2.8L12 18.8"/><path d="M8 12l6 6"/></svg>',
  memo: '<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  rank: '<svg viewBox="0 0 24 24"><path d="M7 4h10v4a5 5 0 0 1-10 0zM5 5H3v1a4 4 0 0 0 4 4M19 5h2v1a4 4 0 0 1-4 4M10 13h4v3h-4zM8 20h8"/></svg>',
};
function wire() {
  [['btnAch', 'rank'], ['btnHelp', 'help'], ['btnSet', 'gear'], ['homeLink', 'home'], ['lvBack', 'back'], ['pBack', 'back'], ['cUndo', 'undo'], ['cErase', 'erase'], ['cMemo', 'memo'], ['cReset', 'reset'], ['cHint', 'hint'], ['pPause', 'pause'], ['cRules', 'help'], ['btnRank', 'rank']].forEach(([id, k]) => { const e = document.getElementById(id); if (e) e.insertAdjacentHTML('afterbegin', IC[k]); });
  $('#btnHelp').onclick = () => openRules(0);
  $('#btnAch').onclick = () => { DB.achSeen = achList().filter(x => x.done).length; save(); openAch(); };
  $('#btnSet').onclick = openSettings;
  $$('#tabs button').forEach(b => { b.onclick = () => { if (document.body.dataset.screen !== 'home') { setTab(b.dataset.t, true); renderHome(); show('home'); } else { setTab(b.dataset.t); tabNav(); return; } setTab(b.dataset.t); }; });
  // every button answers the finger: a soft tick and (where the phone can) a tiny tap
  document.addEventListener('pointerdown', e => { if (autoT && !e.target.closest('#cNext')) cancelAuto(); }, true);
  document.addEventListener('pointerdown', e => { const b = e.target.closest('button, a.ib'); if (!b || b.disabled || b.id === 'board') return; SND.tap(); if (DB.vib && navigator.vibrate) try { navigator.vibrate(4); } catch (er) {} }, { passive: true });
  $('#lvBack').onclick = () => appBack();
  $('#pBack').onclick = () => { saveCur(); stopTimer(); $('#pauseOv').hidden = true; const up = () => { closeClear(); $('#pauseOv').hidden = true; if (G && G.mode === 'stage') openLevel(G.l); else if (G && G.mode === 'var' && vSet(G.vk)) openVSet(G.vk); else { renderHome(); show('home'); } G = null; }; if (appDepth > 0 && history.state && history.state.scr === 'play') { histBack(up); return; } up(); };
  $('#cUndo').onclick = () => { if (board) board.undo(); updCtl(); updPad(); };
  $('#cErase').onclick = () => padInput(0);
  $('#cMemo').onclick = () => setMemo();
  $$('#pNum .nk').forEach(b => { b.onclick = () => padInput(+b.dataset.d);
    // a long press on a key: a pencil mark of that digit, whatever the mode
    let lp = 0; b.addEventListener('pointerdown', () => { clearTimeout(lp); lp = setTimeout(() => { lp = -1; memoKey(+b.dataset.d); }, 430); });
    const stopLp = () => { clearTimeout(lp); if (lp === -1) { b.dataset.lp = '1'; setTimeout(() => { delete b.dataset.lp; }, 80); } lp = 0; };
    b.addEventListener('pointerup', stopLp); b.addEventListener('pointercancel', stopLp); b.addEventListener('pointerleave', () => { if (lp !== -1) { clearTimeout(lp); lp = 0; } });
    b.addEventListener('click', ev => { if (b.dataset.lp) { ev.stopImmediatePropagation(); ev.preventDefault(); } }, true); });
  $('#cReset').onclick = () => { if (board) board.reset(); updCtl(); };
  $('#cHint').onclick = doHint;
  $('#cRules').onclick = () => { const L = G && G.mode === 'stage' ? STAGES.levels[G.l] : null; openRules(L ? RULE_PAGE[TOP(L)] || 0 : 0); };
  $('#pPause').onclick = () => { if (!G || G.done) return; G.paused = true; stopTimer(); $('#pauseOv').hidden = false; };
  $('#pauseGo').onclick = () => { $('#pauseOv').hidden = true; if (!G) return; G.paused = false; if (!G.wait) startTimer(); };
  document.addEventListener('keydown', e => {
    if (document.body.dataset.screen !== 'play' || !$('#mw').hidden || e.target.tagName === 'INPUT') return;
    const AR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const dg = e.code && /^(Digit|Numpad)[1-9]$/.test(e.code) ? +e.code.slice(-1) : /^[1-9]$/.test(e.key) ? +e.key : 0;
    if (AR[e.key] && board) { e.preventDefault(); board.step(AR[e.key][0], AR[e.key][1]); updPad(); }
    else if (dg) { e.preventDefault(); if (e.shiftKey || e.altKey) memoKey(dg); else padInput(dg); }
    else if (e.key === '0' || e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); padInput(0); }
    else if (e.key === 'm' || e.key === 'M' || e.key === ' ') { e.preventDefault(); setMemo(); }
    else if ((e.key === 'z' || e.key === 'Z') && !e.shiftKey) { e.preventDefault(); $('#cUndo').click(); }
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
  addEventListener('touchstart', e => {
    sw = null; if (e.touches.length !== 1) return; const t0 = e.touches[0], scr = document.body.dataset.screen;
    if (scr === 'home' || t0.clientX > 20 || !$('#mw').hidden || !$('#rulesWrap').hidden || document.querySelector('.ssk-ov')) return;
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
  const openOv = () => !$('#mw').hidden || !$('#rulesWrap').hidden || document.querySelector('.ssk-ov, [data-hmodal]');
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
  try { STAGES = await (await fetch('stages.json?v=' + (window.SUM_STAGES_V || 3))).json(); } catch (e) { document.body.insertAdjacentHTML('beforeend', '<p style="padding:20px">stages.json …</p>'); return; }
  { let a = 0; G0 = STAGES.levels.map(L => { const x = a; a += L.s.length; return x; }); }
  try { history.replaceState({ scr: 'home' }, ''); } catch (e) {}
  if (window.SumMetaInit) M = SumMetaInit({ t, esc, motif: 'sumcross', achIc: ACH_IC, claimAch, owed, achName, save, SND, openModal, closeModal, toast: toastHome, COIN, fmtN, coinPill, coinFly, bumpCoins, earn, wallet, achList, medal, renderProfile, lineAvatar: () => LINE_AV, onSkin: I => applyTheme(I), get DB() { return DB; }, get DD() { return DD; }, get LANG() { return LANG; } });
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
window.SumApp = { vTutor, get vtB() { return vtB; }, playVar: (k, s) => loadVar().then(() => playVar(k, s)), closeClear, get LANG() { return LANG; }, t, get board() { return board; }, ensureBoard, get G() { return G; }, play, playDaily, openRules, show, E: HE, B: HB, SND, get theme() { return DB.theme; }, applyTheme, get DB() { return DB; }, get M() { return M; } };
boot();
})();
