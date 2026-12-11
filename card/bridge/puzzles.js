/* コントラクトブリッジ — double-dummy puzzles (bridge/puzzles.js), the PZBook v2 collection.
   Four themes (no trump · a trump suit · defence · bigger endings), 30 puzzles each in stages of 10. Every puzzle: all four
   hands face up, "North–South take n of the k tricks"; you play North and South, the computer plays East–West perfectly
   (puzzle-core.js: among its best cards the one that leaves you the fewest good ones). PZBook v2: no "wrong!" in the middle —
   you play to the end and the result is judged then; any line that reaches the target is right.
   ★★★ first try without help, ★★ after a hint or a failed try, ★ after seeing the answer. Records: 'aicoding-bridge-pz'. */
(function () {
'use strict';
const A = window.BrApp, BR = window.BR, PC = window.PC, $ = s => document.querySelector(s);
const esc = s => A.esc(s), t = (k, v) => A.t(k, v);
const STORE = 'aicoding-bridge-pz', LAST = 'aicoding-bridge-pz-last';
const ALL = window.BR_PUZZLES || [];
const THEMES = ['nt', 'suit', 'def', 'end'];
const byTheme = th => ALL.filter(p => p.th === th);
let R = {}; try { R = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) {}
R.recs = R.recs || {}; R.daily = R.daily || {};
const saveR = () => { try { localStorage.setItem(STORE, JSON.stringify(R)); } catch (e) {} };
const recs = th => { const n = byTheme(th).length, r = (R.recs[th] || []).slice(0, n); while (r.length < n) r.push(0); return r; };
const ICO = {
  nt: '<svg viewBox="0 0 24 24"><text x="12" y="16" text-anchor="middle" font-size="10" font-weight="800" fill="currentColor" stroke="none" font-family="sans-serif">NT</text><rect x="3" y="5" width="18" height="14" rx="3"/></svg>',
  suit: '<svg viewBox="0 0 24 24"><path d="M12 3C9.3 7 4 10 4 14a4 4 0 0 0 6.7 3c-.3 1.6-1 2.7-2.2 3.6h7c-1.2-.9-1.9-2-2.2-3.6A4 4 0 0 0 20 14c0-4-5.3-7-8-11z"/></svg>',
  def: '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/></svg>',
  end: '<svg viewBox="0 0 24 24"><path d="M4 20h16M6 20V10l6-6 6 6v10"/><path d="M10 20v-5h4v5"/></svg>',
};
// a small diagram: the four hands of a puzzle (for the theme cards and the daily puzzle)
function mini(P) {
  const H = P.h.map(BR.parseHand);
  const row = (s) => [3, 2, 1, 0].map(su => { const cs = H[s].filter(c => BR.suit(c) === su).sort((a, b) => b - a); return cs.length ? `<span class="s${su}">${BR.SYM[su]}${cs.map(c => BR.RKN(BR.rank(c)).replace('10', 'T')).join('')}</span>` : ''; }).join('');
  return `<span class="pzd"><span class="n">${row(2)}</span><span class="w">${row(1)}</span><span class="e">${row(3)}</span><span class="s">${row(0)}</span><b class="tr">${P.tr === 4 ? 'NT' : BR.SYM[P.tr]}</b></span>`;
}
let view = { th: null };
function today() { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
function dailyPick() { const k = today(); const i = (k * 2654435761 >>> 0) % ALL.length; return ALL[i]; }
function home() {
  PZBook.setLang(A.LANG);
  const all = THEMES.map(recs);
  const cont = PZBook.resume(THEMES.map(th => ({ key: th, recs: recs(th), cat: 'x' })), LAST);
  const dp = dailyPick();
  const h = PZBook.home({
    title: t('pz.title'), lead: t('pz.lead'), all,
    cont: cont ? { key: cont.key + ':' + cont.j, no: cont.j + 1, name: t('pz.th.' + cont.key) } : null,
    daily: dp ? [{ key: 'daily', title: t('pz.daily'), date: '', sub: t('pz.th.' + dp.th) + ' · ' + t('pz.goal', { n: dp.n, k: dp.k }), board: mini(dp), done: !!R.daily[today()], go: t('pz.go') }] : [],
    cards: THEMES.map((th, i) => ({ key: th, name: t('pz.th.' + th), desc: t('pz.thd.' + th), recs: recs(th), tier: [1, 2, 3, 4][i], board: mini(byTheme(th)[0] || dp), badge: ICO[th] })),
  });
  return h;
}
function grid(th) {
  PZBook.setLang(A.LANG);
  const i = THEMES.indexOf(th);
  return `<button type="button" class="sbtn pz-back" id="pzBack">‹ ${esc(t('pz.all'))}</button>` + PZBook.ghead({ name: t('pz.th.' + th), desc: t('pz.thd.' + th), badge: ICO[th], tier: [1, 2, 3, 4][i], chips: [t('pz.count', { n: byTheme(th).length })] }) + PZBook.grid({ recs: recs(th) });
}
function render() {
  const body = $('#pzBody');
  body.innerHTML = view.th ? grid(view.th) : home();
  PZBook.bindHome(body, {
    card: k => { view.th = k; render(); },
    cont: k => { const [th, j] = k.split(':'); play(th, +j); },
    daily: () => { const dp = dailyPick(); play(dp.th, byTheme(dp.th).indexOf(dp), true); },
  });
  const b = $('#pzBack'); if (b) b.onclick = () => { view.th = null; render(); };
  body.querySelectorAll('.pb-tile, .pb-cont').forEach(el => el.onclick = () => { if (el.getAttribute('aria-disabled') === 'true') return; play(view.th, +el.dataset.j); });
}
function open(th) { view.th = th || null; render(); A.openOv('#pzOverlay'); }
document.getElementById('btnPzClose').onclick = () => A.closeOv('#pzOverlay');

/* ---------- playing a puzzle on the table ---------- */
let cur = null;   // { th, j, P, hinted, failed, answered, auto }
function play(th, j, daily) {
  const P = byTheme(th)[j]; if (!P) return;
  A.closeOv('#pzOverlay');
  try { localStorage.setItem(LAST, th); } catch (e) {}
  cur = Object.assign(cur && cur.th === th && cur.j === j ? cur : { hinted: false, failed: false, answered: false }, { th, j, P, daily: !!daily, auto: false, over: false });
  start();
}
function start() {
  const P = cur.P, S = PC.stateOf(P), G = BR.newGame({ mode: 'rubber' }); G.no = 1; G.lvl = 20;
  cur.over = false;
  A.startPuzzle({ P, G, S, see: [1, 1, 1, 1], glow: [], done: false });
  card();
}
function card() {
  if (!cur) return;
  const P = cur.P, S = A.S, U = A.U;
  $('#pzTitle').textContent = t('pz.th.' + cur.th) + ' · No.' + (cur.j + 1);
  $('#pzSub').textContent = cur.daily ? t('pz.daily') : PZBook.t('stage', { n: Math.floor(cur.j / 10) + 1 });
  $('#pzGoal').innerHTML = esc(t(cur.th === 'def' ? 'pz.goalDef' : 'pz.goalLong', { n: P.n, k: P.k, tr: P.tr === 4 ? t('nt') : BR.SYM[P.tr], l: A.SEATN(P.lead) }));
  const left = S ? S.hands[0].length + (S.trick.length && !S.trick.some(x => x.s === 0) ? 0 : 0) : P.k;
  let st = '';
  if (cur.over) st = cur.res;
  else st = `<span class="pz-prog">${esc(t('pz.prog', { a: S.won[0], n: P.n, b: S.tricks.length + (13 - P.k), k: 13 }))}</span>`;
  $('#pzStatus').innerHTML = st;
  $('#pzHint').textContent = t('pz.hint'); $('#pzRetry').textContent = t('pz.retry'); $('#pzAnswer').textContent = t('pz.answer'); $('#pzList').textContent = t('pz.list'); $('#pzPrev').textContent = t('pz.prev');
  $('#pzNext').textContent = t('pz.next'); $('#pzQuit').textContent = t('pz.quit');
  $('#pzNext').classList.toggle('solved', !!(cur.over && cur.ok));
  $('#pzHint').disabled = cur.over || cur.auto; $('#pzAnswer').disabled = cur.auto;
  $('#pzPrev').disabled = cur.j === 0;
}
function barMsg() {
  if (!cur) return '';
  const S = A.S;
  if (cur.over) return cur.ok ? t('pz.okBar') : t('pz.ngBar');
  if (cur.auto) return t('pz.autoBar');
  if (S.turn === 0 || S.turn === 2) return t('pz.yourTurn', { n: A.SEATN(S.turn) });
  return t('ab.wait', { n: A.SEATN(S.turn) });
}
function after() { card(); }
function mineMove() { if (A.U.puzzle) A.U.puzzle.glow = []; }
function hint() {
  if (!cur || cur.over) return;
  const S = A.S; if (!(S.turn === 0 || S.turn === 2)) return;
  const b = PC.bestCards(S);
  cur.hinted = true;
  A.U.puzzle.glow = b.best.slice(); A.U.sel = b.best[0];
  A.sfx('sel'); A.render(); A.toast(t('pz.hintMsg'));
}
function end(S) {
  if (!cur) return;
  const ok = S.won[0] >= cur.P.n;
  cur.over = true; cur.ok = ok; A.U.puzzle.done = true;
  if (ok && !cur.auto) {
    const stars = PZBook.starsFor({ answered: cur.answered, hinted: cur.hinted, failed: cur.failed });
    const before = recs(cur.th), after = before.slice(); after[cur.j] = Math.max(after[cur.j] || 0, stars);
    R.recs[cur.th] = after; if (cur.daily) R.daily[today()] = 1; saveR();
    cur.res = `<span class="ok">${esc(t('pz.ok', { n: S.won[0] }))}</span>` + PZBook.solved({ stars, recs: after, j: cur.j, events: PZBook.events(before, after, cur.j) });
    A.sfx('ok');
  } else if (ok) { cur.res = `<span class="ok">${esc(t('pz.ansDone'))}</span>`; }
  else { cur.failed = true; cur.res = `<span class="ng">${esc(t('pz.ng', { a: S.won[0], n: cur.P.n }))}</span>`; A.sfx('bad'); }
  card(); A.render();
}
// the answer: play the main line by itself
function answer() {
  if (!cur) return;
  cur.answered = true;
  start(); cur.auto = true; card();
  const step = () => {
    if (!cur || !cur.auto || !A.U.puzzle) return;
    const S = A.S;
    if (S.phase !== 'play') { cur.auto = false; card(); return; }
    if (A.U.trickShow) { setTimeout(step, 300); return; }
    if (S.turn === 0 || S.turn === 2) { const b = PC.bestCards(S); A.U.puzzle.glow = [b.best[0]]; A.render(); setTimeout(() => { if (!cur || !cur.auto) return; A.act(S.turn, b.best.slice().sort((x, y) => BR.rank(y) - BR.rank(x))[0]); setTimeout(step, 700); }, 650); }
    else setTimeout(step, 400);
  };
  setTimeout(step, 600);
}
function defend(S, seat) { return PC.defend(S); }
function quit() { cur = null; A.leavePuzzle(); }
$('#pzHint').onclick = hint;
$('#pzRetry').onclick = () => { if (!cur) return; if (!cur.over && A.S.log.length) cur.failed = cur.failed || false; cur.auto = false; start(); };
$('#pzAnswer').onclick = answer;
$('#pzList').onclick = () => { const th = cur ? cur.th : null; open(th); };
$('#pzPrev').onclick = () => { if (cur && cur.j > 0) play(cur.th, cur.j - 1); };
$('#pzNext').onclick = () => { if (!cur) return; const n = byTheme(cur.th).length; if (cur.j + 1 < n) play(cur.th, cur.j + 1); else open(cur.th); };
$('#pzQuit').onclick = quit;
window.BrPuzzles = { open, play, defend, after, end, hint, barMsg, mine: mineMove, ALL, THEMES, byTheme, relang() { if (document.getElementById('pzOverlay').classList.contains('show')) render(); if (cur) card(); } };
})();
