// PETTANTAN! (Mega Drive): run the browser game's own drawing code (bitbox/games/mochi) in node against a fake 2D canvas
// that records palette letters instead of RGB, so the Mega Drive art is converted from exactly the pictures the browser
// version draws (backdrops, tiles, story scenes, title), not redrawn by hand.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '../../..');

class FCanvas {
  constructor(w, h) { this.width = w; this.height = h; this.buf = new Array(w * h).fill(null); this.ctx = new FCtx(this); }
  getContext() { return this.ctx; }
  get(x, y) { return x < 0 || y < 0 || x >= this.width || y >= this.height ? null : this.buf[y * this.width + x]; }
  set(x, y, c) { if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.buf[y * this.width + x] = c; }
  clone() { const c = new FCanvas(this.width, this.height); c.buf = this.buf.slice(); return c; }
}
let HEX2L = {};
class FCtx {
  constructor(cv) { this.canvas = cv; this.st = { m: [1, 0, 0, 1, 0, 0], a: 1, fs: null, clip: null }; this.stack = []; this.path = []; this.imageSmoothingEnabled = false; this.originY = 0; }
  set fillStyle(v) { this.st.fs = v; } get fillStyle() { return this.st.fs; }
  set globalAlpha(v) { this.st.a = v; } get globalAlpha() { return this.st.a; }
  letter() { const v = this.st.fs; if (v == null) return null; const k = String(v).toLowerCase(); return HEX2L[k] != null ? HEX2L[k] : (v.length === 1 ? v : null); }
  save() { this.stack.push(JSON.parse(JSON.stringify(this.st))); }
  restore() { if (this.stack.length) this.st = this.stack.pop(); }
  translate(x, y) { const m = this.st.m; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; }
  scale(x, y) { const m = this.st.m; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; }
  // BBCard._t stamps glyph canvases only where the matrix is plain; a recorded letter canvas always takes its dot-by-dot path
  getTransform() { return { a: NaN, b: 0, c: 0, d: 1, e: 0, f: 0 }; }
  rotate(r) { const m = this.st.m, c = Math.cos(r), s = Math.sin(r); const [a, b, cc, d] = m; m[0] = a * c + cc * s; m[1] = b * c + d * s; m[2] = a * -s + cc * c; m[3] = b * -s + d * c; }
  inClip(x, y) { const c = this.st.clip; return !c || (x >= c[0] && y >= c[1] && x < c[2] && y < c[3]); }
  plot(x, y, l) { if (this.st.a < 0.5 || l == null) return; if (!this.inClip(x, y)) return; this.canvas.set(x, y - this.originY, l); }
  fillRect(x, y, w, h) {
    const m = this.st.m, l = this.letter();
    if (m[1] || m[2]) {   // turned (a seal at an angle): each unit pixel's centre, mapped
      for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const px = x + u + 0.5, py = y + v + 0.5; this.plot(Math.floor(m[0] * px + m[2] * py + m[4]), Math.floor(m[1] * px + m[3] * py + m[5]), l); }
      return;
    }
    const x0 = Math.round(m[0] * x + m[4]), y0 = Math.round(m[3] * y + m[5]), x1 = Math.round(m[0] * (x + w) + m[4]), y1 = Math.round(m[3] * (y + h) + m[5]);
    for (let yy = Math.min(y0, y1); yy < Math.max(y0, y1); yy++) for (let xx = Math.min(x0, x1); xx < Math.max(x0, x1); xx++) this.plot(xx, yy, l);
  }
  clearRect(x, y, w, h) { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.canvas.set(xx, yy, null); }
  beginPath() { this.path = []; }
  arc(cx, cy, r) { const m = this.st.m; this.path.push({ k: 'arc', cx: m[0] * cx + m[4], cy: m[3] * cy + m[5], r: r * Math.abs(m[0]) }); }
  rect(x, y, w, h) { const m = this.st.m; this.path.push({ k: 'rect', x0: m[0] * x + m[4], y0: m[3] * y + m[5], x1: m[0] * (x + w) + m[4], y1: m[3] * (y + h) + m[5] }); }
  fill() {
    const l = this.letter();
    for (const p of this.path) {
      if (p.k === 'arc') { for (let y = Math.floor(p.cy - p.r); y <= Math.ceil(p.cy + p.r); y++) for (let x = Math.floor(p.cx - p.r); x <= Math.ceil(p.cx + p.r); x++) { const dx = x + 0.5 - p.cx, dy = y + 0.5 - p.cy; if (dx * dx + dy * dy <= p.r * p.r) this.plot(x, y, l); } }
      else for (let y = Math.round(p.y0); y < Math.round(p.y1); y++) for (let x = Math.round(p.x0); x < Math.round(p.x1); x++) this.plot(x, y, l);
    }
  }
  clip() { const p = this.path.find(q => q.k === 'rect'); if (!p) return; const c = [Math.round(p.x0), Math.round(p.y0), Math.round(p.x1), Math.round(p.y1)]; const o = this.st.clip; this.st.clip = o ? [Math.max(o[0], c[0]), Math.max(o[1], c[1]), Math.min(o[2], c[2]), Math.min(o[3], c[3])] : c; }
  createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
  putImageData(im, x0, y0) {
    for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) {
      const o = (y * im.width + x) * 4; if (!im.data[o + 3]) { this.canvas.set(x0 + x, y0 + y, null); continue; }
      const hex = '#' + [0, 1, 2].map(k => im.data[o + k].toString(16).padStart(2, '0')).join('');
      this.canvas.set(x0 + x, y0 + y, HEX2L[hex]);
    }
  }
  drawImage(img, x, y, w, h, ...r) {
    if (!(img instanceof FCanvas)) return;
    if (r.length === 4) {   // (img, sx, sy, sw, sh, dx, dy, dw, dh): the part, at 1:1 (the scroll's wave strip)
      const [sx, sy, sw, sh] = [x, y, w, h], [dx, dy] = r, part = new FCanvas(sw, sh);
      for (let yy = 0; yy < sh; yy++) for (let xx = 0; xx < sw; xx++) part.set(xx, yy, img.get(sx + xx, sy + yy));
      return this.drawImage(part, dx, dy, r[2], r[3]);
    }
    w = w == null ? img.width : w; h = h == null ? img.height : h;
    const m = this.st.m, det = m[0] * m[3] - m[1] * m[2];
    // device-space bounding box of the destination rectangle
    const pts = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([u, v]) => [m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]]);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    for (let dy = Math.floor(Math.min(...ys)); dy < Math.ceil(Math.max(...ys)); dy++) for (let dx = Math.floor(Math.min(...xs)); dx < Math.ceil(Math.max(...xs)); dx++) {
      const px = dx + 0.5 - m[4], py = dy + 0.5 - m[5];
      const u = (m[3] * px - m[2] * py) / det, v = (-m[1] * px + m[0] * py) / det;   // user space
      if (u < x || v < y || u >= x + w || v >= y + h) continue;
      const sx = Math.floor((u - x) * img.width / w), sy = Math.floor((v - y) * img.height / h);
      const l = img.get(sx, sy); if (l != null) this.plot(dx, dy, l);
    }
  }
  measureText() { return { width: 0 }; }
  fillText() {}
  strokeRect() {}
}

// canvas patterns (stagecard.js K.pat / dith / dim fill with a cached 4×4 pattern since #6152): the fake canvas keeps a
// pattern as a name (its state is copied by JSON on save()) and fillRect tiles the pattern's letters from the origin
{ const X = FCtx.prototype, PATS = [], fr = X.fillRect;
  X.createPattern = cv => '\u0001pat' + (PATS.push(cv) - 1);
  X.fillRect = function (x, y, w, h) {
    const v = this.st.fs; if (typeof v !== 'string' || v.charCodeAt(0) !== 1) return fr.call(this, x, y, w, h);
    const P = PATS[+v.slice(4)], m = this.st.m, a = this.st.a;
    if (m[1] || m[2]) throw new Error('a pattern on a turned canvas');
    const x0 = Math.round(m[0] * x + m[4]), y0 = Math.round(m[3] * y + m[5]), x1 = Math.round(m[0] * (x + w) + m[4]), y1 = Math.round(m[3] * (y + h) + m[5]);
    for (let yy = Math.min(y0, y1); yy < Math.max(y0, y1); yy++) for (let xx = Math.min(x0, x1); xx < Math.max(x0, x1); xx++) {
      const l = P.get((((xx - m[4]) % P.width) + P.width) % P.width, (((yy - m[5]) % P.height) + P.height) % P.height); if (l != null && a >= 0.5) this.plot(xx, yy, l); }
  };
}

function load(opts) {
  opts = opts || {};
  const doc = { createElement: () => new FCanvas(1, 1) };
  // a canvas made by createElement gets its size later: give it a resizable buffer
  doc.createElement = () => { const c = new FCanvas(1, 1); let w = 1, h = 1; Object.defineProperty(c, 'width', { get: () => w, set: v => { w = v; c.buf = new Array(w * h).fill(null); } }); Object.defineProperty(c, 'height', { get: () => h, set: v => { h = v; c.buf = new Array(w * h).fill(null); } }); return c; };
  const noop = () => {};
  const sb = { console, Math, Array, Object, Error, Uint8Array, Uint8ClampedArray, Float32Array, JSON, String, Number, Map, Set, Promise, parseInt,
    document: doc, navigator: {}, addEventListener: noop, localStorage: { getItem: () => null, setItem: noop }, performance: { now: () => 0 } };
  sb.window = sb;
  sb.Chip = { play: noop, stop: noop, sfx: noop, tempo: noop, fade: noop };
  vm.createContext(sb);
  for (const f of ['bitbox/js/core.js', 'bitbox/games/mochi/sprites.js', 'bitbox/games/mochi/physics.js', 'bitbox/games/mochi/stages.js', 'bitbox/games/mochi/jpfont.js', 'bitbox/games/mochi/screens.js', 'bitbox/games/mochi/game.js']) {
    let code = fs.readFileSync(path.join(ROOT, f), 'utf8');
    // game.js keeps its texts and drawing helpers inside its closure: hand them out
    // screens.js keeps its bills, the pile and the bubble inside its closure: hand them out
    if (f.endsWith('screens.js')) code = code.replace(/window\.MochiScreens = SCR;/, 'window.MochiScreens = SCR; window.__MOCHI_SCR = { art, pileOf, flutter, lying, shadowAt, bubble, PRE, NB, NA, TX, GY, CX, KX, KY, CR };');
    if (f.endsWith('game.js')) code = code.replace(/BB\.add\(G\);\s*\}\)\(\);\s*$/, 'BB.add(G); window.__MOCHI = { JA, OPENING, ENDING, ENDS, ENDING2, TEAR2, ENDING3, TEAR3, QUOTES, THEMES, ITEMS, ITEM_PTS, drawBackdrop, drawAmbient, drawTile, drawLadder, drawPole, drawSticky, drawZenzai, ZZ }; })();');
    vm.runInContext(code, sb, { filename: f });
  }
  HEX2L = {}; for (const k in sb.BB.PAL) HEX2L[sb.BB.PAL[k].toLowerCase()] = k;
  const G = sb.BB.GAMES.find(g => g.id === 'mochi');
  const consts = sb.__MOCHI;
  if (!sb.__MOCHI_SCR) throw new Error('screens.js export hook did not match');
  if (!consts) throw new Error('game.js export hook did not match');
  // the English tutorial lines (bitbox/js/i18n.js)
  const isb = { window: {}, console }; isb.window = isb; vm.createContext(isb); vm.runInContext(fs.readFileSync(path.join(ROOT, 'bitbox/js/i18n.js'), 'utf8'), isb);
  const I = isb.BB_I18N; const tutEn = {}, tutJa = {}; for (let i = 1; i <= 10; i++) { tutEn['tut' + i] = I.en['tut' + i]; tutJa['tut' + i] = I.ja['tut' + i]; }
  return { sb, BB: sb.BB, G, tutJa, Ph: sb.MochiPhys, STAGES: sb.MochiStages, TUT: sb.MochiTutorial, BONUS: sb.MochiBonus, SPR: sb.MochiSprites, JP: sb.MochiJP, consts, scr: sb.__MOCHI_SCR, tutEn, PAL: sb.BB.PAL };
}
module.exports = { FCanvas, FCtx, load };
