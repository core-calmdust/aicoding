/* にょろろんアナゴン — the board: the room (a sunken floor in a raised frame, blocks that stand up from it and throw soft shadows to the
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
const R = 16, MG = 10;   // pixels of a cell in the pixel canvas, and the margin round it (the frame, ears, tails)
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
// the rooms (soft colours; the reference pink is calmed down)
// (2026-12-05 にょろろんアナゴン) a night aquarium: the frame is the reef rock or coral of the tank, the floor its sand under night water
// (2026-12-06 Fable「カラーの感じもゲームのコンセプトに合うように」) an aquarium's own colours: the floor is light warm sand in every room
// (it no longer turns grey-brown), the frame is the tank's coral, kelp, sponge or rock — each room one clear sea colour.
const SCENES = {
  sakura: { rim: '#f2988f', side: '#c96a6c', floor: '#ecd9aa', floor2: '#e4cf9d', edge: '#fff1ec', sh: 'rgba(70,30,30,.42)', mark: '#fffaf0', bg: '#1a1830' },   // coral pink
  mint: { rim: '#6ccbb6', side: '#3d9a8b', floor: '#e9d9ad', floor2: '#e0cfa0', edge: '#effff9', sh: 'rgba(10,50,44,.42)', mark: '#fffaf0', bg: '#122430' },     // sea green
  lilac: { rim: '#a99ae2', side: '#7b6dbb', floor: '#e9d8b0', floor2: '#e0cea4', edge: '#f6f2ff', sh: 'rgba(34,22,70,.42)', mark: '#fffaf0', bg: '#171a34' },    // lavender coral
  peach: { rim: '#f5a66c', side: '#cc7a48', floor: '#eedaa8', floor2: '#e6d09b', edge: '#fff4e6', sh: 'rgba(76,36,12,.42)', mark: '#fffaf0', bg: '#1c1a2c' },    // the eel's orange
  sky: { rim: '#78bfea', side: '#4a90c4', floor: '#ead9ae', floor2: '#e1cfa1', edge: '#eef9ff', sh: 'rgba(12,36,70,.42)', mark: '#fffaf0', bg: '#111f33' },      // lagoon blue
  lemon: { rim: '#ead27c', side: '#bb9f4c', floor: '#efddb2', floor2: '#e7d3a5', edge: '#fffbe4', sh: 'rgba(60,48,10,.42)', mark: '#fffaf0', bg: '#18202c' },    // yellow sponge
  matcha: { rim: '#98cf7c', side: '#68a155', floor: '#e9d9ab', floor2: '#e0cf9e', edge: '#f4ffe6', sh: 'rgba(24,50,12,.42)', mark: '#fffaf0', bg: '#132428' },   // kelp
  night: { rim: '#7389d0', side: '#4b5ea2', floor: '#ddd0ae', floor2: '#d4c6a2', edge: '#e2e9ff', sh: 'rgba(8,10,34,.5)', mark: '#f6f4ff', bg: '#0e1328' },      // deep-sea rock
};
const SC_KEYS = Object.keys(SCENES);
// the floor's marks (arrows, crosses, corners) are drawn in the frame's colour, deepened — lines in wet sand that read on the light floor
for (const k of SC_KEYS) { const S = SCENES[k], n = parseInt(S.side.slice(1), 16), m = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v * .6 + [58, 40, 34][i] * .4)); S.mark = '#' + m.map(v => v.toString(16).padStart(2, '0')).join(''); }
const sceneOf = i => SC_KEYS[((i | 0) % SC_KEYS.length + SC_KEYS.length) % SC_KEYS.length];
const palOfStage = i => ((i | 0) * 7 + 3) % 10;
const palOfDaily = (d, k) => (E.hashStr(d + k) % 10);
const PIPE = ['#b48ce0', '#62c2b0', '#e6b062'];
const RUG = ['#e9a3a6', '#8fc1e6', '#c6b0ea', '#e8cf8c'];
const SNACK = [0xf08a8a, 0xf3b45a, 0xe86a8a, 0xa6d36a, 0xb48ae6, 0x7ac6e8, 0xf0c060, 0xe98ab8, 0x8ad6b4];
const rgbS = n => '#' + (n >>> 0).toString(16).padStart(6, '0');
const lerp = (a, b, f) => a + (b - a) * f;

const HEX = s => parseInt(String(s).slice(1), 16);
const RIM = 6, HG = 3;
const EEL_HALF = 4.4, HEAD_R = 6.3;   // (2026-12-05) the eel's tube (half its width) and its round head, a little wider: one tube, no seam   // the frame's width and the height the blocks stand up, in pixels
const abgr = (rgb, a = 255) => ((a << 24) | ((rgb & 255) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 255)) >>> 0;
const mixI = (a, b, f) => { const r = ((a >> 16) & 255) * (1 - f) + ((b >> 16) & 255) * f, g = ((a >> 8) & 255) * (1 - f) + ((b >> 8) & 255) * f, bl = (a & 255) * (1 - f) + (b & 255) * f; return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl); };
// (2026-12-05 独立レビュー3「よるでも部屋の砂と枠がひると同じ明るさで浮く」) by night (aqua.js) the room's colours sink a quarter towards the
// deep water, the same for the big board and the thumbnails
const toHex = n => '#' + n.toString(16).padStart(6, '0');
const nightCache = {};
function sceneFor(k) { const S = SCENES[k] || SCENES.sakura; if (!(window.NobiAqua && NobiAqua.tone() === 'night')) return S; const key = k || 'sakura'; if (nightCache[key]) return nightCache[key];
  const d = (c, f) => toHex(mixI(HEX(c), 0x12305a, f)); return (nightCache[key] = Object.assign({}, S, { rim: d(S.rim, .2), side: d(S.side, .22), floor: d(S.floor, .2), floor2: d(S.floor2, .2), edge: d(S.edge, .25), mark: d(S.mark, .08) })); }   // (2026-12-06: a fifth towards night water — moonlit sand, not grey)
// 3×5 pixel digits (the snacks' numbers)
const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
/* ---------------------------------------------------------------- the painter (shared by the board, the thumbnails and portraits)
   (2026-12-04 ユーザー「ステージもドット絵にしてほしい」) everything is pixel art at 16 pixels a cell — the room, the floor, the blocks,
   their shadows, the marks, the snacks and the character — drawn into small canvases and scaled up by one whole number (k device
   pixels per pixel), so no seam, gap or blurred edge can appear at any size or devicePixelRatio. */
function Painter(cv, o) {
  this.cv = cv; this.o = o || {}; this.ctx = cv.getContext('2d');
  this.low = document.createElement('canvas'); this.lx = this.low.getContext('2d');
  this.st = document.createElement('canvas'); this.sx = this.st.getContext('2d');
  this.shc = document.createElement('canvas'); this.shx = this.shc.getContext('2d');
  this.ov = document.createElement('canvas'); this.ovx = this.ov.getContext('2d');
  this.scene = SCENES.sakura; this.skin = '';
}
Painter.prototype.layout = function (P, box) {
  // box: { W, H (device px), top (device px reserved above), left (reserved at the left), pad, max (most device px a cell) }
  this.P = P; const w = P.w, h = P.h;
  this.LW = w * R + MG * 2; this.LH = h * R + MG * 2;
  const L0 = box.left || 0, avW = box.W - L0 - box.pad * 2, avH = box.H - box.top - box.pad * 2;   // (left: device px kept free at the left, a phone held sideways)
  // (2026-12-07 ユーザー「上の方に出てくるチンアナゴの演出が見切れるので、盤を少し小さめ（見切れない程度）にする」) box.peek: keep room above the
  // frame for the friends that rise over it at the clear (a head and a neck: 18 pixels over the rim)
  const ex = box.peek ? Math.max(0, RIM + 18 - MG) : 0;
  let k = Math.min(avW / this.LW, avH / (this.LH + ex), (box.max || 1e9) / R);
  // whole device pixels per pixel; from 6 up, quarter steps (a pixel is then 6–7 device pixels: the 1-pixel difference cannot be
  // seen, and the cells keep 40 css px on a 360 px phone); only tiny pictures go below one
  k = k >= 3 ? Math.floor(k * 4) / 4 :   /* (review 5: 4 px steps of a cell from k 4 up) */ k >= 1 ? Math.floor(k) : Math.max(.25, k);
  this.k = k; this.cs = k * R; this.rim = RIM * k; this.hgt = HG * k;
  const ox = Math.round(L0 + (box.W - L0 - this.LW * k) / 2), oy = Math.round(box.top + box.pad + ex * k + (avH - (this.LH + ex) * k) / 2);
  this.x0 = ox + MG * k; this.y0 = oy + MG * k;   // the grid's top-left corner (device px)
  for (const c of [this.low, this.shc, this.ov]) { c.width = this.LW; c.height = this.LH; }
  this.img = this.lx.createImageData(this.LW, this.LH); this.buf = new Uint32Array(this.img.data.buffer);
  this.sim = this.shx.createImageData(this.LW, this.LH); this.sbuf = new Uint32Array(this.sim.data.buffer);
  this.oim = this.ovx.createImageData(this.LW, this.LH); this.obuf = new Uint32Array(this.oim.data.buffer);
  this.mask = new Int16Array(this.LW * this.LH);
};
Painter.prototype.cellRect = function (c) { const P = this.P, x = c % P.w, y = (c / P.w) | 0; return [this.x0 + x * this.cs, this.y0 + y * this.cs]; };
Painter.prototype.pipeIdx = function (i) { const g = this.P.g[i]; return Math.max(0, 'abc'.indexOf(g)); };
// ---- the room, once per layout, as pixels: a raised frame and blocks (top face lifted by HG, a front face below it, a lit top-left
// edge, a light lip round the floor like the reference), the floor (two soft tones by cell), the shadows the blocks throw to the
// lower right (a hard core and a dithered edge), the marks, the rugs, the pipes, the start cushion
Painter.prototype.paintStatic = function () {
  const P = this.P, S = this.scene, LW = this.LW, LH = this.LH, gw = P.w * R, gh = P.h * R;
  const rim = HEX(S.rim), side = HEX(S.side), fl1 = HEX(S.floor), fl2 = HEX(S.floor2), edge = HEX(S.edge), mark = HEX(S.mark);
  const shCol = mixI(fl1, 0x10060c, .62), outl = mixI(side, 0x000000, .45);
  const noRoom = !!this.o.noRoom;
  const solid = new Uint8Array(LW * LH), inF = new Uint8Array(LW * LH);
  const fx0 = MG - RIM, fy0 = MG - RIM, fx1 = MG + gw + RIM - 1, fy1 = MG + gh + RIM - 1, rr = 4;
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    if (x < fx0 || x > fx1 || y < fy0 || y > fy1) continue;
    // the frame's rounded corners (a pixel circle of radius rr)
    const cx = x < fx0 + rr ? fx0 + rr : x > fx1 - rr ? fx1 - rr : x, cy = y < fy0 + rr ? fy0 + rr : y > fy1 - rr ? fy1 - rr : y;
    if ((x - cx) ** 2 + (y - cy) ** 2 > rr * rr + 1) continue;
    const k = y * LW + x; inF[k] = 1;
    const gx = Math.floor((x - MG) / R), gy = Math.floor((y - MG) / R);
    const inGrid = x >= MG && y >= MG && x < MG + gw && y < MG + gh;
    solid[k] = noRoom ? 0 : (!inGrid || P.wall[gy * P.w + gx]) ? 1 : 0;
  }
  const S0 = (x, y) => x >= 0 && y >= 0 && x < LW && y < LH && solid[y * LW + x] === 1;
  const T = (x, y) => S0(x, y + HG);                       // the top face, lifted
  const Fr = (x, y) => S0(x, y) && !T(x, y);               // the front face under it
  const isFloor = (x, y) => x >= 0 && y >= 0 && x < LW && y < LH && inF[y * LW + x] && !solid[y * LW + x] && !T(x, y);
  // the marks on the floor (into a colour layer over the floor tones)
  const mk = new Int32Array(LW * LH).fill(-1);
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < LW && y < LH) mk[y * LW + x] = c; };
  for (let i = 0; i < P.n; i++) { if (P.wall[i]) continue; const X = MG + (i % P.w) * R, Y = MG + ((i / P.w) | 0) * R; this.markPix(i, X, Y, put, { mark, fl1, rim }); }
  this.rugPix(put, fl1);
  // compose
  const img = this.sx.createImageData(LW, LH), b = new Uint32Array(img.data.buffer);
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    const k = y * LW + x;
    if (noRoom) continue;   // a portrait: the character alone
    if (T(x, y)) {
      let c = rim;
      const exUp = !T(x, y - 1), exLf = !T(x - 1, y), exDn = !T(x, y + 1), exRt = !T(x + 1, y);
      // the lip: the edge of the top that meets the floor is a light line all round the room (as in the reference); the outer
      // edges: lit top-left, shaded bottom-right
      const low = (dx, dy) => isFloor(x + dx, y + dy) || Fr(x + dx, y + dy);
      if (low(0, 1) || low(0, -1) || low(1, 0) || low(-1, 0) || low(1, 1) || low(-1, 1) || low(1, -1) || low(-1, -1)) c = mixI(edge, rim, .2);
      else if (exUp || exLf) c = mixI(rim, 0xffffff, .3); else if (exDn || exRt) c = mixI(rim, side, .45);
      b[k] = abgr(c); continue;
    }
    if (Fr(x, y)) { b[k] = abgr(!S0(x, y + 1) ? mixI(side, 0x000000, .2) : side); continue; }
    if (inF[k] && !solid[k]) {
      const gx = Math.floor((x - MG) / R), gy = Math.floor((y - MG) / R);
      let c = mk[k] >= 0 ? mk[k] : ((gx + gy) & 1 ? fl2 : fl1);
      if (!noRoom) { // the shadow of the frame and the blocks: their lifted shape, moved 3 right and 2 down
        if (T(x - 2, y - 2) || T(x - 1, y - 1)) c = mixI(c, shCol, .5); else if (T(x - 3, y - 3)) c = mixI(c, shCol, .25); }
      b[k] = abgr(c); continue;
    }
    // outside the room: a dark outline round it and a pixel shadow below
    if (!noRoom && (T(x, y + 1) || T(x, y - 1) || T(x - 1, y) || T(x + 1, y) || Fr(x, y - 1) || Fr(x - 1, y) || Fr(x + 1, y))) { b[k] = abgr(outl); continue; }
    if (!noRoom && (S0(x - 2, y - 3) || S0(x - 1, y - 2))) b[k] = abgr(0x000000, 70);
  }
  this.stLow = document.createElement('canvas'); this.stLow.width = LW; this.stLow.height = LH; this.stLow.getContext('2d').putImageData(img, 0, 0);
  this.isFloor = isFloor; const fm = this.floorMask = new Uint8Array(LW * LH); for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) if (isFloor(x, y)) fm[y * LW + x] = 1;
};
// a cell's floor mark, in its 16×16 pixels
Painter.prototype.markPix = function (i, X, Y, put, C) {
  const P = this.P;
  const rot = (d, x, y) => d === 0 ? [x, y] : d === 1 ? [15 - y, x] : d === 2 ? [15 - x, 15 - y] : [y, 15 - x];
  if (P.arr[i] >= 0) { const d = P.arr[i];
    for (const ay of [3, 8]) for (let r = 0; r < 4; r++) for (const t of [0, 1]) { for (const x of [7 - r, 8 + r]) { const [px, py] = rot(d, x, ay + r + t); put(X + px, Y + py, C.mark); } } }
  else if (P.str[i] === 1) { for (let t = 3; t <= 12; t++) { put(X + 7, Y + t, C.mark); put(X + 8, Y + t, C.mark); put(X + t, Y + 7, C.mark); put(X + t, Y + 8, C.mark); }
    for (const [a, b2] of [[3, 3], [12, 3], [3, 12], [12, 12]]) put(X + a, Y + b2, mixI(C.mark, C.fl1, .4)); }
  else if (P.str[i] === 2) { // the corner floor: four corner brackets inside the cell and a dot (turn here)
    for (const [cx, cy, sx, sy] of [[3, 3, 1, 1], [12, 3, -1, 1], [3, 12, 1, -1], [12, 12, -1, -1]]) for (let t = 0; t < 4; t++) { put(X + cx + sx * t, Y + cy, C.mark); put(X + cx, Y + cy + sy * t, C.mark); }
    for (const [x, y] of [[7, 7], [8, 7], [7, 8], [8, 8]]) put(X + x, Y + y, mixI(C.mark, C.fl1, .35)); }
  else if (P.warp[i] >= 0) { const col = HEX(PIPE[this.pipeIdx(i)]), hole = 0x1d1726;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot((x + .5 - 8) / 1, (y + .5 - 8.3) / .92);
      if (d < 4.6) put(X + x, Y + y, d < 2.2 && x < 8 && y < 8 ? mixI(hole, 0xffffff, .12) : hole); else if (d < 7) put(X + x, Y + y, (x < 7 && y < 7) ? mixI(col, 0xffffff, .35) : (y > 9 ? mixI(col, 0x000000, .2) : col)); } }
  else if (i === P.goal) { for (const [x, y, c] of STAR) put(X + x, Y + y, c); }
  else if (P.tun[i]) { for (const [x, y, c] of moundPix(C.fl1, true)) put(X + x, Y + y, c); }
  else if (P.swc[i]) { for (const [x, y, c] of SWITCH) put(X + x, Y + y, c); }
  else if (P.gate[i]) { // a rock's socket: a ring of small stones in the sand (the rock itself is drawn with the body: up or sunk)
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x + .5 - 8, (y + .5 - 8.5) / .9); if (d >= 5.2 && d < 6.6) put(X + x, Y + y, ((x + y) & 1) ? mixI(C.fl1, 0x3a4660, .5) : mixI(C.fl1, 0x3a4660, .28)); else if (d < 5.2) put(X + x, Y + y, mixI(C.fl1, 0x26304a, .38)); } }
  else if (i === P.start && !this.o.noRoom) { // the burrow: a dark hole in a little ring of piled sand (the eel's tail stays in it)
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = ((x + .5 - 8) / 7.4) ** 2 + ((y + .5 - 12) / 3.9) ** 2;   // (a flat ellipse low in the cell: seen under the head)
      if (d < .62) put(X + x, Y + y, mixI(C.fl1, 0x1a1420, d < .4 ? .8 : .64)); else if (d < 1) put(X + x, Y + y, y < 8 ? mixI(C.fl1, 0xffffff, .26) : mixI(C.fl1, 0x000000, .12)); } }
};
// rugs: the cells in the rug's colour with a fine weave, and a dashed white stitch two pixels inside the rug's edge
Painter.prototype.rugPix = function (put, fl1) {
  const P = this.P; if (!P.rules.zone) return;
  const isZ = (x, y, z) => x >= 0 && y >= 0 && x < P.w && y < P.h && P.zone[y * P.w + x] === z;
  for (let i = 0; i < P.n; i++) { const z = P.zone[i]; if (z < 0) continue; const col = mixI(fl1, HEX(RUG[z % RUG.length]), .7), gx = i % P.w, gy = (i / P.w) | 0, X = MG + gx * R, Y = MG + gy * R;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let c = (x & 3) === 1 ? mixI(col, 0xffffff, .1) : col;
      const st = (y === 2 && !isZ(gx, gy - 1, z)) || (y === 13 && !isZ(gx, gy + 1, z)) || (x === 2 && !isZ(gx - 1, gy, z)) || (x === 13 && !isZ(gx + 1, gy, z));
      const inside = (y >= 2 || isZ(gx, gy - 1, z)) && (y <= 13 || isZ(gx, gy + 1, z)) && (x >= 2 || isZ(gx - 1, gy, z)) && (x <= 13 || isZ(gx + 1, gy, z));
      if (st && inside && ((X + x + Y + y) % 4 < 2)) c = 0xfdf6f2;
      put(X + x, Y + y, c); } }
};
/* (2026-12-07 ユーザー「ステージをかなり拡充して欲しい（既存ステージも、新規ルールでも」) the newer cells' pictures (16 × 16 each):
   the starfish (the body must end on it), the sand tunnel (a mound with a mouth on each side: the body goes under it twice),
   the switch (a shell button) and the rocks (up: a boulder; sunk: its top level with the sand) */
const STAR = (() => { const o = [], body = 0xf58a6e, lit = 0xffc2a0, dk = 0xb5503c, ol = 0x6a2a22, in5 = (x, y, R1, R2) => { const a = Math.atan2(y, x) + Math.PI / 2, r = Math.hypot(x, y), seg = Math.PI * 2 / 5, t = Math.abs(((a % seg) + seg) % seg - seg / 2) / (seg / 2); return r <= R2 + (R1 - R2) * (1 - t) ** 1.25; };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const dx = x + .5 - 8, dy = y + .5 - 8.6; if (in5(dx, dy, 6.9, 2.9)) o.push([x, y, in5(dx, dy, 5.6, 1.9) ? (dx + dy < -2.2 ? lit : dx + dy > 3.4 ? dk : body) : ol]); }
  o.push([7, 8, 0xffe0c8], [8, 6, 0xffe0c8], [9, 9, 0xffe0c8], [6, 10, lit], [10, 7, lit]); return o; })();
const SWITCH = (() => { const o = [], ring = 0x5a6480, cap = 0xff6f7d, lit = 0xffb0b8, dk = 0xc24558;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x + .5 - 8, (y + .5 - 8.5) / .88); if (d < 6.4 && d >= 4.9) o.push([x, y, y > 9 ? 0x3e4660 : ring]); else if (d < 4.9) o.push([x, y, (x < 7 && y < 8 && d > 2) ? lit : (y > 10 ? dk : cap)]); }
  return o; })();
const moundCache = {};
function moundPix(fl1, mouths) { const key = fl1 + (mouths ? 'm' : ''); if (moundCache[key]) return moundCache[key];
  // a clay-coloured mound a little darker than the sand, 14 pixels wide (wider than the body's tube), a dark mouth on each side
  const o = [], top = mixI(fl1, 0xcf9a5c, .72), lit = mixI(top, 0xffffff, .42), dk = mixI(top, 0x6a4424, .42), ol = 0x5a3a24, hole = 0x2c1e22;
  const inR = (x, y) => x >= 1 && x <= 14 && y >= 1 && y <= 14 && !((x <= 2 || x >= 13) && (y <= 2 || y >= 13) && (Math.min(x - 1, 14 - x) + Math.min(y - 1, 14 - y) < 2));
  // (the mouths are drawn on the floor only: over the body the mound is whole — the body goes in under its edge)
  const mouth = (x, y) => mouths && ((x >= 6 && x <= 9 && (y <= 2 || y >= 13)) || (y >= 6 && y <= 9 && (x <= 2 || x >= 13)));
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (!inR(x, y)) continue;
    if (mouth(x, y)) { o.push([x, y, hole]); continue; }
    const edge = !inR(x - 1, y) || !inR(x + 1, y) || !inR(x, y - 1) || !inR(x, y + 1) || mouth(x - 1, y) || mouth(x + 1, y) || mouth(x, y - 1) || mouth(x, y + 1);
    o.push([x, y, edge ? ol : (x + y < 11) ? lit : (x + y > 20) ? dk : ((x * 7 + y * 13) % 11 === 0) ? dk : top]); }
  return (moundCache[key] = o); }
const ROCK_UP = (() => { const o = [], b = 0x8c97b4, lit = 0xc6cfe4, dk = 0x5c6686, ol = 0x2e3550;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot((x + .5 - 8) / 6.4, (y + .5 - 7.6) / 6.1), d2 = Math.hypot((x + .5 - 8) / 5.4, (y + .5 - 7.6) / 5.1);
    if (d <= 1) o.push([x, y, d2 > 1 ? ol : (x + y < 12) ? lit : (x + y > 18 || y > 11) ? dk : b]); }
  o.push([9, 6, lit], [10, 9, dk], [6, 9, dk], [7, 5, 0xe6ecf8]); for (let x = 4; x <= 12; x++) o.push([x, 14, 0x1a1420, 90]); return o; })();
const ROCK_DOWN = (() => { const o = [], b = 0x8a94ae, dk = 0x6a7490;   // (sunk: a small flat top, dim — the boulder that is up is the one to see)
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x + .5 - 8, (y + .5 - 8.5) / .9); if (d < 3.1) o.push([x, y, (x + y < 16) ? b : dk, 200]); }
  return o; })();
const snackPix = {};
function snackSprite(k) {
  if (snackPix[k]) return snackPix[k];
  const col = SNACK[(k - 1) % SNACK.length], o = [];
  const dark = mixI(col, 0x3a2030, .45), light = mixI(col, 0xffffff, .45);
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const d = (x - 5.5) ** 2 + (y - 6.5) ** 2; if (d < 20) { let c = col; if (d > 13.5) c = dark; else if ((x - 3.5) ** 2 + (y - 4.5) ** 2 < 2.2) c = light; o.push([x + 1, y + 3, c]); } }
  o.push([6, 1, 0x6a4a30], [6, 2, 0x6a4a30], [7, 1, 0x7cc46a], [8, 1, 0x7cc46a], [8, 0, 0x7cc46a], [9, 1, 0x5aa04a]);
  // the number on a small badge at the top right
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) { if ((x === 0 || x === 6) && (y === 0 || y === 6)) continue; o.push([9 + x, y, (x === 0 || x === 6 || y === 0 || y === 6) ? 0x4a2c40 : 0xfffaf6]); }
  const dg = DIG[k % 10]; for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (dg[y * 3 + x] === '1') o.push([11 + x, 1 + y, 0x4a2c40]);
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
  this.paintSnacks(vp, vlen); this.paintRocks(vp, vlen);
  const S = SKN(), skin = this.skin || (S ? S.starters[0] : ''), lk = S ? S.look(skin) : null, fm = this.floorMask;
  const n = Math.min(vp.length, Math.ceil(vlen - 1e-6)); if (!n) { this.lx.putImageData(this.img, 0, 0); this.shx.putImageData(this.sim, 0, 0); return null; }
  const full = Math.floor(vlen + 1e-6), f = vlen - full;
  const cx = c => MG + (c % P.w) * R, cy = c => MG + ((c / P.w) | 0) * R;
  const dirTo = (a, b) => E.dirOf(P, a, b);
  const isPipeStep = (a, b) => P.warp[a] === b && !E.isAdj(P, a, b);
  const bulge = fx && fx.bulge;
  const SH = lk && lk.shape, hw = (half, u) => SH ? half + (SH.w || 0) + (SH.bp ? SH.ba * Math.cos(2 * Math.PI * (u - (SH.bo || 0)) / SH.bp) : 0) : half;   // the kind's body shape (skins.js)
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
    const fat = bulge && Math.abs(bulge.at - i) < .9 ? 2 * (1 - Math.abs(bulge.at - i) / .9) + .4 : 0, half = EEL_HALF + fat;
    const din = prev >= 0 && !isPipeStep(prev, c) ? dirTo(c, prev) : -1;   // the side the body comes in from
    const dout = !partial && next >= 0 && !isPipeStep(c, next) ? dirTo(c, next) : -1;
    const u0 = i * R;
    if (partial) {
      if (prev < 0) continue;
      if (din < 0) { for (let py = 0; py < R; py++) for (let px = 0; px < R; px++) { const r = Math.hypot(px + .5 - 8, py + .5 - 8); if (r <= Math.min(6, f * 9)) set(X + px, Y + py, i, u0 + 8, 0); } continue; }
      const L = f * R;
      for (let py = 0; py < R; py++) for (let px = 0; px < R; px++) { const [al, cr] = frame(din, px, py); if (al <= L && Math.abs(cr) <= hw(half, u0 + al)) set(X + px, Y + py, i, u0 + al, cr); }
      continue;
    }
    for (let py = 0; py < R; py++) for (let px = 0; px < R; px++) {
      let inside = false, u = u0 + 8, v = 0;
      if (din >= 0 && dout >= 0 && (din + 2) % 4 === dout) { const [al, cr] = frame(din, px, py); if (Math.abs(cr) <= hw(half, u0 + al)) { inside = true; u = u0 + al; v = cr; } }
      else if (din >= 0 && dout >= 0) {
        // a bend: the ring round the corner shared by the two sides
        const kx = (din === 1 || dout === 1) ? 16 : 0, ky = (din === 2 || dout === 2) ? 16 : 0;
        const r = Math.hypot(px + .5 - kx, py + .5 - ky);
        if (Math.abs(r - 8) <= half + 2) {
          const a0 = Math.atan2((din === 0 ? 0 : din === 2 ? 16 : 8) - ky, (din === 3 ? 0 : din === 1 ? 16 : 8) - kx), a = Math.atan2(py + .5 - ky, px + .5 - kx);
          let da = a - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
          const ub = u0 + Math.abs(da) / (Math.PI / 2) * 16;
          if (Math.abs(r - 8) <= hw(half, ub)) { inside = true; u = ub; const turnLeft = ((dout - ((din + 2) & 3)) & 3) === 3; v = turnLeft ? 8 - r : r - 8; } }
      } else {
        // an end: a tube from the one side to the middle, then a round cap (the tail's cell, a pipe's cell, a body of one cell)
        const d = din >= 0 ? din : dout;
        if (d < 0) { const r = Math.hypot(px + .5 - 8, py + .5 - 8); if (r <= EEL_HALF + fat) { inside = true; u = u0 + 8; v = 0; } }
        else { const [al, cr] = frame(d, px, py), r = Math.hypot(px + .5 - 8, py + .5 - 8);
          if ((al <= 8 && Math.abs(cr) <= hw(half, din >= 0 ? u0 + al : u0 + 16 - al)) || r <= hw(half, u0 + 8) + .3) { inside = true; u = din >= 0 ? u0 + al : u0 + 16 - al; v = din >= 0 ? cr : -cr; } }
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
  // (2026-12-05) the head is the tube's own round end, a little wider, and two small fins at the neck: the same mask, so one outline and
  // one shading run round body, head and fins (no seam between them); the face is drawn on it after the colour
  let headC = null;
  if (headPx && lk) { const d = headDir >= 0 ? headDir : 2, bob = fx && fx.bob ? fx.bob : 0, hcx = headPx[0] + 8 + DX[d], hcy = headPx[1] + 8 + DY[d] * .5 + bob, li = segs - 1, uE = li * R + 8;
    headC = [hcx, hcy];
    // only the start cell: the eel pokes its head up out of the burrow — the head a little higher, a short neck down into the hole
    if (segs === 1) { headC[1] = headPx[1] + 4.5 + bob; for (let y = headPx[1] + 6; y <= headPx[1] + 10; y++) for (let x = Math.floor(hcx - EEL_HALF); x <= hcx + EEL_HALF - 1; x++) set(x, y, 0, 20 - (y - headPx[1]), x + .5 - hcx); }
    const fat0 = bulge && Math.abs(bulge.at - li) < .9 ? 1 : 0, rH = HEAD_R + fat0;
    { const hcx2 = headC[0], hcy2 = headC[1];
    for (let y = Math.floor(hcy2 - rH - 1); y <= hcy2 + rH + 1; y++) for (let x = Math.floor(hcx2 - rH - 1); x <= hcx2 + rH + 1; x++) {
      if ((x + .5 - hcx2) ** 2 + (y + .5 - hcy2) ** 2 > rH * rH) continue; set(x, y, li, uE, 0); if (x >= 0 && y >= 0 && x < LW && y < LH) ovr[y * LW + x] = lk.head; }
    }
    // the fins: either side of the neck, a little behind the head, pointing back
    const qx = -DY[d], qy = DX[d];
    if (segs > 1) for (const sd of [-1, 1]) for (const [a2, b2] of [[0, 5.6], [0, 6.6], [-1, 5.6], [-1, 6.6], [-2, 5.6], [1, 5.6]]) {
      const x = Math.floor(hcx - DX[d] * (6.5 - a2) + qx * sd * b2), y = Math.floor(hcy - DY[d] * (6.5 - a2) + qy * sd * b2);
      if (x < 2 || y < 2 || x >= LW - 2 || y >= LH - 2) continue; const kk = y * LW + x; if (mask[kk]) continue; set(x, y, li, uE, 0); ovr[kk] = lk.fin; } }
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
    buf[k] = abgr(c2); const k2 = k + 2 * LW + 2; if (!fm || fm[k2]) sbuf[k2] = 0xff000000;
  }
  // the night glow: the sand the eel has passed shines (夜光虫), round the body in the cells it covers
  if (!this.o.noRoom && fm) { const sc = this.scene || SCENES.sakura, gl = mixI(HEX(sc.floor), 0x9ff0e4, .55), gl2 = mixI(gl, 0xffffff, .55), tw = Math.floor(tm * 4);
    // (2026-12-05 ユーザー「しっぽのタイルも水っぽく」) the burrow's cell glows too once the eel has left it — only its dark hole stays, the tail is in it
    for (let i = 0; i < segs; i++) { const c = vp[i]; if (P.warp[c] >= 0 || (c === P.start && segs < 2)) continue; const X = cx(c), Y = cy(c), bur = c === P.start;
      for (let y = Y; y < Y + R; y++) for (let x = X; x < X + R; x++) { const k = y * LW + x; if (buf[k] || (fm && !fm[k])) continue;
        if (bur && ((x - X + .5 - 8) / 7.4) ** 2 + ((y - Y + .5 - 12) / 3.9) ** 2 < .62) continue; const h = ((x * 73856093) ^ (y * 19349663)) >>> 0; buf[k] = abgr(h % 29 === 0 && ((h >> 5) + tw) % 3 ? gl2 : gl); } } }
  // the face, on the round head
  if (headC && S && S.face) {
    const fc = (fx && fx.face) || 'n', ld = headDir >= 0 ? headDir : 2;
    for (const [px, py, rgb] of S.face(skin, fc, DX[ld], DY[ld], tm)) { const X = Math.round(headC[0] + px - .5), Y = Math.round(headC[1] + py - .5); if (X < 0 || Y < 0 || X >= LW || Y >= LH) continue; buf[Y * LW + X] = abgr(rgb); }
  }
  this.lx.putImageData(this.img, 0, 0);
  this.shx.putImageData(this.sim, 0, 0);
  return { head: headPx, dir: headDir };
};
// the tail's end, beyond the first cell's round cap, pointing away from the body (d = that direction)
Painter.prototype.paintTail = function (T, lk, cx, cy, set, ovr) {
  if (lk.tail === 'burrow') return;   // (the eel: its tail stays in the burrow)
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
// ---- composite: the room, the body's pixel shadow, the snacks and the body, the pipes' front lips — all scaled by k, sharp
Painter.prototype.composite = function (vp, vlen, fx) {
  const c = this.ctx, k = this.k, X = this.x0 - MG * k, Y = this.y0 - MG * k, W = this.LW * k, H = this.LH * k;
  c.clearRect(0, 0, this.cv.width, this.cv.height);
  const sharp = k >= 1; c.imageSmoothingEnabled = !sharp;
  if (this.stLow) c.drawImage(this.stLow, X, Y, W, H);
  const hp = this.paintBody(vp, vlen, fx);
  c.save(); c.globalAlpha = .28; c.imageSmoothingEnabled = !sharp; c.drawImage(this.shc, X, Y, W, H); c.restore();
  c.imageSmoothingEnabled = !sharp; c.drawImage(this.low, X, Y, W, H);
  if (this.P.rules.warp || this.P.rules.tun) { this.paintLips(vp, vlen); c.drawImage(this.ov, X, Y, W, H); }
  c.imageSmoothingEnabled = true;
  return hp;
};
// the snacks not eaten yet, into the body's pixels (under the body)
Painter.prototype.paintSnacks = function (vp, vlen) {
  const P = this.P; if (!P.rules.food) return; const LW = this.LW, buf = this.buf, eaten = new Set(vp.slice(0, Math.floor(vlen + .4)));
  for (let i = 0; i < P.n; i++) { if (!P.food[i] || eaten.has(i)) continue; const X = MG + (i % P.w) * R, Y = MG + ((i / P.w) | 0) * R;
    for (const [x, y, rgb] of snackSprite(P.food[i])) buf[(Y + y) * LW + X + x] = abgr(rgb);
    for (let x = 3; x <= 11; x++) { const k = (Y + 15) * LW + X + x; if (!buf[k]) buf[k] = abgr(0x000000, 50); } }
};
// the rocks, into the body's pixels (under the body): up where the cell is shut, sunk where it is open — by the switches the shown body has pressed
Painter.prototype.paintRocks = function (vp, vlen) {
  const P = this.P; if (!P.rules.sw) return; const LW = this.LW, buf = this.buf, shown = vp.slice(0, Math.floor(vlen + .4)), on = new Set(shown);
  let sw = 0; for (const c of shown) if (P.swc[c]) sw++;
  for (let i = 0; i < P.n; i++) { if (!P.gate[i] || on.has(i)) continue; const X = MG + (i % P.w) * R, Y = MG + ((i / P.w) | 0) * R, up = (P.gate[i] === 1) !== ((sw & 1) === 1);
    for (const [x, y, rgb, a] of (up ? ROCK_UP : ROCK_DOWN)) buf[(Y + y) * LW + X + x] = abgr(rgb, a == null ? 255 : a); }
};
// the front half of a pipe's ring, over the body that goes into it
Painter.prototype.paintLips = function (vp, vlen) {
  const P = this.P, LW = this.LW, ob = this.obuf; ob.fill(0); const inBody = new Set(vp.slice(0, Math.ceil(vlen)));
  if (P.rules.tun) { const fl1 = HEX((this.scene || SCENES.sakura).floor), hd = vp.length ? vp[Math.min(vp.length, Math.ceil(vlen)) - 1] : -1;
    // the sand tunnels: the mound over the body that goes under it (not over the head while it is inside)
    for (let i = 0; i < P.n; i++) { if (!P.tun[i] || !inBody.has(i) || i === hd) continue; const X = MG + (i % P.w) * R, Y = MG + ((i / P.w) | 0) * R; for (const [x, y, c] of moundPix(fl1, false)) ob[(Y + y) * LW + X + x] = abgr(c); } }
  for (let i = 0; i < P.n; i++) { if (P.warp[i] < 0 || !inBody.has(i)) continue; const col = HEX(PIPE[this.pipeIdx(i)]), X = MG + (i % P.w) * R, Y = MG + ((i / P.w) | 0) * R;
    for (let y = 8; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x + .5 - 8, (y + .5 - 8.3) / .92); if (d >= 4.6 && d < 7) ob[(Y + y) * LW + X + x] = abgr(y > 11 ? mixI(col, 0x000000, .2) : col); else if (d >= 7 && d < 8) ob[(Y + y) * LW + X + x] = abgr(mixI(col, 0x000000, .5)); } }
  this.ovx.putImageData(this.oim, 0, 0);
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
    // (2026-12-05 ユーザー「次のステージに移動するとちっちゃくなる」) the layout size, not getBoundingClientRect: that one includes the
    // clear card's lift (a scale that is still easing back when the next stage loads), and the room was laid out that small for good
    const r = cv.getBoundingClientRect(), cw = cv.clientWidth || r.width, ch = cv.clientHeight || r.height; dpr = Math.min(window.devicePixelRatio || 1, opts.mini && !opts.hero ? 2 : 3);
    const W = Math.max(40, Math.round(cw * dpr)), H = Math.max(40, Math.round(ch * dpr));
    if (cv.width !== W) cv.width = W; if (cv.height !== H) cv.height = H;
    return { W, H };
  }
  function relayout() {
    if (!P) return; const { W, H } = size();
    const top = (opts.topGap ? opts.topGap() : 0) * dpr, left = (opts.leftGap ? opts.leftGap() : 0) * dpr;
    pt.layout(P, { W, H, top, left, peek: !opts.mini && innerWidth >= 700 && innerHeight >= 600, pad: (opts.mini ? 8 : (innerWidth < 500 ? 0 : innerWidth >= 1000 ? 2 : 12)) * dpr, max: (opts.hero ? 96 : opts.mini ? 64 : (opts.maxCell ? opts.maxCell() : 144)) * dpr });
    pt.scene = sceneFor(api.theme); pt.skin = opts.skin ? opts.skin() : pt.skin;
    pt.paintStatic(); draw();
    if (opts.onLayout) opts.onLayout();   // (2026-12-05 the wide play layout lines its plates up with the room's frame)
  }
  function fxState(t) {
    const tm = t / 1000;
    let shake = 0; if (shakeT && t < shakeT) { const q = (shakeT - t) / 220; shake = Math.round(Math.sin(q * 20) * 1.4 * q); } else shakeT = 0;
    if (faceT && t > faceT) { face = done ? 'h' : 'n'; faceT = 0; }
    let f = face; if (f === 'n' && blinkAt && t > blinkAt && t < blinkAt + 140) f = 'b';
    let b = null; if (bulge) { const q = (t - bulge.t0) / 75; b = { at: bulge.from - q }; if (b.at < -1) bulge = null; }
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
        const i = Math.floor(vlen); if (i > 0 && i < vp.length && P.warp[vp[i - 1]] === vp[i] && !E.isAdj(P, vp[i - 1], vp[i])) sp *= .33;   // through a pipe: a short pause (~190 ms) while it is sucked in and comes out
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
    // the effects are drawn on the same pixel grid (k device pixels a pixel): squares, square rings, no smooth curves
    const k = pt.k, snap = v => Math.round(v / k) * k;
    const box = (x, y, w, h, lw) => { c.fillRect(snap(x), snap(y), snap(w), lw); c.fillRect(snap(x), snap(y + h) - lw, snap(w), lw); c.fillRect(snap(x), snap(y), lw, snap(h)); c.fillRect(snap(x + w) - lw, snap(y), lw, snap(h)); };
    // hint: the next cell glows (or the cell to come back to), a pulsing pixel frame
    if (hintFx && t < hintFx.until) {
      const a = .5 + .5 * Math.sin(t / 160), back = hintFx.keep != null && st.path.length > hintFx.keep, [x, y] = pt.cellRect(back ? st.path[hintFx.keep - 1] : hintFx.next);
      c.save(); if (!back) { c.fillStyle = `rgba(255,236,170,${.18 + .22 * a})`; c.fillRect(x + 2 * k, y + 2 * k, cs - 4 * k, cs - 4 * k); }
      c.fillStyle = back ? `rgba(255,214,120,${.6 + .4 * a})` : `rgba(255,240,190,${.7 + .3 * a})`; box(x + k, y + k, cs - 2 * k, cs - 2 * k, 2 * k); c.restore();
    }
    // dead end: warm square rings round the head, the empty cells shimmer
    if (deadFx && t < deadFx && hp && hp.head) {
      const q = 1 - (deadFx - t) / 1500, [hx, hy] = headXY(hp);
      c.save(); for (let j = 0; j < 3; j++) { const p = (q * 3 - j * .35); if (p < 0 || p > 1) continue; c.fillStyle = `rgba(255,170,120,${.6 * (1 - p)})`; const r = cs * (.55 + p * .8); box(hx - r, hy - r, r * 2, r * 2, k); }
      c.fillStyle = `rgba(255,230,200,${.14 * Math.sin(q * Math.PI)})`; for (let i = 0; i < P.n; i++) if (!P.wall[i] && !st.vis[i]) { const [x, y] = pt.cellRect(i); c.fillRect(x + 2 * k, y + 2 * k, cs - 4 * k, cs - 4 * k); }
      c.restore();
    }
    // particles (pixel squares and pixel hearts) and square rings
    if (fx.length) {
      c.save();
      fx = fx.filter(p => t < p.t0 + p.life);
      for (const p of fx) {
        const q = (t - p.t0) / p.life;
        if (p.peek) { // a friend from the tank peeks over the frame (the clear): a small eel rising out of the sand behind the rock
          const rise = Math.min(1, q * 4) * (q > .85 ? (1 - q) / .15 : 1) * 10, clip = p.y, cx0 = snap(p.x), top = p.y - rise * k;
          c.globalAlpha = 1;
          for (let b2 = -4; b2 <= 14; b2++) for (let a = -4; a <= 4; a++) {
            const inH = a * a + b2 * b2 <= 10, inN = b2 >= 0 && Math.abs(a) <= 2, edge = !inH && !inN && ((a * a + b2 * b2 <= 17) || (b2 >= 0 && Math.abs(a) <= 3));
            if (!inH && !inN && !edge) continue; const Y = snap(top + b2 * k); if (Y + k > clip) continue;
            c.fillStyle = edge ? p.o : (a === -2 || a === 1) && b2 === -1 ? '#2f2a36' : (b2 > 2 && (b2 >> 2) % 2 ? p.w : p.b); c.fillRect(cx0 + a * k, Y, k, k); }
          continue; }
        if (p.ring) { c.fillStyle = p.col; c.globalAlpha = (1 - q) * .8; const r = cs * (p.r0 + q * p.r1); box(p.x - r, p.y - r, r * 2, r * 2, k); continue; }
        const x = snap(p.x + p.vx * q * cs), y = snap(p.y + (p.vy * q + p.g * q * q) * cs), sz = Math.max(1, Math.round(p.s || 2)) * k;
        c.globalAlpha = q < .7 ? 1 : (1 - q) / .3; c.fillStyle = p.col;
        if (p.heart) { [[1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [3, 2], [2, 3]].forEach(([a, b2]) => c.fillRect(x + (a - 2) * k, y + (b2 - 2) * k, k, k)); }
        else c.fillRect(x, y, sz, sz);
      }
      c.restore();
    }
    if (window.__nobiStat) window.__nobiStat.push(performance.now() - t0);   // tools/feel.js: the work of one frame
  }
  function headXY(hp) { const k = pt.k; return [pt.x0 + (hp.head[0] - MG + 8) * k, pt.y0 + (hp.head[1] - MG + 8) * k]; }
  function cellXYdev(c) { const [x, y] = pt.cellRect(c); return [x + pt.cs / 2, y + pt.cs / 2]; }
  function puff(c, col, n, spread) {
    const [x, y] = cellXYdev(c), t = now();
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = (spread || .5) * (.4 + Math.random() * .8); fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - .25, g: .5, col, t0: t, life: 380 + Math.random() * 300, s: 1 + Math.random() * 2 }); }
  }
  function ring(c, col, r0, r1, life) { const [x, y] = cellXYdev(c); fx.push({ ring: 1, x, y, col, r0: r0 || .3, r1: r1 || .7, t0: now(), life: life || 420 }); }
  const hap = p => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const say = (ev) => { if (opts.onMove) opts.onMove(st, ev); };
  // ---- the moves
  function go(d, quiet) {
    if (!P || done) return false;
    const r = E.step(P, st, d);
    // (2026-12-05 ユーザー「進んできた方向の逆（戻る側）に移動した場合は一手戻るアクションに」) a step back onto the neck (the cell the head
    // came from) takes one move back, like 戻す — a swipe, an arrow key or a drag along the body goes back step by step, down to the tail
    if (r.to < 0 && r.why === 'body' && st.path.length > 1 && r.c === st.path[st.path.length - 2] && !quiet) { back(1); return true; }
    // (2026-12-07 ユーザー「ドカン：こういう時に方向キーだと元に戻れない」) just out of a pipe there is no neck beside the head to step back onto:
    // there, a key (or swipe) towards a wall or the body — a step that cannot be taken — takes the move through the pipe back
    if (r.to < 0 && (r.why === 'wall' || r.why === 'body') && !quiet && st.dirs.length && st.dirs[st.dirs.length - 1] === -1) { back(1); return true; }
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
    if (warped) { const a = st.path[st.path.length - 2]; ring(a, PIPE[pt.pipeIdx(c)], .15, .75, 520); puff(a, PIPE[pt.pipeIdx(c)], 8, .5); setTimeout(() => { if (!destroyed) { ring(c, PIPE[pt.pipeIdx(c)], .15, .85, 560); puff(c, '#ffffff', 8, .6); kick(); } }, 190); }
    if (P.swc[c]) { ring(c, '#ff8f9a', .2, .95, 520); setTimeout(() => { if (destroyed) return; for (let i = 0; i < P.n; i++) if (P.gate[i] && !st.vis[i]) puff(i, '#c6cfe4', 7, .55); if (snd() && snd().shift) snd().shift(st.sw); hap([8, 30, 8]); kick(); }, 90); }   // (2026-12-07) the switch: the rocks trade places
    const ate = P.food[warped ? st.path[st.path.length - 2] : c];
    if (ate) { setTimeout(() => { if (destroyed) return; puff(c, rgbS(SNACK[(ate - 1) % SNACK.length]), 16, .95); puff(c, '#fff6d8', 6, .6); ring(c, rgbS(SNACK[(ate - 1) % SNACK.length]), .2, .6, 460); face = 'e'; faceT = now() + 520; bulge = { from: st.path.length - 1, t0: now() }; if (snd() && snd().eat) snd().eat(ate); kick(); }, 60); }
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
    // (2026-12-05) the friends in the tank peek out of the sand behind the frame, one after another
    { const S2 = SKN(), ids = S2 ? S2.list : [], n = Math.min(6, Math.max(3, P.w)), y = pt.y0 - (RIM - 1) * pt.k;
      for (let j = 0; j < n; j++) { const id = ids[(j * 7 + P.total) % ids.length], L = S2 ? S2.look(id).pal : null, col = v => rgbS(v);
        setTimeout(() => { if (destroyed) return; fx.push({ peek: 1, x: pt.x0 + (j + .5) / n * P.w * pt.cs + (Math.random() - .5) * pt.cs * .4, y, b: L ? col(L.b) : '#f3a46a', w: L ? col(L.w) : '#fff', o: L ? col(L.o) : '#3a2418', t0: now(), life: 2600 }); kick(); }, 500 + j * 160); } }
    say({ type: 'clear' });
    const dl = 420 + path.length * 1000 / 26;   // the card comes when the light has run down to the tail
    setTimeout(() => { if (!destroyed && opts.onDone) opts.onDone(); }, Math.min(3200, Math.max(900, dl)));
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
    get state() { return st; }, get puzzle() { return P; }, get cleared() { return done; }, get metrics() { return { cs: pt.cs / dpr, x0: pt.x0 / dpr, y0: pt.y0 / dpr }; }, get k() { return pt.k; },
    load(Pz, st0) { P = Pz; st = st0 || E.newState(P); vp = st.path.slice(); vlen = vp.length; done = false; started = !!(st0 && st0.path.length > 1); face = 'n'; wave = null; fx = []; hintFx = null; deadFx = 0; bulge = null;
      dir = 2; for (let i = st.dirs.length - 1; i >= 0; i--) if (st.dirs[i] >= 0) { dir = st.dirs[i]; break; }
      relayout(); blinkSoon(); kick(); },
    reset() { if (!P) return; const had = st.path.length > 1; st = E.newState(P); done = false; wave = null; face = 'n'; hintFx = null; deadFx = 0; if (had) { if (snd() && snd().back) snd().back(0, 2); say({ type: 'reset' }); } kick(); },
    undo() { return back(1); },
    rewindTo: len => rewindTo(len, false),
    go,
    // a hint: if the body went wrong, it shrinks back to the last cell from which the room can still be filled (2026-12-04 review: before,
    // only that cell was marked), then the next cell glows
    showHint(h) { if (!h || !P) return; if (h.back) rewindTo(h.keep, false); hintFx = { next: h.next, until: now() + 4200 }; ring(h.next, 'rgba(255,236,170,.9)', .3, .7, 600); if (snd() && snd().hint) snd().hint(); kick(); },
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
  const dpr = Math.min(window.devicePixelRatio || 1, 3);   // (review 5: small thumbnails drawn at the screen's own pixels)
  let W, H, target = cv;
  if (o.at) { W = Math.round(o.at.w * o.at.d); H = Math.round(o.at.h * o.at.d); target = document.createElement('canvas'); target.width = W; target.height = H; }
  else if (o._big) { W = cv.width; H = cv.height; }
  else { const r = cv.getBoundingClientRect(), cw = cv.clientWidth || r.width, ch = cv.clientHeight || r.height; W = Math.max(20, Math.round(cw * dpr)); H = Math.max(20, Math.round(ch * dpr)); cv.width = W; cv.height = H; }   /* (the layout size: a tile still scaling in reads smaller) */
  // (2026-12-04 review: a chapter's round icon showed a blur of floor colour) a picture smaller than one device pixel per art pixel is
  // painted whole at one device pixel per pixel, then shrunk smoothly into place — the room's shape and the character stay readable
  const pad = o._big ? 0 : Math.max(2, (o.pad != null ? o.pad : 6) * dpr), fitK = Math.min((W - pad * 2) / (P.w * R + MG * 2), (H - pad * 2) / (P.h * R + MG * 2));
  if (!o._big && (fitK < 1 || Math.floor(fitK) / fitK < .9)) {   /* (2026-12-06: a room under 90% of its box at whole steps is drawn whole and set to fill it, nearest pixels) */
    const big = document.createElement('canvas'); big.width = P.w * R + MG * 2; big.height = P.h * R + MG * 2;
    thumb(big, P, theme, Object.assign({}, o, { at: null, _big: 1 }));
    const g = target.getContext('2d'), dw = Math.round(big.width * fitK), dh = Math.round(big.height * fitK);
    g.imageSmoothingEnabled = false;   /* (review 6: thumbnails never blurred) */ g.imageSmoothingQuality = 'high'; if (!o.at) g.clearRect(0, 0, W, H); g.drawImage(big, Math.round((W - dw) / 2), Math.round((H - dh) / 2), dw, dh);   /* (review 4「サムネがぼかし」: nearest pixels unless the picture is far smaller than its art) */
    if (o.at) cv.getContext('2d').drawImage(target, Math.round(o.at.x * o.at.d), Math.round(o.at.y * o.at.d));
    return;
  }
  const pt = new Painter(target, {});
  pt.layout(P, { W, H, top: 0, pad });
  pt.scene = sceneFor(o.scene || theme); pt.skin = o.skin || (window.NobiThumbSkin || '');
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
