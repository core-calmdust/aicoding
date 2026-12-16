/* PENGUIN SLIDER — the faces of the story and the screens (claude/bitbox-penguin-spec.md §5): Pino from the front (his
   red scarf, the brass goggles up on his head), Granny Norda (the colony's elder: a knitted shawl, little round glasses,
   a tuft of white feathers) and Kai the albatross (the colony's lookout, a satchel). Drawn with paths in the game's
   palette, snapped and outlined like every other picture, baked once per expression. Also the small heads of the HUD
   and the CAUGHT! screen. */
(function () {
'use strict';
const A = window.PenguinArt, { BP, H } = A, cv = A.cv;
const C = new Map();
const PAL = Object.values(BP);
function bake(key, w, h, fn) {
  let c = C.get(key); if (c) return c;
  const can = cv(w, h), g = can.getContext('2d'); fn(g);
  c = A.toCanvas(A.finish(can, PAL, BP.ink, 1), w, h); C.set(key, c); return c;
}
// eyes: big and glossy — open, shut (a happy arc), wide, sad, line (gritted), spin. look: the gaze sideways
function eye(g, x, y, s, kind, look, iris) {
  look = look || 0;
  if (kind === 'shut') { H.curve(g, [x - 8 * s, y + 2 * s, x - 3 * s, y - 5 * s, x + 3 * s, y - 5 * s, x + 8 * s, y + 2 * s], 'ink', 3.4 * s); H.line(g, [x + 8 * s, y + 2 * s, x + 10 * s, y + 4 * s], 'ink', 2 * s); return; }
  if (kind === 'line') { H.curve(g, [x - 8 * s, y - 1 * s, x, y + 1.5 * s, x + 8 * s, y - 1 * s], 'ink', 3.4 * s); return; }
  const rx = (kind === 'wide' ? 9.4 : 10) * s, ry = (kind === 'wide' ? 12 : 13) * s;
  H.ell(g, x, y, rx, ry, 'ink');
  // the iris: dark with the sky's blue welling up from below
  H.ell(g, x + look * 2 * s, y + 3 * s, rx - 2.6 * s, ry - 5 * s, iris || 'pg3');
  H.ell(g, x + look * 2 * s, y + 5.5 * s, rx - 4.6 * s, ry - 8.6 * s, iris ? 'ln2' : 'pg4');
  H.ell(g, x + look * 2 * s, y - 0.5 * s, rx - 3.6 * s, ry - 6.4 * s, 'ink');
  // the shine: a big window of light, a small one, a sparkle
  H.ell(g, x - 3.6 * s + look * s, y - 5 * s, 3.8 * s, 4.4 * s, 'white');
  H.ell(g, x + 3.8 * s + look * s, y + 4.4 * s, 1.8 * s, 1.8 * s, 'white');
  H.ell(g, x + 1.6 * s + look * s, y - 7 * s, 1 * s, 1 * s, 'white');
  if (kind === 'wide') H.ell(g, x, y, rx * 0.35, ry * 0.3, 'ink');
  if (kind === 'sad') { H.curve(g, [x - 9 * s, y - 15 * s, x, y - 18 * s, x + 8 * s, y - 20 * s], 'ink', 2.6 * s); H.ell(g, x - 6 * s, y + 13 * s, 2.4 * s, 4 * s, 'ic5'); H.ell(g, x - 6.6 * s, y + 12 * s, 0.9 * s, 1.5 * s, 'white'); }
}
// blush: a soft oval, three little strokes, a glint
function blush(g, x, y, s, a) {
  H.ell(g, x, y, 10 * s, 6 * s, 'pk2');
  for (let k = -1; k <= 1; k++) H.line(g, [x + k * 4 * s - 1.4 * s, y + 2 * s, x + k * 4 * s + 1.4 * s, y - 2 * s], 'pk1', 1.3 * s);
  H.ell(g, x + (a || 1) * 4 * s, y - 2.6 * s, 1.6 * s, 1 * s, 'white');
}
// a penguin's beak, small and round (open: a little triangle of mouth with a tongue)
function beak(g, x, y, s, open, col) {
  col = col || ['or1', 'or2', 'or3'];
  if (open) {
    H.blob(g, [x - 10 * s, y + 1 * s, x, y - 4 * s, x + 10 * s, y + 1 * s, x + 6 * s, y + 4 * s, x - 6 * s, y + 4 * s], col[1]);
    H.blob(g, [x - 8 * s, y + 5 * s, x + 8 * s, y + 5 * s, x + 4 * s, y + 15 * s * open, x - 4 * s, y + 15 * s * open], 'rd0');
    H.ell(g, x, y + (6 + 6 * open) * s, 4.4 * s, 3 * s * open, 'rd3');
    H.blob(g, [x - 7 * s, y + 4 * s, x + 7 * s, y + 4 * s, x + 4 * s, y + 7 * s, x - 4 * s, y + 7 * s], col[0]);
  } else {
    H.blob(g, [x - 10 * s, y, x, y - 5 * s, x + 10 * s, y, x + 3 * s, y + 9 * s, x - 3 * s, y + 9 * s], col[1]);
    H.line(g, [x - 8 * s, y + 2 * s, x + 8 * s, y + 2 * s], col[0], 1.4 * s);
  }
  H.ell(g, x - 3.6 * s, y - 1.4 * s, 3 * s, 1.5 * s, col[2]);
}
// feathers: a row of soft crescents
function fluff(g, pts, c, w) { for (let i = 0; i < pts.length; i += 2) H.curve(g, [pts[i] - 3, pts[i + 1], pts[i], pts[i + 1] + 2, pts[i] + 3, pts[i + 1]], c, w || 1.2); }

/* ---------------- Pino, front ---------------- */
// expr: smile | joy | shout | oh | sad | grit
function pino(expr) {
  return bake('pino' + expr, 200, 210, g => {
    const cx = 100, up = expr === 'joy' || expr === 'shout';
    // feet, peeking out under him
    for (const sd of [-1, 1]) { H.ell(g, cx + sd * 26, 204, 17, 7, 'or0'); H.ell(g, cx + sd * 26, 202.5, 15, 5.6, 'or1'); H.ell(g, cx + sd * 24, 201, 8, 2.6, 'or2'); for (const k of [-1, 0, 1]) H.line(g, [cx + sd * 26 + k * 6, 199, cx + sd * 26 + k * 7, 206], 'or0', 1); }
    // flippers (up and waving for joy and a shout)
    for (const sd of [-1, 1]) {
      g.save(); g.translate(cx + sd * 50, 146); g.rotate(sd * (up ? -2.25 : 0.42));
      H.blob(g, [-11, -4, 11, -4, 13, 22, 6, 46, -2, 50, -10, 40, -14, 16], 'pg1');
      H.blob(g, [sd * 4, 0, sd * 10, 4, sd * 10, 24, sd * 4, 44, sd * 1, 44, sd * 3, 20], 'bl1');
      H.curve(g, [-sd * 7, 2, -sd * 9, 20, -sd * 4, 40], 'pg3', 2.4);
      g.restore();
    }
    // the body: a round egg, the white belly, soft shading and a few feathers
    H.ell(g, cx, 168, 56, 46, 'pg1'); H.ell(g, cx - 20, 150, 16, 22, 'pg2'); H.ell(g, cx - 26, 146, 5, 10, 'pg3');
    H.ell(g, cx, 178, 44, 38, 'bl1'); H.ell(g, cx - 4, 172, 38, 32, 'bl2'); H.ell(g, cx - 16, 164, 12, 14, 'white');
    H.curve(g, [cx + 30, 160, cx + 38, 182, cx + 30, 204], 'bl0', 3);
    fluff(g, [cx - 8, 192, cx + 6, 196, cx + 20, 190, cx + 14, 180, cx + 26, 172], 'bl0', 1.2);
    // the head: big and round, black with a blue sheen
    H.ell(g, cx, 84, 66, 60, 'pg1');
    H.ell(g, cx + 8, 96, 60, 50, 'pg0'); H.ell(g, cx - 2, 80, 62, 56, 'pg1');
    H.ell(g, cx - 22, 52, 28, 18, 'pg2', -0.3); H.ell(g, cx - 30, 46, 12, 6, 'pg3', -0.4); H.ell(g, cx - 34, 44, 4, 2.2, 'pg4', -0.4);
    // the white face: two round lobes round the eyes meeting under the beak, shaded at the chin
    H.blob(g, [cx - 52, 92, cx - 42, 64, cx - 18, 60, cx - 2, 76, cx + 2, 76, cx + 18, 60, cx + 42, 64, cx + 52, 92, cx + 40, 122, cx, 134, cx - 40, 122], 'bl2');
    H.blob(g, [cx - 40, 118, cx - 20, 128, cx, 132, cx + 20, 128, cx + 40, 118, cx + 30, 132, cx, 138, cx - 30, 132], 'bl0');
    // cheeks and eyes
    blush(g, cx - 34, 112, 1, -1); blush(g, cx + 34, 112, 1, 1);
    const ek = expr === 'joy' ? 'shut' : expr === 'oh' ? 'wide' : expr === 'sad' ? 'sad' : expr === 'grit' ? 'line' : 'open';
    eye(g, cx - 23, 92, 1, ek, 0.4); eye(g, cx + 23, 92, 1, ek, -0.4);
    if (expr === 'grit') for (const sd of [-1, 1]) H.line(g, [cx + sd * 12, 76, cx + sd * 34, 80], 'ink', 3.4);
    // the beak
    const open = expr === 'shout' ? 1 : expr === 'joy' ? 0.8 : expr === 'oh' ? 0.6 : 0;
    beak(g, cx, 106, 1.25, open);
    if (!open && expr !== 'sad' && expr !== 'grit') H.curve(g, [cx - 6, 118, cx - 2, 121, cx + 2, 121, cx + 6, 118], 'pg2', 1.6);
    // the scarf: red wool wound round twice, chunky knit rows, a tail with stripes and a fringe
    H.ell(g, cx, 141, 54, 15, 'rd0'); H.ell(g, cx, 138, 52, 12, 'rd1'); H.ell(g, cx - 6, 134, 40, 5.4, 'rd2'); H.ell(g, cx - 14, 132, 16, 2.2, 'rd3');
    for (let k = -8; k <= 8; k++) { const x = cx + k * 6.2; H.curve(g, [x - 2, 128 + Math.abs(k) * 0.5, x, 138, x - 2, 150 - Math.abs(k) * 0.6], 'rd0', 1.2); }
    H.blob(g, [cx + 20, 138, cx + 42, 140, cx + 48, 180, cx + 28, 184], 'rd1'); H.blob(g, [cx + 24, 140, cx + 34, 142, cx + 38, 176, cx + 30, 178], 'rd2');
    for (const y of [152, 166]) H.blob(g, [cx + 25, y, cx + 44, y - 1, cx + 45, y + 5, cx + 26, y + 6], 'cream');
    for (let k = 0; k < 5; k++) { H.line(g, [cx + 29 + k * 4, 182, cx + 28 + k * 4.4, 194], 'rd0', 2.6); H.line(g, [cx + 29 + k * 4, 182, cx + 28 + k * 4.4, 193], 'rd2', 1.2); }
    // the goggles pushed up on his head: a stitched leather strap, brass rims with rivets, teal lenses catching the light
    H.curve(g, [cx - 66, 66, cx - 34, 38, cx + 34, 38, cx + 66, 66], 'wd0', 10); H.curve(g, [cx - 66, 66, cx - 34, 38, cx + 34, 38, cx + 66, 66], 'wd2', 6);
    g.save(); g.setLineDash([2, 2.4]); H.curve(g, [cx - 64, 64, cx - 34, 37, cx + 34, 37, cx + 64, 64], 'wd3', 1); g.restore();
    for (const dx of [-21, 21]) {
      H.ell(g, cx + dx, 38, 20, 16, 'gl0'); H.ell(g, cx + dx, 37, 18.5, 14.6, 'gl1'); H.ell(g, cx + dx - 1, 36, 16.6, 12.6, 'gl2');
      H.ell(g, cx + dx, 38, 13.2, 9.6, 'gl0'); H.ell(g, cx + dx, 38, 12, 8.6, 'ln0'); H.ell(g, cx + dx + 1, 40, 10, 6.4, 'ln1');
      H.poly(g, [cx + dx - 8, 42, cx + dx - 2, 30, cx + dx + 2, 30, cx + dx - 4, 44], 'ln2'); H.ell(g, cx + dx + 6, 42, 1.6, 1.2, 'white');
      for (let a = 0; a < 6; a++) { const an = a / 6 * Math.PI * 2 + 0.3; H.ell(g, cx + dx + Math.cos(an) * 16.4, 37 + Math.sin(an) * 12.6, 1.2, 1.2, 'gl3'); }
    }
    H.rect(g, cx - 4, 33, 8, 8, 'gl0'); H.rect(g, cx - 3, 34, 6, 6, 'gl2'); H.rect(g, cx - 3, 34, 6, 2, 'gl3');
    // the cowlick: three springy feathers
    for (const [a, b, c2, d] of [[-4, 4, -14, -6], [2, 2, 8, -8], [7, 8, 20, 0]]) { const pts = [cx + a, 26, cx + b, 14, cx + c2, d + 6, cx + c2 + (c2 > 0 ? 4 : -4), d + 12]; H.curve(g, pts, 'ink', 7); H.curve(g, pts, 'pg1', 4); H.curve(g, pts.slice(0, 4), 'pg3', 1.2); }
  });
}
/* ---------------- Granny Norda ---------------- */
// expr: calm | talk | worry | smile
function norda(expr) {
  return bake('norda' + expr, 200, 210, g => {
    const cx = 100;
    // body, a little round from the years
    H.ell(g, cx, 178, 64, 50, 'pg1'); H.ell(g, cx, 188, 48, 40, 'bl1'); H.ell(g, cx - 6, 184, 40, 32, 'bl2');
    // her walking stick (driftwood, a knot, a little bell tied on)
    H.line(g, [cx + 72, 118, cx + 80, 210], 'wd0', 8); H.line(g, [cx + 72, 118, cx + 80, 210], 'wd2', 5); H.line(g, [cx + 71, 120, cx + 78, 208], 'wd3', 1.6);
    H.ell(g, cx + 71, 116, 9, 7, 'wd1'); H.ell(g, cx + 69, 114, 5, 3, 'wd3'); H.line(g, [cx + 74, 124, cx + 82, 132], 'rd2', 2); H.ell(g, cx + 83, 136, 4, 4, 'gd2'); H.ell(g, cx + 82, 135, 1.4, 1.4, 'gd3');
    // the shawl: a knitted triangle over the shoulders, moss and cream rows, a fringe and a brooch
    H.blob(g, [cx - 78, 152, cx - 40, 126, cx, 134, cx + 40, 126, cx + 78, 152, cx + 60, 188, cx, 206, cx - 60, 188], 'gn1');
    H.blob(g, [cx - 70, 152, cx - 40, 132, cx, 140, cx + 40, 132, cx + 70, 152, cx + 54, 182, cx, 198, cx - 54, 182], 'gn2');
    for (let k = 0; k < 4; k++) H.curve(g, [cx - 64 + k * 7, 154 + k * 8, cx, 164 + k * 10, cx + 64 - k * 7, 154 + k * 8], k & 1 ? 'gn1' : 'cream2', 3);
    for (let k = -6; k <= 6; k++) { const x = cx + k * 9, y = 196 - Math.abs(k) * 2.4; H.line(g, [x, y, x + 1, y + 8], 'cream2', 2); }
    for (let k = -7; k <= 7; k++) H.ell(g, cx + k * 9, 146 + Math.abs(k) * 0.8, 1.6, 1.2, 'gn1');
    // the head (a little stooped, flatter on top) and her face
    H.ell(g, cx, 90, 60, 54, 'pg1'); H.ell(g, cx + 6, 100, 54, 44, 'pg0'); H.ell(g, cx - 2, 86, 56, 50, 'pg1');
    H.ell(g, cx - 20, 62, 24, 14, 'pg2', -0.3); H.ell(g, cx - 26, 58, 9, 4.6, 'pg3', -0.3);
    H.blob(g, [cx - 46, 96, cx - 36, 70, cx - 14, 68, cx, 84, cx + 14, 68, cx + 36, 70, cx + 46, 96, cx + 34, 126, cx, 136, cx - 34, 126], 'bl1');
    H.blob(g, [cx - 42, 96, cx - 32, 74, cx - 14, 72, cx, 88, cx + 14, 72, cx + 32, 74, cx + 42, 96, cx + 30, 122, cx, 130, cx - 30, 122], 'bl2');
    // a bun of white feathers on top, tied with a red yarn bow, and soft white brows
    H.ell(g, cx, 36, 20, 14, 'sn3'); H.ell(g, cx - 2, 33, 17, 11, 'white'); for (let k = -2; k <= 2; k++) H.curve(g, [cx + k * 6, 44, cx + k * 7, 30, cx + k * 9, 24], 'sn3', 1.4);
    H.poly(g, [cx - 2, 44, cx - 14, 38, cx - 14, 50], 'rd1'); H.poly(g, [cx + 2, 44, cx + 14, 38, cx + 14, 50], 'rd1'); H.ell(g, cx, 44, 3.6, 3.6, 'rd2');
    for (const sd of [-1, 1]) { H.curve(g, [cx + sd * 10, 72, cx + sd * 22, 64, cx + sd * 38, 70, cx + sd * 44, 78], 'sn3', 7); H.curve(g, [cx + sd * 10, 71, cx + sd * 22, 63, cx + sd * 38, 69], 'white', 4); }
    // eyes behind little round glasses (a chain hangs from them)
    const ek = expr === 'smile' ? 'shut' : expr === 'worry' ? 'sad' : 'open';
    blush(g, cx - 32, 114, 0.85, -1); blush(g, cx + 32, 114, 0.85, 1);
    eye(g, cx - 22, 94, 0.78, ek, 0.3, 'wd2'); eye(g, cx + 22, 94, 0.78, ek, -0.3, 'wd2');
    for (const dx of [-22, 22]) { g.beginPath(); g.arc(cx + dx, 94, 15, 0, Math.PI * 2); g.strokeStyle = BP.gl0; g.lineWidth = 4.4; g.stroke(); g.strokeStyle = BP.gl2; g.lineWidth = 2.2; g.stroke(); H.poly(g, [cx + dx - 10, 90, cx + dx - 4, 82, cx + dx - 1, 83, cx + dx - 7, 92], 'ic6'); }
    H.curve(g, [cx - 8, 92, cx, 89, cx + 8, 92], 'gl1', 3);
    g.save(); g.setLineDash([2, 2]); H.curve(g, [cx - 37, 96, cx - 46, 120, cx - 40, 140], 'gl2', 1.4); g.restore();
    // her beak (a deeper orange), a smile line
    const open = expr === 'talk' ? 0.6 : 0;
    beak(g, cx, 108, 0.9, open, ['or0', 'or1', 'or2']);
    if (!open) H.curve(g, expr === 'worry' ? [cx - 7, 122, cx, 119, cx + 7, 122] : [cx - 7, 118, cx, 122, cx + 7, 118], 'pg2', 1.6);
  });
}
/* ---------------- Kai the albatross ---------------- */
// expr: calm | talk | grin
function kai(expr) {
  return bake('kai' + expr, 220, 210, g => {
    const cx = 110;
    // the long wings, folded half open behind him: dark brown-grey on top, the white lining, the long primaries
    for (const sd of [-1, 1]) {
      H.blob(g, [cx + sd * 28, 150, cx + sd * 66, 128, cx + sd * 98, 126, cx + sd * 104, 136, cx + sd * 88, 162, cx + sd * 50, 184, cx + sd * 32, 180], 'rk3');
      H.blob(g, [cx + sd * 32, 152, cx + sd * 66, 134, cx + sd * 92, 132, cx + sd * 96, 138, cx + sd * 82, 158, cx + sd * 48, 176], 'rk4');
      for (let k = 0; k < 4; k++) H.curve(g, [cx + sd * (66 + k * 8), 136 + k * 2, cx + sd * (62 + k * 7), 154, cx + sd * (54 + k * 6), 170 - k * 3], 'rk3', 2);
      H.blob(g, [cx + sd * 32, 152, cx + sd * 64, 142, cx + sd * 56, 164, cx + sd * 36, 174], 'white');
    }
    // body and head: white and round, a soft grey wash on the back of the head
    // the dark mantle over his shoulders and back (an albatross's coat), the white of his breast in front
    H.ell(g, cx, 176, 50, 40, 'rk3'); H.ell(g, cx - 12, 160, 16, 10, 'rk4');
    H.ell(g, cx, 184, 36, 32, 'sn3'); H.ell(g, cx - 4, 180, 31, 27, 'white');
    H.ell(g, cx, 94, 50, 46, 'sn3'); H.ell(g, cx - 4, 90, 46, 42, 'white'); H.ell(g, cx - 18, 70, 18, 10, 'sn5');
    fluff(g, [cx - 12, 188, cx + 4, 192, cx + 18, 186], 'sn3', 1.2);
    // the satchel: a strap across him, a stitched leather bag with a brass buckle (mail for the colony)
    H.line(g, [cx - 40, 138, cx + 30, 198], 'wd0', 9); H.line(g, [cx - 40, 138, cx + 30, 198], 'wd2', 5);
    H.blob(g, [cx + 12, 178, cx + 50, 174, cx + 54, 206, cx + 14, 209], 'wd1'); H.blob(g, [cx + 14, 178, cx + 50, 175, cx + 48, 190, cx + 15, 193], 'wd2');
    H.rect(g, cx + 26, 186, 12, 8, 'gl1'); H.rect(g, cx + 28, 188, 8, 4, 'gl2'); H.rect(g, cx + 18, 196, 12, 7, 'cream');
    // the dark brow of an albatross over each eye, the eyes, blush
    // the soft grey smudge an albatross has round each eye, sweeping back
    for (const sd of [-1, 1]) H.blob(g, [cx + sd * 10, 86, cx + sd * 20, 80, cx + sd * 34, 84, cx + sd * 46, 90, cx + sd * 34, 98, cx + sd * 20, 104], 'sn3');
    const ek = expr === 'grin' ? 'shut' : 'open';
    blush(g, cx - 30, 110, 0.8, -1); blush(g, cx + 30, 110, 0.8, 1);
    eye(g, cx - 21, 96, 0.78, ek, 0.4, 'wd2'); eye(g, cx + 21, 96, 0.78, ek, -0.4, 'wd2');
    // the long hooked beak, pale rose-gold with a grey hook and the seams of its plates
    // the beak: a long rosy one (an albatross's pride), its plates' seams, a little grey hook at the tip
    H.blob(g, [cx - 8, 103, cx, 99, cx + 8, 103, cx + 5, 112, cx + 3, 124, cx + 1.5, 130, cx - 1.5, 130, cx - 3, 124, cx - 5, 112], 'cream2');
    H.blob(g, [cx - 4.5, 104, cx, 101.5, cx + 1, 104, cx - 0.5, 120, cx - 2.5, 120], 'cream');
    H.line(g, [cx - 5, 108, cx + 5, 108], 'pk1', 1.1); H.line(g, [cx, 110, cx, 124], 'or3', 0.9);
    H.ell(g, cx, 129, 3.6, 3.2, 'sl2'); H.curve(g, [cx + 2.6, 129, cx + 1, 135, cx - 3, 134], 'sl1', 2.4);
    if (expr === 'talk') { H.blob(g, [cx - 7, 116, cx + 7, 116, cx + 3, 124, cx - 3, 124], 'rd1'); H.ell(g, cx, 121, 2.4, 1.6, 'rd3'); }
    else if (expr === 'grin') H.curve(g, [cx - 8, 115, cx, 119, cx + 8, 115], 'pk1', 1.8); else H.line(g, [cx - 6, 116, cx + 6, 116], 'pk1', 1.4);
    // a sailor's cap, a little askew: navy band, a red pompom, an anchor
    g.save(); g.translate(cx + 4, 54); g.rotate(0.12);
    H.ell(g, 0, 6, 36, 12, 'bu0'); H.ell(g, 0, 0, 32, 14, 'white'); H.ell(g, -8, -4, 14, 5, 'sn5'); H.ell(g, 0, 8, 34, 5, 'bu0'); H.rect(g, -33, 3, 66, 6, 'bu1');
    H.ell(g, 0, -12, 7, 6, 'rd1'); H.ell(g, -1.4, -13.4, 3.4, 2.6, 'rd3');
    H.line(g, [0, 1, 0, 8], 'ye2', 1.6); H.curve(g, [-3.4, 6, 0, 8.6, 3.4, 6], 'ye2', 1.4);
    g.restore();
  });
}
/* ---------------- small heads ---------------- */
// the CAUGHT! head: Pino poking out of the snow, dazed (spiral eyes), a snow cap on his head
function headDazed() {
  return bake('dazed', 120, 110, g => {
    const cx = 60;
    H.ell(g, cx, 60, 44, 40, 'pg1'); H.ell(g, cx - 12, 42, 16, 10, 'pg2'); H.ell(g, cx - 16, 38, 6, 3, 'pg3');
    H.blob(g, [cx - 34, 64, cx - 26, 44, cx - 8, 44, cx, 56, cx + 8, 44, cx + 26, 44, cx + 34, 64, cx + 24, 86, cx, 94, cx - 24, 86], 'bl2');
    blush(g, cx - 24, 78, 0.6, -1); blush(g, cx + 24, 78, 0.6, 1);
    for (const dx of [-15, 15]) { g.beginPath(); for (let a = 0; a < 14; a += 0.3) g.lineTo(cx + dx + Math.cos(a) * a * 0.62, 62 + Math.sin(a) * a * 0.62); g.strokeStyle = BP.ink; g.lineWidth = 2.4; g.stroke(); }
    beak(g, cx, 74, 0.6, 0.5);
    // snow on his head and round him
    H.blob(g, [cx - 32, 30, cx - 10, 12, cx + 16, 14, cx + 34, 30, cx + 10, 36, cx - 14, 34], 'sn4'); H.blob(g, [cx - 24, 26, cx - 8, 16, cx + 10, 18, cx + 22, 26, cx, 28], 'white');
    H.blob(g, [4, 110, 10, 86, 40, 92, 60, 100, 82, 92, 110, 86, 116, 110], 'sn4'); H.blob(g, [14, 110, 24, 96, 50, 102, 70, 106, 96, 98, 106, 110], 'white');
    for (let k = 0; k < 3; k++) H.star(g, cx - 36 + k * 36, 8 + (k & 1) * 6, 6, 'ye2');
  });
}
// the HUD's head (16×16 sized, drawn at 18×16), facing right
function icon() {
  return bake('icon', 20, 18, g => {
    H.ell(g, 9, 9, 8, 7.4, 'pg1'); H.ell(g, 12, 9.4, 4.8, 4.6, 'bl2'); H.ell(g, 12.6, 8.2, 1.4, 1.8, 'ink'); H.rect(g, 12.4, 7.2, 0.8, 0.8, 'white');
    H.ell(g, 12, 12, 1.6, 0.9, 'pk2');
    H.poly(g, [15, 9, 19.6, 10.4, 15, 12], 'or2'); H.rect(g, 3, 13, 12, 3, 'rd2'); H.rect(g, 4, 2.6, 10, 2.4, 'gl2'); H.rect(g, 9, 2.6, 3, 2.4, 'ln1');
  });
}
// a little penguin of the colony, standing (front: f 0, waving: f 1; from behind: f 2), in a scarf of colour v
const SCARF = ['bu1', 'gn1', 'ye1', 'pk1', 'rd1', 'ic3'];
function mini(v, f) {
  return bake('mini' + v + '|' + f, 26, 32, g => {
    const sc = SCARF[v % SCARF.length], back = f === 2;
    for (const sd of [-1, 1]) H.ell(g, 13 + sd * 4, 30, 4, 1.8, 'or2');
    H.ell(g, 13, 20, 8, 10, 'pg1'); if (!back) H.ell(g, 13, 22, 5.6, 7.6, 'bl2');
    H.ell(g, 13, 8, 6.4, 6, 'pg1');
    if (!back) { H.ell(g, 11, 8, 1.1, 1.4, 'white'); H.ell(g, 15, 8, 1.1, 1.4, 'white'); H.ell(g, 11, 8.3, 0.7, 0.9, 'ink'); H.ell(g, 15, 8.3, 0.7, 0.9, 'ink'); H.poly(g, [11.4, 10.4, 14.6, 10.4, 13, 12.6], 'or2'); }
    H.rect(g, 7, 13, 12, 2.4, sc);
    if (f === 1) { g.save(); g.translate(20, 15); g.rotate(-2.4); H.ell(g, 0, 5, 2.2, 6, 'pg1'); g.restore(); H.ell(g, 5.6, 21, 2.2, 6, 'pg1', 0.3); }
    else for (const sd of [-1, 1]) H.ell(g, 13 + sd * 7.6, 21, 2.2, 6, 'pg1', -sd * 0.3);
  });
}
window.PenguinFaces = { pino, norda, kai, headDazed, icon, mini };
})();
