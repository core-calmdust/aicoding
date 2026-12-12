// PETTANTAN! (Mega Drive): GAME OVER's banks of cloud, drawn as moonlit cumulus (tools/between.js cuts them into tiles).
//   node megadrive/mochi/tools/clouds.js  -> a preview, /tmp/cl/prev.ppm (3× size)
// Each bank is billows (circles with a wobbling edge) over a flat base. A pixel's light is the moon on its billow (from
// the upper left) and how far it is under the bank's (smoothed) top, so the tops are lit and the base sinks into the
// cloud's own shadow; the levels are the night's ramp '2' '3' '8' 'D' (all in P3), mixed by a 4×4 Bayer dither, and
// the base's last pixels dithered away.
const RAMP = ['2', '3', '8', 'D'];   // (the night's '1' shows as a dark magenta on the Mega Drive: the base stops at '2')
const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
function rnd(s) { return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
function vnoise(seed) {
  const h = (x, y) => { let n = (x * 374761393 + y * 668265263 + seed * 982451653) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  const v = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  return (x, y, oct = 3) => { let s = 0, amp = 0.5, f = 1, n = 0; for (let o = 0; o < oct; o++) { s += amp * v(x * f, y * f); n += amp; amp *= 0.5; f *= 2; } return s / n; };
}
// W × H bank; dir: which end tapers (1: right end tapers, -1: left)
function bank(W, H, seed, dir) {
  const r = rnd(seed), nz = vnoise(seed), out = Array.from({ length: H }, () => new Array(W).fill(null));
  const heads = []; let x = dir > 0 ? -10 : 8;
  while (x < W + 10) {
    const k = dir > 0 ? x / W : 1 - x / W;   // 0 at the full end, 1 at the tapering end
    const rr = (H * 0.42) * (1 - 0.45 * Math.max(0, k - 0.55) / 0.45) * (0.6 + r() * 0.65);
    const cy = H - 12 - rr * (0.55 + r() * 0.35) + (k > 0.8 ? (k - 0.8) * 30 : 0);
    heads.push({ cx: x, cy: Math.max(cy, rr + 3), r: rr, z: r() });
    // small heads on the shoulders
    for (let q = 0, nq = 1 + (r() * 2.2 | 0); q < nq; q++) heads.push({ cx: x + rr * (0.5 + r() * 0.4) * (r() < 0.5 ? -1 : 1), cy: Math.max(cy - rr * (0.4 + r() * 0.35), rr * 0.6 + 3), r: rr * (0.45 + r() * 0.2), z: r() + 1 });
    x += rr * (1.0 + r() * 0.5);
  }
  // the tapering end stays inside the picture (its cells end there: a cut would show as a straight edge)
  for (let i = heads.length - 1; i >= 0; i--) { const h = heads[i], room = dir > 0 ? W - 4 - h.cx : h.cx - 4;
    if (room < h.r * 1.25) { if (room < 4) heads.splice(i, 1); else h.r = room / 1.25; } }
  heads.sort((a, b) => a.z - b.z);   // back to front
  const big = heads.filter(h => h.z < 1), endX = dir > 0 ? Math.max(...big.map(h => h.cx)) : Math.min(...big.map(h => h.cx));   // (the body ends under the last billow: a round end)
  const L = [-0.45, -0.75, 0.5], Ln = Math.hypot(...L); L.forEach((v, i) => L[i] = v / Ln);
  const base = xx => H - 3 - 2.5 * nz(xx / 9, 5.5);
  const TOP = new Array(W).fill(null);
  for (let xx = 0; xx < W; xx++) for (let y = 0; y < H; y++) { const wob0 = (nz(xx / 11, y / 11, 2) - 0.5), wob1 = (nz(xx / 3, y / 3, 1) - 0.5) * 1.6;
    if (heads.some(h => Math.hypot(xx - h.cx, y - h.cy) < h.r * (1 + wob0 * 0.35) + wob1)) { TOP[xx] = y; break; } }
  // (smoothed, so a lower billow in front still reads as lit on top)
  for (let it = 0; it < 3; it++) for (let xx = 1; xx < W - 1; xx++) if (TOP[xx] != null && TOP[xx - 1] != null && TOP[xx + 1] != null) TOP[xx] = (TOP[xx - 1] + 2 * TOP[xx] + TOP[xx + 1]) / 4;
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
    let hit = null, s = 0, edge = 99;
    const wob0 = (nz(xx / 11, y / 11, 2) - 0.5), wob1 = (nz(xx / 3, y / 3, 1) - 0.5) * 1.6;   // the cauliflower edge
    for (const h of heads) {
      const dx = xx - h.cx, dy = y - h.cy, d = Math.hypot(dx, dy), rr = h.r * (1 + wob0 * 0.35) + wob1;
      if (d < rr) { hit = h; const nx = dx / rr, ny = dy / rr, nzz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        s = Math.max(0, (nx * L[0] + ny * L[1] + nzz * L[2] + 0.25) / 1.25); edge = rr - d; }
    }
    const by = base(xx);
    let body = false;
    if (!hit && y > by - 14 && y < by && (dir > 0 ? xx <= endX : xx >= endX)) {   // the body under the heads: between neighbouring heads
      const top = Math.min(...heads.map(h => Math.abs(xx - h.cx) < h.r * 1.1 ? h.cy : 1e9));
      if (y >= top) body = true;
    }
    if (!hit && !body) continue;
    if (y >= by) continue;
    // shade: lambert + texture, the lower part in the cloud's own shadow
    let v = 0.06 + 0.38 * (hit ? s : 0.3) + 0.56 * Math.exp(-Math.max(0, y - (TOP[xx] ?? y)) / 13) * (hit ? 0.6 + 0.4 * s : 0.6);
    const low = Math.max(0, (y - (by - 16)) / 16);
    v += (nz(xx / 6, y / 6, 2) - 0.5) * 0.22 * (1 - low);
    v -= low * 0.36;   // the underside
    if (hit && edge < 1.6 && heads.indexOf(hit) > 0) {   // a billow's rim over the one behind it: a crevice on the shadow side, light on the lit
      v += s > 0.6 ? 0.12 : -0.24;
    }
    v = Math.max(0, Math.min(0.999, v));
    const f = v * (RAMP.length - 1), i = Math.floor(f), t = (B4[y & 3][xx & 3] + 0.5) / 16;
    let li = Math.min(RAMP.length - 1, i + (f - i > t ? 1 : 0));
    // the bottom fringe: dithered away
    if (y > by - 6 && (B4[y & 3][xx & 3] + 0.5) / 16 < (y - (by - 6)) / 6) continue;   // (dissolving: more holes lower down)
    out[y][xx] = RAMP[li];
  }
  return out;
}
module.exports = { bank };

if (require.main === module) {
  const fs = require('fs');
  const COL = { '2': [52, 52, 87], '3': [87, 87, 116], '8': [144, 144, 172], 'D': [255, 255, 206] };   // (as the Mega Drive shows them)
  const W = 232, banks = [bank(W, 48, 11, 1), bank(W, 48, 23, -1), bank(W, 56, 37, 1)];
  const HH = 48 + 48 + 56 + 24, S = 3, buf = new Uint8Array(W * S * HH * S * 4);
  let oy = 0; for (const b of banks) { for (let y = 0; y < b.length; y++) for (let x = 0; x < W; x++) { const c = b[y][x] ? COL[b[y][x]] : [0x10, 0x0c, 0x1c];
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const o = (((oy + y) * S + j) * W * S + x * S + i) * 4; buf[o] = c[0]; buf[o + 1] = c[1]; buf[o + 2] = c[2]; buf[o + 3] = 255; } }
    oy += b.length + 8; }
  const hdr=Buffer.from(`P6 ${W*S} ${HH*S} 255\n`);const rgb=Buffer.alloc(W*S*HH*S*3);for(let i=0;i<W*S*HH*S;i++){rgb[i*3]=buf[i*4];rgb[i*3+1]=buf[i*4+1];rgb[i*3+2]=buf[i*4+2];}fs.mkdirSync('/tmp/cl', { recursive: true }); fs.writeFileSync('/tmp/cl/prev.ppm',Buffer.concat([hdr,rgb]));
}
