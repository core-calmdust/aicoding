/* SNOWBALL FRONT — the five bosses (BITBOX, YOKO 640×480). claude/bitbox-snow-spec.md §6.
   1 SGT. BIGMAN       a three-ball giant of a snowman: volleys, belly-flops that shake privates loose, a huge lob.
                       Knock his bucket off (⅔), crack his belly (⅓); the head takes double.
   2 FROSTBITE TANK    ice blocks on runners: a snow cannon turret (lobs), a rapid gun; the driver's hatch opens to
                       reload — hit him there (the hull takes little).
   3 IGLOO FORT        a fortress of snow: snowmen pop up in its five windows to throw, a catapult crew on top; each
                       one down cracks the dome.
   4 AVALANCHE EXPRESS a train of sleds racing across the pass: a plough engine and three cars with gunners; break the
                       cars one by one, the engine last.
   5 GENERAL BLIZZARD  the army's general: crown, cape, an icicle sabre. Volleys and guards; icicle rain on the wall;
                       a white-out gust. Knock his crown off and he charges.
   window.SnowBosses: make, step, layers (things to draw at their depth), hitTest, damage, drawBar, restore. */
(function () {
'use strict';
const { D } = BB, P = window.SnowPix, SC = window.SnowScene, V = SC.V, K = window.SNOW_K, def = P.def, rng = BB.rng;
const { W, T2, T1, clamp, lerp } = K;
const ball = (x, y, rx, ry, r, o) => Object.assign({ k: 'ball', x, y, rx, ry, r }, o);
const poly = (pts, r, v, o) => Object.assign({ k: 'poly', pts, r, v: v || 'd' }, o);
const line = (x1, y1, x2, y2, w, r, o) => Object.assign({ k: 'line', x1, y1, x2, y2, w, r }, o);
const dot = (x, y, r, c, o) => Object.assign({ k: 'dot', x, y, r, c }, o);
const shade = (x, y, rx, ry, n) => ({ k: 'shade', x, y, rx, ry, n });
const shine = (x, y, rx, ry) => ({ k: 'shine', x, y, rx, ry });
const arm = (sx, sy, ex, ey, s) => [line(sx, sy, ex, ey, 3 * s, 'twig'), line(ex, ey, ex + (ex - sx) * 0.25 - 4 * s, ey - 6 * s, 2 * s, 'twig'), line(ex, ey, ex + (ex - sx) * 0.3 + 3 * s, ey + 2 * s, 1.8 * s, 'twig')];
function face(cx, cy, s, mood) {
  const o = [dot(cx - 8 * s, cy - 3 * s, 2.8 * s, 'coal'), dot(cx + 8 * s, cy - 3 * s, 2.8 * s, 'coal')];
  if (mood !== 1) o.push(line(cx - 13 * s, cy - 11 * s, cx - 4 * s, cy - 8 * s, 2 * s, 'twig'), line(cx + 13 * s, cy - 11 * s, cx + 4 * s, cy - 8 * s, 2 * s, 'twig'));
  o.push(poly([[cx - 3 * s, cy + 1 * s], [cx + 3 * s, cy], [cx + 4 * s, cy + 12 * s]], 'carrot', 'h', { edge: false }));
  if (mood === 2) for (let i = -3; i <= 3; i++) o.push(dot(cx + i * 3.6 * s, cy + 12 * s - (3 - Math.abs(i)) * 1.2 * s, 1.3 * s, 'coal'));
  else if (mood === 1) o.push(dot(cx, cy + 13 * s, 3 * s, 'coal'));
  else for (let i = -3; i <= 3; i++) o.push(dot(cx + i * 3.4 * s, cy + 13 * s + Math.abs(i) * 0.7 * s, 1.2 * s, 'coal'));
  return o;
}

/* ---------------- models ---------------- */
// BIGMAN. frames: 0 stand, 1 wind-up, 2 throw, 3 hit, 4 squashed (landing), 5 in the air. v bits: 1 bucket lost, 2 cracked
def('bigman', (f, v) => {
  const sq = f === 4 ? 0.86 : f === 5 ? 1.06 : 1, parts = [shade(60, 158, 50, 4, 0)];
  const y1 = 160 - 40 * sq, y2 = 160 - 96 * sq, y3 = 160 - 138 * sq;
  parts.push(ball(60, y1, 46 * (f === 4 ? 1.08 : 1), 40 * sq, 'snow'));
  if (v & 2) parts.push(line(40, y1 - 30, 52, y1 - 8, 2.4, 'snow', { tone: 4 }), line(52, y1 - 8, 46, y1 + 14, 2, 'snow', { tone: 4 }), line(52, y1 - 8, 68, y1 + 2, 1.8, 'snow', { tone: 4 }));
  parts.push(shade(60, y1 - 34 * sq, 26, 7, 1.2), ball(60, y2, 34, 30 * sq, 'snow'));
  // a sash with medals
  parts.push(line(30, y2 - 22, 88, y2 + 22, 6, 'red'), dot(46, y2 - 8, 4, 'gold'), dot(54, y2 - 2, 4, 'gold'), dot(62, y2 + 4, 4, 'gold'));
  parts.push(dot(60, y2 - 14 * sq, 3, 'coal'), dot(60, y2 + 2 * sq, 3, 'coal'), dot(60, y1 - 12 * sq, 3, 'coal'), dot(60, y1 + 6 * sq, 3, 'coal'));
  if (f === 1) parts.push(...arm(90, y2 - 8, 112, y3 - 30, 1.3), ball(114, y3 - 44, 15, 15, 'snow', { lift: 0.1 }), ...arm(30, y2 - 8, 6, y2 + 12, 1.3));
  else if (f === 2) parts.push(...arm(90, y2 - 8, 104, y2 + 18, 1.3), ...arm(30, y2 - 8, 6, y2 - 18, 1.3));
  else if (f === 3 || f === 5) parts.push(...arm(30, y2 - 8, 4, y3 - 20, 1.3), ...arm(90, y2 - 8, 116, y3 - 20, 1.3));
  else parts.push(...arm(30, y2 - 8, 4, y2 + 8, 1.3), ...arm(90, y2 - 8, 116, y2 + 6, 1.3));
  parts.push(shade(60, y2 - 26 * sq, 18, 5, 1.2), ball(60, y3, 25, 23 * sq, 'snow', { lift: 0.05 }), ...face(60, y3 + 2, 1.15, f === 3 ? 1 : f === 2 || (v & 1) ? 2 : 0));
  if (!(v & 1)) {
    const top = y3 - 34 * sq;
    parts.push(poly([[40, top + 18], [80, top + 18], [76, top], [44, top]], 'red', 'h'), poly([[36, top + 18], [84, top + 18], [84, top + 23], [36, top + 23]], 'red', 'h', { tone: 1 }), dot(60, top + 9, 4, 'gold'));
  } else parts.push(dot(52, y3 - 20, 2, 'snow', { min: 1 }), line(50, y3 - 24, 56, y3 - 30, 1.4, 'twig'));   // a bald spot and a stray twig hair
  return { w: 120, h: 162, parts, ax: 60 };
});
// the bucket flying off
def('bucketR', () => ({ w: 40, h: 30, parts: [poly([[6, 24], [34, 24], [30, 4], [10, 4]], 'red', 'h'), poly([[2, 24], [38, 24], [38, 29], [2, 29]], 'red', 'h', { tone: 1 }), dot(20, 14, 3, 'gold')], ax: 20, ay: 16 }));

// FROSTBITE TANK. frames: 0 rolling A, 1 rolling B, 2 firing (recoil), 3 hatch open (the driver up); v: damage 0..2
def('tank', (f, v) => {
  const parts = [shade(80, 98, 78, 5, 0)], rec = f === 2 ? 6 : 0;
  // the runners and the ice-block hull
  parts.push(line(8, 94, 152, 94, 5, 'tin'), line(6, 94, 2, 84, 5, 'tin'), line(154, 94, 158, 84, 5, 'tin'));
  for (let i = 0; i < 4; i++) parts.push(poly([[8 + i * 37, 90], [44 + i * 37, 90], [42 + i * 37, 58], [10 + i * 37, 60]], 'ice', 'd', { tone: (i % 2) * 0.4 }));
  parts.push(poly([[16, 60], [144, 60], [132, 40], [28, 40]], 'ice', 'h', { tone: 0.6 }));
  if (v >= 1) parts.push(line(30, 66, 44, 84, 1.6, 'ice', { tone: 4 }), line(44, 84, 56, 78, 1.4, 'ice', { tone: 4 }));
  if (v >= 2) parts.push(line(110, 46, 120, 70, 1.6, 'ice', { tone: 4 }), line(120, 70, 132, 74, 1.4, 'ice', { tone: 4 }), shade(116, 72, 14, 10, 1.2));
  // the army's star on the side
  parts.push(ball(80, 74, 10, 10, 'blue'), ball(80, 74, 5, 5, 'snow', { edge: false }));
  // the turret, the barrel (a stovepipe)
  parts.push(ball(80, 34, 34, 18, 'ice', { lift: 0.05 }), line(96 - rec, 28, 150 - rec, 8, 9, 'tin'), ball(150 - rec, 8, 7, 7, 'tin'), ball(152 - rec, 6, 4, 4, 'black', { edge: false }));
  if (f === 3) parts.push(ball(70, 14, 14, 12, 'snow', { lift: 0.05 }), ...face(70, 14, 0.55, 2), poly([[58, 6], [82, 6], [80, 0], [60, 0]], 'blue', 'h'), poly([[50, 20], [90, 20], [90, 24], [50, 24]], 'tin', 'h'));
  else parts.push(ball(70, 20, 12, 4, 'tin'));
  return { w: 160, h: 100, parts, ax: 80 };
});

// IGLOO FORT: the dome with five windows (v: damage 0..3), and its catapult on the roof
def('fort', (f, v) => {
  const parts = [ball(120, 150, 118, 120, 'snow')];
  for (let i = 1; i < 6; i++) parts.push(line(4 + i * 3, 150 - i * 22, 236 - i * 3, 150 - i * 22, 1, 'snow', { tone: 2.4, edge: false }));
  for (let i = 0; i < 9; i++) parts.push(line(20 + i * 25, 150, 20 + i * 25 + (i - 4) * 4, 140 - (i % 3) * 3, 1, 'snow', { tone: 2.2, edge: false, minH: 80 }));
  // windows: dark round holes
  [[48, 112], [120, 92], [192, 112], [84, 60], [156, 60]].forEach(([x, y]) => parts.push(ball(x, y, 17, 14, 'snow', { tone: 3 }), ball(x, y + 2, 13, 11, 'black')));
  parts.push(ball(120, 146, 28, 22, 'snow', { tone: 1 }), ball(120, 150, 20, 18, 'black'));
  // the flag
  parts.push(line(120, 34, 120, 2, 2.5, 'wood'), poly([[122, 4], [150, 8], [148, 20], [122, 22]], 'blue', 'h'));
  if (v >= 1) parts.push(line(30, 120, 60, 140, 2, 'snow', { tone: 4 }), line(60, 140, 50, 150, 2, 'snow', { tone: 4 }));
  if (v >= 2) parts.push(line(170, 40, 200, 70, 2, 'snow', { tone: 4 }), line(200, 70, 196, 100, 2, 'snow', { tone: 4 }), line(90, 30, 110, 46, 2, 'snow', { tone: 4 }));
  if (v >= 3) parts.push(line(130, 80, 160, 130, 2.4, 'snow', { tone: 4 }), line(20, 80, 50, 70, 2, 'snow', { tone: 4 }), shade(150, 120, 30, 20, 1.4), shade(60, 70, 24, 18, 1.2));
  return { w: 240, h: 152, parts, ax: 120 };
});
// a defender at a window: frames 0 up, 1 throwing, 2 hit
def('peek', (f) => {
  const parts = [ball(20, 30, 14, 13, 'snow', { lift: 0.05 }), ...face(20, 31, 0.6, f === 2 ? 1 : 0)];
  parts.push(poly([[9, 18], [31, 18], [29, 8], [11, 8]], f === 2 ? 'tin' : 'bucket', 'h'));
  if (f === 1) parts.push(...arm(30, 36, 40, 14, 0.6), ball(41, 10, 5, 5, 'snow'));
  return { w: 44, h: 44, parts, ax: 20 };
});

// AVALANCHE EXPRESS: the plough engine (frames 0/1 puffing, v: damage) and a car with a gunner (frames 0 up, 1 throw, 2 hit, 3 wrecked)
def('engine', (f, v) => {
  const parts = [shade(70, 96, 70, 5, 0), line(6, 94, 134, 94, 5, 'tin')];
  parts.push(poly([[30, 90], [130, 90], [130, 40], [36, 40]], 'red', 'h'), poly([[36, 40], [126, 40], [120, 30], [40, 30]], 'red', 'h', { tone: 1.5 }));
  parts.push(poly([[0, 92], [32, 92], [40, 52], [26, 52]], 'tin', 'h'));   // the plough
  for (let i = 0; i < 3; i++) parts.push(line(4 + i * 8, 90, 28 + i * 3, 56, 1.4, 'tin', { tone: 2.5, edge: false }));
  parts.push(poly([[96, 40], [120, 40], [120, 12], [96, 12]], 'black', 'h'), ball(108, 12, 14, 5, 'snow'));   // the cab
  parts.push(poly([[52, 40], [66, 40], [66, 10], [52, 10]], 'black', 'h'), ball(59, f ? 2 : 6, 10, 7, 'white', { lift: 0.1 }));   // the stack and its puff
  parts.push(ball(108, 26, 8, 7, 'snow'), ...face(108, 26, 0.35, 0), ball(70, 66, 12, 12, 'gold'), ball(70, 66, 6, 6, 'red', { edge: false }));
  if (v >= 1) parts.push(line(80, 50, 92, 76, 1.6, 'black'), shade(88, 70, 10, 8, 1.4));
  if (v >= 2) parts.push(line(40, 56, 50, 80, 1.6, 'black'), shade(110, 60, 10, 10, 1.4));
  return { w: 140, h: 100, parts, ax: 70 };
});
def('car', (f) => {
  const parts = [shade(50, 96, 50, 5, 0), line(4, 94, 96, 94, 5, 'tin')];
  if (f === 3) { parts.push(poly([[8, 92], [92, 92], [86, 70], [14, 76]], 'wood', 'h', { tone: 1 }), line(20, 70, 60, 60, 2, 'wood', { tone: 2 })); return { w: 100, h: 100, parts, ax: 50 }; }
  parts.push(poly([[8, 92], [92, 92], [92, 56], [8, 56]], 'wood', 'v'));
  for (let i = 0; i < 4; i++) parts.push(line(14 + i * 24, 58, 14 + i * 24, 90, 1.2, 'wood', { tone: 2.2, edge: false }));
  parts.push(ball(30, 54, 12, 7, 'snow'), ball(72, 54, 10, 6, 'snow'));   // snowballs piled
  const up = f === 2 ? 4 : 0;
  parts.push(ball(50, 42 + up, 16, 15, 'snow'), ball(50, 20 + up, 12, 12, 'snow', { lift: 0.05 }), ...face(50, 21 + up, 0.5, f === 2 ? 1 : 0), poly([[40, 10 + up], [60, 10 + up], [58, 2 + up], [42, 2 + up]], 'bucket', 'h'));
  if (f === 1) parts.push(...arm(62, 38, 74, 14, 0.7), ball(76, 10, 6, 6, 'snow'));
  else parts.push(...arm(38, 38, 26, 46, 0.7), ...arm(62, 38, 74, 46, 0.7));
  return { w: 100, h: 100, parts, ax: 50 };
});

// GENERAL BLIZZARD. frames: 0 stand, 1 sabre up (summon), 2 throw, 3 hit, 4 charge (leaning in); v bit 1: the crown lost
def('general', (f, v) => {
  const parts = [shade(70, 198, 56, 5, 0)], lean = f === 4 ? 10 : 0;
  // the cape behind
  parts.push(poly([[26, 90], [114, 90], [130, 196], [10, 196]], 'purple', 'h'));
  parts.push(ball(70, 152, 52, 46, 'snow'), shade(70, 112, 28, 7, 1.2), ball(70 + lean * 0.3, 92, 40, 36, 'snow'));
  // the uniform: an ice-blue coat front with gold buttons and epaulettes
  parts.push(poly([[48, 64], [92, 64], [96, 124], [44, 124]], 'blue', 'h'));
  for (let i = 0; i < 4; i++) parts.push(dot(70 + lean * 0.3, 74 + i * 13, 3, 'gold'));
  parts.push(ball(34 + lean * 0.3, 66, 12, 6, 'gold'), ball(106 + lean * 0.3, 66, 12, 6, 'gold'));
  const hx = 70 + lean, hy = 40;
  // the sabre arm and the other
  if (f === 1) parts.push(...arm(108, 80, 128, 30, 1.4), poly([[124, 32], [132, 28], [142, -14], [136, -16]], 'ice', 'h'));
  else if (f === 2) parts.push(...arm(108, 80, 132, 96, 1.4), ...arm(32, 80, 8, 60, 1.4), ball(4, 52, 12, 12, 'snow'));
  else if (f === 3) parts.push(...arm(32, 80, 6, 30, 1.4), ...arm(108, 80, 134, 30, 1.4));
  else if (f === 4) parts.push(...arm(108, 80, 140, 70, 1.4), poly([[136, 72], [142, 66], [168, 76], [164, 82]], 'ice', 'h'), ...arm(32, 80, 10, 96, 1.4));
  else parts.push(...arm(108, 80, 126, 110, 1.4), poly([[124, 108], [130, 104], [142, 150], [136, 152]], 'ice', 'h'), ...arm(32, 80, 10, 96, 1.4));
  parts.push(shade(hx, 62, 18, 5, 1.2), ball(hx, hy, 30, 28, 'snow', { lift: 0.06 }), ...face(hx, hy + 2, 1.3, f === 3 ? 1 : (v & 1) || f === 4 ? 2 : 0));
  // a moustache of icicles
  parts.push(poly([[hx - 2, hy + 9], [hx - 20, hy + 12], [hx - 14, hy + 16]], 'ice', 'h'), poly([[hx + 2, hy + 9], [hx + 20, hy + 12], [hx + 14, hy + 16]], 'ice', 'h'));
  if (!(v & 1)) {
    // the ice crown: five points, a gold band, a blue gem
    parts.push(poly([[hx - 26, hy - 18], [hx + 26, hy - 18], [hx + 28, hy - 40], [hx + 16, hy - 28], [hx + 10, hy - 46], [hx, hy - 30], [hx - 10, hy - 46], [hx - 16, hy - 28], [hx - 28, hy - 40]], 'ice', 'h'), poly([[hx - 26, hy - 22], [hx + 26, hy - 22], [hx + 26, hy - 16], [hx - 26, hy - 16]], 'gold', 'h'), dot(hx, hy - 26, 4, 'blue'));
  }
  return { w: 140, h: 200, parts, ax: 70 };
});
def('crown', () => ({ w: 60, h: 34, parts: [poly([[4, 30], [56, 30], [58, 8], [46, 20], [40, 2], [30, 18], [20, 2], [14, 20], [2, 8]], 'ice', 'h'), poly([[4, 26], [56, 26], [56, 32], [4, 32]], 'gold', 'h'), dot(30, 22, 4, 'blue')], ax: 30, ay: 17 }));

/* ---------------- helpers ---------------- */
const sx = (G, x, z) => G.scrX(x, z);
function lob(G, x, z, y0, big, aimDx, T) {
  const S = G.S, tx = (S.px + (aimDx || 0) - 320) / V.scale(0) + S.camX;
  S.eshots.push({ x0: x, z0: z, y0, tx, tz: -1.2, ty: 1.6, t: 0, T: T || (big ? 110 : Math.round(48 + z * 1.2)), arc: big ? 10 : 2 + z * 0.06, big: !!big, ice: false });
  Chip.sfx(big ? 'mortar' : 'ethrow');
}
function icicleAt(G, x, z, y0) { const S = G.S, tx = (S.px - 320) / V.scale(0) + S.camX; S.eshots.push({ x0: x, z0: z, y0, tx, tz: -1.2, ty: 1.6, t: 0, T: 30, arc: 0.3, ice: true }); Chip.sfx('icicle'); }
function boom(G, x, y, n) { G.puff(x, y, n || 16, 14); G.S.shake = Math.max(G.S.shake, 10); }
const NAMES = { bigman: 'SGT. BIGMAN', tank: 'FROSTBITE TANK', fort: 'IGLOO FORT', train: 'AVALANCHE EXPRESS', general: 'GENERAL BLIZZARD' };
const HPS = { bigman: 140, tank: 130, fort: 90, train: 120, general: 240 };

/* ---------------- each boss ---------------- */
const B = {
  bigman: {
    make(G, b) { Object.assign(b, { x: 0, z: 30, zGo: 16, f: 0, v: 0, act: 'walk', at: 0, y: 0, vy: 0 }); },
    step(G, b) {
      const S = G.S, sp = G.rank(0.06), ph = b.hp / b.hpMax;
      b.at++;
      if (b.act === 'walk') { b.z = lerp(b.z, b.zGo, 0.02); b.f = (b.at >> 4) & 1 ? 0 : 4; if (b.at > 90) { b.act = 'pick'; b.at = 0; } }
      if (b.act === 'pick') {
        const r = rng(S); b.act = r < 0.45 ? 'volley' : r < 0.75 ? 'flop' : 'big'; b.at = 0; b.n = ph < 0.34 ? 5 : 3;
      }
      if (b.act === 'volley') {
        b.f = b.at % 40 < 26 ? 1 : 2;
        if (b.at % 40 === 26) { lob(G, b.x + 1.5, b.z, 7, false, (b.n - 2) * 40 * (rng(S) < 0.5 ? 1 : -1)); if (--b.n <= 0) { b.act = 'hop'; b.at = 0; } }
      }
      if (b.act === 'flop') {
        if (b.at < 30) b.f = 4;
        else if (b.at < 70) { b.f = 5; b.y = Math.sin((b.at - 30) / 40 * Math.PI) * 2.6; }
        else if (b.at === 70) { b.y = 0; b.f = 4; S.shake = 20; Chip.sfx('crash'); for (let i = 0; i < (ph < 0.5 ? 3 : 2); i++) G.spawn([0, 'P', b.x + (i - 1) * 3, b.z - 2, {}]); }
        else if (b.at > 100) { b.act = 'hop'; b.at = 0; }
      }
      if (b.act === 'big') { b.f = b.at < 40 ? 1 : 2; if (b.at === 40) lob(G, b.x, b.z, 9, true); if (b.at > 70) { b.act = 'hop'; b.at = 0; } }
      if (b.act === 'hop') {
        if (b.at <= 1) { b.x0 = b.x; b.x1 = clamp(b.x + (rng(S) < 0.5 ? -1 : 1) * (2 + rng(S) * 3), -4.5, 4.5); }
        const k = Math.min(1, b.at / 40); b.x = lerp(b.x0, b.x1, k); b.y = Math.sin(k * Math.PI) * 1.5; b.f = k < 1 ? 5 : 4;
        if (b.at === 40) { S.shake = 8; Chip.sfx('thud'); }
        if (b.at > 50 / sp) { b.act = 'pick'; b.at = 0; b.y = 0; }
      }
      b.v = (ph < 0.67 ? 1 : 0) | (ph < 0.34 ? 2 : 0);
      if ((b.v & 1) && !b.lostB) { b.lostB = 1; S.fx.push({ k: 'bucket', x: sx(G, b.x, b.z), y: V.gy(b.z) - 8.6 * V.scale(b.z), vx: 4, vy: -6, t: 80 }); Chip.sfx('clang'); G.pop(320, 160, 'BUCKET OFF!', 'm', 60); }
    },
    layers(G, b) {
      const s = V.scale(b.z), h = 9.2 * s, x = sx(G, b.x, b.z), y = V.gy(b.z) - b.y * s;
      return [{ z: b.z, draw: g => { shadow(g, x, V.gy(b.z), h * 0.36); P.draw(g, 'bigman', b.hitT > 0 && b.hitT & 2 ? 3 : b.f, x, y, h, { v: b.v }); bucketFx(G, g); } }];
    },
    hit(G, b, x, y) {
      const s = V.scale(b.z), h = 9.2 * s, cx = sx(G, b.x, b.z), by = V.gy(b.z) - b.y * s;
      if (Math.abs(x - cx) > h * 0.36 || y < by - h * 0.95 || y > by) return null;
      return { z: b.z, head: y < by - h * 0.7 };
    },
  },
  tank: {
    make(G, b) { Object.assign(b, { x: -9, z: 11, f: 0, v: 0, act: 'roll', at: 0, dir: 1, goal: 3 }); },
    step(G, b) {
      const S = G.S, sp = G.rank(0.06), ph = b.hp / b.hpMax;
      b.at++;
      if (b.act === 'roll') {
        b.x += clamp(b.goal - b.x, -0.07, 0.07) * sp; b.f = (b.at >> 3) & 1;
        if (b.at % 50 === 1) Chip.sfx('rumble');
        if (Math.abs(b.goal - b.x) < 0.1) { const r = rng(S); b.act = r < 0.4 ? 'cannon' : r < 0.75 ? 'gun' : 'sleds'; b.at = 0; b.n = ph < 0.5 ? 7 : 5; }
      }
      if (b.act === 'cannon') { b.f = b.at > 30 && b.at < 42 ? 2 : 0; if (b.at === 30) { lob(G, b.x + 3, b.z, 5, true); S.shake = 6; } if (b.at > 80) this.hatch(b); }
      if (b.act === 'gun') { b.f = b.at % 10 < 4 ? 2 : 0; if (b.at % 10 === 0) { lob(G, b.x + 3, b.z, 5, false, (rng(S) - 0.5) * 120, 34); if (--b.n <= 0) this.hatch(b); } }
      if (b.act === 'sleds') { b.f = 0; if (b.at === 20 || b.at === 50) G.spawn([0, 'S', b.x + (b.at === 20 ? -2 : 2), b.z + 2, {}]); if (b.at > 80) this.hatch(b); }
      if (b.act === 'hatch') { b.f = 3; if (b.at > 110 / sp) { b.act = 'roll'; b.at = 0; b.goal = clamp(-b.x * 0.6 + (rng(S) - 0.5) * 6, -5, 5); } }
      b.v = ph < 0.34 ? 2 : ph < 0.67 ? 1 : 0;
      if (b.v === 2 && S.frame % 20 === 0) G.puff(sx(G, b.x + 2, b.z), V.gy(b.z) - 2 * V.scale(b.z), 3, 4);
    },
    hatch(b) { b.act = 'hatch'; b.at = 0; Chip.sfx('hatch'); },
    layers(G, b) {
      const s = V.scale(b.z), h = 5.2 * s, x = sx(G, b.x, b.z), y = V.gy(b.z);
      return [{ z: b.z, draw: g => { shadow(g, x, y, h * 0.75); P.draw(g, 'tank', b.f, x, y, h, { v: b.v }); if (b.hitT > 0 && b.hitT & 2) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; P.draw(g, 'tank', b.f, x, y, h, { v: b.v }); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } } }];
    },
    hit(G, b, x, y) {
      const s = V.scale(b.z), h = 5.2 * s, w = h * 1.6, cx = sx(G, b.x, b.z), by = V.gy(b.z);
      if (b.f === 3) { const hx = cx - w * 0.06, hy = by - h * 0.86; if (Math.abs(x - hx) < h * 0.14 + 6 && Math.abs(y - hy) < h * 0.16 + 6) return { z: b.z - 0.1, head: true }; }
      if (Math.abs(x - cx) > w / 2 || y < by - h || y > by) return null;
      return { z: b.z, head: false, armour: true };
    },
  },
  fort: {
    make(G, b) { Object.assign(b, { x: 0, z: 14, f: 0, v: 0, at: 0, win: [0, 0, 0, 0, 0], wt: [40, 90, 140, 70, 110], top: 1, topT: 0, topHp: 6 }); },
    WIN: [[48, 112], [120, 92], [192, 112], [84, 60], [156, 60]],
    step(G, b) {
      const S = G.S, sp = G.rank(0.06), ph = b.hp / b.hpMax;
      b.at++;
      b.win.forEach((st, i) => {
        // each window: 0 empty, counting down; 1 up (aim), 2 throw; a hit one ducks for a while
        if (st === 0) { if (--b.wt[i] <= 0) { b.win[i] = 1; b.wt[i] = Math.round(60 / sp); } }
        else if (st === 1) { if (--b.wt[i] <= 0) { b.win[i] = 2; b.wt[i] = 18; const p = this.winPos(G, b, i); lob(G, p.wx, b.z - 1, p.wy, false); } }
        else if (st === 2) { if (--b.wt[i] <= 0) { b.win[i] = 0; b.wt[i] = Math.round((60 + rng(S) * 120) / sp * (ph < 0.4 ? 0.7 : 1)); } }
        else if (st === 3) { if (--b.wt[i] <= 0) { b.win[i] = 0; b.wt[i] = Math.round(90 / sp); } }
      });
      // the roof catapult: a big lob now and then while its crew stands
      if (b.top) { b.topT++; if (b.topT === Math.round(260 / sp)) { lob(G, 0, b.z, 12, true); b.topT = 0; } }
      // the door: a roller now and then
      if (b.at % Math.round(520 / sp) === 300) G.spawn([0, 'R', b.x, b.z - 1, {}]);
      b.v = ph < 0.25 ? 3 : ph < 0.5 ? 2 : ph < 0.75 ? 1 : 0;
    },
    winPos(G, b, i) { const [mx, my] = this.WIN[i]; return { wx: b.x + (mx - 120) / 240 * 13, wy: (152 - my) / 152 * 8.2 }; },
    layers(G, b) {
      const s = V.scale(b.z), h = 8.2 * s, x = sx(G, b.x, b.z), y = V.gy(b.z), u = h / 152;
      return [{ z: b.z, draw: g => {
        P.draw(g, 'fort', 0, x, y, h, { v: b.v });
        // the defenders in their windows
        b.win.forEach((st, i) => { if (!st) return; const [mx, my] = this.WIN[i], wx = x + (mx - 120) * u, wy = y - (152 - my) * u + 6 * u; P.draw(g, 'peek', st === 3 ? 2 : st === 2 ? 1 : 0, wx, wy, 34 * u * (st === 3 ? 0.8 : 1)); });
        // the catapult crew on the roof
        if (b.top) { const tx = x + 30 * u, ty = y - 140 * u; P.draw(g, 'mortar', b.topT > 200 ? 1 : 0, tx, ty, 40 * u, {}); }
      } }];
    },
    hit(G, b, x, y) {
      const s = V.scale(b.z), h = 8.2 * s, u = h / 152, cx = sx(G, b.x, b.z), by = V.gy(b.z);
      for (let i = 0; i < 5; i++) { const st = b.win[i]; if (st !== 1 && st !== 2) continue; const [mx, my] = this.WIN[i], wx = cx + (mx - 120) * u, wy = by - (152 - my) * u - 8 * u; if (Math.abs(x - wx) < 16 * u + 4 && Math.abs(y - wy) < 18 * u + 4) return { z: b.z - 0.5, win: i, head: true }; }
      if (b.top) { const tx = cx + 30 * u, ty = by - 150 * u; if (Math.abs(x - tx) < 26 * u && Math.abs(y - ty) < 22 * u) return { z: b.z - 0.4, top: true, head: true }; }
      if (Math.abs(x - cx) < 118 * u && y > by - 150 * u && y < by) return { z: b.z, armour: true };
      return null;
    },
  },
  train: {
    make(G, b) { Object.assign(b, { x: -22, z: 10, dir: 1, at: 0, f: 0, cars: [6, 6, 6], gun: [60, 100, 140], v: 0, lap: 0 }); },
    step(G, b) {
      const S = G.S, sp = G.rank(0.06);
      b.at++; b.f = (b.at >> 3) & 1;
      b.x += b.dir * 0.11 * sp * (1 + b.lap * 0.08);
      if (b.at % 24 === 1) Chip.sfx('chug');
      // off the far side: back across the other way, a little nearer or farther
      const span = 3 * 5.2 + 5;
      if ((b.dir > 0 && b.x > 12 + span) || (b.dir < 0 && b.x < -12 - span)) { b.dir = -b.dir; b.lap++; b.z = [10, 8, 12, 9][b.lap % 4]; Chip.sfx('whistle'); }
      for (let i = 0; i < 3; i++) {
        if (b.cars[i] <= 0) continue;
        const cx = this.carX(b, i);
        if (Math.abs(cx) > 9) continue;
        if (--b.gun[i] <= 0) { lob(G, cx, b.z, 3, false); b.gun[i] = Math.round((90 + rng(S) * 70) / sp); b.thr = b.thr || []; b.thr[i] = 14; }
      }
      if (b.thr) b.thr = b.thr.map(v => v > 0 ? v - 1 : 0);
      // the engine's plough throws a big one when every car is gone
      if (b.cars.every(c => c <= 0) && b.at % Math.round(150 / sp) === 0 && Math.abs(b.x) < 8) lob(G, b.x, b.z, 3, true);
      b.v = b.hp / b.hpMax < 0.25 ? 2 : b.hp / b.hpMax < 0.5 ? 1 : 0;
    },
    // the engine leads: its cars trail behind it (against the way it goes)
    carX(b, i) { return b.x - b.dir * (5 + i * 5.2); },
    layers(G, b) {
      const out = [], s = V.scale(b.z), y = V.gy(b.z);
      const draw = (n, x, f, v, h, flip) => g => { shadow(g, sx(G, x, b.z), y, h * 0.6); P.draw(g, n, f, sx(G, x, b.z), y, h, { v, flip }); };
      out.push({ z: b.z, draw: draw('engine', b.x, b.f, b.v, 4.2 * s, b.dir < 0) });
      for (let i = 0; i < 3; i++) out.push({ z: b.z + 0.01 * (i + 1), draw: draw('car', this.carX(b, i), b.cars[i] <= 0 ? 3 : (b.thr && b.thr[i]) ? 1 : b.hitC === i && b.hitT > 0 ? 2 : 0, 0, 3.6 * s, b.dir < 0) });
      // the rope / couplings
      out.push({ z: b.z + 0.05, draw: g => { g.fillStyle = '#3c2414'; for (let i = 0; i < 3; i++) { const a = sx(G, i ? this.carX(b, i - 1) : b.x, b.z), c = sx(G, this.carX(b, i), b.z); g.fillRect(Math.min(a, c), y - 0.5 * s, Math.abs(c - a), Math.max(1, 0.12 * s)); } } });
      return out;
    },
    hit(G, b, x, y) {
      const s = V.scale(b.z), by = V.gy(b.z);
      for (let i = 0; i < 3; i++) { if (b.cars[i] <= 0) continue; const cx = sx(G, this.carX(b, i), b.z), h = 3.6 * s; if (Math.abs(x - cx) < h * 0.5 && y > by - h && y < by) return { z: b.z - 0.1, car: i, head: y < by - h * 0.55 }; }
      const ex = sx(G, b.x, b.z), eh = 4.2 * s; if (Math.abs(x - ex) < eh * 0.7 && y > by - eh && y < by) return { z: b.z, engine: true, armour: b.cars.some(c => c > 0) };
      return null;
    },
  },
  general: {
    make(G, b) { Object.assign(b, { x: 0, z: 40, zGo: 21, f: 0, v: 0, act: 'enter', at: 0, y: 0, rain: 0 }); },
    step(G, b) {
      const S = G.S, sp = G.rank(0.06), ph = b.hp / b.hpMax;
      b.at++;
      b.y = Math.sin(S.frame / 40) * 0.4 + 0.6;   // he floats a little on the blizzard
      if (b.act === 'enter') { b.z = lerp(b.z, b.zGo, 0.03); b.f = 0; if (b.at > 120) { b.act = 'pick'; } }
      if (b.act === 'pick') {
        const r = rng(S); b.at = 0;
        b.act = (b.v & 1) ? (r < 0.5 ? 'charge' : r < 0.8 ? 'volley' : 'rain') : (r < 0.35 ? 'volley' : r < 0.55 ? 'summon' : r < 0.8 ? 'rain' : 'gust');
        b.n = ph < 0.5 ? 6 : 4;
      }
      if (b.act === 'volley') { b.f = b.at % 26 < 16 ? 1 : 2; if (b.at % 26 === 16) { lob(G, b.x - 2, b.z, 6, false, (rng(S) - 0.5) * 160); if (--b.n <= 0) this.drift(b, S); } }
      if (b.act === 'summon') { b.f = 1; if (b.at === 30) { Chip.sfx('summon'); G.spawn([0, 'G', b.x - 4, b.z - 3, {}]); G.spawn([0, 'G', b.x + 4, b.z - 3, {}]); G.spawn([0, 'A', b.x, 14, {}]); } if (b.at > 70) this.drift(b, S); }
      if (b.act === 'rain') {
        b.f = 1;
        // icicles drop on Mitten from the sky: a glint marks the spot first
        if (b.at % 22 === 0 && b.at <= 22 * b.n) icicleAt(G, (S.px - 320) / V.scale(0) + S.camX + (rng(S) - 0.5) * 3, 3, 9);
        if (b.at > 22 * b.n + 40) this.drift(b, S);
      }
      if (b.act === 'gust') { b.f = 1; if (b.at === 20) { Chip.sfx('gust'); S.white = 200; } if (b.at % 30 === 0) lob(G, b.x + 2, b.z, 6, false, (rng(S) - 0.5) * 200); if (b.at > 180) this.drift(b, S); }
      if (b.act === 'charge') {
        b.f = 4;
        if (b.at < 90) { b.z = lerp(b.z, 4, 0.03); if (b.at % 10 === 0) Chip.sfx('rumble'); }
        else if (b.at === 90) { lob(G, b.x, b.z, 4, true); lob(G, b.x - 3, b.z, 5, false, -90); lob(G, b.x + 3, b.z, 5, false, 90); }
        else { b.z = lerp(b.z, 21, 0.04); if (b.at > 150) this.drift(b, S); }
      }
      if (b.act === 'drift') { const k = Math.min(1, b.at / 60); b.x = lerp(b.x0, b.x1, k * k * (3 - 2 * k)); b.f = 0; if (b.at > 70 / sp) { b.act = 'pick'; b.at = 0; } }
      if (S.white > 0) S.white--;
      if (ph < 0.5 && !(b.v & 1)) { b.v |= 1; S.fx.push({ k: 'crown', x: sx(G, b.x, b.z), y: V.gy(b.z) - 9 * V.scale(b.z), vx: -3, vy: -7, t: 90 }); Chip.sfx('clang'); G.pop(320, 150, 'CROWN OFF!', 'm', 70); b.act = 'charge'; b.at = 0; }
    },
    drift(b, S) { b.act = 'drift'; b.at = 0; b.x0 = b.x; b.x1 = clamp((rng(S) - 0.5) * 9, -4, 4); },
    layers(G, b) {
      const s = V.scale(b.z), h = 10.5 * s, x = sx(G, b.x, b.z), y = V.gy(b.z) - b.y * s;
      return [{ z: b.z, draw: g => { shadow(g, x, V.gy(b.z), h * 0.3); P.draw(g, 'general', b.hitT > 0 && b.hitT & 2 ? 3 : b.f, x, y, h, { v: b.v }); bucketFx(G, g); } },
        { z: -50, draw: g => { const S = G.S; if (S.white > 0) { const a = Math.min(1, S.white / 40, (200 - S.white) / 20) * 0.82; g.fillStyle = `rgba(236,242,252,${a.toFixed(3)})`; g.fillRect(0, 36, W, 360); } } }];
    },
    hit(G, b, x, y) {
      const s = V.scale(b.z), h = 10.5 * s, cx = sx(G, b.x, b.z), by = V.gy(b.z) - b.y * s;
      if (Math.abs(x - cx) > h * 0.34 || y < by - h * 0.92 || y > by) return null;
      return { z: b.z, head: y < by - h * 0.62 };
    },
  },
};
function shadow(g, x, y, w) { g.fillStyle = 'rgba(80,96,160,.3)'; g.beginPath(); g.ellipse(x, y, w, w * 0.16, 0, 0, 7); g.fill(); }
// a lost bucket / crown tumbling away (fx)
function bucketFx(G, g) {
  for (const f of G.S.fx) if (f.k === 'bucket' || f.k === 'crown') { f.x += f.vx; f.y += f.vy; f.vy += 0.3; P.draw(g, f.k === 'crown' ? 'crown' : 'bucketR', 0, f.x, f.y, f.k === 'crown' ? 50 : 40); }
}

/* ---------------- the interface ---------------- */
window.SnowBosses = {
  NAMES,
  make(G, id) {
    const b = { id, hp: Math.round(HPS[id] * (G.S.gm === 'easy' ? 0.75 : 1)), hpMax: 0, t: 0, hitT: 0, st: 'fight' };
    b.hpMax = b.hp; B[id].make(G, b);
    const W0 = { bigman: [['bigman', [0, 1, 2, 3, 4, 5]]], tank: [['tank', [0, 1, 2, 3]]], fort: [['fort', [0]], ['peek', [0, 1, 2]]], train: [['engine', [0, 1]], ['car', [0, 1, 2, 3]]], general: [['general', [0, 1, 2, 3, 4]]] }[id];
    for (const [n, fr] of W0) P.warm(n, fr, 40, 400, 0);
    return b;
  },
  restore(G, b) { },
  step(G, b) {
    const S = G.S; b.t++; if (b.hitT > 0) b.hitT--;
    if (b.st === 'down') {
      // the boss is beaten: bursts of snow all over it, then it slumps and melts away
      if (b.t % 8 === 0 && b.t < 120) { const L = this.layers(G, b)[0]; const hx = 320 + (Math.sin(b.t * 1.7) * 120), hy = 200 + Math.cos(b.t * 2.3) * 60; boom(G, hx + (b.x || 0) * 10, hy, 14); Chip.sfx('poof'); }
      if (b.t === 130) { S.flash = 20; Chip.sfx('bossdown'); }
      if (b.t > 200) G.win();
      return;
    }
    B[b.id].step(G, b);
  },
  layers(G, b) {
    const L = B[b.id].layers(G, b);
    if (b.st === 'down') { const k = Math.min(1, b.t / 200); return L.map(l => Object.assign({}, l, { draw: g => { g.save(); const cy = 400; g.translate(0, cy); g.scale(1, 1 - k * 0.6); g.translate(0, -cy); g.globalAlpha = 1 - Math.max(0, k - 0.6) * 2.5; l.draw(g); g.restore(); } })); }
    return L;
  },
  hitTest(G, b, x, y) { if (b.st === 'down') return null; const h = B[b.id].hit(G, b, x, y); return h; },
  damage(G, b, h, dmg, x, y) {
    const S = G.S; if (b.st === 'down') return;
    let d = dmg;
    if (h && h.armour) { d = Math.max(0, Math.floor(dmg / 2)); if (!d) { Chip.sfx('ding'); G.puff(x, y, 4, 4); return; } }
    if (h && h.head) d *= 2;
    if (h && h.win != null) { b.win[h.win] = 3; b.wt[h.win] = 120; G.addScore(300, x, y - 20, 'm'); }
    if (h && h.top) { if (--b.topHp <= 0) { b.top = 0; G.addScore(2000, x, y - 20, 'm'); boom(G, x, y, 18); Chip.sfx('crash'); } }
    if (h && h.car != null) { b.cars[h.car] -= d; b.hitC = h.car; if (b.cars[h.car] <= 0) { G.addScore(3000, x, y - 20, 'm'); boom(G, x, y, 20); Chip.sfx('crash'); } }
    b.hp -= d; b.hitT = 8; G.addScore(10 * d * G.chainMul(), null); Chip.sfx(h && h.head ? 'bosshit2' : 'bosshit'); G.puff(x, y, 6 + d * 2, 6);
    if (b.hp <= 0) { b.hp = 0; b.st = 'down'; b.t = 0; S.eshots = []; S.acts.forEach(a => { if (a.k !== 'B' && a.k !== 'I' && a.st !== 'die') { a.st = 'die'; a.t = 0; a.vy = 0.1; a.vx = 0; } }); Chip.stop(); G.addScore(30000 + S.stage * 10000, 320, 200, 'm'); }
  },
  drawBar(G, b) {
    if (b.st === 'down') return;
    if (b.t < 150) {
      // WARNING: a red band slides in across the field with the boss's name, then away
      const t = b.t, k = t < 16 ? K.ease(t / 16) : t > 130 ? 1 - K.ease((t - 130) / 20) : 1, hh = Math.round(44 * k), cy = 196;
      if (hh > 1) {
        D.rect(0, cy - hh, W, hh * 2, '1'); D.rect(0, cy - hh + 3, W, 2, 'p'); D.rect(0, cy + hh - 5, W, 2, 'p');
        for (let i = -1; i < 18; i++) { const x0 = ((i * 40 + t * 3) % 720) - 40; for (let j = 0; j < 6; j++) D.rect(x0 + j, cy - hh + 7, 14, 2, 'm'), D.rect(x0 + j, cy + hh - 9, 14, 2, 'm'); }
        if (k > 0.9) {
          if ((t >> 3) & 1 || t > 60) T2('WARNING!', 320, cy - 26, 'p', { a: 'c' });
          const n = NAMES[b.id], shown = n.slice(0, Math.max(0, Math.floor((t - 24) / 3)));
          T2(shown, 320, cy + 4, '7', { a: 'c' });
        }
        if (t === 1) Chip.sfx('warning');
      }
    }
    const w = 300, x = 170, y = 44, k = b.hp / b.hpMax;
    D.rect(x - 3, y - 3, w + 6, 16, '1'); D.rect(x - 2, y - 2, w + 4, 14, '0');
    D.rect(x, y, Math.round(w * k), 10, k < 0.3 ? 'p' : k < 0.6 ? 'm' : 'x');
    D.rect(x, y, Math.round(w * k), 2, '7');
    T1(NAMES[b.id], 320, y + 14, '7', { a: 'c' });
  },
};
})();
