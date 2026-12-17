// The carousel of stage 2 (theme 'carousel'), drawn again for BG3. In the browser it turns behind the far strip with a
// haze of dithered light, horses in five colours, a shaded cone and a skirt of chasing bulbs; baked as it was into the
// full far strip (2bpp, the moon's halo taking 3 of the strip's palettes) its colours merged into blocks, the haze
// became noise and the horses broken white (こあ 2026-12-17「ボロく見えすぎる」). Here it is drawn for the machine, in
// the same place and size: every 8×8 cell in one of two 3-colour sets — A (red, cream, night) for the cone, its valance
// and the pennant, B (gold, cream, night) for the dark inside, the brass poles, the cream horses and the platform —
// the cone's wedges with dark seams, a scalloped valance, five horses at the front on gold poles, the mirrored centre
// column and a skirt of gold bulbs; no haze. The helter-skelter beside it is put on the same colours.
// redraw(full, far): full = the strip from extract.js (<th>-farfull, 640×240), far = <th>-far (the strip's own
// picture, in front). Returns a new image.
const RED = [206, 33, 66], GOLD = [236, 226, 206], NIGHT = [16, 16, 33], CREAM = GOLD;   // (GOLD: ivory since こあ 2026-12-17「黄色ベースでレールとかぶって見づらい」: the rails are gold)

function redraw(full, far) {
  const W = 640, H = 240, data = Buffer.from(full.data);
  // (the ride in front of the strip's own trees: one stood in front of its centre column and broke its panes)
  const put = (x, y, c) => { if (x < 0 || x >= W || y < 0 || y >= H) return; const o = (y * W + x) * 4; data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255; };
  const clr = (x, y) => { if (x < 0 || x >= W || y < 0 || y >= H) return; if (far.data[(y * W + x) * 4 + 3]) return; data.fill(0, (y * W + x) * 4, (y * W + x) * 4 + 4); };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, c); };
  // the old ride and its haze: cleared (x 40-320, above the ground at 160)
  for (let y = 40; y < 162; y++) for (let x = 40; x < 330; x++) clr(x, y);
  for (const dx of [-640, 0, 640]) ride(dx + 220);   // (220: between the moon's two halos as pack.js lays the sky in, x 13-107 and 333-427: a cell with both would take one palette)
  // the helter-skelter's colours onto the two sets
  const MAP = new Map([['216,210,184', GOLD], ['249,246,232', GOLD], ['255,179,199', GOLD], ['200,30,58', RED], ['122,15,42', RED],
    ['255,210,63', GOLD], ['242,155,29', GOLD], ['69,214,160', GOLD], ['43,35,80', NIGHT]]);
  for (let y = 0; y < H; y++) for (let x = 500; x < W; x++) { const o = (y * W + x) * 4; if (!data[o + 3] || far.data[o + 3]) continue; const c = MAP.get(data[o] + ',' + data[o + 1] + ',' + data[o + 2]); if (c) { data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; } }
  // (its haze of dots: off, as the carousel's)
  for (let y = 40; y < 162; y++) for (let x = 500; x < W; x++) { const o = (y * W + x) * 4; if (data[o + 3] && !far.data[o + 3] && (data[o] === 43 || (data[o] === 58 && data[o + 1] === 26))) data.fill(0, o, o + 4); }   // (and its glow's brown dots)
  // the bandstand (x 430-510): its dome one green (no bulbs, no edge shades), its inside one dark under the band — the
  // dome's bulbs, the lattice's dither and the edges' blends made a mosaic of BG3's palettes (こあ 2026-12-17「一色の方が」)
  const G = [11, 36, 24], P = [26, 16, 40], T = [143, 122, 82];
  const at = (x, y) => { const o = (y * W + x) * 4; return data[o + 3] ? data[o] + ',' + data[o + 1] + ',' + data[o + 2] : ''; };
  for (let y = 86; y < 159; y++) for (let x = 430; x < 510; x++) { const k = at(x, y);
    if (y === 120) { if (k && k !== T.join(",")) put(x, y, P); }
    else if (y < 120) { if (k && k !== T.join(",")) put(x, y, G); }
    else if (y >= 125 && y <= 148 && x >= 442 && x <= 503) { if (k !== T.join(',')) put(x, y, P); } }
  return { w: W, h: H, data };

  function ride(CX) {
    // (rows: the cone 72-95 and the valance 96-103 in A; the inside 104-151 and the platform 152-159 in B)
    // the pennant and the finial
    for (let y = 58; y < 74; y++) put(CX, y, CREAM);
    for (let j = 0; j < 7; j++) for (let i = 0; i <= Math.round(8 * (1 - Math.abs(j - 3) / 3.5)); i++) put(CX + 1 + i, 58 + j, j === 0 || i === 0 ? RED : RED);
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = i * i + j * j; if (d <= 9) put(CX + i, 75 + j, d >= 7 ? NIGHT : (i < 0 && j < 0 ? CREAM : (d < 3 ? CREAM : RED))); }
    // the cone: 12 wedges, red and cream, a dark seam between, a dark rim
    for (let y = 78; y < 96; y++) {
      const yy = y - 78, w = Math.round(6 + yy * 5.35);
      for (let s = -w; s <= w; s++) {
        const u = (s / w + 1) * 6, band = Math.floor(u), fr = u - band;
        let c = band & 1 ? RED : CREAM;
        if (fr < 0.06 && yy > 2) c = NIGHT;
        if (Math.abs(s) >= w - 1) c = NIGHT;
        put(CX + s, y, c);
      }
    }
    // the valance: a cream band, then 18 scallops (red and cream by turn) each with a bulb of the other colour
    for (let x = CX - 103; x <= CX + 103; x++) { put(x, 96, NIGHT); put(x, 97, CREAM); put(x, 98, CREAM); }
    for (let i = 0; i < 17; i++) {
      const vx = CX - 96 + i * 12, c = i & 1 ? RED : CREAM, b = i & 1 ? CREAM : RED;
      for (let j = 0; j <= 5; j++) for (let k = -6; k <= 5; k++) { const d = Math.sqrt((k + 0.5) ** 2 + (j * 1.3) ** 2); if (d <= 6) put(vx + k, 98 + j, d > 5.2 ? NIGHT : c); }
      put(vx, 100, b); put(vx - 1, 100, b);
    }
    // the inside: night, the poles, the column, the horses
    rect(CX - 96, 104, 193, 48, NIGHT);
    // the lights under the canopy: a row of gold bulbs along the inside of the valance
    for (let x = CX - 96; x <= CX + 96; x++) put(x, 104, RED);
    for (let x = CX - 90; x <= CX + 90; x += 6) if (Math.abs(x - CX) > 14) { put(x, 106, GOLD); put(x + 1, 106, GOLD); put(x, 107, GOLD); }
    // the centre column: brass edges, three mirror panes
    rect(CX - 11, 104, 22, 48, GOLD);
    rect(CX - 9, 104, 18, 48, NIGHT);
    for (let y = 108; y < 148; y += 11) { rect(CX - 6, y, 12, 8, GOLD); rect(CX - 5, y + 1, 10, 6, RED); rect(CX - 4, y + 2, 3, 2, GOLD); }
    // the horses at the front: a = 0, π/4 … (the five with sin ≥ 0), up and down by turn
    const P = [[-74, 0, 1], [-52, -4, 1], [0, 3, 1], [52, -3, -1], [74, 2, -1]];
    for (const [dx, dy, dir] of P) {
      const hx = CX + dx, hy = 128 + dy;
      if (dx) for (let y = 104; y < 152; y++) put(hx, y, GOLD);
      if (dx) horse(hx, hy, dir);
    }
    // the platform: a cream rim, a skirt of gold bulbs
    for (let x = CX - 92; x <= CX + 92; x++) { put(x, 152, GOLD); put(x, 153, RED); for (let y = 154; y < 160; y++) put(x, y, NIGHT); put(x, 159, RED); }
    for (let i = 0; i < 23; i++) { const bx = CX - 88 + i * 8; put(bx, 156, GOLD); put(bx + 1, 156, GOLD); put(bx, 157, GOLD); put(bx + 1, 157, GOLD); }
  }

  // a carousel horse, 22 × 15, its pole at hx (the body across it), facing dir: cream, a gold mane, tail and saddle
  function horse(hx, hy, dir) {
    const S = [
      '..............GGG.....',
      '.............GGCCC....',
      '............GGCCCCC...',
      '............GCCCNCCC..',
      '...........GGCCCC.CCC.',
      '..........GGCCC....CC.',
      'GG.......GGCCCC.......',
      '.GGCCCCCCGGCCCC.......',
      '..GCCCCCGGGGCCC.......',
      '..CCCCCCCCCCCCC.......',
      '..CCCCCCCCCCCC........',
      '.CC.CC....CC.CC.......',
      'CC...CC..CC...CC......',
      'C.....C..C.....C......',
      '..................... ',
    ];
    for (let j = 0; j < S.length; j++) for (let i = 0; i < 22; i++) {
      const ch = S[j][i], x = dir > 0 ? hx - 9 + i : hx + 9 - i, y = hy - 7 + j;
      if (ch === 'C') put(x, y, GOLD); else if (ch === 'G') put(x, y, RED); else if (ch === 'N') put(x, y, NIGHT);
    }
  }
}
module.exports = { redraw, PAL: [NIGHT, GOLD, RED] };   // (BG3: one fixed palette, pack.js)
