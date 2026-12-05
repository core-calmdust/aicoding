/* 花札の追加ルール — 八八・花合わせ（3人の卓）とおいちょかぶ（親と子の卓）の進行と画面 (hanafuda/app-v.js)
   Loaded after app.js. app.js hands the table over when the game picked in the new-game dialog is not こいこい
   (set.game: 'hachi' | 'hana' | 'oicho'). Each rule keeps its own saved match in D.mv[game]; こいこい's D.m is untouched.
   Rules: engine-v.js · AI: ai-v.js in worker-v.js · strings: i18n-v.js (14 languages). */
(function () {
'use strict';
const A = window.HFApp, HF = window.HF, V = window.HFV, AI = window.HFVAI, C = window.HFCards, O = V.oicho;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const t = (k, v) => A.t(k, v), E = s => A.esc(s);
const GAMES = ['hachi', 'hana', 'oicho'];
const LVMAX = { hachi: 6, hana: 8, oicho: 3 };
const D = A.data(), set = A.set;
D.mv = D.mv || {};
set.vlv = Object.assign({ hachi: 5, hana: 5, oicho: 2 }, set.vlv || {});
set.vopts = Object.assign({ hachi: {}, hana: {}, oicho: {} }, set.vopts || {});
const game = () => GAMES.includes(set.game) ? set.game : null;
const active = () => !!game() && !(A.state() && A.state().tut);
const cur = () => game() ? D.mv[game()] : null;

/* ---------------- worker ---------------- */
let W = null, wid = 0; const wait = new Map();
try { W = new Worker('worker-v.js?v=4'); W.onmessage = e => { const f = wait.get(e.data.id); if (f) { wait.delete(e.data.id); f(e.data); } }; } catch (e) { W = null; }
function think(s, lv) {
  const seed = (Math.random() * 1e9) | 0;
  const local = () => s.g === 'oicho' ? AI.oChoose(s, lv, seed) : AI.choose(s, lv, seed);
  if (!W) return Promise.resolve(local());
  return new Promise(res => { const id = ++wid; wait.set(id, d => res(d.error ? local() : d)); W.postMessage({ id, s, lv, seed }); });
}
function focused() { return new Promise(res => { const ok = () => !document.hidden && document.hasFocus(); if (ok()) return res(); const iv = setInterval(() => { if (ok()) { clearInterval(iv); res(); } }, 300); }); }
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------------- names and numbers ---------------- */
const nm = p => p === 0 ? t('you') : t('v.ai', { n: p });
// 八八 counts in 文 (12文 = 1貫)
function money(g, x, sign) {
  const sg = x > 0 && sign ? '+' : x < 0 ? '−' : '', a = Math.abs(x);
  if (g !== 'hachi') return sg + t('v.pt', { n: a });
  const k = Math.floor(a / 12), m = a % 12;
  if (!k && !m) return '0';
  return sg + (k ? t('v.kan', { n: k }) : '') + (m ? t('v.mon', { n: m }) : '');
}
const ROLE3 = (m, p) => { const d = (p - m.oya + 3) % 3; return d === 0 ? t('oya') : d === 1 ? t('v.doni') : t('v.biki'); };
const fieldName = s => t('v.f.' + s.fkind) + (s.mult > 1 ? ' ×' + s.mult : '');
function vopts(g) { return V.opts(g, set.vopts[g]); }
// is the field multiplier in play for this match (八八: unless switched off; 花合わせ: only with the option)
const fieldOn = m => m.g === 'hachi' ? m.o.field !== 'off' : m.g === 'hana' && m.o.field === 'on';

/* ---------------- toast / banner (on the variant table) ---------------- */
let toastT = 0;
function toast(msg) {
  const e = $('#toast'), tb = $('#tableV'); e.textContent = msg; e.classList.remove('ph');
  const pc = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1040px) and (min-aspect-ratio: 3/4)').matches;
  const mid = tb && (tb.querySelector('.mid') || tb.querySelector('.o-flow'));
  if (pc && tb) { const r = (mid || tb).getBoundingClientRect(); Object.assign(e.style, { left: Math.round(r.left + r.width / 2) + 'px', top: Math.round(r.top + 6) + 'px', bottom: 'auto', width: '', minHeight: '', maxWidth: '560px', borderRadius: '' }); }
  else { const st = $('#vstrip'), sr = st && st.getBoundingClientRect(); e.classList.add('ph');
    if (sr && sr.bottom > 0 && sr.top < innerHeight) Object.assign(e.style, { left: Math.round(sr.left) + 'px', top: Math.round(sr.top) + 'px', bottom: 'auto', width: Math.round(sr.width) + 'px', minHeight: Math.round(sr.height) + 'px', maxWidth: 'none', borderRadius: '' });
    else Object.assign(e.style, { left: '0px', top: '0px', bottom: 'auto', width: '100%', minHeight: '52px', maxWidth: 'none', borderRadius: '0' }); }
  e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600);
}
let banT = 0;
function banner(msg, cls) { const e = $('#vbanner'); if (!e) return; e.innerHTML = msg; e.className = 'banner on ' + (cls || ''); clearTimeout(banT); banT = setTimeout(() => e.classList.remove('on'), 1500); }

/* ---------------- start / deal ---------------- */
let mv = 0, busy = false, gen = 0, hintId = null, pendingBet = 2, coachBest = null;
function start(g) {
  g = g || game(); if (!g) return;
  const o = vopts(g), lv = Math.min(LVMAX[g], set.vlv[g] || 1);
  if (g === 'oicho') {
    const od = V.oyaDraw((Math.random() * 1e9) | 0, 4, true);
    D.mv.oicho = { g, o, rounds: o.rounds, k: 0, scores: [0, 0, 0, 0], dealer: od.oya, s: null, lv, over: false, hist: [] };
    dealO(); toast(t('v.o.first', { p: nm(od.oya) }));
  } else {
    const od = V.oyaDraw((Math.random() * 1e9) | 0, 3, false);
    D.mv[g] = { g, o, months: o.months, k: 0, scores: [0, 0, 0], oya: od.oya, s: null, lv, over: false, hist: [], carry: 0 };
    deal3(); toast(t('v.oyaIs', { p: nm(od.oya) }));
  }
}
function deal3() {
  const m = cur();
  m.s = V.deal(m.g, (Math.random() * 1e9) | 0, m.oya, m.o, m.carry);
  m.carry = m.s.nextCarry > 1 ? m.s.nextCarry : 0;
  hintId = null; coachBest = null; gen++; busy = false;
  A.save(); render();
  const notes = [];
  if (m.s.mult > 1) notes.push(`<b>${E(fieldName(m.s))}</b>`);
  m.s.tey.forEach((ty, p) => { if (ty) notes.push(E(nm(p) + '：' + ty.list.map(y => t('v.y.' + y.id)).join('・'))); });
  if (notes.length) banner(notes.join('<br>'), 'wide');
  // the hand yaku / field banner first; the table waits (busy) and only this deal's timer may start play
  if (notes.length) { busy = true; render(); }
  const g0 = gen; setTimeout(() => { if (g0 !== gen) return; busy = false; step(); }, notes.length ? 1300 : 0);
}
function dealO() {
  const m = cur();
  m.s = O.round((Math.random() * 1e9) | 0, m.dealer, m.o);
  gen++; busy = false; A.save(); render(); step();
}

/* ---------------- flow ---------------- */
async function step() {
  if (!active()) return;
  const m = cur(); if (!m || m.over) return;
  const s = m.s, my = gen, mv0 = mv;
  if (m.g === 'oicho') return stepO();
  if (s.phase === 'over') return handOver();
  if (s.phase === 'draw') { await sleep(360); if (my !== gen || mv0 !== mv) return; await focused(); if (my !== gen || mv0 !== mv) return; act('draw'); return; }
  if (s.turn !== 0) {
    busy = true; render();
    await sleep(s.phase === 'play' ? 560 : 380); await focused(); if (my !== gen || mv0 !== mv) return;
    const r = await think(s, m.lv); if (my !== gen || mv0 !== mv) return;
    busy = false;
    if (s.phase === 'sage') { banner(E(t(r.action === 'sage' ? 'v.h.cpuSage' : 'v.h.cpuStop', { p: nm(s.turn) }))); A.sfx(r.action === 'sage' ? 'koi' : 'yaku'); await sleep(1000); if (my !== gen || mv0 !== mv) return; }
    act(r.action); return;
  }
  busy = false;
  if (s.phase === 'sage') { A.sfx('yaku'); showSage(); }
  render();
  if (set.coach) coachThink();
}
function act(a) {
  const m = cur(); if (!m || !m.s) return;
  mv++;
  const s = m.s, p = s.turn;
  // a stale call (a timer from an earlier state) must not act on the new state
  if (!V.actions(s).some(x => x === a)) return;
  const before = s.caps[p].length, nDeki = s.deki[p].length;
  m.s = V.apply(s, a);
  if (m.s.caps[p].length > before) A.sfx('take'); else if (a !== 'stop' && a !== 'sage') A.sfx('play');
  if (a === 'sage') A.sfx('koi');
  if (m.s.deki[p].length > nDeki && p !== 0) { A.sfx('yaku'); banner(E(nm(p) + '：' + m.s.deki[p].slice(nDeki).map(y => t('v.y.' + y.id)).join('・'))); }
  hintId = null;
  A.save(); render(); step();
}
function handOver() {
  const m = cur(), s = m.s, r = s.result;
  if (m.counted === m.k) return;
  m.counted = m.k;
  for (let p = 0; p < 3; p++) m.scores[p] += r.pay[p];
  D.hands = (D.hands || 0) + 1;
  m.hist.push({ w: r.winner, pay: r.pay.slice() });
  const last = m.k + 1 >= m.months;
  A.sfx(r.winner === 0 ? 'win' : r.pay[0] < 0 ? 'lose' : 'play');
  A.save(); render();
  showResult3(r, last);
}
function nextHand() {
  const m = cur();
  if (m.k + 1 >= m.months) { finishMatch(); return; }
  m.oya = V.nextOya(m.s); m.k++;
  deal3();
}
function finishMatch(resigned) {
  const m = cur(); m.over = true;
  const n = m.scores.length, sc = m.scores, top = Math.max(...sc);
  const res = resigned ? 'l' : sc[0] === top ? (sc.filter(x => x === top).length > 1 ? 'd' : 'w') : 'l';
  if (window.GameRecord) GameRecord.add({ mode: 'ai', res, side: 0, opp: 'AI Lv.' + m.lv, key: m.g + ':' + m.lv, n: m.g === 'oicho' ? m.rounds : m.months, why: sc.map(x => money(m.g, x)).join(' / ') });
  A.save();
  const order = [...Array(n).keys()].sort((a, b) => sc[b] - sc[a]);
  $('#resBody').innerHTML = `<h2>${E(t('match.h'))}</h2><div class="big">${E(t(res === 'w' ? 'match.win' : res === 'd' ? 'match.draw' : 'v.match.lose'))}</div>` +
    `<ol class="v-rank">${order.map((p, i) => `<li class="${p === 0 ? 'me' : ''}"><span>${i + 1}. ${E(nm(p))}</span><b>${E(money(m.g, sc[p], true))}</b></li>`).join('')}</ol>`;
  $('#resClose').style.display = '';
  $('#resNext').textContent = t('match.again');
  $('#resNext').onclick = () => { A.closeOv('#resOverlay'); A.openNew(); };
  A.resHome(true); A.openOv('#resOverlay'); render();
}
function resign() {
  const m = cur(); if (!m || m.over) return;
  const go = () => { gen++; A.closeOv('#sageOverlay'); finishMatch(true); };
  if (window.Resign) Resign.confirm({ lang: A.LANG() }).then(ok => { if (ok) go(); }); else if (confirm(t('resignQ'))) go();
}

/* ---------------- 八八: 下げるか勝負か ---------------- */
function showSage() {
  const m = cur(), s = m.s, d = s.deki[0];
  const kan = V.kanOf(d), mon = kan * 12 * s.mult;
  $('#sageBody').innerHTML = `<ul class="ylist">${d.map(y => `<li><span>${E(t('v.y.' + y.id))}</span><b>${E(t('v.kan', { n: y.kan }))}</b></li>`).join('')}</ul>` +
    `<p>${E(t('v.h.sageQ', { x: money('hachi', mon * 2) }))}</p><p class="adv" id="sageAdv"></p>`;
  A.openOv('#sageOverlay');
  if (set.coach) think(s, 7).then(r => { const sc = r.scores && Object.fromEntries(r.scores.map(x => [x.a, x.v])); const el = $('#sageAdv'); if (el && sc && sc.sage !== undefined) el.textContent = t('v.h.sageAdv', { e: money('hachi', Math.round(sc.sage), true), s: money('hachi', Math.round(sc.stop), true) }); });
}
$('#btnSageStop').onclick = () => { A.closeOv('#sageOverlay'); act('stop'); };
$('#btnSageGo').onclick = () => { A.closeOv('#sageOverlay'); act('sage'); };

/* ---------------- result of a month (八八・花合わせ) ---------------- */
function showResult3(r, last) {
  const m = cur(), s = m.s, g = m.g;
  let h = '';
  const head = r.how === 'fuke' ? t('v.n.fuke') : r.winner === 0 ? t('v.res.you') : t('v.res.cpu', { p: nm(r.winner) });
  h += `<div class="big">${E(head)}</div>`;
  if (r.how === 'shiso') h += `<p class="note">${E(t('v.y.shiso'))}</p>`;
  if (r.how === 'beat') h += `<p class="note">${E(t('v.h.beat', { p: nm(s.sage.p) }))}</p>`;
  if (r.nagashi) h += `<p class="note">${E(t('v.n.nagashi'))}</p>`;
  // the totals first (この月・合計 stay in sight on a short phone screen), then the yaku that made them
  h += `<table class="v-tab"><tr><th></th>${[0, 1, 2].map(p => `<th>${E(nm(p))}</th>`).join('')}</tr>` +
    `<tr><td>${E(t('v.cardPts'))}</td>${r.pts.map(x => `<td>${x}</td>`).join('')}</tr>` +
    `<tr class="pay"><td>${E(t('v.thisMonth'))}</td>${r.pay.map(x => `<td class="${x > 0 ? 'up' : x < 0 ? 'dn' : ''}">${E(money(g, x, true))}</td>`).join('')}</tr>` +
    `<tr><td>${E(t('v.total'))}</td>${m.scores.map(x => `<td>${E(money(g, x, true))}</td>`).join('')}</tr></table>`;
  const lines = r.lines.filter(l => l.id);
  if (lines.length) h += `<ul class="ylist">${lines.map(l => `<li><span>${E(nm(l.p))}：${E(t('v.y.' + l.id))}</span><b>${E(g === 'hachi' ? (/^sage/.test(l.id) ? money('hachi', l.mon, true) : t('v.kan', { n: l.kan })) : t('v.pt', { n: l.pts }))}</b></li>`).join('')}</ul>`;
  h += `<p class="note">${E(t('monthOf', { n: m.k + 1, m: m.months }))}${s.mult > 1 ? ' ・ ' + E(fieldName(s)) : ''}</p>`;
  $('#resBody').innerHTML = h; A.resHome(false);
  $('#resClose').style.display = '';
  $('#resNext').textContent = t(last ? 'match.h' : 'res.next');
  $('#resNext').onclick = () => { A.closeOv('#resOverlay'); nextHand(); };
  setTimeout(() => { if (active() && cur() === m && m.s === s) A.openOv('#resOverlay'); }, 800);
}

/* ---------------- おいちょかぶ ---------------- */
async function stepO() {
  const m = cur(), s = m.s, my = gen, mv0 = mv;
  if (s.phase === 'over') return roundOverO();
  const who = O.who(s);
  if (who !== 0) {
    busy = true; render();
    await sleep(s.phase === 'bet' ? 650 : 700); await focused(); if (my !== gen || mv0 !== mv) return;
    const r = await think(s, m.lv); if (my !== gen || mv0 !== mv) return;
    busy = false; actO(r.action); return;
  }
  busy = false; render();
}
function actO(a) {
  const m = cur(); if (!m || !m.s || m.s.phase === 'over') return;
  const s = m.s, ph = s.phase;
  mv++;
  if (ph === 'bet' ? !(a && s.piles[a.pile] && s.piles[a.pile].by < 0) : !['draw', 'stand'].includes(a)) return;
  m.s = O.apply(s, a);
  if (ph === 'bet') A.sfx('play');
  else if (a === 'draw') A.sfx('take'); else A.sfx('play');
  if (ph === 'bet' && m.s.phase !== 'bet') banner(E(t('v.o.dealt')));
  if (m.s.phase === 'dealer' && ph !== 'dealer') banner(E(t('v.o.dealerTurn', { p: nm(m.s.dealer) })));
  A.save(); render(); stepO();
}
function roundOverO() {
  const m = cur(), s = m.s, r = s.result;
  if (m.counted !== m.k) {
    m.counted = m.k;
    for (let p = 0; p < 4; p++) m.scores[p] += r.pay[p];
    m.hist.push({ dealer: s.dealer, pay: r.pay.slice() });
    D.hands = (D.hands || 0) + 1;
    const mine = r.pay[0];
    A.sfx(mine > 0 ? 'win' : mine < 0 ? 'lose' : 'play');
    if (r.dsp === 'kuppin') banner(E(t('v.o.sp.kuppin')), 'wide'); else if (r.rows.some(x => x.sp === 'arashi')) banner(E(t('v.o.sp.arashi')), 'wide');
    A.save();
  }
  render();
}
function nextO() {
  const m = cur();
  if (m.k + 1 >= m.rounds) { finishMatch(); return; }
  m.k++;
  const per = Math.max(1, Math.round(m.rounds / 4));
  if (m.k % per === 0) { m.dealer = (m.dealer + 1) % 4; dealO(); banner(E(t('v.o.newDealer', { p: nm(m.dealer) })), 'wide'); return; }
  dealO();
}

/* ---------------- coach / hint ---------------- */
async function coachThink() {
  const m = cur(); if (!m || m.g === 'oicho' || m.s.turn !== 0 || m.s.phase === 'over' || m.s.phase === 'sage') return;
  const key = gen + ':' + m.s.log.length; if (coachBest && coachBest.key === key) return;
  coachBest = { key, a: null };
  const r = await think(m.s, 6);
  if (!coachBest || coachBest.key !== key) return;
  coachBest.a = r.action; renderSide();
}
async function hint() {
  const m = cur(); if (!m || m.over || busy) { toast(t('hint.none')); return; }
  const s = m.s;
  if (m.g === 'oicho') {
    if (O.who(s) !== 0 || s.phase === 'over') { toast(t('hint.none')); return; }
    const r = await think(s, 3);
    if (s.phase === 'bet') { toast(t('v.o.hintBet', { pile: t('v.o.pile' + r.action.pile), n: r.action.bet })); return; }
    toast(t('v.o.hint', { a: t(r.action === 'draw' ? 'v.o.draw' : 'v.o.stand') })); return;
  }
  if (s.turn !== 0 || s.phase === 'over') { toast(t('hint.none')); return; }
  const r = await think(s, 8);
  if (typeof r.action === 'number') { hintId = r.action; render(); toast(t('coach.best', { c: A.cardName(r.action) })); }
  else toast(t('coach.best', { c: t(r.action === 'sage' ? 'v.h.sage' : 'koi.stop') }));
}

/* ---------------- render ---------------- */
function cardEl(id, cls, extra) { return `<div class="hf ${cls || ''}" data-id="${id}" ${extra || ''} title="${E(A.cardName(id))}">${C.face(id)}</div>`; }
const backs = (n, cls) => Array.from({ length: n }, () => `<div class="hf back ${cls || ''}"></div>`).join('');
function hotOf(g, caps, o) {
  const ids = g === 'hachi' ? V.dekiyaku(caps).map(y => y.id) : V.hanaYaku(caps, o).map(y => y.id);
  return { hikari: ids.some(i => /goko|shiko|sugawara|matsukiri/.test(i)), tane: ids.some(i => /inoshikacho|hanami|tsukimi/.test(i)), tan: ids.some(i => /tan|kusa/.test(i)), kasu: ids.includes('ameshima') };
}
function capsHtml(g, caps, o) {
  const grp = { hikari: [], tane: [], tan: [], kasu: [] };
  caps.slice().sort((a, b) => a - b).forEach(c => grp[HF.CARDS[c].type].push(c));
  const hot = hotOf(g, caps, o);
  return ['hikari', 'tane', 'tan', 'kasu'].map(k => `<div class="cap-grp ${k} ${hot[k] ? 'yk' : ''}"><b title="${E(t('k.' + k))}"><span>${E(t('k.' + k))}</span><em>${grp[k].length}</em></b><div class="stack">${grp[k].map(c => cardEl(c)).join('')}</div></div>`).join('');
}
let lastKey = '';
function newIds(s) {
  // the cards of the last move get a small "pop"
  const e = s.log && s.log[s.log.length - 1]; if (!e) return new Set();
  return new Set([e.card, ...(e.got || [])].filter(x => x != null));
}
function fitV() {
  const tb = $('#tableV'); if (!tb || tb.hidden) return;
  const R = tb.style, pc = A.isPC();
  const m = cur();
  if (m && m.g === 'oicho') {
    // a pile holds up to three cards side by side (the third one tilted)
    // PC: the height decides — the flow bar, the 親's row (cards at 0.8), one row of piles (cards + value + the bettor / result line)
    // and the controls must all fit; then shrink until nothing overlaps (the controls never cover a pile)
    if (pc) {
      const w = (tb.clientWidth - 80) / 4 - 20, h = tb.clientHeight;
      let cw = Math.floor(Math.max(40, Math.min(w / 3.3, (h - 250) / (1.656 * 1.8), 140)));
      const put = c => R.setProperty('--ow', c + 'px'); put(cw);
      const bad = () => { const pl = tb.querySelector('.o-piles'), ct = tb.querySelector('.o-ctl'); if (tb.scrollHeight > tb.clientHeight + 1) return true;
        if (!pl || !ct) return false; const a = [...pl.children].reduce((b, x) => Math.max(b, x.getBoundingClientRect().bottom), 0); return a > ct.getBoundingClientRect().top + 1; };
      for (let i = 0; i < 14 && bad() && cw > 30; i++) { cw = Math.floor(cw * .94); put(cw); }
    } else if (innerWidth > innerHeight * 1.3 && innerHeight < 560) {   // phone landscape: 4 piles in a row, everything in one screen
      let cw = Math.floor(Math.min((tb.clientWidth - 40) / 4 / 3.4, (innerHeight - 120) / (1.656 * 1.8), 64));
      const put = c => R.setProperty('--ow', c + 'px'); put(cw);
      for (let i = 0; i < 16 && cw > 22 && (tb.scrollHeight > tb.clientHeight + 1 || tb.scrollWidth > tb.clientWidth + 1); i++) { cw = Math.floor(cw * .94); put(cw); }
    }
    else R.setProperty('--ow', Math.floor(Math.max(36, Math.min(((innerWidth - 44) / 2 - 16) / 3.3, 70))) + 'px');
    return;
  }
  if (pc) {
    // heights: the rivals' row (name + caps label + small cards), the field (rows of cards), my row (name + hand)
    const TW = tb.clientWidth - 40, TH = tb.clientHeight - 32, K = 0.6, HB = 1.1, G = 10, R1 = 1.656;
    let best = { cw: 0, per: 8 };
    for (let per = 6; per <= 12; per++) {
      const rows = Math.ceil(12 / per);
      const wField = (TW - 40 - per * G) / (per + 1.3);
      const wOpp = (TW / 2 - 200) / ((1 + 6 * .38) + 4 * 1.6) / K;   // the plate (≈170px) sits beside the backs and captures
      const wHand2 = (TW - 200 - 6 * 8 - 40) / (7 * HB + 4 * K * 1.8);
      const hcw = (TH - 96 - (rows - 1) * G) / R1 / (K + rows + HB);
      const cw = Math.min(wField, wHand2, wOpp, hcw, 170);
      if (cw > best.cw + .5) best = { cw, per };
    }
    let cw = Math.floor(best.cw);
    const put = c => { R.setProperty('--cw', c + 'px'); R.setProperty('--kw', Math.floor(c * K) + 'px'); R.setProperty('--hw', Math.floor(c * HB) + 'px'); };
    R.setProperty('--fcols', best.per); put(cw);
    const over = () => { const f = tb.querySelector('.field'), mid = tb.querySelector('.mid'); return tb.scrollHeight > tb.clientHeight + 1 || tb.scrollWidth > tb.clientWidth + 1 || (mid && mid.scrollHeight > mid.clientHeight + 1) || (f && f.scrollWidth > f.clientWidth + 1); };
    for (let i = 0; i < 12 && over(); i++) { cw = Math.floor(cw * .95); put(cw); }
  } else {
    // phone landscape (844×390): the rivals sit side by side and the cards are sized from the height, so the field and your hand
    // fit under the status strip in one screen
    const land = innerWidth > innerHeight * 1.3 && innerHeight < 560;
    let cw = land ? Math.floor(Math.min((innerHeight - 100) / (1.656 * 2.4), (tb.clientWidth - 40) / 9, 72))
      : Math.max(36, Math.floor(Math.min((innerWidth - 36) / 7.6, 66)));
    const put = c => { R.setProperty('--cw', c + 'px'); R.setProperty('--kw', Math.floor(c * .56) + 'px'); R.setProperty('--hw', c + 'px'); };
    put(cw);
    // landscape: the table is one screen high — shrink until nothing overflows it
    if (land) for (let i = 0; i < 16 && cw > 22 && (tb.scrollHeight > tb.clientHeight + 1 || tb.scrollWidth > tb.clientWidth + 1); i++) { cw = Math.floor(cw * .94); put(cw); }
  }
}
function render() {
  const on = active();
  const tb = $('#tableV'), kk = $('#table');
  document.documentElement.classList.toggle('hf-var', on);
  if (!on) { if (tb) tb.hidden = true; if (kk) kk.hidden = false; return false; }
  tb.hidden = false; kk.hidden = true;
  const m = cur();
  if (!m) { tb.innerHTML = ''; renderSide(); return true; }
  const snap = flipSnap(tb);
  if (m.g === 'oicho') renderO(m); else render3(m);
  fitV();
  flipPlay(tb, snap, m);
  renderSide();
  return true;
}
// moving cards (FLIP): a card that was on the table glides from where it was (hand → field → captures);
// a card that appears face up comes from the pack, or from the hand of the player who played it. Only when something moved —
// one short Web Animation per card, nothing runs while the table waits.
function flipSnap(tb) {
  const at = new Map(), src = {};
  tb.querySelectorAll('.hf[data-id]').forEach(e => { const r = e.getBoundingClientRect(); if (r.width) at.set(e.dataset.id, r); });
  const d = tb.querySelector('.deck .hf, .o-deck .hf'); if (d) src.deck = d.getBoundingClientRect();
  tb.querySelectorAll('.v-opp').forEach(o => { const h = o.querySelector('.opp-hand'); if (h) src['p' + o.dataset.p] = h.getBoundingClientRect(); });
  return { at, src };
}
function flipPlay(tb, snap, m) {
  if (!snap.at.size && !snap.src.deck) return;
  const e = m.s.log && m.s.log[m.s.log.length - 1];
  tb.querySelectorAll('.hf[data-id]').forEach(el => {
    const r = el.getBoundingClientRect(); if (!r.width) return;
    let o = snap.at.get(el.dataset.id);
    if (!o && e && +el.dataset.id === e.card) o = e.kind === 'draw' ? snap.src.deck : snap.src['p' + e.p];
    if (!o && m.g === 'oicho') o = snap.src.deck;
    if (!o) return;
    const dx = o.left - r.left, dy = o.top - r.top, sc = o.width / r.width;
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2 && Math.abs(sc - 1) < .02) return;
    el.classList.remove('pop');
    el.animate([{ transform: `translate(${dx}px,${dy}px) scale(${sc})`, transformOrigin: '0 0', zIndex: 30 }, { transform: 'none', transformOrigin: '0 0', zIndex: 30 }],
      { duration: 380, easing: 'cubic-bezier(.3,.7,.2,1)' });
  });
}
// a player's name plate (like ハーツ・掼蛋): a round badge, the name with the role, the card points
const AVC = ['#3d7a5c', '#8a4a6e', '#4a6a9e'];
function plate(m, p) {
  const s = m.s, turn = s.turn === p && s.phase !== 'over';
  return `<div class="v-who"><span class="v-plate ${turn ? 'turn' : ''}"><i class="av" style="background:${AVC[p]}">${p === 0 ? E(t('you')).slice(0, 1) : p}</i><span class="pn">${E(nm(p))}<small>${E(ROLE3(m, p))}${s.sage && s.sage.p === p ? ' ・ ' + E(t('v.h.sage')) : ''}</small></span><b>${E(t('v.cardPtsN', { n: V.sumPts(s.caps[p]) }))}</b></span></div>`;
}
function render3(m) {
  const s = m.s, g = m.g, my = s.turn === 0 && !busy;
  const fresh = newIds(s);
  const canPlay = my && s.phase === 'play';
  const pickable = new Set((s.phase === 'pickPlay' || s.phase === 'pickDraw') && s.turn === 0 ? V.actions(s) : []);
  const opp = p => `<div class="v-opp ${s.turn === p && s.phase !== 'over' ? 'turn' : ''}" data-p="${p}">${plate(m, p)}` +
    `<div class="v-oppb"><div class="hand opp-hand">${backs(s.hands[p].length)}</div><div class="caps">${capsHtml(g, s.caps[p], s.o)}</div></div></div>`;
  const pend = s.pending != null && (s.phase === 'pickPlay' || s.phase === 'pickDraw') ? cardEl(s.pending, 'sel') : '';
  $('#tableV').innerHTML = `<div class="tstrip" id="vstrip">${E(status())}</div><div class="v3">
    <div class="v-opps">${opp(2)}${opp(1)}</div>
    <div class="mid"><div class="deck"><div class="hf back"></div><span>${s.deck.length}</span></div>
      <div class="field" style="${A.isPC() ? `grid-template-columns:repeat(${Math.max(1, Math.min(+getComputedStyle($('#tableV')).getPropertyValue('--fcols') || 8, s.field.length))},var(--cw))` : ''}">${s.field.map(c => cardEl(c, (pickable.has(c) ? 'pickable ' : '') + (fresh.has(c) ? 'pop' : ''))).join('')}</div>
      <div class="drawn">${pend}</div>
      ${fieldOn(m) ? `<div class="v-fieldtag ${s.mult > 1 ? 'hot' : ''}">${E(fieldName(s))}</div>` : ''}</div>
    <div class="row me ${s.turn === 0 && s.phase !== 'over' ? 'turn' : ''}"><div class="v-mine">${plate(m, 0)}
      <div class="hand my-hand">${s.hands[0].map(c => cardEl(c, (canPlay ? 'can ' : '') + (s.field.some(f => HF.month(f) === HF.month(c)) ? '' : 'dead ') + (hintId === c ? 'hint' : ''))).join('')}</div></div>
      <div class="caps">${capsHtml(g, s.caps[0], s.o)}</div></div>
  </div><div class="banner" id="vbanner"></div>`;
}
function status() {
  const m = cur(); if (!m) return '';
  const s = m.s;
  if (m.g === 'oicho') {
    if (s.phase === 'over') return t('v.o.st.over');
    const who = O.who(s);
    if (who !== 0) return t('v.o.st.wait', { p: nm(who) });
    return t(s.phase === 'bet' ? 'v.o.st.bet' : s.phase === 'draw' ? 'v.o.st.draw' : 'v.o.st.dealer');
  }
  if (s.phase === 'over') return '';
  if (s.turn !== 0 || busy) return t('v.st.cpu', { p: nm(s.turn) });
  if (s.phase === 'play') return t('ph.play');
  if (s.phase === 'pickPlay' || s.phase === 'pickDraw') return t('ph.pick');
  if (s.phase === 'sage') return t('v.h.sageH');
  return '';
}
// おいちょかぶの卓: the 親 on top, the four 場札 in a row, then the controls
const STONE = '<svg viewBox="0 0 20 20" class="stone"><circle cx="10" cy="10" r="8.2"/></svg>';
const stones = n => `<span class="stones">${Array.from({ length: Math.min(n, 10) }, () => STONE).join('')}</span>`;
function renderO(m) {
  const s = m.s, hid = new Set(O.hidden(s, 0)), over = s.phase === 'over';
  const steps = ['bet', 'deal', 'draw', 'dealer', 'over'];
  const stepNow = s.phase === 'bet' ? 0 : s.phase === 'draw' ? 2 : s.phase === 'dealer' ? 3 : 4;
  const flow = `<ol class="o-flow">${steps.map((k, i) => `<li class="${i < stepNow ? 'done' : i === stepNow ? 'now' : ''}">${E(t('v.o.step.' + k))}</li>`).join('')}</ol>`;
  const nb = c => `data-n="${O.num(c) % 10}"`;   // October (maple) counts 0
  const cardsO = (cards, mine) => cards.map((c, i) => hid.has(c) ? `<div class="hf back"></div>` : cardEl(c, (mine && i === 1 && !over ? 'secret ' : '') + (i === 2 ? 'third ' : ''), nb(c))).join('');
  const valTag = (cards, dealer, show) => { if (!show) return ''; const sp = O.special(cards, dealer, s.o); return `<span class="o-val ${sp ? 'sp' : ''}">${E(sp ? t('v.o.sp.' + sp) : t('v.o.n' + O.val(cards)))}</span>`; };
  const dealerSees = s.dealer === 0 || s.phase === 'dealer' || over;
  const res = over ? s.result : null;
  const piles = s.piles.map((p, i) => {
    const mine = p.by === 0, seeAll = over || mine || p.cards.length < 2 || p.by < 0;
    const row = res && res.rows.find(x => x.pile === i);
    const cls = ['o-pile', mine ? 'mine' : '', p.by < 0 && s.phase !== 'bet' ? 'empty' : '', s.phase === 'draw' && s.cur === i ? 'now' : '', s.phase === 'bet' && O.who(s) === 0 && p.by < 0 ? 'pick' : '', row ? (row.k > 0 ? 'win' : row.k < 0 ? 'lose' : 'tie') : ''].join(' ');
    const who = p.by >= 0 ? `<span class="o-by">${E(nm(p.by))}${stones(p.bet)}<b>${p.bet}</b></span>` : `<span class="o-by none">${E(t(s.phase === 'bet' ? 'v.o.free' : 'v.o.akiya'))}</span>`;
    const outcome = row ? `<span class="o-out">${E(t(row.k > 0 ? 'v.o.win' : row.k < 0 ? 'v.o.lose' : 'v.o.tie'))}${row.amt ? ' ' + (row.amt > 0 ? '+' : '−') + Math.abs(row.amt) : ''}</span>` : '';
    return `<button type="button" class="${cls}" data-pile="${i}"><span class="o-name">${E(t('v.o.pile' + i))}</span><div class="o-cards">${cardsO(p.cards, mine)}</div>${valTag(p.cards, false, seeAll && p.cards.length >= 2)}<span class="o-foot">${who}${outcome}</span></button>`;
  }).join('');
  const dCards = s.dcards.map((c, i) => hid.has(c) ? '<div class="hf back"></div>' : cardEl(c, (s.dealer === 0 && i === 0 && !over && s.phase !== 'dealer' ? 'secret ' : '') + (i === 2 ? 'third' : ''), nb(c))).join('');
  let ctl = '';
  const who = O.who(s);
  if (s.phase === 'bet' && who === 0) {
    ctl = `<div class="o-ctl"><span>${E(t('v.o.betQ'))}</span><div class="seg o-amt">${Array.from({ length: s.o.maxBet }, (_, i) => i + 1).map(n => `<button type="button" data-amt="${n}" class="${pendingBet === n ? 'on' : ''}">${n}</button>`).join('')}</div></div>`;
  } else if ((s.phase === 'draw' || s.phase === 'dealer') && who === 0) {
    const cards = s.phase === 'draw' ? s.piles[s.cur].cards : s.dcards;
    ctl = `<div class="o-ctl"><span>${E(t('v.o.drawQ', { v: t('v.o.n' + O.val(cards)) }))}</span><button type="button" class="mbtn" data-o="stand">${E(t('v.o.stand'))}</button><button type="button" class="mbtn go" data-o="draw">${E(t('v.o.draw'))}</button></div>`;
  } else if (over) {
    const mine = res.pay[0];
    ctl = `<div class="o-ctl"><span class="o-sum ${mine > 0 ? 'up' : mine < 0 ? 'dn' : ''}">${E(t('v.o.sum', { x: (mine > 0 ? '+' : mine < 0 ? '−' : '±') + Math.abs(mine) }))}</span><button type="button" class="mbtn go" data-o="next">${E(t(m.k + 1 >= m.rounds ? 'match.h' : 'v.o.next'))}</button></div>`;
  } else ctl = `<div class="o-ctl"><span class="muted">${E(status())}</span></div>`;
  $('#tableV').innerHTML = `<div class="tstrip" id="vstrip">${E(status())}</div><div class="vo">${flow}
    <div class="o-dealer ${s.phase === 'dealer' ? 'now' : ''}"><span class="o-name">${E(t('oya'))}：${E(nm(s.dealer))}</span><div class="o-cards">${dCards}</div>${valTag(s.dcards, true, dealerSees && s.dcards.length >= 2 && (s.dealer === 0 || s.phase === 'dealer' || over))}<span class="o-deck"><div class="hf back"></div>${s.deck.length}</span></div>
    <div class="o-piles">${piles}</div>${ctl}</div><div class="banner" id="vbanner"></div>`;
}
function renderSide() {
  const m = cur(), HB = A.hb();
  const n = m ? m.scores.length : 3;
  if (HB && HB.info) {
    if (!m) HB.info.innerHTML = '';
    else if (m.g === 'oicho') HB.info.innerHTML = `<span class="hb-chip">${E(t('v.o.roundOf', { n: m.k + 1, m: m.rounds }))}</span><span class="hb-chip">${E(t('oya'))}: <b>${E(nm(m.s.dealer))}</b></span><span class="hb-chip">${E(t('you'))} <b>${E(money('oicho', m.scores[0], true))}</b></span><span class="hb-chip">AI <b>Lv.${m.lv}</b></span>`;
    else HB.info.innerHTML = `<span class="hb-chip">${E(t('monthOf', { n: m.k + 1, m: m.months }))}</span>${fieldOn(m) ? `<span class="hb-chip">${E(t('v.f'))}: <b>${E(fieldName(m.s))}</b></span>` : ''}<span class="hb-chip">${E(t('you'))} <b>${E(money(m.g, m.scores[0], true))}</b></span><span class="hb-chip">AI <b>Lv.${m.lv}</b></span>`;
  }
  const head = m ? (m.g === 'oicho' ? t('v.o.roundOf', { n: m.k + 1, m: m.rounds }) : t('monthOf', { n: m.k + 1, m: m.months })) : '';
  const role = p => m.g === 'oicho' ? (p === m.s.dealer ? t('oya') : t('ko')) : ROLE3(m, p);
  const turnP = m ? (m.g === 'oicho' ? O.who(m.s) : m.s.phase === 'over' ? -1 : m.s.turn) : -1;
  $('#players').innerHTML = `<h3><span>${E(m ? t('g.' + m.g) + ' ・ ' + head : '')}</span><span>${m ? 'Lv.' + m.lv : ''}</span></h3>` +
    (m ? [...Array(n).keys()].map(p => `<div class="pl ${turnP === p ? 'turn' : ''}"><span>${E(nm(p))}<span class="tag">${E(role(p))}</span></span><b>${E(money(m.g, m.scores[p], true))}</b></div>`).join('') : '') +
    `<div class="status">${E(status())}</div>`;
  renderCoach(m);
  // log
  if (!m) { $('#logBox').innerHTML = `<h3>${E(t('log.h'))}</h3>`; }
  else {
    let L = [];
    if (m.g === 'oicho') L = m.s.log.map(e => e.kind === 'bet' ? t('v.o.log.bet', { p: nm(e.p), pile: t('v.o.pile' + e.pile), n: e.bet }) : t(e.kind === 'draw' ? 'v.o.log.draw' : 'v.o.log.stand', { p: nm(e.p) }) + (e.forced ? t('v.o.log.forced') : ''));
    else L = m.s.log.slice(-40).map(e => e.kind === 'sage' ? t('v.log.sage', { p: nm(e.p) }) : e.kind === 'deki' ? t('v.log.deki', { p: nm(e.p), y: e.ids.map(i => t('v.y.' + i)).join('・') }) : (e.got && e.got.length ? t('log.take', { p: nm(e.p), c: A.cardName(e.card), t: e.got.map(A.cardName).join('・') }) : t(e.kind === 'draw' ? 'log.draw' : 'log.play', { p: nm(e.p), c: A.cardName(e.card) })));
    $('#logBox').innerHTML = `<h3>${E(t('log.h'))}</h3><ol>${L.map(x => `<li>${E(x)}</li>`).join('')}</ol>`;
    const ol = $('#logBox ol'); if (ol) ol.scrollTop = ol.scrollHeight;
  }
  const rb = $('#btnResign'); if (rb) rb.disabled = !(m && !m.over);
  const tb = $('#tstrip'); if (tb) tb.textContent = '';
}
// coach: your card points against 88, the 役 that are close (you / the others), the recommended move
function nearOf(g, s, p) {
  const sets = g === 'hachi' ? [['shiko', V.LIGHTS.filter(c => c !== 40), 4], ['akatan', V.AKA, 3], ['aotan', V.AO, 3], ['nanatan', V.TANS9, 7]]
    : [['shiko', V.LIGHTS.filter(c => c !== 40), 4], ['akatan', V.AKA, 3], ['aotan', V.AO, 3], ['rokutan', V.TANS9, 6], ['sugawara', V.SUGA, 3], ['matsukiri', V.MKB, 3], ['inoshikacho', V.ISC, 3], ['hanami', [8, 32], 2], ['tsukimi', [28, 32], 2], ['kusa', V.KUSA, 3]];
  const dead = new Set([0, 1, 2].filter(q => q !== p).flatMap(q => s.caps[q]));
  const out = [];
  for (const [id, cards, need] of sets) {
    const have = cards.filter(c => s.caps[p].includes(c)).length, free = cards.filter(c => !dead.has(c)).length;
    const done = (g === 'hachi' ? V.dekiyaku(s.caps[p]) : V.hanaYaku(s.caps[p], s.o)).some(y => y.id === id || (id === 'rokutan' && y.id === 'nanatan'));
    if (!done && have >= 1 && have < need && need - have <= 3 && free >= need) out.push({ id, n: need - have });
  }
  return out.sort((a, b) => a.n - b.n);
}
function renderCoach(m) {
  const el = $('#coachBox');
  const head = `<h3><span>${E(t('coach.h'))}</span><button type="button" class="sw ${set.coach ? 'on' : ''}" id="coachSw" aria-label="coach"></button></h3>`;
  if (!set.coach) { el.innerHTML = head + `<p class="muted">${E(t('coach.off'))}</p>`; return; }
  if (!m) { el.innerHTML = head; return; }
  const s = m.s;
  if (m.g === 'oicho') {
    const tips = [];
    const who = O.who(s);
    if (s.phase === 'bet' && who === 0) tips.push(t('v.o.c.bet'));
    else if (s.phase === 'draw' && who === 0) { const v = O.val(s.piles[s.cur].cards); tips.push(t(O.special(s.piles[s.cur].cards, false, s.o) ? 'v.o.c.shippin' : v >= 6 ? 'v.o.c.high' : 'v.o.c.low')); }
    else if (s.phase === 'dealer' && who === 0) tips.push(t('v.o.c.dealer'));
    else tips.push(t(s.dealer === 0 ? 'v.o.c.youDeal' : 'v.o.c.flow'));
    el.innerHTML = head + `<div class="v-tips">${tips.map(x => `<p>${E(x)}</p>`).join('')}</div>`;
    return;
  }
  const best = s.turn === 0 && coachBest && coachBest.key === gen + ':' + s.log.length && typeof coachBest.a === 'number' ? `<div class="best">${E(t('coach.best', { c: A.cardName(coachBest.a) }))}</div>` : '';
  const mine = nearOf(m.g, s, 0), opp = [1, 2].flatMap(p => nearOf(m.g, s, p).filter(x => x.n === 1).map(x => Object.assign({ p }, x)));
  const pts = V.sumPts(s.caps[0]);
  el.innerHTML = head + best + `<div class="cols"><div class="prog"><b>${E(t('coach.mine'))}</b><div class="it"><span>${E(t('v.cardPts'))}</span><em>${pts} / 88</em></div>` +
    (mine.length ? mine.slice(0, 2).map(x => `<div class="it"><span>${E(t('v.y.' + x.id))}</span><em>${E(t('coach.near', { n: x.n }))}</em></div>`).join('') : `<div class="it none">${E(t('coach.none'))}</div>`) + '</div>' +
    `<div class="prog"><b>${E(t('v.c.others'))}</b>` + (opp.length ? opp.slice(0, 3).map(x => `<div class="it"><span>${E(nm(x.p) + '：' + t('v.y.' + x.id))}</span><em>${E(t('coach.near', { n: 1 }))}</em></div>`).join('') : `<div class="it none">${E(t('v.c.calm'))}</div>`) + '</div></div>';
}

/* ---------------- input ---------------- */
$('#tableV').addEventListener('click', e => {
  const m = cur(); if (!m || busy || !active()) return;
  const s = m.s;
  if (m.g === 'oicho') {
    const amt = e.target.closest('[data-amt]'); if (amt) { pendingBet = +amt.dataset.amt; render(); return; }
    const ob = e.target.closest('[data-o]');
    if (ob) { const a = ob.dataset.o; if (a === 'next') { nextO(); return; } if (O.who(s) === 0 && (s.phase === 'draw' || s.phase === 'dealer')) actO(a); return; }
    const pl = e.target.closest('[data-pile]');
    if (pl && s.phase === 'bet' && O.who(s) === 0 && s.piles[+pl.dataset.pile].by < 0) actO({ pile: +pl.dataset.pile, bet: Math.min(pendingBet, s.o.maxBet) });
    return;
  }
  const c = e.target.closest('.hf[data-id]'); if (!c || s.turn !== 0) return;
  const id = +c.dataset.id;
  if (s.phase === 'play' && c.closest('.my-hand')) { act(id); return; }
  if ((s.phase === 'pickPlay' || s.phase === 'pickDraw') && c.closest('.field') && V.actions(s).includes(id)) act(id);
});
$('#tableV').addEventListener('mouseover', e => {
  const c = e.target.closest('.my-hand .hf'); $$('#tableV .field .hf').forEach(f => f.classList.toggle('match', !!c && HF.month(+f.dataset.id) === HF.month(+c.dataset.id)));
});
$('#coachBox').addEventListener('click', e => { if (active() && e.target.closest('#coachSw')) { e.stopImmediatePropagation(); set.coach = set.coach ? 0 : 1; A.save(); renderSide(); if (set.coach) coachThink(); } }, true);
addEventListener('resize', () => { if (active()) fitV(); });

/* ---------------- new-game dialog pieces (used by app.js) ---------------- */
const OPTS = {
  hachi: [['months', [12, 6, 3], v => t('mo.' + v)], ['field', ['std', 'off'], v => t('v.o_field.' + v)], ['carry', [true, false], v => t(v ? 'on' : 'off')],
    ['teyaku', [true, false], v => t(v ? 'on' : 'off')], ['teySum', [false, true], v => t(v ? 'v.o_tey.sum' : 'v.o_tey.high')], ['sage', [true, false], v => t(v ? 'on' : 'off')],
    ['sagePen', ['nintendo', 'bga'], v => t('v.o_pen.' + v)], ['toku', [true, false], v => t(v ? 'on' : 'off')]],
  hana: [['months', [12, 6, 3], v => t('mo.' + v)], ['field', ['off', 'on'], v => t('v.o_hfield.' + v)], ['ameshima', ['yaku', 'nagashi'], v => t('v.o_ame.' + v)],
    ['fuke', [false, true], v => t(v ? 'on' : 'off')], ['kasuHand', [false, true], v => t(v ? 'on' : 'off')]],
  oicho: [['rounds', [12, 8, 4], v => t('v.o_rounds', { n: v })], ['tie', ['draw', 'dealer'], v => t('v.o_tie.' + v)], ['special', [true, false], v => t(v ? 'on' : 'off')],
    ['shippin', ['any', 'order'], v => t('v.o_ship.' + v)], ['maxBet', [3, 5], v => t('v.o_max', { n: v })]],
};
const segV = (k, vals, lab, cur) => `<div class="seg" data-vo="${k}">` + vals.map(v => `<button type="button" data-v='${JSON.stringify(v)}' class="${JSON.stringify(v) === JSON.stringify(cur) ? 'on' : ''}">${E(lab(v))}</button>`).join('') + '</div>';
const dOpts = d => V.opts(d.game, (d.vopts || {})[d.game]);
window.HFVApp = {
  GAMES, LVMAX, OPTS, active, render, start, step, hint, resign, think,
  halt() { gen++; busy = false; },
  // new-game dialog: the game tab (AI level + length) and the rule tab (each rule difference) for the picked rule
  gameOpts(d) {
    const g = d.game, lv = Math.min(LVMAX[g], (d.vlv || {})[g] || set.vlv[g] || 1), o = dOpts(d), len = OPTS[g][0];
    return `<div class="opt"><label>${E(t('o.level'))}</label><div class="lv"><input type="range" min="1" max="${LVMAX[g]}" value="${lv}" id="ngVLv"><b id="ngVLvB">Lv.${lv}</b></div></div>` +
      `<div class="opt"><label>${E(t(g === 'oicho' ? 'o.v.rounds' : 'o.months'))}</label>${segV(len[0], len[1], len[2], o[len[0]])}</div>`;
  },
  ruleOpts(d) {
    const g = d.game, o = dOpts(d);
    return OPTS[g].slice(1).map(([k, vals, lab]) => `<div class="opt"><label>${E(t('o.v.' + (g === 'hana' && k === 'field' ? 'hfield' : k)))}</label>${segV(k, vals, lab, o[k])}</div>`).join('') +
      `<p class="v-std"><button type="button" class="mbtn" data-vstd="1">${E(t('v.std'))}</button></p>`;
  },
  dialogClick(e, d) {
    const g = d.game; d.vopts = d.vopts || {}; d.vlv = d.vlv || {};
    if (e.target.closest('[data-vstd]')) { d.vopts[g] = {}; return true; }
    const b = e.target.closest('.seg[data-vo] button'); if (!b) return false;
    const k = b.closest('[data-vo]').dataset.vo; d.vopts[g] = Object.assign({}, d.vopts[g], { [k]: JSON.parse(b.dataset.v) });
    return true;
  },
  resume() { if (!active()) return; const m = cur(); render(); if (m && !m.over && m.s) { gen++; if (m.g === 'oicho') { if (m.s.phase === 'over') roundOverO(); else stepO(); } else if (m.s.phase !== 'over') step(); else if (m.counted === m.k) nextHand(); else handOver(); } },
  hasMatch: g => !!(D.mv[g] && !D.mv[g].over),
  relang() { if (active()) render(); },
};
// take over the table when a rule other than こいこい was being played
if (active()) { if (!cur()) start(); else HFVApp.resume(); A.render(); }
})();
