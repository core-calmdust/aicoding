/* BROOM EXPRESS — the faces and the painted scenes of the story, the continue, the game over and the ending
   (claude/bitbox-broom-spec.md §5). Same rules as art.js: drawn with canvas paths, snapped to the palette, a hard edge and
   a dark outline round each figure; made on first use and kept (nothing redrawn per frame).
     F.pechka(expr)  ペチカ facing us, from the waist: 'smile' 'shout' 'oh' 'sad' 'joy' 'badge'      (184×208)
     F.owl(expr)     ホーホー局長, the owl postmaster: 'calm' 'talk' 'stern' 'smile' 'shock'         (184×208)
     F.susu(expr)    スス, the cat, big: '' 'blink' 'cheer'                                          (72×64)
     F.scene(name)   a 640×480 painted background: 'post' 'counter' 'sky' 'dawn' 'desk' 'late' 'roofs'
     F.badge()       the star badge of a full courier (96×112)
     F.stamp(word, col)  a rubber stamp's print, a little worn (for LATE!, APPROVED, PAID …) */
(function () {
'use strict';
const A = window.BroomArt, { BP, H } = A, cv = BB.cv;
const ALL = Object.values(BP);
const bake = (w, h, fn, pal, ow) => { const c = cv(w, h), g = c.getContext('2d'); fn(g); return A.toCanvas(A.finish(c, pal || ALL, BP.ink, ow == null ? 1 : ow), w, h); };
const K = new Map();
const keep = (k, fn) => { let c = K.get(k); if (!c) { c = fn(); K.set(k, c); } return c; };
const P2 = (g, pts, c) => H.poly(g, pts, c);

/* ---------------- ペチカ ---------------- */
const PW = 184, PH = 208;
function pechka(expr) {
  return keep('p' + expr, () => bake(PW, PH, g => {
    const cx = 92, fy = 104;   // face centre
    // the braids behind the shoulders
    for (const sd of [-1, 1]) {
      const b = [cx + sd * 30, fy + 4, cx + sd * 44, fy + 40, cx + sd * 40, fy + 74, cx + sd * 46, fy + 96];
      H.curve(g, b, 'ink', 17); H.curve(g, b, 'hair1', 13);
      for (let i = 0; i < 5; i++) { const t = i / 5; H.ell(g, cx + sd * (36 + Math.sin(t * 3) * 6), fy + 14 + t * 78, 5.5, 3.2, 'hair2', sd * 0.5); }
      H.ell(g, cx + sd * 46, fy + 98, 8, 5, 'scf1', sd * 0.4); H.ell(g, cx + sd * 46, fy + 96, 5, 2.5, 'scf2', sd * 0.4);
    }
    // body: the purple coat, the capelet with its gold trim, white collar
    P2(g, [cx - 58, PH, cx - 50, 160, cx - 26, 144, cx + 26, 144, cx + 50, 160, cx + 58, PH], 'hat1');
    P2(g, [cx + 8, PH, cx + 26, 144, cx + 50, 160, cx + 58, PH], 'hat0');
    g.beginPath(); g.moveTo(cx - 30, 140); g.quadraticCurveTo(cx - 62, 156, cx - 60, 186); g.quadraticCurveTo(cx, 200, cx + 60, 186); g.quadraticCurveTo(cx + 62, 156, cx + 30, 140); g.closePath(); H.fill(g, 'hat2');
    g.beginPath(); g.moveTo(cx + 4, 140); g.quadraticCurveTo(cx + 40, 146, cx + 60, 186); g.quadraticCurveTo(cx + 30, 196, cx + 4, 196); g.closePath(); H.fill(g, 'hat1');
    H.curve(g, [cx - 60, 186, cx, 200, cx + 60, 186], 'gd2', 3); H.curve(g, [cx - 60, 187, cx, 201, cx + 60, 187], 'gd1', 1);
    H.ell(g, cx, 196, 5, 5, 'gd2'); H.ell(g, cx - 1, 195, 2, 2, 'gd3');
    // the scarf wound twice, the knot and a tail over the shoulder
    H.ell(g, cx, 140, 30, 10, 'scf1'); H.ell(g, cx + 4, 143, 24, 7, 'scf0'); H.ell(g, cx - 6, 136, 20, 4, 'scf2');
    P2(g, [cx + 14, 142, cx + 34, 150, cx + 40, 178, cx + 28, 180, cx + 22, 152], 'scf1'); P2(g, [cx + 30, 160, cx + 40, 178, cx + 28, 180], 'scf0');
    for (let k = 0; k < 4; k++) H.rect(g, cx + 26 + k * 3, 177, 1.5, 5, 'scf2');
    // neck and face
    H.rect(g, cx - 9, 124, 18, 14, 'skin0');
    H.ell(g, cx, fy, 36, 36, 'skin1');
    g.beginPath(); g.ellipse(cx, fy, 36, 36, 0, -0.2, Math.PI * 0.55); g.lineTo(cx + 6, fy + 10); g.closePath(); H.fill(g, 'skin0');
    H.ell(g, cx - 4, fy + 2, 33, 33, 'skin1');
    // ears
    for (const sd of [-1, 1]) { H.ell(g, cx + sd * 35, fy + 4, 6, 8, 'skin1'); H.ell(g, cx + sd * 35, fy + 5, 3, 5, 'skin0'); }
    // cheeks and a few freckles
    for (const sd of [-1, 1]) { H.ell(g, cx + sd * 20, fy + 14, 7, 4, 'pk2'); for (let k = 0; k < 3; k++) H.rect(g, cx + sd * (16 + k * 4), fy + 10 + (k & 1) * 2, 1.4, 1.4, 'wm3'); }
    // eyes
    const eyeY = fy + 2;
    for (const sd of [-1, 1]) {
      const ex = cx + sd * 15;
      if (expr === 'joy' || expr === 'badge') { H.curve(g, [ex - 9, eyeY + 2, ex, eyeY - 6, ex + 9, eyeY + 2], 'ink', 3.4); continue; }
      const open = expr === 'oh' ? 1.18 : expr === 'shout' ? 0.9 : 1;
      H.ell(g, ex, eyeY, 9.5, 12 * open, 'ink');
      H.ell(g, ex, eyeY + 1, 8, 10.5 * open, 'white');
      H.ell(g, ex + sd * 0.5, eyeY + 2, 6.6, 9 * open, 'hat2');
      H.ell(g, ex + sd * 0.5, eyeY + 5, 5.4, 5.4 * open, 'hat3');
      H.ell(g, ex + sd * 0.5, eyeY + 2, 3.2, 5 * open, 'ink');
      H.ell(g, ex - 3, eyeY - 3, 2.6, 3.2, 'white'); H.rect(g, ex + 2.5, eyeY + 5, 2, 2, 'white');
      // lashes: a heavy top line flicking out
      H.curve(g, [ex - 10, eyeY - 4 * open, ex, eyeY - 12.5 * open, ex + 10, eyeY - 4 * open], 'ink', 3);
      H.line(g, [ex + sd * 9, eyeY - 6 * open, ex + sd * 13, eyeY - 9 * open], 'ink', 2);
      if (expr === 'sad') { H.ell(g, ex + sd * 2, eyeY + 13, 2.4, 3.6, 'mg2'); H.ell(g, ex + sd * 2, eyeY + 12, 1.2, 1.4, 'mg3'); }
    }
    // brows
    for (const sd of [-1, 1]) {
      const bx = cx + sd * 15, by = eyeY - 17;
      if (expr === 'shout') H.line(g, [bx - sd * 7, by + 4, bx + sd * 7, by - 1], 'hair0', 3);
      else if (expr === 'sad') H.line(g, [bx - sd * 7, by - 3, bx + sd * 7, by + 2], 'hair0', 3);
      else if (expr === 'oh') H.curve(g, [bx - 7, by - 2, bx, by - 6, bx + 7, by - 2], 'hair0', 2.6);
      else H.curve(g, [bx - 7, by + 1, bx, by - 3, bx + 7, by + 1], 'hair0', 2.6);
    }
    // mouth
    const my = fy + 22;
    if (expr === 'shout' || expr === 'joy' || expr === 'badge') { g.beginPath(); g.moveTo(cx - 10, my - 2); g.quadraticCurveTo(cx, my + 14, cx + 10, my - 2); g.closePath(); H.fill(g, 'ink'); g.beginPath(); g.moveTo(cx - 6, my + 4); g.quadraticCurveTo(cx, my + 11, cx + 6, my + 4); g.closePath(); H.fill(g, 'red2'); H.rect(g, cx - 7, my - 2, 14, 2, 'white'); }
    else if (expr === 'oh') { H.ell(g, cx, my + 2, 4.5, 5.5, 'ink'); H.ell(g, cx, my + 4, 2.6, 2.4, 'red2'); }
    else if (expr === 'sad') H.curve(g, [cx - 7, my + 3, cx - 3, my, cx + 3, my + 1, cx + 7, my - 1], 'ink', 2);
    else { H.curve(g, [cx - 8, my, cx, my + 6, cx + 8, my], 'ink', 2.2); H.rect(g, cx + 6, my - 2, 2, 2, 'ink'); }
    H.ell(g, cx + 1, fy + 15, 1.4, 1, 'skin0');   // nose
    // the bangs under the brim: orange, a few locks
    g.beginPath(); g.moveTo(cx - 38, fy - 8); g.quadraticCurveTo(cx - 36, fy - 40, cx, fy - 42); g.quadraticCurveTo(cx + 36, fy - 40, cx + 38, fy - 8);
    g.lineTo(cx + 30, fy - 16); g.lineTo(cx + 22, fy - 6); g.lineTo(cx + 12, fy - 20); g.lineTo(cx + 2, fy - 10); g.lineTo(cx - 8, fy - 22); g.lineTo(cx - 18, fy - 8); g.lineTo(cx - 28, fy - 18); g.closePath(); H.fill(g, 'hair1');
    H.curve(g, [cx - 26, fy - 30, cx - 14, fy - 34, cx - 4, fy - 26], 'hair2', 3); H.curve(g, [cx + 10, fy - 32, cx + 20, fy - 34, cx + 28, fy - 26], 'hair2', 2.4);
    for (const sd of [-1, 1]) P2(g, [cx + sd * 38, fy - 8, cx + sd * 40, fy + 20, cx + sd * 32, fy + 10, cx + sd * 32, fy - 10], 'hair1');
    // the hat: wide brim, crooked crown bending to the right, red band, star buckle, the charm
    g.beginPath(); g.moveTo(cx - 34, fy - 38); g.quadraticCurveTo(cx - 20, fy - 80, cx + 8, fy - 92); g.quadraticCurveTo(cx + 40, fy - 104, cx + 66, fy - 96); g.quadraticCurveTo(cx + 40, fy - 88, cx + 28, fy - 70); g.lineTo(cx + 34, fy - 38); g.closePath(); H.fill(g, 'hat1');
    g.beginPath(); g.moveTo(cx + 6, fy - 40); g.quadraticCurveTo(cx + 16, fy - 70, cx + 34, fy - 84); g.quadraticCurveTo(cx + 50, fy - 94, cx + 66, fy - 96); g.quadraticCurveTo(cx + 40, fy - 88, cx + 28, fy - 70); g.lineTo(cx + 34, fy - 38); g.closePath(); H.fill(g, 'hat0');
    H.curve(g, [cx - 22, fy - 50, cx - 10, fy - 78, cx + 12, fy - 90], 'hat2', 3);
    P2(g, [cx - 35, fy - 52, cx + 35, fy - 52, cx + 34, fy - 40, cx - 34, fy - 40], 'red'); P2(g, [cx - 35, fy - 52, cx + 35, fy - 52, cx + 35, fy - 49, cx - 35, fy - 49], 'red2');
    H.star(g, cx - 12, fy - 46, 8, 'gd1'); H.star(g, cx - 12, fy - 46, 6, 'gd2'); H.ell(g, cx - 14, fy - 48, 1.2, 1.2, 'gd3');
    g.beginPath(); g.ellipse(cx, fy - 38, 84, 13, -0.06, 0, Math.PI * 2); H.fill(g, 'hat1');
    g.beginPath(); g.ellipse(cx, fy - 40, 82, 10, -0.06, Math.PI, Math.PI * 2); H.fill(g, 'hat2');
    g.beginPath(); g.ellipse(cx, fy - 35, 70, 7, -0.06, 0, Math.PI); H.fill(g, 'hat0');
    H.line(g, [cx + 66, fy - 96, cx + 70, fy - 84], 'gd1', 1.2); H.star(g, cx + 71, fy - 80, 5, 'gd2'); H.ell(g, cx + 70, fy - 81, 1, 1, 'gd3');
    if (expr === 'badge') {   // the star badge pinned on the capelet, shining
      H.star(g, cx - 30, 168, 11, 'gd1'); H.star(g, cx - 30, 168, 8.5, 'gd2'); H.star(g, cx - 31, 167, 4, 'gd3');
      H.poly(g, [cx - 36, 176, cx - 32, 176, cx - 34, 190, cx - 38, 188], 'red'); H.poly(g, [cx - 28, 176, cx - 24, 176, cx - 22, 188, cx - 26, 190], 'red');
    }
  }));
}

/* ---------------- ホーホー局長 ---------------- */
function owl(expr) {
  return keep('o' + expr, () => bake(PW, PH, g => {
    const cx = 92, fy = 100;
    // the round body in the postmaster's navy coat, gold buttons, a satchel strap
    g.beginPath(); g.moveTo(cx - 70, PH); g.quadraticCurveTo(cx - 80, 120, cx - 40, 112); g.lineTo(cx + 40, 112); g.quadraticCurveTo(cx + 80, 120, cx + 70, PH); g.closePath(); H.fill(g, 'sky2');
    g.beginPath(); g.moveTo(cx + 10, PH); g.lineTo(cx + 40, 112); g.quadraticCurveTo(cx + 80, 120, cx + 70, PH); g.closePath(); H.fill(g, 'sky1');
    P2(g, [cx - 30, 130, cx, 176, cx + 30, 130, cx + 18, 124, cx, 150, cx - 18, 124], 'cream');
    // the chest feathers, scalloped
    g.save(); g.beginPath(); g.moveTo(cx - 18, 124); g.lineTo(cx, 150); g.lineTo(cx + 18, 124); g.closePath(); g.clip();
    for (let y = 118; y < 152; y += 6) for (let x = cx - 20 + ((y / 6) & 1) * 3; x < cx + 22; x += 6) { g.beginPath(); g.arc(x, y, 3, 0, Math.PI); g.strokeStyle = BP.cream2; g.lineWidth = 1.2; g.stroke(); }
    g.restore();
    for (let k = 0; k < 3; k++) { H.ell(g, cx - 2, 162 + k * 14, 4, 4, 'gd1'); H.ell(g, cx - 3, 161 + k * 14, 2.4, 2.4, 'gd2'); }
    H.line(g, [cx - 58, 130, cx + 40, PH], 'wd1', 7); H.line(g, [cx - 58, 130, cx + 40, PH], 'wd3', 3);
    // wings folded at the sides
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx + sd * 48, 120); g.quadraticCurveTo(cx + sd * 76, 150, cx + sd * 64, PH); g.lineTo(cx + sd * 50, PH); g.quadraticCurveTo(cx + sd * 54, 150, cx + sd * 42, 124); g.closePath(); H.fill(g, 'wd2'); for (let k = 0; k < 4; k++) H.line(g, [cx + sd * (54 + k * 3), 140 + k * 14, cx + sd * (62 + k * 2), 150 + k * 14], 'wd1', 1.4); }
    // the head: a big round of brown feathers
    H.ell(g, cx, fy, 58, 50, 'wd2');
    g.beginPath(); g.ellipse(cx, fy, 58, 50, 0, -0.3, Math.PI * 0.4); g.lineTo(cx, fy); g.closePath(); H.fill(g, 'wd1');
    H.ell(g, cx - 6, fy - 6, 50, 42, 'wd2');
    for (let k = 0; k < 14; k++) { const a = Math.PI * (1.1 + k * 0.06); H.line(g, [cx + Math.cos(a) * 46, fy + Math.sin(a) * 40, cx + Math.cos(a) * 54, fy + Math.sin(a) * 46], 'wd3', 1.4); }
    // ear tufts
    for (const sd of [-1, 1]) { P2(g, [cx + sd * 30, fy - 40, cx + sd * 52, fy - 70, cx + sd * 50, fy - 34], 'wd2'); P2(g, [cx + sd * 36, fy - 40, cx + sd * 50, fy - 62, cx + sd * 48, fy - 38], 'wd3'); }
    // the facial disc, heart-shaped, pale
    g.beginPath(); g.moveTo(cx, fy - 22); g.bezierCurveTo(cx - 20, fy - 44, cx - 56, fy - 26, cx - 46, fy + 6); g.bezierCurveTo(cx - 40, fy + 30, cx - 12, fy + 40, cx, fy + 42);
    g.bezierCurveTo(cx + 12, fy + 40, cx + 40, fy + 30, cx + 46, fy + 6); g.bezierCurveTo(cx + 56, fy - 26, cx + 20, fy - 44, cx, fy - 22); g.closePath(); H.fill(g, 'cream2');
    g.beginPath(); g.moveTo(cx, fy - 16); g.bezierCurveTo(cx - 18, fy - 36, cx - 48, fy - 20, cx - 40, fy + 6); g.bezierCurveTo(cx - 34, fy + 26, cx - 10, fy + 34, cx, fy + 36);
    g.bezierCurveTo(cx + 10, fy + 34, cx + 34, fy + 26, cx + 40, fy + 6); g.bezierCurveTo(cx + 48, fy - 20, cx + 18, fy - 36, cx, fy - 16); g.closePath(); H.fill(g, 'cream');
    // eyes behind round spectacles
    for (const sd of [-1, 1]) {
      const ex = cx + sd * 21, ey = fy + 2;
      if (expr === 'smile') { H.ell(g, ex, ey, 14, 14, 'cream2'); H.curve(g, [ex - 9, ey + 3, ex, ey - 5, ex + 9, ey + 3], 'ink', 3); }
      else {
        const r = expr === 'shock' ? 13 : 12;
        H.ell(g, ex, ey, r + 1, r + 1, 'ink'); H.ell(g, ex, ey, r, r, 'gd2'); H.ell(g, ex, ey + 3, r - 3, r - 4, 'gd1');
        const pr = expr === 'shock' ? 3.6 : 6.4; H.ell(g, ex, ey, pr, pr, 'ink'); H.ell(g, ex - 3, ey - 4, 2.4, 2.4, 'white'); H.rect(g, ex + 3, ey + 3, 1.6, 1.6, 'white');
        if (expr === 'stern') P2(g, [ex - 15, ey - 16, ex + 15, ey - 16, ex + 15, ey - 4 - (sd < 0 ? 6 : 0), ex - 15, ey - 4 - (sd > 0 ? 6 : 0)], 'cream2');   // heavy lids
      }
      // the spectacles' gold rims and the bridge
      g.beginPath(); g.arc(ex, ey, 16, 0, Math.PI * 2); g.strokeStyle = BP.ink; g.lineWidth = 4; g.stroke(); g.strokeStyle = BP.gd2; g.lineWidth = 2; g.stroke();
      g.globalAlpha = 0.9; H.line(g, [ex - 9, ey - 10, ex - 4, ey - 13], 'white', 1.4); g.globalAlpha = 1;
    }
    H.line(g, [cx - 6, fy - 2, cx + 6, fy - 2], 'gd1', 2.4);
    // feather brows over the rims
    for (const sd of [-1, 1]) {
      const bx = cx + sd * 21, by = fy - 18;
      if (expr === 'stern') H.line(g, [bx - sd * 14, by + 6, bx + sd * 14, by - 4], 'wd1', 5);
      else if (expr === 'shock') H.curve(g, [bx - 14, by - 4, bx, by - 12, bx + 14, by - 4], 'wd1', 4);
      else H.curve(g, [bx - 14, by, bx, by - 6, bx + 14, by], 'wd1', 4);
    }
    // the beak (open while it talks)
    if (expr === 'talk' || expr === 'shock') { P2(g, [cx - 6, fy + 14, cx + 6, fy + 14, cx, fy + 24], 'gd1'); P2(g, [cx - 5, fy + 26, cx + 5, fy + 26, cx, fy + 32], 'gd1'); H.ell(g, cx, fy + 25, 4, 2, 'tl1'); }
    else { P2(g, [cx - 7, fy + 13, cx + 7, fy + 13, cx, fy + 28], 'gd1'); P2(g, [cx - 7, fy + 13, cx, fy + 13, cx, fy + 28], 'gd2'); }
    // a white moustache of feathers under the beak
    for (const sd of [-1, 1]) g.beginPath(), g.ellipse(cx + sd * 9, fy + 30, 9, 4, sd * 0.3, 0, Math.PI * 2), H.fill(g, 'white');
    // the postmaster's cap: navy, a black visor, the gold crescent badge
    P2(g, [cx - 40, fy - 38, cx - 34, fy - 66, cx + 34, fy - 66, cx + 40, fy - 38], 'sky2');
    P2(g, [cx + 10, fy - 38, cx + 14, fy - 66, cx + 34, fy - 66, cx + 40, fy - 38], 'sky1');
    g.beginPath(); g.ellipse(cx, fy - 66, 36, 8, 0, 0, Math.PI * 2); H.fill(g, 'sky3');
    P2(g, [cx - 42, fy - 46, cx + 42, fy - 46, cx + 42, fy - 38, cx - 42, fy - 38], 'red');
    g.beginPath(); g.ellipse(cx, fy - 36, 46, 7, 0, 0, Math.PI); H.fill(g, 'ink2');
    H.ell(g, cx, fy - 56, 9, 9, 'gd1'); H.ell(g, cx, fy - 56, 7.4, 7.4, 'gd2'); H.ell(g, cx + 3, fy - 58, 6, 6, 'sky2');
    H.star(g, cx - 3, fy - 54, 2.4, 'gd3');
  }));
}

/* ---------------- スス ---------------- */
function susu(expr) {
  return keep('s' + expr, () => {
    const c = cv(72, 64), g = c.getContext('2d'); g.scale(2.2, 2.2);
    A.drawCat(g, 16, 18, { blink: expr === 'blink', pose: expr === 'cheer' ? 'cheer' : '' });
    return A.toCanvas(A.finish(c, ALL, BP.ink, 1), 72, 64);
  });
}

/* ---------------- the star badge ---------------- */
function badge() {
  return keep('badge', () => bake(96, 112, g => {
    // ribbon tails
    P2(g, [30, 60, 44, 60, 38, 108, 24, 100], 'red'); P2(g, [52, 60, 66, 60, 72, 100, 58, 108], 'red');
    P2(g, [30, 60, 36, 60, 30, 104, 24, 100], 'tl1'); P2(g, [60, 60, 66, 60, 72, 100, 66, 104], 'tl1');
    // the star: gold, bevelled, a crescent moon in it
    H.star(g, 48, 48, 44, 'ink', 5, 0.5); H.star(g, 48, 48, 41, 'gd1', 5, 0.5); H.star(g, 47, 46, 36, 'gd2', 5, 0.5); H.star(g, 45, 43, 20, 'gd3', 5, 0.5);
    H.ell(g, 48, 50, 15, 15, 'gd1'); H.ell(g, 48, 50, 12, 12, 'sky2'); H.ell(g, 53, 46, 10, 10, 'gd1'); H.ell(g, 53, 46, 8.5, 8.5, 'sky2');
    g.save(); g.beginPath(); g.arc(48, 50, 12, 0, Math.PI * 2); g.clip(); H.ell(g, 44, 52, 9, 9, 'moon'); H.ell(g, 51, 48, 9, 9, 'sky2'); g.restore();
    H.star(g, 56, 56, 2.4, 'star');
  }));
}

/* ---------------- a rubber stamp's print ---------------- */
function stamp(word, col, w, h) {
  return keep('st' + word + col + w + h, () => {
    const c = cv(w, h), g = c.getContext('2d'), r = A.rndOf(word.length * 77 + w);
    g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.roundRect ? g.roundRect(4, 4, w - 8, h - 8, 10) : g.rect(4, 4, w - 8, h - 8); g.stroke();
    g.lineWidth = 1.6; g.beginPath(); g.roundRect ? g.roundRect(10, 10, w - 20, h - 20, 6) : g.rect(10, 10, w - 20, h - 20); g.stroke();
    const sc = Math.max(2, Math.round((h - 26) / 10)), o = BB.D.use(g);
    try { BBCard.big(word, w / 2, h / 2 - 3.5 * sc, { s: sc, fill: [col], a: 'c' }); } finally { BB.D.use(o); }
    // worn ink: knock out a scatter of dots
    const im = g.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0; if (d[i * 4 + 3] && r() < 0.13 + 0.12 * Math.sin(x * 0.07 + y * 0.05) ** 2) d[i * 4 + 3] = 0; }
    g.putImageData(im, 0, 0);
    return c;
  });
}

/* ---------------- painted backgrounds ---------------- */
function grad(g, y0, y1, cols) { const q = g.createLinearGradient(0, y0, 0, y1); cols.forEach((c, i) => q.addColorStop(i / (cols.length - 1), BP[c] || c)); g.fillStyle = q; g.fillRect(0, y0, 640, y1 - y0); }
function starsOn(g, n, y1, seed) { const r = A.rndOf(seed); for (let i = 0; i < n; i++) { const x = r() * 640, y = r() * y1, b = r(); H.rect(g, x | 0, y | 0, b > 0.9 ? 2 : 1, b > 0.9 ? 2 : 1, b > 0.6 ? 'star' : 'star2'); } }
function moon(g, x, y, r) { H.ell(g, x, y, r + 10, r + 10, 'sky3'); H.ell(g, x, y, r + 4, r + 4, 'sky4'); H.ell(g, x, y, r, r, 'moon'); H.ell(g, x + r * 0.25, y + r * 0.2, r * 0.8, r * 0.75, 'moon2'); H.ell(g, x - r * 0.3, y - r * 0.2, r * 0.18, r * 0.16, 'moon3'); H.ell(g, x + r * 0.3, y + r * 0.35, r * 0.12, r * 0.1, 'moon3'); }
// a row of rooftops: gables, chimneys and lit windows, from the left to the right
function roofs(g, yb, hgt, seed, dark, lit) {
  const r = A.rndOf(seed); let x = -10;
  while (x < 650) {
    const w = 40 + r() * 50, h = hgt * (0.6 + r() * 0.5), top = yb - h, ty = r() < 0.6;
    H.rect(g, x, top, w, yb - top + 200, dark[0]);
    if (ty) P2(g, [x - 4, top + 2, x + w / 2, top - w * 0.45, x + w + 4, top + 2], dark[1]); else H.rect(g, x - 3, top - 6, w + 6, 8, dark[1]);
    if (r() < 0.5) { H.rect(g, x + w * 0.7, top - w * 0.4, 8, w * 0.3, dark[1]); }
    for (let wy = top + 12; wy < yb - 6; wy += 18) for (let wx = x + 8; wx < x + w - 10; wx += 16) if (r() < lit) { H.rect(g, wx, wy, 8, 10, r() < 0.5 ? 'win2' : 'win1'); H.rect(g, wx, wy, 8, 3, 'win3'); }
    x += w + 2;
  }
}
function scene(name) {
  return keep('sc' + name, () => {
    const c = cv(640, 480), g = c.getContext('2d');
    ({
      // the Moonlight Post on its hill of steps, parcels piled at the door, the lanterns strung for tomorrow
      post() {
        grad(g, 0, 480, ['sky0', 'sky1', 'sky2', 'sky3', 'glow1']); starsOn(g, 160, 300, 11); moon(g, 130, 96, 46);
        roofs(g, 400, 90, 3, ['st0', 'st1'], 0.25);
        // the post office: a crooked tall house with a clock tower
        H.rect(g, 300, 150, 230, 290, 'st2'); H.rect(g, 300, 150, 18, 290, 'st3'); H.rect(g, 500, 150, 30, 290, 'st1');
        P2(g, [286, 156, 415, 70, 544, 156], 'rf2'); P2(g, [415, 70, 544, 156, 500, 156], 'rf1'); P2(g, [286, 156, 415, 70, 420, 80, 300, 156], 'rf3');
        H.rect(g, 388, 20, 54, 110, 'st2'); H.rect(g, 388, 20, 8, 110, 'st3'); P2(g, [380, 24, 415, -14, 450, 24], 'rf2');
        H.ell(g, 415, 62, 20, 20, 'ink'); H.ell(g, 415, 62, 17, 17, 'cream'); H.line(g, [415, 62, 415, 50], 'ink', 2.4); H.line(g, [415, 62, 424, 64], 'ink', 2);
        // the sign: a crescent and an envelope, in gold
        H.rect(g, 340, 166, 150, 34, 'wd1'); H.rect(g, 344, 170, 142, 26, 'wd2'); H.ell(g, 362, 183, 9, 9, 'gd2'); H.ell(g, 366, 180, 8, 8, 'wd2');
        H.rect(g, 380, 176, 22, 15, 'cream'); P2(g, [380, 176, 391, 185, 402, 176], 'cream2');
        for (let k = 0; k < 5; k++) H.rect(g, 410 + k * 14, 180, 9, 6, 'gd2');
        // windows aglow and a busy shadow or two
        for (const [x, y] of [[320, 220], [460, 220], [320, 300], [460, 300]]) { H.rect(g, x, y, 34, 46, 'ink'); H.rect(g, x + 3, y + 3, 28, 40, 'win2'); H.rect(g, x + 3, y + 3, 28, 12, 'win3'); H.rect(g, x + 16, y + 3, 2, 40, 'wd1'); H.rect(g, x + 3, y + 22, 28, 2, 'wd1'); }
        H.ell(g, 476, 322, 7, 9, 'wd1'); H.ell(g, 476, 310, 6, 6, 'wd1');
        // the door, open, light spilling down the steps
        H.rect(g, 388, 300, 54, 120, 'ink'); H.rect(g, 392, 304, 46, 116, 'win3'); P2(g, [392, 420, 438, 420, 470, 470, 360, 470], 'win1');
        for (let k = 0; k < 4; k++) H.rect(g, 360 - k * 10, 420 + k * 14, 110 + k * 20, 14, k & 1 ? 'st2' : 'st3');
        // the mountain of parcels by the door
        const r = A.rndOf(5);
        for (let k = 0; k < 40; k++) { const x = 200 + r() * 170 - (k > 30 ? 30 : 0), y = 470 - r() * r() * 170, w = 18 + r() * 22, h = 14 + r() * 14; H.rect(g, x - 1, y - 1, w + 2, h + 2, 'ink'); H.rect(g, x, y, w, h, r() < 0.5 ? 'cream' : 'cream2'); H.rect(g, x + w / 2 - 1, y, 3, h, 'red'); H.rect(g, x, y + h / 2 - 1, w, 2, r() < 0.5 ? 'red' : 'tl2'); }
        // the lanterns strung across for tomorrow
        H.curve(g, [0, 120, 160, 160, 300, 140], 'ink', 1.4); H.curve(g, [530, 140, 600, 170, 640, 150], 'ink', 1.4);
        for (let k = 0; k < 8; k++) { const x = 20 + k * 36, y = 130 + Math.sin(k / 7 * Math.PI) * 26; H.ell(g, x, y, 7, 9, 'ink'); H.ell(g, x, y, 5.6, 7.6, k & 1 ? 'red2' : 'lamp2'); H.ell(g, x - 1, y - 2, 2.4, 3, 'lamp'); }
      },
      // the counter inside: pigeonholes to the ceiling, parcels everywhere, the lamp
      counter() {
        grad(g, 0, 480, ['wd0', 'wd1', 'wd1', 'wm0']);
        for (let y = 20; y < 300; y += 38) for (let x = 10; x < 640; x += 52) { H.rect(g, x, y, 48, 34, 'wd2'); H.rect(g, x + 3, y + 3, 42, 28, 'ink2'); const r = (x * 7 + y * 3) % 5; if (r < 3) { H.rect(g, x + 6, y + 12 + r * 2, 30, 16 - r * 2, r ? 'cream' : 'cream2'); H.rect(g, x + 6, y + 12 + r * 2, 30, 3, 'white'); } if (r === 1) H.ell(g, x + 30, y + 20, 3, 3, 'red'); }
        // the lamp's pool of light
        const q = g.createRadialGradient(320, 220, 10, 320, 220, 300); q.addColorStop(0, 'rgba(255,215,107,0.55)'); q.addColorStop(1, 'rgba(255,215,107,0)'); g.fillStyle = q; g.fillRect(0, 0, 640, 480);
        // the counter top
        H.rect(g, 0, 330, 640, 150, 'wd2'); H.rect(g, 0, 330, 640, 12, 'wd4'); H.rect(g, 0, 342, 640, 4, 'wd1');
        for (let x = 0; x < 640; x += 80) H.rect(g, x, 346, 3, 134, 'wd1');
        // parcels on it, a scale, an ink pad and the stamp
        const r = A.rndOf(9);
        for (let k = 0; k < 16; k++) { const x = r() < 0.5 ? r() * 170 : 470 + r() * 160, y = 330 - (k % 4) * 22 - 20, w = 30 + r() * 30, h = 20; H.rect(g, x - 1, y - 1, w + 2, h + 2, 'ink'); H.rect(g, x, y, w, h, r() < 0.5 ? 'cream' : 'cream2'); H.rect(g, x + w / 2 - 1, y, 3, h, 'red'); }
        H.rect(g, 200, 306, 50, 24, 'gd1'); H.rect(g, 196, 300, 58, 8, 'gd2'); H.ell(g, 225, 296, 22, 5, 'gd2');
        H.rect(g, 420, 316, 40, 14, 'ink'); H.rect(g, 422, 318, 36, 8, 'red'); H.rect(g, 440, 286, 8, 26, 'wd3'); H.ell(g, 444, 284, 8, 6, 'wd2');
        H.ell(g, 320, 60, 30, 10, 'gd1'); H.rect(g, 318, 0, 4, 52, 'ink'); H.ell(g, 320, 70, 16, 10, 'lamp');
      },
      // over the rooftops toward the moon: the take-off
      sky() {
        grad(g, 0, 480, ['sky0', 'sky1', 'sky2', 'sky4', 'glow1', 'glow2']); starsOn(g, 220, 360, 21); moon(g, 420, 150, 86);
        roofs(g, 430, 70, 8, ['ink', 'ink2'], 0.3); roofs(g, 470, 40, 9, ['ink', 'ink'], 0.12);
      },
      // the dawn: the sky pales behind the castle, the lanterns rising
      dawn() {
        grad(g, 0, 480, ['sky2', 'sky4', 'glow1', 'glow2', 'glow3', 'win3']); starsOn(g, 40, 120, 31);
        H.ell(g, 320, 470, 130, 40, 'win3'); H.ell(g, 320, 480, 70, 30, 'win4');
        // the castle on the hill and the town below it
        P2(g, [0, 420, 140, 370, 320, 360, 520, 372, 640, 410, 640, 480, 0, 480], 'rf1');
        for (const [x, w, h] of [[250, 40, 110], [300, 50, 150], [360, 40, 100], [210, 30, 70], [410, 30, 80]]) { H.rect(g, x, 370 - h, w, h, 'rf0'); P2(g, [x - 6, 372 - h, x + w / 2, 340 - h - w * 0.4, x + w + 6, 372 - h], 'ink3'); }
        roofs(g, 440, 50, 41, ['ink2', 'ink3'], 0.35); roofs(g, 480, 30, 42, ['ink', 'ink2'], 0.2);
      },
      // a dark office at dawn: the clock on the wall, the window behind going pale (the continue)
      desk() {
        grad(g, 0, 480, ['ink', 'ink2', 'wd0']);
        H.rect(g, 360, 40, 240, 230, 'wd1'); H.rect(g, 370, 50, 220, 210, 'sky1');
        H.rect(g, 0, 380, 640, 100, 'wd2'); H.rect(g, 0, 380, 640, 8, 'wd3'); H.rect(g, 0, 388, 640, 3, 'wd1');
      },
      // the rooftops under a red-stamped dawn (the game over)
      late() {
        grad(g, 0, 480, ['glow1', 'glow2', 'glow3', 'win2', 'win3']); H.ell(g, 320, 480, 200, 90, 'win4');
        roofs(g, 400, 80, 61, ['ink2', 'ink3'], 0); roofs(g, 470, 50, 62, ['ink', 'ink2'], 0);
      },
      roofs() { grad(g, 0, 480, ['sky0', 'sky1', 'sky2', 'sky3']); starsOn(g, 200, 400, 71); roofs(g, 470, 60, 72, ['ink', 'ink2'], 0.25); },
    })[name]();
    // snap to the palette (no outline: it is a whole picture)
    return A.toCanvas(A.finish(c, ALL, BP.ink, 0), 640, 480);
  });
}

// the roofs seen through the office window (over a sky the continue paints itself)
function winRoofs() {
  return keep('winroofs', () => { const c = cv(220, 210), g = c.getContext('2d'); g.translate(-370, -50); roofs(g, 260, 40, 51, ['ink', 'ink2'], 0.06); return A.toCanvas(A.finish(c, ALL, BP.ink, 0), 220, 210); });
}
window.BroomFaces = { winRoofs, pechka, owl, susu, badge, stamp, scene, moon, PW, PH };
})();
