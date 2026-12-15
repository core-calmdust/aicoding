// A headless BITBOX for Node: a small software 2D canvas (just what the BITBOX games draw with) and a loader that runs a
// game's scripts in a vm sandbox, so a check can step a game and save frames as PNG without a browser.
//   const H = require('./bitbox-headless.js'); const { G, BB, IN, shot } = H.load('puffer'); G.step(); shot(G, 'a.png');
// Fills, images (with the transform: translate / scale / rotate), globalAlpha, rect clips, patterns, image data.
// Text drawn with fillText is skipped (the games use the arcade font). Unknown canvas calls are counted in H.unknown.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..', 'bitbox');
const unknown = {};

/* ---------------- colours ---------------- */
const CC = new Map();
function parseColor(s) {
  if (typeof s !== 'string') return null;
  let c = CC.get(s); if (c) return c;
  let m;
  if (s[0] === '#') {
    const h = s.slice(1);
    if (h.length === 3) c = [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16), 1];
    else if (h.length === 6) c = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
    else if (h.length === 8) c = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), parseInt(h.slice(6, 8), 16) / 255];
  } else if ((m = s.match(/^rgba?\(([^)]+)\)$/))) {
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); c = [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  } else if (s === 'transparent') c = [0, 0, 0, 0];
  else if (s === 'black') c = [0, 0, 0, 1]; else if (s === 'white') c = [255, 255, 255, 1];
  if (!c) { unknown['color ' + s] = (unknown['color ' + s] || 0) + 1; c = [255, 0, 255, 1]; }
  CC.set(s, c); return c;
}

/* ---------------- the canvas ---------------- */
class Ctx {
  constructor(cv) { this.canvas = cv; this.reset(); }
  reset() { this.m = [1, 0, 0, 1, 0, 0]; this.globalAlpha = 1; this._fill = '#000'; this.clipR = null; this.stack = []; this.path = []; this.imageSmoothingEnabled = true; this.globalCompositeOperation = 'source-over'; this.font = ''; this.textAlign = 'left'; this.textBaseline = 'top'; this.strokeStyle = '#000'; this.lineWidth = 1; }
  get fillStyle() { return this._fill; } set fillStyle(v) { this._fill = v; }
  save() { this.stack.push({ m: this.m.slice(), a: this.globalAlpha, f: this._fill, c: this.clipR && this.clipR.slice(), op: this.globalCompositeOperation }); }
  restore() { const s = this.stack.pop(); if (!s) return; this.m = s.m; this.globalAlpha = s.a; this._fill = s.f; this.clipR = s.c; this.globalCompositeOperation = s.op; }
  transform(a, b, c, d, e, f) { const m = this.m; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
  translate(x, y) { this.transform(1, 0, 0, 1, x, y); }
  scale(x, y) { this.transform(x, 0, 0, y, 0, 0); }
  rotate(r) { const c = Math.cos(r), s = Math.sin(r); this.transform(c, s, -s, c, 0, 0); }
  setTransform(a, b, c, d, e, f) { if (typeof a === 'object') { const o = a; this.m = [o.a, o.b, o.c, o.d, o.e, o.f]; } else this.m = [a, b, c, d, e, f]; }
  resetTransform() { this.m = [1, 0, 0, 1, 0, 0]; }
  getTransform() { const m = this.m; return { a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5], is2D: true }; }
  beginPath() { this.path = []; }
  rect(x, y, w, h) { this.path.push([x, y, w, h, this.m.slice()]); }
  moveTo() {} lineTo() {} closePath() {} arc() {} ellipse() {} quadraticCurveTo() {} bezierCurveTo() {} stroke() {} strokeRect() {} fillText() {} strokeText() {}
  measureText(s) { return { width: String(s).length * 6 }; }
  fill() { for (const [x, y, w, h, m] of this.path) { const k = this.m; this.m = m; this.fillRect(x, y, w, h); this.m = k; } }
  clip() {
    let r = null;
    for (const [x, y, w, h, m] of this.path) { const b = bbox(m, x, y, w, h); r = r ? [Math.min(r[0], b[0]), Math.min(r[1], b[1]), Math.max(r[2], b[2]), Math.max(r[3], b[3])] : b; }
    if (!r) r = [0, 0, 0, 0];
    if (this.clipR) r = [Math.max(r[0], this.clipR[0]), Math.max(r[1], this.clipR[1]), Math.min(r[2], this.clipR[2]), Math.min(r[3], this.clipR[3])];
    this.clipR = r;
  }
  lim(x0, y0, x1, y1) {
    const W = this.canvas.width, H = this.canvas.height; let r = [Math.max(0, x0), Math.max(0, y0), Math.min(W, x1), Math.min(H, y1)];
    if (this.clipR) r = [Math.max(r[0], Math.round(this.clipR[0])), Math.max(r[1], Math.round(this.clipR[1])), Math.min(r[2], Math.round(this.clipR[2])), Math.min(r[3], Math.round(this.clipR[3]))];
    return r;
  }
  blend(o, r, g, b, a) {
    const d = this.canvas.data; if (a <= 0) return;
    if (this.globalCompositeOperation === 'destination-out') { d[o + 3] = Math.round(d[o + 3] * (1 - a)); return; }
    if (a >= 1) { d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255; return; }
    const da = d[o + 3] / 255, oa = a + da * (1 - a);
    d[o] = Math.round((r * a + d[o] * da * (1 - a)) / oa); d[o + 1] = Math.round((g * a + d[o + 1] * da * (1 - a)) / oa); d[o + 2] = Math.round((b * a + d[o + 2] * da * (1 - a)) / oa); d[o + 3] = Math.round(oa * 255);
  }
  fillRect(x, y, w, h) {
    if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
    const m = this.m, W = this.canvas.width, pat = typeof this._fill === 'object' && this._fill && this._fill.pat;
    const col = pat ? null : parseColor(this._fill);
    if (!pat && col[3] * this.globalAlpha <= 0) return;
    const ga = this.globalAlpha;
    const px = (o, X, Y) => {
      if (pat) { const p = pat, sx = ((X % p.width) + p.width) % p.width, sy = ((Y % p.height) + p.height) % p.height, so = (sy * p.width + sx) * 4, sa = p.data[so + 3] / 255; if (sa > 0) this.blend(o, p.data[so], p.data[so + 1], p.data[so + 2], sa * ga); }
      else this.blend(o, col[0], col[1], col[2], col[3] * ga);
    };
    if (!m[1] && !m[2]) {
      const X0 = Math.round(m[0] * x + m[4]), Y0 = Math.round(m[3] * y + m[5]), X1 = Math.round(m[0] * (x + w) + m[4]), Y1 = Math.round(m[3] * (y + h) + m[5]);
      const r = this.lim(Math.min(X0, X1), Math.min(Y0, Y1), Math.max(X0, X1), Math.max(Y0, Y1));
      for (let Y = r[1]; Y < r[3]; Y++) for (let X = r[0]; X < r[2]; X++) px((Y * W + X) * 4, X, Y);
      return;
    }
    const b = bbox(m, x, y, w, h), r = this.lim(Math.floor(b[0]), Math.floor(b[1]), Math.ceil(b[2]), Math.ceil(b[3])), inv = invert(m);
    for (let Y = r[1]; Y < r[3]; Y++) for (let X = r[0]; X < r[2]; X++) {
      const u = inv[0] * (X + 0.5) + inv[2] * (Y + 0.5) + inv[4], v = inv[1] * (X + 0.5) + inv[3] * (Y + 0.5) + inv[5];
      if (u >= x && u < x + w && v >= y && v < y + h) px((Y * W + X) * 4, X, Y);
    }
  }
  clearRect(x, y, w, h) {
    const m = this.m, W = this.canvas.width, d = this.canvas.data;
    const b = bbox(m, x, y, w, h), r = this.lim(Math.round(b[0]), Math.round(b[1]), Math.round(b[2]), Math.round(b[3]));
    for (let Y = r[1]; Y < r[3]; Y++) for (let X = r[0]; X < r[2]; X++) { const o = (Y * W + X) * 4; d[o] = d[o + 1] = d[o + 2] = d[o + 3] = 0; }
  }
  drawImage(src, a, b, c, d, e, f, g, h) {
    if (!src || !src.data) { unknown['drawImage of ' + (src && src.constructor && src.constructor.name)] = 1; return; }
    let sx = 0, sy = 0, sw = src.width, sh = src.height, dx, dy, dw, dh;
    if (e === undefined) { dx = a; dy = b; dw = c === undefined ? sw : c; dh = d === undefined ? sh : d; }
    else { sx = a; sy = b; sw = c; sh = d; dx = e; dy = f; dw = g; dh = h; }
    if (!dw || !dh || !sw || !sh) return;
    const m = this.m, W = this.canvas.width, ga = this.globalAlpha, sd = src.data, SW = src.width;
    if (!m[1] && !m[2] && m[0] === 1 && m[3] === 1 && dw === sw && dh === sh && Number.isInteger(dx + m[4]) && Number.isInteger(dy + m[5])) {
      const X0 = dx + m[4], Y0 = dy + m[5], r = this.lim(X0, Y0, X0 + dw, Y0 + dh);
      for (let Y = r[1]; Y < r[3]; Y++) for (let X = r[0]; X < r[2]; X++) { const so = ((Y - Y0 + sy) * SW + (X - X0 + sx)) * 4, al = sd[so + 3] / 255; if (al > 0) this.blend((Y * W + X) * 4, sd[so], sd[so + 1], sd[so + 2], al * ga); }
      return;
    }
    const bb = bbox(m, dx, dy, dw, dh), r = this.lim(Math.floor(bb[0]), Math.floor(bb[1]), Math.ceil(bb[2]), Math.ceil(bb[3])), inv = invert(m);
    for (let Y = r[1]; Y < r[3]; Y++) for (let X = r[0]; X < r[2]; X++) {
      const u = inv[0] * (X + 0.5) + inv[2] * (Y + 0.5) + inv[4], v = inv[1] * (X + 0.5) + inv[3] * (Y + 0.5) + inv[5];
      if (u < dx || u >= dx + dw || v < dy || v >= dy + dh) continue;
      const qx = Math.floor(sx + (u - dx) / dw * sw), qy = Math.floor(sy + (v - dy) / dh * sh);
      if (qx < 0 || qy < 0 || qx >= SW || qy >= src.height) continue;
      const so = (qy * SW + qx) * 4, al = sd[so + 3] / 255; if (al > 0) this.blend((Y * W + X) * 4, sd[so], sd[so + 1], sd[so + 2], al * ga);
    }
  }
  createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
  getImageData(x, y, w, h) { const o = this.createImageData(w, h), W = this.canvas.width; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = ((y + j) * W + x + i) * 4, t = (j * w + i) * 4; for (let k = 0; k < 4; k++) o.data[t + k] = this.canvas.data[s + k] || 0; } return o; }
  putImageData(im, x, y) { const W = this.canvas.width, H = this.canvas.height; for (let j = 0; j < im.height; j++) for (let i = 0; i < im.width; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const s = (j * im.width + i) * 4, t = (Y * W + X) * 4; for (let k = 0; k < 4; k++) this.canvas.data[t + k] = im.data[s + k]; } }
  createPattern(cv) { return { pat: cv }; }
  createLinearGradient() { return { addColorStop() {}, pat: null }; }
}
function bbox(m, x, y, w, h) {
  const pts = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([u, v]) => [m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]]);
  return [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
}
function invert(m) { const [a, b, c, d, e, f] = m, det = a * d - b * c; return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det]; }
class Canvas {
  constructor() { this._w = 300; this._h = 150; this.data = new Uint8ClampedArray(this._w * this._h * 4); this.ctx = null; this.style = {}; }
  get width() { return this._w; } set width(v) { this._w = v | 0; this.data = new Uint8ClampedArray(this._w * this._h * 4); if (this.ctx) this.ctx.reset(); }
  get height() { return this._h; } set height(v) { this._h = v | 0; this.data = new Uint8ClampedArray(this._w * this._h * 4); if (this.ctx) this.ctx.reset(); }
  getContext() { return this.ctx || (this.ctx = new Ctx(this)); }
  addEventListener() {} getBoundingClientRect() { return { left: 0, top: 0, width: this._w, height: this._h }; }
  toPNG() { return png(this._w, this._h, this.data); }
}

/* ---------------- PNG ---------------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc(buf) { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); }
function png(w, h, rgba, scale) {
  scale = scale || 1; const W = w * scale, H = h * scale, raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) { raw[y * (W * 4 + 1)] = 0; for (let x = 0; x < W; x++) { const s = (Math.floor(y / scale) * w + Math.floor(x / scale)) * 4, t = y * (W * 4 + 1) + 1 + x * 4; raw[t] = rgba[s]; raw[t + 1] = rgba[s + 1]; raw[t + 2] = rgba[s + 2]; raw[t + 3] = 255; } }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 6; ih[10] = 0; ih[11] = 0; ih[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/* ---------------- the game in a sandbox ---------------- */
function load(id, o) {
  o = o || {};
  const store = {}, sounds = [];
  const win = {
    console, Math, JSON, Date, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, performance: { now: () => Date.now() },
    requestAnimationFrame: () => 0, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
    navigator: { getGamepads: () => [], userAgent: 'node' }, location: { search: '', href: '' },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    document: { createElement: () => new Canvas(), addEventListener() {}, body: {}, documentElement: { style: {} }, querySelector: () => null, getElementById: () => null },
    Chip: { play: n => sounds.push(['play', n]), stop: () => sounds.push(['stop']), sfx: n => sounds.push(['sfx', n]), pause() {}, fresh: {} },
  };
  win.window = win; win.globalThis = win; win.self = win;
  const ctx = vm.createContext(win);
  const run = f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  for (const f of ['js/core.js', 'js/stagecard.js', 'js/modesel.js']) run(f);
  // the game's own files, in the order js/games.js lists them
  const list = fs.readFileSync(path.join(ROOT, 'js/games.js'), 'utf8');
  const line = list.split('\n').find(l => l.includes("id: '" + id + "'"));
  const files = o.files || (line ? [...line.matchAll(/'(games\/[^']+?)(\?v=\d+)?'/g)].map(m => m[1]) : null);
  if (!files) throw new Error('no games.js line for ' + id + ' (pass o.files)');
  win.BB.loading = id; for (const f of files) run(f); win.BB.loading = null;
  const G = win.BB.GAMES.find(g => g.id === id); win.BB.useSprites(id);
  const screen = new Canvas(); screen.width = G.w; screen.height = G.h;
  const shot = (file, scale) => { const c = screen.getContext('2d'); c.reset(); c.fillStyle = '#000'; c.fillRect(0, 0, G.w, G.h); G.draw(c); fs.writeFileSync(file, png(G.w, G.h, screen.data, scale || 2)); };
  return { G, BB: win.BB, IN: win.BB.IN, win, sounds, store, shot, screen };
}

module.exports = { load, Canvas, png, unknown };
