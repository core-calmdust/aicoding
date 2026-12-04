/* のびのびニャロロン — the board: the room (a sunken floor in a raised frame, blocks that stand up from it and throw soft shadows to the
   lower right, the floor marks), the character (pixel art: a 16-pixel cell, drawn into a small canvas and scaled up sharp; the
   body is a tube with corners, the head an upright face whose eyes look where it goes), the stretching / shrinking animation,
   the touch (drag from the head, swipe anywhere, tap the body to rewind to that cell), the keys, and the effects.
   Nothing is drawn while nothing moves (only a blink now and then, and the twinkle of the moving skins at a few frames a second).
   API: NobiBoard.create(canvas, opts) → { load(P, st?), reset(), undo(), rewindTo(len), go(dir), showHint(h), state, puzzle,
     penActive, resize(), setTheme(scene), setPalette(k), setSkin(id), cellXY(c), synth(type, x, y), destroy(), cleared }
   opts: { mini, theme, sound, haptics(), skin(), onStart, onMove(st, ev), onDead, onDone, topGap() }
   NobiBoard.thumb(canvas, P, theme, { ink 0–1, skin, at }) · NobiBoard.portrait(skinId, size) → data URL
   NobiBoard.SCENES · sceneOf(i) · palOfStage(i) · palOfDaily(date, tier) */
(function () {
'use strict';
const E = window.NobiEngine;
const SKN = () => window.NobiSkins;
const R = 16, MG = 8;   // pixels of a cell in the pixel canvas, and the margin round it (ears, tails)
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
// the rooms (soft colours; the reference pink is calmed down)
const SCENES = {
  sakura: { rim: '#e7a1bd', side: '#c47a9a', floor: '#a7708a', floor2: '#a26b85', edge: '#fff0f6', sh: 'rgba(72,24,48,.46)', mark: '#ffe3ee', bg: '#2c1d26' },
  mint: { rim: '#97d3bf', side: '#69ad97', floor: '#5a8f82', floor2: '#568a7d', edge: '#effff9', sh: 'rgba(10,48,40,.46)', mark: '#e2fff5', bg: '#162925' },
  lilac: { rim: '#b9a8e6', side: '#8f7dc3', floor: '#71639c', floor2: '#6c5e96', edge: '#f6f2ff', sh: 'rgba(28,18,62,.46)', mark: '#ece6ff', bg: '#1f1a31' },
  peach: { rim: '#f0b896', side: '#cc8f6c', floor: '#a7765f', floor2: '#a1705a', edge: '#fff4ec', sh: 'rgba(70,32,14,.46)', mark: '#ffeadc', bg: '#2a1d17' },
  sky: { rim: '#a3cbeb', side: '#76a2cb', floor: '#5f84a6', floor2: '#5a7fa0', edge: '#f1f8ff', sh: 'rgba(14,32,62,.46)', mark: '#e4f2ff', bg: '#17222e' },
  lemon: { rim: '#e3d495', side: '#bfae6d', floor: '#958a5e', floor2: '#908459', edge: '#fffbe8', sh: 'rgba(52,44,10,.46)', mark: '#fff6d2', bg: '#25221a' },
  matcha: { rim: '#b9d394', side: '#8faf6a', floor: '#6d8a57', floor2: '#688452', edge: '#f6ffe9', sh: 'rgba(24,44,12,.46)', mark: '#efffde', bg: '#1b2416' },
  night: { rim: '#6f7cb4', side: '#525e92', floor: '#363e66', floor2: '#333a61', edge: '#dfe6ff', sh: 'rgba(6,8,26,.55)', mark: '#d7defc', bg: '#141729' },
};
const SC_KEYS = Object.keys(SCENES);
const sceneOf = i => SC_KEYS[((i | 0) % SC_KEYS.length + SC_KEYS.length) % SC_KEYS.length];
const palOfStage = i => ((i | 0) * 7 + 3) % 10;
const palOfDaily = (d, k) => (E.hashStr(d + k) % 10);
const PIPE = ['#b48ce0', '#62c2b0', '#e6b062'];
const RUG = ['#e9a3a6', '#8fc1e6', '#c6b0ea', '#e8cf8c'];
const SNACK = [0xf08a8a, 0xf3b45a, 0xe86a8a, 0xa6d36a, 0xb48ae6, 0x7ac6e8, 0xf0c060, 0xe98ab8, 0x8ad6b4];
const rgbS = n => '#' + (n >>> 0).toString(16).padStart(6, '0');
const lerp = (a, b, f) => a + (b - a) * f;

/* ---------------------------------------------------------------- the painter (shared by the board, the thumbnails and portraits) */
function Painter(cv, o) {
  this.cv = cv; this.o = o || {}; this.ctx = cv.getContext('2d');
  this.low = document.createElement('canvas'); this.lx = this.low.getContext('2d');
  this.st = document.createElement('canvas'); this.sx = this.st.getContext('2d');
  this.shc = document.createElement('canvas'); this.shx = this.shc.getContext('2d');
  this.scene = SCENES.sakura; this.skin = '';
}
Painter.prototype.layout = function (P, box) {
  // box: { W, H (device px), top (device px reserved above), pad }
  this.P = P; const w = P.w, h = P.h;
  const pad = box.pad, avW = box.W - pad * 2, avH = box.H - box.top - pad * 2;
  let cs = Math.min(avW / (w + .9), avH / (h + 1.05), box.max || 1e9);
  const sc = cs / R; const snap = sc >= 2.5 ? Math.floor(sc * 2) / 2 : sc; cs = Math.max(8, Math.floor(snap * R));
  this.cs = cs; this.k = cs / R;
  this.rim = Math.round(cs * .42); this.hgt = Math.round(cs * .2);
  this.x0 = Math.round((box.W - w * cs) / 2); this.y0 = Math.round(box.top + pad + (avH - h * cs - this.hgt) / 2 + this.rim * .3);
  this.LW = w * R + MG * 2; this.LH = h * R + MG * 2;
  this.low.width = this.LW; this.low.height = this.LH; this.shc.width = this.LW; this.shc.height = this.LH;
  this.img = this.lx.createImageData(this.LW, this.LH); this.buf = new Uint32Array(this.img.data.buffer);
  this.sim = this.shx.createImageData(this.LW, this.LH); this.sbuf = new Uint32Array(this.sim.data.buffer);
  this.mask = new Int16Array(this.LW * this.LH);
};
Painter.prototype.cellRect = function (c) { const P = this.P, x = c % P.w, y = (c / P.w) | 0; return [this.x0 + x * this.cs, this.y0 + y * this.cs]; };
// ---- the room (drawn once into this.st)
Painter.prototype.paintStatic = function () {
  const P = this.P, S = this.scene, cs = this.cs, rim = this.rim, hg = this.hgt, x0 = this.x0, y0 = this.y0, W = P.w * cs, H = P.h * cs;
  this.st.width = this.cv.width; this.st.height = this.cv.height;
  const c = this.sx; c.clearRect(0, 0, this.st.width, this.st.height);
  const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
  if (!this.o.noRoom) {
    // the frame: a raised tray with its front face and a soft shadow on the page
    c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = cs * .5; c.shadowOffsetY = cs * .18;
    c.fillStyle = S.side; rr(x0 - rim, y0 - rim, W + rim * 2, H + rim * 2 + hg, rim * .7); c.fill(); c.restore();
    c.fillStyle = S.rim; rr(x0 - rim, y0 - rim, W + rim * 2, H + rim * 2, rim * .7); c.fill();
    // a light lip on the frame's top edge
    c.save(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = Math.max(1, cs * .03); rr(x0 - rim + c.lineWidth, y0 - rim + c.lineWidth, W + rim * 2 - c.lineWidth * 2, H + rim * 2 - c.lineWidth * 2, rim * .6); c.stroke(); c.restore();
    // the floor
    c.fillStyle = S.floor; c.fillRect(x0, y0, W, H);
    for (let i = 0; i < P.n; i++) { if (P.wall[i]) continue; const [x, y] = this.cellRect(i); if (((i % P.w) + ((i / P.w) | 0)) & 1) { c.fillStyle = S.floor2; c.fillRect(x, y, cs, cs); } }
    // floor seams (very soft)
    c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = Math.max(1, cs * .02); c.beginPath();
    for (let i = 0; i < P.n; i++) { if (P.wall[i]) continue; const [x, y] = this.cellRect(i); c.moveTo(x + 1, y + cs * .5); c.lineTo(x + 1, y + 1); c.lineTo(x + cs * .5, y + 1); } c.stroke();
    // the shadows of the frame (top and left inner sides) and the blocks, falling to the lower right onto the floor: drawn small and
    // scaled up smooth (a soft edge in every browser; canvas shadows and filters are not reliable on phones)
    { const q = Math.max(2, Math.round(cs / 7)), sw = Math.ceil(this.st.width / q) + 2, shh = Math.ceil(this.st.height / q) + 2;
      const sc = document.createElement('canvas'); sc.width = sw; sc.height = shh; const g = sc.getContext('2d');
      const ox = cs * .17, oy = cs * .22; g.fillStyle = '#000';
      g.fillRect(0, 0, sw, (y0 + oy) / q); g.fillRect(0, 0, (x0 + ox) / q, shh);
      for (let i = 0; i < P.n; i++) if (P.wall[i]) { const [x, y] = this.cellRect(i); g.fillRect((x + ox) / q, (y - hg + oy) / q, cs / q, (cs + hg) / q); }
      const sc2 = document.createElement('canvas'); sc2.width = Math.ceil(sw / 2); sc2.height = Math.ceil(shh / 2); const g2 = sc2.getContext('2d'); g2.imageSmoothingEnabled = true; g2.drawImage(sc, 0, 0, sc2.width, sc2.height);
      c.save(); c.beginPath(); c.rect(x0, y0, W, H); c.clip(); c.globalAlpha = .5; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      const tint = document.createElement('canvas'); tint.width = sc2.width; tint.height = sc2.height; const tg = tint.getContext('2d'); tg.drawImage(sc2, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = S.sh.replace(/[\d.]+\)$/, '1)'); tg.fillRect(0, 0, tint.width, tint.height);
      c.drawImage(tint, 0, 0, tint.width * q * 2, tint.height * q * 2); c.restore(); }
    // the blocks: the front face (where the floor is below), then the top, lifted by the height
    for (let i = 0; i < P.n; i++) if (P.wall[i]) { const [x, y] = this.cellRect(i), y2 = (i / P.w | 0) + 1; const below = y2 < P.h ? P.wall[i + P.w] : 1; if (!below) { c.fillStyle = S.side; c.fillRect(x, y + cs - hg, cs, hg); } }
    c.fillStyle = S.rim; for (let i = 0; i < P.n; i++) if (P.wall[i]) { const [x, y] = this.cellRect(i); c.fillRect(x, y - hg, cs, cs); }
    // the floor's edge line (light, like a lit lip round the room's floor) and the blocks' lit edges
    c.strokeStyle = S.edge; c.lineWidth = Math.max(1.2, cs * .045); c.lineCap = 'round'; c.globalAlpha = .9; c.beginPath();
    const isWall = (x, y) => x < 0 || y < 0 || x >= P.w || y >= P.h || P.wall[y * P.w + x];
    const inset = cs * .09;
    for (let i = 0; i < P.n; i++) { if (P.wall[i]) continue; const x = i % P.w, y = (i / P.w) | 0, [X, Y] = this.cellRect(i);
      if (isWall(x, y - 1)) { c.moveTo(X, Y - inset - (y > 0 ? hg : 0)); c.lineTo(X + cs, Y - inset - (y > 0 ? hg : 0)); }
      if (isWall(x - 1, y)) { const yy = y > 0 && isWall(x - 1, y) && x > 0 ? hg : 0; c.moveTo(X - inset, Y - yy); c.lineTo(X - inset, Y + cs - (x > 0 && isWall(x - 1, y) ? hg : 0)); }
      if (isWall(x + 1, y)) { c.moveTo(X + cs + inset, Y - (x < P.w - 1 ? hg : 0)); c.lineTo(X + cs + inset, Y + cs - (x < P.w - 1 ? hg : 0)); }
      if (isWall(x, y + 1)) { const yy = y < P.h - 1 ? hg : 0; c.moveTo(X, Y + cs + inset - yy); c.lineTo(X + cs, Y + cs + inset - yy); } }
    c.stroke(); c.globalAlpha = 1;
  }
  // the marks on the floor
  for (let i = 0; i < P.n; i++) { if (P.wall[i]) continue; this.paintMark(c, i, P); }
  this.paintRugs(c);
};
Painter.prototype.paintMark = function (c, i, P) {
  const cs = this.cs, [x, y] = this.cellRect(i), cx = x + cs / 2, cy = y + cs / 2, S = this.scene;
  c.save(); c.translate(cx, cy); c.lineCap = 'round'; c.lineJoin = 'round';
  if (P.arr[i] >= 0) {
    c.rotate(P.arr[i] * Math.PI / 2); c.strokeStyle = S.mark; c.globalAlpha = .78; c.lineWidth = cs * .09;
    for (const o of [-.16, .1]) { c.beginPath(); c.moveTo(-cs * .2, (o + .12) * cs); c.lineTo(0, (o - .08) * cs); c.lineTo(cs * .2, (o + .12) * cs); c.stroke(); }
  } else if (P.str[i] === 1) {
    c.strokeStyle = S.mark; c.globalAlpha = .72; c.lineWidth = cs * .07;
    c.beginPath(); c.moveTo(-cs * .3, 0); c.lineTo(cs * .3, 0); c.moveTo(0, -cs * .3); c.lineTo(0, cs * .3); c.stroke();
    c.fillStyle = S.mark; c.globalAlpha = .9; c.beginPath(); c.arc(0, 0, cs * .08, 0, 7); c.fill();
    c.globalAlpha = .55; c.lineWidth = cs * .05; c.beginPath(); c.rect(-cs * .36, -cs * .36, cs * .72, cs * .72); c.stroke();
  } else if (P.str[i] === 2) {
    c.strokeStyle = S.mark; c.globalAlpha = .78; c.lineWidth = cs * .075;
    for (let q = 0; q < 4; q++) { c.save(); c.rotate(q * Math.PI / 2); c.beginPath(); c.arc(-cs * .5, -cs * .5, cs * .32, 0, Math.PI / 2); c.stroke(); c.restore(); }
  } else if (P.warp[i] >= 0) {
    const k = this.pipeIdx(i), col = PIPE[k];
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(cs * .05, cs * .08, cs * .42, cs * .4, 0, 0, 7); c.fill();
    c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, cs * .42, cs * .4, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-cs * .06, -cs * .08, cs * .3, cs * .26, 0, 0, 7); c.fill();
    c.fillStyle = '#1d1726'; c.beginPath(); c.ellipse(0, cs * .03, cs * .28, cs * .25, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = cs * .03; c.beginPath(); c.ellipse(0, cs * .03, cs * .2, cs * .17, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
  } else if (i === P.start && !this.o.noRoom) {
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(0, cs * .05, cs * .4, cs * .36, 0, 0, 7); c.fill();
  }
  c.restore();
};
Painter.prototype.pipeIdx = function (i) { const g = this.P.g[i]; return Math.max(0, 'abc'.indexOf(g)); };
Painter.prototype.paintRugs = function (c) {
  const P = this.P, cs = this.cs; if (!P.rules.zone) return;
  for (let z = 0; z < P.zsize.length; z++) {
    const col = RUG[z % RUG.length];
    c.save(); c.fillStyle = col; c.globalAlpha = .62;
    for (let i = 0; i < P.n; i++) if (P.zone[i] === z) { const [x, y] = this.cellRect(i); c.fillRect(x, y, cs, cs); }
    // the weave: soft diagonal threads
    c.globalAlpha = .16; c.strokeStyle = '#fff'; c.lineWidth = Math.max(1, cs * .03);
    for (let i = 0; i < P.n; i++) if (P.zone[i] === z) { const [x, y] = this.cellRect(i); c.beginPath(); for (let k = 1; k < 4; k++) { c.moveTo(x + cs * k / 4, y + 2); c.lineTo(x + cs * k / 4, y + cs - 2); } c.stroke(); }
    // the stitched edge round the rug
    c.globalAlpha = .95; c.strokeStyle = '#fff'; c.setLineDash([cs * .1, cs * .08]); c.lineWidth = Math.max(1.2, cs * .045); c.beginPath();
    const ins = cs * .1, isZ = (x, y) => x >= 0 && y >= 0 && x < P.w && y < P.h && P.zone[y * P.w + x] === z;
    for (let i = 0; i < P.n; i++) { if (P.zone[i] !== z) continue; const x = i % P.w, y = (i / P.w) | 0, [X, Y] = this.cellRect(i);
      if (!isZ(x, y - 1)) { c.moveTo(X + (isZ(x - 1, y) ? 0 : ins), Y + ins); c.lineTo(X + cs - (isZ(x + 1, y) ? 0 : ins), Y + ins); }
      if (!isZ(x, y + 1)) { c.moveTo(X + (isZ(x - 1, y) ? 0 : ins), Y + cs - ins); c.lineTo(X + cs - (isZ(x + 1, y) ? 0 : ins), Y + cs - ins); }
      if (!isZ(x - 1, y)) { c.moveTo(X + ins, Y + (isZ(x, y - 1) ? 0 : ins)); c.lineTo(X + ins, Y + cs - (isZ(x, y + 1) ? 0 : ins)); }
      if (!isZ(x + 1, y)) { c.moveTo(X + cs - ins, Y + (isZ(x, y - 1) ? 0 : ins)); c.lineTo(X + cs - ins, Y + cs - (isZ(x, y + 1) ? 0 : ins)); } }
    c.stroke(); c.restore();
  }
};
// ---- snacks (pixel fruit with their number)
const snackPix = {}, snackCv = {};
function snackSprite(k) {
  if (snackPix[k]) return snackPix[k];
  const col = SNACK[(k - 1) % SNACK.length], o = [];
  const sh = SKN() ? SKN().mix : (a) => a;
  const dark = sh(col, 0x3a2030, .45), light = sh(col, 0xffffff, .45);
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const d = (x - 5.5) ** 2 + (y - 6.5) ** 2; if (d < 20) { let c = col; if (d > 13.5) c = dark; else if ((x - 3.5) ** 2 + (y - 4.5) ** 2 < 2.2) c = light; o.push([x + 2, y + 3, c]); } }
  o.push([7, 1, 0x6a4a30], [7, 2, 0x6a4a30], [8, 1, 0x7cc46a], [9, 1, 0x7cc46a], [9, 0, 0x7cc46a], [10, 1, 0x5aa04a]);
  return (snackPix[k] = o);
}
// ---- the body (into the pixel canvas): vp = the cells shown, vlen = how far along (a fraction = the head part-way into the last).
// Every body pixel gets its segment, u (how far along the body, in pixels from the tail) and v (across the tube, -6 … 6): straight
// cells are a 12-pixel tube, corners a quarter ring round the cell's corner (a round bend), the ends round caps; the kind's pattern
// is drawn in (u, v), so stripes follow the body round the bends.
Painter.prototype.paintBody = function (vp, vlen, fx) {
  const P = this.P, LW = this.LW, LH = this.LH, mask = this.mask, buf = this.buf, sbuf = this.sbuf;
  if (!this.U || this.U.length !== mask.length) { this.U = new Float32Array(mask.length); this.V = new Float32Array(mask.length); this.ovr = new Int32Array(mask.length); }
  const U = this.U, V = this.V, ovr = this.ovr;
  mask.fill(0); buf.fill(0); sbuf.fill(0); ovr.fill(-1);
  const S = SKN(), skin = this.skin || (S ? S.starters[0] : ''), lk = S ? S.look(skin) : null;
  const n = Math.min(vp.length, Math.ceil(vlen - 1e-6)); if (!n) { this.lx.putImageData(this.img, 0, 0); this.shx.putImageData(this.sim, 0, 0); return null; }
  const full = Math.floor(vlen + 1e-6), f = vlen - full;
  const cx = c => MG + (c % P.w) * R, cy = c => MG + ((c / P.w) | 0) * R;
  const dirTo = (a, b) => E.dirOf(P, a, b);
  const isPipeStep = (a, b) => P.warp[a] === b && !E.isAdj(P, a, b);
  const bulge = fx && fx.bulge;
  const segs = Math.min(vp.length, full + (f > 1e-3 ? 1 : 0));
  let bx0 = LW, by0 = LH, bx1 = 0, by1 = 0;   // the body's box (only that part is coloured)
  const set = (x, y, sg, u, v) => { if (x < 2 || y < 2 || x >= LW - 2 || y >= LH - 2) return; const k = y * LW + x; mask[k] = sg + 1; U[k] = u; V[k] = v; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; };
  // local frame of a side d: along from that side into the cell, and across (left of travel positive)
  const frame = (d, px, py) => { const ax = px + .5, ay = py + .5; if (d === 0) return [ay, 8 - ax]; if (d === 2) return [16 - ay, ax - 8]; if (d === 3) return [ax, ay - 8]; return [16 - ax, 8 - ay]; };
  let headPx = null, headDir = -1, tailInfo = null;
  for (let i = 0; i < segs; i++) {
    const c = vp[i], X = cx(c), Y = cy(c);
    const partial = i === full && f > 1e-3;
    const prev = i > 0 ? vp[i - 1] : -1, next = i + 1 < segs ? vp[i + 1] : -1;
    const fat = bulge && Math.abs(bulge.at - i) < .6 ? 1.2 : 0, half = 5.6 + fat;
    const din = prev >= 0 && !isPipeStep(prev, c) ? dirTo(c, prev) : -1;   // the side the body comes in from
    const dout = !partial && next >= 0 && !isPipeStep(c, next) ? dirTo(c, next) : -1;
    const u0 = i * R;
    if (partial) {
      if (prev < 0) continue;
      if (din < 0) { for (let py = 0; py < R; py++) for (let px = 0; px < R; px++) { const r = Math.hypot(px + .5 - 8, py + .5 - 8); if (r <= Math.min(6, f * 9)) set(X + px, Y + py, i, u0 + 8, 0); } continue; }
      const L = f * R;
      for (let py = 0; py < R; py++) for (let px = 0; px < R; px++) { const [al, cr] = frame(din, px, py); if (al <= L && Math.abs(cr) <= half) set(X + px, Y + py, i, u0 + al, cr); }
      continue;
    }
    for (let py = 0; py < R; py++) for (let px = 0; px < R; px++) {
      let inside = false, u = u0 + 8, v = 0;
      if (din >= 0 && dout >= 0 && (din + 2) % 4 === dout) { const [al, cr] = frame(din, px, py); if (Math.abs(cr) <= half) { inside = true; u = u0 + al; v = cr; } }
      else if (din >= 0 && dout >= 0) {
        // a bend: the ring round the corner shared by the two sides
        const kx = (din === 1 || dout === 1) ? 16 : 0, ky = (din === 2 || dout === 2) ? 16 : 0;
        const r = Math.hypot(px + .5 - kx, py + .5 - ky);
        if (Math.abs(r - 8) <= half) { inside = true;
          const a0 = Math.atan2((din === 0 ? 0 : din === 2 ? 16 : 8) - ky, (din === 3 ? 0 : din === 1 ? 16 : 8) - kx), a = Math.atan2(py + .5 - ky, px + .5 - kx);
          let da = a - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
          u = u0 + Math.abs(da) / (Math.PI / 2) * 16; const turnLeft = ((dout - ((din + 2) & 3)) & 3) === 3; v = turnLeft ? 8 - r : r - 8; }
      } else {
        // an end: a tube from the one side to the middle, then a round cap (the tail's cell, a pipe's cell, a body of one cell)
        const d = din >= 0 ? din : dout;
        if (d < 0) { const r = Math.hypot(px + .5 - 8, py + .5 - 8); if (r <= 6.4 + fat) { inside = true; u = u0 + 8; v = 0; } }
        else { const [al, cr] = frame(d, px, py), r = Math.hypot(px + .5 - 8, py + .5 - 8);
          if ((al <= 8 && Math.abs(cr) <= half) || r <= half + .3) { inside = true; u = din >= 0 ? u0 + al : u0 + 16 - al; v = din >= 0 ? cr : -cr; } }
      }
      if (inside) set(X + px, Y + py, i, u, v);
    }
    if (i === 0 && dout >= 0 && din < 0) tailInfo = { c, d: (dout + 2) & 3 };
  }
  // the tail's tip: a taper out of the first cell, away from the body (or the kind's own end: a pom, a lamp …)
  if (tailInfo && lk && segs > 1) this.paintTail(tailInfo, lk, cx, cy, set, ovr);
  // where the head is (its cell's top-left in pixels) and which way it faces
  { const li = segs - 1, c = vp[li];
    if (li > 0 && full < vp.length && f > 1e-3) { const p = vp[li - 1]; if (isPipeStep(p, c)) { headPx = [cx(c), cy(c)]; headDir = (fx && fx.dir >= 0) ? fx.dir : 2; } else { const d = dirTo(p, c); headDir = d; headPx = [Math.round(lerp(cx(p), cx(c), f)), Math.round(lerp(cy(p), cy(c), f))]; } }
    else { headPx = [cx(c), cy(c)]; headDir = fx && fx.dir >= 0 ? fx.dir : 2; }
    if (fx && fx.shake) headPx[0] += fx.shake; }
  // colour: the kind's pattern in (u, v), a lit top-left edge, a shaded bottom-right, an outline
  const pal = lk ? lk.pal : { b: 0xf6e08a, l: 0xfff3c0, d: 0xd8b860, o: 0x5a4630, a: 0xe8c870, w: 0xffffff, k: 0x2f2a36, c: 0xf0a0b0, r: 0xe06070, g: 0xd0e8f8 };
  const pat = lk ? lk.pat : () => 'b', tm = (fx && fx.t) || 0, wave = fx && fx.wave;
  const O = pal.o, mix = S ? S.mix : (a) => a;
  const abgr = (rgb, a = 255) => ((a << 24) | ((rgb & 255) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 255)) >>> 0;
  const shadeCache = new Map();
  // the mask never reaches the outer two pixels, so the neighbours of the box are always inside the arrays
  const X0 = Math.max(1, bx0 - 1), X1 = Math.min(LW - 2, bx1 + 1), Y0 = Math.max(1, by0 - 1), Y1 = Math.min(LH - 3, by1 + 1);
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
    const k = y * LW + x, v = mask[k];
    if (!v) { if (mask[k - 1] || mask[k + 1] || mask[k - LW] || mask[k + LW]) buf[k] = abgr(O); continue; }
    const seg = v - 1;
    let col = ovr[k] >= 0 ? ovr[k] : pat(seg, ((x - MG) % R + R) % R, ((y - MG) % R + R) % R, tm, U[k], V[k]);
    if (typeof col === 'string') col = pal[col] != null ? pal[col] : pal.b;
    const up = !mask[k - LW], lf = !mask[k - 1], dn1 = !mask[k + LW], rt = !mask[k + 1], dn2 = !mask[k + 2 * LW];
    const key = col * 8 + (up || lf ? 1 : 0) + (dn1 || rt ? 2 : dn2 ? 4 : 0);
    let c2 = shadeCache.get(key);
    if (c2 == null) { c2 = col; if (up || lf) c2 = mix(col, 0xffffff, .38); else if (dn1 || rt) c2 = mix(col, O, .3); else if (dn2) c2 = mix(col, O, .14); shadeCache.set(key, c2); }
    if (wave) { const g = wave(seg); if (g > 0) c2 = mix(c2, 0xffffff, g); }
    buf[k] = abgr(c2); sbuf[k] = 0xff000000;
  }
  // the head
  if (headPx && S) {
    const face = (fx && fx.face) || 'n', ld = headDir >= 0 ? headDir : 2, lx2 = DX[ld], ly2 = DY[ld];
    const pix = S.head(skin, face, lx2, ly2, tm), bob = fx && fx.bob ? fx.bob : 0;
    for (const [px, py, rgb] of pix) { const X = headPx[0] + px, Y = headPx[1] + py + bob; if (X < 0 || Y < 0 || X >= LW || Y >= LH) continue; buf[Y * LW + X] = abgr(rgb); sbuf[Y * LW + X] = 0xff000000; }
  }
  this.lx.putImageData(this.img, 0, 0);
  this.shx.putImageData(this.sim, 0, 0);
  return { head: headPx, dir: headDir };
};
// the tail's end, beyond the first cell's round cap, pointing away from the body (d = that direction)
Painter.prototype.paintTail = function (T, lk, cx, cy, set, ovr) {
  const X = cx(T.c) + 8, Y = cy(T.c) + 8, d = T.d, pal = lk.pal, t = lk.tail, LW = this.LW;
  const put = (a, b, col) => { // a: out from the cell's middle along d (6 = the cap's edge), b: across
    const x = Math.floor(X + DX[d] * a + (d & 1 ? 0 : b)), y = Math.floor(Y + DY[d] * a + (d & 1 ? b : 0));
    set(x, y, 0, -a, b); if (col != null && x >= 0 && y >= 0 && x < LW && y < this.LH) ovr[y * LW + x] = col; };
  if (t === 'pom') { for (let a = 5; a <= 10; a++) for (let b = -3; b <= 3; b++) if ((a - 7.5) ** 2 + b * b <= 7.5) put(a, b, pal.w); }
  else if (t === 'lamp') { put(6, -3, 0xf07060); put(6, -2, 0xf07060); put(6, 2, 0xf07060); put(6, 3, 0xf07060); }
  else if (t === 'plug') { for (let a = 6; a <= 7; a++) for (let b = -1; b <= 1; b++) put(a, b, pal.d); put(8, -1, 0xc0c4cc); put(9, -1, 0xc0c4cc); put(8, 1, 0xc0c4cc); put(9, 1, 0xc0c4cc); }
  else if (t === 'stick') { for (let a = 6; a <= 11; a++) put(a, 0, 0xd8b07a); }
  else if (t === 'star') { put(7, 0, pal.a); put(8, 0, pal.a); put(9, 0, pal.a); put(8, -1, pal.a); put(8, 1, pal.a); put(10, 0, pal.a); put(8, -2, pal.a); put(8, 2, pal.a); }
  else if (t === 'feather') { for (let a = 6; a <= 10; a++) { const w = a < 9 ? 2 : 1; for (let b = -w; b <= w; b++) put(a, b + (a > 8 ? (a - 8) : 0), a > 8 ? pal.a : null); } }
  else if (t === 'wisp') { for (let a = 6; a <= 11; a++) { const w = Math.max(0, 3 - (a - 6) * .6); for (let b = -w; b <= w; b++) put(a, b + Math.round(Math.sin(a * .9) * 1.4), null); } }
  else { // a taper (cat, fox, snake, dragon, dog, rainbow …)
    const len = t === 'wag' ? 3 : t === 'brush' ? 5 : 5;
    for (let a = 6; a <= 6 + len; a++) { const w = Math.max(.5, 4.2 * (1 - (a - 6) / (len + 1))); for (let b = -Math.floor(w); b <= Math.floor(w); b++) put(a, b, (t === 'tip' && a >= 4 + len) ? pal.d : (t === 'brush' && a >= 3 + len) ? pal.w : null); }
  }
};
// ---- composite: the room, the snacks, the body's shadow, the body, the pipes' front lips, then the effects
Painter.prototype.composite = function (vp, vlen, fx) {
  const c = this.ctx, P = this.P, cs = this.cs, k = this.k;
  c.clearRect(0, 0, this.cv.width, this.cv.height);
  c.drawImage(this.st, 0, 0);
  // snacks not eaten yet
  if (P.rules.food) { const eaten = new Set(vp.slice(0, Math.floor(vlen + .4))); for (let i = 0; i < P.n; i++) if (P.food[i] && !eaten.has(i)) this.paintSnack(c, i, P.food[i], fx); }
  const hp = this.paintBody(vp, vlen, fx);
  const X = this.x0 - MG * k, Y = this.y0 - MG * k, W = this.LW * k, H = this.LH * k;
  c.save(); c.globalAlpha = .3; c.imageSmoothingEnabled = true; c.drawImage(this.shc, X + cs * .1, Y + cs * .14, W, H); c.restore();
  c.save(); c.imageSmoothingEnabled = false; c.drawImage(this.low, X, Y, W, H); c.restore();
  // the pipes' front lips over the body (the body goes in)
  if (P.rules.warp) { const inBody = new Set(vp.slice(0, Math.ceil(vlen))); for (let i = 0; i < P.n; i++) if (P.warp[i] >= 0 && inBody.has(i)) this.paintLip(c, i); }
  return hp;
};
Painter.prototype.paintSnack = function (c, i, k, fx) {
  const cs = this.cs, s = this.k, [x, y] = this.cellRect(i), pix = snackSprite(k);
  const bob = fx && fx.next === k ? Math.round(Math.sin((fx.t || 0) * 5) * 1) : 0;
  c.save(); c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x + cs * .54, y + cs * .86, cs * .3, cs * .09, 0, 0, 7); c.fill();
  let sc = snackCv[k]; if (!sc) { sc = snackCv[k] = document.createElement('canvas'); sc.width = sc.height = 16; const g = sc.getContext('2d'); for (const [px, py, rgb] of pix) { g.fillStyle = rgbS(rgb); g.fillRect(px, py, 1, 1); } }
  c.imageSmoothingEnabled = false; c.drawImage(sc, Math.round(x), Math.round(y + bob * s), cs, cs);
  // the number
  const r = cs * .17, bx = x + cs * .8, by = y + cs * .2;
  c.fillStyle = fx && fx.next === k ? '#fff' : 'rgba(255,255,255,.88)'; c.strokeStyle = 'rgba(40,24,40,.55)'; c.lineWidth = Math.max(1, cs * .025);
  c.beginPath(); c.arc(bx, by, r, 0, 7); c.fill(); c.stroke();
  c.fillStyle = '#4a2c40'; c.font = `800 ${Math.round(r * 1.45)}px Jost, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(k), bx, by + r * .08);
  c.restore();
};
Painter.prototype.paintLip = function (c, i) {
  const cs = this.cs, [x, y] = this.cellRect(i), col = PIPE[this.pipeIdx(i)];
  c.save(); c.translate(x + cs / 2, y + cs / 2); c.lineWidth = cs * .12; c.strokeStyle = col;
  c.beginPath(); c.ellipse(0, cs * .02, cs * .35, cs * .32, 0, Math.PI * .05, Math.PI * .95); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = cs * .04; c.beginPath(); c.ellipse(0, cs * .02, cs * .35, cs * .32, 0, Math.PI * .25, Math.PI * .75); c.stroke();
  c.restore();
};

/* ---------------------------------------------------------------- the board */
function create(cv, opts) {
  opts = opts || {};
  const pt = new Painter(cv, { noRoom: false });
  const snd = () => opts.sound || null;
  let P = null, st = null, vp = [], vlen = 0, dpr = 1, raf = 0, last = 0, destroyed = false, done = false, started = false;
  let face = 'n', faceT = 0, dir = 2, shakeT = 0, bulge = null, wave = null, waveT = 0, fx = [], hintFx = null, deadFx = 0, blinkAt = 0, twinkleT = 0;
  const now = () => performance.now();
  function size() {
    const r = cv.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, opts.mini ? 2 : 3);
    const W = Math.max(40, Math.round(r.width * dpr)), H = Math.max(40, Math.round(r.height * dpr));
    if (cv.width !== W) cv.width = W; if (cv.height !== H) cv.height = H;
    return { W, H };
  }
  function relayout() {
    if (!P) return; const { W, H } = size();
    const top = (opts.topGap ? opts.topGap() : 0) * dpr;
    pt.layout(P, { W, H, top, pad: (opts.mini ? 10 : 18) * dpr, max: (opts.mini ? 64 : 92) * dpr * R / R });
    pt.scene = SCENES[api.theme] || SCENES.sakura; pt.skin = opts.skin ? opts.skin() : pt.skin;
    pt.paintStatic(); draw();
  }
  function fxState(t) {
    const tm = t / 1000;
    let shake = 0; if (shakeT && t < shakeT) { const q = (shakeT - t) / 220; shake = Math.round(Math.sin(q * 20) * 1.4 * q); } else shakeT = 0;
    if (faceT && t > faceT) { face = done ? 'h' : 'n'; faceT = 0; }
    let f = face; if (f === 'n' && blinkAt && t > blinkAt && t < blinkAt + 140) f = 'b';
    let b = null; if (bulge) { const q = (t - bulge.t0) / 55; b = { at: bulge.from - q }; if (b.at < -1) bulge = null; }
    const nextFood = P && P.rules.food ? st.food : 0;
    return { face: f, dir, shake, bulge: b, wave: wave ? (seg => { const q = (t - waveT) / 1000 * 26, d = (vp.length - 1 - seg) - q; return d > -3 && d < 0 ? .5 * (1 + d / 3) : d >= 0 && d < 1.2 ? .5 * (1 - d / 1.2) : 0; }) : null, t: tm, next: nextFood, bob: 0 };
  }
  function busy(t) {
    const target = st ? st.path.length : 0;
    return Math.abs(vlen - target) > 1e-3 || cp() < vp.length && vlen > cp() || shakeT > t || (bulge != null) || fx.length || (wave && t - waveT < 2600) || (hintFx && t < hintFx.until) || (deadFx && t < deadFx) || (faceT && t < faceT + 30) || (blinkAt && t < blinkAt + 160 && t > blinkAt - 20);
  }
  const cp = () => { let k = 0; const n = Math.min(vp.length, st ? st.path.length : 0); while (k < n && vp[k] === st.path[k]) k++; return k; };
  function frame() {
    raf = 0; if (destroyed || !P) return;
    const t = now(), dt = Math.min(50, t - (last || t)); last = t;
    // the shown body follows the real one: shrink back to the common part first, then grow; faster when far behind
    const c = cp();
    if (vlen > c + 1e-6 && c < vp.length) { const back = vlen - c; vlen = Math.max(c, vlen - dt * (1 + back * .5) / 55); if (vlen <= c + 1e-6) { vlen = c; vp = st.path.slice(); } }
    else { vp = st.path.slice(); const ahead = vp.length - vlen; if (ahead > 1e-6) { let sp = (1 + Math.max(0, ahead - 1) * .7) / 62; // pipe twins pass quickly
        const i = Math.floor(vlen); if (i > 0 && i < vp.length && P.warp[vp[i - 1]] === vp[i] && !E.isAdj(P, vp[i - 1], vp[i])) sp *= 2.6;
        vlen = Math.min(vp.length, vlen + dt * sp); } else vlen = vp.length; }
    draw(t);
    if (busy(t) || needsTwinkle()) schedule(t);
  }
  function needsTwinkle() { const S = SKN(); return !opts.still && S && S.look(pt.skin).moving && !document.hidden; }
  function schedule(t) {
    if (raf || destroyed) return;
    if (!busy(t || now()) && needsTwinkle()) { clearTimeout(twinkleT); twinkleT = setTimeout(() => { if (!raf) { last = now(); raf = requestAnimationFrame(frame); } }, 180); return; }
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) { last = now(); schedule(); } }
  function draw(t) {
    if (!P) return; t = t || now();
    const t0 = performance.now(), F = fxState(t); const hp = pt.composite(vp, vlen, F);
    const c = pt.ctx, cs = pt.cs;
    // hint: the next cell glows, and an arrow from the head
    if (hintFx && t < hintFx.until) {
      const a = .5 + .5 * Math.sin(t / 160);
      if (hintFx.keep != null && st.path.length > hintFx.keep) { const [x, y] = pt.cellRect(st.path[hintFx.keep - 1]); c.save(); c.strokeStyle = `rgba(255,214,120,${.55 + .4 * a})`; c.lineWidth = cs * .09; c.beginPath(); c.roundRect ? c.roundRect(x + cs * .06, y + cs * .06, cs * .88, cs * .88, cs * .2) : c.rect(x, y, cs, cs); c.stroke(); c.restore(); }
      else { const [x, y] = pt.cellRect(hintFx.next); c.save(); c.fillStyle = `rgba(255,236,170,${.25 + .3 * a})`; c.strokeStyle = `rgba(255,236,170,${.7 + .3 * a})`; c.lineWidth = cs * .07; c.beginPath(); c.roundRect ? c.roundRect(x + cs * .1, y + cs * .1, cs * .8, cs * .8, cs * .2) : c.rect(x, y, cs, cs); c.fill(); c.stroke(); c.restore(); }
    }
    // dead end: warm rings round the head, the empty cells shimmer
    if (deadFx && t < deadFx && hp && hp.head) {
      const q = 1 - (deadFx - t) / 1500, [hx, hy] = headXY(hp);
      c.save(); for (let k = 0; k < 3; k++) { const p = (q * 3 - k * .35); if (p < 0 || p > 1) continue; c.strokeStyle = `rgba(255,170,120,${.6 * (1 - p)})`; c.lineWidth = cs * .06; c.beginPath(); c.arc(hx, hy, cs * (.5 + p * .9), 0, 7); c.stroke(); }
      c.fillStyle = `rgba(255,230,200,${.14 * Math.sin(q * Math.PI)})`; for (let i = 0; i < P.n; i++) if (!P.wall[i] && !st.vis[i]) { const [x, y] = pt.cellRect(i); c.fillRect(x + cs * .12, y + cs * .12, cs * .76, cs * .76); }
      c.restore();
    }
    // particles (pixel squares) and rings
    if (fx.length) {
      c.save();
      fx = fx.filter(p => t < p.t0 + p.life);
      for (const p of fx) {
        const q = (t - p.t0) / p.life;
        if (p.ring) { c.strokeStyle = p.col; c.globalAlpha = (1 - q) * .8; c.lineWidth = cs * .05 * (1 - q) + 1; c.beginPath(); c.arc(p.x, p.y, cs * (p.r0 + q * p.r1), 0, 7); c.stroke(); continue; }
        const x = p.x + p.vx * q * cs, y = p.y + (p.vy * q + p.g * q * q) * cs, s = Math.max(1, Math.round(pt.k * (p.s || 2)));
        c.globalAlpha = q < .7 ? 1 : (1 - q) / .3; c.fillStyle = p.col;
        if (p.heart) { const u = Math.max(1, Math.round(pt.k)); [[1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [3, 2], [2, 3]].forEach(([a, b]) => c.fillRect(Math.round(x + (a - 2) * u), Math.round(y + (b - 2) * u), u, u)); }
        else c.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
      }
      c.restore();
    }
    if (window.__nobiStat) window.__nobiStat.push(performance.now() - t0);   // tools/feel.js: the work of one frame
  }
  function headXY(hp) { const k = pt.k; return [pt.x0 + (hp.head[0] - MG + 8) * k, pt.y0 + (hp.head[1] - MG + 8) * k]; }
  function cellXYdev(c) { const [x, y] = pt.cellRect(c); return [x + pt.cs / 2, y + pt.cs / 2]; }
  function puff(c, col, n, spread) {
    const [x, y] = cellXYdev(c), t = now();
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = (spread || .5) * (.4 + Math.random() * .8); fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - .25, g: .5, col, t0: t, life: 300 + Math.random() * 260, s: 1 + Math.random() * 1.5 }); }
  }
  function ring(c, col, r0, r1, life) { const [x, y] = cellXYdev(c); fx.push({ ring: 1, x, y, col, r0: r0 || .3, r1: r1 || .7, t0: now(), life: life || 420 }); }
  const hap = p => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const say = (ev) => { if (opts.onMove) opts.onMove(st, ev); };
  // ---- the moves
  function go(d, quiet) {
    if (!P || done) return false;
    const r = E.step(P, st, d);
    if (r.to < 0) {
      if (r.why === 'wall' || r.why === 'body') { if (!quiet) { bonk(d); } }
      else { bonk(d); say({ type: 'block', why: r.why, cell: r.c }); }
      return false;
    }
    if (!started) { started = true; if (opts.onStart) opts.onStart(); if (snd() && snd().start) snd().start(); }
    E.move(P, st, d); dir = d; hintFx = null; deadFx = 0; face = 'n'; faceT = 0;
    const c = st.path[st.path.length - 1], warped = st.dirs[st.dirs.length - 1] === -1;
    const k = st.path.length - 1, n = P.total - 1;
    if (snd()) { if (warped && snd().warp) snd().warp(); else if (snd().line) snd().line(Math.min(k, n), Math.max(1, n)); }
    // through a pipe while a finger drags: the finger now steers from where it is (relative steps), not towards the old spot
    if (warped && pd && pd.mode === 'drag') { pd.mode = 'swipe'; pd.ox = pd.lx; pd.oy = pd.ly; }
    if (warped) { ring(st.path[st.path.length - 2], PIPE[pt.pipeIdx(c)], .2, .5, 380); setTimeout(() => { if (!destroyed) ring(c, PIPE[pt.pipeIdx(c)], .2, .6, 420); }, 120); }
    const ate = P.food[warped ? st.path[st.path.length - 2] : c];
    if (ate) { setTimeout(() => { if (destroyed) return; puff(c, rgbS(SNACK[(ate - 1) % SNACK.length]), 10, .7); face = 'e'; faceT = now() + 420; bulge = { from: st.path.length - 1, t0: now() }; if (snd() && snd().eat) snd().eat(ate); kick(); }, 60); }
    else if (!opts.mini || opts.sound) puff(c, 'rgba(255,255,255,.75)', 3, .32);
    hap(6);
    say({ type: 'line', cell: c });
    if (E.solved(P, st)) win();
    else if (!E.legal(P, st).length) { deadFx = now() + 1500; face = 's'; faceT = now() + 1400; if (snd() && snd().dead) setTimeout(() => snd() && snd().dead(), 120); hap([14, 50, 14]); if (opts.onDead) setTimeout(() => !destroyed && !done && opts.onDead(), 260); }
    blinkSoon(); kick(); return true;
  }
  function bonk(d) { shakeT = now() + 220; face = 's'; faceT = now() + 360; if (snd() && snd().bonk) snd().bonk(); hap(12); kick(); }
  function back(n) {
    if (!P || done) return false; n = n || 1; let any = false;
    for (let i = 0; i < n; i++) { if (!E.back(P, st)) break; any = true; }
    if (!any) return false;
    hintFx = null; deadFx = 0; face = 'n';
    const k = st.path.length - 1; dir = st.dirs.length ? (st.dirs[st.dirs.length - 1] >= 0 ? st.dirs[st.dirs.length - 1] : st.dirs[st.dirs.length - 2]) : 2; if (dir == null || dir < 0) dir = 2;
    if (snd() && snd().back) snd().back(Math.max(0, k), Math.max(1, P.total - 1));
    hap(4); say({ type: 'back' }); kick(); return true;
  }
  function win() {
    done = true; face = 'h'; faceT = 0; wave = true; waveT = now() + 120; hintFx = null;
    const S = SKN(), lk = S ? S.look(pt.skin) : null, cols = lk ? [lk.pal.b, lk.pal.a, lk.pal.l, 0xffffff].map(rgbS) : ['#fff'];
    if (snd() && snd().clear) setTimeout(() => snd() && snd().clear(P.total), 80);
    hap([10, 40, 20, 40, 30]);
    // the light runs from the head to the tail; little hearts and pixel sparks pop from the body as it passes
    const path = st.path.slice(), t0 = now() + 120;
    path.slice().reverse().forEach((c, i) => setTimeout(() => { if (destroyed) return; if (i % 3 === 0) puff(c, cols[i % cols.length], 3, .45); kick(); }, 120 + i * 1000 / 26));
    for (let h = 0; h < 6; h++) setTimeout(() => { if (destroyed) return; const c = path[path.length - 1], [x, y] = cellXYdev(c); fx.push({ heart: 1, x: x + (Math.random() - .5) * pt.cs, y: y - pt.cs * .3, vx: (Math.random() - .5) * .8, vy: -1.2 - Math.random() * .6, g: .3, col: ['#ff9fb8', '#ffd36b', '#9fd8ff'][h % 3], t0: now(), life: 900 }); kick(); }, 300 + h * 140);
    ring(path[path.length - 1], 'rgba(255,255,255,.9)', .3, 1.4, 700);
    say({ type: 'clear' });
    const dl = 260 + path.length * 1000 / 26;
    setTimeout(() => { if (!destroyed && opts.onDone) opts.onDone(); }, Math.min(1500, Math.max(700, dl)));
    kick();
  }
  function blinkSoon() { blinkAt = now() + 2600 + Math.random() * 3000; clearTimeout(blinkSoon.t); blinkSoon.t = setTimeout(() => { if (!destroyed && !raf) { kick(); blinkSoon(); } }, blinkAt - now() + 10); }
  // ---- touch: drag from the head, swipe anywhere, tap the body to come back to that cell
  let pd = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr]; };
  const cellAt = (x, y) => { const cx = Math.floor((x - pt.x0) / pt.cs), cy = Math.floor((y - pt.y0) / pt.cs); if (cx < 0 || cy < 0 || cx >= P.w || cy >= P.h) return -1; return cy * P.w + cx; };
  function onDown(e) {
    if (!P || done || (e.button != null && e.button !== 0)) return;
    if (snd() && snd().unlock) snd().unlock();
    const [x, y] = pos(e), c = cellAt(x, y), h = E.head(st);
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    const idx = c >= 0 ? st.path.indexOf(c) : -1;
    const near = c >= 0 && (c === h || E.isAdj(P, c, h));
    pd = { id: e.pointerId, x0: x, y0: y, mode: near ? 'drag' : idx >= 0 ? 'tap' : 'swipe', idx, moved: 0, ox: x, oy: y, lx: x, ly: y };
    api.penActive = true;
    if (pd.mode === 'drag' && c !== h) follow(x, y);
    e.preventDefault();
  }
  function follow(x, y) {
    for (let guard = 0; guard < 6; guard++) {
      if (!pd || pd.mode !== 'drag') return;
      const h = E.head(st), c = cellAt(x, y); if (c < 0 || c === h) return;
      const neck = st.path.length > 1 ? st.path[st.path.length - 2] : -1;
      const nk2 = neck >= 0 && P.warp[neck] === h && !E.isAdj(P, neck, h) ? st.path[st.path.length - 3] : neck;
      if (c === nk2 && nk2 >= 0) { back(1); continue; }
      const [hx, hy] = cellXYdev(h), ddx = x - hx, ddy = y - hy;
      const order = Math.abs(ddx) > Math.abs(ddy) ? [ddx > 0 ? 1 : 3, ddy > 0 ? 2 : 0] : [ddy > 0 ? 2 : 0, ddx > 0 ? 1 : 3];
      const want = order[0];
      if (Math.max(Math.abs(ddx), Math.abs(ddy)) < pt.cs * .55) return;
      if (go(want, guard > 0)) continue;
      // a diagonal finger: try the other axis if the finger is well off it
      const minor = Math.min(Math.abs(ddx), Math.abs(ddy)); if (minor > pt.cs * .55 && go(order[1], true)) continue;
      return;
    }
  }
  function onMove(e) {
    if (!pd || e.pointerId !== pd.id) return;
    const [x, y] = pos(e); pd.lx = x; pd.ly = y; pd.moved = Math.max(pd.moved, Math.hypot(x - pd.x0, y - pd.y0));
    if (pd.mode === 'tap' && pd.moved > pt.cs * .45) { pd.mode = 'swipe'; }
    if (pd.mode === 'drag') follow(x, y);
    else if (pd.mode === 'swipe') {
      const th = pt.cs * .62; let dx = x - pd.ox, dy = y - pd.oy;
      for (let g = 0; g < 4 && (Math.abs(dx) >= th || Math.abs(dy) >= th); g++) {
        const d = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
        go(d); if (d & 1) { pd.ox += DX[d] * th; pd.oy = y; } else { pd.oy += DY[d] * th; pd.ox = x; } dx = x - pd.ox; dy = y - pd.oy;
      }
    }
    e.preventDefault();
  }
  function onUp(e) {
    if (!pd || e.pointerId !== pd.id) return;
    if (pd.mode === 'tap' && pd.idx >= 0 && pd.idx < st.path.length - 1) rewindTo(pd.idx + 1, true);
    pd = null; api.penActive = false;
  }
  function rewindTo(len, tapped) {
    // a warp's twin: keep both ends
    if (len > 1 && len < st.path.length && P.warp[st.path[len - 1]] === st.path[len] && !E.isAdj(P, st.path[len - 1], st.path[len])) len++;
    const n = st.path.length - len; if (n <= 0) return;
    if (tapped) ring(st.path[len - 1], 'rgba(255,255,255,.85)', .25, .55, 360);
    E.rewind(P, st, len); hintFx = null; deadFx = 0; face = 'n';
    dir = 2; for (let i = st.dirs.length - 1; i >= 0; i--) if (st.dirs[i] >= 0) { dir = st.dirs[i]; break; }
    if (snd() && snd().back) snd().back(Math.max(0, st.path.length - 1), Math.max(1, P.total - 1));
    hap(8); say({ type: 'back', n }); kick();
  }
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp);
  cv.style.touchAction = 'none'; cv.classList.add('nb-cv');
  const ro = new ResizeObserver(() => { if (P) relayout(); }); ro.observe(cv);
  const onVis = () => { if (!document.hidden) kick(); }; document.addEventListener('visibilitychange', onVis);
  const api = {
    theme: opts.theme || 'sakura', penActive: false,
    get state() { return st; }, get puzzle() { return P; }, get cleared() { return done; }, get metrics() { return { cs: pt.cs / dpr, x0: pt.x0 / dpr, y0: pt.y0 / dpr }; },
    load(Pz, st0) { P = Pz; st = st0 || E.newState(P); vp = st.path.slice(); vlen = vp.length; done = false; started = !!(st0 && st0.path.length > 1); face = 'n'; wave = null; fx = []; hintFx = null; deadFx = 0; bulge = null;
      dir = 2; for (let i = st.dirs.length - 1; i >= 0; i--) if (st.dirs[i] >= 0) { dir = st.dirs[i]; break; }
      relayout(); blinkSoon(); kick(); },
    reset() { if (!P) return; const had = st.path.length > 1; st = E.newState(P); done = false; wave = null; face = 'n'; hintFx = null; deadFx = 0; if (had) { if (snd() && snd().back) snd().back(0, 2); say({ type: 'reset' }); } kick(); },
    undo() { return back(1); },
    rewindTo: len => rewindTo(len, false),
    go,
    showHint(h) { if (!h || !P) return; if (h.back) { hintFx = { keep: h.keep, until: now() + 4200 }; } else hintFx = { next: h.next, until: now() + 4200 }; ring(h.back ? st.path[h.keep - 1] : h.next, 'rgba(255,236,170,.9)', .3, .7, 600); if (snd() && snd().hint) snd().hint(); kick(); },
    resize() { relayout(); },
    setTheme(k) { api.theme = SCENES[k] ? k : 'sakura'; if (P) relayout(); },
    setPalette() {},
    setSkin(id) { pt.skin = id; kick(); draw(); },
    cellXY(c) { const [x, y] = cellXYdev(c); return [x / dpr, y / dpr]; },
    synth(type, x, y) { const ev = { pointerId: 99, clientX: 0, clientY: 0, button: 0, preventDefault() {} }; const r = cv.getBoundingClientRect(); ev.clientX = r.left + (x || 0); ev.clientY = r.top + (y || 0); if (type === 'down') onDown(ev); else if (type === 'move') onMove(ev); else onUp(ev); },
    redraw() { draw(); },
    destroy() { destroyed = true; ro.disconnect(); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onUp); document.removeEventListener('visibilitychange', onVis); if (raf) cancelAnimationFrame(raf); clearTimeout(twinkleT); clearTimeout(blinkSoon.t); },
  };
  return api;
}

/* ---------------------------------------------------------------- still pictures */
// a stage's thumbnail: the room, and (ink > 0) the character along the answer as far as ink
function thumb(cv, P, theme, o) {
  o = o || {};
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W, H, target = cv;
  if (o.at) { W = Math.round(o.at.w * o.at.d); H = Math.round(o.at.h * o.at.d); target = document.createElement('canvas'); target.width = W; target.height = H; }
  else { const r = cv.getBoundingClientRect(); W = Math.max(20, Math.round(r.width * dpr)); H = Math.max(20, Math.round(r.height * dpr)); cv.width = W; cv.height = H; }
  const pt = new Painter(target, {});
  pt.layout(P, { W, H, top: 0, pad: Math.max(2, (o.pad != null ? o.pad : 6) * dpr) });
  pt.scene = SCENES[o.scene || theme] || SCENES.sakura; pt.skin = o.skin || (window.NobiThumbSkin || '');
  pt.paintStatic();
  let vp = [P.start], vl = 1;
  if (o.ink && P.sol) { vl = Math.max(1, Math.round(P.sol.length * Math.min(1, o.ink))); vp = P.sol.slice(0, vl); }
  pt.composite(vp, vl, { face: o.ink >= 1 ? 'h' : 'n', dir: 2, t: 0 });
  if (o.at) cv.getContext('2d').drawImage(target, Math.round(o.at.x * o.at.d), Math.round(o.at.y * o.at.d));
}
// a character's portrait: a little S-shaped body on its own (for the gacha cards and the picker)
const PORT = { w: 4, h: 3, g: '............', s: 8 };
function portrait(id, size) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const P = E.parse(PORT); P.sol = [8, 9, 10, 11, 7, 6, 5, 4, 0, 1];
  const pt = new Painter(cv, { noRoom: true }); pt.layout(P, { W: size, H: size, top: 0, pad: 4 }); pt.skin = id; pt.scene = SCENES.sakura;
  pt.paintStatic(); pt.composite(P.sol, P.sol.length, { face: 'n', dir: 3, t: 0 });
  return cv.toDataURL();
}

window.NobiBoard = { create, thumb, portrait, SCENES, SC_KEYS, sceneOf, palOfStage, palOfDaily, Painter, R };
})();
