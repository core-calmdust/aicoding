// The big top's canvas for BG3 (stage 4, theme 'circus'). The browser paints the tent as rays fanning from the top of
// the screen, fixed to the screen; on BG3 (2bpp, 415 slots, the far strip scrolling under a fixed sky) the fan broke
// into a seam and merged red blocks. Here it is drawn again for the machine (こあ 2026-12-17: not the same picture, a
// clean one within the limits): the tent's wall as upright stripes every 32 px (one strip of 640 px, no fixed sky, stage
// flag 128), the dark stripes left clear for the backdrop's line-by-line gradient, the red ones with a lit fold and a
// shadowed one and brighter where the ring's lights fall, a valance of scallops with a gold rope at the top, and a few
// lamp dots on the dark stripes.
const C15 = (r, g, b) => (Math.round(r * 31 / 255)) | (Math.round(g * 31 / 255) << 5) | (Math.round(b * 31 / 255) << 10);
function tent() {
  const W = 640, H = 240, data = Buffer.alloc(W * H * 4);
  const put = (x, y, c) => { if (x < 0 || x >= W || y < 0 || y >= H) return; const o = (y * W + x) * 4; data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255; };
  // the red stripe's three tones by height (8 px rows: one palette per band)
  const band = (y) => y < 40 ? 0 : y < 64 ? 1 : y < 136 ? 2 : 1;
  const RED = [
    { hi: [150, 22, 50], mid: [112, 14, 40], sh: [74, 10, 32] },
    { hi: [184, 28, 56], mid: [142, 20, 46], sh: [96, 12, 36] },
    { hi: [214, 40, 64], mid: [170, 26, 52], sh: [116, 14, 40] },
  ];
  const GOLD = [255, 210, 63], GOLD2 = [242, 155, 29], VAL = [200, 30, 58], VALD = [122, 15, 42];
  for (let y = 0; y < H; y++) {
    const P = RED[band(y)];
    for (let x = 0; x < W; x++) {
      const k = x & 31;
      if (k < 16) put(x, y, k === 0 || k === 1 ? P.hi : k >= 13 ? P.sh : P.mid);
    }
  }
  // the valance (lines 0-27 of the strip: the screen's top under the HUD): a gold rope, then a red scallop per stripe
  // pair, its rim gold
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < 12; y++) put(x, y, y < 2 ? VALD : VAL);
    put(x, 3, GOLD); put(x, 4, (x & 3) < 2 ? GOLD : GOLD2);
    const k = (x & 31) - 15.5, depth = Math.round(12 + Math.sqrt(Math.max(0, 16 * 16 - k * k)) * 0.75);
    for (let y = 12; y < depth; y++) put(x, y, y === depth - 1 ? GOLD2 : (y === depth - 2 ? GOLD : VAL));
  }
  // lamp dots on the dark stripes (a fixed scatter, every 32 px column its own)
  let r = 12345; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let c = 0; c < W / 32; c++) for (let i = 0; i < 2; i++) {
    const x = c * 32 + 18 + Math.floor(rnd() * 12), y = 40 + Math.floor(rnd() * 110);
    put(x, y, GOLD); if (rnd() < 0.5) { put(x + 1, y, GOLD2); }
  }
  // the backdrop through the dark stripes: deep plum at the top to a warmer dark at the stands
  const grad = [];
  for (let y = 0; y < 240; y++) { const t = Math.min(1, Math.max(0, (y - 20) / 160)); grad.push(C15(20 + 22 * t, 12 + 6 * t, 34 + 14 * t)); }
  return { img: { w: W, h: H, data }, grad };
}
module.exports = { tent };
