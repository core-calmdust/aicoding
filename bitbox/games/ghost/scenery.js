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
  // the drawing frame: a stack of shears and bows, so a whole storey can lean, a roof ridge sag or a spire curve, and every
  // brick, window and plank drawn inside it follows (rows and columns only shift, so no holes open in the paint)
  const TF = []; let MASK = null;
  const map = (x, y) => { for (let k = TF.length - 1; k >= 0; k--) { const T = TF[k], dy = y - (T.y0 || 0), dx = x - (T.x0 || 0);
    x = x + (T.kx || 0) * dy + (T.bx || 0) * dy * dy / 100 + (T.tx || 0); y = y + (T.ky || 0) * dx + (T.by || 0) * dx * dx / 100 + (T.ty || 0); } return [Math.round(x), Math.round(y)]; };
  const K = {
    w, h,
    // draw fn() inside a frame: kx shears x by y (a lean, about the row y0), bx bows it (a curve), ky / by do the same for y by x
    with(T, fn) { TF.push(T); fn(); TF.pop(); },
    // set one pixel; v is the level on the ramp (0 = its darkest)
    // clip(pts, fn): what fn paints lands only inside the polygon pts (a roof's slates stay on the roof)
    clip(pts, fn) { const old = MASK; MASK = (x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }; fn(); MASK = old; },
    px(x, y, r, v) { [x, y] = map(x, y); if (!inb(x, y) || (MASK && !MASK(x + 0.5, y + 0.5))) return; const i = at(x, y); RM[i] = rid(r); LV[i] = v; },
    lift(x, y, dv) { [x, y] = map(x, y); if (!inb(x, y)) return; const i = at(x, y); if (RM[i] >= 0) LV[i] += dv; },
    has(x, y) { [x, y] = map(x, y); return inb(x, y) && RM[at(x, y)] >= 0; },
    clear(x, y) { [x, y] = map(x, y); if (inb(x, y)) RM[at(x, y)] = -1; },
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
        if (hsh(ti * 7 + seed, row) < 0.008) continue;                                           // a tile missing (the dark under it shows)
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

    // a raised panel: lit on its top and left edges, shadowed on the bottom and right, a field in the middle
    panel(x, y, ww, hh, r, v) { K.rect(x, y, ww, hh, r, v); K.rect(x, y, ww, 1, r, v + 1.0); K.rect(x, y, 1, hh, r, v + 0.6); K.rect(x, y + hh - 1, ww, 1, r, v - 1.1); K.rect(x + ww - 1, y, 1, hh, r, v - 0.8); K.rect(x + 2, y + 2, ww - 4, hh - 4, r, v - 0.25); },
    // a cog: teeth round a rim, a web with lightening holes, a hub; lit from the upper left like a shallow dish
    gear(cx, cy, R0, n, rot, r, v, holes) {
      for (let y = -R0 - 2; y <= R0 + 2; y++) for (let x = -R0 - 2; x <= R0 + 2; x++) { const d = Math.hypot(x, y), a = Math.atan2(y, x), t = ((a / (Math.PI * 2)) * n + rot + 10) % 1;
        const out = t < 0.5 ? R0 + 2 : R0; if (d > out) continue;
        let lv = v + (-x - y) / R0 * 0.55;
        if (d > R0 - 3) lv += d > R0 - 1 && d <= R0 ? 0.4 : 0.1;                              // the rim and teeth
        else if (d < 3) lv += 1.0 - d * 0.25;                                                    // the hub
        else { lv -= 0.6; const ha = ((a / (Math.PI * 2)) * (holes || 5) + rot + 10) % 1; if (holes !== 0 && ha > 0.25 && ha < 0.75 && d > 5 && d < R0 - 5) { if (holes === -1) continue; lv -= 1.4; } }
        K.px(cx + x, cy + y, r, lv); }
    },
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
    // soft < 1 squeezes the levels toward the middle of each ramp and lifts them a little: a far thing has less contrast
    render(soft) {
      const [c, g] = canvas(w, h), im = g.createImageData(w, h), D8 = im.data, rr = names.map(n => RAMPS[n].map(ch => BB.RGB[ch])); soft = soft == null ? 1 : soft;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = at(x, y); if (RM[i] < 0) continue; const R_ = rr[RM[i]], n = R_.length - 1;
        let v = Math.max(0, Math.min(n, LV[i])); if (soft < 1) v = Math.max(0, Math.min(n, n * 0.55 + (v - n * 0.5) * soft)); const f = Math.floor(v), fr = v - f; const k = Math.min(n, fr > BAYER[(x & 3) + (y & 3) * 4] ? f + 1 : f), col = R_[k];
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
    { at: 0.2, p: 0.42, w: 120, h: 176, dy: 214, soft: 0.78, air: ['f', 0.3, 0.44], paint(K) {
      // the hall's great regulator: a walnut case of raised panels on a moulded plinth, a glazed trunk door with the
      // pendulum behind it, a hood with turned brass columns, a silvered dial and a broken-arch pediment with brass finials.
      // Old and neglected: one finial gone, a crack across the trunk glass, dust and a couple of loose wheels at its foot.
      const W = 'wood';
      K.rect(22, 150, 76, 22, W, 2.0); K.rect(20, 148, 80, 3, W, 3.2); K.rect(20, 151, 80, 1, W, 1.0); K.rect(18, 170, 84, 4, W, 1.4);   // plinth and its mouldings
      K.panel(28, 154, 64, 14, W, 2.2);
      K.cyl(30, 72, 60, 78, W, 1.0, 2.8); K.planks(30, 72, 60, 78, W, 2.0, true, 11, 6); K.shade(30, 72, 60, 78, (i) => Math.cos((i / 59 - 0.3) * 2.2) * 0.8 - 0.3);
      K.rect(28, 70, 64, 3, W, 3.4); K.rect(28, 73, 64, 1, W, 1.2);
      K.rect(42, 82, 36, 64, 'brass', (i, j) => 1.4 + (i < 2 || j < 2 ? 1.2 : 0) - (i > 33 || j > 61 ? 0.8 : 0));   // the door's brass frame
      K.rect(44, 84, 32, 60, 'sea', (i, j) => 0.5 + (j / 60) * 0.4 + (i < 6 ? 0.4 : 0));             // the glass, dark, the case behind it
      for (let k = 0; k < 20; k++) K.px(46 + k * 0.4, 86 + k, 'sea', 2.6 - k * 0.08);                 // a glint down it
      K.line(66, 84, 52, 118, 'sea', 2.4); K.line(52, 118, 48, 132, 'sea', 2.0);                      // the crack
      K.ell(60, 110, 3, 3, 'brass', 2.6);                                                            // the beat plate
      // the hood: columns, a square of walnut round the dial, spandrels of brass
      K.rect(24, 22, 72, 50, W, 1.8); K.planks(24, 22, 72, 50, W, 1.9, false, 13, 8);
      for (const cx of [26, 89]) { K.cyl(cx, 24, 5, 46, 'brass', 0.8, 3.4); K.rect(cx - 1, 22, 7, 2, 'brass', 3.0); K.rect(cx - 1, 68, 7, 2, 'brass', 1.6); }
      K.rect(34, 24, 52, 44, 'brass', 1.6);
      for (const [sx, sy] of [[35, 25], [75, 25], [35, 57], [75, 57]]) K.ell(sx + 5, sy + 5, 5, 5, 'brass', (u, v) => 2.6 - u - v + (Math.abs(u * v) > 0.2 ? 0.6 : 0));
      K.ell(60, 46, 20, 20, 'brass', (u, v) => 3.0 - u * 1.0 - v * 1.0);                             // the bezel
      K.ell(60, 46, 17, 17, 'grey', (u, v) => 4.0 - u * 0.6 - v * 0.8 - (u * u + v * v) * 0.6);       // the silvered face
      for (let i = 0; i < 60; i++) { const t = i * Math.PI / 30, rr = i % 5 ? 15 : 14; K.px(60 + Math.cos(t) * rr, 46 + Math.sin(t) * rr, 'iron', i % 5 ? 2.0 : 0.6); if (!(i % 5)) K.px(60 + Math.cos(t) * 13, 46 + Math.sin(t) * 13, 'iron', 0.8); }
      K.ell(60, 46, 7, 7, 'grey', (u, v) => 3.4 - u * 0.4 - v * 0.6); K.ell(60, 46, 6, 6, 'grey', 4.2);  // the seconds ring
      K.line(60, 46, 53, 36, 'iron', 0.4, 2); K.line(60, 46, 72, 49, 'iron', 0.6); K.ell(60, 46, 2, 2, 'brass', 3.4);
      // the pediment: a broken arch of two scrolls, a plinth between for the finial, a cornice under
      K.rect(20, 18, 80, 5, W, (i, j) => 3.2 - j * 0.5); K.rect(20, 22, 80, 1, W, 0.8);
      for (const sg of [-1, 1]) K.poly([[60 + sg * 40, 18], [60 + sg * 40, 10], [60 + sg * 30, 4], [60 + sg * 14, 8], [60 + sg * 10, 18]], W, (x, y) => 2.0 + (18 - y) * 0.12 + (sg < 0 ? 0.4 : -0.3));
      for (const sx of [44, 76]) K.ell(sx, 9, 3, 3, W, (u, v) => 2.8 - u - v);
      K.rect(56, 8, 8, 10, W, 2.2); K.ell(60, 4, 3, 4, 'brass', (u, v) => 3.4 - u * 1.2 - v); K.rect(59, 7, 2, 2, 'brass', 2.0);
      K.rect(19, 10, 3, 6, 'brass', 3.0); K.ell(20, 8, 2, 2, 'brass', 3.4);                            // the left finial (the right one is gone)
      // dust on every ledge, grime down the trunk, two wheels and a spring lying at its foot
      K.grime(30, 74, 60, 20, 17, 0.5); K.grime(24, 152, 72, 10, 19, 0.4);
      K.gear(108, 164, 8, 14, 0.2, 'brass', 2.2, 4); K.gear(10, 168, 6, 10, 0.5, 'brass', 2.0, 0);
      for (let t = 0; t < 14; t += 0.2) K.px(4 + t * 1.2 + Math.cos(t * 2.2) * 2, 160 + Math.sin(t * 2.2) * 2, 'iron', 2.6);
    }, live(g, x, y, f) {
      // the pendulum still swings behind the glass, slow; a dull wink of brass at each end of its beat
      const a = Math.sin(f / 50) * 0.16, px = x + 60, py = y + 86, L = 44;
      line(g, px, py, px + Math.sin(a) * L, py + Math.cos(a) * L, '9');
      const bx = Math.round(px + Math.sin(a) * (L + 4)), by = Math.round(py + Math.cos(a) * (L + 4));
      disc(g, bx, by, 5, 'f'); disc(g, bx, by, 4, 'F'); disc(g, bx - 1, by - 1, 2, 'n');
      if (Math.abs(a) > 0.14) glow(g, bx - 1, by - 1, 5, 'n', 0.25);
    } },
    { at: 0.5, p: 0.42, w: 220, h: 150, dy: 214, soft: 0.78, air: ['f', 0.3, 0.44], paint(K) {
      // the workshop: a plastered wall over a panelled dado, a gallery on turned posts with a spindle rail, a stair up to it.
      // Upstairs the bench under its lamp and a wall of cuckoo clocks; below, a cabinet of little drawers, crates of parts,
      // a stool. Worn: the plaster blown in two places to the brick, a few spindles gone, a step broken.
      const W = 'wood';
      K.rect(0, 0, 220, 150, 'cream', (i, j) => 0.7 + (j / 150) * -0.3 + (hsh(i >> 3, j >> 3) - 0.5) * 0.3);
      K.bricks(150, 6, 30, 16, 'brick', 1.6, 5); K.bricks(14, 74, 26, 14, 'brick', 1.5, 7);
      K.rect(0, 108, 220, 42, W, 1.4); for (let x = 2; x < 220; x += 20) K.panel(x, 112, 17, 30, W, 1.6); K.rect(0, 106, 220, 3, W, 2.8); K.rect(0, 146, 220, 4, W, 0.8);
      // the gallery floor: a beam faced with a moulding, the joist ends showing
      K.rect(0, 52, 220, 8, W, (i, j) => 2.8 - j * 0.3); K.rect(0, 59, 220, 2, W, 0.6); for (let x = 4; x < 220; x += 12) K.rect(x, 60, 4, 3, W, 1.8);
      for (const x of [6, 110, 210]) { K.cyl(x, 60, 6, 90, W, 0.8, 2.8); K.rect(x - 1, 60, 8, 3, W, 3.0); K.rect(x - 1, 144, 8, 6, W, 1.4); }
      // upstairs: cuckoo clocks on the wall, each a little chalet with a dial and pine-cone weights
      for (const [cx, cy, c] of [[128, 14, 0], [150, 30, 1], [176, 12, 2], [200, 24, 3], [24, 20, 4], [60, 10, 5]]) {
        K.poly([[cx - 9, cy], [cx, cy - 8], [cx + 9, cy]], W, (xx) => xx < cx ? 2.8 : 1.6); K.rect(cx - 7, cy, 14, 12, W, 1.8);
        K.ell(cx, cy + 5, 3, 3, 'cream', 3.4); K.px(cx, cy + 4, 'iron', 0.5); K.px(cx + 1, cy + 5, 'iron', 0.5);
        K.rect(cx - 3, cy + 12, 1, 6 + (c % 3) * 3, 'iron', 1.6); K.rect(cx + 2, cy + 12, 1, 10 - (c % 3) * 2, 'iron', 1.6);
        K.rect(cx - 4, cy + 18 + (c % 3) * 3, 3, 4, 'brass', 2.0); K.rect(cx + 1, cy + 22 - (c % 3) * 2, 3, 4, 'brass', 2.0); }
      K.rect(80, 34, 40, 2, W, 2.6); for (let k = 0; k < 6; k++) K.rect(82 + k * 6, 26 + (k % 2), 4, 8 - (k % 2), k % 3 ? 'sea' : 'brass', 2.4);   // a shelf of jars and parts
      K.rect(140, 40, 60, 3, W, 3.0); K.rect(142, 43, 3, 9, W, 1.4); K.rect(195, 43, 3, 9, W, 1.4);   // the bench behind the rail
      K.rect(150, 36, 8, 4, 'iron', 2.2); K.rect(166, 37, 14, 3, 'brass', 2.6); K.gear(188, 36, 4, 8, 0, 'brass', 2.6, 0);
      // the rail: a top rail, turned spindles (some gone), a bottom rail
      K.rect(0, 28, 220, 3, W, 3.2); K.rect(0, 31, 220, 1, W, 1.0); K.rect(0, 49, 220, 3, W, 2.2);
      for (let x = 10; x < 216; x += 6) { if (x === 64 || x === 70 || x === 148) continue; for (let j = 0; j < 18; j++) { const t = j / 17, wd = 2 + (Math.abs(t - 0.5) < 0.15 ? 1 : 0) + (t < 0.12 || t > 0.88 ? 1 : 0); K.rect(x - (wd > 2 ? 1 : 0), 31 + j, wd, 1, W, 2.4 - (wd > 2 ? -0.4 : 0)); } }
      // the stair up the left to the gallery
      for (let k = 0; k < 10; k++) { const sx = 48 + k * 8, sy = 140 - k * 9; if (k === 4) { K.rect(sx, sy, 5, 2, W, 2.0); continue; } K.rect(sx, sy, 10, 3, W, 3.0); K.rect(sx, sy + 3, 10, 6, W, 1.2); }
      K.poly([[46, 150], [52, 150], [134, 56], [128, 56]], W, 2.0); K.line(44, 118, 126, 26, W, 2.8, 2);
      // below: a cabinet of a hundred little drawers, crates, a stool
      K.rect(14, 92, 34, 54, W, 1.6); K.rect(13, 90, 36, 3, W, 3.0);
      for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) { K.panel(16 + c * 8, 94 + r * 7, 7, 6, W, 2.0 + hsh(r, c) * 0.5); K.px(19 + c * 8, 96 + r * 7, 'brass', 3.2); }
      K.planks(150, 124, 26, 22, W, 2.0, false, 21, 4); K.rect(150, 124, 26, 1, W, 3.2); K.planks(178, 132, 18, 14, W, 1.8, false, 23, 4); K.rect(178, 132, 18, 1, W, 3.0);
      for (let k = 0; k < 5; k++) K.gear(156 + k * 4, 122 - (k & 1), 2, 6, k * 0.3, 'brass', 2.6, 0);
      K.rect(118, 128, 14, 3, W, 3.0); K.rect(119, 131, 2, 15, W, 1.6); K.rect(129, 131, 2, 15, W, 1.4);
      K.grime(0, 61, 220, 16, 29, 0.35); K.heap(28, 74, 10, 3, 'cream', 2.0, 31); K.heap(166, 22, 10, 2, 'cream', 2.0, 33);
      // the roof over it: a pitched truss, so the room reads as a bay of the hall and not a box
      K.cut([[0, -1], [110, -1], [0, 26]]); K.cut([[110, -1], [221, -1], [221, 26]]);
      K.line(0, 26, 110, -1, W, 2.6, 3); K.line(110, -1, 220, 26, W, 1.4, 3); K.rect(108, 0, 5, 28, W, 2.0);
      for (let x = 16; x < 220; x += 22) { const t = x < 110 ? 26 - x * 26 / 110 : (x - 110) * 26 / 110; K.rect(x, t + 2, 2, 4, W, 1.6); }
    }, live(g, x, y, f) {
      // the bench lamp, swinging a little on its flex, lit
      const a = Math.sin(f / 40) * 0.12, lx = x + 172 + Math.sin(a) * 16, ly = y + 32 + Math.cos(a) * 16;
      line(g, x + 172, y + 16, lx, ly - 3, '1'); poly(g, [[lx - 4, ly], [lx, ly - 4], [lx + 4, ly]], '9');
      glow(g, lx, ly + 2, 22, 'n', 0.32); glow(g, lx, ly + 1, 6, 'l', 0.6);
    } },
    { at: 0.8, p: 0.42, w: 200, h: 170, dy: 214, soft: 0.78, air: ['f', 0.3, 0.44], paint(K) {
      // the spring room: under an iron girder with a chain hoist, the master barrel (a riveted drum, its inspection hatch open
      // on the coiled mainspring), a train of great wheels on their shafts behind it, a belt to a line shaft, a tall arched
      // window to the night. The spring has started out of the hatch a little; otherwise it is all still here.
      K.rect(0, 24, 200, 140, 'brick', 1.3); K.bricks(0, 24, 200, 140, 'brick', 1.5, 21);
      K.rect(126, 34, 44, 4, 'grey', 2.6); K.window(132, 40, 32, 58, 'dark', 'brick', 1.6, true, 3);       // the window
      for (const yy of [54, 70, 84]) K.rect(132, yy, 32, 1, 'brick', 1.6);
      K.rect(128, 100, 40, 3, 'grey', 3.0);
      K.plates(0, 8, 200, 16, 'iron', 2.0, 7, 20, 16); K.rect(0, 22, 200, 2, 'iron', 0.8);              // the girder
      // the wheel train behind: two big wheels and a pinion on a shaft from the wall
      K.gear(150, 128, 26, 30, 0.1, 'brass', 1.6, 6); K.gear(112, 70, 18, 22, 0.35, 'brass', 1.5, 5); K.gear(124, 92, 8, 10, 0.2, 'iron', 2.2, 0);
      K.rect(100, 68, 60, 4, 'iron', 2.4); K.rect(146, 126, 50, 4, 'iron', 2.2);
      // a belt from a pulley on the line shaft down to the barrel's arbor
      K.ell(30, 34, 9, 9, 'iron', (u, v) => 2.6 - u - v); K.ell(30, 34, 3, 3, 'iron', 3.2);
      K.line(22, 36, 34, 100, 'wood', 1.4, 2); K.line(38, 36, 48, 100, 'wood', 1.8, 2);
      // the barrel: a drum of riveted plates, lit on its upper left; the hatch open on the coiled spring
      K.ell(66, 108, 46, 46, 'iron', (u, v) => 2.2 - u * 0.9 - v * 0.9 + (Math.abs(Math.hypot(u, v) - 0.9) < 0.04 ? 0.8 : 0));
      for (let i = 0; i < 28; i++) { const t = i * Math.PI / 14; K.px(66 + Math.cos(t) * 42, 108 + Math.sin(t) * 42, 'iron', 4.0); K.px(66 + Math.cos(t) * 42 + 1, 108 + Math.sin(t) * 42 + 1, 'iron', 0.4); }
      for (let k = 0; k < 4; k++) { const t = k * Math.PI / 2 + 0.4; K.line(66 + Math.cos(t) * 8, 108 + Math.sin(t) * 8, 66 + Math.cos(t) * 40, 108 + Math.sin(t) * 40, 'iron', 1.2); }
      K.ell(66, 108, 22, 22, 'slate', 0.3);                                                                   // the hatch, open
      for (let t = 0; t < 30; t += 0.05) { const r = 4 + t * 0.6; if (r > 21) break; K.px(66 + Math.cos(t) * r, 108 + Math.sin(t) * r, 'brass', 2.4 + Math.cos(t + 0.8) * 1.0); }
      K.ell(66, 108, 4, 4, 'iron', (u, v) => 3.4 - u - v);                                                    // the arbor
      K.poly([[86, 98], [100, 90], [104, 94], [92, 104]], 'iron', 2.6);                                         // the hatch cover, swung back
      for (let t = 0; t < 4.5; t += 0.04) { const r = 22 + t * 4; K.px(66 + Math.cos(t - 0.9) * r * 1.1, 108 + Math.sin(t - 0.9) * r * 0.7, 'brass', 2.8); K.px(66 + Math.cos(t - 0.9) * r * 1.1, 109 + Math.sin(t - 0.9) * r * 0.7, 'brass', 1.6); }   // the spring's loose end
      K.rect(20, 150, 92, 10, 'iron', (i, j) => 2.4 - j * 0.2); K.rect(18, 148, 96, 2, 'iron', 3.2);            // its cradle
      // the floor: stone flags; a crate of oil cans, a coil of rope
      K.stones(0, 160, 200, 10, 'stone', 1.8, 41, 5, 16);
      K.planks(166, 140, 24, 20, 'wood', 1.8, false, 43, 4); K.rect(166, 140, 24, 1, 'wood', 3.0);
      for (let k = 0; k < 3; k++) { K.rect(168 + k * 7, 133, 5, 7, 'red', 2.0); K.rect(169 + k * 7, 131, 2, 2, 'iron', 2.4); }
      K.ell(130, 158, 10, 4, 'cream', (u, v) => 2.0 - v + ((Math.round(u * 8) + Math.round(v * 3)) % 2) * 0.6);
      K.grime(0, 24, 200, 16, 45, 0.5); K.ivy(184, 120, 14, 40, 47, 0.08);
      // the wall ends in brick toothing either side, so it reads as a bay of the hall
      for (let yy = 24; yy < 160; yy += 4) { const l = 2 + ((yy >> 2) & 1) * 4 + (hsh(yy, 1) < 0.3 ? 4 : 0), r = 2 + ((yy >> 2) & 1) * 4 + (hsh(yy, 2) < 0.3 ? 4 : 0); for (let j = 0; j < 4; j++) { for (let i = 0; i < l; i++) K.clear(i, yy + j); for (let i = 0; i < r; i++) K.clear(199 - i, yy + j); } }
    }, live(g, x, y, f) {
      // moonlight down through the window; the chain hoist sways; a frayed cable spits a spark now and then
      H.shaft(g, x + 133, x + 163, y + 42, x + 110, x + 190, y + 166, '5', 0.13);
      const a = Math.sin(f / 60) * 0.06; for (let k = 0; k < 14; k++) R(g, x + 186 + Math.sin(a) * k * 4, y + 24 + k * 4, 1, 3, k % 2 ? '9' : '8');
      R(g, x + 183 + Math.sin(a) * 56, y + 80, 6, 4, '9'); R(g, x + 185 + Math.sin(a) * 56, y + 84, 2, 4, '9');
      const k = f % 110; if (k < 14) { for (let i = 0; i < 5; i++) { const t = k + i * 2; R(g, x + 30 + Math.sin(i * 2.1) * t * 0.6, y + 26 + t * t * 0.08, 1, 1, i % 2 ? 'l' : '7'); } glow(g, x + 30, y + 26, 6, 'l', 0.5 * (1 - k / 14)); }
    } },
  ] },

  /* 9 FERRIS WHEEL: the far side of the fair, gone to ruin. The great entrance arch with its marquee slumped; a second, older
     wheel that came down and lies against its own tower; the funhouse with its clown face caved in. */
  ferris: { layer: 'far', items: [
    { at: 0.18, p: 0.3, w: 200, h: 140, dy: 150, soft: 0.68, air: ['H', 0.3, 0.42], paint(K) {
      // the fair's great gate: two brick piers with stone caps and lamp globes, an iron arch between them carrying a painted
      // board, FUNFAIR in gilt, a row of bulbs along it; under it a ticket booth with a striped awning and turnstiles, bills
      // pasted up on the piers. Tired rather than ruined: a letter fallen and hanging by its wire, bills torn, paint gone dull.
      for (const [x, seed] of [[8, 1], [162, 2]]) {
        K.bricks(x, 30, 30, 110, 'brick', 2.0, seed); K.rect(x, 30, 3, 110, 'brick', 3.0); K.rect(x + 27, 30, 3, 110, 'brick', 1.0);
        K.rect(x - 3, 24, 36, 6, 'grey', (i, j) => 3.6 - j * 0.4 - i * 0.02); K.rect(x - 3, 30, 36, 1, 'grey', 1.4);
        K.rect(x - 2, 132, 34, 8, 'grey', (i, j) => 3.0 - j * 0.2); K.rect(x + 2, 60, 26, 2, 'grey', 3.0);
        K.rect(x + 13, 14, 4, 10, 'iron', 2.4); K.ell(x + 15, 10, 5, 5, 'cream', (u, v) => 3.8 - u - v);   // the lamp globe
        K.rect(x + 5, 70, 20, 26, 'cream', (i, j) => 2.4 - j * 0.03 + (hsh(i >> 1, j >> 1) < 0.12 ? -1 : 0));   // a bill, torn at the corner
        K.rect(x + 7, 74, 16, 4, 'red', 2.4); K.rect(x + 7, 82, 16, 1, 'iron', 1.6); K.rect(x + 7, 86, 12, 1, 'iron', 1.6); K.cut([[x + 18, 96], [x + 25, 96], [x + 25, 88]]);
        K.rect(x + 5, 102, 20, 22, 'plum', (i, j) => 2.6 - j * 0.04); K.ell(x + 15, 112, 6, 6, 'brass', 2.8); K.grime(x, 62, 30, 20, seed + 4, 0.5); }
      // the arch: an iron girder curving over, a lattice in its spandrels, the board hung under it
      for (let t = 0; t <= 1; t += 0.004) { const xx = 38 + t * 124, yy = 30 - Math.sin(t * Math.PI) * 18; K.rect(xx, yy, 1, 4, 'iron', 2.8 - (t > 0.5 ? 0.6 : 0)); K.px(xx, yy + 4, 'iron', 1.0); }
      for (let k = 0; k < 12; k++) { const x0 = 40 + k * 10; K.line(x0, 34, x0 + 10, 44 - Math.sin(((x0 - 38) / 124) * Math.PI) * 0, 'iron', 1.8); }
      K.rect(44, 34, 112, 16, 'plum', (i, j) => 2.0 - j * 0.06); K.rect(44, 34, 112, 1, 'plum', 3.4); K.rect(44, 49, 112, 1, 'plum', 0.8);
      K.rect(46, 36, 108, 1, 'brass', 2.8); K.rect(46, 47, 108, 1, 'brass', 2.0);
      // the booth: a timber kiosk, the window lit, a striped awning, a sign over it
      K.planks(78, 84, 44, 56, 'wood', 2.0, true, 7, 4); K.rect(78, 84, 2, 56, 'wood', 3.2); K.rect(120, 84, 2, 56, 'wood', 1.0);
      K.window(86, 96, 28, 16, 'lit', 'wood', 1.8, false, 5); K.rect(84, 113, 32, 3, 'wood', 3.0);
      for (let i = 0; i < 52; i++) { const st = ((i / 6) | 0) % 2; K.rect(74 + i, 78, 1, 8 + (i % 6 < 3 ? 1 : 0), st ? 'cream' : 'red', 2.6 - (i > 40 ? 0.4 : 0)); }
      K.poly([[76, 78], [100, 66], [124, 78]], 'red', (xx) => xx < 100 ? 2.8 : 1.8); K.rect(90, 70, 20, 6, 'cream', 3.0);
      for (const tx of [56, 134]) { K.rect(tx, 120, 10, 20, 'iron', 2.0); K.rect(tx - 2, 118, 14, 2, 'iron', 3.0); for (let k = 0; k < 3; k++) K.line(tx + 5, 124, tx + 5 + Math.cos(k * 2.1) * 7, 124 + Math.sin(k * 2.1) * 3, 'brass', 2.6); }
      K.rect(0, 138, 200, 2, 'stone', 2.0); K.ivy(4, 100, 10, 40, 9, 0.18); K.ivy(186, 110, 12, 30, 11, 0.16);
    }, over(g) {
      // the gilt letters on the board: one gone (it hangs below, on its wire)
      const L = 'FUNFAIR'; for (let i = 0; i < 7; i++) { if (i === 3) continue; D_letter(g, 54 + i * 14, 38, L[i], 0, 'm'); }
    }, live(g, x, y, f) {
      // the bulbs along the arch: most still light, a few dead, the odd one flickering; the fallen F swings on its wire
      for (let i = 0; i < 13; i++) { const t = (i + 0.5) / 13, bx = x + 38 + t * 124, by = y + 28 - Math.sin(t * Math.PI) * 18; const on = i !== 4 && i !== 10 && (i !== 7 || hsh(i, f >> 2) < 0.6); R(g, bx, by, 2, 2, on ? 'l' : '2'); if (on) glow(g, bx + 1, by + 1, 5, 'n', 0.35); }
      for (const gx of [23, 177]) glow(g, x + gx, y + 10, 10, 'n', 0.3);
      const a = Math.sin(f / 36) * 0.2, hx = x + 98, hy = y + 50; line(g, hx, hy, hx + Math.sin(a) * 12, hy + 12, '9'); D_letter(g, Math.round(hx + Math.sin(a) * 12) - 4, hy + 12, 'F', a, 'n');
    } },
    { at: 0.5, p: 0.3, w: 230, h: 160, dy: 160, soft: 0.68, air: ['H', 0.3, 0.42], paint(K) {
      // the carousel: a striped tent roof on a ring of rounding boards set with mirrors, a mirrored centre column, a round
      // deck on a panelled skirt; the horses go round on their brass poles (drawn live). Faded and patched, one pole empty.
      const CX = 115;
      K.poly([[CX, 8], [12, 52], [218, 52]], 'red', (xx, yy) => { const a = Math.atan2(yy - 8, xx - CX), seg = Math.floor((a - 0.2) * 9) % 2; return (seg ? 2.6 : 2.0) + (xx < CX ? 0.6 : -0.3) - (yy - 8) * 0.01; });
      K.poly([[CX, 8], [12, 52], [218, 52]], 'cream', (xx, yy) => 3.0 + (xx < CX ? 0.5 : -0.4));
      for (let yy = 8; yy < 52; yy++) for (let xx = 12; xx < 218; xx++) { if (!K.has(xx, yy)) continue; const a = Math.atan2(yy - 8, xx - CX); if (Math.floor(a * 14) % 2) K.px(xx, yy, 'red', 2.2 + (xx < CX ? 0.6 : -0.3) - (yy - 8) * 0.012 + (hsh(xx >> 2, yy >> 2) < 0.05 ? 0.8 : 0)); }
      K.rect(CX - 1, 0, 2, 9, 'iron', 2.6); K.poly([[CX + 1, 0], [CX + 12, 3], [CX + 1, 6]], 'red', 3.0);   // the pole and pennant
      // the rounding boards: plum, gilt edges, a mirror in each bay; the valance scalloped under them
      K.rect(10, 52, 210, 12, 'plum', (i, j) => 2.4 - j * 0.08 - Math.abs(i - 105) * 0.004); K.rect(10, 52, 210, 1, 'brass', 3.0); K.rect(10, 63, 210, 1, 'brass', 2.0);
      for (let x = 18; x < 216; x += 20) { K.ell(x + 4, 58, 3, 3, 'sea', (u, v) => 3.4 - u - v); K.rect(x + 12, 55, 1, 6, 'brass', 2.4); }
      for (let x = 10; x < 220; x += 7) K.ell(x + 3, 64, 3, 3, 'cream', 2.8, 0, Math.PI);
      // the centre column: panels of mirror between gilt pilasters, a drum of painted scenes at the top
      K.rect(CX - 16, 66, 32, 70, 'plum', 1.6);
      for (let k = 0; k < 4; k++) { K.rect(CX - 15 + k * 8, 70, 6, 60, 'sea', (i, j) => 1.6 + (i < 2 ? 1.2 : 0) + (j % 18 === 0 ? 1 : 0)); K.rect(CX - 16 + k * 8, 66, 1, 70, 'brass', 2.8); }
      K.rect(CX - 16, 66, 32, 4, 'brass', 2.4);
      // the deck and its skirt; a fence round it, a ticket stand
      K.ell(CX, 138, 104, 9, 'wood', (u, v) => 2.6 - v * 0.6 - u * 0.4);
      K.rect(11, 138, 208, 14, 'plum', (i, j) => 1.8 - j * 0.06); for (let x = 14; x < 218; x += 16) K.panel(x, 140, 13, 10, 'plum', 2.0);
      K.rect(11, 151, 208, 1, 'brass', 2.4);
      for (let x = 2; x < 228; x += 4) K.rect(x, 152, 1, 8, 'iron', 2.0); K.rect(0, 152, 230, 1, 'iron', 2.8);
      K.rect(206, 118, 18, 34, 'wood', 1.8); K.rect(204, 114, 22, 4, 'red', 2.8); K.window(210, 124, 10, 8, 'lit', 'wood', 1.8, false, 2);
    }, live(g, x, y, f) {
      // the horses go round, slowly, each rising and falling on its pole; the bulbs under the valance
      const t = f / 300;
      const hs = []; for (let i = 0; i < 10; i++) { if (i === 6) continue; const a = i * Math.PI / 5 + t, sx = Math.cos(a), back = Math.sin(a) < 0; hs.push([a, sx, back]); }
      hs.sort((p, q) => (p[2] ? 0 : 1) - (q[2] ? 0 : 1));
      for (const [a, sx, back] of hs) { const hx = Math.round(x + 115 + sx * 92), bob = Math.round(Math.sin(f / 22 + a * 3) * 3), hy = y + (back ? 104 : 112) + bob;
        if (back && Math.abs(sx) < 0.2) continue;
        const B = back ? '9' : '8', T = back ? '8' : 'E', dir = Math.sin(a) > 0 ? -1 : 1;
        R(g, hx, y + 66, 1, 70, back ? 'F' : 'n');
        const X = v => hx + v * dir - (dir < 0 ? 0 : 0);
        R(g, Math.min(X(-6), X(6)), hy, 12, 5, B); R(g, Math.min(X(-6), X(6)), hy, 12, 1, T);
        R(g, Math.min(X(-8), X(-5)), hy - 4, 4, 5, B); R(g, Math.min(X(-11), X(-7)), hy - 6, 5, 3, T);
        R(g, Math.min(X(-7), X(-6)), hy - 5, 2, 4, 'q'); R(g, Math.min(X(-2), X(2)), hy - 1, 5, 2, back ? 'r' : 'q');
        for (const lx of [-5, -3, 3, 5]) R(g, X(lx), hy + 5, 1, 3 + (lx % 2 ? 0 : 1), B); R(g, Math.min(X(6), X(8)), hy, 2, 4, 'f'); }
      for (let i = 0; i < 15; i++) { const bx = x + 14 + i * 14, on = i !== 3 && i !== 11 && (i !== 8 || hsh(i, f >> 2) < 0.6); R(g, bx, y + 66, 2, 2, on ? 'l' : '2'); if (on) glow(g, bx + 1, y + 67, 5, 'n', 0.32); }
      glow(g, x + 215, y + 128, 9, 'n', 0.3);
    } },
    { at: 0.8, p: 0.3, w: 190, h: 150, dy: 150, soft: 0.68, air: ['H', 0.3, 0.42], paint(K) {
      // the funhouse: a striped clapboard front under a scalloped gable, a turret with an onion cap and a pennant, and over the
      // door a great plaster clown face whose grin is the way in. Shabby: boards loose, paint peeling, a crack across the face.
      K.planks(10, 60, 170, 90, 'cream', 2.2, false, 3, 4);
      for (let x = 10; x < 180; x += 14) K.rect(x, 60, 7, 90, 'plum', (i, j) => 2.2 - j * 0.01 + (hsh(i + x, j >> 2) < 0.08 ? 1.2 : 0) - (j % 4 === 3 ? 1.0 : 0));
      K.rect(10, 60, 170, 3, 'wood', 2.8); K.grime(10, 63, 170, 18, 5, 0.5);
      K.poly([[4, 62], [95, 22], [186, 62]], 'red', (xx, yy) => 2.4 + (xx < 95 ? 0.6 : -0.3)); K.tiles(10, 26, 170, 36, 'red', 2.4, 7, 6, 4); K.cut([[0, 0], [95, 0], [95, 22], [4, 62], [0, 62]]); K.cut([[95, 0], [190, 0], [190, 62], [186, 62], [95, 22]]);
      for (let x = 6; x < 186; x += 6) K.ell(x + 3, 63, 3, 2, 'cream', 3.0, 0, Math.PI);       // the scalloped valance
      // the turret at the right, its onion cap and pennant
      K.planks(150, 24, 30, 40, 'plum', 2.2, true, 9, 3); K.rect(150, 24, 2, 40, 'plum', 3.2);
      K.ell(165, 20, 17, 16, 'green', (u, v) => 3.0 - u * 1.2 - v * 0.8 + (Math.abs(Math.round(u * 5)) % 2 ? -0.4 : 0), -Math.PI, 0); K.poly([[160, 6], [165, -4], [170, 6]], 'green', 2.6);
      K.rect(164, -2, 1, 4, 'iron', 2.4); K.window(160, 34, 10, 14, 'dark', 'plum', 2.0, true, 3);
      // the clown: a plaster face over the door, white with rosy cheeks, a red nose, a painted grin round the doorway
      K.ell(80, 82, 34, 30, 'cream', (u, v) => 3.6 - u * 0.9 - v * 0.9 - (u * u + v * v) * 0.7);
      K.ell(80, 52, 22, 8, 'red', (u, v) => 2.6 - u - v, -Math.PI, 0); K.ell(80, 46, 5, 5, 'brass', (u, v) => 3.2 - u - v);   // the hat and its bobble
      for (const sx of [-1, 1]) { K.ell(80 + sx * 30, 74, 7, 9, 'red', (u, v) => 2.8 - u * 0.6 - v * 0.4); }                  // the tufts of hair
      for (const ex of [66, 94]) { K.ell(ex, 74, 6, 5, 'cream', 4.2); K.ell(ex, 75, 3, 3, 'slate', 0.4); K.rect(ex - 5, 66, 10, 1, 'slate', 1.4); }
      for (const cx_ of [58, 102]) K.ell(cx_, 88, 5, 3, 'red', 3.4);
      K.ell(80, 84, 5, 4, 'red', (u, v) => 3.4 - u - v);
      K.ell(80, 104, 24, 14, 'red', (u, v) => 2.6 - v * 0.6, 0, Math.PI); K.ell(80, 104, 20, 10, 'cream', 3.6, 0, Math.PI);
      K.rect(70, 108, 20, 42, 'slate', (i, j) => 0.2 + (j < 4 ? 0.4 : 0)); K.rect(70, 108, 1, 42, 'cream', 2.4); K.rect(89, 108, 1, 42, 'cream', 1.6);   // the door in the grin
      K.line(110, 64, 98, 80, 'cream', 1.6); K.line(98, 80, 104, 92, 'cream', 1.6);           // a crack across the brow
      // the front: a window, posters, a barrel, steps up to the mouth
      K.window(124, 92, 18, 20, 'board', 'cream', 2.2, false, 6); K.window(22, 92, 18, 20, 'lit', 'cream', 2.2, false, 4);
      K.rect(146, 116, 16, 22, 'cream', 2.8); K.rect(148, 118, 12, 6, 'red', 2.6); K.rect(148, 128, 12, 1, 'iron', 1.6);
      K.cyl(28, 128, 14, 20, 'wood', 1.0, 3.0); for (const yy of [131, 143]) K.rect(28, yy, 14, 1, 'iron', 2.0);
      for (let k = 0; k < 3; k++) K.rect(64 - k * 3, 142 + k * 3, 32 + k * 6, 3, 'grey', 3.0 - k * 0.4);
    }, live(g, x, y, f) {
      // its eyes glow on and off (something lives in there)
      const k = 0.5 + 0.5 * Math.sin(f / 30); if (k > 0.2) for (const ex of [66, 94]) { glow(g, x + ex, y + 75, 10, 'C', 0.35 * k); R(g, x + ex - 1, y + 74, 3, 2, 'B'); }
      glow(g, x + 31, y + 102, 10, 'n', 0.28);
    } },
  ] },

  /* 10 STAR COASTER: up in the sky the park's old space rides drift on lumps of rock and cloud. An observatory on a floating
     rock, its dome caved; a coaster loop snapped in half, a car stuck at the top; the rocket ride nosed into a cloud bank. */
  stars: { layer: 'far', items: [
    { at: 0.18, p: 0.22, w: 160, h: 150, dy: 176, lx: 1, soft: 0.68, air: ['3', 0.3, 0.42], paint(K) {
      // the observatory on its floating rock: a drum of dressed stone with pilasters and round-headed windows, a copper dome
      // ribbed and greened, its shutter open and the great telescope looking out; a little annex with a door and a lamp, a
      // railing round the terrace. Under the rock, strata, roots and an old chain trail down into the dark.
      K.poly([[8, 82], [40, 72], [100, 68], [152, 78], [142, 98], [104, 120], [82, 148], [62, 120], [26, 100]], 'stone', (x, y) => 2.4 - (y - 70) * 0.03 + (x - 80) * 0.01);
      for (let yy = 80; yy < 146; yy += 5) for (let x = 0; x < 160; x++) if (K.has(x, yy) && hsh(x >> 3, yy) < 0.7) K.lift(x, yy, -0.7);   // the strata
      for (let k = 0; k < 40; k++) { const x = 20 + hsh(k, 3) * 120, yy = 84 + hsh(3, k) * 40; if (K.has(x, yy)) K.rect(x, yy, 3, 2, 'stone', 3.0 + hsh(k, 5)); }
      K.rect(10, 76, 140, 6, 'green', (i, j) => 2.0 - j * 0.3 + (hsh(i, j) < 0.2 ? 0.8 : 0)); K.cut([[0, 60], [10, 82], [0, 82]]);
      for (const [x0, l] of [[50, 26], [76, 34], [110, 20]]) for (let k = 0; k < l; k++) K.px(x0 + Math.sin(k / 4) * 2, 104 + k, 'wood', 1.8);
      for (let k = 0; k < 18; k++) { K.px(92 + (k & 1), 116 + k * 2, 'iron', 2.6); K.px(92 + (k & 1), 117 + k * 2, 'iron', 1.4); }
      // the drum
      K.stones(48, 40, 64, 36, 'grey', 2.4, 4, 6, 10); K.shade(48, 40, 64, 36, (i) => (i / 63 - 0.6) * 1.6);
      for (const px_ of [48, 66, 92, 108]) K.rect(px_, 40, 4, 36, 'grey', 3.0);
      K.rect(46, 38, 68, 3, 'grey', 3.6); K.rect(46, 74, 68, 3, 'grey', 2.0);
      K.window(56, 50, 7, 12, 'dark', 'grey', 2.4, true, 1); K.window(76, 50, 8, 12, 'lit', 'grey', 2.4, true, 2); K.window(97, 50, 7, 12, 'dark', 'grey', 2.4, true, 3);
      // the dome: copper ribs, verdigris between, the shutter slit open
      K.ell(80, 38, 32, 28, 'green', (u, v) => 2.2 + u * 1.1 - v * 0.6, -Math.PI, 0);
      for (let k = 1; k < 8; k++) { const a = -Math.PI + k * Math.PI / 8; for (let r = 0; r < 1; r += 0.02) K.px(80 + Math.cos(a) * 32 * r, 38 + Math.sin(a) * 28 * r, 'brass', 2.0 + Math.cos(a) * 0.8); }
      K.poly([[86, 10], [96, 12], [90, 38], [84, 38]], 'slate', 0.4);
      K.line(74, 40, 104, 4, 'brass', (t) => 3.0 - t * 0.5, 4); K.ell(105, 4, 4, 4, 'brass', (u, v) => 3.4 + u - v);   // the telescope
      // the annex and terrace
      K.stones(112, 56, 26, 20, 'grey', 2.2, 7, 5, 8); K.poly([[110, 56], [125, 46], [140, 56]], 'slate', (x) => x > 125 ? 3.0 : 2.0); K.door(120, 62, 8, 14, 'wood', 2.0, true);
      K.rect(134, 58, 2, 18, 'iron', 2.4); K.ell(135, 56, 2, 2, 'lamp', 4.0);
      for (let x = 18; x < 48; x += 3) K.rect(x, 70, 1, 6, 'iron', 2.4); K.rect(18, 70, 30, 1, 'iron', 3.0);
      K.ivy(48, 60, 14, 16, 7, 0.16);
    }, live(g, x, y, f) {
      // stardust trickles off the rock's edge like a waterfall, and glitters
      for (let i = 0; i < 14; i++) { const t = (f * 0.6 + i * 9) % 70; R(g, x + 144 + Math.sin(i) * 2, y + 84 + t, 1, 2, t < 30 ? '6' : '5'); }
      glow(g, x + 80, y + 56, 10, 'n', 0.3); glow(g, x + 135, y + 56, 6, 'n', 0.45);
    } },
    { at: 0.5, p: 0.22, w: 200, h: 170, dy: 172, soft: 0.68, air: ['3', 0.3, 0.42], paint(K) {
      // the great loop: twin rails on cross-ties round a vertical circle, painted girders bracing it to a lattice trestle; a
      // car parked at the top of the loop (upside down, its riders long gone), the foot of it all wrapped in cloud.
      const CX = 100, CY = 76, RR = 58;
      for (const [x, top] of [[56, 118], [100, 136], [144, 118]]) { K.rect(x, top, 4, 170 - top, 'plum', (i) => 2.6 - i * 0.4); for (let yy = top + 6; yy < 166; yy += 10) K.line(x + 4, yy, x + 40, yy + 8, 'plum', 1.6); }
      for (let a = 0; a < Math.PI * 2; a += 0.006) { const c = Math.cos(a), sn = Math.sin(a), lit = -c * 0.5 - sn * 0.5;
        K.px(CX + c * RR, CY + sn * RR, 'grey', 3.2 + lit); K.px(CX + c * (RR - 1), CY + sn * (RR - 1), 'grey', 2.6 + lit);
        K.px(CX + c * (RR - 6), CY + sn * (RR - 6), 'grey', 2.8 + lit); K.px(CX + c * (RR - 7), CY + sn * (RR - 7), 'grey', 2.2 + lit); }
      for (let i = 0; i < 64; i++) { if (i === 13 || i === 14) continue; const a = i * Math.PI / 32; K.line(CX + Math.cos(a) * (RR - 6), CY + Math.sin(a) * (RR - 6), CX + Math.cos(a) * RR, CY + Math.sin(a) * RR, 'wood', 1.6); }
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; if (Math.sin(a) > 0.6) continue; K.line(CX + Math.cos(a) * (RR - 7), CY + Math.sin(a) * (RR - 7), CX + Math.cos(a) * 18, CY + Math.sin(a) * 18, 'plum', 2.0, 2); }
      K.ell(CX, CY, 18, 18, 'plum', (u, v) => 1.4 - u * 0.4 - v * 0.4); K.cut([[CX - 13, CY - 12], [CX + 13, CY - 12], [CX + 13, CY + 12], [CX - 13, CY + 12]]);
      K.line(CX - 64, 140, CX - 10, CY + RR, 'grey', 2.6, 2); K.line(CX + 10, CY + RR, CX + 64, 140, 'grey', 2.2, 2);   // the run in and out
      // the car at the top, upside down: red, a gilt stripe, the lap bar hanging
      K.rect(CX - 11, CY - RR + 6, 22, 8, 'red', (i, j) => 2.8 - j * 0.15 - i * 0.03); K.rect(CX - 11, CY - RR + 11, 22, 1, 'brass', 2.8);
      K.ell(CX - 6, CY - RR + 4, 2, 2, 'iron', 2.4); K.ell(CX + 6, CY - RR + 4, 2, 2, 'iron', 2.4); K.rect(CX - 4, CY - RR + 14, 8, 3, 'iron', 2.0);
      // cloud round the foot: puffs lit on top
      for (let i = 0; i < 14; i++) K.ell(6 + i * 15, 160 - (i % 3) * 4 - Math.abs(i - 6) * 0.8, 13 + (i % 2) * 4, 10, 'stone', (u, v) => 3.0 - v * 1.6 - u * 0.3);
    }, live(g, x, y, f) {
      // a red warning lamp blinks on the top of the trestle
      if ((f >> 4) & 1) { R(g, x + 100, y + 135, 3, 2, 'p'); glow(g, x + 101, y + 135, 8, 'p', 0.5); }
    } },
    { at: 0.8, p: 0.22, w: 210, h: 160, dy: 150, soft: 0.68, air: ['3', 0.3, 0.42], paint(K) {
      // the rocket ride on its cloud: a central mast with brass bands and a beacon, four arms out to little rockets (cream with
      // red fins and a porthole), a round deck with a fence, the ticket hut and its neon sign. One arm hangs low, one rocket gone.
      for (let i = 0; i < 12; i++) K.ell(40 + i * 13, 146 - Math.abs(i - 5.5) * 1.6, 14 + (i % 2) * 3, 11, 'stone', (u, v) => 3.0 - v * 1.6 - u * 0.3);
      K.ell(104, 124, 52, 9, 'plum', (u, v) => 2.6 - v * 0.8 - u * 0.4); K.rect(52, 124, 104, 6, 'plum', (i, j) => 1.6 - j * 0.15);
      for (let k = 0; k <= 26; k++) { const a = Math.PI + k * Math.PI / 26, rx = 104 + Math.cos(a) * 50, ry = 124 + Math.sin(a) * 8; K.rect(rx, ry - 6, 1, 6, 'iron', 2.4); }
      for (let x = 54; x < 155; x++) { const a = Math.acos(Math.max(-1, Math.min(1, (x - 104) / 50))); K.px(x, 124 - Math.sin(a) * 8 - 6, 'iron', 3.0); }
      K.cyl(100, 30, 8, 94, 'iron', 1.2, 3.2); for (const yy of [44, 70, 96]) K.rect(99, yy, 10, 3, 'brass', 2.8);
      K.ell(104, 28, 9, 6, 'red', (u, v) => 3.0 - u - v); K.rect(103, 16, 2, 8, 'iron', 2.4);
      const rocket = (rx, ry, tilt) => { for (let j = 0; j < 22; j++) { const wv = j < 7 ? Math.round(j * 0.8) : 5, xo = Math.round(tilt * j); K.rect(rx - wv + xo, ry + j, wv * 2, 1, 'cream', 3.2 - j * 0.02 - (wv > 3 ? 0 : 0)); K.px(rx - wv + xo, ry + j, 'cream', 4.0); K.px(rx + wv - 1 + xo, ry + j, 'cream', 1.8); }
        K.rect(rx - 5 + Math.round(tilt * 10), ry + 10, 10, 3, 'red', 2.6); K.ell(rx + Math.round(tilt * 14), ry + 15, 2, 2, 'sea', 3.4);
        K.poly([[rx - 5 + tilt * 18, ry + 16], [rx - 10 + tilt * 24, ry + 24], [rx - 5 + tilt * 22, ry + 22]], 'red', 2.4); K.poly([[rx + 5 + tilt * 18, ry + 16], [rx + 10 + tilt * 24, ry + 24], [rx + 5 + tilt * 22, ry + 22]], 'red', 1.8); };
      for (const [ax, ay, tilt] of [[46, 54, 0], [168, 48, 0], [148, 86, 0.08]]) { K.line(104, 32, ax, ay, 'iron', 2.4, 2); K.rect(ax, ay, 1, 8, 'iron', 2.0); rocket(ax, ay + 8, tilt); }
      K.line(104, 32, 72, 60, 'iron', 2.0, 2);                                                  // the empty arm
      // the hut and the sign on its pole
      K.planks(162, 98, 30, 28, 'wood', 2.0, true, 5, 4); K.poly([[158, 98], [177, 88], [196, 98]], 'red', (x) => x < 177 ? 3.0 : 2.0); K.window(168, 104, 14, 10, 'lit', 'wood', 1.8, false, 3);
      K.rect(26, 70, 3, 70, 'iron', 2.4); K.rect(2, 59, 54, 14, 'slate', (i, j) => 1.0 + (j === 0 ? 1.2 : 0)); for (let xx = 4; xx < 54; xx += 4) K.px(xx, 60, 'iron', 2.8);
    }, live(g, x, y, f) {
      // the neon sign buzzes: some letters on, one dead, one flickering; the beacon on the mast blinks
      const word = 'ROCKET'; for (let i = 0; i < 6; i++) { const on = i === 2 ? hsh(f >> 2, 3) < 0.5 : i !== 4; if (!on) continue; D_letter(g, x + 5 + i * 8, y + 62, word[i], 0, 's'); }
      glow(g, x + 29, y + 66, 22, 't', 0.25); glow(g, x + 175, y + 109, 9, 'n', 0.3);
      if ((f >> 5) & 1) { R(g, x + 103, y + 14, 3, 2, 'p'); glow(g, x + 104, y + 15, 7, 'p', 0.5); }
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
    { at: 0.8, p: 0.26, w: 170, h: 170, dy: 168, soft: 0.72, air: ['A', 0.28, 0.4], paint(K) {
      // the harbour light on its rocks, three-quarters on with the moon at the upper left: a whitewashed tower rounded in
      // light and shade with two red bands, a corbelled gallery and the lantern room's glazing under a ribbed copper cap;
      // the keeper's cottage beside it, its moonlit gable to us, a chimney throwing its shadow down the slates; a jetty on
      // piles with a hand crane and a dinghy; the sea working at the rocks.
      const CX = 104, T0 = 50, T1 = 150, hw = y => 11 + (y - T0) / (T1 - T0) * 7;
      const cyl = (x, y, lo, hi) => { const u = (x - (CX - hw(y))) / (2 * hw(y)); return lo + (hi - lo) * Math.max(0, Math.cos((u - 0.28) * 2.3)); };
      // the rocks: faceted boulders, lit planes up and to the left, dark and wet low down
      for (const [x, yy, rx, ry, sd] of [[60, 150, 26, 14, 2], [106, 152, 36, 16, 3], [148, 156, 20, 12, 4], [86, 162, 24, 8, 5], [30, 158, 22, 10, 1]])
        K.ell(x, yy, rx, ry, 'stone', (u, v) => { const fa = Math.floor((Math.atan2(v, u) + Math.PI) / (Math.PI / 3) + sd) % 3; return 2.2 - v * 1.6 - u * 0.8 + (fa - 1) * 0.5 + (v > 0.5 ? -0.6 : 0); });
      // the tower
      K.poly([[CX - hw(T0), T0], [CX + hw(T0), T0], [CX + hw(T1), T1], [CX - hw(T1), T1]], 'cream', (x, y) => cyl(x, y, 0.6, 3.8) + (y % 5 === 4 ? -0.5 : 0) + (hsh(Math.floor((x + (Math.floor(y / 5) & 1) * 4) / 8), Math.floor(y / 5)) - 0.5) * 0.35);
      for (let y = T0; y < T1; y++) for (let x = Math.round(CX - hw(y)); x < Math.round(CX + hw(y)); x++) if ((y >= 68 && y < 80) || (y >= 106 && y < 118)) K.px(x, y, 'red', cyl(x, y, 0.3, 3.4) + (y % 5 === 4 ? -0.5 : 0));
      for (const yy of [80, 118]) for (let x = Math.round(CX - hw(yy)); x < Math.round(CX + hw(yy)); x++) { K.px(x, yy, 'cream', cyl(x, yy, 0.2, 1.6)); K.px(x, yy + 1, 'cream', cyl(x, yy, 0.6, 2.4)); }   // the bands' shadow lines
      for (const [wx, wy, kind] of [[CX - 6, 90, 'dark'], [CX + 3, 58, 'lit'], [CX - 4, 124, 'dark']]) { K.window(wx, wy, 4, 8, kind, 'cream', 2.6, true, wy); K.grime(wx - 1, wy + 11, 6, 10, wy, 0.5); }
      K.rect(CX - 12, 144, 22, 6, 'stone', (i, j) => 3.2 - j * 0.3 - i * 0.04); K.rect(CX - 9, 140, 16, 4, 'stone', (i, j) => 3.4 - j * 0.3 - i * 0.04);
      K.door(CX - 4, 122, 9, 18, 'wood', 2.0, true); K.rect(CX - 8, 124, 2, 2, 'iron', 2.6);
      K.grime(CX - 17, 82, 34, 18, 61, 0.4); K.grime(CX - 18, 120, 36, 16, 63, 0.35);
      // the gallery: corbels, a deck seen from just below, the rail round it (the far side dimmer)
      for (let k = -4; k <= 4; k++) { const cx = CX + k * 2.6, l = Math.cos(k / 4 * 1.2); K.poly([[cx - 1, T0], [cx + 1, T0], [cx + 0.5, T0 + 5], [cx - 0.5, T0 + 5]], 'cream', 1.0 + l * 2.6 - (k > 0 ? k * 0.3 : 0)); }
      K.ell(CX, T0 - 1, 20, 4, 'iron', (u, v) => 3.2 - u * 1.2 - v * 1.0);
      for (let k = 0; k <= 16; k++) { const t = Math.PI + k * Math.PI / 16, rx = CX + Math.cos(t) * 19, ry = T0 - 2 + Math.sin(t) * 3; K.rect(rx, ry - 9, 1, 9, 'iron', 1.6); }
      // the lantern: glass panes round the lens, mullions drawn round the curve, a ribbed cap, the vent ball, the vane
      K.rect(CX - 11, T0 - 30, 22, 2, 'iron', (i) => 3.2 - i * 0.1);
      K.rect(CX - 10, T0 - 28, 20, 24, 'sea', (i, j) => 1.2 + Math.max(0, Math.cos((i / 19 - 0.25) * 2.6)) * 1.4 + (j < 3 ? 0.4 : 0));
      K.ell(CX - 1, T0 - 16, 5, 7, 'lamp', (u, v) => 4.6 - (u * u + v * v) * 2.6);
      for (let k = 0; k < 6; k++) { const xx = CX + Math.round(Math.cos(Math.PI - k * Math.PI / 5) * 10); K.rect(xx, T0 - 28, 1, 24, 'iron', 2.0 + (k < 2 ? 0.8 : 0)); }
      for (let k = 0; k < 5; k++) K.px(CX - 7 + k, T0 - 26 + k * 3, 'sea', 4.4);
      for (let k = 0; k <= 16; k++) { const t = k * Math.PI / 16, rx = CX + Math.cos(t) * 19, ry = T0 - 2 + Math.sin(t) * 3; K.rect(rx, ry - 9, 1, 9, 'iron', 2.8 - Math.cos(t) * 0.6); }
      K.with({ y0: T0 - 3, x0: CX, by: 0.6 }, () => K.rect(CX - 20, T0 - 11, 41, 1, 'iron', (i) => 3.4 - i * 0.04));   // the rail's top bar, round the curve
      K.ell(CX, T0 - 30, 14, 12, 'green', (u, v) => { const rib = Math.abs(Math.round(u * 5) - u * 5) < 0.18; return 3.4 - u * 1.4 - v * 0.8 + (rib ? 0.7 : 0); }, -Math.PI, 0);
      K.ell(CX, T0 - 30, 14, 2, 'green', (u) => 1.6 - u * 0.5);
      K.ell(CX, T0 - 44, 3, 3, 'brass', (u, v) => 3.6 - u - v); K.rect(CX, T0 - 58, 1, 12, 'iron', 2.6); K.poly([[CX + 1, T0 - 56], [CX + 7, T0 - 55], [CX + 1, T0 - 54]], 'iron', 3.0);
      // the cottage: its long front, the moonlit gable end to the left, the roof's near slope, a chimney and its shadow
      const DX = -16, DY = -8, FX0 = 26, FX1 = 70, EV = 116, GB = 146, GH = 28, AX = FX0 + DX / 2, AY = EV + DY / 2 - GH;
      K.clip([[FX0, GB], [FX0, EV], [AX, AY], [FX0 + DX, EV + DY], [FX0 + DX, GB + DY]], () => K.stones(FX0 + DX, AY, -DX, GB - AY, 'cream', 3.6, 71, 5, 7));
      K.ell(AX, EV - 10, 3, 4, 'slate', 0.8); K.rect(AX - 3, EV - 7, 7, 1, 'cream', 4.2);
      K.with({ x0: FX0, ky: DY / DX }, () => K.window(FX0 + DX + 4, 124, 7, 9, 'dark', 'cream', 3.4, false, 1));
      K.stones(FX0, EV, FX1 - FX0, GB - EV, 'cream', 2.4, 73, 5, 8); K.shade(FX0, EV, FX1 - FX0, 6, (i, j) => -1.2 + j * 0.2);
      K.window(32, 124, 9, 10, 'lit', 'cream', 2.4, false, 5); K.window(56, 124, 9, 10, 'lit', 'cream', 2.4, false, 6);
      K.door(45, 126, 8, 20, 'wood', 1.8, false); K.poly([[42, 124], [56, 124], [54, 120], [44, 120]], 'slate', 2.8);
      const ROOF = [[FX0 - 2, EV + 1], [FX1 + 2, EV + 1], [FX1 + DX / 2 + 2, AY], [AX, AY]];
      K.clip(ROOF, () => { K.tiles(FX0 + DX, AY, FX1 - FX0 - DX + 4, EV - AY + 2, 'slate', 2.6, 73, 6, 3); });
      K.line(FX0 - 2, EV + 1, AX, AY, 'slate', 4.2); K.rect(FX0 - 2, EV, FX1 - FX0 + 4, 2, 'slate', 1.2);
      K.rect(AX, AY - 1, FX1 + DX / 2 - AX + 2, 2, 'slate', 3.4);
      K.clip(ROOF, () => K.poly([[62, AY], [68, AY], [72, AY + 22], [66, AY + 22]], 'slate', 1.0));   // the chimney's shadow down the slates
      K.bricks(56, AY - 16, 8, 18, 'brick', 3.0, 3); K.bricks(64, AY - 18, 4, 18, 'brick', 1.6, 4); K.rect(55, AY - 18, 10, 2, 'brick', 3.8); K.rect(58, AY - 22, 3, 4, 'brick', 3.2);
      K.cyl(72, 134, 8, 12, 'wood', 1.4, 3.2); K.rect(72, 137, 8, 1, 'iron', 2.2); K.rect(72, 142, 8, 1, 'iron', 2.2);   // a water butt
      for (let x = 2; x < 26; x += 3) { K.rect(x, 140, 1, 8, 'cream', 3.2); K.px(x, 139, 'cream', 3.8); } K.rect(2, 142, 24, 1, 'cream', 2.8);
      // the jetty on its piles, the hand crane with its block, a dinghy at the steps
      K.planks(122, 136, 48, 4, 'wood', 2.8, false, 11, 3); K.rect(122, 140, 48, 1, 'wood', 0.8);
      for (let x = 124; x < 170; x += 9) { K.rect(x, 141, 2, 22, 'wood', 1.6); K.rect(x, 141, 1, 22, 'wood', 2.6); }
      K.rect(156, 104, 3, 32, 'wood', (i) => 3.0 - i * 0.6); K.line(157, 104, 138, 100, 'wood', 3.0, 2); K.line(157, 118, 146, 102, 'wood', 2.0);
      K.poly([[124, 152], [150, 150], [146, 157], [128, 158]], 'red', (x, y) => 2.8 - (y - 150) * 0.3 - (x - 124) * 0.02); K.rect(127, 151, 20, 1, 'wood', 3.6);
      // the sea: dark swell with long glints, foam where it breaks
      K.rect(0, 160, 170, 10, 'sea', (i, j) => 1.6 - j * 0.1 + (hsh(i >> 3, j) < 0.12 ? 1.0 : 0));
      for (let x = 0; x < 170; x++) if (hsh(x, 5) < 0.45) K.px(x, 159 + Math.round(hsh(5, x) * 3), 'grey', 4.0 + hsh(x, 9));
    }, live(g, x, y, f) {
      // the lamp still turns: a beam sweeping out to sea and back, flaring when it faces us; smoke from the crooked chimney;
      // the lantern on the crane's rope swings
      const lx = x + 103, ly = y + 34;
      const a = (f / 60) % (Math.PI * 2), face = Math.cos(a);
      glow(g, lx, ly, 8 + Math.max(0, face) * 16, 'l', 0.5 + Math.max(0, face) * 0.4);
      const dir = Math.sin(a) > 0 ? 1 : -1, len = 70 + Math.abs(Math.sin(a)) * 110;
      if (Math.abs(Math.sin(a)) > 0.15) H.shaft(g, lx - 1, lx + 1, ly, lx + dir * len - 12, lx + dir * len + 12, ly + 10, 'l', 0.22 * Math.abs(Math.sin(a)));
      glow(g, x + 36, y + 129, 9, 'n', 0.3); glow(g, x + 60, y + 129, 9, 'n', 0.3);
      for (let i = 0; i < 5; i++) { const t = ((f * 0.4 + i * 24) % 120) / 120; haze(g, x + 59 + t * 22 + Math.sin(t * 6 + i) * 3, y + 64 - t * 40, 3 + t * 7, 2 + t * 4, '8', 0.2 * (1 - t)); }
      const sw = Math.sin(f / 40) * 0.25, cx = x + 139 + Math.sin(sw) * 14, cy = y + 101 + Math.cos(sw) * 14; line(g, x + 139, y + 101, cx, cy, '9'); R(g, cx - 1, cy, 3, 4, 'n'); glow(g, cx, cy + 2, 8, 'n', 0.4);
    } },
  ] },

  /* 12 STORM CLOUDS: things the storm has torn up and is carrying: a cottage ripped off its ground, roof half gone; the
     park's advertising blimp, torn and sinking; and, behind the THUNDERHEAD, the weather station's mast bent over, its cups
     still spinning. */
  storm: { layer: 'far', items: [
    { at: 0.25, p: 0.24, w: 150, h: 140, dy: 150, soft: 0.66, air: ['2', 0.3, 0.42], paint(K) {
      // a whole cottage carried off by the storm on its clod of garden: a brick ground floor, a timber upper storey jutting
      // out over it, a tall crooked chimney, the picket fence and the washing line still on the lawn. The whole lot rides
      // tilted, and each storey leans its own way, but it hangs together: tie plates, a prop under the jetty.
      K.poly([[10, 100], [138, 92], [124, 112], [90, 132], [46, 124]], 'brick', (x, y) => 2.2 - (y - 92) * 0.06);
      for (const [x0, l] of [[50, 26], [76, 30], [96, 18], [62, 22], [112, 12]]) for (let k = 0; k < l; k++) K.px(x0 + Math.sin(k / 3 + x0) * 2, 110 + k, 'wood', 1.6);
      K.with({ x0: 74, y0: 96, ky: -0.06, kx: 0.14 }, () => {
        K.rect(12, 94, 124, 5, 'green', (i, j) => 2.4 - j * 0.3 + (hsh(i, j) < 0.2 ? 0.8 : 0));
        for (let x = 14; x < 52; x += 4) { K.rect(x, 86, 2, 9, 'cream', 3.0); K.px(x, 85, 'cream', 3.4); } K.rect(14, 89, 38, 1, 'cream', 2.6);
        K.bricks(52, 66, 56, 28, 'brick', 2.4, 3); K.rect(52, 66, 2, 28, 'brick', 3.4);
        K.window(60, 72, 10, 12, 'lit', 'brick', 2.0, false, 2); K.door(82, 74, 10, 20, 'wood', 2.2, false); K.window(96, 72, 8, 12, 'dark', 'brick', 2.0, false, 4);
        K.with({ y0: 66, kx: -0.2 }, () => {
          for (let k = 0; k < 5; k++) K.poly([[48 + k * 14, 66], [54 + k * 14, 66], [52 + k * 14, 70]], 'wood', 2.2);
          K.planks(46, 44, 68, 22, 'wood', 2.2, true, 7, 4); K.rect(46, 64, 68, 2, 'wood', 1.2);
          K.window(54, 48, 9, 10, 'dark', 'wood', 2.0, false, 6); K.window(90, 48, 9, 10, 'lit', 'wood', 2.0, false, 7);
          K.poly([[40, 46], [80, 14], [120, 46]], 'red', (x) => x < 80 ? 3.0 : 2.0); K.tiles(42, 16, 78, 30, 'red', 2.4, 11, 6, 3);
          K.cut([[30, 0], [80, 0], [80, 14], [40, 46], [30, 46]]); K.cut([[80, 0], [130, 0], [130, 46], [120, 46], [80, 14]]); K.rect(38, 45, 84, 2, 'red', 1.2);
          K.with({ y0: 30, kx: 0.25 }, () => { K.bricks(98, 4, 9, 22, 'brick', 2.4, 9); K.rect(97, 2, 11, 2, 'brick', 3.4); K.rect(99, -2, 3, 4, 'brick', 2.8); });
        });
        K.line(112, 92, 112, 66, 'wood', 2.0, 2);                                            // the prop under the jetty
        K.line(18, 74, 50, 72, 'iron', 2.4); K.rect(24, 75, 5, 7, 'cream', 3.2); K.rect(34, 74, 6, 6, 'red', 2.6);   // the washing line
        K.rect(16, 74, 1, 20, 'wood', 2.2);
      });
    }, live(g, x, y, f) {
      // a shutter flaps on one hinge; slates and leaves whirl away; the lit window flickers
      const a = Math.sin(f / 7) * 0.6; g.save(); g.translate(x + 116, y + 52); g.rotate(a); R(g, 0, 0, 6, 12, 'f'); R(g, 1, 1, 4, 10, 'e'); g.restore();
      for (let i = 0; i < 6; i++) { const t = (f * 1.3 + i * 30) % 160; R(g, x + 90 + t * 1.2, y + 20 - Math.sin(t / 10 + i) * 10 - t * 0.2, 2, 1, i % 2 ? 'q' : 'j'); }
      glow(g, x + 66, y + 80, 8, 'n', 0.3 + 0.1 * Math.sin(f / 5));
    } },
    { at: 0.6, p: 0.24, w: 220, h: 130, dy: 144, soft: 0.66, air: ['2', 0.3, 0.42], paint(K) {
      // the park's advertising airship: a fat striped envelope that bellies down in the middle, tail fins braced with wires,
      // PARK! in big letters on its flank, a gondola slung under on its cables with a propeller and sandbags. Riding the
      // storm nose down, patched where it has torn, but still up.
      K.with({ x0: 104, by: 0.18, ky: 0.12 }, () => {
        K.ell(104, 50, 96, 32, 'cream', (u, v) => 3.4 - v * 1.6 - u * 0.4 - (u * u) * 0.6);
        for (let k = -4; k <= 4; k++) for (let j = -32; j <= 32; j++) { const xx = 104 + k * 20 * Math.sqrt(Math.max(0, 1 - (j / 32) ** 2)); if (k & 1) continue; K.px(xx, 50 + j, 'cream', 1.6); }
        for (let yy = 18; yy < 82; yy++) for (let xx = 8; xx < 200; xx++) { if (!K.has(xx, yy)) continue; const band = Math.floor((yy - 18) / 8); if (band % 2 === 1 && Math.abs((xx - 104) / 96) ** 2 + ((yy - 50) / 32) ** 2 < 0.98) K.px(xx, yy, 'red', 2.8 - (yy - 50) / 32 * 1.4 - (xx - 104) / 96 * 0.4); }
        K.rect(36, 38, 72, 18, 'plum', (i, j) => 2.4 - j * 0.06); K.rect(36, 38, 72, 1, 'brass', 3.0); K.rect(36, 55, 72, 1, 'brass', 2.0);
        K.planks(120, 30, 16, 12, 'cream', 2.4, false, 3, 3);                                    // a patch sewn over a tear
        for (const [fx, fy, d] of [[190, 34, -1], [190, 66, 1]]) K.poly([[fx - 18, fy], [fx + 18, fy + d * 22], [fx + 14, fy + d * 2]], 'red', 2.4 + (d < 0 ? 0.6 : -0.3));
        K.line(172, 34, 204, 12, 'iron', 2.4); K.line(172, 66, 204, 88, 'iron', 2.4);
      });
      // the gondola on its cables, the propeller, sandbags
      for (const [x0, x1] of [[80, 84], [130, 120], [104, 102]]) K.line(x0, 80, x1, 104, 'iron', 2.2);
      K.with({ y0: 108, kx: -0.1, x0: 100, ky: 0.08 }, () => {
        K.planks(76, 102, 56, 14, 'wood', 2.2, false, 5, 4); K.rect(76, 102, 56, 1, 'wood', 3.4);
        for (let k = 0; k < 5; k++) K.window(80 + k * 10, 105, 6, 5, k === 2 ? 'lit' : 'dark', 'wood', 2.0, false, k);
        K.rect(132, 106, 6, 4, 'iron', 2.6);
        for (const sx of [82, 96, 116]) { K.line(sx, 116, sx, 122, 'iron', 2.0); K.ell(sx, 124, 3, 3, 'cream', (u, v) => 2.6 - u - v); }
      });
    }, over(g) {
      for (const [i, ch] of [[0, 'P'], [1, 'A'], [2, 'R'], [3, 'K'], [4, '!']]) D_letter(g, 44 + i * 13, 43 + i * 1.6, ch, 0.12, 'm');
    }, live(g, x, y, f) {
      // its running lights blink red and green; the propeller spins
      if ((f >> 5) & 1) { R(g, x + 10, y + 40, 2, 2, 'p'); glow(g, x + 11, y + 41, 6, 'p', 0.5); } else { R(g, x + 200, y + 74, 2, 2, 'h'); glow(g, x + 201, y + 75, 6, 'h', 0.5); }
      const pr = Math.abs(Math.sin(f * 0.7)) * 7; R(g, x + 140, y + 112 - pr, 1, pr * 2 + 1, '8');
    } },
    { at: 0.97, p: 0.24, w: 120, h: 170, dy: 166, stay: 2, soft: 0.66, air: ['2', 0.3, 0.42], paint(K) {
      // the weather station on its knuckle of rock: a lattice mast that bows like a fishing rod in the wind, held by guy wires
      // to iron rings in the rock, the observer's hut clinging at its foot with a barometer by the door and a lamp lit.
      K.poly([[6, 150], [116, 140], [104, 160], [70, 170], [24, 166]], 'stone', (x, y) => 2.6 - (y - 140) * 0.06 + (x - 60) * -0.006);
      for (let k = 0; k < 30; k++) { const x = 10 + hsh(k, 3) * 100, yy = 148 + hsh(3, k) * 14; if (K.has(x, yy)) K.rect(x, yy, 3, 1, 'stone', 3.4); }
      K.with({ y0: 146, bx: -0.55, kx: 0.05 }, () => {
        for (const sx of [-4, 4]) K.line(44 + sx * 1.6, 146, 44 + sx * 0.4, 10, 'iron', 2.8 - (sx > 0 ? 0.8 : 0), 2);
        for (let k = 0; k < 14; k++) { const y0 = 146 - k * 10, w0 = 6.4 - k * 0.12; K.line(44 - w0, y0, 44 + w0 - 1, y0 - 10, 'iron', 1.8); K.rect(44 - w0, y0 - 1, w0 * 2, 1, 'iron', 2.4); }
        K.rect(40, 30, 10, 3, 'iron', 2.8); K.rect(43, 6, 2, 8, 'iron', 2.6);
        K.rect(50, 60, 10, 2, 'iron', 2.6); K.rect(58, 56, 3, 6, 'red', 2.8);                  // a wind vane arm
      });
      for (const [gx, gy] of [[4, 150], [94, 144]]) { K.line(gx, gy, 30, 70, 'iron', 2.0); K.ell(gx, gy, 2, 2, 'iron', 3.0); }
      K.with({ y0: 146, kx: 0.12 }, () => {
        K.planks(62, 112, 40, 34, 'wood', 2.2, true, 4, 4); K.rect(62, 112, 2, 34, 'wood', 3.4);
        K.poly([[56, 114], [82, 96], [108, 114]], 'slate', (x) => x < 82 ? 3.0 : 2.0); K.tiles(58, 98, 50, 16, 'slate', 2.4, 15, 5, 3); K.cut([[50, 90], [82, 90], [82, 96], [56, 114], [50, 114]]); K.cut([[82, 90], [112, 90], [112, 114], [108, 114], [82, 96]]);
        K.window(70, 120, 10, 9, 'lit', 'wood', 2.0, false, 1); K.door(88, 124, 8, 22, 'wood', 1.8, false);
        K.ell(84, 128, 2, 3, 'brass', 3.0); K.rect(68, 134, 14, 2, 'wood', 3.0);
      });
    }, live(g, x, y, f) {
      // the anemometer at the tip: three cups whirling; the lightning rod above it sparks now and then
      const cx = x + 28, cy = y + 16, a = f * 0.4; for (let k = 0; k < 3; k++) { const t = a + k * Math.PI * 2 / 3, ex = cx + Math.cos(t) * 9, ey = cy + Math.sin(t) * 3; line(g, cx, cy, ex, ey, '9'); disc(g, ex, ey, 2, Math.cos(t) > 0 ? '8' : '9'); }
      R(g, cx, cy - 12, 1, 10, '8'); if ((f % 150) < 8) { glow(g, cx, cy - 12, 10, '6', 0.7); for (let i = 0; i < 4; i++) R(g, cx + Math.sin(i * 2 + f) * 4, cy - 12 + Math.cos(i * 3 + f) * 4, 1, 1, '7'); }
      glow(g, x + 78, y + 124, 8, 'n', 0.3);
    } },
  ] },

  /* 13 THE GRAVEYARD: the churchyard's buildings, falling down. The chapel, its roof gone in and the steeple leaning on its
     broken shoulder; a mausoleum with its pillars toppled and an angel who has lost a wing; the gravedigger's cottage, sagging,
     its window lit and its chimney smoking (someone is still in there). */
  grave: { layer: 'far', items: [
    { at: 0.2, p: 0.27, w: 220, h: 176, dy: 176, lx: 1, soft: 0.72, air: ['3', 0.28, 0.4], paint(K) {
      // the chapel, seen three-quarters on with the moon behind it to the right: the long side of the nave toward us in shade,
      // its lancets glowing warm between stepped buttresses whose cheeks catch the moon; the west gable turned to the moon,
      // pale, with a rose window and the door ajar; a tower behind at the left with louvred belfry lights, a clock and a
      // broach spire; a vestry tucked at its foot, a low wall and railing, a few stones. Old, kept, a little mossy.
      const G = 'grey', GY = 170, DX = 28, DY = 14;
      // the tower (behind everything)
      const TX0 = 20, TX1 = 48, TT = 60, tdx = 16, tdy = 8;
      K.stones(TX0, TT, TX1 - TX0, GY - TT, G, 1.9, 29, 6, 9);                                        // its front, in shade
      K.clip([[TX1, GY], [TX1, TT], [TX1 + tdx, TT - tdy], [TX1 + tdx, GY - tdy]], () => K.stones(TX1, TT - tdy, tdx, GY - TT + tdy, G, 3.4, 31, 6, 5));   // its moonlit side
      K.shade(TX0, TT, TX1 - TX0, 4, -0.6);
      for (const yy of [92, 126]) { K.rect(TX0 - 1, yy, TX1 - TX0 + 1, 2, G, 2.6); K.rect(TX0 - 1, yy + 2, TX1 - TX0 + 1, 1, G, 1.0); K.poly([[TX1, yy], [TX1 + tdx, yy - tdy], [TX1 + tdx, yy - tdy + 2], [TX1, yy + 2]], G, 4.2); }   // string courses
      for (const [ox, w0, face] of [[TX0 + 5, 7, 0], [TX0 + 16, 7, 0], [TX1 + 3, 4, 1], [TX1 + 10, 4, 1]]) {   // the belfry lights, louvred
        const yo = face ? -(ox - TX1) * tdy / tdx : 0; K.rect(ox, TT + 8 + yo, w0, 20, G, face ? 2.2 : 0.8); K.ell(ox + w0 / 2 - 0.5, TT + 8 + yo, w0 / 2, 3, G, face ? 2.2 : 0.8, -Math.PI, 0);
        for (let k = 0; k < 6; k++) { K.rect(ox, TT + 10 + yo + k * 3, w0, 1, 'wood', face ? 2.6 : 1.4); K.rect(ox, TT + 11 + yo + k * 3, w0, 1, 'wood', face ? 1.6 : 0.6); } }
      K.ell(34, 108, 7, 7, G, 1.2); K.ell(34, 108, 6, 6, 'cream', (u, v) => 2.6 - v * 0.6 + u * 0.5);       // the clock, gilt hands
      for (let k = 0; k < 12; k++) { const t = k * Math.PI / 6; K.px(34 + Math.cos(t) * 4.5, 108 + Math.sin(t) * 4.5, 'iron', 0.8); }
      K.line(34, 108, 33, 104, 'brass', 3.0); K.line(34, 108, 37, 109, 'brass', 3.0);
      K.rect(TX0 - 2, TT - 3, TX1 - TX0 + 4, 3, G, 2.4); K.poly([[TX1 + 2, TT - 3], [TX1 + tdx + 2, TT - tdy - 3], [TX1 + tdx + 2, TT - tdy], [TX1 + 2, TT]], G, 4.4);   // the parapet
      for (const [px_, py_, lit] of [[TX0 - 2, TT - 3, 0], [TX1 - 1, TT - 3, 1], [TX1 + tdx - 1, TT - tdy - 3, 1]]) { K.rect(px_, py_ - 8, 3, 8, G, lit ? 2.8 : 1.6); K.rect(px_ + 2, py_ - 8, 1, 8, G, lit ? 4.2 : 2.4); K.poly([[px_, py_ - 8], [px_ + 1.5, py_ - 14], [px_ + 3, py_ - 8]], G, lit ? 3.8 : 2.2); }
      // the broach spire: its front face in shade, its right face lit, slates on both, two little lucarnes
      const AX = 41, AY = 4;
      K.poly([[TX0 + 1, TT - 3], [TX1 + 1, TT - 3], [AX, AY]], 'slate', (x, y) => 1.6 + (y - AY) * 0.004);
      K.poly([[TX1 + 1, TT - 3], [TX1 + tdx + 1, TT - tdy - 3], [AX, AY]], 'slate', (x, y) => 3.4 - (y - AY) * 0.006);
      for (let yy = AY + 4; yy < TT - 3; yy += 3) for (let x = 0; x < 220; x++) if (K.has(x, yy) && x > TX0 - 3 && x < TX1 + tdx + 3 && (x + (yy >> 1)) % 4 === 0) K.lift(x, yy, -0.5);
      for (let yy = AY + 6; yy < TT - 3; yy += 3) for (let x = TX0; x < TX1 + tdx + 2; x++) if (K.has(x, yy) && x > 10) K.lift(x, yy, -0.45);
      K.line(TX1 + 1, TT - 4, AX, AY + 1, 'slate', 4.0); K.line(TX0 + 1, TT - 4, AX - 1, AY + 2, 'slate', 2.6);   // the hips catch the light
      K.poly([[33, 40], [36, 33], [39, 40]], 'slate', 2.2); K.rect(34, 37, 4, 3, 'lamp', 1.0);
      K.poly([[50, 34], [53, 28], [56, 32]], 'slate', 3.8); K.rect(51, 31, 3, 3, 'slate', 0.6);
      K.rect(AX, AY - 6, 1, 8, 'iron', 2.6); K.rect(AX - 2, AY - 4, 5, 1, 'iron', 2.6); K.poly([[AX + 1, AY - 6], [AX + 7, AY - 5], [AX + 1, AY - 4]], 'brass', 3.0);
      // the vestry at the tower's foot: a lean-to with a little chimney and a lit window
      K.stones(2, 132, 22, GY - 132, G, 1.8, 37, 5, 7); K.clip([[0, 134], [24, 118], [24, 124], [0, 140]], () => K.tiles(0, 118, 24, 22, 'slate', 2.0, 39, 5, 3));
      K.window(8, 146, 7, 9, 'lit', G, 1.8, false, 3); K.rect(4, 112, 4, 16, 'brick', 2.0); K.rect(4, 112, 1, 16, 'brick', 1.2); K.rect(3, 110, 6, 2, 'brick', 2.6);
      // the nave: the near roof slope, then the long wall in shade
      const NX0 = 46, NX1 = 150, EV = 106, GH = 42, RX = NX1 + DX / 2, RY = EV - DY / 2 - GH;
      const ROOF = [[NX0 - 4, EV + 2], [NX1 + 2, EV + 2], [RX + 1, RY], [NX0 + DX / 2 - 3, RY]];
      K.clip(ROOF, () => { K.tiles(NX0 - 4, RY, NX1 - NX0 + DX, EV - RY + 2, 'slate', 2.2, 5, 7, 4);
        for (let k = 0; k < 26; k++) { const mx = NX0 + hsh(k, 71) * 116, my = EV - 2 - Math.pow(hsh(71, k), 2) * 30; for (let i = 0; i < 4 + (k % 4); i++) K.px(mx + i, my + (i % 2), 'green', 1.6 + hsh(i, k) * 0.8); } });   // moss creeping up from the eaves
      for (let k = 0; k < 9; k++) { const x0 = NX0 + 6 + k * 12; for (let yy = RY + 2; yy < EV; yy++) { const xx = x0 + (yy - RY) * -0.27; if (K.has(xx, yy)) K.lift(xx, yy, -0.25); } }   // the slight wave of the old slates
      K.rect(NX0 + DX / 2 - 3, RY - 2, RX - NX0 - DX / 2 + 4, 2, 'iron', 2.4); for (let x = NX0 + 14; x < RX; x += 5) { K.px(x, RY - 4, 'iron', 2.6); K.px(x, RY - 3, 'iron', 2.0); }
      K.stones(NX0, EV, NX1 - NX0, GY - EV, G, 2.0, 11, 6, 11);
      K.shade(NX0, EV, NX1 - NX0, 8, (i, j) => -1.2 + j * 0.15);                                       // the shadow under the eaves
      K.rect(NX0 - 4, EV + 1, NX1 - NX0 + 6, 2, 'slate', 1.0); K.rect(NX0 - 4, EV + 3, NX1 - NX0 + 6, 1, 'iron', 2.2);   // the gutter
      K.rect(NX1 - 4, EV + 4, 2, GY - EV - 4, 'iron', 1.8); K.rect(NX1 - 3, EV + 4, 1, GY - EV - 4, 'iron', 2.8);
      for (const [wx, kind] of [[52, 'lit'], [80, 'lit'], [108, 'dark'], [134, 'lit']]) {
        K.ell(wx + 4, 120, 7, 6, G, 2.6, -Math.PI, 0); K.ell(wx + 4, 121, 6, 5, G, 1.6, -Math.PI, 0);   // the drip mould
        K.window(wx, 124, 9, 28, kind, G, 2.0, true, wx); K.grime(wx, 155, 9, 12, wx, 0.5); }
      for (const bx of [70, 98, 126]) {                                                               // stepped buttresses: shaded faces, moonlit cheeks
        K.rect(bx, 118, 7, GY - 118, G, 2.2); K.rect(bx + 7, 117, 3, GY - 117, G, 3.8);
        for (const [yy, d] of [[140, 2]]) { K.rect(bx - 1, yy, 9, GY - yy, G, 2.0); K.rect(bx + 8, yy - 1, 4, GY - yy + 1, G, 3.6); K.poly([[bx - 1, yy], [bx + 8, yy], [bx + 12, yy - 1], [bx + 7, yy - 5]], G, 4.2); }
        K.poly([[bx, 118], [bx + 7, 118], [bx + 10, 117], [bx + 6, 110]], G, 4.0); K.grime(bx, 150, 7, 16, bx, 0.4); }
      K.rect(NX0, GY - 6, NX1 - NX0, 6, G, 1.4); K.rect(NX0, GY - 7, NX1 - NX0, 1, G, 2.6);           // the plinth
      // the west gable, turned to the moon: pale stone, the verge's barge board, a rose window, the door ajar on lamplight
      K.clip([[NX1, GY], [NX1, EV], [RX, RY + 2], [NX1 + DX, EV - DY], [NX1 + DX, GY - DY]], () => K.stones(NX1, RY, DX, GY - RY, G, 3.6, 23, 6, 7));
      K.line(NX1 + 2, EV + 2, RX + 1, RY - 1, 'slate', 3.2, 2); K.line(RX + 1, RY - 1, NX1 + DX + 2, EV - DY + 2, 'slate', 4.0, 2);
      K.rect(RX - 1, RY - 10, 3, 10, G, 4.2); K.rect(RX - 4, RY - 7, 9, 2, G, 4.2);                 // the cross on the apex
      K.ell(RX, 100, 8, 8, G, 2.6); K.ell(RX, 100, 7, 7, 'slate', (u, v) => 0.8 + u * 0.4);
      for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4; K.line(RX, 100, RX + Math.cos(t) * 6, 100 + Math.sin(t) * 6, G, 3.4); } K.ell(RX, 100, 2, 2, G, 3.8);
      K.with({ y0: 0, ky: -DY / DX, x0: NX1 }, () => {
        K.rect(RX - 6, GY - 32, 12, 28, G, 2.4); K.ell(RX, GY - 32, 6, 5, G, 2.4, -Math.PI, 0);
        K.rect(RX - 5, GY - 31, 10, 27, 'lamp', (i, j) => 1.2 + j * 0.06); K.ell(RX, GY - 31, 5, 4, 'lamp', 1.2, -Math.PI, 0);
        K.planks(RX - 5, GY - 31, 4, 27, 'wood', 2.4, true, 3, 2);                                     // the door, ajar
        K.rect(RX - 9, GY - 4, 18, 3, G, 4.2); K.rect(RX + 8, GY - 30, 4, 1, 'iron', 2.6); K.rect(RX + 10, GY - 29, 1, 3, 'iron', 2.2);
      });
      K.grime(NX1 + 2, EV - 4, DX - 4, 30, 57, 0.35);
      // ivy up the tower and the vestry, moss along the plinth
      K.ivy(TX0, 120, 14, 40, 41, 0.22); K.ivy(0, 140, 12, 30, 43, 0.18); K.ivy(NX0, 150, 24, 20, 47, 0.12);
      for (let x = NX0; x < NX1 + DX; x++) if (hsh(x, 61) < 0.35) K.px(x, GY - 7 - (x > NX1 ? (x - NX1) * DY / DX : 0), 'green', 2.0 + hsh(x, 3));
      // the churchyard wall and its railing, gravestones, grass
      K.rect(0, GY - 2, 220, 6, 'green', (i, j) => 1.8 - j * 0.25 + (hsh(i, j) < 0.2 ? 0.6 : 0));
      for (const [gx, gh, lit] of [[60, 9, 0], [118, 7, 0], [186, 12, 1], [204, 9, 1]]) { K.rect(gx, GY - gh, 5, gh, G, 2.0); K.rect(gx + 5, GY - gh - 1, 2, gh + 1, G, 3.8); K.ell(gx + 3, GY - gh, 3, 2, G, 3.0, -Math.PI, 0); }
      for (let x = 160; x < 220; x += 3) { K.rect(x, GY - 14, 1, 12, 'iron', 2.2); K.px(x, GY - 15, 'iron', 3.4); } K.rect(160, GY - 12, 60, 1, 'iron', 2.8); K.rect(160, GY - 5, 60, 1, 'iron', 2.2);
    }, live(g, x, y, f) {
      // candlelight in the lancets and through the door, breathing; a thread of smoke from the vestry chimney
      const k = 0.75 + 0.25 * Math.sin(f / 9) * Math.sin(f / 23);
      for (const wx of [56, 84, 138]) glow(g, x + wx, y + 138, 12, 'n', 0.22 * k);
      glow(g, x + 164, y + 150, 16, 'n', 0.3 * k); glow(g, x + 11, y + 150, 7, 'n', 0.3 * k);
      for (let i = 0; i < 5; i++) { const t = ((f * 0.3 + i * 22) % 110) / 110; haze(g, x + 6 - t * 8 + Math.sin(t * 5 + i) * 2, y + 106 - t * 40, 2 + t * 5, 2 + t * 3, '8', 0.18 * (1 - t)); }
    } },
    { at: 0.5, p: 0.27, w: 170, h: 176, dy: 196, soft: 0.68, air: ['3', 0.3, 0.42], paint(K) { K.with({ ty: 26 }, () => {
      // the family mausoleum, top-heavy and proud: a deep pediment on four columns that splay a little under the weight, a
      // drum and a small dome above with an angel at the top leaning out over the path, iron gates, urns on the steps. Iron
      // ties across the portico hold the columns in; moss in every joint.
      const G = 'grey', B = 150;
      K.rect(20, B - 14, 130, 14, G, (i, j) => 3.2 - (j % 5 === 0 ? -0.6 : 0) - j * 0.05); for (let k = 0; k < 3; k++) K.rect(24 + k * 5, B - 14 + k * 5, 122 - k * 10, 1, G, 3.8);
      K.stones(40, 64, 90, B - 78, G, 2.3, 13, 6, 10);
      K.rect(70, 88, 30, B - 102, 'slate', 0.4); K.ell(85, 88, 15, 12, 'slate', 0.4, -Math.PI, 0);
      for (let x = 72; x < 99; x += 4) K.rect(x, 82, 1, B - 96, 'iron', 2.4); K.rect(70, 108, 30, 1, 'iron', 2.8); K.rect(70, 96, 30, 1, 'iron', 2.2);
      for (const [cx, kx] of [[34, 0.07], [56, 0.03], [110, 0.0], [132, -0.06]]) K.with({ y0: B - 14, kx }, () => {
        K.cyl(cx, 64, 8, B - 78, G, 1.6, 4.0); for (let yy = 70; yy < B - 14; yy += 12) K.rect(cx, yy, 8, 1, G, 1.4);
        K.rect(cx - 2, 60, 12, 4, G, 3.6); K.rect(cx - 2, B - 18, 12, 4, G, 3.0); });
      K.rect(26, 74, 118, 2, 'iron', 2.6); for (const xx of [28, 140]) K.rect(xx, 72, 3, 6, 'iron', 3.0);
      // the entablature and the big pediment, overhanging on both sides
      K.rect(16, 52, 138, 9, G, (i, j) => 3.4 - j * 0.25); K.rect(16, 60, 138, 2, G, 1.4);
      for (let x = 18; x < 152; x += 6) K.rect(x, 54, 3, 3, G, 2.2);
      K.poly([[8, 52], [85, 18], [162, 52]], G, (x) => x < 85 ? 3.4 : 2.4); K.poly([[22, 48], [85, 24], [148, 48]], G, (x) => x < 85 ? 2.6 : 1.8);
      K.ell(85, 40, 7, 5, G, (u, v) => 3.4 - u - v); K.ell(85, 40, 4, 3, 'slate', 1.0);
      // the drum, the dome, the angel leaning out
      K.with({ y0: 24, kx: -0.1 }, () => {
        K.stones(70, 6, 30, 18, G, 2.6, 19, 5, 6); for (let x = 72; x < 98; x += 7) K.window(x, 10, 3, 9, 'dark', G, 2.6, true, x);
        K.ell(85, 6, 17, 10, 'green', (u, v) => 3.0 - u * 1.2 - v * 0.5, -Math.PI, 0);
      });
      K.with({ y0: -2, kx: 0.0, x0: 80, ky: 0 }, () => {
        K.rect(87, -12, 4, 10, G, 3.4); K.ell(89, -14, 2, 2, G, 3.8);
        K.poly([[88, -10], [72, -22], [80, -8]], G, 3.8); K.poly([[90, -10], [100, -24], [96, -6]], G, 3.0);
      });
      for (const ux of [24, 140]) { K.rect(ux - 3, B - 20, 10, 6, G, 3.0); K.ell(ux + 2, B - 26, 6, 6, G, (u, v) => 3.6 - u - v); K.rect(ux, B - 34, 4, 3, G, 3.4); K.ivy(ux - 6, B - 40, 14, 16, ux, 0.3); }
      K.ivy(36, 90, 20, 46, 61, 0.16); K.ivy(118, 100, 20, 36, 63, 0.14); K.grime(16, 62, 138, 18, 65, 0.5);
      K.rect(0, B - 2, 170, 4, 'green', (i, j) => 1.8 - j * 0.2 + (hsh(i, j) < 0.2 ? 0.6 : 0));
    }); }, live(g, x, y, f) {
      // a wisp drifts out between the gates and back
      const t = (f % 240) / 240, k = Math.sin(t * Math.PI); glow(g, x + 85 + Math.sin(f / 20) * 6, y + 138 - k * 18, 10, 'C', 0.4 * k); R(g, x + 84 + Math.sin(f / 20) * 6, y + 137 - k * 18, 2, 2, 'B');
    } },
    { at: 0.8, p: 0.27, w: 170, h: 140, dy: 168, soft: 0.68, air: ['3', 0.3, 0.42], paint(K) {
      // the gravedigger's cottage: tall and thin and crooked, a timber upper floor jutting over a stone ground floor, a tall
      // chimney wandering up the gable, a lean-to shed with tools hung on its wall; a wheelbarrow, a spade in a mound. The
      // window is lit: someone is still at home.
      const GY = 136;
      K.with({ y0: GY, kx: 0.06 }, () => {
        K.stones(30, 96, 70, GY - 96, 'grey', 2.4, 3, 5, 8); K.rect(30, 96, 2, GY - 96, 'grey', 3.6);
        K.window(42, 104, 12, 12, 'lit', 'grey', 2.4, false, 2); K.door(70, 108, 12, 28, 'wood', 2.2, true);
        K.with({ y0: 96, kx: -0.16 }, () => {
          for (let k = 0; k < 5; k++) K.poly([[28 + k * 17, 96], [34 + k * 17, 96], [32 + k * 17, 102]], 'wood', 2.2);
          K.planks(24, 62, 84, 34, 'wood', 2.2, true, 5, 4); K.rect(24, 94, 84, 2, 'wood', 1.2);
          for (let k = 0; k < 4; k++) K.line(24 + k * 28, 62, 24 + k * 28 + 14, 94, 'wood', 3.0, 2);   // the half-timbering's braces
          K.window(36, 70, 10, 12, 'dark', 'wood', 2.0, false, 4); K.window(78, 70, 10, 12, 'dark', 'wood', 2.0, false, 6);
          K.with({ x0: 64, by: -0.06 }, () => {
            K.poly([[14, 64], [64, 18], [116, 64]], 'slate', (x) => x < 64 ? 3.0 : 2.0); K.tiles(16, 20, 100, 44, 'slate', 2.3, 21, 6, 3);
            K.cut([[0, 0], [64, 0], [64, 18], [14, 64], [0, 64]]); K.cut([[64, 0], [130, 0], [130, 64], [116, 64], [64, 18]]); K.rect(12, 63, 106, 2, 'slate', 1.0);
          });
          K.with({ y0: 40, bx: 0.9 }, () => { K.bricks(100, 4, 10, 40, 'brick', 2.4, 5); K.rect(99, 2, 12, 2, 'brick', 3.4); K.rect(101, -2, 3, 4, 'brick', 2.8); K.rect(106, -1, 3, 3, 'brick', 2.2); });
        });
      });
      // the shed: a lean-to of boards, tools on its wall, a lantern hook
      K.with({ y0: GY, kx: -0.12 }, () => {
        K.planks(100, 100, 40, 36, 'wood', 1.8, true, 9, 5); K.poly([[98, 102], [140, 92], [142, 98], [100, 106]], 'slate', 2.8);
        K.line(108, 108, 108, 130, 'wood', 2.6); K.rect(105, 128, 7, 4, 'iron', 2.8);           // a spade
        K.line(118, 106, 124, 130, 'wood', 2.6); for (let k = 0; k < 4; k++) K.rect(121 + k, 128, 1, 4, 'iron', 2.6);   // a rake
        K.ell(132, 114, 4, 4, 'iron', 2.2); K.ell(132, 114, 2, 2, 'iron', 0.4);                   // a coil of rope
      });
      // a wheelbarrow, a mound and a spade in it, a picket gate
      K.ell(18, 132, 14, 6, 'brick', (u, v) => 2.4 - v * 1.2, -Math.PI, 0); K.line(16, 128, 22, 106, 'wood', 2.8); K.rect(19, 106, 6, 2, 'wood', 3.0);
      K.poly([[140, 126], [164, 122], [160, 132], [144, 132]], 'wood', 2.4); K.ell(146, 134, 3, 3, 'iron', 2.4); K.line(160, 124, 168, 116, 'wood', 2.6);
      K.ivy(30, 110, 12, 26, 71, 0.22);
      K.rect(0, GY, 170, 4, 'green', (i, j) => 1.8 - j * 0.2 + (hsh(i, j) < 0.2 ? 0.6 : 0));
    }, live(g, x, y, f) {
      const k = 0.75 + 0.25 * Math.sin(f / 11); glow(g, x + 50, y + 110, 14, 'n', 0.4 * k);
      for (let i = 0; i < 6; i++) { const t = (f * 0.35 + i * 20) % 110; haze(g, x + 104 + t * 0.35 + Math.sin(t / 12) * 3, y + 2 - t * 0.5, 6 + t * 0.12, 5 + t * 0.08, '9', 0.3 * (1 - t / 110)); }
    } },
  ] },

  /* 14 MANOR HALLS: the house's grand rooms, falling in. The great staircase with its middle flight collapsed; the ballroom
     chandelier come down through the floor beside a broken grand piano; a wall blown open to the night garden. */
  halls: { layer: 'mid', items: [
    { at: 0.2, p: 0.44, w: 200, h: 170, dy: 212, soft: 0.78, air: ['f', 0.3, 0.44], paint(K) {
      // the great staircase, drawn with a flourish: a flight that sweeps up from the left in a bowed curve to a landing on
      // columns, the banister riding it with a scrolled end, a red runner held by brass rods; behind it a bay of panelled
      // wall under an arch, a tall window, portraits hung up the stair, each a little more askew than the last.
      const W = 'wood';
      K.rect(20, 10, 170, 150, 'plum', (i, j) => 1.2 + (((i >> 3) + (j >> 4)) % 2 ? 0.25 : 0) - j * 0.004);
      K.cut([[19, 9], [100, 9], [19, 40]]); K.cut([[100, 9], [191, 9], [191, 40]]); K.with({ x0: 105, by: 0.5 }, () => K.rect(20, 40, 170, 1, W, 3.0));
      for (const px_ of [20, 184]) { K.cyl(px_, 30, 6, 130, W, 1.0, 3.0); K.rect(px_ - 1, 28, 8, 3, W, 3.4); }
      K.rect(20, 128, 170, 32, W, 1.5); for (let x = 24; x < 186; x += 20) K.panel(x, 132, 17, 24, W, 1.7); K.rect(20, 126, 170, 2, W, 3.0);
      K.window(132, 34, 30, 60, 'dark', 'plum', 1.4, true, 3); for (const yy of [52, 72]) K.rect(132, yy, 30, 1, W, 2.4);
      K.rect(128, 34, 4, 62, 'red', (i, j) => 2.0 + (i % 2) * 0.6); K.rect(162, 34, 4, 62, 'red', (i, j) => 1.6 + (i % 2) * 0.6);
      for (const [fx, fy, rot] of [[34, 70, -0.08], [62, 52, 0.06], [92, 34, -0.12]]) K.with({ x0: fx + 8, ky: rot, y0: fy + 10, kx: -rot }, () => {
        K.rect(fx, fy, 16, 20, 'brass', (i, j) => 2.4 + (i < 2 || j < 2 ? 0.8 : 0) - (i > 13 || j > 17 ? 0.8 : 0)); K.rect(fx + 2, fy + 2, 12, 16, 'green', (i, j) => 1.0 + (j < 8 ? 0.4 : 0));
        K.ell(fx + 8, fy + 8, 3, 4, 'cream', 2.4); });
      // the landing on columns, the flight curving up to it
      K.rect(116, 96, 74, 6, W, (i, j) => 3.0 - j * 0.3); K.rect(116, 102, 74, 2, W, 1.0);
      for (const cx of [124, 176]) { K.cyl(cx, 104, 6, 56, W, 1.0, 3.0); K.rect(cx - 1, 104, 8, 2, W, 3.2); }
      K.with({ x0: 10, by: -0.4, y0: 0 }, () => {
        for (let k = 0; k < 18; k++) { const sx = 10 + k * 6, sy = 156 - k * 3.4; K.rect(sx, sy, 8, 2, W, 3.0); K.rect(sx, sy + 2, 8, 4, W, 1.6); K.rect(sx + 1, sy - 1, 7, 2, 'red', 2.4); K.px(sx + 1, sy + 1, 'brass', 3.2); }
        K.poly([[10, 162], [8, 158], [116, 96], [118, 104]], W, 1.2);
        for (let k = 0; k < 36; k++) { const bx = 12 + k * 3, by = 156 - k * 1.7; K.rect(bx, by - 18, 1, 16, W, 2.4); }
        K.line(10, 138, 118, 78, W, (t) => 3.4 - t * 0.6, 3);
      });
      K.rect(118, 78, 72, 3, W, 3.2); for (let x = 120; x < 190; x += 4) K.rect(x, 81, 1, 15, W, 2.4);
      K.ell(8, 136, 5, 5, W, (u, v) => 3.2 - u - v); K.rect(4, 138, 9, 24, W, (i) => 2.8 - i * 0.18);   // the newel post and its scroll
      K.rect(6, 112, 1, 22, 'brass', 3.0); K.ell(6, 110, 3, 3, 'lamp', 3.6);
    }, live(g, x, y, f) { const k = 0.8 + 0.2 * Math.sin(f / 7) * Math.sin(f / 19); glow(g, x + 6, y + 110, 16, 'n', 0.4 * k); R(g, x + 5, y + 108, 2, 3, 'l'); } },
    { at: 0.5, p: 0.44, w: 210, h: 170, dy: 212, soft: 0.78, air: ['f', 0.3, 0.44], paint(K) {
      // the ballroom: pilasters and long mirrors, swagged curtains, a gilt cornice; the grand piano on its three legs (one
      // shimmed with a book, so it stands, just), its lid propped up high; the chandelier hangs above (drawn live).
      const W = 'wood';
      K.rect(0, 20, 210, 150, 'red', (i, j) => 0.8 + (((i >> 2) + (j >> 2)) % 3 === 0 ? 0.3 : 0) - j * 0.004);
      K.rect(0, 12, 210, 8, 'brass', (i, j) => 2.6 - j * 0.2 + (i % 6 < 2 ? 0.5 : 0)); K.rect(0, 20, 210, 2, 'brass', 1.2);
      for (const px_ of [4, 70, 136, 200]) { K.rect(px_, 22, 8, 130, 'cream', (i) => 3.0 - i * 0.2); K.rect(px_ - 1, 22, 10, 4, 'brass', 2.8); }
      for (const mx of [24, 156]) { K.rect(mx, 34, 30, 100, 'brass', 2.0); K.rect(mx + 2, 36, 26, 96, 'sea', (i, j) => 1.4 + (i < 6 ? 0.8 : 0) + (j < 8 ? 0.4 : 0)); for (let k = 0; k < 20; k++) K.px(mx + 6 + k * 0.4, 40 + k * 2, 'sea', 3.6); }
      for (const cx of [86, 120]) { K.rect(cx, 22, 12, 130, 'plum', (i, j) => 2.2 + Math.sin(i * 1.4) * 0.6); }
      K.with({ x0: 104, by: 0.4 }, () => K.rect(80, 22, 50, 8, 'plum', (i, j) => 2.6 - j * 0.15));
      K.rect(0, 150, 210, 20, W, (i, j) => 1.6 + (i % 18 === 0 ? -0.8 : 0) + (j === 0 ? 1.2 : 0));
      // the piano: case, lid propped, keyboard, legs, the book under the short one
      K.with({ x0: 110, y0: 150, ky: -0.05 }, () => {
        K.poly([[60, 112], [150, 112], [164, 104], [160, 124], [60, 124]], 'slate', (x, y) => 1.6 + (y < 114 ? 1.6 : 0) - (x - 60) * 0.004);
        K.poly([[64, 112], [150, 112], [126, 54]], 'slate', (x, y) => 2.0 - (y - 54) * 0.008 + (x < 110 ? 0.6 : 0)); K.line(110, 112, 118, 70, 'brass', 2.8);
        K.rect(60, 124, 30, 4, 'cream', (i) => 3.6 - (i % 3 === 2 ? 2.4 : 0)); for (let k = 0; k < 10; k++) K.rect(61 + k * 3, 124, 1, 2, 'slate', 0.4);
        for (const lx of [64, 146]) { K.rect(lx, 128, 4, 22, 'slate', 2.0); K.rect(lx - 1, 146, 6, 3, 'brass', 2.8); }
        K.rect(104, 128, 4, 16, 'slate', 2.0); K.rect(100, 144, 12, 6, 'red', (i, j) => 2.6 - j * 0.3); K.rect(100, 146, 12, 1, 'cream', 3.4);
      });
      K.rect(70, 140, 14, 6, W, 2.6); K.rect(72, 146, 2, 4, W, 1.4); K.rect(80, 146, 2, 4, W, 1.4);   // the stool
    }, live(g, x, y, f) {
      // the chandelier: a brass hoop of candles on its chain, swaying a little; crystals catching the light by turns
      const a = Math.sin(f / 46) * 0.06, cx = x + 105 + Math.sin(a) * 40, cy = y + 52;
      for (let k = 0; k < 10; k++) R(g, x + 105 + Math.sin(a) * k * 4, y + 2 + k * 4, 1, 3, k % 2 ? 'F' : 'n');
      fill(g, 'F'); g.beginPath(); g.ellipse(cx, cy, 24, 5, 0, 0, Math.PI * 2); g.fill(); fill(g, 'n'); g.beginPath(); g.ellipse(cx, cy - 1, 22, 3, 0, 0, Math.PI); g.fill();
      for (let k = 0; k < 7; k++) { const t = k / 6, px = cx - 22 + t * 44, py = cy - 2 - Math.sin(t * Math.PI) * 2; R(g, px, py - 5, 1, 4, 'D'); R(g, px, py - 7, 1, 2, 'l'); glow(g, px, py - 7, 5, 'n', 0.35); }
      for (let k = 0; k < 9; k++) { const t = k / 8, px = cx - 20 + t * 40; R(g, px, cy + 4 + (k % 2) * 2, 1, 3, '6'); }
      glow(g, cx, cy, 34, 'n', 0.12);
      for (let k = 0; k < 3; k++) { const i = ((f >> 4) + k * 7) % 30, gx = cx - 20 + hsh(i, 9) * 40, gy = cy + 5; glow(g, gx, gy, 3, '6', 0.6); }
    } },
    { at: 0.8, p: 0.44, w: 190, h: 170, dy: 212, soft: 0.78, air: ['f', 0.3, 0.44], paint(K) {
      // the garden room: a panelled wall papered above, and a pair of tall French doors flung open onto the night garden, the
      // curtains blowing in; a portrait hangs askew by them and a palm stands in its pot. Through the doors, the moon and a
      // bare tree. The doors lean and the frame is a little out of square, but it all still opens and shuts.
      const W = 'wood';
      K.rect(0, 10, 190, 160, 'green', (i, j) => 1.0 + (((i >> 3) & 1) ? 0.3 : 0) + (hsh(i >> 3, j >> 3) < 0.1 ? 0.4 : 0));
      K.rect(0, 120, 190, 50, W, 1.5); for (let x = 4; x < 190; x += 22) K.panel(x, 124, 19, 40, W, 1.7); K.rect(0, 118, 190, 2, W, 3.0);
      K.rect(0, 6, 190, 6, W, (i, j) => 3.0 - j * 0.3);
      K.with({ y0: 168, kx: 0.05 }, () => {
        K.rect(60, 30, 70, 140, W, 2.6); K.ell(95, 30, 35, 22, W, 2.6, -Math.PI, 0);
        K.rect(64, 34, 62, 136, 'slate', 0.2); K.ell(95, 34, 31, 19, 'slate', 0.2, -Math.PI, 0);
        K.ell(112, 40, 9, 9, 'grey', (u, v) => 4.2 - u * 0.5 - v * 0.5);
        K.line(80, 170, 82, 90, W, 0.8, 2); for (let k = 0; k < 7; k++) K.line(81, 110 - k * 4, 81 + (k % 2 ? 1 : -1) * (8 + k * 2), 100 - k * 6, W, 0.8);
        K.rect(64, 150, 62, 20, 'green', (i, j) => 0.6 + (hsh(i, j) < 0.2 ? 0.6 : 0));
        for (const [dx, sk] of [[46, 0.12], [128, -0.1]]) K.with({ x0: dx, ky: sk }, () => {
          K.rect(dx, 36, 16, 132, W, 2.4); for (let r = 0; r < 6; r++) K.rect(dx + 2, 40 + r * 21, 12, 18, 'sea', (i, j) => 1.0 + (i < 3 ? 0.8 : 0)); });
      });
      for (const [cx, d] of [[52, -1], [138, 1]]) K.with({ y0: 30, bx: d * 0.5 }, () => K.rect(cx, 26, 14, 140, 'red', (i, j) => 2.2 + Math.sin(i * 1.3 + j * 0.05) * 0.6));
      K.with({ x0: 20, y0: 50, kx: 0.15, ky: -0.12 }, () => { K.rect(10, 34, 26, 32, 'brass', 2.6); K.rect(13, 37, 20, 26, 'plum', 1.4); K.ell(23, 46, 5, 6, 'cream', 2.4); K.rect(17, 54, 12, 9, 'slate', 1.0); });
      K.cyl(160, 140, 16, 26, 'brick', 1.2, 3.0); for (let k = 0; k < 7; k++) K.line(168, 140, 168 + Math.cos(-0.4 - k * 0.38) * 20, 140 + Math.sin(-0.4 - k * 0.38) * 26, 'green', 2.4, 2);
    }, live(g, x, y, f) {
      // the moon's light falling in through the doors
      H.shaft(g, x + 66, x + 126, y + 36, x + 50, x + 160, y + 168, '5', 0.12);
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
  if (it.paint) { const K = Kit(it.w, it.h); it.paint(K); K.light(it.lx || -1, it.lt); [c, g] = K.render(it.soft); const old = BB.D.use(g); if (it.over) it.over(g); BB.D.use(old); if (it.air) air(g, it.w, it.h, it.air[0], it.air[1], it.air[2]); }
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
