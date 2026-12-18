/* HOOK & LADDER — the opening, as a storybook: three illustrated pictures (こあ2 2026-12-18「OPのイラストが古いドット感
   強すぎるので、240x320スタイルでいいので、イラスト調の物語っぽくなるようにしてほしい」). claude/bitbox-hook-spec.md §10.
   Each picture is painted at 240×216 with soft shapes, gradients and light (canvas paths, the people drawn four times
   larger and shrunk, so their edges are smooth), a little grain on top, then laid on the 480×640 board with every dot
   doubled — the play's own dot size, but painted, not built from hard dots. No comic sound words: the story's text box
   under the picture tells it, the picture only acts it.
   city     the camera sinks from the moon down the Spire; its windows go out one by one; under a street lamp a tall thin
            man in a red top hat tiptoes in, stops, looks up at the tower and grins
   match    close up in a dark alley: his gloved hand strikes a match on the box; the flare lights his face from below;
            the flame grows, opens its eyes and grins back; the firebugs pour out of it and swarm off
   station  night at the firehouse: the bell rings, the windows upstairs light up, the door rolls up on LADDER 9; Ruby
            slides down the pole and jumps on the running board, the chief points at the glow over the city, and the
            truck comes out at us with its lights going
   The paintings are made once (warm(), spread over the attract pages); what moves is drawn over them each frame. */
(function () {
'use strict';
const { D } = BB;
const W = 480, H = 432, LW = 240, LH = 216;
const CV = {};
const mk = (w, h) => BB.cv(w, h);
const lay = (key, w, h, fn) => CV[key] || (CV[key] = (() => { const c = mk(w, h), g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; fn(g, c); return c; })());
const hsh = (a, b, s = 0) => { let h = (a * 374761393 + b * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const kk = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const TAU = Math.PI * 2;

/* ---------------- painting helpers ---------------- */
function lin(g, x0, y0, x1, y1, st) { const q = g.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of st) q.addColorStop(o, c); return q; }
function rad(g, x, y, r, st, r0 = 0) { const q = g.createRadialGradient(x, y, r0, x, y, r); for (const [o, c] of st) q.addColorStop(o, c); return q; }
function fill(g, style, fn) { g.beginPath(); fn(g); g.fillStyle = style; g.fill(); }
function poly(g, p) { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }
// a smooth closed shape through points (quadratic curves through the midpoints)
function blob(g, p) {
  const n = p.length / 2, mx = i => (p[(i % n) * 2] + p[((i + 1) % n) * 2]) / 2, my = i => (p[(i % n) * 2 + 1] + p[((i + 1) % n) * 2 + 1]) / 2;
  g.moveTo(mx(n - 1), my(n - 1));
  for (let i = 0; i < n; i++) g.quadraticCurveTo(p[i * 2], p[i * 2 + 1], mx(i), my(i));
  g.closePath();
}
function oval(g, x, y, rx, ry, a = 0) { g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), a, 0, TAU); }
function stroke(g, style, w, fn) { g.beginPath(); fn(g); g.strokeStyle = style; g.lineWidth = w; g.stroke(); }
function with_(g, op, a, fn) { g.save(); g.globalCompositeOperation = op; g.globalAlpha = a; fn(); g.restore(); }
// light on what is already painted only (source-atop)
const atop = (g, fn, a = 1) => with_(g, 'source-atop', a, fn);
// a rim of light on the side of a figure that faces the light (dx, dy: towards the light)
function rim(c, dx, dy, col, a) {
  const t = mk(c.width, c.height), tg = t.getContext('2d');
  tg.drawImage(c, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = col; tg.fillRect(0, 0, t.width, t.height);
  tg.globalCompositeOperation = 'destination-out'; tg.drawImage(c, -dx, -dy);
  with_(c.getContext('2d'), 'source-atop', a, () => c.getContext('2d').drawImage(t, 0, 0));
}
// finish a painting as dots (こあ2 2026-12-18「640だとイラスト感が出過ぎるので240x320でもいいかも」): every colour is
// rounded to a coarse step through a 4×4 ordered dither, so soft shading turns into the dithered bands of a 240×320
// picture, and edges are hard (no see-through fringe). amt and seed are kept for a faint grain on top.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function grain(c, amt, seed) {
  const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data, ST = 32;
  for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) {
    if (d[i + 3] < 128) { d[i + 3] = 0; continue; }
    d[i + 3] = 255;
    const th = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * ST + (hsh(x, y, seed) - 0.5) * amt * 0.4;
    for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, Math.round((d[i + k] + th) / ST) * ST));
  }
  g.putImageData(im, 0, 0);
}
// a dark one-dot outline around a figure, like hand-placed pixel art (on the transparent dots next to it)
function inkLine(c) {
  const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, a = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3] > 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (a[i]) continue;
    if ((x > 0 && a[i - 1]) || (x < w - 1 && a[i + 1]) || (y > 0 && a[i - w]) || (y < h - 1 && a[i + w])) { d[i * 4] = 20; d[i * 4 + 1] = 12; d[i * 4 + 2] = 24; d[i * 4 + 3] = 255; }
  }
  g.putImageData(im, 0, 0);
}
// the whole frame to dots: the same rounding as grain() (an opaque picture, no noise)
function dots(c) {
  const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data, ST = 32, w = c.width;
  const T = BAYER.map(b => (b / 16 - 0.47) * ST);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const th = T[((p / w | 0) & 3) * 4 + (p % w & 3)];
    d[i] = Math.round((d[i] + th) / ST) * ST; d[i + 1] = Math.round((d[i + 1] + th) / ST) * ST; d[i + 2] = Math.round((d[i + 2] + th) / ST) * ST; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}
// a figure painted four times larger (its own units: w×h) and shrunk, so its edges come out soft; post(canvas, scale)
// adds the rims of light at the large size
function fig(key, w, h, fn, post) {
  return CV[key] || (CV[key] = (() => {
    const S = 4, big = mk(w * S, h * S), bg = big.getContext('2d');
    bg.lineCap = bg.lineJoin = 'round'; bg.scale(S, S); fn(bg); bg.setTransform(1, 0, 0, 1, 0, 0);
    if (post) post(big, S);
    const half = mk(w * 2, h * 2), hg = half.getContext('2d'); hg.imageSmoothingEnabled = true; hg.imageSmoothingQuality = 'high'; hg.drawImage(big, 0, 0, w * 2, h * 2);
    const c = mk(w, h), g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(half, 0, 0, w, h);
    grain(c, 0, 0); inkLine(c);
    return c;
  })());
}
function sign(g, str, x, y, col, s) { const o = D.use(g); try { D.text(str, x, y, col, { a: 'c', s: s || 1 }); } finally { D.use(o); } }
function stars(g, n, w, h, seed, a) {
  for (let i = 0; i < n; i++) {
    const x = hsh(i, 1, seed) * w, y = hsh(i, 2, seed) * h * (0.3 + 0.7 * hsh(i, 4, seed)), k = hsh(i, 3, seed);
    g.globalAlpha = a * (0.25 + k * 0.75); g.fillStyle = k > 0.9 ? '#ffe9c8' : k > 0.6 ? '#dfe4ff' : '#9fa8d8';
    g.fillRect(Math.floor(x), Math.floor(y), 1, 1);
  }
  g.globalAlpha = 1;
}
function vignette() {
  return lay('vig', LW, LH, g => { g.fillStyle = rad(g, LW / 2, LH * 0.48, LW * 0.78, [[0.55, 'rgba(6,4,14,0)'], [1, 'rgba(6,4,14,0.62)']], 10); g.fillRect(0, 0, LW, LH); });
}

/* ---------------- the people ---------------- */
// MATCHSTICK: tall and thin, a long coat, a red top hat, a long pale face with a long nose. Facing right; feet at
// (15, 70) of a 30×72 box. pose: w0..w3 walking on tiptoe, 'stand', 'look' (head back, looking up), 'grin'
function matchFull(pose) {
  return fig('mF' + pose, 40, 96, g => {
    g.scale(4 / 3, 4 / 3);
    const walk = pose[0] === 'w', ph = walk ? +pose[1] : 0, st = walk ? [0.9, 0.2, -0.9, -0.2][ph] : 0, bob = walk ? [0, -1, 0, -1][ph] : 0;
    const up = pose === 'look' || pose === 'grin', cuff = pose === 'cuff';
    g.translate(0, bob);
    // legs: thin, in black trousers; long pointed shoes, on their toes while he creeps
    for (const [hx, s, col] of [[13.6, -st, '#120d1a'], [16.4, st, '#1d1628']]) {
      const fx = hx + s * 5, fy = 69 - (walk ? Math.max(0, s) * 1.6 : 0);
      stroke(g, col, 2.6, g => { g.moveTo(hx, 44); g.quadraticCurveTo(hx + s * 2 + 1, 57, fx, fy - 1); });
      fill(g, '#0c0910', g => { g.moveTo(fx - 1.8, fy - 1.4); g.lineTo(fx + 4.2, fy - 0.6); g.quadraticCurveTo(fx + 6.6, fy - 1.4, fx + 6.4, fy - 2.8); g.lineTo(fx + 5, fy + 0.6); g.lineTo(fx - 1.8, fy + 0.8); g.closePath(); });
    }
    // the coat: long, narrow at the shoulders, flaring at the hem, the collar turned up
    fill(g, '#2a1f3c', g => blob(g, [10.4, 24, 19.6, 24, 21.4, 34, 23.2, 47, 22.6, 51, 15, 52.4, 7.8, 50.6, 7.2, 47, 8.8, 34]));
    fill(g, '#1a1328', g => blob(g, [15.2, 26, 16.6, 30, 18.4, 50.4, 15.6, 51.6, 14.2, 34]));   // the fold down the front
    fill(g, '#352a4c', g => poly(g, [9.6, 25.6, 11.4, 18.4, 13.8, 26.6]));
    fill(g, '#352a4c', g => poly(g, [20.4, 25.6, 18.8, 18.6, 16.2, 26.6]));
    for (let k = 0; k < 4; k++) fill(g, '#c9a24a', g => oval(g, 18 + k * 0.25, 30 + k * 4.6, 0.55, 0.55));
    // the arms: thin; creeping, the hands up at his chest, fingers bent; looking up, one hand holds the hat's brim
    const glove = '#b5202c', arm = '#2f2343';
    const armL = (pts, hand) => { stroke(g, arm, 2.3, g => { g.moveTo(pts[0], pts[1]); g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); }); fill(g, glove, g => oval(g, hand[0], hand[1], 1.5, 1.3, 0.4)); };
    if (cuff) { armL([11, 26, 12, 36, 16.4, 41], [16.6, 41.4]); armL([19.4, 26, 22, 36, 18, 41.4], [18.4, 41.8]); stroke(g, '#d8dce8', 0.7, g => { oval(g, 16.4, 41.8, 1.4, 1.1); }); stroke(g, '#d8dce8', 0.7, g => { oval(g, 18.8, 42, 1.4, 1.1); }); }
    else if (up) { armL([11, 26, 8.2, 36, 9.6, 43], [9.8, 43.6]); armL([19.4, 26, 24.4, 20, 21.2, 13.6], [21, 13]); }
    else { const sw = walk ? [1, 0, -1, 0][ph] : 0; armL([11, 26, 7.6 + sw, 33, 11.4 + sw, 30.6], [12, 30]); armL([19.4, 26, 24.6 - sw, 31.6, 22.8 - sw, 28.6], [23.4, 28.2]); for (let k = 0; k < 3; k++) stroke(g, glove, 0.7, g => { g.moveTo(24 - sw + k * 0.5, 27.4 + k * 0.6); g.lineTo(25.4 - sw + k * 0.5, 26.6 + k * 0.6); }); }
    // the head (tipped back to look up): a long pale face, a long sharp nose, the slick black hair at the back
    g.save(); g.translate(15.4, 19); g.rotate(up ? -0.42 : cuff ? 0.38 : 0.05);
    fill(g, '#efe3cf', g => blob(g, [-2.6, -5.4, 2.4, -5.6, 3.4, -1.4, 3.2, 2.8, 1.4, 5.4, -1.4, 5.2, -3.2, 1.4]));
    fill(g, '#efe3cf', g => poly(g, [2.6, -1.6, 7.4, 0.6, 2.8, 1.4]));   // the nose
    fill(g, '#14101c', g => blob(g, [-3.4, -5, -1, -5.6, -1.6, -2, -3.6, 1]));
    fill(g, '#1a1220', g => oval(g, 1.4, -1.8, 0.9, 0.45, -0.25));   // the eye, half shut
    stroke(g, '#1a1220', 0.6, g => { g.moveTo(-0.4, -3.6); g.quadraticCurveTo(1.4, -4.6, 3, -3.4); });   // the brow, raised
    if (pose === 'grin') { fill(g, '#2a0e14', g => { g.moveTo(-0.6, 2.4); g.quadraticCurveTo(2, 4.8, 3.6, 2); g.quadraticCurveTo(1.6, 2.8, -0.6, 2.4); }); fill(g, '#fff6e0', g => { g.moveTo(-0.2, 2.5); g.quadraticCurveTo(1.6, 3.2, 3.3, 2.2); g.lineTo(3, 2.9); g.quadraticCurveTo(1.6, 3.6, 0, 3.1); g.closePath(); }); }
    else if (cuff) stroke(g, '#5a2a30', 0.55, g => { g.moveTo(-0.2, 3.2); g.quadraticCurveTo(1.6, 2.2, 3.2, 3.2); });
    else stroke(g, '#5a2a30', 0.55, g => { g.moveTo(-0.2, 2.6); g.quadraticCurveTo(1.6, 3.4, 3.2, 2.2); });
    // the top hat, cocked: the crown, the black band, the brim
    g.translate(0.4, -4.4); g.rotate(cuff ? 0.3 : -0.08);
    fill(g, '#a51e2a', g => { g.moveTo(-4.2, 0); g.lineTo(-3.8, -10.4); g.quadraticCurveTo(0.2, -11.4, 4, -10.4); g.lineTo(4.4, 0); g.closePath(); });
    fill(g, lin(g, -4, 0, 4, 0, [[0, 'rgba(255,170,150,0.35)'], [0.35, 'rgba(255,170,150,0)'], [1, 'rgba(30,0,10,0.35)']]), g => g.rect(-4.2, -10.6, 8.6, 10.6));
    fill(g, '#120c14', g => g.rect(-4.2, -2.8, 8.6, 2));
    fill(g, '#8e1624', g => oval(g, 0.2, 0.2, 7.2, 1.3));
  }, (c, S) => { rim(c, -S, -S, '#ffd48a', 0.75); rim(c, S, 0, '#8a96e0', 0.45); });
}
// RUBY in her own units (40×100, feet at y 100), facing right. pose: slide (on the pole), run0 / run1, step (on the
// running board, one hand on the mirror's arm, the ponytail streaming), board (holding on, the truck moving)
function rubyDraw(g, pose) {
  const run = pose === 'run0' || pose === 'run1', ph = pose === 'run1' ? 1 : 0, slide = pose === 'slide';
  const coat = '#c99a58', coatD = '#9c7540', band = '#f2dd52', band2 = '#e9eef2', boot = '#17121a';
  // legs and boots
  const legs = slide ? [[18, 62, 14, 82, 17, 96], [24, 62, 26, 80, 23, 96]] : run ? (ph ? [[17, 62, 10, 78, 6, 92], [24, 62, 30, 78, 32, 97]] : [[17, 62, 22, 80, 27, 96], [24, 62, 18, 78, 12, 92]]) : [[17, 62, 16, 82, 16, 97], [24, 62, 26, 82, 26, 97]];
  legs.forEach(([x0, y0, x1, y1, x2, y2], i) => {
    stroke(g, i ? coat : coatD, 8, g => { g.moveTo(x0, y0); g.quadraticCurveTo(x1, y1, x2, y2 - 6); });
    fill(g, band, g => oval(g, (x1 + x2) / 2, (y1 + y2) / 2 + 1, 4.2, 1.4));
    fill(g, boot, g => { g.moveTo(x2 - 4.5, y2 - 7); g.lineTo(x2 + 4, y2 - 7); g.lineTo(x2 + 7.5, y2 + 1); g.lineTo(x2 - 4.5, y2 + 2); g.closePath(); });
  });
  // the coat: tan turnout coat, its bands
  fill(g, coat, g => blob(g, [11, 36, 30, 35, 32, 50, 32.5, 66, 20, 68, 9, 66, 9.4, 50]));
  fill(g, lin(g, 9, 0, 33, 0, [[0, 'rgba(70,40,10,0.35)'], [0.4, 'rgba(70,40,10,0)'], [1, 'rgba(70,40,10,0.25)']]), g => g.rect(8, 34, 26, 36));
  fill(g, band, g => g.rect(9.2, 57, 23.4, 3.4)); fill(g, band2, g => g.rect(9.2, 58.2, 23.4, 1.1));
  stroke(g, coatD, 1, g => { g.moveTo(21, 38); g.lineTo(21, 66); });
  // arms
  const arms = slide ? [[13, 40, 14, 24, 18, 10], [27, 40, 26, 24, 22, 10]] : pose === 'step' ? [[13, 40, 7, 30, 4, 18], [28, 40, 33, 50, 34, 58]] : pose === 'board' ? [[13, 40, 6, 32, 2, 22], [28, 40, 34, 46, 38, 48]] : run ? (ph ? [[13, 40, 6, 48, 10, 56], [28, 40, 36, 44, 36, 34]] : [[13, 40, 10, 50, 16, 56], [28, 40, 32, 48, 26, 52]]) : pose === 'salute' ? [[13, 40, 10, 52, 11, 62], [28, 40, 38, 32, 29, 19]] : [[13, 40, 10, 52, 11, 62], [28, 40, 31, 52, 30, 62]];
  for (const [x0, y0, x1, y1, x2, y2] of arms) {
    stroke(g, coat, 6.4, g => { g.moveTo(x0, y0); g.quadraticCurveTo(x1, y1, x2, y2); });
    fill(g, band, g => oval(g, (x1 + x2) / 2, (y1 + y2) / 2, 3.4, 1.2, Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2));
    fill(g, '#2b2224', g => oval(g, x2, y2, 3, 3));
  }
  // the ponytail, behind; streaming out when she moves
  const fly = slide ? 0.4 : run || pose === 'step' || pose === 'board' ? 1 : 0.2;
  fill(g, '#9c3a22', g => { g.moveTo(13, 24); g.quadraticCurveTo(6 - fly * 6, 22 - fly * 3, 0 - fly * 6, 30 - fly * 9); g.quadraticCurveTo(4 - fly * 3, 31 - fly * 3, 10, 32); g.quadraticCurveTo(13, 30, 15, 28); g.closePath(); });
  stroke(g, '#c45a34', 1, g => { g.moveTo(11, 25); g.quadraticCurveTo(5 - fly * 5, 24 - fly * 3, 1 - fly * 6, 29 - fly * 8); });
  // the head: a round face, a determined look
  fill(g, '#f1c9a2', g => oval(g, 22, 26, 7.4, 7.8));
  fill(g, 'rgba(230,110,90,0.45)', g => oval(g, 25.4, 29, 2.2, 1.4));
  fill(g, '#26161a', g => oval(g, 25.6, 25.2, 1.1, 1.5));
  fill(g, '#fff', g => oval(g, 26, 24.6, 0.4, 0.4));
  stroke(g, '#3a2018', 0.9, g => { g.moveTo(23.6, 22); g.lineTo(27.4, 22.6); });
  stroke(g, '#8a3a30', 0.9, g => { g.moveTo(25.6, 31); g.lineTo(28, 30.6); });
  fill(g, '#9c3a22', g => { g.moveTo(15, 23); g.quadraticCurveTo(20, 17, 29, 21); g.lineTo(28, 23); g.quadraticCurveTo(21, 21, 16, 27); g.closePath(); });
  // the helmet: a red dome, the long back brim, the gold shield
  fill(g, '#c41f2a', g => { g.moveTo(12, 21); g.quadraticCurveTo(13, 9, 22, 9); g.quadraticCurveTo(31, 9, 31.5, 20); g.closePath(); });
  fill(g, '#a11722', g => { g.moveTo(5, 22.4); g.quadraticCurveTo(18, 18.6, 33, 20.6); g.lineTo(32.6, 22.6); g.quadraticCurveTo(18, 21.4, 6, 24.6); g.closePath(); });
  fill(g, 'rgba(255,200,190,0.5)', g => oval(g, 18, 12.6, 4, 1.6, -0.3));
  fill(g, '#f0c040', g => { g.moveTo(25.2, 9.4); g.lineTo(30.8, 10.4); g.lineTo(30.6, 17.4); g.lineTo(27.6, 19.6); g.lineTo(25, 16.8); g.closePath(); });
  fill(g, '#9a6a10', g => oval(g, 28, 14.4, 1.2, 1.8));
}
const rubyRim = (c, S) => { rim(c, -S, -S, '#ffe0a0', 0.6); rim(c, S, 0, '#ff6050', 0.3); };
const rubySmall = pose => fig('rS' + pose, 16, 38, g => { g.scale(0.4, 0.38); rubyDraw(g, pose); }, rubyRim);
// the chief: white helmet, grey moustache, a long navy coat; pointing (pt) or not. Facing right, 40×100 units
function chiefSmall(pt) {
  return fig('cS' + pt, 18, 42, g => {
    g.scale(0.44, 0.42);
    const coat = '#283150';
    for (const x of [16, 25]) { stroke(g, '#151a2a', 7, g => { g.moveTo(x, 64); g.lineTo(x, 94); }); fill(g, '#0d0d12', g => { g.moveTo(x - 4, 92); g.lineTo(x + 7, 92); g.lineTo(x + 8, 99); g.lineTo(x - 4, 99); g.closePath(); }); }
    fill(g, coat, g => blob(g, [10, 36, 31, 36, 34, 56, 34, 78, 21, 80, 7, 78, 7, 56]));
    fill(g, '#f2dd52', g => g.rect(7.6, 70, 26, 3)); for (let k = 0; k < 3; k++) fill(g, '#d8b24a', g => oval(g, 23, 44 + k * 9, 1.2, 1.2));
    stroke(g, coat, 6.6, g => { g.moveTo(12, 40); g.quadraticCurveTo(7, 52, 10, 62); }); fill(g, '#2b2224', g => oval(g, 10, 63, 3, 3));
    if (pt === 2) { stroke(g, coat, 6.6, g => { g.moveTo(29, 40); g.quadraticCurveTo(39, 32, 30, 18); }); fill(g, '#f1c9a2', g => oval(g, 29.6, 17.4, 3, 2.2, -0.6)); }
    else if (pt) { stroke(g, coat, 6.6, g => { g.moveTo(29, 40); g.quadraticCurveTo(36, 36, 44, 30); }); fill(g, '#f1c9a2', g => oval(g, 45, 29, 3, 2.4)); stroke(g, '#f1c9a2', 1.6, g => { g.moveTo(46, 28); g.lineTo(50, 26); }); }
    else { stroke(g, coat, 6.6, g => { g.moveTo(29, 40); g.quadraticCurveTo(34, 52, 31, 62); }); fill(g, '#2b2224', g => oval(g, 31, 63, 3, 3)); }
    fill(g, '#e9c4a0', g => oval(g, 22, 26, 7.6, 8));
    fill(g, '#c8c8cc', g => { g.moveTo(19, 30); g.quadraticCurveTo(25, 27, 31, 30.4); g.quadraticCurveTo(26, 33, 19, 30); });
    fill(g, '#22161a', g => oval(g, 26, 24, 1, 1.3)); stroke(g, '#d8d8dc', 1.2, g => { g.moveTo(23.4, 21); g.lineTo(28, 21.4); });
    fill(g, '#eeeee6', g => { g.moveTo(12, 21); g.quadraticCurveTo(13, 9, 22, 9); g.quadraticCurveTo(31, 9, 31.5, 20); g.closePath(); });
    fill(g, '#d4d4cc', g => { g.moveTo(5, 22.4); g.quadraticCurveTo(18, 18.6, 33, 20.6); g.lineTo(32.6, 22.6); g.quadraticCurveTo(18, 21.4, 6, 24.6); g.closePath(); });
    fill(g, '#f0c040', g => { g.moveTo(25.2, 9.4); g.lineTo(30.8, 10.4); g.lineTo(30.6, 17.4); g.lineTo(27.6, 19.6); g.lineTo(25, 16.8); g.closePath(); });
  }, (c, S) => { rim(c, -S, -S, '#ffe0a0', 0.55); rim(c, S, 0, '#ff8060', 0.35); });
}
// a FIREBUG: a hooded imp with glowing goggles, small wings and a torch. f: the wings' beat
function bug(f) {
  return fig('bug' + f, 16, 18, g => {
    for (const s of [-1, 1]) fill(g, 'rgba(200,170,255,0.55)', g => oval(g, 8 + s * 5, f ? 6 : 8, 4.4, f ? 2 : 3.2, s * (f ? 0.7 : 0.2)));
    fill(g, '#2c2134', g => blob(g, [8, 1, 12, 6, 13, 12, 10, 16.5, 6, 16.5, 3, 12, 4, 6]));
    fill(g, 'rgba(120,90,160,0.5)', g => oval(g, 6, 9, 1.6, 3, 0.3));
    fill(g, '#ffcf3a', g => oval(g, 6.4, 8.2, 1.6, 1.5)); fill(g, '#ffcf3a', g => oval(g, 9.8, 8.2, 1.6, 1.5));
    fill(g, '#fff6c8', g => oval(g, 6.1, 7.8, 0.6, 0.6)); fill(g, '#fff6c8', g => oval(g, 9.5, 7.8, 0.6, 0.6));
    stroke(g, '#6a4a2a', 1, g => { g.moveTo(12, 13); g.lineTo(14.6, 8.6); });
    fill(g, '#ff9a2a', g => { g.moveTo(13.4, 8.6); g.quadraticCurveTo(14.6, 4.6, 15.6, 3.4); g.quadraticCurveTo(16, 6.6, 15.6, 8.8); g.closePath(); });
  }, (c, S) => rim(c, S, S, '#ff9040', 0.6));
}

/* ---------------- 1. the city at midnight (a tall picture the camera sinks down) ---------------- */
const CH = 400, CAM = CH - LH;
const SPIRE = { x0: 148, x1: 206 };
const spWin = [];   // the Spire's windows: [x, y, goes dark at]
for (let j = 0; j < 34; j++) for (let i = 0; i < 7; i++) { const x = 150 + i * 8, y = 98 + j * 7; if (hsh(i, j, 5) < 0.72) spWin.push([x, y, 14 + Math.floor(hsh(i, j, 6) * 210), hsh(i, j, 7) < 0.1]); }
function citySky() {
  return lay('cSky', LW, 320, g => {
    g.fillStyle = lin(g, 0, 0, 0, 320, [[0, '#05071a'], [0.35, '#141436'], [0.7, '#2c2350'], [1, '#55325a']]); g.fillRect(0, 0, LW, 320);
    stars(g, 220, LW, 260, 3, 1);
    // the moon: a wide pale halo, the disc with its seas, its shadowed limb
    g.fillStyle = rad(g, 62, 58, 90, [[0, 'rgba(190,196,240,0.38)'], [0.25, 'rgba(150,150,215,0.16)'], [1, 'rgba(120,110,190,0)']]); g.fillRect(0, 0, LW, 200);
    fill(g, rad(g, 57, 53, 17, [[0, '#fffaf0'], [0.6, '#f0e6cc'], [1, '#c9bda4']]), g => oval(g, 62, 58, 14, 14));
    for (const [x, y, r, a] of [[58, 54, 4, 0.18], [67, 62, 5, 0.14], [60, 65, 2.5, 0.16], [69, 51, 2, 0.14]]) fill(g, `rgba(120,110,100,${a})`, g => oval(g, x, y, r, r * 0.85));
    fill(g, 'rgba(40,40,90,0.35)', g => { g.arc(62, 58, 14, -1.0, 2.2); g.arc(58, 55, 13, 2.2, -1.0, true); g.closePath(); });
    grain(g.canvas, 5, 11);
  });
}
// cloud banks: dark violet, silvered on top by the moon; a wide strip that drifts
function cityClouds() {
  return lay('cCloud', 480, 140, g => {
    for (const [cx, cy, len, sd] of [[60, 40, 170, 1], [300, 26, 140, 2], [200, 100, 220, 3], [430, 92, 120, 4]]) {
      const n = Math.round(len / 9);
      for (let k = 0; k < n; k++) {
        const x = cx + (k / n - 0.5) * len, e = Math.sin(Math.PI * (k + 0.5) / n), r = 6 + e * 10 + hsh(k, sd, 2) * 5, y = cy - e * 6 + hsh(k, sd, 3) * 4;
        fill(g, '#2a2247', g => oval(g, x, y, r * 1.3, r * 0.75));
      }
      for (let k = 0; k < n; k++) {
        const x = cx + (k / n - 0.5) * len, e = Math.sin(Math.PI * (k + 0.5) / n), r = 6 + e * 10 + hsh(k, sd, 2) * 5, y = cy - e * 6 + hsh(k, sd, 3) * 4;
        atop(g, () => fill(g, rad(g, x - r * 0.4, y - r * 0.9, r * 1.2, [[0, 'rgba(170,165,215,0.55)'], [1, 'rgba(170,165,215,0)']]), g => oval(g, x, y - r * 0.2, r * 1.3, r * 0.75)));
      }
      atop(g, () => { g.fillStyle = lin(g, 0, cy - 10, 0, cy + 18, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(120,60,90,0.45)']]); g.fillRect(cx - len, cy - 30, len * 2, 60); });   // the city's glow underneath
    }
  });
}
// the far city: towers in the haze, a few windows
function cityFar() {
  return lay('cFar', LW, CH, g => {
    let x = -4, i = 0;
    while (x < LW) {
      const w = 14 + hsh(i, 1, 9) * 22, top = 150 + hsh(i, 2, 9) * 110 - (i % 3 === 1 ? 40 : 0);
      fill(g, lin(g, 0, top, 0, CH, [[0, '#262a4c'], [0.5, '#1c1e3a'], [1, '#141428']]), g => g.rect(x, top, w, CH - top));
      fill(g, 'rgba(120,130,200,0.28)', g => g.rect(x, top, 1.2, CH - top));
      if (hsh(i, 3, 9) < 0.4) fill(g, '#262a4c', g => g.rect(x + w * 0.3, top - 8, w * 0.4, 8));
      for (let y = top + 4; y < CH - 40; y += 5) for (let xx = x + 3; xx < x + w - 3; xx += 4) if (hsh(Math.floor(xx), Math.floor(y), 10) < 0.11) { g.fillStyle = hsh(xx, y, 12) < 0.5 ? 'rgba(255,214,140,0.75)' : 'rgba(255,190,120,0.5)'; g.fillRect(Math.floor(xx), Math.floor(y), 1, 1); }
      x += w + 2 + hsh(i, 4, 9) * 6; i++;
    }
    g.fillStyle = lin(g, 0, 150, 0, CH, [[0, 'rgba(90,70,130,0.0)'], [0.6, 'rgba(90,70,130,0.22)'], [1, 'rgba(60,40,80,0.4)']]); g.fillRect(0, 0, LW, CH);   // the haze
  });
}
function brickWall(g, x, y, w, h, base, seed) {
  g.fillStyle = base; g.fillRect(x, y, w, h);
  for (let r = 0, yy = y; yy < y + h; r++, yy += 4) for (let xx = x - (r & 1) * 4; xx < x + w; xx += 8) {
    const v = hsh(Math.floor(xx), r, seed); g.fillStyle = `rgba(${v < 0.5 ? '255,180,150' : '20,10,20'},${0.04 + v * 0.08})`; g.fillRect(Math.max(x, xx), yy, Math.min(7, x + w - xx), 3);
  }
}
// the near city: an old brick block with its water tank, a shop, the Spire, the street
function cityNear() {
  return lay('cNear', LW, CH, g => {
    // the old block on the left, its water tank on the roof
    brickWall(g, 0, 150, 64, CH - 150, '#3a2432', 21);
    fill(g, '#4a3040', g => g.rect(0, 148, 66, 5)); fill(g, 'rgba(160,160,230,0.3)', g => g.rect(0, 148, 66, 1));
    for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) {
      const x = 6 + c * 20, y = 162 + r * 28, lit = hsh(c, r, 22) < 0.3;
      fill(g, lit ? lin(g, 0, y, 0, y + 14, [[0, '#ffd890'], [1, '#e08a48']]) : '#151428', g => g.rect(x, y, 10, 14));
      if (lit && hsh(c, r, 23) < 0.6) fill(g, 'rgba(120,40,40,0.6)', g => g.rect(x, y, 4, 14));   // a curtain
      fill(g, '#55394a', g => g.rect(x - 1, y + 14, 12, 2));
    }
    for (const lx of [22, 40]) stroke(g, '#1d1420', 1.6, g => { g.moveTo(lx, 148); g.lineTo(lx - 2, 136); });
    fill(g, '#3a2a28', g => g.rect(18, 116, 26, 22)); fill(g, '#2a1e20', g => { g.moveTo(16, 116); g.lineTo(31, 106); g.lineTo(46, 116); g.closePath(); });
    for (let k = 0; k < 3; k++) fill(g, '#1e1618', g => g.rect(18, 121 + k * 6, 26, 1));
    fill(g, 'rgba(170,170,235,0.4)', g => g.rect(18, 116, 1.4, 22)); fill(g, 'rgba(170,170,235,0.35)', g => { g.moveTo(16, 116); g.lineTo(31, 106); g.lineTo(31, 108); g.lineTo(18, 116); g.closePath(); });
    // the shop at street level between: dark window, its awning, the shutter half down
    fill(g, '#2a2036', g => g.rect(64, 290, 84, 50)); fill(g, '#3a2c46', g => g.rect(64, 288, 84, 4));
    fill(g, '#141224', g => g.rect(70, 306, 44, 30)); fill(g, 'rgba(150,160,230,0.18)', g => { g.moveTo(74, 336); g.lineTo(88, 306); g.lineTo(94, 306); g.lineTo(80, 336); g.closePath(); });
    for (let k = 0; k < 6; k++) fill(g, k & 1 ? '#7a2630' : '#d8cfc0', g => { g.moveTo(68 + k * 8, 296); g.lineTo(76 + k * 8, 296); g.lineTo(78 + k * 8, 304); g.lineTo(70 + k * 8, 304); g.closePath(); });
    fill(g, '#3a3448', g => g.rect(118, 306, 26, 34)); for (let y = 308; y < 324; y += 2) fill(g, '#2a2638', g => g.rect(118, y, 26, 1));
    // the Spire: the shaft with its piers, the stepped crown, the needle; moonlight down its left side
    const { x0, x1 } = SPIRE;
    fill(g, lin(g, x0, 0, x1, 0, [[0, '#4a4f82'], [0.08, '#323660'], [0.6, '#232646'], [1, '#191a32']]), g => g.rect(x0, 94, x1 - x0, CH - 94));
    for (let i = 0; i <= 7; i++) fill(g, i === 0 ? '#5a6098' : '#2e3256', g => g.rect(x0 + i * 8 - 1, 94, 2, CH - 94));
    for (const [a, b, y0, y1, c] of [[152, 202, 70, 96, '#2c3058'], [160, 194, 50, 72, '#30345e'], [167, 187, 34, 52, '#353a66']]) {
      fill(g, lin(g, a, 0, b, 0, [[0, '#5a6098'], [0.12, c], [1, '#1a1b34']]), g => g.rect(a, y0, b - a, y1 - y0));
      fill(g, '#6a70aa', g => g.rect(a - 1, y1 - 2, b - a + 2, 2));
      for (let x = a + 4; x < b - 3; x += 6) fill(g, '#141428', g => { g.moveTo(x, y1 - 3); g.lineTo(x, y0 + 8); g.arc(x + 2, y0 + 8, 2, Math.PI, 0); g.lineTo(x + 4, y1 - 3); g.closePath(); });
    }
    fill(g, lin(g, 172, 0, 182, 0, [[0, '#8a90c8'], [0.5, '#4a4f82'], [1, '#22243e']]), g => poly(g, [172, 34, 182, 34, 177.4, 2]));
    // the street: the pavement, the kerb, the wet road
    fill(g, lin(g, 0, 338, 0, 352, [[0, '#3a3650'], [1, '#2a2840']]), g => g.rect(0, 338, LW, 14));
    for (let x = 0; x < LW; x += 12) fill(g, 'rgba(0,0,0,0.18)', g => g.rect(x, 338, 1, 14));
    fill(g, '#4c4864', g => g.rect(0, 351, LW, 2));
    fill(g, lin(g, 0, 353, 0, CH, [[0, '#14142a'], [1, '#0c0c1c']]), g => g.rect(0, 353, LW, CH - 353));
    for (let x = 8; x < LW; x += 40) fill(g, 'rgba(220,200,120,0.25)', g => g.rect(x, 380, 18, 1.4));
    // the lamp post (its glass and its light are drawn each frame)
    fill(g, '#1a1622', g => { g.rect(81, 288, 4, 60); g.rect(78, 342, 10, 6); g.rect(79, 284, 8, 4); });
    fill(g, 'rgba(255,210,140,0.5)', g => g.rect(81, 290, 1, 52));
    fill(g, '#1a1622', g => { g.moveTo(76, 272); g.lineTo(90, 272); g.lineTo(87, 284); g.lineTo(79, 284); g.closePath(); });
    fill(g, '#1a1622', g => poly(g, [76, 272, 83, 264, 90, 272]));
    // the hydrant
    fill(g, '#8a1c24', g => { g.rect(212, 338, 8, 12); oval(g, 216, 338, 4, 2.6); }); fill(g, 'rgba(255,170,140,0.5)', g => g.rect(212, 338, 1.4, 12)); fill(g, '#6a1218', g => g.rect(209, 342, 14, 2.4));
    grain(g.canvas, 6, 13);
  });
}
function lampGlow() {
  return lay('cLamp', 200, 180, g => {
    g.fillStyle = rad(g, 100, 40, 76, [[0, 'rgba(255,214,140,0.75)'], [0.12, 'rgba(255,190,110,0.35)'], [0.5, 'rgba(255,160,90,0.08)'], [1, 'rgba(255,150,80,0)']]); g.fillRect(0, 0, 200, 180);
    // the cone down to the pavement and its pool, soft at its sides
    for (let k = 0; k < 6; k++) fill(g, lin(g, 0, 40, 0, 112, [[0, 'rgba(255,214,150,0.06)'], [1, 'rgba(255,200,130,0.012)']]), g => poly(g, [94 + k, 40, 106 - k, 40, 146 - k * 5, 110, 54 + k * 5, 110]));
    fill(g, rad(g, 100, 110, 50, [[0, 'rgba(255,210,140,0.5)'], [1, 'rgba(255,200,130,0)']]), g => oval(g, 100, 110, 56, 11));
  });
}
function mist() {
  return lay('cMist', 480, 40, g => { for (let k = 0; k < 14; k++) fill(g, rad(g, k * 36 + hsh(k, 1, 30) * 20, 20, 34, [[0, 'rgba(150,140,200,0.16)'], [1, 'rgba(150,140,200,0)']]), g => oval(g, k * 36 + hsh(k, 1, 30) * 20, 20, 40, 12)); });
}
function city(g, t) {
  const cam = Math.round(sm(kk(t, 0, 180)) * CAM);
  g.drawImage(citySky(), 0, -Math.round(cam * 0.45));
  const cx = -((t * 0.12) % 480);
  g.drawImage(cityClouds(), Math.round(cx), Math.round(30 - cam * 0.5)); g.drawImage(cityClouds(), Math.round(cx + 480), Math.round(30 - cam * 0.5));
  g.drawImage(cityFar(), 0, -Math.round(cam * 0.8));
  g.drawImage(cityNear(), 0, -cam);
  // the Spire's windows going out one by one (a few stay lit), the red light on the needle
  for (const [x, y, off, keep] of spWin) {
    const yy = y - cam; if (yy < -4 || yy > LH) continue;
    if (!keep && t > off) { if (t < off + 4) { g.fillStyle = 'rgba(255,200,120,0.35)'; g.fillRect(x, yy, 4, 4); } continue; }
    g.fillStyle = '#f7c878'; g.fillRect(x, yy, 4, 4); g.fillStyle = '#ffe9b8'; g.fillRect(x, yy, 4, 1); g.fillStyle = 'rgba(160,80,40,0.7)'; g.fillRect(x + 3, yy + 1, 1, 3);
  }
  if ((t >> 5) & 1) { g.fillStyle = rad(g, 177.5, 4 - cam, 6, [[0, 'rgba(255,60,50,0.9)'], [1, 'rgba(255,60,50,0)']]); g.fillRect(170, -3 - cam, 15, 15); }
  // the lamp: its glass, its light (it flickers now and then)
  const fl = (hsh(t >> 2, 0, 40) < 0.06) ? 0.55 : 1, ly = 272 - cam;
  fill(g, '#ffe6b0', g => g.rect(78, ly + 1, 10, 10)); g.fillStyle = '#fff6dc'; g.fillRect(80, ly + 2, 3, 8);
  with_(g, 'lighter', fl, () => g.drawImage(lampGlow(), -17, ly - 34));
  // MATCHSTICK creeps in on tiptoe (150..270), stops in the light, looks up at the tower (290), grins (330)
  if (t > 140) {
    const wk = kk(t, 150, 280), x = Math.round(-18 + wk * 128), pose = t < 282 ? 'w' + (Math.floor(t / 9) & 3) : t < 300 ? 'stand' : t < 330 ? 'look' : 'grin';
    const fy = 348 - cam;
    // his long shadow across the pavement, away from the lamp
    g.save(); g.globalAlpha = 0.4; g.translate(x + 2, fy); g.transform(1, 0, 1.4, -0.22, 0, 0); g.drawImage(matchFull(pose), -20, -94); g.restore();
    g.drawImage(matchFull(pose), x - 20, fy - 94);
  }
  // the mist along the street, the reflection in the wet road
  g.globalAlpha = 0.9; g.drawImage(mist(), Math.round(-((t * 0.3) % 240)), 318 - cam); g.globalAlpha = 1;
  reflect(g, 353 - cam, 0.22);
}
// the wet road mirrors what stands above its edge
function reflect(g, y0, a) {
  if (y0 >= LH) return;
  const h = LH - y0, tmp = CV._rf || (CV._rf = mk(LW, LH)), tg = tmp.getContext('2d');
  tg.clearRect(0, 0, LW, LH); tg.drawImage(g.canvas, 0, y0 - h * 1.2, LW, h * 1.2, 0, 0, LW, h * 1.2);
  g.save(); g.globalAlpha = a; g.translate(0, y0 + 2); g.scale(1, -0.8); g.drawImage(tmp, 0, 0, LW, h * 1.2, 0, -h * 1.2, LW, h * 1.2); g.restore();
}

/* ---------------- 2. the match (close up, in a dark alley) ---------------- */
const MX = 74, MY = 138;   // where the lit match is held
// his head and shoulders, three-quarters, looking left at the match. mode 'dark' (only the moon on his edges) or
// 'lit' (warm light from the match below); grin: the wide grin
function portrait(g, lit, grin) {
  const coat = lit ? '#5c3044' : '#1c1630', face = lit ? '#ffd9b0' : '#2e2a40', hat = lit ? '#d8343a' : '#341a2e', band = lit ? '#2a1418' : '#0c0a12', hair = lit ? '#2a1a1c' : '#0e0c16';
  // the coat, the collar standing up
  fill(g, coat, g => blob(g, [118, 222, 124, 168, 148, 138, 186, 136, 226, 156, 246, 190, 248, 222]));
  fill(g, lit ? '#6e3a4e' : '#241c3a', g => poly(g, [140, 168, 150, 120, 164, 146]));
  fill(g, lit ? '#4a2234' : '#16122a', g => poly(g, [200, 160, 190, 118, 178, 144]));
  fill(g, lit ? '#3a1a28' : '#120e20', g => poly(g, [160, 150, 172, 138, 186, 150, 176, 216, 166, 216]));
  // the neck
  fill(g, lit ? '#e8b890' : '#262236', g => poly(g, [158, 120, 178, 118, 176, 142, 162, 144]));
  // the hair at the back of the head
  fill(g, hair, g => blob(g, [176, 62, 192, 70, 194, 96, 184, 108, 178, 84]));
  // the face: long, the long sharp nose pointing at the match, the pointed chin
  fill(g, face, g => { g.moveTo(150, 64); g.quadraticCurveTo(146, 74, 144, 82); g.quadraticCurveTo(132, 92, 115, 101); g.quadraticCurveTo(128, 104, 143, 104); g.quadraticCurveTo(145, 110, 146, 116); g.quadraticCurveTo(148, 128, 157, 135); g.quadraticCurveTo(170, 130, 178, 120); g.quadraticCurveTo(188, 100, 186, 82); g.quadraticCurveTo(186, 70, 182, 62); g.closePath(); });
  // the ear
  fill(g, face, g => oval(g, 184, 90, 4, 7, 0.2)); fill(g, lit ? '#c88a70' : '#201c30', g => oval(g, 184.6, 90, 1.6, 4, 0.2));
  // under the light from below: the nose throws its shadow up the cheek, the brow is lit, the eye sockets too
  if (lit) {
    atop(g, () => fill(g, lin(g, 0, 60, 0, 136, [[0, 'rgba(90,20,40,0.55)'], [0.5, 'rgba(90,20,40,0.05)'], [1, 'rgba(255,240,200,0.25)']]), g => g.rect(110, 56, 90, 84)));
    fill(g, 'rgba(110,40,50,0.55)', g => poly(g, [140, 96, 150, 72, 164, 70, 152, 100]));   // the nose's shadow up the face
    fill(g, 'rgba(255,250,220,0.7)', g => { g.moveTo(118, 101); g.quadraticCurveTo(130, 103.4, 142, 103.4); g.lineTo(141, 105); g.quadraticCurveTo(128, 105, 117, 102); g.closePath(); });   // the light under the nose
    fill(g, 'rgba(120,40,50,0.4)', g => blob(g, [168, 100, 180, 96, 182, 116, 172, 124]));   // the hollow of the cheek
  }
  // the eye: narrow, sly, the pupil turned to the match; the brow arched
  fill(g, lit ? '#fff3d8' : '#3a3650', g => { g.moveTo(152, 84); g.quadraticCurveTo(158, 79, 166, 82); g.quadraticCurveTo(159, 87.4, 152, 84); });
  fill(g, lit ? '#2a1220' : '#0a0810', g => oval(g, 155.4, 83.2, 2, 2.2));
  stroke(g, lit ? '#3a1a20' : '#0c0a12', 2.2, g => { g.moveTo(147, 77); g.quadraticCurveTo(156, 70, 170, 74); });
  stroke(g, lit ? '#6a3036' : '#16121e', 1, g => { g.moveTo(152, 85.6); g.quadraticCurveTo(159, 88, 165, 84); });
  // the mouth: a smirk, or the wide grin full of teeth
  if (grin) {
    fill(g, lit ? '#3a0c14' : '#08060c', g => { g.moveTo(141, 110); g.quadraticCurveTo(150, 126, 172, 110); g.quadraticCurveTo(158, 114, 141, 110); });
    fill(g, lit ? '#fff4dc' : '#4a465e', g => { g.moveTo(143, 110.6); g.quadraticCurveTo(156, 114, 170, 110.8); g.lineTo(168, 113.6); g.quadraticCurveTo(156, 117, 145, 113.4); g.closePath(); });
    for (let k = 0; k < 5; k++) stroke(g, lit ? '#c8a888' : '#2a2638', 0.6, g => { g.moveTo(147 + k * 4.4, 111.4 + (k === 2 ? 0.6 : 0)); g.lineTo(147.4 + k * 4.4, 114.6); });
    stroke(g, lit ? '#7a3036' : '#16121e', 1, g => { g.moveTo(170, 109); g.quadraticCurveTo(174, 106, 176, 102); });
  } else {
    stroke(g, lit ? '#5a1a24' : '#0c0a12', 1.6, g => { g.moveTo(143, 112); g.quadraticCurveTo(156, 118, 170, 108); });
    stroke(g, lit ? '#7a3036' : '#16121e', 1, g => { g.moveTo(170, 108); g.quadraticCurveTo(173, 105, 174, 102); });
  }
  // the top hat, cocked over the brow: the crown, the black band, the brim
  g.save(); g.translate(167, 62); g.rotate(-0.1);
  fill(g, hat, g => { g.moveTo(-24, 0); g.lineTo(-22, -52); g.quadraticCurveTo(0, -57, 22, -52); g.lineTo(24, 0); g.closePath(); });
  fill(g, lit ? '#a01e28' : '#24121e', g => oval(g, 0, -53, 22, 4));
  fill(g, band, g => g.rect(-24, -13, 48, 11));
  fill(g, lit ? '#e8c050' : '#2a2430', g => g.rect(8, -12, 6, 9));
  fill(g, lit ? '#b0222c' : '#2a1426', g => oval(g, 0, 0, 40, 6.4));
  fill(g, lit ? '#7a1420' : '#1a0c18', g => oval(g, 0, 1.6, 36, 3.6));
  g.restore();
}
function alley(g, lit) {
  // the brick wall of the alley, a drain pipe, a barred window high up
  brickWall(g, 0, 0, LW, LH, lit ? '#8a3e2e' : '#14142a', 31);
  for (let r = 0; r * 6 < LH; r++) fill(g, lit ? 'rgba(40,10,10,0.35)' : 'rgba(0,0,0,0.35)', g => g.rect(0, r * 6 + 5, LW, 1));
  for (let r = 0; r * 6 < LH; r++) for (let x = (r & 1) * 7; x < LW; x += 14) fill(g, lit ? 'rgba(40,10,10,0.3)' : 'rgba(0,0,0,0.3)', g => g.rect(x, r * 6, 1, 5));
  fill(g, lit ? '#3a2a2a' : '#0c0c18', g => g.rect(20, 0, 7, LH)); fill(g, lit ? '#8a6a5a' : '#2a2c48', g => g.rect(20, 0, 1.6, LH));
  for (const y of [40, 120, 196]) fill(g, lit ? '#2a1c1c' : '#08080e', g => g.rect(18, y, 11, 3));
  fill(g, lit ? '#2a1414' : '#08081a', g => g.rect(50, 18, 40, 30)); for (let k = 0; k < 5; k++) fill(g, lit ? '#6a4a40' : '#1c1e34', g => g.rect(54 + k * 8, 18, 2, 30));
  // the ground
  fill(g, lit ? '#3a2228' : '#0c0c16', g => g.rect(0, 200, LW, 16));
}
// the matchbox in his other hand, low on the left
function boxPic(g, lit) {
  g.save(); g.translate(58, 186); g.rotate(-0.12);
  fill(g, lit ? '#d03030' : '#2a1626', g => g.rect(-28, -10, 56, 20));
  fill(g, lit ? '#f0d890' : '#2c2a36', g => g.rect(-18, -7, 30, 14));
  fill(g, lit ? '#c03028' : '#2a1626', g => { g.moveTo(-6, 4); g.quadraticCurveTo(-9, -2, -3, -6); g.quadraticCurveTo(-1, -1, 2, -3); g.quadraticCurveTo(3, 2, -1, 4); g.closePath(); });   // a flame on the label
  fill(g, lit ? '#5a3a2a' : '#140e14', g => g.rect(-28, -12, 56, 3));   // the striker along the top
  g.restore();
  fill(g, lit ? '#c42a34' : '#2a1222', g => blob(g, [30, 200, 44, 192, 54, 204, 44, 216, 26, 216]));   // the glove holding it
  fill(g, lit ? '#e04450' : '#3a1a30', g => oval(g, 46, 194, 5, 3.4, -0.5));
}
function alleyPic(lit) {
  return lay(lit ? 'aLit' : 'aDark', LW, LH, g => {
    alley(g, lit);
    const fg = mk(LW, LH), f2 = fg.getContext('2d'); f2.lineCap = f2.lineJoin = 'round';
    boxPic(f2, lit);
    if (lit) {
      // the light falls off away from the match
      with_(g, 'multiply', 1, () => { g.fillStyle = rad(g, MX, MY - 10, 180, [[0, '#ffe8c8'], [0.15, '#e8a070'], [0.45, '#5a2838'], [1, '#0e0814']]); g.fillRect(0, 0, LW, LH); });
    } else {
      g.fillStyle = lin(g, LW, 0, 0, LH, [[0, 'rgba(70,80,150,0.25)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, LW, LH);   // the moon from up to the right
    }
    g.drawImage(fg, 0, 0);
    grain(g.canvas, 6, lit ? 41 : 42);
  });
}
function headPic(lit, grin) {
  return lay('hd' + (lit ? 1 : 0) + (grin ? 1 : 0), LW, LH, (g, c) => {
    portrait(g, lit, grin);
    if (lit) { with_(g, 'source-atop', 1, () => { g.globalCompositeOperation = 'multiply'; g.fillStyle = rad(g, MX, MY + 10, 190, [[0, '#ffffff'], [0.3, '#ffcfa0'], [0.65, '#7a3450'], [1, '#1e0e20']]); g.fillRect(0, 0, LW, LH); }); rim(c, -1, 1, '#ffe8a0', 0.8); }
    else rim(c, 1, -1, '#7a88d8', 0.75);
    grain(c, 5, lit ? 43 : 44); inkLine(c);
  });
}
// the gloved hand with the match: held between finger and thumb. lit, the match burnt down a little
function handPic(lit) {
  return fig('hand' + (lit ? 1 : 0), 34, 30, g => {
    stroke(g, lit ? '#d8b070' : '#3a3040', 1.6, g => { g.moveTo(12, 15); g.lineTo(3, 6); });   // the match stick
    fill(g, lit ? '#3a1410' : '#4a1a20', g => oval(g, 2.6, 5.6, 2, 1.6, 0.8));   // its head
    fill(g, lit ? '#c42a34' : '#2a1222', g => blob(g, [10, 14, 20, 10, 30, 14, 32, 24, 22, 29, 12, 24]));
    fill(g, lit ? '#e04450' : '#3a1a30', g => oval(g, 13, 14, 4.4, 2.8, -0.7));
    fill(g, lit ? '#a01e2a' : '#1c0c18', g => oval(g, 14.6, 18, 4, 2.6, -0.4));
  }, (c, S) => rim(c, lit ? -S : S, lit ? S : -S, lit ? '#ffe8a0' : '#7a88d8', 0.7));
}
// the living flame: tongues of fire layered from red to white; it grows (s), and opens its face (face 0..1)
function flame(g, x, y, s, t, face) {
  if (s <= 0) return;
  const tongue = (w, h, sway, col) => fill(g, col, g => {
    g.moveTo(x - w, y);
    g.bezierCurveTo(x - w * 1.25, y - h * 0.45, x - w * 0.4 + sway * 0.6, y - h * 0.7, x + sway, y - h);
    g.bezierCurveTo(x + w * 0.5 + sway * 0.6, y - h * 0.7, x + w * 1.25, y - h * 0.45, x + w, y);
    g.quadraticCurveTo(x, y + w * 0.5, x - w, y);
  });
  with_(g, 'lighter', 0.55, () => { g.fillStyle = rad(g, x, y - s * 0.4, s * 1.6, [[0, 'rgba(255,170,60,0.6)'], [1, 'rgba(255,120,40,0)']]); g.fillRect(x - s * 1.6, y - s * 2, s * 3.2, s * 3.2); });
  const sw = k => Math.sin(t * 0.21 + k) * s * 0.12 + Math.sin(t * 0.47 + k * 2) * s * 0.06;
  for (let k = 0; k < 3; k++) tongue(s * 0.22, s * (0.8 + 0.25 * Math.sin(t * 0.3 + k * 2.1)), sw(k * 3) + (k - 1) * s * 0.22, 'rgba(210,50,30,0.85)');
  tongue(s * 0.42, s * 1.05, sw(1), '#e2452a');
  tongue(s * 0.34, s * 0.86, sw(2), '#f78a2a');
  tongue(s * 0.25, s * 0.62, sw(3), '#ffc843');
  tongue(s * 0.14, s * 0.36, sw(4) * 0.5, '#fff2c0');
  if (face > 0) {
    // the face in the fire: slanting eyes, a jagged grin
    g.save(); g.globalAlpha = face; const fx = x + sw(2) * 0.6, fy = y - s * 0.5, e = s * 0.11;
    for (const d of [-1, 1]) fill(g, '#5a1206', g => { g.moveTo(fx + d * e * 0.6, fy - e * 0.3); g.lineTo(fx + d * e * 2.8, fy - e * 1.4); g.quadraticCurveTo(fx + d * e * 2.6, fy + e * 0.5, fx + d * e * 0.8, fy + e * 0.5); g.closePath(); });
    for (const d of [-1, 1]) fill(g, '#fff6c8', g => oval(g, fx + d * e * 1.7, fy - e * 0.2, e * 0.36, e * 0.36));
    fill(g, '#5a1206', g => { g.moveTo(fx - e * 2.2, fy + e * 1.4); for (let k = 0; k <= 6; k++) g.lineTo(fx - e * 2.2 + k * e * 0.74, fy + e * (k & 1 ? 2.1 : 1.6) + Math.sin(k / 6 * Math.PI) * e * 0.9); g.quadraticCurveTo(fx, fy + e * 4.4, fx - e * 2.2, fy + e * 1.4); });
    g.restore();
  }
}
function match(g, t) {
  // the strike (24..38): the hand drags the match along the box; it flares at 38; then he lifts it up by his face
  const strike = kk(t, 24, 38), lift = sm(kk(t, 44, 80)), on = t >= 38;
  const L = on ? Math.min(1, (t - 38) / 10) * (0.9 + 0.1 * Math.sin(t * 0.7) * Math.sin(t * 0.31)) : 0;
  const grin = t >= 130;
  g.drawImage(alleyPic(false), 0, 0);
  if (L > 0) { g.globalAlpha = L; g.drawImage(alleyPic(true), 0, 0); g.globalAlpha = 1; }
  g.drawImage(headPic(false, grin), 0, 0);
  if (L > 0) { g.globalAlpha = L; g.drawImage(headPic(true, grin), 0, 0); g.globalAlpha = 1; }
  // in the dark only his eye catches a little light
  if (!on && ((t >> 4) & 3) !== 3) { g.fillStyle = '#c8d0ff'; g.fillRect(155, 82, 1, 1); }
  // the hand: from the box (strike), up beside his face (lift)
  const hx = on ? 60 + (MX - 60) * lift : 84 - strike * 30, hy = on ? 178 + (MY - 178) * lift : 172 + Math.sin(strike * Math.PI) * 2;
  const tipX = hx + 1, tipY = hy - 8;
  // his arm in its sleeve, from the shoulder down at the bottom of the picture
  const arm = (col, a) => { g.globalAlpha = a; stroke(g, col, 11, g => { g.moveTo(150, 236); g.quadraticCurveTo(hx + 50, hy + 40, hx + 22, hy + 10); }); g.globalAlpha = 1; };
  arm('#1c1630', 1); if (L > 0) arm('#5c3044', L);
  g.drawImage(handPic(false), Math.round(hx - 2), Math.round(hy - 7));
  if (L > 0) { g.globalAlpha = L; g.drawImage(handPic(true), Math.round(hx - 2), Math.round(hy - 7)); g.globalAlpha = 1; }
  // sparks off the striker
  if (strike > 0 && t < 46) for (let k = 0; k < 10; k++) {
    const a = hsh(k, 1, 50) * Math.PI - Math.PI, sp = (t - 24) * (0.8 + hsh(k, 2, 50) * 1.6) * 0.5;
    g.fillStyle = k & 1 ? '#ffe9a0' : '#ff9a40'; g.fillRect(Math.round(tipX + Math.cos(a) * sp), Math.round(tipY + Math.sin(a) * sp + (t - 24) * 0.15), 1, 1);
  }
  // the flame: a flare, then it grows on the match, opens its eyes (115) and grins (140)
  if (on) {
    const s = t < 48 ? 14 - (t - 38) * 0.6 : 8 + sm(kk(t, 90, 170)) * 44;
    flame(g, Math.round(tipX), Math.round(tipY), s, t, sm(kk(t, 112, 140)));
    if (t < 50) { g.fillStyle = `rgba(255,240,210,${(1 - (t - 38) / 12) * 0.6})`; g.fillRect(0, 0, LW, LH); }
  }
  // the firebugs pour out of the flame (170..) and swarm off up and to the left, buzzing in loops
  if (t > 160) for (let k = 0; k < 9; k++) {
    const t0 = 166 + k * 18, u = t - t0; if (u < 0) continue;
    const a = hsh(k, 3, 60) * TAU, r = 6 + u * 0.35, bx = tipX - 4 + Math.cos(a + u * 0.09) * r * 0.6 - u * (0.25 + hsh(k, 4, 60) * 0.5), by = tipY - 38 + Math.sin(a + u * 0.09) * r * 0.4 - u * (0.35 + hsh(k, 5, 60) * 0.35);
    if (by < -20 || bx < -20) continue;
    if (u < 8) { g.globalAlpha = u / 8; }
    g.drawImage(bug((t >> 1) + k & 1), Math.round(bx - 8), Math.round(by - 9)); g.globalAlpha = 1;
  }
  // embers rising
  if (on) for (let k = 0; k < 16; k++) {
    const u = (t * (0.6 + hsh(k, 1, 70) * 0.8) + hsh(k, 2, 70) * 200) % 200, ex = tipX + (hsh(k, 3, 70) - 0.5) * 30 + Math.sin(u * 0.08 + k) * 6, ey = tipY - 10 - u;
    g.fillStyle = u < 60 ? '#ffd870' : u < 130 ? '#ff8a3a' : '#a03a2a'; g.fillRect(Math.round(ex), Math.round(ey), 1, 1);
  }
}

/* ---------------- 3. the firehouse (LADDER 9), the truck coming out at us ---------------- */
const DOOR = { x: 24, y: 96, w: 100, h: 74 };
const GROUND = 172;
function stationSky() {
  return lay('sSky', LW, LH, g => {
    g.fillStyle = lin(g, 0, 0, 0, GROUND, [[0, '#070820'], [0.55, '#20183e'], [1, '#4a2440']]); g.fillRect(0, 0, LW, GROUND);
    g.fillStyle = rad(g, 206, 120, 110, [[0, 'rgba(255,120,50,0.55)'], [0.4, 'rgba(200,60,50,0.25)'], [1, 'rgba(120,30,60,0)']]); g.fillRect(0, 0, LW, GROUND);   // the fire's glow over the city
    stars(g, 90, LW, 90, 8, 0.8);
    // the smoke going up from the burning Spire and leaning away on the wind: billows, dark on top, lit orange beneath
    for (let k = 0; k < 40; k++) {
      const u = k / 39, x = 204 - u * 80 + Math.sin(u * 7) * 6 + (hsh(k, 1, 80) - 0.5) * 10, y = 56 - u * 64 + (hsh(k, 2, 80) - 0.5) * 8, r = 5 + u * 16 + hsh(k, 3, 80) * 5;
      fill(g, rad(g, x - r * 0.3, y - r * 0.4, r * 1.2, [[0, `rgba(${86 - u * 20},${70 - u * 16},${96 - u * 10},0.85)`], [1, `rgba(${40 - u * 10},${30 - u * 6},${54},0.8)`]]), g => oval(g, x, y, r, r * 0.8));
      fill(g, rad(g, x, y + r * 0.6, r, [[0, `rgba(255,120,50,${0.45 * (1 - u)})`], [1, 'rgba(255,120,50,0)']]), g => oval(g, x, y, r, r * 0.8));
    }
    // the skyline in the distance, the Spire among it, its upper floors burning
    let x = 150, i = 0;
    while (x < LW) { const w = 10 + hsh(i, 1, 81) * 14, top = 118 + hsh(i, 2, 81) * 30; fill(g, '#1c1630', g => g.rect(x, top, w, GROUND - top)); x += w + 1; i++; }
    fill(g, '#221a38', g => { g.rect(196, 72, 20, GROUND - 72); g.rect(199, 60, 14, 12); g.rect(203, 50, 6, 10); }); fill(g, '#221a38', g => poly(g, [204, 50, 208, 50, 206, 34]));
    for (let y = 74; y < 100; y += 4) for (let xx = 198; xx < 214; xx += 4) if (hsh(xx, y, 82) < 0.6) { g.fillStyle = hsh(xx, y, 83) < 0.5 ? '#ffb040' : '#ff6a2a'; g.fillRect(xx, y, 2, 2); }
    grain(g.canvas, 5, 84);
  });
}
function facade() {
  return lay('sFac', LW, LH, g => {
    // the brick front, the cornice, the sign, the windows upstairs, the arch over the bay door
    brickWall(g, 0, 18, 156, GROUND - 18, '#6a2a24', 85);
    g.fillStyle = lin(g, 0, 0, 156, 0, [[0, 'rgba(0,0,0,0.25)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.35)']]); g.fillRect(0, 18, 156, GROUND - 18);
    fill(g, '#8a4a3a', g => g.rect(0, 14, 158, 6)); fill(g, '#a8685a', g => g.rect(0, 14, 158, 1.4)); fill(g, '#4a1c18', g => g.rect(0, 20, 156, 2));
    for (let x = 4; x < 156; x += 8) fill(g, '#7a3a30', g => g.rect(x, 22, 4, 3));
    fill(g, '#1a3a2a', g => g.rect(28, 30, 92, 16)); stroke(g, '#d8b050', 1.2, g => g.rect(29, 31, 90, 14));
    sign(g, 'LADDER 9', 74, 35, 'm');
    for (const wx of [24, 64, 104]) { fill(g, '#8a4a3a', g => g.rect(wx - 2, 52, 24, 28)); fill(g, '#1a1426', g => g.rect(wx, 54, 20, 24)); fill(g, '#4a2a2a', g => { g.rect(wx + 9.4, 54, 1.2, 24); g.rect(wx, 65, 20, 1.2); }); fill(g, '#9a5a48', g => g.rect(wx - 3, 79, 26, 3)); }
    fill(g, '#9a5a48', g => { g.moveTo(DOOR.x - 6, DOOR.y + 8); g.quadraticCurveTo(DOOR.x + DOOR.w / 2, DOOR.y - 14, DOOR.x + DOOR.w + 6, DOOR.y + 8); g.lineTo(DOOR.x + DOOR.w + 6, GROUND); g.lineTo(DOOR.x - 6, GROUND); g.closePath(); });
    for (let k = 0; k < 11; k++) { const a = Math.PI + (k + 0.5) / 11 * Math.PI, cx = DOOR.x + DOOR.w / 2; stroke(g, '#6a3428', 0.8, g => { g.moveTo(cx + Math.cos(a) * 44, DOOR.y + 8 + Math.sin(a) * 18); g.lineTo(cx + Math.cos(a) * 52, DOOR.y + 8 + Math.sin(a) * 22); }); }
    fill(g, '#d8b050', g => oval(g, DOOR.x + DOOR.w / 2, DOOR.y - 3, 4, 4)); sign(g, '9', DOOR.x + DOOR.w / 2, DOOR.y - 6, 'r');
    // the wall lanterns either side of the door
    for (const lx of [10, 140]) { fill(g, '#1a1418', g => { g.rect(lx - 1, 108, 2, 6); g.rect(lx - 4, 114, 8, 10); }); fill(g, '#ffd890', g => g.rect(lx - 3, 115, 6, 8)); }
    // the bell's bracket
    fill(g, '#2a1a18', g => { g.rect(132, 80, 14, 2); g.rect(144, 78, 2, 10); });
    // the pavement and the wet street
    fill(g, lin(g, 0, GROUND, 0, GROUND + 8, [[0, '#4a4458'], [1, '#34303f']]), g => g.rect(0, GROUND, LW, 8));
    fill(g, '#5a5468', g => g.rect(0, GROUND + 7, LW, 1.4));
    fill(g, lin(g, 0, GROUND + 9, 0, LH, [[0, '#18162a'], [1, '#0c0c18']]), g => g.rect(0, GROUND + 9, LW, LH - GROUND - 9));
    // cut the bay door's opening out, and the sky over the roofs to the right
    with_(g, 'destination-out', 1, () => { g.fillStyle = '#000'; g.fillRect(DOOR.x, DOOR.y, DOOR.w, GROUND - DOOR.y); });
    grain(g.canvas, 6, 86);
    // lantern glow (after the grain, soft)
    for (const lx of [10, 140]) with_(g, 'lighter', 1, () => { g.fillStyle = rad(g, lx, 119, 26, [[0, 'rgba(255,200,120,0.5)'], [1, 'rgba(255,170,90,0)']]); g.fillRect(lx - 26, 93, 52, 52); });
  });
}
// inside the bay: lit warm; the back wall with the lockers and the coats on their hooks, the pole down from its hole
function bay() {
  return lay('sBay', DOOR.w, GROUND - DOOR.y, g => {
    const w = DOOR.w, h = GROUND - DOOR.y;
    g.fillStyle = lin(g, 0, 0, 0, h, [[0, '#6a4a3a'], [0.7, '#8a6248'], [1, '#5a3a2c']]); g.fillRect(0, 0, w, h);
    for (let k = 0; k < 7; k++) fill(g, k & 1 ? '#7a8088' : '#6a7078', g => g.rect(56 + k * 6, 22, 5.4, 34));
    for (let k = 0; k < 3; k++) { fill(g, '#b88a4a', g => blob(g, [14 + k * 9, 24, 20 + k * 9, 24, 21 + k * 9, 42, 13 + k * 9, 42])); fill(g, '#e8d050', g => g.rect(13 + k * 9, 36, 8, 2)); fill(g, '#c42a2a', g => oval(g, 17 + k * 9, 21, 4, 2.6)); }
    fill(g, '#4a3428', g => g.rect(0, 0, w, 6)); fill(g, '#1a1010', g => oval(g, 10, 6, 6, 1.6));
    for (const lx of [30, 72]) { fill(g, '#2a2a2a', g => g.rect(lx - 0.5, 0, 1, 6)); fill(g, '#3a4a3a', g => poly(g, [lx - 6, 10, lx + 6, 10, lx + 3, 6, lx - 3, 6])); fill(g, rad(g, lx, 10, 40, [[0, 'rgba(255,230,170,0.5)'], [1, 'rgba(255,220,150,0)']]), g => g.rect(lx - 40, 6, 80, h)); }
    fill(g, lin(g, 0, h - 14, 0, h, [[0, '#5a4a40'], [1, '#3a2e28']]), g => g.rect(0, h - 14, w, 14));
    fill(g, 'rgba(255,220,150,0.18)', g => oval(g, w / 2, h - 7, 40, 5));
    grain(g.canvas, 5, 87);
  });
}
function doorPic() {
  return lay('sDoor', DOOR.w, GROUND - DOOR.y, g => {
    const h = GROUND - DOOR.y;
    for (let y = 0; y < h; y += 4) { fill(g, lin(g, 0, y, 0, y + 4, [[0, '#6a7080'], [0.4, '#4a5060'], [1, '#2a2e3a']]), g => g.rect(0, y, DOOR.w, 4)); }
    g.fillStyle = lin(g, 0, 0, DOOR.w, 0, [[0, 'rgba(0,0,0,0.35)'], [0.5, 'rgba(255,255,255,0.05)'], [1, 'rgba(0,0,0,0.4)']]); g.fillRect(0, 0, DOOR.w, h);
    fill(g, '#2a2a34', g => g.rect(0, h - 4, DOOR.w, 4)); fill(g, '#8a8a90', g => g.rect(DOOR.w / 2 - 6, h - 3, 12, 1.4));
    grain(g.canvas, 5, 88);
  });
}
// the truck, front on, painted large (264×196) and shrunk as it is far: the cab, the windscreen, the light bar, the
// aerial ladder's end over the roof, the grille, the lamps, the bumper; with Ruby on the left running board (r)
function truckPic(r) {
  return lay('sTruck' + (r ? 1 : 0), 264, 196, (g, c) => {
    g.lineCap = g.lineJoin = 'round';
    // the tyres
    for (const x of [44, 188]) { fill(g, '#0c0c10', g => { g.moveTo(x, 156); g.lineTo(x + 32, 156); g.lineTo(x + 32, 190); g.quadraticCurveTo(x + 16, 196, x, 190); g.closePath(); }); for (let y = 160; y < 190; y += 5) fill(g, '#24242c', g => g.rect(x + 4, y, 24, 1.6)); }
    // the aerial ladder's end over the roof
    fill(g, '#8a9098', g => { g.rect(86, 2, 6, 22); g.rect(172, 2, 6, 22); }); for (let y = 6; y < 22; y += 6) fill(g, '#6a7078', g => g.rect(90, y, 84, 2.4));
    fill(g, '#c8ccd4', g => { g.rect(86, 2, 1.6, 22); g.rect(172, 2, 1.6, 22); });
    // the cab
    fill(g, '#c41c24', g => { g.moveTo(38, 102); g.lineTo(40, 40); g.quadraticCurveTo(42, 26, 60, 24); g.lineTo(204, 24); g.quadraticCurveTo(222, 26, 224, 40); g.lineTo(226, 102); g.closePath(); });
    fill(g, lin(g, 38, 0, 226, 0, [[0, 'rgba(255,200,190,0.35)'], [0.12, 'rgba(255,200,190,0)'], [0.85, 'rgba(60,0,10,0)'], [1, 'rgba(60,0,10,0.45)']]), g => g.rect(36, 22, 192, 82));
    // the windscreen, two panes, the street lights streaking across them
    for (const [a, b] of [[52, 128], [136, 212]]) {
      fill(g, lin(g, 0, 40, 0, 86, [[0, '#2a3a5a'], [1, '#0c1222']]), g => { g.moveTo(a, 86); g.lineTo(a + 3, 42); g.lineTo(b - 3, 42); g.lineTo(b, 86); g.closePath(); });
      fill(g, 'rgba(200,220,255,0.18)', g => poly(g, [a + 10, 86, a + 30, 42, a + 40, 42, a + 20, 86]));
      fill(g, 'rgba(200,220,255,0.1)', g => poly(g, [a + 46, 86, a + 58, 42, a + 62, 42, a + 50, 86]));
    }
    stroke(g, '#1a1a1e', 1.6, g => { g.moveTo(76, 84); g.lineTo(104, 70); g.moveTo(160, 84); g.lineTo(188, 70); });
    // the mirrors on their arms
    for (const s of [-1, 1]) { const x = s < 0 ? 38 : 226; stroke(g, '#c8ccd4', 2.4, g => { g.moveTo(x, 50); g.lineTo(x + s * 14, 46); g.lineTo(x + s * 14, 56); }); fill(g, '#1a1a22', g => g.rect(s < 0 ? x - 22 : x + 12, 44, 10, 28)); fill(g, '#5a6a8a', g => g.rect(s < 0 ? x - 21 : x + 13, 45, 8, 26)); }
    // the light bar (the lamps in it are lit each frame), the siren
    fill(g, '#1a1a22', g => g.rect(58, 14, 148, 12)); for (let k = 0; k < 8; k++) fill(g, k & 1 ? '#7a1018' : '#6a6a70', g => g.rect(61 + k * 18, 16, 15, 8));
    // the lower body: the grille, the lamps, the gold 9, the bumper
    fill(g, '#b01820', g => g.rect(36, 100, 192, 54)); fill(g, 'rgba(0,0,0,0.25)', g => g.rect(36, 100, 192, 3));
    fill(g, '#2a2a30', g => g.rect(96, 108, 72, 42)); for (let x = 99; x < 166; x += 5) fill(g, lin(g, x, 0, x + 3, 0, [[0, '#f0f2f6'], [1, '#7a8088']]), g => g.rect(x, 110, 3, 38));
    fill(g, '#f0c040', g => oval(g, 132, 104, 7, 5)); sign(g, '9', 132, 101, '0');
    for (const [x, r] of [[60, 11], [80, 7.6], [204, 11], [184, 7.6]]) { fill(g, '#d8dce4', g => oval(g, x, 128, r + 2, r + 2)); fill(g, '#f8f0d0', g => oval(g, x, 128, r, r)); fill(g, '#ffffff', g => oval(g, x - r * 0.3, 128 - r * 0.3, r * 0.4, r * 0.4)); }
    fill(g, lin(g, 0, 150, 0, 166, [[0, '#f0f2f6'], [0.5, '#9aa0aa'], [1, '#4a4e58']]), g => { g.moveTo(28, 150); g.lineTo(236, 150); g.lineTo(234, 166); g.lineTo(30, 166); g.closePath(); });
    // the running board on the left, and the grab rail
    fill(g, '#9aa0aa', g => g.rect(10, 146, 30, 5)); stroke(g, '#d8dce4', 2, g => { g.moveTo(34, 44); g.lineTo(34, 100); });
    if (r) { g.save(); g.translate(-4, 44); g.scale(1.02, 1.02); rubyDraw(g, 'board'); g.restore(); }
    grain(c, 6, 89 + (r ? 1 : 0));
  });
}
function bell(g, x, y, t, ring) {
  const a = ring ? Math.sin(t * 0.9) * 0.35 : 0;
  g.save(); g.translate(x, y); g.rotate(a);
  fill(g, lin(g, -6, 0, 6, 0, [[0, '#fff0a0'], [0.4, '#d8a030'], [1, '#6a4410']]), g => { g.moveTo(-3, 0); g.quadraticCurveTo(-4, 6, -7, 10); g.lineTo(7, 10); g.quadraticCurveTo(4, 6, 3, 0); g.closePath(); });
  fill(g, '#5a3a10', g => g.rect(-1, -2, 2, 2)); fill(g, '#3a2408', g => oval(g, a * 4, 11, 1.6, 1.6));
  g.restore();
  if (ring) for (const s of [-1, 1]) { g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 0.9); stroke(g, '#ffe6a0', 0.8, g => { g.moveTo(x + s * 9, y + 2); g.lineTo(x + s * 12, y); g.moveTo(x + s * 9, y + 6); g.lineTo(x + s * 13, y + 6); g.moveTo(x + s * 9, y + 10); g.lineTo(x + s * 12, y + 12); }); g.globalAlpha = 1; }
}
function station(g, t) {
  const ring = t < 170, up = sm(kk(t, 40, 96)), go = kk(t, 236, 410), lights = t >= 150;
  // the truck: inside the bay until it rolls out at us (scale k), Ruby on its running board from 150
  const k = 0.33 + go * go * 0.82, tw = 264 * k, th = 196 * k, tx = 74 + go * 30 - tw * 0.5 + 8 * k, ty = GROUND - 2 + go * go * 64 - th;
  const tp = truckPic(t >= 150);
  g.drawImage(stationSky(), 0, 0);
  // the fire over the city flickers
  with_(g, 'lighter', 0.12 + 0.08 * Math.sin(t * 0.13) * Math.sin(t * 0.07), () => { g.fillStyle = rad(g, 206, 80, 60, [[0, '#ff7a30'], [1, 'rgba(255,90,40,0)']]); g.fillRect(140, 20, 100, 120); });
  // the bay: lit inside; the pole; Ruby down the pole (60..100), across to the truck (100..150)
  g.save(); g.beginPath(); g.rect(DOOR.x, DOOR.y, DOOR.w, GROUND - DOOR.y); g.clip();
  g.drawImage(bay(), DOOR.x, DOOR.y);
  fill(g, lin(g, DOOR.x + 8, 0, DOOR.x + 12, 0, [[0, '#ffe8a0'], [0.5, '#d8a040'], [1, '#7a5010']]), g => g.rect(DOOR.x + 8, DOOR.y + 4, 4, GROUND - DOOR.y - 6));
  if (k < 0.42) drawTruck();
  if (t > 56 && t < 100) g.drawImage(rubySmall('slide'), DOOR.x + 2, Math.round(DOOR.y - 30 + sm(kk(t, 58, 94)) * 64));
  else if (t >= 100 && t < 150) g.drawImage(rubySmall((t >> 3) & 1 ? 'run0' : 'run1'), Math.round(DOOR.x + 2 + kk(t, 100, 146) * 6), GROUND - 39);
  // the door rolls up into the arch
  if (up < 1) g.drawImage(doorPic(), DOOR.x, Math.round(DOOR.y - up * (GROUND - DOOR.y)));
  g.restore();
  g.drawImage(facade(), 0, 0);
  // upstairs the lights come on as the bell wakes them: shapes hurry past the windows
  for (let i = 0; i < 3; i++) {
    const on = t > 8 + i * 9, wx = 24 + i * 40; if (!on) continue;
    fill(g, lin(g, 0, 54, 0, 78, [[0, '#ffe0a0'], [1, '#e08a48']]), g => g.rect(wx, 54, 20, 24)); fill(g, '#4a2a2a', g => { g.rect(wx + 9.4, 54, 1.2, 24); g.rect(wx, 65, 20, 1.2); });
    const sx = ((t * 1.2 + i * 37) % 60) - 20; if (t < 120 && sx > -6 && sx < 22) fill(g, 'rgba(40,20,30,0.75)', g => { oval(g, wx + sx, 62, 3, 3.4); g.rect(wx + sx - 4, 65, 8, 13); });
  }
  bell(g, 140, 82, t, ring);
  // the chief steps out by the door (150) and points the way (170)
  if (t > 150) g.drawImage(chiefSmall(t > 170 ? 1 : 0), Math.round(130 + Math.min(0, (t - 166) * 0.6)), GROUND - 40);
  if (k >= 0.42) drawTruck();
  reflect(g, GROUND + 9, 0.2);
  // its lights: the head lamps and the beacons, red over everything
  if (lights) {
    const L = (x, y, r, col, a) => with_(g, 'lighter', a, () => { g.fillStyle = rad(g, x, y, r, [[0, col], [1, 'rgba(0,0,0,0)']]); g.fillRect(x - r, y - r, r * 2, r * 2); });
    for (const lx of [60, 204]) L(tx + lx * k, ty + 128 * k, 16 + 90 * k * go, 'rgba(255,245,210,0.9)', 0.55 + go * 0.4);
    const ph = (t >> 3) & 1;
    for (let i = 0; i < 2; i++) { const bx = tx + (i ? 196 : 68) * k, by = ty + 20 * k; if ((i ^ ph) === 1) { L(bx, by, 10 + 60 * k, 'rgba(255,40,40,0.95)', 0.8); fill(g, '#ffd0d0', g => g.rect(bx - 6 * k, by - 3 * k, 12 * k, 6 * k)); } }
    with_(g, 'source-over', 0.08 + 0.06 * ph, () => { g.fillStyle = '#ff2020'; g.fillRect(0, 0, LW, LH); });
    // the glare as it bears down on us
    if (go > 0.75) { g.fillStyle = `rgba(255,246,225,${Math.min(0.32, (go - 0.75) * 1.3)})`; g.fillRect(0, 0, LW, LH); }
  }
  function drawTruck() {
    g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    const shake = go > 0 ? Math.sin(t * 1.3) * 0.6 : 0;
    g.drawImage(tp, tx, ty + shake, tw, th); g.restore();
  }
}

/* ---------------- the ending: dawn over the Spire, the arrest, home to quarters ---------------- */
// a generic person in its own units (40×100, feet at y 100), facing right or left (the caller flips): a blanket over
// the shoulders (the rescued) or a police uniform. o: { skin, hair, cloth, blanket, wave (0..1 the arm up), cap }
function personDraw(g, o) {
  const cloth = o.cloth, dk = o.dark || '#1a1620';
  for (const [x, c] of [[16, dk], [24, dk]]) { stroke(g, o.legs || '#3a3448', 7, g => { g.moveTo(x, 64); g.lineTo(x, 94); }); fill(g, c, g => { g.moveTo(x - 4, 92); g.lineTo(x + 6, 92); g.lineTo(x + 7, 99); g.lineTo(x - 4, 99); g.closePath(); }); }
  fill(g, cloth, g => blob(g, [11, 36, 30, 36, 32, 56, 31, 70, 20, 72, 9, 70, 9, 56]));
  if (o.wave != null) { const a = -1.1 - o.wave * 0.9; stroke(g, o.sleeve || cloth, 6, g => { g.moveTo(28, 40); g.lineTo(28 + Math.cos(a) * 12, 40 + Math.sin(a) * 12); g.lineTo(28 + Math.cos(a + 0.5) * 22, 40 + Math.sin(a + 0.5) * 22); }); fill(g, o.skin, g => oval(g, 28 + Math.cos(a + 0.5) * 23, 40 + Math.sin(a + 0.5) * 23, 3, 3)); }
  if (o.blanket) fill(g, o.blanket, g => blob(g, [6, 40, 14, 32, 22, 31, 30, 33, 35, 44, 34, 66, 22, 76, 6, 70, 4, 54]));
  if (o.blanket) for (let k = 0; k < 3; k++) stroke(g, 'rgba(0,0,0,0.15)', 1, g => { g.moveTo(10 + k * 9, 44); g.lineTo(9 + k * 9, 70); });
  if (o.badge) { fill(g, '#e8c050', g => poly(g, [24, 44, 27, 43, 28, 47, 25.6, 49, 23.4, 47])); for (let k = 0; k < 3; k++) fill(g, '#d0b050', g => oval(g, 20, 44 + k * 8, 1, 1)); fill(g, '#141820', g => g.rect(9, 62, 22, 3)); }
  fill(g, o.skin, g => oval(g, 21, 24, 7.4, 8));
  fill(g, '#22161a', g => oval(g, 25, 23, 1, 1.3)); stroke(g, 'rgba(120,40,40,0.8)', 0.9, g => { g.moveTo(23.6, 28.6); g.quadraticCurveTo(25.4, 30, 27, 28.4); });
  if (o.cap) { fill(g, o.cap, g => { g.moveTo(12, 21); g.quadraticCurveTo(14, 12, 22, 12); g.quadraticCurveTo(31, 13, 30, 20); g.closePath(); }); fill(g, '#0c0e16', g => { g.moveTo(24, 19); g.lineTo(33, 20.4); g.lineTo(32, 22); g.lineTo(23, 21); g.closePath(); }); fill(g, '#e8c050', g => oval(g, 24, 16, 1.6, 1.8)); }
  else fill(g, o.hair, g => { g.moveTo(13, 26); g.quadraticCurveTo(12, 14, 22, 15); g.quadraticCurveTo(30, 15, 29, 21); g.quadraticCurveTo(22, 18, 17, 22); g.lineTo(16, 30); g.closePath(); });
}
const morningRim = (c, S) => { rim(c, -S, -S, '#ffe2a8', 0.6); };
const person = (key, o, s) => fig('p' + key, Math.ceil(40 * s) + 2, Math.ceil(100 * s) + 2, g => { g.scale(s, s); personDraw(g, o); }, morningRim);
const PEOPLE = [
  { key: 'gran', o: { skin: '#f0c8a8', hair: '#d8d8e0', cloth: '#7a5a8a', blanket: '#c8a050', legs: '#4a3a4a' }, s: 0.34 },
  { key: 'kid', o: { skin: '#f4cfa8', hair: '#5a3020', cloth: '#3a7ac0', blanket: '#d85040', legs: '#2a3a6a' }, s: 0.24 },
  { key: 'man', o: { skin: '#c89070', hair: '#1a1214', cloth: '#5a6a4a', blanket: '#5a8ab0', legs: '#2a2a34' }, s: 0.4 },
  { key: 'wom', o: { skin: '#f0caa8', hair: '#c07030', cloth: '#a04a5a', blanket: '#e0b860', legs: '#3a2a3a' }, s: 0.37 },
];
const waver = (i, w) => person(PEOPLE[i].key + w, Object.assign({}, PEOPLE[i].o, { wave: w ? 1 : 0.2 }), PEOPLE[i].s);
const officer = () => person('cop', { skin: '#e8b898', cloth: '#22304e', sleeve: '#22304e', legs: '#1a2238', cap: '#1a2440', badge: 1 }, 0.42);
// the cat that was carried out of the fire: sitting, its tail swishing (f), or trotting (run)
function cat(f, run) {
  return fig('cat' + f + (run ? 1 : 0), 16, 12, g => {
    const c = '#e0903a', d = '#a85a20';
    stroke(g, c, 1.8, g => { g.moveTo(3, 9); g.quadraticCurveTo(f ? -1 : 1, f ? 5 : 3, f ? 1 : 3, 1); });
    if (run) { fill(g, c, g => oval(g, 8, 7.4, 5, 2.8)); for (const [x, dx] of [[5, f ? -1.6 : 1.6], [11, f ? 1.6 : -1.6]]) stroke(g, c, 1.4, g => { g.moveTo(x, 8); g.lineTo(x + dx, 11.4); }); }
    else { fill(g, c, g => blob(g, [4, 11.6, 4, 6, 8, 4.6, 11, 7, 11, 11.6])); }
    fill(g, c, g => oval(g, 12, 4.6, 3, 2.7)); fill(g, c, g => { poly(g, [9.8, 3.4, 10.4, 0.4, 12, 2.6]); }); fill(g, c, g => { poly(g, [12.6, 2.4, 14.4, 0.4, 14.6, 3.6]); });
    for (let k = 0; k < 3; k++) stroke(g, d, 0.6, g => { g.moveTo(6 + k * 1.8, 6); g.lineTo(5.6 + k * 1.8, 8); });
    fill(g, '#2a3a10', g => oval(g, 13.2, 4.4, 0.5, 0.6)); fill(g, '#fff', g => oval(g, 13.6, 6, 1, 0.6));
  }, (c, S) => rim(c, -S, -S, '#fff0c0', 0.6));
}
function birds(g, t, n, y0, seed) {
  for (let k = 0; k < n; k++) {
    const x = ((t * (0.5 + hsh(k, 1, seed) * 0.4) + hsh(k, 2, seed) * 300) % 300) - 30, y = y0 + hsh(k, 3, seed) * 40 + Math.sin(t * 0.05 + k) * 3, w = ((t >> 3) + k) & 1;
    stroke(g, 'rgba(40,30,50,0.75)', 0.8, g => { g.moveTo(x - 2.4, y - (w ? 1.4 : -0.4)); g.lineTo(x, y); g.lineTo(x + 2.4, y - (w ? 1.4 : -0.4)); });
  }
}

// 1. DAWN: the sun coming up behind the city; the Spire standing, scorched at the top; Ruby in the bucket at the end of
// the long ladder puts out the last flame; the spray turns to mist and a little rainbow
const SPX0 = 112, SPX1 = 172;
function dawnSky() {
  return lay('dSky', LW, LH, g => {
    g.fillStyle = lin(g, 0, 0, 0, LH, [[0, '#24306a'], [0.35, '#6a5a98'], [0.62, '#e8907a'], [0.8, '#ffc884'], [1, '#ffe0a0']]); g.fillRect(0, 0, LW, LH);
    stars(g, 40, LW, 60, 91, 0.4);
    // thin clouds catching the first light from below
    for (const [cx, cy, len] of [[60, 62, 120], [190, 40, 110], [140, 96, 150]]) for (let k = 0; k < 12; k++) {
      const x = cx + (k / 12 - 0.5) * len, r = 3 + Math.sin(Math.PI * (k + 0.5) / 12) * 5;
      fill(g, lin(g, 0, cy - r, 0, cy + r, [[0, 'rgba(120,100,160,0.8)'], [1, 'rgba(255,170,130,0.9)']]), g => oval(g, x, cy, r * 1.8, r * 0.6));
    }
    grain(g.canvas, 5, 92);
  });
}
function dawnCity() {
  return lay('dCity', LW, LH, g => {
    // the far city against the sunrise, its edges gilded
    let x = -4, i = 0;
    while (x < LW) {
      const w = 12 + hsh(i, 1, 93) * 18, top = 130 + hsh(i, 2, 93) * 40;
      fill(g, lin(g, 0, top, 0, LH, [[0, '#5a4a78'], [1, '#2a2440']]), g => g.rect(x, top, w, LH - top));
      fill(g, 'rgba(255,200,140,0.5)', g => g.rect(x, top, w, 1));
      x += w + 1 + hsh(i, 3, 93) * 4; i++;
    }
    // the Spire: sunlit on its left face, the top floors blackened, broken windows, a scorched crown
    fill(g, lin(g, SPX0, 0, SPX1, 0, [[0, '#f0b080'], [0.1, '#b0808a'], [0.5, '#6a5880'], [1, '#3a3456']]), g => g.rect(SPX0, 60, SPX1 - SPX0, LH - 60));
    for (let i = 0; i <= 7; i++) fill(g, i === 0 ? '#ffd0a0' : 'rgba(40,30,60,0.35)', g => g.rect(SPX0 + i * 8.5 - 1, 60, 2, LH - 60));
    for (const [a, b, y0, y1] of [[116, 168, 40, 62], [124, 160, 22, 42], [133, 151, 8, 24]]) {
      fill(g, lin(g, a, 0, b, 0, [[0, '#f0b080'], [0.15, '#9a7088'], [1, '#3a3456']]), g => g.rect(a, y0, b - a, y1 - y0));
      fill(g, '#ffd8b0', g => g.rect(a - 1, y1 - 2, b - a + 2, 2));
    }
    fill(g, lin(g, 138, 0, 146, 0, [[0, '#ffe0c0'], [1, '#5a4a70']]), g => poly(g, [138, 8, 146, 8, 142.4, -24]));
    for (let j = 0; j < 22; j++) for (let i = 0; i < 7; i++) {
      const wx = SPX0 + 3 + i * 8.5, wy = 66 + j * 7, burnt = j < 7 && hsh(i, j, 94) < 0.7;
      fill(g, burnt ? '#1a1218' : hsh(i, j, 95) < 0.3 ? '#ffd8a0' : '#4a4468', g => g.rect(wx, wy, 4, 4));
    }
    // the soot streaks up the face from the burnt floors
    for (let k = 0; k < 9; k++) { const sx = SPX0 + 4 + k * 6.5; fill(g, lin(g, 0, 50, 0, 120, [[0, 'rgba(20,14,20,0.75)'], [1, 'rgba(20,14,20,0)']]), g => { g.moveTo(sx, 120); g.quadraticCurveTo(sx - 2, 80, sx + 1, 46); g.lineTo(sx + 4, 46); g.quadraticCurveTo(sx + 4, 80, sx + 3, 120); g.closePath(); }); }
    // the street in shadow
    fill(g, lin(g, 0, 196, 0, LH, [[0, '#2a2236'], [1, '#14101c']]), g => g.rect(0, 196, LW, 20));
    grain(g.canvas, 6, 96);
  });
}
const DW = { x: 140, y: 102 };   // the last burning window
const LT = { x: 190, y: 128 };   // the ladder's tip
function dawn(g, t) {
  g.drawImage(dawnSky(), 0, 0);
  // the sun rising over the rooftops
  const sy = 214 - sm(kk(t, 0, 380)) * 40;
  with_(g, 'lighter', 1, () => { g.fillStyle = rad(g, 50, sy, 120, [[0, 'rgba(255,220,150,0.7)'], [0.2, 'rgba(255,170,110,0.3)'], [1, 'rgba(255,140,90,0)']]); g.fillRect(0, 60, LW, LH - 60); });
  fill(g, rad(g, 50, sy, 16, [[0, '#fffbe8'], [0.7, '#ffe8a8'], [1, '#ffc070']]), g => oval(g, 50, sy, 15, 15));
  g.drawImage(dawnCity(), 0, 0);
  // the last smoke from the crown, thinning away
  const sk = 1 - kk(t, 60, 360);
  for (let k = 0; k < 10; k++) { const u = ((t * 0.3 + k * 18) % 180) / 180, x = 146 + u * 50 + Math.sin(u * 6 + k) * 5, y = 30 - u * 60, r = 4 + u * 14; fill(g, `rgba(120,100,130,${(1 - u) * 0.5 * sk})`, g => oval(g, x, y, r, r * 0.7)); }
  // the ladder from the truck below (off to the right), up to the bucket
  stroke(g, '#c8ccd4', 2, g => { g.moveTo(LT.x + 4, LT.y + 2); g.lineTo(262, 240); });
  stroke(g, '#8a9098', 2, g => { g.moveTo(LT.x + 9, LT.y); g.lineTo(268, 236); });
  for (let k = 1; k < 14; k++) { const u = k / 14; stroke(g, '#aab0b8', 1, g => { g.moveTo(LT.x + 4 + (262 - LT.x - 4) * u, LT.y + 2 + (240 - LT.y - 2) * u); g.lineTo(LT.x + 9 + (268 - LT.x - 9) * u, LT.y + (236 - LT.y) * u); }); }
  // Ruby in the bucket
  g.save(); g.beginPath(); g.rect(0, 0, LW, LT.y + 2); g.clip(); g.drawImage(rubySmall('step'), LT.x - 6, LT.y - 30); g.restore();
  fill(g, '#c41c24', g => g.rect(LT.x - 8, LT.y, 22, 9)); stroke(g, '#e8ecf0', 1, g => { g.moveTo(LT.x - 8, LT.y - 4); g.lineTo(LT.x + 14, LT.y - 4); g.moveTo(LT.x - 8, LT.y - 4); g.lineTo(LT.x - 8, LT.y); g.moveTo(LT.x + 14, LT.y - 4); g.lineTo(LT.x + 14, LT.y); });
  fill(g, '#f2dd52', g => g.rect(LT.x - 8, LT.y + 4, 22, 1.4));
  // the water: an arc from her nozzle into the window, then (when the flame is out) a fine mist and a rainbow in it
  const out = t > 110, nx = LT.x - 8, ny = LT.y - 10;
  if (!out || t < 150) {
    const a = out ? 1 - kk(t, 110, 150) : Math.min(1, (t - 10) / 20);
    if (a > 0) for (let k = 0; k < 3; k++) { g.globalAlpha = a * (0.5 - k * 0.12); stroke(g, k ? '#bfe4ff' : '#ffffff', 2.6 - k * 0.6, g => { g.moveTo(nx, ny); g.quadraticCurveTo((nx + DW.x) / 2, ny - 26 + k * 2, DW.x + 6, DW.y + 2 + k); }); }
    g.globalAlpha = 1;
  }
  if (t > 100) {
    const m = kk(t, 100, 170) * (1 - kk(t, 330, 420) * 0.5);
    for (let k = 0; k < 6; k++) { const r = 18 - k * 2; g.globalAlpha = m * 0.22; stroke(g, ['#ff6060', '#ffa040', '#ffe060', '#70e070', '#60a0ff', '#a070ff'][k], 1.2, g => { g.arc(166, 104, r + 10, Math.PI * 1.05, Math.PI * 1.85); }); }
    g.globalAlpha = 1;
  }
  // the last flame in the window: it shrinks under the water and goes out in a puff of steam
  const fs = 14 * (1 - kk(t, 30, 108));
  fill(g, '#1a0a0a', g => g.rect(DW.x, DW.y, 10, 9));
  if (fs > 0.5) flame(g, DW.x + 5, DW.y + 9, fs, t, 0);
  if (t > 60) for (let k = 0; k < 8; k++) { const u = ((t - 60) * 0.6 + k * 12) % 90 / 90, a = (1 - u) * (1 - kk(t, 200, 320)); fill(g, `rgba(235,235,245,${a * 0.55})`, g => oval(g, DW.x + 5 + Math.sin(u * 5 + k) * 6 - u * 10, DW.y - u * 50, 3 + u * 9, 2.4 + u * 6)); }
  birds(g, t, 5, 70, 97);
}

// 2. THE ARREST: the morning street; the police car, its lights going; the officer leads MATCHSTICK off in handcuffs,
// head down, his hat still smoking; the firebugs caught in a jar on the bonnet; the people from the fire, safe in their
// blankets, cheer; a news helicopter crosses the sky
function streetMorning() {
  return lay('mSt', LW, LH, g => {
    g.fillStyle = lin(g, 0, 0, 0, 170, [[0, '#7a9ad8'], [0.6, '#c8c0d8'], [1, '#ffd8b0']]); g.fillRect(0, 0, LW, 170);
    for (const [cx, cy, len] of [[50, 30, 90], [180, 50, 120]]) for (let k = 0; k < 10; k++) { const x = cx + (k / 10 - 0.5) * len, r = 3 + Math.sin(Math.PI * (k + 0.5) / 10) * 6; fill(g, 'rgba(255,240,230,0.7)', g => oval(g, x, cy, r * 1.7, r * 0.8)); }
    // the city behind in the morning haze; the Spire with its burnt top and a thin last wisp
    let x = -4, i = 0;
    while (x < LW) { const w = 14 + hsh(i, 1, 101) * 20, top = 80 + hsh(i, 2, 101) * 60; fill(g, lin(g, 0, top, 0, 170, [[0, '#a8a0c0'], [1, '#8a82a8']]), g => g.rect(x, top, w, 170 - top)); fill(g, 'rgba(255,230,200,0.6)', g => g.rect(x, top, 1.4, 170 - top)); for (let y = top + 4; y < 160; y += 6) for (let xx = x + 3; xx < x + w - 3; xx += 5) if (hsh(xx | 0, y, 102) < 0.5) fill(g, 'rgba(90,90,130,0.45)', g => g.rect(xx | 0, y, 2, 3)); x += w + 2; i++; }
    fill(g, lin(g, 192, 0, 214, 0, [[0, '#d8c0b8'], [1, '#8a80a0']]), g => { g.rect(192, 30, 22, 140); g.rect(196, 18, 14, 12); g.rect(200, 8, 6, 10); }); fill(g, '#8a80a0', g => poly(g, [201, 8, 205, 8, 203, -6]));
    fill(g, 'rgba(40,30,40,0.55)', g => g.rect(192, 18, 22, 22));
    // the building fronts across the street, brick and stone, catching the sun
    brickWall(g, 0, 96, 92, 76, '#a05a44', 103); fill(g, '#c88a6a', g => g.rect(0, 94, 94, 4));
    for (let k = 0; k < 4; k++) { fill(g, '#3a3850', g => g.rect(6 + k * 22, 108, 12, 16)); fill(g, 'rgba(200,220,255,0.35)', g => poly(g, [8 + k * 22, 124, 14 + k * 22, 108, 16 + k * 22, 108, 10 + k * 22, 124])); }
    fill(g, '#5a3a3a', g => g.rect(0, 136, 92, 36)); fill(g, '#2a2a3a', g => g.rect(10, 142, 34, 30)); fill(g, '#2a2a3a', g => g.rect(56, 142, 24, 30));
    for (let k = 0; k < 8; k++) fill(g, k & 1 ? '#2a6a4a' : '#e8e0d0', g => poly(g, [k * 12, 132, k * 12 + 12, 132, k * 12 + 13, 140, k * 12 - 1, 140]));
    // the pavement and the road
    fill(g, lin(g, 0, 170, 0, 180, [[0, '#a89ab0'], [1, '#8a7e98']]), g => g.rect(0, 170, LW, 10)); fill(g, '#c8bccc', g => g.rect(0, 179, LW, 1.4));
    fill(g, lin(g, 0, 181, 0, LH, [[0, '#5a5268'], [1, '#3a3448']]), g => g.rect(0, 181, LW, LH - 181));
    for (let x = 6; x < LW; x += 44) fill(g, 'rgba(255,240,200,0.5)', g => g.rect(x, 204, 22, 1.6));
    // puddles from the hoses, the sky in them
    for (const [px, pw] of [[30, 40], [150, 60]]) fill(g, 'rgba(180,200,240,0.35)', g => oval(g, px, 196, pw / 2, 3));
    grain(g.canvas, 6, 104);
  });
}
function policeCar() {
  return lay('car', 104, 44, (g, c) => {
    g.lineCap = g.lineJoin = 'round';
    for (const x of [22, 82]) { fill(g, '#0c0c10', g => oval(g, x, 36, 8, 8)); fill(g, '#a0a4ac', g => oval(g, x, 36, 4, 4)); }
    fill(g, '#16181e', g => blob(g, [2, 34, 2, 24, 20, 20, 84, 20, 102, 24, 102, 34]));
    fill(g, '#f2f2f0', g => { g.moveTo(30, 21); g.lineTo(38, 8); g.lineTo(72, 8); g.lineTo(82, 21); g.closePath(); });
    fill(g, '#f2f2f0', g => g.rect(30, 21, 52, 8));
    fill(g, lin(g, 0, 10, 0, 20, [[0, '#6a8ab0'], [1, '#2a3a5a']]), g => { poly(g, [36, 20, 41, 11, 54, 11, 54, 20]); poly(g, [57, 20, 57, 11, 70, 11, 77, 20]); });
    fill(g, '#1a1a22', g => g.rect(44, 4, 24, 4)); 
    sign(g, 'POLICE', 56, 23, '0');
    fill(g, '#f8f0c0', g => oval(g, 3, 26, 2, 1.6)); fill(g, '#c02020', g => g.rect(100, 25, 3, 3));
    fill(g, 'rgba(255,255,255,0.35)', g => g.rect(6, 21, 90, 1));
    grain(c, 5, 105);
    rim(c, -1, -1, '#ffe8c0', 0.5);
  });
}
function heli(g, t) {
  g.drawImage(streetMorning(), 0, 0);
  // the news helicopter across the sky
  const hx = -40 + ((t * 0.55) % 320), hy = 40 + Math.sin(t * 0.03) * 4;
  fill(g, '#3a3a4a', g => { oval(g, hx, hy, 9, 4.6); g.rect(hx - 22, hy - 1.4, 16, 2.4); g.rect(hx - 24, hy - 5, 3, 6); });
  fill(g, 'rgba(180,220,255,0.7)', g => oval(g, hx + 5, hy - 0.6, 3, 2.4));
  stroke(g, 'rgba(40,40,60,0.4)', 0.8, g => { g.moveTo(hx - 14 - ((t & 3) * 2), hy - 6); g.lineTo(hx + 14 + ((t & 3) * 2), hy - 6); g.moveTo(hx - 4, hy + 5); g.lineTo(hx + 6, hy + 5); });
  birds(g, t, 3, 56, 106);
  // the police car and its lights
  g.drawImage(policeCar(), 8, 146);
  const ph = (t >> 3) & 1;
  fill(g, ph ? '#ff3030' : '#601010', g => g.rect(52, 150, 6, 3)); fill(g, ph ? '#203070' : '#4080ff', g => g.rect(60, 150, 6, 3));
  with_(g, 'lighter', 0.8, () => { g.fillStyle = rad(g, ph ? 55 : 63, 151, 26, [[0, ph ? 'rgba(255,60,60,0.7)' : 'rgba(80,140,255,0.7)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(25, 125, 70, 52); });
  // the jar on the bonnet with the firebugs buzzing inside
  fill(g, 'rgba(200,230,255,0.25)', g => g.rect(14, 160, 14, 14)); stroke(g, 'rgba(230,245,255,0.8)', 0.8, g => g.rect(14, 160, 14, 14)); fill(g, '#8a6a3a', g => g.rect(13, 158, 16, 3));
  for (let k = 0; k < 3; k++) { g.save(); g.translate(17 + k * 3.5 + Math.sin(t * 0.3 + k * 2) * 1.5, 164 + Math.cos(t * 0.4 + k) * 2); g.scale(0.4, 0.4); g.drawImage(bug((t >> 1) + k & 1), -8, -9); g.restore(); }
  // the officer leading MATCHSTICK to the car: walking left until 160, then standing by the door
  const walk = kk(t, 20, 170), mx = Math.round(150 - walk * 34);
  g.save(); g.translate(mx + 30, 172); g.scale(-1, 1); g.drawImage(officer(), -9, -43); g.restore();
  const mp = matchFull('cuff');
  g.save(); g.imageSmoothingEnabled = true; g.translate(mx, 172 + (walk < 1 && ((t >> 3) & 1) ? -1 : 0)); g.scale(-1, 1); g.drawImage(mp, -13, -60, 26, 62); g.restore();
  // his hat still smoking a little
  for (let k = 0; k < 3; k++) { const u = ((t * 0.5 + k * 20) % 60) / 60; fill(g, `rgba(140,130,150,${(1 - u) * 0.5})`, g => oval(g, mx + 2 + Math.sin(u * 6) * 2, 112 - u * 20, 1.6 + u * 3, 1.2 + u * 2)); }
  // the people from the fire, safe, cheering
  const P = [[168, 0], [186, 1], [204, 2], [224, 3]];
  P.forEach(([px, i], k) => { const w = ((t >> 4) + k) & 1, c = waver(i, w); g.drawImage(c, Math.round(px - c.width / 2), 175 - c.height + (w && ((t >> 3) & 1) ? -1 : 0)); });
  // the cat in the woman's arms
  g.drawImage(cat((t >> 5) & 1, 0), 218, 152);
}

// 3. HOME: the morning at LADDER 9; the truck backs into the bay; Ruby steps down, the chief salutes her, she salutes
// back; the cat from the fire trots up to sit by her; the pigeons on the sign take off
function daySky() {
  return lay('sDay', LW, LH, g => {
    g.fillStyle = lin(g, 0, 0, 0, GROUND, [[0, '#6a90d8'], [0.7, '#b8c8e8'], [1, '#ffe0c0']]); g.fillRect(0, 0, LW, GROUND);
    for (const [cx, cy, len] of [[200, 40, 80], [120, 16, 90]]) for (let k = 0; k < 9; k++) { const x = cx + (k / 9 - 0.5) * len, r = 3 + Math.sin(Math.PI * (k + 0.5) / 9) * 6; fill(g, 'rgba(255,250,245,0.75)', g => oval(g, x, cy, r * 1.7, r * 0.8)); }
    let x = 150, i = 0; while (x < LW) { const w = 10 + hsh(i, 1, 81) * 14, top = 118 + hsh(i, 2, 81) * 30; fill(g, '#a098b8', g => g.rect(x, top, w, GROUND - top)); x += w + 1; i++; }
    fill(g, '#9a90b0', g => { g.rect(196, 72, 20, GROUND - 72); g.rect(199, 60, 14, 12); g.rect(203, 50, 6, 10); }); fill(g, '#9a90b0', g => poly(g, [204, 50, 208, 50, 206, 34]));
    fill(g, 'rgba(50,36,50,0.5)', g => g.rect(196, 60, 20, 30));
    grain(g.canvas, 5, 111);
  });
}
function facadeDay() {
  return lay('sFacD', LW, LH, g => {
    // the night's front lifted into the morning: brightened (screen), then cut back to its own shape
    g.drawImage(facade(), 0, 0);
    with_(g, 'screen', 1, () => { g.fillStyle = '#5a4436'; g.fillRect(0, 0, LW, LH); });
    with_(g, 'destination-in', 1, () => g.drawImage(facade(), 0, 0));
    atop(g, () => { g.fillStyle = lin(g, 0, 0, LW, 0, [[0, 'rgba(255,220,160,0.25)'], [1, 'rgba(255,220,160,0)']]); g.fillRect(0, 0, LW, LH); });
    for (const wx of [24, 64, 104]) fill(g, lin(g, 0, 54, 0, 78, [[0, '#a8c0e8'], [1, '#5a6a98']]), g => { g.rect(wx, 54, 9.4, 11); g.rect(wx + 10.6, 54, 9.4, 11); g.rect(wx, 66.2, 9.4, 11.8); g.rect(wx + 10.6, 66.2, 9.4, 11.8); });
  });
}
function home(g, t) {
  g.drawImage(daySky(), 0, 0);
  // the bay, the truck backing in (with Ruby on its running board until she steps down at 140)
  const back = sm(kk(t, 0, 130)), k = 0.62 - back * 0.29, tw = 264 * k, th = 196 * k, tx = 74 - tw * 0.5 + 8 * k + (1 - back) * 20, ty = GROUND - 2 + (1 - back) * 22 - th;
  g.save(); g.beginPath(); g.rect(DOOR.x, DOOR.y, DOOR.w, GROUND - DOOR.y); g.clip();
  g.drawImage(bay(), DOOR.x, DOOR.y);
  fill(g, lin(g, DOOR.x + 8, 0, DOOR.x + 12, 0, [[0, '#ffe8a0'], [0.5, '#d8a040'], [1, '#7a5010']]), g => g.rect(DOOR.x + 8, DOOR.y + 4, 4, GROUND - DOOR.y - 6));
  g.restore();
  const drawT = () => { g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(truckPic(t < 140), tx, ty, tw, th); g.restore(); };
  if (k < 0.42) { g.save(); g.beginPath(); g.rect(DOOR.x, DOOR.y, DOOR.w, GROUND - DOOR.y); g.clip(); drawT(); g.restore(); }
  g.drawImage(facadeDay(), 0, 0);
  if (k >= 0.42) drawT();
  // pigeons on the sign, off when the truck's horn... when Ruby salutes
  const fly = kk(t, 250, 330);
  for (let p = 0; p < 3; p++) { const x = 44 + p * 30 + fly * (60 + p * 20), y = 28 - fly * (60 + p * 10) - Math.sin(fly * 9 + p) * 3; fill(g, '#6a6a7a', g => oval(g, x, y, 2.4, 1.6)); fill(g, '#5a5a6a', g => oval(g, x + 1.6, y - 1.2, 1.1, 1.1)); if (fly > 0) stroke(g, '#8a8a9a', 0.8, g => { g.moveTo(x - 3, y - (((t >> 2) & 1) ? 2.4 : -0.6)); g.lineTo(x, y); g.lineTo(x + 3, y - (((t >> 2) & 1) ? 2.4 : -0.6)); }); }
  // Ruby steps down and walks out onto the apron (140..200); the chief comes to meet her; the salutes
  if (t >= 140) {
    const wk = kk(t, 140, 200), rx = Math.round(40 + wk * 52), pose = t < 200 ? ((t >> 3) & 1 ? 'run0' : 'run1') : t > 236 ? 'salute' : 'stand';
    g.drawImage(rubySmall(pose), rx, GROUND - 37);
    if (t > 236 && t < 300 && ((t >> 2) & 3) === 0) { fill(g, '#fff8d0', g => { poly(g, [rx + 11, GROUND - 35, rx + 11.6, GROUND - 33.4, rx + 13, GROUND - 33, rx + 11.6, GROUND - 32.4, rx + 11, GROUND - 31, rx + 10.4, GROUND - 32.4, rx + 9, GROUND - 33, rx + 10.4, GROUND - 33.4]); }); }
  }
  const cx = Math.round(146 - kk(t, 160, 210) * 22);
  g.save(); g.translate(cx + 18, GROUND - 40); g.scale(-1, 1); g.drawImage(chiefSmall(t > 222 ? 2 : 0), 0, 0); g.restore();
  // the cat trots in from the right and sits by her
  if (t > 270) { const cx2 = Math.round(250 - kk(t, 270, 340) * 140); g.save(); g.translate(cx2 + 16, GROUND - 11); g.scale(-1, 1); g.drawImage(cat((t >> 3) & 1, t < 340), 0, 0); g.restore(); }
  reflect(g, GROUND + 9, 0.16);
}

/* ---------------- the frame ---------------- */
function draw(sc, t, f) {
  const lo = CV._lo || (CV._lo = mk(LW, LH)), g = lo.getContext('2d');
  g.save(); g.lineCap = g.lineJoin = 'round'; g.clearRect(0, 0, LW, LH);
  ({ city, match, station, dawn, heli, home })[sc](g, t);
  g.restore();
  g.drawImage(vignette(), 0, 0);
  // fade in from black at the start of each picture
  if (t < 16) { g.fillStyle = `rgba(0,0,0,${1 - t / 16})`; g.fillRect(0, 0, LW, LH); }
  dots(lo);   // the lights, the flames and the fades drawn this frame become dots too
  const out = D.g, s = out.imageSmoothingEnabled; out.imageSmoothingEnabled = false; out.drawImage(lo, 0, 0, W, H); out.imageSmoothingEnabled = s;
}
const WARM = [citySky, cityClouds, cityFar, cityNear, lampGlow, mist, vignette,
  () => { for (const p of ['w0', 'w1', 'w2', 'w3', 'stand', 'look', 'grin']) matchFull(p); },
  () => alleyPic(false), () => alleyPic(true), () => { headPic(false, 0); headPic(false, 1); }, () => { headPic(true, 0); headPic(true, 1); },
  () => { handPic(0); handPic(1); bug(0); bug(1); },
  stationSky, facade, bay, doorPic, () => truckPic(0), () => truckPic(1),
  () => { for (const p of ['slide', 'run0', 'run1']) rubySmall(p); chiefSmall(0); chiefSmall(1); },
  // the ending's pictures (painted after the opening's, still during the attract pages)
  dawnSky, dawnCity, () => { rubySmall('step'); rubySmall('stand'); rubySmall('salute'); chiefSmall(2); }, streetMorning, policeCar, () => { matchFull('cuff'); officer(); for (let i = 0; i < 4; i++) { waver(i, 0); waver(i, 1); } cat(0, 0); cat(1, 0); cat(0, 1); cat(1, 1); }, daySky, facadeDay];
function warm(ms) { const t0 = performance.now(); while (WARM.length && performance.now() - t0 < ms) WARM.shift()(); return !WARM.length; }
window.HookOpening = { draw, warm, W, H };
})();
