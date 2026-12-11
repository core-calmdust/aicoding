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
const hsh = (i, k) => { let x = (Math.imul(i + 1, 374761393) + Math.imul(k + 7, 668265263)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dith = (x, y, k) => k * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5;   // k 0..1: is this pixel the second colour?

/* ---------------- offscreen strips ---------------- */
const CACHE = {};
function strip(key, w, h, fn) {
  if (CACHE[key]) return CACHE[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), prev = D.use(g);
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
const PUFFS = {};
function puff(cx, cy, r, body, lit, fade) {
  const ri = Math.max(2, Math.round(r)), fq = Math.round(fade * 6) / 6, key = ri + body + lit + fq;
  let c = PUFFS[key];
  if (!c) {
    const n = ri * 2 + 3; c = PUFFS[key] = document.createElement('canvas'); c.width = c.height = n;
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
function sunsetBack(cam, f) {
  const g = D.g;
  g.drawImage(vgrad(W, PH, ['I', 'v', 'u', 't', 'o', 'n', 'm'], [0, 0.18, 0.38, 0.56, 0.7, 0.8, 0.88]), 0, 0);
  // the sun, banded (it sits low, behind the cloud banks)
  const sx = 236, sy = 136, r = 38;
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.round(Math.sqrt(r * r - dy * dy)), yy = sy + dy;
    if (dy > 4 && ((dy - 4) % 7 < Math.min(4, 1 + (dy - 4) / 7))) continue;   // the cut bands
    D.rect(sx - w, yy, w * 2 + 1, 1, dy < -r * 0.55 ? 'l' : dy < r * 0.2 ? 'l' : 'm');
    if (dy > -r * 0.55 && w > 3) { D.px(sx - w, yy, 'm'); D.px(sx + w, yy, 'm'); }
  }
  for (let k = 0; k < 3; k++) { const rr = r + 6 + k * 7; for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2, x = sx + Math.cos(a) * rr, y = sy + Math.sin(a) * rr; if (y < 160 && ((i + k + (f >> 4)) % (3 + k)) === 0) D.px(x, y, k ? 'n' : 'm'); } }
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
  tile(sea, cam * 0.45, PH - 46);
  // glitter on the cloud sea under the sun
  for (let i = 0; i < 26; i++) { const y = PH - 40 + (i * 7) % 36, w = 3 + (i * 5) % 9, x = sx - 18 + Math.round(Math.sin(f / 23 + i) * 10) + (i * 13) % 30 - 10; if (((f >> 3) + i) % 3) D.rect(x, y, w, 1, i % 4 ? 'm' : 'l'); }
}
function sunsetFront(cam, f) {
  tile(strip('sun-near', 800, 24, () => {
    for (let i = 0; i < 9; i++) { const x = i * 92 + hsh(i, 9) * 40, r = 12 + hsh(i, 8) * 10; ell(x, 24, r * 1.6, r, 'v'); ell(x - 2, 22, r * 1.3, r * 0.7, 'u'); for (let k = -r; k < r; k += 3) D.px(x + k, 24 - r * 0.7 + Math.abs(k) * 0.2, 't'); }
  }), cam * 1.25, PH - 18);
}

/* ============ STORM FRONT ============ */
function stormBack(cam, f, S) {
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
  // the churning cloud floor
  tile(strip('st-sea', 700, 50, () => {
    for (let x = 0; x < 700; x++) { const top = 10 + Math.round(Math.sin(x / 15) * 4 + Math.sin(x / 41) * 5 + Math.sin(x / 6) * 1.5); for (let y = top; y < 50; y++) { const k = (y - top) / 50; D.px(x, y, y - top < 1 ? '4' : dith(x, y, k * 2) ? '1' : '2'); } }
  }), cam * 0.45, PH - 44);
  // rain: far drizzle and near streaks
  for (let i = 0; i < 70; i++) { const x = ((hsh(i, 21) * 360 - f * 1.4 - cam * 0.3) % 340 + 340) % 340 - 10, y = ((hsh(i, 22) * 260 + f * 3.2) % 230) - 10; D.px(x, y, '3'); D.px(x - 1, y + 2, '3'); }
}
function stormFront(cam, f) {
  for (let i = 0; i < 46; i++) { const x = ((hsh(i, 31) * 380 - f * 2.6 - cam * 1.2) % 360 + 360) % 360 - 20, y = ((hsh(i, 32) * 300 + f * 5.5) % 240) - 20; D.px(x, y, '5'); D.px(x - 1, y + 2, '5'); D.px(x - 2, y + 4, '4'); }
  tile(strip('st-near', 760, 22, () => {
    for (let i = 0; i < 8; i++) { const x = i * 95 + hsh(i, 33) * 40, r = 11 + hsh(i, 34) * 9; ell(x, 22, r * 1.8, r, '0'); ell(x + 3, 22, r * 1.3, r * 0.7, '1'); }
  }), cam * 1.3, PH - 16);
}

/* ============ RED CANYON ============ */
const GROUND = 188;
function canyonBack(cam, f) {
  const g = D.g;
  g.drawImage(vgrad(W, PH, ['e', 'd', 'c', 'n', 'G'], [0, 0.2, 0.45, 0.68, 0.85]), 0, 0);
  // far mesas
  tile(strip('cy-far', 900, 90, () => {
    for (let i = 0; i < 9; i++) { const x = i * 100 + hsh(i, 41) * 40, w = 50 + hsh(i, 42) * 70, h = 26 + hsh(i, 43) * 40; for (let y = 0; y < h; y++) { const ww = w + (y > h * 0.25 ? (y - h * 0.25) * 0.9 : 0); D.rect(x - ww / 2, 90 - h + y, ww, 1, y < 2 ? 'c' : 'd'); } }
  }), cam * 0.05, 82);
  // the canyon walls with the foundries: strata, smokestacks and their furnace glow
  const mid = strip('cy-mid', 1024, PH, () => {
    for (let x = 0; x < 1024; x++) {
      const top = 120 + Math.round(Math.sin(x / 37) * 10 + Math.sin(x / 11) * 3 + (hsh(x >> 4, 44) - 0.5) * 6);
      for (let y = top; y < PH; y++) { const band = ((y + Math.round(Math.sin(x / 23) * 3)) >> 2) % 5; D.px(x, y, y === top ? 'c' : band === 0 ? 'd' : band === 3 ? 'f' : 'e'); }
    }
    for (const x of [120, 330, 560, 780, 930]) {
      const by = 118; D.rect(x - 26, by, 52, 40, '1'); D.rect(x - 24, by + 2, 48, 36, 'f'); for (let k = 0; k < 5; k++) D.rect(x - 20 + k * 9, by + 10, 5, 7, 'o'); for (let k = 0; k < 5; k++) D.rect(x - 20 + k * 9, by + 22, 5, 7, 'n');
      D.rect(x - 30, by - 4, 60, 4, '1'); for (let k = 0; k < 3; k++) { const cx = x - 16 + k * 14, h = 40 + k * 8; D.rect(cx, by - h, 6, h, '1'); D.rect(cx + 1, by - h, 4, h, '9'); D.rect(cx, by - h + 4, 6, 1, 'q'); D.rect(cx, by - h + 8, 6, 1, 'q'); }
    }
  });
  tile(mid, cam * 0.22, 0);
  // smoke from the stacks, drifting back
  for (const x of [120, 330, 560, 780, 930]) for (let k = 0; k < 3; k++) {
    const sx = ((x - 16 + k * 14 + 3 - cam * 0.22) % 1024 + 1024) % 1024, top = 118 - 40 - k * 8;
    if (sx < -60 || sx > W + 20) continue;
    const ps = [];
    for (let j = 0; j < 14; j++) ps.push((f * 0.4 + j * 9 + k * 5) % 126);
    ps.sort((p, q) => q - p);   // the oldest (highest) first, the fresh smoke over it
    for (const a of ps) {
      const r = 2.5 + a / 12, y = top - a * 0.7, xx = sx - a * 0.5 + Math.sin(a / 9 + k) * 3;
      // each puff: a dark body, a lit crown towards the sun, and it thins out (dithered away) as it rises
      puff(xx, y, r, a < 50 ? '1' : '9', a < 50 ? '9' : '8', a < 70 ? 0 : (a - 70) / 56);
    }
  }
  // the canyon floor (moves with the world): rail, sleepers, slag channel glowing
  const fl = strip('cy-floor', 512, PH - GROUND + 2, () => {
    for (let x = 0; x < 512; x++) for (let y = 0; y < PH - GROUND + 2; y++) D.px(x, y, y < 1 ? 'c' : dith(x, y, hsh(x, y) * 0.6) ? 'f' : 'e');
    for (let x = 0; x < 512; x += 6) D.rect(x, 9, 3, 4, 'f');
    D.rect(0, 9, 512, 1, '8'); D.rect(0, 12, 512, 1, '8');
    for (let x = 0; x < 512; x++) { const y = 18 + Math.round(Math.sin(x / 21) * 1.5); D.px(x, y, 'o'); D.px(x, y + 1, 'n'); }
    for (let i = 0; i < 30; i++) { const x = hsh(i, 51) * 512, y = 2 + hsh(i, 52) * 6; D.rect(x, y, 3, 2, 'd'); D.px(x, y - 1, 'c'); }
  });
  tile(fl, cam, GROUND - 1);
  for (let i = 0; i < 8; i++) { const x = ((i * 61 - cam) % 330 + 330) % 330, on = ((f >> 3) + i) & 1; D.px(x, GROUND + 17, on ? 'm' : 'o'); }
}
function canyonFront(cam, f) {
  tile(strip('cy-near', 900, 30, () => {
    for (let i = 0; i < 6; i++) { const x = i * 150 + hsh(i, 61) * 60, w = 16 + hsh(i, 62) * 18, h = 14 + hsh(i, 63) * 14; for (let y = 0; y < h; y++) { const ww = w * (0.6 + y / h * 0.6); D.rect(x - ww / 2, 30 - h + y, ww, 1, y < 2 ? 'd' : 'f'); } D.rect(x - w * 0.3, 30 - h, w * 0.3, 1, 'c'); }
  }), cam * 1.4, PH - 26);
}

/* ============ MOONLIT ARMADA ============ */
function stars(key, n, h, cols) { return strip(key, 640, h, () => { for (let i = 0; i < n; i++) D.px(hsh(i, 71) * 640, hsh(i, 72) * h, cols[i % cols.length]); }); }
function nightBack(cam, f) {
  const g = D.g;
  g.drawImage(vgrad(W, PH, ['0', 'I', '1', '2', '3'], [0, 0.3, 0.6, 0.85, 1]), 0, 0);
  tile(stars('nt-stars', 120, 150, ['5', '6', '3', '4', '7']), cam * 0.02, 0);
  for (let i = 0; i < 6; i++) if (((f >> 4) + i * 3) % 7 === 0) D.px((i * 71 + 20) % W, (i * 37) % 120, '7');
  // the moon with its craters and halo
  const mx = 74, my = 50;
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
  // moonlit cloud tops
  tile(strip('nt-sea', 700, 52, () => {
    for (let x = 0; x < 700; x++) { const top = 10 + Math.round(Math.sin(x / 17) * 3 + Math.sin(x / 47) * 6 + Math.sin(x / 6.1) * 1.4); for (let y = top; y < 52; y++) { const k = (y - top) / 42; D.px(x, y, y - top < 1 ? '6' : k < 0.2 ? (dith(x, y, k * 5) ? '4' : '5') : k < 0.6 ? (dith(x, y, (k - 0.2) * 2.5) ? '3' : '4') : (dith(x, y, (k - 0.6) * 2.5) ? '2' : '3')); } }
  }), cam * 0.42, PH - 46);
  // the moon's path on the cloud tops
  for (let i = 0; i < 14; i++) { const y = PH - 40 + i * 3, x = mx - 10 + Math.round(Math.sin(f / 30 + i * 1.3) * 6) + (i * 7) % 14; if (((f >> 3) + i) % 4) D.rect(x, y, 3 + (i % 3) * 2, 1, '6'); }
}
// the searchlights: from below the clouds, sweeping; screen-space beams { x, y (the lamp), a (angle, up = -π/2), w (half width) }
function nightBeams(cam, f) {
  const out = [];
  for (let i = 0; i < 3; i++) {
    const wx = 260 + i * 410, x = ((wx - cam * 0.42) % 1230 + 1230) % 1230 - 100;
    if (x < -120 || x > W + 120) continue;
    const a = -Math.PI / 2 + Math.sin(f / (150 + i * 37) + i * 2) * 0.75;
    out.push({ x, y: PH - 30, a, w: 0.09 });
  }
  return out;
}
function drawBeams(beams, f) {
  for (const b of beams) {
    for (let r = 8; r < 260; r += 1) {
      const hw = Math.tan(b.w) * r, cx = b.x + Math.cos(b.a) * r, cy = b.y + Math.sin(b.a) * r, nx = -Math.sin(b.a), ny = Math.cos(b.a);
      if (cy < -4) break;
      const dens = 0.42 * (1 - r / 260);
      for (let k = -hw; k <= hw; k += 1) { const x = Math.round(cx + nx * k), y = Math.round(cy + ny * k); if (y >= 0 && y < PH && x >= 0 && x < W && BAYER[(y & 3) * 4 + (x & 3)] < dens * 16 * (1 - Math.abs(k) / (hw + 1) * 0.6)) D.px(x, y, '6'); }
    }
    ell(b.x, b.y, 4, 2, '7');
  }
}
function nightFront(cam, f) {
  tile(strip('nt-near', 820, 22, () => { for (let i = 0; i < 8; i++) { const x = i * 102 + hsh(i, 81) * 40, r = 11 + hsh(i, 82) * 8; ell(x, 22, r * 1.8, r, '1'); ell(x - 3, 20, r * 1.2, r * 0.6, '2'); for (let k = -r; k < r; k += 2) D.px(x + k, 22 - r * 0.6, '3'); } }), cam * 1.25, PH - 17);
}

/* ============ STRATOSPHERE ============ */
function stratoBack(cam, f) {
  const g = D.g;
  g.drawImage(vgrad(W, PH, ['0', '0', 'I', 'H', 'v', 'u', 't'], [0, 0.25, 0.45, 0.6, 0.72, 0.8, 0.86]), 0, 0);
  tile(stars('sx-stars', 160, 120, ['6', '7', '5', '4']), cam * 0.015, 0);
  // the aurora: two ribbons that ripple slowly
  for (let k = 0; k < 2; k++) for (let x = 0; x < W; x += 1) {
    const y0 = 30 + k * 22 + Math.sin((x + cam * 0.05) / 40 + f / 160 + k) * 10 + Math.sin(x / 13 + f / 70) * 2, h = 14 + Math.sin(x / 27 + f / 90) * 6;
    for (let y = 0; y < h; y++) { const dens = (1 - y / h) * (0.5 - k * 0.15); if (BAYER[((y0 + y | 0) & 3) * 4 + (x & 3)] < dens * 16) D.px(x, y0 + y, y < 2 ? 'B' : 'C'); }
  }
  // the curve of the earth: a thin bright rim, the blue below, clouds on it scrolling slowly
  const R = 1400, cy = PH - 18 + R;
  for (let x = 0; x < W; x++) {
    const dx = x - 160, top = Math.round(cy - Math.sqrt(R * R - dx * dx));
    D.px(x, top - 2, 'x'); D.px(x, top - 1, '7'); for (let y = top; y < PH; y++) D.px(x, y, y - top < 3 ? 'y' : dith(x, y, (y - top) / 22) ? 'A' : 'z');
    for (let j = 0; j < 3; j++) { const u = x + cam * 0.1 + j * 97; if (hsh(Math.floor(u / 9), j) > 0.55) { const yy = top + 5 + j * 5 + (Math.floor(u / 9) % 3); if (yy < PH) D.px(x, yy, (u | 0) % 3 ? '6' : '5'); } }
  }
  // wisps of high cloud
  tile(strip('sx-wisp', 700, 60, () => { for (let i = 0; i < 12; i++) { const x = hsh(i, 91) * 700, y = 10 + hsh(i, 92) * 40, w = 40 + hsh(i, 93) * 90; for (let k = 0; k < w; k += 1) if (dith(Math.round(x + k), y | 0, 0.5 * Math.sin(k / w * Math.PI))) D.px(x + k, y + Math.sin(k / 15) * 2, 's'); } }), cam * 0.5, 96);
}
function stratoFront(cam, f) {
  for (let i = 0; i < 18; i++) { const x = ((hsh(i, 95) * 400 - cam * 1.5 - f * 0.4) % 360 + 360) % 360 - 20, y = 20 + hsh(i, 96) * 180; if (((f >> 2) + i) % 5 === 0) { D.px(x, y, '7'); D.px(x - 1, y, '6'); D.px(x + 1, y, '6'); } else D.px(x, y, '6'); }
}

const BACK = { sunset: sunsetBack, storm: stormBack, canyon: canyonBack, night: nightBack, strato: stratoBack };
const FRONT = { sunset: sunsetFront, storm: stormFront, canyon: canyonFront, night: nightFront, strato: stratoFront };
window.ZepScenery = {
  back(def, cam, f, S) { BACK[def.theme](cam, f, S); if (def.theme === 'night') drawBeams(nightBeams(cam, f), f); },
  front(def, cam, f) { FRONT[def.theme](cam, f); },
  groundY(def) { return def.theme === 'canyon' ? GROUND : PH - 20; },
  beams(def, cam, f) { return def.theme === 'night' ? nightBeams(cam, f) : []; },
  ell, cumulus, vgrad, tile, strip, dith, hsh,
};
})();
