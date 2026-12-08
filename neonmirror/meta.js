/* ネオンミラー — rewards and the character collection (2026-12-02), like まいにち数独 / さんすうクロス:
   coins for clears (today's puzzles with the streak bonus, stages by their stars), the daily stamp card, the welcome gift,
   month medals, ★-ranking rewards, collection rewards, titles, the gacha (first ten-pull free, once) and the character book.

   Characters: the shared collection (shared/chars, SharedChars). Who owns what = まいにち数独's save + the shared ledger
   (SC.view()); this game never writes まいにち数独's save — it adds to the ledger (SC.writeLedger / SC.grant / SC.setIcon).
   Prices, rates, refunds and rewards: shared/gacha-econ.js (AtlasGachaEcon), the same numbers for the three games.
   NeonMirrorMetaInit(C) is called by app.js with what it needs (texts, the save, the modal, coins…) and returns the pieces. */
(function () {
'use strict';
window.NeonMirrorMetaInit = function (C) {
const { t, esc, save, SND, openModal, closeModal, toast, COIN, fmtN, coinPill, coinFly, bumpCoins, earn, wallet } = C;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const SC = window.SharedChars || null, GE = window.AtlasGachaEcon || null, DB = () => C.DB, DD = () => C.DD;
const LANG = () => C.LANG;
const RORD = ['UR', 'SSR', 'SR', 'R', 'N'];
const pad2 = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const today = () => ymd(new Date());
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number), x = new Date(y, m - 1, d); x.setDate(x.getDate() + n); return ymd(x); };
const thisMonth = () => today().slice(0, 7);
const fmtMonth = ym => { try { const [y, m] = ym.split('-').map(Number); return new Intl.DateTimeFormat(LANG(), { year: 'numeric', month: 'long' }).format(new Date(y, m - 1, 1)); } catch (e) { return ym; } };
const hap = p => { if (DB().vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
const ok = !!(SC && GE && SC.list && SC.list.length);

/* ---------------- coins for clears ---------------- */
// today's puzzles: about まいにち数独's day (easy + normal + hard ≈ 970 before the streak bonus); a hint costs a fifth (at least 40%
// stays); the streak (days in a row with a daily puzzle) adds GE.streakBonus % (5 % a day from day 2, up to +50 %)
const DAILY_BASE = { e: 220, m: 320, h: 430 };
function dailyCoins(tier, hints, streak) {
  const base = DAILY_BASE[tier] * Math.max(.4, 1 - .2 * (hints | 0)), bonus = GE ? GE.streakBonus(streak) : 0;
  return { base: Math.round(base), bonus, total: Math.round(base * (1 + bonus / 100)) };
}
// stages: the first clear 30, and 20 for every ★ more than the best so far (a whole stage at ★★★ = 90); completing a level 300
const stageCoins = (oldStars, stars, first) => (first ? 30 : 0) + 20 * Math.max(0, stars - (oldStars | 0));
const LEVEL_DONE = 300;

/* ---------------- streak, day medals, month medals (まいにち数独's rule) ---------------- */
const DT = { e: 1, m: 2, h: 3 };
function dayTier(ds) { const r = DD().days[ds]; if (!r) return 0; let m = 0; for (const k of ['e', 'm', 'h']) if (r[k]) m = Math.max(m, DT[k]); return m; }
function monthMedals(ym) {   // 3 days in a row / 7 days in a row / every day of the month; the colour = the level kept up
  const [y, m] = ym.split('-').map(Number), nd = new Date(y, m, 0).getDate(), td = today(), tiers = [];
  for (let d = 1; d <= nd; d++) tiers.push(dayTier(ym + '-' + pad2(d)));
  const longest = k => { let b = 0, r = 0; for (const x of tiers) { r = x >= k ? r + 1 : 0; b = Math.max(b, r); } return b; };
  const out = { 3: 0, 7: 0, all: 0, days: tiers.filter(Boolean).length, nd };
  for (let k = 1; k <= 3; k++) { if (longest(k) >= 3) out[3] = k; if (longest(k) >= 7) out[7] = k; if (tiers.every(x => x >= k) && ym + '-' + pad2(nd) <= td) out.all = k; }
  return out;
}

/* ---------------- the characters (shared collection) ---------------- */
const RO = ok ? SC.list : [];
const rarityOf = i => SC.rarity(i);
const ownedMap = () => { if (!ok) return {}; const ch = SC.view().ch, o = {}; for (const k in ch) if (SC.ok(+k) && ch[k] > 0) o[+k] = ch[k]; return o; };
const bookList = () => RO.map((d, i) => i).filter(i => rarityOf(i) !== 'SP');
const ownedBook = () => { const o = ownedMap(); return bookList().filter(i => o[i]); };
function myIcon() { if (!ok) return -1; const W = SC.view(); if (W.icon >= 0 && W.ch[W.icon] > 0) return W.icon; const m = ownedBook(); return m.length ? m[0] : -1; }
const iconNum = () => { const i = myIcon(); return i >= 0 ? SC.num(i) : 0; };
const chImg = (i, cls) => SC.img(i, { cls: 'chimg ' + (cls || ''), lang: LANG() });
const chBust = i => SC.img(i, { bust: true, cls: 'chimg', lang: LANG(), eager: true });
const rar = r => `<span class="rar ${r}">${r}</span>`;
function avatarHtml() { const i = myIcon(); return i >= 0 ? `<span class="pavc r-${rarityOf(i)}">${chBust(i)}</span>` : C.lineAvatar(); }
const rankAvatar = i => { if (!ok || i == null) return ''; const k = SC.fromNum(i | 0); return k >= 0 ? `<span class="rav">${chBust(k)}</span>` : ''; };

/* ---------------- more achievements: month medals, ★ ranking, collection, stamps ---------------- */
// tier here 0 bronze … 3 purple (GE.ACH_REW[tier + 1])
const rew = tier => GE ? GE.ACH_REW[tier + 1] : 0;
function extraAch() {
  const A = [], D = DB();
  const add = (g, id, done, tier, ic, name, v, n, coins) => A.push({ id, g, done: !!done, tier, ic, name, v: v == null ? (done ? 1 : 0) : Math.min(v, n), n: n || 1, coins: coins != null ? coins : rew(tier), raw: true });
  // month medals: one per month and kind; the colour can rise later (the difference is paid then)
  const months = new Set(Object.keys(DD().days).map(s => s.slice(0, 7)));
  for (const ym of [...months].sort()) { const mb = monthMedals(ym); for (const k of ['3', '7', 'all']) if (mb[k]) { const tier = Math.min(3, mb[k] - 1 + (k === 'all' ? 1 : 0)); add('k', 'mo' + ym + ':' + k, true, tier, k === 'all' ? 'cal' : 'k', fmtMonth(ym) + ' · ' + t('m.' + k), null, null); A[A.length - 1].month = true; } }
  // (the ★-ranking achievements were retired on 2026-12-02 — few players yet; retireRankAch pays what was still owed)
  // the collection (the shared book, counted here; paid by this game)
  if (ok) {
    const om = ownedMap(), own = bookList().filter(i => om[i]).length, tot = bookList().length;
    [[10, 0], [30, 1], [60, 1], [120, 2], [250, 3], [tot, 3]].forEach(([n, tier], k) => add('coll', 'ic' + (k === 5 ? 'all' : n), own >= n, tier, 'face', k === 5 ? t('a.icAll') : t('a.ic', { n }), own, n));
    RORD.slice().reverse().forEach((r, k) => { const ids = SC.pool(r), have = ids.filter(i => om[i]).length; add('coll', 'rar.' + r, ids.length && have >= ids.length, [2, 2, 3, 3, 3][k], 's', t('a.rar', { r }), have, ids.length || 1, GE ? GE.COMPLETE_REW[r] : 0); });
  }
  const lg = (D.login || {}).n || 0;
  [[7, 0], [30, 1], [100, 2]].forEach(([n, tier]) => add('coll', 'login' + n, lg >= n, tier, 'stamp', t('a.login', { n }), lg, n));
  add('coll', 'pull1', (D.pulls || 0) >= 1, 0, 'gacha', t('a.pull1'), D.pulls || 0, 1);
  return A;
}

/* (2026-12-02 ユーザー「ランキングに絡む実績はまだユーザーが少ないので無くして」) the ★-ranking achievements (top 50 / 10 / 3 / 1) are
   gone; a player who had reached one and not claimed it gets its coins once, now (nothing already paid is taken back) */
function retireRankAch() {
  const D = DB(); if (D.rkRetired) return; D.rkRetired = 1;
  const br = D.bestRank || 0; let n = 0;
  if (br && GE) [50, 10, 3, 1].forEach(k => { const id = 'rk' + k; if (br <= k && !D.claim[id]) { const c = GE.rankRew(k); n += c; D.claim[id] = c; } });
  save(); if (n > 0) { earn(n); setTimeout(() => toast(t('a.coinGot', { n: fmtN(n) })), 1200); }
}
retireRankAch();

/* ---------------- titles (称号): unlocked by achievements; the player picks one ---------------- */
const TITLES = [['sprout', null], ['line10', 'c10'], ['star150', 's150'], ['lv1', 'l1'], ['daily7', 'd7'], ['streak7', 'k7'], ['clean60', 'p60'], ['line120', 'c150'], ['lv12', 'l10'], ['collector', 'ic60'], ['star1000', 's1500'], ['streak30', 'k30'], ['master', 'l20']];
function titleOpen(k, A) { const [, a] = TITLES.find(x => x[0] === k) || []; if (!a) return true; const x = (A || C.achList()).find(y => y.id === a); return !!(x && x.done); }
function titleNow() { const A = C.achList(); if (DB().title && titleOpen(DB().title, A)) return DB().title; let best = 'sprout'; for (const [k] of TITLES) if (titleOpen(k, A)) best = k; return best; }
function openTitles() {
  const A = C.achList(), cur = titleNow();
  openModal(`<h3>${esc(t('tt.pick'))}</h3><div class="ttl">${TITLES.map(([k]) => { const o = titleOpen(k, A); return `<button type="button" data-t="${k}" class="${k === cur ? 'on' : ''}" ${o ? '' : 'disabled'}>${o ? '' : '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'}<span>${esc(t('tt.' + k))}</span></button>`; }).join('')}</div>
    <p class="anote">${esc(t('tt.lock'))}</p><div class="mact"><button class="btn go" id="ttOk">${esc(t('close'))}</button></div>`, 'ttlm');
  $$('.ttl button').forEach(b => b.onclick = () => { DB().title = b.dataset.t; save(); $$('.ttl button').forEach(x => x.classList.toggle('on', x === b)); C.renderProfile(); });
  $('#ttOk').onclick = closeModal;
}

/* ---------------- the daily stamp card and the welcome gift ---------------- */
// (2026-12-09 ユーザー「スタンプをリッチな感じにしたい」) the card is a wall of neon signs: each day a small sign of its own in its own
// colour (a cocktail glass, a star, a heart, a prism, a bolt, a moon; the seventh a gold gift box on a double panel), unlit
// glass tubes until the day's visit switches it on (today's flickers on). app.css "neon stamp card".
const STAMP_NEON = [
  { c: '#ff4fc8', d: 'M9 10h30L24 26zM24 26v13M16 39h16M30 10l4-5M14.5 15h19' },
  { c: '#36e3ff', d: 'M24 7l5.2 10.6 11.6 1.7-8.4 8.2 2 11.6L24 33.6l-10.4 5.5 2-11.6-8.4-8.2 11.6-1.7z' },
  { c: '#ff6a8e', d: 'M24 39C11 30 7.5 23 7.5 17.5a8.2 8.2 0 0 1 16.5-2.3 8.2 8.2 0 0 1 16.5 2.3C40.5 23 37 30 24 39z' },
  { c: '#b48bff', d: 'M24 7l15 15-15 19L9 22zM9 22h30M17 22l7 19 7-19M17 22l7-15 7 15' },
  { c: '#ffe23a', d: 'M27.5 5L12 27h11.5l-3 16L36 20.5H24.5z' },
  { c: '#7dffe0', d: 'M30 8.5a15.5 15.5 0 1 0 10 25.6A13 13 0 0 1 30 8.5zM36 12.5v5M33.5 15h5' },
  { c: '#ffc14a', d: 'M10 22h28v17H10zM8 15h32v7H8zM24 15v24M24 15c-3.5-6.5-11-6.8-10.6-1.6.3 2.6 6 1.6 10.6 1.6zM24 15c3.5-6.5 11-6.8 10.6-1.6-.3 2.6-6 1.6-10.6 1.6z' },
];
// a sign: the glass tube (always there), and when lit the light — a wide soft glow, the coloured tube, its white-hot core
function neonStamp(i, lit) {
  const d = STAMP_NEON[i].d;
  return `<svg viewBox="5 4 38 38" aria-hidden="true"><path class="nt" d="${d}"/>${lit ? `<path class="ng" d="${d}"/><path class="nl" d="${d}"/><path class="nk" d="${d}"/>` : ''}</svg>`;
}
function loginCheck() {
  if (!ok) return false;
  const D = DB(), td = today(); D.login = D.login || { last: '', n: 0 }; if (D.login.last === td) return false;
  // paid as soon as the card opens (closing it any way loses nothing)
  D.login.last = td; D.login.n = (D.login.n || 0) + 1; save();
  const k = (D.login.n - 1) % 7, coins = GE.STAMP[k]; earn(coins);
  setTimeout(() => {
    openModal(`<div class="ahd"><h3>${esc(t('login.t'))}</h3>${coinPill(coins)}</div><div class="stampcard nsign">${GE.STAMP.map((c, i) => `<div class="sc s${i + 1}${i < k ? ' done' : ''}${i === k ? ' now' : ''}${i === 6 ? ' big' : ''}" style="--nc:${STAMP_NEON[i].c}"><small>${esc(t('login.day', { n: i + 1 }))}</small><span class="sp">${neonStamp(i, i <= k)}</span><span class="sv">${COIN}${fmtN(c)}</span></div>`).join('')}</div>
      <p class="anote">${esc(t('login.d'))}</p><div class="mact"><button class="btn go" id="lgOk">${COIN}<span>${esc(t('a.claim'))} +${fmtN(coins)}</span></button></div>`, 'stampm');
    setTimeout(() => { if (SND.stamp) SND.stamp(); hap(18); }, 380);
    $('#lgOk').onclick = e => { coinFly(e.currentTarget, coins); setTimeout(() => { if ($('#lgOk')) closeModal(); C.renderProfile(); }, 900); }; // the close waits for the coins to fly: only if the stamp card is still shown
  }, 450);
  return true;
}
// when there is no まいにち数独 player in this browser yet: its starter coins, once (the same gift as there)
function welcomeGift() {
  if (!ok) return false;
  const D = DB(); if (D.gift) return false;
  D.gift = 1; save();
  const sd = (() => { try { return JSON.parse(localStorage.getItem(SC.SAVE) || 'null'); } catch (e) { return null; } })();
  if (sd && sd.prof) return false;
  earn(GE.STARTER);
  setTimeout(() => { toast(t('gift.t') + ' +' + fmtN(GE.STARTER)); bumpCoins(); }, 900);
  return true;
}
// the renewal of the shared book: one notice if this browser's old まいにち数独 characters were paid back (SC.view().mig)
function migNote() {
  const D = DB(); if (!ok || D.migSeen) return false;
  const W = SC.view(), m = W.mig; D.migSeen = 1; save();
  if (!(m && m.n) || !window.SharedCharsI18n) return false;
  const T = (k, v) => SharedCharsI18n.t(k, LANG(), v);
  openModal(`<h3>${esc(T('mig.title'))}</h3><div class="mbook">${SC.STARTERS.slice(0, 5).map((i, k) => `<span style="--k:${k}">${chBust(i)}</span>`).join('')}</div><p>${esc(T('mig.lead') || T('mig.mx'))}</p>
    <div class="mrow tot"><span>${esc(T('mig.total'))}</span><b>${COIN}${fmtN(m.coins)}</b></div><div class="mact"><button class="btn go" id="mgOk">${esc(T('ok'))}</button></div>`, 'migm');
  $('#mgOk').onclick = closeModal;
  return true;
}

/* ---------------- the shared skins (shared/skins, SharedSkins): the home background, the same as まいにち数独 / さんすうクロス.
   Owned / worn through the shared ledger (sk, skin); the page's colours follow the skin's page colour (app.js skinVars). ---------------- */
const SSK = window.SharedSkins || null;
let SKP = null;   // a skin being tried on (from a gacha result)
const skOwned = () => (ok && SC.view().sk) || {};
const skWorn = () => { if (!ok) return ''; const W = SC.view(); return W.skin && (W.sk || {})[W.skin] ? W.skin : ''; };
function skinNow() { if (!SSK) return null; const id = SKP !== null ? SKP : skWorn(); return id ? SSK.info(id) : null; }
function applySkin() {
  const I = skinNow(); if (C.onSkin) C.onSkin(I);
  const el = document.querySelector('.bgscene'); if (!el || !SSK) return;
  el.classList.toggle('ssk', !!I); SSK.layer(el, I ? I.id : '');
  document.body.classList.toggle('sskon', !!I); document.body.classList.toggle('sskdark', !!(I && I.dark));
}
function skinCtx() {
  return { lang: LANG(), cost: GE ? GE.COST : 300, cost10: GE ? GE.COST10 : 2700, dup: GE ? GE.DUP_REFUND : {}, tabs: true,
    pts: () => SC.view().pts, pay: n => { if (SC.view().pts < n) return false; SC.writeLedger(L => { L.spend = (L.spend | 0) + n; }); return true; },
    refund: n => SC.writeLedger(L => { L.refund = (L.refund | 0) + n; }), owned: skOwned, add: ids => SC.writeLedger(L => { L.sk = L.sk || {}; ids.forEach(id => { L.sk[id] = 1; }); }),
    worn: skWorn, wear: id => { SKP = null; SC.writeLedger(L => { L.skin = id || ''; }); if (SSK.mirror) SSK.mirror(id); applySkin(); },
    preview: id => { SKP = id || ''; applySkin(); if (!id) SKP = null; }, onChange: () => bumpCoins(), onClose: () => C.renderProfile(), toChars: () => openGacha() };
}
const openSkinPicker = () => { if (SSK) { closeModal(); setTimeout(() => SSK.openPicker(skinCtx()), 60); } };
const skT = k => window.SharedCharsI18n ? SharedCharsI18n.t(k, LANG()) : k;
const hsT = k => window.SharedCharsI18n ? SharedCharsI18n.t({ title: 'sk.tab.sk', pick: 'sk.picker', ga: 'sk.tab.sk' }[k] || k, LANG()) : k;
applySkin();
addEventListener('resize', () => { clearTimeout(applySkin.t); applySkin.t = setTimeout(applySkin, 200); });
addEventListener('storage', e => { if (SC && (SC.isLedgerKey(e.key) || e.key === SC.SAVE)) applySkin(); });

/* ---------------- the gacha ---------------- */
// the machine: a glass dome of ink capsules on a stand; the capsules carry the line figures of the game
function machineSvg() {
  const caps = [[68, 96, 'var(--acc)'], [104, 108, '#ff9fb8'], [128, 82, '#8fc4ff'], [84, 66, '#ffd36b'], [114, 52, '#c7a8ff'], [58, 122, '#9fe0b4'], [138, 114, 'var(--acc2)'], [96, 128, '#ffb36b'], [88, 94, '#8fc4ff'], [122, 124, '#ff9fb8']];
  return `<svg class="machine" id="mach" viewBox="0 0 200 240" aria-hidden="true"><defs>
    <radialGradient id="hgGlass" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".7" stop-color="#f2f7f3" stop-opacity=".5"/><stop offset="1" stop-color="#d4e2da" stop-opacity=".6"/></radialGradient>
    <linearGradient id="hgBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--acc)"/><stop offset="1" stop-color="var(--acc2)"/></linearGradient></defs>
    <ellipse cx="100" cy="232" rx="78" ry="7" fill="#000" opacity=".12"/>
    <rect x="30" y="198" width="140" height="28" rx="10" fill="#fffdf6" stroke="#2b3530" stroke-width="3"/><path d="M44 212h112" stroke="var(--acc)" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9"/>
    <path d="M42 132h116l-6 68H48z" fill="url(#hgBody)" stroke="#2b3530" stroke-width="3.4" stroke-linejoin="round"/>
    <rect x="58" y="142" width="84" height="20" rx="10" fill="#fffdf6" stroke="#2b3530" stroke-width="2.4"/><path d="M76 152h48" stroke="#d39a62" stroke-width="5"/><path d="M82 149.5v5M88 149.5v5M94 149.5v5M100 149.5v5M106 149.5v5M112 149.5v5M118 149.5v5" stroke="#a8703f" stroke-width="1.2"/><circle cx="70" cy="152" r="6.5" fill="#86c77d" stroke="#f4e3b8" stroke-width="2.6"/><circle cx="130" cy="152" r="6.5" fill="#86c77d" stroke="#f4e3b8" stroke-width="2.6"/>
    <rect x="80" y="172" width="40" height="22" rx="7" fill="#2b3530" opacity=".85"/>
    <g class="crank"><circle cx="146" cy="178" r="13" fill="#ffcf4d" stroke="#2b3530" stroke-width="3"/><path d="M146 170v16M138 178h16" stroke="#e5533f" stroke-width="4" stroke-linecap="round"/></g>
    <circle cx="100" cy="78" r="68" fill="#fffdf6" stroke="#2b3530" stroke-width="3.4"/>
    <g class="caps">${caps.map(([x, y, c]) => `<g><circle cx="${x}" cy="${y}" r="13" fill="${c}" stroke="#2b3530" stroke-width="2"/><path d="M${x - 13} ${y}a13 13 0 0 0 26 0z" fill="#fff" opacity=".75"/><path d="M${x - 13} ${y}h26" stroke="#2b3530" stroke-width="1.4"/><path d="M${x - 6} ${y - 4}l4-5 4 4 4-3" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g>`).join('')}</g>
    <circle cx="100" cy="78" r="68" fill="url(#hgGlass)" stroke="#2b3530" stroke-width="3.4"/>
    <ellipse cx="70" cy="44" rx="20" ry="9" fill="#fff" opacity=".75" transform="rotate(-32 70 44)"/>
    <path d="M86 6h28v14H86z" fill="var(--acc2)" stroke="#2b3530" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="13" r="3" fill="#fff"/>
  </svg>`;
}
let pulling = false;
const freeTen = () => ok && GE.free10.available(DB());
const tenBtn = W => freeTen()
  ? `<button type="button" class="btn gbtn ten free" id="ga10"><b>${esc(t('ga.free10'))}</b><small>${esc(t('ga.free10s'))}</small><i class="gfree">${esc(t('ga.freeTag'))}</i></button>`
  : `<button type="button" class="btn gbtn ten" id="ga10" ${W.pts < GE.COST10 ? 'disabled' : ''}><b>${esc(t('ga.ten'))}</b><small>${COIN}${fmtN(GE.COST10)}</small></button>`;
function openGacha() {
  if (!ok) { toast('…'); return; }
  const W = wallet();
  openModal(`<div class="ahd"><h3>${esc(t('ga.title'))}</h3>${coinPill()}</div><div class="gacha-b"><div class="gstage">${machineSvg()}<div class="gside">
      <div class="gbtns"><button type="button" class="btn gbtn" id="ga1" ${W.pts < GE.COST ? 'disabled' : ''}><b>${esc(t('ga.one'))}</b><small>${COIN}${fmtN(GE.COST)}</small></button>${tenBtn(W)}</div>
      <p class="anote">${SC ? SC.nw(esc(t('ga.tenNote'))) : esc(t('ga.tenNote'))}</p><div class="rates"><b>${esc(t('ga.rates'))}</b>${GE.RATES.map(([k, p]) => `<span>${rar(k)} ${(p * 100).toFixed(1)}%</span>`).join('')}</div>
      <p class="anote">${esc(t('ga.share'))}${SSK ? ' · ' + esc(hsT('ga')) : ''}</p><button type="button" class="btn ghost sm" id="gaZk">${esc(t('zk.title'))} ${ownedBook().length}/${bookList().length}</button></div></div></div>`, 'gacham');
  $('#ga1').onclick = () => pull(1); $('#ga10').onclick = () => pull(10);
  $('#gaZk').onclick = () => { closeModal(); setTimeout(openZukan, 60); };
}
function rollRarity(minSR) { const rates = minSR ? GE.RATES.filter(([r]) => ['UR', 'SSR', 'SR'].includes(r)) : GE.RATES; let x = Math.random() * rates.reduce((a, [, p]) => a + p, 0); for (const [r, p] of rates) { if (x < p) return r; x -= p; } return rates[rates.length - 1][0]; }
function rollChar(minSR) { for (let k = 0; k < 8; k++) { const ids = SC.pool(rollRarity(minSR)); if (ids.length) return ids[(Math.random() * ids.length) | 0]; } return SC.pool('N')[0]; }
function pull(n) {
  if (pulling) return;
  const D = DB(), free = n === 10 && freeTen(), cost = free ? 0 : n === 10 ? GE.COST10 : GE.COST, W = wallet();
  if (W.pts < cost) { toast(t('ga.short')); return; }
  pulling = true;
  if (free) { GE.free10.use(D); save(); }   // recorded before the roll: a second tap cannot use it twice
  // one gacha for characters and skins (2026-12-02, like the atlas): the rarity first, then any character or skin of it
  const roll = minSR => { const O = ['N', 'R', 'SR', 'SSR', 'UR']; for (let i = O.indexOf(rollRarity(minSR)); i >= 0; i--) { const r = O[i], ch = SC.pool(r), sk = SSK ? SSK.pool(r) : [], m = ch.length + sk.length; if (!m) continue; const k = (Math.random() * m) | 0; return k < ch.length ? { c: ch[k], r } : { s: sk[k - ch.length], r }; } return { c: SC.pool('N')[0], r: 'N' }; };
  const res = []; for (let k = 0; k < n; k++) res.push(roll(false));
  if (n === 10 && !res.some(x => ['SR', 'SSR', 'UR'].includes(x.r))) res[9] = roll(true);
  const have = Object.assign({}, ownedMap()), haveSk = Object.assign({}, skOwned()); let refund = 0;
  const out = res.map(x => { if (x.s) { const was = haveSk[x.s] ? 1 : 0; haveSk[x.s] = 1; const rf = was ? GE.DUP_REFUND[x.r] : 0; refund += rf; return { s: x.s, r: x.r, isNew: !was, refund: rf }; }
    const i = x.c, was = have[i] || 0; have[i] = was + 1; const rf = was ? GE.DUP_REFUND[x.r] : 0; refund += rf; return { i, r: x.r, isNew: !was, refund: rf }; });
  SC.writeLedger(L => { L.spend = (L.spend | 0) + cost; L.refund = (L.refund | 0) + refund; });
  { const sks = out.filter(o => o.s && o.isNew).map(o => o.s); if (sks.length) SC.writeLedger(L => { L.sk = L.sk || {}; sks.forEach(id => { L.sk[id] = 1; }); }); }
  const chs = out.filter(o => !o.s);
  SC.grant(chs.map(o => o.i));
  if (chs.length && (myIcon() < 0 || !(SC.view().icon >= 0))) { const best = chs.reduce((a, o) => RORD.indexOf(o.r) < RORD.indexOf(a.r) ? o : a, chs[0]); SC.setIcon(best.i); }
  D.pulls = (D.pulls || 0) + n; save();
  const top = out.reduce((a, o) => RORD.indexOf(o.r) < RORD.indexOf(a) ? o.r : a, 'N');
  const m = $('#mach'); if (m) { m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake'); }
  if (SND.rumble) SND.rumble(); hap([20, 40, 20]);
  setTimeout(() => reveal(out, top), 900);
}
const CAPC = { N: ['#eef3ef', '#b7c4bb'], R: ['#d4ecff', '#5fb0e8'], SR: ['#f1f4f9', '#9aa6b8'], SSR: ['#fff0b8', '#e09b12'], UR: ['#ffe0f5', '#b07ad6'] };
/* the reveal of a pull: a close button in the corner; Esc and back close it too */
const revealX = () => { const ov = $('#greveal'); if (!ov || ov.hidden || ov.querySelector('.grx')) return; const xl = window.SharedCharsI18n ? SharedCharsI18n.t('x', LANG()) : '×'; ov.insertAdjacentHTML('beforeend', `<button type="button" class="grx" aria-label="${esc(xl)}" title="${esc(xl)}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>`); ov.querySelector('.grx').onclick = e => { e.stopPropagation(); closeReveal(); }; };
addEventListener('keydown', e => { const ov = $('#greveal'); if (e.key === 'Escape' && !(window.SharedTalk && SharedTalk.isOpen) && ov && !ov.hidden && ov.classList.contains('on')) { e.preventDefault(); e.stopImmediatePropagation(); closeReveal(); } }, true);
addEventListener('popstate', () => { const ov = $('#greveal'); if (ov && !ov.hidden && ov.classList.contains('on')) closeReveal(); }, true);
function reveal(out, top) {
  let ov = $('#greveal'); if (!ov) { ov = document.createElement('div'); ov.id = 'greveal'; document.body.appendChild(ov); }
  const [c1, c2] = CAPC[top], rare = top === 'SSR' || top === 'UR';
  ov.className = 'greveal on r-' + top; ov.hidden = false; setTimeout(revealX, 0);
  const rays = rare ? `<svg class="rays" viewBox="-100 -100 200 200">${Array.from({ length: 18 }, (_, k) => { const a = k * Math.PI / 9; return `<path d="M0 0L${(Math.cos(a - .07) * 100).toFixed(1)} ${(Math.sin(a - .07) * 100).toFixed(1)}L${(Math.cos(a + .07) * 100).toFixed(1)} ${(Math.sin(a + .07) * 100).toFixed(1)}Z" fill="${top === 'UR' ? ['#ff9fd0', '#ffe27a', '#9fe6c4', '#9fcfff'][k % 4] : '#ffe27a'}" opacity=".5"/>`; }).join('')}</svg>` : '';
  // the capsule: a line is drawn round it (one stroke, the game's gesture), then it opens
  ov.innerHTML = `${rays}<div class="capwrap"><svg class="cap" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="${c2}" stroke="#2b3530" stroke-width="3"/><path d="M6 50a44 44 0 0 0 88 0z" fill="${c1}" stroke="#2b3530" stroke-width="3"/><path d="M6 50h88" stroke="#2b3530" stroke-width="3"/><ellipse cx="32" cy="28" rx="12" ry="6" fill="#fff" opacity=".7" transform="rotate(-30 32 28)"/><circle class="ring" cx="50" cy="50" r="48" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" pathLength="1"/></svg></div><div class="tap">${esc(t('ga.tap'))}</div>`;
  let opened = false;
  const open = () => {
    if (opened) return; opened = true;
    ov.querySelector('.cap').classList.add('open');
    if (rare) { if (SND.rare) SND.rare(); hap(top === 'UR' ? [40, 60, 40, 60, 80] : [30, 40, 30]); } else if (SND.pop) SND.pop();
    setTimeout(() => {
      ov.innerHTML = `${rays}<div class="gcards${out.length > 1 ? ' ten' : ''}">${out.map((o, k) => o.s ? `<div class="gcard r-${o.r} skin" style="animation-delay:${k * .09}s"><i class="tape"></i><div class="ic"><img src="${SSK.thumb(o.s)}" alt=""></div>${rar(o.r)}<b>${esc(SSK.name(o.s, LANG()))}</b><button type="button" class="try" data-try="${o.s}">${esc(hsT('try'))}</button>${o.isNew ? '<span class="new">NEW</span>' : `<span class="dup">${esc(t('ga.dup', { n: fmtN(o.refund) }))}</span>`}</div>` : `<div class="gcard r-${o.r}" style="animation-delay:${k * .09}s"><i class="tape"></i><div class="ic">${chImg(o.i)}</div>${rar(o.r)}<b>${esc(SC.name(o.i, LANG()))}</b><small class="ct">${esc(SC.title(o.i, LANG()))}</small>${o.isNew ? '<span class="new">NEW</span>' : `<span class="dup">${esc(t('ga.dup', { n: fmtN(o.refund) }))}</span>`}${(o.r === 'SSR' || o.r === 'UR') && out.length === 1 ? '<svg class="maru" viewBox="0 0 100 100"><path d="M50 8C20 6 6 30 8 54s26 40 50 38 36-22 34-46S70 4 40 10" fill="none" stroke="#e5533f" stroke-width="3.4" stroke-linecap="round" pathLength="1"/></svg>' : ''}</div>`).join('')}</div><div class="gbtns gr"><button type="button" class="btn ghost" id="grSet">${esc(t('ga.set'))}</button><button type="button" class="btn go" id="grOk">OK</button></div>`;
      $('#grOk').onclick = closeReveal; revealX();
      $$('#greveal .gcard').forEach((c, k) => { const o = out[k]; if (o && !o.s) { c.style.cursor = 'pointer'; c.onclick = e => { if (e.target.closest('button')) return; e.stopPropagation(); talk(o.i, c.querySelector('.ic')); }; } });
      const chs2 = out.filter(o => !o.s);
      $('#grSet').onclick = () => { const best = chs2.reduce((a, o) => RORD.indexOf(o.r) < RORD.indexOf(a.r) ? o : a, chs2[0]); SC.setIcon(best.i); closeReveal(); };
      if (!chs2.length) $('#grSet').hidden = true;
      $$('#greveal [data-try]').forEach(b => b.onclick = e => { e.stopPropagation(); const id = b.dataset.try; closeReveal(); closeModal(); setTimeout(() => SSK.tryOn(skinCtx(), id), 60); });
    }, 460);
  };
  ov.onclick = e => { if (!opened && !e.target.closest('button')) open(); };
  setTimeout(open, rare ? 1700 : 1050);
}
function closeReveal() {
  const ov = $('#greveal'); ov.className = 'greveal'; ov.innerHTML = ''; ov.hidden = true; pulling = false;
  const W = wallet(); $$('.coinpill b').forEach(b => { b.textContent = fmtN(W.pts); b.dataset.v = W.pts; });
  const g1 = $('#ga1'), g10 = $('#ga10'); if (g1) g1.disabled = W.pts < GE.COST;
  if (g10) { if (g10.classList.contains('free') && !freeTen()) { g10.outerHTML = tenBtn(W); const n10 = $('#ga10'); if (n10) n10.onclick = () => pull(10); } else if (!freeTen()) g10.disabled = W.pts < GE.COST10; }
  const z = $('#gaZk'); if (z) z.textContent = `${t('zk.title')} ${ownedBook().length}/${bookList().length}`;
  C.renderProfile();
}

/* ---------------- the character book ---------------- */
let zkMode = 'mine', zkRar = 'all', zkSel = -1;
function openZukan() {
  if (!ok) { toast('…'); return; }
  openModal(`<div class="ahd"><h3>${esc(t('zk.title'))}</h3>${coinPill()}</div><div class="atabs zt" id="zkTabs"></div><div id="zkBody"></div>
    <div class="mact"><button class="btn go" id="zkGa">${esc(t('ga.btn'))}</button></div>`, 'zkm');
  $('#zkGa').onclick = () => { closeModal(); setTimeout(openGacha, 60); };
  const draw = () => {
    const own = ownedMap(), cur = myIcon();
    $('#zkTabs').innerHTML = [['mine', skT('zk.mine')], ['book', skT('zk.book')], ...(SSK ? [['skin', hsT('title')]] : [])].map(([k, l]) => `<button type="button" data-k="${k}" class="${k === zkMode ? 'on' : ''}">${esc(l)}</button>`).join('');
    if (zkMode === 'skin' && SSK) { const ctx = skinCtx(); $('#zkBody').innerHTML = SSK.bookHtml(ctx); SSK.wireBook($('#zkBody'), ctx, draw); $$('#zkTabs button').forEach(b => b.onclick = () => { zkMode = b.dataset.k; draw(); }); return; }
    let ids = zkRar === 'all' ? RO.map((d, i) => i).filter(i => rarityOf(i) !== 'SP' || own[i]) : SC.byRarity(zkRar);
    const total = ids.filter(i => rarityOf(i) !== 'SP').length, have = ids.filter(i => own[i] && rarityOf(i) !== 'SP').length;
    if (zkMode === 'mine') ids = ids.filter(i => own[i]).sort((x, y) => RORD.indexOf(rarityOf(x)) - RORD.indexOf(rarityOf(y)) || x - y);
    if (zkSel < 0 || !own[zkSel]) zkSel = cur >= 0 ? cur : (ids.find(i => own[i]) ?? -1);
    const det = zkSel >= 0 && own[zkSel] ? `<div class="zdet r-${rarityOf(zkSel)}"><div class="ic">${chImg(zkSel, 'big')}</div><div class="zd">${rar(rarityOf(zkSel))} <small class="num">No.${String(zkSel + 1).padStart(3, '0')} · ×${own[zkSel]}</small><b>${esc(SC.name(zkSel, LANG()))}</b><em>${esc(SC.title(zkSel, LANG()))}</em><p>${esc(SC.desc(zkSel, LANG()))}</p>${cur === zkSel ? `<span class="anote">${esc(t('zk.current'))}</span>` : `<button type="button" class="btn go sm" id="zkSet">${esc(t('ga.set'))}</button>`}</div></div>` : '';
    const A = C.achList().filter(a => a.g === 'coll' && /^(ic|rar)/.test(a.id));
    const zrew = `<div class="zrew"><b>${esc(t('zk.rew'))}</b>${A.map(a => `<span class="${a.done ? (DB().claim[a.id] ? 'got' : 'ready') : ''}" title="${esc(a.name)}">${C.medal(a)}<small>${esc(a.name)}</small><em>${a.done && DB().claim[a.id] ? '✓' : `${COIN}${fmtN(a.coins)}`}</em></span>`).join('')}</div>`;
    $('#zkBody').innerHTML = det + zrew + `<div class="chips">${['all', ...RORD].map(r => `<button type="button" data-r="${r}" class="${r === zkRar ? 'on' : ''}">${r === 'all' ? esc(t('zk.all')) : r}</button>`).join('')}</div>
      <div class="zk-top"><span class="abar"><i style="width:${(have / Math.max(1, total) * 100).toFixed(1)}%"></i></span><b class="num">${have}/${total}</b></div>
      ${ids.length ? `<div class="zk mx">${ids.map(i => own[i] ? `<button type="button" data-i="${i}" class="r-${rarityOf(i)}${i === cur ? ' eq' : ''}${i === zkSel ? ' sel' : ''}" title="${esc(SC.name(i, LANG()))}">${chImg(i)}${own[i] > 1 ? `<span class="cnt">×${own[i]}</span>` : ''}</button>` : `<button type="button" disabled class="sil">${chImg(i)}<span class="no">${i + 1}</span></button>`).join('')}</div>` : `<p class="anote" style="text-align:center">${esc(t('zk.none'))}</p>`}`;
    { const zi = $('#zkBody .zdet .ic'); if (zi) { zi.style.cursor = 'pointer'; zi.onclick = () => talk(zkSel, zi); } }
    $$('#zkTabs button').forEach(b => b.onclick = () => { zkMode = b.dataset.k; draw(); });
    $$('#zkBody .chips button').forEach(b => b.onclick = () => { zkRar = b.dataset.r; draw(); });
    $$('#zkBody .zk button[data-i]').forEach(b => b.onclick = () => { zkSel = +b.dataset.i; draw(); const m = $('#modal'); if (m) m.scrollTop = 0; });
    const st = $('#zkSet'); if (st) st.onclick = () => { SC.setIcon(zkSel); draw(); C.renderProfile(); };
  };
  draw();
}

/* tap a character and it talks (shared/chars/talk.js) */
function talk(i, from, withBook) {
  if (!window.SharedTalk || !ok || !SC.ok(i)) return;
  const W = wallet();
  SharedTalk.open(i, { from, lang: LANG(), name: DB().name || '', coins: W.pts, streak: (DB().login && DB().login.n) || 0, sound: () => !!(SND && SND.on),
    actions: withBook ? [[skT('talk.book'), () => openZukan()]] : [] });
}
return { previewSkin: id => { SKP = id || ''; applySkin(); }, talk, ok, applySkin, skinNow, openSkinPicker, skT, hsT, hasSkins: !!SSK, dailyCoins, stageCoins, LEVEL_DONE, dayTier, monthMedals, extraAch, titleNow, openTitles, loginCheck, welcomeGift, migNote, openGacha, openZukan, freeTen, avatarHtml, rankAvatar, iconNum, myIcon, ownedBook, bookList };
};
})();
