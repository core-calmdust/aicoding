/* GHOST TRAIN — the set pieces a ride passes (claude/bitbox-ghost-spec.md §14.1).
   こあ 2026-12-16「ステージの背景の書き込み・作り込みをもっと強めて…先に進む楽しみ（ツェッペリンで導入した考え）…建物はメタスラ的な
   潰れた感じを大いに導入」: every stage from 7 on passes three big pieces of the closed park, one early, one mid-way, one late,
   each a ruin in the Metal Slug way (sagging, split, caved in, propped, spilling rubble), drawn in the stage's own colours and
   darker than anything that moves. A piece stands square in the middle of the view when the cart is at `at` (a share of the
   run to the station, or to the boss) and crosses at p × the scroll (the far ones crawl, the near ones sweep by). The still parts are baked
   once; lamps, sparks, a swinging cabin and the like are drawn live on top (and what is seen through a hole, under it). A piece with `stay` stops at that screen x and
   stays (behind a boss, or by the station).
   Window.GhostScenery(H) is called by game.js with its drawing helpers; it returns draw(game, g, theme, layer). */
(function () {
'use strict';
window.GhostScenery = function (H) {
const { R, fill, disc, line, dither, poly, opoly, glow, haze, hsh, canvas, PAL } = H;
const SW = 320;

/* ---------------- the ruin vocabulary ---------------- */
// a brick wall: courses of bricks in b with mortar m, some bricks picked out (hi) or missing (gone shows the dark behind)
function bricks(g, x, y, w, h, b, m, hi, seed, gone) {
  R(g, x, y, w, h, b);
  for (let yy = 0; yy < h; yy += 4) {
    R(g, x, y + yy, w, 1, m);
    for (let xx = ((yy >> 2) & 1) * 4; xx < w; xx += 8) {
      R(g, x + xx, y + yy, 1, Math.min(4, h - yy), m);
      const k = hsh(xx + seed, yy + seed * 3);
      if (k < 0.1 && hi) R(g, x + xx + 1, y + yy + 1, Math.min(7, w - xx - 1), Math.min(3, h - yy - 1), hi);
      else if (k > 0.94 && gone) R(g, x + xx + 1, y + yy + 1, Math.min(7, w - xx - 1), Math.min(3, h - yy - 1), gone);
    }
  }
}
// planks: a run of boards (vertical when v) in c with seams and a few nail heads
function boards(g, x, y, w, h, c, seam, v, seed) {
  R(g, x, y, w, h, c);
  if (v) for (let xx = 0; xx < w; xx += 5) { R(g, x + xx, y, 1, h, seam); if (hsh(xx, seed) < 0.5) R(g, x + xx + 2, y + 2 + Math.floor(hsh(seed, xx) * (h - 4)), 1, 1, seam); }
  else for (let yy = 0; yy < h; yy += 4) { R(g, x, y + yy, w, 1, seam); if (hsh(yy, seed) < 0.5) R(g, x + 1 + Math.floor(hsh(seed, yy) * (w - 3)), y + yy + 2, 1, 1, seam); }
}
// a thick tilted beam from (x0, y0) to (x1, y1), w pixels across, with a lit top edge and a splintered end
function beam(g, x0, y0, x1, y1, w, c, lit, dark) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
  for (let i = 0; i <= n; i++) { const t = i / n, x = Math.round(x0 + (x1 - x0) * t), y = Math.round(y0 + (y1 - y0) * t); R(g, x, y, 1, w, c); R(g, x, y, 1, 1, lit); R(g, x, y + w - 1, 1, 1, dark); }
  for (let k = 0; k < w; k++) R(g, x1 + ((k * 7) % 3) - 1, y1 + k, 1, 1, dark);
}
// a heap of rubble along the bottom: chunks of cols in a mound centred on cx, wide w, high h
function rubble(g, cx, by, w, h, cols, seed) {
  for (let i = 0; i < w * h / 6; i++) {
    const u = hsh(i, seed) * 2 - 1, x = cx + u * w / 2, top = by - h * (1 - u * u) * (0.55 + 0.45 * hsh(seed, i));
    const y = top + hsh(i + 9, seed) * (by - top), s = 2 + Math.floor(hsh(i, seed + 1) * 4), c = cols[Math.floor(hsh(seed + 2, i) * cols.length)];
    R(g, x - s / 2, y - s / 2, s, Math.max(1, s - 1), c); R(g, x - s / 2, y - s / 2, s, 1, cols[0]);
  }
}
// a crack wandering down from (x, y), n pixels long
function crack(g, x, y, n, c, seed) { for (let i = 0; i < n; i++) { R(g, x, y, 1, 1, c); y++; const k = hsh(seed, i); x += k < 0.35 ? 1 : k > 0.7 ? -1 : 0; if (i % 6 === 4) R(g, x + (k < 0.5 ? 1 : -1), y, 1, 1, c); } }
// a jagged break: clears the area above a ragged line from (x0, y0) to (x1, y1) (the wall has been torn off there)
function tear(g, x0, y0, x1, y1, amp, seed) {
  g.save(); g.globalCompositeOperation = 'destination-out';
  for (let x = x0; x <= x1; x++) { const t = (x - x0) / Math.max(1, x1 - x0), y = y0 + (y1 - y0) * t + (hsh(x, seed) - 0.5) * amp * 2 + Math.sin(x * 0.7 + seed) * amp * 0.5; g.fillRect(x, 0, 1, Math.max(0, Math.round(y))); }
  g.restore();
}
// a window: arched or square, 'lit' (warm glass, one pane out), 'dark', 'board' (planked over) or 'smash' (shards round a hole)
function win(g, x, y, w, h, kind, fr, seed, arch) {
  R(g, x - 1, y - 1, w + 2, h + 2, '1'); R(g, x, y, w, h, fr);
  if (arch) { fill(g, '1'); g.beginPath(); g.arc(x + w / 2, y, w / 2 + 1, Math.PI, 0); g.fill(); fill(g, fr); g.beginPath(); g.arc(x + w / 2, y, w / 2, Math.PI, 0); g.fill(); }
  const ix = x + 1, iy = y + 1, iw = w - 2, ih = h - 2;
  const glass = kind === 'lit' ? 'n' : '1';
  R(g, ix, iy, iw, ih, glass);
  if (arch) { fill(g, glass); g.beginPath(); g.arc(x + w / 2, y + 1, w / 2 - 1, Math.PI, 0); g.fill(); }
  if (kind === 'lit') { R(g, ix, iy + ih - 2, iw, 2, 'o'); R(g, ix + 1, iy + 1, 1, ih - 3, 'l'); R(g, ix + Math.floor(iw / 2), iy, 1, ih, fr); R(g, ix, iy + Math.floor(ih / 2), iw, 1, fr); R(g, ix + iw - 3, iy + 1, 2, 3, '1'); }
  else if (kind === 'board') { for (let k = 0; k < 3; k++) { const yy = iy + 1 + k * Math.floor(ih / 3); for (let xx = -1; xx <= iw; xx++) R(g, ix + xx, yy + Math.round((xx - iw / 2) * (k === 1 ? -0.2 : 0.15)), 1, 3, xx % 5 ? 'e' : 'f'); } }
  else if (kind === 'smash') { for (let k = 0; k < iw + ih; k++) { const sx = ix + Math.floor(hsh(k, seed) * iw), sy = iy + Math.floor(hsh(seed, k) * ih); if (Math.abs(sx - x - w / 2) + Math.abs(sy - y - h / 2) > Math.min(w, h) * 0.35) R(g, sx, sy, 1, 2, '3'); } }
  else { R(g, ix + Math.floor(iw / 2), iy, 1, ih, fr); }
}
// distance: lays the far colour over everything already drawn in the piece (keeps its shape), stronger at the bottom
function air(g, w, h, c, a0, a1) {
  g.save(); g.globalCompositeOperation = 'source-atop';
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(' + BB.RGB[c] + ',' + a0 + ')'); gr.addColorStop(1, 'rgba(' + BB.RGB[c] + ',' + a1 + ')');
  g.fillStyle = gr; g.fillRect(0, 0, w, h); g.restore();
}
// a gear outline (teeth n, radius r) at (x, y), turned by a
function gear(g, x, y, r, n, a, c, hub, rim) {
  fill(g, c);
  for (let i = 0; i < n; i++) { const t = a + i * Math.PI * 2 / n; for (let k = -1; k <= 1; k++) { const tt = t + k * 0.05; g.fillRect(Math.round(x + Math.cos(tt) * (r + 2)) - 1, Math.round(y + Math.sin(tt) * (r + 2)) - 1, 3, 3); } }
  disc(g, x, y, r, c); disc(g, x, y, r - 3, rim || '1');
  for (let i = 0; i < 4; i++) { const t = a + i * Math.PI / 2; line(g, x, y, x + Math.cos(t) * (r - 3), y + Math.sin(t) * (r - 3), c, 2); }
  disc(g, x, y, 3, hub || c); R(g, x, y, 1, 1, '1');
}

/* ---------------- the pieces, by theme ----------------
   each: at (share of the stage's run: of the station, or of the boss for a boss stage), p (parallax), w × h, dy (bottom of
   the piece on screen when the camera is at the top), bake(g) once, live(g, x, y, f) each frame (x, y = its top-left) */
const PIECES = {
  /* 7 CLOCKWORK HALL: the hall's own clockwork, wrecked. A giant regulator whose case has split and spilled its gears; a
     workshop mezzanine that has given way, its floor hanging down at a slant; the master mainspring burst out of its drum. */
  clock: { layer: 'mid', items: [
    { at: 0.2, p: 0.42, w: 120, h: 176, dy: 214, bake(g) {
      // the hall's great regulator: a walnut case on a moulded plinth, the trunk door glazed so the pendulum shows, a hood
      // with brass columns round a silvered dial, a broken-arch pediment with two finials. Old and dusty, all of a piece.
      R(g, 18, 150, 84, 24, '1'); R(g, 19, 151, 82, 22, 'e'); R(g, 19, 151, 82, 2, 'd'); R(g, 16, 172, 88, 4, '1');
      R(g, 26, 156, 68, 12, '1'); R(g, 27, 157, 66, 10, 'f'); R(g, 27, 157, 66, 1, 'e');
      R(g, 28, 68, 64, 84, '1'); R(g, 29, 69, 62, 82, 'e'); R(g, 29, 69, 6, 82, 'd'); R(g, 86, 69, 5, 82, 'f');
      R(g, 26, 66, 68, 4, '1'); R(g, 27, 66, 66, 2, 'd');
      R(g, 40, 80, 40, 66, '1'); R(g, 41, 81, 38, 64, 'F'); R(g, 43, 83, 34, 60, '1');      // the trunk door: brass frame, dark glass
      for (let k = 0; k < 14; k++) R(g, 46 + Math.round(k * 0.3), 86 + k * 2, 1, 1, '3');
      R(g, 72, 140, 2, 3, 'F'); disc(g, 60, 108, 3, 'F'); disc(g, 60, 108, 1, 'n');        // the keyhole, the beat plate
      // the hood: walnut round the dial, brass columns, spandrels, the dial
      R(g, 22, 20, 76, 48, '1'); R(g, 23, 21, 74, 46, 'e'); R(g, 23, 21, 74, 2, 'd');
      for (const cx of [25, 89]) { R(g, cx, 22, 6, 44, '1'); R(g, cx + 1, 22, 4, 44, 'F'); R(g, cx + 1, 22, 1, 44, 'm'); R(g, cx, 21, 6, 2, 'n'); R(g, cx, 64, 6, 2, 'n'); }
      R(g, 34, 24, 52, 40, '1'); R(g, 35, 25, 50, 38, 'F');
      for (const [sx, sy] of [[37, 27], [77, 27], [37, 55], [77, 55]]) { disc(g, sx + 3, sy + 3, 3, 'n'); R(g, sx + 2, sy + 2, 1, 1, 'm'); }
      H.clockFace(g, 60, 44, 19, [10, 8], { bez: 0.84, sec: 40 });   // (smooth: こあ 2026-12-16「時計を綺麗に」)
      // the pediment: two scrolls, a plinth between with the finial, cornice under
      R(g, 18, 16, 84, 6, '1'); R(g, 19, 17, 82, 3, 'd'); R(g, 19, 20, 82, 1, 'f');
      for (const sg of [-1, 1]) { poly(g, [[60 + sg * 42, 17], [60 + sg * 42, 9], [60 + sg * 30, 3], [60 + sg * 12, 8], [60 + sg * 10, 17]], '1'); poly(g, [[60 + sg * 40, 16], [60 + sg * 40, 10], [60 + sg * 30, 5], [60 + sg * 14, 9], [60 + sg * 12, 16]], sg < 0 ? 'd' : 'e'); disc(g, 60 + sg * 17, 9, 3, '1'); disc(g, 60 + sg * 17, 9, 2, sg < 0 ? 'd' : 'e'); }
      R(g, 55, 6, 10, 11, '1'); R(g, 56, 7, 8, 9, 'e'); disc(g, 60, 3, 3, '1'); disc(g, 60, 3, 2, 'n'); R(g, 59, 2, 1, 1, 'm');
      for (const fx of [18, 99]) { R(g, fx, 9, 4, 8, '1'); R(g, fx + 1, 10, 2, 6, 'n'); disc(g, fx + 2, 7, 2, 'n'); }
      // dust on the ledges, a can of oil and a rag left on the plinth
      for (const [yy, x0, w0] of [[66, 28, 64], [150, 19, 82], [20, 19, 82]]) for (let x = x0; x < x0 + w0; x += 3) if (hsh(x, yy) < 0.5) R(g, x, yy, 2, 1, '9');
      R(g, 84, 140, 8, 10, '1'); R(g, 85, 141, 6, 9, 'q'); R(g, 87, 137, 2, 4, '1'); R(g, 22, 146, 12, 4, '9');
      air(g, 120, 176, '1', 0.3, 0.46);
    }, live(g, x, y, f) {
      // the pendulum swings behind the glass, slow; its bob winks as it passes the light
      const a = Math.sin(f / 50) * 0.16, px = x + 60, py = y + 84, L = 46;
      line(g, px, py, px + Math.sin(a) * L, py + Math.cos(a) * L, 'F');
      const bx = Math.round(px + Math.sin(a) * (L + 4)), by = Math.round(py + Math.cos(a) * (L + 4));
      disc(g, bx, by, 5, 'f'); disc(g, bx, by, 4, 'F'); disc(g, bx - 1, by - 1, 2, 'n');
    } },
    { at: 0.5, p: 0.42, w: 220, h: 150, dy: 214, bake(g) {
      // the workshop: a plastered bay between timber posts, a gallery on them with a turned rail and a stair up; upstairs the
      // bench under its lamp and a wall of cuckoo clocks; below, a cabinet of little drawers, crates of parts, a stool.
      // (only the loft has a back wall: below the gallery it stands open to the hall, so it reads as a structure, not a box)
      poly(g, [[-2, 8], [110, -2 + 2], [222, 8]], '1'); poly(g, [[2, 7], [110, 1], [218, 7]], 'e'); line(g, 4, 7, 110, 1.5, 'd');   // a low gable over the loft
      R(g, 0, 10, 220, 42, 'f'); for (let k = 0; k < 24; k++) R(g, hsh(k, 3) * 216, 12 + hsh(3, k) * 36, 3, 1, 'e'); for (let x = 0; x < 220; x += 22) R(g, x, 10, 1, 42, '1');
      R(g, 0, 6, 220, 5, '1'); R(g, 0, 7, 220, 3, 'e'); R(g, 0, 7, 220, 1, 'd');               // the ceiling beam
      for (const [cx, cy, c] of [[124, 20, 0], [148, 30, 1], [174, 18, 2], [200, 26, 0], [22, 22, 1], [54, 16, 2]]) {
        poly(g, [[cx - 9, cy], [cx, cy - 8], [cx + 9, cy]], '1'); poly(g, [[cx - 7, cy - 1], [cx, cy - 6], [cx + 7, cy - 1]], 'd'); R(g, cx - 7, cy, 14, 12, '1'); R(g, cx - 6, cy, 12, 11, 'e');
        disc(g, cx, cy + 5, 3, 'E'); R(g, cx, cy + 3, 1, 2, '1'); R(g, cx - 3, cy + 12, 1, 7 + c * 3, '9'); R(g, cx + 2, cy + 12, 1, 12 - c * 2, '9');
        R(g, cx - 4, cy + 18 + c * 3, 3, 4, 'F'); R(g, cx + 1, cy + 23 - c * 2, 3, 4, 'F'); }
      R(g, 76, 34, 40, 2, '1'); for (let k = 0; k < 6; k++) R(g, 78 + k * 6, 27 + (k % 2), 4, 7 - (k % 2), k % 3 ? 'z' : 'F');
      // the gallery floor on its posts, the rail, the bench behind it
      R(g, 0, 52, 220, 8, '1'); R(g, 0, 53, 220, 6, 'e'); R(g, 0, 53, 220, 1, 'd'); for (let x = 4; x < 220; x += 12) R(g, x, 60, 4, 3, '1');
      for (const x of [4, 108, 210]) { R(g, x, 60, 7, 90, '1'); R(g, x + 1, 60, 5, 90, 'e'); R(g, x + 1, 60, 1, 90, 'd'); R(g, x - 1, 60, 9, 3, '1'); }
      R(g, 140, 40, 60, 3, '1'); R(g, 141, 40, 58, 1, 'd'); R(g, 150, 35, 8, 5, '9'); R(g, 166, 36, 14, 4, 'F'); disc(g, 190, 37, 3, 'n');
      R(g, 0, 28, 220, 3, '1'); R(g, 0, 29, 220, 1, 'd'); R(g, 0, 49, 220, 3, '1');
      for (let x = 10; x < 216; x += 6) { R(g, x, 31, 2, 18, '1'); R(g, x, 33, 1, 3, 'd'); R(g, x - 1, 38, 3, 4, '1'); R(g, x, 39, 1, 2, 'd'); }
      // the stair up the left to the gallery
      line(g, 42, 150, 126, 58, '1', 4); line(g, 43, 150, 127, 58, 'e', 2);
      for (let k = 0; k < 10; k++) { const sx = 48 + k * 8, sy = 140 - k * 9; R(g, sx, sy, 11, 3, '1'); R(g, sx + 1, sy, 9, 1, 'd'); }
      line(g, 40, 118, 124, 26, 'd', 2); for (let k = 0; k < 10; k++) R(g, 46 + k * 8, 116 - k * 9 + 2, 1, 20, '1');
      // below: a cabinet of drawers, crates of parts, a stool
      R(g, 14, 88, 34, 58, '1'); R(g, 15, 89, 32, 56, 'e');
      for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) { R(g, 16 + c * 8, 91 + r * 8, 7, 7, '1'); R(g, 17 + c * 8, 92 + r * 8, 5, 5, 'd'); R(g, 19 + c * 8, 94 + r * 8, 1, 1, 'n'); }
      for (const [cx, cy, cw, ch] of [[150, 122, 26, 24], [178, 130, 20, 16]]) { R(g, cx, cy, cw, ch, '1'); boards(g, cx + 1, cy + 1, cw - 2, ch - 2, 'e', 'f', false, cx); R(g, cx + 1, cy + 1, cw - 2, 1, 'd'); }
      for (let k = 0; k < 5; k++) gear(g, 156 + k * 4, 119 - (k & 1), 2, 6, k * 0.3, 'F', 'n');
      R(g, 116, 126, 16, 3, '1'); R(g, 117, 126, 14, 1, 'd'); R(g, 118, 129, 2, 17, '1'); R(g, 128, 129, 2, 17, '1');
      air(g, 220, 150, '1', 0.3, 0.48);
    }, live(g, x, y, f) {
      // the bench lamp, swinging a little on its flex, lit
      const a = Math.sin(f / 40) * 0.12, lx = x + 172 + Math.sin(a) * 16, ly = y + 30 + Math.cos(a) * 16;
      line(g, x + 172, y + 11, lx, ly - 3, '1'); poly(g, [[lx - 4, ly], [lx, ly - 4], [lx + 4, ly]], '9');
      glow(g, lx, ly + 2, 22, 'n', 0.32); glow(g, lx, ly + 1, 6, 'l', 0.6);
    } },
    { at: 0.8, p: 0.42, w: 200, h: 170, dy: 214, bake(g) {
      // the spring room: under an iron girder with a chain hoist, the master barrel (a riveted drum, its hatch open on the
      // coiled mainspring) on its cradle, a train of great wheels behind it, a belt up to the line shaft, a tall arched window.
      // an iron frame standing in the hall (no wall behind it): two riveted columns with knee braces under the girder
      for (const cx of [2, 186]) { R(g, cx, 22, 12, 140, '1'); R(g, cx + 1, 22, 10, 140, '9'); R(g, cx + 1, 22, 2, 140, '8'); R(g, cx + 9, 22, 2, 140, '1'); for (let y = 30; y < 160; y += 10) { R(g, cx + 4, y, 1, 1, '1'); R(g, cx + 7, y, 1, 1, '1'); } }
      line(g, 14, 40, 34, 24, '1', 3); line(g, 14, 40, 34, 24, '9'); line(g, 186, 40, 166, 24, '1', 3); line(g, 186, 40, 166, 24, '9');
      R(g, 0, 8, 200, 16, '1'); R(g, 0, 9, 200, 14, '9'); R(g, 0, 9, 200, 2, '8'); for (let x = 4; x < 200; x += 8) { R(g, x, 12, 1, 1, '1'); R(g, x, 19, 1, 1, '1'); } R(g, 0, 22, 200, 2, '1');
      gear(g, 150, 128, 26, 30, 0.1, 'F', 'n'); gear(g, 114, 70, 18, 22, 0.35, 'F', 'n'); gear(g, 126, 92, 8, 10, 0.2, '9', '8');
      R(g, 100, 68, 60, 4, '1'); R(g, 100, 69, 60, 2, '9'); R(g, 146, 126, 54, 4, '1'); R(g, 146, 127, 54, 2, '9');
      disc(g, 30, 34, 9, '1'); disc(g, 30, 34, 8, '9'); disc(g, 30, 34, 3, '8'); line(g, 22, 36, 32, 100, 'f', 2); line(g, 38, 36, 48, 100, 'e', 2);
      { // the master barrel, drawn smooth (AA): a riveted iron drum lit from the upper left, its hatch open on the coiled
        // mainspring (a brass spiral catching the light), the arbor at the middle
        const X = 66, Y = 108, TAU = Math.PI * 2, C = n => H.PAL[n], rg = (a, b) => 'rgba(' + BB.RGB[a] + ',' + b + ')'; g.save(); g.imageSmoothingEnabled = true;
        g.fillStyle = C('0'); g.beginPath(); g.arc(X, Y, 47, 0, TAU); g.fill();
        let gr = g.createRadialGradient(X - 16, Y - 18, 4, X, Y, 46); gr.addColorStop(0, C('E')); gr.addColorStop(0.35, C('8')); gr.addColorStop(0.8, C('9')); gr.addColorStop(1, C('1'));
        g.fillStyle = gr; g.beginPath(); g.arc(X, Y, 45.5, 0, TAU); g.fill();
        g.strokeStyle = C('1'); g.lineWidth = 1.2; for (const r0 of [40, 31]) { g.beginPath(); g.arc(X, Y, r0, 0, TAU); g.stroke(); }
        for (let i = 0; i < 28; i++) { const t = i / 28 * TAU, rx = X + Math.cos(t) * 43, ry = Y + Math.sin(t) * 43, lit = Math.cos(t + 2.3) > 0; g.fillStyle = C('1'); g.beginPath(); g.arc(rx + 0.4, ry + 0.4, 1.3, 0, TAU); g.fill(); g.fillStyle = lit ? C('D') : C('8'); g.beginPath(); g.arc(rx - 0.2, ry - 0.2, 0.9, 0, TAU); g.fill(); }
        gr = g.createRadialGradient(X, Y, 2, X, Y, 23); gr.addColorStop(0, C('1')); gr.addColorStop(1, C('0')); g.fillStyle = C('1'); g.beginPath(); g.arc(X, Y, 23.5, 0, TAU); g.fill(); g.fillStyle = gr; g.beginPath(); g.arc(X, Y, 22, 0, TAU); g.fill();
        g.lineCap = 'round'; for (const [c, w, dx] of [['e', 2.2, 0.6], ['n', 1.3, 0], ['l', 0.5, -0.4]]) { g.strokeStyle = C(c); g.lineWidth = w; g.beginPath(); for (let t = 0; t < 34; t += 0.08) { const r = 4 + t * 0.52; if (r > 20.5) break; g.lineTo(X + dx + Math.cos(t) * r, Y + dx + Math.sin(t) * r); } g.stroke(); }
        g.fillStyle = rg('l', 0.25); g.beginPath(); g.arc(X - 4, Y - 6, 12, 0, TAU); g.fill();
        gr = g.createRadialGradient(X - 1, Y - 1, 0.5, X, Y, 5); gr.addColorStop(0, C('D')); gr.addColorStop(1, C('9')); g.fillStyle = C('1'); g.beginPath(); g.arc(X, Y, 5, 0, TAU); g.fill(); g.fillStyle = gr; g.beginPath(); g.arc(X, Y, 4, 0, TAU); g.fill();
        g.restore(); }
      poly(g, [[88, 92], [102, 84], [106, 88], [92, 98]], '1'); poly(g, [[90, 92], [102, 86], [104, 88], [92, 96]], '8');
      R(g, 18, 148, 96, 14, '1'); R(g, 19, 149, 94, 12, '9'); R(g, 19, 149, 94, 1, '8');
      R(g, 0, 160, 200, 10, '1'); for (let x = 0; x < 200; x += 16) { R(g, x + 1, 161, 14, 9, 'f'); R(g, x + 1, 161, 14, 1, 'e'); }
      R(g, 166, 140, 24, 20, '1'); boards(g, 167, 141, 22, 19, 'e', 'f', false, 4); for (let k = 0; k < 3; k++) { R(g, 168 + k * 7, 132, 5, 8, '1'); R(g, 169 + k * 7, 133, 3, 7, 'q'); }
      air(g, 200, 170, '1', 0.3, 0.48);
    }, live(g, x, y, f) {
      // the chain hoist sways; a frayed cable spits a spark now and then
      const a = Math.sin(f / 60) * 0.06; for (let k = 0; k < 14; k++) R(g, x + 186 + Math.sin(a) * k * 4, y + 24 + k * 4, 1, 3, k % 2 ? '9' : '8');
      R(g, x + 183 + Math.sin(a) * 56, y + 80, 6, 4, '9'); R(g, x + 185 + Math.sin(a) * 56, y + 84, 2, 4, '9');
      const k = f % 110; if (k < 14) { for (let i = 0; i < 5; i++) { const t = k + i * 2; R(g, x + 30 + Math.sin(i * 2.1) * t * 0.6, y + 26 + t * t * 0.08, 1, 1, i % 2 ? 'l' : '7'); } glow(g, x + 30, y + 26, 6, 'l', 0.5 * (1 - k / 14)); }
    } },
  ] },

  /* 9 FERRIS WHEEL: the far side of the fair, gone to ruin. The great entrance arch with its marquee slumped; a second, older
     wheel that came down and lies against its own tower; the funhouse with its clown face caved in. */
  ferris: { layer: 'far', items: [
    { at: 0.18, p: 0.3, w: 200, h: 140, dy: 150, bake(g) {
      // the fair's great gate: two brick piers with stone caps and lamp globes, an iron arch between carrying a painted board
      // (FUNFAIR in gilt, one letter fallen and hanging by its wire), a row of bulbs along it; under it the ticket booth with
      // a striped awning, turnstiles either side, bills pasted on the piers.
      for (const [x, seed] of [[8, 1], [162, 2]]) {
        R(g, x, 30, 30, 110, '1'); bricks(g, x + 1, 31, 28, 109, 'v', '1', 'u', seed); R(g, x + 1, 31, 2, 109, 'u');
        R(g, x - 3, 24, 36, 7, '1'); R(g, x - 2, 25, 34, 4, '8'); R(g, x - 2, 25, 34, 1, 'E'); R(g, x - 2, 130, 34, 10, '1'); R(g, x - 1, 131, 32, 9, '9'); R(g, x - 1, 131, 32, 1, '8');
        R(g, x + 13, 14, 4, 10, '1'); disc(g, x + 15, 10, 5, '1'); disc(g, x + 15, 10, 4, 'E'); disc(g, x + 14, 9, 2, 'D');
        R(g, x + 5, 70, 20, 26, '1'); R(g, x + 6, 71, 18, 24, 'E'); R(g, x + 7, 73, 16, 5, 'q'); R(g, x + 8, 81, 14, 1, '9'); R(g, x + 8, 85, 10, 1, '9'); R(g, x + 8, 89, 12, 1, '9');
        R(g, x + 5, 102, 20, 22, '1'); R(g, x + 6, 103, 18, 20, 'H'); disc(g, x + 15, 112, 5, 'n'); disc(g, x + 15, 112, 3, 'm'); }
      for (let t = 0; t <= 1; t += 0.004) { const xx = 38 + t * 124, yy = 28 - Math.sin(t * Math.PI) * 18; R(g, xx, yy, 1, 5, '1'); R(g, xx, yy + 1, 1, 2, '9'); }
      for (let k = 0; k < 12; k++) { const x0 = 40 + k * 10, yt = 30 - Math.sin(((x0 + 5 - 38) / 124) * Math.PI) * 18; line(g, x0, 34, x0 + 5, yt + 4, '9'); line(g, x0 + 10, 34, x0 + 5, yt + 4, '9'); }
      R(g, 42, 33, 116, 18, '1'); R(g, 43, 34, 114, 16, 'v'); R(g, 43, 34, 114, 1, 'u'); R(g, 45, 36, 110, 1, 'n'); R(g, 45, 47, 110, 1, 'F');
      // the booth: boards, a lit window with the ticket man's lamp, a striped awning, its sign
      R(g, 76, 82, 48, 58, '1'); boards(g, 77, 83, 46, 57, 'q', 'r', true, 3); R(g, 77, 83, 2, 57, 'p');
      win(g, 86, 94, 28, 16, 'lit', 'r', 5); R(g, 84, 111, 32, 3, '1'); R(g, 85, 111, 30, 1, 'e');
      R(g, 72, 76, 56, 9, '1'); for (let i = 0; i < 54; i++) R(g, 73 + i, 77, 1, 7 + (i % 6 < 3 ? 1 : 0), ((i / 6) | 0) % 2 ? 'E' : 'q');
      poly(g, [[74, 76], [100, 62], [126, 76]], '1'); poly(g, [[78, 75], [100, 65], [122, 75]], 'q'); R(g, 90, 68, 20, 7, '1'); R(g, 91, 69, 18, 5, 'E');
      D_letter(g, 92, 68, 'T', 0, 'q'); D_letter(g, 100, 68, 'X', 0, 'q');
      for (const tx of [52, 136]) { R(g, tx, 118, 12, 22, '1'); R(g, tx + 1, 119, 10, 21, '9'); R(g, tx - 2, 116, 16, 3, '1'); R(g, tx - 1, 116, 14, 1, '8'); for (let k = 0; k < 3; k++) line(g, tx + 6, 124, tx + 6 + Math.cos(k * 2.1) * 8, 124 + Math.sin(k * 2.1) * 3, 'n'); }
      R(g, 0, 138, 200, 2, '1');
      air(g, 200, 140, 'I', 0.2, 0.42);
    }, over(g) {
      const L = 'FUNFAIR'; for (let i = 0; i < 7; i++) { if (i === 3) continue; D_letter(g, 52 + i * 14, 38, L[i], 0, 'm'); }
    }, live(g, x, y, f) {
      // the bulbs along the arch: most still light, a few dead, the odd one flickering; the fallen F swings on its wire
      for (let i = 0; i < 13; i++) { const t = (i + 0.5) / 13, bx = x + 38 + t * 124, by = y + 26 - Math.sin(t * Math.PI) * 18; const on = i !== 4 && i !== 10 && (i !== 7 || hsh(i, f >> 2) < 0.6); R(g, bx, by, 2, 2, on ? 'l' : '2'); if (on) glow(g, bx + 1, by + 1, 5, 'n', 0.35); }
      for (const gx of [23, 177]) glow(g, x + gx, y + 10, 10, 'n', 0.3);
      glow(g, x + 100, y + 102, 14, 'n', 0.25);
      const a = Math.sin(f / 36) * 0.2, hx = x + 98, hy = y + 50; line(g, hx, hy, hx + Math.sin(a) * 12, hy + 12, '9'); D_letter(g, Math.round(hx + Math.sin(a) * 12) - 4, hy + 12, 'F', a, 'n');
    } },
    { at: 0.5, p: 0.3, w: 230, h: 160, dy: 160, bake(g) {
      // the old carousel, at rest: a striped tent roof on a ring of rounding boards set with mirrors, a mirrored centre
      // column, a round deck on a panelled skirt; the horses go round on their brass poles (drawn live).
      const CX = 115;
      poly(g, [[CX, 6], [8, 52], [222, 52]], '1');
      for (let k = 0; k < 16; k++) { const x0 = 10 + k * 13, x1 = x0 + 13; poly(g, [[CX, 9], [x0, 51], [x1, 51]], k % 2 ? 'E' : 'q'); }
      poly(g, [[CX, 9], [10, 51], [60, 51]], 'r'); for (let k = 0; k < 4; k++) { const x0 = 10 + k * 13; if (k % 2) poly(g, [[CX, 9], [x0, 51], [x0 + 13, 51]], '8'); }
      R(g, CX - 1, 0, 2, 8, '1'); poly(g, [[CX + 1, 0], [CX + 12, 3], [CX + 1, 6]], 'q');
      R(g, 8, 50, 214, 14, '1'); R(g, 9, 51, 212, 12, 'v'); R(g, 9, 51, 212, 1, 'n'); R(g, 9, 62, 212, 1, 'F');
      for (let x = 16; x < 216; x += 20) { disc(g, x + 4, 57, 3, '1'); disc(g, x + 4, 57, 2, 'x'); R(g, x + 3, 56, 1, 1, '7'); R(g, x + 12, 54, 1, 6, 'n'); }
      for (let x = 9; x < 221; x += 7) { fill(g, '1'); g.beginPath(); g.arc(x + 3.5, 63, 3.5, 0, Math.PI); g.fill(); fill(g, 'E'); g.beginPath(); g.arc(x + 3.5, 63, 2.5, 0, Math.PI); g.fill(); }
      R(g, CX - 17, 66, 34, 72, '1'); R(g, CX - 16, 67, 32, 70, 'v');
      for (let k = 0; k < 4; k++) { R(g, CX - 15 + k * 8, 70, 6, 62, 'A'); R(g, CX - 15 + k * 8, 70, 2, 62, 'z'); R(g, CX - 16 + k * 8, 67, 1, 70, 'n'); }
      fill(g, '1'); g.beginPath(); g.ellipse(CX, 138, 106, 10, 0, 0, Math.PI * 2); g.fill(); fill(g, 'e'); g.beginPath(); g.ellipse(CX, 137, 104, 8, 0, 0, Math.PI * 2); g.fill(); fill(g, 'd'); g.beginPath(); g.ellipse(CX, 136, 100, 6, 0, Math.PI, Math.PI * 2); g.fill();
      R(g, 9, 138, 212, 14, '1'); R(g, 10, 139, 210, 12, 'v'); for (let x = 12; x < 218; x += 16) { R(g, x, 141, 13, 8, '1'); R(g, x + 1, 142, 11, 6, 'H'); R(g, x + 1, 142, 11, 1, 'u'); }
      R(g, 10, 150, 210, 1, 'n'); for (let x = 2; x < 228; x += 4) R(g, x, 152, 1, 8, '9'); R(g, 0, 152, 230, 1, '8');
      R(g, 204, 116, 22, 36, '1'); boards(g, 205, 117, 20, 35, 'e', 'f', true, 2); R(g, 202, 112, 26, 5, '1'); R(g, 203, 113, 24, 3, 'q'); win(g, 209, 124, 12, 9, 'lit', 'e', 2);
      air(g, 230, 160, 'I', 0.22, 0.42);
    }, live(g, x, y, f) {
      // the horses go round, slowly, each rising and falling on its pole; the bulbs under the valance
      const t = f / 300, hs = [];
      for (let i = 0; i < 10; i++) { if (i === 6) continue; const a = i * Math.PI / 5 + t; hs.push([a, Math.cos(a), Math.sin(a) < 0]); }
      hs.sort((p, q) => (p[2] ? 0 : 1) - (q[2] ? 0 : 1));
      for (const [a, sx, back] of hs) { if (back && Math.abs(sx) < 0.22) continue;
        const hx = Math.round(x + 115 + sx * 92), bob = Math.round(Math.sin(f / 22 + a * 3) * 3), hy = y + (back ? 104 : 112) + bob, dir = Math.sin(a) > 0 ? -1 : 1;
        const B = back ? '9' : 'E', T = back ? '8' : 'D', X = v => hx + v * dir, L = (a0, b0) => Math.min(X(a0), X(b0));
        R(g, hx, y + 64, 1, 72, back ? 'F' : 'n');
        R(g, L(-7, 7) - 1, hy - 1, 16, 7, '1'); R(g, L(-6, 6), hy, 12, 5, B); R(g, L(-6, 6), hy, 12, 1, T);
        R(g, L(-9, -4), hy - 5, 5, 6, '1'); R(g, L(-8, -5), hy - 4, 4, 5, B); R(g, L(-12, -7), hy - 7, 6, 4, '1'); R(g, L(-11, -8), hy - 6, 4, 2, T);
        R(g, L(-7, -6), hy - 6, 2, 4, 'q'); R(g, L(-2, 2), hy - 1, 5, 2, back ? 'r' : 'q');
        for (const lx of [-5, -3, 3, 5]) R(g, X(lx), hy + 5, 1, 3 + (lx % 2 ? 0 : 1), '1'); R(g, L(6, 8), hy, 2, 4, 'f'); }
      for (let i = 0; i < 15; i++) { const bx = x + 14 + i * 14, on = i !== 3 && i !== 11 && (i !== 8 || hsh(i, f >> 2) < 0.6); R(g, bx, y + 66, 2, 2, on ? 'l' : '2'); if (on) glow(g, bx + 1, y + 67, 5, 'n', 0.32); }
      glow(g, x + 215, y + 128, 9, 'n', 0.3);
    } },
    { at: 0.8, p: 0.3, w: 190, h: 150, dy: 150, bake(g) {
      // the funhouse: a striped clapboard front under a scalloped gable, a turret with an onion cap, and over the door a
      // great plaster clown face whose grin is the way in. Shabby (a crack across the brow, paint gone), but standing.
      R(g, 10, 60, 170, 90, '1'); boards(g, 11, 61, 168, 89, 'v', 'H', false, 8); for (let x = 11; x < 179; x += 14) R(g, x, 61, 7, 89, 'u');
      for (let k = 0; k < 20; k++) R(g, 11 + hsh(k, 4) * 160, 64 + hsh(4, k) * 80, 2, 1, 'E');
      poly(g, [[2, 64], [95, 20], [188, 64]], '1'); poly(g, [[8, 62], [95, 24], [182, 62]], 'q'); for (let y = 28; y < 62; y += 4) { const hw = (y - 24) * 87 / 38; R(g, 95 - hw, y, hw * 2, 1, 'r'); }
      poly(g, [[8, 62], [95, 24], [95, 28], [14, 62]], 'p');
      for (let x = 4; x < 186; x += 6) { fill(g, '1'); g.beginPath(); g.arc(x + 3, 64, 3, 0, Math.PI); g.fill(); fill(g, 'E'); g.beginPath(); g.arc(x + 3, 64, 2, 0, Math.PI); g.fill(); }
      R(g, 150, 22, 32, 42, '1'); boards(g, 151, 23, 30, 41, 'v', 'H', true, 9); R(g, 151, 23, 2, 41, 'u'); win(g, 160, 34, 10, 14, 'dark', 'v', 3, true);
      fill(g, '1'); g.beginPath(); g.ellipse(166, 22, 19, 17, 0, Math.PI, 0); g.fill(); fill(g, 'i'); g.beginPath(); g.ellipse(166, 22, 17, 15, 0, Math.PI, 0); g.fill(); fill(g, 'h'); g.beginPath(); g.ellipse(161, 20, 9, 12, 0, Math.PI, Math.PI * 1.5); g.fill();
      poly(g, [[161, 8], [166, -2], [171, 8]], '1'); R(g, 165, -6, 2, 6, '1'); poly(g, [[167, -6], [176, -3], [167, 0]], 'q');
      // the clown: plaster face, red hair tufts, a hat, eyes (lit live), rosy cheeks, the grin round a dark door
      disc(g, 80, 84, 35, '1'); disc(g, 80, 84, 33, 'E'); disc(g, 77, 81, 28, 'D');
      for (const sx of [-1, 1]) { disc(g, 80 + sx * 32, 76, 9, '1'); disc(g, 80 + sx * 32, 76, 7, 'q'); disc(g, 80 + sx * 31, 74, 4, 'p'); }
      poly(g, [[56, 54], [80, 40], [104, 54]], '1'); poly(g, [[60, 53], [80, 43], [100, 53]], 'u'); disc(g, 80, 40, 4, '1'); disc(g, 80, 40, 3, 'n');
      for (const ex of [66, 94]) { fill(g, '1'); g.beginPath(); g.ellipse(ex, 76, 7, 6, 0, 0, Math.PI * 2); g.fill(); fill(g, 'D'); g.beginPath(); g.ellipse(ex, 76, 6, 5, 0, 0, Math.PI * 2); g.fill(); disc(g, ex, 77, 3, '1'); R(g, ex - 6, 67, 12, 1, '1'); }
      for (const cx of [58, 102]) { fill(g, 's'); g.beginPath(); g.ellipse(cx, 90, 5, 3, 0, 0, Math.PI * 2); g.fill(); }
      disc(g, 80, 86, 5, '1'); disc(g, 80, 86, 4, 'q'); R(g, 78, 84, 2, 1, 'p');
      fill(g, '1'); g.beginPath(); g.ellipse(80, 104, 26, 16, 0, 0, Math.PI); g.fill(); fill(g, 'q'); g.beginPath(); g.ellipse(80, 104, 24, 14, 0, 0, Math.PI); g.fill(); fill(g, 'D'); g.beginPath(); g.ellipse(80, 104, 20, 10, 0, 0, Math.PI); g.fill();
      R(g, 69, 106, 22, 44, '1'); R(g, 71, 108, 18, 42, '0'); line(g, 104, 60, 96, 72, '9'); line(g, 96, 72, 100, 80, '9');
      // a window, posters, a barrel, steps up into the mouth
      win(g, 22, 94, 18, 20, 'lit', 'v', 4); win(g, 124, 94, 18, 20, 'board', 'v', 6);
      R(g, 146, 116, 18, 24, '1'); R(g, 147, 117, 16, 22, 'E'); R(g, 148, 118, 14, 6, 'q'); R(g, 149, 128, 12, 1, '9'); R(g, 149, 132, 8, 1, '9');
      R(g, 26, 126, 16, 22, '1'); R(g, 27, 127, 14, 21, 'e'); R(g, 27, 127, 3, 21, 'd'); R(g, 27, 131, 14, 1, '1'); R(g, 27, 142, 14, 1, '1');
      for (let k = 0; k < 3; k++) { R(g, 62 - k * 3, 141 + k * 3, 36 + k * 6, 3, '1'); R(g, 63 - k * 3, 141 + k * 3, 34 + k * 6, 1, '8'); }
      air(g, 190, 150, 'I', 0.2, 0.42);
    }, live(g, x, y, f) {
      // its eyes glow on and off (something lives in there)
      const k = 0.5 + 0.5 * Math.sin(f / 30); if (k > 0.2) for (const ex of [66, 94]) { glow(g, x + ex, y + 77, 10, 'C', 0.35 * k); R(g, x + ex - 1, y + 76, 3, 2, 'B'); }
      glow(g, x + 31, y + 104, 10, 'n', 0.28);
    } },
  ] },

  /* 10 STAR COASTER: up in the sky the park's old space rides drift on lumps of rock and cloud. An observatory on a floating
     rock, its dome caved; a coaster loop snapped in half, a car stuck at the top; the rocket ride nosed into a cloud bank. */
  stars: { layer: 'far', items: [
    { at: 0.18, p: 0.22, w: 160, h: 150, dy: 176, bake(g) {
      // the observatory on its floating rock: a stone drum with pilasters and round-headed windows (one lit), a ribbed copper
      // dome with its shutter open and the telescope looking out, a little annex with a lamp, a railed terrace; under the
      // rock, strata, roots and an old chain trailing down.
      poly(g, [[8, 80], [40, 70], [100, 66], [152, 76], [142, 98], [104, 120], [82, 148], [62, 120], [26, 100]], '1');
      poly(g, [[11, 80], [40, 73], [100, 69], [148, 78], [139, 97], [103, 118], [82, 142], [63, 118], [28, 98]], '3');
      for (let y = 84; y < 140; y += 6) for (let x = 0; x < 160; x += 1) if (hsh(x >> 3, y) < 0.6) R(g, x, y, 1, 1, '2');
      poly(g, [[11, 80], [40, 73], [100, 69], [148, 78], [146, 82], [100, 73], [40, 77], [12, 84]], '4');
      g.save(); g.globalCompositeOperation = 'source-atop'; for (let y = 84; y < 146; y += 6) R(g, 0, y, 160, 1, '2'); g.restore();
      for (const [x0, l] of [[50, 26], [76, 34], [110, 20]]) for (let k = 0; k < l; k++) R(g, x0 + Math.round(Math.sin(k / 4) * 2), 104 + k, 1, 1, 'f');
      for (let k = 0; k < 18; k++) R(g, 92 + (k & 1), 116 + k * 2, 1, 1, '9');
      R(g, 10, 74, 140, 4, 'i'); for (let x = 10; x < 150; x += 2) R(g, x, 73 - (hsh(x, 2) < 0.4 ? 1 : 0), 1, 1, 'h');
      R(g, 46, 40, 68, 36, '1'); bricks(g, 47, 41, 66, 35, '4', '3', '5', 4);
      for (const px of [47, 66, 92, 109]) { R(g, px, 41, 4, 35, '5'); R(g, px + 3, 41, 1, 35, '3'); }
      R(g, 44, 38, 72, 3, '1'); R(g, 45, 38, 70, 1, '6'); R(g, 44, 74, 72, 3, '1');
      win(g, 56, 50, 7, 12, 'dark', '4', 1, true); win(g, 76, 50, 8, 12, 'lit', '4', 2, true); win(g, 97, 50, 7, 12, 'dark', '4', 3, true);
      fill(g, '1'); g.beginPath(); g.arc(80, 38, 33, Math.PI, 0); g.fill(); fill(g, 'i'); g.beginPath(); g.arc(80, 38, 31, Math.PI, 0); g.fill();
      fill(g, 'h'); g.beginPath(); g.arc(80, 38, 31, Math.PI * 1.5, Math.PI * 2); g.fill();
      for (let k = 1; k < 8; k++) { const a = Math.PI + k * Math.PI / 8; line(g, 80, 38, 80 + Math.cos(a) * 31, 38 + Math.sin(a) * 31, k < 4 ? 'j' : 'i'); }
      poly(g, [[86, 8], [96, 10], [91, 38], [84, 38]], '1');
      line(g, 74, 38, 104, 4, '1', 5); line(g, 75, 38, 105, 4, '8', 3); line(g, 75, 37, 105, 3, 'E'); disc(g, 105, 4, 4, '1'); disc(g, 105, 4, 3, '8');
      R(g, 112, 56, 28, 20, '1'); bricks(g, 113, 57, 26, 19, '4', '3', '5', 7); poly(g, [[110, 57], [126, 46], [142, 57]], '1'); poly(g, [[113, 56], [126, 48], [139, 56]], '2');
      R(g, 120, 62, 8, 14, '1'); R(g, 121, 63, 6, 13, 'f'); R(g, 134, 58, 2, 18, '1'); disc(g, 135, 56, 2, 'l');
      for (let x = 16; x < 46; x += 3) R(g, x, 68, 1, 6, '9'); R(g, 16, 68, 30, 1, '8');
      air(g, 160, 150, 'I', 0.18, 0.4);
    }, live(g, x, y, f) {
      for (let i = 0; i < 14; i++) { const t = (f * 0.6 + i * 9) % 70; R(g, x + 144 + Math.sin(i) * 2, y + 82 + t, 1, 2, t < 30 ? '6' : '5'); }
      glow(g, x + 80, y + 56, 10, 'n', 0.3); glow(g, x + 135, y + 56, 6, 'n', 0.45);
    } },
    { at: 0.5, p: 0.22, w: 200, h: 170, dy: 172, bake(g) {
      // the great loop: twin rails on cross-ties round a vertical circle, braced by painted girders to a lattice trestle,
      // the car parked upside down at the top (its riders long gone); the foot of it all wrapped in cloud.
      const CX = 100, CY = 76, RR = 58;
      for (const [x, top] of [[54, 118], [98, 136], [142, 118]]) { R(g, x, top, 5, 170 - top, '1'); R(g, x + 1, top, 3, 170 - top, 'u'); R(g, x + 1, top, 1, 170 - top, 's'); }
      for (let y = 124; y < 168; y += 10) { line(g, 58, y, 98, y + 8, '1'); line(g, 98, y, 58, y + 8, '1'); line(g, 102, y, 142, y + 8, '1'); line(g, 142, y, 102, y + 8, '1'); }
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; if (Math.sin(a) > 0.6) continue; line(g, CX + Math.cos(a) * 50, CY + Math.sin(a) * 50, CX + Math.cos(a) * 16, CY + Math.sin(a) * 16, '1', 3); line(g, CX + Math.cos(a) * 50, CY + Math.sin(a) * 50, CX + Math.cos(a) * 16, CY + Math.sin(a) * 16, 'u'); }
      disc(g, CX, CY, 16, '1'); disc(g, CX, CY, 14, 'v'); disc(g, CX, CY, 10, '1');
      for (let a = 0; a < Math.PI * 2; a += 0.006) { const c = Math.cos(a), s = Math.sin(a); R(g, CX + c * (RR + 1), CY + s * (RR + 1), 2, 2, '1'); R(g, CX + c * (RR - 7), CY + s * (RR - 7), 2, 2, '1'); }
      for (let a = 0; a < Math.PI * 2; a += 0.006) { const c = Math.cos(a), s = Math.sin(a), lit = c + s < 0; R(g, CX + c * RR, CY + s * RR, 1, 1, lit ? '7' : '8'); R(g, CX + c * (RR - 6), CY + s * (RR - 6), 1, 1, lit ? '8' : '9'); }
      for (let i = 0; i < 64; i++) { const a = i * Math.PI / 32; line(g, CX + Math.cos(a) * (RR - 5), CY + Math.sin(a) * (RR - 5), CX + Math.cos(a) * (RR - 1), CY + Math.sin(a) * (RR - 1), 'f'); }
      line(g, 30, 140, 88, CY + RR, '1', 3); line(g, 30, 140, 88, CY + RR, '8'); line(g, 112, CY + RR, 170, 140, '1', 3); line(g, 112, CY + RR, 170, 140, '8');
      R(g, CX - 11, CY - RR + 4, 22, 10, '1'); R(g, CX - 10, CY - RR + 5, 20, 8, 'q'); R(g, CX - 10, CY - RR + 10, 20, 1, 'n'); R(g, CX - 10, CY - RR + 12, 20, 1, 'p');
      disc(g, CX - 6, CY - RR + 3, 2, '1'); disc(g, CX + 6, CY - RR + 3, 2, '1'); R(g, CX - 4, CY - RR + 14, 8, 3, '9');
      for (let i = 0; i < 14; i++) { const cx = 6 + i * 15, cy = 160 - (i % 3) * 4; disc(g, cx, cy, 13 + (i % 2) * 4, '3'); }
      for (let i = 0; i < 14; i++) { const cx = 4 + i * 15, cy = 156 - (i % 3) * 4; disc(g, cx, cy, 9, '4'); disc(g, cx - 3, cy - 3, 4, '5'); }
      air(g, 200, 170, 'I', 0.2, 0.32);
    }, live(g, x, y, f) {
      if ((f >> 4) & 1) { R(g, x + 99, y + 135, 3, 2, 'p'); glow(g, x + 100, y + 135, 8, 'p', 0.5); }
    } },
    { at: 0.8, p: 0.22, w: 210, h: 160, dy: 150, bake(g) {
      // the rocket ride on its cloud: a central mast with brass bands and a beacon, arms out to little rockets (cream with
      // red fins and a porthole), a round deck with a fence, the ticket hut, the sign on its pole (neon, drawn live).
      for (let i = 0; i < 12; i++) { const cx = 40 + i * 13, cy = 146 - Math.abs(i - 5.5) * 1.6; disc(g, cx, cy, 14 + (i % 2) * 3, '3'); }
      for (let i = 0; i < 12; i++) { const cx = 38 + i * 13, cy = 142 - Math.abs(i - 5.5) * 1.6; disc(g, cx, cy, 9, '4'); disc(g, cx - 3, cy - 3, 4, '5'); }
      fill(g, '1'); g.beginPath(); g.ellipse(104, 124, 54, 10, 0, 0, Math.PI * 2); g.fill(); fill(g, 'v'); g.beginPath(); g.ellipse(104, 123, 52, 8, 0, 0, Math.PI * 2); g.fill(); fill(g, 'u'); g.beginPath(); g.ellipse(104, 122, 48, 5, 0, Math.PI, Math.PI * 2); g.fill();
      for (let k = 0; k <= 26; k++) { const a = Math.PI + k * Math.PI / 26; R(g, 104 + Math.cos(a) * 50, 123 + Math.sin(a) * 8 - 6, 1, 6, '9'); }
      for (let x = 54; x < 155; x++) { const a = Math.acos(Math.max(-1, Math.min(1, (x - 104) / 50))); R(g, x, 123 - Math.sin(a) * 8 - 6, 1, 1, '8'); }
      R(g, 99, 30, 10, 94, '1'); R(g, 100, 30, 8, 94, '9'); R(g, 100, 30, 2, 94, '8'); for (const yy of [44, 70, 96]) { R(g, 98, yy, 12, 3, '1'); R(g, 99, yy, 10, 2, 'n'); }
      disc(g, 104, 28, 7, '1'); disc(g, 104, 28, 5, 'q'); R(g, 103, 16, 2, 8, '1');
      const rocket = (rx, ry) => { poly(g, [[rx - 6, ry + 8], [rx, ry - 4], [rx + 6, ry + 8], [rx + 6, ry + 22], [rx - 6, ry + 22]], '1'); poly(g, [[rx - 5, ry + 8], [rx, ry - 2], [rx + 5, ry + 8], [rx + 5, ry + 21], [rx - 5, ry + 21]], 'E'); R(g, rx - 5, ry + 8, 2, 13, 'D');
        R(g, rx - 5, ry + 9, 10, 3, 'q'); disc(g, rx, ry + 15, 2, '1'); disc(g, rx, ry + 15, 1, 'x'); poly(g, [[rx - 6, ry + 16], [rx - 11, ry + 25], [rx - 6, ry + 22]], 'q'); poly(g, [[rx + 6, ry + 16], [rx + 11, ry + 25], [rx + 6, ry + 22]], 'r'); };
      for (const [ax, ay] of [[46, 54], [168, 48], [146, 84]]) { line(g, 104, 32, ax, ay, '1', 3); line(g, 104, 31, ax, ay - 1, '8'); R(g, ax, ay, 1, 8, '9'); rocket(ax, ay + 10); }
      R(g, 160, 98, 32, 28, '1'); boards(g, 161, 99, 30, 27, 'e', 'f', true, 5); poly(g, [[156, 99], [176, 88], [196, 99]], '1'); poly(g, [[159, 98], [176, 90], [193, 98]], 'q'); win(g, 168, 104, 14, 10, 'lit', 'e', 3);
      R(g, 26, 70, 4, 72, '1'); R(g, 27, 70, 2, 72, '9'); R(g, 2, 58, 54, 16, '1'); R(g, 3, 59, 52, 14, 'I'); for (let x = 4; x < 54; x += 4) R(g, x, 59, 2, 1, '2');
      air(g, 210, 160, 'I', 0.18, 0.35);
    }, live(g, x, y, f) {
      const word = 'ROCKET'; for (let i = 0; i < 6; i++) { const on = i === 2 ? hsh(f >> 2, 3) < 0.5 : i !== 4; if (!on) continue; D_letter(g, x + 5 + i * 8, y + 62, word[i], 0, 's'); }
      glow(g, x + 29, y + 66, 22, 't', 0.25); glow(g, x + 175, y + 109, 9, 'n', 0.3);
      if ((f >> 5) & 1) { R(g, x + 103, y + 14, 3, 2, 'p'); glow(g, x + 104, y + 15, 7, 'p', 0.5); }
    } },
  ] },

  /* 11 FIREWORK PIER: out on the water. A paddle steamer sunk at a slant, its funnel snapped; the pier's old pavilion, half
     its piles gone, slumped into the sea; the harbour light on its rocks, cracked and leaning, its lamp still turning. */
  pier: { layer: 'far', items: [
    { at: 0.2, p: 0.26, w: 200, h: 120, dy: 164, bake(g) {
      // an old paddle steamer laid up at her moorings: a long dark hull with a row of portholes and a gilt strake, the white
      // deckhouse with its windows (one lit: the watchman), the paddle box with its sunburst, a tall funnel, a mast with a
      // lamp; she sits a little down by the head, ropes slack to the bollards.
      poly(g, [[2, 74], [182, 82], [198, 96], [190, 112], [8, 108]], '1'); poly(g, [[4, 76], [180, 84], [194, 96], [188, 110], [10, 106]], 'A');
      line(g, 4, 84, 192, 94, 'z'); line(g, 4, 85, 192, 95, 'n');
      for (let i = 0; i < 10; i++) { const px = 16 + i * 17, py = 92 + i * 0.6; disc(g, px, py, 2, '1'); R(g, px - 1, py - 1, 1, 1, 'y'); }
      for (let i = 0; i < 12; i++) { const x = 10 + hsh(i, 4) * 170; for (let k = 0; k < 6; k++) R(g, x, 96 + k, 1, 1, 'd'); }
      R(g, 28, 54, 96, 24, '1'); R(g, 29, 55, 94, 22, 'E'); R(g, 29, 55, 94, 2, 'D'); R(g, 26, 52, 100, 3, '1'); R(g, 27, 52, 98, 1, '8');
      for (let i = 0; i < 6; i++) { const wx = 34 + i * 15; R(g, wx, 60, 9, 9, '1'); R(g, wx + 1, 61, 7, 7, i === 2 ? 'n' : '2'); if (i === 2) R(g, wx + 1, 66, 7, 2, 'o'); }
      for (let x = 30; x < 124; x += 4) R(g, x, 46, 1, 6, '9'); R(g, 28, 46, 98, 1, '8');
      disc(g, 150, 86, 24, '1'); fill(g, '1'); g.fillRect(126, 86, 49, 20); disc(g, 150, 86, 22, 'q'); R(g, 128, 86, 45, 18, 'q');
      for (let k = 0; k < 9; k++) { const a = Math.PI + k * Math.PI / 8; line(g, 150, 92, 150 + Math.cos(a) * 18, 92 + Math.sin(a) * 18, 'n'); } disc(g, 150, 92, 5, 'n'); R(g, 128, 102, 45, 2, 'n');
      R(g, 76, 14, 14, 40, '1'); R(g, 77, 15, 12, 38, 'q'); R(g, 77, 15, 3, 38, 'p'); R(g, 75, 12, 16, 4, '1'); R(g, 76, 13, 14, 2, '1'); R(g, 77, 22, 12, 3, '1');
      R(g, 44, 4, 2, 48, '1'); line(g, 45, 6, 22, 52, '9'); line(g, 45, 6, 70, 52, '9'); poly(g, [[46, 6], [58, 9], [46, 12]], 'q');
      line(g, 4, 90, 0, 104, '9'); line(g, 196, 100, 200, 110, '9');
      R(g, 0, 106, 200, 14, 'A'); for (let x = 0; x < 200; x += 3) R(g, x, 106 + ((x * 7) % 3), 2, 1, x % 9 ? 'z' : '6');
      air(g, 200, 120, '1', 0.22, 0.35);
    }, live(g, x, y, f) {
      const a = Math.sin(f / 38) * 0.18, lx = x + 45 + Math.sin(a) * 16, ly = y + 26 + Math.cos(a) * 16; line(g, x + 45, y + 10, lx, ly - 2, '9');
      R(g, lx - 2, ly - 2, 4, 5, '1'); R(g, lx - 1, ly - 1, 2, 3, 'l'); glow(g, lx, ly, 14, 'n', 0.4); glow(g, x + 69, y + 64, 9, 'n', 0.3);
      for (let i = 0; i < 6; i++) { const gx = x + ((f * 0.5 + i * 37) % 200); R(g, gx, y + 108 + (i % 3), 3, 1, '6'); }
      for (let i = 0; i < 5; i++) { const t = ((f * 0.3 + i * 22) % 100) / 100; haze(g, x + 83 + t * 16, y + 10 - t * 30, 3 + t * 6, 2 + t * 4, '9', 0.2 * (1 - t)); }
    } },
    { at: 0.5, p: 0.26, w: 210, h: 140, dy: 166, bake(g) {
      // the pier pavilion on its forest of piles: a round hall of white boards and tall windows under a striped onion dome,
      // a valance of red and gold, a balcony round it, the boardwalk rail running off either side, a lifebuoy on a post.
      for (let x = 10; x < 200; x += 12) { R(g, x, 96, 4, 44, '1'); R(g, x + 1, 96, 2, 44, 'f'); }
      for (let x = 10; x < 190; x += 24) { line(g, x, 100, x + 24, 128, 'f'); line(g, x + 24, 100, x, 128, 'f'); }
      R(g, 0, 90, 210, 7, '1'); R(g, 0, 91, 210, 5, 'e'); R(g, 0, 91, 210, 1, 'd');
      for (let x = 0; x < 210; x += 5) R(g, x, 82, 1, 8, '9'); R(g, 0, 82, 210, 1, '8');
      R(g, 44, 46, 122, 44, '1'); boards(g, 45, 47, 120, 43, 'E', '8', true, 7); R(g, 45, 47, 3, 43, 'D');
      for (let i = 0; i < 6; i++) win(g, 51 + i * 19, 54, 10, 22, i === 2 || i === 4 ? 'lit' : 'dark', '8', i, true);
      R(g, 38, 40, 134, 7, '1'); R(g, 39, 41, 132, 5, 'q'); for (let x = 40; x < 170; x += 6) R(g, x, 41, 3, 5, 'n'); for (let x = 39; x < 171; x += 6) { fill(g, '1'); g.beginPath(); g.arc(x + 3, 47, 3, 0, Math.PI); g.fill(); fill(g, 'q'); g.beginPath(); g.arc(x + 3, 47, 2, 0, Math.PI); g.fill(); }
      fill(g, '1'); g.beginPath(); g.ellipse(105, 40, 50, 34, 0, Math.PI, 0); g.fill();
      for (let k = 0; k < 8; k++) { fill(g, k % 2 ? 'z' : 'A'); g.beginPath(); g.moveTo(105, 6); g.lineTo(57 + k * 12, 40); g.lineTo(69 + k * 12, 40); g.closePath(); g.fill(); }
      fill(g, 'y'); g.beginPath(); g.moveTo(105, 6); g.lineTo(57, 40); g.lineTo(66, 40); g.closePath(); g.fill();
      g.save(); g.globalCompositeOperation = 'destination-in'; fill(g, '1'); g.beginPath(); g.ellipse(105, 40, 50, 34, 0, Math.PI, 0); g.rect(0, 40, 210, 100); g.fill(); g.restore();
      R(g, 103, -2, 4, 10, '1'); disc(g, 105, 0, 3, 'n');
      disc(g, 190, 120, 6, '1'); disc(g, 190, 120, 5, 'D'); disc(g, 190, 120, 2, '1'); R(g, 185, 119, 2, 2, 'q'); R(g, 193, 119, 2, 2, 'q'); R(g, 189, 126, 2, 14, '1');
      R(g, 0, 132, 210, 8, 'A'); for (let x = 0; x < 210; x += 3) R(g, x, 132 + ((x * 5) % 3), 2, 1, x % 7 ? 'z' : '6');
      air(g, 210, 140, '1', 0.2, 0.35);
    }, live(g, x, y, f) {
      for (let i = 0; i < 12; i++) { const t = i / 11, lx = x + 105 + t * 100, ly = y + 6 + t * 72 + Math.sin(t * Math.PI) * 10; const on = hsh(i, f >> 4) < 0.6; R(g, lx, ly, 2, 2, on ? ['l', 'p', 'x'][i % 3] : '2'); if (on) glow(g, lx + 1, ly + 1, 4, ['n', 'p', 'y'][i % 3], 0.4); }
      for (const wx of [93, 131]) glow(g, x + wx, y + 66, 10, 'n', 0.25);
    } },
    { at: 0.8, p: 0.26, w: 160, h: 170, dy: 168, bake(g) {
      // the harbour light on its rocks: a white tower with two red bands, a corbelled gallery, the lantern room's glazing
      // under a copper cap; the keeper's cottage at its foot, a lamp in the window, and a jetty with a little crane.
      for (const [x, yy, r] of [[30, 158, 22], [64, 150, 28], [106, 152, 30], [144, 160, 16]]) { disc(g, x, yy, r, '1'); disc(g, x - 1, yy - 1, r - 2, '2'); disc(g, x - 5, yy - 6, r - 9, '3'); }
      const CX = 104; poly(g, [[CX - 12, 46], [CX + 12, 46], [CX + 19, 148], [CX - 19, 148]], '1'); poly(g, [[CX - 11, 47], [CX + 11, 47], [CX + 18, 147], [CX - 18, 147]], 'E');
      poly(g, [[CX - 11, 47], [CX - 4, 47], [CX - 6, 147], [CX - 18, 147]], 'D'); poly(g, [[CX + 6, 47], [CX + 11, 47], [CX + 18, 147], [CX + 9, 147]], '8');
      for (const [by, bh] of [[68, 12], [106, 12]]) { const w0 = 11 + (by - 46) * 7 / 101; R(g, CX - w0, by, w0 * 2, bh, 'q'); R(g, CX - w0, by, w0 * 0.5, bh, 'p'); R(g, CX + w0 * 0.55, by, w0 * 0.45, bh, 'r'); R(g, CX - w0, by + bh, w0 * 2, 1, '9'); }
      for (let yy = 50; yy < 146; yy += 6) { const w0 = 11 + (yy - 46) * 7 / 101; R(g, CX - w0 + 1, yy, w0 * 2 - 2, 1, yy > 66 && yy < 80 || yy > 104 && yy < 118 ? 'r' : '8'); }
      win(g, CX + 2, 56, 4, 8, 'lit', 'E', 1, true); win(g, CX - 6, 88, 4, 8, 'dark', 'E', 2, true); R(g, CX - 5, 124, 10, 22, '1'); R(g, CX - 4, 125, 8, 21, 'f'); fill(g, '1'); g.beginPath(); g.arc(CX, 125, 5, Math.PI, 0); g.fill();
      R(g, CX - 13, 144, 26, 4, '1'); R(g, CX - 12, 144, 24, 1, '8');
      for (let k = -4; k <= 4; k++) { R(g, CX + k * 2.6 - 1, 46, 2, 4, '1'); }
      R(g, CX - 20, 42, 40, 4, '1'); R(g, CX - 19, 42, 38, 2, '9'); for (let x = CX - 19; x <= CX + 19; x += 4) R(g, x, 32, 1, 10, '9'); R(g, CX - 19, 32, 38, 1, '8');
      R(g, CX - 11, 16, 22, 26, '1'); R(g, CX - 10, 17, 20, 24, 'z'); R(g, CX - 10, 17, 5, 24, 'y'); for (let k = 0; k < 4; k++) R(g, CX - 10 + k * 6, 17, 1, 24, '1');
      disc(g, CX - 1, 28, 5, 'n'); disc(g, CX - 1, 28, 3, 'l');
      fill(g, '1'); g.beginPath(); g.arc(CX, 16, 13, Math.PI, 0); g.fill(); fill(g, 'i'); g.beginPath(); g.arc(CX, 16, 11, Math.PI, 0); g.fill(); fill(g, 'h'); g.beginPath(); g.arc(CX, 16, 11, Math.PI, Math.PI * 1.4); g.fill();
      for (let k = 1; k < 4; k++) { const a = Math.PI + k * Math.PI / 4; line(g, CX, 16, CX + Math.cos(a) * 11, 16 + Math.sin(a) * 11, 'j'); }
      disc(g, CX, 2, 3, '1'); disc(g, CX, 2, 2, 'n');
      // the cottage
      R(g, 6, 114, 50, 34, '1'); bricks(g, 7, 115, 48, 33, 'E', '8', 'D', 71); R(g, 7, 115, 48, 3, '9');
      poly(g, [[0, 116], [18, 92], [44, 92], [62, 116]], '1'); poly(g, [[3, 115], [19, 94], [43, 94], [59, 115]], '2'); for (let y = 98; y < 115; y += 3) R(g, 4 + (115 - y) * 0.7, y, 54 - (115 - y) * 1.4, 1, 'I'); poly(g, [[3, 115], [19, 94], [21, 94], [6, 115]], '3');
      R(g, 36, 80, 8, 14, '1'); R(g, 37, 81, 6, 13, 'd'); R(g, 35, 78, 10, 3, '1'); R(g, 37, 75, 3, 4, '1');
      win(g, 12, 122, 10, 10, 'lit', '9', 5); win(g, 40, 122, 8, 10, 'dark', '9', 6); R(g, 26, 126, 9, 22, '1'); R(g, 27, 127, 7, 21, 'f');
      R(g, 118, 136, 42, 5, '1'); R(g, 119, 136, 40, 2, 'e'); for (let x = 120; x < 160; x += 9) { R(g, x, 141, 3, 22, '1'); R(g, x + 1, 141, 1, 22, 'f'); }
      R(g, 150, 104, 4, 32, '1'); R(g, 151, 104, 2, 32, 'e'); line(g, 152, 104, 136, 100, '1', 2); line(g, 152, 118, 142, 102, 'f');
      poly(g, [[120, 152], [146, 150], [142, 157], [124, 158]], '1'); poly(g, [[122, 152], [144, 151], [141, 156], [125, 157]], 'q');
      R(g, 0, 162, 160, 8, 'A'); for (let x = 0; x < 160; x += 2) if (hsh(x, 5) < 0.4) R(g, x, 158 + hsh(5, x) * 6, 2, 1, '6');
      air(g, 160, 170, '1', 0.26, 0.4);
    }, live(g, x, y, f) {
      const lx = x + 103, ly = y + 28;
      const a = (f / 60) % (Math.PI * 2), face = Math.cos(a);
      glow(g, lx, ly, 8 + Math.max(0, face) * 16, 'l', 0.5 + Math.max(0, face) * 0.4);
      const dir = Math.sin(a) > 0 ? 1 : -1, len = 70 + Math.abs(Math.sin(a)) * 110;
      if (Math.abs(Math.sin(a)) > 0.15) H.shaft(g, lx - 1, lx + 1, ly, lx + dir * len - 12, lx + dir * len + 12, ly + 10, 'l', 0.22 * Math.abs(Math.sin(a)));
      glow(g, x + 17, y + 127, 9, 'n', 0.3);
      for (let i = 0; i < 5; i++) { const t = ((f * 0.4 + i * 24) % 120) / 120; haze(g, x + 39 + t * 22 + Math.sin(t * 6 + i) * 3, y + 72 - t * 40, 3 + t * 7, 2 + t * 4, '8', 0.2 * (1 - t)); }
      const sw = Math.sin(f / 40) * 0.25, cx = x + 136 + Math.sin(sw) * 14, cy = y + 100 + Math.cos(sw) * 14; line(g, x + 136, y + 100, cx, cy, '9'); R(g, cx - 1, cy, 3, 4, 'n'); glow(g, cx, cy + 2, 8, 'n', 0.4);
    } },
  ] },

  /* 12 STORM CLOUDS: things the storm has torn up and is carrying: a cottage ripped off its ground, roof half gone; the
     park's advertising blimp, torn and sinking; and, behind the THUNDERHEAD, the weather station's mast bent over, its cups
     still spinning. */
  storm: { layer: 'far', items: [
    { at: 0.25, p: 0.24, w: 150, h: 140, dy: 150, bake(g) {
      // a whole cottage carried off by the storm on its clod of garden, riding tilted: brick below, a timber upper storey
      // jutting over it, a tall chimney, the picket fence and the washing line still on the lawn, roots trailing under.
      g.save(); g.translate(75, 96); g.rotate(-0.1); g.translate(-75, -96);
      poly(g, [[10, 98], [140, 92], [126, 112], [90, 132], [46, 124]], '1'); poly(g, [[12, 99], [138, 94], [124, 110], [90, 128], [47, 121]], 'e'); R(g, 12, 96, 128, 4, 'i'); for (let x = 12; x < 140; x += 2) R(g, x, 95 - (hsh(x, 2) < 0.4 ? 1 : 0), 1, 1, 'h');
      for (const [x0, l] of [[50, 26], [76, 30], [96, 18], [62, 22], [112, 12]]) for (let k = 0; k < l; k++) R(g, x0 + Math.round(Math.sin(k / 3 + x0) * 2), 112 + k, 1, 1, 'f');
      for (let x = 14; x < 50; x += 4) { R(g, x, 86, 2, 10, '1'); R(g, x, 87, 1, 8, 'E'); } R(g, 14, 89, 36, 1, '1');
      R(g, 52, 66, 58, 30, '1'); bricks(g, 53, 67, 56, 29, 'd', '1', 'c', 3); win(g, 60, 72, 10, 12, 'lit', 'e', 2); R(g, 82, 74, 10, 22, '1'); R(g, 83, 75, 8, 21, 'f'); win(g, 98, 72, 8, 12, 'dark', 'e', 4);
      R(g, 46, 44, 70, 22, '1'); boards(g, 47, 45, 68, 21, 'e', 'f', true, 7); R(g, 47, 45, 2, 21, 'd'); for (let k = 0; k < 5; k++) { R(g, 48 + k * 14, 66, 5, 3, '1'); }
      win(g, 54, 49, 9, 10, 'dark', 'f', 6); win(g, 92, 49, 9, 10, 'lit', 'f', 7);
      poly(g, [[38, 46], [80, 12], [122, 46]], '1'); poly(g, [[42, 45], [80, 15], [118, 45]], 'q'); for (let y = 20; y < 45; y += 3) { const hw = (y - 15) * 38 / 30; R(g, 80 - hw, y, hw * 2, 1, 'r'); } poly(g, [[42, 45], [80, 15], [80, 19], [46, 45]], 'p');
      R(g, 96, 6, 10, 24, '1'); bricks(g, 97, 7, 8, 23, 'd', '1', 'c', 9); R(g, 95, 4, 12, 3, '1');
      line(g, 18, 74, 50, 72, '9'); R(g, 24, 75, 5, 7, 'E'); R(g, 34, 74, 6, 6, 'q'); R(g, 16, 72, 2, 24, '1');
      g.restore();
      air(g, 150, 140, '1', 0.2, 0.34);
    }, live(g, x, y, f) {
      const a = Math.sin(f / 7) * 0.6; g.save(); g.translate(x + 118, y + 52); g.rotate(a); R(g, 0, 0, 6, 12, '1'); R(g, 1, 1, 4, 10, 'e'); g.restore();
      for (let i = 0; i < 6; i++) { const t = (f * 1.3 + i * 30) % 160; R(g, x + 90 + t * 1.2, y + 20 - Math.sin(t / 10 + i) * 10 - t * 0.2, 2, 1, i % 2 ? 'q' : 'h'); }
      glow(g, x + 66, y + 84, 8, 'n', 0.3 + 0.1 * Math.sin(f / 5));
    } },
    { at: 0.6, p: 0.24, w: 220, h: 130, dy: 144, bake(g) {
      // the park's advertising airship riding the storm nose down: a fat striped envelope, tail fins braced with wires, PARK!
      // in gilt on its flank, a patch sewn over an old tear, the gondola slung under on its cables with sandbags.
      g.save(); g.translate(104, 50); g.rotate(0.1);
      fill(g, '1'); g.beginPath(); g.ellipse(0, 0, 98, 32, 0, 0, Math.PI * 2); g.fill();
      for (let k = 0; k < 8; k++) { fill(g, k % 2 ? 'q' : 'E'); g.beginPath(); g.ellipse(0, 0, 96, 30, 0, 0, Math.PI * 2); g.save(); g.clip(); g.fillRect(-100, -30 + k * 7.5, 200, 7.5); g.restore(); }
      fill(g, 'D'); g.beginPath(); g.ellipse(-8, -14, 70, 8, 0, 0, Math.PI * 2); g.globalAlpha = 0.5; g.fill(); g.globalAlpha = 1;
      for (const [fx, fy, d] of [[88, -14, -1], [88, 14, 1]]) { poly(g, [[fx - 22, fy], [fx + 14, fy + d * 24], [fx + 12, fy + d * 2]], '1'); poly(g, [[fx - 18, fy + d], [fx + 12, fy + d * 22], [fx + 10, fy + d * 3]], 'q'); }
      line(g, 70, -14, 104, -38, '9'); line(g, 70, 14, 104, 38, '9');
      R(g, -66, -10, 76, 18, '1'); R(g, -65, -9, 74, 16, 'v'); R(g, -65, -9, 74, 1, 'n'); R(g, -65, 6, 74, 1, 'F');
      for (const [i, ch] of [[0, 'P'], [1, 'A'], [2, 'R'], [3, 'K'], [4, '!']]) D_letter(g, -58 + i * 14, -5, ch, 0, 'm');
      R(g, 22, -22, 14, 10, '1'); R(g, 23, -21, 12, 8, 'E'); for (let k = 0; k < 4; k++) R(g, 24 + k * 3, -21, 1, 8, '8');
      g.restore();
      for (const [x0, x1] of [[80, 82], [128, 120], [104, 102]]) line(g, x0, 82, x1, 104, '9');
      R(g, 74, 102, 60, 16, '1'); boards(g, 75, 103, 58, 14, 'e', 'f', false, 5); R(g, 75, 103, 58, 1, 'd');
      for (let k = 0; k < 5; k++) { R(g, 79 + k * 10, 106, 7, 6, '1'); R(g, 80 + k * 10, 107, 5, 4, k === 2 ? 'n' : '2'); }
      R(g, 134, 106, 6, 5, '1'); for (const sx of [82, 96, 116]) { line(g, sx, 118, sx, 122, '9'); disc(g, sx, 125, 3, '1'); disc(g, sx, 125, 2, 'F'); }
      air(g, 220, 130, '1', 0.24, 0.36);
    }, live(g, x, y, f) {
      if ((f >> 5) & 1) { R(g, x + 10, y + 40, 2, 2, 'p'); glow(g, x + 11, y + 41, 6, 'p', 0.5); } else { R(g, x + 200, y + 72, 2, 2, 'h'); glow(g, x + 201, y + 73, 6, 'h', 0.5); }
      const pr = Math.abs(Math.sin(f * 0.7)) * 7; R(g, x + 142, y + 108 - pr, 1, pr * 2 + 1, '8');
    } },
    { at: 0.97, p: 0.24, w: 120, h: 170, dy: 166, stay: 2, bake(g) {
      // the weather station on its knuckle of rock: a lattice mast held by guy wires, a wind vane and the anemometer at the
      // top (drawn live), the observer's hut at its foot with a barometer by the door and a lamp lit.
      poly(g, [[6, 150], [116, 140], [104, 160], [70, 170], [24, 166]], '1'); poly(g, [[8, 151], [114, 142], [102, 158], [70, 167], [26, 164]], '3'); poly(g, [[8, 151], [114, 142], [112, 145], [10, 154]], '4');
      for (const sx of [-1, 1]) line(g, 28 + sx * 7, 146, 28 + sx * 1.5, 20, '1', 2);
      for (let k = 0; k < 13; k++) { const y0 = 146 - k * 10, w0 = 7 - k * 0.42; line(g, 28 - w0, y0, 28 + w0 - 0.4, y0 - 10, '9'); R(g, 28 - w0, y0 - 1, w0 * 2, 1, '9'); }
      R(g, 24, 30, 9, 3, '1'); R(g, 32, 50, 12, 2, '1'); R(g, 42, 46, 3, 6, 'q'); R(g, 27, 4, 2, 14, '1');
      for (const [gx, gy] of [[4, 150], [96, 144]]) line(g, gx, gy, 28, 60, '9');
      R(g, 60, 112, 42, 34, '1'); boards(g, 61, 113, 40, 33, 'e', 'f', true, 4); R(g, 61, 113, 2, 33, 'd');
      poly(g, [[54, 114], [81, 96], [108, 114]], '1'); poly(g, [[58, 113], [81, 99], [104, 113]], '2'); for (let y = 103; y < 113; y += 3) R(g, 81 - (y - 99) * 1.6, y, (y - 99) * 3.2, 1, 'I');
      win(g, 68, 120, 10, 9, 'lit', 'e', 1); R(g, 86, 124, 9, 22, '1'); R(g, 87, 125, 7, 21, 'f'); disc(g, 98, 128, 2, 'n');
      air(g, 120, 170, '1', 0.2, 0.32);
    }, live(g, x, y, f) {
      const cx = x + 28, cy = y + 16, a = f * 0.4; for (let k = 0; k < 3; k++) { const t = a + k * Math.PI * 2 / 3, ex = cx + Math.cos(t) * 9, ey = cy + Math.sin(t) * 3; line(g, cx, cy, ex, ey, '9'); disc(g, ex, ey, 2, Math.cos(t) > 0 ? '8' : '9'); }
      R(g, cx, cy - 14, 1, 12, '8'); if ((f % 150) < 8) { glow(g, cx, cy - 14, 10, '6', 0.7); for (let i = 0; i < 4; i++) R(g, cx + Math.sin(i * 2 + f) * 4, cy - 14 + Math.cos(i * 3 + f) * 4, 1, 1, '7'); }
      glow(g, x + 73, y + 124, 8, 'n', 0.3);
    } },
  ] },

  /* 13 THE GRAVEYARD: the churchyard's buildings, falling down. The chapel, its roof gone in and the steeple leaning on its
     broken shoulder; a mausoleum with its pillars toppled and an angel who has lost a wing; the gravedigger's cottage, sagging,
     its window lit and its chimney smoking (someone is still in there). */
  grave: { layer: 'far', items: [
    { at: 0.2, p: 0.27, w: 210, h: 160, dy: 168, bake(g) {
      // the chapel, whole and old: a nave of mossy stone under a steep slate roof, buttresses between lancets (one lit by a
      // candle), a porch at the west end with a lantern, and a tower with a louvred belfry, a clock and a slender spire.
      // Drawn like the fair's buildings on the first stages: clean shapes, a dark edge, two or three tones, the detail
      // kept to what reads at a distance (courses, slates, tracery, a little ivy).
      // the roof first, so the gable and tower sit in front of it
      poly(g, [[22, 78], [62, 38], [150, 38], [150, 78]], '1'); poly(g, [[25, 77], [63, 40], [149, 40], [149, 77]], '2');
      for (let y = 44; y < 77; y += 4) { const x0 = 63 - (y - 40) * 1.0; R(g, x0, y, 150 - x0, 1, 'I'); for (let x = x0 + ((y >> 2) & 1) * 3; x < 149; x += 6) R(g, x, y + 1, 1, 3, 'I'); }
      for (let k = 0; k < 10; k++) { const x = 70 + hsh(k, 5) * 76, y = 46 + hsh(5, k) * 28; if (x > 63 - (y - 40)) R(g, x, y, 3, 1, '3'); }
      R(g, 62, 36, 88, 2, '1'); for (let x = 66; x < 148; x += 5) R(g, x, 34, 1, 2, '1');      // the ridge cresting
      // the nave wall, the plinth, three buttresses, three lancets
      R(g, 22, 78, 128, 72, '1'); bricks(g, 23, 79, 126, 71, 'k', '1', 'j', 31);
      R(g, 22, 76, 128, 3, '1'); R(g, 23, 77, 126, 1, 'j');                                   // the eaves course
      R(g, 20, 142, 132, 8, '1'); R(g, 21, 143, 130, 7, 'j'); R(g, 21, 143, 130, 1, 'i');
      for (const bx of [50, 86, 122]) { R(g, bx, 82, 9, 68, '1'); R(g, bx + 1, 83, 7, 67, 'j'); R(g, bx + 1, 83, 2, 67, 'i'); for (const yy of [104, 124]) { R(g, bx - 1, yy, 11, 3, '1'); R(g, bx, yy, 9, 1, 'i'); } poly(g, [[bx, 83], [bx + 9, 83], [bx + 9, 76]], '1'); }
      for (const [x, k] of [[34, 'dark'], [68, 'lit'], [104, 'dark'], [136, 'dark']]) { if (x > 134) continue; win(g, x, 96, 10, 30, k, 'j', x, true); R(g, x - 2, 127, 14, 2, '1'); R(g, x - 1, 127, 12, 1, 'i'); }
      // the west gable and porch, with the lantern bracket
      R(g, 2, 92, 22, 58, '1'); bricks(g, 3, 93, 20, 57, 'k', '1', 'j', 7); poly(g, [[0, 94], [22, 70], [26, 74], [26, 94]], '1'); poly(g, [[3, 93], [22, 73], [24, 75], [24, 93]], 'k');
      poly(g, [[0, 95], [22, 71], [23, 73], [1, 97]], 'j');
      poly(g, [[2, 118], [13, 106], [24, 118]], '1'); poly(g, [[5, 117], [13, 109], [21, 117]], '2');
      R(g, 6, 118, 14, 32, '1'); fill(g, '1'); g.beginPath(); g.arc(13, 124, 6, Math.PI, 0); g.fill(); R(g, 8, 124, 10, 26, 'f'); for (let y = 126; y < 150; y += 5) R(g, 8, y, 10, 1, '1');
      R(g, 22, 118, 4, 1, '1'); R(g, 24, 119, 1, 3, '1'); R(g, 23, 122, 3, 4, '1'); R(g, 24, 123, 1, 2, 'n');
      // the tower: stone, a string course, the belfry's louvred pair, the clock, a lit slit, a slender spire with a cross
      R(g, 150, 46, 40, 104, '1'); bricks(g, 151, 47, 38, 103, 'k', '1', 'j', 37); R(g, 151, 47, 2, 103, 'i');
      for (const yy of [74, 112]) { R(g, 148, yy, 44, 3, '1'); R(g, 149, yy, 42, 1, 'i'); }
      for (const lx of [158, 173]) { win(g, lx, 54, 9, 16, 'dark', 'j', lx, true); for (let y = 56; y < 69; y += 3) R(g, lx + 1, y, 7, 1, 'f'); }
      disc(g, 170, 92, 9, '1'); disc(g, 170, 92, 7, 'E'); disc(g, 169, 91, 5, 'D');
      for (let k = 0; k < 12; k++) { const t = k * Math.PI / 6; R(g, 170 + Math.round(Math.cos(t) * 6), 92 + Math.round(Math.sin(t) * 6), 1, 1, '9'); }
      line(g, 170, 92, 170, 87, '1'); line(g, 170, 92, 174, 93, '1');
      R(g, 168, 122, 4, 12, '1'); R(g, 169, 123, 2, 10, 'n');
      R(g, 146, 44, 48, 4, '1'); R(g, 147, 44, 46, 1, 'i');
      for (const px of [146, 190]) { R(g, px, 34, 4, 10, '1'); R(g, px + 1, 35, 2, 9, 'j'); poly(g, [[px, 34], [px + 2, 28], [px + 4, 34]], '1'); }
      poly(g, [[152, 44], [170, 0], [188, 44]], '1'); poly(g, [[155, 43], [170, 4], [185, 43]], '2'); poly(g, [[155, 43], [170, 4], [170, 43]], '3');
      for (let y = 10; y < 43; y += 4) { const hw = (y - 4) * 15 / 39; R(g, 170 - hw, y, hw * 2, 1, 'I'); }
      for (const [lx, ly] of [[164, 30], [174, 22]]) { poly(g, [[lx - 1, ly + 1], [lx + 2, ly - 5], [lx + 5, ly + 1]], '1'); R(g, lx + 1, ly - 2, 2, 3, 'n'); }
      R(g, 169, -8, 2, 12, '1'); R(g, 166, -5, 8, 2, '1');
      // ivy, the grass and a few stones in front
      for (let k = 0; k < 60; k++) { const x = [24, 150, 60][k % 3] + hsh(k, 41) * 22, y = 150 - Math.pow(hsh(41, k), 0.7) * [50, 70, 26][k % 3]; R(g, x, y, 2, 1, k % 4 ? 'i' : 'h'); R(g, x, y + 1, 1, 1, 'k'); }
      R(g, 0, 150, 210, 10, 'k'); for (let x = 0; x < 210; x += 2) R(g, x, 149 - (hsh(x, 7) < 0.4 ? 1 : 0), 1, 2, 'j');
      for (const [gx, gh] of [[46, 9], [100, 7], [132, 10], [200, 9]]) { R(g, gx - 1, 151 - gh, 8, gh, '1'); R(g, gx, 152 - gh, 6, gh - 1, '9'); R(g, gx, 152 - gh, 2, gh - 1, '8'); fill(g, '1'); g.beginPath(); g.arc(gx + 3, 151 - gh, 4, Math.PI, 0); g.fill(); fill(g, '9'); g.beginPath(); g.arc(gx + 3, 152 - gh, 3, Math.PI, 0); g.fill(); }
      air(g, 210, 160, '1', 0.24, 0.4);
    }, live(g, x, y, f) {
      const k = 0.7 + 0.3 * Math.sin(f / 9) * Math.sin(f / 23); glow(g, x + 73, y + 112, 12, 'n', 0.35 * k); glow(g, x + 24, y + 124, 7, 'n', 0.5 * k); glow(g, x + 170, y + 128, 6, 'n', 0.35 * k);
    } },
    { at: 0.5, p: 0.27, w: 170, h: 160, dy: 170, bake(g) {
      // the family mausoleum: a pediment over four columns on three steps, iron gates in the dark doorway, the family name
      // over it, urns at the corners, a small domed lantern on top with an angel; ivy in the joints, moss on the steps.
      const B = 154;
      for (let k = 0; k < 3; k++) { R(g, 18 + k * 6, B - 18 + k * 6, 134 - k * 12, 7, '1'); R(g, 19 + k * 6, B - 17 + k * 6, 132 - k * 12, 5, k % 2 ? '8' : '9'); R(g, 19 + k * 6, B - 17 + k * 6, 132 - k * 12, 1, 'E'); }
      R(g, 28, 70, 114, B - 88, '1'); R(g, 29, 71, 112, B - 89, '9'); for (let y = 76; y < B - 18; y += 6) R(g, 29, y, 112, 1, '2');
      R(g, 68, 88, 34, B - 106, '1'); fill(g, '1'); g.beginPath(); g.arc(85, 88, 17, Math.PI, 0); g.fill(); R(g, 70, 90, 30, B - 108, '0'); fill(g, '0'); g.beginPath(); g.arc(85, 90, 15, Math.PI, 0); g.fill();
      for (let x = 71; x < 100; x += 4) R(g, x, 84, 1, B - 102, '9'); R(g, 70, 104, 30, 1, '8'); R(g, 70, 96, 30, 1, '9'); disc(g, 85, 100, 3, '9');
      for (const x of [32, 52, 108, 128]) { R(g, x, 74, 11, B - 92, '1'); R(g, x + 1, 74, 9, B - 92, '8'); R(g, x + 1, 74, 3, B - 92, 'E'); R(g, x + 8, 74, 2, B - 92, '9'); R(g, x - 1, 70, 13, 5, '1'); R(g, x, 71, 11, 3, 'E'); R(g, x - 1, B - 22, 13, 4, '1'); R(g, x, B - 21, 11, 2, '8'); }
      R(g, 22, 60, 126, 11, '1'); R(g, 23, 61, 124, 9, '8'); R(g, 23, 61, 124, 2, 'E'); for (let x = 24; x < 146; x += 6) R(g, x, 67, 3, 2, '9');
      R(g, 60, 62, 50, 7, '1'); R(g, 61, 63, 48, 5, '9'); D_letter(g, 64, 62, 'V', 0, 'E'); D_letter(g, 72, 62, 'A', 0, 'E'); D_letter(g, 80, 62, 'N', 0, 'E'); D_letter(g, 88, 62, 'C', 0, 'E'); D_letter(g, 96, 62, 'E', 0, 'E');
      poly(g, [[16, 60], [85, 28], [154, 60]], '1'); poly(g, [[21, 58], [85, 31], [149, 58]], '8'); poly(g, [[27, 56], [85, 35], [143, 56]], '9'); poly(g, [[21, 58], [85, 31], [86, 34], [25, 58]], 'E');
      disc(g, 85, 48, 5, '1'); disc(g, 85, 48, 4, '8'); disc(g, 85, 48, 2, '9');
      R(g, 72, 16, 26, 14, '1'); R(g, 73, 17, 24, 13, '8'); for (let x = 75; x < 96; x += 5) { R(g, x, 19, 3, 8, '1'); }
      fill(g, '1'); g.beginPath(); g.arc(85, 17, 14, Math.PI, 0); g.fill(); fill(g, 'i'); g.beginPath(); g.arc(85, 17, 12, Math.PI, 0); g.fill(); fill(g, 'h'); g.beginPath(); g.arc(85, 17, 12, Math.PI, Math.PI * 1.4); g.fill();
      R(g, 83, -2, 5, 8, '1'); R(g, 84, -1, 3, 7, 'E'); disc(g, 85, -3, 2, '1'); disc(g, 85, -3, 1, 'E');
      poly(g, [[84, 0], [72, -10], [76, 2]], '1'); poly(g, [[83, 0], [74, -7], [77, 1]], 'D'); poly(g, [[87, 0], [98, -10], [94, 2]], '1'); poly(g, [[87, 0], [96, -7], [93, 1]], 'E');
      for (const ux of [20, 146]) { R(g, ux - 3, B - 26, 10, 8, '1'); R(g, ux - 2, B - 25, 8, 6, '8'); disc(g, ux + 2, B - 30, 6, '1'); disc(g, ux + 2, B - 30, 5, '8'); disc(g, ux + 1, B - 31, 2, 'E'); R(g, ux, B - 38, 4, 4, '1'); }
      for (let k = 0; k < 70; k++) { const x = [30, 130, 50][k % 3] + hsh(k, 41) * 16, y = B - 18 - Math.pow(hsh(41, k), 0.7) * [70, 60, 30][k % 3]; R(g, x, y, 2, 1, k % 4 ? 'i' : 'h'); }
      for (let x = 18; x < 152; x += 2) if (hsh(x, 9) < 0.4) R(g, x, B - 19, 1, 2, 'i');
      R(g, 0, B, 170, 6, 'k'); for (let x = 0; x < 170; x += 2) R(g, x, B - (hsh(x, 7) < 0.4 ? 1 : 0), 1, 2, 'j');
      air(g, 170, 160, '1', 0.32, 0.46);
    }, live(g, x, y, f) {
      const t = (f % 240) / 240, k = Math.sin(t * Math.PI); glow(g, x + 85 + Math.sin(f / 20) * 6, y + 120 - k * 18, 10, 'C', 0.4 * k); R(g, x + 84 + Math.sin(f / 20) * 6, y + 119 - k * 18, 2, 2, 'B');
    } },
    { at: 0.8, p: 0.27, w: 170, h: 140, dy: 168, bake(g) {
      // the gravedigger's cottage: a stone ground floor, a half-timbered upper floor jutting out over it, a tall chimney up
      // the gable, a lean-to shed with its tools; a wheelbarrow, a spade in a fresh mound. The window is lit: he's in.
      const GY = 136;
      R(g, 30, 96, 72, 40, '1'); bricks(g, 31, 97, 70, 39, '9', '1', '8', 3); R(g, 31, 97, 2, 39, '8');
      win(g, 40, 104, 14, 12, 'lit', '2', 2); R(g, 70, 106, 12, 30, '1'); R(g, 71, 107, 10, 29, 'f'); fill(g, '1'); g.beginPath(); g.arc(76, 107, 6, Math.PI, 0); g.fill(); fill(g, 'f'); g.beginPath(); g.arc(76, 108, 5, Math.PI, 0); g.fill(); R(g, 79, 120, 1, 2, 'n');
      R(g, 24, 62, 84, 34, '1'); R(g, 25, 63, 82, 32, 'E'); for (let k = 0; k < 4; k++) { R(g, 25 + k * 27, 63, 4, 32, 'e'); line(g, 27 + k * 27, 63, 27 + k * 27 + 14, 95, 'e', 2); } R(g, 25, 63, 82, 3, 'e'); R(g, 25, 92, 82, 3, 'e');
      for (let k = 0; k < 6; k++) R(g, 26 + k * 16, 95, 5, 3, '1');
      win(g, 34, 70, 10, 12, 'dark', 'e', 4); win(g, 86, 70, 10, 12, 'dark', 'e', 6);
      poly(g, [[14, 64], [64, 18], [118, 64]], '1'); poly(g, [[19, 63], [64, 21], [113, 63]], '2'); for (let y = 25; y < 63; y += 3) { const hw = (y - 21) * 49 / 42; R(g, 64 - hw, y, hw * 2, 1, 'I'); } poly(g, [[19, 63], [64, 21], [64, 25], [23, 63]], '3');
      R(g, 98, 4, 12, 44, '1'); bricks(g, 99, 5, 10, 43, 'd', '1', 'c', 5); R(g, 97, 2, 14, 3, '1'); R(g, 100, -2, 3, 4, '1'); R(g, 105, -1, 3, 3, '1');
      R(g, 100, 100, 40, 36, '1'); boards(g, 101, 101, 38, 35, 'e', 'f', true, 9); poly(g, [[98, 102], [140, 92], [142, 98], [100, 106]], '1');
      line(g, 108, 108, 108, 130, 'd'); R(g, 105, 128, 7, 4, '9'); line(g, 118, 106, 124, 130, 'd'); for (let k = 0; k < 4; k++) R(g, 121 + k, 128, 1, 4, '9'); disc(g, 132, 114, 4, '1'); disc(g, 132, 114, 3, 'F'); disc(g, 132, 114, 1, '1');
      fill(g, '1'); g.beginPath(); g.ellipse(18, 136, 15, 7, 0, Math.PI, 0); g.fill(); fill(g, 'e'); g.beginPath(); g.ellipse(18, 136, 13, 5, 0, Math.PI, 0); g.fill(); line(g, 16, 130, 22, 106, '1', 2); R(g, 19, 104, 6, 2, '1');
      poly(g, [[140, 126], [164, 122], [160, 132], [144, 132]], '1'); poly(g, [[142, 126], [162, 123], [159, 131], [145, 131]], '9'); disc(g, 146, 134, 3, '1'); line(g, 160, 124, 168, 116, '1');
      for (let k = 0; k < 40; k++) { const x = 30 + hsh(k, 71) * 14, y = GY - Math.pow(hsh(71, k), 0.7) * 30; R(g, x, y, 2, 1, k % 4 ? 'i' : 'h'); }
      R(g, 0, GY, 170, 4, 'k'); for (let x = 0; x < 170; x += 2) R(g, x, GY - (hsh(x, 7) < 0.4 ? 1 : 0), 1, 2, 'j');
      air(g, 170, 140, '1', 0.3, 0.44);
    }, live(g, x, y, f) {
      const k = 0.75 + 0.25 * Math.sin(f / 11); glow(g, x + 47, y + 110, 14, 'n', 0.4 * k);
      for (let i = 0; i < 6; i++) { const t = (f * 0.35 + i * 20) % 110; haze(g, x + 104 + t * 0.35 + Math.sin(t / 12) * 3, y + 2 - t * 0.5, 6 + t * 0.12, 5 + t * 0.08, '9', 0.3 * (1 - t / 110)); }
    } },
  ] },

  /* 14 MANOR HALLS: the house's grand rooms, falling in. The great staircase with its middle flight collapsed; the ballroom
     chandelier come down through the floor beside a broken grand piano; a wall blown open to the night garden. */
  halls: { layer: 'mid', items: [
    { at: 0.2, p: 0.44, w: 200, h: 170, dy: 212, bake(g) {
      // the great staircase: a flight sweeping up from the left to a landing on columns, a red runner on it, the banister
      // riding it with turned spindles down to a newel post and its lamp. It stands free in the gallery (no wall of its own:
      // a wall made it read as a box pasted on the hall, こあ 2026-12-16).
      R(g, 116, 102, 74, 58, '1'); for (let y = 104; y < 160; y += 2) R(g, 118, y, 70, 1, (y >> 1) % 3 ? '1' : 'f');   // the dark under the landing
      R(g, 114, 94, 76, 8, '1'); R(g, 115, 95, 74, 6, 'e'); R(g, 115, 95, 74, 1, 'd');
      for (const cx of [122, 176]) { R(g, cx, 102, 8, 58, '1'); R(g, cx + 1, 102, 6, 58, 'e'); R(g, cx + 1, 102, 2, 58, 'd'); R(g, cx - 1, 102, 10, 3, '1'); }
      for (let k = 0; k < 18; k++) { const sx = 8 + k * 6, sy = 156 - k * 3.4; R(g, sx, sy, 8, 6, '1'); R(g, sx + 1, sy, 7, 2, 'd'); R(g, sx + 1, sy + 2, 7, 3, 'f'); R(g, sx + 2, sy - 1, 6, 2, 'q'); R(g, sx + 2, sy + 1, 1, 1, 'n'); }
      poly(g, [[6, 168], [8, 162], [116, 100], [116, 108]], '1');
      for (let k = 0; k < 36; k++) { const bx = 10 + k * 3, by = 152 - k * 1.7; R(g, bx, by - 18, 1, 16, '1'); R(g, bx, by - 12, 1, 3, 'd'); }
      line(g, 8, 136, 116, 76, '1', 3); line(g, 8, 136, 116, 76, 'd');
      R(g, 116, 76, 74, 3, '1'); R(g, 116, 76, 74, 1, 'd'); for (let x = 118; x < 190; x += 4) R(g, x, 79, 1, 15, '1');
      R(g, 2, 136, 10, 30, '1'); R(g, 3, 137, 8, 29, 'e'); R(g, 3, 137, 2, 29, 'd'); disc(g, 7, 134, 5, '1'); disc(g, 7, 134, 4, 'e');
      R(g, 6, 110, 2, 22, '1'); disc(g, 7, 108, 3, '1'); disc(g, 7, 108, 2, 'l');
      air(g, 200, 170, '1', 0.3, 0.46);
    }, live(g, x, y, f) { const k = 0.8 + 0.2 * Math.sin(f / 7) * Math.sin(f / 19); glow(g, x + 7, y + 108, 16, 'n', 0.4 * k); } },
    { at: 0.5, p: 0.44, w: 210, h: 170, dy: 212, bake(g) {
      // the music corner of the ballroom: a parquet dais, the grand piano with its lid propped high and its stool, cheval
      // mirrors either side; the chandelier hangs above (drawn live).
      // two tall cheval mirrors on their stands either side of the piano (the room stands free: no wall behind it)
      for (const mx of [16, 164]) { R(g, mx + 4, 138, 3, 12, '1'); R(g, mx + 23, 138, 3, 12, '1'); R(g, mx, 148, 30, 3, '1'); R(g, mx + 1, 148, 28, 1, 'F');
        R(g, mx + 2, 40, 26, 100, '1'); fill(g, '1'); g.beginPath(); g.arc(mx + 15, 42, 13, Math.PI, 0); g.fill(); R(g, mx + 3, 41, 24, 98, 'n'); fill(g, 'n'); g.beginPath(); g.arc(mx + 15, 42, 12, Math.PI, 0); g.fill();
        R(g, mx + 5, 43, 20, 94, 'A'); fill(g, 'A'); g.beginPath(); g.arc(mx + 15, 43, 10, Math.PI, 0); g.fill(); R(g, mx + 5, 43, 5, 94, 'z'); for (let k = 0; k < 18; k++) R(g, mx + 10 + Math.round(k * 0.4), 46 + k * 2, 1, 1, 'x'); R(g, mx + 3, 41, 1, 98, 'm'); disc(g, mx + 15, 29, 2, 'm'); }
      R(g, 0, 150, 210, 20, '1'); boards(g, 0, 151, 210, 19, 'e', 'f', false, 3); R(g, 0, 151, 210, 1, 'd');
      poly(g, [[58, 110], [152, 110], [166, 102], [162, 124], [58, 124]], '1'); poly(g, [[60, 111], [150, 111], [163, 104], [160, 123], [60, 123]], '2'); R(g, 60, 111, 90, 1, '3');
      poly(g, [[62, 110], [150, 110], [126, 52]], '1'); poly(g, [[66, 109], [146, 109], [126, 56]], '2'); poly(g, [[66, 109], [126, 56], [127, 60], [72, 109]], '3'); line(g, 110, 110, 118, 72, 'n');
      R(g, 58, 124, 32, 5, '1'); for (let k = 0; k < 15; k++) R(g, 59 + k * 2, 125, 1, 3, k % 3 === 2 ? '1' : 'D');
      for (const lx of [64, 104, 146]) { R(g, lx, 128, 5, 22, '1'); R(g, lx + 1, 128, 3, 22, '2'); R(g, lx - 1, 146, 7, 4, '1'); R(g, lx, 147, 5, 2, 'n'); }
      R(g, 70, 138, 16, 5, '1'); R(g, 71, 138, 14, 2, 'q'); R(g, 72, 143, 2, 7, '1'); R(g, 82, 143, 2, 7, '1');
      air(g, 210, 170, '1', 0.3, 0.46);
    }, live(g, x, y, f) {
      const a = Math.sin(f / 46) * 0.06, cx = x + 105 + Math.sin(a) * 40, cy = y + 56;
      for (let k = 0; k < 10; k++) R(g, x + 105 + Math.sin(a) * k * 4, y + 6 + k * 4, 1, 3, k % 2 ? 'F' : 'n');
      fill(g, '1'); g.beginPath(); g.ellipse(cx, cy, 25, 6, 0, 0, Math.PI * 2); g.fill(); fill(g, 'F'); g.beginPath(); g.ellipse(cx, cy, 23, 4, 0, 0, Math.PI * 2); g.fill(); fill(g, 'n'); g.beginPath(); g.ellipse(cx, cy - 1, 21, 2, 0, Math.PI, Math.PI * 2); g.fill();
      for (let k = 0; k < 7; k++) { const t = k / 6, px = cx - 21 + t * 42, py = cy - 3 - Math.sin(t * Math.PI) * 2; R(g, px, py - 5, 1, 4, 'D'); R(g, px, py - 7, 1, 2, 'l'); glow(g, px, py - 7, 5, 'n', 0.35); }
      for (let k = 0; k < 9; k++) { const t = k / 8; R(g, cx - 20 + t * 40, cy + 5 + (k % 2) * 2, 1, 3, '6'); }
      glow(g, cx, cy, 34, 'n', 0.12);
      for (let k = 0; k < 3; k++) { const i = ((f >> 4) + k * 7) % 30; glow(g, cx - 20 + hsh(i, 9) * 40, cy + 6, 3, '6', 0.6); }
    } },
    { at: 0.8, p: 0.44, w: 190, h: 170, dy: 212, bake(g) {
      // the great fireplace: a marble chimneypiece on fluted columns, the iron grate with a low fire (drawn live), the hearth
      // slab, a gilt overmantel mirror, a bracket clock and candlesticks on the shelf. A shape that stands on its own.
      R(g, 50, 6, 90, 62, '1'); R(g, 51, 7, 88, 60, 'n'); R(g, 52, 8, 86, 58, 'm'); R(g, 54, 10, 82, 54, 'F'); R(g, 56, 12, 78, 50, 'A'); R(g, 56, 12, 12, 50, 'z');   // the overmantel mirror
      for (let k = 0; k < 20; k++) R(g, 70 + Math.round(k * 0.5), 16 + k * 2, 1, 1, 'x'); R(g, 51, 7, 88, 1, 'l'); poly(g, [[86, 6], [95, -2 + 2], [104, 6]], 'n'); disc(g, 95, 3, 2, 'm');
      R(g, 14, 66, 162, 8, '1'); R(g, 15, 67, 160, 5, 'E'); R(g, 15, 67, 160, 1, 'D'); R(g, 15, 72, 160, 1, '8');   // the mantel shelf
      for (const cx of [22, 148]) { R(g, cx, 74, 20, 80, '1'); R(g, cx + 1, 74, 18, 80, 'E'); R(g, cx + 1, 74, 3, 80, 'D'); R(g, cx + 16, 74, 3, 80, '8'); for (let k = 0; k < 4; k++) R(g, cx + 6 + k * 3, 80, 1, 66, '8'); R(g, cx - 2, 74, 24, 4, '1'); R(g, cx - 1, 75, 22, 2, 'E'); R(g, cx - 2, 150, 24, 4, '1'); R(g, cx - 1, 151, 22, 2, 'E'); }
      R(g, 42, 74, 106, 14, '1'); R(g, 42, 75, 106, 12, 'E'); R(g, 42, 75, 106, 1, 'D'); R(g, 42, 86, 106, 1, '8'); disc(g, 95, 81, 5, '1'); disc(g, 95, 81, 4, 'n'); disc(g, 95, 81, 2, 'm');   // the frieze and its cartouche
      R(g, 42, 88, 106, 66, '0'); R(g, 46, 92, 98, 62, '1'); for (let y = 96; y < 150; y += 6) for (let x = 48; x < 142; x += 10) R(g, x + ((y / 6) & 1) * 5, y, 8, 5, '0');   // the firebox, sooty brick
      R(g, 60, 136, 70, 4, '1'); for (let x = 62; x < 128; x += 5) R(g, x, 128, 2, 12, '1'); R(g, 60, 136, 70, 1, '9');   // the grate
      for (const ax of [54, 132]) { R(g, ax, 132, 4, 22, '1'); disc(g, ax + 2, 130, 3, '1'); disc(g, ax + 2, 130, 2, 'n'); }
      R(g, 6, 154, 178, 16, '1'); R(g, 7, 155, 176, 4, 'E'); R(g, 7, 155, 176, 1, 'D'); R(g, 7, 159, 176, 11, '8'); for (let x = 7; x < 183; x += 22) R(g, x, 159, 1, 11, '9');   // the hearth
      R(g, 84, 50, 22, 16, '1'); R(g, 85, 51, 20, 15, 'e'); R(g, 85, 51, 20, 1, 'd'); disc(g, 95, 58, 5, '1'); disc(g, 95, 58, 4, 'D'); line(g, 95, 58, 95, 55, '1'); line(g, 95, 58, 97, 59, '1'); R(g, 90, 48, 10, 2, 'n');   // the bracket clock
      for (const sx of [30, 158]) { R(g, sx - 3, 64, 7, 2, 'n'); R(g, sx - 1, 50, 3, 14, 'n'); R(g, sx - 1, 50, 1, 14, 'm'); R(g, sx - 3, 50, 7, 2, 'n'); R(g, sx, 42, 1, 8, 'D'); }
      for (const vx of [58, 126]) { R(g, vx - 4, 58, 9, 8, '1'); R(g, vx - 3, 58, 7, 7, 'z'); R(g, vx - 3, 58, 2, 7, 'x'); R(g, vx - 2, 56, 5, 2, '1'); }
      air(g, 190, 170, '1', 0.3, 0.46);
    }, live(g, x, y, f) {
      // the low fire: tongues of flame over the coals, a warm translucent glow on the hearth and the marble; the candles
      const k = 0.85 + 0.15 * Math.sin(f / 6) * Math.sin(f / 15);
      glow(g, x + 95, y + 130, 58 * k, 'o', 0.22); glow(g, x + 95, y + 134, 26, 'n', 0.45 * k);
      for (let i = 0; i < 9; i++) { const fx = x + 66 + i * 7, h = 6 + Math.abs(Math.sin(f / 5 + i * 1.7)) * 9 + (i % 3) * 2; poly(g, [[fx - 3, y + 136], [fx + 1 + Math.sin(f / 4 + i) * 1.5, y + 136 - h], [fx + 4, y + 136]], i % 2 ? 'o' : 'n'); R(g, fx, y + 132 - h * 0.3, 1, Math.max(1, h * 0.3), 'l'); }
      R(g, x + 62, y + 134, 66, 2, 'o'); for (let i = 0; i < 14; i++) if ((f + i * 7) % 13 < 9) R(g, x + 63 + i * 5, y + 134 + (i & 1), 2, 1, 'l');
      for (let i = 0; i < 3; i++) { const t = (f + i * 40) % 120; if (t < 60) R(g, x + 80 + i * 14 + Math.sin(t / 8 + i) * 3, y + 124 - t * 0.5, 1, 1, t < 30 ? 'l' : 'n'); }
      for (const sx of [30, 158]) { const fl = (f + sx) % 11 < 6; R(g, x + sx, y + 39, 1, 3, fl ? 'l' : 'n'); glow(g, x + sx, y + 40, fl ? 9 : 8, 'n', 0.35); }
    } },
  ] },

  /* 15 THE ATTIC: under the roof. A place where the roof has fallen in and the moon looks down through the rafters; a great
     dollhouse (the manor in small) toppled on its side and split open; the chimney stack crumbling, its bricks fallen out
     onto a crushed trunk and a rocking horse missing its head. */
  attic: { layer: 'mid', items: [
    { at: 0.2, p: 0.44, w: 200, h: 180, dy: 214, bake(g) {
      // under the roof slope, a dormer window with the moon in it; rafters and battens either side, and below it the attic's
      // keepings: a domed trunk, a dress form, a birdcage, a stack of hatboxes, a rolled rug.
      R(g, 0, 0, 200, 180, 'f'); for (let x = 0; x < 200; x += 4) R(g, x, 0, 1, 150, 'e');
      for (let k = 0; k < 6; k++) { const x0 = 6 + k * 36; line(g, x0, 0, x0 + 30, 150, '1', 6); line(g, x0 + 1, 0, x0 + 31, 150, 'e', 3); line(g, x0 + 1, 0, x0 + 31, 150, 'd'); }
      R(g, 56, 18, 88, 96, '1'); R(g, 58, 20, 84, 92, 'e'); R(g, 58, 20, 84, 4, 'd');
      fill(g, '1'); g.beginPath(); g.arc(100, 54, 32, Math.PI, 0); g.fill(); R(g, 68, 54, 64, 52, '1');
      fill(g, 'I'); g.beginPath(); g.arc(100, 54, 29, Math.PI, 0); g.fill(); R(g, 71, 54, 58, 50, 'I'); R(g, 71, 80, 58, 24, '1');
      for (let k = 0; k < 14; k++) R(g, 74 + hsh(k, 3) * 52, 30 + hsh(3, k) * 46, 1, 1, '6'); disc(g, 112, 46, 9, '6'); disc(g, 110, 44, 7, '7'); disc(g, 114, 48, 2, '6');
      R(g, 99, 26, 3, 80, '1'); R(g, 71, 64, 58, 3, '1'); R(g, 99, 26, 1, 80, 'e'); R(g, 71, 64, 58, 1, 'e');
      R(g, 64, 104, 72, 6, '1'); R(g, 65, 105, 70, 2, 'd');
      R(g, 0, 150, 200, 30, '1'); boards(g, 0, 151, 200, 29, 'e', 'f', false, 7); R(g, 0, 151, 200, 1, 'd');
      R(g, 30, 128, 40, 24, '1'); R(g, 31, 129, 38, 22, 'e'); R(g, 31, 136, 38, 2, 'F'); R(g, 31, 146, 38, 2, 'F'); fill(g, '1'); g.beginPath(); g.ellipse(50, 129, 20, 7, 0, Math.PI, 0); g.fill(); fill(g, 'd'); g.beginPath(); g.ellipse(50, 129, 18, 5, 0, Math.PI, 0); g.fill(); R(g, 48, 134, 4, 4, 'n');
      R(g, 143, 112, 2, 38, '1'); fill(g, '1'); g.beginPath(); g.ellipse(144, 118, 11, 14, 0, 0, Math.PI * 2); g.fill(); fill(g, 'E'); g.beginPath(); g.ellipse(144, 118, 9, 12, 0, 0, Math.PI * 2); g.fill(); fill(g, 'D'); g.beginPath(); g.ellipse(141, 115, 5, 8, 0, 0, Math.PI * 2); g.fill(); R(g, 138, 148, 12, 2, '1');
      for (let k = 0; k < 3; k++) { R(g, 160 + k, 148 - (k + 1) * 9, 22 - k * 2, 9, '1'); R(g, 161 + k, 149 - (k + 1) * 9, 20 - k * 2, 7, ['q', 'v', 'z'][k]); R(g, 161 + k, 149 - (k + 1) * 9, 20 - k * 2, 1, ['p', 'u', 'y'][k]); }
      line(g, 100, 110, 100, 116, '1'); fill(g, '1'); g.beginPath(); g.arc(100, 128, 10, Math.PI, 0); g.fill(); R(g, 90, 128, 21, 12, '1'); for (let x = 91; x < 110; x += 3) R(g, x, 120, 1, 19, 'F'); R(g, 90, 138, 21, 2, 'F');
      R(g, 4, 140, 24, 10, '1'); R(g, 5, 141, 22, 8, 'q'); for (let x = 7; x < 26; x += 4) R(g, x, 141, 1, 8, 'r'); disc(g, 6, 145, 4, '1'); disc(g, 6, 145, 3, 'q');
      air(g, 200, 180, '1', 0.18, 0.36);
    }, live(g, x, y, f) {
      H.shaft(g, x + 72, x + 128, y + 60, x + 60, x + 170, y + 176, '5', 0.14);
      for (let i = 0; i < 12; i++) { const t = (f * 0.2 + i * 17) % 100; R(g, x + 74 + i * 7 + Math.sin(t / 9 + i) * 4, y + 76 + t, 1, 1, '6'); }
    } },
    { at: 0.5, p: 0.44, w: 190, h: 150, dy: 212, bake(g) {
      // the dollhouse: the manor in small, on a low table, its front swung open on the rooms (tiny beds, a staircase, a
      // kitchen range, a lamp lit in one of them), a little porch, chimneys, a slate roof; a toy soldier and a ball beside it.
      R(g, 20, 124, 150, 6, '1'); R(g, 21, 125, 148, 3, 'd'); for (const lx of [26, 158]) { R(g, lx, 130, 6, 20, '1'); R(g, lx + 1, 130, 4, 20, 'e'); }
      R(g, 40, 50, 110, 74, '1'); R(g, 41, 51, 108, 72, 'r');
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const rx = 44 + c * 35, ry = 54 + r * 23; R(g, rx, ry, 32, 20, '1'); R(g, rx + 1, ry + 1, 30, 18, ['G', 'E', 'b', 'a', 'D'][(r * 3 + c) % 5]); R(g, rx + 1, ry + 14, 30, 5, 'd'); }
      R(g, 48, 62, 10, 6, '1'); R(g, 49, 63, 8, 3, 'E'); R(g, 49, 61, 3, 3, 'D');                  // a bed
      for (let k = 0; k < 6; k++) R(g, 82 + k * 4, 87 - k * 3, 5, 2, 'f');                        // a stair
      R(g, 116, 94, 12, 10, '1'); R(g, 117, 95, 10, 4, '9'); R(g, 118, 92, 3, 2, '1');              // a range
      R(g, 72, 60, 1, 6, '1'); R(g, 70, 66, 5, 3, 'n');                                              // the lamp
      R(g, 120, 58, 14, 10, '1'); R(g, 121, 59, 12, 8, 'z');                                          // a picture
      poly(g, [[34, 52], [95, 18], [156, 52]], '1'); poly(g, [[39, 50], [95, 21], [151, 50]], '2'); for (let y = 25; y < 50; y += 3) { const hw = (y - 21) * 56 / 29; R(g, 95 - hw, y, hw * 2, 1, 'I'); }
      for (const cx of [62, 128]) { R(g, cx, 20, 8, 20, '1'); R(g, cx + 1, 21, 6, 19, 'd'); R(g, cx - 1, 18, 10, 3, '1'); }
      R(g, 150, 52, 34, 70, '1'); R(g, 151, 53, 32, 68, 'q'); R(g, 151, 53, 2, 68, 'p');                 // the front, swung open
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { R(g, 156 + c * 14, 60 + r * 20, 9, 12, '1'); R(g, 157 + c * 14, 61 + r * 20, 7, 10, '2'); }
      R(g, 6, 136, 6, 14, '1'); R(g, 7, 137, 4, 6, 'q'); R(g, 7, 133, 4, 4, '1'); R(g, 7, 134, 4, 2, 'b'); R(g, 7, 143, 4, 6, 'A');
      disc(g, 182, 144, 6, '1'); disc(g, 182, 144, 5, 'p'); R(g, 177, 143, 10, 2, 'E');
      R(g, 0, 148, 190, 2, '1');
      air(g, 190, 150, '1', 0.22, 0.4);
    }, live(g, x, y, f) {
      const k = 0.7 + 0.3 * Math.sin(f / 13); glow(g, x + 72, y + 67, 9, 'n', 0.45 * k); R(g, x + 71, y + 66, 2, 2, 'l');
    } },
    { at: 0.8, p: 0.44, w: 170, h: 180, dy: 214, bake(g) {
      // the chimney stack rising through the attic from the floor to the roof, a little iron stove set against it with its
      // pipe, embers glowing; beside it a strapped trunk, a rocking horse on its bow rockers, a coal scuttle.
      R(g, 0, 0, 170, 180, 'f'); for (let x = 0; x < 170; x += 4) R(g, x, 0, 1, 150, 'e');
      for (let k = 0; k < 5; k++) { const x0 = -10 + k * 40; line(g, x0, 0, x0 + 30, 150, '1', 6); line(g, x0 + 1, 0, x0 + 31, 150, 'e', 3); }
      R(g, 56, 0, 48, 152, '1'); bricks(g, 57, 0, 46, 152, 'd', '1', 'c', 11); R(g, 57, 0, 3, 152, 'c');
      for (const yy of [40, 90]) { R(g, 54, yy, 52, 4, '1'); R(g, 55, yy, 50, 2, 'c'); }
      R(g, 62, 108, 36, 40, '1'); R(g, 63, 109, 34, 38, '2'); R(g, 63, 109, 34, 2, '3'); R(g, 70, 116, 20, 16, '1'); R(g, 71, 117, 18, 14, 'e');
      for (let x = 72; x < 88; x += 3) R(g, x, 118, 1, 12, '1'); R(g, 66, 146, 4, 6, '1'); R(g, 90, 146, 4, 6, '1'); R(g, 76, 96, 8, 12, '1'); R(g, 77, 96, 6, 12, '3');
      R(g, 0, 150, 170, 30, '1'); boards(g, 0, 151, 170, 29, 'e', 'f', false, 9); R(g, 0, 151, 170, 1, 'd');
      R(g, 6, 124, 42, 26, '1'); R(g, 7, 125, 40, 24, 'e'); R(g, 7, 125, 40, 2, 'd'); for (const sx of [14, 38]) { R(g, sx, 125, 3, 24, 'f'); R(g, sx, 136, 3, 2, 'F'); } R(g, 25, 132, 4, 4, 'n');
      fill(g, '1'); g.beginPath(); g.ellipse(134, 150, 26, 6, 0, Math.PI, 0); g.fill(); fill(g, 'd'); g.beginPath(); g.ellipse(134, 150, 24, 4, 0, Math.PI, 0); g.fill();
      R(g, 120, 126, 30, 12, '1'); R(g, 121, 127, 28, 10, 'E'); for (let k = 0; k < 6; k++) R(g, 123 + k * 4, 129 + (k % 2) * 3, 2, 2, '1');
      R(g, 144, 112, 10, 18, '1'); R(g, 145, 113, 8, 16, 'E'); R(g, 150, 108, 8, 8, '1'); R(g, 151, 109, 6, 5, 'E'); R(g, 144, 112, 4, 12, 'q');
      R(g, 152, 112, 1, 1, '1'); R(g, 124, 138, 2, 8, '1'); R(g, 144, 138, 2, 8, '1'); R(g, 121, 126, 4, 3, 'q');
      R(g, 108, 136, 10, 14, '1'); R(g, 109, 137, 8, 13, '2'); R(g, 109, 137, 8, 2, '9');
      air(g, 170, 180, '1', 0.16, 0.34);
    }, live(g, x, y, f) {
      const k = 0.6 + 0.4 * Math.sin(f / 17); glow(g, x + 80, y + 124, 14, 'o', 0.4 * k); R(g, x + 72, y + 126, 16, 3, k > 0.7 ? 'n' : 'o');
      for (let i = 0; i < 4; i++) { const t = ((f * 0.3 + i * 25) % 100) / 100; haze(g, x + 80 + Math.sin(t * 6 + i) * 3, y + 92 - t * 60, 2 + t * 4, 2 + t * 3, '9', 0.18 * (1 - t)); }
    } },
  ] },

  /* 16 HAUNTED MANOR: the grounds before the house. The lodge at the gate, its arch split and one tower down; the glass
     conservatory, its iron ribs bare and the panes smashed, a dead palm through the roof; and, beside the house itself for
     the whole fight, the family's folly tower, broken off half way. */
  manor: { layer: 'far', items: [
    { at: 0.25, p: 0.28, w: 190, h: 150, dy: 178, bake(g) {
      // the lodge at the gate: two round gate towers with pointed slate caps and weathervanes, a Gothic arch between them with
      // the family crest, iron gates standing ajar, a lit window in the left tower where the lodge-keeper sits up.
      for (const [tx, seed] of [[10, 3], [134, 5]]) {
        R(g, tx, 50, 46, 100, '1'); bricks(g, tx + 1, 51, 44, 99, '3', '2', '4', seed); R(g, tx + 1, 51, 6, 99, '4'); R(g, tx + 38, 51, 7, 99, '2');
        R(g, tx - 2, 46, 50, 5, '1'); R(g, tx - 1, 47, 48, 2, '4'); for (let x = tx - 1; x < tx + 46; x += 4) R(g, x, 49, 2, 3, '1');
        poly(g, [[tx - 4, 46], [tx + 23, 2], [tx + 50, 46]], '1'); poly(g, [[tx, 45], [tx + 23, 6], [tx + 46, 45]], '2'); poly(g, [[tx, 45], [tx + 23, 6], [tx + 23, 45]], '3');
        for (let y = 12; y < 45; y += 4) { const hw = (y - 6) * 23 / 39; R(g, tx + 23 - hw, y, hw * 2, 1, 'I'); }
        R(g, tx + 22, -4, 2, 8, '1'); poly(g, [[tx + 24, -4], [tx + 31, -2], [tx + 24, 0]], '9');
        win(g, tx + 18, 90, 10, 16, seed === 3 ? 'lit' : 'dark', '3', seed, true); R(g, tx + 6, 120, 4, 10, '1'); R(g, tx + 36, 120, 4, 10, '1'); }
      R(g, 56, 60, 78, 90, '1'); bricks(g, 57, 61, 76, 89, '3', '2', '4', 9);
      fill(g, '1'); g.beginPath(); g.moveTo(66, 150); g.lineTo(66, 98); g.quadraticCurveTo(66, 74, 95, 66); g.quadraticCurveTo(124, 74, 124, 98); g.lineTo(124, 150); g.fill();
      fill(g, 'I'); g.beginPath(); g.moveTo(69, 150); g.lineTo(69, 98); g.quadraticCurveTo(69, 77, 95, 70); g.quadraticCurveTo(121, 77, 121, 98); g.lineTo(121, 150); g.fill();
      for (let x = 70; x < 92; x += 4) R(g, x, 92, 1, 58, '9'); R(g, 70, 100, 22, 1, '8'); R(g, 70, 120, 22, 1, '8');
      for (let k = 0; k < 6; k++) R(g, 100 + k * 5, 94 + k * 2, 1, 56 - k * 2, '9'); line(g, 100, 102, 124, 112, '8');
      R(g, 54, 56, 82, 5, '1'); R(g, 55, 57, 80, 2, '4'); for (let x = 55; x < 135; x += 6) R(g, x, 52, 4, 5, '1');
      disc(g, 95, 62, 8, '1'); disc(g, 95, 62, 7, 'v'); R(g, 91, 58, 8, 8, 'n'); R(g, 92, 59, 6, 6, 'v'); R(g, 94, 60, 2, 4, 'n');
      for (let k = 0; k < 60; k++) { const x = [12, 140][k % 2] + hsh(k, 41) * 16, y = 150 - Math.pow(hsh(41, k), 0.7) * 60; R(g, x, y, 2, 1, k % 4 ? 'i' : 'h'); }
      R(g, 0, 148, 190, 2, 'k');
      air(g, 190, 150, '1', 0.24, 0.42);
    }, live(g, x, y, f) { const k = 0.7 + 0.3 * Math.sin(f / 10); glow(g, x + 33, y + 96, 10, 'n', 0.4 * k); } },
    { at: 0.55, p: 0.28, w: 210, h: 130, dy: 172, bake(g) {
      // the glasshouse: a long low house of glass on a brick base, iron ribs and glazing bars, a domed middle with a lantern on
      // top and a weathervane; inside, palms and ferns pressing at the glass, a lamp left burning among them.
      R(g, 4, 104, 202, 26, '1'); bricks(g, 5, 105, 200, 25, 'd', '1', 'c', 13); R(g, 4, 102, 202, 3, '1'); R(g, 5, 103, 200, 1, '8');
      R(g, 6, 56, 198, 46, '1'); R(g, 7, 57, 196, 45, 'A');
      for (let k = 0; k < 14; k++) { const px = 22 + k * 13 + hsh(k, 7) * 6, h0 = 20 + hsh(7, k) * 24; line(g, px, 102, px + (hsh(k, 2) - 0.5) * 6, 102 - h0, 'j', 2); for (let j = 0; j < 4; j++) { const a = -Math.PI / 2 + (j - 1.5) * 0.7; line(g, px, 102 - h0, px + Math.cos(a) * 10, 102 - h0 + Math.sin(a) * 6 + 6, 'i', 1); } }
      for (let x = 7; x < 203; x += 3) for (let y = 57; y < 102; y += 2) if (hsh(x >> 2, y >> 2) < 0.3) R(g, x, y, 1, 1, 'z');
      for (let x = 6; x < 205; x += 10) R(g, x, 56, 1, 46, '1'); for (const yy of [70, 86]) R(g, 6, yy, 198, 1, '1');
      poly(g, [[0, 58], [30, 40], [180, 40], [210, 58]], '1'); poly(g, [[4, 57], [31, 42], [179, 42], [206, 57]], 'A'); for (let x = 12; x < 200; x += 10) line(g, x, 57, 30 + (x - 12) * 150 / 188, 42, '1');
      for (let k = 0; k < 20; k++) R(g, 34 + k * 7, 44 + (k % 3), 3, 1, 'y');
      fill(g, '1'); g.beginPath(); g.arc(105, 42, 34, Math.PI, 0); g.fill(); fill(g, 'A'); g.beginPath(); g.arc(105, 42, 32, Math.PI, 0); g.fill();
      fill(g, 'z'); g.beginPath(); g.arc(105, 42, 32, Math.PI, Math.PI * 1.35); g.lineTo(105, 42); g.fill();
      for (let k = 1; k < 8; k++) { const a = Math.PI + k * Math.PI / 8; line(g, 105, 42, 105 + Math.cos(a) * 32, 42 + Math.sin(a) * 32, '1'); } for (const r of [14, 24]) { for (let a = Math.PI; a < Math.PI * 2; a += 0.02) R(g, 105 + Math.cos(a) * r, 42 + Math.sin(a) * r, 1, 1, '1'); }
      R(g, 98, 0, 14, 10, '1'); R(g, 99, 1, 12, 8, 'z'); for (let x = 101; x < 110; x += 3) R(g, x, 1, 1, 8, '1'); poly(g, [[96, 2], [105, -6], [114, 2]], '1'); R(g, 104, -10, 2, 6, '1');
      R(g, 0, 128, 210, 2, 'k');
      air(g, 210, 130, '1', 0.22, 0.4);
    }, live(g, x, y, f) {
      for (let k = 0; k < 3; k++) { const i = ((f >> 5) + k * 11) % 40, gx = x + 8 + hsh(i, 2) * 194, gy = y + 58 + hsh(2, i) * 40; glow(g, gx, gy, 4, '6', 0.5); }
      const k = 0.75 + 0.25 * Math.sin(f / 12); glow(g, x + 140, y + 90, 12, 'n', 0.35 * k); R(g, x + 139, y + 88, 2, 3, 'l');
    } },
    { at: 0.97, p: 0.28, w: 80, h: 170, dy: 176, stay: 4, bake(g) {
      // the family's folly: a tall round tower of dark stone with a crenellated crown on corbels, a spiral of slit windows,
      // a lit room near the top, a little turret clinging to its side, ivy up one flank.
      R(g, 14, 34, 52, 136, '1'); bricks(g, 15, 35, 50, 135, '2', '1', '3', 17); R(g, 15, 35, 8, 135, '3'); R(g, 56, 35, 9, 135, 'I');
      for (let k = 0; k < 6; k++) { const wx = 24 + (k % 3) * 12, wy = 150 - k * 20; R(g, wx, wy, 3, 9, '1'); R(g, wx + 1, wy + 1, 1, 7, '0'); }
      win(g, 34, 104, 10, 16, 'lit', '2', 4, true);
      R(g, 8, 28, 64, 7, '1'); R(g, 9, 29, 62, 3, '3'); for (let x = 10; x < 70; x += 6) { R(g, x, 35, 3, 4, '1'); } for (let x = 8; x < 72; x += 10) { R(g, x, 18, 6, 11, '1'); R(g, x + 1, 19, 4, 9, '3'); R(g, x + 1, 19, 4, 1, '4'); }
      R(g, 58, 60, 16, 40, '1'); R(g, 59, 61, 14, 39, '2'); poly(g, [[56, 60], [66, 42], [76, 60]], '1'); poly(g, [[59, 59], [66, 45], [73, 59]], 'I'); poly(g, [[60, 100], [72, 100], [66, 110]], '1');
      R(g, 64, 70, 2, 6, '1');
      R(g, 39, 4, 2, 14, '1'); poly(g, [[41, 4], [50, 6], [41, 9]], 'q');
      for (let k = 0; k < 90; k++) { const x = 14 + hsh(k, 51) * 16, y = 170 - Math.pow(hsh(51, k), 0.8) * 110; R(g, x, y, 2, 1, k % 4 ? 'i' : 'h'); }
      air(g, 80, 170, '1', 0.24, 0.42);
    }, live(g, x, y, f) { const k = 0.7 + 0.3 * Math.sin(f / 9); glow(g, x + 39, y + 112, 9, 'n', 0.4 * k); } },
  ] },
};

// a marquee letter in the arcade font, tilted by rot (drawn with D.text onto whatever D draws on: game.js switches it while baking)
function D_letter(g, x, y, ch, rot, c) {
  g.save(); g.translate(Math.round(x), Math.round(y)); if (rot) g.rotate(rot);
  BB.D.text(ch, 0, 0, c || 'D', { sh: false });
  g.restore();
}

// the mist the pieces stand in, so they settle into the scene instead of floating on it (こあ 2026-12-16): a band of fog
// over the foot of each piece that thickens downwards, soft drifting banks along its top edge, and for a room-sized piece
// (the indoor 'mid' layer) its two sides fade into the gloom too
const FOG = { clock: '1', ferris: 'H', stars: '4', pier: '3', storm: '3', grave: '9', halls: '1', attic: '1', manor: '3' };
function fogBand(g, x, y, it, c, room, f, seed) {
  const [r, gg, b] = BB.RGB[c || '3'], col = a => `rgba(${r},${gg},${b},${a})`, w = it.w, h = it.h, fh = Math.round(h * (room ? 0.3 : 0.36)), top = y + h - fh;
  const a1 = room === 'side' ? 0.78 : room ? 0.6 : 0.62;
  let gr = g.createLinearGradient(0, top, 0, y + h); gr.addColorStop(0, col(0)); gr.addColorStop(0.55, col(a1 * 0.6)); gr.addColorStop(1, col(a1));
  g.fillStyle = gr; const ed = 34, ga = g.globalAlpha;                                // feathered at both ends, so the bank has no edge
  for (let sx = -ed; sx < w + ed; sx += 2) { const e = Math.min(1, (sx + ed) / (ed * 2), (w + ed - sx) / (ed * 2)); g.globalAlpha = ga * e * e * (3 - 2 * e); g.fillRect(x + sx, top, 2, fh); }
  g.globalAlpha = ga;
  for (let k = 0; k < Math.ceil(w / 26) + 1; k++) { const px = x + 6 + ((k * 26 + f * (0.12 + hsh(k, seed) * 0.1) + hsh(seed, k) * 26) % (w - 12)), py = top + fh * (0.25 + hsh(k + 3, seed) * 0.35);
    haze(g, px, py, 16 + hsh(k, seed + 5) * 12, 5 + hsh(seed + 5, k) * 4, c || '3', room ? 0.28 : 0.24); }
  if (room === 'side') for (const [x0, d] of [[x, 1], [x + w, -1]]) { const gs = g.createLinearGradient(x0, 0, x0 + d * 26, 0); gs.addColorStop(0, col(0.85)); gs.addColorStop(1, col(0)); g.fillStyle = gs; g.fillRect(d > 0 ? x0 : x0 - 26, y, 26, h); }
}

const BAKED = {};
function piece(th, i) {
  const key = th + i; if (BAKED[key]) return BAKED[key];
  const it = PIECES[th].items[i], [c, g] = canvas(it.w, it.h), old = BB.D.use(g); it.bake(g); if (it.over) it.over(g); BB.D.use(old);
  return (BAKED[key] = c);
}
// where a piece is on the screen now (left, top), or null when it is off
function place(game, th, i) {
  const S = game.S, L = game.L, it = PIECES[th].items[i];
  const run = L.bossX || L.goal || 3000;
  let x = SW / 2 - it.w / 2 + (it.at * run - game.bgX() - 60) * it.p;   // (at: where in the run it stands square in the middle of the view)
  if (it.stay != null && x < it.stay) x = it.stay;
  if (x > SW + 2 || x + it.w < -2) return null;
  return [Math.round(x), Math.round(it.dy - it.h - S.cam.y * it.p)];
}
return {
  has(th) { return !!PIECES[th]; },
  draw(game, g, th, layer) {
    const P = PIECES[th]; if (!P || P.layer !== layer) return;
    const f = game.S.frame;
    P.items.forEach((it, i) => { const at = place(game, th, i); if (!at) return; if (it.under) it.under(g, at[0], at[1], f); g.drawImage(piece(th, i), at[0], at[1]); if (it.live) it.live(g, at[0], at[1], f); fogBand(g, at[0], at[1], it, FOG[th], P.layer === 'mid' && (th === 'attic' ? 'side' : 'open'), f, i); });
  },
  PIECES,
};
};
})();
