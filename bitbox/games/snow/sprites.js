/* SNOWBALL FRONT — the actors and props as models for the sprite painter (games/snow/pix.js).
   Every model is drawn in its own units (height h, width w, feet at y = h) and painted at the size it is seen.
   The cast (claude/bitbox-snow-spec.md §4): MITTEN (the girl defending the village, seen from behind), the snowman
   army — PRIVATE (bucket helmet), GUARD (sled-lid shield), SLEDDER, MORTAR crew, PARA (umbrella), ROLLER (pushes a
   rolling ball), SNIPER (icicles, goggles) — the snow bunny not to be hit, the item balloons, and the props of the
   five fronts (pines, houses, fences, lamps, ice blocks, igloos, flags). The five bosses are put together from parts
   at run time (games/snow/bosses.js) out of the part models here. */
(function () {
'use strict';
const P = window.SnowPix, def = P.def;
const ball = (x, y, rx, ry, r, o) => Object.assign({ k: 'ball', x, y, rx, ry, r }, o);
const poly = (pts, r, v, o) => Object.assign({ k: 'poly', pts, r, v: v || 'd' }, o);
const line = (x1, y1, x2, y2, w, r, o) => Object.assign({ k: 'line', x1, y1, x2, y2, w, r }, o);
const dot = (x, y, r, c, o) => Object.assign({ k: 'dot', x, y, r, c }, o);
const shade = (x, y, rx, ry, n) => ({ k: 'shade', x, y, rx, ry, n });
const shine = (x, y, rx, ry) => ({ k: 'shine', x, y, rx, ry });
const rot = (x, y, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a); return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]; };

/* ---------------- the snowman soldier's face and gear ---------------- */
// a face looking at you: coal eyes, carrot nose, a mouth of coal bits; mood: 0 stern, 1 surprised (hit), 2 grin
function face(cx, cy, s, mood, look) {
  const lx = (look || 0) * s;
  const out = [];
  if (mood === 1) { out.push(dot(cx - 7 * s + lx, cy - 3 * s, 2.6 * s, 'coal'), dot(cx + 7 * s + lx, cy - 3 * s, 2.6 * s, 'coal')); }
  else {
    out.push(dot(cx - 7 * s + lx, cy - 3 * s, 2.3 * s, 'coal'), dot(cx + 7 * s + lx, cy - 3 * s, 2.3 * s, 'coal'));
    // stern brows: two little twig bits angled in (big sizes only)
    if (mood === 0) out.push(line(cx - 11 * s + lx, cy - 9 * s, cx - 4 * s + lx, cy - 7 * s, 1.6 * s, 'twig', { minH: 40 }), line(cx + 11 * s + lx, cy - 9 * s, cx + 4 * s + lx, cy - 7 * s, 1.6 * s, 'twig', { minH: 40 }));
  }
  // carrot nose pointing a little to the side it looks
  out.push(poly([[cx - 2.4 * s + lx, cy + 0.5 * s], [cx + 2.4 * s + lx, cy - 0.5 * s], [cx + (look || 0) * 4 * s + lx + 9 * s * (look >= 0 ? 0.25 : -0.25), cy + 7 * s]], 'carrot', 'h', { edge: false }));
  if (mood === 1) out.push(dot(cx + lx, cy + 10 * s, 2.2 * s, 'coal', { min: 0.5, minH: 26 }));
  else if (mood === 2) for (let i = -2; i <= 2; i++) out.push(dot(cx + i * 3.4 * s + lx, cy + 9.5 * s - (2 - Math.abs(i)) * 1.1 * s, 1.1 * s, 'coal', { min: 0.5, minH: 30 }));
  else for (let i = -2; i <= 2; i++) out.push(dot(cx + i * 3.2 * s + lx, cy + 10.5 * s + Math.abs(i) * 0.6 * s, 1.0 * s, 'coal', { min: 0.5, minH: 30 }));
  return out;
}
// a soldier's bucket helmet, tilted
function bucket(cx, top, s, tilt, r) {
  const a = tilt || 0, c = cx;
  const pts = [[c - 11 * s, top + 12 * s], [c + 11 * s, top + 12 * s], [c + 9 * s, top], [c - 9 * s, top]].map(q => rot(q[0], q[1], c, top + 12 * s, a));
  const rim = [[c - 13 * s, top + 12 * s], [c + 13 * s, top + 12 * s], [c + 13 * s, top + 15 * s], [c - 13 * s, top + 15 * s]].map(q => rot(q[0], q[1], c, top + 12 * s, a));
  return [poly(pts, r || 'bucket', 'h'), poly(rim, r || 'bucket', 'h', { tone: 1 }), line(...rot(c - 10 * s, top + 6 * s, c, top + 12 * s, a), ...rot(c + 10 * s, top + 6 * s, c, top + 12 * s, a), 0.9 * s, 'tin', { minH: 46, edge: false })];
}
const ARM = (sx, sy, ex, ey, s) => [line(sx, sy, ex, ey, 2.6 * s, 'twig'), line(ex, ey, ex + (ex - sx) * 0.25 - 3 * s, ey - 5 * s, 1.6 * s, 'twig'), line(ex, ey, ex + (ex - sx) * 0.3 + 2 * s, ey + 1 * s, 1.4 * s, 'twig')];

/* PRIVATE — the snowman soldier. frames: 0 stand, 1 hop (squashed), 2 wind-up, 3 throw, 4 hit, 5 hop up (stretched)
   v: 0 green bucket, 1 red officer's bucket, 2 blue */
def('trooper', (f, v) => {
  const sq = f === 1 ? 0.88 : f === 5 ? 1.08 : 1, s = 1, hr = v === 1 ? 'red' : v === 2 ? 'blue' : 'bucket';
  const by = 100, bR = 30 * (f === 1 ? 1.06 : 1), bY = by - 28 * sq, hY = by - 66 * sq;
  const parts = [shade(50, 99, 30, 3, 0)];
  // the body ball and the head ball, a little contact shadow under the head
  parts.push(ball(50, bY, bR, 28 * sq, 'snow'));
  parts.push(shade(50, bY - 22 * sq, 16, 6, 1.2));
  // the scarf
  parts.push(poly([[30, hY + 12 * sq], [70, hY + 12 * sq], [68, hY + 19 * sq], [32, hY + 19 * sq]], 'red', 'h'));
  parts.push(poly([[58, hY + 16 * sq], [66, hY + 17 * sq], [70, hY + 32 * sq], [61, hY + 31 * sq]], 'red', 'v', { tone: 0.5 }));
  // arms (behind the body for the throw, out to the sides otherwise)
  const head = ball(50, hY, 21, 20 * sq, 'snow', { lift: 0.06 });
  const coalB = [dot(50, bY - 10 * sq, 2.2, 'coal'), dot(50, bY + 1 * sq, 2.2, 'coal'), dot(50, bY + 12 * sq, 2.2, 'coal')];
  if (f === 2) {      // wind-up: the right arm back over the head with a snowball
    parts.push(...ARM(68, bY - 14, 84, hY - 18, s), ball(86, hY - 24, 7, 7, 'snow', { lift: 0.1 }));
    parts.push(...ARM(32, bY - 14, 14, bY - 2, s));
  } else if (f === 3) { // throw: the arm swung forward and down
    parts.push(...ARM(32, bY - 14, 12, bY - 22, s));
    parts.push(...ARM(68, bY - 14, 74, bY + 10, s));
  } else if (f === 4) { // hit: arms flung up
    parts.push(...ARM(32, bY - 14, 10, hY - 16, s), ...ARM(68, bY - 14, 90, hY - 14, s));
  } else {
    parts.push(...ARM(32, bY - 14, 10, bY - 6 + (f === 1 ? 4 : 0), s), ...ARM(68, bY - 14, 90, bY - 8 + (f === 1 ? 4 : 0), s));
  }
  parts.push(...coalB, head);
  parts.push(...face(50, hY + 1, 1, f === 4 ? 1 : 0, 0));
  parts.push(...bucket(50, hY - 27 * sq, 1, f === 4 ? -0.35 : f === 1 ? 0.08 : -0.06, hr));
  if (f === 4) parts.push(shine(36, hY - 6, 5, 4));
  return { w: 100, h: 100, parts, ax: 50 };
});

/* GUARD — the shield trooper: a round sled (a lid) held in front. frames: 0 guard, 1 peek & throw, 2 hit, 3 guard step
   v: the shield's damage 0..2 (cracks) */
def('guard', (f, v) => {
  const sq = f === 3 ? 0.92 : 1, bY = 100 - 30 * sq, hY = 100 - 70 * sq;
  const parts = [shade(50, 99, 32, 3, 0), ball(50, bY, 32, 30 * sq, 'snow'), shade(50, bY - 24, 17, 6, 1.2), ball(50, hY, 22, 21 * sq, 'snow', { lift: 0.06 })];
  parts.push(...face(50, hY + 1, 1, f === 2 ? 1 : 0, f === 1 ? 2 : 0));
  parts.push(...bucket(50, hY - 28 * sq, 1.05, f === 2 ? 0.3 : -0.05, 'tin'));
  if (f === 1) parts.push(...ARM(70, bY - 14, 88, hY - 20, 1), ball(90, hY - 26, 7, 7, 'snow', { lift: 0.1 }));
  // the shield: a red sled lid, held low when throwing
  const sy = f === 1 ? bY + 16 : bY - 2, sx = f === 1 ? 36 : 46;
  if (f !== 2) {
    parts.push(ball(sx, sy, 30, 26, 'red', { lift: -0.05 }), ball(sx - 2, sy - 2, 22, 18, 'red', { tone: 0.6, edge: true }));
    parts.push(line(sx - 14, sy, sx + 10, sy, 2.2, 'tin', { minH: 30 }), dot(sx - 2, sy, 3, 'tin', { minH: 24 }));
    if (v >= 1) parts.push(line(sx + 4, sy - 22, sx - 4, sy - 6, 1.6, 'black', { minH: 30 }), line(sx - 4, sy - 6, sx + 6, sy + 4, 1.4, 'black', { minH: 30 }));
    if (v >= 2) parts.push(line(sx - 24, sy + 6, sx - 8, sy + 2, 1.6, 'black', { minH: 30 }), line(sx - 8, sy + 2, sx - 6, sy + 18, 1.4, 'black', { minH: 30 }), shade(sx + 8, sy + 10, 10, 8, 1));
  } else parts.push(...ARM(30, bY - 14, 8, hY - 14, 1), ...ARM(70, bY - 14, 92, hY - 12, 1));
  return { w: 100, h: 100, parts, ax: 50 };
});

/* SLEDDER — a snowman flat on a wooden sled, coming head first. frames 0/1 the bump, 2 hit (thrown off) */
def('sled', (f) => {
  const b = f === 1 ? -2 : 0, parts = [shade(50, 98, 44, 4, 0)];
  // the sled: two runners and the slats
  parts.push(line(10, 92, 90, 92, 4, 'tin'), line(8, 92, 4, 84, 4, 'tin'));
  parts.push(poly([[14, 78 + b], [86, 78 + b], [84, 88 + b], [16, 88 + b]], 'wood', 'v'));
  for (let i = 0; i < 4; i++) parts.push(line(22 + i * 18, 79 + b, 22 + i * 18, 87 + b, 1.2, 'wood', { tone: 2, minH: 30, edge: false }));
  if (f === 2) { parts.push(ball(50, 62, 20, 18, 'snow'), ...face(50, 62, 0.8, 1, 0)); return { w: 100, h: 100, parts, ax: 50 }; }
  parts.push(ball(52, 66 + b, 30, 16, 'snow'), ball(46, 44 + b, 20, 19, 'snow', { lift: 0.06 }));
  parts.push(poly([[30, 52 + b], [62, 52 + b], [60, 58 + b], [32, 58 + b]], 'scarf', 'h'));
  parts.push(poly([[60, 52 + b], [92, 40 + b], [94, 46 + b], [62, 58 + b]], 'scarf', 'v', { tone: 0.6 }));   // the scarf flying back
  parts.push(...face(46, 45 + b, 0.85, 2, 0));
  // goggles on the bucket
  parts.push(...bucket(46, 20 + b, 0.95, -0.1, 'blue'));
  parts.push(ball(38, 31 + b, 5, 4, 'ice', { minH: 26 }), ball(54, 31 + b, 5, 4, 'ice', { minH: 26 }));
  parts.push(...ARM(28, 62 + b, 10, 76 + b, 0.9), ...ARM(74, 62 + b, 90, 76 + b, 0.9));
  return { w: 100, h: 100, parts, ax: 50 };
});

/* MORTAR — two snowmen at a catapult (a spoon on a log). frames 0 loaded, 1 firing, 2 empty */
def('mortar', (f) => {
  const parts = [shade(60, 98, 56, 4, 0)];
  // the frame: two logs
  parts.push(line(20, 96, 96, 96, 8, 'wood'), line(58, 96, 58, 70, 7, 'wood'), line(50, 74, 66, 74, 4, 'wood', { tone: 1 }));
  const a = f === 1 ? -1.15 : 0.32, ex = 58 + Math.cos(Math.PI + a) * 48, ey = 74 + Math.sin(Math.PI + a) * 48;
  parts.push(line(58 + Math.cos(a) * 12, 74 + Math.sin(a) * 12, ex, ey, 4, 'wood'));
  parts.push(ball(ex, ey - 3, 10, 6, 'tin'));
  if (f === 0) parts.push(ball(ex, ey - 10, 10, 10, 'snow', { lift: 0.05 }));
  // the crew: a small snowman pulling the rope
  parts.push(ball(102, 84, 13, 12, 'snow'), ball(102, 66, 9, 9, 'snow', { lift: 0.05 }), ...face(102, 66, 0.45, 0, -1), ...bucket(102, 54, 0.5, 0.1, 'bucket'));
  parts.push(line(92, 80, 70, f === 1 ? 66 : 76, 1.2, 'twig'));
  return { w: 120, h: 100, parts, ax: 60 };
});

/* PARA — a snowman under an umbrella. frames 0/1 swaying, 2 umbrella gone (falling), v: umbrella colour 0..2 */
def('para', (f, v) => {
  const sw = f === 1 ? 4 : f === 0 ? -4 : 0, parts = [], ur = ['pink', 'blue', 'scarf'][v || 0];
  if (f !== 2) {
    // the umbrella: a dome with ribs and a scalloped hem
    parts.push(ball(50 + sw, 30, 44, 26, ur, { lift: 0.05 }));
    for (let i = -3; i <= 3; i++) parts.push(line(50 + sw, 6, 50 + sw + i * 14, 30, 0.9, ur, { tone: 2.5, minH: 36, edge: false }));
    for (let i = 0; i < 7; i++) parts.push(ball(8 + sw + i * 14, 30, 7, 4, ur, { tone: i % 2 ? 1.5 : 0.5, edge: false }));
    parts.push(line(50 + sw, 4, 50 + sw, 0, 2, 'tin'), line(50 + sw, 30, 50, 66, 1.6, 'wood'));
  }
  parts.push(ball(50, 88, 15, 13, 'snow'), ball(50, 68, 11, 11, 'snow', { lift: 0.05 }), ...face(50, 68, 0.52, f === 2 ? 1 : 2, 0));
  parts.push(...ARM(42, 80, f === 2 ? 26 : 46, f === 2 ? 60 : 66, 0.6), ...ARM(58, 80, f === 2 ? 74 : 54, f === 2 ? 60 : 66, 0.6));
  return { w: 100, h: 100, parts, ax: 50 };
});

/* ROLLER — the giant rolling ball (frames 0..3 turn it), pushed by a snowman behind (only his arms and bucket show) */
def('rollball', (f) => {
  const parts = [shade(50, 98, 48, 4, 0), ball(50, 50, 48, 48, 'snow')];
  // clods stuck in the snow turn with the ball: twigs, stones
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + f * 0.4, r = 26 + (i % 3) * 7, y = 50 + Math.sin(a) * r * 0.9, x = 50 + Math.cos(a * 1.3) * r * 0.55;
    if (Math.sin(a) > -0.2 || i % 2) parts.push(dot(x, y, 2 + (i % 2), i % 3 ? 'coal' : 'twig', { minH: 20 }));
  }
  parts.push(line(20, 56 + f * 3, 40, 70 - f * 2, 1.4, 'snow', { tone: 3, minH: 40, edge: false }), line(62, 30 - f * 2, 80, 44 + f, 1.4, 'snow', { tone: 3, minH: 40, edge: false }));
  parts.push(...bucket(50, -10, 0.8, 0.1, 'bucket'), ...ARM(36, 10, 18, 22, 0.8), ...ARM(64, 10, 82, 22, 0.8));
  return { w: 100, h: 100, parts, ax: 50 };
});

/* SNIPER — goggled snowman with a quiver of icicles. frames 0 aim (the glint), 1 throw, 2 hit */
def('sniper', (f) => {
  const parts = [shade(50, 99, 28, 3, 0), ball(50, 72, 28, 27, 'snow'), shade(50, 50, 15, 5, 1.2), ball(50, 34, 20, 19, 'snow', { lift: 0.06 })];
  parts.push(line(26, 58, 70, 90, 5, 'navy'));   // the bandolier
  for (let i = 0; i < 3; i++) parts.push(poly([[64 + i * 6, 46 - i * 2], [70 + i * 6, 44 - i * 2], [66 + i * 6, 26 - i * 2]], 'ice', 'h'));
  parts.push(...face(50, 35, 0.95, f === 2 ? 1 : 0, f === 0 ? -1 : 0));
  parts.push(poly([[28, 26], [72, 26], [72, 33], [28, 33]], 'black', 'flat'), ball(41, 29, 7, 6, 'ice', { lift: f === 0 ? 0.4 : 0 }), ball(59, 29, 7, 6, 'ice', { lift: f === 0 ? 0.4 : 0 }));
  parts.push(poly([[32, 10], [68, 10], [70, 18], [30, 18]], 'white', 'h'), ball(50, 8, 16, 7, 'white'), ball(50, 0, 5, 5, 'red'));   // a white bobble hat
  if (f === 1) parts.push(...ARM(68, 60, 88, 46, 1));
  else if (f === 2) parts.push(...ARM(30, 60, 10, 30, 1), ...ARM(70, 60, 90, 30, 1));
  else parts.push(...ARM(68, 60, 80, 34, 1), poly([[80, 34], [86, 30], [70, 14]], 'ice', 'h'), ...ARM(32, 60, 16, 72, 1));
  return { w: 100, h: 104, parts, ax: 50 };
});

/* BUNNY — the snow rabbit hopping across (do not hit). frames 0 sit, 1 hop */
def('bunny', (f) => {
  const up = f === 1 ? -10 : 0, parts = [shade(50, 99, 22, 3, 0)];
  parts.push(ball(50, 78 + up, 24, 20, 'white'), ball(30, 62 + up, 15, 14, 'white', { lift: 0.05 }));
  parts.push(ball(24, 36 + up, 5, 16, 'white'), ball(34, 34 + up, 5, 17, 'white'), ball(34, 36 + up, 2.4, 11, 'pink', { edge: false, minH: 26 }));
  parts.push(dot(24, 60 + up, 2.2, 'coal'), dot(16, 66 + up, 1.6, 'pink', { minH: 20 }), ball(74, 74 + up, 7, 7, 'white', { lift: 0.2 }));
  parts.push(ball(20, 70 + up, 3, 2, 'pink', { minH: 26, edge: false }));
  return { w: 100, h: 100, parts, ax: 50 };
});

/* BALLOON — an item hanging from a balloon. v: the item 0 cocoa, 1 ice ball, 2 triple, 3 bucket, 4 cannon, 5 avalanche */
const ITEM_R = ['red', 'ice', 'scarf', 'bucket', 'blue', 'purple'];
def('balloon', (f, v) => {
  const sw = f ? 3 : -3, parts = [ball(50 + sw, 26, 24, 27, ITEM_R[v] || 'red', { lift: 0.1 }), shine(42 + sw, 16, 7, 9), poly([[46 + sw, 52], [54 + sw, 52], [50 + sw, 57]], ITEM_R[v] || 'red', 'flat', { tone: 2 })];
  parts.push(line(50 + sw, 57, 50, 72, 0.9, 'white', { edge: false }));
  parts.push(...itemParts(v, 50, 86, 1));
  return { w: 100, h: 102, parts, ax: 50 };
});
// an item's picture, its middle at cx, cy (units of a 30-wide box), scale s
function itemParts(v, cx, cy, s) {
  const out = [];
  if (v === 0) {        // a mug of hot cocoa with a marshmallow
    out.push(poly([[cx - 11 * s, cy - 12 * s], [cx + 11 * s, cy - 12 * s], [cx + 9 * s, cy + 13 * s], [cx - 9 * s, cy + 13 * s]], 'red', 'h'), ball(cx, cy - 12 * s, 11 * s, 3 * s, 'wood', { tone: 2 }), ball(cx + 3 * s, cy - 14 * s, 4 * s, 3 * s, 'white'), line(cx + 11 * s, cy - 6 * s, cx + 16 * s, cy + 2 * s, 3 * s, 'red', { tone: 1 }));
  } else if (v === 1) { // an ice ball
    out.push(ball(cx, cy, 13 * s, 13 * s, 'ice', { lift: 0.1 }), shine(cx - 5 * s, cy - 5 * s, 4 * s, 3 * s), line(cx - 6 * s, cy + 2 * s, cx + 4 * s, cy - 6 * s, 1 * s, 'ice', { tone: 3, edge: false, minH: 40 }));
  } else if (v === 2) { // three snowballs
    out.push(ball(cx - 8 * s, cy + 5 * s, 8 * s, 8 * s, 'snow'), ball(cx + 8 * s, cy + 5 * s, 8 * s, 8 * s, 'snow'), ball(cx, cy - 7 * s, 8 * s, 8 * s, 'snow', { lift: 0.1 }));
  } else if (v === 3) { // a tin bucket (a helmet)
    out.push(...bucket(cx, cy - 10 * s, 1 * s, 0.15, 'tin'));
  } else if (v === 4) { // the snow cannon: a little blue tube
    out.push(line(cx - 12 * s, cy + 6 * s, cx + 12 * s, cy - 6 * s, 9 * s, 'blue'), ball(cx + 12 * s, cy - 6 * s, 5 * s, 5 * s, 'snow'), ball(cx - 6 * s, cy + 12 * s, 6 * s, 4 * s, 'wood'));
  } else {              // the avalanche: a big star of snow
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; out.push(line(cx, cy, cx + Math.cos(a) * 14 * s, cy + Math.sin(a) * 14 * s, 3 * s, 'purple', { edge: false })); }
    out.push(ball(cx, cy, 7 * s, 7 * s, 'white', { lift: 0.2 }));
  }
  return out;
}
def('item', (f, v) => ({ w: 40, h: 40, parts: itemParts(v, 20, 22, 1.1), ax: 20, ay: 40 }));

/* ---------------- projectiles ---------------- */
def('ball', () => ({ w: 20, h: 20, parts: [ball(10, 10, 9.5, 9.5, 'snow', { lift: 0.08 })], ax: 10, ay: 10 }));
def('iceball', () => ({ w: 20, h: 20, parts: [ball(10, 10, 9.5, 9.5, 'ice', { lift: 0.1 }), shine(7, 7, 3, 2)], ax: 10, ay: 10 }));
def('bigball', (f) => ({ w: 40, h: 40, parts: [ball(20, 20, 19.5, 19.5, 'snow'), dot(14 + f * 3, 24, 1.6, 'coal', { minH: 20 }), dot(26 - f * 2, 12 + f * 3, 1.4, 'twig', { minH: 20 })], ax: 20, ay: 20 }));
def('icicle', () => ({ w: 16, h: 40, parts: [poly([[2, 0], [14, 0], [8, 40]], 'ice', 'h'), line(5, 2, 8, 30, 1.2, 'ice', { tone: -1, edge: false, minH: 20 })], ax: 8, ay: 20 }));

/* ---------------- MITTEN, seen from behind ----------------
   frames: 0 stand aiming, 1 throw (arm forward), 2 crouched, 3 crouched packing (mittens together), 4 hurt,
   5 cheer (both arms up), 6 / 7 side-step (left / right foot), 8 wind-up (the big ball held back) */
def('mitten', (f) => {
  const crouch = f === 2 || f === 3, dy = crouch ? 36 : 0, parts = [];
  const step = f === 6 ? -1 : f === 7 ? 1 : 0;
  // boots
  if (!crouch) parts.push(ball(40 - step * 2, 132, 9, 8, 'wood', { tone: 1.5 }), ball(60 + step * 2, 132 - Math.abs(step) * 3, 9, 8, 'wood', { tone: 1.5 }));
  // the coat: a red bell from the shoulders, its hem trimmed white
  const top = 54 + dy, hem = crouch ? 128 : 122;
  parts.push(poly([[32, top], [68, top], [80, hem - 6], [72, hem], [28, hem], [20, hem - 6]], 'red', 'h'));
  parts.push(poly([[20, hem - 7], [80, hem - 7], [74, hem + 1], [26, hem + 1]], 'white', 'h', { tone: 0.5 }));
  parts.push(line(50, top + 6, 50, hem - 8, 1.6, 'red', { tone: 2.2, minH: 50, edge: false }));     // the seam down the back
  parts.push(ball(50, top + 30, 9, 7, 'wood', { tone: 0.5, minH: 40 }));                           // the satchel of snowballs
  // the braids and the pom-pom hat
  const hy = 34 + dy;
  parts.push(ball(50, hy + 4, 22, 22, 'hair'));
  parts.push(line(34, hy + 10, 30 - step * 2, hy + 34, 6, 'hair'), line(66, hy + 10, 70 - step * 2, hy + 34, 6, 'hair'));
  parts.push(ball(30 - step * 2, hy + 36, 4, 4, 'red', { minH: 30 }), ball(70 - step * 2, hy + 36, 4, 4, 'red', { minH: 30 }));
  parts.push(ball(50, hy - 4, 22, 17, 'scarf'), poly([[28, hy + 2], [72, hy + 2], [72, hy + 9], [28, hy + 9]], 'scarf', 'h', { tone: 1.5 }));
  for (let i = 0; i < 5; i++) parts.push(line(32 + i * 9, hy - 14, 32 + i * 9, hy + 1, 1.4, 'scarf', { tone: 2, minH: 60, edge: false }));
  parts.push(ball(50, hy - 22, 9, 9, 'white', { lift: 0.1 }));
  // arms and mittens
  const mit = (x, y) => ball(x, y, 7, 6, 'blue', { lift: 0.05 });
  if (f === 1) { parts.push(line(36, top + 8, 24, top + 20, 9, 'red', { tone: 0.6 }), mit(22, top + 22), line(64, top + 8, 70, top - 18, 9, 'red'), mit(70, top - 22)); }
  else if (f === 8) { parts.push(line(36, top + 8, 24, top + 22, 9, 'red', { tone: 0.6 }), mit(22, top + 24), line(64, top + 8, 82, top - 8, 9, 'red'), mit(84, top - 12), ball(90, top - 22, 13, 13, 'snow', { lift: 0.08 })); }
  else if (f === 3) { parts.push(line(36, top + 8, 44, top + 30, 9, 'red', { tone: 0.6 }), line(64, top + 8, 56, top + 30, 9, 'red'), mit(46, top + 32), mit(56, top + 32), ball(51, top + 40, 8, 7, 'snow', { lift: 0.1 })); }
  else if (f === 2) { parts.push(line(36, top + 8, 28, top + 30, 9, 'red', { tone: 0.6 }), line(64, top + 8, 72, top + 30, 9, 'red'), mit(28, top + 32), mit(72, top + 32)); }
  else if (f === 4) { parts.push(line(36, top + 8, 16, top - 6, 9, 'red', { tone: 0.6 }), line(64, top + 8, 84, top - 6, 9, 'red'), mit(14, top - 9), mit(86, top - 9), shine(50, hy - 4, 10, 6)); }
  else if (f === 5) { parts.push(line(36, top + 8, 26, top - 26, 9, 'red', { tone: 0.6 }), line(64, top + 8, 74, top - 26, 9, 'red'), mit(25, top - 30), mit(75, top - 30)); }
  else { parts.push(line(36, top + 8, 26, top + 26, 9, 'red', { tone: 0.6 }), line(64, top + 8, 74, top + 4, 9, 'red'), mit(26, top + 28), mit(76, top + 1), ball(80, top - 4, 7, 7, 'snow', { lift: 0.1 })); }
  return { w: 100, h: 140, parts, ax: 50 };
});
// MITTEN from the front (the screens between the stages, the cast): frames 0 smile, 1 cheer, 2 cry, 3 wink with a snowball
def('mittenF', (f) => {
  const parts = [];
  parts.push(ball(40, 132, 9, 8, 'wood', { tone: 1.5 }), ball(60, 132, 9, 8, 'wood', { tone: 1.5 }));
  parts.push(poly([[32, 54], [68, 54], [80, 116], [72, 122], [28, 122], [20, 116]], 'red', 'h'));
  parts.push(poly([[20, 115], [80, 115], [74, 123], [26, 123]], 'white', 'h', { tone: 0.5 }));
  for (let i = 0; i < 3; i++) parts.push(dot(50, 70 + i * 14, 2.4, 'gold', { minH: 40 }));
  parts.push(poly([[30, 50], [70, 50], [70, 60], [30, 60]], 'scarf', 'h'), poly([[56, 56], [66, 58], [64, 84], [54, 82]], 'scarf', 'v'));
  parts.push(line(34, 34, 28, 60, 7, 'hair'), line(66, 34, 72, 60, 7, 'hair'), ball(28, 62, 4, 4, 'red', { minH: 30 }), ball(72, 62, 4, 4, 'red', { minH: 30 }));
  parts.push(ball(50, 36, 19, 18, 'skin', { lift: 0.1 }));
  parts.push(poly([[31, 28], [69, 28], [66, 36], [34, 36]], 'hair', 'h'));    // the fringe
  // the face
  if (f === 2) { parts.push(line(40, 38, 46, 40, 1.6, 'coal'), line(54, 40, 60, 38, 1.6, 'coal'), dot(40, 46, 1.6, 'blue'), dot(60, 46, 1.6, 'blue'), line(45, 48, 55, 48, 1.2, 'coal')); }
  else if (f === 3) { parts.push(dot(42, 39, 2.2, 'coal'), line(54, 40, 62, 39, 1.6, 'coal'), poly([[45, 45], [55, 45], [50, 50]], 'red', 'flat')); }
  else { parts.push(dot(42, 39, 2.4, 'coal'), dot(58, 39, 2.4, 'coal'), poly([[44, 45], [56, 45], [50, 51]], 'red', 'flat')); }
  parts.push(dot(36, 44, 3, 'pink', { minH: 40 }), dot(64, 44, 3, 'pink', { minH: 40 }));
  parts.push(ball(50, 22, 21, 15, 'scarf'), poly([[29, 26], [71, 26], [71, 33], [29, 33]], 'scarf', 'h', { tone: 1.5 }), ball(50, 4, 9, 9, 'white', { lift: 0.1 }));
  const mit = (x, y) => ball(x, y, 7, 6, 'blue', { lift: 0.05 });
  if (f === 1) parts.push(line(34, 62, 22, 30, 9, 'red'), line(66, 62, 78, 30, 9, 'red'), mit(21, 26), mit(79, 26));
  else if (f === 3) parts.push(line(34, 62, 26, 84, 9, 'red'), mit(25, 86), line(66, 62, 80, 50, 9, 'red'), mit(82, 47), ball(86, 38, 9, 9, 'snow', { lift: 0.1 }));
  else parts.push(line(34, 62, 26, 88, 9, 'red'), line(66, 62, 74, 88, 9, 'red'), mit(26, 90), mit(74, 90));
  return { w: 100, h: 140, parts, ax: 50 };
});
// GRANDPA (the village elder in the opening and ending) — frames 0 talk, 1 worried
def('elder', (f) => {
  const parts = [ball(50, 110, 30, 34, 'brick', { tone: 0.5 }), ball(50, 52, 18, 17, 'skin', { lift: 0.1 })];
  parts.push(ball(50, 72, 22, 18, 'white', { lift: 0.1 }), ball(50, 84, 12, 14, 'white'));   // the beard
  parts.push(dot(43, 50, 2, 'coal'), dot(57, 50, 2, 'coal'), ball(50, 58, 4, 3, 'pink'));
  if (f === 1) parts.push(line(38, 44, 46, 46, 1.4, 'white'), line(62, 44, 54, 46, 1.4, 'white'));
  parts.push(ball(50, 34, 22, 12, 'navy'), ball(50, 26, 6, 6, 'white'));
  parts.push(line(78, 70, 86, 140, 3, 'wood'));
  return { w: 100, h: 140, parts, ax: 50 };
});

/* ---------------- props of the fronts ---------------- */
// a snow-laden pine; v: 0 day, 1 dusk (warm-lit), 2 frosted blue
def('pine', (f, v) => {
  const parts = [line(50, 140, 50, 120, 8, 'wood', { tone: 1 })], tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const y = 124 - i * 22, w = 46 - i * 8;
    parts.push(poly([[50 - w, y], [50 + w, y], [50, y - 38]], 'pine', 'h', { tone: v === 2 ? 1 : 0 }));
    // snow on each tier: a lumpy cap along the top slopes
    parts.push(poly([[50 - w * 0.86, y - 4], [50 - w * 0.5, y - 12], [50 - w * 0.2, y - 8], [50, y - 38], [50 + w * 0.3, y - 10], [50 + w * 0.6, y - 14], [50 + w * 0.9, y - 4], [50 + w * 0.55, y - 9], [50 + w * 0.25, y - 4], [50 - w * 0.1, y - 9], [50 - w * 0.45, y - 5]], 'snow', 'h', { tone: v === 1 ? 0.6 : 0 }));
  }
  return { w: 100, h: 140, parts, ax: 50 };
});
// a village house with a heavy snow roof; v: 0 red, 1 blue, 2 yellow (warm windows)
def('house', (f, v) => {
  const wr = ['brick', 'navy', 'wood'][v || 0], parts = [];
  parts.push(poly([[10, 60], [110, 60], [110, 130], [10, 130]], wr, 'h'));
  for (let i = 0; i < 6; i++) parts.push(line(10, 70 + i * 11, 110, 70 + i * 11, 0.8, wr, { tone: 1.8, minH: 50, edge: false }));
  // windows glowing
  parts.push(poly([[22, 76], [44, 76], [44, 98], [22, 98]], 'gold', 'd', { lift: 0.2 }), line(33, 76, 33, 98, 1.4, 'wood', { tone: 2 }), line(22, 87, 44, 87, 1.4, 'wood', { tone: 2 }));
  parts.push(poly([[76, 84], [98, 84], [98, 130], [76, 130]], 'wood', 'h', { tone: 1.4 }), dot(93, 108, 1.6, 'gold'));
  // the roof heaped with snow, icicles under the eaves
  parts.push(poly([[2, 64], [60, 14], [118, 64]], 'brick', 'h', { tone: 2 }));
  parts.push(poly([[-2, 66], [10, 52], [60, 8], [112, 52], [122, 66], [100, 62], [80, 66], [60, 60], [40, 66], [20, 62]], 'snow', 'd'));
  for (let i = 0; i < 7; i++) parts.push(poly([[8 + i * 16, 64], [14 + i * 16, 64], [11 + i * 16, 72 + (i % 3) * 4]], 'ice', 'h', { minH: 40 }));
  parts.push(poly([[84, 10], [96, 10], [96, 34], [84, 30]], 'brick', 'h'), ball(90, 8, 9, 5, 'snow'));   // the chimney
  parts.push(poly([[0, 126], [120, 126], [124, 134], [-4, 134]], 'snow', 'v', { tone: 0.5 }));
  return { w: 120, h: 134, parts, ax: 60 };
});
// a stretch of picket fence under snow
def('fence', () => {
  const parts = [line(0, 30, 100, 30, 3, 'wood', { tone: 1 }), line(0, 46, 100, 46, 3, 'wood', { tone: 1 })];
  for (let i = 0; i < 5; i++) parts.push(poly([[6 + i * 20, 56], [16 + i * 20, 56], [16 + i * 20, 14], [11 + i * 20, 8], [6 + i * 20, 14]], 'wood', 'h'), ball(11 + i * 20, 10, 6, 4, 'snow'));
  parts.push(poly([[-4, 52], [104, 52], [104, 60], [-4, 60]], 'snow', 'v', { tone: 0.3 }));
  return { w: 100, h: 60, parts, ax: 50 };
});
// a street lamp (lit), v: 0 village iron, 1 castle ice
def('lamp', (f, v) => {
  const r = v ? 'ice' : 'black', parts = [line(20, 140, 20, 26, 4, r), line(12, 140, 28, 140, 6, r)];
  parts.push(poly([[10, 10], [30, 10], [34, 30], [6, 30]], r, 'h'), poly([[12, 14], [28, 14], [30, 28], [10, 28]], 'gold', 'd', { lift: 0.4 }), ball(20, 8, 12, 5, 'snow'));
  return { w: 40, h: 142, parts, ax: 20 };
});
// a heap of snow (low cover in the field)
def('bank', (f, v) => ({ w: 100, h: 40, parts: [ball(30, 30, 30, 16, 'snow'), ball(66, 28, 34, 20, 'snow', { lift: 0.05 }), ball(50, 34, 46, 10, 'snow', { tone: 0.5 })], ax: 50 }));
// a block of ice (frozen lake, castle)
def('iceblock', () => ({ w: 80, h: 70, parts: [poly([[6, 66], [74, 66], [70, 14], [12, 8]], 'ice', 'd'), poly([[12, 8], [70, 14], [62, 4], [20, 0]], 'ice', 'h', { tone: -1 }), line(24, 20, 40, 54, 1.2, 'ice', { tone: 3, minH: 30, edge: false }), shine(26, 18, 5, 8)], ax: 40 }));
// an igloo
def('igloo', () => {
  const parts = [ball(60, 70, 58, 50, 'snow')];
  for (let i = 1; i < 4; i++) parts.push(line(8 + i * 3, 70 - i * 14, 112 - i * 3, 70 - i * 14, 0.8, 'snow', { tone: 2.6, minH: 40, edge: false }));
  parts.push(ball(60, 104, 20, 16, 'snow', { tone: 0.6 }), ball(60, 108, 13, 12, 'black'));
  return { w: 120, h: 120, parts, ax: 60 };
});
// a pennant of the snowman army on a pole; v: frame of the flutter
def('flag', (f) => {
  const w = f ? 4 : -4, parts = [line(10, 120, 10, 4, 3, 'wood')];
  parts.push(poly([[12, 6], [58, 12 + w], [56, 30 + w], [12, 34]], 'blue', 'h'), ball(32, 20, 7, 7, 'snow', { edge: false }), ball(32, 12, 5, 5, 'snow', { edge: false }));
  return { w: 64, h: 122, parts, ax: 10 };
});
// a snow-covered rock (mountain pass)
def('rock', () => ({ w: 100, h: 70, parts: [poly([[4, 68], [96, 68], [84, 24], [56, 6], [24, 18]], 'black', 'd'), poly([[22, 20], [56, 6], [86, 26], [70, 24], [56, 16], [38, 24]], 'snow', 'h')], ax: 50 }));
// a little wooden hut / watchtower of the snowmen (forest)
def('tower', () => {
  const parts = [line(20, 160, 26, 70, 4, 'wood'), line(80, 160, 74, 70, 4, 'wood'), line(22, 120, 78, 100, 2, 'wood', { tone: 1 }), line(78, 120, 22, 100, 2, 'wood', { tone: 1 })];
  parts.push(poly([[10, 50], [90, 50], [90, 74], [10, 74]], 'wood', 'h'), poly([[4, 52], [50, 20], [96, 52]], 'snow', 'd'));
  return { w: 100, h: 160, parts, ax: 50 };
});

window.SnowItems = { R: ITEM_R };
})();
