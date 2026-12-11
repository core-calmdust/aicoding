/* =====================================================================
   モグラたたきリバーシ 3D — the board (a little wooden whack-a-mole cabinet with a reversi field on top), the moles, the
   squeaky hammers. Used by the table play (atlas/games/molereversi.js), the rules course and the showcase.
     Table3D.MODELS.molereversi(live)   → the board: userData { S, top (the field's height), FY, holeR, cell(sq) → [x, z] }
     Table3D.MODELS.molereversi.mole()  → a mole: Group (origin = the hole's centre at the field), userData.helmet(k) (1 black,
                                           2 white, 3 half and half), userData.face(f) ('' | 'bonk' | 'dizzy')
     Table3D.MODELS.molereversi.hammer(c) → a squeaky toy hammer (c: 'red' the player's, 'blue' the computer's); pivot at the grip
     Table3D.MODELS.molereversi.UP / DOWN → the mole's height when up / hidden (relative to the field)
   The field is a felt plate with 64 real holes; each hole is a short dark tube, so a mole rises out of the cabinet (no clipping).
   Every hole has a lawn lid hinged at its far edge (userData.lid): shut, the board shows only faint seams; it opens for a mole.
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X || !X.MODELS) return;
  const T = () => window.THREE;
  const S = 8.4, CELL = S / 8, FY = 1.05, HR = .37, TUBE = .76, O = S / 2 + .58, I = S / 2 + .02;
  const UP = -.12, DOWN = -.8;   // the mole's origin (its feet) under the field: up shows head and shoulders, down hides it
  const cell = sq => [X.cellPos(8, S, sq & 7), X.cellPos(8, S, sq >> 3)];
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  const own = {};   // shared materials / geometries (built once)

  /* ---------- the field: lawn-green felt, dark grid, a ring of soil round every hole ---------- */
  function fieldTex() {
    return X.canvasTex('mrField', 1024, 1024, (g, W) => {
      g.drawImage(X.felt('mrFelt', '#3f9a46').image, 0, 0, W, W);
      const c = W / 8;
      // a soft lighter patch in each square (mown-lawn stripes, alternate rows)
      for (let r = 0; r < 8; r++) { g.fillStyle = r % 2 ? 'rgba(255,255,220,.05)' : 'rgba(0,40,0,.05)'; g.fillRect(0, r * c, W, c); }
      // (2026-12-12 ユーザー「穴の感じが集合体恐怖症の人的には気持ち悪い」): no soil rings, no crumbs — every hole has a lid of
      // the same lawn (the lids are geometry: board().userData.lids); only a faint seam round each lid shows on the closed board
      for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) {
        const x = (k + .5) * c, y = (r + .5) * c, R = HR / CELL * c;
        g.strokeStyle = 'rgba(20,60,20,.22)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, R * 1.01, 0, 7); g.stroke();
      }
      // the grid
      g.strokeStyle = 'rgba(14,50,18,.95)'; g.lineWidth = 7;
      for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * c, 0); g.lineTo(i * c, W); g.stroke(); g.beginPath(); g.moveTo(0, i * c); g.lineTo(W, i * c); g.stroke(); }
      g.fillStyle = 'rgba(14,50,18,.95)'; [[2, 2], [6, 2], [2, 6], [6, 6]].forEach(([a, b]) => { g.beginPath(); g.arc(a * c, b * c, 9, 0, 7); g.fill(); });
    });
  }

  function board(live) {
    const TT = T(), g = new TT.Group();
    // the cabinet: a rounded square ring (its outside is the cabinet's sides, its top the bezel just above the field)
    const rr = .5, sh = new TT.Shape();
    sh.moveTo(-O + rr, -O); sh.lineTo(O - rr, -O); sh.quadraticCurveTo(O, -O, O, -O + rr); sh.lineTo(O, O - rr); sh.quadraticCurveTo(O, O, O - rr, O); sh.lineTo(-O + rr, O); sh.quadraticCurveTo(-O, O, -O, O - rr); sh.lineTo(-O, -O + rr); sh.quadraticCurveTo(-O, -O, -O + rr, -O);
    const hole = new TT.Path(); hole.moveTo(-I, -I); hole.lineTo(-I, I); hole.lineTo(I, I); hole.lineTo(I, -I); hole.closePath(); sh.holes.push(hole);
    const H = FY + .1, bz = new TT.ExtrudeGeometry(sh, { depth: H - .14, bevelEnabled: true, bevelThickness: .07, bevelSize: .07, bevelSegments: 5, curveSegments: 10 });
    bz.rotateX(-Math.PI / 2); bz.translate(0, .07, 0);
    {   // UVs: the top from above, the sides wrapped round (the grain runs level round the cabinet)
      const P = bz.attributes.position, N = bz.attributes.normal, UV = bz.attributes.uv; bz.computeVertexNormals();
      for (let i = 0; i < UV.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ny = Math.abs(N.getY(i));
        if (ny > .7) UV.setXY(i, (x + O) / (2 * O), (z + O) / (2 * O));
        else { const a = Math.abs(N.getX(i)) > Math.abs(N.getZ(i)) ? z * Math.sign(N.getX(i)) : x * -Math.sign(N.getZ(i)); UV.setXY(i, (a + O) / (2 * O) * 2, y / H * .6); }
      }
    }
    const woodT = own.wood || (own.wood = X.wood('mrWood', '#c2834a', '#9a6233', 1024, 1024, .8));
    const cab = X.M({ map: woodT, color: 0xffffff, roughness: .42, clearcoat: .6, clearcoatRoughness: .25, bumpScale: .003 });
    g.add(X.mesh(bz, cab));
    // the floor of the cabinet
    const base = X.M({ map: woodT, roughness: .55, bumpScale: .002 });
    g.add(X.mesh(X.RB(O * 2 - .2, .12, O * 2 - .2, .05, 2), base, 0, .06, 0));
    // the field plate with 64 holes (felt on top, dark soil edge on the sides of the cut)
    const ps = new TT.Shape(); ps.moveTo(-I, -I); ps.lineTo(I, -I); ps.lineTo(I, I); ps.lineTo(-I, I); ps.closePath();
    for (let sq = 0; sq < 64; sq++) { const [x, z] = cell(sq), h = new TT.Path(); h.absarc(x, -z, HR, 0, Math.PI * 2, true); ps.holes.push(h); }
    const pg = new TT.ExtrudeGeometry(ps, { depth: .1, bevelEnabled: false, curveSegments: 18 });
    pg.rotateX(-Math.PI / 2); pg.translate(0, FY - .1, 0);
    { const P = pg.attributes.position, UV = pg.attributes.uv; for (let i = 0; i < UV.count; i++) UV.setXY(i, (P.getX(i) + S / 2) / S, 1 - (P.getZ(i) + S / 2) / S); }
    pg.clearGroups(); pg.addGroup(0, Infinity, 0);
    const felt = own.felt || (own.felt = X.M({ map: fieldTex(), roughness: 1, bumpScale: .006, sheen: new TT.Color(0x1d4a22) }));
    const plate = X.mesh(pg, felt); plate.castShadow = false; g.add(plate);
    // the tubes under the holes: dark soil, darker further down (vertex colours), a bottom
    const tg = new TT.CylinderGeometry(HR, HR * .94, TUBE, 22, 3, true), tp = tg.attributes.position, col = new Float32Array(tp.count * 3);
    for (let i = 0; i < tp.count; i++) { const k = (tp.getY(i) + TUBE / 2) / TUBE, v = .025 + .26 * Math.pow(k, 2.6); col[i * 3] = v * 1.0; col[i * 3 + 1] = v * .66; col[i * 3 + 2] = v * .42; }
    tg.setAttribute('color', new TT.BufferAttribute(col, 3));
    const tm = own.tube || (own.tube = new TT.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: TT.BackSide }));
    const bm = own.bot || (own.bot = new TT.MeshBasicMaterial({ color: 0x0a0604 }));
    const botG = new TT.CircleGeometry(HR, 18); botG.rotateX(-Math.PI / 2);
    // all 64 tubes as one mesh and all 64 bottoms as another (2026-12-10 スマホで重い: they were 128 draw calls; mergeStatic
    // would drop the tubes' vertex colours, so they are joined here and kept as they are)
    const join = (src, y, cols) => {
      const s1 = src.index ? src.toNonIndexed() : src, P = s1.attributes.position, Nn = s1.attributes.normal, n = P.count;
      const pa = new Float32Array(n * 64 * 3), na = new Float32Array(n * 64 * 3), ca = cols ? new Float32Array(n * 64 * 3) : null, cs = cols ? s1.attributes.color : null;
      for (let sq = 0; sq < 64; sq++) {
        const [x, z] = cell(sq), o = sq * n * 3;
        for (let i = 0; i < n; i++) {
          pa[o + i * 3] = P.getX(i) + x; pa[o + i * 3 + 1] = P.getY(i) + y; pa[o + i * 3 + 2] = P.getZ(i) + z;
          na[o + i * 3] = Nn.getX(i); na[o + i * 3 + 1] = Nn.getY(i); na[o + i * 3 + 2] = Nn.getZ(i);
          if (ca) { ca[o + i * 3] = cs.getX(i); ca[o + i * 3 + 1] = cs.getY(i); ca[o + i * 3 + 2] = cs.getZ(i); }
        }
      }
      const out = new TT.BufferGeometry(); out.setAttribute('position', new TT.BufferAttribute(pa, 3)); out.setAttribute('normal', new TT.BufferAttribute(na, 3));
      if (ca) out.setAttribute('color', new TT.BufferAttribute(ca, 3));
      out.computeBoundingSphere(); return out;
    };
    const tubes = new TT.Mesh(join(tg, FY - .1 - TUBE / 2 + .001, true), tm); tubes.receiveShadow = true; tubes.userData.keep = true; g.add(tubes);
    const bots = new TT.Mesh(join(botG, FY - .1 - TUBE + .01, false), bm); bots.userData.keep = true; g.add(bots);
    // the lids (2026-12-12 集合体恐怖症への配慮): a disc of the same lawn over every hole, hinged at its far edge; it flips up and
    // back while a mole is out (userData.lid(sq, k): k 0 shut … 1 open; the game eases k), so the closed board shows no holes
    const lidG = new TT.CylinderGeometry(HR + .015, HR + .015, .05, 28, 1); lidG.translate(0, -.025, 0);
    { const UV = lidG.attributes.uv, P = lidG.attributes.position; for (let i = 0; i < UV.count; i++) UV.setXY(i, .5 + P.getX(i) / S, .5 + P.getZ(i) / S); }
    const lidM = own.lid || (own.lid = X.M({ map: X.felt('mrFelt', '#3f9a46'), color: 0xffffff, roughness: 1, sheen: new TT.Color(0x1d4a22) }));
    const lids = new TT.InstancedMesh(lidG, lidM, 64); lids.userData.keep = true; lids.frustumCulled = false; lids.castShadow = true; lids.receiveShadow = true;
    const lidK = new Float32Array(64), Mx = new TT.Matrix4(), Mr = new TT.Matrix4();
    const lid = (sq, k) => {
      k = Math.max(0, Math.min(1, k)); lidK[sq] = k;
      const [x, z] = cell(sq), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      Mx.makeTranslation(x, FY + .001 + e * .02, z - HR); Mr.makeRotationX(-e * 1.75); Mx.multiply(Mr); Mr.makeTranslation(0, 0, HR); Mx.multiply(Mr);
      lids.setMatrixAt(sq, Mx); lids.instanceMatrix.needsUpdate = true;
    };
    for (let sq = 0; sq < 64; sq++) lid(sq, 0);
    g.add(lids);
    g.userData.lid = lid; g.userData.lidK = lidK;
    // a brass name plate on the front with a mole and a hammer (no words: every language)
    const plq = X.canvasTex('mrPlaque', 512, 128, (c, W, Hh) => {
      const gr = c.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, '#f3d58a'); gr.addColorStop(.5, '#c9973e'); gr.addColorStop(1, '#8e6420'); c.fillStyle = gr; c.fillRect(0, 0, W, Hh);
      c.strokeStyle = 'rgba(90,60,10,.8)'; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, Hh - 16);
      c.fillStyle = '#5a3a12'; const cx = W / 2;
      c.beginPath(); c.arc(cx - 30, 74, 30, Math.PI, 0); c.fill(); c.fillRect(cx - 60, 74, 60, 30);   // a mole
      c.fillStyle = '#f3d58a'; c.beginPath(); c.arc(cx - 40, 68, 4, 0, 7); c.arc(cx - 20, 68, 4, 0, 7); c.fill();
      c.fillStyle = '#5a3a12'; c.save(); c.translate(cx + 40, 60); c.rotate(-.5); c.fillRect(-6, 0, 12, 52); c.fillRect(-26, -18, 52, 26); c.restore();   // a hammer
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(70 + i * 22, 64, 8, 0, 7); c.fillStyle = i % 2 ? '#f5f1e6' : '#20201f'; c.fill(); c.beginPath(); c.arc(W - 70 - i * 22, 64, 8, 0, 7); c.fillStyle = i % 2 ? '#20201f' : '#f5f1e6'; c.fill(); }
    });
    const plm = X.M({ map: plq, metalness: .7, roughness: .3 });
    const pl = X.mesh(new TT.PlaneGeometry(2.4, .6), plm, 0, FY * .5, O + .075); g.add(pl);
    g.userData.S = S; g.userData.top = FY; g.userData.FY = FY; g.userData.holeR = HR; g.userData.cell = cell;
    if (live) return g;
    // the showcase: the opening discs and three moles out (one of each helmet)
    const RM = X.rvMats(), pos = { 27: 0, 28: 1, 35: 1, 36: 0, 19: 1, 26: 1, 37: 0, 44: 1, 20: 0, 29: 1 };
    for (const k in pos) { const [x, z] = cell(+k), d = X.rvDisc(RM); if (!pos[k]) d.rotation.x = Math.PI; d.position.set(x, FY + X.rvDisc.H / 2, z); g.add(d); const c = X.contact(X.rvDisc.R); c.position.set(x, FY + .002, z); g.add(c); }
    [[18, 1], [43, 2], [21, 3], [42, 1]].forEach(([sq, k], i) => { lid(sq, 1); const m = mole(); m.userData.helmet(k); const [x, z] = cell(sq); m.position.set(x, FY + UP - (i === 3 ? .25 : 0), z); g.add(m); });
    return g;
  }

  /* ---------- the mole: round head and body, pink nose, shiny eyes, little paws on the rim; a helmet in its colours ---------- */
  function mats() {
    if (own.fur) return own;
    const TT = T();
    const furT = X.canvasTex('mrFur', 256, 256, (c, W) => { const N = X.makeNoise(77), img = c.createImageData(W, W), d = img.data;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const v = (N(x / 3, y / 1.2, 2) - .5) * 40 + (N(x / 30, y / 30, 3) - .5) * 26, i = (y * W + x) * 4; d[i] = 150 + v; d[i + 1] = 104 + v * .8; d[i + 2] = 72 + v * .6; d[i + 3] = 255; }
      c.putImageData(img, 0, 0); });
    own.fur = X.M({ map: furT, roughness: .92, bumpScale: .01, sheen: new TT.Color(0x6a4a30) });
    own.belly = X.M({ color: 0xe8c9a0, roughness: .9 });
    own.pink = X.M({ color: 0xf28aa0, roughness: .45 });
    own.paw = X.M({ color: 0xf0b8b0, roughness: .7 });
    own.eye = X.M({ color: 0x141014, roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .05 });
    own.shine = new TT.MeshBasicMaterial({ color: 0xffffff });
    own.blush = new TT.MeshBasicMaterial({ color: 0xff8f9c, transparent: true, opacity: .45, depthWrite: false });
    own.hB = X.M({ color: 0x1c1d22, roughness: .22, clearcoat: 1, clearcoatRoughness: .08 });
    own.hW = X.M({ color: 0xf4f1e8, roughness: .26, clearcoat: 1, clearcoatRoughness: .08 });
    own.lamp = new TT.MeshBasicMaterial({ color: 0xffd34a, toneMapped: false });
    own.star = new TT.MeshBasicMaterial({ color: 0xffd34a, toneMapped: false, transparent: true, depthWrite: false });
    return own;
  }
  const geo = {};
  function G(k, f) { return geo[k] || (geo[k] = f()); }
  function mole() {
    const TT = T(), m = mats(), g = new TT.Group(), sc = new TT.Group(), body = new TT.Group(); sc.scale.setScalar(1.12); g.add(sc); sc.add(body);   // (sc: the mole fills its hole — 2026-12-10)
    const furG = G('fur', () => { const s = new TT.SphereGeometry(.3, 28, 20); return s; });
    const b = X.mesh(furG, m.fur, 0, .3, 0); b.scale.set(1, 1.42, .95); body.add(b);
    const bel = X.mesh(G('bel', () => new TT.SphereGeometry(.2, 20, 14)), m.belly, 0, .22, .17); bel.scale.set(1, 1.3, .55); body.add(bel);
    // the face (on the round head, nothing flat): eyes, highlights, a pink nose on a little snout, blush
    const snout = X.mesh(G('snout', () => new TT.SphereGeometry(.11, 18, 12)), m.belly, 0, .43, .25); snout.scale.set(1.1, .8, .9); body.add(snout);
    const nose = X.mesh(G('nose', () => new TT.SphereGeometry(.055, 16, 10)), m.pink, 0, .46, .345); body.add(nose);
    const eyes = new TT.Group(); body.add(eyes);
    for (const sx of [-1, 1]) {
      const e = X.mesh(G('eye', () => new TT.SphereGeometry(.042, 14, 10)), m.eye, sx * .1, .55, .255); e.scale.set(1, 1.2, .7); eyes.add(e);
      const h = new TT.Mesh(G('shine', () => new TT.SphereGeometry(.013, 8, 6)), m.shine); h.position.set(sx * .1 + .012, .567, .283); eyes.add(h);
      const bl = new TT.Mesh(G('blush', () => new TT.CircleGeometry(.045, 16)), m.blush); bl.position.set(sx * .175, .45, .238); bl.rotation.y = sx * .55; body.add(bl);
    }
    // ×_× eyes for a bonk (two crossed bars, shown instead of the eyes)
    const xx = new TT.Group(); xx.visible = false; body.add(xx);
    for (const sx of [-1, 1]) for (const a of [.8, -.8]) { const bar = new TT.Mesh(G('xbar', () => new TT.BoxGeometry(.075, .016, .012)), m.eye); bar.position.set(sx * .1, .55, .268); bar.rotation.z = a; xx.add(bar); }
    // paws resting on the rim of the hole
    for (const sx of [-1, 1]) { const p = X.mesh(G('paw', () => new TT.SphereGeometry(.07, 14, 10)), m.paw, sx * .19, .1, .27); p.scale.set(1.15, .6, 1); body.add(p); }
    // the helmet: a shiny dome with a brim and a little lamp; black, white, or split (left black, right white)
    const helm = new TT.Group(); helm.position.set(0, .62, -.01); body.add(helm);
    const halfG = G('dome', () => new TT.SphereGeometry(.245, 24, 12, 0, Math.PI, 0, Math.PI / 2));
    const hl = new TT.Mesh(halfG, m.hB), hr = new TT.Mesh(halfG, m.hW); hl.rotation.y = Math.PI / 2; hr.rotation.y = -Math.PI / 2;   // (two halves: −x and +x)
    hl.castShadow = hr.castShadow = true; helm.add(hl, hr);
    const brimG = G('brim', () => { const t = new TT.TorusGeometry(.245, .03, 8, 32); t.rotateX(Math.PI / 2); return t; });
    const brim = new TT.Mesh(brimG, m.hB); helm.add(brim);
    const lamp = new TT.Mesh(G('lamp', () => new TT.CylinderGeometry(.045, .05, .03, 16)), m.lamp); lamp.rotation.x = Math.PI / 2 - .5; lamp.position.set(0, .12, .2); helm.add(lamp);
    helm.scale.set(1, .82, 1);
    // dizzy stars over the head (the stun)
    const stars = new TT.Group(); stars.visible = false; stars.position.y = .95; sc.add(stars);
    const starG = G('star', () => { const s = new TT.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? .035 : .085; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new TT.ShapeGeometry(s); });
    for (let i = 0; i < 3; i++) { const st = new TT.Mesh(starG, m.star); st.userData.a = i / 3 * Math.PI * 2; stars.add(st); }
    g.userData.helmet = k => {
      g.userData.k = k;
      hl.material = k === 2 ? m.hW : m.hB; hr.material = k === 1 ? m.hB : m.hW; brim.material = k === 2 ? m.hW : m.hB;
    };
    g.userData.face = f => { eyes.visible = f !== 'bonk'; xx.visible = f === 'bonk'; stars.visible = f === 'dizzy'; };
    g.userData.spinStars = t => { stars.children.forEach(s => { const a = s.userData.a + t * 4; s.position.set(Math.cos(a) * .22, Math.sin(t * 6 + s.userData.a) * .03, Math.sin(a) * .22); s.lookAt(s.position.x * 3, 3, s.position.z * 3 + 4); }); };
    // fewer draw calls (2026-12-10 スマホで重い): the pairs that never change join into one mesh each (the eyes among themselves;
    // the eyes, the ×_× eyes and the helmet stay apart: they are shown, hidden or recoloured)
    if (X.mergeStatic) { try { X.mergeStatic(eyes); eyes.userData.keep = xx.userData.keep = helm.userData.keep = true; X.mergeStatic(body); } catch (e) {} }
    g.userData.body = body;
    g.userData.helmet(3);
    return g;
  }

  /* ---------- the squeaky toy hammer: a bellows head on a stick; the group's origin is the grip, the head along −z ---------- */
  function hammer(c) {
    const TT = T(), g = new TT.Group(), red = c !== 'blue';
    const key = 'ham' + (red ? 'R' : 'B');
    const head = own[key] || (own[key] = X.M({ color: red ? 0xf0483c : 0x3c7ff0, roughness: .35, clearcoat: .6, clearcoatRoughness: .2 }));
    const cap = own.hamCap || (own.hamCap = X.M({ color: 0xfff6e0, roughness: .4 }));
    const stick = own.hamStick || (own.hamStick = X.M({ color: 0xffd23a, roughness: .4 }));
    const L = 1.25;
    const st = X.mesh(G('hst', () => new TT.CylinderGeometry(.05, .06, L, 12)), stick); st.rotation.x = Math.PI / 2; st.position.z = -L / 2; g.add(st);
    const hd = new TT.Group(); hd.position.z = -L; g.add(hd);
    // the bellows: a fat drum with ribs, white caps both ends (the head lies across the stick: along x)
    const drum = X.mesh(G('hdr', () => { const pts = []; for (let i = 0; i <= 12; i++) { const y = -.26 + .52 * i / 12; pts.push(new TT.Vector2(.19 + (i % 2 ? -.025 : 0) + (i === 0 || i === 12 ? -.03 : 0), y)); } return new TT.LatheGeometry(pts, 24); }), head);
    drum.rotation.z = Math.PI / 2; hd.add(drum);
    for (const sx of [-1, 1]) { const cp = X.mesh(G('hcap', () => new TT.CylinderGeometry(.17, .17, .06, 24)), cap); cp.rotation.z = Math.PI / 2; cp.position.x = sx * .28; hd.add(cp); }
    g.userData.head = hd; g.userData.L = L;
    return g;
  }

  const model = live => board(live);
  model.mole = mole; model.hammer = hammer; model.UP = UP; model.DOWN = DOWN; model.dims = { S, CELL, FY, HR };
  X.MODELS.molereversi = model;
})();
