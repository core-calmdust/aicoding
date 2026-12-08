/* にょろろんアナゴン — rewards and the character collection (taken over from ひとふでライン's meta.js), like まいにち数独 / さんすうクロス:
   coins for clears (today's puzzles with the streak bonus, stages by their stars), the daily stamp card, the welcome gift,
   month medals, ★-ranking rewards, collection rewards, titles, the gacha (first ten-pull free, once) and the character book.

   Characters: the shared collection (shared/chars, SharedChars). Who owns what = まいにち数独's save + the shared ledger
   (SC.view()); this game never writes まいにち数独's save — it adds to the ledger (SC.writeLedger / SC.grant / SC.setIcon).
   Prices, rates, refunds and rewards: shared/gacha-econ.js (AtlasGachaEcon), the same numbers for the three games.
   NobiMetaInit(C) is called by app.js with what it needs (texts, the save, the modal, coins…) and returns the pieces. */
(function () {
'use strict';
window.NobiMetaInit = function (C) {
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
    RORD.slice().reverse().forEach((r, k) => { const ids = SC.pool(r), have = ids.filter(i => om[i]).length; add('coll', 'rar.' + r, ids.length && have >= ids.length, [2, 2, 3, 3, 3][k], 'rar', t('a.rar', { r }), have, ids.length || 1, GE ? GE.COMPLETE_REW[r] : 0); });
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
const TITLES = [['sprout', null], ['line10', 'c10'], ['star150', 's150'], ['lv1', 'l1'], ['daily7', 'd7'], ['streak7', 'k7'], ['clean60', 'p60'], ['line120', 'c120'], ['lv12', 'l6'], ['collector', 'ic60'], ['star1000', 's800'], ['streak30', 'k30'], ['master', 'l12']];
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
// (2026-12-09 ユーザー「アナゴンのスタンプ帳をもっとテーマにあった感じに」) an aquarium stamp rally: every day of the round has its own
// sea creature, pressed in pixel art and its own ink — the garden eel, fish, crab, shell, octopus, jellyfish, and the treasure chest on day 7.
// Days still to come show their stamp faintly printed on the card (what you will get); a pressed stamp loses a few dots, like real ink.
const STAMP_PX = [
  // チンアナゴ (a garden eel out of the sand)
  '......####......|....########....|...##.#######...|...##########...|.....#########..|..........####..|...........###..|...........###..|..........###...|..........###...|...........###..|...........###..|..........###...|..........###...|..####...#####..|################',
  // fish
  '................|......##........|....#######....#|..#########...##|.##.########.###|.####.##########|.####.##########|.###########.###|..#########...##|....#######....#',
  // crab
  '................|.#.#........#.#.|.###........###.|..#..........#..|..#..#....#..#..|...#.#....#.#...|...##########...|..############..|..############..|...##########...|..#.#.#..#.#.#..|.#..#.#..#.#..#.',
  // scallop
  '......####......|....##.##.##....|...###.##.###...|..#.##.##.##.#..|.##.##.##.##.##.|.##.##.##.##.##.|.##.##.##.##.##.|..#.##.##.##.#..|...#.#.##.#.#...|....##.##.##....|.....#.##.#.....|...##########...|....########....',
  // octopus
  '................|.....######.....|....########....|...##########...|...##.####.##...|...##.####.##...|...##########...|....########....|..############..|.##.#..##..#.##.|##..#..##..#..##|#..##..##..##..#',
  // jellyfish
  '.....######.....|...##########...|..##..########..|.##..#########..|.##############.|.##############.|.#.##.####.##.#.|...#..#..#..#...|...#..#..#..#...|..#..#..#..#....|..#..#..#..#....|...#..#..#..#...|...#..#..#..#...',
  // treasure chest
  '................|...##########...|..#.########.#..|.##.########.##.|.##.########.##.|................|.##.###..###.##.|.##.###..###.##.|.##.####.###.##.|.##.########.##.|.##.########.##.|.##############.',
];
const SPARK = ['..#..', '..#..', '##.##', '..#..', '..#..'];
function stampSvg(i, worn) {
  const big = i === 6, W = big ? 40 : 24, H = 24, on = new Set(), soft = new Map(), put = (x, y) => on.add(x + ',' + y);
  if (big) {   // a ticket-shaped frame: a thick outline with stepped corners and a thin line inside
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const cx = Math.min(x, W - 1 - x), cy = Math.min(y, H - 1 - y), c = cx + cy;
      if (c < 3) continue;
      if (cx < 2 || cy < 2 || c < 5) put(x, y);
      else if ((cx === 3 || cy === 3) && cx >= 3 && cy >= 3 && c >= 7) put(x, y);
    }
    [[5, 6], [30, 13]].forEach(([ox, oy]) => SPARK.forEach((r, y) => [...r].forEach((ch, x) => ch === '#' && put(ox + x, oy + y))));
  } else for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {   // the ring, sampled 5×5 a dot: a partly covered dot gets a pale ink (hand antialias)
    let c = 0; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const d = Math.hypot(x + (i + .5) / 5 - 12, y + (j + .5) / 5 - 12); if (d >= 10.3 && d <= 11.9) c++; }
    c /= 25; if (c >= .62) put(x, y); else if (c >= .14) soft.set(x + ',' + y, c >= .36 ? .55 : .25);
  }
  const rows = STAMP_PX[i].split('|'), ox = (W - 16) >> 1, oy = 4 + ((16 - rows.length) >> 1);
  rows.forEach((r, y) => [...r].forEach((ch, x) => ch === '#' && put(ox + x, oy + y)));
  let d = '', h = 2166136261 ^ (i * 977);
  for (const k of on) {
    const [x, y] = k.split(',').map(Number);
    if (worn) { h = Math.imul(h ^ (x * 31 + y * 131), 16777619) >>> 0; if (h % 100 < 5) continue; }   // ink that did not take
    d += `M${x} ${y}h1v1h-1z`;
  }
  const sd = { '.55': '', '.25': '' };
  for (const [k, o] of soft) { if (on.has(k)) continue; const [x, y] = k.split(',').map(Number); sd[o === .55 ? '.55' : '.25'] += `M${x} ${y}h1v1h-1z`; }
  return `<svg viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/>${Object.keys(sd).map(o => sd[o] ? `<path opacity="${o}" d="${sd[o]}"/>` : '').join('')}</svg>`;
}
function loginCheck() {
  if (!ok) return false;
  const D = DB(), td = today(); D.login = D.login || { last: '', n: 0 }; if (D.login.last === td) return false;
  // paid as soon as the card opens (closing it any way loses nothing)
  D.login.last = td; D.login.n = (D.login.n || 0) + 1; save();
  const k = (D.login.n - 1) % 7, coins = GE.STAMP[k]; earn(coins);
  setTimeout(() => {
    openModal(`<div class="ahd"><h3>${esc(t('login.t'))}</h3>${coinPill(coins)}</div><div class="stampcard">${GE.STAMP.map((c, i) => `<div class="sc s${i + 1}${i < k ? ' done' : ''}${i === k ? ' now' : ''}${i === 6 ? ' big' : ''}"><small>${esc(t('login.day', { n: i + 1 }))}</small><span class="sp">${i <= k ? `<i class="hanko">${stampSvg(i, true)}</i>` : `<i class="ghost">${stampSvg(i, false)}</i>`}</span><span class="sv">${COIN}${fmtN(c)}</span></div>`).join('')}</div>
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

/* ---------------- its own skins (nobiru/skins.js, NobiSkins: the stretchy characters you play; first in ひとふでライン as neon skins, 2026-12-02 ユーザー「現状のスキンは非対応にして（他のゲームはそのまま）
   こちら専用のスキンを用意しましょう（同じくガチャ形式で、初期スキンを数種類用意）」「数は同程度用意」): the shared skins are not used here.
   4 starters everyone has + 100 from the gacha (R 40 / SR 36 / SSR 16 / UR 8), kept in this game's save (DB().hsk, worn: DB().hskin).
   A skin colours the page (app.js skinVars, through C.onSkin) and puts its neon scene behind home, the stage map and the board. ---------------- */
const SSK = window.NobiSkins || null;
let SKP = null;   // a skin being tried on (from a gacha result)
const skOwned = () => { const o = {}; if (!SSK) return o; SSK.starters.forEach(id => { o[id] = 1; }); const h = DB().hsk || {}; for (const id in h) if (h[id] && SSK.rarity(id)) o[id] = 1; return o; };
const skWorn = () => { if (!SSK) return ''; const id = DB().hskin; return id && skOwned()[id] ? id : SSK.starters[0]; };
function skinNow() { if (!SSK) return null; return SSK.info(SKP || skWorn()); }
function applySkin() {
  const I = skinNow(); if (C.onSkin) C.onSkin(I);
  const el = document.querySelector('.bgscene'); if (!el || !SSK) return;
  const art = !!(I && I.art); el.classList.toggle('hsk', art); SSK.layer(el, art ? I.id : '');
  document.body.classList.toggle('hskon', art);
}
function skinCtx() {
  return { lang: LANG(), game: t('title'), openModal, closeModal, owned: skOwned, worn: skWorn,
    wear: id => { SKP = null; if (id && skOwned()[id]) { DB().hskin = id; save(); } applySkin(); },
    preview: id => { SKP = id || null; applySkin(); } };
}
const openSkinPicker = () => { if (SSK) { closeModal(); setTimeout(() => SSK.openPicker(skinCtx()), 60); } };
const skT = k => window.SharedCharsI18n ? SharedCharsI18n.t(k, LANG()) : k;
const hsT = k => SSK ? SSK.t(k, LANG(), { g: t('title') }) : k;
applySkin();
addEventListener('resize', () => { clearTimeout(applySkin.t); applySkin.t = setTimeout(applySkin, 200); });

/* ---------------- the gacha ---------------- */
// the machine: a glass dome of ink capsules on a stand; the capsules carry the line figures of the game
// (2026-12-05 独立レビュー4「ガチャの機械が平らなベクター」) the machine is pixel art: a 50×60 grid of 4-unit pixels in the same 200×240 box
// (so the shake / crank / bobbing capsules keep their origins), outlines one pixel, light from the top left
function machineSvg() {
  /* (2026-12-07 ユーザー「ガチャのドット絵が酷いのでいい感じにしつつアニメーションもするように」) a new machine, 56 × 68 pixels: a glass dome half full of
     water with capsules floating in it (each bobs on its own), bubbles rising, a little eel looking out between them; a body in the
     accent colour with a lit side and a shaded side, a coin plate, a chute with a capsule waiting in it, a crank that turns when you
     pull; lamps along the base blink in turn. Every moving part is its own group (CSS animates them in steps). */
  const P = 4, ON = '#22304a', OB = '#4a2814', B = 'var(--accf)', BL = 'color-mix(in srgb,var(--accf) 55%,#fff)', BD = 'color-mix(in srgb,var(--accf) 68%,#5a2a10)', CR = '#fff6e2', CRD = '#ead9b4';
  const R = (x, y, c, w = 1, h = 1) => `<rect x="${x * P}" y="${y * P}" width="${w * P}" height="${h * P}" fill="${c}"/>`;
  const disc = (cx, cy, r, f) => { let o = ''; for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const d = Math.hypot(x + .5 - cx, y + .5 - cy); if (d <= r) { const c = f(x, y, d); if (c) o += R(x, y, c); } } return o; };
  let st = '';
  // the floor shadow, the base with its feet and a row of lamps
  st += R(9, 65, 'rgba(20,40,70,.22)', 38, 2) + R(7, 57, OB, 42, 8) + R(8, 58, CR, 40, 6) + R(8, 62, CRD, 40, 2) + R(8, 58, '#fffdf4', 40, 1) + R(9, 64, OB, 5, 2) + R(42, 64, OB, 5, 2);
  let lamps = ''; for (let k = 0; k < 9; k++) lamps += `<g class="lamp l${k % 3}">${R(11 + k * 4, 60, '#ffcf4d', 2, 2)}${R(11 + k * 4, 60, '#fff3b0', 1, 1)}</g>`;
  // the body: a trapezoid, lit on the left and shaded on the right and under the dome
  for (let y = 38; y < 57; y++) { const ins = y < 41 ? 2 : y < 49 ? 1 : 0, x0 = 10 + ins, w = 36 - ins * 2; st += R(x0, y, OB, w, 1) + R(x0 + 1, y, B, w - 2, 1) + R(x0 + 1, y, BL, 2, 1) + R(x0 + w - 4, y, BD, 3, 1); }
  st += R(13, 38, BD, 30, 1) + R(11, 56, BD, 34, 1);
  // the coin plate: a slot and a star
  st += R(15, 42, OB, 14, 7) + R(16, 43, CR, 12, 5) + R(16, 47, CRD, 12, 1) + R(18, 44, OB, 1, 3) + R(22, 45, '#ffb238', 3, 1) + R(23, 44, '#ffb238', 1, 3) + R(21, 45, '#ffd98a', 1, 1) + R(25, 45, '#ffd98a', 1, 1);
  // the chute, a capsule waiting in it
  st += R(16, 50, OB, 14, 6) + R(17, 51, '#1d1720', 12, 4) + R(17, 51, '#3a2a30', 12, 1);
  const wait = disc(23, 54.5, 2.6, (x, y, d) => d > 1.9 ? ON : y < 54 ? '#ff9fb8' : '#fffdf6');
  // the dome: glass, water in its lower half, a rim of light
  const DX = 28, DY = 20, DR = 19.5;
  st += disc(DX, DY, DR, (x, y, d) => d > DR - 1 ? ON : y >= 21 ? (y === 21 ? '#eafcff' : ((x + y) & 7) === 0 ? '#b2e6f2' : '#c4eef7') : '#f4fdff');
  st += R(24, 0, ON, 8, 3) + R(25, 1, '#ff8a5c', 6, 1) + R(25, 1, '#ffc0a0', 2, 1) + R(21, 37, ON, 14, 2) + R(22, 37, '#8fa2c2', 12, 1);
  // capsules (each its own group): the top half in colour with a light, the bottom half white with a shade
  const CP = [[17, 30, '#ff9a52'], [26, 32, '#ff9fb8'], [36, 30, '#8fc4ff'], [21, 24, '#ffd36b'], [31, 25, '#c7a8ff'], [13, 23, '#9fe0b4'], [40, 23, '#6fd0d8'], [26, 17, '#ffb36b'], [35, 17, '#ff8fb4'], [18, 16, '#a9c8ff']];
  let caps = '';
  CP.forEach(([cx, cy, c], k) => { caps += `<g class="cap c${k % 5}">${disc(cx, cy, 4.3, (x, y, d) => d > 3.3 ? ON : y >= cy ? ((x > cx + 1 && y > cy) ? '#dfe6ee' : '#fffdf6') : ((x < cx - 1 && y < cy - 1) ? '#ffffff' : c))}${R(cx - 4, cy, ON, 8, 0.5)}</g>`; });
  // the eel looking out between the capsules
  const eel = `<g class="geel">${disc(29, 27.5, 3.2, (x, y, d) => d > 2.3 ? '#5a2c1c' : '#f39a5a')}${R(27, 30, '#5a2c1c', 1, 4)}${R(31, 30, '#5a2c1c', 1, 4)}${R(28, 30, '#f39a5a', 3, 2)}${R(28, 32, '#fff4ea', 3, 2)}${R(28, 27, '#2a1a16', 1, 1)}${R(30, 27, '#2a1a16', 1, 1)}</g>`;
  // bubbles in the water, the glare on the glass
  let bubs = ''; [[16, 34, 0], [33, 35, 1], [41, 30, 2], [24, 36, 3]].forEach(([x, y, k]) => { bubs += `<g class="gbub b${k}">${R(x, y, '#ffffff', 1, 1)}${R(x + 1, y - 1, '#ffffff', 1, 1)}</g>`; });
  const glare = disc(DX, DY, DR - 2, (x, y, d) => ((x - DX) * .8 + (y - DY) < -11 && d > 12.5 && d < 15.5) ? '#ffffff' : (x === 41 && y > 9 && y < 14) || (x === 42 && y > 11 && y < 16) ? 'rgba(255,255,255,.7)' : '');
  // the crank: a round knob with a handle
  const crank = `<g class="crank">${disc(38.5, 48.5, 4.4, (x, y, d) => d > 3.4 ? OB : (x < 38 && y < 48) ? '#fff0b0' : (x > 39 && y > 49) ? '#e0a020' : '#ffcf4d')}${R(38, 46, '#e5533f', 1, 5)}${R(36, 48, '#e5533f', 5, 1)}${R(38, 48, '#fff', 1, 1)}</g>`;
  return `<svg class="machine m2" id="mach" viewBox="0 0 224 272" shape-rendering="crispEdges" stroke="none" aria-hidden="true">${st}<g class="gwait">${wait}</g>${lamps}<g class="caps">${caps}</g>${eel}${bubs}<g opacity=".9">${glare}</g>${crank}</svg>`;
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
  const have = Object.assign({}, ownedMap()), haveSk = skOwned(); let refund = 0;
  const out = res.map(x => { if (x.s) { const was = haveSk[x.s] ? 1 : 0; haveSk[x.s] = 1; const rf = was ? GE.DUP_REFUND[x.r] : 0; refund += rf; return { s: x.s, r: x.r, isNew: !was, refund: rf }; }
    const i = x.c, was = have[i] || 0; have[i] = was + 1; const rf = was ? GE.DUP_REFUND[x.r] : 0; refund += rf; return { i, r: x.r, isNew: !was, refund: rf }; });
  SC.writeLedger(L => { L.spend = (L.spend | 0) + cost; L.refund = (L.refund | 0) + refund; });
  D.hsk = D.hsk || {}; out.forEach(o => { if (o.s) D.hsk[o.s] = 1; });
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
let zkRar0 = 1;
// (2026-12-09 ユーザー「キャラ図鑑もいい感じに」) the book in the achievements' shape: PC — a side pane (the eel, the title, the two books
// as tabs with their bars, the gacha and the coins) beside a band (the chosen character, or the eels' note) over cards of one size;
// phones — the same parts stacked. The rarities are pixel chips with their counts; the rewards are the achievements' cards.
const RCOL = { UR: '#9a6ff0', SSR: '#e0a21a', SR: '#ec7a4a', R: '#2d8fd0', N: '#7d8ea3', SP: '#20a8bf' };
function openZukan() {
  if (!ok) { toast('…'); return; }
  const av = SSK ? `<img class="axav" src="${SSK.thumb(skWorn())}" alt="">` : '';
  openModal(`<div class="axw"><aside class="axside"><div class="axhd">${av}<div class="axht"><small>${esc(t('title'))}</small><h3>${esc(t('zk.title'))}</h3></div><span class="axcnt num" id="zkCnt"></span></div>
      <div class="axtabs" id="zkTabs" role="tablist"></div><div class="axwt"><button type="button" class="btn go zkga" id="zkGa">${esc(t('ga.btn'))}</button>${coinPill()}</div></aside>
    <section class="axmain"><div class="axhero" id="zkHero"></div><div class="axbody" id="zkBody"></div></section></div>`, 'axm zkx');
  $('#zkGa').onclick = () => { closeModal(); setTimeout(openGacha, 60); };
  const md = $('#modal'); md.style.setProperty('--bx-gold', C.tintBox('#e8b53a', .8)); md.style.setProperty('--bx-soon', C.tintBox('#ec7a4a', .88));
  const draw = () => {
    const own = ownedMap(), cur = myIcon();
    if (zkMode !== 'skin') zkMode = 'prof'; if (zkRar0) { zkRar0 = 0; zkRar = 'mine'; }
    const L2 = (m) => m[LANG()] || m[String(LANG()).split('-')[0]] || m.en;
    const PROF = L2({ ja: 'プロフ', en: 'Profile', zh: '头像', 'zh-TW': '頭像', 'zh-Hant': '頭像', ko: '프로필', es: 'Perfil', fr: 'Profil', pt: 'Perfil', de: 'Profil', ru: 'Профиль', tr: 'Profil', id: 'Profil', hi: 'प्रोफ़ाइल', ar: 'الملف' });
    const MINE = LANG() === 'ja' ? 'もってる' : skT('zk.mine');
    const all = RO.map((d, i) => i).filter(i => rarityOf(i) !== 'SP'), have = all.filter(i => own[i]).length;
    const sk = SSK ? skinCtx() : null, skOwn = sk ? sk.owned() : {}, skAll = SSK ? SSK.list.length : 0, skHave = SSK ? SSK.list.filter(id => skOwn[id]).length : 0;
    const tabs = [['prof', PROF, 'octo', '#9a6ff0', have, all.length], ...(SSK ? [['skin', hsT('title'), 'eel', '#ec7a4a', skHave, skAll]] : [])];
    $('#zkCnt').innerHTML = zkMode === 'skin' ? `${skHave}<small>/${skAll}</small>` : `${have}<small>/${all.length}</small>`;
    $('#zkTabs').innerHTML = tabs.map(([k, l, ic, col, d, n]) => `<button type="button" role="tab" data-k="${k}" class="axtab${k === zkMode ? ' on' : ''}" style="--pc:${col};--bxt:${C.tintBox(col, .84)}" aria-selected="${k === zkMode}"><i class="ptile">${C.seaIc(ic)}</i><span class="axtl"><b>${esc(l)}</b><span class="axtb"><span class="abar"><i style="width:${(d / Math.max(1, n) * 100).toFixed(1)}%"></i></span><small class="num">${d}/${n}</small></span></span></button>`).join('');
    $$('#zkTabs button').forEach(b => b.onclick = () => { if (zkMode === b.dataset.k) return; zkMode = b.dataset.k; draw(); $('#zkBody').scrollTop = 0; });
    if (zkMode === 'skin' && SSK) {
      const wi = skWorn();
      $('#zkHero').innerHTML = `<div class="axband zkb" style="--pc:#ec7a4a;--bxt:${C.tintBox('#ec7a4a', .86)}"><span class="zkpic"><img src="${SSK.thumb(wi)}" alt=""></span><div class="axbt"><b>${esc(SSK.name(wi, LANG()))}</b><span class="zkdesc">${esc(hsT('note'))}</span></div>
        <span class="axring">${C.pxRing(skHave / Math.max(1, skAll))}<b class="num">${skHave}<small>/${skAll}</small></b></span></div>`;
      $('#zkBody').innerHTML = SSK.bookHtml(sk).replace(/^<p class="anote">[\s\S]*?<\/p>/, ''); SSK.wireBook($('#zkBody'), sk, draw); return;
    }
    let ids = zkRar === 'all' || zkRar === 'mine' ? RO.map((d, i) => i).filter(i => rarityOf(i) !== 'SP' || own[i]) : SC.byRarity(zkRar);
    if (zkRar === 'mine') ids = ids.filter(i => own[i]).sort((x, y) => RORD.indexOf(rarityOf(x)) - RORD.indexOf(rarityOf(y)) || x - y);
    if (zkSel < 0 || !own[zkSel]) zkSel = cur >= 0 ? cur : (ids.find(i => own[i]) ?? -1);
    const sr = zkSel >= 0 ? rarityOf(zkSel) : 'N', scol = RCOL[sr] || RCOL.N;
    $('#zkHero').innerHTML = zkSel >= 0 && own[zkSel] ? `<div class="axband zkb r-${sr}" style="--pc:${scol};--bxt:${C.tintBox(scol, .86)}"><span class="zkpic">${chImg(zkSel, 'big')}</span><div class="axbt"><span class="zkmeta">${rar(sr)}<small class="num">No.${String(zkSel + 1).padStart(3, '0')} · ×${own[zkSel]}</small></span><b>${esc(SC.name(zkSel, LANG()))}</b><em class="zkttl">${esc(SC.title(zkSel, LANG()))}</em><span class="zkdesc">${esc(SC.desc(zkSel, LANG()))}</span></div>
        <span class="zkset">${cur === zkSel ? `<span class="zknow">${esc(t('zk.current'))}</span>` : `<button type="button" class="btn go sm" id="zkSet">${esc(t('ga.set'))}</button>`}</span></div>`
      : `<div class="axband zkb" style="--pc:#9a6ff0;--bxt:${C.tintBox('#9a6ff0', .86)}"><i class="ptile big">${C.seaIc('octo')}</i><div class="axbt"><b>${esc(t('zk.title'))}</b><span class="zkdesc">${esc(t('zk.none'))}</span></div></div>`;
    const cnt = r => { const L = r === 'mine' ? all.filter(i => own[i]) : r === 'all' ? all : SC.byRarity(r).filter(i => rarityOf(i) !== 'SP'); return r === 'mine' ? `${L.length}` : `${L.filter(i => own[i]).length}/${L.length}`; };
    const A = C.achList().filter(a => a.g === 'coll' && /^(ic|rar)/.test(a.id));
    const rew = A.map(a => { const ready = C.owed(a) > 0, got = a.done && DB().claim[a.id];
      return `<div class="axc${a.done ? ' done' : ' lock'}${ready ? ' ready' : ''}${got ? ' got' : ''}">${got ? '<i class="axgot"><svg viewBox="0 0 8 8" shape-rendering="crispEdges"><path d="M6 1h1v2h-1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h1v1h1v1h1v-1h1v-1h1v-1h1z"/></svg></i>' : ''}<span class="axmd">${C.medal(a, true)}</span><b class="axn">${esc(a.name)}</b>
        <span class="axp">${a.done ? '' : `<span class="abar"><i style="width:${Math.max(2, a.v / a.n * 100).toFixed(1)}%"></i></span><small class="num">${a.v}/${a.n}</small>`}</span>
        ${ready ? `<button type="button" class="btn go sm aclaim" data-claim="${a.id}">${COIN}<span>${esc(t('a.claim'))}</span><b class="num">+${fmtN(a.coins)}</b></button>` : `<span class="axrw${got ? ' got' : ''}">${got ? esc(t('a.got')) : `${COIN}<b class="num">${fmtN(a.coins)}</b>`}</span>`}</div>`; }).join('');
    const sc = $('#zkBody').scrollTop;
    $('#zkBody').innerHTML = `<div class="zkchips">${['mine', 'all', ...RORD].map(r => `<button type="button" data-r="${r}" class="zkc${r === zkRar ? ' on' : ''}" style="--pc:${RCOL[r] || '#2a8fb0'}"><b>${r === 'mine' ? esc(MINE) : r === 'all' ? esc(t('zk.all')) : r}</b><small class="num">${cnt(r)}</small></button>`).join('')}</div>
      ${ids.length ? `<div class="zkg">${ids.map(i => own[i] ? `<button type="button" data-i="${i}" class="zkcell r-${rarityOf(i)}${i === cur ? ' eq' : ''}${i === zkSel ? ' sel' : ''}" style="--pc:${RCOL[rarityOf(i)] || RCOL.N}" title="${esc(SC.name(i, LANG()))}">${chImg(i)}<span class="zkr">${rarityOf(i)}</span>${own[i] > 1 ? `<span class="cnt num">×${own[i]}</span>` : ''}${i === cur ? '<i class="zkeq"></i>' : ''}</button>` : `<button type="button" disabled class="zkcell sil">${chImg(i)}<span class="no num">${i + 1}</span></button>`).join('')}</div>` : `<p class="anote zkempty">${esc(t('zk.none'))}</p>`}
      <div class="zkrw"><h4 class="zkrh">${esc(t('zk.rew'))}</h4><div class="axgrid">${rew}</div></div>`;
    $('#zkBody').scrollTop = sc;
    { const zi = $('#zkHero .zkpic'); if (zi && zkSel >= 0 && own[zkSel]) { zi.style.cursor = 'pointer'; zi.onclick = () => talk(zkSel, zi); } }
    $$('#zkBody .zkchips button').forEach(b => b.onclick = () => { zkRar = b.dataset.r; draw(); $('#zkBody').scrollTop = 0; });
    $$('#zkBody .zkg button[data-i]').forEach(b => b.onclick = () => { zkSel = +b.dataset.i; draw(); });
    $$('#zkBody [data-claim]').forEach(b => b.onclick = () => { C.claimAch([b.dataset.claim], b); draw(); C.renderProfile(); });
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
return { talk, ok, applySkin, skinNow, openSkinPicker, skT, hsT, hasSkins: !!SSK, dailyCoins, stageCoins, LEVEL_DONE, dayTier, monthMedals, extraAch, titleNow, openTitles, loginCheck, welcomeGift, migNote, openGacha, openZukan, freeTen, avatarHtml, rankAvatar, iconNum, myIcon, ownedBook, bookList };
};
})();
