/* さめが〜め POP! — app (home portal, puzzle / action game, economy, rankings) */
(function () {
'use strict';
const E = window.SameEngine, A = window.SameArt;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'samegame-pop-v1';
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const fmt = n => Math.round(n).toLocaleString('en-US');

/* ---------------- save data ---------------- */
const DEF = () => ({ v: 1, coin: 0, life: 0, mon: {}, name: '', icon: 0, own: { 0: 1 }, bg: 'dots', bgOwn: ['dots'], stamps: {}, stEq: [],
  set: { snd: 1, anim: 1, emb: 1, lang: '', skin: '' }, st: {}, dl: {}, act: { blitz: 0, rise: 0, mis: {} }, free: {},
  stats: { pops: 0, blocks: 0, big: 0, combo: 0, perfect: 0, hero: 0, fever: 0, games: 0, gacha: 0, days: 0 }, ach: {}, tut: {}, login: '' });
function load() {
  let d; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
  const b = DEF(); if (!d) return b;
  for (const k in b) if (d[k] === undefined) d[k] = b[k];
  for (const k of ['set', 'act', 'stats']) d[k] = Object.assign({}, b[k], d[k]);
  return d;
}
let DB = load();
try { const sp = localStorage.getItem('atlas-sfx'); if (sp === '0' || sp === '1') DB.set.snd = sp === '1' ? 1 : 0; } catch (e) {} // サイト共通のサウンド設定（トップページと連動）
const save = () => { DB.mt = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} if (window.__schedPush) window.__schedPush(); };

/* ---------------- i18n ---------------- */
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
let lang = DB.set.lang || (() => { const f = navigator.language || 'ja'; if (/^zh-(TW|HK|MO|Hant)/i.test(f)) return 'zh-TW'; const n = f.slice(0, 2).toLowerCase(); return LANGS.includes(n) ? n : 'en'; })();
function t(k, v) {
  const I = window.SAME_I18N || {};
  let s = (I[lang] && I[lang][k]) ?? (I.en && I.en[k]) ?? (I.ja && I.ja[k]) ?? k;
  if (v) s = s.replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
  return s;
}
function applyI18n() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  $$('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); e.setAttribute('aria-label', e.title); });
  document.title = t('title.doc');
}

/* ---------------- sound (WebAudio synth) ---------------- */
let AC = null;
let gestured = false; addEventListener('pointerdown', () => { gestured = true; }, { once: true, capture: true });
function ac() { if (!gestured) return null; if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d = .1, type = 'square', v = .08, slide = 0, delay = 0) {
  if (!DB.set.snd) return; const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f * slide), t0 + d);
  g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
  o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + d + .02);
}
function noise(d = .25, v = .15) {
  if (!DB.set.snd) return; const a = ac(); if (!a) return;
  const n = a.sampleRate * d, buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = buf; g.gain.value = v; s.connect(g); g.connect(a.destination); s.start();
}
const SND = {
  pop: (n, combo = 1) => { const f = 330 * 2 ** (Math.min(n, 20) / 14) * (1 + Math.min(combo - 1, 8) * .06); tone(f, .09, 'square', .07, 1.8); tone(f * 1.5, .07, 'triangle', .05, 1.4, .04); },
  bad: () => tone(140, .12, 'sawtooth', .05, .7),
  bomb: () => { noise(.35, .2); tone(90, .3, 'sine', .2, .4); },
  star: (i) => tone(660 * 2 ** (i / 4), .12, 'triangle', .08, 1.2, i * .02),
  fan: () => [0, 4, 7, 12, 16].forEach((s, i) => tone(523 * 2 ** (s / 12), .16, 'square', .06, 1, i * .09)),
  over: () => [7, 4, 0, -5].forEach((s, i) => tone(392 * 2 ** (s / 12), .18, 'triangle', .07, 1, i * .12)),
  tick: () => tone(1200, .04, 'square', .05),
  hero: () => [0, 7, 12].forEach((s, i) => tone(660 * 2 ** (s / 12), .1, 'square', .06, 1, i * .05)),
  coin: () => { tone(988, .06, 'square', .05); tone(1319, .12, 'square', .05, 1, .06); },
  fever: () => [0, 3, 7, 10, 12, 15].forEach((s, i) => tone(440 * 2 ** (s / 12), .1, 'sawtooth', .05, 1, i * .05)),
};

/* ---------------- data: stages, themes, missions ---------------- */
let STG = null;
const THEMES = ['cl', 'tr', 'rk', 'ic', 'bm', 'wd', 'pt', 'mx', 'ih', 'ln', 'dr', 'pr', 'hd', 'ch', 'ex'];
const ST_TOTAL = THEMES.length * 50;
const TIERS = ['t.0', 't.1', 't.2', 't.3', 't.4', 't.5'];
const PER = 10, UNLOCK = 6;
const stKey = (th, j) => th + '.' + j;
const stRec = th => { const a = []; for (let j = 0; j < 50; j++) a.push(DB.st[stKey(th, j)] || 0); return a; };
const stageOpen = (recs, j) => { const s = (j / PER) | 0; if (s === 0) return true; let c = 0; for (let i = (s - 1) * PER; i < s * PER; i++) if (recs[i]) c++; return c >= UNLOCK; };
const stMedal = (recs, s) => { const r = recs.slice(s * PER, s * PER + PER); if (r.some(v => !v)) return 0; if (r.every(v => v >= 3)) return 3; if (r.every(v => v >= 2)) return 2; return 1; };
// gimmick names used in action modes
const GIM = ['hero', 'bomb', 'rock', 'ice', 'wild', 'ink', 'line', 'prism', 'ice2', 'hid', 'cham'];
// action missions: m=mode, k=colors, t=seconds, g=gimmicks, goal=[type,value], s2/s3 = score for ★2/★3
const MIS = (() => {
  const L = [];
  const add = (tier, m, k, tm, g, goal, s1) => L.push({ id: L.length, tier, m, k, t: tm, g, goal, s2: Math.round(s1 * 1.6 / 100) * 100, s3: Math.round(s1 * 2.4 / 100) * 100 });
  // ROOKIE — one taste of every action mode
  add(0, 'blitz', 3, 60, ['hero'], ['score', 2000], 2000);
  add(0, 'order', 3, 60, ['hero'], ['orders', 5], 2500);
  add(0, 'fuse', 3, 0, ['bomb'], ['survive', 30], 2500);
  add(0, 'dive', 3, 60, ['hero'], ['pearls', 2], 2500);
  add(0, 'rise', 3, 0, [], ['survive', 60], 1500);
  add(0, 'blitz', 4, 60, ['hero', 'line'], ['big', 10], 3000);
  add(0, 'order', 4, 60, ['hero', 'ice'], ['score', 3000], 3000);
  add(0, 'fuse', 4, 0, ['bomb', 'wild'], ['combo', 5], 3000);
  add(0, 'dive', 4, 60, ['hero', 'rock'], ['pearls', 3], 3000);
  add(0, 'blitz', 4, 60, ['hero', 'prism'], ['fever', 1], 3500);
  // HERO — new blocks mixed in
  add(1, 'order', 4, 60, ['hero', 'line'], ['orders', 10], 5000);
  add(1, 'fuse', 4, 0, ['bomb', 'ice'], ['survive', 45], 5000);
  add(1, 'dive', 4, 60, ['hero', 'ice2'], ['pearls', 4], 4000);
  add(1, 'blitz', 5, 60, ['hero', 'cham'], ['score', 5000], 5000);
  add(1, 'rise', 4, 0, ['rock', 'line'], ['survive', 90], 3000);
  add(1, 'order', 5, 60, ['hero', 'prism'], ['combo', 8], 5000);
  add(1, 'fuse', 5, 0, ['bomb', 'line', 'ink'], ['big', 10], 5000);
  add(1, 'dive', 5, 60, ['hero', 'hid'], ['score', 4500], 4500);
  add(1, 'blitz', 5, 45, ['hero', 'ink', 'ice2'], ['hero', 4], 4500);
  add(1, 'rise', 5, 0, ['ice', 'prism'], ['survive', 100], 3500);
  // LEGEND — heavy mixes
  add(2, 'blitz', 5, 60, ['hero', 'bomb', 'line', 'prism'], ['score', 9000], 9000);
  add(2, 'order', 5, 45, ['hero', 'ink', 'cham'], ['orders', 12], 6000);
  add(2, 'fuse', 5, 0, ['bomb', 'rock', 'hid'], ['survive', 60], 7000);
  add(2, 'dive', 5, 60, ['hero', 'ice2', 'rock'], ['pearls', 6], 6000);
  add(2, 'rise', 5, 0, ['rock', 'ice2', 'cham'], ['survive', 150], 6000);
  add(2, 'blitz', 6, 60, ['hero', 'wild', 'hid'], ['big', 12], 6000);
  add(2, 'order', 6, 60, ['hero', 'line', 'prism', 'ice'], ['orders', 15], 8000);
  add(2, 'fuse', 6, 0, ['bomb', 'cham', 'ink'], ['fever', 3], 8000);
  add(2, 'dive', 6, 45, ['hero', 'hid', 'cham'], ['pearls', 5], 6000);
  add(2, 'rise', 6, 0, ['bomb', 'rock', 'ice2', 'hid', 'line'], ['survive', 180], 8000);
  return L;
})();
const MIS_TIER = ['mt.0', 'mt.1', 'mt.2'];

/* ---------------- daily ---------------- */
const DAILY_GIM = ['', 'rk', 'ic', 'bm', 'wd', 'pt', 'mx'];
const DAILY_GIM2 = ['', 'rk', 'ic', 'bm', 'wd', 'pt', 'mx', 'ih', 'ln', 'dr', 'pr', 'hd', 'ch', 'ex'];
// 3 difficulties a day: e (easy) / m (normal, key 'p' — the original daily) / h (hard)
const DIFFS = [
  { k: 'e', key: 'pe', w: 8, h: 10, c: 3, sc: .5, md: [8, 3] },
  { k: 'm', key: 'p', w: 10, h: 14, c: 4, sc: 1, md: [15, 5] },
  { k: 'h', key: 'ph', w: 12, h: 16, c: 5, sc: 1.5, md: [22, 8] },
];
const diffOf = k => DIFFS.find(x => x.k === k) || DIFFS[1];
function dailyCfg(date, k = 'm') {
  const D = diffOf(k), h0 = E.hashStr('same-' + date), GL = date >= '2026-10-22' ? DAILY_GIM2 : DAILY_GIM, g = GL[h0 % GL.length];
  const h = k === 'm' ? h0 : E.hashStr('same-' + date + '-' + k), r = E.rng(h);
  const base = { '': {}, rk: { rock: 7 }, ic: { ice: 14 }, bm: { bomb: 6 }, wd: { wild: 4 }, pt: { paint: 5 }, mx: { rock: 3, bomb: 3, ice: 6 }, ih: { ice2: 10 }, ln: { row: 3 }, dr: { colm: 3 }, pr: { prism: 3 }, hd: { hid: 12 }, ch: { cham: 6 }, ex: { ice2: 4, row: 2, prism: 1, hid: 5, cham: 2 } }[g], sp = {};
  for (const x in base) sp[x] = Math.max(1, Math.round(base[x] * D.sc));
  return { g, board: E.randomBoard(D.w, D.h, D.c, r, sp), seed: h, D };
}
const dlRec = (date) => { const r = DB.dl[date] || (DB.dl[date] = { p: { s: 0, left: -1, md: 0 }, b: { s: 0, a: 0 } }); r.pe = r.pe || { s: 0, left: -1, md: 0 }; r.ph = r.ph || { s: 0, left: -1, md: 0 }; for (const [, k] of DACT) r[k] = r[k] || { s: 0, a: 0 }; return r; };
const medalFor = (left, k = 'm') => { const [b, sv] = diffOf(k).md; return left === 0 ? 3 : left <= sv ? 2 : left <= b ? 1 : 0; };
// daily action modes: ranking key + saved record key
const DACT = [['blitz', 'b'], ['order', 'o'], ['fuse', 'f'], ['dive', 'v']];
const dkOf = m => (DACT.find(x => x[0] === m) || DACT[0])[1];
const NEWB = today() >= '2026-10-22' ? ['line', 'prism'] : [];
const DACT_CFG = { blitz: { k: 4, t: 60, g: ['hero', 'bomb', ...NEWB] }, order: { k: 4, t: 60, g: ['hero', ...NEWB] }, fuse: { k: 4, t: 60, g: ['bomb'] }, dive: { k: 4, t: 60, g: ['hero'] } };
const dayAct = r => DACT.some(([, k]) => r[k] && r[k].a > 0);
const dayPlayed = r => !!r && (r.p.left >= 0 || (r.pe && r.pe.left >= 0) || (r.ph && r.ph.left >= 0) || dayAct(r));
const dayGold = r => !!r && [r.pe, r.p, r.ph].some(x => x && x.md >= 3);
function streak() {
  let n = 0; const d = new Date();
  for (;;) { const r = DB.dl[ymd(d)]; if (dayPlayed(r)) { n++; d.setDate(d.getDate() - 1); } else if (n === 0 && ymd(d) === today()) { d.setDate(d.getDate() - 1); } else break; if (n > 999) break; }
  return n;
}

/* ---------------- coins / achievements ---------------- */
function addCoin(n, why) {
  n = Math.max(0, Math.round(n)); if (!n) return 0;
  DB.coin += n; DB.life += n; const ym = today().slice(0, 7); DB.mon[ym] = (DB.mon[ym] || 0) + n; save(); updateCoins();
  pushScores();
  return n;
}
const ACH = [
  // id, group, test(stats) → [value, goal], reward
  ['first', s => [s.pops, 1], 30], ['pops100', s => [s.pops, 100], 80], ['pops1k', s => [s.pops, 1000], 300], ['pops5k', s => [s.pops, 5000], 800],
  ['big10', s => [s.big, 10], 80], ['big20', s => [s.big, 20], 200], ['big30', s => [s.big, 30], 500],
  ['perf1', s => [s.perfect, 1], 100], ['perf10', s => [s.perfect, 10], 300], ['perf50', s => [s.perfect, 50], 800],
  ['combo10', s => [s.combo, 10], 100], ['combo20', s => [s.combo, 20], 300], ['combo30', s => [s.combo, 30], 600],
  ['hero10', s => [s.hero, 10], 100], ['hero50', s => [s.hero, 50], 400],
  ['fever5', s => [s.fever, 5], 100], ['fever30', s => [s.fever, 30], 400],
  ['st10', () => [Object.values(DB.st).filter(v => v).length, 10], 100], ['st100', () => [Object.values(DB.st).filter(v => v).length, 100], 400], ['st400', () => [Object.values(DB.st).filter(v => v).length, ST_TOTAL], 3500],
  ['star3x50', () => [Object.values(DB.st).filter(v => v >= 3).length, 50], 400],
  ['theme1', () => [THEMES.filter(th => stRec(th).every(v => v)).length, 1], 500],
  ['mis10', () => [Object.values(DB.act.mis).filter(v => v).length, 10], 200], ['mis30', () => [Object.values(DB.act.mis).filter(v => v).length, 30], 800], ['mis3s', () => [Object.values(DB.act.mis).filter(v => v >= 3).length, 30], 1500],
  ['daily7', () => [streak(), 7], 300], ['daily30', () => [streak(), 30], 1000],
  ['gold10', () => [Object.values(DB.dl).filter(dayGold).length, 10], 500],
  ['blitz10k', () => [DB.act.blitz, 10000], 300], ['rise10k', () => [DB.act.rise, 10000], 300],
  ['col30', () => [colOwned(), 50], 300], ['col100', () => [colOwned(), 200], 3000], ['colall', () => [colOwned(), COL_TOTAL], 10000],
];
const achDone = () => ACH.filter(([id, f]) => { const [v, g] = f(DB.stats); return v >= g && !DB.ach[id]; }).length;
function updateBadges() { const n = achDone(); $$('#bnav .dot, .plinks .dot').forEach(d => d.hidden = !n); $$('#btnAch .dot').forEach(d => { d.style.display = n ? 'block' : 'none'; }); }

/* ---------------- online rankings ---------------- */
const ON = window.SameOnline;
async function pushScores() {
  if (!ON || !ON.available || !DB.name) return;
  const ym = today().slice(0, 7), who = { n: DB.name, i: DB.icon };
  try { await ON.putScore('same/m/' + ym, Object.assign({ s: DB.mon[ym] || 0 }, who)); await ON.putScore('same/t', Object.assign({ s: DB.life }, who)); } catch (e) {}
}

/* ============================================================ HOME ============================================================ */
let homeTab = 'daily', themeOpen = null;
function updateCoins() { $$('.coinv').forEach(e => e.textContent = fmt(DB.coin)); }
const SKINS = ['vintage', 'mid', 'pop', 'riso', 'night', 'swiss', 'wa', 'pixel'];
const SKIN_FONTS = { swiss: 'Archivo+Black', wa: 'Shippori+Mincho+B1:wght@600;800', pixel: 'DotGothic16' };
function applySkin() {
  const q = new URLSearchParams(location.search).get('skin');
  const sk = SKINS.includes(q) ? q : (SKINS.includes(DB.set.skin) ? DB.set.skin : 'vintage');
  document.body.dataset.skin = sk; A.setStyle(sk === 'mid' ? 'mid' : 'pop'); A.syncPalette(); setBg(); setWords();
  if (SKIN_FONTS[sk] && !document.getElementById('font-' + sk)) { const l = document.createElement('link'); l.id = 'font-' + sk; l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${SKIN_FONTS[sk]}&display=swap`; document.head.appendChild(l); }
}
function setBg() { const b = A.BGS.find(x => x.id === DB.bg) || A.BGS[0]; $('#bg').style.background = b.css(); document.body.dataset.bg = b.id; }
function profCard() {
  const lv = Math.floor(Math.sqrt(DB.life / 50)) + 1;
  $('#profCard').innerHTML = `<button class="pic" id="pfEdit" aria-label="${esc(t('pf.edit'))}">${picHTML()}</button>
    <div class="pinfo"><b class="pname">${esc(DB.name || t('pf.guest'))}</b></div>
    <div class="plc"><span class="plv">LV.${lv}</span><div class="pcoin" title="${esc(t('coin.own', { s: t('series') }))}">${A.ICON.coin}<b class="coinv">${fmt(DB.coin)}</b></div></div>
    <div class="pstreak"><b>${streak()}</b><span>${esc(t('pf.streak'))}</span></div>
    <div class="pextra"><div class="plvbar"><span>LV.${lv} → ${lv + 1}</span><span class="bar"><i style="width:${Math.min(100, (DB.life - 50 * (lv - 1) ** 2) / (50 * lv ** 2 - 50 * (lv - 1) ** 2) * 100)}%"></i></span></div>
      <ul class="pst"><li><span>${esc(t('ht.stage'))}</span><b>${Object.values(DB.st).filter(v => v).length}<small>/${ST_TOTAL}</small></b></li><li><span>${esc(t('m.h'))}</span><b>${Object.values(DB.act.mis).filter(v => v).length}<small>/30</small></b></li>
      <li><span>${esc(t('bk.title'))}</span><b>${colOwned()}<small>/${COL_TOTAL}</small></b></li><li><span>BLITZ</span><b>${DB.act.blitz ? fmt(DB.act.blitz) : '—'}</b></li></ul>
      ${googleBox()}<div class="plinks"><button class="btn" data-go="gacha">${A.ICON.gacha}${esc(t('ga.title'))}</button><button class="btn" data-go="book">${A.ICON.book}${esc(t('bk.title'))}</button><button class="btn" data-go="ach">${A.ICON.trophy}${esc(t('ach.title'))}<i class="dot" ${achDone() ? '' : 'hidden'}></i></button><button class="btn" data-go="rank">${A.ICON.rank}${esc(t('rk.title'))}</button></div></div>`;
  $$('[data-go]', $('#profCard')).forEach(b => b.onclick = () => ({ gacha: () => openGacha(), book: () => openBook(), ach: openAch, rank: () => openRank('p') })[b.dataset.go]());
  $('#pfEdit').onclick = () => openProfile();
  const pn = $('#profCard .pname'); pn.title = t('pf.name'); pn.onclick = () => {
    const inp = document.createElement('input'); inp.className = 'pname pnin'; inp.maxLength = 12; inp.value = DB.name; inp.placeholder = t('pf.ph'); pn.replaceWith(inp); inp.focus(); inp.select();
    let done = false; const fin = ok => { if (done) return; done = true; if (ok) { DB.name = inp.value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); save(); pushScores(); } profCard(); };
    inp.onkeydown = e => { if (e.key === 'Enter') fin(true); if (e.key === 'Escape') fin(false); }; inp.onblur = () => fin(true);
  };
  const gb = $('#pfGoogle'); if (gb) gb.onclick = googleLogin;
}
document.addEventListener('click', e => {
  if (!matchMedia('(max-width:860px)').matches) return;
  const tile = e.target.closest('.dlv, .dact, .acard'); if (!tile || e.target.closest('button')) return;
  const main = tile.querySelector('[data-dl], [data-da], #aBlitz, #aRise, [data-am]'); if (main && !main.disabled) main.click();
});
document.addEventListener('click', e => { const b = e.target.closest('[data-rule]'); if (b) { e.stopPropagation(); modeTip(b.dataset.rule); } });
/* phones (portrait): one section at a time + a fixed tab bar at the bottom. Free play sits at the bottom of デイリー,
   the profile + calendar/login bonus move into マイページ, and the gacha gets its own tab. PC keeps the original layout. */
const PHONE = matchMedia('(max-width:760px)');
const BNAV = [['daily', 'ht.daily', 'daily'], ['stage', 'ht.stage', 'stage'], ['action', 'ht.action', 'action'], ['gacha', 'ga.title', 'gacha'], ['me', 'ht.me', 'user']];
function layoutHome() {
  const ph = PHONE.matches, me = $('.hpanel.me');
  if (ph) {
    if ($('#profCard').parentNode !== me) me.append($('#profCard'), $('#dCal'));
  } else if ($('#profCard').parentNode === me) {
    $('#home').prepend($('#profCard')); $('#dBox').append($('#dCal'));
  }
  document.body.classList.toggle('phnav', ph);
}
function renderHome() {
  layoutHome();
  if (!PHONE.matches && (homeTab === 'gacha' || homeTab === 'me')) homeTab = 'daily';
  profCard(); updateCoins(); updateBadges();
  $$('#htabs button').forEach(b => b.classList.toggle('on', b.dataset.p === homeTab));
  $$('#bnav button').forEach(b => { const on = b.dataset.p === homeTab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $$('.hpanel').forEach(p => p.hidden = p.dataset.p !== homeTab);
  if (homeTab === 'daily') renderDaily();
  if (homeTab === 'stage') themeOpen ? renderTheme(themeOpen) : renderThemes();
  if (homeTab === 'action') renderAction();
  if (homeTab === 'me') renderCal();
  if (homeTab === 'gacha') openGacha($('#gachaPanel'));
  drawSG();
}
/* phones: tabs that stack several groups (アクション = modes + 3 mission ranks, a stage list = STAGE 1–5) get a row of
   group chips fixed right above the bottom bar; only the chosen group is shown. The choice is kept in the settings. */
function sgState() {
  if (!PHONE.matches || $('#home').hidden) return null;
  let key, gs, def;
  if (homeTab === 'daily') {
    const r = dlRec(today());
    key = 'daily'; def = ['pe', 'p', 'ph'].some(k => r[k].left < 0) ? 'puzzle' : DACT.some(([, k]) => r[k].a < 3) ? 'act' : 'puzzle';
    gs = [{ id: 'puzzle', lb: t('d.puzzle'), open: 1 }, { id: 'act', lb: t('d.act'), open: 1 }, { id: 'free', lb: t('f.title'), open: 1 }];
  } else if (homeTab === 'action') {
    key = 'action'; def = 'modes';
    gs = [{ id: 'modes', lb: t('sg.modes'), open: 1 }].concat(MIS_TIER.map((k, tier) => {
      const list = MIS.filter(m => m.tier === tier), stars = list.reduce((a, m) => a + (DB.act.mis[m.id] || 0), 0);
      const prev = tier ? MIS.filter(m => m.tier === tier - 1 && DB.act.mis[m.id]).length : 10;
      return { id: 'm' + tier, lb: t(k), sub: '★' + stars, open: prev >= UNLOCK };
    }));
  } else if (homeTab === 'stage' && themeOpen) {
    const recs = stRec(themeOpen), nx = recs.findIndex((v, j) => !v && stageOpen(recs, j));
    key = 'st.' + themeOpen; def = 's' + (nx < 0 ? 0 : Math.floor(nx / PER));
    gs = [0, 1, 2, 3, 4].map(st => ({ id: 's' + st, lb: String(st + 1), sub: t(TIERS[st]), open: stageOpen(recs, st * PER), done: recs.slice(st * PER, st * PER + PER).every(v => v) }));
  } else return null;
  const v = (DB.set.sg || {})[key];
  return { key, gs, sel: gs.some(g => g.id === v) ? v : def };
}
function drawSG() {
  const bar = $('#sgbar'); if (!bar) return;
  const S = sgState();
  document.body.classList.toggle('has-sg', !!S);
  $$('.hpanel.daily, .hpanel[data-p="action"]').forEach(p => { if (S && p.dataset.p === homeTab) p.dataset.sg = S.sel; else delete p.dataset.sg; });
  bar.hidden = !S;
  if (!S) { bar.innerHTML = ''; return; }
  bar.dataset.k = homeTab;
  bar.innerHTML = S.gs.map(g => `<button type="button" data-sg="${g.id}" class="${g.id === S.sel ? 'on' : ''} ${g.open ? '' : 'lk'} ${g.done ? 'done' : ''}" aria-pressed="${g.id === S.sel}">${g.open ? '' : A.ICON.lock}<b>${esc(g.lb)}</b>${g.sub ? `<small>${esc(g.sub)}</small>` : ''}</button>`).join('');
  const on = bar.querySelector('.on'); if (on) bar.scrollLeft = Math.max(0, on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2);
  $$('button', bar).forEach(b => b.onclick = () => {
    if (b.dataset.sg === S.sel) return;
    DB.set.sg = Object.assign({}, DB.set.sg, { [S.key]: b.dataset.sg }); save();
    if (homeTab === 'action') renderAction(); else if (themeOpen) renderTheme(themeOpen); else drawSG();
    const pn = $(`.hpanel[data-p="${homeTab}"]`); if (pn) pn.scrollTop = 0;
  });
}
function setHomeTab(p) {
  const same = p === homeTab; homeTab = p; if (p !== 'stage') themeOpen = null;
  renderHome(); if (!same) { const pn = $(`.hpanel[data-p="${p}"]`); if (pn) pn.scrollTop = 0; }
}
PHONE.addEventListener('change', () => { if (!$('#home').hidden) renderHome(); else layoutHome(); });
function miniBoard(b, cls = 'mini') {
  const w = b.length, h = Math.max(...b.map(c => c.length));
  let s = `<svg viewBox="0 0 ${w * 10} ${h * 10}" class="${cls}">`;
  b.forEach((c, x) => c.forEach((v, y) => {
    const ty = E.typ(v), fill = ty === E.T.HID ? '#8b8478' : ty === E.T.ROCK ? '#a8a8a8' : ty === E.T.WILD ? '#fff' : A.BC[E.col(v)];
    s += `<rect x="${x * 10 + .5}" y="${(h - 1 - y) * 10 + .5}" width="9" height="9" style="fill:${fill};stroke:var(--ink)" stroke-width="1"/>`;
    if (ty === E.T.ICE) s += `<rect x="${x * 10 + 2}" y="${(h - 1 - y) * 10 + 2}" width="6" height="6" fill="#BFE9FF" opacity=".8"/>`;
    if (ty === E.T.BOMB) s += `<circle cx="${x * 10 + 5}" cy="${(h - 1 - y) * 10 + 5}" r="2.6" fill="#000"/>`;
  }));
  return s + '</svg>';
}
function renderDaily() {
  const d = today(), r = dlRec(d), c0 = dailyCfg(d, 'm');
  const gname = c0.g ? t('th.' + c0.g) : t('th.cl');
  $('#dPuzzle').innerHTML = `<div class="ptag">${esc(t('d.puzzle'))}<i>${esc(d.slice(5).replace('-', '/'))}</i></div>
    <div class="dhead"><div><h3>${esc(t('d.puzzle.h'))}</h3><p>${esc(t('d.puzzle.d'))}</p></div><span class="gimrow"><span class="chip">${A.themeIcon(c0.g || 'cl')}${esc(t('d.gim'))}：${esc(gname)}</span>${c0.g ? `<button class="btn sm rulebtn" data-thrule="${c0.g}">?${esc(t('gi.rule'))}</button>` : ''}</span></div>
    <div class="dlvs">${DIFFS.map(D => { const rr = r[D.key], cf = dailyCfg(d, D.k), played = rr.left >= 0;
      return `<div class="dlv lv-${D.k}"><div class="dic">${miniBoard(cf.board)}</div><div class="dlt"><b>${esc(t('dl.' + D.k))}</b><small>${D.w}×${D.h} · ${D.c}${esc(t('u.colors'))}</small>
        <span class="dbest"><span>${esc(t('d.best'))}</span><b>${played ? fmt(rr.s) : '—'}</b>${rr.md ? `<i class="medal m${rr.md}"></i>` : ''}</span></div>
        <div class="dlb"><button class="btn ${D.k === 'e' ? 'blue' : D.k === 'm' ? 'red' : 'dark'}" data-dl="${D.k}">${A.ICON.play}${esc(t(played ? 'd.again' : 'd.play'))}</button><button class="btn sm" data-rank="${D.key}">${A.ICON.rank}</button></div></div>`; }).join('')}</div>
    <p class="note">${esc(t('d.medals2'))}</p>`;
  $$('[data-dl]').forEach(b => b.onclick = () => startDaily(b.dataset.dl));
  $$('[data-thrule]').forEach(b => b.onclick = e => { e.stopPropagation(); maybeThemeTip(b.dataset.thrule, true); });
  $$('[data-rank]', $('#dPuzzle')).forEach(b => b.onclick = () => openRank(b.dataset.rank));
  renderDailyAct();
  renderCal();
  renderFree();
}
let calOff = 0;
function renderCal() {
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + calOff);
  const y = base.getFullYear(), m = base.getMonth(), first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), td = today();
  let cells = '';
  for (let i = 0; i < first; i++) cells += '<i></i>';
  let gold = 0, played = 0;
  for (let d = 1; d <= days; d++) {
    const k = `${y}-${pad(m + 1)}-${pad(d)}`, r = DB.dl[k], mds = r ? [r.pe, r.p, r.ph].map(x => x ? x.md : 0) : [0, 0, 0], md = Math.max(...mds), bl = !!r && dayAct(r);
    if (dayGold(r)) gold++; if (dayPlayed(r)) played++;
    cells += `<span class="${k === td ? 'today' : ''} ${md ? 'has' : ''}"><b>${d}</b>${md ? `<span class="mds">${mds.map(v => `<i class="medal m${v}"></i>`).join('')}</span>` : ''}${bl ? '<em></em>' : ''}</span>`;
  }
  $('#dCal').innerHTML = `<div class="calh"><button class="ib sm" id="calP">${A.ICON.back}</button><b>${y}.${pad(m + 1)}</b><button class="ib sm flip" id="calN" ${calOff >= 0 ? 'disabled' : ''}>${A.ICON.back}</button></div>
    <div class="calw">${[0, 1, 2, 3, 4, 5, 6].map(i => `<i>${esc(t('wd.' + i))}</i>`).join('')}</div><div class="calg">${cells}</div>
    <div class="calsum"><span><i class="medal m3"></i>×${gold}</span><span>${esc(t('cal.played', { n: played }))}</span><span class="stk">${esc(t('cal.streak', { n: streak() }))}</span></div>${lbTrack()}`;
  $('#calP').onclick = () => { calOff--; renderCal(); };
  $('#calN').onclick = () => { if (calOff < 0) { calOff++; renderCal(); } };
}
const FREE_SIZES = [[8, 8], [10, 12], [12, 16]];
let freeSz = 1, freeK = 4, freeO = matchMedia('(min-width:1000px)').matches ? 'h' : 'v';
const freeDims = i => { const [w, h] = FREE_SIZES[i]; return freeO === 'h' ? [h, w] : [w, h]; };
function renderFree() {
  const best = DB.free[`${freeSz}.${freeK}${freeO === 'h' ? 'h' : ''}`] || 0;
  const oIco = o => `<svg viewBox="0 0 24 24" width="22" height="22"><rect x="${o === 'h' ? 3 : 7}" y="${o === 'h' ? 7 : 3}" width="${o === 'h' ? 18 : 10}" height="${o === 'h' ? 10 : 18}" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>`;
  const [fw, fh] = freeDims(freeSz);
  $('#dFree').innerHTML = `<div class="ptag yel">${esc(t('f.title'))}</div>
    <div class="fhead"><div class="dthumb ficon">${miniBoard(E.randomBoard(fw, fh, freeK, E.rng(11)))}</div><div><h3>${esc(t('f.head'))}</h3><div class="dbest"><span>${esc(t('d.best'))}</span><b>${best ? fmt(best) : '—'}</b></div></div></div>
    <p class="sub">${esc(t('f.desc'))}</p>
    <div class="fopts"><div class="frow" style="--n:2"><span>${esc(t('f.orient'))}</span>${['h', 'v'].map(o => `<button class="chipb ori ${o === freeO ? 'on' : ''}" data-o="${o}">${oIco(o)}${esc(t('f.' + o))}</button>`).join('')}</div>
    <div class="frow" style="--n:3"><span>${esc(t('f.size'))}</span>${FREE_SIZES.map((_, i) => { const [w, h] = freeDims(i); return `<button class="chipb ${i === freeSz ? 'on' : ''}" data-sz="${i}">${w}×${h}</button>`; }).join('')}</div>
    <div class="frow" style="--n:4"><span>${esc(t('f.colors'))}</span>${[3, 4, 5, 6].map(k => `<button class="chipb ${k === freeK ? 'on' : ''}" data-k="${k}">${k}</button>`).join('')}</div></div>
    <div class="dbtns"><button class="btn big yel" id="fPlay">${A.ICON.play}${esc(t('d.play'))}</button></div>`;
  $$('[data-sz]', $('#dFree')).forEach(b => b.onclick = () => { freeSz = +b.dataset.sz; renderFree(); });
  $$('[data-k]', $('#dFree')).forEach(b => b.onclick = () => { freeK = +b.dataset.k; renderFree(); });
  $$('[data-o]', $('#dFree')).forEach(b => b.onclick = () => { freeO = b.dataset.o; renderFree(); });
  $('#fPlay').onclick = startFree;
}
const THEME_COL = ['#19A35B', '#5BD3E8', 'var(--mute)', '#6A93F2', 'var(--red)', 'var(--yel)', '#FF4FA0', '#7B3FD0', '#8FB8CC', '#D9622B', '#7A8B3A', '#B18AF0', '#8B8478', '#3E8C86', '#2F2A26'];
function renderThemes() {
  const el = $('#stagePanel');
  let html = `<div class="sechead"><h2>${esc(t('st.h'))}</h2><p>${esc(t('st.d'))}</p></div><div class="tgrid">`;
  THEMES.forEach((th, i) => {
    const recs = stRec(th), done = recs.filter(v => v).length, stars = recs.reduce((a, b) => a + b, 0), comp = done === 50;
    html += `<button class="tcard ${comp ? 'comp' : ''}" data-th="${th}" style="--tc:${THEME_COL[i]}">
      <span class="tic">${A.themeIcon(th)}</span>
      <span class="tt"><b>${esc(t('th.' + th))}</b><small>${esc(t('th.' + th + '.d'))}</small>
      <span class="bar"><i style="width:${done * 2}%"></i></span>
      <span class="tmeta"><em>${done}/50</em><em class="st">★ ${stars}/150</em><span class="medals">${[0, 1, 2, 3, 4].map(s => `<i class="medal m${stMedal(recs, s)}"></i>`).join('')}</span></span></span>
      ${comp ? `<span class="crown">${esc(t('st.comp'))}</span>` : ''}</button>`;
  });
  el.innerHTML = html + '</div>';
  $$('.tcard', el).forEach(b => b.onclick = () => { themeOpen = b.dataset.th; renderTheme(themeOpen); maybeThemeTip(themeOpen); });
  drawSG();
}
function renderTheme(th) {
  const el = $('#stagePanel'), recs = stRec(th), ti = THEMES.indexOf(th);
  let next = recs.findIndex((v, j) => !v && stageOpen(recs, j));
  let html = `<div class="thead" style="--tc:${THEME_COL[ti]}"><button class="btn sm" id="thBack">${A.ICON.back}${esc(t('u.list'))}</button>
    <span class="tic">${A.themeIcon(th)}</span><div><h2>${esc(t('th.' + th))}</h2><p>${esc(t('th.' + th + '.r'))}</p>${th !== 'cl' ? `<button class="btn sm" id="thRule">${A.ICON.play}${esc(t('st.demo'))}</button>` : ''}</div>
    <div class="ring" style="--p:${recs.filter(v => v).length * 2}"><b>${recs.filter(v => v).length}</b><small>/50</small></div></div>`;
  const SG = sgState();
  html += '<div class="stgs">';
  for (let s = 0; s < 5; s++) {
    if (SG && SG.sel !== 's' + s) continue;
    const open = stageOpen(recs, s * PER), md = stMedal(recs, s), cl = recs.slice(s * PER, s * PER + PER).filter(v => v).length;
    const need = s ? Math.max(0, UNLOCK - recs.slice((s - 1) * PER, s * PER).filter(v => v).length) : 0;
    html += `<section class="stg tier${s}"><div class="stgh"><b>STAGE ${s + 1}</b><span class="tier">${esc(t(TIERS[s]))}</span><span class="cnt">${cl}/10</span>${md ? `<i class="medal m${md}"></i>` : ''}</div>`;
    if (!open) html += `<div class="locked">${A.ICON.lock}${esc(t('st.lock', { s, n: need }))}</div>`;
    else {
      html += '<div class="tiles">';
      for (let j = s * PER; j < s * PER + PER; j++) html += `<button class="tile ${recs[j] ? 'done' : ''} ${j === next ? 'next' : ''}" data-j="${j}"><b>${j + 1}</b><span class="stars">${'★'.repeat(recs[j])}${'☆'.repeat(3 - recs[j])}</span>${j === next ? '<i>NEXT</i>' : ''}</button>`;
      html += '</div>';
    }
    html += '</section>';
  }
  html += '</div>';
  el.innerHTML = html;
  $('#thBack').onclick = () => { themeOpen = null; renderThemes(); };
  const tr = $('#thRule'); if (tr) tr.onclick = () => maybeThemeTip(th, true);
  $$('.tile', el).forEach(b => b.onclick = () => startStage(th, +b.dataset.j));
  drawSG();
}
/* デイリーアクション: the daily boards of the action modes, in デイリー between the daily puzzle and free play
   (2026-12-01 it moved to the top of アクション; 2026-12-02 back to デイリー on request, so every daily board is in one tab) */
function renderDailyAct() {
  const d = today(), r = dlRec(d);
  $('#dBlitz').innerHTML = `<div class="ptag blue">${esc(t('d.act'))}</div>
    <p class="sub dasub">${esc(t('d.act.d')).replace(/(。|\. )/, '$1<br>')}（${esc(t('d.act.n'))}）</p>
    <div class="dacts">${DACT.map(([m, k]) => { const rr = r[k], left = 3 - rr.a;
      return `<div class="dact m-${m}"><span class="daic">${miniModeIcon(m)}</span><span class="dat"><b>${m === 'blitz' ? 'BLITZ' : esc(t('a.' + m))}</b><small class="dadesc">${esc(t('a.' + m + '.s'))}</small><span class="dbest"><span>${esc(t('d.best'))}</span><b>${rr.a ? fmt(rr.s) : '—'}</b></span></span>
        <span class="dabtm"><span class="tries">${[0, 1, 2].map(i => `<i class="${i < rr.a ? 'used' : ''}"></i>`).join('')}<em>${esc(t('d.tries', { n: left }))}</em></span><button class="btn" data-da="${m}" ${left <= 0 ? 'disabled' : ''}>${A.ICON.play}${esc(t(left > 0 ? 'd.play' : 'd.done'))}</button><button class="btn sm" data-rank="${k}">${A.ICON.rank}</button><button class="btn sm qbtn" data-rule="${m}" aria-label="${esc(t('tu.rule'))}">?</button></span></div>`; }).join('')}</div>`;
  $$('[data-da]').forEach(b => b.onclick = () => startDailyAct(b.dataset.da));
  $$('[data-rank]', $('#dBlitz')).forEach(b => b.onclick = () => openRank(b.dataset.rank));
}
function renderAction() {
  const el = $('#actPanel'), SG = sgState(), sgOn = id => !SG || SG.sel === id;
  let html = !sgOn('modes') ? '' : `<div class="acards">
    <div class="card acard red"><div class="ptag">BLITZ</div><button class="qbtn qc" data-rule="blitz">?</button><span class="amini">${miniModeIcon('blitz')}</span><div class="abig">${A.burst(14, 47, 31, 'var(--yel)')}<b>60</b></div><h3>${esc(t('a.blitz'))}</h3><p>${esc(t('a.blitz.d'))}</p><div class="dbest"><span>${esc(t('d.best'))}</span><b>${DB.act.blitz ? fmt(DB.act.blitz) : '—'}</b></div><button class="btn big yel" id="aBlitz">${A.ICON.play}${esc(t('d.play'))}</button></div>
    <div class="card acard blue"><div class="ptag yel">RISE</div><button class="qbtn qc" data-rule="rise">?</button><span class="amini mrise"><i></i><i></i><i></i></span><div class="abig rise"><i></i><i></i><i></i><i></i></div><h3>${esc(t('a.rise'))}</h3><p>${esc(t('a.rise.d'))}</p><div class="dbest"><span>${esc(t('d.best'))}</span><b>${DB.act.rise ? fmt(DB.act.rise) : '—'}</b></div><button class="btn big yel" id="aRise">${A.ICON.play}${esc(t('d.play'))}</button></div>
    ${NEW_MODES.map((m, i) => `<div class="card acard ${['grn', 'plum', 'teal'][i]}"><div class="ptag ${i === 1 ? 'yel' : ''}">${m.toUpperCase()}</div><button class="qbtn qc" data-rule="${m}">?</button><span class="amini">${miniModeIcon(m)}</span><div class="abig mic">${modeIcon(m)}</div><h3>${esc(t('a.' + m))}</h3><p>${esc(t('a.' + m + '.d'))}</p><div class="dbest"><span>${esc(t('d.best'))}</span><b>${DB.act[m] ? fmt(DB.act[m]) : '—'}</b></div><button class="btn big yel" data-am="${m}">${A.ICON.play}${esc(t('d.play'))}</button></div>`).join('')}
  </div>`;
  if (!SG || /^m\d/.test(SG.sel)) html += `<div class="sechead"><h2>${esc(t('m.h'))}</h2><p>${esc(t('m.d'))}</p></div>`;
  for (let tier = 0; tier < 3; tier++) {
    if (!sgOn('m' + tier)) continue;
    const list = MIS.filter(m => m.tier === tier), stars = list.reduce((a, m) => a + (DB.act.mis[m.id] || 0), 0);
    const prev = tier ? MIS.filter(m => m.tier === tier - 1 && DB.act.mis[m.id]).length : 10, open = prev >= UNLOCK;
    html += `<section class="mtier mt${tier}"><div class="stgh"><b>${esc(t(MIS_TIER[tier]))}</b><span class="cnt">★ ${stars}/30</span></div>`;
    if (!open) html += `<div class="locked">${A.ICON.lock}${esc(t('m.lock', { n: UNLOCK - prev }))}</div>`;
    else html += '<div class="mlist">' + list.map(m => `<button class="mis" data-m="${m.id}"><b class="mno">${m.id + 1}</b><span class="mtx"><b>${esc(goalText(m))}</b><small>${esc(m.m === 'blitz' ? 'BLITZ' : t('a.' + m.m))}${m.t ? ' ' + m.t + 's' : ''} · ${m.k}${esc(t('u.colors'))}${m.g.filter(x => x !== 'hero').map(g => ' · ' + t('g.' + g)).join('')}</small></span><span class="stars">${'★'.repeat(DB.act.mis[m.id] || 0)}${'☆'.repeat(3 - (DB.act.mis[m.id] || 0))}</span></button>`).join('') + '</div>';
    html += '</section>';
  }
  el.innerHTML = html;
  drawSG();
  if (!sgOn('modes')) { bindMis(el); return; }
  $('#aBlitz').onclick = () => startAction({ kind: 'blitz', m: 'blitz', k: 4, t: 60, g: ['hero', 'bomb', 'line', 'prism'] });
  $('#aRise').onclick = () => startAction({ kind: 'rise', m: 'rise', k: 4, t: 0, g: ['bomb'] });
  $$('[data-am]', el).forEach(b => b.onclick = () => { const m = b.dataset.am; startAction({ kind: m, m, k: m === 'order' ? 4 : 4, t: 60, g: m === 'fuse' ? ['bomb'] : ['hero'] }); });
  bindMis(el);
}
function bindMis(el) { $$('.mis', el).forEach(b => b.onclick = () => { const m = MIS[+b.dataset.m]; startAction({ kind: 'mission', m: m.m, k: m.k, t: m.t, g: m.g, mis: m }); }); }
const goalText = m => t('goal.' + m.goal[0], { n: m.goal[0] === 'score' ? fmt(m.goal[1]) : m.goal[1] });

/* ============================================================ GAME ============================================================ */
let G = null; // current game
const boardEl = () => $('#board');
function showScreen(id) { if (window.ShareCard && ShareCard.isOpen) ShareCard.close(); $$('.screen').forEach(s => s.hidden = s.id !== id); document.body.dataset.screen = id; window.scrollTo(0, 0); setTimeout(navSync, 0); }
function newGame(cfg) {
  stopLoop();
  const g = Object.assign({ min: 2, keep: false, score: 0, hist: [], combo: 0, maxCombo: 0, lastPop: 0, fever: 0, feverT: 0, feverN: 0, heroN: 0, pops: 0, big: 0, over: false, busy: false, hinted: false, undone: false, retried: false, elapsed: 0 }, cfg);
  g.board = E.clone(cfg.board); g.init = E.clone(cfg.board);
  g.cols = g.board.length; g.rows = g.rowsMax || Math.max(...g.board.map(c => c.length));
  g.rnd = E.rng(cfg.seed || (Date.now() & 0x7fffffff));
  G = g; return g;
}
let uid = 1;
function mkEl(v) {
  const d = document.createElement('div'); d.className = 'blk'; d.dataset.u = uid++; paintEl(d, v); return d;
}
function paintEl(d, v) {
  const ty = E.typ(v), c = E.col(v);
  const T = E.T, X = { [T.ICE]: ' ice', [T.ICE2]: ' ice ice2', [T.BOMB]: ' bomb', [T.PAINT]: ' paint', [T.ROW]: ' line row', [T.COL]: ' line colm', [T.PRISM]: ' prism', [T.CHAM]: ' cham' };
  d.className = 'blk ' + (ty === T.PEARL ? 'pearl' : ty === T.ROCK ? 'rock' : ty === T.WILD ? 'wild' : ty === T.HID ? 'hid' : 'c' + c) + (X[ty] || '');
  const S = { [T.PEARL]: 'emPearl', [T.ROCK]: 'emRock', [T.WILD]: 'emWild', [T.BOMB]: 'emBomb', [T.PAINT]: 'emPaint', [T.ROW]: 'emRow', [T.COL]: 'emCol', [T.PRISM]: 'emPrism', [T.HID]: 'emHid', [T.CHAM]: 'emCham' };
  const sym = S[ty] || 'em' + c;
  d.innerHTML = `<svg><use href="#${sym}"/></svg>`;
}
function cellSize() {
  const wrap = $('#boardWrap'), r = wrap.getBoundingClientRect();
  const wide = matchMedia('(min-width:1000px)').matches;
  const vh = window.visualViewport ? visualViewport.height : innerHeight;
  // measure from the play area, not the board's own box: the board column shrinks to the board (PC) and the
  // whole play screen is centred vertically (phones), so the wrap's size/position depends on the board itself
  const pr = $('#play').getBoundingClientRect(), above = r.top - $('#play .gbar').getBoundingClientRect().top + 8;
  const below = ($('#gCtl').offsetHeight || 56) + 14; // time bar / buttons row under the board
  // the top bar over the game (PC・タブレット, 2026-12-05): its height is not the board's
  const tb = document.querySelector('#app > .top'), th = tb && tb.getClientRects().length && getComputedStyle(tb).position !== 'fixed' ? tb.offsetHeight : 0;
  document.documentElement.style.setProperty('--toph', th + 'px');
  const availW = wide ? pr.width - 330 - 28 - 8 : r.width - 16, availH = Math.max(160, wide ? innerHeight - th - 12 - 16 - below - 6 : vh - above - below - 22 - th);
  return Math.max(18, Math.min(wide ? 120 : 64, Math.floor(Math.min(availW / G.cols, availH / G.rows))));
}
const pos = (x, y) => `translate(${x * G.cs}px, ${(G.rows - 1 - y) * G.cs}px)`;
function buildBoard() {
  const b = boardEl(); b.innerHTML = ''; G.cs = cellSize();
  b.style.width = G.cols * G.cs + 'px'; b.style.height = G.rows * G.cs + 'px'; b.style.setProperty('--cs', G.cs + 'px'); $('#play').style.setProperty('--bh', G.rows * G.cs + 8 + $('#gCtl').offsetHeight + 12 + 'px');
  $('#play').style.setProperty('--bw', b.offsetWidth + 'px');   // (phones: the bars above and below take the board's width — 2026-12-05 揃い)
  b.classList.toggle('noemb', !DB.set.emb);
  G.els = G.board.map((c, x) => c.map((v, y) => { const d = mkEl(v); d._v = v; d.style.transform = pos(x, y); b.appendChild(d); return d; }));
  if (G.mode === 'rise') { const dl = document.createElement('div'); dl.className = 'danger'; dl.style.top = G.cs * 2 + 'px'; b.appendChild(dl); }
}
function relayout() { if (!G || $('#play').hidden) return; const cs = cellSize(); if (cs === G.cs) { $('#play').style.setProperty('--bh', G.rows * cs + 8 + $('#gCtl').offsetHeight + 12 + 'px'); return; } G.cs = cs; const b = boardEl(); b.style.width = G.cols * cs + 'px'; b.style.height = G.rows * cs + 'px'; b.style.setProperty('--cs', cs + 'px'); $('#play').style.setProperty('--bh', G.rows * cs + 8 + $('#gCtl').offsetHeight + 12 + 'px'); $('#play').style.setProperty('--bw', b.offsetWidth + 'px'); b.classList.add('nomove'); G.els.forEach((c, x) => c.forEach((d, y) => d.style.transform = pos(x, y))); const dl = $('.danger', b); if (dl) dl.style.top = cs * 2 + 'px'; requestAnimationFrame(() => b.classList.remove('nomove')); }
addEventListener('resize', relayout);
// the board's outer width for the bars above / below (phones): it follows the board itself — a skin with a thinner frame too (2026-12-05 揃い)
try { new ResizeObserver(() => { const b = boardEl(); if (b && b.offsetWidth) $('#play').style.setProperty('--bw', b.offsetWidth + 'px'); }).observe(boardEl(), { box: 'border-box' }); } catch (e) {}
function hud() {
  if (!G) return;
  $('#gScore').textContent = fmt(G.score);
  const sub = $('#gSub');
  if (G.timed) { const s = Math.max(0, G.tLeft); sub.innerHTML = `<b class="${s < 10 ? 'low' : ''}">${Math.ceil(s)}</b><small>${esc(t('u.sec'))}</small>`; }
  else if (G.mode === 'rise' || G.mode === 'fuse') sub.innerHTML = `<b>${Math.floor(G.elapsed)}</b><small>${esc(t('u.sec'))}</small>`;
  else sub.innerHTML = `<b>${E.count(G.board)}</b><small>${esc(t('u.left'))}</small>`;
  const gf = $('#gtFill'); if (gf) { const tot = G.init.reduce((a, c) => a + c.length, 0), left = E.count(G.board); gf.style.width = (tot - left) / tot * 100 + '%'; $('#gtLeft').textContent = t('gt.left', { n: left }); $$('.gmd span').forEach(e => e.classList.toggle('ok', left <= +e.dataset.n)); }
  $('#gRestart').hidden = G.kind === 'dblitz'; $('#gUndo').hidden = !G.undoable; $('#gHint').hidden = G.kind !== 'stage';
  $('#gUndo').disabled = !G.hist.length || G.over;
  const fv = $('#fever'); fv.hidden = !G.action; $('#riseWrap').hidden = G.mode !== 'rise';
  const go = $('#gOrder'); go.hidden = G.mode !== 'order';
  if (G.mode === 'order') { const key = G.order.join('') + '|' + G.ordStreak; if (go._k !== key) { go._k = key; go.innerHTML = `<div class="goh"><b>${esc(t('a.order.q'))}</b>${G.ordStreak > 1 ? `<span class="gostk">${esc(t('a.order.stk', { n: G.ordStreak }))}</span>` : ''}<span class="gotime" id="goTime"></span></div><div class="goq">${G.order.map((c, i) => `<span class="blk c${c} ${i ? '' : 'now'}" style="--cs:${i ? 52 : 84}px;position:relative;transform:none"><svg><use href="#em${c}"/></svg></span>`).join('<i>›</i>')}</div><p class="gohint">${esc(t('a.order.h'))}</p>`; go.classList.remove('bump'); void go.offsetWidth; go.classList.add('bump'); } }
  if (G.mode === 'order') { const gt = $('#goTime'); if (gt) { const sec = Math.max(0, Math.ceil(G.tLeft)); gt.innerHTML = `<b>${sec}</b><small>${esc(t('u.sec'))}</small>`; gt.classList.toggle('low', sec < 10); } }
  const bl = $('#blitzInfo'); bl.hidden = !G.timed && G.mode !== 'fuse';
  // timed modes: the remaining time lives in a time bar under the board (with the extension cord), not in the top bar
  $('.gbar').classList.toggle('nosub', !!G.timed);
  if (G.mode === 'fuse') bl.innerHTML = `<span class="blv">FUSE</span><span class="bext fuse ${G.fuse < 3 ? 'low' : ''}"><span class="fbar"><i style="width:${G.fuse / FUSE_MAX * 100}%"></i></span><b>${G.fuse.toFixed(1)}s</b></span>`;
  else if (G.timed) { const s = Math.max(0, G.tLeft);
    bl.innerHTML = `<span class="btime ${s < 10 ? 'low' : ''}"><b>${Math.ceil(s)}</b><small>${esc(t('u.sec'))}</small><span class="fbar"><i style="width:${Math.min(100, s / G.tTotal * 100)}%"></i></span></span>`
      + (G.mode === 'dive' ? `<span class="ordq"><span class="blk pearl" style="--cs:30px;position:relative;transform:none"><svg><use href="#emPearl"/></svg></span><b>×${G.pearlN}</b></span>` : '') + `<span class="blv">LV ${G.lv}</span><span class="bext"><small>${esc(t('bz.ext'))}</small><span class="fbar"><i style="width:${G.ext / EXT_MAX * 100}%"></i></span><b>+${G.ext}/${EXT_MAX}s</b></span>`; }
  if (G.action) { $('#feverBar').style.width = (G.feverT > 0 ? G.feverT / FEVER_T * 100 : G.fever / FEVER_MAX * 100) + '%'; fv.classList.toggle('on', G.feverT > 0); $('#comboV').textContent = G.combo > 1 ? 'x' + G.combo : ''; }
}
function trackHTML() {
  const k = G.kind; if (!['daily', 'stage', 'free'].includes(k)) return '';
  const tot = G.init.reduce((a, c) => a + c.length, 0);
  let marks = '';
  if (k === 'daily') { const [b, sv] = diffOf(G.dk).md; marks = (G.bonus ? `<div class="gclock"><span>${esc(t('db.clock'))}</span><b id="gClock">0:00</b></div>` : '') + `<div class="gmd">${[[b, 1], [sv, 2], [0, 3]].map(([n, m]) => `<span data-n="${n}"><i class="medal m${m}"></i>${n ? '≤' + n : '0'}</span>`).join('')}</div>`; }
  return `<div class="gtrack"><div class="gtl"><span>${esc(t('gt.goal'))}</span><b id="gtLeft"></b></div><div class="gtb"><i id="gtFill"></i></div>${marks}</div>`;
}
function renderInfo() {
  const k = G.kind, types = new Set(); G.board.forEach(c => c.forEach(v => types.add(E.typ(v))));
  if (G.gim) { if (G.gim.has('bomb')) types.add(E.T.BOMB); if (G.gim.has('rock')) types.add(E.T.ROCK); if (G.gim.has('ice')) types.add(E.T.ICE); if (G.gim.has('wild')) types.add(E.T.WILD); }
  let rule = k === 'stage' ? t('th.' + G.th + '.r') : k === 'daily' ? t('d.medals2') + (G.bonus ? ' ' + t('db.rule') : '') : k === 'free' ? t('th.cl.r') : (NEW_MODES.includes(G.mode) ? [1, 2, 3].map(i => t('a.' + G.mode + '.t' + i)).join(' ／ ') : (G.mode === 'rise' ? t('a.rise.d') : t('a.blitz.d')) + ' ' + t('tu.a2')) ;
  if (k === 'mission') rule = goalText(G.mis) + '。' + t('r.mstar', { a: fmt(G.mis.s2), b: fmt(G.mis.s3) });
  if (G.mode === 'dive') types.add(E.T.PEARL);
  const TY = [[E.T.ICE2, E.mk(1, E.T.ICE2), 'ih'], [E.T.ROW, E.mk(0, E.T.ROW), 'ln'], [E.T.COL, E.mk(1, E.T.COL), 'dr'], [E.T.PRISM, E.mk(2, E.T.PRISM), 'pr'], [E.T.HID, E.mk(0, E.T.HID), 'hd'], [E.T.CHAM, E.mk(3, E.T.CHAM), 'ch'], [E.T.PEARL, E.mk(0, E.T.PEARL), 'pearl'], [E.T.ROCK, E.mk(0, E.T.ROCK), 'rk'], [E.T.ICE, E.mk(1, E.T.ICE), 'ic'], [E.T.BOMB, E.mk(0, E.T.BOMB), 'bm'], [E.T.WILD, E.mk(0, E.T.WILD), 'wd'], [E.T.PAINT, E.mk(3, E.T.PAINT), 'pt']];
  const leg = TY.filter(([ty]) => types.has(ty)).map(([, v, th]) => { const d = mkEl(v); return `<li><span class="lg">${d.outerHTML}</span><span><b>${esc(t('th.' + th))}</b><br>${esc(t('th.' + th + '.d'))}</span></li>`; }).join('')
    + (G.gim && G.gim.has('hero') ? `<li><span class="lg">${A.mascot('wow')}</span><span><b>${esc(t('g.hero'))}</b><br>${esc(t('tu.a4.h'))} +3s</span></li>` : '')
    + (G.gim && G.gim.has('ink') ? `<li><span class="lg" style="background:#111;border:2px solid #000"></span><span><b>${esc(t('g.ink'))}</b><br>${esc(t('tu.a4'))}</span></li>` : '');
  const best = k === 'stage' ? '★'.repeat(DB.st[stKey(G.th, G.j)] || 0) || '—' : k === 'daily' ? (dlRec(G.date)[diffOf(G.dk).key].left >= 0 ? fmt(dlRec(G.date)[diffOf(G.dk).key].s) : '—') : k === 'free' ? (DB.free[G.fk] ? fmt(DB.free[G.fk]) : '—') : k === 'dblitz' ? fmt(dlRec(G.date)[dkOf(G.mode)].s || 0) : k === 'mission' ? '★'.repeat(DB.act.mis[G.mis.id] || 0) || '—' : fmt(DB.act[G.mode === 'rise' ? 'rise' : 'blitz'] || 0);
  $('#gTrack').innerHTML = trackHTML();
  $('#gInfo').innerHTML = `<h4>${esc(t('gi.rule'))}</h4><p style="margin:0 0 10px">${esc(rule)}</p>${leg ? `<h4>${esc(t('gi.blocks'))}</h4><ul>${leg}</ul>` : ''}
    <div class="best"><span>${esc(t('d.best'))}</span><b>${best}</b></div>${G.undoable ? `<div class="keys"><kbd>Ctrl</kbd>+<kbd>Z</kbd> ${esc(t('g.undo'))}${k === 'stage' ? `　<kbd>H</kbd> ${esc(t('g.hint'))}` : ''}</div>` : ''}`;
}
function startPlay(title, sub) {
  showScreen('play');
  $('#gTitle').textContent = title; $('#gTitleSub').textContent = sub || '';
  renderInfo();
  $('#gameMsg').innerHTML = ''; $('#gameMsg').hidden = true;
  // hud first so the panels around the board (order queue, time bar) have their height when the board is sized
  // (PC: the control row takes the board's width, so re-fit once more after the first layout)
  requestAnimationFrame(() => { hud(); buildBoard(); hud(); requestAnimationFrame(() => { relayout(); requestAnimationFrame(relayout); }); });
}
// ---- starts
function startStage(th, j) {
  if (!STG) { toast(t('err.load')); return; }
  const T = STG.themes[THEMES.indexOf(th)], s = (j / PER) | 0, key = stKey(th, j);
  // replaced (fun-score) slots: a player who already cleared it on the old content keeps the old puzzle
  let p = T.stages[s].p[j % PER];
  if (STG.old && STG.old[key]) { DB.sv = DB.sv || {}; if (DB.st[key] && !DB.sv[key]) p = STG.old[key]; else if (!DB.sv[key]) { DB.sv[key] = 1; save(); } }
  newGame({ kind: 'stage', th, j, board: E.dec(p.b), min: T.min, sol: p.sol, undoable: true });
  startPlay(`${t('th.' + th)} ${j + 1}`, t('st.goal') + (T.min === 3 ? ' · ' + t('th.tr.r') : ''));
}
function startDaily(k = 'm') {
  const d = today(), cfg = dailyCfg(d, k);
  newGame({ kind: 'daily', date: d, dk: k, board: cfg.board, undoable: true, bonus: d >= DBONUS_FROM, t0: Date.now(), undoN: 0 });
  startPlay(t('d.puzzle'), t('dl.' + k) + ' · ' + d.slice(5).replace('-', '/') + (cfg.g ? ' · ' + t('th.' + cfg.g) : ''));
}
function startFree() {
  const [w, h] = freeDims(freeSz);
  newGame({ kind: 'free', board: E.randomBoard(w, h, freeK, E.rng(Date.now() & 0x7fffffff)), undoable: true, fk: `${freeSz}.${freeK}${freeO === 'h' ? 'h' : ''}` });
  startPlay(t('f.title'), `${w}×${h} · ${freeK}${t('u.colors')}`);
}
function startDailyAct(m) {
  const d = today(), rr = dlRec(d)[dkOf(m)]; if (rr.a >= 3) return;
  const go = () => { rr.a++; save(); const c = DACT_CFG[m]; startAction({ kind: 'dblitz', m, k: c.k, t: c.t, g: c.g, seed: E.hashStr((m === 'blitz' ? 'blitz-' : m + '-') + d), date: d, tipped: 1 }); };
  if (NEW_MODES.includes(m) && !DB.tut['m_' + m]) return modeTip(m, () => { DB.tut['m_' + m] = 1; save(); go(); });
  go();
}
function startBlitzDaily() { startDailyAct('blitz');
}
const FEVER_MAX = 70, FEVER_T = 6;
function startAction(o) {
  if (NEW_MODES.includes(o.m) && !DB.tut['m_' + o.m] && !o.tipped) return modeTip(o.m, () => startAction(Object.assign({}, o, { tipped: 1 })));
  if (!DB.tut.action) { DB.tut.action = 1; save(); return tutorial('action', () => startAction(o)); }
  const rows = o.m === 'rise' ? 12 : 10, cols = 8;
  const rnd = E.rng(o.seed || (Date.now() & 0x7fffffff));
  const g = { kind: o.kind, mis: o.mis, date: o.date, gim: new Set(o.g), k: o.k, action: true, keep: true, timed: ['blitz', 'order', 'dive'].includes(o.m), refills: o.m !== 'rise', tLeft: o.t || 60, tTotal: o.t || 60, rowsMax: rows, mode: o.m, seed: o.seed };
  const startH = o.m === 'rise' ? 5 : rows;
  g.board = []; for (let x = 0; x < cols; x++) { const c = []; for (let y = 0; y < startH; y++) c.push(randCell(o.k, rnd, g.gim, true)); g.board.push(c); }
  if (o.m === 'dive') for (let i = 0; i < 3; i++) g.board[1 + i * 3][rows - 1 - (i % 2)] = E.mk(0, E.T.PEARL);
  newGame(g); G.rnd = rnd; G.riseT = 0;
  if (o.m === 'order') { G.order = [0, 0, 0].map(() => (rnd() * o.k) | 0); G.ordN = 0; G.ordStreak = 0; }
  if (o.m === 'fuse') { G.fuse = FUSE_MAX * .75; }
  if (o.m === 'dive') { G.pearlsDue = 0; G.pearlN = 0; } G.riseEvery = 6.5; G.ext = 0; G.lv = 1; G.k0 = o.k; G.nextHero = 7 + rnd() * 4; G.nextInk = 12 + rnd() * 6;
  const title = o.kind === 'mission' ? `${t('m.no', { n: o.mis.id + 1 })}` : o.kind === 'dblitz' ? `${t('d.daily')} ${t('a.' + o.m)}` : t('a.' + o.m);
  if (NEW_MODES.includes(o.m) && !DB.tut['m_' + o.m]) { DB.tut['m_' + o.m] = 1; save(); }
  startPlay(title, o.kind === 'mission' ? goalText(o.mis) : '');
  countdown(() => { G.t0 = performance.now(); G.last = G.t0; loop(); });
}
function randCell(k, rnd, gim, initial) {
  const r = rnd(), c = (rnd() * k) | 0;
  if (gim.has('bomb') && r < .025) return E.mk(c, E.T.BOMB);
  if (gim.has('rock') && r > .965) return E.mk(0, E.T.ROCK);
  if (gim.has('ice') && r > .91 && r <= .965) return E.mk(c, E.T.ICE);
  if (gim.has('wild') && r > .025 && r < .045) return E.mk(0, E.T.WILD);
  if (gim.has('line') && r > .045 && r < .06) return E.mk(c, r < .0525 ? E.T.ROW : E.T.COL);
  if (gim.has('prism') && r > .06 && r < .068) return E.mk(c, E.T.PRISM);
  if (gim.has('cham') && r > .068 && r < .085) return E.mk(c, E.T.CHAM);
  if (gim.has('hid') && r > .84 && r <= .87) return E.mk(c, E.T.HID);
  if (gim.has('ice2') && r > .87 && r <= .91) return E.mk(c, E.T.ICE2);
  return c;
}
function countdown(done) {
  const m = $('#gameMsg'); m.hidden = false; G.busy = true;
  const seq = ['3', '2', '1', 'GO!']; let i = 0;
  const step = () => {
    if (!G) return;
    if (i >= seq.length) { m.hidden = true; m.innerHTML = ''; G.busy = false; done(); return; }
    m.innerHTML = `<div class="cd">${A.burst(12, 46, 32, i === 3 ? 'var(--red)' : 'var(--yel)')}<b>${seq[i]}</b></div>`;
    tone(i === 3 ? 880 : 440, .12, 'square', .07); i++; setTimeout(step, i === 4 ? 500 : 650);
  };
  step();
}
// ---- input
function cellAt(ev) {
  const r = boardEl().getBoundingClientRect(), x = Math.floor((ev.clientX - r.left) / G.cs), yy = Math.floor((ev.clientY - r.top) / G.cs);
  if (x < 0 || x >= G.cols || yy < 0 || yy >= G.rows) return null;
  return [x, G.rows - 1 - yy];
}
function onTap(ev) {
  if (!G || G.busy || G.over) return;
  ac();
  const c = cellAt(ev); if (!c) return;
  const [x, y] = c; if (y >= G.board[x].length) return;
  play(x, y);
}
let hoverKey = '';
function onHover(ev) {
  if (!G || G.busy || G.over || G.action || ev.pointerType === 'touch') return;
  const c = cellAt(ev); const k = c ? c.join(',') : '';
  if (k === hoverKey) return; hoverKey = k; clearHover();
  if (!c || c[1] >= G.board[c[0]].length) return;
  const g = E.group(G.board, c[0], c[1]); if (g.length < G.min) return;
  g.forEach(([gx, gy]) => G.els[gx][gy].classList.add('hl'));
  const pv = $('#preview'); pv.hidden = false; pv.textContent = '+' + fmt(E.points(g.length, G.min));
}
function clearHover() { if (G && G.els) G.els.forEach(c => c.forEach(d => d.classList.remove('hl', 'hint'))); $('#preview').hidden = true; }
// ---- the move
const WORDS_BY = {
  wa: [[13, 'ドドン！'], [9, 'ドン！'], [6, 'バン！'], [4, 'パン！'], [0, 'ポン']],
  pixel: [[13, 'EXCELLENT!'], [9, 'GREAT!'], [6, 'NICE!'], [4, 'GOOD!'], [0, 'OK']],
};
const WORDS_POP = [[13, 'WHAAM!'], [9, 'BAM!'], [6, 'POW!'], [4, 'ZAP!'], [0, 'POP!']];
const WORDS = WORDS_POP.slice();
/* skin names: break opportunities at word joints, so on phones (2 columns, keep-all) 「ミッド／センチュリー」 never splits mid-word */
const skinLbl = k => esc(t('skin.' + k)).replace(/・/g, '・<wbr>').replace(/([\u30a0-\u30ff])([A-Za-z])/g, '$1<wbr>$2').replace('ミッドセンチュリー', 'ミッド<wbr>センチュリー');
function setWords() { const w = WORDS_BY[document.body.dataset.skin] || WORDS_POP; WORDS.splice(0, WORDS.length, ...w); }
function play(x, y) {
  const v = G.board[x][y], ty = E.typ(v);
  let min = G.min; if (G.feverT > 0) min = 1;
  let g = E.group(G.board, x, y);
  if (g.length < min) {
    if (G.action && ty === E.T.BOMB) g = [[x, y]];
    else { if (E.tappable(v) || ty === E.T.ICE || ty === E.T.ROCK || ty === E.T.WILD) { const d = G.els[x][y]; d.classList.remove('nope'); void d.offsetWidth; d.classList.add('nope'); } SND.bad(); if (G.action) G.combo = 0; if (G.timed && G.feverT <= 0) { G.tLeft -= 1; floatText('-1s', 'minus'); } if (G.mode === 'fuse') { G.fuse -= .6; floatText('-0.6s', 'minus'); } hud(); return; }
  }
  clearHover(); hoverKey = '';
  if (G.undoable) G.hist.push({ b: G.board, s: G.score, pi: G.pi });
  if (G.kind === 'stage') { G.pi = G.pi || 0; if (G.pi >= 0 && G.sol && G.sol[G.pi] !== undefined) { const sv = G.sol[G.pi]; G.pi = g.some(([a, c]) => a === sv >> 4 && c === (sv & 15)) ? G.pi + 1 : -1; } }
  const r = E.remove(G.board, g, { min: G.min, keep: G.keep && G.mode !== 'rise', k: G.k });
  // scoring
  let pts;
  const now = performance.now();
  if (G.action) {
    G.combo = (now - G.lastPop < 1800 && G.combo) ? G.combo + 1 : 1; G.lastPop = now; G.maxCombo = Math.max(G.maxCombo, G.combo);
    const mult = (1 + Math.min(G.combo - 1, 10) * .2) * (G.feverT > 0 ? 2 : 1);
    pts = Math.round(r.n * (r.n + 1) * 5 * mult);
    if (G.timed) { const bonus = r.n >= 18 ? 3 : r.n >= 12 ? 2 : r.n >= 8 ? 1 : 0; addTime(bonus); }
    if (G.mode === 'order') {
      if (r.color === G.order[0] && r.nG >= 3) { G.ordStreak++; G.ordN++; const bonus = 300 * G.ordStreak; pts += bonus; addTime(2, true); floatText(`ORDER! +${fmt(bonus)}`, 'time'); SND.hero(); G.order.shift(); G.order.push((G.rnd() * G.k) | 0); }
      else if (r.color !== G.order[0]) { pts = Math.round(pts * .4); if (G.ordStreak) floatText('MISS', 'minus'); G.ordStreak = 0; }
    }
    if (G.mode === 'fuse') { const add = Math.min(FUSE_MAX - G.fuse, (.3 * r.n - .3) * Math.max(.35, 1 - G.elapsed / 150)); if (add > 0) G.fuse += add; }
    if (G.feverT <= 0) { G.fever += r.n; if (G.fever >= FEVER_MAX) { G.fever = 0; G.feverT = FEVER_T; G.feverN++; DB.stats.fever++; SND.fever(); boardEl().classList.add('fev'); floatText('FEVER!', 'fever'); } }
  } else pts = r.score;
  G.score += pts; G.pops++; G.big = Math.max(G.big, r.nG);
  DB.stats.pops++; DB.stats.blocks += r.n; DB.stats.big = Math.max(DB.stats.big, r.nG); DB.stats.combo = Math.max(DB.stats.combo, G.combo);
  // animate removal
  const b = boardEl(); let cx = 0, cy = 0;
  r.removed.forEach(([rx, ry, , why]) => {
    const d = G.els[rx][ry]; cx += rx; cy += ry;
    d.classList.add(why === 'b' ? 'blast' : why === 'r' ? 'crumble' : 'pop');
    d.style.setProperty('--d', (Math.abs(rx - x) + Math.abs(ry - y)) * 18 + 'ms');
    setTimeout(() => d.remove(), 420 + (Math.abs(rx - x) + Math.abs(ry - y)) * 18);
  });
  cx /= r.removed.length; cy /= r.removed.length;
  const hasBomb = r.removed.some(q => q[3] === 'b');
  if (hasBomb) { SND.bomb(); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); } else SND.pop(r.n, G.combo || 1);
  const word = (WORDS.find(w => r.n >= w[0]) || WORDS[4])[1];
  if (DB.set.anim) sfx(hasBomb ? 'KA-BOOM!' : word, cx, cy, r.n, pts, r.color);
  // move survivors
  const ne = r.board.map(c => new Array(c.length));
  r.moves.forEach(({ from, to }) => { ne[to[0]][to[1]] = G.els[from[0]][from[1]]; });
  G.board = r.board; G.els = ne;
  if (G.mode === 'rise') while (G.board.length < G.cols) { G.board.push([]); G.els.push([]); }   // RISE: empty columns slide left like the classic game
  // repaint every surviving cell whose value changed (thaw / paint)
  G.board.forEach((c, gx) => c.forEach((vv, gy) => { const d = G.els[gx][gy]; if (d._v !== vv) { if (d._v !== undefined) { paintEl(d, vv); d.classList.add('flash'); } d._v = vv; } }));
  G.busy = true;
  setTimeout(() => {
    G.els.forEach((c, gx) => c.forEach((d, gy) => { d.style.transform = pos(gx, gy); }));
    if (G.action) refill();
    setTimeout(() => { if (!G) return; G.busy = false; afterMove(); }, G.action ? 140 : 230);
  }, G.action ? 90 : 150);
  hud();
}
function refill() {
  if (!G.refills) return;
  const b = boardEl();
  G.board.forEach((c, x) => {
    let k = 0;
    while (c.length < G.rows) {
      let v = randCell(G.k, G.rnd, G.gim); if (G.mode === 'dive' && G.pearlsDue > 0 && c.length === G.rows - 1 && G.rnd() < .5) { v = E.mk(0, E.T.PEARL); G.pearlsDue--; } c.push(v); const yy = c.length - 1, d = mkEl(v); d._v = v; d.style.transform = `translate(${x * G.cs}px, ${-(++k) * G.cs - 10}px)`; b.appendChild(d); G.els[x].push(d);
      requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transform = pos(x, yy); }));
    }
  });
}
function afterMove() {
  if (G.over) return;
  if (!G.action) {
    if (E.count(G.board) === 0) return finishPuzzle(true);
    if (E.dead(G.board, G.min)) return finishPuzzle(false);
  } else if (G.mode === 'dive' && collectPearls()) {
    return;
  } else if (G.mode === 'dive' && diveStuck()) {
    floatText(t('a.dive.stuck'), 'minus'); setTimeout(() => G && !G.over && endAction(), 900); G.busy = true; return;
  } else if (G.mode === 'order' && E.dead(G.board, G.feverT > 0 ? 1 : G.min)) {
    // ORDER: no group left to clear → stuck, game over right away
    G.stuck = true; floatText(t('a.order.stuck'), 'minus'); SND.bad(); setTimeout(() => G && !G.over && endAction(), 900); G.busy = true; return;
  } else if (G.refills && E.dead(G.board, G.feverT > 0 ? 1 : G.min)) {
    // reshuffle when stuck
    floatText(G.timed ? 'SHUFFLE -3s' : 'SHUFFLE!', 'fever'); if (G.timed) G.tLeft -= 3; if (G.mode === 'fuse') G.fuse = Math.max(.5, G.fuse - 1.5); const all = G.board.flat(); for (let i = all.length - 1; i > 0; i--) { const j = (G.rnd() * (i + 1)) | 0;[all[i], all[j]] = [all[j], all[i]]; }
    let i = 0; G.board = G.board.map(c => c.map(() => all[i++])); G.els.forEach((c, x) => c.forEach((d, y) => { paintEl(d, G.board[x][y]); d._v = G.board[x][y]; }));
  }
  hud();
}
const NEW_MODES = ['order', 'fuse', 'dive'];
const FUSE_MAX = 8;
// DIVE: pearls that reached the bottom row are collected
function collectPearls() {
  const got = []; G.board.forEach((c, x) => { if (c.length && E.typ(c[0]) === E.T.PEARL) got.push(x); });
  if (!got.length) return false;
  G.busy = true;
  got.forEach(x => { const d = G.els[x][0]; d.classList.add('pop'); setTimeout(() => d.remove(), 450); G.board[x].shift(); G.els[x].shift(); });
  G.pearlN += got.length; G.pearlsDue += got.length; G.score += 800 * got.length; addTime(3 * got.length, true);
  floatText(`PEARL ×${got.length} +${3 * got.length}s`, 'time'); SND.fan(); DB.stats.hero += 0;
  setTimeout(() => { if (!G) return; G.els.forEach((c, x) => c.forEach((d, y) => d.style.transform = pos(x, y))); refill(); setTimeout(() => { if (!G) return; G.busy = false; afterMove(); }, 240); }, 160);
  return true;
}
// DIVE: stuck when no group can dig under any pearl (and pearls are on the board)
function diveStuck() {
  const below = new Set(); let pearls = 0;
  G.board.forEach((c, x) => c.forEach((v, y) => { if (E.typ(v) === E.T.PEARL) { pearls++; for (let yy = 0; yy < y; yy++) below.add(x * 64 + yy); } }));
  if (!pearls) return false;
  return !E.groups(G.board, G.feverT > 0 ? 1 : G.min).some(g => g.cells.some(([x, y]) => below.has(x * 64 + y)));
}
function modeTip(m, done) {
  const lines = [1, 2, 3].map(i => `<li>${esc(t('a.' + m + '.t' + i))}</li>`).join('');
  modal(`<div class="tut">${ttag('tu.rule', t('a.' + m))}<div class="tpanel"><div class="tmas">${A.mascot('wow')}</div><div class="balloon"><b>${esc(t('a.' + m))}</b><p>${esc(t('a.' + m + '.d'))}</p></div></div><div class="tdemo"><div class="mtipbox"><div class="micon">${modeIcon(m)}</div><ul class="mtl">${lines}</ul></div></div><div class="mbtns"><button class="btn red" id="tOk">${esc(t(done ? 'u.start' : 'u.close'))}</button></div></div>`, 'mtut mtip');
  $('#tOk').onclick = () => { $('#modal').hidden = true; done && done(); };
}
function miniModeIcon(m) {
  if (m === 'blitz') return '<b class="mm60">60</b>';
  if (m === 'order') return '<svg viewBox="0 0 40 40"><rect x="3" y="13" width="14" height="14" rx="4" fill="#D9622B"/><rect x="21" y="16" width="9" height="9" rx="3" fill="#E8B83A"/><rect x="32" y="16" width="6" height="9" rx="2" fill="#9CC5C0"/></svg>';
  if (m === 'fuse') return '<svg viewBox="0 0 40 40"><path d="M4 28c7 0 8-10 15-10s8 8 13 8" fill="none" stroke="#FFFAF0" stroke-width="2.6" stroke-dasharray="1 4" stroke-linecap="round"/><circle cx="32" cy="25" r="6" fill="#E8B83A"/><path d="M32 16l1.6 4 4 .4-3 2.6 1 4-3.6-2.2-3.6 2.2 1-4-3-2.6 4-.4z" fill="#D9622B"/></svg>';
  return '<svg viewBox="0 0 24 24" style="width:34px;height:34px"><use href="#emPearl"/></svg>';
}
function modeIcon(m, small) {
  if (m === 'rise') return `<div class="abig rise"><i></i><i></i><i></i><i></i></div>`;
  if (m === 'blitz') return `<span class="mi-blitz">${A.burst(12, 46, 30, 'var(--yel)')}<b>60</b></span>`;
  if (m === 'order') return `<div class="mi-order">${[0, 1, 2].map(i => `<span class="blk c${i}" style="--cs:44px;position:relative;transform:none"><svg><use href="#em${i}"/></svg></span>`).join('<b>›</b>')}</div>`;
  if (m === 'fuse') return `<div class="mi-fuse"><svg viewBox="0 0 120 60"><path d="M8 40c20 0 24-20 46-20s22 18 40 18" fill="none" stroke="currentColor" stroke-width="5" stroke-dasharray="2 9" stroke-linecap="round"/><circle cx="100" cy="36" r="13" fill="#E8B83A"/><path d="M100 18l3 8 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#D9622B"/></svg></div>`;
  return `<div class="mi-dive"><span class="blk pearl" style="--cs:56px;position:relative;transform:none"><svg><use href="#emPearl"/></svg></span><svg viewBox="0 0 30 60" class="arr"><path d="M15 4v44M5 38l10 12 10-12" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;
}
const EXT_MAX = 20;
// add bonus time (capped at EXT_MAX seconds per game); returns seconds actually added
function addTime(sec, quiet) {
  const add = Math.max(0, Math.min(sec, EXT_MAX - G.ext)); if (!sec) return 0;
  if (!add) { if (!quiet) floatText('MAX', 'minus'); return 0; }
  G.ext += add; G.tLeft += add; if (!quiet) floatText(`+${add}s`, 'time'); return add;
}
function floatText(txt, cls) {
  const f = document.createElement('div'); f.className = 'ftxt ' + cls; f.textContent = txt; $('#boardWrap').appendChild(f); setTimeout(() => f.remove(), 1100);
}
function sfx(word, cx, cy, n, pts, color) {
  const b = boardEl(), w = document.createElement('div');
  const size = Math.min(2.2, .9 + n / 14);
  w.className = 'sfx'; w.style.left = (cx + .5) * G.cs + 'px'; w.style.top = (G.rows - 1 - cy + .5) * G.cs + 'px'; w.style.setProperty('--s', size); w.style.setProperty('--r', ((Math.random() * 24) - 12) + 'deg');
  w.innerHTML = `${A.burst(10 + (n >> 2), 48, 33, n >= 9 ? 'var(--yel)' : A.BC_LT[color] || 'var(--yel)')}<b>${word}</b><em>+${fmt(pts)}</em>`;
  b.appendChild(w); setTimeout(() => w.remove(), 900);
}
// ---- action loop
let raf = 0;
function stopLoop() { cancelAnimationFrame(raf); raf = 0; $$('.hero, .ink').forEach(e => e.remove()); }
let lastTick = -1;
function loop() {
  raf = requestAnimationFrame(loop);
  if (!G || G.over || G.paused) return;
  const now = performance.now(), dt = Math.min(.1, (now - G.last) / 1000); G.last = now;
  G.elapsed += dt;
  if (G.feverT > 0) { G.feverT -= dt; if (G.feverT <= 0) { G.feverT = 0; boardEl().classList.remove('fev'); } }
  if (G.combo && now - G.lastPop > 1800) { G.combo = 0; }
  if (G.timed) {
    const lv = Math.min(4, 1 + Math.floor(G.elapsed / 20));
    if (lv > G.lv) { G.lv = lv; G.k = Math.min(6, G.k0 + lv - 1); floatText('LEVEL ' + lv + '!', 'fever'); SND.fever(); }
    G.tLeft -= dt * (1 + (G.lv - 1) * .15);
    const s = Math.ceil(G.tLeft); if (s <= 5 && s >= 1 && s !== lastTick) { lastTick = s; SND.tick(); }
    if (G.tLeft <= 0) { G.tLeft = 0; hud(); return endAction(); }
  }
  if (G.mode === 'fuse') {
    G.fuse -= dt * (1 + G.elapsed / 25);
    const flv = Math.min(4, 1 + Math.floor(G.elapsed / 25));
    if (flv > G.lv) { G.lv = flv; G.k = Math.min(6, G.k0 + flv - 1); floatText('LEVEL ' + flv + '!', 'fever'); SND.fever(); }
    const s2 = Math.ceil(G.fuse); if (G.fuse < 3 && s2 !== lastTick) { lastTick = s2; SND.tick(); }
    if (G.fuse <= 0) { G.fuse = 0; hud(); return fuseBoom(); }
  }
  if (G.mode === 'rise') {
    G.riseT += dt; const every = Math.max(2.2, G.riseEvery - G.elapsed / 30);
    $('#riseBar').style.width = Math.min(100, G.riseT / every * 100) + '%';
    if (G.riseT >= every && !G.busy) { G.riseT = 0; riseRow(); }
  }
  if (G.gim.has('hero') && G.elapsed >= G.nextHero) { G.nextHero = G.elapsed + 10 + G.rnd() * 6; spawnHero(); }
  if (G.gim.has('ink') && G.elapsed >= G.nextInk) { G.nextInk = G.elapsed + 9 + G.rnd() * 6; spawnInk(); }
  hud();
}
function riseRow() {
  const b = boardEl();
  G.board.forEach((c, x) => { const v = randCell(G.k, G.rnd, G.gim); c.unshift(v); const d = mkEl(v); d._v = v; d.style.transform = `translate(${x * G.cs}px, ${G.rows * G.cs}px)`; b.appendChild(d); G.els[x].unshift(d); });
  requestAnimationFrame(() => G.els.forEach((c, x) => c.forEach((d, y) => d.style.transform = pos(x, y))));
  tone(180, .08, 'square', .05);
  const top = Math.max(...G.board.map(c => c.length));
  b.classList.toggle('warn', top >= G.rows - 2);
  if (top > G.rows) endAction();
}
function spawnHero() {
  const h = document.createElement('button'); h.className = 'hero'; h.setAttribute('aria-label', 'hero');
  h.innerHTML = `<span class="cape"></span>${A.mascot('wow')}`;
  const top = 6 + G.rnd() * Math.max(10, boardEl().offsetHeight * .5);
  h.style.top = top + 'px'; const dur = 3600;
  h.style.animationDuration = dur + 'ms';
  h.onpointerdown = e => { e.stopPropagation(); if (G.over) return; h.classList.add('got'); SND.hero(); G.heroN++; DB.stats.hero++; G.score += 300; const got = G.timed ? addTime(3, true) : 0; floatText(got ? `+${got}s +300` : '+300', 'time'); const r = h.getBoundingClientRect(), br = boardEl().getBoundingClientRect(); sfxAt('WHAAM!', r.left - br.left + r.width / 2, r.top - br.top + r.height / 2); setTimeout(() => h.remove(), 250); hud(); };
  $('#boardWrap').appendChild(h); setTimeout(() => h.remove(), dur + 50);
}
function sfxAt(word, px, py) { const w = document.createElement('div'); w.className = 'sfx'; w.style.left = px + 'px'; w.style.top = py + 'px'; w.style.setProperty('--s', 1.5); w.style.setProperty('--r', '-8deg'); w.innerHTML = `${A.burst(14, 48, 33, 'var(--red)')}<b style="color:#fff">${word}</b>`; boardEl().appendChild(w); setTimeout(() => w.remove(), 900); }
function spawnInk() {
  const b = boardEl(), s = Math.round(G.cs * (3 + G.rnd() * 1.5));
  const ink = document.createElement('button'); ink.className = 'ink'; ink.style.width = ink.style.height = s + 'px';
  ink.style.left = (G.rnd() * (b.offsetWidth - s)) + 'px'; ink.style.top = (G.rnd() * (b.offsetHeight - s)) + 'px';
  ink.innerHTML = `<svg viewBox="0 0 100 100"><path d="M50 8c8 10 10 4 18 2-2 10 6 12 16 10-6 8 0 14 8 20-10 4-8 10-4 18-10-2-12 6-14 16-6-8-12-4-20 2-2-10-10-8-18-6 2-10-6-14-14-16 8-6 6-12 0-20 10 0 12-6 10-16 10 2 14-2 18-10z" fill="#111" stroke="#000" stroke-width="3"/><circle cx="20" cy="86" r="6" fill="#111"/><circle cx="88" cy="16" r="5" fill="#111"/></svg><b>SPLAT!</b>`;
  let hp = 2; ink.onpointerdown = e => { e.stopPropagation(); hp--; tone(300, .06, 'triangle', .06); ink.classList.add('hit'); setTimeout(() => ink.classList.remove('hit'), 120); if (hp <= 0) { ink.classList.add('gone'); setTimeout(() => ink.remove(), 250); } };
  b.appendChild(ink); noise(.15, .08); setTimeout(() => { if (ink.isConnected) { ink.classList.add('gone'); setTimeout(() => ink.remove(), 300); } }, 7000);
}
// ---- endings
/* daily puzzle bonuses (from 2026-10-23): undo −5% each (max −50%), no-undo +10%, time bonus up to +30% */
const DBONUS_FROM = '2026-10-23';
const DTIME = { e: 60, m: 150, h: 300 }; // par seconds per difficulty: at par +15%, 0s → +30%, 2×par or slower → 0
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function dailyBonus() {
  if (!G.bonus) return null;
  const base = G.score, sec = Math.max(0, (Date.now() - G.t0) / 1000), par = DTIME[G.dk] || 150, n = G.undoN || 0;
  const undo = -Math.round(base * Math.min(.5, n * .05)), noUndo = n ? 0 : Math.round(base * .1);
  const tp = Math.max(0, Math.min(30, 30 * (1 - sec / (par * 2)))), time = Math.round(base * tp / 100);
  return { base, sec, n, undo, noUndo, time, tp: Math.round(tp), total: base + undo + noUndo + time };
}
function bonusTable(B) {
  const row = (l, v, cls = '') => `<li class="${cls}"><span>${esc(l)}</span><b>${v >= 0 ? '+' : '−'}${fmt(Math.abs(v))}</b></li>`;
  return `<ul class="rbonus"><li><span>${esc(t('db.base'))}</span><b>${fmt(B.base)}</b></li>${B.n ? row(t('db.undo', { n: B.n }), B.undo, 'neg') : row(t('db.noundo'), B.noUndo, 'pos')}${row(t('db.time', { t: mmss(B.sec), p: B.tp }), B.time, B.time ? 'pos' : '')}</ul>`;
}
setInterval(() => { const c = document.getElementById('gClock'); if (c && G && G.kind === 'daily' && G.bonus && !G.over) c.textContent = mmss((Date.now() - G.t0) / 1000) + (G.undoN ? `  ·  ${t('g.undo')}×${G.undoN}` : ''); }, 500);
function finishPuzzle(perfect) {
  G.over = true;
  const left = E.count(G.board);
  if (perfect) { G.score += 1000; DB.stats.perfect++; SND.fan(); if (DB.set.anim) confetti(2); }
  else SND.over();
  DB.stats.games++;
  const k = G.kind;
  let html = '', coins = 0;
  if (k === 'stage') {
    if (perfect) {
      const stars = G.hinted ? 1 : (G.undone || G.retried) ? 2 : 3, key = stKey(G.th, G.j), before = stRec(G.th), old = DB.st[key] || 0;
      if (stars > old) { DB.st[key] = stars; coins = addCoin((stars - old) * 10 + (old ? 0 : 10)); }
      const after = stRec(G.th), s = (G.j / PER) | 0;
      const ev = [];
      if (stMedal(after, s) > stMedal(before, s)) ev.push(t('ev.medal', { s: s + 1 }));
      if (s < 4 && !stageOpen(before, (s + 1) * PER) && stageOpen(after, (s + 1) * PER)) ev.push(t('ev.unlock', { s: s + 2 }));
      if (after.every(v => v) && !before.every(v => v)) ev.push(t('ev.comp'));
      if (ev.length && DB.set.anim) setTimeout(() => confetti(1), 900);
      const nj = G.j + 1, canNext = nj < 50 && stageOpen(after, nj);
      const S3 = '★'.repeat(stars) + '☆'.repeat(3 - stars), nm = `${t('th.' + G.th)} ${G.j + 1}`;
      shareSet({ tag: nm, head: S3, sub: fmt(G.score), line: `${nm} ${S3}` });
      html = resultCard('CLEAR!', starRow(stars) + `
        <p>${esc(t(stars === 3 ? 'r.s3' : stars === 2 ? 'r.s2' : 'r.s1'))}</p>${ev.map(e => `<div class="ev">${esc(e)}</div>`).join('')}${coins ? coinLine(coins) : ''}`,
        [canNext ? ['next', t('r.next'), 'red'] : null, ['retry', t('r.retry')], ['list', t('u.list')]]);
      [0, 1, 2].forEach(i => i < stars && setTimeout(() => SND.star(i), 300 + i * 180));
    } else {
      html = resultCard(t('r.stuck'), `<p>${esc(t('r.stuck.d', { n: left }))}</p>`, [['undo', t('g.undo'), 'red'], ['retry', t('r.retry')], ['list', t('u.list')]], 'fail');
    }
  } else if (k === 'daily') {
    const D = diffOf(G.dk), rr = dlRec(G.date)[D.key], md = medalFor(left, G.dk), B = dailyBonus(), final = B ? B.total : G.score, best = final > rr.s;
    if (best) { rr.s = final; }
    if (rr.left < 0 || left < rr.left) rr.left = left;
    rr.md = Math.max(rr.md, md);
    coins = addCoin(final / 25 * D.sc);
    if (best && ON && ON.available && DB.name) ON.putDaily(G.date, D.key, { n: DB.name, i: DB.icon, s: final }).catch(() => {});
    shareSet({ tag: `${t('d.puzzle')} · ${mdOf(G.date)}`, head: fmt(final), sub: `${t('dl.' + G.dk)} · ${md ? t('md.' + md) : t('r.left', { n: left })}`, line: `${t('d.puzzle')} ${mdOf(G.date)} ${t('dl.' + G.dk)} ${fmt(final)} ${['', '🥉', '🥈', '🥇'][md] || ''}`.trim() });
    html = resultCard(perfect ? 'PERFECT!' : t('r.end'), `<div class="rscore">${fmt(final)}</div>${B ? bonusTable(B) : ''}<div class="rrow"><p>${esc(t('r.left', { n: left }))}</p>${md ? `<div class="rmedal"><i class="medal big m${md}"></i>${esc(t('md.' + md))}</div>` : ''}</div>${md ? '' : `<p class="note">${esc(t('d.medals2'))}</p>`}${best ? `<div class="ev">${esc(t('r.best'))}</div>` : ''}${coinLine(coins)}${nameNudge()}`,
      [['retry', t('r.retry'), 'red'], ['undo', t('g.undo')], ['home', t('u.home')], ['rank', t('rk.title')]], perfect ? '' : 'plain');
  } else if (k === 'free') {
    const best = G.score > (DB.free[G.fk] || 0); if (best) DB.free[G.fk] = G.score;
    coins = addCoin(G.score / 40);
    shareSet({ tag: t('f.title'), head: fmt(G.score), sub: t('r.left', { n: left }), line: `${t('f.title')} ${fmt(G.score)}` });
    html = resultCard(perfect ? 'PERFECT!' : t('r.end'), `<div class="rscore">${fmt(G.score)}</div><p>${esc(t('r.left', { n: left }))}</p>${best ? `<div class="ev">${esc(t('r.best'))}</div>` : ''}${coinLine(coins)}`,
      [['new', t('r.new'), 'red'], ['undo', t('g.undo')], ['home', t('u.home')]], perfect ? '' : 'plain');
  }
  save(); showResult(html); hud();
}
// FUSE burn-out: big explosion before the result
function fuseBoom() {
  if (G.over || G.booming) return; G.booming = true; G.busy = true; stopLoop(); $$('.hero, .ink').forEach(e => e.remove());
  const b = boardEl(), br = b.getBoundingClientRect(), cx = br.width / 2, cy = br.height / 2;
  // sound: rumble + low boom + crackle
  noise(1.1, .38); tone(55, .9, 'sine', .32, .35); tone(110, .55, 'sawtooth', .12, .4); setTimeout(() => noise(.5, .18), 220);
  // flash + shake
  const fl = document.createElement('div'); fl.className = 'boomflash'; document.body.appendChild(fl); setTimeout(() => fl.remove(), 900);
  $('#play').classList.remove('bigshake'); void $('#play').offsetWidth; $('#play').classList.add('bigshake'); setTimeout(() => $('#play').classList.remove('bigshake'), 900);
  // shockwave rings
  for (let i = 0; i < 2; i++) { const r = document.createElement('div'); r.className = 'shock'; r.style.left = cx + 'px'; r.style.top = cy + 'px'; r.style.animationDelay = i * 140 + 'ms'; b.appendChild(r); setTimeout(() => r.remove(), 1200); }
  // big KA-BOOM burst
  const w = document.createElement('div'); w.className = 'sfx boomword'; w.style.left = cx + 'px'; w.style.top = cy + 'px'; w.style.setProperty('--s', Math.min(3.2, br.width / 140)); w.style.setProperty('--r', '-6deg');
  w.innerHTML = `${A.burst(20, 49, 30, 'var(--red)')}<b style="color:#fff">KA-BOOM!</b>`; b.appendChild(w); setTimeout(() => w.remove(), 1500);
  // blocks fly away from the center
  G.els.forEach((col, x) => col.forEach((d, y) => {
    const px = (x + .5) * G.cs - cx, py = (G.rows - 1 - y + .5) * G.cs - cy, dist = Math.hypot(px, py) || 1, f = 260 + Math.random() * 420;
    const tx = px / dist * f + (Math.random() - .5) * 120, ty = py / dist * f - 120 - Math.random() * 160, rot = (Math.random() - .5) * 720;
    d.style.transition = `transform ${.75 + Math.random() * .35}s cubic-bezier(.15,.6,.3,1) ${dist / 9}ms, opacity .9s ease-in ${200 + dist / 6}ms`;
    requestAnimationFrame(() => { d.style.transform = pos(x, y) + ` translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${.6 + Math.random() * .6})`; d.style.opacity = '0'; });
  }));
  sparks(br.left + cx, br.top + cy);
  setTimeout(() => { if (!G) return; G.booming = false; G.busy = false; endAction(); }, 1500);
}
function sparks(ox, oy) {
  const cv = $('#fx'), ctx = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
  const cols = ['#E8B83A', '#D9622B', '#FFFAF0', '#F2CB57', '#2F2A26'], P = [];
  for (let i = 0; i < 140; i++) { const a = Math.random() * Math.PI * 2, v = 6 + Math.random() * 16; P.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, r: 2 + Math.random() * 5, c: cols[(Math.random() * cols.length) | 0], life: 40 + Math.random() * 40 }); }
  let f = 0;
  (function tick() {
    ctx.clearRect(0, 0, cv.width, cv.height); f++; let live = 0;
    for (const p of P) { if (f > p.life) continue; live++; p.vx *= .96; p.vy = p.vy * .96 + .35; p.x += p.vx; p.y += p.vy; ctx.globalAlpha = 1 - f / p.life; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1; if (live) requestAnimationFrame(tick); else ctx.clearRect(0, 0, cv.width, cv.height);
  })();
}
function endAction() {
  if (G.over) return; G.over = true; stopLoop(); boardEl().classList.remove('fev', 'warn');
  SND.over(); DB.stats.games++;
  const k = G.kind, sc = G.score; let coins = addCoin(sc / 100), extra = '', btns;
  const stats = `<div class="rstats"><span><b>${G.maxCombo}</b>${esc(t('r.combo'))}</span><span><b>${G.big}</b>${esc(t('r.big'))}</span><span><b>${G.heroN}</b>${esc(t('r.hero'))}</span><span><b>${G.feverN}</b>FEVER</span></div>`;
  if (k === 'mission') {
    const m = G.mis, [gt, gv] = m.goal;
    const val = { score: sc, big: G.big, combo: G.maxCombo, hero: G.heroN, fever: G.feverN, pops: G.pops, survive: Math.floor(G.elapsed), orders: G.ordN || 0, pearls: G.pearlN || 0 }[gt];
    const ok = val >= gv, stars = !ok ? 0 : sc >= m.s3 ? 3 : sc >= m.s2 ? 2 : 1, old = DB.act.mis[m.id] || 0;
    if (stars > old) { DB.act.mis[m.id] = stars; coins += addCoin((stars - old) * 20); }
    extra = `<div class="goalchk ${ok ? 'ok' : 'ng'}">${ok ? '✓' : '✕'} ${esc(goalText(m))}<small>${esc(t('r.val', { n: gt === 'score' ? fmt(val) : val }))}</small></div>` + (ok ? starRow(stars) + `<p class="note">${esc(t('r.mstar', { a: fmt(m.s2), b: fmt(m.s3) }))}</p>` : '');
    if (ok) [0, 1, 2].forEach(i => i < stars && setTimeout(() => SND.star(i), 300 + i * 180));
    btns = [ok && MIS[m.id + 1] ? ['nextm', t('r.next'), 'red'] : null, ['again', t('r.retry'), ok ? '' : 'red'], ['home', t('u.home')]];
    if (ok) { const nm = t('m.no', { n: m.id + 1 }), S3 = '★'.repeat(stars) + '☆'.repeat(3 - stars); shareSet({ tag: `${t('m.h')} · ${t('a.' + G.mode)}`, head: fmt(sc), sub: `${nm} · ${S3}`, line: `${nm} ${S3} ${fmt(sc)}` }); }
    showResult(resultCard(ok ? 'MISSION CLEAR!' : 'MISSION FAILED', `<div class="rscore">${fmt(sc)}</div>${extra}${stats}${coinLine(coins)}`, btns, ok ? '' : 'fail'));
  } else {
    let best = false;
    if (k === 'dblitz') { const dk = dkOf(G.mode), r = dlRec(G.date)[dk]; if (sc > r.s) { r.s = sc; best = true; } if (ON && ON.available && DB.name) ON.putDaily(G.date, dk, { n: DB.name, i: DB.icon, s: sc }).catch(() => {}); }
    const key = G.mode; if (sc > (DB.act[key] || 0)) { DB.act[key] = sc; best = true; }
    const left = k === 'dblitz' ? 3 - dlRec(G.date)[dkOf(G.mode)].a : 1;
    btns = [left > 0 ? ['again', k === 'dblitz' ? t('r.againN', { n: left }) : t('r.retry'), 'red'] : null, k === 'dblitz' ? ['rank', t('rk.title')] : null, ['home', t('u.home')]];
    { const nm = k === 'dblitz' ? `${t('d.daily')} ${t('a.' + G.mode)}` : t('a.' + G.mode); shareSet({ tag: k === 'dblitz' ? `${nm} · ${mdOf(G.date)}` : nm, head: fmt(sc), sub: `${t('r.combo')} ${G.maxCombo}`, line: `${nm}${k === 'dblitz' ? ' ' + mdOf(G.date) : ''} ${fmt(sc)}` }); }
    showResult(resultCard(G.mode === 'rise' ? 'GAME OVER' : G.mode === 'fuse' ? 'BURNED OUT!' : G.mode === 'dive' && G.tLeft > 0 ? 'NO WAY!' : G.stuck ? 'NO MOVES!' : 'TIME UP!', `<div class="rscore">${fmt(sc)}</div>${best ? `<div class="ev">${esc(t('r.best'))}</div>` : ''}${G.mode === 'rise' || G.mode === 'fuse' ? `<p>${esc(t('r.surv', { n: Math.floor(G.elapsed) }))}</p>` : ''}${G.mode === 'order' ? `<p>${esc(t('a.order.r', { n: G.ordN }))}</p>` : ''}${G.mode === 'dive' ? `<p>${esc(t('a.dive.r', { n: G.pearlN }))}</p>` : ''}${G.mode === 'dive' && G.tLeft > 0 ? `<p class="note">${esc(t('a.dive.stuck'))}</p>` : ''}${G.stuck ? `<p class="note">${esc(t('a.order.stuck'))}</p>` : ''}${stats}${coinLine(coins)}${k === 'dblitz' ? nameNudge() : ''}`, btns));
  }
  if (DB.set.anim && sc > 0) confetti(1);
  save();
}
const STAR_SVG = '<svg viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.4 7 .9-5.1 4.9 1.3 7-6.3-3.4-6.3 3.4 1.3-7L1.9 9.1l7-.9z"/></svg>';
const starRow = n => `<div class="rstars">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}" style="--i:${i}">${STAR_SVG}</i>`).join('')}</div>`;
const coinLine = n => n ? `<div class="rcoin">${A.ICON.coin}+${fmt(n)}</div>` : '';
const nameNudge = () => (ON && ON.available && !DB.name) ? `<button class="nudge" data-act="name">${esc(t('r.nudge'))}</button>` : '';
function resultCard(head, body, btns, cls = '') {
  return `<div class="result ${cls}"><div class="rhead">${A.burst(14, 48, 36, cls === 'fail' ? 'var(--mute)' : 'var(--yel)')}<b>${esc(head)}</b></div>${body}<div class="rbtns">${btns.filter(Boolean).map(([a, l, c]) => `<button class="btn ${c || ''}" data-act="${a}">${esc(l)}</button>`).join('')}</div></div>`;
}
function showResult(html) {
  const m = $('#gameMsg'); m.innerHTML = html; m.hidden = false; shareBtn(m);
  $$('[data-act]', m).forEach(b => b.onclick = () => resultAct(b.dataset.act));
  updateBadges();
}
// ---------------------------------------------------------------- 結果のシェア (2026-12-08 ユーザー「だつごくとさめがーめにもシェアボタンをつけて、レイアウトには注意」)
// shared/sharecard.js（すうじループ・アナゴンと同じ形）: 1200×630 のカード（ゲームの絵・ゲーム名・結果・プレイヤー）とシート。共有文は盤面を明かさない1行と URL。
// ボタンは結果カードのボタンの帯（.rbtns）の先頭の1行。「もう消せない…」「MISSION FAILED」には出さない。shareSet は結果を出す直前に呼ぶ。
const mdOf = d => { const [, mm, dd] = String(d).split('-'); return (+mm) + '/' + (+dd); };
let shareR = null;
function shareSet(o) { shareR = o; }
function shareBtn(m) {
  const r = shareR; shareR = null; const band = $('.rbtns', m);
  if (!r || !band || !window.ShareCard) return;
  const w = document.createElement('div'); w.className = 'rshr'; w.innerHTML = ShareCard.btn(null, 'btn scbtn', lang); band.prepend(w);
  $('.scbtn', w).onclick = () => shareOpen(r);
}
function shareOpen(r) {
  const T = 'SameGame POP!', TJ = lang === 'ja' ? 'さめが〜め POP!' : T;
  let av = ''; try { av = A.charSVG(DB.icon) || ''; } catch (e) {}
  ShareCard.open({ id: 'samegame', lang, color: '#2e6f8e', color2: '#f2cb57', brandColor: '#d9622b', pic: '../../images/atlas/samegame.webp', game: TJ, tag: r.tag, head: r.head, sub: r.sub, name: DB.name || '', avatar: av,
    text: `${TJ} ${r.line}`, url: location.origin + location.pathname.replace(/index\.html$/, ''), file: 'samegame-pop.png', toast });
}
function resultAct(a) {
  const m = $('#gameMsg');
  if (a === 'undo') { m.hidden = true; G.over = false; undo(); return; }
  if (a === 'retry') { if (G.kind === 'stage') { const th = G.th, j = G.j; startStage(th, j); G.retried = true; } else if (G.kind === 'daily') startDaily(G.dk); return; }
  if (a === 'next') return startStage(G.th, G.j + 1);
  if (a === 'list') { homeTab = 'stage'; themeOpen = G.th; goHome(); return; }
  if (a === 'home') return goHome();
  if (a === 'new') return startFree();
  if (a === 'rank') return openRank(G.kind === 'dblitz' ? dkOf(G.mode) : diffOf(G.dk).key);
  if (a === 'name') return openProfile();
  if (a === 'again') { if (G.kind === 'dblitz') { startDailyAct(G.mode); return; } const o = { kind: G.kind, m: G.mode, k: G.k0 || G.k, t: G.tTotal, g: [...G.gim], mis: G.mis, tipped: 1 }; return startAction(o); }
  if (a === 'nextm') { const n = MIS[G.mis.id + 1]; return startAction({ kind: 'mission', m: n.m, k: n.k, t: n.t, g: n.g, mis: n }); }
}
function restart() {
  if (!G || G.busy) return;
  if (G.action) { if (G.kind === 'dblitz') return; if (!G.over && !restart.ok) return ask(t('q.restart'), [[t('q.keep'), 'red'], [t('g.restart'), '', () => { restart.ok = 1; restart(); restart.ok = 0; }]]); const o = { kind: G.kind, m: G.mode, k: G.k0 || G.k, t: G.tTotal, g: [...G.gim], mis: G.mis, tipped: 1 }; return startAction(o); }
  if (G.kind === 'stage') { const th = G.th, j = G.j, hinted = G.hinted; startStage(th, j); G.retried = true; G.hinted = hinted; return; }
  if (G.kind === 'daily') { G.t0 = Date.now(); G.undoN = 0; G.undone = false; }
  G.board = E.clone(G.init); G.score = 0; G.hist = []; G.over = false; G.pi = 0; $('#gameMsg').hidden = true; buildBoard(); G.els.forEach((c, x) => c.forEach((d, y) => d._v = G.board[x][y])); hud(); tone(440, .08, 'triangle', .05, .7);
}
function undo() {
  if (!G || !G.hist.length || G.busy) return;
  const h = G.hist.pop(); G.board = h.b; G.score = h.s; G.pi = h.pi; G.undone = true; G.undoN = (G.undoN || 0) + 1; G.over = false; $('#gameMsg').hidden = true;
  buildBoard(); G.els.forEach((c, x) => c.forEach((d, y) => d._v = G.board[x][y])); hud(); tone(520, .06, 'triangle', .05, .8);
}
function hint() {
  if (!G || G.kind !== 'stage' || G.busy || G.over) return;
  let sol = null;
  if ((G.pi || 0) >= 0 && G.sol && G.sol[G.pi || 0] !== undefined) { const v = G.sol[G.pi || 0]; sol = [[v >> 4, v & 15]]; }
  else sol = E.solve(G.board, G.min, 120000);
  if (!sol) { toast(t('h.none')); return; }
  G.hinted = true; clearHover();
  const [x, y] = sol[0]; E.group(G.board, x, y).forEach(([gx, gy]) => G.els[gx][gy].classList.add('hint'));
  tone(780, .1, 'triangle', .06);
}
// in-game confirm (replaces window.confirm). buttons: [[label, cls, fn], ...]
function ask(msg, btns) {
  const wasPaused = G && G.paused; if (G) G.paused = true;
  const m = $('#modal'); m.className = 'modal mask'; $('#modalBody').innerHTML = `<div class="askb">${A.mascot('wow')}<p>${esc(msg)}</p><div class="mbtns">${btns.map(([l, c], i) => `<button class="btn big ${c || ''}" data-i="${i}">${esc(l)}</button>`).join('')}</div></div>`; m.hidden = false;
  const close = () => { m.hidden = true; if (G) { G.paused = wasPaused; G.last = performance.now(); } };
  $$('[data-i]', m).forEach(b => b.onclick = () => { close(); const f = btns[+b.dataset.i][2]; f && f(); });
  ask.close = close;
}
function goHome() { stopLoop(); G = null; showScreen('home'); renderHome(); }
function quitGame() {
  const leave = () => { if (G && G.kind === 'stage') { homeTab = 'stage'; themeOpen = G.th; } goHome(); };
  if (G && G.action && !G.over) return ask(t('q.quit'), [[t('q.keep'), 'red'], [t('q.home'), '', leave]]);
  leave();
}

/* ---------------- confetti (halftone dots + stars) ---------------- */
function confetti(times = 1) {
  const cv = $('#fx'), ctx = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
  const P = []; const ink = getComputedStyle(document.body).getPropertyValue('--ink').trim() || '#000', cols = A.BC.concat([ink, '#fff']);
  for (let k = 0; k < times; k++) for (let i = 0; i < 90; i++) P.push({ x: innerWidth * (.2 + Math.random() * .6), y: innerHeight * .6, vx: (Math.random() - .5) * 14, vy: -8 - Math.random() * 12 - k * 3, r: 4 + Math.random() * 7, c: cols[(Math.random() * cols.length) | 0], s: Math.random() < .3, a: Math.random() * 6, d: k * 400 });
  const t0 = performance.now();
  (function f(now) {
    const el = now - t0; ctx.clearRect(0, 0, cv.width, cv.height); let live = 0;
    for (const p of P) { if (el < p.d) { live++; continue; } p.vy += .45; p.x += p.vx; p.y += p.vy; p.a += .1; if (p.y < cv.height + 20) live++;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.strokeStyle = ink; ctx.lineWidth = 2;
      if (p.s) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? p.r * .45 : p.r; ctx.lineTo(Math.cos(i * Math.PI / 5) * r, Math.sin(i * Math.PI / 5) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(0, 0, p.r * .6, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.restore(); }
    if (live && el < 5000) requestAnimationFrame(f); else ctx.clearRect(0, 0, cv.width, cv.height);
  })(t0);
}
function toast(s) { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2200); }

/* ============================================================ MODALS ============================================================ */
function modal(html, cls = '') {
  { const ls = $('#langSel'), lh = $('#langHold'), lw = ls && (ls.closest('.lsel') || ls); if (lw && lh && lw.parentNode !== lh) lh.append(lw); }   // the picker lives in settings; park it before the body is replaced
  const m = $('#modal'); m.className = 'modal ' + cls; $('#modalBody').innerHTML = html; m.hidden = false;
  $('#modalBody').scrollTop = 0; setTimeout(navSync, 0);
  return $('#modalBody');
}
function closeModal() { if ($('#modal').classList.contains('mask') && ask.close) { ask.close(); return; } $('#modal').hidden = true; if (!$('#home').hidden) renderHome(); }
// --- profile
function openProfile(tab = 'i') {
  const pend = openProfile.p || (openProfile.p = { icon: DB.icon, st: [...(DB.stEq || [])], bg: DB.bg, name: DB.name });
  const ownedC = Object.keys(DB.own).map(Number).sort((a, b) => a - b);
  const ownedS = Object.keys(DB.stamps || {}).map(Number).sort((a, b) => a - b);
  const tabs = [['i', 'pf.icon2'], ['s', 'pf.stamp'], ['b', 'pf.bg']];
  let grid = '';
  if (tab === 'i') grid = `<div class="cgrid">${ownedC.map(id => `<button class="cc ${id === pend.icon ? 'on' : ''}" data-ic="${id}">${A.charSVG(id)}</button>`).join('')}</div>`;
  else if (tab === 's') grid = `<p class="note">${esc(t('pf.stnote'))}</p>` + (ownedS.length ? `<div class="cgrid sgrid">${ownedS.map(id => { const k = pend.st.indexOf(id); return `<button class="cc st ${k >= 0 ? 'on' : ''}" data-st="${id}">${A.stampSVG(id)}${k >= 0 ? `<em>${k + 1}</em>` : ''}</button>`; }).join('')}</div>` : `<p class="note">${esc(t('pf.nost'))}</p>`);
  else grid = `<div class="bggrid">${A.BGS.filter(b => DB.bgOwn.includes(b.id)).map(b => `<button class="bgi ${pend.bg === b.id ? 'on' : ''}" data-bg="${b.id}"><span class="bgp" style="background:${bgCss(b)}"></span><b>${esc(bgName(b))}</b></button>`).join('')}</div>`;
  const body = modal(`<h2 class="mh">${esc(t('pf.edit'))}</h2>
    <div class="pfhead"><div class="pic big">${picHTML(pend.icon, pend.st)}</div><div class="pfn"><label class="fld"><span>${esc(t('pf.name'))}</span><input id="pfName" maxlength="12" value="${esc(pend.name)}" placeholder="${esc(t('pf.ph'))}"></label><p class="note">${esc(t('pf.note'))}</p></div></div>
    <div class="mtabs">${tabs.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-ptab="${k}">${esc(t(l))}</button>`).join('')}</div>${grid}
    <div class="mbtns"><button class="btn red" id="pfSave">${esc(t('u.save'))}</button></div>`, 'mprof mwide');
  const keepName = () => { pend.name = $('#pfName').value; };
  $$('[data-ptab]', body).forEach(b => b.onclick = () => { keepName(); openProfile(b.dataset.ptab); });
  $$('[data-ic]', body).forEach(b => b.onclick = () => { keepName(); pend.icon = +b.dataset.ic; openProfile('i'); });
  $$('[data-st]', body).forEach(b => b.onclick = () => { keepName(); const id = +b.dataset.st, k = pend.st.indexOf(id); if (k >= 0) pend.st.splice(k, 1); else { if (pend.st.length >= 3) pend.st.shift(); pend.st.push(id); } openProfile('s'); });
  $$('[data-bg]', body).forEach(b => b.onclick = () => { keepName(); pend.bg = b.dataset.bg; openProfile('b'); });
  $('#pfSave').onclick = () => { DB.name = $('#pfName').value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); DB.icon = pend.icon; DB.stEq = pend.st; DB.bg = pend.bg; openProfile.p = null; save(); setBg(); pushScores(); closeModal(); };
  $('#modalX').addEventListener('click', () => { openProfile.p = null; }, { once: true });
}
// profile picture: character + up to 3 stamps around it
function picHTML(icon = DB.icon, st = DB.stEq || []) {
  return `${A.charSVG(icon)}${st.slice(0, 3).map((id, i) => `<span class="pst sp${i}">${A.stampSVG(id)}</span>`).join('')}`;
}
const COL_TOTAL = A.CHAR_N + A.STAMP_N + A.BGS.length;
const colOwned = () => Object.keys(DB.own).length + Object.keys(DB.stamps || {}).length + DB.bgOwn.filter(id => A.BGS.some(b => b.id === id)).length;
const bgCss = b => b.css().replace(/"/g, '&quot;');
function bgName(b) { return b.pat ? `${t('bgp.' + b.pat)} · ${t('bgc.' + b.pal)}` : t('bg.' + b.id); }
// --- achievements
// the achievements (2026-12-09 ユーザー「他のパズルゲームなども同様のレイアウトで実績や図鑑を作り直して。テーマはそのゲームの特色を
// 引き継いで」): the portal missions' two panes (shared/axbook.js) in this game's pop-art look (.ink: ink lines, offset shadows, square
// corners, the skin's colours); the kinds on the side (pops / combos / stages / missions / daily / modes / collection), the band's
// pattern = a board of blocks with one group popping
const ACH_KIND = [['pop', /^(first|pops|big|perf)/], ['combo', /^(combo|hero|fever)/], ['stage', /^(st\d|star|theme)/], ['mis', /^mis/], ['daily', /^(daily|gold)/], ['mode', /^(blitz|rise)/], ['col', /^col/]];
const achKind = id => (ACH_KIND.find(([, r]) => r.test(id)) || ACH_KIND[0])[0];
const ACH_KIC = { pop: '<circle cx="9" cy="14.5" r="5.2"/><circle cx="16.8" cy="7.8" r="3.4"/><path d="M19.5 14.5l2 .8M18.2 18.2l1.4 1.6M14.6 20.4l.5 1.8"/>', combo: 'action', stage: 'stage', mis: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>', daily: 'daily', mode: 'trophy', col: 'book' };
const achKIc = k => ACH_KIC[k].startsWith('<') ? `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${ACH_KIC[k]}</svg>` : A.ICON[ACH_KIC[k]];
const achTier = rw => rw <= 100 ? 0 : rw <= 400 ? 1 : rw <= 1000 ? 2 : 3;
function achItems() {
  return ACH.map(([id, f, rw]) => { const [v, g] = f(DB.stats);
    return { id, g: achKind(id), name: t('ach.' + id), v: Math.min(v, g), n: g, done: v >= g, coins: rw, tier: achTier(rw) }; });
}
function openAch() {
  if (!window.AxBook) return;
  const KL = { pop: () => t('at.pop'), combo: () => t('at.combo'), stage: () => t('ht.stage'), mis: () => t('m.h'), daily: () => t('ht.daily'), mode: () => t('at.mode'), col: () => t('bk.title') };
  const T = { 'a.title': () => t('ach.title'), 'a.got': () => t('ach.got'), 'a.coinNote': () => t('ach.d') };
  AxBook.ach({ open: (h, cls) => modal(h, cls.replace(/\bach\b/, '').trim() + ' mwide'), $, $$, esc, lang: () => lang,
    t: k => T[k] ? T[k]() : k.startsWith('at.') ? KL[k.slice(3)]() : /^a\.(claim|claimAll|soon)$/.test(k) ? AxBook.word(k.slice(2), lang) : t(k),
    game: t('title') + ' POP!', av: () => picHTML(), motif: 'pop', cls: 'axcomic', groups: ACH_KIND.map(([k]) => [k, [k]]), tabIc: achKIc,
    list: achItems, owed: a => a.done && !DB.ach[a.id] ? a.coins : 0, claimed: a => !!DB.ach[a.id], name: a => a.name,
    medal: (a, big) => `<span class="sgmd t${a.tier}${a.done ? ' on' : ' off'}${big ? ' big' : ''}">${achKIc(a.g)}</span>`,
    COIN: A.ICON.coin, fmtN: fmt, coinPill: () => `<span class="coinpill">${A.ICON.coin}<b class="num coinv">${fmt(DB.coin)}</b></span>`,
    claim: ids => { let n = 0; ids.forEach(id => { const a = ACH.find(x => x[0] === id); if (a && !DB.ach[id]) { DB.ach[id] = 1; n += addCoin(a[2]); } }); if (n) SND.coin(); save(); },
    after: () => { updateCoins(); updateBadges(); } });
}
// --- gacha: characters (icons), stamps and backgrounds share one pool, drawn by rarity
const RATE = [[4, .01], [3, .04], [2, .12], [1, .28], [0, .55]];
const G_COST = 300, G_COST10 = 2700;
const REFUND = [10, 25, 60, 150, 500];
const GPOOL = [[], [], [], [], []];
for (let i = 0; i < A.CHAR_N; i++) GPOOL[A.RAR(i)].push({ t: 'c', id: i });
for (let i = 0; i < A.STAMP_N; i++) GPOOL[A.stampRar(i)].push({ t: 's', id: i });
A.BGS.forEach(b => { if (b.id !== 'dots') GPOOL[b.r || 0].push({ t: 'b', id: b.id }); });
const itemRar = it => it.t === 'c' ? A.RAR(it.id) : it.t === 's' ? A.stampRar(it.id) : A.bgRar(it.id);
const itemSVG = it => it.t === 'c' ? A.charSVG(it.id) : it.t === 's' ? `<span class="gst">${A.stampSVG(it.id)}</span>` : `<span class="gbg" style="background:${bgCss(A.BGS.find(b => b.id === it.id))}"></span>`;
const hasItem = it => it.t === 'c' ? !!DB.own[it.id] : it.t === 's' ? !!(DB.stamps || {})[it.id] : DB.bgOwn.includes(it.id);
function giveItem(it) {
  if (it.t === 'c') DB.own[it.id] = (DB.own[it.id] || 0) + 1;
  else if (it.t === 's') { DB.stamps = DB.stamps || {}; DB.stamps[it.id] = (DB.stamps[it.id] || 0) + 1; }
  else if (!DB.bgOwn.includes(it.id)) DB.bgOwn.push(it.id);
}
function rollOne(guarantee) {
  let r = Math.random(), rar = 0;
  for (const [k, p] of RATE) { if (r < p) { rar = k; break; } r -= p; }
  if (guarantee && rar < 2) rar = 2;
  const pool = GPOOL[rar]; return pool[(Math.random() * pool.length) | 0];
}
function openGacha(into) {
  // phones: the gacha is a tab of its own (from the profile links too)
  if (!into && PHONE.matches && !$('#home').hidden) { if (!$('#modal').hidden) $('#modal').hidden = true; return setHomeTab('gacha'); }
  if (window.AxBook && AxBook.gacha) {
    // (2026-12-09) the achievements' two panes in this game's comic look: POP-CHA! and the pull buttons in the side, the lineup / rates /
    // kinds in the main, the results (#gaRes) on top of the main. Phones: the same parts stacked, in the gacha tab
    const cnt = k => GPOOL.flat().filter(x => x.t === k).length + (k === 'b' ? 1 : 0);
    const own = () => ({ c: Object.keys(DB.own).length, s: Object.keys(DB.stamps || {}).length, b: DB.bgOwn.length });
    const KIC = { c: '<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="10.5" r="1"/><circle cx="15" cy="10.5" r="1"/><path d="M8.8 14.5c1.8 1.6 4.6 1.6 6.4 0"/>', s: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>', b: '<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M4 15.5l4.5-4 4 3.5 3-2.5 4.5 3.5"/><circle cx="15.5" cy="9.5" r="1.6"/>' };
    const open = into ? (h, cls) => { into.innerHTML = `<div class="axbox axb ${cls}">${h}</div>`; } : (h, cls) => modal(h, cls + ' mwide');
    AxBook.gacha({ open, $, $$, esc, t, lang: () => lang, game: t('title') + ' POP!', av: () => picHTML(), motif: 'pop', cls: 'axcomic sgga', title: t('ga.title'),
      coinPill: () => `<span class="coinpill">${A.ICON.coin}<b class="num coinv">${fmt(DB.coin)}</b></span>`,
      machine: `<div class="gpanel">${A.burst(16, 48, 36, 'var(--yel)')}<div class="gcaps">${[0, 1, 2, 3, 4].map(i => `<i style="--c:${A.BC[i]}"></i>`).join('')}</div><b class="gword">POP-CHA!</b></div>`,
      btns: `<div class="gbtns"><button class="btn big red" id="g1" ${DB.coin < G_COST ? 'disabled' : ''}>${esc(t('ga.one'))}<small>${A.ICON.coin}${G_COST}</small></button><button class="btn big blue" id="g10" ${DB.coin < G_COST10 ? 'disabled' : ''}>${esc(t('ga.ten'))}<small>${A.ICON.coin}${fmt(G_COST10)}</small></button></div>`,
      note10: esc(t('ga.rate')), rates: RATE.map(([k, p]) => [A.RNAME[k], p]),
      prog: r => { const P = GPOOL[A.RNAME.indexOf(r)] || []; return [P.filter(hasItem).length, P.length]; },
      total: () => { const o = own(); return [o.c + o.s + o.b, cnt('c') + cnt('s') + cnt('b')]; },
      feat: () => [...GPOOL[4], ...GPOOL[3]].filter(x => x.t === 'c').slice(0, 6).map(it => ({ img: A.charSVG(it.id), r: A.RNAME[itemRar(it)], own: hasItem(it), sil: '<b class="axgq">?</b>' })),
      kinds: () => { const o = own(); return [['c', 'ga.kc'], ['s', 'ga.ks'], ['b', 'ga.kb']].map(([k, l]) => ({ label: t(l), have: o[k], total: cnt(k), ic: KIC[k] })); },
      notes: [`${A.ICON.coin}${esc(t('coin.own', { s: t('series') }))}`, esc(t('ga.dup', { a: REFUND[0], b: REFUND[1], c: REFUND[2], d: REFUND[3], e: REFUND[4] }))],
      zk: { label: () => t('bk.title'), go: () => { if (!into) closeModal(); setTimeout(() => openBook(), 60); } } });
    $('#g1').onclick = () => pull(1); $('#g10').onclick = () => pull(10);
    return;
  }
  const html = `<h2 class="mh">${esc(t('ga.title'))}</h2><div id="gaBody"></div>`;
  if (into) into.innerHTML = html; else modal(html, 'mgacha mwide');
  const gb = $('#gaBody');
  const cnt = k => GPOOL.flat().filter(x => x.t === k).length + (k === 'b' ? 1 : 0);
  const own = { c: Object.keys(DB.own).length, s: Object.keys(DB.stamps || {}).length, b: DB.bgOwn.length };
  gb.innerHTML = `<div class="gmach"><div class="gpanel">${A.burst(16, 48, 36, 'var(--yel)')}<div class="gcaps">${[0, 1, 2, 3, 4].map(i => `<i style="--c:${A.BC[i]}"></i>`).join('')}</div><b class="gword">POP-CHA!</b></div>
      <div class="gcoin" title="${esc(t('coin.own', { s: t('series') }))}">${A.ICON.coin}<b class="coinv">${fmt(DB.coin)}</b></div>
      <div class="gbtns"><button class="btn big red" id="g1" ${DB.coin < G_COST ? 'disabled' : ''}>${esc(t('ga.one'))}<small>${A.ICON.coin}${G_COST}</small></button><button class="btn big blue" id="g10" ${DB.coin < G_COST10 ? 'disabled' : ''}>${esc(t('ga.ten'))}<small>${A.ICON.coin}${fmt(G_COST10)}</small></button></div>
      <div class="gkinds">${[['c', 'ga.kc'], ['s', 'ga.ks'], ['b', 'ga.kb']].map(([k, l]) => `<span><b>${esc(t(l))}</b>${own[k]} / ${cnt(k)}</span>`).join('')}</div>
      <p class="note gown">${A.ICON.coin}${esc(t('coin.own', { s: t('series') }))}</p><p class="note">${esc(t('ga.rate'))}</p><p class="note">${esc(t('ga.dup', { a: REFUND[0], b: REFUND[1], c: REFUND[2], d: REFUND[3], e: REFUND[4] }))}</p></div><div id="gaRes"></div>`;
  $('#g1').onclick = () => pull(1); $('#g10').onclick = () => pull(10);
}
function pull(n) {
  const cost = n === 10 ? G_COST10 : G_COST; if (DB.coin < cost) return;
  DB.coin -= cost; DB.stats.gacha += n;
  const res = []; for (let i = 0; i < n; i++) res.push(rollOne(n === 10 && i === 9));
  let refund = 0; const items = res.map(it => { const dup = hasItem(it); giveItem(it); if (dup) refund += REFUND[itemRar(it)]; return Object.assign({ dup }, it); });
  DB.coin += refund; save(); updateCoins();
  const best = Math.max(...res.map(itemRar));
  const el = $('#gaRes'), kind = { c: 'ga.kc', s: 'ga.ks', b: 'ga.kb' };
  el.innerHTML = `<div class="gres r${best}"><div class="gopen">${A.burst(18, 48, 34, best >= 3 ? 'var(--red)' : 'var(--yel)')}<b>${best >= 4 ? 'WHAAM!!' : best >= 3 ? 'KA-POW!' : best >= 2 ? 'ZAP!' : 'POP!'}</b></div>
    <div class="gitems n${n}">${items.map((it, i) => `<div class="gi r${itemRar(it)} k${it.t}" style="--i:${i}">${itemSVG(it)}<span class="gk">${esc(t(kind[it.t]))}</span><span class="rr">${A.RNAME[itemRar(it)]}</span>${it.dup ? `<span class="dup">+${REFUND[itemRar(it)]}</span>` : '<span class="new">NEW</span>'}</div>`).join('')}</div>
    ${refund ? `<p class="note">${esc(t('ga.refund', { n: refund }))}</p>` : ''}</div>`;
  SND.fan(); if (best >= 3) setTimeout(() => confetti(1), 400);
  $('#g1').disabled = DB.coin < G_COST; $('#g10').disabled = DB.coin < G_COST10;
  if (window.AxBook && AxBook.gachaUpdate) AxBook.gachaUpdate();
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
// the collection (2026-12-09): the same two panes as the achievements (AxBook.book): characters / stamps / backgrounds on the side, the
// chosen one big in the band (use it: as the icon / on the icon, up to 3 stamps / as the background), the rest as cells
const BK_IC = { c: '<path d="M3 15c2.5-4.5 6.5-7 11-7l2.5-4 1.5 4.5c1.6.6 2.8 1.7 3.5 3-2 3.5-6 5.5-10.5 5.5-3.2 0-5.8-.7-8-2z"/><path d="M3 15l-1 4 4-2.2"/><circle cx="16.5" cy="11.3" r=".9"/>', s: '<circle cx="12" cy="12" r="8.5"/><path d="m12 7 1.5 3.1 3.4.5-2.5 2.4.6 3.4-3-1.6-3 1.6.6-3.4-2.5-2.4 3.4-.5z"/>', b: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="m3.5 18 5.5-5 4 3.5 3-2.5 4.5 4"/>' };
function openBook(tab) {
  if (!window.AxBook) return;
  const R = AxBook.RCOL, no = i => 'No.' + String(i + 1).padStart(3, '0'), st = () => DB.stEq || (DB.stEq = []);
  AxBook.book({ open: (h, cls) => modal(h, cls + ' mwide'), $, $$, esc, t, lang: () => lang, tab,
    game: t('title') + ' POP!', av: () => picHTML(), motif: 'pop', cls: 'axcomic', title: t('bk.title'),
    coinPill: () => `<span class="coinpill">${A.ICON.coin}<b class="num coinv">${fmt(DB.coin)}</b></span>`,
    gacha: { label: t('ga.title'), go: () => openGacha() },
    rars: A.RNAME.map(r => [r, R[r]]),
    tabs: () => [
      { k: 'c', label: t('ga.kc'), ic: BK_IC.c, col: '#3a8fe0', items: [...Array(A.CHAR_N).keys()].map(i => ({ id: i, n: DB.own[i] | 0, r: A.RAR(i), name: no(i), img: () => A.charSVG(i) })) },
      { k: 's', label: t('ga.ks'), ic: BK_IC.s, col: '#ec5a4a', sil: true, items: [...Array(A.STAMP_N).keys()].map(i => ({ id: i, n: (DB.stamps || {})[i] | 0, r: A.stampRar(i), name: no(i), img: () => A.stampSVG(i) })) },
      { k: 'b', label: t('ga.kb'), ic: BK_IC.b, col: '#17a9b8', items: A.BGS.map((b, i) => ({ id: b.id, n: DB.bgOwn.includes(b.id) ? 1 : 0, r: b.r || 0, no: no(i), name: bgName(b), img: () => `<span class="gbg" style="background:${bgCss(b)}"></span>` })) }],
    act: (k, it) => k === 'c' ? { on: DB.icon === it.id, go: () => { DB.icon = it.id; save(); pushScores(); renderHome(); } }
      : k === 's' ? { on: st().includes(it.id), go: () => { const L = st(); if (L.length >= 3) L.shift(); L.push(it.id); save(); renderHome(); } }
      : { on: DB.bg === it.id, go: () => { DB.bg = it.id; save(); setBg(); } } });
}
// --- ranking
async function openRank(tab = 'p') {
  const tabs = [['pe', 'rk.pe'], ['p', 'rk.p'], ['ph', 'rk.ph'], ['b', 'rk.b'], ['o', 'a.order'], ['f', 'a.fuse'], ['v', 'a.dive'], ['m', 'rk.m'], ['t', 'rk.t']];
  const body = modal(`<h2 class="mh">${esc(t('rk.title'))}</h2><div class="mtabs">${tabs.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-tab="${k}">${esc(t(l))}</button>`).join('')}</div><div id="rkBody"><div class="loading">${esc(t('rk.load'))}</div></div>`, 'mrank');
  $$('[data-tab]', body).forEach(b => b.onclick = () => openRank(b.dataset.tab));
  const el = $('#rkBody');
  if (!ON || !ON.available) { el.innerHTML = `<p class="note">${esc(t('rk.off'))}</p>`; return; }
  const d = today(), path = ['p', 'pe', 'ph', 'b', 'o', 'f', 'v'].includes(tab) ? `same/d/${d}/${tab}` : tab === 'm' ? 'same/m/' + d.slice(0, 7) : 'same/t';
  try {
    const [list, me] = await Promise.all([ON.top(path, 50), ON.mine(path)]);
    if (!el.isConnected) return;
    el.innerHTML = (DB.name ? '' : `<button class="nudge" id="rkName">${esc(t('r.nudge'))}</button>`) +
      (list.length ? `<ol class="rlist">${list.map((r, i) => `<li class="${r.uid === ON.uid ? 'me' : ''} p${i + 1}"><b class="rn">${i + 1}</b><span class="ri">${A.charSVG(r.i | 0)}</span><span class="rnm">${esc(r.n)}</span><b class="rs">${fmt(r.s)}</b></li>`).join('')}</ol>` : `<p class="note">${esc(t('rk.empty'))}</p>`) +
      (me && me.rank > 50 ? `<div class="rme">${esc(t('rk.me', { r: me.rank, s: fmt(me.me.s) }))}</div>` : '');
    const nb = $('#rkName'); if (nb) nb.onclick = () => openProfile();
  } catch (e) { el.innerHTML = `<p class="note">${esc(t('rk.err'))}</p>`; }
}
// --- settings
function openSettings() {
  // (2026-12-11 ユーザー「設定パネルのデザイン性が貧弱（他のパズルゲームも）」) the puzzles' shared two-pane settings (AxBook.settings),
  // in this game's comic look (.axcomic). The switches stay checkboxes (data-k, onchange); the language picker moves into its row
  const sw = k => `<label class="sxsw"><input type="checkbox" data-k="${k}" ${DB.set[k] ? 'checked' : ''} aria-label="${esc(t('set.' + k))}"><i></i></label>`;
  const cur = document.body.dataset.skin;
  const skinPick = `<div class="skins">${SKINS.map(k => `<button class="skin ${k === cur ? 'on' : ''}" data-skin="${k}"><span class="sw4" data-s="${k}"><i></i><i></i><i></i><i></i></span><b>${skinLbl(k)}</b></button>`).join('')}</div>`;
  const body = AxBook.settings({ open: (h, cls) => modal(h, cls + ' mwide'), $, $$, esc, lang: () => lang, game: t('title') + ' POP!', title: t('set.title'), av: () => picHTML(), motif: 'pop', cls: 'axcomic', groups: [
      { k: 'look', rows: [{ ic: 'palette', l: t('set.skin'), full: true, c: skinPick }, { ic: 'fx', l: t('set.anim'), c: sw('anim') }, { ic: 'mark', l: t('set.emb'), c: sw('emb') }] },
      { k: 'sound', rows: [{ ic: 'snd', l: t('set.snd'), c: sw('snd') }] },
      { k: 'gen', rows: [{ ic: 'lang', l: t('set.lang'), c: '<span id="langSlot"></span>' }, { sync: syncSection() }] }],
    foot: `<button class="btn" id="setTut">${esc(t('set.tut'))}</button><button class="btn" id="setReset">${esc(t('set.reset'))}</button>` }) || $('#modalBody');
  { const slot = $('#langSlot'), ls = $('#langSel'); if (slot && ls) { ls.value = lang; slot.append(ls.closest('.lsel') || ls); } }
  $$('[data-k]', body).forEach(c => c.onchange = () => {
    DB.set[c.dataset.k] = c.checked ? 1 : 0;
    if (c.dataset.k === 'snd') { try { localStorage.setItem('atlas-sfx', DB.set.snd ? '1' : '0'); } catch (e) {} if (DB.set.snd) SND.coin(); }
    save(); sndIcon();
  });
  $$('[data-skin]', body).forEach(b => b.onclick = () => { DB.set.skin = b.dataset.skin; save(); applySkin(); renderHome(); openSettings(); });
  const si = $('#syIn'); if (si) si.onclick = () => { closeModal(); googleLogin(); };
  const sn = $('#syNow'); if (sn) sn.onclick = () => syncNow();
  const so = $('#syOut'); if (so) so.onclick = () => ask(t('sync.logout.q'), [[t('q.cancel'), 'red'], [t('sync.logout'), '', async () => { await pushNow(); await ON.logout(); toast(t('sync.out')); renderHome(); }]]);
  $('#setTut').onclick = () => { closeModal(); tutorial('basic'); };
  $('#setReset').onclick = () => ask(t('set.reset.q'), [[t('q.cancel'), 'red'], [t('set.reset'), '', () => { localStorage.removeItem(KEY); location.reload(); }]]);
}
function sndIcon() { const b = $('#btnSound'); if (b) b.classList.toggle('muted', !DB.set.snd); }

/* ---------------- tutorial (comic panels with the mascot) ---------------- */
const TUT = {
  basic: ['tu.b1', 'tu.b2', 'tu.b3', 'tu.b4', 'try'],
  action: ['tu.a1', 'tu.a2', 'tu.a3', 'tu.a4'],
};
function tutorial(kind, done) {
  const pages = TUT[kind]; let i = 0;
  const show = () => {
    const k = pages[i], last = i === pages.length - 1;
    const body = modal(`<div class="tut">${ttag(kind === 'action' ? 'tu.atitle' : 'tu.title', (i + 1) + ' / ' + pages.length)}<div class="tstep">${pages.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="tpanel"><div class="tmas">${A.mascot(k === 'try' ? 'smile' : i % 2 ? 'wow' : 'smile')}</div><div class="balloon"><b>${esc(t(k === 'try' ? 'tu.try' : k + '.h'))}</b><p>${esc(t(k === 'try' ? 'tu.try.d' : k))}</p></div></div>
      ${k === 'try' ? '<div class="tboard" id="tBoard"></div><div class="tmsg" id="tMsg"></div>' : `<div class="tdemo">${tutDemo(k)}<p class="dcap">${k === 'tu.b1' ? esc(t('tu.b1.c')) : ''}</p></div>`}
      <div class="mbtns"><button class="btn" id="tPrev" ${i ? '' : 'disabled'}>${esc(t('u.prev'))}</button><button class="btn red" id="tNext" ${k === 'try' ? 'hidden' : ''}>${esc(t(last ? 'u.start' : 'u.next'))}</button></div></div>`, 'mtut');
    $('#tPrev').onclick = () => { i--; show(); };
    $('#tNext').onclick = () => { if (last) { closeModal(); done && done(); } else { i++; show(); } };
    if (k === 'try') tutTry(body, () => { $('#tNext').hidden = false; $('#tNext').textContent = t('u.start'); });
    startDemos(body);
  };
  show();
  tutorial.key = e => { if ($('#modal').hidden || !$('.tut')) return; if (e.key === 'ArrowRight' && !$('#tNext').hidden) $('#tNext').click(); if (e.key === 'ArrowLeft' && !$('#tPrev').disabled) $('#tPrev').click(); };
}
const TUT_ICON = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".18"/><path d="M9.4 9.2a2.6 2.6 0 1 1 3.6 2.4c-.7.3-1 .8-1 1.5v.6M12 16.9v.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const ttag = (k, sub) => `<div class="ttl"><span class="ttag">${TUT_ICON}<b>${esc(t(k))}</b></span>${sub ? `<span class="tsub">${esc(sub)}</span>` : ''}</div>`;
/* ---- animated demo: a hand taps a mini board, using the real rules ---- */
const HAND = '<svg viewBox="0 0 40 46" class="hand"><path d="M14 3c2.6 0 4 2 4 4.4V20l1.6-.6c2-.7 4 .4 4.6 2.2l.3 1 1.7-.5c2-.6 3.9.6 4.4 2.4l.3 1 1.2-.3c2.2-.5 4 1 4.2 3.2.5 5.5-.2 9.8-2.3 13.2-1.4 2.2-3.7 3.4-6.3 3.4H17.6c-2.4 0-4.6-1.2-5.9-3.2L4 31.2c-1.4-2-.9-4.7 1-6 1.8-1.2 4.2-.8 5.6.9l-.6.1V7.4C10 5 11.4 3 14 3z" fill="#fff" stroke="#000" stroke-width="2.6" stroke-linejoin="round"/><path d="M18 20v9M24 23v6M30 25.5v4" stroke="#000" stroke-width="2" stroke-linecap="round"/></svg>';
const sleep = ms => new Promise(r => setTimeout(r, ms));
// cfg: { board, min, keep, refill(k colors), steps:[[x,y]|'big'|'any'|fn], before(ctx), after(ctx,i,r), loopWait }
function demo(host, cfg) {
  const token = {}; host._demo = token;
  const alive = () => host._demo === token && host.isConnected;
  const cs = matchMedia('(max-width:600px)').matches ? 38 : matchMedia('(min-width:1000px)').matches ? 68 : 48;
  const run = async () => {
    while (alive()) {
      let b = E.clone(cfg.board), rows = cfg.rows || Math.max(...b.map(c => c.length)), cols = b.length;
      const rnd = E.rng(7);
      host.innerHTML = `<div class="dstage"><div class="dbd" style="width:${cols * cs}px;height:${rows * cs}px;--cs:${cs}px"></div>${cfg.hud || ''}<div class="dhand">${HAND}</div></div>`;
      const bd = host.querySelector('.dbd'), hand = host.querySelector('.dhand');
      const P = (x, y) => `translate(${x * cs}px, ${(rows - 1 - y) * cs}px)`;
      let els = b.map((c, x) => c.map((v, y) => { const d = mkEl(v); d.style.transform = P(x, y); bd.appendChild(d); return d; }));
      const ctx = { host, bd, hand, cs, rows, get b() { return b; }, P, sfx: (w, x, y, n, pts, col) => demoSfx(bd, w, x, y, n, pts, col, rows, cs), combo: 0 };
      hand.style.transform = `translate(${cols * cs * .5}px, ${rows * cs + 30}px)`;
      if (cfg.before) cfg.before(ctx);
      await sleep(700);
      for (let i = 0; i < cfg.steps.length && alive(); i++) {
        let st = cfg.steps[i];
        if (typeof st === 'function') { await st(ctx); continue; }
        if (st === 'big' || st === 'any') { const gs = E.groups(b, cfg.fever && ctx.fever ? 1 : cfg.min || 2); if (!gs.length) break; gs.sort((p, q) => q.cells.length - p.cells.length); st = (st === 'big' ? gs[0] : gs[(rnd() * gs.length) | 0]).cells[0]; }
        const [x, y] = st;
        // move the hand over the cell, press
        const bdr = bd.getBoundingClientRect(), hr = host.querySelector('.dstage').getBoundingClientRect();
        const tx = bdr.left - hr.left + (x + .55) * cs - 12, ty = bdr.top - hr.top + (rows - 1 - y + .5) * cs - 4;
        hand.style.transform = `translate(${tx}px, ${ty}px)`; await sleep(cfg.fast ? 380 : 650); if (!alive()) return;
        hand.classList.add('press'); await sleep(140); hand.classList.remove('press');
        const min = cfg.fever && ctx.fever ? 1 : cfg.min || 2;
        let g = E.group(b, x, y);
        if (g.length < min) { const d = els[x][y]; d.classList.remove('nope'); void d.offsetWidth; d.classList.add('nope'); ctx.sfx('NOPE', x, y, 2, null, 0); if (cfg.after) cfg.after(ctx, i, null); await sleep(900); continue; }
        const r = E.remove(b, g, { min, keep: cfg.keep });
        r.removed.forEach(([rx, ry, , why]) => { const d = els[rx][ry]; d.style.setProperty('--d', (Math.abs(rx - x) + Math.abs(ry - y)) * 30 + 'ms'); d.classList.add(why === 'b' ? 'blast' : why === 'r' ? 'crumble' : 'pop'); setTimeout(() => d.remove(), 600); });
        const word = r.removed.some(q => q[3] === 'b') ? 'KA-BOOM!' : (WORDS.find(w => r.n >= w[0]) || WORDS[4])[1];
        ctx.combo++; const pts = cfg.pts ? cfg.pts(r, ctx) : r.score;
        ctx.sfx(word, x, y, r.n, pts, r.color);
        const ne = r.board.map(c => new Array(c.length)); r.moves.forEach(({ from, to }) => { ne[to[0]][to[1]] = els[from[0]][from[1]]; });
        b = r.board; els = ne;
        b.forEach((c, gx) => c.forEach((vv, gy) => { const d = els[gx][gy]; if (d._v !== undefined && d._v !== vv) { paintEl(d, vv); d.classList.add('flash'); } d._v = vv; }));
        await sleep(cfg.fast ? 160 : 320);
        els.forEach((c, gx) => c.forEach((d, gy) => { d.style.transform = P(gx, gy); }));
        if (cfg.refill) { b.forEach((c, gx) => { let k = 0; while (c.length < rows) { const v = (rnd() * cfg.refill) | 0; c.push(v); const yy = c.length - 1, d = mkEl(v); d._v = v; d.style.transform = `translate(${gx * cs}px, ${-(++k) * cs}px)`; bd.appendChild(d); els[gx].push(d); requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transform = P(gx, yy); })); } }); }
        if (cfg.after) cfg.after(ctx, i, r);
        await sleep(cfg.fast ? 260 : 560);
      }
      if (!alive()) return;
      if (cfg.end) await cfg.end(ctx, b);
      await sleep(cfg.loopWait || 1400);
    }
  };
  // mark existing values so repaint detection works
  setTimeout(run, 30);
}
function demoSfx(bd, word, x, y, n, pts, color, rows, cs) {
  const w = document.createElement('div'); const size = Math.min(1.6, .75 + n / 14);
  w.className = 'sfx'; w.style.left = (x + .5) * cs + 'px'; w.style.top = (rows - 1 - y + .5) * cs + 'px'; w.style.setProperty('--s', size); w.style.setProperty('--r', ((Math.random() * 20) - 10) + 'deg');
  w.innerHTML = `${A.burst(10 + (n >> 2), 48, 33, word === 'NOPE' ? 'var(--mute)' : n >= 9 ? 'var(--yel)' : A.BC_LT[color] || 'var(--yel)')}<b>${word}</b>${pts != null ? `<em>+${fmt(pts)}</em>` : ''}`;
  bd.appendChild(w); setTimeout(() => w.remove(), 900);
}
const R_ = E.mk(0, E.T.ROCK), W_ = E.mk(0, E.T.WILD), IC = c => E.mk(c, E.T.ICE), BM = c => E.mk(c, E.T.BOMB), PT = c => E.mk(c, E.T.PAINT), I2 = c => E.mk(c, E.T.ICE2), RW = c => E.mk(c, E.T.ROW), CL = c => E.mk(c, E.T.COL), PR = c => E.mk(c, E.T.PRISM), HD = c => E.mk(c, E.T.HID), CH = c => E.mk(c, E.T.CHAM);
const DEMOS = {
  'tu.b1': { board: [[2, 0, 1], [0, 0, 2], [1, 2, 1], [2, 1, 2]], steps: [[1, 0]] },
  'tu.b2': { board: [[0, 0, 0, 1], [0, 1, 1, 2], [0, 2, 2, 1], [3, 3, 1, 2]], steps: [[3, 0], [0, 0]] },
  'tu.b3': { board: [[3, 3, 1], [0, 0, 0], [2, 1, 2]], steps: [[0, 0], [1, 0]], before: c => arrows(c) },
  'tu.b4': { board: [[0, 1, 1], [0, 1, 0], [2, 2, 0], [2, 1, 1]], steps: [[0, 0], [3, 1], [0, 0], [1, 0], [0, 0]], end: async c => { c.sfx('+1000', 1.5, 1, 20, null, 2); await sleep(400); } },
  // action
  'tu.a1': { board: [[0, 0, 1, 2], [0, 0, 1, 1], [0, 2, 2, 1], [3, 0, 3, 2], [1, 1, 3, 3]], keep: true, refill: 4, rows: 4, steps: ['big', 'big', 'big'], pts: r => r.n * (r.n + 1) * 5,
    hud: '<div class="dhud"><span class="dtime"><i></i></span><b class="dsec">60</b></div>', before: c => { const t = c.host.querySelector('.dtime i'); t.style.transition = 'none'; t.style.width = '100%'; requestAnimationFrame(() => { t.style.transition = 'width 4s linear'; t.style.width = '62%'; }); },
    after: (c, i, r) => { if (r && r.n >= 8) { c.sfx('+1s', 2, 3, 6, null, 2); } c.host.querySelector('.dsec').textContent = 60 - (i + 1) * 3; } },
  'tu.a2': { board: [[0, 1, 2, 3], [1, 2, 3, 0], [0, 1, 2, 3], [2, 3, 0, 1], [3, 0, 1, 2]], keep: true, refill: 3, rows: 4, fast: true, steps: ['big', 'big', 'big', 'big', 'big'],
    hud: '<div class="dhud"><b class="dcombo">COMBO</b></div>', pts: (r, c) => Math.round(r.n * (r.n + 1) * 5 * (1 + (c.combo - 1) * .2)),
    after: (c) => { const e = c.host.querySelector('.dcombo'); e.textContent = c.combo > 1 ? 'COMBO x' + c.combo : 'COMBO'; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } },
  'tu.a3': { board: [[0, 1, 2, 0], [1, 2, 0, 1], [2, 0, 1, 2], [0, 1, 2, 0], [1, 2, 0, 1]], keep: true, refill: 3, rows: 4, fast: true, fever: true,
    hud: '<div class="dhud"><span class="dfev"><i></i></span><b class="dfevw">FEVER</b></div>',
    steps: [async c => { const i = c.host.querySelector('.dfev i'); i.style.width = '0%'; await sleep(200); i.style.width = '100%'; await sleep(900); c.fever = 1; c.host.querySelector('.dstage').classList.add('fev'); c.host.querySelector('.dfevw').textContent = 'FEVER!'; }, 'any', 'any', 'any', 'any'],
    end: async c => { c.fever = 0; c.host.querySelector('.dstage').classList.remove('fev'); } },
  'tu.a4': { board: [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 1, 2], [1, 2, 0]], keep: true, rows: 3, steps: [async c => {
      const h = document.createElement('div'); h.className = 'dhero'; h.innerHTML = `<span class="cape"></span>${A.mascot('wow')}`; c.host.querySelector('.dstage').appendChild(h);
      await sleep(900); const hr = h.getBoundingClientRect(), sr = c.host.querySelector('.dstage').getBoundingClientRect();
      c.hand.style.transform = `translate(${hr.left - sr.left + 30}px, ${hr.top - sr.top + 20}px)`; await sleep(380);
      c.hand.classList.add('press'); await sleep(140); c.hand.classList.remove('press'); h.classList.add('got');
      const w = document.createElement('div'); w.className = 'sfx'; w.style.left = (hr.left - sr.left + 48) + 'px'; w.style.top = (hr.top - sr.top + 30) + 'px'; w.style.setProperty('--s', 1.4); w.style.setProperty('--r', '-8deg'); w.innerHTML = `${A.burst(14, 48, 33, 'var(--red)')}<b style="color:#fff">WHAAM!</b><em>+3s</em>`; c.host.querySelector('.dstage').appendChild(w);
      await sleep(900); h.remove(); w.remove();
    }] },
  // gimmick tips
  th_tr: { board: [[0, 0, 1], [2, 1, 1], [2, 2, 0]], min: 3, steps: [[0, 0], [1, 1]] },
  th_rk: { board: [[0, 0, 2], [R_, 1, 2], [1, 1, 0]], steps: [[0, 0]], before: c => {} },
  th_ic: { board: [[0, 0, 1], [IC(2), 2, 1], [2, 1, 1]], steps: [[0, 0], [0, 0]] },
  th_bm: { board: [[0, 0, 1], [BM(0), 2, 1], [2, 1, 2], [1, 2, 1]], steps: [[0, 0]] },
  th_wd: { board: [[0, W_, 0], [1, 1, 2], [2, 0, 2]], steps: [[0, 0]] },
  th_pt: { board: [[0, 0, 1], [PT(0), 1, 2], [1, 2, 1], [2, 1, 2]], steps: [[0, 0], 'big'] },
  th_mx: { board: [[0, 0, 1, 2], [BM(0), R_, 1, 2], [1, 2, IC(1), 1], [2, W_, 2, 1]], steps: [[0, 0], 'big', 'big'] },
  th_ih: { board: [[0, 0], [I2(1), 1], [0, 0]], steps: [[0, 0], [1, 0], [0, 0]] },
  th_ln: { board: [[1, 2, 1], [RW(0), 0, 2], [0, 1, 2]], steps: [[1, 1]] },
  th_dr: { board: [[0, 1, 2], [CL(0), 1, 2], [0, 2, 1]], steps: [[1, 0]] },
  th_pr: { board: [[1, 0, 2], [PR(0), 0, 1], [2, 1, 0]], steps: [[1, 0]] },
  th_hd: { board: [[0, 0, 1], [HD(2), 2, 1], [2, 1, 1]], steps: [[0, 0], [1, 0]] },
  th_ch: { board: [[0, 0, 1], [CH(0), 1, 2], [1, 2, 2]], steps: [[2, 1], [1, 0]] },
  th_ex: { board: [[0, 0, 1, 2], [RW(0), HD(1), 1, 2], [1, PR(2), 2, 1], [2, 0, CH(1), 1]], steps: [[0, 0], 'big', 'big'] },
};
function arrows(c) { const a = document.createElement('div'); a.className = 'darrows'; a.innerHTML = '<b>↓</b><b>←</b>'; c.host.querySelector('.dstage').appendChild(a); }
function tutDemo(k) { return DEMOS[k] ? `<div class="demo" data-demo="${k}"></div>` : ''; }
function startDemos(root) { $$('.demo', root).forEach(el => demo(el, DEMOS[el.dataset.demo])); }
function tutTry(body, ok) {
  // fixed 4×4 board that can be cleared: columns bottom-up
  let b = [[0, 0, 1, 1], [2, 0, 1, 2], [2, 2, 3, 3], [1, 1, 3, 3]];
  const el = $('#tBoard', body);
  const draw = () => {
    const h = 4; el.innerHTML = '';
    b.forEach((c, x) => c.forEach((v, y) => { const d = document.createElement('button'); d.className = 'db c' + v; d.style.gridColumn = x + 1; d.style.gridRow = h - y; d.innerHTML = `<svg><use href="#em${v}"/></svg>`; d.onclick = () => tap(x, y); el.appendChild(d); }));
  };
  const tap = (x, y) => {
    const g = E.group(b, x, y); if (g.length < 2) { SND.bad(); $('#tMsg', body).textContent = t('tu.try.no'); return; }
    SND.pop(g.length); b = E.remove(b, g).board; draw();
    if (!b.length) { $('#tMsg', body).innerHTML = `<b class="ok">PERFECT! ${esc(t('tu.try.ok'))}</b>`; SND.fan(); ok(); }
    else if (E.dead(b, 2)) { $('#tMsg', body).innerHTML = `${esc(t('tu.try.re'))} <button class="btn sm" id="tRe">${esc(t('r.retry'))}</button>`; $('#tRe').onclick = () => { b = [[0, 0, 1, 1], [2, 0, 1, 2], [2, 2, 3, 3], [1, 1, 3, 3]]; $('#tMsg', body).textContent = ''; draw(); }; }
  };
  draw();
}
function maybeThemeTip(th, force) {
  if (th === 'cl' || (!force && DB.tut['th_' + th])) return; DB.tut['th_' + th] = 1; save();
  modal(`<div class="tut">${ttag('tu.rule', t('th.' + th))}<div class="tpanel"><div class="tmas">${A.mascot('wow')}</div><div class="balloon"><b>${esc(t('th.' + th))}</b><p>${esc(t('th.' + th + '.r'))}</p></div></div><div class="tdemo">${tutDemo('th_' + th)}</div><div class="mbtns"><button class="btn red" id="tOk">OK!</button></div></div>`, 'mtut mtip');
  startDemos($('#modalBody'));
  $('#tOk').onclick = () => { $('#modal').hidden = true; };
}

/* ---------------- login bonus ---------------- */
const LB = [30, 40, 50, 70, 90, 120, 300];
function lbTrack() {
  const y = new Date(); y.setDate(y.getDate() - 1);
  const alive = DB.login === today() || DB.login === ymd(y), got = DB.login === today();
  const done = alive ? (((DB.lbs || 0) - 1) % 7 + 1) * (got ? 1 : 0) + (got ? 0 : (DB.lbs || 0) % 7) : 0;
  const next = got ? (done % 7) : done;
  return `<div class="lbt"><div class="lbth"><b>${esc(t('lb.title'))}</b><span>${esc(t('lb.next', { n: LB[next] }))}</span></div><div class="lbtr">${LB.map((c, i) => `<span class="lbd ${i < done ? 'got' : ''} ${i === next && !got ? 'nx' : ''} ${i === 6 ? 'big' : ''}"><i>${i < done ? '✓' : i + 1}</i><small>${c}</small></span>`).join('<b class="lbl"></b>')}</div></div>`;
}
function loginBonus() {
  const d = today(); if (DB.login === d) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  DB.lbs = DB.login === ymd(y) ? (DB.lbs || 0) + 1 : 1;
  DB.login = d; DB.stats.days++; save();
  const show = () => { if (!$('#modal').hidden) return setTimeout(show, 700); openLoginBonus(); };
  setTimeout(show, 700);
}
function openLoginBonus() {
  const day = ((DB.lbs || 1) - 1) % 7, n = LB[day];
  // the stamp book in the comic's own ink (AxBook.stamps, 2026-12-09); the old grid stays only if the shared part is missing
  const book = window.AxBook && AxBook.stamps ? `<div class="lbbook">${AxBook.stamps({ theme: 'pop', days: LB, k: day, label: i => esc(t('lb.day', { n: i + 1 })), COIN: A.ICON.coin, fmtN: fmt })}</div>`
    : `<div class="lbgrid">${LB.map((c, i) => `<div class="lbc ${i < day ? 'got' : i === day ? 'now' : ''}"><small>${esc(t('lb.day', { n: i + 1 }))}</small>${i === 6 ? '<b class="lbbig">★</b>' : ''}<span>${A.ICON.coin}${c}</span>${i < day ? '<i class="lbst">✓</i>' : ''}</div>`).join('')}</div>`;
  modal(`<div class="tut">${ttag('lb.title', t('lb.streak', { n: DB.lbs || 1 }))}${book}<p class="lbmsg">${esc(t('lb.msg', { n }))}</p><div class="mbtns"><button class="btn big red" id="lbGet">${A.ICON.coin}${esc(t('lb.get', { n }))}</button></div></div>`, 'mtut mtip mlb');
  $('#lbGet').onclick = () => { addCoin(n); SND.coin(); const c = $('.lbc.now'); if (c) { c.classList.add('got'); c.insertAdjacentHTML('beforeend', '<i class="lbst">✓</i>'); } const s = $('.sbc.now'); if (s) s.classList.add('done'); $('#lbGet').disabled = true; setTimeout(() => { $('#modal').hidden = true; renderHome(); }, 700); };
}

/* ---------------- Google sign-in + cloud sync ---------------- */
const GICON = '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.4-1 7.2-2.7l-3.5-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.2v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.2a11 11 0 0 0 0 9.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.2 1.6l3.1-3.1A11 11 0 0 0 2.2 7.1l3.6 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>';
const acct = () => { try { return ON && ON.available && !ON.mock && ON.account ? ON.account() : null; } catch (e) { return null; } };
function googleBox() {
  if (!ON || !ON.available || ON.mock) return '';
  const a = acct();
  return a ? `<div class="gacc">${GICON}<span><b>${esc(t('sync.on'))}</b><small>${esc(a.email || a.name)}</small></span></div>` : `<button class="btn gbtn" id="pfGoogle">${GICON}${esc(t('sync.google'))}</button>`;
}
let pushT = 0, syncing = false;
window.__schedPush = () => { if (!acct() || syncing) return; clearTimeout(pushT); pushT = setTimeout(pushNow, 4000); };
async function pushNow() { clearTimeout(pushT); if (!acct()) return; try { await ON.push(JSON.stringify(DB)); } catch (e) {} }
function mergeDB(L, C) {
  const newer = (C.mt || 0) > (L.mt || 0), out = JSON.parse(JSON.stringify(newer ? C : L)), o = newer ? L : C;
  const mx = (a, b) => Math.max(a || 0, b || 0);
  out.st = out.st || {}; for (const k in (o.st || {})) out.st[k] = mx(out.st[k], o.st[k]);
  out.sv = Object.assign({}, o.sv || {}, out.sv || {});
  out.dl = out.dl || {}; for (const d in (o.dl || {})) { const a = out.dl[d] || (out.dl[d] = {}), b = o.dl[d];
    for (const k in b) { const x = a[k], y = b[k]; if (!x) { a[k] = y; continue; }
      if ('left' in y) a[k] = { s: mx(x.s, y.s), left: x.left < 0 ? y.left : y.left < 0 ? x.left : Math.min(x.left, y.left), md: mx(x.md, y.md) };
      else a[k] = { s: mx(x.s, y.s), a: mx(x.a, y.a) }; } }
  out.act = out.act || {}; for (const k in (o.act || {})) if (k !== 'mis') out.act[k] = mx(out.act[k], o.act[k]);
  out.act.mis = out.act.mis || {}; for (const k in ((o.act || {}).mis || {})) out.act.mis[k] = mx(out.act.mis[k], o.act.mis[k]);
  out.own = out.own || {}; for (const k in (o.own || {})) out.own[k] = mx(out.own[k], o.own[k]);
  out.free = out.free || {}; for (const k in (o.free || {})) out.free[k] = mx(out.free[k], o.free[k]);
  out.mon = out.mon || {}; for (const k in (o.mon || {})) out.mon[k] = mx(out.mon[k], o.mon[k]);
  out.stats = out.stats || {}; for (const k in (o.stats || {})) out.stats[k] = mx(out.stats[k], o.stats[k]);
  out.ach = Object.assign({}, o.ach || {}, out.ach || {}); out.tut = Object.assign({}, o.tut || {}, out.tut || {});
  out.bgOwn = [...new Set([...(out.bgOwn || []), ...(o.bgOwn || [])])];
  out.stamps = out.stamps || {}; for (const k in (o.stamps || {})) out.stamps[k] = mx(out.stamps[k], o.stamps[k]);
  out.life = mx(out.life, o.life); if (!out.name) out.name = o.name || '';
  return out;
}
async function syncNow(quiet) {
  if (!acct() || syncing) return; syncing = true;
  try {
    const c = await ON.pull();
    if (c && c.d) { const merged = mergeDB(DB, JSON.parse(c.d)); const base = DEF(); for (const k in base) if (merged[k] === undefined) merged[k] = base[k]; DB = merged; try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} }
    syncing = false; await pushNow();
    if (!quiet) toast(t('sync.done')); applySkin(); if (!$('#home').hidden) renderHome();
  } catch (e) { if (!quiet) toast(t('sync.err')); }
  syncing = false;
}
function myRankPaths() {
  const p = ['same/t', ...Object.keys(DB.mon).map(ym => 'same/m/' + ym)];
  for (const d in DB.dl) for (const k of ['pe', 'p', 'ph', 'b', 'o', 'f', 'v']) p.push(`same/d/${d}/${k}`);
  return p;
}
async function googleLogin() {
  try { await ON.google(myRankPaths()); await syncNow(); pushScores(); renderHome(); }
  catch (e) { if (e && (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request')) return; toast(t('sync.err')); }
}
function syncSection() {
  if (!ON || !ON.available || ON.mock) return '';
  const a = acct();
  return `<div class="syncbox"><h3 class="mh3">${esc(t('sync.title'))}</h3><p class="note">${esc(a ? t('sync.on2', { e: a.email || a.name }) : t('sync.desc'))}</p>${a ? `<div class="mbtns"><button class="btn" id="syNow">${esc(t('sync.now'))}</button><button class="btn" id="syOut">${esc(t('sync.logout'))}</button></div>` : `<div class="mbtns"><button class="btn gbtn" id="syIn">${GICON}${esc(t('sync.google'))}</button></div>`}</div>`;
}

/* ---------------- boot ---------------- */
function bind() {
  document.body.insertAdjacentHTML('afterbegin', A.SPRITE);
  $('#htabs').innerHTML = [['daily', 'ht.daily', A.ICON.daily], ['stage', 'ht.stage', A.ICON.stage], ['action', 'ht.action', A.ICON.action]].map(([p, k, ic]) => `<button data-p="${p}">${ic}<span data-i18n="${k}">${esc(t(k))}</span></button>`).join('');
  $$('#htabs button').forEach(b => b.onclick = () => setHomeTab(b.dataset.p));
  $('#home').insertAdjacentHTML('beforeend', '<nav class="sgbar" id="sgbar" hidden></nav>');
  $('#bnav').setAttribute('role', 'tablist');
  $('#bnav').innerHTML = BNAV.map(([p, k, ic]) => `<button type="button" role="tab" data-p="${p}"><span class="bni">${A.ICON[ic]}${p === 'me' ? '<i class="dot" hidden></i>' : ''}</span><span class="bnl" data-i18n="${k}">${esc(t(k))}</span></button>`).join('');
  $$('#bnav button').forEach(b => b.onclick = () => setHomeTab(b.dataset.p));
  // header: only settings / language / home (sound, how-to-play → settings; gacha, collection, achievements, rankings → profile card / tabs)
  const IC = { btnAch: 'trophy', btnHelp: 'help', btnSet: 'gear', homeLink: 'home', gBack: 'back', gUndo: 'undo', gHint: 'hint', gRestart: 'retry' };
  for (const [id, ic] of Object.entries(IC)) { const e = $('#' + id); if (e) e.insertAdjacentHTML('afterbegin', A.ICON[ic]); }
  $('#btnSet').onclick = openSettings;
  $('#btnAch').onclick = openAch;
  $('#btnHelp').onclick = () => tutorial('basic');
  $('#logo').onclick = () => { if (!$('#play').hidden) quitGame(); else setHomeTab('daily'); };
  $('#modalX').onclick = closeModal; $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  $('#gBack').onclick = quitGame; $('#gUndo').onclick = undo; $('#gHint').onclick = hint; $('#gRestart').onclick = restart;
  const bw = $('#boardWrap');
  bw.addEventListener('pointerdown', e => { if (e.target.closest('.hero,.ink,.result,.cd')) return; if (e.target.closest('#board')) onTap(e); });
  bw.addEventListener('pointermove', onHover); bw.addEventListener('pointerleave', () => { hoverKey = ''; clearHover(); });
  const ls = $('#langSel'); ls.value = lang; ls.onchange = () => { lang = ls.value; DB.set.lang = lang; save(); applyI18n(); renderHome(); if (G) hud(); };
  addEventListener('keydown', e => {
    if (tutorial.key) tutorial.key(e);
    if (e.key === 'Escape' && !$('#modal').hidden) closeModal();
    if (!$('#play').hidden && G) { if ((e.key === 'z' && (e.ctrlKey || e.metaKey)) || e.key === 'Backspace') { e.preventDefault(); undo(); } if (e.key === 'h' && !e.ctrlKey && !e.metaKey) hint(); }
  });
  document.addEventListener('visibilitychange', () => { if (G && G.action) { if (document.hidden) G.paused = true; else { G.paused = false; G.last = performance.now(); } } });
  // (2026-11-10) the daily clock stands still while the page is hidden or the window is not in front
  const clkOff = () => { if (G && G.t0 && !G.over && !G.pz) G.pz = Date.now(); }, clkOn = () => { if (G && G.pz) { if (G.t0) G.t0 += Date.now() - G.pz; G.pz = 0; } };
  addEventListener('blur', clkOff); addEventListener('focus', clkOn); document.addEventListener('visibilitychange', () => (document.hidden ? clkOff() : document.hasFocus() && clkOn()));
}
/* ---------------- back swipe / browser back: one step back inside the app ----------------
   While the app is anywhere but its root (daily tab, no dialog), one extra history entry is kept.
   Going back pops it: we take one step back (close the dialog → leave the game → close the stage list → daily tab)
   and add the entry again if we're still not at the root, so the next back steps again; at the root, back leaves the page. */
const NAV = { skip: false };
const navRoot = () => $('#modal').hidden && !$('#home').hidden && !themeOpen && homeTab === 'daily';
function navSync() {
  if (NAV.skip) return;
  const trap = !!(history.state && history.state.sg);
  // push only right after a tap / key: an entry added without user activation is skipped by the browser's back (iOS / Chrome)
  const act = !navigator.userActivation || navigator.userActivation.isActive;
  if (!navRoot() && !trap && act) { try { history.pushState({ sg: 1 }, ''); } catch (e) {} }
  else if (navRoot() && trap) { NAV.skip = true; history.back(); }   // closed with ✕ / a button: drop the spare entry (its popstate is ignored)
}
function navBack() {
  if (!$('#modal').hidden) { closeModal(); return; }
  if (!$('#play').hidden && G) { quitGame(); return; }
  if (themeOpen) { themeOpen = null; renderThemes(); return; }
  if (homeTab !== 'daily') { setHomeTab('daily'); return; }
}
addEventListener('popstate', () => {
  if (NAV.skip) { NAV.skip = false; return; }
  navBack(); setTimeout(navSync, 0);
});
document.addEventListener('click', () => setTimeout(navSync, 0), true);
document.addEventListener('pointerup', () => setTimeout(navSync, 0), true);
document.addEventListener('keydown', () => setTimeout(navSync, 0), true);
async function boot() {
  bind(); applyI18n(); applySkin(); sndIcon();
  try { STG = await (await fetch('stages.json?v=2')).json(); } catch (e) { STG = null; }
  showScreen('home'); renderHome();
  if (!DB.tut.basic) { DB.tut.basic = 1; save(); setTimeout(() => tutorial('basic'), 400); }
  loginBonus();
  if (ON && ON.available) ON.init().then(() => { if (acct()) { syncNow(true); profCard(); } }).catch(() => {});
}
window.SameApp = { get DB() { return DB; }, get G() { return G; }, startStage, startDaily, startAction, startFree, MIS, play, maybeThemeTip, afterMove };
boot();
})();
