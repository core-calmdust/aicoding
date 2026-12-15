/* IRON ZEPPELIN — the skies. claude/bitbox-zeppelin-spec.md §5.
   Every sky is layers scrolled at their own speed (the sky and the sun stay, far banks drift, the towers and the cloud sea
   come by, the ground in the canyon moves with the world, and the near clouds pass faster than anything). The still parts of a
   layer are drawn once into a strip (a tile 640–1024 px wide, palette colours only, the gradients dithered with the 4×4 Bayer
   pattern); what moves (sun glitter, rain, lightning, smoke, searchlights, aurora) is drawn every frame on top.
   back(def, cam, f, S)  — the sky to the cloud sea / ground (behind everything)
   front(def, cam, f)    — the near clouds along the bottom (over the planes, never over the middle of the screen)
   groundY(def)          — where the flak guns stand
   beams(def, cam, f)    — searchlight beams in screen space [{x, y, a, w}] (MOONLIT ARMADA) */
(function () {
'use strict';
const { D } = BB;
const W = 320, PH = 212;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// a pixel buffer for what moves dot by dot every frame (aurora, rain, searchlights, spillways): the dots are written into
// an ImageData and stamped in one drawImage, the same picture as a fillRect for each but thousands of calls fewer (frame
// rate on phones, 2026-12-13). pix(key, w, h) → b; b.px(x, y, c) and b.rect(x, y, w, h, c) as D.px / D.rect in the buffer's
// own coordinates; b.put(x, y) stamps what was drawn since the last put at (x, y) and clears it.
let PIXC = {}; const PIXB = {};   // (PIXC, CACHE and PUFFS are one set for each palette: usePal)
const pcol = c => PIXC[c] || (PIXC[c] = (() => { const r = BB.RGB[c]; return ((255 << 24) | (r[2] << 16) | (r[1] << 8) | r[0]) >>> 0; })());
function pix(key, w, h) {
  let b = PIXB[key]; if (b && b.w === w && b.h === h) return b;
  const c = BB.cv(w, h); const g = c.getContext('2d'), im = g.createImageData(w, h);
  b = PIXB[key] = { w, h, c, g, im, u: new Uint32Array(im.data.buffer), x0: w, y0: h, x1: -1, y1: -1,
    px(x, y, col, a) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h) return; this.u[y * w + x] = a == null ? pcol(col) : ((pcol(col) & 0xffffff) | (Math.max(0, Math.min(255, Math.round(a * 255))) << 24)) >>> 0; /* (a: see-through, 0–1) */ if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y; },
    rect(x, y, rw, rh, col) {
      x = Math.round(x); y = Math.round(y); let xe = x + Math.round(rw), ye = y + Math.round(rh); if (x < 0) x = 0; if (y < 0) y = 0; if (xe > w) xe = w; if (ye > h) ye = h; if (xe <= x || ye <= y) return;
      const v = pcol(col); for (let yy = y; yy < ye; yy++) this.u.fill(v, yy * w + x, yy * w + xe);
      if (x < this.x0) this.x0 = x; if (xe - 1 > this.x1) this.x1 = xe - 1; if (y < this.y0) this.y0 = y; if (ye - 1 > this.y1) this.y1 = ye - 1;
    },
    put(ox, oy, op) {   // (op: a composite operation for the stamp, 'screen' for light)
      if (this.x1 < 0) return; const dw = this.x1 - this.x0 + 1, dh = this.y1 - this.y0 + 1;
      this.g.putImageData(this.im, 0, 0, this.x0, this.y0, dw, dh);
      if (op) { D.g.save(); D.g.globalCompositeOperation = op; } D.g.drawImage(this.c, this.x0, this.y0, dw, dh, ox + this.x0, oy + this.y0, dw, dh); if (op) D.g.restore();
      for (let yy = this.y0; yy <= this.y1; yy++) this.u.fill(0, yy * w + this.x0, yy * w + this.x1 + 1);
      this.x0 = w; this.y0 = h; this.x1 = this.y1 = -1;
    },
  };
  return b;
}
// a palette colour at an opacity, for the canvas gradients of light (translucency: bitbox-spec §2)
const rgba = (c, a) => { const r = BB.RGB[c]; return `rgba(${r[0]},${r[1]},${r[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`; };
// translucent light (bitbox-spec §2), added over what is behind with 'screen' and set back after: a glow (radial; stops
// [offset, colour, alpha], sx stretches it sideways) and a beam (a cone from x0,y0 at angle a, len long, half width h0 at the
// lamp and h0 + len·spread at the end; layers [width factor, alpha, colour], each fading along its length; k scales them all)
function zGlow(cx, cy, r, stops, sx) {
  if (r < 1) return; const g = D.g; g.save(); g.globalCompositeOperation = 'screen'; g.translate(cx, cy); if (sx) g.scale(sx, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); for (const [o, c, a] of stops) gr.addColorStop(o, rgba(c, a)); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
}
function zCone(x0, y0, a, len, h0, spread, layers, k) {
  if (len < 2 || k <= 0) return; const g = D.g; g.save(); g.globalCompositeOperation = 'screen'; g.translate(x0, y0); g.rotate(a);
  for (const [wk, ak, col] of layers) { const h1 = (h0 + len * spread) * wk, hs = h0 * wk + 0.4, gr = g.createLinearGradient(0, 0, len, 0);
    gr.addColorStop(0, rgba(col, k * ak * 1.7)); gr.addColorStop(0.35, rgba(col, k * ak)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -hs); g.lineTo(len, -h1); g.lineTo(len, h1); g.lineTo(0, hs); g.closePath(); g.fill(); }
  g.restore();
}
const BEAM_SOFT = [[1.35, 0.07, '5'], [1.1, 0.08, '5'], [0.85, 0.1, 'E'], [0.62, 0.12, 'E'], [0.42, 0.16, 'D'], [0.24, 0.2, 'D'], [0.1, 0.3, '7']];
const hsh = (i, k) => { let x = (Math.imul(i + 1, 374761393) + Math.imul(k + 7, 668265263)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dith = (x, y, k) => k * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5;   // k 0..1: is this pixel the second colour?

/* ---------------- offscreen strips ---------------- */
let CACHE = {};
function strip(key, w, h, fn) {
  if (CACHE[key]) return CACHE[key];
  const c = BB.cv(w, h); const g = c.getContext('2d'), prev = D.use(g);
  fn(g, w, h); D.use(prev); return (CACHE[key] = c);
}
// a vertical gradient through palette colours (ordered dither between neighbours)
function vgrad(w, h, cols, stops) {
  return strip('g' + w + 'x' + h + cols.join('') + (stops || []).join(','), w, h, g => {
    const im = g.createImageData(w, h), d = im.data, st = stops || cols.map((_, i) => i / (cols.length - 1));
    for (let y = 0; y < h; y++) {
      const fy = y / (h - 1); let i = 0; while (i < st.length - 2 && fy > st[i + 1]) i++;
      const k = clamp((fy - st[i]) / ((st[i + 1] - st[i]) || 1), 0, 1);
      for (let x = 0; x < w; x++) { const col = BB.RGB[dith(x, y, k) ? cols[i + 1] : cols[i]], o = (y * w + x) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; }
    }
    g.putImageData(im, 0, 0);
  });
}
// tile a strip across the screen at a scroll offset
function tile(c, off, y) { const w = c.width, x0 = -(((Math.round(off) % w) + w) % w); for (let x = x0; x < W; x += w) D.g.drawImage(c, x, y || 0); }
// a filled ellipse in rows
function ell(cx, cy, rx, ry, c) { for (let dy = -ry; dy <= ry; dy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.01)))); D.rect(cx - w, cy + dy, w * 2 + 1, 1, c); } }
// a puff of smoke: body, a lit crown up and to the left, fading out by ordered dither (fade 0..1). Each size / colour /
// fade step is drawn once into a little canvas and stamped after that.
let PUFFS = {};
function puff(cx, cy, r, body, lit, fade) {
  const ri = Math.max(2, Math.round(r)), fq = Math.round(fade * 6) / 6, key = ri + body + lit + fq;
  let c = PUFFS[key];
  if (!c) {
    const n = ri * 2 + 3; c = PUFFS[key] = BB.cv(n, n);
    const g = c.getContext('2d'), prev = D.use(g), ry = ri * 0.85, o = ri + 1;
    for (let dy = -Math.ceil(ry); dy <= ry; dy++) {
      const w = Math.round(ri * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.01))));
      for (let dx = -w; dx <= w; dx++) {
        if (fq > 0 && dith(dx + o, dy + o, fq)) continue;
        D.px(dx + o, dy + o, (dx + 1) * (dx + 1) + (dy + ri * 0.45) * (dy + ri * 0.45) < ri * ri * 0.35 && dy < 0 ? lit : body);
      }
    }
    D.use(prev);
  }
  D.g.drawImage(c, Math.round(cx) - ri - 1, Math.round(cy) - ri - 1);
}
// a cumulus: a heap of spheres, each pixel shaded by the surface it shows (light from the side lx: -1 left, 1 right, and
// from above), four colours with dithered steps between them, flattened along the base. Drawn once into a strip.
function cumulus(cx, base, size, cols, lx, seed) {
  const [hi, mid, lo, sh] = cols, n = 5 + Math.round(size / 9), puffs = [];
  for (let i = 0; i < n; i++) {
    const a = i / (n - 1), bump = Math.sin(a * Math.PI);
    const r = size * (0.26 + 0.34 * bump) * (0.8 + hsh(seed, i + 40) * 0.4);
    puffs.push([cx + (a - 0.5) * size * 1.6 + (hsh(seed, i) - 0.5) * 10, base - r * 0.55 - bump * size * 0.42 * (0.7 + hsh(seed, i + 80) * 0.5), r]);
  }
  // a second row of small puffs on the crown makes the cauliflower top
  for (let i = 0; i < 3; i++) { const p = puffs[1 + Math.floor(hsh(seed, i + 120) * (n - 2))]; puffs.push([p[0] + (hsh(seed, i + 130) - 0.5) * p[2], p[1] - p[2] * 0.6, p[2] * 0.5]); }
  const L = [lx * 0.62, -0.62, 0.48], ln = Math.hypot(...L); L[0] /= ln; L[1] /= ln; L[2] /= ln;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9; for (const [x, y, r] of puffs) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); }
  for (let py = Math.floor(y0); py < base; py++) for (let px = Math.floor(x0); px <= x1; px++) {
    let best = -1, nx = 0, ny = 0, nz = 0;
    for (const [x, y, r] of puffs) { const dx = px - x, dy = py - y, q = r * r - dx * dx - dy * dy; if (q <= 0) continue; const z = Math.sqrt(q); if (z > best) { best = z; nx = dx / r; ny = dy / r; nz = z / r; } }
    if (best < 0) continue;
    let v = nx * L[0] + ny * L[1] + nz * L[2];
    v -= Math.max(0, (py - (base - size * 0.35)) / (size * 0.35)) * 0.5;   // the underside darkens towards the flat base
    const t = clamp((v + 0.35) / 1.2, 0, 0.999) * 3, i = Math.floor(t), k = t - i;
    const band = [sh, lo, mid, hi];
    D.px(px, py, dith(px, py, k < 0.62 ? 0 : (k - 0.62) / 0.38) ? band[i + 1] : band[i]);
  }
  D.rect(cx - size * 0.95, base - 1, size * 1.9, 1, sh);
}

/* ============ SUNSET CLOUDSEA ============ */
function sunsetBack(cam, f, S, t) {
  const g = D.g;
  // the evening comes on over the stage: the violet creeps down, the sun sinks into the cloud sea
  g.drawImage(skyAt(['I', 'v', 'u', 't', 'o', 'n', 'm'], [0, 0.18, 0.38, 0.56, 0.7, 0.8, 0.88], [0, 0.32, 0.54, 0.7, 0.8, 0.88, 0.94], t), 0, 0);
  // the sun, banded (it sits low, behind the cloud banks)
  const sx = 236, sy = 136 + Math.round(t * 20), r = 38;
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.round(Math.sqrt(r * r - dy * dy)), yy = sy + dy;
    if (dy > 4 && ((dy - 4) % 7 < Math.min(4, 1 + (dy - 4) / 7))) continue;   // the cut bands
    D.rect(sx - w, yy, w * 2 + 1, 1, dy < -r * 0.55 ? 'l' : dy < r * 0.2 ? 'l' : 'm');
    if (dy > -r * 0.55 && w > 3) { D.px(sx - w, yy, 'm'); D.px(sx + w, yy, 'm'); }
  }
  // its halo in the evening haze (translucent, こあ2 2026-12-16「半透明を使うとバエそうな部分に」; was rings of dots), breathing a little
  { const b = 1 + 0.04 * Math.sin(f / 50); zGlow(sx, sy, (r + 90) * b, [[0.25, 'l', 0.7], [0.42, 'l', 0.38], [0.65, 'm', 0.16], [1, 'n', 0]], 1.3); }
  // far: long flat cloud banks crossing the sun, and the enemy fleet as a silhouette on the horizon
  tile(strip('sun-far', 960, 120, () => {
    for (let i = 0; i < 16; i++) { const x = hsh(i, 1) * 960, y = 40 + hsh(i, 2) * 70, w = 60 + hsh(i, 3) * 140; for (let k = 0; k < 4; k++) D.rect(x + k * 6, y + k, w - k * 12, 2, k < 2 ? 'u' : 'v'); D.rect(x + 4, y - 1, w - 30, 1, 't'); }
    // the fleet: hulls with gondolas and tiny lights
    for (const [x, y, s] of [[80, 92, 1], [190, 98, 0.6], [520, 88, 1.3], [700, 96, 0.8], [860, 92, 0.5]]) {
      const L = 70 * s, H = 9 * s;
      ell(x, y, L / 2, H, 'v'); D.rect(x - L * 0.15, y + H - 1, L * 0.3, 3 * s + 1, 'v'); D.rect(x - L / 2 - 4 * s, y - H * 1.2, 4 * s, H * 2.4, 'v');
      for (let k = 0; k < 6; k++) D.px(x - L * 0.12 + k * L * 0.05, y + H + 1, 'n');
    }
  }), cam * 0.06, 40);
  // mid: towering cumulus lit from the sun's side
  tile(strip('sun-mid', 1024, PH, () => {
    for (const [x, b, s, sd] of [[120, 176, 46, 1], [380, 170, 64, 2], [610, 178, 40, 3], [820, 174, 56, 4], [980, 180, 34, 5]]) cumulus(x, b, s, ['s', 't', 'u', 'v'], 1, sd);
  }), cam * 0.2, 0);
  // the cloud sea: scalloped tops catching the light, bands below
  const sea = strip('sun-sea', 640, 52, () => {
    for (let x = 0; x < 640; x++) {
      const top = 8 + Math.round(Math.sin(x / 19) * 3 + Math.sin(x / 7.3) * 2 + Math.sin(x / 53) * 4);
      for (let y = top; y < 52; y++) { const k = (y - top) / (52 - top); D.px(x, y, y - top < 2 ? 's' : k < 0.25 ? (dith(x, y, k * 4) ? 't' : 's') : k < 0.6 ? (dith(x, y, (k - 0.25) * 2.8) ? 'u' : 't') : (dith(x, y, (k - 0.6) * 2.5) ? 'v' : 'u')); }
      if ((x % 23) < 9 && top > 6) D.px(x, top - 1, 'G');
    }
  });
  marks('sunset', 0, cam, f, S);
  tile(sea, cam * 0.5, PH - 46);
  // glitter on the cloud sea under the sun
  for (let i = 0; i < 26; i++) { const y = PH - 40 + (i * 7) % 36, w = 3 + (i * 5) % 9, x = sx - 18 + Math.round(Math.sin(f / 23 + i) * 10) + (i * 13) % 30 - 10; if (((f >> 3) + i) % 3) D.rect(x, y, w, 1, i % 4 ? 'm' : 'l'); }
  marks('sunset', 1, cam, f, S);
}
function sunsetFront(cam, f, t, rc) {
  tile(strip('sun-near', 800, 24, () => {
    for (let i = 0; i < 9; i++) { const x = i * 92 + hsh(i, 9) * 40, r = 12 + hsh(i, 8) * 10; ell(x, 24, r * 1.6, r, 'v'); ell(x - 2, 22, r * 1.3, r * 0.7, 'u'); for (let k = -r; k < r; k += 3) D.px(x + k, 24 - r * 0.7 + Math.abs(k) * 0.2, 't'); }
  }), rc * 2, PH - 18);
}

/* ============ STORM FRONT ============ */
function stormBack(cam, f, S, t) {
  const g = D.g, lit = S && S.storm > 0;
  g.drawImage(vgrad(W, PH, lit ? ['3', '4', '5', '4'] : ['0', '1', '2', '1'], [0, 0.4, 0.75, 1]), 0, 0);
  tile(strip(lit ? 'st-far-l' : 'st-far', 900, 170, () => {
    const c = lit ? ['6', '5', '4', '3'] : ['3', '2', '1', '0'];
    for (const [x, b, s, sd] of [[90, 170, 70, 11], [330, 166, 90, 12], [560, 170, 64, 13], [760, 168, 84, 14]]) cumulus(x, b, s, c, -1, sd);
  }), cam * 0.06, 10);
  // mooring masts and anchored airships in the gloom, red beacons
  tile(strip(lit ? 'st-mid-l' : 'st-mid', 1100, PH, () => {
    const c = lit ? '3' : '0';
    for (const [x, h] of [[140, 110], [560, 130], [900, 100]]) { D.rect(x - 2, PH - h, 4, h, c); for (let y = PH - h; y < PH; y += 8) { D.rect(x - 6, y, 12, 1, c); D.px(x - 5, y + 4, c); D.px(x + 4, y + 4, c); } D.rect(x - 8, PH - h - 3, 16, 3, c); }
    for (const [x, y] of [[230, 100], [690, 82]]) { ell(x, y, 54, 12, c); D.rect(x - 14, y + 11, 28, 5, c); D.rect(x - 60, y - 14, 6, 28, c); }
  }), cam * 0.18, 0);
  // beacons blink on the masts
  for (const [x, h] of [[140, 110], [560, 130], [900, 100]]) { const sx = ((x - cam * 0.18) % 1100 + 1100) % 1100; if (sx < W && ((f >> 5) & 1)) D.px(sx, PH - h - 4, 'p'); }
  marks('storm', 0, cam, f, S);
  // the churning cloud floor
  tile(strip('st-sea', 700, 50, () => {
    for (let x = 0; x < 700; x++) { const top = 10 + Math.round(Math.sin(x / 15) * 4 + Math.sin(x / 41) * 5 + Math.sin(x / 6) * 1.5); for (let y = top; y < 50; y++) { const k = (y - top) / 50; D.px(x, y, y - top < 1 ? '4' : dith(x, y, k * 2) ? '1' : '2'); } }
  }), cam * 0.5, PH - 44);
  // rain: far drizzle and near streaks, heavier the deeper into the storm
  const rb = pix('rain', W, PH);
  for (let i = 0, n = 70 + Math.round(t * 50); i < n; i++) { const x = ((hsh(i, 21) * 360 - f * 1.4 - cam * 0.3) % 340 + 340) % 340 - 10, y = ((hsh(i, 22) * 260 + f * 3.2) % 230) - 10; rb.px(x, y, '3'); rb.px(x - 1, y + 2, '3'); }
  rb.put(0, 0);
}
function stormFront(cam, f, t, rc) {
  const rb = pix('rain', W, PH);
  for (let i = 0, n = 46 + Math.round(t * 30); i < n; i++) { const x = ((hsh(i, 31) * 380 - f * 2.6 - cam * 1.2) % 360 + 360) % 360 - 20, y = ((hsh(i, 32) * 300 + f * 5.5) % 240) - 20; rb.px(x, y, '5'); rb.px(x - 1, y + 2, '5'); rb.px(x - 2, y + 4, '4'); }
  rb.put(0, 0);
  tile(strip('st-near', 760, 22, () => {
    for (let i = 0; i < 8; i++) { const x = i * 95 + hsh(i, 33) * 40, r = 11 + hsh(i, 34) * 9; ell(x, 22, r * 1.8, r, '0'); ell(x + 3, 22, r * 1.3, r * 0.7, '1'); }
  }), rc * 2, PH - 16);
}

/* ============ RED CANYON ============ */
const GROUND = 188;
// a strip painted dot by dot into an ImageData (one put), then `after` draws over it with D: for the big rock faces, which
// are a colour for every pixel
function imgStrip(key, w, h, fn, after) {
  return strip(key, w, h, g => {
    const im = g.createImageData(w, h), d = im.data;
    // (a: 0–1, for the see-through dots of light and fire; left out, opaque. BITBOX allows translucency: bitbox-spec §2)
    fn((x, y, c, a) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const r = BB.RGB[c], o = (y * w + x) * 4; d[o] = r[0]; d[o + 1] = r[1]; d[o + 2] = r[2]; d[o + 3] = a == null ? 255 : Math.max(0, Math.min(255, Math.round(a * 255))); });
    g.putImageData(im, 0, 0); if (after) after(g);
  });
}
/* ---- RED CANYON (こあ2 2026-12-15「3面の背景の書き込みが弱いので強化」): a low sun in the haze, streaks of high cloud, two ranks of
   mesas and hoodoos, canyon walls with ledged strata, cracks and lit rims, foundries with sawtooth roofs, glowing doors,
   gantries and pipes, a pipeline on trestles, a rail bed with ballast and a slag channel, boulders and scrap in front ---- */
// a rock face's colour at a pixel: strata of uneven thickness, each with a lit ledge on top and a shadow under it, a little
// grain; side: 0 lit face, 1 shadowed face
const STRATA = [[7, 'd'], [3, 'e'], [9, 'd'], [2, 'f'], [5, 'c'], [4, 'e'], [8, 'd'], [3, 'f'], [6, 'e']], STRATA_H = STRATA.reduce((a, b) => a + b[0], 0);
function rockAt(x, y, yy, shade) {
  let v = ((yy % STRATA_H) + STRATA_H) % STRATA_H, i = 0; while (v >= STRATA[i][0]) { v -= STRATA[i][0]; i++; }
  const [hgt, c] = STRATA[i];
  let col = v === 0 ? (c === 'f' ? 'e' : c === 'c' ? 'b' : 'c') : v === hgt - 1 && hgt > 2 ? 'f' : c;
  if (shade > 0 && dith(x, y, shade)) col = col === 'c' || col === 'b' ? 'd' : col === 'd' ? 'e' : 'f';
  if (col !== 'f' && hsh(x * 7 + y, 91) < 0.06) col = col === 'b' ? 'c' : col === 'c' ? 'd' : col === 'd' ? 'e' : 'f';   // grain
  return col;
}
// a foundry: a hall with a sawtooth roof and its skylights, corrugated walls, rows of furnace windows (some dark), a big door
// with the molten glow, three banded stacks with ladders and caps, a gantry crane and a pipe running off up the wall
function foundry(x, by, v) {
  const w = 56 + Math.round(v * 14), h = 36, x0 = x - w / 2;
  D.rect(x0 - 2, by - 2, w + 4, h + 2, '1');
  for (let k = 0; k < w; k++) D.rect(x0 + k, by, 1, h, k % 3 === 0 ? 'f' : k % 3 === 1 ? 'e' : 'f');
  // the sawtooth roof: each tooth's glazed face catches the furnace light from inside
  const tw = 14; for (let t = 0; t < w / tw - 0.5; t++) { const tx = x0 + t * tw; for (let i = 0; i < tw; i++) { const hh = Math.round(i * 7 / tw); D.rect(tx + i, by - 2 - hh, 1, hh + 1, '1'); if (i > 1 && i < tw - 1) D.rect(tx + i, by - 1 - hh, 1, hh, i > tw - 5 ? 'n' : 'f'); } D.rect(tx + tw - 1, by - 9, 1, 8, '1'); D.rect(tx + tw - 2, by - 8, 1, 7, 'm'); }
  // windows: two rows, the glow varying, a few dark
  for (let r = 0; r < 2; r++) for (let k = 0; k * 8 + 6 < w - 4; k++) { const wx = x0 + 4 + k * 8, wy = by + 6 + r * 11, lit = hsh(k + r * 13, Math.round(x)) ; D.rect(wx - 1, wy - 1, 7, 8, '1'); D.rect(wx, wy, 5, 6, lit < 0.18 ? 'f' : r ? 'n' : 'o'); if (lit >= 0.18) { D.rect(wx, wy, 5, 1, r ? 'm' : 'n'); D.rect(wx + 2, wy, 1, 6, '1'); D.rect(wx, wy + 3, 5, 1, '1'); } }
  // the big door with the pour inside, the glow spilling onto the ground
  const dx = x0 + w - 16; D.rect(dx - 1, by + h - 15, 12, 15, '1'); D.rect(dx, by + h - 14, 10, 14, 'o'); D.rect(dx + 2, by + h - 10, 6, 10, 'm'); D.rect(dx + 4, by + h - 7, 2, 7, 'l');
  for (let i = 0; i < 18; i++) for (let j = 0; j < 3; j++) if (dith(dx - 4 + i, by + h + j, 0.5 - j * 0.15)) D.px(dx - 4 + i, by + h + j, 'n');
  // the stacks: banded, laddered, capped
  for (let k = 0; k < 3; k++) {
    const cx = x0 + 8 + k * 14, sh = 40 + k * 8 + Math.round(v * 6);
    D.rect(cx - 1, by - sh - 1, 8, sh + 1, '1'); D.rect(cx, by - sh, 6, sh, '9'); D.rect(cx, by - sh, 2, sh, '8'); D.rect(cx + 5, by - sh, 1, sh, '1');
    for (let b = 6; b < sh; b += 9) { D.rect(cx - 1, by - sh + b, 8, 1, '1'); D.rect(cx, by - sh + b + 1, 6, 1, b % 2 ? 'q' : '9'); }
    D.rect(cx - 2, by - sh - 3, 10, 3, '1'); D.rect(cx - 1, by - sh - 2, 8, 1, '9');
    for (let l = by - sh + 4; l < by; l += 3) D.px(cx + 7, l, '9'); D.rect(cx + 7, by - sh + 4, 1, sh - 4, '1');
  }
  // the gantry crane beside it, a hook hanging
  const gx = x0 - 14; D.rect(gx, by - 26, 2, h + 26, '1'); D.rect(gx + 12, by - 26, 2, h + 26, '1'); D.rect(gx - 3, by - 28, 22, 3, '1'); D.rect(gx - 2, by - 27, 20, 1, '9');
  for (let i = 0; i < 6; i++) { ln(gx + 1, by - 24 + i * 10, gx + 13, by - 14 + i * 10, '1'); }
  D.rect(gx + 6, by - 25, 1, 14, '1'); D.rect(gx + 4, by - 11, 5, 2, '9');
  // a pipe from the hall up over the rim
  D.rect(x0 + w, by + 6, 10, 4, '1'); D.rect(x0 + w + 8, by - 40, 4, 50, '1'); D.rect(x0 + w + 9, by - 40, 1, 50, 'd'); for (let y = by - 36; y < by + 8; y += 10) D.rect(x0 + w + 7, y, 6, 2, '9');
}
// aerial perspective (こあ2 2026-12-16「3面の背景、遠景はすこしぼんやり、手前は明瞭に描き分けて立体感を」): a far layer is drawn as
// before, then worked once into a copy pulled toward the dust colour `hz` — k0 of the way at its top, k1 at its foot (the
// haze lies thickest along the canyon floor) — with its darkest lines lifted so nothing far away keeps a hard black edge.
// The colours stay the palette's: each pixel goes to the nearest of the scene's colours (as this round paints them), or
// between the two nearest in the 4×4 ordered dither. The near layers (pipeline, floor, the rocks in front) keep full contrast.
const CY_COLS = ['0', '1', '9', '8', 'f', 'e', 'd', 'c', 'b', 'a', 'G', 'n', 'm', 'l', 'o', 'q', 'r'];
function hazed(key, src, hz, k0, k1, lift) {
  return strip(key + '-hz', src.width, src.height, g => {
    const w = src.width, h = src.height, sd = src.getContext('2d').getImageData(0, 0, w, h), d = sd.data;
    const cols = [...new Set(CY_COLS.map(c => BB.RGB[c].join(',')))].map(v => v.split(',').map(Number)), H = BB.RGB[hz], memo = new Map();
    for (let y = 0; y < h; y++) {
      const k = k0 + (k1 - k0) * y / Math.max(1, h - 1);
      for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4; if (d[o + 3] === 0) continue;
        let r = d[o], gg = d[o + 1], b = d[o + 2];
        const lum = (r + gg + b) / 3; if (lum < 70) { const up = (70 - lum) * lift; r += up; gg += up; b += up; }
        r += (H[0] - r) * k; gg += (H[1] - gg) * k; b += (H[2] - b) * k;
        // the two nearest colours and how far along from the first to the second this pixel lies
        const mk = ((r >> 2) << 12) | ((gg >> 2) << 6) | (b >> 2); let m = memo.get(mk);
        if (!m) {
          let i1 = 0, i2 = 0, d1 = 1e9, d2 = 1e9;
          for (let i = 0; i < cols.length; i++) { const c = cols[i], e = (c[0] - r) ** 2 + (c[1] - gg) ** 2 + (c[2] - b) ** 2; if (e < d1) { d2 = d1; i2 = i1; d1 = e; i1 = i; } else if (e < d2) { d2 = e; i2 = i; } }
          const a = cols[i1], c2 = cols[i2], vx = c2[0] - a[0], vy = c2[1] - a[1], vz = c2[2] - a[2], L = vx * vx + vy * vy + vz * vz || 1;
          m = [a, c2, clamp(((r - a[0]) * vx + (gg - a[1]) * vy + (b - a[2]) * vz) / L, 0, 1)]; memo.set(mk, m);
        }
        const c = m[2] * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5 ? m[1] : m[0];
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2];
      }
    }
    g.putImageData(sd, 0, 0);
  });
}
function canyonBack(cam, f, S, t) {
  const g = D.g;
  g.drawImage(skyAt(['e', 'd', 'c', 'n', 'G'], [0, 0.2, 0.45, 0.68, 0.85], [0, 0.3, 0.56, 0.8, 0.94], t), 0, 0);
  // the sun low in the dust: a pale disc in a dithered halo, banded by the haze
  g.drawImage(strip('cy-sun', 120, 90, () => {
    for (let y = 0; y < 90; y++) for (let x = 0; x < 120; x++) { const d = Math.hypot(x - 60, y - 52); if (d < 20) D.px(x, y, ((y - 33) % 7 === 0 && y > 50) ? 'm' : d > 18 ? 'm' : 'l'); }
  }), 196 - Math.round(t * 30), 36);
  zGlow(256 - Math.round(t * 30), 88, 62, [[0.28, 'l', 0.45], [0.45, 'G', 0.3], [0.7, 'n', 0.12], [1, 'c', 0]], 1.2);   // its halo in the dust (translucent)
  // high cloud in streaks, lit from below
  tile(strip('cy-streak', 640, 46, () => {
    for (let i = 0; i < 14; i++) { const x = hsh(i, 81) * 640, y = 4 + hsh(i, 82) * 36, w = 40 + hsh(i, 83) * 110; for (let k = 0; k < w; k++) { const a = k / w, th = Math.sin(a * Math.PI); if (dith(x + k, y, th * 0.9)) D.px(x + k, y, 'c'); if (th > 0.5 && dith(x + k, y + 1, (th - 0.5) * 1.6)) D.px(x + k, y + 1, 'G'); } }
  }), cam * 0.03, 14);
  // the farthest buttes, faint in the dust
  tile(hazed('cy-far0', strip('cy-far0', 1000, 60, () => {
    for (let i = 0; i < 10; i++) { const x = i * 100 + hsh(i, 31) * 50, w = 30 + hsh(i, 32) * 60, h = 14 + hsh(i, 33) * 26; for (let y = 0; y < h; y++) { const ww = w + (y > h * 0.3 ? (y - h * 0.3) * 1.4 : 0); for (let k = 0; k < ww; k++) if (dith(x - ww / 2 + k, 60 - h + y, 0.55 + y / h * 0.3)) D.px(x - ww / 2 + k, 60 - h + y, 'c'); } }
  }), 'n', 0.35, 0.5, 0), cam * 0.03, 70);
  // far mesas and hoodoos: lit left faces, shadowed right faces, crevices, flat lit tops
  tile(hazed('cy-far', strip('cy-far', 900, 96, () => {
    for (let i = 0; i < 8; i++) {
      const cx = i * 112 + hsh(i, 41) * 40, w = 46 + hsh(i, 42) * 60, h = 30 + hsh(i, 43) * 38;
      for (let y = 0; y < h; y++) { const ww = w + (y > h * 0.22 ? (y - h * 0.22) * 1.1 : 0) + (hsh(y >> 2, i) - 0.5) * 3, xa = cx - ww / 2; for (let k = 0; k < ww; k++) { const u = k / ww; D.px(xa + k, 96 - h + y, y < 2 ? 'b' : u < 0.12 ? 'c' : u > 0.7 ? (dith(xa + k, y, (u - 0.7) * 2.5) ? 'e' : 'd') : ((y + Math.round(u * 6)) % 9 === 0 ? 'e' : 'd')); } }
      for (let c = 0; c < 3; c++) { const fx = cx - w / 3 + hsh(i, 44 + c) * w * 0.7; for (let y = 4 + c * 3; y < h; y++) D.px(fx + Math.round(Math.sin(y / 5 + c) * 1.2), 96 - h + y, 'e'); }
      // a hoodoo beside it: a pillar with a cap rock
      const hx = cx + w * 0.75, hh = 16 + hsh(i, 47) * 18; D.rect(hx - 2, 96 - hh, 5, hh, 'd'); D.rect(hx - 2, 96 - hh, 1, hh, 'c'); D.rect(hx + 2, 96 - hh, 1, hh, 'e'); D.rect(hx - 4, 96 - hh - 3, 9, 3, 'e'); D.rect(hx - 4, 96 - hh - 3, 9, 1, 'c');
    }
  }), 'c', 0.42, 0.62, 0.5), cam * 0.07, 78);
  // the canyon walls with the foundries
  const mid = imgStrip('cy-mid', 1024, PH, P => {
    for (let x = 0; x < 1024; x++) {
      const top = 120 + Math.round(Math.sin(x / 37) * 10 + Math.sin(x / 11) * 3 + (hsh(x >> 4, 44) - 0.5) * 6 + (hsh(x >> 2, 45) < 0.12 ? -2 : 0));
      const dip = Math.round(Math.sin(x / 61) * 4 + Math.sin(x / 23) * 2);
      // the slope of the rim decides the light: faces turned left catch the sun, faces turned right fall into shade
      const slope = (Math.sin((x + 1) / 37) - Math.sin(x / 37)) * 37, shade = clamp(0.15 + slope * 0.35, 0, 0.7);
      for (let y = top; y < PH; y++) P(x, y, y === top ? 'b' : y === top + 1 ? 'c' : rockAt(x, y, y + dip, shade));
    }
    // cracks down the faces, lit on one lip
    for (let i = 0; i < 26; i++) { let cx = hsh(i, 46) * 1024; const y0 = 126 + hsh(i, 47) * 14, len = 20 + hsh(i, 48) * 50; for (let y = y0; y < y0 + len; y++) { cx += (hsh(i * 97 + y, 49) - 0.5) * 1.4; P(cx, y, 'f'); P(cx + 1, y, 'c'); } }
  }, () => { for (const [x, v] of [[120, 0.2], [330, 0.8], [560, 0.5], [780, 0.1], [930, 0.6]]) foundry(x, 118, v); });
  tile(hazed('cy-mid', mid, 'c', 0.24, 0.46, 0.5), cam * 0.22, 0);
  // smoke from the stacks, drifting back
  for (const [x, v] of [[120, 0.2], [330, 0.8], [560, 0.5], [780, 0.1], [930, 0.6]]) {
    const w = 56 + Math.round(v * 14), x0 = x - w / 2;
    for (let k = 0; k < 3; k++) {
      const sx = ((x0 + 8 + k * 14 + 3 - cam * 0.22) % 1024 + 1024) % 1024, top = 118 - 40 - k * 8 - Math.round(v * 6) - 3;
      if (sx < -60 || sx > W + 20) continue;
      const ps = [];
      for (let j = 0; j < 21; j++) ps.push((f * 0.4 + j * 6 + k * 5) % 126);   // (close together: one soft plume, not a string of beads)
      ps.sort((p, q) => q - p);   // the oldest (highest) first, the fresh smoke over it
      for (const a of ps) {
        const r = 2.5 + a / 12, y = top - a * 0.7, xx = sx - a * 0.5 + Math.sin(a / 9 + k) * 3;
        puff(xx, y, r, a < 45 ? 'e' : 'd', a < 45 ? 'd' : 'c', a < 60 ? 0.17 : 0.17 + (a - 60) / 76);   // (in the haze: soot-brown, no black smoke this far off)
      }
    }
  }
  marks('canyon', 0, cam, f, S);
  // the pipeline on its trestles, nearer than the walls
  tile(strip('cy-pipe', 1200, 44, () => {
    for (let i = 0; i < 1200; i += 60) { const h = 26 + Math.round(hsh(i, 52) * 6); D.rect(i + 4, 44 - h, 2, h, '1'); D.rect(i + 18, 44 - h, 2, h, '1'); for (let k = 0; k < h - 6; k += 8) { ln(i + 5, 44 - h + k + 6, i + 19, 44 - h + k + 14, '1'); ln(i + 19, 44 - h + k + 6, i + 5, 44 - h + k + 14, '1'); } D.rect(i + 2, 44 - h, 20, 2, '1'); }
    for (let x = 0; x < 1200; x++) { const y = 10 + Math.round(Math.sin(x / 190) * 3); D.px(x, y - 3, '1'); D.px(x, y - 2, 'd'); D.px(x, y - 1, 'e'); D.px(x, y, 'e'); D.px(x, y + 1, 'f'); D.px(x, y + 2, '1'); if (x % 30 === 0) { D.rect(x, y - 4, 2, 8, '1'); D.px(x, y - 3, 'c'); } if (hsh(x, 53) < 0.04) D.px(x, y, 'o'); }
  }), cam * 0.45, GROUND - 46);
  // the canyon floor (moves with the world): ballast, sleepers and rails, the slag channel with its crust, rocks and scrap
  const fl = imgStrip('cy-floor', 512, PH - GROUND + 2, P => {
    for (let x = 0; x < 512; x++) for (let y = 0; y < PH - GROUND + 2; y++) { const r = hsh(x * 3 + y * 517, 54); P(x, y, y < 1 ? 'c' : y < 2 ? 'd' : r < 0.18 ? 'd' : r < 0.55 ? 'e' : 'f'); }
    for (let x = 0; x < 512; x++) { const y = 18 + Math.round(Math.sin(x / 21) * 1.5); P(x, y - 1, '1'); P(x, y, 'm'); P(x, y + 1, 'n'); P(x, y + 2, 'o'); if (hsh(x >> 2, 55) < 0.3) { P(x, y, 'n'); P(x, y + 1, 'o'); } if (hsh(x, 56) < 0.05) P(x, y, 'l'); }
  }, () => {
    for (let x = 0; x < 512; x += 6) { D.rect(x, 8, 4, 5, '1'); D.rect(x, 8, 3, 1, 'd'); D.rect(x, 9, 3, 3, 'f'); }
    for (const ry of [9, 12]) { D.rect(0, ry - 1, 512, 1, '1'); D.rect(0, ry, 512, 1, '8'); D.rect(0, ry + 1, 512, 1, '9'); }
    for (let i = 0; i < 30; i++) { const x = hsh(i, 51) * 512, y = 2 + hsh(i, 52) * 5, w = 3 + Math.round(hsh(i, 57) * 3); D.rect(x - 1, y, w + 2, 3, '1'); D.rect(x, y, w, 2, 'd'); D.rect(x, y, w - 1, 1, 'c'); D.px(x + w - 1, y + 1, 'f'); }
    for (let i = 0; i < 4; i++) { const x = 40 + i * 128 + hsh(i, 58) * 50; if (i & 1) { D.rect(x, 1, 6, 7, '1'); D.rect(x + 1, 2, 4, 5, 'o'); D.rect(x + 1, 3, 4, 1, 'f'); D.rect(x + 1, 5, 4, 1, 'f'); D.rect(x + 1, 2, 1, 5, 'n'); } else { D.rect(x, 4, 14, 3, '1'); D.rect(x + 1, 5, 12, 1, '9'); D.rect(x + 3, 2, 2, 5, '1'); } }
  });
  tile(fl, cam, GROUND - 1);
  // the slag glints and slowly bubbles
  for (let i = 0; i < 10; i++) { const x = ((i * 61 - cam) % 330 + 330) % 330, on = ((f >> 3) + i) & 1, yy = GROUND + 17 + Math.round(Math.sin((x + cam) / 21) * 1.5); D.px(x, yy, on ? 'l' : 'm'); if (((f >> 4) + i * 3) % 7 === 0) D.px(x + 1, yy - 1, 'n'); }
}
function canyonFront(cam, f, t, rc) {
  tile(strip('cy-near', 900, 30, () => {
    for (let i = 0; i < 6; i++) {
      const x = i * 150 + hsh(i, 61) * 60, w = 16 + hsh(i, 62) * 18, h = 14 + hsh(i, 63) * 14;
      for (let y = 0; y < h; y++) { const ww = w * (0.6 + y / h * 0.6), xa = x - ww / 2; D.px(xa - 1, 30 - h + y, '1'); D.px(xa + ww, 30 - h + y, '1'); for (let k = 0; k < ww; k++) { const u = k / ww; D.px(xa + k, 30 - h + y, y === 0 ? '1' : y < 2 ? 'c' : u < 0.25 ? 'd' : u > 0.7 ? (dith(xa + k, y, 0.6) ? 'f' : 'e') : ((y + i) % 5 === 0 ? 'f' : 'e')); } }
      D.rect(x - w * 0.3, 30 - h + 1, w * 0.3, 1, 'b');
      // a rusted I-beam leaning out of every other rock
      if (i & 1) { for (let k = 0; k < 18; k++) { D.rect(x + w * 0.3 + k, 30 - h - 2 - k * 0.7, 2, 3, '1'); D.px(x + w * 0.3 + k, 30 - h - 1 - k * 0.7, k % 4 ? 'd' : 'o'); } }
    }
  }), rc * 2, PH - 26);
}

/* ============ MOONLIT ARMADA ============ */
function stars(key, n, h, cols) { return strip(key, 640, h, () => { for (let i = 0; i < n; i++) D.px(hsh(i, 71) * 640, hsh(i, 72) * h, cols[i % cols.length]); }); }
function nightBack(cam, f, S, t) {
  const g = D.g;
  g.drawImage(vgrad(W, PH, ['0', 'I', '1', '2', '3'], [0, 0.3, 0.6, 0.85, 1]), 0, 0);
  tile(stars('nt-stars', 120, 150, ['5', '6', '3', '4', '7']), cam * 0.02, 0);
  for (let i = 0; i < 6; i++) if (((f >> 4) + i * 3) % 7 === 0) D.px((i * 71 + 20) % W, (i * 37) % 120, '7');
  // the moon with its craters and halo
  const mx = 74 + Math.round(t * 80), my = 50 + Math.round(t * 8);   // the moon crosses the sky as the night goes on
  for (let k = 0; k < 2; k++) for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2, rr = 30 + k * 8; if ((i + k) % (2 + k) === 0) D.px(mx + Math.cos(a) * rr, my + Math.sin(a) * rr, k ? '2' : '3'); }
  ell(mx, my, 22, 22, 'D'); ell(mx + 4, my - 2, 18, 18, '7'); ell(mx + 6, my - 4, 12, 12, 'D');
  for (const [x, y, r] of [[-8, -6, 4], [5, 8, 5], [-10, 9, 3], [9, -10, 3], [0, 0, 2]]) { ell(mx + x, my + y, r, r, 'E'); D.px(mx + x - 1, my + y - 1, '8'); }
  // the anchored armada: big hulls, rows of lit ports, mooring cables
  tile(strip('nt-far', 1200, 160, () => {
    for (const [x, y, L] of [[150, 96, 190], [520, 86, 240], [880, 100, 170], [1110, 90, 120]]) {
      ell(x, y, L / 2, L * 0.075, '1'); ell(x, y - 2, L / 2 - 3, L * 0.07 - 2, '2'); D.rect(x - L * 0.18, y + L * 0.07, L * 0.36, 7, '1');
      D.rect(x - L / 2 - 6, y - L * 0.1, 7, L * 0.2, '1'); D.rect(x + L / 2 - 30, y - L * 0.075 - 6, 20, 6, '1');
      for (let k = 0; k < 18; k++) if (hsh(k, x) > 0.35) D.px(x - L * 0.17 + k * L * 0.02, y + L * 0.07 + 3, 'l');
      for (let k = 0; k < 9; k++) if (hsh(k, x + 1) > 0.5) D.px(x - L * 0.35 + k * L * 0.08, y, 'n');
      for (let k = 0; k < 40; k++) D.px(x - L * 0.3 + k * 0.6, y + L * 0.07 + k * 1.6, '1');
    }
  }), cam * 0.08, 0);
  marks('night', 0, cam, f, S);
  // moonlit cloud tops
  tile(strip('nt-sea', 700, 52, () => {
    for (let x = 0; x < 700; x++) { const top = 10 + Math.round(Math.sin(x / 17) * 3 + Math.sin(x / 47) * 6 + Math.sin(x / 6.1) * 1.4); for (let y = top; y < 52; y++) { const k = (y - top) / 42; D.px(x, y, y - top < 1 ? '6' : k < 0.2 ? (dith(x, y, k * 5) ? '4' : '5') : k < 0.6 ? (dith(x, y, (k - 0.2) * 2.5) ? '3' : '4') : (dith(x, y, (k - 0.6) * 2.5) ? '2' : '3')); } }
  }), cam * 0.5, PH - 46);
  // the moon's path on the cloud tops
  for (let i = 0; i < 14; i++) { const y = PH - 40 + i * 3, x = mx - 10 + Math.round(Math.sin(f / 30 + i * 1.3) * 6) + (i * 7) % 14; if (((f >> 3) + i) % 4) D.rect(x, y, 3 + (i % 3) * 2, 1, '6'); }
}
// the searchlights: from below the clouds, sweeping; screen-space beams { x, y (the lamp), a (angle, up = -π/2), w (half width) }
function nightBeams(cam, f) {
  const out = [];
  for (let i = 0; i < 3; i++) {
    const wx = 260 + i * 410, x = ((wx - cam * 0.5) % 1230 + 1230) % 1230 - 100;
    if (x < -120 || x > W + 120) continue;
    const a = -Math.PI / 2 + Math.sin(f / (150 + i * 37) + i * 2) * 0.75;
    out.push({ x, y: PH - 30, a, w: 0.09 });
  }
  return out;
}
// (translucent cones since 2026-12-16 (bitbox-spec §2): the cloud and the ships show through, a haze round the lamp)
const SEARCH_L = [[1.3, 0.06, '4'], [1, 0.08, '5'], [0.7, 0.1, '6'], [0.42, 0.13, '6'], [0.2, 0.18, '7']];
function drawBeams(beams, f) {
  for (const b of beams) {
    zCone(b.x, b.y, b.a, 260, 2, Math.tan(b.w), SEARCH_L, 0.9);
    zGlow(b.x, b.y, 16, [[0, '7', 0.55], [0.35, '6', 0.25], [1, '5', 0]], 1.6);
    ell(b.x, b.y, 4, 2, '7');
  }
}
function nightFront(cam, f, t, rc) {
  tile(strip('nt-near', 820, 22, () => { for (let i = 0; i < 8; i++) { const x = i * 102 + hsh(i, 81) * 40, r = 11 + hsh(i, 82) * 8; ell(x, 22, r * 1.8, r, '1'); ell(x - 3, 20, r * 1.2, r * 0.6, '2'); for (let k = -r; k < r; k += 2) D.px(x + k, 22 - r * 0.6, '3'); } }), rc * 2, PH - 17);
}

/* ============ STRATOSPHERE ============ */
function stratoBack(cam, f, S, t) {
  const g = D.g;
  // the higher the ship climbs, the blacker the sky, the more stars, the lower the earth
  g.drawImage(skyAt(['0', '0', 'I', 'H', 'v', 'u', 't'], [0, 0.25, 0.45, 0.6, 0.72, 0.8, 0.86], [0, 0.42, 0.6, 0.72, 0.82, 0.88, 0.93], t), 0, 0);
  tile(stars('sx-stars', 160, 120, ['6', '7', '5', '4']), cam * 0.015, 0);
  if (t > 0.3) { const n = 40 + Math.round(Math.min(1, (t - 0.3) / 0.6) * 8) * 20; tile(stars('sx-stars2-' + n, n, 150, ['4', '5', '6']), cam * 0.01 + 200, 0); }
  // the aurora: two curtains that ripple slowly (こあ2 2026-12-16「5面のオーロラがおとなしくなってしまった」): a bright green lower
  // hem, folds of rays standing up out of it that brighten and fade as they drift along, green going to violet at the top.
  // See-through (bitbox-spec §2): each dot's opacity, the stars showing through, laid on with 'screen'
  const ab = pix('aurora', W, 112);
  for (let k = 1; k >= 0; k--) for (let x = 0; x < W; x += 1) {
    const xx = x + cam * 0.05, base = 44 + k * 24 + Math.sin(xx / 40 + f / 160 + k) * 10 + Math.sin(x / 13 + f / 70) * 2;
    const ray = Math.max(0, 0.5 + 0.5 * Math.sin(xx * 0.43 + f / 11 + k * 2) * Math.sin(xx * 0.13 - f / 23 + k)), fold = 0.5 + 0.5 * Math.sin(xx / 9 + f / 40);
    const H = (16 + Math.sin(x / 27 + f / 90) * 6) * (0.55 + 0.9 * ray), amp = (0.85 - k * 0.25) * (0.6 + t * 0.6) * (0.55 + 0.45 * fold);
    for (let d = -2; d < H; d++) {
      const q = Math.max(0, d) / H, a = (d < 0 ? 0.35 : Math.pow(1 - q, 1.2)) * amp * (0.6 + 0.6 * ray);
      if (a > 0.02) ab.px(x, base - d, d < 2 ? 'B' : q < 0.5 ? 'C' : q < 0.75 ? 'y' : 'w', Math.min(1, a * (q > 0.5 ? 0.8 : 1.15)));
    }
  }
  ab.put(0, 0, 'screen');
  // the curve of the earth: a thin bright rim, the blue below, clouds on it scrolling slowly
  marks('strato', 0, cam, f, S);
  // (the earth itself changes only with how low it has sunk: drawn once for each step of that)
  const R = 1400, cy = PH - 18 + R + Math.round(t * 14), ey = cy - R - 2;
  D.g.drawImage(strip('sx-earth' + cy, W, PH - ey, g => {
    g.translate(0, -ey);
    for (let x = 0; x < W; x++) { const dx = x - 160, top = Math.round(cy - Math.sqrt(R * R - dx * dx)); D.px(x, top - 2, 'x'); D.px(x, top - 1, '7'); for (let y = top; y < PH; y++) D.px(x, y, y - top < 3 ? 'y' : dith(x, y, (y - top) / 22) ? 'A' : 'z'); }
  }), 0, ey);
  const eb = pix('earth', W, PH);
  for (let x = 0; x < W; x++) {
    const dx = x - 160, top = Math.round(cy - Math.sqrt(R * R - dx * dx));
    for (let j = 0; j < 3; j++) { const u = x + cam * 0.1 + j * 97; if (hsh(Math.floor(u / 9), j) > 0.55) { const yy = top + 5 + j * 5 + (Math.floor(u / 9) % 3); if (yy < PH) eb.px(x, yy, (u | 0) % 3 ? '6' : '5'); } }
  }
  eb.put(0, 0);
  marks('strato', 1, cam, f, S);
  // wisps of high cloud
  tile(strip('sx-wisp', 700, 60, () => { for (let i = 0; i < 12; i++) { const x = hsh(i, 91) * 700, y = 10 + hsh(i, 92) * 40, w = 40 + hsh(i, 93) * 90; for (let k = 0; k < w; k += 1) if (dith(Math.round(x + k), y | 0, 0.5 * Math.sin(k / w * Math.PI))) D.px(x + k, y + Math.sin(k / 15) * 2, 's'); } }), cam * 0.5, 96);
}
function stratoFront(cam, f, t, rc) {
  for (let i = 0; i < 18; i++) { const x = ((hsh(i, 95) * 400 - cam * 1.5 - f * 0.4) % 360 + 360) % 360 - 20, y = 20 + hsh(i, 96) * 180; if (((f >> 2) + i) % 5 === 0) { D.px(x, y, '7'); D.px(x - 1, y, '6'); D.px(x + 1, y, '6'); } else D.px(x, y, '6'); }
}

/* ============ LANDMARKS: what the voyage passes (claude/bitbox-zeppelin-spec.md §5) ============
   Every stage passes its own three set pieces, one in each third, the last one standing behind the boss. A landmark sits at
   a camera position X with a parallax p: it comes in at the right edge when the camera reaches X and crosses at p × the
   scroll (the far ones crawl, the near ones sweep by). The still parts are drawn once into a canvas; lights, fire, water,
   smoke and trains move every frame. They take the light of their sky and stay darker than anything that shoots. */
const ln = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) D.px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); };
const at = (X, p, w, cam) => { const sx = W + (X - cam) * p; return sx >= W || sx + w <= 0 ? null : Math.round(sx); };
// a sky that moves with the voyage: the same colours, the stops sliding from s0 to s1 (in 12 cached steps)
function skyAt(cols, s0, s1, t) { const q = Math.round(t * 12) / 12; return vgrad(W, PH, cols, s0.map((v, i) => Math.round((v + (s1[i] - v) * q) * 1000) / 1000)); }
// a lattice leg from (x0,y0) up to (x1,y1), w wide, cross-braced
function lattice(x0, y0, x1, y1, w0, w1, c, step) {
  const n = Math.max(2, Math.round(Math.abs(y0 - y1) / step));
  for (let i = 0; i <= n; i++) {
    const a = i / n, x = x0 + (x1 - x0) * a, y = y0 + (y1 - y0) * a, w = w0 + (w1 - w0) * a;
    if (i < n) { const b = (i + 1) / n, xb = x0 + (x1 - x0) * b, yb = y0 + (y1 - y0) * b, wb = w0 + (w1 - w0) * b; ln(x - w, y, xb + wb, yb, c); ln(x + w, y, xb - wb, yb, c); }
    D.rect(x - w, y, w * 2 + 1, 1, c);
  }
  ln(x0 - w0, y0, x1 - w1, y1, c); ln(x0 + w0, y0, x1 + w1, y1, c);
}
// an airship hull along x0..x1 (nose at the right), the centre line tipped by `tilt` per px; per-pixel colour by fn(k, x, y)
// where k runs 0 (top) .. 1 (keel). Returns the centre/half-height functions.
function hull(x0, x1, cy0, ry, tilt, fn, skip, bluff) {
  const cx = (x0 + x1) / 2, rx = (x1 - x0) / 2, cyAt = x => cy0 + (x - cx) * tilt, hhAt = x => { const u = (x - cx) / rx; return Math.abs(u) > 1 ? 0 : Math.round(ry * Math.pow(1 - u * u, bluff || 0.42)); };
  for (let x = x0; x <= x1; x++) { if (skip && skip(x)) continue; const hh = hhAt(x), cy = cyAt(x); for (let y = -hh; y <= hh; y++) { const c = fn((y + hh) / (2 * hh + 0.01), x, Math.round(cy + y)); if (c) D.px(x, cy + y, c); } }
  return { cyAt, hhAt };
}

/* ---- SUNSET CLOUDSEA: a derelict giant, the island with the lighthouse, the mooring mast of the outer port ---- */
let WRECK;
function wreckArt() {
  return strip('lm-wreck', 250, 96, () => {
    const bare = x => x < 100 || (x < 124 && hsh(x >> 2, 3) > 0.42);
    // tears in the skin (the frame shows through: a ring every 9 px, the sky between)
    const tear = (x, y) => { for (const [tx, ty, r] of [[150, 30, 6], [188, 44, 5], [132, 50, 4], [214, 34, 3]]) if ((x - tx) ** 2 + ((y - ty) * 1.6) ** 2 < r * r) return x % 9 === 0 || y === ty ? 'H' : 0; return -1; };
    WRECK = hull(36, 246, 40, 24, -0.07, (k, x, y) => { const tr = tear(x, y); if (tr !== -1) return tr; return k < 0.07 ? 's' : k < 0.16 ? 't' : k < 0.36 ? (dith(x, y, (k - 0.16) * 5) ? 'v' : 'u') : x % 16 === 0 ? 'H' : k > 0.86 ? 'H' : 'v'; }, bare, 0.5);
    const { cyAt, hhAt } = WRECK;
    // the bare stern: the rings, the spine and keel, the girders dotted
    for (let x = 36; x <= 124; x++) {
      if (!bare(x)) continue;
      const hh = hhAt(x), cy = cyAt(x);
      D.px(x, cy - hh, 'u'); D.px(x, cy + hh, 'v');
      if (x % 9 === 0) for (let y = -hh; y <= hh; y++) D.px(x, cy + y, y < -hh * 0.45 ? 'u' : 'v');
      if ((x & 1) === 0) { D.px(x, cy - Math.round(hh * 0.5), 'H'); D.px(x, cy + Math.round(hh * 0.45), 'H'); D.px(x, cy, 'v'); }
    }
    // the rags of fabric hanging off the break
    for (const [x, l] of [[102, 10], [108, 16], [114, 7], [121, 12], [127, 6], [94, 5]]) { const y0 = cyAt(x) + hhAt(x); for (let y = 0; y < l; y++) D.px(x + Math.round(Math.sin(y / 3 + x) * 1.2), y0 + y, y < l - 2 ? 'v' : 'H'); }
    // the tail: the upper fin torn to its ribs, the lower one snapped and hanging
    const ty = cyAt(44), th = hhAt(44);
    for (let i = 0; i < 4; i++) ln(44 + i * 6, ty - th, 30 + i * 5, ty - th - 20 + i * 4, i ? 'H' : 'v');
    ln(30, ty - th - 20, 50, ty - th - 9, 'v'); ln(30, ty - th - 20, 44, ty - th, 'v');
    for (let i = 0; i < 9; i++) D.rect(32 + i, ty + th + 2 + i * 1.6, 7, 2, i < 2 ? 'u' : 'v');
    // the gondola, hung by the one cable left, tipped down at the stern
    const gx = 150, gy = cyAt(162) + hhAt(162) + 6;
    ln(gx + 4, gy, gx + 8, gy - 6, 'H'); ln(gx + 24, gy - 3, gx + 22, gy - 7, 'H');
    for (let i = 0; i < 28; i++) { const top = gy + Math.round((28 - i) * 0.16); D.rect(gx + i, top, 1, 8, 'v'); D.px(gx + i, top, 'u'); if (i % 4 === 2) D.px(gx + i, top + 3, i === 14 ? 'n' : 'I'); }
    // two engine pods, one prop blade left on each
    for (const ex of [118, 206]) { const ey = cyAt(ex) + hhAt(ex) + 2; ell(ex, ey, 7, 3, 'v'); D.rect(ex - 6, ey - 3, 10, 1, 'u'); ln(ex - 8, ey, ex - 9, ey - 7, 'H'); }
  });
}
function wreckMark(cam, f) {
  const sx = at(93, 0.45, 250, cam); if (sx == null) return;
  const sy = 50 + (cam - 93) * 0.014 + Math.sin(f / 80) * 1.5, c = wreckArt();
  D.g.drawImage(c, sx, Math.round(sy));
  // smoke still curling up from the break
  for (let j = 0; j < 9; j++) { const a = (f * 0.25 + j * 11) % 99; puff(sx + 112 - a * 0.35 + Math.sin(a / 8 + j) * 2, sy + WRECK.cyAt(112) - WRECK.hhAt(112) - a * 0.55, 2 + a / 16, 'v', 'u', a < 40 ? 0 : (a - 40) / 59); }
}
function isleArt() {
  return strip('lm-isle', 150, 110, () => {
    const c = 72, hw = 62, top = 34;
    for (let x = c - hw; x <= c + hw; x++) {
      const u = (x - c) / hw, edge = 1 - u * u, t = top + Math.round(Math.sin(x / 9) * 1.4 + (hsh(x >> 3, 5) - 0.5) * 2);
      const bot = top + 5 + Math.round(edge * 62 * (0.7 + hsh(x >> 2, 6) * 0.4));
      for (let y = t; y <= bot; y++) {
        const d = y - t, band = ((y + Math.round(Math.sin(x / 7) * 2)) >> 3) & 1, lit = u > 0.25 + d * 0.006;
        D.px(x, y, d < 1 ? 'h' : d < 3 ? 'i' : d < 5 ? 'j' : lit ? (band ? 't' : 'u') : u > 0.05 && dith(x, y, (u - 0.05) * 5) ? 'u' : band ? 'H' : 'v');
      }
      if (hsh(x, 7) > 0.8) { const l = 3 + hsh(x, 8) * 9; for (let y = 0; y < l; y++) D.px(x, bot + y, 'H'); }   // roots
    }
    // trees and a cottage on the grass
    for (const [x, r] of [[26, 6], [36, 8], [48, 5], [112, 6], [122, 4]]) { D.rect(x, top - 4, 1, 5, 'j'); ell(x, top - r, r, r * 0.8, 'j'); ell(x + 1, top - r - 1, r - 2, r * 0.6, 'i'); D.px(x + 2, top - r - 2, 'h'); }
    D.rect(62, top - 9, 16, 9, 'E'); D.rect(62, top - 9, 3, 9, 'F'); for (let i = 0; i < 6; i++) D.rect(60 + i, top - 10 - i, 20 - i * 2, 1, i < 2 ? 'e' : 'd'); D.rect(68, top - 6, 3, 3, 'n'); D.rect(73, top - 5, 2, 5, 'F');
    // the lighthouse: white and red bands, a gallery, the lamp room
    const lx = 96;
    for (let y = 0; y < 36; y++) { const w = Math.round(4 + y * 0.09); D.rect(lx - w, top - 1 - y, w * 2 + 1, 1, ((y >> 3) & 1) ? 'q' : 'D'); D.px(lx - w, top - 1 - y, ((y >> 3) & 1) ? 'r' : 'E'); }
    D.rect(lx - 6, top - 38, 13, 2, 'I'); D.rect(lx - 3, top - 44, 7, 6, 'I'); D.rect(lx - 2, top - 43, 5, 4, 'l');
    for (let i = 0; i < 4; i++) D.rect(lx - 3 + i, top - 45 - i, 7 - i * 2, 1, 'q');
  });
}
function isleMark(cam, f) {
  const sx = at(884, 0.55, 150, cam); if (sx == null) return;
  const sy = 44 + Math.round(Math.sin(f / 110) * 2), top = sy + 34;
  // the waterfall off the left rim, down into the cloud sea (behind the island)
  for (let y = top + 2; y < PH - 36; y++) {
    const d = y - top, w = 3 + Math.floor(d / 30), x0 = sx + 14 - Math.floor(d / 40);
    for (let x = 0; x < w; x++) { const st = ((y - f * 2 + x * 5) % 9); if (x === 0 || x === w - 1) { if (dith(x0 + x, y, 0.5)) D.px(x0 + x, y, 't'); } else D.px(x0 + x, y, st < 2 ? 'G' : st < 5 ? 's' : 't'); }
  }
  for (let j = 0; j < 5; j++) { const a = (f * 0.4 + j * 9) % 45; puff(sx + 12 + j * 3 - 6, PH - 40 - a * 0.3, 3 + a / 10, 's', 'D', a / 45); }
  D.g.drawImage(isleArt(), sx, sy);
  // the lamp turns: a beam that swings out to one side and back
  const ph = f / 44, s = Math.sin(ph), L = Math.round(52 * Math.abs(s)), lx = sx + 96, ly = sy + 34 - 41;
  if (Math.cos(ph) > -0.3) { zCone(lx, ly, s >= 0 ? 0 : Math.PI, L, 1, 0.13, BEAM_SOFT, 0.75); zGlow(lx, ly, 6 + 4 * Math.max(0, Math.cos(ph)), [[0, 'D', 0.7], [1, 'm', 0]], 1.4); }   // (translucent: bitbox-spec §2)
  // gulls about the island
  for (let i = 0; i < 4; i++) { const a = f / (60 + i * 9) + i * 1.7, x = sx + 72 + Math.cos(a) * (44 + i * 7), y = sy + 14 + Math.sin(a) * 9 + i * 3, w = ((f >> 3) + i) & 1; D.px(x - 1, y - w, 'v'); D.px(x, y, 'v'); D.px(x + 1, y - w, 'v'); }
}
function mastArt() {
  return strip('lm-mast', 110, 150, () => {
    lattice(40, 150, 40, 22, 11, 4, 'I', 9);
    for (let y = 26; y < 150; y += 2) D.px(40 + Math.round(4 + (y - 22) / 128 * 7), y, 'v');   // the sun's side of the legs
    D.rect(28, 20, 25, 3, 'I'); D.rect(28, 20, 25, 1, 'v'); D.rect(38, 8, 4, 12, 'I'); D.rect(39, 4, 2, 4, 'I');
    // a moored blimp, nose to the mast, riding the wind
    hull(44, 104, 18, 8, 0.05, (k, x, y) => k < 0.18 ? 'u' : k < 0.4 ? (dith(x, y, (k - 0.18) * 4.5) ? 'v' : 'u') : x % 12 === 0 ? 'I' : 'v');
    for (let i = 0; i < 4; i++) ln(100 - i * 2, 18 - 2 + i * 2, 108, 10 + i * 5, 'I');
    D.rect(66, 27, 14, 4, 'I'); D.px(70, 28, 'n'); D.px(74, 28, 'n');
    // the cargo booms and their hooks
    ln(40, 60, 14, 52, 'I'); ln(14, 52, 14, 74, 'H'); D.rect(12, 74, 5, 3, 'H');
    ln(40, 96, 66, 90, 'I'); ln(66, 90, 66, 104, 'H'); D.rect(63, 104, 7, 5, 'v'); D.rect(63, 104, 7, 1, 'u');
  });
}
function mastMark(cam, f) {
  const sx = at(1644, 0.8, 110, cam); if (sx == null) return;
  const sy = PH - 132;
  D.g.drawImage(mastArt(), sx, sy);
  if ((f >> 4) & 1) { D.px(sx + 40, sy + 3, 'p'); D.px(sx + 39, sy + 3, 'q'); D.px(sx + 41, sy + 3, 'q'); }
  // the signal flags from the masthead to the boom, fluttering
  for (let i = 0; i < 9; i++) { const a = i / 9, x = sx + 40 - a * 26, y = sy + 8 + a * 46 + Math.sin(a * Math.PI) * 6, wv = Math.round(Math.sin(f / 6 + i)); D.px(x, y, 'I'); D.rect(x - 1, y + 1, 3, 3 + wv, 'pmxCl'[i % 5]); D.px(x, y + 4 + wv, 'pmxCl'[i % 5]); }
}

/* ---- STORM FRONT: the lighthouse rock, a ship going down in flames, the eye of the storm ---- */
function rockArt(lit) {
  const c = lit ? ['3', '4', '5', '6'] : ['0', '1', '2', '3'];
  return strip('lm-rock' + lit, 120, 190 + LH.off, g => { g.translate(0, LH.off);   // (room above the crown for the tower)
    // a sea stack: a flat crown, sheer sides that flare out at the foot, lit from the left by the lightning; strata cracks
    for (let x = 4; x < 116; x++) {
      const u = (x - 58) / 54, au = Math.abs(u); if (au > 1) continue;
      const top = 64 + Math.round(Math.max(0, au - 0.22) ** 1.3 * 150 + (hsh(x >> 2, 9) - 0.5) * 6 + (hsh(x >> 3, 10) - 0.5) * 6);
      for (let y = Math.max(0, top); y < 190; y++) {
        const crack = ((y + Math.round(Math.sin(x / 6) * 2) + (x >> 4) * 5) % 13) === 0, d = y - top;
        const sh = u + (hsh(x, y >> 3) - 0.5) * 0.12;
        D.px(x, y, d < 1 ? c[3] : d < 3 && sh < 0.2 ? c[2] : crack ? c[0] : sh < -0.45 ? (dith(x, y, (sh + 0.75) * 2.5) ? c[1] : c[2]) : sh < 0.25 ? c[1] : dith(x, y, (sh - 0.25) * 2) ? c[0] : c[1]);
      }
    }
    // the lighthouse (こあ2 2026-12-16「灯台のグラフィックをリアルな感じに」): a tall tapering masonry tower in two red bands,
    // rounded by the light from the left (the lightning) and dark on the right, with its stone courses, slit windows on a
    // spiral, the door; the gallery with its railing; the lantern (drawn live, LH) under a dome with a vent ball and the rod.
    // Beside it the keeper's cottage, its window lit and its chimney.
    const T = lit ? ['6', '5', '4', '3'] : ['4', '3', '2', '1'], R = lit ? ['p', 'q', 'r', 'f'] : ['q', 'r', 'f', '0'], cx = LH.x;
    const tone = (x, y, u, cols) => { const v = 0.15 + u * 0.55 + (y & 1 ? 0 : 0.02); const i = v < 0 ? 0 : v > 0.99 ? 3 : v * 4; const f = i - (i | 0); return cols[Math.min(3, (i | 0) + (dith(x, y, f) ? 1 : 0))]; };
    for (let y = LH.top; y < 66; y++) {
      const a = (y - LH.top) / (66 - LH.top), r = 4.6 + a * 4.4, band = (y >= 27 && y < 34) || (y >= 45 && y < 52);
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const u = (x - cx) / r; if (Math.abs(u) > 1) continue;
        let c = tone(x, y, u + 0.18, band ? R : T);
        if (Math.abs(u) > 0.86) c = (band ? R : T)[3];
        if ((y - LH.top) % 4 === 3 && Math.abs(u) < 0.8 && dith(x, y, 0.5)) c = (band ? R : T)[Math.min(3, (band ? R : T).indexOf(c) + 1)];   // the courses
        D.px(x, y, c);
      }
    }
    // slit windows up a spiral, one lit by the stair lamp; the door at the foot
    for (const [wy, wu] of [[22, -0.2], [41, 0.25], [52, -0.35]]) { const r = 4.6 + (wy - LH.top) / (66 - LH.top) * 4.4, wx = Math.round(cx + wu * r); D.rect(wx, wy, 2, 4, '0'); if (wy === 41) { D.px(wx, wy + 1, 'n'); D.px(wx, wy + 2, 'o'); } D.px(wx, wy - 1, T[0]); }
    D.rect(cx - 2, 59, 5, 7, '0'); D.rect(cx - 1, 60, 3, 6, 'e'); D.px(cx - 1, 60, 'd'); D.rect(cx - 3, 58, 7, 1, T[1]);
    // the gallery: a deck wider than the tower, its edge catching the light, railing posts and the top rail
    D.rect(cx - 8, LH.top - 1, 17, 2, T[2]); D.rect(cx - 8, LH.top - 1, 17, 1, T[1]); D.rect(cx - 7, LH.top + 1, 15, 1, '0');
    for (let x = cx - 8; x <= cx + 8; x += 2) D.rect(x, LH.top - 5, 1, 4, x < cx ? T[2] : T[3]);
    D.rect(cx - 8, LH.top - 5, 17, 1, T[2]);
    // the dome over the lantern, the vent ball, the lightning rod
    for (let i = 0; i < 4; i++) { const w = [5, 5, 4, 2][i]; for (let x = -w; x <= w; x++) D.px(cx + x, LH.ly - 6 - i, x < -1 ? T[2] : x < 2 ? T[3] : '0'); }
    D.rect(cx - 1, LH.ly - 12, 3, 2, T[3]); D.px(cx - 1, LH.ly - 12, T[1]); D.rect(cx, LH.ly - 17, 1, 5, '0'); D.px(cx, LH.ly - 18, T[2]);
    // the keeper's cottage against the foot of the tower: stone walls, a pitched slate roof, the chimney, a lit window
    D.rect(66, 57, 14, 9, T[2]); D.rect(66, 57, 3, 9, T[1]); D.rect(77, 57, 3, 9, T[3]);
    for (let i = 0; i < 6; i++) D.rect(64 + i, 56 - i, 18 - i * 2, 1, i ? '1' : '0'); D.rect(65, 56, 16, 1, T[3]);
    D.rect(76, 47, 3, 6, T[3]); D.rect(76, 47, 1, 6, T[2]); D.rect(75, 46, 5, 1, '0');
    D.rect(70, 59, 4, 4, '0'); D.rect(71, 60, 2, 2, 'm'); D.px(71, 60, 'l'); D.px(72, 61, 'n');
  });
}
// the lantern: where it stands on the rock (strip coordinates) — the tower's top (gallery) and the lamp
const LH = { x: 56, top: 15, ly: 9, off: 18 };
function rockMark(cam, f, S) {
  const sx = at(144, 0.45, 120, cam); if (sx == null) return;
  const lit = S && S.storm > 0 ? 1 : 0, sy = PH - 188 - LH.off;
  // the light goes round: s is the beam's sideways reach, c whether it faces us (c > 0) or turns away behind the tower
  // the lens turns round and round (こあ2 2026-12-16「2面灯台：ぐるぐる回ってる感じにしたい」): two beams back to back, one 3.4 s
  // turn; each swings out to one side, shortens and flares as it comes round at us, swings out the other side, and goes on
  // round behind the tower dimmer and tilted up (the far side), so one is always coming while the other goes. ph: the
  // turn; for a beam, s is its sideways reach and c whether it faces us (c > 0) or points away
  const ph = f / 33, lx = sx + LH.x, ly = sy + LH.off + LH.ly;
  const BM = [0, Math.PI].map(o => ({ s: Math.cos(ph + o), c: Math.sin(ph + o) })), face = Math.max(...BM.map(b => Math.max(0, b.c) ** 3));
  D.g.drawImage(rockArt(lit), sx, sy);
  // the beam: a cone of light from the lens, widening and fading with distance, brightest along its axis; foreshortened as it
  // swings toward us. Translucent (こあ2 2026-12-16「半透明で光を実装しても良い」): the light is added over the night with
  // 'screen', so the rock, the cloud and the rain show through it; nested cones, each fading along its length, make the soft edge
  const g = D.g; g.save(); g.globalCompositeOperation = 'screen';
  for (const { s, c } of BM) {
    const L = 24 + 206 * Math.abs(s), dir = Math.sign(s) || 1, k0 = 0.62 - 0.32 * Math.max(0, -c), spread = 0.11 + 0.12 * (1 - Math.abs(s));
    const x0 = lx + dir * 3, x1 = lx + dir * L, y1 = ly + L * (0.035 + 0.06 * c);   // (toward us it dips a little, away it lifts)
    for (const [wk, ak, col] of [[1.35, 0.07, '5'], [1.1, 0.08, '5'], [0.85, 0.1, 'E'], [0.62, 0.12, 'E'], [0.42, 0.16, 'D'], [0.24, 0.2, 'D'], [0.1, 0.3, '7']]) {
      const h0 = 1.5 * wk + 0.5, h1 = (1.2 + L * spread) * wk, gr = g.createLinearGradient(x0, ly, x1, y1);
      gr.addColorStop(0, rgba(col, k0 * ak * 1.7)); gr.addColorStop(0.35, rgba(col, k0 * ak)); gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x0, ly - h0); g.lineTo(x1, y1 - h1); g.lineTo(x1, y1 + h1); g.lineTo(x0, ly + h0); g.closePath(); g.fill();
    }
  }
  // the glow round the lantern, a great flare when a beam looks straight at us
  const gr = 6 + face * 14;
  g.save(); g.translate(lx + 0.5, ly + 0.5); g.scale(1.6, 1);
  const hal = g.createRadialGradient(0, 0, 0, 0, 0, gr); hal.addColorStop(0, rgba('D', 0.55 + 0.4 * face)); hal.addColorStop(0.4, rgba('E', 0.25 + 0.3 * face)); hal.addColorStop(1, rgba('6', 0));
  g.fillStyle = hal; g.fillRect(-gr, -gr, gr * 2, gr * 2); g.restore();
  if (face > 0.25) { const w = face * 40, fl = g.createLinearGradient(lx - w, 0, lx + w, 0); fl.addColorStop(0, rgba('D', 0)); fl.addColorStop(0.5, rgba('7', face)); fl.addColorStop(1, rgba('D', 0)); g.fillStyle = fl; g.fillRect(lx - w, ly, w * 2 + 1, 1); g.globalAlpha = 0.4; g.fillRect(lx - w * 0.5, ly - 1, w + 1, 3); }
  g.restore();
  // the lantern room: the lamp behind the glazing, the astragals over it
  D.rect(lx - 4, ly - 5, 9, 8, face > 0.4 ? 'D' : 'l'); D.rect(lx - 2, ly - 3, 5, 4, face > 0.1 ? '7' : 'D');
  for (const { s, c } of BM) if (c > -0.2) { const px = Math.round(lx - s * 3.5); D.rect(px - 1, ly - 4, 2, 6, c > 0.6 ? '7' : 'D'); }   // the bull's-eye of each lens panel crossing the glazing as it turns
  for (const dx of [-4, -1, 2, 4]) D.rect(lx + dx, ly - 5, 1, 8, '0'); D.rect(lx - 4, ly - 1, 9, 1, '0'); D.rect(lx - 5, ly + 3, 11, 1, '0');
  // the cloud breaking on the rock
  for (let j = 0; j < 6; j++) { const a = (f * 0.7 + j * 13) % 60; puff(sx + 20 + j * 16 + Math.sin(j) * 6, PH - 46 - a * 0.5, 3 + a / 12, lit ? '5' : '3', lit ? '6' : '4', a / 60); }
}
function burnArt() {
  return strip('lm-burn', 200, 90, () => {
    const broken = x => x > 78 && x < 92;
    const H = hull(8, 196, 40, 18, 0.2, (k, x, y) => k < 0.12 ? '3' : k < 0.35 ? (dith(x, y, (k - 0.12) * 4.3) ? '1' : '2') : x % 14 === 0 ? '0' : '1', broken);
    // the twisted girders at the break, the gondola, a fin
    for (let x = 79; x < 92; x += 3) { const cy = H.cyAt(x), hh = H.hhAt(x); ln(x, cy - hh, x + 2, cy - hh * 0.2, '2'); ln(x + 1, cy + hh * 0.3, x - 1, cy + hh, '1'); }
    D.rect(120, H.cyAt(126) + H.hhAt(126) + 2, 26, 6, '1'); for (let i = 0; i < 5; i++) D.px(123 + i * 5, H.cyAt(126) + H.hhAt(126) + 4, i === 2 ? 'o' : '0');
    for (let i = 0; i < 10; i++) D.rect(4 + i, H.cyAt(14) - H.hhAt(14) - 12 + i, 3, 12 - i, '1');
  });
}
// the fire on the burning ship (こあ2 2026-12-16「オレンジ色に爆発しているグラフィックをよりリアルな燃えている感じに」): no more
// round blobs — flames that rise out of the broken back and run along the top of the envelope, each tongue torn by noise
// that climbs as it burns, white-yellow at the root, orange, a dark red at the tips that turns to soot; they lean back with
// the wind (as the smoke does), and the hull around the break takes their flickering light. The fire is worked out in
// BURN_N frames that loop (the noise is tiled in y and climbs exactly one tile in a loop), one frame a canvas the first time
// it is needed (in ship coordinates from BURN_O); the sparks are drawn live.
const BURN_N = 40, BURN_O = [54, -40], BURN_W = 110, BURN_H = 116, BURN_TILE = 6;
let BURN_E = null, BURN_MASK = null;   // (BURN_HEAT below)
const burnHull = () => { const cx = 102, rx = 94, cyAt = x => 40 + (x - cx) * 0.2, hhAt = x => { const u = (x - cx) / rx; return Math.abs(u) > 1 ? 0 : Math.round(18 * Math.pow(1 - u * u, 0.42)); }; return { cyAt, hhAt }; };
function burnEmitters() {
  if (BURN_E) return BURN_E;
  const { cyAt, hhAt } = burnHull(), E = [];
  // the break: the girders burn from the keel up, the fiercest of it
  for (let x = 79; x <= 91; x += 2) { const cy = cyAt(x), hh = hhAt(x); for (const k of [0.55, 0.1, -0.35, -0.8]) E.push({ x, y: cy - hh * k, s: 0.42, w: 3.2, h: 30 + (0.55 - k) * 12 }); }
  // the torn edges of the envelope either side of it
  for (const x of [74, 77, 93, 96]) E.push({ x, y: cyAt(x) - hhAt(x) + 1, s: 0.75, w: 3, h: 26 });
  // the fire running aft along the top of the envelope, lower and patchier as it goes
  for (let x = 99; x <= 146; x += 3) { const a = (x - 99) / 47; E.push({ x, y: cyAt(x) - hhAt(x) + 1, s: (0.85 - a * 0.5) * (0.75 + 0.5 * hsh(x, 31)), w: 2.4, h: 22 - a * 12 }); }
  // and forward of it a little, where it has only just caught
  for (let x = 62; x <= 71; x += 3) E.push({ x, y: cyAt(x) - hhAt(x) + 1, s: 0.35 + 0.25 * hsh(x, 32), w: 2, h: 10 });
  return (BURN_E = E);
}
// value noise on a lattice that wraps every `py` cells in y (so the climbing flames loop)
const wnoise = (x, y, py, sd) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hsh(a * 131 + (((b % py) + py) % py) * 977, sd);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
};
// how hot each pixel of the fire's box burns, still (the sway of a frame shifts where it is read): the emitters' flames, each
// a narrowing column that leans back with the wind and dies away with height. Worked out once.
let BURN_HEAT = null;
function burnHeat() {
  if (BURN_HEAT) return BURN_HEAT;
  const E = burnEmitters(), [ox, oy] = BURN_O, H = new Float32Array(BURN_W * BURN_H);
  for (let py = 0; py < BURN_H; py++) for (let px = 0; px < BURN_W; px++) {
    const x = px + ox, y = py + oy; let heat = 0;
    for (const e of E) {
      const up = e.y - y; if (up < -3 || up > e.h * 1.5) continue;
      const a = Math.max(0, up) / e.h, dx = x - e.x - 0.42 * Math.max(0, up), w = e.w * (1 + a * 0.25);
      if (Math.abs(dx) > w * 3) continue;
      heat += e.s * Math.exp(-(dx * dx) / (w * w)) * (up < 0 ? 1 + up / 3 : Math.max(0, 1 - a) ** 0.9);
    }
    H[py * BURN_W + px] = heat;
  }
  return (BURN_HEAT = H);
}
function burnFrame(k) {
  return imgStrip('lm-burnf' + k, BURN_W, BURN_H, P => {
    const [ox, oy] = BURN_O, ph = k / BURN_N, { cyAt, hhAt } = burnHull();
    // the hull's pixels, for the firelight (the ship's own canvas)
    if (!BURN_MASK) { const c = burnArt(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; BURN_MASK = { w: c.width, h: c.height, a: x => 0 }; BURN_MASK.at = (x, y) => x >= 0 && y >= 0 && x < c.width && y < c.height && d[(y * c.width + x) * 4 + 3] > 0; }
    const HEAT = burnHeat(), glow = 0.8 + 0.2 * Math.sin(ph * Math.PI * 2 * 3) + 0.12 * Math.sin(ph * Math.PI * 2 * 7 + 1);
    for (let py = 0; py < BURN_H; py++) for (let px = 0; px < BURN_W; px++) {
      const x = px + ox, y = py + oy, b = BAYER[(py & 3) * 4 + (px & 3)] / 16;
      // turbulence (stretched upward, so it tears into tongues): two octaves climbing through their tiles once a loop, and a sideways sway that grows with height
      const n1 = wnoise(x * 0.27, y * 0.1 + ph * BURN_TILE, BURN_TILE, 41), n2 = wnoise(x * 0.55 + 7, y * 0.21 + ph * BURN_TILE * 2, BURN_TILE * 2, 43);
      const sway = (wnoise(x * 0.05 + 3, y * 0.07 + ph * BURN_TILE, BURN_TILE, 47) - 0.5) * 9, nz = n1 * 0.65 + n2 * 0.35;
      const hx = Math.round(px - sway * 0.55), heat = hx < 0 || hx >= BURN_W ? 0 : HEAT[py * BURN_W + hx];
      const T = heat * 0.8 * (nz * nz * 2.4 + 0.05) - 0.06;   // squared: the noise tears the sheet of fire into separate tongues
      if (T > 0.14) {   // the flame: white-yellow at the root, then yellow, orange, a deep red at the tips (dithered steps)
        const f = T + (b - 0.5) * 0.12;
        // (far off in the rain (こあ2 2026-12-16「遠景にある感じで」): no white heat, the yellow only in the heart of it, and the
        // thin outer flame let through the dark in a checker so it melts into the night instead of a hard cut-out)
        // (since こあ2 2026-12-16「炎の表現とかも半透明を使って良い」 the thin outer flame is see-through instead of a checker:
        // solid in the heart, the night showing more and more through it toward the tips)
        P(px, py, f > 1.6 ? 'm' : f > 1.05 ? 'n' : f > 0.6 ? 'o' : f > 0.3 ? 'r' : 'f', f > 0.85 ? 1 : Math.min(1, 0.38 + (f - 0.14) * 0.9));
      } else if (T > 0.02 && heat > 0.1) P(px, py, '1', Math.min(0.7, 0.15 + (T - 0.02) * 5));   // soot at the tips, thinning out
      else if (BURN_MASK.at(x, y)) {   // the firelight on the hull: strongest by the break, flickering
        const L = glow * (1.1 * Math.exp(-Math.hypot(x - 85, (y - cyAt(85)) * 1.3) / 16) + 0.5 * Math.exp(-Math.hypot(Math.max(0, x - 96), (y - (cyAt(x) - hhAt(x))) * 2) / 22) * (x > 92 && x < 150 ? 1 : 0)) + (nz - 0.5) * 0.25;
        const g = L + (b - 0.5) * 0.3;
        if (g > 0.2) P(px, py, g > 0.8 ? 'o' : 'd', Math.min(0.7, 0.12 + (g - 0.2) * 0.6));   // (laid over the hull, see-through)
      }
    }
  });
}
function burnMark(cam, f) {
  const X = 739, sx = at(X, 0.4, 200, cam); if (sx == null) return;
  const sy = Math.round(18 + (cam - X) * 0.085), c = burnArt();
  // the smoke goes up behind it in a column, bent back by the wind
  for (let j = 0; j < 16; j++) { const a = (f * 0.5 + j * 8) % 128; puff(sx + 86 + a * 0.4 + Math.sin(a / 10 + j) * 3, sy + 34 - a * 0.7, 3 + a / 10, '1', '2', a < 60 ? 0 : (a - 60) / 68); }
  D.g.drawImage(c, sx, sy);
  D.g.drawImage(burnFrame(((f >> 1) % BURN_N)), sx + BURN_O[0], sy + BURN_O[1]);
  // the glow of the fire in the wet air, added over the ship and its smoke ('screen'), flickering
  { const g = D.g, k = 0.8 + 0.2 * Math.sin(f / 7) + 0.1 * Math.sin(f / 3.1 + 1), cx = sx + 88, cy = sy + 24, r = 54 * (0.95 + 0.05 * k), gl = g.createRadialGradient(cx, cy, 2, cx, cy, r);
    gl.addColorStop(0, rgba('n', 0.42 * k)); gl.addColorStop(0.4, rgba('o', 0.2 * k)); gl.addColorStop(1, rgba('r', 0));
    g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = gl; g.fillRect(cx - r, cy - r, r * 2, r * 2); g.restore(); }
  // sparks: carried up and back on the heat, cooling from yellow to red as they go
  for (let i = 0; i < 12; i++) { const a = (f * (0.9 + hsh(i, 5) * 0.6) + i * 23) % 70, x0 = 78 + hsh(i, 6) * 40; if (a > 60 - hsh(i, 7) * 25) continue; D.px(sx + x0 + a * 0.5 + Math.sin(a / 6 + i) * 2, sy + 18 - a * 0.9 + (x0 - 78) * 0.2, a < 15 ? 'm' : a < 35 ? 'n' : 'o'); }
  // burning scraps falling away from the break
  for (let i = 0; i < 6; i++) { const a = (f * 0.8 + i * 17) % 80; D.px(sx + 84 + Math.sin(i * 2 + a / 9) * 10, sy + 50 + a, a < 30 ? 'n' : a < 55 ? 'o' : 'r'); }
}
function eyeMark(cam, f) {
  const sx = at(1484, 0.3, 200, cam); if (sx == null) return;
  const cx = sx + 100, base = PH - 40, H = base + 6, sb = pix('spout', W, PH);
  // the waterspout: narrow where it touches the cloud floor, opening into the wall cloud; bands wind round it
  for (let y = 0; y < base; y++) {
    const a = 1 - y / H, hw = Math.round(7 + a * a * 86), mid = Math.round(cx + Math.sin(y / 34 + f / 70) * 9 * (1 - a));
    sb.rect(mid - hw, y, hw * 2 + 1, 1, '1'); sb.px(mid - hw, y, '2'); sb.px(mid + hw, y, '0');
    for (let b = 0; b < 4; b++) { const ph = f / 16 + b * 1.57 + y * 0.045, sn = Math.sin(ph); if (Math.cos(ph) > 0) { const x = mid + Math.round(sn * hw * 0.9), w = Math.max(1, Math.round(hw * 0.18 * Math.cos(ph))); sb.rect(x - w, y, w * 2 + 1, 1, b & 1 ? '2' : '3'); } }
  }
  sb.put(0, 0);
  // the wall cloud it hangs from
  D.g.drawImage(strip('lm-wall', 420, 48, () => {
    for (let i = 0; i < 19; i++) { const a = Math.sin(i / 18 * Math.PI), x = 14 + i * 21 + hsh(i, 11) * 8, r = (6 + hsh(i, 12) * 8) + a * 12; ell(x, 10 + a * 10, r * 1.4, r * 0.7, '1'); ell(x - 2, 14 + a * 13, r * 1.1, r * 0.4, '2'); for (let k = -r; k < r; k += 2) if (dith(x + k, 0, 0.5)) D.px(x + k, 14 + a * 13 + r * 0.4, '3'); }
  }), cx - 210, -10);
  // lightning inside the funnel now and then, and the wreckage it carries round
  if (f % 150 < 5) { let x = cx + 10, y = 4; while (y < base - 20) { const nx = x + (hsh(y, f >> 4) - 0.5) * 16; ln(x, y, nx, y + 10, '7'); x = nx; y += 10; } }
  for (let i = 0; i < 9; i++) { const ph = f / (24 + i * 3) + i * 0.7, y = 30 + i * 15, hw = 7 + (1 - y / H) * (1 - y / H) * 86; if (Math.cos(ph) > -0.3) D.rect(cx + Math.sin(ph) * hw * 0.95, y + Math.cos(ph) * 3, 2, 1, i % 3 ? '0' : '4'); }
}

/* ---- RED CANYON: the arch and its train, the oil field, the dam behind the GOLIATH ---- */
function archArt() {
  return imgStrip('lm-arch', 300, 110, P => {
    // two mesas leaning in, joined by a natural bridge; the ledged strata run through both, the left faces catch the sun,
    // the right pillar and the underside of the span fall into shade
    for (let y = 0; y < 110; y++) {
      const L = 38 - y * 0.34 + (hsh(y >> 2, 14) - 0.5) * 5, R = 262 + y * 0.34 + (hsh(y >> 2, 15) - 0.5) * 5;
      for (let x = Math.max(0, Math.round(L)); x < Math.min(300, Math.round(R)); x++) {
        const top = 8 + Math.round((hsh(x >> 3, 13) - 0.5) * 3) + (x < 46 ? Math.round((46 - x) * 0.25) : x > 254 ? Math.round((x - 254) * 0.25) : 0);
        if (y < top) continue;
        const u = (x - 150) / 96, inner = Math.abs(u) < 1, bot = 26 + Math.round((1 - Math.sqrt(Math.max(0, 1 - u * u))) * 84);
        if (inner && y >= bot) continue;
        const edgeL = x - L < 2, edgeR = R - x < 3, under = inner ? bot - y : 99;
        let c;
        if (y - top < 1) c = 'b'; else if (y - top < 2) c = 'c';
        else if (edgeR || under < 2) c = '1';
        else if (edgeL) c = 'c';
        else if (under < 6) c = dith(x, y, 0.75 - under * 0.1) ? 'f' : 'e';
        else c = rockAt(x, y, y + Math.round(Math.sin(x / 19) * 3), clamp((x - 150) / 140 + (inner ? 0.25 - (bot - y) / 120 : 0), 0, 0.75));
        P(x, y, c);
      }
    }
    // cracks down the pillars, lit on one lip; boulders fallen at the feet
    for (let i = 0; i < 9; i++) { let cx = i < 5 ? 14 + hsh(i, 16) * 40 : 236 + hsh(i, 16) * 40; const y0 = 18 + hsh(i, 17) * 30, len = 16 + hsh(i, 18) * 40; for (let y = y0; y < Math.min(108, y0 + len); y++) { cx += (hsh(i * 31 + y, 19) - 0.5) * 1.3; P(cx, y, '1'); P(cx + 1, y, i < 5 ? 'c' : 'e'); } }
  }, () => {
    // the tunnel mouths in each pillar with dressed stone round them, the rails and sleepers along the top
    for (const tx of [40, 260]) { for (let y = 0; y < 10; y++) { const w = Math.round(Math.sqrt(1 - ((9 - y) / 10) ** 2) * 7); D.rect(tx - w - 1, 1 + y, w * 2 + 3, 1, y < 2 ? 'c' : 'e'); D.rect(tx - w + 1, 2 + y, w * 2 - 1, 1, y < 4 ? '1' : 'f'); } D.rect(tx - 1, 2, 3, 1, 'b'); }
    for (let x = 30; x < 270; x += 4) D.rect(x, 10, 2, 2, '1');
    D.rect(30, 9, 240, 1, '9'); D.rect(30, 10, 240, 1, '8');
    // a little trestle signal and a hut on the span
    D.rect(98, 1, 1, 9, '1'); D.rect(96, 1, 5, 2, '1'); D.px(97, 1, 'q'); D.px(99, 1, 'l');
    D.rect(196, 3, 10, 6, '1'); D.rect(197, 4, 8, 5, 'e'); D.rect(195, 2, 12, 2, '1'); D.rect(199, 5, 2, 2, 'n');
  });
}
function archMark(cam, f) {
  const sx = at(149, 0.42, 300, cam); if (sx == null) return;
  const sy = 64; D.g.drawImage(hazed('lm-arch', archArt(), 'c', 0.1, 0.22, 0.3), sx, sy);   // (a little nearer than the walls: a lighter haze)
  // the ore train runs over it, out of one tunnel and into the other
  const g = D.g; g.save(); g.beginPath(); g.rect(sx + 40, 0, 220, PH); g.clip();
  const tx = sx + ((f * 0.55) % 560) - 120, ty = sy + 10;
  for (let k = 0; k < 7; k++) { const x = tx - k * 17; if (k === 0) { D.rect(x, ty - 8, 15, 7, '1'); D.rect(x + 2, ty - 11, 6, 3, '1'); D.rect(x + 10, ty - 12, 3, 4, '1'); D.px(x + 14, ty - 5, 'l'); D.rect(x + 3, ty - 7, 3, 2, 'n'); } else { D.rect(x, ty - 6, 15, 5, 'f'); D.rect(x, ty - 6, 15, 1, 'd'); D.rect(x + 2, ty - 8, 11, 2, k % 2 ? 'o' : '9'); } D.px(x + 3, ty - 1, '0'); D.px(x + 11, ty - 1, '0'); }
  g.restore();
  for (let j = 0; j < 7; j++) { const a = (f * 0.5 + j * 7) % 49, x = tx + 11 - a * 0.9; if (x > sx + 40 && x < sx + 260) puff(x, ty - 13 - a * 0.35, 1.5 + a / 12, '9', '8', a / 49); }
}
function fieldArt() {
  return strip('lm-field', 220, 110, () => {
    // the derricks: a lattice lit on the sunward leg, a crown block, a walkway and a doghouse at the foot
    for (const [x, h] of [[30, 86], [96, 100], [160, 70]]) {
      lattice(x, 108, x, 108 - h, 13, 2, '1', 8); for (let y = 108 - h; y < 108; y += 3) D.px(x + 2 + (108 - y) / h * 11, y, 'e');
      D.rect(x - 4, 106 - h, 9, 3, '1'); D.rect(x - 3, 107 - h, 7, 1, '9'); D.rect(x, 103 - h, 1, 3, '1');
      const wy = 108 - Math.round(h * 0.45); D.rect(x - 9, wy, 19, 2, '1'); for (let k = -9; k < 10; k += 3) D.px(x + k, wy - 2, '1'); D.rect(x - 9, wy - 3, 19, 1, '1');
      D.rect(x + 8, 98, 12, 10, '1'); D.rect(x + 9, 99, 10, 9, 'e'); D.rect(x + 9, 99, 10, 1, 'd'); D.rect(x + 11, 101, 3, 3, 'n'); D.rect(x + 16, 102, 2, 6, 'f');
    }
    // the tanks: round, lit on the left and shaded on the right, banded with rivets, a stair winding up, a vent on the roof
    for (const [x, r] of [[56, 13], [128, 16], [196, 12]]) {
      const h = Math.round(r * 1.6), y0 = 108 - h;
      D.rect(x - r - 1, y0 - 3, r * 2 + 2, h + 3, '1');
      for (let k = 0; k < r * 2; k++) { const u = k / (r * 2); D.rect(x - r + k, y0, 1, h, u < 0.1 ? 'b' : u < 0.3 ? '8' : u < 0.7 ? (dith(x + k, y0 + k, (u - 0.3) * 2) ? '1' : '9') : '1'); }
      ell(x, y0, r, 3, '9'); ell(x - 2, y0 - 1, r - 4, 1.5, '8'); D.rect(x - 1, y0 - 5, 3, 3, '1');
      for (let y = y0 + 5; y < 108; y += 6) { D.rect(x - r, y, r * 2, 1, '1'); for (let k = 2; k < r * 2; k += 4) D.px(x - r + k, y - 1, k < r ? 'b' : '9'); }
      for (let k = 0; k < h; k += 2) D.px(x - r + 2 + Math.round(k / h * r * 1.6), 106 - k, 'n');
      D.rect(x - 4, y0 + 7, 8, 5, '1'); D.rect(x - 3, y0 + 8, 6, 3, x === 128 ? 'q' : '9');
    }
    // the pipes between them, flanged
    D.rect(0, 100, 220, 3, '1'); D.rect(0, 100, 220, 1, 'd'); D.rect(0, 101, 220, 1, 'e'); for (let x = 6; x < 220; x += 18) { D.rect(x, 99, 2, 5, '1'); D.px(x, 99, 'c'); }
    D.rect(70, 91, 44, 3, '1'); D.rect(70, 91, 44, 1, 'd'); D.rect(144, 93, 40, 3, '1'); D.rect(144, 93, 40, 1, 'd');
    // the flare stack, guyed
    D.rect(177, 30, 6, 78, '1'); D.rect(178, 30, 2, 78, '9'); D.rect(180, 30, 1, 78, '8'); for (let y = 36; y < 108; y += 12) { D.rect(175, y, 10, 2, '1'); D.px(176, y, '9'); }
    ln(180, 40, 150, 108, '1'); ln(180, 40, 214, 108, '1');
  });
}
function fieldMark(cam, f) {
  const sx = at(982, 0.6, 220, cam); if (sx == null) return;
  const sy = GROUND - 108;
  // the flare's smoke behind it
  for (let j = 0; j < 8; j++) { const a = (f * 0.45 + j * 10) % 80; puff(sx + 180 - a * 0.6, sy + 20 - a * 0.7, 2 + a / 12, '1', '9', a < 30 ? 0 : (a - 30) / 50); }
  D.g.drawImage(fieldArt(), sx, sy);
  // the flame: a tongue that leans with the wind and flickers
  for (let i = 0; i < 9; i++) { const h = 3 + ((f * 3 + i * 7) % 5), x = sx + 180 - i * 0.6 - Math.round(Math.sin(f / 5 + i) * 1.2), y = sy + 29 - i * 1.6; D.rect(x - 2 + (i >> 2), y - h * 0.3, Math.max(1, 5 - (i >> 1)), 2, i < 3 ? 'l' : i < 6 ? 'm' : 'n'); }
  { const k = 0.85 + 0.15 * Math.sin(f / 4) + 0.08 * Math.sin(f / 1.7); zGlow(sx + 179, sy + 22, 22 * k, [[0, 'l', 0.5 * k], [0.35, 'n', 0.25 * k], [1, 'o', 0]]); }   // its glow (translucent)
  // the pump jacks nod
  for (const [px, ph] of [[8, 0], [74, 1.8], [140, 3.1]]) {
    const a = Math.sin(f / 24 + ph) * 0.28, x = sx + px, y = sy + 92, ex = Math.cos(a) * 12, ey = Math.sin(a) * 12;
    D.rect(x - 1, y, 3, 8, '1'); ln(x - 3, y + 8, x, y, '1'); ln(x + 3, y + 8, x, y, '1');
    ln(x - ex, y - ey, x + ex, y + ey, '1'); D.rect(x + ex - 1, y + ey - 2, 3, 5, '1'); D.px(x + ex, y + ey - 2, 'e'); ln(x + ex, y + ey + 2, x + ex, y + 8, '9');
  }
}
function damArt() {
  return imgStrip('lm-dam', 340, 110, P => {
    // the face in the evening light: warm concrete poured in lifts, shadowed buttresses with lit edges, darker towards the
    // foot, water stains running down from the crest and below each gate
    for (let x = 0; x < 340; x++) {
      const bx = x % 44, stain = hsh(x >> 1, 120) < 0.18 ? 20 + hsh(x >> 1, 121) * 60 : 0, gate = [116, 160, 204].some(g => Math.abs(x - g) < 12 && Math.abs(x - g) > 6);
      for (let y = 0; y < 110; y++) {
        const t = y / 110; let c;
        if (y < 2) c = 'G'; else if (y < 4) c = 'b'; else if (y < 5) c = '1';
        else if (bx === 0) c = 'b'; else if (bx === 1) c = 'G';
        else if (bx < 8) c = bx === 7 ? '1' : dith(x, y, 0.3 + t * 0.5) ? 'f' : 'e';
        else { c = dith(x, y, 0.12 + t * 0.66) ? 'e' : 'F'; if ((y - 5) % 11 === 0) c = 'e'; else if ((y - 5) % 11 === 1 && c === 'F') c = 'G'; if ((bx - 8) % 18 === 0 && ((y - 5) / 11 | 0) % 2 === 0 && dith(x, y, 0.6)) c = 'e'; if ((stain && y < stain && dith(x, y, 0.55)) || (gate && y > 18 && dith(x, y, 0.6))) c = c === 'F' ? 'e' : 'f'; }
        P(x, y, c);
      }
    }
  }, () => {
    // the crest: a parapet with a railing, lamp posts; the gate housings over the spillways with their windows and hoist gear
    for (let x = 0; x < 340; x += 3) D.px(x, -0, '1');
    for (const gx of [116, 160, 204]) { D.rect(gx - 10, 0, 20, 15, '1'); D.rect(gx - 9, 0, 18, 14, 'e'); D.rect(gx - 9, 0, 18, 1, 'G'); D.rect(gx - 9, 1, 2, 13, 'F'); D.rect(gx - 5, 3, 3, 3, '1'); D.rect(gx + 2, 3, 3, 3, '1'); D.px(gx - 4, 4, 'n'); D.px(gx + 3, 4, 'n'); D.rect(gx - 7, 14, 14, 6, '1'); D.rect(gx - 6, 14, 12, 5, 'f'); for (let k = -6; k < 6; k += 2) D.px(gx + k, 16, '9'); }
    for (let x = 20; x < 340; x += 30) D.rect(x, 0, 1, 3, '1');
    // inspection gallery doors and a ladder up one buttress, a pipe at the foot
    for (const [dx, dy] of [[30, 60], [250, 52], [300, 74]]) { D.rect(dx, dy, 6, 9, '1'); D.rect(dx + 1, dy + 1, 4, 8, 'f'); D.px(dx + 4, dy + 5, 'n'); D.rect(dx - 2, dy + 9, 10, 1, '1'); }
    for (let y = 8; y < 108; y += 3) D.rect(268, y, 4, 1, '1'); D.rect(267, 8, 1, 100, '1'); D.rect(272, 8, 1, 100, '1');
    D.rect(0, 100, 340, 4, '1'); D.rect(0, 101, 340, 1, '9'); D.rect(0, 102, 340, 1, '8'); for (let x = 10; x < 340; x += 24) D.rect(x, 99, 2, 6, '1');
  });
}
function damMark(cam, f) {
  const sx = at(1752, 0.4, 340, cam); if (sx == null) return;
  const sy = GROUND - 90;
  D.g.drawImage(hazed('lm-dam', damArt(), 'c', 0.1, 0.22, 0.3), sx, sy);
  // three spillways pour, the water striped down the face catching the sunset, spray at the foot
  // (the water of all three first, in one stamp; the spray of each falls well clear of the next spillway)
  const wb = pix('spill', W, PH);
  for (const gx of [116, 160, 204]) for (let y = sy + 20; y < GROUND; y++) { const w = 5 + ((y - sy) >> 5); for (let x = -w; x <= w; x++) { const st = (y - f * 3 + Math.abs(x) * 3) % 9; wb.px(sx + gx + x, y, Math.abs(x) >= w - 1 ? (dith(sx + gx + x, y, 0.5) ? 'c' : 'b') : st < 2 ? 'a' : st < 5 ? 'b' : 'G'); } }
  wb.put(0, 0);
  for (const gx of [116, 160, 204]) for (let j = 0; j < 4; j++) { const a = (f * 0.6 + j * 11 + gx) % 44; puff(sx + gx + (j - 1.5) * 8, GROUND - 4 - a * 0.4, 3 + a / 8, 'b', 'a', a / 44); }
  for (let x = 20; x < 340; x += 30) if (((f >> 5) + x) % 3) D.px(sx + x, sy - 1, 'l');
}

/* ---- MOONLIT ARMADA: the floating harbour city, a dreadnought sunk in the clouds, the shipyard ---- */
function cityArt() {
  return strip('lm-city', 260, 150, () => {
    // three gas bags hold it up
    for (const [x, y, r] of [[60, 30, 28], [130, 20, 36], [200, 32, 26]]) { ell(x, y, r * 1.5, r * 0.75, '1'); ell(x + 4, y - 3, r * 1.3, r * 0.5, '2'); for (let i = -r; i < r; i += 3) D.px(x + i * 1.3, y - r * 0.75 + Math.abs(i) * 0.3, '4'); for (let k = 0; k < 4; k++) ln(x - r + k * r * 0.66, y + r * 0.7, x - r * 0.6 + k * r * 0.4, 92, '1'); }
    // the skyline on the platform
    for (let i = 0; i < 24; i++) { const x = 20 + i * 9 + (hsh(i, 21) * 4 | 0), h = 14 + hsh(i, 22) * 34 + (i > 8 && i < 15 ? 14 : 0), w = 6 + (hsh(i, 23) * 5 | 0); D.rect(x, 112 - h, w, h, '1'); D.rect(x, 112 - h, w, 1, '3'); for (let y = 114 - h; y < 110; y += 3) for (let q = 1; q < w - 1; q += 2) if (hsh(i * 97 + y, q) > 0.62) D.px(x + q, y, hsh(q, y) > 0.85 ? 'm' : hsh(q, y + 1) > 0.5 ? 'n' : 'o'); }
    D.rect(118, 52, 3, 30, '1'); D.rect(108, 70, 24, 12, '1'); ell(120, 70, 12, 7, '2'); D.rect(119, 46, 1, 6, '1');
    // the platform: a deck, a hull underneath with its ring of lamps
    D.rect(10, 112, 240, 3, '2'); D.rect(10, 112, 240, 1, '4');
    for (let y = 0; y < 30; y++) { const w = Math.round(120 * Math.sqrt(1 - (y / 30) ** 2)); D.rect(130 - w, 115 + y, w * 2, 1, y < 2 ? '3' : '1'); }
    for (let i = 0; i < 18; i++) D.px(24 + i * 12, 118, 'n');
  });
}
function cityMark(cam, f) {
  const sx = at(128, 0.36, 260, cam); if (sx == null) return;
  const sy = 26 + Math.round(Math.sin(f / 140) * 2);
  D.g.drawImage(cityArt(), sx, sy);
  // the windows go out and on, the masts blink red
  for (let i = 0; i < 10; i++) { const k = ((f >> 6) * 7 + i * 13) % 24, x = sx + 22 + k * 9, y = sy + 80 + (hsh(i, f >> 6) * 26 | 0); D.px(x, y, (f >> 6) % 2 ? 'l' : '1'); }
  if ((f >> 4) & 1) { D.px(sx + 119, sy + 46, 'p'); D.px(sx + 33, sy + 70, 'p'); D.px(sx + 210, sy + 76, 'p'); }
}
let SUNK;
function sunkArt() {
  return strip('lm-sunk', 230, 150, () => {
    // the bow of a dreadnought rearing out of the clouds at an angle
    const H = SUNK = hull(-120, 226, 130, 34, -0.42, (k, x, y) => k < 0.08 ? '5' : k < 0.22 ? (dith(x, y, (k - 0.08) * 7) ? '2' : '4') : (x + Math.round(y * 0.42)) % 22 === 0 ? '1' : k > 0.8 ? '1' : '2');
    // rows of ports, the armoured belt, a turret with the guns drooping
    for (let x = 60; x < 214; x += 5) { const cy = H.cyAt(x); if (hsh(x, 31) > 0.3) D.px(x, cy + 6, hsh(x, 32) > 0.75 ? 'n' : '1'); if (hsh(x, 33) > 0.4) D.px(x, cy + 14, '1'); }
    for (let x = 40; x < 220; x++) D.px(x, H.cyAt(x) + 20, '1');
    const tx = 150, ty = H.cyAt(tx) - H.hhAt(tx); D.rect(tx - 10, ty - 6, 20, 7, '2'); D.rect(tx - 10, ty - 6, 20, 1, '4'); ln(tx + 9, ty - 3, tx + 26, ty + 6, '1'); ln(tx + 9, ty - 1, tx + 25, ty + 9, '1');
    const bx = 196, by = H.cyAt(bx) - H.hhAt(bx); D.rect(bx - 4, by - 10, 8, 10, '2'); D.rect(bx - 6, by - 12, 12, 2, '1'); ln(bx, by - 12, bx - 3, by - 24, '1');
  });
}
function sunkMark(cam, f) {
  const sx = at(999, 0.5, 230, cam); if (sx == null) return;
  const sy = PH - 150 + 8 + Math.round(Math.sin(f / 90) * 1.5);
  D.g.drawImage(sunkArt(), sx, sy);
  // a lamp left burning on the bridge, swinging on its cable; ports flicker
  const a = Math.sin(f / 40) * 0.5, lx = sx + 193 + Math.sin(a) * 8, ly = sy + 10 + Math.cos(a) * 8;
  ln(sx + 193, sy + 3, lx, ly, '1'); D.px(lx, ly, 'l'); D.px(lx, ly + 1, 'm');
  for (let i = 0; i < 4; i++) { const x = 90 + i * 30; if (((f >> 3) + i * 5) % 9 < 2) D.px(sx + x, sy + SUNK.cyAt(x) + 6, 'l'); }
}
function yardArt() {
  return strip('lm-yard', 300, 160, () => {
    // the frame of a new giant: the rings, the girders, the plating begun at the nose
    const cx = 150, rx = 120, cy = 70, ry = 34;
    for (let x = cx - rx; x <= cx + rx; x++) {
      const u = (x - cx) / rx, hh = Math.round(ry * Math.pow(1 - u * u, 0.42));
      D.px(x, cy - hh, '4'); D.px(x, cy - hh + 1, '3'); D.px(x, cy + hh, '3'); if ((x & 1) === 0) { D.px(x, cy - Math.round(hh * 0.55), '3'); D.px(x, cy + Math.round(hh * 0.5), '2'); D.px(x, cy, '3'); }
      if ((x - 30) % 12 === 0) for (let y = -hh; y <= hh; y++) D.px(x, cy + y, y < -hh * 0.4 ? '4' : '3');
      if (x > 220) for (let y = -hh; y <= hh; y++) { const k = (y + hh) / (2 * hh + 0.01); D.px(x, cy + y, k < 0.12 ? '4' : x % 10 === 0 ? '1' : '2'); }
    }
    // scaffold towers standing up out of the clouds, and two cranes
    for (const x of [40, 104, 176, 240]) { lattice(x, 160, x, 30, 6, 5, '1', 8); D.rect(x - 7, 29, 15, 2, '2'); }
    for (const [x, L, d] of [[60, 70, 1], [214, 60, -1]]) { D.rect(x - 2, 4, 4, 156, '1'); ln(x, 6, x + L * d, 12, '1'); ln(x, 8, x + L * d, 12, '1'); ln(x, 6, x - 14 * d, 12, '1'); D.rect(x - 14 * d - (d < 0 ? 0 : 3), 12, 4, 6, '1'); ln(x + L * d, 12, x + L * d, 40, '2'); D.rect(x + L * d - 2, 40, 5, 3, '2'); }
  });
}
function yardMark(cam, f) {
  const sx = at(1966, 0.42, 300, cam); if (sx == null) return;
  const sy = PH - 154;
  D.g.drawImage(yardArt(), sx, sy);
  // the work lamps along the frame, and welders' sparks
  for (let i = 0; i < 8; i++) D.px(sx + 40 + i * 30, sy + 36 + (i & 1) * 66, (i + (f >> 5)) % 4 ? 'm' : 'n');
  for (let i = 0; i < 5; i++) { const k = ((f >> 4) + i * 3) % 7; if (k > 1) continue; const x = sx + 60 + (hsh(i, f >> 4) * 180 | 0), y = sy + 40 + (hsh(i + 9, f >> 4) * 60 | 0); D.px(x, y, '7'); D.px(x - 1, y, 'l'); D.px(x + 1, y, 'l'); D.px(x, y - 1, 'x'); for (let s = 0; s < 3; s++) D.px(x + s - 1, y + 2 + s + (f & 1), 'm'); }
  if ((f >> 4) & 1) { D.px(sx + 60, sy + 3, 'p'); D.px(sx + 214, sy + 3, 'p'); }
}

/* ---- STRATOSPHERE: the sky spire, the observatory balloon, the CROWN's citadel ---- */
function spireArt() {
  return strip('lm-spire', 70, 240, () => {
    for (let y = 0; y < 240; y++) { const w = Math.round(2 + (y / 240) ** 2 * 16); D.rect(35 - w, y, w * 2 + 1, 1, 'I'); D.px(35 + w, y, 'H'); D.px(35 - w, y, 'v'); if (y % 6 === 0 && w > 4) D.px(35, y, '1'); }
    for (const [y, r] of [[40, 8], [96, 13], [150, 18], [200, 22]]) { D.rect(35 - r, y, r * 2 + 1, 3, '1'); D.rect(35 - r, y, r * 2 + 1, 1, 'v'); for (let i = -r + 2; i < r; i += 4) D.px(35 + i, y + 1, 'x'); }
  });
}
function spireMark(cam, f) {
  const sx = at(180, 0.24, 70, cam); if (sx == null) return;
  D.g.drawImage(spireArt(), sx, PH - 230);
  // the lift climbs the needle; the tip blinks
  const y = PH - 230 + 230 - ((f * 0.6) % 230); D.rect(sx + 33, y, 5, 3, 'm'); D.px(sx + 35, y + 1, 'l');
  if ((f >> 4) & 1) { D.px(sx + 35, PH - 231, 'p'); D.px(sx + 35, PH - 230, 'q'); }
}
function obsArt() {
  return strip('lm-obs', 120, 150, () => {
    // the great balloon, its gores lit from below by the earth, the net over it
    const cx = 60, cy = 50, R = 44;
    for (let y = -R; y <= R; y++) { const w = Math.round(R * Math.sqrt(1 - (y / R) ** 2) * (y > 0 ? 1 - y / R * 0.25 : 1)); for (let x = -w; x <= w; x++) { const lit = (y / R) * 0.8 + (x / R) * 0.2, gore = Math.round(Math.asin(Math.max(-1, Math.min(1, x / (w + 0.01)))) * 3.5) !== Math.round(Math.asin(Math.max(-1, Math.min(1, (x + 1) / (w + 0.01)))) * 3.5); D.px(cx + x, cy + y, gore ? 'I' : lit > 0.55 ? 't' : lit > 0.3 ? (dith(x, y, (lit - 0.3) * 4) ? 't' : 'u') : lit > 0 ? (dith(x, y, lit * 3.3) ? 'u' : 'v') : 'H'); } }
    for (let k = 0; k < 6; k++) ln(cx - 30 + k * 12, cy + 34, cx - 8 + k * 3, 110, 'I');
    // the gondola with the telescope dome
    D.rect(cx - 16, 110, 32, 12, 'I'); D.rect(cx - 16, 110, 32, 1, 'v'); for (let i = 0; i < 5; i++) D.rect(cx - 13 + i * 6, 114, 3, 3, 'n');
    ell(cx + 4, 108, 8, 6, 'H'); D.rect(cx - 4, 104, 16, 1, 'v'); ln(cx + 6, 104, cx + 18, 96, 'I'); ln(cx + 6, 105, cx + 18, 97, 'I');
  });
}
function obsMark(cam, f) {
  const X = 1194, sx = at(X, 0.5, 120, cam); if (sx == null) return;
  const sy = Math.round(46 - (cam - X) * 0.03 + Math.sin(f / 70) * 2);
  D.g.drawImage(obsArt(), sx, sy);
  if ((f >> 5) & 1) D.px(sx + 60, sy + 124, 'p');
  for (let i = 0; i < 3; i++) { const a = (f * 0.3 + i * 30) % 90; D.px(sx + 60 + Math.sin(a / 12 + i) * 4, sy + 125 + a * 0.6, 'x'); }   // ballast sand
}
function citadelArt() {
  return strip('lm-citadel', 300, 170, () => {
    const cx = 150;
    // the dark balloons that hold the crown up
    for (const [x, y, r] of [[34, 34, 18], [104, 18, 22], [196, 18, 22], [266, 34, 18]]) { ell(x, y, r * 1.3, r * 0.8, '1'); ell(x - 3, y - 4, r, r * 0.5, 'I'); for (let k = 0; k < 3; k++) ln(x - r * 0.6 + k * r * 0.6, y + r * 0.7, x - 10 + k * 10, 74, 'I'); }
    // the hull: a crown turned up — a wide bowl, battlements, five spires, the tallest in the middle
    for (let y = 0; y < 40; y++) { const w = Math.round(130 * Math.sqrt(1 - (y / 40) ** 1.5)); D.rect(cx - w, 120 + y, w * 2, 1, y < 2 ? 'H' : y < 6 ? 'I' : '1'); if (y === 10 || y === 24) for (let x = -w + 4; x < w - 4; x += 6) D.px(cx + x, 120 + y, 'o'); }
    D.rect(cx - 130, 112, 260, 8, 'I'); for (let x = -130; x < 130; x += 10) D.rect(cx + x, 108, 6, 4, 'I'); D.rect(cx - 130, 112, 260, 1, 'H');
    for (const [dx, h, w] of [[-100, 30, 7], [-52, 46, 9], [0, 74, 12], [52, 46, 9], [100, 30, 7]]) {
      for (let y = 0; y < h; y++) { const ww = Math.round(w * (1 - y / h * 0.55)); D.rect(cx + dx - ww, 108 - y, ww * 2 + 1, 1, 'I'); D.px(cx + dx - ww, 108 - y, 'H'); }
      for (let i = 0; i < 6; i++) D.rect(cx + dx - (6 - i), 108 - h - i * 2, (6 - i) * 2 + 1, 2, 'I');
      ell(cx + dx, 108 - h - 14, 2, 2, 'o'); D.px(cx + dx, 108 - h - 14, 'n');
      for (let y = 100 - h + 12; y < 104; y += 6) D.px(cx + dx, y, 'o');
    }
  });
}
function citadelMark(cam, f) {
  const sx = at(2400, 0.34, 300, cam); if (sx == null) return;
  const sy = 30 + Math.round(Math.sin(f / 120) * 2);
  D.g.drawImage(citadelArt(), sx, sy);
  // the jewels on the spires pulse; the windows of the bowl run like a marquee
  const k = (f >> 3) % 5; for (const [dx, h] of [[-100, 30], [-52, 46], [0, 74], [52, 46], [100, 30]]) if (((dx + 100) / 50 | 0) === k) { ell(sx + 150 + dx, sy + 94 - h, 3, 3, 'n'); D.px(sx + 150 + dx, sy + 94 - h, 'm'); }
  for (let x = -120; x < 120; x += 6) if (((x / 6 | 0) + (f >> 3)) % 5 === 0) D.px(sx + 150 + x, sy + 130, 'n');
}

const MARKS = {
  sunset: [[wreckMark, isleMark], [mastMark]],
  storm: [[eyeMark, burnMark, rockMark], []],
  canyon: [[damMark, archMark, fieldMark], []],
  night: [[cityMark, yardMark, sunkMark], []],
  strato: [[spireMark], [citadelMark, obsMark]],
};
// layer 0: behind the cloud sea / floor; layer 1: in front of it
let NOMARK = 0;
/* ---------------- the 2nd round's colours ----------------
   From the 2nd round each stage's scenery is drawn in other colours (こあ2 2026-12-14「二週目、ステージのパレットを変えて
   色彩感を変化させる」): a map of palette letter → letter, put in place of the palette (BB.PAL / BB.RGB) only while the
   scenery is drawn, so the ship, the enemies, their fire and the HUD keep the colours they are known by. Strips, puffs
   and the dot colours of what is drawn with this map are cached apart from the 1st round's (SETS). */
// [2nd round, 3rd round]; from the 4th the three colourings come round again (1st, 2nd, 3rd, 1st …; こあ2 2026-12-14「3週目も、それ以降はループの形で」)
const LOOP_PAL = {
  sunset: [
    { I: '2', H: '3', v: '4', u: '5', t: '6', s: 'D', w: '5', o: 'n', n: 'm', c: 'b' },   // 2nd: dawn over the cloud sea
    { I: 'f', H: 'e', v: 'd', u: 'c', t: 'b', s: 'a', w: 'c', o: 'n', n: 'm', m: 'l' },   // 3rd: the golden hour, sepia and gold
  ],
  storm: [
    { '2': 'k', '3': 'A', '4': 'z', '5': 'y', '6': 'x', H: 'k', I: '1' },   // 2nd: a teal storm
    { '2': 'I', '3': 'v', '4': 'u', '5': 't', '6': 's' },   // 3rd: a magenta lightning storm
  ],
  canyon: [
    { f: 'I', e: 'H', d: 'v', c: 'u', b: 't', a: 's', n: 'w', o: 'u', G: 's' },   // 2nd: a violet canyon at dusk
    { f: '1', e: '2', d: '3', c: '4', b: '5', a: '6', n: 'x', o: 'y', G: '6' },   // 3rd: a frozen canyon
  ],
  night: [
    { I: 'f', H: 'e', '2': 'f', '3': 'e', '4': 'r', '5': 'q', '6': 'p', D: 's', E: 't', '8': 'p', '9': 'q' },   // 2nd: under a blood moon
    { I: 'k', H: 'j', '2': 'k', '3': 'j', '4': 'j', '5': 'i', '6': 'C' },   // 3rd: under a green aurora
  ],
  strato: [
    { C: 't', B: 's', h: 'u', i: 'v', t: 'n', s: 'm', p: 'o', x: 'B', y: 'C', z: 'i', A: 'j', u: 'c', v: 'e' },   // 2nd: a rose aurora over a gold rim
    { C: 'x', B: '6', h: 'y', i: 'z', t: 'w', s: '6', p: 'u', x: '7', y: 'x', z: 'y', u: 'H', v: 'I' },   // 3rd: an ice-blue sky
  ],
};
const PAL0 = Object.assign({}, BB.PAL), RGB0 = {}; for (const k in BB.RGB) RGB0[k] = BB.RGB[k];
const SETS = { '': { PIXC, CACHE, PUFFS } };
let palOn = null;
// draw fn with the colours of this theme and round; the palette is put back after (even if fn throws)
function withPal(theme, round, fn) {
  const li = (Math.max(1, round) - 1) % 3, m = li && LOOP_PAL[theme] && LOOP_PAL[theme][li - 1], keys = m ? Object.keys(m) : [];
  if (!keys.length) return fn();
  const sk = theme + li, set = SETS[sk] || (SETS[sk] = { PIXC: {}, CACHE: {}, PUFFS: {} });
  PIXC = set.PIXC; CACHE = set.CACHE; PUFFS = set.PUFFS;
  for (const k of keys) { BB.PAL[k] = PAL0[m[k]]; BB.RGB[k] = RGB0[m[k]]; }
  try { return fn(); } finally {
    for (const k of keys) { BB.PAL[k] = PAL0[k]; BB.RGB[k] = RGB0[k]; }
    PIXC = SETS[''].PIXC; CACHE = SETS[''].CACHE; PUFFS = SETS[''].PUFFS;
  }
}
function marks(theme, layer, cam, f, S) { if (NOMARK) return; for (const fn of MARKS[theme][layer]) fn(cam, f, S); }

const BACK = { sunset: sunsetBack, storm: stormBack, canyon: canyonBack, night: nightBack, strato: stratoBack };
const FRONT = { sunset: sunsetFront, storm: stormFront, canyon: canyonFront, night: nightFront, strato: stratoFront };
window.ZepScenery = {
  // plain: the title screen's sky (no landmarks, no change with the voyage)
  // round: the loop being played (ZepScenery.round, set by the game before it draws; the 2nd on has other colours)
  round: 1,
  back(def, cam, f, S, plain) { const t = plain ? 0 : clamp(cam / Math.max(1, def.len - W), 0, 1); NOMARK = plain ? 1 : 0; withPal(def.theme, plain ? 1 : this.round, () => { BACK[def.theme](cam, f, S, t); if (def.theme === 'night') drawBeams(nightBeams(cam, f), f); }); },
  // camR: the camera as it is (the world is drawn at whole dots, cam); the near clouds run at twice its speed — one dot every
  // frame, never the 1,1,0,1… of 1.25× that read as dropped frames (frame rate, 2026-12-13)
  front(def, cam, f, camR, plain) { withPal(def.theme, plain ? 1 : this.round, () => FRONT[def.theme](cam, f, clamp(cam / Math.max(1, def.len - W), 0, 1), camR == null ? cam : camR)); },
  LOOP_PAL,
  groundY(def) { return def.theme === 'canyon' ? GROUND : PH - 20; },
  beams(def, cam, f) { return def.theme === 'night' ? nightBeams(cam, f) : []; },
  ell, cumulus, vgrad, tile, strip, dith, hsh, zGlow, zCone,
};
})();
