/* =====================================================================
   Alquerque (al-qirkat) on the 3D table — a Damascene inlaid board: the game came from the Arab world
   (named in the 10th-century Kitab al-Aghani) to Spain, so the board is made the way Damascus workshops
   make their game boards and boxes: dark walnut, a border of tessellated marquetry (bone, ebony and
   lemonwood triangles and a chequer of tiny diamonds between bone stringing), eight-pointed khatam stars
   of mother-of-pearl in the corners, a lighter field with a faint khatam rosette, the lines inlaid as
   mother-of-pearl strips edged in ebony and every point a brass stud; the captured pieces wait in two
   velvet-lined trays sunk into the board above and below the field.
   Pieces: brass discs engraved with an eight-pointed star, and bronze discs with a cobalt enamel face
   (cloisonné gold star) — the 2D page's brass / blue set.
   Six boards (Table3D.BOARDS.alquerque, key atlas-alquerque-board3) and six piece sets
   (Table3D.PIECES.alquerque, key atlas-alquerque-pc3; unset → the board's own set, SET_OF):
     damascus  — the Damascene board above (drawn on canvases at run time)      pieces brass
     cloister  — a limestone slab scratched in a cloister (merels, tally marks, a lead cramp)  bone
     alhambra  — cedar frame, zellige star-and-cross band, black-glazed lines    lustre
     triangles — a plaster slab with four pinwheels of rays (modern abstract)   mono
     astrolabe — a brass astrolabe plate (Toledo projection, silver inlay)       astro
     hardedge  — contemporary art: a hard-edge supergraphic over the slab and sides  deco (was shagreen → rhythm → ultra → overlap, 2026-12-11)
   The baked boards' tops come from alquerque/tools/gen_alq3d.py <look> (2048 + -h 1024 webp) and are
   read as KTX2 (alquerque/tools/bake_alq_ktx2.js → alquerque/img/k, ?noktx turns it off); on failure
   the WebP is used. Phones read the 1024 copies. Bump V / KV after regenerating.
   Registers into Table3D:
     Table3D.MODELS.alquerque(live, o)   board (+ a game in progress unless live), o.look
     Table3D.alquerque = { board(rule, look), piece(col, scale, set), dims, R, TH, LOOKS, SETS, SET_OF }
     userData (the same as atlas/models/fanorona.js, so the Fanorona page skin / table play drive it):
       { NC, NR, W, H, top, rest, R, pt(c, r) → [x, z], piece(col, scale) → Group { col, r, ball, noRoll },
         groove: { z: [far, near], L, y(s), at(side, i, n), step(n) } }
   Units: one step between points is 1.0; the board is 7 × 8 (points + 2 across, points + 3 deep).
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const SZ = v => Math.round(v * (X.texScale ? X.texScale() : 1));
  const LO = () => !!(X.coarse || X.lite);
  const NC = 5, NR = 5, W = NC + 2, H = NR + 3, TH = .5, TD = .15, RAD = .26;
  const R = .34, PH = .15;                                   // piece radius, thickness
  const GZ = H / 2 - 1.02, GW = .29, GL = 5.6, GR = .2;      // trays: axis, half width, length, corner round
  const FP = 2.52;                                          // the field panel's half size
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  const NZ = X.makeNoise ? X.makeNoise(931) : ((x, y) => .5 + .25 * Math.sin(x * 3.1 + y * 1.7));
  function phys(o) { const TT = T(), p = Object.assign({}, o); if (p.color !== undefined && typeof p.color !== 'number') p.color = lin(p.color); if (X.lite) { delete p.clearcoat; delete p.clearcoatRoughness; return new TT.MeshStandardMaterial(p); } return new TT[p.clearcoat !== undefined ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial'](p); }
  const diag = (c, r) => (c + r) % 2 === 0;   // the classic pattern: diagonals through the points where c + r is even

  /* ---------- the top: colour, height (→ normal map) and roughness / metalness, painted on three canvases ---------- */
  let TOP = null;
  function topTex() {
    if (TOP) return TOP;
    const TT = T(), ppu = SZ(LO() ? 110 : 160), Wp = Math.round(W * ppu), Hp = Math.round(H * ppu);
    const mk = () => { const c = document.createElement('canvas'); c.width = Wp; c.height = Hp; return c; };
    const cA = mk(), cH = mk(), cM = mk(), a = cA.getContext('2d'), h = cH.getContext('2d'), m = cM.getContext('2d');
    const X0 = x => (x + W / 2) * ppu, Z0 = z => (z + H / 2) * ppu, S = v => v * ppu;
    // three layers drawn together: colour, height (grey, 128 = the varnished surface), rough (G) / metal (B)
    const fillAll = (path, col, hv, rough, metal) => { a.fillStyle = col; path(a); a.fill(); h.fillStyle = `rgb(${hv},${hv},${hv})`; path(h); h.fill(); m.fillStyle = `rgb(255,${Math.round(rough * 255)},${Math.round(metal * 255)})`; path(m); m.fill(); };
    const rect = (x0, z0, x1, z1) => g => { g.beginPath(); g.rect(X0(x0), Z0(z0), S(x1 - x0), S(z1 - z0)); };
    const rrect = (x0, z0, x1, z1, r) => g => { g.beginPath(); const L = X0(x0), Tt = Z0(z0), Wd = S(x1 - x0), Hd = S(z1 - z0), rr = S(r); g.moveTo(L + rr, Tt); g.arcTo(L + Wd, Tt, L + Wd, Tt + Hd, rr); g.arcTo(L + Wd, Tt + Hd, L, Tt + Hd, rr); g.arcTo(L, Tt + Hd, L, Tt, rr); g.arcTo(L, Tt, L + Wd, Tt, rr); g.closePath(); };
    const poly = pts => g => { g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(X0(x), Z0(z)) : g.moveTo(X0(x), Z0(z))); g.closePath(); };
    const star8 = (cx, cz, r, rot = 0) => { const p = []; for (let k = 0; k < 16; k++) { const ang = rot + k * Math.PI / 8, rr = k % 2 ? r * .62 : r; p.push([cx + Math.cos(ang) * rr, cz + Math.sin(ang) * rr]); } return poly(p); };
    // real wood, at full resolution: edge-glued boards, each plain-sawn (wandering growth rings that rise into
    // cathedral arches, sharp latewood lines), fine fibres and open pores along the grain, the pores and latewood also in
    // the height (the varnish sinks into them) and the roughness. Grain along x.
    const ss = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
    const hsh = n => (((n * 2654435761) >>> 0) % 100000) / 100000;
    function woodRegion(x0, z0, x1, z1, P) {
      const px0 = Math.max(0, Math.floor(X0(x0))), pz0 = Math.max(0, Math.floor(Z0(z0))), px1 = Math.min(Wp, Math.ceil(X0(x1))), pz1 = Math.min(Hp, Math.ceil(Z0(z1))), w = px1 - px0, hgt = pz1 - pz0;
      const iA = a.getImageData(px0, pz0, w, hgt), iH = h.getImageData(px0, pz0, w, hgt), iM = m.getImageData(px0, pz0, w, hgt), dA = iA.data, dH = iH.data, dM = iM.data;
      const edges = [z0]; { let z = z0, k = 0; while (z < z1) { z += P.plank * (.75 + .5 * hsh(P.seed * 7 + k++)); edges.push(Math.min(z, z1)); } }
      for (let y = 0; y < hgt; y++) {
        const v = (pz0 + y + .5) / ppu - H / 2;
        let pk = 0; while (pk < edges.length - 2 && v > edges[pk + 1]) pk++;
        const sd = P.seed + pk * 13.7, tone = .92 + .16 * hsh(P.seed * 31 + pk), xc = x0 + (x1 - x0) * (.2 + .6 * hsh(P.seed * 5 + pk)), vv = v - edges[pk];
        const seam = Math.min(v - edges[pk], edges[pk + 1] - v) * ppu;   // px to the glue line
        for (let x = 0; x < w; x++) {
          const u = (px0 + x + .5) / ppu - W / 2;
          const warp = (NZ(u * .11 + sd, vv * .55 + sd, 3) - .5) * P.warp + (NZ(u * .7 + sd * 2, vv * 2.6, 2) - .5) * P.warp * .18;
          const arch = P.fig * Math.sqrt(Math.abs(u - xc) * 2.4 + .2);
          const t = (vv + warp * .25 + arch * .25) * P.period + NZ(u * .05, sd, 2) * .8, ri = Math.floor(t), f = t - ri;
          const inten = .35 + .65 * Math.pow(hsh(ri * 17 + pk * 101 + P.seed), 1.4), wid = .55 + .3 * hsh(ri * 7 + 3);
          const late = ss(wid, .94, f) * (1 - ss(.94, 1, f)) * inten;
          const fib = NZ(u * 1.4 + sd, vv * 75, 2), fib2 = NZ(u * .25 + sd, vv * 14, 2);
          const pr = NZ(u * 10 + sd * 3, vv * 170, 1), pore = Math.max(0, pr - .74) * 3.8 * P.pore;
          let k = Math.min(1, Math.max(0, .42 + (fib2 - .5) * .55 + (fib - .5) * .25 + (1 - inten) * .05));
          let r = P.light[0] + (P.dark[0] - P.light[0]) * k, g = P.light[1] + (P.dark[1] - P.light[1]) * k, b = P.light[2] + (P.dark[2] - P.light[2]) * k;
          const lt = Math.min(1, late * .85); r += (P.late[0] - r) * lt; g += (P.late[1] - g) * lt; b += (P.late[2] - b) * lt;
          const pd = Math.min(.6, pore); r *= (1 - pd) * tone; g *= (1 - pd) * tone; b *= (1 - pd * 1.05) * tone;
          const sm = seam < 1.2 ? .7 : 1; r *= sm; g *= sm; b *= sm;   // the glue line between two boards
          const i = (y * w + x) * 4;
          dA[i] = r; dA[i + 1] = g; dA[i + 2] = b; dA[i + 3] = 255;
          const hv = 128 - late * 16 - Math.min(1, pore) * 30 + (fib - .5) * 7 - (seam < 1.2 ? 18 : 0); dH[i] = dH[i + 1] = dH[i + 2] = hv; dH[i + 3] = 255;
          dM[i] = 255; dM[i + 1] = Math.min(255, (P.rough + pore * .3 + late * .04) * 255); dM[i + 2] = 0; dM[i + 3] = 255;
        }
      }
      a.putImageData(iA, px0, pz0); h.putImageData(iH, px0, pz0); m.putImageData(iM, px0, pz0);
    }
    // 1. walnut: the whole board (the border and the field are inlaid over it)
    woodRegion(-W / 2, -H / 2, W / 2, H / 2, { light: [124, 84, 54], dark: [82, 52, 31], late: [40, 23, 12], period: 4.2, warp: 1.6, fig: .9, plank: 2.1, pore: 1, rough: .36, seed: 11 });
    const BONE = '#ece2cc', EBONY = '#1e1510', LEMON = '#c99a55', PEARL = '#e9eee8';
    // 2. the marquetry border: bone stringing, a band of triangles, a chequer of tiny diamonds
    const e0 = .13, hw = W / 2, hh = H / 2;
    // (frame rings are drawn with the even-odd rule)
    const ringEO = (ins, wd, col, hv, rough = .4, metal = 0) => {
      const p = g => { g.beginPath(); g.rect(X0(-hw + ins), Z0(-hh + ins), S(W - 2 * ins), S(H - 2 * ins)); g.rect(X0(-hw + ins + wd), Z0(-hh + ins + wd), S(W - 2 * (ins + wd)), S(H - 2 * (ins + wd))); };
      a.fillStyle = col; p(a); a.fill('evenodd'); h.fillStyle = `rgb(${hv},${hv},${hv})`; p(h); h.fill('evenodd'); m.fillStyle = `rgb(255,${Math.round(rough * 255)},${Math.round(metal * 255)})`; p(m); m.fill('evenodd');
    };
    ringEO(e0, .022, BONE, 132); ringEO(e0 + .022, .012, EBONY, 120);
    // the triangle band: e0 + .05 … e0 + .25
    const tb0 = e0 + .05, tb1 = e0 + .25, tw = .2;
    const band = (along, fixed0, fixed1, horiz, len0, len1) => {
      const n = Math.round((len1 - len0) / tw), st = (len1 - len0) / n;
      for (let k = 0; k < n; k++) {
        const s0 = len0 + k * st, s1 = s0 + st, sm = (s0 + s1) / 2;
        const P = (s, f) => horiz ? [s, f] : [f, s];
        fillAll(poly([P(s0, fixed1), P(s1, fixed1), P(sm, fixed0)]), BONE, 133, .38);
        fillAll(poly([P(sm, fixed0), P(s1, fixed1), P(s1 + st / 2 > len1 ? s1 : s1 + st / 2, fixed0)]), k % 2 ? LEMON : EBONY, 131, .4);
      }
    };
    fillAll(rect(-hw + tb0, -hh + tb0, hw - tb0, -hh + tb1), EBONY, 128, .4); fillAll(rect(-hw + tb0, hh - tb1, hw - tb0, hh - tb0), EBONY, 128, .4);
    fillAll(rect(-hw + tb0, -hh + tb0, -hw + tb1, hh - tb0), EBONY, 128, .4); fillAll(rect(hw - tb1, -hh + tb0, hw - tb0, hh - tb0), EBONY, 128, .4);
    band(0, -hh + tb0, -hh + tb1, true, -hw + tb1, hw - tb1); band(0, hh - tb0, hh - tb1, true, -hw + tb1, hw - tb1);
    band(0, -hw + tb0, -hw + tb1, false, -hh + tb1, hh - tb1); band(0, hw - tb0, hw - tb1, false, -hh + tb1, hh - tb1);
    // the chequer of tiny diamonds: e0 + .28 … e0 + .38
    const cb0 = e0 + .285, cs = .1;
    ringEO(e0 + .265, .02, BONE, 132);
    ringEO(cb0, cs, '#3a2618', 128);   // the chequer's dark ground (a frame only: the walnut inside stays bare)
    {
      const dia = (cx, cz) => poly([[cx, cz - cs / 2], [cx + cs / 2, cz], [cx, cz + cs / 2], [cx - cs / 2, cz]]);
      const c = -hh + cb0 + cs / 2, c2 = hh - cb0 - cs / 2, cx1 = -hw + cb0 + cs / 2, cx2 = hw - cb0 - cs / 2;
      for (let x = -hw + cb0 + cs / 2; x <= hw - cb0 - cs / 2 + 1e-6; x += cs) { fillAll(dia(x, c), BONE, 132, .38); fillAll(dia(x, c2), BONE, 132, .38); }
      for (let z = -hh + cb0 + cs * 1.5; z <= hh - cb0 - cs * 1.5 + 1e-6; z += cs) { fillAll(dia(cx1, z), BONE, 132, .38); fillAll(dia(cx2, z), BONE, 132, .38); }
    }
    ringEO(cb0 + cs, .02, BONE, 132); ringEO(cb0 + cs + .02, .012, EBONY, 120);
    // corner khatam stars in mother-of-pearl
    const pearlFill = (g, cx, cz, r) => { const gr = g.createLinearGradient(X0(cx - r), Z0(cz - r), X0(cx + r), Z0(cz + r)); gr.addColorStop(0, '#f4e9ef'); gr.addColorStop(.35, '#e2f0ea'); gr.addColorStop(.65, '#eaf0fa'); gr.addColorStop(1, '#f6efe0'); return gr; };
    const cornerS = (cx, cz) => {
      const r = .2; fillAll(star8(cx, cz, r + .03, Math.PI / 8), EBONY, 124, .4);
      a.fillStyle = pearlFill(a, cx, cz, r); star8(cx, cz, r, Math.PI / 8)(a); a.fill(); h.fillStyle = 'rgb(136,136,136)'; star8(cx, cz, r, Math.PI / 8)(h); h.fill(); m.fillStyle = `rgb(255,${Math.round(.22 * 255)},0)`; star8(cx, cz, r, Math.PI / 8)(m); m.fill();
      fillAll(star8(cx, cz, .065, Math.PI / 8), '#c8a04a', 140, .3, .9);
    };
    const co = e0 + .15; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => cornerS(sx * (hw - co), sz * (hh - co)));
    // 3. the trays' bone stringing (the trays themselves are cut out of the slab)
    [-GZ, GZ].forEach(z => { fillAll(rrect(-GL / 2 - .07, z - GW - .07, GL / 2 + .07, z + GW + .07, GR + .07), BONE, 131, .38); fillAll(rrect(-GL / 2 - .045, z - GW - .045, GL / 2 + .045, z + GW + .045, GR + .045), EBONY, 126, .4); });
    // 4. the field: a lighter lemonwood panel in ebony / bone stringing, a faint khatam rosette
    fillAll(rect(-FP - .07, -FP - .07, FP + .07, FP + .07), BONE, 132, .38);
    fillAll(rect(-FP - .045, -FP - .045, FP + .045, FP + .045), EBONY, 126, .4);
    woodRegion(-FP, -FP, FP, FP, { light: [214, 172, 112], dark: [184, 138, 84], late: [128, 86, 46], period: 6.5, warp: 1.2, fig: .55, plank: 1.7, pore: .55, rough: .34, seed: 47 });
    // the rosette under the lines: a large eight-pointed star and four small ones, in pale bone / walnut lines
    a.save(); a.globalAlpha = .34; a.lineWidth = S(.025); a.strokeStyle = '#5a3a20';
    [[0, 0, 1.75], [-1, -1, .48], [1, -1, .48], [1, 1, .48], [-1, 1, .48]].forEach(([cx, cz, r]) => { star8(cx, cz, r, Math.PI / 8)(a); a.stroke(); star8(cx, cz, r * .78, Math.PI / 8)(a); a.stroke(); });
    a.globalAlpha = .18; a.fillStyle = '#fff6e4'; star8(0, 0, 1.75, Math.PI / 8)(a); a.fill(); a.restore();
    // 5. the lines: mother-of-pearl strips edged in ebony
    const lines = [];
    for (let r = 0; r < NR; r++) lines.push([[0, r], [NC - 1, r]]);
    for (let c = 0; c < NC; c++) lines.push([[c, 0], [c, NR - 1]]);
    for (let c = 0; c < NC - 1; c++) for (let r = 0; r < NR - 1; r++) lines.push(diag(c, r) ? [[c, r], [c + 1, r + 1]] : [[c + 1, r], [c, r + 1]]);
    const P = (c, r) => [c - (NC - 1) / 2, r - (NR - 1) / 2];
    const strokeAll = (wd, col, hv, rough, metal, cap = 'round') => {
      [[a, col], [h, `rgb(${hv},${hv},${hv})`], [m, `rgb(255,${Math.round(rough * 255)},${Math.round(metal * 255)})`]].forEach(([g, s]) => {
        g.lineCap = cap; g.lineWidth = S(wd); g.beginPath();
        lines.forEach(([p0, p1]) => { const [x0, z0] = P(...p0), [x1, z1] = P(...p1); g.moveTo(X0(x0), Z0(z0)); g.lineTo(X0(x1), Z0(z1)); });
        g.strokeStyle = typeof s === 'function' ? s(g) : s; g.stroke();
      });
    };
    strokeAll(.1, EBONY, 120, .4, 0);
    strokeAll(.064, g => { const gr = g.createLinearGradient(0, 0, Wp, Hp); ['#f3e7ee', '#e0efe8', '#e8eefa', '#f5eedf', '#e6f1ec', '#f1e6f0'].forEach((cc, i, arr) => gr.addColorStop(i / (arr.length - 1), cc)); return gr; }, 140, .2, 0);
    // a little shimmer: the pearl strips are cut from several shells (small tone changes along them)
    a.save(); a.globalAlpha = .22; a.lineWidth = S(.05); a.lineCap = 'butt';
    lines.forEach(([p0, p1]) => { const [x0, z0] = P(...p0), [x1, z1] = P(...p1), n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .18); for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n; a.strokeStyle = ['#d8c8e8', '#c8e6d8', '#f8f0d8', '#d0dcf4'][(k * 7 + Math.round(x0 * 3 + z0 * 5)) & 3]; a.beginPath(); a.moveTo(X0(x0 + (x1 - x0) * t0), Z0(z0 + (z1 - z0) * t0)); a.lineTo(X0(x0 + (x1 - x0) * t1), Z0(z0 + (z1 - z0) * t1)); a.stroke(); } });
    a.restore();
    // 6. the points: brass studs (domed: the height map rises to their centre)
    for (let c = 0; c < NC; c++) for (let r = 0; r < NR; r++) {
      const [x, z] = P(c, r), big = c === 2 && r === 2, rr = big ? .13 : .105;
      a.fillStyle = EBONY; a.beginPath(); a.arc(X0(x), Z0(z), S(rr + .025), 0, Math.PI * 2); a.fill();
      const gr = a.createRadialGradient(X0(x - rr * .35), Z0(z - rr * .35), S(rr * .1), X0(x), Z0(z), S(rr)); gr.addColorStop(0, '#fff1b8'); gr.addColorStop(.5, '#d8a944'); gr.addColorStop(1, '#8a6020');
      a.fillStyle = gr; a.beginPath(); a.arc(X0(x), Z0(z), S(rr), 0, Math.PI * 2); a.fill();
      const hg = h.createRadialGradient(X0(x), Z0(z), 0, X0(x), Z0(z), S(rr)); hg.addColorStop(0, 'rgb(190,190,190)'); hg.addColorStop(1, 'rgb(140,140,140)');
      h.fillStyle = hg; h.beginPath(); h.arc(X0(x), Z0(z), S(rr), 0, Math.PI * 2); h.fill();
      m.fillStyle = `rgb(255,${Math.round(.28 * 255)},${Math.round(.95 * 255)})`; m.beginPath(); m.arc(X0(x), Z0(z), S(rr), 0, Math.PI * 2); m.fill();
      if (big) { a.strokeStyle = '#6a4818'; a.lineWidth = S(.012); star8(x, z, rr * .8, Math.PI / 8)(a); a.stroke(); }
    }
    // the height field → a normal map (joints between the inlay pieces read as fine dark seams in the varnish)
    const hd = h.getImageData(0, 0, Wp, Hp).data, nC = mk(), ng = nC.getContext('2d'), out = ng.createImageData(Wp, Hp), o = out.data, k = 2.2;
    const H0 = (x, y) => hd[((Math.min(Hp - 1, Math.max(0, y)) * Wp) + Math.min(Wp - 1, Math.max(0, x))) * 4] / 255;
    for (let y = 0; y < Hp; y++) for (let x = 0; x < Wp; x++) {
      const dx = (H0(x + 1, y) - H0(x - 1, y)) * k, dy = (H0(x, y + 1) - H0(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * Wp + x) * 4;
      o[i] = (-dx / l * .5 + .5) * 255; o[i + 1] = (dy / l * .5 + .5) * 255; o[i + 2] = (1 / l * .5 + .5) * 255; o[i + 3] = 255;
    }
    ng.putImageData(out, 0, 0);
    const map = new TT.CanvasTexture(cA); map.encoding = TT.sRGBEncoding; map.anisotropy = 8;
    const nm = new TT.CanvasTexture(nC); nm.anisotropy = 4;
    const rm = new TT.CanvasTexture(cM);
    return (TOP = { map, nm, rm });
  }
  function sideTex() {
    return X.canvasTex('alqSide', SZ(1024), SZ(96), (g, Wd, Hd) => {
      const img = g.createImageData(Wd, Hd), d = img.data;
      for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++) {
        const u = x / Wd, v = y / Hd, w = NZ(u * 8, v * 2, 3) * 1.6, ring = Math.pow(.5 + .5 * Math.sin((v * 3 + w) * Math.PI * 2), 3), f = NZ(u * 160, v * 6, 2);
        const kk = Math.min(1, Math.max(0, .3 + .5 * ring + .3 * (f - .5))), i = (y * Wd + x) * 4; d[i] = 86 - 40 * kk; d[i + 1] = 56 - 28 * kk; d[i + 2] = 36 - 18 * kk; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      g.fillStyle = '#ece2cc'; g.fillRect(0, Hd * .1, Wd, Math.max(1, Hd * .03));   // a bone line round the top of the edge
    });
  }
  function velvetTex() {
    return X.canvasTex('alqVelvet', SZ(512), SZ(64), (g, Wd, Hd) => {
      const img = g.createImageData(Wd, Hd), d = img.data;
      for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++) { const n = NZ(x * .08, y * .3, 3), f = NZ(x * .9, y * .9, 1), kk = .55 + .3 * n + .15 * f, i = (y * Wd + x) * 4; d[i] = 120 * kk; d[i + 1] = 14 * kk; d[i + 2] = 28 * kk; d[i + 3] = 255; }
      g.putImageData(img, 0, 0);
    });
  }

  /* ---------- the slab: a walnut base, the inlaid top with the two trays cut out of it ---------- */
  function rr(sh, x0, y0, x1, y1, r, hole) {
    const p = hole ? new (T().Path)() : sh;
    p.moveTo(x0 + r, y0); p.lineTo(x1 - r, y0); p.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false); p.lineTo(x1, y1 - r); p.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
    p.lineTo(x0 + r, y1); p.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false); p.lineTo(x0, y0 + r); p.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
    return p;
  }
  // points of a closed path without doubled points (a doubled point broke the bevel of the card tables' rails)
  const clean = p => { const out = []; for (const q of p.getPoints(LO() ? 6 : 12)) { const l = out[out.length - 1]; if (!l || Math.hypot(q.x - l.x, q.y - l.y) > 1e-4) out.push(q); } if (out.length > 2 && out[0].distanceTo(out[out.length - 1]) < 1e-4) out.pop(); return out; };
  let GEO = null;
  function slabGeos() {
    if (GEO) return GEO;
    const TT = T(), bv = .05, cs = LO() ? 4 : 8;
    const outer = () => new TT.Shape(clean(rr(new TT.Shape(), -W / 2, -H / 2, W / 2, H / 2, RAD)));
    const fit = (g, depth, y0) => { g.rotateX(-Math.PI / 2); g.translate(0, y0 + bv, 0); const k = (W - .004) / (W + 2 * (bv - .004)), kz = (H - .004) / (H + 2 * (bv - .004)); g.scale(k, 1, kz); };
    // the base (under the trays' floor)
    const base = new TT.ExtrudeGeometry(outer(), { depth: TH - TD - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv - .004, bevelSegments: LO() ? 2 : 3, curveSegments: cs });
    fit(base, 0, 0);
    // the top layer: the same outline with the two trays as holes (shape y = −z)
    const sh = outer();
    [-GZ, GZ].forEach(z => sh.holes.push(new TT.Path(clean(rr(null, -GL / 2, -z - GW, GL / 2, -z + GW, GR, true)))));
    const top = new TT.ExtrudeGeometry(sh, { depth: TD - bv, bevelEnabled: true, bevelThickness: bv * .6, bevelSize: bv * .6 - .004, bevelSegments: LO() ? 2 : 3, curveSegments: cs });
    top.rotateX(-Math.PI / 2); top.translate(0, TH - TD + bv * .6 - .0, 0);
    { const k = (W - .004) / (W + 2 * (bv * .6 - .004)), kz = (H - .004) / (H + 2 * (bv * .6 - .004)); top.scale(k, 1, kz); }
    // UVs: the top faces from the plan, the edges round the board
    [base, top].forEach(g => {
      const P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv;
      for (let i = 0; i < UV.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), nz = N.getZ(i);
        if (Math.abs(N.getY(i)) > .7) UV.setXY(i, x / W + .5, .5 - z / H);
        else UV.setXY(i, (Math.abs(nx) > Math.abs(nz) ? z + (nx > 0 ? W : 3 * W) : x + (nz > 0 ? 0 : 2 * W)) / (W * 1.6), y / TH);
      }
    });
    base.computeBoundingSphere(); top.computeBoundingSphere();
    return (GEO = { base, top });
  }
  function boardDam() {
    const TT = T(), g = new TT.Group(), tx = topTex(), G = slabGeos();
    const topM = mat('top', () => phys({ map: tx.map, normalMap: tx.nm, normalScale: new TT.Vector2(1, 1), roughnessMap: tx.rm, metalnessMap: tx.rm, roughness: 1, metalness: 1, color: 0xffffff, clearcoat: .45, clearcoatRoughness: .2, envMapIntensity: 1.05 }));
    const sideM = mat('side', () => { const m = phys({ map: sideTex(), roughness: .35, metalness: 0, clearcoat: .5, clearcoatRoughness: .18, color: 0xffffff, envMapIntensity: .9 }); m.side = TT.DoubleSide; return m; });
    const baseTop = mat('baseTop', () => phys({ color: '#3a2416', roughness: .6 }));
    const base = new TT.Mesh(G.base, [baseTop, sideM]), top = new TT.Mesh(G.top, [topM, sideM]);
    base.castShadow = base.receiveShadow = top.castShadow = top.receiveShadow = true; g.add(base, top);
    // the trays' velvet floors
    const vel = mat('velvet', () => phys({ map: velvetTex(), roughness: .95, metalness: 0, color: 0xffffff, envMapIntensity: .3 }));
    [-GZ, GZ].forEach(z => { const p = new TT.Mesh(new TT.PlaneGeometry(GL - .06, 2 * GW - .06), vel); p.rotation.x = -Math.PI / 2; p.position.set(0, TH - TD + .003, z); p.receiveShadow = true; g.add(p); });
    const ox = (NC - 1) / 2, oz = (NR - 1) / 2, floor = TH - TD + .004;
    g.userData = {
      NC, NR, W, H, top: TH, rest: TH + PH / 2, R,
      pt: (c, r) => [c - ox, r - oz],
      look: 'damascus', piece: null,
      groove: {
        z: [-GZ, GZ], L: GL,
        y: s => floor + PH * s / 2,
        at: (side, i, n) => { const s = Math.min(.46, (GL - .1) / Math.max(1, n)); return [-GL / 2 + .05 + s * (i + .5), side ? GZ : -GZ]; },
        step: n => Math.min(.46, (GL - .1) / Math.max(1, n)),
      },
    };
    return g;
  }

  /* ---------- the pieces: brass discs, and bronze discs with a cobalt enamel face ---------- */
  const geos = {};
  function discGeo() {   // unit radius (scaled by the piece's radius), centred on its middle
    const key = LO() ? 'lo' : 'hi'; if (geos[key]) return geos[key];
    const TT = T(), hU = PH / R, p = [[0, -hU / 2], [.9, -hU / 2], [.97, -hU / 2 + .05], [1, -hU / 2 + .14], [1, hU / 2 - .16]];
    const st = LO() ? 3 : 4; for (let i = 1; i <= st; i++) { const t = i / st * Math.PI / 2; p.push([.9 + Math.cos(t) * .1, hU / 2 - .16 + Math.sin(t) * .14]); }
    p.push([.88, hU / 2 - .02], [.84, hU / 2 - .05], [.78, hU / 2 - .02], [0, hU / 2 - .02]);
    const g = new TT.LatheGeometry((X.lp || (a => a))(p, .004).map(([a, b]) => new TT.Vector2(a, b)), LO() ? 20 : 28); if (X.share) X.share(g); return (geos[key] = g);
  }
  function faceGeo() { const key = 'f' + (LO() ? 'lo' : 'hi'); if (geos[key]) return geos[key]; const g = new (T().CircleGeometry)(.78, LO() ? 28 : 44); g.rotateX(-Math.PI / 2); g.translate(0, PH / R / 2 - .006, 0); if (X.share) X.share(g); return (geos[key] = g); }
  // the face: an eight-pointed star in a ring of small lobes — engraved in brass / gold cloisonné wires in cobalt enamel
  function faceTex(col) {
    return X.canvasTex('alqFace' + col, SZ(512), SZ(512), (g, Wd) => {
      const c = Wd / 2, r = Wd / 2;
      const ground = g.createRadialGradient(c * .8, c * .75, 0, c, c, r);
      if (col === 1) { ground.addColorStop(0, '#f4d987'); ground.addColorStop(.6, '#d4a744'); ground.addColorStop(1, '#a87a28'); }
      else { ground.addColorStop(0, '#2a58d0'); ground.addColorStop(.6, '#163a9c'); ground.addColorStop(1, '#0d2470'); }
      g.fillStyle = ground; g.fillRect(0, 0, Wd, Wd);
      const ink = col === 1 ? 'rgba(96,62,14,.85)' : '#e8c25a', w = Wd * (col === 1 ? .012 : .016);
      g.strokeStyle = ink; g.lineWidth = w; g.lineJoin = 'round';
      const star = (rad, rot) => { g.beginPath(); for (let k = 0; k < 16; k++) { const a = rot + k * Math.PI / 8, rr2 = k % 2 ? rad * .62 : rad; const x = c + Math.cos(a) * rr2, y = c + Math.sin(a) * rr2; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.stroke(); };
      star(r * .62, Math.PI / 8); star(r * .38, Math.PI / 8);
      g.beginPath(); g.arc(c, c, r * .14, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(c, c, r * .86, 0, Math.PI * 2); g.stroke();
      for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; g.beginPath(); g.arc(c + Math.cos(a) * r * .76, c + Math.sin(a) * r * .76, r * .05, 0, Math.PI * 2); g.stroke(); }
      if (col === 2) { g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(c * .78, c * .7, r * .35, r * .18, -.6, 0, Math.PI * 2); g.fill(); }   // the glaze's soft highlight
    });
  }
  function pieceMats(col) {
    const body = mat('pb' + col, () => phys(col === 1 ? { color: '#d6aa48', metalness: .85, roughness: .34, envMapIntensity: 1.25 } : { color: '#5a4220', metalness: .9, roughness: .38, envMapIntensity: 1.1 }));
    const face = mat('pf' + col, () => phys(col === 1 ? { map: faceTex(1), color: 0xffffff, metalness: .85, roughness: .3, envMapIntensity: 1.25 } : { map: faceTex(2), color: 0xffffff, metalness: 0, roughness: .2, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .9 }));
    face.polygonOffset = true; face.polygonOffsetFactor = -2; face.polygonOffsetUnits = -6;   // (drawn in front of the disc's top: no flicker from afar)
    return { body, face };
  }
  // the first set (brass and cobalt enamel): the meshes of one piece, at unit radius
  function brassSet(col) {
    const TT = T(), M = pieceMats(col);
    const body = new TT.Mesh(discGeo(), M.body);
    const face = new TT.Mesh(faceGeo(), M.face); face.rotation.y = Math.random() * 6.28;
    return [body, face];
  }

  /* =====================================================================
     Six boards and six sets of pieces (2026-12-11; Table3D.BOARDS.alquerque / PIECES.alquerque — 'atlas-alquerque-board3' / -pc3)
     The new boards' tops are baked whole (alquerque/tools/gen_alq3d.py → alquerque/img/3d-<look>-c|n|r(-h).webp, GPU-compressed
     copies alquerque/img/k/<look>-c|n|r(-h).ktx2 by alquerque/tools/bake_alq_ktx2.js; the sides 3d-<look>-s|sn|sr): every board
     keeps the slab of the first one (7 × 8, the two trays at ±GZ) so the full page's frame and the grooves stay as they are.
     ===================================================================== */
  const LOOKS = ['damascus', 'cloister', 'alhambra', 'triangles', 'astrolabe', 'hardedge'];
  const SETS = ['brass', 'bone', 'lustre', 'mono', 'astro', 'deco'];
  const SET_OF = { damascus: 'brass', cloister: 'bone', alhambra: 'lustre', triangles: 'mono', astrolabe: 'astro', hardedge: 'deco' };
  const lookOk = k => LOOKS.includes(k = k === 'shagreen' || k === 'rhythm' || k === 'ultra' || k === 'overlap' ? 'hardedge' : k) ? k : 'damascus', setOk = k => SETS.includes(k) ? k : 'brass';
  const curLook = () => { try { const B = X.BOARDS && X.BOARDS.alquerque; if (B) return lookOk(B.get()); } catch (e) {} return 'damascus'; };
  const curSet = look => { try { const P = X.PIECES && X.PIECES.alquerque; if (P) return setOk(P.get()); } catch (e) {} return SET_OF[look || curLook()] || 'brass'; };
  const IMG = (() => { try { const s = document.currentScript && document.currentScript.src; if (s) return new URL('../../alquerque/img/', s).href; } catch (e) {} return '../alquerque/img/'; })();
  const V = 1, KV = 1;   // the pictures' versions: the WebP (top, sides) and the KTX2 copies
  // TH: the slab; bv: its edge's bevel; rad: its corners; top / side: the material (ns: normal strength, cc / ccr: clearcoat, env);
  // base: the lower part's sides in their own picture (-b) — else the same as the top's; plinth: a recessed foot
  const SPEC = {
    cloister: { TH: .56, bv: .075, rad: .3, top: { ns: 1, env: .55 }, side: { env: .55 } },
    alhambra: { TH: .5, bv: .045, rad: .2, top: { ns: .9, env: 1.05 }, side: { env: .8, cc: .35, ccr: .25 }, wall: { color: '#1d5a3c', rough: .14, env: 1 } },
    triangles: { TH: .36, bv: .022, rad: .06, top: { ns: .8, env: .7 }, side: { env: .7 }, wall: { color: '#1e1d1c', rough: .95, env: .4 }, plinth: { h: .14, inset: .3, color: '#151515', rough: .55 } },
    astrolabe: { TH: .46, bv: .03, rad: .16, top: { ns: .8, env: 1.2 }, side: { env: 1.15 }, base: { env: .8, cc: .6, ccr: .2 }, TD: .12 },
    hardedge: { TH: .44, bv: .03, rad: .1, top: { ns: .6, env: .9, cc: .7, ccr: .08 }, side: { env: .9, cc: .7, ccr: .08 }, wall: { color: '#1b1a19', rough: .9, env: .35 } },
  };
  const geosL = {}, gk = k => k + (LO() ? '-lo' : '');
  function smoothN(g, cosMin) {   // (shared vertices of the bevel: smooth normals across faces within cosMin)
    const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3, map = new Map(), key = i => Math.round(P[i * 3] * 2e3) + ',' + Math.round(P[i * 3 + 1] * 2e3) + ',' + Math.round(P[i * 3 + 2] * 2e3);
    for (let i = 0; i < n; i++) { const k = key(i); let a = map.get(k); if (!a) map.set(k, a = []); a.push(i); }
    const out = new Float32Array(N.length);
    for (let i = 0; i < n; i++) {
      const a = map.get(key(i)), nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2]; let sx = 0, sy = 0, sz = 0;
      for (const j of a) { const mx = N[j * 3], my = N[j * 3 + 1], mz = N[j * 3 + 2]; if (mx * nx + my * ny + mz * nz >= cosMin) { sx += mx; sy += my; sz += mz; } }
      const l = Math.hypot(sx, sy, sz) || 1; out[i * 3] = sx / l; out[i * 3 + 1] = sy / l; out[i * 3 + 2] = sz / l;
    }
    N.set(out); g.attributes.normal.needsUpdate = true;
  }
  // an extruded layer split into its top (the flat face and the upper part of its bevel: the plan's picture) and its sides
  function splitLayer(ex, y0, y1) {
    const TT = T(), g = ex.index ? ex.toNonIndexed() : ex; g.computeVertexNormals(); smoothN(g, .5);
    const P = g.attributes.position, N = g.attributes.normal, nt = P.count / 3, top = [], side = [], wall = [];
    for (let t = 0; t < nt; t++) {   // (the faces underneath are never seen: left out)
      let ny = 0, yy = 0, ax = 0, az = 0; for (let j = 0; j < 3; j++) { ny += N.getY(t * 3 + j); yy += P.getY(t * 3 + j); ax += Math.abs(P.getX(t * 3 + j)); az += Math.abs(P.getZ(t * 3 + j)); }
      ny /= 3; yy /= 3; ax /= 3; az /= 3;
      if (ny > .5 && yy > (y0 + y1) / 2) top.push(t); else if (ny < -.5) continue; else (ax < W / 2 - .3 && az < H / 2 - .3 ? wall : side).push(t);
    }
    const build = (tris, uvf) => {
      const gg = new TT.BufferGeometry(), p = new Float32Array(tris.length * 9), nn = new Float32Array(tris.length * 9), uv = new Float32Array(tris.length * 6);
      tris.forEach((t, i) => { for (let j = 0; j < 3; j++) { const s = t * 3 + j, o = i * 3 + j; p.set([P.getX(s), P.getY(s), P.getZ(s)], o * 3); nn.set([N.getX(s), N.getY(s), N.getZ(s)], o * 3); const [u, v] = uvf(P.getX(s), P.getY(s), P.getZ(s), N.getX(s), N.getZ(s)); uv[o * 2] = u; uv[o * 2 + 1] = v; } });
      gg.setAttribute('position', new TT.BufferAttribute(p, 3)); gg.setAttribute('normal', new TT.BufferAttribute(nn, 3)); gg.setAttribute('uv', new TT.BufferAttribute(uv, 2));
      gg.computeBoundingSphere(); if (X.share) X.share(gg); return gg;
    };
    const per = 2 * (W + H);
    const topG = build(top, (x, y, z) => [x / W + .5, .5 - z / H]);
    // the sides: u round the slab (one turn = the picture three times), v up; a tray's walls from their own positions
    const sideG = build(side, (x, y, z, nx, nz) => {
      const along = Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? W + (z + H / 2) : 2 * W + H + (H / 2 - z)) : (nz > 0 ? (W / 2 - x) + W + H : x + W / 2);
      return [along / per * 3, (y - y0) / (y1 - y0)];
    });
    const wallG = wall.length ? build(wall, (x, y, z, nx) => [(x + (Math.abs(nx) > .5 ? z : 0)) / per * 3 + .4, (y - y0) / (y1 - y0)]) : null;   // the trays' walls
    if (g !== ex) g.dispose(); ex.dispose();
    return { topG, sideG, wallG };
  }
  function slabOf(look) {
    const key = gk('slab-' + look); if (geosL[key]) return geosL[key];
    const TT = T(), P = SPEC[look], TH2 = P.TH, TD2 = P.TD || TD, bv = P.bv, rad = P.rad, cs = LO() ? 4 : 8;
    const outer = () => new TT.Shape(clean(rr(new TT.Shape(), -W / 2, -H / 2, W / 2, H / 2, rad)));
    const fitK = (g, b) => { const k = (W - .004) / (W + 2 * (b - .004)), kz = (H - .004) / (H + 2 * (b - .004)); g.scale(k, 1, kz); };
    // the base (under the trays' floor) and the top layer with the trays cut through it
    const base = new TT.ExtrudeGeometry(outer(), { depth: TH2 - TD2 - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv - .004, bevelSegments: LO() ? 2 : 4, curveSegments: cs });
    base.rotateX(-Math.PI / 2); base.translate(0, bv, 0); fitK(base, bv);
    const sh = outer();
    [-GZ, GZ].forEach(z => sh.holes.push(new TT.Path(clean(rr(null, -GL / 2, -z - GW, GL / 2, -z + GW, GR, true)))));
    const b2 = Math.min(bv, TD2 * .45);
    const top = new TT.ExtrudeGeometry(sh, { depth: TD2 - 2 * b2, bevelEnabled: true, bevelThickness: b2, bevelSize: b2 - .004, bevelSegments: LO() ? 2 : 4, curveSegments: cs });
    top.rotateX(-Math.PI / 2); top.translate(0, TH2 - TD2 + b2, 0); fitK(top, b2);
    const B = splitLayer(base, 0, TH2 - TD2), U2 = splitLayer(top, TH2 - TD2, TH2);
    // the trays' floors: the plan's picture again (the lining is painted there)
    const fl = new TT.ShapeGeometry([-GZ, GZ].map(z => new TT.Shape(clean(rr(new TT.Shape(), -GL / 2, -z - GW, GL / 2, -z + GW, GR)))), cs);
    fl.rotateX(-Math.PI / 2); fl.translate(0, TH2 - TD2 + .003, 0);
    { const Pp = fl.attributes.position, uv = fl.attributes.uv; for (let i = 0; i < Pp.count; i++) uv.setXY(i, Pp.getX(i) / W + .5, .5 - Pp.getZ(i) / H); }
    if (X.share) X.share(fl);
    return (geosL[key] = { baseSide: B.sideG, topTop: U2.topG, topSide: U2.sideG, wall: U2.wallG, floor: fl, TH: TH2, TD: TD2 });
  }
  function texOf(url, srgb) {
    const TT = T(), t = new TT.TextureLoader().load(url, () => { if (X.kick) X.kick(400); });
    if (srgb) t.encoding = TT.sRGBEncoding; t.anisotropy = 8; return t;
  }
  function topMat(look) {
    return mat('top-' + look, () => {
      const TT = T(), P = SPEC[look].top, h = LO() ? '-h' : '';
      const flat = ['#a08060', '#8080ff', '#ffb300'].map((f, i) => { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = f; g.fillRect(0, 0, 4, 4); const t = new TT.CanvasTexture(c); if (!i) t.encoding = TT.sRGBEncoding; return t; });
      const M = phys(Object.assign({ map: flat[0], normalMap: flat[1], normalScale: new TT.Vector2(P.ns, P.ns), roughnessMap: flat[2], metalnessMap: flat[2], roughness: 1, metalness: 1, color: 0xffffff, envMapIntensity: P.env },
        P.cc ? { clearcoat: P.cc, clearcoatRoughness: P.ccr } : {}));
      const use = t => { M.map = t[0]; M.normalMap = t[1]; M.roughnessMap = M.metalnessMap = t[2]; M.needsUpdate = true; if (X.kick) X.kick(400); };
      const webp = () => use(['c', 'n', 'r'].map((k, i) => texOf(IMG + `3d-${look}-${k}${h}.webp?v=${V}`, !i)));
      if (X.ktx2 && !/[?&]noktx\b/.test(location.search)) Promise.all(['c', 'n', 'r'].map(k => X.ktx2(IMG + `k/${look}-${k}${h}.ktx2?v=${KV}`))).then(kt => {
        if (kt.every(Boolean)) { kt.forEach(t => { t.anisotropy = 8; }); use(kt); return; }
        kt.forEach(t => t && t.dispose()); webp();
      });
      else webp();
      return M;
    });
  }
  function sideMat(look, k) {   // k: 's' the top layer's sides (and all of them where the board has no -b), 'b' the base's
    return mat('side-' + look + k, () => {
      const TT = T(), P = (k === 'b' ? SPEC[look].base : null) || SPEC[look].side;
      const ld = (q, srgb) => { const t = texOf(IMG + `3d-${look}-${k}${q}.webp?v=${V}`, srgb); t.wrapS = TT.RepeatWrapping; t.anisotropy = 4; return t; };
      return phys(Object.assign({ map: ld('', true), normalMap: ld('n'), roughnessMap: ld('r'), metalnessMap: ld('r'), roughness: 1, metalness: 1, color: 0xffffff, envMapIntensity: P.env || 1 },
        P.cc ? { clearcoat: P.cc, clearcoatRoughness: P.ccr } : {}));
    });
  }
  function boardBaked(look) {
    const TT = T(), P = SPEC[look], g = new TT.Group(), G = slabOf(look), lift = P.plinth ? P.plinth.h : 0;
    const tm = topMat(look), sm = sideMat(look, 's'), bm = P.base ? sideMat(look, 'b') : sm;
    const wm = P.wall ? mat('wall-' + look, () => phys(Object.assign({ color: P.wall.color, roughness: P.wall.rough, metalness: P.wall.metal || 0, envMapIntensity: P.wall.env || 1 }, P.wall.cc ? { clearcoat: P.wall.cc, clearcoatRoughness: .08 } : {}))) : sm;
    const parts = [new TT.Mesh(G.topTop, tm), new TT.Mesh(G.topSide, sm), new TT.Mesh(G.baseSide, bm), new TT.Mesh(G.floor, tm)];
    if (G.wall) parts.push(new TT.Mesh(G.wall, wm));
    parts.forEach(m => { m.castShadow = m.receiveShadow = true; m.position.y = lift; g.add(m); });
    parts[3].castShadow = false;
    if (P.plinth) {   // a recessed black foot: the slab seems to float on its shadow
      const q = P.plinth, key = gk('plinth-' + look);
      const pg = geosL[key] || (geosL[key] = (() => { const e = new TT.ExtrudeGeometry(new TT.Shape(clean(rr(new TT.Shape(), -W / 2 + q.inset, -H / 2 + q.inset, W / 2 - q.inset, H / 2 - q.inset, .05))), { depth: q.h - .02, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2, curveSegments: 4 }); e.rotateX(-Math.PI / 2); e.translate(0, .01, 0); if (X.share) X.share(e); return e; })());
      const pl = new TT.Mesh(pg, mat('plinth-' + look, () => phys({ color: q.color, roughness: q.rough, metalness: 0, envMapIntensity: .8 }))); pl.castShadow = pl.receiveShadow = true; g.add(pl);
    }
    const top = lift + G.TH, floor = lift + G.TH - G.TD + .004, ox = (NC - 1) / 2, oz = (NR - 1) / 2;
    g.userData = {
      NC, NR, W, H, top, rest: top + PH / 2, R, look, piece: null,
      pt: (c, r) => [c - ox, r - oz],
      groove: {
        z: [-GZ, GZ], L: GL,
        y: s => floor + PH * s / 2,
        at: (side, i, n) => { const s = Math.min(.46, (GL - .1) / Math.max(1, n)); return [-GL / 2 + .05 + s * (i + .5), side ? GZ : -GZ]; },
        step: n => Math.min(.46, (GL - .1) / Math.max(1, n)),
      },
    };
    return g;
  }
  function board(rule, look) {
    look = look ? lookOk(look) : curLook();
    const g = look === 'damascus' || !SPEC[look] ? boardDam() : boardBaked(look), U = g.userData;
    U.piece = (col, scale) => piece(col, scale, curSet(look));   // (the set read each time: a new pick reaches a board already on the table)
    return g;
  }

  /* ---------- the pieces: six sets, each a disc PH thick with its bottom at −PH / 2 (some rise higher) ---------- */
  const hU = PH / R, B0 = -hU / 2;   // the disc's height and its bottom, in units of its radius
  const pg = {};
  function lathe(key, pts, seg) {
    const k = gk(key); if (pg[k]) return pg[k];
    const TT = T(), g = new TT.LatheGeometry((X.lp || (a => a))(pts, .004).map(([a, b]) => new TT.Vector2(Math.max(.0005, a), b)), seg || (LO() ? 20 : 30));
    if (X.share) X.share(g); return (pg[k] = g);
  }
  function capGeo(key, r, y, seg) {   // a disc facing up (its picture: u, v across it)
    const k = gk(key); if (pg[k]) return pg[k];
    const g = new (T().CircleGeometry)(r, seg || (LO() ? 28 : 44)); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); if (X.share) X.share(g); return (pg[k] = g);
  }
  const arc = (cx, cy, Rr, a0, a1, n = 6) => { const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push([cx + Math.cos(a) * Rr, cy + Math.sin(a) * Rr]); } return o; };
  const NZP = X.makeNoise ? X.makeNoise(4711) : ((x, y) => .5 + .25 * Math.sin(x * 3.1 + y * 1.7));
  function faceT(key, size, draw) { return X.canvasTex(key, SZ(size), SZ(size), draw); }
  const decal = m => { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -6; return m; };
  function ringDot(g, cx, cy, r, w) { g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(cx, cy, Math.max(w * .9, r * .28), 0, Math.PI * 2); g.fill(); }
  const SETS_IMPL = { brass: brassSet };

  // bone: Romanesque tablemen — thick discs, the top carved with ring-and-dot (compass-cut rings, a drilled dot); bone for White,
  // antler stained walnut-dark for Black (the cuts filled with the dirt of centuries)
  SETS_IMPL.bone = col => {
    const TT = T(), dark = col === 2;
    const prof = [[0, B0], [.9, B0], [.97, B0 + .03], [1, B0 + .1], [1, -B0 - .12], [.98, -B0 - .05], [.92, -B0 - .01], [.8, -B0 + .005], [0, -B0 + .01]];
    const surf = (g, Wd, Hd, top) => {   // bone: cream with long fine streaks and the odd crack; antler: deep brown, the same streaks
      const img = g.createImageData(Wd, Hd), d = img.data;
      for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++) {
        const u = x / Wd, v = y / Hd, a = NZP(u * 3 + (top ? 0 : 7), v * 3, 3), s = NZP(u * (top ? 3 : 40), v * (top ? 60 : 2), 2), t = Math.min(1, Math.max(0, (a - .38) * 1.3 + (s - .5) * .5));
        const i = (y * Wd + x) * 4;
        if (dark) { d[i] = 74 - 34 * t; d[i + 1] = 46 - 22 * t; d[i + 2] = 28 - 14 * t; } else { d[i] = 232 - 30 * t; d[i + 1] = 216 - 36 * t; d[i + 2] = 180 - 44 * t; }
        d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    };
    const body = mat('bnB' + col, () => phys({ map: X.canvasTex('alqBone' + col, SZ(256), SZ(128), (g, Wd, Hd) => surf(g, Wd, Hd, false)), color: 0xffffff, roughness: dark ? .42 : .48, metalness: 0, clearcoat: .3, clearcoatRoughness: .35, envMapIntensity: .85 }));
    const carve = (g, Wd, bump) => {   // the ring-and-dot: a ring of eight round the rim, a larger one in the middle, a double rim line
      const c = Wd / 2, r = Wd / 2;
      g.strokeStyle = g.fillStyle = bump ? '#000' : (dark ? 'rgba(16,8,4,.85)' : 'rgba(92,64,34,.75)');
      g.lineWidth = Wd * .016; g.beginPath(); g.arc(c, c, r * .86, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(c, c, r * .78, 0, Math.PI * 2); g.stroke();
      ringDot(g, c, c, r * .22, Wd * .018); g.lineWidth = Wd * .014; g.beginPath(); g.arc(c, c, r * .34, 0, Math.PI * 2); g.stroke();
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; ringDot(g, c + Math.cos(a) * r * .56, c + Math.sin(a) * r * .56, r * .1, Wd * .014); }
    };
    const face = mat('bnF' + col, () => decal(phys({
      map: faceT('alqBoneF' + col, 512, (g, Wd) => { surf(g, Wd, Wd, true); carve(g, Wd, false); }),
      bumpMap: faceT('alqBoneFB', 512, (g, Wd) => { g.fillStyle = '#fff'; g.fillRect(0, 0, Wd, Wd); carve(g, Wd, true); }), bumpScale: 1.6,
      color: 0xffffff, roughness: dark ? .42 : .5, metalness: 0, clearcoat: .3, clearcoatRoughness: .35, envMapIntensity: .85 })));
    const f = new TT.Mesh(capGeo('bnCap', .82, -B0 + .01), face); f.rotation.y = Math.random() * 6.28;
    return [new TT.Mesh(lathe('bnP', prof), body), f];
  };

  // lustre: Hispano-Moresque lustreware (Málaga, Manises) — glazed earthenware counters with a domed face: White in tin glaze, Black
  // in cobalt, both painted in golden lustre (a sun of petals, the eight-lobed star, a band of dashes round the rim)
  SETS_IMPL.lustre = col => {
    const TT = T(), blue = col === 2;
    const dome = [[0, B0], [.9, B0], [.95, B0 + .03], [.98, B0 + .1], [1, B0 + .2], ...arc(.86, -B0 - .1, .14, 0, 70, 5), ...arc(0, -B0 - 1.6, 1.68, 79, 90, 6)];
    const paint = (g, Wd, lust) => {   // lust: the lustre parts only (for the metal / roughness map), else the whole face
      const c = Wd / 2, r = Wd / 2;
      if (!lust) { const gr = g.createRadialGradient(c * .85, c * .8, 0, c, c, r); if (blue) { gr.addColorStop(0, '#2f5fc4'); gr.addColorStop(.7, '#1b3f96'); gr.addColorStop(1, '#122c70'); } else { gr.addColorStop(0, '#fbf8ef'); gr.addColorStop(.8, '#efe8d6'); gr.addColorStop(1, '#ddd2b8'); } g.fillStyle = gr; g.fillRect(0, 0, Wd, Wd); }
      else { g.fillStyle = '#000'; g.fillRect(0, 0, Wd, Wd); }
      const L = lust ? '#fff' : (blue ? '#d9a24e' : '#b87a2e');
      g.fillStyle = g.strokeStyle = L;
      // the rim: a band and dashes ('pestañas')
      g.lineWidth = Wd * .03; g.beginPath(); g.arc(c, c, r * .9, 0, Math.PI * 2); g.stroke();
      g.lineWidth = Wd * .012; for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * r * .74, c + Math.sin(a) * r * .74); g.lineTo(c + Math.cos(a) * r * .82, c + Math.sin(a) * r * .82); g.stroke(); }
      g.lineWidth = Wd * .012; g.beginPath(); g.arc(c, c, r * .7, 0, Math.PI * 2); g.stroke();
      // the eight-lobed star with a petal in each lobe, and a sun in the middle
      g.lineWidth = Wd * .016; g.beginPath();
      for (let k = 0; k <= 64; k++) { const a = k / 64 * Math.PI * 2, rr2 = r * (.5 + .08 * Math.cos(a * 8)); k ? g.lineTo(c + Math.cos(a) * rr2, c + Math.sin(a) * rr2) : g.moveTo(c + Math.cos(a) * rr2, c + Math.sin(a) * rr2); }
      g.stroke();
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.save(); g.translate(c + Math.cos(a) * r * .4, c + Math.sin(a) * r * .4); g.rotate(a); g.beginPath(); g.ellipse(0, 0, r * .1, r * .04, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
      g.beginPath(); g.arc(c, c, r * .15, 0, Math.PI * 2); g.fill();
      if (!lust) { g.fillStyle = blue ? '#1b3f96' : '#f6f1e4'; g.beginPath(); g.arc(c, c, r * .07, 0, Math.PI * 2); g.fill(); }
    };
    const body = mat('luB' + col, () => phys({ color: blue ? '#1d3f92' : '#efe7d4', roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1 }));
    const face = mat('luF' + col, () => phys({ map: faceT('alqLus' + col, 512, (g, Wd) => paint(g, Wd, false)),
      metalnessMap: faceT('alqLusM', 256, (g, Wd) => paint(g, Wd, true)), metalness: .75, roughness: .14, color: 0xffffff, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.1 }));
    // the face is the dome itself (a lathe of the upper part with its own UVs laid across it)
    const top = dome.slice(dome.findIndex(p => p[1] >= -B0 - .1) - 1);
    const key = gk('luTop');
    const fg = pg[key] || (pg[key] = (() => { const g = new TT.LatheGeometry((X.lp || (a => a))(top, .004).map(([a, b]) => new TT.Vector2(Math.max(.0005, a), b)), LO() ? 24 : 40); const P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 2 + .5, .5 - P.getZ(i) / 2); if (X.share) X.share(g); return g; })());
    const f = new TT.Mesh(fg, face); f.rotation.y = Math.random() * 6.28;
    return [new TT.Mesh(lathe('luP', dome.slice(0, dome.findIndex(p => p[1] >= -B0 - .1))), body), f];
  };

  // mono: white porcelain with a low cone, and black basalt with a dished top round a brass ring — nothing but form and material
  SETS_IMPL.mono = col => {
    const TT = T();
    if (col === 1) {
      const m = mat('mnW', () => phys({ color: '#f1eee8', roughness: .38, metalness: 0, envMapIntensity: .95 }));
      return [new TT.Mesh(lathe('mnW', [[0, B0], [.96, B0], [1, B0 + .04], [1, B0 + .2], [.97, B0 + .24], [.9, B0 + .26], [0, B0 + .52]]), m)];
    }
    const m = mat('mnK', () => phys({ map: X.canvasTex('alqBasalt', SZ(128), SZ(128), (g, Wd, Hd) => { const img = g.createImageData(Wd, Hd), d = img.data; for (let i = 0; i < Wd * Hd; i++) { const v = 26 + 14 * NZP((i % Wd) / 9, (i / Wd | 0) / 9, 3); d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v + 2; d[i * 4 + 3] = 255; } g.putImageData(img, 0, 0); }), color: 0xffffff, roughness: .62, metalness: 0, envMapIntensity: .8 }));
    const br = mat('mnG', () => phys({ color: '#c9a35a', roughness: .28, metalness: 1, envMapIntensity: 1.2 }));
    return [new TT.Mesh(lathe('mnK', [[0, B0], [.96, B0], [1, B0 + .04], [1, -B0 - .04], [.96, -B0], [.84, -B0], [.6, -B0 - .02], [0, -B0 - .07]]), m),
      new TT.Mesh(lathe('mnKR', [[.69, -B0 - .02], [.68, -B0 - .012], [.64, -B0 - .005], [.6, -B0 - .02]], LO() ? 20 : 36), br)];
  };

  // astro: the instrument maker's weights — White in polished silver, its face engraved with a wind rose; Black in fire-blued steel,
  // a brass rim and a brass eight-pointed star; a milled edge
  SETS_IMPL.astro = col => {
    const TT = T(), sil = col === 1;
    const prof = [[0, B0], [.94, B0], [1, B0 + .05], [1, -B0 - .07], [.96, -B0 - .01], [.9, -B0], [0, -B0]];
    const body = mat('asB' + col, () => phys(sil ? { color: '#d8d9da', roughness: .2, metalness: 1, envMapIntensity: 1.35 } : { color: '#1a2438', roughness: .28, metalness: .9, envMapIntensity: 1.25 }));
    const draw = (g, Wd, mode) => {   // mode: 'c' colour, 'm' metal / roughness
      const c = Wd / 2, r = Wd / 2;
      if (mode === 'c') { const gr = g.createRadialGradient(c * .8, c * .75, 0, c, c, r); if (sil) { gr.addColorStop(0, '#f2f2f0'); gr.addColorStop(1, '#bfc1c3'); } else { gr.addColorStop(0, '#2b3d66'); gr.addColorStop(.7, '#172540'); gr.addColorStop(1, '#0d1526'); } g.fillStyle = gr; g.fillRect(0, 0, Wd, Wd); }
      else { g.fillStyle = 'rgb(255,60,255)'; g.fillRect(0, 0, Wd, Wd); }
      const ink = mode === 'm' ? (sil ? 'rgb(255,200,60)' : 'rgb(255,70,255)') : (sil ? '#3c3e42' : '#d4ad5a');
      g.strokeStyle = g.fillStyle = ink;
      g.lineWidth = Wd * (sil ? .008 : .022); g.beginPath(); g.arc(c, c, r * .92, 0, Math.PI * 2); g.stroke();
      if (sil) {   // a degree ring, then the wind rose
        g.lineWidth = Wd * .005; g.beginPath(); g.arc(c, c, r * .8, 0, Math.PI * 2); g.stroke();
        for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2, l = k % 6 ? .86 : .82; g.beginPath(); g.moveTo(c + Math.cos(a) * r * l, c + Math.sin(a) * r * l); g.lineTo(c + Math.cos(a) * r * .9, c + Math.sin(a) * r * .9); g.stroke(); }
      }
      const rose = (n, R1, R2, rot, fillHalf) => { for (let k = 0; k < n; k++) { const a = rot + k / n * Math.PI * 2, b = Math.PI / n;
        const tip = [c + Math.cos(a) * R1, c + Math.sin(a) * R1], l = [c + Math.cos(a - b) * R2, c + Math.sin(a - b) * R2], rr2 = [c + Math.cos(a + b) * R2, c + Math.sin(a + b) * R2];
        g.beginPath(); g.moveTo(c, c); g.lineTo(...l); g.lineTo(...tip); g.lineTo(...rr2); g.closePath(); g.stroke();
        if (fillHalf) { g.beginPath(); g.moveTo(c, c); g.lineTo(...l); g.lineTo(...tip); g.closePath(); g.fill(); } } };
      g.lineWidth = Wd * (sil ? .006 : .014);
      if (sil) { rose(8, r * .48, r * .14, Math.PI / 8, false); rose(4, r * .74, r * .16, 0, true); g.beginPath(); g.arc(c, c, r * .05, 0, Math.PI * 2); g.fill(); }
      else { g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 - Math.PI / 2, rr2 = k % 2 ? r * .3 : r * .62; k ? g.lineTo(c + Math.cos(a) * rr2, c + Math.sin(a) * rr2) : g.moveTo(c + Math.cos(a) * rr2, c + Math.sin(a) * rr2); } g.closePath(); g.fill(); }
    };
    const face = mat('asF' + col, () => decal(phys({ map: faceT('alqAstro' + col, 512, (g, Wd) => draw(g, Wd, 'c')), roughnessMap: faceT('alqAstroM' + col, 256, (g, Wd) => draw(g, Wd, 'm')), metalnessMap: faceT('alqAstroM' + col, 256, (g, Wd) => draw(g, Wd, 'm')),
      roughness: 1, metalness: 1, color: 0xffffff, envMapIntensity: sil ? 1.35 : 1.25 })));
    const parts = [new TT.Mesh(lathe('asP', prof), body)];
    const f = new TT.Mesh(capGeo('asCap', .9, -B0 + .001), face); f.rotation.y = Math.random() * 6.28; parts.push(f);
    if (!sil) parts.push(new TT.Mesh(lathe('asR', [[.9, -B0 + .001], [.97, -B0 - .005], [1.004, -B0 - .06], [1.004, B0 + .06], [.98, B0 + .01]], LO() ? 20 : 36), mat('asBr', () => phys({ color: '#d0a550', roughness: .26, metalness: 1, envMapIntensity: 1.25 }))));
    return parts;
  };

  // deco: Art Deco — a stepped body; White in ivory lacquer with a mother-of-pearl face in a gold bezel, Black in onyx with a gold
  // sunburst on its face
  SETS_IMPL.deco = col => {
    const TT = T(), wh = col === 1;
    const prof = [[0, B0], [.96, B0], [1, B0 + .03], [1, B0 + .2], [.97, B0 + .22], [.86, B0 + .23], [.84, B0 + .27], [.84, -B0 + .06], [.8, -B0 + .08], [0, -B0 + .08]];
    const body = mat('dcB' + col, () => phys(wh ? { color: '#efe6d2', roughness: .2, metalness: 0, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1 } : { color: '#0b0a0a', roughness: .1, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.3 }));
    const gold = mat('dcG', () => phys({ color: '#e2bd68', roughness: .2, metalness: 1, envMapIntensity: 1.35 }));
    const face = mat('dcF' + col, () => decal(phys(wh ? { map: faceT('alqMop', 512, (g, Wd) => {   // mother-of-pearl: pastel shimmer in bands
        const img = g.createImageData(Wd, Wd), d = img.data, pal = [[248, 230, 236], [208, 232, 240], [232, 214, 244], [250, 238, 210], [206, 238, 224], [244, 220, 226]];
        for (let y = 0; y < Wd; y++) for (let x = 0; x < Wd; x++) { const h = (NZP(x / 90, y / 90, 4) * 2.2 + NZP(x / 30, y / 30, 2) * .5) % 1, k = h * 6, i0 = k | 0, t = k - i0, a = pal[i0 % 6], b = pal[(i0 + 1) % 6], sh = .92 + .08 * NZP(x / 4, y / 40, 2), i = (y * Wd + x) * 4; for (let q = 0; q < 3; q++) d[i + q] = (a[q] * (1 - t) + b[q] * t) * sh; d[i + 3] = 255; }
        g.putImageData(img, 0, 0);
      }), color: 0xffffff, roughness: .1, metalness: .35, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.25 }
      : { map: faceT('alqOnyx', 512, (g, Wd) => { const c = Wd / 2; g.fillStyle = '#0c0b0b'; g.fillRect(0, 0, Wd, Wd); g.strokeStyle = '#d9b25e'; g.lineWidth = Wd * .012;
          for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * c * .16, c + Math.sin(a) * c * .16); g.lineTo(c + Math.cos(a) * c * (k % 2 ? .62 : .84), c + Math.sin(a) * c * (k % 2 ? .62 : .84)); g.stroke(); }
          g.fillStyle = '#d9b25e'; g.beginPath(); g.arc(c, c, c * .1, 0, Math.PI * 2); g.fill(); }),
        metalnessMap: faceT('alqOnyxM', 256, (g, Wd) => { const c = Wd / 2; g.fillStyle = '#000'; g.fillRect(0, 0, Wd, Wd); g.strokeStyle = '#fff'; g.lineWidth = Wd * .012; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * c * .16, c + Math.sin(a) * c * .16); g.lineTo(c + Math.cos(a) * c * (k % 2 ? .62 : .84), c + Math.sin(a) * c * (k % 2 ? .62 : .84)); g.stroke(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(c, c, c * .1, 0, Math.PI * 2); g.fill(); }),
        metalness: 1, color: 0xffffff, roughness: .1, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.3 })));
    const f = new TT.Mesh(capGeo('dcCap', .7, -B0 + .081), face); f.rotation.y = Math.random() * 6.28;
    return [new TT.Mesh(lathe('dcP', prof), body), new TT.Mesh(lathe('dcBz', [[.7, -B0 + .08], [.74, -B0 + .1], [.79, -B0 + .095], [.81, -B0 + .08]], LO() ? 24 : 40), gold), f,
      new TT.Mesh(lathe('dcBand', [[.862, B0 + .23], [.866, B0 + .232], [.866, B0 + .262], [.86, B0 + .27]], LO() ? 24 : 40), gold)];
  };

  // col 1 White / 2 Black; the group's origin is the disc's middle (it rests at userData.rest); set: one of SETS (else the board's)
  function piece(col, scale = 1, set) {
    set = setOk(set || curSet());
    const TT = T(), g = new TT.Group(), r = R * scale, d = new TT.Group();
    (SETS_IMPL[set] || brassSet)(col).forEach(m => { m.castShadow = true; m.receiveShadow = true; d.add(m); });
    d.scale.setScalar(r); g.add(d);
    g.userData = { col, r, ball: d, noRoll: true, set };
    return g;
  }

  X.MODELS.alquerque = function (live, o = {}) {
    const g = board('alq', o.look), U = g.userData;
    if (live) return g;
    // a game in progress: White from the near side, Black from the far side, a few already taken
    const spec = ['bb.bb', 'b.bbb', 'w.b..', 'ww.ww', 'wwwww'];
    spec.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch === '.') return;
      const p = U.piece(ch === 'w' ? 1 : 2), [x, z] = U.pt(c, r); p.position.set(x, U.rest, z); g.add(p);
      const sh = X.contact(R * .95, .5); sh.position.set(x, U.top + .002, z); g.add(sh);
    }));
    const gs = .66, n = 12;
    for (let i = 0; i < 3; i++) { const p = U.piece(2, gs), [x, z] = U.groove.at(1, i, n); p.position.set(x, U.groove.y(gs), z); g.add(p); }
    for (let i = 0; i < 1; i++) { const p = U.piece(1, gs), [x, z] = U.groove.at(0, i, n); p.position.set(x, U.groove.y(gs), z); g.add(p); }
    g.scale.setScalar(1.3);
    return g;
  };
  const dims = () => ({ NC, NR, W, H });
  X.alquerque = { board, piece, dims, R, TH, LOOKS, SETS, SET_OF, SPEC, _impl: SETS_IMPL };
})();
