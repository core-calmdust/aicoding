/* CART RUSH — the five shafts: the line through each (curves, the drop, the tunnel round it), what stands along it and
   what lies on the rails. claude/bitbox-cart-spec.md §3.
   The line is a strip of segments, 1 world unit long each (1 unit ≈ 1 m). A segment has a turn (heading change), a rail
   height, a sideways shift of the line (the forks), and the space round it: walls at WL/WR across (0 = none), a ceiling
   CH over the rails (0 = none), a drop DP under the deck (0 = the floor is at the rails; else the rails run on a trestle
   or over a pit DP below). Floors, walls, ceilings and the deep are textures in route space, so the ties, the timber
   lagging and the ore veins always follow the line. Light is worked out per segment from the lamps along it (AMB).
   A shaft is built from its script (blocks); the forks take the branch the switch is set to (build(si, sw)): the blocks
   before a fork do not change with it, and every gem keeps its id whichever way it is built. Built the same every time
   (seeded): a line is learnt, as on an arcade board. */
(function () {
'use strict';
const A = window.CartArt, { BP, P, rndOf } = A;
const TPU = 16;                          // texels a unit
const FW = 256, FH = 128;                // floor: ±8 units across, 8 segments along
const DWW = 1024, DWH = 128;             // the deep: ±32 units across
const WWW = 128, WWH = 128;              // walls: 8 segments along, 8 units up
const RAIL = 0.72, DECK = 1.42;          // rail half-gauge, half width of a trestle deck
const FORK_S = 3.6, FORK_L = 30;         // the forks: how far apart the two lines end up, the hall's length to the portals
const LS = 2.7, YIN = 26, YOUT = 26;      // the yards: three lines side by side LS apart; the turnouts in and out

/* ---------------- textures ---------------- */
// painted with canvas paths, kept as ABGR words with halved copies. Alpha: 0 nothing (see through: a trestle's gaps),
// 254 a dot that gives its own light (lava, crystal veins, gold glints), 255 the rest
function texOf(c, emis) {
  const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, t = new Uint32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = d[i * 4 + 3]; if (a < 100) continue;
    const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2];
    t[i] = ((emis && emis(r, gg, b) ? 254 : 255) << 24 | b << 16 | gg << 8 | r) >>> 0;
  }
  const lv = [{ d: t, w, h }];
  let p = lv[0];
  while (p.w > 16 && p.h > 8) {
    const w2 = p.w >> 1, h2 = p.h >> 1, q = new Uint32Array(w2 * h2);
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) {
      const s = [p.d[(y * 2) * p.w + x * 2], p.d[(y * 2) * p.w + x * 2 + 1], p.d[(y * 2 + 1) * p.w + x * 2], p.d[(y * 2 + 1) * p.w + x * 2 + 1]];
      let R = 0, G = 0, B = 0, n = 0, em = 0;
      for (const v of s) if (v) { R += v & 255; G += (v >>> 8) & 255; B += (v >>> 16) & 255; n++; if ((v >>> 24) === 254) em++; }
      if (n < 2) continue;
      q[y * w2 + x] = ((em >= 2 ? 254 : 255) << 24 | ((B / n) | 0) << 16 | ((G / n) | 0) << 8 | ((R / n) | 0)) >>> 0;
    }
    lv.push(p = { d: q, w: w2, h: h2 });
  }
  return lv;
}
const C = (w, h) => A.cv(w, h);
const fx = u => FW / 2 + u * TPU;
const col = k => BP[k] || k;
function speck(g, x0, x1, y0, y1, n, cols, rnd, s0, s1) { for (let i = 0; i < n; i++) { g.fillStyle = col(cols[(rnd() * cols.length) | 0]); const s = s0 + rnd() * (s1 - s0); g.fillRect(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), s, s * (0.6 + rnd() * 0.6)); } }
// the theme's colours
const THEME = {
  copper: { floor: ['rk1', 'rk2', 'rk3'], grav: ['rk2', 'rk3', 'rk4', 'rk1'], rock: ['rk1', 'rk2', 'rk3', 'rk4'], vein: ['cu2', 'cu3', 'vd2', 'vd1'], ore: 'cu', tie: ['wd1', 'wd2', 'wd3'], lag: 1 },
  crystal: { floor: ['ic0', 'nt2', 'cr0'], grav: ['nt2', 'nt3', 'ic1', 'cr1'], rock: ['nt1', 'nt2', 'ic0', 'ic1'], vein: ['cr3', 'cr4', 'vi3', 'vi4'], ore: 'cr', tie: ['wd1', 'wd2', 'wd3'], lag: 0 },
  magma: { floor: ['rk0', 'rk1', 'ms0'], grav: ['rk1', 'rk2', 'ms0', 'fe1'], rock: ['rk0', 'ms0', 'rk1', 'ms1'], vein: ['f2', 'f3', 'f1', 'f4'], ore: 'lava', tie: ['fe1', 'fe2', 'wd1'], lag: 0 },
  ice: { floor: ['ic1', 'ic2', 'ic0'], grav: ['ic2', 'ic3', 'ic1', 'nt3'], rock: ['ic0', 'ic1', 'ic2', 'ic3'], vein: ['ic4', 'ic5', 'cr4', 'au2'], ore: 'ice', tie: ['wd1', 'wd2', 'wd3'], lag: 0 },
  gold: { floor: ['rk2', 'gd0', 'rk3'], grav: ['rk3', 'gd0', 'rk4', 'gd1'], rock: ['rk2', 'rk3', 'gd0', 'rk4'], vein: ['gd2', 'gd3', 'gd4', 'gd1'], ore: 'gd', tie: ['wd1', 'wd2', 'wd3'], lag: 0 },
};
const isLava = (r, g, b) => r > 200 && g > 80 && b < 90;
const isGlint = (r, g, b) => (b > 200 && g > 180) || (r > 230 && g > 200 && b > 120) || (r > 200 && g < 200 && b > 220);
// the rails and the ties between them, from row y0 for n rows (ties every 8 rows = every half unit)
function track(g, y0, n, th, rnd, xc, opts) {
  opts = opts || {};
  const tie = th.tie, X = u => fx(u + (xc || 0));
  for (let y = y0; y < y0 + n; y += 8) {
    if (opts.broken && rnd() < 0.55) continue;
    const jit = (rnd() - 0.5) * 0.12, w = 1.3 + (rnd() - 0.5) * 0.1;
    g.fillStyle = col('ink'); g.fillRect(X(-w + jit) - 1, y + 1, (w * 2) * TPU + 2, 5);
    g.fillStyle = col(tie[(rnd() * tie.length) | 0]); g.fillRect(X(-w + jit), y + 1, (w * 2) * TPU, 4);
    g.fillStyle = col(tie[tie.length - 1]); g.fillRect(X(-w + jit), y + 1, (w * 2) * TPU, 1);
    g.fillStyle = col('wd0'); g.fillRect(X(-w + jit) + 4 + rnd() * 20, y + 3, 6, 1);
    // spikes and plates where the rails cross
    for (const sd of [-1, 1]) { g.fillStyle = col('fe1'); g.fillRect(X(sd * RAIL) - 5, y + 1, 10, 4); g.fillStyle = col('fe3'); g.fillRect(X(sd * RAIL) - 4, y + 2, 2, 1); g.fillRect(X(sd * RAIL) + 3, y + 2, 2, 1); }
  }
  if (opts.norail) return;
  for (const sd of [-1, 1]) {
    const x = X(sd * RAIL);
    g.fillStyle = col('fe0'); g.fillRect(x - 3, y0, 6, n);
    g.fillStyle = col('fe2'); g.fillRect(x - 2, y0, 4, n);
    g.fillStyle = col('fe5'); g.fillRect(x - 1, y0, 2, n);
    g.fillStyle = col('rs1'); for (let y = y0; y < y0 + n; y += 2) if (rnd() < 0.12) g.fillRect(x + (rnd() < 0.5 ? -2 : 1), y, 1, 2);
  }
  // fishplates every 4 segments
  for (let y = y0; y < y0 + n; y += 64) for (const sd of [-1, 1]) { g.fillStyle = col('fe1'); g.fillRect(X(sd * RAIL) - 4, y + 30, 8, 6); g.fillStyle = col('fe4'); g.fillRect(X(sd * RAIL) - 4, y + 31, 1, 1); g.fillRect(X(sd * RAIL) + 3, y + 33, 1, 1); }
}
function floorTex(th, kind, seed) {
  const c = C(FW, FH), g = c.getContext('2d'), rnd = rndOf(seed);
  if (kind === 'bed' || kind === 'station' || kind === 'goal') {
    // the floor of the drift: rock and dust, darker toward the walls, chips of ore
    g.fillStyle = col(th.floor[0]); g.fillRect(0, 0, FW, FH);
    speck(g, 0, FW, 0, FH, 900, th.floor, rnd, 2, 7);
    speck(g, 0, FW, 0, FH, 120, th.grav, rnd, 1, 3);
    for (let i = 0; i < 18; i++) { const x = rnd() * FW, y = rnd() * FH; g.fillStyle = col(th.vein[(rnd() * 2) | 0]); g.fillRect(x, y, 2 + rnd() * 3, 2); }
    // a puddle or two catching the lamps, a gutter
    for (let i = 0; i < 2; i++) { const u = (rnd() < 0.5 ? -1 : 1) * (2.2 + rnd() * 3), y = rnd() * FH; g.fillStyle = col(th === THEME.magma ? 'rk0' : 'nt1'); g.beginPath(); g.ellipse(fx(u), y, 10 + rnd() * 12, 4 + rnd() * 3, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = col(th === THEME.magma ? 'f1' : 'ic2'); g.fillRect(fx(u) - 5, y - 1, 7, 1); }
    // the ballast bed under the track
    g.fillStyle = col(th.grav[0]); g.fillRect(fx(-1.7), 0, 3.4 * TPU, FH);
    speck(g, fx(-1.7), fx(1.7), 0, FH, 700, th.grav, rnd, 1.5, 3.5);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(fx(-1.75), 0, 3, FH); g.fillRect(fx(1.75) - 3, 0, 3, FH);
    track(g, 0, FH, th, rnd);
    if (kind === 'station' || kind === 'goal') {
      // the platform boards each side
      for (const sd of [-1, 1]) {
        const a = sd < 0 ? fx(-6) : fx(2.1), b = sd < 0 ? fx(-2.1) : fx(6);
        g.fillStyle = col('wd2'); g.fillRect(a, 0, b - a, FH);
        for (let y = 0; y < FH; y += 6) { g.fillStyle = col(rnd() < 0.5 ? 'wd3' : 'wd2'); g.fillRect(a, y, b - a, 5); g.fillStyle = col('wd1'); g.fillRect(a, y + 5, b - a, 1); }
        g.fillStyle = col('gd2'); g.fillRect(sd < 0 ? b - 4 : a, 0, 4, FH); g.fillStyle = col('ink'); g.fillRect(sd < 0 ? b - 6 : a + 4, 0, 2, FH);
      }
    }
  } else if (kind === 'deck' || kind === 'broken') {
    // a trestle's deck: the ties and the rails only, and the stringers under the rails; the gaps between are open
    const br = kind === 'broken';
    if (!br) for (const sd of [-1, 1]) { g.fillStyle = col('wd1'); g.fillRect(fx(sd * RAIL) - 6, 0, 12, FH); g.fillStyle = col('wd2'); g.fillRect(fx(sd * RAIL) - 5, 0, 10, FH); }
    track(g, 0, FH, th, rnd, 0, { broken: br, norail: br });
    if (!br) for (const sd of [-1, 1]) { g.fillStyle = col('wd1'); g.fillRect(fx(sd * DECK) - (sd < 0 ? 0 : 4), 0, 4, FH); g.fillStyle = col('wd3'); g.fillRect(fx(sd * DECK) - (sd < 0 ? 0 : 4), 0, 4, 1); }
    if (br) {   // bent rail ends and splinters at the near and far edge of a gap
      for (const sd of [-1, 1]) for (const y of [2, FH - 18]) { g.fillStyle = col('fe2'); g.save(); g.translate(fx(sd * RAIL), y); g.rotate(sd * 0.4); g.fillRect(-2, 0, 4, 14); g.fillStyle = col('fe5'); g.fillRect(-1, 0, 1, 14); g.restore(); }
    }
  }
  return texOf(c, th.ore === 'lava' ? isLava : null);
}
// the fork hall's floor: one track splitting into two that run out to ±FORK_S, FORK_L segments long (not repeated)
function forkTex(th, seed) {
  const H0 = FORK_L * 16, c = C(FW, H0), g = c.getContext('2d'), rnd = rndOf(seed);
  g.fillStyle = col(th.floor[0]); g.fillRect(0, 0, FW, H0);
  speck(g, 0, FW, 0, H0, 3600, th.floor, rnd, 2, 7);
  speck(g, 0, FW, 0, H0, 500, th.grav, rnd, 1, 3);
  const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const xAt = (row, sd) => sd * FORK_S * sm((row / 16 - 2) / (FORK_L - 6));
  // the two ballast beds
  for (const sd of [-1, 1]) for (let y = 0; y < H0; y++) { const x = fx(xAt(y, sd)); g.fillStyle = col(th.grav[(y * 7 + sd) % 3 === 0 ? 1 : 0]); g.fillRect(x - 1.7 * TPU, y, 3.4 * TPU, 1); }
  speck(g, fx(-6), fx(6), 0, H0, 1800, th.grav, rnd, 1, 2.5);
  for (const sd of [-1, 1]) for (let y = 0; y < H0; y += 8) {
    const x = fx(xAt(y, sd)), w = 1.3 * TPU;
    g.fillStyle = col('ink'); g.fillRect(x - w - 1, y + 1, w * 2 + 2, 5); g.fillStyle = col(th.tie[(rnd() * 3) | 0]); g.fillRect(x - w, y + 1, w * 2, 4); g.fillStyle = col(th.tie[2]); g.fillRect(x - w, y + 1, w * 2, 1);
  }
  for (const sd of [-1, 1]) for (const r of [-1, 1]) for (let y = 0; y < H0; y++) {
    const x = fx(xAt(y, sd) + r * RAIL);
    g.fillStyle = col('fe0'); g.fillRect(x - 3, y, 6, 1); g.fillStyle = col('fe2'); g.fillRect(x - 2, y, 4, 1); g.fillStyle = col('fe5'); g.fillRect(x - 1, y, 2, 1);
  }
  // the frog where they part and the switch's blades
  g.fillStyle = col('fe1'); g.fillRect(fx(-0.4), 40, 0.8 * TPU, 40); g.fillStyle = col('fe4'); g.fillRect(fx(-0.1), 44, 2, 30);
  return texOf(c);
}
// a yard: three lines side by side (-LS, 0, +LS), repeated every 8 segments
function yardTex(th, seed) {
  const c = C(FW, FH), g = c.getContext('2d'), rnd = rndOf(seed);
  g.fillStyle = col(th.floor[0]); g.fillRect(0, 0, FW, FH);
  speck(g, 0, FW, 0, FH, 900, th.floor, rnd, 2, 7);
  speck(g, 0, FW, 0, FH, 120, th.grav, rnd, 1, 3);
  for (const L of [-LS, 0, LS]) {
    g.fillStyle = col(th.grav[0]); g.fillRect(fx(L - 1.6), 0, 3.2 * TPU, FH);
    speck(g, fx(L - 1.6), fx(L + 1.6), 0, FH, 500, th.grav, rnd, 1.5, 3.5);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(fx(L - 1.65), 0, 3, FH); g.fillRect(fx(L + 1.65) - 3, 0, 3, FH);
    track(g, 0, FH, th, rnd, L);
  }
  return texOf(c, th.ore === 'lava' ? isLava : null);
}
// the turnouts into a yard (out: the other way round): the middle line straight on, the two side lines leaving it
function yardEndTex(th, seed, out) {
  const H0 = YIN * 16, c = C(FW, H0), g = c.getContext('2d'), rnd = rndOf(seed);
  const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const xAt = (row, sd) => { const r = out ? H0 - 1 - row : row; return sd * LS * sm((r / 16 - 2) / (YIN - 6)); };
  g.fillStyle = col(th.floor[0]); g.fillRect(0, 0, FW, H0);
  speck(g, 0, FW, 0, H0, 3000, th.floor, rnd, 2, 7);
  speck(g, 0, FW, 0, H0, 400, th.grav, rnd, 1, 3);
  for (const sd of [-1, 0, 1]) for (let y = 0; y < H0; y++) { const x = fx(xAt(y, sd)); g.fillStyle = col(th.grav[(y * 7 + sd + 3) % 3 === 0 ? 1 : 0]); g.fillRect(x - 1.6 * TPU, y, 3.2 * TPU, 1); }
  speck(g, fx(-5), fx(5), 0, H0, 1400, th.grav, rnd, 1, 2.5);
  for (const sd of [-1, 0, 1]) for (let y = 0; y < H0; y += 8) {
    if (sd && Math.abs(xAt(y, sd)) < 1.0) continue;   // one set of ties where they still lie together
    const x = fx(xAt(y, sd)), w = 1.3 * TPU;
    g.fillStyle = col('ink'); g.fillRect(x - w - 1, y + 1, w * 2 + 2, 5); g.fillStyle = col(th.tie[(rnd() * 3) | 0]); g.fillRect(x - w, y + 1, w * 2, 4); g.fillStyle = col(th.tie[2]); g.fillRect(x - w, y + 1, w * 2, 1);
  }
  for (const sd of [-1, 0, 1]) for (const r of [-1, 1]) for (let y = 0; y < H0; y++) {
    const x = fx(xAt(y, sd) + r * RAIL);
    g.fillStyle = col('fe0'); g.fillRect(x - 3, y, 6, 1); g.fillStyle = col('fe2'); g.fillRect(x - 2, y, 4, 1); g.fillStyle = col('fe5'); g.fillRect(x - 1, y, 2, 1);
  }
  // the frogs where the lines part
  for (const sd of [-1, 1]) { const y = out ? H0 - 96 : 56; g.fillStyle = col('fe1'); g.fillRect(fx(sd * 0.9) - 4, y, 8, 40); g.fillStyle = col('fe4'); g.fillRect(fx(sd * 0.9) - 1, y + 4, 2, 30); }
  return texOf(c);
}
function wallTex(th, seed, kind) {
  const c = C(WWW, WWH), g = c.getContext('2d'), rnd = rndOf(seed);
  // rock strata, darker low down, veins of ore
  for (let y = 0; y < WWH; y++) { g.fillStyle = col(th.rock[Math.min(3, ((y / 32) | 0 + ((Math.sin(y * 0.3) > 0.7) ? 1 : 0)) % 4)]); g.fillRect(0, WWH - 1 - y, WWW, 1); }
  for (let i = 0; i < 260; i++) { const x = rnd() * WWW, y = rnd() * WWH, w = 4 + rnd() * 14, h = 3 + rnd() * 7; g.fillStyle = col(th.rock[(rnd() * 4) | 0]); g.beginPath(); g.ellipse(x, y, w, h, rnd() * 3, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - w * 0.6, y + h * 0.6, w * 1.2, 1); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x - w * 0.5, y - h * 0.6, w, 1); }
  for (let i = 0; i < 5; i++) {
    let x = rnd() * WWW, y = 30 + rnd() * 80; const cc = th.vein[(rnd() * th.vein.length) | 0];
    for (let k = 0; k < 40; k++) { g.fillStyle = col(cc); g.fillRect(x, y, 2 + (k % 3 === 0 ? 1 : 0), 2); x += 1 + rnd() * 2; y += (rnd() - 0.5) * 3; if (x > WWW) x -= WWW; }
  }
  for (let i = 0; i < 30; i++) { g.fillStyle = col(th.vein[(rnd() * th.vein.length) | 0]); g.fillRect(rnd() * WWW, 20 + rnd() * 100, 2, 2); }
  if (th.lag && kind !== 'hall') {
    // timber lagging boards behind the sets in the copper drifts, from the floor to 2.6 up
    for (let x = 0; x < WWW; x += 16) {
      for (let y = WWH - 42; y < WWH - 2; y += 6) { g.fillStyle = col(rnd() < 0.4 ? 'wd2' : 'wd1'); g.fillRect(x + 2, y, 13 + (rnd() < 0.2 ? -6 : 0), 5); g.fillStyle = col('wd0'); g.fillRect(x + 2, y + 5, 13, 1); }
    }
  }
  if (th.ore === 'cr') for (let i = 0; i < 16; i++) { const x = rnd() * WWW, y = 10 + rnd() * 100; g.fillStyle = col(rnd() < 0.6 ? 'cr4' : 'vi4'); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y - 7 - rnd() * 8); g.lineTo(x + 6, y); g.fill(); }
  if (th.ore === 'ice') { for (let x = 0; x < WWW; x += 3) { const l = 4 + rnd() * 16; g.fillStyle = col(rnd() < 0.5 ? 'ic4' : 'ic3'); g.fillRect(x, 0, 2, l); } }
  if (th.ore === 'lava') for (let i = 0; i < 4; i++) { let x = rnd() * WWW, y = 50 + rnd() * 70; for (let k = 0; k < 30; k++) { g.fillStyle = col(k % 4 ? 'f2' : 'f4'); g.fillRect(x, y, 2, 2); x += 1 + rnd() * 2; y += (rnd() - 0.3) * 3; } }
  if (th.ore === 'gd') for (let i = 0; i < 40; i++) { g.fillStyle = col(rnd() < 0.5 ? 'gd3' : 'gd4'); g.fillRect(rnd() * WWW, rnd() * WWH, 2, 2); }
  // where the wall meets the floor: rubble and dark
  for (let x = 0; x < WWW; x += 3) { g.fillStyle = col(th.rock[0]); g.fillRect(x, WWH - 4 - rnd() * 5, 4, 9); }
  return texOf(c, th.ore === 'lava' ? isLava : isGlint);
}
function ceilTex(th, seed) {
  const c = C(FW, FH), g = c.getContext('2d'), rnd = rndOf(seed);
  g.fillStyle = col(th.rock[0]); g.fillRect(0, 0, FW, FH);
  speck(g, 0, FW, 0, FH, 700, th.rock, rnd, 3, 9);
  if (th.lag) {   // lagging boards across the roof between the sets
    for (let y = 0; y < FH; y += 5) { g.fillStyle = col(rnd() < 0.5 ? 'wd1' : 'wd2'); g.fillRect(fx(-3.4), y, 6.8 * TPU, 4); g.fillStyle = col('wd0'); g.fillRect(fx(-3.4), y + 4, 6.8 * TPU, 1); if (rnd() < 0.1) { g.fillStyle = col('rk0'); g.fillRect(fx(-3.4 + rnd() * 6), y, 10, 4); } }
  }
  for (let i = 0; i < 20; i++) { g.fillStyle = col(th.vein[(rnd() * th.vein.length) | 0]); g.fillRect(rnd() * FW, rnd() * FH, 2, 2); }
  if (th.ore === 'ice') for (let i = 0; i < 30; i++) { g.fillStyle = col('ic4'); g.fillRect(rnd() * FW, rnd() * FH, 3, 3); }
  return texOf(c, isGlint);
}
function deepTex(kind, seed) {
  const c = C(DWW, DWH), g = c.getContext('2d'), rnd = rndOf(seed), X = u => DWW / 2 + u * TPU;
  if (kind === 'canyon') {
    // the canyon floor far below: red sand, scrub, a river glinting with the sunset
    g.fillStyle = col('ms1'); g.fillRect(0, 0, DWW, DWH); speck(g, 0, DWW, 0, DWH, 2400, ['ms0', 'ms1', 'ms2', 'ms3'], rnd, 2, 8);
    for (let i = 0; i < 90; i++) { g.fillStyle = col(rnd() < 0.5 ? 'gr1' : 'gr2'); g.beginPath(); g.ellipse(rnd() * DWW, rnd() * DWH, 3 + rnd() * 5, 2 + rnd() * 3, 0, 0, Math.PI * 2); g.fill(); }
    for (let y = 0; y < DWH; y++) { const x = X(-4 + Math.sin(y / DWH * Math.PI * 2) * 3); g.fillStyle = col('sk2'); g.fillRect(x - 40, y, 80, 1); g.fillStyle = col(rnd() < 0.3 ? 'sk5' : 'sk3'); g.fillRect(x - 20 + rnd() * 30, y, 6 + rnd() * 14, 1); }
  } else if (kind === 'lake') {
    g.fillStyle = col('nt1'); g.fillRect(0, 0, DWW, DWH);
    for (let i = 0; i < 900; i++) { g.fillStyle = col(rnd() < 0.6 ? 'nt2' : 'cr1'); g.fillRect(rnd() * DWW, rnd() * DWH, 6 + rnd() * 24, 1); }
    for (let i = 0; i < 160; i++) { g.fillStyle = col(rnd() < 0.5 ? 'cr4' : 'vi3'); g.fillRect(rnd() * DWW, rnd() * DWH, 2 + rnd() * 6, 1); }
  } else if (kind === 'lava') {
    g.fillStyle = col('f1'); g.fillRect(0, 0, DWW, DWH);
    for (let i = 0; i < 300; i++) { const x = rnd() * DWW, y = rnd() * DWH; g.fillStyle = col(rnd() < 0.5 ? 'f2' : 'f3'); g.beginPath(); g.ellipse(x, y, 10 + rnd() * 30, 3 + rnd() * 6, 0, 0, Math.PI * 2); g.fill(); }
    for (let i = 0; i < 160; i++) { const x = rnd() * DWW, y = rnd() * DWH; g.fillStyle = col('rk0'); g.beginPath(); g.ellipse(x, y, 4 + rnd() * 14, 2 + rnd() * 4, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = col('ms0'); g.fillRect(x - 3, y - 1, 6, 1); }
    for (let i = 0; i < 200; i++) { g.fillStyle = col('f4'); g.fillRect(rnd() * DWW, rnd() * DWH, 2 + rnd() * 5, 1); }
    for (let i = 0; i < 40; i++) { g.fillStyle = col('f5'); g.fillRect(rnd() * DWW, rnd() * DWH, 2, 1); }
  } else if (kind === 'crevasse') {
    g.fillStyle = col('nt1'); g.fillRect(0, 0, DWW, DWH); speck(g, 0, DWW, 0, DWH, 1500, ['nt1', 'nt2', 'ic0', 'ic1'], rnd, 3, 10);
    for (let i = 0; i < 200; i++) { g.fillStyle = col('ic2'); g.fillRect(rnd() * DWW, rnd() * DWH, 3, 2); }
  } else if (kind === 'gold') {
    g.fillStyle = col('rk2'); g.fillRect(0, 0, DWW, DWH); speck(g, 0, DWW, 0, DWH, 2200, ['rk2', 'rk3', 'gd0', 'gd1'], rnd, 2, 9);
    for (let i = 0; i < 300; i++) { g.fillStyle = col(rnd() < 0.5 ? 'gd3' : 'gd4'); g.fillRect(rnd() * DWW, rnd() * DWH, 2, 2); }
  } else {   // a pit: rubble and the dark
    g.fillStyle = col('rk0'); g.fillRect(0, 0, DWW, DWH); speck(g, 0, DWW, 0, DWH, 2000, ['rk0', 'rk1', 'ink'], rnd, 2, 9);
  }
  return texOf(c, kind === 'lava' ? isLava : kind === 'lake' || kind === 'gold' ? isGlint : null);
}
// a cavern's open floor (no rails beside it): rock with stalagmite stumps, pools; per theme
function caveFloorTex(th, seed) {
  const c = C(DWW, DWH), g = c.getContext('2d'), rnd = rndOf(seed), X = u => DWW / 2 + u * TPU;
  g.fillStyle = col(th.floor[0]); g.fillRect(0, 0, DWW, DWH); speck(g, 0, DWW, 0, DWH, 3000, th.floor.concat(th.rock), rnd, 2, 10);
  for (let i = 0; i < 60; i++) { g.fillStyle = col(th.vein[(rnd() * th.vein.length) | 0]); g.fillRect(rnd() * DWW, rnd() * DWH, 2 + rnd() * 3, 2); }
  g.fillStyle = col(th.grav[0]); g.fillRect(X(-1.7), 0, 3.4 * TPU, DWH);
  return texOf(c, th.ore === 'lava' ? isLava : isGlint);
}
const TEXC = {};
function textures(theme) {
  if (TEXC[theme]) return TEXC[theme];
  const th = THEME[theme], s = { copper: 11, crystal: 23, magma: 37, ice: 51, gold: 67 }[theme];
  const T = {
    floor: { bed: floorTex(th, 'bed', s), deck: floorTex(th, 'deck', s + 1), broken: floorTex(th, 'broken', s + 2), station: floorTex(th, 'station', s + 3), fork: forkTex(th, s + 4), cave: caveFloorTex(th, s + 5), yard: yardTex(th, s + 10), yardIn: yardEndTex(th, s + 12, false), yardOut: yardEndTex(th, s + 13, true) },
    wall: { tun: wallTex(th, s + 6, 'tun'), hall: wallTex(th, s + 7, 'hall') },
    ceil: ceilTex(th, s + 8),
    deep: {},
  };
  for (const k of ['canyon', 'lake', 'lava', 'crevasse', 'gold', 'pit']) T.deep[k] = null;
  T.deepOf = k => T.deep[k] || (T.deep[k] = deepTex(k, s + 9 + k.length));
  return TEXC[theme] = T;
}

/* ---------------- the space round the rails ---------------- */
// per environment: walls (left, right), ceiling, drop under the deck, floor texture, the deep's texture, the backdrop
const ENV = {
  tun: { wl: 3.0, wr: 3.0, ch: 4.4, dp: 0, fl: 'bed', wt: 'tun', bk: 'dark' },
  low: { wl: 2.8, wr: 2.8, ch: 3.7, dp: 0, fl: 'bed', wt: 'tun', bk: 'dark' },
  hall: { wl: 7.4, wr: 7.4, ch: 7.6, dp: 0, fl: 'bed', wt: 'hall', bk: 'dark' },
  cave: { wl: 0, wr: 0, ch: 0, dp: 0, fl: 'bed', bk: 'cave' },
  pit: { wl: 3.0, wr: 3.0, ch: 4.4, dp: 7, fl: 'deck', dk: 'pit', wt: 'tun', bk: 'dark' },
  bridge: { wl: 0, wr: 0, ch: 0, dp: 12, fl: 'deck', bk: 'cave' },
  open: { wl: 0, wr: 0, ch: 0, dp: 0, fl: 'bed', bk: 'sky' },
  tres: { wl: 0, wr: 0, ch: 0, dp: 16, fl: 'deck', bk: 'sky' },
  station: { wl: 6.4, wr: 6.4, ch: 6.0, dp: 0, fl: 'station', wt: 'hall', bk: 'dark' },
  yard: { wl: 6.8, wr: 6.8, ch: 6.4, dp: 0, fl: 'yard', wt: 'hall', bk: 'dark' },     // a switchyard gallery: three lines
  yardC: { wl: 0, wr: 0, ch: 0, dp: 0, fl: 'yard', bk: 'cave' },                      // … across a cavern floor
  yardO: { wl: 0, wr: 0, ch: 0, dp: 0, fl: 'yard', bk: 'sky' },                       // … out under the sky
};
// per theme: the light of the place, the deep's texture under bridges, the cavern and sky backdrops, the haze
const LOOK = {
  copper: { amb: [26, 20, 18], cave: [40, 32, 30], sky: [200, 150, 130], deep: 'canyon', bdeep: 'lake', cavebk: 'copper', skybk: 'sunset', fog: [8, 6, 6], fogS: [120, 70, 80], lamp: [255, 160, 70] },
  crystal: { amb: [22, 30, 58], cave: [44, 60, 110], sky: [80, 100, 140], deep: 'lake', bdeep: 'lake', cavebk: 'crystal', skybk: 'crystal', fog: [6, 8, 22], fogS: [20, 30, 70], lamp: [150, 200, 255] },
  magma: { amb: [44, 20, 12], cave: [110, 44, 20], sky: [140, 60, 30], deep: 'lava', bdeep: 'lava', cavebk: 'magma', skybk: 'magma', fog: [20, 6, 4], fogS: [90, 30, 14], lamp: [255, 120, 50] },
  ice: { amb: [30, 42, 64], cave: [50, 70, 100], sky: [90, 120, 160], deep: 'crevasse', bdeep: 'crevasse', cavebk: 'ice', skybk: 'aurora', fog: [8, 12, 24], fogS: [20, 34, 60], lamp: [200, 230, 255] },
  gold: { amb: [44, 34, 18], cave: [90, 70, 34], sky: [220, 180, 150], deep: 'gold', bdeep: 'gold', cavebk: 'gold', skybk: 'dawn', fog: [14, 10, 4], fogS: [80, 60, 30], lamp: [255, 210, 110] },
};

/* =====================================================================================================
   the shafts. A script is a list of blocks:
     { e: env, n: segments, c: curve ('st' straight, 'g' gentle, 'w' winding, 'L'/'R' a sharp turn in the middle),
       s: the drop a segment (negative = down; 'roll' rolling), p: patterns placed along it (see PAT) }
     { fork: [[blocks], [blocks]], sign: ['GEMS', 'SAFE'] } · { cp: 1 } a station (checkpoint) · { goal: 1 }
   ===================================================================================================== */
const STAGES = [
  { key: 'copper', name: 'COPPER HOLLOW', time: 26, cps: [15, 19], hint: 1, script: [
    { e: 'tun', n: 70, c: 'st', s: -0.03, p: ['gl'] },
    { e: 'tun', n: 230, c: 'g', s: -0.05, p: ['gw', 'rk', 'gs', 'bm', 'ga', 'rk', 'gl'] },
    { fork: [[{ e: 'cave', n: 170, c: 'g', s: -0.04, p: ['gw', 'bt', 'ga', 'dm', 'rk', 'gs'] }], [{ e: 'tun', n: 140, c: 'st', s: -0.04, p: ['gl', 'tm', 'gs', 'rk'] }]], sign: ['GEMS', 'SAFE'] },
    { e: 'tun', n: 120, c: 'R', s: -0.06, p: ['gl', 'bm', 'gw'] },
    { cp: 1 },
    { e: 'tres', n: 300, c: 'g', s: -0.03, p: ['gl', 'gp', 'ga', 'gw', 'gp', 'dm', 'gs', 'gp'] },
    { yard: 1, e: 'yard', n: 160, s: -0.03, p: ['W-G', '-WT', 'RWG', '?', '?'] },
    { cp: 1 },
    { e: 'tun', n: 260, c: 'L', s: -0.07, p: ['gl', 'rk', 'gs', 'bm', 'gp', 'ga', 'gw', 'cr'] },
    { yard: 1, e: 'yardC', n: 150, s: -0.04, p: ['?', '?', '?', '?'] },
    { e: 'tun', n: 60, c: 'st', s: -0.01, p: ['gl'] },
    { goal: 1 },
  ] },
  { key: 'crystal', name: 'CRYSTAL GROTTO', time: 20, cps: [15, 19], hint: 1, script: [
    { e: 'tun', n: 60, c: 'st', s: -0.03, p: ['gl'] },
    { e: 'cave', n: 220, c: 'w', s: -0.04, p: ['gw', 'bt', 'gs', 'rk', 'ga', 'bm', 'gw'] },
    { e: 'bridge', n: 240, c: 'g', s: -0.02, p: ['gl', 'gp', 'ga', 'cr', 'gw', 'dm', 'gp'] },
    { cp: 1 },
    { fork: [[{ e: 'tun', n: 200, c: 'w', s: -0.05, p: ['gw', 'bm', 'fr', 'dm', 'rk', 'bt', 'gs', 'ga'] }], [{ e: 'tun', n: 160, c: 'g', s: -0.05, p: ['gl', 'tm', 'rk', 'gs', 'bm'] }]], sign: ['GEMS', 'SAFE'] },
    { e: 'low', n: 160, c: 'R', s: -0.06, p: ['bm', 'gl', 'bm', 'bt', 'ga'] },
    { cp: 1 },
    { yard: 1, e: 'yardC', n: 150, s: -0.04, p: ['?', '?', '?', '?', '?'] },
    { e: 'bridge', n: 180, c: 'L', s: -0.04, p: ['gl', 'gp', 'gw', 'gp', 'dm'] },
    { yard: 1, e: 'yard', n: 130, s: -0.05, p: ['?', '?', '?', '?'] },
    { e: 'tun', n: 60, c: 'st', s: -0.01, p: ['gl'] },
    { goal: 1 },
  ] },
  { key: 'magma', name: 'MAGMA WORKS', time: 17, cps: [16, 16], script: [
    { e: 'tun', n: 60, c: 'st', s: -0.03, p: ['gl'] },
    { yard: 1, e: 'yard', n: 150, s: -0.04, p: ['?', '?', '?', '?', '?'] },
    { e: 'bridge', n: 260, c: 'w', s: -0.03, p: ['gl', 'gy', 'gp', 'fb', 'ga', 'gy', 'dm', 'cr', 'gp'] },
    { cp: 1 },
    { fork: [[{ e: 'bridge', n: 190, c: 'g', s: -0.04, p: ['gw', 'gy', 'gp', 'dm', 'fb', 'cr', 'ga'] }], [{ e: 'tun', n: 160, c: 'g', s: -0.05, p: ['gl', 'tm', 'fb', 'rk', 'gs'] }]], sign: ['GEMS', 'SAFE'] },
    { e: 'tun', n: 200, c: 'L', s: -0.06, p: ['bm', 'gw', 'fr', 'rk', 'fb', 'bt', 'gs'] },
    { cp: 1 },
    { yard: 1, e: 'yardC', n: 170, s: -0.04, p: ['?', '?', '?', '?', '?', '?'] },
    { e: 'tun', n: 140, c: 'R', s: -0.07, p: ['gl', 'bm', 'rk', 'gp', 'gw'] },
    { e: 'bridge', n: 200, c: 'g', s: -0.04, p: ['gw', 'gy', 'fb', 'gp', 'ga', 'cr', 'gp'] },
    { e: 'tun', n: 60, c: 'st', s: -0.01, p: ['gl'] },
    { goal: 1 },
  ] },
  { key: 'ice', name: 'GLACIER VEIN', time: 20, cps: [14, 16], script: [
    { e: 'tun', n: 60, c: 'st', s: -0.03, p: ['gl'] },
    { e: 'tun', n: 200, c: 'w', s: -0.05, p: ['gw', 'ic', 'rk', 'gs', 'bm', 'ic', 'ga'] },
    { e: 'tres', n: 280, c: 'g', s: -0.03, p: ['gl', 'gp', 'bt', 'ga', 'gp', 'dm', 'gw', 'cr', 'gp'] },
    { cp: 1 },
    { yard: 1, e: 'yardC', n: 150, s: -0.04, p: ['?', '?', '?', '?', '?'] },
    { fork: [[{ e: 'tun', n: 200, c: 'w', s: -0.06, p: ['ic', 'gw', 'cr', 'dm', 'bm', 'ga', 'rk', 'bt'] }], [{ e: 'tun', n: 160, c: 'g', s: -0.05, p: ['gl', 'tm', 'ic', 'gs', 'rk'] }]], sign: ['GEMS', 'SAFE'] },
    { cp: 1 },
    { e: 'tres', n: 200, c: 'L', s: -0.04, p: ['gw', 'gp', 'cr', 'gp', 'ga', 'dm'] },
    { e: 'tun', n: 140, c: 'R', s: -0.07, p: ['gl', 'ic', 'bm', 'rk'] },
    { yard: 1, e: 'yard', n: 150, s: -0.05, p: ['?', '?', '?', '?', '?', '?'] },
    { e: 'tun', n: 60, c: 'st', s: -0.01, p: ['gl'] },
    { goal: 1 },
  ] },
  { key: 'gold', name: 'MOTHER LODE', time: 18, cps: [15, 23], script: [
    { e: 'tun', n: 60, c: 'st', s: -0.03, p: ['gl'] },
    { yard: 1, e: 'yardC', n: 170, s: -0.04, p: ['?', '?', '?', '?', '?', '?'] },
    { fork: [[{ e: 'bridge', n: 210, c: 'g', s: -0.04, p: ['gw', 'gp', 'dm', 'cr', 'ga', 'gp', 'dm'] }], [{ e: 'tun', n: 170, c: 'g', s: -0.05, p: ['gl', 'tm', 'bm', 'rk', 'gs', 'fr'] }]], sign: ['GEMS', 'SAFE'] },
    { e: 'tun', n: 200, c: 'w', s: -0.06, p: ['bm', 'gw', 'fr', 'cr', 'rk', 'bt', 'gs', 'bm'] },
    { cp: 1 },
    { e: 'bridge', n: 260, c: 'w', s: -0.03, p: ['gl', 'gp', 'ga', 'cr', 'gw', 'gp', 'dm', 'bt', 'gp'] },
    { e: 'low', n: 160, c: 'L', s: -0.07, p: ['bm', 'gl', 'bm', 'rk', 'fr'] },
    { cp: 1 },
    { yard: 1, e: 'yard', n: 190, s: -0.05, p: ['?', '?', '?', '?', '?', '?', '?'] },
    { e: 'tun', n: 140, c: 'R', s: -0.08, p: ['gl', 'gp', 'bm', 'rk', 'gw'] },
    { e: 'bridge', n: 220, c: 'g', s: -0.05, p: ['gw', 'gp', 'fr', 'dm', 'gp', 'ga', 'rk'] },
    { e: 'tun', n: 60, c: 'st', s: -0.01, p: ['gl'] },
    { goal: 1 },
  ] },
];
// the training line (tut.js): built as it is ridden, one part after another (the plan); a lesson's part comes round again
// until the lesson is done, then a quiet stretch and the next lesson's part. Parts only ever get added at the far end, so
// what the cart has seen never changes (every block keeps its seed by its place in the plan)
const TRAIN_PARTS = {
  lead: { e: 'tun', n: 56, c: 'st', s: 0, p: [] },
  quiet: { e: 'tun', n: 50, c: 'st', s: 0, p: ['gl'] },
  side: { e: 'tun', n: 96, c: 'st', s: 0, p: ['gs', 'gs'] },
  rock: { e: 'tun', n: 96, c: 'g', s: 0, p: ['rk', 'rk'] },
  gap: { e: 'pit', n: 70, c: 'st', s: 0, p: ['gpT'] },
  duck: { e: 'tun', n: 110, c: 'st', s: 0, p: ['bm', 'bt', 'bm'] },
  curve: { e: 'tun', n: 100, c: 'R', s: 0, p: ['gl'] },
  yard: { yard: 1, e: 'yard', n: 120, s: 0, p: ['GWG', 'WGW', 'GWG', 'WGW'] },   // a wagon on the line it is on at every gate
  fork: { fork: [[{ e: 'tun', n: 70, c: 'g', s: 0, p: ['gl'] }], [{ e: 'tun', n: 70, c: 'g', s: 0, p: ['gs'] }]], sign: ['GEMS', 'SAFE'] },
  rush: { e: 'tun', n: 110, c: 'st', s: 0, p: ['rk', 'rk', 'rk'] },
  end: { goal: 1 },
};
const trainOf = plan => ({ key: 'copper', name: 'PRACTICE SPUR', time: 99, cps: [], hint: 1, script: plan.map(k => TRAIN_PARTS[k]) });

/* ---------------- what the patterns put on the line (from z0; return the segments used) ---------------- */
// items: { id, i, x, y, k } gems ('rb' 100 · 'em' 200 · 'cr' 300 · 'dm' 1000 · 'gd' 50), 'tm' a pocket watch (+3 sec)
// hazards: { k, i, ... } 'rock' (jump), 'beam' (duck), 'bats' (duck), 'gap' (jump; len), 'crumble' (jump; len, falls in
// as the cart comes), 'fall' (a rock drops onto the rails ahead), 'fire' (a fireball arcs over: duck), 'geyser' (a lava
// spout on the deck: jump it or pass while it is down), 'icicle' (drops from the roof onto the rails)
const GEMK = ['rb', 'rb', 'em', 'rb', 'em', 'cr'];
const PAT = {
  gl(b, z) { for (let k = 0; k < 7; k++) b.item(z + k * 2.2, 0, 0.95, GEMK[(b.rnd() * 4) | 0]); return 18; },
  gw(b, z) { for (let k = 0; k < 9; k++) b.item(z + k * 2.4, Math.round(Math.sin(k * 0.8 + b.rnd()) * 1.4) * 0.6 * 1.6, 0.95, GEMK[(b.rnd() * 6) | 0]); return 24; },
  gs(b, z) { const sd = b.rnd() < 0.5 ? -1 : 1; for (let k = 0; k < 5; k++) b.item(z + k * 2.4, sd * 1.25, 1.05, k === 4 ? 'cr' : 'em'); return 14; },
  ga(b, z) { for (let k = 0; k < 7; k++) { const t = k / 6; b.item(z + 2 + k * 1.9, 0, 1.0 + Math.sin(t * Math.PI) * 1.9, k === 3 ? 'cr' : 'rb'); } b.hint(z + 2, 'jump'); return 18; },
  rk(b, z) { b.haz({ k: 'rock', i: z + 6, v: (b.rnd() * 3) | 0 }); b.hint(z + 6, 'jump'); for (let k = 0; k < 3; k++) b.item(z + 4 + k * 2, 0, 2.2 + (k === 1 ? 0.4 : 0), k === 1 ? 'em' : 'rb'); return 14; },
  gp(b, z) { const len = 5 + ((b.rnd() * 2) | 0); b.haz({ k: 'gap', i: z + 8, len }); b.hint(z + 8, 'jump'); for (let k = 0; k < 5; k++) { const t = k / 4; b.item(z + 6 + k * (len + 4) / 4, 0, 1.3 + Math.sin(t * Math.PI) * 1.3, 'gd'); } return 10 + len + 8; },
  gpT(b, z) { const len = 4; b.haz({ k: 'gap', i: z + 30, len }); b.hint(z + 30, 'jump'); return 50; },
  cr(b, z) { const len = 5; b.haz({ k: 'crumble', i: z + 10, len }); b.hint(z + 10, 'jump'); for (let k = 0; k < 4; k++) b.item(z + 9 + k * 2.2, 0, 1.6 + Math.sin(k / 3 * Math.PI) * 0.8, 'rb'); return 20 + len; },
  bm(b, z) { b.haz({ k: 'beam', i: z + 6 }); b.hint(z + 6, 'duck'); b.item(z + 6.5, 0, 0.55, 'cr'); return 12; },
  bt(b, z) { b.haz({ k: 'bats', i: z + 8, n: 5 + ((b.rnd() * 3) | 0) }); b.hint(z + 8, 'duck'); return 16; },
  fr(b, z) { b.haz({ k: 'fall', i: z + 10 }); b.hint(z + 10, 'jump'); return 16; },
  fb(b, z) { b.haz({ k: 'fire', i: z + 8, sd: b.rnd() < 0.5 ? -1 : 1 }); b.hint(z + 8, 'duck'); return 14; },
  gy(b, z) { b.haz({ k: 'geyser', i: z + 8, ph: (b.rnd() * 90) | 0 }); b.hint(z + 8, 'jump'); for (let k = 0; k < 3; k++) b.item(z + 7 + k, 0, 2.3, 'cr'); return 14; },
  ic(b, z) { b.haz({ k: 'icicle', i: z + 10 }); b.hint(z + 10, 'jump'); return 16; },
  dm(b, z) {
    // the big one, somewhere it takes nerve: high over a rock, or out on the side by a beam
    if (b.rnd() < 0.5) { b.haz({ k: 'rock', i: z + 6, v: 1 }); b.hint(z + 6, 'jump'); b.item(z + 6, 0, 2.7, 'dm'); }
    else { const sd = b.rnd() < 0.5 ? -1 : 1; b.item(z + 6, sd * 1.3, 1.1, 'dm'); b.haz({ k: 'beam', i: z + 12 }); b.hint(z + 12, 'duck'); }
    return 16;
  },
  tm(b, z) { b.item(z + 4, (b.rnd() < 0.5 ? -1 : 1) * 1.25, 1.05, 'tm'); return 8; },
};

/* ---------------- the yards: gates across the three lines ----------------
   A gate is a row of three (left, middle, right): W an ore wagon (too tall to jump: change lines, or RUSH through it),
   R a rock with gems over it, G a run of gems, T a pocket watch, D a diamond, B bats, - nothing. '?' picks one at random
   from the fair ones: never two wagons side by side, so one hop always reaches a clear line. */
const GATES = ['W-G', 'G-W', '-WT', 'TW-', 'WRW', 'RWG', 'GWR', 'W-W', 'BWG', 'GWB', 'WGR', 'RGW', 'DW-', '-WD', 'TRW', 'WRT'];
function yardGates(B, Y, specs, rnd) {
  const n = specs.length; if (!n) return;
  const room = Y.b - Y.a - 16, gap = room / n;
  specs.forEach((sp, k) => {
    if (sp === '?') sp = GATES[(rnd() * GATES.length) | 0];
    const z = Y.a + 10 + k * gap;
    Y.gates.push({ i: z, sp });
    [-1, 0, 1].forEach((ln, j) => {
      const x = ln * LS, c = sp[j];
      if (c === 'W') { B.haz({ k: 'wagon', i: z, x }); B.hint(z, 'lane', x); }
      else if (c === 'R') { B.haz({ k: 'rock', i: z, x, v: (rnd() * 3) | 0 }); B.hint(z, 'jump', x); for (let q = 0; q < 3; q++) B.item(z - 2 + q * 2, x, 2.2 + (q === 1 ? 0.4 : 0), q === 1 ? 'cr' : 'em'); }
      else if (c === 'G') { for (let q = 0; q < 5; q++) B.item(z - 4 + q * 2.2, x, 0.95, q === 2 ? 'cr' : GEMK[(rnd() * 4) | 0]); }
      else if (c === 'T') B.item(z, x, 1.05, 'tm');
      else if (c === 'D') B.item(z, x, 1.1, 'dm');
      else if (c === 'B') { B.haz({ k: 'bats', i: z, x, n: 4 }); B.hint(z, 'duck', x); }
    });
  });
}

/* ---------------- the builder ---------------- */
function build(si, sw, tut) {
  const st = tut ? trainOf(tut) : STAGES[si], look = LOOK[st.key];
  const Nmax = tut ? 12000 : 4200;
  const tk = {
    si, st, look, tut: !!tut, loop: !!st.loop,
    C: new Float32Array(Nmax), HD: new Float32Array(Nmax + 1), Y: new Float32Array(Nmax + 1), OF: new Float32Array(Nmax + 1),
    WL: new Float32Array(Nmax), WR: new Float32Array(Nmax), CH: new Float32Array(Nmax), DP: new Float32Array(Nmax),
    FT: [], FR: new Int32Array(Nmax), WT: [], DK: [], BK: [], ENV: [],
    AMB: new Uint16Array(Nmax * 3), OBJ: [], items: [], haz: [], forks: [], cps: [], hints: [], warn: [], yards: [], bz: [],
    goal: 0, N: 0,
  };
  let z = 0, y = 0, hd = 0, of = 0, blockN = 0;
  const lights = [];
  // one block's segments: the curve and the drop spread over it
  function run(bl, rnd, bid, seed) {
    const n = bl.n, env = ENV[bl.e], z0 = z;
    const curve = new Float32Array(n);
    if (bl.c === 'g') { const a = 0.004 + rnd() * 0.004, f = 0.03 + rnd() * 0.02, p = rnd() * 6; for (let k = 0; k < n; k++) curve[k] = Math.sin(k * f + p) * a; }
    else if (bl.c === 'w') { const a = 0.009 + rnd() * 0.004, f = 0.045 + rnd() * 0.015, p = rnd() * 6; for (let k = 0; k < n; k++) curve[k] = Math.sin(k * f + p) * a + Math.sin(k * f * 2.3) * a * 0.3; }
    else if (bl.c === 'L' || bl.c === 'R') {
      const sd = bl.c === 'R' ? 1 : -1, a0 = Math.floor(n * 0.45), len = 26;
      for (let k = 0; k < n; k++) { const t = (k - a0) / len; curve[k] = t >= 0 && t <= 1 ? sd * 0.03 * Math.sin(t * Math.PI) * 1.4 : Math.sin(k * 0.04) * 0.003; }
      tk.warn.push({ i: z0 + a0, len, sd });
    }
    // the drop: steady, eased in and out at the block's ends
    for (let k = 0; k < n; k++) {
      const i = z + k;
      const s = bl.s === 'roll' ? Math.sin(k * 0.05) * 0.06 : (bl.s || 0) * (0.75 + 0.25 * Math.sin(k * 0.06 + blockN));
      tk.C[i] = curve[k]; tk.HD[i] = hd; hd += curve[k]; tk.Y[i] = y; y += s; tk.OF[i] = of;
      tk.WL[i] = env.wl; tk.WR[i] = env.wr; tk.CH[i] = env.ch; tk.DP[i] = env.dp;
      tk.FT[i] = env.fl; tk.FR[i] = (i % 8) * 16; tk.WT[i] = env.wt || 'tun';
      tk.DK[i] = env.dk || (bl.e === 'tres' ? look.deep : bl.e === 'bridge' ? look.bdeep : 'pit');
      tk.BK[i] = env.bk === 'sky' ? look.skybk : env.bk === 'cave' ? look.cavebk : 'dark';
      tk.ENV[i] = bl.e;
      const amb = env.bk === 'sky' ? look.sky : env.bk === 'cave' ? look.cave : look.amb;
      tk.AMB[i * 3] = amb[0]; tk.AMB[i * 3 + 1] = amb[1]; tk.AMB[i * 3 + 2] = amb[2];
    }
    tk.HD[z + n] = hd; tk.Y[z + n] = y;
    // the patterns, spread along the block with room between
    const pats = bl.p || [], room = n - 12, used = pats.map(p => ({ gl: 18, gw: 24, gs: 14, ga: 18, rk: 14, gp: 24, gpT: 50, cr: 25, bm: 12, bt: 16, fr: 16, fb: 14, gy: 14, ic: 16, dm: 16, tm: 8 }[p] || 14));
    const tot = used.reduce((a, b) => a + b, 0), gap = Math.max(4, (room - tot) / Math.max(1, pats.length));
    let pz = z + 8;
    const B = mkB(rnd, bid);
    pats.forEach((p, k) => { PAT[p](B, pz); pz += used[k] + gap; });
    deco(bl, z, n, rnd, env);
    z += n; blockN++;
  }
  // the builder handle the patterns use
  function mkB(rnd, bid) {
    let n = 0;
    return {
      rnd,
      item(zz, x, yy, k) { const it = { id: bid + ':' + (n++), i: zz, x, y: yy, k }; tk.items.push(it); objAt(zz, { k: 'item', x, it }); },   // x: where standing() draws it
      haz(h) { h.id = bid + ':h' + (n++); tk.haz.push(h); if (h.k === 'gap' || h.k === 'crumble') for (let q = 0; q < h.len; q++) { const i = Math.floor(h.i) + q; tk.DP[i] = Math.max(tk.DP[i], 7); if (h.k === 'gap') tk.FT[i] = 'broken'; else tk.FT[i] = 'deck'; if (!tk.DP0) tk.DP0 = {}; } if (h.k === 'rock' || h.k === 'beam' || h.k === 'geyser' || h.k === 'wagon') objAt(h.i, { k: h.k, x: h.x || 0, h });
        // a broken span: red lanterns on posts each side, at its near edge
        if (h.k === 'gap') { for (const sd of [-1, 1]) objAt(h.i - 0.6, { k: 'gapPost', x: sd * 1.75 }); lights.push({ i: h.i - 0.6, c: [255, 70, 50], r: 7, a: 0.9 }); } },
      hint(zz, a, x) { tk.hints.push({ i: zz, a, x }); },
    };
  }
  const objAt = (zz, o) => { const i = Math.floor(zz); (tk.OBJ[i] || (tk.OBJ[i] = [])).push(Object.assign({ z: zz }, o)); };
  // what stands along a block: timber sets and lamps in the drifts, crystals, pillars, machines, trestle legs …
  function deco(bl, z0, n, rnd, env) {
    const th = st.key, e = bl.e;
    for (let k = 0; k < n; k++) {
      const i = z0 + k;
      if ((e === 'tun' || e === 'low' || e === 'pit') && k % 6 === 3) {
        objAt(i + 0.5, { k: 'set', w: env.wl, h: env.ch, th });
        if (k % 24 === 3) { objAt(i + 0.5, { k: 'lamp', x: (k % 48 === 3 ? -1 : 1) * 1.7, y: env.ch - 0.35, hang: 1, th }); lights.push({ i: i + 0.5, c: look.lamp, r: 8, a: 1 }); }
      }
      if ((e === 'tun' || e === 'low') && rnd() < 0.08) objAt(i + rnd(), { k: 'prop', x: (rnd() < 0.5 ? -1 : 1) * (env.wl - 0.6 - rnd() * 0.5), v: (rnd() * 8) | 0, th });
      if (e === 'cave' || e === 'bridge' || e === 'open' || e === 'tres') {
        if (rnd() < (e === 'tres' ? 0.05 : 0.12)) { const sd = rnd() < 0.5 ? -1 : 1; objAt(i + rnd(), { k: 'big', x: sd * (4 + rnd() * 14), v: (rnd() * 6) | 0, th, sd, dp: env.dp, out: e === 'tres' || e === 'open' }); }
        if ((e === 'cave') && rnd() < 0.1) objAt(i + rnd(), { k: 'prop', x: (rnd() < 0.5 ? -1 : 1) * (2.4 + rnd() * 3), v: (rnd() * 8) | 0, th });
        if (e === 'cave' && k % 32 === 10) { const sd = rnd() < 0.5 ? -1 : 1; objAt(i, { k: 'torch', x: sd * 2.6, th }); lights.push({ i, c: look.lamp, r: 9, a: 0.9 }); }
        if ((e === 'cave' || e === 'bridge') && th === 'crystal' && rnd() < 0.18) { const sd = rnd() < 0.5 ? -1 : 1, x = sd * (2.2 + rnd() * 5); objAt(i + rnd(), { k: 'crys', x, v: (rnd() * 4) | 0, th }); lights.push({ i, c: [80, 140, 255], r: 6, a: 0.7 }); }
      }
      if ((e === 'tres' || e === 'bridge') && k % 4 === 1) objAt(i + 0.5, { k: 'bent', dp: env.dp, th, out: e === 'tres' });
      if (e === 'pit' && k % 4 === 1) objAt(i + 0.5, { k: 'bent', dp: env.dp, th });
      if (e === 'hall' && k % 8 === 4) { for (const sd of [-1, 1]) objAt(i, { k: 'pillar', x: sd * 6.6, h: env.ch, th }); }
      if (e === 'yard') {
        if (k % 8 === 4) for (const sd of [-1, 1]) objAt(i, { k: 'pillar', x: sd * 6.6, h: env.ch, th });
        if (k % 16 === 8) for (const L of [-LS, LS]) { objAt(i + 0.5, { k: 'lamp', x: L, y: env.ch - 0.35, hang: 1, th }); lights.push({ i: i + 0.5, c: look.lamp, r: 7, a: 0.45 }); }
        if (rnd() < 0.05) objAt(i + rnd(), { k: 'prop', x: (rnd() < 0.5 ? -1 : 1) * (5.4 + rnd() * 0.8), v: (rnd() * 8) | 0, th });
      }
      if (e === 'yardC' || e === 'yardO') {
        if (rnd() < 0.1) { const sd = rnd() < 0.5 ? -1 : 1; objAt(i + rnd(), { k: 'big', x: sd * (6.5 + rnd() * 12), v: (rnd() * 6) | 0, th, sd, dp: 0, out: e === 'yardO' }); }
        if (k % 32 === 10) for (const sd of [-1, 1]) { objAt(i, { k: 'torch', x: sd * 5.2, th }); lights.push({ i, c: look.lamp, r: 9, a: 0.9 }); }
      }
      if ((e === 'tun' || e === 'low') && th === 'crystal' && rnd() < 0.16) { objAt(i + rnd(), { k: 'crys', x: (rnd() < 0.5 ? -1 : 1) * (env.wl - 0.4), v: (rnd() * 4) | 0, th, wall: 1 }); lights.push({ i, c: [80, 140, 255], r: 4, a: 0.6 }); }
      if ((e === 'tun' || e === 'low') && th === 'ice' && rnd() < 0.2) objAt(i + rnd(), { k: 'icl', x: (rnd() - 0.5) * 4.6, y: env.ch, v: (rnd() * 3) | 0, th });
      if ((e === 'tun' || e === 'low') && th === 'magma' && k % 30 === 14) { const sd = rnd() < 0.5 ? -1 : 1; objAt(i, { k: 'vent', x: sd * (env.wl - 0.3), th }); lights.push({ i, c: [255, 90, 30], r: 7, a: 1 }); }
      if ((e === 'bridge' || e === 'cave') && th === 'magma' && k % 20 === 0) lights.push({ i, c: [255, 90, 30], r: 12, a: 0.8 });
      if (th === 'gold' && (e === 'tun' || e === 'low') && k % 40 === 20) { for (const sd of [-1, 1]) objAt(i, { k: 'statue', x: sd * (env.wl - 0.5), th }); }
    }
    if (e === 'tres' || e === 'open') for (let k = 0; k < n; k += 3) { objAt(z0 + k + rnd(), { k: 'far', x: (rnd() < 0.5 ? -1 : 1) * (22 + rnd() * 30), v: (rnd() * 4) | 0, th, dp: env.dp }); }
  }
  // tunnel mouths where the line goes into a narrower space
  function portals(n0, n1) {
    for (let i = Math.max(1, n0); i < n1; i++) {
      const narrower = tk.CH[i] > 0 && (tk.CH[i - 1] === 0 || tk.CH[i - 1] > tk.CH[i] + 0.5 || tk.WL[i - 1] > tk.WL[i] + 0.5);
      if (narrower) objAt(i + 0.02, { k: 'portal', w: tk.WL[i], h: tk.CH[i], th: st.key, out: tk.BK[i - 1] !== 'dark' });
    }
  }
  // ---- the script ----
  let fk = 0;
  st.script.forEach((bl, bi) => {
    tk.bz[bi] = z;   // where each block of the script starts (the training plan's parts)
    const rnd = rndOf((si + 1) * 7919 + bi * 104729 + (tut ? 5 : 0));
    if (bl.cp) {
      const len = 40, i0 = z; run({ e: 'station', n: len, c: 'st', s: -0.005, p: [] }, rnd, 'c' + bi, 0);
      tk.cps.push({ i: i0 + 20, add: (st.cps[tk.cps.length] || 15) });
      objAt(i0 + 20, { k: 'station', w: ENV.station.wl, h: ENV.station.ch, th: st.key, n: tk.cps.length });
      for (const sd of [-1, 1]) objAt(i0 + 8, { k: 'lampPost', x: sd * 3.2, th: st.key }), objAt(i0 + 32, { k: 'lampPost', x: sd * 3.2, th: st.key });
      lights.push({ i: i0 + 8, c: look.lamp, r: 14, a: 1.2 }, { i: i0 + 32, c: look.lamp, r: 14, a: 1.2 });
      return;
    }
    if (bl.goal) {
      const i0 = z; run({ e: 'station', n: 70, c: 'st', s: 0, p: [] }, rnd, 'g' + bi, 0);
      tk.goal = i0 + 30; objAt(i0 + 30, { k: 'goal', w: ENV.station.wl, h: ENV.station.ch, th: st.key, last: si === STAGES.length - 1 && !tut });
      objAt(i0 + 62, { k: 'buffer', th: st.key });
      lights.push({ i: i0 + 26, c: look.lamp, r: 18, a: 1.4 });
      return;
    }
    if (bl.yard) {
      // a yard: the line parts into three side by side (YIN), runs n segments, and the side lines come back in (YOUT)
      const i0 = z, n = bl.n, env = ENV[bl.e || 'yard'];
      run({ e: bl.e || 'yard', n: YIN + n + YOUT, c: bl.c || 'st', s: bl.s || 0, p: [] }, rnd, 'y' + bi, 0);
      for (let q = 0; q < YIN; q++) { tk.FT[i0 + q] = 'yardIn'; tk.FR[i0 + q] = q * 16; }
      for (let q = 0; q < n; q++) tk.FR[i0 + YIN + q] = (q % 8) * 16;
      for (let q = 0; q < YOUT; q++) { tk.FT[i0 + YIN + n + q] = 'yardOut'; tk.FR[i0 + YIN + n + q] = q * 16; }
      const Y = { i0, a: i0 + YIN, b: i0 + YIN + n, i1: i0 + YIN + n + YOUT, gates: [] };
      tk.yards.push(Y);
      objAt(i0 + YIN - 3, { k: 'gantry', w: env.wl > 0 ? env.wl : 6.4, th: st.key });
      lights.push({ i: i0 + YIN - 3, c: [120, 255, 160], r: 6, a: 0.6 });
      yardGates(mkB(rnd, 'y' + bi), Y, bl.p || [], rnd);
      return;
    }
    if (bl.fork) {
      const id = fk++, side = (sw && sw[id]) || 1;
      // the hall: the line splits; the portals at its end
      const i0 = z;
      run({ e: 'hall', n: FORK_L + 6, c: 'st', s: -0.01, p: [] }, rnd, 'f' + bi, 0);
      for (let q = 0; q < FORK_L + 6; q++) { tk.FT[i0 + q] = q < FORK_L ? 'fork' : 'bed'; tk.FR[i0 + q] = Math.min(FORK_L - 1, q) * 16; }
      // past the portals the floor is the chosen side's (hidden by the wall but for its own opening)
      const wallI = i0 + FORK_L;
      for (let q = FORK_L; q < FORK_L + 6; q++) { tk.WL[i0 + q] = tk.WR[i0 + q] = 3.0; tk.CH[i0 + q] = 4.4; tk.OF[i0 + q] = side * FORK_S; tk.WT[i0 + q] = 'tun'; }
      tk.forks.push({ id, i0, wall: wallI, side, sign: bl.sign });
      objAt(wallI - 0.02, { k: 'forkwall', fork: id, side, sign: bl.sign, th: st.key });
      objAt(i0 + 4, { k: 'switch', fork: id, th: st.key });
      lights.push({ i: i0 + 8, c: look.lamp, r: 12, a: 1 }, { i: wallI - 2, c: look.lamp, r: 10, a: 1.1 });
      for (const sd of [-1, 1]) objAt(i0 + 10, { k: 'pillar', x: sd * 6.6, h: 7.6, th: st.key }), objAt(i0 + 22, { k: 'pillar', x: sd * 6.6, h: 7.6, th: st.key });
      of = side * FORK_S;
      // the chosen branch: its blocks, the line easing back to the middle over the first 60 segments
      const blocks = bl.fork[side < 0 ? 0 : 1], b0 = z;
      blocks.forEach((b2, k2) => run(b2, rndOf((si + 1) * 7919 + bi * 104729 + (side < 0 ? 11 : 17) + k2 * 31), 'b' + bi + (side < 0 ? 'a' : 'b') + k2, 0));
      for (let i = b0; i < z; i++) { const t = Math.min(1, (i - b0) / 60), e = t * t * (3 - 2 * t); tk.OF[i] = side * FORK_S * (1 - e); }
      of = 0; tk.OF[z] = 0;
      return;
    }
    run(bl, rnd, 'k' + bi, 0);
  });
  tk.N = z; tk.bz[st.script.length] = z;
  if (!tk.goal) tk.goal = tut ? 1e9 : z - 2;
  portals(1, z);
  // the light along the line: the place's own, and every lamp's pool
  for (const L of lights) {
    const r = L.r, a = L.a;
    for (let i = Math.max(0, Math.floor(L.i - r)); i <= Math.min(z - 1, Math.ceil(L.i + r)); i++) {
      const d = Math.abs(i + 0.5 - L.i) / r; if (d >= 1) continue; const f = (1 - d) * (1 - d) * a;
      for (let c = 0; c < 3; c++) tk.AMB[i * 3 + c] = Math.min(400, tk.AMB[i * 3 + c] + L.c[c] * f * 0.9);
    }
  }
  tk.lights = lights;
  tk.items.sort((a, b) => a.i - b.i); tk.haz.sort((a, b) => a.i - b.i); tk.hints.sort((a, b) => a.i - b.i);
  tk.gaps = tk.haz.filter(h => h.k === 'gap' || h.k === 'crumble');
  tk.dmN = tk.items.filter(it => it.k === 'dm').length;
  return tk;
}
// where the line is a gap (no rails): a fixed gap, or a crumble that has fallen (S.cr[id])
function gapAt(tk, z, S) {
  for (const h of tk.gaps) { if (z < h.i || z >= h.i + h.len) continue; if (h.k === 'gap') return h; if (S && S.cr && S.cr[h.id] != null) { const age = S.t - S.cr[h.id]; const q = Math.floor(z - h.i); if (age > 6 + q * 3) return h; } }
  return null;
}
// the yard round z, if any
function yardAt(tk, z) { for (const Y of tk.yards) if (z >= Y.i0 && z < Y.i1) return Y; return null; }
// where line ln (-1, 0, 1) of a yard lies across at z: out at ±LS along the yard, easing in and out at its turnouts
function laneX(tk, z, ln) {
  if (!ln) return 0; const Y = yardAt(tk, z); if (!Y) return 0;
  const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  if (z < Y.a) return ln * LS * sm((z - Y.i0 - 2) / (YIN - 6));
  if (z >= Y.b) return ln * LS * sm((YOUT - (z - Y.b) - 2) / (YIN - 6));
  return ln * LS;
}
window.CartWorld = { STAGES, TRAIN_PARTS, ENV, LOOK, THEME, build, textures, gapAt, yardAt, laneX, TPU, FW, FH, DWW, DWH, WWW, WWH, RAIL, DECK, FORK_S, FORK_L, LS, YIN, YOUT };
})();
