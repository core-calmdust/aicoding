/* BITBOX ARCADE — the game list (こあ2 2026-12-13「ゲームの一覧をリッチな感じのデザインで作って、上のメニューバーから選択する形式
   ではなく、画面中にアイコンを配置して筐体表示と一覧表示の切り替えをできるようにしたい」). claude/bitbox-spec.md §1.
   The hall has two views, switched by the pill at its top left (#viewSw), the L key or a pad's SELECT: the row of 3D
   cabinets, and this list — one card a game, printed with that game's own cabinet art: its side panel as a poster, its
   marquee, its tube running its attract loop, its number on the collector's plate, its screen (YOKO / TATE), its genre
   and a line on it (js/lib-i18n.js), and the ALPHA sash for an alpha. A card's art is painted from the same draw functions
   the cabinet's sheets use (app.js artFor: marquee, side, front), once, when the card first comes into view and the game's
   art is complete; the tubes of the cards in view run at 30 pictures a second (the hall's 3D is not drawn meanwhile).
   app.js hands its pieces over with BBLib.init(hooks) and asks BBLib.open / close / step. */
(function () {
'use strict';
let H = null;                       // app.js: { list, art(id), game(id), current(), ready(id), run(gm, n), live, T, theme(id), pick(id, play), shown(on) }
let on = false, filt = 'all', sel = 0, built = false;
const cards = {};                   // id → { el, scr (canvas), poster, mq, painted, vis }
const inView = new Set();
const POSTER = [360, 926], MQ = [720, 180];
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lang = () => document.documentElement.lang || 'en';
const blurb = id => { const b = (window.BB_LIB && BB_LIB.BLURB[id]) || null; return b ? (b[lang()] || b.en || '') : ''; };
const genre = id => (window.BB_LIB && BB_LIB.GENRE[id]) || '';
const shownList = () => H.list.filter(e => filt === 'all' || e.ori === filt);
const ICON_PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
const ICON_CAB = '<svg viewBox="0 0 24 24"><path d="M7 21V4.5A1.5 1.5 0 0 1 8.5 3h7A1.5 1.5 0 0 1 17 4.5V21M7 8h10M9 10.5h6v4H9zM6 16.5h12M10 19h4"/></svg>';

function build() {
  built = true;
  const g = $('libGrid');
  g.innerHTML = H.list.map((e, i) => {
    const th = H.theme(e.id), no = String((window.BB_LIST || []).findIndex(x => x.id === e.id) + 1).padStart(2, '0');
    return `<article class="lc${e.alpha ? ' al' : ''}" data-id="${e.id}" data-ori="${e.ori}" style="--tb:${th.body};--tt:${th.trim};--ti:${th.ink}" tabindex="-1">
  <div class="lcPo"><canvas width="${POSTER[0]}" height="${POSTER[1]}"></canvas><span class="lcNo">No.${no}</span><span class="lcHere" data-t="nowAt"></span></div>
  <div class="lcMain">
    <div class="lcMq"><canvas width="${MQ[0]}" height="${MQ[1]}"></canvas><i></i></div>
    <div class="lcTube"><div class="lcScr"><canvas class="${e.ori}" width="${e.ori === 'tate' ? 240 : 320}" height="${e.ori === 'tate' ? 320 : 240}"></canvas><i class="sl"></i><i class="gl"></i></div></div>
    <div class="lcTags" dir="ltr"><span class="ori">${e.ori === 'tate' ? 'TATE' : 'YOKO'}</span><span class="gen">${esc(genre(e.id))}</span></div>
  </div>
  <div class="lcFoot">
    <h3 dir="ltr">${esc(e.title)}</h3>
    <p class="lcTx"></p>
    <div class="lcAct"><button class="lcPlay">${ICON_PLAY}<span data-t="play"></span></button><button class="lcSee">${ICON_CAB}<span data-t="seeCab"></span></button></div>
  </div>
  ${e.alpha ? '<b class="lcAlpha" aria-label="alpha">α ALPHA</b>' : ''}
</article>`;
  }).join('');
  g.querySelectorAll('.lc').forEach(el => {
    const id = el.dataset.id;
    const [po, mq, scr] = el.querySelectorAll('canvas');
    cards[id] = { el, poster: po, mq, scr, painted: false };
    el.querySelector('.lcPlay').onclick = ev => { ev.stopPropagation(); H.pick(id, true); };
    el.querySelector('.lcSee').onclick = ev => { ev.stopPropagation(); H.pick(id, false); };
    el.onclick = () => H.pick(id, false);
    el.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') focusId(id, false); });
  });
  // the chips: all / landscape / portrait
  $('libChips').querySelectorAll('button').forEach(b => b.onclick = () => setFilt(b.dataset.f));
  // only the cards in view are painted and run
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { for (const en of es) { const id = en.target.dataset.id; if (en.isIntersecting) inView.add(id); else inView.delete(id); } }, { root: $('lib'), rootMargin: '120px 0px' });
    g.querySelectorAll('.lc').forEach(el => io.observe(el));
  } else H.list.forEach(e => inView.add(e.id));
  words();
}
// the words (the language may have changed since it was built)
function words() {
  if (!built) return;
  $('lib').querySelectorAll('[data-t]').forEach(e => { e.textContent = H.T(e.dataset.t); });
  for (const e of H.list) { const c = cards[e.id]; if (c) c.el.querySelector('.lcTx').textContent = blurb(e.id); }
  count();
}
function count() { $('libCnt').textContent = H.T('titles').replace('{n}', shownList().length); }
function setFilt(f) {
  filt = f;
  $('libChips').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
  for (const e of H.list) cards[e.id].el.hidden = !(f === 'all' || e.ori === f);
  const L = shownList(); if (!L.some(e => e.id === (L[sel] || {}).id)) sel = 0;
  count(); mark();
}
// a card's printed art: the poster (the side panel, else a plain one), the marquee
function paint(e) {
  const c = cards[e.id], a = H.art(e.id); if (!c || !a) return;
  const th = H.theme(e.id);
  const [pw, ph] = POSTER, pg = c.poster.getContext('2d');
  pg.setTransform(1, 0, 0, 1, 0, 0); pg.clearRect(0, 0, pw, ph);
  const safe = { w: pw, h: ph, span: () => [0, pw], box: () => ({ x0: 0, x1: pw, cx: pw / 2, w: pw }) };
  let ok = false;
  try { pg.save(); ok = a.side(pg, pw, ph, 'L', safe) !== false; pg.restore(); } catch (err) { ok = false; }
  if (!ok) plainPoster(pg, pw, ph, a, th);
  const mg = c.mq.getContext('2d'); mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, MQ[0], MQ[1]);
  try { mg.save(); a.marquee(mg, MQ[0], MQ[1]); mg.restore(); } catch (err) {}
  c.painted = true; c.el.classList.add('ready');
}
// a game without printed side art (SHADOWPLAY for now): its colours, a halftone, its title screen in a frame and its logo
function plainPoster(g, w, h, a, th) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, th.body); gr.addColorStop(1, th.ink); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.save(); g.globalAlpha = 0.18; g.fillStyle = th.trim;
  for (let y = 0; y < h; y += 14) for (let x = (y / 14) % 2 * 7; x < w; x += 14) { const r = 1 + 4.5 * (y / h); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.restore();
  const s = a.screenCanvas, sw = w * 0.8, sh = sw * s.height / s.width, sx = (w - sw) / 2, sy = h * 0.2;
  g.fillStyle = th.ink; g.fillRect(sx - 10, sy - 10, sw + 20, sh + 20); g.strokeStyle = th.trim; g.lineWidth = 4; g.strokeRect(sx - 10, sy - 10, sw + 20, sh + 20);
  g.imageSmoothingEnabled = false; g.drawImage(s, sx, sy, sw, sh);
  if (a.front) { g.save(); a.front(g, w / 2, h * 0.74, w * 0.9, h * 0.18); g.restore(); }
}
// the tube: the game's attract loop (its own still, run by app.js runStill); the game in front of the hall shows its live screen
let acc = 0;
function tick(dt) {
  if (!on) return;
  acc += dt; if (acc < 1000 / 30 - 2) return;
  const n = Math.min(8, Math.round(acc / (1000 / 60))); acc = 0;
  let painted = 0;
  for (const e of H.list) {
    const c = cards[e.id]; if (!c || c.el.hidden || !inView.has(e.id)) continue;
    if (!c.painted && painted < 1 && H.ready(e.id)) { paint(e); painted++; }   // one card's art a picture at most
    const gm = H.game(e.id); if (!gm) continue;
    const cur = H.current() === gm, src = cur ? H.live : H.art(e.id).screenCanvas;
    if (!cur) H.run(gm, n);
    const g = c.scr.getContext('2d'); g.imageSmoothingEnabled = false;
    if (src.width === c.scr.width && src.height === c.scr.height) g.drawImage(src, 0, 0);
  }
}
// keyboard / pad: ← → ↑ ↓ along the grid, A / START plays, B / SELECT back to the cabinets
function cols() {
  const L = shownList(), els = L.map(e => cards[e.id].el); if (els.length < 2) return 1;
  const t0 = els[0].offsetTop; let n = 0; for (const el of els) { if (el.offsetTop !== t0) break; n++; } return Math.max(1, n);
}
function focusId(id, scroll = true) { const i = shownList().findIndex(e => e.id === id); if (i >= 0) { sel = i; mark(scroll); } }
function mark(scroll) {
  const L = shownList();
  for (const e of H.list) cards[e.id].el.classList.toggle('sel', L[sel] && L[sel].id === e.id);
  if (scroll && L[sel]) cards[L[sel].id].el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  const cur = H.current();
  for (const e of H.list) cards[e.id].el.classList.toggle('here', cur && cur.id === e.id);
}
function step(IN) {
  if (!on) return false;
  const L = shownList(), n = L.length; if (!n) return true;
  const c = cols(); let d = 0;
  if (IN.p('l')) d = -1; else if (IN.p('r')) d = 1; else if (IN.p('u')) d = -c; else if (IN.p('d')) d = c;
  if (d) { const to = sel + d; if (to >= 0 && to < n) { sel = to; mark(true); if (window.Chip) Chip.sfx('move'); } }
  else if (IN.p('a') || IN.p('st')) H.pick(L[sel].id, true);
  else if (IN.p('b') || IN.p('sel')) close(true);
  return true;
}
function open() {
  if (on) return;
  if (!built) build(); else words();
  on = true;
  const cur = H.current(); filt = 'all'; setFilt('all'); focusId(cur && cur.id, false);
  $('lib').hidden = false; document.body.classList.add('lib');
  $('lib').scrollTop = 0;
  requestAnimationFrame(() => { const L = shownList(); if (L[sel]) cards[L[sel].id].el.scrollIntoView({ block: 'center' }); });
  sw(); H.shown(true);
}
function close(back) {
  if (!on) return;
  on = false; $('lib').hidden = true; document.body.classList.remove('lib'); sw(); H.shown(false);
  if (back && window.Chip) Chip.sfx('select');
}
function sw() { $('viewSw').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.v === 'list') === on)); }
function init(h) {
  H = h;
  $('viewSw').querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); if (b.dataset.v === 'list') open(); else close(true); });
}
window.BBLib = { init, open, close, step, tick, words, get on() { return on; }, mark: () => { if (on) mark(false); } };
})();
