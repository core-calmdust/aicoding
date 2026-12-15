/* GHOST TAXI — the things in the streets as world sprites (claude/bitbox-taxi-spec.md §5): lamps of each district,
   strings of paper lanterns, festival stalls, boats, graves and dead trees, the shrine's sacred tree, the well, crates,
   pumpkins; the dead who wait for a cab (seven kinds, two frames each), the guide wisp Hinoko, the pillars of light that
   mark where a fare waits and where they are going; the things in the way (a black cat, a hopping umbrella, a rolling
   pumpkin, a walking skeleton, a lion dance, will-o'-wisps, road works, puddles). Drawn once with canvas paths in world
   units (u dots a unit) with their half-size mips, ink-outlined. TaxiProps.get(key) makes and keeps them. */
(function () {
'use strict';
const A = window.TaxiArt, { H, sprite } = A;
const U = 112;   // dots a unit at the top mip
const S = {};
const mk = (key, w, h, ax, ay, fn, o) => { S[key] = () => sprite(w, h, ax, ay, (o && o.u) || U, fn, Object.assign({ pal: null }, o || {})); };
const R = (g, x, y, w, h, c) => H.rect(g, x, y, w, h, c);
const ln = (g, pts, c, w) => H.line(g, pts, c, w);

/* ---------------- lamps ---------------- */
// a red paper lantern on a wooden post under a little roof (LANTERN ROW, festival)
mk('lantern', 0.5, 1.6, 0.25, 1.6, g => {
  R(g, 0.22, 0.45, 0.06, 1.15, 'wood:4'); R(g, 0.22, 0.45, 0.02, 1.15, 'wood:3');
  H.poly(g, [0.04, 0.16, 0.46, 0.16, 0.38, 0.06, 0.12, 0.06], 'roof:4'); R(g, 0.04, 0.16, 0.42, 0.03, 'roof:5');
  H.ell(g, 0.25, 0.33, 0.13, 0.15, '#e03444'); H.ell(g, 0.23, 0.31, 0.09, 0.11, '#ff6a5a'); R(g, 0.2, 0.26, 0.04, 0.12, '#ffb0a0');
  for (let k = -2; k <= 2; k++) R(g, 0.12, 0.33 + k * 0.05, 0.26, 0.008, '#a81e34');
  R(g, 0.15, 0.17, 0.2, 0.03, 'ink:1'); R(g, 0.15, 0.47, 0.2, 0.03, 'ink:1');
});
// an iron gas lamp: fluted post, a glass head, a cross-bar for the lamplighter's ladder
mk('gaslamp', 0.44, 1.75, 0.22, 1.75, g => {
  R(g, 0.19, 0.42, 0.06, 1.3, 'ink:1'); R(g, 0.2, 0.42, 0.015, 1.3, 'stone:4'); R(g, 0.14, 1.62, 0.16, 0.13, 'ink:1'); R(g, 0.08, 0.5, 0.28, 0.025, 'ink:1');
  H.poly(g, [0.1, 0.18, 0.34, 0.18, 0.3, 0.42, 0.14, 0.42], 'ink:1'); H.poly(g, [0.13, 0.2, 0.31, 0.2, 0.28, 0.4, 0.16, 0.4], '#ffe28a'); R(g, 0.17, 0.22, 0.04, 0.16, '#fff6d4');
  H.poly(g, [0.06, 0.2, 0.38, 0.2, 0.22, 0.06], 'ink:1'); R(g, 0.2, 0.0, 0.04, 0.08, 'ink:1');
});
mk('gaslamp2', 0.9, 1.9, 0.45, 1.9, g => {
  R(g, 0.42, 0.4, 0.06, 1.5, 'ink:1'); R(g, 0.43, 0.4, 0.015, 1.5, 'stone:4'); R(g, 0.36, 1.76, 0.18, 0.14, 'ink:1');
  H.curve(g, [0.45, 0.45, 0.3, 0.3, 0.16, 0.36], 'ink:1', 0.03); H.curve(g, [0.45, 0.45, 0.6, 0.3, 0.74, 0.36], 'ink:1', 0.03);
  for (const x of [0.16, 0.74]) { H.poly(g, [x - 0.1, 0.36, x + 0.1, 0.36, x + 0.07, 0.56, x - 0.07, 0.56], 'ink:1'); H.poly(g, [x - 0.07, 0.38, x + 0.07, 0.38, x + 0.05, 0.54, x - 0.05, 0.54], '#ffe28a'); R(g, x - 0.03, 0.4, 0.025, 0.12, '#fff6d4'); H.poly(g, [x - 0.12, 0.37, x + 0.12, 0.37, x, 0.27], 'ink:1'); }
  H.ell(g, 0.45, 0.42, 0.05, 0.05, 'gold:2');
});
mk('oillamp', 0.55, 1.5, 0.27, 1.5, g => {
  ln(g, [0.3, 1.5, 0.27, 0.9, 0.31, 0.3, 0.26, 0.12], 'wood:5', 0.07); ln(g, [0.26, 0.14, 0.12, 0.16], 'wood:5', 0.04);
  R(g, 0.08, 0.16, 0.01, 0.06, 'ink:1'); R(g, 0.02, 0.22, 0.14, 0.16, 'ink:1'); R(g, 0.035, 0.235, 0.11, 0.13, '#ffbf4a'); R(g, 0.06, 0.25, 0.03, 0.08, '#fff6d4');
  H.poly(g, [0.0, 0.23, 0.18, 0.23, 0.09, 0.17], 'ink:1');
});
mk('stonelamp', 0.6, 1.0, 0.3, 1.0, g => {
  R(g, 0.08, 0.86, 0.44, 0.14, 'stone:3'); R(g, 0.22, 0.52, 0.16, 0.34, 'stone:3'); R(g, 0.14, 0.46, 0.32, 0.07, 'stone:2');
  R(g, 0.16, 0.26, 0.28, 0.2, 'stone:3'); R(g, 0.22, 0.3, 0.16, 0.12, '#ffbf4a'); R(g, 0.26, 0.32, 0.06, 0.08, '#fff6d4');
  H.poly(g, [0.04, 0.27, 0.56, 0.27, 0.42, 0.14, 0.18, 0.14], 'stone:2'); H.ell(g, 0.3, 0.1, 0.06, 0.06, 'stone:2');
});
/* ---------------- dressing ---------------- */
// a string of paper lanterns across a street: w units wide (made per width: 2 and 3)
for (const wdt of [2, 3]) for (let v = 0; v < 3; v++) mk('string' + wdt + v, wdt, 0.7, wdt / 2, 0.7, g => {
  const n = wdt * 3, sag = 0.18, cols = [['#e03444', '#ff6a5a'], ['#f28a24', '#ffbf4a'], ['#f064a8', '#ff9ccf']];
  ln(g, [0, 0.05, wdt / 2, 0.05 + sag, wdt, 0.05], 'ink:1', 0.02);
  for (let k = 0; k < n; k++) {
    const x = (k + 0.5) / n * wdt, y = 0.05 + sag * (1 - Math.pow((x - wdt / 2) / (wdt / 2), 2)), c = cols[(k + v) % 3];
    ln(g, [x, y, x, y + 0.07], 'ink:1', 0.015); H.ell(g, x, y + 0.2, 0.09, 0.12, c[0]); H.ell(g, x - 0.02, y + 0.18, 0.05, 0.08, c[1]); R(g, x - 0.06, y + 0.07, 0.12, 0.025, 'ink:1'); R(g, x - 0.06, y + 0.31, 0.12, 0.025, 'ink:1');
  }
});
// a festival stall: cloth roof in stripes, a lit counter with goods, two lanterns
for (let v = 0; v < 4; v++) mk('stall' + v, 1.1, 1.3, 0.55, 1.3, g => {
  const c = [['#e03444', '#fff6d4'], ['#344e94', '#fff6d4'], ['#24a084', '#fff6d4'], ['#f28a24', '#fff6d4']][v];
  R(g, 0.08, 0.3, 0.05, 1.0, 'wood:4'); R(g, 0.97, 0.3, 0.05, 1.0, 'wood:4');
  for (let k = 0; k < 8; k++) { H.poly(g, [0.0 + k * 0.1375, 0.32, 0.1375 + k * 0.1375, 0.32, 0.1375 + k * 0.1375, 0.18, k * 0.1375, 0.18], c[k & 1]); }
  H.poly(g, [0, 0.18, 1.1, 0.18, 0.95, 0.04, 0.15, 0.04], c[0]);
  R(g, 0.1, 0.7, 0.9, 0.6, 'wood:3'); R(g, 0.1, 0.7, 0.9, 0.05, 'wood:2'); R(g, 0.14, 0.78, 0.82, 0.18, ['#ffe28a', '#ff9ccf', '#c6ffe6', '#ffbf4a'][v]);
  for (let k = 0; k < 6; k++) H.ell(g, 0.2 + k * 0.14, 0.66, 0.05, 0.05, ['#e03444', '#ffe066', '#4ad6ac', '#f064a8'][(k + v) & 3]);
  for (const x of [0.16, 0.94]) { H.ell(g, x, 0.44, 0.07, 0.09, '#ff6a5a'); R(g, x - 0.02, 0.4, 0.03, 0.07, '#ffb0a0'); }
});
for (let v = 0; v < 3; v++) mk('boat' + v, 1.2, 0.5, 0.6, 0.5, g => {
  H.poly(g, [0, 0.22, 1.2, 0.22, 1.0, 0.45, 0.15, 0.45], ['wood:4', 'stone:4', 'brick:3'][v]); R(g, 0, 0.22, 1.2, 0.04, 'wood:2');
  if (v === 1) { R(g, 0.55, 0.0, 0.03, 0.24, 'wood:5'); H.ell(g, 0.57, 0.02, 0.05, 0.05, '#ffbf4a'); }
  R(g, 0.1, 0.46, 1.0, 0.04, 'water:1');
});
for (let v = 0; v < 2; v++) mk('crates' + v, 0.8, 0.7, 0.4, 0.7, g => {
  const box = (x, y, s) => { R(g, x, y, s, s, 'wood:3'); R(g, x, y, s, 0.03, 'wood:2'); R(g, x, y + s / 2, s, 0.02, 'wood:5'); ln(g, [x + 0.02, y + 0.02, x + s - 0.02, y + s - 0.02], 'wood:5', 0.02); };
  box(0.05, 0.35, 0.34); box(0.4, 0.38, 0.32); if (v) box(0.2, 0.04, 0.32); else { H.ell(g, 0.6, 0.28, 0.14, 0.1, 'stone:3'); R(g, 0.46, 0.28, 0.28, 0.08, 'stone:3'); }
});
for (let v = 0; v < 3; v++) mk('pumpkins' + v, 0.8, 0.6, 0.4, 0.6, g => {
  const pk = (x, y, r, lit) => { H.ell(g, x, y, r * 1.15, r, 'pumpkin:3'); H.ell(g, x - r * 0.35, y, r * 0.45, r * 0.95, 'pumpkin:2'); H.ell(g, x + r * 0.35, y, r * 0.45, r * 0.95, 'pumpkin:2'); H.ell(g, x, y - 0.01, r * 0.4, r * 0.95, 'pumpkin:1'); R(g, x - 0.015, y - r - 0.05, 0.03, 0.06, 'green:4');
    if (lit) { H.poly(g, [x - r * 0.6, y - r * 0.2, x - r * 0.25, y - r * 0.45, x - r * 0.2, y - r * 0.1], '#ffe28a'); H.poly(g, [x + r * 0.6, y - r * 0.2, x + r * 0.25, y - r * 0.45, x + r * 0.2, y - r * 0.1], '#ffe28a'); H.poly(g, [x - r * 0.55, y + r * 0.2, x + r * 0.55, y + r * 0.2, x + r * 0.3, y + r * 0.5, x - r * 0.3, y + r * 0.5], '#ffe28a'); } };
  pk(0.25, 0.42, 0.16, v !== 1); pk(0.58, 0.46, 0.13, v === 1); if (v === 2) pk(0.42, 0.22, 0.1, true);
});
for (let v = 0; v < 3; v++) mk('pots' + v, 0.6, 0.7, 0.3, 0.7, g => {
  R(g, 0.1, 0.4, 0.18, 0.28, 'brick:2'); R(g, 0.32, 0.46, 0.2, 0.22, 'stone:3');
  for (let k = 0; k < 7; k++) H.ell(g, 0.12 + k * 0.06, 0.36 - (k % 3) * 0.06, 0.07, 0.05, ['green:2', 'green:3', 'green:1'][k % 3]);
  if (v === 1) for (let k = 0; k < 4; k++) H.ell(g, 0.15 + k * 0.1, 0.3 - (k & 1) * 0.06, 0.03, 0.03, '#ff9ccf');
  if (v === 2) { R(g, 0.2, 0.05, 0.03, 0.4, 'wood:3'); H.ell(g, 0.22, 0.05, 0.08, 0.05, 'sakura:1'); }
});
for (let d = 0; d < 2; d++) mk('bench' + d, 0.8, 0.5, 0.4, 0.5, g => { R(g, 0.05, 0.2, 0.7, 0.06, 'wood:3'); R(g, 0.05, 0.08, 0.7, 0.06, 'wood:3'); R(g, 0.08, 0.06, 0.04, 0.44, 'ink:1'); R(g, 0.68, 0.06, 0.04, 0.44, 'ink:1'); R(g, 0.05, 0.3, 0.7, 0.04, 'ink:1'); });
for (let v = 0; v < 4; v++) mk('grave' + v, 0.5, 0.7, 0.25, 0.7, g => {
  if (v === 0) { R(g, 0.08, 0.15, 0.34, 0.5, 'stone:3'); H.ell(g, 0.25, 0.16, 0.17, 0.14, 'stone:3'); R(g, 0.12, 0.2, 0.06, 0.4, 'stone:2'); R(g, 0.18, 0.28, 0.14, 0.03, 'stone:5'); R(g, 0.18, 0.36, 0.14, 0.03, 'stone:5'); }
  if (v === 1) { R(g, 0.21, 0.05, 0.08, 0.6, 'stone:3'); R(g, 0.08, 0.18, 0.34, 0.08, 'stone:3'); R(g, 0.21, 0.05, 0.03, 0.6, 'stone:2'); }
  if (v === 2) { R(g, 0.13, 0.1, 0.24, 0.55, 'stone:4'); R(g, 0.08, 0.55, 0.34, 0.1, 'stone:4'); R(g, 0.13, 0.1, 0.24, 0.04, 'stone:2'); R(g, 0.2, 0.2, 0.1, 0.25, 'stone:5'); }
  if (v === 3) { R(g, 0.1, 0.3, 0.3, 0.35, 'stone:3'); H.ell(g, 0.25, 0.3, 0.15, 0.12, 'stone:3'); R(g, 0.1, 0.62, 0.3, 0.06, 'green:3'); H.ell(g, 0.36, 0.6, 0.06, 0.05, '#ff9ccf'); }
  for (let k = 0; k < 4; k++) H.ell(g, 0.08 + k * 0.1, 0.66, 0.06, 0.03, 'green:3');
});
for (let v = 0; v < 2; v++) mk('deadtree' + v, 1.4, 2.2, 0.7, 2.2, g => {
  const br = (x, y, a, l, w, n) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; ln(g, [x, y, x2, y2], 'ink:2', w); if (n > 0) { br(x2, y2, a - 0.5 - v * 0.2, l * 0.68, w * 0.62, n - 1); br(x2, y2, a + 0.45, l * 0.62, w * 0.6, n - 1); } };
  ln(g, [0.7, 2.2, 0.66, 1.4, 0.74, 0.9], 'ink:2', 0.16); br(0.74, 0.95, -1.9, 0.45, 0.1, 4); br(0.7, 1.2, -0.9, 0.4, 0.08, 3);
  ln(g, [0.68, 2.2, 0.66, 1.5], 'stone:2', 0.03);
});
mk('sacredtree', 2.6, 3.2, 1.3, 3.2, g => {
  H.poly(g, [1.05, 3.2, 1.55, 3.2, 1.45, 1.6, 1.15, 1.6], 'wood:4'); R(g, 1.15, 1.6, 0.08, 1.6, 'wood:5'); R(g, 1.4, 1.7, 0.06, 1.5, 'wood:3');
  for (const [x, y, r, c] of [[1.3, 0.9, 1.0, 'green:4'], [0.7, 1.2, 0.6, 'green:4'], [1.9, 1.15, 0.65, 'green:4'], [1.3, 0.75, 0.8, 'green:3'], [0.85, 1.05, 0.45, 'green:3'], [1.75, 0.95, 0.5, 'green:3'], [1.2, 0.6, 0.45, 'green:2']]) H.ell(g, x, y, r, r * 0.75, c);
  // the sacred rope and its paper streamers
  ln(g, [1.05, 2.2, 1.3, 2.28, 1.55, 2.2], 'plaster:0', 0.07); for (const x of [1.15, 1.3, 1.45]) H.poly(g, [x - 0.03, 2.25, x + 0.03, 2.25, x + 0.05, 2.42, x - 0.01, 2.36], 'white');
});
mk('well', 0.8, 0.9, 0.4, 0.9, g => {
  R(g, 0.08, 0.5, 0.64, 0.4, 'stone:3'); for (let y = 0.52; y < 0.9; y += 0.1) R(g, 0.08, y, 0.64, 0.02, 'stone:4'); R(g, 0.04, 0.46, 0.72, 0.07, 'stone:2');
  R(g, 0.1, 0.1, 0.05, 0.4, 'wood:4'); R(g, 0.65, 0.1, 0.05, 0.4, 'wood:4'); H.poly(g, [0.0, 0.14, 0.8, 0.14, 0.62, 0.0, 0.18, 0.0], 'roof:3'); R(g, 0.36, 0.14, 0.08, 0.16, 'wood:3');
});
mk('fountainS', 1.4, 1.2, 0.7, 1.2, g => {
  H.ell(g, 0.7, 1.0, 0.68, 0.18, 'stone:4'); H.ell(g, 0.7, 0.96, 0.6, 0.14, 'water:2'); R(g, 0.6, 0.45, 0.2, 0.5, 'stone:3'); H.ell(g, 0.7, 0.45, 0.3, 0.08, 'stone:3');
  for (const dx of [-0.25, 0, 0.25]) ln(g, [0.7, 0.35, 0.7 + dx, 0.2, 0.7 + dx * 1.6, 0.9], 'water:0', 0.03); H.ell(g, 0.7, 0.3, 0.05, 0.1, 'mist:0');
});

/* ---------------- the dead who ride (7 kinds × 2 frames), 0.9 units tall ---------------- */
const KINDS = ['granny', 'bones', 'chochin', 'knight', 'bride', 'kasa', 'neko'];
const face = (g, x, y, s, o) => { o = o || {}; H.ell(g, x - 0.06 * s, y, 0.025 * s, o.happy ? 0.012 * s : 0.03 * s, 'ink:2'); H.ell(g, x + 0.06 * s, y, 0.025 * s, o.happy ? 0.012 * s : 0.03 * s, 'ink:2'); if (!o.happy) { R(g, x - 0.07 * s, y - 0.02 * s, 0.012 * s, 0.012 * s, 'white'); R(g, x + 0.05 * s, y - 0.02 * s, 0.012 * s, 0.012 * s, 'white'); } H.ell(g, x, y + 0.08 * s, 0.03 * s, 0.02 * s, o.mouth || 'ink:2'); if (o.blush) { H.ell(g, x - 0.11 * s, y + 0.05 * s, 0.03 * s, 0.015 * s, '#ff9ccf'); H.ell(g, x + 0.11 * s, y + 0.05 * s, 0.03 * s, 0.015 * s, '#ff9ccf'); } };
// the ghostly body: a sheet that tapers into a wisp at the bottom
const sheet = (g, cx, top, w, h, ph, c1, c2) => {
  const sw = Math.sin(ph) * 0.05;
  H.blob(g, [cx - w / 2, top + h * 0.35, cx - w / 2 - 0.02, top + h * 0.7, cx - w * 0.2 + sw, top + h, cx + sw * 2, top + h * 0.9, cx + w * 0.25 + sw, top + h * 1.02, cx + w / 2 + 0.02, top + h * 0.7, cx + w / 2, top + h * 0.3, cx, top], c1);
  H.ell(g, cx - w * 0.15, top + h * 0.3, w * 0.22, h * 0.22, c2);
};
function person(kind, f) {
  const ph = f * Math.PI;
  return (g) => {
    const cx = 0.4;
    if (kind === 'granny') {
      sheet(g, cx, 0.12, 0.5, 0.78, ph, 'ghost:1', 'ghost:0');
      H.ell(g, cx, 0.2, 0.17, 0.15, 'ghost:0'); H.ell(g, cx, 0.08, 0.09, 0.07, 'stone:5'); H.ell(g, cx, 0.12, 0.15, 0.06, 'stone:5');
      R(g, cx - 0.22, 0.45, 0.44, 0.08, 'violet:2'); face(g, cx, 0.22, 1, { happy: 1, blush: 1 }); R(g, cx - 0.1, 0.16, 0.06, 0.012, 'ink:2'); R(g, cx + 0.04, 0.16, 0.06, 0.012, 'ink:2');
      ln(g, [cx + 0.24, 0.5, cx + 0.3, 0.9], 'wood:4', 0.03); H.ell(g, cx + 0.28, 0.48, 0.04, 0.03, 'wood:4');
    } else if (kind === 'bones') {
      // a skeleton in a top hat and a tailcoat, a cane
      R(g, cx - 0.16, 0.34, 0.32, 0.36, 'ink:2'); H.poly(g, [cx - 0.16, 0.7, cx - 0.04, 0.7, cx - 0.1, 0.82], 'ink:2'); H.poly(g, [cx + 0.16, 0.7, cx + 0.04, 0.7, cx + 0.1, 0.82], 'ink:2');
      R(g, cx - 0.04, 0.34, 0.08, 0.36, 'bone:1'); R(g, cx - 0.03, 0.36, 0.06, 0.04, '#e03444');
      for (const sx of [-1, 1]) { R(g, cx + sx * 0.06 - 0.02, 0.7, 0.04, 0.2, 'bone:1'); R(g, cx + sx * 0.06 - 0.04, 0.88, 0.08, 0.03, 'ink:2'); }
      H.ell(g, cx, 0.24, 0.12, 0.11, 'bone:0'); R(g, cx - 0.07, 0.3, 0.14, 0.05, 'bone:1'); H.ell(g, cx - 0.045, 0.23, 0.032, 0.035, 'ink:2'); H.ell(g, cx + 0.045, 0.23, 0.032, 0.035, 'ink:2'); R(g, cx - 0.05, 0.31, 0.1, 0.01, 'ink:2');
      R(g, cx - 0.09, 0.02, 0.18, 0.13, 'ink:2'); R(g, cx - 0.14, 0.13, 0.28, 0.03, 'ink:2'); R(g, cx - 0.09, 0.11, 0.18, 0.02, '#a81e34');
      ln(g, [cx + 0.18, 0.42 + Math.sin(ph) * 0.03, cx + 0.24, 0.9], 'ink:1', 0.025); H.ell(g, cx + 0.18, 0.42, 0.025, 0.025, 'gold:2');
    } else if (kind === 'chochin') {
      // a paper lantern ghost: one eye, a long tongue
      H.ell(g, cx, 0.46, 0.22, 0.3, '#ffe28a'); H.ell(g, cx - 0.04, 0.42, 0.16, 0.24, '#fff6d4');
      for (let k = -3; k <= 3; k++) R(g, cx - 0.2 * Math.cos(k * 0.38), 0.46 + k * 0.075, 0.4 * Math.cos(k * 0.38), 0.012, 'lamp:3');
      R(g, cx - 0.12, 0.14, 0.24, 0.05, 'ink:1'); R(g, cx - 0.12, 0.74, 0.24, 0.05, 'ink:1'); R(g, cx - 0.01, 0.05, 0.02, 0.1, 'ink:1');
      H.ell(g, cx, 0.4, 0.07, 0.08, 'white'); H.ell(g, cx + 0.01, 0.41, 0.04, 0.05, 'ink:2'); H.poly(g, [cx - 0.1, 0.55, cx + 0.1, 0.55, cx, 0.6], 'red:3');
      H.blob(g, [cx - 0.04, 0.57, cx + 0.04, 0.57, cx + 0.05 + Math.sin(ph) * 0.03, 0.72, cx + Math.sin(ph) * 0.04, 0.78, cx - 0.03, 0.7], '#ff6a5a');
      R(g, cx - 0.05, 0.84, 0.1, 0.06, 'ink:1');
    } else if (kind === 'knight') {
      // the headless knight carrying his helmet under his arm
      R(g, cx - 0.18, 0.18, 0.36, 0.42, 'stone:3'); R(g, cx - 0.18, 0.18, 0.12, 0.42, 'stone:2'); R(g, cx - 0.2, 0.15, 0.4, 0.07, 'stone:4');
      R(g, cx - 0.16, 0.6, 0.13, 0.3, 'stone:3'); R(g, cx + 0.03, 0.6, 0.13, 0.3, 'stone:3'); R(g, cx - 0.04, 0.2, 0.08, 0.38, '#344e94');
      for (let k = 0; k < 5; k++) H.ell(g, cx - 0.03 + k * 0.015, 0.12 - k * 0.025 + Math.sin(ph + k) * 0.01, 0.05 - k * 0.006, 0.03, 'ghost:2');
      H.ell(g, cx + 0.26, 0.38, 0.1, 0.11, 'stone:4'); R(g, cx + 0.18, 0.36, 0.16, 0.025, 'ink:2'); H.ell(g, cx + 0.23, 0.37, 0.02, 0.012, 'ghost:3'); H.ell(g, cx + 0.29, 0.37, 0.02, 0.012, 'ghost:3');
      R(g, cx + 0.16, 0.24, 0.05, 0.18, 'stone:2');
    } else if (kind === 'bride') {
      sheet(g, cx, 0.12, 0.46, 0.78, ph, 'white', 'ghost:1');
      H.ell(g, cx, 0.24, 0.15, 0.13, 'sk3'); H.blob(g, [cx - 0.2, 0.16, cx, 0.04, cx + 0.2, 0.16, cx + 0.24, 0.6, cx + 0.1, 0.5, cx - 0.1, 0.5, cx - 0.24, 0.6], 'ghost:0');
      face(g, cx, 0.25, 0.9, { happy: 1, blush: 1 }); for (let k = 0; k < 5; k++) H.ell(g, cx - 0.1 + k * 0.05, 0.08, 0.03, 0.03, '#ff9ccf');
      H.ell(g, cx, 0.55, 0.08, 0.06, '#ffc8de'); H.ell(g, cx, 0.54, 0.04, 0.03, '#f498bc'); ln(g, [cx, 0.58, cx, 0.7], 'green:3', 0.02);
    } else if (kind === 'kasa') {
      // the one-legged umbrella: one big eye, a tongue, a geta
      H.poly(g, [cx - 0.36, 0.42, cx + 0.36, 0.42, cx, 0.02], '#e03444'); for (let k = -2; k <= 2; k++) ln(g, [cx, 0.03, cx + k * 0.16, 0.42], 'red:4', 0.015);
      H.ell(g, cx, 0.24, 0.09, 0.08, 'white'); H.ell(g, cx, 0.25, 0.05, 0.05, 'ink:2'); H.blob(g, [cx - 0.03, 0.32, cx + 0.03, 0.32, cx + 0.05, 0.44, cx, 0.48, cx - 0.04, 0.42], '#ff6a5a');
      R(g, cx - 0.02, 0.42, 0.04, 0.36, 'wood:4'); R(g, cx - 0.08, 0.78 - Math.abs(Math.sin(ph)) * 0.06, 0.16, 0.05, 'wood:3'); R(g, cx - 0.07, 0.83 - Math.abs(Math.sin(ph)) * 0.06, 0.03, 0.05, 'wood:5'); R(g, cx + 0.04, 0.83 - Math.abs(Math.sin(ph)) * 0.06, 0.03, 0.05, 'wood:5');
    } else if (kind === 'neko') {
      // a cat with two tails, standing, in a little kimono
      for (const s of [-1, 1]) H.curve(g, [cx + 0.1, 0.7, cx + 0.25 * s + 0.15, 0.55, cx + 0.3 * s + 0.1, 0.35 + Math.sin(ph + s) * 0.04], 'ink:2', 0.05);
      R(g, cx - 0.14, 0.42, 0.28, 0.38, '#40266e'); for (let k = 0; k < 4; k++) H.ell(g, cx - 0.08 + (k & 1) * 0.15, 0.5 + k * 0.08, 0.03, 0.02, '#ff9ccf'); R(g, cx - 0.14, 0.58, 0.28, 0.04, 'gold:2');
      H.ell(g, cx, 0.3, 0.17, 0.15, 'ink:2'); H.poly(g, [cx - 0.16, 0.24, cx - 0.12, 0.08, cx - 0.04, 0.18], 'ink:2'); H.poly(g, [cx + 0.16, 0.24, cx + 0.12, 0.08, cx + 0.04, 0.18], 'ink:2');
      H.ell(g, cx - 0.06, 0.29, 0.035, 0.04, '#ffe066'); H.ell(g, cx + 0.06, 0.29, 0.035, 0.04, '#ffe066'); R(g, cx - 0.065, 0.27, 0.01, 0.05, 'ink:1'); R(g, cx + 0.055, 0.27, 0.01, 0.05, 'ink:1');
      H.ell(g, cx, 0.35, 0.02, 0.012, '#ff9ccf'); R(g, cx - 0.12, 0.8, 0.1, 0.06, 'ink:2'); R(g, cx + 0.02, 0.8, 0.1, 0.06, 'ink:2');
    }
  };
}
for (const k of KINDS) for (let f = 0; f < 2; f++) mk('p_' + k + f, 0.8, 0.95, 0.4, 0.95, person(k, f));

/* ---------------- the guide wisp Hinoko, and the pillars of light ---------------- */
for (let f = 0; f < 4; f++) mk('wisp' + f, 0.5, 0.6, 0.25, 0.45, g => {
  const ph = f / 4 * Math.PI * 2;
  H.blob(g, [0.25, 0.02 + Math.sin(ph) * 0.03, 0.34, 0.2, 0.42, 0.36, 0.38, 0.5, 0.25, 0.56, 0.12, 0.5, 0.08, 0.36, 0.16, 0.2], '#ff9e2c');
  H.blob(g, [0.25, 0.12 + Math.sin(ph + 1) * 0.03, 0.31, 0.26, 0.36, 0.38, 0.32, 0.48, 0.25, 0.51, 0.18, 0.48, 0.14, 0.38, 0.19, 0.26], '#ffd25a');
  H.ell(g, 0.25, 0.42, 0.08, 0.07, '#fffbe0');
  R(g, 0.2, 0.36, 0.025, 0.04, 'ink:2'); R(g, 0.28, 0.36, 0.025, 0.04, 'ink:2'); H.ell(g, 0.25, 0.43, 0.025, 0.015, 'ink:2');
}, { ow: 0 });
// a pillar: a tall soft column, drawn additive (its colours are its light): green where a fare waits, gold at the place
for (const [key, c1, c2, c3] of [['pillarG', '#13665a', '#24a084', '#8af5cf'], ['pillarY', '#6e2a10', '#b85218', '#ffbf4a'], ['pillarP', '#40266e', '#62409c', '#b48ef2']]) mk(key, 1.2, 4.0, 0.6, 4.0, g => {
  const gr = g.createLinearGradient(0, 0, 1.2, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.25, c1); gr.addColorStop(0.42, c2); gr.addColorStop(0.5, c3); gr.addColorStop(0.58, c2); gr.addColorStop(0.75, c1); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0.3, 1.2, 3.7);
  const fade = g.createLinearGradient(0, 0, 0, 4); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.7, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(0, 0, 1.2, 4); g.globalCompositeOperation = 'source-over';
  H.ell(g, 0.6, 3.92, 0.55, 0.08, c3);
}, { ow: 0, u: 40 });

/* ---------------- things in the way ---------------- */
for (let f = 0; f < 2; f++) mk('cat' + f, 0.6, 0.4, 0.3, 0.4, g => {
  const s = f ? 0.04 : -0.04;
  H.ell(g, 0.3, 0.24, 0.17, 0.09, 'ink:2'); H.ell(g, 0.12, 0.17, 0.08, 0.07, 'ink:2'); H.poly(g, [0.06, 0.14, 0.07, 0.06, 0.11, 0.12], 'ink:2'); H.poly(g, [0.14, 0.12, 0.17, 0.05, 0.19, 0.13], 'ink:2');
  H.ell(g, 0.1, 0.16, 0.02, 0.025, '#ffe066'); H.ell(g, 0.15, 0.16, 0.02, 0.025, '#ffe066');
  for (const x of [0.18, 0.24, 0.36, 0.42]) R(g, x + ((x * 50 | 0) & 1 ? s : -s), 0.28, 0.035, 0.11, 'ink:2');
  H.curve(g, [0.46, 0.22, 0.56, 0.1, 0.52, 0.02 + s], 'ink:2', 0.04);
});
for (let f = 0; f < 2; f++) mk('kasaH' + f, 0.8, 0.95, 0.4, 0.95, person('kasa', f));
for (let f = 0; f < 4; f++) mk('pumpkin' + f, 0.6, 0.6, 0.3, 0.6, g => {
  g.translate(0.3, 0.32); g.rotate(f * Math.PI / 2 * 0.25); g.translate(-0.3, -0.32);
  H.ell(g, 0.3, 0.32, 0.27, 0.24, 'pumpkin:3'); H.ell(g, 0.2, 0.32, 0.11, 0.23, 'pumpkin:2'); H.ell(g, 0.4, 0.32, 0.11, 0.23, 'pumpkin:2'); H.ell(g, 0.3, 0.31, 0.1, 0.23, 'pumpkin:1');
  H.poly(g, [0.14, 0.27, 0.22, 0.2, 0.25, 0.3], '#ffe28a'); H.poly(g, [0.46, 0.27, 0.38, 0.2, 0.35, 0.3], '#ffe28a'); H.poly(g, [0.14, 0.38, 0.46, 0.38, 0.38, 0.46, 0.3, 0.42, 0.22, 0.46], '#ffe28a');
  R(g, 0.28, 0.04, 0.04, 0.07, 'green:4');
});
for (let f = 0; f < 2; f++) mk('skel' + f, 0.6, 1.0, 0.3, 1.0, g => {
  const s = f ? 1 : -1;
  H.ell(g, 0.3, 0.14, 0.1, 0.1, 'bone:0'); H.ell(g, 0.26, 0.13, 0.025, 0.03, 'ink:2'); H.ell(g, 0.34, 0.13, 0.025, 0.03, 'ink:2'); R(g, 0.26, 0.2, 0.08, 0.04, 'bone:1');
  R(g, 0.285, 0.24, 0.03, 0.34, 'bone:1'); for (let k = 0; k < 4; k++) R(g, 0.2, 0.3 + k * 0.05, 0.2, 0.02, 'bone:1'); H.ell(g, 0.3, 0.58, 0.08, 0.04, 'bone:1');
  ln(g, [0.25, 0.6, 0.25 + s * 0.06, 0.78, 0.24 + s * 0.02, 0.96], 'bone:1', 0.035); ln(g, [0.35, 0.6, 0.35 - s * 0.06, 0.78, 0.36 - s * 0.02, 0.96], 'bone:1', 0.035);
  ln(g, [0.2, 0.3, 0.14 - s * 0.04, 0.45, 0.12, 0.58], 'bone:1', 0.03); ln(g, [0.4, 0.3, 0.46 + s * 0.04, 0.45, 0.48, 0.58], 'bone:1', 0.03);
  H.ell(g, 0.48, 0.6, 0.06, 0.07, '#ffbf4a'); R(g, 0.46, 0.52, 0.04, 0.02, 'ink:1');
});
for (let f = 0; f < 2; f++) mk('lion' + f, 1.8, 1.1, 0.9, 1.1, g => {
  // a lion dance: the red head with gold eyes, the green cloth body, four legs walking
  const b = f ? 0.03 : -0.03;
  H.blob(g, [0.4, 0.3, 1.0, 0.25, 1.6, 0.35, 1.7, 0.62, 1.2, 0.7, 0.6, 0.72, 0.42, 0.62], '#24a084'); for (let k = 0; k < 6; k++) H.ell(g, 0.6 + k * 0.18, 0.45, 0.06, 0.12, '#4ad6ac');
  for (let k = 0; k < 4; k++) { const x = 0.55 + k * 0.32, dy = (k & 1 ? b : -b) * 2; R(g, x, 0.7 + dy, 0.08, 0.32, 'stone:5'); R(g, x - 0.02, 1.0 + dy, 0.12, 0.06, 'ink:2'); }
  H.ell(g, 0.32, 0.42 + b, 0.3, 0.27, '#e03444'); H.ell(g, 0.26, 0.36 + b, 0.18, 0.14, '#ff6a5a'); R(g, 0.08, 0.55 + b, 0.42, 0.08, 'gold:2'); for (let k = 0; k < 6; k++) R(g, 0.1 + k * 0.065, 0.6 + b, 0.04, 0.06, 'white');
  H.ell(g, 0.22, 0.34 + b, 0.07, 0.06, 'gold:1'); H.ell(g, 0.42, 0.34 + b, 0.07, 0.06, 'gold:1'); H.ell(g, 0.22, 0.34 + b, 0.03, 0.03, 'ink:2'); H.ell(g, 0.42, 0.34 + b, 0.03, 0.03, 'ink:2');
  for (let k = 0; k < 5; k++) ln(g, [0.15 + k * 0.08, 0.18 + b, 0.1 + k * 0.1, 0.06 + b], 'white', 0.03);
});
for (let f = 0; f < 3; f++) mk('hitodama' + f, 0.5, 0.6, 0.25, 0.4, g => {
  const ph = f / 3 * Math.PI * 2;
  H.blob(g, [0.25, 0.02, 0.32 + Math.sin(ph) * 0.04, 0.2, 0.4, 0.36, 0.36, 0.5, 0.25, 0.54, 0.14, 0.5, 0.1, 0.36, 0.18 + Math.sin(ph) * 0.04, 0.2], '#344e94');
  H.blob(g, [0.25, 0.14, 0.3, 0.28, 0.34, 0.38, 0.3, 0.47, 0.25, 0.49, 0.2, 0.47, 0.16, 0.38, 0.2, 0.28], '#7aa0e0');
  H.ell(g, 0.25, 0.42, 0.06, 0.05, '#c6ffe6');
}, { ow: 0 });
mk('barrier', 1.6, 0.8, 0.8, 0.8, g => {
  for (const x of [0.15, 1.35]) { R(g, x, 0.25, 0.08, 0.55, 'ink:1'); R(g, x - 0.08, 0.74, 0.24, 0.05, 'ink:1'); }
  R(g, 0.06, 0.25, 1.48, 0.22, 'plaster:0'); for (let k = 0; k < 8; k++) H.poly(g, [0.06 + k * 0.19, 0.47, 0.06 + k * 0.19 + 0.1, 0.25, 0.06 + k * 0.19 + 0.19, 0.25, 0.06 + k * 0.19 + 0.09, 0.47], '#e03444');
  for (const x of [0.2, 1.4]) { H.ell(g, x, 0.18, 0.06, 0.06, '#ffbf4a'); R(g, x - 0.03, 0.15, 0.03, 0.03, '#fff6d4'); }
  for (const x of [0.5, 1.0]) { H.poly(g, [x - 0.1, 0.8, x + 0.1, 0.8, x, 0.5], '#f28a24'); R(g, x - 0.05, 0.64, 0.1, 0.04, 'white'); }
});
mk('puddle', 1.2, 0.2, 0.6, 0.2, g => { H.ell(g, 0.6, 0.1, 0.58, 0.09, 'water:3'); H.ell(g, 0.5, 0.08, 0.3, 0.04, 'water:1'); R(g, 0.4, 0.07, 0.2, 0.012, 'mist:0'); }, { ow: 0 });

const CACHE = {};
window.TaxiProps = {
  get(key) { if (CACHE[key]) return CACHE[key]; const f = S[key]; if (!f) return null; return (CACHE[key] = f()); },
  KINDS, U,
  // the canvas picture of a sprite's top level (for the screens)
  canvas(key) { const s = this.get(key); return s ? A.toCanvas(s.d, s.w, s.h) : null; },
};
})();
