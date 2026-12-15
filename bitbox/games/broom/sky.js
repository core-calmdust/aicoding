/* BROOM EXPRESS — the night sky round each district (claude/bitbox-broom-spec.md §4.1).
   A 360° panorama, 2388 × 700 dots with the horizon at 470, painted once when a district starts: the dithered sky, the
   milky way, stars, the moon, banks of cloud lit by it, far mountains, then the town in three rows (far and hazy, the
   middle with roofs, spires, chimneys and lit windows, a dark near row), and each district's landmarks — the harbour's
   ships, cranes and the island lighthouse; the market's domes, lantern strings and the big wheel; the clockwork city's
   clock tower and cathedral; the snowy hills' ranges, forests and a village under the aurora; the castle on its crag.
   What moves is laid per frame by render.js from live(): the lighthouse beam, sky lanterns rising, fireworks over the
   castle, a shooting star now and then. Everything wraps round: the panorama's two ends meet. */
(function () {
'use strict';
const A = window.BroomArt, { BP, rndOf } = A;
const PW = 2388, PH = 700, PHOR = 470;
const hx = h => A.hex(BP[h] || h);
const mixc = (a, b, t) => { const p = hx(a), q = hx(b); return `rgb(${(p[0] + (q[0] - p[0]) * t) | 0},${(p[1] + (q[1] - p[1]) * t) | 0},${(p[2] + (q[2] - p[2]) * t) | 0})`; };
const rgba = (h, a) => { const p = hx(h); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; };

// draw fn at x and, where it would cross an end of the panorama, again on the other side
function wrap(x, w, fn) { fn(x); if (x + w > PW) fn(x - PW); if (x < 0) fn(x + PW); }
// a periodic ridge line: integer cycles so it closes round the panorama
function ridge(seed, amps) { return x => { let v = 0; amps.forEach(([n, a], k) => { v += a * Math.sin(x / PW * Math.PI * 2 * n + seed * (k + 1) * 1.7); }); return v; }; }
function fillRidge(g, base, fn, col) { g.fillStyle = col; g.beginPath(); g.moveTo(0, PH); for (let x = 0; x <= PW; x += 4) g.lineTo(x, base - fn(x)); g.lineTo(PW, PH); g.closePath(); g.fill(); }

/* ---- windows: a grid on a wall, lit by floors with a few dark, a few cooler, now and then a figure's shadow ---- */
function windows(g, rnd, x, y, w, h, o) {
  const ww = o.ww, wh = o.wh, gx = o.gx, gy = o.gy, lit = o.lit;
  const nx = Math.max(1, Math.floor((w - 2) / gx)), ny = Math.max(1, Math.floor((h - 3) / gy));
  const x0 = x + Math.round((w - nx * gx + (gx - ww)) / 2);
  for (let r = 0; r < ny; r++) {
    const floorLit = rnd() < lit;
    for (let c = 0; c < nx; c++) {
      const on = floorLit ? rnd() < 0.8 : rnd() < 0.12;
      const wx = x0 + c * gx, wy = y + 3 + r * gy;
      if (!on) { if (o.dark) { g.fillStyle = o.dark; g.fillRect(wx, wy, ww, wh); } continue; }
      const q = rnd();
      g.fillStyle = q < 0.12 ? o.c3 : q < 0.7 ? o.c2 : o.c1; g.fillRect(wx, wy, ww, wh);
      if (wh >= 3 && ww >= 2 && rnd() < 0.3) { g.fillStyle = o.c1; g.fillRect(wx, wy + wh - 1, ww, 1); }   // the sill's shadow
    }
  }
}

/* ---- one town building in silhouette, standing on base at x ---- */
function building(g, rnd, x, base, w, h, L) {
  const col = L.col, top = base - h;
  g.fillStyle = col; g.fillRect(x, top, w, h + 2);
  const style = L.styles[(rnd() * L.styles.length) | 0];
  let roofTop = top;
  g.beginPath();
  if (style === 'gable') { const rh = w * (0.45 + rnd() * 0.25); g.moveTo(x - 1, top); g.lineTo(x + w / 2, top - rh); g.lineTo(x + w + 1, top); roofTop = top - rh; }
  else if (style === 'step') { const n = 3 + (w > 22 ? 1 : 0), sw = w / (n * 2 - 1), sh = 4 + w * 0.08; for (let k = 0; k < n; k++) g.rect(x + k * sw, top - (k + 1) * sh, w - k * sw * 2, sh + 0.5); roofTop = top - n * sh; }
  else if (style === 'hip') { const rh = 6 + w * 0.2; g.moveTo(x - 1, top); g.lineTo(x + 4, top - rh); g.lineTo(x + w - 4, top - rh); g.lineTo(x + w + 1, top); roofTop = top - rh; }
  else if (style === 'dome') { const r = w / 2; g.moveTo(x, top); g.quadraticCurveTo(x, top - r * 1.25, x + r, top - r * 1.5); g.quadraticCurveTo(x + w, top - r * 1.25, x + w, top); roofTop = top - r * 1.5; g.rect(x + r - 0.5, roofTop - 7, 1.5, 7); }
  else if (style === 'spire') { const sw2 = Math.min(w, 12); g.rect(x + w / 2 - sw2 / 2, top - 22, sw2, 22); g.moveTo(x + w / 2 - sw2 / 2 - 2, top - 22); g.lineTo(x + w / 2, top - 22 - sw2 * 3.2); g.lineTo(x + w / 2 + sw2 / 2 + 2, top - 22); roofTop = top - 22 - sw2 * 3.2; }
  else if (style === 'mansard') { g.moveTo(x - 1, top); g.lineTo(x + 2, top - 8); g.lineTo(x + w - 2, top - 8); g.lineTo(x + w + 1, top); roofTop = top - 8; }
  else roofTop = top;   // flat
  g.closePath(); g.fill();
  // chimneys and their smoke
  if ((style === 'gable' || style === 'hip' || style === 'mansard' || style === 'flat') && rnd() < L.chim) {
    const cx = x + 3 + rnd() * (w - 8), ch = 6 + rnd() * 6, ctop = (style === 'flat' ? top : top - 4) - ch;
    g.fillStyle = col; g.fillRect(cx, ctop, 3, ch + 4);
    if (L.smoke && rnd() < 0.5) { for (let k = 0; k < 6; k++) { g.fillStyle = rgba(L.smoke, 0.22 - k * 0.03); g.beginPath(); g.ellipse(cx + 1.5 + k * k * 0.9, ctop - 3 - k * 5, 2 + k * 1.2, 1.6 + k * 0.8, 0, 0, Math.PI * 2); g.fill(); } }
  }
  // a weathervane or a flag on the tallest
  if (style === 'spire' && rnd() < 0.7) { g.fillStyle = col; g.fillRect(x + w / 2, roofTop - 6, 1, 6); g.fillRect(x + w / 2 - 2, roofTop - 4, 5, 1); }
  // its windows
  if (L.win) {
    windows(g, rnd, x + 1, top, w - 2, h - 2, L.win);
    if (style === 'dome' || style === 'spire') { g.fillStyle = rnd() < 0.6 ? L.win.c2 : L.win.c1; g.fillRect(x + w / 2 - 1, roofTop + (top - roofTop) * 0.55, 2, 3); }
    if (style === 'gable' && rnd() < 0.5) { g.fillStyle = L.win.c2; g.fillRect(x + w / 2 - 1, top - 5, 2, 2); }
  }
  return roofTop;
}
// a row of the town from x0 to x1 on the base line (skipping the clear spans)
function townRow(g, rnd, base, x0, x1, L, clear) {
  for (let x = x0; x < x1;) {
    const w = L.w0 + rnd() * L.w1, h = L.h0 + rnd() * L.h1 * (0.4 + 0.6 * Math.abs(Math.sin(x / 300 + L.ph)));
    if (x + w > x1) break;
    if (clear && clear.some(([a, b]) => x + w > a && x < b)) { x += 6; continue; }
    building(g, rnd, x, base, w, h, L);
    x += w + (rnd() < L.gapP ? L.gap0 + rnd() * L.gap1 : rnd() * 2);
  }
}

/* ---- pines in silhouette (forests on the hills) ---- */
function pine(g, x, y, h, col, snow) {
  g.fillStyle = col; g.beginPath();
  for (let k = 0; k < 3; k++) { const t = k / 3, yy = y - h + t * h * 0.62, ww = h * (0.16 + t * 0.16); g.moveTo(x, yy); g.lineTo(x - ww, yy + h * 0.42); g.lineTo(x + ww, yy + h * 0.42); }
  g.fill(); g.fillRect(x - 0.5, y - h * 0.12, 1.5, h * 0.14);
  if (snow) { g.fillStyle = snow; for (let k = 0; k < 3; k++) { const t = k / 3, yy = y - h + t * h * 0.62, ww = h * (0.16 + t * 0.16); g.beginPath(); g.moveTo(x, yy); g.lineTo(x - ww * 0.7, yy + h * 0.3); g.lineTo(x + ww * 0.1, yy + h * 0.22); g.fill(); } }
}

/* ---- clouds: a bank of puffs, dark underneath, lit on top towards the moon ---- */
function cloudBank(g, rnd, x, y, w, sk, moonX) {
  // puffs in rows: the widest at the bottom, a heap rising in the middle (a cumulus), each lit from the moon's side
  const puffs = [], rows = 2 + ((w / 110) | 0);
  for (let r = 0; r < rows; r++) {
    const rw = w * (1 - r / (rows + 0.6)), n = Math.max(3, (rw / 24) | 0);
    for (let k = 0; k < n; k++) { const t = n === 1 ? 0.5 : k / (n - 1), px = x + (w - rw) / 2 + t * rw + (rnd() - 0.5) * 8, rad = (11 + rnd() * 10) * (0.7 + Math.sin(t * Math.PI) * 0.5) * (1 - r * 0.1); puffs.push([px, y - r * 13 - Math.sin(t * Math.PI) * 6 * r, rad]); }
  }
  const lx = Math.sign(moonX - (x + w / 2)) || -1;
  // one body: the shade under it, the moonlit rim (the puffs moved towards the moon), then the body over both
  const all = (dx, dy, k, col) => { g.fillStyle = col; g.beginPath(); for (const [px, py, r] of puffs) { g.moveTo(px + dx + r * k, py + dy); g.ellipse(px + dx, py + dy, r * k, r * 0.7 * k, 0, 0, Math.PI * 2); } g.fill(); };
  wrap(x - 30, w + 60, ox => {
    const d = ox - (x - 30);
    all(d - lx * 2, 4, 1.02, sk.under);
    all(d + lx * 2, -3, 0.98, sk.lit);
    all(d - lx * 1, 1, 0.96, sk.body);
  });
}
function stratus(g, rnd, x, y, w, col) { wrap(x, w, ox => { g.fillStyle = col; for (let k = 0; k < 5; k++) g.fillRect(ox + rnd() * w * 0.3, y + k * 2, w * (0.4 + rnd() * 0.6), 1); }); }

/* ---------------- the panorama ---------------- */
function build(st, si) {
  const c = A.cv(PW, PH), g = c.getContext('2d'), rnd = rndOf(900 + si * 17);
  const sl = st.skyline, sk = st.sky.map(k => BP[k]);
  const live = { beams: [], lanterns: [], fireworks: [], lamps: [] };
  // ---- the sky's gradient, a glow over the town, the milky way, the aurora (all dithered together below) ----
  const gr = g.createLinearGradient(0, 0, 0, PHOR);
  gr.addColorStop(0, sk[0]); gr.addColorStop(0.35, sk[1]); gr.addColorStop(0.65, sk[2]); gr.addColorStop(0.88, sk[3]); gr.addColorStop(1, sk[4]);
  g.fillStyle = gr; g.fillRect(0, 0, PW, PHOR + 2);
  const tg = g.createLinearGradient(0, PHOR - 150, 0, PHOR);
  const glowCol = sl === 'snow' ? 'sky5' : sl === 'castle' ? 'glow1' : sl === 'market' ? 'glow3' : 'glow2';
  tg.addColorStop(0, rgba(glowCol, 0)); tg.addColorStop(1, rgba(glowCol, sl === 'market' ? 0.42 : 0.3));
  g.fillStyle = tg; g.fillRect(0, PHOR - 150, PW, 152);
  // the milky way: a soft slanting band of light
  for (let k = 0; k < 90; k++) {
    const t = k / 90, x = t * PW, y = 90 + Math.sin(t * Math.PI * 2) * 60 + Math.sin(t * Math.PI * 6) * 14;
    g.fillStyle = rgba('sky5', 0.05); g.beginPath(); g.ellipse(x, y, 60, 26 + Math.sin(t * 17) * 8, -0.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = rgba('star2', 0.03); g.beginPath(); g.ellipse(x + 10, y - 4, 34, 10, -0.2, 0, Math.PI * 2); g.fill();
  }
  if (sl === 'snow') {   // the aurora: curtains of green-blue light over the hills
    for (let k = 0; k < 520; k++) {
      const t = k / 520, x = 900 + t * 1300, y0 = 150 + Math.sin(t * 9) * 30 + Math.sin(t * 23) * 8, hh = 90 + Math.sin(t * 31) * 30 + Math.sin(t * 7) * 20;
      const ag = g.createLinearGradient(0, y0, 0, y0 + hh);
      ag.addColorStop(0, 'rgba(90,255,190,0)'); ag.addColorStop(0.65, `rgba(90,255,190,${0.05 + 0.04 * Math.sin(t * 40)})`); ag.addColorStop(0.92, 'rgba(160,255,220,0.16)'); ag.addColorStop(1, 'rgba(90,255,190,0)');
      g.fillStyle = ag; g.fillRect(x, y0, 3, hh);
      if (k % 3 === 0) { g.fillStyle = 'rgba(200,120,255,0.05)'; g.fillRect(x, y0 - 40, 3, 50); }
    }
  }
  // posterise the whole sky into palette-like steps with an ordered dither between them
  { const im = g.getImageData(0, 0, PW, PHOR), d = im.data, BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < PHOR; y++) for (let x = 0; x < PW; x++) { const o = (y * PW + x) * 4, th = (BAY[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 10; for (let q = 0; q < 3; q++) d[o + q] = Math.max(0, Math.min(255, Math.round((d[o + q] + th) / 10) * 10)); }
    g.putImageData(im, 0, 0); }
  // ---- stars: thick in the milky way, a few bright ones with a cross of light, some tinted ----
  for (let i = 0; i < 1700; i++) {
    let x = rnd() * PW, y = rnd() * PHOR * 0.9;
    if (i < 700) { const t = x / PW; y = 90 + Math.sin(t * Math.PI * 2) * 60 + Math.sin(t * Math.PI * 6) * 14 + (rnd() + rnd() + rnd() - 1.5) * 50; }
    const b = rnd();
    g.fillStyle = b < 0.05 ? BP.star : b < 0.25 ? BP.star2 : b < 0.3 ? '#ffd2b0' : b < 0.34 ? '#b0e0ff' : mixc('sky4', 'star2', 0.4);
    g.fillRect(x | 0, y | 0, 1, 1);
  }
  for (let i = 0; i < 70; i++) {
    const x = rnd() * PW | 0, y = rnd() * PHOR * 0.72 | 0, big = rnd() < 0.3;
    g.fillStyle = rgba('star2', 0.5); g.fillRect(x - (big ? 3 : 2), y, big ? 7 : 5, 1); g.fillRect(x, y - (big ? 3 : 2), 1, big ? 7 : 5);
    g.fillStyle = BP.star; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1);
  }
  // ---- the moon: halo rings, its disc with the seas and a lit rim ----
  const [mx, my, mr] = st.moon, cy = PHOR - my * 4.2;
  for (let k = 7; k >= 1; k--) { g.fillStyle = rgba('moon', 0.045 + (k < 3 ? 0.02 : 0)); g.beginPath(); g.arc(mx, cy, mr * (1 + k * 0.42), 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = rgba('moon2', 0.12); g.lineWidth = 2; g.beginPath(); g.arc(mx, cy, mr * 3.1, 0, Math.PI * 2); g.stroke();
  g.fillStyle = BP.moon3; g.beginPath(); g.arc(mx, cy, mr, 0, Math.PI * 2); g.fill();
  g.fillStyle = BP.moon2; g.beginPath(); g.arc(mx - mr * 0.06, cy - mr * 0.05, mr * 0.96, 0, Math.PI * 2); g.fill();
  g.fillStyle = BP.moon; g.beginPath(); g.arc(mx - mr * 0.16, cy - mr * 0.14, mr * 0.84, 0, Math.PI * 2); g.fill();
  g.save(); g.beginPath(); g.arc(mx, cy, mr, 0, Math.PI * 2); g.clip();
  const seas = [[-0.3, -0.25, 0.34, 0.24], [0.15, -0.35, 0.22, 0.16], [0.25, 0.1, 0.3, 0.2], [-0.15, 0.3, 0.2, 0.14], [-0.5, 0.15, 0.14, 0.2]];
  for (const [ax, ay, rx, ry] of seas) { g.fillStyle = rgba('moon3', 0.4); g.beginPath(); g.ellipse(mx + ax * mr, cy + ay * mr, rx * mr, ry * mr, 0.4, 0, Math.PI * 2); g.fill(); }
  for (let k = 0; k < 7; k++) { const a = rnd() * 6.28, r = rnd() * mr * 0.75, cr = 1.5 + rnd() * mr * 0.07; g.fillStyle = rgba('moon3', 0.45); g.beginPath(); g.arc(mx + Math.cos(a) * r, cy + Math.sin(a) * r, cr, 0, Math.PI * 2); g.fill(); }
  g.restore();
  g.strokeStyle = '#fffbe6'; g.lineWidth = 1.5; g.beginPath(); g.arc(mx, cy, mr - 1, Math.PI * 0.75, Math.PI * 1.55); g.stroke();
  // ---- clouds: banks low over the town, long thin bars across the moon ----
  const csk = { under: mixc(sk[1], 'ink', 0.2), under2: mixc(sk[2], sk[1], 0.6), body: mixc(sk[2], sk[3], 0.45), lit: mixc(sk[3], 'st5', 0.5), rim: mixc('st5', 'moon', 0.55) };
  const nb = sl === 'snow' ? 7 : 10;
  for (let i = 0; i < nb; i++) { const w = 120 + rnd() * 240, x = (i / nb) * PW + rnd() * 120, y = PHOR - 170 - rnd() * 140; if (Math.abs(x + w / 2 - mx) < w / 2 + mr * 1.6 && Math.abs(y - cy) < mr * 2.4) continue; cloudBank(g, rnd, x, y, w, csk, mx); }
  stratus(g, rnd, mx - mr * 2.2, cy + mr * 0.35, mr * 4.4, rgba(sk[2], 0.85));
  for (let i = 0; i < 12; i++) stratus(g, rnd, rnd() * PW, 60 + rnd() * 220, 90 + rnd() * 200, rgba(sk[2], 0.5));
  // ---- far mountains / hills ----
  const far = mixc(sk[3], sk[2], 0.45), far2 = mixc(sk[2], sk[1], 0.5);
  if (sl === 'snow' || sl === 'castle') {
    const R = ridge(si + 3, [[3, 34], [7, 22], [13, 10], [29, 5]]), base = PHOR - 120;
    fillRidge(g, base, x => 70 + R(x), far);
    // snow on the peaks: per column, from the ridge down a wavy snow line; the slopes facing the moon lit, the others in
    // blue shade, a few dark rock ribs running down
    const sLit0 = sl === 'snow' ? '#a6b6e0' : '#6f7cb0', sSh0 = sl === 'snow' ? '#5d6ea2' : '#3a4478';
    for (let x = 0; x < PW; x++) {
      const yy = base - 70 - R(x), dep = 18 + 9 * Math.sin(x * 0.031 + si) + 6 * Math.sin(x * 0.113) + 3 * Math.sin(x * 0.41) + Math.max(0, R(x) - 20) * 0.6;
      const sl2 = R(x + 8) - R(x - 8);
      { const q = Math.max(0, Math.min(1, (sl2 + 5) / 10)), a2 = hx(sSh0), b2 = hx(sLit0), c2 = [a2[0] + (b2[0] - a2[0]) * q, a2[1] + (b2[1] - a2[1]) * q, a2[2] + (b2[2] - a2[2]) * q]; g.fillStyle = `rgb(${c2[0] | 0},${c2[1] | 0},${c2[2] | 0})`; g.fillRect(x, yy, 1, dep); }
      if (((x * 7919) % 37) === 0) { g.fillStyle = far; g.fillRect(x, yy + dep * (0.35 + ((x * 13) % 5) * 0.1), 1, dep); }
      if (sl2 > 2) { g.fillStyle = rgba('white', 0.35); g.fillRect(x, yy, 1, 1); }
    }
    const R2 = ridge(si + 9, [[5, 22], [11, 12], [23, 5]]);
    fillRidge(g, PHOR - 50, x => 40 + R2(x), far2);
  } else {
    const R = ridge(si + 5, [[4, 16], [9, 8], [19, 4]]);
    fillRidge(g, PHOR - 40, x => 30 + R(x), far);
  }
  // ---- the town in three rows ----
  const winFar = { ww: 1, wh: 1, gx: 3, gy: 4, lit: 0.45, c1: mixc('win1', far, 0.5), c2: mixc('win2', far, 0.35), c3: mixc('win3', far, 0.3) };
  const winMid = { ww: 2, wh: 2, gx: 4, gy: 6, lit: 0.5, c1: BP.win1, c2: BP.win2, c3: BP.win3, dark: null };
  const winNear = { ww: 2, wh: 3, gx: 5, gy: 7, lit: 0.55, c1: BP.win1, c2: BP.win2, c3: BP.win3, dark: null };
  const midCol = mixc(sk[1], sk[2], 0.35), nearCol = mixc(sk[0], 'ink', 0.4);
  const clear = [];   // where landmarks stand (the rows leave them room)
  const LAND = {
    harbor: () => {
      // the open sea over a long stretch: its horizon, an island with a lighthouse, sailing ships, the harbour's cranes
      const sx0 = 1350, sx1 = 2300; clear.push([sx0, sx1]);
      g.fillStyle = mixc('wa1', sk[4], 0.3); g.fillRect(sx0, PHOR - 18, sx1 - sx0, 30);
      for (let k = 0; k < 120; k++) { g.fillStyle = rgba(rnd() < 0.5 ? 'wa3' : 'moon2', 0.5); g.fillRect(sx0 + rnd() * (sx1 - sx0), PHOR - 16 + rnd() * 26, 4 + rnd() * 14, 1); }
      // the island and its light (the beam turns in live)
      const ix = 1880; g.fillStyle = far2; g.beginPath(); g.moveTo(ix - 120, PHOR - 14); g.quadraticCurveTo(ix - 40, PHOR - 60, ix + 10, PHOR - 52); g.quadraticCurveTo(ix + 80, PHOR - 40, ix + 140, PHOR - 14); g.fill();
      g.fillStyle = mixc('cream', far2, 0.5); g.fillRect(ix - 4, PHOR - 96, 9, 44); g.fillStyle = mixc('tl2', far2, 0.4); g.fillRect(ix - 4, PHOR - 84, 9, 5); g.fillRect(ix - 4, PHOR - 70, 9, 5);
      g.fillStyle = BP.win4; g.fillRect(ix - 3, PHOR - 102, 7, 5); g.fillStyle = far2; g.beginPath(); g.moveTo(ix - 5, PHOR - 102); g.lineTo(ix + 0.5, PHOR - 109); g.lineTo(ix + 6, PHOR - 102); g.fill();
      live.beams.push({ x: ix + 0.5, y: PHOR - 100 });
      // sailing ships at anchor: hulls with lit portholes, masts, yards and rigging, a lantern at the stern
      const ship = (x, s, col) => {
        const y = PHOR - 8;
        g.fillStyle = col; g.beginPath(); g.moveTo(x - 40 * s, y - 12 * s); g.lineTo(x + 46 * s, y - 14 * s); g.lineTo(x + 38 * s, y); g.lineTo(x - 34 * s, y); g.closePath(); g.fill();
        g.fillRect(x - 40 * s, y - 20 * s, 14 * s, 9 * s);
        for (let k = 0; k < 7; k++) { g.fillStyle = rnd() < 0.7 ? BP.win2 : BP.win1; g.fillRect(x - 26 * s + k * 9 * s, y - 8 * s, 2, 2); }
        g.strokeStyle = col; g.lineWidth = 1;
        for (const [mxp, mh] of [[-18, 70], [6, 86], [28, 60]]) {
          g.fillStyle = col; g.fillRect(x + mxp * s, y - 12 * s - mh * s, 2, mh * s);
          for (let yy = 0; yy < 3; yy++) { const yw = (16 - yy * 4) * s, yy2 = y - 12 * s - mh * s + 10 * s + yy * 20 * s, sh = 14 * s, sx = x + mxp * s; g.fillStyle = col; g.fillRect(sx - yw, yy2, yw * 2 + 2, 1); g.fillStyle = mixc('cream2', col, 0.55); g.beginPath(); g.moveTo(sx - yw + 1, yy2 + 1); g.quadraticCurveTo(sx - yw - 2 * s, yy2 + sh * 0.6, sx - yw + 2, yy2 + sh); g.lineTo(sx + yw - 1, yy2 + sh); g.quadraticCurveTo(sx + yw - 3 * s, yy2 + sh * 0.6, sx + yw + 1, yy2 + 1); g.fill(); g.fillStyle = mixc('cream', col, 0.35); g.beginPath(); g.moveTo(sx - yw + 1, yy2 + 1); g.quadraticCurveTo(sx - yw - 2 * s, yy2 + sh * 0.6, sx - yw + 2, yy2 + sh); g.lineTo(sx - yw * 0.2, yy2 + sh); g.quadraticCurveTo(sx - yw * 0.4, yy2 + sh * 0.5, sx - yw * 0.1, yy2 + 1); g.fill(); g.fillStyle = col; }
        }
        g.beginPath(); g.moveTo(x + 46 * s, y - 14 * s); g.lineTo(x + 6 * s, y - 98 * s); g.lineTo(x - 40 * s, y - 20 * s); g.stroke();
        g.beginPath(); g.moveTo(x + 6 * s, y - 98 * s); g.lineTo(x + 28 * s, y - 72 * s); g.moveTo(x + 6 * s, y - 98 * s); g.lineTo(x - 18 * s, y - 82 * s); g.stroke();
        g.fillStyle = BP.lamp; g.fillRect(x - 42 * s, y - 24 * s, 2, 2); live.lamps.push({ x: x - 41 * s, y: y - 23 * s, r: 5, col: BP.lamp });
        g.fillStyle = BP.red2; g.fillRect(x + 6 * s, y - 100 * s, 2, 2);
      };
      ship(1500, 0.85, far2); ship(1700, 0.6, mixc(far2, far, 0.5)); ship(2120, 1.0, midCol); ship(2230, 0.5, mixc(far2, far, 0.6));
      // the harbour's wooden cranes and warehouses at the town's edge
      for (const x of [1240, 1300]) { g.fillStyle = midCol; g.fillRect(x, PHOR - 110, 5, 110); g.beginPath(); g.moveTo(x + 2, PHOR - 110); g.lineTo(x + 60, PHOR - 96); g.lineTo(x + 60, PHOR - 92); g.lineTo(x + 2, PHOR - 100); g.fill(); g.fillRect(x + 56, PHOR - 92, 1, 30); g.fillRect(x + 52, PHOR - 62, 9, 6); g.fillStyle = BP.red2; g.fillRect(x + 1, PHOR - 113, 3, 2); }
      clear.push([1220, 1350]);
      for (let k = 0; k < 3; k++) { const x = 1000 + k * 70; g.fillStyle = midCol; g.fillRect(x, PHOR - 46, 62, 48); g.beginPath(); g.moveTo(x - 2, PHOR - 46); g.lineTo(x + 31, PHOR - 66); g.lineTo(x + 64, PHOR - 46); g.fill(); g.fillStyle = mixc(midCol, 'st4', 0.3); g.fillRect(x, PHOR - 46, 2, 48); g.fillStyle = BP.win1; g.fillRect(x + 25, PHOR - 22, 12, 22); g.beginPath(); g.arc(x + 31, PHOR - 22, 6, Math.PI, 0); g.fill(); g.fillStyle = BP.win2; g.fillRect(x + 27, PHOR - 20, 8, 20); for (let q = 0; q < 5; q++) { g.fillStyle = rnd() < 0.6 ? BP.win2 : mixc(midCol, 'ink', 0.3); g.fillRect(x + 6 + q * 12, PHOR - 40, 3, 4); } g.fillStyle = BP.win2; g.beginPath(); g.arc(x + 31, PHOR - 55, 2.5, 0, 7); g.fill(); }
      clear.push([995, 1215]);
    },
    market: () => {
      // the big wheel of the fair, lit round its rim and spokes, its cars swinging
      const wx = 1560, wy = PHOR - 140, R = 110;
      clear.push([wx - 130, wx + 130]);
      g.strokeStyle = midCol; g.lineWidth = 3; g.beginPath(); g.moveTo(wx - 70, PHOR); g.lineTo(wx, wy); g.lineTo(wx + 70, PHOR); g.stroke();
      g.lineWidth = 2; g.beginPath(); g.arc(wx, wy, R, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(wx, wy, R * 0.82, 0, Math.PI * 2); g.stroke();
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; g.lineWidth = 1; g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + Math.cos(a) * R, wy + Math.sin(a) * R); g.stroke(); }
      for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; g.fillStyle = [BP.win3, BP.pk2, BP.scf2, BP.gd2][k % 4]; g.fillRect(wx + Math.cos(a) * R - 1, wy + Math.sin(a) * R - 1, 2, 2); }
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, a2 = a + Math.PI / 32, px = wx + Math.cos(a2) * R * 0.92, py = wy + Math.sin(a2) * R * 0.92; g.fillStyle = midCol; g.fillRect(px - 5, py + 2, 11, 9); g.fillRect(px, py, 1, 3); g.fillStyle = [BP.tl3, BP.gd2, BP.scf1, BP.pk1][k % 4]; g.fillRect(px - 4, py + 3, 9, 3); g.fillStyle = BP.win3; g.fillRect(px - 3, py + 7, 7, 2); }
      g.fillStyle = BP.gd2; g.beginPath(); g.arc(wx, wy, 6, 0, Math.PI * 2); g.fill();
      live.lamps.push({ x: wx, y: wy, r: R * 1.1, col: BP.pk2, a: 0.18 });
      // domes of the old market halls, striped awning tents with pennants
      for (const [x, r] of [[700, 34], [790, 24], [2050, 40]]) { clear.push([x - r - 4, x + r + 4]); g.fillStyle = midCol; g.fillRect(x - r, PHOR - 70, r * 2, 72); g.beginPath(); g.moveTo(x - r - 3, PHOR - 70); g.bezierCurveTo(x - r - 3, PHOR - 70 - r * 1.3, x - 4, PHOR - 70 - r * 1.2, x, PHOR - 70 - r * 1.9); g.bezierCurveTo(x + 4, PHOR - 70 - r * 1.2, x + r + 3, PHOR - 70 - r * 1.3, x + r + 3, PHOR - 70); g.fill(); g.fillStyle = rgba('gd2', 0.5); g.fillRect(x - 1, PHOR - 70 - r * 1.9 - 8, 2, 8); g.fillStyle = BP.gd2; g.fillRect(x - 2, PHOR - 70 - r * 1.9 - 10, 4, 3); windows(g, rnd, x - r + 3, PHOR - 66, r * 2 - 6, 60, winMid); g.fillStyle = BP.win3; for (let k = -2; k <= 2; k++) g.fillRect(x + k * r * 0.35 - 1, PHOR - 70 - r * 0.5, 3, 5); }
      for (let k = 0; k < 9; k++) { const x = 220 + k * 120 + rnd() * 40; if (clear.some(([a, b]) => x + 40 > a && x < b)) continue; const w = 30 + rnd() * 14; const col2 = [BP.tl2, BP.scf0, BP.hat1, BP.gd1][k % 4]; g.fillStyle = midCol; g.fillRect(x + 2, PHOR - 16, w - 4, 18); for (let q = 0; q < 6; q++) { g.fillStyle = q & 1 ? mixc('cream', midCol, 0.4) : mixc(col2, midCol, 0.3); g.beginPath(); g.moveTo(x + q * w / 6, PHOR - 16); g.lineTo(x + w / 2, PHOR - 36); g.lineTo(x + (q + 1) * w / 6, PHOR - 16); g.fill(); } g.fillStyle = midCol; g.fillRect(x + w / 2, PHOR - 46, 1, 10); g.fillStyle = BP.red2; g.fillRect(x + w / 2 + 1, PHOR - 46, 5, 3); g.fillStyle = BP.win3; g.fillRect(x + w / 2 - 4, PHOR - 12, 8, 5); }
      // sky lanterns let go from the square (they rise in live)
      for (let k = 0; k < 46; k++) live.lanterns.push({ x: rnd() * PW, y: PHOR - 40 - rnd() * 360, v: 0.04 + rnd() * 0.08, w: rnd() * 6.28, s: rnd() < 0.2 ? 2 : 1 });
    },
    clock: () => {
      // the great clock tower: a tall shaft, a lit face with its hours and hands, a gallery, the bell stage, a green spire
      const x = 1180, w = 60, base = PHOR, top = PHOR - 300;
      clear.push([x - 20, x + w + 20]);
      g.fillStyle = midCol; g.fillRect(x, top, w, base - top); g.fillStyle = mixc(midCol, 'st4', 0.35); g.fillRect(x, top, 3, base - top); g.fillStyle = mixc(midCol, 'ink', 0.3); g.fillRect(x + w - 6, top, 6, base - top);
      for (let k = 0; k < 6; k++) { g.fillStyle = mixc(sk[2], midCol, 0.5); g.fillRect(x, top + 60 + k * 36, w, 2); }
      g.fillStyle = midCol; g.fillRect(x - 6, top - 6, w + 12, 10); for (let k = 0; k < 9; k++) g.fillRect(x - 6 + k * 9, top - 12, 5, 6);
      g.fillRect(x + 6, top - 70, w - 12, 64); for (let k = 0; k < 3; k++) { g.fillStyle = BP.win1; g.fillRect(x + 12 + k * 14, top - 58, 8, 30); g.fillStyle = midCol; g.fillRect(x + 15 + k * 14, top - 58, 2, 30); }
      g.fillStyle = midCol; g.beginPath(); g.moveTo(x + 2, top - 70); g.lineTo(x + w / 2, top - 190); g.lineTo(x + w - 2, top - 70); g.fill();
      g.fillStyle = mixc('gr2', midCol, 0.45); g.beginPath(); g.moveTo(x + w / 2, top - 190); g.lineTo(x + w / 2 + 3, top - 120); g.lineTo(x + w - 2, top - 70); g.fill();
      g.fillStyle = midCol; g.fillRect(x + w / 2 - 1, top - 210, 2, 22); g.beginPath(); g.arc(x + w / 2, top - 196, 3, 0, 7); g.fill();
      const fx = x + w / 2, fy = top + 40, fr = 24;
      g.fillStyle = BP.gd1; g.beginPath(); g.arc(fx, fy, fr + 3, 0, 7); g.fill();
      g.fillStyle = BP.win4; g.beginPath(); g.arc(fx, fy, fr, 0, 7); g.fill();
      g.fillStyle = BP.win3; g.beginPath(); g.arc(fx, fy, fr - 5, 0, 7); g.fill();
      for (let h = 0; h < 12; h++) { const a = h / 12 * Math.PI * 2; g.fillStyle = BP.ink2; g.fillRect(fx + Math.cos(a) * (fr - 3) - 1, fy + Math.sin(a) * (fr - 3) - 1, h % 3 ? 2 : 3, h % 3 ? 2 : 3); }
      g.strokeStyle = BP.ink; g.lineWidth = 2.5; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + 1, fy - 17); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + 12, fy + 4); g.stroke();
      live.lamps.push({ x: fx, y: fy, r: 50, col: BP.win3, a: 0.55 });
      for (let k = 0; k < 5; k++) { g.fillStyle = rnd() < 0.7 ? BP.win2 : BP.win1; g.fillRect(x + 14, top + 90 + k * 36, 6, 12); g.fillRect(x + w - 20, top + 90 + k * 36, 6, 12); }
      // the cathedral: twin spires, the rose window, buttresses
      const cx0 = 520, cw = 150; clear.push([cx0 - 30, cx0 + cw + 30]);
      g.fillStyle = midCol; g.fillRect(cx0, PHOR - 120, cw, 122);
      g.beginPath(); g.moveTo(cx0 + 20, PHOR - 120); g.lineTo(cx0 + cw / 2, PHOR - 170); g.lineTo(cx0 + cw - 20, PHOR - 120); g.fill();
      for (const sx of [cx0 - 10, cx0 + cw - 26]) { g.fillRect(sx, PHOR - 200, 36, 202); g.beginPath(); g.moveTo(sx - 3, PHOR - 200); g.lineTo(sx + 18, PHOR - 300); g.lineTo(sx + 39, PHOR - 200); g.fill(); g.fillRect(sx + 17, PHOR - 314, 2, 16); g.fillRect(sx + 13, PHOR - 308, 10, 2); for (let k = 0; k < 4; k++) { g.fillStyle = BP.win1; g.fillRect(sx + 14, PHOR - 186 + k * 40, 8, 18); g.fillStyle = midCol; } }
      g.fillStyle = BP.win0; g.beginPath(); g.arc(cx0 + cw / 2, PHOR - 90, 22, 0, 7); g.fill();
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.fillStyle = [BP.win2, BP.pk1, BP.mg1, BP.gd2][k % 4]; g.beginPath(); g.moveTo(cx0 + cw / 2, PHOR - 90); g.arc(cx0 + cw / 2, PHOR - 90, 19, a, a + Math.PI / 6 - 0.08); g.fill(); }
      g.fillStyle = BP.win3; g.beginPath(); g.arc(cx0 + cw / 2, PHOR - 90, 5, 0, 7); g.fill();
      live.lamps.push({ x: cx0 + cw / 2, y: PHOR - 90, r: 34, col: BP.pk2, a: 0.3 });
      for (let k = 0; k < 6; k++) { g.fillStyle = BP.win1; g.fillRect(cx0 + 34 + k * 14, PHOR - 50, 6, 26); g.beginPath(); g.arc(cx0 + 37 + k * 14, PHOR - 50, 3, Math.PI, 0); g.fill(); }
      // chimney stacks of the clockwork mills with their steam
      for (const x2 of [300, 1700, 1900, 2150]) { clear.push([x2 - 6, x2 + 18]); g.fillStyle = midCol; g.fillRect(x2, PHOR - 170, 12, 172); g.fillRect(x2 - 2, PHOR - 176, 16, 6); for (let k = 0; k < 9; k++) { g.fillStyle = rgba('st5', 0.2 - k * 0.018); g.beginPath(); g.ellipse(x2 + 6 + k * k * 1.4, PHOR - 184 - k * 9, 5 + k * 2.2, 3 + k * 1.3, 0, 0, Math.PI * 2); g.fill(); } }
    },
    snow: () => {
      // forests over the hills, a village with its chapel and lit cottages, smoke from every chimney
      const R2 = ridge(si + 9, [[5, 22], [11, 12], [23, 5]]);
      for (let k = 0; k < 900; k++) { const x = rnd() * PW, y = PHOR - 50 - (40 + R2(x)) + 4 + rnd() * 40, h = 7 + rnd() * 9; pine(g, x, y, h, mixc('gr0', far2, 0.55), mixc('sn1', far2, 0.4)); }
      const R3 = ridge(si + 13, [[6, 10], [14, 6]]);
      fillRidge(g, PHOR - 6, x => 12 + R3(x), mixc('sn0', sk[2], 0.4));
      for (let k = 0; k < 500; k++) { const x = rnd() * PW; if (Math.sin(x / PW * Math.PI * 2 * 4) < -0.1) continue; pine(g, x, PHOR - 6 - (12 + R3(x)) + 6 + rnd() * 14, 10 + rnd() * 12, mixc('gr0', sk[1], 0.4), BP.sn1); }
      const village = (vx, n) => {
        clear.push([vx - 10, vx + n * 26 + 10]);
        for (let k = 0; k < n; k++) {
          const x = vx + k * 24 + rnd() * 6, w = 16 + rnd() * 6, h = 10 + rnd() * 6, y = PHOR - 4;
          g.fillStyle = midCol; g.fillRect(x, y - h, w, h + 2);
          g.fillStyle = BP.sn2; g.beginPath(); g.moveTo(x - 3, y - h + 1); g.lineTo(x + w / 2, y - h - w * 0.55); g.lineTo(x + w + 3, y - h + 1); g.fill();
          g.fillStyle = BP.sn1; g.beginPath(); g.moveTo(x + w / 2, y - h - w * 0.55); g.lineTo(x + w + 3, y - h + 1); g.lineTo(x + w / 2 + 2, y - h + 1); g.fill();
          g.fillStyle = rnd() < 0.8 ? BP.win2 : BP.win1; g.fillRect(x + 3, y - h + 3, 3, 3); g.fillRect(x + w - 6, y - h + 3, 3, 3);
          g.fillStyle = midCol; g.fillRect(x + w - 5, y - h - w * 0.4, 3, 7);
          for (let q = 0; q < 6; q++) { g.fillStyle = rgba('sn3', 0.2 - q * 0.03); g.beginPath(); g.ellipse(x + w - 3.5 + q * q * 0.7, y - h - w * 0.4 - 3 - q * 5, 2 + q, 1.4 + q * 0.7, 0, 0, Math.PI * 2); g.fill(); }
          live.lamps.push({ x: x + w / 2, y: y - h + 4, r: 10, col: BP.win2, a: 0.3 });
        }
        // the chapel
        const x = vx + (n >> 1) * 24 + 8; g.fillStyle = midCol; g.fillRect(x, PHOR - 60, 12, 58); g.fillStyle = BP.sn2; g.beginPath(); g.moveTo(x - 2, PHOR - 60); g.lineTo(x + 6, PHOR - 92); g.lineTo(x + 14, PHOR - 60); g.fill(); g.fillStyle = midCol; g.fillRect(x + 5, PHOR - 100, 2, 9); g.fillRect(x + 3, PHOR - 97, 6, 2); g.fillStyle = BP.win3; g.fillRect(x + 4, PHOR - 50, 4, 7);
      };
      village(380, 7); village(1500, 5); village(2050, 4);
      // a frozen lake catching the moon
      g.fillStyle = mixc('sn2', sk[3], 0.3); g.beginPath(); g.ellipse(1100, PHOR - 2, 160, 7, 0, 0, Math.PI * 2); g.fill(); for (let k = 0; k < 30; k++) { g.fillStyle = rgba('moon', 0.5); g.fillRect(1000 + rnd() * 200, PHOR - 6 + rnd() * 8, 4 + rnd() * 12, 1); }
      clear.push([0, PW]);   // no town rows out here
    },
    castle: () => {
      // the castle on its crag: the rock, the curtain wall, towers with cones and pennants, the great keep, lit windows
      const x0 = 1120, base = PHOR - 40;
      clear.push([x0 - 260, x0 + 380]);
      g.fillStyle = mixc(sk[1], 'ink', 0.3); g.beginPath(); g.moveTo(x0 - 250, PHOR + 2); g.lineTo(x0 - 200, base + 10); g.lineTo(x0 - 120, base - 30); g.lineTo(x0 - 40, base - 40); g.lineTo(x0 + 260, base - 46); g.lineTo(x0 + 320, base - 10); g.lineTo(x0 + 370, PHOR + 2); g.closePath(); g.fill();
      for (let k = 0; k < 26; k++) { const y = base - 40 + k * 3.4; g.fillStyle = rgba(k & 1 ? 'st2' : 'st1', 0.45); g.fillRect(x0 - 200 + k * 4 + Math.sin(k) * 10, y, 480 - k * 8, 1); } for (let k = 0; k < 30; k++) { const x = x0 - 190 + rnd() * 500; g.fillStyle = rgba('st3', 0.3); g.fillRect(x, base - 40 + rnd() * 50, 1, 4 + rnd() * 10); }
      const cc = mixc(sk[3], 'st1', 0.55), wl = base - 40;
      g.fillStyle = cc; g.fillRect(x0 - 110, wl - 70, 360, 72); for (let k = 0; k < 40; k++) g.fillRect(x0 - 110 + k * 9, wl - 78, 5, 8);
      const rimC = mixc(cc, 'st4', 0.4), tower = (x, w, h, cone) => { g.fillStyle = cc; g.fillRect(x, wl - h, w, h); g.fillStyle = rimC; g.fillRect(x, wl - h, 2, h); g.fillStyle = mixc(cc, 'ink', 0.3); g.fillRect(x + w - 4, wl - h, 4, h); g.fillStyle = cc; g.fillRect(x - 3, wl - h - 4, w + 6, 5); for (let k = 0; k < (w / 6 | 0); k++) g.fillRect(x - 3 + k * 6 + 1, wl - h - 9, 4, 5); if (cone) { g.fillStyle = mixc('hat1', cc, 0.35); g.beginPath(); g.moveTo(x - 5, wl - h - 4); g.lineTo(x + w / 2, wl - h - w * 1.9); g.lineTo(x + w + 5, wl - h - 4); g.fill(); g.fillStyle = mixc('hat0', cc, 0.3); g.beginPath(); g.moveTo(x + w / 2, wl - h - w * 1.9); g.lineTo(x + w + 5, wl - h - 4); g.lineTo(x + w / 2 + 3, wl - h - 4); g.fill(); g.fillStyle = cc; g.fillRect(x + w / 2, wl - h - w * 1.9 - 14, 1, 14); g.fillStyle = BP.red2; g.beginPath(); g.moveTo(x + w / 2 + 1, wl - h - w * 1.9 - 14); g.lineTo(x + w / 2 + 12, wl - h - w * 1.9 - 10); g.lineTo(x + w / 2 + 1, wl - h - w * 1.9 - 7); g.fill(); } for (let k = 0; k < h / 20 - 1; k++) { g.fillStyle = rnd() < 0.75 ? BP.win2 : BP.win1; g.fillRect(x + w / 2 - 2, wl - h + 14 + k * 20, 4, 7); g.beginPath(); g.arc(x + w / 2, wl - h + 14 + k * 20, 2, Math.PI, 0); g.fill(); } };
      tower(x0 - 130, 26, 110, 1); tower(x0 - 60, 22, 150, 1); tower(x0 + 40, 60, 210, 0); tower(x0 + 20, 22, 250, 1); tower(x0 + 82, 24, 270, 1); tower(x0 + 160, 24, 170, 1); tower(x0 + 236, 30, 120, 1);
      // the great hall's windows, a row lit gold, and the gatehouse
      for (let k = 0; k < 10; k++) { g.fillStyle = BP.win3; g.fillRect(x0 - 90 + k * 30, wl - 52, 6, 14); g.beginPath(); g.arc(x0 - 87 + k * 30, wl - 52, 3, Math.PI, 0); g.fill(); }
      g.fillStyle = BP.win1; g.beginPath(); g.moveTo(x0 + 55, wl); g.lineTo(x0 + 55, wl - 22); g.arc(x0 + 70, wl - 22, 15, Math.PI, 0); g.lineTo(x0 + 85, wl); g.fill();
      live.lamps.push({ x: x0 + 70, y: wl - 60, r: 150, col: BP.win2, a: 0.16 });
      for (let k = 0; k < 4; k++) live.lamps.push({ x: x0 - 90 + k * 90, y: wl - 46, r: 14, col: BP.win3, a: 0.35 });
      // a bridge over the gorge: its deck, piers and arches, lamps along it
      g.fillStyle = cc; g.fillRect(x0 - 250, base + 2, 140, 5);
      for (let k = 0; k <= 4; k++) { g.fillRect(x0 - 252 + k * 35, base + 6, 5, PHOR - base - 4); g.fillStyle = BP.lamp; g.fillRect(x0 - 251 + k * 35, base - 2, 2, 3); live.lamps.push({ x: x0 - 250 + k * 35, y: base - 1, r: 6, col: BP.lamp, a: 0.6 }); g.fillStyle = cc; }
      g.strokeStyle = cc; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x0 - 248 + k * 35, base + 22); g.quadraticCurveTo(x0 - 232 + k * 35, base + 4, x0 - 216 + k * 35, base + 22); g.stroke(); }
      // fireworks burst over it (live)
      live.fireworks.push({ x0: x0 - 200, x1: x0 + 340, y0: PHOR - 420, y1: PHOR - 260 });
      // a second, far castle on the other side
      const fx = 2200; g.fillStyle = far2; for (const [dx, h] of [[0, 60], [14, 90], [30, 70], [44, 50]]) { g.fillRect(fx + dx, PHOR - 50 - h, 12, h); g.beginPath(); g.moveTo(fx + dx - 2, PHOR - 50 - h); g.lineTo(fx + dx + 6, PHOR - 50 - h - 20); g.lineTo(fx + dx + 14, PHOR - 50 - h); g.fill(); }
      g.fillStyle = mixc('win2', far2, 0.4); for (let k = 0; k < 8; k++) g.fillRect(fx + 3 + rnd() * 48, PHOR - 70 - rnd() * 60, 2, 2);
    },
  };
  (LAND[sl] || (() => {}))();
  // the far row: hazy blocks and spires with tiny lights
  const Lfar = { col: mixc(far, sk[2], 0.3), styles: ['gable', 'flat', 'gable', 'spire', 'hip'], chim: 0.3, smoke: null, win: winFar, w0: 10, w1: 16, h0: 10, h1: 40, gapP: 0.15, gap0: 10, gap1: 60, ph: si };
  const Lmid = { col: midCol, styles: sl === 'market' ? ['gable', 'dome', 'step', 'gable', 'hip', 'flat'] : sl === 'clock' ? ['mansard', 'gable', 'spire', 'step', 'hip', 'mansard'] : sl === 'castle' ? ['gable', 'hip', 'spire', 'flat'] : ['gable', 'step', 'hip', 'gable', 'mansard'], chim: 0.6, smoke: 'st4', win: winMid, w0: 16, w1: 22, h0: 18, h1: 70, gapP: 0.12, gap0: 8, gap1: 50, ph: si * 2 + 1 };
  const Lnear = { col: nearCol, styles: ['gable', 'step', 'hip', 'mansard', 'gable'], chim: 0.7, smoke: 'st3', win: winNear, w0: 20, w1: 26, h0: 10, h1: 34, gapP: 0.35, gap0: 30, gap1: 160, ph: si * 3 + 2 };
  const cl = sl === 'snow' ? [[0, PW]] : clear;
  if (sl !== 'snow') {
    // (rows behind the landmarks are drawn first, then the landmarks are drawn over again? no: they were drawn before; the
    // rows leave their spans clear so nothing covers them)
    townRow(g, rnd, PHOR - 24, 0, PW, Lfar, sl === 'harbor' ? [[1350, 2300]] : sl === 'castle' ? [[860, 1500]] : null);
    townRow(g, rnd, PHOR + 2, 0, PW, Lmid, cl);
    townRow(g, rnd, PHOR + 2, 0, PW, Lnear, cl);
    // strings of lanterns hung over the market's rooftops
    if (sl === 'market') for (let k = 0; k < 14; k++) {
      const x = rnd() * (PW - 200), w = 80 + rnd() * 120, y = PHOR - 50 - rnd() * 40;
      if (clear.some(([a, b]) => x + w > a && x < b)) continue;
      g.strokeStyle = nearCol; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y + 24, x + w, y); g.stroke();
      for (let q = 1; q < w / 9; q++) { const t = q * 9 / w, ly = y + 2 * t * (1 - t) * 24 + 1; g.fillStyle = [BP.red2, BP.gd2, BP.pk2, BP.scf2][q % 4]; g.fillRect(x + q * 9 - 1, ly, 3, 3); }
    }
  }
  // below the horizon: the haze of the far town (seen only where the ground ends)
  const hz = g.createLinearGradient(0, PHOR + 2, 0, PH); hz.addColorStop(0, sk[4]); hz.addColorStop(1, sk[2]);
  g.fillStyle = hz; g.fillRect(0, PHOR + 3, PW, PH - PHOR - 3);
  const pd = g.getImageData(0, 0, PW, PH).data, pano = new Uint32Array(PW * PH);
  for (let i = 0; i < PW * PH; i++) pano[i] = (255 << 24 | pd[i * 4 + 2] << 16 | pd[i * 4 + 1] << 8 | pd[i * 4]) >>> 0;
  return { pano, live };
}

window.BroomSky = { build, PW, PH, PHOR };
})();
