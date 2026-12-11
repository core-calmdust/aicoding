/* =====================================================================
   Breakthrough — portal skin (board/breakthrough/?skin=atlas, 2026-12-05)
   The full page keeps every feature (AI in 23 levels, rated games, two players, lessons, puzzles, the daily puzzle, review /
   analysis, the coach, the 8×8 / 7×7 / 6×6 rules…). This file:
     • draws the 3D board of the portal (atlas/models/breakthrough.js: the look chosen in the portal's 盤 row, the 2D page's own
       inlaid boards and two more) with the 3D table; the camera is aligned to the DOM board, which stays on top (transparent)
       for taps, the destinations, arrows, hints and labels. The coordinates are engraved on the 3D frame band
     • mirrors the page's pawns (syncPieces / animateMove) into the turned 3D pawns of the portal's 駒 set: a step lifts,
       glides and sets down; a capture knocks the taken pawn off; the selected pawn is lifted
     • lesson / puzzle text → the guide's speech bubble (ビショパカ, shared AtlasSkin)
   The デザイン tab: a 「3D」 tile first in the board row (the game's own 2D boards show the plain 2D page).
   Rendering is on demand (Table3D.kick); nothing is drawn while idle.
   ===================================================================== */
(function () {
  'use strict';
  const THREE = window.THREE, T3 = window.Table3D, E = window.BreakthroughEngine, B3 = T3 && T3.breakthrough;
  if (!THREE || !T3 || !B3 || !E || !window.AtlasSkin || typeof window.syncPieces !== 'function' || typeof window.animateMove !== 'function') return;
  const boardDom = document.getElementById('board'), piecesDom = document.getElementById('pieces'), de = document.documentElement;
  de.classList.add('atlas-breakthrough');
  const NOW = () => { try { return E.N || 8; } catch (e) { return 8; } };
  let N = NOW(), root = B3.board(N), U = root.userData, Y = U.top;

  /* ---------- page: the DOM board's pictures become invisible (taps, marks and labels stay) ---------- */
  const st = document.createElement('style');
  st.textContent = `
html.atlas-breakthrough .frame{background:transparent!important;box-shadow:none!important;border:0!important}
html.atlas-breakthrough .frame::before,html.atlas-breakthrough .frame::after,html.atlas-breakthrough .board::after,html.atlas-breakthrough .board::before{display:none!important}
html.atlas-breakthrough .board{background:none!important;background-image:none!important;box-shadow:none!important}
html.atlas-breakthrough .lines .num{display:none!important}
html.atlas-breakthrough .pieces .pc:not(.hov){background:none!important;box-shadow:none!important;filter:none!important;opacity:1!important;border:0!important}
html.atlas-breakthrough .pieces .pc:not(.hov)::before,html.atlas-breakthrough .pieces .pc:not(.hov)::after{display:none!important}
html.atlas-breakthrough .pieces .pc.sel{box-shadow:0 0 0 3px rgba(255,214,100,.95),0 0 18px rgba(255,200,80,.75)!important}
html.atlas-breakthrough .pieces .pc.threat{box-shadow:0 0 0 2.5px rgba(255,90,70,.9),0 0 12px rgba(255,90,70,.6)!important}
html.atlas-breakthrough .pieces .hov{opacity:.4!important}
html.atlas-breakthrough .reserve .rsv-plate{background:rgba(255,253,246,.9)!important;box-shadow:0 2px 6px rgba(60,30,10,.2)!important;color:#4a3a2a!important}
html.atlas-breakthrough .reserve .rsv-plate b{color:#2b1d12!important}
html.atlas-breakthrough #fPieces{display:none!important}
`;
  document.head.appendChild(st);

  const skin = AtlasSkin.init({
    margin: .16,
    persp: 10,   // a long lens: the pawns stand on their squares (the DOM rings stay round them)
    board: boardDom,
    pc: { vars: ['--cell'], extras: '.frame > .reserve' },   // PC: board + info column laid out from the 3D slab (AtlasSkin pcFit)
    outer: r => { const H = r.height * U.H / U.S; return { top: r.top + r.height / 2 - H / 2, height: H }; },   // slab edge to slab edge
    guide: '../images/atlas/av/bishop-0.webp', guideFallback: '../images/atlas/breakthrough.webp',
    bubbles: [['lsPrompt', 'lsFb'], ['pzGoal', 'pzStatus']],
    skip: 'lines|\\.pc|\\.rv|reserve|rsv|sqfx|\\.dest|\\.mark|\\.hov|fxsvg|hintlbl|frame|prompt',
    start(lv, side, mode) {
      if (typeof openNewDialog !== 'function' || typeof draft !== 'object' || typeof segSync !== 'function' || !document.getElementById('btnStart')) return null;
      // the portal's card: straight to the puzzles / the lessons (board/breakthrough/app.js AtlasDeep)
      if (/^(puzzle|lesson|online)$/.test(mode)) { if (!window.AtlasDeep) return null; const q = new URLSearchParams(location.search); return AtlasDeep(mode, q.get('sub'), q.get('tc')); }
      openNewDialog();
      draft.mode = mode === 'rated' || mode === 'pvp' ? mode : 'ai';
      if (side === 1 || side === 2) draft.color = side;
      if (lv >= 1 && lv <= 23) draft.level = lv;
      { const z = +new URLSearchParams(location.search).get('size'), R = { 8: 's8', 7: 's7', 6: 's6' }[z]; if (R && draft.mode !== 'rated' && 'rule' in draft) draft.rule = R; }   // (the portal card's board size)
      segSync(); document.getElementById('btnStart').click();
      return true;
    },
  });
  if (!skin) return;
  T3.show('breakthrough', root, { still: true });
  skin.alignTo(N, Y);
  const flipped = () => { try { return !!flip; } catch (e) { return false; } };
  if (U.setFlip) U.setFlip(flipped());
  if (skin.view) skin.view({ key: 'atlas-breakthrough-view', row: document.getElementById('bdRow'), img: '../atlas/img/boardic-breakthrough-' + U.look + '.webp?v=1', cls: ['atlas-breakthrough'] });
  T3.kick(800);
  { let last = ''; const app = document.querySelector('.app');   // the online dock / header bar can move the board without resizing it
    const chk = () => { const r = boardDom.getBoundingClientRect(), k = Math.round(r.left) + ',' + Math.round(r.top + scrollY) + ',' + Math.round(r.width); if (k !== last) { last = k; dispatchEvent(new Event('resize')); } };
    if (app && window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(chk)).observe(app); setTimeout(chk, 3000); setTimeout(chk, 6000); }

  /* ---------- 3D pawns mirrored from the page's pawns ---------- */
  const io = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const P3 = new Map();   // square → { g, k }
  let tok = 0, fl0 = flipped();
  const xz = i => { let rc; try { rc = dRC(i); } catch (e) { rc = E.RC[i]; } return U.pt(rc[1], rc[0]); };
  const colOf = k => k <= 2 ? 1 : 2;
  const animOk = () => { try { return typeof animOn === 'function' ? animOn() : true; } catch (e) { return true; } };
  const anim = (dur, f, done, my) => { const t0 = performance.now(); (function s(n) { if (my !== undefined && my !== tok) return; const k = Math.min(1, Math.max(0, (n - t0) / dur)); f(k); T3.kick(120); if (k < 1) requestAnimationFrame(s); else if (done) done(); })(t0); };
  function mk(k, sq) {
    const g = U.piece(colOf(k));
    const sh = T3.contact(B3.R * 1.05, .5); sh.position.y = .002; g.add(sh); g.userData.sh = sh;
    const [x, z] = xz(sq); g.position.set(x, Y, z); root.add(g); return g;
  }
  function lift(g, h) {
    g.position.y = Y + h; g.userData.h0 = h;
    const sh = g.userData.sh; if (sh) { sh.position.y = .002 - h; const s = 1 + h * .5; sh.scale.set(s, s, s); sh.material.opacity = .5 / (1 + h * 1.4); }
  }
  const hOf = g => g.userData.h0 || 0;
  function drop(g) { if (g.userData.sh) g.userData.sh.material.dispose(); root.remove(g); }
  function land(g, my) { anim(160, k => { const s = 1 + Math.sin(k * Math.PI) * .05; g.scale.set(s, 1 / s, s); }, () => g.scale.set(1, 1, 1), my); }
  function applySel() {
    let els; try { els = pcEls; } catch (e) { return; }
    for (const [i, o] of P3) {
      const el = els.get(i), on = !!(el && el.classList.contains('sel')), g = o.g;
      if (g.userData.moving || on === !!g.userData.up) continue;
      g.userData.up = on; const h0 = hOf(g), h1 = on ? .26 : 0;
      anim(on ? 130 : 110, k => lift(g, h0 + (h1 - h0) * io(k)));
    }
  }
  // another board size (8 / 7 / 6), another look or set chosen on the portal: a new board (the pawns are made again)
  function rebuild() {
    tok++; for (const [, o] of P3) drop(o.g); P3.clear();
    N = NOW(); root = B3.board(N); U = root.userData; Y = U.top;
    T3.show('breakthrough', root, { still: true }); skin.alignTo(N, Y);
    fl0 = flipped(); if (U.setFlip) U.setFlip(fl0);
    dispatchEvent(new Event('resize')); T3.kick(600);
  }
  function mirror() {
    let els; try { els = pcEls; } catch (e) { return; }
    if (NOW() !== N) rebuild();
    if (flipped() !== fl0) { fl0 = flipped(); if (U.setFlip) U.setFlip(fl0); }
    tok++;
    const want = new Map(); for (const [i, el] of els) want.set(i, +el.dataset.k);
    for (const [i, o] of P3) if (want.get(i) !== o.k) { drop(o.g); P3.delete(i); }
    for (const [i, k] of want) {
      const o = P3.get(i);
      if (!o) { P3.set(i, { g: mk(k, i), k }); continue; }
      const g = o.g, [x, z] = xz(i); g.position.x = x; g.position.z = z; g.scale.set(1, 1, 1); g.rotation.set(0, 0, 0); g.userData.moving = false; g.userData.up = false; lift(g, 0);
    }
    applySel(); T3.kick(300);
  }
  // a move as the page animates it: the pawn lifts, glides and sets down; a capture knocks the taken pawn off the board
  function travel(m, before) {
    const f = E.mFrom(m), to = E.mTo(m), o = P3.get(f); if (!o) return false;
    const my = tok, g = o.g, cap = P3.get(to);
    P3.delete(f); P3.set(to, o);
    g.userData.moving = true; g.userData.up = false;
    const [x0, z0] = xz(f), [x1, z1] = xz(to), h0 = hOf(g), H = .34, dur = 300;
    if (cap && cap !== o) { const c = cap.g, dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1;
      setTimeout(() => anim(380, k => { c.position.x = x1 + dx / L * k * .9; c.position.z = z1 + dz / L * k * .9; c.position.y = Y + Math.sin(k * Math.PI) * .45; c.rotation.z = k * 1.4; c.traverse(q => { if (q.material && q.material.opacity !== undefined && !q.userData.fadeM) { q.material = q.material.clone(); q.userData.fadeM = 1; q.material.transparent = true; } if (q.userData.fadeM) q.material.opacity = 1 - k; }); }, () => drop(c)), dur * .55); }
    anim(dur, q => {
      const e = io(q); g.position.x = x0 + (x1 - x0) * e; g.position.z = z0 + (z1 - z0) * e;
      lift(g, Math.max(0, (h0 + (H - h0) * Math.min(1, q / .2)) * (q > .8 ? 1 - (q - .8) / .2 : 1)));
    }, () => { g.userData.moving = false; lift(g, 0); land(g, my); }, my);
    return true;
  }
  const oSync = window.syncPieces;
  window.syncPieces = function () { const r = oSync.apply(this, arguments); try { mirror(); } catch (e) {} return r; };
  const oAnim = window.animateMove;
  window.animateMove = function (m, before) {
    const ok = oAnim.apply(this, arguments);
    if (ok) { try { if (!animOk() || !travel(m, before)) mirror(); } catch (e) { try { mirror(); } catch (x) {} } }
    return ok;
  };
  if (piecesDom) new MutationObserver(() => applySel()).observe(piecesDom, { subtree: true, attributes: true, attributeFilter: ['class'] });
  addEventListener('storage', e => { if (e.key === 'atlas-breakthrough-look' || e.key === 'atlas-breakthrough-pc3') { rebuild(); try { mirror(); } catch (x) {} } });
  try { mirror(); } catch (e) {}

  window.__btSkin = { pieces: () => P3.size, n: () => N, at: i => { const [x, z] = xz(i); return T3.project(x, z, Y); } };
})();
