/* CART RUSH — what stands along the line, as world sprites (CartArt.sprite: drawn in world units, snapped to the palette,
   outlined, with halved copies): timber sets, lanterns, trestle bents, tunnel mouths, the fork's wall, the stations,
   crystals, stalagmites, the old workings' clutter, the hazards (rocks, low beams, lava vents) and the gems.
   claude/bitbox-cart-spec.md §5. Each is made on first use and kept (keyed by its theme and size). */
(function () {
'use strict';
const A = window.CartArt, { BP, H, rndOf, sprite, gem } = A;
const SP = (w, h, ax, ay, u, fn, o) => sprite(w, h, ax, ay, u, fn, o);
const memo = (m, key, fn) => m.has(key) ? m.get(key) : (m.set(key, fn()), m.get(key));
const M = new Map();
// a plank: a box of timber with a lit top edge, a dark bottom, grain and a knot
function plank(g, x, y, w, h, rnd, dark) {
  H.rect(g, x, y, w, h, dark ? 'wd1' : 'wd2'); H.rect(g, x, y, w, h * 0.22, dark ? 'wd2' : 'wd3'); H.rect(g, x, y + h * 0.82, w, h * 0.18, 'wd0');
  for (let k = 0; k < 3; k++) H.rect(g, x + rnd() * w * 0.8, y + h * (0.3 + rnd() * 0.4), w * (0.1 + rnd() * 0.2), 0.03, 'wd1');
  if (rnd() < 0.5) H.ell(g, x + w * (0.2 + rnd() * 0.6), y + h * 0.5, h * 0.12, h * 0.08, 'wd0');
}
// a post: vertical timber w wide
function post(g, x, y0, y1, w, rnd) {
  H.rect(g, x - w / 2, y0, w, y1 - y0, 'wd2'); H.rect(g, x - w / 2, y0, w * 0.3, y1 - y0, 'wd3'); H.rect(g, x + w * 0.25, y0, w * 0.25, y1 - y0, 'wd1');
  for (let k = 0; k < 4; k++) H.rect(g, x - w * 0.2 + rnd() * w * 0.3, y0 + rnd() * (y1 - y0), 0.025, 0.4 + rnd() * 0.6, 'wd1');
}
// an iron girder (magma works): flanges, web, rivets, hazard stripes at its foot
function girder(g, x, y0, y1, w) {
  H.rect(g, x - w / 2, y0, w, y1 - y0, 'fe1'); H.rect(g, x - w / 2, y0, w * 0.22, y1 - y0, 'fe3'); H.rect(g, x + w * 0.28, y0, w * 0.22, y1 - y0, 'fe0');
  H.rect(g, x - w * 0.12, y0, w * 0.24, y1 - y0, 'fe2');
  for (let y = y0 + 0.3; y < y1 - 0.2; y += 0.5) { H.ell(g, x - w * 0.36, y, 0.035, 0.035, 'fe4'); H.ell(g, x + w * 0.36, y, 0.035, 0.035, 'fe4'); }
  for (let k = 0; k < 4; k++) H.poly(g, [x - w / 2, y1 - 0.8 + k * 0.2, x + w / 2, y1 - 1.0 + k * 0.2, x + w / 2, y1 - 0.9 + k * 0.2, x - w / 2, y1 - 0.7 + k * 0.2], k & 1 ? 'ink' : 'gd2');
}

/* ---------------- the timber set over the drift (or its kin in each shaft) ---------------- */
function set(th, w, h) {
  return memo(M, 'set' + th + w + h, () => SP(w * 2 + 0.6, h + 0.3, w + 0.3, h + 0.3, 30, (g) => {
    const rnd = rndOf(5 + w * 10), x0 = 0.3, cx = w + 0.3, top = 0.3;
    if (th === 'magma') {
      for (const sd of [-1, 1]) girder(g, cx + sd * (w - 0.2), top + 0.2, h + 0.3, 0.42);
      H.rect(g, x0, top, w * 2, 0.42, 'fe1'); H.rect(g, x0, top, w * 2, 0.12, 'fe3'); H.rect(g, x0, top + 0.32, w * 2, 0.1, 'fe0');
      for (let x = x0 + 0.2; x < x0 + w * 2; x += 0.4) H.ell(g, x, top + 0.21, 0.035, 0.035, 'fe4');
      for (const sd of [-1, 1]) H.poly(g, [cx + sd * (w - 0.4), top + 0.4, cx + sd * (w - 1.3), top + 0.4, cx + sd * (w - 0.4), top + 1.3], 'fe2');
      // a pipe along the roof
      H.rect(g, x0, top + 0.5, w * 2, 0.2, 'cu1'); H.rect(g, x0, top + 0.5, w * 2, 0.06, 'cu3');
      return;
    }
    if (th === 'gold') {
      // a carved stone arch of the old people who worked the lode first
      for (const sd of [-1, 1]) { const x = cx + sd * (w - 0.25); H.rect(g, x - 0.3, top + 0.4, 0.6, h - 0.1, 'rk3'); H.rect(g, x - 0.3, top + 0.4, 0.16, h - 0.1, 'rk5'); H.rect(g, x + 0.16, top + 0.4, 0.14, h - 0.1, 'rk2'); for (let y = top + 1; y < h; y += 0.9) { H.rect(g, x - 0.3, y, 0.6, 0.05, 'rk2'); H.rect(g, x - 0.12, y + 0.3, 0.24, 0.24, 'gd1'); } H.rect(g, x - 0.38, h, 0.76, 0.3, 'rk2'); }
      g.beginPath(); g.moveTo(x0, top + 0.6); g.quadraticCurveTo(cx, top - 0.5, x0 + w * 2, top + 0.6); g.lineTo(x0 + w * 2, top + 1.1); g.quadraticCurveTo(cx, top + 0.1, x0, top + 1.1); g.closePath(); H.fill(g, 'rk3');
      g.beginPath(); g.moveTo(x0, top + 0.6); g.quadraticCurveTo(cx, top - 0.5, x0 + w * 2, top + 0.6); g.lineTo(x0 + w * 2, top + 0.75); g.quadraticCurveTo(cx, top - 0.35, x0, top + 0.75); g.closePath(); H.fill(g, 'gd2');
      H.ell(g, cx, top + 0.2, 0.28, 0.28, 'gd1'); H.ell(g, cx, top + 0.2, 0.16, 0.16, 'gd3');
      return;
    }
    // timber: two posts, the cap, knee braces, wedges; frost or crystal growing on it in those shafts
    for (const sd of [-1, 1]) post(g, cx + sd * (w - 0.18), top + 0.25, h + 0.3, 0.34, rnd);
    plank(g, x0, top, w * 2, 0.42, rnd);
    for (const sd of [-1, 1]) { H.line(g, [cx + sd * (w - 0.3), top + 1.25, cx + sd * (w - 1.15), top + 0.4], 'wd1', 0.18); H.line(g, [cx + sd * (w - 0.3), top + 1.25, cx + sd * (w - 1.15), top + 0.4], 'wd3', 0.08); H.rect(g, cx + sd * (w - 0.18) - 0.2, top + 0.38, 0.4, 0.14, 'wd1'); }
    // the nails / iron straps at the joints
    for (const sd of [-1, 1]) { H.rect(g, cx + sd * (w - 0.18) - 0.2, top + 0.05, 0.4, 0.06, 'fe2'); H.ell(g, cx + sd * (w - 0.18), top + 0.2, 0.04, 0.04, 'fe4'); }
    if (th === 'ice') { H.rect(g, x0, top - 0.02, w * 2, 0.1, 'ic4'); for (let x = x0 + 0.1; x < x0 + w * 2; x += 0.22 + rnd() * 0.2) { const l = 0.15 + rnd() * 0.5; H.poly(g, [x, top + 0.4, x + 0.1, top + 0.4, x + 0.05, top + 0.4 + l], rnd() < 0.5 ? 'ic4' : 'ic3'); } }
    if (th === 'crystal') for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const y = top + 1 + rnd() * (h - 1.6), x = cx + sd * (w - 0.18); H.poly(g, [x - 0.12, y, x + 0.12, y, x + sd * 0.45, y - 0.3 - rnd() * 0.3], rnd() < 0.5 ? 'cr4' : 'vi3'); }
    if (th === 'copper') { H.rect(g, cx - 0.4, top + 0.42, 0.8, 0.05, 'fe1'); H.curve(g, [x0 + 0.4, top + 0.5, cx, top + 0.7, x0 + w * 2 - 0.4, top + 0.5], 'ink', 0.04); }
  }));
}
const lampS = () => memo(M, 'lamp', () => SP(0.7, 1.2, 0.35, 0, 40, (g) => {
  H.line(g, [0.35, 0, 0.35, 0.18], 'fe2', 0.04); H.ell(g, 0.35, 0.2, 0.08, 0.06, 'fe2');
  H.poly(g, [0.12, 0.3, 0.58, 0.3, 0.5, 0.22, 0.2, 0.22], 'fe1');
  H.rect(g, 0.15, 0.3, 0.4, 0.55, 'f3'); H.rect(g, 0.22, 0.38, 0.22, 0.4, 'f4'); H.rect(g, 0.28, 0.45, 0.1, 0.25, 'f5');
  for (const x of [0.15, 0.33, 0.52]) H.rect(g, x, 0.3, 0.035, 0.55, 'fe1');
  H.rect(g, 0.1, 0.84, 0.5, 0.1, 'fe1'); H.rect(g, 0.1, 0.84, 0.5, 0.03, 'fe3');
}));
const torchS = () => memo(M, 'torch', () => SP(1.0, 2.6, 0.5, 2.6, 34, (g) => {
  // a tripod brazier: three iron legs, a bowl of coals, the flame
  H.line(g, [0.5, 1.0, 0.1, 2.6], 'fe1', 0.07); H.line(g, [0.5, 1.0, 0.9, 2.6], 'fe1', 0.07); H.line(g, [0.5, 1.0, 0.52, 2.6], 'fe2', 0.06);
  H.ell(g, 0.5, 0.95, 0.34, 0.14, 'fe1'); H.ell(g, 0.5, 0.88, 0.3, 0.08, 'f1');
  H.ell(g, 0.5, 0.62, 0.24, 0.34, 'f2'); H.ell(g, 0.5, 0.66, 0.16, 0.24, 'f3'); H.ell(g, 0.48, 0.7, 0.08, 0.14, 'f5');
  H.poly(g, [0.36, 0.5, 0.5, 0.05, 0.64, 0.5], 'f3');
}));
const lampPostS = () => memo(M, 'lampPost', () => SP(1.0, 3.6, 0.5, 3.6, 30, (g) => {
  H.rect(g, 0.44, 0.7, 0.12, 2.9, 'fe1'); H.rect(g, 0.44, 0.7, 0.04, 2.9, 'fe3'); H.rect(g, 0.32, 3.4, 0.36, 0.2, 'fe1');
  H.line(g, [0.5, 0.7, 0.86, 0.55], 'fe1', 0.06); H.poly(g, [0.18, 0.2, 0.82, 0.2, 0.7, 0.04, 0.3, 0.04], 'fe1');
  H.rect(g, 0.24, 0.2, 0.52, 0.42, 'f3'); H.rect(g, 0.34, 0.26, 0.3, 0.3, 'f4'); H.rect(g, 0.44, 0.3, 0.1, 0.2, 'f5'); H.rect(g, 0.2, 0.6, 0.6, 0.08, 'fe1');
}));
// clutter beside the rails; v picks the thing, each shaft dresses it its own way
function prop(th, v) {
  return memo(M, 'prop' + th + v, () => {
    const rnd = rndOf(11 + v * 7 + th.length);
    if (v === 0) return SP(1.0, 1.2, 0.5, 1.2, 40, (g) => {   // a barrel
      H.ell(g, 0.5, 1.12, 0.42, 0.08, 'ink'); H.rect(g, 0.1, 0.2, 0.8, 0.92, th === 'magma' ? 'fe2' : 'wd2'); H.rect(g, 0.1, 0.2, 0.22, 0.92, th === 'magma' ? 'fe3' : 'wd3'); H.rect(g, 0.7, 0.2, 0.2, 0.92, th === 'magma' ? 'fe1' : 'wd1');
      for (const y of [0.34, 0.66, 0.98]) { H.rect(g, 0.08, y, 0.84, 0.07, 'fe1'); H.rect(g, 0.08, y, 0.84, 0.02, 'fe4'); }
      H.ell(g, 0.5, 0.2, 0.4, 0.09, th === 'magma' ? 'fe1' : 'wd1'); if (th === 'magma') { H.poly(g, [0.3, 0.5, 0.7, 0.5, 0.5, 0.8], 'gd2'); H.rect(g, 0.48, 0.58, 0.04, 0.12, 'ink'); }
    });
    if (v === 1) return SP(1.6, 1.5, 0.8, 1.5, 34, (g) => {   // crates stacked
      const box = (x, y, w, h) => { H.rect(g, x, y, w, h, 'wd2'); H.rect(g, x, y, w, 0.06, 'wd4'); H.rect(g, x, y, 0.06, h, 'wd3'); H.line(g, [x + 0.05, y + 0.05, x + w - 0.05, y + h - 0.05], 'wd1', 0.06); H.rect(g, x, y + h - 0.06, w, 0.06, 'wd0'); };
      box(0.05, 0.75, 0.75, 0.72); box(0.8, 0.8, 0.72, 0.67); box(0.4, 0.08, 0.7, 0.68);
      if (th === 'gold') { H.rect(g, 0.55, 0.3, 0.4, 0.2, 'gd2'); H.rect(g, 0.55, 0.3, 0.4, 0.05, 'gd4'); }
      else { g.fillStyle = BP.rd1; g.font = '0.22px monospace'; g.fillText('TNT', 0.18, 1.18); }
    });
    if (v === 2) return SP(1.8, 1.6, 0.9, 1.6, 32, (g) => {   // an old ore cart, parked, heaped with ore
      H.ell(g, 0.4, 1.4, 0.18, 0.18, 'fe0'); H.ell(g, 1.4, 1.4, 0.18, 0.18, 'fe0');
      H.poly(g, [0.15, 1.3, 0.05, 0.55, 1.75, 0.55, 1.65, 1.3], 'fe2'); H.poly(g, [0.15, 1.3, 0.05, 0.55, 0.3, 0.55, 0.36, 1.3], 'fe3');
      H.rect(g, 0.05, 0.75, 1.7, 0.08, 'fe1'); H.rect(g, 0.05, 1.08, 1.6, 0.08, 'fe1');
      for (let k = 0; k < 9; k++) { const c = th === 'copper' ? ['cu2', 'vd2', 'rk3'] : th === 'crystal' ? ['cr3', 'cr2', 'vi2'] : th === 'gold' ? ['gd2', 'gd3', 'rk3'] : th === 'ice' ? ['ic3', 'ic4', 'ic2'] : ['rk2', 'ms1', 'f2']; H.blob(g, 0.25 + rnd() * 1.3, 0.5 - rnd() * 0.2, 0.18 + rnd() * 0.1, 0.13, c[(rnd() * 3) | 0], rnd, 7); }
      H.rect(g, 0.5, 0.15, 0.18, 0.1, 'white');
    });
    if (v === 3) return SP(1.4, 1.8, 0.7, 1.8, 34, (g) => {   // a pick and a shovel leaning on a rock
      H.blob(g, 0.75, 1.45, 0.6, 0.34, 'rk2', rnd, 9); H.blob(g, 0.6, 1.38, 0.4, 0.2, 'rk3', rnd, 8);
      H.line(g, [0.3, 1.6, 0.7, 0.2], 'wd3', 0.08); H.curve(g, [0.35, 0.35, 0.72, 0.12, 1.1, 0.3], 'fe3', 0.1);
      H.line(g, [1.1, 1.65, 0.9, 0.25], 'wd2', 0.07); H.poly(g, [0.82, 0.15, 1.0, 0.18, 1.02, 0.5, 0.86, 0.5], 'fe3'); H.rect(g, 0.84, 0.2, 0.04, 0.26, 'fe5');
    });
    if (v === 4) return SP(1.2, 1.0, 0.6, 1.0, 40, (g) => {   // a box of dynamite, a coil of fuse
      H.rect(g, 0.1, 0.35, 1.0, 0.62, 'wd2'); H.rect(g, 0.1, 0.35, 1.0, 0.08, 'wd4'); H.rect(g, 0.25, 0.5, 0.7, 0.3, 'rd1');
      g.fillStyle = BP.cream; g.font = 'bold 0.2px monospace'; g.fillText('DANGER', 0.28, 0.72);
      for (let k = 0; k < 4; k++) { H.rect(g, 0.25 + k * 0.17, 0.12, 0.12, 0.3, 'rd2'); H.rect(g, 0.27 + k * 0.17, 0.12, 0.04, 0.3, 'rd3'); }
      H.curve(g, [0.95, 0.9, 1.15, 0.8, 1.0, 0.7, 1.15, 0.6], 'cream2', 0.04);
    });
    if (v === 5) return SP(1.0, 3.2, 0.5, 3.2, 30, (g) => {   // a ladder up to old workings
      for (const x of [0.2, 0.8]) { H.rect(g, x - 0.05, 0, 0.1, 3.2, 'wd2'); H.rect(g, x - 0.05, 0, 0.03, 3.2, 'wd4'); }
      for (let y = 0.2; y < 3.1; y += 0.36) { H.rect(g, 0.2, y, 0.6, 0.07, 'wd3'); H.rect(g, 0.2, y + 0.07, 0.6, 0.02, 'wd0'); }
    });
    if (v === 6) return SP(1.0, 1.0, 0.5, 1.0, 40, (g) => {   // a sack and a bucket of ore
      H.blob(g, 0.35, 0.65, 0.3, 0.33, 'cream2', rnd, 9, 0.1); H.ell(g, 0.28, 0.55, 0.12, 0.18, 'cream'); H.rect(g, 0.28, 0.3, 0.16, 0.06, 'wd1');
      H.poly(g, [0.55, 0.5, 0.95, 0.5, 0.9, 0.95, 0.6, 0.95], 'fe2'); H.rect(g, 0.55, 0.5, 0.4, 0.05, 'fe4');
      for (let k = 0; k < 4; k++) H.ell(g, 0.65 + rnd() * 0.25, 0.5 - rnd() * 0.06, 0.07, 0.05, th === 'crystal' ? 'cr3' : th === 'gold' ? 'gd3' : 'cu2');
    });
    return SP(1.8, 1.2, 0.9, 1.2, 34, (g) => {   // a heap of rock with ore showing
      for (let k = 0; k < 9; k++) H.blob(g, 0.2 + rnd() * 1.4, 1.0 - rnd() * 0.55, 0.22 + rnd() * 0.2, 0.18 + rnd() * 0.1, ['rk2', 'rk3', 'rk1'][(rnd() * 3) | 0], rnd, 8);
      for (let k = 0; k < 6; k++) H.ell(g, 0.3 + rnd() * 1.2, 0.6 + rnd() * 0.4, 0.06, 0.05, th === 'crystal' ? 'cr4' : th === 'gold' ? 'gd3' : th === 'ice' ? 'ic4' : th === 'magma' ? 'f3' : 'cu3');
    });
  });
}
function crys(v) {
  return memo(M, 'crys' + v, () => SP(1.4, 1.6, 0.7, 1.6, 36, (g) => {
    const rnd = rndOf(21 + v), cols = v & 1 ? ['vi0', 'vi1', 'vi2', 'vi4'] : ['cr0', 'cr2', 'cr3', 'cr4'];
    H.blob(g, 0.7, 1.5, 0.55, 0.14, 'nt1', rnd, 9);
    for (let i = 0; i < 5 + v; i++) {
      const a = -Math.PI / 2 + (rnd() - 0.5) * 1.4, l = 0.5 + rnd() * 0.9, w = 0.1 + rnd() * 0.07, x = 0.7 + (rnd() - 0.5) * 0.5, y = 1.48;
      const tx = x + Math.cos(a) * l, ty = y + Math.sin(a) * l, nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
      H.poly(g, [x + nx, y + ny, x - nx, y - ny, tx - nx * 0.5, ty - ny * 0.5, tx + Math.cos(a) * w * 1.4, ty + Math.sin(a) * w * 1.4, tx + nx * 0.5, ty + ny * 0.5], cols[1]);
      H.poly(g, [x, y, x - nx, y - ny, tx - nx * 0.5, ty - ny * 0.5, tx + Math.cos(a) * w * 1.4, ty + Math.sin(a) * w * 1.4], cols[2]);
      H.line(g, [x - nx * 0.5, y - ny * 0.5, tx - nx * 0.2, ty - ny * 0.2], cols[3], 0.03);
    }
  }));
}
function icicles(v) {
  return memo(M, 'icl' + v, () => SP(2.0, 1.4, 1.0, 0, 34, (g) => {
    const rnd = rndOf(31 + v);
    H.ell(g, 1.0, 0.02, 0.95, 0.08, 'ic3');
    for (let x = 0.15; x < 1.9; x += 0.13 + rnd() * 0.12) { const l = 0.2 + rnd() * (0.9 + v * 0.15), w = 0.05 + rnd() * 0.05; H.poly(g, [x - w, 0, x + w, 0, x, l], rnd() < 0.5 ? 'ic3' : 'ic2'); H.poly(g, [x - w, 0, x - w * 0.2, 0, x, l * 0.9], 'ic5'); }
  }));
}
const ventS = () => memo(M, 'vent', () => SP(1.2, 1.4, 0.6, 1.4, 34, (g) => {
  H.rect(g, 0.1, 0.5, 1.0, 0.9, 'fe1'); H.rect(g, 0.1, 0.5, 0.25, 0.9, 'fe2'); H.rect(g, 0.2, 0.65, 0.8, 0.55, 'f1');
  for (let x = 0.25; x < 1.0; x += 0.15) H.rect(g, x, 0.65, 0.06, 0.55, 'fe0');
  H.rect(g, 0.3, 0.8, 0.6, 0.25, 'f3'); H.rect(g, 0.45, 0.85, 0.3, 0.12, 'f4');
  H.rect(g, 0.05, 0.42, 1.1, 0.12, 'fe2'); H.rect(g, 0.05, 0.42, 1.1, 0.04, 'fe4');
  H.ell(g, 0.6, 0.25, 0.3, 0.2, 'gy1');
}));
const statueS = () => memo(M, 'statue', () => SP(1.4, 3.2, 0.7, 3.2, 30, (g) => {
  // a guardian of the old miners: a squat figure holding a lamp, in gold-leafed stone
  H.rect(g, 0.15, 2.6, 1.1, 0.6, 'rk3'); H.rect(g, 0.15, 2.6, 1.1, 0.1, 'rk5'); H.rect(g, 0.25, 2.75, 0.9, 0.06, 'gd1');
  H.ell(g, 0.7, 2.0, 0.45, 0.65, 'gd1'); H.ell(g, 0.58, 1.9, 0.25, 0.5, 'gd2');
  H.ell(g, 0.7, 1.05, 0.34, 0.36, 'gd1'); H.ell(g, 0.62, 0.98, 0.18, 0.22, 'gd3');
  H.poly(g, [0.36, 0.85, 0.7, 0.45, 1.04, 0.85], 'gd0'); H.rect(g, 0.55, 1.05, 0.1, 0.06, 'ink'); H.rect(g, 0.76, 1.05, 0.1, 0.06, 'ink');
  H.line(g, [0.35, 1.7, 0.2, 2.2, 0.45, 2.3], 'gd1', 0.16); H.line(g, [1.05, 1.7, 1.2, 1.6], 'gd1', 0.16); H.rect(g, 1.1, 1.3, 0.2, 0.3, 'f3'); H.rect(g, 1.15, 1.35, 0.1, 0.15, 'f5');
}));
function pillar(th, h) {
  return memo(M, 'pillar' + th + h, () => SP(1.4, h, 0.7, h, 24, (g) => {
    const rnd = rndOf(41);
    if (th === 'magma') { girder(g, 0.7, 0, h, 0.6); return; }
    // a rock column left standing, shored with timber
    g.beginPath(); g.moveTo(0.1, h); g.quadraticCurveTo(0.35, h / 2, 0.15, 0); g.lineTo(1.25, 0); g.quadraticCurveTo(1.05, h / 2, 1.3, h); g.closePath(); H.fill(g, th === 'crystal' ? 'nt2' : th === 'ice' ? 'ic1' : th === 'gold' ? 'rk3' : 'rk2');
    g.beginPath(); g.moveTo(0.1, h); g.quadraticCurveTo(0.35, h / 2, 0.15, 0); g.lineTo(0.45, 0); g.quadraticCurveTo(0.6, h / 2, 0.45, h); g.closePath(); H.fill(g, th === 'crystal' ? 'nt3' : th === 'ice' ? 'ic3' : th === 'gold' ? 'rk5' : 'rk4');
    for (let y = 0.5; y < h; y += 0.8 + rnd() * 0.6) H.rect(g, 0.25, y, 0.9, 0.04, 'rk1');
    for (const y of [h * 0.3, h * 0.7]) { plank(g, 0.02, y, 1.36, 0.28, rnd); }
  }));
}
// a cavern's big things, standing out on its floor (or rising from the deep under a bridge)
function big(th, v) {
  return memo(M, 'big' + th + v, () => {
    const rnd = rndOf(51 + v * 13 + th.length * 3), hgt = 5 + (v % 3) * 3;
    return SP(5, hgt, 2.5, hgt, 12, (g) => {
      const c = th === 'crystal' ? ['nt1', 'nt2', 'nt3'] : th === 'ice' ? ['ic0', 'ic1', 'ic3'] : th === 'magma' ? ['rk0', 'ms0', 'rk1'] : th === 'gold' ? ['rk2', 'rk3', 'gd1'] : ['rk1', 'rk2', 'rk3'];
      if (th === 'crystal' && v >= 3) {   // a giant crystal column
        for (let i = 0; i < 4; i++) { const x = 1.2 + rnd() * 2.6, w = 0.45 + rnd() * 0.35, top = rnd() * hgt * 0.4; H.poly(g, [x - w, hgt, x - w, top + w, x, top, x + w, top + w, x + w, hgt], 'cr2'); H.poly(g, [x - w, hgt, x - w, top + w, x, top, x, hgt], 'cr3'); H.line(g, [x - w * 0.5, hgt, x - w * 0.5, top + w * 1.2], 'cr4', 0.08); }
        return;
      }
      if (th === 'gold' && v >= 3) {   // a fallen pillar of the old temple
        H.rect(g, 1.6, 0.6, 1.8, hgt - 0.6, 'rk3'); H.rect(g, 1.6, 0.6, 0.5, hgt - 0.6, 'rk5'); for (let y = 1; y < hgt; y += 1.2) H.rect(g, 1.6, y, 1.8, 0.08, 'rk2'); H.rect(g, 1.3, 0.2, 2.4, 0.5, 'rk2'); H.rect(g, 1.3, 0.2, 2.4, 0.12, 'gd2'); H.rect(g, 1.3, hgt - 0.4, 2.4, 0.4, 'rk2');
        return;
      }
      // a stalagmite (or a lava rock, an ice spire, a heap of the old workings)
      g.beginPath(); g.moveTo(0.3, hgt); g.quadraticCurveTo(1.6, hgt * 0.6, 2.4 + (rnd() - 0.5) * 0.6, 0.2); g.quadraticCurveTo(3.4, hgt * 0.6, 4.7, hgt); g.closePath(); H.fill(g, c[0]);
      g.beginPath(); g.moveTo(0.3, hgt); g.quadraticCurveTo(1.6, hgt * 0.6, 2.4, 0.2); g.quadraticCurveTo(2.0, hgt * 0.6, 2.4, hgt); g.closePath(); H.fill(g, c[1]);
      for (let k = 0; k < 6; k++) { const y = hgt * (0.3 + k * 0.11); H.rect(g, 1.4 + k * 0.05, y, 2.1 - k * 0.15, 0.05, c[2]); }
      if (th === 'magma' && v < 2) for (let k = 0; k < 4; k++) { let x = 1.6 + rnd() * 1.6, y = hgt * 0.4 + rnd() * hgt * 0.4; for (let s = 0; s < 6; s++) { H.line(g, [x, y, x + (rnd() - 0.5) * 0.5, y + 0.4], 'f3', 0.07); x += (rnd() - 0.5) * 0.5; y += 0.4; } }
      if (th === 'ice') { H.poly(g, [2.2, 0.6, 2.4, 0.2, 2.6, 0.6], 'ic5'); for (let k = 0; k < 4; k++) H.rect(g, 2.0 + k * 0.15, hgt * 0.3, 0.06, hgt * 0.5, 'ic4'); }
      if (th === 'copper' && v === 1) { for (let k = 0; k < 8; k++) H.ell(g, 1.5 + rnd() * 2, hgt * 0.4 + rnd() * hgt * 0.5, 0.1, 0.08, rnd() < 0.5 ? 'cu3' : 'vd2'); }
      if (th === 'gold') for (let k = 0; k < 10; k++) H.ell(g, 1.4 + rnd() * 2.2, hgt * 0.3 + rnd() * hgt * 0.6, 0.08, 0.06, 'gd3');
    });
  });
}
// far out on the canyon floor / the snow below the trestles
function far(th, v) {
  return memo(M, 'far' + th + v, () => {
    const rnd = rndOf(61 + v * 5);
    if (th === 'ice') return SP(4, 7, 2, 7, 8, (g) => { for (let k = 0; k < 3; k++) { const x = 0.8 + k * 1.2 + rnd() * 0.4, h = 4 + rnd() * 3; for (let l = 0; l < 4; l++) { const y = 7 - h + l * h / 4.5, w = 0.4 + l * 0.35; H.poly(g, [x - w, y + h / 4, x, y, x + w, y + h / 4], 'gr1'); H.poly(g, [x - w, y + h / 4, x, y, x - w * 0.2, y + h / 4], 'ic4'); } H.rect(g, x - 0.1, 6.6, 0.2, 0.4, 'wd1'); } });
    return SP(6, 9, 3, 9, 8, (g) => {   // a hoodoo / rock spire in the canyon, or a cactus
      if (v === 3) { H.rect(g, 2.7, 4, 0.6, 5, 'gr2'); H.rect(g, 2.7, 4, 0.18, 5, 'gr3'); H.rect(g, 1.9, 5.2, 0.8, 0.35, 'gr2'); H.rect(g, 1.9, 4.2, 0.35, 1.3, 'gr2'); H.rect(g, 3.3, 5.8, 0.8, 0.35, 'gr2'); H.rect(g, 3.75, 4.8, 0.35, 1.3, 'gr2'); return; }
      const h = 5 + rnd() * 4;
      g.beginPath(); g.moveTo(1.4, 9); g.lineTo(2.2, 9 - h * 0.6); g.lineTo(2.0, 9 - h); g.lineTo(3.8, 9 - h); g.lineTo(3.6, 9 - h * 0.55); g.lineTo(4.6, 9); g.closePath(); H.fill(g, 'ms1');
      g.beginPath(); g.moveTo(1.4, 9); g.lineTo(2.2, 9 - h * 0.6); g.lineTo(2.0, 9 - h); g.lineTo(2.7, 9 - h); g.lineTo(2.9, 9); g.closePath(); H.fill(g, 'ms3');
      H.ell(g, 2.9, 9 - h, 1.2, 0.45, 'ms2'); H.ell(g, 2.6, 9 - h - 0.1, 0.7, 0.25, 'ms4');
      for (let k = 1; k < 5; k++) H.rect(g, 2.0, 9 - h + k * h / 5, 1.8, 0.07, 'ms0');
    });
  });
}
// a trestle bent: from the deck down dp to the deep's floor: posts splayed out, braces, girts
function bent(th, dp) {
  return memo(M, 'bent' + th + dp, () => SP(3.4 + dp * 0.3, dp + 0.4, (3.4 + dp * 0.3) / 2, 0.1, Math.max(8, Math.min(24, 200 / dp)), (g) => {
    const W2 = (3.4 + dp * 0.3) / 2, cx = W2, top = 0.1, bot = dp + 0.4;
    const iron = th === 'magma';
    const P2 = (x0, x1, w, c) => H.sline(g, [x0, top, x1, bot], c, w);
    // the cap under the rails
    H.rect(g, cx - 1.7, top, 3.4, 0.3, iron ? 'fe1' : 'wd1'); H.rect(g, cx - 1.7, top, 3.4, 0.08, iron ? 'fe3' : 'wd3');
    for (const [a, b] of [[-1.5, -1.5 - dp * 0.15], [-0.55, -0.6], [0.55, 0.6], [1.5, 1.5 + dp * 0.15]]) { P2(cx + a, cx + b, 0.22, iron ? 'fe1' : 'wd1'); P2(cx + a - 0.06, cx + b - 0.06, 0.08, iron ? 'fe3' : 'wd3'); }
    // girts and X braces in each storey
    for (let y = top + 3; y < bot; y += 3) {
      const w = 1.5 + (y / dp) * dp * 0.15;
      H.rect(g, cx - w, y, w * 2, 0.16, iron ? 'fe1' : 'wd1');
      const y0 = y - 3 + 0.2, w0 = 1.5 + ((y - 3) / dp) * dp * 0.15;
      H.sline(g, [cx - w0, y0, cx + w, y], iron ? 'fe2' : 'wd2', 0.1); H.sline(g, [cx + w0, y0, cx - w, y], iron ? 'fe2' : 'wd2', 0.1);
    }
    if (th === 'ice') { H.rect(g, cx - 1.75, top - 0.06, 3.5, 0.12, 'ic5'); for (let y = top + 3; y < bot; y += 3) H.rect(g, cx - 1.6 - y * 0.05, y - 0.05, 3.2 + y * 0.1, 0.07, 'ic4'); }
  }, { min: 4 }));
}
// a tunnel mouth: a rock face (big when coming in from the open or a cavern), the opening timbered, a sign over it
function portal(th, w, h, out) {
  return memo(M, 'portal' + th + w + h + (out ? 1 : 0), () => {
    const FW2 = out ? 13 : 7.6, FH2 = out ? 12 : 7.8, rnd = rndOf(71 + w * 3);
    return SP(FW2 * 2, FH2, FW2, FH2, 18, (g) => {
      const cx = FW2, y0 = FH2;
      const rk = th === 'ice' ? ['ic0', 'ic1', 'ic2', 'ic3'] : th === 'crystal' ? ['nt1', 'nt2', 'cr0', 'nt3'] : th === 'magma' ? ['rk0', 'ms0', 'rk1', 'ms1'] : th === 'gold' ? ['rk1', 'rk2', 'rk3', 'gd1'] : ['rk1', 'rk2', 'rk3', 'rk4'];
      // the rock face, built of boulders
      if (out) { g.beginPath(); g.moveTo(0, y0); g.quadraticCurveTo(cx * 0.4, 1, cx, 0.4); g.quadraticCurveTo(cx * 1.6, 1, FW2 * 2, y0); g.closePath(); H.fill(g, rk[0]); }
      else H.rect(g, 0, 0, FW2 * 2, FH2, rk[0]);
      for (let i = 0; i < 90; i++) { const x = rnd() * FW2 * 2, y = rnd() * FH2; if (out && y < 1.5 + Math.abs(x - cx) * 0.2) continue; H.blob(g, x, y, 0.5 + rnd() * 1.4, 0.4 + rnd() * 0.9, rk[1 + ((rnd() * 2) | 0)], rnd, 8); H.rect(g, x - 0.4, y - 0.4, 0.6, 0.06, rk[3]); }
      if (th === 'ice') for (let x = 0.4; x < FW2 * 2; x += 0.3 + rnd() * 0.4) H.poly(g, [x, 0.6, x + 0.15, 0.6, x + 0.07, 0.6 + 0.4 + rnd() * 1.2], 'ic4');
      // the opening
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillRect(cx - w, y0 - h, w * 2, h + 0.1); g.restore();
      // the timber frame round it: posts, lintel, a sign
      for (const sd of [-1, 1]) post(g, cx + sd * (w + 0.22), y0 - h - 0.3, y0, 0.44, rnd);
      plank(g, cx - w - 0.6, y0 - h - 0.75, w * 2 + 1.2, 0.5, rnd);
      plank(g, cx - 1.6, y0 - h - 1.6, 3.2, 0.75, rnd, true);
      g.fillStyle = BP.cream2; g.font = 'bold 0.42px monospace'; g.textAlign = 'center'; g.fillText(th === 'gold' ? 'LODE' : th === 'ice' ? 'VEIN' : 'No.' + (1 + (w * 7 | 0) % 9), cx, y0 - h - 1.08);
      // lamps either side
      for (const sd of [-1, 1]) { const x = cx + sd * (w + 0.4); H.rect(g, x - 0.18, y0 - h + 0.2, 0.36, 0.5, 'f3'); H.rect(g, x - 0.1, y0 - h + 0.3, 0.2, 0.3, 'f5'); H.rect(g, x - 0.22, y0 - h + 0.16, 0.44, 0.08, 'fe1'); }
    }, { min: 4 });
  });
}
// the fork's wall: two tunnels into the rock, a sign over each; the way the switch is not set is dark inside
function forkwall(th, side, sign) {
  return memo(M, 'fork' + th + side + sign.join(), () => {
    const FW2 = 7.6, FH2 = 7.8, w = 1.55, h = 4.4, S = window.CartWorld.FORK_S, rnd = rndOf(81);
    return SP(FW2 * 2, FH2, FW2, FH2, 18, (g) => {
      const cx = FW2, y0 = FH2;
      const rk = th === 'ice' ? ['ic0', 'ic1', 'ic2', 'ic3'] : th === 'crystal' ? ['nt1', 'nt2', 'cr0', 'nt3'] : th === 'magma' ? ['rk0', 'ms0', 'rk1', 'ms1'] : th === 'gold' ? ['rk1', 'rk2', 'rk3', 'gd1'] : ['rk1', 'rk2', 'rk3', 'rk4'];
      H.rect(g, 0, 0, FW2 * 2, FH2, rk[0]);
      for (let i = 0; i < 80; i++) { const x = rnd() * FW2 * 2, y = rnd() * FH2; H.blob(g, x, y, 0.5 + rnd() * 1.2, 0.4 + rnd() * 0.8, rk[1 + ((rnd() * 2) | 0)], rnd, 8); H.rect(g, x - 0.4, y - 0.4, 0.6, 0.06, rk[3]); }
      for (const sd of [-1, 1]) {
        const x = cx + sd * S;
        if (sd === side) { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillRect(x - w, y0 - h, w * 2, h + 0.1); g.restore(); }
        else {
          // the dark of a drift going off into the rock, a far lamp
          H.rect(g, x - w, y0 - h, w * 2, h, 'ink'); H.rect(g, x - w * 0.6, y0 - h * 0.75, w * 1.2, h * 0.75, 'ink2'); H.rect(g, x - w * 0.3, y0 - h * 0.55, w * 0.6, h * 0.55, 'rk0');
          H.line(g, [x - w * 0.15, y0, x - 0.04, y0 - h * 0.45], 'fe2', 0.05); H.line(g, [x + w * 0.15, y0, x + 0.04, y0 - h * 0.45], 'fe2', 0.05);
          H.rect(g, x - 0.05, y0 - h * 0.6, 0.1, 0.12, 'f3');
        }
        for (const s2 of [-1, 1]) post(g, x + s2 * (w + 0.22), y0 - h - 0.3, y0, 0.44, rnd);
        plank(g, x - w - 0.6, y0 - h - 0.75, w * 2 + 1.2, 0.5, rnd);
        // the sign board and its picture: a gem for GEMS, a lamp for SAFE
        const by = y0 - h - 2.2;
        H.rect(g, x - 1.5, by, 3.0, 1.3, 'wd1'); H.rect(g, x - 1.4, by + 0.1, 2.8, 1.1, 'wd3'); H.rect(g, x - 1.4, by + 0.1, 2.8, 0.15, 'wd4');
        for (const s2 of [-1, 1]) H.rect(g, x + s2 * 1.2 - 0.05, by - 0.8, 0.1, 0.8, 'fe2');
        const lbl = sign[sd < 0 ? 0 : 1];
        g.fillStyle = BP.cream; g.font = 'bold 0.52px monospace'; g.textAlign = 'center'; g.fillText(lbl, x + 0.3, by + 0.88);
        if (lbl === 'GEMS') gem(g, x - 1.0, by + 0.62, 0.3, 'rb', 'round'); else { H.rect(g, x - 1.15, by + 0.4, 0.32, 0.46, 'f3'); H.rect(g, x - 1.08, by + 0.5, 0.18, 0.26, 'f5'); }
        // a signal lamp over the sign (lit green over the way that is set, red over the other: render.js glows)
        H.ell(g, x, by - 0.95, 0.24, 0.24, 'ink'); H.ell(g, x, by - 0.95, 0.17, 0.17, sd === side ? 'em3' : 'rb2');
        // and an arrow painted on the rock under it
        H.poly(g, [x - 0.5 * sd, y0 - h - 2.6, x + 0.5 * sd, y0 - h - 2.6, x + 0.5 * sd, y0 - h - 2.6, x, y0 - h - 2.4], 'cream2');
      }
    }, { min: 4 });
  });
}
// the switch stand beside the frog: a lever and a target pointing the way it is set
function switchStand(side) {
  return memo(M, 'sw' + side, () => SP(1.2, 2.6, 0.6, 2.6, 34, (g) => {
    H.rect(g, 0.2, 2.2, 0.8, 0.4, 'fe1'); H.rect(g, 0.2, 2.2, 0.8, 0.1, 'fe3');
    H.rect(g, 0.52, 0.9, 0.16, 1.3, 'fe2'); H.rect(g, 0.52, 0.9, 0.05, 1.3, 'fe4');
    // the target: an arrow board turned to the side that is set
    H.ell(g, 0.6, 0.55, 0.45, 0.45, 'ink'); H.ell(g, 0.6, 0.55, 0.38, 0.38, side < 0 ? 'gd2' : 'em2');
    H.poly(g, [0.6 - side * 0.28, 0.55, 0.6 + side * 0.1, 0.3, 0.6 + side * 0.1, 0.45, 0.6 + side * 0.3, 0.45, 0.6 + side * 0.3, 0.65, 0.6 + side * 0.1, 0.65, 0.6 + side * 0.1, 0.8], 'ink');
    H.line(g, [0.6, 2.25, 0.6 + side * 0.5, 1.75], 'fe3', 0.08); H.ell(g, 0.6 + side * 0.5, 1.75, 0.09, 0.09, 'rd2');
  }));
}
// a station across the line (a checkpoint): posts, a signboard hung from the roof, bunting
function station(th, w, h, n) {
  return memo(M, 'st' + th + w + h + n, () => SP(w * 2 + 0.6, h + 0.3, w + 0.3, h + 0.3, 20, (g) => {
    const rnd = rndOf(91 + n), cx = w + 0.3;
    for (const sd of [-1, 1]) post(g, cx + sd * (w - 0.2), 0.3, h + 0.3, 0.5, rnd);
    plank(g, 0.3, 0.2, w * 2, 0.5, rnd);
    for (let x = 0.6; x < w * 2; x += 0.5) H.poly(g, [x, 0.7, x + 0.5, 0.7, x + 0.25, 1.1], ['rd2', 'gd3', 'em2', 'cr3'][((x * 2) | 0) % 4]);
    // the board
    H.line(g, [cx - 1.7, 0.7, cx - 1.7, 1.5], 'fe2', 0.06); H.line(g, [cx + 1.7, 0.7, cx + 1.7, 1.5], 'fe2', 0.06);
    H.rect(g, cx - 2.4, 1.5, 4.8, 1.5, 'ink'); H.rect(g, cx - 2.3, 1.6, 4.6, 1.3, 'em1'); H.rect(g, cx - 2.3, 1.6, 4.6, 0.12, 'em2');
    g.fillStyle = BP.cream; g.font = 'bold 0.6px monospace'; g.textAlign = 'center'; g.fillText('STATION ' + n, cx, 2.25); g.fillStyle = BP.gd3; g.font = 'bold 0.42px monospace'; g.fillText('CHECKPOINT', cx, 2.75);
  }, { min: 4 }));
}
function goal(th, w, h, last) {
  return memo(M, 'goal' + th + w + h + (last ? 1 : 0), () => SP(w * 2 + 0.6, h + 0.3, w + 0.3, h + 0.3, 20, (g) => {
    const rnd = rndOf(97), cx = w + 0.3;
    for (const sd of [-1, 1]) post(g, cx + sd * (w - 0.2), 0.3, h + 0.3, 0.5, rnd);
    plank(g, 0.3, 0.2, w * 2, 0.5, rnd);
    for (let x = 0.6; x < w * 2; x += 0.4) H.poly(g, [x, 0.7, x + 0.4, 0.7, x + 0.2, 1.05], ['rd2', 'cream', 'gd3'][((x * 2.5) | 0) % 3]);
    H.rect(g, cx - 3.0, 1.3, 6.0, 1.9, 'ink'); H.rect(g, cx - 2.9, 1.4, 5.8, 1.7, 'gd1'); H.rect(g, cx - 2.7, 1.55, 5.4, 1.4, 'rd1');
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; H.ell(g, cx + Math.cos(a) * 2.75, 2.25 + Math.sin(a) * 0.78, 0.07, 0.07, 'f5'); }
    g.fillStyle = BP.gd4; g.font = 'bold 0.66px monospace'; g.textAlign = 'center'; g.fillText(last ? 'MOTHER LODE' : 'SHAFT CLEAR', cx, 2.2); g.fillStyle = BP.cream; g.font = 'bold 0.4px monospace'; g.fillText('END OF LINE', cx, 2.7);
  }, { min: 4 }));
}
const bufferS = () => memo(M, 'buffer', () => SP(2.4, 1.8, 1.2, 1.8, 30, (g) => {
  H.poly(g, [0.2, 1.8, 0.6, 0.6, 1.8, 0.6, 2.2, 1.8], 'wd2'); H.rect(g, 0.4, 0.4, 1.6, 0.6, 'wd1');
  for (let k = 0; k < 5; k++) H.poly(g, [0.4 + k * 0.32, 0.45, 0.56 + k * 0.32, 0.45, 0.4 + k * 0.32, 0.95, 0.24 + k * 0.32, 0.95], 'rd2');
  H.rect(g, 0.4, 0.4, 1.6, 0.08, 'cream'); for (const x of [0.6, 1.8]) { H.ell(g, x, 0.7, 0.18, 0.18, 'fe1'); H.ell(g, x, 0.7, 0.1, 0.1, 'fe4'); }
  H.ell(g, 1.2, 0.2, 0.16, 0.16, 'rd2');
}));

/* ---------------- the hazards ---------------- */
function rock(v) {
  return memo(M, 'rock' + v, () => SP(2.0, 1.4, 1.0, 1.4, 40, (g) => {
    const rnd = rndOf(101 + v * 3);
    H.blob(g, 1.0, 0.82, 0.92, 0.58, 'rk2', rnd, 11, 0.25);
    H.blob(g, 0.85, 0.7, 0.62, 0.42, 'rk3', rnd, 10, 0.3);
    H.blob(g, 0.7, 0.55, 0.28, 0.18, 'rk4', rnd, 8, 0.3);
    for (let k = 0; k < 4; k++) H.line(g, [0.6 + rnd() * 0.8, 0.5 + rnd() * 0.3, 0.7 + rnd() * 0.8, 0.9 + rnd() * 0.3], 'rk1', 0.035);
    H.blob(g, 0.3, 1.25, 0.25, 0.14, 'rk2', rnd, 7); H.blob(g, 1.75, 1.28, 0.2, 0.1, 'rk3', rnd, 7);
    if (v === 2) for (let k = 0; k < 4; k++) H.ell(g, 0.7 + rnd() * 0.6, 0.6 + rnd() * 0.4, 0.07, 0.05, 'cu3');
  }));
}
// a low beam across the drift: a timber at head height on two short brackets, striped yellow and black
function beam(th, w) {
  return memo(M, 'beam' + th + w, () => SP(w * 2 + 0.4, 2.2, w + 0.2, 2.2, 30, (g) => {
    const rnd = rndOf(111), cx = w + 0.2, y0 = 2.2 - 1.5;   // its underside 1.5 over the rails
    for (const sd of [-1, 1]) { H.rect(g, cx + sd * (w - 0.15) - 0.15, y0 - 0.1, 0.3, 1.6, th === 'magma' ? 'fe2' : 'wd1'); H.rect(g, cx + sd * (w - 0.15) - 0.15, y0 - 0.1, 0.08, 1.6, th === 'magma' ? 'fe4' : 'wd3'); }
    if (th === 'magma') { H.rect(g, 0.2, y0 - 0.55, w * 2, 0.55, 'fe1'); H.rect(g, 0.2, y0 - 0.55, w * 2, 0.12, 'fe3'); }
    else plank(g, 0.2, y0 - 0.55, w * 2, 0.55, rnd);
    for (let x = 0.4; x < w * 2; x += 0.5) H.poly(g, [x, y0 - 0.42, x + 0.25, y0 - 0.42, x + 0.45, y0 - 0.1, x + 0.2, y0 - 0.1], 'gd2');
    if (th === 'ice') { H.rect(g, 0.2, y0 - 0.6, w * 2, 0.08, 'ic5'); for (let x = 0.3; x < w * 2; x += 0.25) H.poly(g, [x, y0, x + 0.08, y0, x + 0.04, y0 + 0.2 + rnd() * 0.25], 'ic4'); }
    if (th === 'crystal') for (let k = 0; k < 4; k++) { const x = 0.6 + rnd() * (w * 2 - 0.8); H.poly(g, [x, y0 - 0.55, x + 0.2, y0 - 0.55, x + 0.1, y0 - 1.0], 'cr4'); }
  }));
}
// an ore wagon left on a yard line (seen from behind): too tall to jump, so change lines; its red tail lamp burns
const wagonS = () => memo(M, 'wagon', () => SP(1.9, 2.1, 0.95, 2.1, 40, (g) => {
  const rnd = rndOf(141);
  // the load of ore heaped over the rim
  H.blob(g, 0.95, 0.55, 0.78, 0.4, 'rk2', rnd, 12, 0.3); H.blob(g, 0.8, 0.45, 0.5, 0.28, 'rk3', rnd, 10, 0.35); H.blob(g, 1.25, 0.5, 0.3, 0.2, 'cu2', rnd, 8, 0.3);
  for (let k = 0; k < 5; k++) H.ell(g, 0.45 + rnd() * 1.0, 0.4 + rnd() * 0.3, 0.06, 0.05, 'cu3');
  // the box: riveted iron, rusted, a band and a coupling
  H.poly(g, [0.1, 0.62, 1.8, 0.62, 1.7, 1.72, 0.2, 1.72], 'fe1');
  H.poly(g, [0.1, 0.62, 1.8, 0.62, 1.78, 0.78, 0.12, 0.78], 'fe3');
  H.rect(g, 0.16, 1.12, 1.58, 0.1, 'fe0');
  for (const y of [0.88, 1.5]) for (let k = 0; k < 7; k++) H.rect(g, 0.28 + k * 0.22, y, 0.05, 0.05, 'fe4');
  for (let k = 0; k < 6; k++) H.ell(g, 0.3 + rnd() * 1.3, 0.9 + rnd() * 0.7, 0.08 + rnd() * 0.1, 0.05, 'rs1');
  // the hazard board across its back: red and white
  H.rect(g, 0.22, 1.24, 1.46, 0.24, 'cream');
  for (let k = 0; k < 6; k++) H.poly(g, [0.22 + k * 0.26, 1.24, 0.36 + k * 0.26, 1.24, 0.24 + k * 0.26, 1.48, 0.1 + k * 0.26, 1.48].map((v, i) => i % 2 ? v : Math.max(0.22, Math.min(1.68, v))), 'rd2');
  // the wheels and the buffer
  for (const x of [0.35, 1.55]) { H.ell(g, x, 1.86, 0.2, 0.22, 'fe0'); H.ell(g, x, 1.86, 0.1, 0.12, 'fe3'); }
  H.rect(g, 0.75, 1.72, 0.4, 0.14, 'fe2'); H.ell(g, 0.95, 1.86, 0.12, 0.08, 'fe4');
  // the tail lamp
  H.rect(g, 1.36, 0.82, 0.26, 0.26, 'ink'); H.ell(g, 1.49, 0.95, 0.1, 0.1, 'rd3'); H.ell(g, 1.46, 0.92, 0.04, 0.04, 'white');
}));
// the signal bridge over a yard's turnouts: three lamps and arrows, one over each line
function gantry(th, w) {
  return memo(M, 'gantry' + th + w, () => SP(w * 2, 5.6, w, 5.6, 20, (g) => {
    const rnd = rndOf(151), cx = w, iron = th === 'magma' || th === 'ice';
    for (const sd of [-1, 1]) { if (iron) { H.rect(g, cx + sd * (w - 0.4) - 0.2, 0.6, 0.4, 5.0, 'fe1'); H.rect(g, cx + sd * (w - 0.4) - 0.2, 0.6, 0.1, 5.0, 'fe3'); } else post(g, cx + sd * (w - 0.4), 0.6, 5.6, 0.42, rnd); }
    if (iron) { H.rect(g, 0.2, 0.5, w * 2 - 0.4, 0.5, 'fe1'); H.rect(g, 0.2, 0.5, w * 2 - 0.4, 0.1, 'fe3'); }
    else plank(g, 0.2, 0.5, w * 2 - 0.4, 0.5, rnd);
    for (const L of [-2.7, 0, 2.7]) {
      const x = cx + L;
      H.rect(g, x - 0.05, 1.0, 0.1, 0.35, 'fe1');
      H.rect(g, x - 0.62, 1.3, 1.24, 0.95, 'ink'); H.rect(g, x - 0.56, 1.36, 1.12, 0.83, 'fe1');
      H.ell(g, x, 1.78, 0.3, 0.3, 'ink'); H.ell(g, x, 1.78, 0.24, 0.24, 'em2'); H.ell(g, x - 0.06, 1.72, 0.08, 0.08, 'em3');
      H.poly(g, [x - 0.3, 2.0, x + 0.3, 2.0, x, 2.18], 'gd3');
    }
  }, { min: 4 }));
}
// red lanterns on posts each side of a broken span: the warning that the rails stop
const gapPostS = () => memo(M, 'gapPost', () => SP(0.9, 2.2, 0.45, 2.2, 34, (g) => {
  H.rect(g, 0.36, 0.6, 0.18, 1.6, 'wd1'); H.rect(g, 0.36, 0.6, 0.06, 1.6, 'wd3');
  for (let y = 0.8; y < 2.1; y += 0.36) H.poly(g, [0.36, y, 0.54, y - 0.12, 0.54, y + 0.04, 0.36, y + 0.16], 'cream');
  for (let y = 0.98; y < 2.1; y += 0.36) H.poly(g, [0.36, y, 0.54, y - 0.12, 0.54, y + 0.04, 0.36, y + 0.16], 'rd2');
  H.rect(g, 0.2, 0.04, 0.5, 0.56, 'ink'); H.rect(g, 0.25, 0.1, 0.4, 0.44, 'rd2'); H.rect(g, 0.31, 0.16, 0.28, 0.32, 'rd3'); H.rect(g, 0.36, 0.2, 0.1, 0.12, 'white');
  H.rect(g, 0.15, 0.0, 0.6, 0.08, 'fe2');
}));
const geyserS = () => memo(M, 'geyser', () => SP(1.6, 0.5, 0.8, 0.5, 40, (g) => {
  H.ell(g, 0.8, 0.3, 0.75, 0.18, 'fe1'); H.ell(g, 0.8, 0.28, 0.6, 0.13, 'f1'); H.ell(g, 0.8, 0.28, 0.4, 0.08, 'f3');
  for (let k = 0; k < 6; k++) H.rect(g, 0.25 + k * 0.2, 0.18, 0.06, 0.22, 'fe0');
}));
const spoutS = () => memo(M, 'spout', () => SP(1.0, 1.0, 0.5, 0.5, 30, (g) => { H.ell(g, 0.5, 0.5, 0.42, 0.42, 'f2'); H.ell(g, 0.45, 0.45, 0.28, 0.3, 'f3'); H.ell(g, 0.4, 0.38, 0.12, 0.14, 'f5'); }));
// what flies or falls (game.js): bats (2 frames), a fireball, a dropping rock, a falling icicle, shards of rock
const batS = () => memo(M, 'bat', () => [0, 1].map(f => SP(1.6, 0.9, 0.8, 0.45, 40, (g) => {
  const up = f ? -0.3 : 0.16, cx = 0.8, cy = 0.45;
  for (const sd of [-1, 1]) {
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + sd * 0.32, cy - 0.2 + up * 0.5); g.lineTo(cx + sd * 0.74, cy - 0.28 + up); g.lineTo(cx + sd * 0.62, cy + 0.04 + up * 0.4); g.lineTo(cx + sd * 0.44, cy - 0.04); g.lineTo(cx + sd * 0.28, cy + 0.08); g.closePath(); H.fill(g, 'vi1');
    H.line(g, [cx + sd * 0.12, cy - 0.06, cx + sd * 0.7, cy - 0.27 + up], 'vi3', 0.04); H.line(g, [cx + sd * 0.3, cy - 0.12 + up * 0.3, cx + sd * 0.44, cy - 0.04], 'vi2', 0.03); H.line(g, [cx + sd * 0.5, cy - 0.18 + up * 0.6, cx + sd * 0.62, cy + 0.04 + up * 0.4], 'vi2', 0.03);
  }
  H.ell(g, cx, cy + 0.04, 0.15, 0.18, 'vi0'); H.ell(g, cx, cy - 0.13, 0.12, 0.1, 'vi0'); H.poly(g, [cx - 0.1, cy - 0.18, cx - 0.07, cy - 0.33, cx - 0.03, cy - 0.2], 'vi0'); H.poly(g, [cx + 0.03, cy - 0.2, cx + 0.07, cy - 0.33, cx + 0.1, cy - 0.18], 'vi0');
  H.rect(g, cx - 0.08, cy - 0.16, 0.05, 0.05, 'gd4'); H.rect(g, cx + 0.03, cy - 0.16, 0.05, 0.05, 'gd4');
  H.poly(g, [cx - 0.04, cy - 0.06, cx - 0.02, cy - 0.01, cx, cy - 0.06], 'white'); H.poly(g, [cx, cy - 0.06, cx + 0.02, cy - 0.01, cx + 0.04, cy - 0.06], 'white');
})));
const fireS = () => memo(M, 'fire', () => [0, 1].map(f => SP(1.2, 1.2, 0.6, 0.6, 30, (g) => {
  for (let k = 0; k < 5; k++) H.ell(g, 0.6 + (k - 2) * 0.08, 0.6 + k * 0.05 + (f ? 0.03 : 0), 0.44 - k * 0.05, 0.4 - k * 0.04, ['f1', 'f2', 'f3', 'f4', 'f5'][k]);
  H.poly(g, [0.3, 0.5, 0.5, 0.1 + f * 0.05, 0.6, 0.4, 0.7, 0.05, 0.9, 0.5], 'f2');
})));
const icdropS = () => memo(M, 'icdrop', () => SP(0.8, 2.0, 0.4, 2.0, 30, (g) => { H.poly(g, [0.1, 0, 0.7, 0, 0.4, 2.0], 'ic3'); H.poly(g, [0.1, 0, 0.3, 0, 0.4, 1.9], 'ic5'); H.ell(g, 0.4, 0.05, 0.32, 0.06, 'ic4'); }));
const shardS = () => memo(M, 'shard', () => [0, 1, 2].map(v => SP(0.5, 0.5, 0.25, 0.25, 30, (g) => { const r = rndOf(121 + v); H.blob(g, 0.25, 0.25, 0.2, 0.16, v === 2 ? 'wd2' : 'rk3', r, 6, 0.4); })));

/* ---------------- the gems and the watch ---------------- */
const ITEM = {};
function itemS(k) {
  if (ITEM[k]) return ITEM[k];
  if (k === 'tm') return ITEM[k] = SP(0.8, 0.9, 0.4, 0.45, 50, (g) => {
    H.ell(g, 0.4, 0.5, 0.34, 0.34, 'gd1'); H.ell(g, 0.4, 0.5, 0.28, 0.28, 'cream'); H.ell(g, 0.36, 0.46, 0.1, 0.1, 'white');
    for (let q = 0; q < 12; q++) { const a = q / 6 * Math.PI; H.rect(g, 0.4 + Math.cos(a) * 0.22 - 0.015, 0.5 + Math.sin(a) * 0.22 - 0.015, 0.03, 0.03, 'ink'); }
    H.line(g, [0.4, 0.5, 0.4, 0.32], 'ink', 0.035); H.line(g, [0.4, 0.5, 0.52, 0.55], 'rd1', 0.03);
    H.rect(g, 0.35, 0.08, 0.1, 0.1, 'gd2'); H.ell(g, 0.4, 0.06, 0.08, 0.05, 'gd3');
  });
  const r = k === 'dm' ? 0.42 : k === 'gd' ? 0.24 : 0.3;
  return ITEM[k] = SP(r * 2.4, r * 2.4, r * 1.2, r * 1.2, 64, (g) => gem(g, r * 1.2, r * 1.2, r, k, k === 'dm' || k === 'rb' ? 'round' : k === 'gd' ? 'nugget' : ''));
}

window.CartProps = {
  set, get lamp() { return lampS(); }, get torch() { return torchS(); }, get lampPost() { return lampPostS(); }, prop, crys, icicles,
  get vent() { return ventS(); }, get statue() { return statueS(); }, pillar, big, far, bent, portal, forkwall, switchStand, station, goal,
  get buffer() { return bufferS(); }, rock, beam, get wagon() { return wagonS(); }, gantry, get gapPost() { return gapPostS(); }, get geyser() { return geyserS(); }, get spout() { return spoutS(); },
  get bat() { return batS(); }, get fire() { return fireS(); }, get icdrop() { return icdropS(); }, get shard() { return shardS(); },
  item: new Proxy({}, { get: (_, k) => itemS(k) }),
};
})();
