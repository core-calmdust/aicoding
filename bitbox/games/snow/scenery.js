/* SNOWBALL FRONT — the five fronts: their skies, far mountains and the snowfield (BITBOX, YOKO 640×480).
   claude/bitbox-snow-spec.md §2. The camera stands in the trench looking out over the field: the horizon at HY, the
   field below it drawn line by line from a baked texture (each line a slice of the texture at its depth, the way the
   scaling boards drew a road or a field), the sky and two or three mountain layers baked once per front, slid sideways
   with the camera. Fog thickens toward the horizon. Falling snow in three layers over everything.
   window.SnowScene: theme(id) → the baked pieces; sky(g, T, camX, t); field(g, T, camX, camZ, t); snowfall(g, T, t, wind) */
(function () {
'use strict';
const W = 640, H = 480;
// the view (shared with game.js): ground y of depth z is HY + CAMH·F/(z+Z0); x scale F/(z+Z0) dots per unit
const V = { F: 320, Z0: 4, HY: 168, CAMH: 3.15, ZMAX: 110 };
V.scale = z => V.F / (z + V.Z0);
V.gy = z => V.HY + V.CAMH * V.scale(z);
V.zAt = y => V.CAMH * V.F / (y - V.HY) - V.Z0;

const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
function rnd(seed) { let a = seed >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; }
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }); return c; }
// smooth value noise
function noise1(seed) { const r = rnd(seed), T = Array.from({ length: 512 }, r); return x => { const i = Math.floor(x), f = x - i, a = T[i & 511], b = T[(i + 1) & 511], s = f * f * (3 - 2 * f); return a + (b - a) * s; }; }

/* ---------------- the fronts ---------------- */
// sky: colour stops top → horizon; glow: the sun / moon; far / mid: mountain colours [lit, shade, snow]; ground: the
// snow's ramp (lit near → far, shadow); fog: the horizon haze; flakes: falling snow; aurora; stars
const THEMES = {
  village: { sky: ['#4f8fe6', '#76aef2', '#a7cdf6', '#d8eafb'], sun: [470, 60, 26, '#fff8d8'], clouds: 1, far: ['#c8d8f2', '#9fb4dc', '#f4f8ff'], mid: ['#7f98c8', '#5d74a8', '#eef4ff'], trees: '#5d7fa0',
    ground: ['#ffffff', '#f2f6ff', '#dde7f7', '#c4d2ec'], tint: '#9db2dc', fog: '#d8e6f8', flakes: 0.5, hy: 168 },
  lake: { sky: ['#5b7fd6', '#8eaee8', '#c4d8f2', '#f2e8de'], sun: [150, 70, 22, '#fff2cc'], clouds: 1, far: ['#b8c8ea', '#8fa2d0', '#f2f6ff'], mid: ['#6c84b8', '#50669a', '#e8eefa'], trees: '#46648c',
    ground: ['#e9f7ff', '#c8ebfa', '#a2d6ee', '#7bbadc'], tint: '#5a8cc0', fog: '#e4eef8', ice: 1, flakes: 0.3, hy: 172 },
  forest: { sky: ['#2a2b6e', '#5a3f8c', '#c46a8e', '#ffb07a'], sun: [330, 150, 34, '#ffd27a'], far: ['#7a5a9a', '#553f80', '#f0c6d6'], mid: ['#3f3a72', '#2c2a5a', '#d6c0e6'], trees: '#241f4a',
    ground: ['#fff0ea', '#f2dce6', '#d8c2dc', '#b4a2cc'], tint: '#7a62a8', fog: '#f4c0b4', flakes: 0.6, warm: 1, hy: 164 },
  pass: { sky: ['#6d7a94', '#8996ae', '#a8b2c4', '#c8cfdb'], far: ['#a3acc0', '#8a94aa', '#dfe4ee'], mid: ['#6f7a92', '#566078', '#d6dce8'], trees: '#4d5670',
    ground: ['#f4f6fa', '#e2e6ee', '#c8ceda', '#aab2c4'], tint: '#7d879e', fog: '#c8cfdb', flakes: 1.6, blizzard: 1, hy: 170 },
  castle: { sky: ['#050a24', '#0c1640', '#1a2a64', '#2f3f86'], moon: [520, 74, 22, '#f2f6ff'], stars: 1, aurora: 1, far: ['#2a3a78', '#1c2858', '#8aa0e0'], mid: ['#1c2554', '#121a40', '#6c80c8'], trees: '#0e1434',
    ground: ['#c2d6ff', '#a2b8ee', '#8098d8', '#5e74b8'], tint: '#38468c', fog: '#26346e', flakes: 0.7, night: 1, hy: 166 },
};

/* ---------------- baking ---------------- */
const BAKED = {};
function theme(id) {
  if (BAKED[id]) return BAKED[id];
  // the field textures are big (8 MB): keep the last two fronts baked
  const ks = Object.keys(BAKED); if (ks.length >= 2) delete BAKED[ks[0]];
  const T = Object.assign({ id }, THEMES[id]);
  T.sky_ = bakeSky(T); T.far_ = bakeRange(T, T.far, 70, 0.55, 11, 1); T.mid_ = bakeRange(T, T.mid, 44, 0.85, 23, 2);
  T.woods_ = bakeWoods(T); T.tex = bakeGround(T);
  T.fogC = hex(T.fog);
  return (BAKED[id] = T);
}
// the sky: dithered bands between the stops, the sun or the moon, little clouds, stars, the aurora (baked; it shimmers
// by sliding two copies)
function bakeSky(T) {
  const c = cv(W + 160, T.hy + 2), g = c.getContext('2d'), im = g.createImageData(c.width, c.height), d = im.data;
  const st = T.sky.map(hex), hy = T.hy;
  for (let y = 0; y < c.height; y++) {
    const k = Math.pow(y / hy, 1.25) * (st.length - 1), i = Math.min(st.length - 2, Math.floor(k)), f = k - i;
    for (let x = 0; x < c.width; x++) {
      // bands of 8 shades between each pair of stops, dithered between them
      const q = f * 8, lo = Math.floor(q), fr = q - lo, s = (fr > BAY[(y & 3) * 4 + (x & 3)] ? lo + 1 : lo) / 8;
      const col = mix(st[i], st[i + 1], Math.min(1, s)), o = (y * c.width + x) * 4;
      d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  const r = rnd(T.hy * 7 + 3);
  if (T.stars) for (let i = 0; i < 160; i++) { const x = r() * c.width, y = r() * hy * 0.8, b = r(); g.fillStyle = b > 0.9 ? '#ffffff' : b > 0.6 ? '#b8c8ff' : '#6c7cc0'; g.fillRect(x | 0, y | 0, b > 0.95 ? 2 : 1, b > 0.95 ? 2 : 1); }
  const orb = T.sun || T.moon;
  if (orb) {
    const [ox, oy, or, oc] = orb, C = hex(oc);
    for (let k = 4; k >= 1; k--) { g.fillStyle = `rgba(${C[0]},${C[1]},${C[2]},${0.08 * (5 - k)})`; g.beginPath(); g.arc(ox, oy, or + k * 9, 0, 7); g.fill(); }
    g.fillStyle = oc; g.beginPath(); g.arc(ox, oy, or, 0, 7); g.fill();
    if (T.moon) { g.fillStyle = 'rgba(150,170,220,.35)'; for (const [a, b, rr] of [[-6, -4, 5], [7, 5, 4], [2, -10, 3], [-8, 9, 3]]) { g.beginPath(); g.arc(ox + a, oy + b, rr, 0, 7); g.fill(); } }
  }
  if (T.clouds) {
    for (let i = 0; i < 7; i++) {
      const cx = r() * c.width, cy = 30 + r() * hy * 0.45, n = 4 + (r() * 4 | 0);
      for (let j = 0; j < n; j++) { const bx = cx + j * 16 - n * 8, by = cy + Math.sin(j * 1.7) * 4, br = 10 + r() * 10; g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(bx, by, br, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(200,220,246,.6)'; g.fillRect(bx - br, by, br * 2, 3); }
    }
  }
  if (T.warm) { const gr = g.createLinearGradient(0, hy * 0.55, 0, hy); gr.addColorStop(0, 'rgba(255,160,120,0)'); gr.addColorStop(1, 'rgba(255,200,140,.45)'); g.fillStyle = gr; g.fillRect(0, 0, c.width, hy); }
  // the sky is quantised back to its dither: soft fills above are kept as they are (they are few and large)
  return c;
}
// a range of mountains: ridged noise, lit on the left slopes, snow above a wavy line, a few rock streaks
function bakeRange(T, col, hgt, rough, seed, layer) {
  const w = W + 320, h = hgt + 40, c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  const n1 = noise1(seed), n2 = noise1(seed + 9), n3 = noise1(seed + 17);
  const ridge = x => { let v = 0, a = 1, f = 1 / 90; for (let o = 0; o < 4; o++) { v += (1 - Math.abs(n1(x * f) * 2 - 1)) * a; a *= 0.5; f *= 2.1; } return v / 1.875; };
  const top = new Float32Array(w); for (let x = 0; x < w; x++) top[x] = h - 4 - Math.pow(ridge(x), 1.6) * hgt * rough - n2(x / 40) * hgt * 0.2;
  const [lit, sh, sn] = [hex(col[0]), hex(col[1]), hex(col[2])];
  for (let x = 0; x < w; x++) {
    const slope = (top[Math.min(w - 1, x + 2)] - top[Math.max(0, x - 2)]) / 4;
    for (let y = Math.max(0, Math.floor(top[x])); y < h; y++) {
      const depth = (y - top[x]) / hgt, snowLine = (0.18 + n3(x / 30) * 0.28) * (layer === 1 ? 1.4 : 1);
      let c0 = slope > 0.05 ? sh : lit;   // a slope going down to the right faces away from the light
      if (depth < snowLine) c0 = slope > 0.05 ? mix(sn, sh, 0.45) : sn;
      else if ((x * 7 + y * 3) % 23 === 0 && depth < snowLine + 0.3) c0 = mix(sn, lit, 0.5);
      const fogT = Math.min(1, depth * 0.6) * (layer === 1 ? 0.25 : 0.15);
      const cc = mix(c0, hex(T.fog), fogT), o = (y * w + x) * 4;
      d[o] = cc[0]; d[o + 1] = cc[1]; d[o + 2] = cc[2]; d[o + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  return c;
}
// a band of distant woods along the horizon: little triangles in rows, snow-tipped
function bakeWoods(T) {
  const w = W + 320, h = 30, c = cv(w, h), g = c.getContext('2d'), r = rnd(91);
  for (let row = 0; row < 3; row++) for (let x = -10; x < w + 10; x += 5 + r() * 6) {
    const th = 8 + r() * 12 + row * 3, by = h - 2 - (2 - row) * 3;
    g.fillStyle = T.trees; g.beginPath(); g.moveTo(x, by); g.lineTo(x + th * 0.35, by - th); g.lineTo(x + th * 0.7, by); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(Math.round(x + th * 0.3), Math.round(by - th + 1), 2, 2);
  }
  // the hard edges back: alpha either full or none
  const im = g.getImageData(0, 0, w, h); for (let i = 3; i < im.data.length; i += 4) im.data[i] = im.data[i] > 100 ? 255 : 0; g.putImageData(im, 0, 0);
  return c;
}
// the snowfield texture, seen from above: a soft base, wind ripples (sastrugi), sparkles, the odd track; ice for the
// lake (cracks and a mirror sheen). 2560 wide (x), 512 deep (z), 8 texture dots a unit each way.
const TW = 2048, TD = 1024, TX = 32, TZ = 24;
function bakeGround(T) {
  const c = cv(TW, TD), g = c.getContext('2d'), im = g.createImageData(TW, TD), d = im.data;
  const R = T.ground.map(hex), n1 = noise1(5), n2 = noise1(13), r = rnd(77);
  for (let z = 0; z < TD; z++) for (let x = 0; x < TW; x++) {
    // ripples run across the view (wind from the side), wavering
    const rip = Math.sin((z + n1(x / 61) * 30) * 0.3) * 0.5 + 0.5, blot = n2(x / 41 + z / 97);
    let t = T.ice ? 0.6 + blot * 1.2 : rip * 0.9 + blot * 0.8;
    if (T.ice && Math.sin(x * 0.02 + z * 0.13 + n1(z / 9) * 3) > 0.985) t = 3;   // cracks in the ice
    const lo = Math.floor(t), f = t - lo, s = Math.min(3, f > BAY[(z & 3) * 4 + (x & 3)] ? lo + 1 : lo), col = R[s], o = (z * TW + x) * 4;
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  // sparkles: single bright dots
  for (let i = 0; i < 6000; i++) { const x = r() * TW | 0, z = r() * TD | 0, o = (z * TW + x) * 4; d[o] = 255; d[o + 1] = 255; d[o + 2] = 255; }
  g.putImageData(im, 0, 0);
  // footprints and sled tracks running away from you
  g.fillStyle = css(R[2]);
  for (let k = 0; k < 9; k++) {
    const x0 = r() * TW;
    if (k % 3 === 0) { for (let z = 0; z < TD; z++) { const xx = x0 + Math.sin(z / 80 + k) * 60; g.fillRect(xx | 0, z, 3, 1); g.fillRect((xx + 20) | 0, z, 3, 1); } }
    else for (let z = 0; z < TD; z += 18) { const xx = x0 + Math.sin(z / 120 + k) * 40 + ((z / 18) & 1 ? 8 : -8); g.fillRect(xx | 0, z, 5, 7); }
  }
  return c;
}

/* ---------------- drawing ---------------- */
function sky(g, T, camX, t) {
  const px = Math.round(80 - camX * 3);
  g.drawImage(T.sky_, -Math.max(0, Math.min(160, px)), 0);
  if (T.aurora) aurora(g, T, t, camX);
  const fx = Math.round(-160 - camX * 6), mx = Math.round(-160 - camX * 11);
  g.drawImage(T.far_, fx, T.hy - T.far_.height + 6);
  g.drawImage(T.mid_, mx, T.hy - T.mid_.height + 8);
  g.drawImage(T.woods_, Math.round(-160 - camX * 16), T.hy - T.woods_.height + 2);
}
// the aurora: two curtains of light, rippling (thin vertical strokes whose tops wave)
function aurora(g, T, t, camX) {
  const cols = [['rgba(90,255,190,', 0.32], ['rgba(140,120,255,', 0.24]];
  cols.forEach(([c, a], k) => {
    for (let x = 0; x < W; x += 2) {
      const ph = x * 0.012 + k * 2 + t * 0.012, y0 = 40 + k * 16 + Math.sin(ph) * 18 + Math.sin(ph * 2.7 + t * 0.02) * 6, len = 40 + Math.sin(ph * 1.3 + 1) * 18;
      const al = a * (0.5 + 0.5 * Math.sin(x * 0.03 + t * 0.03 + k));
      g.fillStyle = c + al.toFixed(3) + ')'; g.fillRect(x, y0, 2, len);
      g.fillStyle = c + (al * 0.4).toFixed(3) + ')'; g.fillRect(x, y0 + len, 2, len * 0.6);
    }
  });
}
// the field: one slice of the texture per screen line, then the haze toward the horizon
const FOGA = new Float32Array(H);
function field(g, T, camX, camZ, t, y1) {
  const hy = T.hy; V.HY = hy; V.CAMH = (420 - hy) * V.Z0 / V.F;
  const tex = T.tex, end = y1 || H;
  g.fillStyle = T.fog; g.fillRect(0, hy, W, 8);
  for (let y = hy; y < end; y++) {
    const z = V.zAt(y + 0.5); if (z > V.ZMAX || z < -V.Z0 + 0.05) continue;
    const s = V.scale(z), wu = W / s, v = ((Math.floor((z + camZ) * TZ) % TD) + TD) % TD;
    let u = (((camX - wu / 2) * TX + TW / 2) % TW + TW) % TW, left = wu * TX, x = 0;
    const k = W / left;   // screen dots per texel
    // the slice, wrapped round the texture as often as it takes
    while (left > 0.01) { const n = Math.min(left, TW - u), dw = n * k; g.drawImage(tex, u, v, n, 1, x, y, dw + 0.5, 1); x += dw; left -= n; u = 0; }
  }
  // haze: the far field fades into the fog colour
  const F = T.fogC;
  for (let y = hy; y < Math.min(end, hy + 70); y++) { const k = 1 - (y - hy) / 70, a = k * k * (T.blizzard ? 0.9 : 0.75); g.fillStyle = `rgba(${F[0]},${F[1]},${F[2]},${a.toFixed(3)})`; g.fillRect(0, y, W, 1); }
}
// how much fog an actor at depth z takes (0..1), and its quantised step (for the painter's cache)
function fogAt(T, z) { const f = Math.max(0, Math.min(1, (z - 30) / (V.ZMAX - 30))); return (T.blizzard ? Math.min(1, f * 1.5) : f) * 0.85; }

/* ---------------- falling snow ---------------- */
// flakes in three layers (far: 1 dot, slow; near: 3 dots, fast), drifting with the wind; pure arithmetic per flake from
// its index (no state): positions wrap round the screen
function snowfall(g, T, t, wind, n0) {
  const n = Math.round((n0 || 160) * T.flakes);
  for (let i = 0; i < n; i++) {
    const lay = i % 3, sp = [0.6, 1.1, 2.1][lay], sz = [1, 2, 3][lay];
    const hx = (i * 7919) % 997 / 997, hy = (i * 104729) % 991 / 991;
    const y = ((hy * (H + 40) + t * sp) % (H + 40)) - 20;
    const x = ((hx * (W + 80) + t * (wind || 0) * sp * 1.6 + Math.sin(t * 0.02 + i) * 8 * (lay + 1)) % (W + 80) + (W + 80)) % (W + 80) - 40;
    g.fillStyle = lay === 2 ? '#ffffff' : lay === 1 ? 'rgba(255,255,255,.85)' : 'rgba(235,242,255,.7)';
    if (T.blizzard && lay === 2) { g.fillRect(x | 0, y | 0, 6, 2); continue; }
    g.fillRect(x | 0, y | 0, sz, sz);
  }
}
// the blizzard's gusts: pale sheets of driven snow sweeping across (front 4)
function gusts(g, t, k) {
  for (let i = 0; i < 4; i++) {
    const y = 120 + i * 90 + Math.sin(t * 0.01 + i) * 30, x = ((t * (9 + i * 3) + i * 400) % 1400) - 400;
    const gr = g.createLinearGradient(x, 0, x + 380, 0); gr.addColorStop(0, 'rgba(230,236,248,0)'); gr.addColorStop(0.5, `rgba(230,236,248,${(0.28 * k).toFixed(3)})`); gr.addColorStop(1, 'rgba(230,236,248,0)');
    g.fillStyle = gr; g.fillRect(x, y, 380, 50 + i * 10);
  }
}

window.SnowScene = { V, THEMES, theme, sky, field, snowfall, gusts, fogAt, hex, mix, css, rnd, cv, W, H };
})();
