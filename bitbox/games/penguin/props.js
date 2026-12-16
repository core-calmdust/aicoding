/* PENGUIN SLIDER — what lies along the run: fish, rocks, seals, walruses, ice spikes, crystals, pines, flags, signs, the
   checkpoint and finish gates, the colony cheering … as world sprites (PenguinArt.sprite: drawn in world units, snapped to
   the palette, outlined, with halved copies, graded by the course's light). claude/bitbox-penguin-spec.md §5.
   The sun (or the lamp of the aurora) is up to the left: every rounded thing is lit on its upper left and shaded on its
   lower right, with a hard terminator, two or three steps of shade and a glint — a cel-painted 80s sprite.
   Made per course on first use and kept while it is played. */
(function () {
'use strict';
const A = window.PenguinArt, { BP, H, rndOf, sprite } = A;

// a lit ellipse: the shadow side, the body, the light side, a glint
function ball(g, x, y, rx, ry, c0, c1, c2, c3) {
  H.ell(g, x, y, rx, ry, c0); H.ell(g, x - rx * 0.12, y - ry * 0.12, rx * 0.86, ry * 0.84, c1);
  H.ell(g, x - rx * 0.32, y - ry * 0.34, rx * 0.5, ry * 0.42, c2); if (c3) H.ell(g, x - rx * 0.45, y - ry * 0.5, rx * 0.16, ry * 0.12, c3);
}
// a snow cap lying over a shape's top: a lumpy white mound with a blue underside
function cap(g, x, y, w, h) {
  g.beginPath(); g.moveTo(x - w / 2, y + h * 0.4);
  for (let k = 0; k <= 8; k++) { const t = k / 8, xx = x - w / 2 + w * t; g.quadraticCurveTo(xx - w / 16, y - h * (0.7 + 0.3 * Math.sin(t * Math.PI)), xx, y - h * Math.sin(t * Math.PI) * 0.9); }
  g.lineTo(x + w / 2, y + h * 0.4); g.quadraticCurveTo(x, y + h * 0.9, x - w / 2, y + h * 0.4); H.fill(g, 'sn5');
  g.beginPath(); g.moveTo(x - w / 2, y + h * 0.4); g.quadraticCurveTo(x, y + h * 0.95, x + w / 2, y + h * 0.4); g.quadraticCurveTo(x, y + h * 0.6, x - w / 2, y + h * 0.4); H.fill(g, 'sn2');
}

/* ---------------- fish ---------------- */
// lying on the snow, side on, flopping (two frames). gold: the golden fish, rimmed in light
function fish(gold, f, G) {
  const c = gold ? ['gd0', 'gd1', 'gd2', 'gd3'] : ['fs0', 'fs1', 'fs2', 'fs3'];
  return sprite(1.6, 0.9, 0.8, 0.9, 40, g => {
    g.save(); g.translate(0.8, 0.5); g.rotate(f ? -0.18 : 0.12);
    // tail
    H.poly(g, [0.5, 0, 0.78, -0.26, 0.72, 0, 0.78, 0.26], c[1]); H.poly(g, [0.52, 0, 0.74, -0.2, 0.7, 0], c[2]);
    // body
    H.ell(g, 0, 0, 0.58, 0.24, c[0]); H.ell(g, -0.02, -0.03, 0.54, 0.19, c[1]); H.ell(g, -0.06, -0.08, 0.42, 0.1, c[2]); H.ell(g, -0.12, -0.11, 0.2, 0.04, c[3]);
    // belly sheen, scales, fins
    H.ell(g, 0, 0.1, 0.44, 0.07, gold ? 'gd3' : 'fs3');
    for (let k = 0; k < 5; k++) { g.strokeStyle = BP[c[0]]; g.lineWidth = 0.025; g.beginPath(); g.arc(-0.2 + k * 0.12, -0.02, 0.06, -1.2, 1.2); g.stroke(); }
    H.poly(g, [-0.05, -0.2, 0.15, -0.36, 0.25, -0.2], c[1]); H.poly(g, [0.02, 0.18, 0.16, 0.3, 0.22, 0.17], c[1]);
    // the eye, the gill
    H.ell(g, -0.4, -0.05, 0.07, 0.07, 'white'); H.ell(g, -0.41, -0.05, 0.04, 0.045, 'ink'); H.ell(g, -0.43, -0.07, 0.015, 0.015, 'white');
    g.strokeStyle = BP[c[0]]; g.lineWidth = 0.03; g.beginPath(); g.arc(-0.27, 0, 0.12, -1.1, 1.1); g.stroke();
    if (gold) { H.glint(g, -0.2, -0.28, 0.14, 'gd3'); H.glint(g, 0.4, 0.2, 0.1, 'white'); }
    g.restore();
  }, { G });
}

/* ---------------- rocks, boulders, banks, spikes ---------------- */
function rock(v, G, big) {
  const w = big ? 2.8 : 2.0, h = big ? 2.2 : 1.5, r = rndOf(40 + v * 7 + (big ? 100 : 0));
  return sprite(w, h, w / 2, h, big ? 22 : 30, g => {
    const pts = []; const n = 9;
    for (let k = 0; k < n; k++) { const a = Math.PI + k / (n - 1) * Math.PI, rr = 0.85 + r() * 0.25; pts.push(w / 2 + Math.cos(a) * w * 0.46 * rr, h - 0.05 + Math.sin(a) * h * 0.92 * rr); }
    pts.push(w * 0.96, h, w * 0.04, h);
    H.poly(g, pts, 'rk1');
    // facets: a lit face to the upper left, a dark face to the lower right
    H.poly(g, [w * 0.1, h * 0.9, w * 0.2, h * 0.35, w * 0.45, h * 0.12, w * 0.55, h * 0.5, w * 0.35, h * 0.95], 'rk3');
    H.poly(g, [w * 0.2, h * 0.4, w * 0.42, h * 0.16, w * 0.5, h * 0.42, w * 0.3, h * 0.6], 'rk4');
    H.poly(g, [w * 0.55, h * 0.5, w * 0.82, h * 0.42, w * 0.9, h * 0.95, w * 0.55, h * 0.98], 'rk0');
    H.line(g, [w * 0.45, h * 0.15, w * 0.55, h * 0.5, w * 0.5, h * 0.95], 'rk2', 0.05);
    for (let k = 0; k < 8; k++) H.rect(g, w * (0.15 + r() * 0.6), h * (0.3 + r() * 0.6), 0.06, 0.06, r() < 0.5 ? 'rk5' : 'rk0');
    cap(g, w * 0.46, h * 0.2, w * 0.66, h * 0.24);
    // snow drifted at its foot
    H.ell(g, w * 0.5, h - 0.04, w * 0.5, 0.14, 'sn4'); H.ell(g, w * 0.4, h - 0.08, w * 0.3, 0.06, 'sn5');
  }, { G });
}
function bank(v, G) {
  const r = rndOf(90 + v);
  return sprite(3.2, 1.1, 1.6, 1.1, 24, g => {
    g.beginPath(); g.moveTo(0, 1.1); for (let k = 0; k <= 10; k++) { const t = k / 10; g.lineTo(t * 3.2, 1.1 - Math.sin(t * Math.PI) * (0.7 + r() * 0.35)); } g.closePath(); H.fill(g, 'sn3');
    g.beginPath(); g.moveTo(0.2, 1.0); for (let k = 0; k <= 10; k++) { const t = k / 10; g.lineTo(0.2 + t * 2.4, 1.0 - Math.sin(t * Math.PI) * 0.75); } g.closePath(); H.fill(g, 'sn5');
    H.ell(g, 2.4, 0.95, 0.8, 0.12, 'sn2');
    for (let k = 0; k < 6; k++) H.glint(g, 0.4 + r() * 2.4, 0.4 + r() * 0.5, 0.08, 'white');
  }, { G });
}
// an ice spike cluster: hexagonal shards, lit faces and dark faces
function shards(g, cx, base, list, cols) {
  for (const [dx, h, w, lean] of list) {
    const x = cx + dx, tx = x + lean * h, ty = base - h;
    H.poly(g, [x - w, base, tx, ty, x + w, base], cols[1]);
    H.poly(g, [x - w, base, tx, ty, x - w * 0.1, base], cols[2]);
    H.poly(g, [x - w * 0.6, base, tx, ty, x - w * 0.3, base], cols[3]);
    H.poly(g, [x + w * 0.3, base, tx, ty, x + w, base], cols[0]);
  }
}
function spike(v, G) {
  const lists = [
    [[-0.45, 1.2, 0.22, -0.12], [0.05, 1.9, 0.3, 0.05], [0.5, 1.3, 0.24, 0.16], [-0.1, 0.8, 0.2, -0.3]],
    [[-0.3, 1.6, 0.28, -0.08], [0.35, 1.1, 0.22, 0.2], [0.0, 0.7, 0.2, 0]],
    [[-0.5, 0.9, 0.2, -0.25], [0.0, 1.5, 0.3, 0], [0.48, 1.8, 0.26, 0.1]],
  ];
  return sprite(2.0, 2.2, 1.0, 2.2, 30, g => {
    shards(g, 1.0, 2.15, lists[v], ['ic2', 'ic4', 'ic5', 'ic6']);
    H.ell(g, 1.0, 2.12, 0.9, 0.1, 'ic3');
    H.glint(g, 0.7, 0.7, 0.16, 'white');
  }, { G });
}
// a crystal cluster at the foot of the cavern wall, glowing (the glow is laid by render.js)
function crystal(v, G) {
  const lists = [
    [[-0.4, 1.1, 0.2, -0.3], [0.0, 2.0, 0.26, 0], [0.38, 1.4, 0.22, 0.25]],
    [[-0.2, 1.6, 0.25, -0.12], [0.3, 1.0, 0.2, 0.3], [-0.5, 0.7, 0.16, -0.45]],
    [[0.0, 1.3, 0.24, 0.05], [-0.35, 0.9, 0.18, -0.35], [0.4, 1.8, 0.24, 0.12]],
  ];
  return sprite(1.8, 2.2, 0.9, 2.2, 28, g => {
    H.ell(g, 0.9, 2.1, 0.8, 0.14, 'ic1');
    shards(g, 0.9, 2.15, lists[v], ['ln0', 'ln1', 'ln2', 'white']);
  }, { G });
}
// icicles hanging from the roof (anchored at their top)
function stalac(v, G) {
  const r = rndOf(300 + v);
  return sprite(3.4, 2.6, 1.7, 0, 24, g => {
    H.ell(g, 1.7, 0.1, 1.7, 0.35, 'ic1');
    for (let k = 0; k < 9; k++) { const x = 0.25 + k * 0.36 + (r() - 0.5) * 0.1, l = 0.6 + r() * 1.9, w2 = 0.1 + r() * 0.08; H.poly(g, [x - w2, 0.1, x + w2, 0.1, x + w2 * 0.1, 0.1 + l], 'ic4'); H.poly(g, [x - w2, 0.1, x - w2 * 0.1, 0.1, x - w2 * 0.2, 0.1 + l * 0.8], 'ic6'); }
  }, { G });
}
// a falling icicle (dropped from the roof when the slider comes near)
function icicle(G) {
  return sprite(0.9, 2.8, 0.45, 2.8, 30, g => {
    H.poly(g, [0.05, 0, 0.85, 0, 0.45, 2.75], 'ic3'); H.poly(g, [0.05, 0, 0.42, 0, 0.42, 2.5], 'ic5'); H.poly(g, [0.18, 0, 0.28, 0, 0.42, 2.2], 'ic6');
    H.ell(g, 0.45, 0.05, 0.42, 0.1, 'ic2');
  }, { G });
}

/* ---------------- pines ---------------- */
// a fir weighed down with snow: tiers of dark needles, each with a lit edge and a load of snow on top
function pine(v, G) {
  const r = rndOf(500 + v), caked = v >= 3, tiers = 5 + (v % 3);
  return sprite(3.4, 7.2, 1.7, 7.2, 18, g => {
    H.rect(g, 1.55, 5.9, 0.3, 1.3, 'wd1'); H.rect(g, 1.55, 5.9, 0.1, 1.3, 'wd3');
    for (let k = 0; k < tiers; k++) {
      const t = k / (tiers - 1), y = 0.4 + t * 5.4, hw = 0.35 + t * 1.25 + (r() - 0.5) * 0.12, hh = 1.4;
      H.poly(g, [1.7, y - hh * 0.9, 1.7 - hw, y + 0.5, 1.7 - hw * 0.4, y + 0.38, 1.7, y + 0.56, 1.7 + hw * 0.5, y + 0.4, 1.7 + hw, y + 0.52], 'pn1');
      H.poly(g, [1.7, y - hh * 0.9, 1.7 - hw, y + 0.5, 1.7 - hw * 0.4, y + 0.38, 1.7 - 0.1, y + 0.3], 'pn3');
      H.poly(g, [1.7, y - hh * 0.9, 1.7 + hw, y + 0.52, 1.7 + hw * 0.5, y + 0.42], 'pn0');
      // its load of snow
      const sw = hw * (caked ? 1.0 : 0.85);
      g.beginPath(); g.moveTo(1.7 - sw, y + 0.42); g.quadraticCurveTo(1.7 - sw * 0.5, y - 0.1, 1.7, y - hh * 0.75); g.quadraticCurveTo(1.7 + sw * 0.4, y - 0.05, 1.7 + sw * 0.9, y + 0.36);
      g.quadraticCurveTo(1.7, y + 0.18 + (caked ? 0.1 : 0), 1.7 - sw, y + 0.42); H.fill(g, 'sn4');
      g.beginPath(); g.moveTo(1.7 - sw, y + 0.42); g.quadraticCurveTo(1.7 - sw * 0.5, y - 0.05, 1.7 - 0.1, y - hh * 0.6); g.quadraticCurveTo(1.7 - sw * 0.3, y + 0.1, 1.7 - sw * 0.6, y + 0.36); H.fill(g, 'sn5');
      for (let q = 0; q < 3; q++) H.ell(g, 1.7 - sw + q * sw * 0.8, y + 0.42 + r() * 0.06, 0.12, 0.08, 'sn3');
      if (caked) H.ell(g, 1.7, y + 0.2, hw * 0.7, 0.25, 'sn4');
    }
    H.ell(g, 1.7, 7.1, 1.4, 0.16, 'sn3');
  }, { G });
}

/* ---------------- seals and walruses ---------------- */
// a seal asleep across the run (side on), its belly a springboard: frames 0/1 breathing
function seal(f, G) {
  return sprite(3.4, 1.7, 1.7, 1.7, 28, g => {
    const br = f ? 0.05 : 0;
    // body
    g.beginPath(); g.moveTo(0.3, 1.5); g.quadraticCurveTo(0.2, 0.55 - br, 1.3, 0.5 - br); g.quadraticCurveTo(2.5, 0.45 - br, 2.9, 1.05); g.quadraticCurveTo(3.2, 1.35, 3.3, 1.1); g.lineTo(3.3, 1.55); g.lineTo(0.3, 1.6); g.closePath(); H.fill(g, 'sl1');
    g.beginPath(); g.moveTo(0.5, 1.2); g.quadraticCurveTo(0.6, 0.65 - br, 1.4, 0.62 - br); g.quadraticCurveTo(2.3, 0.6 - br, 2.6, 1.0); g.quadraticCurveTo(1.6, 0.8, 0.5, 1.2); H.fill(g, 'sl2');
    H.ell(g, 1.2, 0.75 - br, 0.5, 0.1, 'sl3');
    // the pale belly line, spots
    H.ell(g, 1.7, 1.48, 1.3, 0.14, 'sl3');
    for (const [x, y] of [[1.0, 0.9], [1.5, 0.8], [2.1, 0.95], [1.8, 1.15], [1.2, 1.2], [2.4, 1.2]]) H.ell(g, x, y - br, 0.08, 0.06, 'sl0');
    // flippers
    H.poly(g, [3.0, 1.3, 3.4, 1.0, 3.38, 1.5], 'sl1'); H.poly(g, [3.05, 1.35, 3.35, 1.25, 3.38, 1.5], 'sl0');
    H.ell(g, 1.5, 1.52, 0.35, 0.1, 'sl0');
    // head resting, eyes shut, whiskers, a nose
    H.ell(g, 0.52, 1.1, 0.48, 0.42, 'sl1'); H.ell(g, 0.45, 1.02, 0.36, 0.3, 'sl2'); H.ell(g, 0.36, 0.94, 0.16, 0.1, 'sl3');
    H.line(g, [0.3, 1.04, 0.44, 1.08], 'ink', 0.05); H.line(g, [0.55, 1.02, 0.68, 1.04], 'ink', 0.05);
    H.ell(g, 0.12, 1.2, 0.1, 0.08, 'ink'); H.ell(g, 0.22, 1.24, 0.16, 0.1, 'sl3');
    for (let k = -1; k <= 1; k++) H.line(g, [0.2, 1.26, -0.08, 1.24 + k * 0.08], 'sl4', 0.025);
    H.ell(g, 1.7, 1.62, 1.6, 0.1, 'sn2');
  }, { G });
}
// a walrus, facing the run: a wall of blubber with tusks. frames: 0 sitting, 1 bellowing (head up)
function walrus(f, G) {
  return sprite(4.2, 3.2, 2.1, 3.2, 24, g => {
    const hy = f ? -0.12 : 0;
    // the body, a great brown mound
    g.beginPath(); g.moveTo(0.2, 3.1); g.quadraticCurveTo(0.1, 1.2, 2.1, 1.0); g.quadraticCurveTo(4.1, 1.2, 4.0, 3.1); g.closePath(); H.fill(g, 'wl1');
    g.beginPath(); g.moveTo(0.5, 2.9); g.quadraticCurveTo(0.6, 1.4, 2.0, 1.25); g.quadraticCurveTo(1.0, 1.9, 1.1, 3.0); g.closePath(); H.fill(g, 'wl2');
    for (let k = 0; k < 5; k++) H.curve(g, [0.6 + k * 0.7, 1.8 + (k & 1) * 0.2, 0.8 + k * 0.7, 2.3, 0.7 + k * 0.7, 2.8], 'wl0', 0.05);
    // flippers out front
    H.ell(g, 0.7, 3.0, 0.6, 0.18, 'wl0'); H.ell(g, 3.5, 3.0, 0.6, 0.18, 'wl0');
    // the head: bristly muzzle, little eyes, the tusks
    H.ell(g, 2.1, 1.35 + hy, 1.0, 0.8, 'wl1'); H.ell(g, 1.9, 1.2 + hy, 0.7, 0.5, 'wl2'); H.ell(g, 1.75, 1.05 + hy, 0.3, 0.16, 'wl3');
    H.ell(g, 1.75, 1.75 + hy, 0.42, 0.34, 'wl3'); H.ell(g, 2.45, 1.75 + hy, 0.42, 0.34, 'wl3'); H.ell(g, 1.7, 1.66 + hy, 0.22, 0.14, 'wl4'); H.ell(g, 2.4, 1.66 + hy, 0.22, 0.14, 'wl4');
    for (let k = 0; k < 14; k++) H.rect(g, 1.45 + (k % 7) * 0.18, 1.62 + Math.floor(k / 7) * 0.16 + hy, 0.04, 0.04, 'wl0');
    H.poly(g, [1.85, 1.95 + hy, 2.0, 1.95 + hy, 1.82, 2.95 + hy], 'tk'); H.poly(g, [2.2, 1.95 + hy, 2.35, 1.95 + hy, 2.38, 2.95 + hy], 'tk');
    H.line(g, [1.92, 2.0 + hy, 1.84, 2.85 + hy], 'white', 0.04);
    // eyes, cross
    for (const sd of [-1, 1]) { H.ell(g, 2.1 + sd * 0.42, 1.08 + hy, 0.1, 0.08, 'ink'); H.line(g, [2.1 + sd * 0.25, 0.92 + hy, 2.1 + sd * 0.6, 0.98 + hy], 'wl0', 0.07); }
    H.ell(g, 2.1, 3.12, 2.0, 0.1, 'sn2');
  }, { G });
}

/* ---------------- flags, poles, signs ---------------- */
function flag(v, f, G) {
  const c = v ? ['bu0', 'bu1', 'bu2'] : ['rd0', 'rd1', 'rd3'];
  return sprite(1.2, 2.8, 0.15, 2.8, 30, g => {
    H.rect(g, 0.08, 0.2, 0.12, 2.6, 'ink2'); H.rect(g, 0.08, 0.2, 0.05, 2.6, 'sl3');
    const wv = f ? 0.08 : -0.06;
    H.poly(g, [0.2, 0.25, 1.1, 0.45 + wv, 1.05, 1.2 + wv, 0.2, 1.05], c[1]);
    H.poly(g, [0.2, 0.25, 0.65, 0.35 + wv * 0.5, 0.62, 1.1 + wv * 0.5, 0.2, 1.05], c[2]);
    H.poly(g, [0.65, 0.35, 1.1, 0.45 + wv, 1.05, 1.2 + wv, 0.62, 1.1], c[0]);
    H.ell(g, 0.14, 0.18, 0.1, 0.1, 'ye2');
    H.ell(g, 0.15, 2.78, 0.3, 0.06, 'sn2');
  }, { G });
}
// the red-and-white pole at a crevasse's lip
function pole(G) {
  return sprite(0.9, 2.8, 0.2, 2.8, 30, g => {
    for (let k = 0; k < 7; k++) H.rect(g, 0.12, 0.3 + k * 0.36, 0.18, 0.36, k & 1 ? 'white' : 'rd2');
    H.rect(g, 0.25, 0.3, 0.05, 2.5, 'ink2');
    H.poly(g, [0.3, 0.3, 0.85, 0.45, 0.3, 0.75], 'ye2'); H.poly(g, [0.3, 0.3, 0.6, 0.38, 0.3, 0.55], 'ye3');
    H.ell(g, 0.2, 2.78, 0.3, 0.06, 'sn2');
  }, { G });
}
// a wooden board on a post: the icon says it all (a hop over a gap, an arrow, a narrow bridge, the wind)
function sign(v, G) {
  return sprite(2.6, 3.2, 1.3, 3.2, 30, g => {
    H.rect(g, 1.18, 1.5, 0.24, 1.7, 'wd1'); H.rect(g, 1.18, 1.5, 0.08, 1.7, 'wd3');
    // the board: yellow with a black rim (a warning), a snow cap
    H.poly(g, [0.1, 0.25, 2.5, 0.25, 2.5, 1.75, 0.1, 1.75], 'ink'); H.poly(g, [0.2, 0.35, 2.4, 0.35, 2.4, 1.65, 0.2, 1.65], 'ye2'); H.rect(g, 0.2, 0.35, 2.2, 0.12, 'ye3'); H.rect(g, 0.2, 1.5, 2.2, 0.15, 'ye1');
    cap(g, 1.3, 0.28, 2.6, 0.14);
    g.save(); g.translate(1.3, 1.0);
    if (v === 'jump') {
      // a gap (two edges) and a little penguin arcing over it
      H.rect(g, -0.9, 0.3, 0.6, 0.18, 'ink'); H.rect(g, 0.3, 0.3, 0.6, 0.18, 'ink');
      g.beginPath(); g.moveTo(-0.6, 0.2); g.quadraticCurveTo(0, -0.75, 0.6, 0.2); g.lineWidth = 0.07; g.setLineDash([0.12, 0.1]); g.strokeStyle = BP.ink; g.stroke(); g.setLineDash([]);
      H.ell(g, 0, -0.38, 0.22, 0.14, 'ink'); H.ell(g, -0.17, -0.42, 0.08, 0.06, 'or1');
    } else if (v === 'left' || v === 'right') {
      const s = v === 'left' ? -1 : 1;
      H.poly(g, [s * 0.75, 0, s * 0.1, -0.5, s * 0.1, -0.2, -s * 0.7, -0.2, -s * 0.7, 0.2, s * 0.1, 0.2, s * 0.1, 0.5], 'ink');
    } else if (v === 'bridge') {
      H.rect(g, -0.9, 0.1, 0.4, 0.3, 'ink'); H.rect(g, 0.5, 0.1, 0.4, 0.3, 'ink'); H.rect(g, -0.5, 0.1, 1.0, 0.1, 'ink');
      H.ell(g, 0, -0.18, 0.2, 0.15, 'ink'); H.poly(g, [-0.1, -0.5, 0.1, -0.5, 0, -0.32], 'ink');
    } else if (v === 'narrow') {
      // the road-narrows mark: two walls bending in toward each other
      for (const sd of [-1, 1]) { H.line(g, [sd * 0.75, 0.5, sd * 0.75, 0.15, sd * 0.3, -0.2, sd * 0.3, -0.55], 'ink', 0.14); }
      H.poly(g, [-0.62, -0.05, -0.38, 0.05, -0.55, 0.22], 'rd1'); H.poly(g, [0.62, -0.05, 0.38, 0.05, 0.55, 0.22], 'rd1');
    } else if (v === 'ice') {
      // slippery: a penguin skidding sideways on a sheet of blue ice
      H.poly(g, [-0.95, 0.42, 0.95, 0.42, 0.85, 0.52, -0.85, 0.52], 'ic3'); H.rect(g, -0.7, 0.42, 0.5, 0.04, 'ic6');
      g.save(); g.translate(0.1, 0.08); g.rotate(-0.5); H.ell(g, 0, 0, 0.42, 0.2, 'ink'); H.ell(g, 0.36, -0.05, 0.13, 0.11, 'ink'); H.poly(g, [0.47, -0.06, 0.62, -0.02, 0.47, 0.02], 'or1'); g.restore();
      for (let k = 0; k < 3; k++) H.line(g, [-0.85 + k * 0.08, -0.3 + k * 0.22, -0.5 + k * 0.08, -0.3 + k * 0.22], 'ink', 0.06);
    } else if (v === 'wind') {
      for (let k = -1; k <= 1; k++) H.curve(g, [-0.8, k * 0.28, 0, k * 0.28 - 0.06, 0.55, k * 0.28 + 0.02, 0.7, k * 0.28 - 0.14], 'ink', 0.09);
    }
    g.restore();
    H.ell(g, 1.3, 3.18, 0.5, 0.06, 'sn2');
  }, { G });
}

/* ---------------- the colony: penguins cheering at the side ---------------- */
function fan(v, f, G) {
  const sc = ['rd2', 'bu2', 'gn2', 'ye2'][v], hat = v === 1 || v === 3;
  return sprite(1.4, 1.9, 0.7, 1.9, 34, g => {
    const up = f ? -0.12 : 0;
    // body (facing us)
    H.ell(g, 0.7, 1.15, 0.5, 0.68, 'pg1'); H.ell(g, 0.7, 1.25, 0.36, 0.55, 'bl2'); H.ell(g, 0.62, 1.15, 0.14, 0.3, 'white');
    H.ell(g, 0.5, 1.84, 0.18, 0.07, 'or1'); H.ell(g, 0.9, 1.84, 0.18, 0.07, 'or1');
    // flippers: one waving (or a little flag)
    H.ell(g, 0.22, 1.2, 0.1, 0.32, 'pg1', 0.4);
    g.save(); g.translate(1.18, 0.95); g.rotate(f ? -2.4 : -1.9); H.ell(g, 0, 0.25, 0.1, 0.3, 'pg1'); g.restore();
    if (v === 2) { H.rect(g, 1.3, 0.05 + up, 0.04, 0.7, 'wd2'); H.poly(g, [1.34, 0.05 + up, 1.7, 0.18 + up, 1.34, 0.32 + up], 'rd2'); }
    // head
    H.ell(g, 0.7, 0.48, 0.34, 0.3, 'pg1'); H.ell(g, 0.7, 0.55, 0.22, 0.16, 'bl2');
    H.ell(g, 0.6, 0.48, 0.05, 0.06, 'ink'); H.ell(g, 0.8, 0.48, 0.05, 0.06, 'ink');
    H.poly(g, [0.64, 0.58, 0.76, 0.58, 0.7, f ? 0.72 : 0.68], 'or2');
    // scarf / a knitted hat
    H.ell(g, 0.7, 0.78, 0.3, 0.07, sc);
    if (hat) { H.ell(g, 0.7, 0.26, 0.3, 0.16, sc); H.ell(g, 0.7, 0.1, 0.08, 0.08, 'white'); }
  }, { G });
}

/* ---------------- gates (checkpoint, finish) and the cave mouth ---------------- */
function textCv(txt, col) {
  const c = BB.cv(txt.length * 8 + 2, 10), o = BB.D.use(c.getContext('2d'));
  try { BB.D.text(txt, 1, 1, col); } finally { BB.D.use(o); }
  return c;
}
// an arch of ice blocks across the run, w units between its feet; a banner hung from it; little flags along the top
function gate(w, fin, G) {
  const W = w * 2 + 3.4, Hh = 9.5;
  return sprite(W, Hh, W / 2, Hh, 10, g => {
    const x0 = 1.0, x1 = W - 1.0;
    for (const x of [x0, x1]) {
      for (let k = 0; k < 6; k++) { const y = Hh - 0.2 - (k + 1) * 1.15; H.rect(g, x - 0.85, y, 1.7, 1.12, k & 1 ? 'ic4' : 'ic5'); H.rect(g, x - 0.85, y, 0.3, 1.12, 'ic6'); H.rect(g, x + 0.55, y, 0.3, 1.12, 'ic2'); }
      cap(g, x, Hh - 7.1, 2.0, 0.3);
    }
    // the lintel
    H.rect(g, x0 - 0.9, Hh - 8.4, x1 - x0 + 1.8, 1.3, 'ic4'); H.rect(g, x0 - 0.9, Hh - 8.4, x1 - x0 + 1.8, 0.3, 'ic6'); H.rect(g, x0 - 0.9, Hh - 7.3, x1 - x0 + 1.8, 0.2, 'ic2');
    cap(g, W / 2, Hh - 8.4, x1 - x0 + 2.4, 0.4);
    // pennants strung along the lintel
    for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.9) H.poly(g, [x - 0.35, Hh - 7.1, x + 0.35, Hh - 7.1, x, Hh - 6.3], ['rd2', 'ye2', 'bu2', 'gn2'][((x * 1.3) | 0) % 4]);
    // the banner
    const bw = Math.min(x1 - x0 - 2, 9), bx = W / 2 - bw / 2, by = Hh - 6.0;
    H.rect(g, bx - 0.1, by - 0.1, bw + 0.2, 1.5, 'ink'); H.rect(g, bx, by, bw, 1.3, fin ? 'rd1' : 'bu1'); H.rect(g, bx, by, bw, 0.2, fin ? 'rd3' : 'bu2'); H.rect(g, bx, by + 1.1, bw, 0.2, fin ? 'rd0' : 'bu0');
    const t = textCv(fin ? 'FINISH' : 'CHECKPOINT', BP.white), th = 0.85, tw = th * t.width / t.height;
    g.drawImage(t, W / 2 - Math.min(tw, bw - 0.4) / 2, by + 0.25, Math.min(tw, bw - 0.4), th);
    if (fin) for (let k = 0; k < 8; k++) H.rect(g, bx + 0.2 + k * (bw - 0.4) / 8, by + 1.35, (bw - 0.4) / 16, 0.35, k & 1 ? 'white' : 'ink');
  }, { G, min: 4 });
}
// the colony's bunting strung across the canyon from wall top to wall top (hangs in a sag, pennants fluttering)
function bunting(w, hgt, G) {
  const W = w * 2 + 1.2, Hh = hgt + 0.4;
  return sprite(W, Hh, W / 2, Hh, 10, g => {
    const x0 = 0.4, x1 = W - 0.4, sag = Math.min(2.2, W * 0.09), yA = 0.3;
    const yAt = x => yA + sag * (1 - ((2 * (x - x0) / (x1 - x0)) - 1) ** 2);
    g.beginPath(); for (let x = x0; x <= x1 + 0.01; x += 0.25) g.lineTo(x, yAt(x)); g.lineWidth = 0.09; g.strokeStyle = BP.ink2; g.stroke();
    const cols = ['rd2', 'ye2', 'bu2', 'gn2', 'white', 'pk2'];
    let n = 0;
    for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.95, n++) {
      const y = yAt(x), c = cols[n % cols.length], dx = 0.36;
      H.poly(g, [x - dx, y, x + dx, y + (yAt(x + dx) - y), x + 0.04, y + 0.95], 'ink');
      H.poly(g, [x - dx + 0.07, y + 0.05, x + dx - 0.07, y + 0.05 + (yAt(x + dx) - y), x + 0.04, y + 0.83], c);
      H.poly(g, [x - dx + 0.07, y + 0.05, x - 0.05, y + 0.05, x, y + 0.6], c === 'white' ? 'sn3' : 'white');
    }
    // the ties at the wall tops: a stake with a snow cap
    for (const x of [x0, x1]) { H.rect(g, x - 0.12, yA - 0.2, 0.24, 1.2, 'wd1'); H.ell(g, x, yA - 0.2, 0.3, 0.14, 'sn5'); }
  }, { G, min: 4 });
}
// the face of the glacier round a cave's mouth: blue ice with a dark arch, icicles over the opening
function mouth(w, roof, G) {
  const W = w * 2 + 14, Hh = roof + 16, r = rndOf(77);
  return sprite(W, Hh, W / 2, Hh, 8, g => {
    // the cliff
    g.beginPath(); g.moveTo(0, Hh); g.lineTo(0, 3); for (let k = 0; k <= 12; k++) g.lineTo(W * k / 12, 1 + r() * 3); g.lineTo(W, Hh); g.closePath(); H.fill(g, 'ic3');
    for (let k = 0; k < 14; k++) { const x = r() * W; H.rect(g, x, 3, 0.4 + r() * 0.8, Hh, r() < 0.5 ? 'ic4' : 'ic2'); }
    for (let k = 0; k < 6; k++) { const y = 3 + k * 2.4 + r(); H.rect(g, 0, y, W, 0.3, r() < 0.5 ? 'sn3' : 'ic5'); }
    cap(g, W / 2, 2.4, W, 1.4);
    // the arch (cut out: the inside is drawn by render.js beyond it)
    g.save(); g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.moveTo(W / 2 - w - 0.4, Hh); g.lineTo(W / 2 - w - 0.4, Hh - roof * 0.6); g.quadraticCurveTo(W / 2 - w, Hh - roof - 0.6, W / 2, Hh - roof - 0.4); g.quadraticCurveTo(W / 2 + w, Hh - roof - 0.6, W / 2 + w + 0.4, Hh - roof * 0.6); g.lineTo(W / 2 + w + 0.4, Hh); g.closePath(); g.fill();
    g.restore();
    // icicles over the opening
    for (let x = W / 2 - w + 0.4; x < W / 2 + w - 0.4; x += 0.7 + r() * 0.4) { const u = (x - W / 2) / w, top = Hh - roof * 0.6 - (roof * 0.4 + 0.5) * Math.sqrt(Math.max(0, 1 - u * u)) - 0.2, l = 0.5 + r() * 1.4; H.poly(g, [x - 0.18, top, x + 0.18, top, x, top + l], 'ic5'); H.poly(g, [x - 0.18, top, x - 0.02, top, x - 0.02, top + l * 0.8], 'ic6'); }
  }, { G, min: 6 });
}

/* ---------------- the walls' furniture: frozen waterfalls, séracs ---------------- */
function icefall(v, G) {
  const r = rndOf(600 + v);
  return sprite(4.5, 16, 2.25, 16, 12, g => {
    for (let k = 0; k < 9; k++) {
      const x = 0.4 + k * 0.42 + (r() - 0.5) * 0.15, top = r() * 2, w2 = 0.24 + r() * 0.16;
      H.rect(g, x - w2, top, w2 * 2, 16 - top, k & 1 ? 'ic4' : 'ic5'); H.rect(g, x - w2, top, w2 * 0.6, 16 - top, 'ic6');
      for (let y = top + 1; y < 15; y += 1.2 + r()) H.ell(g, x, y, w2 * 1.2, 0.16, 'ic5');
    }
    H.ell(g, 2.25, 15.6, 2.2, 0.45, 'ic5'); H.ell(g, 2.0, 15.5, 1.4, 0.24, 'ic6');
    for (let k = 0; k < 10; k++) H.glint(g, 0.5 + r() * 3.5, 1 + r() * 14, 0.2, 'white');
  }, { G, min: 4 });
}
function tower(v, G) {
  const r = rndOf(700 + v), h = 14 + v * 3;
  return sprite(5, h + 1, 2.5, h + 1, 9, g => {
    g.beginPath(); g.moveTo(0.3, h + 1); g.lineTo(0.6, 2 + r() * 2); g.lineTo(1.8, 0.5); g.lineTo(3.4, 1 + r()); g.lineTo(4.6, 3); g.lineTo(4.7, h + 1); g.closePath(); H.fill(g, 'ic3');
    H.poly(g, [0.6, h + 1, 0.6, 2.5, 1.8, 0.5, 2.2, h + 1], 'ic5'); H.poly(g, [0.8, h + 1, 0.8, 3, 1.2, 1.5, 1.2, h + 1], 'ic6');
    H.poly(g, [3.4, 1.2, 4.6, 3, 4.7, h + 1, 3.6, h + 1], 'ic2');
    for (let y = 4; y < h; y += 2 + r() * 2) H.rect(g, 0.6, y, 4, 0.12, 'ic2');
    cap(g, 2.2, 1.0, 3.6, 0.6);
  }, { G, min: 4 });
}
// a block breaking off a sérac (falls onto the run), and the rubble it leaves
function block(G) {
  return sprite(5.4, 4.6, 2.7, 4.6, 16, g => {
    H.poly(g, [0.3, 4.5, 0.2, 1.2, 1.6, 0.2, 4.6, 0.5, 5.2, 2.4, 5.0, 4.5], 'ic3');
    H.poly(g, [0.3, 4.5, 0.2, 1.2, 1.6, 0.2, 2.6, 1.6, 2.2, 4.5], 'ic5'); H.poly(g, [0.6, 4.2, 0.5, 1.4, 1.6, 0.5, 1.4, 4.2], 'ic6');
    H.poly(g, [2.6, 1.6, 4.6, 0.5, 5.2, 2.4, 5.0, 4.5, 2.2, 4.5], 'ic2');
    cap(g, 2.6, 0.5, 4.4, 0.5);
  }, { G });
}
function rubble(G) {
  const r = rndOf(808);
  return sprite(6, 2.4, 3, 2.4, 18, g => {
    for (let k = 0; k < 9; k++) { const x = 0.6 + r() * 4.8, y = 1.0 + r() * 1.2, s = 0.4 + r() * 0.8; H.poly(g, [x - s, y + s * 0.6, x - s * 0.6, y - s * 0.7, x + s * 0.5, y - s * 0.8, x + s, y + s * 0.6], r() < 0.5 ? 'ic4' : 'ic3'); H.poly(g, [x - s * 0.6, y - s * 0.7, x + s * 0.5, y - s * 0.8, x, y], 'ic6'); }
    H.ell(g, 3, 2.3, 2.9, 0.14, 'sn2');
  }, { G });
}
// a giant snowball, rolling (four frames turn its lumps)
function snowball(f, G) {
  return sprite(2.8, 2.8, 1.4, 2.8, 24, g => {
    ball(g, 1.4, 1.4, 1.36, 1.36, 'sn2', 'sn4', 'sn5', 'white');
    for (let k = 0; k < 7; k++) { const a = f * Math.PI / 8 + k * Math.PI * 2 / 7, rr = 0.55 + (k % 3) * 0.22; H.ell(g, 1.4 + Math.cos(a) * rr, 1.4 + Math.sin(a) * rr, 0.2, 0.14, k % 2 ? 'sn3' : 'sn2', a); }
    for (let k = 0; k < 3; k++) { const a = f * Math.PI / 8 + k * 2.1 + 0.5; H.rect(g, 1.4 + Math.cos(a) * 0.9, 1.4 + Math.sin(a) * 0.9, 0.18, 0.12, 'rk2'); }
  }, { G });
}
// an ice cairn with a lantern (the aurora gorge's way markers)
function cairn(G) {
  return sprite(1.2, 2.6, 0.6, 2.6, 28, g => {
    for (let k = 0; k < 4; k++) { const w = 0.5 - k * 0.07, y = 2.5 - k * 0.42; H.ell(g, 0.6, y, w, 0.22, k & 1 ? 'ic4' : 'ic5'); H.ell(g, 0.5, y - 0.06, w * 0.5, 0.08, 'ic6'); }
    H.rect(g, 0.42, 0.55, 0.36, 0.5, 'ink'); H.rect(g, 0.47, 0.6, 0.26, 0.4, 'ye2'); H.rect(g, 0.38, 0.45, 0.44, 0.12, 'wd1');
  }, { G });
}

const CACHE = {};
function forStage(st, si) {
  const key = st.key + '|' + si;
  if (CACHE[key]) return CACHE[key];
  const G = A.gradeOf(si);
  const S = {
    fish: [fish(0, 0, G), fish(0, 1, G)], gfish: [fish(1, 0, G), fish(1, 1, G)],
    rock: [0, 1, 2].map(v => rock(v, G)), boulder: [0, 1, 2].map(v => rock(v + 3, G, true)), bank: [0, 1, 2].map(v => bank(v, G)),
    spike: [0, 1, 2].map(v => spike(v, G)), crystal: [0, 1, 2].map(v => crystal(v, G)), stalac: [0, 1, 2].map(v => stalac(v, G)), icicle: icicle(G),
    pine: [0, 1, 2, 3, 4].map(v => pine(v, G)), seal: [seal(0, G), seal(1, G)], walrus: [walrus(0, G), walrus(1, G)],
    flag: [[flag(0, 0, G), flag(0, 1, G)], [flag(1, 0, G), flag(1, 1, G)]], pole: pole(G),
    sign: { jump: sign('jump', G), left: sign('left', G), right: sign('right', G), bridge: sign('bridge', G), wind: sign('wind', G), narrow: sign('narrow', G), ice: sign('ice', G) },
    fan: [0, 1, 2, 3].map(v => [fan(v, 0, G), fan(v, 1, G)]), icefall: [icefall(0, G), icefall(1, G)], tower: [0, 1, 2].map(v => tower(v, G)),
    block: block(G), rubble: rubble(G), snowball: [0, 1, 2, 3].map(f => snowball(f, G)), cairn: cairn(G), span: {},
  };
  S.gateOf = (w, fin) => { const k = 'g' + w.toFixed(1) + (fin ? 'f' : ''); return S.span[k] || (S.span[k] = gate(w, fin, G)); };
  S.buntingOf = (w, h) => { const k = 'b' + w.toFixed(1) + '|' + h.toFixed(0); return S.span[k] || (S.span[k] = bunting(w, h, G)); };
  S.mouthOf = (w, roof) => { const k = 'm' + w.toFixed(1) + '|' + roof.toFixed(1); return S.span[k] || (S.span[k] = mouth(w, roof, G)); };
  CACHE[key] = S;
  for (const k in CACHE) if (k !== key) delete CACHE[k];   // one course's pictures at a time
  return S;
}

window.PenguinProps = { forStage };
})();
