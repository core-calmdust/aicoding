/* さんすうクロス — the rule course (its own view since 2026-12-02; before, the generic tour in app.js).
   2026-12-02 ユーザー「ルールコースがポータルのテンプレの見た目なので、ひとふでラインのように、このゲームらしいデザインの
   ルールコースにしてほしい」. A school notebook: on PC the left half is a graph-paper sheet with the real board (app.js Board),
   the right half the steps (numbered circles on a line), the words and the task; phones stack them (board on top, words, the
   tiles, the buttons at the bottom). The same 7 steps and checks as before: intro (a ring that solves itself) → make it true
   (3 + □ = 7) → the crossing cell → from one sum to the next → the order of operations (20 shows the hint) → input and tools
   (a small self-playing demo) → ready to play. A number is written in with a pencil stroke (SVG dash, CSS only), an equation
   turns green when it holds. Right after a correct answer the つぎへ button fills (about 1.9 s) and the course moves on.
   ← → keys, swipe on phones (not on the board, the tiles or a button), Arabic mirrored. Animations are never skipped for the
   OS "reduce motion" setting (the game has no animation switch). No requestAnimationFrame loops: timers and CSS only. */
(function () {
'use strict';
const KS = ['intro', 'r1', 'r2', 'r3', 'r4', 'r5', 'last'];
const $ = (s, el) => (el || document).querySelector(s);
const SV = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const IC = {
  pencil: '<path d="M4.5 19.5l3.8-1L19 7.8a1.9 1.9 0 0 0 0-2.7l-.1-.1a1.9 1.9 0 0 0-2.7 0L5.5 15.7z"/><path d="M14.6 6.6l2.8 2.8M4.5 19.5l1-3.8"/>',
  solo: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20.5a7 7 0 0 1 14 0"/>',
  goal: '<path d="M6 21V4"/><path d="M6 4.5h11l-2.2 3.6L17 11.7H6"/>',
  rule: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 7.2v3.6M6.2 9h3.6M14.2 9h3.6M6.6 14.6l2.8 2.8M9.4 14.6l-2.8 2.8M14.2 16h3.6"/><path d="M16 14v.01M16 18v.01"/>',
  tiles: '<rect x="3" y="7" width="8" height="10" rx="2"/><rect x="13" y="7" width="8" height="10" rx="2"/><path d="M7 10.5v3M17 10.5v3"/>',
  keys: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7 9h.01M11 9h.01M15 9h.01M7 12.5h.01M11 12.5h.01M15 12.5h.01M8 16h8"/>',
  memo: '<path d="M12 20h8"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  hint: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  ng: '<path d="M7 7l10 10M17 7 7 17"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  again: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4 4.5v4h4"/>',
  star: '<path d="M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.5l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
  right: '<path d="M4 12h15M13 6l6 6-6 6"/>', down: '<path d="M12 4v15M6 13l6 6 6-6"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>', book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5M9 8h7M9 12h5"/>',
};

// a pencil resting on the sheet (decoration; colours from the skin's variables)
const PENCIL = '<svg class="mxr-pencil" viewBox="0 0 150 20" aria-hidden="true"><path class="wd" d="M22 3.5h-6L3 10l13 6.5h6z"/><path class="gr" d="M8.2 7.4 3 10l5.2 2.6z"/><rect class="bd" x="22" y="3.5" width="104" height="13"/><path class="ln" d="M22 7.8h104M22 12.2h104"/><rect class="fr" x="126" y="3" width="9" height="14"/><rect class="er" x="135" y="3" width="12" height="14" rx="3"/></svg>';
let A = null, R = {}, PG = null, page = 0, dir = 1, gen = 0, timers = [], ro = null, open_ = false, live = null, done = {};
const t = (k, v) => A.t(k, v), esc = s => A.esc(s);
const later = (fn, ms) => { const my = gen; timers.push(setTimeout(() => { if (my === gen && open_) fn(); }, ms)); };
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const rtl = () => A.lang() === 'ar';
const isPhone = () => matchMedia('(max-width:860px)').matches;

/* ---------- the boards of the pages (the same as the old tour) ---------- */
function pages() {
  const E = A.E;
  const tp = (shape, ops, ans, mask) => { const B = E.build(shape); return { v: 1, diff: 'easy', shape, W: B.W, H: B.H, ops, ans, given: ans.map((x, i) => mask[i] ? x : null), tiles: [], meta: {} }; };
  const byMap = (sh, map, opsOf, blankKeys) => { const B = E.build(sh), val = B.nodes.map(([r, c]) => map[r + ',' + c]); return { v: 1, diff: 'easy', shape: sh, W: B.W, H: B.H, ops: B.eqs.map(opsOf), ans: val, given: val.map((x, v) => blankKeys.includes(B.nodes[v].join(',')) ? null : x), tiles: [], meta: {} }; };
  // the ring: 3 + 11 = 14 / 6 × 2 = 12 across, 3 × 2 = 6 / 14 − 2 = 12 down
  const ring = blanks => byMap(E.SHAPES.ring[0], { '0,0': 3, '0,2': 11, '0,4': 14, '2,0': 2, '4,0': 6, '4,2': 2, '4,4': 12, '2,4': 2 },
    e => e.dir === 'h' ? (e.cells[0][0] === 0 ? ['+'] : ['*']) : (e.cells[0][1] === 0 ? ['*'] : ['-']), blanks);
  return [
    { k: 'intro', kind: 'read', P: ring(['0,2', '2,0', '4,2', '2,4']), demo: true },
    { k: 'r1', kind: 'task', P: tp([[0, 0, 'h', 3]], [['+']], [3, 4, 7], [1, 0, 1]), tiles: [2, 4, 5] },
    // the plus: 4 + □ = 10 across, 18 − □ = 12 down; the blank is the crossing
    { k: 'r2', kind: 'task', P: byMap(E.SHAPES.plus[0], { '2,0': 4, '2,2': 6, '2,4': 10, '0,2': 18, '4,2': 12 }, e => e.dir === 'h' ? ['+'] : ['-'], ['2,2']), tiles: [5, 6, 8], hl: 'cross' },
    // the ell: □ + 5 = 12 across, then □ × 3 = □ down
    { k: 'r3', kind: 'task', P: byMap(E.SHAPES.ell[0], { '0,0': 7, '0,2': 5, '0,4': 12, '2,0': 3, '4,0': 21 }, e => e.dir === 'h' ? ['+'] : ['*'], ['0,0', '4,0']), tiles: [7, 9, 21], hl: 'chain' },
    { k: 'r4', kind: 'task', P: tp([[0, 0, 'h', 4]], [['+', '*']], [2, 3, 4, 14], [1, 1, 1, 0]), tiles: [9, 14, 20], wrong: { 20: 'r4w' }, hl: 'order' },
    { k: 'r5', kind: 'tools', P: tp([[0, 0, 'h', 3]], [['+']], [5, 3, 8], [1, 0, 1]), demo: true },
    { k: 'last', kind: 'last', P: ring([]) },
  ];
}

/* ---------- the view ---------- */
function build() {
  const steps = KS.map((k, i) => `<button type="button" data-go="${i}"><span>${k === 'last' ? SV(IC.star) : i + 1}</span></button>`).join('');
  const d = A.dialog(`<div class="mxr" dir="${rtl() ? 'rtl' : 'ltr'}">
    <div class="mxr-stage"><i class="mxr-tape" aria-hidden="true"></i>${PENCIL}<div class="mxr-sheet"><div class="mxr-bx"></div></div><div class="mxr-sfoot"><div class="mxr-eqs" aria-hidden="true"></div><button type="button" class="mxr-replay" hidden aria-label="${esc(t('again'))}" title="${esc(t('again'))}">${SV(IC.again)}<span>${esc(t('again'))}</span></button></div></div>
    <header class="mxr-top"><div class="mxr-k"><b>${esc(t('rules'))}</b><span class="mxr-n"></span></div><button type="button" class="mxr-x" aria-label="${esc(t('close'))}" title="${esc(t('close'))}">${SV(IC.x)}</button>
      <nav class="mxr-steps"><i class="mxr-track"><b></b></i>${steps}</nav></header>
    <div class="mxr-copy"><div class="mxr-head"></div><div class="mxr-tk"></div></div>
    <footer class="mxr-nav"><button type="button" class="btn mxr-prev">${esc(t('prev'))}</button><button type="button" class="btn pri mxr-next"><i class="mxr-meter"></i><span>${esc(t('next'))}</span></button><button type="button" class="btn mxr-close" hidden>${esc(t('close'))}</button></footer></div>`, 'big mxrd', onClose);
  R = { d, root: $('.mxr', d) };
  ['stage', 'sheet', 'bx', 'eqs', 'replay', 'top', 'n', 'x', 'steps', 'copy', 'head', 'tk', 'nav', 'prev', 'next', 'close'].forEach(k => { R[k] = $('.mxr-' + k, d); });
  R.steps.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { A.SFX.tap(); go(+b.dataset.go); } });
  R.prev.onclick = () => go(page - 1); R.next.onclick = () => go(page + 1);
  R.x.onclick = R.close.onclick = () => A.closeDlg();
  R.replay.onclick = () => { const p = PG[page]; if (p.demo) { A.SFX.tap(); startDemo(p); } };
  // phones: a swipe turns the page (left = next, right = back; mirrored in Arabic), never from the board, the tiles or a button
  let sx = null;
  R.root.addEventListener('touchstart', e => { const tt = e.touches[0]; sx = e.target.closest('.board,button,.mxr-tiles') ? null : [tt.clientX, tt.clientY, Date.now()]; }, { passive: true });
  R.root.addEventListener('touchend', e => {
    if (!sx) return; const tt = e.changedTouches[0], dx = tt.clientX - sx[0], dy = tt.clientY - sx[1], dt = Date.now() - sx[2]; sx = null;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.6 || dt > 900) return;
    const fwd = (dx < 0) !== rtl(); if (fwd) { if (page < PG.length - 1) go(page + 1); } else go(page - 1);
  }, { passive: true });
  ro = new ResizeObserver(() => { fitText(); fit(); }); ro.observe(R.root); ro.observe(R.sheet);
}
function onClose() { open_ = false; gen++; clearTimers(); if (ro) ro.disconnect(); ro = null; live = null; A.setTour(false); removeEventListener('keydown', onKey, true); }
function onKey(e) {
  if (!open_ || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape') { e.preventDefault(); A.closeDlg(); return; }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); go(page + ((e.key === 'ArrowRight') !== rtl() ? 1 : -1)); }
}
function open(p) {
  A = window.MathCrossApp; if (!A) return;
  A.setTour(true); PG = pages(); done = {}; open_ = true;
  build(); addEventListener('keydown', onKey, true);
  page = Math.max(0, Math.min(PG.length - 1, p | 0)); dir = 1; render();
}
function go(i) { if (!open_ || i < 0 || i >= PG.length || i === page) return; dir = (i > page ? 1 : -1) * (rtl() ? -1 : 1); page = i; render(); }

/* ---------- one page ---------- */
const two = i => String(i).padStart(2, '0');
const headHtml = (p, i) => `<div class="mxr-ti"><span class="mxr-no" aria-hidden="true">${two(i + 1)}</span><h2><span>${esc(t(p.k))}</span></h2></div><p class="mxr-body">${esc(t(p.k + 'd'))}</p><div class="mxr-q">${SV(IC.pencil)}<span>${esc(t(p.k + 't'))}</span></div>`;
const secHtml = (ic, h, b, cls) => `<section class="mxr-sec${cls ? ' ' + cls : ''}">${SV(ic)}<div><b>${esc(h)}</b><p>${esc(b)}</p></div></section>`;
function render() {
  gen++; clearTimers(); live = null;
  const p = PG[page], n = PG.length;
  R.root.className = 'mxr is-' + p.kind + ' pg-' + p.k;
  R.root.style.setProperty('--dx', (dir * 22) + 'px');
  R.n.textContent = (page + 1) + ' / ' + n;
  if (p.kind === 'read' || p.kind === 'tools' || p.kind === 'last') done[page] = 1;
  R.steps.style.setProperty('--f', page / (n - 1));
  R.steps.querySelectorAll('[data-go]').forEach((b, i) => { b.className = (i === page ? 'cur' : '') + (done[i] ? ' ok' : ''); b.setAttribute('aria-label', (i + 1) + ' / ' + n); if (i === page) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  R.prev.disabled = page === 0;
  R.next.hidden = page === n - 1; R.close.hidden = page !== n - 1;
  R.next.classList.remove('run', 'ready');
  R.replay.hidden = true;
  R.tk.innerHTML = '';
  if (p.kind === 'read') {
    R.head.innerHTML = `<div class="mxr-ti intro"><img class="mxr-ico" src="../../images/atlas/mathcross.webp" alt="" width="64" height="64" onerror="this.remove()"><div><h2><span>${esc(t('title'))}</span></h2><span class="mxr-chip">${esc(t('sub'))}</span></div></div><p class="mxr-body lead">${esc(t('r0'))}</p>` +
      secHtml(IC.solo, t('r0a'), t('r0ad')) + secHtml(IC.goal, t('r0b'), t('r0bd')) + secHtml(IC.rule, t('r0c'), t('r0cd'));
  } else if (p.kind === 'tools') {
    R.head.innerHTML = `<div class="mxr-ti"><span class="mxr-no" aria-hidden="true">${two(page + 1)}</span><h2><span>${esc(t('r5'))}</span></h2></div><div class="mxr-grid">` +
      secHtml(IC.tiles, t('tiles'), t('r5a'), 's-tiles') + secHtml(IC.keys, t('keypad'), t('r5b'), 's-keys') + secHtml(IC.memo, t('memo'), t('r5c'), 's-memo') + secHtml(IC.hint, t('hint'), t('r5d'), 's-hint') + '</div>';
  } else if (p.kind === 'last') {
    try { localStorage.setItem(A.RSK, '1'); } catch (e) {}
    R.head.innerHTML = `<div class="mxr-fin"><svg class="mxr-done" viewBox="0 0 64 64" aria-hidden="true"><circle class="c" cx="32" cy="32" r="27" pathLength="1"/><path class="k" pathLength="1" d="M19 33.5l9 9 18-19"/></svg><h2><span>${esc(t('rLast'))}</span></h2><p class="mxr-body">${esc(t('rLastD'))}<br>${esc(t('rLastD2'))}</p>
      <div class="mxr-go"><button type="button" class="btn pri" data-act="daily">${SV(IC.play)}<span>${esc(t('daily'))}</span></button><button type="button" class="btn" data-act="book">${SV(IC.book)}<span>${esc(t('stages'))}</span></button></div></div>`;
    R.head.querySelector('[data-act=daily]').onclick = () => { A.closeDlg(); A.renderHome(); A.startDaily(A.today(), 'e'); };
    R.head.querySelector('[data-act=book]').onclick = () => { A.closeDlg(); A.renderHome(); A.startStage(0, 0); };
  } else {
    R.head.innerHTML = headHtml(p, page);
    R.tk.innerHTML = `<div class="mxr-tiles">${p.tiles.map(x => `<button type="button" class="mxr-tile" data-x="${x}" aria-label="${x}">${A.glyph(x, 'ink')}</button>`).join('')}</div><div class="mxr-fb" aria-live="polite"></div>`;
  }
  setBoard(p);
  [R.head, R.tk, R.sheet].forEach(el => { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); });
  fitText();
}

/* ---------- the board on the sheet ---------- */
// a number written in pencil: each digit's stroke is drawn (SVG dash over pathLength 1), one after another
const writeHtml = x => A.glyph(x, 'pen wr').replace(/<path /g, (() => { let i = 0; return () => `<path pathLength="1" style="--i:${i++}" `; })());
function setBoard(p) {
  R.bx.innerHTML = '<div class="board"></div>';
  const el = R.bx.firstChild, BD = A.Board(el, p.P, { max: 96 }), P = p.P, B = BD.B, Wc = P.W;
  const cur = P.given.map(() => null), blanks = []; P.given.forEach((x, v) => { if (x == null) blanks.push(v); });
  const vAt = {}; B.nodes.forEach(([r, c], v) => { vAt[r * Wc + c] = v; });
  const eqNodes = BD.eqCells.map(ks => ks.filter(k => vAt[k] != null).map(k => vAt[k]));
  const L = live = { p, BD, el, cur, blanks, eqNodes, sel: p.kind === 'task' ? blanks[0] : null, solved: false, held: new Set(), my: gen };
  // the equations under the board (PC): each one as a line in the exercise book; it turns green when it holds
  R.eqs.innerHTML = B.eqs.map((e, k) => `<span class="mxr-eq" data-k="${k}">${SV(e.dir === 'h' ? IC.right : IC.down)}<b></b><em>${SV(IC.ok)}</em></span>`).join('');
  const OPS = A.E.OPS_TXT;
  L.eqText = k => { const e = B.eqs[k]; return e.cells.map(([r, c], i) => { if (i % 2) return i === e.cells.length - 2 ? '=' : OPS[P.ops[k][(i - 1) / 2]]; const v = vAt[r * Wc + c], x = P.given[v] != null ? P.given[v] : cur[v]; return x == null ? '<i class="q"></i>' : String(x); }).join(' '); };
  // the highlights of the page: the crossing cell, the sum to work on, the operator that goes first
  const cls = (k, c) => BD.eqCells[k].forEach(key => BD.cellAt[key].classList.add(c));
  if (p.hl === 'cross') { B.eqs.forEach((e, k) => cls(k, e.dir === 'h' ? 'mxr-h' : 'mxr-v')); }
  if (p.hl === 'order') { BD.eqCells[0].forEach(key => { const d = BD.cellAt[key]; if (d.classList.contains('op') && d.getAttribute('aria-label') === OPS['*']) d.classList.add('mxr-pri'); }); }
  if (p.kind === 'last') { blanks.length = 0; B.eqs.forEach((_, k) => later(() => markHeld(k, false), 350 + k * 260)); }
  paint(); fit();
  if (p.kind === 'task') {
    el.addEventListener('click', e => { const c = e.target.closest('.c.num.bl'); if (!c || L.solved || live !== L) return; const v = +c.dataset.v; if (cur[v] != null) return; L.sel = v; A.SFX.tap(); paint(); });
    R.tk.querySelector('.mxr-tiles').addEventListener('click', e => { const b = e.target.closest('.mxr-tile'); if (b) pick(+b.dataset.x, b); });
  }
  if (p.demo) runDemo(p);
}
function paint() {
  const L = live; if (!L) return; const { BD, blanks, p } = L;
  blanks.forEach(v => { BD.nodeEl[v].classList.toggle('sel', v === L.sel && !L.solved); });
  // the chain page: the sum to work on now gets the wash
  if (p.hl === 'chain') { const k = L.sel == null ? -1 : L.eqNodes.findIndex((ns, k2) => ns.includes(L.sel) && !L.held.has(k2)); BD.el.querySelectorAll('.mxr-h,.mxr-v').forEach(c => c.classList.remove('mxr-h', 'mxr-v')); if (k >= 0) BD.eqCells[k].forEach(key => BD.cellAt[key].classList.add(BD.B.eqs[k].dir === 'h' ? 'mxr-h' : 'mxr-v')); }
  R.eqs.querySelectorAll('.mxr-eq').forEach(s => { const k = +s.dataset.k; s.querySelector('b').innerHTML = L.eqText(k); s.classList.toggle('ok', L.held.has(k)); });
}
// write a number into a blank (pencil), then any equation that now holds turns green
function write(v, x, quiet) {
  const L = live; if (!L) return; L.cur[v] = x;
  const c = L.BD.nodeEl[v]; c.classList.remove('bad'); c.innerHTML = writeHtml(x); c.classList.add('mxr-w');
  if (x >= 100) c.classList.add(x >= 1000 ? 'v4' : 'v3');
  L.eqNodes.forEach((ns, k) => { if (!L.held.has(k) && ns.every(n => L.p.P.given[n] != null || L.cur[n] != null)) markHeld(k, !quiet); });
  paint();
}
function markHeld(k, snd) {
  const L = live; if (!L || L.held.has(k)) return; L.held.add(k);
  L.BD.eqCells[k].forEach((key, i) => { const d = L.BD.cellAt[key]; d.style.setProperty('--i', i); d.classList.remove('mxr-h', 'mxr-v', 'mxr-pri'); d.classList.add('mxr-ok'); });
  if (snd) A.SFX.eqc(L.held.size - 1);
  paint();
}
function pick(x, btn) {
  const L = live; if (!L || L.solved || L.sel == null) return;
  const v = L.sel, p = L.p, fb = R.tk.querySelector('.mxr-fb');
  btn.classList.remove('press'); void btn.offsetWidth; btn.classList.add('press');
  if (x !== p.P.ans[v]) {
    const c = L.BD.nodeEl[v]; c.innerHTML = writeHtml(x); c.classList.add('bad');
    say(fb, t((p.wrong && p.wrong[x]) || 'tryAgain'), 'ng'); A.SFX.no(); A.buzz(30);
    if (p.hl === 'order') L.BD.eqCells[0].slice(2, 5).forEach(key => L.BD.cellAt[key].classList.add('mxr-pri'));   // 3 × 4 first
    later(() => { if (L.cur[v] == null && live === L) { c.classList.remove('bad'); c.innerHTML = ''; } }, 1000);
    return;
  }
  A.SFX.put(); say(fb, '', '');
  write(v, x);
  L.sel = L.blanks.find(b => L.cur[b] == null); if (L.sel === undefined) L.sel = null;
  if (L.sel == null) {
    L.solved = true; paint(); done[page] = 1;
    const b = R.steps.querySelector(`[data-go="${page}"]`); if (b) b.classList.add('ok');
    say(fb, t('good') + ' ' + t(p.k + 'ok'), 'ok'); later(() => A.SFX.good(), 260);
    R.tk.querySelectorAll('.mxr-tile').forEach(b2 => { b2.disabled = true; b2.classList.toggle('hit', +b2.dataset.x === x); });
    R.next.classList.add('run');
    later(() => go(page + 1), 1900);
  } else paint();
}
function say(fb, msg, cls) { if (!fb) return; fb.className = 'mxr-fb' + (cls ? ' ' + cls : ''); fb.innerHTML = msg ? (cls ? SV(cls === 'ok' ? IC.ok : IC.ng) : '') + `<span>${esc(msg)}</span>` : ''; }

/* ---------- the examples that play themselves (intro: the ring solves itself; tools: select, notes, hint, write) ---------- */
function startDemo(p) { gen++; clearTimers(); setBoard(p); }
function runDemo(p) {
  const L = live; R.replay.hidden = true;
  if (p.kind === 'read') {
    // the blanks in the order they can be found: each one completes a sum
    L.blanks.forEach((v, i) => later(() => write(v, p.P.ans[v], true), 900 + i * 1100));
    later(() => { R.replay.hidden = false; }, 900 + L.blanks.length * 1100 + 500);
    return;
  }
  const v = L.blanks[0], c = L.BD.nodeEl[v], sec = s => R.head.querySelectorAll('.mxr-sec').forEach(x => x.classList.toggle('on', !!s && x.classList.contains(s)));
  const ops = L.BD.eqCells[0].map(key => L.BD.cellAt[key]).filter(d => d.classList.contains('op'));
  sec('');
  later(() => { L.sel = v; paint(); sec('s-tiles'); }, 500);
  later(() => { c.innerHTML = '<span class="mm mxr-mm"><span>2</span><span>3</span></span>'; sec('s-memo'); }, 1500);
  later(() => { ops.forEach(d => d.classList.add('hintc')); sec('s-hint'); }, 2800);
  later(() => { ops.forEach(d => d.classList.remove('hintc')); L.sel = null; c.innerHTML = ''; sec('s-keys'); write(v, p.P.ans[v], true); }, 4300);
  later(() => { sec(''); R.replay.hidden = false; }, 5600);
}

/* ---------- sizes ---------- */
function fit() {
  const L = live; if (!L || !R.sheet) return;
  const r = R.sheet.getBoundingClientRect(); if (!r.width || !r.height) return;
  const ph = isPhone(), pad = ph ? 18 : 44;
  L.BD.fit(Math.max(60, r.width - pad), Math.max(60, r.height - pad), window.RuleBoard ? RuleBoard.cell(R.sheet, ph ? 80 : 108) : ph ? 80 : 108);   // (2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正」) RuleBoard: the board fills the sheet
}
// phones: the words above the tiles keep one height on every task page (the tallest one's), so the board never jumps
let fitW = 0;
function fitText() {
  if (!R.root) return;
  if (!isPhone()) { R.root.style.removeProperty('--txh'); fitW = 0; return; }
  const w = R.head.clientWidth; if (!w || w === fitW) return; fitW = w;
  const pr = document.createElement('div'); pr.className = 'mxr-head'; pr.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${w}px;height:auto`;
  R.root.appendChild(pr); let mx = 0;
  PG.forEach((p, i) => { if (p.kind !== 'task') return; pr.innerHTML = headHtml(p, i); mx = Math.max(mx, pr.offsetHeight); });
  pr.remove(); R.root.style.setProperty('--txh', Math.ceil(mx) + 'px');
}

window.MathCrossRules = { open, close: () => { if (open_) A.closeDlg(); }, get page() { return page; } };
})();
