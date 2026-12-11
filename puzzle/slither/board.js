/* SlitherBoard — the board of すうじループ: one canvas (plus a blurred bloom layer behind it), the numbers, the lines and the
   × marks, the pen and every effect.
   SlitherBoard.create(canvas, opts) → board
     opts: { theme (a scene), mini (the rules tour), sound (SlitherSound), haptics, topGap(), onMove(ev), onDone(), onStart() }
     board.load(P [, marks]) · undo() · reset() · showHint(h) · setTheme(scene) · setPalette(k) · setMode('line'|'x') · marks
   Input: tap an edge — PC: left click line on/off, right click × on/off; touch: empty → line → × → empty (or × mode).
   Drag from point to point to draw a run of lines (starting on a line erases instead; right drag / × mode paints ×);
   going back along the drag takes the last edge back. One tap or one drag is one step of undo.
   The canvas is redrawn only while something moves (a drag, an animation) — idle costs nothing. */
(function () {
'use strict';
const HE = window.SlitherEngine;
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
  // (2026-12-04 レビュー「純黄・マゼンタ・黄緑など原色寄り」) every colour a little dusty: the chroma down by a third, and the yellows /
  // yellow-greens (where a little chroma already looks loud) further, a shade darker — mineral pigments rather than neon. This is the
  // one place every picture takes its colours from (the board, the clear, the hero, the thumbnails, the swatches)
  const hh = ((h % 360) + 360) % 360, yel = hh > 70 && hh < 135 ? 1 - Math.abs(hh - 102) / 33 : 0;
  C *= .66 - .2 * yel; if (yel) L = Math.min(L, .86 - .06 * yel);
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
const RMQ = { matches: false };   // effects follow the game's own settings, never the OS reduced-motion flag (claude/game-conventions.md)
// ---------------------------------------------------------- the board
// the numbers: Jost (latin digits) in every language
const NUMFONT = '"Jost", "Zen Maru Gothic", system-ui, sans-serif';
const CORAL = [232, 132, 118];
const calm = c => { const y = c[0] * .2126 + c[1] * .7152 + c[2] * .0722; return c.map(v => (v + (y - v) * .3) * .93); };
// how strong the neon is (2026-12-05: two versions for the user to compare): 0 = the calm look (default), 1 = the white core and the soft
// glow halfway back to the first neon (the colours stay as muted as now). Try it with ?neon=1 in the address.
const NEON = (() => { try { const q = new URLSearchParams(location.search).get('neon'); return q != null ? Math.max(0, Math.min(1, +q || 0)) : (window.SLIT_NEON != null ? window.SLIT_NEON : 1); } catch (e) { return 1; } })();
const NV = (calm, mid) => calm + (mid - calm) * NEON;
/* (2026-12-06 ユーザー「すうじループ、相変わらず成功すると演出後止まります&他のボタンも押せません」 iPhone Safari) the sound and the
   haptics never stop the game: a sound call that throws (iPhone's audio can be in odd states after another app, a call, the share
   sheet …) used to break off finish() before it set the clear card's timer — the loop shone, the card never came, the board stayed
   frozen. Every call into the sound object goes through safeSound (an error is noted in the error log and the game goes on). */
const ERRK = 'aicoding-slither-errlog';
function logErr(where, e) {
  try { const L = JSON.parse(localStorage.getItem(ERRK) || '[]'), m = String((e && e.message) || e || '?').slice(0, 240), st = String((e && e.stack) || '').split('\n').slice(0, 4).join(' | ').slice(0, 500);
    L.push({ t: new Date().toISOString(), w: String(where).slice(0, 40), m, st }); localStorage.setItem(ERRK, JSON.stringify(L.slice(-12))); } catch (er) {}
  try { console.error('[slither] ' + where, e); } catch (er) {}
}
function safeSound(S) {
  if (!S || S.__safe) return S || null;
  if (typeof Proxy !== 'function') return S;
  const fns = new Map();
  return new Proxy(S, {
    get(t, k) {
      if (k === '__safe') return true;
      let v; try { v = t[k]; } catch (e) { logErr('sound.' + String(k), e); return undefined; }
      if (typeof v !== 'function') return v;
      let w = fns.get(k); if (!w || w.f !== v) { w = function () { try { return v.apply(t, arguments); } catch (e) { logErr('sound.' + String(k), e); return undefined; } }; w.f = v; fns.set(k, w); }
      return w;
    },
    set(t, k, v) { try { t[k] = v; } catch (e) { logErr('sound.set ' + String(k), e); } return true; },
  });
}
function create(cv, opts = {}) {
  const ctx = cv.getContext('2d', { alpha: true });
  let P = null, M = null;           // the puzzle, the marks (0 empty, 1 line, 2 ×)
  let hist = [], cleared = false, frozen = false, mode = 'line';
  let tName = SCENES[opts.theme] ? opts.theme : 'night', T = SCENES[tName], C = {}, LV = -1, LUT = null, LOOP = null;
  const setColors = () => { C = {}; for (const k in T) if (typeof T[k] === 'string') C[k] = hex2rgb(T[k]); LUT = journey(tName, LV, true); LOOP = loop(tName, LV, true); };
  setColors();
  let tr = false, W = 0, Hh = 0, dpr = 1, u = 40, ox = 0, oy = 0, LW = 5, DR = 3;
  let retryN = 0, raf = 0, frameT = [], drawMs = [], lastF = null, lastAct = 0;
  const fx = [];                     // effects: { k: kind, t0, dur, … }
  const eAnim = new Map();           // edge → { t0, from (0|1: which end it grows from), add (true) / remove (false), v (old value) }
  const cluePop = new Map();         // cell → t0 (a number just satisfied)
  let inkP = 0, inkA = null, hintFx = null, clearT = 0, clearOrder = null;
  let pen = null;                    // an active pointer: { id, x0, y0, x, y, drag, dot, stack, act, changes, button, touch }
  const hap = ms => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} };
  const snd = safeSound(opts.sound);

  // bloom: a second canvas behind the board at half size, blurred by CSS (works in every browser, iPhone Safari included) — the
  // soft neon around the lines and the lit points; redrawn only when the lines or their colour change
  let bEl = null;
  if (!opts.mini && cv.parentNode) {
    bEl = document.createElement('canvas'); bEl.className = 'sl-bloom'; bEl.setAttribute('aria-hidden', 'true');
    cv.parentNode.insertBefore(bEl, cv);
  }
  function placeLayers() {
    if (!bEl) return;
    const s = bEl.style; s.position = 'absolute'; s.left = cv.offsetLeft + 'px'; s.top = cv.offsetTop + 'px'; s.width = W + 'px'; s.height = Hh + 'px';
    s.pointerEvents = 'none'; s.mixBlendMode = 'screen'; s.filter = `blur(${Math.max(3, Math.round(LW * 1.25))}px)`; s.opacity = String(NV(.32, .55));
    bEl.width = Math.max(1, Math.round(W / 2)); bEl.height = Math.max(1, Math.round(Hh / 2));
    bloomKey = '';
  }

  // ---------------------------------------------------------------- layout
  function layout() {
    const r = cv.getBoundingClientRect(); W = r.width; Hh = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, opts.mini ? 2 : 3);   // iPhone (3×): the numbers and tubes crisp; redrawn only on change
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(Hh * dpr));
    if (!P || W < 40 || Hh < 40) { u = 0; placeLayers(); return; }
    // a phone held sideways: a tall board turns a quarter (its columns become rows) so the cells use the long side, the margins thin
    tr = !opts.mini && W > Hh * 1.15 && P.h > P.w && innerWidth > innerHeight;   // (an upright phone's card hugs the board: never turned there)
    const side = !opts.mini && Hh < 460 && W > Hh;
    const pad = opts.mini ? 14 : side ? 6 : W < 420 ? 9 : clamp(Math.min(W, Hh) * .05, 14, 40);   // a narrow phone: thin margins, the cells as wide as can be
    const top = Math.max(pad, opts.topGap ? (+opts.topGap() || 0) : 0);
    const gw = tr ? P.h : P.w, gh = tr ? P.w : P.h;
    u = Math.min((W - pad * 2) / gw, (Hh - pad - top) / gh);
    u = Math.min(u, opts.mini ? ((typeof opts.uMax === 'function' ? opts.uMax() : opts.uMax) || 64) : Math.max(70, Math.min(W, Hh) / 7.5));
    ox = (W - u * gw) / 2; oy = top + (Hh - pad - top - u * gh) / 2;
    LW = clamp(u * .105, opts.mini ? 3 : 3.2, 9.5);
    DR = clamp(u * .055, 2.2, 5);
    placeLayers();
  }
  const S2 = (gx, gy) => tr ? [ox + gy * u, oy + gx * u] : [ox + gx * u, oy + gy * u];       // grid → screen (tr: the board turned)
  const G2 = (x, y) => tr ? [(y - oy) / u, (x - ox) / u] : [(x - ox) / u, (y - oy) / u];      // screen → grid
  const cellTL = c => tr ? [ox + Math.floor(c / P.w) * u, oy + (c % P.w) * u] : [ox + (c % P.w) * u, oy + Math.floor(c / P.w) * u];
  const PX = p => { const w1 = P.w + 1; return S2(p % w1, Math.floor(p / w1)); };
  const edgePts = e => { const G = P.G; return [PX(G.edgeP[e * 2]), PX(G.edgeP[e * 2 + 1])]; };
  const cellXY = c => S2(c % P.w + .5, Math.floor(c / P.w) + .5);

  // ---------------------------------------------------------------- the ink colour (one colour for the whole loop, from progress)
  let solLen = 1;
  const lines = () => { let n = 0; for (let e = 0; e < M.length; e++) if (M[e] === 1) n++; return n; };
  const target = () => P ? clamp(lines() / solLen, 0, 1) : 0;
  function inkTo(snap) { const p1 = target(); if (snap) { inkP = p1; inkA = null; return; } const p0 = shownP(now()); if (Math.abs(p1 - p0) < 1e-6) return; inkA = { t0: now(), p0, p1, dur: clamp(220 + Math.abs(p1 - p0) * 900, 220, 380) }; }
  function shownP(t) { if (!inkA) return inkP; const a = clamp((t - inkA.t0) / inkA.dur, 0, 1); inkP = inkA.p0 + (inkA.p1 - inkA.p0) * ease.out3(a); if (a >= 1) inkA = null; return inkP; }
  const progCol = p => lutAt(LUT, p);
  let zone = 0;

  // ---------------------------------------------------------------- state changes
  function load(p, marks) {
    P = p; M = new Uint8Array(P.G.nE); if (marks) for (let e = 0; e < M.length; e++) M[e] = P.G.exist[e] ? marks[e] : 0;
    hist = []; cleared = false; frozen = false; fx.length = 0; eAnim.clear(); cluePop.clear(); hintFx = null; clearT = 0; clearOrder = null; pen = null;
    const sol = HE.solution(P); solLen = 0; for (const v of sol) solLen += v; solLen = Math.max(1, solLen);
    facts = null; layout(); inkTo(true); zone = zoneOf(target()); prevMet = new Set(HE.metClues(P, M)); bloomKey = '';
    fx.push({ k: 'intro', t0: now(), dur: 520 });
    kick();
    if (marks && HE.isDone(P, M)) { cleared = true; frozen = true; }
  }
  let prevMet = new Set();
  // apply a list of changes [[e, old, new] …] as one action (kept for undo unless replaying)
  function apply(changes, why, from) {
    if (!changes.length) return;
    const t = now();
    for (const [e, o, n] of changes) {
      M[e] = n;
      if (n === 1 || o === 1) eAnim.set(e, { t0: t, add: n === 1, from: from && from.get ? (from.get(e) || 0) : 0, old: o });
      if (n === 2 || o === 2) eAnim.set(e + 1e6, { t0: t, add: n === 2 });
    }
    after(why, changes);
  }
  function after(why, changes) {
    facts = null;
    if (why !== 'demo' && hintFx) hintFx = null;
    // numbers that just became satisfied pop; broken ones (or a branch) get a soft warning
    const met = new Set(HE.metClues(P, M));
    let popped = 0; met.forEach(c => { if (!prevMet.has(c)) { cluePop.set(c, now()); popped++; } }); prevMet = met;
    const p0 = target(); inkTo(false);
    const z = zoneOf(target());
    if (why !== 'undo' && why !== 'reset' && z > zone && z < ZONES) { if (snd && snd.shift) snd.shift(z); fx.push({ k: 'turn', t0: now(), dur: 640 }); hap([8, 30, 8]); }
    zone = z;
    const bad = HE.badClues(P, M).length + HE.badPoints(P, M).length;
    if (bad && why !== 'undo') { if (snd && snd.dead && !afterBad) snd.dead(); }
    afterBad = bad;
    if (popped && snd && why !== 'demo') { if (snd.met) snd.met(); else if (snd.tap) snd.tap(); }
    bloomKey = '';
    if (opts.onMove) { try { opts.onMove({ type: why, changes }); } catch (e) { logErr('onMove', e); } }
    if (!cleared && HE.isDone(P, M)) { try { finish(); } catch (e) { logErr('finish', e); } }
    kick();
  }
  let afterBad = 0;
  function commit(changes, why, from) { if (!changes.length) return; hist.push(changes); apply(changes, why, from); }
  function undo() {
    if (frozen || !hist.length) return false;
    const ch = hist.pop(); apply(ch.map(([e, o, n]) => [e, n, o]).reverse(), 'undo');
    if (snd && snd.back) snd.back(Math.max(0, lines() - 1), solLen);
    hap(6); return true;
  }
  function reset() {
    if (frozen) return;
    const ch = []; for (let e = 0; e < M.length; e++) if (M[e]) ch.push([e, M[e], 0]);
    if (!ch.length) return; commit(ch, 'reset');
  }
  function finish() {
    cleared = true; frozen = true; clearT = now(); pen = null;
    // the clear card's timer first: nothing after this line (sound, haptics, the light round the loop) can keep the card away
    setTimeout(() => { if (cleared && opts.onDone) { try { opts.onDone(); } catch (e) { logErr('onDone', e); } } }, opts.mini ? 500 : 900);
    // the loop's edges in walking order (for the light that runs round it)
    const G = P.G, used = new Uint8Array(M.length), order = []; let start = -1;
    for (let e = 0; e < M.length; e++) if (M[e] === 1) { start = e; break; }
    if (start >= 0) {
      let e = start, p = G.edgeP[e * 2 + 1], from = G.edgeP[e * 2];
      for (let guard = 0; guard < M.length; guard++) {
        used[e] = 1; order.push([e, from]);
        let nx = -1; for (const f of G.ptList[p]) if (f !== e && M[f] === 1 && !used[f]) { nx = f; break; }
        if (nx < 0) break; from = p; p = G.edgeP[nx * 2] === p ? G.edgeP[nx * 2 + 1] : G.edgeP[nx * 2]; e = nx;
      }
    }
    clearOrder = order;
    // the inside of the loop (cells), for the soft fill
    try { const C2 = HE.colours(P, { E: M.map(v => v === 1 ? 1 : 2), X: [] });
      inside = []; if (C2) { const outR = C2.find(G.OUT), outP = C2.par(G.OUT); for (let c = 0; c < G.nC; c++) if (G.act[c] && (C2.find(c) !== outR || (C2.par(c) ^ outP))) inside.push(c); } } catch (e) { inside = []; logErr('finish.inside', e); }
    try { if (snd && snd.clear) snd.clear(solLen); } catch (e) { logErr('finish.sound', e); }
    hap([14, 40, 22]);
    kick();
  }
  let inside = [];
  // caches: the still parts (guide lines, the unlit points) and the numbers are drawn once into canvases and stamped each frame;
  // the per-marks facts (lines at each point, broken / met numbers) are worked out when the marks change, not per frame
  let stillC = null, stillKey = '', numC = null, numKey = '', facts = null;
  const mkC = () => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * dpr)); c.height = Math.max(1, Math.round(Hh * dpr)); return c; };
  function getFacts() {
    if (facts) return facts;
    const G = P.G, deg = new Uint8Array(G.nP); for (let e = 0; e < M.length; e++) if (M[e] === 1) { deg[G.edgeP[e * 2]]++; deg[G.edgeP[e * 2 + 1]]++; }
    facts = { deg, bad: new Set(HE.badClues(P, M)) }; return facts;
  }
  function stillLayer() {
    const key = W + 'x' + Hh + ':' + dpr + ':' + tName + ':' + u.toFixed(2) + ':' + ox.toFixed(1) + ':' + oy.toFixed(1) + (tr ? 't' : '');
    if (stillC && key === stillKey) return stillC;
    stillKey = key; stillC = mkC(); const c = stillC.getContext('2d'), G = P.G; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (G.mask) { c.fillStyle = rgb(C.line, .16); for (let cc = 0; cc < G.nC; cc++) if (G.act[cc]) { const [x, y] = cellTL(cc); c.fillRect(x + .5, y + .5, u - 1, u - 1); } }
    c.strokeStyle = rgb(C.line, .55); c.lineWidth = Math.max(1, u * .018); c.setLineDash([Math.max(1.5, u * .04), Math.max(3, u * .1)]); c.lineCap = 'round'; c.beginPath();
    for (let e = 0; e < G.nE; e++) { if (!G.exist[e]) continue; const [a, b] = edgePts(e); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
    c.stroke(); c.setLineDash([]);
    c.fillStyle = rgb(calm(mix(C.node, [200, 205, 210], .45)), .62);
    for (let q = 0; q < G.nP; q++) { if (!G.ptList[q].length) continue; const [x, y] = PX(q); c.beginPath(); c.arc(x, y, DR, 0, 7); c.fill(); }
    return stillC;
  }
  function numLayer() {
    const f = getFacts(), key = stillKey + ':' + [...prevMet].join(',') + '|' + [...f.bad].join(',') + (cleared ? 'c' : '');
    if (numC && key === numKey) return numC;
    numKey = key; numC = numC && numC.width === Math.round(W * dpr) && numC.height === Math.round(Hh * dpr) ? numC : mkC();
    const c = numC.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, numC.width, numC.height); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${Math.round(u * .54)}px ${NUMFONT}`;
    for (let cc = 0; cc < P.G.nC; cc++) { const k = P.clue[cc]; if (k < 0) continue; const [x, y] = cellXY(cc); c.fillStyle = f.bad.has(cc) ? rgb(CORAL) : rgb([236, 241, 244], prevMet.has(cc) ? .42 : .94); c.fillText(String(k), x, y + u * .03); }
    return numC;
  }

  // ---------------------------------------------------------------- input
  function local(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  // the edge nearest a point (within reach), or −1
  function edgeAt(x, y, reach = .46) {
    if (!P) return -1;
    const G = P.G, [gx, gy] = G2(x, y);
    let best = -1, bd = reach;
    const tryE = (e, ax, ay, bx, by) => { if (e < 0 || !G.exist[e]) return; const t = clamp(((gx - ax) * (bx - ax) + (gy - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1), d = Math.hypot(gx - ax - t * (bx - ax), gy - ay - t * (by - ay)); if (d < bd) { bd = d; best = e; } };
    const ry = Math.round(gy), fx2 = Math.floor(gx), rx = Math.round(gx), fy = Math.floor(gy);
    for (const dx of [-1, 0, 1]) { const x2 = fx2 + dx; if (ry >= 0 && ry <= P.h && x2 >= 0 && x2 < P.w) tryE(G.hE(x2, ry), x2, ry, x2 + 1, ry); }
    for (const dy of [-1, 0, 1]) { const y2 = fy + dy; if (rx >= 0 && rx <= P.w && y2 >= 0 && y2 < P.h) tryE(G.vE(rx, y2), rx, y2, rx, y2 + 1); }
    return best;
  }
  const dotOf = (x, y) => { const [fx, fy] = G2(x, y), gx = clamp(Math.round(fx), 0, P.w), gy = clamp(Math.round(fy), 0, P.h); return gy * (P.w + 1) + gx; };
  // the edge between two neighbouring points (or −1)
  function edgeBetween(a, b) { const G = P.G; for (let k = 0; k < 4; k++) { const e = G.ptE[a * 4 + k]; if (e >= 0 && (G.edgeP[e * 2] === b || G.edgeP[e * 2 + 1] === b)) return G.exist[e] ? e : -1; } return -1; }
  // what a tap does: mouse left = line on/off (× → line), right = × on/off; touch cycles empty → line → × → empty
  function tapValue(v, btn, touch) {
    if (btn === 2 || mode === 'x') return v === 2 ? 0 : 2;
    if (touch && !opts.noCycle) return v === 0 ? 1 : v === 1 ? 2 : 0;
    return v === 1 ? 0 : 1;
  }
  function down(e) {
    if (!P || frozen || pen) return;
    if (e.button != null && e.button !== 0 && e.button !== 2) return;
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    const [x, y] = local(e);
    pen = { id: e.pointerId, x0: x, y0: y, x, y, drag: false, dot: -1, stack: [], act: null, changes: [], from: new Map(), button: e.button || 0, touch: e.pointerType !== 'mouse', t0: now() };
    if (opts.onStart) opts.onStart();
    if (snd && snd.unlock) snd.unlock();
    lastAct = now(); kick();
  }
  function paintStep(a, b) {
    const e = edgeBetween(a, b); if (e < 0) return;
    const ps = pen, v = M[e];
    // stepping back along this drag's last edge: undo it
    if (ps.stack.length >= 2 && ps.stack[ps.stack.length - 2] === b) {
      const last = ps.changes[ps.changes.length - 1];
      if (last && last[0] === e) { ps.changes.pop(); M[e] = last[1]; eAnim.set(e, { t0: now(), add: false, from: 0, old: 1 }); if (last[1] === 2 || last[2] === 2) eAnim.set(e + 1e6, { t0: now(), add: last[1] === 2 }); ps.stack.pop(); after('drag', [[e, last[2], last[1]]]); if (snd && snd.back) snd.back(lines(), solLen); return; }
    }
    if (!ps.act) {
      const xm = ps.button === 2 || mode === 'x';
      ps.act = xm ? (v === 2 ? 'unx' : 'x') : (v === 1 ? 'erase' : 'line');
    }
    let n = v;
    if (ps.act === 'line') n = 1; else if (ps.act === 'erase') n = v === 1 ? 0 : v; else if (ps.act === 'x') n = v === 0 ? 2 : v; else if (ps.act === 'unx') n = v === 2 ? 0 : v;
    ps.stack.push(b);
    if (n === v) return;
    const fromEnd = P.G.edgeP[e * 2] === a ? 0 : 1;
    ps.changes.push([e, v, n]); ps.from.set(e, fromEnd);
    M[e] = n; eAnim.set(e, { t0: now(), add: n === 1, from: fromEnd, old: v }); if (n === 2 || v === 2) eAnim.set(e + 1e6, { t0: now(), add: n === 2 });
    after('drag', [[e, v, n]]);
    if (snd) { if (n === 1 && snd.line) snd.line(Math.max(0, lines() - 1), solLen); else if (n === 0 && v === 1 && snd.back) snd.back(lines(), solLen); else if (n === 2 && snd.x) snd.x(); else if (snd.tap) snd.tap(); }
    hap(5);
  }
  function feed(x, y) {
    const ps = pen;
    if (!ps.drag) {
      if (Math.hypot(x - ps.x0, y - ps.y0) < Math.max(9, u * .24)) return;
      ps.drag = true; ps.dot = dotOf(ps.x0, ps.y0); ps.stack = [ps.dot];
    }
    // walk from the current point toward the finger one neighbour at a time (fast strokes skip nothing)
    for (let guard = 0; guard < 64; guard++) {
      const w1 = P.w + 1, cx = ps.dot % w1, cy = Math.floor(ps.dot / w1), [gx, gy] = G2(x, y), dx = gx - cx, dy = gy - cy;
      if (Math.abs(dx) < .62 && Math.abs(dy) < .62) break;
      let nx = cx, ny = cy;
      if (Math.abs(dx) >= Math.abs(dy)) nx += Math.sign(dx); else ny += Math.sign(dy);
      if (nx < 0 || ny < 0 || nx > P.w || ny > P.h) break;
      const nd = ny * w1 + nx;
      if (edgeBetween(ps.dot, nd) < 0) break;
      paintStep(ps.dot, nd); ps.dot = nd;
      if (frozen) return;
    }
  }
  function move(e) {
    if (!pen || e.pointerId !== pen.id) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (evs.length ? evs : [e])) { const [x, y] = local(ev); pen.x = x; pen.y = y; feed(x, y); if (!pen) return; }
    lastAct = now(); kick();
  }
  function up(e) {
    if (!pen || (e && e.pointerId !== pen.id)) return;
    const ps = pen; pen = null;
    if (!ps.drag && !frozen) {
      const ed = edgeAt(ps.x0, ps.y0);
      if (ed >= 0) {
        const v = M[ed], n = tapValue(v, ps.button, ps.touch);
        // a line grows from the end nearer the finger
        const [a] = edgePts(ed), b = edgePts(ed)[1], fromEnd = Math.hypot(ps.x0 - a[0], ps.y0 - a[1]) <= Math.hypot(ps.x0 - b[0], ps.y0 - b[1]) ? 0 : 1;
        commit([[ed, v, n]], 'tap', new Map([[ed, fromEnd]]));
        if (snd) { if (n === 1 && snd.line) snd.line(Math.max(0, lines() - 1), solLen); else if (n === 0 && v === 1 && snd.back) snd.back(lines(), solLen); else if (n === 2 && snd.x) snd.x(); else if (snd.tap) snd.tap(); }
        hap(n === 1 ? 7 : 4);
        if (n === 2) fx.push({ k: 'xpop', e: ed, t0: now(), dur: 260 });
      }
    } else if (ps.changes.length) hist.push(ps.changes);
    lastAct = now(); kick();
  }
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  // (2026-12-08 ユーザー「ダブルタップで×を入れる形式なのに、ダブルタップすると選択になってしまう」) a double tap on the board is the game's
  // own gesture: the phone's double-tap text selection (and its zoom, its callout) never starts from the board. The pointer events above
  // still come (a cancelled touchstart only stops the mouse events made from the touch), and a selection that slipped in is taken away.
  const noSel = e => { if (e.cancelable) e.preventDefault(); };
  cv.addEventListener('touchstart', noSel, { passive: false });
  cv.addEventListener('touchend', noSel, { passive: false });
  cv.addEventListener('dblclick', noSel);
  cv.addEventListener('selectstart', noSel);
  cv.addEventListener('pointerdown', () => { const s = window.getSelection && getSelection(); if (s && s.rangeCount && !s.isCollapsed) s.removeAllRanges(); });
  cv.style.touchAction = 'none';

  // ---------------------------------------------------------------- hints
  function showHint(h) {
    if (!h) return;
    hintFx = { t0: now(), h };
    kick();
  }

  // ---------------------------------------------------------------- drawing
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(t) {
    raf = 0;
    const t0 = performance.now(), busy = draw(t); drawMs.push(performance.now() - t0); if (drawMs.length > 400) drawMs.splice(0, 200);
    // frame gaps only between frames of one running animation (an idle pause is not a slow frame)
    if (lastF && lastF.cont) frameT.push(t - lastF.t); if (frameT.length > 400) frameT.splice(0, 200);
    lastF = { t, cont: !!(busy || pen) };
    if (busy || pen) kick();
  }
  const rgbS = (c, a) => rgb(c, a);
  let bloomKey = '';
  function bloom(col, tNow) {
    if (!bEl || !P) return;
    const key = Math.round(col[0]) + ',' + Math.round(col[1]) + ',' + Math.round(col[2]) + ':' + (clearT ? Math.round((tNow - clearT) / 40) : 0) + ':' + eAnim.size;
    if (key === bloomKey) return; bloomKey = key;
    const b = bEl.getContext('2d'); b.setTransform(.5, 0, 0, .5, 0, 0); b.clearRect(0, 0, W, Hh);
    b.lineCap = 'round'; b.strokeStyle = rgbS(col, .7); b.lineWidth = LW * NV(1.8, 2.3); b.beginPath();
    for (let e = 0; e < M.length; e++) if (M[e] === 1) { const [p, q] = edgePts(e); b.moveTo(p[0], p[1]); b.lineTo(q[0], q[1]); }
    b.stroke();
    // the numbers glow faintly too (not the satisfied ones)
    if (!opts.mini) { b.fillStyle = 'rgba(255,255,255,.045)'; for (let c = 0; c < P.G.nC; c++) if (P.clue[c] >= 0 && !prevMet.has(c)) { const [x, y] = cellXY(c); b.beginPath(); b.arc(x, y, u * .22, 0, 7); b.fill(); } }
  }
  function draw(tNow) {
    const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, Hh);
    if (P && u < 4) { layout(); if (u < 4) { if ((retryN = (retryN || 0) + 1) < 25) setTimeout(kick, 120); return false; } }
    retryN = 0;
    if (!P) return false;
    const G = P.G;
    let busy = false;
    const p = shownP(tNow); if (inkA) busy = true;
    let col = calm(progCol(p));
    // the clear: the colour runs once round the theme with the arpeggio, then rests on the last colour
    let ct = clearT ? (tNow - clearT) : -1;
    if (ct >= 0) { const f = clamp(ct / 1100, 0, 1); col = calm(lutAt(LOOP, f)); if (ct < 2600) busy = true; }
    const intro = fx.find(f => f.k === 'intro'), ia = intro ? clamp((tNow - intro.t0) / intro.dur, 0, 1) : 1;
    if (intro && ia < 1) busy = true;
    const turn = fx.find(f => f.k === 'turn'), ta = turn ? clamp((tNow - turn.t0) / turn.dur, 0, 1) : 1;
    if (turn && ta < 1) busy = true;
    // the inside of the finished loop: a soft fill that spreads from the loop
    if (ct >= 0 && inside.length) {
      const f = ease.out3(clamp((ct - 250) / 900, 0, 1));
      c.fillStyle = rgbS(col, .10 * f + (ct < 1300 ? .08 * Math.sin(clamp((ct - 250) / 1050, 0, 1) * Math.PI) : 0));
      for (const cc of inside) { const [x, y] = cellTL(cc); c.fillRect(x - .5, y - .5, u + 1, u + 1); }
    }
    // the still parts: the plate of a shaped board, every possible edge as a faint dotted line (helps aim), the unlit points
    { const sc2 = stillLayer(); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = ia; c.drawImage(sc2, 0, 0); c.restore(); }
    // × marks
    const xr = Math.max(3, u * .11);
    for (let e = 0; e < M.length; e++) {
      const an = eAnim.get(e + 1e6); let s = M[e] === 2 ? 1 : 0;
      if (an) { const a = clamp((tNow - an.t0) / 200, 0, 1); s = an.add ? ease.outBack(a) : 1 - a; if (a >= 1) eAnim.delete(e + 1e6); else busy = true; }
      if (s <= 0.01) continue;
      const [a, b] = edgePts(e), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, r = xr * s;
      c.strokeStyle = rgbS(mix(C.arrow, [255, 255, 255], .25), .9); c.lineWidth = Math.max(1.4, u * .035); c.beginPath(); c.moveTo(mx - r, my - r); c.lineTo(mx + r, my + r); c.moveTo(mx + r, my - r); c.lineTo(mx - r, my + r); c.stroke();
    }
    // lines: a neon tube (the ink) with a bright core
    const core = mix(col, [255, 255, 255], NV(.3, .55));
    const drawSeg = (ax, ay, bx, by, w, st) => { c.strokeStyle = st; c.lineWidth = w; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); };
    c.lineCap = 'round'; c.lineJoin = 'round';
    const segs = [];
    for (let e = 0; e < M.length; e++) {
      const an = eAnim.get(e);
      if (M[e] !== 1 && !(an && !an.add)) continue;
      let [a, b] = edgePts(e), f = 1;
      if (an) { const k = clamp((tNow - an.t0) / (an.add ? 130 : 150), 0, 1); f = an.add ? ease.out3(k) : 1 - ease.out3(k); if (k >= 1) eAnim.delete(e); else busy = true; if (an.from === 1) { const q = a; a = b; b = q; } }
      if (f <= .01) continue;
      segs.push([a[0], a[1], a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, an && an.add && f < 1]);
    }
    // the shadow-glow under the tubes (on the canvas itself: the bloom layer adds the soft light)
    c.strokeStyle = rgbS(col, NV(.1, .2)); c.lineWidth = LW * NV(1.6, 2.1); c.beginPath(); for (const s of segs) { c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); } c.stroke();
    let lw = LW; if (turn && ta < 1) lw = LW * (1 + .35 * Math.sin(ta * Math.PI));
    if (ct >= 0) lw = LW * (1 + .25 * Math.sin(clamp(ct / 900, 0, 1) * Math.PI));
    c.strokeStyle = rgbS(col); c.lineWidth = lw; c.beginPath(); for (const s of segs) { c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); } c.stroke();
    c.strokeStyle = rgbS(core, NV(.38, .7)); c.lineWidth = Math.max(1, lw * NV(.26, .34)); c.beginPath(); for (const s of segs) { c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); } c.stroke();
    // the growing tip of a fresh line: a bright bead
    for (const s of segs) if (s[4]) { c.fillStyle = rgbS(core, .95); c.beginPath(); c.arc(s[2], s[3], lw * .62, 0, 7); c.fill(); }
    // points: small; a point on the loop is lit (part of the tube), a branch (3+ lines) is coral
    const FX = getFacts(), deg = FX.deg;
    // (no lit disc on the loop's points: the tubes' round ends meet there, and a disc drawn over the core broke it into pieces)
    c.fillStyle = rgbS(CORAL); c.beginPath();
    for (let q = 0; q < G.nP; q++) { if (deg[q] > 2) { const [x, y] = PX(q); c.moveTo(x + LW * .95, y); c.arc(x, y, LW * .95, 0, 7); } }
    c.fill();
    // the numbers: stamped from their layer, drawn one by one only while some of them move (the intro, a pop, the clear)
    const bad = FX.bad;
    const numMove = (intro && ia < 1) || cluePop.size || ct >= 0;
    if (!numMove) { const nc = numLayer(); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(nc, 0, 0); c.restore(); }
    const fs = Math.round(u * .54);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${fs}px ${NUMFONT}`;
    if (numMove) for (let cc = 0; cc < G.nC; cc++) {
      const k = P.clue[cc]; if (k < 0) continue;
      const [x, y] = cellXY(cc);
      let s = 1, a = .94, colN = [236, 241, 244];
      if (prevMet.has(cc)) a = cleared ? .9 : .42;
      if (bad.has(cc)) { colN = CORAL; a = 1; }
      const pt = cluePop.get(cc);
      if (pt != null) { const f = clamp((tNow - pt) / 420, 0, 1); if (f >= 1) cluePop.delete(cc); else { busy = true; s = 1 + .22 * Math.sin(f * Math.PI); a = .94 - (.94 - a) * f;
        c.strokeStyle = rgbS(col, .55 * (1 - f)); c.lineWidth = 2; c.beginPath(); c.arc(x, y, u * (.22 + .3 * f), 0, 7); c.stroke(); } }
      if (ct >= 0 && clearOrder) { const f = clamp((ct - 300) / 700, 0, 1); a = .5 + .45 * f; colN = mix([236, 241, 244], mix(col, [255, 255, 255], .6), f); }
      if (intro && ia < 1) { const d = clamp((tNow - intro.t0 - (cc % P.w + Math.floor(cc / P.w)) * 14) / 260, 0, 1); a *= d; s *= .8 + .2 * ease.outBack(d); busy = true; }
      c.fillStyle = rgbS(colN, a);
      if (s !== 1) { c.save(); c.translate(x, y); c.scale(s, s); c.fillText(String(k), 0, u * .03); c.restore(); } else c.fillText(String(k), x, y + u * .03);
    }
    // the hint: the edges to mark pulse; where to look gets a ring
    if (hintFx) {
      const h = hintFx.h, f = (tNow - hintFx.t0) / 1000; busy = true;
      const pul = .5 + .5 * Math.sin(f * Math.PI * 2.4);
      if (h.at) {
        c.strokeStyle = `rgba(255,214,120,${.35 + .4 * pul})`; c.lineWidth = 2.5;
        if (h.at[0] === 'c') { const [x, y] = cellTL(h.at[1]); c.beginPath(); c.roundRect ? c.roundRect(x + 3, y + 3, u - 6, u - 6, u * .18) : c.rect(x + 3, y + 3, u - 6, u - 6); c.stroke(); }
        else if (h.at[0] === 'p') { const [x, y] = PX(h.at[1]); c.beginPath(); c.arc(x, y, u * .3, 0, 7); c.stroke(); }
      }
      for (const [e, v] of (h.sets || h.edges && h.edges.map(e2 => [e2, -1]) || [])) {
        const [a, b] = edgePts(e);
        if (v === 1) { c.strokeStyle = `rgba(255,214,120,${.45 + .45 * pul})`; c.lineWidth = LW; c.setLineDash([LW * .9, LW * 1.1]); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]); }
        else { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, r = xr * (1 + .2 * pul); c.strokeStyle = v === 2 ? `rgba(255,214,120,${.55 + .4 * pul})` : `rgba(255,128,112,${.55 + .4 * pul})`; c.lineWidth = 2.4;
          if (v === 2) { c.beginPath(); c.moveTo(mx - r, my - r); c.lineTo(mx + r, my + r); c.moveTo(mx + r, my - r); c.lineTo(mx - r, my + r); c.stroke(); }
          else { c.beginPath(); c.arc(mx, my, u * .3, 0, 7); c.stroke(); } }
      }
      if (f > 6) { hintFx = null; }
    }
    // the pen (a drag): the point it holds glows, a short thread to the finger
    if (pen && pen.drag) {
      const [x, y] = PX(pen.dot); c.fillStyle = rgbS(col, .25); c.beginPath(); c.arc(x, y, u * .26, 0, 7); c.fill();
      c.strokeStyle = rgbS(col, .35); c.lineWidth = Math.max(1.5, LW * .4); c.beginPath(); c.moveTo(x, y); c.lineTo(pen.x, pen.y); c.stroke();
    }
    // the clear: a light runs once round the loop
    if (ct >= 0 && clearOrder && clearOrder.length) {
      const f = clamp(ct / 950, 0, 1), n = clearOrder.length;
      for (let k = 0; k < 6; k++) {
        const pos = (f * n - k * .35); if (pos < 0 || pos > n) continue;
        const i = Math.min(n - 1, Math.floor(pos)), fr = pos - i, [e, from] = clearOrder[i];
        const pa = PX(from), pb = PX(G.edgeP[e * 2] === from ? G.edgeP[e * 2 + 1] : G.edgeP[e * 2]);
        const x = pa[0] + (pb[0] - pa[0]) * fr, y = pa[1] + (pb[1] - pa[1]) * fr;
        c.fillStyle = `rgba(255,255,255,${(1 - k / 6) * .9 * (1 - f * .3)})`; c.beginPath(); c.arc(x, y, lw * (1.05 - k * .12), 0, 7); c.fill();
      }
      // ripples from every point of the loop after the run
      if (ct > 950 && ct < 1800) { const g = (ct - 950) / 850; c.strokeStyle = rgbS(col, .4 * (1 - g)); c.lineWidth = 1.5; c.beginPath(); for (const [e, from] of clearOrder) { const [x, y] = PX(from); c.moveTo(x + u * .1 + u * .35 * g, y); c.arc(x, y, u * .1 + u * .35 * g, 0, 7); } c.stroke(); }
    }
    // a colour turn: a soft flash of the whole board's edge
    if (turn && ta < 1) { c.strokeStyle = rgbS(col, .3 * (1 - ta)); c.lineWidth = 6; c.strokeRect(ox - u * .25, oy - u * .25, u * ((tr ? P.h : P.w) + .5), u * ((tr ? P.w : P.h) + .5)); }
    for (let i = fx.length - 1; i >= 0; i--) if (tNow - fx[i].t0 > (fx[i].dur || 600)) fx.splice(i, 1);
    if (fx.length) busy = true;
    bloom(col, tNow);
    return busy;
  }
  function frames() { return frameT.slice(); }
  const ro = window.ResizeObserver ? new ResizeObserver(() => { layout(); kick(); }) : null; if (ro) ro.observe(cv);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { numKey = ''; kick(); });
  // (2026-12-04 レビュー「ルールコースの数字の書体が Jost でない」) a canvas does not ask for a web font: Jost is fetched by name, and the
  // numbers are drawn again when it lands (the rules course's small boards were often drawn before any Jost text was on the page)
  if (document.fonts && document.fonts.load) document.fonts.load('600 20px "Jost"').then(() => { numKey = ''; stillKey = ''; kick(); }).catch(() => {});
  return {
    load, undo, reset, showHint, kick, frames, drawTimes: () => drawMs.slice(),
    clearHint() { hintFx = null; kick(); },
    setTheme(name) { if (!SCENES[name]) name = 'night'; tName = name; T = SCENES[tName]; setColors(); bloomKey = ''; stillKey = ''; kick(); },
    setPalette(k) { LV = k == null ? -1 : k; setColors(); bloomKey = ''; kick(); },
    get palette() { return LV; }, progCol, get inkColor() { return progCol(shownP(now())); },
    setMode(m) { mode = m === 'x' ? 'x' : 'line'; }, get mode() { return mode; },
    resize() { layout(); kick(); },
    get marks() { return M; }, get history() { return hist.length; }, get puzzle() { return P; }, get cleared() { return cleared; }, get penActive() { return !!pen; },
    set frozen(v) { frozen = v; }, get frozen() { return frozen; },
    // set marks from code (a hint applied, the rules tour): one undoable action
    set(changes, why) { const ch = changes.filter(([e, v]) => M[e] !== v).map(([e, v]) => [e, M[e], v]); commit(ch, why || 'set'); return ch.length; },
    // geometry for the tests and the demo: an edge's middle / a point / a cell in page coordinates (or local with loc)
    edgeXY(e, loc) { const [a, b] = edgePts(e), r = loc ? { left: 0, top: 0 } : cv.getBoundingClientRect(); return [r.left + (a[0] + b[0]) / 2, r.top + (a[1] + b[1]) / 2]; },
    pointXY(p, loc) { const [x, y] = PX(p), r = loc ? { left: 0, top: 0 } : cv.getBoundingClientRect(); return [r.left + x, r.top + y]; },
    get unit() { return u; },
    // a pen driven by code (the home screen's demo): local coordinates; 'down' | 'move' | 'up'
    synth(type, x, y) {
      if (!P) return;
      if (type === 'down') { if (frozen) return; pen = { id: -1, x0: x, y0: y, x, y, drag: false, dot: -1, stack: [], act: null, changes: [], from: new Map(), button: 0, touch: false, t0: now() }; }
      else if (type === 'move' && pen) { pen.x = x; pen.y = y; feed(x, y); }
      else if (type === 'up' && pen) up({ pointerId: -1 });
      kick();
    },
    destroy() { if (ro) ro.disconnect(); cancelAnimationFrame(raf); if (bEl) bEl.remove(); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); },
  };
}

// a still picture of a puzzle (level cards, tiles): points, the numbers, and (o.ink) the answer's loop in the theme colour
function thumb(cv, P, theme, o = {}) {
  // a light skin's pages (body[data-theme=leaf]): the little boards in ink on the paper; o.dark keeps the night look (the overlays)
  const lite = o.dark == null ? !o.at && document.body && document.body.dataset.theme === 'leaf' : !o.dark;
  const T = lite ? THEMES.sumi : SCENES[theme] || THEMES[theme] || SCENES.night, c = cv.getContext('2d'), r = o.at ? null : cv.getBoundingClientRect(), d = o.at ? o.at.d : Math.min(window.devicePixelRatio || 1, 2);
  const W = o.at ? o.at.w : o.w || r.width || 80, Hh = o.at ? o.at.h : o.h || r.height || 80;
  if (o.at) { c.setTransform(d, 0, 0, d, o.at.x * d, o.at.y * d); c.clearRect(0, 0, W, Hh); }
  else { cv.width = Math.round(W * d); cv.height = Math.round(Hh * d); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, Hh); }
  const pad = o.pad != null ? o.pad : Math.min(W, Hh) * .1, G = P.G;
  let u = Math.min((W - 2 * pad) / P.w, (Hh - 2 * pad) / P.h), ox = (W - u * P.w) / 2, oy = (Hh - u * P.h) / 2;
  // o.win = n (2026-12-04 レビュー「今日の問題のカード絵：数字が約4px・空の盤」): a small card shows a window n cells across — the part of
  // the board with the most numbers, the numbers big enough to read; the rest of the board runs on under the card's soft edges
  if (o.win && o.win < P.w) {
    const n = o.win, m = Math.max(2, Math.round(n * Hh / W)); u = W / (n + .3);
    let best = -1, bx = 0, by = 0;
    for (let y = 0; y + m <= P.h; y++) for (let x = 0; x + n <= P.w; x++) { let k = 0; for (let yy = y; yy < y + m; yy++) for (let xx = x; xx < x + n; xx++) if (P.clue[yy * P.w + xx] >= 0) k++; if (k > best) { best = k; bx = x; by = y; } }
    ox = W / 2 - (bx + n / 2) * u; oy = Hh / 2 - (by + Math.min(m, P.h) / 2) * u;
  }
  const PX = q => [ox + (q % (P.w + 1)) * u, oy + Math.floor(q / (P.w + 1)) * u];
  const dark = !lite && !!(SCENES[theme] || T.dark);
  const node = hex2rgb(T.node), lineC = hex2rgb(T.line);
  if (G.mask) { c.fillStyle = rgb(lineC, dark ? .35 : .5); for (let cc = 0; cc < G.nC; cc++) if (G.act[cc]) c.fillRect(ox + (cc % P.w) * u + .3, oy + Math.floor(cc / P.w) * u + .3, u - .6, u - .6); }
  const ink = o.ink ? (o.ink >= 1 ? HE.solution(P) : null) : null;
  if (ink) {
    const col = o.col || lutAt(journey(SCENES[theme] ? theme : 'night', o.pal, !lite), clamp(o.ink, 0, 1));
    c.lineCap = 'round'; c.strokeStyle = rgb(col); c.lineWidth = Math.max(1.4, u * .14); c.beginPath();
    for (let e = 0; e < G.nE; e++) if (ink[e]) { const a = PX(G.edgeP[e * 2]), b = PX(G.edgeP[e * 2 + 1]); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
    c.stroke();
  }
  if (!o.noDots && u >= 5) { c.fillStyle = rgb(mix(node, dark ? [255, 255, 255] : [0, 0, 0], .3), .7); const rr = Math.max(.7, u * .07); for (let q = 0; q < G.nP; q++) { if (!G.ptList[q].length) continue; const [x, y] = PX(q); c.fillRect(x - rr, y - rr, rr * 2, rr * 2); } }
  if (!o.noNums && u >= 5) {
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${Math.round(u * .6)}px ${NUMFONT}`; c.fillStyle = dark ? 'rgba(236,241,244,.9)' : 'rgba(30,36,40,.85)';
    for (let cc = 0; cc < G.nC; cc++) if (P.clue[cc] >= 0) c.fillText(String(P.clue[cc]), ox + (cc % P.w + .5) * u, oy + (Math.floor(cc / P.w) + .55) * u);
  }
  if (o.win && o.win < P.w && !o.at) {   // the soft edges: the board fades out towards the card's sides
    c.save(); c.globalCompositeOperation = 'destination-out';
    const f = Math.min(W, Hh) * .2;
    for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, f, 0, 0, 0, f, Hh], [W, 0, W - f, 0, W - f, 0, f, Hh], [0, 0, 0, f, 0, 0, W, f], [0, Hh, 0, Hh - f, 0, Hh - f, W, f]]) {
      const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(rx, ry, rw, rh);
    }
    c.restore();
  }
}
window.SlitherBoard = { create, safeSound, logErr, ERRK, THEMES, SCENES, sceneOf, thumb, journey, stops, loop, PALETTES, palOfStage, palOfDaily, lutAt, edgeOf, ZONES };
})();
