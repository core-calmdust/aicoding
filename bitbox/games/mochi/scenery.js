/* PETTANTAN! — scenery that sways in the wind (こあ2 2026-12-12「竹が揺れるような背景アニメ」「背景アニメーション→これはbitbox版でも」).
   Bamboo stalks (three depths), a sakura branch over the shrine, the workshop's hanging lanterns, a streamer on the oni keep
   and susuki grass in front of the bonus stage's moon. Each piece is drawn ONCE into its own small canvas (palette colours
   only, pixel by pixel) and then, every frame, copied in strips that slide sideways a whole pixel more the further they are
   from the root: a raster bend like the arcade boards did, crisp and cheap (a stalk is one drawImage per pixel of bend,
   about 120 copies a frame for the whole grove). Nothing here draws unless the game itself draws (step-driven, spec §3).
   The wind is one field over x and time: a slow swell, a quicker flutter, and every 15 s a gust that rolls in from the
   left (the stalks lean over as it passes, then spring back, and it tears a few leaves away). */
(function () {
'use strict';
const PAL = BB.PAL;
const W = 320, H = 224;
const hsh = (i, k) => { let x = (Math.imul(i + 1, 374761393) + Math.imul(k + 7, 668265263)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const wrap = (v, m) => ((v % m) + m) % m;

/* ---------- the wind ---------- */
const GUST = 900, GUST_V = 3.2;   // a gust every 15 s, moving 3.2 px a frame
function gustAt(f, x) {
  const t = wrap(f, GUST); if (t > 190) return 0;
  const gx = t * GUST_V - 90, d = x - gx;
  return d > 0 ? Math.exp(-(d * d) / 1600) : Math.exp(-(d * d) / 14000) * (1 - t / 190 * 0.3);
}
// lean of something standing at x (depth lag d): roughly -0.8 … 1.9, positive = blown to the right
function wind(f, x, d) {
  return 0.5 * Math.sin(f / 113 + x / 91 + d) + 0.22 * Math.sin(f / 43 + x / 37 + d * 2.3) + 1.15 * gustAt(f - d * 14, x);
}

/* ---------- building a piece: plot palette pixels into a canvas ---------- */
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function plotter(c) {
  const g = c.getContext('2d');
  return (x, y, k) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= c.width || y >= c.height) return; g.fillStyle = PAL[k]; g.fillRect(x, y, 1, 1); };
}
// a lance-shaped bamboo leaf from (x0,y0) pointing at angle a (radians, y down), length L; the upper edge catches the moon
function leaf(px, x0, y0, a, L, col, hi, dp) {   // dp: far leaves are single strokes, mid ones swell only in the middle
  const ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, down = ny >= 0 ? 1 : -1;
  for (let t = 0; t <= L; t += 0.5) {
    const cx = x0 + ux * t, cy = y0 + uy * t, wd = dp === 0 ? 1 : dp === 1 ? (t > L * 0.3 && t < L * 0.6 ? 2 : 1) : t < 1.5 || t > L * 0.8 ? 1 : 2;
    px(cx, cy, t > 1.5 && t < L * 0.65 && hi ? hi : col);
    if (wd === 2) px(cx + nx * down, cy + ny * down, col);
  }
}

/* ---------- the bamboo grove ---------- */
// (こあ2 2026-12-12「1面は揺れているというより絵画がおかしくなってるような感じにしか見えない」) A first version bent each
// stalk's whole picture, leaves and all, in sliding strips, with neighbouring stalks out of step: the sprays tore apart
// and the grove seemed to warp. Now a stalk is only its culm (a narrow column, so a strip bend reads as a stem that
// flexes from its fixed root), the whole grove leans together in one wind (each stalk only a little out of step, the far
// row hardly moving), and every leaf spray is a separate rigid picture riding on its node, turning between four poses
// as the wind lifts it. The wind's waves divide the 900-frame gust cycle, so the NEOGEO bake loops without a seam.
// depth styles: far = flat silhouettes in the dusk, mid = dark green, near = moonlit (the moon is up to the right)
const DEPTH = [
  { w: 2, sh: '1', bo: '1', hi: '1', ring: '1', ringHi: null, leaf: '1', leafHi: null, A: 1.1, lag: 0 },
  { w: 4, sh: '1', bo: 'k', hi: 'j', ring: '1', ringHi: 'j', leaf: 'k', leafHi: 'j', A: 2.3, lag: 0.5 },
  { w: 6, sh: 'k', bo: 'j', hi: 'i', ring: 'k', ringHi: 'i', leaf: 'j', leafHi: 'i', A: 3.2, lag: 0.9 },
];
const PADX = 4;     // room in a culm's canvas for its node ridges and its resting lean
const CL = { w: 44, h: 36, ax: 22, ay: 24 };   // a leaf spray's canvas and the node point (its anchor) inside it
const POSES = [-1, 0, 1, 2];                  // how far the wind has turned a spray's leaves (-1 back, 2 blown flat)
const TAU = Math.PI * 2;
// the grove's lean (tip offset per unit of A): a slow swell (225 f) and a gentler sway (100 f) that nearly the whole
// grove shares, plus the gust (gustAt) arriving at each stalk in turn as it rolls through from the left
function groveWind(f, x, d) {
  return 0.55 * Math.sin(f * TAU / 225 + x / 400 + d) + 0.2 * Math.sin(f * TAU / 100 + x / 260 + d * 1.3) + 1.3 * gustAt(f - d * 10, x);
}
function makeStalk(dp, seed) {
  const st = DEPTH[dp], w = st.w, lean = Math.round((hsh(seed, 1) - 0.5) * 6);   // a stalk at rest is never quite upright
  const c = canvas(w + PADX * 2 + Math.abs(lean), H), px = plotter(c), x0 = PADX + Math.max(0, -lean);
  const lx = y => x0 + Math.round(lean * Math.pow((H - y) / H, 1.5));
  // the culm: a shadow edge, the body, a lit edge (near ones also a faint second sheen)
  for (let y = 0; y < H; y++) {
    const x = lx(y);
    for (let i = 0; i < w; i++) px(x + i, y, i === 0 ? st.sh : i === w - 1 ? st.hi : st.bo);
    if (dp === 2 && (y >> 2) % 7 !== 3) px(x + w - 3, y, 'j');
  }
  // nodes: a ridge that swells past the culm, lit on top, a dark ring and a little shadow under it
  const nodes = []; let y = -4 - Math.round(hsh(seed, 2) * 20);
  while (y < H) {
    if (y > 0) {
      const x = lx(y);
      if (st.ringHi) for (let i = 0; i < w; i++) px(x + i, y - 1, i === 0 ? st.sh : st.ringHi);
      for (let i = -1; i <= w; i++) px(x + i, y, st.ring);
      if (dp) for (let i = 0; i < w - 1; i++) px(x + i, y + 1, st.sh);
      nodes.push(y);
    }
    y += 22 + Math.round(hsh(seed, y + 3) * 12) + dp * 4;
  }
  // twigs and leaf sprays at some nodes, more of them high up (the canopy is above the screen); each spray is its own
  // picture in four poses, hung on the node
  const sprays = [];
  nodes.forEach((ny, k) => {
    if (hsh(seed, 40 + k) > 0.78 - (1 - ny / H) * 0.35) return;
    const side = hsh(seed, 60 + k) < 0.5 ? -1 : 1, nx = lx(ny) + (side > 0 ? w : -1);
    const tl = 4 + Math.round(hsh(seed, 80 + k) * (4 + dp * 2)), n = 3 + Math.round(hsh(seed, 100 + k) * 2);
    const poses = POSES.map(p => {
      const cv = canvas(CL.w, CL.h), pp = plotter(cv);
      let tx = CL.ax, ty = CL.ay;
      for (let t = 0; t < tl; t++) { tx += side * (t % 3 === 2 ? 0 : 1); ty -= t % 2 ? 1 : 0; pp(tx, ty, st.sh === '1' && dp ? st.bo : st.sh); }
      for (let j = 0; j < n; j++) {
        const a0 = -0.25 + j / (n - 1) * 1.45 + (hsh(seed, 120 + k * 5 + j) - 0.5) * 0.3;   // fanned out and drooping
        let a = side > 0 ? a0 : Math.PI - a0;
        a -= Math.sin(a) * p * 0.28 * (0.7 + j / n * 0.6);   // the wind (to the right) swings each leaf towards pointing downwind
        const L = 6 + Math.round(hsh(seed, 140 + k * 5 + j) * 3) + dp;
        leaf(pp, tx, ty, a, L, st.leaf, st.leafHi, dp);
      }
      return cv;
    });
    sprays.push({ poses, x: nx - x0, y: ny, ph: hsh(seed, 160 + k) * TAU, sp: 11 + Math.round(hsh(seed, 170 + k) * 6) });
  });
  return { cv: c, x0, sprays };
}
let GROVE = null;
const FAR = new Map();
function grove() {
  if (GROVE) return GROVE;
  const make = (dp, xs) => xs.map((x, i) => { const s = makeStalk(dp, dp * 50 + i); return Object.assign(s, { x: x - s.x0, cx: x, dp }); });
  // far: a dense wall; mid: in between (one across the moon); near: few and heavy, kept to the edges and between floors
  const far = [], mid = [];
  for (let i = 0; i < 17; i++) far.push(Math.round(i * 19 + hsh(i, 9) * 10));
  for (let i = 0; i < 9; i++) mid.push(Math.round(8 + i * 36 + hsh(i, 10) * 12));
  mid[7] = 252;
  GROVE = [make(0, far), make(1, mid), make(2, [10, 82, 168, 226, 296])];
  return GROVE;
}

/* ---------- drawing a piece bent by the wind ---------- */
// the strip at row y (0 = tip, len = root) slides round(k * q[y]) px; a run of rows with the same shift is one copy
const QT = {};
function qtab(len) { return QT[len] || (QT[len] = Float32Array.from({ length: len + 1 }, (_, y) => Math.pow((len - y) / len, 1.7))); }
function bendY(g, cv, x, y0, k) {   // a standing piece rooted at its canvas bottom
  const len = cv.height, q = qtab(len), cw = cv.width;
  let y = 0;
  while (y < len) {
    const dx = Math.round(k * q[y]); let y1 = y + 1;
    while (y1 < len && Math.round(k * q[y1]) === dx) y1++;
    g.drawImage(cv, 0, y, cw, y1 - y, x + dx, y0 + y, cw, y1 - y); y = y1;
  }
}
function bendX(g, cv, x0, y0, k) {   // a piece held at its right edge, free tip at the left: columns slide up/down
  const len = cv.width, q = qtab(len), ch = cv.height;
  let i = 0;
  while (i < len) {
    const dy = Math.round(k * q[i]); let i1 = i + 1;
    while (i1 < len && Math.round(k * q[i1]) === dy) i1++;
    g.drawImage(cv, i, 0, i1 - i, ch, x0 + i, y0 + dy, i1 - i, ch); i = i1;
  }
}

/* ---------- the layers, called from drawAmbient between the baked sky and the baked tiles ---------- */
function bamboo(g, f, dp) {
  g.globalAlpha = 1;
  const st = DEPTH[dp];
  if (dp === 0) {   // the far row bends as one (it hardly moves): a whole-row picture per half-pixel of lean, made once
    const k = Math.round(st.A * groveWind(f, 160, 0) * 2) / 2;
    let cv = FAR.get(k);
    if (!cv) { cv = canvas(W, H); const fg = cv.getContext('2d'); for (const s of grove()[0]) { bendY(fg, s.cv, s.x, 0, k); for (const sp of s.sprays) fg.drawImage(sp.poses[1], s.x + s.x0 + sp.x + Math.round(k * qtab(H)[sp.y]) - CL.ax, sp.y - CL.ay); } FAR.set(k, cv); }
    g.drawImage(cv, 0, 0); return;
  }
  for (const s of grove()[dp]) {
    const w = groveWind(f, s.cx, st.lag + (s.cx % 5) * 0.04), k = st.A * w, q = qtab(H);
    bendY(g, s.cv, s.x, 0, k);
    for (const sp of s.sprays) {   // each spray rides its node and turns with the wind, a little restless on its own
      const p = Math.max(-1, Math.min(2, Math.round(w * 1.1 + 0.45 * Math.sin(f * TAU / 900 * sp.sp + sp.ph))));
      g.drawImage(sp.poses[p + 1], s.x + s.x0 + sp.x + Math.round(k * q[sp.y]) - CL.ax, sp.y - CL.ay);
    }
  }
}
// leaves torn off by the gust: they race along just behind its front, tumbling and fading
function gustLeaves(g, f) {
  const t = wrap(f, GUST), n = Math.floor(f / GUST); if (t < 20 || t > 260) return;
  for (let i = 0; i < 9; i++) {
    const t0 = 14 + i * 13, u = t - t0; if (u < 0 || u > 120) continue;
    const x = Math.round(-10 + hsh(n, i) * 120 + t0 * GUST_V * 0.7 + u * (2.6 - u * 0.007)), y = Math.round(20 + hsh(n, i + 20) * 150 + u * 0.32 + Math.sin(u / 6 + i) * 5);
    if (x > W) continue;
    g.globalAlpha = Math.min(1, u / 10, (120 - u) / 30) * 0.85;
    const flip = ((u + i * 3) >> 2) & 3, c = i % 3 ? 'i' : 'h';
    g.fillStyle = PAL[c];
    if (flip === 0) g.fillRect(x, y, 3, 1); else if (flip === 1) { g.fillRect(x, y, 2, 1); g.fillRect(x + 1, y + 1, 2, 1); } else if (flip === 2) g.fillRect(x + 1, y, 1, 2); else { g.fillRect(x, y + 1, 2, 1); g.fillRect(x + 1, y, 2, 1); }
  }
  g.globalAlpha = 1;
}

// SHRINE: an old sakura bough reaching in from the top right corner, in bloom, nodding in the breeze
let SAKURA = null;
function sakura() {
  if (SAKURA) return SAKURA;
  const c = canvas(84, 46), px = plotter(c), R = (i, k) => hsh(i, 300 + k);
  const blossoms = [];
  // limb from the right edge down-left, thinning; twigs off it
  const limb = []; let x = 83, y = 4;
  for (let i = 0; x > 6; i++) { limb.push([x, y]); x -= 1; y += (i % 3 === 0 ? 1 : 0) - (i > 50 && i % 5 === 0 ? 1 : 0); }
  limb.forEach(([lx, ly], i) => {
    const th = i < 26 ? 3 : i < 52 ? 2 : 1;
    for (let k = 0; k < th; k++) px(lx, ly + k, k === 0 ? 'e' : k === th - 1 ? '1' : 'f');
    if (i % 9 === 4 && i < 70) {   // a twig, up or down
      const s = (i / 9 | 0) % 2 ? 1 : -1; let tx = lx, ty = ly + (s > 0 ? th : -1);
      for (let t = 0; t < 7 + (i % 4); t++) { tx -= t % 2; ty += s * (t % 3 ? 1 : 0); px(tx, ty, 'f'); }
      blossoms.push([tx, ty]);
    }
    if (i % 4 === 2) blossoms.push([lx + (R(i, 1) * 4 | 0) - 2, ly + (R(i, 2) < 0.5 ? -2 : th + 1)]);
  });
  blossoms.push([limb[limb.length - 1][0], limb[limb.length - 1][1]]);
  // five-petal flowers: pink rims, pale hearts, a deeper centre
  blossoms.forEach(([bx, by], i) => {
    const big = R(i, 3) < 0.5;
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0], [0, 0]]) px(bx + dx, by + dy, dx || dy ? 's' : 't');
    if (big) { px(bx - 1, by - 1, 'D'); px(bx + 1, by - 1, 's'); px(bx - 1, by + 1, 's'); px(bx + 1, by + 1, 'u'); px(bx, by - 2, 's'); px(bx + 2, by, 's'); }
    else px(bx - 1, by - 1, 'D');
    if (R(i, 4) < 0.4) { px(bx + 2, by + 2, 't'); px(bx + 3, by + 2, 's'); }   // a bud
  });
  return (SAKURA = c);
}
// WORKSHOP: the paper lanterns hang on long cords and swing a little in the warm air
const LANTERNS = [[40, 20], [150, 30], [222, 24], [96, 120], [230, 118]];   // (the third moved left of the karakuri mill)
let CHOCHIN = null;
function chochin() {
  if (CHOCHIN) return CHOCHIN;
  const c = canvas(13, 18), px = plotter(c);
  for (let y = 0; y < 14; y++) {   // the paper body: ribbed, rounder in the middle, lit from inside
    const r = Math.round(Math.sqrt(1 - Math.pow((y - 6.5) / 7.4, 2)) * 6.4);
    for (let x = -r; x <= r; x++) px(6 + x, y + 2, Math.abs(x) === r ? 'o' : (y % 3 === 1) ? 'n' : Math.abs(x) < r - 2 ? 'l' : 'm');
  }
  for (let x = 2; x <= 10; x++) { px(x, 1, '1'); px(x, 2, '1'); px(x, 15, '1'); px(x, 16, '1'); }   // black lacquer caps
  px(4, 1, 'F'); px(8, 15, 'F'); px(6, 17, 'm');   // a glint, and the tassel
  for (let y = 5; y < 12; y++) px(6, y + 1, 'q');  // a red mon stroke down the middle
  return (CHOCHIN = c);
}
function lanterns(g, f) {
  g.globalAlpha = 1;
  LANTERNS.forEach(([x, y], i) => {
    const sw = Math.sin(f / (88 + i * 9) + i * 1.9) * 0.022 + Math.sin(f / 37 + i) * 0.006, bx = x + 4 + y * sw;
    g.fillStyle = PAL['1'];
    for (let t = 0; t < y + 1; t++) g.fillRect(Math.round(x + 3 + t * sw), t, 1, 1);
    g.drawImage(chochin(), Math.round(bx) - 6, y);
  });
}
function lanternAt(i, f) { const [x, y] = LANTERNS[i], sw = Math.sin(f / (88 + i * 9) + i * 1.9) * 0.022 + Math.sin(f / 37 + i) * 0.006; return [Math.round(x + 4 + y * sw), y + 8]; }
// CASTLE: a long fukinagashi streamer cracking from the top of the keep: a ribbon that waves harder towards its tail
function streamer(g, f) {
  g.globalAlpha = 1;
  const x0 = 59, y0 = 8, L = 34, w = Math.max(0, Math.min(1.6, wind(f, 60, 0)));
  g.fillStyle = PAL['1']; g.fillRect(x0 - 1, y0 - 1, 2, 27); g.fillStyle = PAL.m; g.fillRect(x0 - 1, y0 - 3, 2, 2);
  for (let i = 0; i < L; i++) {
    const u = i / L, amp = 0.6 + u * (4 - w * 1.5), droop = u * u * (12 - w * 7);
    const yc = y0 + 3 + Math.sin(f / 7 - i / 4.2) * amp + droop, h = Math.max(2, Math.round(6 - u * 4));
    const x = x0 + 1 + Math.round(i * (0.85 + w * 0.1)), top = Math.round(yc - h / 2);
    const lit = Math.cos(f / 7 - i / 4.2) > 0.3;   // the side of a fold that faces the sunset
    for (let k = 0; k < h; k++) { g.fillStyle = PAL[k === 0 ? (lit ? 's' : 'p') : k === h - 1 ? 'r' : (i >> 2) % 4 === 2 ? 'D' : 'q']; g.fillRect(x, top + k, 1, 1); }
  }
}
// BONUS: susuki (pampas grass), the tsukimi grass, nodding in front of the big moon at both sides
let SUSUKI = null;
function susuki() {
  if (SUSUKI) return SUSUKI;
  SUSUKI = [];
  for (let i = 0; i < 10; i++) {
    const h = 70 + Math.round(hsh(i, 500) * 40), c = canvas(30, h), px = plotter(c), lean = (hsh(i, 501) - 0.3) * 8;
    const cx = y => 15 + lean * Math.pow((h - y) / h, 2);
    for (let y = h - 1; y > 18; y--) px(cx(y), y, '1');   // the culm
    // the plume: a fox-tail of silky strands that rises off the tip and droops over downwind, pale where the moon catches it
    const tx = cx(18), side = lean >= 0 ? 1 : -1;
    // the plume: a slender spike that arches over downwind and hangs, its silky barbs swept back along it
    { let x = tx, y = 18, a = -1.52; const L = 20 + (i % 3) * 2;
      for (let t = 0; t < L; t++) {
        a += t < 6 ? 0.03 : 0.15; x += Math.cos(a) * side * 0.9; y += Math.sin(a) * 0.9;
        const k = t / L; px(x, y, k < 0.2 ? '1' : '9');
        if (t > 3) {   // barbs swept back along it, alternating sides, longest in the middle
          const bl = Math.sin(k * Math.PI) * 2.2, sd = t % 2 ? 1 : -1, nx = -Math.sin(a) * side, ny = Math.cos(a);
          for (let b = 1; b <= bl; b++) px(x + nx * sd * b - Math.cos(a) * side * b * 0.5, y + ny * sd * b - Math.sin(a) * b * 0.5, b >= bl - 1 && t % 3 === 0 ? 'E' : '8');
        }
      }
    }
    // long blades curving out from the foot
    for (const sd of [-1, 1]) for (let t = 0; t < 26; t++) px(15 + sd * (t * 0.5 + t * t * 0.012), h - 1 - t * 1.5 + t * t * 0.035, t > 20 ? 'H' : '1');
    SUSUKI.push({ cv: c, x: i < 5 ? -10 + i * 11 + Math.round(hsh(i, 502) * 6) : 250 + (i - 5) * 13 + Math.round(hsh(i, 502) * 6), h });
  }
  return SUSUKI;
}


/* ---------- STAGE 3: the karakuri mochi mill (こあ2 2026-12-12「カラクリの歯車みたいなのがもちつきを動かしてる」) ----------
   High on the workshop's right wall: a big wooden drive gear, fed by a belt from above, turns a small gear on the axle of a
   snail-shaped cam. The cam lifts the follower arm of a vertical kine in its guide frame (rest, rise, hold) and lets it fall
   into the usu: ぺったん, a puff of rice flour. While the kine is up, a karakuri doll beside the usu reaches in and turns
   the mochi. One strike every 75 frames (12 per 900-frame cycle, so the NEOGEO bake loops). */
const MILL = { cx: 276, cy: 34, g1x: 297, g1y: 23, T1: 16, R1: 15, T2: 8, R2: 7, P: 75, rod: 252, usuX: 240, usuW: 26, usuY: 70 };
// the kine's lift over one strike: rest after the blow, rise, hold high while the doll turns the mochi, then drop
function liftAt(p) { return p < 0.1 ? 0 : p < 0.48 ? 10 * (1 - Math.cos((p - 0.1) / 0.38 * Math.PI)) / 2 : 10; }
// a wooden wheel seen face on, rotated by a (radians): pixel by pixel from its outline function, lit from the upper left
function wheel(R, outline, a, holes, pal) {   // pal: [lit, body, shade] (holes are recessed, in the shade's dark)
  pal = pal || ['c', 'd', 'e'];
  const S = Math.ceil(R + 4) * 2 + 1, c = canvas(S, S), o = (S - 1) / 2, pxl = plotter(c), inside = [], hole = [];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x - o, dy = y - o, rho = Math.hypot(dx, dy), phi = Math.atan2(dy, dx), u = wrap(phi - a, TAU);
    inside.push(rho <= outline(u)); hole.push(!!(holes && holes(rho, u)));
  }
  const at = (x, y) => x >= 0 && y >= 0 && x < S && y < S && inside[y * S + x];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if (!at(x, y)) continue;
    const dx = x - o, dy = y - o, rho = Math.hypot(dx, dy), edge = !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
    const lit = -(dx + dy) / Math.max(1, rho) / 1.414;   // +1 toward the upper left
    let k = edge ? '1' : rho <= 2 ? (rho < 1 ? '1' : 'F') : lit > 0.45 ? pal[0] : lit < -0.45 ? pal[2] : pal[1];
    if (!edge && !at(x - 1, y - 1) && k !== '1') k = pal[0];   // a rim of light on the edges facing the lantern
    if (!edge && hole[y * S + x]) { const hu = !hole[(y - 1) * S + x], hl = !hole[y * S + x - 1]; k = hu || hl ? '1' : 'f'; }   // the recess, its shadowed top and left lip
    pxl(x, y, k);
  }
  return c;
}
const GEARC = new Map();
function gear(R, T, a, spokes) {   // cached per quantized angle within one tooth
  const step = TAU / T / 12, q = Math.round(wrap(a, TAU / T) / step) % 12, key = R + ':' + T + ':' + q;
  let c = GEARC.get(key);
  if (!c) {
    c = wheel(R, u => R + (wrap(u * T / TAU, 1) > 0.5 ? 2 : 0), q * step,
      spokes ? (rho, u) => rho > 4.5 && rho < R - 3.5 && Math.abs(wrap(u * spokes / TAU + 0.5, 1) - 0.5) * TAU / spokes * rho > 1.6 : null);
    GEARC.set(key, c);
  }
  return c;
}
const CAMC = [];
function cam(i) {   // the snail cam, one picture per frame of the strike (its top edge is the kine's lift)
  if (!CAMC[i]) {
    const a = -i / MILL.P * TAU;   // turns counter-clockwise: the radius under the follower grows, then drops away
    CAMC[i] = wheel(15, u => 4 + liftAt(wrap(0.75 - u / TAU, 1)), a - Math.PI / 2, null, ['9', '2', '1']);   // an iron cam
  }
  return CAMC[i];
}
function millState(f) { const t = wrap(f, MILL.P), p = t / MILL.P; return { t, p, lift: Math.round(liftAt(p)) }; }
function mill(g, f) {
  g.globalAlpha = 1;
  const M = MILL, { t, p, lift } = millState(f), a2 = -t / M.P * TAU, a1 = -a2 * M.T2 / M.T1 + TAU / M.T1 / 2;
  const P = (x, y, w, h, k) => { g.fillStyle = PAL[k]; g.fillRect(x, y, w, h); };
  // the guide frame: two posts and crossbars on the wall, the usu's stand at the foot
  P(M.rod - 9, 4, 3, 92, '1'); P(M.rod - 8, 4, 1, 92, 'e'); P(M.rod + 9, 4, 3, 92, '1'); P(M.rod + 10, 4, 1, 92, 'e');
  for (const y of [6, 42]) { P(M.rod - 9, y, 21, 3, '1'); P(M.rod - 8, y + 1, 19, 1, 'd'); }
  // the drive belt from the line shaft above, its stitches running
  for (const bx of [M.g1x - 4, M.g1x + 3]) { P(bx, 0, 2, M.g1y, '1'); for (let y = wrap((bx < M.g1x ? 1 : -1) * f * 0.6, 6); y < M.g1y; y += 6) P(bx, Math.round(y), 2, 2, 'F'); }
  // gears: the big drive gear meshing the cam's small gear; the cam turns behind the small gear
  const G1 = gear(M.R1, M.T1, a1, 5); g.drawImage(G1, M.g1x - (G1.width - 1) / 2, M.g1y - (G1.height - 1) / 2);
  const C = cam(t); g.drawImage(C, M.cx - (C.width - 1) / 2, M.cy - (C.height - 1) / 2);
  const G2 = gear(M.R2, M.T2, a2, 0); g.drawImage(G2, M.cx - (G2.width - 1) / 2, M.cy - (G2.height - 1) / 2);
  // the kine: follower arm riding the cam, the rod through the guides, the barrel head
  const ay = M.cy - 4 - lift - 1, hy = ay + 29;   // arm y, head top (at rest the head sits on the mochi)
  P(M.rod - 1, ay - 12, 4, 42, '1'); P(M.rod, ay - 12, 2, 42, 'd'); P(M.rod, ay - 12, 1, 42, 'c');
  P(M.rod, ay - 1, M.cx - M.rod + 3, 3, '1'); P(M.rod + 1, ay, M.cx - M.rod + 1, 1, 'd'); P(M.cx + 1, ay - 2, 3, 5, '1'); P(M.cx + 2, ay - 1, 1, 3, 'F');   // arm and roller
  P(M.rod - 6, hy, 14, 9, '1'); P(M.rod - 5, hy + 1, 12, 7, 'd'); P(M.rod - 5, hy + 1, 12, 2, 'c'); P(M.rod - 5, hy + 6, 12, 1, 'e'); P(M.rod - 6, hy + 3, 14, 1, '1');   // head with an iron band
  // the usu: a squat wooden mortar on its stand, the mochi inside squashed by the blow
  const ux = M.usuX, uw = M.usuW, uy = M.usuY;
  for (let y = 0; y < 22; y++) { const ins = y < 3 ? 0 : Math.round(Math.sin((y - 3) / 19 * Math.PI) * -2 + (y > 15 ? (y - 15) * 0.6 : 0)); P(ux + ins, uy + y, uw - ins * 2, 1, y === 0 ? '1' : y < 3 ? 'c' : 'd'); P(ux + ins, uy + y, 1, 1, '1'); P(ux + uw - ins - 1, uy + y, 1, 1, '1'); if (y > 2) { P(ux + ins + 1, uy + y, 2, 1, 'c'); P(ux + uw - ins - 4, uy + y, 3, 1, 'e'); } }
  P(ux + 3, uy + 9, uw - 6, 1, 'e'); P(ux + 3, uy + 15, uw - 6, 1, 'e');   // the hoops
  const sq = t < 6 ? 2 - Math.floor(t / 3) : 0, mw = 14 + sq * 2, mh = 4 - sq;   // the mochi, flattened by the blow
  P(ux + (uw - mw) / 2, uy - mh + 1, mw, mh, 'D'); P(ux + (uw - mw) / 2 + 1, uy - mh + 1, mw - 4, 1, '7'); P(ux + (uw - mw) / 2, uy, mw, 1, 'E');
  if (p > 0.6 && p < 0.86) { const b = Math.round(Math.sin((p - 0.6) / 0.26 * Math.PI)); P(ux + 6, uy - 4 - b, 8, 1, 'D'); }   // turned over by the doll
  // a puff of rice flour after the blow
  if (t < 18) { g.globalAlpha = 0.7 * (1 - t / 18); for (let i = 0; i < 8; i++) { const an = Math.PI + i / 7 * Math.PI, d = 3 + t * 0.7; P(Math.round(ux + uw / 2 + Math.cos(an) * d * 1.4), Math.round(uy - 2 + Math.sin(an) * d * 0.6), 1 + (i & 1), 1, 'D'); } g.globalAlpha = 1; }
  // the karakuri doll: kneels left of the usu, reaches in while the kine is held high
  const dx = ux - 15, dy = 74, reach = p > 0.56 && p < 0.9, bow = reach ? 1 : 0;
  P(dx + 1, dy + 14, 13, 8, '1'); P(dx + 2, dy + 14, 11, 7, 'r');                     // kneeling skirt
  P(dx + 2, dy + 6 + bow, 10, 9, '1'); P(dx + 3, dy + 7 + bow, 8, 7, 'q'); P(dx + 3, dy + 7 + bow, 2, 7, 'r'); P(dx + 3, dy + 11 + bow, 8, 2, 'm');   // kimono, obi
  P(dx + 3, dy + bow, 8, 7, '1'); P(dx + 4, dy + 2 + bow, 6, 4, 'a'); P(dx + 4, dy - 2 + bow, 6, 3, '1'); P(dx + 6, dy - 4 + bow, 3, 2, '1');   // head, hair, bun
  P(dx + 5, dy + 3 + bow, 1, 1, '1'); P(dx + 8, dy + 3 + bow, 1, 1, '1'); P(dx + 4, dy + 4 + bow, 1, 1, 's'); P(dx + 9, dy + 4 + bow, 1, 1, 's'); P(dx + 4, dy + bow, 1, 1, 'q');
  if (reach) { const k = Math.round(Math.sin((p - 0.56) / 0.34 * Math.PI * 3)); for (let i = 0; i < 6; i++) P(dx + 11 + i, dy + 8 - Math.round(i * 0.9) + bow, 2, 2, i === 5 ? 'a' : 'q'); P(dx + 17, dy + 2 + k, 2, 2, 'a'); }
  else { P(dx + 11, dy + 8 + bow, 2, 6, 'q'); P(dx + 11, dy + 13 + bow, 2, 2, 'a'); }
}

/* ---------- STAGE 4: the sunset's clouds waver (こあ2 2026-12-12「夕陽：雲がゆらめく感じ」) ----------
   The streaks of cloud across the sun and the banks of smoke in the sky are drawn live, behind the mountains, the town
   and the keep (game.js puts those on their own canvas, castleMid): the streaks ripple in thickness and height along
   their length, the smoke puffs bob, sway and swell. Periods divide 900. */
let CASTLE_MID = null, CLOUDS = null;
// one cloud bank: a row of overlapping domes on a flat base, a few wisps trailing off; shaded by height in the bank
// (top: dusk violet, middle: deep red, base: lit orange where it faces the low sun), dithered between the bands
function cloudBank(w, h, seed, pal, up, sx) {
  // up: lit from above (the moonlit night clouds of GAME OVER) instead of from the sun below; sx: -1 lights from the left
  sx = sx || 1; const ly = up ? -1 : 1;
  // the silhouette: a flat base and a heaped, cauliflower top (round domes riding on a hump that is highest in the
  // middle); then one light over the whole bank from the sun low on the horizon (down and to the right): a burning rim
  // along the base and the sunward slopes, a red body, the tops sinking into the dusk, a soft crease under each dome
  const c = canvas(w, h + 5), px = plotter(c), base = h, top = new Float32Array(w).fill(base + 1), owner = new Int16Array(w).fill(-1);
  const env = x => Math.pow(Math.max(0, Math.sin(Math.PI * x / w)), 0.7), D = [];
  for (let x = 3 + hsh(seed, 1) * 4; x < w - 2; x += 5 + hsh(seed, x | 0) * 6) {
    const e = env(x), r = 2.5 + e * (h * 0.34) * (0.7 + hsh(seed, (x | 0) + 7) * 0.6);
    D.push([x, base - 1 - e * h * 0.42 * (0.6 + hsh(seed, (x | 0) + 3) * 0.5), r]);
  }
  const nTop = D.length;
  for (let x = 5 + hsh(seed, 9) * 5; x < w - 5; x += 7 + hsh(seed, (x | 0) + 40) * 6) { const r = 3 + env(x) * h * 0.18; D.push([x, base - r * 0.55, r]); }   // rolls along the base
  D.forEach(([cx, cy, r], i) => { if (i >= nTop) return; for (let x = Math.ceil(cx - r); x <= cx + r; x++) { if (x < 0 || x >= w) continue; const t = cy - Math.sqrt(Math.max(0, r * r - (x - cx) ** 2)); if (t < top[x]) { top[x] = t; owner[x] = i; } } });
  for (let x = 0; x < w; x++) { if (top[x] > base) top[x] = base - 1; top[x] = Math.round(top[x]); }
  const bot = new Int16Array(w).fill(base - 1);   // the underside: rolls bulging down a pixel or two below the base line
  for (const [cx, cy, r] of D.slice(nTop)) for (let x = Math.ceil(cx - r); x <= cx + r; x++) if (x >= 0 && x < w) bot[x] = Math.max(bot[x], Math.round(base - 1 + Math.sqrt(Math.max(0, r * r - (x - cx) ** 2)) / r * 2));
  for (let x = 0; x < w; x++) if (Math.min(x, w - 1 - x) < 4) bot[x] = Math.min(bot[x], base - 1);
  const inS = (x, y) => x >= 0 && x < w && y <= bot[x] && y >= top[x];
  const B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  for (let x = 0; x < w; x++) for (let y = top[x]; y <= bot[x]; y++) {
    let dl = 0; while (dl < 7 && inS(Math.round(x + (dl + 1) * 0.6 * sx), y + (dl + 1) * ly)) dl++;   // room toward the sun
    const du = up ? bot[x] - y : y - top[x], d = B[y & 3][x & 3] / 16;
    let col = pal[1];
    if (du === 0 || (du === 1 && d < 0.4)) col = col === pal[2] ? pal[1] : pal[0];   // the tops sink into the dusk
    if (up) { if (dl === 0 || (dl === 1 && d < 0.5)) col = pal[3]; else if (dl <= 3) col = pal[2]; else if (dl <= 5 && d < (6 - dl) / 4) col = pal[2]; }   // moonlight: a wider lit cap
    else if (dl === 0) col = pal[3]; else if (dl <= 2) col = pal[2]; else if (dl === 3 && d < 0.5) col = pal[2]; 
    px(x, y, col);
  }
  for (let i = 0; i < 2; i++) { const wx = Math.round(hsh(seed, 200 + i) * w * 0.6), wl = 10 + Math.round(hsh(seed, 210 + i) * 22); for (let x = wx; x < Math.min(w, wx + wl); x++) if ((x - wx) % 9 !== 8) px(x, base + 2 - i, x === wx || x === wx + wl - 1 ? pal[1] : pal[2]); }   // thin streaks trailing under it
  return c;
}
function castleClouds() {
  if (CLOUDS) return CLOUDS;
  // high and far: dusky; low and near the sun: red, their bases burning orange
  const P_HI = ['I', 'H', 'v', 'r'], P_MID = ['H', 'v', 'r', 'q'], P_LO = ['v', 'r', 'q', 'o'];
  CLOUDS = [[18, 104, 18, P_HI, 22], [160, 128, 20, P_HI, 30], [64, 120, 22, P_MID, 58], [240, 100, 20, P_MID, 80], [112, 150, 24, P_LO, 90], [-34, 96, 20, P_LO, 112]]
    .map(([x, w, h, pal, y], i) => ({ cv: cloudBank(w, h, 31 + i * 17, pal), x, y: y - h, ph: i * 1.9 }));
  return CLOUDS;
}
// GAME OVER's night clouds (こあ2 2026-12-13「ゲームオーバー時の雲もこういう雲に」): the same banks, lit from above,
// cached per shape; drawn a row at a time with the same pixel waver as the sunset's
const NIGHTC = new Map();
function nightCloud(w, h, seed, pal, sx) {
  // a big bank heaped from smaller ones (one bank this tall would read as a smooth hill): two dim ones behind, two
  // moonlit ones in front lower down, each with its own lit cap, so the heap shows its puffs; mirrored for sx < 0
  const key = [w, h, seed, pal.join(''), sx].join(); let c = NIGHTC.get(key); if (c) return c;
  c = canvas(w, h); const g = c.getContext('2d'), back = [pal[0], pal[0], pal[1], pal[2]];
  [[0.34, 0, 0.6, 0.5, back], [0, 0.16, 0.56, 0.42, back], [0.14, 0.4, 0.64, 0.46, pal], [0.52, 0.48, 0.48, 0.4, pal]].forEach(([fx, fy, fw, fh, p], i) => {
    if (i === 2) {   // a dark solid foot behind the front banks, so whatever rises behind the heap stays hidden; its ends taper, its bottom frays
      const x0 = Math.round(w * 0.2), y0 = Math.round(h * 0.62), B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
      g.fillStyle = PAL[pal[0]];
      for (let x = x0; x < w; x++) { const e = Math.min(1, (x - x0) / 14), yb = Math.round(y0 + (h - 4 - y0) * Math.sqrt(e)), xx = sx < 0 ? w - 1 - x : x; g.fillRect(xx, y0 + Math.round((1 - e) * 8), 1, yb - y0 - Math.round((1 - e) * 8)); for (let k = 0; k < 3; k++) if (B[(yb + k) & 3][x & 3] < 12 - k * 4) g.fillRect(xx, yb + k, 1, 1); }
    }
    const bw = Math.round(w * fw), bh = Math.round(h * fh), b = cloudBank(bw, bh, seed + i * 13, p, true, sx);
    g.drawImage(b, sx < 0 ? w - Math.round(w * fx) - bw : Math.round(w * fx), Math.round(h * fy));
  });
  NIGHTC.set(key, c); return c;
}
function cloudRows(g, cv, bx, by, f, ph) {
  g.globalAlpha = 1;
  const h = cv.height, w = cv.width, wv = y => Math.round(Math.sin(y / 3.1 + f * TAU / 180 + ph) * 0.9 + Math.sin(y / 1.7 - f * TAU / 100 + ph) * 0.45);
  for (let y = 0; y < h;) { const dx = wv(y); let y1 = y + 1; while (y1 < h && y1 - y < 3 && wv(y1) === dx) y1++; g.drawImage(cv, 0, y, w, y1 - y, Math.round(bx) + dx, Math.round(by) + y, w, y1 - y); y = y1; }
}
const DISCC = new Map();
function discCv(r, k) { const key = r + k; let c = DISCC.get(key); if (!c) { c = canvas(r * 2 + 1, r * 2 + 1); const pp = plotter(c); for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); for (let x = -w; x <= w; x++) pp(r + x, r + y, k); } DISCC.set(key, c); } return c; }
function castleSky(g, f) {
  g.globalAlpha = 1;
  // cloud banks (こあ2 2026-12-13「空の煙の雲がただの円の塊にしか見えないのでもっと雲っぽく」): lumpy tops, flat bases,
  // lit from below by the sun on the horizon, the far ones dusky; drawn a row at a time, each row wavering a pixel
  for (const c of castleClouds()) {
    const bx = c.x + Math.round(Math.sin(f * TAU / 900 + c.ph) * 3), by = c.y + Math.round(Math.sin(f * TAU / 450 + c.ph * 2) * 1);
    let y = 0; const h = c.cv.height, w = c.cv.width;
    while (y < h) {
      const dx = Math.round(Math.sin(y / 3.1 + f * TAU / 180 + c.ph) * 0.9 + Math.sin(y / 1.7 - f * TAU / 100 + c.ph) * 0.45); let y1 = y + 1;
      while (y1 < h && y1 - y < 3 && Math.round(Math.sin(y1 / 3.1 + f * TAU / 180 + c.ph) * 0.9 + Math.sin(y1 / 1.7 - f * TAU / 100 + c.ph) * 0.45) === dx) y1++;
      for (const ox of [0, -W, W]) { const xx = bx + dx + ox; if (xx < W && xx + w > 0) g.drawImage(c.cv, 0, y, w, y1 - y, xx, by + y, w, y1 - y); }
      y = y1;
    }
  }
  // the streaks across the sun: each column's height and thickness ripple, and the ends fray
  [[122, 2], [134, 3], [148, 3]].forEach(([y0, h0], i) => {
    g.fillStyle = PAL.r;
    for (let x = 150; x < 282; x++) {
      const e = Math.min(x - 150, 281 - x), yc = y0 + Math.sin(x / 17 + f * TAU / 300 + i * 1.7) * 1.4 + Math.sin(x / 7 - f * TAU / 150 + i) * 0.5;
      let h = h0 + Math.round(Math.sin(x / 11 + f * TAU / 225 + i * 2.1) * 0.9); if (e < 10) h = Math.min(h, Math.floor(e / 4) + (((x + (f >> 3)) & 3) ? 1 : 0));
      if (h > 0) g.fillRect(x, Math.round(yc), 1, h);
    }
  });
  if (CASTLE_MID) g.drawImage(CASTLE_MID, 0, 0);
}

/* ---------- STAGE 5: the Earth turns, and far away the moon rabbits hop (こあ2 2026-12-12「5面も何かアニメーション」) ----------
   No wind on the moon. The Earth overhead spins once every 900 frames: its land and its clouds (a little faster) slide
   across the day side and round the limb, and on the night side the cities glow. Now and then a moon rabbit bounds
   slowly across the grey hills in long, low-gravity hops, kicking up dust that hangs and settles. */
const EARTH = { x: 58, y: 44, r: 22 };
let EARTH_TEX = null, EARTH_CV = null, EARTH_Q = -1;
function earthTex() {
  if (EARTH_TEX) return EARTH_TEX;
  const TW = 144, TH = 48, land = [], cloud = [];
  const n2 = (x, y, s, k) => {   // smooth value noise, wrapping in x
    const gx = TW / s, x0 = Math.floor(x / s), y0 = Math.floor(y / s), fx = x / s - x0, fy = y / s - y0, sm = t => t * t * (3 - 2 * t);
    const v = (i, j) => hsh(((i % gx) + gx) % gx + j * 97, k);
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * sm(fx), b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * sm(fx);
    return a + (b - a) * sm(fy);
  };
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    land.push(n2(x, y, 24, 1) * 0.65 + n2(x, y, 8, 2) * 0.35);
    cloud.push(n2(x, y * 2.2, 18, 3) * 0.6 + n2(x, y * 2.2, 6, 4) * 0.4);
  }
  return (EARTH_TEX = { TW, TH, land, cloud });
}
function earth(g, f) {
  const q = Math.floor(wrap(f, 900) / 3);   // a new picture every 3 frames
  if (q !== EARTH_Q || !EARTH_CV) {
    EARTH_Q = q;
    const E = EARTH, T = earthTex(), R = E.r + 2, S = R * 2 + 1, c = EARTH_CV || (EARTH_CV = canvas(S, S)), cx = c.getContext('2d');
    cx.clearRect(0, 0, S, S);
    const rot = q * 3 / 900 * T.TW, crot = q * 3 / 900 * T.TW * 1.35, px = plotter(c);
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const d2 = x * x + y * y; if (d2 > R * R) continue;
      if (d2 > E.r * E.r) { px(R + x, R + y, 'A'); continue; }   // the thin blue air at the limb
      const z = Math.sqrt(E.r * E.r - d2), lon = Math.atan2(x, z), lat = Math.asin(y / E.r);
      const u = Math.floor(wrap(lon / TAU * T.TW + rot, T.TW)), v = Math.max(0, Math.min(T.TH - 1, Math.floor((lat / Math.PI + 0.5) * T.TH)));
      const uc = Math.floor(wrap(lon / TAU * T.TW + crot, T.TW)), L = T.land[v * T.TW + u], C = T.cloud[v * T.TW + uc];
      const night = (x - 14) * (x - 14) + y * y < 18 * 18, deep = (x - 14) * (x - 14) + y * y < 15 * 15, ice = Math.abs(lat) > 1.15;
      let k = ice ? 'D' : L > 0.58 ? (L > 0.68 ? 'h' : 'i') : 'z';
      if (!ice && C > 0.62) k = C > 0.7 ? 'D' : 'E';
      if (night) k = deep ? (L > 0.62 && C < 0.6 && hsh(u * 7 + v, 11) < 0.1 ? 'F' : '2') : (k === 'D' || k === 'E' ? '9' : 'A');   // city lights in the dark
      px(R + x, R + y, k);
    }
  }
  g.globalAlpha = 1; g.drawImage(EARTH_CV, EARTH.x - EARTH.r - 2, EARTH.y - EARTH.r - 2);
}
function hoppers(g, f) {
  const t = wrap(f, 900); if (t > 540) return;   // one crossing every 15 s, about 9 s long
  const n = Math.floor(f / 900), dir = n % 2 ? -1 : 1, hop = 90, k = t % hop, i = Math.floor(t / hop);
  const x = Math.round(dir > 0 ? -10 + t * 0.62 : 330 - t * 0.62), hill = Math.round(22 + Math.sin(x * Math.PI / 80) * 6 + Math.sin(x * Math.PI / 32 + 1) * 3);
  const base = H - hill - 1, y = Math.round(base - Math.sin(k / hop * Math.PI) * 16), air = k > 4 && k < hop - 4;
  const P = (xx, yy, w, h, c) => { g.fillStyle = PAL[c]; g.fillRect(xx, yy, w, h); };
  g.globalAlpha = 0.9;
  // a little white rabbit seen side on: ears back while it floats, tucked when it lands
  const fx = v => x + v * dir;
  P(Math.min(fx(0), fx(4)), y - 4, 5, 3, 'D'); P(Math.min(fx(3), fx(5)), y - 6, 3, 3, 'D'); P(fx(4), y - 5, 1, 1, '1');
  if (air) { P(Math.min(fx(1), fx(3)), y - 8, 3, 1, 'D'); P(Math.min(fx(-1), fx(1)), y - 1, 2, 1, 'E'); P(Math.min(fx(4), fx(6)), y - 1, 2, 1, 'E'); }
  else { P(fx(3), y - 9, 1, 3, 'D'); P(fx(4), y - 9, 1, 3, 'E'); P(Math.min(fx(0), fx(4)), y - 1, 5, 1, 'E'); }
  P(fx(-1), y - 4, 1, 1, '7');   // the tail
  // dust from each landing hangs a long time in the low gravity
  for (let j = Math.max(0, i - 1); j <= i; j++) {
    const lt = t - j * hop; if (lt < 0 || lt > 70) continue;
    const lx = Math.round(dir > 0 ? -10 + j * hop * 0.62 : 330 - j * hop * 0.62), lh = Math.round(22 + Math.sin(lx * Math.PI / 80) * 6 + Math.sin(lx * Math.PI / 32 + 1) * 3);
    g.globalAlpha = 0.5 * (1 - lt / 70);
    for (let s = -3; s <= 3; s++) if (s) P(lx + Math.round(s * (1 + lt * 0.12)), H - lh - 1 - Math.round(Math.sin(Math.min(1, lt / 60) * Math.PI) * (4 - Math.abs(s)) * 1.2), 1, 1, '8');
  }
  g.globalAlpha = 1;
}

window.MochiScenery = {
  wind, bamboo, gustLeaves, lanterns, lanternAt, streamer, mill, castleSky, earth, hoppers, nightCloud, cloudRows,
  setCastleMid(c) { CASTLE_MID = c; },
  sakura(g, f) { g.globalAlpha = 1; const k = 1.2 * wind(f, 280, 0.4) + 0.6 * Math.sin(f / 23); bendX(g, sakura(), W - 84, 0, k); },
  susuki(g, f) { g.globalAlpha = 1; for (const s of susuki()) bendY(g, s.cv, s.x, H - 14 - s.h, 3.5 * wind(f, s.x + 12, 0.5)); },
};
})();
