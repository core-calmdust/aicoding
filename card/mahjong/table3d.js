// 3D mahjong table (three.js r128). Draws rivers, opponents' hands, melds, the center console and riichi sticks.
// Seat 0 is the player (bottom); seats go counter-clockwise (1 right, 2 top, 3 left).
// Rendering is on demand: render() only when something changed or while tweens run.
(function (root) {
'use strict';
const W = 1, H = 1.36, D = 0.78;
// ---- baked textures (2026-11-14, optimisation): the slow procedural pictures — the felt (~0.5 s), the walnut and its height map
// (~0.9 s), the stone of the backs (~0.1 s) — ship as images made from the very same code (tools/bake-tex.py). They are fetched as
// the page opens; if one is not there in time (or ?nobake), the code below draws it as before. Every drawn one is kept in
// JANKA_TEXGEN for the baking tool.
const BAKE_V = 4, BAKED = {}, BAKE_P = [];   // (4: rug.webp and stone-green.webp added, the walnut re-encoded lighter — 2026-11-29)
// (2026-11-27, 大百科の麻雀 card/riichi/: ユーザー「雀卓は緑系のフェルトの方が良い（オーソドックスに）」) window.JANKA_FELT = 'green': the same cloth
// in a quiet table green (tex/felt-green.webp = felt.webp with its shading kept, recoloured), and no hands over the table (JANKA_NOHANDS)
const GREEN = root.JANKA_FELT === 'green', RED = root.JANKA_FELT === 'red', NOHANDS = !!root.JANKA_NOHANDS;   // red：国標麻将（臙脂の羅紗・翡翠の牌の背）
if (!/[?&]nobake\b/.test(location.search)) for (const n of RED ? ['felt', 'wood', 'woodb', 'rug'] : ['felt', 'wood', 'woodb', 'stone', 'rug']) {   // (green: the backs' stone in blue — tex/stone-green.webp, 2026-11-29; red: drawn below; the rug: baked for all, 2026-11-29)
  const im = new Image(); im.decoding = 'async'; im.src = (root.JANKA_ASSETS || '../../images/mahjong/') + 'tex/' + (n === 'felt' && GREEN ? 'felt-green' : n === 'stone' && GREEN ? 'stone-green' : n === 'felt' && RED ? 'felt-red' : n) + '.webp?v=' + BAKE_V + (RED && n === 'felt' ? 'r2' : ''); BAKED[n] = im; BAKE_P.push(new Promise(ok => { im.onload = im.onerror = ok; })); }   // r2：国標の臙脂を落ち着かせた版（2026-11-28）
// (2026-11-15, ユーザー「スマホで落ちまくる」: memory) on a touch device the big pictures are kept at half size — on a phone's screen
// the felt and the rails never show more than that — and once a picture that never changes is on the graphics card, the copy the
// page kept of it is let go (lean). Desktop: full size as before, lean too (2026-11-16).
const MOB = matchMedia('(pointer: coarse)').matches;
// (2026-11-29 ユーザー「スマホだと挙動がもっさり」) 大百科の麻雀 on a phone: the tile faces without their carved normal maps (~1.5 s of
// drawing at the start; at a phone's size the carving's light hardly shows)
const NONRM = MOB && (!!root.JANKA_CLASSIC || NOHANDS);   // (2026-11-29: 国標麻将 (card/gbmj/, no hands) too — ユーザー「中国麻雀も併せて」)
const CK = NONRM ? .5 : 1;   // (2026-11-29) the console's two canvases at half size on a phone (大百科の麻雀): both were sent to the GPU again on every draw — 2× 4 MB a turn
function bakedCanvas(name) { const im = BAKED[name]; if (!im || !im.complete || !im.naturalWidth) return null;
  const f = MOB && name !== 'stone' ? .5 : 1, c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * f); c.height = Math.round(im.naturalHeight * f);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; }
// (2026-11-16, ユーザー「PCにも、見た目を変えない軽量化を」) lean now on a desktop too: the picture is on the graphics card, the page's copy
// of it is only memory. Not with ?nobake (the baking tool reads the drawn pictures back).
const LEAN = MOB || !/[?&]nobake\b/.test(location.search);
// (2026-11-18, ユーザー「スキル演出の後、牌の面・卓が真っ黒になることがある」) when the browser takes the graphics context away (a phone
// short of memory, mid effect) and gives it back, every texture is sent to the card again from its picture — and a lean texture's
// picture had been let go (1×1): the tile faces, the cloth and the rails came back black. Each lean texture now keeps how to draw
// its picture again (regen), and on the context's return (relean) it is redrawn, sent and let go once more.
const LEANED = [];
function shrinkAfterUpload(t) { const prev = t.onUpdate; t.onUpdate = () => { if (prev) prev(); const c = t.image; if (c && c.getContext && c.width > 64) c.width = c.height = 1; t.onUpdate = prev || null; }; }
function lean(t, regen) { if (!LEAN || !t) return t; if (regen) { t.userData.regen = regen; LEANED.push(t); } else return t;   // (nothing to redraw from: keep the picture)
  shrinkAfterUpload(t); return t; }
function relean() { for (const t of LEANED) { const c = t.userData.regen && t.userData.regen(); if (!c) continue; t.image = c; t.needsUpdate = true; shrinkAfterUpload(t); } }
const keepGen = (name, c) => { (root.JANKA_TEXGEN = root.JANKA_TEXGEN || {})[name] = c; };
// ---- the table's own materials (2026-11-14, ユーザー: a more real automatic table — a quieter felt, real wood with rounded
// edges, the lift seams of an automatic table, a real score unit) ----
// periodic fractal noise (several octaves of smooth value noise; wraps at 1)
function mkNoise(seed) {
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sm = t => t * t * (3 - 2 * t);
  const oct = ps => ps.map(P => { const a = new Float32Array(P * P); for (let i = 0; i < P * P; i++) a[i] = R(); return [a, P]; });
  const val = (G, P, u, v) => { const x = u * P, y = v * P, x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0), i0 = ((x0 % P) + P) % P, j0 = ((y0 % P) + P) % P, i1 = (i0 + 1) % P, j1 = (j0 + 1) % P;
    return (G[j0 * P + i0] * (1 - fx) + G[j0 * P + i1] * fx) * (1 - fy) + (G[j1 * P + i0] * (1 - fx) + G[j1 * P + i1] * fx) * fy; };
  const fbm = (O, u, v) => { let t = 0, a = .5, n = 0; for (const [G, P] of O) { t += val(G, P, u, v) * a; n += a; a *= .5; } return t / n; };
  return { R, oct, fbm };
}
// the felt's nap: a small tiling height map (short fibres lying every way) for the bump — the light catches it as cloth
function napTex() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), N = mkNoise(31);
  g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 5200; i++) { const x = N.R() * S, y = N.R() * S, a = N.R() * 6.283, l = 2 + N.R() * 5, v = N.R() < .5 ? 255 : 0;
    g.strokeStyle = `rgba(${v},${v},${v},${.05 + N.R() * .1})`; g.lineWidth = .7 + N.R() * .6; g.beginPath();
    for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 26); return t;
}
// the sleeve's weave (ユーザー 2026-11-14: cloth, not a slick, shiny skin): a tiling twill height map — over-under threads in a diagonal
// rhythm plus a little slub — for the bump, so the light breaks up on the threads instead of sliding over a smooth surface
function weaveTex() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S), N = mkNoise(53), T = 4;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const cx = (x % T) / T, cy = (y % T) / T, warp = ((Math.floor(x / T) + Math.floor(y / T)) % 4) < 2;   // a 2/2 twill
    const v = warp ? Math.sin(cy * Math.PI) * (.6 + .4 * Math.sin(cx * Math.PI)) : Math.sin(cx * Math.PI) * (.6 + .4 * Math.sin(cy * Math.PI));
    const k = Math.max(0, Math.min(255, 70 + v * 150 + (N.R() - .5) * 40)), i = (y * S + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = k; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); return t;
}
// walnut, lacquered (ユーザー 2026-11-14: a more real grain, and a gloss): a flat-sawn board — the growth rings cut at a slant
// show as long bands that open into flame-like arches (cathedrals) and close again, each ring a pale early wood fading into a dark,
// sharp late-wood edge; open pores as fine dark dashes along the grain (thick in the early wood), a few darker mineral streaks,
// and a slow shift of colour from honey to chocolate along the board. A matching height map (the pores and the late wood a hair
// lower) gives the lacquer something to catch on. u runs along the grain and wraps.
function woodTex() {
  const tex = cv => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  { const bm = bakedCanvas('wood'), bb = bakedCanvas('woodb'); if (bm && bb) { const map = lean(tex(bm), () => bakedCanvas('wood')); map.encoding = THREE.sRGBEncoding; return { map, bump: lean(tex(bb), () => bakedCanvas('woodb')) }; } }
  const Wd = 4096, Hd = 384, N = mkNoise(53);   // (one whole rail along u: nothing repeats along a rail — ユーザー 2026-11-14)
  const c = document.createElement('canvas'); c.width = Wd; c.height = Hd; const g = c.getContext('2d'), im = g.createImageData(Wd, Hd), o = im.data;
  const cb = document.createElement('canvas'); cb.width = Wd; cb.height = Hd; const gb = cb.getContext('2d'), ib = gb.createImageData(Wd, Hd), ob = ib.data;
  const A = N.oct([5, 11, 23]), B = N.oct([3, 7]), Cn = N.oct([40, 83, 167]), Dn = N.oct([5, 13]), Pn = N.oct([512, 257]), E = N.oct([7, 17]);
  const mix = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const H = new Float32Array(Wd * Hd);
  for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++) {
    const u = x / Wd, v = y / Hd;
    const warp = N.fbm(B, u, v) - .5, slow = N.fbm(Dn, u, v * .5);
    // the cathedrals: the ring index bends into arches along the board (two arches per wrap), their tips wandering
    // (ユーザー 2026-11-14: no knots or closed rings — a table like this is cut clear of them: the grain runs as long, uneven
    // lines.) The ring index climbs steadily across the board (it never turns back, so no line closes on itself); it drifts
    // a little along the length, and the years are of uneven width.
    const ring = (v + (N.fbm(B, u, v) - .5) * .09 + (N.fbm(Dn, u, v) - .5) * .05) * 10 + (N.fbm(A, u, v) - .5) * .35;   // (every term wraps with v: no seam round the rail)
    const f = ring - Math.floor(ring);
    const yr = Math.floor(ring), hsh = Math.abs(Math.sin(yr * 12.9898 + 4.1) * 43758.5453) % 1;   // this year's own width of late wood
    const late = sstep(.5 + hsh * .3, .9, f) * (1 - sstep(.93, 1, f)) * (.55 + hsh * .45);               // early wood pale, darkening into a sharp late-wood edge
    const streak = N.fbm(Cn, u, v * 5) - .5;                               // fine streaks along the grain
    const mineral = Math.max(0, N.fbm(Dn, u + .37, v * 4) - .64) * 3;   // the odd darker streak
    let t = .64 - late * .34 + streak * .3 - mineral * .35 + (slow - .5) * .3; t = Math.min(1, Math.max(0, t));
    // pores: short dark dashes along the grain (high-frequency noise squeezed along u), more of them in the early wood
    const pn = N.fbm(Pn, u, v * 6);
    const pore = sstep(.66 - (1 - late) * .04, .76, pn);
    const warm = slow;                                                       // honey ↔ chocolate along the board
    const d = (N.R() - .5) * 2.5, p = (y * Wd + x) * 4;
    let r = mix(mix(60, 72, warm), mix(164, 182, warm), t), gg = mix(mix(36, 44, warm), mix(110, 124, warm), t), bb = mix(mix(18, 22, warm), mix(58, 66, warm), t);   // (ユーザー 2026-11-15: the frame more brown — less red in it, a lighter warm brown; was 46–170 / 24–104 / 12–52)
    r *= 1 - pore * .3; gg *= 1 - pore * .34; bb *= 1 - pore * .34;
    o[p] = r + d; o[p + 1] = gg + d; o[p + 2] = bb + d; o[p + 3] = 255;
    const h = .6 - late * .25 - pore * .28 + streak * .1; H[y * Wd + x] = h;
    const k = Math.max(0, Math.min(255, h * 255)); ob[p] = ob[p + 1] = ob[p + 2] = k; ob[p + 3] = 255;
  }
  g.putImageData(im, 0, 0); gb.putImageData(ib, 0, 0); keepGen('wood', c); keepGen('woodb', cb);
  const tex_ = cv => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  void tex_; const map = tex(c); map.encoding = THREE.sRGBEncoding;
  return { map, bump: tex(cb) };
}
// a seven-segment digit (the score unit's LED): the lit segments in `col`, the unlit ones as a ghost when `ghost` is given
const SEG = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g', ' ': '' };
function seg7(g, x, y, w, h, ch, col, ghost) {
  const t = h * .13, k = w * .12, hh = h / 2, bar = (x0, y0, x1, y1) => { g.beginPath();
    if (y0 === y1) { g.moveTo(x0 + t * .5, y0); g.lineTo(x0 + t, y0 - t * .5); g.lineTo(x1 - t, y0 - t * .5); g.lineTo(x1 - t * .5, y0); g.lineTo(x1 - t, y0 + t * .5); g.lineTo(x0 + t, y0 + t * .5); }
    else { g.moveTo(x0, y0 + t * .5); g.lineTo(x0 + t * .5, y0 + t); g.lineTo(x0 + t * .5, y1 - t); g.lineTo(x0, y1 - t * .5); g.lineTo(x0 - t * .5, y1 - t); g.lineTo(x0 - t * .5, y0 + t); }
    g.closePath(); g.fill(); };
  const S = { a: [x, y, x + w, y], g: [x, y + hh, x + w, y + hh], d: [x, y + h, x + w, y + h], f: [x, y, x, y + hh], b: [x + w, y, x + w, y + hh], e: [x, y + hh, x, y + h], c: [x + w, y + hh, x + w, y + h] };
  g.save(); g.transform(1, 0, -k / h, 1, k * .5 + (y + hh) * k / h - k * .5, 0);   // the usual slant
  const on = SEG[ch] || '';
  for (const n in S) { const lit = on.includes(n); if (!lit && !ghost) continue; g.fillStyle = lit ? col : ghost; bar(...S[n]); }
  g.restore();
}

// the polished stone of the tile backs (a canvas, drawn once). 2026-11-14 (ユーザー: the colour is right, but the pattern read as
// block noise, not as stone): the old one was a straight gradient with a few polylines of straight segments under a wide blur —
// stretched over a tile that showed as rectangles and steps. Now the pattern is grown the way stone looks: smooth fractal noise
// (several octaves, each one interpolated, so nothing has an edge), folded through itself (a domain warp) so the clouds flow, and
// a few soft pale veins that follow the same flow. It stays as faint as before (clouds ±3%, veins +5%), it wraps (the four
// backs take different pieces of it), and a little dither keeps the dark purple from banding into steps.
function stoneTex() {
  { const b = bakedCanvas('stone'); if (b) { const t = new THREE.CanvasTexture(b); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; } }
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S), o = im.data;
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const grid = P => { const a = new Float32Array(P * P); for (let i = 0; i < P * P; i++) a[i] = R(); return a; };
  const sm = t => t * t * t * (t * (t * 6 - 15) + 10);
  const val = (G, P, u, v) => { const x = u * P, y = v * P, x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0), i0 = ((x0 % P) + P) % P, j0 = ((y0 % P) + P) % P, i1 = (i0 + 1) % P, j1 = (j0 + 1) % P;
    return (G[j0 * P + i0] * (1 - fx) + G[j0 * P + i1] * fx) * (1 - fy) + (G[j1 * P + i0] * (1 - fx) + G[j1 * P + i1] * fx) * fy; };
  const oct = ps => ps.map(P => [grid(P), P]);
  const fbm = (O, u, v) => { let s = 0, a = .5, n = 0; for (const [G, P] of O) { s += val(G, P, u, v) * a; n += a; a *= .5; } return s / n; };   // 0..1, periodic
  const A = oct([3, 6, 12, 24, 48]), B = oct([2, 4, 8, 16]), Cc = oct([2, 4, 8, 16]);
  const [br, bg, bb] = GREEN ? [0x2a, 0x47, 0x78] : RED ? [0x1c, 0x58, 0x46] : [0x59, 0x36, 0x86];   // the deep 袱紗 purple (unchanged) — on the green table (大百科の麻雀) a deep blue, as on an orthodox automatic table
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, wx = (fbm(B, u, v) - .5) * .5, wy = (fbm(Cc, u, v) - .5) * .5;        // the fold
    const cl = fbm(A, u + wx, v + wy) - .5;                                                         // the clouds
    const ph = (u + wx * 1.4) * 2 + (v + wy * 1.4) * 1 + cl * 1.6, vn = Math.pow(1 - Math.abs(Math.sin(ph * Math.PI)), 9);   // thin veins along the flow
    const f = 1 + cl * .1 + vn * .04, d = (R() - .5) * 1.6, p = (y * S + x) * 4;
    o[p] = Math.min(255, br * f + vn * 5 + d); o[p + 1] = Math.min(255, bg * f + vn * 4 + d); o[p + 2] = Math.min(255, bb * f + vn * 6 + d); o[p + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  keepGen('stone', c);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// a small studio around the table for the polished surfaces to reflect: a soft ceiling light, a window strip, dark walls
function studioEnv() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, '#d8d4e4'); v.addColorStop(.45, '#6c6878'); v.addColorStop(1, '#2a2632'); g.fillStyle = v; g.fillRect(0, 0, 512, 256);
  const L = g.createRadialGradient(256, 10, 4, 256, 10, 120); L.addColorStop(0, 'rgba(255,255,255,1)'); L.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = L; g.fillRect(0, 0, 512, 140);
  g.fillStyle = 'rgba(255,250,240,.85)'; g.fillRect(60, 70, 70, 50); g.fillRect(380, 80, 50, 40);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.encoding = THREE.sRGBEncoding; return t;
}
// a rounded tile part (w × h, d thick along z, centred): corner radius r, edges rounded by b. withFace: group 0 is the +z face
// (uv 0..1 over the tile), group 1 everything else; otherwise one group. ~120 triangles.
function roundTile(w, h, d, r, b, withFace) {
  const s = new THREE.Shape(), x0 = -w / 2 + b, y0 = -h / 2 + b, x1 = w / 2 - b, y1 = h / 2 - b, q = Math.max(.01, r - b);
  s.moveTo(x0 + q, y0); s.lineTo(x1 - q, y0); s.quadraticCurveTo(x1, y0, x1, y0 + q); s.lineTo(x1, y1 - q); s.quadraticCurveTo(x1, y1, x1 - q, y1);
  s.lineTo(x0 + q, y1); s.quadraticCurveTo(x0, y1, x0, y1 - q); s.lineTo(x0, y0 + q); s.quadraticCurveTo(x0, y0, x0 + q, y0);
  let g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 3 });
  g.translate(0, 0, -(d - 2 * b) / 2);
  const P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv;
  for (let i = 0; i < P.count; i++) UV.setXY(i, (P.getX(i) + w / 2) / w, (P.getY(i) + h / 2) / h);
  // the face: the +z cap only (the extrude's caps are group 0 — front and back); faces of the −z cap go to the plain group
  g.clearGroups();
  if (withFace) {
    const idx = []; for (let i = 0; i < P.count; i += 3) idx.push(i);
    const isFace = i => N.getZ(i) > .99 && N.getZ(i + 1) > .99 && N.getZ(i + 2) > .99 && P.getZ(i) > d / 2 - 1e-3;
    const face = idx.filter(isFace), rest = idx.filter(i => !isFace(i)), order = face.concat(rest);
    const ng = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) { const A = g.attributes[k], n = A.itemSize, out = new Float32Array(order.length * 3 * n); order.forEach((i, j) => { for (let v = 0; v < 3; v++) for (let c = 0; c < n; c++) out[(j * 3 + v) * n + c] = A.array[(i + v) * n + c]; }); ng.setAttribute(k, new THREE.BufferAttribute(out, n)); }
    ng.addGroup(0, face.length * 3, 0); ng.addGroup(face.length * 3, rest.length * 3, 1);
    g.dispose(); g = ng;
  }
  return g;
}
// One tile, cut in two for its two materials (2026-11-14, ユーザー: the face's edge was sharp and the join between the white
// front and the purple back showed as a groove — make it one piece). The tile is a single rounded block: the corners rounded
// in plan (r), every edge of the face and of the back rounded over (b, three steps), its normals smoothed across the steps so
// the rounding reads as a curve. Only then is it split at the plane where the white meets the purple (zs from the back): the
// two halves share that ring of vertices and their normals, so the side runs straight through the colour change — no bevel,
// no groove. Returns { front (group 0: the flat face, 1: the white body), back (the purple) }.
// (ユーザー 2026-11-14: the face looked angular. What is meant is the edge where the face turns down into the sides — a fuller round
// there (a quarter round of 0.15, five steps), not a rounder outline seen from the front: the corner radius stays as it was.
// The picture keeps its size.)
function tileGeos(w, h, d, r, b, backT, bs) {
  bs = bs || b;
  const PW = (w - 0.17) / .94, PH = (h - 0.17) / .94;   // the picture's size on the face (as before the wider round-over)
  const s = new THREE.Shape(), x0 = -w / 2 + bs, y0 = -h / 2 + bs, x1 = w / 2 - bs, y1 = h / 2 - bs, q = Math.max(.01, r - bs);
  s.moveTo(x0 + q, y0); s.lineTo(x1 - q, y0); s.quadraticCurveTo(x1, y0, x1, y0 + q); s.lineTo(x1, y1 - q); s.quadraticCurveTo(x1, y1, x1 - q, y1);
  s.lineTo(x0 + q, y1); s.quadraticCurveTo(x0, y1, x0, y1 - q); s.lineTo(x0, y0 + q); s.quadraticCurveTo(x0, y0, x0 + q, y0);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, steps: 2, bevelEnabled: true, bevelThickness: b, bevelSize: bs, bevelSegments: 5, curveSegments: 4 });
  g.translate(0, 0, -(d - 2 * b) / 2);
  const P = g.attributes.position, n = P.count, zs = -d / 2 + backT, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { let z = P.getZ(i); if (Math.abs(z) < 1e-4) z = zs; pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = z; }   // the middle ring → the colour line
  // face normals, then each vertex takes the mean of the faces that meet at its point and lie within 60° of its own (the two flat caps stay flat)
  const fn = new Float32Array(n * 3), at = new Map(), key = i => Math.round(pos[i * 3] * 2000) + ',' + Math.round(pos[i * 3 + 1] * 2000) + ',' + Math.round(pos[i * 3 + 2] * 2000);
  for (let i = 0; i < n; i += 3) { const ax = pos[i * 3 + 3] - pos[i * 3], ay = pos[i * 3 + 4] - pos[i * 3 + 1], az = pos[i * 3 + 5] - pos[i * 3 + 2], bx = pos[i * 3 + 6] - pos[i * 3], by = pos[i * 3 + 7] - pos[i * 3 + 1], bz = pos[i * 3 + 8] - pos[i * 3 + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (let v = 0; v < 3; v++) { fn[(i + v) * 3] = nx; fn[(i + v) * 3 + 1] = ny; fn[(i + v) * 3 + 2] = nz; const k = key(i + v); (at.get(k) || at.set(k, []).get(k)).push(i + v); } }
  for (let i = 0; i < n; i++) { const fx = fn[i * 3], fy = fn[i * 3 + 1], fz = fn[i * 3 + 2];
    if (Math.abs(fz) > .999) { nor[i * 3] = 0; nor[i * 3 + 1] = 0; nor[i * 3 + 2] = fz; continue; }
    let sx = 0, sy = 0, sz = 0; for (const j of at.get(key(i))) { const d0 = fx * fn[j * 3] + fy * fn[j * 3 + 1] + fz * fn[j * 3 + 2]; if (d0 > .5) { sx += fn[j * 3]; sy += fn[j * 3 + 1]; sz += fn[j * 3 + 2]; } }
    const l = Math.hypot(sx, sy, sz) || 1; nor[i * 3] = sx / l; nor[i * 3 + 1] = sy / l; nor[i * 3 + 2] = sz / l; }
  // the face's picture fills the flat of the face with a small margin (the rounding takes the rest); the back's stone runs over the whole tile
  for (let i = 0; i < n; i++) { uv[i * 2] = pos[i * 3] / PW + .5; uv[i * 2 + 1] = pos[i * 3 + 1] / PH + .5; }
  const tris = []; for (let i = 0; i < n; i += 3) tris.push(i);
  const cz = i => (pos[i * 3 + 2] + pos[i * 3 + 5] + pos[i * 3 + 8]) / 3, isFace = i => fn[i * 3 + 2] > .6 && cz(i) > d / 2 - b * .75;   // the flat and the gentle start of the round-over
  const make = (list, backUV) => { const ng = new THREE.BufferGeometry(), m = list.length * 3, p = new Float32Array(m * 3), nn = new Float32Array(m * 3), u = new Float32Array(m * 2);
    list.forEach((i, j) => { for (let v = 0; v < 3; v++) { const a = i + v, o = j * 3 + v; p.set(pos.subarray(a * 3, a * 3 + 3), o * 3); nn.set(nor.subarray(a * 3, a * 3 + 3), o * 3);
      if (backUV) { u[o * 2] = (pos[a * 3] + w / 2) / w; u[o * 2 + 1] = (pos[a * 3 + 1] + h / 2) / h; } else { u[o * 2] = uv[a * 2]; u[o * 2 + 1] = uv[a * 2 + 1]; } } });
    ng.setAttribute('position', new THREE.BufferAttribute(p, 3)); ng.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); ng.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return ng; };
  const face = tris.filter(isFace), body = tris.filter(i => !isFace(i) && cz(i) > zs), bk = tris.filter(i => cz(i) <= zs);
  const front = make(face.concat(body)); front.addGroup(0, face.length * 3, 0); front.addGroup(face.length * 3, body.length * 3, 1);
  g.dispose();
  return { front, back: make(bk, true) };
}
// ---- a hand (2026-11-14, ユーザー: a slender woman's hand lays the tile down — for discards, and for chi / pon / kan; very real) ----
// The mesh is the "generic-hand" model of WebXR Input Profiles (MIT License, Copyright (c) 2019 Amazon — ユーザー: MIT with a credit
// is fine), posed offline to lay a tile and baked (mahjong/tools/hand-gen.py → hand.js; the licence text is in hand.js and
// tools/hand-src/). Here it gets its skin (vertex colours: warmer at the fingertips), glossy nails, and the sleeve of a Chinese
// dress closing just above the wrist. The rig's origin is the point the fingertips hold (the top of the tile);
// −z points away from the owner, +z up the arm.
// the sleeve's silk brocade, woven on a ground of `base` (crimson by default; each seat wears its sisters' colour — ユーザー 2026-11-14)
function brocadeTex(base, fx) {   // fx: the same pattern as roughness (g) and metalness (b) — the gold thread is metal thread, the ground matt cloth
  if (fx) base = 'rgb(128,238,0)';
  const bc = document.createElement('canvas'); bc.width = bc.height = 512; const g2 = bc.getContext('2d');
  { g2.fillStyle = base; g2.fillRect(0, 0, 512, 512);
    let sd = 9; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    if (!fx) for (let i = 0; i < 2600; i++) { g2.strokeStyle = `rgba(${R() < .5 ? '255,190,170' : '40,0,6'},${.03 + R() * .05})`; g2.lineWidth = 1; const x = R() * 512, y = R() * 512; g2.beginPath(); g2.moveTo(x, y); g2.lineTo(x, y + 6 + R() * 16); g2.stroke(); }   // the weave
    const gold = fx ? 'rgb(128,105,118)' : 'rgba(236,192,100,.94)', dim = fx ? 'rgb(128,160,70)' : 'rgba(206,150,70,.6)';
    const flower = (x, y, r) => { g2.save(); g2.translate(x, y);
      g2.strokeStyle = gold; g2.lineWidth = 3; g2.beginPath(); g2.arc(0, 0, r, 0, 7); g2.stroke(); g2.lineWidth = 1.6; g2.beginPath(); g2.arc(0, 0, r * .86, 0, 7); g2.stroke();
      for (let k = 0; k < 8; k++) { g2.rotate(Math.PI / 4); g2.fillStyle = gold; g2.beginPath(); g2.ellipse(0, -r * .47, r * .15, r * .27, 0, 0, 7); g2.fill(); g2.fillStyle = dim; g2.beginPath(); g2.ellipse(r * .2, -r * .5, r * .07, r * .17, .4, 0, 7); g2.fill(); }
      g2.fillStyle = base; g2.beginPath(); g2.arc(0, 0, r * .2, 0, 7); g2.fill(); g2.fillStyle = gold; g2.beginPath(); g2.arc(0, 0, r * .12, 0, 7); g2.fill(); g2.restore(); };
    const cloud = (x, y, k) => { g2.save(); g2.translate(x, y); g2.scale(k, k); g2.strokeStyle = dim; g2.lineWidth = 3.2; g2.lineCap = 'round';
      for (const sx of [-1, 1]) { g2.beginPath(); for (let a = 0; a < 5.4; a += .2) { const rr = 4 + a * 3.4; g2.lineTo(sx * (22 + Math.cos(a) * rr), Math.sin(a) * rr); } g2.stroke(); }
      g2.beginPath(); g2.moveTo(-44, 14); g2.quadraticCurveTo(0, 30, 44, 14); g2.stroke(); g2.restore(); };
    for (const [x, y] of [[128, 128], [384, 384]]) for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) flower(x + ox, y + oy, 86);
    for (const [x, y] of [[384, 128], [128, 384]]) cloud(x, y, 1.25); }
  const bro = new THREE.CanvasTexture(bc); if (!fx) bro.encoding = THREE.sRGBEncoding; bro.wrapS = bro.wrapT = THREE.RepeatWrapping; bro.repeat.set(4, 5); bro.anisotropy = 4;
  return bro;
}
// the carpet under the table (ユーザー 2026-11-14, from a reference photo): a deep red rug of the Turkmen kind — rows of dark
// octagonal guls on the red field with small branch motifs between, a border of stepped motifs between dark bands. Low in
// contrast, and lit only a little: it is barely there in the dark room, just enough to read. 2048 px over the whole rug.
function rugTex() {
  { const b = bakedCanvas('rug'); if (b) { const t = new THREE.CanvasTexture(b); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; } }   // (baked: tex/rug.webp, 2026-11-29 — ~0.5 s on a phone)
  const S = 2048, c = document.createElement('canvas'); c.width = c.height = S / 2; const g = c.getContext('2d'); g.scale(.5, .5);   // (drawn at half size: it lies dim and far — 2026-11-14, optimisation)
  let sd = 21; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const red = '#5c171b', red2 = '#4a1215', dark = 'rgba(28,6,8,.92)', dark2 = 'rgba(28,6,8,.6)';
  g.fillStyle = red; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 40000; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,120,110' : '20,0,0'},${.025 + R() * .05})`; g.fillRect(R() * S, R() * S, 2 + R() * 3, 1 + R() * 2); }   // the wool
  const B = 230;   // the border's width
  // the field: rows of guls (an octagon, quartered, with small hooks) and little branch motifs between them
  const gul = (x, y, w, h) => { g.save(); g.translate(x, y);
    const oct = (a, b) => { const k = .3; g.beginPath(); g.moveTo(-a * (1 - k), -b); g.lineTo(a * (1 - k), -b); g.lineTo(a, -b * (1 - k)); g.lineTo(a, b * (1 - k)); g.lineTo(a * (1 - k), b); g.lineTo(-a * (1 - k), b); g.lineTo(-a, b * (1 - k)); g.lineTo(-a, -b * (1 - k)); g.closePath(); };
    oct(w, h); g.fillStyle = dark; g.fill();
    oct(w * .86, h * .8); g.fillStyle = red2; g.fill();
    g.fillStyle = dark2; g.fillRect(-w * .86, -2, w * 1.72, 4); g.fillRect(-2, -h * .8, 4, h * 1.6);   // quartered
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillStyle = dark; g.fillRect(sx * w * .45 - 9, sy * h * .42 - 9, 18, 18); g.fillStyle = red; g.fillRect(sx * w * .45 - 4, sy * h * .42 - 4, 8, 8); }
    for (const sx of [-1, 1]) { g.fillStyle = dark; g.beginPath(); g.moveTo(sx * w, 0); g.lineTo(sx * (w + 18), -14); g.lineTo(sx * (w + 18), 14); g.closePath(); g.fill(); }
    g.restore(); };
  const branch = (x, y) => { g.save(); g.translate(x, y); g.strokeStyle = dark; g.lineWidth = 6; g.lineCap = 'square';
    g.beginPath(); g.moveTo(0, -34); g.lineTo(0, 34); for (const yy of [-22, -6, 10, 26]) { g.moveTo(0, yy); g.lineTo(-16, yy - 10); g.moveTo(0, yy); g.lineTo(16, yy - 10); } g.stroke(); g.restore(); };
  const GX = 230, GY = 150;
  for (let row = 0, y = B + 90; y < S - B - 40; y += GY, row++) for (let x = B + 100 + (row % 2) * GX / 2; x < S - B - 60; x += GX) gul(x, y, 72, 46);
  for (let row = 0, y = B + 90 + GY / 2; y < S - B - 40; y += GY, row++) for (let x = B + 100 + ((row + 1) % 2) * GX / 2; x < S - B - 60; x += GX) branch(x, y);
  // the border: a dark outer band with a chain of small diamonds, a red band of stepped (elem) motifs, a dark inner line
  g.fillStyle = dark; g.fillRect(0, 0, S, 60); g.fillRect(0, S - 60, S, 60); g.fillRect(0, 0, 60, S); g.fillRect(S - 60, 0, 60, S);
  g.fillStyle = red2; g.fillRect(60, 60, S - 120, B - 80); g.fillRect(60, S - B + 20, S - 120, B - 80); g.fillRect(60, 60, B - 80, S - 120); g.fillRect(S - B + 20, 60, B - 80, S - 120);
  g.fillStyle = red; g.fillRect(B - 20, B - 20, S - 2 * B + 40, S - 2 * B + 40);
  g.fillStyle = red; for (let k = 30; k < S; k += 46) for (const [x, y] of [[k, 30], [k, S - 30], [30, k], [S - 30, k]]) { g.save(); g.translate(x, y); g.rotate(PI / 4); g.fillRect(-9, -9, 18, 18); g.restore(); }
  const step = (x, y) => { g.save(); g.translate(x, y); g.fillStyle = dark; for (const [w, h, yy] of [[64, 14, -28], [44, 14, -14], [24, 14, 0], [44, 14, 14], [64, 14, 28]]) g.fillRect(-w / 2, yy - h / 2, w, h); g.fillStyle = red; g.fillRect(-6, -6, 12, 12); g.restore(); };
  const mid = (60 + B - 20) / 2;
  for (let k = mid + 40; k < S - mid - 20; k += 110) { step(k, mid); step(k, S - mid); g.save(); g.translate(mid, k); g.rotate(PI / 2); step(0, 0); g.restore(); g.save(); g.translate(S - mid, k); g.rotate(PI / 2); step(0, 0); g.restore(); }
  g.strokeStyle = dark; g.lineWidth = 10; g.strokeRect(B - 20, B - 20, S - 2 * B + 40, S - 2 * B + 40); g.lineWidth = 6; g.strokeRect(66, 66, S - 132, S - 132);
  keepGen('rug', c); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
}
// ---- nail art (ユーザー 2026-11-15, four reference pictures: nude glitter with rhinestones and a pearl-edged accent nail; sheer pink
// with a butterfly; a black French tip with sparkles; a deep-sea gradient with holographic flakes — "beautiful nails, nothing
// broken, in each player's colour") ----
// Each nail of the hand mesh has its own uv (hand-gen.py): five cells side by side (thumb, index, middle, ring, little finger), u across
// the nail in its outline's shape, v from the cuticle (0) to the tip (1). Two pictures are painted per look: the colour, and a
// second one read as height (r: stones and beads stand up), roughness (g) and metalness (b: glitter and stones mirror the room).
// style: 'gem' | 'butterfly' | 'french' | 'ombre' | 'bekko' | 'foil' | 'marble' | 'makie' | 'hanabi'; col: the sisters' colour. Drawn in the nail's own measure: x −1…1 across at
// the widest (Hd.nl: where the free edge starts, the length, the width there), y from the cuticle up to AR at the tip (the same unit both ways, so a circle is round on the nail).
function nailArt(style, col, small) {
  const Hd = window.JANKA_HAND, W = small ? 512 : 1024, H = small ? 256 : 512, CW = W / 5;
  const mc = document.createElement('canvas'), fc = document.createElement('canvas'); mc.width = fc.width = W; mc.height = fc.height = H;
  const m = mc.getContext('2d'), f = fc.getContext('2d');
  let sd = 11; for (const ch of style + col) sd = (sd * 31 + ch.charCodeAt(0)) % 2147483647; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const hsl = {}; new THREE.Color(col).getHSL(hsl); const h = hsl.h, s = hsl.s, grey = s < .2;
  const hc = (hh, ss, ll, a) => `hsla(${Math.round(((hh % 1) + 1) % 1 * 360)},${Math.round(Math.min(1, Math.max(0, ss)) * 100)}%,${Math.round(Math.min(1, Math.max(0, ll)) * 100)}%,${a == null ? 1 : a})`;
  const hN = grey ? .03 : h, nude = 'hsl(12,58%,88%)', nude2 = 'hsl(10,52%,83%)';          // a sheer nude, a breath of her colour in it
  const tint = hc(h, Math.min(.85, s), grey ? .86 : .66), pale = hc(h, s * .6, .93);
  const deep = hc(h, grey ? .12 : Math.min(.9, s * .95), grey ? .3 : .27), ink = hc(h, grey ? .1 : Math.min(.6, s * .6), grey ? .16 : .1);
  const FX0 = 'rgb(128,26,0)', METAL = 'rgb(128,34,255)';                                                         // gel: level, glossy, not metal
  const holo = () => R() < .45 ? '#ffffff' : hc(R(), .65, .8), silver = () => R() < .6 ? '#ffffff' : hc(h + (R() - .5) * .16, .35, .88);
  const names = ['thumb', 'index', 'middle', 'ring', 'pinky'];
  names.forEach((name, i) => {
    const vE = Hd.nl[name][0], AR = Hd.nl[name][1], wE = Hd.nl[name][2] || 1, yE = vE * AR, kx = CW * .45, ky = H / AR;
    for (const g of [m, f]) { g.save(); g.beginPath(); g.rect(i * CW, 0, CW, H); g.clip(); g.setTransform(kx, 0, 0, -ky, (i + .5) * CW, H); }
    const wAt = y => { const v = y / AR; if (v < vE) { const b = v / vE; return (1 + (wE - 1) * b) * (.5 + .5 * Math.sqrt(1 - Math.pow(1 - Math.min(1, b / .34), 2))); }
      const t = (v - vE) / (1 - vE); return wE * (1 - .36 * Math.pow(t, 1.3)) * (t < .9 ? 1 : Math.sqrt(1 - Math.pow((t - .9) / .1 * .72, 2))); };
    const band = (y0, y1, stops) => { const gr = m.createLinearGradient(0, y0, 0, y1); stops.forEach(([p, c]) => gr.addColorStop(p, c)); m.fillStyle = gr; m.fillRect(-1.3, -.1, 2.6, AR + .2); };
    const fleck = (x, y, r, c, hex) => { for (const [g, cc] of [[m, c], [f, METAL]]) { g.fillStyle = cc; g.beginPath();
      if (hex) { const a0 = R() * 6.3; for (let k = 0; k < 6; k++) g.lineTo(x + Math.cos(a0 + k * 1.047) * r, y + Math.sin(a0 + k * 1.047) * r); } else g.rect(x - r, y - r, 2 * r, 2 * r); g.fill(); } };
    // glitter: n tries between y0 and y1, kept with the chance dens(y) (0…1); inside the outline
    const glitter = (n, y0, y1, dens, r0, r1, colf, hex) => { for (let k = 0; k < n; k++) { const y = y0 + R() * (y1 - y0), x = (R() * 2 - 1) * wAt(y); if (R() < dens(y)) fleck(x, y, r0 + R() * (r1 - r0), colf(), hex); } };
    // a stone (kind: 'round' | 'marq' | 'sq') or a 'pearl': drawn faceted, raised in the height picture
    const stone = (x, y, r, kind, rot, c0) => { const pearl = kind === 'pearl';
      const path = g => { g.beginPath(); if (kind === 'marq') { g.moveTo(0, r * 1.7); g.quadraticCurveTo(r * .95, 0, 0, -r * 1.7); g.quadraticCurveTo(-r * .95, 0, 0, r * 1.7); } else if (kind === 'sq') g.rect(-r * .72, -r, r * 1.44, r * 2); else g.arc(0, 0, r, 0, 6.3); g.closePath(); };
      for (const g of [m, f]) { g.save(); g.translate(x, y); g.rotate(rot || 0); }
      const R1 = kind === 'marq' ? r * 1.7 : kind === 'sq' ? r * 1.15 : r;
      m.fillStyle = 'rgba(40,20,30,.28)'; m.save(); m.translate(r * .08, -r * .1); path(m); m.fill(); m.restore();                                  // a little shade under it
      path(m); const g1 = m.createRadialGradient(-r * .25, r * .3, r * .05, 0, 0, R1); const base = c0 || (pearl ? '#fffaf2' : '#f4f8ff');
      g1.addColorStop(0, '#ffffff'); g1.addColorStop(.55, base); g1.addColorStop(1, c0 ? '#c79a45' : pearl ? '#d9cfc8' : '#b4c0d8'); m.fillStyle = g1; m.fill();
      if (!pearl) { m.save(); path(m); m.clip();                                                                                                     // facets: light and dark wedges, a bright table
        for (let k = 0; k < 8; k++) { const a = k * .785 + .2; m.fillStyle = k % 2 ? 'rgba(255,255,255,.55)' : 'rgba(120,140,180,.3)'; m.beginPath(); m.moveTo(0, 0); m.lineTo(Math.cos(a) * R1 * 1.2, Math.sin(a) * R1 * 1.2); m.lineTo(Math.cos(a + .785) * R1 * 1.2, Math.sin(a + .785) * R1 * 1.2); m.fill(); }
        m.fillStyle = 'rgba(255,255,255,.7)'; m.beginPath(); if (kind === 'round') m.arc(0, 0, r * .42, 0, 6.3); else m.rect(-r * .3, -R1 * .42, r * .6, R1 * .84); m.fill(); m.restore(); }
      path(f); const g2 = f.createRadialGradient(0, 0, 0, 0, 0, R1); g2.addColorStop(0, pearl ? 'rgb(250,46,0)' : 'rgb(240,10,255)'); g2.addColorStop(.7, pearl ? 'rgb(225,46,0)' : 'rgb(232,10,255)'); g2.addColorStop(1, pearl ? 'rgb(150,46,0)' : 'rgb(150,10,255)'); f.fillStyle = g2; f.fill();
      m.restore(); f.restore(); };
    const star = (x, y, r, c) => { for (const [g, cc] of [[m, c || '#ffffff'], [f, 'rgb(170,20,255)']]) { g.fillStyle = cc; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * .7854, q = k % 2 ? r * .16 : (k % 4 ? r * .62 : r); g.lineTo(x + Math.sin(a) * q, y + Math.cos(a) * q); } g.closePath(); g.fill(); } };
    const butterfly = (x, y, k) => { for (const [g, cc] of [[m, null], [f, 'rgb(150,40,40)']]) { g.save(); g.translate(x, y); g.rotate(-.18); g.scale(k, k);
      for (const sx of [-1, 1]) { g.save(); g.scale(sx, 1);
        if (!cc) { const gr = g.createRadialGradient(.1, .1, .02, .45, .3, .95); gr.addColorStop(0, 'rgba(255,255,255,.98)'); gr.addColorStop(.7, 'rgba(255,246,250,.9)'); gr.addColorStop(1, hc(h, s * .5, .9, .75)); g.fillStyle = gr; } else g.fillStyle = cc;
        g.beginPath(); g.moveTo(.04, .06); g.bezierCurveTo(.2, .75, .85, 1.0, .98, .62); g.bezierCurveTo(1.04, .34, .6, .05, .04, .06); g.fill();           // the upper wing
        g.beginPath(); g.moveTo(.04, .02); g.bezierCurveTo(.5, -.04, .78, -.3, .62, -.62); g.bezierCurveTo(.48, -.86, .14, -.5, .04, .02); g.fill();        // the lower wing
        if (!cc) { g.strokeStyle = 'rgba(190,176,196,.85)'; g.lineWidth = .028; g.beginPath(); for (const [ex, ey] of [[.82, .7], [.6, .34], [.5, -.5]]) { g.moveTo(.06, .04); g.quadraticCurveTo(ex * .5, ey * .7, ex, ey); } g.stroke(); }
        g.restore(); }
      g.fillStyle = cc ? 'rgb(190,26,255)' : '#d8ccd8'; g.beginPath(); g.ellipse(0, 0, .045, .34, 0, 0, 6.3); g.fill(); g.restore(); }
      for (let k2 = 0; k2 < 60; k2++) { const a = R() * 6.3, d = R() * k * .95; fleck(x + Math.cos(a) * d * .95, y + Math.sin(a) * d * .8 + k * .05, .008 + R() * .014, '#ffffff'); } };
    f.fillStyle = FX0; f.fillRect(-1.3, -.1, 2.6, AR + .2);
    const dust = (amt) => glitter(Math.round(2200 * amt), .1, AR, y => .2 + .8 * Math.pow(y / AR, 1.6), .007, .016, silver);     // a fine shimmer, more toward the tip

    // (ユーザー 2026-11-15: no nail painted differently from the rest — every finger has the same base; the fingers differ only in pattern and decoration)
    const flake = (x, y, r, c) => { for (const [g, cc] of [[m, c], [f, 'rgb(150,30,255)']]) { g.fillStyle = cc; g.beginPath(); const n = 5 + Math.floor(R() * 3), a0 = R() * 6.3; for (let k = 0; k < n; k++) { const a = a0 + k * 6.283 / n, q = r * (.45 + R() * .75); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 1.2); } g.closePath(); g.fill(); } };   // a torn bit of metal leaf
    const leaf = (n, y0, y1, dens, c) => { for (let k = 0; k < n; k++) { const y = y0 + R() * (y1 - y0), x = (R() * 2 - 1) * wAt(y) * .92; if (R() < dens(y)) flake(x, y, .04 + R() * .09, c()); } };
    const vein = (c, wd, metal, a) => { let x = (R() * 2 - 1) * .8, y = -.1; const pts = [[x, y]]; while (y < AR + .2) { x += (R() - .5) * .34 + (a || 0); y += .3 + R() * .4; pts.push([x, y]); }
      for (const [g, cc] of metal ? [[m, c], [f, 'rgb(150,30,255)']] : [[m, c]]) { g.strokeStyle = cc; g.lineWidth = wd; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke(); } };
    const blob = (x, y, rx, ry, c0, c1) => { m.save(); m.translate(x, y); m.rotate(R() * 3.1); m.scale(rx, ry); const gr = m.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, c0); gr.addColorStop(.6, c0); gr.addColorStop(1, c1); m.fillStyle = gr; m.beginPath(); m.arc(0, 0, 1, 0, 6.3); m.fill(); m.restore(); };
    const gold = () => R() < .5 ? '#f3d27a' : R() < .5 ? '#e2b653' : '#fbe7a6';
    if (style === 'gem') {                     // nude with glitter gathering toward the tip; rhinestones; the ring finger edged with pearl beads (reference 1)
      band(0, AR, [[0, nude], [.45, hc(hN, grey ? .36 : Math.min(.75, s * .7), grey ? .84 : .8)], [1, hc(hN, grey ? .3 : Math.min(.8, s * .8), grey ? .82 : .72)]]);
      glitter(3600, .1, AR, y => Math.pow(y / AR, 1.4), .008, .02, () => R() < .5 ? '#ffffff' : hc(hN + (R() - .5) * .1, grey ? .3 : .6, .84));
      glitter(110, yE * .7, AR, y => (y - yE * .7) / (AR - yE * .7), .028, .05, holo, true);
      if (name === 'ring') {
        for (let y = .2; y < AR - .12; y += .2) for (const sx of [-1, 1]) stone(sx * (wAt(y) - .1), y, .088, 'pearl');
        for (let x = -.3; x <= .31; x += .2) stone(x * wAt(AR - .1) / .5, AR - .1, .088, 'pearl');
        for (let x = -.42; x <= .43; x += .21) stone(x, .12 + (.42 - Math.abs(x)) * .12, .088, 'pearl');
        stone(.04, AR * .62, .27, 'marq', .12); stone(-.08, AR * .3, .26, 'sq', -.1); stone(.34, AR * .43, .12, 'round'); stone(-.36, AR * .52, .1, 'round'); stone(.3, AR * .26, .09, 'round'); stone(-.2, AR * .8, .1, 'round');
      } else if (name === 'middle' || name === 'thumb') { stone(0, .62, .24, 'round'); stone(-.3, 1.02, .1, 'round'); stone(.3, 1.02, .1, 'round'); stone(0, 1.3, .13, 'round'); }
      else { stone(0, .6, name === 'index' ? .2 : .17, 'round'); stone(-.3, 1.0, .08, 'round'); stone(.32, 1.12, .07, 'round'); }
    } else if (style === 'butterfly') {        // a sheer syrup pink; a white butterfly on the ring finger and the thumb (reference 2)
      band(0, AR, [[0, nude], [.3, nude2], [1, hc(h, Math.min(.7, s * .8), .74)]]);
      dust(.22);
      if (name === 'ring' || name === 'thumb') butterfly(0, AR * .5, Math.min(.92, AR * .19));
      else stone(0, .5, .1, 'pearl');
    } else if (style === 'french') {           // nude, the tip dipped in her colour gone almost black, glitter along the edge, little stars (reference 3)
      band(0, AR, [[0, nude], [1, nude2]]);
      const yS = yE + (AR - yE) * .18;
      const gr = m.createLinearGradient(0, yS - .5, 0, yS + .45); gr.addColorStop(0, hc(h, .5, .12, 0)); gr.addColorStop(.6, hc(h, grey ? .1 : .55, .14, .8)); gr.addColorStop(1, ink); m.fillStyle = gr; m.fillRect(-1.3, yS - .5, 2.6, AR + 2);
      { const g3 = m.createLinearGradient(0, yS, 0, AR); g3.addColorStop(0, hc(h, s, .3, 0)); g3.addColorStop(1, hc(h, Math.min(.9, s), .34, .5)); m.fillStyle = g3; m.fillRect(-1.3, yS, 2.6, AR + 2); }   // her colour glows in the tip
      glitter(4200, yS - 1.3, yS + .8, y => Math.pow(Math.max(0, 1 - Math.abs(y - yS + .1) / 1.0), 1.5), .008, .02, silver);
      if (name === 'index') { star(.3, yS - .95, .34); star(-.36, yS - .3, .2); star(-.1, yS + 1.3, .26); }
      if (name === 'middle') { star(-.28, yS - .7, .3); star(.3, yS + 1.0, .3); stone(.05, yS - .15, .13, 'round'); }
      if (name === 'ring') { stone(0, yS - .75, .2, 'round'); stone(0, yS - .32, .1, 'round'); stone(0, yS - 1.16, .1, 'round'); star(-.32, yS + 1.1, .3); star(.3, yS + .5, .2); }
      if (name === 'pinky') { stone(0, yS - .1, .15, 'round'); star(.2, yS + 1.1, .24); }
      if (name === 'thumb') { star(.3, yS - .8, .32); star(-.3, yS + .8, .24); stone(-.1, yS - .2, .12, 'round'); }
    } else if (style === 'bekko') {            // tortoiseshell: clear honey amber with soft brown clouds, a little gold leaf
      band(0, AR, [[0, 'hsl(40,90%,74%)'], [.5, hc(h, .9, .6)], [1, hc(h - .02, .9, .52)]]);
      for (let k = 0; k < 5; k++) blob((R() * 2 - 1) * .7, .3 + R() * (AR - .4), .3 + R() * .35, .5 + R() * .6, 'hsla(28,85%,42%,.55)', 'hsla(28,85%,42%,0)');
      for (let k = 0; k < 3; k++) blob((R() * 2 - 1) * .7, .3 + R() * (AR - .4), .2 + R() * .22, .35 + R() * .4, 'hsla(20,75%,22%,.62)', 'hsla(20,75%,24%,0)');
      leaf(name === 'ring' || name === 'thumb' ? 60 : 26, .3, AR, () => .5, gold);
      if (name === 'ring') for (let x = -.45; x <= .46; x += .225) stone(x, .2 + (.45 - Math.abs(x)) * .14, .085, 'pearl', 0, '#f6d98a');
      if (name === 'middle') stone(0, .55, .16, 'round', 0, '#ffe9b0');
    } else if (style === 'foil') {             // milk white under torn gold leaf, a gold line along the tip
      band(0, AR, [[0, nude], [.4, 'hsl(30,60%,93%)'], [1, 'hsl(40,70%,95%)']]);
      const side = name === 'index' || name === 'ring' ? 1 : -1;
      leaf(120, .3, AR, y => .1 + .9 * Math.pow(y / AR, 1.6), gold);
      leaf(22, .3, AR * .8, () => .7, () => R() < .5 ? hc(h, .9, .6) : '#fff3c4');
      vein('#e9bf5c', .05, true, side * .12);
      for (const [g, cc] of [[m, '#eac566'], [f, 'rgb(170,24,255)']]) { g.fillStyle = cc; g.fillRect(-1.3, AR - .16, 2.6, .3); }
      if (name === 'ring') { stone(0, .6, .2, 'pearl'); stone(-.3, .95, .09, 'pearl', 0, '#f6d98a'); stone(.3, .95, .09, 'pearl', 0, '#f6d98a'); }
      if (name === 'thumb' || name === 'middle') stone(0, .5, .12, 'pearl', 0, '#f6d98a');
    } else if (style === 'marble') {           // a milk-tea marble: soft white clouds and veins on mocha, fine gold veins
      band(0, AR, [[0, hc(h, .42, .8)], [.5, hc(h, .45, .7)], [1, hc(h, .48, .6)]]);
      for (let k = 0; k < 6; k++) blob((R() * 2 - 1) * .7, R() * AR, .3 + R() * .4, .6 + R() * .8, 'rgba(255,248,240,.6)', 'rgba(255,248,240,0)');
      for (let k = 0; k < 3; k++) blob((R() * 2 - 1) * .7, R() * AR, .2 + R() * .3, .4 + R() * .5, hc(h, .5, .4, .5), hc(h, .5, .4, 0));
      vein('rgba(255,255,255,.7)', .05, false, .05); vein('rgba(255,255,255,.5)', .03, false, -.06); vein('#e9bf5c', .03, true, -.04);
      if (name === 'ring' || name === 'index') for (let x = -.3; x <= .31; x += .3) stone(x, .26 + (.3 - Math.abs(x)) * .2, .085, 'pearl', 0, '#f6d98a');
      if (name === 'middle' || name === 'thumb') stone(0, .5, .14, 'pearl');
    } else if (style === 'makie') {            // (2026-12-18, 烏羽城の姉妹) black urushi: deep lacquer with a breath of her colour, gold dust (nashiji) toward the tip, gold sakura petals, a gold rim
      band(0, AR, [[0, hc(h, .12, .2)], [.5, hc(h, .14, .1)], [1, hc(h, .1, .06)]]);
      for (let k = 0; k < 3; k++) blob((R() * 2 - 1) * .5, .3 + R() * (AR - .5), .25 + R() * .25, .5 + R() * .5, 'rgba(255,255,255,.06)', 'rgba(255,255,255,0)');     // the deep gloss of lacquer
      glitter(2600, .1, AR, y => Math.pow(y / AR, 2.2), .006, .015, () => R() < .7 ? gold() : '#fff3c4');
      const petal = (x, y, r, a) => { for (const [g, cc] of [[m, null], [f, 'rgb(170,24,255)']]) { g.save(); g.translate(x, y); g.rotate(a);
        for (let k = 0; k < 5; k++) { g.rotate(1.2566); const gr = cc ? null : g.createLinearGradient(0, 0, 0, r); if (gr) { gr.addColorStop(0, '#fbe7a6'); gr.addColorStop(1, '#d9a63f'); }
          g.fillStyle = cc || gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * .5, r * .3, r * .45, r * .95, r * .12, r); g.lineTo(0, r * .86); g.lineTo(-r * .12, r); g.bezierCurveTo(-r * .45, r * .95, -r * .5, r * .3, 0, 0); g.fill(); }
        g.fillStyle = cc || hc(h, .5, .3); g.beginPath(); g.arc(0, 0, r * .16, 0, 6.3); g.fill(); g.restore(); } };
      if (name === 'ring' || name === 'thumb') { petal(.05, AR * .55, .42, .3); petal(-.3, AR * .25, .18, 1.1); petal(.32, AR * .82, .14, -.4); }
      else if (name === 'middle') { petal(-.1, AR * .4, .22, .7); vein('#e2b653', .025, true, .08); }
      else vein('#e2b653', .025, true, name === 'index' ? .1 : -.1);
      for (const [g, cc] of [[m, '#e2b653'], [f, 'rgb(170,24,255)']]) { g.fillStyle = cc; g.fillRect(-1.3, AR - .1, 2.6, .2); }
      if (name === 'ring') stone(0, .2, .085, 'pearl', 0, '#f6d98a');
    } else if (style === 'hanabi') {           // (2026-12-18, 日輪の姉妹) a summer night: sheer orange jelly running to deep indigo at the tip, a firework bursting in gold and her colour, falling sparks
      band(0, AR, [[0, hc(h, .9, .78)], [.35, hc(h, .95, .58)], [.7, 'hsl(235,45%,22%)'], [1, 'hsl(240,50%,12%)']]);
      const burst = (x, y, r, n) => { for (let k = 0; k < n; k++) { const a = k / n * 6.283 + R() * .1, L1 = r * (.75 + R() * .25);
          for (let q = 2; q < 9; q++) fleck(x + Math.cos(a) * L1 * q / 8, y + Math.sin(a) * L1 * q / 8, .012 + q * .003, q > 6 ? '#ffffff' : (k % 2 ? '#fbe7a6' : hc(h, .95, .65))); }
        stone(x, y, .06, 'round', 0, '#ffe9b0'); };
      if (name === 'ring' || name === 'thumb') { burst(0, AR * .74, .46, 16); burst(-.36, AR * .5, .16, 8); }
      else if (name === 'middle') burst(.1, AR * .8, .3, 12);
      else glitter(260, AR * .55, AR, () => .8, .012, .022, () => R() < .5 ? '#fbe7a6' : '#ffffff');
      glitter(900, .1, AR * .7, y => .25, .006, .013, () => R() < .5 ? '#ffffff' : hc(h, .9, .8));
    } else {                                   // 'ombre': pale at the cuticle running to her colour gone deep at the tip; holographic flakes (reference 4)
      band(0, AR, [[0, hc(h, s * .75, .82)], [.12, hc(h, s * .85, .68)], [.36, hc(h, Math.min(.9, s), .46)], [1, deep]]);     // (ユーザー 2026-11-15: the white part stood out in play — the colour takes most of the nail, only the cuticle end is pale)
      for (let k = 0; k < 4; k++) blob((R() * 2 - 1) * .7, AR * (.05 + R() * .22), .3 + R() * .3, .6 + R() * .6, 'rgba(255,255,255,.16)', 'rgba(255,255,255,0)');     // soft pale clouds, like water colour
      const yC = AR * .42;
      glitter(3200, .1, AR, y => Math.max(.04, 1 - Math.abs(y - yC) / (AR * .36)) * .8, .007, .017, silver);
      glitter(110, .2, AR, y => Math.max(.1, 1 - Math.abs(y - yC) / (AR * .4)), .035, .065, holo, true);
      if (name === 'ring') { stone(0, .6, .17, 'round'); stone(-.28, .95, .08, 'round'); stone(.28, .95, .08, 'round'); }
      if (name === 'index' || name === 'thumb') stone(0, .5, .12, 'round');
    }
    m.restore(); f.restore();
  });
  const map = new THREE.CanvasTexture(mc); map.encoding = THREE.sRGBEncoding; map.anisotropy = 4;
  const fx = new THREE.CanvasTexture(fc); fx.anisotropy = 4;
  return { map, fx };
}
function buildHand(env) {
  const Hd = window.JANKA_HAND, rig = new THREE.Group(); if (!Hd) return rig;
  const b64 = t => { const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
  const q = new Uint16Array(b64(Hd.p).buffer), pos = new Float32Array(Hd.nv * 3), cb = b64(Hd.c), col = new Float32Array(Hd.nv * 3), lin = v => Math.pow(v / 255, 2.2);
  for (let i = 0; i < Hd.nv * 3; i++) { const k = i % 3; pos[i] = Hd.lo[k] + q[i] / 65535 * (Hd.hi[k] - Hd.lo[k]); col[i] = lin(cb[i]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(b64(Hd.i).buffer), 1));
  if (Hd.uv) { const ub = new Uint16Array(b64(Hd.uv).buffer), uv = new Float32Array(Hd.nv * 2); for (let i = 0; i < uv.length; i++) uv[i] = ub[i] / 65535; g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }   // (the nails' picture; the skin does not use it)
  if (Hd.n) { const nb = new Int8Array(b64(Hd.n).buffer), nr = new Float32Array(Hd.nv * 3); for (let i = 0; i < nr.length; i++) nr[i] = nb[i] / 127; g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); } else g.computeVertexNormals();
  // the second pose (pinching: the thumb under the tile, the forefinger on its face — ユーザー 2026-11-14) as a morph target
  if (Hd.mi) { const mi = new Uint16Array(b64(Hd.mi).buffer), mp = new Uint16Array(b64(Hd.mp).buffer), mn = new Int8Array(b64(Hd.mn).buffer), p2 = pos.slice(), n2 = g.attributes.normal.array.slice();
    for (let k = 0; k < mi.length; k++) for (let c = 0; c < 3; c++) { p2[mi[k] * 3 + c] = Hd.lo[c] + mp[k * 3 + c] / 65535 * (Hd.hi[c] - Hd.lo[c]); n2[mi[k] * 3 + c] = mn[k * 3 + c] / 127; }
    g.morphAttributes.position = [new THREE.BufferAttribute(p2, 3)]; g.morphAttributes.normal = [new THREE.BufferAttribute(n2, 3)]; }
  g.addGroup(0, Hd.nail * 3, 0); g.addGroup(Hd.nail * 3, (Hd.nt - Hd.nail) * 3, 1);
  // skin (ユーザー 2026-11-14: fair and clean like a hand model's — it glows a little from within, the shaded side stays rosy, never grey.
  // ユーザー 2026-11-15: a better feel of skin, but no wrinkles drawn out — every character is a young princess; smooth and lovely.)
  // The colour is the generator's (per vertex: rosy fingertips, a breath of pink at the knuckles). The mesh has no texture uv, so
  // the fine detail is solid noise in the hand's own space, worked very lightly into the normal: a fine, even grain (pores) and a
  // slow, soft unevenness — no lines, no folds. The gloss follows it (a moist sheen between the pores). Light: a soft wrap toward
  // the shade, red where light turns to shade (light passing through the flesh), a thin warm rim at grazing angles.
  // (ユーザー 2026-11-15: "still looks like plastic" — what plastic is: an even colour under a clean white shine. So: the shine is
  // low, wide and broken up (rougher, half the reflectance, little of the room mirrored); the colour is uneven as living skin is
  // (soft warmer and paler patches); the shade is not grey but deeper and redder; and where skin is close to skin — between the
  // fingers, under the hand — it is occluded, measured on the mesh by hand-gen.py (uv.y), again toward red.)
  const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, color: new THREE.Color(0xfbeae2).convertSRGBToLinear(), roughness: .62, metalness: 0, specularIntensity: .55, sheen: .22, sheenRoughness: .65, sheenColor: new THREE.Color(0xffd8c8), emissive: new THREE.Color(0xc08878), emissiveIntensity: .1, envMap: env, envMapIntensity: .12 });
  skin.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec3 vSkP; varying float vSkC; varying float vSkT; varying float vSkA;\n' + sh.vertexShader.replace('#include <morphtarget_vertex>', `#include <morphtarget_vertex>\n vSkP = transformed; vSkT = uv.x; vSkA = uv.y; vSkC = dot(position - vec3(${Hd.wrist.map(v => v.toFixed(3)).join(',')}), vec3(0., ${(-Math.sin(Hd.pitch)).toFixed(4)}, ${Math.cos(Hd.pitch).toFixed(4)}));`);   // (vSkC: how far up the arm from the cuff, on the unposed mesh — the shade stays on the wrist in both poses)
    sh.fragmentShader = `varying vec3 vSkP; varying float vSkC; varying float vSkT; varying float vSkA;
      float skH(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float skN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(skH(i), skH(i + vec3(1,0,0)), f.x), mix(skH(i + vec3(0,1,0)), skH(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(skH(i + vec3(0,0,1)), skH(i + vec3(1,0,1)), f.x), mix(skH(i + vec3(0,1,1)), skH(i + vec3(1,1,1)), f.x), f.y), f.z); }
      // (ユーザー 2026-11-15: a faint texture of skin — not wrinkles.) キメ: the fine net of skin — small raised cells with hair-thin
      // grooves between them (a cellular pattern in the hand's own space, a little larger than life so it reads at the table's
      // distance). Very shallow; it fades out where a cell would be smaller than about two pixels, so it never shimmers.
      vec3 skH3(vec3 p){ return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5453); }
      float skCell(vec3 p){ vec3 i = floor(p), f = fract(p), s = step(.5, f) * 2. - 1.; float d1 = 9., d2 = 9.;
        for (int k = 0; k < 8; k++) { vec3 o = vec3(float(k & 1), float((k >> 1) & 1), float((k >> 2) & 1)) * s, c = o + .15 + .7 * skH3(i + o) - f; float d = dot(c, c); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        return sqrt(d2) - sqrt(d1); }
      float skPore, skSlow, skKime;
      float skHeight(vec3 p){ skSlow = skN(p * 6.5); skPore = smoothstep(.5, .9, skN(p * 52.));
        float fade = smoothstep(.55, .22, length(fwidth(p)) * 27.); skKime = (1. - smoothstep(0., .3, skCell(p * 27. + skSlow * .6))) * fade;   // 1 in the grooves
        return -skPore * .34 + skSlow * .22 - skKime * .2; }
      vec3 skPerturb(vec3 surf_pos, vec3 n, vec2 dH, float fd){ vec3 sx = dFdx(surf_pos), sy = dFdy(surf_pos), r1 = cross(sy, n), r2 = cross(n, sx);
        float det = dot(sx, r1) * fd; vec3 g = sign(det) * (dH.x * r1 + dH.y * r2); return normalize(abs(det) * n - g); }
    ` + sh.fragmentShader
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float hh = skHeight(vSkP) * .0019; normal = skPerturb(-vViewPosition, normal, vec2(dFdx(hh), dFdy(hh)), faceDirection); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor * (.86 + .3 * skPore + .16 * skSlow + .1 * skKime), .05, 1.);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { vec3 sL = normalize((viewMatrix * vec4(.2, 1., .3, 0.)).xyz); float sn = dot(normalize(vNormal), sL), sv = 1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.);
      float skM = skN(vSkP * 2.3 + 11.), ao = clamp(vSkA, 0., 1.);
      diffuseColor.rgb *= (.975 + .05 * skSlow) * (1. - .42 * smoothstep(-.75, .12, vSkC));   // (the cuff's shade on the wrist)
      diffuseColor.rgb *= 1. - skKime * vec3(.012, .022, .022);   // (the grooves a breath darker and warmer)
      diffuseColor.rgb *= 1. + (skM - .5) * vec3(.10, -.03, -.07) + (skSlow - .5) * vec3(-.03, .02, .05);   // (uneven: rosier patches, paler ones)
      diffuseColor.rgb *= mix(vec3(.86, .66, .62), vec3(1.), smoothstep(-.7, .55, sn)) * mix(vec3(.6, .36, .32), vec3(1.), ao);   // (the shade and the occluded places: deeper and redder, not grey)
      totalEmissiveRadiance *= .45 + .55 * ao;
      totalEmissiveRadiance += diffuseColor.rgb * (vec3(1., .34, .24) * (smoothstep(-.6, .05, sn) * (1. - smoothstep(.0, .6, sn)) * .36 + sv * sv * sv * .18) + vec3(1., .86, .8) * (smoothstep(-1., .4, sn) * .06 + pow(.5 + .5 * sn, 2.) * .12)
        + vec3(1., .26, .16) * vSkT * (smoothstep(.4, -.7, sn) * .55 + sv * sv * .3)) * (1. - .5 * smoothstep(-.75, .12, vSkC)); }`); };   // (… and where the flesh is thin — fingers, the webs between them, the hand's edge: vSkT, measured on the mesh by hand-gen.py — light comes through it red on the side away from the light)   // (a soft key from above gives the hand its roundness: brighter on top, never dark below)
  // the nails (ユーザー 2026-11-15): gel nails with a painted look per player (nailArt above) — the colour, and one picture read as
  // height / roughness / metalness, under a clear top coat. Glitter and stones are metal in that picture: they mirror the room, and
  // flash as the hand turns (tiny facets, each with its own tilt).
  const mkNail = (style, col) => { const a = nailArt(style, col, matchMedia('(pointer: coarse)').matches);
    const nm = new THREE.MeshPhysicalMaterial({ map: a.map, bumpMap: a.fx, bumpScale: 1.4, roughnessMap: a.fx, metalnessMap: a.fx, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: .04, envMap: env, envMapIntensity: 1.15,
      emissive: new THREE.Color(0xffffff), emissiveMap: a.map, emissiveIntensity: .1 });   // (a little of its own colour in the shade: gel is sheer, it never goes grey)
    nm.onBeforeCompile = sh => {
      sh.vertexShader = 'varying vec3 vNkP;\n' + sh.vertexShader.replace('#include <morphtarget_vertex>', '#include <morphtarget_vertex>\n vNkP = transformed;');
      sh.fragmentShader = 'varying vec3 vNkP;\nfloat nkH(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 c = floor(vNkP * 70.); vec3 fn = normalize(vec3(nkH(c + 1.), nkH(c + 2.), nkH(c + 3.)) - .5);
        float sp = pow(max(0., dot(reflect(normalize(vViewPosition), normalize(vNormal)), fn)), 7.);
        totalEmissiveRadiance += vec3(1., .97, .98) * sp * metalnessFactor * 1.6; }`); };
    return nm; };
  rig.mkNail = mkNail;   // (not in userData: clone() copies that through JSON)
  const nail = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xf0c4c0).convertSRGBToLinear(), roughness: .2, envMap: env, envMapIntensity: .8 });   // (a plain stand-in: each seat gets its painted nails in _sleeve — no pictures are made for nails nobody wears)
  const PCQ = !matchMedia('(pointer: coarse)').matches;   // (desktop only — ユーザー 2026-11-15: the heavier touches may be for PC alone)
  const hand = new THREE.Mesh(g, [skin, nail]); hand.castShadow = true; hand.receiveShadow = PCQ;   /* (PC: the sleeve and the fingers shade the hand, thinly — only the key light is shadowed, the hand's own glow is not) */ hand.frustumCulled = false; rig.add(hand); if (Hd.mi) hand.morphTargetInfluences = [0];
  // the sleeve (ユーザー 2026-11-14: only a glimpse of the wrist, the sleeve long; a pattern as on a Chinese dress): crimson silk
  // brocade — gold flower roundels and cloud scrolls woven in — closing just above the wrist in a black band between two gold pipings.
  const bro = brocadeTex('#8c1626');
  // (ユーザー 2026-11-14: woven cloth — matt, a soft fuzz at the edges. 2026-11-15: more real — the gold of the brocade is metal thread
  // and catches the light (its own roughness / metalness picture), the cloth hangs in folds (below) and is darker in them.)
  const clothFx = brocadeTex('#000', true);
  const cloth = new THREE.MeshPhysicalMaterial({ map: bro, vertexColors: true, roughness: 1, metalness: 1, roughnessMap: clothFx, metalnessMap: clothFx, sheen: .6, sheenRoughness: .8, sheenColor: new THREE.Color(0xb08078), envMap: env, envMapIntensity: .42, bumpMap: weaveTex(), bumpScale: 1.2 });
  // (ユーザー 2026-11-15: not plastic — woven cloth is never one even colour: the threads take the dye unevenly (long faint streaks along
  // the weave, a fine grain across it), and the cloth is a little darker and deeper where it turns from the light)
  cloth.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec3 vClP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vClP = position;');
    sh.fragmentShader = `varying vec3 vClP;
      float clH(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float clN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(clH(i), clH(i + vec3(1,0,0)), f.x), mix(clH(i + vec3(0,1,0)), clH(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(clH(i + vec3(0,0,1)), clH(i + vec3(1,0,1)), f.x), mix(clH(i + vec3(0,1,1)), clH(i + vec3(1,1,1)), f.x), f.y), f.z); }
    ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float st = clN(vClP * vec3(14., 14., 1.1)), gr = clN(vClP * vec3(3., 3., 26.)), sl = clN(vClP * 1.3);
        diffuseColor.rgb *= (.86 + .2 * st + .1 * gr) * (.9 + .2 * sl);
        vec3 cL = normalize((viewMatrix * vec4(.2, 1., .3, 0.)).xyz); diffuseColor.rgb *= mix(vec3(.72, .68, .74), vec3(1.), smoothstep(-.5, .7, dot(normalize(vNormal), cL))); }`); };
  const band = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x14080c).convertSRGBToLinear(), roughness: .6 });
  rig.clothMat = cloth;   // (not in userData: clone() copies that through JSON)
  const gold = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xd9b062).convertSRGBToLinear(), roughness: .32, metalness: .85, envMap: env, envMapIntensity: .9 });
  const sl = new THREE.Group(); sl.position.set(Hd.wrist[0], Hd.wrist[1], Hd.wrist[2]); sl.rotation.x = Hd.pitch; rig.add(sl);   // from just above the wrist on up the arm
  { const r0 = Hd.wr ? Hd.wr[0] * 1.1 : .8, SY = Hd.wr ? Math.min(1, Hd.wr[1] * 1.16 / r0) : .8, r1 = r0 + .95, Ls = 15;   // (the cuff fits the wrist of the model)
    // the cloth hangs: long soft folds running up the arm (deeper where the sleeve is wide), small gathers above the cuff, and the
    // underside sagging under its own weight. The folds' hollows are shaded (vertex colour). More segments on a desktop.
    const fine = !matchMedia('(pointer: coarse)').matches, cg = new THREE.CylinderGeometry(r1, r0, Ls, fine ? 44 : 28, fine ? 30 : 14, true); cg.rotateX(PI / 2); cg.translate(0, 0, Ls / 2 + .34);
    { const P = cg.attributes.position, col = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i) - .34, th = Math.atan2(y, x), r = Math.hypot(x, y), near = Math.min(1, z / 1.4), a = (.06 + .02 * z) * (fine ? 1.5 : 1) * near * near * (3 - 2 * near);
        const f = Math.sin(3 * th + .22 * z + .6) * .5 + Math.sin(5 * th - .17 * z + 2.1) * .32 + Math.sin(8 * th + .36 * z + 4.) * .18, g = Math.sin(z * 5.2 + 1.6 * Math.sin(2 * th + .5)) * Math.exp(-z / 1.5) * near;
        const d = a * f + .04 * g, rr = r + d, sag = Math.pow(Math.max(0, -Math.sin(th)), 2) * .028 * Math.pow(z, 1.25);
        P.setXYZ(i, Math.cos(th) * rr, Math.sin(th) * rr - sag, z + .34);
        const sh = 1 - Math.max(0, -f) * (fine ? .5 : .42) * Math.min(1, a / .14) - Math.max(0, -g) * .22; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = sh * sh; }
      cg.setAttribute('color', new THREE.BufferAttribute(col, 3)); cg.computeVertexNormals();
      // (the seam: the first and last column of the cylinder are the same place — give them one normal)
      const N = cg.attributes.normal, cols = (fine ? 44 : 28) + 1, rows = (fine ? 30 : 14) + 1; for (let rw = 0; rw < rows; rw++) { const a0 = rw * cols, b0 = a0 + cols - 1, nx = N.getX(a0) + N.getX(b0), ny = N.getY(a0) + N.getY(b0), nz = N.getZ(a0) + N.getZ(b0), l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(a0, nx / l, ny / l, nz / l); N.setXYZ(b0, nx / l, ny / l, nz / l); } }
    const m = new THREE.Mesh(cg, cloth); m.receiveShadow = fine; m.scale.set(1, SY, 1); m.castShadow = true; m.userData.sleeve = true; sl.add(m);
    const bg = new THREE.CylinderGeometry(r0 + .02, r0 - .02, .34, 28, 1, true); bg.rotateX(PI / 2); bg.translate(0, 0, .17); const bm = new THREE.Mesh(bg, band); bm.scale.set(1, SY, 1); sl.add(bm);
    for (const z of [0, .34]) { const cuff = new THREE.Mesh(new THREE.TorusGeometry(r0 + (z ? .02 : -.02), .045, 8, 32), gold); cuff.position.z = z; cuff.scale.set(1, SY, 1); cuff.castShadow = true; sl.add(cuff); }
    const cap = new THREE.Mesh(new THREE.CircleGeometry(r0 - .04, 24), band); cap.scale.set(1, SY, 1); cap.rotation.y = PI; cap.position.z = .06; sl.add(cap); }
  // (the sleeve follows the wrist between the two poses)
  if (Hd.wristA) { const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), qB = new THREE.Quaternion().setFromAxisAngle(X, Hd.pitch), qA = new THREE.Quaternion().setFromAxisAngle(Z, Hd.rollA).multiply(new THREE.Quaternion().setFromAxisAngle(X, Math.min(Hd.dpA + Hd.pitch, -.12)))   /* (pinching, the hand dips at the wrist; the forearm stays level — it must not go down into the table) */, pB = new THREE.Vector3().fromArray(Hd.wrist), pA = new THREE.Vector3().fromArray(Hd.wristA);
    buildHand.K = { pB, pA, qB, qA }; }
  rig.scale.setScalar(.84);   // (a little under life size against the tiles: it must not hide the table)
  return rig;
}
const ROW = 6;
// the opponents' hand rows stand inside the slot the automatic table raises them from (ユーザー 2026-11-15) — the slot pressed into
// the felt runs x −7.3…7.3, z 7.42…8.40 from its owner's side: the row starts at its left end and stands on its middle line
const HX0 = -7.27, HZ = 7.91, HGAP = 0.25;
// the hand pushing tiles along the row with the pads of its ring and little fingers (found on the mesh, tools: the two pads lie in one
// upright plane at this roll and yaw): where the rig's origin is from the pushed tile — x behind its right face, y above its top, z
const PUSH = { roll: -1.5, yaw: -.37, x: .06, y: .19, z: -.45 };
const MJ = k => k * k * k * (10 - 15 * k + 6 * k * k);   // the ease of a reaching arm (minimum jerk): gentle start, gentle stop
const SPD = 1.6;   // every movement on the table runs this much faster than its written duration (ユーザー 2026-11-14: a little quicker overall)
const PI = Math.PI;
// (2026-12-09, ユーザー「麻雀の負荷軽減」) a frame redraws only the parts of the screen that changed — see _draw; ?nopart: the whole frame every time
const PART = !/[?&]nopart\b/.test(location.search);

function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// 牌の種類と赤：既定はリーチ麻雀（136枚、赤五 16/52/88）。国標麻将（card/gbmj/）は new Table3D(host, { tiles: 144, red: false, ankanDown: 4, meldX0: 5.6 })：
// id 136〜143 は花牌（種類 34〜41）、赤なし、暗槓は4枚とも伏せる。雀華・リーチ麻雀は引数なしで今までどおり。
const tType = id => id < 136 ? id >> 2 : 34 + (id - 136);
class Table3D {
  constructor(host, opt) {
    this.host = host;
    this.opt = Object.assign({ tiles: 136, red: true, ankanDown: 2 }, opt || {});
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: (window.devicePixelRatio || 1) < 1.5, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: PART });   // (2026-11-14, optimisation: a high-density screen is already sharp — no multisampling on top; and the faster GPU when there are two. 2026-11-15: a phone now draws at 2× (prMax) — sharp enough without it)
    // the graphics context lost and given back (see lean): the let-go pictures are drawn again, the shadows redone, a frame drawn
    r.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ctxLost = true; }, false);
    r.domElement.addEventListener('webglcontextrestored', () => { this.ctxLost = false; relean(); r.shadowMap.needsUpdate = true; this.dirty = true;
      try { if (this._syncInst) this._syncInst(); this._draw(true); } catch (e) {} }, false);
    const mobile = matchMedia('(pointer: coarse)').matches;
    this.mobile = mobile;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5)); this.prMax = mobile ? 1.25 : 1.5; this.dyn = 1;
    // (2026-12-09) solid things are drawn nearest first, ordered by how far each reaches from the eye (its bounding sphere's far
    // side): what lies behind is then mostly hidden before it is shaded — the cloth and the rails last, not first (as with the
    // portal's tables, atlas/table3d.js); ?nof2b: three.js's own order
    if (r.setOpaqueSort && !/[?&]nof2b\b/.test(location.search)) { const sf = new WeakMap(), c0 = new THREE.Vector3(), d0 = new THREE.Vector3();
      const far = o => { const f = r.info.render.frame, e = sf.get(o); if (e && e[0] === f) return e[1]; const C = this.camera, g = o.geometry;
        const bs = o.boundingSphere || (g && (g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere))); let z = 0;
        if (bs && C) { C.getWorldDirection(d0); z = c0.copy(bs.center).applyMatrix4(o.matrixWorld).sub(C.position).dot(d0) + bs.radius * o.matrixWorld.getMaxScaleOnAxis(); }
        if (e) { e[0] = f; e[1] = z; } else sf.set(o, [f, z]); return z; };
      const plain = m => m.depthWrite && m.depthTest && !m.stencilWrite && m.blending === 1 && m.depthFunc === 3;
      r.setOpaqueSort((a, b) => { if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder; if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
        const pa = plain(a.material), pb = plain(b.material); if (pa !== pb) return pa ? -1 : 1;
        if (pa) { const za = far(a.object), zb = far(b.object); return za !== zb ? za - zb : a.id - b.id; }
        return a.material.id !== b.material.id ? a.material.id - b.material.id : a.z !== b.z ? a.z - b.z : a.id - b.id; }); }
    r.outputEncoding = THREE.sRGBEncoding;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;   // (redrawn only when something moved — not for the dora's glint: _loop)
    host.appendChild(r.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.5, 200);
    // (2026-11-16, ユーザー: phones' batteries) the frame loop sleeps once nothing has moved for a moment, and wakes when the table
    // is marked to be drawn or a movement is added (setting `dirty`, `tweens` or `handFx`, or pushing onto them) — see _loop
    const wakeArr = arr => { arr.push = (...a) => { this._wake(); return Array.prototype.push.apply(arr, a); }; return arr; };
    Object.defineProperty(this, 'dirty', { get() { return this._d; }, set(v) { this._d = v; if (v) this._wake(); } });
    Object.defineProperty(this, 'tweens', { get() { return this._tw; }, set(v) { this._tw = wakeArr(v); if (v.length) this._wake(); } });
    Object.defineProperty(this, 'handFx', { get() { return this._hf; }, set(v) { this._hf = wakeArr(v); if (v.length) this._wake(); } });
    this.tweens = [];
    this.handFx = [];
    this.tiles = new Map();
    this.faceTex = new Map();
    this.dirty = true; this.partOn = true;
    this.build(mobile);
    this.scene.traverse(o => { if (o.isLight) o.layers.enable(1); });   // (the overlay pass draws layer 1 only: the lights must reach it)
    this.resize();
    this._ro = new ResizeObserver(() => { this.resize(); try { this._syncInst(); this._draw(true); } catch (e) {} });   // (drawn at once: a resized canvas is blank until drawn)
    this._ro.observe(host);
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  // ---------------------------------------------------------------- scene
  build(mobile) {
    const s = this.scene;
    // The table's light (ユーザー 2026-11-14 — the rule for every skin of the table, whatever its cloth): low contrast; a soft pool of
    // light on the middle of the table, the rim a tone lower. So the fill and the key are a little under what a flat light would
    // need, and a wide, fully soft spot from above the middle adds the rest: brightest at the score unit, easing off to the rails
    // (no edge to the pool — penumbra 1). It is light, not paint: the cloth's own texture stays even, so a new skin gets the same mood.
    // (ユーザー 2026-11-15, a reference shot of another game's table: brighter and clearer overall — more fill, a stronger pool)
    s.add(new THREE.HemisphereLight(0xf2f6ff, 0x141a30, 0.3));
    const pool = new THREE.SpotLight(0xfff3e2, 0.84, 0, 0.46, 1, 1); pool.position.set(0, 24, 1.5); pool.target.position.set(0, 0, 0.6); s.add(pool); s.add(pool.target);
    const key = new THREE.DirectionalLight(0xffffff, 0.33);
    key.position.set(-6, 22, 10);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    this.key = key;
    const sc = key.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 4; sc.far = 50;
    key.shadow.bias = -0.0006; key.shadow.radius = 3;
    s.add(key);
    const rim = new THREE.DirectionalLight(0xd9c8ff, 0.25); rim.position.set(8, 10, -12); s.add(rim);

    // ---- the felt: a quiet dusty blue cloth (ユーザー: the blue is fine, but quieter and felt-like) with the seams of an automatic
    // table pressed into it — the centre lift panel round the score unit, the four flaps that swallow the tiles (the square
    // with its diagonals, as on a real table) and the four slots the walls rise from.
    const U = 2048 / 21.2;                       // texture px per world unit
    let fc = bakedCanvas('felt');
    if (!fc) { fc = document.createElement('canvas'); fc.width = fc.height = 2048;
    const g = fc.getContext('2d');
    { const N = mkNoise(11), A = N.oct([6, 12, 24, 48, 96]), img = g.createImageData(2048, 2048), d = img.data;
      for (let y = 0; y < 2048; y++) for (let x = 0; x < 2048; x++) {
        const u = x / 2048, v = y / 2048, rq = Math.min(1, Math.max(0, (Math.hypot(u - .5, v - .5) - .2) / .42)), vig = 1.14 - .3 * rq * rq * (3 - 2 * rq);   // (ユーザー 2026-11-15, a reference shot: the cloth bright in the middle and clearly deeper toward the rails — in the cloth itself, so the tiles stay evenly lit)
        const m = (N.fbm(A, u, v) - .5) * .16, n = (N.R() - .5) * .09, f = vig * (1 + m + n), p = (y * 2048 + x) * 4;
        if (GREEN) { d[p] = 36 * f; d[p + 1] = 92 * f; d[p + 2] = 66 * f; } else if (RED) { d[p] = 80 * f; d[p + 1] = 30 * f; d[p + 2] = 37 * f; } else { d[p] = 32 * f; d[p + 1] = 58 * f; d[p + 2] = 104 * f; } d[p + 3] = 255;   // (ユーザー 2026-11-15: the lake blue was too vivid — back to the calm dusty navy; the middle-bright shading stays)   // (ユーザー 2026-11-15: a hue that sits better with the brown frame and the tiles — a clear lake blue, a touch toward teal; was a dusty navy 32,56,100)
      }
      g.putImageData(img, 0, 0); }
    g.translate(1024, 1024);
    // a seam: a dark hairline with a pale edge beside it (the cloth turns over the plate's edge)
    const seam = draw => { g.lineJoin = 'round';
      g.strokeStyle = 'rgba(8,14,30,.5)'; g.lineWidth = 4.5; g.save(); draw(); g.stroke(); g.restore();
      g.strokeStyle = 'rgba(190,210,245,.12)'; g.lineWidth = 2; g.save(); g.translate(2.5, 3); draw(); g.stroke(); g.restore(); };
    const rr = (h, r) => { g.beginPath(); g.moveTo(-h + r, -h); g.lineTo(h - r, -h); g.quadraticCurveTo(h, -h, h, -h + r); g.lineTo(h, h - r); g.quadraticCurveTo(h, h, h - r, h); g.lineTo(-h + r, h); g.quadraticCurveTo(-h, h, -h, h - r); g.lineTo(-h, -h + r); g.quadraticCurveTo(-h, -h, -h + r, -h); g.closePath(); };
    const cI = 2.62 * U, cO = 5.35 * U;
    seam(() => rr(cI, .3 * U)); seam(() => rr(cO, .25 * U));
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) seam(() => { g.beginPath(); g.moveTo(x * (cI - .08 * U), y * (cI - .08 * U)); g.lineTo(x * (cO - .06 * U), y * (cO - .06 * U)); });
    for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * PI / 2); seam(() => { const x0 = -7.3 * U, y0 = 7.42 * U, w = 14.6 * U, h = .98 * U, r = .16 * U; g.beginPath(); g.moveTo(x0 + r, y0); g.lineTo(x0 + w - r, y0); g.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); g.lineTo(x0 + w, y0 + h - r); g.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h); g.lineTo(x0 + r, y0 + h); g.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r); g.lineTo(x0, y0 + r); g.quadraticCurveTo(x0, y0, x0 + r, y0); g.closePath(); }); g.restore(); }
    // the dark well the score unit stands in (its shadow on the cloth)
    { const sh = g.createRadialGradient(0, 0, 1.5 * U, 0, 0, 2.6 * U); sh.addColorStop(0, 'rgba(4,8,18,.6)'); sh.addColorStop(.75, 'rgba(4,8,18,.3)'); sh.addColorStop(1, 'rgba(4,8,18,0)'); g.fillStyle = sh; g.fillRect(-2.7 * U, -2.7 * U, 5.4 * U, 5.4 * U); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    keepGen('felt', fc); }
    const feltBaked = !!BAKED.felt && BAKED.felt.complete && BAKED.felt.naturalWidth;
    const felt = lean(new THREE.CanvasTexture(fc), feltBaked ? () => bakedCanvas('felt') : null); felt.encoding = THREE.sRGBEncoding; felt.anisotropy = 8;
    const table = new THREE.Mesh(new THREE.PlaneGeometry(21.2, 21.2), new THREE.MeshStandardMaterial({ map: felt, roughness: 1, metalness: 0, bumpMap: napTex(), bumpScale: .012 }));
    table.rotation.x = -PI / 2; table.receiveShadow = true; s.add(table);
    // ---- the floor under the table: a dark Chinese carpet (ユーザー 2026-11-14) — an indigo field with scattered roundels and
    // cloud scrolls, a rust border with the key fret (回紋) in old gold between dark bands. Under the table, so only its outer
    // part shows round the table (lying on the floor the table stands on).
    { const RS = GREEN || RED ? 1.7 : 1;   // (大百科の2つの麻雀：縦長の画面で奥の絨毯の端が黒い線に見えた — ユーザー 2026-11-29。絨毯を大きくして画面の奥まで敷く)
      const rug = new THREE.Mesh(new THREE.PlaneGeometry(38 * RS, 30 * RS), (() => { const t = rugTex(); return new THREE.MeshStandardMaterial({ map: t, color: 0x5e5e5e, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .05, roughness: 1, metalness: 0 }); })());   // (a rug a little larger than the table, its border in view; dim — barely there, just readable)
      rug.rotation.x = -PI / 2; rug.position.y = -0.38; rug.receiveShadow = true; s.add(rug); }   // (just above the dark floor plane below)

    // ---- the frame: four walnut rails with rounded edges and four rounded corner blocks, lacquered; a black lip round the cloth
    const wood = woodTex(); this.envTex = this.envTex || studioEnv();
    // (ユーザー 2026-11-14: glossy — a deep lacquer over the open-pored wood: the coat is near mirror-smooth and shows the room's lights
    // as long highlights along the rails, the wood under it stays satin, the pores read through the coat as a fine texture)
    const rimMat = new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bump, bumpScale: .45, roughness: .18, metalness: 0, envMap: this.envTex, envMapIntensity: 1.25 });   // (2026-11-14, optimisation: the lacquer's gloss in one smooth layer instead of a clear coat over a satin wood)
    const lipMat = new THREE.MeshStandardMaterial({ color: 0x0d0d10, roughness: .45, metalness: .2 });
    const RW = 1.75, RH0 = -0.28, RH1 = 0.92, RR = 0.26, RL = 21.1, RC = 10.55 + RW / 2;   // rail: width, bottom, top, edge radius, length, centre line
    { const sh = new THREE.Shape(), x0 = -RW / 2, x1 = RW / 2;
      sh.moveTo(x0 + RR, RH0); sh.lineTo(x1 - RR, RH0); sh.quadraticCurveTo(x1, RH0, x1, RH0 + RR); sh.lineTo(x1, RH1 - RR); sh.quadraticCurveTo(x1, RH1, x1 - RR, RH1);
      sh.lineTo(x0 + RR, RH1); sh.quadraticCurveTo(x0, RH1, x0, RH1 - RR); sh.lineTo(x0, RH0 + RR); sh.quadraticCurveTo(x0, RH0, x0 + RR, RH0);
      const rg = new THREE.ExtrudeGeometry(sh, { depth: RL, bevelEnabled: false, curveSegments: 5 }); rg.translate(0, 0, -RL / 2);
      const P = rg.attributes.position, UV = rg.attributes.uv, cy = (RH0 + RH1) / 2;
      for (let i = 0; i < P.count; i++) UV.setXY(i, P.getZ(i) / RL + .5, Math.atan2(P.getX(i), P.getY(i) - cy) / (2 * PI) * 1.15 + .5);   // (the whole board along the rail, once)   // the grain runs along the rail and wraps round its section (the join is underneath)
      rg.rotateY(PI / 2);
      // (each rail its own cut of the board — another stretch, other rings: the same texture, its uv shifted per rail)
      const shifted = (geo, du, dv) => { const q = geo.clone(), U = q.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) + du, U.getY(i) + dv); return q; };
      for (let k = 0; k < 4; k++) { const a = k * PI / 2, b = new THREE.Mesh(shifted(rg, k * .37, k * .29), rimMat); b.position.set(Math.sin(a) * RC, 0, Math.cos(a) * RC); b.rotation.y = a; b.castShadow = b.receiveShadow = true; s.add(b);
        const lip = new THREE.Mesh(new THREE.BoxGeometry(21.2, 0.2, 0.12), lipMat); lip.position.set(Math.sin(a) * 10.56, 0.1, Math.cos(a) * 10.56); lip.rotation.y = a; s.add(lip); } }
    { const E = RW + .06, cr = 1.15, bv = .2, sh = new THREE.Shape();   // corner block: a square whose outer corner is rounded, its top edge rounded like the rails'
      sh.moveTo(0, 0); sh.lineTo(E, 0); sh.lineTo(E, E - cr); sh.quadraticCurveTo(E, E, E - cr, E); sh.lineTo(0, E); sh.closePath();
      const cg = new THREE.ExtrudeGeometry(sh, { depth: RH1 - RH0 - bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelOffset: -bv, bevelSegments: 4, curveSegments: 8 });
      cg.rotateX(-PI / 2); cg.translate(0, RH0, 0);   // (shape x → x, shape y → −z, height → y)
      const P = cg.attributes.position, UV = cg.attributes.uv;
      for (let i = 0; i < P.count; i++) UV.setXY(i, (P.getX(i) + P.getZ(i)) / RL + .31, (P.getX(i) - P.getZ(i)) / 3.4 + P.getY(i) * .25);   // grain across the corner
      for (let k = 0; k < 4; k++) { const cq = cg.clone(), U = cq.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) + .13 + k * .23, U.getY(i) + .61 + k * .17);
        const m = new THREE.Mesh(cq, rimMat); m.rotation.y = k * PI / 2; const q = this.local(k, 10.53, -10.53 + 0); m.position.set(0, 0, 0);
        // the block's own corner sits at the cloth's corner (+x, −z in its own frame), turned round the table's centre
        const piv = new THREE.Group(); piv.rotation.y = k * PI / 2; m.rotation.y = 0; m.position.set(10.53, 0, -10.53); piv.add(m); m.castShadow = m.receiveShadow = true; s.add(piv); void q; } }
    const under = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x05040a).convertSRGBToLinear() }));   // (the floor beyond the rug: the same dark as the page round the table — ユーザー 2026-11-14: a lighter band showed at the top)
    under.rotation.x = -PI / 2; under.position.y = -0.4; s.add(under);

    // ---- the score unit (the centre of an automatic table): a rounded panel under a clear cover, standing on a narrower
    // neck in its well — the lift the tiles go down. Two canvases: the panel as it looks, and what glows (the LEDs and the screen).
    this.conCanvas = document.createElement('canvas'); this.conCanvas.width = this.conCanvas.height = 1024 * CK;
    this.conGlow = document.createElement('canvas'); this.conGlow.width = this.conGlow.height = 1024 * CK;
    this.conTex = new THREE.CanvasTexture(this.conCanvas); this.conTex.encoding = THREE.sRGBEncoding; this.conTex.anisotropy = 8;
    this.conETex = new THREE.CanvasTexture(this.conGlow); this.conETex.encoding = THREE.sRGBEncoding; this.conETex.anisotropy = 8;
    const CH = 1.95, CR = 0.46;                  // half size, corner radius
    const rsq = (h, r) => { const p = new THREE.Shape(); p.moveTo(-h + r, -h); p.lineTo(h - r, -h); p.quadraticCurveTo(h, -h, h, -h + r); p.lineTo(h, h - r); p.quadraticCurveTo(h, h, h - r, h); p.lineTo(-h + r, h); p.quadraticCurveTo(-h, h, -h, h - r); p.lineTo(-h, -h + r); p.quadraticCurveTo(-h, -h, -h + r, -h); return p; };
    const cgeo = new THREE.ExtrudeGeometry(rsq(CH - .07, CR), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 3, curveSegments: 6 });
    for (const t of [this.conTex, this.conETex]) { t.repeat.set(1 / (CH * 2), 1 / (CH * 2)); t.offset.set(.5, .5); }
    const conTop = new THREE.MeshStandardMaterial({ map: this.conTex, roughness: .14, metalness: .25, envMap: this.envTex, envMapIntensity: .7, emissive: 0xffffff, emissiveMap: this.conETex, emissiveIntensity: .95 });
    const conSide = new THREE.MeshStandardMaterial({ color: 0x9aa0aa, roughness: .28, metalness: .9, envMap: this.envTex, envMapIntensity: .8 });   // a bright metal trim round the panel
    const con = new THREE.Mesh(cgeo, [conTop, conSide]);
    con.rotation.x = -PI / 2; con.position.y = 0.36; con.castShadow = true; con.receiveShadow = true; s.add(con);
    const neck = new THREE.Mesh(new THREE.ExtrudeGeometry(rsq(CH - .3, CR - .1), { depth: 0.36, bevelEnabled: false, curveSegments: 4 }), new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: .7, metalness: .3 }));
    neck.rotation.x = -PI / 2; neck.position.y = 0.0; s.add(neck);
    // (ユーザー 2026-11-19「手番ライトを一定周期で光らせる」) a soft glow laid over the lit turn light, breathing in with the dora's glint
    { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const q = c.getContext('2d');
      const gx = q.createLinearGradient(0, 0, 512, 0); gx.addColorStop(0, 'rgba(255,150,40,0)'); gx.addColorStop(.18, 'rgba(255,170,60,.75)'); gx.addColorStop(.5, 'rgba(255,215,140,1)'); gx.addColorStop(.82, 'rgba(255,170,60,.75)'); gx.addColorStop(1, 'rgba(255,150,40,0)');
      q.fillStyle = gx; q.fillRect(0, 0, 512, 64);
      q.globalCompositeOperation = 'destination-in'; const gy = q.createLinearGradient(0, 0, 0, 64); gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(.5, 'rgba(0,0,0,1)'); gy.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gy; q.fillRect(0, 0, 512, 64);
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
      this.turnMat = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); this.turnMat.color.setScalar(2.4);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, .3), this.turnMat); m.rotation.x = -PI / 2; m.position.set(0, .556, 446 / 1024 * CH * 2);
      this.turnGlow = new THREE.Group(); this.turnGlow.add(m); this.turnGlow.visible = false; s.add(this.turnGlow); }

    // riichi sticks
    const stc = document.createElement('canvas'); stc.width = 256; stc.height = 24;
    const sg = stc.getContext('2d'); sg.fillStyle = '#f7f3ea'; sg.fillRect(0, 0, 256, 24); sg.fillStyle = '#d42a2a'; sg.beginPath(); sg.arc(128, 12, 8, 0, 7); sg.fill();
    const stTex = new THREE.CanvasTexture(stc); stTex.encoding = THREE.sRGBEncoding;
    const stMat = new THREE.MeshStandardMaterial({ map: stTex, roughness: .4 });
    this.sticks = [0, 1, 2, 3].map(k => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.07, 0.2), [stMat, stMat, stMat, stMat, stMat, stMat]);
      const p = this.local(k, -0.4, 2.42);
      m.position.set(p.x, 0.05, p.z); m.rotation.y = k * PI / 2; m.visible = false; m.castShadow = true; s.add(m);
      return m;
    });

    // shared tile geometry/materials
    // the tiles (2026-11-14, as 上海's): rounded white blocks with a purple back — corners and edges rounded, the face
    // carved (normal map from tiles.js). One shared geometry for the white part and one for the back.
    { const tg = tileGeos(W, H, D, 0.16, 0.1, 0.28, 0.1), tb = tileGeos(W, H, D, 0.16, 0.05, 0.28, 0.05); this.geoFront = tg.front; this.geoBack = tb.back; }   // (ユーザー 2026-11-14: the face keeps its full round edge; the purple back has the crisper edge of the tiles in the dora box — the two meet on the straight side, same outline)   // (one rounded block, split where the white meets the purple)
    this.matIvory = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xe6e5df).convertSRGBToLinear(), roughness: .38, metalness: 0 });
    // the back (2026-11-14, ユーザー：紫をもう少し淡く、高級石を磨いたような質感): a pale lavender stone with soft veins, polished
    // (a clear coat over it, a little studio light reflected in it) — four cuts of the same slab so neighbours don't match
    this.envTex = this.envTex || studioEnv();
    const stone = stoneTex();
    this.matBacks = [0, 1, 2, 3].map(k => { const t = stone.clone(); t.needsUpdate = true; t.offset.set(k * .27, k * .41);
      return new THREE.MeshStandardMaterial({ map: t, roughness: .26, metalness: 0, envMap: this.envTex, envMapIntensity: 1.35 }); });   // (2026-11-14, optimisation: the same polished look without the clear-coat layer — the light it reflected is put into a smoother, brighter-reflecting surface)   // (2026-11-14, ユーザー: a little more sheen — stone polished by hand, not a gloss coat: a denser stone (ior 2.1: it gives back about three times the light of the plain 1.5) under a soft coat, both rough enough that the room shows as a broad glow, never as a mirror image)
    this.matBack = this.matBacks[0];
    this.matHi = new THREE.MeshStandardMaterial({ color: 0xfff1b8, roughness: .35, emissive: 0x6a5208, emissiveIntensity: .45 });
    this.setInfo({ round: 0, kyoku: 0, honba: 0, kyotaku: 0, left: 70, scores: [25000, 25000, 25000, 25000], dealer: 0, turn: -1 });
  }

  // (2026-11-28) the faces drawn before the tile sheets / the font arrived: painted again in place (the materials stay, so every tile on the table follows)
  refaces() {
    if (!this.faceTex) return;
    for (const [k, m] of this.faceTex) { const t = parseInt(k, 10), red = /r$/.test(k), tex = m.normal.map; if (!tex) continue;
      tex.image = MJTiles.canvas(t, red); tex.needsUpdate = true;
      if (MJTiles.sheets() && !NONRM) { const nm = m.normal.normalMap; if (nm) { nm.image = MJTiles.normal(t, red); nm.needsUpdate = true; } else { const n = new THREE.CanvasTexture(MJTiles.normal(t, red)); n.anisotropy = 8; for (const k2 in m) if (m[k2] && m[k2].isMaterial) { m[k2].normalMap = n; m[k2].needsUpdate = true; } } } }
  }
  isRed(id) { return this.opt.red && (id === 16 || id === 52 || id === 88); }
  faceMat(id) {
    const t = tType(id), red = this.isRed(id);
    const k = t + (red ? 'r' : '');
    let m = this.faceTex.get(k);
    if (!m) {
      const tex = new THREE.CanvasTexture(MJTiles.canvas(t, red));
      tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8;
      const nrm = MJTiles.sheets() && !NONRM ? new THREE.CanvasTexture(MJTiles.normal(t, red)) : null; if (nrm) nrm.anisotropy = 8;
      m = { normal: new THREE.MeshStandardMaterial({ map: tex, normalMap: nrm, roughness: .38, color: 0xe4e2dc }), hi: new THREE.MeshStandardMaterial({ map: tex, normalMap: nrm, roughness: .38, emissive: 0xffd36a, emissiveIntensity: .28 }), dim: new THREE.MeshStandardMaterial({ map: tex, normalMap: nrm, roughness: .38, color: 0x9c9c9c }) };
      this.faceTex.set(k, m);
    }
    return m;
  }
  tile(id) {
    let g = this.tiles.get(id);
    if (g) return g;
    g = new THREE.Group();   // (an empty frame: the tile itself is drawn by the instanced meshes, _inst / _syncInst)
    this._inst();
    g.rotation.order = 'YXZ';
    g.userData = { id, look: 'normal' };
    g.visible = false;
    this.scene.add(g);
    this.tiles.set(id, g);
    return g;
  }
  // a picture of one tile as the table draws it (ユーザー 2026-11-14: the dora in the box are the 3D tiles): seen straight on
  // (orthographic); back = the tile face down. Drawn once by a small renderer of its own
  // with a light from the front, and kept (data URL).
  tileShot(id, back) {
    const key = back ? 'back' : tType(id) + (this.isRed(id) ? 'r' : '');
    this.shots = this.shots || new Map();
    if (this.shots.has(key)) return this.shots.get(key);
    if (!this.shotR) {
      const c = document.createElement('canvas'); c.width = 132; c.height = 172;
      const r = this.shotR = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
      r.outputEncoding = THREE.sRGBEncoding; r.setClearColor(0x000000, 0); r.setPixelRatio(1); r.setSize(132, 172, false);
      const sc = this.shotS = new THREE.Scene();
      sc.add(new THREE.HemisphereLight(0xffffff, 0x404060, .75));
      const k = new THREE.DirectionalLight(0xffffff, .75); k.position.set(-2, 3, 6); sc.add(k);
      const cam = this.shotC = new THREE.OrthographicCamera(-.62, .62, .81, -.81, .1, 20); cam.position.set(0, 0, 6); cam.lookAt(0, 0, 0);   // (ユーザー 2026-11-14: straight on, no perspective — the tiles stand in a straight row)
      this.shotG = new THREE.Group(); sc.add(this.shotG);
    }
    const G = this.shotG; while (G.children.length) G.remove(G.children[0]);
    const fm = back ? null : this.faceMat(id);
    // (ユーザー 2026-11-14: at this small size the table's round edge read as too soft — the box's tiles get crisper edges of their own)
    if (!this.shotGeo) this.shotGeo = tileGeos(W, H, D, 0.11, 0.05, 0.28, 0.05);
    G.add(new THREE.Mesh(this.shotGeo.front, [back ? this.matIvory : fm.normal, this.matIvory]), new THREE.Mesh(this.shotGeo.back, this.matBacks[0]));
    G.rotation.set(back ? 0 : 0, back ? PI : 0, 0);
    this.shotR.render(this.shotS, this.shotC);
    // cropped to the tile itself (so the tiles in the box can stand right next to each other)
    const src = this.shotR.domElement, c2 = document.createElement('canvas'), w0 = src.width, h0 = src.height; c2.width = w0; c2.height = h0;
    const x2 = c2.getContext('2d'); x2.drawImage(src, 0, 0); const px = x2.getImageData(0, 0, w0, h0).data; let a0 = w0, a1 = -1, b0 = h0, b1 = -1;
    for (let y = 0; y < h0; y++) for (let x = 0; x < w0; x++) if (px[(y * w0 + x) * 4 + 3] > 8) { if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; }
    let url;
    if (a1 >= a0) { const c3 = document.createElement('canvas'); c3.width = a1 - a0 + 1; c3.height = b1 - b0 + 1; c3.getContext('2d').drawImage(c2, -a0, -b0); url = c3.toDataURL('image/png'); this.shotAR = c3.width / c3.height; }
    else url = src.toDataURL('image/png');
    this.shots.set(key, url);
    return url;
  }
  setTileLook(g, look) {
    if (g.userData.look !== look) { g.userData.look = look; this.dirty = true; }
    const so = g.userData.solo; if (so) { const fm = this.faceMat(g.userData.id); so[0].material[0] = look === 'hi' ? fm.hi : look === 'dim' ? fm.dim : fm.normal; }
  }
  // ---- the tiles in three draws (2026-11-14, optimisation — ユーザー: as light as it can be): every tile on the table is one
  // instance of three InstancedMeshes — the faces (all the pictures in one atlas, each instance pointing at its cell), the white
  // body and the purple back (four cuts of the stone, an offset per instance). Before each frame the tiles' frames (the groups
  // the rest of the code moves) are copied in. ~180 draw calls (and as many again for the shadows) become 3.
  _atlas() {
    if (this.A && (this.A.sheets || !MJTiles.sheets())) return this.A;
    // (2026-11-15: the tiles' pictures stay full size on a phone too — ユーザー: the board was blurred more than it needed; only the
    // cloth and the rails are kept at half, and the page's copies are let go)
    const FW = MJTiles.FW, FH = MJTiles.FH, pad = 8, cw = FW + pad * 2, ch = FH + pad * 2, cols = 8, rows = this.opt.tiles > 136 ? 6 : 5;   // (花牌8種で1段ふやす)
    const mk = () => { const c = document.createElement('canvas'); c.width = cols * cw; c.height = rows * ch; return c; };
    const put = (gg, src, x, y) => { gg.drawImage(src, x - pad, y - pad, FW + pad * 2, FH + pad * 2); gg.drawImage(src, x, y, FW, FH); };   // (the picture's edge stretched into the padding: no bleeding from the neighbours)
    const cells = {}, sheets = !!MJTiles.sheets();
    // draws the faces' atlas (nrm: the normal maps' one instead) — once now, and again if the graphics context is lost (lean)
    const draw = nrm => { const c = mk(), gg = c.getContext('2d'); let k = 0;
      const nT = this.opt.tiles > 136 ? 42 : 34;
      for (let t = 0; t < nT; t++) for (const red of this.opt.red && (t === 4 || t === 13 || t === 22) ? [false, true] : [false]) {
        const col = k % cols, row = (k / cols) | 0, x = col * cw + pad, y = row * ch + pad;
        put(gg, nrm ? MJTiles.normal(t, red) : MJTiles.canvas(t, red), x, y);
        cells[t + (red ? 'r' : '')] = [col, rows - 1 - row]; k++; }
      return c; };
    const cv = draw(false), cn = sheets && !NONRM ? draw(true) : null;   // (NONRM: 大百科の麻雀 on a phone — no normal maps, 2026-11-29)
    const tex = (c, nrm) => { const t = lean(new THREE.CanvasTexture(c), () => draw(nrm)); t.anisotropy = 8; return t; };
    const map = tex(cv, false); map.encoding = THREE.sRGBEncoding;
    const A = { map, nrm: cn ? tex(cn, true) : null, cells, sheets, cell: new THREE.Vector4(cw / cv.width, ch / cv.height, FW / cv.width, FH / cv.height), pad: new THREE.Vector2(pad / cv.width, pad / cv.height) };
    if (this.A && this.I) { const m = this.I.face.material; m.map = A.map; m.normalMap = A.nrm; m.needsUpdate = true; }
    return (this.A = A);
  }
  _inst() {
    if (this.I) return this.I;
    const N = this.opt.tiles, F = this.geoFront, nf = F.groups[0].count, A = this._atlas();
    const sub = (geo, st, n) => { const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const a = geo.attributes[k]; o.setAttribute(k, new THREE.BufferAttribute(a.array.slice(st * a.itemSize, (st + n) * a.itemSize), a.itemSize)); } return o; };
    const gFace = sub(F, 0, nf), gBody = sub(F, nf, F.groups[1].count), gBack = this.geoBack.clone();
    const aCell = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); aCell.setUsage(THREE.DynamicDrawUsage); gFace.setAttribute('aCell', aCell);
    const aOff = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); aOff.setUsage(THREE.DynamicDrawUsage); gBack.setAttribute('aOff', aOff);
    const faceMat = new THREE.MeshStandardMaterial({ map: A.map, normalMap: A.nrm, roughness: .38, color: 0xe4e2dc });
    faceMat.onBeforeCompile = sh => {
      sh.uniforms.uCell = { value: this.A.cell }; sh.uniforms.uPad = { value: this.A.pad };
      sh.vertexShader = 'attribute vec3 aCell;\nvarying vec3 vCell;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCell = aCell;');
      sh.fragmentShader = 'uniform vec4 uCell; uniform vec2 uPad; varying vec3 vCell;\nvec2 atlasUV(vec2 u){ return vCell.xy * uCell.xy + uPad + clamp(u, 0., 1.) * uCell.zw; }\n' + sh.fragmentShader
        .replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.split('vMapUv').join('atlasUV(vMapUv)'))   // (the chunks are opened here: their texture reads go through the atlas)
        .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.split('vNormalMapUv').join('atlasUV(vNormalMapUv)'))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1., .66, .15) * .28 * vCell.z;');   // (a highlighted tile: a soft gold glow)
    };
    const backMat = this.matBacks[0].clone(); backMat.map = this.matBacks[0].map;
    backMat.onBeforeCompile = sh => {
      sh.vertexShader = 'attribute vec2 aOff;\nvarying vec2 vOff;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOff = aOff;');
      sh.fragmentShader = 'varying vec2 vOff;\n' + sh.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.split('vMapUv').join('(vMapUv + vOff)'));
    };
    const mk = (geo, mat, recv) => { const m = new THREE.InstancedMesh(geo, mat, N); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = recv; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(m); return m; };
    const face = mk(gFace, faceMat, true), body = mk(gBody, this.matIvory, true), back = mk(gBack, backMat, false);
    face.setColorAt(0, new THREE.Color(1, 1, 1)); face.instanceColor.setUsage(THREE.DynamicDrawUsage);
    return (this.I = { face, body, back, aCell, aOff, N });
  }
  _syncInst() {
    const I = this.I; if (!I) return;
    const A = this._atlas(), dimC = new THREE.Color(.68, .68, .68), one = new THREE.Color(1, 1, 1);
    let n = 0;
    for (const g of this.tiles.values()) {
      if (!g.visible) continue;
      g.updateMatrix();
      I.face.setMatrixAt(n, g.matrix); I.body.setMatrixAt(n, g.matrix); I.back.setMatrixAt(n, g.matrix);
      const id = g.userData.id, t = tType(id), red = this.isRed(id), c = A.cells[t + (red ? 'r' : '')], look = g.userData.look;
      I.aCell.setXYZ(n, c[0], c[1], look === 'hi' ? 1 : 0); I.face.setColorAt(n, look === 'dim' ? dimC : one);
      I.aOff.setXY(n, (id % 4) * .27, (id % 4) * .41);
      if (++n >= I.N) break;
    }
    for (const m of [I.face, I.body, I.back]) { m.count = n; m.instanceMatrix.needsUpdate = true; }
    I.aCell.needsUpdate = true; I.aOff.needsUpdate = true; I.face.instanceColor.needsUpdate = true;
  }
  // ---------------------------------------------------------------- drawing only what changed (2026-12-09, ユーザー「麻雀の負荷軽減」)
  // A frame usually changes a small part of the screen: a tile on its way, a hand, the dora's glint, the console. The canvas keeps
  // its last picture (preserveDrawingBuffer), and a frame draws the scene again only inside the rectangles of what changed since the
  // frame before — each thing where it was and where it is now, and, if it casts a shadow, the ground its shadow can fall on, along
  // the key light down to the lowest surface that takes shadows. Inside them the picture is drawn just as the whole frame would be;
  // outside, nothing that shows there changed. What changes is told by comparing every drawn thing's state with the last frame's:
  // each tile's place (the tiles are drawn as instances — their frames, see _syncInst) and look; every other mesh's place, material
  // (its settings, uniforms and pictures' versions), morphs and geometry. The camera, the lights, the size of the canvas or a
  // change to the instanced tiles' materials: the whole frame. Too large a part (over half the screen): the whole frame too.
  _draw(full) {
    const R = this.renderer, S = this.scene, C = this.camera;
    if (!PART || !this.partOn) { R.render(S, C); return; }
    const P = this._pt || (this._pt = { ok: false, prev: null, gk: '', why: '' });
    if (this.ctxLost) { P.ok = false; R.render(S, C); return; }
    S.updateMatrixWorld(); if (C.parent === null) C.updateMatrixWorld();
    const ms = new Map(), cur = this._ptState(ms), gk = cur ? this._ptKey(ms) : '';
    // the shadow map is drawn again only on some frames (see _tick): a thing's shadow changes when the map is, against the things
    // as they stood when it was last drawn (sh) — not against the last frame
    const shUp = R.shadowMap.enabled && (R.shadowMap.autoUpdate || R.shadowMap.needsUpdate);
    const rs = !full && cur && P.ok && gk === P.gk && (!shUp || (P.sh && P.shk === gk)) ? this._ptRects(P.prev, cur, shUp ? P.sh : null) : null;
    P.prev = cur; P.gk = gk; P.ok = !!cur; P.rs = rs; if (shUp) { P.sh = cur; P.shk = gk; }   // (shk: the lights and the rest as they were then)
    if (!rs) { P.why = full ? 'full' : !cur ? 'unbounded' : 'view'; R.render(S, C); return; }
    const sz = R.getSize(new THREE.Vector2()), w = sz.x, h = sz.y;
    let a = 0; for (const r of rs) a += (r[2] - r[0]) * (r[3] - r[1]);
    P.area = a / (w * h);
    if (!rs.length) { P.why = 'none'; R.render(S, C); return; }   // (marked to be drawn, yet nothing that shows changed: the whole frame, to be safe)
    if (P.area > .5) { P.why = 'area'; R.render(S, C); return; }
    P.why = '';
    R.setScissorTest(true);
    for (const r of rs) { R.setScissor(r[0], h - r[3], r[2] - r[0], r[3] - r[1]); R.render(S, C); }   // (the shadow map, when due, is drawn by the first)
    R.setScissorTest(false);
  }
  // the whole frame's settings: when one changes, every pixel may
  _ptKey(ms) {
    const R = this.renderer, C = this.camera, S = this.scene, I = this.I, sz = R.getDrawingBufferSize(this._ptV2 || (this._ptV2 = new THREE.Vector2()));
    let k = C.matrixWorld.elements.join() + '|' + C.projectionMatrix.elements.join() + '|' + C.layers.mask + '|' + sz.x + 'x' + sz.y + '|' + R.getPixelRatio() + '|' + R.toneMapping + '|' + R.toneMappingExposure
      + '|' + (S.background && S.background.isColor ? S.background.getHexString() : S.background ? S.background.uuid : '') + '|' + R.shadowMap.enabled + '|' + (S.fog ? 'f' : '') + '|' + (S.environment ? S.environment.uuid : '');
    S.traverse(o => { if (!o.isLight) return; k += '|' + o.uuid + o.visible + o.intensity + o.color.getHexString() + o.matrixWorld.elements.join() + o.castShadow + (o.groundColor ? o.groundColor.getHexString() : '') + (o.distance ?? '') + (o.angle ?? '') + (o.penumbra ?? '') + (o.decay ?? '');
      if (o.target) k += o.target.matrixWorld.elements.join(); if (o.castShadow) { const c = o.shadow.camera; k += [c.left, c.right, c.top, c.bottom, c.near, c.far, o.shadow.bias, o.shadow.normalBias, o.shadow.radius, o.shadow.mapSize.x].join(); } });
    if (I) for (const m of [I.face, I.body, I.back]) k += '|' + this._ptMat(m.material, ms) + m.castShadow + m.receiveShadow + m.visible;   // (the tiles' own looks: every tile at once)
    return k;
  }
  // a material as it draws: its settings, colours, uniforms and the versions of its pictures
  _ptMat(m, ms) {
    if (Array.isArray(m)) return m.map(x => this._ptMat(x, ms)).join(';');
    let s = ms.get(m); if (s !== undefined) return s;
    const v = x => x == null ? '' : typeof x !== 'object' ? String(x) : x.isTexture ? x.uuid + '.' + x.version + '.' + x.offset.x + ',' + x.offset.y + ',' + x.repeat.x + ',' + x.repeat.y + ',' + x.rotation
      : x.isColor ? x.r + ',' + x.g + ',' + x.b : x.isVector2 || x.isVector3 || x.isVector4 || x.isQuaternion ? x.toArray().join() : x.isMatrix3 || x.isMatrix4 ? x.elements.join()
      : Array.isArray(x) || ArrayBuffer.isView(x) ? Array.prototype.map.call(x, v).join('/') : '?';
    s = m.uuid + m.version;
    for (const k in m) { if (k === 'uuid' || k === 'version' || k === 'userData' || k.charCodeAt(0) === 95 || k === 'uniforms') continue; const x = m[k]; if (typeof x === 'function') continue; s += k + '=' + v(x) + ';'; }
    if (m.uniforms) for (const k in m.uniforms) s += 'u' + k + '=' + v(m.uniforms[k].value) + ';';
    ms.set(m, s); return s;
  }
  // every drawn thing's state and room in the world; null: something that cannot be bounded is drawn (then the whole frame)
  _ptState(ms) {
    const C = this.camera, I = this.I, st = new Map();
    if (I) { const tb = this._ptTB || (this._ptTB = (() => { for (const g of [this.geoFront, this.geoBack]) if (!g.boundingBox) g.computeBoundingBox(); return this.geoFront.boundingBox.clone().union(this.geoBack.boundingBox); })());
      for (const g of this.tiles.values()) { if (!g.visible) continue; g.updateMatrix();   // (as _syncInst places the instances)
        st.set(g, { s: g.matrix.elements.join() + g.userData.look + g.userData.id, lb: tb, m: g.matrix.clone(), c: I.face.castShadow, r: I.face.receiveShadow }); } }
    let bad = false;
    this.scene.traverseVisible(o => { if (bad || !(o.isMesh || o.isLine || o.isPoints || o.isSprite)) return;
      if (I && (o === I.face || o === I.body || o === I.back)) return;
      if (!(o.layers.mask & C.layers.mask)) return;   // (not in this camera's layers: not drawn here)
      if (o.isSprite || o.isSkinnedMesh || o.isInstancedMesh || o.isBatchedMesh) { bad = true; return; }
      const g = o.geometry; if (!g) { bad = true; return; }
      const pv = g.attributes.position ? g.attributes.position.version : -1;
      if (!g.boundingBox || g.userData.__ptv !== pv) { g.computeBoundingBox(); g.userData.__ptv = pv; }   // (morph targets included: three.js takes them into the box)
      if (!g.boundingBox || g.boundingBox.isEmpty()) return;
      let s = o.matrixWorld.elements.join() + '|' + this._ptMat(o.material, ms) + '|' + g.uuid + pv + (g.index ? g.index.version : '') + (g.drawRange ? g.drawRange.start + ',' + g.drawRange.count : '') + '|' + o.renderOrder + o.castShadow + o.receiveShadow;
      if (o.morphTargetInfluences) s += '|' + o.morphTargetInfluences.join();
      st.set(o, { s, lb: g.boundingBox.clone(), m: o.matrixWorld.clone(), c: o.castShadow, r: o.receiveShadow }); });
    return bad ? null : st;
  }
  // the screen rectangles (CSS px: x0, y0, x1, y1 from the top left) of what changed; null: one cannot be placed on the screen
  _ptRects(A, B, SH) {   // A: the last frame's things, B: this frame's, SH: as they stood when the shadow map was last drawn (null: it is not drawn now)
    const C = this.camera, sz = this.renderer.getSize(new THREE.Vector2()), w = sz.x, h = sz.y, out = [];
    // the ground the shadows fall on: the key light's direction, down to the lowest surface that takes shadows (found once per frame)
    let L = null, y0 = 0;
    this.scene.traverseVisible(o => { if (o.isDirectionalLight && o.castShadow && o.visible && o.intensity > 0) L = o; });
    if (L) { const d = new THREE.Vector3().setFromMatrixPosition(L.target.matrixWorld).sub(new THREE.Vector3().setFromMatrixPosition(L.matrixWorld)).normalize();
      if (d.y > -.05) return null;   // (a light along the ground: its shadows run without end)
      y0 = Infinity; const wb = new THREE.Box3(); for (const e of B.values()) if (e.r) { wb.copy(e.lb).applyMatrix4(e.m); if (wb.min.y < y0) y0 = wb.min.y; } L = y0 < Infinity ? d : null; }
    const v = new THREE.Vector3(), rect = (e, cast) => {
      const b = e.lb, pts = [];   // (the corners of the thing's own box, turned with it: tighter than a box round it in the world)
      for (let i = 0; i < 8; i++) pts.push(new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(e.m));
      if (cast && L) for (let i = 0; i < 8; i++) { const p = pts[i], t = (y0 - p.y) / L.y; if (t > 0) pts.push(p.clone().addScaledVector(L, t)); }
      let x0 = Infinity, x1 = -Infinity, yA = Infinity, yB = -Infinity;
      for (const p of pts) { v.copy(p).applyMatrix4(C.matrixWorldInverse); if (v.z > -C.near) return false; v.applyMatrix4(C.projectionMatrix);
        const sx = (v.x + 1) / 2 * w, sy = (1 - v.y) / 2 * h; if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < yA) yA = sy; if (sy > yB) yB = sy; }
      const m = cast && L ? 10 : 4;   // (px round it: the soft edge of a shadow, the antialiasing of an edge)
      x0 = Math.max(0, Math.floor(x0) - m); yA = Math.max(0, Math.floor(yA) - m); x1 = Math.min(w, Math.ceil(x1) + m); yB = Math.min(h, Math.ceil(yB) + m);
      if (x1 > x0 && yB > yA) out.push([x0, yA, x1, yB]); return true; };
    // what changed since the last frame: where it was and where it is; its shadow too when the map is drawn now
    for (const [k, a] of A) { const b = B.get(k); if (b && b.s === a.s) continue; if (!rect(a, SH && a.c) || (b && !rect(b, SH && b.c))) return null; }
    for (const [k, b] of B) if (!A.has(k) && !rect(b, SH && b.c)) return null;
    // the shadows of what changed since the map was last drawn (it may have changed on a frame that did not draw the map)
    if (SH) { for (const [k, a] of SH) { const b = B.get(k); if (b && b.s === a.s) continue; if ((a.c && !rect(a, true)) || (b && b.c && !rect(b, true))) return null; }
      for (const [k, b] of B) if (!SH.has(k) && b.c && !rect(b, true)) return null; }
    // overlapping rectangles become one; more than four: one round them all
    let rs = out, merged = true;
    while (merged) { merged = false;
      for (let i = 0; i < rs.length && !merged; i++) for (let j = i + 1; j < rs.length; j++) { const p = rs[i], q = rs[j];
        if (p[0] <= q[2] && q[0] <= p[2] && p[1] <= q[3] && q[1] <= p[3]) { rs[i] = [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])]; rs.splice(j, 1); merged = true; break; } } }
    if (rs.length > 4) rs = [rs.reduce((p, q) => [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])])];
    return rs;
  }
  // the player's own discard is also drawn over the page (layer 1): for that moment the tile gets real meshes of its own, on layer 1 only
  _solo(g, on) {
    if (on) {
      if (!g.userData.solo) { const fm = this.faceMat(g.userData.id), lk = g.userData.look;
        const f = new THREE.Mesh(this.geoFront, [lk === 'hi' ? fm.hi : lk === 'dim' ? fm.dim : fm.normal, this.matIvory]), b = new THREE.Mesh(this.geoBack, this.matBacks[g.userData.id % 4]);
        g.add(f, b); g.userData.solo = [f, b]; }
      g.traverse(o => o.layers.enable(1)); for (const m of g.userData.solo) m.layers.set(1);
    } else {
      g.traverse(o => o.layers.disable(1));
      if (g.userData.solo) { for (const m of g.userData.solo) g.remove(m); g.userData.solo = null; }
    }
  }

  // local (lx right of seat, lz toward seat) -> world
  local(seat, lx, lz) {
    const a = seat * PI / 2;
    return { x: lx * Math.cos(a) + lz * Math.sin(a), z: -lx * Math.sin(a) + lz * Math.cos(a) };
  }
  place(g, seat, lx, lz, pose, anim) {
    // pose: 'flat' (face up), 'side' (face up, turned 90°), 'stand' (standing, face to owner), 'back' (face down)
    const p = this.local(seat, lx, lz);
    const yaw = seat * PI / 2;
    g.userData.rseat = null;   // (layoutRiver marks its own tiles again)
    let rx = 0, rz = 0, y = H / 2;
    if (pose === 'flat') { rx = -PI / 2; y = D / 2; }
    else if (pose === 'side') { rx = -PI / 2; rz = PI / 2; y = D / 2; }
    else if (pose === 'back') { rx = PI / 2; y = D / 2; }
    const to = { x: p.x, y, z: p.z, rx, ry: yaw, rz };
    g.userData.pose = pose;
    g.visible = true;
    if (anim && anim.reach != null) this.reach(g, anim.reach, anim.from, to);
    else if (anim) { this.tween(g, to, anim.dur || 260, anim.from, anim.hand, anim.after); const tw = this.tweens[this.tweens.length - 1]; tw.t0 += anim.delay || 0; tw.level = !!anim.level; }
    else { if (this.tweens.length) this.tweens = this.tweens.filter(t => t.g !== g || !t.level); g.position.set(to.x, to.y, to.z); g.rotation.set(rx, yaw, rz); g.userData.target = to; this.dirty = true; }
  }
  _drop(g, keep) {   // end the tile's movements; a hand that was carrying it (other than `keep`) lets go and draws back
    if (!this.tweens.some(t => t.g === g)) return;
    for (const t of this.tweens) if (t.g === g && t.hand != null && t.hand !== keep) this._handBack(t.hand);
    this.tweens = this.tweens.filter(t => t.g !== g);
  }
  tween(g, to, dur, from, hand, after) {   // hand: the seat whose hand carries the tile (it lets go and draws back when the tile is down)
    const f = from || { x: g.position.x, y: g.position.y, z: g.position.z, rx: g.rotation.x, ry: g.rotation.y, rz: g.rotation.z };
    this._drop(g, hand);
    this.tweens.push({ g, from: f, to, t0: performance.now(), dur, hand: hand == null ? null : hand, after });
    if (hand != null) { const rig = this.hand(hand); this._tilt(rig, 0, 0); this.handFx = this.handFx.filter(h => h.rig !== rig); rig.visible = true; rig.position.set(f.x, f.y + this._top(f.rx), f.z); }
    g.userData.target = to;
    this.dirty = true;
  }
  // ---------------------------------------------------------------- dora
  // Every dora that lies face up on the table (rivers, melds, opened hands) wears a soft gold edge, and a band of gold light
  // crosses it now and then (ユーザー 2026-11-14: so the dora is easy to find). `doraFn(id)` says which tiles are dora (app.js).
  // One shared material; the overlay is a quad just above the face, made the first time a tile needs it.
  _doraSync() {
    let n = 0;
    if (this.doraFn) for (const g of this.tiles.values()) {
      const want = g.visible && (g.userData.pose === 'flat' || g.userData.pose === 'side') && this.doraFn(g.userData.id);
      let o = g.userData.dora;
      if (want && !o) {
        // (ユーザー 2026-11-14: the glow covers the whole tile, every side — a skin over the full block — and looks the same as in the hand row)
        if (!this.doraMat) this._doraMake();
        o = g.userData.dora = new THREE.Mesh(this.doraGeo, this.doraMat); o.renderOrder = 3; g.add(o);
      }
      if (o) o.visible = !!want;
      if (want) n++;
    }
    this._doraN = n;
  }
  // the dora's glow lies on the face itself (ユーザー 2026-11-14: not a flat pane over the tile, like a case): the face's own
  // triangles (the flat and the start of the round-over) lifted a hair along their normals, uv 0..1 over that area
  _doraMake() { this.doraGeo = this._tileSkin();
    this.doraMat = this._glowMat('1.0, .42, .68', '1.0, .92, .96');
    // (ユーザー 2026-11-15) the tile that can be called (pon, chi, ron) wears the same glow in yellow
    this.callMat = this._glowMat('1.0, .74, .08', '1.0, .97, .78'); }
  // the call glow: on one tile (by id) or none; its light runs round without a pause while it is on
  markCall(id) {
    const old = this._callG; if (old && old.userData.callFx) old.userData.callFx.visible = false;
    this._callG = null;
    const g = id == null ? null : this.tiles.get(id);
    if (g) { if (!this.callMat) this._doraMake();
      let o = g.userData.callFx; if (!o) { o = g.userData.callFx = new THREE.Mesh(this.doraGeo, this.callMat); o.renderOrder = 4; g.add(o); }
      o.visible = true; this._callG = g; }
    this.dirty = true;
  }
  _glowMat(c0, c1) { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: -1 } },
            vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vF;
              void main(){ vP = position; vF = normal.z; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
            fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vF; uniform float uT;
              float star(vec2 s, float k){ return k * (exp(-abs(s.x) * 46.0 - abs(s.y) * 7.0) + exp(-abs(s.y) * 46.0 - abs(s.x) * 7.0) + exp(-dot(s, s) * 420.0)); }
              void main(){
                vec2 p = vP.xy / vec2(${(W / 2).toFixed(3)}, ${(H / 2).toFixed(3)});            // -1..1 over the tile, on every side
                float edge = max(abs(p.x), abs(p.y));
                float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);   // brighter where the surface turns away: the outline from any angle
                float rim = smoothstep(.78, .97, edge) * (vF > .5 ? 1.0 : .5) + fres * .4;
                float ang = fract(atan(p.x, p.y) / 6.2831853 + .5), dd = abs(fract(ang - uT * 1.15 + .5) - .5);   // a light runs once round the tile
                float run = uT < 0.0 ? 0.0 : smoothstep(.7, .97, edge) * exp(-dd * dd / .006) * sin(clamp(uT, 0.0, 1.0) * 3.14159);
                float t1 = uT < 0.0 ? 0.0 : max(0.0, sin(clamp(uT * 1.7, 0.0, 1.0) * 3.14159)), t2 = uT < 0.0 ? 0.0 : max(0.0, sin(clamp(uT * 1.7 - .7, 0.0, 1.0) * 3.14159));
                float st = vF > .5 ? star((p - vec2(.72, .8)) * vec2(.5, .68), t1) + star((p - vec2(-.76, -.84)) * vec2(.5, .68) * 1.35, t2) : 0.0;
                float sw = uT < 0.0 ? 0.0 : clamp(uT * 1.25, 0.0, 1.0), bp = p.x * .4 + p.y * .5 - mix(-1.3, 1.3, sw);
                float band = uT < 0.0 ? 0.0 : (exp(-bp * bp / .006) * .85 + exp(-bp * bp / .05) * .25) * sin(sw * 3.14159) * 1.35;   // a band of light sweeps across the tile
                float a = clamp(.15 + rim * .6 + run * 1.2 + st + band, 0.0, .96);
                gl_FragColor = vec4(mix(vec3(${c0}), vec3(${c1}), clamp(run * 1.4 + st + band * 1.2, 0.0, 1.0)), a); }` }); }
  // compile the shaders ahead of time (ユーザー 2026-11-14: no hitch the first time a dora or a new look shows mid-game)
  warm() { try { if (!this.doraMat) this._doraMake(); const m = new THREE.Mesh(this.doraGeo, this.doraMat); m.frustumCulled = false; this.scene.add(m); this.renderer.compile(this.scene, this.camera); this.scene.remove(m); } catch (e) {} }
  _tileSkin() {   // the whole tile (white part and back), lifted a hair along the normals
    const parts = [this.geoFront, this.geoBack], pos = [], nor = [];
    for (const f of parts) { const P = f.attributes.position, N = f.attributes.normal;
      for (let i = 0; i < P.count; i++) { pos.push(P.getX(i) + N.getX(i) * .004, P.getY(i) + N.getY(i) * .004, P.getZ(i) + N.getZ(i) * .004); nor.push(N.getX(i), N.getY(i), N.getZ(i)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
  }
  _faceSkin() {
    const f = this.geoFront, gr = f.groups[0], P = f.attributes.position, N = f.attributes.normal, U = f.attributes.uv, n = gr.count;
    const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (let i = 0; i < n; i++) { const j = gr.start + i; u0 = Math.min(u0, U.getX(j)); u1 = Math.max(u1, U.getX(j)); v0 = Math.min(v0, U.getY(j)); v1 = Math.max(v1, U.getY(j)); }
    for (let i = 0; i < n; i++) { const j = gr.start + i;
      pos[i * 3] = P.getX(j) + N.getX(j) * .003; pos[i * 3 + 1] = P.getY(j) + N.getY(j) * .003; pos[i * 3 + 2] = P.getZ(j) + N.getZ(j) * .003;
      uv[i * 2] = (U.getX(j) - u0) / (u1 - u0); uv[i * 2 + 1] = (U.getY(j) - v0) / (v1 - v0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  // ---------------------------------------------------------------- hands
  get noHands() { return NOHANDS; }
  hand(seat) {
    if (!this.hands) this.hands = [];
    let rig = this.hands[seat];
    if (!rig && NOHANDS) { rig = this.hands[seat] = new THREE.Group(); rig.rotation.y = seat * PI / 2; rig.visible = false; return rig; }   // (an empty stand-in: the tiles move by the same paths, nothing is drawn)
    if (!rig) { if (!this.handProto) this.handProto = buildHand(this.envTex); rig = this.hands[seat] = this.handProto.clone(true); rig.rotation.y = seat * PI / 2; rig.visible = false; this.scene.add(rig); if (this.sleeves && this.sleeves[seat]) this._sleeve(rig, this.sleeves[seat]); }
    return rig;
  }
  // each seat's sleeve in the colour of its character's sisters (cols: four CSS colours). The ground is the colour taken deeper,
  // as silk is (a light colour stays light); one material per colour, made once.
  setSleeves(cols, nails) { if (NOHANDS) return; this.sleeves = cols.slice(); this.nailStyles = (nails || []).slice(); (this.hands || []).forEach((rig, s) => { if (rig && cols[s]) this._sleeve(rig, cols[s]); });
    // (2026-11-15, memory: the nail pictures of looks no seat wears any more are freed — at most four sets are kept)
    if (this.sleeveMats) for (const [k, sm] of this.sleeveMats) if (cols.indexOf(k) < 0) { if (sm.map) sm.map.dispose(); sm.dispose(); this.sleeveMats.delete(k); }
    if (this.nailMats) { const live = new Set(cols.map((c, s) => (this.nailStyles[s] || 'gem') + c)); for (const [k, nm] of this.nailMats) if (!live.has(k)) { if (nm.map) nm.map.dispose(); if (nm.bumpMap) nm.bumpMap.dispose(); nm.dispose(); this.nailMats.delete(k); } }
    this.dirty = true; }
  _sleeve(rig, col) {
    this.sleeveMats = this.sleeveMats || new Map();
    if (!this.handProto || !this.handProto.clothMat) return;
    let m = this.sleeveMats.get(col);
    if (!m) { const c = new THREE.Color(col), hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, Math.min(1, hsl.s * .9), hsl.l > .78 ? hsl.l * .9 : hsl.l * .52);
      const base = '#' + c.getHexString(), proto = this.handProto.clothMat;
      m = proto.clone(); m.onBeforeCompile = proto.onBeforeCompile; m.map = brocadeTex(base); m.sheenColor = new THREE.Color(col).lerp(new THREE.Color(0xffffff), .2).multiplyScalar(.6); this.sleeveMats.set(col, m); }
    rig.traverse(o => { if (o.userData && o.userData.sleeve) o.material = m; });
    // (ユーザー 2026-11-14: the nails in her colour too, like the sleeve. 2026-11-15: a painted look per family — rig.userData.nailStyle,
    // see nailArt.) One material per colour and look, made once.
    this.nailMats = this.nailMats || new Map();
    const style = (this.nailStyles && this.nailStyles[this.hands ? this.hands.indexOf(rig) : -1]) || 'gem', key = style + col;
    let nm = this.nailMats.get(key);
    if (!nm && this.handProto.mkNail) { nm = this.handProto.mkNail(style, col); this.nailMats.set(key, nm); }
    if (nm) rig.traverse(o => { if (o.isMesh && Array.isArray(o.material) && o.material[1]) o.material = [o.material[0], nm]; });
  }
  _over2() {   // the overlay's renderer (made on the first use; no shadows)
    if (this.r2) return this.r2;
    const c = this.over = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:6;pointer-events:none';
    (this.host.parentNode || this.host).appendChild(c);
    const r = this.r2 = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, powerPreference: 'low-power' });
    r.outputEncoding = THREE.sRGBEncoding; r.setClearColor(0x000000, 0); r.shadowMap.enabled = false;
    r.setPixelRatio(this.renderer.getPixelRatio()); r.setSize(this.host.clientWidth || 1, this.host.clientHeight || 1, false);
    return r;
  }
  // where a tile must float to cover a tile of the page's hand row: (cx, cy) its centre and w its width, in CSS px inside the
  // table's canvas. It faces the camera, at the depth where a tile is exactly that wide.
  screenPose(cx, cy, w) {
    const cv = this.renderer.domElement, Wc = cv.clientWidth || 1, Hc = cv.clientHeight || 1, cam = this.camera;
    const d = W * Hc / (2 * Math.tan(cam.fov * PI / 360) * w);
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const q = new THREE.Vector3(cx / Wc * 2 - 1, 1 - cy / Hc * 2, .5).unproject(cam).sub(cam.position).normalize();
    const pos = cam.position.clone().addScaledVector(q, d / q.dot(fwd)), e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ');
    return { x: pos.x, y: pos.y, z: pos.z, rx: e.x, ry: e.y, rz: e.z, page: true };
  }
  // the hand's pose: 0 = laying (fingers on the tile, the thumb beside it), 1 = pinching (the thumb under the tile, the forefinger on its face)
  pinch(rig, k) { const K = buildHand.K; if (!K || rig.userData.pinch === k) return; rig.userData.pinch = k; const m = rig.children[0], sl = rig.children[1];
    m.morphTargetInfluences[0] = k; sl.position.lerpVectors(K.pB, K.pA, k); sl.quaternion.copy(K.qB).slerp(K.qA, k); this.dirty = true; }
  _top(rx) { const c = Math.cos(rx); return D / 2 + (H / 2 - D / 2) * c * c; }   // how far the tile's top is above its centre (standing: H/2, lying: D/2)
  // a discard (ユーザー 2026-11-14: the hand takes the tile out of the owner's own hand and puts it out): the hand comes in over
  // the hand tiles, down onto the tile where it stands (from: its pose there; null = where it is now), lifts it and lays it at `to`.
  reach(g, seat, from, to) {
    const f = from || { x: g.position.x, y: g.position.y, z: g.position.z, rx: g.rotation.x, ry: g.rotation.y, rz: g.rotation.z };
    // (NOHANDS — 大百科の麻雀, 2026-11-29 ユーザー「牌をタップしてからの反応が鈍い。手のアニメーションが無くなったのも影響しているかも」:
    // with no hand drawn, the tile still waited for the unseen hand to come in, lift and carry it (about 0.65 s), and the player's own
    // discard built and drew a second WebGL canvas for the hand over the page — a long stall on a phone. The tile now goes at once,
    // in one short arc from where it stands to the river.)
    if (NOHANDS) { this._drop(g, seat); g.visible = true; g.userData.hold = false; g.userData.target = to; g.position.set(f.x, f.y, f.z); g.rotation.set(f.rx, f.ry, f.rz);
      if (this.onPageTake) this.onPageTake();
      this.tween(g, to, 360, f, null, () => { this._land('river', seat); this._sortNext(seat); }); this.dirty = true; return; }
    const rig = this.hand(seat);
    this._drop(g, seat);
    g.visible = true; g.position.set(f.x, f.y, f.z); g.rotation.set(f.rx, f.ry, f.rz); g.userData.target = to;
    const out = this.local(seat, 0, 3.4), r = { x: f.x + out.x, y: f.y + 2.6, z: f.z + out.z };   // from behind and above the tile
    // (the tile of the page's hand row: drawn over the page too — the hand from now, the tile once the hand has it: until then the page
    // shows its own copy of the tile there, see app.js layoutRiver)
    // (2026-11-16, ユーザー「ツモ牌を捨てるとき牌が二重っぽい」: the 3D tile stood at the page pose on the table's canvas too, behind the
    // page's copy; being a box seen in perspective its side showed round the copy — most plainly by the drawn tile, which has no
    // neighbours to cover it. It is now not drawn at all until the hand takes it, when the page's copy goes in the same frame.)
    if (f.page) { rig.traverse(o => o.layers.enable(1)); this._ov = { g: null, rig }; g.visible = false; g.userData.hold = true; }
    this._tilt(rig, 0, 0); this.handFx = this.handFx.filter(h => h.rig !== rig); rig.visible = true; rig.position.set(r.x, r.y, r.z);
    // (the first frame of the overlay uploads its textures and builds its shaders: draw it once before the clock starts, or
    // that pause would eat the movement — it is timed, not counted in frames. The player's own discard is also a little slower, to be seen.)
    if (f.page) { const R2 = this._over2(); g.visible = true; this._solo(g, true); this.camera.layers.set(1); R2.render(this.scene, this.camera); this.camera.layers.set(0); this._solo(g, false); g.visible = false; R2.render(this.scene, this.camera); }
    // (ユーザー 2026-11-14: it should be plain where the tile is taken from — the others' too. The hand comes down on the tile
    // where it stands in the row, lifts it straight up out of the row, then carries it to the river; the row closes afterwards.)
    const go = () => { if (g.userData.target !== to) { if (g.userData.hold) { g.userData.hold = false; g.visible = !g.userData.taken; } return this._handBack(seat); }
      if (f.page) { g.userData.hold = false; g.visible = true; if (this._ov && this._ov.rig === rig && !this._ov.g) { this._solo(g, true); this._ov.g = g; } if (this.onPageTake) this.onPageTake();
        return this.tween(g, to, 440, f, seat, () => this._land('river', seat)); }
      // (ユーザー 2026-11-14: pinched between the thumb and the forefinger — as the tile comes up out of the row it is turned flat,
      // the thumb going under it and the forefinger lying on its face; so it is carried, and the thumb slips out as it is laid down)
      const up = { x: f.x, y: f.y + 0.95, z: f.z, rx: to.rx, ry: f.ry, rz: to.rz };
      this.tween(g, up, 250, f, seat, () => { if (g.userData.target === to) { this.tween(g, to, 460, up, seat, () => { this._land('river', seat); this._sortNext(seat); }); this.tweens[this.tweens.length - 1].grip = 'held'; } else this._handBack(seat); });
      const tw = this.tweens[this.tweens.length - 1]; tw.level = true; tw.grip = 'take'; g.userData.target = to; };
    this.handFx.push({ rig, from: r, to: { x: f.x, y: f.y + this._top(f.rx), z: f.z }, t0: performance.now(), dur: f.page ? 420 : 340, then: go, path: 'in' });
    this.dirty = true;
  }
  // ---------------------------------------------------------------- 理牌 (ユーザー 2026-11-14: the others tidy their hands by hand)
  // After an opponent's discard the row is not closed up by itself: once the hand has laid the tile in the river it goes back
  // into the row — the tile drawn this turn is lifted out, carried over the row and set down where it belongs while the tiles
  // between make room (drawn: that tile); with no drawn tile (a discard after a call) the hand pushes the tiles right of the gap
  // together. ids: the hand after the discard, in order. The player's own row is the page's and closes up by itself.
  sortAfterDiscard(seat, ids, drawn) {
    this.sorting = this.sorting || [];
    this._cancelSort(seat);
    const S = this.sorting[seat] = { seat, ids: ids.slice(), drawn: drawn == null ? null : drawn, ran: false };
    const later = () => { if (!this._sortLive(S) || S.ran) return; if ((window.__focusGate && window.__focusGate.frozen) || this.tweens.some(t => t.hand === seat)) S.timer = setTimeout(later, 300); else this._runSort(S); };
    S.timer = setTimeout(later, 1500);   // (in case the hand never lays the discard: it starts anyway)
  }
  _sortNext(seat) { const S = this.sorting && this.sorting[seat]; if (S && !S.ran) this._runSort(S); }
  _sortLive(S) { return this.sorting && this.sorting[S.seat] === S; }
  _cancelSort(seat) {
    const S = this.sorting && this.sorting[seat]; if (!S) return;
    clearTimeout(S.timer); this.sorting[seat] = null;
    this.tweens = this.tweens.filter(t => t.sort !== seat);
    if (S.ran) { const rig = this.hand(seat); this.handFx = this.handFx.filter(h => h.rig !== rig); if (rig.visible) this._handBack(seat); }
  }
  _slot(seat, i) { const p = this.local(seat, HX0 + i * (W + 0.02) + W / 2, HZ); return { x: p.x, y: H / 2, z: p.z, rx: 0, ry: seat * PI / 2, rz: 0 }; }
  _pose(g) { return { x: g.position.x, y: g.position.y, z: g.position.z, rx: g.rotation.x, ry: g.rotation.y, rz: g.rotation.z }; }
  _runSort(S) {
    if (!this._sortLive(S) || S.ran) return;
    S.ran = true; clearTimeout(S.timer);
    const seat = S.seat, rig = this.hand(seat), now = performance.now();
    const moves = [];   // the row's other tiles: where they go
    S.ids.forEach((id, i) => { if (id === S.drawn) return; const g = this.tile(id), to = this._slot(seat, i); g.userData.target = to;
      if (Math.hypot(g.position.x - to.x, g.position.z - to.z) > 1e-3) moves.push([g, to]); });
    // (NOHANDS: no hand to tidy the row — it closes up by itself. 2026-11-29 ユーザー「NPCの牌の並び替えが不自然」: the drawn tile had
    // gone in a low arc straight through the standing row, while the row was already moving. Now as a person would: the drawn tile
    // rises clear of the row, the tiles make room under it, it goes over to its place and is set down there. With nothing to
    // insert, the row just slides together.)
    if (NOHANDS) { const k = S.drawn != null ? S.ids.indexOf(S.drawn) : -1, live = () => this._sortLive(S);
      const slide = dur => { for (const [g, to] of moves) { this.tween(g, to, dur); const tw = this.tweens[this.tweens.length - 1]; tw.level = true; tw.sort = seat; } };
      const g = k >= 0 ? this.tile(S.drawn) : null, to = g ? this._slot(seat, k) : null;
      if (!g || k === S.ids.length - 1 || Math.hypot(g.position.x - to.x, g.position.z - to.z) < .3) {   // (nothing to lift over the row: the drawn tile at the end, or none)
        if (g) { g.userData.target = to; if (Math.hypot(g.position.x - to.x, g.position.z - to.z) > 1e-3) moves.push([g, to]); }
        slide(300); this.sorting[seat] = null; this.dirty = true; return; }
      g.userData.target = to;
      const f = this._pose(g), lift = Object.assign({}, f, { y: f.y + H * 1.08 }), above = Object.assign({}, to, { y: to.y + H * 1.08 });
      const step = (dst, dur, fr, then) => { this.tween(g, dst, dur, fr, null, () => { if (live()) then(); }); const tw = this.tweens[this.tweens.length - 1]; tw.level = true; tw.sort = seat; };
      step(lift, 220, f, () => { slide(320); step(above, 380, lift, () => step(to, 220, above, () => { this.sorting[seat] = null; })); });
      this.dirty = true; return; }
    const slide = (dur, delay) => { for (const [g, to] of moves) { this.tween(g, to, dur); const tw = this.tweens[this.tweens.length - 1]; tw.level = true; tw.sort = seat; tw.t0 += delay || 0; } };
    const from = rig.visible ? { x: rig.position.x, y: rig.position.y, z: rig.position.z } : this._handRest(seat);
    this.handFx = this.handFx.filter(h => h.rig !== rig); rig.visible = true; this.pinch(rig, 0); rig.position.set(from.x, from.y, from.z);
    const k = S.drawn != null ? S.ids.indexOf(S.drawn) : -1;
    // (ユーザー 2026-11-15: the others' tiles must not move by themselves — the hand moves them.)
    // · The drawn tile stays at the right end, or there is none (a discard after a call): nothing is lifted. The hand turns on its
    //   side — palm toward the row — and with the pads of the ring and little fingers against the rightmost tile draws it along
    //   until the row is closed; each tile starts to move only when the one right of it reaches it.
    // · The drawn tile belongs inside the row: it is lifted clear of the row, carried over in a low arc and pressed down into its
    //   place; the tiles between it and the gap give way as it is pressed in (not before).
    if (k < 0 || k === S.ids.length - 1) {
      const M = moves.slice(); if (k >= 0) { const g = this.tile(S.drawn), to = this._slot(seat, k); g.userData.target = to; if (Math.hypot(g.position.x - to.x, g.position.z - to.z) > 1e-3) M.push([g, to]); }
      if (!M.length) { this.sorting[seat] = null; this._handBack(seat); this.dirty = true; return; }
      const rv = this.local(seat, 1, 0), o0 = this.local(seat, 0, 0), rx = rv.x - o0.x, rz = rv.z - o0.z, dist = ([g, to]) => Math.hypot(g.position.x - to.x, g.position.z - to.z);
      let lead = M[0]; for (const m of M) if (m[0].position.x * rx + m[0].position.z * rz > lead[0].position.x * rx + lead[0].position.z * rz) lead = m;   // the rightmost: the one the fingers touch
      const Dm = dist(lead), off = this.local(seat, W / 2 - PUSH.x, PUSH.z), ox = off.x - o0.x, oz = off.z - o0.z;
      const p0 = { x: lead[0].position.x + ox, y: H + PUSH.y, z: lead[0].position.z + oz }, p1 = { x: lead[1].x + ox, y: H + PUSH.y, z: lead[1].z + oz }, dur = 300 + 150 * Dm;
      this._tilt(rig, PUSH.roll, PUSH.yaw);
      this.handFx.push({ rig, from, to: p0, t0: now, dur: 400, path: 'in', flat: true, then: () => {
        if (!this._sortLive(S)) return this._handBack(seat);
        for (const m of M) { this.tween(m[0], m[1], dur); const tw = this.tweens[this.tweens.length - 1]; tw.level = true; tw.sort = seat; tw.push = { D: Dm, d: Math.min(Dm, dist(m)) }; }
        this.handFx.push({ rig, from: p0, to: p1, t0: performance.now(), dur, then: () => { if (this._sortLive(S)) this.sorting[seat] = null; this._handBack(seat, 70); } });
      } });
    } else {
      const g = this.tile(S.drawn), f = this._pose(g), slot = this._slot(seat, k);
      g.userData.target = slot;
      const lift = Object.assign({}, f, { y: f.y + H * 1.08 }), above = Object.assign({}, slot, { y: slot.y + H * 1.08 });   // (clear of the row's tops)
      const step = (to, dur, fr, then, last) => { if (!this._sortLive(S)) return; this.tween(g, to, dur, fr, seat, then); const tw = this.tweens[this.tweens.length - 1]; tw.sort = seat; tw.level = true; if (!last) tw.grip = 'take'; if (to === above) { tw.grip = 'held'; tw.arc = .28; tw.keep = true; } };   // (over the row in a low arc, not along a ruler)
      this.handFx.push({ rig, from, path: 'in', to: { x: f.x, y: f.y + this._top(f.rx), z: f.z }, t0: now, dur: 340, then: () => {
        if (!this._sortLive(S)) return this._handBack(seat);
        step(lift, 240, f, () => {
          if (!this._sortLive(S)) return this._handBack(seat);
          step(above, 440, lift, () => { if (!this._sortLive(S)) return this._handBack(seat);
            for (const [mg, to] of moves) { this.tween(mg, to, 300); const tw = this.tweens[this.tweens.length - 1]; tw.level = true; tw.sort = seat; tw.push = { D: 1, d: .62, hand: true }; }   // (they give way once the tile is down between them)
            step(slot, 300, above, () => { if (this._sortLive(S)) this.sorting[seat] = null; }, true); });
        });
      } });
    }
    this.dirty = true;
  }
  // a tile set down on the table — a discard in the river, the called tile in a meld: the app plays the tile's sound (ユーザー 2026-11-14)
  _land(kind, seat) { if (this.onTileLand) try { this.onTileLand(kind, seat); } catch (e) {} }
  // the wrist (ユーザー 2026-11-15: a person's movement): the rig turns a little about the point the fingertips hold, following how
  // the hand moves — the wrist rises as the hand goes down onto a tile or lifts one, leans into a sideways carry and trails
  // behind it — each on a soft spring, so it lags the movement and settles after it (follow-through). The fingertips stay put.
  _handSway(now) {
    const dt = Math.min(.05, Math.max(.001, (now - (this._swT || now)) / 1000)); this._swT = now;
    if (!this.hands) return;
    this.hands.forEach((rig, seat) => { if (!rig) return; const u = rig.userData, S = u.sway || (u.sway = { p: 0, r: 0, y: 0, vp: 0, vr: 0, vy: 0, px: 0, py: 0, pz: 0, on: false });
      if (!rig.visible) { if (u.tilt) u.tilt = null; if (S.on) { S.on = false; S.p = S.r = S.y = S.vp = S.vr = S.vy = 0; rig.rotation.set(0, seat * PI / 2, 0); } return; }
      const P = rig.position; if (!S.on) { S.on = true; S.px = P.x; S.py = P.y; S.pz = P.z; rig.rotation.order = 'YXZ'; }
      const a = seat * PI / 2, c = Math.cos(a), sn = Math.sin(a), dx = (P.x - S.px) / dt, dy = (P.y - S.py) / dt, dz = (P.z - S.pz) / dt; S.px = P.x; S.py = P.y; S.pz = P.z;
      const lx = dx * c - dz * sn, lz = dx * sn + dz * c, cl = (v, m) => Math.max(-m, Math.min(m, v)), k = 1 - .55 * Math.max(0, u.pinch || 0);   // (the hand's own axes: x to its right, −z the way the fingers point)
      const tp = cl(-.016 * Math.abs(dy) + .004 * lz, .2) * k, tr = cl(-.007 * lx, .16) * k, ty = cl(-.006 * lx, .14) * k, w = 15, z = .78;
      for (const [q, v, t] of [['p', 'vp', tp], ['r', 'vr', tr], ['y', 'vy', ty]]) { S[v] += (-2 * z * w * S[v] - w * w * (S[q] - t)) * dt; S[q] += S[v] * dt; }
      const T = u.tilt; if (T) { for (const [q, v, t] of [['r', 'vr', T.tr], ['y', 'vy', T.ty]]) { T[v] += (-2 * 11 * T[v] - 121 * (T[q] - t)) * dt; T[q] += T[v] * dt; }
        if (Math.abs(T.r - T.tr) + Math.abs(T.y - T.ty) + (Math.abs(T.vr) + Math.abs(T.vy)) * .05 > 4e-4) this.dirty = true; }
      rig.rotation.set(S.p, a + S.y + (T ? T.y : 0), S.r + (T ? T.r : 0));
      if (Math.abs(S.p) + Math.abs(S.r) + Math.abs(S.y) + (Math.abs(S.vp) + Math.abs(S.vr) + Math.abs(S.vy)) * .05 > 4e-4) this.dirty = true; });
  }
  // the whole hand turned (roll about the way the fingers point, yaw) — for pushing tiles with its side; it turns there and back on a spring
  _tilt(rig, r, y) { const u = rig.userData; if (!u.tilt) { if (!r && !y) return; u.tilt = { r: 0, y: 0, vr: 0, vy: 0, tr: 0, ty: 0 }; } u.tilt.tr = r; u.tilt.ty = y; this.dirty = true; }
  _handRest(seat) { const p = this.local(seat, 0, 12.5); return { x: p.x, y: 3.2, z: p.z }; }   // off the table, on the owner's side
  _handBack(seat, wait) { const rig = this.hand(seat); this.pinch(rig, 0); this._tilt(rig, 0, 0); const f = { x: rig.position.x, y: rig.position.y, z: rig.position.z }, d = this.local(seat, 0, 6.5);
    this.handFx = this.handFx.filter(h => h.rig !== rig);
    this.handFx.push({ rig, from: f, to: { x: f.x + d.x, y: f.y + 2.2, z: f.z + d.z }, t0: performance.now() + (wait || 0) / SPD, dur: 460, hide: true, path: 'out' }); }
  tilePose(id) { const g = this.tiles.get(id); if (!g) return null; const t = g.userData.target || {}; return { x: g.position.x, y: g.position.y, z: g.position.z, rx: g.rotation.x, ry: g.rotation.y, rz: g.rotation.z, seen: g.visible, to: t }; }
  // a call: the caller's hand reaches for the tile where it lies (from: its pose before the new layout), then carries it to its
  // place in the meld (the tile's new target). Without `from` (暗槓 / 加槓) the tile comes from the caller's own hand.
  // A tile with no place on the table afterwards (the player's own melds are drawn in the page) is carried off toward its owner.
  carry(seat, id, from) {
    const g = this.tiles.get(id); if (!g) return;
    const shown = g.visible, to = shown ? g.userData.target : this.handOrigin(seat), rig = this.hand(seat);
    if (!to) return;
    const done = shown ? null : () => { g.visible = false; };
    const landed = () => { if (done) done(); this._land('meld', seat); };
    if (!from) { g.visible = true; this.tween(g, to, 320, this.handOrigin(seat), seat, landed); return; }
    g.visible = true; this._drop(g, seat);
    g.position.set(from.x, from.y, from.z); g.rotation.set(from.rx, from.ry, from.rz);
    const r = this._handRest(seat);
    this._tilt(rig, 0, 0); this.handFx = this.handFx.filter(h => h.rig !== rig); rig.visible = true; rig.position.set(r.x, r.y, r.z);
    this.handFx.push({ rig, from: r, to: { x: from.x, y: from.y + D / 2, z: from.z }, t0: performance.now(), dur: 300, then: () => this.tween(g, to, 420, from, seat, landed), path: 'in' });
    this.dirty = true;
  }
  hideAll() { if (this._callG) this.markCall(null); if (this.sorting) for (const S of this.sorting) if (S) clearTimeout(S.timer); this.sorting = []; for (const g of this.tiles.values()) { g.visible = false; g.userData.hold = false; this.setTileLook(g, 'normal'); } this.sticks.forEach(s => s.visible = false); this.tweens = []; this.handFx = []; if (this.onPageTake) this.onPageTake(); if (this._ov) { if (this._ov.g) this._solo(this._ov.g, false); this._ov.rig.traverse(o => o.layers.disable(1)); this._ov = null; if (this.r2) this.r2.clear(); } (this.hands || []).forEach(h => { if (h) h.visible = false; }); this.dirty = true; }

  layoutRiver(seat, river, animLast, fromLx) {   // fromLx: where the player's own discard stood — a pose from screenPose() (the tile of the page's hand row), or a place along the near edge
    // (ユーザー 2026-11-14: the far seat's discards looked stuck to each other — a little air between the tiles. The row is
    // centred as before: six tiles and their gaps, and a riichi tile laid sideways still clears the neighbour's river.)
    const GX = 0.006, GZ = 0.006, X0 = -(ROW * W + (ROW - 1) * GX) / 2;   // (ユーザー 2026-11-14: each tile right against its neighbours — touching, not joined)
    // (ユーザー 2026-11-14: rivers must never overlap — a long row (a riichi tile laid sideways, the third row running on) could
    // reach into the neighbour's river. Each row is checked against the other seats' river tiles where they lie, and only a row
    // that would touch one is moved along its own line, by as little as clears it.)
    const items = [];
    let row = 0, col = 0, x = X0;
    river.forEach((r, i) => {
      if (col === ROW && row < 2) { row++; col = 0; x = X0; }
      const side = !!r.sideways, w = side ? H : W;
      items.push({ r, i, row, side, lx: x + (w - W) / 2, lz: 3.56 + row * (H + GZ) });
      x += w + GX; col++;
    });
    const others = [];
    for (const g of this.tiles.values()) { const t = g.userData.target; if (g.visible && g.userData.rseat != null && g.userData.rseat !== seat && t) others.push(this._foot(t, g.userData.pose, g.userData.rseat)); }
    const hits = (it, dx, dz) => { const p = this.local(seat, it.lx + dx, it.lz + dz), f = this._foot(p, it.side ? 'side' : 'flat', seat);
      return others.some(o => Math.abs(o.x - f.x) < o.hx + f.hx + .03 && Math.abs(o.z - f.z) < o.hz + f.hz + .03); };
    // along the row first (the smallest move either way); only if that cannot clear it, the row (and the rows behind it) steps back toward its owner
    const shift = [], back = []; let acc = 0;
    for (let rw = 0; rw <= row; rw++) {
      const its = items.filter(it => it.row === rw && !it.r.taken), clear = (dx, dz) => !its.some(it => hits(it, dx, dz));
      let found = null;
      for (let dz = acc; dz <= acc + 1.5 + 1e-9 && !found; dz += .05) {
        if (clear(0, dz)) { found = [0, dz]; break; }
        for (let k = 1; k <= 40; k++) { const d = k * .05; if (clear(-d, dz)) { found = [-d, dz]; break; } if (clear(d, dz)) { found = [d, dz]; break; } }
      }
      if (!found) found = [0, acc];
      shift[rw] = found[0]; back[rw] = acc = found[1];
    }
    for (const it of items) {
      // a called tile is no longer the river's: it lies in the caller's meld (or the player's hand row) — leave it where that put it.
      // (ユーザー 2026-11-14: a pon sometimes showed only two tiles — when the caller's melds were laid out before the discarder's
      // river, the river took its tile back and hid it)
      if (it.r.taken) continue;
      const g = this.tile(it.r.id), lx = it.lx + shift[it.row], lz = it.lz + back[it.row], last = animLast && it.i === river.length - 1;
      const anim = last && fromLx && fromLx.direct ? { from: fromLx, dur: NOHANDS ? 300 : 230, after: () => this._land('river', seat) }   // (a phone drag: straight to the river, no hand. NOHANDS: a tap too)
        : last ? { reach: seat, from: g.visible && g.userData.pose === 'stand' ? null : fromLx && typeof fromLx === 'object' ? fromLx : this.handOrigin(seat, fromLx) }   // (the hand takes the tile out of the owner's hand)
        : (g.visible && g.userData.rseat === seat && g.userData.target && Math.hypot(g.userData.target.x - this.local(seat, lx, lz).x, g.userData.target.z - this.local(seat, lx, lz).z) > .01 ? { dur: 240, level: true } : null);   // (a row moved aside slides there)
      this.place(g, seat, lx, lz, it.side ? 'side' : 'flat', anim);
      g.userData.rseat = seat;
      g.userData.taken = !!it.r.taken;
      g.visible = !it.r.taken && !g.userData.hold;   // (the player's own discard stays unseen until the hand takes it — reach(); 2026-11-16: this line had shown it again at once)
      this.setTileLook(g, it.r.dim ? 'dim' : 'normal');
    }
  }
  _foot(p, pose, seat) {   // a lying tile's footprint on the cloth: centre and half sizes along x and z
    let hx = W / 2, hz = H / 2; if (pose === 'side') { hx = H / 2; hz = W / 2; }
    return seat % 2 ? { x: p.x, z: p.z, hx: hz, hz: hx } : { x: p.x, z: p.z, hx, hz };
  }
  handOrigin(seat, lx) {   // a tile standing in the owner's hand (the row the opponents' tiles stand in; the player's own is at the near edge)
    const p = this.local(seat, lx || 0, seat === 0 ? 9.9 : HZ);
    return { x: p.x, y: H / 2, z: p.z, rx: 0, ry: seat * PI / 2, rz: 0 };
  }
  layoutHand(seat, ids, drawn, open, slide) {   // slide: after a discard — the tiles wait a moment, then slide together
    const S = this.sorting && this.sorting[seat];
    if (S) { if (!open && drawn == null && ids.length === S.ids.length && ids.every((id, i) => id === S.ids[i])) return; this._cancelSort(seat); }   // (a 理牌 under way over the same tiles places them itself)
    // opponents: standing tiles; open = lay face up (end of hand)
    const n = ids.length + (drawn != null ? 1 : 0);
    let x = HX0;
    const lz = HZ;
    const all = drawn != null ? ids.concat([drawn]) : ids;
    all.forEach((id, i) => {
      const g = this.tile(id);
      if (drawn != null && i === all.length - 1) x += HGAP;
      this.place(g, seat, x + W / 2, open ? lz - 0.2 : lz, open ? 'flat' : 'stand', open && g.visible && g.userData.pose === 'stand' ? { dur: 300 + i * 12 } : slide && g.visible && g.userData.pose === 'stand' ? { dur: 240, delay: 620, level: true } : null);   // (opened: each tile falls forward where it stands — テンパイ / 和了)
      this.setTileLook(g, 'normal');
      x += W + 0.02;
    });
    void n;
  }
  layoutMelds(seat, melds) {
    let x = this.opt.meldX0 != null ? this.opt.meldX0 : 9.7;   // right edge (from the owner's view)（国標：名札の横の花牌に当たらないよう少し内側から、opt.meldX0）
    const lz0 = 8.75;
    for (const m of melds) {
      // the called tile is turned sideways: from left player -> leftmost, across -> middle, right -> rightmost
      const rel = (m.from - seat + 4) % 4;   // 1 right(shimocha), 2 across, 3 left(kamicha)
      let order = m.tiles.slice();
      if (m.type === 'kakan') order = m.tiles.filter(t => t !== m.added);
      if (m.type !== 'ankan' && m.called != null) {
        order = order.filter(t => t !== m.called);
        const pos = rel === 3 ? 0 : rel === 2 ? 1 : order.length;
        order.splice(pos, 0, m.called);
      }
      const down = this.opt.ankanDown;   // 暗槓の伏せる枚数（2＝両端、4＝全部）
      const items = order.map((id, i) => ({ id, side: m.type !== 'ankan' && id === m.called, back: m.type === 'ankan' && (down >= 4 || i === 0 || i === 3) }));
      // place right to left
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        const w = it.side ? H : W;
        x -= w;
        const g = this.tile(it.id);
        const lz = it.side ? lz0 + (H - W) / 2 : lz0;
        this.place(g, seat, x + w / 2, lz, it.back ? 'back' : it.side ? 'side' : 'flat');
        this.setTileLook(g, 'normal');
        if (it.side && m.type === 'kakan' && m.added != null) {
          const g2 = this.tile(m.added);
          this.place(g2, seat, x + w / 2, lz - W - 0.02, 'side');
          this.setTileLook(g2, 'normal');
        }
        x -= 0.02;
      }
      x -= 0.22;
    }
  }
  // 花牌（国標麻将）：持ち主から見て左手前の角に、表向きで並べる（副露は右から、花は左から。8枚まで）
  layoutFlowers(seat, ids) {
    let x = -9.7;
    const lz = 8.75;
    for (const id of ids) {
      const g = this.tile(id);
      this.place(g, seat, x + W / 2, lz, 'flat', g.visible ? null : { dur: 260 });
      this.setTileLook(g, 'normal');
      x += W + 0.02;
    }
  }
  setStick(seat, on) { this.sticks[seat].visible = !!on; this.dirty = true; }
  highlightType(t) {
    for (const g of this.tiles.values()) {
      if (!g.visible) continue;
      const tt = tType(g.userData.id);
      this.setTileLook(g, t != null && tt === t ? 'hi' : 'normal');
    }
    this.dirty = true;
  }

  // ---------------------------------------------------------------- console
  setInfo(o) {
    this.info = Object.assign(this.info || {}, o);
    const I = this.info, S = 1024, C = S / 2, WN = ['東', '南', '西', '北'];
    // pass 0 paints the panel, pass 1 only what gives light (the emissive map)
    for (const em of [0, 1]) {
      const g = (em ? this.conGlow : this.conCanvas).getContext('2d');
      g.setTransform(CK, 0, 0, CK, 0, 0); g.shadowBlur = 0;
      if (em) { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); }
      else {
        // the panel: dark graphite plastic, finely brushed, a pale line where its edge turns
        const bg = g.createLinearGradient(0, 0, S, S); bg.addColorStop(0, '#343841'); bg.addColorStop(.5, '#22252c'); bg.addColorStop(1, '#2c3038');
        g.fillStyle = bg; g.fillRect(0, 0, S, S);
        let sd = 5; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${R() < .5 ? '255,255,255' : '0,0,0'},${R() * .035})`; g.lineWidth = 1; const y = R() * S, x = R() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + R() * 160, y); g.stroke(); }
        g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 3; roundRect(g, 26, 26, S - 52, S - 52, 96); g.stroke();
        g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; roundRect(g, 30, 30, S - 60, S - 60, 94); g.stroke();
        for (const [x, y] of [[88, 88], [S - 88, 88], [S - 88, S - 88], [88, S - 88]]) {   // the cover's screws
          const sg = g.createRadialGradient(x - 3, y - 3, 1, x, y, 13); sg.addColorStop(0, '#c9ced6'); sg.addColorStop(1, '#4b4f58'); g.fillStyle = sg; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill();
          g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 7, y - 4); g.lineTo(x + 7, y + 4); g.stroke(); }
      }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      // each side: the wind lamp, the score in seven-segment LED behind dark glass, the turn light along the edge
      for (let s = 0; s < 4; s++) {
        g.save(); g.translate(C, C); g.rotate(-s * PI / 2);
        const wind = (s - I.dealer + 4) % 4, on = I.turn === s, east = wind === 0;
        if (!em) {   // the turn light's slot · the score window · the lamp's housing
          g.fillStyle = '#0a0b0e'; roundRect(g, -250, 438, 500, 16, 8); g.fill(); g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 2; roundRect(g, -250, 438, 500, 16, 8); g.stroke();
          g.fillStyle = '#050608'; roundRect(g, -178, 312, 396, 104, 14); g.fill();
          const gl = g.createLinearGradient(0, 312, 0, 416); gl.addColorStop(0, 'rgba(255,255,255,.1)'); gl.addColorStop(.4, 'rgba(255,255,255,0)'); g.fillStyle = gl; roundRect(g, -178, 312, 396, 104, 14); g.fill();
          g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2.5; roundRect(g, -178, 312, 396, 104, 14); g.stroke();
          g.fillStyle = '#08090c'; roundRect(g, -300, 312, 104, 104, 16); g.fill(); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2.5; roundRect(g, -300, 312, 104, 104, 16); g.stroke();
        }
        if (on) { const lg = g.createLinearGradient(-250, 0, 250, 0); lg.addColorStop(0, 'rgba(255,150,40,.25)'); lg.addColorStop(.5, 'rgba(255,190,90,1)'); lg.addColorStop(1, 'rgba(255,150,40,.25)');
          g.fillStyle = lg; g.shadowColor = '#ff9a2e'; g.shadowBlur = (em ? 26 : 12) * CK; roundRect(g, -246, 441, 492, 10, 5); g.fill(); g.shadowBlur = 0; }
        // the wind lamp: the dealer's is lit red, the others glow faintly
        g.fillStyle = east ? '#d12a3c' : (em ? '#10141c' : '#161a22'); roundRect(g, -292, 320, 88, 88, 11); g.fill();
        g.fillStyle = east ? '#fff' : (em ? '#56617a' : '#a9b4cc'); g.font = '800 62px "Shippori Mincho B1", serif'; g.fillText(WN[wind], -248, 366);
        // the score: up to six places, right-aligned; unlit segments show faintly through the glass
        const txt = String(I.scores[s]).slice(-6).padStart(6, ' '), dw = 44, dh = 68, gap = 16, x0 = 200 - 6 * dw - 5 * gap, col = on ? '#ffc04a' : '#ff5a36';
        g.shadowColor = on ? '#ff9a2e' : '#ff3a1a'; g.shadowBlur = (em ? 16 : 8) * CK;
        // (ユーザー 2026-11-16, phone: the scores must read crisply) on a phone the digits are page text laid over the window (_conHud):
        // the texture keeps only the faint unlit segments behind the glass
        for (let i = 0; i < 6; i++) seg7(g, x0 + i * (dw + gap), 330, dw, dh, this.mobile ? '8' : txt[i], this.mobile ? (em ? '#000' : 'rgba(255,90,54,.07)') : col, this.mobile ? null : em ? null : 'rgba(255,90,54,.07)');
        g.shadowBlur = 0;
        g.restore();
      }
      // the centre: a round screen behind a metal ring (where a table's dice dome sits) — the round and the tiles left
      g.save(); g.translate(C, C);
      // (ユーザー 2026-11-14: a wider round screen, the round and the tiles left larger)
      if (!em) { const ring = g.createLinearGradient(-290, -290, 290, 290); ring.addColorStop(0, '#e2e6ec'); ring.addColorStop(.35, '#7c828c'); ring.addColorStop(.6, '#c4c9d1'); ring.addColorStop(1, '#565b64');
        g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(3, 5, 294, 0, 7); g.fill();
        g.fillStyle = ring; g.beginPath(); g.arc(0, 0, 290, 0, 7); g.fill(); }
      const scr = g.createRadialGradient(-50, -76, 26, 0, 0, 275); scr.addColorStop(0, em ? '#0d2242' : '#12305c'); scr.addColorStop(1, em ? '#030814' : '#06101f');
      g.fillStyle = scr; g.beginPath(); g.arc(0, 0, 268, 0, 7); g.fill();
      g.fillStyle = '#8fe6ff'; g.shadowColor = '#3ab8ff'; g.shadowBlur = (em ? 24 : 12) * CK;
      // (ユーザー 2026-11-14: only the round and the tiles left here — the pot and the counters are in the box with the dora)
      // (2026-11-16, ユーザー「英語のレイアウト崩れ」) in English: 'East 1' and 'left' (the kanji winds and 局/余 in Japanese)
      const JA = !window.I18N || I18N.lang === 'ja', CL = !JA && I18N.lang !== 'en' && this.conLabel && this.conLabel(I);
      // (2026-11-30, riichi の14言語) conLabel → the round's name and the 余 word in that language, shrunk to fit the screen's width
      if (CL) { const fit = (txt, px, w) => { g.font = `800 ${px}px "Shippori Mincho B1", serif`; const m = g.measureText(txt).width; if (m > w) g.font = `800 ${Math.floor(px * w / m)}px "Shippori Mincho B1", serif`; };
        fit(CL[0], 104, 420); g.fillText(CL[0], 0, -72); fit(CL[1], 40, 120); g.fillText(CL[1], -128, 74); }
      else if (JA) { g.font = '800 124px "Shippori Mincho B1", serif'; g.fillText(`${WN[I.round]}${I.kyoku + 1}局`, 0, -72); g.font = '800 58px "Shippori Mincho B1", serif'; g.fillText('余', -118, 74); }
      else { g.font = '800 104px "Shippori Mincho B1", serif'; g.fillText(`${['East', 'South', 'West', 'North'][I.round]} ${I.kyoku + 1}`, 0, -72); g.font = '800 40px "Shippori Mincho B1", serif'; g.fillText('left', -128, 74); }
      const lf = String(I.left).padStart(2, ' '); for (let i = 0; i < 2; i++) seg7(g, -56 + i * 94, 18, 68, 112, lf[i], '#8fe6ff', em ? null : 'rgba(143,230,255,.06)');
      g.shadowBlur = 0;
      if (!em) { const gl = g.createLinearGradient(0, -268, 0, 50); gl.addColorStop(0, 'rgba(255,255,255,.16)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 268, PI, 2 * PI); g.fill(); }   // the glass
      g.restore();
    }
    if (this.turnGlow) { const on = I.turn != null && I.turn >= 0 && I.turn < 4; this.turnGlow.visible = on; if (on) this.turnGlow.rotation.y = I.turn * PI / 2; }
    this.conETex.needsUpdate = true;
    this.conTex.needsUpdate = true;
    this._conText();
    this.dirty = true;
  }

  // ---------------------------------------------------------------- camera / loop
  // (ユーザー 2026-11-14: full screen on a Mac dropped frames) the drawing resolution has a budget of pixels: a big window (a Retina
  // screen in full screen is ~4–5 million at 1.5×) is drawn at a lower ratio and scaled up, and if frames still come slowly while
  // things move, the ratio steps down a little more (and back up when there is room). `prMax`: the quality's ceiling.
  _pr() { const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1, BUDGET = this.lite ? 2e6 : 3.8e6;
    return Math.max(.75, Math.min(window.devicePixelRatio || 1, this.prMax || 1.5, Math.sqrt(BUDGET / (w * h))) * (this.dyn || 1) * (this.mot || 1)); }
  resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    const pr = this._pr(); if (Math.abs(this.renderer.getPixelRatio() - pr) > .01) this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = w + 'px'; this.renderer.domElement.style.height = h + 'px';
    if (this.r2) { this.r2.setPixelRatio(this.renderer.getPixelRatio()); this.r2.setSize(w, h, false); }
    const a = w / h;
    this.camera.aspect = a;
    // fit the table width: landscape tilts toward the player, portrait looks almost straight down
    const P = a >= 1.9 ? { fov: 30, elev: 50, fitX: 11.9, tz: 0.9 }
      : a >= 1.55 ? { fov: 34, elev: 54, fitX: 14.8, tz: 1.6 }
      : a >= 1.2 ? { fov: 34, elev: 52, fitX: 12.9, tz: 0.45 }
      : a >= 0.8 ? { fov: 42, elev: 66, fitX: 10.8, tz: 0.4 }
      : { fov: 46, elev: 78, fitX: 7.5, tz: -1.8 };
    const V = P.fov * PI / 180, hf = 2 * Math.atan(Math.tan(V / 2) * a);
    let d = P.fitX / Math.tan(hf / 2);
    const e = P.elev * PI / 180;
    this.camera.fov = P.fov;
    this.lookAt = new THREE.Vector3(0, 0, P.tz);
    const put = () => { this.camera.position.set(0, d * Math.sin(e), P.tz + d * Math.cos(e)); this.camera.updateProjectionMatrix(); this.camera.lookAt(this.lookAt); this.camera.updateMatrixWorld(); };
    put();
    // (2026-11-15) on a very wide screen fitting the width left the far side above the top edge (the far hand and melds cut off):
    // the camera also backs off until the far player's melds (along the far rail) and the tops of her standing tiles are in view
    const far = new THREE.Vector3(), top = 1 - 2 * 6 / h;   // (6 px below the top edge)
    for (let k = 0; k < 40; k++) { far.set(0, H + .1, -9.3).project(this.camera); if (far.y <= top) break; d *= 1.025; put(); }
    // (2026-11-15, ユーザー: on a phone the discards were too small to read — closer) a phone in landscape frames only what is played
    // on: from the far player's melds along the far rail to my own river, and from side to side the two side players' hands and
    // melds. A steeper look (58°) and, for each aim point along the table, the nearest camera that still holds that box (above the
    // hand row along the bottom); the aim that lets the camera come closest wins.
    if (this.mobile && a >= 1.55) {
      // (ユーザー 2026-11-16: less perspective on a phone, a view from higher — the far player's discards read better) a narrower
      // lens from further away flattens the table, and the camera looks down more steeply (62°–76° instead of 46°–72°)
      this.camera.fov = 22;
      const bot = -1 + 2 * .2, v = new THREE.Vector3(), v2 = new THREE.Vector3(), top2 = 1 - 2 * 12 / h;
      // the box: the far melds (flat, along the far rail) and the far hand's tops; the side players' hands (standing) and melds; my
      // own river down to where the hand row begins
      const pts = [[-9.1, .1, -9.3], [9.1, .1, -9.3], [0, .1, -9.4], [0, H + .05, -8.3], [-7.4, H, -8.3], [7.4, H, -8.3], [-8, H, -7.4], [8, H, -7.4], [-9.3, .1, -9.3], [9.3, .1, -9.3],
        [-9.3, .1, 5.6], [9.3, .1, 5.6], [-8, H, 5.6], [8, H, 5.6]];
      let best = null;
      for (let el = 62; el <= 76; el += 2) { const E = el * PI / 180;
        const aim = (tz, dd) => { this.lookAt.set(0, 0, tz); this.camera.position.set(0, dd * Math.sin(E), tz + dd * Math.cos(E)); this.camera.updateProjectionMatrix(); this.camera.lookAt(this.lookAt); this.camera.updateMatrixWorld(); };
        const fits = () => pts.every(([x, y, z]) => { v.set(x, y, z).project(this.camera); return v.x >= -.985 && v.x <= .985 && v.y <= top2 && v.y >= bot; });
        for (let tz = -2; tz <= 3; tz += .25) {
          let lo = 6, hi = 90; aim(tz, hi); if (!fits()) continue;
          for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; aim(tz, m); if (fits()) hi = m; else lo = m; }
          aim(tz, hi);
          // how big the discards come out: the mean width of a tile laid in the middle of each river
          let sz = 0; for (const [x, z] of [[0, 3.6], [0, -3.6], [3.6, 0], [-3.6, 0]]) { v.set(x - .5, 0, z).project(this.camera); v2.set(x + .5, 0, z).project(this.camera); const q = Math.hypot(v2.x - v.x, (v2.y - v.y) / a); sz += x ? Math.hypot(0, 0) || q : q; }
          if (!best || sz > best[0]) best = [sz, el, tz, hi]; } }
      // (ユーザー 2026-11-16: the camera may come back a little on a phone — the rivers ran under the portraits and the skill plates)
      // the closest fit, then backed off by PULL; the aim moves a touch toward the player so the far side keeps its place
      // (the steeper, flatter view of 2026-11-16 needs less of it: 1.09 — just enough that the player's portrait stays clear of the left river)
      const PULL = this.camPull || (a < 2 ? 1.14 : 1.09);   // (a less wide screen — iPhone SE, Safari with its bars — a touch more)
      if (best) { best[3] *= PULL; best[2] += .2; }
      if (best) { const E = best[1] * PI / 180, tz = best[2], dd = best[3]; this.lookAt.set(0, 0, tz); this.camera.position.set(0, dd * Math.sin(E), tz + dd * Math.cos(E)); this.camera.updateProjectionMatrix(); this.camera.lookAt(this.lookAt); this.camera.updateMatrixWorld(); this._camBest = best; }
      else put();
    }
    this._conHud();
    this.dirty = true;
  }
  // (2026-11-15, ユーザー: the round and the tiles left must always be readable — at a low drawing resolution the screen in the
  // middle of the score unit blurred) the round screen's words are page text laid exactly over the 3D screen: the projected circle
  // gives the box, the text is laid out in a square and squashed to the ellipse, so it sits on the panel as if printed there
  _conHud() {
    let el = this._chud;
    if (!el) { el = this._chud = document.createElement('div'); el.className = 'conhud'; el.innerHTML = '<div><b></b><span><i>余</i><em></em></span></div>'; this.host.appendChild(el); }
    const R = 268 / 1024 * 3.9, Y = 0.55, w = this.host.clientWidth || 1, h = this.host.clientHeight || 1, v = new THREE.Vector3();
    const P = (x, z) => { v.set(x, Y, z).project(this.camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
    const L = P(-R, 0), Rt = P(R, 0), T = P(0, -R), B = P(0, R);
    const cw = Rt[0] - L[0], ch = B[1] - T[1];
    el.style.cssText = `left:${L[0]}px;top:${T[1]}px;width:${cw}px;height:${ch}px;--cw:${cw}px;--sy:${ch / cw}`;
    // the four scores as page text (phone): each window's digit area (−144…200 × 330…398 on the 1024 canvas, turned for its side)
    // projected, and a box of that length and height laid along it, turned as the window is
    if (this.mobile) {
      if (!this._cscore) { this._cscore = [0, 1, 2, 3].map(() => { const d = document.createElement('div'); d.className = 'conscore'; this.host.appendChild(d); return d; }); }
      const K = 3.9 / 1024;
      for (let side = 0; side < 4; side++) {
        const a = -side * PI / 2, ca = Math.cos(a), sa = Math.sin(a);
        const W2 = (x, y) => { const X = (x * ca - y * sa) * K, Z = (x * sa + y * ca) * K; return P(X, Z); };
        const l = W2(-150, 364), r = W2(206, 364), t = W2(28, 326), b = W2(28, 402), c = W2(28, 364);
        const len = Math.hypot(r[0] - l[0], r[1] - l[1]), hgt = Math.hypot(b[0] - t[0], b[1] - t[1]), ang = Math.atan2(r[1] - l[1], r[0] - l[0]);
        this._cscore[side].style.cssText = `left:${c[0]}px;top:${c[1]}px;width:${len}px;height:${hgt}px;font-size:${Math.min(hgt * 1.12, len / 3.25)}px;transform:translate(-50%,-50%) rotate(${ang}rad)`;
      }
    }
    this._conText();
  }
  _conText() { const el = this._chud, I = this.info; if (!el || !I) return;
    if (this._cscore) this._cscore.forEach((d, side) => { d.textContent = String(I.scores[side]); d.classList.toggle('on', I.turn === side); });
    // (2026-11-28, 国標麻将の14言語) conLabel(info) → [局の名前, 「余」の字] があればそれを使う（無ければ今までどおり日本語か英語）
    const cl = this.conLabel && this.conLabel(I);
    el.querySelector('b').textContent = cl ? cl[0] : !window.I18N || I18N.lang === 'ja' ? `${['東', '南', '西', '北'][I.round]}${I.kyoku + 1}局` : `${['East', 'South', 'West', 'North'][I.round]} ${I.kyoku + 1}`; el.querySelector('em').textContent = String(I.left);
    if (cl) el.querySelector('i').textContent = cl[1]; }
  // quality: 'high' | 'lite'. Lite drops shadows and renders at 1x pixel ratio.
  setQuality(q) {
    const lite = q === 'lite'; this.lite = lite;
    this.prMax = lite ? (this.mobile ? (NONRM ? 2 : 1.5) : 1) : this.mobile ? (NONRM ? 3 : 2) : 1.5; this.dyn = 1;   // (NONRM 2026-11-29, ユーザー「相手の捨て牌が見づらい。書き換えが少なければ解像度を上げても負荷になりにくい」: the table is drawn only when something changes, so on a phone it now draws at the screen's own density (up to 3×); a phone that cannot keep up steps itself down, as far as about 2×)   // (NONRM: a steady 1.75 on a phone instead of 2 stepping to 1.75 while tiles move)   // (2026-11-15: a phone draws at 2× — sharp without multisampling, which costs more memory than the extra pixels)
    this.renderer.setPixelRatio(this._pr());
    if (this.r2) { this.r2.setPixelRatio(this.renderer.getPixelRatio()); this.r2.setSize(this.host.clientWidth || 1, this.host.clientHeight || 1, false); }
    this.renderer.shadowMap.enabled = !lite;
    this.key.castShadow = !lite;
    this.scene.traverse(o => { if (o.material) { const m = Array.isArray(o.material) ? o.material : [o.material]; m.forEach(x => x.needsUpdate = true); } });
    this.resize();
  }
  // stop the frame loop while the table is not on screen
  pause() { this.paused = true; }
  resume() { if (!this.paused) return; this.paused = false; this._sleep = false; clearTimeout(this._wt); this.dirty = true; requestAnimationFrame(this._loop); }
  _wake() { if (!this._sleep || this.paused) return; this._sleep = false; clearTimeout(this._wt); requestAnimationFrame(this._loop); }
  // the loop: one frame (_tick), then the next one only while something moves or was drawn in the last 0.4 s. Asleep, the
  // dora's glint wakes it at the start of its next round.
  _loop(now) {
    if (this.paused) return;
    this._drew = false;
    this._tick(now);
    if (this.paused) return;
    if (this._drew || this.tweens.length || this.handFx.length || this._ov || (this._callG && this._callG.visible) || this.mot === .875) this._idleT = now;
    if (now - (this._idleT || 0) < 400) { requestAnimationFrame(this._loop); return; }
    this._sleep = true;
    if (this._doraN || (this.turnGlow && this.turnGlow.visible)) { const P = this._mob ? 4200 : 2600; this._wt = setTimeout(() => this._wake(), P - now % P + 8); }
  }
  // ---------------------------------------------------------------- debug (the I key): polygons and the rest of the frame's cost
  // The numbers are the renderer's own for the last frame drawn (the table draws on demand, so they stand still while nothing
  // moves): triangles and draw calls as sent to the GPU (the shadow pass included), then the scene by itself — meshes shown,
  // their triangles, how many are tiles — and the memory side (geometries, textures, programs), the canvas size and the frame time.
  toggleDebug() {
    if (this._dbg) { this._dbg.remove(); this._dbg = null; return false; }
    const el = this._dbg = document.createElement('pre');
    el.style.cssText = 'position:absolute;left:50%;top:8px;transform:translateX(-50%);z-index:50;margin:0;padding:10px 12px;border-radius:10px;background:rgba(8,10,18,.82);color:#d6f5e3;font:12px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;pointer-events:none;white-space:pre;text-align:left;direction:ltr';
    (this.renderer.domElement.parentNode || document.body).appendChild(el);
    this._dbgT = 0; this.dirty = true; return true;
  }
  _dbgPaint(now) {
    const I = this.renderer.info, R = I.render, n = x => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    let meshes = 0, tris = 0, tileTris = 0, tilesOn = 0;
    this.scene.traverseVisible(o => { if (!o.isMesh) return; meshes++; const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += t; });
    for (const g of this.tiles.values()) if (g.visible) { tilesOn++; g.traverse(o => { if (o.isMesh) { const q = o.geometry; tileTris += (q.index ? q.index.count : q.attributes.position.count) / 3; } }); }
    const dt = this._dbgT ? now - this._dbgT : 0; this._dbgT = now;
    const cv = this.renderer.domElement;
    this._dbg.textContent = [
      'DEBUG  (I: close)',
      'triangles  ' + n(R.triangles) + '   (GPU, with the shadow pass)',
      'draw calls ' + n(R.calls),
      'scene      ' + n(tris) + ' tris · ' + n(meshes) + ' meshes',
      ' tiles     ' + n(tileTris) + ' tris · ' + n(tilesOn) + ' shown',
      ' table     ' + n(tris - tileTris) + ' tris',
      'geometries ' + n(I.memory.geometries) + ' · textures ' + n(I.memory.textures) + ' · programs ' + (I.programs ? I.programs.length : '-'),
      'canvas     ' + cv.width + '×' + cv.height + ' (×' + this.renderer.getPixelRatio().toFixed(2) + ') · shadows ' + (this.renderer.shadowMap.enabled ? 'on' : 'off'),
      'frame      ' + (dt && dt < 1000 ? dt.toFixed(1) + ' ms since the last draw' : 'on demand (idle)'),
    ].join('\n');
  }
  // (2026-11-16, ユーザー: batteries, but the discards must stay easy to read) on a phone, while tiles or hands move the table is
  // drawn a little finer-grained (×0.875: 2 → 1.75, about 23% fewer pixels); 0.25 s after the last movement it is drawn once more at
  // the full ratio, so everything that stands still is as sharp as before
  _motion(now) {
    if (!this.mobile || this.lite || NONRM) { if (this.mot && this.mot !== 1) { this.mot = 1; this._applyPR(); } return; }   // (NONRM — 大百科の麻雀 on a phone: one steady ratio, 2026-11-29: each step down and up for a moving tile resized the canvas twice — a stutter on every discard)
    if (this.tweens.length || this.handFx.length) { this._motT = now; if (this.mot !== .875) { this.mot = .875; this._applyPR(); } }
    else if (this.mot === .875 && now - (this._motT || 0) > 250) { this.mot = 1; this._applyPR(); this.dirty = true; }
  }
  _applyPR() { const pr = this._pr(); if (Math.abs(this.renderer.getPixelRatio() - pr) < .01) return;
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false);
    if (this.r2) { this.r2.setPixelRatio(pr); this.r2.setSize(w, h, false); }
    this.dirty = true; }
  _tick(now) {
    this._motion(now);
    if (this.tweens.length) {
      const ends = [];   // (what follows a tween may start another: run it after the list is rebuilt)
      this.tweens = this.tweens.filter(tw => {
        let k = Math.max(0, Math.min(1, (now - tw.t0) * SPD / tw.dur));
        // (ユーザー 2026-11-15: smoother, more like a person.) A tile in a hand moves as an arm does — it starts gently, is quickest
        // in the middle and slows into its place (minimum jerk), not at full speed from the first frame. A lift that leads into a
        // carry (grip 'take') does not stop at the top: it is still rising as the carry takes over, so the two read as one movement.
        let e = tw.hand == null ? 1 - Math.pow(1 - k, 3) : tw.grip === 'take' ? Math.pow(k, 1.5) : MJ(Math.pow(k, .9));
        // (a tile pushed along by the hand, or by the tile the hand moves: it follows the pusher's own movement, and only from the
        // moment the pusher has come up to it — D: how far the pusher goes, d: how far this tile goes)
        if (tw.push) e = Math.max(0, Math.min(1, ((tw.push.hand ? MJ(Math.pow(k, .9)) : MJ(k)) * tw.push.D - (tw.push.D - tw.push.d)) / tw.push.d));
        const f = tw.from, t = tw.to, g = tw.g;
        const arc = tw.level ? Math.sin(k * PI) * (tw.arc || 0) : Math.sin(k * PI) * 0.6;
        g.position.set(f.x + (t.x - f.x) * e, f.y + (t.y - f.y) * e + arc, f.z + (t.z - f.z) * e);
        g.rotation.set(f.rx + (t.rx - f.rx) * e, f.ry + (t.ry - f.ry) * e, f.rz + (t.rz - f.rz) * e);
        if (tw.hand != null) { const rig = this.hand(tw.hand); rig.position.set(g.position.x, g.position.y + this._top(g.rotation.x), g.position.z);   // the hand holds the tile
          const ss = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, sn = Math.sin(g.rotation.x), flat = sn * sn;
          // (pinched only while the tile is in the air and lying flat: the thumb goes under as it leaves the row or the table, and is out again before it lands)
          this.pinch(rig, flat * flat * (tw.grip === 'take' ? ss(0, .85, k) : (tw.grip === 'held' ? 1 : ss(.1, .38, k)) * (1 - ss(.5, .8, k)))); }
        if (k >= 1) { if (tw.hand != null && tw.grip !== 'take' && !tw.keep) this._handBack(tw.hand, 90); if (tw.after) ends.push(tw.after); }   // (the fingers rest on the tile a moment before the hand draws back)
        return k < 1;
      });
      for (const f of ends) f();
      this.dirty = true;
    }
    if (this.handFx.length) {
      const run = this.handFx; this.handFx = [];
      for (const h of run) { const k = Math.max(0, Math.min(1, (now - h.t0) * SPD / h.dur));
        // the hand alone: reaching ('in'), it comes over the place first and sinks onto it at the end; drawing back ('out'), it
        // lifts off first and then goes — a curved path both ways, never a straight slide. Reaching, the fingers open a little
        // and close again as they arrive.
        const e = h.path === 'in' ? MJ(Math.pow(k, .8)) : h.path === 'out' ? MJ(Math.pow(k, 1.3)) : MJ(k), ey = h.path === 'in' ? MJ(Math.pow(k, 1.45)) : h.path === 'out' ? MJ(Math.pow(k, .6)) : e;
        h.rig.position.set(h.from.x + (h.to.x - h.from.x) * e, h.from.y + (h.to.y - h.from.y) * ey, h.from.z + (h.to.z - h.from.z) * e);
        if (h.path === 'in' && !h.flat) this.pinch(h.rig, -.16 * Math.sin(Math.pow(k, .8) * PI));
        if (k < 1) this.handFx.push(h); else { if (h.hide) h.rig.visible = false; if (h.then) h.then(); } }
      this.dirty = true;
    }
    this._handSway(now);
    const moved = this.dirty;   // (anything moved or changed this frame: the shadows are redrawn too)
    // the dora's glint: a light runs round the rim of every dora that lies face up and two small stars twinkle, about once in three seconds
    // (at ~30 frames a second when it is the only thing changing: the whole table is redrawn for it)
    // (`quiet`: a full-screen result is over the table — nothing behind it needs to move, so the glint waits: 2026-11-14, optimisation)
    // (2026-11-15, ユーザー: for phones' batteries) on a touch screen the glint comes every ~4 s and is drawn at 20 frames a second
    const MOB = this._mob ?? (this._mob = matchMedia('(pointer: coarse)').matches), GSTEP = MOB ? 62 : 32;   // (2026-11-16: 16 a second on a phone)
    if (this._doraN && !this.quiet) { const ph = now % (MOB ? 4200 : 2600), on = ph < 1300;
      if (on && (moved || now - (this._glT || 0) > GSTEP)) { this._glT = now; this.doraMat.uniforms.uT.value = ph / 1300; this.dirty = true; } else if (this._doraOn) { this.doraMat.uniforms.uT.value = -1; this.dirty = true; }
      this._doraOn = on; }
    // the turn light breathes once a cycle, with the glint (no extra wake-ups: the same 2.6 s / 4.2 s rhythm)
    if (this.turnGlow) { const vis = this.turnGlow.visible && !this.quiet, ph = now % (MOB ? 4200 : 2600), on = vis && ph < 1300;
      if (on && (moved || now - (this._tgT || 0) > GSTEP)) { this._tgT = now; const k = Math.sin(ph / 1300 * PI); this.turnMat.opacity = .95 * k * k; this.dirty = true; }
      else if (!on && this.turnMat.opacity) { this.turnMat.opacity = 0; this.dirty = true; } }
    if (this._callG && this._callG.visible && this.callMat && (moved || now - (this._clT || 0) > GSTEP)) { this._clT = now; this.callMat.uniforms.uT.value = (now % 1400) / 1400; this.dirty = true; }
    if (this._ov) this.dirty = true;
    if (!this.dirty || document.hidden) return;
    this.dirty = false; this._drew = true;
    if (moved || this._ov) this.renderer.shadowMap.needsUpdate = true;
    this._syncInst();
    this._doraSync();
    // the player's own discard: the hand and the tile are also drawn over the page (the hand row is HTML, above the table's
    // canvas). A second, small renderer on a canvas over the page draws only those two (layer 1) with the same camera and lights.
    // (2026-11-14: the first version drew the main canvas twice and copied it across — each such frame took so long that the
    // whole movement was over in one or two frames, i.e. nothing was seen.)
    if (this._ov) {
      const R2 = this._over2(), O = this._ov;
      this.camera.layers.set(1); R2.render(this.scene, this.camera); this.camera.layers.set(0);
      if (!O.rig.visible && !this.tweens.some(t => O.g && t.g === O.g) && !this.handFx.some(h => h.rig === O.rig)) { R2.clear(); if (O.g) this._solo(O.g, false); O.rig.traverse(o => o.layers.disable(1)); this._ov = null; }
    }
    this._draw();
    // frame pacing while things move (consecutive frames only): slow → a lower drawing ratio, quick again → back up
    { const P = this._pace || (this._pace = { last: 0, ema: 16, t: 0 }), dt = now - P.last; P.last = now;
      if (dt > 0 && dt < 120) { P.ema += (dt - P.ema) * .08;
        // (2026-11-15, ユーザー「定期的に画面が一瞬黒くなる」: a new canvas size clears the canvas, and it was shown cleared until the
        // next frame drawn — now the frame is drawn again at once; and the ratio no longer goes up and down every second: it comes
        // back up only after 6 s of quick frames)
        if (now - P.t > 1200) { const d0 = this.dyn || 1;
          if (P.ema > 28 && d0 > (NONRM ? .64 : .8)) { this.dyn = d0 * .9; P.t = now; P.up = now; }
          else if (!NONRM && P.ema < 18 && d0 < 1 && now - (P.up || 0) > 6000) { this.dyn = Math.min(1, d0 * 1.08); P.t = now; P.up = now; }
          else P.t = now;
          if (this.dyn !== d0) { this.resize(); this._syncInst(); this._draw(true); } } } }
    if (this._dbg) this._dbgPaint(now);
  }
  // screen position of a seat's area (for placing HTML badges)
  project(seat, lx, lz) {
    const p = this.local(seat, lx, lz);
    const v = new THREE.Vector3(p.x, 0.5, p.z).project(this.camera);
    return { x: (v.x + 1) / 2 * this.host.clientWidth, y: (1 - v.y) / 2 * this.host.clientHeight };
  }
}
root.Table3D = Table3D;
// (2026-11-29 ユーザー「スマホだと挙動がもっさり」) the baked pictures in (or failed, or 6 s): a table built before they arrive draws them
// all in code instead (~3 s on a phone) — a page that builds the table at once (大百科の麻雀's ?go=) waits for this first
Table3D.baked = Promise.race([Promise.all(BAKE_P), new Promise(ok => setTimeout(ok, 6000))]);
})(window);
