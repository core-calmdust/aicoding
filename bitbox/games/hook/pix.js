/* HOOK & LADDER — the painter. claude/bitbox-hook-spec.md §6 (こあ2 2026-12-18「背景の絵、グラフィックの絵をメタスラレベルまで
   書き込んで」).
   The tower, the street, the truck and the people are painted dot by dot into little pictures once (a Uint32 surface,
   put into a canvas in one go) and stamped every frame: one drawImage instead of the hundreds of fills a picture of this
   much detail would take. Like SNOWBALL FRONT (bitbox-snow-spec.md §3) the materials have their own ramps of colour
   (light → dark: brick, sandstone, steel, glass, a lamp-lit room ...) outside the 45-colour palette; what burns and glows
   (flames, the halo of a fire, the lamps, the water) stays in the palette's colours so the screen's glow picks it up.
   HookPix.surf(w, h)            a surface: px / rect / hline / vline / line / ell / tone / dith / outline / canvas
   HookPix.c(ramp, i) / pal(ch)  a colour (Uint32, little-endian ABGR)
   HookPix.sprite(name, rows, legend)   a hand-placed sprite (one char a dot, '.' clear), drawn with HookPix.spr
   HookPix.spr(name, x, y, o)    stamp a sprite (o.flip, o.tint: { X, Y, Z } palette letters for the person's clothes)
   HookPix.flame(x, y, w, h, t, seed, k)   flames standing on a line (y = their foot); the frames are painted once per size
   HookPix.noise(x, y, s) / fbm  value noise for the painting */
(function () {
'use strict';

/* ---------------- colours ---------------- */
const u32 = (r, g, b, a) => ((((a == null ? 255 : a) & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;
const hex = h => u32(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
const RAMPS = {
  brick: ['#e0907a', '#c26b55', '#a04f40', '#7e3a32', '#5e2a28', '#3e1b1e', '#26111a'],
  brickB: ['#cf8a6a', '#ad6a4e', '#8a4e3a', '#6a3a2e', '#4c2924', '#311a1c'],   // the other kiln's bricks, browner
  mortar: ['#a69486', '#857266', '#65544e', '#47393a', '#2e2428'],
  stone: ['#f4e8c8', '#dccaa0', '#bba77a', '#968058', '#6e5a3e', '#4a3b2a', '#2c2219'],
  steel: ['#eef3fa', '#c6cfde', '#9aa5bb', '#717c96', '#4f5770', '#343a50', '#20233a'],
  alu: ['#f6f8fb', '#d6dde8', '#adb7c8', '#838ea4', '#5d6680', '#3c425a'],
  glass: ['#d8f0ff', '#97cdf2', '#5f9fd6', '#3d71b0', '#2a4e86', '#1c335e', '#12203e', '#0b1328'],
  night: ['#4a4a78', '#38365e', '#29274a', '#1d1b38', '#141228', '#0c0a1a'],   // a dark room seen through the glass
  lamp: ['#fff6cc', '#ffe39a', '#ffc964', '#f0a446', '#c97a32', '#91512a', '#5c3020'],   // a room lit by a lamp
  plaster: ['#d48a8a', '#b26a74', '#8f4e62', '#6e3a52', '#4f2842', '#341a32'],   // the hotel's stucco
  gold: ['#fff4b8', '#ffd86a', '#e8ac34', '#b97a1e', '#7e4c14', '#4a2a0e'],
  concrete: ['#c9ccd2', '#a7abb5', '#868b98', '#676c7b', '#4b4f5f', '#323545', '#202230'],
  tile: ['#f2efe0', '#d8d3bc', '#b9b296', '#958d70', '#6c654e', '#463f30'],   // the store's glazed tiles
  green: ['#a8e0a0', '#6cb87a', '#3f8c5a', '#276642', '#17462e', '#0c2a1c'],
  red: ['#ffb0a0', '#ff6a5a', '#e0343a', '#b01e32', '#7c1428', '#4c0c1c'],
  wood: ['#e8b47a', '#c48a52', '#9c6436', '#744624', '#4e2e18', '#2e1a0e'],
  cloth: ['#ffe6c8', '#f2c08e', '#d8925e', '#a86638', '#704020'],
  blue: ['#bfe2ff', '#7ab4f2', '#4a82d6', '#2e58a8', '#1e3a78', '#122450'],
  violet: ['#e2c6ff', '#b48ae8', '#8a5ec6', '#62409c', '#422a70', '#2a1a4a'],
  teal: ['#b8f6ec', '#6cd8c8', '#38aaa0', '#227a7a', '#145252', '#0a3034'],
  skin: ['#fff0dc', '#ffd2ac', '#f2ad84', '#d08462', '#9c5a44', '#643628'],
  hair: ['#ffb070', '#f07a34', '#c4501e', '#8e3414', '#5a1e0c'],   // Ruby's
  dark: ['#9a9cb8', '#6e7090', '#4c4c6c', '#33314e', '#211f38', '#14122a', '#0a0818'],
  coat: ['#ffe9b0', '#f0c870', '#d2a04a', '#a87632', '#764e20', '#4a2e12'],   // the turnout coat
  rubber: ['#7a7a8a', '#565666', '#3a3a48', '#26262f', '#16161c'],
  asph: ['#5a5a6e', '#46465a', '#363648', '#28283a', '#1c1c2c', '#121220'],
  leaf: ['#c8f070', '#86cc4c', '#4e9a38', '#2c6a2a', '#16421c'],
  smoke: ['#8a8098', '#6a627c', '#4e4862', '#38334a', '#262236', '#181424'],
};
const RC = {}; for (const k in RAMPS) RC[k] = RAMPS[k].map(hex);
const c = (r, i) => { const a = RC[r]; return a[i < 0 ? 0 : i >= a.length ? a.length - 1 : i | 0]; };
const PC = {}; for (const k in BB.PAL) PC[k] = hex(BB.PAL[k]);
const pal = ch => PC[ch];
const css = v => 'rgb(' + (v & 255) + ',' + ((v >> 8) & 255) + ',' + ((v >> 16) & 255) + ')';   // a colour for fillStyle
const INK = hex('#0c0814');
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const bay = (x, y) => BAYER[((y & 3) << 2) | (x & 3)];

/* ---------------- noise ---------------- */
const hsh = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul((s | 0) + 1, 2246822519)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = t => t * t * (3 - 2 * t);
// value noise; px / py: the period in cells (0 = none), so a texture can wrap
function noise(x, y, s, px, py) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0);
  const X = i => px ? ((i % px) + px) % px : i, Y = i => py ? ((i % py) + py) % py : i;
  const a = hsh(X(x0), Y(y0), s), b = hsh(X(x0 + 1), Y(y0), s), cc = hsh(X(x0), Y(y0 + 1), s), d = hsh(X(x0 + 1), Y(y0 + 1), s);
  return a + (b - a) * fx + (cc - a) * fy + (a - b - cc + d) * fx * fy;
}
function fbm(x, y, s, oct, px, py) { let v = 0, a = 0.5, n = 0, f = 1; for (let i = 0; i < (oct || 3); i++) { v += a * noise(x * f, y * f, s + i * 17, px ? px * f : 0, py ? py * f : 0); n += a; a *= 0.5; f *= 2; } return v / n; }

/* ---------------- a surface ---------------- */
function surf(w, h) {
  const d = new Uint32Array(w * h);
  const S = {
    w, h, d,
    px(x, y, col) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h || !col) return; d[y * w + x] = col; },
    get(x, y) { x |= 0; y |= 0; return x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]; },
    rect(x, y, rw, rh, col) { x = Math.round(x); y = Math.round(y); const x1 = Math.min(w, x + Math.round(rw)), y1 = Math.min(h, y + Math.round(rh)); for (let yy = Math.max(0, y); yy < y1; yy++) d.fill(col, yy * w + Math.max(0, x), yy * w + Math.max(x1, Math.max(0, x))); return S; },
    hline(x, y, n, col) { return S.rect(x, y, n, 1, col); },
    vline(x, y, n, col) { return S.rect(x, y, 1, n, col); },
    clear(x, y, rw, rh) { return S.rect(x, y, rw, rh, 0); },
    line(x0, y0, x1, y1, col, wd) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; wd = wd || 1; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / (n || 1), y = y0 + (y1 - y0) * i / (n || 1); S.rect(Math.round(x - (wd - 1) / 2), Math.round(y - (wd - 1) / 2), wd, wd, col); } return S; },
    ell(cx, cy, rx, ry, col) { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) S.px(x, y, typeof col === 'function' ? col(x, y, dx, dy) : col); } return S; },
    // fill with a ramp, the tone (0 light .. n-1 dark, fractional) from fn(x, y), ordered-dithered between two steps
    tone(x0, y0, rw, rh, ramp, fn) { for (let y = y0; y < y0 + rh; y++) for (let x = x0; x < x0 + rw; x++) { const v = fn(x, y); if (v == null) continue; S.px(x, y, c(ramp, Math.floor(v + bay(x, y)))); } return S; },
    // darken / lighten what is there by mixing toward a colour (k 0..1), dithered in quarters
    tint(x0, y0, rw, rh, col, fn) { const tr = col & 255, tg = (col >> 8) & 255, tb = (col >> 16) & 255; for (let y = Math.max(0, y0); y < Math.min(h, y0 + rh); y++) for (let x = Math.max(0, x0); x < Math.min(w, x0 + rw); x++) { const i = y * w + x, v = d[i]; if (!v) continue; let k = fn(x, y); if (k <= 0) continue; k = Math.min(1, Math.round(k * 4 + bay(x, y) - 0.5) / 4); if (k <= 0) continue; d[i] = u32((v & 255) + (tr - (v & 255)) * k, ((v >> 8) & 255) + (tg - ((v >> 8) & 255)) * k, ((v >> 16) & 255) + (tb - ((v >> 16) & 255)) * k); } return S; },
    // an ink line round everything painted (onto the clear dots next to it)
    outline(col, diag) { const src = d.slice(); col = col || INK; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (src[y * w + x]) continue; const n = (xx, yy) => xx >= 0 && yy >= 0 && xx < w && yy < h && src[yy * w + xx] && src[yy * w + xx] !== col; if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1) || (diag && (n(x - 1, y - 1) || n(x + 1, y - 1) || n(x - 1, y + 1) || n(x + 1, y + 1)))) d[y * w + x] = col; } return S; },
    blit(o, x, y, flip) { for (let yy = 0; yy < o.h; yy++) for (let xx = 0; xx < o.w; xx++) { const v = o.d[yy * o.w + (flip ? o.w - 1 - xx : xx)]; if (v) S.px(x + xx, y + yy, v); } return S; },
    canvas(cv) { cv = cv || BB.cv(w, h); const g = cv.getContext('2d'), im = g.createImageData(w, h); new Uint32Array(im.data.buffer).set(d); g.putImageData(im, 0, 0); return cv; },
  };
  return S;
}

/* ---------------- sprites ---------------- */
// A sprite is drawn as rows of letters ('.' clear), one letter a material; mats: letter → [ramp, base step] (or a
// colour). Every material is shaded from the light (upper left): the dots along its upper-left edge one step lighter,
// along its lower-right edge one step darker (two in a big area), the way a pixel artist pillow-shades a small sprite;
// '0' is the ink line. The person's clothes: 'X' 'Y' 'Z' (shirt, trousers, hair) come from o.tint (three palette
// letters, each turned into a ramp). hi: [[x, y, colour]] dots put on top (eye glints, the shine on a helmet).
const SPRITES = {}, SCV = new Map();
function sprite(name, rows, mats, hi) {
  const w = rows[0].length, h = rows.length, off = new Int8Array(w * h), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? '.' : rows[y][x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = at(x, y); if (ch === '.' || ch === '0') continue;
    const m = mats[ch]; if (!m || typeof m === 'number') continue;
    const lit = at(x, y - 1) !== ch || at(x - 1, y) !== ch, sh = at(x, y + 1) !== ch || at(x + 1, y) !== ch;
    const deep = sh && (at(x, y + 1) === '0' || at(x + 1, y) === '0') && at(x - 1, y) === ch && at(x, y - 1) === ch && at(x - 2, y) === ch;
    off[y * w + x] = (lit && !sh ? -1 : 0) + (sh && !lit ? 1 : 0) + (deep ? 1 : 0);
  }
  SPRITES[name] = { rows, mats, hi: hi || [], w, h, off };
}
const TINTRAMP = {};
function tintRamp(ch) {   // a palette colour → a 4-step ramp around it (light, it, shade, deep)
  if (TINTRAMP[ch]) return TINTRAMP[ch];
  const [r, g, b] = BB.RGB[ch], mix = (k, t) => u32(r + (t[0] - r) * k, g + (t[1] - g) * k, b + (t[2] - b) * k);
  return (TINTRAMP[ch] = [mix(0.38, [255, 250, 235]), u32(r, g, b), mix(0.4, [24, 12, 40]), mix(0.68, [16, 8, 30])]);
}
function sprCanvas(name, flip, tint) {
  const key = name + (flip ? '<' : '>') + (tint ? (tint.X || '') + (tint.Y || '') + (tint.Z || '') : '');
  let cv = SCV.get(key); if (cv) return cv;
  const s = SPRITES[name], S = surf(s.w, s.h);
  const TR = { X: tintRamp((tint && tint.X) || 'h'), Y: tintRamp((tint && tint.Y) || 'i'), Z: tintRamp((tint && tint.Z) || 'e') };
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const ch = s.rows[y][x]; if (ch === '.') continue;
    let col;
    if (ch === '0') col = INK;
    else if (TR[ch]) { const r = TR[ch]; col = r[Math.max(0, Math.min(3, 1 + s.off[y * s.w + x]))]; }
    else { const m = s.mats[ch]; if (m == null) continue; col = typeof m === 'number' ? m : c(m[0], m[1] + s.off[y * s.w + x]); }
    S.d[y * s.w + (flip ? s.w - 1 - x : x)] = col;
  }
  for (const [x, y, col] of s.hi) S.d[y * s.w + (flip ? s.w - 1 - x : x)] = col;
  cv = S.canvas(); SCV.set(key, cv); return cv;
}
function spr(name, x, y, o) {
  if (!SPRITES[name]) return BB.D.spr(name, x, y, o);
  o = o || {}; const cv = sprCanvas(name, o.flip, o.tint), g = BB.D.g;
  if (o.a != null && o.a < 1) g.globalAlpha = o.a;
  if (o.rot) { g.save(); g.translate(Math.round(x) + cv.width / 2, Math.round(y) + cv.height / 2); g.rotate(o.rot); g.drawImage(cv, -cv.width / 2, -cv.height / 2); g.restore(); }
  else if (o.s && o.s !== 1) g.drawImage(cv, Math.round(x), Math.round(y), cv.width * o.s, cv.height * o.s);
  else g.drawImage(cv, Math.round(x), Math.round(y));
  g.globalAlpha = 1;
}

/* ---------------- flames ---------------- */
// Painted frames of fire for one size (w × h): tongues that lick up from a hot white-gold root through gold, orange and
// red to a dark crimson rim, torn into licks and loose wisps at the top by rising turbulence. The turbulence scrolls up
// one whole period over the frames, so the frames loop. Two variants (different tongues) per size; the windows pick by seed.
const FN = 12, FLAMES = new Map();
const FCOL = ['7', 'l', 'm', 'n', 'o', 'q', 'r'].map(pal);
function flameSheet(w, h, v) {
  const key = w + 'x' + h + 'v' + v; let sh = FLAMES.get(key); if (sh) return sh;
  const cv = BB.cv(w * FN, h), g = cv.getContext('2d'), im = g.createImageData(w * FN, h), D32 = new Uint32Array(im.data.buffer);
  const sd = v * 101 + 7, nt = Math.max(2, Math.round(w / 7));   // tongues across
  const T = []; for (let i = 0; i < nt; i++) { const mid = 1 - Math.abs((i + 0.5) / nt - 0.5) * 2; T.push({ x: (i + 0.5 + (hsh(i, v, 3) - 0.5) * 0.5) / nt * w, hw: w / nt * (0.75 + hsh(i, v, 4) * 0.4), a: (0.45 + 0.55 * mid) * (0.7 + hsh(i, v, 5) * 0.3), ph: hsh(i, v, 9) * 6.28, sp: 1 + (i + v) % 2, wp: hsh(i, v, 13) }); }
  const F = new Float32Array(w * h);
  for (let f = 0; f < FN; f++) {
    const th = f / FN * 6.2832; F.fill(0);
    const put = (x, y, I) => { if (x < 0 || x >= w || y < 0 || y >= h) return; const i = y * w + x; F[i] = Math.max(F[i], I) + Math.min(F[i], I) * 0.25; };
    for (const t of T) {
      const Ht = h * t.a * (0.8 + 0.2 * Math.sin(th * t.sp + t.ph));
      for (let y = h - 1; y >= 0; y--) {
        const s = (h - 1 - y) / Math.max(1, Ht); if (s > 1) break;
        const sway = Math.sin(th * t.sp + t.ph + s * 3.2) * s * s * t.hw * 0.9, cx = t.x + sway;
        const hw = t.hw * Math.pow(1 - s, 0.75) * (s < 0.12 ? 1 + (0.12 - s) * 2 : 1) + 0.6;
        for (let x = Math.floor(cx - hw - 1); x <= Math.ceil(cx + hw + 1); x++) { const e = 1 - Math.abs(x + 0.5 - cx) / hw; if (e > 0) put(x, y, Math.pow(e, 0.85) * (1 - s * 0.55)); }
      }
      // a lick torn off the tip, rising and shrinking (loops with the frames)
      const q = (f / FN + t.wp) % 1, wy = h - 1 - Ht * (0.8 + q * 0.55), wr = t.hw * 0.55 * (1 - q);
      if (wr > 0.6) for (let y = Math.floor(wy - wr * 1.6); y <= Math.ceil(wy + wr * 1.6); y++) for (let x = Math.floor(t.x - wr); x <= Math.ceil(t.x + wr); x++) { const dx = (x + 0.5 - t.x - Math.sin(th + t.ph) * 1.5) / wr, dy = (y + 0.5 - wy) / (wr * 1.6), d2 = dx * dx + dy * dy; if (d2 < 1) put(x, y, (1 - d2) * 0.55 * (1 - q * 0.6)); }
    }
    for (let y = 0; y < h; y++) {
      const up = (h - 1 - y) / Math.max(1, h - 1);
      for (let x = 0; x < w; x++) {
        let I = F[y * w + x]; if (I <= 0) continue;
        I += (noise(x / 2.5, y / 2.5 + f / FN * 4, sd, 0, 4) - 0.5) * 0.15;
        const q = I + (bay(x, y) - 0.5) * 0.08;
        if (q < 0.06) continue;
        const k = q > 0.95 && up < 0.3 && h >= 8 ? 0 : q > 0.8 ? 1 : q > 0.64 ? 2 : q > 0.47 ? 3 : q > 0.31 ? 4 : q > 0.17 ? 5 : 6;
        D32[y * w * FN + f * w + x] = FCOL[k];
      }
    }
  }
  g.putImageData(im, 0, 0);
  sh = { cv, w, h }; FLAMES.set(key, sh); return sh;
}
// height steps: exact to 6, then ~12% apart (a flame between two is the taller one drawn a little shorter)
const hStep = hh => hh <= 6 ? hh : Math.round(6 * Math.pow(1.12, Math.ceil(Math.log(hh / 6) / Math.log(1.12))));
function flame(x, y, w, h, t, seed, k) {
  w = Math.max(2, Math.round(w)); const hh = Math.round(h * (k == null ? 1 : k)); if (hh < 2) return;
  const hb = hStep(hh), sh = flameSheet(w, hb, (seed | 0) & 1), f = (((t / 3) | 0) + (seed | 0) * 5) % FN;
  BB.D.g.drawImage(sh.cv, f * w, 0, w, hb, Math.round(x), Math.round(y) - hh, w, hh);
}
// paint the sizes a stage will use before it starts (the stage card), so no frame waits for one
function warmFlames(list) { for (const [w, h] of list) for (let v = 0; v < 2; v++) flameSheet(w, hStep(h), v); }

window.HookPix = { u32, hex, css, RAMPS, c, pal, INK, bay, noise, fbm, hsh, surf, sprite, spr, sprCanvas, flame, flameSheet, warmFlames, tintRamp };
})();
