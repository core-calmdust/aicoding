/* HOOK & LADDER — the night city, the buildings' faces and the flames. claude/bitbox-hook-spec.md §6.
   Palette colours only; gradients are ordered dither (4×4 Bayer). The still parts are drawn once into little canvases
   (a floor of each facade, the skyline strips, the glow halos) and stamped every frame; what moves (flames, smoke, stars,
   searchlights) is drawn on top.
   sky(def, cam, f)          the sky and the city beside the tower (screen space; the skyline scrolls slower than the tower)
   floorTile(skin)           one floor of the facade, 184×32 (x 56..240), windows left as holes for game.js
   lobby(skin, x, y, f, name) the ground floor;  roofTop(skin, ...) the parapet and what stands on the roof
   flame(x, y, w, h, t, seed, k)  flames standing on a line (y = their foot), k 0..1 how fierce */
(function () {
'use strict';
const { D } = BB;
const W = 240, FAC = 56;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hsh = (i, k) => { let x = (Math.imul(i + 1, 374761393) + Math.imul(k + 7, 668265263)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dith = (x, y, k) => k * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5;

const CACHE = {};
function strip(key, w, h, fn) {
  if (CACHE[key]) return CACHE[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), prev = D.use(g);
  fn(g, w, h); D.use(prev); return (CACHE[key] = c);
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
  const cv = document.createElement('canvas'); cv.width = cv.height = 4; const x = cv.getContext('2d'); x.fillStyle = BB.PAL[c];
  for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) if (BAYER[yy * 4 + xx] < lv) x.fillRect(xx, yy, 1, 1);
  return (PATS[key] = D.g.createPattern(cv, 'repeat'));
}
function dfill(x, y, w, h, c, lv) { lv = Math.round(lv); if (lv <= 0) return; if (lv >= 16) return D.rect(x, y, w, h, c); D.g.fillStyle = pat(c, lv); D.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function ell(cx, cy, rx, ry, c) { cx = Math.round(cx); cy = Math.round(cy); for (let dy = -ry; dy <= ry; dy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5))))); D.rect(cx - w, cy + dy, w * 2 + 1, 1, c); } }

/* ---------------- the sky ---------------- */
// the far and near skylines: towers with a few lit windows, drawn once, 240 wide, scrolled vertically with the camera
function skyline(layer) {
  const h = layer ? 150 : 110;
  return strip('sky' + layer, W, h, g => {
    const body = layer ? '1' : 'I', lit = layer ? ['m', 'l', 'n'] : ['5', '4', 'w'];
    let x = -4, i = 0;
    while (x < W) {
      const bw = 12 + Math.floor(hsh(i, layer) * 20), bh = (layer ? 40 : 30) + Math.floor(hsh(i, 9 + layer) * (layer ? 100 : 70));
      D.rect(x, h - bh, bw, bh, body);
      if (hsh(i, 3) < 0.35) { D.rect(x + (bw >> 1) - 1, h - bh - 8, 2, 8, body); if (layer) D.px(x + (bw >> 1) - 1, h - bh - 9, 'p'); }
      if (hsh(i, 4) < 0.3) { D.rect(x + 2, h - bh - 3, bw - 4, 3, body); }
      for (let yy = h - bh + 4; yy < h - 2; yy += layer ? 5 : 4) for (let xx = x + 2; xx < x + bw - 2; xx += 3) if (hsh(xx * 7 + yy, i) < (layer ? 0.22 : 0.16)) D.px(xx, yy, lit[Math.floor(hsh(xx, yy) * lit.length)]);
      x += bw + (hsh(i, 5) < 0.3 ? 2 : 0); i++;
    }
  });
}
const STARS = Array.from({ length: 50 }, (_, i) => [Math.floor(hsh(i, 1) * W), Math.floor(hsh(i, 2) * 220), hsh(i, 3)]);
// the whole backdrop for a stage, in screen space: sky (fixed), moon, stars, the skylines (slow), the fire's red glow on
// the smoke over the city, searchlights from the street
function sky(def, cam, f, PT, PB) {
  const g = D.g, ph = PB - PT, skin = def.skin;
  const cols = skin === 'lab' ? ['0', '1', 'H', 'r', 'q'] : skin === 'spire' ? ['0', '1', '2', 'H', 'v'] : ['0', '1', 'I', 'H', 'r'];
  g.drawImage(vgrad(W, ph, cols, [0, 0.35, 0.6, 0.85, 1]), 0, PT);
  for (const [x, y, k] of STARS) { const yy = PT + ((y + cam * 0.05) % 230); if (yy < PB - 60 && ((f >> 4) + Math.floor(k * 9)) % 11) D.px(x, yy, k < 0.2 ? '7' : k < 0.6 ? '5' : '3'); }
  // the moon, high and still, hazed by the smoke
  const my = PT + 34 + cam * 0.03;
  if (skin !== 'lab') { ell(30, my, 11, 11, 'E'); ell(27, my - 2, 9, 9, 'D'); D.rect(24, my - 4, 3, 2, 'E'); D.rect(31, my + 3, 2, 2, 'E'); dfill(16, my + 4, 30, 3, '3', 4); }
  // searchlights from the street, crossing slowly
  if (cam < 900) for (let k = 0; k < 2; k++) {
    const a = -Math.PI / 2 + Math.sin(f / (180 + k * 70) + k * 2) * 0.5, x0 = k ? 20 : 48, y0 = PB + 40 + cam * 0.3;
    for (let r = 30; r < 360; r += 3) { const x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r; if (y < PT || y > PB) continue; const w = 1 + r * 0.06; dfill(x - w / 2, y, w, 3, '4', 4); }
  }
  // the skylines: far (slow), near (faster); they sink as the bucket climbs
  const far = skyline(0), near = skyline(1);
  g.drawImage(far, 0, Math.round(PB - far.height + 30 + cam * 0.18));
  g.drawImage(near, 0, Math.round(PB - near.height + 60 + cam * 0.32));
  // the glow of the fire on the smoke drifting over the city
  for (let i = 0; i < 6; i++) { const x = ((i * 53 + f * 0.15) % 300) - 30, y = PT + 70 + i * 26 + Math.sin(f / 90 + i) * 6; dfill(x, y, 60, 10, i % 2 ? 'r' : 'H', 3); }
}

/* ---------------- facades: one floor of each, 184×32 ---------------- */
const FW = W - FAC;
// the window holes: game.js draws the window (frame, room, fire) in them
const HOLE = (c) => [10 + c * 36, 7, 22, 19];   // x (in the tile), y from the top of the tile is 32-7-19 = 6
function floorTile(skin) {
  return strip('fl' + skin, FW, 32, () => {
    const brick = () => {
      D.rect(0, 0, FW, 32, 'e');
      for (let y = 0; y < 32; y += 4) { D.rect(0, y, FW, 1, 'f'); for (let x = (y & 4) ? 0 : 4; x < FW; x += 8) { D.rect(x, y + 1, 1, 3, 'f'); if (hsh(x, y) < 0.25) D.rect(x + 1, y + 1, 6, 1, 'd'); } }
      D.rect(0, 29, FW, 3, 'F'); D.rect(0, 29, FW, 1, 'E');   // the stone band at the floor line
      for (let c = 0; c < 5; c++) { const [x] = HOLE(c); D.rect(x - 2, 3, 26, 3, 'F'); D.rect(x - 2, 3, 26, 1, 'E'); D.rect(x - 3, 25, 28, 2, 'E'); D.rect(x - 3, 26, 28, 1, 'F'); }
    };
    if (skin === 'brick') brick();
    else if (skin === 'store') {
      D.rect(0, 0, FW, 32, 'E'); for (let y = 2; y < 32; y += 6) D.rect(0, y, FW, 1, 'F');
      for (let c = 0; c <= 5; c++) { const x = c * 36 + 1; D.rect(x, 0, 6, 32, 'D'); D.rect(x + 1, 0, 1, 32, '7'); D.rect(x + 5, 0, 1, 32, 'F'); }
      D.rect(0, 28, FW, 4, 'F'); D.rect(0, 28, FW, 1, 'm'); D.rect(0, 31, FW, 1, 'd');
      for (let c = 0; c < 5; c++) { const [x] = HOLE(c); D.rect(x - 1, 4, 24, 2, 'm'); D.rect(x - 1, 26, 24, 2, 'F'); }
    } else if (skin === 'hotel') {
      D.rect(0, 0, FW, 32, 'r'); for (let y = 0; y < 32; y += 4) for (let x = (y & 4) ? 0 : 3; x < FW; x += 6) D.px(x, y + 2, 'v');
      for (let c = 0; c <= 5; c++) { const x = c * 36 + 2; D.rect(x, 0, 4, 32, 'H'); D.rect(x + 1, 0, 1, 32, 'u'); }
      D.rect(0, 29, FW, 3, 'H'); D.rect(0, 29, FW, 1, 'n');
      for (let c = 0; c < 5; c++) { const [x] = HOLE(c); D.rect(x - 2, 2, 26, 4, 'H'); D.rect(x, 1, 22, 1, 'n'); D.rect(x + 9, 0, 4, 3, 'n'); D.rect(x - 2, 26, 26, 2, 'n'); }
    } else if (skin === 'lab') {
      D.rect(0, 0, FW, 32, '9'); for (let x = 0; x < FW; x += 18) D.rect(x, 0, 1, 32, '2'); D.rect(0, 15, FW, 1, '2');
      for (let x = 0; x < FW; x += 18) for (const y of [2, 13, 18, 29]) D.px(x + 2, y, '8');
      D.rect(0, 28, FW, 4, '2'); D.rect(0, 29, FW, 1, 'i'); D.rect(0, 30, FW, 1, 'C');
      for (let c = 0; c < 5; c++) { const [x] = HOLE(c); D.rect(x - 2, 5, 26, 1, '8'); D.rect(x - 2, 26, 26, 1, '8'); }
    } else {   // spire: a glass curtain wall with steel mullions and the city reflected in it
      D.rect(0, 0, FW, 32, 'A');
      for (let y = 0; y < 32; y++) for (let x = 0; x < FW; x++) if (((x + y * 2) % 23) < 2 && dith(x, y, 0.5)) D.px(x, y, 'z');
      for (let x = 0; x < FW; x += 12) D.rect(x, 0, 1, 32, '2');
      D.rect(0, 29, FW, 3, '2'); D.rect(0, 29, FW, 1, '9');
      for (let c = 0; c < 5; c++) { const [x] = HOLE(c); D.rect(x - 1, 5, 24, 1, '9'); D.rect(x - 1, 26, 24, 1, '9'); }
    }
    // the holes
    for (let c = 0; c < 5; c++) { const [x, y, w, h] = HOLE(c); D.g.clearRect(x, 32 - y - h, w, h); }
  });
}
// the building's corner on the left: a shadowed edge, a drain pipe
function corner(skin, y0, y1) {
  const dark = { brick: 'f', store: 'F', hotel: 'H', lab: '2', spire: '2' }[skin] || 'f';
  D.rect(FAC, y0, 3, y1 - y0, dark); D.rect(FAC + 3, y0, 1, y1 - y0, '0');
  D.rect(FAC + 6, y0, 2, y1 - y0, skin === 'spire' ? '9' : '8'); for (let y = Math.ceil(y0 / 32) * 32; y < y1; y += 32) D.rect(FAC + 5, y, 4, 2, '9');
}

/* ---------------- flames ---------------- */
// flames standing on a line: tongues of fire rising from y, each column its own height and flicker; k 0..1 how fierce.
// The colours from the root up: deep red, red, orange, gold, a white-hot core in the strongest.
function flame(x, y, w, h, t, seed, k) {
  x = Math.round(x); y = Math.round(y);
  for (let i = 0; i < w; i++) {
    const s = hsh(i + seed * 31, seed), wob = Math.sin(t * (0.21 + s * 0.13) + i * 0.9 + s * 6) * 0.5 + 0.5;
    const ch = Math.round(h * k * (0.35 + 0.65 * Math.sin(Math.PI * (i + 0.5) / w)) * (0.55 + 0.45 * wob) * (0.8 + 0.4 * s));
    if (ch <= 0) continue;
    const cols = ch > h * 0.7 ? ['q', 'p', 'o', 'n', 'm', 'l'] : ch > h * 0.35 ? ['q', 'o', 'n', 'm'] : ['r', 'q', 'o'];
    let yy = y; const step = ch / cols.length;
    for (let j = 0; j < cols.length; j++) { const hh = Math.max(1, Math.round(step * (j === 0 ? 0.8 : 1))); D.rect(x + i, yy - hh, 1, hh, cols[j]); yy -= hh; if (yy < y - ch) break; }
    // sparks lifting off the tips
    if (k > 0.6 && ((t >> 2) + i * 7 + seed) % 23 === 0) D.px(x + i, y - ch - 2 - ((t >> 1) % 6), 'l');
  }
}
// a soft red-orange glow on the wall around a burning window (dither halos in four sizes, drawn once each)
function glow(lv) {
  return strip('glow' + lv, 64, 56, () => {
    for (let y = 0; y < 56; y++) for (let x = 0; x < 64; x++) {
      const dx = (x - 32) / 32, dy = (y - 30) / 28, r = Math.sqrt(dx * dx + dy * dy); if (r >= 1) continue;
      const k = (1 - r) * (0.35 + lv * 0.17);
      if (dith(x, y, k * 1.4)) D.px(x, y, k > 0.42 ? 'o' : k > 0.25 ? 'q' : 'r');
    }
  });
}
// a puff of smoke or steam (cached per size / colour / fade)
const PUFF = {};
function puff(cx, cy, r, c, fade) {
  const ri = Math.max(1, Math.round(r)), fq = Math.round(clamp(fade, 0, 1) * 6), key = ri + c + fq;
  let cv = PUFF[key];
  if (!cv) {
    const n = ri * 2 + 1; cv = PUFF[key] = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), prev = D.use(g);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - ri, y - ri) / (ri + 0.5); if (d < 1 && dith(x, y, (1 - d * 0.6) * (1 - fq / 6))) D.px(x, y, c); }
    D.use(prev);
  }
  D.g.drawImage(cv, Math.round(cx - ri), Math.round(cy - ri));
}

/* ---------------- the ground floor and the roof ---------------- */
function lobby(skin, y, f, name) {
  // y: the screen y of the street line (floor 0 is y-32..y)
  const t = floorTile(skin);
  D.g.drawImage(t, FAC, y - 32);
  D.rect(FAC, y - 26, W - FAC, 26, skin === 'spire' ? '2' : skin === 'lab' ? '1' : 'f');
  // the doors and the shop windows, lit from inside, the name over the entrance
  for (let c = 0; c < 5; c++) {
    const x = 66 + c * 36;
    if (c === 2) { D.rect(x - 2, y - 24, 26, 24, '1'); D.rect(x, y - 22, 10, 22, 'n'); D.rect(x + 12, y - 22, 10, 22, 'n'); D.rect(x + 10, y - 22, 2, 22, '1'); D.rect(x + 8, y - 12, 1, 3, 'f'); D.rect(x + 13, y - 12, 1, 3, 'f'); }
    else { D.rect(x - 1, y - 21, 24, 16, '1'); D.rect(x, y - 20, 22, 14, (f >> 5) + c & 1 ? 'm' : 'n'); for (let i = 0; i < 3; i++) D.rect(x + 2 + i * 7, y - 12, 5, 6, 'd'); D.rect(x - 1, y - 5, 24, 5, '1'); }
  }
  // the awning, striped
  const aw = skin === 'store' ? ['p', '7'] : skin === 'hotel' ? ['r', 'n'] : skin === 'lab' ? ['i', '8'] : skin === 'spire' ? ['z', '7'] : ['i', 'D'];
  for (let x = FAC + 2; x < W; x += 6) D.rect(x, y - 30, 6, 4, aw[((x - FAC) / 6) & 1]);
  D.rect(FAC + 2, y - 26, W - FAC - 2, 1, '0');
  const tw = D.tw(name); D.rect(140 - tw / 2 - 3, y - 39, tw + 6, 10, '0'); D.text(name, 140, y - 38, skin === 'hotel' ? 'n' : 'm', { a: 'c', sh: false });
}
// the street: the kerb, the road, the hydrant (screen y of the street line)
function street(y, f) {
  D.rect(0, y, W, 4, '9'); D.rect(0, y, W, 1, '8');
  D.rect(0, y + 4, W, 40, '1'); for (let x = (f * 0) % 24; x < W; x += 24) D.rect(x + 4, y + 22, 12, 2, '9');
  // the hydrant by the truck, the hose running to it
  D.rect(70, y - 9, 6, 9, 'q'); D.rect(69, y - 10, 8, 2, 'p'); D.rect(76, y - 6, 3, 2, '8');
  D.rect(46, y + 2, 26, 2, '2');
}

window.HookScenery = { sky, floorTile, corner, flame, glow, puff, lobby, street, vgrad, dfill, ell, hsh, dith, strip, FW };
})();
