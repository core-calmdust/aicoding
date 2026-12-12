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
const LANTERNS = [[40, 20], [150, 30], [270, 22], [96, 120], [230, 118]];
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

window.MochiScenery = {
  wind, bamboo, gustLeaves, lanterns, lanternAt, streamer,
  sakura(g, f) { g.globalAlpha = 1; const k = 1.2 * wind(f, 280, 0.4) + 0.6 * Math.sin(f / 23); bendX(g, sakura(), W - 84, 0, k); },
  susuki(g, f) { g.globalAlpha = 1; for (const s of susuki()) bendY(g, s.cv, s.x, H - 14 - s.h, 3.5 * wind(f, s.x + 12, 0.5)); },
};
})();
