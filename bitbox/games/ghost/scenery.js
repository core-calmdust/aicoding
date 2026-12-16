/* GHOST TRAIN — the set pieces a ride passes (claude/bitbox-ghost-spec.md §14.1).
   こあ 2026-12-16「ステージの背景の書き込み・作り込みをもっと強めて…先に進む楽しみ（ツェッペリンで導入した考え）…建物はメタスラ的な
   潰れた感じを大いに導入」: every stage from 7 on passes three big pieces of the closed park, one early, one mid-way, one late,
   each a ruin in the Metal Slug way (sagging, split, caved in, propped, spilling rubble), drawn in the stage's own colours and
   darker than anything that moves. A piece stands square in the middle of the view when the cart is at `at` (a share of the
   run to the station, or to the boss) and crosses at p × the scroll (the far ones crawl, the near ones sweep by). The still parts are baked
   once; lamps, sparks, a swinging cabin and the like are drawn live on top. A piece with `stay` stops at that screen x and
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
      // the case: tall walnut, leaning a little, split open down the front
      poly(g, [[22, 176], [26, 30], [94, 22], [100, 176]], '1'); poly(g, [[24, 176], [28, 32], [92, 25], [97, 176]], 'e');
      poly(g, [[24, 176], [28, 32], [40, 31], [38, 176]], 'd');   // the lit side
      for (let y = 40; y < 170; y += 12) R(g, 30, y, 64, 1, 'f');
      // the hood: a broken pediment, one horn snapped off and lying at the foot
      poly(g, [[18, 34], [60, 6], [104, 26], [102, 34]], '1'); poly(g, [[22, 32], [60, 9], [99, 27], [98, 32]], 'f'); poly(g, [[22, 32], [60, 9], [62, 13], [26, 32]], 'd');
      R(g, 56, 2, 8, 8, '1'); R(g, 57, 3, 6, 6, 'F'); R(g, 58, 4, 2, 2, 'm');   // the finial (bent)
      // the dial: cracked glass, the numerals rubbed, the hands stopped, the whole face hanging askew from one hinge
      g.save(); g.translate(60, 58); g.rotate(0.22);
      disc(g, 0, 0, 25, '1'); disc(g, 0, 0, 23, 'F'); disc(g, 0, 0, 21, 'E'); disc(g, -2, -2, 18, 'D');
      for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; R(g, Math.round(Math.cos(t) * 17), Math.round(Math.sin(t) * 17), i % 3 ? 1 : 2, i % 3 ? 1 : 2, '9'); }
      line(g, 0, 0, -7, -12, '1', 2); line(g, 0, 0, 12, 5, '1'); disc(g, 0, 0, 2, 'F');
      for (const [a, l] of [[0.5, 20], [2.2, 15], [4.0, 18], [5.4, 12]]) line(g, 0, 0, Math.cos(a) * l, Math.sin(a) * l, '8');
      g.restore();
      // the split: the case has burst; gears spill out of it down to the floor
      poly(g, [[56, 90], [66, 88], [70, 176], [48, 176]], '1');
      gear(g, 60, 112, 12, 10, 0.3, 'F', 'm'); gear(g, 50, 138, 9, 8, 1.1, 'n', 'm'); gear(g, 72, 150, 7, 7, 0.4, 'F', 'l');
      // the trunk door torn off and leaning against the foot, its glass gone
      poly(g, [[96, 176], [104, 110], [118, 112], [112, 176]], '1'); poly(g, [[98, 175], [105, 113], [116, 115], [110, 175]], 'd'); poly(g, [[101, 170], [106, 120], [113, 122], [108, 170]], '1');
      // planks and splinters, a heap of rubble, cogs and springs
      beam(g, 2, 160, 40, 172, 4, 'd', 'c', 'f'); beam(g, 78, 166, 116, 156, 3, 'e', 'd', '1');
      rubble(g, 60, 176, 110, 14, ['d', 'e', 'f', 'F', '1'], 7);
      for (let i = 0; i < 6; i++) disc(g, 14 + i * 18, 172 - (i % 2) * 3, 2, 'n');
      crack(g, 34, 40, 60, '1', 3); crack(g, 84, 34, 40, '1', 5);
      air(g, 120, 176, '1', 0.34, 0.5);
    }, live(g, x, y, f) {
      // the pendulum hangs out of the split, snapped from its rod, swinging slowly on what is left
      const a = Math.sin(f / 50) * 0.18, px = x + 62, py = y + 96;
      line(g, px, py, px + Math.sin(a) * 34, py + Math.cos(a) * 34, '9');
      disc(g, Math.round(px + Math.sin(a) * 38), Math.round(py + Math.cos(a) * 38), 5, 'F'); disc(g, Math.round(px + Math.sin(a) * 38) - 1, Math.round(py + Math.cos(a) * 38) - 1, 3, 'n');
    } },
    { at: 0.5, p: 0.42, w: 220, h: 150, dy: 214, bake(g) {
      // the back wall: plaster fallen off in patches to the brick
      R(g, 0, 0, 220, 150, 'f'); bricks(g, 8, 12, 80, 60, 'e', 'f', 'd', 3, '1'); bricks(g, 140, 30, 60, 40, 'e', 'f', 'd', 9, '1');
      for (const [x0, y0, w0] of [[8, 12, 80], [140, 30, 60]]) for (let k = 0; k < w0; k++) R(g, x0 + k, y0 - 1 + Math.round(Math.sin(k * 0.9) * 1.5), 1, 2, 'd');
      tear(g, 0, 8, 220, 4, 4, 2);
      // the mezzanine: posts, a rail with spindles; the left half's floor has broken and hangs down to the hall floor
      for (const x of [6, 110, 212]) { R(g, x, 40, 6, 110, '1'); R(g, x + 1, 40, 4, 110, 'e'); R(g, x + 1, 40, 1, 110, 'd'); }
      R(g, 108, 52, 114, 6, '1'); R(g, 109, 53, 112, 4, 'd'); R(g, 109, 53, 112, 1, 'c');      // the floor that still holds
      R(g, 108, 30, 114, 3, '1'); for (let x = 112; x < 220; x += 6) { R(g, x, 33, 2, 19, '1'); R(g, x, 33, 1, 19, 'e'); }   // its rail
      poly(g, [[110, 54], [14, 140], [10, 150], [26, 150], [112, 62]], '1'); poly(g, [[108, 56], [16, 141], [24, 148], [110, 61]], 'd');   // the broken half
      for (let k = 0; k < 7; k++) { const t = k / 7; line(g, 110 - t * 92, 56 + t * 86, 110 - t * 92 + 4, 52 + t * 86, 'e'); }
      beam(g, 20, 40, 70, 120, 4, 'e', 'd', '1');              // a joist come down with it
      for (let x = 14; x < 100; x += 6) { const yy = 34 + Math.round(Math.abs(x - 50) * 0.12) + ((x * 7) % 5); R(g, x, yy, 2, 14 - ((x * 3) % 5), '1'); }   // the old rail, sagging
      // on the floor that holds: a workbench with a vice and a lamp, cuckoo clocks on the wall above it
      R(g, 150, 64, 56, 4, '1'); R(g, 151, 64, 54, 3, 'e'); R(g, 154, 68, 3, 18, '1'); R(g, 200, 68, 3, 18, '1');
      for (const [cx, cy, s] of [[130, 20, 0], [176, 14, 1], [196, 22, 0]]) { poly(g, [[cx - 8, cy], [cx, cy - 8], [cx + 8, cy]], '1'); R(g, cx - 6, cy, 12, 12, '1'); R(g, cx - 5, cy, 10, 11, 'd'); disc(g, cx, cy + 5, 3, s ? '9' : 'E'); }
      // what slid off: a cuckoo clock, a stool, a drawer of parts, spilled at the foot of the slope
      rubble(g, 40, 150, 70, 10, ['d', 'e', 'f', '1'], 4);
      R(g, 60, 136, 12, 12, '1'); R(g, 61, 137, 10, 10, 'd'); disc(g, 66, 141, 3, 'E');
      for (let i = 0; i < 8; i++) disc(g, 80 + i * 4, 147 - (i & 1), 1, 'n');
      air(g, 220, 150, '1', 0.3, 0.48);
    }, live(g, x, y, f) {
      // the bench lamp, swinging a little on its flex, lit
      const a = Math.sin(f / 40) * 0.12, lx = x + 178 + Math.sin(a) * 18, ly = y + 52 + Math.cos(a) * 18;
      line(g, x + 178, y + 34, lx, ly - 3, '1'); poly(g, [[lx - 4, ly], [lx, ly - 4], [lx + 4, ly]], '9');
      glow(g, lx, ly + 2, 22, 'n', 0.35); glow(g, lx, ly + 1, 6, 'l', 0.6);
    } },
    { at: 0.8, p: 0.42, w: 200, h: 170, dy: 214, bake(g) {
      // the spring room: an iron drum split open, the mainspring sprung out of it in a wild uncoiling band
      R(g, 0, 40, 200, 130, 'f'); bricks(g, 0, 40, 200, 70, 'e', 'f', 'd', 21, '1'); tear(g, 0, 50, 200, 36, 6, 9);
      // a high window, one pane out, the moon's light through it
      win(g, 140, 56, 24, 30, 'smash', 'F', 4, true);
      // the drum, riveted, cracked through and gaping
      disc(g, 70, 110, 46, '1'); disc(g, 70, 110, 44, '9'); disc(g, 66, 106, 40, '8'); disc(g, 70, 110, 30, '1');
      for (let i = 0; i < 24; i++) { const t = i * Math.PI / 12; R(g, 70 + Math.round(Math.cos(t) * 41), 110 + Math.round(Math.sin(t) * 41), 1, 1, '1'); }
      poly(g, [[100, 76], [118, 96], [112, 122], [96, 110]], '1');   // the burst-out section
      // the spring: a thick band spiralling out of the drum and across the floor, loose, its end curled
      fill(g, 'F'); let px = 70, py = 110;
      for (let t = 0; t < 26; t += 0.04) { const r = 6 + t * 3.4, a = t; const x = 70 + Math.cos(a) * r * (t > 14 ? 1.25 : 1), yy = 110 + Math.sin(a) * r * 0.8; if (yy > 168 || x < 2 || x > 198) continue; if (t > 8 || r < 30) { R(g, x, yy, 3, 3, '1'); R(g, x, yy, 2, 2, t > 12 ? 'n' : 'F'); } px = x; py = yy; }
      // the floor and a heap of brick, a fallen iron girder
      R(g, 0, 160, 200, 10, 'f'); rubble(g, 160, 168, 80, 20, ['e', 'd', 'f', '1'], 13);
      beam(g, 110, 130, 196, 158, 5, '9', '8', '1'); for (let x = 116; x < 194; x += 8) R(g, x, 132 + Math.round((x - 110) * 0.33), 1, 1, '1');
      air(g, 200, 170, '1', 0.28, 0.5);
    }, live(g, x, y, f) {
      // moonlight down through the broken window, and sparks off a frayed cable now and then
      H.shaft(g, x + 141, x + 163, y + 58, x + 120, x + 190, y + 168, '5', 0.14);
      const k = f % 90; if (k < 14) { for (let i = 0; i < 5; i++) { const t = k + i * 2; R(g, x + 186 + Math.sin(i * 2.1) * t * 0.6, y + 60 + t * t * 0.08, 1, 1, i % 2 ? 'l' : '7'); } glow(g, x + 186, y + 60, 6, 'l', 0.5 * (1 - k / 14)); }
      line(g, x + 186, y + 40, x + 186, y + 60, '1');
    } },
  ] },

  /* 9 FERRIS WHEEL: the far side of the fair, gone to ruin. The great entrance arch with its marquee slumped; a second, older
     wheel that came down and lies against its own tower; the funhouse with its clown face caved in. */
  ferris: { layer: 'far', items: [
    { at: 0.18, p: 0.3, w: 200, h: 140, dy: 150, bake(g) {
      // two piers of brick (the right one broken off half way), an arch between that has dropped at one end
      for (const [x, top, seed] of [[10, 30, 1], [160, 70, 2]]) { R(g, x, top, 30, 140 - top, '1'); bricks(g, x + 1, top + 1, 28, 139 - top, 'H', 'I', 'v', seed, '0'); R(g, x + 1, top + 1, 4, 139 - top, 'v'); }
      tear(g, 160, 66, 190, 78, 4, 5);
      // the arch: a deck with a row of bulbs, broken at the right and slumped onto the stump
      poly(g, [[8, 30], [150, 24], [176, 82], [168, 86], [142, 40], [8, 44]], '1'); poly(g, [[10, 32], [148, 27], [172, 82], [146, 38], [10, 42]], 'u'); poly(g, [[10, 32], [148, 27], [149, 30], [10, 35]], 's');
      // the marquee letters: F U N F A I R, some fallen off and lying in the grass, one hanging by a wire
      const L = 'FUNFAIR'; for (let i = 0; i < 7; i++) { if (i === 3 || i === 5 || i === 6) continue; const lx = 24 + i * 15, ly = 33 - Math.round(lx * 0.04); R(g, lx - 2, ly - 2, 11, 11, '1'); R(g, lx - 1, ly - 1, 9, 9, 'r'); D_letter(g, lx, ly, L[i], i === 4 ? 0.25 : 0, 'm'); }
      D_letter(g, 74, 128, 'F', 0.6, 'n'); D_letter(g, 120, 132, 'I', -0.4, 'n');
      // a ticket booth under the arch, its roof caved, boards across the window
      R(g, 60, 80, 50, 60, '1'); R(g, 61, 82, 48, 58, 'v'); boards(g, 61, 82, 48, 58, 'v', 'H', true, 3);
      poly(g, [[54, 82], [86, 62], [116, 84], [104, 86], [86, 74], [60, 86]], '1'); poly(g, [[57, 82], [86, 65], [112, 83], [86, 72], [60, 84]], 'q');
      win(g, 72, 94, 26, 16, 'board', 'H', 2);
      rubble(g, 150, 140, 70, 18, ['H', 'v', 'I', '1'], 8); rubble(g, 30, 140, 40, 8, ['H', 'v', '1'], 2);
      air(g, 200, 140, 'I', 0.2, 0.45);
    }, live(g, x, y, f) {
      // the few bulbs on the deck that still work flicker; the hanging A swings
      for (let i = 0; i < 14; i++) { const bx = x + 14 + i * 10, by = y + 31 - Math.round(i * 0.4); const on = hsh(i, f >> 3) < (i % 4 === 1 ? 0.2 : 0.75) && i !== 9 && i !== 13; R(g, bx, by, 2, 2, on ? 'l' : '2'); if (on) glow(g, bx + 1, by + 1, 5, 'n', 0.35); }
      const a = Math.sin(f / 36) * 0.2, hx = x + 116, hy = y + 40; line(g, hx, hy, hx + Math.sin(a) * 12, hy + 12, '9'); R(g, Math.round(hx + Math.sin(a) * 12) - 5, hy + 11, 11, 11, '1'); D_letter(g, Math.round(hx + Math.sin(a) * 12) - 4, hy + 12, 'F', a, 'm');
    } },
    { at: 0.5, p: 0.3, w: 230, h: 160, dy: 160, bake(g) {
      // the tower that held it, one leg buckled
      line(g, 150, 160, 120, 50, '1', 4); line(g, 151, 160, 121, 50, '2', 2); line(g, 190, 160, 160, 80, '1', 4); line(g, 191, 160, 161, 80, '2', 2);
      for (let k = 0; k < 6; k++) line(g, 148 - k * 5, 150 - k * 18, 186 - k * 5, 150 - k * 13, '2');
      // the wheel: come off its axle and fallen back against the tower, lying tilted (seen as a slanted ellipse), its rim
      // bent flat where it hit the ground and a few spokes snapped
      const T = -0.42, P = (a, r) => { const u = Math.cos(a) * r, v = Math.sin(a) * r * 0.5; return [100 + u * Math.cos(T) - v * Math.sin(T), 96 + u * Math.sin(T) + v * Math.cos(T)]; };
      for (let a = 0; a < Math.PI * 2; a += 0.008) { const dent = a > 1.2 && a < 2.1 ? Math.sin((a - 1.2) / 0.9 * Math.PI) * 12 : 0; const [x, y] = P(a, 72 - dent); R(g, x, y, 2, 2, a > Math.PI ? '3' : '2'); const [x2, y2] = P(a, 64 - dent); R(g, x2, y2, 1, 1, '2'); }
      for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9; if (i === 4 || i === 11 || i === 12) continue; const [x0, y0] = P(a, 6), [x1, y1] = P(a, 64); line(g, x0, y0, x1, y1, i % 2 ? '2' : '3'); }
      for (const a of [4 * Math.PI / 9, 11 * Math.PI / 9]) { const [x0, y0] = P(a, 6), [x1, y1] = P(a, 30); line(g, x0, y0, x1, y1, '3'); }   // stubs of the snapped ones
      { const [hx, hy] = P(0, 0); disc(g, hx, hy, 7, '1'); disc(g, hx, hy, 5, '3'); disc(g, hx - 1, hy - 1, 2, '4'); }
      // the cabins: most fallen, lying crushed in the grass; a few still on the rim
      for (const [cx, cy, rot] of [[30, 150, 0.4], [70, 154, -0.2], [118, 152, 0.9], [200, 150, -0.6]]) { g.save(); g.translate(cx, cy); g.rotate(rot); R(g, -9, -8, 18, 12, '1'); R(g, -8, -7, 16, 10, 'q'); R(g, -6, -5, 12, 4, '1'); R(g, -8, -7, 16, 1, 'p'); g.restore(); }
      for (const a of [3.6, 4.4, 5.6]) { const [cx, cy] = P(a, 72); R(g, cx - 7, cy + 2, 14, 10, '1'); R(g, cx - 6, cy + 3, 12, 8, 'u'); R(g, cx - 4, cy + 5, 8, 3, '1'); }
      rubble(g, 110, 160, 220, 12, ['2', '3', '1', 'H'], 6);
      air(g, 230, 160, 'I', 0.22, 0.5);
    }, live(g, x, y, f) {
      // one cabin still hangs from the top of the rim by a single arm and swings
      const a = Math.sin(f / 44) * 0.35, px = x + 154, py = y + 58;
      const cx = px + Math.sin(a) * 18, cy = py + Math.cos(a) * 18; line(g, px, py, cx, cy - 6, '9');
      g.save(); g.translate(Math.round(cx), Math.round(cy)); g.rotate(a * 0.6); R(g, -8, -6, 16, 12, '1'); R(g, -7, -5, 14, 10, 'q'); R(g, -5, -3, 10, 4, '1'); R(g, -7, -5, 14, 1, 'p'); g.restore();
      if ((f % 200) < 6) glow(g, px, py, 6, 'l', 0.4);   // a spark at the strained arm
    } },
    { at: 0.8, p: 0.3, w: 190, h: 150, dy: 150, bake(g) {
      // the funhouse: boarded front, a roof that has fallen in, and the big clown face over the door, split and half crumbled
      R(g, 10, 60, 170, 90, '1'); boards(g, 12, 62, 166, 88, 'v', 'H', true, 8);
      for (let x = 12; x < 178; x += 10) R(g, x, 62, 5, 88, 'u');                  // painted stripes, faded
      air(g, 190, 150, 'H', 0.25, 0.25);
      poly(g, [[4, 62], [40, 30], [70, 50], [96, 40], [130, 64], [186, 62], [186, 66], [4, 66]], '1'); poly(g, [[8, 62], [40, 34], [68, 54], [96, 44], [126, 64], [182, 63], [8, 64]], 'q');
      tear(g, 120, 40, 190, 56, 5, 4);
      // the face: a round head of plaster, the left half gone to the lath, a big grin round the door
      disc(g, 70, 78, 36, '1'); disc(g, 70, 78, 34, 'E'); disc(g, 66, 74, 30, 'D');
      poly(g, [[36, 78], [50, 52], [60, 62], [52, 86], [62, 110], [40, 104]], '1'); for (let y = 58; y < 106; y += 3) R(g, 40, y, 18, 1, 'f');
      disc(g, 58, 70, 6, '1'); disc(g, 84, 70, 6, '1');                               // eye holes (lit live)
      disc(g, 70, 84, 4, 'q');                                                          // the nose
      poly(g, [[48, 96], [70, 108], [92, 96], [86, 112], [70, 122], [54, 112]], '1'); poly(g, [[52, 98], [70, 110], [88, 98], [84, 110], [70, 118], [56, 110]], 'r');
      R(g, 62, 114, 16, 36, '1'); R(g, 63, 116, 14, 34, '0');                          // the door in the mouth
      crack(g, 80, 50, 30, '9', 7); crack(g, 96, 66, 26, '9', 3);
      rubble(g, 30, 150, 60, 14, ['E', 'D', '9', '1'], 3); rubble(g, 150, 150, 70, 16, ['u', 'H', 'q', '1'], 5);
      win(g, 140, 84, 20, 22, 'smash', 'H', 6);
      air(g, 190, 150, 'I', 0.2, 0.42);
    }, live(g, x, y, f) {
      // its eyes glow on and off (something lives in there)
      const k = 0.5 + 0.5 * Math.sin(f / 30); if (k > 0.2) for (const ex of [58, 84]) { glow(g, x + ex, y + 70, 10, 'C', 0.35 * k); R(g, x + ex - 1, y + 69, 3, 2, 'B'); }
    } },
  ] },

  /* 10 STAR COASTER: up in the sky the park's old space rides drift on lumps of rock and cloud. An observatory on a floating
     rock, its dome caved; a coaster loop snapped in half, a car stuck at the top; the rocket ride nosed into a cloud bank. */
  stars: { layer: 'far', items: [
    { at: 0.18, p: 0.22, w: 160, h: 150, dy: 176, bake(g) {
      // the rock: a lumpy island, lit from the moon at the right, its underside tapering to a point with roots and chains
      poly(g, [[10, 80], [40, 70], [100, 66], [150, 76], [140, 96], [100, 120], [80, 146], [62, 118], [26, 98]], '1');
      poly(g, [[13, 80], [40, 73], [100, 69], [146, 78], [137, 95], [99, 118], [80, 141], [63, 116], [28, 96]], '3');
      poly(g, [[100, 69], [146, 78], [137, 95], [99, 118]], '4'); for (let i = 0; i < 20; i++) R(g, 30 + hsh(i, 2) * 100, 82 + hsh(2, i) * 30, 3, 1, '2');
      for (const [x0, l] of [[50, 30], [76, 40], [110, 22]]) for (let k = 0; k < l; k++) R(g, x0 + Math.round(Math.sin(k / 4) * 2), 100 + k, 1, 1, '2');
      // the observatory: a stone drum with arched windows, its dome caved in, the telescope poking out askew
      R(g, 50, 40, 60, 32, '1'); bricks(g, 51, 41, 58, 30, '4', '3', '5', 4, '1');
      win(g, 58, 50, 8, 12, 'lit', '3', 1, true); win(g, 92, 50, 8, 12, 'dark', '3', 2, true);
      fill(g, '1'); g.beginPath(); g.arc(80, 41, 31, Math.PI, 0); g.fill(); fill(g, '4'); g.beginPath(); g.arc(80, 41, 29, Math.PI, 0); g.fill();
      for (let k = 0; k < 6; k++) line(g, 52 + k * 11, 41, 80, 13, '3');
      poly(g, [[66, 14], [98, 22], [104, 38], [90, 30], [72, 40], [62, 30]], '1');             // the cave-in
      beam(g, 70, 36, 110, 4, 5, '9', '8', '1'); disc(g, 110, 4, 4, '8');                     // the telescope, askew
      rubble(g, 80, 74, 80, 8, ['4', '3', '5', '1'], 3);
      air(g, 160, 150, 'I', 0.18, 0.4);
    }, live(g, x, y, f) {
      // stardust trickles off the rock's edge like a waterfall, and glitters
      for (let i = 0; i < 14; i++) { const t = (f * 0.6 + i * 9) % 70; R(g, x + 140 + Math.sin(i) * 2, y + 80 + t, 1, 2, t < 30 ? '6' : '5'); }
      glow(g, x + 62, y + 56, 10, 'n', 0.3);
    } },
    { at: 0.5, p: 0.22, w: 200, h: 170, dy: 172, bake(g) {
      // a great vertical loop, snapped: its left half still stands on its trestle, the right half has dropped and twisted
      const C = (a, r) => [100 + Math.cos(a) * r, 80 + Math.sin(a) * r];
      for (let a = Math.PI * 0.5; a < Math.PI * 1.62; a += 0.01) { const [x, y] = C(a, 62); R(g, x, y, 3, 3, '1'); R(g, x, y, 2, 2, '5'); const [x2, y2] = C(a, 54); R(g, x2, y2, 2, 2, '3'); }
      for (let a = Math.PI * 0.6; a < Math.PI * 1.6; a += 0.22) { const [x0, y0] = C(a, 54), [x1, y1] = C(a, 62); line(g, x0, y0, x1, y1, '3'); }
      // the broken right half: hanging down, zigzag
      let px = C(-0.32 * Math.PI, 62)[0], py = C(-0.32 * Math.PI, 62)[1];
      for (let k = 0; k < 40; k++) { const x = px + 1, yy = py + 1.6 + Math.sin(k / 3) * 0.8; R(g, x, yy, 3, 3, '1'); R(g, x, yy, 2, 2, '5'); px = x; py = yy; }
      // trestle under it: tall legs, crossed braces (one leg bent, one broken off short)
      for (const [x, top, bot] of [[60, 120, 170], [100, 142, 170], [140, 128, 158]]) { R(g, x, top, 3, bot - top, '1'); R(g, x, top, 2, bot - top, '3'); }
      for (let y = 126; y < 168; y += 10) { line(g, 60, y, 100, y + 8, '2'); line(g, 100, y, 60, y + 8, '2'); }
      // the car stuck at the top of the loop, upside down
      const [cx, cy] = C(-Math.PI * 0.5, 62); g.save(); g.translate(cx, cy + 4); R(g, -10, 0, 20, 8, '1'); R(g, -9, 1, 18, 6, 'q'); R(g, -9, 1, 18, 1, 'p'); R(g, -7, 7, 3, 3, '9'); R(g, 4, 7, 3, 3, '9'); g.restore();
      // a cloud bank swallowing the foot of it
      for (let i = 0; i < 12; i++) disc(g, 10 + i * 17, 166 - (i % 3) * 4, 12 + (i % 2) * 4, '3');
      for (let i = 0; i < 12; i++) disc(g, 8 + i * 17, 162 - (i % 3) * 4, 9, '4');
      air(g, 200, 170, 'I', 0.2, 0.32);
    }, live(g, x, y, f) {
      // a red warning lamp blinks on the top of the trestle
      if ((f >> 4) & 1) { R(g, x + 99, y + 141, 3, 2, 'p'); glow(g, x + 100, y + 141, 8, 'p', 0.5); }
    } },
    { at: 0.8, p: 0.22, w: 210, h: 160, dy: 150, bake(g) {
      // the rocket ride: a central mast (bent), its arms broken, one rocket nosed down into a cloud island
      line(g, 100, 150, 112, 30, '1', 5); line(g, 101, 150, 113, 30, '3', 3); disc(g, 112, 28, 7, '1'); disc(g, 112, 28, 5, '4');
      for (const [ax, ay] of [[60, 50], [168, 40]]) { line(g, 112, 30, ax, ay, '1', 3); line(g, 112, 30, ax, ay, '3'); }
      line(g, 112, 30, 150, 80, '1', 3); line(g, 112, 30, 150, 80, '3');
      // the ride's round deck, cracked across and dropped at one side, its rail bent; the ticket hut beside it, roof gone
      fill(g, '1'); for (let y = -9; y <= 9; y++) { const w = Math.sqrt(1 - (y / 10) ** 2) * 50; g.fillRect(Math.round(104 - w), 124 + y + Math.round((y < 0 ? 0 : 0)), Math.round(w * 2), 1); }
      for (let y = -8; y <= 8; y++) { const w = Math.sqrt(1 - (y / 9) ** 2) * 48; R(g, 104 - w, 124 + y, w * 2, 1, y < -2 ? '4' : '3'); }
      poly(g, [[104, 114], [150, 120], [154, 140], [110, 134]], '1'); poly(g, [[106, 116], [148, 121], [151, 138], [111, 133]], '2');   // the dropped piece
      for (let k = 0; k < 14; k++) { const a = Math.PI + k * Math.PI / 13, rx = 104 + Math.cos(a) * 50, ry = 124 + Math.sin(a) * 9; R(g, rx, ry - 6 + (k > 9 ? k - 9 : 0), 1, 6, '5'); }
      for (let x = 56; x < 154; x++) { const a = Math.acos(Math.max(-1, Math.min(1, (x - 104) / 50))); R(g, x, 124 - Math.sin(a) * 9 - 6 + (x > 140 ? (x - 140) * 0.5 : 0), 1, 1, '5'); }
      R(g, 160, 96, 30, 28, '1'); bricks(g, 161, 97, 28, 26, '3', '2', '4', 6, '1'); tear(g, 158, 98, 192, 92, 4, 3); win(g, 168, 104, 12, 10, 'smash', '2', 5);
      // a rocket hanging from the left arm, tilted; one crashed nose first into the cloud at the right
      const rocket = (x, y, rot) => { g.save(); g.translate(x, y); g.rotate(rot); poly(g, [[-6, -14], [0, -24], [6, -14], [6, 10], [-6, 10]], '1'); poly(g, [[-5, -14], [0, -22], [5, -14], [5, 9], [-5, 9]], 'D'); R(g, -5, -6, 10, 3, 'q'); disc(g, 0, -2, 2, 'y'); poly(g, [[-6, 4], [-11, 12], [-6, 10]], 'q'); poly(g, [[6, 4], [11, 12], [6, 10]], 'q'); g.restore(); };
      line(g, 60, 50, 56, 74, '9'); rocket(56, 96, 0.3);
      rocket(158, 120, 2.7);
      // the cloud island it has crashed into, debris on its top
      for (let i = 0; i < 9; i++) disc(g, 120 + i * 11, 142 - Math.abs(i - 4) * 2, 11 + (i % 2) * 3, '3');
      for (let i = 0; i < 9; i++) disc(g, 118 + i * 11, 138 - Math.abs(i - 4) * 2, 8, '4');
      rubble(g, 150, 136, 50, 8, ['D', 'q', '3', '1'], 5);
      // the sign on a pole: ROCKET, letters missing
      R(g, 26, 70, 4, 80, '1'); R(g, 2, 59, 54, 14, '1'); R(g, 3, 60, 52, 12, 'I'); for (let x = 4; x < 54; x += 4) R(g, x, 60, 2, 1, '2');
      air(g, 210, 160, 'I', 0.18, 0.35);
    }, live(g, x, y, f) {
      // the neon sign buzzes: some letters on, some dead, one flickering
      const word = 'ROCKET'; for (let i = 0; i < 6; i++) { const on = i === 2 ? hsh(f >> 2, 3) < 0.5 : i !== 4; if (!on) continue; D_letter(g, x + 5 + i * 8, y + 62, word[i], 0, 's'); }
      glow(g, x + 29, y + 66, 22, 't', 0.25);
      // smoke from the crashed rocket's tail
      for (let i = 0; i < 6; i++) { const t = (f * 0.4 + i * 14) % 80; haze(g, x + 164 + t * 0.2, y + 104 - t, 8 + t * 0.15, 6 + t * 0.1, '9', 0.25 * (1 - t / 80)); }
    } },
  ] },
};

// a marquee letter in the arcade font, tilted by rot (drawn with D.text onto whatever D draws on: game.js switches it while baking)
function D_letter(g, x, y, ch, rot, c) {
  g.save(); g.translate(Math.round(x), Math.round(y)); if (rot) g.rotate(rot);
  BB.D.text(ch, 0, 0, c || 'D', { sh: false });
  g.restore();
}

const BAKED = {};
function piece(th, i) {
  const key = th + i; if (BAKED[key]) return BAKED[key];
  const it = PIECES[th].items[i], [c, g] = canvas(it.w, it.h), old = BB.D.use(g); it.bake(g); BB.D.use(old);
  return (BAKED[key] = c);
}
// where a piece is on the screen now (left, top), or null when it is off
function place(game, th, i) {
  const S = game.S, L = game.L, it = PIECES[th].items[i];
  const run = L.bossX || L.goal || 3000;
  let x = SW / 2 - it.w / 2 + (it.at * run - S.cam.x - 60) * it.p;   // (at: where in the run it stands square in the middle of the view)
  if (it.stay != null && x < it.stay) x = it.stay;
  if (x > SW + 2 || x + it.w < -2) return null;
  return [Math.round(x), Math.round(it.dy - it.h - S.cam.y * it.p)];
}
return {
  has(th) { return !!PIECES[th]; },
  draw(game, g, th, layer) {
    const P = PIECES[th]; if (!P || P.layer !== layer) return;
    const f = game.S.frame;
    P.items.forEach((it, i) => { const at = place(game, th, i); if (!at) return; g.drawImage(piece(th, i), at[0], at[1]); if (it.live) it.live(g, at[0], at[1], f); });
  },
  PIECES,
};
};
})();
