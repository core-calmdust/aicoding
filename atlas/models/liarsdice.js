/* =====================================================================
   Liar's dice on the 3D table (2026-12-05) — the 2D page's own table (card/liarsdice/img): a walnut rim round the cloth, leather dice
   cups (each seat its own leather), and dice.
     cloths (Table3D.BOARDS.liarsdice, 'atlas-liarsdice-look'): baize 緑のラシャ (the default) · oxblood 赤茶の革 · tan 生成りの革 · navy 紺のラシャ
       — felt-<look>.webp, the rim rim.webp (walnut), drawn round the cloth with a stitched edge
     dice (Table3D.PIECES.liarsdice, 'atlas-liarsdice-pc3'): bone 骨 (the default) · ebony 黒檀 · boxwood 柘植 · resin 赤い樹脂
       — a rounded cube with drilled pips (3D), the surface as the 2D dice (pores, grain)
     cups: stitched leather (pebbled grain, two stitched bands, a rolled rim, dark inside), one leather per seat:
       brown · black · oxblood · tan · chestnut · olive
   Registers into Table3D:
     Table3D.MODELS.liarsdice(live)   the table (+ a round being played unless live)
     Table3D.liarsdice = { table(look), cup(k), die(face, set), seat(i, n) → [x, z, angle], LOOKS, SETS, D (die size), CUP }
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const SZ = v => Math.round(v * (X.texScale ? X.texScale() : 1));
  const LO = () => !!(X.coarse || X.lite);
  const TW = 15, TD = 11, RIM = .95, TH = .5, RAD = 1.6;   // the table top (a rounded rectangle), its walnut rim band
  const LOOKS = ['baize', 'oxblood', 'tan', 'navy'], SETS = ['bone', 'ebony', 'boxwood', 'resin'];
  const D = .5, CUP = { r0: .98, r1: 1.12, h: 1.5 };   // a die's edge; the cup's mouth (r0, on the cloth), top (r1) and height
  const IMG = (() => { try { const s = document.currentScript && document.currentScript.src; if (s) return new URL('../../card/liarsdice/img/', s).href; } catch (e) {} return '../card/liarsdice/img/'; })();
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  function phys(o) {
    const TT = T(), p = Object.assign({}, o);
    if (p.color !== undefined) p.color = lin(p.color);
    if (p.emissive !== undefined) p.emissive = lin(p.emissive);
    if (X.lite) { delete p.clearcoat; delete p.clearcoatRoughness; delete p.sheen; return new TT.MeshStandardMaterial(p); }
    return new TT[p.clearcoat !== undefined ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial'](p);
  }
  const loadImg = src => new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  /* ---------- the table top: the walnut rim, a stitched edge, the cloth ---------- */
  const tops = {};
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }
  function topTex(look) {
    if (tops[look]) return tops[look];
    const TT = T(), ppu = SZ(LO() ? 48 : 70), Wp = Math.round(TW * ppu), Hp = Math.round(TD * ppu), o = RIM * ppu;
    const c = document.createElement('canvas'); c.width = Wp; c.height = Hp;
    const map = new TT.CanvasTexture(c); map.encoding = TT.sRGBEncoding; map.anisotropy = 8;
    // (2026-12-11) drawn only when atlas/tools/tex-ktx2.js has not baked a GPU-compressed copy (Table3D.ktxOr)
    return (tops[look] = X.ktxOr ? X.ktxOr('ldcTop' + look, map, draw) : (draw(), map));
    function draw() {
    const g = c.getContext('2d');
    g.fillStyle = '#4a2a16'; g.fillRect(0, 0, Wp, Hp);
    g.fillStyle = { baize: '#1f5a38', oxblood: '#5a2218', tan: '#b8916a', navy: '#1c2c4e' }[look]; rr(g, o, o, Wp - 2 * o, Hp - 2 * o, (RAD - RIM * .6) * ppu); g.fill(); map.needsUpdate = true;
    Promise.all([loadImg(IMG + 'rim.webp'), loadImg(IMG + 'felt-' + look + '.webp')]).then(([rim, felt]) => {
      if (rim) { const s = ppu * 3.2; for (let y = 0; y < Hp; y += s) for (let x = 0; x < Wp; x += s) g.drawImage(rim, x, y, s, s); }
      // the rim's light: the near edge darker, a soft sheen along the far one
      const gr = g.createLinearGradient(0, 0, 0, Hp); gr.addColorStop(0, 'rgba(255,230,190,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = gr; g.fillRect(0, 0, Wp, Hp);
      g.save(); rr(g, o, o, Wp - 2 * o, Hp - 2 * o, (RAD - RIM * .6) * ppu); g.clip();
      if (felt) { const s = ppu * 4; for (let y = o; y < Hp; y += s) for (let x = o; x < Wp; x += s) g.drawImage(felt, x, y, s, s); }
      // the cloth: lighter in the middle (the lamp over the table), darker under the rim
      const rg = g.createRadialGradient(Wp / 2, Hp * .45, ppu, Wp / 2, Hp / 2, Wp * .55); rg.addColorStop(0, 'rgba(255,255,240,.06)'); rg.addColorStop(1, 'rgba(0,0,0,.26)'); g.fillStyle = rg; g.fillRect(0, 0, Wp, Hp);
      const sh = ppu * .22; g.lineWidth = sh; g.strokeStyle = 'rgba(0,0,0,.35)'; rr(g, o, o, Wp - 2 * o, Hp - 2 * o, (RAD - RIM * .6) * ppu); g.stroke();
      g.restore();
      // the stitched edge of the cloth
      g.setLineDash([ppu * .12, ppu * .1]); g.lineWidth = Math.max(1.5, ppu * .035); g.strokeStyle = look === 'tan' ? 'rgba(90,60,30,.6)' : 'rgba(230,210,170,.55)';
      rr(g, o + ppu * .18, o + ppu * .18, Wp - 2 * o - ppu * .36, Hp - 2 * o - ppu * .36, (RAD - RIM * .6 - .18) * ppu); g.stroke(); g.setLineDash([]);
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = ppu * .05; rr(g, o, o, Wp - 2 * o, Hp - 2 * o, (RAD - RIM * .6) * ppu); g.stroke();
      map.needsUpdate = true; if (X.kick) X.kick(300);
    });
    }
  }
  let slabG = null;
  function slabGeo() {
    if (slabG) return slabG;
    const TT = T(), sh = new TT.Shape(), a = TW / 2 - RAD, b = TD / 2 - RAD;
    sh.moveTo(-a, -TD / 2); sh.lineTo(a, -TD / 2); sh.absarc(a, -b, RAD, -Math.PI / 2, 0, false); sh.lineTo(TW / 2, b); sh.absarc(a, b, RAD, 0, Math.PI / 2, false);
    sh.lineTo(-a, TD / 2); sh.absarc(-a, b, RAD, Math.PI / 2, Math.PI, false); sh.lineTo(-TW / 2, -b); sh.absarc(-a, -b, RAD, Math.PI, Math.PI * 1.5, false);
    const bv = .1, g = new TT.ExtrudeGeometry(sh, { depth: TH - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv - .01, bevelSegments: LO() ? 3 : 6, curveSegments: LO() ? 8 : 16 });
    g.rotateX(-Math.PI / 2); g.translate(0, bv, 0);
    const kx = (TW - .02) / (TW + 2 * (bv - .01)), kz = (TD - .02) / (TD + 2 * (bv - .01)); g.scale(kx, 1, kz);
    const P = g.attributes.position, UV = g.attributes.uv, side = new Uint8Array(P.count);
    g.groups.forEach(q => { if (q.materialIndex === 1) for (let i = q.start; i < q.start + q.count; i++) side[i] = 1; });
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (side[i]) UV.setXY(i, (x + z) / 3, y / TH * .3); else UV.setXY(i, x / TW + .5, .5 - z / TD); }
    g.computeVertexNormals(); g.computeBoundingSphere();
    return (slabG = g);
  }
  function table(look) {
    look = LOOKS.includes(look) ? look : (X.BOARDS && X.BOARDS.liarsdice ? X.BOARDS.liarsdice.get() : 'baize');
    const TT = T(), g = new TT.Group();
    const topM = mat('top' + look, () => phys({ map: topTex(look), color: '#ffffff', roughness: .86, metalness: 0, envMapIntensity: .55 }));
    const sideM = mat('side', () => phys({ map: X.wood ? X.wood('ld-rim', '#5a3418', '#2e180a') : null, color: '#ffffff', roughness: .5, clearcoat: .3, clearcoatRoughness: .3 }));
    const slab = new TT.Mesh(slabGeo(), [topM, sideM]); slab.castShadow = slab.receiveShadow = true; g.add(slab);
    Object.assign(g.userData, { top: TH + .002, W: TW, H: TD, look });
    return g;
  }
  // the seats round the table: seat 0 (you) at the near side, then clockwise as seen from above (left, far, right …)
  function seat(i, n) { const a = Math.PI / 2 + (i / n) * Math.PI * 2, rx = TW / 2 - RIM - 1.9, rz = TD / 2 - RIM - 1.75; return [Math.cos(a) * rx, Math.sin(a) * rz, a]; }

  /* ---------- the cups ---------- */
  const CUPS = { brown: ['#5e321a', '#efdcae'], black: ['#1f1a18', '#c9b48a'], oxblood: ['#5a1a16', '#e8c99a'], tan: ['#a8784a', '#4a2a14'], chestnut: ['#7a3e1e', '#f0dca8'], olive: ['#4a4a26', '#e8d8a8'] };
  const CUPK = Object.keys(CUPS);
  function leatherTex(k) {
    const [base, thread] = CUPS[k];
    return X.canvasTex('ld-lt-' + k, SZ(512), SZ(512), (c, W, H) => {
      c.fillStyle = base; c.fillRect(0, 0, W, H); let s = k.length * 97 + 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 9000; i++) { const x = r() * W, y = r() * H, q = 1.2 + r() * 2.6; c.fillStyle = r() < .55 ? `rgba(20,8,4,${.14 + r() * .2})` : `rgba(255,220,180,${.05 + r() * .08})`; c.beginPath(); c.ellipse(x, y, q * .4, q, 0, 0, 7); c.fill(); }
      for (let i = 0; i < 14; i++) { c.strokeStyle = `rgba(0,0,0,${.08 + r() * .1})`; c.lineWidth = 1 + r() * 2; const x = r() * W; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + r() * 20 - 10, H * .3, x + r() * 30 - 15, H * .6, x + r() * 20 - 10, H); c.stroke(); }   // creases
      const band = y => { c.fillStyle = 'rgba(20,8,2,.45)'; c.fillRect(0, y - 12, W, 4); c.fillRect(0, y + 10, W, 4); c.fillStyle = thread; for (let x = 2; x < W; x += 9) c.fillRect(x, y - 3, 5, 6); };
      band(H * .12); band(H * .42);
    });
  }
  let cupG = null;
  function cupGeo() {
    if (cupG) return cupG;
    const TT = T(), { r0, r1, h } = CUP, TK = .07, pts = [];
    // (the cup stands mouth down: y = 0 is the mouth on the cloth, the closed bottom at the top)
    pts.push(new TT.Vector2(r1 - TK, .03));
    for (let i = 0; i <= 6; i++) { const t = Math.PI + Math.PI * i / 6; pts.push(new TT.Vector2(r1 - TK / 2 + Math.cos(t) * (TK / 2 + .02), .05 + Math.sin(t) * .05)); }   // the rolled rim at the mouth
    for (let i = 1; i <= 8; i++) { const t = i / 8; pts.push(new TT.Vector2(r1 + (r0 - r1) * t, .06 + (h - .18) * t)); }   // the wall, a little tapered
    for (let i = 1; i <= 4; i++) { const t = Math.PI / 2 * i / 4; pts.push(new TT.Vector2(r0 - .1 + Math.cos(t) * .1, h - .12 + Math.sin(t) * .12)); }   // the rounded top edge
    pts.push(new TT.Vector2(0, h));
    const g = new TT.LatheGeometry(X.lp ? X.lp(pts, .001) : pts, LO() ? 24 : 40); g.computeVertexNormals();
    return (cupG = g);
  }
  function cup(k) {
    k = CUPK.includes(k) ? k : CUPK[(k | 0) % CUPK.length];
    const TT = T(), g = new TT.Group();
    const m = new TT.Mesh(cupGeo(), mat('cup' + k, () => phys({ map: leatherTex(k), color: '#ffffff', roughness: .62, side: TT.DoubleSide })));
    m.castShadow = m.receiveShadow = true; g.add(m);
    const inn = new TT.Mesh(mat('cupInG', () => { const q = new TT.CircleGeometry(CUP.r0 * .86, 32); q.rotateX(Math.PI / 2); return q; }), mat('cupIn', () => phys({ color: '#140a06', roughness: 1 })));
    inn.position.y = CUP.h - .03; g.add(inn);
    g.userData = { k }; return g;
  }

  /* ---------- the dice ---------- */
  const DIE = {
    bone: { base: '#e7d7b2', vein: 'rgba(150,120,70,', pip: '#1a120c', rough: .4 },
    ebony: { base: '#231812', vein: 'rgba(90,60,40,', pip: '#efe4c8', rough: .3 },
    boxwood: { base: '#e2bd7c', vein: 'rgba(160,110,50,', pip: '#2a160a', rough: .42 },
    resin: { base: '#a8231c', vein: 'rgba(255,140,120,', pip: '#f6f0e4', rough: .18 },
  };
  function dieTex(set) {
    const d = DIE[set];
    return X.canvasTex('ld-die-' + set, SZ(256), SZ(256), (c, W) => {
      c.fillStyle = d.base; c.fillRect(0, 0, W, W); let s = set.length * 53; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 2400; i++) { c.fillStyle = r() < .6 ? d.vein + (.08 + r() * .14) + ')' : 'rgba(255,252,240,' + (.06 + r() * .12) + ')'; c.fillRect(r() * W, r() * W, 1 + r() * 2, 1); }
      if (set === 'boxwood' || set === 'ebony') for (let y = 0; y < W; y++) { const v = Math.sin(y * .2 + Math.sin(y * .05) * 3) * .5 + .5; c.fillStyle = d.vein + (v * .12) + ')'; c.fillRect(0, y, W, 1); }
    });
  }
  let dieG = null;
  function dieGeo() {
    if (dieG) return dieG;
    const TT = T(), s = D, r = s * .16, sh = new TT.Shape(), a = s / 2 - r;
    sh.moveTo(-a, -s / 2); sh.lineTo(a, -s / 2); sh.absarc(a, -a, r, -Math.PI / 2, 0, false); sh.lineTo(s / 2, a); sh.absarc(a, a, r, 0, Math.PI / 2, false); sh.lineTo(-a, s / 2); sh.absarc(-a, a, r, Math.PI / 2, Math.PI, false); sh.lineTo(-s / 2, -a); sh.absarc(-a, -a, r, Math.PI, Math.PI * 1.5, false);
    const bv = r * .9, g = new TT.ExtrudeGeometry(sh, { depth: s - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv * .8, bevelSegments: LO() ? 2 : 4, curveSegments: LO() ? 4 : 6 });
    g.translate(0, 0, -(s - 2 * bv) / 2); const k = s / (s + 2 * bv * .8); g.scale(k, k, 1); g.computeVertexNormals();
    return (dieG = g);
  }
  const PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  // a die showing `face` on top (the other faces as a real die: opposite faces add up to 7)
  function die(face, set) {
    set = SETS.includes(set) ? set : (X.PIECES && X.PIECES.liarsdice ? X.PIECES.liarsdice.get() : 'bone');
    const TT = T(), g = new TT.Group(), d = DIE[set];
    const body = new TT.Mesh(dieGeo(), mat('die' + set, () => phys({ map: dieTex(set), color: '#ffffff', roughness: d.rough, clearcoat: set === 'resin' ? .9 : .4, clearcoatRoughness: .2 })));
    body.castShadow = body.receiveShadow = true; g.add(body);
    const pipM = mat('pip' + set, () => phys({ color: d.pip, roughness: .7 })), pipG = mat('pipG', () => new TT.SphereGeometry(1, LO() ? 8 : 12, LO() ? 6 : 8));
    const o = D / 2 - .004, st = D * .26;
    // faces: top = face, bottom = 7 − face; around: the near / far / left / right ones a real die would show
    const SIDE = { 1: [2, 3, 5, 4], 2: [1, 3, 6, 4], 3: [1, 2, 6, 5], 4: [1, 5, 6, 2], 5: [1, 4, 6, 3], 6: [2, 4, 5, 3] }[face];
    const put = (n, ax, sg) => PIP[n].forEach(([u, v]) => { const p = new TT.Mesh(pipG, pipM), rr = n === 1 ? D * .12 : D * .085; p.scale.set(rr, rr, rr); p.castShadow = false;
      if (ax === 'y') { p.position.set(u * st, sg * o, v * st); p.scale.y = rr * .35; } else if (ax === 'z') { p.position.set(u * st, v * st, sg * o); p.scale.z = rr * .35; } else { p.position.set(sg * o, u * st, v * st); p.scale.x = rr * .35; } g.add(p); });
    put(face, 'y', 1); put(7 - face, 'y', -1); put(SIDE[0], 'z', 1); put(SIDE[2], 'z', -1); put(SIDE[1], 'x', 1); put(SIDE[3], 'x', -1);
    g.userData = { face, set, h: D }; return g;
  }

  X.MODELS.liarsdice = function (live) {
    const g = table(), U = g.userData, Y = U.top;
    if (live) return g;
    // a round being played (four seats): your cup lifted aside, your five dice showing; a cup at each other seat
    const n = 4;
    for (let i = 0; i < n; i++) {
      const [x, z, a] = seat(i, n), c = cup(i);
      if (i === 0) { c.position.set(x + 1.6, Y, z + .2); c.rotation.z = -1.25; c.position.y = Y + CUP.r1 * .9; g.add(c);
        [3, 3, 5, 1, 6].forEach((f, k) => { const d = die(f), dx = (k - 2) * .62, dz = (k % 2) * .18 - .1; d.position.set(x + dx, Y + D / 2, z + dz); d.rotation.y = (k - 2) * .12; g.add(d); }); }
      else { c.position.set(x, Y, z); c.rotation.y = a; g.add(c); }
    }
    return g;
  };
  X.liarsdice = { table, cup, die, seat, LOOKS, SETS, D, CUP, CUPK, W: TW, H: TD };
})();
