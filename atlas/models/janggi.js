/* =====================================================================
   Janggi on the 3D table — six boards and six sets of pieces (2026-12-11; Table3D.BOARDS.janggi / PIECES.janggi).
   Every board keeps janggi's own marks: nine by ten lines and no river, both palaces with their diagonals; every set keeps the
   octagonal pieces in three sizes (the general biggest; chariot, cannon, horse, elephant; guard and soldier smallest), Cho 楚
   green in a running cursive hand, Han 漢 red in a regular hand.
   Boards ('atlas-janggi-board3', in the menus' order; the first the default):
     ginkgo    銀杏の脚付き盤   one quarter-sawn block of pale ginkgo, the lines brushed in ink, a maker's seal; tiger legs (호족반)
                               and a cloud-cut apron (운각) under it, as a Korean soban
     hwagak    華角             the field a grid of painted ox-horn panels (화각: colours painted behind thin translucent horn — peonies,
                               lotus, cranes, butterflies, clouds), the lines the dark joints between them; a frame of vermilion horn
                               panels with cloud scrolls and taegeuk corners, bone strips, white-bronze corner fittings
     jogakbo   チョガッポ        a patchwork wrapping cloth (조각보) of ramie in soft colours stretched over the board, the lines couched
                               in dark silk cord; an indigo border, on a floating walnut plinth (modern / abstract)
     dancheong 丹青             the palace's own painting: a verdigris-green field with white-and-black lines, a frame of graded bands
                               and lotus rosettes (머리초) on red, standing on four red pillars on white foundation stones
     celadon   象嵌青磁          a Goryeo celadon slab, cranes and clouds inlaid in white and black slip (운학문) in round medallions,
                               the lines in black slip, a fine crackle in the glaze; on a rosewood stand
     bandaji   欅と鉄の金具      a heavy block of figured zelkova (느티나무) with forged-iron fittings as on a bandaji chest: corner plates,
                               straps down the corners, a drawer for the pieces with a round plate and a ring pull
   Pieces ('atlas-janggi-pc3'; never picked: the board's own set): boxwood 黄楊 (engraved, filled green / red) · horn 華角 (painted under
   horn, gold) · silk 絹と刺繍 (satin-stitch embroidery, couched gold) · dancheong 丹青 (green / vermilion lacquer, gold leaf) ·
   celadon 青磁と白磁 (Cho celadon with slip inlay, Han white porcelain with copper red) · iron 鉄と入糸 (silver / red-copper inlay).
   Pictures: atlas/tools/janggi-tex.py → images/atlas/janggi3d/ (WebP, phones the -h copies; KTX2 through Table3D's KTX_IMG).
   Registers into Table3D:
     Table3D.MODELS.janggi(live, look)   board (+ the opening position unless live)
     Table3D.janggi = { board(look), piece(code, o, set), LOOKS, SETS, SET_OF, u, W, D, SIZE }
     userData: { top, u, W, D, look, pt(i, j) → [x, z], piece(code) → Group }
     piece: children[0] = body, children[1] = the face (games turn it with rotation.z); code = type | 8 for Han
   Units: one point step u = 0.9; the lines span 8u × 9u; every board has the same footprint W × D.
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const LO = () => !!(X.coarse || X.lite);
  const u = .9, MG = .5, FR = .66;
  const RW = 8 * u + 2 * MG, RD = 9 * u + 2 * MG, W = RW + 2 * FR, D = RD + 2 * FR;
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } } };
  const LOOKS = ['ginkgo', 'hwagak', 'jogakbo', 'dancheong', 'celadon', 'bandaji'];
  const SETS = ['boxwood', 'horn', 'silk', 'dancheong', 'celadon', 'iron'];
  const SET_OF = { ginkgo: 'boxwood', hwagak: 'horn', jogakbo: 'silk', dancheong: 'dancheong', celadon: 'celadon', bandaji: 'iron' };
  const lookOf = k => LOOKS.includes(k) ? k : (X.BOARDS && X.BOARDS.janggi ? X.BOARDS.janggi.get() : (LOOKS.includes(ls.get('atlas-janggi-board3')) ? ls.get('atlas-janggi-board3') : 'ginkgo'));
  const setOf = s => SETS.includes(s) ? s : (X.PIECES && X.PIECES.janggi ? X.PIECES.janggi.get() : 'boxwood');

  /* ---------- materials ---------- */
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  function phys(o) {   // lite: the standard shader (no clearcoat)
    const TT = T(), p = Object.assign({}, o);
    if (p.color !== undefined) p.color = lin(p.color);
    if (X.lite || p.clearcoat === undefined) { delete p.clearcoat; delete p.clearcoatRoughness; return new TT.MeshStandardMaterial(p); }
    return new TT.MeshPhysicalMaterial(p);
  }
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  const IMG = (() => { try { return new URL('../../images/atlas/janggi3d/', (document.currentScript && document.currentScript.src) || location.href).href; } catch (e) { return '../images/atlas/janggi3d/'; } })();
  const V = '?v=1';
  const texs = {};
  function imgTex(name, srgb = true, aniso = 8, wrap = false) {
    const key = name + (wrap ? '~w' : ''); if (texs[key]) return texs[key];
    const TT = T(), t = new TT.TextureLoader().load(IMG + name + (LO() ? '-h' : '') + '.webp' + V, () => { if (X.kick) X.kick(300); });
    if (srgb) t.encoding = TT.sRGBEncoding; t.anisotropy = aniso;
    if (wrap) t.wrapS = t.wrapT = TT.RepeatWrapping;
    return (texs[key] = t);
  }
  // a picture + its "-m" map (R height → bump, G roughness, B metalness), the finish over it
  function pic(name, gloss, bump = .004, wrap = false) {
    return mat('p-' + name + (wrap ? '~w' : ''), () => {
      const mm = imgTex(name + '-m', false, 4, wrap);
      return phys(Object.assign({ map: imgTex(name, true, 8, wrap), color: 0xffffff, roughnessMap: mm, metalnessMap: mm, metalness: 1, roughness: 1, bumpMap: mm, bumpScale: bump }, gloss || {}));
    });
  }

  /* ---------- a profile swept round the rectangle (sharp mitred corners, smooth along the profile) ----------
     prof: [[d, y], …] d = distance in from the outer edge; walk from the outer bottom up over the top edge.
     uvMode 'side': the four faces stacked in one picture (far, right, near, left), v from the top edge down over sideH */
  function sweep(A, B, prof, uvMode, sideH) {
    const TT = T(), P = [], N = [], UV = [], idx = [], nrm = [];
    for (let i = 0; i < prof.length; i++) {
      let nd = 0, ny = 0;
      for (const [a, b] of [[i - 1, i], [i, i + 1]]) {
        if (a < 0 || b >= prof.length) continue;
        const dd = prof[b][0] - prof[a][0], dy = prof[b][1] - prof[a][1], L = Math.hypot(dd, dy); if (L < 1e-6) continue;
        nd += -dy / L; ny += dd / L;
      }
      const L = Math.hypot(nd, ny) || 1; nrm.push([nd / L, ny / L]);
    }
    const arc = [0]; for (let i = 1; i < prof.length; i++) arc.push(arc[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    const tot = arc[arc.length - 1];
    const sides = [[[0, 0, -1], [1, 0, 0], A, B], [[1, 0, 0], [0, 0, 1], B, A], [[0, 0, 1], [-1, 0, 0], A, B], [[-1, 0, 0], [0, 0, -1], B, A]];
    sides.forEach(([o, e, hal, hac], si) => {
      const base = P.length / 3;
      prof.forEach(([d, y], i) => {
        const L = hal - d, [nd, ny] = nrm[i];
        for (const s of [-L, L]) {
          const x = o[0] * (hac - d) + e[0] * s, z = o[2] * (hac - d) + e[2] * s;
          P.push(x, y, z); N.push(-o[0] * nd, ny, -o[2] * nd);
          if (uvMode === 'side') UV.push((s + hal) / (2 * hal), 1 - (si + Math.min(1, (tot - arc[i]) / sideH)) / 4);
          else UV.push((s + hal) / 2.4, arc[i] / 2.4 + si * .37);
        }
      });
      for (let i = 0; i < prof.length - 1; i++) {
        const a = base + i * 2, b = a + 1, c = a + 3, d = a + 2;
        if (Math.hypot(prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]) < 1e-6) continue;
        idx.push(a, c, b, a, d, c);
      }
    });
    const g = new TT.BufferGeometry();
    g.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new TT.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new TT.Float32BufferAttribute(UV, 2));
    g.setIndex(idx); g.computeBoundingSphere(); return g;
  }
  // a block: the swept sides (rounded e into the top), the top plane with the whole plan's picture
  function block(base, look, y0, HB, e, gloss, sideGloss, bump) {
    const TT = T(), A = W / 2, B = D / 2;
    const add = (geo, m, cast = true) => { const x = new TT.Mesh(geo, m); x.castShadow = cast; x.receiveShadow = true; base.add(x); return x; };
    const st = LO() ? 2 : 5, prof = [[0, 0], [0, HB - e]];
    for (let i = 1; i <= st; i++) { const a = i / st * Math.PI / 2; prof.push([e - Math.cos(a) * e, HB - e + Math.sin(a) * e]); }
    const sg = sweep(A, B, prof, 'side', SIDE_H[look] || HB + e); sg.translate(0, y0, 0); add(sg, pic('side-' + look, sideGloss || gloss, .003));
    const fg = new TT.PlaneGeometry(W - 2 * e, D - 2 * e); fg.rotateX(-Math.PI / 2);
    { const P = fg.attributes.position, UV = fg.attributes.uv; for (let i = 0; i < UV.count; i++) UV.setXY(i, (P.getX(i) + A) / W, 1 - (P.getZ(i) + B) / D); }
    fg.translate(0, y0 + HB, 0); add(fg, pic('top-' + look, gloss, bump), false);
    return y0 + HB;
  }
  // the board's shadow: the shells hardly reach the shadow map, so an unseen closed box casts it
  function shadowBox(g, y0, h, inset = .06) {
    const TT = T(), sc = new TT.Mesh(new TT.BoxGeometry(W - inset, h, D - inset), new TT.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    sc.position.y = y0 + h / 2; sc.castShadow = true; sc.receiveShadow = false; sc.userData.noInst = true; sc.material.userData.noMerge = true; g.add(sc);
  }
  const SIDE_H = { ginkgo: .46, hwagak: .4, jogakbo: .42, dancheong: .4, celadon: .4, bandaji: .8 };   // (jgtex_boards.py side_pic: the same heights)

  /* ---------- parts ---------- */
  // a tube along a curve whose radius changes (a turned and carved leg); rad(t) 0..1 along the curve
  function tube(pts, rad, seg, rs) {
    const TT = T(), curve = new TT.CatmullRomCurve3(pts.map(p => new TT.Vector3(p[0], p[1], p[2] || 0))), fr = curve.computeFrenetFrames(seg, false);
    const P = [], N = [], UV = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, c = curve.getPointAt(t), r = rad(t), n = fr.normals[i], b = fr.binormals[i];
      for (let j = 0; j <= rs; j++) {
        const a = j / rs * Math.PI * 2, cx = Math.cos(a), sx = Math.sin(a);
        const nx = n.x * cx + b.x * sx, ny = n.y * cx + b.y * sx, nz = n.z * cx + b.z * sx;
        P.push(c.x + nx * r, c.y + ny * r, c.z + nz * r); N.push(nx, ny, nz); UV.push(j / rs, t * 1.2);
      }
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < rs; j++) { const a = i * (rs + 1) + j, b = a + rs + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new TT.BufferGeometry(); g.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new TT.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new TT.Float32BufferAttribute(UV, 2)); g.setIndex(idx);
    g.computeVertexNormals(); return g;
  }
  // 호족반 (tiger leg): out from under the corner, in at the ankle, the paw turned out; the local +x points away from the board
  function tigerLeg(H) {
    const pts = [[-.06, H + .02], [-.01, H * .84], [.12, H * .6], [.1, H * .36], [0, H * .17], [.03, H * .06], [.14, .055], [.23, .06]];
    const g = tube(pts, t => t < .1 ? .21 : t < .45 ? .21 - (t - .1) * .23 : t < .74 ? .13 - (t - .45) * .16 : .084 + Math.sin(Math.min(1, (t - .74) / .22) * Math.PI) * .06, LO() ? 18 : 34, LO() ? 8 : 14);
    return g;
  }
  // a cloud-cut apron (운각): a board hanging under one side, its lower edge in scallops and curls; L long, h high, t thick
  function apronGeo(L, h, t) {
    const TT = T(), s = new TT.Shape(), n = 5, step = L / n;
    s.moveTo(-L / 2, 0); s.lineTo(L / 2, 0); s.lineTo(L / 2, -h * .55);
    for (let k = 0; k < n; k++) {
      const x0 = L / 2 - k * step, x1 = x0 - step, m = (x0 + x1) / 2, deep = k === 2 ? -h : -h * .62;
      s.bezierCurveTo(x0 - step * .1, -h * .9, m + step * .3, deep * 1.05, m, deep);
      s.bezierCurveTo(m - step * .3, deep * 1.05, x1 + step * .1, -h * .9, x1, -h * .55);
    }
    s.lineTo(-L / 2, 0);
    const g = new TT.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 1, curveSegments: LO() ? 4 : 8 });
    g.translate(0, 0, -t / 2); return g;
  }
  // a shaped corner plate lying on the top (x, z into the board from the corner) + the two plates bent down the sides
  function cornerFitting(base, A, B, y, a, hDown, mtl, style) {
    const TT = T(), t = .012, sh = new TT.Shape();
    if (style === 'iron') {   // forged: a broad L with a cusped inner edge
      sh.moveTo(0, 0); sh.lineTo(a, 0); sh.lineTo(a, .1); sh.quadraticCurveTo(a * .7, .08, a * .62, .16); sh.quadraticCurveTo(a * .5, .26, .26, .26);
      sh.quadraticCurveTo(.26, a * .5, .16, a * .62); sh.quadraticCurveTo(.08, a * .7, .1, a); sh.lineTo(0, a); sh.closePath();
    } else {   // white bronze: a cloud-headed corner
      sh.moveTo(0, 0); sh.lineTo(a, 0); sh.quadraticCurveTo(a * 1.02, .09, a * .82, .1); sh.quadraticCurveTo(a * .6, .1, a * .5, .2); sh.quadraticCurveTo(a * .38, .32, .32, .32);
      sh.quadraticCurveTo(.32, a * .38, .2, a * .5); sh.quadraticCurveTo(.1, a * .6, .1, a * .82); sh.quadraticCurveTo(.09, a * 1.02, 0, a); sh.closePath();
    }
    const pg = new TT.ExtrudeGeometry(sh, { depth: t, bevelEnabled: true, bevelThickness: .005, bevelSize: .005, bevelSegments: 1, curveSegments: LO() ? 4 : 8 }); pg.rotateX(Math.PI / 2);
    const sideG = new TT.BoxGeometry(a * .62, hDown, t), nail = new TT.SphereGeometry(.026, LO() ? 6 : 10, 5, 0, 6.29, 0, Math.PI / 2);
    [[-1, -1, 0], [1, -1, -Math.PI / 2], [1, 1, Math.PI], [-1, 1, Math.PI / 2]].forEach(([sx, sz, ry]) => {
      const c = new TT.Group(); c.position.set(sx * A, 0, sz * B); c.rotation.y = ry; base.add(c);
      const p = new TT.Mesh(pg, mtl); p.position.y = y + t + .005; c.add(p);
      const s1 = new TT.Mesh(sideG, mtl); s1.position.set(a * .31, y - hDown / 2, -t / 2); c.add(s1);
      const s2 = new TT.Mesh(sideG, mtl); s2.rotation.y = Math.PI / 2; s2.position.set(-t / 2, y - hDown / 2, a * .31); c.add(s2);
      [[.07, .07], [a * .7, .05], [.05, a * .7]].forEach(([x, z]) => { const n = new TT.Mesh(nail, mtl); n.position.set(x, y + t + .01, z); c.add(n); });
      [[a * .45, y - hDown * .5, -t - .004, 0], [-t - .004, y - hDown * .5, a * .45, 1]].forEach(([x, yy, z, r]) => { const n = new TT.Mesh(nail, mtl); n.rotation.set(r ? 0 : -Math.PI / 2, 0, r ? Math.PI / 2 : 0); n.position.set(x, yy, z); c.add(n); });
      c.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    });
  }
  // a small noise picture for metal (hammered iron / bronze): R / G for the bump
  function hammerTex() {
    return X.canvasTex('jgHammer1', 256, 256, (c, w, h) => {
      const N = X.makeNoise(77), img = c.createImageData(w, h), d = img.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = N(x / 18, y / 18, 3) * .7 + N(x / 4, y / 4, 2) * .3, i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = Math.round(v * 255); d[i + 3] = 255; }
      c.putImageData(img, 0, 0);
    });
  }
  const IRON = () => mat('iron', () => { const t = hammerTex(); t.wrapS = t.wrapT = T().RepeatWrapping; t.repeat.set(3, 3); return phys({ color: 0x2b2826, roughness: .5, metalness: .85, bumpMap: t, bumpScale: .004, envMapIntensity: 1.1 }); });
  const BRONZE = () => mat('bronze', () => { const t = hammerTex(); t.wrapS = t.wrapT = T().RepeatWrapping; t.repeat.set(2, 2); return phys({ color: 0xd9d2bd, roughness: .3, metalness: 1, bumpMap: t, bumpScale: .002, envMapIntensity: 1.2 }); });

  /* ---------- the six boards ---------- */
  const GLOSS = {
    ginkgo: { clearcoat: .18, clearcoatRoughness: .45 }, hwagak: { clearcoat: 1, clearcoatRoughness: .06 }, jogakbo: {},
    dancheong: { clearcoat: .35, clearcoatRoughness: .3 }, celadon: { clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.2 }, bandaji: { clearcoat: .3, clearcoatRoughness: .3 },
  };
  const BUMP = { ginkgo: .004, hwagak: .003, jogakbo: .008, dancheong: .003, celadon: .003, bandaji: .012 };
  function build(look) {
    const TT = T(), g = new TT.Group(), base = new TT.Group(); g.add(base);
    const A = W / 2, B = D / 2, add = (geo, m, x = 0, y = 0, z = 0) => { const o = new TT.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; base.add(o); return o; };
    let top;
    if (look === 'ginkgo') {
      const LEG = .5, HB = .42; top = block(base, look, LEG, HB, .05, GLOSS.ginkgo, null, BUMP.ginkgo);
      const wm = pic('wood-ginkgo', { clearcoat: .2, clearcoatRoughness: .45 }, .002, true), lg = tigerLeg(LEG);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => { const o = add(lg, wm, sx * (A - .36), 0, sz * (B - .36)); o.rotation.y = Math.atan2(-sz, sx); });   // (+x of the leg: out over the corner)
      const ap = apronGeo(W - 1.1, .2, .045), ap2 = apronGeo(D - 1.1, .2, .045);
      add(ap, wm, 0, LEG, -(B - .24)); add(ap, wm, 0, LEG, B - .24).rotation.y = Math.PI;
      add(ap2, wm, -(A - .24), LEG, 0).rotation.y = Math.PI / 2; add(ap2, wm, A - .24, LEG, 0).rotation.y = -Math.PI / 2;
      shadowBox(g, LEG, HB - .03);
    } else if (look === 'hwagak') {
      const PL = .1, HB = .34;
      add(new TT.BoxGeometry(W - .5, PL, D - .5), mat('blackLq', () => phys({ color: 0x14100e, roughness: .25, clearcoat: 1, clearcoatRoughness: .08 })), 0, PL / 2, 0);
      top = block(base, look, PL, HB, .03, GLOSS.hwagak, { clearcoat: 1, clearcoatRoughness: .08 }, BUMP.hwagak);
      cornerFitting(base, A + .006, B + .006, top, .62, HB * .7, BRONZE(), 'cloud');
      shadowBox(g, PL, HB - .03);
    } else if (look === 'jogakbo') {
      const PL = .16, HB = .3;
      add(new TT.BoxGeometry(W - .7, PL, D - .7), pic('wood-walnut', { clearcoat: .25, clearcoatRoughness: .35 }, .002, true), 0, PL / 2, 0);
      top = block(base, look, PL, HB, .1, GLOSS.jogakbo, null, BUMP.jogakbo);
      shadowBox(g, PL, HB - .05, .2);
    } else if (look === 'dancheong') {
      const PS = .07, PIL = .24, HB = .34, y0 = PS + PIL;
      const stone = pic('stone-granite', { clearcoat: .05, clearcoatRoughness: .6 }, .004, true), red = mat('pillar', () => phys({ color: 0x9c2e1c, roughness: .42, clearcoat: .3, clearcoatRoughness: .35 }));
      const band = mat('pillarBand', () => phys({ color: 0x2f7d63, roughness: .45 })), pg = new TT.CylinderGeometry(.15, .16, PIL, LO() ? 14 : 24), sg = new TT.BoxGeometry(.42, PS, .42), bg = new TT.CylinderGeometry(.158, .158, .035, LO() ? 14 : 24);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => {
        const x = sx * (A - .75), z = sz * (B - .75); add(sg, stone, x, PS / 2, z); add(pg, red, x, PS + PIL / 2, z); add(bg, band, x, y0 - .035, z);
      });
      top = block(base, look, y0, HB, .035, GLOSS.dancheong, null, BUMP.dancheong);
      shadowBox(g, y0, HB - .03);
    } else if (look === 'celadon') {
      const ST = .16, HB = .3, rw = pic('wood-rosewood', { clearcoat: .6, clearcoatRoughness: .2 }, .002, true);
      add(new TT.BoxGeometry(W - .45, .07, D - .45), rw, 0, ST - .035, 0);
      const fg = apronGeo(1.1, ST - .07, .05);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => {
        add(new TT.BoxGeometry(.26, ST - .07, .26), rw, sx * (A - .38), (ST - .07) / 2, sz * (B - .38));
      });
      add(apronGeo(W - 1.4, .07, .04), rw, 0, ST - .07, -(B - .28)); add(apronGeo(W - 1.4, .07, .04), rw, 0, ST - .07, B - .28).rotation.y = Math.PI;
      top = block(base, look, ST, HB, .09, GLOSS.celadon, GLOSS.celadon, BUMP.celadon);
      shadowBox(g, ST, HB - .05, .14);
    } else {   // bandaji
      const PL = .08, HB = .78;
      add(new TT.BoxGeometry(W - .3, PL, D - .3), pic('wood-zelkova', { clearcoat: .25, clearcoatRoughness: .35 }, .003, true), 0, PL / 2, 0);
      top = block(base, look, PL, HB, .025, GLOSS.bandaji, GLOSS.bandaji, BUMP.bandaji);
      const iron = IRON();
      cornerFitting(base, A + .006, B + .006, top, .7, .34, iron, 'iron');
      // straps down the four upright corners (감잡이), each with three nails
      const strap = new TT.BoxGeometry(.2, HB * .56, .012), nail = new TT.SphereGeometry(.024, LO() ? 6 : 10, 5, 0, 6.29, 0, Math.PI / 2);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => {
        for (const ax of [0, 1]) {
          const o = add(strap, iron, ax ? sx * (A + .006) : sx * (A - .1), PL + HB * .36, ax ? sz * (B - .1) : sz * (B + .006));
          if (ax) o.rotation.y = Math.PI / 2;
          for (const k of [0, 1, 2]) { const n = add(nail, iron, ax ? sx * (A + .012) : sx * (A - .1), PL + HB * (.16 + k * .2), ax ? sz * (B - .1) : sz * (B + .012)); n.rotation.set(ax ? 0 : sz * Math.PI / 2, 0, ax ? -sx * Math.PI / 2 : 0); }
        }
      });
      // the drawer on the near side (the pieces live in it): its front proud of the block, a round iron plate and a ring pull
      const dw = W * .42, dh = HB * .42, dy = PL + HB * .42;
      add(new TT.BoxGeometry(dw, dh, .03), pic('wood-zelkova', GLOSS.bandaji, .003, true), 0, dy, B + .012);
      const plate = new TT.CylinderGeometry(.24, .24, .012, LO() ? 16 : 32); plate.rotateX(Math.PI / 2); add(plate, iron, 0, dy + .03, B + .034);
      const ring = new TT.TorusGeometry(.15, .018, 8, LO() ? 16 : 28); add(ring, iron, 0, dy - .1, B + .055).rotation.x = .25;
      const knob = new TT.CylinderGeometry(.034, .034, .06, 10); knob.rotateX(Math.PI / 2); add(knob, iron, 0, dy + .05, B + .055);
      [-1, 1].forEach(s => { const pl = new TT.BoxGeometry(.3, .16, .012); add(pl, iron, s * (dw / 2 - .22), dy, B + .033); });
      shadowBox(g, PL, HB - .03);
    }
    if (X.mergeStatic) { try { X.mergeStatic(base); } catch (err) {} }
    g.userData.top = top + .001;
    return g;
  }
  function board(lk) {
    const look = lookOf(lk), g = build(look);
    g.userData.u = u; g.userData.W = W; g.userData.D = D; g.userData.look = look;
    g.userData.pt = (i, j) => [(i - 4) * u, (j - 4.5) * u];   // i: file 0..8 left → right, j: rank 0..9 far → near
    g.userData.piece = (code, o) => piece(code, o);
    return g;
  }

  /* ---------- pieces: octagonal blocks in three sizes, a chamfer round the top, the face a picture ---------- */
  const SIZE = [0, .48, .34, .41, .41, .41, .41, .34];   // the octagon's apothem (× u) by type: general, guard, elephant, horse, chariot, cannon, soldier
  const PHT = [0, .31, .26, .28, .28, .28, .28, .26];    // height (× u)
  const TYPE = ' KAEHRCP';
  const geos = {};
  const T8 = Math.tan(Math.PI / 8);
  // the body: the profile [[d inset, y], …] swept round the octagon, flat faces; u round the piece, v up the profile into its row
  function bodyGeo(tp, han) {
    const key = 'b' + tp + (han ? 'h' : 'c') + (LO() ? 'lo' : ''); if (geos[key]) return geos[key];
    const TT = T(), a = SIZE[tp] * u, h = PHT[tp] * u, c = h * .16, b = h * .05;
    const prof = [[b * .9, 0], [b * .3, b * .25], [0, b], [h * .03, h - c * 1.1], [h * .03 + c * .25, h - c * .5], [h * .03 + c * .65, h - c * .12], [h * .03 + c, h]];
    const nrm = prof.map((p, i) => { let nd = 0, ny = 0; for (const [i0, i1] of [[i - 1, i], [i, i + 1]]) { if (i0 < 0 || i1 >= prof.length) continue; const dd = prof[i1][0] - prof[i0][0], dy = prof[i1][1] - prof[i0][1], L = Math.hypot(dd, dy); nd += -dy / L; ny += dd / L; } const L = Math.hypot(nd, ny); return [nd / L, ny / L]; });
    const arc = [0]; for (let i = 1; i < prof.length; i++) arc.push(arc[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    const tot = arc[arc.length - 1], P = [], N = [], UV = [], idx = [];
    for (let f = 0; f < 8; f++) {
      const th = f * Math.PI / 4, nx = Math.cos(th), nz = -Math.sin(th), tx = -nz, tz = nx, base = P.length / 3;   // the face's outward normal (flats on the axes), its tangent
      prof.forEach(([d, y], i) => {
        const r = a - d, hw = r * T8, [nd, ny] = nrm[i];
        for (const s of [-1, 1]) {
          P.push(nx * r + tx * hw * s, y, nz * r + tz * hw * s); N.push(nx * nd, ny, nz * nd);
          UV.push((f + (s + 1) / 2) / 8, (han ? 0 : .5) + (arc[i] / tot) * .5);
        }
      });
      for (let i = 0; i < prof.length - 1; i++) { const p0 = base + i * 2; idx.push(p0, p0 + 2, p0 + 3, p0, p0 + 3, p0 + 1); }
    }
    // the foot (unseen but closes the shadow)
    const fb = P.length / 3; P.push(0, 0, 0); N.push(0, -1, 0); UV.push(.5, han ? .01 : .51);
    for (let f = 0; f < 8; f++) { const t0 = Math.PI / 8 + f * Math.PI / 4, r0 = (a - prof[0][0]) / Math.cos(Math.PI / 8); P.push(Math.cos(t0) * r0, 0, -Math.sin(t0) * r0); N.push(0, -1, 0); UV.push(.5, han ? .01 : .51); }
    for (let f = 0; f < 8; f++) idx.push(fb, fb + 1 + (f + 1) % 8, fb + 1 + f);
    const g = new TT.BufferGeometry(); g.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new TT.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new TT.Float32BufferAttribute(UV, 2)); g.setIndex(idx);
    // (the winding: flip if the faces point in)
    g.computeBoundingSphere(); if (X.share) X.share(g); return (geos[key] = g);
  }
  function faceApothem(tp) { const h = PHT[tp] * u; return SIZE[tp] * u - h * .03 - h * .16; }
  function faceGeo(code) {   // the octagonal face (in the xy plane, turned flat by the piece), its uv the code's cell
    const key = 'f' + code; if (geos[key]) return geos[key];
    const TT = T(), tp = code & 7, han = code >= 8, a = faceApothem(tp), R = a / Math.cos(Math.PI / 8), k = tp - 1, row = han ? 1 : 0;
    const P = [0, 0, 0], UV = [(k + .5) / 7, (1 - row + .5) / 2], idx = [];
    for (let f = 0; f < 8; f++) { const t = Math.PI / 8 + f * Math.PI / 4, x = Math.cos(t) * R, y = Math.sin(t) * R; P.push(x, y, 0); UV.push((k + x / (2 * a) + .5) / 7, (1 - row + y / (2 * a) + .5) / 2); }
    for (let f = 0; f < 8; f++) idx.push(0, 1 + f, 1 + (f + 1) % 8);
    const g = new TT.BufferGeometry(); g.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new TT.Float32BufferAttribute(UV, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (X.share) X.share(g); return (geos[key] = g);
  }
  const PGLOSS = {
    boxwood: { clearcoat: .35, clearcoatRoughness: .35 }, horn: { clearcoat: .6, clearcoatRoughness: .12 }, silk: {},   // (a full mirror coat on the upright sides
    dancheong: { clearcoat: .25, clearcoatRoughness: .35 }, celadon: { clearcoat: .7, clearcoatRoughness: .07 }, iron: { clearcoat: .15, clearcoatRoughness: .4 },   //  washed their colour out to the room's white)
  };
  const PBUMP = { boxwood: .012, horn: .003, silk: .01, dancheong: .004, celadon: .003, iron: .005 };
  function piece(code, o = {}, set0) {
    const TT = T(), han = code >= 8, tp = code & 7, set = setOf(set0 || o.set), h = PHT[tp] * u;
    const body = new TT.Mesh(bodyGeo(tp, han), pic('pcs-' + set, PGLOSS[set], .002)); body.castShadow = true; body.receiveShadow = true;
    const cap = new TT.Mesh(faceGeo(code), pic('pc-' + set, PGLOSS[set], PBUMP[set])); cap.rotation.x = -Math.PI / 2; cap.position.y = h + .001; cap.receiveShadow = true;
    const p = new TT.Group(); p.add(body, cap); p.userData = { code, type: TYPE[tp], black: han, h, r: SIZE[tp] * u, set };
    return p;
  }

  X.MODELS.janggi = function (live, look) {
    const g = board(look), Y0 = g.userData.top;
    if (live) return g;
    // the opening position (상마상마 on both sides)
    const start = ['rbna.abnr', '....k....', '.c.....c.', 'p.p.p.p.p', '.........', '.........', 'P.P.P.P.P', '.C.....C.', '....K....', 'RBNA.ABNR'];
    start.forEach((row, j) => [...row].forEach((chx, i) => {
      if (chx === '.') return; const han = chx === chx.toLowerCase(), t = ' kabnrcp'.indexOf(chx.toLowerCase());
      const p = piece(t | (han ? 8 : 0)), [x, z] = g.userData.pt(i, j); p.position.set(x, Y0, z); g.add(p);
      const sh = X.contact(SIZE[t] * u * 1.05, .5); sh.position.set(x, Y0 + .001, z); g.add(sh);
    }));
    g.scale.setScalar(.94);   // about the other boards' size on the chabudai
    return g;
  };
  X.janggi = { board, piece, u, W, D, SIZE, PH: PHT[3] * u, LOOKS, SETS, SET_OF };
})();
