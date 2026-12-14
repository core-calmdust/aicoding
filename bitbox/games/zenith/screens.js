/* ZENITH GP — the HUD and every screen around the race (claude/bitbox-zenith-spec.md §6–§7).
   Big letters are the arcade font sheared into italics with a colour ramp and an outline (art.js letters), drawn a
   character at a time from a small cache so a running clock makes no new pictures. */
(function () {
'use strict';
const G = window.ZenithGame, { D, IN } = BB, A = window.ZenithArt, R = window.ZenithRender, TK = window.ZenithTrack, K = TK.K;
const RAMP = {
  white: ['#ffffff', '#ffffff', '#e8ecff', '#c8d0f0', '#a8b0e0', '#8a90c8', '#c8d0f0'],
  gold: ['#fff6c0', '#ffe080', '#ffd040', '#ffb030', '#ff8a2a', '#e2586a', '#ffd040'],
  cyan: ['#ffffff', '#c8fcff', '#7ef0ff', '#40c8f0', '#2a8ad0', '#3a5ab0', '#7ef0ff'],
  pink: ['#fff0f8', '#ffb0e0', '#ff6ac8', '#e23aa8', '#a02a8a', '#6a1a6a', '#ff6ac8'],
  red: ['#fff0e8', '#ffb0a0', '#ff6a5a', '#e2303a', '#a01a2a', '#6a1020', '#ff6a5a'],
  green: ['#f0fff0', '#b0ffc0', '#6aff8a', '#2ad060', '#1a8a46', '#0a5a2a', '#6aff8a'],
};
function big(str, x, y, s, ramp, al) {
  str = String(str).toUpperCase(); const r = RAMP[ramp] || RAMP.white, adv = 8 * s - (s > 2 ? s : 0);
  const w = str.length * adv; let x0 = Math.round(al === 'c' ? x - w / 2 : al === 'r' ? x - w : x);
  const g = D.g;
  for (const ch of str) { if (ch !== ' ') { const c = A.letters(ch, s, r, '#0a0814'); g.drawImage(c, x0 - 2, Math.round(y) - 2); } x0 += adv; }
  return w;
}
const tfmt = f => { const ms = Math.round(f * 1000 / 60), m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, c = Math.floor(ms / 10) % 100; return m + "'" + String(s).padStart(2, '0') + '"' + String(c).padStart(2, '0'); };
const ord = n => n + (n % 10 === 1 && n !== 11 ? 'ST' : n % 10 === 2 && n !== 12 ? 'ND' : n % 10 === 3 && n !== 13 ? 'RD' : 'TH');
G.tfmt = tfmt; G.ord = ord;
const dim = a => { D.g.fillStyle = `rgba(6,4,20,${a})`; D.g.fillRect(0, 0, 320, 240); };
// a box with a thin light edge and a dark glass inside (the HUD and the menus share it)
function panel(x, y, w, h, edge, fill) {
  const g = D.g; g.fillStyle = fill || 'rgba(10,8,30,0.72)'; g.fillRect(x, y, w, h);
  g.fillStyle = edge || '#7ef0ff'; g.fillRect(x, y, w, 1); g.fillRect(x, y + h - 1, w, 1); g.fillRect(x, y, 1, h); g.fillRect(x + w - 1, y, 1, h);
  g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x + 1, y + 1, w - 2, Math.floor(h / 3));
}

/* ---------------- lights over the 3D picture (in the buffer's own space) ---------------- */
const GLOWC = {};
function glowCv(col, kind) {
  const k = col + kind; let c = GLOWC[k]; if (c) return c;
  c = BB.cv(32, 32); const g = c.getContext('2d'), [r, gg, b] = A.hex(col);
  const q = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  q.addColorStop(0, `rgba(255,255,255,${kind ? 1 : 0.9})`); q.addColorStop(0.25, `rgba(${r},${gg},${b},0.8)`); q.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  g.fillStyle = q; g.fillRect(0, 0, 32, 32); return GLOWC[k] = c;
}
G.drawGlows = function (g, glows, o) {
  const S = this.S, t = (S.t || 0) + (S.time || 0);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const q of glows) {
    let col = q.c === 0 ? '#ff3a3a' : q.c === 1 ? '#ffd890' : '#7ee8ff';
    if (q.car) col = A.SCHEMES[q.car.sch][4];
    const r = q.r * (q.c >= 2 ? 1.3 + 0.2 * Math.sin(t * 1.7 + (q.car ? q.car.id : 0)) : 1.4);
    g.globalAlpha = q.c === 1 ? 0.55 : 0.7;
    g.drawImage(glowCv(col, 0), q.x - r, q.y - r, r * 2, r * 2);
    if (q.c === 3 || (q.car && q.car.dashT > 0)) {
      // the boost flame: a long tongue of light out behind (toward the camera)
      const L = q.r * (3.2 + 1.2 * Math.sin(t * 2.3 + q.x));
      g.globalAlpha = 0.7; g.drawImage(glowCv(q.car && q.car.dashT > 0 && !(q.car.boostT > 0) ? '#ffb040' : '#a8c8ff', 1), q.x - q.r * 0.55, q.y - q.r * 0.3, q.r * 1.1, L);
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
    // the road's own sideways drift over dz (its heading), as the renderer has it
    let xo = 0, z = C.z; const N = tk.N; for (let k = 0; k < dz; k += 4) { const i = ((Math.floor(z + k) % N) + N) % N; xo += Math.sin(tk.HD[i] - C.hd) * Math.min(4, dz - k); }
    x = 160 + (xo + c.x * K.RW - C.x) * s; y = C.hor - (TK.yAt(tk, c.z) + 0.6 + (c.air || 0) - C.y) * s;
    const ro = -C.roll, dx = x - 160, dy = y - 120; x = 160 + dx * Math.cos(ro) - dy * Math.sin(ro); y = 120 + dx * Math.sin(ro) + dy * Math.cos(ro);
  }
  return { x, y, s };
}
G.drawFxScreen = function () {
  const S = this.S, g = D.g, C = S.cam, P = S.cars[S.pi];
  // speed lines from the vanishing point, past 900 km/h; thicker on a boost
  const sp = P.v / 2.1;
  if (sp > 0.82 && !P.fin) {
    g.save(); g.globalCompositeOperation = 'lighter';
    const n = P.boostT > 0 ? 22 : 12, k = Math.min(1, (sp - 0.82) * 4);
    for (let j = 0; j < n; j++) {
      const a = (j * 2.399 + (S.time * 0.013 * (j % 3 + 1))) % (Math.PI * 2), ph = ((S.time * (2.2 + (j % 4)) + j * 37) % 100) / 100;
      const r0 = 60 + ph * 160, r1 = r0 + 18 + ph * 40 * (P.boostT > 0 ? 1.6 : 1);
      const cx = 160, cy = C.hor;
      g.strokeStyle = P.boostT > 0 ? `rgba(170,210,255,${0.35 * k * (1 - ph * 0.5)})` : `rgba(255,240,220,${0.22 * k * (1 - ph * 0.6)})`;
      g.lineWidth = P.boostT > 0 ? 2 : 1;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.75); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.75); g.stroke();
    }
    g.restore();
  }
  // sparks and blasts
  if (S.fx.length) {
    const at = {};
    for (const p of S.fx) {
      const c = S.cars[p.car]; if (!c) continue;
      const w = at[p.car] || (at[p.car] = carAt(c) || 0); if (!w) continue;
      const k = w.s / 20;
      if (p.k === 'spark') { g.fillStyle = p.t < 4 ? '#ffffff' : p.c; g.fillRect(Math.round(w.x + p.x * k), Math.round(w.y + p.y * k), p.t < 6 ? 2 : 1, 1); }
      else if (p.k === 'boom') {
        const r = (3 + p.t * 0.35) * k, a = 1 - p.t / p.life;
        g.fillStyle = p.t < 10 ? `rgba(255,250,220,${a})` : p.t < 22 ? `rgba(255,160,60,${a})` : `rgba(80,60,90,${a * 0.8})`;
        g.beginPath(); g.arc(w.x + p.x * k * 6, w.y + p.y * k * 6 - 6 * k, r, 0, Math.PI * 2); g.fill();
      }
    }
  }
  // the light of the tube's end, then its glare as the car comes out
  if (C.flash > 0) { g.fillStyle = `rgba(255,248,230,${Math.min(1, C.flash)})`; g.fillRect(0, 0, 320, 240); }
  // the edges warm on a boost
  if (P.boostT > 0) { const a = Math.min(1, P.boostT / 30) * 0.22; const q = g.createRadialGradient(160, 120, 90, 160, 120, 210); q.addColorStop(0, 'rgba(120,180,255,0)'); q.addColorStop(1, `rgba(120,180,255,${a})`); g.fillStyle = q; g.fillRect(0, 0, 320, 240); }
  if (P.sh < 25 && !P.gone && (S.time & 16)) { const q = g.createRadialGradient(160, 120, 100, 160, 120, 220); q.addColorStop(0, 'rgba(255,40,60,0)'); q.addColorStop(1, 'rgba(255,40,60,0.3)'); g.fillStyle = q; g.fillRect(0, 0, 320, 240); }
};

/* ---------------- the HUD ---------------- */
let MAP = null;
function mapCv() {
  if (MAP) return MAP;
  const tk = G.tk(), [x0, x1, z0, z1] = tk.box, W = 70, H = 70, sc = Math.min((W - 8) / (x1 - x0), (H - 8) / (z1 - z0));
  const c = BB.cv(W, H), g = c.getContext('2d');
  const pt = i => [4 + (tk.WX[i] - x0) * sc + ((W - 8) - (x1 - x0) * sc) / 2, H - 4 - (tk.WZ[i] - z0) * sc - ((H - 8) - (z1 - z0) * sc) / 2];
  for (const [lw, col] of [[4, '#0a0814'], [2, '#c8d0f0']]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (let i = 0; i <= tk.N; i += 8) { const [x, y] = pt(i % tk.N); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.stroke(); }
  g.strokeStyle = '#7ef0ff'; g.lineWidth = 2; g.beginPath(); for (const [a, b] of tk.tubes) for (let i = a; i <= b; i += 8) { const [x, y] = pt(i % tk.N); i === a ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
  const [sx, sy] = pt(tk.startLine); g.fillStyle = '#ffd040'; g.fillRect(sx - 2, sy - 2, 4, 4);
  MAP = { c, pt }; return MAP;
}
G.drawHud = function (demo) {
  const S = this.S, P = S.cars[S.pi], g = D.g, tk = this.tk(), C = S.cam;
  const racing = S.mode === 'race' || S.mode === 'finish';
  // ---- rank and lap (top left) ----
  if (!S.ta) {
    big(P.rank, 6, 6, 4, P.rank <= 3 ? 'gold' : 'white');
    const rw = String(P.rank).length * 28;
    big(ord(P.rank).slice(-2), 8 + rw, 10, 2, P.rank <= 3 ? 'gold' : 'white');
    D.text('/' + S.cars.length, 8 + rw, 28, '#c8d0f0', { sh: '#0a0814' });
  }
  const lap = Math.max(1, Math.min(G.LAPS, P.lap));
  D.text('LAP', 8, S.ta ? 8 : 42, '#7ef0ff', { sh: '#0a0814' }); big(lap + '/' + G.LAPS, 34, S.ta ? 5 : 39, 2, S.lapFlash > 0 && (S.t & 8) ? 'gold' : 'cyan');
  if (!S.ta && racing && P.lap < G.LAPS && !P.fin) {
    const lim = P.lap <= 1 ? 15 : 10, over = P.rank > lim;
    D.text('LIMIT ' + lim, 8, 60, over && (S.t & 16) ? '#ff6a5a' : over ? '#ff9a8a' : '#a8b0e0', { sh: '#0a0814' });
  }
  // ---- time (top right) ----
  D.text('TIME', 312, 6, '#7ef0ff', { a: 'r', sh: '#0a0814' });
  big(tfmt(P.fin || S.time), 314, 15, 2, 'white', 'r');
  const lt = P.fin ? 0 : S.time - (P.lapAt || 0);
  if (P.lapT.length || S.lapFlash > 0) {
    const last = P.lapT[P.lapT.length - 1];
    if (S.lapFlash > 0 && last) D.text('LAP ' + tfmt(last), 312, 34, '#ffd040', { a: 'r', sh: '#0a0814' });
    else D.text('LAP ' + tfmt(lt), 312, 34, '#c8d0f0', { a: 'r', sh: '#0a0814' });
  }
  // ---- the rival talking (top middle) ----
  if (S.talk && S.talk.t >= 0) {
    const tt = S.talk, k = Math.min(1, tt.t / 8, (172 - tt.t) / 8); if (k > 0) {
      // on the left, under the lap counter, kept narrow (the line in two rows): it leaves the road ahead clear
      const words = tt.line.split(' '); let l1 = tt.line, l2 = '';
      if (tt.line.length > 13) { let best = 1, bd = 99; for (let j = 1; j < words.length; j++) { const a = words.slice(0, j).join(' ').length, d = Math.abs(a - tt.line.length / 2); if (d < bd) { bd = d; best = j; } } l1 = words.slice(0, best).join(' '); l2 = words.slice(best).join(' '); }
      const w = 42 + Math.max(l1.length, l2.length, A.PILOTS[tt.who].name.length) * 8, x = 4 - (1 - k) * 230, y = 112;
      panel(x, y, w, 38, tt.mood === 'mad' ? '#ff6a5a' : tt.mood === 'warm' ? '#6aff8a' : '#7ef0ff');
      g.drawImage(A.port(tt.who, tt.mood), x + 3, y + 3, 32, 32);
      D.text(A.PILOTS[tt.who].name, x + 39, y + 4, tt.mood === 'mad' ? '#ff9a8a' : '#ffd040', { sh: '#0a0814' });
      const n = Math.floor(tt.t * 0.9);
      D.text(l1.slice(0, n), x + 39, y + 15, '#ffffff', { sh: '#0a0814' });
      if (l2) D.text(l2.slice(0, Math.max(0, n - l1.length - 1)), x + 39, y + 26, '#ffffff', { sh: '#0a0814' });
    }
  }
  // ---- speed, load and shield (bottom left) ----
  const kmh = Math.round(P.v * G.KMH);
  const bx = 4, by = 194;
  panel(bx, by, 116, 42, P.boostT > 0 ? '#a8c8ff' : '#7ef0ff');
  big(String(kmh), bx + 88, by + 4, 3, P.boostT > 0 ? 'cyan' : kmh > 1100 ? 'gold' : 'white', 'r');
  D.text('KM/H', bx + 60, by + 31, '#a8b0e0', { sh: '#0a0814' });
  // the load meter: how hard the hill presses the machine down (a dip) or lifts it (a crest)
  const ld = Math.min(2.4, P.air ? 0 : P.load), lx = bx + 100, ly = by + 5;
  g.fillStyle = '#0a0814'; g.fillRect(lx, ly, 12, 26);
  const lh = Math.round(ld / 2.4 * 24);
  g.fillStyle = P.air ? '#ffd040' : ld > 1.45 ? '#7ef0ff' : ld < 0.5 ? '#ffd040' : '#6a7aff'; g.fillRect(lx + 1, ly + 25 - lh, 10, lh);
  g.fillStyle = '#ffffff'; g.fillRect(lx, ly + 25 - Math.round(1 / 2.4 * 24), 12, 1);
  D.text('G', lx + 3, by + 32 - 0, P.air ? '#ffd040' : '#c8d0f0', { sh: false });
  // GRIP UP in a dip, LIGHT over a crest, AIR off the ground: a lamp over the speed
  const lamp = P.air ? ['AIR', 'gold'] : P.gripMsg > 0 ? ['GRIP UP', 'cyan'] : P.gripMsg < 0 ? ['LIGHT', 'gold'] : null;
  if (lamp && !(Math.abs(P.gripMsg) < 10 && !P.air && (S.t & 2))) big(lamp[0], bx + 4, by - 18, 2, lamp[1]);
  // the shield
  const sh = Math.max(0, P.sh) / 100;
  D.text('SH', bx + 4, by + 31, sh < 0.25 && (S.t & 8) ? '#ff6a5a' : '#c8d0f0', { sh: '#0a0814' });
  g.fillStyle = '#0a0814'; g.fillRect(bx + 20, by + 31, 36, 7);
  g.fillStyle = sh > 0.5 ? '#6aff8a' : sh > 0.25 ? '#ffd040' : '#ff4a5a'; g.fillRect(bx + 21, by + 32, Math.round(34 * sh), 5);
  if (P.pit && (S.t & 8)) { g.fillStyle = '#ffb0f0'; g.fillRect(bx + 21, by + 32, Math.round(34 * sh), 2); }
  // ---- BOOST stocks and the draft meter (bottom middle) ----
  const cx = 160, cy = 214;
  for (let k = 0; k < 3; k++) {
    const on = k < P.boost, x = cx - 33 + k * 22;
    g.fillStyle = '#0a0814'; g.beginPath(); g.moveTo(x, cy + 12); g.lineTo(x + 8, cy - 2); g.lineTo(x + 20, cy - 2); g.lineTo(x + 12, cy + 12); g.fill();
    g.fillStyle = on ? (P.boostT > 0 && k === P.boost ? '#ffffff' : (S.t & 32) && k === P.boost - 1 ? '#c8fcff' : '#40c8f0') : '#2a2a48';
    g.beginPath(); g.moveTo(x + 2, cy + 11); g.lineTo(x + 9, cy - 1); g.lineTo(x + 18, cy - 1); g.lineTo(x + 11, cy + 11); g.fill();
  }
  D.text('BOOST', cx, cy + 16, P.boost ? '#7ef0ff' : '#6a6a90', { a: 'c', sh: '#0a0814' });
  g.fillStyle = '#0a0814'; g.fillRect(cx - 34, cy - 8, 68, 4);
  g.fillStyle = P.drN ? ((S.t & 4) ? '#ffffff' : '#c8fcff') : '#4a6aa0'; g.fillRect(cx - 33, cy - 7, Math.round(66 * Math.min(1, P.draft)), 2);
  if (P.drN) D.text('DRAFT' + (P.drN > 1 ? ' x' + P.drN : ''), cx, cy - 18, (S.t & 8) ? '#ffffff' : '#7ef0ff', { a: 'c', sh: '#0a0814' });
  // ---- the map (bottom right) ----
  const M = mapCv(), mx = 246, my = 166;
  g.globalAlpha = 0.9; g.drawImage(M.c, mx, my); g.globalAlpha = 1;
  for (const c of S.cars.slice().reverse()) {
    if (c.gone) continue; const [x, y] = M.pt(((Math.floor(c.z) % tk.N) + tk.N) % tk.N);
    const me = c === P;
    if (me && (S.t & 8)) continue;
    g.fillStyle = me ? '#ffffff' : c.pilot ? A.SCHEMES[c.sch][0] : '#8a90b0';
    const r = me ? 3 : c.pilot ? 2 : 1; g.fillRect(Math.round(mx + x - r / 2), Math.round(my + y - r / 2), r + 1, r + 1);
  }
  // ---- messages in the middle ----
  let my2 = 62;
  for (const m of S.msgs) {
    const k = m.t < 6 ? m.t / 6 : 1; const yy = my2 + (1 - k) * -10;
    const rm = m.c === '#7ef0ff' ? 'cyan' : m.c === '#ffd040' ? 'gold' : m.c === '#ff6a8a' ? 'pink' : m.c === '#7ef0a0' ? 'green' : 'white';
    if (!(m.t > m.len - 20 && (m.t & 2))) big(m.txt, 160, yy, m.txt.length > 10 ? 2 : 3, rm, 'c');
    my2 += m.txt.length > 10 ? 20 : 28;
  }
  // ---- the start ----
  if (S.mode === 'intro') {
    const k = Math.min(1, S.t / 20);
    panel(60 - (1 - k) * 200, 70, 200, 56, '#ffd040');
    big(tk.def.name, 160 - (1 - k) * 200, 78, 3, 'gold', 'c');
    D.text((S.ta ? 'TIME ATTACK' : 'RACE ' + S.round + ' - ' + S.cars.length + ' MACHINES') + ' - ' + G.LAPS + ' LAPS', 160 - (1 - k) * 200, 108, '#ffffff', { a: 'c', sh: '#0a0814' });
  }
  if (S.mode === 'count') {
    const n = Math.floor(S.t / 50);
    const word = n < 3 ? String(3 - n) : 'GO!';
    const ph = (S.t % 50) / 50, s = n < 3 ? 7 - Math.round(ph * 2) : 6;
    big(word, 160, 112 - s * 2, s, n < 3 ? 'red' : 'green', 'c');
    if (S.t > 100 && S.t < 150 && (S.t & 8)) D.text(IN.last === 'touch' ? '' : 'HOLD ACCEL FOR A ROCKET START', 160, 150, '#ffd040', { a: 'c', sh: '#0a0814' });
  }
  if (S.mode === 'race' && S.time < 40) big('GO!', 160, 72 - S.time, 6, 'green', 'c');
  if (S.mode === 'finish') {
    if (S.lost) { big(S.why || 'RETIRED', 160, 84, 3, 'red', 'c'); }
    else { big('FINISH!', 160, 70, 4, 'gold', 'c'); if (!S.ta) big(ord(P.rank), 160, 108, 5, P.rank <= 3 ? 'gold' : 'white', 'c'); else if (S.newBestShown) big('NEW RECORD', 160, 110, 2, 'cyan', 'c'); }
  }
};
G.drawDemoBadge = function () {
  const S = this.S;
  panel(110, 96, 100, 40, '#ffd040', 'rgba(10,8,30,0.6)');
  big('DEMO', 160, 102, 3, 'gold', 'c');
  if ((S.t >> 5) & 1) D.text('PRESS START', 160, 126, '#ffffff', { a: 'c', sh: '#0a0814' });
};

/* ---------------- a flight over the course (behind the title and the menus) ---------------- */
function flyover(t, speed) {
  const tk = G.tk(), N = tk.N, z = (40 + t * (speed || 0.9)) % N, i = Math.floor(z), fz = z - i;
  const hd = tk.HD[i] + tk.C[i] * fz;
  const y = Math.max(TK.yAt(tk, z), TK.yAt(tk, z + 8)) + 7 + Math.sin(t * 0.004) * 2;
  const cam = { z, x: Math.sin(t * 0.003) * 3, y, f: 140, hor: 96, roll: tk.B[i] * 0.8, tm: 0, hd, wx: tk.WX[i], wz: tk.WZ[i], shx: 0, shy: 0 };
  if (tk.T[i] || tk.T[(i + 12) % N]) { cam.tm = tk.T[i] ? 1 : 0; cam.y = TK.yAt(tk, z) + 3.2; cam.x = 0; cam.roll = cam.tm ? Math.sin(t * 0.01) * 0.8 : 0; }
  R.draw(D.g, { cam, cars: [], t }, tk, {});
}
G.flyover = flyover;

/* ---------------- title ---------------- */
G.drawTitle = function () {
  const S = this.S, t = S.t, g = D.g;
  flyover(t + 200, 1.1);
  const grd = g.createLinearGradient(0, 0, 0, 240); grd.addColorStop(0, 'rgba(10,6,30,0.55)'); grd.addColorStop(0.45, 'rgba(10,6,30,0)'); grd.addColorStop(0.75, 'rgba(10,6,30,0)'); grd.addColorStop(1, 'rgba(10,6,30,0.7)');
  g.fillStyle = grd; g.fillRect(0, 0, 320, 240);
  const L = A.LOGO, k = Math.min(1, t / 40);
  const lx = 160 - L.width / 2 + (1 - k) * 300 * (1 - k);
  g.drawImage(L, Math.round(lx), 40);
  // a glint runs across the logo
  const gx = ((t * 3) % 500) - 90;
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(lx + gx, 40); g.lineTo(lx + gx + 10, 40); g.lineTo(lx + gx - 6, 40 + L.height); g.lineTo(lx + gx - 16, 40 + L.height); g.fill(); g.restore();
  D.text('HIGH SPEED HOVER RACING', 160, 88, '#ffd890', { a: 'c', sh: '#0a0814' });
  if ((t >> 5) & 1) big('PRESS START', 160, 176, 2, 'white', 'c');
  const sc = this.scores('standard')[0];
  D.text('BEST RACE ' + tfmt(sc.s) + ' ' + sc.n, 160, 206, '#7ef0ff', { a: 'c', sh: '#0a0814' });
  D.text('© BITBOX 2026', 160, 224, '#a8b0e0', { a: 'c', sh: '#0a0814' });
};
G.logo = function (x, y) { const L = A.LOGO; if (L) D.g.drawImage(L, Math.round(x - L.width / 2), Math.round(y - L.height / 2)); };

/* ---------------- the pilots (attract) ---------------- */
const BIOS = {
  kai: ['ROOKIE WITH A', 'HOT RIGHT FOOT'], sera: ['COOL HEAD,', 'FASTEST LINE IN THE BAY'], doc: ['VETERAN MECHANIC,', 'BUILT LIKE HIS MACHINE'],
  pico: ['YOUNGEST PILOT,', 'CORNERS LIKE A SPARK'], apex: ['THE CHAMPION.', 'NOBODY KNOWS HIS FACE'], volt: ['LOUD, FAST,', 'NEVER BACKS DOWN'],
};
function statBars(st, x, y, col) {
  const g = D.g;
  ['SPEED', 'ACCEL', 'GRIP', 'BODY'].forEach((n, k) => {
    D.text(n, x, y + k * 11, '#c8d0f0', { sh: '#0a0814' });
    for (let j = 0; j < 5; j++) { g.fillStyle = j < st[k] ? col : '#2a2a48'; g.fillRect(x + 46 + j * 9, y + k * 11, 7, 7); }
  });
}
function turntable(sch, x, y, t, s) {
  const yi = Math.floor(t / 10) % 12, f = yi < 7 ? yi : 12 - yi;
  const sp = A.car(sch, f, 1, true), c = sp.cv; s *= A.MASTER / 34 * 1.4;
  D.g.drawImage(c, Math.round(x - c.width * s / 2), Math.round(y - c.height * 0.64 * s), c.width * s, c.height * s);
}
G.drawCast = function () {
  const S = this.S, t = S.t, g = D.g;
  flyover(t * 0.5 + 900, 0.6); dim(0.55);
  const order = ['kai', 'sera', 'doc', 'pico', 'volt', 'apex'], k = Math.min(order.length - 1, Math.floor(t / 92)), id = order[k], lt = t - k * 92;
  const sch = G.SCH_OF[id], M = G.MACH[sch];
  const e = Math.min(1, lt / 12), x0 = (1 - e) * 120;
  big('THE PILOTS', 160, 8, 2, 'gold', 'c');
  panel(18 + x0, 34, 284, 150, A.SCHEMES[sch][0]);
  g.drawImage(A.port(id), 26 + x0, 42, 80, 80);
  big(A.PILOTS[id].name, 116 + x0, 44, 3, id === 'apex' ? 'gold' : 'white');
  D.text(M.name, 118 + x0, 70, A.SCHEMES[sch][0], { sh: '#0a0814' });
  BIOS[id].forEach((l, j) => D.text(l, 118 + x0, 86 + j * 10, '#e8ecff', { sh: '#0a0814' }));
  turntable(sch, 70 + x0, 168, t, 1);
  statBars(M.st, 150 + x0, 128, A.SCHEMES[sch][0]);
  order.forEach((p, j) => { g.fillStyle = j === k ? '#ffd040' : '#3a3a58'; g.fillRect(124 + j * 12, 192, 8, 3); });
  if ((t >> 5) & 1) D.text('PRESS START', 160, 222, '#ffffff', { a: 'c', sh: '#0a0814' });
};
/* ---------------- best race times ---------------- */
G.drawScores = function () {
  const S = this.S, g = D.g, gm = S.board || 'standard';
  flyover(S.t * 0.5 + 2400, 0.6); dim(0.6);
  big('BEST RACES', 160, 10, 3, 'gold', 'c');
  D.text(gm.toUpperCase() + ' CLASS', 160, 36, '#7ef0ff', { a: 'c', sh: '#0a0814' });
  const sc = this.scores(gm);
  sc.forEach((r, k) => {
    const y = 54 + k * 16, hl = S.hl === r.n + r.s;
    if (hl) { g.fillStyle = 'rgba(255,208,64,0.25)'; g.fillRect(40, y - 3, 240, 13); }
    D.text(ord(k + 1), 52, y, k < 3 ? '#ffd040' : '#ffffff', { sh: '#0a0814' });
    D.text(r.n, 110, y, '#ffffff', { sh: '#0a0814' });
    if (r.m) { g.fillStyle = A.SCHEMES[r.m] ? A.SCHEMES[r.m][0] : '#888'; g.fillRect(150, y, 12, 7); }
    D.text(tfmt(r.s), 270, y, k < 3 ? '#ffd890' : '#c8d0f0', { a: 'r', sh: '#0a0814' });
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
    big('SELECT MODE', 160, 10, 3, 'gold', 'c');
    [['GRAND PRIX', '20 MACHINES - 3 LAPS - TOP 3'], ['TIME ATTACK', 'ALONE AGAINST YOUR BEST GHOST']].forEach(([n, d], k) => {
      const on = S.ta === k, y = 44 + k * 44;
      panel(30, y, 260, 36, on ? '#ffd040' : '#3a3a58', on ? 'rgba(40,20,60,0.8)' : 'rgba(10,8,30,0.6)');
      big(n, 44, y + 6, 2, on ? 'gold' : 'white');
      D.text(d, 44, y + 24, on ? '#ffffff' : '#8a90b0', { sh: '#0a0814' });
      if (on && (t & 16)) D.text('>', 32, y + 12, '#ffd040', { sh: false });
    });
    D.text('CLASS', 160, 140, '#7ef0ff', { a: 'c', sh: '#0a0814' });
    const cd = [['NOVICE', '#6aff8a', '3 CREDITS'], ['STANDARD', '#ffd040', '3 CREDITS'], ['MASTER', '#ff6a5a', '1 CREDIT']];
    cd.forEach(([n, c, d], k) => {
      const on = S.sel === k, x = 24 + k * 94, y = 154 + (on ? -3 : 0);
      panel(x, y, 86, 40, on ? c : '#3a3a58', on ? 'rgba(40,20,60,0.85)' : 'rgba(10,8,30,0.6)');
      D.text(n, x + 43, y + 9, on ? c : '#8a90b0', { a: 'c', sh: '#0a0814' });
      D.text(S.ta ? '-' : d, x + 43, y + 24, on ? '#ffffff' : '#6a6a90', { a: 'c', sh: '#0a0814' });
    });
    D.text('↑↓ MODE   ←→ CLASS   A OK', 160, 222, '#a8b0e0', { a: 'c', sh: '#0a0814' });
    return;
  }
  big('SELECT MACHINE', 160, 8, 3, 'gold', 'c');
  const id = G.PLAYABLE[S.msel], M = G.MACH[id], pil = M.pilot, col = A.SCHEMES[id][0];
  // the four cards along the bottom
  G.PLAYABLE.forEach((m, k) => {
    const on = k === S.msel, x = 16 + k * 74, y = 180 + (on ? -4 : 0);
    panel(x, y, 68, 44, on ? A.SCHEMES[m][0] : '#3a3a58', on ? 'rgba(40,20,60,0.85)' : 'rgba(10,8,30,0.6)');
    g.drawImage(A.port(G.MACH[m].pilot), x + 2, y + 2);
    D.text(A.PILOTS[G.MACH[m].pilot].name, x + 44, y + 8, on ? '#ffffff' : '#8a90b0', { a: 'c', sh: '#0a0814' });
    g.fillStyle = A.SCHEMES[m][0]; g.fillRect(x + 44, y + 22, 18, 4);
  });
  // the chosen machine on its turntable, its stats and its pilot
  const e = Math.min(1, t / 10);
  panel(16, 36, 288, 136, col, 'rgba(10,8,30,0.6)');
  g.save(); g.globalAlpha = 0.25 + 0.15 * Math.sin(t * 0.08); g.fillStyle = col; g.beginPath(); g.ellipse(96, 140, 70 * e, 14 * e, 0, 0, Math.PI * 2); g.fill(); g.restore();
  turntable(id, 96, 136, t * 1.4 + 30, 1.5);
  big(M.name, 236, 44, 2, 'white', 'c');
  D.text('PILOT ' + A.PILOTS[pil].name, 236, 62, col, { a: 'c', sh: '#0a0814' });
  statBars(M.st, 186, 84, col);
  BIOS[pil].forEach((l, j) => D.text(l, 236, 136 + j * 10, '#c8d0f0', { a: 'c', sh: '#0a0814' }));
  const rel = this.mem().rel;
  // what the others think of you (the rivals' memory)
  const others = G.RIVALS.filter(p => p !== pil);
  others.forEach((p, k) => { const r = rel[p] || 0; g.drawImage(A.port(p, r <= -2 ? 'mad' : r >= 2 ? 'warm' : ''), 22 + k * 22, 40, 18, 18); });
  D.text('←→ MACHINE   A GO   B BACK', 160, 230, '#a8b0e0', { a: 'c', sh: '#0a0814' });
};

/* ---------------- results ---------------- */
G.drawResults = function () {
  const S = this.S, g = D.g, P = S.cars[S.pi], t = S.t;
  flyover(t * 0.4 + 3300, 0.4); dim(0.62);
  if (S.ta) {
    big('TIME ATTACK', 160, 12, 3, 'gold', 'c');
    if (S.lost) big(S.why || 'RETIRED', 160, 60, 3, 'red', 'c');
    else { big(tfmt(P.fin), 160, 56, 4, S.newBest ? 'gold' : 'white', 'c'); if (S.newBest && (t & 16)) big('NEW RECORD!', 160, 100, 2, 'cyan', 'c'); }
    P.lapT.forEach((l, k) => D.text('LAP ' + (k + 1) + '  ' + tfmt(l), 160, 130 + k * 12, '#ffffff', { a: 'c', sh: '#0a0814' }));
  } else {
    big(S.lost ? (S.why || 'RETIRED') : S.cleared ? ord(P.rank) + ' PLACE!' : ord(P.rank) + ' PLACE', 160, 8, 3, S.cleared ? 'gold' : 'red', 'c');
    // the top ten as they crossed (and where the player is, if lower)
    const order = S.cars.slice().sort((a, b) => a.rank - b.rank);
    const rows = order.slice(0, 10); if (P.rank > 10) rows[9] = P;
    rows.forEach((c, k) => {
      const y = 36 + k * 13, me = c === P, show = t > k * 6;
      if (!show) return;
      if (me) { g.fillStyle = 'rgba(255,208,64,0.28)'; g.fillRect(14, y - 3, 180, 12); }
      D.text(ord(c.rank), 18, y, c.rank <= 3 ? '#ffd040' : '#c8d0f0', { sh: '#0a0814' });
      g.fillStyle = A.SCHEMES[c.sch][0]; g.fillRect(56, y, 10, 7);
      D.text(me ? 'YOU' : c.pilot ? A.PILOTS[c.pilot].name.replace('THE ', '').replace('MAX ', '') : 'NO.' + (c.id + 1), 72, y, me ? '#ffffff' : c.pilot ? '#ffd890' : '#a8b0e0', { sh: '#0a0814' });
      D.text(c.fin ? tfmt(c.fin) : c.gone ? 'DOWN' : '--', 190, y, '#c8d0f0', { a: 'r', sh: '#0a0814' });
    });
    // what the rivals will remember
    const rel = S.rel, r0 = S.rel0 || {};
    D.text('RIVALS', 254, 36, '#7ef0ff', { a: 'c', sh: '#0a0814' });
    G.RIVALS.filter(p => S.cars.some(c => c.pilot === p && c !== P)).forEach((p, k) => {
      const y = 48 + k * 24, r = rel[p] || 0, d = r - (r0[p] || 0);
      g.drawImage(A.port(p, r <= -2 ? 'mad' : r >= 2 ? 'warm' : ''), 208, y, 20, 20);
      D.text(A.PILOTS[p].name.replace('THE ', '').replace('MAX ', ''), 232, y + 2, '#ffffff', { sh: '#0a0814' });
      const mood = r <= -2 ? 'ANGRY' : r >= 2 ? 'FRIEND' : r < 0 ? 'WARY' : r > 0 ? 'OK' : '-';
      D.text(mood + (d > 0 ? ' ↑' : d < 0 ? ' ↓' : ''), 232, y + 12, r <= -2 ? '#ff6a5a' : r >= 2 ? '#6aff8a' : '#a8b0e0', { sh: '#0a0814' });
    });
    P.lapT.forEach((l, k) => D.text('LAP' + (k + 1) + ' ' + tfmt(l), 18 + (k % 2) * 100, 172 + (k >> 1) * 11, '#ffffff', { sh: '#0a0814' }));
    if (P.fin) D.text('TOTAL ' + tfmt(P.fin), 118, 183, '#ffd040', { sh: '#0a0814' });
  }
  if (t > 60 && (t & 16)) D.text('PRESS A', 160, 224, '#ffffff', { a: 'c', sh: '#0a0814' });
};
G.drawContinue = function () {
  const S = this.S, n = Math.max(0, 9 - Math.floor(S.t / 60));
  flyover(S.t * 0.2 + 500, 0.2); dim(0.7);
  big('CONTINUE?', 160, 50, 3, 'gold', 'c');
  big(String(n), 160, 86, 6, n < 4 ? 'red' : 'white', 'c');
  [['YES - RACE AGAIN', 0], ['NO', 1]].forEach(([tx, k]) => D.text((S.cs === k ? '> ' : '  ') + tx, 110, 160 + k * 16, S.cs === k ? '#ffd040' : '#a8b0e0', { sh: '#0a0814' }));
  D.text('CREDITS ' + S.cont, 160, 214, '#7ef0ff', { a: 'c', sh: '#0a0814' });
};
G.drawOver = function () {
  const S = this.S;
  flyover(S.t * 0.15 + 700, 0.15); dim(0.75);
  big('GAME OVER', 160, 100, 4, 'red', 'c');
};
G.drawEntry = function () {
  const S = this.S, g = D.g;
  flyover(S.t * 0.4 + 1200, 0.4); dim(0.6);
  big('NEW RECORD', 160, 30, 3, 'gold', 'c');
  big(tfmt(S.total), 160, 64, 3, 'white', 'c');
  D.text('ENTER YOUR NAME', 160, 104, '#7ef0ff', { a: 'c', sh: '#0a0814' });
  S.name.forEach((ch, k) => { const on = k === S.ni; big(ch, 132 + k * 28, 124, 4, on ? 'gold' : 'white', 'c'); if (on && (S.t & 16)) { g.fillStyle = '#ffd040'; g.fillRect(122 + k * 28, 158, 20, 2); } });
  D.text('↑↓ LETTER   A NEXT   B BACK', 160, 200, '#a8b0e0', { a: 'c', sh: '#0a0814' });
};
G.snapshot = function () { return JSON.parse(JSON.stringify(this.S)); };
G.restore = function (S) { this.S = S; if (S.mode !== 'race') { S.mode = 'race'; } S.t = 0; };
G.canSave = function () { const S = this.S; return !!S && S.mode === 'race' && !S.demo; };
G.playing = function () { const m = this.S && this.S.mode; return !!m && !['title', 'demo', 'cast', 'scores'].includes(m); };
})();
