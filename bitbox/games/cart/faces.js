/* CART RUSH — the faces and the painted scenes of the story, the continue, the game over and the ending
   (claude/bitbox-cart-spec.md §5). Same rules as art.js: drawn with canvas paths, snapped to the palette, a hard edge and
   a dark outline round each figure; made on first use and kept (nothing redrawn per frame).
     F.nora(expr)   ノラ facing us, from the waist: 'smile' 'shout' 'oh' 'sad' 'joy' 'grin' 'gold'      (184×208)
     F.bolt(expr)   ボルトじい, the old foreman: 'calm' 'talk' 'stern' 'smile' 'shock'                (184×208)
     F.pico(expr)   ピコ, the canary, big: '' 'blink' 'sing'                                         (72×64)
     F.scene(name)  a 640×480 painted background: 'night' 'office' 'map' 'portal' 'lode' 'sunrise' 'desk' 'rubble'
     F.badge()      the foreman's gold helmet (96×88)
     F.stamp(word, col, w, h)  a rubber stamp's print, a little worn */
(function () {
'use strict';
const A = window.CartArt, { BP, H } = A, cv = BB.cv;
const ALL = A.ALL || Object.values(BP);
const bake = (w, h, fn, pal, ow) => { const c = cv(w, h), g = c.getContext('2d'); fn(g); return A.toCanvas(A.finish(c, pal || ALL, BP.ink, ow == null ? 1 : ow, false), w, h); };
const K = new Map();
const keep = (k, fn) => { let c = K.get(k); if (!c) { c = fn(); K.set(k, c); } return c; };
const P2 = (g, pts, c) => H.poly(g, pts, c);
const PW = 184, PH = 208;

/* ---------------- shared face parts ---------------- */
function eyes(g, cx, ey, expr, iris, irisHi, gap) {
  for (const sd of [-1, 1]) {
    const ex = cx + sd * gap;
    if (expr === 'joy' || expr === 'gold' || expr === 'smileC') { H.curve(g, [ex - 9, ey + 2, ex, ey - 6, ex + 9, ey + 2], 'ink', 3.4); continue; }
    const open = expr === 'oh' || expr === 'shock' ? 1.18 : expr === 'shout' ? 0.9 : expr === 'grin' ? 0.8 : 1;
    H.ell(g, ex, ey, 9.5, 12 * open, 'ink');
    H.ell(g, ex, ey + 1, 8, 10.5 * open, 'white');
    H.ell(g, ex + sd * 0.5, ey + 2, 6.6, 9 * open, iris);
    H.ell(g, ex + sd * 0.5, ey + 5, 5.2, 5.2 * open, irisHi);
    H.ell(g, ex + sd * 0.5, ey + 2, 3.2, 5 * open, 'ink');
    H.ell(g, ex - 3, ey - 3, 2.6, 3.2, 'white'); H.rect(g, ex + 2.5, ey + 5, 2, 2, 'white');
    H.curve(g, [ex - 10, ey - 4 * open, ex, ey - 12.5 * open, ex + 10, ey - 4 * open], 'ink', 3);
    H.line(g, [ex + sd * 9, ey - 6 * open, ex + sd * 13, ey - 9 * open], 'ink', 2);
    if (expr === 'sad') { H.ell(g, ex + sd * 2, ey + 13, 2.4, 3.6, 'cr3'); H.ell(g, ex + sd * 2, ey + 12, 1.2, 1.4, 'cr5'); }
  }
}

/* ---------------- ノラ ---------------- */
function nora(expr) {
  return keep('n' + expr, () => bake(PW, PH, g => {
    const cx = 92, fy = 106;
    // the braid over her left shoulder (our right)
    const b = [cx + 30, fy + 6, cx + 46, fy + 40, cx + 40, fy + 72, cx + 50, fy + 100];
    H.curve(g, b, 'ink', 19); H.curve(g, b, 'hr1', 15);
    for (let i = 0; i < 6; i++) { const t = i / 6; H.ell(g, cx + 38 + Math.sin(t * 3) * 6, fy + 12 + t * 82, 6, 3.6, i & 1 ? 'hr2' : 'hr3', 0.5); }
    H.ell(g, cx + 50, fy + 102, 7, 5, 'rd2', 0.4); H.ell(g, cx + 52, fy + 112, 5, 7, 'hr2');
    // body: the mustard work shirt, rolled sleeves, the denim overalls and their brass buckles
    P2(g, [cx - 62, PH, cx - 54, 160, cx - 28, 144, cx + 28, 144, cx + 54, 160, cx + 62, PH], 'ys1');
    P2(g, [cx + 6, PH, cx + 28, 144, cx + 54, 160, cx + 62, PH], 'gd1');
    P2(g, [cx - 36, PH, cx - 32, 172, cx + 32, 172, cx + 36, PH], 'dn1'); P2(g, [cx + 4, PH, cx + 4, 172, cx + 32, 172, cx + 36, PH], 'dn0');
    H.rect(g, cx - 18, 180, 36, 22, 'dn2'); H.rect(g, cx - 18, 180, 36, 3, 'dn3'); H.line(g, [cx - 10, 190, cx + 10, 190], 'dn1', 2);
    for (const sd of [-1, 1]) {
      P2(g, [cx + sd * 26, 146, cx + sd * 36, 146, cx + sd * 30, 176, cx + sd * 22, 176], 'dn1');
      H.rect(g, cx + sd * 27 - 5, 168, 10, 9, 'gd1'); H.rect(g, cx + sd * 27 - 3, 170, 6, 5, 'gd3');
    }
    // a smudge of ore dust, the work glove tucked in the pocket
    H.ell(g, cx - 20, 196, 6, 3, 'rk3'); P2(g, [cx + 18, 186, cx + 30, 184, cx + 28, 200, cx + 16, 198], 'wd4'); H.rect(g, cx + 20, 186, 8, 3, 'wd5');
    // the red bandana knotted at the throat
    H.ell(g, cx, 142, 28, 10, 'rd1'); H.ell(g, cx - 2, 140, 22, 6, 'rd2');
    P2(g, [cx - 10, 144, cx + 10, 144, cx, 166], 'rd1'); P2(g, [cx - 6, 146, cx + 4, 146, cx - 1, 160], 'rd2');
    for (let k = 0; k < 4; k++) H.ell(g, cx - 14 + k * 9, 140 + (k & 1), 1.4, 1.4, 'cream');
    H.ell(g, cx + 8, 148, 5, 4, 'rd2');
    // neck and face
    H.rect(g, cx - 9, 124, 18, 14, 'skin0');
    H.ell(g, cx, fy, 36, 36, 'skin1');
    g.beginPath(); g.ellipse(cx, fy, 36, 36, 0, -0.2, Math.PI * 0.55); g.lineTo(cx + 6, fy + 10); g.closePath(); H.fill(g, 'skin0');
    H.ell(g, cx - 4, fy + 2, 33, 33, 'skin1');
    for (const sd of [-1, 1]) { H.ell(g, cx + sd * 35, fy + 4, 6, 8, 'skin1'); H.ell(g, cx + sd * 35, fy + 5, 3, 5, 'skin0'); }
    // cheeks, freckles, a smear of soot on one
    for (const sd of [-1, 1]) { H.ell(g, cx + sd * 20, fy + 14, 7, 4, 'rd3'); for (let k = 0; k < 3; k++) H.rect(g, cx + sd * (15 + k * 4), fy + 9 + (k & 1) * 2, 1.6, 1.6, 'hr2'); }
    H.line(g, [cx - 30, fy + 18, cx - 20, fy + 22], 'rk3', 2.4);
    eyes(g, cx, fy + 2, expr, 'cu2', 'cu3', 15);
    // brows
    for (const sd of [-1, 1]) {
      const bx = cx + sd * 15, by = fy - 15;
      if (expr === 'shout' || expr === 'grin') H.line(g, [bx - sd * 7, by + 4, bx + sd * 7, by - 1], 'hr0', 3.2);
      else if (expr === 'sad') H.line(g, [bx - sd * 7, by - 3, bx + sd * 7, by + 2], 'hr0', 3);
      else if (expr === 'oh') H.curve(g, [bx - 7, by - 2, bx, by - 6, bx + 7, by - 2], 'hr0', 2.6);
      else H.curve(g, [bx - 7, by + 1, bx, by - 3, bx + 7, by + 1], 'hr0', 2.6);
    }
    // mouth
    const my = fy + 23;
    if (expr === 'shout' || expr === 'joy' || expr === 'gold') { g.beginPath(); g.moveTo(cx - 10, my - 2); g.quadraticCurveTo(cx, my + 14, cx + 10, my - 2); g.closePath(); H.fill(g, 'ink'); g.beginPath(); g.moveTo(cx - 6, my + 4); g.quadraticCurveTo(cx, my + 11, cx + 6, my + 4); g.closePath(); H.fill(g, 'rd2'); H.rect(g, cx - 7, my - 2, 14, 2, 'white'); }
    else if (expr === 'grin') { g.beginPath(); g.moveTo(cx - 11, my - 1); g.quadraticCurveTo(cx, my + 8, cx + 12, my - 3); g.lineTo(cx + 10, my - 1); g.quadraticCurveTo(cx, my + 4, cx - 9, my); g.closePath(); H.fill(g, 'ink'); H.rect(g, cx - 6, my, 12, 2, 'white'); }
    else if (expr === 'oh') { H.ell(g, cx, my + 2, 4.5, 5.5, 'ink'); H.ell(g, cx, my + 4, 2.6, 2.4, 'rd2'); }
    else if (expr === 'sad') H.curve(g, [cx - 7, my + 3, cx - 3, my, cx + 3, my + 1, cx + 7, my - 1], 'ink', 2);
    else { H.curve(g, [cx - 8, my, cx, my + 6, cx + 8, my], 'ink', 2.2); H.rect(g, cx + 6, my - 2, 2, 2, 'ink'); }
    H.ell(g, cx + 1, fy + 15, 1.4, 1, 'skin0');
    // the fringe under the helmet: chestnut, a few strands
    g.beginPath(); g.moveTo(cx - 38, fy - 6); g.quadraticCurveTo(cx - 36, fy - 36, cx, fy - 38); g.quadraticCurveTo(cx + 36, fy - 36, cx + 38, fy - 6);
    g.lineTo(cx + 30, fy - 14); g.lineTo(cx + 20, fy - 4); g.lineTo(cx + 12, fy - 18); g.lineTo(cx + 2, fy - 8); g.lineTo(cx - 8, fy - 20); g.lineTo(cx - 18, fy - 6); g.lineTo(cx - 28, fy - 16); g.closePath(); H.fill(g, 'hr1');
    H.curve(g, [cx - 26, fy - 26, cx - 14, fy - 30, cx - 4, fy - 22], 'hr2', 3); H.curve(g, [cx + 10, fy - 28, cx + 20, fy - 30, cx + 28, fy - 22], 'hr3', 2.4);
    for (const sd of [-1, 1]) P2(g, [cx + sd * 38, fy - 6, cx + sd * 40, fy + 18, cx + sd * 32, fy + 8, cx + sd * 32, fy - 8], 'hr1');
    // the helmet: yellow (gold in the ending), its brim, the ridge, the lamp on its bracket, a dent and scratches
    const hc = expr === 'gold' ? ['gd0', 'gd1', 'gd2', 'gd3', 'gd4'] : ['ys1', 'ys1', 'ys2', 'ys3', 'cream'];
    g.beginPath(); g.moveTo(cx - 40, fy - 26); g.quadraticCurveTo(cx - 42, fy - 80, cx, fy - 84); g.quadraticCurveTo(cx + 42, fy - 80, cx + 40, fy - 26); g.closePath(); H.fill(g, hc[2]);
    g.beginPath(); g.moveTo(cx + 8, fy - 82); g.quadraticCurveTo(cx + 42, fy - 78, cx + 40, fy - 26); g.lineTo(cx + 18, fy - 26); g.closePath(); H.fill(g, hc[1]);
    H.curve(g, [cx - 30, fy - 34, cx - 30, fy - 66, cx - 12, fy - 78], hc[3], 4); H.curve(g, [cx - 26, fy - 60, cx - 20, fy - 70], hc[4], 2);
    P2(g, [cx - 6, fy - 84, cx + 6, fy - 84, cx + 7, fy - 28, cx - 7, fy - 28], hc[3]); H.line(g, [cx + 5, fy - 82, cx + 6, fy - 30], hc[1], 1.6);
    g.beginPath(); g.ellipse(cx, fy - 26, 56, 10, 0, 0, Math.PI * 2); H.fill(g, hc[1]);
    g.beginPath(); g.ellipse(cx, fy - 28, 54, 7, 0, Math.PI, Math.PI * 2); H.fill(g, hc[2]);
    g.beginPath(); g.ellipse(cx, fy - 23, 46, 5, 0, 0, Math.PI); H.fill(g, hc[0]);
    if (expr !== 'gold') { H.line(g, [cx + 18, fy - 62, cx + 28, fy - 56], 'ys1', 1.6); H.line(g, [cx - 22, fy - 46, cx - 14, fy - 50], 'ys1', 1.4); }
    else { for (let k = 0; k < 3; k++) H.star(g, cx - 22 + k * 22, fy - 44, 4, 'gd4'); }
    // the lamp
    H.rect(g, cx - 10, fy - 70, 20, 16, 'fe1'); H.rect(g, cx - 8, fy - 68, 16, 12, 'fe3');
    H.ell(g, cx, fy - 62, 12, 11, 'fe1'); H.ell(g, cx, fy - 62, 9.5, 9, 'f5'); H.ell(g, cx - 2, fy - 64, 4, 4, 'white'); H.ell(g, cx, fy - 62, 9.5, 9, 'f4'); H.ell(g, cx - 2, fy - 64, 5, 4.4, 'f5'); H.ell(g, cx - 3, fy - 65, 2, 2, 'white');
    if (expr === 'gold') { H.ell(g, cx + 32, fy - 52, 4, 4, 'gd4'); }
  }));
}

/* ---------------- ボルトじい ---------------- */
function bolt(expr) {
  return keep('b' + expr, () => bake(PW, PH, g => {
    const cx = 92, fy = 104;
    // body: grey shirt, brown leather waistcoat, red braces, the ring of old keys, the pocket-watch chain
    P2(g, [cx - 70, PH, cx - 60, 156, cx - 30, 140, cx + 30, 140, cx + 60, 156, cx + 70, PH], 'gy1');
    P2(g, [cx + 10, PH, cx + 30, 140, cx + 60, 156, cx + 70, PH], 'fe2');
    for (const sd of [-1, 1]) { P2(g, [cx + sd * 18, 150, cx + sd * 44, 146, cx + sd * 60, PH, cx + sd * 26, PH], sd < 0 ? 'wd3' : 'wd2'); H.line(g, [cx + sd * 22, 150, cx + sd * 30, PH], 'rd1', 4); }
    for (let k = 0; k < 3; k++) { H.ell(g, cx - 24, 168 + k * 14, 3, 3, 'gd1'); H.ell(g, cx - 25, 167 + k * 14, 1.6, 1.6, 'gd3'); }
    H.curve(g, [cx - 22, 176, cx - 6, 186, cx + 20, 180], 'gd2', 1.6); H.ell(g, cx + 22, 182, 5, 5, 'gd1'); H.ell(g, cx + 21, 181, 3, 3, 'gd3');
    for (let k = 0; k < 4; k++) { const a = 1.2 + k * 0.4; H.line(g, [cx + 46, 186, cx + 46 + Math.cos(a) * 12, 186 + Math.sin(a) * 12], 'fe4', 2); }
    g.beginPath(); g.arc(cx + 46, 186, 6, 0, Math.PI * 2); g.strokeStyle = BP.fe3; g.lineWidth = 2; g.stroke();
    // neck, the head: broad, weathered
    H.rect(g, cx - 14, 120, 28, 22, 'skin0');
    H.ell(g, cx, fy, 42, 40, 'skin1');
    g.beginPath(); g.ellipse(cx, fy, 42, 40, 0, -0.25, Math.PI * 0.55); g.lineTo(cx + 6, fy + 10); g.closePath(); H.fill(g, 'skin0');
    H.ell(g, cx - 5, fy + 1, 38, 36, 'skin1');
    for (const sd of [-1, 1]) { H.ell(g, cx + sd * 41, fy + 6, 7, 10, 'skin1'); H.ell(g, cx + sd * 41, fy + 7, 3.4, 6, 'skin0'); }
    // white hair round the sides, bald on top with a shine
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx + sd * 30, fy - 30); g.quadraticCurveTo(cx + sd * 52, fy - 20, cx + sd * 46, fy + 14); g.lineTo(cx + sd * 36, fy + 4); g.quadraticCurveTo(cx + sd * 38, fy - 14, cx + sd * 26, fy - 24); g.closePath(); H.fill(g, 'gy3'); H.curve(g, [cx + sd * 40, fy - 18, cx + sd * 44, fy], 'gy2', 2); }
    H.ell(g, cx - 14, fy - 30, 10, 5, 'skin2', -0.3);
    H.line(g, [cx - 20, fy - 14, cx - 8, fy - 16], 'skin0', 1.6); H.line(g, [cx + 6, fy - 17, cx + 18, fy - 14], 'skin0', 1.6);
    // eyes: small and twinkling under big brows (a squint when stern)
    for (const sd of [-1, 1]) {
      const ex = cx + sd * 16, ey = fy + 4;
      if (expr === 'smile') H.curve(g, [ex - 7, ey + 2, ex, ey - 4, ex + 7, ey + 2], 'ink', 3);
      else if (expr === 'stern') { H.line(g, [ex - 7, ey, ex + 7, ey], 'ink', 3); H.rect(g, ex - 1, ey - 2, 3, 3, 'ink'); }
      else { const o = expr === 'shock' ? 1.4 : 1; H.ell(g, ex, ey, 5.5, 6.5 * o, 'ink'); H.ell(g, ex, ey + 1, 4, 5 * o, 'dn2'); H.ell(g, ex, ey + 1, 2.2, 3 * o, 'ink'); H.ell(g, ex - 1.6, ey - 2, 1.6, 1.6, 'white'); }
      H.line(g, [ex + sd * 7, ey + 4, ex + sd * 11, ey + 7], 'skin0', 1.4);
      // the brows: white, bushy
      const by = ey - 12 + (expr === 'shock' ? -4 : 0);
      const tilt = expr === 'stern' ? 4 : expr === 'shock' ? -2 : 0;
      g.beginPath(); g.moveTo(ex - sd * 10, by + (sd < 0 ? tilt : -tilt) * 0 + (expr === 'stern' ? 3 : 0)); g.quadraticCurveTo(ex, by - 7, ex + sd * 12, by + 2 - tilt);
      g.lineTo(ex + sd * 9, by + 4 - tilt); g.quadraticCurveTo(ex, by - 2, ex - sd * 8, by + 5 + (expr === 'stern' ? 3 : 0)); g.closePath(); H.fill(g, 'gy3');
      H.curve(g, [ex - sd * 6, by, ex + sd * 8, by - 1], 'white', 1.4);
    }
    // the nose: big and round, a little red
    H.ell(g, cx + 1, fy + 18, 11, 9, 'skin0'); H.ell(g, cx, fy + 16, 9, 7.5, 'skin1'); H.ell(g, cx - 3, fy + 14, 3, 2.4, 'skin2'); H.ell(g, cx + 4, fy + 20, 3, 2, 'rd3');
    // the walrus moustache and the beard
    g.beginPath(); g.moveTo(cx - 40, fy + 20); g.quadraticCurveTo(cx - 30, fy + 64, cx, fy + 66); g.quadraticCurveTo(cx + 30, fy + 64, cx + 40, fy + 20); g.quadraticCurveTo(cx + 30, fy + 40, cx, fy + 34); g.quadraticCurveTo(cx - 30, fy + 40, cx - 40, fy + 20); g.closePath(); H.fill(g, 'gy2');
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx, fy + 24); g.quadraticCurveTo(cx + sd * 24, fy + 20, cx + sd * 34, fy + 38); g.quadraticCurveTo(cx + sd * 20, fy + 34, cx, fy + 34); g.closePath(); H.fill(g, 'gy3'); for (let k = 0; k < 4; k++) H.line(g, [cx + sd * (6 + k * 6), fy + 27, cx + sd * (8 + k * 7), fy + 33], 'gy2', 1.2); }
    if (expr === 'talk' || expr === 'shock') { H.ell(g, cx, fy + 40, 8, expr === 'shock' ? 7 : 4.5, 'ink'); H.ell(g, cx, fy + 42, 5, 2.5, 'rd1'); }
    else if (expr === 'smile') { H.curve(g, [cx - 9, fy + 38, cx, fy + 44, cx + 9, fy + 38], 'ink', 2.4); }
    for (let k = 0; k < 6; k++) H.line(g, [cx - 26 + k * 10, fy + 48, cx - 24 + k * 10, fy + 58], 'gy3', 1.4);
    // the old foreman's cap, worn on the back of his head, the lamp clip without a lamp
    g.beginPath(); g.moveTo(cx - 30, fy - 30); g.quadraticCurveTo(cx - 20, fy - 58, cx + 12, fy - 56); g.quadraticCurveTo(cx + 38, fy - 52, cx + 36, fy - 30); g.quadraticCurveTo(cx, fy - 40, cx - 30, fy - 30); g.closePath(); H.fill(g, 'fe2');
    g.beginPath(); g.moveTo(cx + 4, fy - 56); g.quadraticCurveTo(cx + 38, fy - 52, cx + 36, fy - 30); g.lineTo(cx + 14, fy - 36); g.closePath(); H.fill(g, 'fe1');
    H.curve(g, [cx - 22, fy - 38, cx - 10, fy - 52, cx + 6, fy - 54], 'fe3', 2.4);
    g.beginPath(); g.ellipse(cx + 2, fy - 32, 36, 6, -0.04, 0, Math.PI); H.fill(g, 'fe1');
    H.rect(g, cx - 4, fy - 52, 10, 8, 'gd1'); H.rect(g, cx - 2, fy - 50, 6, 4, 'gd2');
  }));
}

/* ---------------- ピコ ---------------- */
function pico(expr) {
  return keep('p' + expr, () => {
    const c = cv(72, 64), g = c.getContext('2d'); g.scale(1.8, 1.8);
    A.drawBird(g, expr === 'sing' ? 'sing' : expr === 'blink' ? 'look' : '', expr === 'sing' ? 1 : 0);
    return A.toCanvas(A.finish(c, ALL, BP.ink, 1, false), 72, 64);
  });
}

/* ---------------- the foreman's gold helmet ---------------- */
function badge() {
  return keep('badge', () => bake(96, 88, g => {
    const cx = 48, by = 66;
    // a laurel of two ore branches
    for (const sd of [-1, 1]) for (let k = 0; k < 5; k++) { const a = Math.PI * (sd < 0 ? 0.62 + k * 0.1 : 0.38 - k * 0.1); H.ell(g, cx + Math.cos(a) * 40, by + 4 - Math.sin(a) * 26 + 10, 6, 3, 'em1', a); H.ell(g, cx + Math.cos(a) * 40, by + 3 - Math.sin(a) * 26 + 10, 4, 1.8, 'em2', a); }
    g.beginPath(); g.moveTo(cx - 34, by); g.quadraticCurveTo(cx - 36, by - 56, cx, by - 58); g.quadraticCurveTo(cx + 36, by - 56, cx + 34, by); g.closePath(); H.fill(g, 'gd2');
    g.beginPath(); g.moveTo(cx + 6, by - 56); g.quadraticCurveTo(cx + 36, by - 54, cx + 34, by); g.lineTo(cx + 14, by); g.closePath(); H.fill(g, 'gd1');
    H.curve(g, [cx - 24, by - 8, cx - 24, by - 38, cx - 8, by - 50], 'gd3', 4); H.curve(g, [cx - 20, by - 34, cx - 14, by - 44], 'gd4', 2);
    P2(g, [cx - 5, by - 58, cx + 5, by - 58, cx + 6, by - 2, cx - 6, by - 2], 'gd3');
    g.beginPath(); g.ellipse(cx, by, 46, 8, 0, 0, Math.PI * 2); H.fill(g, 'gd1'); g.beginPath(); g.ellipse(cx, by - 2, 44, 5, 0, Math.PI, Math.PI * 2); H.fill(g, 'gd2');
    H.ell(g, cx, by - 40, 10, 9, 'fe1'); H.ell(g, cx, by - 40, 7.6, 7, 'f4'); H.ell(g, cx - 2, by - 42, 3, 3, 'white');
    H.star(g, cx, by - 20, 7, 'gd4'); H.star(g, cx, by - 20, 4, 'white');
  }));
}

/* ---------------- a rubber stamp's print ---------------- */
function stamp(word, col, w, h) {
  return keep('st' + word + col + w + h, () => {
    const c = cv(w, h), g = c.getContext('2d'), r = A.rndOf(word.length * 77 + w);
    g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.roundRect ? g.roundRect(4, 4, w - 8, h - 8, 10) : g.rect(4, 4, w - 8, h - 8); g.stroke();
    g.lineWidth = 1.6; g.beginPath(); g.roundRect ? g.roundRect(10, 10, w - 20, h - 20, 6) : g.rect(10, 10, w - 20, h - 20); g.stroke();
    const sc = Math.max(1, Math.min(Math.round((h - 26) / 10), Math.floor((w - 30) / (word.length * 8)))), o = BB.D.use(g);
    try { BBCard.big(word, w / 2, h / 2 - 3.5 * sc, { s: sc, fill: [col], a: 'c' }); } finally { BB.D.use(o); }
    const im = g.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0; if (d[i * 4 + 3] && r() < 0.13 + 0.12 * Math.sin(x * 0.07 + y * 0.05) ** 2) d[i * 4 + 3] = 0; }
    g.putImageData(im, 0, 0);
    return c;
  });
}

/* ---------------- painted backgrounds ---------------- */
function grad(g, y0, y1, cols, x0, x1) { const q = g.createLinearGradient(0, y0, 0, y1); cols.forEach((c, i) => q.addColorStop(i / (cols.length - 1), BP[c] || c)); g.fillStyle = q; g.fillRect(x0 || 0, y0, (x1 || 640) - (x0 || 0), y1 - y0); }
function starsOn(g, n, y1, seed) { const r = A.rndOf(seed); for (let i = 0; i < n; i++) { const x = r() * 640, y = r() * y1, b = r(); H.rect(g, x | 0, y | 0, b > 0.9 ? 2 : 1, b > 0.9 ? 2 : 1, b > 0.6 ? 'cream' : 'ic3'); } }
function glow(g, x, y, r, rgb, a) { const q = g.createRadialGradient(x, y, 2, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
function ridge(g, y, amp, seed, col, step) { const r = A.rndOf(seed); g.beginPath(); g.moveTo(0, 480); let h = y; for (let x = 0; x <= 640; x += step || 16) { h += (r() - 0.5) * amp; h += (y - h) * 0.12; g.lineTo(x, h); } g.lineTo(640, 480); g.closePath(); H.fill(g, col); }
// a timber mine portal (the tunnel mouth) at x, its foot at yb, w wide, h high
function portal(g, x, yb, w, h, dark) {
  H.rect(g, x - w / 2, yb - h, w, h, dark || 'ink');
  for (const sd of [-1, 1]) { H.rect(g, x + sd * w / 2 - (sd < 0 ? 14 : 0), yb - h - 6, 14, h + 6, 'wd2'); H.rect(g, x + sd * w / 2 - (sd < 0 ? 14 : 0), yb - h - 6, 4, h + 6, 'wd4'); }
  H.rect(g, x - w / 2 - 22, yb - h - 20, w + 44, 18, 'wd2'); H.rect(g, x - w / 2 - 22, yb - h - 20, w + 44, 4, 'wd4');
  for (const sd of [-1, 1]) H.line(g, [x + sd * (w / 2 - 6), yb - h + 20, x + sd * (w / 2 - 28), yb - h], 'wd3', 6);
}
// rails running from (x0, y0) toward a vanishing point
function rails(g, xb, yb, xv, yv, w) {
  for (let k = 0; k < 18; k++) { const t = 1 - Math.pow(k / 18, 0.55), y = yv + (yb - yv) * t, hw = w * t; H.rect(g, xv + (xb - xv) * t - hw * 1.3, y, hw * 2.6, 2 + t * 6, 'wd1'); }
  for (const sd of [-1, 1]) { H.line(g, [xb + sd * w, yb, xv, yv], 'fe1', 5); H.line(g, [xb + sd * w, yb - 2, xv, yv], 'fe4', 2); }
}
function scene(name) {
  return keep('sc' + name, () => {
    const c = cv(640, 480), g = c.getContext('2d');
    ({
      // the Bolt Mine at night, the quake: the headframe against the moon, dust rising, the yard lamps swinging
      night() {
        grad(g, 0, 480, ['nt0', 'nt1', 'nt2', 'sk1', 'sk2']); starsOn(g, 170, 280, 11);
        H.ell(g, 470, 110, 60, 60, 'nt3'); H.ell(g, 470, 110, 44, 44, 'ic4'); H.ell(g, 480, 118, 36, 34, 'ic3'); H.ell(g, 458, 100, 8, 7, 'ic2');
        ridge(g, 300, 40, 3, 'nt2', 20); ridge(g, 340, 30, 4, 'rk1', 16);
        // the headframe: a tall timber tower with the winding wheel
        const hx = 300;
        for (const sd of [-1, 1]) H.line(g, [hx + sd * 70, 420, hx + sd * 22, 120], 'ink', 10);
        for (let k = 0; k < 6; k++) { const y = 400 - k * 50, w = 70 - k * 9; H.line(g, [hx - w, y, hx + w, y], 'ink', 5); H.line(g, [hx - w, y, hx + w - 9, y - 50], 'ink', 3); }
        g.beginPath(); g.arc(hx, 118, 34, 0, Math.PI * 2); g.strokeStyle = BP.ink; g.lineWidth = 7; g.stroke(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; H.line(g, [hx, 118, hx + Math.cos(a) * 34, 118 + Math.sin(a) * 34], 'ink', 3); }
        H.line(g, [hx + 30, 120, hx + 170, 380], 'ink', 2);
        // the engine house, lit windows, the sign
        H.rect(g, 400, 330, 200, 110, 'rk1'); P2(g, [392, 334, 500, 280, 608, 334], 'rk0');
        for (let k = 0; k < 4; k++) { H.rect(g, 416 + k * 46, 356, 26, 30, 'ink'); H.rect(g, 419 + k * 46, 359, 20, 24, k === 2 ? 'f2' : 'f4'); H.rect(g, 419 + k * 46, 359, 20, 8, 'f5'); }
        H.rect(g, 430, 300, 140, 26, 'wd1'); H.rect(g, 434, 304, 132, 18, 'wd3');
        // the ground, the rails into the portal
        H.rect(g, 0, 420, 640, 60, 'rk1'); H.rect(g, 0, 420, 640, 4, 'rk2');
        portal(g, 150, 440, 90, 84);
        rails(g, 150, 480, 150, 440, 40);
        // dust and falling stones: the quake
        const r = A.rndOf(7);
        for (let k = 0; k < 90; k++) { const x = r() * 640, y = 200 + r() * 260; H.rect(g, x, y, 1 + (r() < 0.2), 1 + (r() < 0.2), r() < 0.5 ? 'rk4' : 'rk3'); }
        for (let k = 0; k < 4; k++) glow(g, 60 + k * 160, 460, 120, '200,160,120', 0.12);
        // the yard lamps
        for (const x of [60, 250, 380]) { H.line(g, [x, 440, x, 360], 'ink', 4); H.ell(g, x, 356, 6, 7, 'f4'); glow(g, x, 356, 40, '255,200,90', 0.45); }
      },
      // inside Bolt's office: plank walls, the oil lamp, maps and the old helmet on its peg, the window to the yard
      office() {
        grad(g, 0, 480, ['wd0', 'wd1', 'wd1', 'wd0']);
        for (let x = 0; x < 640; x += 46) { H.rect(g, x, 0, 3, 330, 'wd0'); H.rect(g, x + 3, 0, 1, 330, 'wd2'); }
        const r = A.rndOf(19);
        for (let k = 0; k < 60; k++) H.rect(g, r() * 640, r() * 330, 6 + r() * 20, 1, 'wd2');
        // the window
        H.rect(g, 420, 40, 170, 150, 'wd2'); H.rect(g, 428, 48, 154, 134, 'nt1'); starsOn(g, 0, 0, 1);
        for (let k = 0; k < 30; k++) H.rect(g, 430 + r() * 150, 50 + r() * 70, 1, 1, 'cream');
        H.line(g, [470, 180, 500, 80, 530, 180], 'ink', 4); H.rect(g, 430, 160, 150, 22, 'rk0'); H.rect(g, 503, 48, 4, 134, 'wd2'); H.rect(g, 428, 112, 154, 4, 'wd2');
        // the map on the wall, pinned
        H.rect(g, 60, 40, 260, 190, 'cream2'); H.rect(g, 64, 44, 252, 182, 'cream');
        for (let k = 0; k < 5; k++) { const y = 70 + k * 32; H.curve(g, [90, y, 160 + k * 10, y + 14, 240, y + 4, 290, y + 20], 'wd3', 2); H.ell(g, 290, y + 20, 4, 4, 'rd1'); }
        H.curve(g, [100, 60, 140, 110, 120, 160, 180, 210], 'rd1', 2);
        H.line(g, [270, 196, 290, 216], 'rd2', 4); H.line(g, [290, 196, 270, 216], 'rd2', 4);
        for (const [x, y] of [[66, 46], [312, 46], [66, 222], [312, 222]]) H.ell(g, x, y, 4, 4, 'rd2');
        // the helmet on its peg, the pick on the wall
        H.rect(g, 360, 60, 8, 8, 'wd3'); g.beginPath(); g.ellipse(364, 86, 26, 20, 0, Math.PI, 0); H.fill(g, 'ys1'); H.ell(g, 364, 86, 32, 5, 'ys1'); H.ell(g, 364, 76, 6, 5, 'fe3');
        H.line(g, [340, 130, 390, 250], 'wd3', 6); P2(g, [320, 130, 362, 120, 404, 134, 362, 128], 'fe3');
        // the oil lamp's pool of light
        glow(g, 320, 230, 330, '255,190,90', 0.4);
        // the desk
        H.rect(g, 0, 330, 640, 150, 'wd2'); H.rect(g, 0, 330, 640, 10, 'wd4'); H.rect(g, 0, 340, 640, 3, 'wd1');
        for (let x = 0; x < 640; x += 90) H.rect(g, x, 343, 2, 137, 'wd1');
        H.rect(g, 280, 268, 22, 60, 'gd1'); H.ell(g, 291, 268, 18, 8, 'gd2'); H.ell(g, 291, 300, 14, 18, 'cream'); H.ell(g, 291, 302, 8, 12, 'f4'); H.rect(g, 276, 324, 30, 8, 'gd1');
        for (let k = 0; k < 5; k++) H.rect(g, 420 + k * 26, 316 - (k & 1) * 4, 20, 14, ['rb2', 'em2', 'cr3', 'gd2', 'vi2'][k]);
        H.rect(g, 80, 312, 120, 18, 'cream'); H.rect(g, 84, 306, 112, 8, 'cream2');
      },
      // Grandpa's map, close: the five shafts down to the Mother Lode
      map() {
        H.rect(g, 0, 0, 640, 480, 'wd1');
        H.rect(g, 40, 24, 560, 432, 'cream2'); H.rect(g, 48, 30, 544, 420, 'cream');
        const r = A.rndOf(29);
        for (let k = 0; k < 400; k++) H.rect(g, 48 + r() * 544, 30 + r() * 420, 2, 1, 'cream2');
        // the line down: five shafts, their marks
        const pts = [[110, 70], [210, 120], [170, 190], [320, 230], [420, 210], [470, 290], [350, 330], [420, 380], [520, 400]];
        for (let k = 0; k < pts.length - 1; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1]; for (let q = 0; q < 12; q++) { if (q & 1) continue; const a = q / 12, b = (q + 1) / 12; H.line(g, [x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b], 'wd3', 3); } }
        const sym = [['cu2', 110, 70], ['cr3', 170, 190], ['f2', 420, 210], ['ic3', 350, 330], ['gd2', 520, 400]];
        for (const [c2, x, y] of sym) { H.ell(g, x, y, 13, 13, 'wd1'); H.ell(g, x, y, 10, 10, c2); }
        // the X
        H.line(g, [508, 388, 532, 412], 'rd1', 6); H.line(g, [532, 388, 508, 412], 'rd1', 6);
        H.star(g, 560, 360, 10, 'gd2');
        // the compass rose
        H.ell(g, 120, 380, 34, 34, 'wd3'); H.ell(g, 120, 380, 30, 30, 'cream'); H.star(g, 120, 380, 28, 'wd2', 4, 0.25); H.star(g, 120, 380, 16, 'rd1', 4, 0.3);
        // coffee ring, burn at the corner
        g.beginPath(); g.arc(470, 110, 34, 0, Math.PI * 2); g.strokeStyle = BP.cream2; g.lineWidth = 4; g.stroke();
        P2(g, [600, 380, 600, 456, 520, 456], 'wd2'); P2(g, [600, 404, 600, 456, 548, 456], 'wd0');
      },
      // the incline's top: a timber portal, the rails going down into the dark, the cart waiting
      portal() {
        grad(g, 0, 480, ['nt0', 'nt1', 'sk1', 'rk2']); starsOn(g, 80, 160, 41);
        ridge(g, 170, 60, 43, 'rk1', 12);
        H.rect(g, 0, 300, 640, 180, 'rk2'); for (let k = 0; k < 300; k++) { const r = A.rndOf(k + 300); H.rect(g, r() * 640, 300 + r() * 180, 3, 2, r() < 0.5 ? 'rk3' : 'rk1'); }
        portal(g, 320, 330, 200, 200);
        rails(g, 320, 480, 320, 290, 120);
        glow(g, 320, 260, 160, '255,170,80', 0.25);
        for (const x of [180, 460]) { H.line(g, [x, 340, x, 250], 'ink', 5); H.ell(g, x, 246, 8, 9, 'f4'); glow(g, x, 246, 50, '255,200,90', 0.5); }
      },
      // the Mother Lode: a cathedral of crystal and gold veins, light pouring from the walls
      lode() {
        grad(g, 0, 480, ['vi0', 'cr0', 'vi1', 'gd0']);
        const r = A.rndOf(61);
        // the lode itself: gold veins branching out from the heart of the wall, behind the crystals
        const vein = (x, y, a, n, wd) => {
          const pts = [x, y];
          for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * 22; y += Math.sin(a) * 22; pts.push(x, y); if (wd > 2 && r() < 0.22) vein(x, y, a + (r() < 0.5 ? -0.9 : 0.9), (n - i) >> 1, wd - 2); }
          H.line(g, pts, 'gd0', wd + 3); H.line(g, pts, 'gd2', wd); H.line(g, pts, 'gd4', Math.max(1, wd * 0.35));
        };
        for (let k = 0; k < 9; k++) vein(320 + (r() - 0.5) * 40, 230 + (r() - 0.5) * 30, k / 9 * Math.PI * 2 + r() * 0.3, 9 + ((r() * 6) | 0), 7);
        for (let k = 0; k < 26; k++) {
          const x = r() * 640, yb = 480 - r() * 120, h = 80 + r() * 240, w = 16 + r() * 34, c2 = ['cr2', 'vi2', 'cr3', 'gd2'][k & 3];
          P2(g, [x - w, yb, x - w * 0.3, yb - h, x + w * 0.2, yb - h - 20, x + w, yb], c2); P2(g, [x - w * 0.3, yb - h, x + w * 0.2, yb - h - 20, x + w * 0.2, yb], 'cr5');
        }
        for (let k = 0; k < 20; k++) { const x = r() * 640, h = 40 + r() * 120, w = 8 + r() * 20; P2(g, [x - w, 0, x + w, 0, x, h], ['vi2', 'cr2', 'gd1'][k % 3]); }
        glow(g, 320, 240, 340, '255,220,140', 0.45); glow(g, 320, 240, 140, '255,250,220', 0.5);
        for (let k = 0; k < 80; k++) H.star(g, r() * 640, r() * 480, 2 + r() * 3, 'white', 4, 0.3);
        H.rect(g, 0, 440, 640, 40, 'gd0'); rails(g, 320, 480, 320, 380, 90);
      },
      // out through the cliff: the cart flies into the dawn over the valley
      sunrise() {
        grad(g, 0, 480, ['sk1', 'sk2', 'sk3', 'sk4', 'sk5', 'sk6']);
        H.ell(g, 320, 330, 110, 110, 'sk6'); H.ell(g, 320, 330, 80, 80, 'white');
        for (let k = 0; k < 12; k++) { const a = Math.PI + k / 11 * Math.PI; P2(g, [320, 330, 320 + Math.cos(a - 0.05) * 700, 330 + Math.sin(a - 0.05) * 700, 320 + Math.cos(a + 0.05) * 700, 330 + Math.sin(a + 0.05) * 700], 'sk5'); }
        ridge(g, 340, 50, 71, 'ms2', 14); ridge(g, 380, 40, 72, 'ms1', 12); ridge(g, 420, 30, 73, 'ms0', 10);
        // the cliff face on the left with the tunnel mouth the cart came out of
        P2(g, [0, 0, 170, 0, 200, 120, 190, 260, 220, 480, 0, 480], 'ms1'); P2(g, [0, 0, 120, 0, 150, 200, 140, 480, 0, 480], 'ms0');
        H.ell(g, 170, 240, 34, 44, 'ink'); H.rect(g, 136, 236, 68, 50, 'ink');
        for (let k = 0; k < 12; k++) H.line(g, [190 + k * 3, 200 + k * 10, 230 + k * 4, 196 + k * 10], 'ms3', 2);
        // birds
        for (let k = 0; k < 5; k++) { const x = 420 + k * 34, y = 120 + (k & 1) * 20; H.curve(g, [x - 6, y, x - 2, y - 4, x, y], 'ink', 1.6); H.curve(g, [x, y, x + 2, y - 4, x + 6, y], 'ink', 1.6); }
      },
      // the desk at night: the lamp running low (the continue)
      desk() {
        grad(g, 0, 480, ['ink', 'ink2', 'wd0']);
        for (let x = 0; x < 640; x += 46) H.rect(g, x, 0, 2, 380, 'ink2');
        H.rect(g, 360, 40, 240, 230, 'wd1'); H.rect(g, 370, 50, 220, 210, 'nt1');
        H.rect(g, 0, 380, 640, 100, 'wd2'); H.rect(g, 0, 380, 640, 8, 'wd3'); H.rect(g, 0, 388, 640, 3, 'wd1');
      },
      // the shaft fallen in: rubble, a bent rail, the cart's lamp in the dust (the game over)
      rubble() {
        grad(g, 0, 480, ['ink', 'rk0', 'rk1', 'rk2']);
        const r = A.rndOf(81);
        for (let k = 0; k < 70; k++) { const x = r() * 640, y = 200 + r() * 300, rr = 10 + r() * 50; H.blob(g, x, y, rr, rr * 0.7, ['rk1', 'rk2', 'rk3'][k % 3], r, 9, 0.35); H.blob(g, x - rr * 0.2, y - rr * 0.2, rr * 0.5, rr * 0.3, 'rk4', r, 7, 0.3); }
        H.line(g, [80, 470, 260, 380, 300, 300], 'fe1', 8); H.line(g, [80, 468, 260, 378, 300, 298], 'fe3', 3);
        H.line(g, [200, 120, 320, 260], 'wd2', 18); H.line(g, [430, 90, 380, 280], 'wd1', 16);
        glow(g, 480, 400, 120, '255,190,90', 0.35);
        for (let k = 0; k < 200; k++) H.rect(g, r() * 640, r() * 480, 1, 1, 'rk4');
      },
    })[name]();
    return A.toCanvas(A.finish(c, ALL, BP.ink, 0, false), 640, 480);
  });
}
window.CartFaces = { nora, bolt, pico, badge, stamp, scene, PW, PH };
})();
