/* ゼロイチならべ — the board: a grid of soft tiles that take a 0 or a 1. One canvas; drawing happens only while something moves
   (a tile popping in, the hint's ring, a finished line's light, the clear); a still board costs nothing.
   Input: tap a cell — empty → 0 → 1 → empty (right click goes the other way); with a pen chosen (setPen 0 / 1 / -1 erase) a tap writes
   that digit. Press and drag: every cell the finger crosses takes the value the first cell took (one undo step). Keyboard: arrows,
   0 / 1, space, Backspace. Givens are deeper tiles with a bolder digit; by every row and column a small light tells whether the line is
   done (green) or broken (red). Variant rules: marks on the borders (＝ / ×) and blocks (thick borders, tinted in turn). */
(function () {
'use strict';
const HE = window.ZeroEngine;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = { out3: t => 1 - Math.pow(1 - t, 3), out2: t => 1 - (1 - t) * (1 - t), inout: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  back: t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
const now = () => performance.now();
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function prng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const FONT = "Jost, 'Zen Maru Gothic', system-ui, sans-serif";

/* the scenes: the board's mood, changing every ten stages (soft, not primary colours). bg: the page round the board; board: the
   board's plate; line: the grid; z / zi: a 0's tile and its ink; o / oi: a 1's tile and its ink; ok / bad: the lights; acc: accents */
const SCENES = {
  mint:  { bg: '#e9f4f0', board: '#fbfdfc', line: '#d6e6df', empty: '#f1f7f4', z: '#cbe8e0', zi: '#23786a', o: '#ffdcc8', oi: '#c05a33', ok: '#3fae8f', bad: '#e2574c', acc: '#3aa58f', name: 'mint' },
  sky:   { bg: '#e8f0f9', board: '#fbfcfe', line: '#d6e1ef', empty: '#f1f5fb', z: '#d0e2f7', zi: '#2c5d98', o: '#fde3b4', oi: '#a8741a', ok: '#3c9ad0', bad: '#e2574c', acc: '#3d86c6', name: 'sky' },
  peach: { bg: '#f7ede7', board: '#fffcfa', line: '#efdcd2', empty: '#fbf3ee', z: '#f5d6c9', zi: '#b04f37', o: '#d6e8c7', oi: '#4b7a2e', ok: '#6aa84f', bad: '#d94a45', acc: '#e0825f', name: 'peach' },
  lilac: { bg: '#efebf7', board: '#fdfcff', line: '#e0daf0', empty: '#f6f3fc', z: '#ddd4f3', zi: '#56459a', o: '#f9d3e1', oi: '#ad3a64', ok: '#8a73d6', bad: '#e0504f', acc: '#8a73d6', name: 'lilac' },
  dusk:  { bg: '#e7e9f1', board: '#fbfbfe', line: '#d9dce9', empty: '#f2f3f8', z: '#cfd6ea', zi: '#323f6c', o: '#f4d6c0', oi: '#a1512a', ok: '#5f74c4', bad: '#de5247', acc: '#5f74c4', name: 'dusk' },
  sand:  { bg: '#f4efe3', board: '#fffdf8', line: '#e9dfc9', empty: '#f9f4ea', z: '#ead9b8', zi: '#7b5622', o: '#cbe3e6', oi: '#2a6b79', ok: '#c49a3a', bad: '#d94a45', acc: '#c49a3a', name: 'sand' },
};
const SC_ORDER = ['mint', 'sky', 'peach', 'lilac', 'dusk', 'sand'];
const sceneOf = g => SC_ORDER[Math.floor((g | 0) / 10) % SC_ORDER.length];
const colOf = {}; for (const k in SCENES) { colOf[k] = {}; for (const c in SCENES[k]) if (typeof SCENES[k][c] === 'string' && SCENES[k][c][0] === '#') colOf[k][c] = hex(SCENES[k][c]); }

// the panel (2026-12-11 ユーザー「盤のデザインをもっとしっかりしたものにしてほしい」「丸の位置がおかしい盤がある」, then
// 「もっとデジタルっぽい方がいい」): a dark display panel in a deep tone of the scene — a bezel round a recessed screen; the cells are
// crisp dark squares on the screen, the digits lit tiles (a given glows solid, a placed one is an outlined tile with a glowing digit),
// and the lines' lights small LEDs in the bezel's own rail (right and below), inside the board, not floating beside it.
// Sizes in cells: RIM the bezel left and above the grid, GUT the rail right and below it (the LEDs sit in its middle), WM the
// screen's margin round the grid, SHX / SHY the room the shadow takes.
const RIM = .18, GUT = .5, WM = .07, LC = (WM + GUT) / 2, SHX = .04, SHY = .16;
// each scene's two lit colours (0 and 1; the same hues as its tiles, brighter) and the LEDs (green done, red broken)
const NEON = { mint: ['#3fd9b8', '#ff8a5e'], sky: ['#4fb0ff', '#ffc24d'], peach: ['#ff8466', '#8edc5c'], lilac: ['#a08cff', '#ff74ad'], dusk: ['#7792ff', '#ffa064'], sand: ['#e8b850', '#4fcbd9'] };
const LED_OK = [80, 230, 140], LED_BAD = [255, 92, 88];
for (const k in colOf) { const C = colOf[k]; C.scr = mix(C.zi, [12, 16, 24], .8); C.fr = mix(C.scr, [255, 255, 255], .1); C.frD = mix(C.scr, [0, 0, 0], .45);
  C.cel = mix(C.scr, [255, 255, 255], .06); C.celL = mix(C.scr, [255, 255, 255], .15); C.n0 = hex(NEON[k][0]); C.n1 = hex(NEON[k][1]); C.grid = mix(C.scr, [255, 255, 255], .4); }
// the page round the panel (play screen, home demo, rules course) in the digital theme: the scene's deep tone, darker than the bezel
for (const k in SCENES) SCENES[k].dk = '#' + mix(colOf[k].zi, [9, 12, 19], .9).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
/* the panel round a grid whose top left is (x, y), bw × bh, cells of size cell; rail: the rail right and below (the LEDs' room);
   rim / rail / wm in px. A smaller version (no rail, a thinner bezel) frames the still pictures. */
function drawTray(g, C, x, y, bw, bh, cell, o) {
  o = o || {}; const rim = o.rim != null ? o.rim : cell * RIM, rail = o.rail != null ? o.rail : cell * GUT, m = o.wm != null ? o.wm : cell * WM;
  const X = x - rim, Y = y - rim, W2 = bw + rim + rail, H2 = bh + rim + rail, rad = Math.max(3, Math.min(cell * .32, rim + rail * .4 + m)), big = cell >= 14;
  g.save();
  // its shadow: a close dark one and a long soft one
  if (big) { g.fillStyle = rgb(C.frD, .18); rr(g, X + 2, Y + cell * .16, W2 - 4, H2, rad); g.fill(); }
  g.fillStyle = rgb(C.frD, .35); rr(g, X, Y + Math.max(1, cell * .05), W2, H2, rad); g.fill();
  // the bezel: brushed, lit from above, a thin bright rim
  const lg = g.createLinearGradient(0, Y, 0, Y + H2); lg.addColorStop(0, rgb(mix(C.fr, [255, 255, 255], .1))); lg.addColorStop(.5, rgb(C.fr)); lg.addColorStop(1, rgb(mix(C.fr, C.frD, .4)));
  g.fillStyle = lg; rr(g, X, Y, W2, H2, rad); g.fill();
  const lw = Math.max(1, cell * .025), eg = g.createLinearGradient(0, Y, 0, Y + H2); eg.addColorStop(0, 'rgba(255,255,255,.34)'); eg.addColorStop(.4, 'rgba(255,255,255,.06)'); eg.addColorStop(1, 'rgba(255,255,255,.02)');
  g.strokeStyle = eg; g.lineWidth = lw; rr(g, X + lw / 2, Y + lw / 2, W2 - lw, H2 - lw, rad - lw / 2); g.stroke();
  // the screen: set in, a faint dot raster and a glass sheen
  const wx = x - m, wy = y - m, ww = bw + m * 2, wh = bh + m * 2, wr = Math.max(2, Math.min(cell * .2, rad - rim * .6));
  g.fillStyle = 'rgba(255,255,255,.12)'; rr(g, wx, wy + Math.max(.8, cell * .02), ww, wh, wr); g.fill();
  g.fillStyle = rgb(C.scr); rr(g, wx, wy, ww, wh, wr); g.fill();
  if (big) { g.save(); rr(g, wx, wy, ww, wh, wr); g.clip();
    g.fillStyle = 'rgba(255,255,255,.035)'; const st2 = Math.max(3, cell * .1); for (let yy = wy + st2 / 2; yy < wy + wh; yy += st2) g.fillRect(wx, yy, ww, Math.max(.6, cell * .012));
    const sh = g.createLinearGradient(0, wy, 0, wy + cell * .2); sh.addColorStop(0, 'rgba(0,0,0,.4)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(wx, wy, ww, cell * .2);
    const gl = g.createLinearGradient(wx, wy, wx + ww * .6, wy + wh * .6); gl.addColorStop(0, 'rgba(255,255,255,.07)'); gl.addColorStop(.5, 'rgba(255,255,255,.015)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(wx, wy, ww, wh);
    g.restore(); }
  g.restore();
}
// a line's LED in the rail: off, a dark lens; done, lit green; broken, lit red (f: 0–1, the flare of a line just done)
function drawLight(g, C, x, y, r, s, f) {
  g.save();
  g.fillStyle = rgb(C.frD, .8); g.beginPath(); g.arc(x, y, r * 1.18, 0, 7); g.fill();
  if (!s) { g.fillStyle = rgb(mix(C.scr, [255, 255, 255], .1)); g.beginPath(); g.arc(x, y, r * .82, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(x - r * .25, y - r * .28, r * .22, 0, 7); g.fill(); g.restore(); return; }
  const col = s === 2 ? LED_BAD : LED_OK, k = 1 + (f || 0) * .8;
  const gw2 = g.createRadialGradient(x, y, r * .3, x, y, r * 2.6 * k); gw2.addColorStop(0, rgb(col, .55)); gw2.addColorStop(1, rgb(col, 0));
  g.fillStyle = gw2; g.beginPath(); g.arc(x, y, r * 2.6 * k, 0, 7); g.fill();
  const sg = g.createRadialGradient(x - r * .2, y - r * .25, r * .05, x, y, r * .9); sg.addColorStop(0, rgb(mix(col, [255, 255, 255], .75))); sg.addColorStop(.5, rgb(col)); sg.addColorStop(1, rgb(mix(col, [0, 0, 0], .2)));
  g.fillStyle = sg; g.beginPath(); g.arc(x, y, r * .86, 0, 7); g.fill();
  g.restore();
}
// a block's tint (blocks side by side differ): a greedy colouring of the blocks' neighbourhood with three tints
function blockTints(P) {
  if (!P.blocks || !P.blocks.length) return null;
  const nb = P.blocks.length, adj = Array.from({ length: nb }, () => new Set()), r = P.regOf;
  for (let i = 0; i < P.N; i++) { const x = i % P.W; if (x + 1 < P.W && r[i + 1] !== r[i]) { adj[r[i]].add(r[i + 1]); adj[r[i + 1]].add(r[i]); } if (i + P.W < P.N && r[i + P.W] !== r[i]) { adj[r[i]].add(r[i + P.W]); adj[r[i + P.W]].add(r[i]); } }
  const c = new Array(nb).fill(-1); for (let b = 0; b < nb; b++) { const used = new Set([...adj[b]].map(x => c[x])); let k = 0; while (used.has(k)) k++; c[b] = k % 3; }
  return c;
}
function rr(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/* one cell: (x, y) its top left, s its size, v the digit (-1 empty: a dark square on the screen), given, a: alpha / k: scale.
   A given is a solid lit tile with a dark digit; a placed digit is a tile outlined in its colour with the digit glowing in it. */
function drawTile(g, C, x, y, s, v, o) {
  o = o || {}; const pad = Math.max(1, s * .07), k = o.k == null ? 1 : o.k, cx = x + s / 2, cy = y + s / 2, w = (s - pad * 2) * k, rad = Math.max(1.5, s * .14), big = s >= 14;
  const X = cx - w / 2, Y = cy - w / 2;
  if (v < 0) {
    if (o.noEmpty) return; g.fillStyle = rgb(o.tint || C.cel); rr(g, X, Y, w, w, rad); g.fill();
    if (big) { const lw = Math.max(1, s * .02); g.strokeStyle = rgb(C.celL); g.lineWidth = lw; rr(g, X + lw / 2, Y + lw / 2, w - lw, w - lw, rad); g.stroke(); }
    return;
  }
  let col = v ? C.n1 : C.n0;
  if (o.bad) col = mix(col, LED_BAD, .75);
  if (o.lit) col = mix(col, [255, 255, 255], o.lit * .5);
  g.save(); if (o.a != null) g.globalAlpha *= o.a;
  const fs = w * (o.given ? .66 : .62), ty = cy + fs * .04, lw = Math.max(1.2, s * .045), txt = v ? '1' : '0';
  if (o.given) {
    if (big) { g.shadowColor = rgb(col, .5); g.shadowBlur = s * .22; }
    const lg = g.createLinearGradient(0, Y, 0, Y + w); lg.addColorStop(0, rgb(mix(col, [255, 255, 255], .28))); lg.addColorStop(1, rgb(mix(col, [0, 0, 0], .08)));
    g.fillStyle = lg; rr(g, X, Y, w, w, rad); g.fill(); g.shadowBlur = 0;
    if (big) { g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = Math.max(1, s * .02); g.beginPath(); g.moveTo(X + rad, Y + .5); g.lineTo(X + w - rad, Y + .5); g.stroke(); }
    if (o.noNum || s < 9) { g.restore(); return; }
    g.font = `700 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = rgb(mix(C.scr, col, .12)); g.fillText(txt, cx, ty);
  } else {
    g.fillStyle = rgb(mix(C.cel, col, .2)); rr(g, X, Y, w, w, rad); g.fill();
    g.strokeStyle = rgb(col, .95); g.lineWidth = lw; rr(g, X + lw / 2, Y + lw / 2, w - lw, w - lw, Math.max(1, rad - lw / 2)); g.stroke();
    if (o.noNum || s < 9) { g.restore(); return; }
    g.font = `600 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (big) { g.shadowColor = rgb(col, .9); g.shadowBlur = s * .18; }
    g.fillStyle = rgb(mix(col, [255, 255, 255], .25)); g.fillText(txt, cx, ty);
  }
  g.restore();
}
// a mark on the border between two cells: a small round badge with = or ×
function drawMark(g, C, x, y, s, t, bad) {
  const r = Math.max(5, s * .17); g.save();
  const ln = bad ? LED_BAD : mix(C.grid, [255, 255, 255], .5);
  g.fillStyle = rgb(bad ? mix(C.scr, LED_BAD, .25) : C.fr); g.strokeStyle = rgb(ln);
  g.lineWidth = Math.max(1, r * .14); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  g.strokeStyle = rgb(bad ? LED_BAD : [255, 255, 255]); g.lineWidth = Math.max(1.2, r * .2); g.lineCap = 'round'; g.beginPath();
  if (t === 0) { g.moveTo(x - r * .45, y - r * .2); g.lineTo(x + r * .45, y - r * .2); g.moveTo(x - r * .45, y + r * .22); g.lineTo(x + r * .45, y + r * .22); }
  else { g.moveTo(x - r * .38, y - r * .38); g.lineTo(x + r * .38, y + r * .38); g.moveTo(x + r * .38, y - r * .38); g.lineTo(x - r * .38, y + r * .38); }
  g.stroke(); g.restore();
}

// ------------------------------------------------------------------ the board
function create(cv, opts) {
  opts = opts || {};
  const g = cv.getContext('2d');
  let T = SCENES[opts.theme] || SCENES.mint, C = colOf[T.name], P = null, st = null, tints = null;
  let W = 0, H = 0, dpr = 1, cell = 40, ox = 0, oy = 0, tr = false, gut = 0;
  let raf = 0, cleared = false, hintFx = null, clearFx = null, stroke = null, cur = -1, curOn = false, pen = -2, ERR = null;
  const pops = new Map();   // cell → t0 (a tile popping in)
  const flash = new Map();  // cell → t0 (a wrong one)
  const lineFx = new Map(); // line → t0 (a line just finished)
  const fx = [];
  const hap = p => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const SND = () => opts.sound || null;
  const showErr = () => !opts.errs || opts.errs();

  // ---------------------------------------------------------- layout
  // the grid as shown: turned a quarter (tr) when that fits the screen better; gut: the frame's rail for the lines' lights (right and
  // below). The tray (frame, rail and its shadow) is what is fitted and centred, so the grid sits off centre by the rail's width.
  // (2026-12-11 ユーザー「丸の位置がおかしい盤がある」: before, only the grid and the rail were centred and the plate was drawn round
  // the grid alone, so the lights hung outside the board's right and bottom edges with an empty band beyond them)
  const gw = () => tr ? P.H : P.W, gh = () => tr ? P.W : P.H;
  let fixTr = null, fixCap = 0, fixTop = 0;
  function fitIn(aw, ah, cap, t) { return Math.min(aw / ((t ? P.H : P.W) + RIM + GUT + SHX * 2), ah / ((t ? P.W : P.H) + RIM + GUT + SHY), cap || 1e9); }
  // the grid's top left for a tray centred in the box (x0, y0, aw, ah)
  function place(x0, y0, aw, ah) {
    gut = cell * GUT;
    ox = Math.round(x0 + (aw - cell * (gw() + RIM + GUT)) / 2 + cell * RIM);
    oy = Math.round(y0 + (ah - cell * (gh() + RIM + GUT + SHY)) / 2 + cell * RIM);
  }
  function layout() {
    const R0 = cv.getBoundingClientRect(); W = R0.width; H = R0.height;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    if (!P || W < 24 || H < 24) return;
    layout.n = (layout.n || 0) + 1;
    const capMax = opts.mini ? (opts.passive ? 999 : opts.cellMax || 96) : W > 900 ? 76 : 64;
    if (!opts.mini && opts.frame && opts.frame()) {
      const top = Math.min(fixTop, H * .3); tr = fixTr == null ? (!opts.noTurn && fitIn(W, H - top, 1e9, true) > fitIn(W, H - top, 1e9, false) * 1.04) : fixTr;
      cell = fitIn(W, H - top, fixCap || capMax, tr); place(0, top, W, H - top);
    } else {
      const top0 = opts.topGap ? (+opts.topGap() || 0) : 0, pad = opts.mini ? Math.max(6, Math.min(W, H) * .04) : clamp(Math.min(W, H) * .025, 4, 22);
      const bot = Math.max(pad, opts.botGap ? (+opts.botGap() || 0) : 0), top = Math.max(pad, top0);
      const aw = W - pad * 2, ah = H - top - bot;
      tr = !opts.noTurn && fitIn(aw, ah, 1e9, true) > fitIn(aw, ah, 1e9, false) * 1.04;
      cell = fitIn(aw, ah, capMax, tr); place(pad, top, aw, ah);
    }
    draw();
  }
  // grid cell i → its top left on the canvas
  const gx = i => tr ? (i / P.W | 0) : i % P.W, gy = i => tr ? i % P.W : (i / P.W | 0);
  const cxy = i => [ox + gx(i) * cell, oy + gy(i) * cell];
  function cellAt(x, y) { const a = Math.floor((x - ox) / cell), b = Math.floor((y - oy) / cell); if (a < 0 || b < 0 || a >= gw() || b >= gh()) return -1; return tr ? a * P.W + b : b * P.W + a; }

  // ---------------------------------------------------------- drawing
  function lineState(li) {   // 0 open, 1 done, 2 broken
    const L = P.lines[li]; if (ERR && showErr() && (ERR.dup.includes(li) || ERR.over.includes(li))) return 2;
    if (HE.lineBits(L, st.v) < 0) return 0; return ERR && ERR.dup.includes(li) ? 2 : ERR && ERR.over.includes(li) ? 2 : 1;
  }
  function draw() {
    if (!P || !W) return; draw.n = (draw.n || 0) + 1;
    const t = now(); let busy = false;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const bw = cell * gw(), bh = cell * gh();
    // the tray: the frame, its rail, the well
    drawTray(g, C, ox, oy, bw, bh, cell);
    // block tints
    if (tints) for (let i = 0; i < P.N; i++) { const b = P.regOf[i]; if (b < 0 || !tints[b]) continue; const [x, y] = cxy(i); g.fillStyle = rgb(mix(C.scr, [255, 255, 255], tints[b] === 1 ? .1 : .05)); g.fillRect(x, y, cell, cell); }
    // broken blocks: a faint red
    if (ERR && showErr() && P.blocks.length) ERR.over.forEach(gi => { const G2 = P.groups[gi]; if (G2.block == null) return; g.fillStyle = rgb(C.bad, .1); G2.cells.forEach(i => { const [x, y] = cxy(i); g.fillRect(x, y, cell, cell); }); });
    // the hint's cells (what the step is read from): a soft gold
    if (hintFx && hintFx.cells) hintFx.cells.forEach(i => { const [x, y] = cxy(i); g.fillStyle = 'rgba(255,206,90,.24)'; g.fillRect(x, y, cell, cell); });
    // tiles
    const sol = P.sol;
    for (let i = 0; i < P.N; i++) {
      const [x, y] = cxy(i); let k = 1, lit = 0, v = st.v[i];
      const p0 = pops.get(i); if (p0 != null) { const f = (t - p0) / 210; if (f < 1) { k = .72 + .28 * ease.back(clamp(f, 0, 1)); busy = true; } else pops.delete(i); }
      if (clearFx) { const d = clearFx.at[i], f = (t - clearFx.t0 - d) / 520; if (f > 0 && f < 1) { lit = Math.sin(f * Math.PI); k *= 1 + lit * .1; busy = true; } }
      const bad = ERR && showErr() && ERR.bad.has(i);
      let fl = 0; const f0 = flash.get(i); if (f0 != null) { const f = (t - f0) / 900; if (f < 1) { fl = Math.sin(f * Math.PI * 3) * (1 - f); busy = true; } else flash.delete(i); }
      drawTile(g, C, x, y, cell, v, { given: P.G[i] >= 0, k, lit, bad: bad || fl > .2, tint: tints && tints[P.regOf[i]] ? mix(C.cel, [255, 255, 255], tints[P.regOf[i]] === 1 ? .08 : .04) : null });
      void sol;
    }
    // the grid: thin lines between the cells, thick ones round the blocks
    g.save(); g.lineWidth = 1;
    if (P.blocks.length) { g.strokeStyle = rgb(C.grid); g.lineWidth = Math.max(2, cell * .06); g.lineCap = 'round'; g.beginPath();
      for (let i = 0; i < P.N; i++) { const x0 = i % P.W, y0 = i / P.W | 0;
        if (x0 + 1 < P.W && P.regOf[i] !== P.regOf[i + 1]) { const a = edgeLine(i, 0); g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); }
        if (y0 + 1 < P.H && P.regOf[i] !== P.regOf[i + P.W]) { const a = edgeLine(i, 1); g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); } }
      g.stroke(); }
    g.restore();
    // marks
    P.marks.forEach((m, mi) => { const [x, y] = cxy(m.a), right = tr ? m.dir === 1 : m.dir === 0; drawMark(g, C, right ? x + cell : x + cell / 2, right ? y + cell / 2 : y + cell, cell, m.t, !!(ERR && showErr() && ERR.mk.includes(mi))); });
    // the lines' lights: by every row (right) and column (below), as shown on the screen
    for (let li = 0; li < P.lines.length; li++) {
      const L = P.lines[li], s = lineState(li), first = L.cells[0], [x, y] = cxy(first), alongX = tr ? L.o === 0 : L.o === 1;   // a line that runs down the screen: its light below
      const lx = alongX ? x + cell / 2 : ox + bw + cell * LC, ly = alongX ? oy + bh + cell * LC : y + cell / 2, r = Math.max(2.6, cell * .1);
      let lf = 0; const l0 = lineFx.get(li); if (l0 != null) { const f = (t - l0) / 700; if (f < 1) { lf = 1 - f; busy = true; } else lineFx.delete(li); }
      drawLight(g, C, lx, ly, r, s, lf);
      if (lf > 0) { // the finished line glows along its length
        const a = cxy(L.cells[0]), b = cxy(L.cells[L.cells.length - 1]); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,255,235,${(lf * .28).toFixed(3)})`;
        g.fillRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]) + cell, Math.abs(b[1] - a[1]) + cell); g.restore(); }
    }
    // the hint's cell: a golden ring (the digit it takes, faint)
    if (hintFx && hintFx.i >= 0) { const [x, y] = cxy(hintFx.i), f = (t % 1200) / 1200;
      if (hintFx.kind === 'step' && st.v[hintFx.i] < 0) drawTile(g, C, x, y, cell, hintFx.v, { a: .32, noEmpty: true });
      g.save(); g.strokeStyle = hintFx.kind === 'wrong' ? rgb(C.bad) : 'rgba(240,180,50,.95)'; g.lineWidth = Math.max(2, cell * .07);
      rr(g, x + 1, y + 1, cell - 2, cell - 2, cell * .22); g.stroke(); g.globalAlpha = 1 - f; g.lineWidth = Math.max(1.5, cell * .05);
      const e = cell * .12 * f; rr(g, x + 1 - e, y + 1 - e, cell - 2 + e * 2, cell - 2 + e * 2, cell * .26); g.stroke(); g.restore(); busy = true; }
    // the keyboard's cursor
    if (curOn && cur >= 0 && !cleared) { const [x, y] = cxy(cur); g.save(); g.strokeStyle = rgb(C.acc); g.lineWidth = Math.max(2, cell * .07); g.setLineDash([cell * .16, cell * .1]); rr(g, x + 2, y + 2, cell - 4, cell - 4, cell * .2); g.stroke(); g.restore(); }
    for (let i = fx.length - 1; i >= 0; i--) { const F = fx[i], f = (t - F.t0) / F.dur; if (f >= 1) { fx.splice(i, 1); continue; } if (f >= 0) F.draw(f); busy = true; }
    if (clearFx && t - clearFx.t0 < clearFx.dur) busy = true;
    if (busy) loop();
  }
  // the border right of (dir 0) or below (dir 1) grid cell i, as shown: [x0, y0, x1, y1]
  function edgeLine(i, dir) { const [x, y] = cxy(i), right = tr ? dir === 1 : dir === 0; return right ? [x + cell, y, x + cell, y + cell] : [x, y + cell, x + cell, y + cell]; }
  function loop() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }
  const kick = () => loop();

  // ---------------------------------------------------------- effects
  function sparkle(x, y, n, cols, delay) {
    const R = prng((x * 13 + y * 7) | 0 + 1), parts = [];
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .5, sp = cell * (.4 + R() * .5); parts.push({ a, sp, s: cell * (.06 + R() * .05), c: cols[i % cols.length], rot: R() * 3 }); }
    fx.push({ t0: now() + (delay || 0), dur: 650, draw: f => { const e = ease.out3(f); g.save(); g.globalAlpha = 1 - f * f;
      parts.forEach(p => { const px = x + Math.cos(p.a) * p.sp * e, py = y + Math.sin(p.a) * p.sp * e - cell * .2 * f, s = p.s * (1 - f * .6);
        g.fillStyle = p.c; g.save(); g.translate(px, py); g.rotate(p.rot + f * 2); g.beginPath(); for (let j = 0; j < 8; j++) { const q = j % 2 ? s * .4 : s, b = j / 8 * 6.283; g.lineTo(Math.cos(b) * q, Math.sin(b) * q); } g.closePath(); g.fill(); g.restore(); });
      g.restore(); } });
  }

  // ---------------------------------------------------------- changing cells
  const filledN = () => { let n = 0; for (let i = 0; i < P.N; i++) if (st.v[i] >= 0) n++; return n; };
  const linesDone = () => { const s = new Set(); P.lines.forEach((L, li) => { if (HE.lineBits(L, st.v) >= 0) s.add(li); }); return s; };
  function refresh() { ERR = HE.errors(P, st.v); }
  // write v into cell i (a step of a stroke, or a whole move): its pop, its sound, the lines it finishes
  function put(i, v, how) {
    if (!P || cleared || P.G[i] >= 0 || st.v[i] === v) return false;
    const before = linesDone(), old = st.v[i];
    if (stroke) { stroke.ch.push([i, old]); st.v[i] = v; } else HE.set(P, st, i, v);
    hintFx = null; refresh();
    try { afterFx(i, old, v, before); } catch (er) {}
    if (opts.onMove) opts.onMove(st, { type: v >= 0 ? 'add' : 'remove', i, v, how });
    if (!stroke && HE.done(P, st) && !cleared) win();
    kick(); return true;
  }
  function afterFx(i, old, v, before) {
    const S = SND();
    if (v >= 0) { pops.set(i, now()); if (S && S.put) S.put(filledN(), P.N, v); hap(6); } else { if (S && S.erase) S.erase(filledN(), P.N); hap(4); }
    if (ERR.bad.has(i) && showErr()) { hap([6, 30, 6]); if (S && S.bad) S.bad(); }
    // lines this move finished (and that hold): a light along them and a bell
    let c = 0; P.lines.forEach((L, li) => { if (before.has(li) || L.cells.indexOf(i) < 0 || HE.lineBits(L, st.v) < 0) return; if (ERR.dup.includes(li) || ERR.over.includes(li)) return; lineFx.set(li, now()); c++; });
    if (c && S && S.line2) S.line2(linesDone().size);
  }
  // the clear: a wave from the top left corner, each tile lighting up in turn, sparkles along it, then the card
  function win() {
    cleared = true; hintFx = null; stroke = null;
    const at = new Array(P.N); let last = 0; for (let i = 0; i < P.N; i++) { at[i] = (gx(i) + gy(i)) * 38; last = Math.max(last, at[i]); }
    clearFx = { t0: now() + 80, at, dur: last + 900 };
    const P0 = P, st0 = st; setTimeout(() => { if (P === P0 && st === st0 && cleared && opts.onDone) opts.onDone(); }, Math.min(900, 360 + last * .45));
    try { const S = SND(); if (S && S.clear) S.clear(P.N); } catch (e) {}
    for (let i = 0; i < P.N; i += 3) { const [x, y] = cxy(i); sparkle(x + cell / 2, y + cell / 2, 5, ['#ffffff', rgb(C.o), rgb(C.z), '#ffe6a0'], 80 + at[i]); }
    hap([14, 50, 22, 50, 40]);
    kick();
  }

  // ---------------------------------------------------------- input
  const loc = ev => { const R0 = cv.getBoundingClientRect(); return [ev.clientX - R0.left, ev.clientY - R0.top]; };
  const prevOf = v => v < 0 ? 1 : v === 1 ? 0 : -1;
  function down(x, y, btn) {
    if (!P || cleared) return;
    const i = cellAt(x, y); curOn = false; if (i < 0) return;
    cur = i; if (P.G[i] >= 0) { pops.set(i, now()); const S = SND(); if (S && S.touch) S.touch(); kick(); return; }
    const v0 = st.v[i], v = btn === 2 ? prevOf(v0) : pen === -2 ? HE.next(v0) : pen === -1 ? -1 : (v0 === pen ? -1 : pen);
    stroke = { v, ch: [], last: i, x0: x, y0: y };
    put(i, v, 'tap');
  }
  function move(x, y) {
    if (!stroke) return; const i = cellAt(x, y); if (i < 0 || i === stroke.last) return;
    // a fast finger can jump a cell: fill the cells between (on the same row or column as shown)
    const a = stroke.last, ax = gx(a), ay = gy(a), bx = gx(i), by = gy(i);
    const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let k = 1; k <= n; k++) { const px = Math.round(ax + (bx - ax) * k / n), py = Math.round(ay + (by - ay) * k / n), j = tr ? px * P.W + py : py * P.W + px; if (P.G[j] < 0) put(j, stroke.v, 'drag'); }
    stroke.last = i;
  }
  function up() {
    if (!stroke) return; const s = stroke; stroke = null;
    if (s.ch.length) st.hist.push(s.ch.length === 1 ? s.ch[0] : s.ch);
    if (P && HE.done(P, st) && !cleared) win();
    kick();
  }
  const onDown = ev => { if (ev.button > 0 && ev.button !== 2) return; if (opts.passive) return; ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {} const [x, y] = loc(ev); down(x, y, ev.button); };
  const onMove = ev => { if (!stroke) return; const [x, y] = loc(ev); move(x, y); };
  const onUp = () => up();
  const onCancel = () => up();
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onCancel);
  cv.addEventListener('contextmenu', ev => ev.preventDefault());
  let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(() => { clearTimeout(ro.t); ro.t = setTimeout(layout, 40); }); ro.observe(cv); }

  // the keyboard: arrows move the cursor (as shown on the screen), 0 / 1 write, space turns the cell, Backspace / Delete clear it
  function key(k) {
    if (!P || cleared) return false;
    if (cur < 0) cur = 0;
    const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (mv) { curOn = true; const x = clamp(gx(cur) + mv[0], 0, gw() - 1), y = clamp(gy(cur) + mv[1], 0, gh() - 1); cur = tr ? x * P.W + y : y * P.W + x; kick(); return true; }
    if (!curOn) { curOn = true; kick(); }
    if (P.G[cur] >= 0) return k === '0' || k === '1' || k === ' ';
    if (k === '0' || k === '1') { put(cur, st.v[cur] === +k ? -1 : +k, 'key'); return true; }
    if (k === ' ') { put(cur, HE.next(st.v[cur]), 'key'); return true; }
    if (k === 'Backspace' || k === 'Delete') { put(cur, -1, 'key'); return true; }
    return false;
  }

  return {
    load(p, s) { P = p; st = s || HE.newState(P); tints = blockTints(P); cleared = false; hintFx = null; clearFx = null; stroke = null; cur = -1; curOn = false; pops.clear(); fx.length = 0; flash.clear(); lineFx.clear(); refresh(); layout(); },
    reset() { if (!P) return; for (let i = 0; i < P.N; i++) if (P.G[i] < 0 && st.v[i] >= 0) { st.v[i] = -1; } st.hist.length = 0; cleared = false; clearFx = null; hintFx = null; refresh();
      const S = SND(); if (S && S.erase) S.erase(0, P.N); if (opts.onMove) opts.onMove(st, { type: 'reset' }); kick(); },
    undo() { if (!P || cleared) return false; const ch = HE.undo(P, st); if (!ch) return false; hintFx = null; refresh(); ch.forEach(i => pops.set(i, now()));
      const S = SND(); if (S && S.erase) S.erase(filledN(), P.N); if (opts.onMove) opts.onMove(st, { type: 'back', i: ch[0] }); kick(); return true; },
    // the hint: a wrong digit flashes red; a step rings its cell (the digit it takes, faint) and lights the cells it is read from
    showHint(h) { if (!h || !P) return; if (h.kind === 'wrong') { flash.set(h.i, now()); hintFx = { kind: 'wrong', i: h.i }; }
      else if (h.kind === 'step') hintFx = { kind: 'step', i: h.i, v: h.v, cells: (h.cells || []).filter(c => c !== h.i) };
      const S = SND(); if (S && S.hint) S.hint(); kick(); },
    setTheme(k) { T = SCENES[k] || SCENES.mint; C = colOf[T.name]; kick(); },
    setPalette() {}, setPen(m) { pen = m; }, get pen() { return pen; }, resize: layout, key,
    // PC: the frame size for an area (aw × ah, cells at most cap px); the turn chosen here is kept by the layout (null: free again)
    frameFor(p, aw, ah, cap, top) { top = top || 0; const P0 = P; P = p; const t2 = !opts.noTurn && fitIn(aw, ah - top, cap, true) > fitIn(aw, ah - top, cap, false) * 1.04, c = fitIn(aw, ah - top, cap, t2);
      const f = { tr: t2, cell: c, w: Math.floor(c * ((t2 ? p.H : p.W) + RIM + GUT + SHX * 2)), h: Math.floor(c * ((t2 ? p.W : p.H) + RIM + GUT + SHY)) + top }; P = P0; fixTr = t2; fixCap = cap; fixTop = top; return f; },
    unframe() { fixTr = null; fixCap = 0; fixTop = 0; },
    destroy() { if (ro) ro.disconnect(); cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onCancel); P = null; },
    // a programmatic move (the demo, the rules tour): with the same pop and sound
    set(i, v) { return put(i, v, 'auto'); },
    hintAt(i, v, cells) { hintFx = i < 0 ? null : { kind: 'step', i, v, cells: cells || [] }; kick(); },
    synth(type, x, y) { if (type === 'down') down(x, y, 0); else if (type === 'move') move(x, y); else up(); },
    get state() { return st; }, get puzzle() { return P; }, get penActive() { return !!stroke; }, get cleared() { return cleared; }, get turned() { return tr; },
    localXY: i => { const [x, y] = cxy(i); return [x + cell / 2, y + cell / 2]; },
    nodeXY: i => { const R0 = cv.getBoundingClientRect(), [x, y] = cxy(i); return [R0.left + x + cell / 2, R0.top + y + cell / 2]; },
    lightXY: li => { const R0 = cv.getBoundingClientRect(), L = P.lines[li], [x, y] = cxy(L.cells[0]), alongX = tr ? L.o === 0 : L.o === 1; return alongX ? [R0.left + x + cell / 2, R0.top + oy + cell * gh() + cell * LC] : [R0.left + ox + cell * gw() + cell * LC, R0.top + y + cell / 2]; },
    get metrics() { return { cell, r: cell / 2, ox, oy, tr, gut, layouts: layout.n | 0, draws: draw.n | 0, raf }; },
  };
}

// ------------------------------------------------------------------ a still picture (the stage lists, the daily cards, the hero)
// o: { ink (0–1: how much of the answer shows; 1 a finished board), num (false: tiles without digits), pad, at: [x, y, w, h] a box
// inside a canvas already drawn (no clearing) }
function thumb(cv, P, scene, o) {
  o = o || {}; const T = SCENES[scene] || SCENES.mint, C = colOf[T.name];
  const d = Math.min(window.devicePixelRatio || 1, 2), g = cv.getContext('2d');
  let x0 = 0, y0 = 0, w, h;
  if (o.at) { [x0, y0, w, h] = o.at; g.save(); g.setTransform(d, 0, 0, d, 0, 0); }
  else { const R0 = cv.getBoundingClientRect(); w = R0.width || cv.width; h = R0.height || cv.height; cv.width = Math.max(1, Math.round(w * d)); cv.height = Math.max(1, Math.round(h * d)); g.save(); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); }
  // the panel as on the board, without the rail: a bezel a fifth of a cell wide all round (at least 2 px)
  const pad = o.pad == null ? 6 : o.pad, cell = Math.min((w - pad * 2) / (P.W + .44), (h - pad * 2) / (P.H + .5));
  if (!(cell > 1)) { g.restore(); return; }
  const rim = Math.max(2, cell * .22), bx = x0 + (w - cell * P.W) / 2, by = y0 + (h - cell * P.H - cell * .06) / 2;
  drawTray(g, C, bx, by, cell * P.W, cell * P.H, cell, { rim, rail: rim, wm: Math.max(.5, cell * .05) });
  const sol = o.ink ? (P.sol || (P.sol = HE.solve(P))) : null, n = o.ink == null ? 0 : o.ink;
  const tints = blockTints(P);
  for (let i = 0; i < P.N; i++) { const x = bx + (i % P.W) * cell, y = by + (i / P.W | 0) * cell;
    if (tints && tints[P.regOf[i]]) { g.fillStyle = rgb(mix(C.scr, [255, 255, 255], tints[P.regOf[i]] === 1 ? .1 : .05)); g.fillRect(x, y, cell, cell); }
    let v = P.G[i]; if (v < 0 && sol && n >= 1) v = sol[i];
    drawTile(g, C, x, y, cell, v, { given: P.G[i] >= 0, noNum: o.num === false, tint: tints && tints[P.regOf[i]] ? mix(C.cel, [255, 255, 255], tints[P.regOf[i]] === 1 ? .08 : .04) : null }); }
  if (P.blocks.length && cell >= 4) { g.strokeStyle = rgb(C.grid); g.lineWidth = Math.max(1, cell * .07); g.beginPath();
    for (let i = 0; i < P.N; i++) { const x = bx + (i % P.W) * cell, y = by + (i / P.W | 0) * cell;
      if (i % P.W + 1 < P.W && P.regOf[i] !== P.regOf[i + 1]) { g.moveTo(x + cell, y); g.lineTo(x + cell, y + cell); }
      if (i + P.W < P.N && P.regOf[i] !== P.regOf[i + P.W]) { g.moveTo(x, y + cell); g.lineTo(x + cell, y + cell); } }
    g.stroke(); }
  if (cell >= 10) P.marks.forEach(m => { const x = bx + (m.a % P.W) * cell, y = by + (m.a / P.W | 0) * cell; drawMark(g, C, m.dir === 0 ? x + cell : x + cell / 2, m.dir === 0 ? y + cell / 2 : y + cell, cell, m.t, false); });
  g.restore();
}

// the scene as a "theme" for the page's chips and ribbons (the level intro, the clear of a level): four colours of it
const PALETTES = SC_ORDER.map(k => ({ k }));
const palOfStage = g => SC_ORDER.indexOf(sceneOf(g));
const palOfDaily = (d, k) => { let h = 7; for (const c of d + k) h = (h * 31 + c.charCodeAt(0)) % 100003; return h % SC_ORDER.length; };
function stops(_, k) { const C = colOf[SC_ORDER[(k | 0) % SC_ORDER.length]]; return [C.z, C.zi, C.oi, C.o]; }
function journey(_, k) { const S = stops(_, k), out = []; for (let i = 0; i <= 64; i++) { const f = i / 64 * 3, j = Math.min(2, Math.floor(f)); out.push(mix(S[j], S[j + 1], f - j)); } return out; }
window.ZeroBoard = { create, thumb, SCENES, SC_ORDER, sceneOf, drawTile, drawMark, PALETTES, palOfStage, palOfDaily, stops, journey };
})();
