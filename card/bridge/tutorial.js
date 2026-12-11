/* コントラクトブリッジ — the play-along tutorial (bridge/tutorial.js)
   The same spotlight + bubble as the hearts / guandan / poker tutorials, guided by Jesterkit (ジョーカニャ, the jester cat of
   the Atlas' Atlamo, images/atlas/av/joker-0.webp), in four chapters:
     1. what the game is — partners, the hand, tricks, following suit, trumps, the contract, counting points;
     2. the auction on the real table: you open 1♠ with the bidding box, partner raises, you bid the game 4♠;
     3. the play: the opening lead, dummy goes face up, you play dummy's ♥A, draw trumps, cross with ♠K and take a club
        finesse — after every computer card the game stops and the bubble says what happened and why; only the glowing card
        or call is accepted. Then the rest runs by itself (4♠ made: 10 tricks, checked by tools/tut-deal.js);
     4. the score, the bidding help, the lessons / puzzles / rules.
   Texts: tu.<id>.t / tu.<id>.b (HTML: <b> / <br> only). Your saved game comes back afterwards. */
(function () {
'use strict';
const A = window.BrApp, BR = window.BR, AI = window.BAI, $ = s => document.querySelector(s);
const esc = s => A.esc(s), C = BR.C, CS = BR.CS;
// seats: 0 South (you) 1 West 2 North (partner) 3 East. Dealer South.
const HANDS = ['AQJ94.72.A5.AQ63', '87.QJT9.KQJ4.JT8', 'KT62.A5.9873.742', '53.K8643.T62.K95'];
const CALLS = { 1: ['P', 'P', 'P'], 2: ['2S', 'P'], 3: ['P', 'P'] };
const PLAYS = { 1: CS('QH 7S 8S 4D 8C'), 3: CS('3H 3S 5S 2D 5C') };
let cp = [0, 0, 0, 0], pp = [0, 0, 0, 0];
const T = (k, v) => A.t(k, v);
const always = () => true;
const aucN = n => S => S.phase === 'auction' && S.calls.length === n;
const myCall = n => S => S.phase === 'auction' && S.turn === 0 && S.calls.length === n;
const logN = n => S => S.phase === 'play' && S.log.length === n && !A.U.trickShow;
const myPlay = (n, seat) => S => S.phase === 'play' && S.turn === seat && S.log.length === n && !A.U.trickShow;
const playing = S => S.phase === 'play';
const ended = S => S.phase === 'end' && !!A.U.res;
const CARD = (s, seat) => CS(s).map(id => (seat === 2 ? '.br-seat.s2 ' : '#brHand ') + `.cd[data-c="${id}"]`).join(', ');
const SEAT = s => s === 0 ? '.br-me .plate' : `.br-seat.s${s} .plate`;
const TRICK = '.htr', AUC = '.br-auc', BOX = '.bbox', NH = '.br-hand.n', CHIP = '.br-chip';
/* the steps. k: info (read, then Next) · call (make this call) · play (play this card) · auto (the rest runs by itself). */
const STEPS = [
  // 1. the game
  { id: 'hello', k: 'info', when: always, center: true, ch: 1 },
  { id: 'seats', k: 'info', when: always, at: [SEAT(0), SEAT(2)], see: [SEAT(1), SEAT(3)], ch: 1 },
  { id: 'hand', k: 'info', when: always, at: ['#brHand'], ch: 1 },
  { id: 'trick', k: 'info', when: always, center: true, pics: 'trick', ch: 1 },
  { id: 'follow', k: 'info', when: always, center: true, pics: 'follow', ch: 1 },
  { id: 'trump', k: 'info', when: always, center: true, pics: 'trump', ch: 1 },
  { id: 'flow', k: 'info', when: always, center: true, pics: 'flow', ch: 1 },
  { id: 'hcp', k: 'info', when: always, at: ['#brHand'], pics: 'hcp', ch: 1 },
  // 2. the auction
  { id: 'box', k: 'info', when: myCall(0), at: [BOX], see: [AUC], ch: 2 },
  { id: 'open', k: 'call', call: '1S', when: myCall(0), at: [BOX], see: [AUC, '#brHand'], ch: 2 },
  { id: 'wpass', k: 'info', when: aucN(2), at: [AUC], see: [SEAT(1)], ch: 2 },
  { id: 'raise', k: 'info', when: aucN(3), at: [AUC, '.coach-card'], atP: [AUC], see: [SEAT(2)], ch: 2 },
  { id: 'game', k: 'call', call: '4S', when: myCall(4), at: [BOX], see: [AUC], ch: 2 },
  { id: 'contract', k: 'info', when: S => S.phase === 'play' && !S.log.length && S.turn === 1, at: [CHIP], atP: ['#mGame'], see: [SEAT(1), SEAT(2)], ch: 2 },
  // 3. the play
  { id: 'lead', k: 'info', when: logN(1), at: [TRICK, NH], see: [SEAT(1)], ch: 3 },
  { id: 'p1', k: 'play', ids: 'AH', seat: 2, when: myPlay(1, 2), at: [CARD('AH', 2)], see: [TRICK], ch: 3 },
  { id: 'p1b', k: 'play', ids: '2H', seat: 0, when: myPlay(3, 0), at: [CARD('2H', 0)], see: [TRICK], ch: 3 },
  { id: 'draw', k: 'info', when: logN(4), at: [NH, '#brHand'], see: [CHIP], ch: 3 },
  { id: 'p2', k: 'play', ids: '2S', seat: 2, when: myPlay(4, 2), at: [CARD('2S', 2)], ch: 3 },
  { id: 'p2b', k: 'play', ids: 'QS', seat: 0, when: myPlay(6, 0), at: [CARD('QS', 0), TRICK], ch: 3 },
  { id: 'p3', k: 'play', ids: 'AS', seat: 0, when: myPlay(8, 0), at: [CARD('AS', 0)], see: [TRICK], ch: 3 },
  { id: 'p3b', k: 'play', ids: '6S', seat: 2, when: myPlay(10, 2), at: [CARD('6S', 2)], see: [TRICK], ch: 3 },
  { id: 'gone', k: 'info', when: logN(12), at: [SEAT(1), SEAT(3)], see: [CHIP], ch: 3 },
  { id: 'entry', k: 'play', ids: '4S', seat: 0, when: myPlay(12, 0), at: [CARD('4S', 0), CARD('KS', 2)], ch: 3 },
  { id: 'p4b', k: 'play', ids: 'KS', seat: 2, when: myPlay(14, 2), at: [CARD('KS', 2)], see: [TRICK], ch: 3 },
  { id: 'fin', k: 'info', when: logN(16), center: true, pics: 'finesse', ch: 3 },
  { id: 'p5', k: 'play', ids: '2C', seat: 2, when: myPlay(16, 2), at: [CARD('2C', 2)], see: ['#brHand'], ch: 3 },
  { id: 'p5b', k: 'play', ids: 'QC', seat: 0, when: myPlay(18, 0), at: [CARD('QC', 0), TRICK], ch: 3 },
  { id: 'finOk', k: 'info', when: logN(20), at: [CHIP], atP: ['#mGame'], see: [SEAT(3)], ch: 3 },
  { id: 'fast', k: 'auto', when: playing, ch: 3 },
  // 4. after the board
  { id: 'made', k: 'info', when: ended, at: ['.hres'], ch: 4 },
  { id: 'score', k: 'info', when: ended, center: true, pics: 'score', ch: 4 },
  { id: 'help', k: 'info', when: ended, at: ['.coach-card', '#btnHint'], atP: ['.coach-card'], tab: 'coach', ch: 4 },
  // 5. your own calls: a response to partner's opening, and a 1NT opening (chosen from four, with the reason)
  { id: 'q1', k: 'quiz', when: ended, center: true, ch: 5, q: { dealer: 2, calls: ['1H', 'P'], hand: 'K73.Q84.J962.Q73', opts: ['P', '1S', '2H', '3H'], ans: '2H' } },
  { id: 'q2', k: 'quiz', when: ended, center: true, ch: 5, q: { dealer: 0, calls: [], hand: 'KQ4.A93.KJ82.Q73', opts: ['1C', '1D', '1N', '2N'], ans: '1N' } },
  { id: 'learn', k: 'info', when: ended, at: ['#btnLesson', '#btnPuzzle', '#btnRules'], ch: 5 },
  { id: 'end', k: 'info', when: ended, center: true, last: true, ch: 5 },
];
const CHAPS = [1, 2, 3, 4, 5];
let on = false, idx = 0, layer = null, box = null, mask = null, rings = null, tab0 = null;
function setup() {
  const G = BR.newGame({ mode: 'rubber' }); G.lvl = 1; G.tut = true; G.id = Date.now(); G.no = 1;
  const S = BR.newBoard(HANDS.map(BR.parseHand), 0, [false, false], 1);
  return { G, S };
}
function start() {
  STEPS.forEach(st => { if (st.k === 'quiz') { st.pick = null; st.solved = false; } });   // a second run on the same page starts the questions afresh
  on = true; idx = 0; cp = [0, 0, 0, 0]; pp = [0, 0, 0, 0];
  const of = $('#tutOffer'); if (of) of.remove();
  document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'));
  if (tab0 === null) tab0 = A.set.mTab || '';
  A.startTutorial(setup);
  show(); A.sched(A.loop, 400);
}
const cur = () => STEPS[idx];
const active = () => { const st = cur(); return !!(st && A.S && st.when(A.S)); };
function hold() { const st = cur(); return !!st && st.k === 'info' && active(); }
function auto() { const st = cur(); return !!st && st.k === 'auto' && active(); }
function want() { const st = cur(); if (!st || !active()) return null; if (st.k === 'play') return CS(st.ids); if (st.k === 'call') return [BR.parseCall(st.call)]; return null; }
const glow = c => { const st = cur(); return !!(st && st.k === 'play' && active() && CS(st.ids).includes(c)); };
function say(msg) {
  const e = box && box.querySelector('.tut-ng');
  if (e && layer.classList.contains('show')) { e.textContent = msg; e.hidden = false; place(); } else A.toast(msg);
  shake(); return false;
}
const ng = k => say(T(k));
function allow(a, ids) {
  const st = cur();
  if (!st || !active() || st.k === 'info' || st.k === 'auto') return ng(st && st.k === 'info' && active() ? 'tu.ngNext' : 'tu.watch');
  if (st.k === 'call') { if (a === 'call' && ids[0] === BR.parseCall(st.call)) return true; return ng('tu.wrongCall'); }
  const w = CS(st.ids);
  if (a === 'select') return w.includes(ids[0]) ? true : ng('tu.wrongCard');
  if (a === 'play' && ids.length === 1 && ids[0] === w[0]) return true;
  return ng('tu.wrongCard');
}
function after(a) { const st = cur(); if (!st || !on) return; if ((st.k === 'call' && a === 'call') || (st.k === 'play' && a === 'play')) { idx++; show(); } }
// the computer players' scripted calls and cards (the quick rules of thumb afterwards)
function callOf(seat) { const c = CALLS[seat][cp[seat]]; cp[seat]++; return c ? BR.parseCall(c) : BR.PASS; }
function cardOf(S, seat) {
  const c = PLAYS[seat] && PLAYS[seat][pp[seat]];
  if (c != null && BR.legal(S, seat).includes(c)) { pp[seat]++; return c; }
  return AI.heur(S, seat);
}
function next() {
  const st = cur(); if (!st) return;
  if (st.last) { try { localStorage.setItem(DONE, '1'); } catch (e) {} finish(); return; }
  A.sfx('take'); idx++; show();
  if (!A.U.trickShow) A.loop();
}
function finish() { const was = on; on = false; hide(); if (was) { A.endTutorial(); if (tab0 && A.showTab) A.showTab(tab0); tab0 = null; } }
function drop() { on = false; hide(); tab0 = null; }
function quit() { A.confirmBox(T('tu.quitQ'), () => { finish(); A.toast(T('tu.quitDone')); }); }
function ev(k) {
  if (!on || k !== 'render') return;
  const st = cur();
  if (st && st.k === 'auto' && A.S && ended(A.S)) idx++;
  mark(); show();
}
// the call a step wants glows in the bidding box
function mark() {
  document.querySelectorAll('.bbox .tut-want').forEach(e => e.classList.remove('tut-want'));
  const st = cur(); if (!st || st.k !== 'call' || !active()) return;
  const c = BR.parseCall(st.call);
  if (BR.isBid(c)) {
    const lv = document.querySelector(`.bbox [data-lv="${BR.level(c)}"]`), sb = document.querySelector(`.bbox [data-st="${BR.strainOf(c)}"]`);
    if (A.U.bidLv !== BR.level(c) && lv) lv.classList.add('tut-want'); else if (A.U.bidSel !== c && sb) sb.classList.add('tut-want'); else { const g = $('#abBid'); if (g) g.classList.add('tut-want'); }
  }
}

/* ---------- the small cards in the bubble ---------- */
const mc = (s, cls) => CS(s).map(id => Cards.mini(id, cls)).join('');
const row = (s, lab, cls) => `<div class="tp-row${cls ? ' ' + cls : ''}"><span class="tp-c">${mc(s)}</span>${lab ? `<small>${lab}</small>` : ''}</div>`;
// the step before can be shown again when it is a reading step whose moment still holds (the same table)
function canBack() { if (idx < 1) return false; const st = cur(), pv = STEPS[idx - 1]; return (st.k === 'info' || st.k === 'quiz') && (pv.k === 'info' || pv.k === 'quiz') && !!(A.S && pv.when(A.S)); }
// a bidding question in the bubble: your hand, the calls so far, four calls to choose from (the reason after each try)
function quizHtml(st) {
  const q = st.q, H = BR.parseHand(q.hand), seats = [1, 2, 3, 0];
  const hand = [3, 2, 1, 0].map(su => `<span class="tq-s s${su}">${BR.SYM[su]}${H.filter(c => BR.suit(c) === su).sort((a, b) => b - a).map(c => BR.RKN(BR.rank(c))).join(' ') || '—'}</span>`).join('');
  let seq = '';
  if (q.calls.length) { let s = q.dealer; seq = `<div class="tq-auc">${q.calls.map(c => { const h = `<span><small>${esc(A.SEATN(s))}</small><b class="tq-c">${A.callHtml(BR.parseCall(c))}</b></span>`; s = (s + 1) & 3; return h; }).join('')}<span><small>${esc(A.SEATN(0))}</small>?</span></div>`; }
  const fb = st.pick ? `<p class="tq-fb ${st.pick === q.ans ? 'ok' : 'ng'}">${T('tu.' + st.id + (st.pick === q.ans ? '.ok' : '.ng'))}</p>` : '';
  return `<div class="tq"><div class="tq-hand">${hand}</div>${seq}<div class="tq-opts">${q.opts.map(c => `<button type="button" class="mbtn${st.pick === c ? (c === q.ans ? ' ok' : ' ng') : ''}" data-qc="${c}"${st.solved ? ' disabled' : ''}>${A.callHtml(BR.parseCall(c))}</button>`).join('')}</div>${fb}</div>`;
}
const PICS = {
  trick: () => `<div class="tp-pics flow">${row('5D', esc(T('tu.pLead')))}<b>›</b>${row('9D', '')}<b>›</b>${row('KD', esc(T('tu.pWin')), 'win')}<b>›</b>${row('3D', '')}</div>`,
  follow: () => `<div class="tp-pics grid">${row('7H', esc(T('tu.pLed')))}<span></span>${row('3H 9H', esc(T('tu.pHave')))}${row('QS 5C', esc(T('tu.pNone')))}</div>`,
  trump: () => `<div class="tp-pics flow">${row('AH', esc(T('tu.pLead')))}<b>›</b>${row('KH', '')}<b>›</b>${row('2S', esc(T('tu.pRuff')), 'win')}<b>›</b>${row('4H', '')}</div>`,
  flow: () => `<div class="tp-pics grid"><div class="tp-row"><span class="tp-big">1</span><small>${esc(T('tu.pAuc'))}</small></div><div class="tp-row"><span class="tp-big">2</span><small>${esc(T('tu.pPlay'))}</small></div><div class="tp-row"><span class="tp-big">4♠</span><small>${esc(T('tu.p4s'))}</small></div><div class="tp-row"><span class="tp-big">10</span><small>${esc(T('tu.p10'))}</small></div></div>`,
  hcp: () => `<div class="tp-pics grid g4">${row('AS', 'A = 4')}${row('KH', 'K = 3')}${row('QD', 'Q = 2')}${row('JC', 'J = 1')}</div>`,
  finesse: () => `<div class="tp-pics grid">${row('2C', esc(T('tu.pNorth')))}<span></span>${row('AC QC', esc(T('tu.pSouth')))}${row('KC', esc(T('tu.pEast')), 'win')}</div>`,
  score: () => `<div class="tp-pics grid"><div class="tp-row"><span class="tp-big">120</span><small>${esc(T('tu.pTrick'))}</small></div><div class="tp-row"><span class="tp-big">2</span><small>${esc(T('tu.pGame'))}</small></div><div class="tp-row"><span class="tp-big">+700</span><small>${esc(T('tu.pRubber'))}</small></div></div>`,
};

/* ---------- spotlight + bubble (as in card/hearts/tutorial.js), with Jesterkit ---------- */
function ensure() {
  if (layer) return;
  layer = document.createElement('div'); layer.id = 'tutLayer'; layer.className = 'gd-tl ht-tl br-tl';
  layer.innerHTML = '<svg class="tut-mask" aria-hidden="true"><path fill-rule="evenodd"/></svg><div class="tut-rings"></div><div class="tut-box gd-box" role="dialog" aria-live="polite"></div>';
  document.body.appendChild(layer);
  box = layer.querySelector('.tut-box'); mask = layer.querySelector('.tut-mask'); rings = layer.querySelector('.tut-rings');
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(place, 80); });
  addEventListener('scroll', () => { if (layer.classList.contains('show')) place(); }, true);
}
const phone = () => innerWidth <= 760;
function rectOf(sel) {
  let r = null;
  [].concat(sel).forEach(s => document.querySelectorAll(s).forEach(el => {
    const b = el.getBoundingClientRect(); if ((!b.width && !b.height) || b.bottom < 0 || b.top > innerHeight) return;
    r = r ? { l: Math.min(r.l, b.left), t: Math.min(r.t, b.top), r: Math.max(r.r, b.right), b: Math.max(r.b, b.bottom) } : { l: b.left, t: b.top, r: b.right, b: b.bottom };
  }));
  return r;
}
let lastKey = '', opened = -1;
const AVA = '../../images/atlas/av/joker-0.webp';
function show() {
  if (!on) return;
  ensure();
  const st = cur(); if (!st) { hide(); return; }
  const act = active(), n = idx + 1, tot = STEPS.length;
  if (act && st.tab && phone() && A.showTab) A.showTab(st.tab);
  const key = idx + ':' + act + ':' + A.LANG;
  if (key !== lastKey) {
    if (lastKey.split(':')[0] !== String(idx)) { if (box.classList.contains('auto')) box.classList.remove('min', 'auto'); opened = -1; }
    lastKey = key;
    if (act) reveal(st);
    let inner;
    if (!act || st.k === 'auto') inner = `<p class="tp-wait">${esc(T(st.k === 'auto' ? 'tu.fast' : 'tu.watch'))}</p>`;
    else {
      const btn = st.k === 'info' || (st.k === 'quiz' && st.solved) ? `<button type="button" class="mbtn go" id="tuNext">${esc(T(st.last ? 'tu.done' : 'tu.next'))}</button>` : st.k === 'quiz' ? ''
        : `<span class="tut-do">👉 ${esc(T(st.k === 'call' ? 'tu.doCall' : 'tu.doPlay'))}</span>`;
      inner = `<div class="tut-who"><img src="${AVA}" alt="" class="tut-ava"><b>${esc(T('tu.name'))}</b></div><b class="tp-h">${esc(T('tu.' + st.id + '.t'))}</b><p>${T('tu.' + st.id + '.b')}</p>${st.pics && PICS[st.pics] ? PICS[st.pics]() : ''}${st.k === 'quiz' ? quizHtml(st) : ''}<p class="tut-ng" role="alert" hidden></p><div class="tut-btns">${canBack() ? `<button type="button" class="mbtn" id="tuBack">${esc(T('tu.back'))}</button>` : ''}${btn}</div>`;
    }
    const pct = Math.round(idx / (tot - 1) * 100);
    box.innerHTML = `<div class="tut-top"><em>${esc(T('tu.chap' + st.ch))} · ${esc(T('tu.step', { n, m: tot }))}</em><span class="tut-tr"><button type="button" class="tut-x" id="tuMin">${esc(T(box.classList.contains('min') ? 'tu.max' : 'tu.min'))}</button><button type="button" class="tut-x" id="tuQuit">${esc(T('tu.quit'))}</button></span></div>` +
      `<div class="tut-prog" aria-hidden="true"><i style="width:${pct}%"></i>${CHAPS.slice(1).map(c => { const at = STEPS.findIndex(s => s.ch === c); return `<s style="--at:${(at / (tot - 1) * 100).toFixed(1)}%"></s>`; }).join('')}</div><div class="tp-body">${inner}</div>`;
    const nb = $('#tuNext'); if (nb) { nb.onclick = next; setTimeout(() => { try { nb.focus({ preventScroll: true }); } catch (e) {} }, 30); }
    const bb = $('#tuBack'); if (bb) bb.onclick = () => { idx--; lastKey = ''; show(); };
    if (st.k === 'quiz') box.querySelectorAll('[data-qc]').forEach(b => b.onclick = () => {
      const c = b.dataset.qc, ok = c === st.q.ans; st.pick = c;
      if (ok) { st.solved = true; A.sfx('take'); } else A.sfx('ng');
      lastKey = ''; show();
    });
    $('#tuQuit').onclick = quit;
    $('#tuMin').onclick = () => { const was = box.classList.contains('min'); box.classList.toggle('min', !was); box.classList.remove('auto'); opened = was ? idx : -1; lastKey = ''; show(); };
  }
  layer.classList.add('show');
  layer.classList.toggle('act', act && (st.k === 'play' || st.k === 'call'));
  place(); requestAnimationFrame(place); [380, 800, 1400].forEach(ms => setTimeout(place, ms));
}
function paint(list, pad) {
  const W = innerWidth, H = innerHeight;
  let d = `M0 0H${W}V${H}H0Z`, h = '';
  list.forEach(r => {
    const l = r.l - pad, tp = r.t - pad, w = r.r - r.l + pad * 2, ht = r.b - r.t + pad * 2, rr = Math.min(14, w / 2, ht / 2);
    d += `M${l + rr} ${tp}H${l + w - rr}A${rr} ${rr} 0 0 1 ${l + w} ${tp + rr}V${tp + ht - rr}A${rr} ${rr} 0 0 1 ${l + w - rr} ${tp + ht}H${l + rr}A${rr} ${rr} 0 0 1 ${l} ${tp + ht - rr}V${tp + rr}A${rr} ${rr} 0 0 1 ${l + rr} ${tp}Z`;
    h += `<div class="tut-ring" style="left:${l}px;top:${tp}px;width:${w}px;height:${ht}px;border-radius:${rr}px"></div>`;
  });
  mask.setAttribute('viewBox', `0 0 ${W} ${H}`); mask.setAttribute('width', W); mask.setAttribute('height', H);
  mask.querySelector('path').setAttribute('d', d);
  rings.innerHTML = h;
}
const ringsOf = st => { const at = phone() && st.atP ? st.atP : st.at; return at ? at.map(rectOf).filter(Boolean) : []; };
function seeRects(st) {
  const W = innerWidth, H = innerHeight;
  return (st.see || []).map(rectOf).filter(Boolean).map(r => ({ l: Math.max(0, r.l), t: Math.max(0, r.t), r: Math.min(W, r.r), b: Math.min(H, r.b) })).filter(r => r.r - r.l > 4 && r.b - r.t > 4);
}
function place() {
  if (!layer || !layer.classList.contains('show')) return;
  const st = cur(); if (!st) return;
  const act = active() && st.k !== 'auto', W = innerWidth, H = innerHeight, m = 10, pad = phone() ? 5 : 8;
  const list = act ? ringsOf(st) : [], keep = act ? seeRects(st) : [];
  paint(list, pad);
  layer.classList.toggle('center', !list.length && act); layer.classList.toggle('watch', !act);
  if (!act) {
    box.style.width = phone() ? (W - 2 * m) + 'px' : ''; const bw = box.offsetWidth, bh = box.offsetHeight;
    box.style.left = (phone() ? m : Math.max(m, (W - bw) / 2)) + 'px'; box.style.top = (H - bh - m) + 'px'; return;
  }
  if (phone()) {
    box.style.width = (W - 2 * m) + 'px'; box.style.left = m + 'px';
    box.classList.remove('tight');
    let bh = box.offsetHeight;
    if (!list.length && !keep.length) { box.style.top = Math.max(m, (H - bh) / 2) + 'px'; return; }
    const obs = list.map(r => ({ r, w: 3 })).concat(keep.map(r => ({ r, w: 1 })));
    const cover = y => obs.reduce((a, o) => a + o.w * Math.max(0, Math.min(y + bh, o.r.b + pad) - Math.max(y, o.r.t - pad)), 0);
    const pick = () => { const ys = [m, H - bh - m].concat(...obs.map(o => [o.r.b + pad + 4, o.r.t - pad - 4 - bh])).filter(y => y >= m - .5 && y + bh <= H - m + .5); const free = ys.filter(y => cover(y) === 0); return free.length ? free[0] : null; };
    let y = pick();
    if (y == null) { box.classList.add('tight'); bh = box.offsetHeight; y = pick(); }
    if (y == null && opened !== idx && !box.classList.contains('min')) { box.classList.add('min', 'auto'); const mb = $('#tuMin'); if (mb) mb.textContent = T('tu.max'); bh = box.offsetHeight; y = pick(); }
    if (y == null) y = [m, H - bh - m].concat(...obs.map(o => [o.r.b + pad + 4, o.r.t - pad - 4 - bh])).map(v => Math.max(m, Math.min(H - bh - m, v))).sort((a, b) => cover(a) - cover(b))[0];
    box.style.top = Math.max(m, Math.min(y, H - bh - m)) + 'px';
    return;
  }
  box.style.width = ''; const bw = box.offsetWidth, bh = box.offsetHeight;
  if (!list.length && !keep.length) { box.style.left = Math.max(m, (W - bw) / 2) + 'px'; box.style.top = Math.max(m, (H - bh) / 2) + 'px'; return; }
  const ul = list.length ? list : keep;
  const u = ul.reduce((a, r) => ({ l: Math.min(a.l, r.l), t: Math.min(a.t, r.t), r: Math.max(a.r, r.r), b: Math.max(a.b, r.b) }), { l: 1e9, t: 1e9, r: -1e9, b: -1e9 });
  const cx = (u.l + u.r) / 2, cy = (u.t + u.b) / 2, g = 22;
  const clampX = x => Math.max(m, Math.min(W - bw - m, x)), clampY = y => Math.max(m, Math.min(H - bh - m, y));
  const cand = [[clampX(cx - bw / 2), u.b + g], [clampX(cx - bw / 2), u.t - g - bh], [u.r + g, clampY(cy - bh / 2)], [u.l - g - bw, clampY(cy - bh / 2)],
    [m, m], [W - bw - m, m], [m, H - bh - m], [W - bw - m, H - bh - m], [clampX(W * .36 - bw / 2), clampY(H * .42 - bh / 2)]];
  for (let x = m; x <= W - bw - m; x += 60) cand.push([x, m], [x, H - bh - m]);
  for (let y = m; y <= H - bh - m; y += 40) cand.push([m, y], [W - bw - m, y]);
  const ov1 = ([x, y], r) => Math.max(0, Math.min(x + bw, r.r + pad) - Math.max(x, r.l - pad)) * Math.max(0, Math.min(y + bh, r.b + pad) - Math.max(y, r.t - pad));
  const over = p => list.reduce((a, r) => a + 3 * ov1(p, r), 0) + keep.reduce((a, r) => a + ov1(p, r), 0);
  const inside = ([x, y]) => x >= m - .5 && y >= m - .5 && x + bw <= W - m + .5 && y + bh <= H - m + .5;
  const best = cand.find(p => inside(p) && over(p) === 0) || cand.map(([x, y]) => [clampX(x), clampY(y)]).sort((a, b) => over(a) - over(b))[0];
  box.style.left = best[0] + 'px'; box.style.top = best[1] + 'px';
}
function reveal(st) {
  const sc = document.querySelector('.stage'); if (!sc || !phone()) return;
  if (st.tab) { const el = document.querySelector(`#side [data-pt="${st.tab}"]`); if (!el) return; const top = sc.scrollTop + el.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8; sc.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); }
  else {
    // the bidding box / the hand at the bottom: keep the table and the box in view
    const el = document.querySelector('#actbar'); if (st.k === 'call' && el) { const top = sc.scrollTop + el.getBoundingClientRect().bottom - sc.getBoundingClientRect().bottom + 8; if (top > sc.scrollTop) sc.scrollTo({ top, behavior: 'smooth' }); }
    else if (sc.scrollTop > 0) sc.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
function hide() { if (layer) { layer.classList.remove('show'); box.innerHTML = ''; rings.innerHTML = ''; lastKey = ''; } document.querySelectorAll('.tut-want').forEach(e => e.classList.remove('tut-want')); }
function shake() { if (!box) return; box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); A.sfx('bad'); }

/* every visit: offer the tutorial, until "don't show again" is ticked or the tutorial is finished (as in poker / guandan / hearts) */
const HIDE = 'aicoding-bridge-tut-hide', DONE = 'aicoding-bridge-tut-done';
function offer(force) {
  let hidden = false; try { hidden = !!(localStorage.getItem(HIDE) || localStorage.getItem(DONE)); } catch (e) {}
  if ((!force && hidden) || on || $('#tutOffer')) return;
  if (new URLSearchParams(location.search).has('notut')) return;
  const ov = document.createElement('div'); ov.className = 'overlay show'; ov.id = 'tutOffer';
  ov.innerHTML = `<div class="modal tut-offer"><div class="to-art br-to"><img src="${AVA}" alt=""></div><h2>${esc(T('tu.offer.h'))}</h2><p>${esc(T('tu.offer.p'))}</p>` +
    `<ul class="to-list">${['1', '2', '3', '4'].map(k => `<li>${esc(T('tu.offer.' + k))}</li>`).join('')}</ul>` +
    `<label class="to-chk"><input type="checkbox" id="toNo"> ${esc(T('tu.offer.no'))}</label>` +
    `<div class="modal-actions half"><button class="mbtn" id="toLater">${esc(T('tu.offer.later'))}</button><button class="mbtn go" id="toGo">${esc(T('tu.offer.go'))}</button></div></div>`;
  document.body.appendChild(ov);
  const close = () => { if ($('#toNo').checked) try { localStorage.setItem(HIDE, '1'); } catch (e) {} ov.remove(); A.sched(A.loop, 300); };
  $('#toLater').onclick = close; $('#toGo').onclick = () => { ov.remove(); start(); };
}
window.BrTut = { start, on: () => on, step: () => STEPS[idx], seeRects: () => (cur() ? seeRects(cur()) : []), hold, auto, want, glow, allow, say, after, callOf, cardOf, ev, finish, drop, quit, offer, STEPS, HANDS };
setTimeout(() => { if (!document.querySelector('.overlay.show')) offer(false); }, 900);
})();
