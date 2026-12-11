/* =====================================================================
   Ultimate Tic-Tac-Toe — portal skin (board/uttt/?skin=atlas, 2026-12-05)
   The full page keeps every feature (AI in 20 levels, rated games, two players, lessons, puzzles, the daily puzzle, review /
   analysis, the coach, the rule variants…). This file:
     • draws the 3D board of the portal (atlas/models/uttt.js: the look chosen in the portal's 盤 row — the school slate, walnut,
       washi, parchment … — the 2D page's own board pictures on a raised slab in a mitred frame) with the 3D table; the camera is
       aligned to the DOM board, which stays on top (transparent) for taps, the glowing boards to play, arrows, hints and labels
     • mirrors the page's marks into the portal's 印 set (chalk, brush, ink or tokens): a new mark is drawn in (a token is set
       down), a won small board gets its big mark (tokens: the small ones are taken off), a drawn one is shaded, three won boards
       in a row are struck through
     • lesson / puzzle text → the guide's speech bubble (レンジリル, shared AtlasSkin)
   The デザイン tab: a 「3D」 tile first in the board row (the game's own 2D boards show the plain 2D page).
   Rendering is on demand (Table3D.kick); nothing is drawn while idle.
   ===================================================================== */
(function () {
  'use strict';
  const THREE = window.THREE, T3 = window.Table3D, E = window.UtttEngine, U3 = T3 && T3.uttt;
  if (!THREE || !T3 || !U3 || !E || !window.AtlasSkin || typeof window.syncPieces !== 'function' || typeof window.posAt !== 'function') return;
  const boardDom = document.getElementById('board'), de = document.documentElement;
  de.classList.add('atlas-uttt');
  let root = U3.board(), U = root.userData, Y = U.top;
  const SET = () => (T3.PIECES && T3.PIECES.uttt ? T3.PIECES.uttt.get() : 'chalk');
  const slate = () => U.look === 'slate';

  /* ---------- page: the DOM board's pictures become invisible (taps, zones, marks of the hints stay) ---------- */
  const st = document.createElement('style');
  st.textContent = `
html.atlas-uttt .frame{background:transparent!important;box-shadow:none!important;border:0!important}
html.atlas-uttt .frame::before,html.atlas-uttt .frame::after,html.atlas-uttt .board::after,html.atlas-uttt .board::before{display:none!important}
html.atlas-uttt .board{background:none!important;box-shadow:none!important}
html.atlas-uttt .pieces .mk,html.atlas-uttt .pieces .bigmk{background:none!important;filter:none!important}
html.atlas-uttt .zone.drawn,html.atlas-uttt .zone.won-x,html.atlas-uttt .zone.won-o{background:transparent!important}
html.atlas-uttt .reserve .rsv-plate{background:rgba(255,253,246,.9)!important;box-shadow:0 2px 6px rgba(40,30,10,.2)!important;color:#3a3326!important}
html.atlas-uttt .reserve .rsv-plate b{color:#1f1a12!important}
html.atlas-uttt .lines .num{fill:rgba(255,250,236,.55)!important}
html.atlas-uttt #fPieces{display:none!important}
`;
  document.head.appendChild(st);

  const skin = AtlasSkin.init({
    margin: .14,
    persp: 10,
    board: boardDom,
    pc: { vars: ['--cell'], extras: '.frame > .reserve' },
    outer: r => { const H = r.height * U.H / U.F; return { top: r.top + r.height / 2 - H / 2, height: H }; },   // slab edge to slab edge
    guide: '../images/atlas/av/renju-0.webp', guideFallback: '../images/atlas/uttt.webp',
    bubbles: [['lsPrompt', 'lsFb'], ['pzGoal', 'pzStatus']],
    skip: 'lines|\\.mk|bigmk|zone|reserve|rsv|sqfx|\\.mark|fxsvg|hintlbl|frame|prompt',
    start(lv, side, mode) {
      if (typeof openNewDialog !== 'function' || typeof draft !== 'object' || typeof segSync !== 'function' || !document.getElementById('btnStart')) return null;
      if (/^(puzzle|lesson|online)$/.test(mode)) { if (!window.AtlasDeep) return null; const q = new URLSearchParams(location.search); return AtlasDeep(mode, q.get('sub'), q.get('tc')); }
      openNewDialog();
      draft.mode = mode === 'rated' || mode === 'pvp' ? mode : 'ai';
      if (side === 1 || side === 2) draft.color = side;
      if (lv >= 1 && lv <= 20) draft.level = lv;
      segSync(); document.getElementById('btnStart').click();
      return true;
    },
  });
  if (!skin) return;
  T3.show('uttt', root, { still: true });
  skin.alignTo(U.F, Y);
  if (skin.view) skin.view({ key: 'atlas-uttt-view', row: document.getElementById('bdRow'), img: '../atlas/img/boardic-uttt-' + U.look + '.webp?v=1', cls: ['atlas-uttt'] });
  T3.kick(800);
  { let last = ''; const app = document.querySelector('.app');
    const chk = () => { const r = boardDom.getBoundingClientRect(), k = Math.round(r.left) + ',' + Math.round(r.top + scrollY) + ',' + Math.round(r.width); if (k !== last) { last = k; dispatchEvent(new Event('resize')); } };
    if (app && window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(chk)).observe(app); setTimeout(chk, 3000); setTimeout(chk, 6000); }

  /* ---------- the marks mirrored from the page's position ---------- */
  const TH = THREE, io = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const basic = (color, op) => new TH.MeshBasicMaterial({ color, transparent: true, opacity: op, toneMapped: false, depthWrite: false });
  const VEIL = { d: basic(0x000000, .22), l: basic(0xffffff, .2) }, sqG = new TH.PlaneGeometry(1, 1); sqG.rotateX(-Math.PI / 2);
  const animOk = () => { try { return typeof animOn === 'function' ? animOn() : true; } catch (e) { return true; } };
  let tok = 0;
  const anim = (dur, f, done, my) => { const t0 = performance.now(); (function s(n) { if (my !== undefined && my !== tok) return; const k = Math.min(1, Math.max(0, (n - t0) / dur)); f(k); T3.kick(120); if (k < 1) requestAnimationFrame(s); else if (done) done(); })(t0); };
  const pcsG = new TH.Group(), fxG = new TH.Group(); root.add(pcsG, fxG);
  let M3 = new Map(), B3 = new Map(), lineObj = null, lineKey = '', setK = SET();
  function putMark(m, p, animate) {
    const set = SET(), o = U3.mark(p, set, m * 7 + (p === 2 ? 3 : 0)), [x, z] = U.cell(m);
    o.position.set(x, Y + .004, z); pcsG.add(o);
    if (animate && animOk()) {
      if (set === 'token') { o.position.y = Y + 1; anim(260, k => { o.position.y = Y + .004 + (1 - k) * (1 - k) * 1; }); }
      else { o.traverse(q => { if (q.material) { q.material = q.material.clone(); q.material.opacity = 0; q.userData.cl = 1; } }); anim(300, k => o.traverse(q => { if (q.userData.cl) q.material.opacity = io(k); })); }
    }
    return o;
  }
  function closeBoard(b, own, animate) {
    const [x, z, s] = U.boardAt(b), set = SET(), g = new TH.Group();
    const v = new TH.Mesh(sqG, own === 3 || set === 'token' || slate() ? VEIL.d : VEIL.l); v.scale.set(s * 1.02, 1, s * 1.02); v.position.set(x, Y + .006, z); v.renderOrder = 2; g.add(v);
    if (own === 1 || own === 2) {
      const o = U3.big(own, set, b); o.position.set(x, Y + (set === 'token' ? .004 : .01), z); g.add(o);
      if (animate && animOk()) { o.traverse(q => { if (q.material && set !== 'token') { q.material = q.material.clone(); q.material.opacity = 0; q.userData.cl = 1; } });
        if (set === 'token') { o.position.y = Y + 1.4; anim(360, k => { o.position.y = Y + .004 + (1 - k) * (1 - k) * 1.4; }); }
        else anim(420, k => o.traverse(q => { if (q.userData.cl) q.material.opacity = io(k); })); }
    }
    fxG.add(g); return g;
  }
  function strike(pos) {
    let L3 = null, w = 0; try { const j = E.judge(pos); if (j && j.over && j.why === 'line') { L3 = E.bigLine(pos); w = j.winner; } } catch (e) {}
    const key = L3 ? L3.join(',') + ':' + w : '';
    if (key === lineKey) return; lineKey = key;
    if (lineObj) { fxG.remove(lineObj); lineObj = null; }
    if (!L3) return;
    const [x0, z0] = U.boardAt(L3[0]), [x1, z1] = U.boardAt(L3[2]), dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz) + U3.S * .9;
    const o = U3.line(w, SET(), len); o.position.set((x0 + x1) / 2, Y + .03, (z0 + z1) / 2); o.rotation.y = -Math.atan2(dz, dx); fxG.add(o); lineObj = o;
  }
  function clearAll() { tok++; [...pcsG.children].forEach(c => pcsG.remove(c)); [...fxG.children].forEach(c => fxG.remove(c)); M3 = new Map(); B3 = new Map(); lineObj = null; lineKey = ''; }
  function mirror() {
    let pos; try { pos = posAt(cur).pos; } catch (e) { return; }
    if (SET() !== setK) { setK = SET(); clearAll(); }
    const add = [];
    for (const [m, o] of M3) if (pos.at(m) !== o.p) { pcsG.remove(o.g); M3.delete(m); }
    for (let m = 0; m < 81; m++) { const p = pos.at(m); if (p && !M3.has(m)) add.push(m); }
    const one = add.length === 1;
    for (const m of add) { const p = pos.at(m); M3.set(m, { p, g: putMark(m, p, one) }); }
    for (const [b, o] of B3) if (pos.own[b] !== o.own) { fxG.remove(o.g); B3.delete(b); }
    for (let b = 0; b < 9; b++) { const own = pos.own[b]; if (own && !B3.has(b)) B3.set(b, { own, g: closeBoard(b, own, one) }); }
    // tokens: the small ones of a won board are taken off (the big token stands there alone)
    if (SET() === 'token') for (const [m, o] of M3) { const w = pos.own[Math.floor(m / 9)]; o.g.visible = !(w === 1 || w === 2); }
    strike(pos);
    T3.kick(400);
  }
  function rebuild() {
    clearAll(); root = U3.board(); U = root.userData; Y = U.top; root.add(pcsG, fxG);
    T3.show('uttt', root, { still: true }); skin.alignTo(U.F, Y); dispatchEvent(new Event('resize')); try { mirror(); } catch (e) {}
  }
  const oSync = window.syncPieces;
  window.syncPieces = function () { const r = oSync.apply(this, arguments); try { mirror(); } catch (e) {} return r; };
  addEventListener('storage', e => { if (e.key === 'atlas-uttt-look') rebuild(); else if (e.key === 'atlas-uttt-pc3') { clearAll(); try { mirror(); } catch (x) {} } });
  try { mirror(); } catch (e) {}

  window.__utSkin = { marks: () => M3.size, bigs: () => B3.size, at: m => { const [x, z] = U.cell(m); return T3.project(x, z, Y); } };
})();
