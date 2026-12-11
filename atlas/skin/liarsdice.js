/* =====================================================================
   Liar's Dice — portal skin (card/liarsdice/?skin=atlas, 2026-12-05)
   The full page keeps every feature (AI in 20 levels, 2–6 players, the rule presets, rated games, lessons, the tutorial,
   the probability calculator, review, statistics, the coach…). This file:
     • draws the 3D table of the portal (atlas/models/liarsdice.js: the walnut rim and the cloth chosen in the portal's 盤 row)
       under the page's table; the page keeps its name plates, speech bubbles, the bid in the middle and the bid bar on top
     • mirrors the seats into leather cups and dice of the portal's 駒 set: the cups shake while the dice are rolled, yours is
       lifted aside so your dice show; at a call every cup is lifted and all dice show, the ones that count raised a little
     • the page's pictures of the cups and dice are hidden while the 3D table is on (a 「3D」 tile first in the design's table row
       keeps the choice; the 2D tables show the plain 2D page)
   No bosses: as the other card / dice tables with several players (common rule of the portal's 3D table, liarsdice-spec.md).
   Rendering is on demand (Table3D.kick); nothing is drawn while idle.
   ===================================================================== */
(function () {
  'use strict';
  const THREE = window.THREE, T3 = window.Table3D, L3 = T3 && T3.liarsdice;
  const P = window.LdPage;
  if (!THREE || !T3 || !L3 || !window.AtlasSkin || !P) return;
  const boardDom = document.getElementById('ldTable'), de = document.documentElement;
  if (!boardDom) return;
  de.classList.add('atlas-liarsdice');
  let root = L3.table(), U3 = root.userData, Y = U3.top;
  const TW = L3.W || 15, TD = L3.H || 11;

  const st = document.createElement('style');
  st.textContent = `
html.atlas-liarsdice.hb-atlas,html.atlas-liarsdice.hb-atlas body{--hb-h:64px}
html.atlas-liarsdice.hb-atlas .stage{padding-top:calc(var(--hb-h) + 14px)!important}
html.atlas-liarsdice .controls .btn{background:#fff!important;border:2px solid #efe3c8!important;color:#2b3044!important;box-shadow:0 2px 0 #e6d9bd!important}
html.atlas-liarsdice .controls .btn:disabled{opacity:.45}
html.atlas-liarsdice .actbar{background:rgba(255,253,246,.97)!important;border:2px solid #efe3c8!important;box-shadow:0 12px 30px -14px rgba(40,30,10,.4)!important;color:#2b3044!important}
html.atlas-liarsdice .actbar button:not(.abtn),html.atlas-liarsdice .actbar .seg button{background:#fff!important;color:#2b3044!important;border-color:#e2d6bf!important}
html.atlas-liarsdice .actbar button.sel,html.atlas-liarsdice .actbar button.on{border-color:#2b3044!important}
html.atlas-liarsdice .actbar :is(b,small,span,em){color:inherit}
html.atlas-liarsdice .m-tabs{background:rgba(255,253,246,.97)!important;border-top:2px solid #efe3c8!important}
html.atlas-liarsdice .m-tabs button{color:#8a7d66!important}html.atlas-liarsdice .m-tabs button.sel,html.atlas-liarsdice .m-tabs button[aria-selected=true]{color:#c0392b!important}
html.atlas-liarsdice .ld-felt,html.atlas-liarsdice .board-wrap > .felt{opacity:0!important}
html.atlas-liarsdice .board-wrap{background:transparent!important;box-shadow:none!important;border-color:transparent!important}
html.atlas-liarsdice .board-wrap::before,html.atlas-liarsdice .board-wrap::after{display:none!important}
html.atlas-liarsdice #ldTable .cup,html.atlas-liarsdice #ldTable .dice{visibility:hidden!important}
html.atlas-liarsdice #ldTable .plate{background:rgba(255,253,246,.94)!important;color:#2b3044!important;box-shadow:0 2px 8px rgba(0,0,0,.25)!important}
html.atlas-liarsdice #ldTable .plate small,html.atlas-liarsdice #ldTable .plate b{color:inherit!important}
`;
  document.head.appendChild(st);

  const skin = AtlasSkin.init({
    margin: .06,
    persp: 6,
    board: boardDom,
    npc: false,
    guide: '../images/atlas/g-dice.webp', guideFallback: '../images/atlas/liarsdice.webp',
    bubbles: [],
    skip: 'plate|seat|bub|mid|cup|dice|die|actbar|ld-',
    start(lv, side, mode) {
      if (!document.getElementById('btnStart')) return null;
      if (mode === 'lesson' || mode === 'puzzle') { if (!window.AtlasDeep) return null; return AtlasDeep(mode); }
      P.openNew(); const NG = P.NG; if (!NG) return null;
      NG.mode = mode === 'rated' ? 'rated' : 'ai';
      if (lv >= 1 && lv <= 20) NG.lvl = lv;
      { const z = +new URLSearchParams(location.search).get('size'); if (z >= 2 && z <= 6 && NG.mode !== 'rated') NG.players = z; }   // (the portal card's 人数)
      P.renderNew(); document.getElementById('btnStart').click();
      return true;
    },
  });
  if (!skin) return;
  // the DOM table's height is `size` world units: the slab (TW × TD) fits inside it whatever the table's shape
  const sizeNow = () => { const w = boardDom.clientWidth || 1, h = boardDom.clientHeight || 1; return Math.max(TD + .6, (TW + .6) * h / w); };
  let size = sizeNow();
  T3.show('liarsdice', root, { still: true });
  skin.alignTo(size, Y);
  const V = skin.view && skin.view({ key: 'atlas-liarsdice-view', cls: ['atlas-liarsdice'], init: true });
  addEventListener('resize', () => requestAnimationFrame(() => { const s = sizeNow(); if (Math.abs(s - size) > .05) { size = s; skin.alignTo(size, Y); } mirror(); }));
  T3.kick(800);

  /* ---------- cups and dice from the seats on the page ---------- */
  const SET = () => (T3.PIECES && T3.PIECES.liarsdice ? T3.PIECES.liarsdice.get() : 'bone');
  const seatsG = new THREE.Group(); root.add(seatsG);
  const S3 = new Map();   // seat → { cup, dice: [], key, base: [x, z] }
  let raf = 0;
  const wxz = el => {   // a seat's place on the page → the table (the DOM table's centre is the world's origin)
    const w = boardDom.clientWidth, h = boardDom.clientHeight, u = h / size;
    const px = parseFloat(el.style.left) / 100 * w, py = parseFloat(el.style.top) / 100 * h;
    return [(px - w / 2) / u, (py - h / 2) / u];
  };
  function gameState() { try { return { g: P.G(), U: P.U, M: P.M }; } catch (e) { return null; } }
  function clearSeat(p) { const o = S3.get(p); if (!o) return; seatsG.remove(o.cup); o.dice.forEach(d => seatsG.remove(d)); S3.delete(p); }
  function mirror() {
    const s = gameState(); if (!s || !s.g) { for (const p of [...S3.keys()]) clearSeat(p); T3.kick(200); return; }
    const { g, U: UU } = s, rev = UU.rev, n = g.n, phase = UU.phase, setK = SET();
    const bidF = rev ? rev.res.bid.f : 0, wild = rev ? rev.res.wild : (window.LD && LD.wildOn ? LD.wildOn(g) : true);
    for (let p = 0; p < 6; p++) {
      const el = boardDom.querySelector('.seat.s' + p);
      const nd = el ? (rev ? rev.res.diceBefore[p] : g.dice[p]) : 0;
      if (!el || p >= n || !(nd > 0)) { clearSeat(p); continue; }
      const [x, z] = wxz(el), hand = (rev ? rev.res.hands[p] : g.hands[p]) || [];
      const show = !!rev || (p === 0 && phase !== 'roll');
      const key = [setK, x.toFixed(2), z.toFixed(2), show ? hand.join('') : nd, rev ? 'r' : '', p === 0 ? phase : ''].join('|');
      let o = S3.get(p);
      if (!o || o.key !== key) {
        clearSeat(p);
        const cup = L3.cup(p), dice = [];
        // toward the table's middle: the dice lie in front of the cup, the lifted cup rests beside them
        const len = Math.hypot(x, z) || 1, ix = -x / len, iz = -z / len, sx = -iz, sz = ix;
        if (show) hand.forEach((f, i) => { const d = L3.die(f, setK), k = i - (hand.length - 1) / 2, cnt = rev && (f === bidF || (wild && f === 1 && bidF !== 1));
          d.position.set(x + ix * 1.9 + sx * k * .62, Y + L3.D / 2 + (cnt ? .12 : 0), z + iz * 1.9 + sz * k * .62); d.rotation.y = Math.atan2(sx, sz) + (k * .17); if (rev && !cnt) d.scale.setScalar(.92); seatsG.add(d); dice.push(d); });
        if (show) { cup.position.set(x + ix * 1.5 + sx * (L3.CUP.r1 + 1.9), Y + L3.CUP.r1 * .9, z + iz * 1.5 + sz * (L3.CUP.r1 + 1.9)); cup.rotation.set(0, Math.atan2(sx, sz), -1.25); }
        else { cup.position.set(x + ix * .6, Y, z + iz * .6); cup.rotation.set(0, Math.atan2(ix, iz), 0); }
        seatsG.add(cup);
        o = { cup, dice, key, base: cup.position.clone(), shaking: false }; S3.set(p, o);
      }
      o.shaking = !show && phase === 'roll';
    }
    if ([...S3.values()].some(v => v.shaking)) { if (!raf) shake(); }
    T3.kick(400);
  }
  function shake() {
    raf = requestAnimationFrame(t => {
      raf = 0; let any = false;
      for (const [p, o] of S3) {
        if (!o.shaking) { o.cup.position.copy(o.base); continue; }
        any = true; const k = t / 1000 * 18 + p;
        o.cup.position.set(o.base.x + Math.sin(k * 2.1) * .06, o.base.y + Math.abs(Math.sin(k)) * .28, o.base.z + Math.cos(k * 1.7) * .05);
        o.cup.rotation.x = Math.sin(k * 1.3) * .12; o.cup.rotation.z = Math.cos(k * 1.1) * .12;
      }
      T3.kick(120);
      if (any) shake(); else for (const [, o] of S3) { o.cup.rotation.x = 0; o.cup.rotation.z = 0; }
    });
  }
  P.onRender = mirror;
  addEventListener('storage', e => { if (e.key === 'atlas-liarsdice-look') { seatsG.parent && seatsG.parent.remove(seatsG); root = L3.table(); U3 = root.userData; Y = U3.top; root.add(seatsG); T3.show('liarsdice', root, { still: true }); skin.alignTo(size, Y); S3.forEach((_, p) => clearSeat(p)); mirror(); } else if (e.key === 'atlas-liarsdice-pc3') { [...S3.keys()].forEach(clearSeat); mirror(); } });
  setInterval(() => { try { const s = gameState(); if (s && s.U && (s.U.phase === 'roll' || s.U.phase === 'reveal')) mirror(); } catch (e) {} }, 400);
  try { mirror(); } catch (e) {}
  window.__ldSkin = { cups: () => S3.size, dice: () => [...S3.values()].reduce((a, o) => a + o.dice.length, 0), view: V };
})();
