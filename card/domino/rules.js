/* ドミノ — the hands-on rules tour of the 2D page (domino/rules.js, shared/ruletour.js)
   An intro (history / how to win / culture), then one idea per page on a small table: pick a double, join a tile to an end,
   a tile that fits both ends, what to do when nothing fits, count the points of a domino, who wins a blocked hand, score in
   All Fives, find your partner. Answers come from engine.js. Texts: DOMINO_I18N 'r.*'. */
(function () {
'use strict';
const A = window.DmApp, E = window.DominoEngine, LY = window.DominoLayout, TL = window.DominoTiles, $ = s => document.querySelector(s);
const esc = s => A.esc(s), t = (k, v) => A.t(k, v);
const R = (id, k, v) => t('r.' + id + '.' + k, v);
const IMG = '../../images/atlas/domino.webp';
const T = (a, b) => E.tid(a, b);
// a small layout: tiles played in order [seat, a, b, arm] on a fresh hand (the hands only hold what is played)
function lay(rule, seq) {
  const M = E.newMatch({ rule, players: 2 }); M.hand = 1;
  const hands = [[], []]; seq.forEach(([s, a, b]) => hands[s].push(T(a, b)));
  const G = E.newHand(M, Math.random, { hands, bone: [], lead: seq.length ? seq[0][0] : 0 });
  for (const [s, a, b, k] of seq) { G.turn = s; E.apply(G, { t: 'play', id: T(a, b), k }); }
  G.over = false; G.res = null; return G;
}
function laySvg(G, hi) {
  const P = LY.place(G, { w: 24, h: 16 }); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  P.forEach(p => { x0 = Math.min(x0, p.cx - 1.3); x1 = Math.max(x1, p.cx + 1.3); y0 = Math.min(y0, p.cy - 1.3); y1 = Math.max(y1, p.cy + 1.3); });
  const w = Math.max(x1 - x0, 6), h = Math.max(y1 - y0, 3), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  let s = `<svg class="rlay" viewBox="${cx - w / 2} ${cy - h / 2} ${w} ${h}"><defs>${TL.defs(A.set.tiles)}</defs>`;
  P.forEach(p => { const [a, b] = E.TILES[p.id], hA = p.h1[2] === a ? p.h1 : p.h2, ang = Math.atan2(-(hA[1] - p.cy), -(hA[0] - p.cx)) * 180 / Math.PI; s += `<g transform="translate(${p.cx} ${p.cy}) rotate(${ang}) scale(.0102) translate(-100 -48)">${TL.inner(a, b, A.set.tiles)}${hi && hi.includes(p.id) ? '<rect x="-4" y="-4" width="208" height="104" rx="18" fill="none" stroke="#ffd35c" stroke-width="7"/>' : ''}</g>`; });
  return s + '</svg>';
}
const tileBtn = (a, b, i, v) => `<button type="button" class="rtob rtt" data-o="${i}">${TL.svg(a, b, { set: A.set.tiles, w: 64, v: v !== false })}</button>`;
const optBtns = opts => `<div class="rto">${opts.map((o, i) => `<button type="button" class="rtob rt-choice" data-o="${i}">${o}</button>`).join('')}</div>`;
function choose(api, host, ans, okMsg, ngMsg) {
  let done = false;
  host.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
    if (done) return;
    if ((Array.isArray(ans) ? ans : [ans]).includes(+b.dataset.o)) { done = true; b.classList.add('right'); A.sfx('ok'); api.ok(esc(okMsg)); }
    else { b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 500); A.sfx('ng'); api.ng(esc(ngMsg)); }
  });
}
const felt = h => `<div class="rtl dmrt felt-bg">${h}</div>`;
const PAGES = [
  { id: 'tiles', setup(api, host) {
    const H = [[2, 5], [4, 4], [0, 3], [1, 6], [3, 5]];
    host.innerHTML = felt(`<div class="rth-row">${H.map(([a, b], i) => tileBtn(a, b, i)).join('')}</div>`);
    choose(api, host, 1, R('tiles', 'ok'), R('tiles', 'ng'));
  } },
  { id: 'match', setup(api, host) {
    const G = lay('block', [[1, 3, 4, -1]]), H = [[2, 5], [4, 6], [0, 2], [1, 5]];
    host.innerHTML = felt(laySvg(G) + `<div class="rth-row">${H.map(([a, b], i) => tileBtn(a, b, i)).join('')}</div>`);
    choose(api, host, 1, R('match', 'ok'), R('match', 'ng'));
  } },
  { id: 'both', setup(api, host) {
    const G = lay('block', [[1, 3, 4, -1], [0, 3, 5, 0]]), H = [[1, 2], [4, 5], [0, 6], [2, 3]];
    host.innerHTML = felt(laySvg(G) + `<div class="rth-row">${H.map(([a, b], i) => tileBtn(a, b, i)).join('')}</div>`);
    choose(api, host, 1, R('both', 'ok'), R('both', 'ng'));
  } },
  { id: 'double', setup(api, host) {
    const G = lay('block', [[1, 3, 4, -1], [0, 3, 5, 0], [1, 4, 4, 1]]);
    host.innerHTML = felt(laySvg(G, [T(4, 4)]) + `<p class="rtn">${esc(R('double', 'q'))}</p>` + optBtns([esc(R('double', 'o0')), esc(R('double', 'o1'))]));
    choose(api, host, 0, R('double', 'ok'), R('double', 'ng'));
  } },
  { id: 'stuck', setup(api, host) {
    const G = lay('block', [[1, 5, 5, -1], [0, 5, 3, 0]]);
    host.innerHTML = felt(laySvg(G) + `<div class="rth-row">${[[0, 0], [1, 2], [2, 6]].map(([a, b], i) => `<span class="rtt">${TL.svg(a, b, { set: A.set.tiles, w: 56, v: true })}</span>`).join('')}</div><p class="rtn">${esc(R('stuck', 'q'))}</p>` + optBtns([esc(R('stuck', 'o0')), esc(R('stuck', 'o1')), esc(R('stuck', 'o2'))]));
    choose(api, host, 1, R('stuck', 'ok'), R('stuck', 'ng'));
  } },
  { id: 'domino', setup(api, host) {
    const rv = [[6, 6], [2, 4]], n = rv.reduce((s, [a, b]) => s + a + b, 0);
    host.innerHTML = felt(`<p class="rtn">${esc(R('domino', 'q'))}</p><div class="rth-row">${rv.map(([a, b]) => `<span class="rtt">${TL.svg(a, b, { set: A.set.tiles, w: 60, v: true })}</span>`).join('')}</div>` + optBtns([n - 6, n - 2, n, n + 4].map(x => `<b class="rtnum">${x}</b>`)));
    choose(api, host, 2, R('domino', 'ok', { n }), R('domino', 'ng', { n }));
  } },
  { id: 'block', setup(api, host) {
    const you = [[0, 2], [1, 1]], rv = [[6, 6], [1, 4]];
    const row = (lab, h) => `<div class="rth-row"><b class="rtlab">${esc(lab)}</b>${h.map(([a, b]) => `<span class="rtt">${TL.svg(a, b, { set: A.set.tiles, w: 52, v: true })}</span>`).join('')}</div>`;
    host.innerHTML = felt(row(t('you'), you) + row(t('ai'), rv) + `<p class="rtn">${esc(R('block', 'q'))}</p>` + optBtns([esc(t('you')), esc(t('ai'))]));
    choose(api, host, 0, R('block', 'ok', { a: 4, b: 17, d: 13 }), R('block', 'ng', { a: 4, b: 17 }));
  } },
  { id: 'fives', setup(api, host) {
    const G = lay('fives', [[1, 3, 6, -1], [0, 2, 3, 0]]), H = [[2, 4], [2, 5], [6, 1]];
    // [2|4] on the 2 → 4 + 6 = 10 · [2|5] on the 2 → 5 + 6 = 11 · [6|1] on the 6 → 2 + 1 = 3
    host.innerHTML = felt(laySvg(G) + `<p class="rtn">${esc(R('fives', 'q'))}</p><div class="rth-row">${H.map(([a, b], i) => tileBtn(a, b, i)).join('')}</div>`);
    choose(api, host, 0, R('fives', 'ok'), R('fives', 'ng'));
  } },
  { id: 'pair', setup(api, host) {
    const seat = (k, lab, cls) => `<button type="button" class="rtob rt-choice rtseat ${cls}" data-o="${k}">${esc(lab)}</button>`;
    host.innerHTML = felt(`<div class="rtpair">${seat(0, t('seat.T'), 'n')}${seat(1, t('seat.L'), 'w')}${seat(2, t('seat.R'), 'e')}<span class="rtme">${esc(t('you'))}</span></div><p class="rtn">${esc(R('pair', 'q'))}</p>`);
    choose(api, host, 0, R('pair', 'ok'), R('pair', 'ng'));
  } },
];
let tour = null;
function build() {
  if (tour) return tour;
  const m = document.createElement('div'); m.className = 'rt-mount'; $('#rulesBody').appendChild(m);
  const pages = [{ id: 'intro', title: () => esc(t('title')), body: () => '', html: () => RuleTour.intro({ img: IMG, origin: esc(t('r.origin')), players: esc(t('r.players')), time: esc(t('r.time')), history: esc(t('r.hist')), win: esc(t('r.howwin')), culture: esc(t('r.cult')), lang: A.LANG }) }];
  PAGES.forEach(P => pages.push({ id: P.id, title: () => esc(R(P.id, 't')), body: () => esc(R(P.id, 'b')), task: () => esc(R(P.id, 'task')),
    setup: api => { const b = api.board; b.innerHTML = ''; const host = document.createElement('div'); host.className = 'rth'; b.appendChild(host); P.setup(api, host); }, teardown() {} }));
  tour = RuleTour.create({ mount: m, store: 'aicoding-domino-rules', lang: () => A.LANG, aspect: () => innerWidth > 760 ? 1.15 : 1.05, grow: true,
    sound: k => A.sfx(k === 'bad' ? 'ng' : k), close: () => A.closeOv('#rulesOverlay'),
    lessons: () => { A.closeOv('#rulesOverlay'); window.DmLessons && DmLessons.open(); }, play: () => A.closeOv('#rulesOverlay'), pages });
  return tour;
}
function tabs() {
  $('#rulesTop').innerHTML = `<button type="button" class="sel" data-top="rules">${esc(t('btn.rules'))}</button><button type="button" data-top="lessons">${esc(t('btn.lesson'))}</button><button type="button" data-top="pz">${esc(t('btn.puzzle'))}</button>`;
  $('#rulesTop [data-top="lessons"]').onclick = () => { if (tour) tour.stop(); A.closeOv('#rulesOverlay'); window.DmLessons && DmLessons.open(); };
  $('#rulesTop [data-top="pz"]').onclick = () => { if (tour) tour.stop(); A.closeOv('#rulesOverlay'); window.DominoPuzzles.sheet(A.LANG, id => A.startPuzzle(id)); };
}
function open(page) {
  try { localStorage.setItem('aicoding-domino-rules-seen', '1'); } catch (e) {}
  A.openOv('#rulesOverlay');
  requestAnimationFrame(() => { tabs(); build().open(page || 0); });
}
document.getElementById('rulesOverlay').addEventListener('pointerdown', e => { if (e.target.id === 'rulesOverlay') { if (tour) tour.stop(); A.closeOv('#rulesOverlay'); } });
window.DmRules = { open, PAGES };
})();
