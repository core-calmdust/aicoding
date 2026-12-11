/* =====================================================================
   Fanorona on the 3D table — six boards and six sets of balls (2026-12-11; Table3D.BOARDS.fanorona / PIECES.fanorona):
     'acacia'  (the default until 2026-12-11, below; now 'lambared') the traditional carved acacia slab
     'stone'   「王の丘の石盤」 the boards pecked into the granite of the royal hills of Imerina (Ambohimanga)
     'compo'   「三角のコンポジション」 the board's own triangles as colour fields in honed mineral, shadow joints, brass dots
     'lambared' 「ランバ（赤）」 the 2D page's own red lamba skin (board/fanorona/tools/gen_lamba.py) as a painted cotton cloth on the slab:
                 the lattice of red / indigo / ochre patches with leaves, the woven red-and-gold bands under the grooves, cream lines
                 (2026-12-11, in place of 「ランバの絹」 at the user's wish)
     'palis'   「紫檀と金」 book-matched Madagascar rosewood under a piano finish, gold wire, mother-of-pearl, green velvet grooves
     'labra'   「ラブラドライトと銀」 a polished slab of Malagasy labradorite, sterling silver lines and studs, black granite, suede
   (board/fanorona/tools/gen_fano3d.py bakes each board whole per board size; board/fanorona/tools/bake_fano_ktx2.js → board/fanorona/img/k/
    <look>-<rule>-{c,n,r}[-h].ktx2 — GPU-compressed, 2048 / phones 1024 —, the 1024 WebP stand-ins img/3d-<look>-<rule>-*.webp and
    the sides img/3d-<look>-s|sn|sr.webp)
   Balls: 'wood' (pale rubberwood / ebony, the acacia board's), 'pebble' (river pebbles: milky quartz / basalt), 'ceramic' (satin glaze,
   bone white / charcoal), 'lacquer' (the 2D page's discs: natural cream with a baobab, red lacquer with a gold traveller's palm), 'horn' (bone / zebu horn, a gold band),
   'gem' (rose quartz / labradorite spheres). Every board keeps the same footprint and grooves (the full game's frame fits all).
   The acacia board:
   one slab of edge-glued acacia strips (golden to chocolate grain, oiled, matte),
   the lines and the points carved into it and scorched dark (a burnt V-groove
   for every line, a shallow burnt cup at every point), and a long rounded groove
   along each long side where the captured balls (Telo: the balls still to place) rest.
   The pieces are matte turned balls: pale rubberwood (White) and dark ebony (Black).
   Registers into Table3D:
     Table3D.MODELS.fanorona(live, rule, o)  board (+ a mid-game position unless live); rule 'sivy' 9×5 | 'dimy' 5×5 | 'telo' 3×3;
       o.look / o.set (else the picked ones)
     Table3D.fanorona = { board(rule, look), piece(col, scale, set), dims(rule), R, LOOKS, SETS }
     userData: { NC, NR, W, H, top, rest, look, pt(c, r) → [x, z] (display column left → right, row far → near),
                 piece(col 1 White | 2 Black, scale) → Group (the set picked now), groove: { z: [far, near], L, y(r) → ball-centre y, at(side, i, n) → [x, z] } }
   Units: one step between points is 1.0; the slab is (NC + 2) × (NR + 3) — the DOM frame of the full game.
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const { canvasTex } = X;
  const SZ = v => Math.round(v * (X.texScale ? X.texScale() : 1));   // phones: half-size procedural textures
  const LO = () => !!(X.coarse || X.lite);
  const RULES = { sivy: [9, 5], dimy: [5, 5], telo: [3, 3], alq: [5, 5], alqf: [5, 5] };
  const dims = rule => { const [NC, NR] = RULES[rule] || RULES.sivy; return { NC, NR, W: NC + 2, H: NR + 3 }; };
  const TH = .62, RE = .09;                  // slab thickness, the round of its outer edge
  const GW = .28, GD = .24, GM = .62;        // groove: half width, depth, its axis from the long edge
  const R = .33;                             // ball radius (the 2D page's pieces are .7 of a step)
  const CUP = .17;                           // the carved cup at every point (radius)
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());

  /* ---------- textures: the pixel loops (self-contained; on the portal they run in a worker, atlas/texgen.js) ---------- */
  function KL(X) {
    const makeNoise = X.makeNoise;
    const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
    const ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    // acacia: edge-glued strips along the length, each its own tone; wavy dark streaks, golden flecks, fine fibres, pores
    function acacia(N, x, z, strips) {
      let k = 0; while (k < strips.length - 1 && z > strips[k + 1][0]) k++;
      const [z0, tone, seed] = strips[k], zz = z - z0;
      const wv = (N(x * .18 + seed, zz * .9 + seed, 3) - .5) * 1.6 + (N(x * .9 + seed * 2, zz * 2.2, 2) - .5) * .35;
      const g = zz * 7.5 + wv * 2.2;                                    // the grain coordinate (fibres run along x)
      const band = Math.sin(g * 2.1) * .5 + .5, band2 = Math.sin(g * 5.3 + N(x * .5, zz * 3, 2) * 4) * .5 + .5;
      const streak = Math.pow(cl(N(x * .07 + seed * 3, zz * 2.6 + seed, 3) * 1.35 - .25), 2.2);   // long dark heartwood streaks
      const fib = N(x * 3.2, zz * 120 + wv * 30, 2), fine = N(x * 26, zz * 340, 1);
      let t = .32 + tone + streak * .5 + Math.pow(band, 3) * .2 + Math.pow(band2, 4) * .12 + (fib - .5) * .22 + (fine - .5) * .08;
      if (N(x * 60, zz * 900, 1) > .8) t += .12;                       // pores
      const gold = Math.pow(cl(1 - Math.abs(N(x * .3 + 7, zz * 4 + seed, 2) - .55) * 5), 2) * .25;   // chatoyant golden bands
      t = cl(t - gold * .6);
      // palette: honey gold → amber → chocolate
      const A = [214, 150, 86], B = [160, 92, 44], C = [74, 36, 16];
      const col = t < .5 ? A.map((a, i) => a + (B[i] - a) * t * 2) : B.map((b, i) => b + (C[i] - b) * (t - .5) * 2);
      return [col[0] + gold * 30, col[1] + gold * 22, col[2] + gold * 8];
    }
    function stripsOf(H, seed) {   // [z0, tone, seed] from the far edge
      const N = makeNoise(seed), out = []; let z = -H / 2 - .01, k = 0;
      while (z < H / 2) { const w = 1.05 + N(k * 3.7, 1.3, 1) * 1.1; out.push([z, (N(k * 5.1, 9.2, 1) - .5) * .34, k * 13.7 + seed]); z += w; k++; }
      return out;
    }
    return {
      // the top: colour (d) + tangent-space normal map (d2) of the carved, scorched lines and cups
      top(d, Wp, Hp, p, d2) {
        const { NC, NR, W, H } = p, N = makeNoise(41), strips = stripsOf(H, 5), hpx = new Float32Array(Wp * Hp);
        const ox = (NC - 1) / 2, oz = (NR - 1) / 2, HW = .04, HALO = .07, DL = .035;
        const gz = H / 2 - .62, gw = .28, ga = (W - 1.1) / 2 - gw;
        for (let y = 0; y < Hp; y++) for (let xp = 0; xp < Wp; xp++) {
          const x = (xp + .5) / Wp * W - W / 2, z = (y + .5) / Hp * H - H / 2;
          const c = x + ox, r = z + oz;   // in point units (0 … NC-1, 0 … NR-1)
          // distance to the nearest line: rows, columns (capped at the outer points), the diagonals c ± r = even
          const cc = Math.max(0, Math.min(NC - 1, c)), rc = Math.max(0, Math.min(NR - 1, r));
          let dl = Math.min(Math.hypot(c - cc, r - Math.round(rc)), Math.hypot(c - Math.round(cc), r - rc));
          if (c >= 0 && c <= NC - 1 && r >= 0 && r <= NR - 1) {
            const a = c - r, b = c + r, da = Math.abs(a - 2 * Math.round(a / 2)), db = Math.abs(b - 2 * Math.round(b / 2));
            dl = Math.min(dl, Math.min(da, db) / Math.SQRT2);
          }
          // the cup at the nearest point
          const pc = Math.round(cc), pr = Math.round(rc), dp = Math.hypot(c - pc, r - pr);
          let h = 0, burn = 0;
          if (dl < HW) { const q = dl / HW; h -= DL * (1 - q * q * (3 - 2 * q) * .9); }
          burn = Math.max(burn, 1 - ss(HW * .55, HW + HALO, dl));
          if (dp < CUPR) { const q = dp / CUPR; h = Math.min(h, -.03 * (1 - q * q)); }
          burn = Math.max(burn, (1 - ss(CUPR * .7, CUPR + .1, dp)) * .9);
          hpx[y * Wp + xp] = h;
          // colour: the wood, darkened and warmed where scorched (the groove floor nearly black-brown, a soft halo round it)
          let col = acacia(N, x, z, strips);
          const char = .55 + (N(x * 40, z * 40, 2) - .5) * .5;   // uneven char
          const core = 1 - ss(HW * .25, HW * .95, dl), cup = (1 - ss(CUPR * .5, CUPR * .95, dp));
          const deep = Math.max(core, cup * .85);
          const halo = burn * (1 - deep);
          const BR = [58 * char + 14, 26 * char + 7, 10 * char + 3];
          col = col.map((v, i) => v * (1 - halo * .4) + BR[i] * 1.5 * halo * .4);
          col = col.map((v, i) => v * (1 - deep * .85) + BR[i] * deep * .85);
          // the long grooves: a touch darker (end grain of the cut)
          const q = Math.hypot(Math.max(0, Math.abs(x) - ga), Math.abs(Math.abs(z) - gz));
          if (q < gw + .02) { const f = .12 * (1 - ss(gw * .2, gw + .02, q)); col = col.map(v => v * (1 - f)); }
          const i = (y * Wp + xp) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
        }
        if (!d2) return;
        // the normal map from the height (canvas y runs towards the player = +z; the map's green points to -z: v up)
        const sx = Wp / W, sz = Hp / H, K = 1;
        for (let y = 0; y < Hp; y++) for (let xp = 0; xp < Wp; xp++) {
          const hL = hpx[y * Wp + Math.max(0, xp - 1)], hR = hpx[y * Wp + Math.min(Wp - 1, xp + 1)];
          const hU = hpx[Math.max(0, y - 1) * Wp + xp], hD = hpx[Math.min(Hp - 1, y + 1) * Wp + xp];
          const nx = -(hR - hL) * sx / 2 * K, nz = -(hD - hU) * sz / 2 * K;   // ∂h/∂x, ∂h/∂z (world)
          const ny = 1, L = Math.hypot(nx, ny, nz);
          const i = (y * Wp + xp) * 4;
          d2[i] = (nx / L * .5 + .5) * 255; d2[i + 1] = (-nz / L * .5 + .5) * 255; d2[i + 2] = (ny / L * .5 + .5) * 255; d2[i + 3] = 255;
        }
      },
      // the side faces of the slab (the same acacia, seen on its edge)
      side(d, Wp, Hp) {
        const N = makeNoise(77), strips = [[-99, -.14, 3]];
        for (let y = 0; y < Hp; y++) for (let xp = 0; xp < Wp; xp++) {
          const c = acacia(N, xp / Wp * 22, y / Hp * 1.2 - .6, strips), i = (y * Wp + xp) * 4;
          d[i] = c[0] * .92; d[i + 1] = c[1] * .92; d[i + 2] = c[2] * .92; d[i + 3] = 255;
        }
      },
      // the balls: pale rubberwood with soft grain / ebony with brown streaks
      ball(d, Wp, Hp, p) {
        const N = makeNoise(p.dark ? 19 : 11);
        for (let y = 0; y < Hp; y++) for (let xp = 0; xp < Wp; xp++) {
          const u = xp / Wp, v = y / Hp;
          const g = N(u * 5, v * 3, 3), f = N(u * 60, v * 30, 2), pore = N(u * 120, v * 500, 1) > .82 ? 1 : 0;
          let c;
          if (p.dark) { const t = cl(.45 + (g - .5) * .5 + (f - .5) * .2 + pore * .1); c = [60 - t * 34, 40 - t * 24, 29 - t * 17]; }
          else { const t = cl(.4 + (g - .5) * .45 + (f - .5) * .14 + pore * .05); c = [236 - t * 44, 200 - t * 48, 150 - t * 50]; }
          const i = (y * Wp + xp) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
        }
      },
    };
  }
  const CUPR = CUP;   // (the kernel's copy: sent with its source as a literal below)
  const KLsrc = new Function('return (' + KL.toString().replace(/CUPR/g, String(CUP)) + ')')();   // self-contained for the worker
  function paint(c, name, p, after, c2) {
    const TG = window.AtlasTexGen; if (TG) return TG.paint(c, KLsrc, name, p, after, c2);
    const g = c.getContext('2d'), a = g.createImageData(c.width, c.height), b = c2 ? c2.getContext('2d').createImageData(c2.width, c2.height) : null;
    (KLsrc.L || (KLsrc.L = KLsrc(X)))[name](a.data, c.width, c.height, p || {}, b && b.data);
    g.putImageData(a, 0, 0); if (b) c2.getContext('2d').putImageData(b, 0, 0); if (after) after(g, c.width, c.height); return c;
  }
  const texCache = {};
  function topTex(D) {
    const key = 'fnTop' + D.NC + 'x' + D.NR; if (texCache[key]) return texCache[key];
    const TT = T(), ppu = SZ(LO() ? 150 : 190), Wp = Math.round(D.W * ppu), Hp = Math.round(D.H * ppu);
    const c = document.createElement('canvas'), n = document.createElement('canvas'); c.width = n.width = Wp; c.height = n.height = Hp;
    paint(c, 'top', D, null, n);
    const map = new TT.CanvasTexture(c); map.encoding = TT.sRGBEncoding; map.anisotropy = 8;
    const nm = new TT.CanvasTexture(n); nm.anisotropy = 8;
    if (window.AtlasTexGen && AtlasTexGen.later) { AtlasTexGen.later([c], c, () => { map.needsUpdate = true; nm.needsUpdate = true; X.kick && X.kick(200); }); }
    return (texCache[key] = { map, nm, canvas: c });
  }
  function simpleTex(key, Wp, Hp, name, p) {
    if (texCache[key]) return texCache[key];
    const TT = T(), c = document.createElement('canvas'); c.width = Wp; c.height = Hp; paint(c, name, p);
    const t = new TT.CanvasTexture(c); t.encoding = TT.sRGBEncoding; t.anisotropy = 4;
    if (window.AtlasTexGen && AtlasTexGen.later) AtlasTexGen.later([c], c, () => { t.needsUpdate = true; X.kick && X.kick(200); });
    return (texCache[key] = t);
  }

  /* ---------- the slab: a carved top surface (a grid that dips into the two grooves) + the rounded outer edge ---------- */
  function grooveDepth(q) { return q >= GW ? 0 : GD * Math.sqrt(1 - (q / GW) * (q / GW)); }   // an elliptic channel
  // the top (2026-12-11, about 1k triangles in place of 15k): a flat sheet with two stadium-shaped holes (the carving is in the
  // normal map) + each groove as rings of the elliptic channel round its axis segment (straight runs need no columns, the round
  // ends a fan of steps), the rim ring at q = GW meeting the hole's outline exactly
  function topGeo(D, re = RE, th = TH) {
    const TT = T(), lo = LO(), W = D.W, H = D.H, x0 = -W / 2 + re, x1 = W / 2 - re, z0 = -H / 2 + re, z1 = H / 2 - re;
    const gz = H / 2 - GM, ga = (W - 1.1) / 2 - GW, M = lo ? 7 : 11, NQ = lo ? 5 : 8;
    // the stadium round one axis at offset q: the far straight, the right end, the near straight, the left end (counter-clockwise from above)
    const ring = (cz, q) => {   // [x, z, the outward direction's x, z]
      const pts = [];
      for (let i = 0; i <= M; i++) { const a = -Math.PI / 2 + Math.PI * i / M; pts.push([ga + q * Math.cos(a), cz + q * Math.sin(a), Math.cos(a), Math.sin(a)]); }
      for (let i = 0; i <= M; i++) { const a = Math.PI / 2 + Math.PI * i / M; pts.push([-ga + q * Math.cos(a), cz + q * Math.sin(a), Math.cos(a), Math.sin(a)]); }
      return pts;
    };
    const P = [], NM = [], idx = [];
    const v = (x, y, z, nx = 0, ny = 1, nz = 0) => { P.push(x, y, z); NM.push(nx, ny, nz); return P.length / 3 - 1; };
    // the sheet with holes (ShapeGeometry in x / −z, laid flat)
    const sh = new TT.Shape(); sh.moveTo(x0, -z1); sh.lineTo(x1, -z1); sh.lineTo(x1, -z0); sh.lineTo(x0, -z0); sh.lineTo(x0, -z1);
    for (const cz of [-gz, gz]) { const r = ring(cz, GW), hp = new TT.Path(); r.forEach(([x, z], i) => i ? hp.lineTo(x, -z) : hp.moveTo(x, -z)); hp.closePath(); sh.holes.push(hp); }
    const sg = new TT.ShapeGeometry(sh), sp = sg.attributes.position, si = sg.index;
    const b0 = P.length / 3; for (let k = 0; k < sp.count; k++) v(sp.getX(k), th, -sp.getY(k));
    for (let k = 0; k < si.count; k += 3) idx.push(b0 + si.getX(k), b0 + si.getX(k + 1), b0 + si.getX(k + 2));
    sg.dispose();
    // the channels: rings from the axis (q = 0) to the rim, spaced finer near the rim where the ellipse is steep
    for (const cz of [-gz, gz]) {
      const rows = [];
      for (let j = 0; j <= NQ; j++) {   // the normals from the ellipse's slope (the axis ring's points coincide: no face normals there)
        const q = GW * Math.sin(Math.PI / 2 * j / NQ), qq = Math.min(q / GW, .985), sl = GD * qq / GW / Math.sqrt(1 - qq * qq);
        rows.push(ring(cz, q).map(([x, z, dx, dz]) => { const L = Math.hypot(sl, 1); return v(x, th - grooveDepth(q), z, -sl * dx / L, 1 / L, -sl * dz / L); }));
      }
      const n = rows[0].length;
      for (let j = 0; j < NQ; j++) for (let i = 0; i < n; i++) { const i2 = (i + 1) % n, a = rows[j][i], b = rows[j][i2], c = rows[j + 1][i], d = rows[j + 1][i2]; idx.push(a, b, c, b, d, c); }
    }
    const UV = []; for (let k = 0; k < P.length; k += 3) UV.push(P[k] / W + .5, .5 - P[k + 2] / H);
    const g = new TT.BufferGeometry();
    g.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new TT.Float32BufferAttribute(NM, 3)); g.setAttribute('uv', new TT.Float32BufferAttribute(UV, 2)); g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }
  // a profile [inset from the outer edge, height] swept round the rectangle (mitred corners)
  function sweep(A, B, prof) {
    const TT = T(), P = [], N = [], UV = [], idx = [], nrm = [], arc = [0];
    for (let i = 0; i < prof.length; i++) {
      let nd = 0, ny = 0;
      for (const [a, b] of [[i - 1, i], [i, i + 1]]) { if (a < 0 || b >= prof.length) continue; const dd = prof[b][0] - prof[a][0], dy = prof[b][1] - prof[a][1], L = Math.hypot(dd, dy); if (L < 1e-6) continue; nd += -dy / L; ny += dd / L; }
      const L = Math.hypot(nd, ny) || 1; nrm.push([nd / L, ny / L]);
      if (i) arc.push(arc[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    }
    const tot = arc[arc.length - 1];
    // sides: [outward normal, along, half length along, distance of the edge]
    [[[0, 0, -1], [1, 0, 0], A, B], [[1, 0, 0], [0, 0, 1], B, A], [[0, 0, 1], [-1, 0, 0], A, B], [[-1, 0, 0], [0, 0, -1], B, A]].forEach(([o, e, Lh, Dd], si) => {
      const base = P.length / 3;
      prof.forEach(([d, y], i) => {
        const L = Lh - d, [nd, ny] = nrm[i];
        for (const s of [-L, L]) {
          P.push(o[0] * (Dd - d) + e[0] * s, y, o[2] * (Dd - d) + e[2] * s); N.push(-o[0] * nd, ny, -o[2] * nd);
          UV.push((s + Lh) / (2 * Lh) * Math.max(1, Math.round(Lh / .3)) / 10, .15 + arc[i] / tot * .7 + si * .02);
        }
      });
      for (let i = 0; i < prof.length - 1; i++) { if (arc[i + 1] - arc[i] < 1e-6) continue; const a = base + i * 2; idx.push(a, a + 3, a + 1, a, a + 2, a + 3); }
    });
    const g = new TT.BufferGeometry();
    g.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new TT.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new TT.Float32BufferAttribute(UV, 2));
    g.setIndex(idx); g.computeBoundingSphere(); return g;
  }
  function board(rule, look) {
    look = look ? lookOk(look) : curLook();
    if (look !== 'acacia') return boardLux(rule, look);
    const TT = T(), D = dims(rule), g = new TT.Group();
    const tx = topTex(D);
    const topM = new TT.MeshStandardMaterial({ map: tx.map, normalMap: tx.nm, normalScale: new TT.Vector2(1.4, 1.4), color: lin(0xffffff), roughness: .58, metalness: 0, envMapIntensity: .55 });
    const top = new TT.Mesh(topGeo(D), topM); top.castShadow = false; top.receiveShadow = true; g.add(top);
    const sideT = simpleTex('fnSide', SZ(1024), SZ(128), 'side', {}); sideT.wrapS = TT.RepeatWrapping;
    const sideM = mat('side', () => new TT.MeshStandardMaterial({ map: sideT, color: lin(0xffffff), roughness: .62, envMapIntensity: .5 }));
    const st = LO() ? 4 : 7, prof = [[0, .02], [0, TH - RE]];
    for (let i = 1; i <= st; i++) { const a = i / st * Math.PI / 2; prof.push([RE - Math.cos(a) * RE, TH - RE + Math.sin(a) * RE]); }
    const edge = new TT.Mesh(sweep(D.W / 2, D.H / 2, prof), sideM); edge.castShadow = edge.receiveShadow = true; g.add(edge);
    // underneath: a dark base (shadow caster; it is never seen from above)
    const CH = TH - GD - .08, core = new TT.Mesh(new TT.BoxGeometry(D.W - .04, CH, D.H - .04), mat('core', () => new TT.MeshStandardMaterial({ color: lin(0x3a2010), roughness: .8 })));
    core.position.y = CH / 2 + .02; core.castShadow = true; g.add(core);
    // a thin felt-like shadow under the slab edge (the slab stands a hair above the table)
    const ox = (D.NC - 1) / 2, oz = (D.NR - 1) / 2, gz = D.H / 2 - GM, L = D.W - 1.1;
    const restCup = TH - .03 + Math.sqrt(R * R - CUP * CUP) - .0;   // a ball in a cup: on the rim of the cup
    g.userData = {
      NC: D.NC, NR: D.NR, W: D.W, H: D.H, top: TH, rest: restCup, R, look: 'acacia',
      pt: (c, r) => [c - ox, r - oz],
      piece: (col, scale) => piece(col, scale),
      groove: {
        z: [-gz, gz], L,
        y: s => DISC(g.userData._set || curSet()) ? discRest(s * R) : grooveRest(s * R),
        at: (side, i, n) => { const s = Math.min(.49, (L - .06) / Math.max(1, n)); return [-L / 2 + .04 + s * (i + .5), side ? gz : -gz]; },
        step: n => Math.min(.49, (L - .06) / Math.max(1, n)),
      },
    };
    return g;
  }
  // the height of a ball's centre resting in the groove (radius r): the lowest height where it clears the channel
  function grooveRest(r, th = TH) {
    let c = th - GD + r;
    for (let k = 0; k <= 40; k++) { const q = (k / 40) * Math.min(r, GW); const need = th - grooveDepth(q) + Math.sqrt(Math.max(0, r * r - q * q)); if (need > c) c = need; }
    return c;
  }

  // a flat disc (radius r, its face at the bottom, the origin r above it) lying in the groove: its rim on the channel's walls
  function discRest(r, th = TH) { return th - grooveDepth(Math.min(r, GW)) + r; }

  /* ---------- the five boards beside the acacia one (baked pictures, the same slab and grooves) ---------- */
  const LOOKS = ['lambared', 'acacia', 'compo', 'stone', 'palis', 'labra'], SETS = ['lacquer', 'wood', 'ceramic', 'pebble', 'horn', 'gem'];   // (the red lamba first and the default: こあ 2026-12-11)
  const SET_OF = { acacia: 'wood', stone: 'pebble', compo: 'ceramic', lambared: 'lacquer', palis: 'horn', labra: 'gem' };
  const DISC = k => k === 'lacquer';   // flat discs: they lie in the grooves on their face (discRest), they never roll
  const lookOk = k => LOOKS.includes(k) ? k : k === 'lamba' ? 'lambared' : 'lambared', setOk = k => SETS.includes(k) ? k : k === 'silver' ? 'lacquer' : 'wood';
  const curLook = () => { try { const B = X.BOARDS && X.BOARDS.fanorona; if (B) return lookOk(B.get()); } catch (e) {} return 'lambared'; };
  const curSet = () => { try { const P = X.PIECES && X.PIECES.fanorona; if (P) return setOk(P.get()); } catch (e) {} return SET_OF[curLook()] || 'lacquer'; };
  const IMG = (() => { try { const s = document.currentScript && document.currentScript.src; if (s) return new URL('../../board/fanorona/img/', s).href; } catch (e) {} return '../board/fanorona/img/'; })();
  const V = 4, KV = 4;   // the pictures' versions (?v=): the WebP (sides, stand-ins) / the KTX2
  // TH: the slab; edge: [kind 'round' | 'chamf', size]; top / side: the finish; rest: how high a ball's centre sits over a point
  // (a cup of radius a: TH + √(R² − a²); flat: TH + R; on a stud: + its height); plinth / feet: what it stands on
  const SPEC = {
    stone: { TH: .7, edge: ['round', .16], top: { ns: 1.1, env: .55, det: ['grain', .24, 1.8, 2.6] }, side: { env: .5 }, cup: .135, ground: '#b3a29a' },
    compo: { TH: .4, edge: ['chamf', .02], top: { ns: .8, env: .7, det: ['paint', .3, .1, .4] }, side: { env: .7 }, lift: .0, ground: '#ebe5d8',
      plinth: { h: .16, inset: .22, color: '#151515', rough: .55 } },
    lambared: { TH: .5, edge: ['round', .06], top: { ns: 1.0, env: .5, det: ['weave', .136, .25, 1.0] }, side: { env: .55 }, lift: 0, ground: '#a8402e' },
    palis: { TH: .48, edge: ['round', .05], top: { ns: .8, env: 1.05, cc: 1, ccr: .04, det: ['pore', .24, .15, .3] }, side: { env: 1.05, cc: 1, ccr: .05 }, lift: .0, ground: '#4a2018',
      plinth: { h: .12, inset: .18, color: '#0b0807', rough: .2, cc: 1 } },
    labra: { TH: .42, edge: ['chamf', .03], top: { ns: .9, env: 1.1, cc: 1, ccr: .03, det: ['grain', .16, .12, .25] }, side: { env: 1, cc: .6, ccr: .05 }, lift: .012, ground: '#2a2e2f',
      feet: { h: .13, r: .16, inset: .5, color: '#dadad6' } },
  };
  function phys(o) {   // lite: the standard shader (no clearcoat)
    const TT = T(), p = Object.assign({}, o);
    if (typeof p.color === 'string') p.color = lin(p.color);
    if (X.lite || p.clearcoat === undefined) { delete p.clearcoat; delete p.clearcoatRoughness; return new TT.MeshStandardMaterial(p); }
    return new TT.MeshPhysicalMaterial(p);
  }
  /* the detail (2026-12-11, 「テクスチャの解像度感」): a small tiling picture made here, laid over the board's own picture many
     times (det: [kind, tile size in world units, colour amount, normal amount]) — the stone's crystals, the cloth's threads, the
     wood's pores, the paint's tooth stay crisp up close, where the 2048 picture alone goes soft. B: the colour (×), R / G: a normal */
  const detTex = {};
  function detailTex(kind) {
    if (detTex[kind]) return detTex[kind];
    const TT = T(), S = LO() ? 128 : 256, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), img = g.createImageData(S, S), d = img.data, h = new Float32Array(S * S), a = new Float32Array(S * S);
    const hash = (x, y, sd) => { const v = Math.sin(x * 127.1 + y * 311.7 + sd * 74.7) * 43758.5453; return v - Math.floor(v); };
    const tn = (x, y, P, sd) => {   // value noise that tiles with period P (in cells)
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), m = v => ((v % P) + P) % P;
      const v00 = hash(m(xi), m(yi), sd), v10 = hash(m(xi + 1), m(yi), sd), v01 = hash(m(xi), m(yi + 1), sd), v11 = hash(m(xi + 1), m(yi + 1), sd);
      return (v00 * (1 - ux) + v10 * ux) * (1 - uy) + (v01 * (1 - ux) + v11 * ux) * uy;
    };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S, i = y * S + x;
      if (kind === 'grain') {   // granite: interlocking crystals (cells), dark mica flecks, pale feldspar, a tooled pitting
        const c1 = tn(u * 24, v * 24, 24, 1), c2 = tn(u * 48, v * 48, 48, 2), c3 = tn(u * 96, v * 96, 96, 3);
        const mica = c2 > .78 ? (c2 - .78) * 4.5 : 0, fel = c1 > .66 ? (c1 - .66) * 2.5 : 0;
        a[i] = .5 - mica * .5 + fel * .3 + (c3 - .5) * .22; h[i] = c1 * .5 + c2 * .35 + c3 * .25 - mica * .3;
      } else if (kind === 'weave') {   // plain weave: 8 warp × 8 weft threads a tile, over and under, slubbed
        const n = 8, fu = u * n, fv = v * n, wi = Math.floor(fu), fi = Math.floor(fv), pu = fu - wi, pv = fv - fi, over = (wi + fi) % 2 === 0;
        const pw = Math.sin(Math.PI * pu), pf = Math.sin(Math.PI * pv), sl = tn(u * 4, v * 64, 4, 5), sf = tn(u * 64, v * 4, 64, 6);
        const p = over ? Math.pow(pw, .7) * (.9 + .2 * sl) : Math.pow(pf, .7) * (.9 + .2 * sf);
        h[i] = p; a[i] = .5 + (p - .6) * .5 + ((over ? sl : sf) - .5) * .25;
      } else if (kind === 'pore') {   // wood under lacquer: fine pores in short streaks
        const s1 = tn(u * 6, v * 90, 6, 7), s2 = tn(u * 30, v * 30, 30, 8);
        const pore = s1 > .7 ? (s1 - .7) * 3.3 : 0;
        h[i] = -pore * .8 + s2 * .2; a[i] = .5 - pore * .4 + (s2 - .5) * .1;
      } else {   // paint: the tooth of a matte gesso ground
        const s1 = tn(u * 32, v * 32, 32, 9), s2 = tn(u * 96, v * 96, 96, 10);
        h[i] = s1 * .6 + s2 * .4; a[i] = .5 + (s1 - .5) * .3 + (s2 - .5) * .3;
      }
    }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x, hx = h[y * S + (x + 1) % S] - h[y * S + (x + S - 1) % S], hy = h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x];
      d[i * 4] = Math.max(0, Math.min(255, 128 - hx * 160)); d[i * 4 + 1] = Math.max(0, Math.min(255, 128 + hy * 160)); d[i * 4 + 2] = Math.max(0, Math.min(255, a[i] * 255)); d[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new TT.CanvasTexture(c); t.wrapS = t.wrapT = TT.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true;
    return (detTex[kind] = t);
  }
  function withDetail(M, det, D) {
    const TT = T(); if (!det || +TT.REVISION < 152 || /[?&]nodet\b/.test(location.search)) return;   // (the r128 fallback: no detail; ?nodet to compare)
    const [kind, tile, ca, na] = det, tex = detailTex(kind), rep = new TT.Vector2(D.W / tile, D.H / tile), amt = new TT.Vector2(ca, na);
    M.onBeforeCompile = sh => {
      sh.uniforms.dMap = { value: tex }; sh.uniforms.dRep = { value: rep }; sh.uniforms.dAmt = { value: amt };
      sh.fragmentShader = 'uniform sampler2D dMap;\nuniform vec2 dRep;\nuniform vec2 dAmt;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\nvec4 dTx = texture2D(dMap, vMapUv * dRep);\ndiffuseColor.rgb *= 1.0 + (dTx.b - .5) * 2.0 * dAmt.x;')
        .replace('#include <normal_fragment_maps>', TT.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale;\nmapN.xy += (dTx.rg * 2.0 - 1.0) * dAmt.y;'));
    };
    M.customProgramCacheKey = () => 'fnDet-' + kind;
  }
  const loadImg = src => new Promise(res => { const L = new (T().TextureLoader)(); L.load(src, t => res(t), undefined, () => res(null)); });
  const RK = rule => rule === 'dimy' || rule === 'alq' || rule === 'alqf' ? 'dimy' : rule === 'telo' ? 'telo' : 'sivy';
  const topCache = {};
  function luxTopMat(look, rule) {
    const key = look + '-' + RK(rule); if (topCache[key]) return topCache[key];
    const TT = T(), P = SPEC[look], m = P.top;
    const stub = (f, i) => { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = f; g.fillRect(0, 0, 4, 4); const t = new TT.CanvasTexture(c); if (i === 0) t.encoding = TT.sRGBEncoding; return t; };
    const tx = [P.ground, '#8080ff', '#ffb300'].map(stub);   // (stand-ins until the pictures come)
    const M = phys(Object.assign({ map: tx[0], normalMap: tx[1], normalScale: new TT.Vector2(m.ns, m.ns), roughnessMap: tx[2], metalnessMap: tx[2], roughness: 1, metalness: 1, color: 0xffffff, envMapIntensity: m.env },
      m.cc && !X.lite ? { clearcoat: m.cc, clearcoatRoughness: m.ccr, clearcoatMap: tx[2] } : {}));   // (the clearcoat's strength: the r map's red)
    withDetail(M, m.det, dims(rule));
    const use = t => { t.forEach((x, i) => { x.anisotropy = 8; if (i === 0) x.encoding = TT.sRGBEncoding; }); M.map = t[0]; M.normalMap = t[1]; M.roughnessMap = M.metalnessMap = t[2]; if (M.clearcoatMap) M.clearcoatMap = t[2]; M.needsUpdate = true; if (X.kick) X.kick(400); };
    const base = `${look}-${RK(rule)}`, webp = () => Promise.all(['c', 'n', 'r'].map(k => loadImg(IMG + `3d-${base}-${k}.webp?v=${V}`))).then(t => { if (t.every(Boolean)) use(t); });
    if (X.ktx2) Promise.all(['c', 'n', 'r'].map(k => X.ktx2(IMG + `k/${base}-${k}${LO() ? '-h' : ''}.ktx2?v=${KV}`))).then(kt => {
      if (kt.every(Boolean)) return use(kt);
      kt.forEach(t => t && t.dispose()); return webp();   // (no GPU-compressed copy: the 1024 WebP)
    });
    else webp();
    return (topCache[key] = M);
  }
  function luxSideMat(look) {
    return mat('side-' + look, () => {
      const TT = T(), L = new TT.TextureLoader(), done = () => { if (X.kick) X.kick(300); }, P = SPEC[look].side;
      const ld = (k, srgb) => { const t = L.load(IMG + `3d-${look}-${k}.webp?v=${V}`, done); if (srgb) t.encoding = TT.sRGBEncoding; t.wrapS = TT.RepeatWrapping; t.anisotropy = 4; return t; };
      return phys(Object.assign({ map: ld('s', true), normalMap: ld('sn'), roughnessMap: ld('sr'), metalnessMap: ld('sr'), roughness: 1, metalness: 1, color: 0xffffff, envMapIntensity: P.env || 1 },
        P.cc ? { clearcoat: P.cc, clearcoatRoughness: P.ccr } : {}));
    });
  }
  const lgeo = {}, gk = k => k + (LO() ? '-lo' : '');
  function boardLux(rule, look) {
    const TT = T(), D = dims(rule), P = SPEC[look], g = new TT.Group(), th = P.TH, [ek, es] = P.edge;
    const base = P.plinth ? P.plinth.h : P.feet ? P.feet.h : 0;
    const body = new TT.Group(); body.position.y = base; g.add(body);
    const tk = gk('top-' + look + '-' + D.NC + 'x' + D.NR);
    const top = new TT.Mesh(lgeo[tk] || (lgeo[tk] = topGeo(D, es, th)), luxTopMat(look, rule)); top.receiveShadow = true; top.castShadow = true; body.add(top);
    let prof;
    if (ek === 'chamf') prof = [[0, .02], [0, th - es], [es, th]];
    else { const st = LO() ? 4 : 7; prof = [[0, .02], [0, th - es]]; for (let i = 1; i <= st; i++) { const a = i / st * Math.PI / 2; prof.push([es - Math.cos(a) * es, th - es + Math.sin(a) * es]); } }
    const ek2 = gk('edge-' + look + '-' + D.NC + 'x' + D.NR);
    const edge = new TT.Mesh(lgeo[ek2] || (lgeo[ek2] = sweep(D.W / 2, D.H / 2, prof)), luxSideMat(look)); edge.castShadow = edge.receiveShadow = true; body.add(edge);
    const CH = th - GD - .08, core = new TT.Mesh(new TT.BoxGeometry(D.W - .04, CH, D.H - .04), mat('core-' + look, () => new TT.MeshStandardMaterial({ color: lin(look === 'compo' ? 0xd8d2c4 : 0x1c1714), roughness: .8 })));
    core.position.y = CH / 2 + .02; core.castShadow = true; body.add(core);
    if (P.plinth) {
      const q = P.plinth, pg = new TT.BoxGeometry(D.W - 2 * q.inset, q.h, D.H - 2 * q.inset);
      const pm = mat('plinth-' + look, () => phys(Object.assign({ color: q.color, roughness: q.rough, metalness: 0, envMapIntensity: 1 }, q.cc ? { clearcoat: q.cc, clearcoatRoughness: .06 } : {})));
      const pl = new TT.Mesh(pg, pm); pl.position.y = q.h / 2; pl.castShadow = pl.receiveShadow = true; g.add(pl);
    }
    if (P.feet) {   // bun feet
      const q = P.feet, fk = gk('feet-' + look), fg = lgeo[fk] || (lgeo[fk] = (() => { const e = new TT.SphereGeometry(q.r, LO() ? 8 : 10, LO() ? 3 : 4, 0, Math.PI * 2, 0, Math.PI / 2); e.scale(1, q.h / q.r * 1.16, 1); e.translate(0, -q.h * .5, 0); e.translate(0, q.h * .5, 0); if (X.share) X.share(e); return e; })());
      const fm = mat('feet-' + look, () => phys({ color: q.color, roughness: .22, metalness: 1, envMapIntensity: 1.3 })), ox = D.W / 2 - q.inset, oz = D.H / 2 - q.inset;
      for (const [x, z] of [[-ox, -oz], [ox, -oz], [-ox, oz], [ox, oz]]) { const f = new TT.Mesh(fg, fm); f.position.set(x, 0, z); f.castShadow = true; g.add(f); }
    }
    const ox = (D.NC - 1) / 2, oz = (D.NR - 1) / 2, gz = D.H / 2 - GM, L = D.W - 1.1, T0 = base + th;
    const rest = P.cup ? T0 - .0 + Math.sqrt(R * R - P.cup * P.cup) : T0 + (P.lift || 0) + R;
    g.userData = {
      NC: D.NC, NR: D.NR, W: D.W, H: D.H, top: T0, rest, R, look,
      pt: (c, r) => [c - ox, r - oz],
      piece: (col, scale) => piece(col, scale),
      groove: {
        z: [-gz, gz], L,
        y: s => base + (DISC(g.userData._set || curSet()) ? discRest(s * R, th) : grooveRest(s * R, th)),
        at: (side, i, n) => { const s = Math.min(.49, (L - .06) / Math.max(1, n)); return [-L / 2 + .04 + s * (i + .5), side ? gz : -gz]; },
        step: n => Math.min(.49, (L - .06) / Math.max(1, n)),
      },
    };
    return g;
  }

  /* ---------- the balls: six sets (unit-radius meshes, scaled to the ball; userData.ball rolls) ---------- */
  const geos = {};
  function ballGeo() { const k = LO() ? 'lo' : 'hi'; if (geos[k]) return geos[k]; const g = new (T().SphereGeometry)(1, LO() ? 14 : 18, LO() ? 8 : 11); if (X.share) X.share(g); return (geos[k] = g); }   // (18×11: 2026-12-11, was 26×16)
  function sphereGeo(k, ws, hs) { const key = gk(k); if (geos[key]) return geos[key]; const g = new (T().SphereGeometry)(1, LO() ? Math.round(ws * .7) : ws, LO() ? Math.round(hs * .7) : hs); if (X.share) X.share(g); return (geos[key] = g); }
  function ballMat(col) {
    return mat('b' + col, () => {
      const TT = T(), dark = col === 2, t = simpleTex(dark ? 'fnBallD' : 'fnBallL', SZ(256), SZ(128), 'ball', { dark });
      return new TT.MeshStandardMaterial({ map: t, color: lin(0xffffff), roughness: dark ? .5 : .6, metalness: 0, envMapIntensity: dark ? .7 : .55 });
    });
  }
  // the drawn surfaces (u round the ball, v pole to pole); noise that closes round the ball (u wraps)
  const NZ = s => X.makeNoise ? X.makeNoise(s) : ((x, y) => .5 + .25 * Math.sin(x * 3.1 + y * 1.7));
  const wrapN = (N, u, v, su, sv, o) => (1 - u) * N(u * su + 50, v * sv, o) + u * N((u - 1) * su + 50, v * sv, o);
  function ptex(key, w, h, f, over) {   // f(u, v) → [r, g, b] (0–255); over(u, v) → a colour on top, or null
    return X.canvasTex(key, w, h, (g, W, H) => {
      const img = g.createImageData(W, H), d = img.data;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = (over && over(x / W, y / H)) || f(x / W, y / H, x, y), i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; }
      g.putImageData(img, 0, 0);
    });
  }
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  // pebble: a flattened, slightly lopsided river pebble (three shapes); the bottom stays at −1 so the ball's rest height holds
  function pebbleGeo(i) {
    const key = gk('peb' + i); if (geos[key]) return geos[key];
    const TT = T(), g = new TT.SphereGeometry(1, LO() ? 14 : 18, LO() ? 8 : 11), p = g.attributes.position, N = NZ(300 + i * 17);
    for (let j = 0; j < p.count; j++) {
      let x = p.getX(j), y = p.getY(j), z = p.getZ(j);
      const b = 1 + (N(x * .9 + i * 5, z * .9 + y * .6, 2) - .5) * .09;
      x *= b * (1.04 + i * .02); z *= b * (.97 - i * .015); y = y * .66 * (1 + (N(x * 1.2, z * 1.2 + 9, 1) - .5) * .05);
      p.setXYZ(j, x, y - .34, z);
    }
    g.computeVertexNormals(); if (X.share) X.share(g); return (geos[key] = g);
  }
  // the lacquer disc: a flat round with a rounded rim and a slightly raised lip round its face (bottom at −1, the face at about −.66);
  // the UVs are the top view (u across, v from the far side), so the emblem stands upright for the player
  function discGeo() {
    const key = gk('disc'); if (geos[key]) return geos[key];
    const TT = T(), pr = [[0, -1], [.93, -1], [.99, -.975], [1, -.93], [1, -.74], [.988, -.692], [.945, -.664], [.89, -.672], [.84, -.684], [0, -.678]];
    const g = new TT.LatheGeometry(pr.map(([x, y]) => new TT.Vector2(x, y)), LO() ? 20 : 24), p = g.attributes.position, uv = g.attributes.uv;
    for (let j = 0; j < p.count; j++) uv.setXY(j, p.getX(j) * .5 + .5, .5 - p.getZ(j) * .5);
    g.computeVertexNormals(); if (X.share) X.share(g); return (geos[key] = g);
  }
  const SETMAT = {
    pebble: col => mat('pb' + col, () => {
      const dark = col === 2, N = NZ(dark ? 61 : 67);
      const t = ptex(dark ? 'fnPbD' : 'fnPbL', 256, 128, (u, v) => {
        const a = wrapN(N, u, v, 4, 2, 3), b = wrapN(N, u, v, 40, 20, 2), st = cl((wrapN(N, u, v, 2.5, 1.5, 3) - .56) * 3.5), vn = 1 - cl(Math.abs(wrapN(N, u, v, 5, 2.5, 2) - .5) * 14);
        if (dark) { const t = cl(.5 + (a - .5) * .8 + (b - .5) * .5); const pit = b > .8 ? .55 : 1; return [66 * pit - 20 * t, 64 * pit - 20 * t, 62 * pit - 18 * t]; }   // basalt: dark grey, fine vesicles
        const t = cl(.45 + (a - .5) * .6 + (b - .5) * .2);   // milky quartz: a soft cloud, a rusty stain here and there, a faint grey seam
        return [238 - 22 * t - 34 * st - 18 * vn, 233 - 24 * t - 60 * st - 18 * vn, 224 - 26 * t - 96 * st - 14 * vn];
      });
      return phys(Object.assign({ map: t, color: 0xffffff, roughness: dark ? .66 : .36, metalness: 0, envMapIntensity: dark ? .75 : .75 }, dark ? {} : { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .06 }));
    }),
    ceramic: col => mat('ce' + col, () => {
      const dark = col === 2, N = NZ(dark ? 71 : 73);
      const t = ptex(dark ? 'fnCeD' : 'fnCeL', 256, 128, (u, v) => {
        const a = wrapN(N, u, v, 3, 2, 3), p = wrapN(N, u, v, 7, 4, 2), sp = wrapN(N, u, v, 160, 80, 1) > .86 ? 1 : 0;   // a glaze that pools a little; fine iron speckles in the white
        return dark ? [26 + 10 * a + 6 * p, 30 + 10 * a + 6 * p, 36 + 14 * a + 8 * p] : [242 - 8 * a - 6 * p, 238 - 8 * a - 7 * p, 228 - 9 * a - 8 * p].map((c, i) => c - sp * [120, 130, 140][i]);
      });
      return phys({ map: t, color: 0xffffff, roughness: dark ? .3 : .34, metalness: 0, clearcoat: .5, clearcoatRoughness: .3, envMapIntensity: .85 });
    }),
    lacquer: col => mat('lq' + col, () => {
      // 「バオバブと旅人の木」 (the key stays 'lacquer', the 2D page's data-pcs): painted wooden discs, as Malagasy woodcraft — White pale
      // wood with a baobab in madder paint, Black red-painted wood with a traveller's palm (ravinala, the island's emblem) in gold paint;
      // a satin finish, not a lacquer gloss (2026-12-11) — the emblems are the 2D page's own (img/emb-*.svg)
      const TT = T(), dark = col === 2, S = LO() ? 256 : 512, N = NZ(dark ? 101 : 103);
      const draw = (g, W, rm) => {
        const s = W / 100 * .74, o = W * .13;
        g.save(); g.translate(o, o); g.scale(s, s);
        if (dark) {
          const leaf = new Path2D('M50 58C47 44 47 28 50 12c3 16 3 32 0 46z');
          for (const a of [0, -18, 18, -36, 36, -54, 54, -72, 72]) { g.save(); g.translate(50, 58); g.rotate(a * Math.PI / 180); g.translate(-50, -58); g.fill(leaf); g.restore(); }
          g.fill(new Path2D('M47 92V58h6v34z')); g.fill(new Path2D('M28 92h44v3H28z'));
        } else {
          g.fill(new Path2D('M41 88c2-14 3-30 2-44-6-2-12-6-16-11l3-2c4 4 8 7 13 8-1-5-4-9-8-12l3-2c4 3 7 8 8 13 2-6 2-12 0-18h4c2 6 2 12 1 18 2-5 5-10 9-13l3 2c-4 3-7 7-8 12 5-1 9-4 13-8l3 2c-4 5-10 9-16 11-1 14 0 30 2 44z'));
          for (const [x, y, a, b] of [[27, 31, 8, 4.5], [37, 22, 7, 4], [50, 17, 8, 4.5], [63, 22, 7, 4], [73, 31, 8, 4.5]]) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, Math.PI * 2); g.fill(); }
          g.fill(new Path2D('M28 90h44v3H28z'));
        }
        g.restore();
      };
      const map = X.canvasTex('fnLq' + col + S, S, S, (g, W) => {
        const gr = g.createRadialGradient(W * .42, W * .36, 0, W * .5, W * .5, W * .5);
        (dark ? [[0, '#d24a52'], [.45, '#a82530'], [.8, '#8e1a24'], [1, '#6e121a']] : [[0, '#fff6e2'], [.5, '#f1e3c6'], [.8, '#e6d3ad'], [1, '#d4bc8e']]).forEach(([t, c]) => gr.addColorStop(t, c));
        g.fillStyle = gr; g.fillRect(0, 0, W, W);
        const img = g.getImageData(0, 0, W, W), d = img.data;   // the wood under the lacquer: a fine grain (the cream disc shows it, the red one hardly)
        for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
          const n = N(x / W * 3, y / W * 40, 2), gn = N(x / W * 1.5, y / W * 6, 2), f = dark ? 1 + (gn - .5) * .06 : 1 + (n - .5) * .07 + (gn - .5) * .05, i = (y * W + x) * 4;
          d[i] *= f; d[i + 1] *= f; d[i + 2] *= f;
        }
        g.putImageData(img, 0, 0);
        g.fillStyle = dark ? '#e8b648' : '#7a1a20'; draw(g, W);
      });
      map.encoding = TT.sRGBEncoding; map.anisotropy = 4;
      const rm = X.canvasTex('fnLqR' + col + S, S, S, (g, W) => {   // G roughness, B metalness: the gold leaf a metal, the ink a little duller
        g.fillStyle = dark ? 'rgb(255,120,0)' : 'rgb(255,130,0)'; g.fillRect(0, 0, W, W);
        g.fillStyle = dark ? 'rgb(255,90,200)' : 'rgb(255,150,0)'; draw(g, W);
      });
      return phys({ map, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, color: 0xffffff, envMapIntensity: dark ? .9 : .8, clearcoat: dark ? .35 : .25, clearcoatRoughness: dark ? .35 : .4 });
    }),
    horn: col => mat('hn' + col, () => {
      const dark = col === 2, N = NZ(dark ? 81 : 83);
      const t = ptex(dark ? 'fnHnD' : 'fnHnL', 256, 128, (u, v) => {
        const a = wrapN(N, u, v, 2, 6, 3), b = wrapN(N, u, v, 8, 40, 2);
        if (dark) { const am = cl((a - .58) * 3.2); return [22 + 120 * am + 8 * b, 15 + 70 * am + 5 * b, 10 + 22 * am]; }   // zebu horn: black, a translucent amber streak here and there
        const t = cl(.5 + (a - .5) * .5 + (b - .5) * .4); return [238 - 22 * t, 226 - 26 * t, 200 - 32 * t];   // bone
      }, (u, v) => Math.abs(v - .5) < .016 ? [226, 185, 94] : null);   // the gold band round the equator (inlaid, no ring mesh: 2026-12-11)
      const rm = ptex('fnHnR' + col, 256, 128, (u, v) => Math.abs(v - .5) < .016 ? [255, 56, 255] : [255, dark ? 51 : 82, 0]);
      return phys({ map: t, roughnessMap: rm, metalnessMap: rm, color: 0xffffff, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: dark ? .05 : .2, envMapIntensity: 1.05 });
    }),
    gem: col => mat('gm' + col, () => {
      const dark = col === 2, N = NZ(dark ? 91 : 93);
      if (!dark) {   // rose quartz: milky pink, a cloud within, a little light held inside
        const t = ptex('fnGmL', 256, 128, (u, v) => { const a = wrapN(N, u, v, 3, 2, 3), b = wrapN(N, u, v, 12, 6, 2); const t = cl(.5 + (a - .5) * .9 + (b - .5) * .3); return [246 - 10 * t, 214 - 22 * t, 214 - 16 * t]; });
        return phys({ map: t, color: 0xffffff, roughness: .06, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.1, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12 });
      }
      const t = ptex('fnGmD', 512, 256, (u, v) => {   // labradorite: grey-black with domains of blue / peacock / gold flash across fine lamellae
        const a = wrapN(N, u, v, 3, 2, 3), d = wrapN(N, u, v, 5, 3, 2), h = wrapN(N, u, v, 2, 1.5, 2), lam = .5 + .5 * Math.sin((u * 3 + v * 2) * 160);
        const f = cl((d - .42) * 3.4) * (.75 + .25 * lam), hue = cl(h * 1.4 - .2);
        const fc = hue < .5 ? [40 + 40 * hue * 2, 110 + 90 * hue * 2, 235 - 20 * hue * 2] : [80 + 150 * (hue - .5) * 2, 200 - 10 * (hue - .5) * 2, 215 - 150 * (hue - .5) * 2];
        const bg = [48 + 18 * a, 54 + 18 * a, 54 + 16 * a];
        return bg.map((c, i) => c * (1 - f) + fc[i] * f);
      });
      return phys({ map: t, color: 0xffffff, roughness: .08, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.2, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .22 });
    }),
  };
  // col 1 White / 2 Black; the group's origin at the ball's centre (placed at userData.rest), the ball mesh scaled to its radius
  function piece(col, scale = 1, set) {
    set = set ? setOk(set) : curSet();
    const TT = T(), g = new TT.Group(), r = R * scale;
    let m;
    if (set === 'wood') { m = new TT.Mesh(ballGeo(), ballMat(col)); m.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28); }   // every ball shows its own grain
    else if (set === 'pebble') { m = new TT.Mesh(pebbleGeo((Math.random() * 3) | 0), SETMAT.pebble(col)); m.rotation.y = Math.random() * 6.28; }
    else if (DISC(set)) { m = new TT.Mesh(discGeo(), SETMAT[set](col)); m.rotation.y = (Math.random() - .5) * .16; }
    else {
      m = new TT.Mesh(sphereGeo('ball2', 18, 11), SETMAT[set](col));
      if (set === 'gem' || set === 'ceramic') m.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
      else m.rotation.set((Math.random() - .5) * .5, Math.random() * 6.28, (Math.random() - .5) * .5);
    }
    m.scale.setScalar(r); m.castShadow = true; m.receiveShadow = true;
    g.add(m); g.userData = { col, r, ball: m, set, noRoll: set === 'pebble' || DISC(set) };
    return g;
  }

  X.MODELS.fanorona = function (live, rule, o = {}) {
    const g = board(rule || 'sivy', o.look), U = g.userData, set = o.set ? setOk(o.set) : null;
    if (set) { U.piece = (col, scale) => piece(col, scale, set); U._set = set; }
    if (live) return g;
    // a game in progress (9×5): White from the near side, Black from the far side, some balls already in the grooves
    const spec = ['.b.bbbbbb', 'bb..b.bbb', 'w.bw..w.b', 'ww.wwb.ww', 'wwww.wwww'];
    spec.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch === '.') return;
      const p = U.piece(ch === 'w' ? 1 : 2), [x, z] = U.pt(c, r); p.position.set(x, U.rest, z); g.add(p);
      const sh = X.contact(R * .95, .5); sh.position.set(x, U.top + .002, z); g.add(sh);
    }));
    const gs = .66, n = 22;
    for (let i = 0; i < 6; i++) { const p = U.piece(1, gs), [x, z] = U.groove.at(0, i, n); p.position.set(x, U.groove.y(gs), z); g.add(p); }
    for (let i = 0; i < 4; i++) { const p = U.piece(2, gs), [x, z] = U.groove.at(1, i, n); p.position.set(x, U.groove.y(gs), z); g.add(p); }
    g.scale.setScalar(.88);   // about the other boards' size on the chabudai
    return g;
  };
  X.fanorona = { board, piece, dims, R, TH, LOOKS, SETS, SET_OF, SPEC };
})();
