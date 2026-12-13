/* BITBOX boot logo — the maker's logo every BITBOX game shows on its screen as it starts, with the sound logo under it
   (こあ2 2026-12-13「移植盤と含めた各ゲーム、bitboxロゴとサウンドロゴを起動時につけてください」; the old arcade boards' maker
   logo before the title). One logo for every game, yoko and tate, and the console versions do the same moves in their own
   dots (famicom / megadrive / neogeo mochi). claude/bitbox-spec.md §1 (起動ロゴ).
   The marks' dots are bitbox/js/bootart.js (tools/bitbox-bootlogo.js, from the mark of tools/bitbox-logo.py), the tune is
   bitbox/js/bootsnd.js. Frame by frame (60 Hz):
     0–11     the tube warms up: a bright line opens out of the middle and fades
     12–40    the cube falls from the top (a falling whistle), faster and faster, with a short trail
     40–47    it lands: squashed, a puff of dust, the screen jolts a dot (kick + thump)
     44–62    the cream pill grows out of it to the right, overshoots and settles (a swoosh)
     64–88    B i T B O X pop up one by one, each flashing white as it lands (a climbing pluck)
     84–92    the i's pink dot drops in; a twinkle where it lands (bell)
     96       "BIT-BOX!": the whole mark flashes, a band of light sweeps over it, stars twinkle round it (the chord)
     150–166  it fades out in four steps, then the game's title (its own tune) comes up.
   Any button, a tap or a click skips it (after the first few frames), so it never stands in the way. The hall shows it
   once per game per visit, when the camera arrives at the screen (app.js). */
(function () {
'use strict';
const END = 166;
const ART = () => window.BB_BOOTART && window.BB_BOOTART.L;
const RGB = () => BB.RGB;
// the colours of the band of light, and of the white flash
const LIT = { D: '7', '1': '3', m: 'l', l: '7', p: 's', q: 't', y: 'x', z: 'y', '7': '7', a: '7' };
let CV = null;
function canvases() {
  if (CV) return CV;
  const A = ART(); if (!A) return null;
  const mk = (p, map) => {
    const w = p.rows[0].length, h = p.rows.length, c = BB.cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let ch = p.rows[y][x]; if (ch === '.') continue;
      if (map) ch = typeof map === 'string' ? map : (map[ch] || ch);
      const rgb = RGB()[ch]; if (!rgb) continue; const o = (y * w + x) * 4;
      im.data[o] = rgb[0]; im.data[o + 1] = rgb[1]; im.data[o + 2] = rgb[2]; im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0); return { c, x: p.x, y: p.y, w, h };
  };
  const set = map => ({ pill: mk(A.pill, map), letters: A.letters.map(l => mk(l, map)), dot: mk(A.dot, map), cube: mk(A.cube, map) });
  CV = { n: set(null), lit: set(LIT), white: set('7'), dark: set('3'), W: A.w, H: A.h };
  // the pill as it grows: its left end and middle are cut from the whole pill, its right end is the pill's own right cap
  CV.cap = Math.ceil(A.h / 2) + 2;
  return CV;
}
// the stars that twinkle round the mark at the end, as offsets from its top-left corner (and when each lights)
const STARS = [[-14, 6, 100], [204, 12, 106], [186, -10, 113], [6, 58, 118], [120, -12, 124], [-6, 34, 131], [212, 44, 109]];
const STAR = ['..7..', '..7..', '77777', '..7..', '..7..'], STAR2 = ['.7.', '777', '.7.'];

function make(w, h, o) {
  o = o || {};
  const B = { t: 0, running: false, done: false, w, h, warm: o.warm !== false };
  B.go = function () {
    if (B.running || B.done) return;
    B.running = true;
    if (window.Chip && window.BB_BOOTSND && Chip.bank) {
      try { Chip.songs.bblogo = Chip.compileSong(BB_BOOTSND.song, Chip.bank); Chip.play('bblogo'); } catch (e) { console.warn('boot jingle', e); }
    }
  };
  // one 60 Hz step; false once it is over (skip: a button was pressed this step)
  B.step = function (skip) {
    if (!B.running) return true;
    if (skip && B.t >= 6) { B.done = true; if (window.Chip && Chip.cur === 'bblogo') Chip.stop(); return false; }
    B.t++;
    if (B.t >= END) { B.done = true; return false; }
    return true;
  };
  B.draw = function (g) { draw(g, B); };
  return B;
}

const ease = {
  in2: x => x * x,
  outBack: x => { const c = 1.9; x -= 1; return 1 + (c + 1) * x * x * x + c * x * x; },
  out3: x => 1 - Math.pow(1 - x, 3),
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

function draw(g, B) {
  const W = B.w, H = B.h, t = B.t;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const V = canvases();
  if (!V || !B.running) { g.restore(); return; }
  // the tube warming up: a line of light opens out of the middle and fades into the black
  if (B.warm && t < 12) {
    const a = 1 - t / 12, lw = Math.min(W, W * (t + 1) / 4), lh = t < 4 ? 1 : 1 + (t - 4) * (H / 16);
    g.globalAlpha = a; g.fillStyle = t < 4 ? '#ffffff' : '#c3c8ff';
    g.fillRect(Math.round(W / 2 - lw / 2), Math.round(H / 2 - lh / 2), Math.round(lw), Math.max(1, Math.round(lh)));
    g.globalAlpha = 1;
  }
  // where the mark stands: in the middle (a tate screen: a little above, where the eye rests)
  const X0 = Math.round(W / 2 - V.W / 2), Y0 = Math.round(H * (H > W ? 0.44 : 0.5) - V.H / 2);
  let jx = 0, jy = 0;
  if (t >= 40 && t < 44) jy = [2, -1, 1, 0][t - 40];   // the jolt of the landing
  const ox = X0 + jx, oy = Y0 + jy;
  const fade = t >= 150 ? Math.min(4, 1 + ((t - 150) >> 2)) : 0;   // 1..4: a quarter darker a step
  const flash = t >= 96 && t < 99;
  const S = flash ? V.lit : V.n;   // (the flash: every colour a step lighter, the letters still read)
  const put = (p, dx, dy, sx, sy) => {
    sx = sx || 1; sy = sy || 1;
    if (sx === 1 && sy === 1) g.drawImage(p.c, ox + p.x + (dx || 0), oy + p.y + (dy || 0));
    else {   // scaled about the part's foot (a squash) — whole dots only
      const w = Math.round(p.w * sx), h = Math.round(p.h * sy);
      g.drawImage(p.c, Math.round(ox + p.x + p.w / 2 - w / 2 + (dx || 0)), Math.round(oy + p.y + p.h - h + (dy || 0)), w, h);
    }
  };
  // ---- the pill (behind everything): grows out of the cube to the right from t 44
  if (t >= 44) {
    const k = clamp((t - 44) / 18, 0, 1), cube = V.n.cube;
    const w0 = cube.x + cube.w + 10, full = V.n.pill.w;
    const want = t >= 62 ? full : Math.round(w0 + (full - w0) * ease.outBack(k));
    const sy = t < 48 ? [0.5, 0.75, 1.12, 1.04][t - 44] : 1;
    drawPill(g, S.pill, ox, oy, Math.max(w0, want), sy);
  }
  // ---- the letters: one every 4 frames from t 64, each jumps up 5 dots and drops in, flashing white for its first 2 frames
  for (let i = 0; i < S.letters.length; i++) {
    const t0 = 64 + i * 4; if (t < t0) continue;
    const u = t - t0, lift = u < 6 ? [3, 5, 5, 3, 1, 0][u] : 0;
    const L = u < 2 && !flash ? V.white.letters[i] : S.letters[i];
    put(L, 0, -lift);
  }
  // ---- the dot of the i: falls from above (t 84–92), bounces once
  if (t >= 84) {
    const u = t - 84, d = S.dot;
    let dy = 0; if (u < 8) dy = -Math.round(40 * (1 - ease.in2(u / 8))); else if (u < 13) dy = -[0, 2, 3, 2, 0][u - 8];
    put(u >= 8 && u < 10 ? V.white.dot : d, 0, dy);
    if (u >= 8 && u < 20) star(g, ox + d.x + (d.w >> 1), oy + d.y - 3, u - 8);
  }
  // ---- the cube: falls from the top (t 12–40) with a trail, lands squashed (40–47)
  if (t >= 12) {
    const c = S.cube, k = clamp((t - 12) / 28, 0, 1);
    const fall = t < 40 ? -Math.round((oy + c.y + c.h + 4) * (1 - ease.in2(k))) : 0;
    if (t < 40) for (let j = 1; j <= 2; j++) {   // the trail: where it was a frame and two before, in shadow
      const kk = clamp((t - j * 1.5 - 12) / 28, 0, 1), f2 = -Math.round((oy + c.y + c.h + 4) * (1 - ease.in2(kk)));
      if (f2 - fall < -3) { g.globalAlpha = j === 1 ? 0.45 : 0.22; put(V.dark.cube, 0, f2); g.globalAlpha = 1; }
    }
    const sq = t >= 40 && t < 48 ? [[1.25, 0.72], [1.18, 0.8], [0.92, 1.1], [0.95, 1.06], [1.04, 0.96], [1.02, 0.98], [1, 1], [1, 1]][t - 40] : [1, 1];
    put(c, 0, fall, sq[0], sq[1]);
    if (t >= 40 && t < 52) dust(g, ox + c.x + c.w / 2, oy + c.y + c.h, t - 40);
  }
  // ---- the band of light (t 99–121): a slanted stripe sweeps over the mark from left to right
  if (t >= 99 && t < 122) {
    const k = (t - 99) / 22, bx = -30 + k * (V.W + 70);
    g.save(); g.beginPath();
    g.moveTo(ox + bx, oy - 4); g.lineTo(ox + bx + 16, oy - 4); g.lineTo(ox + bx + 16 - 22, oy + V.H + 4); g.lineTo(ox + bx - 22, oy + V.H + 4); g.closePath(); g.clip();
    drawPill(g, V.lit.pill, ox, oy, V.n.pill.w, 1);
    V.lit.letters.forEach(L => g.drawImage(L.c, ox + L.x, oy + L.y));
    g.drawImage(V.lit.dot.c, ox + V.lit.dot.x, oy + V.lit.dot.y); g.drawImage(V.lit.cube.c, ox + V.lit.cube.x, oy + V.lit.cube.y);
    g.restore();
  }
  // ---- stars twinkling round it (t 100–150)
  for (const [sx, sy, s0] of STARS) if (t >= s0 && t < s0 + 26) star(g, ox + sx, oy + sy, t - s0, true);
  // ---- fading out
  if (fade) { g.fillStyle = 'rgba(0,0,0,' + (fade / 4) + ')'; g.fillRect(0, 0, W, H); }
  g.restore();
}
// the pill at width w: its left part cut from the whole pill and its right cap put on at the end (sy: squashed about the middle)
function drawPill(g, p, ox, oy, w, sy) {
  const cap = CV.cap, x = ox + p.x, h = p.h;
  const hh = Math.round(h * sy), y = Math.round(oy + p.y + h / 2 - hh / 2);
  if (w >= p.w) { g.drawImage(p.c, 0, 0, p.w, h, x, y, p.w, hh); return; }
  const left = Math.max(0, w - cap);
  if (left > 0) g.drawImage(p.c, 0, 0, left, h, x, y, left, hh);
  g.drawImage(p.c, p.w - cap, 0, cap, h, x + left, y, cap, hh);
}
// a four-pointed twinkle at (x, y), u frames into its life: grows, flashes, shrinks (12 frames; slow: twice as long)
function star(g, x, y, u, slow) {
  const n = slow ? u >> 1 : u; if (n >= 12) return;
  const rows = n < 2 || n >= 9 ? ['7'] : n < 4 || n >= 7 ? STAR2 : STAR;
  const col = n === 4 || n === 5 ? '#ffffff' : n < 4 ? '#fff27a' : '#c3c8ff';
  g.fillStyle = col;
  const h = rows.length, w = rows[0].length;
  for (let r = 0; r < h; r++) for (let q = 0; q < w; q++) if (rows[r][q] !== '.') g.fillRect(Math.round(x - (w >> 1) + q), Math.round(y - (h >> 1) + r), 1, 1);
}
// the puff of dust when the cube lands: cream dots flying out low to each side, slowing and falling
function dust(g, x, y, u) {
  const P = [[-1.6, -1.1], [-1.1, -1.7], [-2.2, -0.5], [1.6, -1.1], [1.1, -1.7], [2.2, -0.5]];
  g.fillStyle = u < 6 ? '#f9f6e8' : '#9aa0b5';
  for (const [vx, vy] of P) {
    const px = x + vx * u * 3.2 * (1 - u / 30), py = y + vy * u * 2 + 0.25 * u * u;
    const s = u < 5 ? 2 : 1;
    g.fillRect(Math.round(px), Math.round(py) - 2, s, s);
  }
}

window.BBBoot = { make, END };
// the jingle's instruments join whichever game's bank is in (Chip.defineBank is called for every game switched in)
if (window.Chip && window.BB_BOOTSND) {
  const def = Chip.defineBank;
  Chip.defineBank = function (insts, hw) {
    const have = new Set(insts.map(i => i.name));
    return def.call(this, insts.concat(BB_BOOTSND.insts.filter(i => !have.has(i.name))), hw);
  };
}
})();
