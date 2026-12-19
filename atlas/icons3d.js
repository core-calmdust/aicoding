/* =====================================================================
   World Board Game Atlas — deformed (chunky, toy-like) 3D pieces & icon scenes.
   Only used by atlas/tools/icons.html to pre-render images/atlas/*.webp:
     PIECES[name]()  one symbolic piece      → images/atlas/p-<name>.webp (title screen props)
     ICONS[gameId]() the game's icon scene   → images/atlas/<gameId>.webp
   Each icon = the game's signature piece, big and exaggerated, on a tiny
   board fragment (2–4 lines/squares only).
   ===================================================================== */
(function () {
  'use strict';
  if (!window.THREE || !window.Table3D) return;
  const T = THREE, X = Table3D, M = X.M, mesh = X.mesh;
  const C = (hex, o) => M(Object.assign({ color: hex, roughness: .42 }, o || {}));
  const gloss = (hex) => C(hex, { roughness: .22 });
  // pale woods of the older icons: the grain of X.wood (made more realistic later) toned down so the icons keep their look
  const softWood = (key, base, dark, ...r) => { const h = c => parseInt(c.slice(1), 16), A = h(base), B = h(dark), mix = (s) => ((A >> s & 255) + ((B >> s & 255) - (A >> s & 255)) * .38) | 0;
    return X.wood(key, base, '#' + ((mix(16) << 16) | (mix(8) << 8) | mix(0)).toString(16).padStart(6, '0'), ...r); };

  /* ---------- chunky primitives ---------- */
  // rounded box (extruded rounded rect + bevel). full: the true w × d footprint centred on the origin — the bases of the game
  // icons use it (the older outline, kept for the pieces / creatures so they look as before, is r short on one side and off-centre)
  function rbox(w, h, d, r, mat, full) {
    r = Math.min(r, w / 2, d / 2);
    const s = new T.Shape(), x = -w / 2 + r, z = -d / 2 + r, W = w - 2 * r, D = d - 2 * r;
    if (full) {
      const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
      s.moveTo(x0 + r, z0); s.lineTo(x1 - r, z0); s.quadraticCurveTo(x1, z0, x1, z0 + r);
      s.lineTo(x1, z1 - r); s.quadraticCurveTo(x1, z1, x1 - r, z1);
      s.lineTo(x0 + r, z1); s.quadraticCurveTo(x0, z1, x0, z1 - r); s.lineTo(x0, z0 + r); s.quadraticCurveTo(x0, z0, x0 + r, z0);
    } else {
    s.moveTo(x, z); s.lineTo(x + W, z); s.quadraticCurveTo(x + W + r, z, x + W + r, z + r);
    s.lineTo(x + W + r, z + D); s.quadraticCurveTo(x + W + r, z + D + r, x + W, z + D + r);
    s.lineTo(x, z + D + r); s.quadraticCurveTo(x - r, z + D + r, x - r, z + D); s.lineTo(x - r, z + r); s.quadraticCurveTo(x - r, z, x, z);
    }
    const bv = Math.min(r * .8, h / 2.2);
    const g = new T.ExtrudeGeometry(s, { depth: h - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv * .9, bevelSegments: 5, curveSegments: 10 });
    g.rotateX(-Math.PI / 2); g.translate(0, bv, 0); g.computeVertexNormals();
    if (full) fullUV(g, w, h, d, r);
    const m = mesh(g, mat); if (full) m.userData.base = 1; return m;
  }
  // (2026-12-10, ユーザー「側面がグチャっとなっている」) the bases' UVs inside 0…1: ExtrudeGeometry's world UVs run from -w/2 to w/2,
  // and the textures clamp at the edge, so the sides and the rounded corners showed the texture's edge pixels stretched into streaks.
  // The top / bottom faces map x, z across the square; the walls and the bevels run round the outline (the seam at the hidden back
  // corner) so the wood grain wraps the corners without a break.
  function fullUV(g, w, h, d, r) {
    const P = g.attributes.position, UV = g.attributes.uv, a = w / 2 - r, b = d / 2 - r, q = Math.PI * r / 2;
    const L = 4 * a + 4 * b + 4 * q, S = Math.max(w, d);
    const along = (x, z) => {   // distance round the outline, starting at the back-left corner (-x, -z: hidden from the icon camera)
      const cx = Math.max(-a, Math.min(a, x)), cz = Math.max(-b, Math.min(b, z));
      if (z <= -b && Math.abs(x) <= a) return q + (x + a);                                   // back edge, left → right
      if (x >= a && Math.abs(z) <= b) return 2 * q + 2 * a + (z + b);                        // right edge
      if (z >= b && Math.abs(x) <= a) return 3 * q + 2 * a + 2 * b + (a - x);                // front edge, right → left
      if (x <= -a && Math.abs(z) <= b) return 4 * q + 4 * a + 2 * b + (b - z);               // left edge
      const t = Math.atan2(z - cz, x - cx);                                                  // a rounded corner
      if (cx < 0 && cz < 0) return (t + Math.PI) / (Math.PI / 2) * q;                        // back-left (-π … -π/2)
      if (cx > 0 && cz < 0) return q + 2 * a + (t + Math.PI / 2) / (Math.PI / 2) * q;        // back-right (-π/2 … 0)
      if (cx > 0 && cz > 0) return 2 * q + 2 * a + 2 * b + t / (Math.PI / 2) * q;            // front-right (0 … π/2)
      return 3 * q + 4 * a + 2 * b + (t - Math.PI / 2) / (Math.PI / 2) * q;                  // front-left (π/2 … π)
    };
    const wall = new Uint8Array(P.count);   // ExtrudeGeometry's groups: 0 the two caps, 1 the walls with the bevels (by triangle, so no
    g.groups.forEach(gr => { if (gr.materialIndex === 1) wall.fill(1, gr.start, gr.start + gr.count); });   //  triangle mixes the two mappings)
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      if (!wall[i]) UV.setXY(i, (x + w / 2) / w, (z + d / 2) / d);
      else UV.setXY(i, .5 + (y - h / 2) / h * .4, .2 + along(x, z) / L * .1);   // (the texture turned and drawn out: its fibres, which run along v, go level round the sides as strata)
    }
    UV.needsUpdate = true;
  }
  function puck(r, h, mat, round = .45) {   // fat rounded disc
    const pts = [], s = 14, rr = h * round;
    pts.push(new T.Vector2(0, 0));
    for (let i = 0; i <= s; i++) { const a = -Math.PI / 2 + Math.PI / 2 * i / s; pts.push(new T.Vector2(r - rr + Math.cos(a) * rr, rr + Math.sin(a) * rr)); }
    for (let i = 0; i <= s; i++) { const a = Math.PI / 2 * i / s; pts.push(new T.Vector2(r - rr + Math.cos(a) * rr, h - rr + Math.sin(a) * rr)); }
    pts.push(new T.Vector2(0, h));
    return mesh(new T.LatheGeometry(pts, 48), mat);
  }
  function ball(r, mat, sy = 1) { const m = mesh(new T.SphereGeometry(r, 40, 24), mat); m.scale.y = sy; return m; }
  function label(key, text, opt = {}) {      // canvas texture with a glyph
    return X.canvasTex('ic-' + key, 256, 256, (g, W, H) => {
      g.fillStyle = opt.bg || '#f3d79c'; g.fillRect(0, 0, W, H);
      g.fillStyle = opt.fg || '#1b120a'; g.font = (opt.font || '900 150px serif'); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, W / 2, H / 2 + (opt.dy || 10));
    });
  }
  const grp = (...k) => { const g = new T.Group(); k.forEach(x => g.add(x)); return g; };
  const at = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
  // HERO: marks an icon scene's star piece(s) — PIECES takes them out of the scene for the title's floating props (heroes())
  const HERO = (o, k = 1) => { o.userData.hero = k; return o; };

  /* ---------- pieces ---------- */
  /* (2026-12-09) the shogi icon's pieces wear the brush inscriptions of the real sets: the 一字書き sheet the 3D boards use
     (images/atlas/shogi-glyphs-ichiji.webp, slots as atlas/models/shogi.js SHEET_KEYS: k1 歩 · k7 金 · k8o 王; alpha = the lacquer,
     the grey = its height). Drawn when the sheet has come — atlas/tools/icons.html waits for Icons3D.ready() before it renders. */
  const ME = (document.currentScript && document.currentScript.src) || location.href;
  const SH_REAL = { '歩': 0, '金': 6, '王': 14 }, shWait = [];
  let shSheet = null;
  const shogiSheet = () => shSheet || (shSheet = new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null);
    try { im.src = new URL('../images/atlas/shogi-glyphs-ichiji.webp?v=28', ME).href; } catch (e) { res(null); } }));
  function realFace(ch, col) {
    const W = 512, c = document.createElement('canvas'); c.width = c.height = W;
    const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, W, W);
    const t = new T.CanvasTexture(c); t.anisotropy = 4; t.encoding = T.sRGBEncoding;
    shWait.push(shogiSheet().then(im => {
      if (!im) { g.fillStyle = '#1b120a'; g.font = '900 256px "Hiragino Mincho ProN","Yu Mincho",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, W / 2, W / 2 + 12); t.needsUpdate = true; return; }
      const i = SH_REAL[ch], cw = 256, chh = 296, sx = (i % 5) * cw, sy = (i / 5 | 0) * chh;
      const tc = document.createElement('canvas'); tc.width = cw; tc.height = chh; const tg = tc.getContext('2d', { willReadFrequently: true });
      tg.drawImage(im, sx, sy, cw, chh, 0, 0, cw, chh);
      const id = tg.getImageData(0, 0, cw, chh), d = id.data;
      let x0 = cw, y0 = chh, x1 = 0, y1 = 0;
      for (let y = 0; y < chh; y++) for (let x = 0; x < cw; x++) { const k = (y * cw + x) * 4, a = d[k + 3]; if (a > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (a) { const h = Math.pow(1 - d[k] / 255, 3) * 34; d[k] = 22 + h; d[k + 1] = 14 + h; d[k + 2] = 8 + h; } }   // black lacquer, a faint sheen on the high strokes
      tg.putImageData(id, 0, 0);
      // the face (UV: x -.6….6, y -.66….66 of the pentagon) — the glyph in its lower, wide part, as on a real piece
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1, k = Math.min(W * .62 / bw, W * .56 / bh), cx = W / 2, cy = W * .535;
      g.drawImage(tc, x0, y0, bw, bh, cx - bw * k / 2, cy - bh * k / 2, bw * k, bh * k);
      t.needsUpdate = true;
    }));
    return t;
  }
  function shogiPiece(ch, s = 1, col = '#f0c878', real = false) {
    const sh = new T.Shape(); sh.moveTo(0, .62); sh.lineTo(.42, .42); sh.lineTo(.52, -.58); sh.lineTo(-.52, -.58); sh.lineTo(-.42, .42); sh.closePath();
    const geo = new T.ExtrudeGeometry(sh, { depth: .26, bevelEnabled: true, bevelThickness: .08, bevelSize: .07, bevelSegments: 5, curveSegments: 4 });
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + .6) / 1.2, (uv.getY(i) + .66) / 1.32);
    const face = M({ map: real && SH_REAL[ch] != null ? realFace(ch, col) : label('sh' + ch, ch, { bg: col, font: '900 128px "Hiragino Mincho ProN","Yu Mincho",serif', dy: 6 }), roughness: .45 });
    const m = mesh(geo, [face, C(0xd9a656)]); m.scale.setScalar(s); return m;
  }
  function knight(mat, s = 1) {
    const g = new T.Group();
    g.add(puck(.62, .26, mat, .5));
    const neck = mesh(new T.CylinderGeometry(.34, .5, .4, 32), mat); neck.position.y = .42; g.add(neck);
    const sh = new T.Shape();   // chunky horse head profile
    sh.moveTo(-.38, 0); sh.lineTo(.42, 0); sh.quadraticCurveTo(.5, .55, .2, .9); sh.lineTo(.62, .78); sh.quadraticCurveTo(.86, .9, .72, 1.12);
    sh.quadraticCurveTo(.4, 1.5, -.05, 1.46); sh.lineTo(-.02, 1.66); sh.lineTo(-.22, 1.42); sh.quadraticCurveTo(-.58, 1.2, -.46, .6); sh.closePath();
    const head = mesh(new T.ExtrudeGeometry(sh, { depth: .44, bevelEnabled: true, bevelThickness: .12, bevelSize: .1, bevelSegments: 6, curveSegments: 16 }), mat);
    head.position.set(0, .58, -.22); g.add(head);
    const eye = ball(.07, C(0xffffff, { roughness: .2 })); eye.position.set(.22, 1.85, .36); g.add(eye);
    const eye2 = ball(.07, C(0xffffff, { roughness: .2 })); eye2.position.set(.22, 1.85, -.36); g.add(eye2);
    g.scale.setScalar(s); return g;
  }
  function pawnChess(mat, s = 1) { const g = new T.Group(); g.add(puck(.5, .22, mat, .5)); const b = mesh(new T.CylinderGeometry(.2, .38, .55, 32), mat); b.position.y = .48; g.add(b); const c = puck(.34, .1, mat, .5); c.position.y = .74; g.add(c); g.add(at(ball(.3, mat), 0, 1.05, 0)); g.scale.setScalar(s); return g; }
  function die(s = 1, pipCol = 0x222533, faces = [1, 6, 2, 5, 3, 4]) {
    const g = new T.Group(); g.add(at(rbox(1, 1, 1, .2, C(0xffffff, { roughness: .3 })), 0, -.5, 0));
    const pm = C(pipCol, { roughness: .3 }), red = C(0xe63b3b, { roughness: .3 });
    const P = { 1: [[0, 0]], 2: [[-.24, -.24], [.24, .24]], 3: [[-.26, -.26], [0, 0], [.26, .26]], 4: [[-.24, -.24], [.24, -.24], [-.24, .24], [.24, .24]], 5: [[-.26, -.26], [.26, -.26], [0, 0], [-.26, .26], [.26, .26]], 6: [[-.26, -.27], [.26, -.27], [-.26, 0], [.26, 0], [-.26, .27], [.26, .27]] };
    const put = (n, nx, ny, nz) => P[n].forEach(([u, v]) => {
      const p = ball(n === 1 ? .16 : .1, n === 1 ? red : pm); p.scale.set(1, 1, 1);
      if (nx) p.position.set(nx * .5, u, v); else if (ny) p.position.set(u, ny * .5, v); else p.position.set(u, v, nz * .5);
      if (nx) p.scale.x = .35; else if (ny) p.scale.y = .35; else p.scale.z = .35;
      g.add(p);
    });
    put(faces[0], 0, 1, 0); put(faces[1], 0, -1, 0); put(faces[2], 0, 0, 1); put(faces[3], 0, 0, -1); put(faces[4], 1, 0, 0); put(faces[5], -1, 0, 0);
    g.scale.setScalar(s); return g;
  }
  function revDisc(s = 1, up = 'b') { const g = new T.Group(); const a = puck(.62, .14, C(up === 'b' ? 0xf4f1e8 : 0x15161b, { roughness: .3 }), .5), b = puck(.62, .14, C(up === 'b' ? 0x15161b : 0xf4f1e8, { roughness: .3 }), .5); b.position.y = .14; g.add(a, b); g.scale.setScalar(s); return g; }
  function goStone(black, s = 1) { const m = ball(.5, black ? C(0x15161b, { roughness: .18 }) : C(0xfbfaf4, { roughness: .2 }), .5); m.position.y = .24; const g = grp(m); g.scale.setScalar(s); return g; }
  function taflPiece(hex, s = 1, king = false) {
    const g = new T.Group(), m = C(hex, { roughness: .3 }), h = king ? 1.5 : 1.05, k = .5;
    const pts = [[0, 0], [k, 0], [k * 1.04, h * .1], [k * .9, h * .24], [k * .6, h * .46], [k * .5, h * .64], [k * .62, h * .76], [k * .5, h * .88], [k * .26, h * .98], [0, h]];
    g.add(mesh(new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(Math.max(.001, a), b)), 40), m));
    if (king) { const cr = new T.Group(), gm = gloss(0xf2c94c), band = mesh(new T.CylinderGeometry(.24, .27, .16, 32, 1, true), gm); band.material.side = T.DoubleSide; cr.add(band);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, c = mesh(new T.ConeGeometry(.06, .2, 12), gm); c.position.set(Math.cos(a) * .25, .16, Math.sin(a) * .25); cr.add(c); }
      cr.position.y = h * .9; g.add(cr); }
    g.scale.setScalar(s); return g;
  }
  function checker(hex, s = 1) { const g = new T.Group(); g.add(puck(.6, .26, C(hex, { roughness: .3 }), .4)); const r = mesh(new T.TorusGeometry(.38, .045, 10, 40), C(hex, { roughness: .3 })); r.rotation.x = Math.PI / 2; r.position.y = .27; g.add(r); g.scale.setScalar(s); return g; }
  function c4disc(hex, s = 1) { const g = new T.Group(); const d = puck(.6, .3, gloss(hex), .45); g.add(d); const r = mesh(new T.TorusGeometry(.38, .05, 10, 40), gloss(hex)); r.rotation.x = Math.PI / 2; r.position.y = .31; g.add(r); g.scale.setScalar(s); return g; }
  function gem(hex, s = 1) { const m = mesh(new T.IcosahedronGeometry(.4, 1), C(hex, { roughness: .15, metalness: .05, flatShading: true })); m.scale.set(1, .8, 1); m.position.y = .32; const g = grp(m); g.scale.setScalar(s); return g; }
  function numTile(n, s = 1, col = '#ffffff', fg = '#2b3044') {
    const tex = label('n' + n + col, String(n), { bg: col, fg, font: '700 170px Fredoka, "Arial Rounded MT Bold", sans-serif', dy: 12 });
    const side = C(parseInt(col.slice(1), 16));
    const b = rbox(1, .5, 1, .18, side);
    const top = mesh(new T.PlaneGeometry(.8, .8), M({ map: tex, roughness: .5 })); top.rotation.x = -Math.PI / 2; top.position.y = .505;
    const g = grp(b, top); g.scale.setScalar(s); return g;
  }
  function xqPiece(ch, red, s = 1, turn = 0) {
    const g = new T.Group(), ink = red ? '#9a140d' : '#15110e';
    g.add(puck(.62, .34, C(0xe2bb7c, { roughness: .4 }), .38));
    const face = M({ map: X.canvasTex('ic-xq' + ch, 256, 256, (c, W) => { const r = W / 2, gr = c.createRadialGradient(r * .8, r * .7, 10, r, r, r); gr.addColorStop(0, '#fbe8c2'); gr.addColorStop(1, '#e8c286'); c.fillStyle = gr; c.fillRect(0, 0, W, W); c.strokeStyle = ink; c.lineWidth = 11; c.beginPath(); c.arc(r, r, r * .8, 0, 7); c.stroke(); c.fillStyle = ink; c.font = '900 138px "Shippori Mincho B1","Noto Serif CJK SC","Noto Serif CJK JP",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, r, r + 8); }), roughness: .45 });
    const top = mesh(new T.CircleGeometry(.52, 44), face); top.rotation.set(-Math.PI / 2, 0, turn); top.position.y = .342; top.castShadow = false; g.add(top);
    g.scale.setScalar(s); return g;
  }
  // a janggi piece: an octagonal block, the face engraved — Cho green (楚 …), Han red
  function jgPiece(ch, han, s = 1, turn = 0) {
    const g = new T.Group(), ink = han ? '#a8180f' : '#0f6450', R = .62 / Math.cos(Math.PI / 8);
    const body = mesh(new T.CylinderGeometry(R * .97, R, .36, 8), C(0xe2bf84, { roughness: .4 })); body.rotation.y = Math.PI / 8; body.position.y = .18; g.add(body);
    const face = M({ map: X.canvasTex('ic-jg' + ch + (han ? 'h' : 'c'), 256, 256, (c, W) => { const r = W / 2, Rr = r / Math.cos(Math.PI / 8), gr = c.createRadialGradient(r * .8, r * .7, 10, r, r, r); gr.addColorStop(0, '#fbecca'); gr.addColorStop(1, '#ebc98f'); c.fillStyle = gr; c.fillRect(0, 0, W, W);
      c.strokeStyle = ink; c.lineWidth = 10; c.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; c[k ? 'lineTo' : 'moveTo'](r + Math.cos(a) * Rr * .8, r + Math.sin(a) * Rr * .8); } c.closePath(); c.stroke();
      c.fillStyle = ink; c.font = '900 136px "Noto Serif KR","Shippori Mincho B1","Noto Serif CJK JP",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, r, r + 8); }), roughness: .45 });
    const tg = new T.CircleGeometry(R * .95, 8); tg.rotateZ(Math.PI / 8);   // octagon flat-topped; UVs re-mapped so the text stays upright
    { const P = tg.attributes.position, UV = tg.attributes.uv; for (let k = 0; k < P.count; k++) UV.setXY(k, P.getX(k) / (2 * R * .95) + .5, P.getY(k) / (2 * R * .95) + .5); }
    const top = mesh(tg, face); top.rotation.set(-Math.PI / 2, 0, turn); top.position.y = .362; top.castShadow = false; g.add(top);
    g.scale.setScalar(s); return g;
  }
  // a Gzhel porcelain piece (ugolki): glazed puck, the face painted with a cobalt (or white) eight-stroke rose, a band and a dot ring
  function gzhelPiece(white, s = 1) {
    const g = new T.Group(), body = white ? 0xf3f6fd : 0x1d47a6;
    g.add(puck(.62, .3, C(body, { roughness: .16 }), .38));
    const face = M({ map: X.canvasTex('ic-gz' + (white ? 'w' : 'b'), 256, 256, (c, W) => {
      const r = W / 2, ink = white ? ['#0f2f86', '#2152b5', '#86a3e2'] : ['#ffffff', '#e8eefb', '#9fb6e6'];
      const gr = c.createRadialGradient(r * .8, r * .7, 8, r, r, r); gr.addColorStop(0, white ? '#ffffff' : '#3561c4'); gr.addColorStop(1, white ? '#e6ecf8' : '#173c96');
      c.fillStyle = gr; c.fillRect(0, 0, W, W);
      c.strokeStyle = ink[1]; c.lineWidth = 9; c.beginPath(); c.arc(r, r, r * .8, 0, 7); c.stroke();
      c.fillStyle = ink[1]; for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; c.beginPath(); c.arc(r + Math.cos(a) * r * .9, r + Math.sin(a) * r * .9, 3.2, 0, 7); c.fill(); }
      const petal = (len, wid, rot) => { c.save(); c.translate(r, r); c.rotate(rot); const lg = c.createLinearGradient(-wid, 0, wid, 0); lg.addColorStop(0, ink[0]); lg.addColorStop(.55, ink[1]); lg.addColorStop(1, ink[2]); c.fillStyle = lg;
        c.beginPath(); c.moveTo(0, -6); c.bezierCurveTo(-wid * 1.3, -len * .3, -wid, -len * .8, 0, -len); c.bezierCurveTo(wid, -len * .8, wid * 1.3, -len * .3, 0, -6); c.fill(); c.restore(); };
      for (let k = 0; k < 8; k++) petal(r * .66, r * .2, k * Math.PI / 4);
      c.fillStyle = white ? '#f6f8fe' : '#2a56b8'; c.beginPath(); c.arc(r, r, r * .22, 0, 7); c.fill();
      for (let k = 0; k < 5; k++) petal(r * .3, r * .09, k * 2 * Math.PI / 5 + .4);
      c.fillStyle = ink[0]; c.beginPath(); c.arc(r, r, r * .07, 0, 7); c.fill();
    }), roughness: .15 });
    const top = mesh(new T.CircleGeometry(.5, 48), face); top.rotation.x = -Math.PI / 2; top.position.y = .302; top.castShadow = false; g.add(top);
    g.scale.setScalar(s); return g;
  }
  function pin(hex, s = 1) { const g = new T.Group(); g.add(at(ball(.3, gloss(hex)), 0, .3, 0)); g.scale.setScalar(s); return g; }
  // パールめぐり (2026-12-11): the pearls and the twisted gold silk cord, shared by its icon scene and its floating piece.
  // cord(key, ru): the cord's plies as diagonal bands that wrap both ways round a tile, the tile repeated ru times along the tube
  // (TubeGeometry / TorusGeometry: u runs along, v round) so the twist stays near 45°
  function pearlKit() {
    const orient = X.canvasTex('icprl-orient', 128, 128, (c, W, H) => {   // the white pearl's orient: cream with a faint rose and a faint green-blue glow
      const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#fffdf8'); gr.addColorStop(.42, '#fff6ee'); gr.addColorStop(.62, '#fbe6e4'); gr.addColorStop(.82, '#eef3ef'); gr.addColorStop(1, '#fbf6ee');
      c.fillStyle = gr; c.fillRect(0, 0, W, H); });
    const white = M({ color: 0xfffaf2, map: orient, roughness: .16, clearcoat: 1, clearcoatRoughness: .08, bump: false });
    const black = C(0x262a33, { roughness: .1, metalness: .25, clearcoat: 1, clearcoatRoughness: .03 });
    const cord = (key, ru) => { const t = X.canvasTex(key, 64, 64, (c, W, H) => {
      c.fillStyle = '#c9a25a'; c.fillRect(0, 0, W, H); c.lineCap = 'butt';
      for (let k = -3; k <= 3; k++) { const x = k * W / 3;
        c.strokeStyle = '#f2cf7a'; c.lineWidth = W / 3 * .66; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + W, H); c.stroke();
        c.strokeStyle = 'rgba(255,244,206,.85)'; c.lineWidth = W / 3 * .16; c.beginPath(); c.moveTo(x - W * .05, 0); c.lineTo(x + W * .95, H); c.stroke(); } }, 1);
      t.repeat.set(ru, 1); return M({ map: t, roughness: .42, metalness: .35, bumpScale: .02 }); };
    return { white, black, cord };
  }

  /* the star piece(s) of an icon scene (marked HERO there), taken out of it with their place and turn in the scene kept (keys: which
     marks; fn(h, g) may move them), then set on the floor and turned as the icon shows them (the piece render turns its model by −.5) */
  function heroes(id) {
    const s = ICONS[id](), out = {}; s.updateMatrixWorld(true); const list = [];
    s.traverse(o => { if (o.userData.hero) list.push(o); });
    list.forEach(o => { o.matrixWorld.decompose(o.position, o.quaternion, o.scale); o.parent.remove(o); out[o.userData.hero] = o; });
    return out;
  }
  function fromIcon(id, keys = [1], fn) {
    const h = heroes(id), g = new T.Group(); keys.forEach(k => { if (h[k]) g.add(h[k]); });
    if (fn) fn(h, g);
    const w = new T.Group(), r = new T.Group(); r.add(g); r.rotation.y = Math.PI / 4 + .5; w.add(r);
    w.updateMatrixWorld(true); const b = new T.Box3().setFromObject(r), c = b.getCenter(new T.Vector3());
    r.position.set(-c.x, -b.min.y, -c.z); return w;
  }
  const PIECES = {
    molereversi: () => { const g = new T.Group(), ring = mesh(new T.CylinderGeometry(.62, .66, .14, 32), C(0x4aab36, { roughness: .7 })); ring.position.y = .07; g.add(ring);
      const hole = mesh(new T.CircleGeometry(.4, 32), C(0x2a190e, { roughness: 1 })); hole.rotation.x = -Math.PI / 2; hole.position.y = .142; g.add(hole);
      g.add(at(mrMole(3, 1.25), 0, -.28, 0)); return g; },
    die: () => die(1.2),
    shogi: () => at(shogiPiece('王', 1.4, undefined, true), 0, 0, 0, -.25, 0, 0),   // (2026-12-09: the real sets' brush 王, as the shogi icon)
    shogi2: () => at(shogiPiece('飛', 1.3, '#f3d08a'), 0, 0, 0, -.25, 0, .12),
    knight: () => knight(C(0xe6dece, { roughness: .32 }), 1),
    knightB: () => knight(C(0x26232a, { roughness: .3 }), 1),
    pawn: () => pawnChess(C(0x26232a, { roughness: .3 }), 1.1),
    disc: () => at(revDisc(1.3), 0, 0, 0, .5, 0, .2),
    stoneB: () => goStone(true, 1.3), stoneW: () => goStone(false, 1.3),
    checker: () => at(checker(0xe94040, 1.2), 0, 0, 0, .3, 0, 0),
    c4: () => at(c4disc(0xffc928, 1.2), 0, 0, 0, Math.PI / 2.4, 0, 0),
    gem: () => gem(0x3cb4ff, 1.6), gem2: () => gem(0xff5d8f, 1.6),
    tile: () => numTile(7, 1.3, '#ffffff', '#ff5d8f'),
    bgChecker: () => at(checker(0x5a2a1a, 1.2), 0, 0, 0, -.3, 0, .2),
    // the newer games' signature pieces (2026-11): same toy look as above
    xq: () => at(xqPiece('帥', true, 1.3), 0, 0, 0, .5, 0, .15),
    jg: () => at(jgPiece('楚', false, 1.3), 0, 0, 0, .5, 0, .15),
    taflKing: () => taflPiece(0xf2e6cc, 1.3, true),
    gzhel: () => at(gzhelPiece(true, 1.3), 0, 0, 0, .55, 0, -.2),
    gzhelB: () => at(gzhelPiece(false, 1.2), 0, 0, 0, .5, 0, .25),
    king: () => {   // checkers: two stacked red checkers with a gold crown
      const k = new T.Group(); k.add(at(checker(0xc8202a, 1), 0, 0, 0)); k.add(at(checker(0xc8202a, 1), 0, .3, 0));
      const gold = gloss(0xf2c94c), band = mesh(new T.CylinderGeometry(.3, .32, .14, 32, 1, true), gold); band.position.y = .66; k.add(band);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, c = mesh(new T.ConeGeometry(.075, .2, 12), gold); c.position.set(Math.cos(a) * .3, .82, Math.sin(a) * .3); k.add(c); }
      k.scale.setScalar(1.3); return at(k, 0, 0, 0, .3, 0, -.15);
    },
    hexRed: () => { const p = puck(.5, .28, gloss(0xd2301f), .45); p.scale.setScalar(1.6); return at(grp(p), 0, 0, 0, .55, 0, .2); },
    agonQueen: () => {   // agon: the bone queen (hexagonal piece) with a gold crown
      const q = new T.Group(), body = mesh(new T.CylinderGeometry(.62, .66, .32, 6, 1), C(0xf2ead6, { roughness: .35 })); body.rotation.y = Math.PI / 6; body.position.y = .16; q.add(body);
      const lip = mesh(new T.CylinderGeometry(.5, .6, .08, 6, 1), C(0xc9b892, { roughness: .35 })); lip.rotation.y = Math.PI / 6; lip.position.y = .36; q.add(lip);
      const cr = crown(gloss(0xf2c94c), gloss(0x6c1a1c), .78); cr.position.y = .4; q.add(cr);
      q.scale.setScalar(1.35); return at(q, 0, 0, 0, .3, 0, -.15);
    },
    urPiece: () => {   // ur: a shell piece with five lapis dots
      const c = new T.Group(); c.add(puck(.62, .26, C(0xeee4cc, { roughness: .45 }), .5));
      const dm = C(0x2a3fa8, { roughness: .4 }); [[0, 0], [-.27, -.27], [.27, -.27], [-.27, .27], [.27, .27]].forEach(([x, z]) => { const d = mesh(new T.CylinderGeometry(.08, .08, .04, 16), dm); d.position.set(x, .26, z); c.add(d); });
      c.scale.setScalar(1.4); return at(c, 0, 0, 0, .6, 0, .2);
    },
    urDie: () => {   // ur: the tetrahedral die, white tip up
      const dg = new T.Group(), body = C(0xd9cba8, { roughness: .45 }), V = [[0, 1, 0], [.943, -.333, 0], [-.471, -.333, .816], [-.471, -.333, -.816]].map(v => new T.Vector3(...v).multiplyScalar(.62));
      const tet = new T.BufferGeometry().setFromPoints([V[1], V[2], V[3], V[0], V[2], V[1], V[0], V[3], V[2], V[0], V[1], V[3]]); tet.computeVertexNormals();
      dg.add(mesh(tet, body)); const tip = mesh(new T.SphereGeometry(.13, 16, 10), C(0xf6f0e2, { roughness: .3 })); tip.position.copy(V[0]).multiplyScalar(.92); dg.add(tip);
      const lap = mesh(new T.SphereGeometry(.07, 12, 8), C(0x2a3fa8, { roughness: .3 })); lap.position.copy(V[0]).multiplyScalar(1.02); dg.add(lap);
      dg.scale.setScalar(1.6); return at(dg, 0, 0, 0, .3, .5, .25);
    },
    woodBall: () => ball(.62, M({ map: X.wood('pfb', '#c8915a', '#7a4a22'), roughness: .75 })),   // fanorona: a matte wooden ball
    coin: () => {   // alquerque: a brass coin with an enamel star
      const g = new T.Group(); g.add(puck(.62, .2, C(0xd9a640, { roughness: .25, metalness: .6 }), .4));
      const face = M({ map: X.canvasTex('p-coin', 256, 256, (c, W) => { const r = W / 2; c.fillStyle = '#e8bd55'; c.fillRect(0, 0, W, W); c.strokeStyle = '#a3741f'; c.lineWidth = 10; c.beginPath(); c.arc(r, r, r * .82, 0, 7); c.stroke();
        c.fillStyle = '#1d3f9a'; c.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 - Math.PI / 2, rr = k % 2 ? r * .3 : r * .62; c[k ? 'lineTo' : 'moveTo'](r + rr * Math.cos(a), r + rr * Math.sin(a)); } c.closePath(); c.fill(); }), roughness: .3, metalness: .4 });
      const top = mesh(new T.CircleGeometry(.56, 40), face); top.rotation.x = -Math.PI / 2; top.position.y = .202; g.add(top);
      g.scale.setScalar(1.35); return at(g, 0, 0, 0, .6, 0, -.2);
    },
    card: () => {   // solitaire / blackjack: the Ace of spades, a chunky toy card
      const tex = X.canvasTex('p-card', 256, 352, (c, W, H) => { c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, W, H); c.fillStyle = '#1f1f26'; c.font = 'bold 96px Georgia, serif'; c.textBaseline = 'top'; c.textAlign = 'left'; c.fillText('A', 20, 14); c.font = '230px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♠', W / 2 + 10, H * .6); });
      const b = rbox(1.5, .16, 2.1, .12, C(0xf3ead6, { roughness: .4 })), f = mesh(new T.PlaneGeometry(1.36, 1.96), M({ map: tex, roughness: .35 })); f.rotation.x = -Math.PI / 2; f.position.y = .165;
      return at(grp(b, f), 0, 0, 0, 1.0, .3, -.15);
    },
    cardH: () => {   // baccarat: the King of hearts
      const tex = X.canvasTex('p-cardh', 256, 352, (c, W, H) => { c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, W, H); c.fillStyle = '#c0232e'; c.font = 'bold 96px Georgia, serif'; c.textBaseline = 'top'; c.textAlign = 'left'; c.fillText('K', 20, 14); c.font = '230px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♥', W / 2 + 10, H * .6); });
      const b = rbox(1.5, .16, 2.1, .12, C(0xf3ead6, { roughness: .4 })), f = mesh(new T.PlaneGeometry(1.36, 1.96), M({ map: tex, roughness: .35 })); f.rotation.x = -Math.PI / 2; f.position.y = .165;
      return at(grp(b, f), 0, 0, 0, 1.0, -.35, .2);
    },
    chip: () => {   // poker: a red toy chip
      const tex = X.canvasTex('p-chip', 256, 256, (c, W, H) => { c.fillStyle = '#c8203a'; c.beginPath(); c.arc(W / 2, H / 2, W / 2, 0, 7); c.fill(); c.fillStyle = '#f7f1e3'; for (let i = 0; i < 8; i++) { c.save(); c.translate(W / 2, H / 2); c.rotate(i * Math.PI / 4); c.fillRect(-14, -W / 2, 28, 34); c.restore(); }
        c.fillStyle = '#f6f1e4'; c.beginPath(); c.arc(W / 2, H / 2, W * .3, 0, 7); c.fill(); c.strokeStyle = '#c8203a'; c.lineWidth = 6; c.setLineDash([12, 8]); c.beginPath(); c.arc(W / 2, H / 2, W * .25, 0, 7); c.stroke(); });
      const p = puck(.62, .2, gloss(0xc8203a), .35), top = mesh(new T.CircleGeometry(.56, 40), M({ map: tex, roughness: .3 })); top.rotation.x = -Math.PI / 2; top.position.y = .203;
      const g = grp(p, top); g.scale.setScalar(1.4); return at(g, 0, 0, 0, .7, 0, .25);
    },
    block: () => {   // samegame: an orange mid-century block with a cream triangle
      const tex = X.canvasTex('p-sgblk', 256, 256, (c, W) => { c.fillStyle = '#d9622b'; c.fillRect(0, 0, W, W); c.fillStyle = 'rgba(242,234,219,.9)'; c.beginPath(); c.moveTo(W / 2, 56); c.lineTo(200, 192); c.lineTo(56, 192); c.closePath(); c.fill(); });
      const b = rbox(1, .6, 1, .18, C(0xd9622b, { roughness: .35 })), top = mesh(new T.PlaneGeometry(.8, .8), M({ map: tex, roughness: .45 })); top.rotation.x = -Math.PI / 2; top.position.y = .605;
      const g = grp(b, top); g.scale.setScalar(1.3); return at(g, 0, 0, 0, .4, .35, -.25);
    },
    key: () => {   // jailbreak: the gold cell key
      const gold = C(0xffcd3c, { roughness: .2, metalness: .7 }), k = new T.Group();
      k.add(mesh(new T.TorusGeometry(.3, .1, 12, 28), gold)); k.add(at(mesh(new T.BoxGeometry(.7, .14, .14), gold), .58, 0, 0)); k.add(at(mesh(new T.BoxGeometry(.12, .26, .14), gold), .82, -.14, 0));
      k.scale.setScalar(1.3); return at(k, 0, 0, 0, -.5, 0, .5);
    },
    dotBar: () => {   // dots and boxes: two dots joined by a blue line
      const g = new T.Group(), blue = gloss(0x36b4ff); g.add(at(pin(0x2b3044, 1.2), -.65, 0, 0)); g.add(at(pin(0x2b3044, 1.2), .65, 0, 0));
      g.add(at(rbox(1.3, .26, .3, .12, blue), 0, .23, 0)); g.scale.setScalar(1.1); return at(g, 0, 0, 0, .3, .3, -.2);
    },
    // (2026-12-09 ユーザー「トップロゴに掲載されてないゲームのコマも載るように」) every other game's piece: most are the star piece of the
    // game's own icon scene, taken out of it (HERO marks it there) and turned as it is in the icon; the rest are built here
    speedsudoku: () => fromIcon('speedsudoku', [1, 2], h => { h[1].position.set(0, 0, 0); h[1].rotation.set(.3, -Math.PI / 4, -.15); h[2].scale.setScalar(.62); h[2].position.set(.95, .55, .55); h[2].rotation.set(0, -.5, -.15); }),
    mathcross: () => at(numTile('+', 1.3, '#5b6abf', '#ffffff'), 0, 0, 0, .35, .5, -.2),   // (turned .5: the + upright in the render)
    slither: () => {   // a cream "3" inside a ring of the loop's glossy teal tube
      const g = new T.Group(), ink = C(0x2f7f86, { roughness: .16, clearcoat: 1, clearcoatRoughness: .06 }), e = .78, y = .16;
      g.add(at(numTile(3, .95, '#fbf7ee', '#2c3a40'), 0, 0, 0, 0, .5, 0));
      const P = [[-e, -e], [e, -e], [e, e], [-e, e]];
      P.forEach((a, k) => { const b = P[(k + 1) % 4], A = new T.Vector3(a[0], y, a[1]), B = new T.Vector3(b[0], y, b[1]), m = mesh(new T.CylinderGeometry(.13, .13, A.distanceTo(B), 18, 1), ink);
        m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.add(m); g.add(at(ball(.13, ink), a[0], y, a[1])); });
      g.scale.setScalar(1.2); return at(grp(g), 0, 0, 0, .35, 0, -.15);
    },
    hitofude: () => {   // (2026-12-10) a whole five-pointed star drawn in one stroke as the icon's pink neon tube, stood up: a hot core in the tube,
      // a soft halo, the points lit rings, the pen's white bead at the top (the icon's half-drawn star read as a scribble on its own)
      const g = new T.Group(), LC = 0xff4aa6, N = (col, o) => new T.MeshBasicMaterial(Object.assign({ color: col, toneMapped: false }, o || {}));
      const coreL = N(new T.Color(LC).lerp(new T.Color(0xffffff), .5)), tubeL = N(LC), haloL = N(LC, { transparent: true, opacity: .17, depthWrite: false, blending: T.AdditiveBlending });
      const P = [0, 1, 2, 3, 4].map(k => { const a = Math.PI / 2 + k * Math.PI * 2 / 5; return new T.Vector3(Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0); });
      const tube = (A, B, r, m, z) => { const t = mesh(new T.CylinderGeometry(r, r, A.distanceTo(B), 16, 1), m); t.position.copy(A).add(B).multiplyScalar(.5); t.position.z += z; t.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); t.castShadow = false; return t; };
      [0, 2, 4, 1, 3, 0].forEach((k, i, o) => { if (!i) return; const A = P[o[i - 1]], B = P[k]; g.add(tube(A, B, .045, coreL, .02), tube(A, B, .11, tubeL, 0), tube(A, B, .2, haloL, 0)); });
      P.forEach(p => { const r = mesh(new T.TorusGeometry(.2, .06, 14, 40), tubeL); r.position.copy(p); r.castShadow = false; g.add(r); const d = mesh(new T.CircleGeometry(.15, 32), coreL); d.position.copy(p); d.position.z += .01; g.add(d); });
      const bead = ball(.17, N(0xfff0f8)); bead.castShadow = false; bead.position.copy(P[0]); bead.position.z += .12; g.add(bead);
      return at(g, 0, 0, 0, -.12, .5, 0);
    },
    mines: () => fromIcon('mines'),
    nobiru: () => fromIcon('nobiru'),
    hashi: () => fromIcon('hashi', [1, 2]),
    zeroone: () => fromIcon('zeroone', [1, 2]),
    sumcross: () => fromIcon('sumcross'),
    quilt: () => fromIcon('quilt'),
    gallery: () => fromIcon('gallery'),
    potion: () => {   // まぜまぜポーション (2026-12-20): a round flask of violet potion, corked under red wax, a gold band on its neck, two sparkles
      const g = new T.Group(), glass = M({ color: 0xe6f0fb, roughness: .04, transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide });
      const vi = C(0x8b4fd2, { roughness: .18, emissive: 0x8b4fd2, emissiveIntensity: .16 });
      g.add(at(mesh(new T.SphereGeometry(.47, 32, 20, 0, Math.PI * 2, Math.PI * .38, Math.PI * .62), vi), 0, .5, 0));
      const lid = mesh(new T.CircleGeometry(Math.sin(Math.PI * .38) * .47, 32), vi); g.add(at(lid, 0, .5 + Math.cos(Math.PI * .38) * .47, 0, -Math.PI / 2, 0, 0));
      const bl = mesh(new T.SphereGeometry(.52, 32, 22), glass); bl.castShadow = false; g.add(at(bl, 0, .52, 0));
      const nk = mesh(new T.CylinderGeometry(.15, .18, .42, 22, 1, true), glass); nk.castShadow = false; g.add(at(nk, 0, 1.18, 0));
      g.add(at(mesh(new T.TorusGeometry(.16, .03, 8, 24), C(0xffffff, { roughness: .08, transparent: true, opacity: .75 })), 0, 1.39, 0, Math.PI / 2, 0, 0));
      g.add(at(mesh(new T.CylinderGeometry(.15, .12, .26, 18), C(0xc68b4c, { roughness: .85 })), 0, 1.5, 0));
      const sw = mesh(new T.SphereGeometry(.19, 20, 10, 0, Math.PI * 2, 0, Math.PI * .5), C(0x9c2b35, { roughness: .45 })); sw.scale.y = .55; g.add(at(sw, 0, 1.62, 0));   // red wax over the cork
      g.add(at(mesh(new T.TorusGeometry(.17, .025, 8, 24), C(0xd9a640, { roughness: .3, metalness: .7 })), 0, 1.02, 0, Math.PI / 2, 0, 0));   // a gold band round the neck
      const spk = C(0xfff1b8, { emissive: 0xffd970, emissiveIntensity: 1.4 }); [[.42, 1.25, .1, .08], [-.4, .95, .25, .06]].forEach(([x, y, z, r]) => { const o = mesh(new T.OctahedronGeometry(r, 0), spk); o.scale.y = 1.6; o.castShadow = false; g.add(at(o, x, y, z)); });
      return at(g, 0, 0, 0, 0, 0, .12); },
    camp: () => fromIcon('camp'),
    hotaru: () => fromIcon('hotaru'),
    pearl: () => {   // パールめぐり (2026-12-11): a big white pearl threaded on a short loop of the twisted gold cord, a little black pearl on
      // the loop behind it (the icon's cord is one tube round the whole patch, so the piece is built here)
      const g = new T.Group(), P = pearlKit(), R = .66;
      const ring = mesh(new T.TorusGeometry(R, .075, 14, 72), P.cord('icprl-cordp', 9)); ring.rotation.x = Math.PI / 2; g.add(ring);
      g.add(at(ball(.5, P.white, .94), 0, 0, R, 0, .4, 0));
      g.add(at(ball(.3, P.black, .94), 0, 0, -R));
      g.scale.setScalar(1.15); return at(grp(g), 0, 0, 0, .35, 0, -.12);
    },
    cube4: () => {   // a post on its plywood foot with a black and a white bead on it, a gold one coming down
      const g = new T.Group(), post = C(0xefd6a6, { roughness: .45 });
      g.add(puck(.62, .2, M({ map: X.wood('icc4b', '#d9ae74', '#b0814a'), roughness: .5 }), .4));
      g.add(at(mesh(new T.CylinderGeometry(.07, .07, 2.3, 14), post), 0, 1.3, 0));
      [[C(0x1d1b1a, { roughness: .25, clearcoat: .9 }), .56], [C(0xf8f0e0, { roughness: .45 }), 1.28], [C(0xf2b632, { roughness: .2, metalness: .3, clearcoat: 1 }), 2.3]].forEach(([m, y]) => { const b = mesh(new T.SphereGeometry(.4, 28, 18), m); b.scale.y = .9; b.position.y = y; g.add(b); });
      g.scale.setScalar(1.1); return g;
    },
    blackhole: () => fromIcon('blackhole'),
    neonmirror: () => fromIcon('neonmirror', [1], (h, g) => {   // the pink neon mirror standing on its dark glass tile
      h[1].position.set(0, .2, 0); h[1].traverse(o => { if (o.material && o.material.transparent) { o.material = o.material.clone(); o.material.opacity = .9; } });
      g.add(at(rbox(1.3, .2, 1.3, .14, C(0x2a2046, { roughness: .2 }), true), 0, 0, 0, 0, Math.PI / 4, 0)); }),
    vanished: () => fromIcon('vanished'),
    hitblow: () => fromIcon('hitblow'),
    peg: () => {   // the big blue glass marble sitting in a cupped hole of the walnut board
      const g = new T.Group(); g.add(puck(.72, .34, M({ map: softWood('icpgs', '#8a5430', '#4a2a14'), roughness: .4 }), .4));
      const cup = mesh(new T.CircleGeometry(.5, 40), M({ map: X.canvasTex('p-pgcup', 128, 128, (c, W) => { const gr = c.createRadialGradient(W * .45, W * .45, 4, W / 2, W / 2, W / 2); gr.addColorStop(0, '#120802'); gr.addColorStop(.8, '#2a1406'); gr.addColorStop(1, '#5a3418'); c.fillStyle = gr; c.fillRect(0, 0, W, W); }), roughness: .6 }));
      cup.rotation.x = -Math.PI / 2; cup.position.y = .342; cup.castShadow = false; g.add(cup);
      const m = ball(.5, C(0x3d7fe0, { roughness: .08 })); m.position.y = .7; g.add(m);
      const hl = ball(.1, M({ color: 0xffffff, roughness: .05, emissive: 0xffffff, emissiveIntensity: .4 })); hl.position.set(-.2, .98, .18); g.add(hl);
      g.scale.setScalar(1.2); return g;
    },   // (tipped: the white swirl in sight)
    diamond: () => {   // two glossy glass marbles, the red one leaning on the blue
      const g = new T.Group(), glass = col => C(col, { roughness: .04, metalness: .25 }), hi = C(0xffffff, { roughness: .1 });
      const marble = (col, r, x, z) => { g.add(at(ball(r, glass(col)), x, r, z)); g.add(at(ball(r * .25, hi, .6), x - r * .28, r * 1.5, z + r * .24)); };
      marble(0x2f6fd0, .42, .5, -.42); marble(0xd8433b, .58, -.12, .12);
      return g;
    },
    konane: () => {   // the rough beach pebbles: a basalt one resting on a coral one
      const g = new T.Group(), peb = (white, sx, sy, sz) => { const m = ball(.5, C(white ? 0xe9e1cf : 0x24221f, { roughness: white ? .9 : .7 })); m.scale.set(sx, sy, sz); return m; };
      g.add(at(peb(true, 1.05, .42, .92), .25, .2, .1, 0, .4, 0)); g.add(at(peb(false, 1.0, .44, 1.12), -.22, .52, -.08, .1, -.3, -.22));
      g.scale.setScalar(1.3); return g;
    },
    patolli: () => fromIcon('patolli', [1], h => {   // the red pebble, and a black bean with its white mark beside it
      h[1].position.set(0, 0, 0); h[1].rotation.set(0, 0, 0);
      const b = new T.Group(), m = ball(.3, C(0x1a1613, { roughness: .35 }), .55); m.scale.z = 1.5; m.position.y = .17; b.add(m); const d = ball(.07, C(0xfbf6ea, { roughness: .5 }), .5); d.position.y = .33; b.add(d);
      b.scale.setScalar(1.15); h[1].parent.add(at(b, .72, 0, .48, 0, .7, 0)); }),
    senet: () => fromIcon('senet', [1, 2], h => { h[1].position.set(0, .62 * 1.3, 0); h[1].rotation.set(0, 0, Math.PI / 2); h[2].position.set(.15, 0, -1.05); }),   // the ivory spool on its side, the ebony cone
    latrunculi: () => fromIcon('latrunculi'),
    chaturaji: () => fromIcon('chaturaji'),
    amazons: () => fromIcon('amazons'),
    breakthrough: () => fromIcon('breakthrough'),
    uttt: () => fromIcon('uttt'),
    foxgeese: () => fromIcon('foxgeese'),
    domino: () => fromIcon('domino'),
    golf: () => fromIcon('golf', [1], h => {   // the dimpled ball sitting on a red tee
      const t = new T.Group(), red = C(0xe8323a, { roughness: .3 }); t.add(at(mesh(new T.CylinderGeometry(.05, .03, .5, 14), red), 0, .25, 0)); t.add(at(mesh(new T.CylinderGeometry(.22, .06, .14, 24), red), 0, .55, 0));
      h[1].position.set(0, .62 + .55, 0); h[1].parent.add(t); }),
    icereversi: () => {   // a floe of glossy blue ice with a reversi disc slid onto it
      const g = new T.Group(), sh = new T.Shape(); let sd = 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, rr = .95 + (r() - .5) * .3; k ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } sh.closePath();
      const geo = new T.ExtrudeGeometry(sh, { depth: .2, bevelEnabled: true, bevelThickness: .08, bevelSize: .08, bevelSegments: 3 }); geo.rotateX(-Math.PI / 2); geo.translate(0, .08, 0); geo.computeVertexNormals();
      g.add(mesh(geo, C(0x6fc0e4, { roughness: .06, clearcoat: 1, clearcoatRoughness: .05 })));
      const frost = mesh(new T.CircleGeometry(.5, 32), M({ map: X.canvasTex('p-irfrost', 128, 128, (c, W) => { const gr = c.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, W); }), transparent: true, depthWrite: false, roughness: .5 }));
      frost.rotation.x = -Math.PI / 2; frost.position.set(-.35, .365, .3); frost.castShadow = false; g.add(frost);
      g.add(at(revDisc(.95, 'w'), .15, .36, -.1, .08, 0, -.05));
      g.scale.setScalar(1.15); return g;
    },
    ludo: () => fromIcon('ludo'),
    carrom: () => fromIcon('carrom', [2, 3, 1], h => {   // the men stacked, the red queen on top
      [h[2], h[3], h[1]].forEach((o, i) => { o.scale.setScalar(1.4); o.position.set(i % 2 ? .1 : -.06, i * .24 * 1.4, i === 2 ? .08 : 0); o.rotation.set(0, i, 0); }); h[1].scale.setScalar(1.1); h[1].position.y = 2 * .24 * 1.4; }),
    crokinole: () => fromIcon('crokinole', [1], h => {   // the red disc, and one of the brass pegs with its rubber ring
      h[1].position.set(0, 0, 0); h[1].rotation.set(.12, 0, -.1);
      const p = new T.Group(); p.add(at(mesh(new T.CylinderGeometry(.07, .07, .36, 16), C(0xd4a64e, { roughness: .25, metalness: 1 })), 0, .18, 0)); p.add(at(mesh(new T.CylinderGeometry(.11, .11, .16, 18), C(0x161616, { roughness: .8 })), 0, .1, 0));
      p.scale.setScalar(1.75); h[1].parent.add(at(p, .55, 0, -.62)); }),
    hockey: () => fromIcon('hockey', [1], h => { h[1].position.set(0, 0, 0); h[1].parent.add(at(puck(.3, .12, C(0xf6f4ee, { roughness: .3 }), .4), .62, 0, .5)); }),
    botao: () => fromIcon('botao'),
    blackjack: () => {   // a short stack of the table's chips: green, gold, black on top
      const g = new T.Group(); [['bjg', '#1d8b52', '#f7f1e3', '#eef3e6', 0x1d8b52], ['bjy', '#d9a93a', '#2a1f08', '#fbf3dc', 0xd9a93a, true], ['bjk', '#23262e', '#e8c66e', '#f1ede2', 0x23262e]]
        .forEach((c, i) => g.add(at(pcChip(...c), (i % 2 ? .05 : -.03), i * .2, (i === 1 ? .04 : 0), 0, i * .9, 0)));
      g.scale.setScalar(1.35); return at(grp(g), 0, 0, 0, .3, 0, .15);
    },
    guandan: () => fromIcon('guandan'),
    hearts: () => fromIcon('hearts'),
    liarsdice: () => fromIcon('liarsdice', [1, 2], h => { h[2].position.x += .45; h[2].position.z -= .35; }),
    bridge: () => fromIcon('bridge', [1, 2], (h, g) => { g.rotation.x = .45; g.scale.setScalar(1.3); }),   // the gold 4♠ contract token, tipped up
    hanafuda: () => fromIcon('hanafuda'),
    riichi: () => fromIcon('riichi'),
    gbmj: () => fromIcon('gbmj'),
    shanghai: () => fromIcon('shanghai'),
  };

  /* ---------- icon scenes ---------- */
  // square, chunky base (seen corner-on it reads as a diamond). Its pieces are placed at y = .5 and lifted by BASE_H - .5
  const BASE_H = 1.05;
  function boardChunk(n, size, topMat, sideMat, lines, h) {
    const g = new T.Group(), inner = new T.Group();
    g.add(rbox(size, BASE_H, size, .3, sideMat, true));
    const top = mesh(new T.PlaneGeometry(size - .5, size - .5), topMat); top.rotation.x = -Math.PI / 2; top.position.y = BASE_H + .004; g.add(top);
    g.userData.lift = BASE_H - (h || .5);
    return g;
  }
  // wrap a scene: everything added after the base is lifted onto its top
  function lifted(base, ...items) { const L = new T.Group(); L.position.y = base.userData.lift || 0; items.forEach(i => L.add(i)); base.add(L); return base; }
  function plinth(size, mat) { const b = new T.Group(); b.add(rbox(size, BASE_H, size, .3, mat, true)); b.userData.lift = BASE_H; return b; }
  const gridMat = (key, base, line, n, opt = {}) => M({ map: X.canvasTex('icg-' + key, 512, 512, (g, W) => {
    g.fillStyle = base; g.fillRect(0, 0, W, W); g.strokeStyle = line; g.lineWidth = opt.lw || 14; g.lineCap = 'round';
    const pad = opt.points ? W / (n * 2) : 0, st = opt.points ? (W - 2 * pad) / (n - 1) : W / n;
    for (let i = opt.points ? 0 : 1; i < (opt.points ? n : n); i++) { const p = pad + i * st; g.beginPath(); g.moveTo(p, opt.points ? pad : 0); g.lineTo(p, opt.points ? W - pad : W); g.stroke(); g.beginPath(); g.moveTo(opt.points ? pad : 0, p); g.lineTo(opt.points ? W - pad : W, p); g.stroke(); }
    if (opt.check) { const s = W / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if ((x + y) % 2) { g.fillStyle = opt.check; g.fillRect(x * s, y * s, s, s); } }
  }), roughness: .5 });

  /* ---------- playing cards of the card-game icons (2026-12-09, ユーザー「カードゲームのアイコンに立体感が少ないので、カードを立てるなどして」):
     the cards stand up on the felt (leaning back toward the corner-on camera, or held up as a fanned hand) instead of lying flat.
     Faces are drawn with paths (no font glyphs for the suits): corner indices at both ends, pip layouts, a crown on the court cards. */
  const PC_W = 1.4, PC_L = 1.96, PC_RED = '#c4202f', PC_BLK = '#1d1e26';
  function pcPip(c, su, x, y, s, flip) {   // a suit symbol about s px tall, centred on (x, y): 0 ♠ 1 ♥ 2 ♦ 3 ♣
    c.save(); c.translate(x, y); if (flip) c.rotate(Math.PI); c.scale(s / 100, s / 100); c.fillStyle = su === 1 || su === 2 ? PC_RED : PC_BLK; c.beginPath();
    if (su === 1) { c.moveTo(0, 44); c.bezierCurveTo(-64, 2, -54, -56, 0, -24); c.bezierCurveTo(54, -56, 64, 2, 0, 44); }
    else if (su === 2) { c.moveTo(0, -50); c.quadraticCurveTo(14, -18, 38, 0); c.quadraticCurveTo(14, 18, 0, 50); c.quadraticCurveTo(-14, 18, -38, 0); c.quadraticCurveTo(-14, -18, 0, -50); }
    else if (su === 0) { c.moveTo(0, -48); c.bezierCurveTo(40, -12, 62, 4, 38, 24); c.bezierCurveTo(22, 36, 8, 30, 4, 20); c.quadraticCurveTo(8, 40, 20, 50); c.lineTo(-20, 50); c.quadraticCurveTo(-8, 40, -4, 20); c.bezierCurveTo(-8, 30, -22, 36, -38, 24); c.bezierCurveTo(-62, 4, -40, -12, 0, -48); }
    else { [[0, -22], [-24, 10], [24, 10]].forEach(([px, py]) => { c.moveTo(px + 22, py); c.arc(px, py, 22, 0, 7); }); c.fill(); c.beginPath(); c.moveTo(-4, 8); c.quadraticCurveTo(-6, 40, -20, 50); c.lineTo(20, 50); c.quadraticCurveTo(6, 40, 4, 8); }
    c.fill(); c.restore();
  }
  // a card face: rank ('A' 'K' '9' …) of suit su; key names the texture
  function pcFace(key, rank, su, opt = {}) {
    return X.canvasTex('ic-pc' + key, 256, 358, (c, W, H) => {
      c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, W, H);
      const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(150,130,90,.12)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      if (opt.rim) { c.strokeStyle = opt.rim; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16); }
      const col = su === 1 || su === 2 ? PC_RED : PC_BLK;
      const idx = (flip) => { c.save(); if (flip) { c.translate(W, H); c.rotate(Math.PI); } c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'top';
        c.font = (rank.length > 1 ? 'bold 58px ' : 'bold 70px ') + 'Georgia, "Liberation Serif", "DejaVu Serif", serif'; c.fillText(rank, 38, 12); pcPip(c, su, 38, 106, 44); c.restore(); };
      idx(false); idx(true);
      const cx = W / 2 + 6;
      if (rank === 'A') pcPip(c, su, cx, H / 2, 150);
      else if ('JQK'.includes(rank)) {
        c.strokeStyle = col; c.globalAlpha = .55; c.lineWidth = 4; c.strokeRect(72, 64, W - 132, H - 128); c.globalAlpha = 1;
        // a gold crown over the big suit symbol
        c.fillStyle = '#d9a63a'; c.beginPath(); c.moveTo(cx - 52, 150); c.lineTo(cx - 58, 96); c.lineTo(cx - 26, 122); c.lineTo(cx, 80); c.lineTo(cx + 26, 122); c.lineTo(cx + 58, 96); c.lineTo(cx + 52, 150); c.closePath(); c.fill();
        c.fillStyle = '#b8862a'; c.fillRect(cx - 52, 140, 104, 12);
        c.fillStyle = PC_RED; [[-58, 94], [0, 78], [58, 94]].forEach(([dx, y]) => { c.beginPath(); c.arc(cx + dx, y, 8, 0, 7); c.fill(); });
        pcPip(c, su, cx, 232, 104);
      } else {
        const L = { 2: [[.5, .2], [.5, .8]], 3: [[.5, .2], [.5, .5], [.5, .8]], 4: [[.32, .2], [.68, .2], [.32, .8], [.68, .8]], 5: [[.32, .2], [.68, .2], [.5, .5], [.32, .8], [.68, .8]],
          9: [[.32, .18], [.68, .18], [.32, .39], [.68, .39], [.5, .5], [.32, .61], [.68, .61], [.32, .82], [.68, .82]] }[rank] || [[.5, .5]];
        L.forEach(([u, v]) => pcPip(c, su, 26 + u * (W - 40), v * H, rank === '9' ? 54 : 64, v > .55));
      }
    });
  }
  // a chunky card lying face up (+y), the top of its picture toward -z
  function pcCard(map, h = .12, edgeHex = 0xf3ead6) {
    const b = rbox(PC_W, h, PC_L, .12, C(edgeHex, { roughness: .4 })), f = mesh(new T.PlaneGeometry(PC_W - .14, PC_L - .14), M({ map, roughness: .35 }));
    f.rotation.x = -Math.PI / 2; f.position.y = h + .004; return grp(b, f);
  }
  // cards held up as a hand: each turned about the face normal round a pivot `pivot` above the bottom edges, each a little above the last
  function pcFan(cards, spread, step = .13, pivot = .42) {
    const f = new T.Group(), n = cards.length;
    cards.forEach((cd, i) => { const p = new T.Group(); cd.position.set(0, 0, -(PC_L / 2 - pivot)); p.add(cd); p.rotation.y = -(i - (n - 1) / 2) * spread; p.position.y = i * step; f.add(p); });
    return f;
  }
  // stand a lying card (or a pcFan) up on its bottom edge, leaning back by `lean`, turned to the corner-on camera (ry turns it a little more);
  // the result's origin is under it on the felt — place it with .position.set(x, 0, z)
  function pcStand(flat, lean, ry = 0, s = 1) {
    flat.updateMatrixWorld(true); const b = new T.Box3().setFromObject(flat);
    flat.position.z -= b.max.z; flat.position.y -= b.min.y;
    const tilt = new T.Group(); tilt.add(flat); tilt.rotation.x = Math.PI / 2 - lean;
    const out = new T.Group(); out.add(tilt); out.rotation.y = -Math.PI / 4 + ry; out.scale.setScalar(s);
    out.updateMatrixWorld(true); const b2 = new T.Box3().setFromObject(out); tilt.position.y = -b2.min.y / s + .012;
    return out;
  }
  // a poker chip: fat rounded disc, edge inserts and an inlay on top
  function pcChip(key, body, ins, inl, hex, metal) {
    const tex = X.canvasTex('ic-pch' + key, 256, 256, (c, W, H) => {
      c.fillStyle = body; c.beginPath(); c.arc(W / 2, H / 2, W / 2, 0, 7); c.fill();
      c.fillStyle = ins; for (let i = 0; i < 8; i++) { c.save(); c.translate(W / 2, H / 2); c.rotate(i * Math.PI / 4); c.fillRect(-14, -W / 2, 28, 34); c.restore(); }
      c.fillStyle = inl; c.beginPath(); c.arc(W / 2, H / 2, W * .3, 0, 7); c.fill();
      c.strokeStyle = body; c.lineWidth = 6; c.setLineDash([12, 8]); c.beginPath(); c.arc(W / 2, H / 2, W * .25, 0, 7); c.stroke();
    });
    const p = puck(.62, .2, C(hex, { roughness: .25, metalness: metal ? .45 : 0 }), .35), t = mesh(new T.CircleGeometry(.56, 40), M({ map: tex, roughness: .3, metalness: metal ? .35 : 0 }));
    t.rotation.x = -Math.PI / 2; t.position.y = .203; return grp(p, t);
  }
  function pcStack(g0, n, x, z, ...chip) { for (let i = 0; i < n; i++) g0.add(at(pcChip(...chip), x + (i % 2 ? .03 : -.02), i * .2, z + (i % 3 === 1 ? .03 : 0), 0, i * .7, 0)); }


  // モグラたたきリバーシ (2026-12-10): the field of the game's cabinet — a striped lawn, a 3 × 3 grid, a hole in every square
  // (soil ring, dark mouth). The mole and the squeaky hammer are the game's own (atlas/models/molereversi.js, loaded by icons.html)
  const mrLawn = (n, key) => M({ map: X.canvasTex('mrlawn-' + key, 512, 512, (g, W) => {
    const s = W / n; for (let i = 0; i < n * 2; i++) { g.fillStyle = i % 2 ? '#3f9a2e' : '#4aab36'; g.fillRect(0, i * s / 2, W, s / 2 + 1); }
    g.strokeStyle = 'rgba(20,70,20,.6)'; g.lineWidth = 6; for (let i = 1; i < n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, W); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(W, i * s); g.stroke(); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const cx = (x + .5) * s, cy = (y + .5) * s, R = s * .36;
      const ring = g.createRadialGradient(cx, cy, R * .7, cx, cy, R * 1.18); ring.addColorStop(0, '#8a5a34'); ring.addColorStop(.6, '#a87446'); ring.addColorStop(1, 'rgba(168,116,70,0)');
      g.fillStyle = ring; g.beginPath(); g.arc(cx, cy, R * 1.18, 0, 7); g.fill();
      const mouth = g.createRadialGradient(cx, cy - R * .15, 0, cx, cy, R * .82); mouth.addColorStop(0, '#1a0f08'); mouth.addColorStop(.75, '#2e1c10'); mouth.addColorStop(1, '#5a3a22');
      g.fillStyle = mouth; g.beginPath(); g.arc(cx, cy, R * .82, 0, 7); g.fill(); }
  }), roughness: .75 });
  const mrMole = (k, s) => { const MD = X.MODELS && X.MODELS.molereversi; if (!MD || !MD.mole) return new T.Group(); const m = MD.mole(); m.userData.helmet(k); m.scale.setScalar(s); return m; };
  // the hammer with its grip at `grip` and its head at `head` (the model's head lies along −z from the grip)
  const mrAim = (h, grip, head) => { h.position.set(...grip); h.lookAt(2 * grip[0] - head[0], 2 * grip[1] - head[1], 2 * grip[2] - head[2]); return h; };
  const mrHammer = (s) => { const MD = X.MODELS && X.MODELS.molereversi; if (!MD || !MD.hammer) return new T.Group(); const h = MD.hammer('red'); h.scale.setScalar(s); return h; };
  const ICONS = {
    reversi() {
      const g = boardChunk(3, 3.6, gridMat('rv', '#2fbf6e', '#167a43', 3), C(0x1e9d57));
      const S = 3.3 / 3, p = i => -1.65 + S * (i + .5);
      [[0, 0, 'w'], [1, 1, 'w'], [2, 1, 'b'], [0, 2, 'b'], [2, 2, 'w']].forEach(([x, z, c]) => g.add(at(revDisc(.75, c === 'b' ? 'w' : 'b'), p(x), .5, p(z))));
      g.add(at(revDisc(1.25, 'b'), .55, 2.0, -.35, 1.05, .2, .35));   // the big disc mid-flip
      return g;
    },
    molereversi() {   // モグラたたきリバーシ (2026-12-10): a 3 × 3 piece of the lawn field, reversi discs in the holes round it, a mole in a
      // black helmet popping up from the middle hole and the squeaky red hammer coming down on it
      const g = boardChunk(3, 3.6, mrLawn(3, 'icon'), M({ map: softWood('icmr', '#c98a50', '#9a6233'), roughness: .5 }));
      const S = 3.1 / 3, p = i => -1.55 + S * (i + .5);
      [[0, 0, 'b'], [2, 0, 'w'], [0, 2, 'w'], [2, 2, 'b'], [2, 1, 'w']].forEach(([x, z, c]) => g.add(at(revDisc(.72, c), p(x), .5, p(z))));
      g.add(at(mrMole(1, 2.0), 0, .5 - .42, 0, 0, -.62, 0));
      g.add(mrAim(mrHammer(1.35), [1.55, 3.0, .7], [.15, 2.32, .05]));
      return g;
    },
    icereversi() {   // カーリングリバーシ (2026-12-09, more discs 2026-12-09 ユーザー「もっと石が並んでないとリバーシ感薄い」): a block of rink
      // ice with a 4×4 grid over the house (red centre, blue ring — painted under the ice), a reversi position of black and white
      // discs across it, and one disc flicked in, in the air mid-flip
      const top = M({ map: X.canvasTex('icir3', 512, 512, (g, W) => {
        const gr = g.createLinearGradient(0, 0, W, W); gr.addColorStop(0, '#f4fafd'); gr.addColorStop(1, '#dcecf5'); g.fillStyle = gr; g.fillRect(0, 0, W, W);
        // the house: the blue twelve-foot ring, white, the red four-foot, the white button (2026-12-09: clear colours, it is the icon's centre)
        const c = W * .5, R = W * .4;
        [[R, '#2f74d0'], [R * .66, '#f4fafd'], [R * .42, '#e2403a'], [R * .14, '#f4fafd']].forEach(([r, col]) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill(); });
        g.strokeStyle = 'rgba(20,60,130,.55)'; g.lineWidth = 3; [R, R * .66, R * .42].forEach(r => { g.beginPath(); g.arc(c, c, r - 1.5, 0, 7); g.stroke(); });
        g.strokeStyle = '#5b93c4'; g.lineWidth = 9; for (let i = 1; i < 3; i++) { const q = i * W / 3; g.beginPath(); g.moveTo(q, 0); g.lineTo(q, W); g.stroke(); g.beginPath(); g.moveTo(0, q); g.lineTo(W, q); g.stroke(); }
        g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; for (let k = 0; k < 14; k++) { const x = (k * 97) % W, y = (k * 173) % W; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 60, y + 10, x + 130, y - 8); g.stroke(); }   // skate scratches
      }), roughness: .12 });
      const g = boardChunk(3, 3.6, top, C(0x6fc0e4, { roughness: .1 }));
      const S = 3.3 / 3, p = i => -1.65 + S * (i + .5);
      // a reversi middle game round the house: the discs in a ring on the outer cells, the four middle cells left open so that the
      // red centre and the blue ring show (2026-12-09 ユーザー「中央部分はカーリングの青と赤のリングが見えるような感じに」)
      // (2026-12-09 ユーザー「石の大きさや数はリバーシのアイコンと似た感じに」: as the reversi icon — a 3×3 block, six big discs,
      // the middle cell left to the house)
      [[0, 0, 'b'], [0, 1, 'w'], [2, 1, 'b'], [0, 2, 'b'], [1, 2, 'w'], [2, 2, 'w']]
        .forEach(([x, z, c]) => g.add(at(revDisc(.75, c), p(x), .5, p(z))));
      // the flicked disc: big, bounding in over the board (as every icon's star piece, in the air). (The chips of ice kicked up
      // below it are gone, 2026-12-09 ユーザー「上の方の石に被っている白い点々は不要」)
      g.add(at(revDisc(1.25, 'w'), .55, 2.0, -.35, 1.05, .2, .35));
      return g;
    },
    shogi() {
      const g = boardChunk(3, 3.6, gridMat('sh', '#f1c97a', '#3a2410', 3, { lw: 8 }), M({ map: softWood('icw', '#e8b866', '#b07a32') }));
      g.add(at(shogiPiece('歩', .62, undefined, true), -1.05, .62, 1.05, -Math.PI / 2, 0, 0));
      g.add(at(shogiPiece('金', .62, undefined, true), 1.05, .62, 1.05, -Math.PI / 2, 0, .1));
      g.add(at(shogiPiece('王', 1.55, undefined, true), 0, 1.6, -.3, -.42, 0, -.08));
      return g;
    },
    chess() {
      const g = boardChunk(3, 3.6, gridMat('cs', '#f3dcb1', '#f3dcb1', 3, { check: '#8a5a36' }), C(0x6b4325));
      g.add(at(pawnChess(C(0x26232a, { roughness: .3 }), .7), 1.1, .5, 1.0));
      g.add(at(pawnChess(C(0xf2ede2, { roughness: .3 }), .7), -1.15, .5, -1.05));
      g.add(at(knight(C(0xe6dece, { roughness: .32 }), 1.15), -.1, .5, .15, 0, -.95, 0));
      return g;
    },
    alquerque() {   // a rug board fragment (crimson, gold lines with diagonals), brass and lapis coins, one brass coin mid-jump
      const top = M({ map: X.canvasTex('icg-alq', 512, 512, (g, W) => {
        g.fillStyle = '#9a1f22'; g.fillRect(0, 0, W, W);
        g.strokeStyle = '#6a1418'; g.lineWidth = 26; g.strokeRect(13, 13, W - 26, W - 26);
        g.strokeStyle = '#e2b254'; g.lineWidth = 6; g.strokeRect(34, 34, W - 68, W - 68);
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r1 = W * .2, r2 = W * .09; g.fillStyle = 'rgba(70,20,60,.55)'; g.beginPath(); g.moveTo(W / 2, W / 2); g.lineTo(W / 2 + Math.cos(a - .3) * r2, W / 2 + Math.sin(a - .3) * r2); g.lineTo(W / 2 + Math.cos(a) * r1, W / 2 + Math.sin(a) * r1); g.lineTo(W / 2 + Math.cos(a + .3) * r2, W / 2 + Math.sin(a + .3) * r2); g.fill(); }
        const pad = W / 6, st = (W - 2 * pad) / 2, P = i => pad + i * st;
        g.strokeStyle = '#f3dfae'; g.lineWidth = 12; g.lineCap = 'round';
        for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(P(i), P(0)); g.lineTo(P(i), P(2)); g.stroke(); g.beginPath(); g.moveTo(P(0), P(i)); g.lineTo(P(2), P(i)); g.stroke(); }
        g.beginPath(); g.moveTo(P(0), P(0)); g.lineTo(P(2), P(2)); g.moveTo(P(2), P(0)); g.lineTo(P(0), P(2)); g.stroke();
        g.fillStyle = '#e9c46a'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(P(i), P(j), 14, 0, Math.PI * 2); g.fill(); }
      }), roughness: .85 });
      const g = boardChunk(3, 3.6, top, C(0x5e1416, { roughness: .7 }));
      const coin = (lapis, s) => { const c = new T.Group(); c.add(puck(.6, .22, C(lapis ? 0xd2a24c : 0xd9a84e, { roughness: .45, metalness: .25 }), .4));
        const face = mesh(new T.CircleGeometry(lapis ? .44 : .5, 40), lapis ? C(0x253c8e, { roughness: .5 }) : C(0xe6b85c, { roughness: .45, metalness: .25 })); face.rotation.x = -Math.PI / 2; face.position.y = .225; c.add(face);
        const star = new T.Shape(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, r = k % 2 ? .13 : .3; const x = Math.cos(a) * r, y = Math.sin(a) * r; k ? star.lineTo(x, y) : star.moveTo(x, y); }
        const sm = mesh(new T.ShapeGeometry(star), C(lapis ? 0xf0c45a : 0xb07a26, { roughness: .4, metalness: .3 })); sm.rotation.x = -Math.PI / 2; sm.position.y = .23; c.add(sm);
        c.scale.setScalar(s); return c; };
      const S = 3.1 / 3 * 1.06, p = i => (i - 1) * S;
      g.add(at(coin(true, .78), p(0), .5, p(0)), at(coin(false, .78), p(0), .5, p(2)), at(coin(false, .78), p(2), .5, p(2)), at(coin(true, .78), p(1), .5, p(1)));
      g.add(at(coin(false, 1.25), .45, 2.05, -.3, .55, 0, .3));   // a brass coin jumping over the centre
      return g;
    },
    gomoku() {
      const g = boardChunk(4, 3.8, gridMat('gm', '#efc173', '#3a2410', 4, { points: true, lw: 9 }), M({ map: softWood('icw2', '#e2ad5c', '#a87430') }), null, .7);
      const st = (3.8 - .3 - 3.5 / 4) / 3, p = i => -(st * 1.5) + st * i;
      [[0, 3, 1], [1, 2, 1], [2, 1, 1], [1, 1, 0], [2, 2, 0], [3, 3, 0]].forEach(([x, z, b]) => g.add(at(goStone(!!b, .78), p(x), .7, p(z))));
      g.add(at(goStone(true, 1.15), p(3) + .1, 1.9, p(0) - .1, .5, 0, -.3));
      return g;
    },
    hex() {
      // the same chunky square block as the other games (not the wide rhombus board): a honeycomb inlay with red
      // edges far / near and blue sides, a red chain, a blue stone, and the red stone that connects dropping in
      const S3 = Math.sqrt(3), W = 512, m = 46, R = 70, cw = S3 * R, ox = (W - 3.5 * cw) / 2 + cw / 2, oy = (W - 5 * R) / 2 + R;
      const cpt = (r, c) => [ox + cw * (c + (r % 2) * .5), oy + 1.5 * R * r];   // canvas centre of cell (row r, col c), 3 × 3
      const top = M({ map: X.canvasTex('ichx', W, W, (c2) => {
        c2.drawImage(X.wood('ichxw', '#7a4a28', '#331b0c').image, 0, 0, W, W);
        c2.lineCap = 'round'; c2.lineWidth = 22;
        c2.strokeStyle = '#d8342a'; [m * .5, W - m * .5].forEach(y => { c2.beginPath(); c2.moveTo(m, y); c2.lineTo(W - m, y); c2.stroke(); });
        c2.strokeStyle = '#2a6fd6'; [m * .5, W - m * .5].forEach(x => { c2.beginPath(); c2.moveTo(x, m); c2.lineTo(x, W - m); c2.stroke(); });
        for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
          const [x, y] = cpt(r, c); c2.beginPath();
          for (let j = 0; j < 6; j++) { const a = Math.PI / 180 * (60 * j - 90); c2[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * R * .94, y + Math.sin(a) * R * .94); }
          c2.closePath(); const alt = (r + 2 * c) % 3 === 0; c2.fillStyle = alt ? '#ecd3a2' : '#f6e4bd'; c2.fill(); c2.lineWidth = 4; c2.strokeStyle = 'rgba(60,34,12,.75)'; c2.stroke();
        }
      }), roughness: .45 });
      const g = boardChunk(4, 3.6, top, M({ map: X.wood('ichxs', '#6a3f22', '#2a160a') }));
      const wp = (r, c) => { const [x, y] = cpt(r, c); return [(x / W - .5) * 3.1, (y / W - .5) * 3.1]; };
      const RED = gloss(0xd2301f), BLUE = gloss(0x2463c9), stone = (mat, s) => { const p = puck(.5, .28, mat, .45); p.scale.setScalar(s); return p; };
      [[0, 1, RED], [2, 0, RED], [1, 1, BLUE], [2, 2, BLUE]].forEach(([r, c, mt]) => { const [x, z] = wp(r, c); g.add(at(stone(mt, .66), x, .5, z)); });
      const [bx, bz] = wp(1, 0); g.add(at(stone(RED, 1.3), bx + .15, 1.95, bz - .1, .45, 0, -.3));   // the connecting stone, dropping in
      return g;
    },
    go() {
      // 5 lines of a kaya board: a white stone in atari, the capturing black stone dropping onto its last liberty
      const g = boardChunk(5, 3.8, gridMat('go', '#d9a14e', '#2a1a0a', 5, { points: true, lw: 7 }), M({ map: X.wood('icgo', '#c8904a', '#7e5222') }), null, .7);
      const st = 3.3 * 4 / 5 / 4, p = i => -st * 2 + st * i, S = .64;
      [[2, 2, 0], [1, 2, 1], [2, 1, 1], [3, 2, 1], [1, 3, 0], [3, 3, 0], [3, 1, 0], [0, 1, 1]].forEach(([x, z, b]) => g.add(at(goStone(!!b, S), p(x), .7, p(z))));
      g.add(at(goStone(true, .95), p(2), 2.75, p(3), .35, 0, -.2));
      return g;
    },
    dots() {   // (2026-12-08) a spiral notebook open on the plinth with a game written on its page in red and blue ballpoint — inked dots,
      // hand-drawn lines, a box closed and initialled R (hatched), the running tally at the top in the same hand (Dots Hand: icons.html
      // loads it first) — and the chunky blue ballpoint leaning in, its tip at the end of the line it is drawing
      const g = new T.Group(), W = 3.9, CV = .2, TOP = BASE_H, PS = 3.62;
      g.add(at(rbox(W, CV, W, .3, C(0x2b3a66, { roughness: .55 }), true), 0, 0, 0));                         // the navy hard cover
      // the block of pages: a darker core, sheets stacked over it with hairline gaps (the page edges)
      const BH = TOP - CV - .02, NS = 7, sh = BH / NS;
      g.add(at(rbox(PS - .04, BH, PS - .04, .14, C(0xcfc6b2, { roughness: .9 }), true), 0, CV, 0));
      for (let k = 0; k < NS; k++) g.add(at(rbox(PS + .06, sh - .016, PS + .06, .1, C(k % 2 ? 0xf3eee2 : 0xefe9da, { roughness: .8 }), true), 0, CV + k * sh + .008, 0));
      const SP = 1.12, P = (i, j) => [(i - 1) * SP + .16, (j - 1) * SP + .3];
      const RED = '#c21b2a', BLUE = '#1b44b8', inkEnd = [];
      const page = mesh(new T.PlaneGeometry(PS, PS), M({ roughness: .8, map: X.canvasTex('icdtpg4', 2048, 2048, (c, N) => {
        const U = v => (v + PS / 2) / PS * N, K = N / PS;
        let q = 11; const rr = () => ((q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
        c.fillStyle = '#f7f1e2'; c.fillRect(0, 0, N, N);
        c.strokeStyle = 'rgba(60,110,200,.62)'; c.lineWidth = 8; for (let z = -1.3; z < PS / 2; z += SP / 2) { c.beginPath(); c.moveTo(0, U(z)); c.lineTo(N, U(z)); c.stroke(); }
        c.strokeStyle = 'rgba(214,60,72,.75)'; c.lineWidth = 9; c.beginPath(); c.moveTo(U(-1.4), U(-1.5)); c.lineTo(U(-1.4), N); c.stroke();
        c.fillStyle = '#2a2d36'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(U(-1.5 + i * 3 / 8), U(-1.6), 26, 0, 7); c.fill(); }
        // a ballpoint stroke: a slightly bowed line drawn twice (the pressure varies), an ink blob where the pen started
        const stroke = (a, b, col, part = 1) => {
          const gp = .17, d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(d[0], d[1]), u = [d[0] / L, d[1] / L], n = [-u[1], u[0]];
          const s0 = [a[0] + u[0] * gp, a[1] + u[1] * gp], e = part < 1 ? [a[0] + d[0] * part, a[1] + d[1] * part] : [b[0] - u[0] * gp, b[1] - u[1] * gp];
          const bow = (rr() - .5) * .07, m = [(s0[0] + e[0]) / 2 + n[0] * bow, (s0[1] + e[1]) / 2 + n[1] * bow], j = [(rr() - .5) * .025, (rr() - .5) * .025];
          c.strokeStyle = col; c.lineCap = 'round';
          for (let p = 0; p < 2; p++) { c.globalAlpha = p ? .55 : 1; c.lineWidth = K * (p ? .05 : .09); c.beginPath(); c.moveTo(U(s0[0] + j[0] * p), U(s0[1] + j[1] * p)); c.quadraticCurveTo(U(m[0]), U(m[1]), U(e[0] - j[0] * p), U(e[1] - j[1] * p)); c.stroke(); }
          c.globalAlpha = .85; c.fillStyle = col; c.beginPath(); c.arc(U(s0[0]), U(s0[1]), K * .055, 0, 7); c.fill(); c.globalAlpha = 1; return e;
        };
        // the closed box: hatching in red, a handwritten R
        const [x0, z0] = P(0, 0); c.save(); c.beginPath(); c.rect(U(x0) + K * .09, U(z0) + K * .09, K * (SP - .18), K * (SP - .18)); c.clip();
        c.strokeStyle = RED; c.globalAlpha = .42; c.lineWidth = K * .028; for (let t = -K * SP; t < K * SP * 2; t += K * .13) { c.beginPath(); c.moveTo(U(x0) + t, U(z0)); c.lineTo(U(x0) + t - K * SP, U(z0) + K * SP); c.stroke(); }
        c.restore(); c.globalAlpha = 1;
        const hand = px => `italic 700 ${px}px "Dots Hand","Segoe Print","Bradley Hand","Comic Sans MS",cursive`;
        c.save(); c.translate(U(x0 + SP / 2), U(z0 + SP / 2 + .05)); c.rotate(-.08); c.fillStyle = RED; c.globalAlpha = 1; c.font = hand(K * .78); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('R', 0, 0); c.restore();
        // the lines (the closed box's sides, red closing it), then the line being drawn — blue, half way
        [[0, 0, 1, 0, RED], [0, 0, 0, 1, BLUE], [0, 1, 1, 1, RED], [1, 0, 1, 1, RED], [1, 0, 2, 0, BLUE], [2, 0, 2, 1, BLUE], [0, 1, 0, 2, BLUE], [1, 1, 1, 2, RED], [0, 2, 1, 2, RED]]
          .forEach(([i1, j1, i2, j2, col]) => stroke(P(i1, j1), P(i2, j2), col));
        inkEnd.push(stroke(P(2, 1), P(2, 2), BLUE, .6));
        // the inked dots, slightly uneven
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const [x, z] = P(i, j), px = U(x) + (rr() - .5) * 6, pz = U(z) + (rr() - .5) * 6;
          c.fillStyle = 'rgba(35,37,44,.3)'; c.beginPath(); c.arc(px, pz, K * .125, 0, 7); c.fill(); c.fillStyle = '#1c1e24'; c.beginPath(); c.ellipse(px, pz, K * .095, K * .087, rr() * 3, 0, 7); c.fill(); }
        // the tally at the top, in each player's ink
        c.font = hand(K * .46); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
        c.fillStyle = RED; c.fillText('R 1', U(-1.25), U(-1.02)); c.fillStyle = BLUE; c.fillText('B 0', U(.25), U(-1.02));
      }) }));
      page.rotation.x = -Math.PI / 2; page.position.y = TOP + .004; page.castShadow = false; g.add(page);
      // the spiral: silver rings through the holes, over the back edge
      const wire = C(0xc9ced6, { metalness: .85, roughness: .25 });
      for (let i = 0; i < 9; i++) { const r = mesh(new T.TorusGeometry(.2, .045, 10, 24, Math.PI * 1.25), wire); r.rotation.set(0, Math.PI / 2, Math.PI * .35); r.position.set(-1.5 + i * 3 / 8, TOP - .02, -1.74); g.add(r); }
      // the pen: a chunky blue ballpoint (silver tip, black grip, blue barrel, silver clip and button) leaning in, its tip on the ink
      const pen = new T.Group(), silver = C(0xd5d9df, { metalness: .85, roughness: .22 }), blk = C(0x1d1f24, { roughness: .45 }), blue = C(0x2457c9, { roughness: .2, clearcoat: 1, clearcoatRoughness: .06 });
      const cyl = (r1, r2, h, mat, y) => { const m = mesh(new T.CylinderGeometry(r1, r2, h, 28), mat); m.position.y = y; pen.add(m); return m; };
      cyl(.11, .02, .2, silver, .1); cyl(.21, .11, .26, silver, .33); cyl(.25, .22, .62, blk, .77);
      cyl(.27, .25, 1.35, blue, 1.75); cyl(.24, .27, .14, blue, 2.49); cyl(.12, .14, .18, silver, 2.64);
      const clip = mesh(new T.BoxGeometry(.12, .9, .08), silver); clip.position.set(0, 2.05, -.3); pen.add(clip);
      const ck = mesh(new T.SphereGeometry(.08, 12, 8), silver); ck.position.set(0, 1.62, -.3); pen.add(ck);
      const tip = inkEnd[0] || P(2, 1.6);
      pen.position.set(tip[0], TOP + .01, tip[1]); pen.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(.26, .93, .08).normalize()); pen.rotateY(-.9); g.add(pen);   // leaning out to the right, off the grid
      return g;
    },
    connect4() {
      const g = new T.Group(), s = 1.25, cols = 3, rows = 3, W = cols * s + .4, H = rows * s + .4;
      const sh = new T.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H); sh.lineTo(-W / 2, H); sh.closePath();
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const h = new T.Path(); h.absarc(-W / 2 + .2 + s * (c + .5), .2 + s * (r + .5), .47, 0, Math.PI * 2, true); sh.holes.push(h); }
      const fr = mesh(new T.ExtrudeGeometry(sh, { depth: .5, bevelEnabled: true, bevelSize: .16, bevelThickness: .16, bevelSegments: 5, curveSegments: 20 }), gloss(0x2f78ff));
      fr.position.set(0, .3, -.25); g.add(fr);
      g.add(at(rbox(W + .9, .3, 2.2, .14, gloss(0x1f5ed9)), 0, 0, 0));
      const R = 0xff4545, Y = 0xffc928, put = (c, r, col) => g.add(at(c4disc(col, .78), -W / 2 + .2 + s * (c + .5), .3 + .2 + s * (r + .5), .12, Math.PI / 2, 0, 0));
      put(0, 0, Y); put(1, 0, R); put(2, 0, Y); put(1, 1, R); put(2, 1, R); put(0, 1, Y);
      g.add(at(c4disc(R, .95), -W / 2 + .2 + s * 2.5, H + 1.15, .12, Math.PI / 2, 0, .25));   // dropping in
      return g;
    },
    mancala() {
      const g = new T.Group();
      g.add(rbox(3.9, .7, 3.9, .3, M({ map: softWood('icm', '#c68a4c', '#7a4a20', 512, 512, 1.4), roughness: .5 }), true));
      const pit = C(0x6b3f1c, { roughness: .8 }), cols = [0xff5d5d, 0x36b4ff, 0xffc928, 0x3ccf91, 0x8d6bff, 0xff7fbe];
      [-1, 1].forEach((x, k) => {
        const p = mesh(new T.CylinderGeometry(.82, .68, .1, 40), pit); p.position.set(x * .9, .71, x * .9); g.add(p);
        for (let i = 0; i < (k ? 7 : 5); i++) { const a = i * 2.3, r = .1 + .25 * (i % 3) / 2; g.add(at(gem(cols[(i + k * 2) % 6], .55), x * .9 + Math.cos(a) * r, .68 + .14 * (i / 3 | 0), x * .9 + Math.sin(a) * r)); }
      });
      g.add(at(gem(0xff5d5d, .8), .9, 1.7, -.9, .3, .4, .2)); g.add(at(gem(0x36b4ff, .6), -.2, 2.3, -.4, .6, 0, 0));
      return g;
    },
    backgammon() {
      const g = new T.Group();
      const top = M({ map: X.canvasTex('icbg', 512, 512, (c, W) => { c.fillStyle = '#efe3c6'; c.fillRect(0, 0, W, W); [['#e2563d', 0], ['#2a9d8f', 1]].forEach(([col, i]) => { c.fillStyle = col; c.beginPath(); const x0 = 40 + i * 240; c.moveTo(x0, W - 10); c.lineTo(x0 + 190, W - 10); c.lineTo(x0 + 95, 90); c.closePath(); c.fill(); }); }) });
      g.add(boardChunk(2, 3.6, top, M({ map: X.wood('icbw', '#7a4a2a', '#4a2a12') })));
      for (let k = 0; k < 3; k++) g.add(at(checker(0xf4efe2, .7), -.85, .5 + k * .19, .85));
      for (let k = 0; k < 2; k++) g.add(at(checker(0x5a2a1a, .7), .85, .5 + k * .19, .85));
      g.add(at(die(1.0, 0x222533, [5, 2, 3, 4, 1, 6]), -.35, 1.75, -.4, .35, .5, .2));
      g.add(at(die(.9, 0x222533, [6, 1, 2, 5, 4, 3]), .85, 1.45, -.1, -.3, -.4, .35));
      return g;
    },
    morris() {   // the game's own look (2026-11-11): deep indigo velvet with inlaid gold lines and studs, a gilt rim; gold and pearl-silver stones, a gold stone dropping in to close the mill
      const top = M({ map: X.canvasTex('icnm2', 512, 512, (c, W) => {
        const gr = c.createRadialGradient(W * .45, W * .4, 20, W / 2, W / 2, W * .75); gr.addColorStop(0, '#4b2d8c'); gr.addColorStop(.6, '#2f1a66'); gr.addColorStop(1, '#1b0e42');
        c.fillStyle = gr; c.fillRect(0, 0, W, W);
        for (let k = 0; k < 2600; k++) { c.fillStyle = `rgba(${k % 2 ? '190,150,255' : '20,6,40'},${.04 + (k % 7) * .006})`; c.fillRect((k * 197) % W, (k * 331 + (k >> 3)) % W, 2, 2); }   // velvet nap
        c.strokeStyle = '#a87a26'; c.lineWidth = 10; c.strokeRect(22, 22, W - 44, W - 44);
        c.strokeStyle = '#c9932e'; c.lineWidth = 16; c.lineCap = 'round';
        c.strokeRect(80, 80, W - 160, W - 160); c.strokeRect(196, 196, W - 392, W - 392);
        c.beginPath(); c.moveTo(W / 2, 80); c.lineTo(W / 2, 196); c.moveTo(80, W / 2); c.lineTo(196, W / 2); c.moveTo(W / 2, W - 80); c.lineTo(W / 2, W - 196); c.moveTo(W - 80, W / 2); c.lineTo(W - 196, W / 2); c.stroke();
        [[80, 80], [256, 80], [432, 80], [80, 256], [432, 256], [80, 432], [256, 432], [432, 432], [196, 196], [256, 196], [316, 196], [196, 256], [316, 256], [196, 316], [256, 316], [316, 316]].forEach(([x, y]) => {
          c.fillStyle = '#5a3f12'; c.beginPath(); c.arc(x, y + 2, 17, 0, 7); c.fill(); c.fillStyle = '#e8b54a'; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill(); });
      }), roughness: .9 });
      const g = boardChunk(3, 3.6, top, C(0x41267a, { roughness: .4, metalness: .05 }));
      const gold = C(0xe0b453, { roughness: .28, metalness: .65 });
      [[0, 1.66, 3.5, .1], [0, -1.66, 3.5, .1], [1.66, 0, .1, 3.5], [-1.66, 0, .1, 3.5]].forEach(([x, z, w, d]) => g.add(at(mesh(new T.BoxGeometry(w, .08, d), gold), x, .54, z)));   // the gilt rim
      const stone = (hex, mt, s) => { const st = C(hex, { roughness: .22, metalness: mt }), o = new T.Group(); o.add(puck(.6, .28, st, .45));
        const cap = mesh(new T.SphereGeometry(.5, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), st); cap.scale.y = .32; cap.position.y = .27; o.add(cap); o.scale.setScalar(s); return o; };
      const p = v => -1.65 + 3.3 * v / 512;
      g.add(at(stone(0xe2b04a, .6, .62), p(80), .5, p(80))); g.add(at(stone(0xe2b04a, .6, .62), p(256), .5, p(80)));
      g.add(at(stone(0xd9dce6, .35, .62), p(80), .5, p(256))); g.add(at(stone(0xd9dce6, .35, .62), p(196), .5, p(196)));
      g.add(at(stone(0xf0c45a, .65, .95), p(432), 1.8, p(80) + .2, .5, 0, -.35));   // completing the mill
      return g;
    },
    checkers() {
      const g = boardChunk(3, 3.6, gridMat('ck2', '#f4f1ea', '#f4f1ea', 3, { check: '#1d1d20' }), M({ map: X.wood('ickw', '#7a4a2a', '#4a2a12') }));
      const S = 3.3 / 3, p = i => -1.65 + S * (i + .5);
      g.add(at(checker(0xf6f2ea, .72), p(0), .5, p(1))); g.add(at(checker(0xc8202a, .72), p(2), .5, p(1))); g.add(at(checker(0xc8202a, .72), p(1), .5, p(2)));
      // the crowned king: two stacked red checkers with a gold crown, jumping
      const k = new T.Group(); k.add(at(checker(0xc8202a, 1), 0, 0, 0)); k.add(at(checker(0xc8202a, 1), 0, .3, 0));
      const gold = gloss(0xf2c94c), band = mesh(new T.CylinderGeometry(.3, .32, .14, 32, 1, true), gold); band.position.y = .66; k.add(band);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, c = mesh(new T.ConeGeometry(.075, .2, 12), gold); c.position.set(Math.cos(a) * .3, .82, Math.sin(a) * .3); k.add(c); }
      k.scale.setScalar(1.45); g.add(at(k, .3, 2.0, -.3, .45, 0, -.3));
      return g;
    },
    ugolki() {   // a corner of a Gzhel board (white porcelain / cobalt, cobalt side band); a white porcelain piece hops over a cobalt one into the house
      const g = boardChunk(3, 3.6, gridMat('ugz2', '#f3f6fd', '#f3f6fd', 3, { check: '#163a94' }), C(0x1d3f9a, { roughness: .25 }));
      const band = rbox(3.66, .09, 3.66, .32, gloss(0xf3f6fd), true); band.position.y = .16; g.add(band);
      const S = 3.3 / 3, p = i => -1.65 + S * (i + .5);
      const white = s => gzhelPiece(true, s);
      const blue = s => gzhelPiece(false, s);
      g.add(at(white(.72), p(0), .5, p(2))); g.add(at(blue(.72), p(1), .5, p(1))); g.add(at(white(.72), p(2), .5, p(0)));
      // the big piece mid-jump over the cobalt one, a dotted cobalt arc under it
      g.add(at(white(1.35), p(1) - .15, 1.85, p(1) - .25, .35, 0, -.25));
      for (let i = 0; i < 5; i++) { const t = (i + 1) / 6, d = ball(.06, gloss(0x2a56b8)); d.position.set(p(0) + (p(2) - p(0)) * t, .62 + Math.sin(t * Math.PI) * 1.1, p(2) + (p(0) - p(2)) * t); g.add(d); }
      return g;
    },
    konane() {   // a corner of the stone papamū (the 3D default): weathered grey basalt with pecked cups; rough beach pebbles of basalt and coral, one hopping over another into the empty cup
      const top = M({ map: X.canvasTex('ickn5', 512, 512, (c, W) => {
        c.fillStyle = '#8f877b'; c.fillRect(0, 0, W, W);
        let sd = 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let k = 0; k < 160; k++) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${r() < .5 ? '170,160,140' : '96,90,82'},.35)`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(r() * W, r() * W); c.scale(20 + r() * 50, 20 + r() * 50); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
        for (let k = 0; k < 1400; k++) { c.fillStyle = `rgba(${r() < .5 ? '60,55,50' : '190,182,166'},${.25 + r() * .35})`; c.beginPath(); c.arc(r() * W, r() * W, .8 + r() * 2.2, 0, 7); c.fill(); }   // vesicles and grit
        const s = W / 3; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {   // pecked cups, not quite round
          const cx = (x + .5) * s, cy = (y + .5) * s, rr = s * (.36 + r() * .04), g = c.createRadialGradient(cx, cy + 6, 4, cx, cy, rr);
          g.addColorStop(0, 'rgba(40,36,32,.75)'); g.addColorStop(.7, 'rgba(52,47,42,.5)'); g.addColorStop(1, 'rgba(52,47,42,0)'); c.fillStyle = g;
          c.save(); c.translate(cx, cy); c.scale(1 + (r() - .5) * .12, 1 + (r() - .5) * .12); c.translate(-cx, -cy); c.beginPath(); c.arc(cx, cy, rr, 0, 7); c.fill(); c.restore(); }
      }), roughness: .92 });
      const g = boardChunk(3, 3.6, top, C(0x5a544b, { roughness: .95 }));
      const S = 3.1 / 3, p = i => -1.55 + S * (i + .5);
      let sd = 3; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const pebble = (white, sc) => { const m = ball(.5, C(white ? 0xe9e1cf : 0x24221f, { roughness: white ? .9 : .7 }), .5); m.position.y = .24; m.scale.set(1 + (rr() - .5) * .3, .42 * (1 + (rr() - .5) * .25), 1 + (rr() - .5) * .3); m.rotation.y = rr() * 6; const o = new T.Group(); o.add(m); o.scale.setScalar(sc); return o; };
      [[0, 0, 0], [1, 0, 1], [2, 0, 0], [0, 2, 1], [1, 2, 0], [2, 2, 1], [1, 1, 1]].forEach(([x, z, w]) => g.add(at(pebble(!!w, .78), p(x), .5, p(z))));
      // the basalt pebble mid-jump over the coral one in the middle row (from the left cup to the empty right one); teal dots trace the arc
      g.add(at(pebble(false, 1.35), p(1) - .2, 2.35, p(1), 0, 0, -.28));
      const dotM = gloss(0x14a596);
      for (let i = 0; i < 6; i++) { const t = (i + .5) / 6, d = ball(.085, dotM); d.position.set(p(0) + (p(2) - p(0)) * t, .7 + Math.sin(t * Math.PI) * 1.35, p(1)); g.add(d); }
      return g;
    },
    fanorona() {   // (2026-12-10, was the old flat board) a corner of the acacia slab (the 3D default, atlas/models/fanorona.js): edge-glued
      // strips of honey-to-chocolate acacia, the lattice burnt into it (lines and the diagonals through the strong points, running on off the
      // fragment) with a scorched cup at every point; matte turned balls of pale rubberwood and ebony, the big
      // rubberwood one coming down onto the empty middle point next to the ebony ones (a capture by approach).
      const N = X.makeNoise(41), cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
      const acacia = (x, z, strips) => {   // as the model's kernel (units: one step between points)
        let k = 0; while (k < strips.length - 1 && z > strips[k + 1][0]) k++;
        const [z0, tone, seed] = strips[k], zz = z - z0;
        const wv = (N(x * .18 + seed, zz * .9 + seed, 3) - .5) * 1.6 + (N(x * .9 + seed * 2, zz * 2.2, 2) - .5) * .35, gg = zz * 7.5 + wv * 2.2;
        const band = Math.sin(gg * 2.1) * .5 + .5, band2 = Math.sin(gg * 5.3 + N(x * .5, zz * 3, 2) * 4) * .5 + .5;
        const streak = Math.pow(cl(N(x * .07 + seed * 3, zz * 2.6 + seed, 3) * 1.35 - .25), 2.2), fib = N(x * 3.2, zz * 120 + wv * 30, 2), fine = N(x * 26, zz * 340, 1);
        let t = .32 + tone + streak * .5 + Math.pow(band, 3) * .2 + Math.pow(band2, 4) * .12 + (fib - .5) * .22 + (fine - .5) * .08;
        if (N(x * 60, zz * 900, 1) > .8) t += .12;
        const gold = Math.pow(cl(1 - Math.abs(N(x * .3 + 7, zz * 4 + seed, 2) - .55) * 5), 2) * .25; t = cl(t - gold * .6);
        const A = [214, 150, 86], B = [160, 92, 44], Cc = [74, 36, 16];
        const col = t < .5 ? A.map((a, i) => a + (B[i] - a) * t * 2) : B.map((b, i) => b + (Cc[i] - b) * (t - .5) * 2);
        return [col[0] + gold * 30, col[1] + gold * 22, col[2] + gold * 8];
      };
      const strips = [[-9, .02, 5], [-.62, -.12, 18.7], [.55, .1, 32.4]];   // three glued strips across the fragment
      const U = 3, SZ = 768, HW = .05, HALO = .09, CUPR = .2, hpx = new Float32Array(SZ * SZ);   // the face spans U = 3 steps (points at .5, 1.5, 2.5)
      const top = X.canvasTex('icfa-top2', SZ, SZ, (g, W, H) => {
        const im = g.createImageData(W, H), d = im.data;
        for (let y = 0; y < H; y++) for (let xp = 0; xp < W; xp++) {
          const x = (xp + .5) / W * U, z = (y + .5) / H * U, c = x - .5, r = z - .5;   // c, r: point units, the points at 0 … 2
          let dl = Math.min(Math.abs(c - Math.round(c)), Math.abs(r - Math.round(r)));
          const a = c - r, b = c + r, da = Math.abs(a - 2 * Math.round(a / 2)), db = Math.abs(b - 2 * Math.round(b / 2));
          dl = Math.min(dl, Math.min(da, db) / Math.SQRT2);   // the diagonals c ± r = even (through (0,0), (1,1), (2,2), (0,2), (2,0))
          const pc = Math.max(0, Math.min(2, Math.round(c))), pr = Math.max(0, Math.min(2, Math.round(r))), dp = Math.hypot(c - pc, r - pr);
          let h = 0;
          if (dl < HW) { const q = dl / HW; h -= .035 * (1 - q * q * (3 - 2 * q) * .9); }
          if (dp < CUPR) { const q = dp / CUPR; h = Math.min(h, -.03 * (1 - q * q)); }
          hpx[y * W + xp] = h;
          const burn = Math.max(1 - ss(HW * .55, HW + HALO, dl), (1 - ss(CUPR * .7, CUPR + .1, dp)) * .9);
          let col = acacia(x * 1.6, z * 1.6, strips);
          const ch = .55 + (N(x * 40, z * 40, 2) - .5) * .5, deep = Math.max(1 - ss(HW * .25, HW * .95, dl), (1 - ss(CUPR * .5, CUPR * .95, dp)) * .85), halo = burn * (1 - deep);
          const BR = [58 * ch + 14, 26 * ch + 7, 10 * ch + 3];
          col = col.map((v, i) => v * (1 - halo * .4) + BR[i] * 1.5 * halo * .4).map((v, i) => v * (1 - deep * .85) + BR[i] * deep * .85);
          const i = (y * W + xp) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
        }
        g.putImageData(im, 0, 0);
      });
      const nrm = X.canvasTex('icfa-nrm2', SZ, SZ, (g, W, H) => {   // the carved grooves and cups, from the same heights
        top.image;   // (drawn after the colour: the heights come from it)
        const im = g.createImageData(W, H), d = im.data, s = W / U * 1.6;
        for (let y = 0; y < H; y++) for (let xp = 0; xp < W; xp++) {
          const hL = hpx[y * W + Math.max(0, xp - 1)], hR = hpx[y * W + Math.min(W - 1, xp + 1)], hU = hpx[Math.max(0, y - 1) * W + xp], hD = hpx[Math.min(H - 1, y + 1) * W + xp];
          const nx = -(hR - hL) * s / 2, nz = -(hD - hU) * s / 2, L = Math.hypot(nx, 1, nz), i = (y * W + xp) * 4;
          d[i] = (nx / L * .5 + .5) * 255; d[i + 1] = (-nz / L * .5 + .5) * 255; d[i + 2] = (1 / L * .5 + .5) * 255; d[i + 3] = 255;
        }
        g.putImageData(im, 0, 0);
      });
      nrm.encoding = T.LinearEncoding;
      const g = boardChunk(3, 3.6, M({ map: top, normalMap: nrm, normalScale: new T.Vector2(1.2, 1.2), roughness: .78 }), M({ map: softWood('icfa-sd', '#b8743c', '#5c2e12'), roughness: .7 }));   // (the plinth's edge: softWood, as every wooden icon)
      const ballTex = dark => X.canvasTex('icfa-ball' + (dark ? 'd' : 'l'), 256, 128, (g, W, H) => {   // rubberwood / ebony (the model's ball kernel)
        const Nb = X.makeNoise(dark ? 19 : 11), im = g.createImageData(W, H), d = im.data;
        for (let y = 0; y < H; y++) for (let xp = 0; xp < W; xp++) {
          const u = xp / W, v = y / H, gg = Nb(u * 5, v * 3, 3), f = Nb(u * 60, v * 30, 2), pore = Nb(u * 120, v * 500, 1) > .82 ? 1 : 0;
          let c;
          if (dark) { const t = cl(.45 + (gg - .5) * .5 + (f - .5) * .2 + pore * .1); c = [60 - t * 34, 40 - t * 24, 29 - t * 17]; }
          else { const t = cl(.4 + (gg - .5) * .45 + (f - .5) * .14 + pore * .05); c = [236 - t * 44, 200 - t * 48, 150 - t * 50]; }
          const i = (y * W + xp) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
        }
        g.putImageData(im, 0, 0);
      });
      const LT = M({ map: ballTex(false), roughness: .62 }), DK = M({ map: ballTex(true), roughness: .5 });
      const S = 3.1 / 3, p = i => (i - 1) * S, R0 = .34;
      const wb = (dark, r) => { const m = ball(r, dark ? DK : LT); m.rotation.set(.4, (dark ? 1.3 : 2.1), .2); return m; };
      // (col, row) → x = p(col), z = p(row): (0, 0) is the left-hand corner on screen, (2, 2) the right-hand one, (2, 0) the far one.
      // Ebony on the left and behind, rubberwood in front; the middle point and the right-hand side empty
      [[0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 2, 0], [0, 2, 0]].forEach(([c, r, dark]) => g.add(at(wb(dark, R0), p(c), .5 + R0 * .86, p(r))));
      // the big rubberwood ball coming down onto the empty middle point, next to the ebony balls (a capture by approach)
      const hx = p(1) + .15, hz = p(1) + .15, hy = 2.15;
      g.add(at(wb(false, .66), hx, hy, hz));
      return g;
    },
    latrunculi() {   // (2026-11-19: the 3D default — the excavated stone slab and the stone helmets) a corner of the weathered slab, its grid
      // cut in; a white helmet enclosed between two black ones lies toppled, another white one stands by (the real 3D pieces,
      // atlas/models/latrunculi.js, scaled up)
      const top = M({ map: X.canvasTex('iclt2', 512, 512, (c, W) => {
        let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        c.fillStyle = '#a88a5e'; c.fillRect(0, 0, W, W);
        for (let k = 0; k < 60; k++) { const x = r() * W, y = r() * W, rr = 20 + r() * 90, g = c.createRadialGradient(x, y, 0, x, y, rr), col = r() < .55 ? '120,92,58' : '226,206,168'; g.addColorStop(0, `rgba(${col},${.18 + r() * .2})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
        for (let k = 0; k < 500; k++) { c.fillStyle = `rgba(70,50,30,${.25 + r() * .45})`; const x = r() * W, y = r() * W, s = 1.5 + r() * 4; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }
        const st = W / 3; c.lineCap = 'round';
        for (let i = 1; i < 3; i++) for (const [lw, col] of [[16, 'rgba(70,48,26,.9)'], [6, 'rgba(42,28,14,.95)']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(i * st + (r() - .5) * 4, 0); c.lineTo(i * st, W); c.stroke(); c.beginPath(); c.moveTo(0, i * st); c.lineTo(W, i * st + (r() - .5) * 4); c.stroke(); }
        c.strokeStyle = 'rgba(50,34,20,.8)'; c.lineWidth = 3; c.beginPath(); let x = W * .9, y = W * .05; c.moveTo(x, y); for (let i = 0; i < 14; i++) { x -= 10 + r() * 14; y += 8 + r() * 16; c.lineTo(x, y); } c.stroke();
        const e = c.createLinearGradient(0, 0, 0, W); e.addColorStop(0, 'rgba(70,48,26,.35)'); e.addColorStop(.12, 'rgba(70,48,26,0)'); e.addColorStop(.88, 'rgba(70,48,26,0)'); e.addColorStop(1, 'rgba(70,48,26,.35)'); c.fillStyle = e; c.fillRect(0, 0, W, W);
      }), roughness: .92 });
      const side = C(0x6b553a, { roughness: .95 });   // weathered limestone, dark with soil
      const g = boardChunk(3, 3.6, top, side);
      const S = 3.1 / 3, p = i => -1.55 + S * (i + .5), L = X.latrunculi, k = 1.45;
      const helm = (col, inc) => { const o = L.piece(col, 'helm'); if (inc) L.turn(o, 1); o.scale.setScalar(k); return o; };
      g.add(at(helm(1), p(0), .5, p(1))); g.add(at(helm(2, true), p(1), .5, p(1))); g.add(HERO(at(helm(1), p(2), .5, p(1))));
      g.add(at(helm(2), p(2), .5, p(2)));
      return g;
    },
    diamond() {   // (2026-11-30) ダイヤモンドゲーム: a small six-pointed star inlaid in walnut — gilt outline, a garnet camp in front and a sapphire one behind, brass-rimmed holes — big glossy marbles, one red marble in mid-hop over a blue one
      const u = .355, SQ = Math.sqrt(3) / 2, cells = [];
      for (let z = -4; z <= 4; z++) for (let x = -4; x <= 4; x++) { const y = -x - z; if ((x <= 2 && y <= 2 && z <= 2) || (x >= -2 && y >= -2 && z >= -2)) cells.push({ x, z, px: (x + z / 2) * u, pz: z * SQ * u, pt: z > 2 ? 'f' : z < -2 ? 'b' : '' }); }
      const tips = [[4, -2], [-4, 2], [-2, 4], [2, -4], [-2, -2], [2, 2]].map(([x, z]) => [(x + z / 2) * u * 1.18, z * SQ * u * 1.18]);
      const inner = [[2, 0], [0, 2], [-2, 2], [-2, 0], [0, -2], [2, -2]].map(([x, z]) => [(x + z / 2) * u * 1.18, z * SQ * u * 1.18]);
      const ring = []; { const all = tips.map(p => ({ p, a: Math.atan2(p[1], p[0]) })).concat(inner.map(p => ({ p, a: Math.atan2(p[1], p[0]) }))).sort((a, b) => a.a - b.a); all.forEach(o => ring.push(o.p)); }
      const top = M({ map: X.canvasTex('icdm2', 1024, 1024, (c, W) => {
        const X0 = v => (v / 3.1 + .5) * W;
        const gr = c.createLinearGradient(0, 0, W, W); gr.addColorStop(0, '#6e4224'); gr.addColorStop(1, '#4a2914'); c.fillStyle = gr; c.fillRect(0, 0, W, W);
        let sd = 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let k = 0; k < 240; k++) { const y = r() * W; c.strokeStyle = r() < .6 ? 'rgba(30,14,4,.3)' : 'rgba(200,140,90,.1)'; c.lineWidth = 1 + r() * 4; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * .3, y + (r() - .5) * 40, W * .7, y + (r() - .5) * 40, W, y + (r() - .5) * 30); c.stroke(); }
        const star = () => { c.beginPath(); ring.forEach(([x, z], i) => i ? c.lineTo(X0(x), X0(z)) : c.moveTo(X0(x), X0(z))); c.closePath(); };
        star(); c.fillStyle = '#3a200f'; c.fill();
        const camp = (tip, col) => { const [tx, tz] = tip, i = inner.map((p, k) => [k, Math.hypot(p[0] - tx, p[1] - tz)]).sort((a, b) => a[1] - b[1]); const A = inner[i[0][0]], B = inner[i[1][0]]; c.beginPath(); c.moveTo(X0(tx), X0(tz)); c.lineTo(X0(A[0]), X0(A[1])); c.lineTo(X0(B[0]), X0(B[1])); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = '#e8c46e'; c.lineWidth = 9; c.stroke(); };
        camp(tips[2], '#8e1f24'); camp(tips[3], '#1c4282');
        star(); c.strokeStyle = '#e8c46e'; c.lineWidth = 16; c.lineJoin = 'round'; c.stroke();
        cells.forEach(o => { c.fillStyle = '#120702'; c.beginPath(); c.arc(X0(o.px), X0(o.pz), W * .026, 0, 7); c.fill(); c.strokeStyle = '#e8c46e'; c.lineWidth = 6; c.stroke(); });
      }), roughness: .3 });
      const g = boardChunk(3, 3.6, top, M({ map: X.wood('icdmw', '#7a4a28', '#3a1e0c') }));
      const TY = .52;
      const glass = col => C(col, { roughness: .04, metalness: .25 }), hi = C(0xffffff, { roughness: .1 });
      const put = (col, o, y = .19, sc = 1) => { const b = ball(.245 * sc, glass(col)); g.add(at(b, o.px, TY + y, o.pz)); const h = ball(.06 * sc, hi, .6); g.add(at(h, o.px - .07 * sc, TY + y + .12 * sc, o.pz + .06 * sc)); };
      const cell = (x, z) => cells.find(o => o.x === x && o.z === z);
      [cell(-2, 4), cell(-1, 3), cell(-2, 3)].forEach(o => put(0xd8433b, o, .24, 1.25)); [cell(2, -4), cell(1, -3)].forEach(o => put(0x2f6fd0, o, .24, 1.25));
      put(0x2f6fd0, cell(0, 0), .24, 1.25);
      const mid = cell(0, 0), from = cell(0, 2), to = cell(0, -2);
      const jx = (mid.px + from.px) / 2 * .4 + mid.px * .6, jz = (mid.pz + from.pz) / 2 * .4 + mid.pz * .6;
      put(0xd8433b, { px: jx, pz: jz }, 1.0, 1.45);
      const gold = C(0xffd66b, { roughness: .25, metalness: .7 });
      for (let k = 1; k < 8; k++) { const t = k / 8, x = from.px + (to.px - from.px) * t, z = from.pz + (to.pz - from.pz) * t, y = .2 + Math.sin(t * Math.PI) * .95; if (Math.abs(t - .45) < .09) continue; g.add(at(ball(.03, gold), x, TY + y, z)); }
      return g;
    },
    chaturaji() {   // (2026-12-04) チャトラジ: a corner of the sandalwood ashtapada — the ebony-and-ivory inlay band, the crossed squares — the red king under its
      // parasol in front, a green elephant and a yellow horse behind, a black boat at the side, two long bone dice lying on the board
      const top = M({ map: X.canvasTex('icch1', 1024, 1024, (c, W) => {
        const gr = c.createLinearGradient(0, 0, W, W); gr.addColorStop(0, '#e6c08a'); gr.addColorStop(1, '#c99a5e'); c.fillStyle = gr; c.fillRect(0, 0, W, W);
        let sd = 9; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let k = 0; k < 220; k++) { const y = r() * W; c.strokeStyle = r() < .6 ? 'rgba(120,70,30,.16)' : 'rgba(255,235,200,.14)'; c.lineWidth = 1 + r() * 3; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * .3, y + (r() - .5) * 30, W * .7, y + (r() - .5) * 30, W, y + (r() - .5) * 20); c.stroke(); }
        const B = W * .1;   // the inlay band round the edge: ebony with ivory lozenges
        c.fillStyle = '#2a1a12'; c.fillRect(0, 0, W, B); c.fillRect(0, W - B, W, B); c.fillRect(0, 0, B, W); c.fillRect(W - B, 0, B, W);
        c.fillStyle = '#f3e6c8'; for (let i = 0; i < 12; i++) { const t = B + (i + .5) * (W - 2 * B) / 12, h = B * .32; for (const [x, y, v] of [[t, B / 2, 0], [t, W - B / 2, 0], [B / 2, t, 1], [W - B / 2, t, 1]]) { c.beginPath(); c.moveTo(x - (v ? h * .6 : h), y); c.lineTo(x, y - (v ? h : h * .6)); c.lineTo(x + (v ? h * .6 : h), y); c.lineTo(x, y + (v ? h : h * .6)); c.closePath(); c.fill(); } }
        c.strokeStyle = '#d6a64a'; c.lineWidth = 8; c.strokeRect(B, B, W - 2 * B, W - 2 * B);
        const n = 4, st = (W - 2 * B) / n; c.strokeStyle = '#4a2c14'; c.lineWidth = 7;
        for (let i = 1; i < n; i++) { c.beginPath(); c.moveTo(B + i * st, B); c.lineTo(B + i * st, W - B); c.stroke(); c.beginPath(); c.moveTo(B, B + i * st); c.lineTo(W - B, B + i * st); c.stroke(); }
        c.lineWidth = 6; for (const [x, y] of [[2, 1], [1, 2]]) { const x0 = B + x * st + st * .25, y0 = B + y * st + st * .25, d = st * .5; c.beginPath(); c.arc(x0 + d / 2, y0 + d / 2, d * .62, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + d, y0 + d); c.moveTo(x0 + d, y0); c.lineTo(x0, y0 + d); c.stroke(); }
      }), roughness: .45 });
      // (the side: a rosewood grain drawn here — the shared wood texture is filled in later by texgen and would still be blank)
      const side = M({ map: X.canvasTex('icchw2', 512, 256, (c, W, H) => { H = H || 256; const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#7a4222'); gr.addColorStop(1, '#4a2412'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
        let sd = 4; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 90; k++) { const y = r() * H; c.strokeStyle = r() < .6 ? 'rgba(30,10,2,.28)' : 'rgba(220,150,90,.12)'; c.lineWidth = 1 + r() * 3; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * .3, y + (r() - .5) * 16, W * .7, y + (r() - .5) * 16, W, y + (r() - .5) * 10); c.stroke(); } }), roughness: .5 });
      const g = boardChunk(4, 3.6, top, side);
      const D = X.chaturaji, TY = .5, st = (3.1 * .8) / 4, p = i => -3.1 * .4 + st * (i + .5);
      // (turned a quarter-π for the icon: on screen cell (0, 0) is the left corner, (3, 3) the right, (3, 0) behind, (0, 3) in front)
      const put = (k, t, set, i, j, ry, sc) => { const o = D.piece(k, t, set); o.scale.setScalar(sc || 1.35); g.add(at(o, p(i), TY, p(j), 0, ry || 0, 0)); return o; };
      put(2, 3, 'lac', .35, 2.65, Math.PI * .1, 1.3); put(1, 2, 'lac', .3, .3, Math.PI * .3, 1.3); put(0, 4, 'lac', 3, 3, Math.PI * 1.25, 1.3); HERO(put(3, 1, 'lac', 1.9, 1.1, Math.PI * .25, 1.55));   // ((1, 2) moved in from the left corner 2026-12-04: it stuck out past the base)
      const d1 = D.die(), d2 = D.die(); d1.scale.setScalar(1.3); d2.scale.setScalar(1.3);
      g.add(at(d1, p(1.45), TY + D.DW * 1.3 / 2, p(2.75), 0, .7, 0)); d1.rotation.x = D.FACE_ROT[5]; g.add(at(d2, p(1.95), TY + D.DW * 1.3 / 2, p(3.15), 0, .95, 0)); d2.rotation.x = D.FACE_ROT[3];
      return g;
    },
    foxgeese() {   // (2026-11-19: the meadow board and the cute pieces, the 2D / 3D defaults) the middle of the cross: a sunny grass board with cream paths and white stones, a round fox leaping over a round goose, two more geese waiting
      const top = M({ map: X.canvasTex('icfg2', 512, 512, (c, W) => {
        c.fillStyle = '#5fae3a'; c.fillRect(0, 0, W, W);
        let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let k = 0; k < 900; k++) { c.fillStyle = r() < .5 ? 'rgba(56,120,32,.4)' : 'rgba(170,220,110,.4)'; c.fillRect(r() * W, r() * W, 2, 5 + r() * 4); }
        const a = W / 6, b = W / 2, d = W - a; c.lineCap = 'round';
        const path = (x0, y0, x1, y1) => { for (const [w, col] of [[30, '#e9cf9a'], [20, '#fbf0d6']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } };
        for (const v of [a, b, d]) { path(v, a, v, d); path(a, v, d, v); }
        path(a, a, d, d); path(d, a, a, d);
        c.setLineDash([16, 12]); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4; c.strokeRect(a * .38, a * .38, W - a * .76, W - a * .76); c.setLineDash([]);
        for (const x of [a, b, d]) for (const y of [a, b, d]) { c.fillStyle = 'rgba(120,90,40,.25)'; c.beginPath(); c.arc(x + 2, y + 4, 26, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 24, 0, 7); c.fill(); }
      }), roughness: .75 });
      const g = boardChunk(3, 3.6, top, M({ map: X.wood('icfgw2', '#d6a466', '#9c6a32') }));
      const S = 3.1 / 3, p = i => -1.55 + S * (i + .5);
      const ink = C(0x2a1a12, { roughness: .3 }), cheek = C(0xf7a8b0, { roughness: .6 });
      const face = (o, y, z, w) => {   // two shiny eyes and pink cheeks on a round head
        for (const sx of [-1, 1]) { const e = ball(.07, ink); e.position.set(sx * w, y, z); o.add(e); const hl = ball(.022, C(0xffffff, { roughness: .2 })); hl.position.set(sx * w + .02, y + .03, z + .06); o.add(hl);
          const ck = ball(.08, cheek, .45); ck.position.set(sx * (w + .13), y - .12, z - .05); o.add(ck); } };
      const goose = sc => { const o = new T.Group(), m = C(0xffffff, { roughness: .35 }), body = ball(.46, m, .92); body.position.y = .42; o.add(body);
        face(o, .52, .38, .15);
        const bill = ball(.13, C(0xf5a02a, { roughness: .35 }), .55); bill.position.set(0, .42, .47); bill.scale.set(1.2, .55, 1); o.add(bill);
        o.scale.setScalar(sc); return o; };
      const fox = sc => { const o = new T.Group(), m = C(0xee7f2e, { roughness: .4 }), body = ball(.5, m, .9); body.position.y = .45; o.add(body);
        for (const sx of [-1, 1]) { const e = mesh(new T.ConeGeometry(.17, .34, 18), m); e.position.set(sx * .27, .92, -.02); e.rotation.z = -sx * .28; o.add(e);
          const tip = mesh(new T.ConeGeometry(.075, .13, 14), C(0x4a2a18, { roughness: .5 })); tip.position.set(sx * .335, 1.05, -.02); tip.rotation.z = -sx * .28; o.add(tip); }
        const muz = ball(.26, C(0xfff6ea, { roughness: .45 }), .72); muz.position.set(0, .32, .32); o.add(muz);
        face(o, .56, .4, .17);
        const nose = ball(.055, ink); nose.position.set(0, .42, .55); o.add(nose);
        o.scale.setScalar(sc); return o; };
      g.add(at(goose(.8), p(1), .5, p(1), 0, -.35)); g.add(at(goose(.8), p(0), .5, p(1), 0, -.1)); g.add(at(goose(.8), p(2), .5, p(2), 0, -.6));   // (the faces toward the camera)
      g.add(HERO(at(fox(1.25), p(1) + .05, 2.0, p(1) - .05, .3, -.35, -.12)));   // over the goose in the middle, towards the empty point, looking at us
      const dotM = gloss(0xffb43a);
      for (let i = 0; i < 5; i++) { const t = (i + .5) / 5, d = ball(.075, dotM); d.position.set(p(2) + (p(0) - p(2)) * t, .7 + Math.sin(t * Math.PI) * 1.05, p(0) + (p(2) - p(0)) * t); g.add(d); }
      return g;
    },
    domino() {   // (2026-11-30) a corner of the Caribbean café table: a short line of ivory tiles (a double across), and a big [6|6] tipping over onto it
      const PIP = { 0: [], 1: [[.5, .5]], 2: [[.25, .25], [.75, .75]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.25, .25], [.75, .25], [.25, .75], [.75, .75]], 5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], 6: [[.25, .2], [.75, .2], [.25, .5], [.75, .5], [.25, .8], [.75, .8]] };
      const face = (a, b) => M({ map: X.canvasTex('icdm' + a + b, 256, 512, (c, W, H) => { H = H || 512;
        const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#fff8e6'); g.addColorStop(1, '#ecdcb8'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        c.strokeStyle = '#5a4528'; c.lineWidth = 7; c.beginPath(); c.moveTo(W * .1, H / 2); c.lineTo(W * .9, H / 2); c.stroke();
        c.fillStyle = '#c9a24e'; c.beginPath(); c.arc(W / 2, H / 2, 13, 0, 7); c.fill();
        [[a, 0], [b, H / 2]].forEach(([v, y0]) => PIP[v].forEach(([u, w]) => { const x = W * (.17 + u * .66), y = y0 + H / 2 * (.17 + w * .66); c.fillStyle = 'rgba(110,80,40,.5)'; c.beginPath(); c.arc(x - 1, y - 2, 25, 0, 7); c.fill(); c.fillStyle = '#17110b'; c.beginPath(); c.arc(x, y, 22, 0, 7); c.fill(); }));
      }), roughness: .3, clearcoat: .5, bump: false });
      const ivory = C(0xf1e4c4, { roughness: .35 });
      // a tile: long axis z (a on −z), width x, its face up; s: scale
      const tile = (a, b, s = 1) => { const o = new T.Group(); o.add(at(rbox(.62 * s, .3 * s, 1.24 * s, .1 * s, ivory), 0, 0, 0)); const f = mesh(new T.PlaneGeometry(.56 * s, 1.18 * s), face(a, b)); f.rotation.x = -Math.PI / 2; f.position.y = .301 * s; o.add(f); return o; };
      const top = M({ map: X.canvasTex('icdmTop', 512, 512, (c, W) => { const n = 4, ph = W / n; for (let i = 0; i < n; i++) { const y = i * ph, g = c.createLinearGradient(0, y, 0, y + ph); g.addColorStop(0, '#3db0ad'); g.addColorStop(1, '#2a9091'); c.fillStyle = g; c.fillRect(0, y, W, ph);
        for (let k = 0; k < 30; k++) { c.fillStyle = `rgba(${k % 2 ? '196,150,96' : '120,84,52'},${.12 + (k * 37 % 10) / 40})`; c.beginPath(); c.ellipse((k * 97) % W, y + (k * 53) % ph, 10 + (k * 13) % 50, 2, 0, 0, 7); c.fill(); }
        c.fillStyle = 'rgba(8,40,40,.75)'; c.fillRect(0, y, W, 5); } }), roughness: .8 });
      const g = boardChunk(3, 3.6, top, C(0xe9dcc0, { roughness: .55 }));
      const Y = BASE_H + .004;
      g.add(at(tile(3, 5), -.95, Y, .9, 0, Math.PI / 2, 0));
      g.add(at(tile(5, 5), .02, Y, .9, 0, 0, 0));
      g.add(at(tile(5, 1), .99, Y, .9, 0, Math.PI / 2, 0));
      g.add(at(tile(2, 3), -.95 - .31 - .62, Y, .9 - .31 - .62, 0, 0, 0));
      // the big double six, tipping over toward the line (the falling domino)
      const big = tile(6, 6, 1.8); big.rotation.set(1.0, -.78, 0); big.position.set(-.15, Y + .72, -.25); g.add(HERO(big));
      return g;
    },
    golf() {   // フリックリンクス: a corner of hexagonal turf tiles (one raised a level, its layered edge showing), the flag in the cup, a big dimpled ball
      const top = M({ map: X.canvasTex('icgf', 512, 512, (c, W) => {
        c.fillStyle = '#3f8f2c'; c.fillRect(0, 0, W, W);
        const R = W / 6.2, hx = (x, y, f, s) => { c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; c.lineTo(x + Math.cos(a) * R * .94, y + Math.sin(a) * R * .94); } c.closePath(); c.fillStyle = f; c.fill(); c.strokeStyle = s; c.lineWidth = 5; c.stroke(); };
        for (let q = -1; q < 6; q++) for (let r = -1; r < 6; r++) { const x = q * R * 1.5, y = (r + (q & 1) * .5) * R * Math.sqrt(3); hx(x, y, (q + r) % 3 === 0 ? '#79c84a' : (q + 2 * r) % 4 === 0 ? '#e9d3a0' : (q * r) % 5 === 1 ? '#3b8fd6' : '#64b43c', '#2c5d22'); }
      }), roughness: .85 });
      const g = boardChunk(3, 3.6, top, C(0x1f9d2f, { roughness: .5, clearcoat: .3 }));
      const Y = g.userData.lift + .5, hexG = (r, h) => { const q = new T.CylinderGeometry(r, r, h, 6); return q; };
      const turf = C(0x86cc56, { roughness: .8 }), side = C(0x7a5536, { roughness: .8 });
      const tile = new T.Group(); const body = mesh(hexG(.95, .5), side); body.position.y = .25; tile.add(body); const face = mesh(hexG(.92, .06), turf); face.position.y = .52; tile.add(face);
      tile.position.set(.55, Y, -.45); g.add(tile);
      const cup = mesh(new T.CylinderGeometry(.16, .16, .03, 24), C(0x111111, { roughness: 1 })); cup.position.set(.55, Y + .565, -.45); g.add(cup);
      const pole = mesh(new T.CylinderGeometry(.035, .035, 1.5, 10), C(0xf6f6f0)); pole.position.set(.55, Y + 1.3, -.45); g.add(pole);   // (a little shorter 2026-12-04: the tall flag made the icon fit by height, its base 5px narrower than the others)
      const flag = mesh(new T.PlaneGeometry(.75, .48), C(0xe8323a, { side: T.DoubleSide, roughness: .6 })); flag.position.set(.92, Y + 1.8, -.45); g.add(flag);
      const dimp = M({ map: X.canvasTex('icgfb', 256, 128, (c, W) => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, W / 2); for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(0,0,0,.13)'; c.beginPath(); c.arc((i + (j & 1) * .5) * W / 16, (j + .5) * W / 16, W / 44, 0, 7); c.fill(); } }), roughness: .3, clearcoat: .6 });
      const ball = mesh(new T.SphereGeometry(.62, 40, 28), dimp); ball.position.set(-.55, Y + .62, .5); g.add(HERO(ball));
      return g;
    },
    cube4() {   // 立体四目並べ (the game of the 16 posts): a plywood base with 3×3 posts seen from a corner, black and white wooden beads
      // stacked on them, a big golden bead coming down onto a post (the next move)
      const top = M({ map: X.wood('icc4b', '#d9ae74', '#b0814a'), roughness: .5 });
      const g = boardChunk(3, 3.6, top, C(0xa8743e, { roughness: .6 }));
      const S = 3.1 / 3, p = i => -1.55 + S * (i + .5), y0 = 1.06;
      const post = C(0xefd6a6, { roughness: .45 }), blk = C(0x1d1b1a, { roughness: .25, clearcoat: .9 }), wht = C(0xf8f0e0, { roughness: .45 });
      const stacks = [[1, 2], [2], [1, 2], [2, 1], [1], [2, 1], [1], [], [2]];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const r = mesh(new T.CylinderGeometry(.07, .07, 1.72, 14), post); r.position.set(p(i), y0 + .86, p(j)); g.add(r);
        (stacks[i * 3 + j] || []).forEach((c, k) => { const b = mesh(new T.SphereGeometry(.4, 24, 16), c === 1 ? blk : wht); b.scale.y = .9; b.position.set(p(i), y0 + .36 + k * .72, p(j)); g.add(b); });
      }
      const gold = C(0xf2b632, { roughness: .2, metalness: .3, clearcoat: 1 }); const big = mesh(new T.SphereGeometry(.46, 28, 18), gold); big.scale.y = .9; big.position.set(p(1), y0 + 2.2, p(2)); g.add(big);
      return g;
    },
    slither() {   // すうじループ (2026-12-04, light): a washi-white tile with a 4×4 lattice of slate studs, the loop as one glossy tube
      // in deep teal (no neon, no rainbow), three cream number tiles inside and beside it, and a "3" floating up
      const g = new T.Group(), S = 1.02, P = (i, j) => [(i - 1.5) * S, (j - 1.5) * S];
      g.add(at(rbox(3.9, .3, 3.9, .3, C(0xf3efe6, { roughness: .55 }), true), 0, 0, 0));
      const stud = C(0x55646c, { roughness: .35 });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const [x, z] = P(i, j); g.add(at(mesh(new T.CylinderGeometry(.075, .075, .1, 14), stud), x, .33, z)); }
      const ink = C(0x2f7f86, { roughness: .16, clearcoat: 1, clearcoatRoughness: .06 });
      const tube = (a, b) => { const A = new T.Vector3(a[0], .42, a[1]), B = new T.Vector3(b[0], .42, b[1]), m = mesh(new T.CylinderGeometry(.13, .13, A.distanceTo(B), 18, 1), ink); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return m; };
      const loop = [[0, 0], [2, 0], [2, 1], [3, 1], [3, 3], [1, 3], [1, 2], [0, 2], [0, 0]];
      for (let k = 0; k < loop.length - 1; k++) { g.add(tube(P(...loop[k]), P(...loop[k + 1]))); const [x, z] = P(...loop[k]); const j = mesh(new T.SphereGeometry(.13, 18, 12), ink); j.position.set(x, .42, z); g.add(j); }
      const nt = (n, i, j) => { const t = numTile(n, .62, '#fbf7ee', '#2c3a40'); const [x, z] = P(i + .5, j + .5); return at(t, x, .28, z); };
      g.add(nt(3, 0, 0), nt(2, 1, 1), nt(3, 2, 2));
      g.add(at(numTile(3, .95, '#2f7f86', '#fbf7ee'), .55, 1.75, -.35, .35, .3, -.2));
      return g;
    },
    hitofude() {   // ひとふでライン (2026-12-10, the game's neon look): a corner of the night board — a dark glass tile with a faint dot
      // grid in a dark frame lined with a thin cyan tube; a five-pointed star traced in one stroke: three and a bit of its lines lit as
      // a neon tube in one colour (the game's line is always one colour, here the pink of the ミント theme part way through), the rest
      // dim glass tubes, the points rings (lit where the line has passed), and the pen's glowing bead at the line's end
      const g = new T.Group(), E = 3.5, Y = .52, S2 = Math.SQRT1_2;
      const q = new URLSearchParams(location.search), LC = q.get('hfc') ? parseInt(q.get('hfc'), 16) : 0xff4aa6;
      const lc = new T.Color(LC), hot = lc.clone().lerp(new T.Color(0xffffff), .5), css = c => '#' + c.getHexString();
      // the star in the picture's own frame (u right, v up: the icon's camera looks from (−x, +z), so up the picture is (+x, −z))
      const R = 1.42, xz = (u, v) => [(u + v) * S2, (u - v) * S2];
      const P = [0, 1, 2, 3, 4].map(k => { const a = Math.PI / 2 + k * Math.PI * 2 / 5; return xz(Math.cos(a) * R, Math.sin(a) * R - .08); });
      // the stroke 0→2→4→1, then a little way on toward 3 (the pen stops short of the crossing, out in the open)
      const half = [P[1][0] + (P[3][0] - P[1][0]) * .27, P[1][1] + (P[3][1] - P[1][1]) * .27];
      const LIT = [[P[0], P[2]], [P[2], P[4]], [P[4], P[1]], [P[1], half]], DIM = [[half, P[3]], [P[3], P[0]]];
      const top = M({ map: X.canvasTex('ichf-top2-' + LC, 1024, 1024, (c, W) => {
        const k = W / E, cx = x => W / 2 + x * k, gr = c.createRadialGradient(W * .5, W * .46, W * .05, W / 2, W / 2, W * .72);
        gr.addColorStop(0, '#174837'); gr.addColorStop(1, '#0a2119'); c.fillStyle = gr; c.fillRect(0, 0, W, W);
        c.fillStyle = 'rgba(150,255,225,.13)'; const st = .25 * k; for (let x = st / 2; x < W; x += st) for (let y = st / 2; y < W; y += st) { c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); }
        // the light the tubes throw on the glass: soft and wide under the lit line, faint under the dim ones
        c.lineCap = c.lineJoin = 'round'; c.globalCompositeOperation = 'lighter';
        const glowLine = (segs, col, a, w, blur) => { c.save(); c.filter = `blur(${blur}px)`; c.strokeStyle = col; c.globalAlpha = a; c.lineWidth = w; segs.forEach(([A, B]) => { c.beginPath(); c.moveTo(cx(A[0]), cx(A[1])); c.lineTo(cx(B[0]), cx(B[1])); c.stroke(); }); c.restore(); };
        glowLine(DIM, '#5fd6b4', .16, 26, 14);
        glowLine(LIT, css(lc), .55, 70, 34); glowLine(LIT, css(lc), .45, 26, 10);
        c.save(); c.filter = 'blur(26px)'; c.fillStyle = css(lc); c.globalAlpha = .7; c.beginPath(); c.arc(cx(half[0]), cx(half[1]), 70, 0, 7); c.fill(); c.restore();
      }), roughness: .22, metalness: .1, bump: false });
      const rimM = C(0x0d1f1c, { roughness: .3 });
      g.add(at(mesh(new T.BoxGeometry(E, .2, E), [rimM, rimM, top, rimM, rimM, rimM]), 0, .1, 0));
      // the frame: dark glossy rails, a thin cyan neon tube along the inner edge (the game's cards wear the same line)
      const frame = C(0x16302c, { roughness: .2, clearcoat: .8 }), N = (col, o) => new T.MeshBasicMaterial(Object.assign({ color: col, toneMapped: false }, o || {})), cyan = N(0x2ad2cc);
      [[0, -E / 2], [0, E / 2]].forEach(([x, z]) => g.add(at(rbox(E + .1, .16, .14, .06, frame, true), x, .2, z)));
      [[-E / 2, 0], [E / 2, 0]].forEach(([x, z]) => g.add(at(rbox(.14, .16, E + .1, .06, frame, true), x, .2, z)));
      const tube = (A, B, r, m, y) => { const a = new T.Vector3(A[0], y, A[1]), b = new T.Vector3(B[0], y, B[1]), t = mesh(new T.CylinderGeometry(r, r, a.distanceTo(b), 16, 1), m);
        t.position.copy(a).add(b).multiplyScalar(.5); t.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); t.castShadow = false; return t; };
      const e = E / 2 - .1; [[[-e, -e], [e, -e]], [[e, -e], [e, e]], [[e, e], [-e, e]], [[-e, e], [-e, -e]]].forEach(([A, B]) => g.add(tube(A, B, .026, cyan, .39)));
      // the dim tubes: a pale glass sleeve round a dark core (a neon tube switched off)
      const glassM = M({ color: 0x8fdcc4, emissive: 0x2a9c80, emissiveIntensity: .3, roughness: .08, transparent: true, opacity: .4, depthWrite: false }), coreM = C(0x1a4a40, { roughness: .3 });
      DIM.forEach(([A, B]) => { g.add(tube(A, B, .075, glassM, Y)); g.add(tube(A, B, .035, coreM, Y)); });
      // the lit line: a white-hot core in the line's colour, a soft halo round it
      // (unlit and outside the tone mapping, as a neon tube: lit materials turned the pink pastel)
      const coreL = N(css(hot)), tubeL = N(LC), haloL = N(LC, { transparent: true, opacity: .17, depthWrite: false, blending: T.AdditiveBlending });
      const head = new T.Group();   // (the lit line, its points and the pen)
      LIT.forEach(([A, B]) => { const o = head; o.add(tube(A, B, .032, coreL, Y)); o.add(tube(A, B, .09, tubeL, Y)); o.add(tube(A, B, .17, haloL, Y)); });
      LIT.slice(0, -1).forEach(([, B]) => { const j = ball(.09, tubeL); j.castShadow = false; head.add(at(j, B[0], Y, B[1])); });
      // the points: rings, dim (mint glass) or lit (the line's colour, a bright core)
      const ringOff = M({ color: 0x7fd8bc, emissive: 0x2a9c80, emissiveIntensity: .45, roughness: .25 }), ringOn = N(LC);
      const hole = C(0x0c1d1a, { roughness: .3 });
      P.forEach((p, i) => { const on = i !== 3, o = new T.Group();
        const r = mesh(new T.TorusGeometry(.19, .055, 14, 40), on ? ringOn : ringOff); r.rotation.x = -Math.PI / 2; r.castShadow = false; o.add(r);
        const d = mesh(new T.CircleGeometry(.15, 32), on ? coreL : hole);
        const post = mesh(new T.CylinderGeometry(.035, .05, Y - .2, 10), glassM); g.add(at(post, p[0], (Y + .2) / 2, p[1])); d.rotation.x = -Math.PI / 2; d.position.y = .005; o.add(d);
        if (on) { const h = mesh(new T.CircleGeometry(.36, 32), haloL); h.rotation.x = -Math.PI / 2; h.position.y = -.02; o.add(h); }
        (on ? head : g).add(at(o, p[0], Y, p[1])); });
      // the pen: a glowing bead at the line's end in a ring of light
      const bead = ball(.15, N(0xfff0f8)); bead.castShadow = false; head.add(at(bead, half[0], Y + .04, half[1]));
      const aura = ball(.28, haloL); aura.castShadow = false; head.add(at(aura, half[0], Y + .04, half[1]));
      const pr = mesh(new T.TorusGeometry(.36, .035, 12, 48), N(LC, { transparent: true, opacity: .85 })); pr.rotation.x = -Math.PI / 2; pr.castShadow = false; head.add(at(pr, half[0], Y, half[1], -Math.PI / 2));
      const pg = mesh(new T.CircleGeometry(.5, 40), N(LC, { transparent: true, opacity: .25, depthWrite: false, blending: T.AdditiveBlending })); pg.castShadow = false; head.add(at(pg, half[0], Y - .02, half[1], -Math.PI / 2));
      g.add(HERO(head));
      return g;
    },
    mines() {   // はちみつスイーパー (2026-12-05, was キノコスイーパー): a little honeycomb of seven wax cells on the board — four capped with
      // glossy golden domes, two opened and full of pale honey with a number in them, one with a blue-violet flower (the marker) — and
      // ネクタ, the round honeybee guide, hovering over it with glassy wings (big eyes, rosy cheeks, pink-tipped antennae)
      const g = new T.Group(), R = .7, DX = R * Math.sqrt(3), DY = R * 1.5;
      const wall = C(0xe0a234, { roughness: .4 }), wallTop = C(0xf3c45a, { roughness: .35 });
      const capM = C(0xf2b23a, { roughness: .16, clearcoat: 1, clearcoatRoughness: .08 }), honeyM = C(0xffe39a, { roughness: .2, clearcoat: .8 });
      const numTex = n => M({ map: X.canvasTex('ichv-n' + n, 256, 256, (c, W) => { c.fillStyle = '#fff4cf'; c.fillRect(0, 0, W, W); c.fillStyle = ['', '#1f54a6', '#2a7530', '#b9381f'][n]; c.font = '800 200px Jost, Fredoka, "Arial Rounded MT Bold", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, W / 2, W / 2 + 14); }), roughness: .5 });
      const cell = (x, z, kind) => {
        const o = new T.Group();
        const prism = mesh(new T.CylinderGeometry(R, R, .5, 6, 1), wall); prism.rotation.y = Math.PI / 2; prism.position.y = .25; o.add(prism);
        // the wall's top: a hexagonal ring (the cell is open inside)
        const hexS = (r) => { const sh = new T.Shape(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; const px = Math.cos(a) * r, pz = Math.sin(a) * r; if (k) sh.lineTo(px, pz); else sh.moveTo(px, pz); } sh.closePath(); return sh; };
        const ringS = hexS(R * .99), hole = hexS(R * .84); ringS.holes.push(hole);
        const rg = new T.ExtrudeGeometry(ringS, { depth: .12, bevelEnabled: false }); rg.rotateX(-Math.PI / 2); const rim = mesh(rg, wallTop); rim.position.y = .5; o.add(rim);
        if (kind === 'cap' || kind === 'flower') {
          const dome = mesh(new T.SphereGeometry(R * .8, 6, 10, 0, Math.PI * 2, 0, Math.PI * .5), capM); dome.rotation.y = Math.PI / 2; dome.scale.y = .45; dome.position.y = .56; o.add(dome);
          if (kind === 'flower') { const pet = C(0x8f9cf6, { roughness: .35 }), mid = C(0xffc82a, { roughness: .3 });
            for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5, b = ball(.17, pet, .55); b.position.set(Math.cos(a) * .2, .86, Math.sin(a) * .2); o.add(b); }
            const c0 = ball(.12, mid, .7); c0.position.y = .9; o.add(c0); }
        } else {
          const h = mesh(new T.CylinderGeometry(R * .84, R * .84, .04, 6, 1), honeyM); h.rotation.y = Math.PI / 2; h.position.y = .52; o.add(h);
          const face = mesh(new T.CircleGeometry(R * .62, 40), numTex(kind)); face.rotation.x = -Math.PI / 2; face.rotation.z = -Math.PI / 4; face.position.y = .545; o.add(face);
        }
        return at(o, x, 0, z);
      };
      const L = [[0, 0, 'cap'], [DX, 0, 1], [-DX, 0, 'cap'], [DX / 2, DY, 'flower'], [-DX / 2, DY, 2], [DX / 2, -DY, 'cap'], [-DX / 2, -DY, 'cap']];
      // the square plinth (the icon rule: an exact square, the comb in its middle): a frame of honey-coloured wood
      g.add(rbox(3.9, .3, 3.9, .14, C(0xc99257, { roughness: .55 }), true));
      const comb = new T.Group(); L.forEach(([x, z, k]) => comb.add(cell(x, z, k))); comb.position.y = .3; g.add(comb);
      // ネクタ (2026-12-05 ユーザーが選んだ「B もちふわ」): a big round head over a small striped body, a white fluffy collar, a red
      // polka-dot scarf, glossy eyes and cheeks, short antennae with round yellow tips, small round wings, no stinger
      const bee = new T.Group(), yel = C(0xffc93a, { roughness: .3, clearcoat: .5 }), brown = C(0x6b4320, { roughness: .45 }), ink = C(0x2e1c0c, { roughness: .2, clearcoat: 1 });
      const wing = C(0xf4fbff, { roughness: .1, transparent: true, opacity: .7, side: T.DoubleSide }), fluff = C(0xfff8e6, { roughness: .7 }), red = C(0xe8574a, { roughness: .45 }), dot = C(0xffffff, { roughness: .5 });
      const body = ball(.46, yel); body.scale.set(1, .85, .95); bee.add(body);
      [-.04, .2].forEach(y => { const st = mesh(new T.TorusGeometry(.4, .09, 10, 40), brown); st.rotation.x = Math.PI / 2; st.position.y = -y; st.scale.set(1.08 - y * .5, 1, 1); bee.add(st); });
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, f = ball(.1, fluff, .7); f.position.set(Math.cos(a) * .4, .3, Math.sin(a) * .4); bee.add(f); }
      const sc = mesh(new T.TorusGeometry(.36, .085, 10, 40), red); sc.rotation.x = Math.PI / 2; sc.position.y = .4; bee.add(sc);
      [[-.14, .34], [.12, .36], [.3, .2]].forEach(([x, z]) => { const d = ball(.026, dot); d.position.set(x, .43, z); bee.add(d); });
      const tail = mesh(new T.BoxGeometry(.13, .3, .04), red); tail.position.set(.16, .2, .4); tail.rotation.z = -.3; bee.add(tail);
      const head = ball(.6, C(0xffe27a, { roughness: .28, clearcoat: .6 })); head.position.set(0, .92, .05); bee.add(head);
      [-.22, .22].forEach(x => { const e = ball(.12, ink); e.scale.set(.85, 1.1, .6); e.position.set(x, .95, .6); bee.add(e);
        const hl = ball(.042, C(0xffffff, { roughness: .2 })); hl.position.set(x - .03, 1.0, .66); bee.add(hl);
        const ch = ball(.09, C(0xff9aa8, { roughness: .6 }), .5); ch.position.set(x * 1.75, .78, .5); bee.add(ch); });
      { const m = mesh(new T.TorusGeometry(.06, .018, 8, 20, Math.PI), ink); m.rotation.z = Math.PI; m.position.set(0, .8, .62); bee.add(m); }
      [-1, 1].forEach(sx => { const ant = new T.CatmullRomCurve3([new T.Vector3(sx * .14, 1.42, .05), new T.Vector3(sx * .2, 1.6, .06), new T.Vector3(sx * .32, 1.7, .04)]); bee.add(mesh(new T.TubeGeometry(ant, 12, .028, 8, false), C(0x4a2e14, { roughness: .4 })));
        const tipb = ball(.085, yel); tipb.position.set(sx * .32, 1.7, .04); bee.add(tipb);
        const w = mesh(new T.CircleGeometry(.32, 32), wing); w.scale.set(1, .72, 1); w.position.set(sx * .46, .32, -.32); w.rotation.set(-.2, sx * .5, sx * .5); bee.add(w); });
      bee.scale.setScalar(1.05); g.add(HERO(at(bee, -.55, 1.15, -.45, .05, -.55, 0)));
      return g;
    },
    nobiru() {   // にょろろんアナゴン (2026-12-05; was のびのびニャロロン): a 3×3 patch of aquarium sand with two burrows, and two garden eels of
      // voxels rising out of them — Anagon (orange and white bands), tall, its round head bent forward, bead eyes, pink cheeks, little
      // pectoral fins, and a smaller pink friend; a few glass bubbles above (the night aquarium)
      const g = new T.Group(), S = 1.1, V = .11;
      const sand = C(0xcfa96e, { roughness: .9 }), sand2 = C(0xc29a60, { roughness: .9 });
      for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * S, z = ((i / 3 | 0) - 1) * S; g.add(at(rbox(1.06, .2, 1.06, .06, (i % 2) ? sand : sand2), x, 0, z)); }
      const Y0 = .2, vox = new T.BoxGeometry(V, V, V), eye = C(0x1d1726, { roughness: .25, clearcoat: .8 }), cheek = C(0xf2a0b0, { roughness: .6 }), out = C(0x5a2c1c, { roughness: .7 });
      const burrow = (x, z) => { g.add(at(new T.Mesh(new T.CylinderGeometry(.46, .5, .05, 24), C(0xf2e2bd, { roughness: .9 })), x, Y0 + .02, z)); g.add(at(new T.Mesh(new T.CylinderGeometry(.3, .3, .06, 20), C(0x2a2026, { roughness: 1 })), x, Y0 + .03, z)); };
      // one eel: a column of voxel discs (radius r) bending forward towards the top, the bands by height, a round head at the end
      const eel = (x, z, H, r, cA, cB, band, turn) => {
        const e = new T.Group(), put = (i, y, j, m) => { const b = mesh(vox, m); b.position.set(i * V, y * V, j * V); e.add(b); }, occ = new Set();
        const lean = h => Math.max(0, h - H * .55) ** 1.6 * .09;   // how far forward (+z) the column has bent at layer h
        for (let h = 0; h < H; h++) { const dz = Math.round(lean(h)), m = band && Math.floor(h / 3) % 2 ? cB : cA;
          for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { const d = i * i + j * j; if (d > r * r + 1) continue; const edge = d > (r - 1) * (r - 1) + 1 || h === H - 1; if (edge) { put(i, h, j + dz, m); occ.add(i + ',' + h + ',' + (j + dz)); } } }
        // the head: a ball a voxel wider than the neck, a little forward of the column's top
        const R2 = r + 1.6, hz = Math.round(lean(H)) + 1, hy = H + R2 - 1.5;
        for (let i = -Math.ceil(R2); i <= R2; i++) for (let y = -Math.ceil(R2); y <= R2; y++) for (let j = -Math.ceil(R2); j <= R2; j++) {
          const d = i * i + y * y + j * j; if (d > R2 * R2 || d < (R2 - 1.3) * (R2 - 1.3)) continue;
          let m = cA; const fz = j >= R2 - 1.6;
          if (fz && (i === -2 || i === 2) && (y === 1 || y === 0)) m = eye; else if (fz && (i === -3 || i === 3) && y === -1) m = cheek; else if (fz && (i === -1 || i === 0 || i === 1) && y === -2) m = out;
          put(i, hy + y, j + hz, m); }
        // pectoral fins at the neck
        [-1, 1].forEach(sx => { for (let y = 0; y < 3; y++) for (let k = 0; k < 2; k++) put(sx * (r + 1 + k), H - 4 + y - k, Math.round(lean(H - 4)) - k, band ? cB : C(0xfbe3ec, { roughness: .6 })); });
        e.position.set(x, Y0, z); e.rotation.y = turn; g.add(e); return e; };
      const orange = C(0xf39a5a, { roughness: .5 }), white = C(0xfff4ea, { roughness: .55 }), pink = C(0xf5b3c9, { roughness: .5 });
      burrow(-.25, -.3); burrow(.75, .55);
      HERO(eel(-.25, -.3, 19, 3, orange, white, true, -Math.PI / 4));
      eel(.75, .55, 11, 3, pink, pink, false, -Math.PI / 4 - .5);
      // bubbles
      const bub = C(0xdff4ff, { roughness: .05, clearcoat: 1, transparent: true, opacity: .55 });
      [[.65, 2.7, -.6, .16], [.95, 3.1, -.9, .1], [.45, 3.4, -.35, .08]].forEach(([x, y, z, r]) => g.add(at(new T.Mesh(new T.SphereGeometry(r, 16, 12), bub), x, y, z)));
      return g;
    },
    hashi() {   // 橋をかけろ (2026-12-04): a lagoon with four round islands (sand rim, grass top, the white number), a double and a single
      // wooden bridge laid between them — the puzzle just solved (2 = 2, 3 = 2 + 1, 2 = 1 + 1, 1 = 1)
      const g = new T.Group(), S = 1.1;
      const isle = n => { const o = new T.Group(); o.add(puck(.66, .36, C(0xf4e3b8, { roughness: .7 }), .4));
        const top = mesh(new T.CircleGeometry(.56, 40), M({ map: X.canvasTex('ichs-' + n, 256, 256, (c, W) => {
          const gr = c.createRadialGradient(W * .42, W * .4, 10, W / 2, W / 2, W / 2); gr.addColorStop(0, '#9fd690'); gr.addColorStop(1, '#5aa767'); c.fillStyle = gr; c.fillRect(0, 0, W, W);
          c.font = '800 160px Fredoka, "Arial Rounded MT Bold", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
          c.lineWidth = 22; c.strokeStyle = '#24553a'; c.strokeText(n, W / 2, W / 2 + 10); c.fillStyle = '#ffffff'; c.fillText(n, W / 2, W / 2 + 10); }), roughness: .6 }));
        top.position.y = .362; top.rotation.set(-Math.PI / 2, 0, -Math.PI / 4); o.add(top); return o; };
      const plankM = C(0xd39a62, { roughness: .6 }), plank2 = C(0xbd8550, { roughness: .6 }), postM = C(0x6a4428, { roughness: .6 }), rope = C(0xeadcb6, { roughness: .8 });
      // a bridge along +x of length L: planks across, posts at the ends, a rope rail each side
      const bridge = (L, w = .36) => { const o = new T.Group(), n = Math.round(L / .14);
        for (let k = 0; k < n; k++) o.add(at(rbox(.12, .09, w, .035, k % 2 ? plankM : plank2), -L / 2 + (k + .5) * L / n, 0, 0));
        [-1, 1].forEach(sz => { [-1, 1].forEach(sx => o.add(at(mesh(new T.CylinderGeometry(.035, .035, .26, 10), postM), sx * L / 2, .1, sz * (w / 2 + .02))));
          const r = mesh(new T.CylinderGeometry(.018, .018, L, 8), rope); r.rotation.z = Math.PI / 2; r.position.set(0, .2, sz * (w / 2 + .02)); o.add(r); });
        return o; };
      const water = M({ map: X.canvasTex('ichs-sea', 512, 512, (c, W) => {
        const gr = c.createRadialGradient(W / 2, W / 2, 40, W / 2, W / 2, W * .75); gr.addColorStop(0, '#5fc2bd'); gr.addColorStop(1, '#2b97a0'); c.fillStyle = gr; c.fillRect(0, 0, W, W);
        c.strokeStyle = 'rgba(220,255,248,.35)'; c.lineWidth = 5; c.lineCap = 'round'; let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 34; i++) { const x = r() * W, y = r() * W, l = 18 + r() * 30; c.beginPath(); c.moveTo(x - l, y); c.quadraticCurveTo(x, y - 8, x + l, y); c.stroke(); }
      }), roughness: .18, clearcoat: .8, bump: false });
      const sea = mesh(new T.BoxGeometry(3.5, .16, 3.5), [C(0x1d6f7e), C(0x1d6f7e), water, C(0x1d6f7e), C(0x1d6f7e), C(0x1d6f7e)]); sea.position.y = .08; g.add(sea);
      const p = [[-S, -S, '2'], [S, -S, '3'], [S, S, '2'], [-S, S, '1']];
      p.forEach(([x, z, n]) => g.add(at(n === '3' ? HERO(isle(n)) : isle(n), x, .1, z)));
      const L = 2 * S - 1.1, by = .3;
      g.add(at(bridge(L, .28), 0, by, -S - .22)); g.add(at(bridge(L, .28), 0, by, -S + .22));   // the double bridge 2 — 3
      g.add(HERO(at(bridge(L), S, by, 0, 0, Math.PI / 2, 0), 2));   // the single bridge 3 — 2
      g.add(at(bridge(L), 0, by, S));   // the last one 2 — 1: every island has its count — solved
      return g;
    },
    zeroone() {   // ゼロイチならべ (2026-12-11): a 3×3 patch of the grid — teal 0 tiles and coral 1 tiles (no three alike, the game's
      // colours), one cell still empty, and a coral 1 coming down into it (the row and the column both need a 1 there)
      // (2026-12-11: the tiles a size smaller so the plinth shows round the patch, the coming 1 lower so the icon keeps it whole,
      // the digits turned to face the viewer — the icon is seen corner-on, so a tile's own up is 45° off the screen's)
      // (2026-12-11, ユーザー「もっとデジタルっぽい方がいい」→「合わせる」: the game's digital panel, as its 3D board in table3d.js — the
      // plinth the dark bezel, a dark glass screen on it, the givens solid lit tiles with dark digits, two placed digits dark tiles
      // outlined in their colour with the digit glowing, and the lines' LEDs in the bezel: green, dark for the row and the column
      // of the empty cell)
      const g = new T.Group(), K = .94, NEON = ['#3fd9b8', '#ff8a5e'], TURN = Math.PI / 4;
      const face = (d, given) => X.canvasTex('ic-zo2' + d + (given ? 'g' : 'p'), 256, 256, (c, W) => {
        c.font = `${given ? 700 : 600} 200px Fredoka, "Arial Rounded MT Bold", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        if (given) { const gr = c.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, d ? '#ff8458' : '#2cc8a6'); gr.addColorStop(1, d ? '#d4542a' : '#12927a'); c.fillStyle = gr; c.fillRect(0, 0, W, W);
          c.fillStyle = d ? '#4a2318' : '#0f3b35'; c.fillText(String(d), W / 2, W / 2 + 14); return; }
        c.fillStyle = d ? '#3a2e2c' : '#1f3e3b'; c.fillRect(0, 0, W, W); c.strokeStyle = NEON[d]; c.lineWidth = 24; c.strokeRect(12, 12, W - 24, W - 24);
        c.translate(W / 2, W / 2); c.rotate(TURN); c.shadowColor = NEON[d]; c.shadowBlur = 28; c.fillStyle = d ? '#ffc0a8' : '#a6f2e0'; c.fillText(String(d), 0, 14); });   // (the outline stays square with the tile: the digit alone turned)
      const tile = (d, given) => { const t = face(d, given).clone(); if (given) { t.center.set(.5, .5); t.rotation = -Math.PI / 4; } t.needsUpdate = true;
        const side = given ? C(d ? 0xcf552c : 0x14a185, { emissive: parseInt(NEON[d].slice(1), 16), emissiveIntensity: .2 }) : C(d ? 0x2e2524 : 0x18302e, { roughness: .35 });
        const b = rbox(.84, .3, .84, .13, side);
        const top = mesh(new T.PlaneGeometry(.72, .72), M({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: given ? .22 : .9, roughness: given ? .55 : .3 }));
        top.rotation.x = -Math.PI / 2; top.position.y = .302; top.castShadow = false; return grp(b, top); };
      // the screen: dark glass on the bezel, the empty cell a dark square on it
      g.add(at(rbox(3.08, .08, 3.08, .12, C(0x112528, { roughness: .18 }), true), 0, 0, 0));
      const cells = ['0', '1', '1', '1', '0', null, '1', '0', '0'], placed = [1, 7];
      for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * K, z = ((i / 3 | 0) - 1) * K, c = cells[i];
        const t = c ? tile(+c, !placed.includes(i)) : rbox(.84, .05, .84, .1, C(0x1f3235, { roughness: .3 }));
        g.add(at(i === 4 ? HERO(t, 2) : t, x, .08, z)); }
      // the LEDs in the bezel: one per row (right), one per column (front); dark where the empty cell's row and column are
      const on = M({ color: 0x1f9a52, emissive: 0x2fd870, emissiveIntensity: .9, roughness: .3 }), off = C(0x0d1b1d, { roughness: .15 }), ring = C(0x0b1517, { roughness: .3 });
      const led = (x, z, lit) => { g.add(at(mesh(new T.CylinderGeometry(.15, .15, .04, 24), ring), x, .02, z)); const l = mesh(new T.CylinderGeometry(.1, .12, .08, 24), lit ? on : off); l.castShadow = false; g.add(at(l, x, .06, z)); };
      const E = 1.74; [-1, 0, 1].forEach(v => { led(E, v * K, v !== 0); led(v * K, E, v !== 1); });
      g.add(HERO(at(tile(1, true), K + .02, .86, -.02, .16, .12, -.1)));
      return g;
    },
    potion() {   // まぜまぜポーション (2026-12-20, the magic potion study): a dark oak tray with a gold magic circle drawn on it, four glass
      // bottles two by two — at the back two already sorted (ruby, sky blue: one colour, corked under red wax, a parchment tag), at the left
      // one still mixed (honey, violet), at the front one with a single honey layer — a beeswax candle burning at the left corner, and a
      // fifth bottle tipping over the front one from the right, its violet pouring in a thin stream (the hero), sparkles round it
      const g = new T.Group(), R = .44, LH = .27, CAP = 4, BH = CAP * LH + .1, Y0 = .3;
      const oak = M({ map: softWood('icptn2', '#a8703f', '#5e3a1c'), roughness: .5 });
      g.add(rbox(3.3, Y0, 3.3, .2, oak));
      const circ = M({ map: X.canvasTex('icptnCircle', 512, 512, (c, W) => { c.clearRect(0, 0, W, W); c.translate(W / 2, W / 2); c.strokeStyle = '#f2cc6a'; c.lineCap = 'round';
        c.lineWidth = 7; c.beginPath(); c.arc(0, 0, W * .46, 0, 7); c.stroke(); c.lineWidth = 4; c.beginPath(); c.arc(0, 0, W * .4, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, W * .22, 0, 7); c.stroke();
        for (let i = 0; i < 48; i++) { const t = i / 48 * Math.PI * 2; c.lineWidth = i % 4 ? 2.5 : 4; c.beginPath(); c.moveTo(Math.cos(t) * W * .4, Math.sin(t) * W * .4); c.lineTo(Math.cos(t) * W * (i % 4 ? .43 : .455), Math.sin(t) * W * (i % 4 ? .43 : .455)); c.stroke(); }
        c.lineWidth = 4; for (const off of [0, Math.PI / 4]) { c.beginPath(); for (let k = 0; k < 4; k++) { const t = off + k * Math.PI / 2; k ? c.lineTo(Math.cos(t) * W * .4, Math.sin(t) * W * .4) : c.moveTo(Math.cos(t) * W * .4, Math.sin(t) * W * .4); } c.closePath(); c.stroke(); } }),
        transparent: true, roughness: .35, metalness: .6, emissive: 0x8a5a10, emissiveIntensity: .35, bump: false });
      const cm = mesh(new T.PlaneGeometry(3.0, 3.0), circ); cm.rotation.x = -Math.PI / 2; cm.position.y = Y0 + .004; cm.castShadow = false; g.add(cm);
      const glass = M({ color: 0xe6f0fb, roughness: .04, transparent: true, opacity: .4, depthWrite: false, side: T.DoubleSide });
      const rimM = C(0xffffff, { roughness: .08, transparent: true, opacity: .8 }), corkM = C(0xc68b4c, { roughness: .85 }), wax = C(0x9c2b35, { roughness: .45 }), paper = C(0xf2e2bd, { roughness: .8 });
      const POT = { r: 0xd8413a, b: 0x3f8fdc, y: 0xf0bd36, v: 0x8b4fd2 };
      const liq = k => C(POT[k], { roughness: .2, emissive: POT[k], emissiveIntensity: .2 });
      const prof = [[0, 0], [R * .9, 0], [R, .07], [R, BH], [R * .92, BH + .1], [R * .58, BH + .26], [R * .5, BH + .42], [R * .58, BH + .45], [R * .54, BH + .5]];
      const glassG = new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(r, y)), 32), layerG = new T.CylinderGeometry(R * .87, R * .87, LH, 28);
      const bottle = (layers, corked) => { const b = new T.Group();
        layers.forEach((k, i) => b.add(at(mesh(layerG, liq(k)), 0, .06 + i * LH + LH / 2, 0)));
        const gl = mesh(glassG, glass); gl.castShadow = false; b.add(gl);
        b.add(at(mesh(new T.TorusGeometry(R * .55, .03, 8, 28), rimM), 0, BH + .46, 0, Math.PI / 2, 0, 0));
        if (corked) { b.add(at(mesh(new T.CylinderGeometry(R * .5, R * .44, .26, 20), corkM), 0, BH + .56, 0));
          const s = mesh(new T.SphereGeometry(R * .56, 20, 10, 0, Math.PI * 2, 0, Math.PI * .5), wax); s.scale.y = .5; b.add(at(s, 0, BH + .68, 0));
          b.add(at(mesh(new T.BoxGeometry(R * .9, .3, .02), paper), 0, .55, R + .012, 0, 0, .05)); }
        return b; };
      const P = .8;
      g.add(at(bottle(['r', 'r', 'r', 'r'], true), -P, Y0, -P, 0, Math.PI / 4, 0));
      g.add(at(bottle(['b', 'b', 'b', 'b'], true), P, Y0, -P, 0, Math.PI / 4, 0));
      g.add(at(bottle(['y', 'v', 'y', 'v'], false), -P, Y0, P));
      g.add(at(bottle(['y'], false), P, Y0, P));
      // the candle at the left corner of the diamond (local −x +z): wax, a drip, the flame
      const cd = new T.Group(); cd.add(at(mesh(new T.CylinderGeometry(.14, .15, .62, 20), C(0xf3e2b6, { roughness: .6 })), 0, .31, 0));
      cd.add(at(mesh(new T.CylinderGeometry(.2, .22, .06, 20), C(0x8a6a40, { roughness: .4, metalness: .5 })), 0, .03, 0));
      const fl = mesh(new T.SphereGeometry(.07, 14, 10), C(0xffd86a, { emissive: 0xffa21e, emissiveIntensity: 2.4 })); fl.scale.set(.8, 1.8, .8); fl.castShadow = false; cd.add(at(fl, 0, .74, 0));
      g.add(at(cd, -1.38, Y0, 1.38 - 2.76 + 1.95));
      // the hero: a bottle tipped mouth-down over the front one, its body up to the right (local +x +z = the screen's right in the diamond view)
      const top = Y0 + BH + .5, hb = bottle(['v', 'v'], false); hb.position.y = -(BH + .5);
      const piv = new T.Group(); piv.add(hb); piv.position.set(P + .02, top + .5, P - .02);
      piv.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-.85, -.55, -.85).normalize()); piv.scale.setScalar(.82);
      g.add(HERO(piv));
      g.add(at(mesh(new T.CylinderGeometry(.045, .04, .5, 10), liq('v')), P, top + .25, P));
      const spk = C(0xfff1b8, { emissive: 0xffd970, emissiveIntensity: 1.4 });
      [[P + .5, top + .25, P + .35, .09], [P - .45, top + .55, P + .2, .07], [P + .15, top - .15, P + .7, .06]].forEach(([x, y, z, s]) => { const o = mesh(new T.OctahedronGeometry(s, 0), spk); o.scale.y = 1.6; o.castShadow = false; g.add(at(o, x, y, z)); });
      return g;
    },
    camp() {   // もりのキャンプ場 (2026-12-20): a 3×3 corner of the meadow in its log fence — grass tiles with mowing stripes, two round
      // trees, an orange tent pitched beside the first, a pencil × on a cell that can't take one, and a blue tent coming down beside the second
      const g = new T.Group(), K = .92;
      const grass = on => M({ map: X.canvasTex('iccmp-g' + on, 128, 128, (c, W, H) => { c.fillStyle = on ? '#86bb50' : '#74ab42'; c.fillRect(0, 0, W, H);
        let sd = on ? 5 : 9; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? 'rgba(255,255,220,.12)' : 'rgba(40,80,20,.08)'; c.fillRect(0, k * H / 4, W, H / 4); }
        for (let k = 0; k < 40; k++) { c.strokeStyle = r() < .5 ? 'rgba(60,110,30,.35)' : 'rgba(220,245,170,.35)'; c.lineWidth = 2; const x = r() * W, y = r() * H; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3 + r() * 4, y - 6 - r() * 5); c.stroke(); } }), roughness: .85 });
      const wood = C(0x6e4424, { roughness: .62 }), leafD = C(0x2f7a30, { roughness: .6 }), leafL = C(0x4e9e3c, { roughness: .55 }), trunk = C(0x7a4c28, { roughness: .8 });
      const tree = () => { const t = new T.Group(); t.add(at(mesh(new T.CylinderGeometry(.07, .09, .3, 12), trunk), 0, .15, 0));
        [[-.17, .36, .05, .2], [.17, .36, -.04, .2], [0, .4, .16, .19], [0, .55, -.02, .25]].forEach(([x, y, z, r], k) => t.add(at(mesh(new T.SphereGeometry(r, 20, 14), k === 3 ? leafL : leafD), x, y, z)));
        return t; };
      const tent = (a, b) => { const t = new T.Group(), sh = new T.Shape(); sh.moveTo(-.3, 0); sh.lineTo(.3, 0); sh.lineTo(0, .46); sh.closePath();
        const ge = new T.ExtrudeGeometry(sh, { depth: .5, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2 }); ge.translate(0, 0, -.25);
        t.add(mesh(ge, C(a, { roughness: .6 })));
        const dr = new T.Shape(); dr.moveTo(-.11, 0); dr.lineTo(.11, 0); dr.lineTo(0, .3); dr.closePath();
        t.add(at(mesh(new T.ShapeGeometry(dr), C(b, { roughness: .7 })), 0, .005, .275));
        t.add(at(mesh(new T.CylinderGeometry(.012, .012, .2, 6), wood), 0, .56, .2));
        t.add(at(mesh(new T.ConeGeometry(.05, .12, 3), C(0xe5533f, { roughness: .6 })), .05, .62, .2, 0, 0, -Math.PI / 2));
        return t; };
      g.add(rbox(3 * K + .36, .42, 3 * K + .36, .16, wood, true));
      for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * K, z = ((i / 3 | 0) - 1) * K;
        g.add(at(rbox(K - .06, .12, K - .06, .06, grass(i % 2), true), x, .42, z)); }
      const top = .54;
      g.add(at(tree(), -K, top, -K)); g.add(at(tent(0xf39a48, 0x7a3a18), 0, top, -K, 0, .15, 0));
      g.add(at(tree(), K, top, K));
      const pen = C(0x4a5a34, { roughness: .8 }); [1, -1].forEach(s => g.add(at(mesh(new T.BoxGeometry(.46, .03, .06), pen), -K, top + .02, K, 0, s > 0 ? 0 : Math.PI / 2, 0)));
      const ht = tent(0x4fa3c8, 0x1f4b62); ht.scale.setScalar(1.55); g.add(HERO(at(ht, .05, top + 1.15, K - .05, .16, -.35, .12)));
      return g;
    },
    gallery() {   // ともしびギャラリー (2026-12-11): a 3×3 corner of the gallery floor — honey parquet cells, a plaster wall block with a
      // brass "1" plate, a brass oil lamp already lit (its row and column glowing warm), and a second lamp coming down into the dark corner
      const g = new T.Group(), K = .94;
      const floor = on => rbox(.86, .16, .86, .1, C(on ? 0xf0c27c : 0xa8865f, on ? { emissive: 0x6a3e0a, emissiveIntensity: .45, roughness: .5 } : { roughness: .6 }));
      const wallB = () => { const w = new T.Group(); w.add(rbox(.86, .62, .86, .08, C(0xeee3d1, { roughness: .85 })));
        const pl = mesh(new T.BoxGeometry(.52, .04, .52), M({ map: label('glr1', '1', { bg: '#d9a54e', fg: '#4a2c0c', font: '700 220px Georgia, "Times New Roman", serif', dy: 12 }), roughness: .3, metalness: .55 }));
        pl.position.y = .64; pl.rotation.y = Math.PI / 4; w.add(pl); return w; };
      const brass = C(0xc89a44, { roughness: .28, metalness: .75 }), glass = C(0xfff1cf, { emissive: 0xffb84a, emissiveIntensity: 1.1, roughness: .2, transparent: true, opacity: .85 });
      const lamp = () => { const l = new T.Group();
        l.add(at(mesh(new T.CylinderGeometry(.22, .27, .1, 24), brass), 0, .05, 0)); const f = mesh(new T.SphereGeometry(.19, 24, 14), brass); f.scale.y = .7; l.add(at(f, 0, .2, 0));
        l.add(at(mesh(new T.LatheGeometry([[.11, 0], [.16, .07], [.17, .18], [.13, .3], [.095, .4], [.1, .44]].map(([r, y]) => new T.Vector2(r, y)), 24), glass), 0, .36, 0));
        const fl = mesh(new T.SphereGeometry(.05, 12, 8), C(0xffe08a, { emissive: 0xffa22a, emissiveIntensity: 2.2 })); fl.scale.set(.8, 1.6, .8); l.add(at(fl, 0, .5, 0)); return l; };
      // cells: row 0 / column 0 lit by the lamp at the corner (0,0); (2,2) the dark one the coming lamp lights; (1,1) the numbered wall
      const LIT = [1, 1, 1, 1, 0, 0, 1, 0, 0];
      for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * K, z = ((i / 3 | 0) - 1) * K;
        if (i === 4) { g.add(at(wallB(), x, 0, z)); continue; }
        g.add(at(floor(LIT[i]), x, 0, z)); if (i === 0) g.add(at(HERO(lamp(), 2), x, .16, z)); }
      g.add(HERO(at(lamp(), K + .02, .72, K - .02, .14, .3, -.1)));
      return g;
    },
    hotaru() {   // ほたるのよる (2026-12-20): a 3×3 corner of the night meadow — mossy turf cells, a paper-cut leaf on each, a cross
      // of them lit (one tap's worth) with a firefly glowing on each lit leaf, the corners asleep in the dark; a big firefly lifts off over
      // the right corner with its lantern bright
      const g = new T.Group(), K = .94;
      const turf = C(0x23382a, { roughness: .9 }), turfLit = C(0x40602e, { roughness: .85, emissive: 0x3a5a10, emissiveIntensity: .55 });
      const leafS = new T.Shape(); leafS.moveTo(-.38, 0); leafS.bezierCurveTo(-.2, -.26, .2, -.26, .38, 0); leafS.bezierCurveTo(.2, .26, -.2, .26, -.38, 0);
      const leafG = new T.ExtrudeGeometry(leafS, { depth: .02, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2, curveSegments: 12 }); leafG.rotateX(-Math.PI / 2);
      const leafM = on => C(on ? 0xa8cf5a : 0x3c5c36, { roughness: .7, emissive: on ? 0x6a8a18 : 0x000000, emissiveIntensity: on ? .6 : 0 });
      const vein = on => C(on ? 0x5e7e2a : 0x23391f, { roughness: .8 });
      const glowM = C(0xd6ec3a, { emissive: 0xb0d010, emissiveIntensity: .75, roughness: .35 }), haloM = C(0xc8e040, { emissive: 0xa8c818, emissiveIntensity: .6, transparent: true, opacity: .3, roughness: 1, depthWrite: false });
      const bodyM = C(0x2c2622, { roughness: .45 }), headM = C(0xe0603e, { roughness: .45 }), wingM = C(0x4a3e30, { roughness: .35, transparent: true, opacity: .85 });
      const fly = (s) => { const f = new T.Group();
        const b = mesh(new T.SphereGeometry(.1, 18, 12), bodyM); b.scale.set(.8, .7, 1.2); f.add(at(b, 0, .02, -.08));
        f.add(at(mesh(new T.SphereGeometry(.065, 14, 10), headM), 0, .03, -.22));
        const lan = mesh(new T.SphereGeometry(.15, 20, 14), glowM); lan.scale.set(.9, .85, 1.15); f.add(at(lan, 0, 0, .13));
        const halo = mesh(new T.SphereGeometry(.22, 22, 14), haloM); halo.userData.fx = 1; halo.castShadow = false; f.add(at(halo, 0, 0, .13));
        [-1, 1].forEach(sd => { const w = mesh(new T.SphereGeometry(.12, 24, 14), wingM); w.scale.set(.55, .1, 1.4); f.add(at(w, sd * .085, .1, -.05, 0, sd * .3, sd * .28)); });
        f.scale.setScalar(s); return f; };
      const LIT = [0, 1, 0, 1, 1, 1, 0, 1, 0];
      for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * K, z = ((i / 3 | 0) - 1) * K, on = LIT[i], a = ((i * 37) % 60 - 30) * Math.PI / 180;
        g.add(at(rbox(.86, .16, .86, .1, on ? turfLit : turf), x, 0, z));
        g.add(at(mesh(leafG, leafM(on)), x, .17, z, 0, a, 0));
        g.add(at(mesh(new T.BoxGeometry(.6, .012, .022), vein(on)), x, .215, z, 0, a, 0));
        if (on && i !== 4) g.add(at(fly(1.15), x, .31, z, 0, i * .9, 0)); }
      g.add(HERO(at(fly(2.2), K + .02, .78, K - .02, .2, .5, -.1)));
      return g;
    },
    quilt() {   // ほしぞらパッチワーク (2026-12-11): a 4×4 corner of a hand-sewn quilt — puffy patches of printed cotton (four fabrics =
      // four regions), running stitches along the seams between the fabrics, a striped binding — and the puzzle solved: one gold star
      // sewn on each row, column and fabric, none touching. The star at the back stands up big; a needle lies in front.
      const g = new T.Group(), N = 4, U = .8, half = N * U / 2;
      const REG = ['AABB', 'ACCB', 'DCCB', 'DDCB'], STARS = [[0, 1], [1, 3], [2, 0], [3, 2]];
      let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const weave = (c, W, H, a = .07) => { for (let y = 0; y < H; y += 2) { c.fillStyle = `rgba(255,255,255,${(rnd() * a).toFixed(3)})`; c.fillRect(0, y, W, 1); }
        for (let x = 0; x < W; x += 2) { c.fillStyle = `rgba(60,30,10,${(rnd() * a * .8).toFixed(3)})`; c.fillRect(x, 0, 1, H); } };
      const FAB = {
        A: ['#ec958f', (c, W) => {   // sakura pink, little five-petal flowers
          for (let k = 0; k < 9; k++) { const x = (k % 3 + .5 + (Math.floor(k / 3) % 2) * .5) * W / 3, y = (Math.floor(k / 3) + .5) * W / 3;
            c.fillStyle = '#fff4ef'; for (let p = 0; p < 5; p++) { const a = p * Math.PI * 2 / 5; c.beginPath(); c.arc(x + Math.cos(a) * 14, y + Math.sin(a) * 14, 11, 0, 7); c.fill(); }
            c.fillStyle = '#e9a23b'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); } }],
        B: ['#7fb0e2', (c, W) => {   // sky gingham
          const n = 8, u = W / n; c.fillStyle = 'rgba(255,255,255,.42)'; for (let k = 0; k < n; k += 2) { c.fillRect(k * u, 0, u, W); c.fillRect(0, k * u, W, u); }
          c.fillStyle = 'rgba(70,110,160,.16)'; for (let a = 1; a < n; a += 2) for (let b = 1; b < n; b += 2) c.fillRect(a * u, b * u, u, u); }],
        C: ['#93c47f', (c, W) => {   // sage, white polka dots
          c.fillStyle = '#f7fbef'; const n = 5, u = W / n; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { c.beginPath(); c.arc((a + .5 + (b % 2) * .5) * u, (b + .5) * u, 8, 0, 7); c.fill(); } }],
        D: ['#f2c65a', (c, W) => {   // butter yellow ticking stripe
          const n = 6, u = W / n; for (let k = 0; k < n; k++) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(k * u, 0, u * .32, W); c.fillStyle = 'rgba(190,120,40,.28)'; c.fillRect(k * u + u * .55, 0, 4, W); } }],
      };
      const fabM = {}; Object.keys(FAB).forEach(k => { const [base, draw] = FAB[k];
        fabM[k] = M({ map: X.canvasTex('icqt-' + k, 256, 256, (c, W, H) => { c.fillStyle = base; c.fillRect(0, 0, W, H);
          const gr = c.createRadialGradient(W * .4, H * .35, 10, W / 2, H / 2, W * .75); gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(120,70,40,.16)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
          draw(c, W, H); weave(c, W, H); }), roughness: .92 }); });
      // the backing / binding: a rose-and-cream stripe, the pad every patch sits on
      const bind = M({ map: X.canvasTex('icqt-bind', 256, 256, (c, W) => { c.fillStyle = '#c96f63'; c.fillRect(0, 0, W, W);
        c.fillStyle = 'rgba(255,240,226,.55)'; for (let k = -W; k < W * 2; k += 32) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 14, 0); c.lineTo(k + 14 - W, W); c.lineTo(k - W, W); c.fill(); } weave(c, W, W, .1); }), roughness: .9 });
      g.add(rbox(N * U + .34, .2, N * U + .34, .16, bind, true));
      const H0 = .16, PH = .26;   // patches: soft pillows (big bevel)
      const cx = j => -half + (j + .5) * U, cz = i => -half + (i + .5) * U;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const p = rbox(U - .035, PH, U - .035, .2, fabM[REG[i][j]], true); p.position.set(cx(j), H0, cz(i)); p.rotation.y = (rnd() - .5) * .03; g.add(p);
      }
      // running stitches (cream cotton) along the seams between two fabrics, on both sides, a little uneven like hand sewing
      const thread = C(0x9c5a4c, { roughness: .6 }), top = H0 + PH - .012;
      const stitchRow = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / .1), ang = Math.atan2(z1 - z0, x1 - x0);
        for (let k = 0; k < n; k++) { if (k % 2) continue; const t = (k + .5 + (rnd() - .5) * .25) / n, l = .075 + rnd() * .025;
          const s = mesh(new T.CylinderGeometry(.024, .024, l, 8), thread);
          s.rotation.set(0, -ang, Math.PI / 2); s.position.set(x0 + (x1 - x0) * t, top + .004 + (rnd() - .5) * .006, z0 + (z1 - z0) * t); s.castShadow = false; g.add(s); } };
      const IN = .19;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        if (j < N - 1 && REG[i][j] !== REG[i][j + 1]) { const x = -half + (j + 1) * U, z0 = cz(i) - U / 2 + .2, z1 = cz(i) + U / 2 - .2; stitchRow(x - IN, z0, x - IN, z1); stitchRow(x + IN, z0, x + IN, z1); }
        if (i < N - 1 && REG[i][j] !== REG[i + 1][j]) { const z = -half + (i + 1) * U, x0 = cx(j) - U / 2 + .2, x1 = cx(j) + U / 2 - .2; stitchRow(x0, z - IN, x1, z - IN); stitchRow(x0, z + IN, x1, z + IN); }
      }
      // the gold stars: puffy (bevelled) five-point stars sewn on with gold thread
      const gold = C(0xf2bd3f, { roughness: .28, metalness: .35, clearcoat: .8 });
      const starGeo = (R, d) => { const sh = new T.Shape(); for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? R * .48 : R; const x = Math.cos(a) * r, y = Math.sin(a) * r; k ? sh.lineTo(x, y) : sh.moveTo(x, y); } sh.closePath();
        const ge = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: R * .16, bevelSize: R * .12, bevelSegments: 6, curveSegments: 6 }); ge.center(); return ge; };
      STARS.forEach(([i, j], n) => {
        if (n === 1) {   // the hero: big, standing up, leaning back a little, turned to the viewer
          const st = mesh(starGeo(.62, .14), gold); g.add(HERO(at(st, cx(j) - .05, top + .58, cz(i) + .05, -.18, -Math.PI / 4, 0))); return; }
        const st = mesh(starGeo(.28, .07), gold); g.add(at(st, cx(j), top + .06, cz(i), -Math.PI / 2, 0, (rnd() - .5) * .5));
      });
      // a needle lying across the front patches
      const steel = C(0xd7dde4, { roughness: .18, metalness: .9 }), nd = new T.Group();
      const shaft = mesh(new T.CylinderGeometry(.022, .022, 1.05, 12), steel); shaft.rotation.z = Math.PI / 2; nd.add(shaft);
      const tip = mesh(new T.ConeGeometry(.022, .14, 12), steel); tip.rotation.z = -Math.PI / 2; tip.position.x = .59; nd.add(tip);
      const eye = mesh(new T.TorusGeometry(.04, .014, 8, 16), steel); eye.position.x = -.56; eye.rotation.x = Math.PI / 2; nd.add(eye);
      const nx = cx(0) + .55, nz = cz(3) - .2; g.add(at(nd, nx, top + .03, nz, 0, .6, 0));
      return g;
    },
    pearl() {   // パールめぐり (2026-12-11): a 3×3 corner of the velvet jewellery tray — puffy dusty-rose velvet cushions with dashed stitches
      // round them on a deep wine pad, the mitred wooden frame along the two back edges — and the loop solved round them: the twisted gold
      // silk cord runs straight through the two white pearls (on the two front edges, turning in the cells either side) and turns at the
      // big black pearl in the back corner (both its arms straight for two cells). Toy-like: the pearls oversized and a little squashed.
      // (seen corner-on: model (+x, −z) is the back corner, (−x, +z) the front one)
      const g = new T.Group(), b = new T.Group(), K = 1.0, FW = .5, h = 1.5 * K, P = pearlKit();
      b.position.set(-FW / 2, 0, FW / 2); g.add(b);   // (the block — cushions and frame — centred on the plinth)
      let sd = 23; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const velvet = M({ map: X.canvasTex('icprl-vel', 256, 256, (c, W) => {
        const gr = c.createRadialGradient(W * .45, W * .42, 10, W / 2, W / 2, W * .72); gr.addColorStop(0, '#bd6873'); gr.addColorStop(.6, '#a8545f'); gr.addColorStop(1, '#8a3f4b');
        c.fillStyle = gr; c.fillRect(0, 0, W, W);
        for (let k = 0; k < 2600; k++) { c.fillStyle = rnd() < .5 ? `rgba(255,214,220,${(rnd() * .1).toFixed(3)})` : `rgba(80,20,32,${(rnd() * .12).toFixed(3)})`; c.fillRect(rnd() * W, rnd() * W, 1 + rnd() * 2, 1 + rnd() * 2); }   // the pile
        const e = 26; c.lineWidth = 9; c.strokeStyle = 'rgba(90,24,36,.28)'; c.strokeRect(e, e + 2, W - 2 * e, W - 2 * e);   // the stitches sink the cloth a little
        c.setLineDash([16, 11]); c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = '#f2c4c0'; c.strokeRect(e, e, W - 2 * e, W - 2 * e); }), roughness: .95, bumpScale: .02 });
      const wine = C(0x7a2f3a, { roughness: .9 });
      b.add(rbox(3 * K + .06, .14, 3 * K + .06, .06, wine, true));
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) b.add(at(rbox(K - .05, .24, K - .05, .14, velvet, true), (j - 1) * K, .1, (i - 1) * K, 0, (rnd() - .5) * .03, 0));
      const vt = .34;   // the cushions' top
      // the frame: two bars meeting in a mitre at the back corner (the joint a fine V where their bevels meet), cut square at the front
      const woodT = X.canvasTex('icprl-wood', 256, 256, (c, W) => { c.fillStyle = '#b98250'; c.fillRect(0, 0, W, W);   // (grain along u)
        for (let y = 0; y < W; y += 2) { c.fillStyle = `rgba(${rnd() < .5 ? '110,62,28' : '255,226,180'},${(.04 + rnd() * .09).toFixed(3)})`; c.fillRect(0, y + Math.sin(y * .05) * 2, W, 1 + rnd() * 2); } });
      const woodM = M({ map: woodT, roughness: .4, clearcoat: .45, clearcoatRoughness: .35, bumpScale: .01 });
      const FH = .56, bt = .06;
      const bar = (pts, alongX) => {   // pts: the outline as (x, z) on the tray
        const sh = new T.Shape(); pts.forEach(([x, z], k) => k ? sh.lineTo(x, -z) : sh.moveTo(x, -z)); sh.closePath();
        const ge = new T.ExtrudeGeometry(sh, { depth: FH - 2 * bt, bevelEnabled: true, bevelThickness: bt, bevelSize: bt, bevelOffset: -bt, bevelSegments: 3, curveSegments: 1 });
        ge.rotateX(-Math.PI / 2); ge.translate(0, bt, 0); ge.computeVertexNormals();
        const Pp = ge.attributes.position, UV = ge.attributes.uv, S = 3 * K + FW;   // (UVs inside 0…1: the wood map clamps at its edges)
        for (let k = 0; k < Pp.count; k++) { const x = Pp.getX(k), y = Pp.getY(k), z = Pp.getZ(k), a = alongX ? x : z, o = alongX ? z : x; UV.setXY(k, (a + h) / S, .5 + (o + y) / S * .5); }
        return mesh(ge, woodM); };
      b.add(bar([[-h, -h - FW], [h + FW, -h - FW], [h, -h], [-h, -h]], true));     // along the back-left edge
      b.add(bar([[h + FW, -h - FW], [h + FW, h], [h, h], [h, -h]], false));       // along the back-right edge
      // the cord: round the outer ring of cells through their centres, the corners rounded
      const cy = vt + .05, V = (x, z) => new T.Vector3(x, cy, z), rc = .36, Q = [[-K, -K], [K, -K], [K, K], [-K, K]], cp = new T.CurvePath();
      const lerp = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
      Q.forEach((c, k) => { const p = Q[(k + 3) % 4], n = Q[(k + 1) % 4], s = lerp(c, p, rc / (2 * K)), e = lerp(c, n, rc / (2 * K)), f = lerp(n, c, rc / (2 * K));
        cp.add(new T.QuadraticBezierCurve3(V(...s), V(...c), V(...e))); cp.add(new T.LineCurve3(V(...e), V(...f))); });
      b.add(mesh(new T.TubeGeometry(cp, 240, .09, 14, true), P.cord('icprl-cord', 13)));
      // the pearls: white on the front edges' middle cells, the big black one in the back corner (a turn)
      b.add(at(ball(.4, P.white, .93), 0, vt + .22, K, 0, .5, 0));
      b.add(at(ball(.4, P.white, .93), -K, vt + .22, 0, 0, 2.1, 0));
      b.add(HERO(at(ball(.47, P.black, .93), K, vt + .26, -K)));
      return g;
    },
    vanished() {   // 消えた所蔵品 (2026-12-08): a corner of the museum's great hall — marble floor with a star inlay, the robbed display
      // plinth (empty red cushion, the glass hood knocked off and lying beside it), a velvet rope on brass posts, a face-down case
      // card and a big brass magnifying glass over the scene
      const g = new T.Group();
      const floorTex = X.canvasTex('ic-vnfloor', 512, 512, (c, W) => {
        c.fillStyle = '#ece6da'; c.fillRect(0, 0, W, W);
        const u = W / 6; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { c.fillStyle = (x + y) % 2 ? '#e2dacb' : '#f3eee4'; c.fillRect(x * u, y * u, u, u); }
        c.strokeStyle = 'rgba(120,100,80,.25)'; c.lineWidth = 2; for (let k = 0; k <= 6; k++) { c.beginPath(); c.moveTo(k * u, 0); c.lineTo(k * u, W); c.moveTo(0, k * u); c.lineTo(W, k * u); c.stroke(); }
        const r = W / 2; c.strokeStyle = '#3b3f52'; c.lineWidth = 16; c.beginPath(); c.arc(r, r, W * .43, 0, 7); c.stroke();
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, L = k % 2 ? W * .26 : W * .38; c.fillStyle = k % 2 ? '#c9a24a' : '#b8333a';
          c.beginPath(); c.moveTo(r, r); c.lineTo(r + Math.cos(a - .14) * W * .08, r + Math.sin(a - .14) * W * .08); c.lineTo(r + Math.cos(a) * L, r + Math.sin(a) * L); c.lineTo(r + Math.cos(a + .14) * W * .08, r + Math.sin(a + .14) * W * .08); c.closePath(); c.fill(); }
      });
      g.add(rbox(3.9, .3, 3.9, .14, C(0x6e6458, { roughness: .7 }), true));
      const fl = mesh(new T.PlaneGeometry(3.62, 3.62), M({ map: floorTex, roughness: .25, clearcoat: .6 })); fl.rotation.x = -Math.PI / 2; fl.position.y = .302; g.add(fl);
      const gold = C(0xd4a842, { roughness: .25, metalness: .8 }), dark = C(0x2b2f3c, { roughness: .35, clearcoat: .6 });
      // the plinth: a dark column with gold bands, the empty cushion on top
      const pl = new T.Group();
      pl.add(rbox(1.15, .16, 1.15, .06, gold, true));
      const col = rbox(.95, 1.0, .95, .05, dark, true); col.position.y = .16; pl.add(col);
      const capb = rbox(1.15, .12, 1.15, .05, gold, true); capb.position.y = 1.16; pl.add(capb);
      const cush = rbox(.8, .18, .8, .09, C(0xa8202c, { roughness: .7 }), true); cush.position.y = 1.28; pl.add(cush);
      const dent = mesh(new T.CircleGeometry(.22, 32), C(0x7a1420, { roughness: .8 })); dent.rotation.x = -Math.PI / 2; dent.position.y = 1.465; pl.add(dent);
      g.add(at(pl, .45, .3, -.55));
      // the glass hood, knocked off: lying on its side by the plinth
      const glass = C(0xcfe8f6, { roughness: .05, transparent: true, opacity: .42, clearcoat: 1 }), hood = new T.Group();
      hood.add(mesh(new T.BoxGeometry(.8, .9, .8), glass));
      const edgeM = C(0xc9a24a, { roughness: .3, metalness: .7 });
      [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]].forEach(([x, z]) => hood.add(at(mesh(new T.BoxGeometry(.1, .94, .1), edgeM), x, 0, z)));
      hood.add(at(mesh(new T.BoxGeometry(.9, .09, .9), edgeM), 0, .45, 0));
      g.add(at(hood, -.95, .72, -.75, 0, .5, Math.PI / 2 - .08));
      // the velvet rope on two brass posts, along the front
      const post = (x, z) => { const o = new T.Group(); o.add(puck(.22, .1, gold)); o.add(at(mesh(new T.CylinderGeometry(.08, .095, .8, 16), gold), 0, .44, 0)); o.add(at(ball(.14, gold), 0, .88, 0)); return at(o, x, .3, z); };
      g.add(post(-1.5, .35)); g.add(post(-.35, 1.5));
      { const a = new T.Vector3(-1.5, 1.12, .35), b = new T.Vector3(-.35, 1.12, 1.5), m = a.clone().lerp(b, .5); m.y -= .32;
        g.add(mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, m, b), 24, .08, 12), C(0xb0202c, { roughness: .6 }))); }
      // a face-down case card (navy, a gold museum mark)
      const back = M({ map: X.canvasTex('ic-vncard', 256, 352, (c, W, H) => { c.fillStyle = '#1f2a44'; c.fillRect(0, 0, W, H); c.strokeStyle = '#d4a842'; c.lineWidth = 8; c.strokeRect(14, 14, W - 28, H - 28);
        c.lineWidth = 9; c.lineJoin = 'round'; const cx = W / 2, cy = H / 2; c.beginPath(); c.moveTo(cx - 70, cy - 30); c.lineTo(cx, cy - 72); c.lineTo(cx + 70, cy - 30); c.closePath(); c.stroke();
        for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(cx + k * 30, cy - 22); c.lineTo(cx + k * 30, cy + 48); c.stroke(); } c.beginPath(); c.moveTo(cx - 80, cy + 62); c.lineTo(cx + 80, cy + 62); c.stroke(); }), roughness: .45 });
      const card = mesh(new T.BoxGeometry(.72, .03, .98), [C(0xf3ecda), C(0xf3ecda), back, C(0xf3ecda), C(0xf3ecda), C(0xf3ecda)]);
      g.add(at(card, 1.2, .32, .75, 0, -.4, 0));
      // the magnifying glass: a brass ring, a glass lens, a dark wooden handle — big, held over the floor
      const mg = new T.Group();
      mg.add(mesh(new T.TorusGeometry(.78, .15, 20, 64), gold));
      const lens = mesh(new T.CircleGeometry(.76, 48), C(0xe6f6ff, { roughness: .02, transparent: true, opacity: .28, clearcoat: 1, side: T.DoubleSide })); mg.add(lens);
      mg.add(at(mesh(new T.CylinderGeometry(.1, .1, .24, 16), gold), 0, -.96, 0));
      mg.add(at(mesh(new T.CylinderGeometry(.13, .16, 1.0, 20), C(0x4a2a18, { roughness: .4, clearcoat: .5 })), 0, -1.5, 0));
      mg.add(at(ball(.17, gold), 0, -2.04, 0));
      // the lens turned up toward the viewer (icons are seen corner-on from the front, 35° down), the handle to the lower right
      mg.scale.setScalar(1.18); mg.position.set(-.1, 1.4, .8); g.add(HERO(mg));
      mg.lookAt(new T.Vector3(-.15 - .55, 1.25 + .62, .75 + .55)); mg.rotateZ(.95);
      return g;
    },
    blackhole() {   // ヴォイドスコープ (2026-12-08): a corner of the night box — a 3 × 3 starfield with brass lamps round its rim, a black hole
      // with its glowing disc, and a ray sent from the left lamp that turns away from the hole (diagonally ahead) and leaves by the top
      const g = new T.Group(), E = 3.5, cell = 1;
      const sky = M({ map: X.canvasTex('icbh-sky', 512, 512, (c, W) => {
        const gr = c.createRadialGradient(W * .55, W * .45, 30, W / 2, W / 2, W * .75); gr.addColorStop(0, '#2c2758'); gr.addColorStop(1, '#141230'); c.fillStyle = gr; c.fillRect(0, 0, W, W);
        let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(235,230,255,${.25 + r() * .6})`; c.beginPath(); c.arc(r() * W, r() * W, .8 + r() * 1.8, 0, 7); c.fill(); }
        // the 3 × 3 cells inside the lamp ring (the box is E wide, the cells 3 of 1.0 in the middle — so the lines at ±0.5 and ±1.5 of E)
        c.strokeStyle = 'rgba(190,180,255,.38)'; c.lineWidth = 3; const k = W / E;
        [-1.5, -.5, .5, 1.5].forEach(v => { const p = W / 2 + v * k; c.beginPath(); c.moveTo(W / 2 - 1.5 * k, p); c.lineTo(W / 2 + 1.5 * k, p); c.stroke(); c.beginPath(); c.moveTo(p, W / 2 - 1.5 * k); c.lineTo(p, W / 2 + 1.5 * k); c.stroke(); });
      }), roughness: .5, bump: false });
      const rim = C(0x1a1738, { roughness: .4 });
      const box = mesh(new T.BoxGeometry(E, .2, E), [rim, rim, sky, rim, rim, rim]); box.position.y = .1; g.add(box);
      // the brass frame round the field
      const brass = C(0xd2a95c, { metalness: .65, roughness: .3 });
      [[0, -E / 2], [0, E / 2]].forEach(([x, z]) => g.add(at(rbox(E + .1, .12, .1, .04, brass, true), x, .2, z)));
      [[-E / 2, 0], [E / 2, 0]].forEach(([x, z]) => g.add(at(rbox(.1, .12, E + .1, .04, brass, true), x, .2, z)));
      // lamps: a brass ring with a dark glass face; the two the ray used glow warm
      const glassOff = C(0x2a2650, { roughness: .2 }), glow = M({ color: 0xfff0c8, emissive: 0xffd27a, emissiveIntensity: 1.2, roughness: .3 });
      const lamp = (x, z, lit) => { const o = new T.Group(); o.add(puck(.23, .16, brass, .5)); const f = mesh(new T.CircleGeometry(.15, 32), lit ? glow : glassOff); f.rotation.x = -Math.PI / 2; f.position.y = .165; o.add(f); return at(o, x, .2, z); };
      const R = 1.47;   // the lamps' line, just inside the frame
      // (2026-12-09 ユーザー「中央にデンとブラックホールを目立つように乗せて欲しい」) the ray runs along the front row from the left lamp; at
      // the cell diagonally ahead of the hole it turns away and leaves by the front lamp — the two lamps it used glow warm
      [-1, 0, 1].forEach(v => { g.add(lamp(v, -R, false)); g.add(lamp(v, R, v === -1)); g.add(lamp(-R, v, v === 1)); g.add(lamp(R, v, false)); });
      // the black hole, big, floating over the middle cell: a black ball in a bright photon ring, inside a wide glowing disc
      const hole = new T.Group();
      hole.add(ball(.62, M({ color: 0x020105, roughness: .3, metalness: .1 })));
      const disk = M({ map: X.canvasTex('icbh-disk2', 512, 512, (c, W) => {
        const gr = c.createRadialGradient(W / 2, W / 2, W * .2, W / 2, W / 2, W / 2);
        gr.addColorStop(0, '#ffe6b0'); gr.addColorStop(.14, '#ffbf62'); gr.addColorStop(.38, '#ff7a32'); gr.addColorStop(.62, '#d8306f'); gr.addColorStop(.84, 'rgba(120,48,200,.6)'); gr.addColorStop(1, 'rgba(90,40,190,0)');
        c.fillStyle = gr; c.fillRect(0, 0, W, W);
        // swirling streaks in the disc
        c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        for (let k = 0; k < 26; k++) { const r0 = W * (.24 + (k % 7) * .032), a0 = k * 2.4; c.strokeStyle = `rgba(255,236,200,${.08 + (k % 3) * .05})`; c.lineWidth = W * .006 + (k % 2) * 2; c.beginPath(); c.arc(W / 2, W / 2, r0, a0, a0 + 1.1 + (k % 4) * .3); c.stroke(); }
      }), emissive: 0xff6a2a, emissiveIntensity: .3, transparent: true, side: T.DoubleSide, roughness: .5, bump: false, depthWrite: false });
      // the disc lies flat (the icon's camera, 35° down, sees it as a wide ellipse); the photon ring and the lensed far side of the disc
      // (a bright arc over the top of the ball) face the camera — in the model's own frame the camera is toward (−x, +z), 35° up
      const ring = mesh(new T.RingGeometry(.66, 1.5, 96), disk); ring.rotation.x = -Math.PI / 2; ring.rotation.z = .3; ring.castShadow = false; hole.add(ring);
      const face = new T.Group(); hole.add(face); face.lookAt(-Math.SQRT1_2 * Math.cos(.615), Math.sin(.615), Math.SQRT1_2 * Math.cos(.615));
      const photon = mesh(new T.TorusGeometry(.645, .03, 12, 96), M({ color: 0xfff6e0, emissive: 0xffe0a0, emissiveIntensity: 2.2, roughness: .3 })); photon.castShadow = false; face.add(photon);
      const arc = mesh(new T.TorusGeometry(.84, .075, 14, 72, Math.PI), M({ color: 0xffb060, emissive: 0xff8a30, emissiveIntensity: .9, roughness: .4, transparent: true, opacity: .9 }));
      arc.castShadow = false; arc.scale.set(1, .92, .4); face.add(arc);
      g.add(HERO(at(hole, 0, 1.12, 0)));
      // its shadow-like glow on the field below
      const pool = mesh(new T.CircleGeometry(1.15, 48), M({ map: X.canvasTex('icbh-pool', 128, 128, (c, W) => { const gr = c.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); gr.addColorStop(0, 'rgba(255,170,110,.55)'); gr.addColorStop(.5, 'rgba(200,90,200,.25)'); gr.addColorStop(1, 'rgba(120,60,220,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, W); }), transparent: true, depthWrite: false, roughness: .8, bump: false }));
      pool.rotation.x = -Math.PI / 2; pool.position.y = .205; pool.castShadow = false; g.add(pool);
      // the ray: from the left lamp of the back row to the cell diagonally ahead of the hole, then away to the back lamp
      const beamM = M({ color: 0xfff4d6, emissive: 0xffd88a, emissiveIntensity: 1.4, roughness: .3, transparent: true, opacity: .92 });
      const haloM = M({ color: 0xffc46a, emissive: 0xffb04a, emissiveIntensity: .9, transparent: true, opacity: .28, roughness: .5, depthWrite: false });
      const beam = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), m = mesh(new T.CylinderGeometry(.075, .075, L, 16), beamM), hm = mesh(new T.CylinderGeometry(.16, .16, L, 16), haloM); m.castShadow = hm.castShadow = false; m.rotation.z = hm.rotation.z = Math.PI / 2; const o = new T.Group(); o.add(m, hm); o.rotation.y = -Math.atan2(z1 - z0, x1 - x0); return at(o, (x0 + x1) / 2, .32, (z0 + z1) / 2, 0, o.rotation.y, 0); };
      g.add(beam(-R + .2, 1, -1, 1)); g.add(beam(-1, 1, -1, R - .2));
      const knee = ball(.09, beamM); knee.castShadow = false; g.add(at(knee, -1, .32, 1));
      return g;
    },
    neonmirror() {   // プリズマティカ (2026-12-08): a corner of the neon box — 3 × 3 dark glass tiles in a glossy frame with emitters round
      // its rim; a white beam from the left emitter hits the pink mirror in the middle (＼), turns and goes on pink to the front one;
      // a cyan mirror (＼) waits at the right corner, a red-framed block at the back left (the mirrors ＼ so that they face the camera)
      const g = new T.Group(), E = 3.5, R = 1.47;
      const top = M({ map: X.canvasTex('icnm-top', 512, 512, (c, W) => {
        c.fillStyle = '#120a22'; c.fillRect(0, 0, W, W); const k = W / E;
        const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
        c.fillStyle = '#1a1130'; rr(W / 2 - 1.55 * k, W / 2 - 1.55 * k, 3.1 * k, 3.1 * k, .2 * k); c.fill();
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const x = W / 2 + (i - .43) * k, y = W / 2 + (j - .43) * k, gr = c.createLinearGradient(x, y, x, y + .86 * k);
          gr.addColorStop(0, '#3a2d5c'); gr.addColorStop(1, '#2a2046'); c.fillStyle = gr; rr(x, y, .86 * k, .86 * k, .14 * k); c.fill(); }
      }), roughness: .3, bump: false });
      const rim = C(0x1c1230, { roughness: .3 });
      g.add(at(mesh(new T.BoxGeometry(E, .2, E), [rim, rim, top, rim, rim, rim]), 0, .1, 0));
      // the frame: dark glossy rails with a thin magenta neon tube along the inner edge
      const frame = C(0x2a1c44, { roughness: .25 }), neonF = M({ color: 0xff3fc8, emissive: 0xff1fb0, emissiveIntensity: 1.6, roughness: .3 });
      [[0, -E / 2], [0, E / 2]].forEach(([x, z]) => { g.add(at(rbox(E + .1, .14, .12, .05, frame, true), x, .2, z)); });
      [[-E / 2, 0], [E / 2, 0]].forEach(([x, z]) => { g.add(at(rbox(.12, .14, E + .1, .05, frame, true), x, .2, z)); });
      const tube = (x0, z0, x1, z1, r, m) => { const L = Math.hypot(x1 - x0, z1 - z0), t = mesh(new T.CylinderGeometry(r, r, L, 12), m); t.castShadow = false; t.rotation.z = Math.PI / 2; const o = new T.Group(); o.add(t); return at(o, (x0 + x1) / 2, .36, (z0 + z1) / 2, 0, -Math.atan2(z1 - z0, x1 - x0), 0); };
      const e = E / 2 - .09; [[-e, -e, e, -e], [e, -e, e, e], [e, e, -e, e], [-e, e, -e, -e]].forEach(([a, b, c2, d]) => { const t = tube(a, b, c2, d, .028, neonF); t.position.y = .35; g.add(t); });
      // emitters: dark glass pucks in a pale ring; the two the beam used glow white (in) and pink (out)
      const ringM = C(0x8f86c8, { roughness: .3, metalness: .3 }), off = C(0x170f2a, { roughness: .15 });
      const glowW = M({ color: 0xf2f7ff, emissive: 0xeaf2ff, emissiveIntensity: 1.25, roughness: .3 }), glowP = M({ color: 0xff4fc8, emissive: 0xff1fb0, emissiveIntensity: 1.8, roughness: .3 });
      const lamp = (x, z, face) => { const o = new T.Group(); o.add(puck(.22, .15, ringM, .5)); const f = mesh(new T.CircleGeometry(.15, 32), face); f.rotation.x = -Math.PI / 2; f.position.y = .155; o.add(f); return at(o, x, .2, z); };
      [-1, 0, 1].forEach(v => { g.add(lamp(v, -R, off)); g.add(lamp(v, R, v === 0 ? glowP : off)); g.add(lamp(-R, v, v === 0 ? glowW : off)); g.add(lamp(R, v, off)); });
      // a mirror: a glass slab standing on its cell along the diagonal, its top edge a neon tube of the mirror's colour
      const mirror = (x, z, slash, col, emi) => { const o = new T.Group(), L = 1.08, Hm = .78;
        const glass = M({ color: col, emissive: emi, emissiveIntensity: .55, roughness: .08, metalness: .2, transparent: true, opacity: .62 });
        const s = mesh(new T.BoxGeometry(L, Hm, .08), glass); s.position.y = Hm / 2; o.add(s);
        const edge = M({ color: col, emissive: emi, emissiveIntensity: 2, roughness: .3 });
        [Hm, .02].forEach(y => { const t = mesh(new T.CylinderGeometry(.05, .05, L, 14), edge); t.rotation.z = Math.PI / 2; t.position.y = y; t.castShadow = false; o.add(t); });
        [-L / 2, L / 2].forEach(xx => { o.add(at(ball(.065, edge), xx, Hm, 0)); const p = mesh(new T.CylinderGeometry(.035, .035, Hm, 10), edge); p.position.set(xx, Hm / 2, 0); p.castShadow = false; o.add(p); });
        return at(o, x, .22, z, 0, slash ? Math.PI / 4 : -Math.PI / 4, 0); };
      g.add(HERO(mirror(0, 0, false, 0xff3fc8, 0xff1fb0)));
      g.add(mirror(1, 1, false, 0x36e3ff, 0x18c8ff));
      // the block: a dark cube with a red neon frame
      const blk = new T.Group(); blk.add(at(rbox(.62, .5, .62, .1, C(0x0d0812, { roughness: .2 }), true), 0, 0, 0));
      const red = M({ color: 0xff5a4a, emissive: 0xff3a2a, emissiveIntensity: 1.8, roughness: .3 }); const h = .31;
      [[-h, -h, h, -h], [h, -h, h, h], [h, h, -h, h], [-h, h, -h, -h]].forEach(([a, b, c2, d]) => { const t = tube(a, b, c2, d, .035, red); t.position.y = .52; blk.add(t); });
      g.add(at(blk, -1, .22, -1));
      // the beam: white from the left emitter to the mirror, then pink up to the top one
      const beam = (x0, z0, x1, z1, col, emi) => { const o = new T.Group(), L = Math.hypot(x1 - x0, z1 - z0);
        const core = mesh(new T.CylinderGeometry(.06, .06, L, 16), M({ color: col, emissive: emi, emissiveIntensity: 1.5, roughness: .3 }));
        const halo = mesh(new T.CylinderGeometry(.16, .16, L, 16), M({ color: emi, emissive: emi, emissiveIntensity: 1.2, transparent: true, opacity: .38, roughness: .5, depthWrite: false }));
        [core, halo].forEach(m => { m.rotation.z = Math.PI / 2; m.castShadow = false; o.add(m); }); return at(o, (x0 + x1) / 2, .52, (z0 + z1) / 2, 0, -Math.atan2(z1 - z0, x1 - x0), 0); };
      g.add(beam(-R + .2, 0, 0, 0, 0xf2f7ff, 0x9fd8ff)); g.add(beam(0, 0, 0, R - .2, 0xffb0e8, 0xff1fb0));
      const knee = ball(.1, M({ color: 0xffd0f0, emissive: 0xff3fc8, emissiveIntensity: 1.8, roughness: .3 })); knee.castShadow = false; g.add(at(knee, 0, .52, 0));
      return g;
    },
    hitblow() {   // a corner of the Midnight board (the 3D default): sockets with glass gems (a picture in each), the answer pins beside a row, a big gem with a heart coming down
      const PATH = { flame: 'M12 2.6c.7 3.4 4.4 5.1 4.4 9.6a4.4 4.4 0 0 1-8.8 0c0-2 .9-3.3 2.1-4.4-.1 1.8.6 2.9 1.8 3.2-.6-2.8-.2-5.7.5-8.4z', bolt: 'M13.6 2 5 13.4h6.1L10 22l9-12.6h-6.2z', drop: 'M12 2.4c3.6 4.7 6.6 8.4 6.6 12.1a6.6 6.6 0 0 1-13.2 0c0-3.7 3-7.4 6.6-12.1z', heart: 'M12 20.6 4.3 13a4.7 4.7 0 0 1 6.6-6.6L12 7.5l1.1-1.1a4.7 4.7 0 0 1 6.6 6.6z', moon: 'M15.2 2.8a9 9 0 1 0 6 15.4 7.4 7.4 0 0 1-6-15.4z' };
      const mix = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join(''); };
      const face = (col, ic) => M({ map: X.canvasTex('ichb-' + ic, 256, 256, (c, W) => {
        const g = c.createRadialGradient(W * .42, W * .38, W * .04, W * .5, W * .5, W * .52); g.addColorStop(0, mix(col, '#ffffff', .5)); g.addColorStop(.4, col); g.addColorStop(.88, mix(col, '#050817', .5)); g.addColorStop(1, mix(col, '#050817', .7));
        c.fillStyle = g; c.fillRect(0, 0, W, W); c.save(); c.translate(W / 2, W / 2); const k = W * .66 / 24; c.scale(k, k); c.translate(-12, -12.2);
        const p = new Path2D(PATH[ic]); c.lineJoin = 'round'; c.strokeStyle = 'rgba(10,8,30,.35)'; c.lineWidth = 2.4; c.stroke(p); c.fillStyle = '#fff'; c.fill(p); c.restore();
      }), roughness: .12, clearcoat: 1, clearcoatRoughness: .05, bump: false });
      // a glass cabochon: a low dome whose picture is projected from above
      const dome = (r, mat) => { const pts = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r, Math.sin(a) * r * .78)); } pts.unshift(new T.Vector2(r * .9, -r * .12)); pts.unshift(new T.Vector2(.001, -r * .12));
        const gl = new T.LatheGeometry(pts, 48), P = gl.attributes.position, uv = gl.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, .5 + P.getX(i) / (2 * r) * .98, .5 - P.getZ(i) / (2 * r) * .98); gl.computeVertexNormals(); return mesh(gl, mat); };
      const top = M({ map: X.canvasTex('ichb0', 512, 512, (c, W) => {
        const g = c.createLinearGradient(0, 0, 0, W); g.addColorStop(0, '#22307a'); g.addColorStop(1, '#0e1440'); c.fillStyle = g; c.fillRect(0, 0, W, W);
        c.strokeStyle = 'rgba(130,160,255,.08)'; c.lineWidth = 2; for (let i = 0; i < W; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, W); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(W, i); c.stroke(); }
        const u = W / 3;
        for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) { const cx = (x + .5) * u, cy = (y + .5) * u, r = u * .36, h = c.createRadialGradient(cx, cy + r * .25, r * .1, cx, cy, r); h.addColorStop(0, '#02030c'); h.addColorStop(.7, '#070b26'); h.addColorStop(1, '#2a3a90'); c.fillStyle = h; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(150,180,255,.6)'; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); }
        for (let y = 0; y < 3; y++) { const bx = 2.5 * u, by = (y + .5) * u; c.fillStyle = 'rgba(4,7,26,.7)'; c.beginPath(); c.roundRect ? c.roundRect(bx - u * .4, by - u * .4, u * .8, u * .8, 18) : c.rect(bx - u * .4, by - u * .4, u * .8, u * .8); c.fill();
          for (let k = 0; k < 4; k++) { const px = bx + (k % 2 ? 1 : -1) * u * .2, py = by + (k < 2 ? -1 : 1) * u * .2; c.fillStyle = '#05081e'; c.beginPath(); c.arc(px, py, u * .1, 0, 7); c.fill(); } }
        c.strokeStyle = 'rgba(120,170,255,.9)'; c.lineWidth = 8; c.strokeRect(6, 6, W - 12, W - 12);
      }), roughness: .3 });
      const g = boardChunk(3, 3.6, top, C(0x1a2258, { roughness: .3 }));
      const S = 3.1 / 3, p = i => -1.55 + S * (i + .5);
      const gem = (col, ic, sc) => { const o = new T.Group(); o.add(dome(.42, face(col, ic))); o.scale.setScalar(sc); return o; };
      g.add(at(gem('#ff4f5e', 'flame', 1), p(0), .52, p(0))); g.add(at(gem('#ffcc33', 'bolt', 1), p(1), .52, p(0)));
      g.add(at(gem('#3ea0ff', 'drop', 1), p(0), .52, p(1))); g.add(at(gem('#a97cff', 'moon', 1), p(1), .52, p(1)));
      const pin = (hex, x, z) => { const b = ball(.15, C(hex, { roughness: .2, emissive: hex, emissiveIntensity: .45 }), .85); b.position.set(x, .6, z); g.add(b); };
      const fx = p(2), d = S * .2;
      [[0, '#ff5aa8'], [1, '#ff5aa8'], [2, '#f4f7ff']].forEach(([k, c]) => pin(c, fx + (k % 2 ? d : -d), p(0) + (k < 2 ? -d : d)));
      [[0, '#ff5aa8'], [1, '#f4f7ff'], [2, '#f4f7ff'], [3, '#f4f7ff']].forEach(([k, c]) => pin(c, fx + (k % 2 ? d : -d), p(1) + (k < 2 ? -d : d)));
      g.add(HERO(at(gem('#ff76c4', 'heart', 1.9), p(1) - .1, 2.6, p(2) - .2, .36, 0, -.24)));   // the big gem coming down into the last row
      return g;
    },
    patolli() {   // the crossing of the mat board (the 3D default): a woven reed mat with the track drawn in black rubber, the four middle squares; a big red pebble, a blue one, and the black beans with their white marks
      const top = M({ map: X.canvasTex('icpt1', 512, 512, (c, W) => {
        c.fillStyle = '#d8bd84'; c.fillRect(0, 0, W, W);
        const w = 16; for (let y = 0; y < W; y += w) for (let x = 0; x < W; x += w) { const v = ((x / w + y / w) & 1); c.fillStyle = v ? 'rgba(120,88,40,.16)' : 'rgba(255,240,200,.16)'; c.fillRect(x, y, w, w); c.fillStyle = 'rgba(90,64,28,.12)'; if (v) c.fillRect(x, y, w, 2); else c.fillRect(x, y, 2, w); }   // weave
        const u = W / 6, a = 2 * u, b = 4 * u;
        c.fillStyle = '#ecd9a8'; c.fillRect(a, 0, 2 * u, W); c.fillRect(0, a, W, 2 * u);
        c.fillStyle = '#d9844f'; c.fillRect(a, a, 2 * u, 2 * u);
        c.strokeStyle = '#1b1712'; c.lineWidth = 10; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(a, 0); c.lineTo(a, a); c.lineTo(0, a); c.moveTo(b, 0); c.lineTo(b, a); c.lineTo(W, a); c.moveTo(a, W); c.lineTo(a, b); c.lineTo(0, b); c.moveTo(b, W); c.lineTo(b, b); c.lineTo(W, b); c.stroke();
        c.lineWidth = 7; c.beginPath(); c.moveTo(3 * u, 0); c.lineTo(3 * u, W); c.moveTo(0, 3 * u); c.lineTo(W, 3 * u);
        for (const k of [1, 2, 4, 5]) { c.moveTo(a, k * u); c.lineTo(b, k * u); c.moveTo(k * u, a); c.lineTo(k * u, b); } c.stroke();
        c.fillStyle = '#1b1712'; c.beginPath(); c.moveTo(a, 0); c.lineTo(3 * u, u / 2); c.lineTo(a, u); c.fill(); c.beginPath(); c.moveTo(W, b); c.lineTo(W - u / 2, 3 * u); c.lineTo(W - u, b); c.fill();   // marked squares
      }), roughness: .85 });
      const g = boardChunk(3, 3.6, top, C(0xb9975a, { roughness: .9 }));
      const U = 3.1 / 6, q = i => -1.55 + U * (i + .5);
      const pebble = (hex, sc) => { const o = new T.Group(), m = ball(.5, C(hex, { roughness: .28 }), .5); m.position.y = .25; m.scale.x = 1.12; o.add(m); o.scale.setScalar(sc); return o; };
      const bean = (sc, up) => { const o = new T.Group(), m = ball(.3, C(0x1a1613, { roughness: .35 }), .55); m.scale.z = 1.5; m.position.y = .17; o.add(m); if (up) { const d = ball(.07, C(0xfbf6ea, { roughness: .5 }), .5); d.position.y = .33; o.add(d); } o.scale.setScalar(sc); return o; };
      g.add(at(pebble(0x2f63c9, .62), q(2), .5, q(0))); g.add(at(pebble(0xc8362b, .62), q(5), .5, q(3))); g.add(at(pebble(0x2f63c9, .62), q(3), .5, q(5)));
      g.add(HERO(at(pebble(0xc8362b, 1.3), q(2) + .1, 1.6, q(2) + .1, .25, 0, -.3)));   // the big red pebble coming down on the crossing
      g.add(at(bean(.9, true), q(0) + .1, .5, q(5) - .1, 0, .6)); g.add(at(bean(.9, false), q(5) - .15, .5, q(0) + .2, 0, -.4)); g.add(at(bean(.9, true), q(0) + .25, .5, q(0) + .3, 0, 1.2));
      return g;
    },
    senet() {   // a corner of Tutankhamun's senet box: ivory squares in ebony with the House of Beauty (three nefer) and the House of Water; a big ivory spool hopping over to them, an ebony cone and a throw stick
      const top = M({ map: X.canvasTex('icsn1', 512, 512, (c, W) => {
        c.fillStyle = '#1c120b'; c.fillRect(0, 0, W, W);
        const s = W / 3, gap = 9;
        for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
          const g = c.createLinearGradient(x * s, y * s, (x + 1) * s, (y + 1) * s); g.addColorStop(0, '#f6ead0'); g.addColorStop(1, '#d9c393');
          c.fillStyle = g; c.fillRect(x * s + gap, y * s + gap, s - 2 * gap, s - 2 * gap);
          c.strokeStyle = 'rgba(150,120,70,.35)'; c.lineWidth = 2; for (let k = 0; k < 6; k++) { const yy = y * s + gap + (k + .5) * (s - 2 * gap) / 6; c.beginPath(); c.moveTo(x * s + gap + 4, yy); c.lineTo((x + 1) * s - gap - 4, yy + 3); c.stroke(); }
        }
        c.strokeStyle = '#d9b05a'; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, W - 6);
        // the House of Beauty (three nefer signs) and the House of Water (three zigzags) in the near row
        const ink = '#2a170c';
        const nefer = (x, y) => { c.fillStyle = ink; c.beginPath(); c.ellipse(x, y + 14, 11, 16, 0, 0, 7); c.fill(); c.fillRect(x - 3, y - 30, 6, 30); c.fillRect(x - 11, y - 20, 22, 5); };
        [-34, 0, 34].forEach(dx => nefer(s * 1.5 + dx, s * 2.5));
        c.strokeStyle = '#1f3a6a'; c.lineWidth = 7; c.lineJoin = 'round';
        [-24, 0, 24].forEach(dy => { c.beginPath(); for (let k = 0; k <= 8; k++) { const xx = s * 2.5 - 50 + k * 12.5, yy = s * 2.5 + dy + (k % 2 ? 8 : -8); k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); });
      }), roughness: .45 });
      const g = boardChunk(3, 3.6, top, C(0x1c120b, { roughness: .35 }));
      const lathe = (pts, mat) => mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 36), mat);
      const ivory = C(0xf0e3c2, { roughness: .4 }), ebony = gloss(0x24170e);
      const spool = () => { const p = new T.Group(); p.add(lathe([[0, 0], [.6, 0], [.62, .06], [.6, .18], [.46, .26], [.32, .42], [.28, .58], [.32, .74], [.46, .88], [.6, .96], [.62, 1.06], [.58, 1.12], [0, 1.13]], ivory)); return p; };
      const cone = () => { const p = new T.Group(); p.add(lathe([[0, 0], [.55, 0], [.57, .07], [.5, .18], [.34, .55], [.2, .9], [.16, 1.02], [.2, 1.1], [.2, 1.2], [.13, 1.3], [0, 1.33]], ebony)); return p; };
      const S = 3.1 / 3, p = i => -1.55 + S * (i + .5);
      g.add(HERO(at(cone(), p(0), .5, p(0), 0, 0, 0), 2));
      const sp = spool(); sp.scale.setScalar(1.3); g.add(HERO(at(sp, p(0) + .25, 1.75, p(2) - .15, .25, 0, .2)));
      const dotM = gloss(0x8c9a2e);
      for (let i = 0; i < 5; i++) { const t = (i + .5) / 5, d = ball(.085, dotM); d.position.set(p(0) + (p(1) - p(0)) * t + .2, .75 + Math.sin(t * Math.PI) * 1.1, p(2)); g.add(d); }
      const stick = mesh(new T.BoxGeometry(.28, .09, 2.2), [ebony, ebony, C(0xf2e6c6, { roughness: .5 }), ebony, ebony, ebony]); g.add(at(stick, p(2) + .1, .55, p(0) + .3, 0, .5, 0));
      return g;
    },
    /* 博物館の所蔵品で遊ぶゲーム (2026-11-23): the same form as every game icon — a fragment of the exhibit as the board, its pieces large */
    'mu-goose'() {   // the chess and goose board (The Met 62.14): a corner of the ebony spiral with its ivory lines and a goose; two turned pawns (ivory, green) and two dice in the air
      const top = M({ map: X.canvasTex('icmuo1', 512, 512, (c, W) => {
        c.fillStyle = '#17110e'; c.fillRect(0, 0, W, W); const cx = W / 2, cy = W / 2;
        c.strokeStyle = '#a8472c'; c.lineWidth = 18; c.beginPath(); c.arc(cx, cy, W * .455, 0, 7); c.stroke();
        c.strokeStyle = '#efe4c6'; c.lineWidth = 6; [.415, .2].forEach(r => { c.beginPath(); c.arc(cx, cy, W * r, 0, 7); c.stroke(); });
        c.lineWidth = 30; c.setLineDash([W * .25 * Math.PI * 2 / 10 - 8, 8]); c.beginPath(); c.arc(cx, cy, W * .25, 0, 7); c.stroke(); c.setLineDash([]);
        c.lineWidth = 6; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; c.beginPath(); c.moveTo(cx + Math.cos(a) * W * .2, cy + Math.sin(a) * W * .2); c.lineTo(cx + Math.cos(a) * W * .415, cy + Math.sin(a) * W * .415); c.stroke(); }
        // geese, ivory, in every other space; a flower at the middle
        const goose = () => { c.fillStyle = '#efe4c6'; c.beginPath(); c.moveTo(-9, 4); c.bezierCurveTo(-10, -2, -5, -5, 0, -4); c.lineTo(3, -10); c.quadraticCurveTo(5, -12.5, 8, -10.5); c.lineTo(11.5, -8.5); c.lineTo(7.2, -7.8); c.quadraticCurveTo(6.5, -2, 4, 0); c.bezierCurveTo(5, 4, 2, 7, -3, 7); c.bezierCurveTo(-6, 7, -8.5, 6, -9, 4); c.fill(); c.fillRect(-3.4, 7, 1.3, 4.6); c.fillRect(-5.5, 11.2, 5, 1.3); };
        for (let i = 0; i < 10; i += 2) { const a = (i + .5) * Math.PI / 5; c.save(); c.translate(cx + Math.cos(a) * W * .345, cy + Math.sin(a) * W * .345); c.rotate(a + Math.PI / 2); c.scale(2.5, 2.5); goose(); c.restore(); }
        c.fillStyle = '#efe4c6'; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; c.beginPath(); c.ellipse(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30, 20, 12, a, 0, 7); c.fill(); } c.fillStyle = '#2f7a4c'; c.beginPath(); c.arc(cx, cy, 13, 0, 7); c.fill();
      }), roughness: .4 });
      const g = boardChunk(3, 3.6, top, M({ color: 0x15100d, roughness: .45 }));
      const lathe = (pts, mat) => mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 32), mat);
      const pawn = mat => lathe([[0, 0], [.5, 0], [.52, .06], [.46, .16], [.3, .3], [.22, .55], [.26, .68], [.34, .72], [.34, .8], [.24, .86], [.3, 1.02], [.36, 1.2], [.32, 1.4], [.2, 1.56], [.1, 1.62], [.13, 1.7], [0, 1.76]], mat);
      const iv = C(0xefe2c0, { roughness: .4 }), gr = C(0x3f8f5a, { roughness: .4 });
      const S = 3.1 / 3, p = i => -1.55 + S * (i + .5);
      const a = pawn(iv); a.scale.setScalar(1.15); g.add(at(a, p(2) - .25, .5, p(0) + .3)); const b = pawn(gr); b.scale.setScalar(1.15); g.add(at(b, p(0) + .3, .5, p(0) + .25));
      g.add(at(die(.72, 0x2a170c), p(1), 2.0, p(1), .5, .6, .3)); g.add(at(die(.72, 0x2a170c), p(1) + .75, 2.75, p(1) - .5, -.4, .2, .5));
      return g;
    },
    'mu-liubo'() {   // the liubo board (The Met 1994.285): a corner of the grey clay slab with its red-painted grooves (the square, a T, an L), a bone piece lying and a dark one stood on end (the owl), two throwing sticks in the air
      const top = M({ map: X.canvasTex('icmul1', 512, 512, (c, W) => {
        c.fillStyle = '#7a6f5f'; c.fillRect(0, 0, W, W); let sd = 5; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? 'rgba(50,40,30,.25)' : 'rgba(214,202,184,.2)'; c.beginPath(); c.arc(R() * W, R() * W, 1 + R() * 4, 0, 7); c.fill(); }
        c.strokeStyle = '#d8482a'; c.lineCap = 'butt'; const L = (w, pts) => { c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x * W, y * W) : c.moveTo(x * W, y * W)); c.stroke(); };
        [0, .04].forEach(o => L(13, [[.36 + o * 1.4, 1], [.36 + o * 1.4, .4 + o * 1.4], [1, .4 + o * 1.4]]));   // the square's corner (a double line)
        [0, .05].forEach(o => { L(12, [[.2 - o, .56], [.2 - o, .86]]); L(12, [[.2, .7 + o], [.36, .7 + o]]); });   // a T
        [0, .05].forEach(o => { L(12, [[.5 + o, .04], [.5 + o, .24 - o], [.74, .24 - o]]); });   // an L
        [0, .05].forEach(o => { L(12, [[.04, .1 + o], [.2 - o, .1 + o], [.2 - o, .3]]); });
      }), roughness: .9 });
      const g = boardChunk(3, 3.6, top, M({ color: 0x7a6e5e, roughness: .95 }));
      const bone = C(0xe6d9bc, { roughness: .6 }), dark = C(0x3a2a20, { roughness: .55 }), red = C(0x8a2a1c, { roughness: .35 }), pale = C(0xe2cf9c, { roughness: .6 });
      const blk = m => mesh(new T.BoxGeometry(.98, .5, .6), m);
      g.add(at(blk(bone), -.2, .75, 1.05, 0, .25, 0));
      g.add(at(blk(dark), -1.05, .99, -.75, 0, .1, Math.PI / 2));
      const stick = () => { const o = new T.Group(); o.add(mesh(new T.BoxGeometry(2.3, .1, .2), red)); o.add(at(mesh(new T.BoxGeometry(2.3, .03, .2), pale), 0, .065, 0)); return o; };
      g.add(at(stick(), .75, 2.15, -.2, .5, .7, .35)); g.add(at(stick(), .3, 2.75, .45, -.4, -.35, -.3));
      return g;
    },
    'mu-senet'() {   // Tutankhamun's box itself: the ebony box on its sledge, a gold band of signs, the ivory squares on top, a reel hopping along it, a cone
      const g = plinth(3.6, M({ map: softWood('icmus0', '#b98a58', '#7a5230') }));
      const eb = gloss(0x24160d), gold = C(0xd9ad4a, { roughness: .3, metalness: .5 }), ivory = C(0xf0e3c2, { roughness: .4 });
      const lathe = (pts, mat) => mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 36), mat);
      const box = new T.Group();
      [-1, 1].forEach(sd => { box.add(at(rbox(3.0, .22, .3, .1, eb, true), 0, 0, sd * .62)); [-1, 1].forEach(e => box.add(at(rbox(.26, .62, .26, .08, eb, true), e * 1.1, .2, sd * .62))); });
      box.add(at(rbox(2.9, .95, 1.5, .12, eb, true), 0, .78, 0));
      box.add(at(rbox(2.98, .3, 1.58, .1, gold, true), 0, 1.12, 0));
      const band = M({ map: X.canvasTex('icmus1', 512, 96, (c, W, H) => { c.fillStyle = '#e2b84e'; c.fillRect(0, 0, W, H); c.fillStyle = '#2a170c';
        for (let i = 0; i < 9; i++) { const x = 30 + i * 56; if (i % 3 === 0) c.fillRect(x - 5, 22, 10, 52); else if (i % 3 === 1) { c.beginPath(); c.arc(x, 48, 18, 0, 7); c.fill(); } else { c.beginPath(); c.moveTo(x - 20, 74); c.lineTo(x, 22); c.lineTo(x + 20, 74); c.fill(); } } }), roughness: .35, metalness: .3 });
      [-1, 1].forEach(sd => { const b = mesh(new T.PlaneGeometry(2.6, .34), band); b.position.set(0, 1.28, sd * .752); if (sd < 0) b.rotation.y = Math.PI; box.add(b); });
      const top = M({ map: X.canvasTex('icmus2', 512, 256, (c, W, H) => { c.fillStyle = '#1c120b'; c.fillRect(0, 0, W, H); const s = W / 4;
        for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) { const q = c.createLinearGradient(x * s, y * s, (x + 1) * s, (y + 1) * s); q.addColorStop(0, '#f6ead0'); q.addColorStop(1, '#d9c393'); c.fillStyle = q; c.fillRect(x * s + 8, y * s + 8, s - 16, s - 16); } }), roughness: .45 });
      const tp = mesh(new T.PlaneGeometry(2.7, 1.3), top); tp.rotation.x = -Math.PI / 2; tp.position.y = 1.735; box.add(tp);
      box.position.y = .5; box.scale.setScalar(1.12); g.add(box);
      const spool = lathe([[0, 0], [.6, 0], [.62, .06], [.6, .18], [.46, .26], [.32, .42], [.28, .58], [.32, .74], [.46, .88], [.6, .96], [.62, 1.06], [.58, 1.12], [0, 1.13]], ivory); spool.scale.setScalar(.82);
      spool.scale.setScalar(.9); g.add(at(spool, -.75, 2.62, .12, .22, 0, .18));
      const cone = lathe([[0, 0], [.55, 0], [.57, .07], [.5, .18], [.34, .55], [.2, .9], [.16, 1.02], [.2, 1.1], [.2, 1.2], [.13, 1.3], [0, 1.33]], eb); cone.scale.setScalar(.62);
      cone.scale.setScalar(.72); g.add(at(cone, 1.0, 2.44, -.05));
      return g;
    },
    'mu-shosoin'() {   // 木画紫檀棊局: red sandalwood with ivory lines and a flower star point, the marquetry band on its side; an indigo and a crimson bachiru stone with their birds
      const top = M({ map: X.canvasTex('icmug1', 512, 512, (c, W) => {
        c.drawImage(X.wood('icmugw', '#6e2a1c', '#3a120c').image, 0, 0, W, W); c.strokeStyle = '#f0e2bd'; c.lineWidth = 9; const pad = W / 6, st = (W - 2 * pad) / 2;
        for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(pad + i * st, 0); c.lineTo(pad + i * st, W); c.stroke(); c.beginPath(); c.moveTo(0, pad + i * st); c.lineTo(W, pad + i * st); c.stroke(); }
        c.fillStyle = '#f0e2bd'; const cx = pad + st, cy = pad + st; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; c.beginPath(); c.ellipse(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24, 15, 9, a, 0, 7); c.fill(); } c.beginPath(); c.arc(cx, cy, 9, 0, 7); c.fill();
      }), roughness: .4 });
      const side = M({ map: X.canvasTex('icmug2', 512, 128, (c, W, H) => { c.fillStyle = '#4a1a12'; c.fillRect(0, 0, W, H); c.fillStyle = '#efe3c4'; c.fillRect(0, 20, W, 88);
        for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#2f6a4a' : '#8a2a22'; c.beginPath(); c.arc(32 + i * 64, 64, 20, 0, 7); c.fill(); c.fillStyle = '#c9a04a'; c.beginPath(); c.arc(32 + i * 64, 64, 7, 0, 7); c.fill(); } }), roughness: .45 });
      const g = boardChunk(3, 3.6, top, side);
      const face = (key, a, b) => M({ map: X.canvasTex(key, 256, 256, (c, W) => { const q = c.createRadialGradient(W * .42, W * .38, 10, W / 2, W / 2, W * .5); q.addColorStop(0, a); q.addColorStop(1, b); c.fillStyle = q; c.fillRect(0, 0, W, W);
        c.fillStyle = '#f2e6c4'; c.save(); c.translate(W / 2, W / 2); c.beginPath(); c.moveTo(-70, 14); c.bezierCurveTo(-40, -50, 20, -48, 52, -6); c.lineTo(84, -18); c.lineTo(62, 14); c.bezierCurveTo(44, 54, -14, 62, -44, 34); c.lineTo(-84, 50); c.closePath(); c.fill();
        c.fillStyle = '#3a2a18'; c.beginPath(); c.arc(38, -6, 6, 0, 7); c.fill(); c.strokeStyle = '#6aa05a'; c.lineWidth = 7; c.beginPath(); c.moveTo(84, -18); c.quadraticCurveTo(104, -44, 92, -70); c.stroke(); c.restore(); }), roughness: .3 });
      const stone = (key, a, b, sc) => { const p = new T.Group(); p.add(puck(.62, .34, C(parseInt(b.slice(1), 16), { roughness: .3 }), .5)); const f = mesh(new T.CircleGeometry(.5, 40), face(key, a, b)); f.rotation.x = -Math.PI / 2; f.position.y = .345; p.add(f); p.scale.setScalar(sc); return p; };
      const S = 3.1 / 3, p = i => -1.55 + S * (i + .5);
      g.add(at(stone('icmug3', '#5a63a8', '#22244e', 1.05), p(0), .5, p(1)));
      g.add(at(stone('icmug4', '#e2506a', '#7a1024', 1.05), p(2) - .1, .5, p(2) - .1));
      g.add(at(stone('icmug4', '#e2506a', '#7a1024', 1.4), p(1) + .3, 1.9, p(0) + .2, .5, .3, -.25));
      return g;
    },
    'mu-sugoroku'() {   // 木画紫檀双六局: the red sandalwood field with its ivory half-moon and flowers, glass stones (green, yellow) and two ivory dice in the air
      const top = M({ map: X.canvasTex('icmud1', 512, 512, (c, W) => {
        c.drawImage(X.wood('icmudw', '#6a2a1a', '#34100a').image, 0, 0, W, W);
        c.fillStyle = '#f3ead2'; c.beginPath(); c.arc(W / 2, 18, 120, 0, Math.PI); c.arc(W / 2, -30, 140, Math.PI * .83, Math.PI * .17, true); c.fill();
        const fl = (x, y) => { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; c.fillStyle = '#f3ead2'; c.beginPath(); c.ellipse(x + Math.cos(a) * 26, y + Math.sin(a) * 26, 18, 12, a, 0, 7); c.fill(); } c.fillStyle = '#c9a04a'; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); };
        [70, 190, 322, 442].forEach(x => fl(x, W - 70)); fl(70, 250); fl(442, 250);
      }), roughness: .4 });
      const side = M({ map: X.canvasTex('icmud2', 512, 128, (c, W, H) => { c.fillStyle = '#3a140c'; c.fillRect(0, 0, W, H); for (let i = 0; i < 16; i++) { c.fillStyle = ['#efe3c4', '#2f6a4a', '#efe3c4', '#b98a3a'][i % 4]; c.beginPath(); c.moveTo(i * 32 + 16, 30); c.lineTo(i * 32 + 30, 64); c.lineTo(i * 32 + 16, 98); c.lineTo(i * 32 + 2, 64); c.fill(); } }), roughness: .45 });
      const g = boardChunk(3, 3.6, top, side);
      const glass = hex => M({ color: hex, roughness: .12, transparent: true, opacity: .9 });
      const S = 3.1 / 3, p = i => -1.55 + S * (i + .5);
      g.add(at(puck(.5, .42, glass(0x3fae62), .6), p(0), .5, p(2)));
      g.add(at(puck(.5, .42, glass(0x3fae62), .6), p(0) + .05, .92, p(2) - .04));
      g.add(at(puck(.5, .42, glass(0xe2b02e), .6), p(2), .5, p(2)));
      const d1 = die(.8, 0x2a170c); g.add(at(d1, p(1) - .2, 1.6, p(1), .5, .6, .3));
      const d2 = die(.8, 0x2a170c); g.add(at(d2, p(2) - .1, 2.35, p(0) + .2, -.4, .2, .5));
      return g;
    },
    'mu-ballinderry'() {   // the Ballinderry board: dark yew with its bored holes and the ringed centre, a carved knot round the rim; a bone king peg among dark pegs
      const top = M({ map: X.canvasTex('icmub1', 512, 512, (c, W) => {
        c.drawImage(X.wood('icmubw', '#7a5632', '#3a2412').image, 0, 0, W, W); const s = W / 3;
        c.strokeStyle = 'rgba(30,16,6,.8)'; c.lineWidth = 9; c.lineCap = 'round'; for (let k = 0; k < 4; k++) { c.save(); c.translate(W / 2, W / 2); c.rotate(k * Math.PI / 2); c.beginPath(); for (let i = 0; i <= 12; i++) { const x = -W / 2 + 24 + i * (W - 48) / 12, y = -W / 2 + 20 + (i % 2 ? 12 : 0); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.restore(); }
        c.fillStyle = '#140a04'; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { c.beginPath(); c.arc((x + .5) * s, (y + .5) * s, 17, 0, 7); c.fill(); }
        c.strokeStyle = '#140a04'; c.lineWidth = 7; c.beginPath(); c.arc(1.5 * s, 1.5 * s, 46, 0, 7); c.stroke();
      }), roughness: .6 });
      const g = boardChunk(3, 3.6, top, M({ map: X.wood('icmubs', '#5a3c22', '#2a180c') }));
      const lathe = (pts, mat) => mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 32), mat);
      const peg = (mat, k) => lathe([[0, 0], [.12, 0], [.14, .1], [.34 * k, .14], [.38 * k, .3], [.5 * k, .52], [.52 * k, .7], [.4 * k, .9], [.18 * k, 1.0], [0, 1.02]], mat);
      const dark = C(0x3a2416, { roughness: .6 }), bone = C(0xefe2c0, { roughness: .45 });
      const S = 3.1 / 3, p = i => -1.55 + S * (i + .5);
      g.add(at(peg(dark, 1), p(0), .5, p(1))); g.add(at(peg(dark, 1), p(2), .5, p(1))); g.add(at(peg(dark, 1), p(1), .5, p(0)));
      const king = new T.Group(); const kb = peg(bone, 1.15); kb.scale.y = 1.35; king.add(kb); king.add(at(ball(.2, bone), 0, 1.5, 0)); king.scale.setScalar(1.25);
      g.add(at(king, p(1), 1.15, p(1) + .05, .1, 0, -.12));
      return g;
    },
    agon() {   // a fragment of the Victorian (Jaques) Agon board: mahogany, rings of oxblood and ivory with gilt lines round the bottle-green throne; the bone queen with a gold crown steps onto the throne past bone and ebony guards
      const top = M({ map: X.canvasTex('icag2', 512, 512, (c, W) => {
        c.fillStyle = '#5a2316'; c.fillRect(0, 0, W, W);
        const R = W / 6.2, hex = (x, y, col) => { c.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; c[k ? 'lineTo' : 'moveTo'](x + R * .97 * Math.cos(a), y + R * .97 * Math.sin(a)); } c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = '#c9a14e'; c.lineWidth = 5; c.stroke(); };
        const cx = W / 2, cy = W / 2, dx = R * Math.sqrt(3), dy = R * 1.5, red = '#6c1a1c', iv = '#e7dcc0';
        const cells = [[0, 0, '#1e3a2c'], [1, 0, red], [-1, 0, red], [.5, -1, red], [-.5, -1, red], [.5, 1, red], [-.5, 1, red],
          [2, 0, iv], [-2, 0, iv], [1.5, -1, iv], [-1.5, -1, iv], [1.5, 1, iv], [-1.5, 1, iv], [1, -2, iv], [0, -2, iv], [-1, -2, iv], [1, 2, iv], [0, 2, iv], [-1, 2, iv]];
        cells.forEach(([q, r, col]) => hex(cx + q * dx, cy + r * dy, col));
        c.fillStyle = '#c9a14e'; c.beginPath(); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 - Math.PI / 2, rr = k % 2 ? R * .22 : R * .5; c[k ? 'lineTo' : 'moveTo'](cx + rr * Math.cos(a), cy + rr * Math.sin(a)); } c.closePath(); c.fill();
      }), roughness: .45 });
      const g = boardChunk(3, 3.6, top, M({ map: X.wood('icagw', '#7a3220', '#3a150c'), roughness: .4 }));
      const hexPc = (col, rim, s) => { const p = new T.Group(); const body = mesh(new T.CylinderGeometry(.62, .66, .32, 6, 1), C(col, { roughness: .35 })); body.rotation.y = Math.PI / 6; body.position.y = .16; p.add(body);
        const lip = mesh(new T.CylinderGeometry(.5, .6, .08, 6, 1), C(rim, { roughness: .35 })); lip.rotation.y = Math.PI / 6; lip.position.y = .36; p.add(lip); p.scale.setScalar(s); return p; };
      const guard = (col, ring, s) => { const p = new T.Group(); p.add(puck(.6, .28, C(col, { roughness: .3 }), .45)); const r = mesh(new T.TorusGeometry(.38, .05, 10, 40), C(ring, { roughness: .3 })); r.rotation.x = Math.PI / 2; r.position.y = .29; p.add(r); p.scale.setScalar(s); return p; };
      g.add(at(guard(0xefe6d2, 0xc9b892, .62), .95, .5, -.55)); g.add(at(guard(0x241a14, 0x6b5a4c, .62), -.95, .5, .55)); g.add(at(guard(0xefe6d2, 0xc9b892, .62), -.95, .5, -.55));
      const qn = hexPc(0xf2ead6, 0xc9b892, 1);
      const cr = crown(gloss(0xf2c94c), gloss(0x6c1a1c), .78); cr.position.y = .4; qn.add(cr);
      qn.scale.setScalar(1.5); g.add(at(qn, .15, 1.85, .05, .32, 0, -.22));
      return g;
    },
    amazons() {   // a corner of the jungle board (jade and sage squares): a burnt square with an arrow stuck in it, a black amazon, and the big ivory amazon gliding in with its arrow flying off
      const g = boardChunk(3, 3.6, gridMat('icam', '#e2ecd0', '#e2ecd0', 3, { check: '#3f8a5c' }), C(0x24502f, { roughness: .45 }));
      const S = 3.3 / 3, p = i => -1.65 + S * (i + .5);
      // an amazon: a fat lathed body (skirt, waist, collar) with a gold crown
      const amazon = (light, s) => {
        const mat = light ? C(0xf4ead2, { roughness: .32 }) : C(0x2b2220, { roughness: .3 }), a = new T.Group(), pts = [];
        [[0, 0], [.62, 0], [.66, .1], [.58, .2], [.44, .3], [.34, .62], [.3, .92], [.42, 1.0], [.4, 1.08], [.28, 1.12], [0, 1.12]].forEach(([x, y]) => pts.push(new T.Vector2(x, y)));
        a.add(mesh(new T.LatheGeometry(pts, 40), mat));
        const cr = crown(gloss(0xf2c94c), gloss(light ? 0x2f8a56 : 0xb2342a), .82); cr.position.y = 1.1; a.add(cr);
        a.scale.setScalar(s); return a;
      };
      // a burnt square: a dark inlaid tile with the arrow stuck at a slant
      const tile = rbox(.92, .1, .92, .12, C(0x4a3420, { roughness: .6 }), true); g.add(at(tile, p(2), .5, p(2)));
      const shaft = (len) => { const a = new T.Group(), wood = C(0xd9b26a, { roughness: .5 });
        const sh = mesh(new T.CylinderGeometry(.045, .045, len, 12), wood); sh.position.y = len / 2; a.add(sh);
        const hd = mesh(new T.ConeGeometry(.12, .3, 16), C(0x9aa3ab, { roughness: .3, metalness: .5 })); hd.position.y = len + .14; a.add(hd);
        for (let k = 0; k < 3; k++) { const f = mesh(new T.BoxGeometry(.02, .32, .2), C(0xe0503a, { roughness: .6 })); f.position.set(Math.cos(k * 2.1) * .07, .2, Math.sin(k * 2.1) * .07); f.rotation.y = k * 2.1; a.add(f); }
        return a; };
      const stuck = shaft(1.0); stuck.rotation.set(-Math.PI, 0, .35); stuck.position.set(p(2) + .12, 1.45, p(2) - .05); g.add(stuck);
      g.add(at(amazon(false, .62), p(0), .5, p(2)));
      // the big ivory amazon gliding in; its arrow flying off to the right, a trail of jade dots behind it
      g.add(HERO(at(amazon(true, 1.15), p(1) - .25, 1.15, p(0) + .25, .18, 0, -.12)));
      const fly = shaft(1.1); fly.rotation.set(0, 0, -1.25); fly.position.set(p(1) + .35, 2.15, p(0) + .1); g.add(fly);
      const dotM = gloss(0x3f9a62);
      for (let i = 0; i < 5; i++) { const t = (i + .5) / 5, d = ball(.07, dotM); d.position.set(p(0) + (p(1) - .25 - p(0)) * t, .62 + t * .55, p(2) + (p(0) + .25 - p(2)) * t); g.add(d); }
      return g;
    },
    breakthrough() {   // a corner of the walnut marquetry board (maple and walnut squares): ebony pawns hold a row, one with a gap; the big boxwood pawn steps through it toward the far row (brass ring), its path traced in dots
      const top = M({ map: X.canvasTex('icbt', 512, 512, (c, W) => {
        const s = W / 3; let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
          const dark = (x + y) % 2 === 1, vert = (x + y) % 2 === 0;
          c.fillStyle = dark ? '#6a3f22' : '#e6c690'; c.fillRect(x * s, y * s, s, s);
          c.save(); c.beginPath(); c.rect(x * s, y * s, s, s); c.clip();
          for (let k = 0; k < 46; k++) {   // grain: long soft streaks along the square, alternating direction like marquetry
            const o = r() * s, wv = 1 + r() * 3.5, a = dark ? .12 + r() * .22 : .06 + r() * .12;
            c.strokeStyle = dark ? `rgba(30,14,6,${a})` : `rgba(150,96,44,${a})`; c.lineWidth = wv; c.beginPath();
            for (let t = 0; t <= 1.001; t += .1) { const u = t * s, w = o + Math.sin(t * 6 + k) * 3; vert ? (t ? c.lineTo(x * s + w, y * s + u) : c.moveTo(x * s + w, y * s + u)) : (t ? c.lineTo(x * s + u, y * s + w) : c.moveTo(x * s + u, y * s + w)); }
            c.stroke(); }
          c.restore(); }
        c.strokeStyle = 'rgba(28,14,6,.85)'; c.lineWidth = 5; for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, W); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(W, i * s); c.stroke(); }
      }), roughness: .5 });
      const g = boardChunk(3, 3.6, top, M({ map: X.wood('icbtw', '#5a3418', '#2e180a') }));
      const S = 3.3 / 3, p = i => -1.65 + S * (i + .5);
      // a turned Staunton-like pawn, chunky: wide foot, cove, bead, body, collar and a round head (the page's piece seen from the side)
      const pawn = (light, sc) => {
        const mat = light ? M({ map: softWood('icbtp', '#f0d29a', '#c99a58'), roughness: .38 }) : C(0x2a1810, { roughness: .28 });
        const pts = [[0, 0], [.62, 0], [.66, .08], [.62, .18], [.5, .24], [.44, .34], [.48, .4], [.4, .46], [.3, .72], [.38, .78], [.38, .84], [.24, .9]].map(([x, y]) => new T.Vector2(x, y));
        const o = new T.Group(); o.add(mesh(new T.LatheGeometry(pts, 40), mat)); o.add(at(ball(.34, mat), 0, 1.16, 0)); o.scale.setScalar(sc); return o; };
      [[0, 1, 0], [2, 1, 0], [1, 0, 0], [0, 2, 1], [2, 2, 1]].forEach(([x, z, w]) => g.add(at(pawn(!!w, .66), p(x), .5, p(z))));
      const ring = mesh(new T.TorusGeometry(.4, .06, 12, 40), gloss(0xe9b04c)); ring.rotation.x = -Math.PI / 2; ring.position.set(p(0), .53, p(0)); g.add(ring);   // the far row
      // the big boxwood pawn slipping through the gap in the ebony row, leaning on toward the far corner
      g.add(HERO(at(pawn(true, 1.08), p(1) - .1, .95, p(1) - .1, -.16, 0, .16)));
      const dotM = gloss(0xe58a5c);
      for (let i = 0; i < 4; i++) { const t = (i + .5) / 4, d = ball(.075, dotM); d.position.set(p(1) + .1 - .2 * t, .58 + t * .3, p(2) - .05 + (p(1) + .35 - p(2)) * t); g.add(d); }
      return g;
    },
    peg() {   // a corner of the walnut peg-solitaire board: cupped holes and glass marbles; the big blue marble arcs over the red one into the empty hole (gold ring)
      const top = M({ map: X.canvasTex('icpg', 512, 512, (c, W) => {
        c.drawImage(softWood('icpgw', '#a8703e', '#6a4020').image, 0, 0, W, W); const s = W / 3;
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = (i + .5) * s, y = (j + .5) * s;
          c.fillStyle = 'rgba(255,226,180,.35)'; c.beginPath(); c.arc(x + 3, y + 3, s * .29, 0, 7); c.fill();
          const gr = c.createRadialGradient(x - 8, y - 8, 4, x, y, s * .27); gr.addColorStop(0, '#120802'); gr.addColorStop(.8, '#2a1406'); gr.addColorStop(1, '#4a2a12');
          c.fillStyle = gr; c.beginPath(); c.arc(x, y, s * .27, 0, 7); c.fill(); }
      }), roughness: .45 });
      const g = boardChunk(3, 3.6, top, M({ map: softWood('icpgs', '#8a5430', '#4a2a14'), roughness: .4 }));
      const S = 3.3 / 3, p = i => -1.65 + S * (i + .5);
      const marble = (hex, r) => { const m = new T.Group(); m.add(ball(r, C(hex, { roughness: .08 })));
        const sw = mesh(new T.TorusGeometry(r * .62, r * .1, 8, 40, Math.PI * 1.2), C(0xffffff, { roughness: .2 })); sw.rotation.set(.9, .2, .5); m.add(sw);
        const hl = ball(r * .2, M({ color: 0xffffff, roughness: .05, emissive: 0xffffff, emissiveIntensity: .4 })); hl.position.set(-r * .4, r * .58, r * .36); m.add(hl); return m; };
      const r = .38, y0 = .5 + r * .62;
      [[0, 2, 0x3fb9a8], [2, 0, 0xf0b43c], [0, 1, 0x9a6ad8], [1, 2, 0x5cc06a], [1, 1, 0xe0594a]].forEach(([i, j, c]) => g.add(at(marble(c, r), p(i), y0, p(j))));
      const ring = mesh(new T.TorusGeometry(.36, .055, 10, 40), gloss(0xf1c879)); g.add(at(ring, p(2), .53, p(2), Math.PI / 2));
      const arc = t => [p(0) + (p(2) - p(0)) * t, y0 + Math.sin(t * Math.PI) * 1.15, p(0) + (p(2) - p(0)) * t];
      const dotM = gloss(0xf1c879);
      [.1, .2].forEach(t => { const d = ball(.07, dotM), q = arc(t); d.position.set(q[0], q[1], q[2]); g.add(d); });
      const q = arc(.36); g.add(HERO(at(marble(0x3d7fe0, .56), q[0], q[1] + .12, q[2])));
      return g;
    },
    riichi() {   // 麻雀 (card/riichi/, 2026-11-27): a corner of the green-felt automatic table — the 1000-point riichi stick laid out, a few
      // blue-backed tiles of the hand standing, and the big red 五萬 tile hopping in (not 上海's pile of tiles and 中)
      const felt = M({ map: X.canvasTex('icrif', 256, 256, (c, W) => { c.fillStyle = '#2c6a50'; c.fillRect(0, 0, W, W); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.05)`; c.fillRect(Math.random() * W, Math.random() * W, 2, 2); }
        c.strokeStyle = 'rgba(10,30,20,.45)'; c.lineWidth = 3; c.strokeRect(W * .12, W * .12, W * .76, W * .76); }), roughness: .95 });
      const g = boardChunk(3, 3.6, felt, M({ map: softWood('icris', '#8a5430', '#4a2a14'), roughness: .4 }));
      const S = X.shanghai, y0 = .5;
      // the riichi stick: an ivory bar with one red dot in the middle
      const stick = new T.Group(); stick.add(rbox(2.5, .09, .24, .045, gloss(0xf3efe4)));
      const dot = mesh(new T.CircleGeometry(.075, 24), C(0xd8283c, { roughness: .3 })); dot.rotation.x = -Math.PI / 2; dot.position.y = .092; stick.add(dot);
      g.add(at(stick, -.1, y0 + .05, 1.15, 0, .12, 0));
      if (!S) return g;
      const tile = (f, s, rx, ry) => { const im = S.tiles(1, 'lapis'); im.userData.setFace(0, f); im.setMatrixAt(0, new T.Matrix4()); im.setColorAt(0, new T.Color(.82, .82, .82)); im.castShadow = true;
        const inner = new T.Group(); inner.add(im); inner.rotation.x = rx || 0;
        const outer = new T.Group(); outer.add(inner); outer.rotation.y = ry == null ? -Math.PI / 4 : ry; outer.scale.setScalar(s); return outer; };
      // three tiles of the hand standing in a row along the far rail, faces toward the viewer (三四五筒)
      const sh = S.TH * .72 / 2;
      [11, 12, 13].forEach((f, i) => g.add(at(tile(f, .72, 1.3), -1.3 + i * .58, y0 + sh + .22, -1.22)));
      // the big red five (五萬) hopping in, leaning toward the viewer
      const big = tile(4, 1.35, .58); big.position.set(.15, y0 + .75, .25); g.add(HERO(big));
      const dotM = gloss(0xf1c879);
      [[.55, .95, .2], [.78, .78, .02]].forEach(([x, y, z]) => { const d = ball(.07, dotM); d.position.set(x, y0 + y, z); g.add(d); });
      return g;
    },
    gbmj() {   // 国標麻将 (card/gbmj/, 2026-11-29): a corner of the crimson-felt table — three tiles of the hand standing along the far rail
      // (jade backs, as at the game's table), and the big 發 hopping in: the green dragon, China's own mahjong
      const felt = M({ map: X.canvasTex('icgbf', 256, 256, (c, W) => { c.fillStyle = '#5e1a20'; c.fillRect(0, 0, W, W); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '255,220,220' : '40,0,6'},${(Math.random() * .05).toFixed(3)})`; c.fillRect(Math.random() * W, Math.random() * W, 2, 2); }
        c.strokeStyle = 'rgba(40,6,10,.45)'; c.lineWidth = 3; c.strokeRect(W * .12, W * .12, W * .76, W * .76); }), roughness: .95 });
      const g = boardChunk(3, 3.6, felt, M({ map: softWood('icgbs', '#8a5430', '#4a2a14'), roughness: .4 }));
      const S = X.shanghai, y0 = .5;
      if (!S) return g;
      const tile = (f, s, rx, ry) => { const im = S.tiles(1, 'jade'); im.userData.setFace(0, f); im.setMatrixAt(0, new T.Matrix4()); im.setColorAt(0, new T.Color(.82, .82, .82)); im.castShadow = true;
        const inner = new T.Group(); inner.add(im); inner.rotation.x = rx || 0;
        const outer = new T.Group(); outer.add(inner); outer.rotation.y = ry == null ? -Math.PI / 4 : ry; outer.scale.setScalar(s); return outer; };
      const sh = S.TH * .72 / 2;
      [18, 19, 20].forEach((f, i) => g.add(at(tile(f, .72, 1.3), -1.3 + i * .58, y0 + sh + .22, -1.22)));   // (一二三索)
      const big = tile(32, 1.35, .58); big.position.set(.15, y0 + .75, .25); g.add(HERO(big));   // 發
      const dotM = gloss(0xf1c879);
      [[.55, .95, .2], [.78, .78, .02]].forEach(([x, y, z]) => { const d = ball(.07, dotM); d.position.set(x, y0 + y, z); g.add(d); });
      return g;
    },
    shanghai() {   // a corner of a green-felt mahjong table: a little stack of ivory tiles, and a big 中 tile lifting off toward its twin
      const felt = M({ map: X.canvasTex('icshf', 256, 256, (c, W) => { c.fillStyle = '#2f6b55'; c.fillRect(0, 0, W, W); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.05)`; c.fillRect(Math.random() * W, Math.random() * W, 1.5, 1.5); } }), roughness: .95 });
      const g = boardChunk(3, 3.6, felt, M({ map: softWood('icshs', '#8a5430', '#4a2a14'), roughness: .4 }));
      const S = X.shanghai; if (!S) return g;
      // a tile turned to read upright from the corner-on view; tilt: leaning toward the viewer
      const tile = (f, s, tilt) => { const im = S.tiles(1, 'jade'); im.userData.setFace(0, f); im.setMatrixAt(0, new T.Matrix4()); im.setColorAt(0, new T.Color(.8, .8, .8)); im.castShadow = true;
        const inner = new T.Group(); inner.add(im); inner.position.set(0, 0, 0); inner.rotation.x = tilt || 0;
        const outer = new T.Group(); outer.add(inner); outer.rotation.y = -Math.PI / 4; outer.scale.setScalar(s); return outer; };
      const y0 = .5, h = S.TH * .82;
      g.add(at(tile(9, .82), -.95, y0, -.25));      // 一筒
      g.add(at(tile(26, .82), -.2, y0, -1.0));      // 九索
      g.add(at(tile(27, .82), -.55, y0 + h, -.6)); // 東, on the two
      g.add(at(tile(33, .82), .95, y0, .2));        // the lying 中
      const big = tile(33, 1.45, .62); big.position.set(-.15, y0 + .55, .95); g.add(HERO(big));   // the 中 lifting
      const dotM = gloss(0xf1c879);
      [[.4, .9, .55], [.62, .72, .36]].forEach(([x, y, z]) => { const d = ball(.07, dotM); d.position.set(x, y0 + y, z); g.add(d); });
      return g;
    },
    tafl() {   // a corner of the hnefatafl board: the king steps onto the knotted corner square, attackers too late
      const top = M({ map: X.canvasTex('ictf', 512, 512, (c, W) => {
        c.drawImage(X.wood('ictfw', '#d4a66a', '#8a5e34').image, 0, 0, W, W); const s = W / 3;
        c.fillStyle = 'rgba(70,36,14,.55)'; c.fillRect(2 * s + 8, 8, s - 16, s - 16);
        c.strokeStyle = 'rgba(244,214,160,.95)'; c.lineWidth = 12; c.lineCap = 'round'; const cx = 2.5 * s, cy = .5 * s, r = s * .3;
        c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); c.beginPath(); c.arc(cx, cy, r * .42, 0, 7); c.stroke();
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; c.beginPath(); c.moveTo(cx + Math.cos(a) * r * .42, cy + Math.sin(a) * r * .42); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.stroke(); }
        c.strokeStyle = '#3a200c'; c.lineWidth = 10; for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, W); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(W, i * s); c.stroke(); }
      }), roughness: .5 });
      const g = boardChunk(3, 3.6, top, M({ map: X.wood('ictfs', '#5a3a22', '#2a180c') }));
      const S = 3.3 / 3, p = i => -1.65 + S * (i + .5);
      g.add(at(taflPiece(0x3a2418, .68), p(0), .5, p(0))); g.add(at(taflPiece(0x3a2418, .68), p(1), .5, p(2)));
      g.add(at(taflPiece(0xf2e6cc, .68), p(0), .5, p(2)));
      g.add(at(taflPiece(0xf2e6cc, 1.25, true), p(2) - .15, 1.05, p(0) + .25, -.2, 0, -.22));   // the king, arriving
      return g;
    },
    xiangqi() {
      // a corner of the board (lines on the points) with two small pieces; the big red general (帥) hops in
      const g = boardChunk(3, 3.6, gridMat('xq', '#f0c77e', '#3d220c', 3, { points: true, lw: 9 }), M({ map: X.wood('icxq', '#c98f4b', '#8a5626') }));
      const q = k => -1.033 + 1.033 * k, tw = -Math.PI / 4;
      g.add(at(xqPiece('卒', false, .62, tw), q(2), .5, q(1)));
      g.add(at(xqPiece('馬', false, .62, tw), q(0), .5, q(0)));
      g.add(at(xqPiece('兵', true, .62, tw), q(0), .5, q(2)));
      g.add(at(xqPiece('帥', true, 1.25, tw), -.1, 1.9, -.25, .42, 0, -.25));
      return g;
    },
    janggi() {
      // a corner of the pale janggi board with a palace diagonal and two small pieces; the big green general (楚) hops in
      const g = boardChunk(3, 3.6, M({ map: X.canvasTex('icg-jg', 512, 512, (c, W) => { c.fillStyle = '#efd49e'; c.fillRect(0, 0, W, W); c.strokeStyle = '#2a1a0c'; c.lineWidth = 9; c.lineCap = 'round'; const pad = W / 6, st = (W - 2 * pad) / 2;
        for (let i = 0; i < 3; i++) { const p = pad + i * st; c.beginPath(); c.moveTo(p, pad); c.lineTo(p, W - pad); c.stroke(); c.beginPath(); c.moveTo(pad, p); c.lineTo(W - pad, p); c.stroke(); }
        c.lineWidth = 7; c.beginPath(); c.moveTo(pad, pad); c.lineTo(W - pad, W - pad); c.moveTo(W - pad, pad); c.lineTo(pad, W - pad); c.stroke(); }), roughness: .5 }), M({ map: X.wood('icjg', '#e0b877', '#a87a42') }));
      const q = k => -1.033 + 1.033 * k, tw = -Math.PI / 4;
      g.add(at(jgPiece('兵', true, .62, tw), q(2), .5, q(1)));
      g.add(at(jgPiece('馬', true, .62, tw), q(0), .5, q(0)));
      g.add(at(jgPiece('卒', false, .62, tw), q(0), .5, q(2)));
      g.add(at(jgPiece('楚', false, 1.25, tw), -.1, 1.9, -.25, .42, 0, -.25));
      return g;
    },
    sudoku() {
      const g = new T.Group(), cols = ['#ffffff', '#ffffff', '#fff3c4', '#ffffff', '#ffd6e8', '#ffffff', '#d8f0ff', '#ffffff', '#ffffff'], nums = [5, 3, '', 6, '', 9, '', 1, 8];
      for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * 1.1, z = ((i / 3 | 0) - 1) * 1.1; g.add(at(nums[i] ? numTile(nums[i], 1, cols[i]) : rbox(1, .5, 1, .18, C(parseInt(cols[i].slice(1), 16))), x, 0, z)); }
      g.add(at(numTile(7, 1.15, '#ff7fbe', '#ffffff'), .35, 1.55, -.2, .35, .3, -.2));
      const pen = grp(at(mesh(new T.CylinderGeometry(.13, .13, 2.4, 20), gloss(0xffc928)), 0, 0, 0), at(mesh(new T.ConeGeometry(.13, .35, 20), C(0xf2d2a0)), 0, -1.37, 0), at(mesh(new T.CylinderGeometry(.14, .14, .3, 20), C(0xff7fbe)), 0, 1.3, 0));
      g.add(at(pen, 1.6, .8, 1.1, .2, 0, .9));
      return g;
    },
    mathcross() {   // さんすうクロス (2026-12-01): a 3×3 patch of the grid — cream number tiles and indigo operator tiles ("3 + 4" across,
      // "3 × 2" down), the empty crossing cell, the answer "7" floating up in red pencil colour, and a yellow pencil
      const g = new T.Group(), IN = '#5b6abf', CR = '#fbf3df';
      const cells = [['3', CR], ['+', IN], ['4', CR], ['×', IN], null, ['−', IN], ['2', CR], null, ['1', CR]];
      for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * 1.1, z = ((i / 3 | 0) - 1) * 1.1, c = cells[i];
        g.add(at(c ? numTile(c[0], 1, c[1], c[1] === IN ? '#ffffff' : '#2b3044') : rbox(1, .42, 1, .18, C(0xefe5cf)), x, 0, z)); }
      g.add(at(numTile(7, 1.15, '#e0603f', '#ffffff'), .5, 1.55, -.25, .35, .3, -.2));
      const pen = grp(at(mesh(new T.CylinderGeometry(.13, .13, 2.4, 6), gloss(0xf2b630)), 0, 0, 0), at(mesh(new T.ConeGeometry(.13, .35, 6), C(0xe8c48e)), 0, -1.37, 0), at(mesh(new T.CylinderGeometry(.14, .14, .22, 20), gloss(0xc9ccd4)), 0, 1.24, 0), at(mesh(new T.CylinderGeometry(.13, .13, .26, 20), C(0xf08aa0)), 0, 1.45, 0));
      g.add(at(pen, 1.6, .8, 1.1, .2, 0, .9));
      return g;
    },
    sumcross() {   // サムクロス (2026-12-11): a 3×3 corner of the grid — slate clue blocks cut by the diagonal (down sums 3 and 8 on top,
      // across sums 4 and 7 on the left), cream cells with the digits in red pencil (1 3 / 2), the last cell empty and its 5 floating up
      const g = new T.Group(), SL = '#34405a', CR = '#fbf3df';
      const clue = (a, d) => {   // a = across sum (upper right), d = down sum (lower left)
        const tex = X.canvasTex('ic-smx' + a + '-' + d, 256, 256, (c, W) => {
          c.fillStyle = SL; c.fillRect(0, 0, W, W); c.strokeStyle = 'rgba(251,243,223,.85)'; c.lineWidth = 10; c.lineCap = 'round';
          c.beginPath(); c.moveTo(22, 22); c.lineTo(W - 22, W - 22); c.stroke();
          c.fillStyle = CR; c.font = '700 150px Fredoka, "Arial Rounded MT Bold", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          if (a) c.fillText(String(a), W * .71, W * .29 + 8); if (d) c.fillText(String(d), W * .29, W * .71 + 8); });
        const top = mesh(new T.PlaneGeometry(.8, .8), M({ map: tex, roughness: .5 })); top.rotation.x = -Math.PI / 2; top.position.y = .505;
        return grp(rbox(1, .5, 1, .18, C(parseInt(SL.slice(1), 16), { roughness: .45 })), top);
      };
      const cells = [clue(0, 0), clue(0, 3), clue(0, 8), clue(4, 0), numTile(1, 1, CR, '#c8462f'), numTile(3, 1, CR, '#c8462f'), clue(7, 0), numTile(2, 1, CR, '#c8462f'), rbox(1, .42, 1, .18, C(0xefe5cf))];
      cells.forEach((o, i) => g.add(at(o, (i % 3 - 1) * 1.1, 0, ((i / 3 | 0) - 1) * 1.1)));
      g.add(HERO(at(numTile(5, 1.15, '#d0543d', '#ffffff'), 1.1, 1.5, .85, .35, .3, -.2)));
      return g;
    },
    speedsudoku() {
      const g = new T.Group(), cols = ['#ffffff', '#ffe2cc', '#ffffff', '#fff3c4'], nums = [1, '', 3, 2];
      for (let i = 0; i < 4; i++) { const x = (i % 2 - .5) * 1.15, z = ((i / 2 | 0) - .5) * 1.15; g.add(at(nums[i] ? numTile(nums[i], 1.05, cols[i]) : rbox(1.05, .5, 1.05, .18, C(parseInt(cols[i].slice(1), 16))), x, 0, z)); }
      g.add(HERO(at(numTile(4, 1.15, '#ff7a3d', '#ffffff'), -.25, 1.6, -.1, .35, .3, -.2)));
      const sh = new T.Shape(); [[.35, 1.25], [-.5, -.05], [-.02, -.05], [-.3, -1.25], [.55, .18], [.07, .18]].forEach(([x, y], k) => (k ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
      const bolt = mesh(new T.ExtrudeGeometry(sh, { depth: .28, bevelEnabled: true, bevelThickness: .08, bevelSize: .07, bevelSegments: 4 }), gloss(0xffcd3c));
      g.add(HERO(at(bolt, 1.35, 1.25, .7, 0, -.5, -.15), 2));
      return g;
    },
    samegame() {   // a 3×3 patch of patterned mid-century blocks; an orange pair pops up
      const g0 = new T.Group();
      const COL = ['#e8b83a', '#2e6f8e', '#d9622b', '#7a8b3a', '#d98c7a'];
      const blk = k => {
        const tex = X.canvasTex('ic-sg' + k, 256, 256, (c, W) => {
          c.fillStyle = COL[k]; c.fillRect(0, 0, W, W); c.fillStyle = c.strokeStyle = 'rgba(242,234,219,.9)'; c.lineWidth = 20; const m = W / 2;
          if (k === 0) { c.beginPath(); c.arc(m, m, 52, 0, 7); c.fill(); }
          else if (k === 1) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(48, 68 + i * 60); c.lineTo(208, 68 + i * 60); c.stroke(); }
          else if (k === 2) { c.beginPath(); c.moveTo(m, 56); c.lineTo(200, 192); c.lineTo(56, 192); c.closePath(); c.fill(); }
          else if (k === 3) { c.beginPath(); c.moveTo(m, 52); c.lineTo(204, m); c.lineTo(m, 204); c.lineTo(52, m); c.closePath(); c.fill(); }
          else { c.beginPath(); c.arc(m, m, 66, 0, 7); c.stroke(); c.beginPath(); c.arc(m, m, 24, 0, 7); c.fill(); }
        });
        const b = rbox(1, .6, 1, .18, C(parseInt(COL[k].slice(1), 16), { roughness: .35 }));
        const top = mesh(new T.PlaneGeometry(.8, .8), M({ map: tex, roughness: .45 })); top.rotation.x = -Math.PI / 2; top.position.y = .605;
        return grp(b, top);
      };
      const B = [0, 1, 1, 3, -1, 1, 3, 4, 0];
      for (let i = 0; i < 9; i++) { if (B[i] < 0) continue; const x = (i % 3 - 1) * 1.12, z = ((i / 3 | 0) - 1) * 1.12; g0.add(at(blk(B[i]), x, 0, z)); }
      g0.add(at(blk(2), -.15, 1.55, -.05, .4, .35, -.25));
      const b2 = blk(2); b2.scale.setScalar(.75); g0.add(at(b2, .95, 2.35, -.5, -.5, .6, .4));
      return g0;
    },
    solitaire() {   // chunky toy playing cards on green baize (2026-12-09: stood up): the Ace of spades standing — the first card home —,
      // the stock of red-backed cards at the left and a tableau column (K♥ Q♣) cascading toward the front
      const g0 = new T.Group();
      const backTex = X.canvasTex('ic-solb', 256, 352, (c, W, H) => { c.fillStyle = '#a51e2f'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 5; for (let i = -H; i < W + H; i += 22) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + H, H); c.stroke(); c.beginPath(); c.moveTo(i + H, 0); c.lineTo(i, H); c.stroke(); } c.strokeStyle = '#fbf3e2'; c.lineWidth = 14; c.strokeRect(14, 14, W - 28, H - 28); });
      for (let i = 0; i < 4; i++) g0.add(at(pcCard(backTex, .13), -1.35 + (i % 2 ? .04 : -.03), i * .13, -.45 + (i === 2 ? .04 : 0), 0, .35 + .05 * (i - 1.5), 0));
      [['kh', 'K', 1], ['qc', 'Q', 3]].forEach(([k, r, su], i) => g0.add(at(pcCard(pcFace(k, r, su), .13), .95 - i * 1.0, i * .13, .05 + i * 1.0, 0, -Math.PI / 4, 0)));
      const ace = pcStand(pcCard(pcFace('as', 'A', 0), .14), .3, -.04, 1.12); ace.position.set(.1, 0, -1.25); g0.add(ace);
      return g0;
    },
    baccarat() {   // a wine-red baccarat felt with ivory printed arcs: a natural 9 — the 9 of hearts standing up (2026-12-09), the king of spades
      // lying in front of it — and gold / red / black chip stacks
      const g0 = new T.Group();
      const feltTex = X.canvasTex('ic-bcf', 512, 512, (c, W) => {
        const r = 40; c.beginPath(); c.moveTo(r, 0); c.arcTo(W, 0, W, W, r); c.arcTo(W, W, 0, W, r); c.arcTo(0, W, 0, 0, r); c.arcTo(0, 0, W, 0, r); c.closePath();
        const gr = c.createRadialGradient(W * .5, W * .4, 20, W * .5, W * .5, W * .75); gr.addColorStop(0, '#8a2a3c'); gr.addColorStop(1, '#3d0f1a'); c.fillStyle = gr; c.fill();
        c.strokeStyle = '#efe3cf'; c.lineWidth = 5; c.save(); c.translate(14, 14); c.scale((W - 28) / W, (W - 28) / W); c.stroke(); c.restore();
        c.strokeStyle = '#f3e8d6'; c.lineWidth = 10; [360, 410, 460].forEach(rr => { c.beginPath(); c.arc(0, W, rr, -.5 * Math.PI, 0); c.stroke(); });
      });
      const top = mesh(new T.PlaneGeometry(3.86, 3.86), M({ map: feltTex, transparent: true, roughness: .85 })); top.rotation.x = -Math.PI / 2; top.position.y = .006; top.receiveShadow = true; g0.add(top);
      pcStack(g0, 5, 1.3, .45, 'bcg', '#d4ad55', '#fff4d6', '#f7efd9', 0xd4ad55, true);
      pcStack(g0, 3, .55, 1.3, 'bcr', '#a3182c', '#f3e3b8', '#f6f1e4', 0xa3182c);
      pcStack(g0, 2, -1.1, -1.1, 'bck', '#1c1d22', '#d4ad55', '#f6f1e4', 0x1c1d22);
      const nine = pcStand(pcCard(pcFace('9h', '9', 1, { rim: '#c9a44c' }), .14), .3, .02, 1.14); nine.position.set(.3, 0, -.4); g0.add(nine);
      g0.add(at(pcCard(pcFace('ks', 'K', 0, { rim: '#c9a44c' }), .14), -.85, 0, .7, 0, .55, 0));
      return g0;
    },
    bridge() {   // コントラクトブリッジ (card/bridge/, 2026-12-04): a plum-purple felt (the game's table colour) with a gold border and the four
      // compass seats N / E / S / W printed at the edges; the four aces fanned out (♣ ♦ ♥ ♠ — the four suits of the auction), and a gold
      // contract token printed 4♠ (the commonest game contract) on the felt.
      const g0 = new T.Group();
      const feltTex = X.canvasTex('ic-brf', 512, 512, (c, W) => {
        const r = 40; c.beginPath(); c.moveTo(r, 0); c.arcTo(W, 0, W, W, r); c.arcTo(W, W, 0, W, r); c.arcTo(0, W, 0, 0, r); c.arcTo(0, 0, W, 0, r); c.closePath();
        const gr = c.createRadialGradient(W * .5, W * .4, 20, W * .5, W * .5, W * .75); gr.addColorStop(0, '#7a52b4'); gr.addColorStop(1, '#2a1550'); c.fillStyle = gr; c.fill();
        c.strokeStyle = '#e3bf6a'; c.lineWidth = 6; c.save(); c.translate(16, 16); c.scale((W - 32) / W, (W - 32) / W); c.stroke(); c.restore();
        c.fillStyle = 'rgba(243,226,180,.55)'; c.font = 'bold 40px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        [['N', W / 2, 46], ['S', W / 2, W - 46], ['W', 46, W / 2], ['E', W - 46, W / 2]].forEach(([s, x, y]) => c.fillText(s, x, y));
      });
      const top = mesh(new T.PlaneGeometry(3.86, 3.86), M({ map: feltTex, transparent: true, roughness: .85 })); top.rotation.x = -Math.PI / 2; top.position.y = .006; top.receiveShadow = true; g0.add(top);
      // the four aces held up as a fanned hand: clubs, diamonds, hearts, spades (the order of the suits in the auction) (2026-12-09: stood up)
      const hand = pcStand(pcFan([[3, 'c'], [2, 'd'], [1, 'h'], [0, 's']].map(([su, k]) => pcCard(pcFace('a' + k, 'A', su), .12)), .36, .125, .42), .3, .02, 1.14);
      hand.position.set(.35, 0, -.35); g0.add(hand);
      // the contract token: a gold puck printed 4♠
      const coin = puck(.66, .2, C(0xd9a441, { roughness: .28, metalness: .55 }), .3); g0.add(HERO(at(coin, -.55, 0, 1.25)));
      const ctTex = X.canvasTex('ic-brct', 256, 256, (c, W) => { c.fillStyle = '#3a2008'; c.font = 'bold 120px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('4♠', W / 2, W / 2 + 6); });
      const cf = mesh(new T.CircleGeometry(.6, 40), M({ map: ctTex, transparent: true, roughness: .35 })); g0.add(HERO(at(cf, -.55, .205, 1.25, -Math.PI / 2, 0, -Math.PI / 4), 2));
      return g0;
    },
    guandan() {   // a cinnabar (China red) felt with a gold border: a bomb (four 5s fanned out), the big joker on top and a gold ★ token (the wild card)
      const g0 = new T.Group();
      const feltTex = X.canvasTex('ic-gdf', 512, 512, (c, W) => {
        const r = 40; c.beginPath(); c.moveTo(r, 0); c.arcTo(W, 0, W, W, r); c.arcTo(W, W, 0, W, r); c.arcTo(0, W, 0, 0, r); c.arcTo(0, 0, W, 0, r); c.closePath();
        const gr = c.createRadialGradient(W * .5, W * .4, 20, W * .5, W * .5, W * .75); gr.addColorStop(0, '#c83a36'); gr.addColorStop(1, '#5c0d17'); c.fillStyle = gr; c.fill();
        c.strokeStyle = '#e3bf6a'; c.lineWidth = 6; c.save(); c.translate(16, 16); c.scale((W - 32) / W, (W - 32) / W); c.stroke(); c.restore();
        c.strokeStyle = 'rgba(227,191,106,.45)'; c.lineWidth = 3; c.save(); c.translate(30, 30); c.scale((W - 60) / W, (W - 60) / W); c.stroke(); c.restore();
      });
      const top = mesh(new T.PlaneGeometry(3.86, 3.86), M({ map: feltTex, transparent: true, roughness: .85 })); top.rotation.x = -Math.PI / 2; top.position.y = .006; top.receiveShadow = true; g0.add(top);
      const jokerTex = X.canvasTex('ic-gdj', 256, 352, (c, W, H) => {   // the site's own joker: a red jester's star, JOKER down the side
        c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, W, H);
        c.fillStyle = '#c8243a'; c.font = 'bold 46px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'top';
        'JOKER'.split('').forEach((ch, i) => c.fillText(ch, 34, 16 + i * 46));
        const st = (x, y, R, rr, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? rr : R; c.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } c.closePath(); c.fill(); };
        st(W * .6, H * .52, 88, 38, '#c8243a'); st(W * .6, H * .52, 50, 22, '#e3bf6a');
      });
      // the bomb: four 5s held up as a fanned hand, the big joker standing behind it (2026-12-09: stood up)
      const jk = pcStand(pcCard(jokerTex, .12), .28, -.2, 1.08); jk.position.set(-.55, 0, -.85); g0.add(HERO(jk));
      const bomb = pcStand(pcFan([0, 1, 3, 2].map(su => pcCard(pcFace('5' + 'shcd'[su], '5', su), .12)), .3, .125, .42), .32, .08, 1.08);
      bomb.position.set(.2, 0, .4); g0.add(bomb);
      // the wild card's ★ token (black lacquer with a gold star)
      const coin = puck(.62, .18, C(0x1c1d22, { roughness: .3 }), .3); g0.add(at(coin, -1.0, 0, .95));   // black lacquer on the red felt
      const starTex = X.canvasTex('ic-gds', 256, 256, (c, W) => { c.fillStyle = '#f2d283'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 46 : 104; c.lineTo(W / 2 + q * Math.cos(a), W / 2 + q * Math.sin(a)); } c.closePath(); c.fill(); });
      const sf = mesh(new T.CircleGeometry(.6, 40), M({ map: starTex, transparent: true, roughness: .3, metalness: .5 })); g0.add(at(sf, -1.0, .185, .95, -Math.PI / 2, 0, .3));
      return g0;
    },
    hanafuda() {   // 花札 (card/hanafuda/, 2026-11-28): on an indigo-dyed cloth (the game's table colour) two chunky cards stand leaning back toward
      // the viewer — 芒に月 (the full moon over the pampas hill) in front, 桜に幕 (cherry blossom and the curtain) behind it — 松に赤短 (the red
      // ribbon on the pine) lies in front, and a squat stack of black-backed cards sits at the back. The faces are drawn here as simple shapes
      // (not the game's card art); the thick black edge is the backing paper folded over the face.
      const g0 = new T.Group();
      const clothTex = X.canvasTex('ic-hfcl', 512, 512, (c, W) => {
        const r = 40; c.beginPath(); c.moveTo(r, 0); c.arcTo(W, 0, W, W, r); c.arcTo(W, W, 0, W, r); c.arcTo(0, W, 0, 0, r); c.arcTo(0, 0, W, 0, r); c.closePath();
        const gr = c.createRadialGradient(W * .5, W * .4, 20, W * .5, W * .5, W * .75); gr.addColorStop(0, '#24607c'); gr.addColorStop(1, '#0f2f40'); c.fillStyle = gr; c.fill();
        c.save(); c.clip(); c.globalAlpha = .07; c.strokeStyle = '#cfe3ee'; c.lineWidth = 1;   // the weave
        for (let i = 0; i < W; i += 6) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, W); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(W, i); c.stroke(); }
        c.restore();
        c.strokeStyle = 'rgba(205,226,236,.35)'; c.lineWidth = 4; c.save(); c.translate(22, 22); c.scale((W - 44) / W, (W - 44) / W); c.stroke(); c.restore();
      });
      const top = mesh(new T.PlaneGeometry(3.86, 3.86), M({ map: clothTex, transparent: true, roughness: .9 })); top.rotation.x = -Math.PI / 2; top.position.y = .006; top.receiveShadow = true; g0.add(top);
      const INK = '#1c1b20', RED = '#d23a2c', PAPER = '#f3e9d0';
      const face = (k, draw) => X.canvasTex('ic-hff' + k, 400, 662, (c, W, H) => {
        c.fillStyle = INK; c.fillRect(0, 0, W, H); c.fillStyle = PAPER; c.fillRect(22, 22, W - 44, H - 44);
        c.save(); c.beginPath(); c.rect(22, 22, W - 44, H - 44); c.clip(); draw(c, W, H); c.restore();
      });
      const blade = (c, x, y, len, a, w) => { c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x + Math.cos(a) * len * .5, y - Math.sin(a) * len * .6, x + Math.cos(a) * len, y - Math.sin(a) * len); c.quadraticCurveTo(x + Math.cos(a) * len * .5 + w, y - Math.sin(a) * len * .5, x + w, y); c.fill(); };
      // 芒に月: a red sky, the big white full moon, the black pampas hill with its blades
      const moonTex = face('m', (c, W, H) => {
        c.fillStyle = RED; c.fillRect(0, 0, W, H * .66);
        c.fillStyle = '#fbf6e8'; c.beginPath(); c.arc(W * .5, H * .3, 120, 0, 7); c.fill();
        c.fillStyle = INK; c.beginPath(); c.moveTo(0, H * .62); c.quadraticCurveTo(W * .5, H * .4, W, H * .62); c.lineTo(W, H); c.lineTo(0, H); c.fill();
        for (let i = 0; i < 9; i++) blade(c, 40 + i * 40, H * .56 + Math.abs(i - 4) * 9, 70 + (i % 3) * 22, Math.PI / 2 + (i - 4) * .16, 6);
        c.strokeStyle = '#4a4850'; c.lineWidth = 5; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(40, H * (.72 + i * .065)); c.quadraticCurveTo(W * .5, H * (.64 + i * .065), W - 40, H * (.72 + i * .065)); c.stroke(); }
      });
      // 桜に幕: pink blossoms on dark branches above, the red-and-white striped curtain below
      const sakuraTex = face('s', (c, W, H) => {
        c.strokeStyle = INK; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(20, 230); c.quadraticCurveTo(150, 150, 380, 120); c.stroke(); c.beginPath(); c.moveTo(150, 170); c.lineTo(110, 60); c.stroke();
        const bl = (x, y, r) => { c.fillStyle = '#ef9bb4'; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - Math.PI / 2; c.beginPath(); c.ellipse(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .5, r * .42, a, 0, 7); c.fill(); } c.fillStyle = '#c23a55'; c.beginPath(); c.arc(x, y, r * .22, 0, 7); c.fill(); };
        [[80, 90, 46], [190, 70, 44], [300, 100, 48], [120, 200, 40], [250, 190, 44], [345, 220, 36], [60, 270, 34]].forEach(b => bl(...b));
        c.fillStyle = INK; c.fillRect(0, 330, W, 30);
        for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fbf6e8' : RED; c.beginPath(); c.moveTo(22 + i * 60, 360); c.lineTo(22 + (i + 1) * 60, 360); c.lineTo(22 + (i + 1) * 60 + (i % 2 ? 6 : -4), H); c.lineTo(22 + i * 60 + (i % 2 ? -4 : 6), H); c.fill(); }
        c.fillStyle = INK; c.beginPath(); c.arc(W * .5, 470, 44, 0, 7); c.fill(); c.fillStyle = '#fbf6e8'; c.beginPath(); c.arc(W * .5, 470, 26, 0, 7); c.fill();
      });
      // 松に赤短: the black pine with its needle fans, the red ribbon slanting across with brush strokes on it
      const pineTex = face('p', (c, W, H) => {
        c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 18; c.lineCap = 'round';
        c.beginPath(); c.moveTo(60, H); c.quadraticCurveTo(120, 450, 90, 300); c.stroke();
        const fan = (x, y, r) => { for (let i = 0; i < 15; i++) { const a = Math.PI + i * Math.PI / 14; c.lineWidth = 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); } };
        fan(110, 330, 90); fan(260, 420, 100); fan(150, 560, 90); fan(320, 600, 70);
        c.save(); c.translate(W * .52, H * .4); c.rotate(-.22);
        c.fillStyle = RED; c.fillRect(-66, -230, 132, 440);
        c.strokeStyle = INK; c.lineWidth = 9; [[-150, -95], [-60, 0], [30, 95], [120, 170]].forEach(([y0, y1]) => { c.beginPath(); c.moveTo(-14, y0); c.quadraticCurveTo(22, (y0 + y1) / 2 - 10, -8, (y0 + y1) / 2); c.quadraticCurveTo(-26, (y0 + y1) / 2 + 20, 12, y1); c.stroke(); });
        c.restore();
      });
      const backTex = X.canvasTex('ic-hfb', 320, 530, (c, W, H) => {
        c.fillStyle = '#1a1512'; c.fillRect(0, 0, W, H);
        let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 5200; i++) { const v = 60 + rnd() * 70; c.fillStyle = `rgba(${v + 14},${v + 4},${v - 6},${.25 + rnd() * .45})`; const r = .8 + rnd() * 2.2; c.fillRect(rnd() * W, rnd() * H, r, r); }
      });
      const edge = C(0x1b1a1f, { roughness: .55 });
      const CW = 1.3, CL = 2.15;
      // a chunky card lying flat: the face up, the top of the picture toward -z
      const card = (mt, h) => { const b = rbox(CW, h, CL, .1, edge); const f = mesh(new T.PlaneGeometry(CW - .06, CL - .06), mt); f.rotation.x = -Math.PI / 2; f.position.y = h + .004; return grp(b, f); };
      // a card standing up, leaning back by `lean`, turned to face the corner-on camera
      const stand = (mt, h, lean, s, ry) => {
        const inner = card(mt, h); inner.position.set(0, -h / 2, 0);
        const tilt = new T.Group(); tilt.add(inner); tilt.rotation.x = Math.PI / 2 - lean;
        const outer = new T.Group(); outer.add(tilt); outer.rotation.y = -Math.PI / 4 + (ry || 0); outer.scale.setScalar(s || 1);
        outer.userData.up = CL / 2 * Math.cos(lean) * (s || 1); return outer; };
      const backM = M({ map: backTex, roughness: .8 });
      // the stack of backs at the far corner
      for (let i = 0; i < 4; i++) g0.add(at(card(backM, .13), 1.0 + (i % 2 ? .04 : -.03), i * .13, -1.05 + (i === 2 ? .04 : 0), 0, .7 + .06 * (i - 1.5), 0));
      // 松に赤短 lying in front
      g0.add(at(card(M({ map: pineTex, roughness: .45 }), .2), -.75, 0, .95, 0, -.55, 0));
      // 桜に幕 standing behind, the moon card standing big in front of it
      const sk = stand(M({ map: sakuraTex, roughness: .45 }), .22, .3, .92, .22); sk.position.set(-.45, sk.userData.up + .02, -.6); g0.add(sk);
      const mo = stand(M({ map: moonTex, roughness: .45 }), .24, .38, 1.1, -.05); mo.position.set(.45, mo.userData.up + .02, .15); g0.add(HERO(mo));
      return g0;
    },
    blackjack() {   // a deep-teal blackjack felt: ivory printed arcs and a gold betting circle; a blackjack (A♠ + K♥) standing up (2026-12-09),
      // the bet (a black stack) in the gold circle and a gold / green stack at the side
      const g0 = new T.Group();
      const feltTex = X.canvasTex('ic-bjf', 512, 512, (c, W) => {
        const r = 40; c.beginPath(); c.moveTo(r, 0); c.arcTo(W, 0, W, W, r); c.arcTo(W, W, 0, W, r); c.arcTo(0, W, 0, 0, r); c.arcTo(0, 0, W, 0, r); c.closePath();
        const gr = c.createRadialGradient(W * .5, W * .4, 20, W * .5, W * .5, W * .75); gr.addColorStop(0, '#1f7a72'); gr.addColorStop(1, '#0b3a3a'); c.fillStyle = gr; c.fill();
        c.strokeStyle = '#efe3cf'; c.lineWidth = 5; c.save(); c.translate(14, 14); c.scale((W - 28) / W, (W - 28) / W); c.stroke(); c.restore();
        // the printed arcs of the table (BLACKJACK PAYS 3 TO 2 / INSURANCE)
        c.strokeStyle = 'rgba(243,232,214,.85)'; c.lineWidth = 9; c.beginPath(); c.arc(W / 2, -W * .55, W * 1.02, .32 * Math.PI, .68 * Math.PI); c.stroke();
        c.lineWidth = 26; c.strokeStyle = 'rgba(243,232,214,.22)'; c.beginPath(); c.arc(W / 2, -W * .55, W * 1.12, .34 * Math.PI, .66 * Math.PI); c.stroke();
        // gold betting circle
        c.strokeStyle = '#e0aa48'; c.lineWidth = 8; c.beginPath(); c.arc(W * .72, W * .76, 74, 0, 7); c.stroke();
      });
      const top = mesh(new T.PlaneGeometry(3.86, 3.86), M({ map: feltTex, transparent: true, roughness: .85 })); top.rotation.x = -Math.PI / 2; top.position.y = .006; top.receiveShadow = true; g0.add(top);
      pcStack(g0, 4, .85, 1.0, 'bjk', '#23262e', '#e8c66e', '#f1ede2', 0x23262e);   // the bet, in the gold circle
      pcStack(g0, 3, -1.5, .0, 'bjy', '#d9a93a', '#2a1f08', '#fbf3dc', 0xd9a93a, true);
      pcStack(g0, 2, -.75, 1.25, 'bjg', '#1d8b52', '#f7f1e3', '#eef3e6', 0x1d8b52);
      // a blackjack: the king of hearts standing at the back, the ace of spades standing in front of it, to its right (the king's index stays in sight)
      const k = pcStand(pcCard(pcFace('kh', 'K', 1), .14), .3, -.12, 1.06); k.position.set(-.45, 0, -.75); g0.add(k);
      const a = pcStand(pcCard(pcFace('as', 'A', 0), .14), .34, .12, 1.06); a.position.set(.25, 0, .2); g0.add(a);
      return g0;
    },
    hearts() {   // ハーツ (card/hearts/, 2026-12-05): the game's royal-blue felt (#2a5cbc → #0b1f58) with an ivory border; the black lady — the
      // queen of spades, 13 points — standing big and leaning back, a plush red heart standing in front of her, and a fan of hearts
      // (A♥ K♥ 9♥: the point cards nobody wants) lying at the left
      const g0 = new T.Group();
      const feltTex = X.canvasTex('ic-htf', 512, 512, (c, W) => {
        const r = 40; c.beginPath(); c.moveTo(r, 0); c.arcTo(W, 0, W, W, r); c.arcTo(W, W, 0, W, r); c.arcTo(0, W, 0, 0, r); c.arcTo(0, 0, W, 0, r); c.closePath();
        const gr = c.createRadialGradient(W * .5, W * .4, 20, W * .5, W * .5, W * .75); gr.addColorStop(0, '#3a72d4'); gr.addColorStop(1, '#0d2462'); c.fillStyle = gr; c.fill();
        c.save(); c.clip(); let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 9000; i++) { const v = rnd(); c.fillStyle = v < .5 ? `rgba(6,16,48,${.05 + rnd() * .08})` : `rgba(160,190,255,${.03 + rnd() * .05})`; c.fillRect(rnd() * W, rnd() * W, 1 + rnd() * 2, 1 + rnd() * 2); }
        c.globalAlpha = .05; c.strokeStyle = '#dfe8ff'; c.lineWidth = 1; for (let i = 0; i < W; i += 5) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, W); c.stroke(); }
        c.restore();
        c.strokeStyle = 'rgba(240,232,210,.8)'; c.lineWidth = 5; c.save(); c.translate(16, 16); c.scale((W - 32) / W, (W - 32) / W); c.stroke(); c.restore();
      });
      const top = mesh(new T.PlaneGeometry(3.86, 3.86), M({ map: feltTex, transparent: true, roughness: .9 })); top.rotation.x = -Math.PI / 2; top.position.y = .006; top.receiveShadow = true; g0.add(top);
      const RED = '#c4202f', BLK = '#1d1e26';
      const pipHeart = (c, x, y, s) => { c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(0, 30); c.bezierCurveTo(-46, -2, -30, -40, 0, -16); c.bezierCurveTo(30, -40, 46, -2, 0, 30); c.fill(); c.restore(); };
      const faceTex = (k, r, draw) => X.canvasTex('ic-ht' + k, 256, 352, (c, W, H) => {
        c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, W, H);
        const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(150,130,90,.12)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
        draw(c, W, H);
      });
      const idx = (c, r, col, suitFn) => { c.fillStyle = col; c.font = 'bold 92px Georgia, serif'; c.textBaseline = 'top'; c.textAlign = 'center'; c.fillText(r, 46, 12); suitFn(c, 46, 140, 1); };
      const heartFace = (k, r) => faceTex(k, r, (c, W, H) => { idx(c, r, RED, (c2, x, y) => { c2.fillStyle = RED; pipHeart(c2, x, y, .9); }); c.fillStyle = RED; pipHeart(c, W / 2 + 26, H * .62, 2.5); });
      const spade = (c, x, y, s) => { c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(0, -34); c.bezierCurveTo(30, -6, 46, 6, 26, 22); c.bezierCurveTo(14, 30, 4, 24, 2, 18); c.lineTo(10, 38); c.lineTo(-10, 38); c.lineTo(-2, 18); c.bezierCurveTo(-4, 24, -14, 30, -26, 22); c.bezierCurveTo(-46, 6, -30, -6, 0, -34); c.fill(); c.restore(); };
      const qsTex = faceTex('qs', 'Q', (c, W, H) => {
        idx(c, 'Q', BLK, (c2, x, y) => { c2.fillStyle = BLK; spade(c2, x, y, .9); });
        // the black lady: a gold crown over the big spade
        const cx = W / 2 + 26;
        c.fillStyle = '#d9a63a'; c.beginPath(); c.moveTo(cx - 58, 150); c.lineTo(cx - 64, 92); c.lineTo(cx - 30, 120); c.lineTo(cx, 76); c.lineTo(cx + 30, 120); c.lineTo(cx + 64, 92); c.lineTo(cx + 58, 150); c.closePath(); c.fill();
        c.fillStyle = '#b8862a'; c.fillRect(cx - 58, 140, 116, 12);
        c.fillStyle = '#c4202f'; [[-64, 90], [0, 74], [64, 90]].forEach(([dx, y]) => { c.beginPath(); c.arc(cx + dx, y, 9, 0, 7); c.fill(); });
        c.fillStyle = BLK; spade(c, cx, 250, 2.3);
      });
      const edge = C(0xf3ead6, { roughness: .4 });
      const card = (mt, h = .12) => { const b = rbox(1.4, h, 1.96, .12, edge); const f = mesh(new T.PlaneGeometry(1.26, 1.82), mt); f.rotation.x = -Math.PI / 2; f.position.y = h + .004; return grp(b, f); };
      const stand = (mt, h, lean, s, ry) => {
        const inner = card(mt, h); inner.position.set(0, -h / 2, 0);
        const tilt = new T.Group(); tilt.add(inner); tilt.rotation.x = Math.PI / 2 - lean;
        const outer = new T.Group(); outer.add(tilt); outer.rotation.y = -Math.PI / 4 + (ry || 0); outer.scale.setScalar(s || 1);
        outer.userData.up = 1.96 / 2 * Math.cos(lean) * (s || 1); return outer; };
      // the fan of hearts at the left, each a little higher
      [['9h', '9'], ['kh', 'K'], ['ah', 'A']].forEach(([k, r], i) => g0.add(at(card(M({ map: heartFace(k, r), roughness: .35 })), -1.15 + i * .38, i * .12, .3 + i * .05, 0, .5 - i * .28, 0)));
      // the queen of spades standing at the back
      const qs = stand(M({ map: qsTex, roughness: .35 }), .14, .34, 1.18, .05); qs.position.set(.55, qs.userData.up + .02, -.55); g0.add(qs);
      // the plush heart: a fat bevelled heart standing up, turned to the corner-on camera
      const hs = new T.Shape(); hs.moveTo(0, -.62); hs.bezierCurveTo(-.95, .02, -.62, .78, 0, .3); hs.bezierCurveTo(.62, .78, .95, .02, 0, -.62);
      const hg = new T.ExtrudeGeometry(hs, { depth: .16, bevelEnabled: true, bevelThickness: .17, bevelSize: .14, bevelSegments: 8, curveSegments: 28 }); hg.translate(0, 0, -.08); hg.computeVertexNormals();
      const heart = mesh(hg, C(0xd2232f, { roughness: .3, clearcoat: .6, clearcoatRoughness: .25 }));
      const hw = new T.Group(); hw.add(heart); heart.rotation.x = -.12; hw.rotation.y = -Math.PI / 4 + .18; hw.position.set(.95, .78, .9); g0.add(HERO(hw));
      return g0;
    },
    uttt() {   // アルティメット三目並べ (board/uttt/, 2026-12-09 描き直し、ユーザー「アイコンがごちゃっとしてるので、もっと整理した感じに」): the game's school
      // slate in its oak frame, the whole big 3 × 3 chalk grid drawn bold and clean. Only the centre board shows its small grid (lit pale yellow:
      // the board you must play in), with one small × and one small ○; the top-left board is won by a big white ×, the bottom-right by a big
      // pink ○; a fat pink chalk ○ hovers over the empty top-right board, about to land. (No chalk sticks or dust: kept to one idea.)
      let sd = 21; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      // a chalk stroke: a solid core (it must read at 64 px) with a powdery, slightly broken edge
      const chalk = (c, x0, y0, x1, y1, w, col) => {
        c.save(); c.strokeStyle = col; c.lineCap = 'round'; c.globalAlpha = .82; c.lineWidth = w * .72; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.restore();
        const L = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(L / 1.6), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
        for (let i = 0; i <= n; i++) {
          const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
          for (let k = 0; k < w * .5; k++) { const o = (rnd() - .5) * w * 1.05; c.globalAlpha = .25 + rnd() * .45; c.fillStyle = rnd() < .12 ? 'rgba(31,43,38,1)' : col; c.fillRect(x - uy * o, y + ux * o, 1 + rnd() * 2.2, 1 + rnd() * 2.2); }
        }
        c.globalAlpha = 1;
      };
      // (the board is seen corner-on from the isometric camera: arms at −15° and −75° on the slate come out as an upright, square × on screen —
      // a × drawn at 45° there reads as a +, one drawn as a + reads as a flat ×)
      const X2 = (c, x, y, r, w, col) => { r *= 1.25; const a = Math.cos(Math.PI / 12) * r, b = Math.sin(Math.PI / 12) * r;
        chalk(c, x - a, y + b, x + a, y - b, w, col); chalk(c, x - b, y + a, x + b, y - a, w, col); };
      const O2 = (c, x, y, r, w, col) => { const n = 72; for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2 - .5, a1 = (i + 1.15) / n * Math.PI * 2 - .5; chalk(c, x + Math.cos(a0) * r, y + Math.sin(a0) * r, x + Math.cos(a1) * r, y + Math.sin(a1) * r, w, col); } };
      const W0 = '#f2f1ea', PK = '#f0a3b8';
      const top = M({ map: X.canvasTex('icut2', 1024, 1024, (c, W) => {
        // the slate: green-black with a fine grain and a few faint eraser smears
        c.fillStyle = '#1f2b26'; c.fillRect(0, 0, W, W);
        for (let i = 0; i < 22000; i++) { c.fillStyle = rnd() < .5 ? `rgba(0,0,0,${.05 + rnd() * .07})` : `rgba(160,190,175,${.02 + rnd() * .03})`; c.fillRect(rnd() * W, rnd() * W, 1 + rnd() * 2, 1 + rnd() * 2); }
        for (let i = 0; i < 5; i++) { const x = rnd() * W, y = rnd() * W, w = 200 + rnd() * 240; const g = c.createRadialGradient(x, y, 4, x, y, w * .6); g.addColorStop(0, 'rgba(210,225,215,.05)'); g.addColorStop(1, 'rgba(210,225,215,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, w * .6, w * .18, (rnd() - .5) * .6, 0, 7); c.fill(); }
        const m = W * .05, S = (W - 2 * m) / 3, P = k => m + k * S;
        // the centre board lit: a soft pale-yellow wash, like the game's "play here" board
        const hl = c.createRadialGradient(P(1.5), P(1.5), S * .1, P(1.5), P(1.5), S * .72); hl.addColorStop(0, 'rgba(255,226,130,.30)'); hl.addColorStop(1, 'rgba(255,226,130,.12)');
        c.fillStyle = hl; c.fillRect(P(1) + 22, P(1) + 22, S - 44, S - 44);
        // the big grid
        [1, 2].forEach(k => { chalk(c, P(k), P(0) + 10, P(k) + 3, P(3) - 10, 30, W0); chalk(c, P(0) + 10, P(k), P(3) - 10, P(k) - 3, 30, W0); });
        // the centre board's small grid, and one small mark of each
        const o = P(1) + S * .14, s = S * .72, q = s / 3;
        [1, 2].forEach(k => { chalk(c, o + k * q, o, o + k * q, o + s, 12, W0); chalk(c, o, o + k * q, o + s, o + k * q, 12, W0); });
        X2(c, o + q * .5, o + q * .5, q * .26, 15, W0); O2(c, o + q * 1.5, o + q * 1.5, q * .3, 15, PK);
        // the boards already won: a big × top-left, a big ○ bottom-right
        X2(c, P(.5), P(.5), S * .34, 40, W0); O2(c, P(2.5), P(2.5), S * .31, 34, PK);
      }), roughness: .88 });
      const g = boardChunk(3, 3.6, top, M({ map: softWood('icutw2', '#d2a56c', '#946538'), roughness: .5 }));
      // the hovering ○: a fat ring of pink chalk (a dusty matte surface), tipped toward the camera, over the empty top-right board
      const pinkDust = X.canvasTex('icutcp2', 256, 256, (c, W) => { c.fillStyle = '#e98aa6'; c.fillRect(0, 0, W, W); for (let i = 0; i < 4200; i++) { c.fillStyle = rnd() < .5 ? 'rgba(130,40,70,.08)' : 'rgba(255,235,240,.2)'; c.fillRect(rnd() * W, rnd() * W, 1 + rnd() * 2, 1 + rnd() * 2); } });
      const ring = mesh(new T.TorusGeometry(.46, .17, 28, 64), M({ map: pinkDust, roughness: .9 }));
      g.add(HERO(at(ring, .72, 1.72, -.66, -Math.PI / 2 + .6, 0, .3)));
      return g;
    },
    liarsdice() {   // ライアーダイス (card/liarsdice/, 2026-12-05): the game's green baize in a walnut frame; a stitched leather dice cup lies on
      // its side, mouth toward the viewer, and its five bone dice have rolled out in front — three 5s and a 1 (the wild one) and a 3:
      // “four fives” would be true
      const g0 = new T.Group();
      const baize = X.canvasTex('ic-ldbz', 512, 512, (c, W) => {
        const gr = c.createRadialGradient(W * .5, W * .42, 20, W * .5, W * .5, W * .72); gr.addColorStop(0, '#3a7d52'); gr.addColorStop(1, '#173f28'); c.fillStyle = gr; c.fillRect(0, 0, W, W);
        let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 14000; i++) { const v = rnd(); c.fillStyle = v < .5 ? `rgba(8,30,16,${.06 + rnd() * .1})` : `rgba(170,220,180,${.03 + rnd() * .05})`; c.fillRect(rnd() * W, rnd() * W, 1 + rnd() * 1.6, 1 + rnd() * 1.6); }
      });
      const top = mesh(new T.PlaneGeometry(3.3, 3.3), M({ map: baize, roughness: .95, bumpScale: .02 })); top.rotation.x = -Math.PI / 2; top.position.y = .004; top.receiveShadow = true; g0.add(top);
      // leather: brown with a pebbled grain, darker creases, a stitched band near the mouth and the base (v runs base → mouth → inside)
      const leather = X.canvasTex('ic-ldlt', 512, 512, (c, W, H) => {
        c.fillStyle = '#5e321a'; c.fillRect(0, 0, W, H);   // (the lathe stretches u about 3× — the pebbles are drawn narrow so they come out round)
        let sd = 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 9000; i++) { const x = rnd() * W, y = rnd() * H, r = 1.2 + rnd() * 2.6; c.fillStyle = rnd() < .55 ? `rgba(28,12,4,${.14 + rnd() * .2})` : `rgba(170,105,62,${.1 + rnd() * .14})`; c.beginPath(); c.ellipse(x, y, r * .4, r, 0, 0, 7); c.fill(); }
        const band = y => { c.fillStyle = 'rgba(20,8,2,.45)'; c.fillRect(0, y - 12, W, 4); c.fillRect(0, y + 10, W, 4); c.fillStyle = '#efdcae'; for (let x = 2; x < W; x += 9) c.fillRect(x, y - 3, 5, 6); };
        band(H * .14); band(H * .44);
      });
      const leatherM = M({ map: leather, roughness: .5, bumpScale: .03 });
      const R0 = .62, R1 = .74, HH = 1.45, TK = .07, pts = [];
      pts.push(new T.Vector2(0, 0)); pts.push(new T.Vector2(R0 - .06, 0)); pts.push(new T.Vector2(R0, .06));
      for (let i = 1; i <= 8; i++) { const t = i / 8; pts.push(new T.Vector2(R0 + (R1 - R0) * t, .06 + (HH - .16) * t)); }
      for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + Math.PI * i / 8; pts.push(new T.Vector2(R1 - TK / 2 + Math.cos(a) * (TK / 2 + .03), HH - .06 + Math.sin(a) * .06)); }   // the rolled rim
      pts.push(new T.Vector2(R1 - TK - .02, HH - .12)); pts.push(new T.Vector2(R0 - TK, .1)); pts.push(new T.Vector2(0, .1));
      const cupG = new T.LatheGeometry(pts, 40);
      const cup = mesh(cupG, leatherM);
      const inside = mesh(new T.CircleGeometry(R0 - TK, 32), C(0x1c0f08, { roughness: .9 })); inside.rotation.x = -Math.PI / 2; inside.position.y = .102; cup.add(inside);
      // lying on its side: the axis toward the viewer (local −x, +z), resting on the felt; tapered, so it tips a little
      const tip = Math.atan2(R1 - R0, HH);
      const lay = new T.Group(); cup.rotation.x = Math.PI / 2 - tip; cup.position.y = 0; lay.add(cup);
      const turn = new T.Group(); turn.add(lay); turn.rotation.y = -Math.PI / 4 + .25; turn.position.set(.5, (R1 - .02) * 1.3, -.6); turn.scale.setScalar(1.3); lay.position.z = -HH * .55; g0.add(HERO(turn));
      // bone dice: a warm ivory with fine pores, dark drilled pips
      const bone = X.canvasTex('ic-ldbn', 256, 256, (c, W) => {
        c.fillStyle = '#e4d3ac'; c.fillRect(0, 0, W, W);
        let sd = 9; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 2200; i++) { c.fillStyle = rnd() < .6 ? `rgba(150,120,70,${.08 + rnd() * .14})` : `rgba(255,252,240,${.2 + rnd() * .2})`; c.fillRect(rnd() * W, rnd() * W, 1 + rnd() * 2, 1); }
        c.strokeStyle = 'rgba(160,130,80,.12)'; c.lineWidth = 1; for (let i = 0; i < 18; i++) { const y = rnd() * W; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * .3, y + rnd() * 8 - 4, W * .7, y + rnd() * 8 - 4, W, y + rnd() * 6 - 3); c.stroke(); }
      }, true);
      bone.wrapS = bone.wrapT = T.RepeatWrapping;
      const boneM = M({ map: bone, roughness: .38, bumpScale: .008 }), pipM = C(0x1a120c, { roughness: .7 });
      const P = { 1: [[0, 0]], 2: [[-.24, -.24], [.24, .24]], 3: [[-.26, -.26], [0, 0], [.26, .26]], 4: [[-.24, -.24], [.24, -.24], [-.24, .24], [.24, .24]], 5: [[-.26, -.26], [.26, -.26], [0, 0], [-.26, .26], [.26, .26]], 6: [[-.26, -.27], [.26, -.27], [-.26, 0], [.26, 0], [-.26, .27], [.26, .27]] };
      const pipGeo = new T.SphereGeometry(1, 16, 10);
      const boneDie = (faces) => {   // faces: [top, bottom, +z, −z, +x, −x]
        const d = new T.Group(); d.add(at(rbox(1, 1, 1, .13, boneM, true), 0, -.5, 0));
        const put = (n, ax, sg) => P[n].forEach(([u, v]) => { const p = mesh(pipGeo, pipM), r = n === 1 ? .16 : .105; p.scale.set(r, r, r); p.castShadow = false;
          const o = .5 - .006; if (ax === 'y') { p.position.set(u, sg * o, v); p.scale.y = .012; } else if (ax === 'z') { p.position.set(u, v, sg * o); p.scale.z = .012; } else { p.position.set(sg * o, u, v); p.scale.x = .012; } d.add(p); });
        put(faces[0], 'y', 1); put(faces[1], 'y', -1); put(faces[2], 'z', 1); put(faces[3], 'z', -1); put(faces[4], 'x', 1); put(faces[5], 'x', -1);
        return d; };
      const S = .56;
      [[[5, 2, 3, 4, 6, 1], -.7, .35, .2], [[5, 2, 1, 6, 4, 3], .05, .85, -.5], [[1, 6, 2, 5, 3, 4], -.5, 1.3, .9], [[5, 2, 6, 1, 3, 4], .75, 1.3, .35], [[3, 4, 5, 2, 1, 6], -1.2, 1.05, -.3]].forEach(([f, x, z, ry]) => {
        const d = boneDie(f); d.scale.setScalar(S); d.position.set(x, S, z); d.rotation.y = ry; g0.add(f[0] === 1 ? HERO(d, 2) : d); });
      return g0;
    },
    poker() {   // a luxury black felt square: pocket aces held up as a hand (2026-12-09: stood up), toy chip stacks (red / black / white), a dealer button
      const g0 = new T.Group();
      pcStack(g0, 5, 1.15, .3, 'pkr', '#c8203a', '#f7f1e3', '#f6f1e4', 0xc8203a);
      pcStack(g0, 3, .2, 1.2, 'pkk', '#23262e', '#e8c66e', '#f6f1e4', 0x23262e);
      pcStack(g0, 2, -1.25, -.3, 'pkw', '#efe9db', '#2f5fb8', '#f6f1e4', 0xefe9db);
      // pocket aces: A♠ A♥ held up, a little fanned, leaning back at the far side
      const hand = pcStand(pcFan([pcCard(pcFace('as', 'A', 0)), pcCard(pcFace('ah', 'A', 1))], .4, .13, .45), .3, .04, 1.1); hand.position.set(.25, 0, -.4); g0.add(hand);
      // dealer button
      const dTex = X.canvasTex('ic-pkd', 256, 256, (c, W) => { c.fillStyle = '#f7f4ec'; c.beginPath(); c.arc(W / 2, W / 2, W / 2, 0, 7); c.fill(); c.fillStyle = '#1f1f26'; c.font = 'bold 150px Georgia, "Liberation Serif", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('D', W / 2, W / 2 + 8); });
      const db = grp(puck(.42, .16, C(0xf7f4ec, { roughness: .3 }), .4), at(mesh(new T.CircleGeometry(.4, 36), M({ map: dTex, roughness: .3 })), 0, .163, 0, -Math.PI / 2, 0, 0));
      g0.add(at(db, -.95, 0, .85, 0, .3, 0));
      return g0;
    },
    ludo() {   // the middle of a ludo board: the four coloured home triangles and the track round them, a red start square with
      // its arrow; a green and a yellow pawn on the track, a white die showing six, and the big red pawn hopping in
      const top = M({ map: X.canvasTex('icld', 512, 512, (g, W) => {
        const n = 5, s = W / n, col = ['#e2403a', '#2fa65a', '#f2c12e', '#2f7ad8'];
        g.fillStyle = '#fbf7ec'; g.fillRect(0, 0, W, W);
        g.strokeStyle = '#3b3326'; g.lineWidth = 4;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (x >= 1 && x <= 3 && y >= 1 && y <= 3) continue; g.strokeRect(x * s, y * s, s, s); }
        // home columns entering the centre (red from below, green from the left …)
        g.fillStyle = col[0]; g.fillRect(2 * s, 4 * s, s, s); g.fillStyle = col[1]; g.fillRect(0, 2 * s, s, s); g.fillStyle = col[2]; g.fillRect(2 * s, 0, s, s); g.fillStyle = col[3]; g.fillRect(4 * s, 2 * s, s, s);
        g.strokeRect(2 * s, 4 * s, s, s); g.strokeRect(0, 2 * s, s, s); g.strokeRect(2 * s, 0, s, s); g.strokeRect(4 * s, 2 * s, s, s);
        // the centre: four triangles
        const c = [W / 2, W / 2], q = [[s, 4 * s, 4 * s, 4 * s], [s, s, s, 4 * s], [s, s, 4 * s, s], [4 * s, s, 4 * s, 4 * s]];
        q.forEach(([x1, y1, x2, y2], i) => { g.fillStyle = col[i]; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(c[0], c[1]); g.closePath(); g.fill(); g.stroke(); });
        // a star (safe square) and an arrow
        const star = (x, y, r) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .45 : r; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fillStyle = '#9a8f78'; g.fill(); };
        star(.5 * s, 4.5 * s, s * .32); star(4.5 * s, .5 * s, s * .32);
        g.strokeStyle = '#fff'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(2.5 * s, 4.75 * s); g.lineTo(2.5 * s, 4.25 * s); g.moveTo(2.3 * s, 4.45 * s); g.lineTo(2.5 * s, 4.25 * s); g.lineTo(2.7 * s, 4.45 * s); g.stroke();
      }), roughness: .35 });
      const g = boardChunk(5, 3.6, top, C(0x4a2c16, { roughness: .4 }));
      const q = i => (i - 2) * .62;
      const pawn = (hex, sc) => { const P = [[0, 0], [.38, 0], [.4, .05], [.37, .1], [.24, .16], [.17, .3], [.14, .46], [.2, .5], [.2, .53], [.12, .56]].map(([r, y]) => new T.Vector2(r, y));
        for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 + k / 10 * Math.PI; P.push(new T.Vector2(Math.max(0, Math.cos(a) * .16), .71 + Math.sin(a) * .16)); }
        const m = mesh(new T.LatheGeometry(P, 40), C(hex, { roughness: .25 })); m.scale.setScalar(sc); return m; };
      g.add(at(pawn(0x2fa65a, 1.05), q(0), .5, q(2)));
      g.add(at(pawn(0xf2c12e, 1.05), q(2), .5, q(0)));
      // the die: a rounded white cube, six on top
      const pip = C(0x1d1b18, { roughness: .4 }), dg = new T.Group(); dg.add(rbox(.62, .62, .62, .12, C(0xfbf7ee, { roughness: .3 }), true));
      [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]].forEach(([x, z]) => { const d = mesh(new T.CylinderGeometry(.06, .06, .02, 16), pip); d.position.set(x * .15, .625, z * .17); dg.add(d); });
      [[0, 0]].forEach(() => { const d = mesh(new T.CylinderGeometry(.08, .08, .02, 16), C(0xd7302a, { roughness: .4 })); d.rotation.x = Math.PI / 2; d.position.set(0, .31, .315); dg.add(d); });
      g.add(at(dg, q(4) - .05, .5, q(3) + .15, 0, .5, 0));
      g.add(HERO(at(pawn(0xe2403a, 1.6), -.15, 1.85, .1, .38, 0, -.3)));
      return g;
    },
    carrom() {   // a corner of a carrom board (honey plywood, a deep pocket, the arrow pointing into it, the base line with its red circle);
      // a white and a black man and the striker (its red star) on the board, the big red queen leaping high over it
      const U = v => (v - .5) * 3.1;   // texture → board (the face is 3.1 across)
      const top = M({ map: X.canvasTex('iccr3', 512, 512, (g, W) => {
        g.translate(W, 0); g.scale(-1, 1);   // (mirrored: the pocket at the far corner of the diamond)
        const gr = g.createLinearGradient(0, 0, W, W); gr.addColorStop(0, '#f2dba8'); gr.addColorStop(1, '#e4c283'); g.fillStyle = gr; g.fillRect(0, 0, W, W);
        g.globalAlpha = .12; g.strokeStyle = '#8a5a26'; g.lineWidth = 3; for (let y = 8; y < W; y += 22) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * .3, y + 9, W * .6, y - 9, W, y + 4); g.stroke(); } g.globalAlpha = 1;
        g.fillStyle = '#121010'; g.beginPath(); g.arc(W * .17, W * .17, W * .13, 0, 7); g.fill();   // the pocket
        g.strokeStyle = '#1d140e'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * .38, W * .38); g.lineTo(W * .7, W * .7); g.stroke();
        g.fillStyle = '#1d140e'; g.beginPath(); g.moveTo(W * .33, W * .33); g.lineTo(W * .46, W * .39); g.lineTo(W * .39, W * .46); g.closePath(); g.fill();
        g.lineWidth = 7; g.beginPath(); g.moveTo(W * .6, W * .84); g.lineTo(W, W * .84); g.moveTo(W * .6, W * .95); g.lineTo(W, W * .95); g.stroke();
        g.fillStyle = '#c3271f'; g.lineWidth = 5; g.beginPath(); g.arc(W * .57, W * .895, W * .055, 0, 7); g.fill(); g.stroke();
      }), roughness: .3 });
      const g = boardChunk(4, 3.6, top, C(0x6a2717, { roughness: .32 }));
      const disc = (hex, r, h, ring) => { const d = new T.Group(); d.add(puck(r, h, C(hex, { roughness: .3 }), .42)); if (ring) { const t = mesh(new T.TorusGeometry(r * .62, r * .07, 10, 40), C(ring, { roughness: .3 })); t.rotation.x = Math.PI / 2; t.position.y = h; d.add(t); } return d; };
      g.add(HERO(at(disc(0xf3e6c8, .46, .24, 0xd8bf8e), U(.5), .5, U(.22)), 2));
      g.add(HERO(at(disc(0x2a1f19, .46, .24, 0x4a3a2e), U(.82), .5, U(.5)), 3));
      const st = disc(0xf7f4ee, .56, .22); const star = mesh(new T.CircleGeometry(.26, 5), C(0xc3271f, { roughness: .4 })); star.rotation.x = -Math.PI / 2; star.position.y = .226; st.add(star);
      g.add(at(st, U(.3), .5, U(.74)));
      // the queen: a fat red puck with a turned ring, leaping
      const q = disc(0xc8262b, .6, .34, 0xe04a4a); q.scale.setScalar(1.45); g.add(HERO(at(q, .25, 1.95, -.25, .45, 0, -.3)));
      return g;
    },
    hockey() {   // a corner of the rink (navy felt, the middle line and circle, a birch rail with the goal slot), a mallet (black
      // stick, red ball) and a white puck flying off it
      const U = v => (v - .5) * 3.1;
      const top = M({ map: X.canvasTex('ichk', 512, 512, (g, W) => {
        g.fillStyle = '#2a5aa0'; g.fillRect(0, 0, W, W);
        g.globalAlpha = .1; for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < .5 ? '#fff' : '#000'; g.fillRect(Math.random() * W, Math.random() * W, 2, 2); } g.globalAlpha = 1;
        g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 9;
        g.beginPath(); g.moveTo(0, W * .32); g.lineTo(W, W * .32); g.stroke();
        g.beginPath(); g.arc(W * .5, W * .32, W * .17, 0, 7); g.stroke();
        g.beginPath(); g.arc(W * .5, W * 1.02, W * .3, Math.PI, 0); g.stroke();
      }), roughness: .9 });
      const g = boardChunk(4, 3.6, top, C(0xe3cfa6, { roughness: .5 }));
      const black = C(0x141416, { roughness: .35 }), red = C(0xe2402f, { roughness: .25 });
      const mal = new T.Group();
      mal.add(at(mesh(new T.CylinderGeometry(.46, .48, .16, 32), black), 0, .08, 0));
      mal.add(at(mesh(new T.CylinderGeometry(.36, .36, .02, 32), red), 0, .17, 0));
      mal.add(at(mesh(new T.CylinderGeometry(.07, .09, .8, 16), black), 0, .56, 0));
      mal.add(at(mesh(new T.SphereGeometry(.16, 24, 16), red), 0, 1.0, 0));
      g.add(HERO(at(mal, U(.66), .5, U(.7))));
      const pk = puck(.3, .12, C(0xf6f4ee, { roughness: .3 }), .4); g.add(at(pk, -.35, 1.1, -.25, .3, 0, -.2));
      return g;
    },
    botao() {   // a corner of a futebol de botão table (green Celotex, the big and small areas, a white goal with its net), a chunky
      // red button with a white crest (its shallow dish on top) and the felt ball bouncing off it towards the goal
      const U = v => (v - .5) * 3.1;
      const top = M({ map: X.canvasTex('icbt', 512, 512, (g, W) => {
        g.fillStyle = '#2f7d3c'; g.fillRect(0, 0, W, W);
        for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.05)'; g.fillRect(0, i * W / 6, W, W / 6); }
        g.globalAlpha = .1; for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < .5 ? '#fff' : '#000'; g.fillRect(Math.random() * W, Math.random() * W, 2, 2); } g.globalAlpha = 1;
        g.strokeStyle = 'rgba(255,255,255,.94)'; g.lineWidth = 9;
        g.strokeRect(W * .2, -10, W * .6, W * .34); g.strokeRect(W * .36, -10, W * .28, W * .13);
        g.beginPath(); g.arc(W * .5, W * .2, W * .2, Math.PI * .22, Math.PI * .78); g.stroke();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(W * .5, W * .2, 7, 0, 7); g.fill();
      }), roughness: .92 });
      const g = boardChunk(4, 3.6, top, C(0x6a3e1e, { roughness: .4 }));
      const white = C(0xf8f8f4, { roughness: .3 }), net = C(0xffffff, { roughness: .8, transparent: true, opacity: .55 });
      const goal = new T.Group();
      for (const sx of [-1, 1]) goal.add(at(mesh(new T.CylinderGeometry(.045, .045, .5, 12), white), sx * .5, .25, 0));
      goal.add(at(mesh(new T.CylinderGeometry(.045, .045, 1.04, 12), white), 0, .5, 0, 0, 0, Math.PI / 2));
      const nb = mesh(new T.BoxGeometry(1, .48, .34), net); goal.add(at(nb, 0, .24, -.19));
      g.add(at(goal, 0, .5, U(.04)));
      // the button: a fat bevelled disc, red, a white crest with a red star on its top (deformed big — the game's signature piece)
      const red = C(0xd4352a, { roughness: .2 }), btn = new T.Group(), H = .34;
      btn.add(puck(.8, H, red, .45));
      const crest = mesh(new T.CylinderGeometry(.56, .56, .02, 48), M({ map: X.canvasTex('icbtc', 256, 256, (q, W) => {
        q.fillStyle = '#ffffff'; q.beginPath(); q.arc(W / 2, W / 2, W / 2, 0, 7); q.fill();
        q.strokeStyle = '#d4352a'; q.lineWidth = 16; q.beginPath(); q.arc(W / 2, W / 2, W * .42, 0, 7); q.stroke();
        q.fillStyle = '#d4352a'; q.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? W * .13 : W * .3; q.lineTo(W / 2 + Math.cos(a) * rr, W / 2 + Math.sin(a) * rr); } q.fill();
      }), roughness: .35 })); btn.add(at(crest, 0, H + .006, 0));
      g.add(HERO(at(btn, U(.64), .55, U(.66), .1, .4, -.06)));
      const ball = mesh(new T.SphereGeometry(.22, 24, 16), C(0xf6f1e4, { roughness: .95 })); g.add(at(ball, U(.4), 1.05, U(.36)));
      return g;
    },
    crokinole() {   // the middle of a crokinole board (honey maple, the 20 hole with its red ring, the 15 circle and its eight pegs, the 10
      // circle), a black disc beside a peg, a red disc by the hole, and a red disc leaping high over it all
      const U = v => (v - .5) * 3.1;
      const top = M({ map: X.canvasTex('icck2', 512, 512, (g, W) => {
        const gr = g.createLinearGradient(0, 0, W, W); gr.addColorStop(0, '#f3dcaa'); gr.addColorStop(1, '#e6c487'); g.fillStyle = gr; g.fillRect(0, 0, W, W);
        g.globalAlpha = .12; g.strokeStyle = '#8a5a26'; g.lineWidth = 3; for (let y = 8; y < W; y += 22) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * .3, y + 9, W * .6, y - 9, W, y + 4); g.stroke(); } g.globalAlpha = 1;
        const c = W / 2; g.strokeStyle = '#1d140e'; g.lineWidth = 8;
        g.beginPath(); g.arc(c, c, W * .3, 0, 7); g.stroke();      // the 15 circle
        g.beginPath(); g.arc(c, c, W * .6, 0, 7); g.stroke();      // the 10 circle (runs off the face)
        for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; g.beginPath(); g.moveTo(c + Math.cos(a) * W * .6, c + Math.sin(a) * W * .6); g.lineTo(c + Math.cos(a) * W * .9, c + Math.sin(a) * W * .9); g.stroke(); }
        g.fillStyle = '#c0281f'; g.beginPath(); g.arc(c, c, W * .095, 0, 7); g.fill();
        g.fillStyle = '#121010'; g.beginPath(); g.arc(c, c, W * .062, 0, 7); g.fill();   // the 20 hole
      }), roughness: .3 });
      const g = boardChunk(4, 3.6, top, C(0x5a3a1e, { roughness: .32 }));
      const brass = C(0xd4a64e, { roughness: .25, metalness: 1 }), rub = C(0x161616, { roughness: .8 });
      for (let k = 0; k < 8; k++) { const a = (k + .5) * Math.PI / 4, r = 3.1 * .3; const p = new T.Group(); p.add(at(mesh(new T.CylinderGeometry(.07, .07, .36, 16), brass), 0, .18, 0)); p.add(at(mesh(new T.CylinderGeometry(.11, .11, .16, 18), rub), 0, .1, 0)); g.add(at(p, Math.cos(a) * r, .5, Math.sin(a) * r)); }
      const disc = (hex, ring) => { const d = new T.Group(); d.add(puck(.34, .2, C(hex, { roughness: .3 }), .42)); const t = mesh(new T.TorusGeometry(.34 * .62, .025, 10, 40), C(ring, { roughness: .3 })); t.rotation.x = Math.PI / 2; t.position.y = .2; d.add(t); return d; };
      g.add(at(disc(0x231d1a, 0x4a3a2e), U(.8), .5, U(.36)));
      g.add(at(disc(0xb3312a, 0x7a1d18), U(.62), .5, U(.63)));
      // the flicked disc, leaping
      const q = disc(0xb3312a, 0x7a1d18); q.scale.setScalar(1.75); g.add(HERO(at(q, .1, 1.95, -.15, .42, 0, -.28)));
      return g;
    },
    ur() {   // a corner of the Ur board: shell plaques (a rosette, eyes, five circles) on a lapis grid in a black frame with a
      // shell diamond band; a shale piece on the rosette, a shell piece hopping in, a tetrahedral die with its white tip up
      const top = M({ map: X.canvasTex('icur', 512, 512, (g, W) => {
        g.fillStyle = '#141110'; g.fillRect(0, 0, W, W);
        // the diamond band round the edge
        g.strokeStyle = '#e8dcc0'; g.lineWidth = 3; g.strokeRect(14, 14, W - 28, W - 28); g.strokeRect(46, 46, W - 92, W - 92);
        const n = 9, st = (W - 60) / n;
        for (let side = 0; side < 4; side++) for (let i = 0; i <= n; i++) {
          const t = 30 + i * st, [x, y] = [[t, 30], [W - 30, t], [W - t, W - 30], [30, W - t]][side];
          g.fillStyle = '#efe5cf'; g.beginPath(); g.moveTo(x - 13, y); g.lineTo(x, y - 13); g.lineTo(x + 13, y); g.lineTo(x, y + 13); g.closePath(); g.fill();
        }
        // the lapis ground and three shell plaques + one more (2 × 2)
        g.fillStyle = '#1d2d8f'; g.fillRect(58, 58, W - 116, W - 116);
        const P = (W - 116 - 18) / 2, o = [64, 64 + P + 6];
        const plaque = (x, y, f) => { g.fillStyle = '#efe6d0'; g.fillRect(x, y, P, P); g.save(); g.translate(x + P / 2, y + P / 2); g.strokeStyle = '#2a1c12'; g.lineWidth = 6; f(); g.restore(); };
        const ros = () => { for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * Math.PI / 4); g.beginPath(); g.moveTo(10, 0); g.quadraticCurveTo(40, -22, 78, 0); g.quadraticCurveTo(40, 22, 10, 0); g.fillStyle = k % 2 ? '#2a3fa8' : '#a63a26'; g.fill(); g.stroke(); g.restore(); } g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fillStyle = '#a63a26'; g.fill(); g.stroke(); };
        const five = () => [[0, 0], [-48, -48], [48, -48], [-48, 48], [48, 48]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 20, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, 11, 0, 7); g.fillStyle = '#2a3fa8'; g.fill(); });
        const eyes = () => { g.beginPath(); g.moveTo(-14, -80); g.lineTo(-14, 80); g.moveTo(14, -80); g.lineTo(14, 80); g.moveTo(-80, 0); g.lineTo(80, 0); for (const y of [-60, -40, 40, 60]) { g.moveTo(-14, y); g.lineTo(14, y); } g.stroke();
          for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.save(); g.translate(sx * 48, sy * 40); g.beginPath(); g.moveTo(-26, 0); g.quadraticCurveTo(0, -24, 26, 0); g.quadraticCurveTo(0, 24, -26, 0); g.stroke(); g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fillStyle = '#2a1c12'; g.fill(); g.restore(); } };
        plaque(o[0], o[0], ros); plaque(o[1], o[0], eyes); plaque(o[0], o[1], five); plaque(o[1], o[1], five);
      }), roughness: .55 });
      const g = boardChunk(2, 3.6, top, C(0x2e2420, { roughness: .45 }));
      const p = i => (i - .5) * 1.47;
      const piece = (shell, s) => { const c = new T.Group(); c.add(puck(.62, .26, C(shell ? 0xeee4cc : 0x3c4046, { roughness: .45 }), .5));
        const dm = C(shell ? 0x2a3fa8 : 0xf1e8d2, { roughness: .4 }); [[0, 0], [-.27, -.27], [.27, -.27], [-.27, .27], [.27, .27]].forEach(([x, z]) => { const d = mesh(new T.CylinderGeometry(.08, .08, .04, 16), dm); d.position.set(x, .26, z); c.add(d); });
        c.scale.setScalar(s); return c; };
      g.add(at(piece(false, .82), p(1), .5, p(0)));   // shale piece on the eyes
      g.add(at(piece(true, .82), p(0), .5, p(1)));    // shell piece on the five circles
      // the tetrahedral die: bone body, a shell-and-lapis tip pointing up
      const dg = new T.Group(), body = C(0xd9cba8, { roughness: .45 }), V = [[0, 1, 0], [.943, -.333, 0], [-.471, -.333, .816], [-.471, -.333, -.816]].map(v => new T.Vector3(...v).multiplyScalar(.62));
      const tet = new T.BufferGeometry().setFromPoints([V[1], V[2], V[3], V[0], V[2], V[1], V[0], V[3], V[2], V[0], V[1], V[3]]); tet.computeVertexNormals();
      dg.add(mesh(tet, body)); const tip = mesh(new T.SphereGeometry(.13, 16, 10), C(0xf6f0e2, { roughness: .3 })); tip.position.copy(V[0]).multiplyScalar(.92); dg.add(tip);
      const lap = mesh(new T.SphereGeometry(.07, 12, 8), C(0x2a3fa8, { roughness: .3 })); lap.position.copy(V[0]).multiplyScalar(1.02); dg.add(lap);
      dg.scale.setScalar(1.25); g.add(at(dg, p(1), .5 + .26, p(1), 0, .9, 0));   // the die on the near plaque, white tip up
      // the big shell piece hopping onto the rosette (far corner, so the rosette shows below it)
      g.add(at(piece(true, 1.35), p(0) - .15, 2.15, p(0) - .2, .55, 0, -.35));
      return g;
    },
    random() {   // the portal's ランダム tile: a toy die with a red and a blue question mark and three gold pips, over a lilac plinth
      const g = new T.Group(), S = 1.62, lift = .32, d = at(rbox(S, S, S, .3, C(0xfbf9ff, { roughness: .32 }), true), 0, lift, 0); g.add(d);
      d.geometry.computeBoundingBox(); const E = d.geometry.boundingBox.max.x + .006;   // (the bevel reaches past S / 2)
      const q = (key, col) => M({ map: X.canvasTex('ic-rq' + key, 256, 256, (c, W) => { c.clearRect(0, 0, W, W); c.fillStyle = col; c.font = '800 236px "Arial Rounded MT Bold", Fredoka, "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', W / 2, W / 2 + 14); }), transparent: true, roughness: .35 });
      const face = (m, x, z, ry) => { const f = mesh(new T.PlaneGeometry(S * .86, S * .86), m); f.position.set(x, lift + S / 2, z); f.rotation.y = ry; f.castShadow = false; g.add(f); };
      face(q('r', '#ff5d5d'), -E, 0, -Math.PI / 2);   // the face seen front-left
      face(q('b', '#36b4ff'), 0, E, 0);               // the face seen front-right
      const pip = C(0xffc928, { roughness: .3 }), top = d.geometry.boundingBox.max.y + lift;
      [-.42, 0, .42].forEach(t => { const b = ball(.17, pip); b.scale.y = .4; b.position.set(t, top - .01, 0); g.add(b); });   // three pips corner to corner across the top
      g.userData.part = 'top'; return g;
    },
    jailbreak() {   // a 3×3 patch of concrete cell floor: crates, the orange inmate slipping through the bars, a gold key
      const g0 = new T.Group();
      const tile = C(0xd8d2c4, { roughness: .7 });
      for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * 1.12, z = ((i / 3 | 0) - 1) * 1.12; g0.add(at(rbox(1.08, .3, 1.08, .1, tile), x, 0, z)); }
      g0.add(at(rbox(1, .8, 2.1, .16, C(0x7a8fa6)), -1.12, .3, -.56));
      g0.add(at(rbox(1, .8, 1, .16, C(0xa0784f)), 1.12, .3, 1.12));
      const orange = gloss(0xf26b1d), inm = new T.Group();
      inm.add(rbox(2.1, .95, 1, .3, orange));
      [-.75, -.45, -.15].forEach(dx => inm.add(at(mesh(new T.BoxGeometry(.14, .03, .84), C(0xffc59a)), dx, .96, 0)));
      inm.add(at(puck(.42, .2, C(0xfbe6cf), .5), .5, .9, 0));
      [-.15, .15].forEach(dz => inm.add(at(ball(.07, C(0x2a2622)), .62, 1.12, dz)));
      inm.add(at(mesh(new T.BoxGeometry(.05, .04, .2), C(0x2a2622)), .36, 1.11, 0));
      g0.add(at(inm, .45, .3, 0, 0, 0, 0));
      const steel = C(0x5d6575, { roughness: .3, metalness: .6 });
      for (let i = 0; i < 3; i++) g0.add(at(mesh(new T.CylinderGeometry(.08, .08, 2.2, 12), steel), 1.75, 1.3, -1.1 + i * .55));
      g0.add(at(mesh(new T.BoxGeometry(.18, .16, 1.5), steel), 1.75, 2.42, -.55));
      const gold = C(0xffcd3c, { roughness: .2, metalness: .7 }), key = new T.Group();
      key.add(mesh(new T.TorusGeometry(.3, .1, 12, 28), gold)); key.add(at(mesh(new T.BoxGeometry(.7, .14, .14), gold), .58, 0, 0)); key.add(at(mesh(new T.BoxGeometry(.12, .26, .14), gold), .82, -.14, 0));
      key.scale.setScalar(.8); g0.add(at(key, -.55, .42, 1.05, -Math.PI / 2, 0, .6));
      return g0;
    },
  };

  /* ---------- collectible creatures ("Atlas Mon") — original board-game spirits ----------
     MONS[id]()  one creature → images/atlas/m-<id>.webp (avatar, tools/icons.html?kind=mon)
                              and images/atlas/g-<id>.webp (3/4 bust for the speech-bubble guide, &shot=bust)
     Look: soft plush / marshmallow toys. Chunky merged lobes, chibi proportions (big head, tiny body),
     matte soft-touch surface: high roughness + a velvety sheen, wrap lighting so the shadow side stays
     light (no self-shadowing), a faint fresnel glow and a pastel tint on the underside of every lobe.
     Faces are minimal: black bead eyes with one catchlight (or closed arcs), a thin line mouth, round blush.
     Everything faces +z. g.userData.head = [centreY, radius, z] for the bust camera.
     g.userData.tick(t) = optional idle (breathing squash, small bob, blink); harmless if never called. */
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const SOFT_FS = 'uniform float uWrap; uniform vec3 uUnder; uniform float uUK; uniform float uGlow; uniform float uRim; varying vec3 vWN;\n';
  const LIGHTS_WRAP = () => T.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',
    'vec3 irradiance = saturate((dot(' + (+T.REVISION >= 154 ? 'geometryNormal' : 'geometry.normal') + ', directLight.direction) + uWrap) / (1. + uWrap)) * directLight.color;');   // (r154+: the normal is its own argument, geometryNormal)
  function softHook(sh) {
    Object.assign(sh.uniforms, this.userData.u);
    sh.vertexShader = 'varying vec3 vWN;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = SOFT_FS + sh.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', LIGHTS_WRAP())
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, uUnder, uUK * smoothstep(.25, -.95, vWN.y));')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n { float fr = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.4); reflectedLight.indirectDiffuse += diffuseColor.rgb * (uGlow + uRim * fr); }');
  }
  // soft-touch plush material. o.under = underside pastel tint, o.sheen/sheenK = velvet rim, o.wrap, o.glow, o.rim, o.rough
  function soft(hex, o = {}) {
    const m = M(Object.assign({ color: hex, roughness: o.rough ?? .84, sheen: new T.Color(o.sheen ?? 0xffffff).multiplyScalar((o.sheenK ?? .2) * .4) }, o.mat || {}));
    m.userData.soft = true; m.userData.hex = hex; m.userData.underHex = o.under ?? null;
    m.userData.u = { uWrap: { value: o.wrap ?? .5 }, uUnder: { value: new T.Color(o.under ?? hex).convertSRGBToLinear() }, uUK: { value: o.under != null ? (o.uk ?? .5) : 0 },
      uGlow: { value: o.glow ?? .015 }, uRim: { value: o.rim ?? .16 } };
    m.onBeforeCompile = softHook;
    return m;
  }
  // a blob: unit sphere scaled to radii R at p (optional rotation)
  function blob(g, mat, p, R, rot) {
    const m = mesh(new T.SphereGeometry(1, 48, 32), mat); R = Array.isArray(R) ? R : [R, R, R];
    m.scale.set(...R); m.position.set(...p); if (rot) m.rotation.set(...rot); g.add(m); return m;
  }
  // marshmallow cube: a superellipsoid (sphere pushed towards a box; e < 1 = squarer); seam at the back
  const sqCache = {};
  function sqGeo(e) {
    if (sqCache[e]) return sqCache[e];
    const geo = new T.SphereGeometry(1, 64, 48); geo.rotateY(-Math.PI / 2);
    const P = geo.attributes.position, f = v => Math.sign(v) * Math.pow(Math.abs(v), e);
    for (let i = 0; i < P.count; i++) P.setXYZ(i, f(P.getX(i)), f(P.getY(i)), f(P.getZ(i)));
    geo.computeVertexNormals(); return (sqCache[e] = geo);
  }
  function sq(g, mat, p, S, e = .32, rot) { const m = mesh(sqGeo(e), mat); m.scale.set(S[0] / 2, S[1] / 2, S[2] / 2); m.position.set(...p); if (rot) m.rotation.set(...rot); g.add(m); return m; }
  // point + outward normal on an ellipsoid (centre c, radii R) at yaw (around y, 0 = +z) and pitch
  function sph(c, R, yaw, pitch) {
    R = Array.isArray(R) ? R : [R, R, R];
    const d = V3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    return { p: V3(c.x + d.x * R[0], c.y + d.y * R[1], c.z + d.z * R[2]), n: V3(d.x / R[0], d.y / R[1], d.z / R[2]).normalize() };
  }
  // ellipsoid surface addressed by offsets in model units (u across, v up) — keeps face spacing even on any head
  const ell = (c, R) => (u, v) => sph(c, R, Math.asin(Math.max(-1, Math.min(1, u / R[0]))), Math.asin(Math.max(-1, Math.min(1, v / R[1]))));
  // front of a marshmallow cube sq(…, c, S, e): exact superellipsoid surface point + normal at offsets (u, v) from its centre
  const sqs = (c, S, e) => (u, v) => {
    const a = S[0] / 2, b = S[1] / 2, d = S[2] / 2, k = 2 / e, X = Math.min(Math.abs(u) / a, .999), Y = Math.min(Math.abs(v) / b, .999);
    const t = Math.max(1e-4, 1 - Math.pow(X, k) - Math.pow(Y, k)), Z = Math.pow(t, e / 2);
    return { p: V3(c.x + u, c.y + v, c.z + d * Z), n: V3(Math.sign(u) * Math.pow(X, k - 1) / a, Math.sign(v) * Math.pow(Y, k - 1) / b, Math.pow(Z, k - 1) / d).normalize() };
  };
  // a decal that hugs a curved surface: a spherical cap with the surface's local curvature (measured from surf), apex at the origin
  function hugDecal(surf, u, v, w, h, mat, lift = .004) {
    const n0 = surf(u - w * .4, v), n1 = surf(u + w * .4, v), ang = Math.acos(Math.min(1, n0.n.dot(n1.n))), Rc = ang > .01 ? n0.p.distanceTo(n1.p) / ang : 50;
    const geo = new T.SphereGeometry(Rc, 16, 10, Math.PI / 2 - w / Rc / 2, w / Rc, Math.PI / 2 - h / Rc / 2, h / Rc); geo.translate(0, 0, -Rc);
    const m = mesh(geo, mat); noShadow(m); return { m, s: surf(u, v), lift };
  }
  const flat = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  // put o on a surface point, local +z along the normal
  function stick(g, o, s, lift = 0) { o.position.copy(s.p).addScaledVector(s.n, lift); o.lookAt(o.position.clone().add(s.n)); g.add(o); return o; }
  const INK = 0x2a2233;
  const inkM = () => M({ color: INK, roughness: .5 });
  const noShadow = o => { o.traverse(c => { c.castShadow = false; c.receiveShadow = false; }); return o; };
  // black bead eye with one small white catchlight
  function bead(r) {
    const e = new T.Group();
    const b = mesh(new T.SphereGeometry(r, 28, 18), M({ color: 0x17141d, roughness: .2 })); b.scale.set(.92, 1.08, .45); e.add(b);
    const h = mesh(new T.SphereGeometry(r * .3, 14, 10), M({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1 })); h.scale.z = .35; h.position.set(-r * .3, r * .36, r * .37); e.add(h);
    e.userData.eye = true; return noShadow(e);
  }
  function arc(r, tube, mat, ang = Math.PI) { const m = mesh(new T.TorusGeometry(r, tube, 10, 28, ang), mat); m.rotation.z = (Math.PI - ang) / 2; return noShadow(grp(m)); }
  const blushTex = () => X.canvasTex('mon-blush2', 128, 128, (c, W) => { const gr = c.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); gr.addColorStop(0, 'rgba(255,128,150,.75)'); gr.addColorStop(.55, 'rgba(255,130,155,.6)'); gr.addColorStop(1, 'rgba(255,140,165,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, W); });
  // the face on a surface function surf(u, v) → {p, n}
  //   o.eyes: 'bead' | 'happy' (closed ∩) | 'sleepy' (closed ∪ + lashes) | 'none';  o.er eye size, o.gap half eye distance, o.v eye height
  //   o.mouth: 'smile' | 'w' (cat) | 'open' (D + tongue) | 'o' | 'none';  o.my below the eyes, o.mw width, o.msurf another surface for the mouth
  function face(g, surf, o = {}) {
    const er = o.er || .1, gap = o.gap || .3, v = o.v || 0, ink = inkM(), eyes = [], kind = o.eyes || 'bead', lw = o.lw || .024;
    [-1, 1].forEach(s => {
      const p = surf(s * gap, v);
      if (kind === 'bead') eyes.push(stick(g, bead(er), p, -er * .12));
      else if (kind === 'happy') { const a = arc(er * 1.05, er * .22, ink, Math.PI * .9); stick(g, a, surf(s * gap, v - er * .4), -.002); }
      else if (kind === 'sleepy') {
        const e = new T.Group(), a = arc(er * 1.05, er * .2, ink, Math.PI * .9); a.rotation.z = Math.PI; e.add(a);
        [.5, -.15].forEach(t => { const d = [s * Math.cos(t), Math.sin(t)], L = er * .5, l = mesh(new T.CylinderGeometry(er * .09, er * .12, L, 6), ink); l.rotation.z = Math.atan2(-d[0], d[1]); l.position.set(s * er * 1.0 + d[0] * L * .45, er * .12 + d[1] * L * .45, 0); e.add(l); });
        stick(g, noShadow(e), surf(s * gap, v + er * .5), -.002);
      }
    });
    if (o.blush !== false) {
      const bm = M({ map: blushTex(), transparent: true, depthWrite: false, roughness: .9, bump: false, polygonOffset: true, polygonOffsetFactor: -2 });
      [-1, 1].forEach(s => { const d = hugDecal(surf, s * (gap + (o.bx ?? er * 1.1)), v - (o.by ?? er * 1.5), er * 2.6, er * 1.7, bm); stick(g, d.m, d.s, d.lift); });
    }
    const ms = o.msurf || surf, mv = o.msurf ? (o.mv || 0) : v - (o.my ?? er * 1.9), mx = o.mx || 0, mk = o.mouth || 'smile', mw = o.mw || er * .7;
    if (mk === 'smile') { const m = arc(mw, lw, ink, Math.PI * .8); stick(g, m, ms(mx, mv + mw * .6), 0); m.rotateZ(Math.PI); }
    else if (mk === 'w') [-1, 1].forEach(s => { const m = arc(mw * .5, lw, ink, Math.PI * .95); stick(g, m, ms(mx + s * mw * .5, mv + mw * .3), 0); m.rotateZ(Math.PI); });
    else if (mk === 'open' || mk === 'o') {
      const m = new T.Group(), mo = mesh(new T.SphereGeometry(mw, 28, 16, 0, Math.PI * 2, mk === 'o' ? 0 : Math.PI / 2, mk === 'o' ? Math.PI : Math.PI / 2), M({ color: 0x5c1f2c, roughness: .6 }));
      mo.scale.set(1, mk === 'o' ? .8 : 1, 1); m.add(mo);
      const tg = mesh(new T.SphereGeometry(mw * .55, 20, 12), M({ color: 0xff8a9e, roughness: .6 })); tg.scale.set(1.1, .6, .4); tg.position.set(0, -mw * (mk === 'o' ? .45 : .62), mw * .16); m.add(tg);
      m.children.forEach(c => { c.scale.z *= .32; }); tg.scale.z = .2;
      stick(g, noShadow(m), ms(mx, mk === 'open' ? mv + mw * .4 : mv), .002);
    }
    return eyes;
  }
  // a little soft crown (gold-ish matte felt with bead gems)
  function crown(mat, gemMat, s = 1) {
    const g = new T.Group(), base = mesh(new T.CylinderGeometry(.42, .38, .24, 32, 1, true), mat); base.position.y = .12; base.material.side = T.DoubleSide; g.add(base);
    const rim = mesh(new T.TorusGeometry(.4, .07, 12, 40), mat); rim.rotation.x = Math.PI / 2; g.add(rim);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + Math.PI / 2; blob(g, mat, [Math.cos(a) * .4, .3, Math.sin(a) * .4], .12); }
    const gm = blob(g, gemMat, [0, .13, .42], [.1, .1, .05]);
    g.scale.setScalar(s); return g;
  }
  // idle: breathing squash + a small bob + a blink every few seconds (only if someone calls tick)
  function alive(g, eyes) {
    const ph = Math.random() * 6;
    eyes.forEach(e => { e.userData.keep = true; });   // blinking parts stay separate when a host merges the rest
    g.traverse(o => { if (o.isMesh && o.material && o.material.userData && o.material.userData.soft) o.receiveShadow = false; });   // wrap-lit plush never self-shadows (no hard terminator)
    g.userData.tick = (t) => {
      const b = Math.sin(t * 2.2 + ph); g.scale.set(1 - b * .015, 1 + b * .022, 1 - b * .015);
      g.position.y = (g.userData.y0 ?? (g.userData.y0 = g.position.y)) + Math.max(0, Math.sin(t * 1.1 + ph)) * .03;
      const bl = ((t + ph) % 3.7) < .12 ? .1 : 1; eyes.forEach(e => { e.scale.y = bl; });
    };
    return g;
  }
  function decal(key, w, h, draw) { return M({ map: X.canvasTex(key, w, h, draw), transparent: true, roughness: .85, bump: false, polygonOffset: true, polygonOffsetFactor: -2 }); }
  const sparkle = (g, p, r) => { const m = M({ color: 0xfff6c0, emissive: 0xffe680, emissiveIntensity: .9 }); [0, Math.PI / 2].forEach(a => { const s = mesh(new T.OctahedronGeometry(r, 0), m); s.scale.set(.42, 1.3, .42); s.rotation.z = a; s.position.set(...p); noShadow(s); g.add(s); }); };

  // dice puppy (backgammon); gold = the rare golden variant
  function dicepup(gold) {
    const g = new T.Group();
    const Wm = gold ? soft(0xffc22e, { under: 0xff8a3a, uk: .5, sheen: 0xfff0a0, sheenK: .7, glow: .03, mat: { metalness: .15 } }) : soft(0xfffcf6, { under: 0xc9d6ff, uk: .55 });
    const ear = gold ? soft(0xf08a28, { under: 0xff6a5a }) : soft(0x7c86c4, { under: 0xb48ad8, uk: .4 });
    const pip = gold ? soft(0xff5a6e, { rough: .6, rim: .1 }) : soft(0x434a72, { rough: .6, rim: .1 }), red = soft(gold ? 0x6aa8ff : 0xff6f78, { under: gold ? 0x9a7cff : 0xff9fb0 });
    sq(g, Wm, [0, .42, 0], [.92, .78, .82], .4);                                                 // little body
    const col = mesh(new T.TorusGeometry(.38, .07, 12, 40), red); col.rotation.x = Math.PI / 2; col.position.y = .82; g.add(col);
    blob(g, soft(0xffd65a, { rough: .5, sheenK: .5 }), [0, .74, .4], .1);                        // bell
    const hc = V3(0, 1.62, 0), HS = [1.66, 1.42, 1.42];
    sq(g, Wm, [hc.x, hc.y, hc.z], HS, .36);                                                      // head = a soft die
    const eyes = face(g, sqs(hc, HS, .36), { er: .12, gap: .3, v: -.02, mouth: 'open', mw: .1, my: .3 });
    blob(g, soft(INK, { rough: .45, rim: .05 }), [0, 1.44, .72], [.08, .055, .04]);              // nose
    [-1, 1].forEach(s => blob(g, ear, [s * .86, 1.42, 0], [.2, .46, .36], [0, 0, s * (s > 0 ? .28 : .16)]));   // floppy ears
    blob(g, red, [0, 2.33, -.05], [.16, .05, .16]);                                               // top face = 1
    [[-.3, -.3], [0, 0], [.3, .3]].forEach(([a, b]) => [-1, 1].forEach(s => blob(g, pip, [s * .826, 1.55 + b, a * .9 - .05], [.03, .1, .1])));  // side pips (behind the ears too)
    [[-.28, .1, .32], [.28, .1, .32]].forEach(p => blob(g, Wm, p, [.17, .12, .2]));             // paws
    blob(g, Wm, [0, .5, -.45], [.12, .12, .14]);                                                 // tail nub
    if (gold) {
      const cr = crown(soft(0xffe48a, { sheen: 0xfff6c8, sheenK: .7, glow: .14, rough: .6 }), soft(0x5ec8ff, { rough: .35, rim: .05 }), .7);
      cr.position.set(.08, 2.3, -.05); cr.rotation.set(-.06, 0, -.16); g.add(cr);
      sparkle(g, [1.05, 2.45, .3], .14); sparkle(g, [-1.1, 1.1, .4], .11); sparkle(g, [.95, .55, .4], .09);
    }
    g.userData.head = [1.55, 1.02, .1]; return alive(g, eyes);
  }

  const MONS = {
    // ピコモグ / Pikomole (2026-12-10): モグラたたきリバーシ's rules guide — the game's own mole in the half black, half white helmet,
    // popping out of a hole in a little round of lawn, the squeaky red hammer over its shoulder
    pikomogu() {
      const g = new T.Group();
      const turf = mesh(new T.CylinderGeometry(1.05, 1.12, .3, 40), M({ map: X.canvasTex('mrturf', 256, 256, (c, W) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#3f9a2e' : '#4aab36'; c.fillRect(0, i * W / 8, W, W / 8 + 1); } }), roughness: .75 }));
      turf.position.y = .15; g.add(turf);
      const soil = mesh(new T.CylinderGeometry(1.12, 1.16, .12, 40), C(0xa87446, { roughness: .8 })); soil.position.y = -.0; g.add(soil);
      const rim = mesh(new T.TorusGeometry(.5, .07, 12, 36), C(0x9a6a40, { roughness: .8 })); rim.rotation.x = Math.PI / 2; rim.position.y = .3; g.add(rim);
      const hole = mesh(new T.CircleGeometry(.5, 36), C(0x24150b, { roughness: 1 })); hole.rotation.x = -Math.PI / 2; hole.position.y = .302; g.add(hole);
      const m = mrMole(3, 1.7); m.position.y = .3 - .22; g.add(m);
      g.add(mrAim(mrHammer(.95), [.36, .36, .5], [.78, 1.45, -.2]));
      g.userData.head = [1.25, .62, 0];
      return g;
    },
    // ショウギツネ: a plush fox spirit wearing a shogi king piece as a hat
    shogi() {
      const g = new T.Group(), F = soft(0xff9a4a, { under: 0xff7f9a, uk: .45 }), cream = soft(0xfff4e6, { under: 0xffd6e4, uk: .4 }), pink = soft(0xffb3c6);
      blob(g, F, [0, .52, 0], [.52, .5, .46]);
      blob(g, cream, [0, .5, .22], [.34, .34, .28]);                                             // belly
      const hc = V3(0, 1.45, .02), HR = [.88, .74, .76];
      blob(g, F, [hc.x, hc.y, hc.z], HR);
      blob(g, cream, [0, 1.2, .34], [.6, .36, .44]);                                               // white lower face
      [-1, 1].forEach(s => {                                                                       // tall pointed fox ears (rounded tip)
        const e = mesh(new T.ConeGeometry(.3, .72, 32), F); e.position.set(s * .5, 2.12, -.1); e.rotation.set(-.1, 0, -s * .36); e.scale.z = .55; g.add(e);
        const ei = mesh(new T.ConeGeometry(.17, .46, 24), pink); ei.position.set(s * .48, 2.06, -.04); ei.rotation.set(-.1, 0, -s * .36); ei.scale.z = .4; g.add(ei);
      });
      const eyes = face(g, ell(hc, HR), { er: .1, gap: .28, v: .1, mouth: 'w', mw: .12, my: .34, by: .1, bx: .14 });
      blob(g, soft(INK, { rough: .45, rim: .05 }), [0, 1.36, .78], [.075, .055, .05]);              // nose
      const hat = shogiPiece('王', .46); hat.position.set(.04, 2.42, -.12); hat.rotation.set(-.08, 0, -.12); g.add(hat);
      blob(g, F, [.6, .7, -.4], [.3, .52, .3], [.4, 0, -.85]);                                    // big puffy tail
      blob(g, cream, [.98, 1.0, -.52], [.22, .25, .22]);
      [-1, 1].forEach(s => { blob(g, F, [s * .24, .1, .26], [.15, .1, .18]); blob(g, F, [s * .42, .62, .26], [.12, .17, .12], [0, 0, s * .4]); });
      g.userData.head = [1.62, .95, .05]; return alive(g, eyes);
    },
    // ナイトン: a chubby knight-piece pony with a cloud mane, sitting on its chess base
    knight() {
      const g = new T.Group(), Wm = soft(0xfbf7ff, { under: 0xcdbfff, uk: .5 }), mane = soft(0xa98cff, { under: 0xff8fc8, uk: .6 }), sn = soft(0xfff4ee, { under: 0xe8d4ff, uk: .4 });
      g.add(puck(.8, .28, soft(0x55669c, { under: 0x7a6ad0, rough: .7 }), .5));
      blob(g, Wm, [0, .72, 0], [.5, .46, .44]);
      const hc = V3(0, 1.62, 0), HR = [.78, .7, .7];
      blob(g, Wm, [hc.x, hc.y, hc.z], HR);
      const sc = V3(0, 1.3, .48), SR = [.34, .32, .34];
      blob(g, sn, [sc.x, sc.y, sc.z], SR);                                                         // snout
      [-1, 1].forEach(s => blob(g, soft(0xc9a0b8, { rough: .6 }), [s * .14, 1.42, .82], [.03, .04, .015]));
      const eyes = face(g, ell(hc, HR), { er: .11, gap: .27, v: .2, eyes: 'happy', mouth: 'open', msurf: ell(sc, SR), mv: -.08, mw: .09, by: .14, bx: .16 });
      [-1, 1].forEach(s => { const e = mesh(new T.ConeGeometry(.16, .42, 24), Wm); e.position.set(s * .42, 2.24, -.12); e.rotation.z = -s * .42; e.scale.z = .6; g.add(e); });
      [[-.06, 2.3, .22, .22], [-.04, 2.38, -.1, .27], [-.18, 2.22, -.4, .28], [-.3, 1.96, -.56, .27], [-.42, 1.62, -.56, .24], [-.5, 1.3, -.44, .2], [.1, 2.2, .44, .16], [-.14, 2.2, .44, .17], [-.56, 1.98, -.2, .2], [-.66, 1.62, -.16, .19], [-.66, 1.28, -.1, .15]].forEach(([x, y, z, r]) => blob(g, mane, [x, y, z], r));   // cloud mane
      [[0, .9, -.5, .18], [0, .72, -.66, .16], [0, .52, -.7, .13]].forEach(([x, y, z, r]) => blob(g, mane, [x, y, z], r));   // tail
      [-1, 1].forEach(s => blob(g, Wm, [s * .22, .36, .36], [.14, .12, .16]));
      g.userData.head = [1.62, .98, .05]; return alive(g, eyes);
    },
    // リバガメ: a plush turtle whose shell is a reversi disc (black underside, white top)
    disc() {
      const g = new T.Group(), skin = soft(0x9fe58c, { under: 0x7cc8ff, uk: .45 }), B = soft(0x34363f, { under: 0x4a4f7a, uk: .5, rough: .62, rim: .3, sheen: 0xaab4ff, sheenK: .3 }), Wt = soft(0xfbf8f1, { under: 0xd8dcf0, uk: .3, rough: .62 });
      const sh = new T.Group(), lo = puck(.95, .26, B, .5), hi = puck(.95, .26, Wt, .5); hi.position.y = .24; sh.add(lo, hi);
      blob(sh, Wt, [0, .46, 0], [.82, .3, .82]);
      sh.position.set(0, .2, -.3); sh.rotation.x = -.1; g.add(sh);
      const hc = V3(0, 1.22, .5), HR = [.74, .66, .64];
      blob(g, skin, [hc.x, hc.y, hc.z], HR);
      const eyes = face(g, ell(hc, HR), { er: .11, gap: .25, v: .06, mouth: 'open', mw: .1, my: .3, bx: .12 });
      const sprout = new T.Group(); blob(sprout, soft(0x57c86a), [-.1, .08, 0], [.13, .05, .08], [0, 0, .5]); blob(sprout, soft(0x57c86a), [.1, .1, 0], [.13, .05, .08], [0, 0, -.5]);
      const st = mesh(new T.CylinderGeometry(.022, .028, .14, 8), soft(0x4aa85a)); sprout.add(st); sprout.position.set(.05, 1.92, .5); sprout.rotation.z = -.15; g.add(sprout);
      [[-.66, .14, .32], [.66, .14, .32], [-.58, .14, -.78], [.58, .14, -.78]].forEach(p => blob(g, skin, p, [.22, .15, .25]));
      blob(g, skin, [0, .26, -1.22], [.1, .09, .14]);
      g.userData.head = [1.1, .9, .35]; return alive(g, eyes);
    },
    // スウボ: a little sudoku robot — marshmallow-soft, glowing visor eyes, a 3×3 grid on its chest
    tile() {
      const g = new T.Group(), Y = soft(0xffe07a, { under: 0xffa98a, uk: .45, sheen: 0xfff6d0, sheenK: .3 }), Wc = soft(0xfff8ea, { under: 0xffd2c0, uk: .4 }), pink = soft(0xff8fb1, { under: 0xff7b9a }), vis = M({ color: 0x2b3150, roughness: .35 });
      sq(g, Y, [0, .46, 0], [.96, .8, .8], .45);                                                  // body
      const grid = mesh(new T.PlaneGeometry(.44, .44), decal('mon-sgrid', 128, 128, (c, W) => {
        c.clearRect(0, 0, W, W); c.fillStyle = '#fff8ea'; c.beginPath(); c.roundRect ? c.roundRect(4, 4, W - 8, W - 8, 22) : c.rect(4, 4, W - 8, W - 8); c.fill();
        c.strokeStyle = '#f2b34a'; c.lineWidth = 5; for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(14 + i * 33.3, 14); c.lineTo(14 + i * 33.3, W - 14); c.moveTo(14, 14 + i * 33.3); c.lineTo(W - 14, 14 + i * 33.3); c.stroke(); }
        c.fillStyle = '#ff7b9a'; c.font = '700 30px Fredoka, "Arial Rounded MT Bold", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('3', 30.6, 31); c.fillText('7', 97.4, 64); c.fillStyle = '#5a8cff'; c.fillText('1', 64, 97.4);
      }));
      grid.position.set(0, .46, .405); g.add(grid);
      const hc = V3(0, 1.48, 0), HS = [1.6, 1.24, 1.28];
      sq(g, Y, [hc.x, hc.y, hc.z], HS, .38);                                                      // head
      sq(g, vis, [0, 1.52, .5], [1.12, .56, .32], .38);                                           // visor
      const glow = M({ color: 0x40e8ff, emissive: 0x30dcff, emissiveIntensity: 1.6 }), eyes = [];
      [-1, 1].forEach(s => { const e = arc(.11, .045, glow, Math.PI * .9); e.position.set(s * .25, 1.47, .672); g.add(e); });   // ^ ^ glowing eyes
      const bm = M({ map: blushTex(), transparent: true, depthWrite: false, roughness: .9, bump: false });
      const hs = sqs(hc, HS, .38);
      [-1, 1].forEach(s => { const d = hugDecal(hs, s * .5, -.34, .26, .17, bm); stick(g, d.m, d.s, d.lift); });
      const m = arc(.06, .022, inkM(), Math.PI * .8); stick(g, m, hs(0, -.32), 0); m.rotateZ(Math.PI);
      [-1, 1].forEach(s => { const b = mesh(new T.CylinderGeometry(.16, .16, .12, 28), Wc); b.rotation.z = Math.PI / 2; b.position.set(s * .8, 1.5, 0); g.add(b); blob(g, pink, [s * .87, 1.5, 0], [.05, .09, .09]); });   // ear bolts
      const ant = mesh(new T.CylinderGeometry(.035, .035, .3, 10), Wc); ant.position.set(0, 2.2, 0); g.add(ant); blob(g, pink, [0, 2.4, 0], .11);
      blob(g, Y, [-.56, .62, .1], [.13, .22, .13], [0, 0, -.5]); blob(g, Y, [.58, .86, .12], [.13, .22, .13], [0, 0, 2.3]);   // one arm waving
      blob(g, Wc, [.72, 1.0, .14], .11);
      [-1, 1].forEach(s => blob(g, Wc, [s * .24, .08, .1], [.16, .1, .2]));
      g.userData.head = [1.5, .82, .1]; return alive(g, eyes);
    },
    // ゴイシペン: a go-stone penguin chick — round charcoal body, white face, a white stone beret
    stone() {
      const g = new T.Group(), B = soft(0x30344a, { under: 0x5c66c0, uk: .5, sheen: 0xb8c4ff, sheenK: .4, rim: .32 }), Wt = soft(0xfffdf7, { under: 0xd6e0ff, uk: .35 }), O = soft(0xffb547, { under: 0xff8a5a });
      // the room builds its figures with far fewer sphere segments (Table3D lowPoly); the body, the face and the fringe meet at
      // shallow angles, and as coarse 12 × 8 spheres the white face poked through the body's flat facets above the eyes (jagged
      // white triangles that shimmered while it breathes). There these three parts use a geodesic sphere instead (not reduced).
      const lowP = (() => { const t = new T.SphereGeometry(1, 48, 32), w = t.parameters.widthSegments; t.dispose(); return w < 48; })();
      const blobS = (gg, mat, p, R) => { if (!lowP) return blob(gg, mat, p, R); const m = mesh(new T.IcosahedronGeometry(1, 3), mat); m.scale.set(...R); m.position.set(...p); gg.add(m); return m; };
      const bc = V3(0, .98, 0), BR = [.96, .94, .9];
      blobS(g, B, [bc.x, bc.y, bc.z], BR);
      const fc = V3(0, 1.02, .26), FR = [.78, .76, .68];
      blobS(g, Wt, [fc.x, fc.y, fc.z], FR);
      // widow's peak: its own copy of the body material drawn a hair in front (polygon offset), so where it meets the white face
      // it never flickers — the room builds the figures with few segments and the two surfaces run almost together there
      const Bp = B.clone(); Bp.onBeforeCompile = B.onBeforeCompile; Bp.userData = Object.assign({}, B.userData); Bp.polygonOffset = true; Bp.polygonOffsetFactor = -2; Bp.polygonOffsetUnits = -4;
      [-1, 1].forEach(s => blobS(g, Bp, [s * .2, 1.66, .53], [.3, .2, .22]));
      const eyes = face(g, ell(fc, FR), { er: .11, gap: .24, v: .24, mouth: 'none', by: .17, bx: .13 });
      blob(g, O, [0, 1.06, .92], [.12, .07, .1]);                                                   // beak
      [-1, 1].forEach(s => blob(g, B, [s * .92, .82, .05], [.13, .34, .26], [0, 0, s * (s > 0 ? .9 : .45)]));   // flippers (one waving)
      [-1, 1].forEach(s => blob(g, O, [s * .3, .06, .45], [.17, .08, .22]));
      const hat = new T.Group(); blob(hat, Wt, [0, 0, 0], [.46, .2, .46]); blob(hat, Wt, [0, .17, 0], .07);
      hat.position.set(.14, 1.9, -.05); hat.rotation.set(-.1, 0, -.25); g.add(hat);
      g.userData.head = [1.3, .95, .25]; return alive(g, eyes);
    },
    // ハコピヨ: a dots-and-boxes chick — a marshmallow box with a drawn-line crest, wings up
    dot() {
      const g = new T.Group(), Y = soft(0xffd95a, { under: 0xffa0a0, uk: .45, sheen: 0xfff3c0, sheenK: .3 }), O = soft(0xffa140, { under: 0xff7a6a }), red = soft(0xff6b7a, { under: 0xd85a9a }), dotM = soft(0x434a72, { rough: .6, rim: .1 });
      sq(g, Y, [0, .82, 0], [1.6, 1.56, 1.36], .34);
      const eyes = face(g, sqs(V3(0, .82, 0), [1.6, 1.56, 1.36], .34), { er: .13, gap: .32, v: .3, eyes: 'happy', mouth: 'open', mw: .13, my: .28 });
      blob(g, O, [0, .98, .7], [.11, .065, .09]);                                                   // tiny beak
      const box = mesh(new T.PlaneGeometry(.5, .36), decal('mon-dbox', 160, 116, (c, W, H) => {
        c.clearRect(0, 0, W, H); const P = (i, j) => [24 + i * 56, 22 + j * 72]; c.fillStyle = 'rgba(255,140,150,.35)'; c.fillRect(24, 22, 56, 72);
        c.lineCap = 'round'; c.lineWidth = 9; [[0, 0, 1, 0, '#ff6b7a'], [0, 0, 0, 1, '#ff6b7a'], [1, 0, 1, 1, '#ff6b7a'], [0, 1, 1, 1, '#ff6b7a'], [1, 0, 2, 0, '#5a9cff']].forEach(([a, b, x, y, col]) => { c.strokeStyle = col; c.beginPath(); c.moveTo(...P(a, b)); c.lineTo(...P(x, y)); c.stroke(); });
        c.fillStyle = '#434a72'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const [x, y] = P(i, j); c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); }
      }));
      box.position.set(0, .4, .682); g.add(box);                                                    // a little dots-and-boxes game on its belly
      const crest = mesh(new T.CylinderGeometry(.07, .07, .5, 16), red); crest.rotation.z = Math.PI / 2; crest.position.set(0, 1.66, .05); g.add(crest);
      [-1, 1].forEach(s => blob(g, dotM, [s * .29, 1.66, .05], .1));
      [-1, 1].forEach(s => blob(g, Y, [s * .9, 1.12, .1], [.14, .32, .24], [0, 0, -s * .7]));     // wings up, cheering
      [-1, 1].forEach(s => blob(g, O, [s * .32, .06, .45], [.17, .08, .22]));
      g.userData.head = [1.15, .92, .1]; return alive(g, eyes);
    },
    // ポトンウサ: a connect-four bunny holding a big counter overhead, about to plop it in
    plop() {
      const g = new T.Group(), Wm = soft(0xfffaf3, { under: 0xffc4d6, uk: .45 }), Bl = soft(0x6fa2ff, { under: 0x8a76ff, uk: .5 }), R = soft(0xff6670, { under: 0xff4f8a, uk: .4 }), Yc = soft(0xffd64f, { under: 0xffa04a, uk: .5 });
      blob(g, Bl, [0, .5, 0], [.48, .46, .42]);
      blob(g, Wm, [0, .48, .24], [.28, .28, .22]);
      const hc = V3(0, 1.36, 0), HR = [.8, .7, .7];
      blob(g, Wm, [hc.x, hc.y, hc.z], HR);
      [-1, 1].forEach(s => { blob(g, Wm, [s * .3, 2.12, -.1], [.17, .46, .14], [0, 0, -s * .18]); blob(g, soft(0xffb6c8), [s * .3, 2.1, -.01], [.09, .32, .06], [0, 0, -s * .18]); });
      const eyes = face(g, ell(hc, HR), { er: .1, gap: .26, v: .04, mouth: 'open', mw: .09, my: .26, bx: .12 });
      const c = puck(.34, .16, R, .5); c.rotation.set(Math.PI / 2 - .15, 0, .1); c.position.set(0, .56, .36); g.add(c);   // hugging a connect-four counter
      const rim = mesh(new T.TorusGeometry(.21, .03, 10, 36), R); rim.position.set(0, .58, .53); rim.rotation.set(-.15, 0, 0); g.add(rim);
      [-1, 1].forEach(s => blob(g, Bl, [s * .3, .64, .5], [.12, .1, .14]));                       // paws on the counter
      blob(g, Wm, [0, .44, -.42], .14);
      [-1, 1].forEach(s => blob(g, Bl, [s * .24, .08, .28], [.15, .09, .19]));
      g.userData.head = [1.5, .86, 0]; return alive(g, eyes);
    },
    // マンカラビ: a round plush beetle carrying a wooden mancala pit full of gem seeds
    gem() {
      const g = new T.Group(), skin = soft(0xffb27a, { under: 0xff8fa8, uk: .45 }), wood = soft(0xc9824a, { under: 0xa8705a, uk: .4, rough: .75, sheen: 0xffe0b0 }), pit = soft(0x8a5a36, { rough: .9, rim: .05 }), dark = soft(0x6e4a3a);
      blob(g, wood, [0, .62, -.35], [.92, .52, .8]);                                                // shell
      const p = mesh(new T.CylinderGeometry(.6, .5, .1, 36), pit); p.position.set(0, 1.08, -.35); g.add(p);
      [0xff7f8e, 0x6cb8ff, 0xffd34f, 0x6edc9e, 0xb39cff, 0xff9fd0, 0x6cb8ff].forEach((c, i) => { const a = i / 6 * Math.PI * 2 + .3, r = i === 6 ? 0 : (i % 2 ? .34 : .22); blob(g, soft(c, { rough: .45, rim: .3, glow: .1 }), [Math.cos(a) * r, 1.15 + (i === 6) * .05, Math.sin(a) * r - .35], .13); });
      const hc = V3(0, .98, .55), HR = [.72, .64, .6];
      blob(g, skin, [hc.x, hc.y, hc.z], HR);
      const eyes = face(g, ell(hc, HR), { er: .11, gap: .24, v: .06, eyes: 'happy', mouth: 'smile', mw: .09, my: .26, bx: .12 });
      [-1, 1].forEach(s => { const an = mesh(new T.CylinderGeometry(.025, .03, .4, 8), dark); an.position.set(s * .24, 1.72, .5); an.rotation.z = -s * .45; g.add(an); blob(g, soft(s > 0 ? 0xff7f8e : 0x6cb8ff, { rough: .45, rim: .3, glow: .1 }), [s * .34, 1.92, .5], .1); });
      for (let i = 0; i < 3; i++) [-1, 1].forEach(s => blob(g, dark, [s * .8, .12, .2 - i * .4], [.16, .08, .1]));
      g.userData.head = [1.1, .98, .3]; return alive(g, eyes);
    },
    // ダイスン: a plush die puppy — its spots are the pips
    dice() { return dicepup(false); },
    // モリフク: a sleepy round owl — the morris board is drawn on its downy belly
    owl() {
      const g = new T.Group(), P = soft(0xb39cff, { under: 0xff9fcf, uk: .5 }), lav = soft(0xf1eaff, { under: 0xd8c4ff, uk: .35 }), O = soft(0xffb547, { under: 0xff8a5a });
      const bc = V3(0, 1.0, 0), BR = [.98, 1.0, .9];
      blob(g, P, [bc.x, bc.y, bc.z], BR);
      const bellyM = decal('mon-mill2', 256, 256, (c, W) => {
        c.clearRect(0, 0, W, W); c.fillStyle = '#fff4e4'; c.beginPath(); c.ellipse(W / 2, W / 2, W / 2 - 6, W / 2 - 6, 0, 0, 7); c.fill();
        c.strokeStyle = '#8a6ad8'; c.lineWidth = 10; c.lineJoin = 'round'; c.strokeRect(58, 58, W - 116, W - 116); c.strokeRect(100, 100, W - 200, W - 200);
        c.beginPath(); c.moveTo(W / 2, 58); c.lineTo(W / 2, 100); c.moveTo(W / 2, W - 58); c.lineTo(W / 2, W - 100); c.moveTo(58, W / 2); c.lineTo(100, W / 2); c.moveTo(W - 58, W / 2); c.lineTo(W - 100, W / 2); c.stroke();
        [[58, 58, '#ffffff'], [W / 2, 58, '#ffffff'], [W - 58, 58, '#ffffff'], [100, W - 100, '#8a6ad8'], [W - 58, W / 2, '#8a6ad8']].forEach(([x, y, f]) => { c.fillStyle = f; c.strokeStyle = '#8a6ad8'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, 17, 0, 7); c.fill(); c.stroke(); });
      });
      const belly = mesh(new T.SphereGeometry(1, 32, 24, Math.PI / 2 - .5, 1.0, Math.PI / 2 + .02, .82), bellyM);
      belly.scale.set(BR[0] * 1.005, BR[1] * 1.005, BR[2] * 1.005); belly.position.copy(bc); noShadow(belly); g.add(belly);
      const fc = V3(0, 1.36, .48), FR = [.62, .42, .4];
      [-1, 1].forEach(s => blob(g, lav, [s * .3, 1.38, .6], [.34, .32, .3]));                    // face discs
      const eyes = face(g, (u, v) => { const s = Math.sign(u) || 1; return ell(V3(s * .3, 1.38, .6), [.34, .32, .3])(u - s * .3, v); }, { er: .12, gap: .3, v: .08, eyes: 'sleepy', mouth: 'none', by: .17, bx: .03 });
      blob(g, O, [0, 1.2, .93], [.08, .1, .07]);                                                     // beak
      [-1, 1].forEach(s => { blob(g, P, [s * .52, 1.92, -.05], [.16, .26, .14], [0, 0, -s * .5]); });   // ear tufts
      [-1, 1].forEach(s => blob(g, soft(0x9a80f0, { under: 0xff9fcf }), [s * .94, .96, 0], [.14, .4, .32], [0, 0, s * .3]));
      [-1, 1].forEach(s => blob(g, O, [s * .3, .06, .42], [.15, .07, .2]));
      const cap = new T.Group(), capM = soft(0x7ec4ff, { under: 0x9a86ff });                       // a little nightcap
      const cone = mesh(new T.ConeGeometry(.36, .7, 32), capM); cone.position.y = .35; cone.rotation.z = -.35; cap.add(cone);
      const band = mesh(new T.TorusGeometry(.34, .08, 12, 36), soft(0xfffaf2)); band.rotation.x = Math.PI / 2; cap.add(band);
      blob(cap, soft(0xfffaf2), [.27, .66, 0], .11);
      cap.position.set(.18, 1.86, -.08); cap.rotation.z = -.35; g.add(cap);
      g.userData.head = [1.4, .95, .2]; return alive(g, eyes);
    },
    // チェッカニ: a plush crab carrying a stacked king checker, claws up and proud of its crown
    crab() {
      const g = new T.Group(), R = soft(0xff7d72, { under: 0xff6aa0, uk: .45 }), Rd = soft(0xf06a64, { under: 0xd860a0 }), Wt = soft(0xfffaf3, { under: 0xffd0dc });
      const s1 = puck(.92, .44, R, .5); s1.position.y = .04; g.add(s1);
      const s2 = puck(.88, .42, R, .5); s2.position.y = .46; g.add(s2);
      [.26, .68].forEach(y => { const r = mesh(new T.TorusGeometry(.6, .035, 10, 48), Rd); r.rotation.x = Math.PI / 2; r.position.y = y + .2; g.add(r); });
      const cr = crown(soft(0xffd65a, { sheen: 0xfff3c0, sheenK: .5, glow: .1, rough: .6 }), soft(0x5ec8ff, { rough: .35, rim: .05 }), .72); cr.position.set(0, .88, -.15); g.add(cr);
      const eyes = [];
      [-1, 1].forEach(s => {
        const st = mesh(new T.CylinderGeometry(.07, .09, .4, 12), R); st.position.set(s * .36, 1.02, .5); st.rotation.z = -s * .2; g.add(st);
        const ec = V3(s * .42, 1.32, .52); blob(g, Wt, [ec.x, ec.y, ec.z], .22);
        eyes.push(stick(g, bead(.1), sph(ec, .22, 0, .02), -.012));
      });
      const fc = V3(0, .67, 0), FR = [.9, .3, .9];
      face(g, ell(fc, FR), { eyes: 'none', gap: .38, er: .1, v: .05, mouth: 'smile', mw: .1, my: .06, by: .02, bx: .1 });
      [-1, 1].forEach(s => {
        blob(g, Rd, [s * .98, .66, .22], [.12, .26, .12], [0, 0, s * .7]);
        const cl = new T.Group(); blob(cl, R, [0, 0, 0], [.26, .3, .22]); blob(cl, R, [s * .1, .3, 0], [.12, .18, .14], [0, 0, -s * .5]);
        cl.position.set(s * 1.16, 1.0, .26); cl.rotation.z = -s * .25; g.add(cl);                 // claws raised
        for (let i = 0; i < 3; i++) blob(g, Rd, [s * .94, .1, -.05 - i * .3], [.2, .07, .08], [0, s * (.2 + i * .25), 0]);
      });
      g.userData.head = [.95, .95, .3]; return alive(g, eyes);
    },
    // タフリン: a plush puffin in a horned viking helmet (hnefatafl's guide)
    puffin() {
      const g = new T.Group(), D = soft(0x2f3550, { under: 0x5a5fa0, uk: .5 }), Wt = soft(0xfffbf4, { under: 0xd8dcff, uk: .4 }), O = soft(0xff8a3a, { under: 0xff6a6a }), Yl = soft(0xffcf4a);
      blob(g, D, [0, .7, 0], [.62, .64, .56]);
      blob(g, Wt, [0, .62, .3], [.44, .48, .32]);                                                  // belly
      const hc = V3(0, 1.56, .02), HR = [.72, .64, .64];
      blob(g, D, [hc.x, hc.y, hc.z], HR);
      const fc = V3(0, 1.52, .22), FR = [.58, .46, .5];
      blob(g, Wt, [fc.x, fc.y, fc.z], FR);                                                          // white face disc
      const eyes = face(g, ell(fc, FR), { er: .1, gap: .27, v: .1, mouth: 'none', by: .2, bx: .12 });
      const bk = new T.Group(), cone = mesh(new T.ConeGeometry(.2, .42, 28), O); cone.rotation.x = Math.PI / 2; cone.scale.set(1, 1, 1.45); bk.add(cone);
      const base = mesh(new T.CylinderGeometry(.205, .205, .08, 28), Yl); base.rotation.x = Math.PI / 2; base.position.z = -.17; base.scale.set(1, 1.45, 1); bk.add(base);
      bk.position.set(0, 1.36, .78); g.add(bk);                                                     // the big striped beak
      [-1, 1].forEach(s => blob(g, D, [s * .62, .78, -.02], [.14, .38, .3], [0, 0, s * .32]));      // wings
      [-1, 1].forEach(s => blob(g, O, [s * .24, .08, .32], [.18, .07, .22]));                       // feet
      const H = new T.Group(), steel = soft(0xc8ccd6, { under: 0x8a92b0, rough: .45, sheenK: .5 }), brass = soft(0xe8b456, { rough: .5 }), horn = soft(0xfff2dc, { under: 0xe8c8a0 });
      const dome = mesh(new T.SphereGeometry(.68, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), steel); dome.scale.set(1.02, .82, 1); H.add(dome);
      const rim = mesh(new T.TorusGeometry(.69, .07, 12, 48), brass); rim.rotation.x = Math.PI / 2; H.add(rim);
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; blob(H, brass, [Math.cos(a) * .7, .02, Math.sin(a) * .7], .055); }   // rivets
      blob(H, brass, [0, .56, 0], [.1, .08, .1]);                                                   // the knob on top
      [-1, 1].forEach(s => {                                                                        // horns: out from the sides, curving up
        const hg = new T.Group(), R = .3, arcM = mesh(new T.TorusGeometry(R, .1, 12, 24, Math.PI / 2), horn); arcM.rotation.z = -Math.PI / 2; arcM.position.y = R; hg.add(arcM);
        const tip = mesh(new T.ConeGeometry(.1, .26, 16), horn); tip.position.set(R, R + .12, 0); hg.add(tip);
        hg.position.set(s * .58, .18, 0); hg.scale.x = s; H.add(hg);
      });
      H.position.set(0, 1.82, -.02); H.rotation.x = -.12; g.add(H);
      g.userData.head = [1.62, 1.0, .1]; return alive(g, eyes);
    },
    // キンダイスン: the rare golden die puppy
    gold() { return dicepup(true); },
  };
  // names / game / one-liners / rarity (N < R < SR < SSR < UR) for the portal gacha and the in-game guide
  const MON_INFO = {
    shogi:  { ja: 'ショウギツネ', en: 'Shogitsune', game: 'shogi', rar: 'SR', desc_ja: '王将の駒をちょこんとかぶったふわふわの狐。先を読むのが大好き。', desc_en: 'A fluffy fox with a king piece perched on its head. Loves reading ahead.' },
    knight: { ja: 'ナイトン', en: 'Knighton', game: 'chess', rar: 'SR', desc_ja: '雲のたてがみのナイトの子馬。台座ごとL字にぴょんと跳ねる。', desc_en: 'A knight pony with a cloud mane — hops in an L, base and all.' },
    disc:   { ja: 'リバガメ', en: 'Flipturtle', game: 'reversi', rar: 'R', desc_ja: '石の甲羅は裏が黒。ひっくり返ると気分も変わる。', desc_en: 'Its disc shell is black underneath; flip it and its mood flips too.' },
    tile:   { ja: 'スウボ', en: 'Numbot', game: 'sudoku', rar: 'R', desc_ja: '数独が得意な小さなロボ。光るバイザーの目でマスを読む。', desc_en: 'A little sudoku robot that reads the grid with its glowing visor.' },
    stone:  { ja: 'ゴイシペン', en: 'Stoneguin', game: 'gomoku', rar: 'R', desc_ja: 'まんまる黒石のペンギン。白石のベレー帽がお気に入り。五つ並ぶと踊りだす。', desc_en: 'A round black-stone penguin in a white-stone beret. Dances when five line up.' },
    dot:    { ja: 'ハコピヨ', en: 'Boxchick', game: 'dots', rar: 'N', desc_ja: '箱のかたちのひよこ。線を引いて箱が閉じると羽をあげて大よろこび。', desc_en: 'A box-shaped chick that cheers, wings up, whenever a box closes.' },
    plop:   { ja: 'ポトンウサ', en: 'Plopbun', game: 'connect4', rar: 'N', desc_ja: 'コマをかかえたうさぎ。ポトンと落として四つそろえる。', desc_en: 'A bunny hugging a counter, ready to plop it in for four in a row.' },
    gem:    { ja: 'マンカラビ', en: 'Gembeetle', game: 'mancala', rar: 'R', desc_ja: '背中のくぼみに宝石の種をためこむ、まるい甲虫。', desc_en: 'A round beetle that hoards gem seeds in the pit on its back.' },
    dice:   { ja: 'ダイスン', en: 'Dicepup', game: 'backgammon', rar: 'N', desc_ja: 'サイコロの子犬。ぶち模様はぜんぶ目の数。', desc_en: 'A dice puppy — every spot on it is a pip.' },
    owl:    { ja: 'モリフク', en: 'Millowl', game: 'morris', rar: 'R', desc_ja: 'おなかにミル盤の模様があるねぼすけフクロウ。三つ並ぶと目をさます。', desc_en: 'A sleepy owl with a mill board on its belly. Wakes up when three line up.' },
    crab:   { ja: 'チェッカニ', en: 'Checkrab', game: 'checkers', rar: 'SR', desc_ja: '二段重ねのキング駒を背負ったカニ。はさみを上げて王冠を自慢する。', desc_en: 'A crab carrying a stacked king checker, claws up to show off its crown.' },
    puffin: { ja: 'タフリン', en: 'Taflin', game: 'tafl', rar: 'R', desc_ja: '角つきかぶとのツノメドリ。王さまを隅まで送りとどけるのが夢。', desc_en: 'A puffin in a horned helmet who dreams of escorting the king to a corner.' },
    gold:   { ja: 'キンダイスン', en: 'Goldpup', game: 'atlas', rar: 'UR', desc_ja: 'めったに出会えない金色のダイスン。ふると幸運が出る。', desc_en: 'A rare golden Dicepup. Shake it and luck comes out.' },
  };

  // post-process: pieces onto the thick base; scenes without a board get a square plinth
  const PLINTH = { vanished: [0x2b3142, 3.9], blackhole: [0x3a2d6e, 3.9], neonmirror: [0x3a1d50, 3.9], random: [0x9a7cff, 3.9], connect4: [0x1f5ed9, 5.2], mancala: [0xb37540, 4.6], sudoku: [0xf4efe6, 3.9], speedsudoku: [0xfff0e2, 3.9], gallery: [0x3b2a22, 3.9], hotaru: [0x4a3322, 3.9], mathcross: [0xf4ecdc, 3.9], samegame: [0xf2eadb, 3.9], jailbreak: [0x3a3f4a, 3.9], hitofude: [0x1b5a44, 3.9], slither: [0xeef1ee, 3.9], mines: [0x8a6440, 3.9], nobiru: [0x41618f, 3.9], hashi: [0xf4e3b8, 3.9], sumcross: [0xf2e4cc, 3.9], quilt: [0xead7bd, 3.9], zeroone: [0x283b3e, 3.9], pearl: [0xf1ddd5, 3.9], potion: [0xeadcf2, 3.9], solitaire: [0x22704a, 3.9], poker: [0x1f1f24, 3.9], baccarat: [0x3d0f1a, 3.9], guandan: [0x7a1620, 3.9], bridge: [0x3b2266, 3.9], hanafuda: [0x17435a, 3.9], hearts: [0x10295f, 3.9], liarsdice: [0x5a3420, 3.9], blackjack: [0x0b3a3a, 3.9] };
  const FIX = {};
  Object.keys(ICONS).forEach(id => {
    FIX[id] = () => {
      const g = ICONS[id]();
      if (PLINTH[id]) {
        const [col, size] = PLINTH[id], wrap = new T.Group(), pl = rbox(size, BASE_H, size, .34, id === 'mancala' ? M({ map: softWood('icpl', '#d39a5c', '#8a5a2a'), roughness: .5 }) : id === 'liarsdice' ? M({ map: X.wood('icpl-wal', '#6a4128', '#3a2214'), roughness: .42 }) : gloss(col), true);
        g.position.y = BASE_H; pl.userData.part = 'base'; wrap.add(pl, g); return wrap;
      }
      const lift = g.userData.lift || 0;
      g.children.forEach((c, i) => { if (i >= 2) c.position.y += lift; });
      return g;
    };
  });
  // building kit for other creature files (atlas/avatars3d.js and atlas/avatars/*.js)
  const KIT = { T, X, M, mesh, C, gloss, rbox, puck, ball, V3, soft, blob, sq, sqs, sph, ell, flat, hugDecal, stick, bead, arc, face, crown, alive, decal, sparkle, noShadow, inkM, INK, blushTex, shogiPiece };
  window.Icons3D = { PIECES, ICONS: FIX, MONS, MON_INFO, KIT, ready: () => Promise.all(shWait) };
})();
