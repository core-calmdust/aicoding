/* GHOST TAXI — the night sky round each town (claude/bitbox-taxi-spec.md §5): a 360° panorama, 2π·F dots wide so it
   turns with the cab at the same rate as the streets. Painted once per district: the sky's dithered bands, the stars and
   the moon with its halo and its seas, drifting clouds lit on their moon side, and far beyond the roofs the district's
   own skyline — the paper lanterns rising over LANTERN ROW, the lighthouse and the masts over CANAL SIDE, the festival's
   fireworks and the pagoda, the crooked trees and the black hill of HOLLOW HILL, the city's spires toward dawn.
   The renderer copies its rows (the horizon at PHOR) and lays the moving lights over it (live). */
(function () {
'use strict';
const A = window.TaxiArt, { H, RAMP, hex, col, rndOf } = A;
const F = 440, PW = Math.round(2 * Math.PI * F), PH = 300, PHOR = 250;
const SKY = {
  row: { top: '#080b1e', mid: '#1f2a57', low: '#62409c', hz: '#b83a80', moon: [0.12, 70], far: 'roofs', hue: 'warm' },
  canal: { top: '#05080f', mid: '#151d42', low: '#2e5c8e', hz: '#7ab8d8', moon: [0.6, 60], far: 'harbour', hue: 'cool' },
  fest: { top: '#0e0a24', mid: '#40266e', low: '#b83a80', hz: '#f28a24', moon: [0.35, 80], far: 'fest', hue: 'warm' },
  hill: { top: '#030608', mid: '#0e2418', low: '#2d4d5c', hz: '#679aa2', moon: [0.85, 50], far: 'hill', hue: 'green' },
  tower: { top: '#0e1430', mid: '#2c3a6e', low: '#8a62cc', hz: '#ffbf4a', moon: [0.05, 110], far: 'city', hue: 'dawn' },
};
function build(key) {
  const S = SKY[key] || SKY.row, r = rndOf(key.length * 7919 + 3);
  const c = BB.cv(PW, PH), g = c.getContext('2d');
  // bands of the sky, dithered at their edges (a 4×4 ordered dither between neighbouring colours)
  const stops = [[0, S.top], [0.45, S.mid], [0.82, S.low], [1, S.hz]].map(([t, h]) => [t * PHOR, hex(h)]);
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const im = g.createImageData(PW, PH), d = new Uint32Array(im.data.buffer);
  const pk = c3 => (255 << 24 | c3[2] << 16 | c3[1] << 8 | c3[0]) >>> 0;
  for (let y = 0; y < PH; y++) {
    let a = stops[0], b = stops[1]; for (let k = 0; k < stops.length - 1; k++) if (y >= stops[k][0]) { a = stops[k]; b = stops[k + 1]; }
    const t = Math.max(0, Math.min(1, (y - a[0]) / Math.max(1, b[0] - a[0])));
    // 6 steps between the two colours, the step chosen by the dither
    for (let x = 0; x < PW; x++) {
      const th = (BAY[(y & 3) * 4 + (x & 3)] + 0.5) / 16, q = Math.min(6, Math.floor(t * 6 + th));
      const cc = [a[1][0] + (b[1][0] - a[1][0]) * q / 6, a[1][1] + (b[1][1] - a[1][1]) * q / 6, a[1][2] + (b[1][2] - a[1][2]) * q / 6].map(v => v | 0);
      d[y * PW + x] = pk(y >= PHOR ? hex(S.hz) : cc);
    }
  }
  g.putImageData(im, 0, 0);
  // stars: many faint, some bright with a cross
  for (let k = 0; k < 900; k++) { const x = r() * PW, y = r() * PHOR * 0.78, b = r(); H.rect(g, x | 0, y | 0, 1, 1, b < 0.7 ? '#62649e' : b < 0.92 ? '#aaa8c2' : '#fffbe8'); if (b > 0.985) { H.rect(g, (x | 0) - 1, y | 0, 3, 1, '#fff0bc'); H.rect(g, x | 0, (y | 0) - 1, 1, 3, '#fff0bc'); } }
  // the moon: a halo of rings, the disc, its seas
  const mx = S.moon[0] * PW, my = S.moon[1];
  for (let k = 5; k >= 1; k--) { g.globalAlpha = 0.07; H.ell(g, mx, my, 26 + k * 12, 26 + k * 12, '#fff0bc'); }
  g.globalAlpha = 1; H.ell(g, mx, my, 26, 26, '#c9ad66'); H.ell(g, mx - 2, my - 2, 24, 24, '#fff0bc'); H.ell(g, mx - 4, my - 4, 19, 19, '#fffbe8');
  for (const [dx, dy, rr] of [[-8, -4, 6], [6, 6, 5], [8, -9, 3], [-4, 10, 3]]) H.ell(g, mx + dx, my + dy, rr, rr * 0.8, '#f2d98a');
  // clouds: long flat banks, lit from the moon's side
  for (let k = 0; k < 26; k++) {
    const cx = r() * PW, cy = 60 + r() * 110, w = 120 + r() * 260, hh = 8 + r() * 14, side = cx < mx ? 1 : -1;
    for (let p = 0; p < 7; p++) { const px = cx + (p - 3) * w / 7 + r() * 20, py = cy + (r() - 0.5) * hh; H.ell(g, px, py, w / 6, hh * (0.6 + r() * 0.6), S.mid); H.ell(g, px + side * 6, py - 2, w / 7, hh * 0.45, S.low); }
  }
  // far skyline per district, two layers: the farthest in mist colour, nearer darker with lit windows
  const far = (yb, hmin, hmax, colr, winP, roofs) => {
    let x = 0; while (x < PW) {
      const w = 10 + r() * 34, hh = hmin + r() * (hmax - hmin);
      if (roofs === 'peak') { g.beginPath(); g.moveTo(x, yb); g.lineTo(x, yb - hh); g.lineTo(x + w / 2, yb - hh - w * 0.35); g.lineTo(x + w, yb - hh); g.lineTo(x + w, yb); g.closePath(); H.fill(g, colr); }
      else H.rect(g, x, yb - hh, w, hh + 2, colr);
      if (winP) for (let wy = yb - hh + 4; wy < yb - 3; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 5) if (r() < winP) H.rect(g, wx, wy, 2, 2, r() < 0.8 ? '#ffbf4a' : '#fff6d4');
      x += w + (r() < 0.2 ? r() * 20 : 0);
    }
  };
  if (S.far === 'roofs' || S.far === 'fest') {
    far(PHOR, 20, 50, S.low, 0, 'peak'); far(PHOR + 2, 10, 34, '#1c1626', 0.18, 'peak');
    // paper lanterns rising into the sky (still ones; the renderer adds moving ones)
    for (let k = 0; k < 40; k++) { const x = r() * PW, y = 40 + r() * 150; H.ell(g, x, y, 3, 4, '#ffbf4a'); H.rect(g, x - 1, y - 1, 2, 2, '#fff6d4'); }
    if (S.far === 'fest') for (let p = 0; p < 4; p++) { const px = r() * PW; const ph = 70 + r() * 30; for (let k = 0; k < 5; k++) { const w = 46 - k * 8; H.rect(g, px - w / 2, PHOR - 18 - k * (ph / 5), w, 4, '#1c1626'); H.rect(g, px - w / 2 + 4, PHOR - 14 - k * (ph / 5), w - 8, ph / 5 - 4, '#26163f'); } H.rect(g, px - 1, PHOR - ph - 30, 2, 16, '#1c1626'); }
  }
  if (S.far === 'harbour') {
    far(PHOR, 16, 40, '#1c3c68', 0, ''); far(PHOR + 2, 8, 26, '#0e1430', 0.12, '');
    // the lighthouse on its rock and ships' masts
    const lx = PW * 0.18; H.poly(g, [lx - 50, PHOR, lx + 60, PHOR, lx + 20, PHOR - 16, lx - 30, PHOR - 12], '#0e1430');
    H.poly(g, [lx - 8, PHOR - 14, lx + 8, PHOR - 14, lx + 5, PHOR - 90, lx - 5, PHOR - 90], '#d6d4e4'); for (let k = 0; k < 4; k++) H.rect(g, lx - 7 + k * 0.5, PHOR - 30 - k * 16, 14 - k, 6, '#a81e34');
    H.rect(g, lx - 6, PHOR - 102, 12, 12, '#fff6d4'); H.rect(g, lx - 7, PHOR - 106, 14, 4, '#1c1626');
    for (let k = 0; k < 7; k++) { const x = r() * PW; H.rect(g, x, PHOR - 70 - r() * 30, 2, 90, '#0e1430'); H.rect(g, x - 16, PHOR - 50, 34, 2, '#0e1430'); H.rect(g, x - 30, PHOR - 14, 60, 10, '#0e1430'); }
  }
  if (S.far === 'hill') {
    // a black hill with crooked trees and a mansion on top
    g.beginPath(); g.moveTo(0, PHOR); for (let x = 0; x <= PW; x += 40) g.lineTo(x, PHOR - 30 - 26 * Math.sin(x / 300) - 14 * Math.sin(x / 77)); g.lineTo(PW, PHOR); g.closePath(); H.fill(g, '#0e2418');
    for (let k = 0; k < 60; k++) { const x = r() * PW, base = PHOR - 30 - 26 * Math.sin(x / 300) - 14 * Math.sin(x / 77), th = 16 + r() * 22; H.line(g, [x, base, x + (r() - 0.5) * 6, base - th], '#030608', 2); for (let b = 0; b < 4; b++) { const by = base - th * (0.4 + b * 0.15); H.line(g, [x, by, x + (r() - 0.5) * 22, by - 6 - r() * 8], '#030608', 1); } }
    const hx = PW * 0.55, hb = PHOR - 30 - 26 * Math.sin(hx / 300) - 14 * Math.sin(hx / 77);
    H.rect(g, hx - 24, hb - 30, 48, 32, '#030608'); H.poly(g, [hx - 28, hb - 30, hx, hb - 52, hx + 28, hb - 30], '#030608'); H.rect(g, hx + 10, hb - 60, 8, 20, '#030608');
    for (const [wx, wy] of [[-14, -22], [6, -22], [-4, -12]]) H.rect(g, hx + wx, hb + wy, 4, 5, '#8af5cf');
  }
  if (S.far === 'city') {
    far(PHOR, 26, 70, S.low, 0, ''); far(PHOR + 2, 14, 46, '#151d42', 0.25, '');
    for (let k = 0; k < 8; k++) { const x = r() * PW, hh = 60 + r() * 50; H.poly(g, [x - 8, PHOR, x + 8, PHOR, x + 3, PHOR - hh, x, PHOR - hh - 20, x - 3, PHOR - hh], '#151d42'); }
  }
  // the mist on the horizon
  for (let y = PHOR - 14; y < PHOR; y++) { g.globalAlpha = (y - (PHOR - 14)) / 14 * 0.6; H.rect(g, 0, y, PW, 1, S.hz); }
  g.globalAlpha = 1;
  const out = new Uint32Array(g.getImageData(0, 0, PW, PH).data.buffer.slice(0));
  return { d: out, w: PW, h: PH, hor: PHOR, hz: hex(S.hz), key, S };
}
const CACHE = {};
window.TaxiSky = { get(key) { return CACHE[key] || (CACHE[key] = build(key)); }, F, PW, PH, PHOR, SKY };
})();
