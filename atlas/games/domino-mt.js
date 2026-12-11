/* =====================================================================
   ドミノ — メキシカン・トレイン on the portal's 3D table (2026-11-30). Started by atlas/games/domino.js (sizes 62–68 = 2–8
   players) and by the puzzles / lessons / rules course of the Mexican train.
   · Rules: ../card/domino/mexican.js (MexTrain) · players: ../card/domino/mexai.js (MexAI, through DominoAI.chooseAsync: a Web Worker)
     · tiles: atlas/models/domino.js tile12 (double twelve, coloured pips) · texts: ../card/domino/i18n.js (mt.*).
   · The table, so that every train reads at a glance:
       – the station (a round platform) on the left holds the engine double, standing across;
       – one TRACK per train, a coloured strip running right from the station, stacked top to bottom: the Mexican train first
         (gold, striped), then the other players in turn order, YOUR train at the bottom (nearest you, outlined);
       – at the left of each track its owner's name plate (in the owner's colour) and, when the train is open to everybody,
         a little locomotive marker in that colour (the Mexican train's is always there);
       – the tiles run along the track (doubles across); a train that grows too long for the track shrinks to fit, and with many
         players every track narrows — the whole table always fits the screen, also on an upright phone;
       – an uncovered double pulses; the train you must cover is outlined in red.
     Your hand leans back toward you at the near edge (shrinking when it grows long); the boneyard is a heap at the near right.
     The other players' hands are not on the table: the side list shows each player's colour, tiles left, total and marker.
   · Tap a glowing tile: if it fits one train only it goes there, otherwise green ghosts show the trains it can go on — tap one.
     Nothing fits: tap the boneyard (or the HUD button) to draw; a pass is knocked by itself and your marker goes out.
   ===================================================================== */
(function () {
  'use strict';
  const COL = ['#f5b731', '#4aa3ff', '#ff6b6b', '#4fd18b', '#b77dff', '#ff9f43', '#2ed1d1', '#ff7eb6'], MEXC = '#d4372c';
  const UU = .44;   // a layout unit in metres (one tile is 2 × 1 units)

  /* ---------- where everything lies (units: x −15…15 left → right, z −11.6…11.6 far → near) ---------- */
  const ROW_TOP = -11.1, ROW_BOT = 4.7, X_LABEL = -11.4, X_MARK = -8.0, X0 = -7.1, X1 = 14.6, X_ENG = -13.3;
  function rowOrder(n) { const o = [n]; for (let s = 1; s < n; s++) o.push(s); o.push(0); return o; }   // Mexican, others, you
  function place(G) {
    const n = G.n, order = rowOrder(n), R = order.length, p = Math.min(3.6, (ROW_BOT - ROW_TOP) / R), scRow = Math.min(1.35, p / 2.3);
    const rows = {}, tiles = [], ends = {};
    order.forEach((k, i) => {
      const z = ROW_TOP + p * (i + .5), T = G.trains[k];
      let len = 0; T.tiles.forEach(t => { len += (t.o === t.x ? 1 : 2) + .1; });
      const sc = Math.min(scRow, len > 0 ? (X1 - X0) / (len + 2) : scRow);   // (+2: room for the next tile)
      rows[k] = { k, i, z, p, sc };
      let x = X0;
      T.tiles.forEach((t, j) => {
        const d = t.o === t.x, L = (d ? 1 : 2) * sc;
        tiles.push({ id: t.id, k, j, cx: x + L / 2, cz: z, ang: d ? Math.PI / 2 : 0, flip: !d && window.MexTrain.TILES[t.id][0] !== t.o, sc, d });
        x += L + .1 * sc;
      });
      ends[k] = { x: x + sc, z, sc };   // where the next tile's centre would be (a non-double)
    });
    return { rows, tiles, ends, order, p };
  }

  function start(ctx, H) {
    const T3 = ctx.Table3D, TH = window.THREE, MT = window.MexTrain, AI = window.MexAI, X = T3.domino, lang = ctx.lang;
    const t = (k, v) => H.tx(lang, k, v), SND = H.SND, PZ = H.PZ || null;
    const n = PZ ? PZ.n : Math.max(2, Math.min(8, H.players || 4)), level = Math.max(1, Math.min(20, +ctx.level || 6));
    const board = T3.MODELS.domino(true); T3.show('domino', board);
    const MH = X.MH, set = X.setNow();
    const W = X.MW + .7, Dd = X.MD + .7;
    const baseFit = () => innerHeight > innerWidth * 1.15 ? { w: W + 1.7, d: Dd + 1.4, y: MH + .2, pitch: 1.12 } : { w: W - .2, d: Dd + .2, y: MH + .2, pitch: 1.06 };
    if (T3.fit) T3.fit(baseFit());
    const css = document.createElement('style'); css.textContent = H.CSS + MCSS; document.head.appendChild(css);
    const nameOf = s => s === 0 ? t('you') : t('cpu', { n: s });
    const colOf = k => k === n ? MEXC : COL[k % COL.length];

    let M = null, G = null, stopped = false, busy = false, over = false, tok = 0, sel = -1, ghosts = [], hintId = -1, lastSnap = null, lay = null;
    const RS = !PZ && !H.GUIDE && ctx.mode !== 'rated' && ctx.resume && ctx.resume.M && ctx.resume.M.G ? ctx.resume : null;   // 途中セーブ (atlas/app.js): the match at your turn
    let svM = null;
    function restore(snap) { tok++; M = MT.cloneMatch(snap); G = M.G; clearTiles(); buildDeco(); myOrder = handOrder(); settleAll(1).then(() => { for (let s = 1; s < n; s++) G.hands[s].forEach(id => { const g = meshes[id]; if (g) { board.remove(g); board.remove(g.userData.sh); delete meshes[id]; } }); markers(false); busy = false; next(); }); }   // (待った / 続きから: the match as it was, on the table)
    const timers = [];
    const later = (f, ms) => { const my = tok; timers.push(setTimeout(() => { if (!stopped && my === tok) f(); }, ms)); };
    const sleep = ms => new Promise(r => later(r, ms));
    const anim = (dur, f, done) => { const t0 = performance.now(), my = tok; (function s(nw) { if (stopped || my !== tok) return; const k = Math.min(1, Math.max(0, (nw - t0) / dur)); f(k); if (T3.kick) T3.kick(120); if (k < 1) requestAnimationFrame(s); else if (done) done(); })(t0); };
    const animP = (dur, f) => new Promise(r => anim(dur, f, r));
    const ez = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const W3 = (u, v) => new TH.Vector3(u * UU, MH + .001, v * UU);

    /* ---------- the decor: station, tracks, plates, markers ---------- */
    const deco = new TH.Group(); board.add(deco);
    const mats = [], geos = [];
    const keep = (m, g) => { if (m) mats.push(m); if (g) geos.push(g); return m || g; };
    function plateTex(text, col, you) {
      return T3.canvasTex('mtPlate' + text + col + (you ? 'y' : ''), 256, 64, (c, w, h) => {
        w = w || 256; h = h || 64; c.clearRect(0, 0, w, h);
        c.fillStyle = col; const r = 26; c.beginPath(); c.moveTo(r, 4); c.arcTo(w - 4, 4, w - 4, h - 4, r); c.arcTo(w - 4, h - 4, 4, h - 4, r); c.arcTo(4, h - 4, 4, 4, r); c.arcTo(4, 4, w - 4, 4, r); c.fill();
        if (you) { c.lineWidth = 6; c.strokeStyle = '#fffdf6'; c.stroke(); }
        c.fillStyle = '#ffffff'; c.font = '900 34px "Zen Maru Gothic","Fredoka",system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        let s = text; while (c.measureText(s).width > w - 30 && s.length > 2) s = s.slice(0, -1); c.fillText(s, w / 2, h / 2 + 2);
      });
    }
    function loco(col) {   // a little locomotive: boiler, cab, chimney, wheels (the train's marker)
      const g = new TH.Group(), m = keep(T3.M({ color: col, roughness: .45, metalness: .1 })), dk = keep(T3.M({ color: '#2b2b33', roughness: .5, metalness: .4 }));
      const boiler = new TH.Mesh(keep(null, new TH.CylinderGeometry(.11, .11, .36, 16)), m); boiler.rotation.z = Math.PI / 2; boiler.position.set(.06, .14, 0); g.add(boiler);
      const cab = new TH.Mesh(keep(null, new TH.BoxGeometry(.16, .22, .22)), m); cab.position.set(-.18, .16, 0); g.add(cab);
      const roof = new TH.Mesh(keep(null, new TH.BoxGeometry(.2, .03, .26)), dk); roof.position.set(-.18, .28, 0); g.add(roof);
      const ch = new TH.Mesh(keep(null, new TH.CylinderGeometry(.035, .05, .12, 10)), dk); ch.position.set(.17, .28, 0); g.add(ch);
      [-1, 1].forEach(sd => [-.16, .02, .16].forEach(x => { const w = new TH.Mesh(keep(null, new TH.CylinderGeometry(.05, .05, .03, 12)), dk); w.rotation.x = Math.PI / 2; w.position.set(x, .05, sd * .1); g.add(w); }));
      g.traverse(o => { if (o.isMesh) o.castShadow = true; });
      return g;
    }
    const rowDeco = {};   // k → { strip, plate, mark, edge }
    let station = null, engMesh = null;
    function buildDeco() {
      while (deco.children.length) deco.remove(deco.children[0]);
      lay = place(G);
      // the station: a round platform with a rim, spokes to every track
      const st = new TH.Group();
      const plat = new TH.Mesh(keep(null, new TH.CylinderGeometry(1.3 * UU, 1.4 * UU, .06, 40)), keep(T3.M({ color: '#cdb58c', roughness: .7 }))); plat.position.y = .03; plat.receiveShadow = true; st.add(plat);
      const rim = new TH.Mesh(keep(null, new TH.TorusGeometry(1.35 * UU, .025, 8, 48)), keep(T3.M({ color: '#7a5a34', roughness: .5, metalness: .2 }))); rim.rotation.x = Math.PI / 2; rim.position.y = .06; st.add(rim);
      st.position.copy(W3(X_ENG, (ROW_TOP + ROW_BOT) / 2)); st.position.y = MH; deco.add(st); station = st;
      lay.order.forEach(k => {
        const r = lay.rows[k], col = colOf(k), you = k === 0;
        // the spoke: a thin rail from the station to the track's start
        const a = W3(X_ENG + 1.2, (ROW_TOP + ROW_BOT) / 2), b = W3(X_LABEL - .2, r.z), d = b.clone().sub(a), len = d.length();
        const sp = new TH.Mesh(keep(null, new TH.BoxGeometry(len, .012, .05)), keep(T3.M({ color: col, roughness: .6 }))); sp.position.copy(a).add(b).multiplyScalar(.5); sp.position.y = MH + .008; sp.rotation.y = -Math.atan2(d.z, d.x); deco.add(sp);
        // the track: a strip in the owner's colour (the Mexican train striped gold), yours outlined
        const sw = (X1 - X_LABEL + .6) * UU, sh = r.p * .86 * UU;
        const strip = new TH.Mesh(keep(null, new TH.PlaneGeometry(sw, sh)), keep(new TH.MeshBasicMaterial({ color: col, transparent: true, opacity: k === n ? .3 : you ? .3 : .24, depthWrite: false, toneMapped: false })));
        strip.rotation.x = -Math.PI / 2; strip.position.copy(W3((X_LABEL - .6 + X1) / 2, r.z)); strip.position.y = MH + .004; strip.renderOrder = 1; deco.add(strip);
        let edge = null;
        if (you || k === n) { const eg = new TH.EdgesGeometry(new TH.PlaneGeometry(sw, sh)); keep(null, eg); edge = new TH.LineSegments(eg, keep(new TH.LineBasicMaterial({ color: you ? '#fffdf6' : '#ffd35c', transparent: true, opacity: .9 }))); edge.rotation.x = -Math.PI / 2; edge.position.copy(strip.position); edge.position.y += .002; deco.add(edge); }
        // the name plate
        const tex = plateTex(k === n ? t('mt.mexican') : nameOf(k), col, you);
        const pw = Math.min(3.2, Math.max(2.2, r.p * 1.5)) * UU, ph = pw / 4;
        const plate = new TH.Mesh(keep(null, new TH.PlaneGeometry(pw, ph)), keep(new TH.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })));
        plate.rotation.x = -Math.PI / 2; plate.position.copy(W3(X_LABEL + pw / UU / 2 - .3, r.z)); plate.position.y = MH + .008; plate.renderOrder = 2; deco.add(plate);
        // the marker
        const mk = loco(col); mk.scale.setScalar(Math.min(1.2, r.p / 1.6)); mk.position.copy(W3(X_MARK, r.z)); mk.position.y = MH + .004; mk.visible = !!G.trains[k].mark; deco.add(mk);
        rowDeco[k] = { strip, plate, mark: mk, edge, z: r.z };
      });
      // the engine on the station (across the platform)
      engMesh = X.tile12(G.engId, set); engMesh.position.copy(W3(X_ENG, (ROW_TOP + ROW_BOT) / 2)); engMesh.position.y = MH + .065; engMesh.rotation.y = Math.PI / 2; engMesh.scale.setScalar(1.15); deco.add(engMesh);
    }
    function markers(pop) {
      for (const k in rowDeco) { const R = rowDeco[k], on = !!G.trains[k].mark;
        if (on && !R.mark.visible && pop) { R.mark.visible = true; const s0 = R.mark.scale.x; anim(320, q => R.mark.scale.setScalar(s0 * (q < .7 ? q / .7 * 1.2 : 1.2 - (q - .7) / .3 * .2))); }
        else R.mark.visible = on; }
      for (const k in rowDeco) if (rowDeco[k].strip) rowDeco[k].strip.material.color.set(G.open === +k ? '#ff3d55' : colOf(+k));
    }

    /* ---------- tiles ---------- */
    const meshes = {};
    const shadowOf = () => { const s = T3.contact(X.TL * .62, .32); s.position.y = .003; return s; };
    function mesh(id) { if (meshes[id]) return meshes[id]; const g = X.tile12(id, set); g.userData.sh = shadowOf(); board.add(g); meshes[id] = g; return g; }
    function clearTiles() { for (const id in meshes) { const g = meshes[id]; board.remove(g); if (g.userData.sh) board.remove(g.userData.sh); delete meshes[id]; } }
    const tmp = new TH.Object3D();
    let myOrder = [];
    function handOrder() { const h = G.hands[0].slice(); h.sort((a, b) => MT.TILES[a][0] - MT.TILES[b][0] || MT.TILES[a][1] - MT.TILES[b][1]); return h; }
    function targetOf(id, w) {
      tmp.position.set(0, 0, 0); tmp.quaternion.identity(); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(1);
      if (w.kind === 'lay') { const p = w.p; tmp.position.copy(W3(p.cx, p.cz)); tmp.rotation.set(0, p.ang + (p.flip ? Math.PI : 0), 0); tmp.scale.setScalar(p.sc); }
      else if (w.kind === 'hand') { X.handPose(tmp, 'S', w.i, w.m, true); const f = Math.min(1, 12.6 / Math.max(1, w.m * .67)); tmp.position.x *= f; tmp.scale.multiplyScalar(f); }
      else if (w.kind === 'bone') { const i = w.i, L = Math.floor(i / 6), j = i % 6, c = j % 3, r = Math.floor(j / 3), jit = Math.sin(i * 12.9898) * .5;   // (a heap at the right, between the tracks and your hand)
        tmp.position.copy(W3(9.6 + c * 2.05 + jit * .2, 5.6 + r * 1.05 + jit * .1)); tmp.position.y = MH + .001 + L * X.TH * .95; tmp.rotation.set(Math.PI, jit * .1, 0); tmp.position.y += X.TH * .9; tmp.scale.setScalar(.9); }
      else if (w.kind === 'shown') { const sc = .62, i = w.i, z = lay.rows[w.s] ? lay.rows[w.s].z : 0; tmp.position.copy(W3(X1 - (w.m - i) * 1.1 * sc - .2, z)); tmp.position.y = MH + .03; tmp.rotation.set(0, Math.PI / 2, 0); tmp.scale.setScalar(sc); }
      return { p: tmp.position.clone(), q: tmp.quaternion.clone(), s: tmp.scale.x };
    }
    function whereAll(reveal) {
      lay = place(G); const W2 = {};
      lay.tiles.forEach(p => { W2[p.id] = { kind: 'lay', p }; });
      myOrder = myOrder.filter(id => G.hands[0].includes(id)); G.hands[0].forEach(id => { if (!myOrder.includes(id)) myOrder.push(id); });
      myOrder.forEach((id, i) => { W2[id] = { kind: 'hand', i, m: myOrder.length }; });
      if (reveal) for (let s = 1; s < n; s++) G.hands[s].forEach((id, i) => { W2[id] = { kind: 'shown', s, i, m: G.hands[s].length }; });
      G.bone.forEach((id, i) => { if (i < 40) W2[id] = { kind: 'bone', i }; });   // (the heap shows at most 40)
      return W2;
    }
    function setPose(g, P) { g.position.copy(P.p); g.quaternion.copy(P.q); g.scale.setScalar(P.s); }
    function shadows() { for (const id in meshes) { const g = meshes[id], s = g.userData.sh; if (!s.parent) board.add(s); s.position.set(g.position.x, MH + .004, g.position.z); s.scale.setScalar(g.scale.x); s.visible = g.position.y < MH + .3; } }
    async function settleAll(dur, skip) {
      const W2 = whereAll(false), mv = [];
      for (const id in meshes) if (!W2[id]) { const g = meshes[id]; board.remove(g); if (g.userData.sh) board.remove(g.userData.sh); delete meshes[id]; }
      for (const id in W2) { if (skip && skip.has(+id)) continue; const fresh = !meshes[id], g = mesh(+id), P = targetOf(+id, W2[id]); if (fresh) { setPose(g, P); continue; } if (g.position.distanceTo(P.p) > .002 || g.quaternion.angleTo(P.q) > .002 || Math.abs(g.scale.x - P.s) > .002) mv.push([g, g.position.clone(), g.quaternion.clone(), g.scale.x, P]); }
      shadows();
      if (!mv.length) return;
      await animP(dur || 300, k => { const e = ez(k); mv.forEach(([g, p0, q0, s0, P]) => { g.position.lerpVectors(p0, P.p, e); g.quaternion.slerpQuaternions(q0, P.q, e); g.scale.setScalar(s0 + (P.s - s0) * e); }); shadows(); });
      mv.forEach(([g, , , , P]) => setPose(g, P)); shadows();
    }
    // a tile flies: from your hand, or (another player) from above its owner's plate, in an arc, and lands with a click
    async function fly(id, who) {
      const g = mesh(id), W2 = whereAll(false), P = targetOf(id, W2[id]);
      if (who !== 0 && G.hands[who] && !g.userData.seen) { const r = lay.rows[who]; g.position.copy(W3(X_LABEL, r ? r.z : 0)); g.position.y = MH + .9; g.scale.setScalar(P.s); }
      g.userData.seen = true;
      const p0 = g.position.clone(), q0 = g.quaternion.clone(), s0 = g.scale.x, d = p0.distanceTo(P.p), top = .5 + d * .06, sh = g.userData.sh;
      SND.lift();
      await animP(Math.min(640, 340 + d * 30), k => { const e = ez(k), h = Math.sin(Math.PI * Math.min(1, k * 1.05)) * top; g.position.lerpVectors(p0, P.p, e); g.position.y += h * (1 - k * .15); g.quaternion.slerpQuaternions(q0, P.q, Math.min(1, e * 1.25)); g.scale.setScalar(s0 + (P.s - s0) * e);
        if (!sh.parent) board.add(sh); sh.position.set(g.position.x, MH + .004, g.position.z); sh.visible = true; sh.material.opacity = .14 + .2 * (1 - h / Math.max(.01, top)); });
      if (stopped) return;
      setPose(g, P); sh.material.opacity = .32; SND.click(who === 0 ? 1 : .85);
      const ax = new TH.Vector3(Math.random() - .5, 0, Math.random() - .5).normalize();
      await animP(150, k => { g.position.y = P.p.y + Math.sin(k * Math.PI) * .028 * (1 - k); g.quaternion.copy(P.q).multiply(new TH.Quaternion().setFromAxisAngle(ax, Math.sin(k * Math.PI * 2) * .035 * (1 - k))); });
      setPose(g, P); shadows();
    }

    /* ---------- HUD, side list, messages ---------- */
    let toastEl = null, toastT = 0, side = null;
    function toast(m, ms) { if (toastEl) toastEl.remove(); clearTimeout(toastT); if (!m || stopped) return; toastEl = document.createElement('div'); toastEl.className = 'dmtoast'; toastEl.textContent = m; document.body.appendChild(toastEl); const el = toastEl; toastT = setTimeout(() => { el.remove(); if (toastEl === el) toastEl = null; }, ms || 1800); }
    const floats = [];
    function floatAt(u, v, text, cls) { const w = W3(u, v), p = T3.project(w.x, w.z, MH + .3), el = document.createElement('div'); el.className = cls || 'dmfloat'; el.textContent = text; el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; document.body.appendChild(el); floats.push(el); setTimeout(() => { el.remove(); const i = floats.indexOf(el); if (i >= 0) floats.splice(i, 1); }, 1400); }
    function bubble(s, text) { const r = lay && lay.rows[s]; floatAt(X_LABEL + 1.2, r ? r.z : 0, text, 'dmbub'); }
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function sideList() {
      if (!side) { side = document.createElement('div'); side.className = 'mtside'; document.body.appendChild(side); }
      const tot = M.score;
      side.innerHTML = `<div class="mth">${esc(t('mt.round', { i: G ? G.round : 1, n: M.rounds.length }))} · <span class="eng">${esc(t('mt.engine', { v: G ? G.eng : M.rounds[0] }))}</span></div>`
        + [...Array(n).keys()].map(s => `<div class="mtr${G && !G.over && G.turn === s ? ' on' : ''}${s === 0 ? ' me' : ''}"><i style="background:${colOf(s)}"></i><span class="nm">${esc(nameOf(s))}</span>${G && G.trains[s].mark ? '<span class="mk" title="' + esc(t('mt.open')) + '">🚂</span>' : ''}<span class="ct">${G ? G.hands[s].length : 0}</span><b>${tot[s]}</b></div>`).join('');
    }
    function hud() {
      if (!M) return;
      const drawB = G && !G.over && G.turn === 0 && !busy && MT.legal(G).some(m => m.t === 'draw') ? `<button type="button" class="btn dmb" data-dm="draw">${esc(t('btn.draw'))}</button>` : '';
      const st = G && G.open >= 0 ? `<span class="dmm mtdbl">${esc(t('mt.coverNow', { v: G.trains[G.open].end }))}</span>` : `<span class="dmm">${esc(t('hud.bone', { n: G ? G.bone.length : 0 }))}</span>`;
      if (ctx.hud) ctx.hud(`<span class="dmhud">${st}${drawB}</span>`);
      sideList();
      if (ctx.onTurn) ctx.onTurn(G && !G.over ? (G.turn === 0 ? 0 : 1) : -1, { human: G && !G.over && G.turn === 0, ply: G ? G.log.length : 0 });
    }

    /* ---------- marks ---------- */
    const glowM = new TH.MeshBasicMaterial({ color: 0x8dffc0, transparent: true, opacity: .95, depthWrite: false, toneMapped: false });   // (brighter than the 28-tile table's: the tiles are busier)
    const hintM = new TH.MeshBasicMaterial({ color: 0xff3d7f, transparent: true, opacity: .6, depthWrite: false, toneMapped: false });
    const selM = new TH.MeshBasicMaterial({ color: 0xffc23d, transparent: true, opacity: .7, depthWrite: false, toneMapped: false });
    const dblM = new TH.MeshBasicMaterial({ color: 0xff3d55, transparent: true, opacity: .7, depthWrite: false, toneMapped: false });
    const ghostMat = new TH.MeshBasicMaterial({ color: 0x3df59a, transparent: true, opacity: .5, depthWrite: false, toneMapped: false });
    const ringGeo = (() => { const s = new TH.Shape(), w = X.TL / 2 + .055, d = X.TW / 2 + .055, r = .1; s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d); s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d);
      const h = new TH.Path(), iw = X.TL / 2 + .012, id = X.TW / 2 + .012; h.moveTo(-iw, -id); h.lineTo(-iw, id); h.lineTo(iw, id); h.lineTo(iw, -id); h.closePath(); s.holes.push(h); const g = new TH.ShapeGeometry(s, 6); g.rotateX(-Math.PI / 2); return g; })();
    const boxGeo = new TH.BoxGeometry(X.TL - .02, X.TH, X.TW - .02);
    const rings = [];
    let pulseT = 0; const pulse = () => { if (stopped || !rings.length) { pulseT = 0; return; } glowM.opacity = .62 + .33 * Math.sin(performance.now() / 230); if (T3.kick) T3.kick(90); pulseT = setTimeout(() => requestAnimationFrame(pulse), 60); };
    function clearMarks() { rings.splice(0).forEach(r => { if (r.parent) r.parent.remove(r); }); ghosts.forEach(g => { if (g.parent) g.parent.remove(g); }); ghosts = []; }
    function ringOn(g, m) { const r = new TH.Mesh(ringGeo, m); r.position.y = X.TH + .004; r.renderOrder = 4; g.add(r); rings.push(r); if (!pulseT) pulse(); return r; }
    function myPlays() { return G && !G.over && G.turn === 0 ? MT.legal(G).filter(m => m.t === 'play') : []; }
    function showMarks() {
      clearMarks();
      if (G && G.open >= 0) { const T = G.trains[G.open], last = T.tiles[T.tiles.length - 1]; if (last && meshes[last.id]) ringOn(meshes[last.id], dblM); }
      if (busy || over || !G || G.over || G.turn !== 0) return;
      const P = myPlays(), ids = [...new Set(P.map(m => m.id))];
      ids.forEach(id => ringOn(mesh(id), id === sel ? selM : id === hintId ? hintM : glowM));
      if (sel >= 0) P.filter(m => m.id === sel).forEach(m => ghostFor(m));
    }
    function ghostFor(m) {
      const e = lay.ends[m.k]; if (!e) return;
      const d = MT.isDbl(m.id), g = new TH.Mesh(boxGeo, ghostMat); g.position.copy(W3(e.x + (d ? -.5 * e.sc : 0), e.z)); g.position.y = MH + X.TH / 2 + .01; g.rotation.y = d ? Math.PI / 2 : 0; g.scale.setScalar(e.sc);
      g.userData.move = m; board.add(g); ghosts.push(g);
    }
    function screenHit(e, objs, rad) { let best = null; for (const o of objs) { const p = T3.project(o.position.x, o.position.z, o.position.y), d = Math.hypot(p.x - e.clientX, p.y - e.clientY); if (d < rad && (!best || d < best.d)) best = { o, d }; } return best && best.o; }
    const pxPer = () => { const a = T3.project(0, 0, MH), b = T3.project(X.TL, 0, MH); return Math.max(22, Math.hypot(a.x - b.x, a.y - b.y)); };
    function onClick(e) {
      if (stopped || (T3.wasDrag && T3.wasDrag()) || busy || over || !G || G.over || G.turn !== 0) return;
      const L = MT.legal(G);
      if (L[0].t === 'draw') { doDraw(); return; }
      if (L[0].t === 'pass') return;
      const px = pxPer();
      if (ghosts.length) { const gh = screenHit(e, ghosts, px * .8); if (gh) { commit(gh.userData.move); return; } }
      const hit = screenHit(e, G.hands[0].map(id => meshes[id]).filter(Boolean), px * .55);
      if (!hit) { if (sel >= 0) { sel = -1; showMarks(); } return; }
      const id = hit.userData.id, P = L.filter(m => m.t === 'play' && m.id === id);
      if (!P.length) { toast(G.open >= 0 ? t('mt.coverNow', { v: G.trains[G.open].end }) : t('st.noFit')); return; }
      if (P.length === 1) { commit(P[0]); return; }
      sel = id; showMarks(); SND.lift();
    }
    function onHud(e) { const b = e.target.closest && e.target.closest('[data-dm]'); if (!b || stopped) return; e.stopPropagation(); if (b.dataset.dm === 'draw') doDraw(); else if (b.dataset.dm === 'next') nextRound(); }
    ctx.el.addEventListener('click', onClick); document.addEventListener('click', onHud, true);
    const onKey = e => { if (stopped || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return; if ((e.key === ' ' || e.key === 'Enter') && sumEl) { e.preventDefault(); nextRound(); } else if (e.key === 'd' && G && G.turn === 0 && MT.legal(G).some(m => m.t === 'draw')) doDraw(); };
    document.addEventListener('keydown', onKey);

    /* ---------- the game ---------- */
    async function deal() {
      tok++; clearMarks(); clearTiles(); hideSum();
      G = PZ ? PZ.setup(MT, M) : MT.newHand(M, Math.random);
      myOrder = handOrder();
      buildDeco();
      const W2 = whereAll(false), heap = {};
      for (const id in W2) { const g = mesh(+id); g.userData.seen = W2[id].kind === 'lay'; const P = targetOf(+id, W2[id]); if (W2[id].kind === 'lay') { setPose(g, P); continue; } g.position.copy(W3(X_ENG + (Math.random() - .5) * 2, (Math.random() - .5) * 3)); g.position.y = MH + X.TH; X.orient(g, [Math.cos(+id * 2.1), 0, Math.sin(+id * 2.1)], [0, -1, 0]); heap[id] = { p0: g.position.clone(), q0: g.quaternion.clone(), P }; }
      // the others' tiles go off the table (face down, to their owners)
      shadows(); SND.shuffle(); hud();
      const ids = Object.keys(heap);
      await animP(620, k => { ids.forEach((id, j) => { const q = Math.min(1, Math.max(0, k * 1.6 - j / ids.length * .6)), e = ez(q), h = heap[id], g = meshes[id]; g.position.lerpVectors(h.p0, h.P.p, e); g.position.y += Math.sin(q * Math.PI) * .35; g.quaternion.slerpQuaternions(h.q0, h.P.q, e); g.scale.setScalar(1 + (h.P.s - 1) * e); }); shadows(); });
      for (const id in heap) setPose(meshes[id], heap[id].P);
      // tiles in the others' hands are not on the table
      for (let s = 1; s < n; s++) G.hands[s].forEach(id => { const g = meshes[id]; if (g) { board.remove(g); board.remove(g.userData.sh); delete meshes[id]; } });
      shadows(); SND.slide(); markers(false);
      if (stopped) return;
      toast(PZ ? PZ.goalText(lang) : t('mt.start', { v: G.eng, p: nameOf(G.turn) }), 2200);
      await sleep(PZ ? 500 : 800);
      next();
    }
    function next() {
      if (stopped || over) return;
      busy = false; sel = -1; hintId = -1; markers(true); hud();
      if (G.over) { endRound(); return; }
      if (PZ && PZ.done && PZ.done(G)) { endRound(); return; }
      const L = MT.legal(G);
      if (G.turn === 0) {
        if (L[0].t === 'pass') { busy = true; SND.knock(); bubble(0, t('mt.passMark')); later(() => commit(L[0]), 760); return; }
        if (L[0].t === 'draw') { toast(G.open >= 0 ? t('mt.coverDraw', { v: G.trains[G.open].end }) : t('st.draw')); showMarks(); hud(); return; }
        if (G.again) toast(t('mt.coverYours', { v: G.trains[G.open].end }));
        if (!PZ) svM = MT.cloneMatch(M);   // (途中セーブ: your turn)
        SND.turn(); showMarks(); hud(); return;
      }
      busy = true; clearMarks(); showMarks(); hud();
      if (L[0].t === 'pass') { later(() => { SND.knock(); bubble(G.turn, t('mt.passMark')); later(() => commit(L[0]), 480); }, 320); return; }
      later(() => {
        if (L[0].t === 'draw') { commit(L[0]); return; }
        if (PZ) { commit(PZ.reply(MT, AI, G)); return; }
        const g0 = G, h0 = G.log.length, DA = window.DominoAI;
        (DA && DA.chooseAsync ? DA.chooseAsync(G, level, { budget: 600 }) : Promise.resolve(AI.choose(G, level, Math.random, { budget: 600 }))).then(m => { if (!stopped && !over && G === g0 && G.log.length === h0) commit(m); });
      }, n > 4 ? 180 + Math.random() * 160 : 260 + Math.random() * 220);
    }
    async function doDraw() { if (busy || !G || G.turn !== 0) return; const d = MT.legal(G).find(m => m.t === 'draw'); if (d) commit(d); }
    async function commit(m) {
      if (stopped || over) return;
      busy = true; clearMarks();
      const s = G.turn;
      if (s === 0 && m.t === 'play' && !PZ) lastSnap = MT.cloneMatch(M);
      const r = MT.apply(G, m);
      if (m.t === 'draw') { SND.draw(); if (s === 0) { myOrder.push(r.drew); await settleAll(260); } else { const g = meshes[r.drew]; if (g) { board.remove(g); board.remove(g.userData.sh); delete meshes[r.drew]; } await settleAll(200); } if (stopped) return; hud(); later(next, s === 0 ? 120 : 160); return; }
      if (m.t === 'pass') { if (s !== 0) SND.knock(); markers(true); if (PZ && PZ.after) PZ.after(G, m); hud(); later(next, 360); return; }
      await Promise.all([fly(m.id, s), sleep(90).then(() => settleAll(300, new Set([m.id])))]);
      if (stopped) return;
      markers(true);
      if (r.again) { const v = MT.TILES[m.id][0]; floatAt(lay.ends[m.k].x, lay.ends[m.k].z, t('mt.double', { v }), 'dmbub'); SND.score(5); }
      if (m.k === n && G.trains[n].tiles.length === 1) toast(t('mt.mexStarted', { p: nameOf(s) }));
      if (PZ && PZ.after) PZ.after(G, m);
      hud();
      later(next, r.again ? 380 : 160);
    }

    /* ---------- the end of a round ---------- */
    let sumEl = null;
    function hideSum() { if (sumEl) { sumEl.remove(); sumEl = null; } }
    async function endRound() {
      busy = true; clearMarks();
      const res = G.res || {}; MT.settle(M);
      if (PZ) { over = true; const R = PZ.result(G); setTimeout(() => { if (!stopped) ctx.onEnd(R); }, 700); return; }
      if (res.blocked) { toast(t('st.block')); SND.knock(); } else if (res.out >= 0) toast(t('st.domino', { p: nameOf(res.out) }));
      await sleep(500); if (stopped) return;
      // the others' hands come out face up at the right end of their tracks; the pips are counted
      const W2 = whereAll(true);
      for (let s = 1; s < n; s++) G.hands[s].forEach(id => { const g = mesh(id); const P = targetOf(id, W2[id]); g.position.copy(P.p); g.position.y += .8; g.quaternion.copy(P.q); g.scale.setScalar(P.s); });
      SND.slide(); await settleAll(420); if (stopped) return;
      for (let s = 0; s < n; s++) if (G.hands[s].length) { const r = lay.rows[s]; later(() => { SND.count(); floatAt(X1 - 2, r.z, res.pips[s] + ' ' + t('pips'), 'dmbub'); }, 100 + s * 180); }
      await sleep(300 + n * 180); if (stopped) return;
      showSum(res);
    }
    function showSum(res) {
      hideSum();
      if (!PZ && !M.over) svM = MT.cloneMatch(M);   // (途中セーブ: between rounds)
      const order = [...Array(n).keys()].sort((a, b) => M.score[a] - M.score[b]);
      const rows = order.map(s => `<tr class="${s === 0 ? 'me' : ''}${res.out === s ? ' win' : ''}"><td><i class="mtdot" style="background:${colOf(s)}"></i>${esc(nameOf(s))}</td><td>${res.pips[s]}</td><td><b>${M.score[s]}</b></td></tr>`);
      sumEl = document.createElement('div'); sumEl.className = 'dmsum';
      const head = t('mt.roundEnd', { i: G.round, n: M.rounds.length });
      sumEl.innerHTML = `<h4>${esc(head)} · ${esc(res.blocked ? t('sum.blocked') : t('sum.out'))}</h4><div class="why">${esc(res.out >= 0 ? t('mt.wentOut', { p: nameOf(res.out) }) : t('mt.blocked'))} · ${esc(t('mt.lowWins'))}</div><table><tr><th></th><th>${esc(t('sum.pips'))}</th><th>${esc(t('sum.total'))}</th></tr>${rows.join('')}</table><div class="acts"><button type="button" class="btn" data-dm="next">${esc(M.over ? '▶' : t('mt.nextRound', { v: M.rounds[M.ri + 1] }))}</button></div>`;
      document.body.appendChild(sumEl); hud();
    }
    async function nextRound() { if (!sumEl) return; hideSum(); if (M.over) { finish(); return; } await deal(); }
    function finish(resign) {
      if (over) return; over = true; busy = true; clearMarks(); hideSum(); hud();
      const win = !resign && M.winner === 0, line = [...Array(n).keys()].map(s => nameOf(s) + ' ' + M.score[s]).join(' · ');
      if (ctx.onTurn) ctx.onTurn(-1);
      setTimeout(() => { if (!stopped) ctx.onEnd({ win, draw: false, level, score: line }); }, resign ? 50 : 600);
    }

    /* ---------- the guided mode: the rules course and the lessons of the Mexican train (H.GUIDE) ----------
       H.GUIDE = { name, pages: [{ G: () => a position (MexTrain hand state), act: 'play' | 'draw' | 'look' | 'lesson',
       ok(m, G) → the move is the one asked for (play), until(G) → the task is complete (a double then its cover: two plays),
       say, done (html), wrong (text) }], judge(i, G, m) → { ok, say } (lessons), hint(i, G) → { say, id }, end() } */
    function guide(GD) {
      const P = GD.pages; let step = 0, played = false, wrongs = 0;
      const el = document.createElement('div'); el.className = 'rgd';
      const L = (window.AtlasRules && AtlasRules.domino && (AtlasRules.domino.TXT[lang] || AtlasRules.domino.TXT.en)) || { next: 'Next', back: 'Back', again: 'Again', start: 'Play' };
      el.innerHTML = `<div class="rgd-in"><div class="pic"><img src="../images/atlas/av/boss-domino-1-0.webp" alt=""></div><div class="bub"><div class="nm">${esc(GD.name || L.name || '')}<span class="pg"></span></div><div class="tx"></div><div class="cnt"></div></div></div>
        <div class="rgd-act"><button type="button" class="btn ghost sm" data-a="back">◀ ${esc(L.back)}</button><span class="dots"></span><button type="button" class="btn big" data-a="next">${esc(L.next)} ▶</button></div>`;
      (ctx.panel || document.body).appendChild(el);
      const $ = q => el.querySelector(q);
      $('.dots').innerHTML = P.map(() => '<i></i>').join('');
      let typeT = 0;
      function sayG(html) {
        const tx = $('.tx'); tx.innerHTML = html || ''; clearInterval(typeT);
        const nodes = []; (function walk(nd) { nd.childNodes.forEach(c => { if (c.nodeType === 3) nodes.push([c, c.textContent]); else walk(c); }); })(tx);
        nodes.forEach(([nd]) => { nd.textContent = ''; }); let ni = 0, ci = 0;
        typeT = setInterval(() => { if (stopped) return clearInterval(typeT); for (let k = 0; k < 2; k++) { if (ni >= nodes.length) return clearInterval(typeT); const [nd, sx] = nodes[ni]; nd.textContent = sx.slice(0, ++ci); if (ci >= sx.length) { ni++; ci = 0; } } }, 22);
        tx.onclick = () => { clearInterval(typeT); nodes.forEach(([nd, sx]) => { nd.textContent = sx; }); };
        const pic = $('.pic'); pic.classList.remove('talk'); void pic.offsetWidth; pic.classList.add('talk');
      }
      const pg = () => P[step];
      function buttons() {
        const p = pg(), wait = (p.act && p.act !== 'look') && !played;
        $('[data-a=back]').style.visibility = step ? '' : 'hidden';
        const nx = $('[data-a=next]'); nx.textContent = p.last ? (GD.endLabel ? GD.endLabel() : L.start) + ' ▶' : wait ? (p.task || t('mt.g.task')) : L.next + ' ▶'; nx.disabled = wait; nx.classList.toggle('wait', wait);
        $('.dots').querySelectorAll('i').forEach((d, i) => d.className = i === step ? 'on' : i < step ? 'done' : '');
        $('.pg').textContent = `${step + 1} / ${P.length}`;
        let hb = el.querySelector('[data-a=hint]');
        if (p.act === 'lesson' && !played && GD.hint) { if (!hb) { hb = document.createElement('button'); hb.type = 'button'; hb.className = 'btn ghost sm'; hb.dataset.a = 'hint'; $('.rgd-act').insertBefore(hb, nx); } hb.textContent = '💡 ' + t('btn.hint'); hb.onclick = () => { const r = GD.hint(step, G); if (r) { sayG(r.say); if (r.id != null) { hintId = r.id; marksG(); } } }; }
        else if (hb) hb.remove();
      }
      function marksG() {
        clearMarks(); const p = pg(); if (played || !p.act || p.act === 'look') return;
        if (G.open >= 0) { const T = G.trains[G.open], last = T.tiles[T.tiles.length - 1]; if (last && meshes[last.id]) ringOn(meshes[last.id], dblM); }
        if (p.act === 'draw') { G.bone.slice(0, 6).forEach(id => { if (meshes[id]) ringOn(meshes[id], glowM); }); return; }
        const L2 = MT.legal(G).filter(m => m.t === 'play'), ids = [...new Set(L2.filter(m => p.act === 'lesson' || !p.glow || p.glow(m)).map(m => m.id))];
        ids.forEach(id => { if (meshes[id]) ringOn(meshes[id], id === sel ? selM : id === hintId ? hintM : glowM); });
        if (sel >= 0) L2.filter(m => m.id === sel).forEach(m => ghostFor(m));
      }
      async function setPos() {
        tok++; clearMarks(); clearTiles(); hideSum();
        G = pg().G(); M = { n: G.n, score: Array(G.n).fill(0), rounds: [G.eng], ri: 0, hist: [] };
        myOrder = handOrder(); buildDeco();
        const W2 = whereAll(false); for (const id in W2) { const g = mesh(+id); g.userData.seen = true; setPose(g, targetOf(+id, W2[id])); }
        shadows(); markers(false); hud();
      }
      async function go(i) {
        step = Math.max(0, Math.min(P.length - 1, i)); played = false; busy = false; sel = -1; hintId = -1; wrongs = 0;
        await setPos(); sayG(pg().say); buttons(); later(marksG, 300);
      }
      function finishG(text) { played = true; busy = false; clearMarks(); if (text) sayG(text); SND.score(5); buttons(); if (!pg().last && pg().act !== 'lesson') later(() => { if (played) go(step + 1); }, 2600 + (text || '').length * 18); }
      async function doMove(m) {
        busy = true; clearMarks(); const s = G.turn, r = MT.apply(G, m);
        if (m.t === 'draw') { SND.draw(); myOrder.push(r.drew); await settleAll(260); }
        else if (m.t === 'pass') { SND.knock(); markers(true); }
        else { await Promise.all([fly(m.id, s), sleep(90).then(() => settleAll(300, new Set([m.id])))]); markers(true); }
        hud(); busy = false;
        const p = pg();
        if (p.act === 'lesson') { const R = GD.judge(step, G, m); played = true; sayG(R.say); SND[R.ok ? 'score' : 'knock'](5); buttons(); if (R.ok) later(() => { if (played) go(step + 1); }, 3400); return; }
        if (p.until && !p.until(G)) { marksG(); if (p.mid) sayG(p.mid); return; }
        if (G.turn === 0 && MT.legal(G)[0].t === 'pass' && p.act === 'draw') { await sleep(500); await doMove({ t: 'pass' }); return; }
        finishG(p.done);
      }
      const onGuideClick = e => {
        if (stopped || (T3.wasDrag && T3.wasDrag()) || busy || played) return;
        const p = pg(); if (!p.act || p.act === 'look') return;
        if (p.act === 'draw') { const d = MT.legal(G).find(m => m.t === 'draw'); if (d) doMove(d); return; }
        const px = pxPer();
        if (ghosts.length) { const gh = screenHit(e, ghosts, px * .8); if (gh) { const m = gh.userData.move; if (p.act === 'play' && p.ok && !p.ok(m, G)) { toast(p.wrong || t('mt.g.wrong')); return; } doMove(m); return; } }
        const hit = screenHit(e, G.hands[0].map(id => meshes[id]).filter(Boolean), px * .55); if (!hit) return;
        const id = hit.userData.id, L2 = MT.legal(G).filter(m => m.t === 'play' && m.id === id);
        if (!L2.length) { SND.knock(); toast(t('st.noFit')); return; }
        const good = p.act === 'play' && p.ok ? L2.filter(m => p.ok(m, G)) : L2;
        if (!good.length) { SND.knock(); toast(p.wrong || t('mt.g.wrong')); wrongs++; return; }
        if (good.length === 1 && (p.act !== 'lesson' || L2.length === 1)) { doMove(good[0]); return; }
        sel = id; marksG(); SND.lift();
      };
      ctx.el.removeEventListener('click', onClick); ctx.el.addEventListener('click', onGuideClick);
      $('[data-a=next]').onclick = () => { if (pg().last) { if (GD.end) GD.end(); else if (ctx.onStart) ctx.onStart(); } else go(step + 1); };
      $('[data-a=back]').onclick = () => go(step - 1);
      requestAnimationFrame(() => el.classList.add('on'));
      later(() => go(0), 200);
      const api2 = { stop() { clearInterval(typeT); el.remove(); ctx.el.removeEventListener('click', onGuideClick); api.stop(); }, panel: el, _debug: { step: () => step, played: () => played, G: () => G, go, meshes, project: id => { const g = meshes[id]; return g && T3.project(g.position.x, g.position.z, g.position.y); }, ghosts: () => ghosts.map(g => T3.project(g.position.x, g.position.z, g.position.y)), bone: () => { const id = G.bone[0], g = meshes[id]; return g && T3.project(g.position.x, g.position.z, g.position.y); } } };
      window.__mtGuide = api2;
      return api2;
    }
    if (!H.GUIDE) {
      M = MT.newMatch({ players: n, length: PZ ? 'full' : H.length || 'full' });
      if (PZ) M.ri = (PZ.round || 1) - 2;
      if (RS) restore(RS.M); else deal();
    }

    const api = {
      human: 0,
      canUndo: () => !PZ && !busy && !over && !!lastSnap && G && G.turn === 0,
      undo() { if (!api.canUndo()) return; const sn = lastSnap; lastSnap = null; restore(sn); },
      canHint: () => !busy && !over && G && G.turn === 0 && myPlays().length > 1,
      hint() {
        if (!api.canHint()) return Promise.resolve(false);
        const g0 = G, h0 = G.log.length, DA = window.DominoAI;
        return (PZ ? Promise.resolve(PZ.hint(MT, AI, G)) : DA && DA.rankAsync ? DA.rankAsync(G, { n: 40, budget: 900 }) : Promise.resolve(AI.rank(G, { n: 40, budget: 900 }))).then(R => { if (G !== g0 || G.log.length !== h0) return false; const b = R[0] && R[0].m; if (b && b.t === 'play') { hintId = b.id; sel = b.id; showMarks(); toast(t('hint.best')); } return true; });
      },
      canResign: () => !stopped && !over && !!G && !PZ,
      canSave: () => !stopped && !over && !!svM,   // 途中セーブ: the match at your last turn
      snap: () => stopped || over || !svM || PZ ? null : JSON.parse(JSON.stringify({ M: svM })),
      resign() { finish(true); }, timeout() { finish(true); },
      stop() {
        stopped = true; tok++; timers.forEach(clearTimeout);
        ctx.el.removeEventListener('click', onClick); document.removeEventListener('click', onHud, true); document.removeEventListener('keydown', onKey);
        css.remove(); hideSum(); if (toastEl) toastEl.remove(); floats.forEach(f => f.remove()); if (side) side.remove();
        [glowM, hintM, selM, dblM, ghostMat].concat(mats).forEach(m => { try { m.dispose(); } catch (e) {} }); [ringGeo, boxGeo].concat(geos).forEach(g => { try { g.dispose(); } catch (e) {} });
        board.remove(deco);
      },
      _debug: { M: () => M, G: () => G, commit: m => commit(m), legal: () => MT.legal(G), meshes, lay: () => lay, project: id => { const g = meshes[id]; return g && T3.project(g.position.x, g.position.z, g.position.y); }, ghosts: () => ghosts.map(g => T3.project(g.position.x, g.position.z, g.position.y)), busy: () => busy, rowDeco },
    };
    if (PZ) { api.noUndo = true; }
    window.__mtTable = api;
    if (H.GUIDE) return guide(H.GUIDE);
    return api;
  }

  /* the side list and the double warning */
  const MCSS = `.mtside{position:fixed;left:max(10px,env(safe-area-inset-left));top:calc(70px + var(--sat,env(safe-area-inset-top)));z-index:84;display:flex;flex-direction:column;gap:4px;padding:8px 10px;border-radius:16px;background:rgba(255,253,246,.9);box-shadow:0 4px 14px rgba(0,0,0,.14);font-size:13px;color:#2b3044;min-width:170px;pointer-events:none}
.mtside .mth{font-weight:900;font-size:12.5px;opacity:.8;margin-bottom:2px;white-space:nowrap}.mtside .eng{color:#b5741a}
.mtside .mtr{display:flex;align-items:center;gap:6px;padding:2px 6px;border-radius:10px;white-space:nowrap;font-weight:700}
.mtside .mtr.on{background:#fff0c4;box-shadow:0 0 0 2px #f0b43c}.mtside .mtr.me .nm{font-weight:900}
.mtside i,.mtdot{display:inline-block;width:12px;height:12px;border-radius:50%;flex:0 0 12px;box-shadow:inset 0 -2px 0 rgba(0,0,0,.18)}.mtdot{margin-inline-end:6px;vertical-align:-1px}
.mtside .nm{flex:1;overflow:hidden;text-overflow:ellipsis;max-width:110px}.mtside .ct{font-size:12px;opacity:.7}.mtside .ct:before{content:"▮";margin-inline-end:2px;opacity:.6}
.mtside b{font-variant-numeric:tabular-nums;min-width:2.4em;text-align:end}.mtside .mk{font-size:12px}
.hud .mtdbl{color:#d4243b}
@media (max-width:700px),(max-height:500px){.mtside{flex-direction:row;flex-wrap:wrap;left:6px;right:6px;top:calc(58px + var(--sat,env(safe-area-inset-top)));min-width:0;padding:5px 6px;gap:3px;font-size:12px}.mtside .mth{width:100%;margin:0}.mtside .mtr{padding:1px 5px;gap:4px}.mtside .nm{max-width:64px}.mtside b{min-width:0}}`;

  window.DominoMT3D = { start, place, COL, MEXC };
})();
