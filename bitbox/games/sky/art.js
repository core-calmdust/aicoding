/* SKY PINBALL (スカイ・ピンボール) — the palette, the drawing helpers and the camera. claude/bitbox-sky-spec.md §5.
   A 640×480 board (こあ 2026-12-15「解像度は異例の640x480」), so the pictures carry the detail of a late-80s
   high-resolution board: its own palette of the sky (SP below; the lamp colours sit on the hall's bright colours, so the
   hall's glow lights them), flat cel shading lit from the upper left, a dark 1-dot outline round every figure, nothing
   anti-aliased. Every picture is drawn once with canvas paths and then snapped to the palette (finish), so it reads as
   hand-placed dots however it was drawn.
   The camera (V, proj): a fixed perspective from behind the flippers, as a player stands at a real table: the near end
   of the table fills the bottom of the screen, the far end is two thirds as wide, and what stands up (posts, the bumpers,
   the ramp, the windmill, the airship) rises toward the top of the screen with its height. */
(function () {
'use strict';
const cv = BB.cv;

/* ---------------- the palette (the sky, the island, the paint and the lamps) ---------------- */
const SP = {
  ink: '#120e22', ink2: '#251d3e', ink3: '#3a3058',
  // the cloud sea below and the sky
  sea0: '#2c56b8', sea1: '#3f72d4', sea2: '#5e92ea', sea3: '#8ab6f6', sea4: '#b8d6ff',
  cl0: '#7c98d6', cl1: '#a8bfec', cl2: '#d2e2ff', cl3: '#eef5ff', white: '#ffffff',
  // grass, earth and rock (the island)
  gr0: '#173a2a', gr1: '#24603a', gr2: '#3a8a40', gr3: '#62b44a', gr4: '#a2dc62', gr5: '#d4f08a',
  rk0: '#241826', rk1: '#3e2830', rk2: '#5e3c38', rk3: '#86583e', rk4: '#b4824e', rk5: '#dcb070',
  // wood, stone, metal
  wd0: '#2e1a14', wd1: '#4e2c1a', wd2: '#7a4624', wd3: '#a86a32', wd4: '#d69a52', wd5: '#f2c682',
  st0: '#262838', st1: '#3e4258', st2: '#60667e', st3: '#8c92aa', st4: '#bcc2d6', st5: '#e4e8f2',
  mt0: '#2a2e44', mt1: '#525a78', mt2: '#8a94b4', mt3: '#c4cce4', mt4: '#eef2ff',
  // paint and plastics
  cream: '#f8ecc6', cream2: '#e2cc94', cream3: '#b89c66',
  red0: '#6a1428', red1: '#a8202e', red2: '#d8343c', red3: '#ff6a5a',
  or0: '#7a3216', or1: '#c25a1e', or2: '#f08a2a', or3: '#ffb658',
  ye0: '#8a6418', ye1: '#d8a42a', ye2: '#ffd23f', ye3: '#fff27a', ye4: '#fffbd0',
  te0: '#0c3a4a', te1: '#14646e', te2: '#249c9a', te3: '#4ed0c0',
  bl0: '#101e4c', bl1: '#1c3680', bl2: '#2e58b8', bl3: '#5a86e0',
  pu0: '#1e1238', pu1: '#3a2268', pu2: '#5e3a98', pu3: '#8a5ccc', pu4: '#b994f0',
  pk0: '#7a1a52', pk1: '#c83a7c', pk2: '#ff7aa8', pk3: '#ffb3c7',
  cy0: '#0e5a7a', cy1: '#1a8fb8', cy2: '#2ec4e6', cy3: '#7ee8ff', cy4: '#d0faff',
  mn1: '#2e9e78', mn2: '#45d6a0', mn3: '#a6ffd8',
  // sunset and night
  ss1: '#ff7a4e', ss2: '#ff9e6a', ss3: '#ffcf9e', ni0: '#0a0e2a', ni1: '#141c48', ni2: '#22306a',
  // people
  sk0: '#a8604e', sk1: '#e8a684', sk2: '#ffd6b6', hr0: '#3c1e14', hr1: '#6a3420', hr2: '#9a5430',
};
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const pack = c => (255 << 24 | (Math.max(0, Math.min(255, c[2] | 0)) << 16) | (Math.max(0, Math.min(255, c[1] | 0)) << 8) | Math.max(0, Math.min(255, c[0] | 0))) >>> 0;
const P = {}; for (const k in SP) P[k] = hex(SP[k]);
const ALL = Object.values(SP);
const rndOf = seed => { let s = (seed >>> 0) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

/* ---------------- dots from paths ---------------- */
// every pixel to the nearest colour of the list, alpha cut hard, then (ow) a dark outline round what is there
function finish(c, pal, ol, ow, cut) {
  const w = c.width, h = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, w, h), d = im.data;
  const cols = (pal || ALL).map(hex), cache = new Map(), A = cut == null ? 128 : cut;
  const out = new Uint32Array(w * h);
  for (let i = 0, n = w * h; i < n; i++) {
    const a = d[i * 4 + 3]; if (a < A) continue;
    let r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2];
    if (a < 255) { r = r * 255 / a; gg = gg * 255 / a; b = b * 255 / a; }
    const key = (r >> 2) << 12 | (gg >> 2) << 6 | (b >> 2);
    let k = cache.get(key);
    if (k == null) { let best = 1e9; k = 0; for (let j = 0; j < cols.length; j++) { const q = cols[j], e = (q[0] - r) ** 2 * 0.3 + (q[1] - gg) ** 2 * 0.59 + (q[2] - b) ** 2 * 0.11; if (e < best) { best = e; k = j; } } cache.set(key, k); }
    out[i] = pack(cols[k]);
  }
  if (ow) {
    const o = pack(hex(ol || SP.ink)), src = out.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (src[i]) continue;
      if ((x > 0 && src[i - 1]) || (x < w - 1 && src[i + 1]) || (y > 0 && src[i - w]) || (y < h - 1 && src[i + w])) out[i] = o;
    }
  }
  return out;
}
function toCanvas(d, w, h) {
  const c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h);
  new Uint32Array(im.data.buffer).set(d); g.putImageData(im, 0, 0); return c;
}
// draw fn(g) on a w×h canvas and return it as dots: { c (canvas), w, h }
function bake(w, h, fn, o) {
  o = o || {};
  const c = cv(w, h), g = c.getContext('2d');
  fn(g);
  const d = finish(c, o.pal, o.ol, o.ow == null ? 1 : o.ow, o.cut);
  return toCanvas(d, w, h);
}

/* ---------------- drawing helpers (canvas paths) ---------------- */
const col = c => SP[c] || c;
const H = {
  fill(g, c) { g.fillStyle = col(c); g.fill(); },
  rect(g, x, y, w, h, c) { g.fillStyle = col(c); g.fillRect(x, y, w, h); },
  ell(g, x, y, rx, ry, c, rot) { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, Math.PI * 2); H.fill(g, c); },
  poly(g, pts, c) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); H.fill(g, c); },
  polyP(g, pts, c) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); H.fill(g, c); },
  line(g, pts, c, w) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.strokeStyle = col(c); g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); },
  lineP(g, pts, c, w) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.strokeStyle = col(c); g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); },
  curve(g, pts, c, w) {
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length - 2; i += 2) { const mx = (pts[i] + pts[i + 2]) / 2, my = (pts[i + 1] + pts[i + 3]) / 2; g.quadraticCurveTo(pts[i], pts[i + 1], mx, my); }
    g.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
    g.strokeStyle = col(c); g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
  },
  star(g, x, y, r, c, n, k, rot) { n = n || 5; k = k || 0.45; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (rot || 0) + i * Math.PI / n, rr = i & 1 ? r * k : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); H.fill(g, c); },
  // a puffy cloud: overlapping circles with a lit top-left and a shaded bottom
  cloud(g, x, y, w, h, c, lit, shade, seed) {
    const r = rndOf(seed || 7), n = Math.max(4, Math.round(w / h * 3));
    const blobs = [];
    for (let i = 0; i < n; i++) { const f = i / (n - 1), bx = x - w / 2 + w * f, rr = h * (0.42 + 0.34 * Math.sin(f * Math.PI)) * (0.85 + r() * 0.3); blobs.push([bx, y - rr * 0.35, rr]); }
    blobs.push([x, y + h * 0.12, h * 0.42]);
    if (shade) for (const [bx, by, rr] of blobs) H.ell(g, bx + 1, by + rr * 0.22, rr, rr * 0.92, shade);
    for (const [bx, by, rr] of blobs) H.ell(g, bx, by, rr, rr * 0.9, c);
    if (lit) for (const [bx, by, rr] of blobs) H.ell(g, bx - rr * 0.22, by - rr * 0.25, rr * 0.55, rr * 0.45, lit);
    g.fillStyle = col(c); g.fillRect(x - w / 2, y, w, h * 0.3);
  },
};

/* ---------------- the camera ---------------- */
// d = y + D0 (distance), s = F / d (dots a unit there), screen x = 320 + (x − XC)·s, screen y = HOR + (CH − z)·s
const V = { D0: 1600, F: 2089, CH: 863, HOR: -649, XC: 180 };
function proj(x, y, z) { const d = y + V.D0, s = V.F / d; return [320 + (x - V.XC) * s, V.HOR + (V.CH - (z || 0)) * s, s]; }
// the table point under a screen point on the playfield's plane (z = 0)
function unproj(sx, sy) { const d = V.F * V.CH / (sy - V.HOR), s = V.F / d; return [(sx - 320) / s + V.XC, d - V.D0]; }
const camAt = () => [V.XC, -V.D0, V.CH];

window.SkyArt = { SP, P, ALL, hex, pack, finish, toCanvas, bake, H, col, V, proj, unproj, camAt, rndOf };
})();
