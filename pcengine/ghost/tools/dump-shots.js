// GHOST TRAIN (PC Engine): the stage hazards' and the track marks' pictures (game.js drawShot: the hand from the grave,
// the clockwork cog, the firework shell and its embers; drawCP, the gap lamps and the signs of drawWorld), drawn by the browser version's own code into small canvases and read back as
// palette letters, for tools/sprites.py (build/art/shots.json: name -> rows, '.' clear). Its translucent glow is left
// out (the PC Engine shows it with a sprite of its own).  node pcengine/ghost/tools/dump-shots.js
'use strict';
const fs = require('fs'), path = require('path');
const { open } = require('./page.js');
const OUT = path.join(__dirname, '../build/art'); fs.mkdirSync(OUT, { recursive: true });
// [name, canvas w, h, the shot's place in it (x, y), the shot, S.frame]
const SPECS = [];
// the cog: 8 turns (drawShot picks i from rot: i = floor(-rot · 16 / π) mod 8)
for (let i = 0; i < 8; i++) SPECS.push([`cog${i}`, 32, 32, 16, 25, { k: 'cog', rot: -(i + 0.5) * Math.PI / 16, cap: 0 }, 0]);
// the hand: its height hh (t), hot (lit) or not, the first finger's wave (wv: frame 0 → sin 0 = 0; frame 8 → 1; frame 24 → -1)
const HT = [[4, 124], [8, 122], [12, 54], [16, 60]];
for (const [hh, t] of HT) for (const hot of [0, 1]) for (const [w, f] of (hh === 16 ? [[0, 0], [1, 8], [2, 24]] : [[0, 0]]))
  SPECS.push([`hand${hh}${hot ? 'h' : ''}${hh === 16 ? w : ''}`, 24, 32, 12, 30, { k: 'hand', t, cap: hot ? 1 : 0, ph: 0 }, hot ? (f | 2) : (f & ~2)]);
// the cracks before it comes up (k = t / 30)
for (const t of [10, 20, 30]) SPECS.push([`crack${t / 10}`, 16, 8, 8, 6, { k: 'hand', t: 52 + 74, cap: 0, ph: 0, crackT: t }, 0]);
// the shell's rocket trail (t ≤ 40)
SPECS.push(['shell', 8, 32, 3, 2, { k: 'shell', t: 10, ry: 1000, by: 0, c: 'p' }, 0]);
// the warning dots on the rail under its burst (on / off)
for (const on of [0, 1]) SPECS.push([`shring${on}`, 96, 8, 48, 7, { k: 'shell', t: 100, ry: 7, by: 0, c: 'p' }, on ? 4 : 0]);
// the embers: colour, the tail up (k < 2) or not, the spark's offset (vx · 4: -2, 0, 2), lit (cap: white)
for (const c of ['p', 'm', 'x', 'C']) for (const tail of [1, 0]) for (const ox of [-2, 0, 2])
  SPECS.push([`ember${c}${tail}${ox + 2}`, 8, 8, 4, 5, { k: 'ember', vx: -ox / 4 + 1e-9, cap: 0, c }, tail ? 0 : 2]);
SPECS.push(['emberlit', 8, 8, 4, 5, { k: 'ember', vx: 1e-9, cap: 1, c: 'p' }, 2]);
// the track's marks (game.js drawWorld, drawCP): a checkpoint (its pennant's wave: 8 phases of 2π·7 frames; done or
// not) and its plate (CHECK blinking, or done), a gap's warning lamp (on, off), a sign
for (const done of [0, 1]) for (let i = 0; i < 8; i++) SPECS.push([`cp${done}${i}`, 48, 64, 22, 62, { k: 'cp', done, part: 'flag' }, Math.round(i * Math.PI * 2 * 7 / 8)]);
for (const [nm, done, f] of [['cpplate0', 0, 0], ['cpplate1', 0, 16], ['cpplate2', 1, 0]]) SPECS.push([nm, 48, 64, 22, 62, { k: 'cp', done, part: 'plate', crop: [32, 16] }, f]);
for (const on of [0, 1]) SPECS.push([`lamp${on}`, 8, 32, 2, 30, { k: 'lamp' }, on ? 0 : 16]);
SPECS.push(['sign', 32, 48, 13, 47, { k: 'sign' }, 0]);
// the BIG JUMP sign (drawWorld L.dashes): the board with every bulb and chevron unlit (its glow left out; its bulbs are lit
// by palette, tools/sprites.py), its posts, and the lit chevron put over it (view2.c marks_draw runs them as drawWorld does)
SPECS.push(['dash', 76, 31, 36, 60, { k: 'dash', part: 'base' }, 0]);
SPECS.push(['dashpost', 48, 29, 24, 29, { k: 'dash', part: 'post' }, 0]);   // (its posts apart: the board's cells keep to one palette)
SPECS.push(['dashchev', 5, 8, 0, 0, { k: 'dash', part: 'chev' }, 0]);
// MR. MIDNIGHT's (stage 4's boss): his juggling balls (drawShot: p m x), where each comes down (the target's blink and
// bob: frame bits 2 and 3), the balls he juggles and their glow in the wind-up, the wind-up's "!" (drawMidnight), and
// the battery that floats down on its parachute in every boss fight (drawShot 'cell', its two blinks)
for (const c of ['p', 'm', 'x']) SPECS.push([`ball${c}`, 10, 10, 5, 5, { k: 'ball', t: 1, c, lx: null }, 0]);
for (const on of [0, 1]) for (const bob of [0, 1]) SPECS.push([`bmark${on}${bob}`, 20, 16, 10, 0, { k: 'ball', t: -1, c: 'p', lx: 10, ly: 15 }, on * 4 + bob * 8]);
for (const c of ['p', 'm', 'x']) SPECS.push([`jball${c}`, 8, 8, 4, 4, { k: 'jball', c }, 0]);
for (const c of ['l', 'm']) SPECS.push([`jglow${c}`, 12, 12, 6, 6, { k: 'jglow', c }, 0]);
for (const k of [0, 1]) SPECS.push([`jwind${k}`, 16, 16, 8, 8, { k: 'jwind', on: k }, 0]);
for (const k of [0, 1]) SPECS.push([`cell${k}`, 16, 28, 8, 24, { k: 'cell' }, k * 8]);
// KING CUCKOO's (stage 8's boss) moving parts, each drawn alone by drawCuckoo (page.js GhostOff leaves out the rest; the
// house with its door and dial: tools/dump-boss.js). [x, y]: drawCuckoo's (x, y) in the canvas. The pendulum's rod by a
// piece of it 16 px long through the middle, at 33 angles (-0.96 .. 0.96: bossv.c puts three along it); its bob (lit
// while it swings, hit; dark on the hour; flashed: the hit one in his flashed palettes); its glow (two 'screen' glows) dithered, the top and bottom left
// quarters (the right ones mirrored); a weight (cap and pine cone) and the chain above it; a dancer; the minute and
// the hour hands at 32 angles each (the dial's middle at 16, 16); the crown's twinkle; the "LIGHT IT!" arrow and words
const ck = (part, B, extra) => Object.assign({ k: 'clock', part, B: Object.assign({ st: 'swing', t: 0, hp: 10, max: 10, hit: 0, dead: 0, pa: 0 }, B) }, extra || {});
for (let j = 0; j <= 32; j++) SPECS.push([`ckrod${j}`, 16, 16, 0, 0, ck('rod', { pa: -0.96 + j * 0.06 }, { rod: 25 }), 0]);
for (const [nm, B, fl] of [['l', {}, 0], ['lh', { hit: 4 }, 0], ['d', { st: 'chime', t: 30 }, 0]])
  SPECS.push([`ckbob${nm}`, 20, 20, 10, 10 - 102, ck('bob', B, { fl }), 0]);
SPECS.push(['ckglowt', 26, 26, 26, 26 - 102, ck('glow', {}, { dither: 1 }), 0]);
SPECS.push(['ckglowb', 26, 26, 26, -102, ck('glow', {}, { dither: 1 }), 0]);
SPECS.push(['ckwt', 32, 32, 16 + 15, 8 - 70, ck('weights', {}), 0]);   // (the left one at its middle, wy = y + 70, at (16, 8); its chain from 8 rows over its cap: above that the house has it, dump-boss.js)
SPECS.push(['ckdancer', 8, 8, 19, -43, ck('dancers', {}), 0]);
for (let i = 0; i < 32; i++) SPECS.push([`ckmh${i}`, 32, 32, 16, 16 - 31, ck('mhand', {}), i / 32 * Math.PI * 2 * 12]);
for (let i = 0; i < 32; i++) SPECS.push([`ckhh${i}`, 32, 32, 16, 16 - 31, ck('hhand', {}), i / 32 * Math.PI * 2 * 70]);
SPECS.push(['cktwinkle', 4, 4, 1, 32, ck('twinkle', {}), 0]);
SPECS.push(['ckarrow', 18, 15, 0, 0, { k: 'ckarrow', part: 'arrow' }, 8]);
SPECS.push(['cklight', 72, 10, 0, 0, { k: 'ckarrow', part: 'words' }, 8]);
(async () => {
  const P = await open();
  const r = await P.pg.evaluate((SPECS) => {
    const G = BBX.game, S0 = G.S, inv = {};
    const CKPARTS = ['ring', 'weights', 'rod', 'glow', 'bob', 'house', 'twinkle', 'dancers', 'door', 'dial', 'mhand', 'hhand'];
    for (const k in BB.PAL) { const h = BB.PAL[k]; inv[parseInt(h.slice(1, 7), 16)] = k; }
    const out = {};
    for (const [nm, w, h, x, y, b0, f] of SPECS) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      const b = Object.assign({}, b0, { x, y });
      // (ember: drawShot's tail test is (frame + vx · 100) & 3 < 2; f is chosen with vx's part taken off)
      const fr = b.k === 'ember' ? ((f - ((b.vx * 100) | 0)) & 3) : f;
      G.S = { cam: { x: 0, y: 0 }, frame: fr, gm: 'normal' };
      const o = BB.D.use(g);
      try {
        if (b.k === 'cp') {
          G.drawCP(g, x, y, !!b.done);
          // the plate (x - 21 .. x + 23, y - 30 .. y - 20) apart from the rest
          const P = g.getImageData(x - 21, y - 30, 44, 11);
          if (b.part === 'flag') g.clearRect(x - 21, y - 30, 44, 11);
          else { g.clearRect(0, 0, w, h); g.putImageData(P, x - 21, y - 30); }
        } else if (b.k === 'lamp') {   // (drawWorld: the gap's warning lamp, its glow left out)
          const R = window.GhostR, disc = window.GhostDisc, on = (fr % 32) / 32 < 0.5, lx = x - 1;
          R(g, lx, y - 22, 2, 22, '9'); disc(g, lx + 1, y - 24, 3, '1'); disc(g, lx + 1, y - 24, 2, on ? 'p' : 'r'); if (on) R(g, lx + 1, y - 25, 1, 1, '7');
        } else if (b.k === 'sign') {   // (drawWorld: a sign at a fork)
          const R = window.GhostR;
          R(g, x, y - 34, 2, 34, '8'); R(g, x - 12, y - 46, 26, 14, '1'); R(g, x - 11, y - 45, 24, 12, 'm');
          BB.D.text('↑', x - 8, y - 43, '1', { sh: false }); BB.D.text('↓', x + 4, y - 43, '1', { sh: false });
        } else if (b.k === 'dash') {   // (drawWorld: the BIG JUMP sign, as game.js draws it with nothing lit)
          const R = window.GhostR, disc = window.GhostDisc;
          if (b.part === 'post') { R(g, x - 22, y - 29, 2, 29, '9'); R(g, x + 21, y - 29, 2, 29, '9'); R(g, x - 22, y - 29, 1, 29, '8'); R(g, x + 21, y - 29, 1, 29, '8'); }
          else if (b.part === 'chev') for (let d = 0; d < 4; d++) { R(g, d, d, 2, 1, 'l'); R(g, d, 7 - d, 2, 1, 'l'); }
          else {
            R(g, x - 22, y - 30, 2, 30, '9'); R(g, x + 21, y - 30, 2, 30, '9'); R(g, x - 22, y - 30, 1, 30, '8'); R(g, x + 21, y - 30, 1, 30, '8');
            R(g, x - 36, y - 60, 73, 31, '1'); R(g, x - 35, y - 59, 71, 29, 'n'); R(g, x - 33, y - 57, 67, 25, '1'); R(g, x - 35, y - 59, 71, 1, 'l');
            for (let i = 0; i < 14; i++) { R(g, x - 34 + i * 5, y - 59, 2, 1, 'm'); R(g, x - 34 + i * 5, y - 31, 2, 1, 'm'); }
            BB.D.text('BIG JUMP', x - 32, y - 55, 'm', { sh: false });
            for (let k = 0; k < 3; k++) { const ax = x - 28 + k * 7; for (let d = 0; d < 4; d++) { R(g, ax + d, y - 45 + d, 2, 1, 'o'); R(g, ax + d, y - 38 - d, 2, 1, 'o'); } }
            BB.D.text('+', x - 4, y - 45, 'D', { sh: false }); disc(g, x + 14, y - 41, 6, '1'); disc(g, x + 14, y - 41, 5, 'q'); disc(g, x + 13, y - 42, 4, 'p'); BB.D.text('A', x + 11, y - 45, '7', { sh: false });
          }
        } else if (b.k === 'jball') {   // (drawMidnight: a juggled ball)
          const disc = window.GhostDisc, R = window.GhostR; disc(g, x, y, 3, '1'); disc(g, x, y, 2, b.c); R(g, x - 1, y - 1, 1, 1, '7');
        } else if (b.k === 'jglow') { window.GhostDisc(g, x, y, 5, b.c);
        } else if (b.k === 'jwind') {   // (drawMidnight: the wind-up's ball over his hand, "!")
          const disc = window.GhostDisc, R = window.GhostR; disc(g, x, y, 7, '1'); disc(g, x, y, 6, b.on ? 'q' : 'p'); R(g, x - 1, y - 4, 3, 5, '7'); R(g, x - 1, y + 2, 3, 2, '7');
        } else if (b.crackT != null) {   // only the cracks: drawShot's first lines, with the glow left out
          const k = Math.min(1, b.crackT / 30); g.fillStyle = BB.PAL['1'];
          for (let i = -6; i <= 6; i++) if (Math.abs(i) < 6 * k) g.fillRect(x + i, y - 1 + (i & 1), 1, 1);
          g.fillRect(x - 2, y - 3, 1, 2); g.fillRect(x + 3, y - 2, 1, 1);
        } else if (b.k === 'clock') {   // (one part of drawCuckoo, the rest left out)
          const B = Object.assign({}, b.B, { sx: x, sy: y }), off = {}; for (const p of CKPARTS) if (p !== b.part) off[p] = 1;
          G.S.cam = { x: 0, y: 0 };
          if (b.rod != null) {   // (the rod's middle: drawn with the pivot where its point 25 px on falls mid-canvas)
            const s = Math.sin(B.pa), c = Math.cos(B.pa); B.sx = 8 - Math.round(25 * s); B.sy = 8 - 52 - Math.round(25 * c);
          }
          if (b.dither) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
          window.GhostOff = off;
          try { G.drawCuckoo(g, Math.round(B.sx), Math.round(B.sy), B, b.fl || 0); } finally { window.GhostOff = null; }
          if (b.chain) { const d = g.getImageData(0, 0, w, h); g.clearRect(0, 0, w, h); g.putImageData(d, 0, 0); g.clearRect(0, 0, x - 16, h); g.clearRect(x - 13, 0, w, h); }
          if (b.dither) {   // (the glow, added over black: a pixel's share of the brightest, by a 4 × 4 ordered dither, in the nearest colour)
            const d = g.getImageData(0, 0, w, h), D = d.data, BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], L = parseInt(BB.PAL['l'].slice(1, 3), 16);
            for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
              const p = (yy * w + xx) * 4, m = Math.max(D[p], D[p + 1], D[p + 2]), a = Math.min(1, m / L);
              // (dithered against the quarter's place in the whole glow: the bottom one starts at the middle row)
              if (a * 16 > BY[((yy & 3) << 2) | (xx & 3)] + 0.5 && a > 0.06) { const k = 255 / Math.max(1, m); D[p] = Math.min(255, D[p] * k | 0); D[p + 1] = Math.min(255, D[p + 1] * k | 0); D[p + 2] = Math.min(255, D[p + 2] * k | 0); D[p + 3] = 255; }
              else D[p + 3] = 0;
            }
            g.putImageData(d, 0, 0);
          }
        } else if (b.k === 'ckarrow') {   // (drawBoss: the arrow at the bob while it can be lit, "LIGHT IT!" under it)
          const big = document.createElement('canvas'); big.width = 320; big.height = 240; const g2 = big.getContext('2d'); g2.imageSmoothingEnabled = false;
          const B = { k: 'clock', st: 'swing', t: 0, hp: 10, max: 10, hit: 0, dead: 0, pa: 0, sx: 160, sy: 40, cyc: 0 };
          G.S = { cam: { x: 0, y: 0 }, frame: 8, gm: 'normal', boss: B, mode: 'play' };
          const off = {}; for (const p of CKPARTS) off[p] = 1; window.GhostOff = off;
          const o2 = BB.D.use(g2); try { G.drawBoss(g2); } finally { BB.D.use(o2); window.GhostOff = null; }
          const bb = G.clockBob(B), tx = Math.round(bb.x) - 13, ty = Math.round(bb.y);
          if (b.part === 'arrow') g.drawImage(big, tx - 16, ty - 7, 18, 15, 0, 0, 18, 15);
          else g.drawImage(big, tx - 12 - 36, ty + 12, 72, 10, 0, 0, 72, 10);
        } else G.drawShot(g, b);
      } finally { BB.D.use(o); G.S = S0; }
      // (a pixel the glow has brightened: the palette colour nearest to it)
      const near = (r, gg, bb) => { let best = '?', bd = 1e9; for (const k in BB.PAL) { const v = parseInt(BB.PAL[k].slice(1, 7), 16), e = ((v >> 16) - r) ** 2 + (((v >> 8) & 255) - gg) ** 2 + ((v & 255) - bb) ** 2; if (e < bd) { bd = e; best = k; } } return best; };
      const [y0, hh] = b.crop || [0, h], d = g.getImageData(0, y0, w, hh).data, rows = [];
      for (let yy = 0; yy < hh; yy++) { let s = ''; for (let xx = 0; xx < w; xx++) { const p = (yy * w + xx) * 4; s += d[p + 3] < 250 ? '.' : (inv[(d[p] << 16) | (d[p + 1] << 8) | d[p + 2]] || near(d[p], d[p + 1], d[p + 2])); } rows.push(s); }
      out[nm] = rows;
    }
    return out;
  }, SPECS);
  let bad = 0; for (const k in r) if (r[k].join('').includes('?')) { console.log('off-palette pixels in', k); bad++; }
  fs.writeFileSync(path.join(OUT, 'shots.json'), JSON.stringify(r));
  console.log('shots', Object.keys(r).length, bad ? `(${bad} with off-palette pixels)` : '');
  await P.close();
})();
