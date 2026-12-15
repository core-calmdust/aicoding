/* GHOST TAXI — the faces and the scenes of the story, the continue, the game over and the ending
   (claude/bitbox-taxi-spec.md §5). Same rules as art.js: drawn with canvas paths, snapped to the palette, a hard edge and
   an ink outline round each figure; made on first use and kept (nothing redrawn per frame).
     F.tomori(expr)  トモリ, the young cabbie, from the waist: 'smile' 'shout' 'oh' 'sad' 'joy' 'grin'     (184×208)
     F.moira(expr)   マダム・モイラ, the ghost dispatcher: 'calm' 'talk' 'stern' 'smile' 'shock'          (184×208)
     F.gramps(expr)  おじいちゃん (Gen), the last fare: 'smile' 'talk'                                      (184×208)
     F.hinoko(f)     ヒノコ, the guide wisp, big (two frames)                                              (72×80)
     F.licence()     the cab licence card Tomori gets at the end (120×84)
     F.stamp(word, col, w, h)  a rubber stamp's print, a little worn (PAID, LATE!, ALL ABOARD …)
     F.scene(name)   a 640×480 background: 'street' 'office' 'tower' 'dawn' 'late' — the streets are the game's own
                     town seen by the ray caster from a set place (OLD MOTH parked in them), the office is painted. */
(function () {
'use strict';
const A = window.TaxiArt, { TP, H } = A, cv = BB.cv;
const TW = window.TaxiTown, TX = window.TaxiTex, SK = window.TaxiSky, R = window.TaxiRender, PR = window.TaxiProps;
const ALL = A.ALL;
const bake = (w, h, fn, ow) => { const c = cv(w, h), g = c.getContext('2d'); fn(g); return A.toCanvas(A.finish(c, ALL, TP.ink, ow == null ? 1 : ow), w, h); };
const K = new Map();
const keep = (k, fn) => { let c = K.get(k); if (!c) { c = fn(); K.set(k, c); } return c; };
const P2 = (g, pts, c) => H.poly(g, pts, c);
const PW = 184, PH = 208;

// eyes shared by the three: big, a ring of colour, a highlight; 'shut' a happy arc
function eyes(g, cx, ey, sp, irisA, irisB, expr, o) {
  o = o || {};
  for (const sd of [-1, 1]) {
    const ex = cx + sd * sp;
    if (expr === 'joy' || expr === 'smile2' || (expr === 'grin' && sd > 0 && o.wink)) { H.curve(g, [ex - 9, ey + 2, ex, ey - 6, ex + 9, ey + 2], 'ink', 3.4); continue; }
    const open = expr === 'oh' || expr === 'shock' ? 1.2 : expr === 'shout' ? 0.9 : o.lid ? 0.72 : 1;
    H.ell(g, ex, ey, 9.5, 12 * open, 'ink');
    H.ell(g, ex, ey + 1, 8, 10.5 * open, o.white || 'white');
    H.ell(g, ex + sd * 0.5, ey + 2, 6.6, 9 * open, irisA);
    H.ell(g, ex + sd * 0.5, ey + 5, 5.4, 5.4 * open, irisB);
    H.ell(g, ex + sd * 0.5, ey + 2, 3.2, 5 * open, 'ink');
    H.ell(g, ex - 3, ey - 3, 2.6, 3.2, 'white'); H.rect(g, ex + 2.5, ey + 5, 2, 2, 'white');
    if (o.lid) { g.beginPath(); g.ellipse(ex, ey, 10.5, 13, 0, Math.PI, Math.PI * 2); g.lineTo(ex + 10.5, ey - 3); g.lineTo(ex - 10.5, ey - 3); g.closePath(); H.fill(g, o.lid); }
    H.curve(g, [ex - 10, ey - 4 * open, ex, ey - 12.5 * open, ex + 10, ey - 4 * open], 'ink', 3);
    H.line(g, [ex + sd * 9, ey - 6 * open, ex + sd * 13, ey - 9 * open], 'ink', 2);
    if (expr === 'sad') { H.ell(g, ex + sd * 2, ey + 13, 2.4, 3.6, 'ghost:2'); H.ell(g, ex + sd * 2, ey + 12, 1.2, 1.4, 'ghost:1'); }
  }
}
function mouth(g, cx, my, expr, lip) {
  if (expr === 'shout' || expr === 'joy' || expr === 'grin' || expr === 'talk2') { g.beginPath(); g.moveTo(cx - 10, my - 2); g.quadraticCurveTo(cx, my + 14, cx + 10, my - 2); g.closePath(); H.fill(g, 'ink'); g.beginPath(); g.moveTo(cx - 6, my + 4); g.quadraticCurveTo(cx, my + 11, cx + 6, my + 4); g.closePath(); H.fill(g, 'red:2'); H.rect(g, cx - 7, my - 2, 14, 2, 'white'); }
  else if (expr === 'oh' || expr === 'shock') { H.ell(g, cx, my + 2, 4.5, 5.5, 'ink'); H.ell(g, cx, my + 4, 2.6, 2.4, 'red:2'); }
  else if (expr === 'sad' || expr === 'stern') H.curve(g, [cx - 7, my + 3, cx - 3, my, cx + 3, my + 1, cx + 7, my - 1], 'ink', 2);
  else if (expr === 'talk') { H.ell(g, cx, my + 2, 6, 4, 'ink'); H.ell(g, cx, my + 3.5, 3.4, 1.8, lip || 'red:2'); }
  else { H.curve(g, [cx - 8, my, cx, my + 6, cx + 8, my], 'ink', 2.2); H.rect(g, cx + 6, my - 2, 2, 2, 'ink'); }
}

/* ---------------- トモリ: cabbie's cap (mustard, chequered band, the moth badge), a dark bob, the navy jacket ---------------- */
function tomori(expr) {
  return keep('t' + expr, () => bake(PW, PH, g => {
    const cx = 92, fy = 108;
    // the bob behind the head
    H.blob(g, [cx - 44, fy - 20, cx - 30, fy - 46, cx + 30, fy - 46, cx + 44, fy - 20, cx + 46, fy + 26, cx + 30, fy + 34, cx - 30, fy + 34, cx - 46, fy + 26], 'hair:1');
    // the jacket: navy, a mustard piping down the front, a white shirt, the ghost-green neckerchief
    P2(g, [cx - 62, PH, cx - 54, 162, cx - 28, 146, cx + 28, 146, cx + 54, 162, cx + 62, PH], 'coat:3');
    P2(g, [cx + 10, PH, cx + 28, 146, cx + 54, 162, cx + 62, PH], 'coat:4');
    P2(g, [cx - 16, 146, cx, 176, cx + 16, 146], 'white'); P2(g, [cx - 16, 146, cx - 4, 160, cx - 14, 168, cx - 26, 152], 'coat:2'); P2(g, [cx + 16, 146, cx + 4, 160, cx + 14, 168, cx + 26, 152], 'coat:2');
    H.line(g, [cx - 14, 168, cx - 6, PH], 'cab:2', 3); H.line(g, [cx + 14, 168, cx + 6, PH], 'cab:2', 3);
    for (let k = 0; k < 2; k++) { H.ell(g, cx - 22, 182 + k * 16, 3.2, 3.2, 'gold:2'); H.ell(g, cx + 22, 182 + k * 16, 3.2, 3.2, 'gold:2'); }
    // the shoulder flash: a little moth in gold on the left arm
    H.ell(g, cx - 46, 176, 9, 6, 'gold:3'); H.ell(g, cx - 46, 176, 6, 4, 'gold:1');
    // neckerchief
    H.ell(g, cx, 146, 16, 6, 'ghost:3'); P2(g, [cx - 4, 148, cx + 10, 148, cx + 16, 166, cx + 4, 162], 'ghost:3'); P2(g, [cx + 6, 150, cx + 16, 166, cx + 4, 162], 'ghost:4');
    // neck, face
    H.rect(g, cx - 9, 126, 18, 16, 'skin:2');
    H.ell(g, cx, fy, 36, 36, 'skin:1');
    g.beginPath(); g.ellipse(cx, fy, 36, 36, 0, -0.2, Math.PI * 0.55); g.lineTo(cx + 6, fy + 10); g.closePath(); H.fill(g, 'skin:2');
    H.ell(g, cx - 4, fy + 2, 33, 33, 'skin:1');
    for (const sd of [-1, 1]) { H.ell(g, cx + sd * 35, fy + 4, 6, 8, 'skin:1'); H.ell(g, cx + sd * 35, fy + 5, 3, 5, 'skin:2'); }
    for (const sd of [-1, 1]) H.ell(g, cx + sd * 20, fy + 14, 7, 4, 'pink:1');
    const ey = fy + 2;
    eyes(g, cx, ey, 15, 'lamp:3', 'lamp:2', expr, { wink: 1 });
    // brows
    for (const sd of [-1, 1]) {
      const bx = cx + sd * 15, by = ey - 17;
      if (expr === 'shout' || expr === 'grin') H.line(g, [bx - sd * 7, by + 4, bx + sd * 7, by - 1], 'hair:2', 3);
      else if (expr === 'sad') H.line(g, [bx - sd * 7, by - 3, bx + sd * 7, by + 2], 'hair:2', 3);
      else if (expr === 'oh') H.curve(g, [bx - 7, by - 2, bx, by - 6, bx + 7, by - 2], 'hair:2', 2.6);
      else H.curve(g, [bx - 7, by + 1, bx, by - 3, bx + 7, by + 1], 'hair:2', 2.6);
    }
    mouth(g, cx, fy + 22, expr);
    H.ell(g, cx + 1, fy + 15, 1.4, 1, 'skin:2');
    // the fringe under the cap: straight across, a few locks; the side locks to the jaw
    g.beginPath(); g.moveTo(cx - 38, fy - 6); g.quadraticCurveTo(cx - 38, fy - 36, cx, fy - 38); g.quadraticCurveTo(cx + 38, fy - 36, cx + 38, fy - 6);
    g.lineTo(cx + 30, fy - 14); g.lineTo(cx + 22, fy - 10); g.lineTo(cx + 14, fy - 16); g.lineTo(cx + 4, fy - 12); g.lineTo(cx - 6, fy - 17); g.lineTo(cx - 16, fy - 11); g.lineTo(cx - 26, fy - 16); g.lineTo(cx - 32, fy - 8); g.closePath(); H.fill(g, 'hair:1');
    for (const sd of [-1, 1]) P2(g, [cx + sd * 38, fy - 10, cx + sd * 42, fy + 28, cx + sd * 34, fy + 30, cx + sd * 31, fy - 6], 'hair:1');
    H.curve(g, [cx - 24, fy - 28, cx - 12, fy - 32, cx - 2, fy - 26], 'hair:0', 2.6); H.curve(g, [cx + 12, fy - 30, cx + 22, fy - 31, cx + 30, fy - 24], 'hair:0', 2.2);
    // a moth hairpin over the right ear
    H.ell(g, cx + 34, fy - 2, 6, 4, 'ghost:2', -0.5); H.ell(g, cx + 38, fy + 4, 5, 3.4, 'ghost:3', 0.5); H.rect(g, cx + 34, fy - 2, 3, 8, 'gold:2');
    // the cap: a soft crown leaning forward, the chequered band, a short peak, the moth badge
    g.beginPath(); g.moveTo(cx - 40, fy - 30); g.quadraticCurveTo(cx - 44, fy - 74, cx + 4, fy - 78); g.quadraticCurveTo(cx + 52, fy - 78, cx + 46, fy - 34); g.closePath(); H.fill(g, 'cab:2');
    g.beginPath(); g.moveTo(cx + 6, fy - 76); g.quadraticCurveTo(cx + 52, fy - 78, cx + 46, fy - 34); g.lineTo(cx + 14, fy - 34); g.closePath(); H.fill(g, 'cab:3');
    H.curve(g, [cx - 30, fy - 56, cx - 14, fy - 70, cx + 8, fy - 72], 'cab:1', 3);
    H.ell(g, cx + 2, fy - 77, 5, 3, 'cab:3');
    // band: black and white checks
    for (let k = 0; k < 11; k++) for (let r = 0; r < 2; r++) H.rect(g, cx - 42 + k * 8, fy - 40 + r * 5, 8, 5, (k + r) & 1 ? 'white' : 'ink:2');
    // the peak
    g.beginPath(); g.moveTo(cx - 40, fy - 30); g.quadraticCurveTo(cx, fy - 22, cx + 46, fy - 30); g.quadraticCurveTo(cx + 10, fy - 10, cx - 34, fy - 20); g.closePath(); H.fill(g, 'ink:1');
    g.beginPath(); g.moveTo(cx - 36, fy - 26); g.quadraticCurveTo(cx, fy - 20, cx + 40, fy - 28); g.lineTo(cx + 36, fy - 25); g.quadraticCurveTo(cx, fy - 17, cx - 32, fy - 23); g.closePath(); H.fill(g, 'ink:0');
    // the badge: a gold moth over a ghost-green lamp
    H.ell(g, cx - 4, fy - 54, 11, 9, 'gold:3'); H.ell(g, cx - 4, fy - 54, 8, 6.5, 'gold:2');
    H.ell(g, cx - 9, fy - 55, 4.5, 3.4, 'gold:0', -0.3); H.ell(g, cx + 1, fy - 55, 4.5, 3.4, 'gold:0', 0.3); H.rect(g, cx - 5, fy - 58, 2, 7, 'gold:4'); H.ell(g, cx - 4, fy - 49, 2, 2, 'ghost:3');
    if (expr === 'grin') { H.rect(g, cx + 46, 160, 10, 26, 'white'); H.ell(g, cx + 51, 158, 8, 6, 'white'); H.rect(g, cx + 48, 150, 3, 10, 'white'); H.rect(g, cx + 52, 148, 3, 12, 'white'); }   // a thumbs-up glove
  }));
}

/* ---------------- Madam Moira: a ghost lady, pale green, an upswept hairdo with a lantern pin, the headset ---------------- */
function moira(expr) {
  return keep('m' + expr, () => bake(PW, PH, g => {
    const cx = 96, fy = 104;
    // the tall hairdo behind, violet with a silver streak
    H.blob(g, [cx - 42, fy - 6, cx - 48, fy - 50, cx - 22, fy - 84, cx + 12, fy - 92, cx + 44, fy - 70, cx + 46, fy - 20, cx + 40, fy + 10], 'violet:3');
    H.ell(g, cx + 8, fy - 82, 24, 18, 'violet:2'); H.curve(g, [cx - 30, fy - 46, cx - 6, fy - 78, cx + 24, fy - 84], 'violet:1', 4); H.curve(g, [cx - 20, fy - 60, cx + 4, fy - 86, cx + 26, fy - 90], 'stone:0', 2);
    // the lantern hairpin
    H.line(g, [cx + 28, fy - 70, cx + 44, fy - 90], 'gold:2', 2); H.ell(g, cx + 48, fy - 92, 7, 9, 'red:2'); H.ell(g, cx + 46, fy - 94, 3, 5, 'red:1'); H.rect(g, cx + 44, fy - 102, 8, 2, 'gold:2'); H.rect(g, cx + 44, fy - 84, 8, 2, 'gold:2');
    // the dress: high collar, plum, a cameo; no legs: the hem dissolves into wisps
    P2(g, [cx - 60, PH, cx - 52, 162, cx - 24, 146, cx + 24, 146, cx + 52, 162, cx + 60, PH], 'violet:4');
    P2(g, [cx + 8, PH, cx + 24, 146, cx + 52, 162, cx + 60, PH], 'violet:5');
    for (let k = 0; k < 6; k++) H.ell(g, cx - 50 + k * 20, PH - 4 + (k & 1) * 3, 11, 7, 'ghost:4');
    P2(g, [cx - 14, 132, cx + 14, 132, cx + 16, 152, cx - 16, 152], 'violet:3'); for (let k = 0; k < 3; k++) H.rect(g, cx - 14, 136 + k * 5, 28, 1.2, 'violet:2');
    H.ell(g, cx, 166, 9, 11, 'gold:2'); H.ell(g, cx, 166, 6.5, 8.5, 'pink:2'); H.ell(g, cx - 1, 165, 3, 4, 'ghost:0');
    for (let k = 0; k < 9; k++) H.ell(g, cx - 24 + k * 6, 156 + Math.sin(k / 8 * Math.PI) * 8, 2.4, 2.4, 'mo3');
    // the face: ghost-pale green, a beauty mark
    H.ell(g, cx, fy, 34, 38, 'ghost:1');
    g.beginPath(); g.ellipse(cx, fy, 34, 38, 0, -0.2, Math.PI * 0.55); g.lineTo(cx + 6, fy + 10); g.closePath(); H.fill(g, 'ghost:2');
    H.ell(g, cx - 4, fy + 2, 31, 35, 'ghost:1');
    for (const sd of [-1, 1]) H.ell(g, cx + sd * 18, fy + 16, 6, 3.4, 'pink:1');
    const ey = fy;
    eyes(g, cx, ey, 14, 'violet:2', 'violet:1', expr === 'smile' ? 'smile2' : expr, { lid: expr === 'calm' || expr === 'talk' ? 'ghost:2' : null, white: 'ghost:0' });
    for (const sd of [-1, 1]) {
      const bx = cx + sd * 14, by = ey - 18;
      if (expr === 'stern') H.line(g, [bx - sd * 7, by + 4, bx + sd * 7, by - 1], 'violet:4', 2.4);
      else if (expr === 'shock') H.curve(g, [bx - 7, by - 3, bx, by - 8, bx + 7, by - 3], 'violet:4', 2.2);
      else H.curve(g, [bx - 8, by + 1, bx, by - 3, bx + 8, by], 'violet:4', 2);
    }
    H.ell(g, cx + 14, fy + 24, 1.4, 1.4, 'ink');
    mouth(g, cx, fy + 24, expr === 'calm' ? 'smile' : expr, 'pink:2');
    // lips coloured
    if (expr === 'calm' || expr === 'smile') H.curve(g, [cx - 6, fy + 25, cx, fy + 28, cx + 6, fy + 25], 'pink:2', 2.4);
    // the fringe swept to one side
    g.beginPath(); g.moveTo(cx - 36, fy - 2); g.quadraticCurveTo(cx - 34, fy - 40, cx + 4, fy - 40); g.quadraticCurveTo(cx + 34, fy - 38, cx + 36, fy - 6); g.quadraticCurveTo(cx + 10, fy - 30, cx - 20, fy - 22); g.quadraticCurveTo(cx - 30, fy - 16, cx - 36, fy - 2); g.closePath(); H.fill(g, 'violet:3');
    H.curve(g, [cx - 26, fy - 24, cx - 4, fy - 36, cx + 22, fy - 30], 'violet:2', 2.4);
    // the dispatcher's headset: a brass band, an earpiece, the mouthpiece on its arm
    H.curve(g, [cx - 38, fy + 2, cx - 40, fy - 44, cx, fy - 52], 'gold:3', 4); H.curve(g, [cx - 38, fy + 2, cx - 40, fy - 44, cx, fy - 52], 'gold:1', 1.6);
    H.ell(g, cx - 38, fy + 4, 9, 11, 'gold:3'); H.ell(g, cx - 38, fy + 4, 6, 8, 'gold:2'); H.ell(g, cx - 39, fy + 3, 2.4, 3, 'gold:0');
    H.curve(g, [cx - 36, fy + 12, cx - 30, fy + 28, cx - 14, fy + 30], 'ink:2', 2.6); H.ell(g, cx - 12, fy + 30, 5, 4, 'ink:1'); H.ell(g, cx - 13, fy + 29, 2, 1.6, 'stone:2');
    // earrings: drops of ghost-light
    H.ell(g, cx + 34, fy + 18, 3, 4.5, 'ghost:3'); H.ell(g, cx + 34, fy + 17, 1.4, 2, 'ghost:0');
  }));
}

/* ---------------- おじいちゃん (Gen): the old cabbie, now a ghost; the same cap, a white moustache, a cardigan ---------------- */
function gramps(expr) {
  return keep('g' + expr, () => bake(PW, PH, g => {
    const cx = 92, fy = 110;
    // cardigan over a shirt, a bow tie
    P2(g, [cx - 62, PH, cx - 54, 162, cx - 28, 146, cx + 28, 146, cx + 54, 162, cx + 62, PH], 'ghost:3');
    P2(g, [cx + 10, PH, cx + 28, 146, cx + 54, 162, cx + 62, PH], 'ghost:4');
    P2(g, [cx - 16, 146, cx, 172, cx + 16, 146], 'ghost:0'); H.ell(g, cx - 6, 152, 6, 4, 'red:3'); H.ell(g, cx + 6, 152, 6, 4, 'red:3'); H.ell(g, cx, 152, 3, 3, 'red:2');
    for (let k = 0; k < 3; k++) H.ell(g, cx + 6, 176 + k * 12, 2.6, 2.6, 'ghost:5');
    for (let k = 0; k < 5; k++) H.ell(g, cx - 50 + k * 25, PH - 3, 13, 6, 'ghost:2');
    H.rect(g, cx - 9, 126, 18, 16, 'ghost:2');
    H.ell(g, cx, fy, 35, 35, 'ghost:1');
    g.beginPath(); g.ellipse(cx, fy, 35, 35, 0, -0.2, Math.PI * 0.55); g.lineTo(cx + 6, fy + 10); g.closePath(); H.fill(g, 'ghost:2');
    H.ell(g, cx - 4, fy + 2, 32, 32, 'ghost:1');
    for (const sd of [-1, 1]) { H.ell(g, cx + sd * 34, fy + 4, 6, 9, 'ghost:1'); H.ell(g, cx + sd * 34, fy + 5, 3, 5, 'ghost:2'); }
    // kind eyes: arcs with crow's feet
    for (const sd of [-1, 1]) { const ex = cx + sd * 14, ey = fy; H.curve(g, [ex - 8, ey + 2, ex, ey - 5, ex + 8, ey + 2], 'ink', 3); H.line(g, [ex + sd * 10, ey + 1, ex + sd * 14, ey - 1], 'ghost:3', 1.4); H.line(g, [ex + sd * 10, ey + 4, ex + sd * 14, ey + 5], 'ghost:3', 1.4); }
    // white bushy brows and moustache
    for (const sd of [-1, 1]) H.blob(g, [cx + sd * 6, fy - 12, cx + sd * 14, fy - 18, cx + sd * 24, fy - 14, cx + sd * 22, fy - 9, cx + sd * 10, fy - 9], 'white');
    H.ell(g, cx + 1, fy + 12, 6, 5, 'ghost:2');
    H.blob(g, [cx, fy + 15, cx + 12, fy + 14, cx + 22, fy + 22, cx + 14, fy + 26, cx + 4, fy + 22, cx, fy + 24, cx - 4, fy + 22, cx - 14, fy + 26, cx - 22, fy + 22, cx - 12, fy + 14], 'white');
    if (expr === 'talk') { H.ell(g, cx, fy + 30, 5, 3.4, 'ink'); H.ell(g, cx, fy + 31, 2.6, 1.6, 'red:3'); } else H.curve(g, [cx - 6, fy + 28, cx, fy + 31, cx + 6, fy + 28], 'ink', 2);
    // grey hair at the sides under the cap
    for (const sd of [-1, 1]) H.blob(g, [cx + sd * 30, fy - 24, cx + sd * 40, fy - 10, cx + sd * 38, fy + 10, cx + sd * 30, fy - 4], 'stone:1');
    // the cap: the same as Tomori's, older, a little crumpled
    g.beginPath(); g.moveTo(cx - 40, fy - 26); g.quadraticCurveTo(cx - 46, fy - 70, cx + 2, fy - 74); g.quadraticCurveTo(cx + 50, fy - 74, cx + 44, fy - 30); g.closePath(); H.fill(g, 'cab:3');
    g.beginPath(); g.moveTo(cx + 6, fy - 72); g.quadraticCurveTo(cx + 50, fy - 74, cx + 44, fy - 30); g.lineTo(cx + 14, fy - 30); g.closePath(); H.fill(g, 'cab:4');
    for (let k = 0; k < 11; k++) for (let r = 0; r < 2; r++) H.rect(g, cx - 42 + k * 8, fy - 36 + r * 5, 8, 5, (k + r) & 1 ? 'ghost:0' : 'ink:2');
    g.beginPath(); g.moveTo(cx - 40, fy - 26); g.quadraticCurveTo(cx, fy - 18, cx + 44, fy - 26); g.quadraticCurveTo(cx + 10, fy - 6, cx - 34, fy - 16); g.closePath(); H.fill(g, 'ink:1');
    H.ell(g, cx - 4, fy - 50, 10, 8, 'gold:3'); H.ell(g, cx - 4, fy - 50, 7, 5.5, 'gold:2'); H.ell(g, cx - 9, fy - 51, 4, 3, 'gold:0', -0.3); H.ell(g, cx + 1, fy - 51, 4, 3, 'gold:0', 0.3);
  }));
}

/* ---------------- ヒノコ, big ---------------- */
function hinoko(f) {
  return keep('h' + f, () => bake(72, 80, g => {
    const ph = f * Math.PI;
    H.blob(g, [36, 4 + Math.sin(ph) * 3, 50, 22, 62, 46, 56, 66, 36, 74, 16, 66, 10, 46, 22, 22], 'wisp:3');
    H.blob(g, [36, 16 + Math.sin(ph + 1) * 3, 46, 30, 54, 48, 48, 62, 36, 66, 24, 62, 18, 48, 26, 30], 'wisp:2');
    H.ell(g, 36, 54, 14, 10, 'wisp:1');
    H.ell(g, 29, 48, 3.4, 4.4, 'ink'); H.ell(g, 43, 48, 3.4, 4.4, 'ink'); H.rect(g, 28, 46, 1.6, 1.6, 'white'); H.rect(g, 42, 46, 1.6, 1.6, 'white');
    H.ell(g, 24, 56, 4, 2.4, 'pink:1'); H.ell(g, 48, 56, 4, 2.4, 'pink:1');
    H.curve(g, [32, 57, 36, 61, 40, 57], 'ink', 1.8);
  }));
}

/* ---------------- the licence ---------------- */
function licence() {
  return keep('lic', () => bake(120, 84, g => {
    H.rect(g, 2, 2, 116, 80, 'cream'); H.rect(g, 2, 2, 116, 16, 'cab:2'); for (let k = 0; k < 14; k++) H.rect(g, 2 + k * 8, 14, 4, 4, k & 1 ? 'ink:2' : 'white');
    H.rect(g, 8, 24, 40, 50, 'sky:2'); H.ell(g, 28, 56, 16, 16, 'coat:2'); H.ell(g, 28, 44, 11, 11, 'skin:1'); H.blob(g, [16, 44, 18, 32, 38, 32, 40, 44, 38, 50, 34, 40, 22, 40, 18, 50], 'hair:1'); H.rect(g, 15, 32, 26, 6, 'cab:2'); H.rect(g, 15, 36, 26, 2, 'ink:2');
    for (let k = 0; k < 4; k++) H.rect(g, 56, 30 + k * 10, 54 - (k & 1) * 14, 3, 'cream2');
    H.ell(g, 96, 64, 12, 12, 'red:3'); H.ell(g, 96, 64, 9, 9, 'cream'); H.ell(g, 96, 64, 6, 6, 'red:3'); H.ell(g, 96, 64, 3, 3, 'cream');
  }));
}

/* ---------------- a rubber stamp's print ---------------- */
function stamp(word, colr, w, h) {
  return keep('st' + word + colr + w + h, () => {
    const c = cv(w, h), g = c.getContext('2d'), r = A.rndOf(word.length * 77 + w);
    g.strokeStyle = colr; g.lineWidth = 5; g.beginPath(); g.roundRect ? g.roundRect(4, 4, w - 8, h - 8, 10) : g.rect(4, 4, w - 8, h - 8); g.stroke();
    g.lineWidth = 1.6; g.beginPath(); g.roundRect ? g.roundRect(10, 10, w - 20, h - 20, 6) : g.rect(10, 10, w - 20, h - 20); g.stroke();
    const sc = Math.max(2, Math.round((h - 26) / 10)), o = BB.D.use(g);
    try { BBCard.big(word, w / 2, h / 2 - 3.5 * sc, { s: sc, fill: [colr], a: 'c' }); } finally { BB.D.use(o); }
    const im = g.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0; if (d[i * 4 + 3] && r() < 0.13 + 0.12 * Math.sin(x * 0.07 + y * 0.05) ** 2) d[i * 4 + 3] = 0; }
    g.putImageData(im, 0, 0);
    return c;
  });
}

/* ---------------- the scenes ---------------- */
// a town (kept: the screens use LANTERN ROW and CLOCKTOWER HEIGHTS)
const TOWNS = {};
function town(si) { if (TOWNS[si]) return TOWNS[si]; const T = TW.build(si, false); return TOWNS[si] = { T, W: TX.forTown(T), G: TX.ground(T), sky: SK.get(T.st.sky) }; }
// the street at the start of a district, OLD MOTH parked at the kerb, a few of the dead waiting in their light
function streetView(si, o) {
  o = o || {};
  const L = town(si), T = L.T, s = T.start, c = cv(640, 480), g = c.getContext('2d');
  const back = o.back || 3.2, side = o.side || 0.0, a = s.a + (o.turn || 0);
  const cam = { x: s.x - Math.cos(a) * back - Math.sin(a) * side, y: s.y - Math.sin(a) * back + Math.cos(a) * side, a, h: o.h || 0.9, hor: o.hor || 200, roll: 0, shx: 0, shy: 0 };
  const spr = [], glow = [];
  for (const p of T.props) {
    const rx = p.x - cam.x, ry = p.y - cam.y; if (rx * Math.cos(a) + ry * Math.sin(a) < 0 || rx * rx + ry * ry > 26 * 26) continue;
    let key = p.k; if (p.k === 'string') { if ((p.across ? Math.abs(Math.cos(a)) : Math.abs(Math.sin(a))) < 0.55) continue; key = 'string' + Math.min(3, p.w) + p.v; spr.push({ x: p.x, y: p.y, z: 1.55, s: PR.get(key) }); continue; }
    if (['grave', 'deadtree', 'stall', 'boat', 'crates', 'pumpkins', 'pots'].includes(p.k)) key = p.k + (p.v || 0);
    if (p.k === 'bench') key = 'bench0';
    const sp = PR.get(key); if (sp) spr.push({ x: p.x, y: p.y, z: p.k === 'boat' ? -0.15 : 0, s: sp });
    if (p.lamp) glow.push({ x: p.x, y: p.y, z: p.k === 'lantern' ? 1.25 : 1.45, r: 0.9, c: p.k === 'lantern' ? '#ff6a5a' : '#ffbf4a', a: 0.6 });
  }
  (o.ghosts || []).forEach(([dx, dy, kind]) => { const x = s.x + Math.cos(a) * dy - Math.sin(a) * dx, y = s.y + Math.sin(a) * dy + Math.cos(a) * dx; spr.push({ x, y, z: 0.1, s: PR.get('p_' + kind + 0), a: 0.9 }); glow.push({ x, y, z: 0.5, r: 1.0, c: '#4ad6ac', a: 0.45 }); });
  R.draw(g, { T, W: L.W, G: L.G, sky: L.sky, cam, car: { x: s.x, y: s.y, a, beam: o.beam == null ? 1 : o.beam }, spr, glow, t: 0 });
  if (o.cab !== false) {
    const p = R.proj({ cam }, s.x, s.y, 0);
    if (p) { const pic = A.cabPic(o.cabYaw || 0.35, false, 0.3), sc = p.s / 210; g.imageSmoothingEnabled = false; g.globalAlpha = 0.45; g.fillStyle = TP.black; g.beginPath(); g.ellipse(p.x, p.y + 2, 60 * sc, 14 * sc, 0, 0, 7); g.fill(); g.globalAlpha = 1; g.drawImage(pic, Math.round(p.x - A.CX * sc), Math.round(p.y - A.CY * sc), Math.round(pic.width * sc), Math.round(pic.height * sc)); }
  }
  return c;
}
// the clock tower at the top of the hill, painted: the dial at five to six, rooftops either side, the road up to it
function towerScene(dawn) {
  const c = cv(640, 480), g = c.getContext('2d');
  const sk = dawn ? ['#2c3a6e', '#62409c', '#f064a8', '#ffbf4a', '#ffe28a'] : ['#080b1e', '#151d42', '#2c3a6e', '#3d4f86'];
  grad(g, 0, 330, sk, 1);
  const r = A.rndOf(dawn ? 51 : 52);
  for (let i = 0; i < (dawn ? 40 : 120); i++) H.rect(g, r() * 640 | 0, r() * (dawn ? 120 : 260) | 0, 1, 1, dawn ? 'moon:0' : r() < 0.3 ? 'white' : 'moon:2');
  if (dawn) { H.ell(g, 320, 330, 150, 40, 'lamp:1'); H.ell(g, 320, 334, 90, 22, 'lamp:0'); for (let k = 0; k < 5; k++) H.ell(g, 80 + k * 130, 120 + (k & 1) * 30, 70, 8, k & 1 ? 'pink:1' : 'violet:1'); }
  else { H.ell(g, 520, 80, 30, 30, 'moon:1'); H.ell(g, 528, 76, 24, 24, 'moon:0'); }
  // far roofs
  const roofs = (yb, hh, cA, cB, seed, lit) => { const q = A.rndOf(seed); let x = -10; while (x < 650) { const w = 30 + q() * 40, h = hh * (0.5 + q() * 0.6); H.rect(g, x, yb - h, w, h + 200, cA); P2(g, [x - 3, yb - h, x + w / 2, yb - h - w * 0.35, x + w + 3, yb - h], cB); for (let yy = yb - h + 8; yy < yb - 4; yy += 14) for (let xx = x + 5; xx < x + w - 6; xx += 10) if (q() < lit) H.rect(g, xx, yy, 5, 7, q() < 0.5 ? 'lamp:2' : 'lamp:1'); x += w + 1; } };
  roofs(340, 70, 'violet:5', 'ink:1', 3, dawn ? 0.15 : 0.35);
  // the tower: a stone shaft, the belfry, the dial, the copper spire
  const tx = 320, tw = 96;
  H.rect(g, tx - tw / 2, 120, tw, 260, 'stone:4'); H.rect(g, tx - tw / 2, 120, 18, 260, 'stone:3'); H.rect(g, tx + tw / 2 - 16, 120, 16, 260, 'stone:5');
  for (let y = 130; y < 380; y += 14) for (let x = tx - tw / 2; x < tx + tw / 2; x += 24) H.rect(g, x + ((y / 14) & 1) * 12, y, 1, 14, 'stone:5');
  for (let y = 130; y < 380; y += 14) H.rect(g, tx - tw / 2, y, tw, 1, 'stone:5');
  H.rect(g, tx - tw / 2 - 8, 116, tw + 16, 10, 'stone:2'); H.rect(g, tx - tw / 2 - 8, 230, tw + 16, 8, 'stone:2');
  // the dial
  H.ell(g, tx, 176, 40, 40, 'gold:3'); H.ell(g, tx, 176, 36, 36, 'gold:2'); H.ell(g, tx, 176, 32, 32, dawn ? 'cream' : 'lamp:0');
  for (let k = 0; k < 12; k++) { const a = k / 6 * Math.PI; H.rect(g, tx + Math.cos(a) * 26 - 1.5, 176 + Math.sin(a) * 26 - 1.5, 3, 3, 'ink'); }
  H.line(g, [tx, 176, tx - 4, 150], 'ink', 3); H.line(g, [tx, 176, tx + 14, 186], 'ink', 4); H.ell(g, tx, 176, 3, 3, 'red:3');
  // belfry with the bell, the spire
  H.rect(g, tx - 40, 60, 80, 56, 'stone:3'); for (const dx of [-26, 0, 26]) { H.rect(g, tx + dx - 9, 70, 18, 40, 'ink:1'); H.ell(g, tx + dx, 70, 9, 9, 'ink:1'); }
  H.ell(g, tx, 92, 10, 12, 'gold:2'); H.rect(g, tx - 10, 92, 20, 10, 'gold:2'); H.rect(g, tx - 12, 100, 24, 3, 'gold:3');
  P2(g, [tx - 48, 60, tx, -10, tx + 48, 60], 'green:3'); P2(g, [tx, -10, tx + 48, 60, tx + 10, 60], 'green:4'); H.line(g, [tx - 30, 40, tx, 0], 'green:2', 2);
  H.rect(g, tx - 50, 56, 100, 6, 'stone:2');
  // the door and the station's lamps at the foot
  H.rect(g, tx - 18, 330, 36, 50, 'wood:4'); H.ell(g, tx, 330, 18, 14, 'wood:4'); H.rect(g, tx - 14, 334, 28, 46, 'wood:3');
  for (const sd of [-1, 1]) { H.rect(g, tx + sd * 40 - 2, 320, 4, 60, 'ink:1'); H.ell(g, tx + sd * 40, 318, 7, 9, 'lamp:2'); H.ell(g, tx + sd * 40, 317, 4, 5, 'lamp:0'); }
  // near houses either side, lanterns strung across to the tower
  g.save(); g.beginPath(); g.rect(0, 0, 214, 480); g.rect(426, 0, 214, 480); g.clip(); roofs(410, 200, 'brick:4', 'roof:4', 9, dawn ? 0.2 : 0.5); g.restore();
  // the road: cobbles in perspective
  g.beginPath(); g.moveTo(240, 380); g.lineTo(400, 380); g.lineTo(640, 480); g.lineTo(0, 480); g.closePath(); H.fill(g, 'stone:4');
  for (let k = 0; k < 9; k++) { const y = 380 + k * k * 1.3; H.rect(g, 0, y, 640, 1, 'stone:5'); }
  for (let k = -8; k <= 8; k++) H.line(g, [320 + k * 10, 380, 320 + k * 44, 480], 'stone:5', 1);
  // the lower part of the tower over the road gap
  H.rect(g, tx - tw / 2, 300, tw, 80, 'stone:4'); H.rect(g, tx - 18, 330, 36, 50, 'wood:4'); H.ell(g, tx, 330, 18, 14, 'wood:4'); H.rect(g, tx - 14, 334, 28, 46, 'wood:3');
  for (const sd of [-1, 1]) { H.rect(g, tx + sd * 40 - 2, 320, 4, 60, 'ink:1'); H.ell(g, tx + sd * 40, 318, 7, 9, 'lamp:2'); H.ell(g, tx + sd * 40, 317, 4, 5, 'lamp:0'); }
  for (const sd of [-1, 1]) { H.curve(g, [tx + sd * 50, 250, tx + sd * 130, 280, tx + sd * 230, 250], 'ink:1', 1.4); for (let k = 0; k < 6; k++) { const f = (k + 0.5) / 6, lx = tx + sd * (50 + f * 180), ly = 250 + Math.sin(f * Math.PI) * 28; H.ell(g, lx, ly + 6, 5, 7, ['red:2', 'lamp:2', 'pink:2'][k % 3]); } }
  const fin = A.toCanvas(A.finish(c, ALL, TP.ink, 0), 640, 480), fg = fin.getContext('2d');
  fg.save(); fg.globalCompositeOperation = 'lighter'; fg.globalAlpha = dawn ? 0.5 : 0.35; fg.drawImage(R.glowCv(dawn ? '#ffbf4a' : '#ffe28a', 64), 220, 80, 200, 200); fg.restore();
  return fin;
}
function grad(g, y0, y1, cols, a) { const q = g.createLinearGradient(0, y0, 0, y1); cols.forEach((c, i) => q.addColorStop(i / (cols.length - 1), c)); g.save(); g.globalAlpha = a == null ? 1 : a; g.fillStyle = q; g.fillRect(0, y0, 640, y1 - y0); g.restore(); }
// the Ghost Cab Office: a little room at night, the switchboard, the wall map with pins, the window on the lantern street
function office() {
  const c = cv(640, 480), g = c.getContext('2d');
  // the wall: dark green paper with a stripe, the wainscot
  H.rect(g, 0, 0, 640, 480, 'green:5'); for (let x = 0; x < 640; x += 24) H.rect(g, x, 0, 8, 300, 'green:4');
  H.rect(g, 0, 300, 640, 180, 'wood:4'); for (let x = 0; x < 640; x += 80) { H.rect(g, x + 6, 312, 68, 70, 'wood:3'); H.rect(g, x + 10, 316, 60, 62, 'wood:4'); }
  H.rect(g, 0, 296, 640, 8, 'wood:2'); H.rect(g, 0, 296, 640, 2, 'wood:1');
  // the window on the right: the lantern street at night
  const wx = 400, wy = 40, ww = 200, wh = 200;
  H.rect(g, wx - 10, wy - 10, ww + 20, wh + 20, 'wood:3'); H.rect(g, wx, wy, ww, wh, 'sky:3');
  grad(g, wy, wy + wh, [TP.sky1, TP.sky3, '#2b2a5e'], 1);
  g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
  H.ell(g, wx + 150, wy + 44, 18, 18, 'moon:1'); H.ell(g, wx + 156, wy + 40, 15, 15, 'sky:3');
  let x = wx - 10; const r = A.rndOf(77);
  while (x < wx + ww) { const w = 34 + r() * 30, h = 60 + r() * 60; H.rect(g, x, wy + wh - h, w, h, 'ink:1'); P2(g, [x - 4, wy + wh - h, x + w / 2, wy + wh - h - 16, x + w + 4, wy + wh - h], 'ink:0'); for (let yy = wy + wh - h + 10; yy < wy + wh - 8; yy += 16) for (let xx = x + 6; xx < x + w - 8; xx += 12) if (r() < 0.6) H.rect(g, xx, yy, 6, 8, r() < 0.5 ? 'lamp:2' : 'lamp:1'); x += w + 2; }
  for (let k = 0; k < 9; k++) { const lx = wx + 10 + k * 22, ly = wy + 120 + Math.sin(k * 0.7) * 8; H.ell(g, lx, ly, 6, 8, 'red:2'); H.ell(g, lx - 1, ly - 1, 3, 5, 'red:1'); }
  H.curve(g, [wx, wy + 112, wx + 100, wy + 126, wx + 200, wy + 112], 'ink:1', 1.4);
  g.restore();
  H.rect(g, wx + ww / 2 - 4, wy, 8, wh, 'wood:3'); H.rect(g, wx, wy + wh / 2 - 4, ww, 8, 'wood:3');
  H.rect(g, wx - 16, wy + wh + 8, ww + 32, 12, 'wood:2');
  // the wall map of the five districts with pins and threads
  H.rect(g, 40, 40, 250, 170, 'wood:3'); H.rect(g, 48, 48, 234, 154, 'plaster:1');
  for (let k = 0; k < 9; k++) H.rect(g, 52 + k * 26, 52, 2, 146, 'plaster:2'); for (let k = 0; k < 6; k++) H.rect(g, 52, 52 + k * 26, 226, 2, 'plaster:2');
  H.blob(g, [70, 170, 120, 120, 170, 150, 230, 90, 260, 140, 240, 190, 150, 194, 80, 196], 'water:1'); H.blob(g, [100, 80, 150, 60, 200, 84, 160, 110, 110, 108], 'green:2');
  const pins = [[90, 160, 'red:2'], [150, 140, 'gold:2'], [200, 120, 'ghost:3'], [240, 168, 'red:2'], [130, 80, 'violet:2']];
  for (let k = 0; k + 1 < pins.length; k++) H.line(g, [pins[k][0], pins[k][1], pins[k + 1][0], pins[k + 1][1]], 'red:3', 1.2);
  for (const [px, py, cc] of pins) { H.ell(g, px, py, 5, 5, cc); H.rect(g, px - 1, py - 2, 2, 2, 'white'); }
  // the clock on the wall (a quarter to midnight)
  H.ell(g, 330, 70, 30, 30, 'wood:2'); H.ell(g, 330, 70, 24, 24, 'cream'); for (let k = 0; k < 12; k++) H.rect(g, 330 + Math.cos(k / 6 * Math.PI) * 19 - 1, 70 + Math.sin(k / 6 * Math.PI) * 19 - 1, 2, 2, 'ink');
  H.line(g, [330, 70, 330, 54], 'ink', 2.4); H.line(g, [330, 70, 314, 70], 'ink', 2);
  // the counter in front, the switchboard and the old telephone on it, the hook of cab keys
  H.rect(g, 0, 360, 640, 120, 'wood:3'); H.rect(g, 0, 360, 640, 10, 'wood:1'); H.rect(g, 0, 370, 640, 4, 'wood:4');
  for (let x2 = 0; x2 < 640; x2 += 46) H.rect(g, x2, 380, 2, 100, 'wood:4');
  H.rect(g, 300, 250, 120, 112, 'wood:4'); H.rect(g, 306, 256, 108, 100, 'ink:1');
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { H.ell(g, 318 + i * 17, 270 + j * 20, 4, 4, 'gold:3'); H.ell(g, 318 + i * 17, 270 + j * 20, 2, 2, 'ink'); }
  H.curve(g, [318, 270, 340, 320, 386, 290], 'red:3', 2); H.curve(g, [352, 290, 380, 330, 403, 270], 'ghost:3', 2);
  H.rect(g, 330, 336, 60, 8, 'gold:2');
  H.rect(g, 470, 330, 60, 34, 'ink:2'); H.ell(g, 500, 326, 30, 10, 'ink:2'); H.ell(g, 500, 342, 12, 12, 'gold:2'); H.ell(g, 500, 342, 8, 8, 'cream');
  H.curve(g, [480, 316, 490, 300, 512, 300, 522, 316], 'ink:1', 8);
  H.rect(g, 24, 230, 90, 6, 'gold:2'); for (let k = 0; k < 4; k++) { H.line(g, [36 + k * 22, 236, 36 + k * 22, 252], 'gold:2', 1.4); H.ell(g, 36 + k * 22, 258, 5, 7, k === 1 ? 'ghost:3' : 'gold:3'); }
  // the lamp hanging from the ceiling, lighting the room
  H.line(g, [210, 0, 210, 60], 'ink:1', 2); H.poly(g, [186, 60, 234, 60, 246, 80, 174, 80], 'ghost:4'); H.ell(g, 210, 84, 10, 8, 'ghost:1');
  const fin = A.toCanvas(A.finish(c, ALL, TP.ink, 0), 640, 480), fg = fin.getContext('2d');
  fg.save(); fg.globalCompositeOperation = 'lighter'; fg.globalAlpha = 0.35; fg.drawImage(R.glowCv('#8af5cf', 64), 30, 40, 360, 300); fg.globalAlpha = 0.25; fg.drawImage(R.glowCv('#ffbf4a', 64), 380, 0, 260, 280); fg.restore();
  return fin;
}
function scene(name) {
  return keep('sc' + name, () => {
    if (name === 'office') return office();
    if (name === 'street') return streetView(0, { back: 2.5, side: -0.7, cabYaw: 0.45, ghosts: [[1.6, 2.5, 'granny'], [-1.4, 5, 'chochin'], [1.8, 7.5, 'bones']] });
    if (name === 'tower' || name === 'dawn') return towerScene(name === 'dawn');
    if (name === 'late') { const c = streetView(0, { cab: true, cabYaw: -0.2, back: 2.6, beam: 0 }), g = c.getContext('2d'); g.save(); g.globalCompositeOperation = 'lighter'; grad(g, 0, 480, ['#3a2a52', '#8a5a50', '#a0603a', '#000000'], 0.5); g.restore(); return c; }
    return cv(640, 480);
  });
}

window.TaxiFaces = { tomori, moira, gramps, hinoko, licence, stamp, scene, PW, PH };
})();
