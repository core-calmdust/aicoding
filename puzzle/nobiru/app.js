/* にょろろんアナゴン — the page: home (continue, today's puzzles, the 12 chapters), a chapter's stages, the play screen, the clear card,
   settings, rankings. Saves in localStorage 'aicoding-nobiru' (+ '-daily'). The board itself is board.js, the rules tour rules.js.
   The frame of the page is ひとふでライン's (puzzle/hitofude/app.js), so the two games keep the same home, tabs, rewards and rankings. */
(function () {
'use strict';
const HE = window.NobiEngine, HB = window.NobiBoard, SND = window.NobiSound, I = window.NOBI_I18N;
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
const KEY = 'aicoding-nobiru';
const DEF = { v: 1, st: {}, claim: {}, last: null, hints: 5, theme: 'night', snd: true, vib: true, auto: true, name: '', seenRule: {}, cur: null, tot: 0 };
let DB = (() => { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return Object.assign({}, DEF); } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} };
const DKEY = 'aicoding-nobiru-daily';
let DD = (() => { try { return JSON.parse(localStorage.getItem(DKEY) || '{}') || {}; } catch (e) { return {}; } })();   // { days: { date: { e: {t, h}, … } }, streak, best, last }
DD.days = DD.days || {};
const saveD = () => { try { localStorage.setItem(DKEY, JSON.stringify(DD)); } catch (e) {} };
const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const fmt = ms => { if (ms == null) return '—'; const s = Math.floor(ms / 1000), m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0') + (ms < 600000 ? '.' + Math.floor(ms % 1000 / 100) : ''); };

// ---------------------------------------------------------------- data
let STAGES = null;
let M = null;   // rewards, gacha and the character book (meta.js)
const dailyCache = {};
// the rules' marks: w warp pipes, o one-way floor, s straight / corner floor, z rugs, f snacks
const RULE_IC = {
  w: '<svg viewBox="0 0 24 24"><ellipse cx="7" cy="8" rx="4" ry="3"/><ellipse cx="17" cy="16" rx="4" ry="3"/><path d="M10 10c3 1 4 2 4.5 3.5" stroke-dasharray="2 2"/></svg>',
  o: '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6M6 20l6-6 6 6"/></svg>',
  s: '<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18"/><path d="M5 5h3M5 5v3M19 19h-3M19 19v-3"/></svg>',
  z: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 9h16M4 15h16" stroke-dasharray="2 2"/></svg>',
  f: '<svg viewBox="0 0 24 24"><circle cx="12" cy="14" r="6"/><path d="M12 8c0-2 1-3 3-4"/></svg>',
  g: '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.9 6.4.6-4.8 4.3 1.4 6.2-5.6-3.3-5.6 3.3 1.4-6.2L3 9.5l6.4-.6z"/></svg>',
  t: '<svg viewBox="0 0 24 24"><path d="M3 18a9 9 0 0 1 18 0z"/><path d="M9 18v-3a3 3 0 0 1 6 0v3"/></svg>',
  k: '<svg viewBox="0 0 24 24"><circle cx="7" cy="16" r="3"/><path d="M4 20h6"/><path d="M14 20l1.5-7 3-2 2.5 4-1 5z"/></svg>',
};
const RULE_KEYS = ['w', 'o', 's', 'z', 'f'];
// the engine's rule names → the marks
const RK = { warp: 'w', arrow: 'o', str: 's', turn: 's', zone: 'z', food: 'f', goal: 'g', tun: 't', sw: 'k' };
const rulesOf = P => [...new Set(P.ruleList.map(k => RK[k]))];
// the room's colours of a chapter (and of today's puzzles)
const sceneOfLv = l => HB.sceneOf(l);
const stKey = (l, s) => (l + 1) + '-' + (s + 1);
const rec = (l, s) => DB.st[stKey(l, s)];
const clearedIn = l => STAGES.levels[l].s.filter((_, s) => rec(l, s)).length;
const starsIn = l => STAGES.levels[l].s.reduce((a, _, s) => a + ((rec(l, s) || {}).s || 0), 0);
const totalStars = () => STAGES.levels.reduce((a, _, l) => a + starsIn(l), 0);
// a chapter opens when 20 of the one before are cleared
const OPEN_AT = 20;
// (2026-12-07: the chapters added later name the chapter that opens them — `pre` in stages.json — so the first twelve keep their order)
// (2026-12-07 ユーザー「ステージのロックが厳しい。変わり種コースなどは最初のコースは開放」: the first chapter of every course is open from the start)
const grpHead = l => { const g = grpOf(STAGES.levels[l]); return STAGES.levels.findIndex(L => grpOf(L) === g) === l; };
const levelOpen = l => { const L = STAGES.levels[l], p = L && L.pre != null ? L.pre : l - 1; return l === 0 || grpHead(l) || clearedIn(p) >= OPEN_AT || clearedIn(l) > 0; };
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
const navState = id => id === 'level' ? { scr: 'level', l: curLevel } : id === 'play' ? (G && G.mode === 'daily' ? { scr: 'play', d: G.tier } : { scr: 'play', l: G ? G.l : 0, s: G ? G.s : 0 }) : { scr: 'home' };
function navNote(id) {
  if (navPop) return;
  const d = DEPTH[id] || 0, st = navState(id);
  // going up by a button (the clear card's 「ステージ一覧」, home): the deeper entries are taken off, not overwritten — overwriting left
  // the stage's entry under the list, so the list's ← came back to the same list once (2026-12-02 ユーザー「はじめの一歩から戻るボタンを
  // 押しても再度はじめの〜に戻ってしまう」). history.go() lands later: that popstate only puts this screen's state on the entry (or a new one over it: ▶ went home → stage, the list comes in between)
  let n = 0; if (d < appDepth && !mHist) while (n < navStack.length - 1 && navStack[navStack.length - 1 - n] > d) n++;
  try {
    if (d > appDepth) { history.pushState(st, ''); navStack.push(d); }
    else if (n) { navStack.length -= n; const add = navStack[navStack.length - 1] < d; if (add) navStack.push(d); navIgnore++; clearTimeout(navIgnoreT); navIgnoreT = setTimeout(() => { navIgnore = 0; navFix = null; }, 900); navFix = { st, add }; history.go(-n); }
    else history.replaceState(st, '');
  } catch (e) {}
  appDepth = d;
}
// (2026-12-04 ユーザー「戻るボタンが反応しない」, iPhone) the ‹ buttons go back through the history (so the edge swipe and the
// browser's back stay in step), but never depend on it: if the screen has not changed a moment later (a popstate that never came,
// or one swallowed as a leftover of an earlier history.go), the screen is changed directly
function backOr(fallback) {
  const from = document.body.dataset.screen;
  if (appDepth > 0 && history.state && history.state.scr && history.state.scr !== 'home') {
    navIgnore = 0; navFix = null; history.back();
    setTimeout(() => { if (document.body.dataset.screen === from) { navIgnore = 0; fallback(); } }, 380);
  } else fallback();
}
function appBack() { backOr(() => { renderHome(); show('home'); }); }
addEventListener('popstate', e => {
  cancelAuto(); const wasHome = document.body.dataset.screen === 'home';
  // a dialog first: the shared ones (gacha, book, skins — shared code with its own history entry and close) are left to their own
  // handler; this game's own dialog is closed and the screen's entry put back — no screen change either way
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
    if (st.scr === 'level' && STAGES && STAGES.levels[st.l]) openLevel(st.l);
    else if (st.scr === 'play' && STAGES) { if (st.d) playDaily(st.d); else play(st.l | 0, st.s | 0); }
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
  try { if (away && !spare) history.pushState({ scr: 'home', htab: 1 }, ''); else if (!away && spare) { navIgnore++; clearTimeout(navIgnoreT); navIgnoreT = setTimeout(() => { navIgnore = 0; }, 900); history.back(); } } catch (e) {}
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
// (2026-12-05 ユーザー「橋やアナゴンもヘッダは出しっぱなしでOK」) a wide window keeps the shared header over the play screen too (its
// rules, settings and home work in one tap); a phone keeps the board's height (the play bar's ‹ is the way back)
// (2026-12-05 ユーザー「上のメニューバー（共通ヘッダー）は常に出ているように」) on a PC or a tablet the shared header stays at the top of every
// screen (it lives over the screens and sticks to the top); a phone keeps it on the home only (the board's height comes first)
function moveTop(id) { const tp = document.querySelector('header.top'), home = $('#home'), app = $('#app'); if (!tp || !home || !app) return;
  const wide = matchMedia('(min-width:1000px) and (min-height:560px)').matches, want = wide ? app : home;
  if (tp.parentNode !== want) { want.prepend(tp); } document.body.classList.toggle('hfix', wide); document.body.classList.toggle('ptop', wide && id === 'play');
  requestAnimationFrame(() => { fitTitle(); document.body.style.setProperty('--hdrH', (wide ? Math.round(tp.getBoundingClientRect().height) : 0) + 'px'); }); }
addEventListener('resize', () => { moveTop(document.body.dataset.screen); if (document.body.dataset.screen === 'play' && board) setTimeout(() => board.resize(), 0); });
function show(id) { if (window.ShareCard && ShareCard.isOpen) ShareCard.close(); cancelAuto(); if (id !== 'play') pauseOff(false); if (window.NobiAqua) NobiAqua.apply(); moveTop(id);   // (a screen change: the aquarium's time may turn — never inside a stage)
  if (id !== 'play') { const ov = document.getElementById('clearOv'), lx = document.getElementById('lvx'); if (ov && !ov.hidden) closeClear(); if (lx && !lx.hidden) { lvxT.forEach(clearTimeout); lvxT = []; lx.classList.remove('on', 'out', 'ff'); lx.hidden = true; lx.innerHTML = ''; } } moveTabs(); navNote(id); $$('.screen').forEach(e => { const on = e.id === id; if (on && e.hidden) { e.classList.remove('enter'); void e.offsetWidth; e.classList.add('enter'); } e.hidden = !on; }); document.body.dataset.screen = id; requestAnimationFrame(fitTitle); if (id !== 'play') stopTimer(); if (STAGES) renderSG(); window.scrollTo(0, 0); }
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
  let h = 48;   // (no skin yet: Anagon's orange, the default starter)
  if (I && typeof I.hue === 'number') h = I.hue;   // this game's own skins (skins.js) give their hue
  else if (I && I.page) { const [, C0, h0] = hexOklch(I.page); if (C0 >= .01) h = Math.round(h0); }
  const o = (L, C, hh = h) => `oklch(${L} ${C} ${Math.round(hh) % 360})`;
  // (2026-12-05 にょろろんアナゴン) the paper is always the night aquarium's deep blue; only the accents take the eel's colour
  const W = 258;
  // (2026-12-05 ユーザー「AとBを時間帯によって切り替える」) ひる (B): cream signboards with brown ink over bright water; the accent a deeper
  // tint of the eel's hue (white letters on it). よる (A): the night aquarium's deep blue (below).
  if (window.NobiAqua && NobiAqua.tone() === 'day') { const B = 62;
    return { '--bar': o(.5, .075, B), '--bar2': o(.42, .07, B), '--acc': o(.54, .16), '--accf': o(.77, .145), '--ongo': o(.27, .07), '--acc2': o(.45, .12, h + 20), '--soft': o(.93, .04, 85), '--bg': o(.9, .05, 205), '--card': o(.975, .028, 88), '--board': o(.95, .035, 88), '--line': o(.8, .05, 70), '--mute': o(.5, .05, 55) }; }
  return { '--bar': o(.3, .05, W), '--bar2': o(.24, .04, W), '--acc': o(.8, .14), '--accf': o(.8, .14), '--ongo': o(.22, .06), '--acc2': o(.82, .1, h + 30), '--soft': o(.27, .04, W), '--bg': o(.16, .035, W), '--card': o(.22, .04, W), '--board': o(.19, .035, W), '--line': o(.33, .045, W), '--mute': o(.74, .035, W) };
}
let themeKey = '';
/* (2026-12-06 ユーザー「ボックスは昔ながらのアンチエイリアスっぽい処理を入れた角丸っぽい表示で良い」) one pixel box for every plate, key and
   bar: a 12×12-dot nine-slice (border-image), corners stepped two dots with a half-tone dot between the cut and the outline, a light top
   and left edge, a shaded bottom and right edge. Drawn from the theme's colours (ひる / よる) whenever the theme changes. */
const toRGB = (() => { let c1 = null; return c => { if (!c1) { c1 = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); c1.canvas.width = c1.canvas.height = 1; } c1.clearRect(0, 0, 1, 1); c1.fillStyle = '#000'; c1.fillStyle = c; c1.fillRect(0, 0, 1, 1); const d = c1.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }; })();
const mixRGB = (a, b2, f) => a.map((v, i) => Math.round(v + (b2[i] - v) * f));
const rgbS = a => `rgb(${a.join(',')})`;
function pxBoxSvg(face, outline, hi) {
  const F = toRGB(face), O = toRGB(outline), H = mixRGB(F, [255, 255, 255], hi == null ? .45 : hi), D = mixRGB(F, [0, 0, 0], .12), A = mixRGB(O, F, .5);
  const rows = ['..AOOOOOOA..', '.AOHHHHHHOA.', 'AOHFFFFFFDOA', 'OHFFFFFFFFDO', 'OHFFFFFFFFDO', 'OHFFFFFFFFDO', 'OHFFFFFFFFDO', 'OHFFFFFFFFDO', 'OHFFFFFFFFDO', 'AODFFFFFFDOA', '.AODDDDDDOA.', '..AOOOOOOA..'];
  const C = { O, H, F, D, A }; let r = '';
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (C[ch]) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${rgbS(C[ch])}"/>`; }));
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" width="12" height="12" shape-rendering="crispEdges">${r}</svg>`)}")`;
}
// (2026-12-07 ユーザー「ポータル側も先ほど同様抜本的に改善してください」「パッとしないUI」) the plates are GLASS, like the play screen's bubbles: the same
// 12-dot stepped box, but its face lets the sea through, its rim is a line of light (no brown or cyan outline), a paler step up-left, a
// cooler step low-right. C: { F face, H light step, D shade step, O rim, A the rim's half dot } as CSS colours.
function glassBoxSvg(C) {
  const rows = ['..AOOOOOOA..', '.AOHHHHHHOA.', 'AOHFFFFFFDOA', 'OHFFFFFFFFDO', 'OHFFFFFFFFDO', 'OHFFFFFFFFDO', 'OHFFFFFFFFDO', 'OHFFFFFFFFDO', 'OHFFFFFFFFDO', 'AODFFFFFFDOA', '.AODDDDDDOA.', '..AOOOOOOA..']; let r = '';
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (C[ch]) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${C[ch]}"/>`; }));
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" width="12" height="12" shape-rendering="crispEdges">${r}</svg>`)}")`;
}
function pxBoxes() {
  const b = document.body, cs = getComputedStyle(b), v = k => cs.getPropertyValue(k).trim(), night = b.dataset.aq === 'night';
  const card = night ? rgbS(mixRGB(toRGB(v('--card')), [0, 0, 0], .04)) : v('--card'), out = v('--pxo') || '#6b4a2a';
  // (2026-12-06 Fable「シンプルかつスマートに」) quiet plates: by night the light edge is only a hint (the outline is the glass's dim blue, not a glow)
  const hi = night ? .1 : .45;
  b.style.setProperty('--bx-plate', glassBoxSvg(night ? { F: 'rgba(13,26,52,.8)', H: 'rgba(40,70,120,.8)', D: 'rgba(8,18,40,.84)', O: 'rgba(150,200,255,.3)', A: 'rgba(150,200,255,.14)' }
    : { F: 'rgba(255,255,255,.84)', H: 'rgba(255,255,255,.95)', D: 'rgba(222,240,247,.9)', O: 'rgba(255,255,255,.96)', A: 'rgba(255,255,255,.5)' }));
  // a modal and the result card stand over the page: the same pane, but solid (the page must not read through the words)
  b.style.setProperty('--bx-solid', glassBoxSvg(night ? { F: '#0d1a34', H: '#223c68', D: '#081228', O: '#4a6a9c', A: 'rgba(74,106,156,.5)' }
    : { F: '#fafdff', H: '#ffffff', D: '#e2f1f7', O: '#ffffff', A: 'rgba(255,255,255,.6)' }));
  b.style.setProperty('--bx-key', glassBoxSvg(night ? { F: 'rgba(70,115,190,.34)', H: 'rgba(120,170,240,.4)', D: 'rgba(40,80,150,.4)', O: 'rgba(165,210,255,.5)', A: 'rgba(165,210,255,.24)' }
    : { F: 'rgba(255,255,255,.96)', H: '#ffffff', D: 'rgba(205,232,242,.98)', O: 'rgba(120,190,214,.6)', A: 'rgba(120,190,214,.28)' }));
  // (2026-12-07 ユーザー「オレンジ系のボタン色の見直し」) the accent KEY is the eel's own bright orange (--accf), its letters dark (--ongo); the deep
  // orange --acc stays for small marks and words on white
  { const af = v('--accf') || v('--acc'); b.style.setProperty('--bx-go', pxBoxSvg(af, rgbS(mixRGB(toRGB(af), [150, 60, 10], .5)), .4)); }
  b.style.setProperty('--bx-sel', pxBoxSvg(rgbS(mixRGB(toRGB(v('--acc')), toRGB(card), night ? .8 : .78)), v('--acc'), hi));
  b.style.setProperty('--bx-gold', tintBox('#e8b53a', .8));
  b.style.setProperty('--bub', bubArt(night, 22, false)); b.style.setProperty('--bubs', bubArt(night, 15, false)); b.style.setProperty('--bubp', bubArt(night, 15, true));
}
// (2026-12-07 ユーザー「この質感のままドットには出来ないか」) the soft glass bubble, IN DOTS: the same body (clear in the middle, whiter towards
// the edge, no outline), the same soft shade low on the right and the one glint high on the left — but painted on a tiny canvas, n dots
// across, in four steps of white, and shown enlarged dot for dot (image-rendering: pixelated). long = the capsule (two dots between its
// caps, for a border-image). --bub (22 dots) · --bubs (15 dots, the small ‹) · --bubp (the capsule, 15 dots high).
function bubArt(night, n, long) {
  const mid = long ? 2 : 0, W = n + mid, R = n / 2, cv = document.createElement('canvas'); cv.width = W; cv.height = n; const g = cv.getContext('2d');
  const base = night ? [150, 205, 255] : [255, 255, 255], steps = night ? [.1, .16, .25, .4] : [.34, .46, .6, .8], sh = night ? [30, 80, 170] : [70, 170, 205], floor = long ? (night ? .2 : .6) : 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < W; x++) {
    const cx = x < R ? x + .5 - R : x >= R + mid ? x - mid + .5 - R : 0, dy = y + .5 - R, d = Math.hypot(cx, dy), t = d / R; if (t > 1) continue;
    let a = t < .5 ? steps[0] : t < .74 ? steps[1] : t < .9 ? steps[2] : steps[3], c = base; a = Math.max(a, floor);
    const dir = d ? (cx * .6 + dy * .8) / d : 0;
    if (long ? (dy > R * .45 && t < .9) : (dir > .5 && t > .56 && t < .9)) { const k = long ? .3 : (dir > .78 && t > .68 ? .42 : .22); c = [0, 1, 2].map(i => Math.round(base[i] * (1 - k) + sh[i] * k)); a = Math.min(.8, a + k * .2); }   // the soft shade, two steps
    g.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a})`; g.fillRect(x, y, 1, 1);
  }
  const gl = Math.max(1, Math.round(n / 11)), gx = Math.round(n * .27), gy = Math.round(n * .23); g.clearRect(gx, gy, gl, gl); g.fillStyle = night ? 'rgba(235,246,255,.92)' : 'rgba(255,255,255,.97)'; g.fillRect(gx, gy, gl, gl);   // the glint
  return `url("${cv.toDataURL('image/png')}")`;
}
function applyTheme(I) {
  if (I === undefined) I = M && M.skinNow ? M.skinNow() : null;
  // the character worn: the board, the hero and every thumbnail draw it
  const sid = I && I.id ? I.id : '';
  if (sid && sid !== window.NobiThumbSkin) { window.NobiThumbSkin = sid; if (board) board.setSkin(sid); if (demoB) demoB.setSkin(sid);
    if (STAGES && document.body.dataset.screen === 'home') renderHome(); else if (STAGES && document.body.dataset.screen === 'level') openLevel(curLevel); }
  const b = document.body, th = window.NobiAqua && NobiAqua.tone() === 'day' ? 'day' : 'night', v = skinVars(I), key = th + JSON.stringify(v || {});
  if (key === themeKey) return; const flip = themeKey && DB.theme !== th; themeKey = key;
  DB.theme = th; b.dataset.theme = th;
  SKIN_VARS.forEach(k => b.style.setProperty(k, v[k]));
  requestAnimationFrame(pxBoxes);
  const mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = getComputedStyle(b).getPropertyValue('--bar').trim() || '#33b35d';
  // light ↔ dark: the still pictures of the home and the level are drawn on the other paper
  if (flip && b.dataset.screen === 'home') renderHome();
}
// (2026-12-04 ユーザー「タイトル折り返してます」) the title stays on one line next to the logo: on a narrow screen its letters shrink
// (down to 12 px) until it clears the header's icons, in every language
function fitTitle() {
  const sp = document.querySelector('#logo span'), ic = document.querySelector('.top .icons'); if (!sp || !ic) return;
  if (!sp.offsetParent) return;   // (review 3: measured while its screen was hidden, the title shrank to 12 px and stayed so)
  sp.style.fontSize = ''; sp.style.whiteSpace = 'nowrap'; sp.style.letterSpacing = '';
  const rtl = document.documentElement.dir === 'rtl', avail = () => { const a = sp.getBoundingClientRect(), i = ic.getBoundingClientRect(); if (i.bottom <= a.top + 2) { const t = sp.closest('.top').getBoundingClientRect(), pd = 10; return rtl ? a.right - t.left - pd : t.right - a.left - pd; } return rtl ? a.right - i.right - 16 : i.left - a.left - 16;   /* (2026-12-06: 16 px from the icons, as before; on a phone the icons sit on the series row and the title has the row under them) */ };
  let fs = parseFloat(getComputedStyle(sp).fontSize), g = 0;
  while (sp.scrollWidth > avail() && fs > 12 && g++ < 40) { fs -= .5; sp.style.fontSize = fs + 'px'; if (fs < 15) sp.style.letterSpacing = '-.01em'; }
  // (2026-12-05 UI audit) the small series line over the title: shown whole or not at all (ru/de on a phone did not fit and were cut with …;
  // the ⌂ button still leads out)
  const se = document.querySelector('.top .series'); if (se) { se.style.display = ''; if (se.scrollWidth > se.clientWidth + 1) se.style.display = 'none'; }
}
addEventListener('resize', () => { clearTimeout(fitTitle.t); fitTitle.t = setTimeout(fitTitle, 100); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitTitle);
function applyLang() {
  document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  $$('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); e.setAttribute('aria-label', t(e.dataset.i18nTitle)); });
  // (wide windows) the three buttons carry their words under the icon
  ['cUndo', 'cReset', 'cHint'].forEach(id => { const b = document.getElementById(id); if (!b) return; let l = b.querySelector('.cbl'); if (!l) { l = document.createElement('span'); l.className = 'cbl'; l.setAttribute('aria-hidden', 'true'); b.appendChild(l); } l.textContent = b.title; });
  document.title = t('title');
  fitTitle();
}

// ---------------------------------------------------------------- home
let curTab = null;
function nextOpen() {
  const last = DB.last && STAGES.levels[DB.last[0]] ? DB.last : [0, 0];
  let [cl, cs] = last; if (rec(cl, cs)) { const n = nextStage(cl, cs); if (n && stageOpen(n[0], n[1])) [cl, cs] = n; }
  return [cl, cs];
}
// the home's show room (not a stage): a 5 × 5 room with two blocks, filled by the character
const SHOWROOM = { w: 5, h: 5, g: '......#..........#.......', s: 20, sol: 'UUUURRRRDDDDLUUULDLDDR' };
function renderHome() {
  const [cl, cs] = nextOpen(), fresh = !Object.keys(DB.st).length, J = STAGES.levels[cl].s[cs];
  $('#heroCap').textContent = fresh ? t('h.first') : 'LEVEL ' + (cl + 1) + ' · STAGE ' + (cs + 1);
  $('#heroTitle').textContent = t('lv.' + (cl + 1));
  const P = HE.parse(J);
  $('#heroSub').innerHTML = `<span>${esc(t('h.lines', { n: P.total }))}</span>${rulesOf(P).map(x => `<i class="ric r${x}">${RULE_IC[x]}</i>`).join('')}`;
  $('#heroGo').innerHTML = `${esc(fresh ? t('h.start') : t('h.cont'))} <span class="arw">▶</span>`;
  $('#heroGo').onclick = () => play(cl, cs);
  // the hero's right side (PC): this LEVEL's progress and the whole count
  { const hs = $('#heroSide'), c = clearedIn(cl), n = STAGES.levels[cl].s.length;
    if (hs) hs.innerHTML = `<div class="hsr"><svg class="bigring" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="v" cx="22" cy="22" r="19" style="stroke-dasharray:${(c / n * 119.4).toFixed(1)} 119.4"/></svg><b class="num">${c}</b><small class="num">/${n}</small></div>
      <div class="hsl"><span>LEVEL ${cl + 1} ★</span><b class="num">${starsIn(cl)}<small>/${n * 3}</small></b></div><div class="hsl"><span>${esc(t('r.cleared'))}</span><b class="num">${Object.keys(DB.st).length}<small>/${nStages()}</small></b></div>`; }
  // the live room: this stage, or — while the stages are tiny — a fuller room a little ahead
  // the live room never shows the answer of a stage still to play (2026-12-04 review: it was the next stage's answer): the biggest
  // room cleared lately (its answer is yours already), or — before any clear — a show room that is not a stage
  let DJ = SHOWROOM, tag = t('h.demo'), dl = cl;
  { let best = null; for (const k of Object.keys(DB.st).slice(-40)) { const [a, b2] = k.split('-').map(n => +n - 1), Q = STAGES.levels[a] && STAGES.levels[a].s[b2]; if (Q && (!best || Q.w * Q.h > best.J.w * best.J.h)) best = { J: Q, l: a, s: b2 }; }
    if (best && best.J.w * best.J.h >= 12) { DJ = best.J; dl = best.l; tag = t('h.done', { s: (best.l + 1) + '-' + (best.s + 1) }); } }
  $('#heroTag').textContent = tag;
  startDemo(DJ, sceneOfLv(dl));
  renderProfile();
  renderLevels();
  // build today's three puzzles while the page is idle (a phone needs a moment for the hard one)
  const idle = window.requestIdleCallback || (f => setTimeout(f, 400)), d = today();
  idle(() => loadDaily(), { timeout: 3000 });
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
// (2026-12-07 ユーザー「左メニューと右側コンテンツのボックスの高さギャップが気になるので左に揃えてください」) PC: the right side's first row is exactly as
// tall as the left column's profile plate (--profH), so its second row starts level with the tab list — the boxes' edges run in lines.
if (window.ResizeObserver) addEventListener('DOMContentLoaded', () => { const pf = document.getElementById('prof'), hw = document.querySelector('.hwrap'); if (!pf || !hw) return;
  const set = () => hw.style.setProperty('--profH', Math.round(pf.offsetHeight || pf.getBoundingClientRect().height) + 'px'); new ResizeObserver(set).observe(pf); set(); });
function renderMe() {
  const box = $('#meP'); if (!box) return;
  renderDailyTab();   // builds the calendar / ranking / 「もうすぐ達成」 parts, which move here
  const free = M && M.ok && M.freeTen(), np = pendingAch().length;
  // (2026-12-07 ユーザー「こちらもドット絵などになってなかったり」) the shortcuts are the bars' pixel icons, each in a bubble
  const ic = { ga: pxSvg(PXI.gacha), zk: pxSvg(PXI.dress), rk: pxSvg(PXI.podium), ach: pxSvg(PXI.rank), set: pxSvg(PXI.gear), help: pxSvg(PXI.help) };
  const items = (M && M.ok ? [['ga', t('ga.btn'), free], ['zk', M.skT('sk.dress'), 0]] : []).concat([['rk', t('rk.title'), 0], ['ach', t('a.title'), np], ['set', t('s.title'), 0], ['help', t('h.rules'), 0]]);
  box.innerHTML = `<div class="card mecard"><div class="megrid">${items.map(([k, l, dot]) => `<button type="button" data-me="${k}"><span class="mebub">${ic[k]}${dot ? '<i class="gdot"></i>' : ''}</span><b>${esc(l)}</b></button>`).join('')}</div></div><div class="card mecal" id="meCal"></div><div class="card mesec" id="meSec"></div>`;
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
  if (k === 'daily') renderDailyTab(); else if (k === 'rec') renderRecords(); else if (k === 'me') renderMe();
  if (STAGES) renderSG();
}
// ---- the stage list (2026-12-02, まいにち数独's コレクション): one panel with the overall bar, the five groups (by rule) with their
// progress, and a card per LEVEL with its own bar. Phones: two columns, and a row of group chips fixed above the tab bar shows one group.
const GROUPS = [['p', '#f2a7c3'], ['w', '#b9a0ea'], ['o', '#8fc4ef'], ['z', '#f0b48f'], ['s', '#9fd8c0'], ['f', '#f2cf86'], ['g', '#f5a08a'], ['t', '#e3c98a'], ['k', '#a9b4d2'], ['x', '#c9b8f2']];
const grpOf = L => L.g || 'p';
const grpName = g => t(g === 'p' ? 'g.p' : g === 'x' ? 'g.x' : 'rule.' + g);
function grpList() {
  return GROUPS.map(([g, col]) => { const ls = STAGES.levels.map((L, l) => l).filter(l => grpOf(STAGES.levels[l]) === g);
    return { g, col, ls, n: ls.reduce((a, l) => a + clearedIn(l), 0), L: ls.reduce((a, l) => a + STAGES.levels[l].s.length, 0), open: ls.some(levelOpen) }; }).filter(x => x.ls.length);
}
function lvCard(l) {
  const L = STAGES.levels[l], open = levelOpen(l), c = clearedIn(l), s = starsIn(l), n = L.s.length, pct = c / n;
  const ic = [...(L.r || '')].filter(x => RULE_IC[x]).map(x => `<i class="ric r${x}" title="${esc(t('rule.' + x))}">${RULE_IC[x]}</i>`).join('');
  return `<button class="lv${open ? '' : ' lock'}${c === n ? ' full' : ''}" data-l="${l}" style="--i:${l}" ${open ? '' : 'aria-disabled="true"'}>
      <span class="lvart"><canvas class="lvcv"></canvas>${open ? `<svg class="lvring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5"/><circle class="v" cx="18" cy="18" r="15.5" style="stroke-dasharray:${(pct * 97.4).toFixed(1)} 97.4"/></svg>` : ''}</span>
      <span class="lvtx"><span class="lvno">LEVEL ${l + 1}</span><b class="lvnm">${esc(t('lv.' + (l + 1)))}</b><span class="lvr">${ic}${open && c ? `<span class="lvst">★ ${s}<small>/${n * 3}</small></span>` : ''}</span>
        <span class="lvpg"><span class="lvpb"><i style="width:${(pct * 100).toFixed(1)}%"></i></span><small class="num">${c}/${n}</small></span></span>
      ${open ? '' : '<span class="lk"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>'}</button>`;
}
/* (2026-12-06 ユーザー「中身次第でボックス内のレイアウトが変わりすぎ」) a card's rule marks stay on one row: what does not fit folds into
   one "+n" mark */
function fitRic() {
  $$('#lvGrid .lvr').forEach(r => { const ics = [...r.querySelectorAll('.ric')]; let more = r.querySelector('.ricm'); ics.forEach(i => { i.hidden = false; }); if (more) more.remove();
    if (r.scrollWidth <= r.clientWidth + 1) return;
    more = document.createElement('i'); more.className = 'ric ricm'; r.appendChild(more);
    for (let n = 1; n <= ics.length; n++) { ics[ics.length - n].hidden = true; more.textContent = '+' + n; more.title = ics.slice(ics.length - n).map(i => i.title).join(' · '); if (r.scrollWidth <= r.clientWidth + 1) break; } });
}
addEventListener('resize', () => { clearTimeout(fitRic.t); fitRic.t = setTimeout(fitRic, 120); });
function renderLevels() {
  const g = $('#lvGrid'), gs = grpList(), all = nStages(), done = Object.keys(DB.st).length;
  // (PC) a group with three chapters or more takes the whole row; the two-chapter groups stand in pairs, and an odd one left over takes a row too
  const wide = new Set(gs.filter(x => x.ls.length >= 3).map(x => x.g)); { const half = gs.filter(x => !wide.has(x.g)); if (half.length % 2) wide.add(half[half.length - 1].g); }
  g.innerHTML = `<div class="sth2">${phd(seaIc('eel'), t('h.levels'), { col: '#ec7a4a', sub: t('h.stcount', { l: STAGES.levels.length, n: STAGES.levels[0].s.length }) })}</div>
    <div class="stbar"><span class="lvpb"><i style="width:${(done / all * 100).toFixed(1)}%"></i></span><b class="num">${done} / ${all}</b></div>
    <div class="stjump">${gs.map(x => `<button type="button" data-j="${x.g}" style="--tc:${x.col}" class="${x.n >= x.L ? 'done' : ''}${x.open ? '' : ' lkd'}"><b>${esc(grpName(x.g))}</b><small class="num">${x.n}/${x.L}</small></button>`).join('')}</div>
    ${gs.map(x => `<section class="stg n${x.ls.length}${wide.has(x.g) ? ' wide' : ''}" data-sg="${x.g}" style="--tc:${x.col}"><div class="stgh"><i class="stgi ptile" aria-hidden="true">${RULE_IC[x.g] || seaIc(x.g === 'x' ? 'shell' : 'eel')}</i><b>${esc(grpName(x.g))}</b><span>${esc(t(x.g === 'p' || x.g === 'x' ? 'g.' + x.g + '.s' : 'rule.' + x.g + '.s'))}</span><small class="num">${x.n}/${x.L}</small></div>
      <div class="lvgrid">${x.ls.map(lvCard).join('')}</div></section>`).join('')}`;
  $$('#lvGrid .lv').forEach(b => { b.onclick = () => { const l = +b.dataset.l; if (!levelOpen(l)) { toastHome(t('h.locked', { n: (STAGES.levels[l].pre != null ? STAGES.levels[l].pre : l - 1) + 1 }), b); return; } openLevel(l); }; });
  $$('#lvGrid .stjump button').forEach(b => { b.onclick = () => { const e = $(`#lvGrid .stg[data-sg="${b.dataset.j}"]`); if (e) e.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }; });
  requestAnimationFrame(fitRic);
  requestAnimationFrame(() => $$('#lvGrid .lv').forEach(b => { const l = +b.dataset.l, L = STAGES.levels[l], pick = L.s[L.cover != null ? L.cover : L.s.length - 1]; if (!pick) return; HB.thumb(b.querySelector('canvas'), HE.parse(pick), sceneOfLv(l), { ink: levelOpen(l) ? Math.max(.08, clearedIn(l) / L.s.length) : 0, pad: 0 }); }));
  renderSG();
}
// phones: the group chips above the tab bar (まいにち数独's row); the choice is kept in the save (DB.sg)
function renderSG() {
  requestAnimationFrame(fitRic);
  let bar = $('#sgBar'); if (!bar) { document.body.insertAdjacentHTML('beforeend', '<nav class="sgbar" id="sgBar" hidden></nav>'); bar = $('#sgBar'); }
  const on = narrowHome() && curTab === 'stages' && document.body.dataset.screen === 'home' && STAGES;
  document.body.classList.toggle('has-sg', !!on); bar.hidden = !on;
  // (2026-12-06 ユーザー「基本、一方通行、組み合わせ以外を選ぶと他のステージまで表示される」) the hiding was a CSS list of group ids
  // copied from ひとふでライン (p o d c x): どかん・じゅうたん・まっすぐ・おやつ (w z s f) were not in it. Now each section is hidden by id.
  const hw = $('.hwrap'); if (!on) { if (hw) delete hw.dataset.sg; $$('#lvGrid .stg').forEach(e => e.classList.remove('sgoff')); return; }
  const gs = grpList(); let sel = DB.sg;
  if (!gs.some(x => x.g === sel)) sel = (gs.find(x => x.open && x.n < x.L) || gs[0]).g;
  if (hw) hw.dataset.sg = sel;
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
  add('c', 'a.c', cl, [10, 50, 120, 240, 360], 'c');
  add('s', 'a.s', tot, [30, 150, 400, 800, 1080], 's');
  add('p', 'a.p', three, [10, 60, 160, 360], 'p');
  add('l', 'a.l', full, [1, 3, 6, 12], 'l');
  add('d', 'a.d', days, [1, 7, 30, 100], 'd');
  add('k', 'a.k', best, [3, 7, 30], 'k');
  if (M) M.extraAch().forEach(a => A.push(a));
  return A;
}
// a medal: a round pixel-art coin of the aquarium (2026-12-09 ユーザー「実績のアイコンが水族館とあんまり関係なさそうなモチーフ」): bronze /
// silver / gold / purple, with a sea creature for each kind — the garden eel (stages), a starfish (★), a pearl (★★★), the treasure chest
// (a LEVEL conquered), a fish (today's puzzles), bubbles (the streak), a jellyfish (month medals), a crown (rankings), an octopus
// (characters), a shell (a rarity completed), a crab (stamps), a capsule (the gacha). Not yet: a pale coin whose rim keeps the rank's colour.
const MEDAL_PX = {
  eel: '......####......|....########....|...##.#######...|...##########...|.....#########..|..........####..|...........###..|...........###..|..........###...|..........###...|...........###..|...........###..|..........###...|..........###...|..####...#####..|################',
  star: '................|.......##.......|.......##.......|......####......|......####......|.##############.|..############..|...##########...|....########....|....########....|...####..####...|...###....###...|..###......###..|..##........##..|................|................',
  pearl: '................|................|.....######.....|....########....|...##..######...|...#..#######...|...##########...|...##########...|....########....|.....######.....|................|.##############.|..#.##.##.##.#..|...##########...|.....######.....|................',
  chest: '................|................|...##########...|..#.########.#..|.##.########.##.|.##.########.##.|................|.##.###..###.##.|.##.###..###.##.|.##.####.###.##.|.##.########.##.|.##.########.##.|.##############.|................|................|................',
  fish: '................|................|......##........|....#######....#|..#########...##|.##.########.###|.####.##########|.####.##########|.###########.###|..#########...##|....#######....#|................|................|................|................|................',
  bubbles: '................|..........####..|.........#....#.|.........#.#..#.|.........#....#.|..........####..|...###..........|..#...#.........|..#.#.#.........|..#...#.........|...###....##....|.........#..#...|.........#..#...|..........##....|................|................',
  jelly: '.....######.....|...##########...|..##..########..|.##..#########..|.##############.|.##############.|.#.##.####.##.#.|...#..#..#..#...|...#..#..#..#...|..#..#..#..#....|..#..#..#..#....|...#..#..#..#...|...#..#..#..#...|................|................|................',
  crown: '................|................|................|.#.....##.....#.|.##...####...##.|.###.######.###.|.##############.|.##############.|.###.##..##.###.|.##############.|.##############.|................|.##############.|................|................|................',
  octo: '................|.....######.....|....########....|...##########...|...##.####.##...|...##.####.##...|...##########...|....########....|..############..|.##.#..##..#.##.|##..#..##..#..##|#..##..##..##..#|................|................|................|................',
  shell: '......####......|....##.##.##....|...###.##.###...|..#.##.##.##.#..|.##.##.##.##.##.|.##.##.##.##.##.|.##.##.##.##.##.|..#.##.##.##.#..|...#.#.##.#.#...|....##.##.##....|.....#.##.#.....|...##########...|....########....|................|................|................',
  crab: '................|.#.#........#.#.|.###........###.|..#..........#..|..#..#....#..#..|...#.#....#.#...|...##########...|..############..|..############..|...##########...|..#.#.#..#.#.#..|.#..#.#..#.#..#.|................|................|................|................',
  capsule: '................|.....######.....|...##########...|..##..########..|..#..#########..|.##############.|.##############.|................|.##############.|.##############.|..############..|..############..|...##########...|.....######.....|................|................',
};
MEDAL_PX.none = '';   // a plain coin (the month medals carry their number)
const ACH_PX = { c: 'eel', s: 'star', p: 'pearl', l: 'chest', d: 'fish', k: 'bubbles', cal: 'jelly', rk: 'crown', face: 'octo', rar: 'shell', stamp: 'crab', gacha: 'capsule' };
// (2026-12-09 ユーザー「円のドットが荒く見えるので、昔のアンチエイリアス（薄い色を入れる）で」「泡をモチーフに」) the coin is a bubble: an
// outline, a tinted rim and a pale inside, a curved shine at the top left with a glint, and a faint reflection at the bottom right.
// Each dot is sampled 5 × 5 times: a dot the edge only partly covers gets its colour at that share (in quarters), the old hand-made
// anti-aliasing of pixel art — the circle stays dots but no longer looks jagged. The creature stays crisp on top.
const medalArt = (() => {
  const N = 28, C = 14, S = 5;
  const zone = (x, y) => {   // which body part a point is in ('' = outside) and which shine is painted over it
    const r = Math.hypot(x - C, y - C); if (r > 13.25) return ['', '']; if (r > 12.05) return ['mo', ''];
    const a = Math.atan2(y - C, x - C) * 180 / Math.PI, body = r > 10.6 ? 'mr' : 'mf';
    if (Math.hypot(x - 8.6, y - 8.4) < 1.35 || (r > 9.1 && r < 10.7 && a > -168 && a < -104)) return [body, 'mh'];
    if (r > 9.3 && r < 10.5 && a > 22 && a < 68) return [body, 'ml'];
    return [body, ''];
  };
  const out = {};   // class + opacity → path
  const add = (k, o, x, y) => { const key = k + ':' + o; out[key] = (out[key] || '') + `M${x} ${y}h1v1h-1z`; };
  const q = v => Math.round(v * 4) / 4, U = 1 / (S * S);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const cov = {}, sh = {}; let tot = 0;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const [z, h] = zone(x + (i + .5) / S, y + (j + .5) / S); if (z) { cov[z] = (cov[z] || 0) + U; tot += U; } if (h) sh[h] = (sh[h] || 0) + U; }
    if (q(tot) === 0) continue;
    const ks = Object.keys(cov).sort((m, n) => cov[n] - cov[m]);
    add(ks[0], q(tot), x, y);   // the main colour, as much as the dot is covered (the edge fades into the card)
    ks.slice(1).forEach(k => { const o = q(cov[k] / tot); if (o > 0) add(k, Math.min(1, o), x, y); });   // the others mixed in
    Object.keys(sh).forEach(k => { const o = q(sh[k]); if (o > 0) add(k, o, x, y); });   // the shines, over a dot that is always filled
  }
  const ORDER = ['mo', 'mr', 'mf', 'ml', 'mh'];
  const base = Object.keys(out).sort((m, n) => ORDER.indexOf(m.split(':')[0]) - ORDER.indexOf(n.split(':')[0]) || (+n.split(':')[1]) - (+m.split(':')[1]))
    .map(key => { const [k, o] = key.split(':'); return `<path class="${k}"${+o < 1 ? ` opacity="${o}"` : ''} d="${out[key]}"/>`; }).join('');
  const cache = {};
  return k => cache[k] || (cache[k] = (() => { let ic = ''; (k in MEDAL_PX ? MEDAL_PX[k] : MEDAL_PX.star).split('|').forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === '#') ic += `M${x + 6} ${y + 6}h1v1h-1z`; });
    return `<svg class="pxm" viewBox="0 0 28 28" shape-rendering="crispEdges" aria-hidden="true">${base}<path class="mi" d="${ic}"/></svg>`; })());
})();
// the same creatures as small one-colour marks (the achievement tabs, the records)
const seaIc = k => pxSvg((MEDAL_PX[k] || MEDAL_PX.star).split('|'));
const ACH_TAB_IC = { c: 'eel', s: 'star', l: 'chest', d: 'fish', k: 'bubbles', coll: 'octo' };
/* (2026-12-09 ユーザー「ポータルのミッションの作り直しみたいな、洗練されたUIに（あくまでもドット絵ベースで）」) the panels' common parts:
   a heading = a pixel tile in the panel's colour with its sea creature + the title + a count chip; and a ring of dots for "n of m"
   (the edge dots partly coloured, like the medals). */
const ACH_COL = { c: '#ec7a4a', s: '#e0a21a', l: '#c27a3a', d: '#2d8fd0', k: '#20a8bf', coll: '#9a6ff0' };
const phd = (ic, title, o = {}) => `<div class="phd" style="--pc:${o.col || '#ec7a4a'}"><i class="ptile" aria-hidden="true">${ic}</i><b class="pht">${esc(title)}</b>${o.sub ? `<span class="phs">${esc(o.sub)}</span>` : ''}${o.chip != null ? `<span class="pchip num">${o.chip}</span>` : ''}${o.end || ''}</div>`;
// a pixel box (the plates' nine-slice) in a colour: its face that colour mixed into the card, its outline the colour itself
const tintBox = (() => { const memo = {}; return (c, k) => { const b = document.body, card = getComputedStyle(b).getPropertyValue('--card').trim() || '#fff', night = b.dataset.aq === 'night', key = c + k + card + night;
  if (!memo[key]) { const P = toRGB(c); memo[key] = pxBoxSvg(rgbS(mixRGB(P, toRGB(card), night ? Math.max(k, .9) : k)), rgbS(mixRGB(P, night ? [255, 255, 255] : [0, 0, 0], night ? .15 : .1)), night ? .1 : .5).replace(/"/g, "'"); } return memo[key]; }; })();   // (single quotes: it goes into style attributes)
const pxRing = (f, N = 32) => {
  const C = N / 2, R1 = C - 4.3, R2 = C - .7, S = 4, U = 1 / (S * S), q = v => Math.round(v * 4) / 4, out = { rv: {}, rb: {} };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let on = 0, off = 0;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const dx = x + (i + .5) / S - C, dy = y + (j + .5) / S - C, r = Math.hypot(dx, dy); if (r < R1 || r > R2) continue; if ((Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1 < f) on++; else off++; }
    const o = q((on + off) * U); if (!o) continue; const k = on >= off ? 'rv' : 'rb'; out[k][o] = (out[k][o] || '') + `M${x} ${y}h1v1h-1z`;
  }
  return `<svg class="pxr" viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges" aria-hidden="true">${['rb', 'rv'].map(k => Object.keys(out[k]).map(o => `<path class="${k}"${+o < 1 ? ` opacity="${o}"` : ''} d="${out[k][o]}"/>`).join('')).join('')}</svg>`;
};
const medal = (a, big) => `<span class="medal t${Math.min(3, a.tier)}${a.done ? ' done' : ' lock'}${big ? ' big' : ''}">${medalArt(ACH_PX[a.ic])}</span>`;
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
// the achievements: tabs by kind (stages / ★ / LEVEL / daily / streak), like まいにち数独's — in each, the ones ready to claim
// first (a claim button; the coins fly to the counter), then "almost there" (the nearest not yet done, highlighted), then the rest
let achTab = null;
function openAch(tab) {
  const A0 = achList();
  if (tab) achTab = tab;
  if (!achTab) { const p = A0.find(a => owed(a) > 0); achTab = p ? ACH_GROUPS.find(g => g[1].includes(p.g))[0] : 'c'; }
  // (2026-12-09 ユーザー「ポータルのミッションの作り直しみたいな、洗練されたUIに」) the missions' shape in dots: PC — a side pane (the eel,
  // the title, the kinds as a list with their bars, the coins waiting) beside the chosen kind's band (its tile, its medals in a row, the
  // coins it gives, a ring of dots) over cards of one size; phones — the same parts stacked, the kinds as a row of tiles
  const av = window.NobiSkins ? `<img class="axav" src="${NobiSkins.thumb(skinId())}" alt="">` : '';
  openModal(`<div class="axw"><aside class="axside"><div class="axhd">${av}<div class="axht"><small>${esc(t('title'))}</small><h3>${esc(t('a.title'))}</h3></div><span class="axcnt num" id="achCnt"></span></div>
      <div class="axtabs" id="achTabs" role="tablist"></div><div class="axwt" id="achWait"></div></aside>
    <section class="axmain"><div class="axhero" id="achHero"></div><div class="axbody" id="achBody"></div></section></div>`, 'ach axm');
  const md = $('#modal'); md.style.setProperty('--bx-gold', tintBox('#e8b53a', .8)); md.style.setProperty('--bx-soon', tintBox('#ec7a4a', .88));
  const draw = () => {
    const A = achList(), pend = A.filter(a => owed(a) > 0), G = ACH_GROUPS.find(g => g[0] === achTab)[1], mine = A.filter(a => G.includes(a.g)), col = ACH_COL[achTab];
    $('#achCnt').innerHTML = `${A.filter(a => a.done).length}<small>/${A.length}</small>`;
    $('#achTabs').innerHTML = ACH_GROUPS.map(([k, gs]) => { const n = A.filter(a => gs.includes(a.g)), d = n.filter(a => a.done).length, dot = n.some(a => owed(a) > 0);
      return `<button type="button" role="tab" data-k="${k}" class="axtab${k === achTab ? ' on' : ''}" style="--pc:${ACH_COL[k]};--bxt:${tintBox(ACH_COL[k], .84)}" aria-selected="${k === achTab}" title="${esc(t('at.' + k))}" aria-label="${esc(t('at.' + k))}"><i class="ptile">${seaIc(ACH_TAB_IC[k])}</i><span class="axtl"><b>${esc(t('at.' + k))}</b><span class="axtb"><span class="abar"><i style="width:${(d / n.length * 100).toFixed(1)}%"></i></span><small class="num">${d}/${n.length}</small></span></span>${dot ? '<i class="dot"></i>' : ''}</button>`; }).join('');
    const sum = pend.reduce((s2, a) => s2 + owed(a), 0);
    $('#achWait').innerHTML = `<button type="button" class="axwait${pend.length ? ' on' : ''}" id="achAll"${pend.length ? '' : ' disabled'}>${COIN}<span><small>${esc(t('a.wait'))}</small><b class="num">+${fmtN(sum)}</b></span>${pend.length ? `<em>${esc(t('a.claimAll'))}</em>` : ''}</button>${coinPill()}`;
    const d = mine.filter(a => a.done).length, coins = mine.reduce((s2, a) => s2 + a.coins, 0);
    $('#achHero').innerHTML = `<div class="axband" style="--pc:${col};--bxt:${tintBox(col, .86)}"><i class="ptile big">${seaIc(ACH_TAB_IC[achTab])}</i><div class="axbt"><b>${esc(t('at.' + achTab))}</b>
        <span class="axdots">${mine.map(a => `<i class="t${Math.min(3, a.tier)}${a.done ? ' on' : ''}"></i>`).join('')}</span><span class="axsum">${COIN}<b class="num">${fmtN(coins)}</b></span></div>
        <span class="axring">${pxRing(d / mine.length)}<b class="num">${d}<small>/${mine.length}</small></b></span></div>`;
    const soon = mine.filter(a => !a.done).sort((x, y) => y.v / y.n - x.v / x.n)[0];
    const order = mine.slice().sort((x, y) => (r => r(y) - r(x))(a => owed(a) > 0 ? 3 : a === soon ? 2 : !a.done ? 1 : 0));
    const cell = a => { const ready = owed(a) > 0, got = a.done && DB.claim[a.id];
      return `<div class="axc${a.done ? ' done' : ' lock'}${ready ? ' ready' : ''}${got ? ' got' : ''}${a === soon ? ' soon' : ''}">${a === soon ? `<em class="axsoon">${esc(t('a.soon'))}</em>` : ''}${got ? `<i class="axgot" title="${esc(t('a.got'))}">${pxSvg(PXI.check)}</i>` : ''}
        <span class="axmd">${medal(a, true)}</span><b class="axn">${esc(achName(a))}</b>
        <span class="axp">${a.done ? '' : `<span class="abar"><i style="width:${Math.max(2, a.v / a.n * 100).toFixed(1)}%"></i></span><small class="num">${a.v}/${a.n}</small>`}</span>
        ${ready ? `<button type="button" class="btn go sm aclaim" data-claim="${a.id}">${COIN}<span>${esc(t('a.claim'))}</span><b class="num">+${fmtN(a.coins)}</b></button>` : `<span class="axrw${got ? ' got' : ''}">${got ? esc(t('a.got')) : `${COIN}<b class="num">${fmtN(a.coins)}</b>`}</span>`}</div>`; };
    const sc = $('#achBody').scrollTop;
    $('#achBody').innerHTML = `<div class="axgrid">${order.map(cell).join('')}</div><p class="anote">${esc(t('a.coinNote'))}</p>`;
    $('#achBody').scrollTop = sc;
    $$('#achTabs button').forEach(b => b.onclick = () => { if (achTab === b.dataset.k) return; achTab = b.dataset.k; if (SND.tap) SND.tap(); draw(); $('#achBody').scrollTop = 0; });
    $$('#achBody [data-claim]').forEach(b => b.onclick = () => { claimAch([b.dataset.claim], b); draw(); renderProfile(); });
    const all = $('#achAll'); if (all && pend.length) all.onclick = () => { claimAch(achList().filter(a => owed(a) > 0).map(a => a.id), all); draw(); renderProfile(); };
  };
  draw();
}
// ---- the profile card: who, how far, and the shortcuts
const LINE_AV = '<svg viewBox="0 0 64 64"><defs><linearGradient id="pavg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--acc)"/><stop offset="1" stop-color="var(--acc2)"/></linearGradient></defs><rect width="64" height="64" rx="18" fill="url(#pavg)"/><path d="M12 44C17 18 29 16 33 31S49 49 53 21" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="12" cy="44" r="4.5" fill="#fff"/><circle cx="53" cy="21" r="4.5" fill="#fff"/></svg>';
// no character from the shared book yet: the Nyoro you play, as the icon
const nyAv = () => window.NobiSkins ? `<img class="npav" src="${NobiSkins.thumb(skinId())}" alt="">` : LINE_AV;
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
  el.innerHTML = `<button type="button" class="pav" id="pAv" aria-label="${esc(t('zk.title'))}">${M ? M.avatarHtml() : nyAv()}</button>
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
  if (ON && ON.available && DB.name) ON.mine('nobi/s', 's', false).then(m => { const e = $('#pRank'); if (e && m) { e.textContent = '#' + m.rank; if (!DB.bestRank || m.rank < DB.bestRank) { DB.bestRank = m.rank; save(); achDot(); } } }).catch(() => {});
}
// ---- today's puzzles: the three on the left with today's ranking and "almost there"; the month's calendar on the right
let calMonth = null;
function monthCal() {
  const now = new Date(); if (!calMonth) calMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const y = calMonth.getFullYear(), m = calMonth.getMonth(), first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(), lead = first.getDay();
  const loc = LANG === 'zh-TW' ? 'zh-TW' : LANG, wk = [...Array(7)].map((_, i) => new Intl.DateTimeFormat(loc, { weekday: 'narrow' }).format(new Date(2026, 10, 1 + i)));   // 2026-11-01 is a Sunday
  const title = new Intl.DateTimeFormat(loc, { year: 'numeric', month: 'long' }).format(first);
  const nDone = Object.keys(DD.days).filter(k => k.startsWith(ymd(first).slice(0, 7))).length;
  let h = `<div class="mch2">${phd(pxSvg(PXI.cal), title, { col: '#20a8bf', chip: nDone ? `${nDone}<small>${esc(t('m.dayU'))}</small>` : null, end: `<span class="mnav"><button class="mnb" id="calPrev" type="button" aria-label="prev">${pxSvg(PXI.back)}</button><button class="mnb nx" id="calNext" type="button" aria-label="next"${y === now.getFullYear() && m === now.getMonth() ? ' disabled' : ''}>${pxSvg(PXI.back)}</button></span>` })}</div><div class="mcal">`;
  h += wk.map((w, i) => `<span class="wd${i === 0 ? ' sun' : i === 6 ? ' sat' : ''}">${esc(w)}</span>`).join('');
  for (let i = 0; i < lead; i++) h += '<span class="dd blank"></span>';
  for (let d = 1; d <= days; d++) { const k = ymd(new Date(y, m, d)), r = DD.days[k] || {}, n = Object.keys(r).length, fut = new Date(y, m, d) > now;
    h += `<span class="dd${k === today() ? ' td' : ''}${fut ? ' fut' : ''}${n === 3 ? ' all' : ''}"><em>${d}</em><span class="ddots">${['e', 'm', 'h'].map(x => `<i class="${r[x] ? 'on' : ''}"></i>`).join('')}</span></span>`; }
  // この月の実績 (まいにち数独's row): 3 days / 7 days / the whole month in a row; the colour = the level kept up (bronze かんたん · silver ふつう · gold むずかしい)
  const mm = M && M.monthMedals ? M.monthMedals(ymd(first).slice(0, 7)) : null;
  const med = mm ? `<div class="mmed"><b>${esc(t('m.title'))}</b><div>${[['3', '3'], ['7', '7'], ['all', String(days)]].map(([k, n]) => `<span class="mm${mm[k] ? ' on t' + mm[k] : ''}" title="${esc(t('m.' + k))}"><span class="mmc medal t${Math.max(0, (mm[k] || 1) - 1)}${mm[k] ? ' done' : ' lock'}">${medalArt('none')}<i>${n}</i></span><small>${esc(t('m.' + k + 's'))}</small></span>`).join('')}</div></div>` : '';
  return h + `</div>${med}<p class="mnote">${esc(t('cal.note'))}</p>`;
}
function renderDailyTab() {
  const d = today(), r0 = DD.days[d] || {}, tiers = ['e', 'm', 'h'];
  const live = DD.last && (DD.last === d || DD.last === ymd(new Date(Date.now() - 864e5))), stk = live ? DD.streak || 0 : 0;
  const dateL = new Intl.DateTimeFormat(LANG === 'zh-TW' ? 'zh-TW' : LANG, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' }).format(new Date());
  $('#dailyP').innerHTML = `<div class="dcols"><div class="card dmain">
      <div class="dtop">${phd(seaIc('fish'), t('d.title'), { col: '#ec7a4a', end: `<button type="button" class="drkb" id="dRkB" aria-label="${esc(t('d.todayRank'))}" title="${esc(t('d.todayRank'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="6" width="6" height="15" rx="1.5" fill="#ffcd4d"/><rect x="2.5" y="11" width="6" height="10" rx="1.5" fill="#c9d3e0"/><rect x="15.5" y="13" width="6" height="8" rx="1.5" fill="#e09a62"/></svg><span>${esc(t('rk.title'))}</span></button>` })}</div>
      <div class="dsub"><b>${esc(dateL)}</b><span class="dchip">${stk ? `<span class="flame sm"></span>${esc(t('d.streak', { n: stk }))}` : `<span class="flame sm"></span>${esc(t('d.start'))}`}</span></div>
      <div class="dcards">${tiers.map((k, i) => { const r = r0[k]; return `<div class="dcw">${r && window.ShareCard ? `<button type="button" class="dshr" data-k="${k}" aria-label="${esc((ShareCard.TX[LANG] || ShareCard.TX.en).btn)}" title="${esc((ShareCard.TX[LANG] || ShareCard.TX.en).btn)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/></svg></button>` : ''}<button class="dcard${r ? ' ok' : ''} t${i}" data-k="${k}" style="--i:${i}"><span class="dart"><canvas></canvas>${r ? '<span class="dchk">✓</span>' : ''}${(v => v ? `<span class="dvr" title="${esc(t('rule.' + v.r))}"><i class="ric r${v.r}">${RULE_IC[v.r]}</i><b>${esc(t('rule.' + v.r))}</b></span>` : '')(dvRule(d, k))}</span>
        <span class="dlab">${esc(t('d.' + k))}</span><span class="ddots">${[0, 1, 2].map(j => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</span><span class="dval">${r ? fmt(r.t) : esc(t('d.none'))}</span></button></div>`; }).join('')}</div>
      <div class="drules" id="dRules"></div>
    </div><div class="card dcalc" id="dCal">${monthCal()}</div></div>
    <div class="card dlow"><div class="dsec"><div class="dsech">${phd(seaIc('crown'), t('d.todayRank'), { col: '#e0a21a' })}<span class="segs" id="dRkT">${tiers.map((k, i) => `<button type="button" data-k="${k}" class="${i === 0 ? 'on' : ''}">${esc(t('d.' + k))}</button>`).join('')}</span></div><div id="dRk" class="drk"></div></div>
      <div class="dsec"><div class="dsech">${phd(seaIc('star'), t('a.soon'), { col: '#9a6ff0' })}</div>${soonHtml(3)}</div>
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
  loadDaily().then(() => tiers.forEach((k, i) => idle(() => { const P = dailyP(d, k), cv = $(`#dailyP .dcard[data-k="${k}"] canvas`); if (!P || !cv) return; HB.thumb(cv, P, HB.sceneOf(HE.hashStr(d + k) % 8), { ink: r0[k] ? 1 : 0, pad: 3 });
    rulesOf(P).forEach(x => { (rules[x] = rules[x] || []).push(t('d.' + k)); });
    if (i === 2 || k === 'h') { const el = $('#dRules'); if (el) el.innerHTML = Object.keys(rules).length ? `<h4>${esc(t('d.rules'))}</h4>` + Object.keys(rules).map(x => `<div class="drule"><i class="ric r${x}">${RULE_IC[x]}</i><div><b>${esc(t('rule.' + x))}</b><span>${esc(t('rule.' + x + '.s'))}</span></div><em>${rules[x].map(esc).join(' · ')}</em></div>`).join('') : ''; } }, { timeout: 500 + i * 250 })));
}
async function miniRank(k) {
  const el = $('#dRk'); if (!el) return;
  if (!ON || !ON.available) { el.innerHTML = `<p class="rmsg sm">${esc(t('rk.prep'))}</p>`; return; }
  el.innerHTML = `<p class="rmsg sm">${esc(t('rk.loading'))}</p>`;
  try { const rows = await ON.top(`nobi/d/${today()}/${k}`, 5, 't', true); if ($('#dRk') !== el) return;
    el.innerHTML = rows.length ? `<ol>${rows.map((r, i) => `<li class="${r.uid === ON.uid ? 'me' : ''}"><span class="rk">${i + 1}</span>${M ? M.rankAvatar(r.i) : ''}<span class="rn">${esc(r.n)}</span><b class="num">${fmt(r.t)}</b></li>`).join('')}</ol>` : `<p class="rmsg sm">${esc(t('d.rankNone', { d: t('d.' + k) }))}</p>`; }
  catch (e) { if ($('#dRk') === el) el.innerHTML = `<p class="rmsg sm">${esc(t('rk.err'))}</p>`; }
}
function renderRecords() {
  const tot = totalStars(), cl = Object.keys(DB.st).length, days = Object.keys(DD.days).length, max = nStages() * 3;
  const RC = { star: '#e0a21a', eel: '#ec7a4a', fish: '#2d8fd0', bubbles: '#20a8bf', jelly: '#9a6ff0' };
  const tile = (n, l, ic) => `<div class="rtile card" style="--pc:${RC[ic]}"><i class="ptile">${seaIc(ic)}</i><b class="num">${n}</b><small>${esc(l)}</small></div>`;   // (2026-12-09) the panels' tile for each record   // (2026-12-09) a sea creature for each record, not a ring
  const A = achList();
  $('#recP').innerHTML = `<div class="rtiles">${tile(tot + '<small>/' + max + '</small>', t('r.stars'), 'star')}${tile(cl + '<small>/' + nStages() + '</small>', t('r.cleared'), 'eel')}${tile(days, t('r.days'), 'fish')}${tile(DD.best || DD.streak || 0, t('r.best'), 'bubbles')}${tile(DB.hints, t('r.hints'), 'jelly')}</div>
    <div class="card rbars">${phd(seaIc('star'), t('r.levels'), { col: '#e0a21a' })}<div class="bars">${STAGES.levels.map((L, l) => { const s = starsIn(l); return `<span class="bar${levelOpen(l) ? '' : ' lock'}" title="LEVEL ${l + 1} ★${s}"><i style="height:${(s / (L.s.length * 3) * 100).toFixed(1)}%"></i><em>${l + 1}</em></span>`; }).join('')}</div></div>
    <div class="card rach">${phd(seaIc('shell'), t('a.title'), { col: '#9a6ff0', chip: `${A.filter(a => a.done).length}<small>/${A.length}</small>` })}
      ${pendingAch().length ? `<button type="button" class="claimbar" id="recClaim">${COIN}<span>${esc(t('a.claimN', { n: pendingAch().length }))}</span><b>${esc(t('a.claimAll'))}</b></button>` : ''}
      <div class="rachg">${ACH_GROUPS.map(([k, gs]) => { const L = A.filter(a => gs.includes(a.g)); const dn = L.filter(a => a.done).length; return `<button type="button" class="rach1 r2" data-k="${k}" style="--pc:${ACH_COL[k]}"><i class="ptile">${seaIc(ACH_TAB_IC[k])}</i><span class="rachn"><b>${esc(t('at.' + k))}</b><span class="axtb"><span class="abar"><i style="width:${(dn / L.length * 100).toFixed(1)}%"></i></span><small class="num">${dn}/${L.length}</small></span></span><span class="rachm">${L.map(a => medal(a)).join('')}</span></button>`; }).join('')}</div></div>`;
  $$('#recP .rach1').forEach(b => b.onclick = () => openAch(b.dataset.k));
  const rc = $('#recClaim'); if (rc) rc.onclick = () => { claimAch(pendingAch().map(a => a.id), rc); renderRecords(); renderProfile(); };
}
// the hero's live room: the character fills the next stage by itself, smiles, shrinks back and starts again (silent; it rests after a
// few rounds, and stops when the home is left or the page hidden)
let demoB = null, demoRun = 0, demoLoops = 0;
function startDemo(J, scene) {
  const cv = $('#heroDemo'); if (!cv) return;
  if (!demoB) demoB = HB.create(cv, { mini: true, hero: true, still: true, topGap: () => { const g = $('#heroTag'); return g && g.textContent ? g.offsetTop + g.offsetHeight + 6 : 0; }, theme: scene, sound: null, haptics: () => false, skin: skinId,
    onDone: () => { const id = demoRun; setTimeout(() => { if (id !== demoRun) return; demoB.reset(); setTimeout(() => { if (id === demoRun) demoLoop(id); }, 900); }, 1700); } });
  if (!demoB.ro && window.ResizeObserver) { demoB.ro = new ResizeObserver(() => { try { demoB.resize(); } catch (e) {} }); demoB.ro.observe(cv.closest('.hdemo') || cv); }   // (2026-12-07: the room is laid out again whenever its place changes size — it stayed small on a phone)
  demoB.setTheme(scene || 'sakura'); const hd = cv.closest('.hdemo'); if (hd) { hd.style.setProperty('--hfb', HB.SCENES[scene || 'sakura'].bg);
    // the hero is a tank seen from the side (aqua.js): the room sits on its sand, the water behind it
    if (window.NobiAqua) { const r = hd.getBoundingClientRect(), k = innerWidth >= 1040 ? 4 : 3; if (r.width > 0) hd.style.backgroundImage = `url(${NobiAqua.tank(Math.ceil(r.width / k), Math.ceil(r.height / k))})`; } }
  const id = ++demoRun; demoLoops = 0;
  requestAnimationFrame(() => { demoB.load(HE.parse(J)); setTimeout(() => { if (id === demoRun) demoLoop(id); }, 700); });
}
function demoLoop(id) {
  if (id !== demoRun || !demoB || !demoB.puzzle) return;
  const alive = () => id === demoRun && document.body.dataset.screen === 'home' && !document.hidden;
  if (!alive() || demoLoops++ >= 3) return;
  const P = demoB.puzzle, sol = P.sol || HE.solve(P); if (!sol) return;
  const step = Math.max(70, Math.min(150, 3400 / sol.length));
  let i = 1;
  const tick = () => { if (!alive()) return; if (i >= sol.length) return; const st = demoB.state, h = st.path[st.path.length - 1];
    if (P.warp[sol[i - 1]] === sol[i] && !HE.isAdj(P, sol[i - 1], sol[i])) { i++; return tick(); }
    demoB.go(HE.dirOf(P, h, sol[i]), true); i++; setTimeout(tick, step); };
  tick();
}

// ---------------------------------------------------------------- level (a stage map: the tiles joined by one stroke, inked as far as cleared)
let curLevel = 0;
function openLevel(l) {
  curLevel = l; show('level');
  const L = STAGES.levels[l];
  $('#lvTitle').innerHTML = `<small><span>LEVEL ${l + 1}</span><span class="lvx"> · ${clearedIn(l)}/${L.s.length} · ★ ${starsIn(l)}/${L.s.length * 3}</span></small><b>${esc(t('lv.' + (l + 1)))}</b>`;
  let nextS = L.s.findIndex((_, s) => !rec(l, s));
  // (2026-12-07 ユーザー「ステージ一覧：レイアウトを改善してほしい」) PC: the chapter's own panel at the left — how far along, the stars, what its
  // rules ask, and つづきから for the next stage; the stages are a 6 × 5 board beside it (phones keep the short bar)
  { const c = clearedIn(l), n = L.s.length, grp = grpOf(L), rs = L.r ? [...L.r] : [];
    $('#lvInfo').innerHTML = `<div class="lvtags">${rs.map(x => `<span class="rtag r${x}">${RULE_IC[x]}${esc(t('rule.' + x))}</span>`).join('')}</div>
      <div class="lvsd"><div class="lvsd-pg"><span class="lvpb"><i style="width:${(c / n * 100).toFixed(1)}%"></i></span><b class="num">${c}/${n}</b></div>
        <div class="lvsd-st"><span>★</span><b class="num">${starsIn(l)}</b><small class="num">/${n * 3}</small></div>
        <div class="lvsd-rs">${rs.length ? rs.map(x => `<p><i class="ric r${x}">${RULE_IC[x]}</i><span><b>${esc(t('rule.' + x))}</b><small>${esc(t('rule.' + x + '.s'))}</small></span></p>`).join('') : `<p><span><b>${esc(grpName(grp))}</b><small>${esc(t('g.' + (grp === 'x' ? 'x' : 'p') + '.s'))}</small></span></p>`}</div>
        ${nextS >= 0 ? `<button type="button" class="btn go" id="lvGo">${esc(t('h.cont'))} <span class="arw">▶</span><small class="num">STAGE ${nextS + 1}</small></button>` : ''}</div>`;
    const go = $('#lvGo'); if (go) go.onclick = () => play(l, nextS); }
  const g = $('#stGrid'); g.innerHTML = L.s.map((J, s) => { const r = rec(l, s), open = stageOpen(l, s);
    return `<button class="stt${r ? ' done' : ''}${open ? '' : ' lock'}${s === nextS ? ' next' : ''}" data-s="${s}" style="--i:${s}"><canvas></canvas><span class="sno">${s + 1}</span><span class="sst">${r ? '★'.repeat(r.s) + '<em>' + '★'.repeat(3 - r.s) + '</em>' : ''}</span>${r && r.t ? `<span class="stm">${fmt(r.t)}</span>` : ''}</button>`; }).join('');
  $$('#stGrid .stt').forEach(b => { b.onclick = () => { const s = +b.dataset.s; if (!stageOpen(l, s)) { toastHome(t('h.slock'), b); return; } play(l, s); }; });
  snake();
  requestAnimationFrame(() => { $$('#stGrid .stt').forEach(b => { const s = +b.dataset.s; HB.thumb(b.querySelector('canvas'), HE.parse(L.s[s]), sceneOfLv(l), { ink: rec(l, s) ? 1 : 0, pad: 0 }); }); drawMap(l); toNext(); });
}
// rows snake (left→right, then right→left) so the stroke through the tiles runs along a row and turns down at its end, instead of
// cutting back across the map; the reading order (the numbers, the tab order) stays 1, 2, 3 …
function snake() {
  const g = $('#stGrid'); if (!g) return; const tiles = $$('#stGrid .stt'); if (!tiles.length) return;
  const cols = Math.max(1, getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length);
  // (2026-12-06 Fable) plain reading order — 1 2 3 / 4 5 6. The rows used to snake for a path that no longer shows; 6 5 4 read as a mistake.
  tiles.forEach(b => { b.style.gridRow = b.style.gridColumn = ''; }); void cols;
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


// ---------------------------------------------------------------- play
let board = null, G = null;   // G: { mode: 'stage'|'daily', l, s, tier, P, t0, acc, running, hints, dead, undos }
let timerI = 0;
// the character worn (a skin of this game, meta.js) — the board, the thumbnails and the hero all draw it
const skinId = () => { const I = M && M.skinNow ? M.skinNow() : null; return I && I.id ? I.id : (window.NobiSkins ? NobiSkins.starters[0] : ''); };
const BLOCK_MSG = { arrowOut: 'g.bArrow', arrowIn: 'g.bArrow', str: 'g.bStr', turn: 'g.bTurn', zone: 'g.bZone', food: 'g.bFood', goal: 'g.bGoal', tun: 'g.bTun', rock: 'g.bRock' };
function ensureBoard() {
  if (board) return board;
  board = HB.create($('#board'), {
    theme: 'sakura', sound: SND, haptics: () => DB.vib, skin: skinId,
    // the room's label over the board's top-left: its bottom edge (the room stays below it)
    // (a phone held sideways: the label is a column at the board's left and the room is laid out to its right — leftGap)
    topGap: () => { const e = $('#pPal'); return sideways() || !e || e.parentNode !== $('#pBoardWrap') ? 0 : e && e.childElementCount && e.offsetHeight ? e.offsetTop + e.offsetHeight + 4 : 0; },
    leftGap: () => { const e = $('#pPal'); return sideways() && e && e.parentNode === $('#pBoardWrap') && e && e.childElementCount && e.offsetWidth ? e.offsetLeft + e.offsetWidth + 6 : 0; },
    onStart: () => { if (G && !G.running && !G.done) startTimer(); hideTip(); },
    onMove: (st, ev) => { if (!G) return;
      if (ev.type === 'block') { const k = BLOCK_MSG[ev.why]; if (k) tip(t(k), 2200); return; }
      if (ev.type === 'back' || ev.type === 'reset') { G.undos++; $('#cUndo').classList.remove('pulse'); }
      if (ev.type === 'line') { $('#cUndo').classList.remove('pulse'); hideTip(); }
      saveCur(); updCtl(); },
    onDead: () => { if (!G) return; G.dead++; tip(t('g.dead')); $('#cUndo').classList.add('pulse'); },
    onDone: () => { if (G && board && board.puzzle === G.bp) cleared(); },
    onLayout: () => playLayout(),
    maxCell: () => widePlay() ? (innerWidth / innerHeight < 1.2 ? 400 : 224) : 144,   /* (2026-12-06 ユーザー「PCもスマホも盤面は大きく」: a wide window's small room grows to 224 px a cell) */   /* (review 5: a tall window — the room fills the height, no cap) */   // (review 4: a tall window's small room fills its row's width)
  });
  return board;
}
// the clock runs from the moment the puzzle opens (as in ひとふでライン): it stops while the page is hidden, on the pause button, and
// holds while a card (#mw, e.g. a new rule's) is over the board
function startTimer() { if (!G) return; G.running = true; G.held = false; G.t0 = performance.now(); clearInterval(timerI); timerI = setInterval(tick, 100); tick(); }
function stopTimer() { if (G && G.running) { G.acc += performance.now() - G.t0; G.running = false; } if (G) G.held = false; clearInterval(timerI); timerI = 0; }
const elapsed = () => G ? G.acc + (G.running ? performance.now() - G.t0 : 0) + (G.pen || 0) : 0;
function tick() {
  if (G && !G.done && document.body.dataset.screen === 'play') { const card = !$('#mw').hidden || !$('#rulesWrap').hidden, now = performance.now();
    if (card && G.running) { G.acc += now - G.t0; G.running = false; G.held = true; } else if (!card && G.held) { G.held = false; G.running = true; G.t0 = now; } }
  const e = $('#pTime'), ms = elapsed(); if (e) e.textContent = fmt(ms).replace(/\.\d$/, ''); const p = $('#pPar'); if (p && G) p.classList.toggle('over', G.par > 0 && ms > G.par); const mp = $('#pMpar'); if (mp && G) mp.classList.toggle('over', G.par > 0 && ms > G.par); }
document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAuto(); if (!G || G.done) return; if (document.hidden) { if (G.running || G.held) { stopTimer(); G.autoPaused = true; } } else if (G.autoPaused && document.body.dataset.screen === 'play' && !G.paused) { G.autoPaused = false; startTimer(); } });
function updCtl() {
  const st = board && board.state, len = st ? st.path.length : 0;
  $('#cUndo').disabled = len <= 1;
  $('#cReset').disabled = len <= 1;
  $('#hintN').textContent = G && G.mode === 'daily' ? '+15s' : DB.hints;
  $('#cHint').classList.toggle('empty', !(G && G.mode === 'daily') && DB.hints <= 0);
  // how much of the room is filled
  { const mf = $('#pMfill'), P0 = G && G.P; if (mf && P0) mf.textContent = `${len}/${P0.total}`; const mi = $('#pMini'); if (mi && P0) mi.style.setProperty('--pf', (100 * len / P0.total).toFixed(1) + '%'); }   // (2026-12-07 one line: the count alone, no unit)
  const P = G && G.P, f = $('#pFill'); if (f && P) { f.style.setProperty('--f', (len / P.total).toFixed(3)); f.querySelector('b').textContent = t('h.lines', { n: `${len}/${P.total}` }); { const pl = $('#pPal'); if (pl && pl.scrollWidth > pl.clientWidth + 1) f.querySelector('b').textContent = `${len}/${P.total}`; }   /* (a long unit that does not fit: the figures alone) */; }
}
let tipT = 0;
function tip(s, ms = 2600) { const e = $('#pToast'); e.textContent = s; e.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => e.classList.remove('on'), ms); }
function hideTip() { $('#pToast').classList.remove('on'); }
// the room's chip under the bar (its colour swatch and name), the ★★★ target and how much is filled
function showPal(sc) {
  const el = $('#pPal'); if (!el) return;
  const S = HB.SCENES[sc] || HB.SCENES.sakura;
  const rs = G && G.P ? rulesOf(G.P) : [];
  el.innerHTML = `<i style="background:linear-gradient(135deg,${S.rim} 0 50%,${S.floor} 50%)"></i><span class="prm">${esc(t('rm.' + sc))}</span><span class="pfill" id="pFill"><i></i><b class="num"></b></span>${G && G.mode === 'stage' && G.par ? `<b class="ppar" id="pPar" title="${esc(t('c.par'))}" data-over="${esc(t('p.over'))}">★★★ ${fmt(G.par)}</b>` : ''}${rs.length ? `<span class="prl">${rs.map(x => `<button type="button" class="ric r${x}" data-rule="${x}" title="${esc(t('rule.' + x + '.s'))}" aria-label="${esc(t('rule.' + x))}">${RULE_IC[x]}</button>`).join('')}</span>` : ''}`;
  // (2026-12-04 ユーザー「Tips で盤が小さくなるのを避けたい」) the rules of the room are small marks in this one line over the board (the
  // board keeps its size whatever the rules): a tap says the rule in a short line, its first appearance still brings the rule card
  el.querySelectorAll('[data-rule]').forEach(b => { b.onclick = e => { e.stopPropagation(); const x = b.dataset.rule; tip(t('rule.' + x) + ' · ' + t('rule.' + x + '.s'), 3200); }; });
  el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
}
function setupPlay(P, head) {   // (a new stage: the canvas is never left lifted or shrunk from a clear card — put back at once, not eased)
  { const bw = $('#board'); if (bw) { bw.style.transition = 'none'; liftRoom(true); void bw.offsetWidth; bw.style.transition = ''; } }
  show('play'); ensureBoard();
  $('#pLv').textContent = head[0]; $('#pSt').textContent = head[1];
  $('#pLvL').textContent = head[2] || 'LEVEL'; $('#pStL').textContent = head[3] || 'STAGE';
  // (review 3) a word in the number's place (today's difficulty) is set smaller and never runs into the date
  // (2026-12-06 ユーザー「上メニューが大きすぎる」) phones: one slim bar — the stage, the cells filled and the ★★★ time in its middle
  { const mid = $('#pMid'), mp = $('#pMpar'); if (mid) mid.textContent = G.mode === 'daily' ? `${head[2] || ''} · ${head[1]}` : `LV ${head[0]}-${head[1]}`; if (mp) mp.textContent = G.mode === 'stage' && G.par ? '★★★ ' + fmt(G.par) : ''; }
  $('#pLv').classList.toggle('txt', !/^[\d/]+$/.test(String(head[0]))); $('#pSt').classList.toggle('txt', !/^[\d/]+$/.test(String(head[1])));
  // the rule line under the bar
  const r = rulesOf(P);
  $('#pRule').innerHTML = ''; $('#pRule').hidden = true;   // the rules sit in the line over the board (showPal), not above it
  const sc = HB.SCENES[G.scene] ? G.scene : 'sakura'; board.setTheme(sc); $('#play').style.setProperty('--hfb', HB.SCENES[sc].bg); document.body.style.setProperty('--hfb', HB.SCENES[sc].bg);
  G.bp = P; board.setSkin(skinId()); if (SND.setTheme) SND.setTheme(G.pal, G.snd); showPal(sc); placePal(); showNote(P);
  requestAnimationFrame(() => { if (G && G.bp === P) { const st = restoreCur(P); board.load(P, st || undefined); startTimer(); } updCtl(); tick(); });
  $('#pTime').textContent = '0:00';
  $('#cUndo').classList.remove('pulse');
  // a rule seen for the first time: a card that explains it
  const fresh = r.filter(x => !DB.seenRule[x]);
  if (fresh.length) { fresh.forEach(x => { DB.seenRule[x] = 1; }); save(); setTimeout(() => ruleCard(fresh), 350); }
  else if (G.mode === 'stage' && G.l === 0 && G.s === 0 && !widePlay()) setTimeout(() => tip(t('g.first'), 4200), 500);   // (wide: the guide plate says it — review 4: not twice)
}
// a phone held sideways: a tall room is shown lying down (turned a quarter), so its cells stay big (claude/nobiru-quality.md 1b)
const sideways = () => matchMedia('(max-height:500px) and (orientation:landscape)').matches;
// (2026-12-05 ユーザー「PCだと画面がスカスカ」「文字が小さすぎて盤も小さい」) a wide window: one aquarium exhibit — the room as a big tank in
// the middle, the stage's plates (the bar, the room's label, the guide) on the left, the buttons on the right (CSS .pside / #play grid)
const widePlay = () => matchMedia('(min-width:1000px) and (min-height:560px)').matches;
// (2026-12-05 独立レビュー3「揃い・釣り合い」) the wide play screen is laid out from the room's frame: the board gets the middle (between two
// side columns of the same width S, margins M and gaps G), and once the room is drawn its frame's top and bottom set the columns' top and
// bottom (a short room: the columns keep 420 px, centred on it). A tall window: the plates' row over the frame and the button band under it,
// both exactly the frame's width (at least 720 px). A phone: the room's label and the button band take the frame's width.
const PL = { M: 32, G: 32, gap: 12, row: 70, band: 100, minCol: 420, minC: 720 };   // (2026-12-06 Fable: a tall window has the phone's slim bar and icon keys — 72 px each, the room takes the rest)
function frameRect() { if (!board || !board.puzzle) return null; const m = board.metrics, P = board.puzzle, wr = $('#pBoardWrap').getBoundingClientRect(), k = m.cs / 16;
  return { l: wr.left + m.x0 - 7 * k, t: wr.top + m.y0 - 10 * k, w: P.w * m.cs + 14 * k, h: P.h * m.cs + 17 * k, wr }; }   // (the frame's opaque pixels, measured: 7 px of art at the sides and bottom, 10 on top)
function playLayout() {
  const play = $('#play'), wrap = $('#pBoardWrap'), side = $('#pSide'), ctl = $('.pctl'), bar = $('.pbar'), pal = $('#pPal'); if (!play || !wrap) return;
  const wide = widePlay(), tall = wide && innerWidth / innerHeight < 1.2;
  play.classList.toggle('wl', wide); play.classList.toggle('wt', tall); play.classList.toggle('wh', wide && !tall);
  // (review 4) a wide window keeps two columns of the same width: the play bar and the guide on the left, the room's plate and the buttons
  // on the right (#pCol2). A tall window: one row of plates over the frame. A phone: the bar at the top, the label in the board.
  let col2 = $('#pCol2'); if (!col2) { col2 = document.createElement('div'); col2.id = 'pCol2'; col2.className = 'pcol2'; play.appendChild(col2); }
  if (wide && bar.parentNode !== side) side.prepend(bar); else if (!wide && bar.parentNode === side) play.insertBefore(bar, side);
  // (2026-12-06 Fable) wide: ONE plate on the left (the bar, the room's line, the guide — #pSide is the plate) and the three keys on the
  // right, both centred on the room; nothing is stretched, the room takes all the height.
  if (wide && !tall) { if (pal && pal.parentNode !== side) side.prepend(pal); if (ctl.parentNode !== col2) col2.appendChild(ctl); }
  else { if (ctl.parentNode === col2) play.insertBefore(ctl, col2.nextSibling); if (pal) placePal(true); }
  col2.hidden = !(wide && !tall);
  for (const e of [side, ctl, wrap, pal, col2]) { if (e) { e.style.left = e.style.top = e.style.width = e.style.height = e.style.right = e.style.bottom = ''; } }
  if (document.body.dataset.screen !== 'play') return;
  const pr = play.getBoundingClientRect(), vw = document.documentElement.clientWidth;
  if (wide) {
    const narrow = vw < 1200, M = tall ? (narrow ? 16 : PL.M) : 16, Gp = tall ? (narrow ? 16 : PL.G) : (narrow ? 16 : 24), gap = tall ? (narrow ? 16 : PL.gap) : 16;
    play.classList.toggle('wn', narrow && !tall);
    const S = tall ? (narrow ? Math.max(192, Math.round(vw * .18)) : Math.round(Math.min(360, Math.max(260, vw * .2)))) : (narrow ? Math.max(200, Math.round(vw * .2)) : Math.round(Math.min(320, Math.max(248, vw * .19))));
    const row = PL.row, box = tall ? { l: M, r: M, t: gap + row + gap, b: M + PL.band + gap } : { l: M + S + Gp, r: M + S + Gp, t: gap, b: M };
    const want = `${box.l}|${box.r}|${box.t}|${box.b}`;
    if (wrap.dataset.box !== want) { wrap.dataset.box = want; Object.assign(wrap.style, { left: box.l + 'px', right: box.r + 'px', top: box.t + 'px', bottom: box.b + 'px' }); if (board) { board.resize(); return; } }   // (resize → relayout → here again)
    Object.assign(wrap.style, { left: box.l + 'px', right: box.r + 'px', top: box.t + 'px', bottom: box.b + 'px' });
    const F0 = frameRect(); if (!F0) return; const F = Object.assign({}, F0, { t: F0.t - pr.top, l: F0.l - pr.left });
    const nt = $('#pNote');
    if (!tall) {
      // [column | room | column] stay together round the room (a small room does not leave its columns at the window's edges)
      // (review 5「左右の札がほぼ空」) both columns as tall as the fuller one's contents (not the room's whole height), centred on the room
      Object.assign(side.style, { width: S + 'px', height: 'auto' }); Object.assign(col2.style, { width: '72px', height: 'auto' });
      const nt0 = $('#pNote'); if (nt0) nt0.classList.remove('compact', 'fade');
      // the guide: whole words if the plate fits the window, the rule names only if not (a tap tells the rule), a fade if even that is too tall
      const room = pr.height - 16, cy = F.t + F.h / 2, hc = Math.min(col2.scrollHeight, room - 16);
      if (nt0 && side.scrollHeight > room - 16) { nt0.classList.add('compact'); if (side.scrollHeight > room - 16) nt0.classList.add('fade'); }
      const hs = Math.min(side.scrollHeight, room - 16);
      const place = h => { let t = cy - h / 2; if (t < 16) t = 16; if (t + h > room) t = Math.max(16, room - h); return Math.round(t); };
      // (2026-12-06 ユーザー「戻すボタンなんかはアイコン化しても良い」) the keys are a column of three icon squares right beside the room
      const KW = 72, L = Math.max(M, Math.round(F.l - Gp - S)), R = Math.min(vw - M - KW, Math.round(F.l + F.w + Gp));
      Object.assign(side.style, { left: L + 'px', width: S + 'px', top: place(hs) + 'px', height: Math.round(hs) + 'px' });
      Object.assign(col2.style, { left: R + 'px', width: KW + 'px', top: place(hc) + 'px', height: Math.round(hc) + 'px' });
    } else {
      const C = Math.round(F.w), l = Math.round(F.l);   // (the row and the band take the frame's edges exactly)
      side.classList.remove('two');
      Object.assign(side.style, { left: l + 'px', width: C + 'px', top: Math.round(F.t - gap - row) + 'px', height: row + 'px' });
      Object.assign(ctl.style, { left: l + 'px', width: C + 'px', top: Math.round(F.t + F.h + gap) + 'px', height: PL.band + 'px' });
    }
    // the guide: whole words if they fit, the rule names only if not (a tap tells the rule), and a fade if even that does not fit
    if (nt && tall) { nt.classList.remove('compact', 'fade'); if (nt.scrollHeight > nt.clientHeight + 2) nt.classList.add('compact'); if (nt.scrollHeight > nt.clientHeight + 2) nt.classList.add('fade'); }
    if (G && (G.settle || 0) < 2) { G.settle = (G.settle || 0) + 1; clearTimeout(playLayout.s); playLayout.s = setTimeout(() => { fitTitle(); playLayout(); }, 350); }
  } else if (!sideways()) {
    delete wrap.dataset.box; const F = frameRect(); if (!F) return;
    if (pal && pal.parentNode === wrap) Object.assign(pal.style, { left: Math.round(F.l - F.wr.left) + 'px', right: 'auto', width: Math.round(F.w) + 'px' });   // (right: auto — in Arabic the label's inset-inline-start is its right edge)
    if (ctl) ctl.style.width = Math.round(F.w) + 'px';
  }
}
addEventListener('resize', () => { clearTimeout(playLayout.t); playLayout.t = setTimeout(playLayout, 140); });
// the header grows when its pixel font arrives: lay the play screen out again then
if (window.ResizeObserver) addEventListener('DOMContentLoaded', () => { const tp = document.querySelector('header.top'); if (tp) new ResizeObserver(() => { if (document.body.dataset.screen === 'play') { clearTimeout(playLayout.t); playLayout.t = setTimeout(playLayout, 60); } }).observe(tp); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fitTitle(); if (document.body.dataset.screen === 'play') playLayout(); });
// (2026-12-05 ユーザー「一時停止中は背景がぼかされたような感じで一時停止中と表示が出るように」) the room and the plates are blurred and dimmed
// (the room cannot be read while the clock is stopped), the shared header stays sharp and works; a pixel plate in the middle
function pauseOn() { if (!G || G.done || G.paused) return; G.paused = true; stopTimer(); hideTip(); const ov = $('#pauseOv'); ov.hidden = false; { const sc = ov.querySelector('.cscene'); if (sc) aqScene(sc, 'pause'); } document.body.classList.add('paused'); requestAnimationFrame(() => { const b = $('#pauseGo'); if (b) b.focus({ preventScroll: true }); }); }
function pauseOff(resume) { const ov = $('#pauseOv'); if (ov) ov.hidden = true; document.body.classList.remove('paused'); if (!G || !G.paused) return; G.paused = false; if (resume && !G.wait && document.body.dataset.screen === 'play') startTimer(); }
/* (2026-12-06 ユーザー「CLEAR!が殺風景すぎる」「一時停止中も文字だけじゃなくてビジュアルに」) a little pixel aquarium for the clear and the
   pause: 96×48 art pixels at a whole multiple (image-rendering: pixelated), ひる / よる colours. clear: Anagon (the eel worn) rises
   high out of its burrow and smiles, bubbles and sparkles; pause: the lights are down, it sleeps in the sand with Zzz bubbles. */
/* (2026-12-06 ユーザー「クリアをフォント丸出しにしたくないのでデザインしてほしい」) the clear's title and the LEVEL heading as a drawn pixel logo:
   letters of two-dot strokes, each one lit at the top and shaded at the bottom, a one-dot outline, a drop shadow, a wave under the
   word, bubbles and glints round it; ひる・よる colours; shown at a whole multiple of its dots. */
const PXF = {
  A: '.####.|##..##|##..##|######|##..##|##..##|##..##', B: '#####.|##..##|##..##|#####.|##..##|##..##|#####.', C: '.####.|##..##|##....|##....|##....|##..##|.####.',
  D: '#####.|##..##|##..##|##..##|##..##|##..##|#####.', E: '######|##....|##....|#####.|##....|##....|######', F: '######|##....|##....|#####.|##....|##....|##....',
  G: '.####.|##..##|##....|##.###|##..##|##..##|.#####', H: '##..##|##..##|##..##|######|##..##|##..##|##..##', I: '####|.##.|.##.|.##.|.##.|.##.|####',
  K: '##..##|##.##.|####..|###...|####..|##.##.|##..##', L: '##....|##....|##....|##....|##....|##....|######', M: '##...##|###.###|#######|##.#.##|##...##|##...##|##...##',
  N: '##..##|###.##|######|##.###|##..##|##..##|##..##', O: '.####.|##..##|##..##|##..##|##..##|##..##|.####.', P: '#####.|##..##|##..##|#####.|##....|##....|##....',
  R: '#####.|##..##|##..##|#####.|##.##.|##..##|##..##', S: '.####.|##..##|##....|.####.|....##|##..##|.####.', T: '######|..##..|..##..|..##..|..##..|..##..|..##..',
  U: '##..##|##..##|##..##|##..##|##..##|##..##|.####.', V: '##..##|##..##|##..##|##..##|##..##|.####.|..##..', Y: '##..##|##..##|.####.|..##..|..##..|..##..|..##..',
  '0': '.####.|##..##|##.###|######|###.##|##..##|.####.', '1': '..##..|.###..|..##..|..##..|..##..|..##..|.####.', '2': '.####.|##..##|....##|..###.|.##...|##....|######',
  '3': '#####.|....##|....##|.####.|....##|....##|#####.', '4': '...##.|..###.|.####.|##.##.|######|...##.|...##.', '5': '######|##....|#####.|....##|....##|##..##|.####.',
  '6': '.####.|##....|##....|#####.|##..##|##..##|.####.', '7': '######|....##|...##.|..##..|..##..|..##..|..##..', '8': '.####.|##..##|##..##|.####.|##..##|##..##|.####.',
  '9': '.####.|##..##|##..##|.#####|....##|....##|.####.', '!': '##|##|##|##|##|..|##', ' ': '...'
};
function pxLogo(text, maxW, maxK) {
  const night = document.body.dataset.aq === 'night', T = String(text).toUpperCase(), G = [...T].map(c => (PXF[c] || PXF[' ']).split('|'));
  const pad = 4, gh = 7, tw = G.reduce((a, g) => a + g[0].length + 1, -1), W = tw + pad * 2, H = gh + pad * 2 + 4;
  const pal = night ? { hi: '#fff8d6', fill: '#ffd24d', low: '#f39a1e', ol: '#1a2440', sh: '#05080f', wave: '#6fd6ff', bub: '#bdf2ff', glint: '#ffffff', spark: '#ffffff' }
    : { hi: '#fff1d0', fill: '#ff9e45', low: '#e0582a', ol: '#4a2410', sh: '#c9a77a', wave: '#2a9fd0', bub: '#6cc8ea', glint: '#fff6b0', spark: '#f2a51c' };
  const m = new Uint8Array(W * H); let x0 = pad;   /* 1 = letter */
  G.forEach(g => { g.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') m[(pad + y) * W + x0 + x] = 1; })); x0 += g[0].length + 1; });
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); const put = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
  const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x] === 1;
  const out0 = new Uint8Array(W * H), st = [];   /* the outside: blank dots joined to the edge (a letter's holes are not outside) */
  for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
  while (st.length) { const i = st.pop(); if (out0[i] || m[i]) continue; out0[i] = 1; const x = i % W, y = i / W | 0; if (x > 0) st.push(i - 1); if (x < W - 1) st.push(i + 1); if (y > 0) st.push(i - W); if (y < H - 1) st.push(i + W); }
  const outer = (x, y) => x >= 0 && y >= 0 && x < W && y < H && out0[y * W + x] === 1;
  const ring = (x, y) => outer(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) || at(x - 1, y - 1) || at(x + 1, y - 1) || at(x - 1, y + 1) || at(x + 1, y + 1));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (outer(x, y) && !ring(x, y) && (ring(x, y - 1) || ring(x - 1, y - 1))) put(x, y, pal.sh);   /* the drop shadow: the outline's, one dot down */
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ring(x, y) || (!at(x, y) && !outer(x, y) && y >= pad && y < pad + gh)) put(x, y, pal.ol);   /* (a letter's closed holes too: O, A, R, 8 read dark inside) */
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y)) { const r = y - pad; put(x, y, r <= 1 ? pal.hi : r >= 5 ? pal.low : pal.fill); if (!at(x, y - 1) && !at(x - 1, y) && r <= 1) put(x, y, pal.glint); }
  const wy = pad + gh + 2;   /* a wave under the word */
  for (let x = pad; x < W - pad; x++) { const y = wy + [0, 1, 1, 0, -1, -1][x % 6]; if (!g.getImageData(x, y, 1, 1).data[3]) put(x, y, pal.wave); }
  [[1, pad + 1], [W - 3, pad - 1], [W - 2, pad + 4], [2, pad + 5]].forEach(([bx, by], i) => { if (i % 2) { put(bx, by, pal.bub); } else { put(bx + 1, by, pal.bub); put(bx, by + 1, pal.bub); put(bx + 2, by + 1, pal.bub); put(bx + 1, by + 2, pal.bub); } });
  [[pad + 2, 1], [W - pad - 4, 0]].forEach(([sx, sy]) => { put(sx, sy + 1, pal.spark); put(sx + 1, sy, pal.spark); put(sx + 1, sy + 1, pal.spark); put(sx + 1, sy + 2, pal.spark); put(sx + 2, sy + 1, pal.spark); });   /* glints */
  const k = Math.max(1, Math.min(maxK || 6, Math.floor(maxW / W))), dpr = Math.min(window.devicePixelRatio || 1, 3);
  const out = document.createElement('canvas'); out.className = 'pxlogo'; out.width = W * k * dpr | 0; out.height = H * k * dpr | 0; out.style.width = W * k + 'px'; out.style.height = H * k + 'px';
  const o = out.getContext('2d'); o.imageSmoothingEnabled = false; o.drawImage(cv, 0, 0, out.width, out.height);
  out.setAttribute('role', 'img'); out.setAttribute('aria-label', text);
  return out;
}
function aqScene(cv, kind) {
  const W = 96, H = 48, night = document.body.dataset.aq === 'night', box = cv.parentElement.getBoundingClientRect();
  const k = Math.max(2, Math.min(4, Math.floor(Math.min(box.width - 32, 360) / W))); cv.width = W; cv.height = H; cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px';
  const g = cv.getContext('2d'), px = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h); };
  const dim = kind === 'pause';
  const WATER = night ? (dim ? ['#06101f', '#081527', '#0a1a30'] : ['#0b2140', '#0e2a52', '#123668']) : (dim ? ['#aee6ee', '#8ad6e4', '#6ac4d8'] : ['#bff1f5', '#8fe0ec', '#62cbe0'])   /* (2026-12-07 ユーザー「おやすみちゅうが暗い」: the day's nap is in bright water) */;
  const SAND = night ? ['#2e3a55', '#27324a'] : (dim ? ['#ecd8a6', '#dcc38c'] : ['#f0dca8', '#e2c88f']);
  for (let y = 0; y < H; y++) { const b = Math.min(2, Math.floor(y / 14)); for (let x = 0; x < W; x++) px(x, y, (y % 14 > 11 && (x + y) & 1) ? WATER[Math.min(2, b + 1)] : WATER[b]); }
  if (!dim) { g.globalAlpha = night ? .18 : .28; for (const sx of [14, 44, 74]) for (let y = 0; y < 34; y++) if (y % 4 !== 3) px(sx + y * .35, y, night ? '#7fd6ff' : '#ffffff', 6 - y / 8, 1); g.globalAlpha = 1; }
  for (let x = 0; x < W; x++) { const t = 40 + Math.round(Math.sin(x / 7) * 1.2); px(x, t, SAND[0], 1, 1); px(x, t + 1, SAND[1], 1, H); }
  const weed = (x, h, ph) => { for (let y = 0; y < h; y++) { const o = Math.round(Math.sin((y + ph) / 3) * 1.2); px(x + o, 40 - y, night ? '#1e6b62' : '#3c9a4a', 1, 1); if (y % 4 === 1) px(x + o + 1, 40 - y, night ? '#2a8a78' : '#5cbc58'); } };
  weed(6, 16, 0); weed(9, 10, 2); weed(86, 18, 1); weed(90, 11, 3);
  // the eel: colours of the worn skin (its hue), a striped tube and a round head without a seam
  const I = M && M.skinNow ? M.skinNow() : null, hue = I && typeof I.hue === 'number' ? I.hue : 28;
  const c1 = `oklch(${night ? .72 : .76} .15 ${hue})`, c2 = '#fff4ea', ol = '#3a1a10';
  const burrow = (cx) => { px(cx - 6, 41, '#2a1a1a', 13, 2); px(cx - 5, 40, '#2a1a1a', 11, 1); };
  if (kind === 'clear') {
    const cx = 48; burrow(cx);
    for (let y = 18; y < 42; y++) { const o = Math.round(Math.sin(y / 5) * 1.5); px(cx - 4 + o, y, ol, 9, 1); px(cx - 3 + o, y, Math.floor(y / 4) % 2 ? c2 : c1, 7, 1); }
    const hx = cx + Math.round(Math.sin(18 / 5) * 1.5); for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d <= 6.4) px(hx + x, 14 + y, d > 5.4 ? ol : c1); }
    px(hx - 3, 12, ol, 1, 2); px(hx + 2, 12, ol, 1, 2); px(hx - 2, 16, ol, 1, 1); px(hx - 1, 17, ol, 3, 1); px(hx + 2, 16, ol, 1, 1);   // ^ ^ eyes and a smile
    px(hx - 5, 15, '#ff8fa8', 2, 1); px(hx + 4, 15, '#ff8fa8', 2, 1);
    const sp = night ? '#ffe9a0' : '#ffffff'; for (const [x, y] of [[30, 8], [64, 6], [24, 22], [70, 20], [38, 4], [58, 26]]) { px(x, y, sp); px(x - 1, y, sp); px(x + 1, y, sp); px(x, y - 1, sp); px(x, y + 1, sp); }
    for (const [x, y] of [[20, 30], [76, 12], [80, 28]]) { px(x, y - 1, '#ffffff'); px(x - 1, y, '#ffffff'); px(x + 1, y, '#ffffff'); px(x, y + 1, '#ffffff'); }
  } else {
    const cx = 44; burrow(cx);
    // asleep: only the head shows over the sand, the eyes closed
    for (let y = -5; y <= 0; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d <= 6.4) px(cx + x, 40 + y, d > 5.4 ? ol : c1); }
    px(cx - 3, 37, ol, 2, 1); px(cx + 2, 37, ol, 2, 1); px(cx - 1, 39, ol, 2, 1);
    const zc = night ? '#bcd8ff' : '#ffffff'; const Z = (x, y, s) => { for (let i = 0; i < s; i++) { px(x + i, y, zc); px(x + i, y + s - 1, zc); px(x + s - 1 - i, y + i, zc); } };
    Z(52, 28, 4); Z(58, 20, 5); Z(66, 10, 6);
    for (const [x, y] of [[50, 33], [56, 26], [63, 17]]) { px(x, y - 1, zc); px(x - 1, y, zc); px(x + 1, y, zc); px(x, y + 1, zc); }
  }
}
function placePal(force) { const e = $('#pPal'), side = $('#pSide'), wrap = $('#pBoardWrap'); if (!e || !side || !wrap) return; if (!force && e.parentNode && e.parentNode.id === 'pCol2' && widePlay()) return; const want = widePlay() ? side : wrap; if (e.parentNode !== want) { want.prepend(e); if (board) board.resize(); } }
addEventListener('resize', () => { clearTimeout(placePal.t); placePal.t = setTimeout(placePal, 120); });
// the guide plate (wide windows): what the room's tricks do, in full; a room without tricks gets the first hint
function showNote(P) { const el = $('#pNote'); if (!el) return; const rs = rulesOf(P); el.classList.remove('compact'); el.onclick = e => { const p = e.target.closest('[data-rule]'); if (p) tip(t('rule.' + p.dataset.rule) + ' · ' + t('rule.' + p.dataset.rule + '.s'), 3200); };
  el.innerHTML = `<b class="pnh">${esc(t('p.note'))}</b>` + (rs.length ? rs.map(x => `<p data-rule="${x}"><span class="ric r${x}">${RULE_IC[x]}</span><span><b>${esc(t('rule.' + x))}</b><i class="pnd">${esc(t('rule.' + x + (rs.length > 2 ? '.s' : '.l')))}</i></span></p>`).join('') : `<p><span>${esc(t('g.first'))}</span></p>`); }
const turnFor = J => sideways() && J.h > J.w ? HE.rotJ(J) : null;
function play(l, s) {
  const J0 = STAGES.levels[l].s[s], rot = turnFor(J0), J = rot ? rot.J : J0, P = HE.parse(J);
  G = { mode: 'stage', l, s, snd: gIdx(l, s), pal: HB.palOfStage(gIdx(l, s)), scene: sceneOfLv(l), par: parOf(J), P, rot, acc: 0, running: false, hintUsed: 0, dead: 0, undos: 0, done: false };
  DB.last = [l, s]; save();
  setupPlay(P, [l + 1, s + 1]);
}
// today's puzzles: three a day from daily.json (made and checked beforehand: one answer, and the right difficulty for its tier),
// picked by the date — the same on every device
let DAILY = null, dailyLoading = null;
/* 新しいしかけの日 (2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合はデイリーのふつう〜難しいに取り入れて欲しい」):
   shared/dailyvar.js picks the days ふつう / むずかしい take a しかけ their list does not have, and which (each once per turn, some days
   stay ordinary; かんたん never): ふつう じゅうたん・おやつ・ヒトデ・トンネル・スイッチ, むずかしい ヒトデ・トンネル・スイッチ. The room is the
   j-th of that しかけ's pool in daily-var.json (tools/daily-var.js, the tier's band). New しかけ join with a new plan entry from a later day. */
const DVAR_PLAN = [{ from: '2026-12-12', m: ['z', 'f', 'g', 't', 'k'], h: ['g', 't', 'k'] }];
let DVJ = null;
const dvRule = (d, k) => { if (k === 'e' || !window.DailyVar) return null; const v = DailyVar.pick('nobiru', d, k, DVAR_PLAN); return v && RULE_IC[v.r] ? v : null; };
function loadDaily() { if (DAILY) return Promise.resolve(DAILY); if (!dailyLoading) dailyLoading = Promise.all([fetch('daily.json?v=' + (window.NOBI_DAILY_V || 4)).then(r => r.json()), fetch('daily-var.json?v=' + (window.NOBI_DVAR_V || 1)).then(r => r.json()).catch(() => null)]).then(([j, v]) => { DVJ = v; return (DAILY = j); }).catch(() => null); return dailyLoading; }
function dailyJ(d, k) {
  if (!DAILY) return null; const pin = DAILY.pin && DAILY.pin[d]; if (pin && pin[k]) return pin[k];   // (a day before a list was made again keeps its puzzle)
  const v = dvRule(d, k), a = v && DVJ && DVJ[k] && DVJ[k][v.r]; if (a && a.length) return a[v.j % a.length];
  const L = DAILY[k]; if (!L || !L.length) return null;
  const [y, m, dd] = d.split('-').map(Number), day = Math.round(Date.UTC(y, m - 1, dd) / 864e5);
  // a step that shares no factor with the list's length walks through every puzzle before one comes again (2026-12-04 review:
  // day × 7 over 357 puzzles used only 51 of them)
  const n = L.length, gcd = (a, b) => b ? gcd(b, a % b) : a; let step = 137 + 'emh'.indexOf(k) * 12; while (gcd(step, n) !== 1) step++;
  return L[((day * step + 'emh'.indexOf(k) * 131) % n + n) % n];
}
function dailyP(d, k) { const key = d + ':' + k; if (!dailyCache[key]) { const J = dailyJ(d, k); if (J) dailyCache[key] = HE.parse(J); } return dailyCache[key] || null; }
async function playDaily(k) {
  const d = today(); await loadDaily();
  const J0 = dailyJ(d, k), rot = J0 ? turnFor(J0) : null, P = rot ? HE.parse(rot.J) : dailyP(d, k);
  if (!P) { toastHome('…'); return; }
  const di = HE.hashStr(d + k);
  G = { mode: 'daily', tier: k, date: d, snd: di % 100003, pal: HB.palOfDaily(d, k), scene: HB.sceneOf(di % 8), P, rot, acc: 0, running: false, hintUsed: 0, dead: 0, undos: 0, done: false, pen: 0 };
  setupPlay(P, [d.slice(5).replace('-', '/'), t('d.' + k), t('d.short'), t('p.diff')]);
}
// a body left half-way (back to the list or home, a swipe, the browser's back) is kept: coming back to the same puzzle puts the
// body and the time back (one at a time; cleared when the puzzle is solved)
const curKey = () => G ? (G.mode === 'daily' ? 'd:' + G.date + ':' + G.tier : 's:' + G.l + '-' + G.s) : '';
function saveCur() {
  if (!G || G.done || !board || board.puzzle !== G.bp) return;
  const st = board.state; if (!st || st.path.length <= 1) { if (DB.cur && DB.cur.k === curKey()) { DB.cur = null; save(); } return; }
  DB.cur = { k: curKey(), p: G.rot ? st.path.map(G.rot.toOrig) : st.path.slice(), ms: Math.round(elapsed()) }; save();   // kept the room's own way up
}
function restoreCur(P) {
  const c0 = DB.cur; if (!c0 || c0.k !== curKey() || !Array.isArray(c0.p)) return null;
  const c = G.rot ? Object.assign({}, c0, { p: c0.p.map(G.rot.toRot) }) : c0;
  try { const st = HE.newState(P); if (c.p[0] !== P.start) return null;
    for (let i = 1; i < c.p.length; i++) { if (st.path.length > i) { if (st.path[i] !== c.p[i]) return null; continue; } const h = st.path[st.path.length - 1]; if (!HE.isAdj(P, h, c.p[i])) return null; if (!HE.move(P, st, HE.dirOf(P, h, c.p[i]))) return null; }
    if (HE.solved(P, st)) return null;
    G.acc = c.ms || 0; return st; } catch (e) { return null; }
}
function ruleCard(rs) {
  openModal(`<div class="rcard">${rs.map(x => `<div class="rc1"><div class="rcic r${x}">${RULE_IC[x]}</div><div><b>${esc(t('rule.' + x))}</b><p>${esc(t('rule.' + x + '.l'))}</p></div></div>`).join('')}
    <div class="mact"><button class="btn ghost" id="rcRules">${esc(t('h.rules'))}</button><button class="btn go" id="rcOk">${esc(t('ok'))}</button></div></div>`, 'sm');
  $('#rcOk').onclick = closeModal; $('#rcRules').onclick = () => { closeModal(); openRules(window.NobiRules && NobiRules.pageOf ? NobiRules.pageOf(rs[0]) : 0); };
}

// ---------------------------------------------------------------- clear
let autoT = 0;
// the automatic "next" of the clear card (2026-12-03 ユーザー「直して」: waiting for it and going home, to the list, back or to a
// dialog started the next stage later on its own): any change of screen, the back button, a dialog or the page hidden cancels it,
// and when it fires it checks that the clear card of the same game is still what is on screen
// ---------------------------------------------------------------- share (2026-12-07 ユーザー「共有ボタンが欲しい」、すうじループと同じ形)
// shared/sharecard.js: the 1200×630 card (the game's picture, the result, the player) and the sheet; the card goes to the share Worker
// so the link's preview is this card (…/g/nobiru/<id>, opening the game's page). Today's puzzle shares a line that gives nothing of the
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
  ShareCard.open({ id: 'nobiru', lang: LANG, color: '#f39a5a', color2: '#e6f4fb', brandColor: '#c0602a', pic: '../../images/atlas/nobiru.webp', game: T, tag, head: time, sub, name: DB.name || '', avatar: av,
    text: line, url: location.origin + location.pathname.replace(/index\.html$/, ''), file: 'nyororon-anagon.png', brand: 'CALMDUST COLLECTION', toast: s => (document.body.dataset.screen === 'play' ? tip(s, 2000) : toastHome(s)) });
}
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('#clearOv .cshr .scbtn'); if (c) { shareResult(lastClear); return; }
  const d = e.target.closest && e.target.closest('#dailyP .dshr'); if (d) { e.stopPropagation(); const r = (DD.days[today()] || {})[d.dataset.k]; if (r) shareResult({ mode: 'daily', date: today(), tier: d.dataset.k, ms: r.t, stars: r.h ? 1 : 3 }); }
});
function cancelAuto() { if (autoT) { clearTimeout(autoT); autoT = 0; } const b = document.getElementById('cNext'); if (b) b.classList.remove('run'); }
function cleared() {
  if (!G || G.done) return; stopTimer(); G.done = true; if (DB.cur && DB.cur.k === curKey()) { DB.cur = null; save(); }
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
    if (first && clearedIn(G.l) === STAGES.levels[G.l].s.length) { title = 'LEVEL ' + (G.l + 1) + ' COMPLETE'; G.lvDone = true; if (M) { cLv = M.LEVEL_DONE; coins += cLv; } }
    save(); pushStars();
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
  const ov = $('#clearOv'), nxt = G.mode === 'stage' ? nextStage(G.l, G.s) : (['e', 'm', 'h'][['e', 'm', 'h'].indexOf(G.tier) + 1] || null);
  const bestMs = G.mode === 'stage' ? DB.st[stKey(G.l, G.s)].t : DD.days[G.date][G.tier].t;
  const spark = '<i></i>'.repeat(8);
  ov.innerHTML = `<div class="cbox${G.lvDone ? ' lvd' : ''}"><div class="cglow"></div><canvas class="cscene" aria-hidden="true"></canvas><div class="ctitle pxl" dir="ltr"></div>
    <svg class="cswash" viewBox="0 0 220 18" aria-hidden="true"><path d="M8 11C52 3 92 16 134 8S190 5 212 10"/><circle cx="8" cy="11" r="3.2"/><circle cx="212" cy="10" r="3.2"/></svg>
    <div class="cstars">${[0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}" style="--d:${i * 170 + 380}ms"><b>★</b>${i < stars ? `<span class="sp">${spark}</span>` : ''}</span>`).join('')}</div>
    <div class="cline"><span>${esc(t('c.time'))}</span><b class="cnt" data-ms="${ms}">${fmt(0)}</b>${best ? `<em class="nb">${esc(t('c.newBest'))}</em>` : ''}</div>
    <div class="cline sub"><span>${esc(t('c.best'))}</span><b>${fmt(bestMs)}</b></div>
    ${G.lvDone ? lvDoneHtml(G.l) : ''}
    ${coins ? `<div class="ccoin" id="cCoin">${COIN}<b class="num">${esc(t('c.coins', { n: fmtN(coins) }))}</b>${cBonus ? `<small>${esc(t('c.bonus', { n: DD.streak || 1, p: cBonus }))}</small>` : ''}${cLv ? `<small>${esc(t('c.lvBonus', { n: fmtN(cLv) }))}</small>` : ''}${coinPill(coins)}</div>` : ''}
    ${gain ? `<div class="cgain">${esc(t('c.hintGain'))}</div>` : ''}
    ${G.mode === 'stage' && G.par ? `<div class="cline sub cpar${late ? ' late' : ''}" data-over="${esc(t('p.over'))}"><span>${esc(t('c.par'))}</span><b>${fmt(G.par)}</b></div>` : ''}
    ${G.mode === 'stage' && stars < 3 ? `<div class="cnote">${esc(t(stars === 1 ? 'c.n1' : G.dead ? 'c.n2' : 'c.n3', { t: fmt(G.par) }))}</div>` : ''}
    <div class="cact">${window.ShareCard ? `<div class="cshr">${ShareCard.btn(null, 'btn ghost scbtn', LANG)}</div>` : ''}${nxt ? `<button class="btn ghost" id="cHomeL">${esc(t('home'))}</button>` : `<button class="btn ghost" id="cAgain">${esc(t('c.again'))}</button>`}${G.mode === 'daily' ? `<button class="btn ghost" id="cRank">${esc(t('rk.title'))}</button>` : `<button class="btn ghost" id="cList">${esc(t('c.list'))}</button>`}
    ${nxt ? `<button class="btn go" id="cNext"><i class="meter"></i><span>${esc(G.mode === 'daily' ? t('d.' + nxt) : t('c.next'))} ▶</span></button>` : `<button class="btn go" id="cHome">${esc(t('home'))}</button>`}</div></div>`;
  ov.hidden = false; requestAnimationFrame(() => { ov.classList.add('on'); }); document.body.classList.add('cleared'); if (window.ClearCenter) ClearCenter(ov, { card: '.cbox', top: 'header.top, #play .pbar', band: '#play .pctl' }); /* (2026-12-07 ユーザー「CLEARのボックスを中央に」: the middle of the free area) */   // (2026-12-06 ユーザー「クリアで盤を上に表示する必要はない」: no lifted board; the card holds the result)
  { const sc = ov.querySelector('.cscene'); if (sc) aqScene(sc, 'clear'); }
  { const tt = ov.querySelector('.ctitle.pxl'); if (tt) { const bw = (ov.querySelector('.cbox') || ov).clientWidth - 32; tt.appendChild(pxLogo(title, Math.min(bw, 420), G.lvDone ? 4 : 5)); } }
  fitClear(ov);
  if (coins) { earn(coins); setTimeout(() => { const c = $('#cCoin'); if (c && !ov.hidden) coinFly(c.querySelector('b'), coins); }, 900); }
  if (G.lvDone) lvDoneRun(ov, G.l);
  // the time counts up to the result
  { const el = ov.querySelector('.cnt'), t0 = performance.now() + 250, dur = 650; const up = now => { const f = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - f, 3); el.textContent = fmt(Math.round(ms * e)); if (f < 1 && !ov.hidden) requestAnimationFrame(up); }; requestAnimationFrame(up); }
  // into a new LEVEL: the intermission first (levelIntro), then the stage
  const G0 = G, P0 = G && G.bp;
  const go = () => { autoT = 0; const mw = document.getElementById('mw'); if (ov.hidden || !G || G !== G0 || G.bp !== P0 || document.body.dataset.screen !== 'play' || document.hidden || (mw && !mw.hidden)) return; closeClear(); if (G.mode === 'stage') { if (nxt) { if (nxt[0] !== G.l) levelIntro(nxt[0], () => { if (document.body.dataset.screen === 'play' && G === G0) play(nxt[0], nxt[1]); }); else play(nxt[0], nxt[1]); } } else playDaily(nxt); };
  if ($('#cNext')) $('#cNext').onclick = go;
  if ($('#cHome')) $('#cHome').onclick = () => { closeClear(); goHome(); };
  if ($('#cHomeL')) $('#cHomeL').onclick = () => { closeClear(); goHome(); };   // (2026-12-09 ユーザー「CLEARボックスの「もう一度」を「ホームへ」に」: 次へがあるときは左にホーム、最後の面だけもう一度)
  if ($('#cAgain')) $('#cAgain').onclick = () => { closeClear(); if (G.mode === 'stage') play(G.l, G.s); else playDaily(G.tier); };
  if ($('#cList')) $('#cList').onclick = () => { closeClear(); openLevel(G.l); };
  if ($('#cRank')) $('#cRank').onclick = () => { closeClear(); openRank(G.tier); };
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
const RULES_OF = l => (STAGES.levels[l].r || '').split('').filter(Boolean);
function newRules(l) { const before = new Set(); for (let i = 0; i < l; i++) RULES_OF(i).forEach(r => before.add(r)); return RULES_OF(l).filter(r => !before.has(r)); }
// a chapter's colours (its room: the frame, the floor, the edge light) as five stops for the ribbons and the glow
const jCss = l => { const S = HB.SCENES[sceneOfLv(l)]; return [S.rim, S.side, S.edge, S.rim, S.floor]; };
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
  const light = i => { const c = cells[i]; if (!c || c.classList.contains('on')) return; c.classList.add('on'); HB.thumb(cv, HE.parse(L.s[i]), sceneOfLv(l), { ink: 1, pad: 2, at: boxes[i] }); if (!ff && i % 2 === 0) SND.tap && SND.tap(); };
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
    <div class="lvxpx"></div>
    <svg class="lvxr" viewBox="0 0 300 40" aria-hidden="true"><defs><linearGradient id="lvxg" x1="0" x2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".25" stop-color="${c[1]}"/><stop offset=".5" stop-color="${c[2]}"/><stop offset=".75" stop-color="${c[3]}"/><stop offset="1" stop-color="${c[4]}"/></linearGradient></defs>
      <path d="M10 26C60 8 104 34 150 20S236 6 290 18" pathLength="1"/><circle class="h" cx="290" cy="18" r="5"/></svg>
    <div class="lvxname">${esc(t('lv.' + (l + 1)))}</div>
    ${rs.length ? `<div class="lvxrule${nr.length ? ' new' : ''}">${nr.length ? `<em>${esc(t('lx.new'))}</em>` : `<em class="mix">${esc(t('lx.mix'))}</em>`}${(nr.length ? nr : rs).map(x => `<div class="lvxr1"><span class="rcic r${x}">${RULE_IC[x]}</span><span><b>${esc(t('rule.' + x))}</b>${nr.length ? `<small>${esc(t('rule.' + x + '.s'))}</small>` : ''}</span></div>`).join('')}</div>` : ''}
    <div class="lvxskip">${esc(t('lx.skip'))}</div></div>`;
  el.hidden = false; { const px = el.querySelector('.lvxpx'); if (px) px.appendChild(pxLogo(word + ' ' + (l + 1), Math.min(innerWidth - 48, 560), 6)); }   /* (2026-12-06) the heading drawn as the clear's logo */
  el.classList.remove('out', 'ff'); void el.offsetWidth; el.classList.add('on');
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
window.__nobiLevelIntro = levelIntro;
// the clear card never scrolls (2026-12-10 ユーザー「スクロールが必要になることがあるのでスクロールしないでいいように」): measured in the
// height ClearCenter gives it, the card is made more compact step by step until it fits (fit1 the scene at ×2, fit2 no scene,
// fit3 tighter rows); again on resize / rotation.
const FIT_STEPS = ['fit1', 'fit2', 'fit3'];
function fitClear(ov) {
  const run = () => { const c = ov.querySelector('.cbox'); if (!c || ov.hidden) return; c.classList.remove(...FIT_STEPS); c.scrollTop = 0;
    for (const k of FIT_STEPS) { if (c.scrollHeight <= c.clientHeight + 1) break; c.classList.add(k); } };
  run(); requestAnimationFrame(() => requestAnimationFrame(run)); setTimeout(run, 340); if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
  if (!ov.__fit) { ov.__fit = 1; const again = () => setTimeout(() => { if (!ov.hidden) run(); }, 60); addEventListener('resize', again); addEventListener('orientationchange', () => setTimeout(again, 250)); if (window.visualViewport) visualViewport.addEventListener('resize', again); }
}
function closeClear() { document.body.classList.remove('cleared'); cancelAuto(); const ov = $('#clearOv'); ov.classList.remove('on'); ov.hidden = true; liftRoom(true); }
// (2026-12-04 review) on a phone held upright the clear card sits over the lower half: the room's canvas (the light, Nyaroron's face) slides up and,
// if it must, shrinks a little into the space above the card, so the finished room stays in view
function liftRoom(off) {
  const w = $('#board'); if (!w) return; w.style.transform = ''; w.style.transformOrigin = ''; w.style.pointerEvents = off ? '' : 'none';   // (lifted, its clear corners must not cover the top bar's ‹: COMMON 2026-12-05)
  // (2026-12-05 ユーザー「次のステージに移動するとちっちゃくなる」: this test sat inside the comment above, so the lift ran always — on
  // PC too and on closeClear(true) — and the next stage kept the shrunken, raised canvas)
  if (off || !board || !board.puzzle || innerWidth > innerHeight || innerWidth >= 760) return;
  const box = $('#clearOv .cbox'), bar = $('.pbar'); if (!box || !bar) return;
  const m = board.metrics, P = board.puzzle, cv = $('#pBoardWrap').getBoundingClientRect(), fr = m.cs / 16 * 9;   // (the canvas fills the board, which never moves)
  const top = cv.top + m.y0 - fr, bot = cv.top + m.y0 + m.cs * P.h + fr, room = bot - top, lim = Math.max(bar.getBoundingClientRect().bottom, ($('#pPal') || bar).getBoundingClientRect().bottom) + 4, bx = box.getBoundingClientRect(), tf = getComputedStyle(box).transform, mx = tf && tf !== 'none' ? new DOMMatrix(tf) : null,
    card = bx.top - (mx ? mx.m42 + bx.height / mx.a * (1 - mx.a) / 2 : 0) - 8;   // (where the card ends up: it is still sliding in, lower and smaller)
  if (bot <= card) return;
  const k = Math.min(1, (card - lim) / room), cx = m.x0 + m.cs * P.w / 2, oy = m.y0 - fr;
  const dy = k < 1 ? lim - top : Math.max(card - bot, lim - top);
  w.style.transformOrigin = `${cx}px ${oy}px`; w.style.transform = `translateY(${Math.round(dy)}px) scale(${k.toFixed(3)})`;
}

// ---------------------------------------------------------------- controls
function doHint() {
  if (!G || G.done || !board) return;
  if (G.mode !== 'daily' && DB.hints <= 0) { tip(t('g.noHint')); return; }
  $('#cHint').classList.add('busy');
  setTimeout(() => {
    const h = HE.hint(G.P, board.state);
    $('#cHint').classList.remove('busy');
    if (!h) { tip(t('g.noHint')); return; }
    if (G.mode === 'daily') G.pen = (G.pen || 0) + 15000; else { DB.hints--; save(); }
    G.hintUsed++;
    if (h.back) tip(t('g.hintBack', { n: h.back }), 3000);
    else if (board.state.head < 0) tip(t('g.hintStart'), 3000);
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
  if (syncPend) setTimeout(syncedReload, 0);
  if (how === 'pop' || how === true) { mHist = false; return; }   // closed by the back button (also the screen history's popstate: closeModal(true))
  clearTimeout(mBackT);
  if (mHist) mBackT = setTimeout(() => { if ($('#mw').hidden && mHist) { mHist = false; if (history.state && history.state.mTop === mId) { mSkipPop = Date.now(); window.__mPend = (window.__mPend || 0) + 1; history.back(); } } }, 90);
}
function dismissModal() { closeModal(); try { renderProfile(); } catch (e) {} }
addEventListener('popstate', e => {
  cancelAuto();
  if (mSkipPop && Date.now() - mSkipPop > 1500) mSkipPop = false;   // (our own back that never came: not the user's next one — backtabs patch)
  if (mSkipPop) { mSkipPop = false; window.__mPend = Math.max(0, (window.__mPend || 0) - 1); e.stopImmediatePropagation(); return; }
  if (!mHist || (history.state && history.state.hfModal === mId)) return;   // not our entry that went
  mHist = false; if (!$('#mw').hidden) { e.stopImmediatePropagation(); closeModal('pop'); try { renderProfile(); } catch (er) {} }
}, true);
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#lpk')) { e.preventDefault(); e.stopImmediatePropagation(); closeLangPick(); return; } if (e.key === 'Escape' && !(window.SharedTalk && SharedTalk.isOpen) && !$('#mw').hidden && $('#rulesWrap').hidden && !document.querySelector('.greveal.on')) { e.preventDefault(); e.stopImmediatePropagation(); dismissModal(); } }, true);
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
// the aquarium's time: auto (a clock), ひる (a sun), よる (a moon) — pixel icons
const AQIC = { auto: '<svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path fill-rule="evenodd" d="M5 1h6v1h2v2h1v2h1v4h-1v2h-1v2h-2v1H5v-1H3v-2H2v-2H1V6h1V4h1V2h2zM6 3v1H4v2H3v4h1v2h2v1h4v-1h2v-2h1V6h-1V4h-2V3zM7 5h2v3h2v2H7z"/></svg>',
  day: '<svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path d="M7 0h2v2H7zM7 14h2v2H7zM0 7h2v2H0zM14 7h2v2h-2zM2 2h2v2H2zM12 2h2v2h-2zM2 12h2v2H2zM12 12h2v2h-2zM6 4h4v1h1v1h1v4h-1v1h-1v1H6v-1H5v-1H4V6h1V5h1z"/></svg>',
  night: '<svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path d="M6 1h4v1H8v1H7v2H6v6h1v2h1v1h2v1h3v1h-1v1H6v-1H4v-1H3v-2H2V5h1V3h1V2h2z"/></svg>' };
const SETPX = {   // (2026-12-11) the settings' own pixel icons, on the same 24×24 grid as PXI
  palette: ['........................', '........................', '........................', '........................', '.....#####....#####.....', '....#######..#######....', '....#######..#######....', '....#######..#######....', '....#######..#######....', '....#######..#######....', '.....#####....#####.....', '........................', '........................', '.....#####....#####.....', '....#######..#######....', '....#######..#######....', '....#######..#######....', '....#######..#######....', '....#######..#######....', '.....#####....#####.....', '........................', '........................', '........................', '........................'],
  pad: ['........................', '........................', '........................', '.........######.........', '.........######.........', '.........######.........', '.........######.........', '.........######.........', '.........######.........', '...##################...', '...##################...', '...########..########...', '...########..########...', '...##################...', '...##################...', '.........######.........', '.........######.........', '.........######.........', '.........######.........', '.........######.........', '.........######.........', '........................', '........................', '........................'],
  spk: ['........................', '........................', '........................', '........................', '...........#............', '..........##......##....', '.........###......###...', '........####.......##...', '.......#####...#...###..', '...#########..###...##..', '...#########...##...##..', '...#########...##...##..', '...#########...##...##..', '...#########...##...##..', '...#########..###...##..', '.......#####...#...###..', '........####.......##...', '.........###......###...', '..........##......##....', '...........#............', '........................', '........................', '........................', '........................'],
  ff: ['........................', '........................', '........................', '........................', '........................', '...#........#.......##..', '...##.......##......##..', '...###......###.....##..', '...####.....####....##..', '...#####....#####...##..', '...######...######..##..', '...#######..#######.##..', '...#######..#######.##..', '...######...######..##..', '...#####....#####...##..', '...####.....####....##..', '...###......###.....##..', '...##.......##......##..', '...#........#.......##..', '........................', '........................', '........................', '........................', '........................'],
  vib: ['........................', '........................', '........................', '........########........', '........########........', '........##....##........', '........##....##........', '........##....##........', '...##...##....##...##...', '...##...##....##...##...', '...##...##....##...##...', '...##...##....##...##...', '...##...##....##...##...', '...##...##....##...##...', '...##...##....##...##...', '...##...##....##...##...', '........##....##........', '........########........', '........########........', '........########........', '........########........', '........................', '........................', '........................'],
  globe: ['........................', '........................', '.........######.........', '.......##########.......', '.....######..######.....', '....###..##..##..###....', '....##...#....#...##....', '...##...##....##...##...', '...##...##....##...##...', '..##....##....##....##..', '..##....##....##....##..', '..####################..', '..####################..', '..##....##....##....##..', '..##....##....##....##..', '...##...##....##...##...', '...##...##....##...##...', '....##...#....#...##....', '....###..##..##..###....', '.....######..######.....', '.......##########.......', '.........######.........', '........................', '........................'],
  cloud: ['........................', '........................', '........................', '........................', '........................', '..........####..........', '........########........', '........########........', '.......##########.......', '.......####..######.....', '.....#####....######....', '....#####......######...', '...#####........#####...', '...#######....#######...', '...#######....#######...', '...#######....#######...', '....################....', '.....##############.....', '........................', '........................', '........................', '........................', '........................', '........................'],
};
// the kinds' names: the same words as the other puzzles' settings (shared/axbook.js W3)
const SETW = {
  look: ['見た目', 'Look', '外观', '外觀', '화면', 'Aspecto', 'Apparence', 'Aparência', 'Darstellung', 'Вид', 'Görünüm', 'Tampilan', 'रूप', 'المظهر'],
  play: ['あそび', 'Play', '玩法', '玩法', '플레이', 'Juego', 'Jeu', 'Jogo', 'Spiel', 'Игра', 'Oyun', 'Permainan', 'खेल', 'اللعب'],
  sound: ['音と振動', 'Sound & haptics', '声音与振动', '聲音與震動', '소리와 진동', 'Sonido y vibración', 'Son et vibrations', 'Som e vibração', 'Ton & Vibration', 'Звук и вибрация', 'Ses ve titreşim', 'Suara & getar', 'ध्वनि और कंपन', 'الصوت والاهتزاز'],
  gen: ['全般', 'General', '通用', '一般', '일반', 'General', 'Général', 'Geral', 'Allgemein', 'Общие', 'Genel', 'Umum', 'सामान्य', 'عام'],
};
const SETL = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const setW = k => { let i = SETL.indexOf(LANG); if (i < 0) i = SETL.indexOf(String(LANG).split('-')[0]); return SETW[k][i < 0 ? 1 : i]; };
let setSeen = 'look';
function openSettings() {
  // (2026-12-11 ユーザー「設定パネルのデザイン性が貧弱（他のパズルゲームも）」) the other puzzles' two-pane settings, in dots: PC — the eel and
  // 設定 over the kinds (見た目・あそび・音と振動・全般) on the side, each kind's box of rows (a pixel tile, the name, the switch) on the right;
  // phones — the same stacked, the kinds a row of tiles. A kind on the side takes the right pane to its box; the box in view lights its kind
  const sw = (k, on) => `<button class="sw${on ? ' on' : ''}" data-k="${k}" role="switch" aria-checked="${on}"><i></i></button>`;
  const PI = Object.fromEntries(Object.entries(SETPX).map(([k, v]) => [k, pxSvg(v)]));
  const row = (ic, l, c, o = {}) => `<${o.btn ? 'button type="button"' : 'div'} class="srow nsr${o.cls ? ' ' + o.cls : ''}"${o.id ? ` id="${o.id}"` : ''}${o.attrs || ''}><i class="ptile" aria-hidden="true">${ic}</i><span class="nsl">${esc(l)}</span>${c ? `<span class="nsx">${c}</span>` : ''}${o.btn ? '<svg class="nsch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>' : ''}</${o.btn ? 'button' : 'div'}>`;
  const sk = M && M.hasSkins && window.NobiSkins ? skinId() : '';
  const G = [
    { k: 'look', col: '#9a6ff0', ic: PI.palette, rows: [
      M && M.hasSkins ? row(IC.dress, M.hsT('title'), `${sk ? `<img class="nsimg" src="${NobiSkins.thumb(sk)}" alt=""><span class="nsv">${esc(NobiSkins.name(sk, LANG))}</span>` : ''}`, { btn: true, id: 'sSkin' }) : '',
      window.NobiAqua ? row(AQIC.auto, t('s.aq'), `<span class="segs aqseg" role="radiogroup">${NobiAqua.MODES.map(m => `<button type="button" role="radio" data-m="${m}" class="${NobiAqua.mode() === m ? 'on' : ''}" aria-checked="${NobiAqua.mode() === m}">${AQIC[m]}<span>${esc(t('s.aq.' + m))}</span></button>`).join('')}</span>`, { cls: 'aqrow wide' }) : ''] },
    { k: 'play', col: '#ec7a4a', ic: PI.pad, rows: [row(PI.ff, t('s.auto'), sw('auto', DB.auto))] },
    { k: 'sound', col: '#2d8fd0', ic: PI.spk, rows: [isPhone() ? '' : row(PI.spk, t('s.sound'), sw('snd', DB.snd)), row(PI.vib, t('s.vib'), sw('vib', DB.vib))] },
    { k: 'gen', col: '#20a8bf', ic: IC.gear, rows: [
      row(PI.globe, t('s.lang'), `<b class="nsv" lang="${LANG}">${LNAME[LANG]}</b>`, { btn: true, id: 'sLang', attrs: ' aria-haspopup="dialog"' }),
      row(IC.face, t('s.name'), `<input id="sName" maxlength="12" value="${esc(DB.name)}" placeholder="${esc(t('s.nameph'))}" enterkeyhint="done">`),
      (() => { const h = syncBox(); return h ? `<div class="srow nsr nssy"><i class="ptile" aria-hidden="true">${PI.cloud}</i><div class="nssb">${h}</div></div>` : ''; })()] }]
    .map(g => Object.assign(g, { rows: g.rows.filter(Boolean) })).filter(g => g.rows.length);
  const lab = g => g.rows.map(r => (r.match(/<span class="nsl">([^<]*)</) || [])[1] || '').filter(Boolean).join(' · ');
  const av = window.NobiSkins ? `<img class="axav" src="${NobiSkins.thumb(skinId())}" alt="">` : '';
  openModal(`<div class="axw"><aside class="axside"><div class="axhd">${av}<div class="axht"><small>${esc(t('title'))}</small><h3>${esc(t('s.title'))}</h3></div></div>
      <div class="axtabs" id="nsTabs" role="tablist">${G.map(g => `<button type="button" role="tab" data-k="${g.k}" class="axtab" style="--pc:${g.col};--bxt:${tintBox(g.col, .84)}"><i class="ptile">${g.ic}</i><span class="axtl"><b>${esc(setW(g.k))}</b><small class="nsum">${lab(g)}</small></span></button>`).join('')}</div></aside>
    <section class="axmain"><div class="axbody nsb" id="nsBody">${G.map(g => `<section class="nsg" id="nsg-${g.k}" data-k="${g.k}" style="--pc:${g.col};--bxt:${tintBox(g.col, .84)}">${phd(g.ic, setW(g.k), { col: g.col })}<div class="nsc">${g.rows.join('')}</div></section>`).join('')}</div></section></div>`, 'axm nset');
  const body = $('#nsBody'), tabs = $$('#nsTabs .axtab');
  const mark = k => { setSeen = k; tabs.forEach(b => { const on = b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); };
  const scroller = el => { for (let x = el.parentElement; x; x = x.parentElement) { const y = getComputedStyle(x).overflowY; if ((y === 'auto' || y === 'scroll') && x.scrollHeight > x.clientHeight + 2) return x; } return null; };
  tabs.forEach(b => b.onclick = () => { const sec = $('#nsg-' + b.dataset.k); if (!sec) return; mark(b.dataset.k); if (SND && SND.tap) SND.tap();
    const sc = scroller(sec); if (sc) sc.scrollTo({ top: sc.scrollTop + sec.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8, behavior: 'smooth' }); });
  let rq = 0;
  body.addEventListener('scroll', () => { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; let k = G[0].k; const top = body.getBoundingClientRect().top + 40;
    $$('#nsBody .nsg').forEach(x => { if (x.getBoundingClientRect().top <= top) k = x.dataset.k; });
    if (body.scrollTop + body.clientHeight >= body.scrollHeight - 4) k = G[G.length - 1].k; mark(k); }); }, { passive: true });
  mark(G[0].k);
  wireSync();
  if ($('#sSkin')) $('#sSkin').onclick = () => M.openSkinPicker();
  $$('.aqseg button').forEach(b => { b.onclick = () => { NobiAqua.setMode(b.dataset.m); $$('.aqseg button').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); }; });
  // (2026-12-05) the whole row (44 px or more) is the switch's tap area
  $$('#mBody .srow').forEach(r => { const sw = r.querySelector('.sw'); if (!sw) return; r.classList.add('swrow'); r.onclick = e => { if (!e.target.closest('.sw')) sw.click(); }; });
  $$('.sw').forEach(b => { b.onclick = () => { const k = b.dataset.k; DB[k] = !DB[k]; save(); b.classList.toggle('on', DB[k]); b.setAttribute('aria-checked', DB[k]); if (k === 'snd') { SND.on = DB.snd; try { localStorage.setItem('atlas-sfx', DB.snd ? '1' : '0'); } catch (e) {} } if (k === 'vib' && DB.vib && navigator.vibrate) navigator.vibrate(12); }; });
  $('#sLang').onclick = () => langPick(l => { LANG = l; try { localStorage.setItem('aicoding-lang', LANG); } catch (e) {} applyLang(); openSettings(); if (document.body.dataset.screen === 'home') renderHome(); else if (document.body.dataset.screen === 'level') { openLevel(curLevel); } });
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
// (2026-12-09 ユーザー「実績を開くと書き直しが入る」: opening the achievements saves, the account synced a moment later and the home was drawn
// again behind the open box) only when the saves really changed, and never under an open box: then once it closes
var syncPend = false;
function syncedReload() {
  if (document.body.dataset.screen === 'play') return;
  if (!$('#mw').hidden) { syncPend = true; return; }
  syncPend = false;
  let nDB, nDD; try { nDB = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); nDD = JSON.parse(localStorage.getItem(DKEY) || '{}') || {}; nDD.days = nDD.days || {}; } catch (e) { return; }
  if (JSON.stringify(nDB) === JSON.stringify(DB) && JSON.stringify(nDD) === JSON.stringify(DD)) return;
  DB = nDB; DD = nDD;
  if (STAGES && document.body.dataset.screen === 'home') renderHome();
}
addEventListener('atlas-synced', syncedReload);
(function hookAcc(n) { if (window.AtlasAccount && AtlasAccount.on) { AtlasAccount.on(() => redrawSync()); return; } if (n < 40) setTimeout(() => hookAcc(n + 1), 250); })(0);

// ---------------------------------------------------------------- rankings (shared まいにち数独 Firebase, nobi/)
const ON = window.NobiOnline;
function pushDaily(k, ms) { if (!ON || !ON.available || !DB.name) return; ON.putDaily(today(), k, { n: DB.name, i: M ? M.iconNum() : 0, t: ms }).catch(() => {}); }
function pushStars() { if (!ON || !ON.available || !DB.name) return; ON.putStars({ n: DB.name, i: M ? M.iconNum() : 0, s: totalStars() }).catch(() => {}); }
// 今日の問題の見出しのランキングボタン: keep the title on one line — tighten the button (.cmp), then show the podium alone (.ic)
function fitRkB() {
  const b = document.getElementById('dRkB'); if (!b || !b.offsetWidth) return;
  const h = b.parentNode.querySelector('.pht'), over = () => h && (h.scrollWidth > h.clientWidth + 1 || h.offsetHeight > parseFloat(getComputedStyle(h).fontSize) * 1.9);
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
  const isS = k === 's', path = isS ? 'nobi/s' : `nobi/d/${today()}/${k}`;
  try {
    if (DB.name) { if (isS) await ON.putStars({ n: DB.name, i: M ? M.iconNum() : 0, s: totalStars() }).catch(() => {}); else { const r = (DD.days[today()] || {})[k]; if (r) await ON.putDaily(today(), k, { n: DB.name, i: M ? M.iconNum() : 0, t: r.f != null ? r.f : r.t }).catch(() => {}); } }
    const rows = await ON.top(path, 50, isS ? 's' : 't', !isS);
    if ($('#rList') !== L) return;
    L.innerHTML = rows.length ? `<ol>${rows.map((r, i) => `<li class="${r.uid === ON.uid ? 'me' : ''}"><span class="rk">${i + 1}</span>${M ? M.rankAvatar(r.i) : ''}<span class="rn">${esc(r.n)}</span><b>${isS ? '★ ' + r.s : fmt(r.t)}</b></li>`).join('')}</ol>` : `<p class="rmsg">${esc(t('rk.none'))}</p>`;
    // (the join row was put up at the start: re-drawing it here would wipe a name being typed)
    if (DB.name) { const m = await ON.mine(path, isS ? 's' : 't', !isS); me.innerHTML = m ? `<div class="rmine"><span>${esc(t('rk.me'))}</span><b>${m.rank}${esc(t('rk.th'))}</b><span>${isS ? '★ ' + m.me.s : fmt(m.me.t)}</span></div>` : meHold(); }
  } catch (e) { if ($('#rList') === L) L.innerHTML = `<p class="rmsg">${esc(t('rk.err'))}</p>`; }
}

// ---------------------------------------------------------------- rules
function openRules(page) { try { localStorage.setItem('aicoding-nobiru-rules-seen', '1'); } catch (e) {} if (window.NobiRules) NobiRules.open(page || 0); }

// ---------------------------------------------------------------- wiring
// (2026-12-07 ユーザー「アイコンの出来が良くない・線の太さが違うのは論外・もう少し大きく」) every icon of the bars is a 24 × 24 pixel mask, bold and
// filled, shown at 24 px (the phone's play keys 32 px, the PC's keys 48 px — whole device dots on a 3× phone). The rows are made by
// tools/pxicons.js — change the shapes there.
const PXI = {
  back: ['........................', '........................', '........................', '........................', '........................', '.............###........', '............###.........', '...........###..........', '..........###...........', '.........###............', '........###.............', '.......###..............', '.......###..............', '........###.............', '.........###............', '..........###...........', '...........###..........', '............###.........', '.............###........', '........................', '........................', '........................', '........................', '........................'],
  pause: ['........................', '........................', '........................', '........................', '........................', '......####....####......', '......####....####......', '......####....####......', '......####....####......', '......####....####......', '......####....####......', '......####....####......', '......####....####......', '......####....####......', '......####....####......', '......####....####......', '......####....####......', '......####....####......', '......####....####......', '........................', '........................', '........................', '........................', '........................'],
  undo: ['........................', '........................', '........................', '........#...............', '.......##...............', '......###...............', '.....####...............', '....#####...............', '...##############.......', '..#################.....', '...#################....', '....#####........###....', '.....####.........###...', '......###.........###...', '.......##.........###...', '........#.........###...', '.................###....', '........############....', '........###########.....', '........#########.......', '........................', '........................', '........................', '........................'],
  reset: ['........................', '............#...........', '............###.........', '............####........', '.........########.......', '.......############.....', '......###########.......', '.....#####..####........', '....#####...###.........', '....####....#...........', '....###..........###....', '...####..........####...', '...####..........####...', '...####..........####...', '....###..........###....', '....####........####....', '....#####......#####....', '.....#####....#####.....', '......############......', '.......##########.......', '.........######.........', '........................', '........................', '........................'],
  hint: ['........................', '........................', '........................', '........########........', '.......##########.......', '......############......', '......############......', '.....##############.....', '.....##############.....', '.....##############.....', '.....##############.....', '.....##############.....', '......############......', '......############......', '.......##########.......', '........########........', '........########........', '........................', '.........######.........', '.........######.........', '........................', '..........####..........', '........................', '........................'],
  home: ['........................', '........................', '...........##...........', '..........####..........', '.........######.........', '........########........', '.......##########.......', '......############......', '.....##############.....', '....################....', '...##################...', '..####################..', '.######################.', '.....##############.....', '.....#####....#####.....', '.....#####....#####.....', '.....#####....#####.....', '.....#####....#####.....', '.....#####....#####.....', '.....#####....#####.....', '.....#####....#####.....', '........................', '........................', '........................'],
  gear: ['........................', '..........####..........', '..........####..........', '..........####..........', '......#...####...#......', '.....##############.....', '....################....', '.....##############.....', '.....##############.....', '.....#####....#####.....', '.########......########.', '.########......########.', '.########......########.', '.########......########.', '.....#####....#####.....', '.....##############.....', '.....##############.....', '....################....', '.....##############.....', '......#...####...#......', '..........####..........', '..........####..........', '..........####..........', '........................'],
  help: ['........................', '........................', '..........####..........', '........########........', '.......##########.......', '.......##########.......', '......####....####......', '......###......###......', '......###......###......', '...............###......', '..............####......', '...........######.......', '..........#######.......', '..........######........', '..........####..........', '..........####..........', '........................', '........................', '..........####..........', '..........####..........', '..........####..........', '..........####..........', '........................', '........................'],
  gacha: ['........................', '...........##...........', '........########........', '.......##########.......', '......############......', '.....####.#########.....', '.....###...###.####.....', '.....##.....#...###.....', '....####...#.....###....', '....#####.###...####....', '.....#########.####.....', '.....##############.....', '........................', '....################....', '....################....', '....######....######....', '....######.##.######....', '....######.##.######....', '....######....######....', '....################....', '....################....', '....################....', '........................', '........................'],
  dress: ['........................', '........................', '........................', '........................', '........................', '.......##......##.......', '......####....####......', '.....##############.....', '....################....', '..####################..', '.######################.', '...##################...', '.....##############.....', '.......##########.......', '.......##########.......', '.......##########.......', '.......##########.......', '.......##########.......', '.......##########.......', '.......##########.......', '.......##########.......', '........................', '........................', '........................'],
  check: ['........................', '........................', '........................', '........................', '........................', '.................#####..', '................#####...', '...............#####....', '..............#####.....', '.............#####......', '............#####.......', '...#####...#####........', '....#####.#####.........', '.....#########..........', '......#######...........', '.......#####............', '......#######...........', '........................', '........................', '........................', '........................', '........................', '........................', '........................'],
  star: ['........................', '........................', '........................', '........................', '...........##...........', '...........##...........', '..........####..........', '..........####..........', '..........####..........', '...##################...', '...##################...', '....################....', '......############......', '.......##########.......', '........########........', '.......##########.......', '.......##########.......', '.......##########.......', '.......###....###.......', '......###......###......', '......#..........#......', '........................', '........................', '........................'],
  crown: ['........................', '........................', '........................', '........................', '........................', '...........##...........', '...........##...........', '..........####..........', '...#......####......#...', '...##....######....##...', '...###...######...###...', '...####.########.####...', '...##################...', '...##################...', '...##################...', '...##################...', '...##################...', '...##################...', '........................', '...##################...', '...##################...', '........................', '........................', '........................'],
  flag: ['........................', '........................', '........................', '.....###................', '.....###############....', '.....##############.....', '.....#############......', '.....############.......', '.....###########........', '.....############.......', '.....#############......', '.....##############.....', '.....###############....', '.....###................', '.....###................', '.....###................', '.....###................', '.....###................', '.....###................', '.....###................', '.....###................', '.....###................', '........................', '........................'],
  cal: ['........................', '........................', '........................', '........................', '...####..######..####...', '...####..######..####...', '...##################...', '...##################...', '...##################...', '...##################...', '...##..............##...', '...##..............##...', '...##..###....###..##...', '...##..###....###..##...', '...##..###....###..##...', '...##..............##...', '...##..###.........##...', '...##..###.........##...', '...##..............##...', '...##################...', '...##################...', '........................', '........................', '........................'],
  flame: ['........................', '........................', '............#...........', '............##..........', '...........###..........', '...........####.........', '...........#####........', '...........######.......', '..........#######.......', '.......#..########......', '.......#..########......', '......###.########......', '.....##############.....', '.....##############.....', '.....######..######.....', '.....#####....#####.....', '.....####......####.....', '......###......###......', '......####....####......', '......#####..####.......', '........########........', '..........####..........', '........................', '........................'],
  face: ['........................', '........................', '.........######.........', '.......##########.......', '.....##############.....', '....################....', '....################....', '...##################...', '...#####..####..#####...', '..######..####..######..', '..######..####..######..', '..######..####..######..', '..####################..', '..####################..', '..#####..######..#####..', '...####..........####...', '...#####........#####...', '....################....', '....################....', '.....##############.....', '.......##########.......', '.........######.........', '........................', '........................'],
  stamp: ['........................', '........................', '........................', '...##################...', '...##################...', '...##..............##...', '...##..............##...', '...##..............##...', '...##..........###.##...', '...##.........###..##...', '...##........###...##...', '...##..###..###....##...', '...##...######.....##...', '...##....####......##...', '...##....####......##...', '...##..............##...', '...##..............##...', '...##..............##...', '...##..............##...', '...##################...', '...##################...', '........................', '........................', '........................'],
  podium: ['........................', '........................', '........................', '........................', '........................', '.........######.........', '.........######.........', '.........######.........', '.........######.........', '.........######.........', '.........######.........', '..#############.........', '..#############.........', '..#############.........', '..####################..', '..####################..', '..####################..', '..####################..', '..####################..', '..####################..', '..####################..', '........................', '........................', '........................'],
  rank: ['........................', '........................', '......#..........#......', '....################....', '...##################...', '..###.############.###..', '..##..############..##..', '..##..############..##..', '..###.############.###..', '...##################...', '....################....', '......############......', '.......##########.......', '........########........', '.........######.........', '...........##...........', '...........##...........', '...........##...........', '........########........', '........########........', '......############......', '......############......', '........................', '........................'],
};
const PXT = {
  daily: ['........................', '........................', '...........##...........', '..........####..........', '.........######.........', '........########........', '.......##########.......', '......############......', '.....##############.....', '....################....', '...##################...', '..####################..', '.######################.', '.....##############.....', '.....#####....#####.....', '.....#####....#####.....', '.....#####....#####.....', '.....#####....#####.....', '.....#####....#####.....', '.....#####....#####.....', '.....#####....#####.....', '........................', '........................', '........................'],
  stages: ['........................', '........................', '........................', '...########..########...', '...########..########...', '...########..########...', '...########..########...', '...########..########...', '...########..########...', '...########..########...', '...########..########...', '........................', '........................', '...########..########...', '...########..########...', '...########..########...', '...########..########...', '...########..########...', '...########..########...', '...########..########...', '...########..########...', '........................', '........................', '........................'],
  rec: ['........................', '........................', '.................####...', '.................####...', '.................####...', '.................####...', '.................####...', '..........####...####...', '..........####...####...', '..........####...####...', '..........####...####...', '..........####...####...', '...####...####...####...', '...####...####...####...', '...####...####...####...', '...####...####...####...', '...####...####...####...', '...####...####...####...', '...####...####...####...', '...####...####...####...', '..####################..', '..####################..', '........................', '........................'],
  me: ['........................', '........................', '........................', '..........####..........', '.........######.........', '........########........', '........########........', '.......##########.......', '........########........', '........########........', '.........######.........', '..........####..........', '........................', '........................', '.........######.........', '.......##########.......', '......############......', '.....##############.....', '....################....', '....################....', '...##################...', '........................', '........................', '........................'],
};
const pxSvg = rows => { let d = ''; rows.forEach((r, y) => { let x = 0; while (x < r.length) { if (r[x] !== '#') { x++; continue; } let e = x; while (e < r.length && r[e] === '#') e++; d += `M${x} ${y}h${e - x}v1h${x - e}z`; x = e; } }); return `<svg class="pxi" viewBox="0 0 ${rows.length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`; };
const IC = Object.fromEntries(Object.entries(PXI).map(([k, v]) => [k, pxSvg(v)]));
function wire() {
  $$('#tabs button[data-t]').forEach(b => { const k = b.dataset.t, sv = b.querySelector('svg'); if (sv && PXT[k]) sv.outerHTML = pxSvg(PXT[k]); });
  [['btnAch', 'rank'], ['btnHelp', 'help'], ['btnSet', 'gear'], ['homeLink', 'home'], ['lvBack', 'back'], ['pBack', 'back'], ['cUndo', 'undo'], ['cReset', 'reset'], ['cHint', 'hint'], ['pPause', 'pause'], ['btnRank', 'rank']].forEach(([id, k]) => { const e = document.getElementById(id); if (e) e.insertAdjacentHTML('afterbegin', IC[k]); });
  $('#btnHelp').onclick = () => openRules(0);
  $('#btnAch').onclick = () => { DB.achSeen = achList().filter(x => x.done).length; save(); openAch(); };
  $('#btnSet').onclick = openSettings;
  $$('#tabs button').forEach(b => { b.onclick = () => { if (document.body.dataset.screen !== 'home') { setTab(b.dataset.t, true); renderHome(); show('home'); } else { setTab(b.dataset.t); tabNav(); return; } setTab(b.dataset.t); }; });
  // every button answers the finger: a soft tick and (where the phone can) a tiny tap
  document.addEventListener('pointerdown', e => { const b = e.target.closest('button, a.ib'); if (!b || b.disabled || b.id === 'board') return; SND.tap(); if (DB.vib && navigator.vibrate) try { navigator.vibrate(4); } catch (er) {} }, { passive: true });
  $('#lvBack').onclick = () => appBack();
  $('#pBack').onclick = () => { saveCur(); stopTimer(); const G1 = G; backOr(() => { if (G1 && G1.mode === 'stage') openLevel(G1.l); else { renderHome(); show('home'); } G = null; }); };
  $('#cUndo').onclick = () => { if (board) board.undo(); updCtl(); };
  $('#cReset').onclick = () => { if (board) board.reset(); updCtl(); };
  $('#cHint').onclick = doHint;
  $('#pPause').onclick = () => pauseOn();
  $('#pauseGo').onclick = () => pauseOff(true);
  $('#pauseBack').onclick = () => { pauseOff(false); $('#pBack').click(); };
  document.addEventListener('keydown', e => {
    if (document.body.dataset.screen !== 'play' || !$('#mw').hidden || !$('#rulesWrap').hidden || e.target.tagName === 'INPUT') return;
    // (2026-12-05) paused: Space / Esc / Enter / P resume; nothing else reaches the board
    if (G && G.paused) { if (e.key === ' ' || e.key === 'Escape' || e.key === 'Enter' || e.key === 'p' || e.key === 'P') { e.preventDefault(); pauseOff(true); } return; }
    if ((e.key === ' ' || e.key === 'p' || e.key === 'P') && $('#clearOv').hidden && G && !G.done) { e.preventDefault(); pauseOn(); return; }
    const AK = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3 };
    if (AK[e.key] != null && !e.ctrlKey && !e.metaKey && !e.altKey && $('#clearOv').hidden) { e.preventDefault(); if (board && G && !G.done) { if (!G.running && !G.paused) startTimer(); board.go(AK[e.key]); } return; }
    if ((e.key === 'z' && (e.ctrlKey || e.metaKey)) || e.key === 'z' || e.key === 'Z' || e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); $('#cUndo').click(); }
    else if (e.key === 'r' || e.key === 'R') $('#cReset').click();
    else if (e.key === 'h' || e.key === 'H') doHint();
    else if ((e.key === 'Enter' || e.key === ' ') && !$('#clearOv').hidden && $('#cNext')) { e.preventDefault(); $('#cNext').click(); }
    else if (e.key === 'Escape') { if (!$('#clearOv').hidden) closeClear(); else $('#pBack').click(); }
  });
  // (2026-12-07 ユーザー「左上のにょろろん〜をクリックするとホームへ戻るようにしてほしい」) the name at the top left: from anywhere to the home's ホーム tab, at the top
  $('#logo').onclick = () => { if (document.body.dataset.screen !== 'home') { if (document.body.dataset.screen === 'play') saveCur(); goHome(); } if (curTab !== 'daily') { setTab('daily'); tabNav(); } else setTab('daily'); window.scrollTo(0, 0); };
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
window.atlasAchHold = () => !!(($('#rulesWrap') && !$('#rulesWrap').hidden) || ($('#mw') && !$('#mw').hidden) || document.querySelector('.ssk-ov, [data-hmodal]') || document.body.classList.contains('paused') || ($('#clearOv') && !$('#clearOv').hidden) || ($('#lvx') && !$('#lvx').hidden) || !!document.querySelector('.greveal:not([hidden]), #greveal:not([hidden])'));
async function boot() {
  applyLang(); applyTheme(); wire();
  if (window.NobiAqua) NobiAqua.onChange(() => { applyTheme(); const sc = document.body.dataset.screen; if (STAGES && sc === 'home') renderHome(); else if (STAGES && sc === 'level') openLevel(curLevel); });
  SND.on = DB.snd && (isPhone() || (() => { try { return localStorage.getItem('atlas-sfx') !== '0'; } catch (e) { return true; } })());
  try { STAGES = await (await fetch('stages.json?v=' + (window.NOBI_STAGES_V || 3))).json(); } catch (e) { document.body.insertAdjacentHTML('beforeend', '<p style="padding:20px">stages.json …</p>'); return; }
  { let a = 0; G0 = STAGES.levels.map(L => { const x = a; a += L.s.length; return x; }); }
  try { history.replaceState(history.state && history.state.scr === 'home' && history.state.htab && !history.state.hfModal ? { scr: 'home', htab: 1 } : { scr: 'home' }, ''); } catch (e) {}   // (a reload on a tab keeps its spare entry: no new one each time)
  if (window.NobiMetaInit) M = NobiMetaInit({ t, esc, save, SND, openModal, closeModal, toast: toastHome, COIN, fmtN, coinPill, coinFly, bumpCoins, earn, wallet, achList, medal, seaIc, tintBox, pxRing, claimAch, owed, renderProfile, lineAvatar: () => nyAv(), onSkin: I => applyTheme(I), get DB() { return DB; }, get DD() { return DD; }, get LANG() { return LANG; } });
  renderHome(); show('home');
  // (独立レビュー5「13番」) a tab restored from the save gets its spare history entry too, so a shared dialog's close (its own back) lands
  // on that entry instead of the plain home entry (which the popstate turned into ホーム)
  tabNav();
  // first visit of the day: the old book's notice or the welcome gift, then the stamp card (not when a link opens a puzzle)
  const q0 = new URLSearchParams(location.search);
  if (M && !q0.get('stage') && !q0.get('daily')) { M.migNote() || M.welcomeGift(); M.loginCheck(); }
  // ?stage=L-S / ?daily=e opens straight into a puzzle (links from the portal and the tests)
  const q = new URLSearchParams(location.search);
  if (q.get('stage')) { const [l, s] = q.get('stage').split('-').map(n => +n - 1); if (STAGES.levels[l] && STAGES.levels[l].s[s]) play(l, s); }
  else if (q.get('daily')) playDaily(q.get('daily'));
  document.body.classList.add('ready');
}
window.NobiApp = { setLang(l) { LANG = l; applyLang(); if (document.body.dataset.screen === 'home') renderHome(); }, get levels() { return STAGES ? STAGES.levels : []; }, skinId, closeClear, get LANG() { return LANG; }, t, get board() { return board; }, ensureBoard, get G() { return G; }, play, playDaily, openRules, show, E: HE, B: HB, SND, get theme() { return DB.theme; }, applyTheme, get DB() { return DB; }, get M() { return M; }, pxLogo };
boot();
})();
