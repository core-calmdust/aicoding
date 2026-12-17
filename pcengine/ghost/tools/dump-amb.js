// GHOST TRAIN (PC Engine): the pictures of what moves in the backdrops (game.js drawAmbient) as sprites, and their
// constants: build/art/amb.json (name -> rows of palette letters, '.' clear; tools/spritedump.js adds them to the game's
// sprites, tools/sprites.py) and build/amb.h (src/amb.c). claude/pce-ghost-spec.md §6.15.
// The browser draws them with R / disc / line (the same here, on a grid of letters) and its soft glows (glow(): a disc
// of light added with 'screen'): here a glow is its colour in a 4 × 4 ordered dither, as dense as the glow is strong.
// What the PC Engine leaves out: the big translucent lights (spotlights, shafts of moonlight, mist).
//   node pcengine/ghost/tools/dump-amb.js
'use strict';
const fs = require('fs'), path = require('path');
const B = path.join(__dirname, '../build');
const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const PAL = (() => { const m = fs.readFileSync(path.join(__dirname, '../../../bitbox/js/core.js'), 'utf8').match(/const PAL = (\{[\s\S]*?\});/); return Function('return ' + m[1])(); })();
// a picture w × h: its letters (null clear)
function pic(w, h) {
  const p = { w, h, px: Array.from({ length: h }, () => new Array(w).fill(null)) };
  p.set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) p.px[y][x] = c; };
  p.R = (x, y, ww, hh, c) => { x = Math.round(x); y = Math.round(y); ww = Math.round(ww); hh = Math.round(hh); for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) p.set(x + i, y + j, c); };
  p.disc = (x, y, r, c) => { for (let dy = -r; dy <= r; dy++) { const ww = Math.floor(Math.sqrt(r * r - dy * dy)); p.R(Math.round(x - ww), Math.round(y + dy), ww * 2 + 1, 1, c); } };
  p.line = (x0, y0, x1, y1, c, ww) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; ww = ww || 1; for (let i = 0; i <= n; i++) { const t = n ? i / n : 0; p.R(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), ww, ww, c); } };
  // game.js glow(x, y, r, c, a): glowSpr's falloff (full to 0.3 of the radius, then eased to nothing) added over the
  // dark: each pixel as bright as c × its strength, in the colours of ramp (dim to bright: their brightness against c's),
  // dithered between the two round it (the dimmest against nothing); a pixel already drawn brighter is kept
  p.glow = (x, y, r, c, a, ramp) => {
    const L = (k) => { const v = parseInt(PAL[k].slice(1, 7), 16); return 0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255); };
    const lv = (ramp || [c]).map((k) => [k, Math.min(1, L(k) / L(c))]).sort((p, q) => p[1] - q[1]);
    for (let yy = Math.floor(y - r); yy <= Math.ceil(y + r); yy++) for (let xx = Math.floor(x - r); xx <= Math.ceil(x + r); xx++) {
      const u = Math.hypot(xx + 0.5 - x, yy + 0.5 - y) / r; if (u >= 1) continue;
      const e = u < 0.3 ? 1 : Math.max(0, 1 - (u - 0.3) / 0.7), st = e * e * (3 - 2 * e) * a;
      let lo = [null, 0], hi = lv[lv.length - 1]; for (const q of lv) { if (q[1] >= st) { hi = q; break; } lo = q; }
      const fr = hi[1] > lo[1] ? Math.min(1, (st - lo[1]) / (hi[1] - lo[1])) : 1, k = fr * 16 > BY[((yy & 3) << 2) | (xx & 3)] + 0.5 ? hi[0] : lo[0];
      const X = Math.round(xx), Y = Math.round(yy); if (!k || X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const old = p.px[Y][X]; if (!old || L(old) < L(k)) p.set(X, Y, k);
    } };
  // a filled polygon (pixel centres inside, even-odd), and an ellipse's arc (centre, radii, from a0 to a1, width ww)
  p.poly = (pts, c) => {
    const ys = pts.map((q) => q[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
    for (let y = y0; y <= y1; y++) { const yc = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= yc) !== (by <= yc)) xs.push(ax + (yc - ay) * (bx - ax) / (by - ay)); }
      xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i] - 0.5); x + 0.5 < xs[i + 1]; x++) p.set(x, y, c); } };
  p.arc = (x, y, rx, ry, a0, a1, c, ww) => { for (let i = 0; i <= 400; i++) { const a = a0 + (a1 - a0) * i / 400, X = x + Math.cos(a) * rx, Y = y + Math.sin(a) * ry; p.R(X - (ww - 1) / 2, Y - (ww - 1) / 2, ww, ww, c); } };
  p.rows = () => p.px.map((r) => r.map((c) => c || '.').join(''));
  return p;
}
const out = {}, ofTh = {};   // (each picture's theme: its own sprite palette, loaded with the stage: tools/sprites.py)
let TH0 = null;
const put = (name, w, h, fn) => { const p = pic(w, h); fn(p); out[name] = p.rows(); ofTh[name] = TH0; };
const theme = (t) => { TH0 = t; };

const SWAN = (() => { const m = fs.readFileSync(path.join(__dirname, '../../../bitbox/games/ghost/game.js'), 'utf8').match(/const SWAN = (\[[\s\S]*?\]);/); return Function('return ' + m[1])(); })();

theme('grave');
// THE GRAVEYARD: will-o'-the-wisps (their flicker: fl; one 16 × 16 cell each, so their glows a little smaller than the
// browser's), crows crossing the moon (wings up / down)
for (const fl of [0, 1]) put('awisp' + fl, 16, 16, (p) => {
  const x = 8, y = 7;
  for (let t = 1; t < 5; t++) p.R(x, y + t * 2, 1, 1, t < 3 ? 'C' : 'i');
  p.glow(x, y, fl ? 8 : 7, 'C', 0.5, ['j', 'i', 'C']); p.glow(x, y, 4, 'B', 0.5, ['i', 'C', 'B']);
  p.disc(x, y, fl ? 3 : 2, 'i'); p.disc(x, y - 1, 2, 'C'); p.R(x, y - (fl ? 4 : 3), 1, 2, 'B'); p.R(x, y - 1, 1, 1, '7');
});
for (const up of [0, 1]) put('acrow' + up, 16, 16, (p) => {
  const x = 8, y = 8;
  p.R(x - 2, y, 5, 2, '0'); p.R(x - 4, y, 2, 1, '0'); p.line(x, y, x + 3, y + (up ? -4 : 3), '0'); p.line(x, y, x - 2, y + (up ? -4 : 3), '0'); p.R(x + 3, y, 2, 1, '0');
});

theme('tunnel');
// THE TUNNEL: a pair of eyes opening in the dark (the top-left of the left eye at 0, 0)
put('aeyes', 16, 16, (p) => { p.R(0, 0, 2, 2, 'm'); p.R(6, 0, 2, 2, 'm'); });

theme('manor');
// THE MANOR: the lamps by the drive (their flames: r 8 guttering, 10, 11; the glow's middle at 16, 16), crows (wings)
[8, 10, 11].forEach((r, i) => put('alamp' + i, 32, 32, (p) => {
  p.glow(16, 16, Math.min(15.5, r * 1.8), 'n', 0.45, ['F', 'n']); p.glow(16, 16, r * 0.7, 'm', 0.45, ['n', 'm']);
  if (r > 8) p.R(16, 16, 1, 1, 'l');
}));
for (const w of [0, 1]) put('amcrow' + w, 16, 16, (p) => {
  const x = 6, y = 8;
  p.R(x, y, 4, 2, '0'); p.R(x - 1, y, 1, 1, '0'); p.R(x + 1, y - 1 - w * 2 + 1, 2, 1, '0'); p.R(x + 2, y - 2 + w * 2, 3, 1, '0'); p.R(x - 3, y + 1 - w, 3, 1, '0');
});

theme('halls');
// THE HALLS: a candle's flame (lit high or low: k) with its glow (its middle at 8, 8); the portraits' eyes following the
// cart (dx -1..1, dy 0..1; a pair 8 apart, or one), the left eye's white at 0, 0
// (a candlestick's three flames in one picture, flickering in turn: v 0 the outer two high, 1 the middle; the middle
//  flame's foot at 16, 13, the outer ones 4 lower)
for (const v of [0, 1]) put('acand' + v, 32, 16, (p) => {
  for (const dx of [-8, 0, 8]) { const x = 16 + dx, y = 13 + (dx ? 4 : 0) - 4, k = v ? !dx : !!dx;
    p.glow(x, y - 2, k ? 7 : 6.5, 'm', 0.42, ['F', 'n', 'm']); }
  for (const dx of [-8, 0, 8]) { const x = 16 + dx, y = 13 + (dx ? 4 : 0) - 4, k = v ? !dx : !!dx;
    p.R(x, y - 3, 1, 3, k ? 'n' : 'm'); p.R(x, y - 2, 1, 2, 'l'); if (k) p.R(x, y - 4, 1, 1, 'n'); }
});
for (const two of [0, 1]) for (let dx = -1; dx <= 1; dx++) for (const dy of [0, 1]) put(`aeye${two}${dx + 1}${dy}`, 16, 16, (p) => {
  for (const ex of two ? [0, 8] : [0]) { p.R(ex, 0, 3, 2, 'D'); p.R(ex + 1 + dx, dy, 1, 1, '0'); }
});

theme('clock');
// THE CLOCKS (few cells, so the sprite cache keeps them: the stage's ghosts need it): the cuckoo's door posts (the door's
// middle at 8, its top at 0) and the bird on its perch (the bird's left at 6: the perch 6 px behind it); a pendulum's
// rod, 16 px of it at the swing 0, 0.08, 0.16, 0.24, 0.32 (the top's middle at 8, 0; the other side flipped) and its bob
// (its middle at 8, 8)
put('adoor', 16, 16, (p) => { p.R(3, 2, 1, 6, 'F'); p.R(12, 2, 1, 6, 'F'); });
put('acuck', 16, 16, (p) => { const x = 6; p.R(0, 3, 6, 1, '9'); p.R(x, 0, 6, 6, '1'); p.R(x + 1, 1, 5, 4, 'D'); p.R(x + 4, 2, 1, 1, '1'); p.R(x + 6, 3, 2, 1, 'n'); });
for (let s = 0; s < 5; s++) put('arod' + s, 16, 16, (p) => { const t = Math.tan(s * 0.08); p.line(8, 0, 8 + t * 16, 16, 'n'); });
put('abob', 16, 16, (p) => { p.disc(8, 8, 5, '1'); p.disc(8, 8, 4, 'n'); p.disc(7, 7, 2, 'm'); p.R(6, 6, 1, 1, 'l'); });

theme('lake');
// THE LAKE: fireflies (three strengths), the swan boats (a ghost aboard or not, bobbing: g; the lantern lit: l) with the
// swan's x0, y0 at 1, 14
[0.25, 0.6, 1].forEach((k, i) => put('afly' + i, 16, 16, (p) => { p.glow(8, 8, 6, 'g', 0.55 * k, ['g']); p.R(8, 8, 1, 1, 'l'); }));
const SWM = { o: '1', w: 'D', s: 'E', r: 'q', k: '1', n: 'n' };
for (const gh of [0, 1, 2]) for (const lit of [0, 1]) put(`aswan${gh}${lit}`, 32, 32, (p) => {
  const x0 = 1, y0 = 14;
  if (gh) { const gy = y0 + 4 + (gh - 1); p.R(x0 + 10, gy, 8, 8, '1'); p.R(x0 + 11, gy + 1, 6, 7, '7'); p.R(x0 + 11, gy + 1, 1, 1, '1'); p.R(x0 + 16, gy + 1, 1, 1, '1'); p.R(x0 + 13, gy + 3, 1, 2, '1'); p.R(x0 + 15, gy + 3, 1, 2, '1'); }
  SWAN.forEach((row, yy) => { for (let xx = 0; xx < row.length; xx++) if (row[xx] !== '.') p.set(x0 + xx, y0 + yy, SWM[row[xx]]); });
  p.R(x0 + 3, y0 - 6, 1, 14, '1'); p.R(x0 + 1, y0 - 10, 5, 5, '1'); p.R(x0 + 2, y0 - 9, 3, 3, lit ? 'm' : 'l'); p.R(x0 + 2, y0 - 11, 3, 1, '1');
  for (const [dx, dy] of [[-2, -8], [6, -8], [3, -13], [3, -3], [-1, -11], [5, -11], [-1, -5], [5, -5]]) p.set(x0 + 1 + dx, y0 + dy, 'n');
});

theme('stars');
// THE STARS: a shooting star (its head at 40, 13; the trail behind it)
put('ashoot', 48, 16, (p) => { for (let i = 11; i >= 0; i--) p.set(40 - i * 0.7 * 4.2, 13 - i * 0.7 * 1.6, i < 2 ? '7' : i < 5 ? '6' : '4'); });

theme('attic');
// THE ATTIC: a spider (its legs stepping: s; its body's middle at 8, 8) and a piece of its thread
for (const s of [0, 1]) put('aspid' + s, 16, 16, (p) => {
  const x = 8, y = 8;
  p.R(x - 2, y, 5, 3, '0'); p.R(x - 1, y - 1, 3, 1, '0'); for (const lx of [-4, -3, 3, 4]) p.R(x + lx, y + ((s + lx) & 1), 1, 2, '0');
  p.R(x - 1, y + 1, 1, 1, 'p'); p.R(x + 1, y + 1, 1, 1, 'p');
});
put('athread', 16, 16, (p) => p.R(0, 0, 1, 16, '9'));

theme('circus');
// THE BIG TOP: the trapeze's bar on its ropes (the swing 0, 0.15, 0.3, 0.45, 0.6, the other side flipped; the rig's top
// middle at 10, 1: the rig itself is baked, below)
for (let s = 0; s < 5; s++) put('atrap' + s, 64, 64, (p) => {
  const a = s * 0.15, ax = 10, top = 1, len = 58, bx = ax + Math.sin(a) * len, byy = top + Math.cos(a) * len;
  p.line(ax - 8, top - 1, bx - 8, byy, 'E'); p.line(ax + 8, top - 1, bx + 8, byy, 'E');
  p.R(Math.round(bx) - 10, Math.round(byy), 21, 2, 'm'); p.R(Math.round(bx) - 10, Math.round(byy) + 1, 21, 1, 'n');
});

// THE STORM and THE MANOR: the rain, sheets of drops (32 × 64, a raw sprite each: amb2.c, tools/sprites.py writes them
// out whole, build/ambraw.h) many times over the screen; the lightning's bolts (fitted into their pictures: x0 the start)
const RAW = {};
const raw = (name, w, h, fn) => { const p = pic(w, h); fn(p); RAW[name] = { th: TH0, rows: p.rows() }; };
const hsh = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sheet = (len) => (p) => { for (let j = 0; j < 7; j++) p.R((j * 13 + 3) % 31, j * 9 + ((j * 5) % 4), 1, len, '4'); };
const X0 = {};   // (a bolt's start in its picture: amb.h AX0_<NAME>)
const fit = (w, draw) => { const xs = []; draw({ line: (x0, y0, x1) => xs.push(x0, x1) }, 0); return Math.round(w / 2 - (Math.min(...xs) + Math.max(...xs)) / 2); };
theme('storm');
raw('arain', 32, 64, sheet(5));
for (const [j, lx] of [[0, 40], [1, 153]]) {
  const draw = (p, x0) => { let bx = x0, by = 0; for (let k = 0; k < 8; k++) { const nx = bx + ((k * 13 + lx) % 11) - 5, ny = by + 12; p.line(bx, by, nx, ny, '6'); bx = nx; by = ny; } };
  X0['abolt' + j] = fit(16, draw); put('abolt' + j, 16, 96, (p) => draw(p, X0['abolt' + j]));
}
theme('manor');
raw('amrain', 32, 64, sheet(4));
for (const [j, c] of [[0, '7'], [1, '6']]) {
  const B0 = 137, draw = (p, x0) => { let x = x0, y = 0; for (let i = 0; i < 14; i++) { const nx = x + (hsh(i, B0) - 0.5) * 12, ny = y + 6; p.line(x, y, nx, ny, c); if (i === 5) { let x2 = nx, y2 = ny; for (let k = 0; k < 5; k++) { const q = x2 + 4 + hsh(k, B0 + 1) * 5; p.line(x2, y2, q, y2 + 5, '5'); x2 = q; y2 += 5; } } x = nx; y = ny; } };
  X0['ambolt' + j] = fit(48, draw); put('ambolt' + j, 48, 96, (p) => draw(p, X0['ambolt' + j]));
}

// THE PIER and the bonus run: fireworks. A burst is one 16 × 16 quadrant drawn four times (flipped), six steps of it
// (growing, then the dimmer colour, then fading); three bursts can be up at once, each in its own two palette entries
// (A: 1 2, B: 3 4, C: 5 6, written each frame by amb2.c for the burst's colours; only A's cells kept, B's and C's made
// from them at the load), white 7; the rocket's trail 8 9. Raw
// cells (build/ambfw.h, bank 34) with fixed entries, so the pier's palette and the bonus run's (THE MIDWAY's) both work
const FWS = [[4, 1], [7, 1], [10, 1], [13, 2], [15, 3], [15, 4]];   // (radius, stage: 1 bright, 2 inner 1 px rings, 3 dimmer, 4 fading)
const FW = [];
const fwq = (draw) => { const q = Array.from({ length: 16 }, () => new Array(16).fill(0)); draw((x, y, w, h, v) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = Math.round(x - 0.5) + i, Y = Math.round(y - 0.5) + j; if (X >= 0 && Y >= 0 && X < 16 && Y < 16) q[Y][X] = v; } }); return q; };
for (const [r, st] of FWS) FW.push(fwq((R) => {
  const A = 1, B = 2;   // (set A's entries: amb2.c afw_init makes B's and C's cells from these)
  for (let i = 0; i < 5; i++) { const an = i / 18 * Math.PI * 2, c = Math.cos(an), sn = Math.sin(an);
    if (st === 4 && i % 2) continue;
    R(c * r, sn * r, st === 4 ? 1 : 2, st === 4 ? 1 : 2, st >= 3 ? B : A);
    if (st === 2) R(c * r * 0.82, sn * r * 0.82, 1, 1, A);
    if (st < 4) R(c * r * 0.6, sn * r * 0.6, 1, 1, st === 1 ? 7 : A); }
}));
FW.push(fwq((R) => { R(0.5, 0.5, 1, 2, 9); for (let i = 1; i < 4; i++) R(0.5, 0.5 + i * 4, 1, 2, 8); }));
const v9 = (k) => { const h = PAL[k], c = [1, 3, 5].map((o) => Math.floor((parseInt(h.slice(o, o + 2), 16) * 7 + 127) / 255)); return (c[1] << 6) | (c[0] << 3) | c[2]; };
{ const w = []; for (const q of FW) for (let pl = 0; pl < 4; pl++) for (let y = 0; y < 16; y++) { let v = 0; for (let x = 0; x < 16; x++) if ((q[y][x] >> pl) & 1) v |= 0x8000 >> x; w.push(v); }
  fs.writeFileSync(path.join(B, 'ambfw.h'), ['/* generated by tools/dump-amb.js: the fireworks (amb2.c, bank 34) */', '#pragma once',
    `#define FW_N ${FW.length}`, `#define FW_ROCKET ${FW.length - 1}`,
    `AMB2SEC static const u16 FW_CELLS[${w.length}] = { ${w.join(', ')} };`,
    `AMB2SEC static const u16 FW_COL[8] = { ${[...'pmxlCwtp'].map(v9).join(', ')} };`,
    `AMB2SEC static const u16 FW_COL2[8] = { ${[...'qnzmhvsq'].map(v9).join(', ')} };`,
    `AMB2SEC static const u16 FW_FIX[3] = { ${[...'7nl'].map(v9).join(', ')} };`].join('\n') + '\n'); }

// THE STILL PARTS of what the browser draws live, baked into the scenery (tools/world.py lays them over it, from
// build/art/ambbake.json by theme): m, over the middle strip (its 640 × 240, in its own rows); s, fixed to the screen in
// the browser (here laid on the world as the screen shows it with the camera at the world's bottom). Each drawn at x and
// x ± 640 (the strip's period)
const BAKE = {};
const bake = (t, k, fn) => { const p = pic(640, 240); for (const o of [0, -640, 640]) fn(p, o); (BAKE[t] = BAKE[t] || {})[k] = p.rows(); };
// THE MIDWAY: strings of lights over the park (seven to the 640 px: the browser's 90 px apart)
bake('midway', 's', (p, o) => { for (let k = 0; k < 7; k++) { const x0 = o + k * 91 + 4; for (let i = 0; i < 9; i++) { const x = x0 + i * 10, y = 30 + Math.round(Math.sin(i / 8 * Math.PI) * 10); p.R(x, y, 1, 1, '1'); if (i % 2 === 0) p.R(x - 1, y + 1, 3, 3, (i + k) % 4 === 0 ? 'l' : 'pmxC'[(i + k) % 4]); } } });
// THE BIG TOP: the trapeze rigs (candy-striped masts, platforms, flags, the wire): the bar swings (atrap)
bake('circus', 'm', (p, o) => { for (const x of [480, 160]) { const X = x + o, top = 30;
  for (const mx of [X, X + 150]) {
    for (let yy = top - 8; yy < 240; yy += 4) p.R(mx - 1, yy, 3, 4, ((yy - top) >> 2) & 1 ? 'q' : 'D');
    p.R(mx - 1, top - 8, 1, 248, 'r'); p.disc(mx, top - 11, 3, 'n'); p.disc(mx, top - 11, 2, 'm');
    p.R(mx - 10, top + 30, 21, 3, 'm'); p.R(mx - 10, top + 33, 21, 1, 'n'); for (let i = -8; i <= 8; i += 4) p.R(mx + i, top + 24, 1, 6, 'E'); p.R(mx - 9, top + 23, 19, 1, 'E');
    p.R(mx + 2, top - 6, 7, 4, 'p'); p.R(mx + 2, top - 6, 7, 1, 's');
  }
  for (let i = 0; i <= 150; i += 2) p.R(X + i, top - 4 + Math.round(Math.sin(i / 150 * Math.PI) * 3), 1, 1, 'E'); } });
// THE BELFRY: the bells in the arches, hanging still (the frame's hangers, the wheel, the rope and its sally, the beam)
bake('belfry', 'm', (p, o) => { for (let x = 0; x < 640; x += 160) { const bx = o + x + 91, by = 50;
  p.R(bx - 13, by - 21, 3, 15, '1'); p.R(bx - 12, by - 21, 1, 15, 'e'); p.R(bx + 11, by - 21, 3, 15, '1'); p.R(bx + 12, by - 21, 1, 15, 'f');
  { const wx = bx + 20, wy = by + 2, wr = 13;
    for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; p.R(Math.round(wx + Math.cos(a) * wr) - 1, Math.round(wy + Math.sin(a) * wr) - 1, 3, 3, '1'); }
    for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; p.R(Math.round(wx + Math.cos(a) * wr), Math.round(wy + Math.sin(a) * wr), 1, 1, 'e'); }
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; p.line(wx, wy, wx + Math.cos(a) * (wr - 1), wy + Math.sin(a) * (wr - 1), 'f'); }
    p.disc(wx, wy, 2, '9'); p.R(wx, wy, 1, 1, '8');
    const rx = wx, ry = wy + wr;
    for (let yy = ry; yy < by + 120; yy += 4) { if (yy > by + 70 && yy < by + 92) p.R(rx - 1, yy, 3, 4, ((yy - by) >> 2) % 3 === 0 ? 'q' : ((yy - by) >> 2) % 3 === 1 ? 'D' : 'A'); else { p.R(rx, yy, 1, 3, 'F'); p.R(rx, yy + 3, 1, 1, 'E'); } } }
  p.R(bx - 14, by - 7, 29, 5, '1'); p.R(bx - 13, by - 6, 27, 3, 'e'); p.R(bx - 13, by - 6, 27, 1, 'd'); p.R(bx - 9, by - 5, 1, 1, '9'); p.R(bx + 9, by - 5, 1, 1, '9');
  const P = (pts, c) => p.poly(pts.map(([u, v]) => [bx + u, by + v]), c), Q = (u, v, w, h, c) => p.R(bx + u, by + v, w, h, c);
  Q(-3, -3, 7, 4, '1'); Q(-2, -2, 5, 2, 'F');
  P([[-6, 0], [6, 0], [9, 4], [9, 14], [15, 24], [16, 27], [-16, 27], [-15, 24], [-9, 14], [-9, 4]], '1');
  P([[-5, 1], [5, 1], [8, 5], [8, 14], [14, 24], [14, 26], [-14, 26], [-14, 24], [-8, 14], [-8, 5]], 'n');
  P([[-5, 1], [0, 1], [-1, 14], [-4, 25], [-14, 26], [-14, 24], [-8, 14], [-8, 5]], 'm');
  P([[-4, 2], [-2, 2], [-4, 13], [-9, 24], [-12, 24], [-7, 13], [-7, 5]], 'l');
  P([[4, 2], [5, 2], [8, 6], [8, 14], [14, 25], [9, 25], [6, 14]], 'o');
  for (const [yy, w] of [[5, 8], [8, 8], [19, 12]]) Q(-w, yy, w * 2 + 1, 1, 'F');
  Q(-15, 25, 31, 2, 'F'); Q(-15, 25, 31, 1, 'n'); Q(-15, 27, 31, 1, 'f');
  Q(-1, 27, 3, 4, '1'); p.disc(bx, by + 31, 2, '1'); Q(0, 27, 1, 3, '9'); } });
// THE ATTIC: the rocking horse, at rest
bake('attic', 'm', (p, o) => { const x = o + 300, y = 214 - 4, Q = (u, v, w, h, c) => p.R(x + u, y + v, w, h, c);
  p.arc(x, y - 6, 30, 10, 0.15, Math.PI - 0.15, 'q', 3); p.arc(x, y - 4, 30, 10, 0.2, Math.PI - 0.2, 'r', 1);
  for (const lx of [-16, -10, 10, 16]) Q(lx - 1, -24, 3, 18, '8');
  Q(-18, -34, 36, 12, '1'); Q(-17, -33, 34, 10, 'E'); for (let i = 0; i < 7; i++) Q(-14 + i * 5, -31 + (i & 1) * 3, 2, 2, '9');
  p.poly([[12, -32], [20, -48], [26, -50], [30, -44], [24, -40], [20, -30]].map(([u, v]) => [x + u, y + v]), 'E'); Q(25, -47, 2, 2, '0'); Q(28, -43, 2, 1, '9'); for (let i = 0; i < 6; i++) Q(16 + i, -48 + i * 3, 2, 3, 'F');
  Q(-24, -32, 7, 2, 'F'); Q(-26, -30, 3, 6, 'F'); Q(-6, -36, 12, 3, 'q'); Q(-4, -38, 8, 2, 'n'); });
// THE HALL OF MIRRORS: the crystal chandeliers (three to the 640 px; the browser's slide at 0.3 over 576), candles lit
bake('mirror', 'm', (p, o) => { for (let k = 0; k < 3; k++) { const x = o + 96 + k * 213, y = 28, by = y + 26;
  for (let i = 0; i < 18; i += 3) { p.R(x, y + i, 1, 2, '8'); p.R(x - 1, y + i + 2, 3, 1, '9'); }
  const arm = (dx, dy, len) => { for (const s of [-1, 1]) { for (let i = 0; i <= len; i++) { const t = i / len; p.R(x + s * Math.round(dx * t), Math.round(by + dy * t * t - 2 * t + 1), 1, 1, 'n'); } const cxp = x + s * dx, cyp = by + dy - 1;
    p.glow(cxp, cyp - 8, 9, 'm', 0.5, ['F', 'n', 'm']); p.glow(cxp, cyp - 8, 4, 'l', 0.55, ['m', 'l']);
    p.R(cxp - 2, cyp, 5, 2, 'm'); p.R(cxp - 2, cyp + 1, 5, 1, 'n'); p.R(cxp - 1, cyp - 5, 3, 5, 'D'); p.R(cxp - 1, cyp - 5, 1, 5, '7');
    p.R(cxp, cyp - 8, 1, 3, 'l'); p.R(cxp, cyp - 6, 1, 1, 'n'); p.R(cxp, cyp + 3, 1, 2, k & 1 ? 'x' : '6'); } };
  p.glow(x, by - 12, 10, 'm', 0.5, ['F', 'n', 'm']); p.glow(x, by - 12, 4, 'l', 0.55, ['m', 'l']);
  arm(22, 8, 22); arm(12, 0, 12);
  p.R(x - 6, by - 3, 13, 2, 'm'); p.R(x - 5, by - 1, 11, 3, 'n'); p.R(x - 4, by - 1, 4, 1, 'l'); p.R(x - 3, by + 2, 7, 2, 'n'); p.R(x - 1, by + 4, 3, 3, 'm');
  p.R(x, by + 8, 1, 3, 'x'); p.R(x, by + 11, 1, 1, '7');
  p.R(x - 1, by - 9, 3, 6, 'D'); p.R(x - 1, by - 9, 1, 6, '7'); p.R(x, by - 12, 1, 3, 'l'); } });

fs.mkdirSync(path.join(B, 'art'), { recursive: true });
fs.writeFileSync(path.join(B, 'art/amb.json'), JSON.stringify(out));
fs.writeFileSync(path.join(B, 'art/ambraw.json'), JSON.stringify(RAW));
fs.writeFileSync(path.join(B, 'art/ambbake.json'), JSON.stringify({ pal: PAL, bake: BAKE }));
// build/amb.h: per world its theme (AMB_*) and its height (the scenery's rows are placed for the camera at its bottom)
const TH = ['midway', 'carousel', 'mirror', 'circus', 'lake', 'tunnel', 'clock', 'belfry', 'ferris', 'stars', 'pier', 'storm', 'grave', 'halls', 'attic', 'manor'];
fs.writeFileSync(path.join(B, 'art/ambth.json'), JSON.stringify(Object.fromEntries(Object.entries(ofTh).map(([k, t]) => [k, TH.indexOf(t)]))));
const W = [...Array(16).keys(), 22].map((n) => JSON.parse(fs.readFileSync(path.join(B, `art/track${n}.json`), 'utf8')));
const h = ['/* generated by tools/dump-amb.js */', '#pragma once'];
TH.forEach((t, i) => h.push(`#define AMB_${t.toUpperCase()} ${i}`));
for (const k in X0) h.push(`#define AX0_${k.toUpperCase()} ${X0[k]}`);
h.push('AMBSEC static const u8 AMB_TH[17] = {' + W.map((w) => TH.indexOf(w.theme)).join(',') + '};');
// (the scenery strips' rows, at the camera's y c = H − 212: a thing the browser moves up and down at rate p is at
//  world y = its screen y + c − round(c · p); AMB_K35, AMB_K15)
const K = (p) => W.map((w) => { const c = w.H - 212; return c - Math.round(c * p); });
h.push('AMBSEC static const u8 AMB_K0[17] = {' + K(0).join(',') + '};');
h.push('AMBSEC static const u8 AMB_K35[17] = {' + K(0.35).join(',') + '};');
h.push('AMBSEC static const u8 AMB_K15[17] = {' + K(0.15).join(',') + '};');
// sine tables, 64 steps a turn, of the amplitudes amb.c uses (AMB_SIN[AMB_A<a>][i] = round(a · sin(2π i / 64)))
const AMPS = [1, 4, 5, 6, 14, 16];
AMPS.forEach((a, i) => h.push(`#define AMB_A${a} ${i}`));
h.push(`AMBSEC static const s8 AMB_SIN[${AMPS.length}][64] = {` + AMPS.map((a) => '{' + Array.from({ length: 64 }, (_, i) => Math.round(a * Math.sin(Math.PI * 2 * i / 64))).join(',') + '}').join(',') + '};');
fs.writeFileSync(path.join(B, 'amb.h'), h.join('\n') + '\n');
// (whether a world has any (moon.c: amb.c is not called for the others, its call costs ~1500 cycles a frame; 2: THE
//  STARS, only while a shooting star is out); the bonus run's world, the last: its fireworks)
{ const has = new Set([...Object.values(ofTh), ...Object.values(RAW).map((r) => r.th), 'pier']);
  fs.writeFileSync(path.join(B, 'ambon.h'), '/* generated by tools/dump-amb.js */\n#pragma once\nstatic const u8 AMB_ON[17] = {' + W.map((w, i) => w.theme === 'stars' ? 2 : (i === 16 || has.has(w.theme)) ? 1 : 0).join(',') + '};\n'); }
console.log('amb', Object.keys(out).length, 'pictures');
