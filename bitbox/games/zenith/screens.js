/* ZENITH GP — the HUD and every screen around the race (claude/bitbox-zenith-spec.md §6–§7).
   Clean racing graphics, not a 16-bit sprite font: the lettering is ZenithType (type.js, strokes on a grid, slanted,
   antialiased), the panels are slanted dark glass with one edge of light, the colours are the dusk's magenta and cyan.
   The centre of the HUD is the SHIELD, which is also the boost's fuel: a long bar under the road that drains as you
   burn it (red under a quarter: REDLINE), fills from the trails, the dips and the pit, and says which. */
(function () {
'use strict';
const G = window.ZenithGame, { D, IN } = BB, A = window.ZenithArt, R = window.ZenithRender, TK = window.ZenithTrack, K = TK.K, ZT = window.ZenithType;
const COL = { mag: '#ff2a9e', cyan: '#2ae6ff', white: '#ffffff', gold: '#ffd25a', red: '#ff3a4a', green: '#5aff9a', dim: '#a89ac8', pale: '#e8e0ff' };
const FILL = {
  white: ['#ffffff', '#ffffff', '#e8e0ff'],
  gold: ['#fffbe8', '#ffe27a', '#ffb02a'],
  cyan: ['#ffffff', '#b8faff', '#2ae6ff'],
  pink: ['#ffffff', '#ffc0e8', '#ff2a9e'],
  red: ['#ffffff', '#ff9aa8', '#ff2a4a'],
  green: ['#ffffff', '#c0ffd8', '#3aff8a'],
};
// text: size = the height of a capital; fill = a colour or a FILL name
const T = (str, x, y, size, fill, o) => ZT.text(D.g, str, x, y, size, FILL[fill] || fill, o);
const small = (str, x, y, col, o) => ZT.text(D.g, str, x, y, 6, col || COL.pale, Object.assign({ wt: 1.1 }, o || {}));
const tfmt = f => { const ms = Math.round(f * 1000 / 60), m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, c = Math.floor(ms / 10) % 100; return m + "'" + String(s).padStart(2, '0') + '"' + String(c).padStart(2, '0'); };
const ord = n => n + (n % 10 === 1 && n !== 11 ? 'ST' : n % 10 === 2 && n !== 12 ? 'ND' : n % 10 === 3 && n !== 13 ? 'RD' : 'TH');
G.tfmt = tfmt; G.ord = ord;
const dim = a => { const g = D.g, q = g.createLinearGradient(0, 0, 0, 240); q.addColorStop(0, `rgba(10,2,30,${a})`); q.addColorStop(1, `rgba(30,4,50,${a * 0.9})`); g.fillStyle = q; g.fillRect(0, 0, 320, 240); };
// a slanted panel of dark glass with a lit edge on its left and a hairline on top
function panel(x, y, w, h, edge, fill, sk) {
  const g = D.g; sk = sk == null ? Math.min(8, h * 0.18) : sk;
  g.fillStyle = fill || 'rgba(14,4,34,0.66)';
  g.beginPath(); g.moveTo(x + sk, y); g.lineTo(x + w, y); g.lineTo(x + w - sk, y + h); g.lineTo(x, y + h); g.closePath(); g.fill();
  g.fillStyle = edge || COL.cyan;
  g.beginPath(); g.moveTo(x + sk, y); g.lineTo(x + sk + 2, y); g.lineTo(x + 2, y + h); g.lineTo(x, y + h); g.fill();
  g.globalAlpha = 0.6; g.fillRect(x + sk, y, w - sk, 1); g.globalAlpha = 1;
}
G.panel = panel;

/* ---------------- lights over the 3D picture (in the buffer's own space) ---------------- */
const GLOWC = {};
function glowCv(col, kind) {
  const k = col + kind; let c = GLOWC[k]; if (c) return c;
  c = BB.cv(32, 32); const g = c.getContext('2d'), [r, gg, b] = A.hex(col);
  const q = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  q.addColorStop(0, `rgba(255,255,255,${kind ? 1 : 0.95})`); q.addColorStop(0.22, `rgba(${r},${gg},${b},0.85)`); q.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  g.fillStyle = q; g.fillRect(0, 0, 32, 32); return GLOWC[k] = c;
}
G.drawGlows = function (g, glows) {
  const S = this.S, t = (S.t || 0) + (S.time || 0);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const q of glows) {
    let col = q.c === 0 ? '#ff2a4a' : q.c === 1 ? '#ffe8ff' : '#7ee8ff';
    if (q.car) col = A.SCHEMES[q.car.sch][4];
    const burn = q.car && q.car.boostT > 0, red = burn && q.car.sh < 25;
    const r = q.r * (q.c >= 2 ? 1.25 + 0.15 * Math.sin(t * 1.7 + (q.car ? q.car.id : 0)) : 1.3) * (burn ? 1.5 : 1);
    g.globalAlpha = q.c === 1 ? 0.5 : 0.8;
    g.drawImage(glowCv(col, 0), q.x - r, q.y - r, r * 2, r * 2);
    if (burn || (q.car && q.car.dashT > 0)) {
      // the boost's flame: a long tongue of light out behind (toward the camera); white-hot and red on the redline
      const L = q.r * (3.6 + 1.4 * Math.sin(t * 2.3 + q.x)) * (red ? 1.4 : 1);
      g.globalAlpha = 0.85; g.drawImage(glowCv(red ? '#ff3a4a' : q.car.dashT > 0 && !burn ? '#ffb040' : col, 1), q.x - q.r * 0.6, q.y - q.r * 0.3, q.r * 1.2, L);
    }
  }
  g.globalAlpha = 1; g.restore();
};
// where a car is on the screen (for sparks and blasts)
function carAt(c) {
  const S = G.S, C = S.cam, tk = G.tk();
  const dz = G.gap({ z: C.z }, c); if (dz < 1.5 || dz > 200) return null;
  const s = C.f / dz;
  let x, y;
  if (c.tubeT && C.tm) { const rr = K.TR - 0.35, wx = Math.sin(c.th) * rr - C.x, wy = TK.yAt(tk, c.z) + K.TR - Math.cos(c.th) * rr - C.y, cr = Math.cos(C.roll), sr = Math.sin(C.roll); x = 160 + (wx * cr + wy * sr) * s; y = C.hor - (-wx * sr + wy * cr) * s; }
  else {
    let xo = 0, z = C.z; const N = tk.N; for (let k = 0; k < dz; k += 4) { const i = ((Math.floor(z + k) % N) + N) % N; xo += Math.sin(tk.HD[i] - C.hd) * Math.min(4, dz - k); }
    x = 160 + (xo + c.x * K.RW - C.x) * s; y = C.hor - (TK.yAt(tk, c.z) + 0.6 + (c.air || 0) - C.y) * s;
    const ro = -C.roll, dx = x - 160, dy = y - 120; x = 160 + dx * Math.cos(ro) - dy * Math.sin(ro); y = 120 + dx * Math.sin(ro) + dy * Math.cos(ro);
  }
  return { x, y, s };
}
G.drawFxScreen = function () {
  const S = this.S, g = D.g, C = S.cam, P = S.cars[S.pi];
  const burn = P.boostT > 0, red = burn && P.sh < 25;
  // the boost: the picture streams out from the middle (two scaled copies of itself laid over, faint)
  if (burn && !P.fin) {
    const k = Math.min(1, P.boostT / 30), cv = g.canvas;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const [sc, al] of [[1.035, 0.16], [1.075, 0.1]]) {
      g.globalAlpha = al * k;
      g.drawImage(cv, 0, 0, cv.width, cv.height, 160 - 160 * sc, C.hor - C.hor * sc, 320 * sc, 240 * sc);
    }
    g.restore();
  }
  // speed lines from the vanishing point, past 900 km/h; more, longer and coloured on a boost
  const sp = P.v / 2.1;
  if (sp > 0.8 && !P.fin) {
    g.save(); g.globalCompositeOperation = 'lighter';
    const n = burn ? 26 : 12, k = Math.min(1, (sp - 0.8) * 4);
    for (let j = 0; j < n; j++) {
      const a = (j * 2.399 + (S.time * 0.013 * (j % 3 + 1))) % (Math.PI * 2), ph = ((S.time * (2.4 + (j % 4)) + j * 37) % 100) / 100;
      const r0 = 64 + ph * 160, r1 = r0 + 16 + ph * 46 * (burn ? 1.7 : 1);
      const cx = 160, cy = C.hor;
      g.strokeStyle = burn ? (j & 1 ? `rgba(255,90,200,${0.4 * k * (1 - ph * 0.5)})` : `rgba(90,240,255,${0.4 * k * (1 - ph * 0.5)})`) : `rgba(255,230,255,${0.2 * k * (1 - ph * 0.6)})`;
      g.lineWidth = burn ? 1.6 : 1;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.72); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.72); g.stroke();
    }
    g.restore();
  }
  // sparks and blasts
  if (S.fx.length) {
    const at = {};
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const p of S.fx) {
      const c = S.cars[p.car]; if (!c) continue;
      const w = at[p.car] || (at[p.car] = carAt(c) || 0); if (!w) continue;
      const k = w.s / 20;
      if (p.k === 'spark') { g.fillStyle = p.t < 4 ? '#ffffff' : p.c; g.fillRect(Math.round(w.x + p.x * k), Math.round(w.y + p.y * k), p.t < 6 ? 2 : 1, 1); }
      else if (p.k === 'boom') {
        const r = (3 + p.t * 0.4) * k, a = 1 - p.t / p.life;
        g.fillStyle = p.t < 10 ? `rgba(255,250,240,${a})` : p.t < 22 ? `rgba(255,90,170,${a})` : `rgba(90,40,140,${a * 0.6})`;
        g.beginPath(); g.arc(w.x + p.x * k * 6, w.y + p.y * k * 6 - 6 * k, r, 0, Math.PI * 2); g.fill();
      }
    }
    g.restore();
  }
  if (C.flash > 0) { g.fillStyle = `rgba(255,240,250,${Math.min(1, C.flash)})`; g.fillRect(0, 0, 320, 240); }
  // the edges: cyan on a boost, pulsing red on the redline, and while the shield is empty
  if (burn) {
    const a = Math.min(1, P.boostT / 30) * (red ? 0.3 : 0.2), q = g.createRadialGradient(160, 120, 80, 160, 120, 215);
    const c = red ? '255,40,80' : '90,220,255';
    q.addColorStop(0, `rgba(${c},0)`); q.addColorStop(1, `rgba(${c},${a})`); g.fillStyle = q; g.fillRect(0, 0, 320, 240);
  }
  if (P.sh < 25 && !P.gone && !P.fin) {
    const a = (P.sh <= 0 ? 0.42 : 0.26) * (0.6 + 0.4 * Math.sin(S.t * (P.sh <= 0 ? 0.5 : 0.25)));
    const q = g.createRadialGradient(160, 120, 100, 160, 120, 220); q.addColorStop(0, 'rgba(255,30,70,0)'); q.addColorStop(1, `rgba(255,30,70,${a})`); g.fillStyle = q; g.fillRect(0, 0, 320, 240);
  }
};

/* ---------------- the HUD ---------------- */
let MAP = null;
function mapCv() {
  if (MAP) return MAP;
  const tk = G.tk(), [x0, x1, z0, z1] = tk.box, W = 64, H = 64, sc = Math.min((W - 8) / (x1 - x0), (H - 8) / (z1 - z0));
  const c = BB.cv(W, H), g = c.getContext('2d');
  const pt = i => [4 + (tk.WX[i] - x0) * sc + ((W - 8) - (x1 - x0) * sc) / 2, H - 4 - (tk.WZ[i] - z0) * sc - ((H - 8) - (z1 - z0) * sc) / 2];
  for (const [lw, col] of [[4, 'rgba(10,2,30,0.75)'], [1.5, 'rgba(232,224,255,0.85)']]) { g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= tk.N; i += 8) { const [x, y] = pt(i % tk.N); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.stroke(); }
  g.strokeStyle = COL.cyan; g.lineWidth = 2; g.beginPath(); for (const [a, b] of tk.tubes) for (let i = a; i <= b; i += 8) { const [x, y] = pt(i % tk.N); i === a ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
  const [sx, sy] = pt(tk.startLine); g.fillStyle = COL.mag; g.fillRect(sx - 2, sy - 2, 4, 4);
  MAP = { c, pt }; return MAP;
}
// the shield bar: 24 slanted cells; the first six are the redline
function shieldBar(P, x, y, t) {
  const g = D.g, n = 24, cw = 5, sh = Math.max(0, P.sh), on = sh / 100 * n, burn = P.boostT > 0, red = sh < 25;
  // the frame
  g.fillStyle = 'rgba(14,4,34,0.7)'; g.beginPath(); g.moveTo(x + 6, y - 3); g.lineTo(x + n * cw + 10, y - 3); g.lineTo(x + n * cw + 4, y + 11); g.lineTo(x - 2, y + 11); g.fill();
  for (let k = 0; k < n; k++) {
    const cx = x + k * cw, f = Math.max(0, Math.min(1, on - k));
    const redZ = k < 6;
    let col;
    if (f <= 0) col = redZ ? 'rgba(255,42,74,0.22)' : 'rgba(170,150,220,0.14)';
    else if (sh <= 0) col = COL.red;
    else if (red) col = (t & 4) && burn ? '#ffffff' : COL.red;
    else col = burn ? (k > on - 3 ? '#ffffff' : '#ff6ad0') : P.chg > 0 && k > on - 4 ? '#ffffff' : k < 6 ? '#ff6a8a' : COL.cyan;
    g.fillStyle = col; g.globalAlpha = f > 0 ? 0.4 + 0.6 * f : 1;
    g.beginPath(); g.moveTo(cx + 3, y); g.lineTo(cx + cw + 2, y); g.lineTo(cx + cw - 1, y + 8); g.lineTo(cx, y + 8); g.fill();
  }
  g.globalAlpha = 1;
  // charging: chevrons running in from the right
  if (P.chg > 0 && sh < 100) { g.save(); g.globalCompositeOperation = 'lighter'; for (let j = 0; j < 3; j++) { const px = x + on * cw + 6 + ((j * 7 - (t >> 1)) % 21 + 21) % 21; g.fillStyle = `rgba(150,250,255,${0.8 - j * 0.2})`; g.beginPath(); g.moveTo(px + 4, y); g.lineTo(px, y + 4); g.lineTo(px + 4, y + 8); g.lineTo(px + 2, y + 8); g.lineTo(px - 2, y + 4); g.lineTo(px + 2, y); g.fill(); } g.restore(); }
}
G.drawHud = function (demo) {
  const S = this.S, P = S.cars[S.pi], g = D.g, tk = this.tk();
  const racing = S.mode === 'race' || S.mode === 'finish', t = S.t;
  // ---- position and lap (top left) ----
  if (!S.ta && P.rank > 0) {
    const top3 = P.rank <= 3;
    const w = T(P.rank, 8, 6, 22, top3 ? 'gold' : 'white', { wt: 1.35 });
    T(ord(P.rank).slice(-2), 14 + w, 7, 8, top3 ? 'gold' : 'white');
    small('/' + S.cars.length, 14 + w, 22, COL.dim);
  }
  const lap = Math.max(1, Math.min(G.LAPS, P.lap)), ly = S.ta ? 8 : 36;
  small('LAP', 8, ly + 2, COL.cyan);
  T(lap + '/' + G.LAPS, 30, ly, 10, S.lapFlash > 0 && (t & 8) ? 'gold' : 'white');
  if (!S.ta && racing && P.lap < G.LAPS && !P.fin) {
    const lim = P.lap <= 1 ? 15 : 10, over = P.rank > lim;
    small('LIMIT ' + lim, 8, ly + 16, over ? ((t & 16) ? COL.red : '#ff9aa8') : COL.dim);
  }
  // ---- time (top right) ----
  small('TIME', 312, 7, COL.cyan, { a: 'r' });
  T(tfmt(P.fin || S.time), 312, 17, 10, 'white', { a: 'r' });
  const lt = P.fin ? 0 : S.time - (P.lapAt || 0);
  if (P.lapT.length || S.lapFlash > 0) {
    const last = P.lapT[P.lapT.length - 1];
    if (S.lapFlash > 0 && last) small('LAP ' + tfmt(last), 312, 33, COL.gold, { a: 'r' });
    else small('LAP ' + tfmt(lt), 312, 33, COL.dim, { a: 'r' });
  }
  // ---- the rival talking (left, under the lap) ----
  if (S.talk && S.talk.t >= 0) {
    const tt = S.talk, k = Math.min(1, tt.t / 8, (172 - tt.t) / 8); if (k > 0) {
      const words = tt.line.split(' '); let l1 = tt.line, l2 = '';
      if (tt.line.length > 14) { let best = 1, bd = 99; for (let j = 1; j < words.length; j++) { const a = words.slice(0, j).join(' ').length, d = Math.abs(a - tt.line.length / 2); if (d < bd) { bd = d; best = j; } } l1 = words.slice(0, best).join(' '); l2 = words.slice(best).join(' '); }
      const w = 50 + Math.max(ZT.width(l1, 6), ZT.width(l2, 6), ZT.width(A.PILOTS[tt.who].name, 6)), x = 4 - (1 - k) * 230, y = 108;
      const ec = tt.mood === 'mad' ? COL.red : tt.mood === 'warm' ? COL.green : COL.cyan;
      panel(x, y, w, 38, ec);
      g.drawImage(A.port(tt.who, tt.mood), x + 7, y + 3, 32, 32);
      small(A.PILOTS[tt.who].name, x + 44, y + 5, tt.mood === 'mad' ? '#ff9aa8' : COL.gold);
      const n = Math.floor(tt.t * 0.9);
      small(l1.slice(0, n), x + 44, y + 16, COL.white);
      if (l2) small(l2.slice(0, Math.max(0, n - l1.length - 1)), x + 44, y + 26, COL.white);
    }
  }
  // ---- speed (bottom right) ----
  const kmh = Math.round(P.v * G.KMH), burn = P.boostT > 0;
  const sx = 314, sy = 206;
  T(String(kmh), sx - 18, sy, 18, burn ? (P.sh < 25 ? 'red' : 'pink') : kmh > 1100 ? 'cyan' : 'white', { a: 'r', wt: 1.3 });
  small('KM/H', sx - 18, sy + 22, COL.dim, { a: 'r' });
  // a thin bar under it that grows with the speed
  const vk = Math.min(1, P.v / 2.9);
  g.fillStyle = 'rgba(14,4,34,0.6)'; g.fillRect(sx - 100, sy + 31, 84, 3);
  const vg = g.createLinearGradient(sx - 100, 0, sx - 16, 0); vg.addColorStop(0, COL.cyan); vg.addColorStop(1, COL.mag);
  g.fillStyle = vg; g.fillRect(sx - 100, sy + 31, Math.round(84 * vk), 3);
  // the load (G) beside it: how hard the hill presses the machine down or lifts it
  const ld = Math.min(2.4, P.air ? 0 : P.load), lx = sx - 10, lyy = sy - 2;
  g.fillStyle = 'rgba(14,4,34,0.7)'; g.fillRect(lx, lyy, 6, 34);
  const lh = Math.round(ld / 2.4 * 32);
  g.fillStyle = P.air ? COL.gold : ld > 1.3 ? COL.cyan : ld < 0.5 ? COL.gold : '#8a7aff'; g.fillRect(lx + 1, lyy + 33 - lh, 4, lh);
  g.fillStyle = '#ffffff'; g.fillRect(lx - 1, lyy + 33 - Math.round(1 / 2.4 * 32), 8, 1);
  // GRIP UP / CHARGE in a dip, LIGHT over a crest, AIR off the ground: a lamp over the speed
  const lamp = P.air ? ['AIR', 'gold'] : P.chgK === 'load' ? ['GRIP UP  CHARGE', 'cyan'] : P.gripMsg > 0 ? ['GRIP UP', 'cyan'] : P.gripMsg < 0 ? ['LIGHT', 'gold'] : null;
  if (lamp && !(Math.abs(P.gripMsg) < 10 && !P.air && P.chgK !== 'load' && (t & 2))) T(lamp[0], sx - 18, sy - 14, 8, lamp[1], { a: 'r' });
  // ---- the shield = the boost's fuel (bottom middle) ----
  const bx = 86, by = 224;
  shieldBar(P, bx, by, t);
  const sh = Math.max(0, P.sh);
  const st = sh <= 0 ? ['NO SHIELD', COL.red] : burn && sh < 25 ? ['REDLINE', COL.red] : burn ? ['BURN', '#ff8ad8'] : P.chgK === 'trail' ? ['SIPHON', COL.cyan] : P.chgK === 'pit' ? ['PIT', COL.mag] : P.chgK === 'load' ? ['CHARGE', COL.cyan] : sh < 25 ? ['REDLINE', '#ff6a8a'] : ['SHIELD', COL.dim];
  if (!(st[1] === COL.red && (t & 8))) small(st[0], bx + 2, by - 11, st[1]);
  small(String(Math.ceil(sh)), bx + 122, by - 11, sh < 25 ? COL.red : COL.pale, { a: 'r' });
  // ---- the map (bottom left) ----
  const M = mapCv(), mx = 4, my = 172;
  g.drawImage(M.c, mx, my);
  for (const c of S.cars.slice().reverse()) {
    if (c.gone) continue; const [x, y] = M.pt(((Math.floor(c.z) % tk.N) + tk.N) % tk.N);
    const me = c === P;
    if (me && (t & 8)) continue;
    g.fillStyle = me ? '#ffffff' : c.pilot ? A.SCHEMES[c.sch][0] : 'rgba(200,190,230,0.7)';
    const r = me ? 3 : c.pilot ? 2 : 1; g.fillRect(Math.round(mx + x - r / 2), Math.round(my + y - r / 2), r + 1, r + 1);
  }
  // ---- messages in the middle ----
  let my2 = 58;
  for (const m of S.msgs) {
    const k = m.t < 6 ? m.t / 6 : 1, yy = my2 + (1 - k) * -10;
    const fl = m.c === '#7ef0ff' ? 'cyan' : m.c === '#ffd040' ? 'gold' : m.c === '#ff6a8a' ? 'pink' : m.c === '#7ef0a0' ? 'green' : 'white';
    const sz = m.txt.length > 10 ? 11 : 15;
    if (!(m.t > m.len - 20 && (m.t & 2))) T(m.txt, 160, yy, sz, fl, { a: 'c', wt: 1.2 });
    my2 += sz + 10;
  }
  // ---- the start ----
  if (S.mode === 'intro') {
    const k = Math.min(1, S.t / 20), ox = (1 - k) * 220;
    panel(48 - ox, 72, 224, 52, COL.mag);
    T(tk.def.name, 162 - ox, 80, 16, 'white', { a: 'c', wt: 1.3 });
    small((S.ta ? 'TIME ATTACK' : 'RACE ' + S.round + ' - ' + S.cars.length + ' MACHINES') + ' - ' + G.LAPS + ' LAPS', 160 - ox, 106, COL.cyan, { a: 'c' });
  }
  if (S.mode === 'count') {
    const n = Math.floor(S.t / 50);
    const word = n < 3 ? String(3 - n) : 'GO!';
    const ph = (S.t % 50) / 50, s = n < 3 ? 40 - ph * 10 : 34;
    T(word, 160, 100 - s / 2, s, n < 3 ? 'pink' : 'cyan', { a: 'c', wt: 1.3 });
    if (S.t > 100 && S.t < 150 && (S.t & 8) && IN.last !== 'touch') small('HOLD ACCEL FOR A ROCKET START', 160, 150, COL.gold, { a: 'c' });
  }
  if (S.mode === 'race' && S.time < 40) T('GO!', 160, 66 - S.time, 30, 'cyan', { a: 'c', wt: 1.3 });
  if (S.mode === 'finish') {
    if (S.lost) T(S.why || 'RETIRED', 160, 84, 16, 'red', { a: 'c', wt: 1.3 });
    else { T('FINISH', 160, 66, 22, 'white', { a: 'c', wt: 1.35 }); if (!S.ta) T(ord(P.rank), 160, 100, 26, P.rank <= 3 ? 'gold' : 'white', { a: 'c', wt: 1.3 }); }
  }
  // the first race of all: one line on the boost under the bar
  if (S.mode === 'race' && S.time > 60 && S.time < 480 && !demo && !this.knowBurn) {
    const c = (t & 16) ? COL.white : COL.cyan;
    small('HOLD B: BURN THE SHIELD FOR SPEED', 160, 40, c, { a: 'c' }); small('RIDE THE LIGHT TRAILS TO REFILL IT', 160, 51, c, { a: 'c' });
  }
};
G.drawDemoBadge = function () {
  const S = this.S;
  panel(104, 92, 112, 44, COL.mag, 'rgba(14,4,34,0.6)');
  T('DEMO', 162, 100, 16, 'white', { a: 'c', wt: 1.3 });
  if ((S.t >> 5) & 1) small('PRESS START', 160, 124, COL.cyan, { a: 'c' });
};

/* ---------------- a flight over the course (behind the title and the menus) ---------------- */
function flyover(t, speed) {
  const tk = G.tk(), N = tk.N, z = (40 + t * (speed || 0.9)) % N, i = Math.floor(z), fz = z - i;
  const hd = tk.HD[i] + tk.C[i] * fz;
  const y = Math.max(TK.yAt(tk, z), TK.yAt(tk, z + 8)) + 7 + Math.sin(t * 0.004) * 2;
  const cam = { z, x: Math.sin(t * 0.003) * 3, y, f: 140, hor: 96, roll: tk.B[i] * 0.8, tm: 0, hd, wx: tk.WX[i], wz: tk.WZ[i], shx: 0, shy: 0 };
  if (tk.T[i] || tk.T[(i + 12) % N]) { cam.tm = tk.T[i] ? 1 : 0; cam.y = TK.yAt(tk, z) + 3.2; cam.x = 0; cam.roll = cam.tm ? Math.sin(t * 0.01) * 0.8 : 0; }
  R.draw(D.g, { cam, cars: [], t }, tk, { bloom: G.bloomK == null ? 1 : G.bloomK });
}
G.flyover = flyover;

/* ---------------- title ---------------- */
G.drawTitle = function () {
  const S = this.S, t = S.t, g = D.g;
  if (G.bloomK == null) G.bloomK = (BB.load().set || {}).glow === false ? 0 : 1;
  flyover(t + 200, 1.1);
  const grd = g.createLinearGradient(0, 0, 0, 240); grd.addColorStop(0, 'rgba(8,2,26,0.6)'); grd.addColorStop(0.42, 'rgba(8,2,26,0)'); grd.addColorStop(0.72, 'rgba(8,2,26,0)'); grd.addColorStop(1, 'rgba(8,2,26,0.75)');
  g.fillStyle = grd; g.fillRect(0, 0, 320, 240);
  const L = A.LOGO, k = Math.min(1, t / 40);
  const lx = 160 - L.width / 2 + (1 - k) * 300 * (1 - k);
  g.drawImage(L, Math.round(lx), 34);
  // a glint runs across the logo
  const gx = ((t * 3) % 520) - 90;
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45; g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(lx + gx, 36); g.lineTo(lx + gx + 8, 36); g.lineTo(lx + gx - 6, 36 + 40); g.lineTo(lx + gx - 14, 36 + 40); g.fill(); g.restore();
  small('HIGH SPEED ANTI-GRAVITY RACING', 160, 96, COL.pale, { a: 'c', sp: 1 });
  if ((t >> 5) & 1) T('PRESS START', 160, 174, 10, 'white', { a: 'c', sp: 1.5 });
  const sc = this.scores('standard')[0];
  small('BEST RACE  ' + tfmt(sc.s) + '  ' + sc.n, 160, 204, COL.cyan, { a: 'c' });
  small('© BITBOX 2026', 160, 222, COL.dim, { a: 'c' });
};
G.logo = function (x, y) { const L = A.LOGO; if (L) D.g.drawImage(L, Math.round(x - L.width / 2), Math.round(y - L.height / 2)); };

/* ---------------- the pilots (attract) ---------------- */
const BIOS = {
  kai: ['ROOKIE WITH A', 'HOT RIGHT FOOT'], sera: ['COOL HEAD,', 'FASTEST LINE IN THE CITY'], doc: ['VETERAN MECHANIC,', 'BUILT LIKE HIS MACHINE'],
  pico: ['YOUNGEST PILOT,', 'CORNERS LIKE A SPARK'], apex: ['THE CHAMPION.', 'NOBODY KNOWS HIS FACE'], volt: ['LOUD, FAST,', 'NEVER BACKS DOWN'],
};
function statBars(st, x, y, col) {
  const g = D.g;
  ['SPEED', 'ACCEL', 'GRIP', 'BODY'].forEach((n, k) => {
    small(n, x, y + k * 12, COL.dim);
    for (let j = 0; j < 5; j++) { g.fillStyle = j < st[k] ? col : 'rgba(170,150,220,0.18)'; const xx = x + 46 + j * 10; g.beginPath(); g.moveTo(xx + 2, y + k * 12); g.lineTo(xx + 9, y + k * 12); g.lineTo(xx + 7, y + k * 12 + 6); g.lineTo(xx, y + k * 12 + 6); g.fill(); }
  });
}
function turntable(sch, x, y, t, s) {
  const yi = Math.floor(t / 10) % 12, f = yi < 7 ? yi : 12 - yi;
  const sp = A.car(sch, f, 1, true), c = sp.cv; s *= A.MASTER / 38 * 1.3;
  D.g.drawImage(c, Math.round(x - c.width * s / 2), Math.round(y - c.height * 0.64 * s), c.width * s, c.height * s);
}
G.drawCast = function () {
  const S = this.S, t = S.t, g = D.g;
  flyover(t * 0.5 + 900, 0.6); dim(0.55);
  const order = ['kai', 'sera', 'doc', 'pico', 'volt', 'apex'], k = Math.min(order.length - 1, Math.floor(t / 92)), id = order[k], lt = t - k * 92;
  const sch = G.SCH_OF[id], M = G.MACH[sch], col = A.SCHEMES[sch][0];
  const e = Math.min(1, lt / 12), x0 = (1 - e) * 120;
  T('THE PILOTS', 160, 10, 10, 'white', { a: 'c', sp: 1.5 });
  panel(16 + x0, 32, 290, 152, col);
  g.drawImage(A.port(id), 28 + x0, 42, 80, 80);
  T(A.PILOTS[id].name, 118 + x0, 44, 15, id === 'apex' ? 'gold' : 'white', { wt: 1.3 });
  small(M.name, 120 + x0, 66, col);
  BIOS[id].forEach((l, j) => small(l, 120 + x0, 82 + j * 11, COL.pale));
  turntable(sch, 72 + x0, 170, t, 1);
  statBars(M.st, 154 + x0, 120, col);
  order.forEach((p, j) => { g.fillStyle = j === k ? COL.mag : 'rgba(170,150,220,0.3)'; g.fillRect(124 + j * 12, 194, 8, 2); });
  if ((t >> 5) & 1) small('PRESS START', 160, 222, COL.white, { a: 'c' });
};
/* ---------------- best race times ---------------- */
G.drawScores = function () {
  const S = this.S, g = D.g, gm = S.board || 'standard';
  flyover(S.t * 0.5 + 2400, 0.6); dim(0.6);
  T('BEST RACES', 160, 12, 14, 'white', { a: 'c', wt: 1.3, sp: 1 });
  small(gm.toUpperCase() + ' CLASS', 160, 34, COL.cyan, { a: 'c', sp: 1 });
  const sc = this.scores(gm);
  sc.forEach((r, k) => {
    const y = 52 + k * 16, hl = S.hl === r.n + r.s;
    if (hl) { g.fillStyle = 'rgba(255,42,158,0.28)'; g.fillRect(40, y - 4, 240, 14); }
    small(ord(k + 1), 52, y, k < 3 ? COL.gold : COL.white);
    small(r.n, 110, y, COL.white);
    if (r.m) { g.fillStyle = A.SCHEMES[r.m] ? A.SCHEMES[r.m][0] : '#888'; g.fillRect(150, y, 12, 6); }
    small(tfmt(r.s), 270, y, k < 3 ? '#ffe8b0' : COL.pale, { a: 'r' });
  });
};

/* ---------------- choosing: mode and class, then the machine ---------------- */
const CLASSES = ['novice', 'standard', 'master'];
G.stepSelect = function () {
  const S = this.S;
  if (S.step === 0) {
    if (IN.p('u') || IN.p('d')) { S.ta ^= 1; Chip.sfx('move'); }
    if (IN.p('l')) { S.sel = (S.sel + 2) % 3; Chip.sfx('move'); }
    if (IN.p('r')) { S.sel = (S.sel + 1) % 3; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('select'); S.step = 1; S.t = 0; }
  } else {
    if (IN.p('l')) { S.msel = (S.msel + 3) % 4; Chip.sfx('move'); S.t = 0; }
    if (IN.p('r')) { S.msel = (S.msel + 1) % 4; Chip.sfx('move'); S.t = 0; }
    if (IN.p('b')) { S.step = 0; S.t = 0; Chip.sfx('move'); return; }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('select'); const ta = S.ta; this.newGame(CLASSES[S.sel], G.PLAYABLE[S.msel], ta); if (this.onStart) this.onStart(); }
  }
};
G.drawSelect = function () {
  const S = this.S, g = D.g, t = S.t;
  flyover(t * 0.4 + 1600, 0.5); dim(0.5);
  if (S.step === 0) {
    T('SELECT MODE', 160, 10, 14, 'white', { a: 'c', wt: 1.3, sp: 1 });
    [['GRAND PRIX', '20 MACHINES - 3 LAPS - TOP 3'], ['TIME ATTACK', 'ALONE AGAINST YOUR BEST GHOST']].forEach(([n, d], k) => {
      const on = S.ta === k, y = 40 + k * 46;
      panel(28, y, 266, 38, on ? COL.mag : 'rgba(170,150,220,0.4)', on ? 'rgba(60,8,70,0.78)' : 'rgba(14,4,34,0.6)');
      T(n, 46, y + 7, 12, on ? 'white' : COL.dim, { wt: 1.2 });
      small(d, 46, y + 25, on ? COL.cyan : 'rgba(170,150,220,0.7)');
      if (on && (t & 16)) T('>', 280, y + 13, 10, 'pink', { a: 'r' });
    });
    small('CLASS', 160, 138, COL.cyan, { a: 'c', sp: 1 });
    const cd = [['NOVICE', COL.green, '3 CREDITS'], ['STANDARD', COL.cyan, '3 CREDITS'], ['MASTER', COL.mag, '1 CREDIT']];
    cd.forEach(([n, c, d], k) => {
      const on = S.sel === k, x = 22 + k * 96, y = 152 + (on ? -3 : 0);
      panel(x, y, 88, 40, on ? c : 'rgba(170,150,220,0.35)', on ? 'rgba(40,8,60,0.82)' : 'rgba(14,4,34,0.6)');
      T(n, x + 46, y + 9, 8, on ? c : COL.dim, { a: 'c' });
      small(S.ta ? '-' : d, x + 46, y + 25, on ? COL.white : 'rgba(170,150,220,0.7)', { a: 'c' });
    });
    small('↑↓ MODE   ←→ CLASS   A OK', 160, 222, COL.dim, { a: 'c' });
    return;
  }
  T('SELECT MACHINE', 160, 8, 14, 'white', { a: 'c', wt: 1.3, sp: 1 });
  const id = G.PLAYABLE[S.msel], M = G.MACH[id], pil = M.pilot, col = A.SCHEMES[id][0];
  G.PLAYABLE.forEach((m, k) => {
    const on = k === S.msel, x = 14 + k * 76, y = 180 + (on ? -4 : 0), mc = A.SCHEMES[m][0];
    panel(x, y, 70, 46, on ? mc : 'rgba(170,150,220,0.35)', on ? 'rgba(40,8,60,0.85)' : 'rgba(14,4,34,0.6)');
    g.drawImage(A.port(G.MACH[m].pilot), x + 8, y + 3);
    small(A.PILOTS[G.MACH[m].pilot].name, x + 56, y + 10, on ? COL.white : COL.dim, { a: 'c' });
    g.fillStyle = mc; g.fillRect(x + 48, y + 24, 16, 3);
  });
  const e = Math.min(1, t / 10);
  panel(14, 34, 292, 138, col, 'rgba(14,4,34,0.55)');
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.22 + 0.12 * Math.sin(t * 0.08); g.fillStyle = col; g.beginPath(); g.ellipse(96, 140, 72 * e, 13 * e, 0, 0, Math.PI * 2); g.fill(); g.restore();
  turntable(id, 96, 136, t * 1.4 + 30, 1.5);
  T(M.name, 238, 44, 11, 'white', { a: 'c', wt: 1.2 });
  small('PILOT ' + A.PILOTS[pil].name, 238, 62, col, { a: 'c' });
  statBars(M.st, 186, 82, col);
  BIOS[pil].forEach((l, j) => small(l, 238, 136 + j * 11, COL.pale, { a: 'c' }));
  const rel = this.mem().rel;
  const others = G.RIVALS.filter(p => p !== pil);
  others.forEach((p, k) => { const r = rel[p] || 0; g.drawImage(A.port(p, r <= -2 ? 'mad' : r >= 2 ? 'warm' : ''), 24 + k * 22, 40, 18, 18); });
  small('←→ MACHINE   A GO   B BACK', 160, 231, COL.dim, { a: 'c' });
};

/* ---------------- results ---------------- */
G.drawResults = function () {
  const S = this.S, g = D.g, P = S.cars[S.pi], t = S.t;
  flyover(t * 0.4 + 3300, 0.4); dim(0.62);
  if (S.ta) {
    T('TIME ATTACK', 160, 14, 14, 'white', { a: 'c', wt: 1.3 });
    if (S.lost) T(S.why || 'RETIRED', 160, 60, 14, 'red', { a: 'c' });
    else { T(tfmt(P.fin), 160, 54, 22, S.newBest ? 'gold' : 'white', { a: 'c', wt: 1.3 }); if (S.newBest && (t & 16)) T('NEW RECORD', 160, 96, 10, 'cyan', { a: 'c' }); }
    P.lapT.forEach((l, k) => small('LAP ' + (k + 1) + '   ' + tfmt(l), 160, 128 + k * 13, COL.white, { a: 'c' }));
  } else {
    T(S.lost ? (S.why || 'RETIRED') : ord(P.rank) + ' PLACE', 160, 10, 14, S.lost ? 'red' : S.cleared ? 'gold' : 'white', { a: 'c', wt: 1.3 });
    const order = S.cars.slice().sort((a, b) => a.rank - b.rank);
    const rows = order.slice(0, 10); if (P.rank > 10) rows[9] = P;
    rows.forEach((c, k) => {
      const y = 36 + k * 13, me = c === P;
      if (t <= k * 6) return;
      if (me) { g.fillStyle = 'rgba(255,42,158,0.3)'; g.fillRect(12, y - 3, 184, 12); }
      small(ord(c.rank), 18, y, c.rank <= 3 ? COL.gold : COL.pale);
      g.fillStyle = A.SCHEMES[c.sch][0]; g.fillRect(56, y, 10, 6);
      small(me ? 'YOU' : c.pilot ? A.PILOTS[c.pilot].name.replace('THE ', '').replace('MAX ', '') : 'NO.' + (c.id + 1), 72, y, me ? COL.white : c.pilot ? '#ffe8b0' : COL.dim);
      small(c.fin ? tfmt(c.fin) : c.gone ? 'DOWN' : '--', 192, y, COL.pale, { a: 'r' });
    });
    small('RIVALS', 254, 36, COL.cyan, { a: 'c' });
    const rel = S.rel, r0 = S.rel0 || {};
    G.RIVALS.filter(p => S.cars.some(c => c.pilot === p && c !== P)).forEach((p, k) => {
      const y = 48 + k * 24, r = rel[p] || 0, d = r - (r0[p] || 0);
      g.drawImage(A.port(p, r <= -2 ? 'mad' : r >= 2 ? 'warm' : ''), 208, y, 20, 20);
      small(A.PILOTS[p].name.replace('THE ', '').replace('MAX ', ''), 234, y + 2, COL.white);
      const mood = r <= -2 ? 'ANGRY' : r >= 2 ? 'FRIEND' : r < 0 ? 'WARY' : r > 0 ? 'OK' : '-';
      small(mood + (d > 0 ? ' ↑' : d < 0 ? ' ↓' : ''), 234, y + 12, r <= -2 ? COL.red : r >= 2 ? COL.green : COL.dim);
    });
    P.lapT.forEach((l, k) => small('LAP' + (k + 1) + ' ' + tfmt(l), 18 + (k % 2) * 100, 172 + (k >> 1) * 12, COL.white));
    if (P.fin) small('TOTAL ' + tfmt(P.fin), 118, 184, COL.gold);
  }
  if (t > 60 && (t & 16)) small('PRESS A', 160, 224, COL.white, { a: 'c' });
};
G.drawContinue = function () {
  const S = this.S, n = Math.max(0, 9 - Math.floor(S.t / 60));
  flyover(S.t * 0.2 + 500, 0.2); dim(0.7);
  T('CONTINUE?', 160, 46, 16, 'white', { a: 'c', wt: 1.3 });
  T(String(n), 160, 80, 40, n < 4 ? 'red' : 'cyan', { a: 'c', wt: 1.3 });
  [['YES - RACE AGAIN', 0], ['NO', 1]].forEach(([tx, k]) => small((S.cs === k ? '> ' : '   ') + tx, 112, 160 + k * 16, S.cs === k ? COL.mag : COL.dim));
  small('CREDITS ' + S.cont, 160, 214, COL.cyan, { a: 'c' });
};
G.drawOver = function () {
  const S = this.S;
  flyover(S.t * 0.15 + 700, 0.15); dim(0.75);
  T('GAME OVER', 160, 104, 20, 'red', { a: 'c', wt: 1.35, sp: 1.5 });
};
G.drawEntry = function () {
  const S = this.S, g = D.g;
  flyover(S.t * 0.4 + 1200, 0.4); dim(0.6);
  T('NEW RECORD', 160, 28, 16, 'gold', { a: 'c', wt: 1.3 });
  T(tfmt(S.total), 160, 60, 16, 'white', { a: 'c' });
  small('ENTER YOUR NAME', 160, 102, COL.cyan, { a: 'c' });
  S.name.forEach((ch, k) => { const on = k === S.ni; T(ch, 133 + k * 28, 122, 24, on ? 'pink' : 'white', { a: 'c', wt: 1.3 }); if (on && (S.t & 16)) { g.fillStyle = COL.mag; g.fillRect(122 + k * 28, 154, 20, 2); } });
  small('↑↓ LETTER   A NEXT   B BACK', 160, 200, COL.dim, { a: 'c' });
  BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
};
G.snapshot = function () { return JSON.parse(JSON.stringify(this.S)); };
G.restore = function (S) { this.S = S; if (S.mode !== 'race') { S.mode = 'race'; } S.t = 0; };
G.canSave = function () { const S = this.S; return !!S && S.mode === 'race' && !S.demo; };
G.playing = function () { const m = this.S && this.S.mode; return !!m && !['title', 'demo', 'cast', 'scores'].includes(m); };
})();
