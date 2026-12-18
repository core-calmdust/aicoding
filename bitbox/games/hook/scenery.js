/* HOOK & LADDER — the night city, the buildings' faces and the flames. claude/bitbox-hook-spec.md §6.
   Painted with HookPix (pix.js): every brick its own shade, the stone round the windows lit from above and casting its
   shadow, rain streaks and soot, glass that shows the night or a lamp-lit room; the sky in layers (clouds lit red by the
   fire, the far city, the near city with its water towers and signs, the building next door with its fire escape).
   The still parts are painted once into little canvases and stamped every frame; what moves (flames, smoke, stars,
   searchlights, lights) is drawn on top.
   sky(def, cam, f, PT, PB)      the sky and the city beside the tower (screen space; the layers scroll slower than the tower)
   floorTile(skin, v)            one floor of the facade, 184×32 (x 56..240), the windows left as holes; v: the variant
   winPic(skin, kind, v, fr)     what is in a window hole (22×19): 'dark' 'lit' 'fire' 'char' 'board' 'smoke'
   corner(skin, y0, y1)          the building's left edge
   lobby(skin, y, f, name)       the ground floor;  roofTop(skin) the parapet and what stands on the roof
   street(y, f) / truck(x, y, f) the street, the hydrant, LADDER 9
   flame(x, y, w, h, t, seed, k) flames standing on a line (y = their foot), k 0..1 how fierce (HookPix.flame) */
(function () {
'use strict';
const { D } = BB;
const P = window.HookPix, C = P.c, PL = P.pal, INK = P.INK;
const W = 240, FAC = 56, FW = W - FAC;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hsh = (i, k) => { let x = (Math.imul(i + 1, 374761393) + Math.imul(k + 7, 668265263)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dith = (x, y, k) => k * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5;
const bay = P.bay;

const CACHE = {};
function strip(key, w, h, fn) {
  if (CACHE[key]) return CACHE[key];
  const c = BB.cv(w, h), g = c.getContext('2d'), prev = D.use(g);
  fn(g, w, h); D.use(prev); return (CACHE[key] = c);
}
// a painted picture, made once
function painted(key, w, h, fn) { if (CACHE[key]) return CACHE[key]; const S = P.surf(w, h); fn(S); if (SOFT.test(key)) soften(S, /^(nb|mid|far)/.test(key) ? 0.8 : 1); return (CACHE[key] = S.canvas()); }
// the scenery is set back so what plays stands out (こあ2 2026-12-18「背景が少し強すぎて目がチカチカするので、少しぼんやり
// した感じにして人物、鉢植え、主人公などが目立つように」): the wall, its windows, the ground floor and the buildings behind
// are softened once as they are painted — a slight blur, less contrast, a little darker and greyer. What the player
// must read (the people, the pots and the other loose things, the balconies, the standpipes, the breakers, the fire)
// keeps its full contrast.
const SOFT = /^(fl|cn|w|lb|nb|mid|far)/;
function soften(S, k) {
  const { w, h, d } = S, src = Uint32Array.from(d);
  let n = 0, mr = 0, mg = 0, mb = 0;
  for (let i = 0; i < d.length; i++) { const c = src[i]; if ((c >>> 24) < 200) continue; mr += c & 255; mg += (c >>> 8) & 255; mb += (c >>> 16) & 255; n++; }
  if (!n) return; mr /= n; mg /= n; mb /= n;
  const CON = 1 - 0.4 * k, DIM = 1 - 0.14 * k, GREY = 0.2 * k, BL = 0.6 * k;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, c = src[i], a = c >>> 24; if (a < 200) continue;
    let r = 0, g = 0, b = 0, m = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const q = src[yy * w + xx]; if ((q >>> 24) < 200) continue; const wt = dx || dy ? 1 : 4;
      r += (q & 255) * wt; g += ((q >>> 8) & 255) * wt; b += ((q >>> 16) & 255) * wt; m += wt;
    }
    r = (c & 255) * (1 - BL) + (r / m) * BL; g = ((c >>> 8) & 255) * (1 - BL) + (g / m) * BL; b = ((c >>> 16) & 255) * (1 - BL) + (b / m) * BL;
    r = mr + (r - mr) * CON; g = mg + (g - mg) * CON; b = mb + (b - mb) * CON;
    const l = r * 0.3 + g * 0.59 + b * 0.11; r += (l - r) * GREY; g += (l - g) * GREY; b += (l - b) * GREY;
    r = Math.max(0, Math.min(255, r * DIM)); g = Math.max(0, Math.min(255, g * DIM)); b = Math.max(0, Math.min(255, b * DIM));
    d[i] = (a << 24 | (b & 255) << 16 | (g & 255) << 8 | (r & 255)) >>> 0;
  }
}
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
// a dithered fill of one colour over a box (lv 0..16), one fill with a cached pattern
const PATS = {};
function pat(c, lv) {
  const key = c + lv; if (PATS[key]) return PATS[key];
  const cv = BB.cv(4, 4), x = cv.getContext('2d'); x.fillStyle = BB.PAL[c] || c;
  for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) if (BAYER[yy * 4 + xx] < lv) x.fillRect(xx, yy, 1, 1);
  return (PATS[key] = D.g.createPattern(cv, 'repeat'));
}
function dfill(x, y, w, h, c, lv) { lv = Math.round(lv); if (lv <= 0) return; if (lv >= 16) return D.rect(x, y, w, h, c); D.g.fillStyle = pat(c, lv); D.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function ell(cx, cy, rx, ry, c) { cx = Math.round(cx); cy = Math.round(cy); for (let dy = -ry; dy <= ry; dy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5))))); D.rect(cx - w, cy + dy, w * 2 + 1, 1, c); } }

/* ---------------- painting helpers (on a HookPix surface) ---------------- */
// a block of stone (or steel): lit top edge, shaded bottom, a little grain; casts a shadow under it
function block(S, x, y, w, h, ramp, o) {
  o = o || {}; const b = o.b != null ? o.b : 2, sd = o.sd || 0;
  S.tone(x, y, w, h, ramp, (xx, yy) => {
    let t = b + (P.noise(xx / 3, yy / 2, sd) - 0.5) * (o.grain != null ? o.grain : 0.8);
    if (yy === y) t = b - 1.6; else if (yy === y + 1 && h > 3) t = b - 0.7;
    if (yy === y + h - 1) t = b + 1.4;
    if (xx === x) t -= 0.5; if (xx === x + w - 1) t += 0.8;
    return t;
  });
  if (o.shadow !== false) S.tint(x + 1, y + h, w, o.sh || 2, INK, (xx, yy) => (yy === y + h ? 0.55 : 0.3));
}
// bricks in running bond, each its own shade; a soot / grime veil over the whole (fbm)
function bricks(S, x0, y0, w, h, sd, o) {
  o = o || {}; const ramp = o.ramp || 'brick', base = o.base != null ? o.base : 2.6;
  for (let y = y0; y < y0 + h; y++) {
    const cr = Math.floor(y / 4), row = y & 3;
    for (let x = x0; x < x0 + w; x++) {
      const off = (cr & 1) * 4, bx = Math.floor((x + off) / 8), col = (x + off) & 7;
      const grime = (P.fbm(x / 18, y / 9, sd + 3, 3) - 0.45) * 1.8;
      if (row === 3 || col === 7) { S.px(x, y, C('mortar', Math.floor(2.2 + (row === 3 ? 0.8 : 0) + grime * 0.6 + bay(x, y)))); continue; }
      const id = P.hsh(bx, cr, sd), burnt = id < 0.07, pale = id > 0.95, other = P.hsh(bx, cr, sd + 5) < 0.18;
      let t = base + (id - 0.5) * 1.6 + (burnt ? 1.4 : 0) - (pale ? 0.9 : 0) + grime;
      if (row === 0) t -= 0.8; else if (row === 2) t += 0.45;
      if (col === 0) t -= 0.3; else if (col === 6) t += 0.35;
      if (P.hsh(x, y, sd + 9) < 0.05) t += 1;   // pits
      S.px(x, y, C(other ? 'brickB' : ramp, Math.floor(t + bay(x, y))));
    }
  }
}
// streaks running down the wall from (x, y) to y1 (rain, soot)
function streak(S, x, y, w, y1, k) { S.tint(x, y, w, y1 - y, INK, (xx, yy) => k * (1 - (yy - y) / (y1 - y)) * (0.6 + 0.4 * P.noise(xx * 2, yy / 3, 9))); }

/* ---------------- the sky ---------------- */
// the far city: a dark silhouette with a few lights and the aircraft lamps on the masts
function farCity() {
  return painted('far', W, 120, S => {
    let x = -6, i = 0;
    while (x < W) {
      const bw = 10 + Math.floor(hsh(i, 1) * 22), bh = 30 + Math.floor(hsh(i, 2) * 80), top = 120 - bh;
      S.tone(x, top, bw, bh, 'dark', (xx, yy) => 4.6 + (xx === x ? -0.5 : 0) + (yy - top) / bh * 1.2);
      if (hsh(i, 3) < 0.4) { const mx = x + (bw >> 1); S.rect(mx, top - 10, 1, 10, C('dark', 4)); S.px(mx, top - 11, PL('p')); }
      if (hsh(i, 4) < 0.35) S.rect(x + 2, top - 3, bw - 4, 3, C('dark', 4));
      for (let yy = top + 3; yy < 118; yy += 4) for (let xx = x + 2; xx < x + bw - 2; xx += 3) if (hsh(xx * 7 + yy, i) < 0.16) S.px(xx, yy, hsh(xx, yy) < 0.5 ? C('lamp', 3) : C('lamp', 4));
      x += bw + (hsh(i, 5) < 0.3 ? 2 : 0); i++;
    }
  });
}
// the near city: towers with window grids (some lit), water towers on legs, antennas, a lit billboard
function midCity() {
  return painted('mid', W, 170, S => {
    let x = -4, i = 0;
    while (x < W) {
      const bw = 18 + Math.floor(hsh(i, 11) * 26), bh = 50 + Math.floor(hsh(i, 12) * 105), top = 170 - bh, kind = Math.floor(hsh(i, 13) * 3);
      const ramp = kind === 0 ? 'brick' : kind === 1 ? 'concrete' : 'dark', b = kind === 0 ? 5 : kind === 1 ? 5 : 4;
      S.tone(x, top, bw, bh, ramp, (xx, yy) => b + (xx < x + 2 ? -0.6 : xx > x + bw - 3 ? 0.6 : 0) + P.noise(xx / 5, yy / 7, i) * 0.6);
      S.rect(x, top, bw, 1, C(ramp, b - 2)); S.rect(x - 1, top + 1, bw + 2, 1, C(ramp, b - 1));   // the cornice
      // the windows: a grid, a few lit warm, some blue with a television
      for (let yy = top + 5; yy < 166; yy += 6) for (let xx = x + 3; xx < x + bw - 3; xx += 5) {
        const h = hsh(xx * 3 + yy * 7, i + 50);
        S.rect(xx, yy, 3, 3, C('night', 4));
        if (h < 0.2) { S.rect(xx, yy, 3, 3, C('lamp', 2)); S.px(xx, yy, C('lamp', 1)); S.px(xx + 2, yy + 2, C('lamp', 4)); }
        else if (h < 0.24) S.rect(xx, yy, 3, 3, C('blue', 2));
      }
      // on the roof
      const r = hsh(i, 14);
      if (r < 0.3 && bw > 20) {   // a water tower
        const tx = x + 6 + Math.floor(hsh(i, 15) * (bw - 16));
        S.tone(tx, top - 14, 10, 8, 'wood', (xx, yy) => 4 + (xx - tx) / 10 * 1.4); for (const yy of [top - 12, top - 9]) S.rect(tx, yy, 10, 1, C('dark', 4));
        for (let k = 0; k < 5; k++) S.rect(tx + k, top - 15 - Math.min(k, 4 - k), 10 - k * 2, 1, C('wood', 5));
        S.rect(tx + 1, top - 6, 1, 6, C('dark', 3)); S.rect(tx + 8, top - 6, 1, 6, C('dark', 3)); S.line(tx + 1, top - 6, tx + 8, top - 1, C('dark', 4));
      } else if (r < 0.55) {   // an antenna with its red lamp
        const ax = x + (bw >> 1), ah = 12 + Math.floor(hsh(i, 16) * 18);
        S.rect(ax, top - ah, 1, ah, C('steel', 4)); for (let k = 4; k < ah; k += 5) S.rect(ax - 1, top - ah + k, 3, 1, C('steel', 5));
        S.px(ax, top - ah - 1, PL('p'));
      } else if (r < 0.7 && bw > 24) {   // a billboard on its frame, lit from below
        const bx = x + 3, by = top - 16, bbw = bw - 6;
        for (let k = 0; k < 3; k++) S.rect(bx + 2 + k * ((bbw - 4) >> 1), by + 10, 1, 6, C('steel', 5));
        S.tone(bx, by, bbw, 10, 'red', (xx, yy) => 1.5 + (yy - by) * 0.25 + (P.hsh(xx, yy, i) - 0.5));
        S.rect(bx + 2, by + 3, bbw - 4, 2, C('lamp', 0)); S.rect(bx + 2, by + 6, (bbw >> 1), 1, C('lamp', 1));
        S.rect(bx, by + 10, bbw, 1, C('steel', 4));
      }
      x += bw + (hsh(i, 17) < 0.25 ? 3 : 0); i++;
    }
  });
}
// the building next door, on the left of the tower: a brick tenement, its fire escape zigzagging up, lamps in the
// windows; 56 wide, made of floors stacked to its roof (it ends ~12 floors up, then the sky)
const NB_FL = 24, NB_N = 12;
function nextDoor() {
  return painted('nb', 48, NB_FL * NB_N + 20, S => {
    const H = S.h, roof = 20;
    bricks(S, 0, roof, 48, H - roof, 41, { base: 3.6 });
    S.tint(0, roof, 48, H - roof, P.hex('#120a1e'), (x) => 0.25 + x / 48 * 0.35);   // in the tower's shadow
    // the cornice and the parapet
    block(S, 0, roof - 4, 48, 4, 'stone', { b: 4, sd: 3 }); S.rect(0, roof - 6, 48, 2, C('stone', 5));
    // a water tank on the roof
    S.tone(14, 0, 16, 10, 'wood', (xx, yy) => 4.2 + (xx - 14) / 16 * 1.4); for (let k = 0; k < 6; k++) S.rect(13 + k, -1 + k * 0 + (k < 3 ? 0 : 0), 0, 0, 0);
    for (const yy of [3, 7]) S.rect(14, yy, 16, 1, C('dark', 4));
    for (let k = 0; k < 4; k++) S.rect(15 + k * 2, -1 + k, 14 - k * 4, 1, 0);
    S.rect(16, 10, 1, roof - 16, C('dark', 3)); S.rect(27, 10, 1, roof - 16, C('dark', 3));
    for (let f = 0; f < NB_N; f++) {
      const y = roof + 4 + f * NB_FL;
      for (let k = 0; k < 2; k++) {
        const wx = 6 + k * 22, lit = hsh(f, k + 3) < 0.4;
        block(S, wx - 1, y - 2, 12, 2, 'stone', { b: 4, sd: f });
        S.tone(wx, y, 10, 13, lit ? 'lamp' : 'night', (xx, yy) => (lit ? 1.4 : 2.6) + (yy - y) / 13 * 2 + (xx - wx) * 0.05);
        if (lit && hsh(f, k + 9) < 0.5) { S.rect(wx + 1, y + 1, 3, 12, C('red', 3)); S.rect(wx + 6, y + 1, 3, 12, C('red', 3)); }   // curtains
        else if (!lit) S.line(wx + 1, y + 10, wx + 6, y + 1, C('glass', 4));
        S.rect(wx + 4, y, 1, 13, C('dark', lit ? 4 : 5)); S.rect(wx, y + 6, 10, 1, C('dark', lit ? 4 : 5));
        block(S, wx - 1, y + 13, 12, 2, 'stone', { b: 4, sd: f + 7 });
      }
      // the fire escape: a landing under the windows, the stair down to the next
      const ly = y + 15;
      S.rect(2, ly, 34, 1, C('steel', 4)); S.rect(2, ly + 1, 34, 1, C('dark', 5));
      for (let xx = 2; xx < 36; xx += 3) S.rect(xx, ly - 5, 1, 5, C('dark', 4)); S.rect(2, ly - 6, 34, 1, C('steel', 5));
      const up = f & 1; for (let s = 0; s < 18; s++) { const sx = up ? 6 + s : 30 - s, sy = ly + 1 + Math.round(s * (NB_FL - 1) / 18); if (sy < H) { S.px(sx, sy, C('steel', 4)); S.px(sx, sy - 3, C('dark', 4)); } }
    }
  });
}
// the moon, painted: craters, the terminator, a halo dithered round it
function moon() {
  return painted('moon', 40, 40, S => {
    const cx = 20, cy = 20, r = 10.5;
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d > r && d < r + 8 && P.bay(x, y) < (1 - (d - r) / 8) * 0.28) S.px(x, y, C('stone', 5)); }
    S.ell(cx, cy, r, r, (x, y, dx, dy) => {
      const lit = 0.6 - (dx * -0.6 + dy * -0.5) * 0.9 + (dx > 0.4 ? (dx - 0.4) * 1.6 : 0);
      let t = 0.6 + lit * 1.6 + (P.fbm(x / 4, y / 4, 77) - 0.5) * 1.2;
      for (const [kx, ky, kr] of [[16, 15, 2.6], [23, 22, 3.2], [15, 24, 1.8], [24, 14, 1.4], [19, 27, 1.5]]) { const q = Math.hypot(x + 0.5 - kx, y + 0.5 - ky) / kr; if (q < 1) t += q < 0.7 ? 1.1 : -0.6; }
      return C('stone', Math.floor(clamp(t, 0, 5) + P.bay(x, y)));
    });
  });
}
// a long thin bank of cloud: grey, lit red-orange underneath by the fire, its top silvered by the moon
function cloud(i) {
  return painted('cloud' + i, 160, 26, S => {
    for (let y = 0; y < 26; y++) for (let x = 0; x < 160; x++) {
      const e = Math.sin(Math.PI * x / 160) ** 0.7, n = P.fbm(x / 14, y / 6, 300 + i, 4), th = (n - 0.35) * 2.4 * e - Math.abs(y - 13) / 13 * 0.9;
      if (th < 0.08) continue;
      const under = y > 13 + (n - 0.5) * 6, rim = th < 0.25;
      const col = under ? (rim ? PL('H') : C('smoke', 4 + (th < 0.4 ? 1 : 0))) : rim ? C('smoke', 1) : C('smoke', Math.floor(2.6 + (y / 26) * 1.5 + bay(x, y)));
      S.px(x, y, col);
    }
  });
}
const STARS = Array.from({ length: 70 }, (_, i) => [Math.floor(hsh(i, 1) * W), Math.floor(hsh(i, 2) * 230), hsh(i, 3)]);
// the whole backdrop for a stage, in screen space: sky (fixed), moon, stars, clouds, the far and near city (slow), the
// building next door (a little slower than the tower), the fire's red glow on the smoke over the city, searchlights
function sky(def, cam, f, PT, PB) {
  const g = D.g, ph = PB - PT, skin = def.skin;
  const cols = skin === 'lab' ? ['0', '1', 'H', 'r', 'q'] : skin === 'spire' ? ['0', '1', '2', 'H', 'v'] : ['0', '1', 'I', 'H', 'r'];
  g.drawImage(vgrad(W, ph, cols, [0, 0.35, 0.6, 0.85, 1]), 0, PT);
  for (const [x, y, k] of STARS) { const yy = PT + ((y + cam * 0.05) % 240); if (yy < PB - 70 && ((f >> 4) + Math.floor(k * 9)) % 13) D.px(x, yy, k < 0.15 ? '7' : k < 0.5 ? '5' : '3'); }
  if (skin !== 'lab') g.drawImage(moon(), 10, Math.round(PT + 14 + cam * 0.03));
  // the clouds, drifting
  for (let i = 0; i < 3; i++) { const cl = cloud(i), y = Math.round(PT + 50 + i * 46 + cam * (0.06 + i * 0.02)), x = Math.round(((i * 97 + f * (0.04 + i * 0.015)) % (W + 160)) - 160); if (y < PB) { g.drawImage(cl, x, y); if (x + 160 < W) g.drawImage(cl, x + W + 160, y); } }
  // searchlights from the street, crossing slowly
  if (cam < 900) for (let k = 0; k < 2; k++) {
    const a = -Math.PI / 2 + Math.sin(f / (180 + k * 70) + k * 2) * 0.5, x0 = k ? 20 : 48, y0 = PB + 40 + cam * 0.3;
    for (let r = 30; r < 360; r += 3) { const x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r; if (y < PT || y > PB) continue; const w = 1 + r * 0.06; dfill(x - w / 2, y, w, 3, '4', 4); }
  }
  const far = farCity(), mid = midCity();
  g.drawImage(far, 0, Math.round(PB - far.height + 34 + cam * 0.16));
  g.drawImage(mid, 0, Math.round(PB - mid.height + 70 + cam * 0.3));
  // the glow of the fire on the smoke drifting over the city
  for (let i = 0; i < 6; i++) { const x = ((i * 53 + f * 0.15) % 300) - 30, y = PT + 70 + i * 26 + Math.sin(f / 90 + i) * 6; dfill(x, y, 60, 10, i % 2 ? 'r' : 'H', 3); }
  // the building next door (only by the tower: the title and the menus use the sky without it)
  if (def.nb !== false) {
    const nb = nextDoor(), y = Math.round(PB - nb.height + 64 + cam * 0.72);
    if (y < PB && y + nb.height > PT) {
      g.drawImage(nb, 0, y);
      // its lamps flicker on and off now and then
      for (let fl = 0; fl < NB_N; fl++) for (let k = 0; k < 2; k++) if (hsh(fl, k + 3) < 0.4 && ((f >> 6) + fl * 3 + k) % 17 === 0) D.rect(6 + k * 22, y + 24 + fl * NB_FL, 10, 13, BB.PAL['1']);
    }
  }
}

/* ---------------- facades: one floor of each, 184×32 ---------------- */
// the window holes: what is in them is drawn by game.js (winPic)
const HOLE = (c) => [10 + c * 36, 6, 22, 19];   // x, y in the tile; w, h
const VARS = 4;
function floorTile(skin, v) {
  v = v || 0;
  return painted('fl' + skin + v, FW, 32, S => {
    const sd = v * 13 + 5;
    if (skin === 'brick') {
      bricks(S, 0, 0, FW, 32, sd);
      // the string course at the floor line, the dentils under it
      block(S, 0, 28, FW, 4, 'stone', { b: 3, sd, shadow: false }); for (let x = 1; x < FW; x += 4) S.rect(x, 27, 2, 1, C('stone', 4));
      S.tint(0, 26, FW, 1, INK, () => 0.35);
      for (let c = 0; c < 5; c++) {
        const [x, y, w, h] = HOLE(c);
        // the reveal (the wall's depth), the lintel with its keystone, the sill; rain streaks off the sill's ends
        S.rect(x - 1, y - 1, w + 2, h + 2, C('mortar', 4));
        block(S, x - 3, y - 4, w + 6, 3, 'stone', { b: 2.4, sd: sd + c }); block(S, x + 8, y - 5, 6, 4, 'stone', { b: 1.8, sd: sd + c + 3 });
        block(S, x - 3, y + h + 1, w + 6, 2, 'stone', { b: 2.2, sd: sd + c + 7, sh: 1 });
        streak(S, x - 2, y + h + 4, 1, 27, 0.45); streak(S, x + w + 1, y + h + 4, 1, 27, 0.45);
      }
      // the downpipe between the fourth and fifth bays (it runs the whole height)
      S.tone(140, 0, 3, 28, 'dark', (x) => x === 140 ? 2 : x === 141 ? 3 : 4.5); S.rect(139, 14, 5, 2, C('dark', 3)); S.px(139, 14, C('dark', 1));
      if (v === 1) { S.line(30, 2, 34, 9, C('brick', 6)); S.line(34, 9, 33, 14, C('brick', 6)); S.line(120, 28, 116, 22, C('brick', 6)); }   // cracks
      if (v === 2) { S.tone(76, 2, 16, 3, 'stone', () => 4.6); }   // an old plaque
      if (v === 3) { S.tone(2, 8, 5, 8, 'steel', (x, y) => 3 + (y & 1)); S.rect(2, 8, 5, 1, C('steel', 2)); S.line(4, 16, 4, 27, C('dark', 4)); }   // a vent and its cable
    } else if (skin === 'store') {
      // glazed cream tiles with green-painted cast-iron pilasters, a frieze of tiles and a cornice at the floor line
      S.tone(0, 0, FW, 32, 'tile', (x, y) => { const tx = x % 6, ty = y % 3; let t = 3.1 + (P.hsh(Math.floor(x / 6), Math.floor(y / 3), sd) - 0.5) * 0.8 + (P.fbm(x / 20, y / 10, sd) - 0.5) * 1.4; if (tx === 5 || ty === 2) t += 1.3; else if (ty === 0) t -= 0.7; return t; });
      for (let c = 0; c <= 5; c++) {
        const x = c * 36 + 1;
        S.tone(x - 1, 0, 8, 28, 'green', (xx, yy) => { const k = xx - x; return (k === -1 ? 4.5 : k === 0 ? 1.6 : k === 1 ? 2.3 : k === 3 ? 1.8 : k === 5 ? 3.2 : k === 6 ? 4.6 : 2.8) + ((yy % 8) === 0 ? 0.5 : 0); });
        block(S, x - 2, 0, 10, 3, 'green', { b: 2, sd: c, shadow: false });
        S.tint(x + 7, 0, 2, 28, INK, () => 0.5);
      }
      block(S, 0, 27, FW, 5, 'green', { b: 2.6, sd, shadow: false }); for (let x = 2; x < FW; x += 5) { S.px(x, 29, C('gold', 1)); S.px(x, 30, C('gold', 3)); }
      S.tint(0, 26, FW, 1, INK, () => 0.4);
      for (let c = 0; c < 5; c++) {
        const [x, y, w, h] = HOLE(c);
        S.rect(x - 1, y - 1, w + 2, h + 2, C('green', 5));
        // a striped canvas awning over each window, its scalloped edge, the shadow it throws
        for (let k = 0; k < w + 4; k++) { const st = ((k >> 2) & 1), col = st ? C('red', 2) : C('tile', 0); S.rect(x - 2 + k, y - 5, 1, 4, col); S.px(x - 2 + k, y - 5, st ? C('red', 1) : C('tile', 0)); S.px(x - 2 + k, y - 2, st ? C('red', 4) : C('tile', 3)); if ((k & 3) === 1 || (k & 3) === 2) S.px(x - 2 + k, y - 1, st ? C('red', 3) : C('tile', 2)); }
        S.tint(x - 1, y, w + 2, 2, INK, (xx, yy) => yy === y ? 0.6 : 0.3);
        block(S, x - 2, y + h + 1, w + 4, 2, 'green', { b: 1.8, sd: c });
      }
    } else if (skin === 'hotel') {
      // stucco, rusticated in bands; gilded window surrounds with a pediment and a balustrade under each window
      S.tone(0, 0, FW, 32, 'plaster', (x, y) => { let t = 3 + (P.fbm(x / 10, y / 6, sd, 3) - 0.5) * 1.3; if (y % 8 === 7) t += 1.2; else if (y % 8 === 0) t -= 0.4; return t; });
      for (let c = 0; c <= 5; c++) { const x = c * 36 + 2; S.tone(x - 1, 0, 6, 28, 'plaster', (xx, yy) => (xx === x - 1 ? 4.5 : xx === x ? 1.5 : xx === x + 4 ? 4 : 2.4) + ((yy & 7) === 7 ? 0.8 : 0)); }
      block(S, 0, 28, FW, 4, 'plaster', { b: 2.4, sd, shadow: false }); for (let x = 1; x < FW; x += 3) S.px(x, 29, C('gold', 2));
      for (let c = 0; c < 5; c++) {
        const [x, y, w, h] = HOLE(c);
        S.rect(x - 2, y - 2, w + 4, h + 4, C('gold', 3)); S.rect(x - 2, y - 2, w + 4, 1, C('gold', 1)); S.rect(x - 2, y - 2, 1, h + 4, C('gold', 2)); S.rect(x + w + 1, y - 2, 1, h + 4, C('gold', 4));
        S.rect(x - 1, y - 1, w + 2, h + 2, C('plaster', 5));
        // the pediment: a shallow gilded triangle over the window
        for (let k = 0; k < 4; k++) { S.rect(x - 3 + k * 3, y - 4 - k, w + 6 - k * 6, 1, C('gold', k === 3 ? 1 : 2)); }
        S.rect(x - 4, y - 3, w + 8, 1, C('gold', 3)); S.tint(x - 3, y - 2, w + 6, 1, INK, () => 0.4);
        // the balustrade: little turned balusters
        S.rect(x - 3, y + h + 2, w + 6, 1, C('plaster', 1)); for (let k = 0; k < w + 4; k += 3) { S.px(x - 2 + k, y + h + 3, C('plaster', 2)); S.px(x - 2 + k, y + h + 4, C('plaster', 1)); S.px(x - 2 + k, y + h + 5, C('plaster', 3)); }
        S.rect(x - 3, y + h + 6, w + 6, 1, C('plaster', 4));
      }
    } else if (skin === 'lab') {
      // precast concrete panels with their joints and bolts; a conduit and a duct along the floor; hazard stripes
      S.tone(0, 0, FW, 32, 'concrete', (x, y) => { let t = 3.6 + (P.fbm(x / 12, y / 8, sd, 3) - 0.5) * 1.4 + (P.hsh(x, y, sd) < 0.04 ? 0.8 : 0); if (x % 18 === 0) t += 1.6; else if (x % 18 === 1) t -= 0.6; if (y === 15) t += 1.4; else if (y === 16) t -= 0.5; return t; });
      for (let x = 0; x < FW; x += 18) for (const y of [2, 13, 18, 29]) { S.px(x + 3, y, C('concrete', 1)); S.px(x + 4, y + 1, C('concrete', 5)); }
      block(S, 0, 27, FW, 5, 'steel', { b: 3.6, sd, shadow: false }); for (let x = 0; x < FW; x += 6) S.rect(x, 30, 3, 2, PL('m')); for (let x = 3; x < FW; x += 6) S.rect(x, 30, 3, 2, C('dark', 5));
      S.tone(0, 25, FW, 2, 'steel', (x, y) => y === 25 ? 2 : 4); for (let x = 7; x < FW; x += 23) S.rect(x, 24, 2, 4, C('steel', 3));
      for (let c = 0; c < 5; c++) {
        const [x, y, w, h] = HOLE(c);
        S.rect(x - 2, y - 2, w + 4, h + 4, C('alu', 3)); S.rect(x - 2, y - 2, w + 4, 1, C('alu', 1)); S.rect(x + w + 1, y - 2, 1, h + 4, C('alu', 4));
        S.tint(x - 2, y + h + 2, w + 4, 1, INK, () => 0.5);
      }
      if (v === 1) { S.tone(2, 4, 6, 6, 'gold', () => 1); S.rect(4, 5, 2, 3, C('dark', 5)); S.px(4, 9, C('dark', 5)); }   // a warning sign
      if (v === 2) { S.tone(2, 3, 5, 20, 'steel', (x) => 2 + (x - 2) * 0.6); for (let y = 5; y < 22; y += 3) S.rect(2, y, 5, 1, C('steel', 5)); }   // a vent stack
    } else {
      // spire: a glass curtain wall, the city reflected in it, steel mullions; dark spandrels at the floor line
      S.tone(0, 0, FW, 32, 'glass', (x, y) => 4.6 + (y / 32) * 1.6 - (((x + y * 2) % 41) < 3 ? 1.2 : 0) + (P.noise(x / 7, y / 30, sd) - 0.5));
      // the reflection of the far city in the lower part of each floor
      for (let x = 0; x < FW; x++) { const hh = Math.floor(4 + P.noise(x / 5, 3, 91 + v) * 10); for (let y = 25 - hh; y < 25; y++) S.px(x, y, (P.hsh(x, y, 4) < 0.05) ? C('lamp', 3) : C('glass', 6)); }
      for (let x = 0; x < FW; x += 12) { S.rect(x, 0, 2, 32, C('steel', 4)); S.rect(x, 0, 1, 32, C('steel', 2)); }
      S.tone(0, 25, FW, 7, 'dark', (x, y) => y === 25 ? 1.6 : y === 26 ? 2.6 : 4.4 + (x % 12 === 0 ? -1 : 0));
      for (let c = 0; c < 5; c++) { const [x, y, w, h] = HOLE(c); S.rect(x - 1, y - 1, w + 2, h + 2, C('steel', 3)); S.rect(x - 1, y - 1, w + 2, 1, C('steel', 1)); }
    }
    // the holes
    for (let c = 0; c < 5; c++) { const [x, y, w, h] = HOLE(c); S.clear(x, y, w, h); }
  });
}
// the building's left edge: quoins / a pilaster / a steel corner, and the shadow round it (one floor, stacked)
function cornerTile(skin) {
  return painted('cn' + skin, 12, 32, S => {
    if (skin === 'brick') { bricks(S, 0, 0, 12, 32, 5); for (let y = 0; y < 32; y += 8) { const wq = (y & 8) ? 7 : 10; block(S, 0, y, wq, 4, 'stone', { b: 3, sd: y, shadow: false }); } }
    else if (skin === 'store') S.tone(0, 0, 12, 32, 'green', (x, y) => (x < 2 ? 4.5 : x === 2 ? 1.5 : 2.6) + (y % 8 === 0 ? 0.6 : 0));
    else if (skin === 'hotel') S.tone(0, 0, 12, 32, 'plaster', (x, y) => (x < 2 ? 4.4 : x === 2 ? 1.4 : 2.8) + ((y & 7) === 7 ? 1 : 0));
    else if (skin === 'lab') S.tone(0, 0, 12, 32, 'concrete', (x, y) => (x < 2 ? 5 : x === 2 ? 2 : 3.4) + (P.noise(x, y / 4, 3) - 0.5));
    else S.tone(0, 0, 12, 32, 'steel', (x) => x < 2 ? 5.4 : x === 2 ? 1.4 : x < 6 ? 3.6 : 4.6);
    S.rect(0, 0, 1, 32, INK);
    S.tint(9, 0, 3, 32, INK, x => 0.15 * (x - 8));
  });
}
function corner(skin, y0, y1) {
  if (y1 <= y0) return;
  const t = cornerTile(skin), g = D.g; g.save(); g.beginPath(); g.rect(FAC, y0, 12, y1 - y0); g.clip();
  // the tiles line up with the floors: the tile's foot on the street line (y1 at the street, or the floors above it)
  for (let y = y1 - (((y1 - y0) / 32 | 0) + 1) * 32; y < y1; y += 32) g.drawImage(t, FAC, y);
  g.restore();
}

/* ---------------- what is in a window ---------------- */
// the sash and frame per skin (painted over the room)
const SASH = { brick: ['stone', 0.6], store: ['green', 1.6], hotel: ['gold', 1.4], lab: ['alu', 1.2], spire: ['steel', 2.6] };
function sash(S, skin, broken) {
  const [r, b] = SASH[skin] || SASH.brick, col = t => C(r, Math.floor(b + t));
  S.rect(0, 0, 22, 1, col(0)); S.rect(0, 18, 22, 1, col(1.6)); S.rect(0, 0, 1, 19, col(0.4)); S.rect(21, 0, 1, 19, col(1.4));
  if (skin === 'spire') { S.rect(0, 12, 22, 1, col(0.8)); return; }
  if (skin === 'lab') { S.rect(10, 0, 2, 19, col(0.6)); S.px(11, 0, col(1.6)); return; }
  S.rect(0, 9, 22, 2, col(0.3)); S.rect(0, 10, 22, 1, col(1.4));   // the meeting rail
  if (!broken) { S.rect(10, 0, 1, 19, col(0.8)); S.rect(11, 0, 1, 19, col(1.8)); }
  if (skin === 'store') { S.rect(0, 4, 22, 1, col(0.8)); }
  if (skin === 'hotel') { for (const [x, y] of [[1, 1], [2, 1], [1, 2], [20, 1], [19, 1], [20, 2]]) S.px(x, y, C('plaster', 3)); }
}
// the glass: a sheen across it, the night (or the room's lamp) in it
function glassSheen(S, k) { for (let i = 0; i < 2; i++) { const x0 = 3 + i * 4; for (let y = 1; y < 18; y++) { const x = x0 + (18 - y) * 0.7 | 0; if (x > 0 && x < 21 && (i === 0 || y & 1)) S.tint(x, y, i ? 1 : 2, 1, C('glass', 0), () => k); } } }
// kind: dark / lit / smoke (a lit room the smoke is filling: the person waiting) / fire (fr 0..1: the flicker) / char / board
function winPic(skin, kind, v, fr) {
  return painted('w' + skin + kind + (v | 0) + (fr | 0), 22, 19, S => {
    const sd = (v | 0) * 7 + 3;
    if (kind === 'board') {
      S.tone(0, 0, 22, 19, 'night', () => 5);
      for (let i = 0; i < 4; i++) { const y = 1 + i * 5; S.tone(0, y, 22, 4, 'wood', (x, yy) => 2.4 + (yy === y ? -1 : yy === y + 3 ? 1.4 : 0) + (P.noise(x / 6, yy * 3 + i * 9, 5) - 0.5) * 1.2 + (i & 1 ? 0.6 : 0)); S.px(2, y + 1, C('steel', 2)); S.px(19, y + 2, C('steel', 2)); }
      S.line(1, 1, 20, 17, C('wood', 4), 2); S.line(1, 0, 20, 16, C('wood', 1));
      return;
    }
    if (kind === 'dark') {
      // a dark room: the back wall, a piece of furniture against it, curtains or blinds; the night in the glass
      S.tone(0, 0, 22, 19, 'night', (x, y) => 2.6 + y / 19 * 2 + (P.noise(x / 4, y / 4, sd) - 0.5) * 0.6);
      const kd = v % 4;
      if (kd === 0) { S.tone(0, 1, 5, 17, 'violet', (x, y) => 3.4 + (x & 1) * 0.6 + y * 0.04); S.tone(17, 1, 5, 17, 'violet', (x, y) => 3.4 + (x & 1) * 0.6 + y * 0.04); }   // drawn curtains
      else if (kd === 1) { for (let y = 1; y < 9; y += 2) S.rect(1, y, 20, 1, C('alu', 4)); S.rect(1, 9, 20, 1, C('alu', 3)); }   // blinds half down
      else if (kd === 2) { S.tone(13, 12, 7, 6, 'wood', (x, y) => 4.4); S.rect(14, 6, 5, 6, C('night', 5)); S.rect(15, 4, 3, 2, C('lamp', 6)); }   // a lamp (off) on a cabinet
      else { S.tone(3, 12, 10, 6, 'leaf', (x, y) => 3.6 + (P.hsh(x, y, 4) < 0.3 ? 0.8 : 0)); S.rect(5, 16, 5, 3, C('red', 4)); }   // a plant on the sill
      glassSheen(S, 0.35);
    } else if (kind === 'lit' || kind === 'smoke') {
      // a room lit by a lamp: warm back wall brighter by the lamp, wallpaper stripes, a picture, the lamp, curtains tied back
      const lx = v & 1 ? 16 : 6;
      S.tone(0, 0, 22, 19, 'lamp', (x, y) => 1.2 + Math.hypot(x - lx, y - 6) / 10 + ((x % 4) === 0 ? 0.4 : 0) + y / 19 * 0.8);
      S.tone(0, 14, 22, 5, 'wood', (x, y) => 3 + (y - 14) * 0.3);   // the wainscot / the back of a sofa
      if (v % 3 === 0) { S.rect(lx > 11 ? 3 : 13, 4, 6, 5, C('wood', 4)); S.tone(lx > 11 ? 4 : 14, 5, 4, 3, 'teal', (x, y) => 2 + y * 0.1); }   // a picture
      S.rect(lx - 2, 4, 5, 3, C('cloth', 0)); S.rect(lx - 3, 7, 7, 1, C('cloth', 2)); S.px(lx, 8, C('wood', 4)); S.rect(lx, 9, 1, 5, C('wood', 4));   // the lamp
      S.tone(0, 0, 3, 19, 'red', (x, y) => 2.4 + x * 0.4 + (y > 10 ? 0.6 : 0)); S.tone(19, 0, 3, 19, 'red', (x, y) => 2.4 + (21 - x) * 0.4 + (y > 10 ? 0.6 : 0));   // curtains
      if (kind === 'smoke') S.tint(0, 0, 22, 19, C('smoke', 3), (x, y) => 0.6 - y / 19 * 0.5);
      glassSheen(S, 0.2);
    } else if (kind === 'fire') {
      // the room on fire: the back wall glowing, the furniture black against it, the glass gone, the frame scorched
      S.tone(0, 0, 22, 19, 'red', (x, y) => (fr ? 2.2 : 2.8) + (18 - y) / 19 * 2 + (P.noise(x / 3, y / 3, sd + fr) - 0.5) * 1.2);
      const kd = v % 3;
      if (kd === 0) { S.rect(3, 9, 7, 9, INK); S.rect(3, 6, 2, 3, INK); S.rect(14, 12, 6, 6, INK); }   // a chair, a table
      else if (kd === 1) { S.rect(2, 4, 8, 14, INK); for (let y = 6; y < 18; y += 4) S.rect(3, y, 6, 1, C('red', 5)); }   // a bookcase
      else { S.rect(12, 11, 9, 7, INK); S.rect(13, 9, 2, 2, INK); S.rect(1, 13, 5, 5, INK); }
      // soot on the frame, shards of glass in the corners
      S.tint(0, 0, 22, 19, INK, (x, y) => (x < 1 || x > 20 || y < 1) ? 0.8 : 0);
      for (const [x, y, dx] of [[1, 1, 1], [20, 1, -1], [1, 17, 1]]) for (let k = 0; k < 3; k++) S.px(x + k * dx, y + (y > 9 ? -k : k) * 0, C('glass', 1));
      sash(S, skin, true); S.tint(0, 0, 22, 19, INK, (x, y) => (x === 0 || x === 21 || y === 0 || y === 18 || y === 9 || y === 10) ? 0.7 : 0);
      return;
    } else if (kind === 'char') {
      // burnt out and wet: black char, the beams, water dripping; no glass
      S.tone(0, 0, 22, 19, 'dark', (x, y) => 4.8 + (P.noise(x / 3, y / 3, sd) - 0.5) * 1.6 + y / 19 * 0.6);
      S.rect(0, 4, 22, 1, C('dark', 3)); S.line(4, 5, 9, 18, C('dark', 3)); S.rect(14, 13, 6, 5, C('dark', 3)); S.px(15, 13, C('dark', 2));
      for (let i = 0; i < 4; i++) S.px(3 + i * 5, 2 + (i & 1) * 3, PL('r'));   // the last embers
      sash(S, skin, true); S.tint(0, 0, 22, 19, INK, (x, y) => (x <= 1 || x >= 20 || y <= 1 || y >= 17 || y === 9 || y === 10) ? 0.75 : 0);
      return;
    }
    sash(S, skin, false);
  });
}
// the soot a fire leaves on the wall above its window (drawn while it burns and after)
function soot() {
  return painted('soot', 30, 26, S => {
    for (let y = 0; y < 26; y++) for (let x = 0; x < 30; x++) {
      const dx = (x - 15) / 15, up = (25 - y) / 25, wdt = 0.55 + up * 0.5, e = 1 - Math.abs(dx) / wdt;
      const k = e * (1 - up * 0.75) + (P.fbm(x / 5, y / 4, 66) - 0.5) * 0.7;
      if (k > 0.2 && bay(x, y) < k * 0.95) S.px(x, y, k > 0.55 ? INK : C('dark', 5));
    }
  });
}

/* ---------------- flames, glow, smoke ---------------- */
const flame = P.flame;
// a red-orange light thrown on the wall round a burning window: a halo of warm colour, stronger near the window
function glow(lv) {
  // light, so see-through (bitbox-spec: light, flames and smoke may be translucent): three rings of warm light whose
  // edges are dithered into each other, the wall's bricks showing through
  return strip('glow' + lv, 76, 66, g => {
    const S = P.surf(76, 66), A = [0.1, 0.2, 0.32].map(a => a * (0.75 + lv * 0.12));
    const ring = A.map((a, i) => P.u32(255, i === 2 ? 150 : 110, 40, Math.round(a * 255)));
    for (let y = 0; y < 66; y++) for (let x = 0; x < 76; x++) {
      const dx = (x - 38) / 38, dy = (y - 36) / 30, r = Math.sqrt(dx * dx + dy * dy); if (r >= 1) continue;
      const q = (1 - r) * 3.2 + bay(x, y) * 0.6 - 0.3, i = Math.min(2, Math.floor(q));
      if (i >= 0) S.px(x, y, ring[i]);
    }
    S.canvas(g.canvas);
  });
}
// a puff of smoke or steam (cached per size / colour / fade): lit on its upper side, shaded under
const PUFF = {};
function puff(cx, cy, r, c, fade) {
  const ri = Math.max(1, Math.round(r)), fq = Math.round(clamp(fade, 0, 1) * 6), key = ri + c + fq;
  let cv = PUFF[key];
  if (!cv) {
    const n = ri * 2 + 1, S = P.surf(n, n), base = P.pal(c), [R, G, B] = BB.RGB[c] || [128, 128, 128];
    const lite = P.u32(R + (255 - R) * 0.3, G + (255 - G) * 0.3, B + (255 - B) * 0.3), dark = P.u32(R * 0.6, G * 0.6, B * 0.7);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = (x - ri) / (ri + 0.5), dy = (y - ri) / (ri + 0.5), d = Math.hypot(dx, dy); if (d >= 1) continue;
      if (!dith(x, y, (1 - d * 0.6) * (1 - fq / 6))) continue;
      const sh = dx * 0.4 + dy * 0.7;
      S.px(x, y, ri > 2 && sh < -0.35 ? lite : ri > 2 && sh > 0.45 ? dark : base);
    }
    cv = PUFF[key] = S.canvas();
  }
  D.g.drawImage(cv, Math.round(cx - ri), Math.round(cy - ri));
}

/* ---------------- the ground floor, the street, the truck, the roof ---------------- */
// the ground floor, painted once per skin (184×32 over the street line): the shop windows, the doors, the awning
function lobbyPic(skin) {
  return painted('lb' + skin, FW, 40, S => {
    const wall = skin === 'spire' ? 'steel' : skin === 'lab' ? 'concrete' : skin === 'hotel' ? 'plaster' : skin === 'store' ? 'tile' : 'stone';
    S.tone(0, 0, FW, 40, wall, (x, y) => 3.4 + (P.fbm(x / 10, y / 6, 4) - 0.5) * 1.2 + (y % 10 === 9 ? 1 : 0));
    // the sign band over the windows
    S.tone(0, 0, FW, 9, 'dark', (x, y) => y === 0 ? 2 : y === 8 ? 5.5 : 4.4);
    for (let c = 0; c < 5; c++) {
      const x = 10 + c * 36;
      if (c === 2) {   // the doors: two glass doors in a bronze frame, lit inside, the push bars
        S.rect(x - 3, 13, 28, 27, C('gold', 4)); S.rect(x - 3, 13, 28, 1, C('gold', 2));
        for (const dx of [0, 12]) { S.tone(x + dx - 1, 15, 11, 25, 'lamp', (xx, yy) => 1.2 + (yy - 15) / 25 * 1.8); S.rect(x + dx - 1, 15, 11, 1, C('gold', 3)); S.rect(x + dx + 1, 27, 7, 1, C('steel', 2)); S.line(x + dx + 1, 37, x + dx + 7, 19, C('lamp', 0)); }
        S.rect(x + 10, 15, 2, 25, C('gold', 4));
        continue;
      }
      // a shop window: the display lit, things in it (by skin), the stall riser under it
      S.rect(x - 2, 14, 26, 20, C('dark', 4)); S.rect(x - 2, 14, 26, 1, C('steel', 2));
      S.tone(x - 1, 15, 24, 18, 'lamp', (xx, yy) => 0.8 + (yy - 15) / 18 * 2.4 + Math.abs(xx - x - 11) / 24);
      const k = (c + skin.length) % 3;
      if (skin === 'store' || skin === 'brick') {
        if (k === 0) for (let i = 0; i < 3; i++) { const mx = x + 2 + i * 7; S.rect(mx + 1, 18, 3, 3, C('skin', 2)); S.tone(mx, 21, 5, 9, i === 1 ? 'blue' : 'red', (xx, yy) => 2 + (xx - mx) * 0.3); S.rect(mx + 2, 30, 1, 3, C('dark', 3)); }   // mannequins
        else if (k === 1) for (let i = 0; i < 4; i++) S.tone(x + 1 + i * 5, 26 - (i & 1) * 4, 4, 7 + (i & 1) * 4, i & 1 ? 'teal' : 'gold', (xx, yy) => 1.5 + (xx - x) % 5 * 0.4);   // boxes
        else { S.rect(x + 1, 22, 20, 1, C('wood', 3)); S.rect(x + 1, 28, 20, 1, C('wood', 3)); for (let i = 0; i < 6; i++) S.rect(x + 2 + i * 3, 19 + (i % 2), 2, 3, i % 3 ? C('red', 2) : C('green', 1)); for (let i = 0; i < 6; i++) S.rect(x + 2 + i * 3, 25, 2, 3, i % 2 ? C('blue', 2) : C('gold', 1)); }   // shelves
      } else if (skin === 'hotel') { S.rect(x + 4, 20, 14, 10, C('red', 3)); S.rect(x + 6, 18, 10, 2, C('gold', 1)); S.rect(x + 3, 30, 16, 2, C('wood', 3)); }   // a velvet couch
      else { S.rect(x + 2, 22, 18, 9, C('steel', 3)); S.rect(x + 4, 23, 8, 4, C('teal', 2)); S.px(x + 16, 24, PL('h')); S.px(x + 16, 26, PL('p')); }   // a machine with its screen
      S.line(x, 31, x + 8, 16, C('lamp', 0)); S.line(x + 3, 31, x + 11, 16, C('lamp', 1));   // the sheen on the glass
      S.rect(x + 10, 14, 2, 20, C('dark', 4));
      block(S, x - 3, 34, 28, 6, wall, { b: 3.6, sd: c, shadow: false });
    }
    // the awning over the whole front, in the skin's stripes, its scalloped hem
    const aw = skin === 'store' ? ['red', 'tile'] : skin === 'hotel' ? ['red', 'gold'] : skin === 'lab' ? ['green', 'alu'] : skin === 'spire' ? ['teal', 'alu'] : ['green', 'stone'];
    for (let x = 0; x < FW; x++) { const st = ((x >> 2) & 1), r = aw[st]; for (let y = 9; y < 13; y++) S.px(x, y, C(r, (y === 9 ? 0 : y === 12 ? 2.6 : 1.4) + (r === 'tile' || r === 'stone' || r === 'alu' ? 0.4 : 0))); if ((x & 3) === 1 || (x & 3) === 2) S.px(x, 13, C(r, 3)); }
    S.tint(0, 14, FW, 2, INK, (x, y) => y === 14 ? 0.6 : 0.3);
  });
}
function lobby(skin, y, f, name) {
  // y: the screen y of the street line (floor 0 is y-32..y; the sign band rises over it)
  D.g.drawImage(lobbyPic(skin), FAC, y - 40);
  // the shop windows' lamps flicker as the fire takes the floor above
  for (let c = 0; c < 5; c++) if (c !== 2 && ((f >> 5) + c * 3) % 11 === 0) dfill(66 + c * 36 - 1, y - 25, 24, 18, '1', 8);
  // the name over the entrance in lit letters on the sign band
  const tw = D.tw(name); D.rect(140 - tw / 2 - 4, y - 40, tw + 8, 9, '0'); D.text(name, 140, y - 39, skin === 'hotel' ? 'm' : skin === 'lab' ? 'x' : 'n', { a: 'c', sh: false });
}
// the street: the kerb and the pavement, the road, its markings, a drain, the hydrant and the hose to the truck;
// the beacons and the fire shine in the wet road
function streetPic() {
  return painted('street', W, 48, S => {
    // the pavement under the tower (from the corner) and the kerb
    S.tone(0, 0, W, 4, 'concrete', (x, y) => y === 0 ? 1.4 : 3 + (x % 12 === 0 ? 1 : 0) + (P.hsh(x, y, 2) - 0.5) * 0.8);
    S.tone(0, 4, W, 2, 'concrete', (x, y) => y === 4 ? 2 : 4.4);
    // the road: asphalt grain, cracks, a manhole, the lane dashes, a puddle
    S.tone(0, 6, W, 42, 'asph', (x, y) => 2.8 + (P.fbm(x / 9, y / 5, 31, 3) - 0.5) * 1.6 + (P.hsh(x, y, 5) < 0.06 ? -0.8 : 0) + (y - 6) / 42 * 0.8);
    for (let x = 6; x < W; x += 24) S.tone(x, 26, 12, 2, 'stone', (xx, yy) => 1.4 + (P.hsh(xx, yy, 7) < 0.25 ? 1.6 : 0));
    S.line(150, 8, 158, 14, C('asph', 5)); S.line(158, 14, 156, 19, C('asph', 5)); S.line(40, 36, 52, 33, C('asph', 5));
    S.ell(196, 18, 7, 3, C('asph', 1)); S.ell(196, 18, 6, 2, C('asph', 3)); for (let x = 191; x <= 201; x += 2) S.px(x, 18, C('asph', 5));
    S.ell(110, 39, 18, 3, C('glass', 6)); S.ell(110, 39, 14, 2, C('glass', 5));
    // the drain in the kerb
    S.rect(170, 4, 10, 3, C('dark', 5)); for (let x = 171; x < 180; x += 2) S.px(x, 5, C('dark', 3));
    // the hoses: from the hydrant along the kerb to the truck
    S.tone(46, 8, 30, 2, 'cloth', (x, y) => y === 8 ? 1 : 2.6); S.line(46, 9, 40, 11, C('cloth', 2), 2);
  });
}
function hydrant() {
  return painted('hyd', 10, 13, S => {
    S.tone(2, 3, 6, 9, 'red', (x, y) => (x === 2 ? 1.2 : x === 3 ? 1.6 : x === 7 ? 3.6 : 2.4));
    S.tone(1, 1, 8, 2, 'red', (x, y) => y === 1 ? 1 : 2.8); S.rect(3, 0, 4, 1, C('red', 2));
    S.tone(0, 5, 2, 3, 'steel', (x, y) => 2 + y * 0.2); S.tone(8, 5, 2, 3, 'steel', (x, y) => 3);
    S.rect(1, 12, 8, 1, C('red', 4));
    S.outline(INK);
  });
}
function street(y, f) {
  D.g.drawImage(streetPic(), 0, y);
  // the beacons' red and the fire's orange in the wet road
  const g = D.g; g.globalAlpha = 0.35;
  for (let i = 0; i < 6; i++) D.rect(4 + (i * 13) % 50, y + 10 + i * 4, 16 + (i * 7) % 12, 1, (f >> 3) & 1 ? 'p' : 'y');
  D.rect(98, y + 38, 24, 1, 'n'); D.rect(102, y + 40, 16, 1, 'o');
  g.globalAlpha = 1;
  D.g.drawImage(hydrant(), 66, y - 13);
}
// LADDER 9: the cab on the left, the pump body and its lockers, the turntable at PVX over the rear wheels, the outriggers
// down on the road (the ladder is up), the light bar; the chief at the turntable controls is drawn by draw.js
function truckPic(lt) {
  return painted('truck' + lt, 66, 34, S => {
    const by = 30;   // the road line in the picture
    // the outriggers down to the road
    for (const ox of [24, 56]) { S.tone(ox, by - 10, 3, 10, 'steel', (x) => x === ox ? 1.6 : 3.4); S.tone(ox - 2, by - 1, 7, 2, 'dark', (x, y) => y === by - 1 ? 2 : 4); }
    // the body
    S.tone(2, by - 17, 62, 12, 'red', (x, y) => { const yy = y - (by - 17); return yy === 0 ? 0.8 : yy === 1 ? 1.4 : yy >= 10 ? 3.6 : 2.2 + (x % 11 === 0 ? 0.8 : 0); });
    // the lockers: chrome-edged doors with handles, a white band, the number in gold leaf
    for (let k = 0; k < 4; k++) { const lx = 24 + k * 10; S.rect(lx, by - 15, 9, 7, C('red', 3)); S.rect(lx, by - 15, 9, 1, C('steel', 1)); S.rect(lx + 7, by - 12, 1, 2, C('steel', 0)); }
    S.tone(2, by - 8, 62, 2, 'stone', (x, y) => y === by - 8 ? 0 : 1.4);
    S.tone(4, by - 6, 58, 1, 'steel', () => 1);
    // the cab: the roof, the windscreen with the night in it, the door, the grille
    S.tone(2, by - 26, 20, 10, 'red', (x, y) => (y === by - 26 ? 0.8 : 2) + (x < 4 ? -0.4 : 0));
    S.tone(4, by - 24, 14, 6, 'glass', (x, y) => 3.4 + (y - (by - 24)) * 0.3 - ((x + y) % 7 === 0 ? 2 : 0)); S.rect(4, by - 24, 14, 1, C('glass', 1));
    S.rect(11, by - 24, 1, 6, C('red', 4)); S.rect(14, by - 17, 5, 1, C('steel', 1));
    S.tone(0, by - 16, 3, 8, 'steel', (x, y) => 1 + (y & 1)); S.rect(0, by - 9, 3, 2, C('lamp', 0));
    // the light bar on the cab: lt picks which lamps are lit
    S.rect(3, by - 28, 16, 2, C('dark', 4));
    for (let k = 0; k < 4; k++) S.rect(4 + k * 4, by - 28, 3, 2, ((k + lt) & 1) ? PL('p') : C('red', 4));
    // the turntable and the ladder's heel (the ladder itself is drawn by draw.js from PVX, PVY)
    S.tone(24, by - 22, 14, 5, 'steel', (x, y) => y === by - 22 ? 1 : 3); S.tone(26, by - 25, 10, 3, 'steel', (x, y) => 2 + (y - (by - 25)) * 0.5);
    // the ladder's bed along the body, its rungs
    S.rect(36, by - 20, 28, 1, C('steel', 2)); S.rect(36, by - 18, 28, 1, C('steel', 4)); for (let x = 38; x < 64; x += 3) S.px(x, by - 19, C('steel', 3));
    // the wheels: tyre, rim, hub; the mudguards
    for (const wx of [12, 48]) { S.ell(wx, by - 2, 5, 5, C('rubber', 3)); S.ell(wx, by - 2, 3, 3, C('steel', 3)); S.ell(wx, by - 2, 1.5, 1.5, C('steel', 1)); S.tone(wx - 6, by - 8, 13, 1, 'dark', () => 4); }
    S.outline(INK);
  });
}
function truck(y, f) {
  // y: the screen y of the street line (the picture's road line is 30)
  D.g.drawImage(truckPic((f >> 3) & 1), 0, y - 30);
  if ((f >> 3) & 1) { D.g.globalAlpha = 0.25; ell(10, y - 28, 14, 8, 'p'); D.g.globalAlpha = 1; }
}
// the roof's furniture (behind the parapet), painted per skin, 184 wide × 80 high (its foot on the roof line)
function roofPic(skin) {
  return painted('rf' + skin, FW, 80, S => {
    const ry = 74;   // the roof line in the picture (the parapet is over it)
    if (skin === 'spire') {
      // the helipad deck on its frame, the mast with its rungs and the beacon housing
      S.tone(20, ry - 11, 150, 4, 'dark', (x, y) => y === ry - 11 ? 1.4 : 3.6); for (let x = 24; x < 170; x += 8) { S.rect(x, ry - 7, 1, 2, C('steel', 4)); S.px(x + 4, ry - 12, C('gold', 2)); }
      S.rect(150, ry - 68, 3, 64, C('steel', 3)); S.rect(150, ry - 68, 1, 64, C('steel', 1)); for (let i = 0; i < 6; i++) S.line(150, ry - 68 + i * 10, 158, ry - 64 + i * 10, C('steel', 4));
      S.tone(26, ry - 22, 22, 16, 'steel', (x, y) => (y === ry - 22 ? 1 : 3) + (x % 4 === 0 ? 0.6 : 0)); S.rect(30, ry - 18, 6, 10, C('dark', 5));
    } else {
      // a timber water tank: staves, iron hoops, the conical roof, on steel legs braced across
      const tx = 134;
      S.tone(tx - 12, ry - 40, 24, 20, 'wood', (x, y) => 2 + Math.abs(x - tx + 4) / 12 * 2.4 + ((x - tx) % 3 === 0 ? 0.6 : 0));
      for (const yy of [ry - 37, ry - 30, ry - 23]) S.tone(tx - 12, yy, 24, 1, 'steel', (x) => 3 + Math.abs(x - tx) / 12);
      for (let k = 0; k < 7; k++) S.tone(tx - 12 + k * 2, ry - 41 - k, 24 - k * 4, 1, 'wood', (x) => 3.4 + (x - tx) / 12);
      for (const lx of [tx - 10, tx + 9]) S.tone(lx, ry - 20, 2, 14, 'steel', (x) => x === lx ? 2.4 : 4);
      S.line(tx - 9, ry - 19, tx + 9, ry - 8, C('steel', 4)); S.line(tx + 9, ry - 19, tx - 9, ry - 8, C('steel', 4));
      S.line(tx - 12, ry - 26, tx - 16, ry - 6, C('steel', 3));   // the ladder up to it
      // the stair house: its door, a lamp over it
      const sw = skin === 'lab' ? 'concrete' : skin === 'hotel' ? 'plaster' : skin === 'store' ? 'tile' : 'brick';
      if (sw === 'brick') bricks(S, 24, ry - 24, 30, 18, 61, { base: 3.2 }); else S.tone(24, ry - 24, 30, 18, sw, (x, y) => 3.4 + (x > 50 ? 1 : 0));
      block(S, 22, ry - 27, 34, 3, 'stone', { b: 3, sd: 2 }); S.tone(34, ry - 19, 8, 13, 'wood', (x, y) => 3.6 + (x === 34 ? -0.8 : 0)); S.px(40, ry - 13, C('gold', 1));
      // a fan unit, its grille
      S.tone(76, ry - 14, 22, 8, 'alu', (x, y) => (y === ry - 14 ? 1 : 3) + ((x & 1) ? 0.6 : 0)); S.ell(87, ry - 10, 3, 3, C('dark', 4));
      if (skin === 'lab') { for (let k = 0; k < 2; k++) { S.tone(60 + k * 8, ry - 34, 4, 28, 'steel', (x) => x === 60 + k * 8 ? 1.4 : 3.4); S.rect(59 + k * 8, ry - 35, 6, 2, C('steel', 4)); } }   // chimneys
      else if (skin === 'hotel') { S.tone(92, ry - 46, 2, 40, 'steel', (x) => x === 92 ? 2 : 4); for (let i = 0; i < 5; i++) S.rect(86, ry - 44 + i * 4, 14, 1, C('gold', 2)); }   // the old sign's frame
    }
  });
}
// the parapet: coping stones over the roof line
function parapet(skin) {
  return painted('pp' + skin, FW, 8, S => {
    const r = skin === 'spire' ? 'steel' : skin === 'lab' ? 'concrete' : skin === 'hotel' ? 'plaster' : skin === 'store' ? 'green' : 'stone';
    S.tone(0, 0, FW, 6, r, (x, y) => (y === 0 ? 1 : y === 1 ? 1.8 : 3) + (x % 16 === 0 ? 1.2 : 0) + (P.noise(x / 4, y, 3) - 0.5) * 0.6);
    S.rect(0, 6, FW, 2, INK);
  });
}

// the bucket (28×19): a red steel cage, its chrome rail and posts, the white band with the company number in gold leaf,
// rivets, the platform under it; hot: glowing orange (the heat gauge near full)
const NINE = ['111', '101', '111', '001', '111'];
function bucket(hot) {
  return painted('bk' + hot, 28, 19, S => {
    const R = hot ? 'gold' : 'red', b = hot ? 2.2 : 2;
    // the rail and its posts
    S.tone(1, 0, 26, 2, 'steel', (x, y) => y === 0 ? 0.4 : 2.6); for (const px of [1, 13, 25]) S.tone(px, 2, 2, 3, 'steel', (x) => x === px ? 1.4 : 3.4);
    // the box
    S.tone(2, 4, 24, 13, R, (x, y) => b + (y === 4 ? -1.4 : y === 5 ? -0.6 : y >= 15 ? 1.6 : 0) + (x === 2 ? -0.6 : x >= 24 ? 1.2 : 0) + (x > 4 && x < 9 && y > 5 && y < 9 ? -0.8 : 0));
    S.tone(2, 8, 24, 5, 'stone', (x, y) => y === 8 ? 0 : y === 12 ? 1.8 : 0.7);
    for (let x = 4; x < 25; x += 5) if (x < 10 || x > 18) { S.px(x, 9, C('red', 2)); S.px(x + 1, 10, C('red', 2)); S.px(x, 11, C('red', 2)); }   // chevrons
    NINE.forEach((r, yy) => [...r].forEach((ch, xx) => { if (ch === '1') S.px(13 + xx, 8 + yy, C('red', yy === 0 ? 2 : 3)); }));
    for (const rx of [3, 24]) for (const ry of [6, 14]) { S.px(rx, ry, C(R, 0)); S.px(rx, ry + 1, C(R, 4)); }
    S.tone(3, 17, 22, 2, 'dark', (x, y) => y === 17 ? 3 : 5);
    S.outline(INK); S.clear(3, 2, 10, 2); S.clear(15, 2, 10, 2);   // (see her through the rail)
  });
}
// a balcony w wide: the railing (wrought iron, a lit top rail, scrolls between the bars), the concrete slab, the
// brackets under it and their shadow. 17 high: the railing 0..9, the slab 9..15, the shadow under
function balcony(w) {
  return painted('bal' + w, w, 18, S => {
    S.tone(0, 0, w, 2, 'steel', (x, y) => y === 0 ? 1 : 3.6);
    for (let x = 1; x < w - 1; x += 3) { S.rect(x, 2, 1, 7, C('dark', 3)); if (x % 6 === 1 && x + 3 < w) { S.px(x + 1, 4, C('dark', 2)); S.px(x + 2, 5, C('dark', 3)); S.px(x + 1, 6, C('dark', 3)); } }
    S.rect(0, 0, 1, 9, C('steel', 2)); S.rect(w - 1, 0, 1, 9, C('steel', 4)); S.rect(0, 7, w, 1, C('dark', 4));
    S.tone(0, 9, w, 6, 'concrete', (x, y) => (y === 9 ? 1 : y === 10 ? 2 : y === 14 ? 5 : 3.4) + (P.noise(x / 3, y, 5) - 0.5) * 0.6);
    for (const bx of [3, w - 6]) S.tone(bx, 15, 3, 2, 'concrete', (x, y) => 4.6);
    S.rect(0, 15, w, 1, INK); S.rect(2, 16, w - 4, 1, C('dark', 5));
  });
}
function railPic(w) {
  return painted('rl' + w, w, 9, S => {
    S.tone(0, 0, w, 2, 'steel', (x, y) => y === 0 ? 1 : 3.6);
    for (let x = 1; x < w - 1; x += 3) { S.rect(x, 2, 1, 7, C('dark', 3)); if (x % 6 === 1 && x + 3 < w) { S.px(x + 1, 4, C('dark', 2)); S.px(x + 2, 5, C('dark', 3)); S.px(x + 1, 6, C('dark', 3)); } }
    S.rect(0, 0, 1, 9, C('steel', 2)); S.rect(w - 1, 0, 1, 9, C('steel', 4)); S.rect(0, 7, w, 1, C('dark', 4));
  });
}
// a window air conditioner (w × h): a steel case, its louvres, the fan behind its grille (two frames), a rust stain
function acPic(w, h, fr) {
  return painted('ac' + w + 'x' + h + fr, w, h + 3, S => {
    S.tone(0, 0, w, h, 'alu', (x, y) => (y === 0 ? 1 : y === h - 1 ? 4.4 : 2.4) + (x === 0 ? -0.6 : x === w - 1 ? 1.2 : 0));
    for (let x = 2; x < w - 8; x += 2) S.tone(x, 2, 1, h - 4, 'alu', (xx, y) => 4 + (y === 2 ? -1 : 0));
    const fx = w - 5, fy = h >> 1; S.ell(fx, fy, 3.5, 3.5, C('dark', 4)); for (let a = 0; a < 3; a++) { const q = a * 2.09 + fr * 1.05; S.line(fx, fy, Math.round(fx + Math.cos(q) * 2.6), Math.round(fy + Math.sin(q) * 2.6), C('alu', 2)); }
    S.px(fx, fy, C('alu', 1));
    S.tint(1, h, 3, 3, C('wood', 3), (x, y) => 0.7 - (y - h) * 0.2);
    S.outline(INK);
  });
}
// the standpipe (the red valve the bucket hooks onto to fill the tank): the riser, the brass inlet, the cap on its chain
function standpipe() {
  return painted('sp', 11, 22, S => {
    S.tone(4, 6, 3, 16, 'red', (x) => x === 4 ? 1 : x === 5 ? 2 : 3.4);
    S.tone(1, 4, 9, 4, 'red', (x, y) => (y === 4 ? 0.6 : 2.4) + (x === 9 ? 1 : 0));
    S.tone(2, 2, 7, 2, 'red', (x, y) => y === 2 ? 1 : 2.6);
    S.tone(4, 0, 3, 3, 'gold', (x, y) => y === 0 ? 1 : 2.6);
    S.tone(0, 5, 2, 3, 'gold', (x, y) => 1.4 + y * 0.1); S.px(0, 8, C('steel', 3)); S.px(0, 9, C('steel', 3)); S.px(1, 10, C('steel', 3));
    S.tone(3, 10, 5, 2, 'steel', (x, y) => y === 10 ? 1.4 : 3.6);
    S.outline(INK);
  });
}
// a flower pot on a sill (three glazes)
function potPic(col) {
  return painted('pot' + col, 12, 15, S => {
    const R = ['wood', 'teal', 'stone'][col];
    S.tone(2, 8, 8, 6, R, (x, y) => (col === 0 ? 1.4 : 1.6) + (x - 2) * 0.35 + (y === 8 ? -0.6 : 0));
    S.tone(1, 7, 10, 2, R, (x, y) => (y === 7 ? 0.6 : 2) + (x > 8 ? 1 : 0));
    for (const [x0, y0, x1, y1] of [[4, 7, 3, 2], [6, 7, 7, 1], [8, 7, 9, 3]]) S.line(x0, y0, x1, y1, C('leaf', 3));
    for (const [x, y] of [[3, 2], [2, 3], [7, 1], [6, 2], [9, 3], [10, 4], [5, 4], [4, 1]]) S.px(x, y, C('leaf', (x + y) & 1 ? 1 : 2));
    if (col === 1) { S.px(7, 0, PL('p')); S.px(3, 1, PL('t')); S.px(10, 3, PL('l')); }
    S.outline(INK);
  });
}
// the pictures every stage shares, and this skin's ground floor (painted while the stage card is up)
function warmCommon(sk) { lobbyPic(sk); streetPic(); hydrant(); truckPic(0); truckPic(1); farCity(); midCity(); nextDoor(); moon(); for (let i = 0; i < 3; i++) cloud(i); cornerTile(sk); }
// a neon sign's box hung out from the wall (w × h): a dark enamelled case, its rivets, the two brackets
function neonBox(w, h) {
  return painted('nb' + w + 'x' + h, w + 4, h, S => {
    S.tone(0, 3, 4, 2, 'steel', () => 3); S.tone(0, h - 5, 4, 2, 'steel', () => 3);
    S.tone(3, 0, w, h, 'dark', (x, y) => (x === 3 ? 2.6 : x === w + 2 ? 5 : 4.6) + (y === 0 ? -1 : y === h - 1 ? 1 : 0));
    for (let y = 3; y < h; y += 10) { S.px(4, y, C('steel', 2)); S.px(w + 1, y, C('steel', 3)); }
    S.outline(INK);
  });
}
// the breaker box: grey steel, a yellow-and-black band, the hinge, conduit down from it
function breakerPic() {
  return painted('brk', 13, 22, S => {
    S.tone(1, 1, 11, 16, 'steel', (x, y) => (x === 1 ? 1.6 : x === 11 ? 4.4 : 3) + (y === 1 ? -1 : 0));
    for (let i = 0; i < 9; i++) S.px(2 + i, 3, i & 1 ? PL('m') : INK);
    S.rect(2, 16, 1, 4, C('dark', 3)); S.rect(10, 16, 1, 4, C('dark', 3)); S.rect(11, 5, 1, 2, C('steel', 1)); S.rect(11, 12, 1, 2, C('steel', 1));
    S.outline(INK);
  });
}
window.HookScenery = { neonBox, breakerPic, warmCommon, bucket, balcony, railPic, acPic, standpipe, potPic, sky, floorTile, VARS, corner, winPic, soot, flame, glow, puff, lobby, street, truck, roofPic, parapet, vgrad, dfill, ell, hsh, dith, strip, painted, FW, NB_FL };
})();
