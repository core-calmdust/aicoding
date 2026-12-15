/* BLOOMLINE (arcade/zenith) — what is drawn over the 3D: the racing HUD and every menu (claude/zenith-spec.md §6).
   COMET OUTBURST+'s thin interface carried on: Jura, hairlines, slanted panels; mint with blossom and gold accents.
   Everything is laid out on a 1600×900 page and scaled to the canvas. */
import { K } from 'zen/track';
import { LAPS, KMH, MACH, PLAYABLE, PILOT_NAME, SCH_OF } from 'zen/sim';
import { SCHEMES } from 'zen/cars';
import { T } from 'zen/i18n';

export const VW = 1600, VH = 900;
const CY = '#8ff4d0', MG = '#ffa3b8', VI = '#b49cff', WH = '#f6fff0', GO = '#ffd27a', RD = '#ff5a4a';
const F = (w, s) => `${w} ${s}px Jura, 'M PLUS 1', sans-serif`;
// Japanese lines are set in M PLUS 1 throughout (its Latin, digits and arrows are the size of the kana; Jura's would look small beside them)
const JP = /[\u3040-\u30ff\u3400-\u9fff\uff00-\uffef]/;
const FJ = (w, s) => `${Math.min(700, w)} ${s * 0.92}px 'M PLUS 1', Jura, sans-serif`;
const fmt = f => { if (!f && f !== 0) return '--:--.---'; const ms = Math.round(f * 1000 / 60), m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, x = ms % 1000; return `${m}:${String(s).padStart(2, '0')}.${String(x).padStart(3, '0')}`; };
export { fmt };
const ORD = n => n + (n % 10 === 1 && n % 100 !== 11 ? 'ST' : n % 10 === 2 && n % 100 !== 12 ? 'ND' : n % 10 === 3 && n % 100 !== 13 ? 'RD' : 'TH');

function txt(g, s, x, y, o) {
  o = o || {};
  g.font = JP.test(s) ? FJ(o.w || 500, o.s || 24) : F(o.w || 500, o.s || 24); g.textAlign = o.a || 'left'; g.textBaseline = o.b || 'alphabetic';
  if (o.sp != null) g.letterSpacing = o.sp + 'px'; else g.letterSpacing = '0px';
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = o.gb || 14; }
  g.fillStyle = o.c || WH; g.globalAlpha = o.al == null ? 1 : o.al;
  g.fillText(s, x, y);
  g.shadowBlur = 0; g.globalAlpha = 1; g.letterSpacing = '0px';
}
// a slanted panel: dark glass, a hairline frame, a bright corner tick
function panel(g, x, y, w, h, o) {
  o = o || {}; const sk = o.sk == null ? 14 : o.sk;
  g.beginPath(); g.moveTo(x + sk, y); g.lineTo(x + w, y); g.lineTo(x + w - sk, y + h); g.lineTo(x, y + h); g.closePath();
  g.fillStyle = o.fill || 'rgba(8,2,26,0.55)'; g.fill();
  g.strokeStyle = o.line || 'rgba(143,244,208,0.55)'; g.lineWidth = o.lw || 1.2; g.stroke();
  if (o.tick !== false) { g.strokeStyle = o.tc || CY; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + sk, y); g.lineTo(x + sk + 26, y); g.stroke(); }
}
function bar(g, x, y, w, h, k, col) { g.fillStyle = 'rgba(143,244,208,0.12)'; g.fillRect(x, y, w, h); g.fillStyle = col || CY; g.fillRect(x, y, w * Math.max(0, Math.min(1, k)), h); }

/* ---------------- the race HUD ---------------- */
export function drawHUD(g, race, tk, o) {
  const S = race.S, P = race.P, t = o.t;
  const pre = S.mode === 'intro' || S.mode === 'count';
  // ---- top left: position and lap
  if (!S.ta) {
    panel(g, 34, 28, 250, 112);
    txt(g, 'POS', 62, 58, { s: 16, w: 600, c: CY, sp: 4 });
    txt(g, P.rank ? String(P.rank) : '-', 62, 126, { s: 74, w: 300, glow: CY, gb: 18 });
    txt(g, '/ ' + S.cars.length, 62 + g.measureText(String(P.rank || '-')).width * 0 + (P.rank >= 10 ? 92 : 52), 126, { s: 26, w: 400, c: 'rgba(234,252,255,0.7)' });
    txt(g, 'LAP', 190, 58, { s: 16, w: 600, c: CY, sp: 4 });
    txt(g, `${Math.max(1, P.lap)}/${LAPS}`, 190, 104, { s: 40, w: 400 });
  } else {
    panel(g, 34, 28, 250, 112);
    txt(g, 'TIME ATTACK', 62, 58, { s: 16, w: 600, c: CY, sp: 4 });
    txt(g, 'LAP', 62, 104, { s: 18, w: 600, c: CY, sp: 4 });
    txt(g, `${Math.max(1, P.lap)}/${LAPS}`, 120, 106, { s: 40, w: 400 });
  }
  // ---- top centre: the clock; top right: laps
  const tm = P.fin || S.time;
  txt(g, fmt(tm), VW / 2, 74, { s: 40, w: 400, a: 'center', glow: VI, sp: 2 });
  txt(g, 'TIME', VW / 2, 34, { s: 14, w: 600, c: CY, a: 'center', sp: 6 });
  panel(g, VW - 300, 28, 266, 40 + LAPS * 30, { tc: MG });
  txt(g, 'LAPS', VW - 270, 56, { s: 14, w: 600, c: CY, sp: 5 });
  for (let k = 0; k < LAPS; k++) {
    const v = P.lapT[k], cur = k === P.lapT.length && !P.fin;
    txt(g, String(k + 1), VW - 270, 92 + k * 30, { s: 18, w: 500, c: 'rgba(234,252,255,0.5)' });
    txt(g, v ? fmt(v) : cur ? fmt(S.time - (P.lapAt || 0)) : '-:--.---', VW - 60, 92 + k * 30, { s: 22, w: cur ? 600 : 400, a: 'right', c: cur ? WH : 'rgba(234,252,255,0.75)' });
  }
  // ---- bottom right: speed and the load
  const kmh = Math.round(P.v * KMH);
  panel(g, VW - 360, VH - 150, 326, 116, { tc: P.burn ? MG : CY });
  txt(g, String(kmh), VW - 120, VH - 64, { s: 82, w: 300, a: 'right', glow: P.burn ? MG : CY, gb: 20 });
  txt(g, 'km/h', VW - 64, VH - 64, { s: 20, w: 500, a: 'right', c: CY });
  const gl = P.air ? 0 : P.load;
  txt(g, P.air ? 'AIR' : 'G ' + gl.toFixed(1), VW - 330, VH - 112, { s: 15, w: 600, c: P.air ? GO : CY, sp: 3 });
  bar(g, VW - 260, VH - 120, 190, 5, gl / 2.6, gl > 1.3 ? '#7ef0a0' : gl < 0.5 ? GO : CY);
  // ---- bottom centre: the SHIELD (the fuel)
  shieldBar(g, P, S, t);
  // ---- bottom left: the map
  minimap(g, race, tk, 40, VH - 236, 200, t);
  // ---- messages in the middle
  let my = 300;
  for (const m of S.msgs) {
    const k = Math.min(1, m.t / 6), out = Math.max(0, (m.t - m.len + 15) / 15);
    txt(g, m.txt, VW / 2, my, { s: 54 * (1.2 - 0.2 * k), w: 400, a: 'center', c: m.c, glow: m.c, gb: 24, sp: 10, al: (1 - out) * k });
    my += 64;
  }
  if (S.lapFlash > 80 && P.lapT.length) {
    const last = P.lapT[P.lapT.length - 1];
    txt(g, 'LAP ' + P.lapT.length + '  ' + fmt(last), VW / 2, 250, { s: 24, w: 500, a: 'center', c: CY, sp: 3 });
  }
  // ---- countdown
  if (S.mode === 'count') countLights(g, S.t);
  if (S.mode === 'race' && S.t < 40) txt(g, 'GO', VW / 2, 420, { s: 140, w: 300, a: 'center', glow: '#7ef0a0', gb: 40, c: '#eafff0', al: 1 - S.t / 40, sp: 20 });
  if (S.mode === 'intro') { txt(g, tk.name, VW / 2, 360, { s: 56, w: 300, a: 'center', glow: MG, sp: 18, al: Math.min(1, S.t / 30) }); txt(g, S.ta ? 'TIME ATTACK' : T().clsN[S.gm] + ' CLASS', VW / 2, 410, { s: 22, w: 500, a: 'center', c: CY, sp: 8, al: Math.min(1, S.t / 30) }); }
  // ---- the rival talking
  if (o.talk) talkBox(g, o.talk);
  // ---- first races: the hint
  if (o.hint && (S.mode === 'race' && S.time < 600 || pre)) {
    txt(g, o.touch ? T().touchHint : T().hint1, VW / 2, 190, { s: 22, w: 500, a: 'center', c: 'rgba(234,252,255,0.85)' });
    txt(g, T().hint2, VW / 2, 222, { s: 20, w: 500, a: 'center', c: CY });
  }
  // ---- finish / retire
  if (S.mode === 'finish') {
    const k = Math.min(1, (S.t2 || 0) / 20);
    if (S.lost) txt(g, S.why || 'RETIRED', VW / 2, 420, { s: 92, w: 300, a: 'center', glow: RD, gb: 30, c: '#ffe0e4', sp: 14, al: k });
    else { txt(g, 'FINISH', VW / 2, 400, { s: 110, w: 300, a: 'center', glow: CY, gb: 30, sp: 24, al: k }); if (!S.ta) txt(g, ORD(P.rank), VW / 2, 480, { s: 52, w: 400, a: 'center', glow: P.rank <= 3 ? GO : VI, sp: 8, al: k }); }
  }
  if (o.demo) txt(g, 'DEMO', VW / 2, VH - 40, { s: 22, w: 600, a: 'center', c: CY, sp: 12, al: 0.6 + 0.4 * Math.sin(t * 0.08) });
}
function shieldBar(g, P, S, t) {
  const x = 520, y = VH - 104, w = 560, h = 26, n = 40, sh = Math.max(0, P.sh), k = sh / 100;
  panel(g, x - 40, y - 46, w + 80, 96, { tc: k < 0.25 ? RD : P.burn ? MG : CY, line: k < 0.25 ? 'rgba(255,58,74,0.6)' : undefined });
  // the label: what the shield is doing now
  let lab = 'SHIELD', lc = CY;
  if (P.chgK === 'bloom') { lab = 'GROWTH'; lc = '#9dff8a'; } else if (P.chgK === 'wild') { lab = 'WILD'; lc = '#d8ffa0'; } else if (P.chgK === 'load') { lab = 'CHARGE'; lc = '#7ef0a0'; } else if (P.chgK === 'pit') { lab = 'PIT'; lc = MG; }
  else if (P.burn) { lab = k < 0.3 ? 'REDLINE' : 'BURN'; lc = k < 0.3 ? RD : MG; }
  else if (sh <= 0) { lab = 'NO SHIELD'; lc = RD; }
  const blink = (lab === 'NO SHIELD' || lab === 'REDLINE') ? 0.55 + 0.45 * Math.sin(t * 0.4) : 1;
  txt(g, lab, x, y - 14, { s: 18, w: 600, c: lc, sp: 5, al: blink, glow: lc, gb: 10 });
  txt(g, Math.ceil(sh) + '%', x + w, y - 14, { s: 22, w: 500, a: 'right', c: k < 0.25 ? '#ffb0b8' : WH });
  if (P.gripMsg > 0) txt(g, 'GRIP UP', x + w / 2, y - 14, { s: 15, w: 600, a: 'center', c: '#7ef0a0', sp: 4 });
  else if (P.gripMsg < 0) txt(g, 'LIGHT', x + w / 2, y - 14, { s: 15, w: 600, a: 'center', c: GO, sp: 4 });
  const cw = w / n;
  for (let i = 0; i < n; i++) {
    const on = (i + 1) / n <= k + 1e-6, part = !on && i / n < k;
    const q = i / (n - 1);
    // cyan → violet → magenta → (low) red
    let col = q < 0.5 ? mixc([143, 244, 208], [138, 77, 255], q * 2) : mixc([138, 77, 255], [255, 42, 158], (q - 0.5) * 2);
    if (k < 0.25) col = [255, 58, 74];
    const xx = x + i * cw, sk = 8;
    g.beginPath(); g.moveTo(xx + sk, y); g.lineTo(xx + cw - 2 + sk, y); g.lineTo(xx + cw - 2, y + h); g.lineTo(xx, y + h); g.closePath();
    if (on || part) { g.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${part ? 0.45 : P.burn ? 0.75 + 0.25 * Math.sin(t * 0.6 + i * 0.4) : 0.95})`; g.shadowColor = `rgb(${col})`; g.shadowBlur = 10; g.fill(); g.shadowBlur = 0; }
    else { g.strokeStyle = 'rgba(143,244,208,0.18)'; g.lineWidth = 1; g.stroke(); }
  }
  // the refill flows in as a bright edge
  if (P.chg > 0) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(x + w * k - 2, y - 3, 3, h + 6); }
  txt(g, 'BOOST', x, y + h + 22, { s: 13, w: 600, c: 'rgba(234,252,255,0.45)', sp: 4 });
  txt(g, 'BURNS SHIELD', x + w, y + h + 22, { s: 13, w: 600, a: 'right', c: 'rgba(234,252,255,0.35)', sp: 3 });
}
const mixc = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
let mapCache = null;
function minimap(g, race, tk, x, y, size, t) {
  if (!mapCache || mapCache.tk !== tk) {
    const [x0, x1, z0, z1] = tk.box, sc = size / Math.max(x1 - x0, z1 - z0), ox = (size - (x1 - x0) * sc) / 2, oz = (size - (z1 - z0) * sc) / 2;
    mapCache = { tk, f: (i, zz) => [x + ox + (tk.WX[i] - x0) * sc, y + size - oz - (tk.WZ[i] - z0) * sc] };
  }
  const f = mapCache.f;
  panel(g, x - 10, y - 14, size + 36, size + 28, { sk: 10, tc: VI });
  g.lineJoin = 'round';
  for (const [w, c] of [[6, 'rgba(138,77,255,0.25)'], [1.6, 'rgba(143,244,208,0.85)']]) {
    g.beginPath(); for (let i = 0; i <= tk.N; i += 8) { const [px, py] = f(i % tk.N); i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath();
    g.strokeStyle = c; g.lineWidth = w; g.stroke();
  }
  // the tube in magenta
  for (const [a, b] of tk.tubes) { g.beginPath(); for (let i = a; i <= b; i += 4) { const [px, py] = f(i % tk.N); i === a ? g.moveTo(px, py) : g.lineTo(px, py); } g.strokeStyle = MG; g.lineWidth = 2.4; g.stroke(); }
  const S = race.S, P = race.P;
  for (const c of S.cars) {
    if (c.gone) continue; const i = ((Math.floor(c.z) % tk.N) + tk.N) % tk.N, [px, py] = f(i);
    const me = c === P;
    g.fillStyle = me ? '#ffffff' : c.pilot ? SCHEMES[c.sch][4] : 'rgba(234,252,255,0.55)';
    g.beginPath(); g.arc(px, py, me ? 5.5 : c.pilot ? 3.6 : 2.4, 0, Math.PI * 2); g.fill();
    if (me) { g.strokeStyle = CY; g.lineWidth = 1.5; g.beginPath(); g.arc(px, py, 9 + Math.sin(t * 0.2) * 2, 0, Math.PI * 2); g.stroke(); }
  }
}
function countLights(g, t) {
  const n = t < 50 ? 1 : t < 100 ? 2 : t < 150 ? 3 : 4, cx = VW / 2, y = 330;
  for (let k = 0; k < 3; k++) {
    const on = k < n && n < 4, col = n >= 4 ? '#7ef0a0' : RD;
    g.beginPath(); g.arc(cx + (k - 1) * 90, y, 30, 0, Math.PI * 2);
    g.fillStyle = on || n >= 4 ? col : 'rgba(255,255,255,0.06)'; if (on || n >= 4) { g.shadowColor = col; g.shadowBlur = 40; } g.fill(); g.shadowBlur = 0;
    g.strokeStyle = 'rgba(234,252,255,0.5)'; g.lineWidth = 1.5; g.stroke();
  }
  const num = 3 - Math.floor(t / 50);
  if (num >= 1) txt(g, String(num), cx, y + 140, { s: 96, w: 300, a: 'center', glow: RD, gb: 26, al: 1 - (t % 50) / 60 });
}
function talkBox(g, tk) {
  const k = Math.min(1, tk.t / 10) * Math.min(1, (170 - tk.t) / 12);
  if (k <= 0) return;
  const col = SCHEMES[SCH_OF[tk.who]][4], x = 34, y = 190;
  g.globalAlpha = k;
  panel(g, x, y, 420, 92, { tc: col, line: col + '88' });
  // the pilot's emblem: a diamond in the machine's colour
  g.save(); g.translate(x + 50, y + 46); g.rotate(Math.PI / 4); g.strokeStyle = col; g.lineWidth = 2; g.shadowColor = col; g.shadowBlur = 12; g.strokeRect(-18, -18, 36, 36); g.restore();
  txt(g, (PILOT_NAME[tk.who] || '').charAt(0), x + 50, y + 56, { s: 26, w: 600, a: 'center', c: col });
  txt(g, PILOT_NAME[tk.who] + (tk.mood === 'mad' ? '  ▲' : tk.mood === 'warm' ? '  ♥' : ''), x + 96, y + 36, { s: 16, w: 700, c: col, sp: 4 });
  txt(g, tk.line, x + 96, y + 70, { s: 24, w: 500 });
  g.globalAlpha = 1;
}

/* ---------------- menus ---------------- */
// a menu list: items [{id, label, desc}], sel; returns the hit boxes (for taps / clicks)
export function menuList(g, items, sel, x, y, o) {
  o = o || {}; const boxes = [], w = o.w || 520, h = o.h || 64, gap = o.gap || 14;
  items.forEach((it, k) => {
    const yy = y + k * (h + gap), on = k === sel;
    panel(g, x, yy, w, h, { fill: on ? 'rgba(143,244,208,0.16)' : 'rgba(8,2,26,0.5)', line: on ? 'rgba(143,244,208,0.95)' : 'rgba(143,244,208,0.3)', tc: on ? MG : CY, lw: on ? 1.6 : 1 });
    txt(g, it.label, x + 40, yy + h / 2 + 10, { s: o.s || 28, w: on ? 600 : 400, sp: 5, glow: on ? CY : null, c: on ? WH : 'rgba(234,252,255,0.75)' });
    if (it.right) txt(g, it.right, x + w - 40, yy + h / 2 + 9, { s: 22, w: 500, a: 'right', c: on ? CY : 'rgba(143,244,208,0.6)' });
    boxes.push({ x, y: yy, w, h, k });
  });
  if (items[sel] && items[sel].desc) txt(g, items[sel].desc, x + 10, y + items.length * (h + gap) + 30, { s: 22, w: 500, c: 'rgba(234,252,255,0.8)' });
  return boxes;
}
export function logo(g, x, y, s, t) {
  // BLOOMLINE: wide thin letters, white into leaf green into the dusk's gold, a mint hairline under it, a warm glow
  g.save();
  g.font = F(300, 124 * s); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.letterSpacing = (30 * s) + 'px';
  const gr = g.createLinearGradient(0, y - 110 * s, 0, y + 10 * s); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.48, '#e8ffe0'); gr.addColorStop(0.5, '#9ae07a'); gr.addColorStop(1, '#ffc890');
  g.shadowColor = 'rgba(255,170,120,0.9)'; g.shadowBlur = 40 * s; g.fillStyle = gr; g.fillText('BLOOMLINE', x + 15 * s, y);
  g.shadowBlur = 0; g.lineWidth = 1.2; g.strokeStyle = 'rgba(246,255,240,0.6)'; g.strokeText('BLOOMLINE', x + 15 * s, y);
  g.restore(); g.letterSpacing = '0px';
  const sweep = (t * 6) % 900;
  g.strokeStyle = CY; g.lineWidth = 1.5; g.shadowColor = CY; g.shadowBlur = 14;
  g.beginPath(); g.moveTo(x - 440 * s, y + 30 * s); g.lineTo(x + 440 * s, y + 30 * s); g.stroke(); g.shadowBlur = 0;
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(x - 440 * s + sweep * s - 40, y + 29 * s, 80, 3);
  txt(g, T().sub, x, y + 72 * s, { s: 26 * s, w: 500, a: 'center', c: CY, sp: (JP.test(T().sub) ? 8 : 14) * s });
}
export function statBars(g, st, x, y) {
  const L = T().st;
  st.forEach((v, k) => {
    txt(g, L[k], x, y + k * 40, { s: 16, w: 600, c: CY, sp: 4 });
    for (let i = 0; i < 5; i++) { g.fillStyle = i < v ? (i >= 4 ? MG : CY) : 'rgba(143,244,208,0.15)'; g.beginPath(); g.moveTo(x + 130 + i * 44 + 8, y + k * 40 - 18); g.lineTo(x + 130 + i * 44 + 40, y + k * 40 - 18); g.lineTo(x + 130 + i * 44 + 32, y + k * 40 - 2); g.lineTo(x + 130 + i * 44, y + k * 40 - 2); g.closePath(); g.fill(); }
  });
}
export { txt, panel, CY, MG, VI, WH, GO, RD, ORD };
