// PETTANTAN! (NEOGEO): the background's small life (the browser's drawAmbient, bitbox/games/mochi/game.js, and the
// gust's torn leaves of scenery.js): stars brightening into a cross, falling bamboo leaves and sakura petals, fireflies,
// moonlight glinting on the waves, dust in the lantern light, embers rising out of the town, crows, a shooting star.
// Tiny sprites put last in a frame (behind every actor; the backdrop layer behind them). The browser draws them
// half-transparent: here a thing shows where its alpha would reach one half, in its own colour. The swaying scenery
// itself is baked into the backdrop (tools/ngart.js SWAY). Run time: src/amb.c. Called by tools/ngart3.js.
'use strict';
module.exports = function (X) {
  const { N, D, img, C } = X;
  const arr = (type, name, a) => { C.c += `const ${type} ${name}[${a.length}] = {${a.join(',')}};\n`; C.h += `extern const ${type} ${name}[${a.length}];\n`; };
  const def = (k, v) => { C.h += `#define ${k} ${v}\n`; };
  const hsh = (i, k) => { let x = (Math.imul(i + 1, 374761393) + Math.imul(k + 7, 668265263)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  const px = (name, w, h, pts, ox, oy) => { const im = img(w, h); for (const [x, y, c] of pts) im.px[y][x] = c; return N.addFrame(name, im, -(ox || 0), -(oy || 0), null, { noFlip: true }); };   // (amb.c draws them through the one-tile path, which keeps no mirror bits)
  const cc = c => c.charCodeAt(0);
  // frames: a dot, a pair across (a leaf or petal flat), a pair down (turning over)
  const DOT = {}, H2 = {}, V2 = {};
  for (const c of ['7', '6', 'i', 'h', 's', 't', 'E', 'D', 'o', 'q', 'n', 'l', '4']) {
    DOT[c] = px('amb_dot' + cc(c), 1, 1, [[0, 0, c]]);
    H2[c] = px('amb_h' + cc(c), 2, 1, [[0, 0, c], [1, 0, c]]);
    V2[c] = px('amb_v' + cc(c), 1, 2, [[0, 0, c], [0, 1, c]]);
  }
  px('amb_cross', 3, 3, [[1, 1, '7'], [0, 1, '6'], [2, 1, '6'], [1, 0, '6'], [1, 2, '6']], 1, 1);
  px('amb_glint', 3, 1, [[0, 0, '4'], [1, 0, '4'], [2, 0, '4']]);
  // the gust's leaves, four turns: flat, slanting, edge on, slanting back (scenery.js gustLeaves)
  for (const c of ['i', 'h']) {
    px('amb_gl' + cc(c) + '_0', 3, 2, [[0, 0, c], [1, 0, c], [2, 0, c]]);
    px('amb_gl' + cc(c) + '_1', 3, 2, [[0, 0, c], [1, 0, c], [1, 1, c], [2, 1, c]]);
    px('amb_gl' + cc(c) + '_2', 3, 2, [[1, 0, c], [1, 1, c]]);
    px('amb_gl' + cc(c) + '_3', 3, 2, [[0, 1, c], [1, 1, c], [1, 0, c], [2, 0, c]]);
  }
  // crows: wings up, wings down (the origin is the body's left pixel)
  px('amb_crow0', 6, 4, [[2, 2, '1'], [3, 2, '1'], [1, 1, '1'], [4, 1, '1'], [0, 0, '1'], [5, 0, '1']], 2, 2);
  px('amb_crow1', 6, 4, [[2, 1, '1'], [3, 1, '1'], [1, 1, '1'], [4, 1, '1'], [0, 2, '1'], [5, 2, '1']], 2, 1);
  // the shooting star: its head and the trail up behind it (fading: long, then short), origin the head
  px('amb_ss0', 15, 8, [[0, 7, '7'], ...[1, 2, 3, 4, 5].map(j => [j * 2, 7 - j, '6'])], 0, 7);
  px('amb_ss1', 15, 8, [[0, 7, '7'], ...[1, 2, 3].map(j => [j * 2, 7 - j, '6'])], 0, 7);

  // ---- stars: [x, y, period, offset] by theme (drawAmbient twinkle(n, ymax, seed)) ----
  const TH = ['bamboo', 'shrine', 'workshop', 'castle', 'moon', 'night'];
  const TW = { bamboo: [10, 130, 1], shrine: [10, 120, 7], moon: [16, 180, 17], night: [14, 200, 21] };
  const tw = [], twI = [0];
  // (the browser's periods are 200..460 frames: here 256 or 512, a mask instead of a division)
  for (const th of TH) { const t = TW[th]; if (t) for (let i = 0; i < t[0]; i++) { const per = 200 + (hsh(i, t[2]) * 260 | 0) < 330 ? 256 : 512; tw.push(hsh(i, t[2] + 2) * 320 | 0, hsh(i, t[2] + 3) * t[1] | 0, per - 1, hsh(i, t[2] + 1) * per | 0); } twI.push(tw.length / 4); }
  arr('s16', 'AMB_TW', tw); arr('u8', 'AMB_TW_I', twI);
  // ---- motes: motes(n, seed, colours, vy, sway, alpha, y0, y1) ----
  // each runs a path of 256 steps over its span (t8): its x, its speed (t8 a frame × 64), its start, the sway's phase on the
  // theme's path (AMB_MY: y, AMB_MSW: the sway, by t8) and its two frames (falling: flat and turned; rising: one dot)
  const MO = { bamboo: [6, 6, ['i', 'h'], 0.22, 10, 0.7, -4, 224], shrine: [7, 11, ['s', 't'], 0.25, 12, 0.65, -4, 224],
    workshop: [8, 12, ['E', 'D'], -0.08, 18, 0.5, 10, 220], castle: [10, 15, ['o', 'q', 'n'], -0.3, 8, 0.8, 30, 214] };   // (fewer dust motes and embers than the browser's 12 and 16: the 68000's time)
  const mo = [], moI = [0], my = [], msw = [], mt = [];
  for (const th of TH) {
    const m = MO[th];
    if (m) {
      const [n, sd, cols, vy, sway, a, y0, y1] = m, span = y1 - y0;
      for (let i = 0; i < n; i++) {
        const sp = Math.abs(vy) * (0.7 + hsh(i, sd) * 0.6), c = cols[i % cols.length];
        mo.push(hsh(i, sd + 2) * 320 | 0, Math.round(sp / span * 256 * 64), Math.round(hsh(i, sd + 1) * 256) & 255, (i * 61) & 255,
          vy > 0 ? H2[c] : DOT[c], vy > 0 ? V2[c] : DOT[c]);
      }
      // the sway: three turns over the path (the browser's ~(34 + 3i)·2π frames against a fall of ~1000)
      for (let k = 0; k < 256; k++) { const t = k / 256 * span; my.push(Math.round(vy > 0 ? y0 + t : y1 - t)); msw.push(Math.round(Math.sin(k / 256 * Math.PI * 2 * 3) * sway)); }
      mt.push(Math.ceil(10 / a / span * 256));   // the ends where it fades below half (alpha · t / 20 < 0.5), in t8
    } else { for (let k = 0; k < 256; k++) { my.push(0); msw.push(0); } mt.push(0); }
    moI.push(mo.length / 6);
  }
  arr('u16', 'AMB_MO', mo); arr('u8', 'AMB_MO_I', moI); arr('s16', 'AMB_MY', my); arr('s8', 'AMB_MSW', msw); arr('u8', 'AMB_MT', mt);
  def('AMB_F0', DOT['7']); def('AMB_F1', N.frames.length);   // the frames above: a tile each (amb.c amb_init)
  // ---- fireflies (bamboo): x, y; their glow's and wanders' steps a frame (1/65536 turn) and phases (1/256 turn) ----
  const ff = [];
  for (let i = 0; i < 5; i++) {
    const K = P => Math.round(65536 / (2 * Math.PI * P)), ph = (P, c) => Math.round(c / (2 * Math.PI) * 256) & 255;
    ff.push(hsh(i, 4) * 320 | 0, 150 + (hsh(i, 5) * 50 | 0), K(90 + i * 13), ph(90 + i * 13, i), K(47 + i * 7), ph(47 + i * 7, i * 2), K(40 + i * 9), ph(40 + i * 9, i * 1.7));
  }
  arr('s16', 'AMB_FF', ff);
  def('AMB_FF_ON', Math.round(0.6 * 16384)); def('AMB_FF_DIM', Math.round(0.3 * 16384));   // lit at 0.6 (alpha 0.48), a dim glow down to 0.3
  // ---- glints on the waves (shrine): row, x, phase ----
  const gl = []; for (let i = 0; i < 7; i++) gl.push(150 + (hsh(i, 9) * 9 | 0) * 8 + 2, hsh(i, 10) * 320 | 0, Math.round(i * 2.3 / (2 * Math.PI) * 256) & 255);
  arr('s16', 'AMB_GL', gl);
  // ---- the shooting star (moon): where the n-th starts, for 16 of them ----
  const ss = []; for (let n = 0; n < 16; n++) ss.push(120 + (hsh(n, 18) * 160 | 0), 10 + (hsh(n, 19) * 40 | 0));
  arr('s16', 'AMB_SS', ss);
  // ---- the gust's torn leaves (bamboo, scenery.js gustLeaves): for 8 gusts × 9 leaves the start, and each leaf's path ----
  const gb = []; for (let n = 0; n < 8; n++) for (let i = 0; i < 9; i++) gb.push(Math.round(-10 + hsh(n, i) * 120), Math.round(20 + hsh(n, i + 20) * 150));
  arr('s16', 'AMB_GB', gb);
  const go = [];
  for (let i = 0; i < 9; i++) for (let u = 0; u <= 120; u++) { const t0 = 14 + i * 13; go.push(Math.round(t0 * 3.2 * 0.7 + u * (2.6 - u * 0.007)), Math.round(u * 0.32 + Math.sin(u / 6 + i) * 5)); }
  arr('s16', 'AMB_GO', go);   // [(i * 121 + u) * 2]
};
