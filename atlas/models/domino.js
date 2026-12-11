/* =====================================================================
   ドミノ on the 3D table (2026-11-30).
   · The tiles: a thick bar with rounded corners and softly bevelled edges, a divider line across the middle and a brass
     spinner pin in it, the pips drilled into the face and filled with colour (the face's picture and a height map from one
     canvas atlas per set: the lighting falls into the pips). Six sets (Table3D.PIECES.domino, 'atlas-domino-pc3'):
       ivory    象牙風      warm ivory, black pips, brass pin (the default)
       ebony    黒檀と象嵌  black ebony with inlaid mother-of-pearl pips, brass pin
       cafe     カリブのカフェ  chunky white café tiles with a colour for each number (as on the bar tables of Havana)
       acrylic  二層アクリル    white over jade-green layered acrylic, glossy
       bakelite ベークライト    butterscotch marbled Bakelite of the 1940s, black pips
       marble   大理石と金      white veined marble, gold leaf pips
   · The table insert (Table3D.BOARDS.domino, 'atlas-domino-look'): cafe (the turquoise painted planks of a Caribbean café,
     the default) · felt (green baize in a walnut rail) · walnut · leather (oxblood leather with gold tooling) · talavera
     (Mexican tiles) · slate (a blackboard slate with chalk lines).
   Registers: Table3D.MODELS.domino(live) and Table3D.domino = { U (tile unit), AREA, tile(id, set?) → Group, set(), look(),
     back(set) … }. The board's userData: { top, u, area: { w, h } (layout units), xz(lx, ly) → [x, z], seatXZ(seat, n, i, m) }
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const LO = () => !!(X.coarse || X.lite);
  const E = () => window.DominoEngine;
  const U = .44, TL = 2 * U, TW = U, TH = .19;   // a layout unit (one tile is 1 × 2), the tile's length · width · thickness
  const AREA = { w: 24, h: 16 };               // the layout's bounds in units (card/domino/layout.js)
  const MW = 13.2, MD = 10.2, MH = .16;        // the insert (mat) and its rail
  const SETS = ['ivory', 'ebony', 'cafe', 'acrylic', 'bakelite', 'marble'];
  const LOOKS = ['cafe', 'felt', 'walnut', 'leather', 'talavera', 'slate'];
  const setNow = () => { try { const P = X.PIECES && X.PIECES.domino; const k = P ? P.get() : localStorage.getItem('atlas-domino-pc3'); return SETS.includes(k) ? k : 'ivory'; } catch (e) { return 'ivory'; } };
  const lookNow = () => { try { const B = X.BOARDS && X.BOARDS.domino; const k = B ? B.get() : localStorage.getItem('atlas-domino-look'); return LOOKS.includes(k) ? k : 'cafe'; } catch (e) { return 'cafe'; } };
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  const geos = {}, geo = (k, f) => geos[k] || (geos[k] = f());

  /* ---------- the pips ---------- */
  // where the pips of 0–6 lie in a half (a 3 × 3 grid, u in 0..1 across, v in 0..1 along)
  const PIP = { 0: [], 1: [[.5, .5]], 2: [[.25, .25], [.75, .75]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.25, .25], [.75, .25], [.25, .75], [.75, .75]],
    5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], 6: [[.25, .22], [.75, .22], [.25, .5], [.75, .5], [.25, .78], [.75, .78]] };
  // the café set's colours by number (the usual colour-dot set: 1 blue … 6 green)
  const CAFE = ['#000', '#2b6fd6', '#e8452c', '#1e9a55', '#e0a21b', '#8a3fc2', '#13a3a8'];
  // double twelve (メキシカン・トレイン, 2026-11-30): 0–6 as above, 7–12 on a 3 × 4 grid; every number has its colour
  const PIP12 = (() => { const P = {}; for (let v = 0; v <= 6; v++) P[v] = PIP[v]; const C = [.12, .5, .88], R4 = [.1, .37, .63, .9];
    P[7] = PIP[6].concat([[.5, .5]]); P[8] = [[.12, .12], [.5, .12], [.88, .12], [.12, .5], [.88, .5], [.12, .88], [.5, .88], [.88, .88]];
    P[9] = P[8].concat([[.5, .5]]); P[10] = [0, 2].flatMap(c => R4.map(r => [C[c], r])).concat([[.5, .37], [.5, .63]]);
    P[11] = [0, 2].flatMap(c => R4.map(r => [C[c], r])).concat([[.5, .1], [.5, .5], [.5, .9]]); P[12] = [0, 1, 2].flatMap(c => R4.map(r => [C[c], r])); return P; })();
  const COL12 = ['#000', '#2b6fd6', '#1e9a55', '#e8452c', '#7a4a2a', '#e0a21b', '#8a3fc2', '#e8661b', '#1d2a6b', '#5a8a1f', '#d63a8c', '#13a3a8', '#5d6470'];
  const rnd = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  /* a set's look: face(c, x, y, w, h, R) the face colour under the pips · pip(c, x, y, r, v) one pip · line the divider
     · body { c, r, m, cc } the tile's material · back the back's colour (null: as the body) · band: a second layer (acrylic) */
  const SKIN = {
    ivory: { face(c, x, y, w, h, R) { const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#fbf3df'); g.addColorStop(.5, '#f4e8cc'); g.addColorStop(1, '#efe0bf'); c.fillStyle = g; c.fillRect(x, y, w, h);
        c.globalAlpha = .07; c.strokeStyle = '#b58f52'; c.lineWidth = 1; for (let i = 0; i < 10; i++) { const yy = y + R() * h; c.beginPath(); c.moveTo(x, yy); c.bezierCurveTo(x + w * .3, yy + (R() - .5) * 8, x + w * .6, yy + (R() - .5) * 8, x + w, yy + (R() - .5) * 6); c.stroke(); } c.globalAlpha = 1; },
      ink: '#15110c', rim: 'rgba(110,80,40,.55)', line: '#3a2c1a', body: { c: '#f1e4c4', r: .42, cc: .35 }, back: '#efe1c2' },
    ebony: { face(c, x, y, w, h, R) { c.fillStyle = '#1b1411'; c.fillRect(x, y, w, h); c.globalAlpha = .16; for (let i = 0; i < 26; i++) { c.strokeStyle = R() < .5 ? '#3d2a20' : '#0a0706'; c.lineWidth = 1 + R() * 2; const xx = x + R() * w; c.beginPath(); c.moveTo(xx, y); c.bezierCurveTo(xx + (R() - .5) * 10, y + h * .3, xx + (R() - .5) * 10, y + h * .7, xx + (R() - .5) * 8, y + h); c.stroke(); } c.globalAlpha = 1; },
      pearl: true, ink: '#f4f0ea', rim: 'rgba(0,0,0,.7)', line: '#c9a24e', body: { c: '#201714', r: .3, cc: .6 }, back: '#1d1512' },
    cafe: { face(c, x, y, w, h) { c.fillStyle = '#fbfaf6'; c.fillRect(x, y, w, h); },
      color: v => CAFE[v], ink: '#222', rim: 'rgba(0,0,0,.35)', line: '#b9b3a6', body: { c: '#f7f5ef', r: .35, cc: .5 }, back: '#f4f1ea', big: 1.12 },
    acrylic: { face(c, x, y, w, h) { const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f1f3f1'); c.fillStyle = g; c.fillRect(x, y, w, h); },
      ink: '#0f5a4b', rim: 'rgba(0,40,30,.4)', line: '#7fb8a8', body: { c: '#fbfbf8', r: .18, cc: 1 }, band: '#1f9c7c', back: '#1f9c7c' },
    bakelite: { face(c, x, y, w, h, R) { c.fillStyle = '#e8a33a'; c.fillRect(x, y, w, h); for (let i = 0; i < 9; i++) { const g = c.createRadialGradient(x + R() * w, y + R() * h, 2, x + R() * w, y + R() * h, w * (.4 + R() * .6)); g.addColorStop(0, R() < .5 ? 'rgba(255,214,120,.55)' : 'rgba(170,82,14,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x, y, w, h); } },
      ink: '#1a0f06', rim: 'rgba(80,30,0,.55)', line: '#5a3008', body: { c: '#de9632', r: .3, cc: .8 }, back: '#d48b2c' },
    marble: { face(c, x, y, w, h, R) { c.fillStyle = '#f2f1ee'; c.fillRect(x, y, w, h); for (let i = 0; i < 9; i++) { c.strokeStyle = `rgba(95,95,110,${.22 + R() * .3})`; c.lineWidth = 1 + R() * 2.4; let xx = x + R() * w, yy = y; c.beginPath(); c.moveTo(xx, yy); for (let k = 0; k < 8; k++) { xx += (R() - .5) * w * .5; yy += h / 8; c.lineTo(xx, yy); } c.stroke(); } },
      gold: true, ink: '#b8872a', rim: 'rgba(70,45,5,.6)', line: '#b8872a', body: { c: '#eeedea', r: .22, cc: .7 }, back: '#e9e8e4' },
  };
  // the face atlas of a set: 7 × 4 cells (tile ids in order), each cell one tile's face (a on the left half, b on the right)
  const CW = () => LO() ? 192 : 288, CH = () => CW() / 2;
  function drawPip(c, S, x, y, r, v, height) {
    if (height) { const g = c.createRadialGradient(x, y, r * .1, x, y, r); g.addColorStop(0, '#000'); g.addColorStop(.75, '#3a3a3a'); g.addColorStop(1, '#ffffff'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); return; }
    const col = S.color ? S.color(v) : S.ink;
    // the drilled rim (a dark crescent at the top-left, a highlight at the bottom-right), then the fill
    c.fillStyle = S.rim; c.beginPath(); c.arc(x - r * .06, y - r * .08, r * 1.08, 0, 7); c.fill();
    if (S.pearl) { const g = c.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#e8f0f4'); g.addColorStop(.7, '#d9d2e6'); g.addColorStop(1, '#b9c9cf'); c.fillStyle = g; }
    else if (S.gold) { const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#f6d77a'); g.addColorStop(.35, '#c08a24'); g.addColorStop(.7, '#7a4e0c'); g.addColorStop(1, '#d9a640'); c.fillStyle = g; }
    else { const g = c.createRadialGradient(x + r * .2, y + r * .25, r * .05, x, y, r * .95); g.addColorStop(0, shade(col, .08)); g.addColorStop(1, shade(col, -.3)); c.fillStyle = g; }
    c.beginPath(); c.arc(x, y, r * .9, 0, 7); c.fill();
    // a drilled hole, not a bead (2026-11-30): the wall nearest the light (top-left) is in shadow, the far wall (bottom-right)
    // catches a thin sliver of light just inside the rim; outside, the rim's lip shows a faint highlight on the far side
    c.save(); c.beginPath(); c.arc(x, y, r * .9, 0, 7); c.clip();
    c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.arc(x, y, r * .9, 0, 7); c.arc(x + r * .26, y + r * .3, r * .82, 0, 7, true); c.fill();
    c.strokeStyle = S.pearl || S.gold ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.28)'; c.lineWidth = Math.max(1, r * .12); c.beginPath(); c.arc(x, y, r * .8, Math.PI * .05, Math.PI * .55); c.stroke();
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = Math.max(1, r * .1); c.beginPath(); c.arc(x, y, r * 1.02, Math.PI * .05, Math.PI * .6); c.stroke();
  }
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + ((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1); }
  function drawFace(c, S, id, x0, y0, W, H, height, R, ab) {
    const [a, b] = ab || (E() ? E().TILES[id] : [0, 0]);
    if (height) { c.fillStyle = '#ffffff'; c.fillRect(x0, y0, W, H); } else S.face(c, x0, y0, W, H, R);
    // the divider: a thin engraved line across the middle
    const mx = x0 + W / 2;
    if (height) { c.fillStyle = '#5a5a5a'; c.fillRect(mx - W * .006, y0 + H * .1, W * .012, H * .8); }
    else { c.strokeStyle = S.line; c.lineWidth = Math.max(1.5, W * .011); c.beginPath(); c.moveTo(mx, y0 + H * .09); c.lineTo(mx, y0 + H * .91); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(mx + W * .007, y0 + H * .1); c.lineTo(mx + W * .007, y0 + H * .9); c.stroke(); }
    const big = S.big || 1, pr = H * .098 * big;
    if (ab) {   // a double-twelve face (メキシカン・トレイン): up to 12 pips a half, smaller as they crowd, coloured by number
      [[a, x0], [b, x0 + W / 2]].forEach(([v, hx]) => PIP12[v].forEach(([pu, pv]) => {
        const px = hx + W / 2 * (.12 + pv * .76), py = y0 + H * (.12 + pu * .76), S2 = Object.assign({}, S, { color: () => COL12[v] });
        drawPip(c, S2, px, py, pr * (v > 9 ? .62 : v > 6 ? .7 : .86), v, height);
      }));
      return;
    }
    [[a, x0], [b, x0 + W / 2]].forEach(([v, hx]) => PIP[v].forEach(([pu, pv]) => {
      // (the 3 × 3 grid of a half: v runs along the tile (x), u across (y)); keep the pips clear of the divider and the edge
      const px = hx + W / 2 * (.16 + pv * .68), py = y0 + H * (.16 + pu * .68);
      drawPip(c, S, px, py, pr, v, height);
    }));
  }
  function atlas(set, height) {
    const S = SKIN[set], cw = CW(), ch = CH(), key = 'dmA' + (height ? 'h' : '') + set + cw;
    const t = X.canvasTex(key, cw * 7, ch * 4, (c) => { const R = rnd(set.length * 77 + 5); for (let id = 0; id < 28; id++) { const cx = id % 7, cy = Math.floor(id / 7); c.save(); c.beginPath(); c.rect(cx * cw, cy * ch, cw, ch); c.clip(); drawFace(c, S, id, cx * cw, cy * ch, cw, ch, height, R); c.restore(); } });
    if (height) t.encoding = T().LinearEncoding;
    t.anisotropy = 8;
    return t;
  }

  // the double-twelve atlas (メキシカン・トレイン): 13 × 7 cells, ids of MexTrain.TILES in order
  const MT = () => window.MexTrain;
  function atlas12(set, height) {
    const S = SKIN[set], cw = LO() ? 128 : 192, ch = cw / 2, key = 'dmA12' + (height ? 'h' : '') + set + cw;
    const t = X.canvasTex(key, cw * 13, ch * 7, (c) => { const R = rnd(set.length * 91 + 3), TS = MT().TILES; for (let id = 0; id < 91; id++) { const cx = id % 13, cy = Math.floor(id / 13); c.save(); c.beginPath(); c.rect(cx * cw, cy * ch, cw, ch); c.clip(); drawFace(c, S, id, cx * cw, cy * ch, cw, ch, height, R, TS[id]); c.restore(); } });
    if (height) t.encoding = T().LinearEncoding;
    t.anisotropy = 8;
    return t;
  }
  function faceGeo12(id) {
    return geo('dmFace12_' + id, () => {
      const TT = T(), g = new TT.PlaneGeometry(TL - .06, TW - .05); g.rotateX(-Math.PI / 2);
      const cx = id % 13, cy = Math.floor(id / 13), UV = g.attributes.uv;
      for (let i = 0; i < UV.count; i++) { const u = UV.getX(i), v = UV.getY(i); UV.setXY(i, (cx + u) / 13, 1 - (cy + (1 - v)) / 7); }
      UV.needsUpdate = true; return g;
    });
  }
  function face12Mat(set) {
    return mat('dmM12' + set, () => { const S = SKIN[set]; return X.M({ map: atlas12(set, false), roughness: S.body.r + .06, metalness: 0, clearcoat: S.body.cc, clearcoatRoughness: .22, bumpMap: atlas12(set, true), bumpScale: LO() ? 1.4 : 2.4, envMapIntensity: .5 }); });
  }
  // a double-twelve tile: the same body, the double-twelve face (userData.mt = true)
  function tile12(id, set) {
    set = SETS.includes(set) ? set : setNow();
    const g = tile(0, set), f = g.userData.face; f.geometry = faceGeo12(id); f.material = face12Mat(set);
    g.userData = { id, set, face: f, tile: true, mt: true };
    return g;
  }

  /* ---------- the tile ---------- */
  // the body: a rounded rectangle (long axis x) extruded upward with a soft bevel, its top at y = TH, its bottom at y = 0
  function bodyGeo(h, inset) {
    return geo('dmBody' + h + (inset || 0) + (LO() ? 'l' : ''), () => {
      const TT = T(), w = TL / 2 - (inset || 0), d = TW / 2 - (inset || 0), r = .07, s = new TT.Shape();
      s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d); s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d);
      const bv = .028, g = new TT.ExtrudeGeometry(s, { depth: h - bv * 2, bevelEnabled: true, bevelThickness: bv, bevelSize: bv * .9, bevelSegments: LO() ? 2 : 3, curveSegments: LO() ? 3 : 5 });
      g.rotateX(-Math.PI / 2); g.translate(0, bv, 0); g.computeVertexNormals(); return g;
    });
  }
  // the face: a flat plane on the top, its UVs in the set's atlas cell
  function faceGeo(id) {
    return geo('dmFace' + id, () => {
      const TT = T(), g = new TT.PlaneGeometry(TL - .06, TW - .05); g.rotateX(-Math.PI / 2);
      const cx = id % 7, cy = Math.floor(id / 7), UV = g.attributes.uv;
      for (let i = 0; i < UV.count; i++) { const u = UV.getX(i), v = UV.getY(i); UV.setXY(i, (cx + u) / 7, 1 - (cy + (1 - v)) / 4); }
      UV.needsUpdate = true; return g;
    });
  }
  const pinGeo = () => geo('dmPin', () => { const q = new (T().SphereGeometry)(.032, LO() ? 10 : 14, 6, 0, Math.PI * 2, 0, Math.PI / 2); q.scale(1, .55, 1); return q; });
  const lin = c => new (T().Color)(c);
  function setMats(set) {
    return mat('dmM' + set, () => {
      const S = SKIN[set], TT = T();
      const body = X.M({ color: S.body.c, roughness: S.body.r, metalness: 0, clearcoat: S.body.cc, clearcoatRoughness: .25, bump: false, envMapIntensity: .55 });
      const map = atlas(set, false), hmap = atlas(set, true);
      const face = X.M({ map, roughness: S.body.r + .06, metalness: 0, clearcoat: S.body.cc, clearcoatRoughness: .22, bumpMap: hmap, bumpScale: LO() ? 1.4 : 2.4, envMapIntensity: .5 });
      const band = S.band ? X.M({ color: S.band, roughness: .2, metalness: 0, clearcoat: 1, clearcoatRoughness: .15, bump: false }) : null;
      const back = S.back && !S.band ? X.M({ color: S.back, roughness: S.body.r + .05, metalness: 0, clearcoat: S.body.cc * .8, bump: false }) : null;
      const pin = X.M({ color: S.gold || set === 'marble' ? '#d8ad55' : '#c9a24e', roughness: .25, metalness: 1, bump: false, envMapIntensity: 1.4 });
      const glow = new TT.MeshBasicMaterial({ color: 0x3df59a, transparent: true, opacity: .0, depthWrite: false });
      void lin;
      return { body, face, band, back, pin, glow };
    });
  }
  /* a tile: Group with the long axis along x, the face (a on −x, b on +x) on top (y = TH), lying on y = 0.
     userData: { id, set, face (Mesh) } */
  function tile(id, set) {
    set = SETS.includes(set) ? set : setNow();
    const TT = T(), M = setMats(set), S = SKIN[set], g = new TT.Group();
    let body;
    if (S.band) {   // two layers: white face half over the coloured back half
      body = new TT.Mesh(bodyGeo(TH * .55), M.body); body.position.y = TH * .45; const lo = new TT.Mesh(bodyGeo(TH * .5), M.band); g.add(lo); lo.castShadow = true; lo.receiveShadow = true;
    } else body = new TT.Mesh(bodyGeo(TH), M.body);
    body.castShadow = true; body.receiveShadow = true; g.add(body);
    const f = new TT.Mesh(faceGeo(id), M.face); f.position.y = TH + .002; f.receiveShadow = true; g.add(f);
    const pin = new TT.Mesh(pinGeo(), M.pin); pin.position.y = TH + .002; pin.castShadow = false; g.add(pin);
    g.userData = { id, set, face: f, tile: true };
    return g;
  }

  /* ---------- the table insert ---------- */
  const LOOK = {
    cafe: { top(c, W, H, R) {   // weathered turquoise planks: paint over wood, worn at the edges, nail heads
        const n = 7, ph = H / n; for (let i = 0; i < n; i++) { const y = i * ph; const g = c.createLinearGradient(0, y, 0, y + ph); g.addColorStop(0, '#3aa7a4'); g.addColorStop(.5, '#2f9c9b'); g.addColorStop(1, '#2a8f90'); c.fillStyle = g; c.fillRect(0, y, W, ph);
          for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(${R() < .5 ? '196,150,96' : '120,84,52'},${.12 + R() * .3})`; const x = R() * W, yy = y + R() * ph, w = 8 + R() * 70; c.beginPath(); c.ellipse(x, yy, w, 1 + R() * 3, 0, 0, 7); c.fill(); }
          c.fillStyle = 'rgba(255,255,255,.05)'; for (let k = 0; k < 120; k++) c.fillRect(R() * W, y + R() * ph, 1 + R() * 6, 1);
          c.fillStyle = 'rgba(10,40,40,.75)'; c.fillRect(0, y, W, 3); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, y + 3, W, 1);
          [W * .06, W * .94].forEach(x => { c.fillStyle = '#4a3b2a'; c.beginPath(); c.arc(x, y + ph / 2, 4, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(x - 1, y + ph / 2 - 1, 1.5, 0, 7); c.fill(); }); } },
      rail: { c: '#e9dcc0', r: .6 }, rough: .82, line: 'rgba(255,255,255,.16)' },
    felt: { top(c, W, H, R) { c.fillStyle = '#1f6b47'; c.fillRect(0, 0, W, H); const img = c.getImageData(0, 0, W, H), d = img.data; for (let i = 0; i < d.length; i += 4) { const k = (R() - .5) * 18; d[i] += k * .5; d[i + 1] += k; d[i + 2] += k * .5; } c.putImageData(img, 0, 0);
        const g = c.createRadialGradient(W / 2, H / 2, H * .2, W / 2, H / 2, W * .7); g.addColorStop(0, 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); c.fillStyle = g; c.fillRect(0, 0, W, H); },
      rail: { c: '#5a3417', r: .35, cc: .6 }, rough: .95, line: 'rgba(230,210,140,.22)' },
    walnut: { top(c, W, H, R) { c.fillStyle = '#6b4227'; c.fillRect(0, 0, W, H); for (let i = 0; i < 140; i++) { c.strokeStyle = `rgba(${R() < .5 ? '40,22,10' : '150,100,60'},${.08 + R() * .18})`; c.lineWidth = .7 + R() * 2.4; const y = R() * H; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= W; x += W / 10) c.lineTo(x, y + Math.sin(x / W * 6 + i) * 6 + (R() - .5) * 3); c.stroke(); }
        c.strokeStyle = '#c9a25a'; c.lineWidth = 5; c.strokeRect(W * .03, H * .04, W * .94, H * .92); c.strokeStyle = '#2a170b'; c.lineWidth = 2; c.strokeRect(W * .035, H * .047, W * .93, H * .906); },
      rail: { c: '#3c2414', r: .3, cc: .8 }, rough: .45, cc: .5, line: 'rgba(240,210,150,.16)' },
    leather: { top(c, W, H, R) { const g = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * .65); g.addColorStop(0, '#7a1f22'); g.addColorStop(1, '#4e1214'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        const img = c.getImageData(0, 0, W, H), d = img.data; for (let i = 0; i < d.length; i += 4) { const k = (R() - .5) * 14; d[i] += k; d[i + 1] += k * .6; d[i + 2] += k * .6; } c.putImageData(img, 0, 0);
        c.strokeStyle = '#d6b060'; c.lineWidth = 4; c.strokeRect(W * .04, H * .055, W * .92, H * .89); c.lineWidth = 1.5; c.strokeRect(W * .052, H * .07, W * .896, H * .86);
        c.fillStyle = '#d6b060'; for (let i = 0; i < 4; i++) { const x = i % 2 ? W * .052 : W * .948, y = i < 2 ? H * .07 : H * .93; c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillRect(-7, -7, 14, 14); c.restore(); } },
      rail: { c: '#2a0c0d', r: .4, cc: .5 }, rough: .62, line: 'rgba(230,190,110,.14)' },
    talavera: { top(c, W, H, R) {   // Puebla tiles: blue on white, 2 cm grout
        const n = 12, s = W / n; c.fillStyle = '#d9d2c3'; c.fillRect(0, 0, W, H);
        for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) { const p = 3, g = c.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, '#fbf8ef'); g.addColorStop(1, '#efe8d6'); c.fillStyle = g; c.fillRect(x + p, y + p, s - 2 * p, s - 2 * p);
          const cx = x + s / 2, cy = y + s / 2; c.strokeStyle = '#1f4fa0'; c.fillStyle = '#1f4fa0'; c.lineWidth = s * .045;
          c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; c.moveTo(cx, cy); c.quadraticCurveTo(cx + Math.cos(a + .4) * s * .3, cy + Math.sin(a + .4) * s * .3, cx + Math.cos(a) * s * .38, cy + Math.sin(a) * s * .38); } c.stroke();
          c.beginPath(); c.arc(cx, cy, s * .09, 0, 7); c.fillStyle = '#e8a22a'; c.fill();
          [[x + p, y + p], [x + s - p, y + p], [x + p, y + s - p], [x + s - p, y + s - p]].forEach(([qx, qy]) => { c.fillStyle = '#1f4fa0'; c.beginPath(); c.arc(qx, qy, s * .12, 0, 7); c.fill(); }); } },
      rail: { c: '#8a4a26', r: .5 }, rough: .3, cc: .7, line: 'rgba(31,79,160,.18)' },
    slate: { top(c, W, H, R) { c.fillStyle = '#2a2f33'; c.fillRect(0, 0, W, H); const img = c.getImageData(0, 0, W, H), d = img.data; for (let i = 0; i < d.length; i += 4) { const k = (R() - .5) * 12; d[i] += k; d[i + 1] += k; d[i + 2] += k; } c.putImageData(img, 0, 0);
        c.strokeStyle = 'rgba(240,240,230,.18)'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(W * .05, H * (.08 + i * .01)); c.lineTo(W * .95, H * (.08 + i * .012)); c.stroke(); }
        c.font = `${H * .045}px "Comic Sans MS", "Chalkboard SE", cursive`; c.fillStyle = 'rgba(240,240,230,.26)'; c.fillText('I I I I  I I', W * .07, H * .95); c.fillText('I I I', W * .82, H * .95); },
      rail: { c: '#6a4a2c', r: .55 }, rough: .9, line: 'rgba(240,240,230,.12)' },
  };
  function matTop(look) {
    const L = LOOK[look], PX = LO() ? 72 : 120;
    return X.canvasTex('dmTop' + look + PX, Math.round(MW * PX), Math.round(MD * PX), (c, W, H) => { H = H || Math.round(MD * PX); L.top(c, W, H, rnd(look.length * 31 + 7));
      // the play area: a faint line round it (where the line of tiles runs)
      const aw = AREA.w * U * PX, ah = AREA.h * U * PX, ax = (W - aw) / 2, ay = (H - ah) / 2 - .3 * PX; c.strokeStyle = L.line; c.lineWidth = Math.max(2, PX * .02); c.setLineDash([PX * .12, PX * .1]);
      const r = PX * .3; c.beginPath(); c.moveTo(ax + r, ay); c.arcTo(ax + aw, ay, ax + aw, ay + ah, r); c.arcTo(ax + aw, ay + ah, ax, ay + ah, r); c.arcTo(ax, ay + ah, ax, ay, r); c.arcTo(ax, ay, ax + aw, ay, r); c.stroke(); c.setLineDash([]); });
  }
  const AREA_Z = -.3;   // the play area sits a little toward the far side (the player's hand takes the near edge)
  function board(look) {
    look = LOOKS.includes(look) ? look : lookNow();
    const TT = T(), L = LOOK[look], g = new TT.Group();
    const top = new TT.Mesh(geo('dmMatTop', () => { const p = new TT.PlaneGeometry(MW, MD); p.rotateX(-Math.PI / 2); return p; }), mat('dmMatM' + look, () => X.M({ map: matTop(look), roughness: L.rough, clearcoat: L.cc || 0, clearcoatRoughness: .4, bumpScale: .004, envMapIntensity: .3 })));
    top.position.y = MH + .004; top.receiveShadow = true; g.add(top);
    // the rail round the insert (a rounded frame) and the slab under it
    const rail = geo('dmRail', () => { const o = new TT.Shape(), w = MW / 2 + .34, d = MD / 2 + .34, r = .45; o.moveTo(-w + r, -d); o.lineTo(w - r, -d); o.quadraticCurveTo(w, -d, w, -d + r); o.lineTo(w, d - r); o.quadraticCurveTo(w, d, w - r, d); o.lineTo(-w + r, d); o.quadraticCurveTo(-w, d, -w, d - r); o.lineTo(-w, -d + r); o.quadraticCurveTo(-w, -d, -w + r, -d);
      const h = new TT.Path(), iw = MW / 2, id = MD / 2; h.moveTo(-iw, -id); h.lineTo(-iw, id); h.lineTo(iw, id); h.lineTo(iw, -id); h.closePath(); o.holes.push(h);
      const e = new TT.ExtrudeGeometry(o, { depth: MH + .02, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: LO() ? 2 : 4, curveSegments: LO() ? 6 : 12 }); e.rotateX(-Math.PI / 2); e.translate(0, .02, 0); return e; });
    const rm = new TT.Mesh(rail, mat('dmRailM' + look, () => X.M({ color: L.rail.c, roughness: L.rail.r, clearcoat: L.rail.cc || 0, clearcoatRoughness: .3, bump: false }))); rm.castShadow = true; rm.receiveShadow = true; g.add(rm);
    const slab = new TT.Mesh(geo('dmSlab', () => new TT.BoxGeometry(MW, MH, MD)), mat('dmSlabM' + look, () => X.M({ color: L.rail.c, roughness: .7, bump: false }))); slab.position.y = MH / 2; slab.receiveShadow = true; g.add(slab);
    const Y = MH + .005;
    g.userData = { gameId: 'domino', top: Y, u: U, area: AREA, look, w: MW + .7, d: MD + .7, areaZ: AREA_Z,
      xz: (lx, ly) => [lx * U, AREA_Z + ly * U] };
    return g;
  }

  /* ---------- the showcase: a game half played ---------- */
  X.MODELS.domino = function (live) {
    const g = board(lookNow());
    if (live || !E() || !window.DominoLayout) return g;
    // a hand of All Fives well under way (the same every time: a fixed deal, the computer players with a fixed seed)
    const D = E(), M = D.newMatch({ rule: 'fives', players: 2 }), r = D.rng(23), G = D.newHand(M, r);
    const AIm = window.DominoAI;
    for (let k = 0, plays = 0; k < 60 && plays < 13 && !G.over; k++) { const L = D.legal(G), m = L.length > 1 && AIm ? AIm.choose(G, 8, r) : L[0]; if (m.t === 'play') { if (G.hands[G.turn].length <= 1) break; plays++; } D.apply(G, m); }
    const P = window.DominoLayout.place(G, AREA), set = setNow();
    for (const p of P) { const t = tile(p.id, set); pose(t, p); g.add(t); }
    // the hands: the near one face up leaning toward you, the far one standing with its backs
    const near = G.hands[0], far = G.hands[1];
    near.forEach((id, i) => { const t = tile(id, set); handPose(t, 'S', i, near.length, true); g.add(t); });
    far.forEach((id, i) => { const t = tile(id, set); handPose(t, 'N', i, far.length, false); g.add(t); });
    g.scale.setScalar(.78);
    return g;
  };
  // lay a tile at its place in the layout (p from DominoLayout.place): the half with the tile's lower number toward h of that value
  function pose(t, p, y) {
    t.scale.setScalar(1);
    const D = E(), [a] = D.TILES[p.id], [x1, z1] = [p.h1[0] * U, AREA_Z + p.h1[1] * U], [x2, z2] = [p.h2[0] * U, AREA_Z + p.h2[1] * U];
    // the tile's −x half shows a: point −x toward the half whose value is a
    const toA = p.h1[2] === a ? [x1 - x2, z1 - z2] : [x2 - x1, z2 - z1];
    t.rotation.set(0, Math.atan2(toA[1], -toA[0]), 0);
    t.position.set(p.cx * U, (y || 0) + MH + .001, AREA_Z + p.cy * U);
  }
  // a hand tile: seat 0 (you) at the near edge, leaning back toward you, face up; the others standing on their long edge, backs
  // toward the middle (face toward their owner). seats by count: 2 → [near, far], 3 → [near, left, right]… n ↦ places round
  // turn a tile so that its long axis (local x) points along L and its face (local y) along F
  function orient(t, L, F) {
    const TT = T(), x = new TT.Vector3(...L).normalize(), y = new TT.Vector3(...F).normalize(), z = new TT.Vector3().crossVectors(x, y);
    t.quaternion.setFromRotationMatrix(new TT.Matrix4().makeBasis(x, y, z)); return t;
  }
  const TILT = .62, HS = 1.28;   // your hand leans back this far from upright toward you (radians from flat)
  const SIDE = { S: [0, 1], N: [0, -1], W: [-1, 0], E: [1, 0] };   // the way from the middle to each side (x, z)
  // sides: 'S' (you, the near edge: face up, leaning back toward you) · 'N' · 'W' · 'E' (standing up, the faces toward their
  // owner — you see the backs). i of m tiles, spread along the side
  function handPose(t, side, i, m, faceUp, lift) {
    t.scale.setScalar(1);
    const gap = side === 'S' ? TW + .085 : TW + .045, span = (m - 1) * gap, o = -span / 2 + i * gap, y0 = MH + .001 + (lift || 0);
    if (side === 'S') {
      if (faceUp === false) { t.position.set(o, y0 + TH, MD / 2 - .7); return orient(t, [0, 0, -1], [0, -1, 0]); }
      const sa = Math.sin(TILT), ca = Math.cos(TILT); t.scale.setScalar(HS); t.position.set(o * HS, y0 + sa * TL / 2 * HS + .01, MD / 2 - .78); return orient(t, [0, sa, -ca], [0, ca, sa]); }
    const [dx, dz] = SIDE[side];
    if (side === 'N') t.position.set(-o, y0 + TL / 2, -MD / 2 + .5);
    else t.position.set(dx * (MW / 2 - .5), y0 + TL / 2, AREA_Z + (side === 'W' ? -o : o));
    return orient(t, [0, 1, 0], [dx, 0, dz]);
  }
  // a hand laid down face up at the end of the hand (in front of its owner, inside the mat)
  function shownPose(t, side, i, m) {
    t.scale.setScalar(1);
    const gap = TW + .05, span = (m - 1) * gap, o = -span / 2 + i * gap, y0 = MH + .001, [dx, dz] = SIDE[side];
    if (side === 'S' || side === 'N') { t.position.set(side === 'S' ? o : -o, y0, dz * (MD / 2 - .66)); return orient(t, [0, 0, -dz], [0, 1, 0]); }
    t.position.set(dx * (MW / 2 - .66), y0, AREA_Z + (side === 'W' ? -o : o)); return orient(t, [-dx, 0, 0], [0, 1, 0]);
  }
  // the boneyard: face down in a neat block on a free side (used: the sides with hands)
  function bonePose(t, i, m, used) {
    t.scale.setScalar(1);
    const free = ['E', 'N', 'W'].find(s => !used.includes(s)) || 'C', y0 = MH + .001 + TH;
    if (free === 'E' || free === 'W') { const sx = SIDE[free][0], cols = 2, r = Math.floor(i / cols), c = i % cols, rows = Math.ceil(m / cols);
      t.position.set(sx * (MW / 2 - .55 - c * (TL + .07)), y0, AREA_Z + (r - (rows - 1) / 2) * (TW + .07)); return orient(t, [1, 0, 0], [0, -1, 0]); }
    if (free === 'N') { const cols = 8, r = Math.floor(i / cols), c = i % cols, n = Math.min(m, cols);
      t.position.set((c - (n - 1) / 2) * (TW + .07), y0, -MD / 2 + .52 + r * (TL + .08)); return orient(t, [0, 0, 1], [0, -1, 0]); }
    // four hands round the table: the near right corner, beside your hand
    const cols = 4, r = Math.floor(i / cols), c = i % cols;
    t.position.set(MW / 2 - .42 - c * (TW + .06), y0, MD / 2 - .55 - r * (TL + .07)); return orient(t, [0, 0, 1], [0, -1, 0]);
  }
  X.domino = { U, TL, TW, TH, AREA, AREA_Z, MW, MD, MH, SETS, LOOKS, tile, tile12, COL12, board, pose, handPose, shownPose, bonePose, orient, SIDE, setNow, lookNow, setMats, atlas, SKIN };
})();
