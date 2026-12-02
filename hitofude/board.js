/* HitoBoard — the drawing board of ひとふでライン: one canvas, the figure, the pen, and every effect.
   HitoBoard.create(canvas, opts) → board
     opts: { theme, mini (rules-tour boards), sound (HitoSound), haptics, onMove(st, ev), onDone(st), onDead(st), onStart(st) }
     board.load(P [, st]) · board.undo() · board.reset() · board.hint(h) · board.setTheme(t) · board.resize() · board.state
   Input: press near a point to start there; drag — the ink follows the line nearest the finger and fills it as the finger
   moves; the line is drawn when the finger reaches the next point (snap). Dragging back over the last line rewinds it.
   Each pointer sample (coalesced events too) is processed at once; fast strokes are cut into short steps so no point is
   skipped. The canvas is redrawn only while something moves (pen, animation) — idle costs nothing. */
(function () {
'use strict';
const HE = window.HitofudeEngine;
const now = () => performance.now();
const ease = { out3: x => 1 - Math.pow(1 - x, 3), inOut: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, outBack: x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); } };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---------------------------------------------------------- the ink's colour themes (2026-12-02 ユーザー「派手に色が変わる」「ステージによってテーマが変わる」)
// Every stage has a colour theme (PALETTES, 10 of them, given by the stage's number so that two stages in a row never share one);
// (2026-12-02 ユーザー「色が変わる＝部分の色が変わるじゃなくて、書いたラインの色が全体的に徐々に変わっていくイメージです」)
// the whole stroke is always ONE colour, and that colour glides through the theme's 4 colours as the figure fills (progress =
// lines drawn ÷ all lines): every line already drawn turns together. A change of progress eases over 300 ms (through the journey's
// own colours, so never a muddy mix); reaching the next colour of the theme the whole line flashes, with a ring and a chime. Colours as OKLCH stops [lightness, chroma, hue]; chroma is lowered where sRGB can't show
// it. On the light boards every line also gets a darker edge of its own colour (visible even for lemon on white: tools/test.js
// checks the edge at ≥3:1); on the night board the colours are lifted to stay bright.
const PALETTES = [
  { k: 'mint',     s: [[.82, .13, 165], [.72, .13, 238], [.72, .17, 355], [.90, .17, 100]] },
  { k: 'ocean',    s: [[.80, .11, 225], [.62, .18, 262], [.58, .20, 300], [.63, .24, 340]] },
  { k: 'sunset',   s: [[.77, .17, 62], [.66, .19, 28], [.58, .22, 356], [.87, .16, 92]] },
  { k: 'forest',   s: [[.72, .19, 142], [.74, .15, 88], [.60, .11, 195], [.89, .20, 125]] },
  { k: 'candy',    s: [[.74, .17, 350], [.68, .15, 300], [.82, .12, 195], [.83, .12, 58]] },
  { k: 'berry',    s: [[.58, .21, 12], [.50, .18, 332], [.60, .18, 296], [.78, .12, 355]] },
  { k: 'aurora',   s: [[.80, .17, 155], [.80, .12, 200], [.56, .18, 276], [.66, .24, 336]] },
  { k: 'citrus',   s: [[.91, .17, 105], [.74, .21, 150], [.72, .19, 58], [.60, .22, 12]] },
  { k: 'tropical', s: [[.76, .13, 190], [.76, .19, 145], [.88, .17, 95], [.66, .24, 355]] },
  { k: 'twilight', s: [[.70, .13, 270], [.56, .19, 306], [.68, .17, 10], [.80, .16, 70]] },
];
const PAL_OF_THEME = { leaf: 3, sakura: 4, ocean: 1, sumi: 9, citrus: 7, night: 6 };
// stage g (0-based over all levels): consecutive numbers step 3 or 4 through the 10 themes — never the same twice in a row
const palOfStage = g => (g * 3 + Math.floor(g / 10)) % PALETTES.length;
const palOfDaily = (date, tier) => { let h = 7; for (const ch of String(date)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return (h + { e: 0, m: 3, h: 7 }[tier]) % PALETTES.length; };
function oklch2rgb(L, Cc, h) {
  const hr = h * Math.PI / 180;
  for (let c = Cc; c >= 0; c -= .004) {   // keep inside sRGB: lower the chroma until it fits
    const a = c * Math.cos(hr), b = c * Math.sin(hr);
    const l_ = L + .3963377774 * a + .2158037573 * b, m_ = L - .1055613458 * a - .0638541728 * b, s_ = L - .0894841775 * a - 1.291485548 * b;
    const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
    const lin = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
    if (lin.every(v => v >= -.0005 && v <= 1.0005) || c <= 0) return lin.map(v => { v = clamp(v, 0, 1); return 255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055); });
  }
}
// 65 samples along the theme (lut[0] nothing drawn yet … lut[64] the finished figure). The 4 colours stand at progress 0, ⅓, ⅔
// and 1; between two of them the colour glides in OKLCH (lightness, chroma and the shorter way round the hue: never through grey),
// eased so that each colour of the theme is seen for a while. dark: the night board (lightness lifted to ≥ .64)
const ZONES = 3;   // the stretches between the 4 colours; reaching the end of one is a turn (a flash, a ring and a chime)
const palOf = (theme, pal) => PALETTES[pal != null && pal >= 0 ? pal % PALETTES.length : (PAL_OF_THEME[theme] || 0)];
function oklchAt(a, b, g, dark) {
  let L = a[0] + (b[0] - a[0]) * g, C = a[1] + (b[1] - a[1]) * g, dh = ((b[2] - a[2] + 540) % 360) - 180, h = a[2] + dh * g;
  if (dark) L = Math.max(L, .64);   // the night board: the deep colours lifted just enough to glow, the vivid ones kept as they are
  return [L, C, h];
}
function journey(theme, pal, dk) {
  const S = palOf(theme, pal).s, dark = dk != null ? dk : (THEMES[theme] || {}).dark, out = [];
  for (let i = 0; i <= 64; i++) {
    const x = i / 64 * ZONES, z = Math.min(ZONES - 1, Math.floor(x)), f = x - z, g = f * f * (3 - 2 * f);
    out.push(oklch2rgb(...oklchAt(S[z], S[z + 1], g, dark)));
  }
  return out;
}
// the 4 colours of the theme as shown on this board (the swatch, the tests)
const stops = (theme, pal, dk) => { const dark = dk != null ? dk : (THEMES[theme] || {}).dark; return palOf(theme, pal).s.map(c => oklch2rgb(...oklchAt(c, c, 0, dark))); };
// the clear: the line runs once round the theme (last colour → first → second → third → last), 65 samples
function loop(theme, pal, dk) {
  const S = palOf(theme, pal).s, dark = dk != null ? dk : (THEMES[theme] || {}).dark, R = [S[3], S[0], S[1], S[2], S[3]], out = [];
  for (let i = 0; i <= 64; i++) { const x = i / 64 * 4, z = Math.min(3, Math.floor(x)), f = x - z; out.push(oklch2rgb(...oklchAt(R[z], R[z + 1], f * f * (3 - 2 * f), dark))); }
  return out;
}
// the darker edge drawn under a line on the light boards (the same hue, lightness lowered)
function edgeOf(c) {
  const lin = c.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
  const k = .55; return lin.map(v => { v *= k; return 255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055); }).map((v, i) => v * .55 + [16, 28, 24][i] * .45);
}
// which colour of the theme the line has reached (0 at the start; 1, 2 at ⅓, ⅔; 3 when finished)
const zoneOf = p => Math.floor(clamp(p, 0, 1) * ZONES + 1e-9);
const lutAt = (lut, p) => { const x = clamp(p, 0, 1) * 64, i = Math.min(63, Math.floor(x)); return mix(lut[i], lut[i + 1], x - i); };

// the variant rules' marks (変わり種): neutral badges (white on the light boards, dark on the night board) with a dark glyph, so they
// read on every colour theme; the key is gold, the warp pairs violet and teal (each pair one colour)
const VXC = { key: [224, 161, 0], warp: [[139, 92, 246], [20, 184, 166]], lock: [96, 104, 120] };
// themes: page colours live in CSS; these are the board's
const THEMES = {
  leaf:   { bg: '#ffffff', line: '#e2e6e3', node: '#2fbf63', ink0: '#3bcf6e', ink1: '#0f9448', glow: '#2fbf63', pot1: '#ff7a59', pot2: '#4a7dff', arrow: '#b5bdb7', dark: false },
  sakura: { bg: '#fff7f8', line: '#f1e1e5', node: '#ef7396', ink0: '#f58aa8', ink1: '#c9346a', glow: '#ef7396', pot1: '#1fa39b', pot2: '#5560e0', arrow: '#d6bcc3', dark: false },
  ocean:  { bg: '#f5f8ff', line: '#dfe6f3', node: '#3a7bd5', ink0: '#4f93ec', ink1: '#1c3f9e', glow: '#3a7bd5', pot1: '#ff7a59', pot2: '#9b5cf0', arrow: '#b5c0d6', dark: false },
  sumi:   { bg: '#f4eee2', line: '#e0d5c2', node: '#3b3431', ink0: '#4a413c', ink1: '#0d0b0a', glow: '#c8432b', pot1: '#d24a2c', pot2: '#2f5fa8', arrow: '#b9ab94', dark: false },
  citrus: { bg: '#fffcf3', line: '#eee6d0', node: '#f39a1e', ink0: '#f08c0a', ink1: '#e8481f', glow: '#f39a1e', pot1: '#2e74ff', pot2: '#1f9e5a', arrow: '#d3c7a8', dark: false },
  night:  { bg: '#11141d', line: '#2a3040', node: '#62f0c4', ink0: '#5ff2c6', ink1: '#7c9dff', glow: '#62f0c4', pot1: '#ff6fae', pot2: '#ffb547', arrow: '#4a5268', dark: true },
};
// the boards' scenes (2026-12-02 ユーザー「もっとネオンっぽい感じがいい」「ステージで変化する形式にしたい」): every board is a dark glass
// panel where the lines glow like neon tubes; the scene (its deep colour, the unlit tubes, the points) changes as the game goes on —
// the app picks it from the stage (sceneOf). THEMES above stay for the still pictures and the pages (light or dark paper).
const SCENES = {
  leaf:   { bg: '#0a1712', line: '#2c4a3c', node: '#5ef2a0', ink0: '#5ef2a0', ink1: '#2fd27a', glow: '#5ef2a0', pot1: '#ff7a8a', pot2: '#7aa2ff', arrow: '#5f8a76', dark: true },
  ocean:  { bg: '#08111f', line: '#29405f', node: '#5cc8ff', ink0: '#5cc8ff', ink1: '#7c9dff', glow: '#5cc8ff', pot1: '#ff8a5c', pot2: '#c07cff', arrow: '#58739c', dark: true },
  sakura: { bg: '#180c17', line: '#4a2c45', node: '#ff8fc0', ink0: '#ff8fc0', ink1: '#d86bff', glow: '#ff8fc0', pot1: '#3ee0c8', pot2: '#8f9bff', arrow: '#8a5c80', dark: true },
  citrus: { bg: '#150d05', line: '#4a3619', node: '#ffc04a', ink0: '#ffc04a', ink1: '#ff7a3a', glow: '#ffc04a', pot1: '#4aa8ff', pot2: '#46e08a', arrow: '#8a7244', dark: true },
  night:  { bg: '#0b0d1c', line: '#30365a', node: '#62f0c4', ink0: '#5ff2c6', ink1: '#7c9dff', glow: '#62f0c4', pot1: '#ff6fae', pot2: '#ffb547', arrow: '#5a6290', dark: true },
  sumi:   { bg: '#100f0e', line: '#3c3632', node: '#f2e6d0', ink0: '#f2e6d0', ink1: '#ff6b4a', glow: '#ff8a6a', pot1: '#ff6b4a', pot2: '#6aa8ff', arrow: '#746a62', dark: true },
};
const SCENE_KEYS = Object.keys(SCENES);
// the scene of a stage (g: 0-based over all levels): the same for ten stages in a row, then the next one, so the board's look turns
// a few times in every LEVEL, never at random
const sceneOf = g => SCENE_KEYS[Math.floor(Math.max(0, g) / 10) % SCENE_KEYS.length];

// ---------------------------------------------------------- the art (2026-12-02 ユーザー「エフェクトやゲーム画面を極めて美しく、まるで一級品の芸術作品のような美しさまで…ただし負荷は重くしない」)
// Small pictures made once and stamped with drawImage (no gradient or blur is built per point per frame): the glaze on a bead (light
// from the upper left, a darker rim lower right), the bead's soft shadow on the paper, and a four-pointed glint for the clear.
let SPR = null;
function sprites() {
  if (SPR) return SPR;
  const mk = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n / 2); return c; };
  SPR = {
    glaze: mk(96, (g, r) => { g.translate(r, r); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip();
      let gr = g.createRadialGradient(-r * .25, -r * .3, r * .3, 0, 0, r * 1.02); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.62, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r);
      gr = g.createRadialGradient(-r * .36, -r * .42, 0, -r * .36, -r * .42, r * .66); gr.addColorStop(0, 'rgba(255,255,255,.8)'); gr.addColorStop(.35, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r);
      g.beginPath(); g.arc(0, 0, r * .9, Math.PI * .15, Math.PI * .85); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = r * .09; g.lineCap = 'round'; g.stroke(); }),
    shadow: mk(64, (g, r) => { const gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, 'rgba(24,34,44,.28)'); gr.addColorStop(.45, 'rgba(24,34,44,.12)'); gr.addColorStop(1, 'rgba(24,34,44,0)'); g.fillStyle = gr; g.fillRect(0, 0, 2 * r, 2 * r); }),
    star: mk(64, (g, r) => { g.translate(r, r); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r * .55); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * .55, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, R = i % 2 ? r * .12 : r * .98; g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.closePath(); g.fill(); }),
  };
  return SPR;
}
// ---------------------------------------------------------- the looks (試作 2026-12-03 ユーザー「丸やラインのベクター感を減らす（ブラー
// かかってたりとか）」): A soft glow · B ink and brush · C felt and embroidery. Chosen with opts.look or ?look=a|b|c (none: the look
// of today). Textures are small canvases made once and used as patterns; every blur is drawn into a cached layer (never per frame).
let LTX = null;
function lookTex() {
  if (LTX) return LTX;
  const mk = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); return c; };
  let s = 1234567; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  LTX = {
    // paper grain: fine speckles and a few fibres (multiplied on the light boards, a faint light on the dark)
    grain: mk(160, (g, n) => { for (let i = 0; i < 2600; i++) { const a = rnd() * .09; g.fillStyle = `rgba(60,50,40,${a})`; g.fillRect(rnd() * n, rnd() * n, 1 + rnd() * 1.4, 1 + rnd() * 1.4); }
      g.lineWidth = .6; for (let i = 0; i < 60; i++) { const x = rnd() * n, y = rnd() * n, a = rnd() * 6.3, l = 4 + rnd() * 10; g.strokeStyle = `rgba(80,70,60,${.05 + rnd() * .06})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }),
    // dry brush: gaps in the ink (taken out of it), stretched speckles
    dry: mk(96, (g, n) => { for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(0,0,0,${.25 + rnd() * .6})`; const w = .6 + rnd() * 2.6, h = .5 + rnd() * .9; g.fillRect(rnd() * n, rnd() * n, w, h); } }),
    // felt: short soft fibres in every direction
    felt: mk(128, (g, n) => { g.lineCap = 'round'; for (let i = 0; i < 1400; i++) { const x = rnd() * n, y = rnd() * n, a = rnd() * 6.3, l = 1.5 + rnd() * 4, lt = rnd() < .5; g.strokeStyle = lt ? `rgba(255,255,255,${.04 + rnd() * .07})` : `rgba(0,0,0,${.05 + rnd() * .08})`; g.lineWidth = .5 + rnd() * .7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }),
    // a soft ball's light (A): a broad, soft highlight and a gentle darker rim, no hard edge
    soft: mk(96, (g, n) => { const r = n / 2; g.translate(r, r); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip();
      let gr = g.createRadialGradient(0, 0, r * .2, 0, 0, r); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.7, 'rgba(0,0,0,.04)'); gr.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r);
      gr = g.createRadialGradient(-r * .28, -r * .32, 0, -r * .28, -r * .32, r * .8); gr.addColorStop(0, 'rgba(255,255,255,.7)'); gr.addColorStop(.45, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r);
      gr = g.createRadialGradient(0, 0, 0, 0, 0, r * .55); gr.addColorStop(0, 'rgba(255,255,255,.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r); }),
    // a soft glow (A): white light, falling off smoothly (tinted by drawing it over the colour with 'lighter' / alpha)
    halo: mk(96, (g, n) => { const r = n / 2, gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(.7, 'rgba(255,255,255,.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, n, n); }),
  };
  return LTX;
}
// a tinted copy of a white sprite (cached by colour)
const tintCache = new Map();
function tinted(img, col) {
  const k = img.width + '|' + col.map(v => v | 0).join(','); let c = tintCache.get(k); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = img.width; const g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = rgb(col); g.fillRect(0, 0, c.width, c.height);
  if (tintCache.size > 40) tintCache.clear(); tintCache.set(k, c); return c;
}
// the yarn (C): the colour twisted — diagonal light and shadow strands and a little fuzz, as a pattern (cached by colour)
const yarnCache = new Map();
function yarnPat(ctx, col) {
  const k = col.map(v => v | 0).join(','); let p = yarnCache.get(k); if (p) return p;
  const n = 12, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
  g.fillStyle = rgb(col); g.fillRect(0, 0, n, n);
  const lt = mix(col, [255, 255, 255], .32), dk = mix(col, edgeOf(col), .55);
  for (let o = -n; o < 2 * n; o += 6) { g.strokeStyle = rgb(lt, .75); g.lineWidth = 1.8; g.beginPath(); g.moveTo(o, 0); g.lineTo(o + n, n); g.stroke(); g.strokeStyle = rgb(dk, .55); g.lineWidth = 1.1; g.beginPath(); g.moveTo(o + 3.2, 0); g.lineTo(o + 3.2 + n, n); g.stroke(); }
  p = ctx.createPattern(c, 'repeat'); if (yarnCache.size > 24) yarnCache.clear(); yarnCache.set(k, p); return p;
}
// smooth noise along a line (B: the brush's wobble), seeded per line
const wob = (x, s) => Math.sin(x * 1.7 + s) * .5 + Math.sin(x * 3.3 + s * 2.3) * .3 + Math.sin(x * 7.1 + s * .7) * .2;
const RMQ = { matches: false };   // effects follow the game's own settings, never the OS reduced-motion flag (claude/game-conventions.md)

function create(cv, opts = {}) {
  const ctx0 = cv.getContext('2d', { desynchronized: true, alpha: true }) || cv.getContext('2d');
  let ctx = ctx0;
  // (試作) the look, and paper boards (the light THEMES) for comparing the looks on a light board
  const LOOK = String(opts.look || (typeof location !== 'undefined' && (location.search.match(/[?&]look=(a|b|c|g1|g2)\b/) || [])[1]) || '').toLowerCase();
  const SC = opts.paper ? THEMES : SCENES;
  let tName = SC[opts.theme] ? opts.theme : 'leaf', T = SC[tName], C = {}, LV = opts.pal == null ? -1 : opts.pal, LUT = null, LOOP = null;
  const setColors = () => { C = {}; for (const k in T) if (typeof T[k] === 'string') C[k] = hex2rgb(T[k]); LUT = journey(tName, LV, true); LOOP = loop(tName, LV, true); styleKey = '';
    // the points take the stage's first colour (a little deeper on the light boards, so they stay clear on white)
    if (LV >= 0) { C.node = T.dark ? LUT[0] : mix(LUT[0], edgeOf(LUT[0]), .4); C.glow = C.node; } };
  const progCol = p => lutAt(LUT, p);
  // the colour of the whole line: the shown progress eases to the real one (lines drawn ÷ all lines) over 300 ms
  let inkP = 0, inkA = null, styleKey = '', S0 = null;
  // progress = passes drawn ÷ all passes (a mirror move draws two)
  const drawn = () => P && st ? P.total - HE.remaining(st) : 0;
  const target = () => P && st ? drawn() / Math.max(1, P.total) : 0;
  function inkTo(snap) { const p1 = target(); if (snap) { inkP = p1; inkA = null; return; } const p0 = shownP(now()); if (Math.abs(p1 - p0) < 1e-6) return; inkA = { t0: now(), p0, p1, dur: clamp(220 + Math.abs(p1 - p0) * 400, 220, 380) }; }
  function shownP(t) { if (!inkA) return inkP; const a = clamp((t - inkA.t0) / inkA.dur, 0, 1); inkP = inkA.p0 + (inkA.p1 - inkA.p0) * ease.out3(a); if (a >= 1) inkA = null; return inkP; }
  // every stroke style of a line colour, made once per colour (the whole line shares one set, so a frame builds at most one)
  const HALO = [[5.2, .02], [4.3, .025], [3.5, .03], [2.8, .04], [2.2, .05], [1.7, .07]];   // the line's halos: width (× the tube), light
  /* 高画質モード (2026-12-03 ユーザー「PC版はもっと滑らかなブラー感」「スマホもオプションで高画質モード…ON/OFF」; on by default on a PC,
     off on a phone, a switch in the settings): the same light in fourteen finer steps along a smooth fall-off (no band to see even on
     a big PC board, where each of the six steps is several pixels wide), finer steps round a lit point, and a sharper, wider bloom.
     Steps (half-width d in tubes): the light holds .235 to d .85, then falls as e^(-1.5·(d-.85)) and fades out by d 3. */
  const steps = (n, d0, d1, top, k) => { const I = d => d <= d0 ? top : d >= d1 ? 0 : top * Math.exp(-k * (d - d0)) * (1 - ((d - d0) / (d1 - d0)) ** 3), r = [];
    for (let i = n - 1; i >= 0; i--) { const a = d0 + (d1 - d0) * i / n, b = d0 + (d1 - d0) * (i + 1) / n; r.push([b * 2, I(a) - I(b)]); } return r; };
  const HALO_Q = steps(14, .85, 3, .235, 1.5), hq = () => !!(opts.hq && opts.hq());
  const styleOf = c => { const wh = mix(c, [255, 255, 255], .55); return { col: c, ink: rgb(c), sh: rgb(edgeOf(c), .2), rim: rgb(c, .1), rimW: rgb(c, .18), glow: rgb(c, .26), glow2: rgb(c, .09), hl: rgb(wh, .5), spec: 'rgba(255,255,255,.62)', edge: rgb(edgeOf(c)), core: rgb(mix(c, [255, 255, 255], .72)), neon: rgb(c, .13), neon2: rgb(c, .065), neon3: rgb(c, .04), halo: HALO.map(h => rgb(c, h[1])), haloQ: HALO_Q.map(h => rgb(c, +h[1].toFixed(4))) }; };
  setColors();
  let P = null, st = null;
  let BB = [0, 0, 1, 1];   // the figure's box on screen (the clear's glint runs across it)
  let W = 0, Hh = 0, dpr = 1, sc = 1, ox = 0, oy = 0, unit = 40, LW = 6, NR = 6, SNAP = 22, START_R = 28;
  let geo = [];            // per edge: lanes[] of { pts: [[x,y]…], cum: [], len }
  let lanes = [];          // per edge: per pass: { p, from, col, anim } (displayed fill 0..1)
  const fx = [];           // running effects
  let pen = null;          // { id, x, y, px, py (predicted) }
  let pre = null;          // live preview { k, lane, from, t, back }
  let preShow = 0;         // eased preview length
  let raf = 0, lastAct = 0, frameT = [], lat = [], evTS = 0, hintFx = null, deadFx = null, dyeFx = null, cleared = false, frozen = false;
  const nodeFx = [];       // per node: { pop: t0 }
  const hap = ms => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} };

  // ---------------------------------------------------------- layout
  function layout() {
    const r = cv.getBoundingClientRect(); W = r.width; Hh = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(Hh * dpr));
    placeLayers();
    if (!P) { [gEl, iEl, bEl].forEach(c => c && c.getContext('2d').clearRect(0, 0, c.width, c.height)); return; }
    const xs = P.nodes.map(p => p[0]), ys = P.nodes.map(p => p[1]);
    (P.edges).forEach(E => { if (E.q) { const a = P.nodes[E.a], b = P.nodes[E.b]; for (let i = 0; i <= 8; i++) { const t = i / 8, x = (1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * E.q[0] + t * t * b[0], y = (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * E.q[1] + t * t * b[1]; xs.push(x); ys.push(y); } } });
    const mx = Math.min(...xs), Mx = Math.max(...xs), my = Math.min(...ys), My = Math.max(...ys);
    const fw = Math.max(1, Mx - mx), fh = Math.max(1, My - my);
    // the smallest distance between two points, in figure units: sets line widths and snap radii
    let md = Infinity; for (let i = 0; i < P.N; i++) for (let j = i + 1; j < P.N; j++) md = Math.min(md, Math.hypot(P.nodes[i][0] - P.nodes[j][0], P.nodes[i][1] - P.nodes[j][1]));
    const pad = opts.mini ? 22 : clamp(Math.min(W, Hh) * .085, 24, 64);
    // (2026-12-02 ユーザー「上の文字とパズルが時々被る」) opts.topGap(): the height (px) of the label over the board's top (the stage's
    // theme and ★★★ time); the figure keeps clear of it — the top margin is at least that much, and the figure is centred below it
    const pt = Math.max(pad, opts.topGap ? (+opts.topGap() || 0) : 0);
    sc = Math.min((W - pad * 2) / fw, (Hh - pad - pt) / fh);
    if (!isFinite(sc) || sc <= 0) sc = 1;
    // small figures shouldn't fill a phone edge to edge: the gap between the two closest points stays under a third of the board.
    // A big board (PC, 2026-12-02 ユーザー「PCの小さい盤は大きく」) lets a small figure grow much further; the lines, dots and touch
    // radii below grow with it (their upper limits scale with the board), so it does not look thin and stretched.
    const big = !opts.mini && Math.min(W, Hh) >= 440, gapMax = big ? .7 : .36;
    if (md * sc > Math.min(W, Hh) * gapMax) sc = Math.min(W, Hh) * gapMax / md;
    ox = (W - fw * sc) / 2 - mx * sc; oy = pt + (Hh - pad - pt - fh * sc) / 2 - my * sc;
    unit = md * sc;
    const base = Math.min(W, Hh);
    LW = clamp(Math.min(unit * .14, base * .025), opts.mini ? 4 : 5, opts.mini ? 8 : big ? Math.max(12, base * .017) : 12);
    NR = LW * 1.12;
    SNAP = clamp(unit * .36, 13, big ? Math.max(38, base * .055) : 38);
    START_R = clamp(unit * .48, 22, big ? Math.max(46, base * .07) : 46);
    buildGeo();
    const px = P.nodes.map(X); BB = [Math.min(...px.map(q => q[0])), Math.min(...px.map(q => q[1])), Math.max(...px.map(q => q[0])), Math.max(...px.map(q => q[1]))];
  }
  const X = p => [p[0] * sc + ox, p[1] * sc + oy];
  function polyOf(E) {
    const a = X(P.nodes[E.a]), b = X(P.nodes[E.b]);
    if (!E.q) return [a, b];
    const q = X(E.q), out = [], n = 28;
    for (let i = 0; i <= n; i++) { const t = i / n; out.push([(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * q[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * q[1] + t * t * b[1]]); }
    return out;
  }
  function offsetPoly(pts, d) {
    return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
      // ends stay on the point (the lanes meet at the dots)
      const f = pts.length === 2 ? 1 : Math.min(1, Math.min(i, pts.length - 1 - i) / 3 + .35); return [p[0] + nx * d * f, p[1] + ny * d * f]; });
  }
  function laneGeo(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, len: cum[cum.length - 1] || 1 }; }
  let geoV = 0;
  function buildGeo() {
    geoV++;
    geo = P.edges.map(E => {
      const pts = polyOf(E);
      if (E.cnt === 2) {
        const g = LW * .78;
        // a straight double line: the two lanes run parallel and meet at the points
        if (pts.length === 2) { const [a, b] = pts, L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, k = Math.min(L * .18, LW * 3);
          const mk = s => { const out = [a]; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; out.push([a[0] + ux * k + nx * g * s, a[1] + uy * k + ny * g * s]); out.push([b[0] - ux * k + nx * g * s, b[1] - uy * k + ny * g * s]); out.push(b); return out; };
          return { lanes: [laneGeo(mk(1)), laneGeo(mk(-1))], mid: laneGeo(pts) }; }
        return { lanes: [laneGeo(offsetPoly(pts, g)), laneGeo(offsetPoly(pts, -g))], mid: laneGeo(pts) };
      }
      const g = laneGeo(pts); return { lanes: [g], mid: g };
    });
  }

  // ---------------------------------------------------------- geometry helpers
  function project(g, from, E, x, y) {   // closest point on lane g, measured from the end at point `from`
    let best = Infinity, bs = 0; const pts = g.pts;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1;
      const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L2, 0, 1), px = a[0] + dx * t, py = a[1] + dy * t, d = Math.hypot(x - px, y - py);
      if (d < best) { best = d; bs = g.cum[i - 1] + Math.sqrt(L2) * t; }
    }
    const s = from === E.a ? bs : g.len - bs;
    return { d: best, t: s / g.len };
  }
  function pointAt(g, from, E, t) {   // the point at fraction t from `from`
    let s = (from === E.a ? t : 1 - t) * g.len; const c = g.cum, p = g.pts;
    for (let i = 1; i < p.length; i++) if (s <= c[i] || i === p.length - 1) { const f = c[i] - c[i - 1] ? (s - c[i - 1]) / (c[i] - c[i - 1]) : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]; }
    return p[p.length - 1];
  }
  function tracePart(g, from, E, t0, t1) {   // path along the lane from fraction t0 to t1 (measured from `from`)
    const fwd = from === E.a, s0 = (fwd ? t0 : 1 - t1) * g.len, s1 = (fwd ? t1 : 1 - t0) * g.len, p = g.pts, c = g.cum;
    const pt = s => { for (let i = 1; i < p.length; i++) if (s <= c[i] || i === p.length - 1) { const f = c[i] - c[i - 1] ? (s - c[i - 1]) / (c[i] - c[i - 1]) : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]; } return p[p.length - 1]; };
    const out = [pt(s0)]; for (let i = 1; i < p.length - 1; i++) if (c[i] > s0 && c[i] < s1) out.push(p[i]); out.push(pt(s1));
    if (!fwd) out.reverse();
    return out;
  }
  const strokePts = pts => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };

  // ---------------------------------------------------------- colours of the ink
  // the i-th line runs from the colour at i/total to the colour at (i+1)/total (a colour-change ink stays its own colour)
  // a colour-change ink keeps its own colour; every other line is the whole line's colour (the colour the progress is heading to)
  function inkCol(i, ink) {
    if (ink === 1) return C.pot1; if (ink === 2) return C.pot2;
    return progCol(target());
  }
  function setLane(L, i, ink) { L.i = i; L.ink = ink; L.col = inkCol(i, ink); L.S = ink ? styleOf(L.col) : null; }
  // the soft light behind the board, in the colour of the progress (a div under the canvas: CSS fades it, the canvas pays nothing)
  // Two layers take turns: the new colour is painted on the hidden one and the two cross-fade (opacity only — the compositor does it,
  // nothing is repainted while the finger moves; a mask or a colour transition here cost frames on phones)
  let tint = null, tintI = 0, tintKey = '';
  if (!opts.mini && cv.parentElement) { tint = [0, 1].map(() => { const d = document.createElement('div'); d.className = 'hf-tint'; d.setAttribute('aria-hidden', 'true'); cv.parentElement.insertBefore(d, cv); return d; }); }
  // two still layers under the canvas, each repainted only when what it shows changes (the browser stacks them; a frame does not
  // copy them): the guides (grooves, arrows, the points' shadows) and the settled ink. The canvas on top holds only what moves.
  let gEl = null, iEl = null;
  if (cv.parentElement) [gEl, iEl] = [0, 1].map(() => { const c = document.createElement('canvas'); c.className = 'hb-layer'; c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:absolute;pointer-events:none;display:block;margin:0'; cv.parentElement.insertBefore(c, cv); return c; });
  // (desynchronized, like the canvas on top: a repaint draws into the picture shown, it does not first copy all of it)
  [gEl, iEl].forEach(c => c && c.getContext('2d', { desynchronized: true, alpha: true }));
  /* the bloom (2026-12-02 ユーザー「もっとグローな感じのエフェクト」→「2で試して」): a soft blurred light under the settled ink — the
     drawn lines, wide and in the ink's colour, on a small canvas (a quarter of the board's size each way: 1/64 of the ink layer's
     memory at 2× — about 60 KB on a phone), stretched over the board and blurred by the browser (CSS filter), added onto the dark
     glass (screen). Repainted with the ink layer only (a line settles or comes off, the colour moves on), never per frame. */
  let BS = .25, bEl = null, bBlur = '';   // 高画質: half the board's size each way (1/16 of the ink layer: sharper light, still small)
  if (!opts.mini && iEl) { bEl = document.createElement('canvas'); bEl.className = 'hb-layer hb-bloom'; bEl.setAttribute('aria-hidden', 'true'); cv.parentElement.insertBefore(bEl, iEl); }
  function placeLayers() {
    if (!gEl) return;
    if (bEl) { BS = hq() || LOOK === 'a' ? .5 : .25; const bw = Math.max(1, Math.ceil(cv.offsetWidth * BS)), bh = Math.max(1, Math.ceil(cv.offsetHeight * BS));
      bEl.style.cssText = `position:absolute;pointer-events:none;display:block;margin:0;left:${cv.offsetLeft}px;top:${cv.offsetTop}px;width:${cv.offsetWidth}px;height:${cv.offsetHeight}px;mix-blend-mode:screen;opacity:.9`;
      bBlur = ''; if (bEl.width !== bw || bEl.height !== bh) { bEl.width = bw; bEl.height = bh; } }
    const css = `left:${cv.offsetLeft}px;top:${cv.offsetTop}px;width:${cv.offsetWidth}px;height:${cv.offsetHeight}px;border-radius:${getComputedStyle(cv).borderRadius}`;
    [gEl, iEl].forEach(c => { c.style.cssText = 'position:absolute;pointer-events:none;display:block;margin:0;' + css; if (c.width !== cv.width || c.height !== cv.height) { c.width = cv.width; c.height = cv.height; } });
    gKey = iKey = ''; iCol = null;
  }
  function setTint(p, boost) {
    if (!tint || !P) return; const c = progCol(p).map(v => Math.round(v)), a = (T.dark ? .2 : .13) * (st.path.length ? .35 + .65 * p : 0) + (boost || 0);
    const key = c.join();
    if (key !== tintKey) { tintKey = key; tintI ^= 1; tint[tintI].style.background = `radial-gradient(closest-side,${rgb(c)} 0,${rgb(c, .55)} 45%,${rgb(c, 0)} 100%)`; }
    tint[tintI].style.opacity = String(a || (LV >= 0 && !opts.mini ? (T.dark ? .07 : .05) : 0)); tint[tintI ^ 1].style.opacity = '0';
  }

  // ---------------------------------------------------------- load / state
  function load(p, s) {
    P = p; st = s || HE.newState(P); cleared = false;
    if (P.rules && P.rules.warp && !P.wpI) { let n = 0; P.wpI = P.wp.map(() => -1); P.wp.forEach((b, a) => { if (b > a) { P.wpI[a] = P.wpI[b] = n++; } }); } frozen = false; fx.length = 0; hintFx = deadFx = dyeFx = null; pre = null; pen = null;
    lanes = P.edges.map(E => Array.from({ length: E.cnt }, () => ({ p: 0, from: E.a, col: C.ink0, a: null })));
    st.path.forEach((m, i) => { const L = lanes[m.e][m.pass - 1]; L.p = 1; L.from = m.from; setLane(L, i, m.ink); if (m.e2 != null) { const L2 = lanes[m.e2][m.pass2 - 1]; L2.p = 1; L2.from = P.mn[m.from]; setLane(L2, i, m.ink); } });
    inkTo(true);   // a stroke restored (saved game, rules tour): its colour at once, no glide
    for (let i = 0; i < P.N; i++) nodeFx[i] = null;
    setTint(drawn() / P.total);
    layout(); kick();
  }
  function recolor() { if (P) { st.path.forEach((m, i) => { setLane(lanes[m.e][m.pass - 1], i, m.ink); if (m.e2 != null) setLane(lanes[m.e2][m.pass2 - 1], i, m.ink); }); inkTo(true); setTint(drawn() / P.total); } kick(); }
  function setTheme(name) { if (!SC[name]) name = 'leaf'; if (name === tName && C.bg) return; tName = name; T = SC[tName]; setColors(); recolor(); }
  function setPalette(k) { LV = k == null ? -1 : k; setColors(); recolor(); }

  // ---------------------------------------------------------- actions
  function commit(k, fromT) {
    const i = st.path.length, from = st.head;
    const d0 = drawn();
    HE.take(P, st, k); const m = st.path[i], L = lanes[k][m.pass - 1];
    L.from = from; setLane(L, i, m.ink); L.born = now(); L.a = { t0: now(), p0: clamp(fromT || 0, 0, 1), p1: 1, dur: 95 + (1 - (fromT || 0)) * 120, sheen: true };
    L.p = L.a.p0;
    // the mirror: its line is drawn at the same time, from the mirror pen
    if (m.e2 != null) { const L2 = lanes[m.e2][m.pass2 - 1]; L2.from = P.mn[from]; setLane(L2, i, m.ink); L2.born = now(); L2.a = { t0: now(), p0: 0, p1: 1, dur: L.a.dur + 40, sheen: true }; L2.p = 0; }
    inkTo();
    const d1 = drawn();
    arrive(m.to, d1);
    if (m.e2 != null) arrive(HE.other(P.edges[m.e2], P.mn[from]), d1, true);
    if (m.at !== m.to) warpFx(m.to, m.at);
    if (opts.sound) opts.sound.line(d1 - 1, P.total);
    setTint(d1 / P.total);
    // the line reached the next colour of the theme: the whole line flashes, a burst at the pen, a wide ring, a chime
    if (zoneOf(d1 / P.total) > zoneOf(d0 / P.total) && d1 < P.total) zoneFlash(m.at, d1 / P.total);
    hap(9);
    deadFx = null;
    if (opts.onMove) opts.onMove(st, { type: 'line', k });
    if (HE.done(st)) finish();
    else if (!HE.moves(P, st).length) { if (HE.strokesLeft(P, st) > 1 && P.nodes.some((_, v) => HE.canLift(P, st, v))) { if (opts.onMove) opts.onMove(st, { type: 'stroke' }); } else dead(); }
  }
  // ふたふで: the pen lifts and the next stroke starts at v
  function liftTo(v) {
    HE.lift(P, st, v);
    const [x, y] = X(P.nodes[v]);
    fx.push({ k: 'ripple', x, y, t0: now(), dur: 620, col: progCol(target()), r0: NR, r1: NR + LW * 5, w: LW * .6 });
    nodeFx[v] = { t0: now() }; hintFx = null; deadFx = null;
    if (opts.sound) opts.sound.start(); hap([6, 30, 6]);
    if (opts.onMove) opts.onMove(st, { type: 'lift' });
  }
  // a warp: a ring sinks into the point reached and rises from its twin
  function warpFx(a, b) {
    const [x, y] = X(P.nodes[a]), [x2, y2] = X(P.nodes[b]), col = VXC.warp[P.wpI ? P.wpI[a] % 2 : 0];
    fx.push({ k: 'ripple', x, y, t0: now(), dur: 380, col, r0: NR * 3.2, r1: NR * .8, w: LW * .5, inward: true });
    fx.push({ k: 'ripple', x: x2, y: y2, t0: now() + 120, dur: 560, col, r0: NR, r1: NR + LW * 5, w: LW * .6 });
    fx.push({ k: 'flash', x: x2, y: y2, t0: now() + 100, dur: 420, col });
    nodeFx[b] = { t0: now() + 100 };
  }
  function arrive(v, step, quiet) {
    const lm = st.path[st.path.length - 1], col = lm ? (lm.ink ? inkCol(0, lm.ink) : progCol(target())) : C.node, [x, y] = X(P.nodes[v]);
    // the ripples swell a little as the figure fills (and a third ring joins past half way)
    const pr = step / Math.max(1, P.total), k = 1 + .28 * pr;
    fx.push({ k: 'ripple', x, y, t0: now(), dur: 560 + 120 * pr, col, r0: NR, r1: NR + Math.max(unit * .5, LW * 4.2) * k, w: LW * .55 });
    fx.push({ k: 'ripple', x, y, t0: now() + 85, dur: 640 + 140 * pr, col, r0: NR, r1: NR + Math.max(unit * .72, LW * 5.6) * k, w: LW * .3 });
    if (pr > .5) fx.push({ k: 'ripple', x, y, t0: now() + 170, dur: 720, col: mix(col, T.dark ? [255, 255, 255] : col, .3), r0: NR, r1: NR + Math.max(unit * .9, LW * 6.8) * k, w: LW * .2 * (pr - .5) * 2 });
    // a few drops of ink thrown off the point
    const n = RMQ.matches ? 0 : (opts.mini ? 3 : 5) + (pr > .66 && !opts.mini ? 2 : 0), a0 = Math.random() * Math.PI * 2;
    for (let j = 0; j < n; j++) { const a = a0 + j * Math.PI * 2 / n + (Math.random() - .5) * .6, sp = LW * (2.6 + Math.random() * 1.6); fx.push({ k: 'drop', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t0: now(), dur: 300 + Math.random() * 120, r: LW * (.17 + Math.random() * .12), col }); }
    nodeFx[v] = { t0: now() };
  }
  function zoneFlash(v, p) {
    const [x, y] = X(P.nodes[v]), col = progCol(p), z = zoneOf(p);
    fx.push({ k: 'flash', x, y, t0: now(), dur: 520, col });
    if (!RMQ.matches) fx.push({ k: 'pulse', t0: now() + 60, dur: 640 });   // the whole line lights up as it takes the new colour
    fx.push({ k: 'ripple', x, y, t0: now() + 40, dur: 820, col, r0: NR * 1.5, r1: Math.max(unit * 1.6, LW * 11), w: LW * .9 });
    if (opts.sound && opts.sound.shift) opts.sound.shift(z);
    setTint(p, T.dark ? .12 : .08); setTimeout(() => { if (!cleared && P) setTint(drawn() / P.total); }, 420);
    hap([6, 30, 10]);
  }
  function back() {
    const m = HE.undo(P, st); if (!m) return null;
    if (m.lift) {   // ふたふで: the second stroke's start taken back — the pen returns to where the first stroke ended
      const [x, y] = X(P.nodes[st.head]); fx.push({ k: 'ripple', x, y, t0: now(), dur: 420, col: C.glow, r0: NR * 2, r1: NR, w: LW * .4, inward: true });
      hap(5); deadFx = null; if (opts.onMove) opts.onMove(st, { type: 'back' }); return m;
    }
    const L = lanes[m.e][m.pass - 1]; L.a = { t0: now(), p0: L.p, p1: 0, dur: 170 }; L.from = m.from; inkTo();
    if (m.e2 != null) { const L2 = lanes[m.e2][m.pass2 - 1]; L2.a = { t0: now(), p0: L2.p, p1: 0, dur: 170 }; }
    if (opts.sound) opts.sound.back(drawn(), P.total);
    hap(5); deadFx = null; cleared = false; dyeFx = null; setTint(drawn() / P.total);
    const [x, y] = X(P.nodes[m.from]); fx.push({ k: 'ripple', x, y, t0: now(), dur: 360, col: C.line, r0: NR * 1.6, r1: NR, w: LW * .4, inward: true });
    if (opts.onMove) opts.onMove(st, { type: 'back' });
    return m;
  }
  function undo() { if (frozen) return; if (!st.path.length) { if (st.head >= 0) { st.head = -1; st.start = -1; if (opts.onMove) opts.onMove(st, { type: 'unstart' }); } kick(); return; } back(); kick(); }
  function reset(fast) {
    if (frozen && !cleared) return;
    // rewind every line, last first, in a quick cascade
    const n = st.path.length;
    st.path.slice().reverse().forEach((m, j) => { const Ls = [lanes[m.e][m.pass - 1]]; if (m.e2 != null) Ls.push(lanes[m.e2][m.pass2 - 1]); Ls.forEach(L => { L.a = { t0: now() + j * Math.min(45, 380 / Math.max(1, n)), p0: L.p, p1: 0, dur: fast ? 90 : 160 }; }); });
    if (n && opts.sound) opts.sound.back(0, P.total);
    const s = HE.newState(P); st.rem = s.rem; st.path = []; st.head = -1; st.start = -1; st.ink = 0; st.ord = 0; st.key = 0; st.lifts = [];
    cleared = false; frozen = false; deadFx = null; hintFx = null; pre = null; dyeFx = null; inkTo(); setTint(0);
    if (opts.onMove) opts.onMove(st, { type: 'reset' });
    kick();
  }
  function dead() {
    deadFx = { t0: now() };
    if (opts.sound) setTimeout(() => opts.sound.dead(), 120);
    hap([8, 70, 8]);
    if (opts.onDead) opts.onDead(st);
  }
  function finish() {
    cleared = true; frozen = true; pre = null;
    // the clear's chord is an arpeggio (sound.js arpTimes): the whole line steps once round the theme's colours on its notes — each
    // note one step on and a flash of the whole line — and lands on the last colour with the top note; then the figure glows.
    // The chord starts 60 + 90 ms from now (the stroke's notes fade first, sound.js clear)
    const n = st.path.length, AT = (opts.sound && opts.sound.arpTimes ? opts.sound.arpTimes() : [0, .1, .2, .3, .4]).map(x => x * 1000);
    const t0 = now() + 150, top = AT[AT.length - 1], dur = Math.max(top + 120, clamp(n * 34, 420, 900));
    const RM = RMQ.matches;
    if (!RM) fx.push({ k: 'sweep', t0, dur: top + 120 });
    fx.push({ k: 'bloom', t0: t0 + top - 60, dur: 900 });
    dyeFx = { t0, dur: top + 140, steps: AT, col: progCol(1) };
    if (!RM) AT.forEach((ms, i) => { if (i) fx.push({ k: 'pulse', t0: t0 + ms, dur: i === AT.length - 1 ? 520 : 300, soft: i < AT.length - 1 }); });
    // a ripple where the sweep passes each point (at most 16), then a band of light across the figure and a few glints
    const every = Math.max(1, Math.ceil(n / 16));
    if (!RM) st.path.forEach((m, i) => { if (i % every && i !== n - 1) return; const [x, y] = X(P.nodes[m.to]); fx.push({ k: 'ripple', x, y, t0: t0 + top * (i + 1) / n, dur: 520, col: dyeFx.col, r0: NR, r1: NR + LW * 3.4, w: LW * .35 }); });
    if (!RM) {
      fx.push({ k: 'glint', t0: t0 + top + 260, dur: 950 });
      const ids = P.nodes.map((_, i) => i).filter(i => P.deg[i]).sort((a, b) => (P.nodes[a][0] + P.nodes[a][1]) - (P.nodes[b][0] + P.nodes[b][1])), m = Math.min(opts.mini ? 3 : 7, ids.length);
      for (let j = 0; j < m; j++) { const v = ids[Math.round(j * (ids.length - 1) / Math.max(1, m - 1))], [x, y] = X(P.nodes[v]); fx.push({ k: 'spark', x: x + NR * .6, y: y - NR * .6, t0: t0 + top + 300 + j * 95, dur: 620, s: LW * (2.4 + (j % 3) * .5), rot: j * .7 }); }
    }
    setTint(1, T.dark ? .14 : .1); setTimeout(() => { if (cleared) setTint(1, T.dark ? .05 : .04); }, dur + 900);
    if (opts.sound) setTimeout(() => opts.sound.clear(P.total), 60);
    hap([14, 50, 22, 50, 40]);
    const P0 = P; setTimeout(() => { if (opts.onDone && P === P0 && cleared) opts.onDone(st); }, dur + 650);
    kick();
  }
  function startAt(v) {
    HE.startAt(P, st, v);
    const [x, y] = X(P.nodes[v]);
    fx.push({ k: 'ripple', x, y, t0: now(), dur: 520, col: P.pot[v] ? (P.pot[v] === 1 ? C.pot1 : C.pot2) : C.node, r0: NR, r1: NR + LW * 4, w: LW * .5 });
    nodeFx[v] = { t0: now() }; hintFx = hintFx && hintFx.start === v ? null : hintFx;
    if (opts.sound) opts.sound.start(); hap(6);
    if (opts.onStart) opts.onStart(st);
    if (opts.onMove) opts.onMove(st, { type: 'start' });
  }
  // a hint from the engine: { back, start, next: { e, from, to } }
  function showHint(h) {
    if (!h) return;
    for (let i = 0; i < h.back; i++) back();
    if (h.restart) { reset(true); }
    if (st.head < 0 && h.start != null) hintFx = { t0: now(), start: h.start, next: h.next };
    else if (h.next && h.next.lift != null) hintFx = { t0: now(), start: h.next.lift, lift: true };   // ふたふで: start the next stroke here
    else hintFx = { t0: now(), next: h.next };
    if (opts.sound) opts.sound.hint();
    kick();
  }

  // ---------------------------------------------------------- input
  function local(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function nearestNode(x, y, R) { let b = -1, bd = R; for (let i = 0; i < P.N; i++) { if (!P.deg[i]) continue; const [nx, ny] = X(P.nodes[i]), d = Math.hypot(nx - x, ny - y); if (d < bd) { bd = d; b = i; } } return b; }
  function feed(x, y) {
    // cut long jumps into short steps
    const last = pen && pen.lx != null ? [pen.lx, pen.ly] : [x, y];
    const dist = Math.hypot(x - last[0], y - last[1]), steps = Math.max(1, Math.ceil(dist / (SNAP * .45)));
    for (let s = 1; s <= steps; s++) step(last[0] + (x - last[0]) * s / steps, last[1] + (y - last[1]) * s / steps);
    if (pen) { pen.lx = x; pen.ly = y; }
  }
  function step(x, y) {
    if (frozen || st.head < 0) return;
    for (let guard = 0; guard < 6; guard++) {
      const h = st.head, [hx, hy] = X(P.nodes[h]);
      let best = null, near = null;
      for (const k of P.adj[h]) {
        if (!HE.canTake(P, st, k, h)) continue;
        const E = P.edges[k], pass = E.cnt - st.rem[k], g = geo[k].lanes[pass] || geo[k].mid, r = project(g, h, E, x, y);
        if (r.t <= 0.001) continue;
        // the finger already at a line's far point (a corner cut short, a quick stroke): that point wins over the nearest line
        const [ex, ey] = X(P.nodes[HE.other(E, h)]), de = Math.hypot(x - ex, y - ey);
        if (de < SNAP * .8 && r.t > .5 && r.d < SNAP * .9 && (!near || de < near.de)) near = { k, de, t: r.t };
        const sc2 = r.d - r.t * 2;   // a little preference for the line the finger has already gone further along
        if (!best || sc2 < best.s) best = { k, lane: pass, t: r.t, d: r.d, s: sc2, back: false };
      }
      const lm = st.path[st.path.length - 1];
      // (a double line with a pass left: going back along it is its second pass, not a rewind — Undo still rewinds it)
      const lf = st.lifts && st.lifts[st.lifts.length - 1];
      if (lm && lm.at === lm.to && !(lf && lf.i === st.path.length) && !(st.rem[lm.e] > 0 && HE.canTake(P, st, lm.e, h))) {
        const E = P.edges[lm.e], g = geo[lm.e].lanes[lm.pass - 1], r = project(g, h, E, x, y);
        if (r.t > 0.001 && (!best || r.d - r.t * 2 < best.s)) best = { k: lm.e, lane: lm.pass - 1, t: r.t, d: r.d, s: r.d, back: true };
      }
      const far = Math.hypot(x - hx, y - hy);
      if (!best || far < NR * 1.2 || best.d > Math.max(SNAP * 2.2, unit * .55)) { pre = best && far >= NR * 1.2 && best.d <= Math.max(SNAP * 2.2, unit * .55) ? best : null; if (pre && pre.back) pre = Object.assign({}, pre); return; }
      const E = P.edges[best.k], to = HE.other(E, h), [tx, ty] = X(P.nodes[to]), dTo = Math.hypot(x - tx, y - ty);
      if (best.back) {
        if (dTo < SNAP * .9 || (best.t > .9 && best.d < SNAP)) { back(); pre = null; continue; }
        pre = best; return;
      }
      if (dTo < SNAP || (best.t > .92 && best.d < SNAP * 1.15)) { commit(best.k, best.t); pre = null; if (frozen) return; continue; }
      // the nearest line isn't reaching its point, but the finger is already at another line's far point (a corner cut short)
      if (near && near.k !== best.k) { commit(near.k, near.t); pre = null; if (frozen) return; continue; }
      pre = best; return;
    }
  }
  function down(e) {
    if (!P || frozen) return;
    if (opts.sound) opts.sound.unlock();
    const [x, y] = local(e);
    const v = nearestNode(x, y, START_R);
    if (st.head >= 0 && st.path.length) {
      const [hx, hy] = X(P.nodes[st.head]);
      if (Math.hypot(x - hx, y - hy) > START_R * 1.25) {
        if (v >= 0 && HE.canLift(P, st, v)) { liftTo(v); pen = { id: e.pointerId, x, y, lx: x, ly: y, px: x, py: y }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} lastAct = now(); kick(); e.preventDefault(); return; }
        // not at the pen: show where it is
        fx.push({ k: 'ripple', x: hx, y: hy, t0: now(), dur: 620, col: C.glow, r0: NR * 1.2, r1: NR + LW * 5, w: LW * .5 });
        if (opts.onMove) opts.onMove(st, { type: 'miss' });
        kick(); return;
      }
    } else if (v >= 0) { if (st.head !== v) startAt(v); }
    else { kick(); return; }
    pen = { id: e.pointerId, x, y, lx: x, ly: y, px: x, py: y };
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    lastAct = now(); kick();
    e.preventDefault();
  }
  function move(e) {
    if (!pen || e.pointerId !== pen.id) return;
    const t0m = performance.now();
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    (list && list.length ? list : [e]).forEach(ev => { const [x, y] = local(ev); feed(x, y); });
    const [x, y] = local(e); pen.x = x; pen.y = y; pen.px = x; pen.py = y; if (!evTS) evTS = e.timeStamp;
    // the tip of the tether runs a hair ahead (predicted events) so the line never lags the finger
    const pr = e.getPredictedEvents ? e.getPredictedEvents() : null;
    if (pr && pr.length) { const [qx, qy] = local(pr[pr.length - 1]); if (Math.hypot(qx - x, qy - y) < 40) { pen.px = qx; pen.py = qy; } }
    lastAct = now(); draw(); kick();
    hlat.push(performance.now() - t0m); if (hlat.length > 600) hlat.shift();
  }
  function up(e) {
    if (!pen || (e && e.pointerId !== pen.id)) return;
    if (pre && !pre.back) fx.push({ k: 'pull', pre: Object.assign({}, pre), head: st.head, t0: now(), dur: 150 });
    pen = null; pre = null; lastAct = now(); kick();
  }
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('lostpointercapture', up);
  cv.style.touchAction = 'none';

  // ---------------------------------------------------------- drawing
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(t) {
    raf = 0;
    const busy = draw(t);
    if (evTS) { lat.push(performance.now() - evTS); if (lat.length > 600) lat.shift(); evTS = 0; }
    if (pen) { frameT.push(t); if (frameT.length > 600) frameT.shift(); } else if (frameT.length && frameT[frameT.length - 1] !== -1) frameT.push(-1);
    if (busy) kick();
  }
  function chevrons(g, E, col, alpha) {
    const n = Math.max(1, Math.min(3, Math.round(g.len / (LW * 9))));
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / (n + 1), p = pointAt(g, E.a, E, t), q = pointAt(g, E.a, E, Math.min(1, t + .02)), a = Math.atan2(q[1] - p[1], q[0] - p[0]), s = LW * .95;
      ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-s * .55, -s); ctx.lineTo(s * .55, 0); ctx.lineTo(-s * .55, s);
      ctx.strokeStyle = rgb(col, alpha); ctx.lineWidth = Math.max(1.6, LW * .34); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
    }
  }
  function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function keyGlyph(x, y, s, col) { ctx.save(); ctx.translate(x, y); ctx.rotate(-Math.PI / 4); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.3, s * .24); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-s * .45, 0, s * .36, 0, 7); ctx.moveTo(-s * .09, 0); ctx.lineTo(s * .9, 0); ctx.moveTo(s * .55, 0); ctx.lineTo(s * .55, s * .32); ctx.moveTo(s * .82, 0); ctx.lineTo(s * .82, s * .26); ctx.stroke(); ctx.restore(); }
  function lockGlyph(x, y, s, col, open) { ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = Math.max(1.2, s * .2);
    ctx.beginPath(); if (open) { ctx.moveTo(-s * .36, -s * .1); ctx.lineTo(-s * .36, -s * .45); ctx.arc(0, -s * .45, s * .36, Math.PI, Math.PI * 1.8); } else { ctx.moveTo(-s * .36, -s * .1); ctx.lineTo(-s * .36, -s * .4); ctx.arc(0, -s * .4, s * .36, Math.PI, 0); ctx.lineTo(s * .36, -s * .1); } ctx.stroke();
    rrect(-s * .55, -s * .12, s * 1.1, s * .78, s * .16); ctx.fill(); ctx.restore(); }
  // the marks on the lines (numbers, locks) and the mirror pen
  function vxMarks(t) {
    const bg = T.dark ? [27, 32, 48] : [255, 255, 255], fg = T.dark ? [232, 236, 244] : [44, 52, 64], R2 = Math.max(9, LW * 1.35);
    P.edges.forEach((E, k) => {
      if (!E.ord && !E.gate) return;
      const g = geo[k].mid, [x, y] = pointAt(g, E.a, E, .5), done2 = st.rem[k] <= 0;
      if (E.ord) {
        const nxt = !done2 && E.ord === (st.ord || 0) + 1, pulse = nxt ? .5 + .5 * Math.sin(t / 260) : 0;
        if (nxt) { ctx.beginPath(); ctx.arc(x, y, R2 * (1.3 + .25 * pulse), 0, 7); ctx.strokeStyle = rgb(fg, .35 + .3 * pulse); ctx.lineWidth = Math.max(1.4, LW * .28); ctx.stroke(); }
        ctx.beginPath(); ctx.arc(x, y, R2, 0, 7); ctx.fillStyle = done2 ? rgb(progCol(shownP(now()))) : rgb(bg); ctx.fill();
        ctx.lineWidth = Math.max(1.5, R2 * .16); ctx.strokeStyle = done2 ? 'rgba(255,255,255,.9)' : rgb(fg); ctx.stroke();
        ctx.fillStyle = done2 ? '#fff' : rgb(fg); ctx.font = `700 ${Math.round(R2 * 1.15)}px Jost, 'M PLUS Rounded 1c', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(E.ord), x, y + R2 * .06);
      } else if (E.gate && !done2) {
        const open = !!st.key; ctx.globalAlpha = open ? .55 : 1;
        ctx.beginPath(); ctx.arc(x, y, R2, 0, 7); ctx.fillStyle = rgb(bg); ctx.fill(); ctx.lineWidth = Math.max(1.5, R2 * .16); ctx.strokeStyle = rgb(open ? VXC.key : VXC.lock); ctx.stroke();
        lockGlyph(x, y + R2 * .18, R2 * .9, rgb(open ? VXC.key : VXC.lock), open); ctx.globalAlpha = 1;
      }
    });
    // the mirror pen: a dashed ring at the mirror image of the pen
    if (P.rules.mir && st.head >= 0 && !cleared) { const mv = P.mn[st.head]; if (mv >= 0 && mv !== st.head) { const [x, y] = X(P.nodes[mv]); ctx.save(); ctx.setLineDash([LW * .5, LW * .45]); ctx.beginPath(); ctx.arc(x, y, NR * 2.15, 0, 7); ctx.strokeStyle = rgb(progCol(shownP(now())), .7); ctx.lineWidth = Math.max(1.5, LW * .3); ctx.stroke(); ctx.restore(); } }
  }
  // the guide layer: every line still to draw, as a soft groove pressed into the paper (darker upper edge, lighter floor), the
  // mirror's axis and the arrows. Drawn once into its own canvas and stamped each frame (it changes only with the layout, the
  // theme, the key or a hidden line coming into view); the ink is painted over it, so a drawn line needs no hole in it.
  let gCv = null, gKey = '', iKey = '', iCol = null;
  function guideLayer(vis) {
    const key = geoV + '|' + tName + '|' + LV + '|' + cv.width + 'x' + cv.height + '|' + (st.key ? 1 : 0) + '|' + (P.rules.hid ? [...vis].sort((a, b) => a - b).join(',') : '');
    if (gCv && key === gKey) return gCv;
    gKey = key; if (!gCv) gCv = gEl || document.createElement('canvas');
    if (gCv.width !== cv.width || gCv.height !== cv.height) { gCv.width = cv.width; gCv.height = cv.height; }
    const g = gCv.getContext('2d'); ctx = g;
    try {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, Hh); g.lineCap = 'round'; g.lineJoin = 'round';
      // (試作) the board's surface: paper grain (B) or felt (C)
      if (LOOK === 'b' || LOOK === 'c') { const X0 = lookTex(), img = LOOK === 'b' ? X0.grain : X0.felt; g.save(); g.globalAlpha = LOOK === 'b' ? (T.dark ? .5 : 1) : (T.dark ? .9 : .75);
        g.fillStyle = g.createPattern(LOOK === 'b' && T.dark ? tinted(img, [255, 255, 255]) : img, 'repeat'); g.fillRect(0, 0, W, Hh); g.restore(); }
      if (LOOK === 'a') g.filter = 'blur(' + (LW * .09).toFixed(2) + 'px)';   // the unlit tubes, softly out of focus (made once, kept)
      if (P.rules.mir) { const [ax, ay0] = X([P.mx / 2, Math.min(...P.nodes.map(q => q[1]))]), [, ay1] = X([P.mx / 2, Math.max(...P.nodes.map(q => q[1]))]); g.setLineDash([LW * .6, LW * 1.1]); g.beginPath(); g.moveTo(ax, ay0 - unit * .45); g.lineTo(ax, ay1 + unit * .45); g.strokeStyle = rgb(C.line); g.lineWidth = Math.max(1.5, LW * .32); g.stroke(); g.setLineDash([]); }
      // an unlit neon tube: two fine glass edges around a dim core (the board's own colour seen through the glass)
      const lip = T.dark ? mix(C.line, [255, 255, 255], .22) : mix(C.line, [70, 80, 76], .13), floor = T.dark ? mix(C.bg, C.line, .42) : mix(C.line, [255, 255, 255], .28);
      P.edges.forEach((E, k) => {
        const hide = E.hid && !vis.has(E.a) && !vis.has(E.b);
        geo[k].lanes.forEach(gl => {
          if (hide) {   // a hidden line: only its two ends show (so the count of lines at a point can be read) until the pen reaches one
            [[0, .2], [.8, 1]].forEach(([a0, a1]) => { strokePts(tracePart(gl, E.a, E, a0, a1)); g.strokeStyle = rgb(C.line); g.lineWidth = LW; g.stroke(); });
            g.fillStyle = rgb(C.line, .9); for (let j = -1; j <= 1; j++) { const q = pointAt(gl, E.a, E, .5 + j * .09); g.beginPath(); g.arc(q[0], q[1], LW * .22, 0, 7); g.fill(); }
            return;
          }
          let c = E.col ? (E.col === 1 ? mix(C.line, C.pot1, .55) : mix(C.line, C.pot2, .55)) : C.line, dash = null;
          if (E.col === 2) dash = [LW * .1, LW * 1.25]; else if (E.col === 1) dash = [LW * 2.4, LW * 1.1];
          else if (E.gate && !st.key) { c = mix(C.line, VXC.lock, .45); dash = [LW * 1.2, LW * .9]; }
          const w = E.cnt === 2 ? LW * .78 : LW;
          if (LOOK === 'b' && !dash && !E.col) {   // (試作) a soft pencil line with a little wobble
            g.fillStyle = rgb(T.dark ? mix(C.line, [255, 255, 255], .25) : mix(C.line, [70, 70, 70], .25), .9); g.fill(ribbon(gl.pts, w * .5, k * 3.1 + 7, 0, 1, true)); return; }
          if (LOOK === 'c' && !dash && !E.col) {   // (試作) a running stitch: thread dashes with a tiny shadow, through the felt
            const th = T.dark ? mix(C.line, [255, 255, 255], .35) : mix(C.line, [90, 90, 90], .2); g.lineCap = 'round'; g.setLineDash([w * 1.05, w * .85]);
            g.save(); g.translate(w * .06, w * .12); strokePts(gl.pts); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = w * .52; g.stroke(); g.restore();
            strokePts(gl.pts); g.strokeStyle = rgb(th); g.lineWidth = w * .46; g.stroke();
            strokePts(gl.pts); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = w * .14; g.stroke(); g.setLineDash([]); return; }
          if (dash) g.setLineDash(dash);
          strokePts(gl.pts); g.strokeStyle = rgb(E.col ? c : lip); g.lineWidth = w; g.stroke();
          if (!E.col && T.dark && !dash) { strokePts(gl.pts); g.strokeStyle = rgb(floor); g.lineWidth = w * .56; g.stroke(); }
          else if (!E.col) { g.save(); g.translate(0, w * .1); strokePts(gl.pts); g.strokeStyle = rgb(dash ? c : floor); g.lineWidth = w * .7; g.stroke(); g.restore(); }
          g.setLineDash([]);
        });
        if (E.dir) chevrons(geo[k].mid, E, T.dark ? mix(C.arrow, [255, 255, 255], .3) : C.arrow, 1);
      });
      g.filter = 'none';
      // the points' soft shadows on the paper (light boards); the beads themselves are painted on top
      if (!T.dark) { const S = sprites(); for (let i = 0; i < P.N; i++) { if (!P.deg[i] || P.str[i]) continue; const [x, y] = X(P.nodes[i]), r = NR * (P.pot[i] ? 1.62 : P.wp[i] >= 0 || P.key[i] ? 1.75 : 1); g.drawImage(S.shadow, x - r * 1.5, y - r * 1.25, r * 3, r * 3); } }
    } finally { ctx = ctx0; }
    return gCv;
  }
  const pathOf = pts => { const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]); return p; };
  function bloom(col) {
    if (!bEl) return; const g = bEl.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, bEl.width, bEl.height);
    if (LOOK === 'g1' || LOOK === 'g2') return softGlow(g, col);
    if (LOOK === 'b' || LOOK === 'c') return;   // (試作) paper and felt do not glow
    if (LOOK === 'a') { bEl.style.mixBlendMode = T.dark ? 'screen' : 'multiply'; bEl.style.opacity = T.dark ? '.95' : '.55'; bEl.style.filter = 'none'; bBlur = 'none'; }
    if ((!T.dark && LOOK !== 'a') || !P || !st.path.length) return;
    // the blur grows with the line (thin lines on a phone, thick on a big PC board)
    const bl = Math.round(hq() ? clamp(LW * 2.2, 10, 30) : clamp(LW * 1.8, 8, 24)) + 'px'; if (LOOK !== 'a' && bl !== bBlur) { bBlur = bl; bEl.style.filter = `blur(${bl})`; }
    // (試作 A) the blur drawn into the small bloom canvas itself (once per repaint of the ink layer): smooth light, no blocks
    if (LOOK === 'a') g.filter = `blur(${(parseFloat(bl) * BS * 1.1).toFixed(1)}px)`;
    const p = new Path2D(); st.path.forEach(m => { if (!m.ink) addPts(p, geo[m.e].lanes[m.pass - 1].pts); if (m.e2 != null) addPts(p, geo[m.e2].lanes[m.pass2 - 1].pts); });
    g.setTransform(BS, 0, 0, BS, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
    if (hq()) { g.strokeStyle = rgb(col, .12); g.lineWidth = LW * 11; g.stroke(p); }   // 高画質: a wide, faint aura round the whole figure
    g.strokeStyle = rgb(col, .28); g.lineWidth = LW * 6; g.stroke(p);
    g.strokeStyle = rgb(col, .5); g.lineWidth = LW * 2.6; g.stroke(p);
  }
  /* (試作 g1・g2 2026-12-03 ユーザー「円の描写などは変えずに単純にソフトグローだけ追加したら」) the board exactly as it is, plus a
     soft light round the drawn lines, the colour-change ink and the points, in their colours: painted into the small bloom canvas
     (a quarter of the board each way) with the blur applied while painting — once per repaint of the ink layer, never per frame —
     and stretched over the board. Dark boards: added as light (screen). Light boards: a faint wash of the colour (multiply), not
     light, so it never turns muddy. Lines still to draw get none; points not yet reached only a trace. g1 weak, g2 medium. */
  function softGlow(g, col) {
    const k = LOOK === 'g2' ? 1 : 0, dk = T.dark;
    bEl.style.filter = 'none'; bBlur = 'none'; bEl.style.mixBlendMode = dk ? 'screen' : 'multiply'; bEl.style.opacity = dk ? '1' : (k ? '.5' : '.34');
    if (!P) return;
    g.setTransform(BS, 0, 0, BS, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
    g.filter = `blur(${(clamp(LW * (k ? 2 : 1.8), 7, 24) * BS).toFixed(2)}px)`;
    if (dk) g.globalCompositeOperation = 'lighter';
    const main = new Path2D(), inks = {}; let any = false;
    st.path.forEach(m => { const add = (e, pass) => { const L = lanes[e][pass - 1], pts = geo[e].lanes[pass - 1].pts; if (m.ink) { const c = L.col.join(); (inks[c] || (inks[c] = { col: L.col, p: new Path2D() })); addPts(inks[c].p, pts); } else { addPts(main, pts); any = true; } };
      add(m.e, m.pass); if (m.e2 != null) add(m.e2, m.pass2); });
    const line = (p, c) => { if (dk) { g.strokeStyle = rgb(c, k ? .24 : .17); g.lineWidth = LW * (k ? 6.5 : 5.5); g.stroke(p); g.strokeStyle = rgb(c, k ? .42 : .34); g.lineWidth = LW * 2.5; g.stroke(p); }
      else { g.strokeStyle = rgb(c, k ? .5 : .38); g.lineWidth = LW * (k ? 4.6 : 3.6); g.stroke(p); g.strokeStyle = rgb(c, k ? .45 : .32); g.lineWidth = LW * 2; g.stroke(p); } };
    if (any) line(main, col);
    for (const key in inks) line(inks[key].p, inks[key].col);
    // the points: reached ones glow in the line's colour; the rest only a trace of their own colour
    const been = new Set(); if (st.start >= 0) been.add(st.start); st.path.forEach(m => { been.add(m.from); been.add(m.to); been.add(m.at); });
    for (let i = 0; i < P.N; i++) { if (!P.deg[i]) continue; const [x, y] = X(P.nodes[i]), lit = been.has(i), pc = P.pot[i] ? (P.pot[i] === 1 ? C.pot1 : C.pot2) : P.wp[i] >= 0 ? VXC.warp[(P.wpI ? P.wpI[i] : 0) % 2] : P.key[i] ? VXC.key : lit ? col : C.node;
      const special = P.pot[i] || P.wp[i] >= 0 || P.key[i], a = lit || special ? (dk ? (k ? .5 : .38) : (k ? .55 : .4)) : (dk ? .08 : .06);
      g.beginPath(); g.arc(x, y, NR * (special ? 3.6 : 2.7) * (k ? 1.2 : 1), 0, 7); g.fillStyle = rgb(pc, a); g.fill(); }
    g.filter = 'none'; g.globalCompositeOperation = 'source-over';
  }
  const addPts = (p, pts) => { p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]); };
  // the ink, layer by layer, over a whole path at once: a shadow cast on the paper, the rim where it soaks in, a darker edge, the
  // ink itself, then the glaze — a light band and a fine specular thread set a little up and to the left, so every line reads as
  // a glossy tube of colour. One path holds every line that is settled, so the cost does not grow with the number of lines.
  function inkPath(path, w, S, wet) {
    if (LOOK === 'a') return inkSoft(path, w, S, wet);
    if (LOOK === 'c') return inkYarn(path, w, S, wet);
    if (!T.dark) {
      ctx.save(); ctx.translate(0, w * .17); ctx.strokeStyle = S.sh; ctx.lineWidth = w * 1.12; ctx.stroke(path); ctx.restore();
      if (wet > 0) { ctx.strokeStyle = wet > .5 ? S.rimW : S.rim; ctx.lineWidth = w * (1.46 + .25 * wet); ctx.stroke(path); }
      ctx.strokeStyle = S.edge; ctx.lineWidth = w * 1.2; ctx.stroke(path);
    } else {
      // neon: three halos of light added onto the dark glass (wide and faint to close and brighter, a soft fall-off without a blur), the coloured tube, and a
      // white-hot core down its middle; where two tubes meet, their light adds up as real neon does
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      // (2026-12-02 ユーザー「ボカシをブラーっぽく境界ないように」) six halos in small steps instead of three, so the light fades without a
      // visible edge (the same total light: .235 at the tube); the blurred bloom under the settled ink smooths what is left
      const H = hq() ? HALO_Q : HALO, HC = hq() ? S.haloQ : S.halo;
      for (let i = 0; i < H.length; i++) { ctx.strokeStyle = HC[i]; ctx.lineWidth = w * H[i][0]; ctx.stroke(path); }
      ctx.restore();
      ctx.strokeStyle = S.ink; ctx.lineWidth = w * .86; ctx.stroke(path);
      if (wet > 0) { ctx.strokeStyle = `rgba(255,255,255,${.3 * wet})`; ctx.stroke(path); }
      ctx.strokeStyle = S.core; ctx.lineWidth = w * .36; ctx.stroke(path);
      return;
    }
    ctx.strokeStyle = S.ink; ctx.lineWidth = w; ctx.stroke(path);
    if (wet > 0) { ctx.strokeStyle = `rgba(255,255,255,${.3 * wet})`; ctx.stroke(path); }
    ctx.save(); ctx.translate(-w * .07, -w * .14); ctx.strokeStyle = S.hl; ctx.lineWidth = w * .34; ctx.stroke(path); ctx.strokeStyle = S.spec; ctx.lineWidth = w * .1; ctx.stroke(path); ctx.restore();
  }
  // (試作 A) soft glow: the light around the line, a softened edge (two steps), a soft core — no hard outline or white wire
  function inkSoft(path, w, S, wet) {
    const c = S.col;
    if (T.dark) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const H = hq() ? HALO_Q : HALO, HC = hq() ? S.haloQ : S.halo;
      for (let i = 0; i < H.length; i++) { ctx.strokeStyle = HC[i]; ctx.lineWidth = w * H[i][0] * 1.15; ctx.stroke(path); } ctx.restore();
      ctx.strokeStyle = rgb(c, .4); ctx.lineWidth = w * 1.1; ctx.stroke(path);
      ctx.strokeStyle = S.ink; ctx.lineWidth = w * .88; ctx.stroke(path);
      ctx.strokeStyle = rgb(mix(c, [255, 255, 255], .5), .55); ctx.lineWidth = w * .5; ctx.stroke(path);
      ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = w * .2; ctx.stroke(path);
    } else {
      ctx.strokeStyle = rgb(edgeOf(c), .5); ctx.lineWidth = w * 1.24; ctx.stroke(path);
      ctx.strokeStyle = S.edge; ctx.lineWidth = w * 1.08; ctx.stroke(path);
      ctx.strokeStyle = S.ink; ctx.lineWidth = w * .9; ctx.stroke(path);
      ctx.save(); ctx.translate(-w * .06, -w * .1); ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = w * .38; ctx.stroke(path); ctx.restore();
    }
    if (wet > 0) { ctx.strokeStyle = `rgba(255,255,255,${.3 * wet})`; ctx.lineWidth = w * .9; ctx.stroke(path); }
  }
  // (試作 C) yarn / embroidery thread: a soft shadow on the felt, a darker edge of the colour, the twisted strands, a sheen on top
  function inkYarn(path, w, S, wet) {
    const c = S.col;
    ctx.save(); ctx.translate(w * .1, w * .2); ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = w * 1.45; ctx.stroke(path); ctx.strokeStyle = 'rgba(0,0,0,.26)'; ctx.lineWidth = w * 1.1; ctx.stroke(path); ctx.restore();
    ctx.strokeStyle = T.dark ? rgb(mix(c, [0, 0, 0], .35)) : S.edge; ctx.lineWidth = w * 1.1; ctx.stroke(path);
    ctx.strokeStyle = yarnPat(ctx, c); ctx.lineWidth = w * .9; ctx.stroke(path);
    ctx.save(); ctx.translate(-w * .05, -w * .12); ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = w * .3; ctx.stroke(path); ctx.restore();
    if (wet > 0) { ctx.strokeStyle = `rgba(255,255,255,${.25 * wet})`; ctx.lineWidth = w * .9; ctx.stroke(path); }
  }
  // (試作 B) a brush stroke along a lane: the width breathes, presses at the start and lifts at the end (u0..u1: the part drawn)
  function ribbon(pts, w, seed, u0, u1, plain) {
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = cum[cum.length - 1] || 1, stp = Math.max(1.5, w * .35), n = Math.max(2, Math.ceil(len / stp)), Lf = [], Rt = []; let j = 1;
    for (let i = 0; i <= n; i++) {
      const sl = len * i / n; while (j < pts.length - 1 && cum[j] < sl) j++;
      const a = pts[j - 1], b = pts[j], seg = cum[j] - cum[j - 1] || 1, f = (sl - cum[j - 1]) / seg, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
      let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      const u = u0 + (u1 - u0) * i / n, press = plain ? 1 : (1 + .14 * Math.exp(-u * 10)) * (u > .82 ? 1 - .3 * Math.pow((u - .82) / .18, 1.4) : 1);
      const hw = w / 2 * (.86 + .14 * wob(sl / Math.max(4, w * 1.6), seed)) * press;
      Lf.push([x + nx * hw, y + ny * hw]); Rt.push([x - nx * hw, y - ny * hw]);
    }
    const p = new Path2D(); p.moveTo(Lf[0][0], Lf[0][1]); for (const q of Lf) p.lineTo(q[0], q[1]); for (let i = Rt.length - 1; i >= 0; i--) p.lineTo(Rt[i][0], Rt[i][1]); p.closePath();
    const e0 = pts[0], e1 = pts[pts.length - 1], r0 = Math.hypot(Lf[0][0] - Rt[0][0], Lf[0][1] - Rt[0][1]) / 2, r1 = Math.hypot(Lf[n][0] - Rt[n][0], Lf[n][1] - Rt[n][1]) / 2;
    p.moveTo(e0[0] + r0, e0[1]); p.arc(e0[0], e0[1], r0, 0, 7); p.moveTo(e1[0] + r1, e1[1]); p.arc(e1[0], e1[1], r1, 0, 7);
    return p;
  }
  // (試作 B) lanes of ink: the wash that bleeds into the paper, the darker rim where the ink pools (light boards), the colour, a
  // lighter middle where the brush pressed less, and the dry gaps of the paper's tooth
  function brushLanes(list, w, S) {
    if (!list.length) return; const c = S.col, bleed = new Path2D(), body = new Path2D(), inner = new Path2D(), core = new Path2D();
    list.forEach(o => { bleed.addPath(ribbon(o.pts, w * 1.45, o.seed, 0, o.u1)); body.addPath(ribbon(o.pts, w * 1.06, o.seed, 0, o.u1)); inner.addPath(ribbon(o.pts, w * .8, o.seed + 1.3, 0, o.u1)); core.addPath(ribbon(o.pts, w * .34, o.seed + 2.1, 0, o.u1)); });
    ctx.fillStyle = rgb(c, T.dark ? .16 : .13); ctx.fill(bleed);
    ctx.fillStyle = T.dark ? rgb(mix(c, [0, 0, 0], .2)) : S.edge; ctx.fill(body);
    ctx.fillStyle = S.ink; ctx.fill(inner);
    ctx.fillStyle = rgb(mix(c, [255, 255, 255], .3), .3); ctx.fill(core);
    ctx.save(); ctx.clip(body); ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = .5; ctx.fillStyle = ctx.createPattern(lookTex().dry, 'repeat'); ctx.fill(body); ctx.restore();
  }
  // (試作) a point in the chosen look. lit: the line has reached it
  function lookDot(x, y, r, col, lit, i) {
    const X0 = lookTex();
    if (LOOK === 'a') {
      ctx.save(); if (T.dark) ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = lit ? (T.dark ? .55 : .35) : (T.dark ? .22 : .15); const R = r * (lit ? 3.4 : 2.6); ctx.drawImage(tinted(X0.halo, col), x - R, y - R, R * 2, R * 2); ctx.restore();
      ctx.beginPath(); ctx.arc(x, y, r * 1.08, 0, 7); ctx.fillStyle = rgb(lit || !T.dark ? col : mix(col, C.bg, .45)); ctx.fill();
      ctx.drawImage(X0.soft, x - r * 1.08, y - r * 1.08, r * 2.16, r * 2.16);
    } else if (LOOK === 'b') {
      const p = new Path2D(), q = new Path2D(), R = r * 1.2;
      for (let k = 0; k <= 28; k++) { const a = k / 28 * Math.PI * 2, d = R * (1 + .1 * wob(a * 1.6, i * 2.7)), d2 = d * .76; k ? p.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) : p.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); k ? q.lineTo(x + Math.cos(a) * d2, y + Math.sin(a) * d2) : q.moveTo(x + Math.cos(a) * d2, y + Math.sin(a) * d2); }
      ctx.fillStyle = rgb(col, .14); ctx.save(); ctx.translate(x, y); ctx.scale(1.3, 1.3); ctx.translate(-x, -y); ctx.fill(p); ctx.restore();
      ctx.fillStyle = T.dark ? rgb(mix(col, [0, 0, 0], .25)) : rgb(edgeOf(col)); ctx.fill(p);
      ctx.fillStyle = rgb(lit || !T.dark ? col : mix(col, C.bg, .4)); ctx.fill(q);
      ctx.beginPath(); ctx.arc(x - R * .22, y - R * .25, R * .2, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fill();
    } else {
      const R = r * 1.25, body = lit || !T.dark ? col : mix(col, C.bg, .35);
      ctx.beginPath(); ctx.arc(x + R * .1, y + R * .18, R * 1.04, 0, 7); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fillStyle = rgb(body); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = ctx.createPattern(X0.felt, 'repeat'); ctx.fillRect(x - R, y - R, R * 2, R * 2); ctx.restore();
      ctx.beginPath(); ctx.arc(x, y, R * .74, 0, 7); ctx.setLineDash([R * .22, R * .18]); ctx.strokeStyle = rgb(mix(body, [255, 255, 255], .45), .8); ctx.lineWidth = Math.max(1, R * .1); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.strokeStyle = rgb(mix(body, edgeOf(body), .6)); ctx.lineWidth = Math.max(1, R * .12); ctx.stroke();
      [[-1, 0], [1, 0]].forEach(([dx]) => { ctx.beginPath(); ctx.arc(x + dx * R * .28, y, R * .14, 0, 7); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill(); });
    }
  }
  // a neon point: a ring of light round a dark centre while the line has not reached it; once reached, lit through (a soft halo, the
  // ring and a white-hot centre). Plain arcs, no gradient (cheap enough to repaint with every point on a frame)
  const DOTH = [[2.4, .035], [2, .045], [1.65, .06], [1.35, .075], [1.12, .05]];   // a lit point's halo in small steps (no visible edge)
  const DOTH_Q = steps(9, .5, 1.3, .265, 1.6).map(([w, a]) => [w, +a.toFixed(4)]);   // 高画質: finer steps (radius × r, light)
  function neonDot(x, y, r, col, lit) {
    if (lit) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [k, a] of (hq() ? DOTH_Q : DOTH)) { ctx.beginPath(); ctx.arc(x, y, r * k, 0, 7); ctx.fillStyle = rgb(col, a); ctx.fill(); } ctx.restore(); }
    ctx.beginPath(); ctx.arc(x, y, r * .98, 0, 7); ctx.fillStyle = lit ? rgb(col) : rgb(C.bg); ctx.fill();
    ctx.lineWidth = r * .34; ctx.strokeStyle = rgb(col, lit ? 1 : .8); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r * (lit ? .46 : .26), 0, 7); ctx.fillStyle = lit ? rgb(mix(col, [255, 255, 255], .78)) : rgb(col, .5); ctx.fill();
  }
  // a glazed bead: its shadow (light boards), the colour, the glaze stamped on top
  function bead(x, y, r, col) {
    const S = sprites();
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = typeof col === 'string' ? col : rgb(col); ctx.fill();
    ctx.drawImage(S.glaze, x - r, y - r, r * 2, r * 2);
  }
  // a line of ink (or the part of it drawn so far); colour-change ink carries its glyph along the line (● for the first ink, ◆ for
  // the second), so it never depends on hue alone
  function inkLane(g, E, L, WS, wet) {
    const pts = tracePart(g, L.from, E, 0, L.p), w = E.cnt === 2 ? LW * 1.05 : LW * 1.42;
    if (LOOK === 'b') { const k = P.edges.indexOf(E), li = lanes[k].indexOf(L); if (pts.length > 1) brushLanes([{ pts, seed: k * 3.1 + li * .7, u1: L.p }], w, L.ink && L.S ? L.S : WS); }
    else inkPath(pathOf(pts), w, L.ink && L.S ? L.S : WS, wet);
    if (L.ink && L.p > .05) { const d = new Path2D(); glyphs(d, g, E, L, w); ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fill(d); }
  }
  function glyphs(d, g, E, L, w) {
    const gl = g.len * L.p, n = Math.max(1, Math.floor(gl / (LW * 4.2)));
    for (let j = 0; j < n; j++) { const q = pointAt(g, L.from, E, (j + .5) / n * L.p), r = w * .2;
      if (L.ink === 1) { d.moveTo(q[0] + r, q[1]); d.arc(q[0], q[1], r, 0, 7); } else { d.moveTo(q[0], q[1] - r * 1.35); d.lineTo(q[0] + r * 1.1, q[1]); d.lineTo(q[0], q[1] + r * 1.35); d.lineTo(q[0] - r * 1.1, q[1]); d.closePath(); } }
  }
  // one point; `live` lets it pop (on the canvas on top). Returns true while it moves.
  function nodeAt(i, NS, live) {
    const { t, RM, been, beenCol, nodeCol, ring } = NS; let busy = false;
    const [x, y] = X(P.nodes[i]); let r = NR;
    const nf = live && nodeFx[i]; if (nf) { const a = (t - nf.t0) / 420; if (a < 1) { if (!RM) r = NR * (1 + .55 * Math.sin(Math.PI * clamp(a, 0, 1)) * (1 - a * .4)); busy = true; } else nodeFx[i] = null; }
    if (P.pot[i]) {
      const pc = P.pot[i] === 1 ? C.pot1 : C.pot2, R = r * 1.62;
      bead(x, y, R, pc);
      ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.strokeStyle = ring; ctx.lineWidth = Math.max(1.5, R * .16); ctx.stroke();
      // the glyph: a dot (1) or a diamond (2), so the two inks differ in shape too
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      if (P.pot[i] === 1) { ctx.beginPath(); ctx.arc(x, y, R * .34, 0, 7); ctx.fill(); }
      else { ctx.beginPath(); ctx.moveTo(x, y - R * .46); ctx.lineTo(x + R * .4, y); ctx.lineTo(x, y + R * .46); ctx.lineTo(x - R * .4, y); ctx.closePath(); ctx.fill(); }
    } else if (P.str[i]) {   // go straight: a rounded square with a cross
      const q = r * 1.75; ctx.fillStyle = been.has(i) ? beenCol : nodeCol; rrect(x - q, y - q, q * 2, q * 2, q * .42); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(1.4, q * .26); ctx.beginPath(); ctx.moveTo(x - q * .55, y); ctx.lineTo(x + q * .55, y); ctx.moveTo(x, y - q * .55); ctx.lineTo(x, y + q * .55); ctx.stroke();
    } else if (P.wp[i] >= 0) {   // a warp point: a ring with a spiral, its pair's colour
      const wc2 = VXC.warp[(P.wpI ? P.wpI[i] : 0) % 2], R2 = r * 1.75, sp2 = RM ? 0 : t / 900;
      bead(x, y, R2, wc2);
      ctx.beginPath(); ctx.arc(x, y, R2, 0, 7); ctx.strokeStyle = ring; ctx.lineWidth = Math.max(1.5, R2 * .16); ctx.stroke();
      ctx.save(); ctx.translate(x, y); ctx.rotate(sp2); ctx.beginPath(); for (let j = 0; j <= 24; j++) { const a2 = j / 24 * Math.PI * 3, rr = R2 * .1 + R2 * .55 * j / 24; if (j) ctx.lineTo(Math.cos(a2) * rr, Math.sin(a2) * rr); else ctx.moveTo(Math.cos(a2) * rr, Math.sin(a2) * rr); }
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(1.2, R2 * .14); ctx.stroke(); ctx.restore(); if (!RM) busy = true;
    } else if (P.key[i]) {   // the key: gold, a key glyph (faded once picked up)
      const R2 = r * 1.75, got = st.key; ctx.globalAlpha = got ? .45 : 1;
      bead(x, y, R2, VXC.key);
      ctx.beginPath(); ctx.arc(x, y, R2, 0, 7); ctx.strokeStyle = ring; ctx.lineWidth = Math.max(1.5, R2 * .16); ctx.stroke();
      keyGlyph(x, y, R2 * .62, 'rgba(255,255,255,.97)'); ctx.globalAlpha = 1;
    } else if (LOOK === 'a' || LOOK === 'b' || LOOK === 'c') { const lit = been.has(i); lookDot(x, y, r, lit ? (T.dark ? NS.wcA : mix(NS.wcA, edgeOf(NS.wcA), .28)) : C.node, lit, i); }
    else if (T.dark) neonDot(x, y, r, been.has(i) ? NS.wcA : C.node, been.has(i));
    else bead(x, y, r, been.has(i) ? beenCol : nodeCol);
    return busy;
  }
  let steadyKey = '', steady1 = null, steady2 = null, allKey = '', allPath = null;
  function draw(tNow) {
    const t = now(), RM = RMQ.matches;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, Hh);
    if (!P) return false;
    let busy = !!pen;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const deadA = deadFx ? clamp((t - deadFx.t0) / 300, 0, 1) : 0;
    // points the pen has reached (hidden lines next to them show)
    const vis = new Set(); if (P.rules.hid) { if (st.head >= 0) vis.add(st.head); if (st.start >= 0) vis.add(st.start); st.path.forEach(m => { vis.add(m.from); vis.add(m.to); vis.add(m.at); }); (st.lifts || []).forEach(l => vis.add(l.v)); }
    // 1) the lines still to draw (the cached guide layer)
    const gl0 = guideLayer(vis); if (!gEl) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(gl0, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    // a dead end: a warm light runs along every line that is left
    if (deadFx) {
      busy = busy || t - deadFx.t0 < 2600;
      const fade = clamp(1 - (t - deadFx.t0 - 1800) / 800, 0, 1), dp = new Path2D(); let any = false;
      P.edges.forEach((E, k) => { if (st.rem[k] > 0 && !(E.hid && !vis.has(E.a) && !vis.has(E.b))) { addPts(dp, geo[k].mid.pts); any = true; } });
      if (any && fade > 0) { ctx.strokeStyle = rgb(mix(C.glow, [255, 150, 60], .55), .16 * deadA * fade); ctx.lineWidth = LW * 1.5; ctx.stroke(dp);
        if (!RM) { ctx.setLineDash([LW * 1.6, LW * 5]); ctx.lineDashOffset = -(t - deadFx.t0) / 14; ctx.strokeStyle = rgb([255, 190, 110], .55 * deadA * fade); ctx.lineWidth = LW * .55; ctx.stroke(dp); ctx.setLineDash([]); ctx.lineDashOffset = 0; } }
    }
    // 2) the ink — one colour for the whole line: the progress shown (gliding to the real one), or during the clear the run once
    // round the theme
    const sp = shownP(t); if (inkA) busy = true;
    let wc = progCol(sp);
    if (dyeFx && t >= dyeFx.t0) { const e = t - dyeFx.t0; if (e < dyeFx.dur) { busy = true;
      // on the arpeggio: k notes sounded → k steps of the run round the theme, each step turning in 90 ms
      const S = dyeFx.steps, N = S.length - 1; let k = 0; while (k < N && e >= S[k + 1]) k++;
      const turn = k ? clamp((e - S[k]) / 90, 0, 1) : 1, a = N ? (k - 1 + ease.out3(turn)) / N : 1;
      wc = lutAt(LOOP, clamp(k ? a : 0, 0, 1)); } }
    // in steps of 3 (unseen): while the colour glides, the settled ink's layer is repainted a few times, not every frame
    wc = wc.map(v => Math.round(v / 3) * 3);
    const wk = wc[0] + ',' + wc[1] + ',' + wc[2];
    if (wk !== styleKey) { styleKey = wk; S0 = styleOf(wc); }
    const WS = S0;
    const sheen = [], one = [], marks = [], ids = [], inkIds = [], wetL = [], smarks = [];
    P.edges.forEach((E, k) => {
      geo[k].lanes.forEach((g, li) => {
        const L = lanes[k][li];
        if (L.a) {
          const f = clamp((t - L.a.t0) / L.a.dur, 0, 1); L.p = L.a.p0 + (L.a.p1 - L.a.p0) * (L.a.p1 > L.a.p0 ? ease.out3(f) : ease.inOut(f));
          if (L.a.sheen) sheen.push({ g, E, from: L.from, f });
          if (f >= 1) { L.p = L.a.p1; if (L.a.sheen && f >= 1) { L.a.sheenEnd = L.a.sheenEnd || t; if (t - L.a.sheenEnd > 260) L.a = null; else busy = true; } else L.a = null; } else busy = true;
        }
        if (L.p <= 0.001) return;
        const wet = L.born ? clamp(1 - (t - L.born) / 650, 0, 1) : 0; if (wet > 0) busy = true; else L.born = 0;
        // settled lines (the still layer): those of the whole line's colour in one path (one per width), colour-change ink one by
        // one; a line just laid is settled too, its wetness a light stroke on top. The lines still moving are painted every frame.
        if (L.p >= 1 && !L.a) { (L.ink ? inkIds : ids).push(k * 4 + li); if (wet > 0) wetL.push({ g, E, L, wet }); if (E.dir) smarks.push(k); }
        else { one.push({ g, E, L, wet }); if (E.dir && L.p >= 1) marks.push(k); }
      });
    });
    const sk = geoV + '|' + ids.join(',');
    if (sk !== steadyKey) {
      steadyKey = sk; steady1 = new Path2D(); steady2 = new Path2D(); let n1 = 0, n2 = 0;
      ids.forEach(id => { const k = id >> 2, li = id & 3, d = P.edges[k].cnt === 2; addPts(d ? steady2 : steady1, geo[k].lanes[li].pts); d ? n2++ : n1++; });
      if (!n1) steady1 = null; if (!n2) steady2 = null;
    }
    // the points (step 4) take the line's colour once passed: with the still layer, every point is painted there too, and only the
    // points something is happening at are painted again on top (the pen's, the ends of a moving line, one that pops…)
    const been = new Set(); if (st.start >= 0) been.add(st.start); st.path.forEach(m => { been.add(m.from); been.add(m.to); been.add(m.at); });
    const beenCol = rgb(T.dark ? wc : mix(wc, edgeOf(wc), .28)), nodeCol = rgb(C.node), ring = rgb(T.dark ? [17, 20, 29] : [255, 255, 255], .9);
    const NS = { t, RM, been, beenCol, nodeCol, ring, wcA: wc };
    const settled = () => {
      if (LOOK === 'b') {   // (試作) brush strokes lane by lane (each from where it was begun)
        const one1 = [], two1 = []; ids.forEach(id => { const k = id >> 2, li = id & 3, L = lanes[k][li], gl = geo[k].lanes[li], pts = L.from === P.edges[k].a ? gl.pts : gl.pts.slice().reverse(); (P.edges[k].cnt === 2 ? two1 : one1).push({ pts, seed: k * 3.1 + li * .7, u1: 1 }); });
        brushLanes(one1, LW * 1.42, WS); brushLanes(two1, LW * 1.05, WS);
      } else { if (steady1) inkPath(steady1, LW * 1.42, WS, 0); if (steady2) inkPath(steady2, LW * 1.05, WS, 0); }
      // colour-change ink: one path per ink and width, its glyphs in one more
      const grp = {}; inkIds.forEach(id => { const k = id >> 2, li = id & 3, E = P.edges[k], L = lanes[k][li], key = L.ink + (E.cnt === 2 ? 'd' : 's');
        const G = grp[key] || (grp[key] = { L, w: E.cnt === 2 ? LW * 1.05 : LW * 1.42, path: new Path2D(), dots: new Path2D(), list: [] }); addPts(G.path, geo[k].lanes[li].pts); G.list.push({ pts: L.from === E.a ? geo[k].lanes[li].pts : geo[k].lanes[li].pts.slice().reverse(), seed: k * 3.1 + li * .7, u1: 1 }); glyphs(G.dots, geo[k].lanes[li], E, L, G.w); });
      for (const key in grp) { const G = grp[key]; if (LOOK === 'b') brushLanes(G.list, G.w, G.L.S || WS); else inkPath(G.path, G.w, G.L.S || WS, 0); ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fill(G.dots); }
      smarks.forEach(k => chevrons(geo[k].mid, P.edges[k], [255, 255, 255], .85));
    };
    // the layer is repainted when a line settles or comes off, the theme changes, or the colour has moved 6 steps (of 255) on
    // while it glides (after a line, or the clear's run round the theme): the lines still moving, painted on top, carry the exact
    // colour; the next line to settle brings the layer to it. (A point just reached is the pen's, painted on top until its line
    // settles.)
    const ik = sk + '|' + inkIds.join(',') + '|' + tName + '|' + LV + '|' + st.start + '|' + (st.key ? 1 : 0) + '|' + (RM ? 1 : 0);
    const dc = iCol ? Math.max(...wc.map((v, j) => Math.abs(v - iCol[j]))) : 99;
    if (!iEl) settled();
    else if (ik !== iKey || dc >= 6) { iKey = ik; iCol = wc; const g = iEl.getContext('2d'); ctx = g;
      try { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, iEl.width, iEl.height); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
        settled(); for (let i = 0; i < P.N; i++) if (P.deg[i] && !(P.wp[i] >= 0 && !RM) && !(P.key[i] && st.key)) nodeAt(i, NS, false); } finally { ctx = ctx0; }
      bloom(wc); }
    // a line just laid is wet: a light that dries off it
    wetL.forEach(({ g, E, L, wet }) => { strokePts(g.pts); ctx.strokeStyle = `rgba(255,255,255,${.3 * wet})`; ctx.lineWidth = E.cnt === 2 ? LW * 1.05 : LW * 1.42; ctx.stroke(); });
    one.forEach(({ g, E, L, wet }) => inkLane(g, E, L, WS, wet));
    marks.forEach(k => chevrons(geo[k].mid, P.edges[k], [255, 255, 255], .85));
    // every drawn line in one path (the pulses, the bloom and the glint of the clear)
    const ak = st.path.length + '|' + geoV;
    if (ak !== allKey) { allKey = ak; allPath = new Path2D(); st.path.forEach(m => { if (!m.ink) addPts(allPath, geo[m.e].lanes[m.pass - 1].pts); if (m.e2 != null) addPts(allPath, geo[m.e2].lanes[m.pass2 - 1].pts); }); }
    // the sheen of fresh ink: a light running along the line just drawn
    sheen.forEach(s => { const L0 = clamp(s.f * 1.25 - .25, 0, 1), L1 = clamp(s.f * 1.25, 0, 1); if (L1 - L0 <= 0) return; const pts = tracePart(s.g, s.from, s.E, L0, L1); strokePts(pts); ctx.strokeStyle = rgb([255, 255, 255], .6 * (1 - s.f)); ctx.lineWidth = LW * .8; ctx.stroke(); });
    // 3) the live line: ink along the chosen line up to the finger, and a light tether from the pen to the finger
    if (pre && pen && st.head >= 0) {
      const E = P.edges[pre.k], g = geo[pre.k].lanes[pre.lane] || geo[pre.k].mid, h = st.head;
      preShow += (pre.t - preShow) * .65; if (Math.abs(pre.t - preShow) < .002) preShow = pre.t;
      if (pre.back) {
        // rewinding the last line: show it shrinking under the finger
        const L = lanes[pre.k][pre.lane], col = L.ink ? L.col : wc;
        const pts = tracePart(g, HE.other(E, h), E, 1 - pre.t, 1); strokePts(pts); ctx.strokeStyle = rgb(C.line); ctx.lineWidth = LW * 1.5; ctx.stroke();
        strokePts(pts); ctx.strokeStyle = rgb(col, .35); ctx.lineWidth = LW * 1.2; ctx.stroke();
      } else {
        const col = st.ink ? inkCol(st.path.length, st.ink) : wc, w = (E.cnt === 2 ? LW * 1.05 : LW * 1.42) * .96;
        const pts = tracePart(g, h, E, 0, clamp(preShow, 0, 1)); strokePts(pts);
        if (T.dark) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgb(col, .18); ctx.lineWidth = w * 2.2; ctx.stroke(); ctx.restore(); }
        ctx.strokeStyle = rgb(mix(col, [255, 255, 255], .18), .92); ctx.lineWidth = w; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = w * .3; ctx.stroke();
        const tip = pts[pts.length - 1]; ctx.beginPath(); ctx.arc(tip[0], tip[1], LW * .82, 0, 7); ctx.fillStyle = rgb(mix(col, [255, 255, 255], .1)); ctx.fill();
        ctx.beginPath(); ctx.arc(tip[0] - LW * .22, tip[1] - LW * .26, LW * .26, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill();
      }
    }
    if (pen && st.head >= 0) {
      const [hx, hy] = X(P.nodes[st.head]), col = st.ink ? inkCol(st.path.length, st.ink) : wc;
      const gx = pen.px, gy = pen.py;
      const grd = ctx.createLinearGradient(hx, hy, gx, gy); grd.addColorStop(0, rgb(col, .55)); grd.addColorStop(1, rgb(col, .18));
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(gx, gy); ctx.strokeStyle = grd; ctx.lineWidth = LW * 1.05; ctx.stroke();
      ctx.beginPath(); ctx.arc(gx, gy, LW * 1.25, 0, 7); ctx.fillStyle = rgb(col, .18); ctx.fill();
      ctx.beginPath(); ctx.arc(gx, gy, LW * 1.25, 0, 7); ctx.strokeStyle = rgb(col, .3); ctx.lineWidth = 1; ctx.stroke();
    }
    // the pull-back of an unfinished stroke when the finger lifts
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; if (f.k !== 'pull') continue; const a = clamp((t - f.t0) / f.dur, 0, 1); if (a >= 1 || f.head !== st.head) { fx.splice(i, 1); continue; } busy = true;
      const E = P.edges[f.pre.k], g = geo[f.pre.k].lanes[f.pre.lane] || geo[f.pre.k].mid, pts = tracePart(g, f.head, E, 0, f.pre.t * (1 - ease.out3(a))); if (pts.length < 2) continue; strokePts(pts); ctx.strokeStyle = rgb(st.ink ? inkCol(0, st.ink) : wc, .7 * (1 - a)); ctx.lineWidth = LW * 1.3; ctx.stroke(); }
    // 4) points: glazed beads. A point the line has passed takes the line's colour (a little deeper on the light boards)
    // (a dead end's light runs over the points: then every point is painted on top)
    const act = iEl && !(deadFx && t - deadFx.t0 < 2600) ? new Set() : null;
    if (act) {
      if (st.head >= 0) act.add(st.head);
      one.forEach(o => { act.add(o.E.a); act.add(o.E.b); }); wetL.forEach(o => { act.add(o.E.a); act.add(o.E.b); });
      if (pre) { const E = P.edges[pre.k]; act.add(E.a); act.add(E.b); }
      fx.forEach(f => { if (f.k === 'pull') { const E = P.edges[f.pre.k]; act.add(E.a); act.add(E.b); } });
      for (let i = 0; i < P.N; i++) if (nodeFx[i] || (P.wp[i] >= 0 && !RM) || (P.key[i] && st.key)) act.add(i);
    }
    for (let i = 0; i < P.N; i++) if (P.deg[i] && (!act || act.has(i)) && nodeAt(i, NS, true)) busy = true;
    if (P.rules.vx) vxMarks(t);
    // the pen: a soft halo, a ring, and a fine outer ring that breathes
    if (st.head >= 0 && !cleared) {
      const [x, y] = X(P.nodes[st.head]), col = st.ink ? (st.ink === 1 ? C.pot1 : C.pot2) : st.path.length ? wc : C.glow;
      const idle = t - lastAct, br = idle < 5000 && !RM ? .5 + .5 * Math.sin(t / 380) : .5; if (idle < 5000 && !RM) busy = true;
      const R = NR * (2.15 + .18 * br) * (P.pot[st.head] ? 1.25 : 1);
      const gr = ctx.createRadialGradient(x, y, NR * .6, x, y, R * 1.3); gr.addColorStop(0, rgb(col, .3)); gr.addColorStop(.7, rgb(col, .08)); gr.addColorStop(1, rgb(col, 0));
      ctx.beginPath(); ctx.arc(x, y, R * 1.3, 0, 7); ctx.fillStyle = gr; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.strokeStyle = rgb(col, .5 + .2 * br); ctx.lineWidth = Math.max(1.5, LW * .32); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, R * (1.28 + .08 * br), 0, 7); ctx.strokeStyle = rgb(col, .1 + .14 * br); ctx.lineWidth = 1; ctx.stroke();
      if (deadFx) { const a = clamp((t - deadFx.t0) / 2400, 0, 1); for (let j = 0; j < 3; j++) { const q = clamp(a * 3 - j, 0, 1); if (q <= 0 || q >= 1) continue; ctx.beginPath(); ctx.arc(x, y, R * (1 + q * 1.1), 0, 7); ctx.strokeStyle = rgb(mix(col, [255, 170, 60], .6), .5 * (1 - q)); ctx.lineWidth = LW * .4; ctx.stroke(); } }
    }
    // 5) hint: a comet circling the start point, and a ghost brush drawing the next line again and again
    if (hintFx) {
      busy = true; const a = (t - hintFx.t0) / 1000;
      if (hintFx.start != null && (st.head < 0 || hintFx.lift)) { const [x, y] = X(P.nodes[hintFx.start]), R = NR * 2.7 + (RM ? 0 : Math.sin(a * 3) * NR * .2);
        const hg = ctx.createRadialGradient(x, y, NR, x, y, R * 1.35); hg.addColorStop(0, rgb(C.glow, .22)); hg.addColorStop(1, rgb(C.glow, 0)); ctx.beginPath(); ctx.arc(x, y, R * 1.35, 0, 7); ctx.fillStyle = hg; ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.strokeStyle = rgb(C.glow, .22); ctx.lineWidth = LW * .3; ctx.stroke();
        if (!RM) { const h0 = a * 3.2; ctx.beginPath(); ctx.arc(x, y, R, h0 - 1.7, h0); ctx.strokeStyle = rgb(C.glow, .9); ctx.lineWidth = LW * .45; ctx.stroke(); ctx.beginPath(); ctx.arc(x + Math.cos(h0) * R, y + Math.sin(h0) * R, LW * .42, 0, 7); ctx.fillStyle = rgb(mix(C.glow, [255, 255, 255], .5)); ctx.fill(); } }
      const n = hintFx.next;
      if (n && (st.head === n.from || (st.head < 0 && hintFx.start === n.from)) && st.rem[n.e] > 0) {
        const E = P.edges[n.e], g = geo[n.e].lanes[E.cnt - st.rem[n.e]] || geo[n.e].mid, q = RM ? .6 : (a % 1.5) / 1.5;
        const grow = ease.inOut(clamp(q / .55, 0, 1)), fade = q > .75 ? 1 - (q - .75) / .25 : 1;
        const pts = tracePart(g, n.from, E, 0, Math.max(.02, grow)); strokePts(pts);
        ctx.strokeStyle = rgb(C.glow, .3 * fade); ctx.lineWidth = LW * 1.35; ctx.stroke();
        ctx.strokeStyle = rgb(mix(C.glow, [255, 255, 255], .4), .55 * fade); ctx.lineWidth = LW * .4; ctx.stroke();
        const tip = pts[pts.length - 1]; ctx.beginPath(); ctx.arc(tip[0], tip[1], LW * .6, 0, 7); ctx.fillStyle = rgb(mix(C.glow, [255, 255, 255], .45), .95 * fade); ctx.fill();
      } else if (!(hintFx.start != null && (st.head < 0 || (hintFx.lift && HE.canLift(P, st, hintFx.start))))) hintFx = null;
    }
    // 6) effects
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i]; if (f.k === 'pull') continue;
      const a = (t - f.t0) / f.dur; if (a < 0) { busy = true; continue; } if (a >= 1) { fx.splice(i, 1); continue; } busy = true;
      if (f.k === 'ripple') { const e = ease.out3(a), r = f.r0 + (f.r1 - f.r0) * e; ctx.beginPath(); ctx.arc(f.x, f.y, Math.max(.1, r), 0, 7); ctx.strokeStyle = rgb(f.col, (f.inward ? .5 : .55) * (1 - a) * (1 - a * .3)); ctx.lineWidth = Math.max(.5, f.w * (1 - a * .7)); ctx.stroke(); }
      else if (f.k === 'flash') {   // a burst of light in the new colour, quick in and out
        const e = Math.sin(Math.PI * Math.min(1, a * 1.4)), R = Math.max(unit * 1.3, LW * 9) * (.6 + .5 * ease.out3(a));
        ctx.save(); ctx.globalCompositeOperation = T.dark ? 'lighter' : 'source-over';
        const gr = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, R); gr.addColorStop(0, rgb(mix(f.col, [255, 255, 255], .55), .75 * e)); gr.addColorStop(.35, rgb(f.col, .35 * e)); gr.addColorStop(1, rgb(f.col, 0));
        ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, 7); ctx.fillStyle = gr; ctx.fill(); ctx.restore(); }
      else if (f.k === 'drop') {   // a drop of ink flung off the point: a short streak that thins and slows
        const e = ease.out3(a), e0 = ease.out3(Math.max(0, a - .12)), x = f.x + f.vx * e * 3.2, y = f.y + f.vy * e * 3.2, x0 = f.x + f.vx * e0 * 3.2, y0 = f.y + f.vy * e0 * 3.2;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.strokeStyle = rgb(f.col, .85 * (1 - a)); ctx.lineWidth = f.r * 2 * (1 - a * .6); ctx.stroke(); }
      else if (f.k === 'spark') {   // a four-pointed glint that opens and turns
        const s = Math.sin(Math.PI * a) * f.s, S = sprites(); if (s < .5) continue;
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot + a * .9); ctx.globalAlpha = Math.min(1, Math.sin(Math.PI * a) * 1.3); if (T.dark) ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(S.star, -s, -s, s * 2, s * 2); ctx.restore(); }
      else if (f.k === 'sweep') {
        // a bright bead running the whole stroke in the order it was drawn, a comet's tail of light behind it
        const n = st.path.length, pos = ease.inOut(a) * n, seg = Math.min(n - 1, Math.floor(pos)), m = st.path[seg]; if (!m) continue;
        const E = P.edges[m.e], g = geo[m.e].lanes[m.pass - 1], q = pos - seg, p = pointAt(g, m.from, E, q);
        ctx.save(); ctx.globalCompositeOperation = T.dark ? 'lighter' : 'source-over';
        for (let j = Math.max(0, seg - 2); j <= seg; j++) { const mm = st.path[j], EE = P.edges[mm.e], gg = geo[mm.e].lanes[mm.pass - 1], t1 = j < seg ? 1 : q; const pts = tracePart(gg, mm.from, EE, 0, t1); if (pts.length < 2) continue; const k3 = 1 - (seg - j + (1 - t1) * .5) / 3; strokePts(pts); ctx.strokeStyle = `rgba(255,255,255,${.5 * k3})`; ctx.lineWidth = LW * (.35 + .4 * k3); ctx.stroke(); }
        const gr = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], LW * 4.2); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.3, rgb(mix(wc, [255, 255, 255], .5), .55)); gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.beginPath(); ctx.arc(p[0], p[1], LW * 4.2, 0, 7); ctx.fillStyle = gr; ctx.fill();
        ctx.restore();
      } else if (f.k === 'pulse') {
        // a turn of colour: the whole line lights up in its new colour, a quick swell and fade (one path for all the lines)
        const g = Math.sin(Math.PI * clamp(a, 0, 1)) * (1 - a * .4) * (f.soft ? .6 : 1);
        ctx.save(); ctx.globalCompositeOperation = T.dark ? 'lighter' : 'source-over';
        ctx.strokeStyle = rgb(mix(wc, [255, 255, 255], .3), (T.dark ? .18 : .3) * g); ctx.lineWidth = LW * (1.5 + 2.6 * g); ctx.stroke(allPath);
        ctx.strokeStyle = rgb([255, 255, 255], .5 * g); ctx.lineWidth = LW * .45; ctx.stroke(allPath);
        ctx.restore();
      } else if (f.k === 'bloom') {
        // the whole figure glows once, then settles
        const g = Math.sin(Math.PI * clamp(a, 0, 1)) * (1 - a * .3);
        ctx.save(); ctx.globalCompositeOperation = T.dark ? 'lighter' : 'source-over';
        ctx.strokeStyle = rgb(mix(wc, [255, 255, 255], .35), (T.dark ? .14 : .26) * g); ctx.lineWidth = LW * (1.6 + 3.4 * g); ctx.stroke(allPath);
        ctx.strokeStyle = rgb([255, 255, 255], .5 * g); ctx.lineWidth = LW * .5; ctx.stroke(allPath);
        st.path.forEach(m => { if (!m.ink) return; const L = lanes[m.e][m.pass - 1], pp = pathOf(geo[m.e].lanes[m.pass - 1].pts); ctx.strokeStyle = rgb(mix(L.col, [255, 255, 255], .35), .26 * g); ctx.lineWidth = LW * (1.6 + 3.4 * g); ctx.stroke(pp); });
        ctx.restore();
      } else if (f.k === 'glint') {
        // the finish: a band of light slides across the lacquered figure, upper left to lower right (one stroke, one gradient)
        const c = -.25 + 1.5 * ease.inOut(a), x0 = BB[0] - LW * 4, y0 = BB[1] - LW * 4, x1 = BB[2] + LW * 4, y1 = BB[3] + LW * 4;
        const gr = ctx.createLinearGradient(x0, y0, x1, y1), A = T.dark ? .55 : .75;
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(clamp(c - .14, 0, 1), 'rgba(255,255,255,0)'); gr.addColorStop(clamp(c, 0, 1), `rgba(255,255,255,${c >= 0 && c <= 1 ? A : 0})`); gr.addColorStop(clamp(c + .14, 0, 1), 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.save(); ctx.translate(-LW * .1, -LW * .14); ctx.strokeStyle = gr; ctx.lineWidth = LW * .6; ctx.stroke(allPath); ctx.restore();
      }
    }
    return busy || fx.length > 0;
  }
  // frame-time stats for the tests (window.__hitoFrames)
  function frames() { const d = []; for (let i = 1; i < frameT.length; i++) if (frameT[i] >= 0 && frameT[i - 1] >= 0) d.push(frameT[i] - frameT[i - 1]); return d; }
  const hlat = [];

  const ro = window.ResizeObserver ? new ResizeObserver(() => { if (P) { layout(); kick(); } }) : null; if (ro) ro.observe(cv);
  return {
    load, undo, reset, setTheme, setPalette, get palette() { return LV; }, progCol, get inkColor() { return progCol(shownP(now())); }, showHint, kick, frames, latency: () => lat.slice(), handlerLatency: () => hlat.slice(), clearStats() { lat.length = 0; frameT.length = 0; hlat.length = 0; },
    resize() { if (P) { layout(); kick(); } },
    get state() { return st; }, get puzzle() { return P; }, get cleared() { return cleared; }, get penActive() { return !!pen; },
    set frozen(v) { frozen = v; }, get frozen() { return frozen; },
    // tests and the rules tour: where a point is on screen
    nodeXY(i) { const r = cv.getBoundingClientRect(), [x, y] = X(P.nodes[i]); return [r.left + x, r.top + y]; },
    get metrics() { return { LW, NR, SNAP, START_R, unit }; },
    clearHint() { hintFx = null; kick(); },
    // a pen driven by code (the home screen's demo): local coordinates; 'down' | 'move' | 'up'
    synth(type, x, y) {
      if (!P) return;
      if (type === 'down') { if (frozen) return; const v = nearestNode(x, y, START_R); if (v < 0) return; if (st.head !== v) startAt(v); pen = { id: -1, x, y, lx: x, ly: y, px: x, py: y }; }
      else if (type === 'move' && pen) { feed(x, y); pen.x = pen.px = x; pen.y = pen.py = y; }
      else if (type === 'up') up();
      lastAct = now(); kick();
    },
    localXY(i) { return X(P.nodes[i]); },
    lanePts(k, from) { const E = P.edges[k], g = geo[k].mid; return from === E.a ? g.pts.slice() : g.pts.slice().reverse(); },
    destroy() { if (ro) ro.disconnect(); cancelAnimationFrame(raf); if (tint) tint.forEach(d => d.remove()); if (gEl) { gEl.remove(); iEl.remove(); } },
  };
}
// a still picture of a figure (level cards, theme tiles): lines in the theme's grey, the first `ink` fraction of a solution inked
function thumb(cv, P, theme, o = {}) {
  // o.at = { x, y, w, h, d }: draw into that box of an already sized canvas (the LEVEL complete grid: one canvas for twenty figures)
  const T = THEMES[theme] || THEMES.leaf, c = cv.getContext('2d'), r = o.at ? null : cv.getBoundingClientRect(), d = o.at ? o.at.d : Math.min(window.devicePixelRatio || 1, 2);
  const W = o.at ? o.at.w : o.w || r.width || 80, Hh = o.at ? o.at.h : o.h || r.height || 80;
  if (o.at) { c.setTransform(d, 0, 0, d, o.at.x * d, o.at.y * d); c.clearRect(0, 0, W, Hh); }
  else { cv.width = Math.round(W * d); cv.height = Math.round(Hh * d); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, Hh); }
  if (o.bg) { c.fillStyle = T.bg; c.fillRect(0, 0, W, Hh); }
  const xs = P.nodes.map(p => p[0]), ys = P.nodes.map(p => p[1]);
  P.edges.forEach(E => { if (E.q) { xs.push((P.nodes[E.a][0] + 2 * E.q[0] + P.nodes[E.b][0]) / 4); ys.push((P.nodes[E.a][1] + 2 * E.q[1] + P.nodes[E.b][1]) / 4); } });
  const mx = Math.min(...xs), Mx = Math.max(...xs), my = Math.min(...ys), My = Math.max(...ys), pad = o.pad != null ? o.pad : Math.min(W, Hh) * .13;
  const s = Math.min((W - 2 * pad) / Math.max(1, Mx - mx), (Hh - 2 * pad) / Math.max(1, My - my)), ox = (W - (Mx - mx) * s) / 2 - mx * s, oy = (Hh - (My - my) * s) / 2 - my * s;
  const X = p => [p[0] * s + ox, p[1] * s + oy], lw = Math.max(1.6, Math.min(W, Hh) * (o.lw || .035));
  const path = E => { const a = X(P.nodes[E.a]), b = X(P.nodes[E.b]); c.beginPath(); c.moveTo(a[0], a[1]); if (E.q) { const q = X(E.q); c.quadraticCurveTo(q[0], q[1], b[0], b[1]); } else c.lineTo(b[0], b[1]); };
  c.lineCap = 'round'; c.lineJoin = 'round';
  const inked = new Set();
  const ord = new Map(); let tot = 1;
  if (o.ink >= 1 && o.fast) {
    // a whole figure in a hurry (the LEVEL complete grid): no solving — the lines take the journey's colours in the order a walk
    // through the figure reaches them, which reads the same at this size
    const seen = new Set(), q = [0]; let i = 0; seen.add(0); tot = P.edges.length;
    while (q.length) { const v = q.shift(); P.adj[v].forEach(k => { if (!ord.has(k)) { ord.set(k, i++); inked.add(k); } const w = P.edges[k].a === v ? P.edges[k].b : P.edges[k].a; if (!seen.has(w)) { seen.add(w); q.push(w); } }); }
    P.edges.forEach((E, k) => { if (!ord.has(k)) { ord.set(k, i++); inked.add(k); } });
  } else if (o.ink) { const sol = HE.solve(P, { budget: 30000 }); if (sol) { tot = sol.path.length; sol.path.slice(0, Math.round(sol.path.length * o.ink)).forEach((m, i) => { inked.add(m.e); ord.set(m.e, i); }); } }
  const lut = journey(THEMES[theme] ? theme : 'leaf', o.pal);
  // the inked lines are one colour: the journey's colour at the part drawn (the whole line's colour, as on the board)
  const ic = rgb(lutAt(lut, clamp(o.ink || 0, 0, 1)));
  P.edges.forEach((E, k) => { path(E); c.strokeStyle = inked.has(k) ? ic : (E.col ? (E.col === 1 ? T.pot1 : T.pot2) + '88' : T.line); c.lineWidth = inked.has(k) ? lw * 1.35 : lw; if (!inked.has(k) && (E.hid || E.gate)) c.setLineDash(E.hid ? [lw * .4, lw * 1.6] : [lw * 1.4, lw]); c.stroke(); c.setLineDash([]); });
  // the variant marks, small: warp points in their pair's colour, the key gold, go-straight points square, numbered lines as small
  // rings like the board's number badges (filled dark dots read as extra points, 2026-12-02)
  P.edges.forEach(E => { if (!E.ord) return; const a = X(P.nodes[E.a]), b = X(P.nodes[E.b]), q = E.q ? X(E.q) : null, m = q ? [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4] : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.beginPath(); c.arc(m[0], m[1], lw * 1.35, 0, 7); c.fillStyle = T.dark ? '#1f2633' : '#fff'; c.fill(); c.lineWidth = Math.max(1, lw * .45); c.strokeStyle = T.dark ? '#e8ecf4' : '#2c3440'; c.stroke(); });
  let wn = 0; const wpI = P.wp ? P.wp.map(() => -1) : []; if (P.wp) P.wp.forEach((b2, a2) => { if (b2 > a2) { wpI[a2] = wpI[b2] = wn++; } });
  P.nodes.forEach((p, i) => { if (!P.deg[i]) return; const [x, y] = X(p);
    if (P.str && P.str[i]) { const q = lw * 1.7; c.fillStyle = T.node; c.fillRect(x - q, y - q, q * 2, q * 2); return; }
    const vxc = P.wp && P.wp[i] >= 0 ? (wpI[i] % 2 ? '#14b8a6' : '#8b5cf6') : P.key && P.key[i] ? '#e0a100' : null;
    c.beginPath(); c.arc(x, y, lw * (P.pot[i] || vxc ? 1.6 : 1.05), 0, 7); c.fillStyle = vxc || (P.pot[i] ? (P.pot[i] === 1 ? T.pot1 : T.pot2) : T.node); c.fill(); });
}
window.HitoBoard = { create, THEMES, SCENES, sceneOf, thumb, journey, stops, loop, PALETTES, palOfStage, palOfDaily, lutAt, edgeOf, ZONES };
})();
