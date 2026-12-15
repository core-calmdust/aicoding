/* BROOM EXPRESS — the five districts: the route through each (curves, hills, the ground under it), what stands along it
   and what floats over it. claude/bitbox-broom-spec.md §3.
   The route is a strip of segments, 1 world unit long each (1 unit = 2 m). A segment has a turn (heading change), a
   ground height and a ground kind; the ground is a texture in route space (16 texels a unit across, 16 rows a segment
   along), so the streets, canals and lamp-lit pavements always follow the route. Everything else is a sprite standing
   at (segment, x across, y up): houses, lamps, trees, bridges, rings, the houses to deliver to.
   Each district is built the same way every time (seeded): a route is learnt, as on an arcade board. */
(function () {
'use strict';
const A = window.BroomArt, { BP, P, pack, mix, rndOf, H } = A;
const TPU = 16, TW = 1280, TH = 256, TU = TW / TPU / 2;   // texels per unit; texture 1280×256 = ±40 units across, 16 segments along

/* ---------------- ground textures (route space) ---------------- */
// each kind is painted with canvas paths into 1280×256 (x = across, the route's middle at 640; y = along, 16 per segment),
// then kept as ABGR words with a few halvings. A water texel has alpha 254 (render.js makes it glitter).
function texFrom(c, waterTest) {
  const g = c.getContext('2d'), d = g.getImageData(0, 0, TW, TH).data, t = new Uint32Array(TW * TH);
  for (let i = 0; i < TW * TH; i++) {
    const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2];
    t[i] = ((waterTest && waterTest(r, gg, b) ? 254 : 255) << 24 | b << 16 | gg << 8 | r) >>> 0;
  }
  const lv = [{ d: t, w: TW, h: TH }];
  let p = lv[0];
  while (p.w > 40) {
    const w = p.w >> 1, h = p.h >> 1, q = new Uint32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = p.d[(y * 2) * p.w + x * 2], b = p.d[(y * 2) * p.w + x * 2 + 1], c2 = p.d[(y * 2 + 1) * p.w + x * 2], e = p.d[(y * 2 + 1) * p.w + x * 2 + 1];
      const R = ((a & 255) + (b & 255) + (c2 & 255) + (e & 255)) >> 2, G = (((a >>> 8) & 255) + ((b >>> 8) & 255) + ((c2 >>> 8) & 255) + ((e >>> 8) & 255)) >> 2, B = (((a >>> 16) & 255) + ((b >>> 16) & 255) + ((c2 >>> 16) & 255) + ((e >>> 16) & 255)) >> 2;
      const wat = (a >>> 24) === 254 && (e >>> 24) === 254;
      q[y * w + x] = ((wat ? 254 : 255) << 24 | B << 16 | G << 8 | R) >>> 0;
    }
    lv.push(p = { d: q, w, h });
  }
  return lv;
}
const X = u => TW / 2 + u * TPU;   // texture x of a place u units across
const isWater = (r, g, b) => g > r * 1.6 && b > g && b > 30;
const isSnow = (r, g, b) => r > 70 && b > 130 && b >= g;
// pieces shared by the kinds
function cobbles(g, u0, u1, rnd, base, shades, sz) {
  const x0 = X(u0), x1 = X(u1);
  g.fillStyle = BP[base]; g.fillRect(x0, 0, x1 - x0, TH);
  const s = sz || 6;
  for (let y = 0; y < TH; y += s) {
    const off = (y / s) & 1 ? s / 2 : 0;
    for (let x = x0 - off; x < x1; x += s + 1) {
      const c = shades[(rnd() * shades.length) | 0];
      g.fillStyle = BP[c]; g.beginPath(); g.ellipse(x + s / 2, y + s / 2, s / 2 - 0.4, s / 2 - 1, 0, 0, Math.PI * 2); g.fill();
    }
  }
  g.fillStyle = 'rgba(0,0,0,0)';
}
function lampPool(g, u, y, r, c, a) {
  const gr = g.createRadialGradient(X(u), y, 0, X(u), y, r * TPU);
  gr.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${a})`); gr.addColorStop(0.55, `rgba(${c[0]},${c[1]},${c[2]},${a * 0.35})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(X(u) - r * TPU, y - r * TPU, r * TPU * 2, r * TPU * 2);
  // wrap along (the texture repeats every 256 rows)
  if (y - r * TPU < 0) { g.save(); g.translate(0, TH); lampPool0(g, u, y, r, gr); g.restore(); }
  if (y + r * TPU > TH) { g.save(); g.translate(0, -TH); lampPool0(g, u, y, r, gr); g.restore(); }
}
function lampPool0(g, u, y, r, gr) { g.fillStyle = gr; g.fillRect(X(u) - r * TPU, y - r * TPU, r * TPU * 2, r * TPU * 2); }
function roofs(g, u0, u1, rnd, pal) {
  // the town seen from above beyond the house fronts: roof slopes, ridges, a lit skylight here and there
  const x0 = X(u0), x1 = X(u1);
  g.fillStyle = BP[pal[0]]; g.fillRect(x0, 0, x1 - x0, TH);
  for (let y = 0; y < TH; y += 32) for (let x = x0; x < x1; x += 40 + (rnd() * 24 | 0)) {
    const w = 36 + rnd() * 22, h = 28;
    g.fillStyle = BP[pal[1 + (rnd() * (pal.length - 1) | 0)]]; g.fillRect(x, y + 2, w, h);
    g.fillStyle = BP[pal[0]]; g.fillRect(x, y + 2 + h / 2 - 1, w, 2);
    for (let k = 0; k < w; k += 4) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x + k, y + 2, 1, h); }
    if (rnd() < 0.3) { g.fillStyle = BP.win2; g.fillRect(x + 6 + rnd() * (w - 16), y + 6 + rnd() * 6, 5, 4); }
    if (rnd() < 0.4) { g.fillStyle = BP.st1; g.fillRect(x + w - 10, y + 4, 6, 8); }
  }
}
const KINDS = {
  // a cobbled street with pavements and gutters, lamps every 8 segments on both sides
  street(g, rnd, th) {
    roofs(g, -40, 40, rnd, th.roof);
    cobbles(g, -5, 5, rnd, 'st1', th.cob, 7);
    for (const sd of [-1, 1]) {
      // gutter, kerb, pavement flags
      g.fillStyle = BP.st0; g.fillRect(X(sd * 5) - (sd < 0 ? 4 : 0), 0, 4, TH);
      g.fillStyle = BP.st4; g.fillRect(sd < 0 ? X(-5.25) : X(5), 0, 4, TH);
      const a = sd < 0 ? X(-7) : X(5.25), b = sd < 0 ? X(-5.25) : X(7);
      g.fillStyle = BP.st2; g.fillRect(a, 0, b - a, TH);
      for (let y = 0; y < TH; y += 14) for (let x = a; x < b; x += 14) { g.fillStyle = rnd() < 0.5 ? BP.st3 : BP.st2; g.fillRect(x + 1, y + 1, 12, 12); }
      // the house fronts' doorsteps
      g.fillStyle = BP.st0; g.fillRect(sd < 0 ? X(-7.6) : X(7), 0, 0.6 * TPU, TH);
    }
    // puddles catching the moon
    for (let i = 0; i < 5; i++) { const u = (rnd() - 0.5) * 8, y = rnd() * TH; g.fillStyle = BP.wa2; g.beginPath(); g.ellipse(X(u), y, 10 + rnd() * 14, 5 + rnd() * 5, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = BP.wa4; g.fillRect(X(u) - 4, y - 1, 6, 1); }
    for (let k = 0; k < 2; k++) for (const sd of [-1, 1]) lampPool(g, sd * 5.6, (k * 128 + 64) % TH, 4.2, P.lamp2, 0.5);
  },
  // a canal: dark water down the middle, stone banks, towpaths with lamps
  canal(g, rnd, th) {
    roofs(g, -40, 40, rnd, th.roof);
    const wg = g.createLinearGradient(X(-3.6), 0, X(3.6), 0);
    wg.addColorStop(0, BP.wa0); wg.addColorStop(0.5, BP.wa1); wg.addColorStop(1, BP.wa0);
    g.fillStyle = wg; g.fillRect(X(-3.6), 0, 7.2 * TPU, TH);
    for (let i = 0; i < 70; i++) { const u = (rnd() - 0.5) * 6.6, y = rnd() * TH; g.fillStyle = rnd() < 0.5 ? BP.wa2 : BP.wa3; g.fillRect(X(u), y, 6 + rnd() * 12, 1); }
    // the moon's path on the water
    for (let y = 0; y < TH; y += 3) { const w = 6 + rnd() * 20; g.fillStyle = rnd() < 0.3 ? BP.moon3 : BP.wa3; g.fillRect(X(0) - w / 2 + (rnd() - 0.5) * 10, y, w, 1); }
    for (const sd of [-1, 1]) {
      const a = sd < 0 ? X(-4.4) : X(3.6), b = sd < 0 ? X(-3.6) : X(4.4);
      g.fillStyle = BP.st3; g.fillRect(a, 0, b - a, TH);
      for (let y = 0; y < TH; y += 8) { g.fillStyle = BP.st2; g.fillRect(a, y, b - a, 1); g.fillRect(a + ((y / 8) & 1 ? 6 : 0), y, 1, 8); }
      g.fillStyle = BP.st5; g.fillRect(sd < 0 ? b - 2 : a, 0, 2, TH);
      const c = sd < 0 ? X(-7) : X(4.4), d = sd < 0 ? X(-4.4) : X(7);
      cobblesBand(g, c, d, rnd, th);
      for (let k = 0; k < 2; k++) lampPool(g, sd * 5.4, (k * 128 + (sd < 0 ? 32 : 96)) % TH, 3.6, P.lamp2, 0.55);
    }
  },
  // the harbour front: the sea to the left, a quay and a lit promenade to the right
  harbor(g, rnd, th) {
    roofs(g, 8, 40, rnd, th.roof);
    const wg = g.createLinearGradient(X(-40), 0, X(4), 0);
    wg.addColorStop(0, BP.wa0); wg.addColorStop(0.7, BP.wa1); wg.addColorStop(1, BP.wa2);
    g.fillStyle = wg; g.fillRect(X(-40), 0, 44 * TPU, TH);
    for (let i = 0; i < 260; i++) { const u = -40 + rnd() * 43, y = rnd() * TH; g.fillStyle = rnd() < 0.6 ? BP.wa2 : BP.wa3; g.fillRect(X(u), y, 8 + rnd() * 20, 1); }
    for (let y = 0; y < TH; y += 3) { const w = 8 + rnd() * 30; g.fillStyle = rnd() < 0.35 ? BP.moon2 : BP.wa3; g.fillRect(X(-14) - w / 2 + (rnd() - 0.5) * 30, y, w, 1); }
    // quay wall and bollards
    g.fillStyle = BP.st3; g.fillRect(X(4), 0, 0.8 * TPU, TH); g.fillStyle = BP.st5; g.fillRect(X(4), 0, 2, TH);
    for (let y = 8; y < TH; y += 64) { g.fillStyle = BP.ink; g.fillRect(X(4.3), y, 6, 6); }
    cobblesBand(g, X(4.8), X(11), rnd, th);
    for (let k = 0; k < 2; k++) lampPool(g, 5.4, (k * 128 + 64) % TH, 4.2, P.lamp2, 0.55);
  },
  // a broad paved square: rings of flagstones round a mosaic star (the clock tower's square)
  plaza(g, rnd, th) {
    roofs(g, -40, 40, rnd, th.roof);
    g.fillStyle = BP.st2; g.fillRect(X(-16), 0, 32 * TPU, TH);
    for (let y = 0; y < TH; y += 16) for (let x = X(-16); x < X(16); x += 16) { g.fillStyle = BP[(rnd() < 0.5) ? 'st3' : 'st2']; g.fillRect(x + 1, y + 1, 14, 14); }
    // a compass-rose mosaic every 256 rows (one per texture repeat)
    const cx = X(0), cy = 128;
    for (let r = 110; r > 0; r -= 14) { g.strokeStyle = BP[r % 28 ? 'st4' : 'tl2']; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = BP.gd1; H.star(g, cx, cy, 60, 'gd1', 8, 0.35); H.star(g, cx, cy, 40, 'tl3', 8, 0.4); H.star(g, cx, cy, 14, 'gd2', 8, 0.5);
    for (const u of [-12, 12]) for (const y of [40, 216]) lampPool(g, u, y, 4.4, P.lamp2, 0.5);
    for (const sd of [-1, 1]) { g.fillStyle = BP.st4; g.fillRect(sd < 0 ? X(-16) : X(16) - 3, 0, 3, TH); }
  },
  // a market street: coloured awnings' shadows, stall carpets, lantern light in colours
  market(g, rnd, th) {
    KINDS.street(g, rnd, th);
    const cols = ['tl2', 'scf0', 'hat1', 'gd1', 'tl3'];
    for (let y = 0; y < TH; y += 32) for (const sd of [-1, 1]) {
      g.fillStyle = BP[cols[(rnd() * cols.length) | 0]]; g.fillRect(sd < 0 ? X(-7) : X(5.3), y + 4, 1.6 * TPU, 22);
      g.fillStyle = 'rgba(255,240,200,0.25)'; for (let k = 0; k < 22; k += 4) g.fillRect(sd < 0 ? X(-7) : X(5.3), y + 4 + k, 1.6 * TPU, 1);
    }
    for (let i = 0; i < 4; i++) lampPool(g, (rnd() - 0.5) * 7, rnd() * TH, 3, [255, 110, 140], 0.35);
    for (let i = 0; i < 4; i++) lampPool(g, (rnd() - 0.5) * 7, rnd() * TH, 3, [120, 220, 255], 0.3);
  },
  // snow: a lane through snowy ground with cart tracks and footprints, cottage lights on the snow
  snow(g, rnd, th) {
    const sg = g.createLinearGradient(0, 0, TW, 0);
    sg.addColorStop(0, BP.sn0); sg.addColorStop(0.5, BP.sn1); sg.addColorStop(1, BP.sn0);
    g.fillStyle = sg; g.fillRect(0, 0, TW, TH);
    for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < 0.5 ? BP.sn2 : BP.sn0; g.fillRect(rnd() * TW, rnd() * TH, 2 + rnd() * 6, 1); }
    // drifts: soft mounds with a moonlit crest and a blue lee, wind ripples between them
    for (let i = 0; i < 70; i++) {
      const x = rnd() * TW, y = rnd() * TH, w = 30 + rnd() * 70, h = 8 + rnd() * 10;
      if (Math.abs(x - X(0)) < 4.8 * TPU) continue;
      g.fillStyle = BP.sn0; g.beginPath(); g.ellipse(x + 3, y + 3, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = BP.sn1; g.beginPath(); g.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = BP.sn2; g.beginPath(); g.ellipse(x - w * 0.1, y - h * 0.15, w * 0.34, h * 0.26, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = BP.sn3; g.fillRect(x - w * 0.3, y - h * 0.38, w * 0.4, 1);
    }
    for (let i = 0; i < 160; i++) { const x = rnd() * TW, y = rnd() * TH; if (Math.abs(x - X(0)) < 4.8 * TPU) continue; g.fillStyle = BP.sn0; for (let k = 0; k < 3; k++) g.fillRect(x + k * 2, y + k * 3, 10 + rnd() * 8, 1); }
    // dry grass through the snow, and a hare's tracks wandering across
    for (let i = 0; i < 60; i++) { const x = rnd() * TW, y = rnd() * TH; if (Math.abs(x - X(0)) < 4.8 * TPU) continue; g.fillStyle = rnd() < 0.5 ? BP.wd2 : BP.gr1; for (let k = 0; k < 4; k++) g.fillRect(x + k * 2, y - k % 2 * 2, 1, 3 + (k & 1)); }
    { let x = X(-9), y = 0; for (let k = 0; k < 40; k++) { x += (rnd() - 0.3) * 18; y += 7; g.fillStyle = BP.sn0; g.fillRect(x, y, 2, 3); g.fillRect(x + 4, y + 1, 2, 3); g.fillRect(x + 2, y - 4, 2, 2); } }
    // the lane, trodden blue-grey, two cart ruts
    g.fillStyle = BP.sn0; g.fillRect(X(-4), 0, 8 * TPU, TH);
    for (let i = 0; i < 300; i++) { g.fillStyle = rnd() < 0.6 ? BP.sn1 : BP.st3; g.fillRect(X(-4) + rnd() * 8 * TPU, rnd() * TH, 3, 1); }
    for (const u of [-1.6, 1.6]) { g.fillStyle = BP.st2; g.fillRect(X(u) - 3, 0, 6, TH); g.fillStyle = BP.sn1; g.fillRect(X(u) - 1, 0, 2, TH); }
    for (let y = 4; y < TH; y += 12) { g.fillStyle = BP.st3; g.fillRect(X(0.4) + ((y / 12) & 1 ? 6 : -6), y, 4, 3); }
    // banks of snow along the lane
    for (const sd of [-1, 1]) { g.fillStyle = BP.sn3; g.fillRect(sd < 0 ? X(-4.4) : X(4), 0, 0.4 * TPU, TH); }
    for (let k = 0; k < 2; k++) for (const sd of [-1, 1]) lampPool(g, sd * 7.5, (k * 128 + (sd < 0 ? 40 : 110)) % TH, 5, P.lamp2, 0.45);
  },
  // the castle: a causeway over the moat, banners' shadows, torchlight
  castle(g, rnd, th) {
    const wg = g.createLinearGradient(X(-40), 0, X(40), 0);
    wg.addColorStop(0, BP.wa0); wg.addColorStop(0.4, BP.wa1); wg.addColorStop(0.6, BP.wa1); wg.addColorStop(1, BP.wa0);
    g.fillStyle = wg; g.fillRect(0, 0, TW, TH);
    for (let i = 0; i < 260; i++) { g.fillStyle = rnd() < 0.6 ? BP.wa2 : BP.wa3; g.fillRect(rnd() * TW, rnd() * TH, 8 + rnd() * 18, 1); }
    for (let y = 0; y < TH; y += 3) { const w = 6 + rnd() * 24; g.fillStyle = rnd() < 0.3 ? BP.moon2 : BP.wa3; g.fillRect(X(-16) - w / 2 + (rnd() - 0.5) * 30, y, w, 1); }
    // the causeway
    g.fillStyle = BP.st1; g.fillRect(X(-6), 0, 12 * TPU, TH);
    for (let y = 0; y < TH; y += 12) for (let x = X(-6); x < X(6); x += 24) { g.fillStyle = BP[rnd() < 0.5 ? 'st2' : 'st3']; g.fillRect(x + ((y / 12) & 1 ? 12 : 0), y + 1, 22, 10); }
    g.fillStyle = BP.tl1; g.fillRect(X(-1.6), 0, 3.2 * TPU, TH); g.fillStyle = BP.gd1; g.fillRect(X(-1.7), 0, 2, TH); g.fillRect(X(1.6), 0, 2, TH);   // the red carpet
    for (const sd of [-1, 1]) { g.fillStyle = BP.st4; g.fillRect(sd < 0 ? X(-6.4) : X(6), 0, 0.4 * TPU, TH); for (let y = 0; y < TH; y += 32) { g.fillStyle = BP.st5; g.fillRect(sd < 0 ? X(-6.6) : X(6), y, 0.6 * TPU, 10); } }
    for (let k = 0; k < 2; k++) for (const sd of [-1, 1]) lampPool(g, sd * 5.4, (k * 128 + 64) % TH, 3.4, [255, 140, 60], 0.5);
  },
  // open snowy meadow with a hedge-lined path (between districts, the hills)
  meadow(g, rnd, th) {
    KINDS.snow(g, rnd, th);
    for (const sd of [-1, 1]) for (let y = 0; y < TH; y += 10) { g.fillStyle = BP[rnd() < 0.5 ? 'gr1' : 'gr2']; g.beginPath(); g.ellipse(X(sd * 6) + (rnd() - 0.5) * 6, y, 9, 6, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = BP.sn3; g.fillRect(X(sd * 6) - 6, y - 5, 10, 2); }
  },
};
function cobblesBand(g, a, b, rnd, th) {
  g.fillStyle = BP.st2; g.fillRect(a, 0, b - a, TH);
  for (let y = 0; y < TH; y += 7) for (let x = a + ((y / 7) & 1 ? 3 : 0); x < b; x += 7) { g.fillStyle = BP[rnd() < 0.5 ? 'st3' : 'st2']; g.fillRect(x, y, 6, 6); }
}

/* ---------------- the districts ---------------- */
// th: the colours of the place (roofs from above, cobbles, house walls), the sky, and the route as sections:
// [length, turn (total radians over it), rise (units over it), ground kind, what happens (see build)]
const STAGES = [
  { key: 'harbor', name: 'HARBOR LIGHTS', snow: 0, moon: [470, 70, 44], sky: ['sky0', 'sky1', 'sky2', 'sky3', 'glow1'],
    th: { roof: ['rf0', 'rf1', 'tl1', 'rf2'], cob: ['st2', 'st3', 'st1'], walls: ['wm2', 'wm3', 'st3', 'wm1', 'st4', 'tl2'], trim: 'cream' },
    pace: 0.92, deliveries: 6, skyline: 'harbor', extra: ['washing', 'crows', 'washing'],
    route: [[70, 0, 0, 'canal', 'start'], [180, 0.5, 0, 'canal', 'rings'], [150, -0.7, 0, 'street', 'deliver'], [160, 0, 0, 'harbor', 'harbor'],
      [180, 0.9, 0, 'harbor', 'deliver'], [140, -0.4, 0, 'street', 'lines'], [170, 0.6, 0, 'canal', 'bridges'], [160, -0.8, 0, 'street', 'deliver'],
      [150, 0, 0, 'harbor', 'rings'], [120, 0, 0, 'harbor', 'goal']] },
  { key: 'market', name: 'LANTERN MARKET', snow: 0, moon: [180, 80, 40], sky: ['sky0', 'sky1', 'sky3', 'sky4', 'glow2'],
    th: { roof: ['rf0', 'tl1', 'rf1', 'tl2'], cob: ['wm1', 'wm2', 'st2'], walls: ['wm3', 'wm4', 'tl3', 'scf0', 'wm2', 'gd1'], trim: 'cream' },
    pace: 0.85, deliveries: 7, skyline: 'market', extra: ['lanterns', 'balloon', 'washing'],
    route: [[70, 0, 0, 'market', 'start'], [170, -0.6, 0, 'market', 'lanterns'], [160, 0.8, 2, 'market', 'deliver'], [150, 0, -2, 'street', 'balloons'],
      [170, -1.0, 0, 'market', 'deliver'], [150, 0.7, 0, 'canal', 'bridges'], [170, 0, 0, 'market', 'lanterns'], [170, -0.6, 0, 'market', 'deliver'],
      [140, 0.4, 0, 'street', 'rings'], [120, 0, 0, 'market', 'goal']] },
  { key: 'clock', name: 'CLOCKWORK SQUARE', snow: 0, moon: [300, 60, 52], sky: ['sky0', 'sky1', 'sky2', 'sky4', 'glow1'],
    th: { roof: ['rf0', 'rf1', 'rf2', 'rf3'], cob: ['st1', 'st2', 'st3'], walls: ['st3', 'st4', 'wm2', 'st2', 'wm3', 'wd3'], trim: 'st6' },
    pace: 0.87, deliveries: 8, skyline: 'clock', extra: ['crows', 'washing', 'crows'],
    route: [[70, 0, 0, 'street', 'start'], [160, 1.0, 4, 'street', 'crows'], [160, -1.1, 4, 'street', 'deliver'], [150, 0, 0, 'plaza', 'bells'],
      [170, 0.9, -3, 'street', 'deliver'], [150, -0.9, -3, 'canal', 'bridges'], [160, 1.2, 0, 'street', 'crows'], [160, 0, 0, 'plaza', 'deliver'],
      [170, -0.8, 2, 'street', 'deliver'], [130, 0, 0, 'plaza', 'goal']] },
  { key: 'snow', name: 'SNOWY HILLS', snow: 1, moon: [520, 74, 46], sky: ['sky0', 'sky1', 'sky2', 'sky3', 'sky5'],
    th: { roof: ['sn1', 'sn2', 'sn1', 'sn3'], cob: ['sn1', 'sn2', 'sn0'], walls: ['wd2', 'wd3', 'wm2', 'st3', 'wd1', 'tl2'], trim: 'sn3' },
    pace: 0.85, deliveries: 7, skyline: 'snow', extra: ['pine', 'gust', 'crows', 'pine'],
    route: [[70, 0, 0, 'snow', 'start'], [180, 0.7, 8, 'meadow', 'gusts'], [170, -0.9, -6, 'snow', 'deliver'], [170, 0.5, 10, 'meadow', 'rings'],
      [180, -0.6, -12, 'snow', 'deliver'], [160, 1.0, 6, 'meadow', 'gusts'], [170, -0.8, -6, 'snow', 'deliver'], [160, 0.3, 4, 'meadow', 'pines'],
      [150, 0, -4, 'snow', 'deliver'], [120, 0, 0, 'snow', 'goal']] },
  { key: 'castle', name: 'MOONLIT CASTLE', snow: 0, moon: [330, 90, 64], sky: ['sky0', 'sky0', 'sky1', 'sky2', 'hat1'],
    th: { roof: ['rf0', 'rf1', 'rf2', 'st1'], cob: ['st1', 'st2', 'st3'], walls: ['st3', 'st4', 'st2', 'st5', 'wm2', 'st3'], trim: 'gd2' },
    pace: 0.83, deliveries: 8, skyline: 'castle', extra: ['firework', 'crows', 'firework'],
    route: [[70, 0, 0, 'street', 'start'], [170, -0.7, 2, 'street', 'deliver'], [160, 0.9, 0, 'castle', 'fireworks'], [170, 0, 3, 'castle', 'gates'],
      [170, -1.0, 0, 'street', 'deliver'], [160, 0.8, 4, 'castle', 'fireworks'], [170, -0.5, 0, 'castle', 'gates'], [160, 0.6, 3, 'street', 'deliver'],
      [160, 0, 2, 'castle', 'finale'], [140, 0, 0, 'castle', 'goal']] },
];
// the training glade (the tutorial): a short loop of lanes over a snowy meadow
const TRAIN = { key: 'train', name: 'PRACTICE MEADOW', snow: 0, moon: [400, 70, 50], sky: ['sky0', 'sky1', 'sky2', 'sky3', 'glow1'],
  th: { roof: ['rf0', 'rf1', 'tl1', 'rf2'], cob: ['st2', 'st3', 'st1'], walls: ['wm2', 'wm3', 'st3', 'wm1', 'st4', 'tl2'], trim: 'cream' },
  deliveries: 2, skyline: 'harbor', loop: true,
  // one lap of the practice meadow (the lessons go round it): rings, a house, washing lines, rings, a house, lines;
  // the turns add up to a full circle so the lap closes
  route: [[200, 0, 0, 'meadow', 'rings'], [150, 1.2, 0, 'street', 'deliver'], [200, 0, 0, 'street', 'lines'], [150, 1.2, 0, 'street', 'free'],
    [200, 0, 0, 'meadow', 'rings'], [150, 1.2, 0, 'street', 'deliver'], [200, 0, 0, 'street', 'lines'], [150, (Math.PI * 2 - 3.6), 0, 'street', 'free']] };

// what a ground kind allows across (the street between the house fronts)
const BOUND = { street: 4.6, canal: 5.2, harbor: 9, plaza: 13, market: 4.6, snow: 9, castle: 8, meadow: 10 };
const HOUSE_AT = { street: 7.4, canal: 7.4, harbor: 7.6, plaza: 17, market: 7.6, snow: 12, castle: 0, meadow: 0 };

/* ---------------- building a district ---------------- */
function build(si, train) {
  const st = train ? TRAIN : STAGES[si];
  const rnd = rndOf(1000 + si * 7919);
  const secs = st.route;
  let N = 0; for (const s of secs) N += s[0];
  const C = new Float32Array(N), HD = new Float32Array(N + 1), Y = new Float32Array(N + 1), KIND = new Array(N), SEC = new Int16Array(N), BW = new Float32Array(N);
  const OBJ = Array.from({ length: N }, () => null);
  const kinds = [];
  // turns and rises are eased in and out over each section
  let i0 = 0, hd = 0, y = 0;
  secs.forEach(([n, turn, rise, kind], k) => {
    if (!kinds.includes(kind)) kinds.push(kind);
    for (let j = 0; j < n; j++) {
      const t = j / n, e = Math.sin(t * Math.PI);   // ease
      const i = i0 + j;
      C[i] = turn / n * e * Math.PI / 2;
      HD[i] = hd; hd += C[i];
      Y[i] = y; y += rise / n * e * Math.PI / 2;
      KIND[i] = kind; SEC[i] = k; BW[i] = BOUND[kind];
    }
    i0 += n;
  });
  HD[N] = hd; Y[N] = y;
  // smooth the bound across a change of kind (no wall appears out of nowhere)
  for (let pass = 0; pass < 2; pass++) for (let i = 1; i < N; i++) { if (BW[i] > BW[i - 1] + 0.25) BW[i] = BW[i - 1] + 0.25; }
  for (let i = N - 2; i >= 0; i--) { if (BW[i] > BW[i + 1] + 0.25) BW[i] = BW[i + 1] + 0.25; }
  const tk = { si, st, N, C, HD, Y, KIND, SEC, BW, OBJ, kinds, rings: [], lines: [], tgts: [], haz: [], stars: [], cps: [], loop: !!st.loop, goal: N - 60 };
  const put = (i, o) => { if (i < 0 || i >= N) return; (OBJ[i] || (OBJ[i] = [])).push(o); return o; };
  tk.put = put;
  // ---- along every section: the houses, lamps, the second row behind ----
  for (let i = 0; i < N; i++) {
    const kind = KIND[i], ha = HOUSE_AT[kind];
    if (i % 8 === 4 && kind !== 'castle' && kind !== 'meadow') {
      const lu = kind === 'plaza' ? 12 : kind === 'snow' ? 7.5 : kind === 'harbor' ? 5.4 : kind === 'canal' ? 5.4 : 5.6;
      for (const sd of [-1, 1]) { if (kind === 'harbor' && sd < 0) continue; if (kind === 'snow' && ((i >> 3) & 1) === (sd > 0 ? 1 : 0)) continue; put(i, { k: 'lamp', x: sd * lu, y: 0, sd }); }
    }
    if (kind === 'castle' && i % 10 === 5) for (const sd of [-1, 1]) put(i, { k: 'torch', x: sd * 6.6, y: 0 });
  }
  // houses: one after another along each side, their widths from the sprites
  for (const sd of [-1, 1]) {
    let i = 2;
    while (i < N) {
      const kind = KIND[i], ha = HOUSE_AT[kind];
      if (!ha || (kind === 'harbor' && sd < 0)) { i += 3; continue; }
      if (kind === 'snow' || kind === 'meadow') {   // cottages and pines, scattered
        if (rnd() < 0.45) put(i, { k: 'pine', x: sd * (10 + rnd() * 14), y: 0, v: (rnd() * 3) | 0 });
        if (kind === 'snow' && rnd() < 0.28) put(i, { k: 'house', x: sd * (ha + rnd() * 3), y: 0, v: (rnd() * 8) | 0, sd });
        i += 4 + (rnd() * 6 | 0); continue;
      }
      const v = (rnd() * 12) | 0;
      put(i, { k: 'house', x: sd * (ha + rnd() * 0.6), y: 0, v, sd });
      if (rnd() < 0.8) put(i + 2, { k: 'house', x: sd * (ha + 7 + rnd() * 2), y: 0, v: (rnd() * 12) | 0, sd, back: 1 });
      i += 6;
    }
  }
  // ---- the small things by the way (outside the flying room, a generator of their own so the course stays as it was) ----
  { const r2 = rndOf(5000 + si * 31), out = (kind, sd, d) => sd * (BOUND[kind] + d);
    for (let i = 6; i < N - 4; i++) {
      const kind = KIND[i];
      if (kind === 'street' || kind === 'market' || kind === 'canal') {
        if (i % 7 === 3 && r2() < 0.55) { const sd = r2() < 0.5 ? -1 : 1, q = r2(); put(i, { k: q < 0.35 ? 'barrel' : q < 0.55 ? 'crates' : 'planter', v: q > 0.8 ? 1 : 0, x: out(kind, sd, 1.1 + r2() * 0.5), y: 0 }); }
      } else if (kind === 'plaza') {
        if (i % 12 === 0) for (const sd of [-1, 1]) put(i, { k: (i / 12) % 5 === 2 ? 'fountain' : (i / 12) & 1 ? 'bench' : 'planter', v: 1, x: out(kind, sd, 1.4), y: 0 });
      } else if (kind === 'harbor') {
        if (i % 9 === 4 && r2() < 0.7) put(i, { k: r2() < 0.5 ? 'barrel' : 'crates', x: out(kind, 1, 0.8 + r2() * 0.6), y: 0 });
        if (i % 14 === 7) put(i, { k: 'buoy', x: -(BOUND.harbor + 1.2 + r2() * 4), y: 0, ph: r2() * 6 });
        if (i % 37 === 11) put(i, { k: 'boat', x: -(BOUND.harbor + 4 + r2() * 6), y: 0, v: (r2() * 2) | 0 });
      } else if (kind === 'snow' || kind === 'meadow') {
        if (i % 6 === 0) for (const sd of [-1, 1]) put(i, { k: 'post', x: out(kind, sd, 0.7), y: 0 });
        if (i % 23 === 9 && r2() < 0.7) put(i, { k: r2() < 0.55 ? 'snowman' : 'woodpile', x: out(kind, r2() < 0.5 ? -1 : 1, 2 + r2() * 3), y: 0 });
      } else if (kind === 'castle') {
        if (i % 10 === 0) { const sd = (i / 10) & 1 ? 1 : -1; put(i, (i / 10) % 4 === 1 ? { k: 'statue', x: sd * 7.0, y: 0 } : { k: 'flagpole', v: (i / 10) % 3 === 0 ? 1 : 0, x: sd * 6.8, y: 0 }); }
        if (i % 5 === 2) put(i, { k: 'floatlamp', v: (r2() * 3) | 0, x: (r2() < 0.5 ? -1 : 1) * (BOUND.castle + 1 + r2() * 12), y: 0, ph: r2() * 6 });
      }
    }
  }
  // ---- the sections' events ----
  let at = 0;
  const dTotal = st.deliveries; let dDone = 0;
  const delSecs = secs.filter(s => s[4] === 'deliver').length;
  secs.forEach(([n, , , kind, ev], k) => {
    const a = at, b = at + n; at = b;
    const bw = BOUND[kind];
    const ring = (i, x, yy, gold, ln) => { const o = put(i, { k: 'ring', x, y: yy, id: tk.rings.length, gold: gold ? 1 : 0 }); tk.rings.push({ i, x, y: yy, gold: gold ? 1 : 0, ln: ln == null ? -1 : ln }); return o; };
    const tgt = (i, sd, hy, kind2) => {
      const x = sd * (HOUSE_AT[KIND[i]] || 7.4);
      // the house itself, lit up, and the place to throw to (its chimney or a balcony)
      const id = tk.tgts.length;
      put(i, { k: 'house', x, y: 0, v: 12 + (id % 4), sd, tgt: id });
      tk.tgts.push({ i, x: x - sd * 1.2, y: hy, sd, kind: kind2 || 'chimney' });
      // clear the ordinary houses right there
      for (let j = i - 3; j <= i + 3; j++) if (OBJ[j]) OBJ[j] = OBJ[j].filter(o => !(o.k === 'house' && !o.tgt && !o.back && Math.sign(o.x) === sd));
    };
    // a line of rings; its stretch is kept (tk.lines) so that nothing is put on the way from one ring to the next
    const line = (i0, n0, x0, x1, y0, y1, gap, gold) => { const ln = tk.lines.length; tk.lines.push({ i0, i1: i0 + (n0 - 1) * gap }); for (let j = 0; j < n0; j++) ring(i0 + j * gap, x0 + (x1 - x0) * j / Math.max(1, n0 - 1), y0 + (y1 - y0) * j / Math.max(1, n0 - 1), gold && j === n0 - 1, ln); };
    // extra obstacles between the rings and the houses (こあ 2026-12-15「障害物が少ない」): what the district has,
    // where the street allows it; never on a house (the targets clear 8 either side) nor on a ring line
    const H = {
      washing: i => { if (!/street|canal|market/.test(KIND[i])) return H.crows(i); const hh = 2.4 + rnd() * 2.2; put(i, { k: 'washing', x: 0, y: hh, w: bw + 2.4 }); tk.haz.push({ i, k: 'washing', y: hh, w: bw + 2.4 }); },
      lanterns: i => { const hh = 3.2 + rnd() * 1.6, gap = Math.round((rnd() * 2 - 1) * (bw - 1.6) * 2) / 2; put(i, { k: 'lanterns', x: 0, y: hh, w: bw + 2.4, gap }); tk.haz.push({ i, k: 'lanterns', y: hh, w: bw + 2.4, gap }); },
      crows: i => tk.haz.push({ i, k: 'crows', x: (rnd() * 2 - 1) * bw * 0.5, y: 2.2 + rnd() * 3.6, n: 4 + ((rnd() * 3) | 0) }),
      balloon: i => tk.haz.push({ i, k: 'balloon', x: (rnd() * 2 - 1) * bw * 0.6, y: 1 + rnd() * 4.4, v: (rnd() * 3) | 0 }),
      pine: i => { const x = (rnd() * 2 - 1) * Math.min(bw - 1, 7); put(i, { k: 'pine', x, y: 0, v: (rnd() * 3) | 0, big: 1 }); tk.haz.push({ i, k: 'pine', x }); },
      firework: i => tk.haz.push({ i, k: 'firework', x: (rnd() * 2 - 1) * Math.min(bw - 1, 5), y: 4 }),
      gust: i => tk.haz.push({ i, k: 'gust', dir: rnd() < 0.5 ? 1 : -1, len: 34 }),
    };
    // (こあ 2026-12-15「リングの進行方向に障害物を置くと理不尽」): they are offered often, and once every ring is placed
    // those that would stand on the way to or from a ring are taken away again (clearOfRings below)
    const near = i => tk.tgts.some(T0 => Math.abs(T0.i - i) < 9) || tk.rings.some(r => Math.abs(r.i - i) < 2);
    const extras = (spots) => { const kinds = st.extra || ['crows']; spots.forEach(i => { if (i < a + 8 || i > b - 8 || near(i)) return; const n0 = tk.haz.length, o0 = OBJ[i] ? OBJ[i].length : 0; H[kinds[(rnd() * kinds.length) | 0]](i); for (let q = n0; q < tk.haz.length; q++) { tk.haz[q].ex = 1; if (OBJ[i] && OBJ[i].length > o0) tk.haz[q].obj = OBJ[i][OBJ[i].length - 1]; } }); };
    const every = (i0, i1, d) => { const o = []; for (let i = i0; i <= i1; i += d) o.push(i); return o; };
    if (ev === 'start') { put(a + 30, { k: 'banner', x: 0, y: 0, txt: st.name }); return; }
    if (ev === 'goal') { put(a + 20, { k: 'gate', x: 0, y: 0 }); tk.goal = a + 20; return; }
    if (ev === 'free') return;
    // rings in most sections: a weaving line or a climbing arc
    const pat = (rnd() * 4) | 0;
    if (ev === 'rings' || ev === 'harbor') {
      line(a + 20, 6, -bw * 0.6, bw * 0.6, 2, 2, 7);
      line(a + 75, 5, bw * 0.5, -bw * 0.3, 1.2, 6.5, 8, true);
      if (ev === 'harbor') { put(a + 60, { k: 'boat', x: -7, y: 0 }); put(a + 120, { k: 'boat', x: -12, y: 0, v: 1 }); put(a + 140, { k: 'lighthouse', x: -22, y: 0 }); line(a + 125, 4, -3, -6, 3, 1.2, 7); }
      extras(every(a + 12, b - 12, 17));
      return;
    }
    if (ev === 'deliver') {
      const nT = Math.min(3, Math.max(1, Math.round((dTotal - dDone) / Math.max(1, delSecs - tk._dsec || 1))));
      tk._dsec = (tk._dsec || 0) + 1;
      const slots = nT === 1 ? [0.5] : nT === 2 ? [0.3, 0.72] : [0.22, 0.5, 0.78];
      slots.forEach((f, j) => {
        if (dDone >= dTotal) return;
        const i = a + Math.round(n * f), sd = (j + k) & 1 ? 1 : -1;
        if (KIND[i] === 'harbor' && sd < 0) return;
        tgt(i, sd, 5.2 + rnd() * 2, 'chimney'); dDone++;
        // a few rings leading to the right side and height
        line(i - 34, 3, 0, sd * bw * 0.55, 2.5, 4.4, 8);
      });
      extras(every(a + 12, b - 12, 19));
      return;
    }
    if (ev === 'lines') {   // washing lines across the street: over or under
      for (let j = 0; j < 4; j++) { const i = a + 25 + j * 30, hh = 2.6 + (j & 1) * 1.6; put(i, { k: 'washing', x: 0, y: hh, w: bw + 2.4 }); tk.haz.push({ i, k: 'washing', y: hh, w: bw + 2.4 }); ring(i, (j & 1 ? -1 : 1) * bw * 0.4, hh + (j & 1 ? -2.0 : 1.6)); }   // (under: far enough below that the ring's top is clear of the line)
      return;
    }
    if (ev === 'lanterns') {   // strings of paper lanterns, a gap to slip through
      for (let j = 0; j < 4; j++) { const i = a + 20 + j * 34, hh = 3.4 + (j % 2) * 1.2, gap = ((j * 37) % 5 - 2) * 1.2; put(i, { k: 'lanterns', x: 0, y: hh, w: bw + 2.4, gap }); tk.haz.push({ i, k: 'lanterns', y: hh, w: bw + 2.4, gap }); ring(i, gap, hh); }
      put(a + 150, { k: 'stall', x: -bw - 0.4, y: 0 }); put(a + 60, { k: 'stall', x: bw + 0.4, y: 0 });
      return;
    }
    if (ev === 'balloons') { for (let j = 0; j < 6; j++) { const i = a + 15 + j * 22; tk.haz.push({ i, k: 'balloon', x: ((j * 53) % 7 - 3) * 1.1, y: 1 + (j % 3) * 2.2, v: j % 3 }); } line(a + 30, 5, -2, 2, 6.5, 6.5, 20); return; }
    if (ev === 'bridges') {   // stone bridges over the canal: through the arch (low) or over the top
      for (let j = 0; j < 3; j++) { const i = a + 30 + j * 45; put(i, { k: 'bridge', x: 0, y: 0, w: bw + 1.6 }); tk.haz.push({ i, k: 'bridge', w: bw + 1.6 }); ring(i, 0, 1.4, j === 2); }
      return;
    }
    // the crows wheel overhead: the rings run low under them (crows low enough to touch the ring line were unfair)
    if (ev === 'crows') { for (let j = 0; j < 4; j++) { const i = a + 30 + j * 32; tk.haz.push({ i, k: 'crows', x: ((j * 29) % 5 - 2) * 1.4, y: 4.0 + (j % 2) * 2.0, n: 5 }); } line(a + 20, 6, bw * 0.5, -bw * 0.5, 1.5, 1.5, 22); return; }
    if (ev === 'bells') {   // the bell towers on the square, their bells swinging over the way
      put(a + 60, { k: 'tower', x: -10, y: 0 }); put(a + 110, { k: 'tower', x: 11, y: 0 });
      for (let j = 0; j < 3; j++) { const i = a + 40 + j * 38; tk.haz.push({ i, k: 'bell', x: (j - 1) * 3.4, y: 5.4 }); put(i, { k: 'belframe', x: (j - 1) * 3.4, y: 5.4 }); }
      line(a + 24, 5, -6, 6, 1.7, 1.7, 24, true);   // between the bells, not under them
      return;
    }
    if (ev === 'gusts') { for (let j = 0; j < 3; j++) tk.haz.push({ i: a + 30 + j * 50, k: 'gust', dir: j & 1 ? 1 : -1, len: 40 }); line(a + 20, 8, -4, 4, 2.5, 5, 18); return; }
    // a wood of tall pines; the ring line runs down the middle, so no pine stands on it
    if (ev === 'pines') { const px = j => { const x = ((j * 41) % 9 - 4) * 2.2; return Math.abs(x) < 2.6 ? (j & 1 ? 1 : -1) * 3.3 : x; }; for (let j = 0; j < 10; j++) { put(a + 10 + j * 14, { k: 'pine', x: px(j), y: 0, v: j % 3, big: 1 }); tk.haz.push({ i: a + 10 + j * 14, k: 'pine', x: px(j) }); } line(a + 15, 6, 0, 0, 7.2, 7.2, 20, true); return; }
    if (ev === 'fireworks') { for (let j = 0; j < 4; j++) tk.haz.push({ i: a + 30 + j * 32, k: 'firework', x: ((j * 3) % 5 - 2) * 2.4, y: 4 }); line(a + 20, 7, -5, 5, 2.2, 1.6, 20); return; }   // the rings run under the bursts
    if (ev === 'gates') { for (let j = 0; j < 3; j++) { const i = a + 30 + j * 46; put(i, { k: 'archgate', x: 0, y: 0, w: bw + 2 }); tk.haz.push({ i, k: 'archgate', w: bw + 2 }); ring(i, (j - 1) * 2, 2.6); } return; }
    if (ev === 'finale') {   // the princess's tower: one big delivery to its balcony
      put(a + 90, { k: 'keep', x: 9, y: 0 });
      const id = tk.tgts.length; tk.tgts.push({ i: a + 90, x: 6.6, y: 7.4, sd: 1, kind: 'balcony', big: 1 });
      line(a + 20, 6, -3, 4.5, 2, 7, 10, true);
      return;
    }
  });
  clearOfRings(tk);
  if (!tk.loop) {
    // ---- the checkpoints (こあ 2026-12-15「一定の区間でタイムエクステンドするレースゲー方式」): a gate at the start of the
    // 4th and the 7th section, and the goal; passing one adds the next stretch's time to the clock and fills the magic.
    // Nothing stands in the way at a gate.
    const starts = []; let s0 = 0; for (const sc of secs) { starts.push(s0); s0 += sc[0]; }
    const cpAt = (st.cps || [3, 6]).map(k => starts[k] + 4);
    const SPAN = ['washing', 'lanterns', 'bridge', 'archgate', 'belframe'];
    for (const c of cpAt) {
      tk.haz = tk.haz.filter(h => Math.abs(h.i - c) > 10);
      for (let j = c - 10; j <= c + 10; j++) if (OBJ[j]) OBJ[j] = OBJ[j].filter(o => !SPAN.includes(o.k) && !(o.k === 'pine' && o.big));
      put(c, { k: 'gate', x: 0, y: 0, cp: 1 });
    }
    tk.cps = cpAt.concat([tk.goal]);
    // ---- the magic stars: a little trail of three low over the way in each stretch of road between the events, where
    // nothing else is (MAGIC back: こあ 2026-12-15「MAGIC回復の手段が欲しい」); flying low for them is worth it
    const r3 = rndOf(9000 + si * 17);
    const free = i => !tk.haz.some(h => h.k !== 'gust' && Math.abs(h.i - i) < 8) && !tk.rings.some(r => Math.abs(r.i - i) < 5) && !tk.tgts.some(T0 => Math.abs(T0.i - i) < 7)
      && !tk.lines.some(l => i > l.i0 - 4 && i < l.i1 + 4) && !tk.cps.some(c => Math.abs(c - i) < 6);
    secs.forEach(([n, , , , ev], k) => {
      if (ev === 'start' || ev === 'goal' || ev === 'free') return;
      const a = starts[k], spots = [];
      for (let i = a + 12; i < a + n - 18; i++) if (free(i) && free(i + 3) && free(i + 6)) spots.push(i);
      if (!spots.length) return;
      const picks = [spots[(r3() * spots.length) | 0]];
      for (const i0 of picks) {
        const bw = Math.min(BW[i0], 6) - 1.4, x0 = (r3() * 2 - 1) * bw, dx = (r3() < 0.5 ? -1 : 1) * 0.6;
        for (let j = 0; j < 3; j++) { const i = i0 + j * 3, x = Math.max(-bw, Math.min(bw, x0 + dx * j)), id = tk.stars.length; tk.stars.push({ i, x, y: 1.1 }); put(i, { k: 'mstar', x, y: 1.1, id }); }
      }
    });
  }
  // the goal: past the gate the route runs on a little (the stage-clear flight)
  return tk;
}

// the ways a player takes for the rings: each line from 10 segments before its first ring to 12 after its last, a ring
// alone 8 before to 8 after; an extra obstacle that reaches into one (with half a unit to spare round the middle of
// the ring) is taken away (spec §3).
function ringWays(tk) {
  const ways = [], by = {};
  tk.rings.forEach(r => { if (r.ln < 0) ways.push([{ i: r.i - 8, x: r.x, y: r.y }, { i: r.i + 8, x: r.x, y: r.y }]); else (by[r.ln] = by[r.ln] || []).push(r); });
  for (const k in by) { const L = by[k], f = L[0], l = L[L.length - 1]; ways.push([{ i: f.i - 10, x: f.x, y: f.y }].concat(L.map(r => ({ i: r.i, x: r.x, y: r.y })), [{ i: l.i + 12, x: l.x, y: l.y }])); }
  return ways;
}
function wayAt(w, z) { for (let q = 0; q < w.length - 1; q++) { const A0 = w[q], B0 = w[q + 1]; if (z >= A0.i && z <= B0.i) { const u = B0.i > A0.i ? (z - A0.i) / (B0.i - A0.i) : 0; return { x: A0.x + (B0.x - A0.x) * u, y: A0.y + (B0.y - A0.y) * u }; } } return null; }
function blocks(h, p, dz) {
  const m = 0.6;
  switch (h.k) {
    case 'washing': return Math.abs(dz) < 0.6 && p.y > h.y - 1.15 - m && p.y < h.y + 0.3 + m;
    case 'lanterns': return Math.abs(dz) < 0.6 && p.y > h.y - 0.75 - m && p.y < h.y + 0.35 + m && Math.abs(p.x - h.gap) > 1.15 - m;
    case 'crows': return Math.abs(dz) < 2.4 && Math.abs(p.x - h.x) < 4.2 && Math.abs(p.y - h.y) < 2.3;
    case 'pine': return Math.abs(dz) < 0.8 && Math.abs(p.x - h.x) < 1.4 + m;
    case 'firework': return Math.abs(dz) < 0.8 && Math.hypot(p.x - h.x, p.y - 6) < 2.4 + m;
  }
  return false;
}
function clearOfRings(tk) {
  const ways = ringWays(tk);
  tk.haz = tk.haz.filter(h => {
    if (!h.ex) return true;
    for (const w of ways) { if (h.i < w[0].i - 3 || h.i > w[w.length - 1].i + 3) continue; for (let z = h.i - 2.5; z <= h.i + 2.5; z += 0.25) { const p = wayAt(w, z); if (p && blocks(h, p, z - h.i)) { if (h.obj) { const L = tk.OBJ[h.i]; if (L) tk.OBJ[h.i] = L.filter(o => o !== h.obj); } return false; } } }
    return true;
  });
  for (const h of tk.haz) { delete h.ex; delete h.obj; }
}

/* ---------------- ground textures for a district (made when it starts) ---------------- */
const TEXC = new Map();
function textures(tk) {
  const out = {};
  for (const kind of tk.kinds) {
    const key = tk.st.key + '|' + kind;
    if (!TEXC.has(key)) {
      const c = A.cv(TW, TH), g = c.getContext('2d');
      KINDS[kind](g, rndOf(77 + kind.length * 31 + tk.si * 5), tk.st.th);
      TEXC.set(key, texFrom(c, kind === 'snow' || kind === 'meadow' ? (r, g, b) => isSnow(r, g, b) || isWater(r, g, b) : isWater));
    }
    out[kind] = TEXC.get(key);
  }
  return out;
}
function dropTextures(keepKey) { for (const k of [...TEXC.keys()]) if (!k.startsWith(keepKey + '|')) TEXC.delete(k); }

window.BroomWorld = { STAGES, TRAIN, build, textures, dropTextures, TPU, TW, TH, TU, BOUND, HOUSE_AT };
})();
