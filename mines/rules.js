/* キノコスイーパー — the rule course and the lessons (手筋), in the course view of ひとふでライン (the .hfr- dialog and its CSS):
   a stage with the real board (board.js, mini) and the words beside it; steps along a line of dots; every board page first SHOWS
   the point (a ghost fingertip taps or flags, the numbers it reads glow), then hands the board over (「あなたの番」).
   Rules: what it is → what a number means → the first tap (the sprout) → flags → opening around a number → no guessing → finish.
   Lessons (lessons.json, tools/gen-lessons.js): eight techniques, three positions each (the first one is the example), in which the
   next deduction needs exactly that technique. A cell that is not decided yet does not open (no guessing in a lesson); a mushroom
   tapped by mistake is not a loss here, the board just says why. Words: the page's i18n (r.* and l.* keys, 14 languages). */
(function () {
'use strict';
const A = window.MinesApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const t = (k, v) => A.t(k, v);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// (独立レビュー: Arabic showed 「1-2」 turned round and run into the page number, 「1-201」) runs of figures with a dash — the names of
// the patterns 1-1, 1-2, 1-2-1 — are isolated left to right in every language
const BIDI = s => String(s).replace(/(\d+(?:[-–]\d+)+)/g, '<bdi dir="ltr">$1</bdi>');
const TW = s => BIDI(window.TapWord ? TapWord.fix(s) : s);
// ---- boards
// rows: '.' opened · '#' hidden safe · '*' hidden mushroom · 'F' flagged mushroom
// (2026-12-05 ハチの巣版) a hive lesson also names its shape g; '-' marks a cell outside the shape
function mk(rows, start, g) {
  const h = rows.length, w = rows[0].length, mines = new Uint8Array(w * h), open = new Uint8Array(w * h), flag = new Uint8Array(w * h);
  let s = -1;
  rows.forEach((r, y) => [...r].forEach((c, x) => { const i = y * w + x; if (c === '*' || c === 'F') mines[i] = 1; if (c === 'F') flag[i] = 1; if (c === '.') { open[i] = 1; if (s < 0) s = i; } }));
  if (start != null) s = start;
  const P = HE.finish({ w, h, g: g || '', s: s < 0 ? 0 : s, mines });
  const st = HE.newState(P); for (let i = 0; i < P.N; i++) { if (open[i]) { st.open[i] = 1; st.opened++; } if (flag[i]) st.flag[i] = 1; }
  return { P, st };
}
// the rule pages' boards
// (num, flag and chord use the 4th and 5th positions of the basic lessons; start and solve are made by the generator)
const RB = { num: ['b1', 3], flag: ['b1', 4], chord: ['b2', 3] };
// the lessons of the set on show (the hive's or the classic's); the rules course always uses the hive's boards
let LES = null, HLES = null, CLES = null;
const hiveSet = () => !(A.DB && A.DB.set === 'classic');
const lesLoad = () => (HLES && CLES ? Promise.resolve() : Promise.all([fetch('hive-lessons.json?v=' + (window.MINES_HLES_V || 1)).then(r => r.json()), fetch('lessons.json?v=' + (window.MINES_LES_V || 2)).then(r => r.json())]).then(([a, b]) => { HLES = a; CLES = b; }))
  .then(() => (LES = hiveSet() ? HLES : CLES)).catch(() => null);
const lesKey = id => (hiveSet() ? 'h' : '') + id;   // the done marks: the hive's lessons 'hb1'…, the classic's 'b1'…
const posOf = B => mk(B.r, null, B.g);
const LES_ORDER = ['b1', 'b2', 'b3', 'p1', 'p2', 'p3', 'c1', 'n1'];
const STORE = 'aicoding-mines-rules';
const done = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; } };
const mark = id => { const d = done(); if (d[id]) return; d[id] = 1; try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// the pages of a course: { id, t: title key, b: body key, k: task key, kind }
const RULES = [
  { id: 'intro' },
  { id: 'num', t: 'r.numT', b: 'r.numB', k: 'r.numK', kind: 'targets' },
  { id: 'start', t: 'r.startT', b: 'r.startB', k: 'r.startK', kind: 'start' },
  { id: 'flag', t: 'r.flagT', b: 'r.flagB', k: 'r.flagK', kind: 'targets' },
  { id: 'chord', t: 'r.chordT', b: 'r.chordB', k: 'r.chordK', kind: 'chord' },
  { id: 'solve', t: 'r.solveT', b: 'r.solveB', k: 'r.solveK', kind: 'solve' },
  { id: '_finish' },
];
let PAGES = RULES, course = 'rules';
function lessonPages(id) {
  const L = LES[id];
  return [{ id: id + ':0', t: 'l.' + id, b: 'l.' + id + '.b', k: 'l.' + id + '.k', kind: 'targets', les: id, n: 0 },
    { id: id + ':1', t: 'l.try1', b: 'l.' + id + '.b2', k: 'l.' + id + '.k', kind: 'targets', les: id, n: 1 },
    { id: id + ':2', t: 'l.try2', b: 'l.' + id + '.b3', k: 'l.' + id + '.k', kind: 'targets', les: id, n: 2 },
    { id: '_lfin', les: id }];
}

// ---------------------------------------------------------- the view
let page = 0, gen = 0, live = null, built = false, dir = 1;
const R = {};
function build() {
  const m = $('#rulesBody');
  m.innerHTML = `<div class="hfr mfr" dir="auto">
    <div class="hfr-stage"><div class="hfr-board"></div><span class="hfr-mode"><i></i><b></b></span><button type="button" class="hfr-replay" hidden></button></div>
    <header class="hfr-top"><div class="hfr-k"><span class="hfr-sl"></span><b class="hfr-n"></b><i class="hfr-of"></i></div>
      <button type="button" class="hfr-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <nav class="hfr-prog"><i class="hfr-track"></i><i class="hfr-fill"></i></nav></header>
    <div class="hfr-copy"><div class="hfr-head"></div><div class="hfr-tk"></div></div>
    <footer class="hfr-nav"><button type="button" class="hfr-prev"></button><button type="button" class="hfr-next go"></button></footer></div>`;
  ['stage', 'board', 'mode', 'replay', 'top', 'sl', 'n', 'of', 'x', 'prog', 'fill', 'copy', 'head', 'tk', 'nav', 'prev', 'next'].forEach(k => R[k] = m.querySelector('.hfr-' + k));
  R.root = m.querySelector('.hfr');
  R.prog.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); });
  R.prev.onclick = () => go(page - 1); R.next.onclick = () => go(page + 1); R.x.onclick = () => close();
  R.replay.onclick = () => { const P = PAGES[page]; if (live && P.k) runDemo(P, gen); };
  let sx = null;
  R.root.addEventListener('touchstart', e => { sx = e.target.closest('.hfr-stage, button') ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  R.root.addEventListener('touchend', e => { if (!sx) return; const dx = e.changedTouches[0].clientX - sx[0], dy = e.changedTouches[0].clientY - sx[1]; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) go(page + ((dx < 0) !== (document.documentElement.lang === 'ar') ? 1 : -1)); }, { passive: true });
  new ResizeObserver(() => { fitText(); moreMark(); }).observe(R.root);
  [R.head, R.copy].forEach(el => el.addEventListener('scroll', moreMark, { passive: true }));   // (2026-12-06) the fade under words that scroll
  built = true;
}
// the words that do not fit scroll; while there is more below, their lower edge fades (.more) so a reader sees the rest is there
function moreMark() { if (!R.root) return; [R.head, R.copy].forEach(el => { const cs = getComputedStyle(el), sc = cs.display !== 'contents' && /auto|scroll/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2; el.classList.toggle('more', sc && el.scrollTop + el.clientHeight < el.scrollHeight - 4); }); }
let fitW = 0;
function fitText() {
  if (!R.root || getComputedStyle(R.copy).display !== 'contents') { if (R.root) R.root.style.removeProperty('--txh'); fitW = 0; return; }
  const w = R.head.clientWidth; if (!w || w === fitW) return; fitW = w;
  const pr = document.createElement('div'); pr.className = 'hfr-head'; pr.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${w}px;height:auto`;
  R.root.appendChild(pr); let mx = 0;
  PAGES.forEach((P, i) => { if (!P.t) return; pr.innerHTML = headHtml(P, i); mx = Math.max(mx, pr.offsetHeight); });
  pr.remove(); R.root.style.setProperty('--txh', mx + 'px');
}
const two = i => String(i).padStart(2, '0');
function headHtml(P, i) { return `<div class="hfr-num" aria-hidden="true">${two(i + (course === 'rules' ? 1 : 1))}</div><h2>${TW(t(P.t))}</h2><div class="hfr-body">${TW(t(P.b))}</div>`; }
function render() {
  const my = ++gen, P = PAGES[page], n = PAGES.length, d = done();
  stopBoard();
  R.root.style.setProperty('--inkg', 'linear-gradient(90deg,#5f8f43,#3f7a6a,#b9833a)');
  const fin = P.id === '_finish' || P.id === '_lfin';
  R.root.className = 'hfr mfr' + (P.id === 'intro' ? ' is-intro' : fin ? ' is-fin' : ' is-board');
  R.root.style.setProperty('--dx', (dir * 18) + 'px');
  // (2026-12-06 独立レビュー2「ステップ1/6 なのに丸7つ」) one dot per step: the closing page (★) has none — 次へ on the last step reaches it
  const isFin = q => q.id === '_finish' || q.id === '_lfin', nSteps = PAGES.filter(q => !isFin(q)).length;
  R.prog.style.setProperty('--n', nSteps);
  R.prog.innerHTML = '<i class="hfr-track"></i><i class="hfr-fill"></i>' + PAGES.map((p, i) => isFin(p) ? '' : `<button type="button" data-go="${i}"><span>${i + 1}</span></button>`).join('');
  R.sl.textContent = course === 'rules' ? t('r.step') : t('l.' + P.les); R.n.textContent = fin ? '★' : page + 1; R.of.textContent = fin ? '' : '/ ' + (n - 1);
  R.x.setAttribute('aria-label', t('close')); R.x.title = t('close');
  R.prev.textContent = t('r.prev'); R.prev.disabled = page === 0;
  R.next.textContent = t('r.next'); R.next.hidden = fin;
  R.prog.style.setProperty('--f', Math.min(1, page / Math.max(1, nSteps - 1)));
  R.prog.querySelectorAll('[data-go]').forEach(b => { const i = +b.dataset.go; b.className = (i === page ? 'cur ' : '') + (d[PAGES[i].id] ? 'ok' : ''); b.setAttribute('aria-label', `${t('r.step')} ${i + 1}`); });
  R.mode.hidden = !P.k; R.replay.hidden = true; R.replay.textContent = '↺ ' + t('r.replay');
  R.tk.innerHTML = '';
  if (P.id === 'intro') {
    mark('intro');
    R.head.innerHTML = `<h2>${esc(t('r.intro'))}</h2><div class="hfr-facts"><span><small>${esc(t('r.originL'))}</small>${esc(t('r.origin'))}</span><span><small>${esc(t('r.playersL'))}</small>${esc(t('r.players'))}</span><span><small>${esc(t('r.timeL'))}</small>${esc(t('r.time'))}</span></div>` +
      [['hist', t('r.histL'), t('r.hist'), '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>'], ['win', t('r.winL'), TW(t('r.win')), '<path d="M5 19c0-6 3-11 7-11s7 5 7 11z"/><path d="M12 8V4"/>'], ['cult', t('r.cultL'), t('r.cult'), '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>']]
        .map(([c, h, b, ic]) => `<section class="hfr-sec ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><b>${esc(h)}</b><p>${b}</p></section>`).join('');
    R.board.innerHTML = heroHtml();
  } else if (fin) {
    mark(P.id === '_lfin' ? P.les : '_finish');
    if (P.id === '_lfin' && window.__minesLessonDone) window.__minesLessonDone(lesKey(P.les));
    const nx = P.id === '_lfin' ? LES_ORDER[LES_ORDER.indexOf(P.les) + 1] : null;
    R.head.innerHTML = `<h2>${esc(t(P.id === '_lfin' ? 'l.finT' : 'r.finT'))}</h2><div class="hfr-body"><p>${esc(t(P.id === '_lfin' ? 'l.finB' : 'r.finB'))}</p></div><div class="hfr-fin">${P.id === '_lfin' ? `${nx ? `<button type="button" class="go" data-act="next">${esc(t('l.next'))}</button>` : ''}<button type="button" data-act="list">${esc(t('l.back'))}</button>` : `<button type="button" class="go" data-act="play">${esc(t('r.play'))}</button><button type="button" data-act="les">${esc(t('les.tab'))}</button>`}</div>`;
    const q = a => R.head.querySelector(`[data-act=${a}]`);
    if (q('play')) q('play').onclick = playNow; if (q('les')) q('les').onclick = () => close(() => { A.showLessons && A.showLessons(); });
    if (q('next')) q('next').onclick = () => lesson(nx); if (q('list')) q('list').onclick = () => close(() => { A.showLessons && A.showLessons(); });
    R.board.innerHTML = heroHtml(true);
    if (A.SND.clear) A.SND.clear();
  } else {
    R.head.innerHTML = headHtml(P, page);
    R.tk.innerHTML = `<div class="hfr-q nq">${A.NECTA_FACE || ''}<span>${TW(t(P.k))}</span></div><div class="hfr-fb" aria-live="polite"><span></span><button type="button" class="hfr-again" hidden>↺ ${esc(t('r.again'))}</button></div>`;
    R.tk.querySelector('.hfr-again').onclick = () => { if (live) turn(P, my); };
    startBoard(P, my, !!d[P.id]);
  }
  [R.head, R.tk, R.board].forEach(el => { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); });
  fitText(); R.head.scrollTop = 0; R.copy.scrollTop = 0; moreMark(); requestAnimationFrame(moreMark);
}
function go(i) { if (i < 0 || i >= PAGES.length || i === page) return; dir = Math.sign(i - page) * (document.documentElement.lang === 'ar' ? -1 : 1); page = i; render(); }
function say(msg, cls) { const f = R.tk.querySelector('.hfr-fb'); if (!f) return; const s = f.firstElementChild; s.className = cls || ''; s.innerHTML = msg ? TW(msg) : ''; f.classList.toggle('on', !!msg); }
function setMode(m) { R.mode.dataset.m = m; R.mode.querySelector('b').textContent = t('r.' + m); R.replay.hidden = m !== 'turn'; }

// ---------------------------------------------------------- the board of a page
let demoOn = false;
const SND = new Proxy({}, { get: (_, k) => { const f = A.SND[k]; if (typeof f !== 'function') return f; return (...a) => demoOn ? undefined : f.apply(A.SND, a); } });
function stopBoard() { demoOn = false; if (live) { live.b.destroy(); live = null; } }
// the position of a page: a fixed one, the lesson's, or (start / solve) a small generated board
function position(P) {
  if (P.les) return posOf(LES[P.les].b[P.n]);
  if (P.id === 'start' || P.id === 'solve') {
    // (2026-12-06 独立レビュー2「375幅6ページ目46px」) the last page has the longest text: its board is a comb of 7×6 (39 cells, about the
    // round 7×7's 37) — flatter, so its cells stay as big as the other pages' (49 px at 375 px, not 46)
    const [gg, gw, gh] = P.id === 'solve' ? ['c', 7, 6] : ['x', 7, 7];
    const G = HE.generate({ g: gg, w: gw, h: gh, n: 5, seed: HE.hash('mines-hive-rules:' + P.id), maxTech: 1, minOpen: P.id === 'start' ? 12 : 8 });
    return { P: G, st: HE.newState(G) };
  }
  const [k, n] = RB[P.id]; return posOf(HLES[k].b[n]);
}
// what the page asks for: the cells decided now (safe to open, mushrooms to flag)
function targetsOf(Pz, st) {
  const K = HE.knowFrom(Pz, st.open); for (let i = 0; i < Pz.N; i++) if (st.flag[i] && Pz.mines[i]) K[i] = 2;
  const f = HE.forced(Pz, K, true);
  return { safe: f.safe, mines: f.mines };
}
function startBoard(P, my, cleared) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas><i class="hfr-finger" aria-hidden="true"></i><div class="hfr-shield" hidden></div>';
  const cv = R.board.querySelector('canvas');
  const pos = position(P);
  const tg = P.kind === 'targets' ? targetsOf(pos.P, pos.st) : null;
  const need = () => { if (!tg) return false; const st = live.b.state; return tg.safe.every(i => st.open[i]) && tg.mines.every(i => st.flag[i]); };
  const win = () => { if (demoOn || gen !== my || live.won) return; live.won = true; mark(P.id); say(t(P.les ? 'l.ok' : 'r.ok'), 'ok'); A.SND.hint && A.SND.hint();
    const bt = R.prog.querySelector(`[data-go="${page}"]`); if (bt) bt.classList.add('ok'); R.tk.querySelector('.hfr-again').hidden = false;
    setTimeout(() => { if (gen === my) go(page + 1); }, 2200); };
  const b = HB.create(cv, { mini: true, noRot: true, sound: SND, haptics: () => !demoOn && A.DB.vib, lesson: P.kind !== 'solve' && P.kind !== 'start', longPress: () => A.DB.lp || 340,
    freeStart: P.kind !== 'start' && P.kind !== 'solve', noStart: P.kind !== 'start' && P.kind !== 'solve',
    guard: (kind, i) => {
      if (demoOn || !live) return true;
      const Pz = live.P, st = live.b.state;
      if (P.kind === 'start' || P.kind === 'solve') return true;
      if (kind === 'chord') { if (P.kind === 'chord') return true; return true; }
      if (kind === 'open') {
        if (Pz.mines[i]) { say(t('l.mush'), 'ng'); return false; }
        if (tg && !tg.safe.includes(i)) { say(t('l.notYet'), 'ng'); return false; }
        return true;
      }
      if (kind === 'flag') { if (!Pz.mines[i]) { say(t('l.notMush'), 'ng'); return false; } if (tg && !tg.mines.includes(i)) { say(t('l.notYet'), 'ng'); return false; } return true; }
      if (kind === 'unflag') return !(P.les && Pz.mines[i] && pos.st.flag[i]);
      return true;
    },
    onChange: ev => { if (demoOn || gen !== my || !live) return;
      if (ev.type === 'open' || ev.type === 'flag' || ev.type === 'check') { if (P.kind === 'targets' && need()) win(); else if (ev.type !== 'check') say(''); }
      if ((ev.type === 'chord') && P.kind === 'chord') win();
      if (ev.type === 'open' && P.kind === 'start') { say(t('r.startOk'), 'ok'); mark(P.id); setTimeout(() => { if (gen === my) win(); }, 1200); }
      if (ev.type === 'chordNo' && P.kind === 'chord') say(t('g.chordNo'), 'ng'); },
    onWrongStart: () => { if (!demoOn) say(t('g.startHere'), 'ng'); },
    onBoom: () => { if (demoOn || gen !== my) return; say(t('r.boom'), 'ng'); setTimeout(() => { if (gen === my && live) turn(P, my); }, 1800); },
    onDone: () => { if (demoOn || gen !== my) return; if (P.kind === 'solve') win(); } });
  b.setSkin(A.M && A.M.boardPal ? A.M.boardPal() : null);
  live = { b, P: pos.P, page: P, pos };
  R.board.querySelector('.hfr-shield').addEventListener('pointerdown', e => { e.preventDefault(); if (demoOn) { demoOn = false; turn(P, my); } });
  requestAnimationFrame(() => { if (gen !== my) return; ldSt(cloneSt(pos.st)); if (cleared || P.kind === 'solve') turn(P, my); else runDemo(P, my); });
}
const cloneSt = s => ({ open: new Uint8Array(s.open), flag: new Uint8Array(s.flag), opened: s.opened, boom: -1, moves: [] });
// (2026-12-06) a new hive state counts its voids as opened, and the board takes any opened count as "started" (no start drop, any first
// cell): a position with nothing opened yet is loaded as a fresh board, so the start pages show the glowing drop
function ldSt(st) { live.b.load(live.P, st.opened > (live.P.voids || 0) ? st : undefined); }
function turn(P, my) {
  if (gen !== my || !live) return;
  demoOn = false; R.board.querySelector('.hfr-shield').hidden = true; finger(null);
  live.won = false; ldSt(cloneSt(live.pos.st)); live.b.flagMode = false; setMode('turn'); say(''); R.tk.querySelector('.hfr-again').hidden = true;
}
// the example: the numbers it reads light up, then a ghost fingertip opens the safe cells and long-presses the mushrooms
async function runDemo(P, my) {
  if (gen !== my || !live) return;
  const alive = () => gen === my && demoOn && live;
  demoOn = true; setMode('demo'); say(''); R.board.querySelector('.hfr-shield').hidden = false;
  ldSt(cloneSt(live.pos.st)); finger(null);
  const b = live.b, Pz = live.P;
  await sleep(500); if (!alive()) return;
  let acts = [];
  if (P.kind === 'start') acts = [['open', Pz.s]];
  else if (P.kind === 'chord') { const c = chordCell(Pz, live.pos.st); if (c >= 0) acts = [['chord', c]]; }
  else { const tg = targetsOf(Pz, live.pos.st), K = HE.knowFrom(Pz, live.pos.st.open); for (let i = 0; i < Pz.N; i++) if (live.pos.st.flag[i]) K[i] = 2; const s = HE.step(Pz, K, { maxTech: 4 }); if (s) b.showHint({ from: s.from || [], safe: [], mines: [] });
    await sleep(1500); if (!alive()) return; b.clearHint(); acts = tg.mines.map(i => ['flag', i]).concat(tg.safe.map(i => ['open', i])); }
  for (const [k, i] of acts) {
    const r = b.cellRect(i); if (!r) continue;
    finger([r.x + r.s / 2, r.y + r.s / 2], true); await sleep(420); if (!alive()) return;
    finger([r.x + r.s / 2, r.y + r.s / 2], false, true); await sleep(k === 'flag' ? 420 : 160); if (!alive()) return;
    b.act(k === 'chord' ? 'chord' : k, i); finger([r.x + r.s / 2, r.y + r.s / 2], false, false); await sleep(520); if (!alive()) return;
  }
  finger(null);
  await sleep(1600); if (!alive()) return;
  turn(P, my);
}
function chordCell(Pz, st) { for (let i = 0; i < Pz.N; i++) { if (!st.open[i] || !Pz.num[i]) continue; let f = 0, h = 0; for (const j of Pz.nb[i]) { if (st.flag[j]) f++; else if (!st.open[j]) h++; } if (f === Pz.num[i] && h) return i; } return -1; }
function finger(p, appear, down) {
  const f = R.board.querySelector('.hfr-finger'); if (!f) return;
  if (!p) { f.classList.remove('on', 'dn'); return; }
  f.style.transform = `translate(${p[0]}px,${p[1]}px)`; f.classList.add('on'); f.classList.toggle('dn', !!down);
}
// the intro's / finish's picture: a little moss field in a wooden tray, a number, a flag, a few drifting seeds (SVG, CSS animated)
// (2026-12-05 ハチの巣版) the guide: ネクタ (Necta), a round honeybee — her name lives in one place (the i18n key 'necta'); drawn here as SVG
// (big eyes, rosy cheeks, a little satchel of honey) in two poses: waving hello (the course's first page) and holding up a honey pot (the last)
function nectaSvg(pose) {
  // (2026-12-05 ユーザーが選んだ「B もちふわ」、bee.js): waving hello on the first page, holding up the honey pot on the last
  const fin = pose === 'fin';
  return `<g class="necta${fin ? ' fin' : ''}">${window.NectaBee ? NectaBee.inner(fin ? 'cheer' : 'happy', { pose: fin ? 'pot' : 'wave' }) : ''}</g>`;
}
function heroHtml(fin) {
  // a little honeycomb behind her (three capped cells and one full of honey), then ネクタ
  const hx = (cx, cy, r, f) => { let p = ''; for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k - Math.PI / 2; p += (k ? 'L' : 'M') + (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1); } return `<path d="${p}Z" fill="${f}" stroke="#c98a1a" stroke-width="2"/>`; };
  return `<svg class="hfr-hero mhero${fin ? ' fin' : ''}" viewBox="0 0 120 120" aria-hidden="true">
    <g opacity=".9">${hx(22, 84, 15, '#ffd978')}${hx(22, 54, 15, '#fff4cf')}${hx(98, 84, 15, '#f2b33c')}${hx(98, 54, 15, '#ffd978')}</g>
    ${nectaSvg(fin ? 'fin' : 'hi')}</svg><p class="nsay">${esc(t(fin ? 'necta.fin' : 'necta.hi', { n: t('necta') }))}</p>`;
}
function playNow() { close(() => { const G = A.G; if (!G && document.body.dataset.screen === 'home') { const b = document.getElementById('heroGo'); if (b) b.click(); } }); }

/* history (独立レビュー 2026-12-04: the course was not in the history, so the back swipe / back button left the game): opening the course
   pushes one entry (the screen's own state plus mrules); the browser's back closes the course and stays on the screen; the ✕ and the
   course's own buttons go back through that entry, and what they lead to (play, the lessons tab) runs after the close has landed */
let pendAfter = null;
function pushEntry() { if (visible()) return; try { history.pushState(Object.assign({}, history.state || { scr: 'home' }, { mrules: 1 }), ''); } catch (e) {} }
addEventListener('popstate', e => {
  if (!visible()) return;
  e.stopImmediatePropagation();
  hide(); const f = pendAfter; pendAfter = null; if (f) f();
}, true);
function open(p) {
  if (!LES) { lesLoad().then(L => { if (L) open(p); }); return; }
  pushEntry();
  course = 'rules'; PAGES = RULES;
  const wrap = $('#rulesWrap'); wrap.hidden = false; void wrap.offsetWidth; wrap.classList.add('on');
  if (!built) build();
  dir = 1; page = Math.max(0, Math.min(PAGES.length - 1, p | 0)); fitW = 0; render();
}
function lesson(id) {
  LES = null; lesLoad().then(L => { if (!L || !L[id]) return;
    pushEntry();
    course = 'les'; PAGES = lessonPages(id);
    const wrap = $('#rulesWrap'); wrap.hidden = false; void wrap.offsetWidth; wrap.classList.add('on');
    if (!built) build();
    dir = 1; page = 0; fitW = 0; render(); });
}
function hide() { gen++; stopBoard(); const wrap = $('#rulesWrap'); wrap.classList.remove('on'); wrap.hidden = true; }
function close(after) {
  if (!visible()) { if (after) after(); return; }
  if (history.state && history.state.mrules) { pendAfter = after || null; history.back(); return; }
  hide(); if (after) after();
}
function visible() { const wr = $('#rulesWrap'); return wr && !wr.hidden; }
$('#rulesWrap').addEventListener('click', e => { if (e.target.id === 'rulesWrap') close(); });
document.addEventListener('keydown', e => {
  if (!visible() || e.altKey || e.ctrlKey || e.metaKey) return;
  const rtl = document.documentElement.lang === 'ar';
  if (e.key === 'Escape') { e.preventDefault(); close(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? -1 : 1)); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? 1 : -1)); }
}, true);

// ---------------------------------------------------------- the lessons' list (the home's レッスン tab)
const TECH_G = { b: 1, p: 2, c: 3, n: 4 };
function listHtml(D0) {
  const D = {}; LES_ORDER.forEach(id => { if (D0[lesKey(id)]) D[id] = 1; });
  const got = LES_ORDER.filter(id => D[id]).length;
  const rd = done(), rulesDone = !!rd._finish;
  const card = (id, k) => `<button type="button" class="lescard${D[id] ? ' done' : ''}" data-les="${id}" style="--i:${k}"><span class="lespic"><canvas data-c="${id}"></canvas></span>
    <span class="lestx"><small class="num">${esc(t('l.no', { n: k + 1 }))} · ${esc(t('tech.' + TECH_G[id[0]]))}</small><b>${esc(t('l.' + id))}</b><span class="lesd">${esc(t('l.' + id + '.s'))}</span>
    <span class="lesst">${D[id] ? `<em class="ok">✓ ${esc(t('l.cleared'))}</em>` : `<em>${esc(t('l.three'))}</em>`}</span></span></button>`;
  return `<div class="card vpanel lespanel"><div class="vhead"><h2><svg viewBox="0 0 24 24" class="hic"><path d="M4 6.5C6.5 5 9.5 5 12 6.8 14.5 5 17.5 5 20 6.5V19c-2.5-1.5-5.5-1.5-8 .3-2.5-1.8-5.5-1.8-8-.3z"/><path d="M12 6.8v12.5"/></svg>${esc(t('les.title'))}</h2><span class="vsub">${esc(t('les.sub'))}</span><span class="vchip"><b class="num">${got}</b>/${LES_ORDER.length}</span></div>
    <div class="stbar"><span class="lvpb"><i style="width:${(got / LES_ORDER.length * 100).toFixed(1)}%"></i></span><b class="num">${got} / ${LES_ORDER.length}</b></div>
    <button type="button" class="lesrules${rulesDone ? ' done' : ''}" data-rules="1"><span class="lric"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 1 1 3.8 2.6c-.7.3-1.1.9-1.1 1.6v.8"/><circle cx="12" cy="17.3" r=".6" fill="currentColor"/></svg></span><span><b>${esc(t('les.rules'))}</b><small>${esc(t('les.rulesS'))}</small></span>${rulesDone ? '<em class="ok">✓</em>' : ''}</button>
    ${['b', 'p', 'c', 'n'].map(g => `<section class="lesg"><div class="stgh"><b>${esc(t('g.' + (g === 'p' ? 'p' : g)))}</b><span>${esc(t('tech.' + TECH_G[g] + '.s'))}</span></div><div class="lesgrid">${LES_ORDER.filter(id => id[0] === g).map(id => card(id, LES_ORDER.indexOf(id))).join('')}</div></section>`).join('')}</div>`;
}
function wireList(host, onPick) {
  host.querySelectorAll('[data-les]').forEach(b => b.onclick = () => onPick(b.dataset.les));
  const r = host.querySelector('[data-rules]'); if (r) r.onclick = () => open(0);
  lesLoad().then(L => { if (!L) return; host.querySelectorAll('canvas[data-c]').forEach(cv => { const id = cv.dataset.c, B0 = L[id].b[0], pos = posOf(B0), tg = targetsOf(pos.P, pos.st);
    HB.thumb(cv, pos.P, A.M && A.M.boardPal ? A.M.boardPal() : null, { mask: pos.st.open, flags: pos.st.flag, ring: B0.from || [] }); }); });
}
const firstOfTech = k => LES_ORDER.find(id => TECH_G[id[0]] === k) || 'b1';
window.MinesRules = { open, close, lesson, listHtml, wireList, firstOfTech, lessonCount: () => LES_ORDER.length, get page() { return page; }, get pages() { return PAGES; }, get live() { return live; }, LES_ORDER };
})();
