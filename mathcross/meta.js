/* さんすうクロス — rewards, collection and profile (v7 2026-12-01)
   Everything around the puzzles that まいにち数独 has: scores (month / total / monthly rank), coins, the gacha and the character
   catalogue, achievements with coin rewards, "almost there", daily medals and month medals, a streak bonus, a daily stamp card
   (login reward), a welcome gift, titles, ranking rewards and collection rewards, and the claim effects.

   Coins and characters are SHARED with まいにち数独 (same site, same browser storage). まいにち数独 stays the owner of its save
   ('mainichi-sudoku-v1'); this game never writes it. Instead it writes a small ledger ('atlas-sudoku-ledger': coins earned,
   coins spent, duplicate refunds, characters gained, icon / name chosen) that まいにち数独 folds into its save the next time it
   runs (on load, when its tab comes back, and on the storage event). What this game shows is the sudoku save + the ledger.
   The gacha uses the same 500 characters (sudoku/icons.js), the same prices, rates, ten-pull guarantee and duplicate refunds. */
(function () {
'use strict';
window.MathCrossMeta = function (C) {
const { t, esc, S, save, SFX, buzz, toast, dialog, closeDlg } = C;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const SC = window.SharedChars;   // the shared character collection (shared/chars, 2026-12): the same book and the same characters as まいにち数独・ひとふでライン
const SDK = 'mainichi-sudoku-v1', LDK = 'atlas-sudoku-ledger';
const rd = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const fmtN = n => Math.round(n).toLocaleString(['ar', 'hi'].includes(C.lang()) ? 'en' : C.lang());
const pad2 = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const today = () => ymd(new Date());
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number), x = new Date(y, m - 1, d); x.setDate(x.getDate() + n); return ymd(x); };
const thisMonth = () => today().slice(0, 7);
const addMonths = (ym, n) => { const [y, m] = ym.split('-').map(Number), x = new Date(y, m - 1 + n, 1); return ymd(x).slice(0, 7); };
const fmtMonth = ym => { try { const [y, m] = ym.split('-').map(Number); return new Intl.DateTimeFormat(C.lang(), { year: 'numeric', month: 'long' }).format(new Date(y, m - 1, 1)); } catch (e) { return ym; } };
const FIRST = '2026-12-01';
const fmtMon = ym => { try { const [y, m] = ym.split('-').map(Number); return new Intl.DateTimeFormat(C.lang(), { month: 'long' }).format(new Date(y, m - 1, 1)); } catch (e) { return ym; } };

/* ---------------- the shared economy (same numbers as まいにち数独) ---------------- */
// prices, refunds and every coin reward come from the one shared file (../shared/gacha-econ.js), same as まいにち数独
const GE = window.AtlasGachaEcon;
const GACHA_COST = GE.COST, GACHA10_COST = GE.COST10, STARTER = GE.STARTER;
const RATES = GE.RATES;
const DUP_REFUND = GE.DUP_REFUND;
const RORD = ['UR', 'SSR', 'SR', 'R', 'N'];
// the ledger is append-only (one key per change, shared/chars/chars.js): never read-modify-write it here
const ledger = () => SC.ledger();
const writeLedger = f => SC.writeLedger(f);
function wallet() {   // まいにち数独's save (as if its old characters were already paid back) + the ledger: SharedChars.view()
  const V = SC.view();
  return { pts: V.pts, ch: V.ch, icon: V.icon, name: V.name, sudoku: V.sudoku, mig: V.mig, sk: V.sk || {}, skin: V.skin || '' };
}
function earn(n) { n = Math.round(n); if (n > 0) { writeLedger(L => { L.earn = (L.earn | 0) + n; }); S.coinsAll = (S.coinsAll || 0) + n; save(); } return Math.max(0, n); }

/* ---------------- scores (this game's own, like まいにち数独: month + total; coins = score) ---------------- */
S.sc = Object.assign({ tot: 0, m: {} }, S.sc || {});
S.st = Object.assign({ solved: 0, nohint: 0, perfect: 0, perfH: 0, exp: 0, early: 0, owl: 0, free: 0, fast: {} }, S.st || {});
S.ach = S.ach || {}; S.claim = S.claim || {}; S.rk = S.rk || {}; S.login = S.login || { last: '', n: 0 };
const monthScore = ym => S.sc.m[ym || thisMonth()] || 0;
let pushT = 0;
function addScore(n) {
  n = Math.round(n); if (n <= 0) return 0;
  const ym = thisMonth(); S.sc.tot += n; S.sc.m[ym] = (S.sc.m[ym] || 0) + n; save(); earn(n);
  clearTimeout(pushT); pushT = setTimeout(pushMonth, 1500);
  return n;
}
function pushMonth() { const nm = C.playerName(); if (!nm || !C.ON || !C.ON.available || !C.ON.putMonth) return; C.ON.putMonth(thisMonth(), { n: nm, i: iconNum(myIcon()), s: monthScore() }).catch(() => {}); }
// まいにち数独's dailyScore with this game's target time; past days count half; a streak adds 5% a day (up to +50%)
const LVB = { e: 100, m: 200, h: 300 };
function dailyScore(lv, r, par, streak) {
  const base = LVB[lv], speed = Math.max(0, Math.min(1, (par * 2 - r.t) / (par * 2)));
  let s = base + base * .6 * speed + (r.m ? 0 : base * .2) + (r.h ? 0 : base * .2);
  s *= Math.max(.3, 1 - r.h * .1); if (r.late) s *= .5;
  const bonus = r.late ? 0 : GE.streakBonus(streak);
  return { score: Math.round(s), bonus, total: Math.round(s * (1 + bonus / 100)) };
}
const DLV = { easy: 1, normal: 2, hard: 3, order: 3, expert: 4 };
const puzzleScore = (diff, stars, mult) => Math.round({ 1: 60, 2: 120, 3: 200, 4: 320 }[DLV[diff] || 1] * { 1: 1, 2: 1.3, 3: 1.6 }[stars] * (mult || 1));
// one call after every solve: keeps the counters the achievements read
function recordSolve(o) {
  const st = S.st, hr = new Date().getHours(); st.solved++;
  if (!o.h) st.nohint++;
  if (!o.h && !o.m) { st.perfect++; if ((DLV[o.diff] || 1) >= 3) st.perfH++; }
  if (o.diff === 'expert') st.exp++;
  if (hr >= 4 && hr < 7) st.early = 1; if (hr < 4) st.owl = 1;
  if (o.mode === 'free') st.free++;
  if (o.diff && (!st.fast[o.diff] || o.t < st.fast[o.diff])) st.fast[o.diff] = o.t;
  save();
}

/* ---------------- streak, day medals, month medals ---------------- */
const DT = { e: 1, m: 2, h: 3 };
function dayTier(ds) { const r = S.dl[ds]; if (!r) return 0; let m = 0; for (const l of ['e', 'm', 'h']) if (r[l] && !r[l].late) m = Math.max(m, DT[l]); return m; }
function streakInfo() {
  const td = today(); let cur = 0, d = dayTier(td) ? td : addDays(td, -1);
  while (dayTier(d)) { cur++; d = addDays(d, -1); }
  const days = Object.keys(S.dl).filter(dayTier).sort(); let best = 0, run = 0, prev = null;
  for (const ds of days) { run = prev && addDays(prev, 1) === ds ? run + 1 : 1; best = Math.max(best, run); prev = ds; }
  return { cur, best: Math.max(best, cur) };
}
function monthMedals(ym) {   // まいにち数独's rule: 3 days / 7 days in a row / the whole month; the colour is the level kept up
  const [y, m] = ym.split('-').map(Number), nd = new Date(y, m, 0).getDate(), td = today(), tiers = [];
  for (let d = 1; d <= nd; d++) tiers.push(dayTier(ym + '-' + pad2(d)));
  const longest = k => { let b = 0, r = 0; for (const x of tiers) { r = x >= k ? r + 1 : 0; b = Math.max(b, r); } return b; };
  const out = { 3: 0, 7: 0, all: 0, days: tiers.filter(Boolean).length, nd };
  for (let k = 1; k <= 3; k++) { if (longest(k) >= 3) out[3] = k; if (longest(k) >= 7) out[7] = k; if (tiers.every(x => x >= k) && ym + '-' + pad2(nd) <= td) out.all = k; }
  return out;
}

/* ---------------- badges (a ribbon rosette like a sticker on the notebook) and coins ---------------- */
const TIER = { 1: ['#e7a774', '#b4723f'], 2: ['#e9eef5', '#8b97a8'], 3: ['#ffe08a', '#d89a2b'], 4: ['#e8c9ff', '#9a62d0'] };
const BI = {
  check: '<path d="M-7 0l5 5 9-10" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
  flame: '<path d="M0-10c5 5 7 8 7 12a7 7 0 0 1-14 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4 0-6 2-9z" fill="#fff"/>',
  star: '<path d="M0-9l2.6 5.5 6 .8-4.4 4.2 1.1 6L0 14.6l-5.3 2.9 1.1-6-4.4-4.2 6-.8z" transform="translate(0 -2.5) scale(.95)" fill="#fff"/>',
  crown: '<path d="M-9 5l-1.5-11 5.5 5 5-8 5 8 5.5-5L9 5z" fill="#fff"/>',
  clock: '<circle r="8" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M0-4.5V0l3 2" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  book: '<path d="M-9-7h7a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2h-7zM9-7H2a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h7z" fill="#fff"/>',
  face: '<circle r="9" fill="#fff"/><circle cx="-3.2" cy="-1" r="1.4" fill="#555"/><circle cx="3.2" cy="-1" r="1.4" fill="#555"/><path d="M-3 3q3 3 6 0" stroke="#555" stroke-width="1.6" fill="none"/>',
  cal: '<rect x="-8" y="-7" width="16" height="15" rx="2.5" fill="#fff"/><path d="M-8-2h16" stroke="#999" stroke-width="1.4"/>',
  moon: '<path d="M3-9a9 9 0 1 0 6 13A7 7 0 0 1 3-9z" fill="#fff"/>',
  sun: '<circle r="5" fill="#fff"/><path d="M0-10v3M0 7v3M-10 0h3M7 0h3M-7-7l2 2M5 5l2 2M-7 7l2-2M5-5l2-2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
  heart: '<path d="M0 8s-9-5-9-11a4.5 4.5 0 0 1 9-1.5A4.5 4.5 0 0 1 9-3c0 6-9 11-9 11z" fill="#fff"/>',
  bulb: '<path d="M-5 3a7 7 0 1 1 10 0v3h-10z" fill="#fff"/><path d="M-3 9h6" stroke="#fff" stroke-width="2"/>',
  podium: '<path d="M-3-6h6v14h-6zM-10-1h6v9h-6zM4 1h6v7H4z" fill="#fff"/>',
  medals: '<circle cx="-4" cy="2" r="5" fill="#fff"/><circle cx="5" cy="-2" r="5" fill="#fff" opacity=".8"/>',
  plus: '<path d="M0-8v16M-8 0h16" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>',
  stamp: '<rect x="-8" y="-8" width="16" height="16" rx="3" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M-4 0l3 3 5-6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
};
function badge(tier, ic, cls) {
  const [l, d] = TIER[tier] || TIER[1], inner = BI[ic] || `<text y="5" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="${String(ic).length > 2 ? 9 : 12}" fill="#fff">${esc(ic)}</text>`;
  return `<svg class="bdg ${cls || ''}" viewBox="-20 -20 40 46" aria-hidden="true"><path d="M-9 10l-5 15 6-3 4 5 4-12zM9 10l5 15-6-3-4 5-4-12z" fill="${tier >= 3 ? '#c8483a' : '#5b6abf'}" opacity=".9"/>${Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8; return `<circle cx="${(Math.cos(a) * 15).toFixed(1)}" cy="${(Math.sin(a) * 15).toFixed(1)}" r="4.4" fill="${d}"/>`; }).join('')}<circle r="15" fill="${d}"/><circle r="12.5" fill="${l}"/><circle r="12.5" fill="url(#bdgShine)"/><g>${inner}</g></svg>`;
}
const COIN = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.4" fill="#e0a21e"/><circle cx="12" cy="11.4" r="9.6" fill="url(#coinG)"/><circle cx="12" cy="11.4" r="6.8" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"/><path d="M12 7v9M7.5 11.5h9" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>';
const DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="coinG" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff3b0"/><stop offset=".55" stop-color="#ffcf3f"/><stop offset="1" stop-color="#e9a514"/></radialGradient><radialGradient id="bdgShine" cx=".35" cy=".25" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".08"/></radialGradient></defs></svg>';
document.body.insertAdjacentHTML('afterbegin', DEFS);
const rar = r => `<span class="rar ${r}">${r}</span>`;
/* the characters: the shared collection (shared/chars). さんすうクロス's 101 (v9–v10) are its first 101, with the same ids. Owned =
   まいにち数独's save + the ledger (SharedChars.view); this game adds characters through the ledger (SharedChars.grant). */
const RO = SC.list, RARN = SC.RAR, CH = {}; RO.forEach((d, i) => { CH[d.id] = Object.assign({ i }, d); });
const rarityOf = id => CH[id] ? SC.rarity(CH[id].i) : 'N';
const chIds = r => SC.byRarity(r).map(SC.id);
const chName = id => CH[id] ? SC.name(CH[id].i, C.lang()) : '';
const chTitle = id => CH[id] ? SC.title(CH[id].i, C.lang()) : '';
const chDesc = id => CH[id] ? SC.desc(CH[id].i, C.lang()) : '';
const chBust = id => CH[id] ? SC.img(CH[id].i, { bust: true, cls: 'chimg', lang: C.lang(), eager: true }) : '';
const chImg = (id, cls) => CH[id] ? SC.img(CH[id].i, { cls: 'chimg ' + (cls || ''), lang: C.lang() }) : '';
// v9–v10 kept the characters in this game's save (S.mxc): moved once into the ledger as "at least this many" (idempotent)
if (S.mxc && !S.mxcMoved) {
  SC.writeLedger(L => { L.chMax = L.chMax || {}; for (const id in S.mxc) if (S.mxc[id] > 0 && CH[id]) L.chMax[id] = Math.max(L.chMax[id] | 0, S.mxc[id] | 0); if (S.icon && S.icon.startsWith('m:') && CH[S.icon.slice(2)]) L.icon2 = S.icon.slice(2); });
  S.mxcMoved = 1; delete S.mxc; save();
}
let _mx = null;   // { id: copies } owned now (rebuilt once per task)
function MXC() { if (!_mx) { const ch = wallet().ch; _mx = {}; for (const k in ch) if (SC.ok(+k) && ch[k] > 0) _mx[SC.id(+k)] = ch[k]; setTimeout(() => { _mx = null; }, 0); } return _mx; }
const owned = () => Object.keys(MXC()).filter(id => CH[id] && rarityOf(id) !== 'SP');
function myIcon() {
  const W = wallet(); if (W.icon >= 0 && W.ch[W.icon] > 0) return 'm:' + SC.id(W.icon);
  const m = owned(); return m.length ? 'm:' + m[0] : '';
}
function setIcon(id) { if (CH[id]) { SC.setIcon(CH[id].i); _mx = null; } }
function iconHtml(ic, size) { if (ic.startsWith('m:') && CH[ic.slice(2)]) return chBust(ic.slice(2)); return C.mascot('normal', size || 64); }
const iconNum = ic => ic.startsWith('m:') && CH[ic.slice(2)] ? SC.num(CH[ic.slice(2)].i) : 0;
const iconFromNum = i => { const k = SC.fromNum(i); return k >= 0 ? chBust(SC.id(k)) : ''; };
const iconSvg = (id, o) => C.mascot('normal', (o && o.size) || 64);   // (kept for callers; the old まいにち数独 icons are gone)

/* ---------------- achievements: what they are, and the coins each pays ---------------- */
const REW = GE.ACH_REW;
const RANK_REW = GE.rankRew;
function catalog() {
  const out = [], W = wallet(), own = owned(), sk = streakInfo(), PL = C.PL;
  const add = (group, id, ok, tier, ic, name, prog, coins) => out.push({ group, id, got: !!ok, tier, ic, name, prog, coins: coins != null ? coins : REW[tier] });
  const dRecs = []; for (const ds in S.dl) for (const l of ['e', 'm', 'h']) if (S.dl[ds][l]) dRecs.push(l);
  const dc = dRecs.length, hc = dRecs.filter(l => l === 'h').length;
  [[10, 1], [50, 2], [100, 3], [365, 4]].forEach(([n, ti]) => add('daily', 'dc' + n, dc >= n, ti, String(n), t('a.dc', { n }), [dc, n]));
  [[10, 1], [50, 2], [100, 3]].forEach(([n, ti]) => add('daily', 'hc' + n, hc >= n, ti, 'medals', t('a.hc', { n }), [hc, n]));
  [[3, 1], [7, 2], [30, 3], [100, 4]].forEach(([n, ti]) => add('daily', 'sk' + n, sk.best >= n, ti, 'flame', t('a.sk', { n }), [sk.best, n]));
  const tri = Object.keys(S.dl).filter(ds => ['e', 'm', 'h'].every(l => S.dl[ds][l])).length;
  [[1, 1], [10, 2], [30, 3]].forEach(([n, ti]) => add('daily', 'tri' + n, tri >= n, ti, 'cal', t('a.tri', { n }), [tri, n]));
  const stc = Object.values(C.PZ).filter(v => v > 0).length, stars = C.totalStars();
  [[25, 1], [50, 2], [100, 3], [200, 4]].forEach(([n, ti]) => add('book', 'st' + n, stc >= n, ti, String(n), t('a.st', { n }), [stc, n]));
  [[100, 1], [300, 2], [600, 4]].forEach(([n, ti]) => add('book', 'stars' + n, stars >= n, ti, 'star', t('a.stars', { n }), [stars, n]));
  PL.CHAPTERS.forEach((ch, c) => { const x = C.chStars(c); add('book', 'ch.' + ch.id, x.clear >= (PL.COURSE || PL.PER), [1, 1, 2, 2, 3, 3, 3, 4][c], 'book', t('a.ch', { c: t('ch.' + ch.id) }), [Math.min(x.clear, PL.COURSE || PL.PER), PL.COURSE || PL.PER]);   /* the course (stages 1-25) */ });
  const st = S.st;
  add('chal', 'first', st.solved >= 1, 1, 'check', t('a.first'));
  add('chal', 'perfect', st.perfect >= 1, 1, 'heart', t('a.perfect'));
  add('chal', 'perfH', st.perfH >= 1, 3, 'heart', t('a.perfH'));
  [[1, 2], [10, 3]].forEach(([n, ti]) => add('chal', 'exp' + n, st.exp >= n, ti, 'crown', t('a.exp', { n }), [st.exp, n]));
  [['easy', 1, 1], ['normal', 3, 2], ['hard', 6, 3]].forEach(([d, m, ti]) => add('chal', 'fast.' + d, st.fast[d] && st.fast[d] <= m * 60000, ti, 'clock', t('a.fast', { l: t('d.' + d), m })));
  add('chal', 'nohint50', st.nohint >= 50, 2, 'bulb', t('a.nohint', { n: 50 }), [st.nohint, 50]);
  add('chal', 'early', st.early, 1, 'sun', t('a.early'));
  add('chal', 'owl', st.owl, 1, 'moon', t('a.owl'));
  add('chal', 'ta5', S.ta && S.ta.best && S.ta.best <= 300000, 2, 'clock', t('a.ta', { m: 5 }));
  [[10, 1], [50, 2]].forEach(([n, ti]) => add('chal', 'free' + n, st.free >= n, ti, 'plus', t('a.free', { n }), [st.free, n]));
  [[10, 1], [30, 2], [60, 3], [RO.length, 4]].forEach(([n, ti]) => add('coll', 'ic' + n, own.length >= n, ti, 'face', t('a.ic', { n }), [own.length, n]));
  RORD.slice().reverse().forEach((r, k) => { const ids = chIds(r), have = ids.filter(id => MXC()[id] > 0).length; add('coll', 'rar.' + r, have >= ids.length, [3, 3, 3, 4, 4][k], 'star', t('a.rar', { r }), [have, ids.length], GE.COMPLETE_REW[r]); });
  [[7, 1], [30, 2], [100, 3]].forEach(([n, ti]) => add('coll', 'login' + n, S.login.n >= n, ti, 'stamp', t('a.login', { n }), [S.login.n, n]));
  const months = new Set(Object.keys(S.dl).map(s => s.slice(0, 7)));
  for (const ym of [...months].sort()) { const mb = monthMedals(ym); for (const k of ['3', '7', 'all']) if (mb[k]) add('month', 'mo' + ym + ':' + k, true, mb[k] + (k === 'all' ? 1 : 0), k === 'all' ? 'cal' : k, fmtMonth(ym) + ' · ' + t('m.' + k)); }
  // (the monthly-ranking achievements were retired on 2026-12-02 — few players yet; retireRankAch pays what was still owed)
  return out;
}
function syncAch() { const fresh = []; for (const a of catalog()) if (a.got && !S.ach[a.id]) { S.ach[a.id] = a.tier; fresh.push(a); } if (fresh.length) save(); return fresh; }
const pending = () => catalog().filter(a => a.got && !S.claim[a.id]);
function announce(fresh) {
  fresh.slice(0, 3).forEach((a, k) => setTimeout(() => C.toastHtml(`${badge(a.tier, a.ic)}<span><b>${esc(t('newAch'))} ${esc(a.name)}</b><small>${esc(t('reward'))} ${COIN}${fmtN(a.coins)}</small></span>`, 'ach'), 400 + k * 700));
  if (fresh.length) { setTimeout(() => SFX.ach(), 400); refreshDots(); }
}
function refreshDots() { const n = pending().length; document.body.classList.toggle('achnew', n > 0); $$('.achn').forEach(e => { e.textContent = n || ''; }); }

/* (2026-12-02 ユーザー「ランキングに絡む実績はまだユーザーが少ないので無くして」) the monthly-ranking achievements are gone; one
   reached and not yet claimed is paid now, once (nothing already paid is taken back) */
(function retireRankAch() {
  if (S.rkRetired) return; S.rkRetired = 1; let n = 0;
  for (const ym in S.rk) { const r = S.rk[ym], id = 'rk' + ym; if (!r || r > 50 || S.claim[id]) continue; const c = RANK_REW(r); n += c; S.claim[id] = c; }
  save(); if (n > 0) { earn(n); setTimeout(() => C.toastHtml(`${COIN}<span><b>${esc(t('coinGot', { n: fmtN(n) }))}</b></span>`, 'gold'), 1500); }
})();
/* ---------------- titles (称号): unlocked by achievements; the player picks one ---------------- */
const TITLES = [['sprout', null], ['daily10', 'dc10'], ['streak7', 'sk7'], ['book50', 'st50'], ['perfect', 'perfect'], ['hard50', 'hc50'], ['expert', 'exp1'], ['speed', 'fast.hard'], ['collector', 'ic60'], ['lucky', 'rar.UR|ur'], ['streak30', 'sk30'], ['book200', 'st200'], ['doctor', 'dc365']];
const hasUR = () => chIds('UR').some(id => MXC()[id] > 0);
function titleOpen(k) { const [, a] = TITLES.find(x => x[0] === k) || []; if (!a) return true; if (a === 'rank1') return Object.values(S.rk).some(r => r === 1); if (a === 'rar.UR|ur') return hasUR(); return !!S.ach[a]; }
function titleNow() { if (S.title && titleOpen(S.title)) return S.title; let best = 'sprout'; for (const [k] of TITLES) if (titleOpen(k)) best = k; return best; }

/* ---------------- coin flight + counter (the claim effect) ---------------- */
function coinFly(from, n, done) {
  const to = $$('.coinpill').reverse().find(e => e.getBoundingClientRect().width > 0) || null;
  SFX.good(); buzz([10, 30, 10]);
  if (!to || C.LITE || !from) { done && done(); bumpCoins(); return; }
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), k = Math.min(14, 4 + Math.round(Math.log2(1 + n / 50)));
  for (let i = 0; i < k; i++) {
    const c = document.createElement('i'); c.className = 'flycoin'; c.innerHTML = COIN; document.body.appendChild(c);
    const x0 = a.left + a.width / 2 + (Math.random() - .5) * a.width * .6, y0 = a.top + a.height / 2 + (Math.random() - .5) * 20;
    const x1 = b.left + 18, y1 = b.top + b.height / 2, mx = (x0 + x1) / 2 + (Math.random() - .5) * 160, my = Math.min(y0, y1) - 80 - Math.random() * 80;
    Object.assign(c.style, { left: x0 + 'px', top: y0 + 'px' });
    const an = c.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: `translate(calc(-50% + ${mx - x0}px),calc(-50% + ${my - y0}px)) scale(1.15) rotate(180deg)`, opacity: 1, offset: .45 }, { transform: `translate(calc(-50% + ${x1 - x0}px),calc(-50% + ${y1 - y0}px)) scale(.7) rotate(360deg)`, opacity: .9 }], { duration: 620 + i * 45, easing: 'cubic-bezier(.3,.6,.3,1)' });
    an.onfinish = () => { c.remove(); SFX.coin(i); if (i === k - 1) { bumpCoins(); done && done(); } };
  }
}
function bumpCoins() {
  const to = wallet().pts;
  $$('.coinpill').forEach(pill => { const el = pill.querySelector('b'); if (!el) return; const from = +(el.dataset.v || 0), t0 = performance.now();
    pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
    const step = now => { const k = Math.min(1, (now - t0) / 700), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); el.textContent = fmtN(v); if (k < 1) requestAnimationFrame(step); else el.dataset.v = to; };
    requestAnimationFrame(step); });
}
const coinPill = (sm, W) => `<span class="pfcoins coinpill${sm ? ' sm' : ''}" title="${esc(t('coinShare'))}">${COIN}<b data-v="${(W || wallet()).pts}">${fmtN((W || wallet()).pts)}</b></span>`;
function claim(ids, fromEl) {
  const C2 = catalog(), list = C2.filter(a => ids.includes(a.id) && a.got && !S.claim[a.id]); if (!list.length) return 0;
  let n = 0; list.forEach(a => { S.claim[a.id] = a.tier; n += a.coins; }); save(); earn(n);
  coinFly(fromEl, n); refreshDots();
  C.toastHtml(`${COIN}<span><b>${esc(t('coinGot', { n: fmtN(n) }))}</b><small>${esc(list.length === 1 ? list[0].name : t('claimAll'))}</small></span>`, 'gold');
  return n;
}

/* ---------------- profile band (まいにち数独's profile card) ---------------- */
let myRank = null;
function profileHtml() {
  const W = wallet(), ym = thisMonth(), nm = C.playerName(), tt = titleNow(), np = pending().length;
  const ic = myIcon(), av = iconHtml(ic, 64);
  return `<div class="pf">
    <button type="button" class="pfav" id="pfAv" aria-label="${esc(t('zukan'))}">${av}<i class="pen"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/></svg></i></button>
    <div class="pfid"><div class="pfn"><b>${esc(nm || t('guest'))}</b><button type="button" id="pfName" aria-label="${esc(t('rankName'))}"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/></svg></button></div>
      <button type="button" class="pft" id="pfTitle">${ic.startsWith('m:') ? rar(rarityOf(ic.slice(2))) : ''}<span>${esc(t('tt.' + tt))}</span></button></div>
    <div class="pfst"><div><small>${esc(t('prof.month', { m: fmtMon(ym) }))}</small><b>${fmtN(monthScore(ym))}</b></div><div><small>${esc(t('prof.total'))}</small><b>${fmtN(S.sc.tot)}</b></div><div><small>${esc(t('prof.rank'))}</small><b>${myRank ? '#' + fmtN(myRank) : '—'}</b></div></div>
    <div class="pfact">${coinPill(false, W)}
      <button type="button" class="btn sm gacha" id="pfGacha">${esc(t('gacha'))}${freeTen() ? '<i class="gdot"></i>' : ''}</button><button type="button" class="btn sm ghost" id="pfRank">${esc(t('ranking'))}</button><button type="button" class="btn sm ghost pcx" id="pfZk">${esc((window.SharedCharsI18n ? SharedCharsI18n.t('sk.dress', C.lang()) : t('zukan')))}</button><button type="button" class="btn sm ghost pcx" id="pfAch">${esc(t('ach'))}<i class="achn">${np || ''}</i></button></div>
  </div>`;
}
function wireProfile(host) {
  host.querySelector('#pfAv').onclick = () => { SFX.tap(); const m = myIcon().replace(/^m:/, ''); if (m && CH[m] && window.SharedTalk) talk(CH[m].i, host.querySelector('#pfAv img, #pfAv svg') || host.querySelector('#pfAv'), true); else openZukan(); };
  host.querySelector('#pfName').onclick = () => { SFX.tap(); C.openName(); };
  host.querySelector('#pfTitle').onclick = () => { SFX.tap(); openTitles(); };
  host.querySelector('#pfGacha').onclick = () => { SFX.tap(); openGacha(); };
  host.querySelector('#pfRank').onclick = () => { SFX.tap(); C.openRank(); };
  host.querySelector('#pfZk').onclick = () => { SFX.tap(); openZukan(); };
  host.querySelector('#pfAch').onclick = () => { SFX.tap(); openAch(); };
}
async function loadMyRank() {
  if (!C.ON || !C.ON.available || !C.ON.myMonth || !C.playerName()) return;
  const r = await C.ON.myMonth(thisMonth()).catch(() => null);
  if (r && r.me && r.rank) { myRank = r.rank; const b = $('.pfst div:nth-child(3) b'); if (b) b.textContent = '#' + fmtN(myRank); }
}
// a finished month pays out by the final rank (checked once per month, like まいにち数独's month awards)
async function checkMonthAwards() {
  if (!C.ON || !C.ON.available || !C.ON.myMonth || !C.playerName()) return;
  let ym = addMonths(thisMonth(), -1);
  for (let k = 0; k < 3 && ym >= FIRST.slice(0, 7); k++, ym = addMonths(ym, -1)) {
    if (ym in S.rk || !S.sc.m[ym]) continue;
    const r = await C.ON.myMonth(ym).catch(() => null); if (!r || r.off) return;
    S.rk[ym] = r.me && r.rank ? r.rank : 0; save();
  }
  announce(syncAch());
}

/* ---------------- "almost there" (もうすぐ達成) ---------------- */
function nearHtml(n) {
  const list = catalog().filter(a => !a.got && a.prog).map(a => Object.assign(a, { k: a.prog[0] / a.prog[1] })).sort((a, b) => b.k - a.k || a.prog[1] - b.prog[1]).slice(0, n || 3);
  const pend = pending();
  return (pend.length ? `<button type="button" class="claimbar" id="nearClaim">${COIN}<span>${esc(t('claimN', { n: pend.length }))}</span><b>${esc(t('claimAll'))}</b></button>` : '') +
    (list.length ? list.map(a => `<div class="near">${badge(a.tier, a.ic)}<div><b>${esc(a.name)}</b><div class="nbar"><i style="width:${(a.k * 100).toFixed(1)}%"></i></div></div><span><em>${Math.min(a.prog[0], a.prog[1])}/${a.prog[1]}</em><small>${COIN}${fmtN(a.coins)}</small></span></div>`).join('') : `<p class="note">${esc(t('firstTime'))}</p>`);
}
function wireNear(host) { const b = host.querySelector('#nearClaim'); if (b) b.onclick = () => { claim(pending().map(a => a.id), b); C.refresh(); }; }

/* ---------------- achievements dialog ---------------- */
let achTab = 'daily';
function openAch(tab) {
  if (tab) achTab = tab;
  const tabs = [['daily', 'ach.daily'], ['book', 'ach.book'], ['chal', 'ach.chal'], ['coll', 'ach.coll']];
  const draw = () => {
    const all = catalog(), by = g => all.filter(a => a.group === g), pend = all.filter(a => a.got && !S.claim[a.id]);
    const cell = a => `<div class="ach${a.got ? '' : ' lock'}${a.got && !S.claim[a.id] ? ' ready' : ''}">${badge(a.tier, a.ic)}<b>${esc(a.name)}</b>${a.prog && !a.got ? `<div class="nbar"><i style="width:${Math.min(100, a.prog[0] / a.prog[1] * 100).toFixed(1)}%"></i></div><small>${Math.min(a.prog[0], a.prog[1])}/${a.prog[1]}</small>` : ''}<span class="rw">${a.got && S.claim[a.id] ? esc(t('got')) : `${COIN}${fmtN(a.coins)}`}</span>${a.got && !S.claim[a.id] ? `<button type="button" class="btn sm pri" data-claim="${esc(a.id)}">${esc(t('claim'))}</button>` : ''}</div>`;
    let h = pend.length ? `<button type="button" class="claimbar big" id="achAll">${COIN}<span>${esc(t('claimN', { n: pend.length }))}</span><b>${esc(t('claimAll'))}</b></button>` : '';
    if (achTab === 'daily') {
      const sk = streakInfo();
      h += `<div class="abig">${badge(sk.cur >= 7 ? 3 : sk.cur >= 3 ? 2 : 1, 'flame', sk.cur ? '' : 'lock')}<div><b>${esc(t('streak', { n: sk.cur }))}</b><small>${esc(t('rec.bestStreak'))} ${sk.best} · ${esc(t('streakBonus', { n: Math.max(1, sk.cur), p: GE.streakBonus(sk.cur) }))}</small></div></div>`;
      h += `<h4>${esc(t('ach.month'))}</h4>`;
      let ym = thisMonth(); const ms = []; while (ym >= FIRST.slice(0, 7)) { ms.push(ym); ym = addMonths(ym, -1); }
      h += ms.map(m => { const mb = monthMedals(m); return `<div class="mrow"><div class="mn">${esc(fmtMonth(m))}<small>${mb.days}/${mb.nd} · ${esc(t('score'))} ${fmtN(monthScore(m))}</small></div><div class="mb">${[['3', 'm.3'], ['7', 'm.7'], ['all', 'm.all']].map(([k, l]) => `<span class="${mb[k] ? '' : 'lock'}">${badge(mb[k] ? mb[k] + (k === 'all' ? 1 : 0) : 1, k === 'all' ? 'cal' : k)}<small>${esc(t(l))}</small></span>`).join('')}</div></div>`; }).join('');
      h += `<p class="note">${esc(t('m.tier'))}</p>`;
      // (no ranking section: the ranking achievements were retired on 2026-12-02)
      h += `<h4>${esc(t('ach.daily'))}</h4><div class="agrid">${by('daily').concat(by('month')).map(cell).join('')}</div>`;
    } else if (achTab === 'book') h += `<div class="agrid">${by('book').map(cell).join('')}</div>`;
    else if (achTab === 'chal') h += `<div class="agrid">${by('chal').map(cell).join('')}</div>`;
    else h += `<p class="note">${esc(t('coinShare'))}</p><div class="agrid">${by('coll').map(cell).join('')}</div>`;
    $('#achTabs').innerHTML = tabs.map(([k, l]) => `<button type="button" data-k="${k}" class="${k === achTab ? 'on' : ''}">${esc(t(l))}${all.some(a => a.group === k && a.got && !S.claim[a.id]) ? '<i class="dot"></i>' : ''}</button>`).join('');
    $('#achBody').innerHTML = h;
    $$('#achTabs button').forEach(b => b.onclick = () => { achTab = b.dataset.k; SFX.tap(); draw(); });
    $$('#achBody [data-claim]').forEach(b => b.onclick = () => { claim([b.dataset.claim], b); draw(); C.refreshProfile(); });
    const all2 = $('#achAll'); if (all2) all2.onclick = () => { const ids = catalog().filter(a => a.got && !S.claim[a.id]).map(a => a.id); claim(ids, all2); draw(); C.refreshProfile(); };
  };
  dialog(`<div class="dh"><h3>${badge(3, 'crown', 'h')}${esc(t('ach'))}</h3>${coinPill(true)}</div><div class="tabs" id="achTabs"></div><div class="db" id="achBody"></div><div class="df"><button class="btn pri" type="button" data-x>${esc(t('close'))}</button></div>`, 'big ach-dlg', () => C.refresh());
  draw();
}

/* ---------------- titles dialog ---------------- */
function openTitles() {
  const cur = titleNow();
  dialog(`<div class="dh"><h3>${esc(t('titlePick'))}</h3></div><div class="db"><div class="ttl">${TITLES.map(([k]) => { const o = titleOpen(k); return `<button type="button" data-t="${k}" class="${k === cur ? 'on' : ''}" ${o ? '' : 'disabled'}>${o ? '' : '🔒 '}${esc(t('tt.' + k))}</button>`; }).join('')}</div><p class="note">${esc(t('titleLock'))}</p></div><div class="df"><button class="btn pri" type="button" data-x>${esc(t('close'))}</button></div>`, '', () => C.refresh());
  $$('#dlg .ttl button').forEach(b => b.onclick = () => { S.title = b.dataset.t; save(); SFX.tap(); $$('#dlg .ttl button').forEach(x => x.classList.toggle('on', x === b)); });
}

/* ---------------- daily stamp card (login reward) and welcome gift ---------------- */
const STAMP = GE.STAMP;
function loginCheck() {
  const td = today(); if (S.login.last === td) return false;
  S.login.last = td; S.login.n = (S.login.n || 0) + 1; save();
  const k = (S.login.n - 1) % 7, coins = STAMP[k];
  setTimeout(() => {
    dialog(`<div class="dh"><h3>${esc(t('login.t'))}</h3></div><div class="db"><div class="stampcard">${STAMP.map((c, i) => `<div class="sc${i < k ? ' done' : ''}${i === k ? ' now' : ''}${i === 6 ? ' big' : ''}"><small>${esc(t('login.day', { n: i + 1 }))}</small><span class="sv">${COIN}${fmtN(c)}</span>${i <= k ? `<i class="hanko"><b>${i === 6 ? '★' : '済'}</b></i>` : ''}</div>`).join('')}</div><p class="note">${esc(t('login.d'))}</p></div><div class="df"><button class="btn pri" type="button" id="lgOk">${COIN}${esc(t('claim'))} +${fmtN(coins)}</button></div>`, 'stamp-dlg');
    $('#lgOk').onclick = e => { SFX.stamp(); buzz(20); earn(coins); coinFly(e.currentTarget, coins); closeDlg(); setTimeout(() => { C.refresh(); announce(syncAch()); }, 50); };
  }, 500);
  return true;
}
function welcomeGift(name) {   // when the player first gives a name here and has none in まいにち数独 yet: its starter coins, once
  const W = wallet(); if (S.gift || W.sudoku && (rd(SDK).prof || {}).name) { S.gift = 1; save(); return; }
  S.gift = 1; save(); writeLedger(L => { L.earn = (L.earn | 0) + STARTER; });
  C.toastHtml(`${COIN}<span><b>${esc(t('gift.t'))}</b><small>${esc(t('gift.d'))} +${fmtN(STARTER)}</small></span>`, 'gold'); SFX.good(); bumpCoins();
}

/* the renewal of the character book (2026-12): one notice, once. まいにち数独's old characters are paid back there (its save is
   the master); here we say what happened and show the coins that are already in the shared wallet. */
function migNote() {
  if (S.migSeen) return false;
  const W = wallet(), m = W.mig, T = (k, v) => SharedCharsI18n.t(k, C.lang(), v);
  const moved = !!S.mxcMoved && !S.migSeen;
  if (!(m && m.n) && !moved) { S.migSeen = 1; save(); return false; }
  S.migSeen = 1; save();
  const rows = m && m.n ? ['UR', 'SSR', 'SR', 'R', 'N', 'SP'].filter(r => m.rows && m.rows[r]).map(r => `<div class="mrow">${rar(r)}${r === 'SP' ? `<small>${esc(T('mig.sp'))}</small>` : ''}<span>${esc(T('mig.row', { r: '', n: fmtN(m.rows[r][0]) }).trim())}</span><b>${COIN}${fmtN(m.rows[r][1])}</b></div>`).join('') + `<div class="mrow tot"><span>${esc(T('mig.total'))}</span><b>${COIN}${fmtN(m.coins)}</b></div>` : '';
  const gift = m && m.gift >= 0 ? `<div class="mgift">${chImg(SC.id(m.gift), 'gift')}<p>${esc(T(W.icon === m.gift ? 'mig.gift' : 'mig.gift2', { n: SC.name(m.gift, C.lang()) }))}</p></div>` : '';
  dialog(`<div class="dh"><h3>${esc(T('mig.title'))}</h3></div><div class="db migbox"><div class="mbook">${SC.STARTERS.slice(0, 5).map((i, k) => `<span style="--k:${k}">${chBust(SC.id(i))}</span>`).join('')}</div><p>${esc(T('mig.mx'))}</p>${rows ? `<div class="mrows">${rows}</div>` : ''}${gift}</div>
    <div class="df"><button class="btn" type="button" id="migZk">${esc(T('mig.done'))}</button><button class="btn pri" type="button" data-x>${esc(T('ok'))}</button></div>`, 'migdlg', () => C.refresh());
  $('#migZk').onclick = () => { closeDlg(); setTimeout(openZukan, 60); };
  SFX.good(); return true;
}

/* ---------------- the gacha ---------------- */
function machineSvg() {
  const caps = [[70, 92, '#ffd36b'], [104, 104, '#8fc4ff'], [124, 78, '#ff9fb8'], [82, 62, '#9fe0b4'], [112, 50, '#c7a8ff'], [60, 118, '#ffb36b'], [134, 110, '#ffd36b'], [96, 124, '#c7a8ff'], [86, 92, '#ff9fb8'], [120, 120, '#9fe0b4']];
  return `<svg class="machine" id="mach" viewBox="0 0 200 240" aria-hidden="true"><defs>
    <radialGradient id="mgGlass" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".7" stop-color="#eef3ff" stop-opacity=".55"/><stop offset="1" stop-color="#c9d4ff" stop-opacity=".6"/></radialGradient>
    <linearGradient id="mgBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f7fd6"/><stop offset="1" stop-color="#4553a6"/></linearGradient>
    <linearGradient id="mgWood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c99a62"/><stop offset=".5" stop-color="#e3bd85"/><stop offset="1" stop-color="#b88850"/></linearGradient></defs>
    <ellipse cx="100" cy="232" rx="78" ry="7" fill="#3a2a10" opacity=".18"/>
    <rect x="30" y="196" width="140" height="30" rx="8" fill="url(#mgWood)" stroke="#2f2b45" stroke-width="3"/><path d="M40 206h120M40 216h120" stroke="#9a7040" stroke-width="1.4" opacity=".5"/>
    <path d="M42 132h116l-6 66H48z" fill="url(#mgBody)" stroke="#2f2b45" stroke-width="3.4" stroke-linejoin="round"/>
    <rect x="58" y="142" width="84" height="18" rx="9" fill="#fffaf0" stroke="#2f2b45" stroke-width="2.4"/><text x="100" y="156" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="12" fill="#4553a6">1 + 1 = ?</text>
    <rect x="80" y="170" width="40" height="22" rx="6" fill="#2f2b45" opacity=".85"/><path d="M84 176h32" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>
    <g class="crank"><circle cx="146" cy="176" r="13" fill="#ffcf4d" stroke="#2f2b45" stroke-width="3"/><path d="M146 168v16M138 176h16" stroke="#c8483a" stroke-width="4" stroke-linecap="round"/></g>
    <circle cx="100" cy="76" r="68" fill="#fffdf6" stroke="#2f2b45" stroke-width="3.4"/>
    <g class="caps">${caps.map(([x, y, c]) => `<g><circle cx="${x}" cy="${y}" r="13" fill="${c}" stroke="#2f2b45" stroke-width="2"/><path d="M${x - 13} ${y}a13 13 0 0 0 26 0z" fill="#fff" opacity=".75"/><path d="M${x - 13} ${y}h26" stroke="#2f2b45" stroke-width="1.4"/></g>`).join('')}</g>
    <circle cx="100" cy="76" r="68" fill="url(#mgGlass)" stroke="#2f2b45" stroke-width="3.4"/>
    <ellipse cx="70" cy="42" rx="20" ry="9" fill="#fff" opacity=".75" transform="rotate(-32 70 42)"/><ellipse cx="140" cy="108" rx="6" ry="3" fill="#fff" opacity=".5" transform="rotate(-32 140 108)"/>
    <path d="M86 4h28v14H86z" fill="#c8483a" stroke="#2f2b45" stroke-width="3" stroke-linejoin="round"/><path d="M100 -2v12M94 4h12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}
let pulling = false;
// the first ten-pull of this game is free, once (shared rule: GE.free10, recorded in this game's own save as S.f10)
const freeTen = () => GE.free10.available(S);
const tenBtn = W => freeTen()
  ? `<button type="button" class="btn gbtn ten free" id="ga10"><b>${esc(t('ga.free10'))}</b><small>${esc(t('ga.free10s'))}</small><i class="gfree">${esc(t('gfreeTag'))}</i></button>`
  : `<button type="button" class="btn gbtn ten" id="ga10" ${W.pts < GACHA10_COST ? 'disabled' : ''}><b>${esc(t('ga.ten'))}</b><small>${COIN}${fmtN(GACHA10_COST)}</small></button>`;
/* the shared skins (shared/skins, 2026-12): the home background, the same in the three puzzle games; owned / worn through the ledger */
const SSK = window.SharedSkins || null;
let SKP = null;   // a skin being tried on
function applySkin() {
  const el = document.querySelector('.bgscene'); if (!el || !SSK) return;
  const W = wallet(), id = SKP !== null ? SKP : (W.skin && W.sk[W.skin] ? W.skin : '');
  el.classList.toggle('ssk', !!(id && SSK.info(id))); SSK.layer(el, id);
}
function skinCtx() {
  return { lang: C.lang(), cost: GACHA_COST, cost10: GACHA10_COST, dup: DUP_REFUND, tabs: true,
    pts: () => wallet().pts, pay: n => { if (wallet().pts < n) return false; writeLedger(L => { L.spend = (L.spend | 0) + n; }); return true; },
    refund: n => writeLedger(L => { L.refund = (L.refund | 0) + n; }), owned: () => wallet().sk, add: ids => writeLedger(L => { L.sk = L.sk || {}; ids.forEach(id => { L.sk[id] = 1; }); }),
    worn: () => wallet().skin, wear: id => { SKP = null; writeLedger(L => { L.skin = id || ''; }); SSK.mirror(id); applySkin(); SFX.good(); },
    preview: id => { SKP = id || ''; applySkin(); if (!id) SKP = null; }, onChange: () => bumpCoins(), onClose: () => C.refresh(), toChars: () => openGacha() };
}
const openSkinGacha = () => { if (SSK) SSK.openGacha(skinCtx()); };
const openSkinPicker = () => { if (SSK) SSK.openPicker(skinCtx()); };
applySkin();
addEventListener('storage', e => { if (SC && (SC.isLedgerKey(e.key) || e.key === SC.SAVE)) applySkin(); });
function openGacha() {
  if (!RO.length) { toast(t('rkOff')); return; }
  const W = wallet(), own = owned().length;
  dialog(`<div class="dh"><h3>${esc(t('ga.title'))}</h3>${coinPill(true, W)}</div><div class="db gacha-b">
    <div class="gstage">${machineSvg()}<div class="gside"><div class="gbtns"><button type="button" class="btn gbtn" id="ga1" ${W.pts < GACHA_COST ? 'disabled' : ''}><b>${esc(t('ga.one'))}</b><small>${COIN}${fmtN(GACHA_COST)}</small></button>${tenBtn(W)}</div>
      <p class="note">${SC.nw(esc(t('ga.tenNote')))}</p><div class="rates"><b>${esc(t('ga.rates'))}</b>${RATES.map(([k, p]) => `<span>${rar(k)} ${(p * 100).toFixed(1)}%</span>`).join('')}</div>
      <p class="note">${esc(t('coinShare'))}</p><button type="button" class="btn sm ghost" id="gaZk">${esc(t('zukan'))} ${own}/${RO.filter(d => d.r < 5).length}</button></div></div></div>`, 'big gacha-dlg', () => C.refresh());
  $('#ga1').onclick = () => pull(1); $('#ga10').onclick = () => pull(10);
  $('#gaZk').onclick = () => { closeDlg(); setTimeout(openZukan, 60); };
}
function rollRarity(minSR) { const rates = minSR ? RATES.filter(([r]) => ['UR', 'SSR', 'SR'].includes(r)) : RATES; let x = Math.random() * rates.reduce((a, [, p]) => a + p, 0); for (const [r, p] of rates) { if (x < p) return r; x -= p; } return rates[rates.length - 1][0]; }
function rollIcon(minSR) { const ids = chIds(rollRarity(minSR)); return ids[(Math.random() * ids.length) | 0]; }
function pull(n) {
  if (pulling) return; const free = n === 10 && freeTen(), cost = free ? 0 : n === 10 ? GACHA10_COST : GACHA_COST, W = wallet();
  if (W.pts < cost) { toast(t('ga.short')); return; }
  pulling = true;
  if (free) { GE.free10.use(S); save(); }
  // one gacha for characters and skins (2026-12-02, like the atlas): the rarity first, then any character or skin of it
  const roll = minSR => SC.pickDown(rollRarity(minSR));
  const res = []; for (let k = 0; k < n; k++) res.push(roll(false));
  if (n === 10 && !res.some(x => ['SR', 'SSR', 'UR'].includes(x.r))) res[9] = roll(true);
  const have = Object.assign({}, MXC()), haveSk = Object.assign({}, wallet().sk); let refund = 0;
  const out = res.map(x => { if (x.s) { const was = haveSk[x.s] ? 1 : 0; haveSk[x.s] = 1; const rf = was ? DUP_REFUND[x.r] : 0; refund += rf; return { s: x.s, r: x.r, isNew: !was, refund: rf }; }
    const id = SC.id(x.c), was = have[id] || 0; have[id] = was + 1; const rf = was ? DUP_REFUND[x.r] : 0; refund += rf; return { id, r: x.r, isNew: !was, refund: rf }; });
  writeLedger(L => { L.spend = (L.spend | 0) + cost; L.refund = (L.refund | 0) + refund; L.sk = L.sk || {}; out.forEach(o => { if (o.s) L.sk[o.s] = 1; }); });
  const chs = out.filter(o => !o.s);
  SC.grant(chs.map(o => CH[o.id].i)); _mx = null; if (!myIcon() && chs.length) setIcon(chs.reduce((a, o) => RORD.indexOf(o.r) < RORD.indexOf(a.r) ? o : a, chs[0]).id);
  S.pulls = (S.pulls || 0) + n; save();
  const top = out.reduce((a, o) => RORD.indexOf(o.r) < RORD.indexOf(a) ? o.r : a, 'N');
  const m = $('#mach'); if (m) { m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake'); }
  SFX.rumble(); buzz([20, 40, 20]);
  setTimeout(() => reveal(out, top), 900);
}
const CAPC = { N: ['#efe9f7', '#b9b1cc'], R: ['#d4ecff', '#5fb0e8'], SR: ['#f1f4f9', '#9aa6b8'], SSR: ['#fff0b8', '#e09b12'], UR: ['#ffe0f5', '#b07ad6'] };
/* the reveal of a pull: a close button in the corner; Esc and back close it too */
const revealX = () => { const ov = $('#greveal'); if (!ov || ov.hidden || ov.querySelector('.grx')) return; const xl = window.SharedCharsI18n ? SharedCharsI18n.t('x', C.lang()) : '×'; ov.insertAdjacentHTML('beforeend', `<button type="button" class="grx" aria-label="${esc(xl)}" title="${esc(xl)}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>`); ov.querySelector('.grx').onclick = e => { e.stopPropagation(); closeReveal(); }; };
addEventListener('keydown', e => { const ov = $('#greveal'); if (e.key === 'Escape' && !(window.SharedTalk && SharedTalk.isOpen) && ov && !ov.hidden && ov.classList.contains('on')) { e.preventDefault(); e.stopImmediatePropagation(); closeReveal(); } }, true);
addEventListener('popstate', () => { const ov = $('#greveal'); if (ov && !ov.hidden && ov.classList.contains('on')) closeReveal(); }, true);
function reveal(out, top) {
  const ov = $('#greveal'), [c1, c2] = CAPC[top], rare = top === 'SSR' || top === 'UR';
  ov.className = 'greveal on r-' + top; ov.hidden = false; setTimeout(revealX, 0);
  const rays = rare ? `<svg class="rays" viewBox="-100 -100 200 200">${Array.from({ length: 18 }, (_, k) => { const a = k * Math.PI / 9; return `<path d="M0 0L${(Math.cos(a - .07) * 100).toFixed(1)} ${(Math.sin(a - .07) * 100).toFixed(1)}L${(Math.cos(a + .07) * 100).toFixed(1)} ${(Math.sin(a + .07) * 100).toFixed(1)}Z" fill="${top === 'UR' ? ['#ff9fd0', '#ffe27a', '#9fe6c4', '#9fcfff'][k % 4] : '#ffe27a'}" opacity=".5"/>`; }).join('')}</svg>` : '';
  ov.innerHTML = `${rays}<div class="capwrap"><svg class="cap" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="${c2}" stroke="#2f2b45" stroke-width="3"/><path d="M6 50a44 44 0 0 0 88 0z" fill="${c1}" stroke="#2f2b45" stroke-width="3"/><path d="M6 50h88" stroke="#2f2b45" stroke-width="3"/><ellipse cx="32" cy="28" rx="12" ry="6" fill="#fff" opacity=".7" transform="rotate(-30 32 28)"/>${top === 'UR' ? '<circle cx="50" cy="50" r="47" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="4 6"><animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="3s" repeatCount="indefinite"/></circle>' : ''}</svg></div><div class="tap">${esc(t('ga.tap'))}</div>`;
  let opened = false;
  const open = () => {
    if (opened) return; opened = true;
    ov.querySelector('.cap').classList.add('open');
    if (rare) { SFX.rare(); buzz(top === 'UR' ? [40, 60, 40, 60, 80] : [30, 40, 30]); C.confetti && C.confetti(top === 'UR' ? 200 : 110); } else SFX.pop();
    setTimeout(() => {
      ov.innerHTML = `${rays}<div class="gcards${out.length > 1 ? ' ten' : ''}">${out.map((o, k) => o.s ? `<div class="gcard r-${o.r} skin" style="animation-delay:${k * .09}s"><i class="tape"></i><div class="ic"><img src="${SSK.thumb(o.s)}" alt=""></div>${rar(o.r)}<b>${esc(SSK.name(o.s, C.lang()))}</b><button type="button" class="try" data-try="${o.s}">${esc(SharedCharsI18n.t('sk.try', C.lang()))}</button>${o.isNew ? '<span class="new">NEW</span>' : `<span class="dup">${esc(t('ga.dup', { n: fmtN(o.refund) }))}</span>`}</div>` : `<div class="gcard r-${o.r}" style="animation-delay:${k * .09}s"><i class="tape"></i><div class="ic">${chImg(o.id)}</div>${rar(o.r)}<b>${esc(chName(o.id))}</b><small class="ct">${esc(chTitle(o.id))}</small>${o.isNew ? '<span class="new">NEW</span>' : `<span class="dup">${esc(t('ga.dup', { n: fmtN(o.refund) }))}</span>`}${(o.r === 'SSR' || o.r === 'UR') && out.length === 1 ? '<svg class="maru" viewBox="0 0 100 100"><path d="M50 8C20 6 6 30 8 54s26 40 50 38 36-22 34-46S70 4 40 10" fill="none" stroke="#d0543d" stroke-width="3.4" stroke-linecap="round" pathLength="1"/></svg>' : ''}</div>`).join('')}</div><div class="gbtns gr"><button type="button" class="btn" id="grSet">${esc(t('ga.set'))}</button><button type="button" class="btn pri" id="grOk">OK</button></div>`;
      $('#grOk').onclick = closeReveal; revealX();
      $$('#greveal .gcard').forEach((c, k) => { const o = out[k]; if (o && !o.s && CH[o.id]) { c.style.cursor = 'pointer'; c.onclick = e => { if (e.target.closest('button')) return; e.stopPropagation(); talk(CH[o.id].i, c.querySelector('.ic')); }; } });
      const chs2 = out.filter(o => !o.s);
      $('#grSet').onclick = () => { const best = chs2.reduce((a, o) => RORD.indexOf(o.r) < RORD.indexOf(a.r) ? o : a, chs2[0]); setIcon(best.id); SFX.good(); closeReveal(); };
      if (!chs2.length) $('#grSet').hidden = true;
      $$('#greveal [data-try]').forEach(b => b.onclick = e => { e.stopPropagation(); const id = b.dataset.try; closeReveal(); closeDlg(); setTimeout(() => SSK.tryOn(skinCtx(), id), 60); });
    }, 460);
  };
  ov.onclick = () => { if (!opened) open(); };
  setTimeout(open, rare ? 1700 : 1050);
}
function closeReveal() {
  const ov = $('#greveal'); ov.className = 'greveal'; ov.innerHTML = ''; ov.hidden = true; pulling = false;
  const W = wallet(); $$('.coinpill b').forEach(b => { b.textContent = fmtN(W.pts); b.dataset.v = W.pts; });
  const g1 = $('#ga1'), g10 = $('#ga10'); if (g1) g1.disabled = W.pts < GACHA_COST;
  if (g10) { if (g10.classList.contains('free') && !freeTen()) { g10.outerHTML = tenBtn(W); const n10 = $('#ga10'); if (n10) n10.onclick = () => pull(10); } else if (!freeTen()) g10.disabled = W.pts < GACHA10_COST; }
  const z = $('#gaZk'); if (z) z.textContent = `${t('zukan')} ${owned().length}/${RO.length}`;
  announce(syncAch()); C.refreshProfile();
}

/* ---------------- the character catalogue ---------------- */
let zkMode = 'mine', zkRar = 'all', zkSel = '';
/* tap a character and it talks (shared/chars/talk.js) */
function talk(i, from, withBook) {
  if (!window.SharedTalk || !SC || !SC.ok(i)) return;
  SharedTalk.open(i, { from, lang: C.lang(), name: C.playerName ? C.playerName() : '', coins: wallet().pts, streak: (S.login && S.login.n) || 0, sound: () => !!S.set.snd,
    actions: withBook ? [[SharedCharsI18n.t('talk.book', C.lang()), () => openZukan()]] : [] });
}
function openZukan() {
  if (!RO.length) { toast(t('rkOff')); return; }
  dialog(`<div class="dh"><h3>${esc(t('zukan'))}</h3></div><div class="tabs" id="zkTabs"></div><div class="db" id="zkBody"></div><div class="df"><button class="btn pri" type="button" id="zkGa">${esc(t('gacha'))}</button></div>`, 'big zk-dlg', () => C.refresh());
  $('#zkGa').onclick = () => { closeDlg(); setTimeout(openGacha, 60); };
  const draw = () => {
    const cur = myIcon();
    $('#zkTabs').innerHTML = [['mine', SharedCharsI18n.t('zk.mine', C.lang())], ['book', SharedCharsI18n.t('zk.book', C.lang())], ...(SSK ? [['skin', SharedCharsI18n.t('sk.tab.sk', C.lang())]] : [])].map(([k, l]) => `<button type="button" data-k="${k}" class="${k === zkMode ? 'on' : ''}">${esc(l)}</button>`).join('');
    let body = '';
    if (zkMode === 'skin' && SSK) { const ctx = skinCtx(); $('#zkBody').innerHTML = SSK.bookHtml(ctx); SSK.wireBook($('#zkBody'), ctx, draw); $$('#zkTabs button').forEach(b => b.onclick = () => { zkMode = b.dataset.k; SFX.tap(); draw(); }); return; }
    {
      let ids = zkRar === 'all' ? SC.bookOrder().map(SC.id).filter(id => rarityOf(id) !== 'SP' || MXC()[id] > 0) : chIds(zkRar).sort((x, y) => SC.bookNo(CH[x].i) - SC.bookNo(CH[y].i));
      const total = ids.length, own = ids.filter(id => MXC()[id] > 0).length;
      if (zkMode === 'mine') ids = ids.filter(id => MXC()[id] > 0).sort((x, y) => RORD.indexOf(rarityOf(x)) - RORD.indexOf(rarityOf(y)) || SC.bookNo(CH[x].i) - SC.bookNo(CH[y].i));
      if (!zkSel || !MXC()[zkSel]) zkSel = cur.startsWith('m:') ? cur.slice(2) : (ids.find(id => MXC()[id] > 0) || '');
      const det = zkSel && MXC()[zkSel] ? `<div class="zdet r-${rarityOf(zkSel)}"><div class="ic">${chImg(zkSel, 'big')}</div><div class="zd">${rar(rarityOf(zkSel))} <small>No.${String(SC.bookNo(CH[zkSel].i)).padStart(3, '0')} · ×${MXC()[zkSel]}</small><b>${esc(chName(zkSel))}</b><em>${esc(chTitle(zkSel))}</em><p>${esc(chDesc(zkSel))}</p>${cur === 'm:' + zkSel ? `<span class="note">${esc(t('zk.current'))}</span>` : `<button type="button" class="btn sm pri" id="zkSet">${esc(t('ga.set'))}</button>`}</div></div>` : '';
      const rew = catalog().filter(a => a.group === 'coll' && /^(ic|rar)/.test(a.id));
      body = det + `<div class="zrew"><b>${esc(t('zk.rew'))}</b>${rew.map(a => `<span class="${a.got ? (S.claim[a.id] ? 'got' : 'ready') : ''}" title="${esc(a.name)}">${badge(a.tier, a.ic)}<small>${esc(a.name)}</small><em>${a.got && S.claim[a.id] ? '✓' : `${COIN}${fmtN(a.coins)}`}</em></span>`).join('')}</div>
        <div class="chips">${['all', ...RORD].map(r => `<button type="button" data-r="${r}" class="${r === zkRar ? 'on' : ''}">${r === 'all' ? esc(t('zk.all')) : r}</button>`).join('')}</div>
        <div class="zk-top"><div class="nbar"><i style="width:${own / total * 100}%"></i></div><b>${own}/${total}</b></div>
        ${ids.some(id => MXC()[id] > 0) ? `<p class="zk-hint">${esc(t('zk.tapHint'))}</p>` : ''}${ids.length ? `<div class="zk mx">${ids.map(id => MXC()[id] > 0 ? `<button type="button" data-id="${id}" class="r-${rarityOf(id)}${'m:' + id === cur ? ' eq' : ''}${id === zkSel ? ' sel' : ''}" title="${esc(chName(id))}">${chImg(id)}${MXC()[id] > 1 ? `<span class="cnt">×${MXC()[id]}</span>` : ''}</button>` : `<button type="button" disabled class="sil">${chImg(id)}<span class="no">${SC.bookNo(CH[id].i)}</span></button>`).join('')}</div>` : `<p class="note" style="text-align:center">${esc(t('zk.none'))}</p>`}`;
    }
    $('#zkBody').innerHTML = body;
    { const zi = $('#zkBody .zdet .ic'); if (zi && CH[zkSel]) { zi.style.cursor = 'pointer'; zi.onclick = () => talk(CH[zkSel].i, zi); } }
    $$('#zkTabs button').forEach(b => b.onclick = () => { zkMode = b.dataset.k; SFX.tap(); draw(); });
    $$('#zkBody .chips button').forEach(b => b.onclick = () => { zkRar = b.dataset.r; SFX.tap(); draw(); });
    /* tapping one of your characters makes it your icon right away (no extra 「アイコンにする」 press); a pop on the picture and a toast say it changed */
    const useIcon = id => { const was = myIcon() === 'm:' + id; zkSel = id; if (!was) { setIcon(id); SFX.good(); C.refreshProfile(); } else SFX.tap(); draw(); $('#zkBody').scrollTop = 0; if (!was) { const zi = $('#zkBody .zdet .ic'), tile = $(`#zkBody .zk button[data-id="${id}"]`); [zi, tile].forEach(e => e && e.classList.add('just')); toast(t('zk.setDone')); } };
    $$('#zkBody .zk button[data-id]').forEach(b => b.onclick = () => useIcon(b.dataset.id));
    const st = $('#zkSet'); if (st) st.onclick = () => useIcon(zkSel);
  };
  draw();
}

const ownedN = () => owned().length, bookN = () => RO.filter(d => d.r < 5).length;
return { openGacha, openZukan, ownedN, bookN, migNote, openSkinGacha, openSkinPicker, applySkin, wallet, earn, addScore, dailyScore, puzzleScore, recordSolve, streakInfo, dayTier, monthMedals, monthScore, catalog, syncAch, announce, pending, claim, coinFly, bumpCoins,
  profileHtml, wireProfile, pushMonth, coinPill, freeTen, loadMyRank, checkMonthAwards, nearHtml, wireNear, openAch, openTitles, openGacha, openZukan, loginCheck, welcomeGift, badge, COIN, fmtN, iconSvg, iconFromNum, iconNum, myIcon, refreshDots, titleNow, GACHA_COST };
};
})();
