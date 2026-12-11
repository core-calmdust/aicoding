/* =====================================================================
   Fox and Geese — portal skin (board/foxgeese/?skin=atlas)
   The full page keeps every feature (AI in 20 levels, rated games, two players, lessons, puzzles, the daily puzzle,
   review / analysis, the coach, both rule sets…). This file:
     • draws the 3D board (atlas/models/foxgeese.js: six boards, six sets of pieces — Table3D.BOARDS / PIECES.foxgeese,
       chosen in the design tab's 「3D盤」「3D駒」 rows) with the 3D table; the camera is aligned to the DOM board, which
       stays on top (transparent) for taps, destinations, arrows, hints and labels
     • mirrors the page's pieces (syncPieces / animateMove) into 3D: a step slides, the fox's jumps arc over each goose,
       which rises and vanishes as it is passed; the selected piece is lifted
     • lesson / puzzle text → the guide's speech bubble (shared AtlasSkin)
   Rendering is on demand (Table3D.kick); nothing is drawn while idle.
   ===================================================================== */
(function () {
  'use strict';
  const THREE = window.THREE, T3 = window.Table3D, E = window.FoxEngine, K3 = T3 && T3.foxgeese;
  if (!THREE || !T3 || !K3 || !E || !window.AtlasSkin || typeof window.syncPieces !== 'function' || typeof window.animateMove !== 'function') return;
  const boardDom = document.getElementById('board'), piecesDom = document.getElementById('pieces'), de = document.documentElement;
  de.classList.add('atlas-fox');

  /* ---------- page: the DOM board's pictures become invisible (taps and marks stay) ---------- */
  const st = document.createElement('style');
  st.textContent = `
html.atlas-fox #fPieces{display:none!important}   /* (the 2D 駒 field: shown again by common.js as the 駒 box with its 3D | 2D switch — .a32-pcown, 2026-11-19) */
html.atlas-fox .frame{background:transparent!important;box-shadow:none!important;border:0!important}
html.atlas-fox .frame::before,html.atlas-fox .frame::after,html.atlas-fox .board::after,html.atlas-fox .board::before{display:none!important}
html.atlas-fox .board{background:none!important;box-shadow:none!important}
html.atlas-fox .lines :is(.grv,.grv-hl){stroke:transparent!important}
html.atlas-fox .lines :is(.pt,.off){fill:transparent!important}
html.atlas-fox .lines{overflow:visible!important}
html.atlas-fox .lines .num{fill:rgba(255,236,200,.82)!important;font-weight:700}
html.atlas-fox .lines .num:not([text-anchor]){transform:translate(-.36px,0)}   /* ranks: out on the side band */
html.atlas-fox .lines .num[text-anchor]{transform:translate(0,.15px)}   /* files: just below the last row */
html.atlas-fox .frame > .reserve.bot{transform:translateY(calc(var(--cell) * .14))}html.atlas-fox .frame > .reserve.top{transform:translateY(calc(var(--cell) * -.08))}
html.atlas-fox .prompt{transform:translateY(calc(var(--cell) * .14))!important}
html.atlas-fox .pieces .pc:not(.hov):not(.sel):not(.mov){background:none!important;box-shadow:none!important;filter:none!important;opacity:1!important;border:0!important;animation:none!important}
html.atlas-fox .pieces .pc:is(.sel,.mov):not(.hov){background:none!important;border-radius:50%!important;filter:none!important;width:calc(var(--cell) * .8)!important;height:calc(var(--cell) * .8)!important;margin:calc(var(--cell) * -.4) 0 0 calc(var(--cell) * -.4)!important}
html.atlas-fox .pieces .pc:not(.hov)::before,html.atlas-fox .pieces .pc:not(.hov)::after,html.atlas-fox .pieces .pc:not(.hov) .orn{display:none!important}
html.atlas-fox .pieces .pc.sel{box-shadow:0 0 0 3px rgba(255,214,100,.95),0 0 18px rgba(255,200,80,.75)!important}
html.atlas-fox .pieces .pc.mov:not(.sel){box-shadow:0 0 0 2.5px rgba(255,224,160,.8),0 0 12px rgba(255,214,140,.45)!important}
html.atlas-fox .pieces .pc.inc:not(.sel):not(.rmable){box-shadow:0 0 0 2.5px rgba(255,96,72,.85)!important}
html.atlas-fox .pieces .pc.rmable:not(.sel){box-shadow:0 0 0 3px rgba(255,120,90,.95),0 0 16px rgba(255,110,80,.7)!important;animation:fgRm3 1.4s ease-in-out infinite!important}
@keyframes fgRm3{50%{box-shadow:0 0 0 5px rgba(255,120,90,.5),0 0 22px rgba(255,110,80,.45)}}
html.atlas-fox .pieces .pc.dim{opacity:1!important}
html.atlas-fox .pieces .hov{opacity:.45!important;box-shadow:none!important;border-radius:50%!important;width:calc(var(--cell) * .7)!important;height:calc(var(--cell) * .7)!important;margin:calc(var(--cell) * -.35) 0 0 calc(var(--cell) * -.35)!important}   /* (a round ghost on the 3D board: the 2D page's fox is a square 1.1-cell picture — it showed as a grey square, 2026-11-21) */
html.atlas-fox .pieces .hov::before,html.atlas-fox .pieces .hov::after,html.atlas-fox .pieces .hov .orn{display:none!important}
html.atlas-fox .pieces .hov.p1{background:radial-gradient(circle at 40% 35%,#5a6070,#1c2230 60%,#0b0d12)!important}
html.atlas-fox .pieces .hov.p2{background:radial-gradient(circle at 40% 35%,#fff,#eef0ea 60%,#c4cbc4)!important}
html.atlas-fox .reserve .rsv-plate{background:rgba(26,14,22,.84)!important;box-shadow:0 0 0 1px rgba(226,170,214,.45),0 2px 6px rgba(0,0,0,.35)!important;color:#f0d9e6!important}
html.atlas-fox .reserve .rsv-plate .rsv-l b,html.atlas-fox .reserve .rsv-plate .rsv-w:not(.hot) b,html.atlas-fox .reserve .rsv-plate.rsv-q:not(.lo) b{color:#fff2dc!important}
html.atlas-fox .reserve .rsv-plate.rsv-q.lo,html.atlas-fox .reserve .rsv-plate.rsv-q.lo b{color:#ff9a88!important}   /* (the quiet-move clock: the same light figures, red in the last 10 — 2026-11-19) */
html.atlas-fox .reserve .rsv-plate .rsv-w:not(.hot){color:#f0d9e6!important;background:transparent!important}
/* a game with clocks (rated / online): the two players one above the other — side by side the clock chip left no room for the names */
html.atlas-skin.atlas-fox:not(.atlas-2d):not(.atlas-hex):not(.atlas-backgammon) body:not(#_) .card.players:not(:has(> .pl-info)):has(.clk:not(:empty)){grid-template-columns:minmax(0,1fr)!important;gap:6px!important}
html.atlas-skin.atlas-fox:not(.atlas-2d):not(.atlas-hex):not(.atlas-backgammon) body:not(#_) .card.players:has(.clk:not(:empty)) > .player :is(.name, .nm){display:block!important;-webkit-line-clamp:1!important;white-space:nowrap!important;text-overflow:ellipsis;font-size:13.5px!important}
html.atlas-skin.atlas-fox:not(.atlas-2d):not(.atlas-hex):not(.atlas-backgammon) body:not(#_) .card.players:has(.clk:not(:empty)) > .player .clk{font-size:14px!important;min-width:4em!important;text-align:center!important;font-variant-numeric:tabular-nums}
`;
  document.head.appendChild(st);

  const skin = AtlasSkin.init({
    margin: .16,
    persp: 10,   // a long lens: the counters stay inside their squares under the DOM marks
    board: boardDom,
    pc: { vars: ['--cell'], extras: '.frame > .reserve' },
    outer: r => { const H = r.height * K3.H() / 7; return { top: r.top + r.height / 2 - H / 2, height: H }; },   // slab edge to slab edge
    guide: '../images/atlas/foxgeese.webp?v=14', guideFallback: '../images/atlas/foxgeese.webp?v=14',
    bubbles: [['lsPrompt', 'lsFb'], ['pzGoal', 'pzStatus']],
    skip: 'lines|\\.pc|\\.rv|reserve|rsv|sqfx|\\.dest|\\.mark|\\.hov|fxsvg|hintlbl|frame|prompt|orn',
    start(lv, side, mode) {
      if (mode === 'online') { if (typeof window.olStartSearch !== 'function') return null; window.olStartSearch(); return true; }   // (the portal card's レート戦 → オンライン: the page's own online search, online-ui.js — 2026-12-09)
      if (typeof openNewDialog !== 'function' || typeof draft !== 'object' || typeof segSync !== 'function' || !document.getElementById('btnStart')) return null;
      openNewDialog();
      draft.mode = mode === 'rated' || mode === 'pvp' ? mode : 'ai';
      if (side >= 1 && side <= 4) { draft.color = side % 2 ? 1 : 2; draft.first = side >= 3 ? 2 : 1; }   // (the portal's side: 1 狐・先手 · 2 ガチョウ・後手 · 3 狐・後手 · 4 ガチョウ・先手 — 3 / 4: the geese move first)
      if (lv >= 1 && lv <= 20) draft.level = lv;
      { const q = new URLSearchParams(location.search), R = q.get('rule') || { 15: 'g15', 17: 'g17', 13: 'g13', 113: 'g13n' }[+q.get('size')]; if (E.RULE_ORDER.includes(R) && draft.mode !== 'rated') draft.rule = R; }   // (the portal card's 種目: size 15 · 17 · 13 = the number of geese, 113 = 13 geese without stepping back; old size=13 / 17 links keep their meaning)
      segSync(); document.getElementById('btnStart').click();
      return true;
    },
  });
  if (!skin) return;

  /* ---------- the board (rebuilt for another look) ---------- */
  const holder = new THREE.Group();
  let root = null, U = null, Y = 0, built = '';
  const P3 = new Map();   // square → { g, k, inc }
  let tok = 0;            // a full re-sync cancels running animations
  const lookNow = () => T3.BOARDS && T3.BOARDS.foxgeese ? T3.BOARDS.foxgeese.get() : 'meadow';
  const setNow = () => T3.PIECES && T3.PIECES.foxgeese ? T3.PIECES.foxgeese.get() : 'cute';
  function build() {
    const key = lookNow() + '|' + setNow();
    if (key === built && root) return false;
    built = key; tok++;
    if (root) holder.remove(root);
    for (const [, o] of P3) drop(o.g);
    P3.clear();
    root = K3.board(lookNow()); U = root.userData; Y = U.top; holder.add(root);
    T3.show('foxgeese', holder, { still: true });
    skin.alignTo(7, U.top);
    dispatchEvent(new Event('resize'));
    T3.kick(600);
    return true;
  }
  const V = skin.view && skin.view({ key: 'atlas-foxgeese-view', cls: ['atlas-fox'] });   // (the 3D boards have their own rows under the 2D boards)
  { let last = ''; const app = document.querySelector('.app');   // the online dock / header bar can move the board without resizing it
    const chk = () => { const r = boardDom.getBoundingClientRect(), k = Math.round(r.left) + ',' + Math.round(r.top + scrollY) + ',' + Math.round(r.width); if (k !== last) { last = k; dispatchEvent(new Event('resize')); } };
    if (app && window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(chk)).observe(app); setTimeout(chk, 3000); setTimeout(chk, 6000); }

  /* ---------- 3D counters mirrored from the page's counters ---------- */
  const io = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const xz = i => { let rc; try { rc = dRC(i); } catch (e) { rc = E.RC[i]; } return U.pt(rc[1], rc[0]); };
  const colOf = k => k <= 2 ? 1 : 2;
  const animOk = () => { try { return typeof animOn === 'function' ? animOn() : true; } catch (e) { return true; } };
  const anim = (dur, f, done, my) => { const t0 = performance.now(); (function s(n) { if (my !== undefined && my !== tok) return; const k = Math.min(1, Math.max(0, (n - t0) / dur)); f(k); T3.kick(120); if (k < 1) requestAnimationFrame(s); else if (done) done(); })(t0); };
  function mk(k, sq) {
    const g = U.piece(colOf(k), setNow());
    const sh = T3.contact(K3.R * (colOf(k) === 1 ? 1.2 : .95), .45); sh.position.y = .002; g.add(sh); g.userData.sh = sh;
    const [x, z] = xz(sq); g.position.set(x, Y, z); root.add(g); return g;
  }
  function lift(g, h) {
    g.position.y = Y + h; g.userData.h0 = h;
    const sh = g.userData.sh; if (sh) { sh.position.y = .002 - h; const s = 1 + h * .5; sh.scale.set(s, s, s); sh.material.opacity = .45 / (1 + h * 1.4); }
  }
  const hOf = g => g.userData.h0 || 0;
  function drop(g) { if (g.userData.sh) g.userData.sh.material.dispose(); if (g.parent) g.parent.remove(g); }
  function land(g, my) { anim(160, k => { const s = 1 + Math.sin(k * Math.PI) * .05; g.scale.set(s, 1 / s, s); }, () => g.scale.set(1, 1, 1), my); }
  // a counter leaving the board: up, a little turn, shrinking away
  function vanish(g, delay, my) {
    setTimeout(() => {
      if (my !== tok) { drop(g); return; }
      const x0 = g.position.x, z0 = g.position.z;
      anim(340, k => { lift(g, Math.sin(k * Math.PI * .6) * .5); const s = 1 - io(k) * .85; g.scale.set(s, s, s); g.rotation.z = k * .6; g.position.x = x0; g.position.z = z0; }, () => drop(g));
    }, delay);
  }
  function applySel() {
    let els; try { els = pcEls; } catch (e) { return; }
    for (const [i, o] of P3) {
      const el = els.get(i); if (!el) continue;
      const on = el.classList.contains('sel'), g = o.g;
      if (g.userData.moving || on === !!g.userData.up) continue;
      g.userData.up = on; const h0 = hOf(g), h1 = on ? .26 : 0;
      anim(on ? 130 : 110, k => lift(g, h0 + (h1 - h0) * io(k)));
    }
  }
  function mirror() {
    let els; try { els = pcEls; } catch (e) { return; }
    build();
    tok++;
    const want = new Map(); for (const [i, el] of els) want.set(i, +el.dataset.k);
    for (const [i, o] of P3) if (want.get(i) !== o.k) { drop(o.g); P3.delete(i); }
    for (const [i, k] of want) {
      let o = P3.get(i);
      if (!o) { o = { g: mk(k, i), k, inc: false }; P3.set(i, o); }
      const g = o.g, [x, z] = xz(i); g.position.x = x; g.position.z = z; g.scale.set(1, 1, 1); g.rotation.z = 0; g.userData.moving = false; g.userData.up = false; lift(g, 0);
    }
    applySel(); T3.kick(300);
  }
  // a move as the page animates it (the same timing: the removal first, HOP per square / leap, taken counters leave at the end)
  const HOP = 260;
  function travel(m, before) {
    const my = tok, f = E.mFrom(m), to = E.mTo(m), o = P3.get(f); if (!o) return false;
    const fx = E.effect(before, m), path = fx.path, g = o.g;
    P3.delete(f); P3.set(to, o);
    fx.takes.forEach((q, k) => { const c = P3.get(q); if (c) { P3.delete(q); vanish(c.g, k * HOP + HOP * .45, my); } });
    g.userData.moving = true; g.userData.up = false;
    const pts = path.map(xz), h0 = hOf(g), legs = path.length - 1, dur = legs * HOP, hopH = fx.takes.length ? .7 : .16;   // a jump clears the goose; a step skims the board
    anim(dur, k => {
      const r = k * legs, i = Math.min(legs - 1, Math.floor(r)), q = r - i, [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
      g.position.x = x0 + (x1 - x0) * q; g.position.z = z0 + (z1 - z0) * q;
      lift(g, Math.max(0, Math.sin(q * Math.PI) * hopH + (i === 0 ? h0 * (1 - q) : 0)));
    }, () => { g.userData.moving = false; lift(g, 0); land(g, my); }, my);
    return true;
  }
  const oSync = window.syncPieces;
  window.syncPieces = function () { const r = oSync.apply(this, arguments); try { mirror(); } catch (e) {} return r; };
  const oAnim = window.animateMove;
  window.animateMove = function (m, before) {
    const ok = oAnim.apply(this, arguments);
    if (ok && !(typeof isPass === 'function' && isPass(m))) { try { if (build() || !animOk() || !travel(m, before)) mirror(); } catch (e) { try { mirror(); } catch (x) {} } }
    return ok;
  };
  if (piecesDom) new MutationObserver(() => applySel()).observe(piecesDom, { subtree: true, attributes: true, attributeFilter: ['class'] });
  build();
  try { mirror(); } catch (e) {}
  T3.kick(800);

  /* ---------- the new-game dialog's design tab: 「3D盤」「3D駒」 rows under the 2D boards (shared AtlasSkin.rows3d) ---------- */
  { const row = document.getElementById('bdRow'), h = row && (row.closest('.field') || row.parentNode), is3 = () => !V || V.is3d();
    const go3 = () => { if (V && !V.is3d()) V.set(true); try { mirror(); } catch (e) {} };
    const R3 = AtlasSkin.rows3d && h ? AtlasSkin.rows3d({ id: 'foxgeese', host: h, is3, clear: row, board: go3, piece: go3, p3: { ja: '3D駒', en: '3D pieces', zh: '3D棋子', 'zh-TW': '3D棋子', ko: '3D 말', es: 'Piezas 3D', fr: 'Pièces 3D', pt: 'Peças 3D', de: '3D-Figuren', ru: '3D-фигуры', tr: '3D taşlar', id: 'Bidak 3D', hi: '3D मोहरे', ar: 'قطع ثلاثية الأبعاد' } }) : null;
    if (row && R3) row.addEventListener('click', e => { if (e.target.closest('button') && V) { V.set(false); setTimeout(() => R3.paint(), 0); } }, true);   // a 2D board: the 2D page
    { const pr = document.getElementById('pcRow'); if (pr && R3) pr.addEventListener('click', e => { if (e.target.closest('button') && V) { V.set(false); setTimeout(() => R3.paint(), 0); } }, true); }   // a 2D piece set too (2026-11-19: the 駒 box has 3D | 2D now)
    if (R3 && typeof window.designPickers === 'function') { const od = window.designPickers; window.designPickers = function () { const r = od.apply(this, arguments); try { R3.paint(); } catch (e) {} return r; }; }
    addEventListener('storage', e => { if (e.key === 'atlas-foxgeese-look' || e.key === 'atlas-foxgeese-pc3') { try { mirror(); } catch (x) {} if (R3) R3.paint(); } });
  }

  window.__fgSkin = { pieces: () => P3.size, built: () => built, at: i => { const [x, z] = xz(i); return T3.project(x, z, Y); } };
})();
