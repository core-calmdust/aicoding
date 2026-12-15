/* BITBOX ARCADE — the game list (こあ2 2026-12-13「ゲームの一覧をリッチな感じのデザインで作って、上のメニューバーから選択する形式
   ではなく、画面中にアイコンを配置して筐体表示と一覧表示の切り替えをできるようにしたい」). claude/bitbox-spec.md §1.
   The hall has two views, switched by the two icons at its top left (#viewSw), the L key or a pad's SELECT: the row of 3D
   cabinets, and this list.
   v2 (こあ2 2026-12-13「文字はドットじゃなくて良い・切り替えボタンはアイコンでBITBOXのデザインに合うように・とにかくリッチに・
   大百科のゲーム一覧と今の中間くらいの情報量で（本数もめちゃ増やす予定なので）」): a grid of small tiles — each a little cabinet
   front: its marquee, its tube, its title, screen (YOKO / TATE), genre and number, the ALPHA sash — and beside it (PC) or
   rising from the bottom (phone) the chosen game's showcase: its marquee, its side panel as a poster, its tube running
   large, its line (js/lib-i18n.js) and the buttons. Many games fit: the tiles are small, the words of a game are only in
   the showcase, and a search box and the screen chips narrow the grid.
   Art: a tile's marquee and the showcase's poster are painted from the same draw functions the cabinet's sheets use (app.js
   artFor: marquee, side, front), once, when the tile first comes into view and the game's art is complete. Tubes: a tile
   shows one picture of its game's attract loop (taken when painted); only the chosen game (and the tile under the mouse)
   runs, at 30 pictures a second — so the list costs the same with 12 games or 100. The hall's 3D is not drawn meanwhile.
   Colours (こあ2 2026-12-13「ネオンっぽいので、もっとロゴのカラーテーマを活かした家庭用機っぽいデザインで」): the logo's cream,
   ink rims with hard ink shadows and the cube's pink / cyan / yellow (app.css #lib).
   app.js hands its pieces over with BBLib.init(hooks) and asks BBLib.open / close / step / tick / esc. */
(function () {
'use strict';
let H = null;                       // app.js: { list, art(id), game(id), current(), ready(id), run(gm, n), live, T, theme(id), pick(id, play), shown(on) }
let on = false, filt = 'all', q = '', sel = 0, selId = null, built = false, hov = null, sheet = false;   // selId: the game chosen (kept through the filters)
const tiles = {};                   // id → { el, mq (canvas), scr (canvas), painted, shot }
const inView = new Set();
const POSTER = [360, 926], MQ = [720, 180];
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lang = () => document.documentElement.lang || 'en';
const blurb = id => { const b = (window.BB_LIB && BB_LIB.BLURB[id]) || null; return b ? (b[lang()] || b.en || '') : ''; };
const genre = id => (window.BB_LIB && BB_LIB.GENRE[id]) || '';
const noOf = id => String((window.BB_LIST || []).findIndex(x => x.id === id) + 1).padStart(2, '0');
const fold = s => String(s).toLowerCase().normalize('NFKC');
const match = e => !q || fold(e.title + ' ' + genre(e.id) + ' ' + blurb(e.id)).includes(q);
const shownList = () => H.list.filter(e => (filt === 'all' || e.ori === filt) && match(e));
// a short landscape screen (a phone held sideways, turned or not): the list lays itself out by the page's own size, which on
// a turned phone (body.rot) is not the window's, so a class (#lib.ls) and not a media query
let ls = false;
const phone = () => ls || matchMedia('(max-width:860px)').matches;
const ICON_PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
const ICON_CAB = '<svg viewBox="0 0 24 24"><path d="M7 21V4.5A1.5 1.5 0 0 1 8.5 3h7A1.5 1.5 0 0 1 17 4.5V21M7 8h10M9 10.5h6v4H9zM6 16.5h12M10 19h4"/></svg>';
const ICON_X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ORI = o => o === 'tate' ? '<i class="ot"></i>TATE' : '<i class="oy"></i>YOKO';

function build() {
  built = true;
  const g = $('libGrid');
  g.innerHTML = H.list.map(e => {
    const th = H.theme(e.id), tate = e.ori === 'tate';
    return `<article class="lt${e.pre ? ' al pre' : e.alpha ? ' al' : ''}" data-id="${e.id}" role="option" style="--tb:${th.body};--tt:${th.trim};--ti:${th.ink}" tabindex="-1">
  <div class="ltBz"><div class="ltMq"><canvas width="${MQ[0]}" height="${MQ[1]}"></canvas><i></i></div>
  <div class="ltScr ${e.ori}"><canvas width="${tate ? 240 : 320}" height="${tate ? 320 : 240}"></canvas><i class="sl"></i><i class="gl"></i></div></div>
  <div class="ltFt"><h3 dir="ltr">${esc(e.title)}</h3><div class="ltMeta" dir="ltr"><span class="ori">${ORI(e.ori)}</span><span class="gen">${esc(genre(e.id))}</span><b>${noOf(e.id)}</b></div></div>
  ${e.pre ? '<b class="ltAlpha" aria-label="pre-alpha">PRE-ALPHA</b>' : e.alpha ? '<b class="ltAlpha" aria-label="alpha">ALPHA</b>' : ''}<span class="ltHere"></span>
</article>`;
  }).join('');
  g.querySelectorAll('.lt').forEach(el => {
    const id = el.dataset.id, [mq, scr] = el.querySelectorAll('canvas');
    tiles[id] = { el, mq, scr, painted: false, shot: false };
    el.onclick = () => choose(id, true);
    el.ondblclick = () => { if (!phone()) H.pick(id, true); };
    el.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') hov = id; });
    el.addEventListener('pointerleave', () => { if (hov === id) { hov = null; shoot(id); } });
  });
  // the showcase: one for the game chosen, filled by show()
  $('libDet').innerHTML = `<div class="ldBg"><canvas width="${POSTER[0]}" height="${POSTER[1]}"></canvas></div>
  <button class="ldX" aria-label="close">${ICON_X}</button>
  <div class="ldMq"><canvas width="${MQ[0]}" height="${MQ[1]}"></canvas><i></i></div>
  <div class="ldStage"><div class="ldPo"><canvas width="${POSTER[0]}" height="${POSTER[1]}"></canvas><span class="ldNo"></span></div>
    <div class="ldTube"><div class="ldScr"><canvas></canvas><i class="sl"></i><i class="gl"></i></div></div></div>
  <div class="ldInfo"><div class="ldTags" dir="ltr"></div><h3 dir="ltr"></h3><p class="ldTx"></p>
    <div class="ldAct"><button class="ldPlay">${ICON_PLAY}<span data-t="play"></span></button><button class="ldSee">${ICON_CAB}<span data-t="seeCab"></span></button></div></div>`;
  const d = $('libDet');
  d.querySelector('.ldPlay').onclick = () => { const L = shownList(); if (L[sel]) H.pick(L[sel].id, true); };
  d.querySelector('.ldSee').onclick = () => { const L = shownList(); if (L[sel]) H.pick(L[sel].id, false); };
  d.querySelector('.ldX').onclick = () => openSheet(false);
  $('libVeil').onclick = () => openSheet(false);
  // the chips (all / landscape / portrait) and the search box
  $('libChips').querySelectorAll('button').forEach(b => b.onclick = () => setFilt(b.dataset.f));
  const qi = $('libQ');
  qi.oninput = () => { q = fold(qi.value.trim()); refilter(); };
  qi.onkeydown = e => { if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); qi.blur(); } };
  // only the tiles in view are painted
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { for (const en of es) { const id = en.target.dataset.id; if (en.isIntersecting) inView.add(id); else inView.delete(id); } }, { root: $('libGrid'), rootMargin: '200px' });
    g.querySelectorAll('.lt').forEach(el => io.observe(el));
  } else H.list.forEach(e => inView.add(e.id));
  words();
}
// the words (the language may have changed since it was built)
function words() {
  if (!built) return;
  $('lib').querySelectorAll('[data-t]').forEach(e => { e.textContent = H.T(e.dataset.t); });
  $('libQ').placeholder = H.T('find'); $('libQ').setAttribute('aria-label', H.T('find'));
  $('libDet').querySelector('.ldX').setAttribute('aria-label', H.T('close'));
  count(); show(true);
}
function count() { $('libCnt').textContent = H.T('titles').replace('{n}', shownList().length); }
function setFilt(f) {
  filt = f;
  $('libChips').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
  refilter();
}
function refilter() {
  const keep = selId || (H.current() || {}).id;
  for (const e of H.list) tiles[e.id].el.hidden = !((filt === 'all' || e.ori === filt) && match(e));
  const L = shownList(); sel = Math.max(0, L.findIndex(e => e.id === keep)); if (L.some(e => e.id === keep)) selId = keep;
  $('libNone').hidden = L.length > 0; $('libDet').hidden = !L.length;
  count(); mark(false); show();
}
// a tile's printed art: its marquee; its tube shows one picture of the game's attract loop
function paint(e) {
  const t = tiles[e.id], a = H.art(e.id); if (!t || !a) return;
  const mg = t.mq.getContext('2d'); mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, MQ[0], MQ[1]);
  try { mg.save(); a.marquee(mg, MQ[0], MQ[1]); mg.restore(); } catch (err) {}
  t.painted = true; t.el.classList.add('ready');
  shoot(e.id);
}
function shoot(id) {
  const t = tiles[id], gm = H.game(id); if (!t || !gm) return;
  if (H.current() !== gm) H.run(gm, 0);
  copy(t.scr, H.current() === gm ? H.live : H.art(id).screenCanvas);
  t.shot = true;
}
// (the tiles are 320×240 / 240×320 whatever the game's screen: a 640×480 game's picture is halved into them, smoothly)
function copy(dst, src) {
  if (!src) return;
  const g = dst.getContext('2d');
  if (src.width === dst.width && src.height === dst.height) { g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0); return; }
  if (src.width * dst.height !== src.height * dst.width) return;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, dst.width, dst.height);
}
// the side panel as a poster (a game without printed side art — SHADOWPLAY for now — gets a plain one)
function poster(cv, e) {
  const a = H.art(e.id), th = H.theme(e.id), [pw, ph] = POSTER, pg = cv.getContext('2d');
  pg.setTransform(1, 0, 0, 1, 0, 0); pg.clearRect(0, 0, pw, ph);
  const safe = { w: pw, h: ph, span: () => [0, pw], box: () => ({ x0: 0, x1: pw, cx: pw / 2, w: pw }) };
  let ok = false;
  try { pg.save(); ok = a.side(pg, pw, ph, 'L', safe) !== false; pg.restore(); } catch (err) { ok = false; }
  if (!ok) plainPoster(pg, pw, ph, a, th);
}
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
// the showcase of the chosen game
let shownId = null, shownArt = false;
function show(force) {
  if (!built) return;
  const e = shownList()[sel]; if (!e) return;
  const d = $('libDet'), th = H.theme(e.id), ready = H.ready(e.id);
  if (e.id === shownId && (shownArt || !ready) && !force) return;
  const fresh = e.id !== shownId; shownId = e.id;
  const here = !!H.current() && H.current().id === e.id;
  d.style.setProperty('--tb', th.body); d.style.setProperty('--tt', th.trim); d.style.setProperty('--ti', th.ink);   // (not cssText: fit's --dc stays)
  d.classList.toggle('al', !!(e.alpha || e.pre)); d.classList.toggle('pre', !!e.pre); d.classList.toggle('here', here);
  d.dataset.ori = e.ori;
  if (fresh) { d.classList.remove('in'); void d.offsetWidth; d.classList.add('in'); }
  d.querySelector('h3').textContent = e.title;
  d.querySelector('.ldTx').textContent = blurb(e.id);
  d.querySelector('.ldNo').textContent = 'No.' + noOf(e.id);
  d.querySelector('.ldTags').innerHTML = `<span class="ori">${ORI(e.ori)}</span>${genre(e.id) ? `<span class="gen">${esc(genre(e.id))}</span>` : ''}${e.pre ? '<span class="al">PRE-ALPHA</span>' : e.alpha ? '<span class="al">ALPHA</span>' : ''}${here ? `<span class="hr">${esc(H.T('nowAt'))}</span>` : ''}`;
  const sc = d.querySelector('.ldScr canvas'), tate = e.ori === 'tate';
  if (sc.width !== (tate ? 240 : 320)) { sc.width = tate ? 240 : 320; sc.height = tate ? 320 : 240; }
  sc.className = e.ori;
  const t = tiles[e.id]; if (t && t.shot) copy(sc, t.scr);
  shownArt = false;
  if (ready) {
    const bg = d.querySelector('.ldBg canvas'), po = d.querySelector('.ldPo canvas');
    poster(po, e); const bgc = bg.getContext('2d'); bgc.clearRect(0, 0, POSTER[0], POSTER[1]); bgc.drawImage(po, 0, 0);
    const mq = d.querySelector('.ldMq canvas'), mg = mq.getContext('2d'); mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, MQ[0], MQ[1]);
    const a = H.art(e.id); try { mg.save(); a.marquee(mg, MQ[0], MQ[1]); mg.restore(); } catch (err) {}
    shownArt = true; d.classList.add('ready');
  } else d.classList.remove('ready');
}
let acc = 0;
function tick(dt) {
  if (!on) return;
  acc += dt; if (acc < 1000 / 30 - 2) return;
  const n = Math.min(8, Math.round(acc / (1000 / 60))); acc = 0;
  let painted = 0;
  for (const e of H.list) {
    const t = tiles[e.id]; if (!t || t.el.hidden || !inView.has(e.id)) continue;
    if (!t.painted && painted < 1 && H.ready(e.id)) { paint(e); painted++; }   // one tile's art a picture at most
    else if (t.painted && !t.shot && H.game(e.id)) shoot(e.id);
  }
  if (!shownArt) show();
  // the tubes that run: the chosen game's (in the showcase and on its tile) and the one under the mouse
  const L = shownList(), cur = H.current(), run = new Set();
  if (L[sel]) run.add(L[sel].id);
  if (hov) run.add(hov);
  for (const id of run) {
    const gm = H.game(id); if (!gm) continue;
    const src = cur === gm ? H.live : H.art(id).screenCanvas;
    if (cur !== gm) H.run(gm, n);
    const t = tiles[id]; if (t && !t.el.hidden) copy(t.scr, src);
    if (L[sel] && id === L[sel].id) copy($('libDet').querySelector('.ldScr canvas'), src);
  }
}
// keyboard / pad: ← → ↑ ↓ along the grid, A / START plays, B / SELECT back (closes the showcase first on a phone)
function cols() {
  if (ls) return 1;
  const L = shownList(), els = L.map(e => tiles[e.id].el); if (els.length < 2) return 1;
  const t0 = els[0].offsetTop; let n = 0; for (const el of els) { if (el.offsetTop !== t0) break; n++; } return Math.max(1, n);
}
function choose(id, byTap) {
  const i = shownList().findIndex(e => e.id === id); if (i < 0) return;
  const was = sel; sel = i; selId = id; mark(!byTap); show();
  if (byTap && phone()) openSheet(true);
  if (was !== i && window.Chip) Chip.sfx('move');
}
function mark(scroll) {
  if (!built) return;
  const L = shownList(), cur = H.current();
  for (const e of H.list) {
    const el = tiles[e.id].el, s = !!L[sel] && L[sel].id === e.id;
    el.classList.toggle('sel', s); el.classList.toggle('here', !!cur && cur.id === e.id); el.setAttribute('aria-selected', s);
  }
  if (scroll && L[sel]) reveal(tiles[L[sel].id].el, false);
}
// bring a tile into view by scrolling the grid alone: scrollIntoView also scrolled the body, and on a phone turned
// sideways (body.rot, the hidden sheet below it) that slid the whole page up past the header
function reveal(el, mid) {
  const g = $('libGrid'), gr = g.getBoundingClientRect(), r = el.getBoundingClientRect();
  const rot = document.body.classList.contains('rot');   // turned: the page's down is the window's left, its right the window's down
  // the grid scrolls down, or (#lib.ls) along one row to the right
  const top = ls ? (rot ? r.top - gr.top : r.left - gr.left) : (rot ? gr.right - r.right : r.top - gr.top);
  const h = ls !== rot ? r.width : r.height, gh = ls ? g.clientWidth : g.clientHeight, at = ls ? g.scrollLeft : g.scrollTop;
  let to = at;
  if (mid) to += top - (gh - h) / 2;
  else if (top < 8) to += top - 8;
  else if (top + h > gh - 8) to += Math.min(top - 8, top + h - gh + 8);   // a tile taller than the grid shows its top
  if (to !== at) g.scrollTo({ [ls ? 'left' : 'top']: Math.max(0, to), behavior: mid ? 'auto' : 'smooth' });
}
// the short landscape layout: one row of tiles across, as tall as the room under the bar allows
function fit() {
  if (!on) return;
  const lib = $('lib'), w = lib.clientWidth, h = lib.clientHeight;
  const was = ls; ls = w > h * 1.2 && h < 560 && matchMedia('(pointer:coarse)').matches;   // a short window on a PC keeps its showcase beside the grid
  lib.classList.toggle('ls', ls);
  lib.classList.toggle('lsN', ls && w < 760);   // too narrow for the title beside the chips and the search
  const g = $('libGrid');
  if (ls) {
    const L = shownList(), el = L.length && tiles[L[0].id].el;
    if (el) {
      // a tile's height is its tube's width plus a fixed part (rim, bezel, the name): size it to the row's height
      const room = g.clientHeight - 24, cw = el.querySelector('.ltScr').clientWidth || 1;   // marquee 4:1 + tube 4:3 = cw tall
      const tw = Math.max(128, Math.min(260, Math.floor(el.offsetWidth - cw + room - (el.offsetHeight - cw))));
      if (Math.abs(tw - (parseFloat(g.style.getPropertyValue('--tw')) || 0)) > 1) g.style.setProperty('--tw', tw + 'px');
    }
    // the showcase's left column (marquee over poster and tube) only as wide as lets it stand in the panel's height
    const d = $('libDet'), mq = d.querySelector('.ldMq'), st = d.querySelector('.ldStage');
    d.style.removeProperty('--dc');
    const cs = getComputedStyle(d), inner = d.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const room = d.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 8, col = mq.offsetHeight + 12 + st.offsetHeight;
    if (mq.offsetWidth && col > room) d.style.setProperty('--dc', Math.max(inner * 0.34, Math.floor(mq.offsetWidth * room / col)) + 'px');
  } else { g.style.removeProperty('--tw'); $('libDet').style.removeProperty('--dc'); }
  if (was !== ls) { if (sheet && !phone()) openSheet(false); const L = shownList(); if (L[sel]) reveal(tiles[L[sel].id].el, true); }
}
function openSheet(o) {
  sheet = !!o && phone();
  $('libDet').classList.toggle('open', sheet); $('libVeil').hidden = !sheet; document.body.classList.toggle('libSheet', sheet);
}
function step(IN) {
  if (!on) return false;
  const L = shownList(), n = L.length; if (!n) { if (IN.p('b') || IN.p('sel')) close(true); return true; }
  const c = cols(); let d = 0;
  if (IN.p('l')) d = -1; else if (IN.p('r')) d = 1; else if (IN.p('u')) d = -c; else if (IN.p('d')) d = c;
  if (d && !sheet) { const to = sel + d; if (to >= 0 && to < n) { sel = to; selId = L[to].id; mark(true); show(); if (window.Chip) Chip.sfx('move'); } }
  else if (IN.p('a') || IN.p('st')) { if (phone() && !sheet) openSheet(true); else H.pick(L[sel].id, true); }
  else if (IN.p('b') || IN.p('sel')) { if (sheet) openSheet(false); else close(true); }
  return true;
}
// Esc: closes the showcase on a phone, clears the search; else (false) app.js closes the list
function escKey() {
  if (sheet) { openSheet(false); return true; }
  if (document.activeElement === $('libQ') && $('libQ').value) { $('libQ').value = ''; q = ''; refilter(); return true; }
  return false;
}
function open() {
  if (on) return;
  if (!built) build(); else words();
  on = true;
  const cur = H.current(); $('libQ').value = ''; q = ''; filt = 'all'; selId = cur && cur.id;
  $('libChips').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === 'all'));
  refilter();
  $('lib').hidden = false; document.body.classList.add('lib');
  openSheet(false); fit(); mark(false); show(true); fit();
  requestAnimationFrame(() => { const L = shownList(); if (L[sel]) reveal(tiles[L[sel].id].el, true); });
  sw(); H.shown(true);
}
function close(back) {
  if (!on) return;
  on = false; openSheet(false); $('lib').hidden = true; document.body.classList.remove('lib'); sw(); H.shown(false);
  if (document.activeElement === $('libQ')) $('libQ').blur();
  if (back && window.Chip) Chip.sfx('select');
}
function sw() { $('viewSw').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.v === 'list') === on)); }
// the switch's names (it has only icons): its tooltip and what a screen reader says
function swWords() { $('viewSw').querySelectorAll('button').forEach(b => { const t = H.T(b.dataset.tt); b.title = t; b.setAttribute('aria-label', t); }); }
function init(h) {
  H = h;
  $('viewSw').querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); if (b.dataset.v === 'list') open(); else close(true); });
  addEventListener('resize', () => { requestAnimationFrame(fit); if (sheet && !phone()) openSheet(false); });
  swWords();
}
window.BBLib = { init, open, close, step, tick, esc: escKey, words: () => { swWords(); words(); }, get on() { return on; }, mark: () => { if (on) { mark(false); show(true); } }, fit };
})();
