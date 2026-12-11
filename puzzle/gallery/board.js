/* ともしびギャラリー — the board: a gallery at night seen from above. A parquet floor laid by hand, raised walls of plaster with
   small framed paintings, brass number plates, oil lamps with a living flame. A lamp's light runs out along the floor (round the
   mirrors' corners) and warms every cell it reaches; the cells no lamp reaches stay in the blue of the night.
   Two canvases: the room (painted when the size or the scene changes) and the light and marks over it (drawn while something moves).
   Input: tap a cell — blank → lamp → × → blank (the setting off: blank → × → lamp); drag from a blank cell — × over the blanks it
   passes (from a ×: rubs the ×s out); right click / long press — a lamp straight away (or takes it away). */
(function () {
'use strict';
const QE = window.GalleryEngine;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = { out3: t => 1 - Math.pow(1 - t, 3), inout: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  back: t => { const c = 2.2; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
const now = () => performance.now();
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function prng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/* the rooms (scenes), changing every ten stages. fl / fl2: the parquet's two woods; wall / wall2: the plaster (lit top, shade);
   brass: lamps and number plates; ink: × and numbers; night: the colour of a cell no lamp reaches; warm: the lamplight; bg: the page */
const SCENES = {
  oak:    { bg: '#f4ecdf', fl: '#d9a86a', fl2: '#c48a4d', wall: '#efe4d0', wall2: '#cdb999', trim: '#8a6a48', brass: '#d6a648', ink: '#4e3523', night: '#26304f', warm: '#ffd88a', art: ['#c8553d', '#2f6690', '#f2c14e', '#5b8e7d', '#9b5de5'], name: 'oak' },
  walnut: { bg: '#eef1e8', fl: '#8f5d3b', fl2: '#744526', wall: '#d9e3cf', wall2: '#a9bb9a', trim: '#4f6046', brass: '#e0b458', ink: '#3b2a1e', night: '#1f2840', warm: '#ffd27a', art: ['#e07a5f', '#3d405b', '#f2cc8f', '#81b29a', '#bc4749'], name: 'walnut' },
  marble: { bg: '#f6efe9', fl: '#ece4da', fl2: '#d6cabb', wall: '#e3a98c', wall2: '#bb7a5c', trim: '#7d4630', brass: '#c99a3e', ink: '#4a3428', night: '#2b3354', warm: '#ffe2a0', art: ['#264653', '#2a9d8f', '#e9c46a', '#e76f51', '#6d597a'], name: 'marble' },
  rose:   { bg: '#f9eef0', fl: '#b46b4e', fl2: '#9a5038', wall: '#f1d3d6', wall2: '#cf9ea4', trim: '#8a4f58', brass: '#dcae55', ink: '#4f2c2a', night: '#2c2746', warm: '#ffd6a0', art: ['#355070', '#6d597a', '#e56b6f', '#eaac8b', '#3a7d44'], name: 'rose' },
  teal:   { bg: '#e9f2f1', fl: '#dcc3a0', fl2: '#c6a983', wall: '#5f9c99', wall2: '#3f7472', trim: '#244a49', brass: '#e2b75a', ink: '#40301f', night: '#1d2a44', warm: '#ffdc94', art: ['#f4a261', '#e9c46a', '#e76f51', '#ffffff', '#c1121f'], name: 'teal' },
  night:  { bg: '#e3e4ef', fl: '#6f6a7f', fl2: '#5b566c', wall: '#3a3f5c', wall2: '#262a42', trim: '#15172a', brass: '#e9c46a', ink: '#f3efe6', night: '#0e1226', warm: '#ffd47a', art: ['#e9c46a', '#f4a261', '#90be6d', '#f28482', '#84a59d'], dark: 1, name: 'night' },
};
const SC_ORDER = ['oak', 'walnut', 'marble', 'rose', 'teal', 'night'];
const sceneOf = g => SC_ORDER[Math.floor((g | 0) / 10) % SC_ORDER.length];
const colOf = {}; for (const k in SCENES) { colOf[k] = {}; for (const c in SCENES[k]) { const v = SCENES[k][c]; if (typeof v === 'string' && v[0] === '#') colOf[k][c] = hex(v); } colOf[k].art = SCENES[k].art.map(hex); }

// ------------------------------------------------------------------ the room
// one cell of parquet: four or five planks laid one way (the next cell the other way: a basket weave), each its own shade, grain and knots
function parquet(g, C, x, y, c, i, n, R, mini) {
  const across = ((i % n) + ((i / n) | 0)) % 2 === 0, k = c > 26 ? 4 : 3, w = c / k;
  for (let p = 0; p < k; p++) {
    const t = R(), base = mix(C.fl, C.fl2, t * .9);
    const px = across ? x : x + p * w, py = across ? y + p * w : y, pw = across ? c : w, ph = across ? w : c;
    g.fillStyle = rgb(base); g.fillRect(px, py, pw + .4, ph + .4);
    if (mini) continue;
    // the grain: fine wavy lines along the plank
    g.strokeStyle = rgb(mix(base, [60, 34, 16], .22), .55); g.lineWidth = Math.max(.5, c * .012);
    g.beginPath();
    for (let q = 1; q < 4; q++) { const o = (q / 4 + (R() - .5) * .12) * (across ? ph : pw), wav = (R() - .5) * c * .05;
      if (across) { g.moveTo(px, py + o); g.bezierCurveTo(px + pw * .33, py + o + wav, px + pw * .66, py + o - wav, px + pw, py + o); }
      else { g.moveTo(px + o, py); g.bezierCurveTo(px + o + wav, py + ph * .33, px + o - wav, py + ph * .66, px + o, py + ph); } }
    g.stroke();
    if (R() < .12) { const kx = px + pw * (.25 + R() * .5), ky = py + ph * (.25 + R() * .5); g.fillStyle = rgb(mix(base, [50, 28, 12], .35), .6); g.beginPath(); g.ellipse(kx, ky, across ? c * .05 : c * .025, across ? c * .025 : c * .05, 0, 0, 7); g.fill(); }
    // the joint between planks: a dark line with a lit lip
    g.fillStyle = 'rgba(40,22,10,.32)'; if (across) g.fillRect(px, py + ph - Math.max(.6, c * .012), pw, Math.max(.6, c * .012)); else g.fillRect(px + pw - Math.max(.6, c * .012), py, Math.max(.6, c * .012), ph);
    g.fillStyle = 'rgba(255,240,215,.18)'; if (across) g.fillRect(px, py, pw, Math.max(.5, c * .01)); else g.fillRect(px, py, Math.max(.5, c * .01), ph);
  }
  if (!mini) { g.strokeStyle = 'rgba(40,22,10,.28)'; g.lineWidth = Math.max(.7, c * .018); g.strokeRect(x + .3, y + .3, c - .6, c - .6); }
}
// marble floor (the 'marble' room): veined squares, a checker of two stones
function stone(g, C, x, y, c, i, n, R, mini) {
  const odd = ((i % n) + ((i / n) | 0)) % 2, base = odd ? C.fl2 : C.fl;
  g.fillStyle = rgb(base); g.fillRect(x, y, c + .4, c + .4);
  if (mini) return;
  g.strokeStyle = rgb(mix(base, [90, 80, 70], .35), .45); g.lineWidth = Math.max(.5, c * .014);
  for (let v = 0; v < 2; v++) { g.beginPath(); let px = x + R() * c, py = y; g.moveTo(px, py); for (let s = 0; s < 4; s++) { px += (R() - .5) * c * .5; py += c / 4; g.lineTo(clamp(px, x, x + c), py); } g.stroke(); }
  g.strokeStyle = 'rgba(60,45,35,.3)'; g.lineWidth = Math.max(.7, c * .02); g.strokeRect(x + .3, y + .3, c - .6, c - .6);
}
const rrect = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
// a wall: a raised block of plaster (its top lit, a shade on the floor to the lower right), with a small painting or a number plate
function wallBlock(g, C, T, P, i, x, y, c, R, mini) {
  const s = c * .08;
  g.fillStyle = 'rgba(20,12,6,.3)'; g.fillRect(x + s * .6, y + s * .9, c, c);
  const lg = g.createLinearGradient(x, y, x + c, y + c); lg.addColorStop(0, rgb(mix(C.wall, [255, 255, 255], .18))); lg.addColorStop(1, rgb(C.wall2));
  g.fillStyle = lg; g.fillRect(x, y, c, c);
  if (mini) return;
  // the plaster: soft blotches and a lit top edge, a deep bottom edge
  for (let k = 0; k < 4; k++) { const px = x + R() * c, py = y + R() * c, r = c * (.2 + R() * .3), rg = g.createRadialGradient(px, py, 0, px, py, r);
    const cc = R() < .5 ? [255, 255, 255] : [60, 40, 20]; rg.addColorStop(0, rgb(cc, .07)); rg.addColorStop(1, rgb(cc, 0)); g.fillStyle = rg; g.fillRect(x, y, c, c); }
  g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x, y, c, Math.max(1, c * .05));
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + c - Math.max(1, c * .06), c, Math.max(1, c * .06));
  g.strokeStyle = rgb(C.trim, .55); g.lineWidth = Math.max(.8, c * .025); g.strokeRect(x + c * .04, y + c * .04, c * .92, c * .92);
  if (P.clue[i] >= 0) {   // the plate (the number itself is drawn with the light: its colour follows the lamps beside it)
    const r = c * .3;
    g.fillStyle = 'rgba(30,18,6,.35)'; g.beginPath(); g.arc(x + c / 2 + r * .08, y + c / 2 + r * .14, r, 0, 7); g.fill();
    const bg = g.createRadialGradient(x + c / 2 - r * .35, y + c / 2 - r * .4, r * .1, x + c / 2, y + c / 2, r);
    bg.addColorStop(0, rgb(mix(C.brass, [255, 250, 230], .55))); bg.addColorStop(.6, rgb(C.brass)); bg.addColorStop(1, rgb(mix(C.brass, [90, 55, 10], .45)));
    g.fillStyle = bg; g.beginPath(); g.arc(x + c / 2, y + c / 2, r, 0, 7); g.fill();
    g.strokeStyle = rgb(mix(C.brass, [70, 40, 5], .5), .7); g.lineWidth = Math.max(.7, r * .07); g.beginPath(); g.arc(x + c / 2, y + c / 2, r * .84, 0, 7); g.stroke();
    // two tiny screws
    g.fillStyle = rgb(mix(C.brass, [60, 35, 5], .55)); [[-.62, -.62], [.62, .62]].forEach(([u, v]) => { g.beginPath(); g.arc(x + c / 2 + u * r * .95, y + c / 2 + v * r * .95, Math.max(.6, r * .07), 0, 7); g.fill(); });
  } else if (c > 18) {   // a small painting in a gilt frame
    const fw = c * .56, fh = c * .44, fx = x + (c - fw) / 2, fy = y + (c - fh) / 2, art = C.art, a = art[(R() * art.length) | 0], b = art[(R() * art.length) | 0];
    g.fillStyle = 'rgba(20,10,4,.35)'; g.fillRect(fx + c * .02, fy + c * .03, fw, fh);
    g.fillStyle = rgb(C.brass); g.fillRect(fx, fy, fw, fh);
    const ix = fx + c * .05, iy = fy + c * .05, iw = fw - c * .1, ih = fh - c * .1, kind = (R() * 3) | 0;
    g.fillStyle = rgb(mix(a, [250, 240, 220], .35)); g.fillRect(ix, iy, iw, ih);
    g.save(); g.beginPath(); g.rect(ix, iy, iw, ih); g.clip();
    if (kind === 0) { g.fillStyle = rgb(b); g.beginPath(); g.arc(ix + iw * .65, iy + ih * .38, ih * .26, 0, 7); g.fill(); g.fillStyle = rgb(mix(a, [30, 30, 30], .3)); g.beginPath(); g.moveTo(ix, iy + ih); g.lineTo(ix + iw * .35, iy + ih * .45); g.lineTo(ix + iw * .7, iy + ih); g.fill(); }
    else if (kind === 1) { g.fillStyle = rgb(b); g.fillRect(ix, iy + ih * .55, iw, ih * .45); g.fillStyle = rgb(mix(b, [255, 255, 255], .4)); g.fillRect(ix + iw * .15, iy + ih * .2, iw * .3, ih * .3); }
    else { g.fillStyle = rgb(b); g.beginPath(); g.ellipse(ix + iw / 2, iy + ih * .55, iw * .22, ih * .32, 0, 0, 7); g.fill(); g.fillStyle = rgb(mix(b, [20, 20, 20], .4)); g.fillRect(ix + iw * .2, iy + ih * .85, iw * .6, ih * .15); }
    g.restore();
    g.strokeStyle = rgb(mix(C.brass, [80, 45, 5], .45)); g.lineWidth = Math.max(.6, c * .018); g.strokeRect(fx + .5, fy + .5, fw - 1, fh - 1);
  }
}
// a pedestal: a round marble plinth with a small figure on it (to be lit; light passes over it)
function pedestal(g, C, x, y, c, mini) {
  const cx = x + c / 2, cy = y + c / 2, r = c * .34;
  g.fillStyle = 'rgba(20,12,6,.3)'; g.beginPath(); g.arc(cx + r * .1, cy + r * .16, r, 0, 7); g.fill();
  const rg = g.createRadialGradient(cx - r * .35, cy - r * .4, r * .1, cx, cy, r); rg.addColorStop(0, '#fbf8f2'); rg.addColorStop(1, '#cfc6b8');
  g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.strokeStyle = 'rgba(90,75,60,.5)'; g.lineWidth = Math.max(.7, c * .02); g.beginPath(); g.arc(cx, cy, r * .78, 0, 7); g.stroke();
  if (mini) return;
  // the figure seen from above: a bust (head and shoulders) in bronze
  g.fillStyle = 'rgba(30,20,10,.3)'; g.beginPath(); g.ellipse(cx + r * .08, cy + r * .12, r * .46, r * .24, 0, 0, 7); g.fill();
  g.fillStyle = '#8a6a3c'; g.beginPath(); g.ellipse(cx, cy + r * .05, r * .44, r * .22, 0, 0, 7); g.fill();
  const hg = g.createRadialGradient(cx - r * .1, cy - r * .12, r * .02, cx, cy, r * .24); hg.addColorStop(0, '#d9b27a'); hg.addColorStop(1, '#7a5a30');
  g.fillStyle = hg; g.beginPath(); g.arc(cx, cy - r * .02, r * .22, 0, 7); g.fill();
}
// a mirror: a silver glass on the diagonal in a slim frame ('/' type 3, '\' type 4)
function mirror(g, C, x, y, c, ty, mini) {
  const cx = x + c / 2, cy = y + c / 2, L = c * .5, a = ty === 3 ? -Math.PI / 4 : Math.PI / 4;
  g.save(); g.translate(cx, cy); g.rotate(a);
  g.fillStyle = 'rgba(20,12,6,.3)'; g.fillRect(-L + c * .03, -c * .07 + c * .05, L * 2, c * .14);
  g.fillStyle = rgb(C.trim); g.fillRect(-L, -c * .08, L * 2, c * .16);
  const lg = g.createLinearGradient(0, -c * .06, 0, c * .06); lg.addColorStop(0, '#f6fbff'); lg.addColorStop(.5, '#b9c9d6'); lg.addColorStop(1, '#e8f1f8');
  g.fillStyle = lg; g.fillRect(-L + c * .04, -c * .055, L * 2 - c * .08, c * .11);
  if (!mini) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(.6, c * .015); g.beginPath(); g.moveTo(-L * .7, -c * .02); g.lineTo(-L * .2, -c * .02); g.stroke(); }
  g.restore();
}
// the whole room: the floor, the outer wall round it, the walls, pedestals and mirrors; (x0, y0) the grid's top left, c a cell
function paintRoom(g, P, T, x0, y0, c, seed, o) {
  o = o || {}; const C = colOf[T.name], n = P.n, R = prng(seed), Wd = n * c, mini = !!o.mini;
  const b = mini ? Math.max(1.5, c * .14) : Math.max(4, c * .2);
  g.save(); g.shadowColor = T.dark ? 'rgba(5,5,20,.45)' : 'rgba(60,40,20,.3)'; g.shadowBlur = mini ? b * 1.5 : b * 2.4; g.shadowOffsetY = mini ? 1 : b * .4;
  g.fillStyle = rgb(C.trim); g.fillRect(x0 - b, y0 - b, Wd + b * 2, Wd + b * 2); g.restore();
  if (!mini) { const lg = g.createLinearGradient(x0 - b, y0 - b, x0 + Wd + b, y0 + Wd + b); lg.addColorStop(0, 'rgba(255,240,210,.25)'); lg.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = lg; g.fillRect(x0 - b, y0 - b, Wd + b * 2, Wd + b * 2); }
  const floor = T.name === 'marble' ? stone : parquet;
  for (let i = 0; i < P.N; i++) if (P.type[i] !== 1) floor(g, C, x0 + (i % n) * c, y0 + ((i / n) | 0) * c, c, i, n, R, mini);
  // a soft shade along the outer wall
  if (!mini) { const sw = c * .22; [[x0, y0, Wd, sw, 0, 1], [x0, y0, sw, Wd, 1, 0]].forEach(([x, y, w, h, u, v]) => { const gr = g.createLinearGradient(x, y, x + u * w, y + v * h); gr.addColorStop(0, 'rgba(20,10,0,.28)'); gr.addColorStop(1, 'rgba(20,10,0,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); }); }
  for (let i = 0; i < P.N; i++) { const x = x0 + (i % n) * c, y = y0 + ((i / n) | 0) * c, t = P.type[i];
    if (t === 1) wallBlock(g, C, T, P, i, x, y, c, R, mini); else if (t === 2) pedestal(g, C, x, y, c, mini); else if (t >= 3) mirror(g, C, x, y, c, t, mini); }
}
// a lamp seen from above: a brass dish, the glass chimney, the flame; bad: the flame turns red
function drawLamp(g, T, x, y, r, o) {
  o = o || {}; const C = colOf[T.name], a = o.a == null ? 1 : o.a; if (!(r > .3)) return;
  g.save(); g.globalAlpha = a;
  g.fillStyle = 'rgba(30,16,4,.32)'; g.beginPath(); g.arc(x + r * .08, y + r * .14, r, 0, 7); g.fill();
  const bg = g.createRadialGradient(x - r * .4, y - r * .45, r * .1, x, y, r);
  bg.addColorStop(0, rgb(mix(C.brass, [255, 252, 235], .6))); bg.addColorStop(.55, rgb(C.brass)); bg.addColorStop(1, rgb(mix(C.brass, [80, 45, 5], .5)));
  g.fillStyle = bg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = rgb(mix(C.brass, [60, 30, 0], .55), .8); g.lineWidth = Math.max(.6, r * .06); g.beginPath(); g.arc(x, y, r * .8, 0, 7); g.stroke();
  // the glass chimney
  const gl = g.createRadialGradient(x, y, r * .1, x, y, r * .6); gl.addColorStop(0, 'rgba(255,250,230,.9)'); gl.addColorStop(1, 'rgba(255,235,190,.35)');
  g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * .58, 0, 7); g.fill();
  // the flame (a little teardrop that flickers)
  const fl = o.flick || 0, bad = o.bad, fc = bad ? [240, 80, 60] : [255, 170, 40];
  const fg = g.createRadialGradient(x, y - r * .05, 0, x, y, r * .42 * (1 + fl * .08));
  fg.addColorStop(0, bad ? '#fff0e8' : '#fffbe8'); fg.addColorStop(.45, rgb(mix(fc, [255, 240, 160], .4))); fg.addColorStop(1, rgb(fc, 0));
  g.fillStyle = fg; g.beginPath(); g.arc(x, y, r * .42 * (1 + fl * .08), 0, 7); g.fill();
  if (o.glow) { g.globalCompositeOperation = 'lighter'; const rg = g.createRadialGradient(x, y, 0, x, y, r * 2.4); rg.addColorStop(0, `rgba(255,220,140,${.55 * o.glow})`); rg.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = rg; g.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8); }
  if (bad) { g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(226,72,60,.95)'; g.lineWidth = Math.max(1.5, r * .14); g.beginPath(); g.arc(x, y, r * 1.08, 0, 7); g.stroke(); }
  g.restore();
}
// a × chalked on the floor
function drawCross(g, T, x, y, r, a) {
  if (!(r > .3)) return; const C = colOf[T.name];
  g.save(); g.globalAlpha = a == null ? 1 : a; g.lineCap = 'round';
  g.strokeStyle = 'rgba(20,10,0,.25)'; g.lineWidth = Math.max(1.4, r * .3);
  g.beginPath(); g.moveTo(x - r + .7, y - r + 1); g.lineTo(x + r + .7, y + r + 1); g.moveTo(x + r + .7, y - r + 1); g.lineTo(x - r + .7, y + r + 1); g.stroke();
  g.strokeStyle = T.dark ? 'rgba(250,245,235,.85)' : rgb(mix(C.ink, [255, 255, 255], .1), .82); g.lineWidth = Math.max(1.2, r * .22);
  g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke();
  g.restore();
}
// the light over one cell: v 0 (night) … 1 (lamplit)
function cellLight(g, C, x, y, c, v) {
  if (v < 1) { g.fillStyle = rgb(C.night, ((1 - v) * .5).toFixed(3)); g.fillRect(x, y, c + .5, c + .5); }
  if (v > 0) { g.fillStyle = rgb(C.warm, (v * .2).toFixed(3)); g.fillRect(x, y, c + .5, c + .5); }
}
const hashStr = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const seedOf = P => (hashStr((P.J && P.J.b) || '') ^ (P.N * 131)) >>> 0;
function numberAt(g, C, T, x, y, c, v, state) {
  const r = c * .3;
  g.font = `700 ${Math.max(8, r * 1.25)}px Jost, 'Zen Maru Gothic', system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = state === 2 ? '#c8342a' : state === 1 ? 'rgba(70,45,15,.42)' : '#3e2810';
  g.fillText(String(v), x, y + r * .07);
  if (state === 1) { g.strokeStyle = 'rgba(70,45,15,.5)'; g.lineWidth = Math.max(.8, c * .025); g.beginPath(); g.arc(x, y, r * .62, 0, 7); g.stroke(); }
}

// ------------------------------------------------------------------ the board
function create(cv, opts) {
  opts = opts || {};
  const g = cv.getContext('2d');
  const wcv = document.createElement('canvas'); wcv.className = 'hb-water'; wcv.setAttribute('aria-hidden', 'true');
  const par = cv.parentNode; if (par) { if (getComputedStyle(par).position === 'static') par.style.position = 'relative'; par.insertBefore(wcv, cv); }
  wcv.style.cssText = 'position:absolute;pointer-events:none;border-radius:inherit';
  const placeW = () => { wcv.style.left = cv.offsetLeft + 'px'; wcv.style.top = cv.offsetTop + 'px'; wcv.style.width = cv.offsetWidth + 'px'; wcv.style.height = cv.offsetHeight + 'px'; };
  if (getComputedStyle(cv).position === 'static') cv.style.position = 'relative';
  let T = SCENES[opts.theme] || SCENES.oak, P = null, st = null;
  let W = 0, H = 0, dpr = 1, cell = 40, ox = 0, oy = 0;
  let raf = 0, pen = null, cleared = false, hintFx = null, clearFx = null, chk = null;
  let lv = null, lt = null, lt0 = null;   // the light of each cell: shown value, target, when it starts to move
  const anim = new Map(), fx = [], flash = new Map(), doneU = new Set();
  const hap = p => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const SND = () => opts.sound || null;
  const BM = .5;   // room round the gallery for its outer wall and shade (cells)

  // ---------------------------------------------------------- layout
  let fixCap = 0, fixTop = 0, fixOn = false;
  const fitCell = (p, aw, ah, cap) => Math.min(aw / (p.n + BM), ah / (p.n + BM), cap || 1e9);
  function layout() {
    const R0 = cv.getBoundingClientRect(); W = R0.width; H = R0.height;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    placeW(); wcv.width = cv.width; wcv.height = cv.height;
    if (!P || W < 24 || H < 24) return;
    layout.n = (layout.n || 0) + 1;
    let top = 0, bot = 0, pad;
    if (!opts.mini && opts.frame && opts.frame() && fixOn) { top = Math.min(fixTop, H * .3); pad = 2; cell = fitCell(P, W - pad * 2, H - top - pad * 2, fixCap || 1e9); }
    else {
      const top0 = opts.topGap ? (+opts.topGap() || 0) : 0; pad = opts.mini ? Math.max(6, Math.min(W, H) * .04) : clamp(Math.min(W, H) * .025, 4, 22);
      bot = Math.max(pad, opts.botGap ? (+opts.botGap() || 0) : 0); top = Math.max(pad, top0);
      cell = fitCell(P, W - pad * 2, H - top - bot, opts.mini ? (opts.cellMax || 64) : W > 900 ? 76 : 64);
      if (top0 > pad && opts.topGapW && H < 520 && W > H * 1.3) { const c2 = fitCell(P, W - pad * 2, H - pad - bot, W > 900 ? 76 : 64); if (c2 > cell * 1.05) { cell = c2; top = pad; } }
    }
    const full = cell * P.n;
    ox = Math.round((W - full) / 2); oy = Math.round(top + (H - top - bot - full) / 2);
    paint();
  }
  function paint() {
    const wg = wcv.getContext('2d'); wg.setTransform(1, 0, 0, 1, 0, 0); wg.clearRect(0, 0, wcv.width, wcv.height); wg.scale(dpr, dpr);
    paintRoom(wg, P, T, ox, oy, cell, seedOf(P), { mini: opts.mini && cell < 16 });
    chk = QE.check(P, st);
    draw();
  }
  const cxy = i => [ox + (i % P.n + .5) * cell, oy + ((i / P.n | 0) + .5) * cell];

  // ---------------------------------------------------------- the light
  // the target light from the lamps on the board; cells that light up now start in order along the rays of the lamp that lit them
  function relight(from) {
    const L = chk.lit, t = now();
    for (let i = 0; i < P.N; i++) { const v = P.must[i] ? (L[i] ? 1 : 0) : 0; if (lt[i] !== v) { lt[i] = v; lt0[i] = t; } }
    if (from != null && st.m[from] === 2) P.rays[from].forEach(path => path.forEach((j, k) => { if (lt[j] === 1) lt0[j] = Math.max(lt0[j], t + (k + 1) * 34); }));
  }
  // ---------------------------------------------------------- drawing (light, marks, effects)
  function draw() {
    draw.n = (draw.n || 0) + 1; const t0 = now();
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.scale(dpr, dpr);
    if (!P) return;
    const t = now(), n = P.n, C = colOf[T.name];
    let busy = false;
    // the light of every floor cell (and pedestal): it eases toward its target
    for (let i = 0; i < P.N; i++) {
      if (!P.must[i]) continue;
      const tg = lt[i]; if (t >= lt0[i] && lv[i] !== tg) { const d = tg > lv[i] ? .16 : .12; lv[i] = tg > lv[i] ? Math.min(tg, lv[i] + d) : Math.max(tg, lv[i] - d); }
      if (lv[i] !== tg) busy = true;
      cellLight(g, C, ox + (i % n) * cell, oy + ((i / n) | 0) * cell, cell, lv[i]);
    }
    // the lamps' halo (warm light pooling round each lamp)
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < P.N; i++) if (st.m[i] === 2) { const [x, y] = cxy(i), r = cell * 1.15, rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, rgb(C.warm, .28)); rg.addColorStop(1, rgb(C.warm, 0)); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.restore();
    // the numbers on their plates
    P.units.forEach((u, k) => { const [x, y] = cxy(u.id); numberAt(g, C, T, x, y, cell, u.need, chk ? chk.full[k] : 0); });
    if (hintFx && hintFx.kind === 'step') {
      const ph = (t % 1600) / 1600, a = .35 + .25 * Math.sin(ph * Math.PI * 2); busy = true;
      g.save(); g.fillStyle = `rgba(255,214,102,${(a * .45).toFixed(3)})`;
      (hintFx.cells || []).forEach(i => g.fillRect(ox + (i % n) * cell + 1, oy + (i / n | 0) * cell + 1, cell - 2, cell - 2)); g.restore();
      const [x, y] = cxy(hintFx.i); g.save(); g.strokeStyle = `rgba(232,160,30,${(.6 + .4 * a).toFixed(3)})`; g.lineWidth = Math.max(2, cell * .07);
      g.strokeRect(x - cell * .44, y - cell * .44, cell * .88, cell * .88); g.restore();
      if (st.m[hintFx.i] !== hintFx.v) { if (hintFx.v === 2) drawLamp(g, T, x, y, cell * .3, { a: .45 }); else drawCross(g, T, x, y, cell * .15, .5); }
    }
    if (hintFx && hintFx.kind === 'wrong') { const [x, y] = cxy(hintFx.i); g.save(); g.strokeStyle = 'rgba(226,82,70,.9)'; g.lineWidth = Math.max(2, cell * .08); g.beginPath(); g.arc(x, y, cell * .42, 0, 7); g.stroke(); g.restore(); }
    const ax = opts.autoX && opts.autoX() ? QE.autoX(P, st) : null;
    for (let i = 0; i < P.N; i++) {
      if (P.block[i]) continue;
      const v = st.m[i], A = anim.get(i), [x, y] = cxy(i);
      let k = 1, v0 = v;
      if (A) { const f = (t - A.t0) / A.dur; if (f >= 1) anim.delete(i); else { busy = true; k = Math.max(0, f); v0 = A.v0; } }
      const fl = flash.get(i); if (fl) { const f = (t - fl.t0) / 700; if (f >= 1) flash.delete(i); else { busy = true; g.fillStyle = `rgba(226,82,70,${(.4 * (1 - Math.max(0, f))).toFixed(3)})`; g.fillRect(x - cell / 2, y - cell / 2, cell, cell); } }
      if (A && v0 > 0 && v0 !== v && k < 1) { if (v0 === 2) drawLamp(g, T, x, y, cell * .34 * (1 - ease.out3(k)), {}); else drawCross(g, T, x, y, cell * .15, 1 - k); }
      if (v === 2) {
        const bad = chk && chk.bad[i], sc = A && A.v1 === 2 ? ease.back(Math.min(1, k)) : 1;
        let glow = 0;
        if (clearFx) { const d = clearFx.at[i]; if (d != null) { const f = (t - clearFx.t0 - d) / 900; if (f > 0 && f < 1) { glow = Math.sin(f * Math.PI); busy = true; } else if (f <= 0) busy = true; } }
        drawLamp(g, T, x, y, cell * .33 * sc * (1 + glow * .1), { bad, glow, flick: Math.sin(t / 130 + i) * .5 + .5 });
      } else if (v === 1) drawCross(g, T, x, y, cell * .15 * (A && A.v1 === 1 ? ease.out3(Math.min(1, k)) : 1), 1);
      else if (ax && ax[i] && !(chk && chk.lit[i])) { g.fillStyle = T.dark ? 'rgba(255,255,255,.45)' : rgb(C.ink, .35); g.beginPath(); g.arc(x, y, Math.max(1.4, cell * .05), 0, 7); g.fill(); }
    }
    for (let k = fx.length - 1; k >= 0; k--) { const e = fx[k], f = (t - e.t0) / e.dur; if (f >= 1) { fx.splice(k, 1); continue; } busy = true; if (f >= 0) { g.save(); e.draw(f); g.restore(); } }
    if (clearFx && t - clearFx.t0 < clearFx.dur) busy = true;
    draw.ms = now() - t0;
    if (busy) loop(); else if (!opts.mini && !opts.passive && st && st.m.some(v => v === 2)) flick();
  }
  // the flames breathe slowly when nothing else moves (a redraw every 120 ms at most)
  let flT = 0; function flick() { if (flT) return; flT = setTimeout(() => { flT = 0; if (P && !document.hidden) loop(); }, 120); }
  function loop() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }
  const kick = () => loop();
  function sparkle(x, y, nn, cols, spread, delay) {
    const R = Math.random, parts = []; for (let i = 0; i < nn; i++) parts.push({ a: R() * 6.28, v: (.5 + R()) * cell * .55 * (spread || 1), c: cols[i % cols.length], s: 1.2 + R() * 2 });
    fx.push({ t0: now() + (delay || 0), dur: 700, draw: f => { parts.forEach(p => { const d = ease.out3(f) * p.v; g.fillStyle = p.c; g.globalAlpha = 1 - f; g.beginPath(); g.arc(x + Math.cos(p.a) * d, y + Math.sin(p.a) * d, p.s * (1 - f * .5), 0, 7); g.fill(); }); } });
  }
  function ring(x, y, col, dur) { fx.push({ t0: now(), dur: dur || 520, draw: f => { g.strokeStyle = col; g.globalAlpha = 1 - f; g.lineWidth = Math.max(1.5, cell * .05); g.beginPath(); g.arc(x, y, cell * (.25 + f * .5), 0, 7); g.stroke(); } }); }

  // ---------------------------------------------------------- moves
  const lamps = () => QE.starCount(st);
  function afterChange(changed, how) {
    chk = QE.check(P, st); relight(changed.length === 1 ? changed[0] : null);
    const S = SND();
    let newly = 0;
    P.units.forEach((u, k) => { const d = chk.full[k] === 1; if (d && !doneU.has(k)) { doneU.add(k); newly++; } else if (!d) doneU.delete(k); });
    if (newly && S && S.isle) S.isle(lamps());
    if (changed.some(i => st.m[i] === 2 && chk.bad[i])) { if (S && S.blocked) S.blocked(); hap([8, 30, 8]); }
    if (opts.onMove) opts.onMove(st, { type: how, cells: changed });
    if (QE.done(P, st)) win();
    kick();
  }
  function put(i, v, how) {
    if (!P || cleared || P.block[i] || st.m[i] === v) return false;
    const v0 = st.m[i]; QE.set(P, st, i, v); hintFx = null;
    anim.set(i, { t0: now(), dur: v === 2 ? 320 : 180, v0, v1: v });
    const S = SND(), [x, y] = cxy(i);
    if (v === 2) { if (S && S.plank) S.plank(lamps(), P.stars); ring(x, y, 'rgba(255,214,120,.9)'); hap(10); }
    else if (v === 1) { if (S && S.tap) S.tap(); hap(3); }
    else if (S && S.unplank) S.unplank(lamps(), P.stars);
    afterChange([i], how);
    return true;
  }
  function win() {
    cleared = true; pen = null; hintFx = null;
    const at = new Array(P.N).fill(null); let last = 0; const step = clamp(900 / P.n, 50, 130);
    for (let i = 0; i < P.N; i++) if (st.m[i] === 2) { const d = ((i / P.n) | 0) * step + (i % P.n) * step * .25; at[i] = d; last = Math.max(last, d); }
    clearFx = { t0: now() + 120, at, dur: last + 1800 };
    const P0 = P, st0 = st; setTimeout(() => { if (P === P0 && st === st0 && cleared && opts.onDone) opts.onDone(); }, Math.min(900, 320 + last * .5));
    try { const S = SND(); if (S && S.clear) S.clear(P.stars); } catch (e) {}
    at.forEach((d, i) => { if (d == null) return; const [x, y] = cxy(i); setTimeout(() => { if (P !== P0 || !cleared) return; sparkle(x, y, 7, ['#fff6d0', '#ffd75a', '#ffffff'], 1.3); kick(); }, 160 + d); });
    const x0 = ox, y0 = oy, x1 = ox + cell * P.n, y1 = oy + cell * P.n;
    fx.push({ t0: now() + 160 + last * .6, dur: 1100, draw: f => { const e = ease.inout(f), w = (x1 - x0) + (y1 - y0), cx = x0 - w * .3 + e * w * 1.6;
      const lg = g.createLinearGradient(cx - w * .25, y0, cx + w * .25, y1); lg.addColorStop(0, 'rgba(255,240,200,0)'); lg.addColorStop(.5, `rgba(255,236,190,${(.32 * Math.sin(f * Math.PI)).toFixed(3)})`); lg.addColorStop(1, 'rgba(255,240,200,0)');
      g.globalCompositeOperation = 'lighter'; g.fillStyle = lg; g.fillRect(x0, y0, x1 - x0, y1 - y0); } });
    hap([14, 50, 22, 50, 40]);
    kick();
  }

  // ---------------------------------------------------------- input
  const loc = ev => { const R0 = cv.getBoundingClientRect(); return [ev.clientX - R0.left, ev.clientY - R0.top]; };
  function cellAt(x, y) { const u = Math.floor((x - ox) / cell), v = Math.floor((y - oy) / cell); if (u < 0 || v < 0 || u >= P.n || v >= P.n) return -1; return v * P.n + u; }
  let lpT = 0;
  function down(x, y, id, btn) {
    if (!P || cleared) return;
    if (hintFx && hintFx.kind === 'wrong') hintFx = null;
    const i = cellAt(x, y); if (i < 0) return;
    if (P.block[i]) { flash.set(i, { t0: now() }); kick(); return; }
    if (btn === 2) { put(i, st.m[i] === 2 ? 0 : 2, 'star'); return; }
    pen = { i, x0: x, y0: y, v0: st.m[i], drag: false, done: [], mode: 0, id };
    clearTimeout(lpT); lpT = setTimeout(() => { if (pen && !pen.drag && pen.i === i) { pen = null; put(i, st.m[i] === 2 ? 0 : 2, 'long'); } }, 480);
  }
  function paintCell(i) {
    if (i < 0 || P.block[i] || pen.done.some(d => d[0] === i)) return;
    const v = st.m[i], to = pen.mode === 1 ? (v === 0 ? 1 : v) : (v === 1 ? 0 : v); if (to === v) return;
    pen.done.push([i, v]); st.m[i] = to; anim.set(i, { t0: now(), dur: 160, v0: v, v1: to });
    const S = SND(); if (S && S.tap) S.tap(); hap(2);
    chk = QE.check(P, st); kick();
  }
  function move(x, y) {
    if (!pen) return;
    const i = cellAt(x, y);
    if (!pen.drag) { if (i === pen.i || Math.hypot(x - pen.x0, y - pen.y0) < Math.max(8, cell * .3)) return; pen.drag = true; clearTimeout(lpT); pen.mode = pen.v0 === 1 ? 2 : 1; hintFx = null; paintCell(pen.i); }
    const [x0, y0] = pen.last || [pen.x0, pen.y0], d = Math.hypot(x - x0, y - y0), steps = Math.max(1, Math.ceil(d / (cell * .3)));
    for (let s = 1; s <= steps; s++) paintCell(cellAt(x0 + (x - x0) * s / steps, y0 + (y - y0) * s / steps));
    pen.last = [x, y];
  }
  function endDrag(p0) { if (p0.done.length) { st.hist.push(p0.done.slice()); afterChange(p0.done.map(d => d[0]), 'drag'); } }
  function up() {
    clearTimeout(lpT);
    if (!pen) return; const p0 = pen; pen = null;
    if (p0.drag) { endDrag(p0); return; }
    put(p0.i, QE.nextMark(P, st, p0.i, opts.starFirst ? opts.starFirst() : true), 'tap');
  }
  const onDown = ev => { if (ev.button > 0 && ev.button !== 2) return; if (opts.passive) return; ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {} const [x, y] = loc(ev); down(x, y, ev.pointerId, ev.button); };
  const onMove = ev => { if (!pen) return; const [x, y] = loc(ev); move(x, y); };
  const onUp = () => up();
  const onCancel = () => { clearTimeout(lpT); if (pen && pen.drag) endDrag(pen); pen = null; kick(); };
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onCancel);
  cv.addEventListener('contextmenu', ev => ev.preventDefault());
  let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(() => { clearTimeout(ro.t); ro.t = setTimeout(layout, 40); }); ro.observe(cv); }
  const lightNow = () => { lv = new Float32Array(P.N); lt = new Float32Array(P.N); lt0 = new Float64Array(P.N); const L = chk.lit; for (let i = 0; i < P.N; i++) { const v = P.must[i] && L[i] ? 1 : 0; lv[i] = lt[i] = v; } };

  return {
    load(p, s) { P = p; st = s || QE.newState(P); cleared = false; pen = null; hintFx = null; clearFx = null; anim.clear(); fx.length = 0; flash.clear(); doneU.clear();
      if (!P.sol && !opts.mini) { try { P.sol = QE.solve(P); } catch (e) {} }
      chk = QE.check(P, st); lightNow(); P.units.forEach((u, k) => { if (chk.full[k] === 1) doneU.add(k); }); layout(); },
    reset() { if (!P) return; const had = []; for (let i = 0; i < P.N; i++) if (st.m[i]) had.push(i); had.forEach((i, k) => anim.set(i, { t0: now() + k * 8, dur: 200, v0: st.m[i], v1: 0 }));
      st.m.fill(0); st.hist.length = 0; cleared = false; clearFx = null; hintFx = null; doneU.clear(); chk = QE.check(P, st); relight(null);
      const S = SND(); if (S && S.unplank && had.length) S.unplank(0, P.stars); if (opts.onMove) opts.onMove(st, { type: 'reset' }); kick(); },
    undo() { if (!P || cleared) return false; const h = QE.undo(P, st); if (!h) return false; hintFx = null;
      h.forEach(([i, v0]) => anim.set(i, { t0: now(), dur: 180, v0: -1, v1: v0 }));
      const S = SND(); if (S && S.unplank) S.unplank(lamps(), P.stars); chk = QE.check(P, st); relight(h.length === 1 ? h[0][0] : null);
      P.units.forEach((u, k) => { if (chk.full[k] !== 1) doneU.delete(k); else doneU.add(k); });
      if (opts.onMove) opts.onMove(st, { type: 'back', cells: h.map(x => x[0]) }); kick(); return true; },
    showHint(h) { if (!h || !P) return;
      if (h.kind === 'wrong') { flash.set(h.i, { t0: now() }); setTimeout(() => { if (P) { flash.set(h.i, { t0: now() }); kick(); } }, 720); hintFx = { kind: 'wrong', i: h.i }; }
      else if (h.kind === 'step') hintFx = { kind: 'step', i: h.i, v: h.v, cells: h.cells || [] };
      const S = SND(); if (S && S.hint) S.hint(); kick(); },
    clearHint() { hintFx = null; kick(); },
    setTheme(k) { T = SCENES[k] || SCENES.oak; layout(); },
    setPalette() {}, resize: layout,
    frameFor(p, aw, ah, cap, top) { top = top || 0; const c = fitCell(p, aw, ah - top, cap); fixCap = cap; fixTop = top; fixOn = true;
      const w = Math.floor(c * (p.n + BM)) + 4; return { tr: false, cell: c, w, h: w + top }; },
    unframe() { fixCap = 0; fixTop = 0; fixOn = false; },
    destroy() { if (ro) ro.disconnect(); wcv.remove(); cancelAnimationFrame(raf); clearTimeout(flT); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onCancel); P = null; },
    set(i, v) { return put(i, v, 'auto'); },
    select() {},
    hintAt(i, v, cells) { hintFx = i < 0 ? null : { kind: 'step', i, v: v || 2, cells: cells || [] }; kick(); },
    synth(type, x, y) { if (type === 'down') down(x, y, -1, 0); else if (type === 'move') move(x, y); else up(); },
    get state() { return st; }, get puzzle() { return P; }, get penActive() { return !!pen; }, get cleared() { return cleared; }, get turned() { return false; },
    localXY: i => cxy(i), nodeXY: i => { const R0 = cv.getBoundingClientRect(), [x, y] = cxy(i); return [R0.left + x, R0.top + y]; },
    edgeXY: i => { const R0 = cv.getBoundingClientRect(), [x, y] = cxy(i); return [R0.left + x, R0.top + y]; },
    get metrics() { return { cell, r: cell * .4, ox, oy, gut: 0, tr: false, layouts: layout.n | 0, draws: draw.n | 0, drawMs: draw.ms, raf, anim: [...anim.entries()] }; },
  };
}

// ------------------------------------------------------------------ a small still picture (lists, cards): the room, its lamps and light
// o: { sol (cell → lamp), ink: 0..1 (how much of the answer to show: the whole answer lights the room), at: { x, y, w, h, d } (a box of a shared canvas), pad }
function thumb(cv, P, scene, o) {
  o = o || {}; const T = SCENES[scene] || SCENES.oak;
  let g, w, h, d;
  if (o.at) { d = o.at.d; g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, o.at.x * d, o.at.y * d); w = o.at.w; h = o.at.h; }
  else { const R0 = cv.getBoundingClientRect();
    if (!(R0.width > 2 && R0.height > 2)) {
      cv._thumbReq = [P, scene, o];
      if (typeof ResizeObserver === 'function') {
        if (!cv._thumbRO) { cv._thumbRO = new ResizeObserver(() => { const r = cv.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && cv._thumbReq) { const q = cv._thumbReq; cv._thumbReq = null; cv._thumbRO.disconnect(); cv._thumbRO = null; thumb(cv, q[0], q[1], q[2]); } }); cv._thumbRO.observe(cv); }
      } else { const n2 = (o._tries | 0) + 1; if (n2 < 40) requestAnimationFrame(() => thumb(cv, P, scene, Object.assign({}, o, { _tries: n2 }))); }
      return; }
    if (cv._thumbRO) { cv._thumbRO.disconnect(); cv._thumbRO = null; } cv._thumbReq = null;
    w = R0.width; h = R0.height; d = Math.min(window.devicePixelRatio || 1, 3); cv.width = Math.round(w * d); cv.height = Math.round(h * d); g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); }
  if (!(w > 2 && h > 2)) return;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  if (!o.clear) { g.fillStyle = T.bg; g.fillRect(0, 0, w, h); }
  const pad = o.pad != null ? o.pad : Math.max(4, Math.min(w, h) * .08);
  let rad = 0; if (!o.at) { try { rad = parseFloat(getComputedStyle(cv).borderTopLeftRadius) || 0; } catch (e) {} }
  const room = rad >= Math.min(w, h) * .45 ? Math.min(w, h) / Math.SQRT2 - pad : Math.min(w, h) - pad * 2 - rad * .3;
  const c = room / (P.n + .4), x0 = (w - c * P.n) / 2, y0 = (h - c * P.n) / 2;
  if (!(c > .8)) { g.restore(); return; }
  paintRoom(g, P, T, x0, y0, c, seedOf(P), { mini: c < 16 });
  let sol = o.sol || null; if (!sol && o.ink) { if (!P._sol) P._sol = QE.solve(P); sol = P._sol; }
  const ink = o.ink == null ? 1 : o.ink, C = colOf[T.name];
  const m = new Int8Array(P.N);
  if (sol) { const list = []; for (let i = 0; i < P.N; i++) if (sol[i]) list.push(i); list.slice(0, Math.round(list.length * ink)).forEach(i => { m[i] = 2; }); }
  const L = QE.lit(P, m);
  for (let i = 0; i < P.N; i++) if (P.must[i]) cellLight(g, C, x0 + (i % P.n) * c, y0 + ((i / P.n) | 0) * c, c, L[i] ? 1 : 0);
  for (let i = 0; i < P.N; i++) if (P.clue[i] >= 0 && c >= 9) numberAt(g, C, T, x0 + (i % P.n + .5) * c, y0 + ((i / P.n | 0) + .5) * c, c, P.clue[i], 0);
  for (let i = 0; i < P.N; i++) if (m[i] === 2) { const x = x0 + (i % P.n + .5) * c, y = y0 + ((i / P.n | 0) + .5) * c;
    if (c >= 9) drawLamp(g, T, x, y, c * .32, {}); else { g.fillStyle = rgb(C.warm); g.beginPath(); g.arc(x, y, Math.max(1.2, c * .32), 0, 7); g.fill(); } }
  g.restore();
}

const PALETTES = SC_ORDER.map(k => ({ k }));
const palOfStage = g => SC_ORDER.indexOf(sceneOf(g));
const palOfDaily = (d, k) => { let h = 7; for (const c of d + k) h = (h * 31 + c.charCodeAt(0)) % 100003; return h % SC_ORDER.length; };
function stops(_, k) { const C = colOf[SC_ORDER[(k | 0) % SC_ORDER.length]]; return [C.fl, C.wall, C.warm, C.trim]; }
function journey(_, k) { const S = stops(_, k), out = []; for (let i = 0; i <= 64; i++) { const f = i / 64 * 3, j = Math.min(2, Math.floor(f)); out.push(mix(S[j], S[j + 1], f - j)); } return out; }
window.GalleryBoard = { create, thumb, SCENES, SC_ORDER, sceneOf, paintRoom, paintQuilt: paintRoom, drawLamp, drawStar: drawLamp, drawCross, PALETTES, palOfStage, palOfDaily, stops, journey };
})();
