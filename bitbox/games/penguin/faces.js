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
// eyes: open, shut (a happy arc), wide, sad
function eye(g, x, y, s, kind, look) {
  look = look || 0;
  if (kind === 'shut') { H.curve(g, [x - 7 * s, y + 1 * s, x, y - 6 * s, x + 7 * s, y + 1 * s], 'ink', 3 * s); return; }
  if (kind === 'line') { H.line(g, [x - 6 * s, y, x + 6 * s, y], 'ink', 3 * s); return; }
  const ry = kind === 'wide' ? 9 : 8;
  H.ell(g, x, y, 6.6 * s, ry * s, 'ink');
  H.ell(g, x + look * 1.5 * s, y + 0.5 * s, 4.8 * s, (ry - 2) * s, 'pg2');
  H.ell(g, x + look * 1.5 * s, y + 1 * s, 3.6 * s, (ry - 3.4) * s, 'ink');
  H.ell(g, x - 2 * s + look * s, y - 3 * s, 2.2 * s, 2.4 * s, 'white');
  H.ell(g, x + 2.2 * s + look * s, y + 3 * s, 1 * s, 1 * s, 'white');
  if (kind === 'sad') { H.line(g, [x - 8 * s, y - 11 * s, x + 6 * s, y - 14 * s], 'ink', 2.6 * s); }
}

/* ---------------- Pino, front ---------------- */
// expr: smile | joy | shout | oh | sad | grit
function pino(expr) {
  return bake('pino' + expr, 200, 210, g => {
    const cx = 100, s = 1;
    // body and flippers
    const up = expr === 'joy' || expr === 'shout';
    for (const sd of [-1, 1]) {
      g.save(); g.translate(cx + sd * 56, 150); g.rotate(sd * (up ? -2.3 : 0.35));
      H.ell(g, 0, 22, 13, 34, 'pg1'); H.ell(g, -sd * 3, 14, 5, 20, 'pg3'); g.restore();
    }
    H.ell(g, cx, 168, 62, 60, 'pg1'); H.ell(g, cx, 176, 46, 50, 'bl1'); H.ell(g, cx - 10, 166, 22, 30, 'bl2');
    // head
    H.ell(g, cx, 86, 64, 58, 'pg1'); H.ell(g, cx - 18, 62, 26, 18, 'pg2'); H.ell(g, cx - 24, 56, 10, 6, 'pg3');
    // the white face mask (two lobes meeting under the beak)
    H.blob(g, [cx - 44, 90, cx - 30, 66, cx - 6, 74, cx, 96, cx + 6, 74, cx + 30, 66, cx + 44, 90, cx + 30, 126, cx, 132, cx - 30, 126], 'bl2');
    H.ell(g, cx - 30, 108, 9, 6, 'pk2'); H.ell(g, cx + 30, 108, 9, 6, 'pk2');
    // eyes
    const ek = expr === 'joy' ? 'shut' : expr === 'oh' ? 'wide' : expr === 'sad' ? 'sad' : expr === 'grit' ? 'line' : 'open';
    eye(g, cx - 22, 88, s, ek, 0.4); eye(g, cx + 22, 88, s, ek, -0.4);
    if (expr === 'sad') { H.ell(g, cx - 30, 104, 2.6, 4, 'ic5'); }
    // beak: open for shout/oh/joy
    const open = expr === 'shout' || expr === 'oh' || expr === 'joy';
    H.poly(g, [cx - 13, 100, cx, 94, cx + 13, 100, cx, 112], 'or2'); H.poly(g, [cx - 10, 100, cx, 95, cx + 6, 99, cx, 104], 'or3');
    if (open) { H.poly(g, [cx - 11, 106, cx + 11, 106, cx, 126], 'or1'); H.poly(g, [cx - 6, 108, cx + 6, 108, cx, 118], 'rd1'); }
    else if (expr !== 'sad') H.curve(g, [cx - 9, 108, cx, 113, cx + 9, 108], 'or0', 2);
    // goggles pushed up on his head: a strap and two brass rims with teal lenses
    H.curve(g, [cx - 62, 60, cx - 30, 36, cx + 30, 36, cx + 62, 60], 'wd1', 9); H.curve(g, [cx - 62, 60, cx - 30, 36, cx + 30, 36, cx + 62, 60], 'wd2', 5);
    for (const dx of [-20, 20]) { H.ell(g, cx + dx, 38, 19, 15, 'gl1'); H.ell(g, cx + dx, 38, 16, 12, 'gl2'); H.ell(g, cx + dx, 38, 13, 9.4, 'ln0'); H.ell(g, cx + dx, 39, 11, 7.6, 'ln1'); H.ell(g, cx + dx - 4, 35, 4, 2.4, 'ln2'); H.ell(g, cx + dx + 5, 41, 1.6, 1.2, 'white'); }
    H.rect(g, cx - 3, 34, 6, 6, 'gl1');
    // a tuft
    H.curve(g, [cx - 2, 22, cx - 6, 8, cx - 14, 4], 'pg1', 6); H.curve(g, [cx + 4, 22, cx + 6, 6, cx + 14, 2], 'pg1', 5);
    // the scarf: wound twice, its knitted rows, a tail with a fringe
    H.ell(g, cx, 134, 54, 15, 'rd1'); H.ell(g, cx, 130, 50, 10, 'rd2');
    for (let k = -4; k <= 4; k++) H.line(g, [cx + k * 11 - 3, 124, cx + k * 11 + 3, 142], 'rd0', 1.6);
    H.blob(g, [cx + 22, 136, cx + 40, 138, cx + 46, 180, cx + 30, 184], 'rd1'); H.blob(g, [cx + 26, 138, cx + 36, 140, cx + 40, 174, cx + 32, 176], 'rd2');
    for (let k = 0; k < 4; k++) H.line(g, [cx + 31 + k * 4, 182, cx + 31 + k * 4, 192], 'cream', 2);
    H.rect(g, cx + 29, 160, 14, 3, 'cream');
  });
}
/* ---------------- Granny Norda ---------------- */
// expr: calm | talk | worry | smile
function norda(expr) {
  return bake('norda' + expr, 200, 210, g => {
    const cx = 100;
    H.ell(g, cx, 176, 66, 56, 'pg1'); H.ell(g, cx, 184, 48, 46, 'bl1');
    // the shawl: a knitted triangle over the shoulders in moss and cream stripes
    H.blob(g, [cx - 76, 150, cx - 40, 126, cx, 134, cx + 40, 126, cx + 76, 150, cx + 58, 186, cx, 204, cx - 58, 186], 'gn1');
    for (let k = 0; k < 4; k++) H.curve(g, [cx - 66 + k * 6, 152 + k * 9, cx, 160 + k * 12, cx + 66 - k * 6, 152 + k * 9], k & 1 ? 'cream2' : 'gn2', 3);
    H.ell(g, cx, 142, 9, 8, 'gd1'); H.ell(g, cx, 141, 5, 4, 'gd2');
    // head (a little stooped, flatter on top)
    H.ell(g, cx, 90, 60, 54, 'pg1'); H.ell(g, cx - 18, 66, 24, 14, 'pg2');
    H.blob(g, [cx - 42, 94, cx - 30, 70, cx - 6, 78, cx, 98, cx + 6, 78, cx + 30, 70, cx + 42, 94, cx + 30, 128, cx, 134, cx - 30, 128], 'bl1');
    // white brows and a tuft (her age)
    for (const sd of [-1, 1]) H.curve(g, [cx + sd * 10, 74, cx + sd * 24, 66, cx + sd * 38, 72], 'white', 5);
    for (let k = -2; k <= 2; k++) H.curve(g, [cx + k * 6, 40, cx + k * 9, 26, cx + k * 14, 22], 'white', 4);
    // eyes behind little round glasses
    const ek = expr === 'smile' ? 'shut' : expr === 'worry' ? 'sad' : 'open';
    eye(g, cx - 22, 92, 0.85, ek); eye(g, cx + 22, 92, 0.85, ek);
    for (const dx of [-22, 22]) { g.beginPath(); g.arc(cx + dx, 92, 13, 0, Math.PI * 2); g.strokeStyle = BP.gl1; g.lineWidth = 3; g.stroke(); H.ell(g, cx + dx - 6, 86, 3, 2, 'ic6'); }
    H.line(g, [cx - 9, 92, cx + 9, 92], 'gl1', 3);
    H.ell(g, cx - 32, 110, 8, 5, 'pk2'); H.ell(g, cx + 32, 110, 8, 5, 'pk2');
    // beak
    H.poly(g, [cx - 12, 104, cx, 98, cx + 12, 104, cx, 116], 'or1'); H.poly(g, [cx - 9, 104, cx, 99, cx + 5, 103, cx, 107], 'or2');
    if (expr === 'talk') { H.poly(g, [cx - 9, 110, cx + 9, 110, cx, 126], 'or0'); H.poly(g, [cx - 5, 112, cx + 5, 112, cx, 120], 'rd1'); }
    else H.curve(g, expr === 'worry' ? [cx - 8, 116, cx, 112, cx + 8, 116] : [cx - 8, 112, cx, 117, cx + 8, 112], 'or0', 2);
    // her walking stick (driftwood)
    H.line(g, [cx + 70, 120, cx + 78, 210], 'wd1', 7); H.line(g, [cx + 70, 120, cx + 78, 210], 'wd3', 3); H.ell(g, cx + 69, 118, 8, 6, 'wd2');
  });
}
/* ---------------- Kai the albatross ---------------- */
// expr: calm | talk | grin
function kai(expr) {
  return bake('kai' + expr, 220, 210, g => {
    const cx = 110;
    // wings spread behind
    for (const sd of [-1, 1]) {
      H.blob(g, [cx + sd * 30, 150, cx + sd * 100, 120, cx + sd * 108, 136, cx + sd * 90, 164, cx + sd * 40, 182], 'rk2');
      for (let k = 0; k < 4; k++) H.line(g, [cx + sd * (60 + k * 12), 132 + k * 4, cx + sd * (52 + k * 12), 168], 'rk1', 2);
      H.blob(g, [cx + sd * 30, 152, cx + sd * 76, 142, cx + sd * 60, 170, cx + sd * 34, 176], 'sn3');
    }
    // body and head (white, a grey saddle)
    H.ell(g, cx, 176, 48, 40, 'sn4'); H.ell(g, cx, 182, 36, 30, 'white');
    H.ell(g, cx, 96, 46, 44, 'sn4'); H.ell(g, cx - 12, 80, 22, 14, 'white');
    // a satchel strap and the bag
    H.line(g, [cx - 40, 140, cx + 30, 196], 'wd1', 8); H.line(g, [cx - 40, 140, cx + 30, 196], 'wd3', 4);
    H.blob(g, [cx + 14, 180, cx + 48, 176, cx + 52, 204, cx + 16, 208], 'wd2'); H.rect(g, cx + 28, 186, 10, 6, 'gl2');
    // the dark eye-patch of an albatross, the eye
    for (const sd of [-1, 1]) { H.ell(g, cx + sd * 20, 92, 14, 8, 'sn2', sd * 0.25); }
    const ek = expr === 'grin' ? 'shut' : 'open';
    eye(g, cx - 20, 92, 0.8, ek, 0.5); eye(g, cx + 20, 92, 0.8, ek, -0.5);
    // the long hooked beak, pale pink-gold
    H.blob(g, [cx - 11, 100, cx + 11, 100, cx + 9, 116, cx + 5, 128, cx - 5, 128, cx - 9, 116], 'cream2'); H.blob(g, [cx - 6, 102, cx + 2, 102, cx + 1, 118, cx - 4, 118], 'cream');
    H.ell(g, cx, 129, 6, 4, 'rk3'); H.curve(g, [cx + 4, 128, cx + 2, 135, cx - 3, 134], 'rk2', 3);
    if (expr === 'talk') H.poly(g, [cx - 8, 118, cx + 8, 118, cx, 126], 'rd1');
    else H.line(g, [cx - 8, 118, cx + 8, 118], 'wd2', 2);
    // a sailor's cap
    H.ell(g, cx, 58, 34, 12, 'bu0'); H.ell(g, cx, 54, 30, 14, 'white'); H.rect(g, cx - 30, 58, 60, 6, 'bu1'); H.ell(g, cx, 44, 5, 4, 'rd2');
  });
}
/* ---------------- small heads ---------------- */
// the CAUGHT! head: Pino poking out of the snow, dazed (spiral eyes), a snow cap on his head
function headDazed() {
  return bake('dazed', 120, 110, g => {
    const cx = 60;
    H.ell(g, cx, 60, 44, 40, 'pg1'); H.ell(g, cx - 12, 42, 16, 10, 'pg2');
    H.blob(g, [cx - 30, 64, cx - 20, 46, cx - 4, 52, cx, 66, cx + 4, 52, cx + 20, 46, cx + 30, 64, cx + 20, 88, cx, 92, cx - 20, 88], 'bl2');
    for (const dx of [-15, 15]) { g.beginPath(); for (let a = 0; a < 12; a += 0.3) g.lineTo(cx + dx + Math.cos(a) * a * 0.55, 62 + Math.sin(a) * a * 0.55); g.strokeStyle = BP.ink; g.lineWidth = 2; g.stroke(); }
    H.poly(g, [cx - 9, 72, cx, 68, cx + 9, 72, cx, 82], 'or2');
    // snow on his head and round him
    H.blob(g, [cx - 30, 30, cx - 10, 14, cx + 16, 16, cx + 32, 30, cx + 10, 34, cx - 14, 32], 'sn4');
    H.blob(g, [4, 110, 10, 86, 40, 92, 60, 100, 82, 92, 110, 86, 116, 110], 'sn4'); H.blob(g, [14, 110, 24, 96, 50, 102, 70, 106, 96, 98, 106, 110], 'white');
    // birds' stars round his head
    for (let k = 0; k < 3; k++) H.star(g, cx - 36 + k * 36, 8 + (k & 1) * 6, 6, 'ye2');
  });
}
// the HUD's head (16×16 sized, drawn at 18×16), facing right
function icon() {
  return bake('icon', 20, 18, g => {
    H.ell(g, 9, 9, 8, 7.4, 'pg1'); H.ell(g, 12, 9, 4.5, 4.4, 'bl2'); H.ell(g, 12.6, 8, 1.3, 1.6, 'ink');
    H.poly(g, [15, 9, 19.6, 10.4, 15, 12], 'or2'); H.rect(g, 3, 13, 12, 3, 'rd2'); H.rect(g, 4, 3, 10, 2, 'gl2');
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
