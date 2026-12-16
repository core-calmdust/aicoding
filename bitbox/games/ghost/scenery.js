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


/* ---------------- the painter's kit (こあ 2026-12-16「メタスラ的な遠景（ラインで縁取りしない）…ディティール感を求めます」) ----------------
   A piece is painted into a buffer of (ramp, level) per pixel rather than straight into colours: each material is a ramp of
   palette colours from its shadow to its light, and every stroke sets a level on it. Lighting is then done on the levels
   (the moon's side of every shape a step up, the far side and the ground a step down, a little grain), and the levels are
   resolved to the ramp's colours through a 4×4 ordered dither. So no shape is outlined in black: a form reads by its own
   light and shade, as in an arcade background painted on a dark sky. */
const RAMPS = {
  stone: ['I', '2', '3', '4', '5', '6'],      // cool night stone
  grey: ['I', '2', '9', '8', 'E', 'D'],       // pale stone, plaster, marble
  slate: ['0', 'I', '2', '3', '4'],           // roof slates, iron
  wood: ['0', 'f', 'e', 'd', 'c', 'G'],       // timber, planks
  brick: ['0', 'f', 'e', 'd', 'c'],           // brick, terracotta
  red: ['f', 'r', 'q', 'p', 's'],             // painted red
  plum: ['0', 'I', 'H', 'v', 'u', 'w'],       // dusky purple paint
  green: ['0', 'k', 'j', 'i', 'h', 'g'],      // moss, ivy, painted green
  sea: ['0', 'I', 'A', 'z', 'y', 'x'],        // water, glass, teal paint
  brass: ['f', 'F', 'n', 'm', 'l'],           // brass, gold leaf
  lamp: ['e', 'o', 'n', 'm', 'l', 'D'],       // a lit window, a flame
  iron: ['0', 'I', '2', '9', '8'],            // dark iron, rails
  cream: ['9', 'F', 'E', 'D', '7'],           // cream paint, canvas
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
function Kit(w, h) {
  const N = w * h, RM = new Int8Array(N).fill(-1), LV = new Float32Array(N), names = Object.keys(RAMPS), rid = n => names.indexOf(n);
  const at = (x, y) => (x | 0) + (y | 0) * w, inb = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const K = {
    w, h,
    // set one pixel; v is the level on the ramp (0 = its darkest)
    px(x, y, r, v) { x = Math.round(x); y = Math.round(y); if (!inb(x, y)) return; const i = at(x, y); RM[i] = rid(r); LV[i] = v; },
    lift(x, y, dv) { x = Math.round(x); y = Math.round(y); if (!inb(x, y)) return; const i = at(x, y); if (RM[i] >= 0) LV[i] += dv; },
    has(x, y) { return inb(x, y) && RM[at(x, y)] >= 0; },
    clear(x, y) { if (inb(x, y)) RM[at(x, y)] = -1; },
    // a rectangle at level v, or v(x, y) a function of the place (x, y inside the rectangle, 0..w-1, 0..h-1)
    rect(x, y, ww, hh, r, v) { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) K.px(x + i, y + j, r, typeof v === 'function' ? v(i, j, ww, hh) : v); },
    // add dv to the levels already painted in a rectangle (a shadow, a recess, a sunlit band)
    shade(x, y, ww, hh, dv) { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) K.lift(x + i, y + j, typeof dv === 'function' ? dv(i, j, ww, hh) : dv); },
    poly(pts, r, v) {
      let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      for (let y = Math.round(y0); y < Math.round(y1); y++) {
        const yc = y + 0.5, xs = [];
        for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
        xs.sort((p, q) => p - q); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) K.px(x, y, r, typeof v === 'function' ? v(x, y) : v);
      }
    },
    cut(pts) { let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } for (let y = Math.round(y0); y < Math.round(y1); y++) { const yc = y + 0.5, xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((p, q) => p - q); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) K.clear(x, y); } },
    ell(cx, cy, rx, ry, r, v, a0, a1) { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { if ((x * x) / (rx * rx) + (y * y) / (ry * ry) > 1) continue; if (a0 != null) { const a = Math.atan2(y, x); if (a < a0 || a > a1) continue; } K.px(cx + x, cy + y, r, typeof v === 'function' ? v(x / rx, y / ry) : v); } },
    line(x0, y0, x1, y1, r, v, wd) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); wd = wd || 1; for (let i = 0; i <= n; i++) { const t = i / n; for (let k = 0; k < wd; k++) for (let m = 0; m < wd; m++) K.px(x0 + (x1 - x0) * t + k, y0 + (y1 - y0) * t + m, r, typeof v === 'function' ? v(t, k) : v); } },
    // a lit cylinder: levels from bright on the left (lightK) to dark on the right
    cyl(x, y, ww, hh, r, lo, hi) { K.rect(x, y, ww, hh, r, (i) => { const u = i / Math.max(1, ww - 1); return lo + (hi - lo) * Math.max(0, Math.cos((u - 0.3) * 2.2)); }); },

    /* ---- materials ---- */
    // brick: courses 4 high, bricks 8 long, each brick a shade of its own, the mortar a step down, the top edge of a brick a step up
    bricks(x, y, ww, hh, r, v, seed) {
      for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) {
        const row = ((j) / 4) | 0, off = (row & 1) * 4, bi = ((i + off) / 8) | 0, bx = (i + off) % 8, by = j % 4;
        if (!K.has(x + i, y + j) && r == null) continue;
        let lv = v + (hsh(bi + seed, row * 7 + seed) - 0.5) * 0.9;
        if (by === 3 || bx === 7) lv = v - 1.1; else if (by === 0) lv += 0.45; else if (bx === 0) lv += 0.25;
        K.px(x + i, y + j, r, lv);
      }
    },
    // dressed stone: blocks of irregular length in courses, chiselled edges, a few stained
    stones(x, y, ww, hh, r, v, seed, ch, cw) {
      ch = ch || 7; cw = cw || 12;
      for (let j = 0; j < hh; j++) { const row = (j / ch) | 0, by = j % ch; let edge = 0, bi = 0; const shift = Math.floor(hsh(row, seed) * cw);
        for (let i = 0; i < ww; i++) { const u = i + shift, len = cw + Math.floor(hsh(bi, row + seed) * 6) - 3; if ((u - edge) >= len) { edge = u; bi++; }
          const bx = u - edge; let lv = v + (hsh(bi + seed * 3, row) - 0.5) * 0.8 + (hsh(i + seed, j) - 0.5) * 0.35;
          if (by === ch - 1 || bx === 0) lv = v - 1.2; else if (by === 0 || bx === 1) lv += 0.55; else if (by === ch - 2) lv -= 0.3;
          K.px(x + i, y + j, r, lv); } }
    },
    // boards: planks of width pw (vertical when v), grain lines, knots, nail heads, a few planks of another age
    planks(x, y, ww, hh, r, v, vert, seed, pw) {
      pw = pw || 5;
      for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) { const a = vert ? i : j, b = vert ? j : i, pi = (a / pw) | 0, pa = a % pw;
        let lv = v + (hsh(pi, seed) - 0.5) * 0.9; if (pa === pw - 1) lv = v - 1.1; else if (pa === 0) lv += 0.4;
        if (hsh(pi * 31 + ((b / 3) | 0), seed) < 0.12 && pa > 0 && pa < pw - 1) lv -= 0.4;          // grain
        if ((b + pi * 13) % 23 === 0 && pa === 2) lv += 0.9;                                    // a nail head
        K.px(x + i, y + j, r, lv); }
    },
    // roof tiles or slates: rows of overlapping scallops, each lit on its upper lip and shadowed under the row above
    tiles(x, y, ww, hh, r, v, seed, tw, th) {
      tw = tw || 6; th = th || 4;
      for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) { const row = (j / th) | 0, off = (row & 1) * (tw >> 1), ti = ((i + off) / tw) | 0, tx = (i + off) % tw, ty = j % th;
        let lv = v + (hsh(ti, row + seed) - 0.5) * 0.8; if (ty === 0) lv -= 1.0; else if (ty === 1) lv += 0.5; if (tx === 0) lv -= 0.6;
        if (hsh(ti * 7 + seed, row) < 0.03) continue;                                           // a tile missing (the dark under it shows)
        K.px(x + i, y + j, r, lv); }
    },
    // riveted plates: panels with a lit top edge and a rivet row (a bright head over a dark tail)
    plates(x, y, ww, hh, r, v, seed, pw, ph) {
      pw = pw || 14; ph = ph || 10;
      for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) { const px_ = i % pw, py_ = j % ph; let lv = v + (hsh(((i / pw) | 0), ((j / ph) | 0) + seed) - 0.5) * 0.6;
        if (py_ === 0 || px_ === 0) lv -= 1.0; else if (py_ === 1 || px_ === 1) lv += 0.5;
        if ((py_ === 3 || py_ === ph - 3) && px_ % 4 === 2) lv += 1.4; if ((py_ === 4 || py_ === ph - 2) && px_ % 4 === 2) lv -= 0.8;
        K.px(x + i, y + j, r, lv); }
    },

    /* ---- parts ---- */
    // a window let into a wall: a deep reveal (shadowed on the lit side's opposite edge), a sill that catches the light,
    // glazing bars, and inside either darkness with a cold glint, warm lamplight with a curtain, or boards
    window(x, y, ww, hh, kind, wall, v, arch, seed) {
      const rv = wall;                                                                         // the reveal, in the wall's material
      K.rect(x - 1, y - 1, ww + 2, hh + 2, rv, v - 1.4);
      if (arch) K.ell(x + ww / 2 - 0.5, y, ww / 2 + 1, Math.ceil(ww / 2.4) + 1, rv, v - 1.4, -Math.PI, 0);
      const inner = (i, j) => kind === 'lit' ? 1.6 + (j / hh) * 2.2 - (i < 2 ? 0.8 : 0) : kind === 'board' ? 0 : 0.6 + (j / hh) * 0.3;
      if (kind === 'board') { K.planks(x, y, ww, hh, 'wood', 2.2, false, seed || 3, 3); }
      else { K.rect(x, y, ww, hh, kind === 'lit' ? 'lamp' : 'slate', inner); if (arch) K.ell(x + ww / 2 - 0.5, y, ww / 2, Math.ceil(ww / 2.4), kind === 'lit' ? 'lamp' : 'slate', kind === 'lit' ? 1.6 : 0.6, -Math.PI, 0); }
      if (kind === 'dark') { for (let k = 0; k < Math.min(ww, hh) - 2; k++) K.px(x + ww - 2 - k, y + 1 + k, 'slate', 2.6 - k * 0.25); }   // the moon's glint on the pane
      if (kind === 'lit') { K.rect(x + ww - Math.max(2, ww >> 2), y, Math.max(2, ww >> 2), hh, 'red', (i, j) => 1.2 + ((j + i) % 3 === 0 ? -0.6 : 0)); }   // a curtain drawn half across
      if (kind !== 'board') { K.rect(x + (ww >> 1), y - (arch ? Math.ceil(ww / 2.4) : 0), 1, hh + (arch ? Math.ceil(ww / 2.4) : 0), rv, v + 0.3); if (hh > 8) K.rect(x, y + (hh >> 1), ww, 1, rv, v + 0.3); }
      K.rect(x - 2, y + hh + 1, ww + 4, 2, rv, v + 1.2); K.rect(x - 2, y + hh + 2, ww + 4, 1, rv, v);   // the sill
      K.shade(x - 1, y + hh + 3, ww + 2, 3, (i, j) => -0.6 + j * 0.2);                     // its shadow down the wall
    },
    // a door: panels, a lit edge, a step
    door(x, y, ww, hh, r, v, arch) { K.rect(x - 1, y - 1, ww + 2, hh + 1, r, v - 1.5); K.planks(x, y, ww, hh, r, v, true, 4, 3); if (arch) K.ell(x + ww / 2 - 0.5, y, ww / 2, ww / 2.6, r, v - 0.4, -Math.PI, 0); K.px(x + ww - 3, y + (hh >> 1), 'brass', 3); },
    // streaks of grime run down from (x, y) over a width, darker near the top
    grime(x, y, ww, len, seed, dv) { for (let i = 0; i < ww; i++) { if (hsh(i, seed) > 0.4) continue; const l = len * (0.3 + hsh(seed, i) * 0.7); for (let j = 0; j < l; j++) K.lift(x + i, y + j, -(dv || 0.7) * (1 - j / l)); } },
    // ivy or moss climbing from the ground: clumps of leaves on the green ramp, lit on top
    ivy(x, y, ww, hh, seed, dens) { for (let k = 0; k < ww * hh * (dens || 0.12); k++) { const i = hsh(k, seed) * ww, j = hh - Math.pow(hsh(seed, k), 0.6) * hh; if (hsh(k + 5, seed) > Math.max(0.15, 1 - j / hh + 0.3)) continue; K.px(x + i, y + j, 'green', 1.6 + hsh(k, 3) * 1.6); K.px(x + i + 1, y + j, 'green', 1.2); K.px(x + i, y + j + 1, 'green', 0.8); } },
    // a little heap of fallen stuff at the foot of a wall (kept small: the building, not its damage, is the subject)
    heap(cx, by, ww, hh, r, v, seed) { for (let i = 0; i < ww * hh / 5; i++) { const u = hsh(i, seed) * 2 - 1, x = cx + u * ww / 2, top = by - hh * (1 - u * u) * (0.5 + 0.5 * hsh(seed, i)), y = top + hsh(i + 9, seed) * (by - top), s = 1 + Math.floor(hsh(i, seed + 1) * 3); K.rect(x, y, s + 1, s, r, v + (hsh(i, 4) - 0.5) * 1.2); K.rect(x, y, s + 1, 1, r, v + 0.9); } },

    /* ---- the light pass ---- */
    // the moon is at the upper left (lx = -1) or upper right (lx = 1): edges of every shape that face it go up, the edges
    // turned away go down (no black outline: just its own darker tone), the bottom rows of the piece sink into shadow,
    // and a fine grain breaks up flat paint
    light(lx, opts) {
      opts = opts || {}; const L2 = new Float32Array(LV); const ao = opts.ao == null ? 14 : opts.ao, grain = opts.grain == null ? 0.18 : opts.grain;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = at(x, y); if (RM[i] < 0) continue;
        const towards = !K.has(x - lx, y) || RM[at(x - lx, y)] !== RM[i], up = !K.has(x, y - 1), away = !K.has(x + lx, y), down = !K.has(x, y + 1);
        let d = 0; if (up) d += 0.9; if (towards && !up) d += 0.5; if (away) d -= 0.55; if (down) d -= 0.35;
        d -= Math.max(0, (y - (h - ao)) / ao) * 1.1;
        d += (hsh(x * 7 + 3, y * 13 + 1) - 0.5) * grain * 2;
        L2[i] = LV[i] + d; }
      LV.set(L2);
    },
    // put it all into a canvas through the dither
    render() {
      const [c, g] = canvas(w, h), im = g.createImageData(w, h), D8 = im.data, rr = names.map(n => RAMPS[n].map(ch => BB.RGB[ch]));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = at(x, y); if (RM[i] < 0) continue; const R_ = rr[RM[i]], n = R_.length - 1;
        let v = Math.max(0, Math.min(n, LV[i])); const f = Math.floor(v), fr = v - f; const k = Math.min(n, fr > BAYER[(x & 3) + (y & 3) * 4] ? f + 1 : f), col = R_[k];
        D8[i * 4] = col[0]; D8[i * 4 + 1] = col[1]; D8[i * 4 + 2] = col[2]; D8[i * 4 + 3] = 255; }
      g.putImageData(im, 0, 0); return [c, g];
    },
  };
  return K;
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

  /* 11 FIREWORK PIER: out on the water. A paddle steamer sunk at a slant, its funnel snapped; the pier's old pavilion, half
     its piles gone, slumped into the sea; the harbour light on its rocks, cracked and leaning, its lamp still turning. */
  pier: { layer: 'far', items: [
    { at: 0.2, p: 0.26, w: 200, h: 120, dy: 164, bake(g) {
      // the hull, down by the bow: dark plates, a row of portholes, a rubbing strake, rust weeping down
      poly(g, [[4, 70], [170, 96], [196, 112], [196, 120], [0, 120], [0, 78]], '1'); poly(g, [[6, 73], [168, 98], [192, 112], [192, 120], [2, 120], [2, 80]], 'A');
      line(g, 6, 80, 192, 116, 'z'); for (let i = 0; i < 9; i++) { disc(g, 18 + i * 18, 88 + i * 3.4, 2, '1'); R(g, 17 + i * 18, 87 + i * 3.4, 1, 1, 'y'); }
      for (let i = 0; i < 16; i++) { const x = 8 + hsh(i, 4) * 180; for (let k = 0; k < 8; k++) R(g, x, 76 + (x / 192) * 34 + k, 1, 1, 'd'); }
      // the deckhouse, windows blown out, the roof buckled
      poly(g, [[30, 50], [120, 62], [118, 86], [30, 76]], '1'); poly(g, [[32, 52], [118, 64], [116, 84], [32, 74]], 'E'); poly(g, [[32, 52], [118, 64], [118, 66], [32, 55]], 'D');
      for (let i = 0; i < 5; i++) { const wx = 38 + i * 16, wy = 58 + i * 2.2; R(g, wx, wy, 9, 8, '1'); if (i === 1) R(g, wx + 1, wy + 1, 7, 6, 'n'); if (i === 3) for (let k = 0; k < 5; k++) R(g, wx + hsh(k, 3) * 8, wy + hsh(3, k) * 7, 1, 1, '4'); }
      poly(g, [[26, 50], [70, 40], [124, 62], [118, 62], [70, 46], [32, 54]], '1');
      // the paddle box, its wheel half out of the water and broken
      disc(g, 150, 100, 26, '1'); disc(g, 150, 100, 24, 'q'); disc(g, 150, 100, 20, '1'); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; if (k === 2 || k === 7) continue; line(g, 150, 100, 150 + Math.cos(a) * 20, 100 + Math.sin(a) * 20, 'f', 2); } disc(g, 150, 100, 4, 'F');
      // the funnel, snapped half way and leaning on the deckhouse; a mast with a rag of a flag
      poly(g, [[78, 46], [90, 46], [104, 12], [92, 8]], '1'); poly(g, [[80, 45], [88, 45], [101, 13], [94, 10]], 'q'); R(g, 84, 34, 8, 4, '1'); poly(g, [[86, 30], [96, 28], [97, 31], [87, 33]], 'D');
      R(g, 44, 6, 2, 46, '1'); line(g, 45, 8, 24, 50, '9'); line(g, 45, 8, 76, 46, '9'); poly(g, [[46, 8], [58, 12], [54, 16], [46, 14]], 'r');
      // the sea round it: dark water rising over the bow with a broken white line where it laps
      R(g, 0, 106, 200, 14, 'A'); for (let x = 0; x < 200; x += 3) R(g, x, 106 + ((x * 7) % 3), 2, 1, x % 9 ? 'z' : '6');
      air(g, 200, 120, '1', 0.22, 0.35);
    }, live(g, x, y, f) {
      // a hurricane lamp hangs from the mast and swings with the swell; glints run along the waterline
      const a = Math.sin(f / 38) * 0.25, lx = x + 45 + Math.sin(a) * 18, ly = y + 30 + Math.cos(a) * 18; line(g, x + 45, y + 12, lx, ly - 2, '9');
      R(g, lx - 2, ly - 2, 4, 5, '1'); R(g, lx - 1, ly - 1, 2, 3, 'l'); glow(g, lx, ly, 14, 'n', 0.4);
      for (let i = 0; i < 6; i++) { const gx = x + ((f * 0.5 + i * 37) % 200); R(g, gx, y + 108 + (i % 3), 3, 1, '6'); }
    } },
    { at: 0.5, p: 0.26, w: 210, h: 140, dy: 166, bake(g) {
      // the piles: a forest of posts, the right ones snapped off short so the whole pavilion leans down into the water
      for (let x = 10; x < 200; x += 14) { const top = 86 + Math.max(0, x - 110) * 0.3, bot = 140; if (x > 160 && x < 190) { R(g, x, 120, 4, 20, '1'); R(g, x + 1, 120, 2, 20, 'f'); continue; } R(g, x, top, 4, bot - top, '1'); R(g, x + 1, top, 2, bot - top, 'f'); }
      for (let x = 10; x < 160; x += 28) { line(g, x, 92, x + 28, 128, 'f'); line(g, x + 28, 92, x, 128, 'f'); }
      // the deck, tilting down to the right
      poly(g, [[0, 84], [210, 112], [210, 118], [0, 90]], '1'); poly(g, [[0, 85], [208, 112], [208, 116], [0, 89]], 'e');
      // the pavilion: a round hall of white boards and tall windows under an onion dome, the whole thing slewed and cracked
      g.save(); g.translate(100, 84); g.rotate(0.13);
      R(g, -56, -40, 112, 40, '1'); R(g, -55, -39, 110, 38, 'E'); boards(g, -55, -20, 110, 19, 'E', '8', true, 7);
      for (let i = 0; i < 6; i++) { const wx = -50 + i * 18; win(g, wx, -34, 10, 14, i === 2 ? 'lit' : i === 4 ? 'smash' : i === 5 ? 'board' : 'dark', '8', i, true); }
      R(g, -60, -44, 120, 5, '1'); R(g, -59, -43, 118, 3, 'q'); for (let x = -58; x < 58; x += 6) R(g, x, -40, 3, 2, 'r');   // the cornice, a striped valance
      fill(g, '1'); g.beginPath(); g.ellipse(0, -44, 44, 34, 0, Math.PI, 0); g.fill(); fill(g, 'A'); g.beginPath(); g.ellipse(0, -44, 42, 32, 0, Math.PI, 0); g.fill();
      fill(g, 'z'); g.beginPath(); g.ellipse(-8, -46, 26, 28, 0, Math.PI, Math.PI * 1.5); g.fill();
      for (let k = -3; k <= 3; k++) line(g, k * 12, -44, k * 3, -76, '1');
      poly(g, [[10, -70], [30, -58], [36, -46], [16, -50], [6, -60]], '1');                   // a hole in the dome, its ribs showing
      for (let k = 0; k < 4; k++) line(g, 12 + k * 5, -66 + k * 3, 20 + k * 4, -48, 'f');
      R(g, -1, -84, 3, 10, '1'); disc(g, 0, -86, 3, 'm');                                  // the finial
      g.restore();
      // a stretch of the boardwalk rail fallen into the sea, a lifebuoy floating
      for (let x = 150; x < 210; x += 6) R(g, x, 116 + (x - 150) * 0.2, 1, 8, '8');
      disc(g, 190, 134, 5, '1'); disc(g, 190, 134, 4, 'D'); disc(g, 190, 134, 2, 'A'); R(g, 186, 133, 2, 2, 'q'); R(g, 192, 135, 2, 2, 'q');
      R(g, 0, 132, 210, 8, 'A'); for (let x = 0; x < 210; x += 3) R(g, x, 132 + ((x * 5) % 3), 2, 1, x % 7 ? 'z' : '6');
      air(g, 210, 140, '1', 0.2, 0.35);
    }, live(g, x, y, f) {
      // a string of lights from the dome down to the deck: a few still blink
      for (let i = 0; i < 12; i++) { const t = i / 11, lx = x + 100 + t * 96, ly = y + 30 + t * 74 + Math.sin(t * Math.PI) * 10; const on = hsh(i, f >> 4) < 0.55; R(g, lx, ly, 2, 2, on ? ['l', 'p', 'x'][i % 3] : '2'); if (on) glow(g, lx + 1, ly + 1, 4, ['n', 'p', 'y'][i % 3], 0.4); }
    } },
    { at: 0.8, p: 0.26, w: 150, h: 170, dy: 168, air: ['I', 0.3, 0.45], paint(K) {
      // the harbour light on its rocks: a whitewashed tower with two red bands, a corbelled gallery, the lantern room's glazing
      // and a copper dome; the keeper's cottage at its foot with a lamp in the window and smoke from the chimney. Weathered,
      // not wrecked: the whitewash flaking to the stone, rust weeping from the rail, one pane boarded, the rail a little bent.
      const CX = 98, T0 = 44, T1 = 146, hw = y => 10 + (y - T0) / (T1 - T0) * 8;
      const cyl = (x, y, lo, hi) => { const u = (x - (CX - hw(y))) / (2 * hw(y)); return lo + (hi - lo) * Math.max(0, Math.cos((u - 0.28) * 2.4)); };
      // the rocks, behind and under everything: big boulders lit on their tops, wet and dark at the water
      for (const [x, yy, rx, ry, sd] of [[14, 156, 22, 14, 1], [56, 152, 26, 16, 2], [102, 150, 34, 18, 3], [138, 158, 18, 12, 4], [80, 162, 20, 9, 5]])
        K.ell(x, yy, rx, ry, 'stone', (u, v) => 2.1 - v * 1.3 - u * 0.5 + (hsh(Math.round(u * 9) + sd, Math.round(v * 7)) - 0.5) * 0.9);
      // the tower: courses of whitewashed stone shaded round the drum, the bands painted red, the whitewash gone in patches
      K.poly([[CX - hw(T0), T0], [CX + hw(T0), T0], [CX + hw(T1), T1], [CX - hw(T1), T1]], 'cream', (x, y) => {
        const band = (y >= 64 && y < 76) || (y >= 102 && y < 114);
        let lv = cyl(x, y, 0.4, 3.4) + (y % 5 === 4 ? -0.7 : y % 5 === 0 ? 0.25 : 0) + (hsh(Math.floor((x + (Math.floor(y / 5) & 1) * 4) / 8), Math.floor(y / 5)) - 0.5) * 0.4;
        return band ? lv - 0.2 : lv; });
      for (let y = T0; y < T1; y++) for (let x = Math.round(CX - hw(y)); x < Math.round(CX + hw(y)); x++) {
        if ((y >= 64 && y < 76) || (y >= 102 && y < 114)) K.px(x, y, 'red', cyl(x, y, 0.2, 3.4) + (y % 5 === 4 ? -0.6 : 0));
        else if (hsh(Math.floor(x / 3) + 77, Math.floor(y / 4)) < 0.06) K.px(x, y, 'stone', cyl(x, y, 0.8, 3.6));   // the whitewash flaked off
      }
      K.shade(CX - 18, 76, 36, 2, -0.9); K.shade(CX - 18, 114, 36, 2, -0.9);                  // the shadow under each band's drip mould
      // a door at the foot (steps up to it), narrow windows up the drum, each with a lit sill and a weep of grime
      K.rect(CX - 14, 140, 26, 6, 'stone', (i, j) => 3.0 - j * 0.35); K.rect(CX - 11, 136, 20, 4, 'stone', (i, j) => 3.2 - j * 0.4);
      K.door(CX - 6, 116, 10, 20, 'wood', 1.9, true);
      for (const [wy, kind] of [[86, 'dark'], [52, 'lit']]) { K.window(CX - 3, wy, 5, 9, kind, 'cream', 2.2, true, wy); K.grime(CX - 4, wy + 12, 7, 10, wy, 0.6); }
      K.grime(CX - 16, 78, 32, 14, 61, 0.45); K.grime(CX - 17, 116, 34, 18, 63, 0.4);
      // the gallery: a deck on corbels, an iron rail (bent a little at the right), rust weeping from it
      for (let x = CX - 12; x <= CX + 10; x += 4) K.poly([[x, T0], [x + 3, T0], [x + 2, T0 + 5], [x + 1, T0 + 5]], 'cream', cyl(x, T0, 1.0, 3.2));
      K.rect(CX - 17, T0 - 3, 34, 3, 'iron', (i, j) => 3.2 - j * 1.0 - i * 0.03);
      K.rect(CX - 16, T0 - 12, 32, 1, 'iron', 2.8); K.rect(CX - 16, T0 - 8, 32, 1, 'iron', 2.0);
      for (let x = CX - 16; x <= CX + 16; x += 4) K.rect(x, T0 - 12 + (x > CX + 9 ? 2 : 0), 1, 9 - (x > CX + 9 ? 2 : 0), 'iron', 2.4);
      K.grime(CX - 15, T0, 30, 9, 67, 0.5);
      // the lantern room: an octagon of glass in iron mullions, the lamp's lens glowing inside, one pane boarded
      K.rect(CX - 9, T0 - 26, 18, 2, 'iron', 2.6); K.rect(CX - 9, T0 - 4, 18, 1, 'iron', 1.6);
      K.rect(CX - 8, T0 - 24, 16, 20, 'sea', (i, j) => 1.0 + (i < 5 ? 0.8 : 0) + (j < 4 ? 0.4 : 0));
      K.ell(CX, T0 - 14, 4, 6, 'lamp', (u, v) => 4.6 - (u * u + v * v) * 2.6);               // the lens
      for (let k = 0; k < 4; k++) K.rect(CX - 8 + k * 5, T0 - 24, 1, 20, 'iron', 1.8 + (k === 0 ? 0.8 : 0));
      K.planks(CX + 4, T0 - 23, 4, 18, 'wood', 1.8, false, 5, 3);
      for (let k = 0; k < 4; k++) K.px(CX - 6 + k, T0 - 22 + k * 2, 'sea', 4.2);                // the moon's glint on the glass
      // the dome: copper gone green at the seams, a vent ball and the lightning rod
      K.ell(CX, T0 - 26, 11, 9, 'green', (u, v) => 3.0 - u * 1.4 - v * 0.6 + (Math.abs(Math.round(u * 6)) % 2 ? -0.3 : 0.2), -Math.PI, 0);
      K.rect(CX - 11, T0 - 26, 22, 1, 'green', 1.0);
      K.ell(CX, T0 - 37, 3, 3, 'brass', (u, v) => 3.2 - u - v);
      K.line(CX, T0 - 52, CX, T0 - 40, 'iron', 2.6); K.line(CX - 3, T0 - 49, CX + 3, T0 - 49, 'iron', 2.2);
      // the keeper's cottage: whitewashed stone, a slate roof, a lit window with a curtain, a chimney with a pot
      K.stones(4, 112, 50, 34, 'cream', 2.4, 71, 5, 8); K.rect(4, 112, 2, 34, 'cream', 3.4); K.rect(51, 112, 3, 34, 'cream', 1.4);
      K.poly([[0, 114], [18, 92], [44, 92], [58, 114]], 'slate', 2.4); K.tiles(2, 94, 55, 20, 'slate', 2.4, 73, 6, 3); K.cut([[0, 92], [18, 92], [0, 114]]); K.cut([[44, 92], [60, 92], [60, 114], [58, 114]]);
      K.rect(0, 113, 58, 2, 'slate', 1.0);
      K.bricks(36, 80, 8, 14, 'brick', 2.4, 3); K.rect(35, 78, 10, 2, 'brick', 3.4); K.rect(37, 74, 3, 4, 'brick', 2.8); K.rect(41, 75, 3, 3, 'brick', 2.2);
      K.window(12, 120, 10, 10, 'lit', 'cream', 2.3, false, 5); K.window(40, 120, 7, 10, 'dark', 'cream', 2.3, false, 6);
      K.door(27, 124, 8, 20, 'wood', 2.2, false);
      K.rect(2, 144, 54, 3, 'stone', 2.6);
      K.ivy(2, 128, 12, 18, 79, 0.2); K.ivy(CX - 18, 128, 10, 18, 83, 0.12);
      // a lobster pot, nets on a post, a dinghy pulled up on the rocks
      K.rect(60, 136, 2, 10, 'wood', 2.0); K.rect(62, 138, 8, 6, 'cream', (i, j) => 1.4 + ((i + j) % 2) * 0.8);
      K.poly([[118, 138], [142, 136], [138, 142], [122, 143]], 'red', (x, y) => 2.4 - (y - 136) * 0.3); K.rect(121, 137, 18, 1, 'wood', 3.2);
      // the sea in front: dark swell, a line of foam where it breaks on the rocks
      K.rect(0, 160, 150, 10, 'sea', (i, j) => 1.6 - j * 0.12 + (hsh(i >> 2, j) < 0.15 ? 0.8 : 0));
      for (let x = 0; x < 150; x++) if (hsh(x, 5) < 0.45) K.px(x, 159 + Math.round(hsh(5, x) * 3), 'grey', 4.2 + hsh(x, 9));
    }, live(g, x, y, f) {
      // the lamp still turns: a beam sweeping out to sea and back, flaring when it faces us; smoke from the cottage chimney
      const lx = x + 98, ly = y + 30;
      const a = (f / 60) % (Math.PI * 2), face = Math.cos(a);
      glow(g, lx, ly, 8 + Math.max(0, face) * 16, 'l', 0.5 + Math.max(0, face) * 0.4);
      const dir = Math.sin(a) > 0 ? 1 : -1, len = 70 + Math.abs(Math.sin(a)) * 110;
      if (Math.abs(Math.sin(a)) > 0.15) H.shaft(g, lx - 1, lx + 1, ly, lx + dir * len - 12, lx + dir * len + 12, ly + 10, 'l', 0.22 * Math.abs(Math.sin(a)));
      glow(g, x + 17, y + 125, 9, 'n', 0.3);
      for (let i = 0; i < 5; i++) { const t = ((f * 0.4 + i * 24) % 120) / 120; haze(g, x + 38 + t * 22 + Math.sin(t * 6 + i) * 3, y + 72 - t * 40, 3 + t * 7, 2 + t * 4, '8', 0.22 * (1 - t)); }
    } },
  ] },

  /* 12 STORM CLOUDS: things the storm has torn up and is carrying: a cottage ripped off its ground, roof half gone; the
     park's advertising blimp, torn and sinking; and, behind the THUNDERHEAD, the weather station's mast bent over, its cups
     still spinning. */
  storm: { layer: 'far', items: [
    { at: 0.25, p: 0.24, w: 140, h: 130, dy: 150, bake(g) {
      // the clod of earth it was ripped from, roots trailing
      poly(g, [[16, 92], [124, 84], [112, 104], [80, 120], [40, 112]], '1'); poly(g, [[18, 93], [122, 86], [110, 102], [80, 116], [42, 110]], 'e');
      for (const [x0, l] of [[50, 26], [76, 30], [96, 18], [62, 22]]) for (let k = 0; k < l; k++) R(g, x0 + Math.round(Math.sin(k / 3 + x0) * 2), 106 + k, 1, 1, 'f');
      // the cottage, tilted: brick walls, the roof's left half torn away to the rafters, shutters hanging
      g.save(); g.translate(70, 88); g.rotate(-0.16);
      R(g, -36, -40, 72, 40, '1'); bricks(g, -35, -39, 70, 38, '2', '1', '3', 12, '0');
      win(g, -26, -30, 12, 14, 'lit', '9', 3); win(g, 12, -30, 12, 14, 'smash', '9', 4);
      R(g, -6, -22, 10, 22, '1'); R(g, -5, -21, 8, 21, 'f');
      poly(g, [[-42, -40], [0, -72], [42, -40]], '1'); poly(g, [[-2, -68], [38, -42], [0, -42]], 'H'); for (let k = 0; k < 6; k++) R(g, 2 + k * 6, -64 + k * 4, 6, 1, 'I');
      for (let k = 0; k < 5; k++) line(g, -38 + k * 8, -42, -2, -68, '9');                     // the bare rafters
      R(g, 20, -66, 8, 18, '1'); R(g, 21, -65, 6, 16, '2');                                   // the chimney
      g.restore();
      air(g, 140, 130, '1', 0.2, 0.34);
    }, live(g, x, y, f) {
      // a shutter flaps on one hinge; bits of thatch and slates whirl away
      const a = Math.sin(f / 7) * 0.6; g.save(); g.translate(x + 92, y + 58); g.rotate(a); R(g, 0, 0, 6, 14, '1'); R(g, 1, 1, 4, 12, 'f'); g.restore();
      for (let i = 0; i < 6; i++) { const t = (f * 1.3 + i * 30) % 160; R(g, x + 70 + t * 1.2, y + 30 - Math.sin(t / 10 + i) * 10 - t * 0.2, 2, 1, i % 2 ? '9' : 'e'); }
    } },
    { at: 0.6, p: 0.24, w: 210, h: 120, dy: 140, bake(g) {
      // the blimp: a long envelope gone slack, its tail fins crumpled, a big tear with the ribs showing, nose drooping
      fill(g, '1'); g.beginPath(); g.ellipse(100, 46, 94, 30, 0.12, 0, Math.PI * 2); g.fill();
      fill(g, '3'); g.beginPath(); g.ellipse(100, 46, 92, 28, 0.12, 0, Math.PI * 2); g.fill();
      fill(g, '4'); g.beginPath(); g.ellipse(96, 38, 84, 16, 0.12, Math.PI, Math.PI * 2); g.fill();
      for (let k = 0; k < 8; k++) { fill(g, '2'); for (let t = -1; t <= 1; t += 0.02) { const xx = 100 + Math.cos(0.12) * (k - 3.5) * 22 - Math.sin(0.12) * t * 28, yy = 46 + Math.sin(0.12) * (k - 3.5) * 22 + Math.cos(0.12) * t * 28 * Math.sqrt(1 - ((k - 3.5) / 4.3) ** 2); g.fillRect(Math.round(xx), Math.round(yy), 1, 1); } }
      poly(g, [[110, 40], [150, 46], [156, 64], [120, 70], [104, 58]], '1'); for (let k = 0; k < 6; k++) line(g, 112 + k * 7, 44 + k, 116 + k * 6, 66, '2');   // the tear
      poly(g, [[180, 46], [206, 26], [204, 44], [196, 60]], '1'); poly(g, [[182, 48], [202, 32], [200, 44], [194, 56]], 'q');   // crumpled fin
      poly(g, [[176, 62], [204, 84], [190, 84]], '1'); poly(g, [[178, 64], [200, 82], [192, 82]], 'r');
      // the lettering: half of it left (...ARK), the rest gone with the tear
      R(g, 34, 34, 56, 14, '1'); R(g, 35, 35, 54, 12, 'r'); D_letter(g, 38, 38, 'P', 0.1, 'm'); D_letter(g, 48, 39, 'A', 0.1, 'm'); D_letter(g, 58, 40, 'R', 0.1, 'm'); D_letter(g, 68, 41, 'K', 0.1, 'm'); D_letter(g, 78, 42, '!', 0.1, 'm');
      // the gondola hanging by two of its four lines, tipped
      line(g, 80, 70, 70, 96, '9'); line(g, 120, 74, 92, 104, '9');
      g.save(); g.translate(80, 102); g.rotate(0.35); R(g, -16, -6, 32, 12, '1'); R(g, -15, -5, 30, 10, '9'); for (let k = 0; k < 4; k++) R(g, -12 + k * 7, -3, 4, 4, '1'); R(g, -15, -5, 30, 1, '8'); g.restore();
      air(g, 210, 120, '1', 0.24, 0.36);
    }, live(g, x, y, f) {
      // its running lights still blink, red and green, and a lightning flash lights it from behind now and then
      if ((f >> 5) & 1) { R(g, x + 12, y + 44, 2, 2, 'p'); glow(g, x + 13, y + 45, 6, 'p', 0.5); } else { R(g, x + 190, y + 50, 2, 2, 'h'); glow(g, x + 191, y + 51, 6, 'h', 0.5); }
    } },
    { at: 0.97, p: 0.24, w: 120, h: 160, dy: 160, stay: 2, bake(g) {
      // the weather station's mast, torn up with its hut and the slab it stood on, bent over in the wind
      poly(g, [[10, 140], [110, 132], [100, 150], [24, 156]], '1'); poly(g, [[12, 141], [108, 134], [98, 148], [26, 153]], '9');
      R(g, 60, 108, 36, 30, '1'); boards(g, 61, 109, 34, 28, '2', '1', false, 4); win(g, 66, 116, 10, 8, 'lit', '9', 1); poly(g, [[56, 110], [78, 96], [100, 110]], '1');
      // the lattice mast: straight to half way, then kinked over to the left
      const A = [[40, 136], [44, 70], [20, 20]];
      for (let s = 0; s < 2; s++) { const [x0, y0] = A[s], [x1, y1] = A[s + 1]; line(g, x0 - 3, y0, x1 - 3, y1, '1', 2); line(g, x0 + 3, y0, x1 + 3, y1, '1', 2); const n = 6; for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n; line(g, x0 - 3 + (x1 - x0) * t0, y0 + (y1 - y0) * t0, x0 + 3 + (x1 - x0) * t1, y0 + (y1 - y0) * t1, '9'); } }
      for (const [x, y0] of [[30, 30], [52, 78]]) R(g, x, y0, 2, 2, 'p');
      air(g, 120, 160, '1', 0.2, 0.32);
    }, live(g, x, y, f) {
      // the anemometer at the tip: three cups whirling; the lightning rod above it sparks when the boss strikes
      const cx = x + 20, cy = y + 16, a = f * 0.4; for (let k = 0; k < 3; k++) { const t = a + k * Math.PI * 2 / 3, ex = cx + Math.cos(t) * 9, ey = cy + Math.sin(t) * 3; line(g, cx, cy, ex, ey, '9'); disc(g, ex, ey, 2, Math.cos(t) > 0 ? '8' : '9'); }
      R(g, cx, cy - 14, 1, 12, '8'); if ((f % 150) < 8) { glow(g, cx, cy - 14, 10, '6', 0.7); for (let i = 0; i < 4; i++) R(g, cx + Math.sin(i * 2 + f) * 4, cy - 14 + Math.cos(i * 3 + f) * 4, 1, 1, '7'); }
    } },
  ] },

  /* 13 THE GRAVEYARD: the churchyard's buildings, falling down. The chapel, its roof gone in and the steeple leaning on its
     broken shoulder; a mausoleum with its pillars toppled and an angel who has lost a wing; the gravedigger's cottage, sagging,
     its window lit and its chimney smoking (someone is still in there). */
  grave: { layer: 'far', items: [
    { at: 0.2, p: 0.27, w: 210, h: 160, dy: 172, air: ['I', 0.3, 0.46], paint(K) {
      // the chapel: a nave of dressed stone under a steep slate roof, buttresses between three lancets, a porch at the west
      // end, a square tower with a belfry and a clock under a slated spire. Old and neglected rather than wrecked: grime under
      // the sills, ivy up the walls, moss on the plinth, a slate or two gone, the spire just off true.
      const G = 'grey';
      K.poly([[16, 82], [64, 40], [150, 40], [150, 82]], 'slate', 2.2);                       // roof mass behind the gable
      K.tiles(18, 44, 132, 40, 'slate', 2.4, 5, 7, 4);
      K.cut([[0, 0], [64, 0], [64, 40], [16, 82], [0, 82]]);
      K.rect(64, 38, 86, 2, 'iron', 2.6); for (let x = 66; x < 148; x += 5) { K.px(x, 36, 'iron', 2.4); K.px(x, 37, 'iron', 1.8); }   // the ridge cresting
      K.stones(20, 82, 130, 66, G, 2.6, 11, 6, 11);                                            // the nave wall
      K.rect(16, 146, 140, 4, G, 1.6); K.rect(16, 145, 140, 1, G, 3.2);                         // plinth
      for (const bx of [44, 82, 120]) { K.rect(bx, 86, 7, 62, G, 3.1); K.rect(bx + 5, 86, 2, 62, G, 1.9); for (const yy of [104, 124]) { K.rect(bx - 1, yy, 9, 2, G, 3.8); K.rect(bx - 1, yy + 2, 9, 1, G, 1.6); } K.poly([[bx, 86], [bx + 7, 86], [bx + 7, 80]], G, 3.4); }   // buttresses, stepped
      for (const [wx, kind] of [[28, 'dark'], [62, 'lit'], [100, 'dark']]) { K.window(wx, 98, 9, 26, kind, G, 2.6, true, wx); K.grime(wx - 1, 128, 11, 14, wx, 0.6); }
      K.window(134, 98, 9, 26, 'board', G, 2.6, true, 9);
      // the west gable end and its porch with a pointed door and a lantern bracket
      K.poly([[0, 84], [32, 52], [40, 60], [40, 150], [0, 150]], G, 2.4); K.stones(0, 56, 40, 94, G, 2.3, 17, 6, 9); K.cut([[0, 0], [32, 0], [32, 52], [0, 84]]);
      K.poly([[-2, 86], [32, 50], [35, 53], [1, 89]], G, 3.8);                                 // the coping, lit
      K.window(13, 66, 10, 10, 'dark', G, 2.4, false, 3); K.ell(18, 71, 5, 5, 'slate', 0.8);    // a rose window, its tracery
      for (let a = 0; a < 6; a++) K.line(18, 71, 18 + Math.cos(a) * 5, 71 + Math.sin(a) * 5, G, 2.8);
      K.poly([[4, 112], [20, 98], [36, 112]], 'slate', 2.6); K.rect(6, 112, 28, 36, G, 2.8); K.stones(6, 112, 28, 36, G, 2.8, 23, 5, 7);
      K.door(14, 120, 12, 26, 'wood', 2.4, true); K.rect(28, 118, 4, 2, 'iron', 2.4);
      // the tower: stone, a belfry with louvres, the clock, buttressed corners; the spire of slates, a hair off true
      K.stones(150, 52, 40, 96, G, 2.7, 29, 6, 10); K.rect(150, 52, 3, 96, G, 3.5); K.rect(187, 52, 3, 96, G, 1.8);
      K.rect(148, 52, 44, 3, G, 3.9); K.rect(148, 55, 44, 1, G, 1.5);
      for (let k = 0; k < 2; k++) { const lx = 158 + k * 14; K.rect(lx - 1, 58, 10, 20, G, 1.2); K.ell(lx + 4, 58, 5, 4, G, 1.2, -Math.PI, 0); for (let yy = 59; yy < 78; yy += 3) { K.rect(lx, yy, 8, 2, 'wood', 1.6); K.rect(lx, yy, 8, 1, 'wood', 2.6); } }
      K.ell(170, 96, 9, 9, G, 1.6); K.ell(170, 96, 8, 8, 'cream', (x, y) => 2.4 - y * 0.8 - x * 0.3);
      for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; K.px(170 + Math.cos(a) * 6, 96 + Math.sin(a) * 6, 'iron', 1.2); }
      K.line(170, 96, 168, 90, 'iron', 1); K.line(170, 96, 174, 98, 'iron', 1);
      K.window(166, 116, 8, 18, 'dark', G, 2.7, true, 7);
      const lean = y => (52 - y) * 0.06;
      K.poly([[148, 52], [170 + lean(-4), -4], [192, 52]], 'slate', (x, y) => 2.0 + (x < 170 + lean(y) ? 0.9 : -0.2));
      K.tiles(150, 4, 42, 48, 'slate', 2.2, 37, 4, 3); K.cut([[140, 52], [140, -4], [170 + lean(-4), -4]]); K.cut([[200, 52], [200, -4], [170 + lean(-4), -4]]);
      for (const [x0, y0] of [[160, 34], [176, 30]]) { K.poly([[x0, y0], [x0 + 3, y0 - 7], [x0 + 6, y0]], 'slate', 3.2); K.rect(x0 + 1, y0 - 4, 4, 4, 'lamp', 0.8); }   // little lucarnes
      K.line(170 + lean(-4), -4, 170 + lean(-4), 4, 'iron', 2.6);
      // ivy and moss, a heap of fallen slates at the tower foot, the grass and a few stones in front
      K.ivy(150, 96, 22, 52, 41, 0.22); K.ivy(0, 110, 18, 40, 43, 0.2); K.ivy(56, 126, 30, 22, 47, 0.14);
      K.grime(20, 84, 130, 10, 53, 0.5); K.heap(196, 152, 20, 6, 'slate', 2.4, 3);
      K.rect(0, 150, 210, 10, 'green', (i, j) => 1.4 - j * 0.12 + (hsh(i, j) < 0.2 ? 0.6 : 0));
      for (const [gx, gh] of [[44, 9], [98, 7], [130, 10], [200, 8]]) { K.rect(gx, 152 - gh, 6, gh, G, 2.6); K.ell(gx + 2.5, 152 - gh, 3, 2, G, 3.0, -Math.PI, 0); K.rect(gx + 4, 152 - gh, 2, gh, G, 1.8); }
    }, live(g, x, y, f) {
      const k = 0.7 + 0.3 * Math.sin(f / 9) * Math.sin(f / 23); glow(g, x + 66, y + 112, 12, 'n', 0.35 * k); glow(g, x + 30, y + 120, 6, 'n', 0.5 * k);
    } },
    { at: 0.5, p: 0.27, w: 170, h: 140, dy: 170, bake(g) {
      // the tomb: a pediment over four columns, two of them fallen and broken in drums on the steps; a black doorway
      R(g, 20, 120, 130, 20, '1'); for (let k = 0; k < 3; k++) { R(g, 20 + k * 6, 120 + k * 6, 130 - k * 12, 6, k % 2 ? '8' : '9'); }
      R(g, 28, 54, 114, 66, '1'); R(g, 29, 55, 112, 65, '9'); R(g, 70, 72, 30, 48, '1'); R(g, 71, 73, 28, 47, '0');
      for (const x of [34, 54]) { R(g, x, 58, 10, 62, '1'); R(g, x + 1, 58, 8, 62, '8'); R(g, x + 1, 58, 2, 62, 'E'); for (let yy = 62; yy < 118; yy += 6) R(g, x + 5, yy, 1, 4, '9'); }
      for (const [x, yy, r] of [[118, 126, 0.3], [138, 130, -0.2], [104, 132, 1.4]]) { g.save(); g.translate(x, yy); g.rotate(r); R(g, -6, -5, 12, 10, '1'); R(g, -5, -4, 10, 8, '8'); R(g, -5, -4, 2, 8, 'E'); g.restore(); }
      poly(g, [[22, 54], [85, 26], [148, 54]], '1'); poly(g, [[26, 52], [85, 29], [144, 52]], '8'); poly(g, [[26, 52], [85, 29], [86, 31], [30, 52]], 'E');
      poly(g, [[118, 40], [148, 54], [134, 54]], '0');                                        // a corner of the pediment broken off
      R(g, 64, 44, 42, 8, '9'); D_letter(g, 66, 45, 'R', 0, '1'); D_letter(g, 76, 45, 'I', 0, '1'); D_letter(g, 86, 45, 'P', 0, '1');
      // the angel on top: one wing up, the other snapped and lying on the steps
      g.save(); g.translate(85, 26); R(g, -3, -20, 6, 20, '1'); R(g, -2, -19, 4, 18, 'E'); disc(g, 0, -23, 3, 'E'); poly(g, [[-2, -18], [-16, -34], [-12, -16]], 'D'); poly(g, [[-2, -18], [-16, -34], [-14, -30], [-4, -18]], 'E'); g.restore();
      poly(g, [[118, 116], [136, 108], [132, 118]], 'D');
      for (let k = 0; k < 18; k++) { const x = 30 + hsh(k, 8) * 110, y0 = 54 + hsh(8, k) * 50; for (let t = 0; t < 6 + k % 5; t++) R(g, x + Math.sin(t / 2 + k), y0 + t, 1, 1, 'i'); }   // ivy
      air(g, 170, 140, '1', 0.36, 0.5);
    }, live(g, x, y, f) {
      // a wisp drifts out of the black doorway and back
      const t = (f % 240) / 240, k = Math.sin(t * Math.PI); glow(g, x + 85 + Math.sin(f / 20) * 6, y + 96 - k * 16, 10, 'C', 0.4 * k); R(g, x + 84 + Math.sin(f / 20) * 6, y + 95 - k * 16, 2, 2, 'B');
    } },
    { at: 0.8, p: 0.27, w: 170, h: 130, dy: 168, bake(g) {
      // the cottage: crooked walls, a roof sagging in the middle with slates gone, a lean-to collapsed against the side
      poly(g, [[20, 130], [24, 66], [130, 60], [134, 130]], '1'); boards(g, 25, 66, 104, 64, 'f', '1', true, 6);
      for (let x = 26; x < 128; x += 5) R(g, x, 66, 3, 64, (x >> 2) % 3 ? 'f' : 'e');
      poly(g, [[12, 68], [44, 28], [78, 40], [112, 24], [142, 62]], '1'); poly(g, [[16, 66], [44, 31], [78, 43], [112, 27], [138, 61]], '2');
      for (let r = 0; r < 6; r++) for (let k = 0; k < 18; k++) { const x = 20 + k * 6 + (r & 1) * 3, yy = 60 - r * 5 - Math.abs(x - 78) * -0.0 + (Math.abs(x - 78) < 18 ? 4 : 0); if (hsh(k, r) < 0.15) continue; R(g, x, yy, 5, 2, '3'); }
      poly(g, [[56, 40], [80, 46], [86, 56], [64, 54]], '1'); for (let k = 0; k < 4; k++) line(g, 58 + k * 6, 42 + k, 62 + k * 6, 54, 'e');   // a hole through to the rafters
      R(g, 100, 10, 12, 26, '1'); bricks(g, 101, 11, 10, 25, 'd', '1', 'c', 3, '0');          // the chimney
      win(g, 40, 82, 18, 16, 'lit', 'e', 3); win(g, 94, 84, 16, 14, 'board', 'e', 5);
      R(g, 66, 92, 14, 38, '1'); R(g, 67, 93, 12, 37, 'e'); R(g, 76, 110, 1, 2, 'm');
      poly(g, [[134, 130], [134, 86], [168, 110], [168, 130]], '1'); beam(g, 136, 90, 166, 120, 3, 'e', 'd', '1'); beam(g, 140, 104, 168, 96, 3, 'f', 'e', '1');   // the lean-to, collapsed
      // a spade in the earth, a wheelbarrow tipped up, a heap of soil
      R(g, 8, 104, 2, 26, 'f'); R(g, 6, 124, 6, 6, '9'); rubble(g, 150, 130, 40, 8, ['e', 'f', '1'], 2);
      air(g, 170, 130, '1', 0.24, 0.4);
    }, live(g, x, y, f) {
      const k = 0.75 + 0.25 * Math.sin(f / 11); glow(g, x + 49, y + 90, 14, 'n', 0.4 * k);
      for (let i = 0; i < 6; i++) { const t = (f * 0.35 + i * 20) % 110; haze(g, x + 106 + t * 0.35 + Math.sin(t / 12) * 3, y + 8 - t * 0.7, 6 + t * 0.12, 5 + t * 0.08, '9', 0.35 * (1 - t / 110)); }
    } },
  ] },

  /* 14 MANOR HALLS: the house's grand rooms, falling in. The great staircase with its middle flight collapsed; the ballroom
     chandelier come down through the floor beside a broken grand piano; a wall blown open to the night garden. */
  halls: { layer: 'mid', items: [
    { at: 0.2, p: 0.44, w: 200, h: 170, dy: 212, bake(g) {
      // the landing at the top, on its columns; the flight rising from the left; its middle gone, steps hanging
      R(g, 120, 30, 80, 8, '1'); R(g, 121, 31, 78, 6, 'e'); R(g, 121, 31, 78, 1, 'd');
      for (const x of [126, 190]) { R(g, x, 38, 6, 132, '1'); R(g, x + 1, 38, 4, 132, 'f'); R(g, x + 1, 38, 1, 132, 'e'); }
      const step = (i) => { const x = 4 + i * 10, yy = 162 - i * 10; R(g, x, yy, 14, 10, '1'); R(g, x + 1, yy + 1, 12, 3, 'q'); R(g, x + 1, yy + 4, 12, 5, 'f'); R(g, x + 1, yy + 1, 12, 1, 'p'); };
      for (let i = 0; i < 5; i++) step(i);
      for (let i = 10; i < 13; i++) step(i);
      // the broken middle: two steps hang on their carpet, the stringer splintered
      for (const [i, dx, dy, r] of [[5, 2, 6, 0.4], [6, 4, 18, 0.8]]) { g.save(); g.translate(8 + i * 10, 166 - i * 10 + dy); g.rotate(r); R(g, 0, 0, 14, 9, '1'); R(g, 1, 1, 12, 3, 'q'); R(g, 1, 4, 12, 4, 'f'); g.restore(); }
      beam(g, 54, 118, 70, 150, 3, 'e', 'd', '1'); beam(g, 96, 66, 84, 92, 3, 'e', 'd', '1');
      // the banister: spindles all along, broken over the gap and dangling
      for (let i = 0; i < 13; i++) { const x = 8 + i * 10, yy = 162 - i * 10; if (i >= 5 && i < 10) { if (i === 6) line(g, x, yy - 18, x + 6, yy + 8, 'e'); continue; } R(g, x + 3, yy - 14, 2, 14, 'e'); R(g, x + 3, yy - 14, 1, 14, 'd'); }
      line(g, 6, 148, 56, 98, '1', 3); line(g, 104, 48, 132, 22, '1', 3); line(g, 6, 147, 56, 97, 'd', 1); line(g, 56, 98, 64, 112, 'e', 2);
      R(g, 120, 22, 80, 3, '1'); for (let x = 124; x < 198; x += 6) R(g, x, 25, 2, 5, 'e');
      // the newel post at the foot, its lamp's glass gone
      R(g, 0, 128, 10, 42, '1'); R(g, 1, 128, 8, 42, 'e'); R(g, -1, 124, 12, 5, '1'); R(g, 3, 112, 4, 12, '9');
      rubble(g, 80, 170, 80, 12, ['f', 'e', 'd', 'q', '1'], 23);
      air(g, 200, 170, '1', 0.2, 0.4);
    }, live(g, x, y, f) { const k = 0.8 + 0.2 * Math.sin(f / 7) * Math.sin(f / 19); glow(g, x + 5, y + 110, 16, 'n', 0.4 * k); R(g, x + 4, y + 108, 2, 3, 'l'); } },
    { at: 0.5, p: 0.44, w: 210, h: 170, dy: 212, bake(g) {
      // the hole in the ceiling it came through: broken laths and plaster round a dark gap
      R(g, 70, 0, 70, 10, '0'); for (let x = 66; x < 146; x += 3) R(g, x, 6 + hsh(x, 3) * 8, 2, 4, 'E');
      // the piano: a grand on two legs, its third leg snapped so it lies on its corner, lid up and cracked
      poly(g, [[6, 132], [96, 120], [104, 132], [92, 142], [10, 148]], '1'); poly(g, [[8, 132], [94, 121], [100, 131], [90, 140], [12, 146]], '0'); poly(g, [[8, 132], [94, 121], [95, 124], [10, 135]], '2');
      poly(g, [[16, 130], [60, 86], [66, 88], [24, 131]], '1'); poly(g, [[18, 129], [60, 89], [63, 90], [23, 130]], '2'); line(g, 40, 112, 62, 120, '9');   // lid on its prop
      for (let k = 0; k < 18; k++) R(g, 12 + k * 4, 144 - k * 0.6, 3, 4, k % 3 === 2 ? '1' : 'D');                     // keys, some gone
      R(g, 18, 148, 4, 22, '1'); R(g, 86, 140, 4, 30, '1'); beam(g, 96, 158, 110, 170, 4, '1', '2', '0');
      // the chandelier, crashed down: a dished ring of brass with crystals scattered round it
      fill(g, '1'); g.beginPath(); g.ellipse(150, 160, 44, 10, 0, 0, Math.PI * 2); g.fill(); fill(g, 'F'); g.beginPath(); g.ellipse(150, 158, 42, 8, 0, Math.PI, Math.PI * 2); g.fill();
      for (let k = 0; k < 9; k++) { const a = Math.PI + k * Math.PI / 8, ax = 150 + Math.cos(a) * 40, ay = 158 + Math.sin(a) * 8; line(g, 150, 136, ax, ay, 'F'); R(g, ax - 1, ay - 4, 3, 4, '1'); R(g, ax, ay - 3, 1, 2, 'l'); }
      R(g, 146, 126, 8, 12, '1'); R(g, 147, 127, 6, 10, 'm'); R(g, 149, 122, 2, 4, 'F');
      for (let k = 0; k < 30; k++) { const cx = 110 + hsh(k, 9) * 96, cy = 156 + hsh(9, k) * 14; R(g, cx, cy, 1, 2, k % 3 ? '6' : '7'); }
      // floorboards split and pushed up under it
      for (let k = 0; k < 6; k++) beam(g, 112 + k * 12, 168, 118 + k * 12 + (k % 2 ? 6 : -4), 150 + (k % 3) * 4, 2, 'e', 'd', '1');
      air(g, 210, 170, '1', 0.3, 0.46);
    }, live(g, x, y, f) {
      // the snapped chain still hangs from the hole, swaying; the crystals catch the light by turns
      const a = Math.sin(f / 46) * 0.08; for (let k = 0; k < 14; k++) R(g, x + 105 + Math.sin(a) * k * 4, y + 8 + k * 4, 2, 3, k % 2 ? '9' : '8');
      for (let k = 0; k < 4; k++) { const i = ((f >> 4) + k * 7) % 30, cx = x + 110 + hsh(i, 9) * 96, cy = y + 156 + hsh(9, i) * 14; glow(g, cx, cy, 4, '6', 0.6); }
    } },
    { at: 0.8, p: 0.44, w: 190, h: 170, dy: 212, bake(g) {
      // the wall: panelled below, papered above; a great ragged hole blown through it to the night
      R(g, 0, 10, 190, 160, 'r'); for (let x = 0; x < 190; x += 12) { R(g, x, 10, 1, 100, 'q'); for (let yy = 14; yy < 110; yy += 12) R(g, x + 5, yy, 2, 2, 'q'); }
      boards(g, 0, 110, 190, 60, 'f', '1', true, 4); R(g, 0, 108, 190, 3, 'e');
      const hole = [[40, 20], [80, 12], [130, 18], [160, 44], [150, 96], [164, 140], [120, 152], [70, 150], [30, 130], [36, 90], [22, 54]];
      g.save(); g.globalCompositeOperation = 'destination-out'; poly(g, hole, '0'); g.restore();
      // the brick showing round the edge of the hole, lath and broken plaster
      for (let k = 0; k < hole.length; k++) { const [x0, y0] = hole[k], [x1, y1] = hole[(k + 1) % hole.length], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i < n; i += 3) { const t = i / n, x = x0 + (x1 - x0) * t, yy = y0 + (y1 - y0) * t; R(g, x - 3 + hsh(i, k) * 2, yy - 2, 5, 3, hsh(k, i) < 0.5 ? 'd' : 'e'); R(g, x - 3, yy - 3, 4, 1, 'D'); } }
      // a fallen portrait leaning by the hole, its canvas slashed
      poly(g, [[166, 170], [172, 120], [190, 122], [186, 170]], '1'); poly(g, [[168, 168], [173, 123], [188, 125], [184, 168]], 'F'); poly(g, [[170, 164], [174, 128], [185, 130], [182, 164]], '2'); line(g, 172, 140, 184, 154, '0');
      rubble(g, 96, 170, 150, 22, ['d', 'e', 'D', 'r', '1'], 41);
      air(g, 190, 170, '1', 0.3, 0.46);
    }, under(g, x, y, f) {
      // the garden through the hole: the moon and a dead tree
      g.save(); g.beginPath(); g.moveTo(x + 40, y + 20); for (const [a, b] of [[80, 12], [130, 18], [160, 44], [150, 96], [164, 140], [120, 152], [70, 150], [30, 130], [36, 90], [22, 54]]) g.lineTo(x + a, y + b); g.closePath(); g.clip();
      R(g, x, y, 190, 170, 'I'); R(g, x, y + 60, 190, 50, 'H'); for (let i = 0; i < 14; i++) R(g, x + 30 + hsh(i, 4) * 130, y + 16 + hsh(4, i) * 70, 1, 1, i % 4 ? '5' : '6');
      glow(g, x + 112, y + 48, 30, '5', 0.4); disc(g, x + 112, y + 48, 12, 'E'); disc(g, x + 111, y + 47, 11, 'D'); disc(g, x + 107, y + 45, 2, 'E');
      for (let k = 0; k < 9; k++) disc(g, x + 20 + k * 20, y + 104 - (k % 2) * 3, 10, '0');   // the hedges along the far side of the lawn
      R(g, x + 100, y + 86, 4, 18, '0'); disc(g, x + 102, y + 84, 6, '0'); R(g, x + 92, y + 102, 20, 4, '0');   // a topiary, the urn of a dry fountain
      R(g, x, y + 104, 190, 66, 'k'); R(g, x, y + 104, 190, 1, 'j'); for (let i = 0; i < 40; i++) R(g, x + hsh(i, 6) * 190, y + 106 + hsh(6, i) * 60, 2, 1, 'j');
      line(g, x + 60, y + 150, x + 66, y + 60, '0', 3); line(g, x + 64, y + 90, x + 40, y + 60, '0', 2); line(g, x + 66, y + 74, x + 90, y + 50, '0', 2);
      g.restore();
    }, live(g, x, y, f) {
      // the moon's light falling in over the rubble
      H.shaft(g, x + 90, x + 140, y + 30, x + 60, x + 170, y + 168, '5', 0.12);
    } },
  ] },

  /* 15 THE ATTIC: under the roof. A place where the roof has fallen in and the moon looks down through the rafters; a great
     dollhouse (the manor in small) toppled on its side and split open; the chimney stack crumbling, its bricks fallen out
     onto a crushed trunk and a rocking horse missing its head. */
  attic: { layer: 'mid', items: [
    { at: 0.2, p: 0.44, w: 200, h: 180, dy: 214, bake(g) {
      // the hole in the roof slope: a ragged ring of boards and battens round it, snapped rafters across it, tiles hanging off
      const HOLE = [[56, 100], [84, 58], [126, 34], [156, 46], [128, 82], [84, 110]];
      g.save(); g.translate(0, 0);
      for (let d = 8; d >= 0; d -= 2) poly(g, HOLE.map(([a, b]) => [a + (a - 106) * d / 40, b + (b - 72) * d / 40]), d ? (d > 4 ? 'f' : 'e') : '0');
      g.restore();
      for (let k = 0; k < 10; k++) { const t = k / 10, a = t * Math.PI * 2, x = 106 + Math.cos(a) * 58, yy = 72 + Math.sin(a) * 36 - Math.cos(a) * 14; R(g, x, yy, 6, 2, 'd'); }
      g.save(); g.globalCompositeOperation = 'destination-out'; poly(g, HOLE, '0'); g.restore();
      for (const [x0, y0, x1, y1] of [[62, 104, 84, 74], [96, 96, 110, 66], [126, 80, 132, 56], [150, 50, 136, 62]]) beam(g, x0, y0, x1, y1, 4, 'e', 'd', '1');
      for (let k = 0; k < 8; k++) { const x = 62 + k * 10, yy = 102 - k * 7 + (k % 2) * 3; R(g, x, yy, 7, 3, '1'); R(g, x + 1, yy, 5, 2, k % 3 ? 'q' : 'r'); }
      // the heap below: tiles, laths, a broken rafter end, dust
      rubble(g, 100, 180, 120, 20, ['q', 'r', 'e', 'f', '1'], 17); beam(g, 60, 178, 150, 160, 5, 'e', 'd', '1');
      air(g, 200, 180, '1', 0.3, 0.46);
    }, under(g, x, y, f) {
      // the night through the hole (under the broken boards and rafters): sky, a few stars, the moon
      g.save(); g.beginPath(); g.moveTo(x + 56, y + 100); for (const [a, b] of [[84, 58], [126, 34], [156, 46], [128, 82], [84, 110]]) g.lineTo(x + a, y + b); g.closePath(); g.clip();
      R(g, x, y, 200, 180, 'H'); R(g, x, y + 80, 200, 100, 'v'); for (let i = 0; i < 10; i++) R(g, x + 66 + hsh(i, 2) * 84, y + 40 + hsh(2, i) * 64, 1, 1, i % 3 ? '6' : '7'); glow(g, x + 128, y + 52, 18, '6', 0.5); disc(g, x + 128, y + 52, 6, 'E'); disc(g, x + 127, y + 51, 5, 'D'); g.restore();
    }, live(g, x, y, f) {
      // its light pours down onto the heap, dust turning in it
      H.shaft(g, x + 80, x + 130, y + 70, x + 60, x + 170, y + 176, '5', 0.16);
      for (let i = 0; i < 12; i++) { const t = (f * 0.2 + i * 17) % 100; R(g, x + 80 + i * 7 + Math.sin(t / 9 + i) * 4, y + 80 + t, 1, 1, '6'); }
    } },
    { at: 0.5, p: 0.44, w: 190, h: 150, dy: 212, bake(g) {
      // the dollhouse, lying over on its side: its front swung open, the rooms inside with tiny furniture fallen sideways
      g.save(); g.translate(96, 120); g.rotate(-0.28);
      R(g, -70, -70, 140, 70, '1'); R(g, -69, -69, 138, 68, 'v'); bricks(g, -69, -69, 138, 68, 'u', 'v', 's', 5, 'H');
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const rx = -64 + c * 44, ry = -64 + r * 33; R(g, rx, ry, 40, 29, '1'); R(g, rx + 1, ry + 1, 38, 27, r ? 'E' : 'G'); R(g, rx + 1, ry + 22, 38, 6, 'e'); }
      R(g, -60, -42, 10, 6, 'q'); R(g, -14, -42, 12, 4, 'F'); R(g, 34, -46, 6, 10, 'y'); R(g, -58, -12, 8, 8, '2'); R(g, -10, -14, 14, 6, 'n'); R(g, 32, -10, 10, 8, 'q');
      poly(g, [[-76, -70], [0, -112], [76, -70]], '1'); poly(g, [[-70, -72], [0, -108], [70, -72]], 'q'); poly(g, [[-70, -72], [0, -108], [2, -104], [-64, -72]], 'p');
      poly(g, [[20, -98], [46, -84], [40, -78], [18, -90]], '1');                     // a corner of the roof broken in
      g.restore();
      // the front, swung open and torn half off its hinges, lying on the boards
      poly(g, [[110, 150], [176, 120], [190, 132], [126, 150]], '1'); poly(g, [[114, 149], [175, 123], [186, 131], [127, 148]], 'u');
      for (let k = 0; k < 4; k++) R(g, 130 + k * 13, 140 - k * 6, 6, 5, '1');
      rubble(g, 40, 150, 60, 8, ['u', 'v', 'q', '1'], 9);
      air(g, 190, 150, '1', 0.3, 0.46);
    }, live(g, x, y, f) {
      // a tiny lamp still lit in one of the little rooms
      const k = 0.7 + 0.3 * Math.sin(f / 13); glow(g, x + 74, y + 72, 8, 'n', 0.45 * k); R(g, x + 73, y + 71, 2, 2, 'l');
    } },
    { at: 0.8, p: 0.44, w: 170, h: 180, dy: 214, bake(g) {
      // the chimney stack: rising through the floor and out at the roof, its face bulging and bricks fallen out
      R(g, 50, 0, 56, 180, '1'); bricks(g, 51, 0, 54, 180, 'd', 'f', 'c', 61, '1');
      poly(g, [[58, 60], [92, 54], [102, 90], [86, 112], [56, 104]], '1'); for (let yy = 60; yy < 108; yy += 4) R(g, 60, yy, 36, 1, 'e');   // the hole in it
      for (let k = 0; k < 4; k++) disc(g, 70 + k * 6, 104, 2, 'o');                                          // embers in the old flue
      crack(g, 70, 4, 50, '1', 21); crack(g, 96, 120, 50, '1', 23);
      // the trunk, crushed under fallen bricks; the rocking horse, headless, still on its rockers
      R(g, 4, 150, 46, 26, '1'); R(g, 5, 151, 44, 24, 'e'); R(g, 5, 151, 44, 3, 'f'); R(g, 5, 160, 44, 2, 'F'); R(g, 24, 158, 6, 6, 'm');
      rubble(g, 30, 152, 50, 12, ['d', 'c', 'f', '1'], 25); rubble(g, 90, 180, 110, 16, ['d', 'c', 'f', '1'], 27);
      g.save(); g.translate(138, 160); R(g, -20, -16, 34, 10, '1'); R(g, -19, -15, 32, 8, 'E'); R(g, -19, -15, 32, 2, 'D'); for (const lx of [-16, 8]) { R(g, lx, -6, 3, 12, '1'); R(g, lx + 1, -6, 1, 12, 'E'); }
      R(g, -14, -18, 16, 3, 'q'); fill(g, '1'); for (let t = -1; t <= 1; t += 0.02) g.fillRect(Math.round(t * 28) - 2, Math.round(10 - (1 - t * t) * 6), 3, 2); R(g, 12, -22, 4, 6, 'E'); line(g, 14, -22, 18, -26, 'f'); g.restore();
      air(g, 170, 180, '1', 0.3, 0.46);
    }, live(g, x, y, f) {
      // the embers breathe; soot sifts down out of the hole
      const k = 0.6 + 0.4 * Math.sin(f / 17); glow(g, x + 80, y + 104, 14, 'o', 0.4 * k);
      for (let i = 0; i < 6; i++) { const t = (f * 0.3 + i * 23) % 70; R(g, x + 62 + i * 6, y + 108 + t, 1, 1, '9'); }
    } },
  ] },

  /* 16 HAUNTED MANOR: the grounds before the house. The lodge at the gate, its arch split and one tower down; the glass
     conservatory, its iron ribs bare and the panes smashed, a dead palm through the roof; and, beside the house itself for
     the whole fight, the family's folly tower, broken off half way. */
  manor: { layer: 'far', items: [
    { at: 0.25, p: 0.28, w: 190, h: 150, dy: 178, bake(g) {
      // two gate towers: the left whole with its pointed cap, the right broken off and spilled; an arch between them, cracked
      R(g, 10, 40, 40, 110, '1'); bricks(g, 11, 41, 38, 109, '2', '1', '3', 3, '0'); poly(g, [[6, 42], [30, 6], [54, 42]], '1'); poly(g, [[10, 40], [30, 10], [50, 40]], 'I'); poly(g, [[10, 40], [30, 10], [32, 13], [16, 40]], 'H');
      win(g, 22, 60, 14, 20, 'lit', '3', 1, true); win(g, 22, 100, 14, 20, 'dark', '3', 2, true);
      R(g, 140, 70, 40, 80, '1'); bricks(g, 141, 71, 38, 79, '2', '1', '3', 7, '0'); tear(g, 140, 60, 180, 90, 6, 4); win(g, 152, 108, 14, 20, 'board', '3', 3, true);
      R(g, 50, 60, 90, 20, '1'); bricks(g, 50, 61, 90, 18, '2', '1', '3', 9, '0');
      g.save(); g.globalCompositeOperation = 'destination-out'; fill(g, '0'); g.beginPath(); g.ellipse(95, 150, 36, 74, 0, Math.PI, 0); g.fill(); g.restore();
      fill(g, '1'); for (let a = Math.PI; a <= Math.PI * 2; a += 0.01) g.fillRect(Math.round(95 + Math.cos(a) * 37), Math.round(150 + Math.sin(a) * 75), 2, 2);
      crack(g, 96, 76, 18, '0', 2); poly(g, [[118, 60], [140, 70], [140, 84], [124, 78]], '0');
      R(g, 78, 62, 34, 9, '1'); R(g, 79, 63, 32, 7, '3'); D_letter(g, 82, 63, 'M', 0, '1'); D_letter(g, 92, 63, 'L', 0, '1'); D_letter(g, 102, 63, '.', 0, '1');
      rubble(g, 160, 150, 70, 22, ['2', '3', '1', 'I'], 11);
      air(g, 190, 150, 'I', 0.3, 0.45);
    }, live(g, x, y, f) { const k = 0.7 + 0.3 * Math.sin(f / 10); glow(g, x + 29, y + 70, 10, 'n', 0.4 * k); } },
    { at: 0.55, p: 0.28, w: 210, h: 130, dy: 172, bake(g) {
      // a long glasshouse with a domed middle: a low brick base, iron ribs, most of the panes gone, the dome caved
      R(g, 0, 110, 210, 20, '1'); bricks(g, 1, 111, 208, 19, '2', '1', '3', 13, '0');
      for (let x = 0; x <= 210; x += 10) { const top = x > 70 && x < 140 ? 40 : 60; R(g, x, top, 2, 110 - top, '8'); }
      poly(g, [[0, 62], [70, 40], [70, 44], [0, 66]], '8'); poly(g, [[140, 40], [210, 62], [210, 66], [140, 44]], '8');
      fill(g, '8'); for (let a = Math.PI; a <= Math.PI * 2; a += 0.01) { const r = a > Math.PI * 1.45 && a < Math.PI * 1.75 ? 30 : 36; g.fillRect(Math.round(105 + Math.cos(a) * r), Math.round(46 + Math.sin(a) * r), 2, 2); }
      for (let k = 1; k < 6; k++) { const a = Math.PI + k * Math.PI / 6; line(g, 105, 46, 105 + Math.cos(a) * 34, 46 + Math.sin(a) * 34, '9'); }
      for (let x = 2; x < 208; x += 10) for (let yy = 66; yy < 108; yy += 12) { const k = hsh(x, yy); if (k < 0.3) { R(g, x + 1, yy, 8, 11, '4'); R(g, x + 1, yy, 2, 4, '6'); } else if (k < 0.45) poly(g, [[x + 2, yy], [x + 9, yy], [x + 3, yy + 8]], '4'); }
      // a dead palm through the broken roof, fronds hanging
      line(g, 112, 110, 118, 20, 'f', 4); for (let k = 0; k < 6; k++) { const a = -2.6 + k * 0.5; for (let t = 0; t < 26; t++) R(g, 118 + Math.cos(a) * t, 20 + Math.sin(a) * t + t * t * 0.04, 2, 1, 'e'); }
      rubble(g, 60, 130, 60, 10, ['4', '6', '8', '2'], 31);
      air(g, 210, 130, 'I', 0.3, 0.44);
    }, live(g, x, y, f) { for (let k = 0; k < 3; k++) { const i = ((f >> 5) + k * 11) % 40, gx = x + 4 + hsh(i, 2) * 200, gy = y + 66 + hsh(2, i) * 40; glow(g, gx, gy, 4, '6', 0.5); } } },
    { at: 0.97, p: 0.28, w: 80, h: 170, dy: 176, stay: 4, bake(g) {
      // the folly: a round tower of dark stone, broken off in a jagged crown, a spiral of slit windows, ivy up one side
      R(g, 14, 30, 50, 140, '1'); bricks(g, 15, 31, 48, 139, '2', '1', '3', 17, '0'); R(g, 15, 31, 8, 139, '3');
      tear(g, 10, 40, 70, 20, 10, 6);
      for (let k = 0; k < 6; k++) R(g, 30 + (k % 3) * 8, 150 - k * 20, 3, 8, k === 2 ? 'n' : '0');
      for (let k = 0; k < 40; k++) R(g, 54 + Math.sin(k / 4) * 3, 60 + k * 2.5, 2, 2, k % 3 ? 'i' : 'j');
      beam(g, 2, 160, 30, 150, 3, '2', '3', '1'); rubble(g, 40, 170, 80, 12, ['2', '3', '1'], 35);
      air(g, 80, 170, 'I', 0.3, 0.44);
    }, live(g, x, y, f) { const k = 0.7 + 0.3 * Math.sin(f / 9); glow(g, x + 47, y + 114, 8, 'n', 0.4 * k); } },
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
  const it = PIECES[th].items[i]; let c, g;
  if (it.paint) { const K = Kit(it.w, it.h); it.paint(K); K.light(it.lx || -1, it.lt); [c, g] = K.render(); const old = BB.D.use(g); if (it.over) it.over(g); BB.D.use(old); if (it.air) air(g, it.w, it.h, it.air[0], it.air[1], it.air[2]); }
  else { [c, g] = canvas(it.w, it.h); const old = BB.D.use(g); it.bake(g); BB.D.use(old); }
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
    P.items.forEach((it, i) => { const at = place(game, th, i); if (!at) return; if (it.under) it.under(g, at[0], at[1], f); g.drawImage(piece(th, i), at[0], at[1]); if (it.live) it.live(g, at[0], at[1], f); });
  },
  PIECES,
};
};
})();
