/* PANCAKE TOWER — the cast (claude/bitbox-pancake-spec.md §2), drawn with canvas paths in their own units and baked at
   any size (the play screen scales them with the camera; the story, the cast roll and the select draw them big).
   - Pom (front, for the screens): the roller-skating waitress of Café Fluffy — a pink bob, a white frilled headband
     with a strawberry clip, a mint dress, a white apron with a pancake stitched on it, red skates;
   - Bruno: the café's bear chef — a tall white toque, a red neckerchief, a big mustache, a long spatula;
   - Coco: the squirrel kitchen-hand — a yellow bandana, a striped apron, tosses the toppings;
   - Baron Burnt: the rival — a soot-black chef's coat with purple trim, a crooked black toque trailing smoke, a curled
     mustache and a monocle; he throws burnt pancakes and junk;
   - King Syrup XIII: the judge — round, a crown like a stack of pancakes with a pat of butter, a syrup-brown robe;
   - the customers: cat, rabbit, dog, frog, sheep, owl, at a little round café table.
   window.PancakeChars: each picture by name and pose, kept once baked (pic(name, pose, scale)). */
(function () {
'use strict';
const A = window.PancakeArt, { PP, H } = A;

/* ---------------- Pom, front (canonical box 120 × 170, feet at 60,166) ---------------- */
function pomFront(g, o) {
  const pose = o.pose || '', blink = o.blink, sm = pose === 'cry' ? 'sad' : pose === 'oops' ? 'o' : 'smile';
  g.translate(60, 166);
  // skates
  for (const sd of [-1, 1]) {
    const fx = sd * 12;
    H.line(g, [sd * 9, -60, fx, -18], 'sk2', 9); H.line(g, [fx, -34, fx, -14], 'wh2', 9); H.rect(g, fx - 5, -36, 10, 3, 'rd2');
    H.rr(g, fx - 9, -16, 18, 11, 4, 'rd2'); H.rr(g, fx - 9, -16, 9, 8, 3, 'rd3'); H.rect(g, fx - 3, -15, 6, 7, 'wh2');
    H.rect(g, fx - 10, -6, 20, 3, 'mt3');
    for (const wx of [-6, 6]) { H.ell(g, fx + wx, -1, 3.6, 3.6, 'yl2'); H.ell(g, fx + wx, -1, 1.4, 1.4, 'yl1'); }
  }
  // dress: the skirt bell
  g.beginPath(); g.moveTo(-14, -104); g.quadraticCurveTo(-30, -82, -33, -62); g.quadraticCurveTo(0, -54, 33, -62); g.quadraticCurveTo(30, -82, 14, -104); g.closePath(); H.fill(g, 'mn2');
  g.beginPath(); g.moveTo(6, -104); g.quadraticCurveTo(24, -82, 33, -62); g.quadraticCurveTo(22, -58, 14, -58); g.quadraticCurveTo(16, -84, 6, -104); g.closePath(); H.fill(g, 'mn1');
  for (let i = -6; i <= 6; i++) H.ell(g, i * 5.2, -60 + (i & 1) * 1.2, 3.4, 2.8, i > 2 ? 'wh1' : 'wh2');
  // the apron: white, frilled, a pancake stack stitched on its pocket
  g.beginPath(); g.moveTo(-14, -100); g.quadraticCurveTo(-20, -80, -18, -66); g.quadraticCurveTo(0, -62, 18, -66); g.quadraticCurveTo(20, -80, 14, -100); g.closePath(); H.fill(g, 'wh2');
  for (let i = -4; i <= 4; i++) H.ell(g, i * 4.4, -65, 2.6, 2, 'wh1');
  H.rr(g, -8, -88, 16, 13, 3, 'pk4'); H.ell(g, 0, -78, 6, 2, 'pc3'); H.ell(g, 0, -81, 6, 2, 'pc4'); H.ell(g, 0, -84, 6, 2, 'pc3'); H.ell(g, 0, -85, 6, 1.6, 'pc5'); H.rect(g, -1, -88, 3, 2, 'bt2');
  // bodice
  H.poly(g, [-13, -104, -14, -128, 14, -128, 13, -104], 'mn2'); H.poly(g, [4, -104, 6, -128, 14, -128, 13, -104], 'mn1');
  H.poly(g, [-10, -128, -6, -104, 6, -104, 10, -128, 4, -128, 0, -112, -4, -128], 'wh2');   // the apron bib
  H.rect(g, -15, -106, 30, 4, 'wh2');
  // collar and a red bow at the throat
  H.blob(g, [0, -128, -12, -132, -10, -124], 'wh2'); H.blob(g, [0, -128, 12, -132, 10, -124], 'wh2');
  H.blob(g, [0, -127, -7, -131, -7, -124], 'rd2'); H.blob(g, [0, -127, 7, -131, 7, -124], 'rd2'); H.ell(g, 0, -127, 2, 2, 'rd1');
  // arms
  const arm = (pts) => { H.line(g, pts.slice(0, 4), 'mn2', 8); H.line(g, [pts[0], pts[1], pts[0] + (pts[2] - pts[0]) * 0.4, pts[1] + (pts[3] - pts[1]) * 0.4], 'wh2', 10); H.line(g, pts.slice(2), 'sk2', 5.5); H.ell(g, pts[4], pts[5], 4, 4, 'sk2'); };
  if (pose === 'cheer') { arm([-13, -124, -24, -140, -22, -160]); arm([13, -124, 24, -140, 22, -160]); }
  else if (pose === 'plate') { arm([-13, -124, -22, -108, -14, -98]); arm([13, -124, 26, -140, 14, -162]); }
  else if (pose === 'wave') { arm([-13, -124, -22, -108, -16, -96]); arm([13, -124, 28, -132, 30, -152]); }
  else if (pose === 'oops') { arm([-13, -124, -30, -134, -36, -148]); arm([13, -124, 30, -134, 36, -150]); }
  else { arm([-13, -124, -22, -108, -16, -96]); arm([13, -124, 22, -108, 16, -96]); }
  // head
  const hy = -150;
  H.ell(g, 0, hy + 2, 22, 22, 'pk1');   // hair behind
  for (const sd of [-1, 1]) H.blob(g, [sd * 20, hy - 4, sd * 26, hy + 14, sd * 16, hy + 22, sd * 12, hy + 8], 'pk1');
  H.ell(g, 0, hy + 4, 16, 16, 'sk2');   // face
  H.ell(g, -4, hy - 1, 10, 9, 'sk3');
  // bangs: a soft fringe of three swoops
  H.blob(g, [-20, hy - 2, -14, hy - 20, 0, hy - 24, 14, hy - 20, 20, hy - 2, 12, hy - 8, 6, hy - 2, 0, hy - 10, -6, hy - 2, -12, hy - 8], 'pk2');
  H.blob(g, [-16, hy - 10, -10, hy - 20, 2, hy - 22, -4, hy - 14], 'pk3');
  for (const sd of [-1, 1]) H.blob(g, [sd * 18, hy - 6, sd * 22, hy + 10, sd * 15, hy + 18, sd * 14, hy + 4], sd < 0 ? 'pk2' : 'pk1');
  // the frilled headband and the strawberry clip
  g.beginPath(); g.ellipse(0, hy - 6, 21, 16, 0, Math.PI * 1.05, Math.PI * 1.95); g.strokeStyle = PP.wh2; g.lineWidth = 4; g.stroke();
  for (let i = 0; i < 7; i++) { const a = Math.PI * (1.1 + i * 0.13); H.ell(g, Math.cos(a) * 22, hy - 6 + Math.sin(a) * 17, 3.4, 3.4, i & 1 ? 'wh1' : 'wh2'); }
  H.blob(g, [12, hy - 20, 20, hy - 18, 17, hy - 9, 13, hy - 12], 'rd2'); H.ell(g, 16, hy - 19, 3.5, 1.8, 'gr3'); H.rect(g, 15, hy - 16, 1, 1, 'yl3'); H.rect(g, 17, hy - 13, 1, 1, 'yl3');
  // eyes: big, with two catch-lights; closed arcs to blink or when happy
  for (const sd of [-1, 1]) {
    const ex = sd * 7, ey = hy + 4;
    if (blink || pose === 'cheer') { H.curve(g, [ex - 4, ey + 1, ex, ey - 3, ex + 4, ey + 1], 'ink', 1.8); continue; }
    if (pose === 'cry') { H.curve(g, [ex - 4, ey - 1, ex, ey + 2, ex + 4, ey - 1], 'ink', 1.8); H.ell(g, ex, ey + 5, 1.5, 3, 'sb3'); continue; }
    H.ell(g, ex, ey, 4, 5.2, 'ink'); H.ell(g, ex, ey + 1, 3, 3.8, 'pu2'); H.ell(g, ex, ey + 2.2, 2.4, 2.2, 'pk2');
    H.ell(g, ex - 1.4, ey - 1.6, 1.4, 1.6, 'white'); H.rect(g, ex + 1, ey + 2, 1, 1, 'white');
    H.line(g, [ex - 4.5, ey - 4.5, ex + 4, ey - 5.6], 'ink', 1.2);   // lashes
  }
  H.ell(g, -11, hy + 11, 3.4, 2, 'pk3'); H.ell(g, 11, hy + 11, 3.4, 2, 'pk3');   // cheeks
  if (sm === 'smile') { H.curve(g, [-4, hy + 12, 0, hy + 15, 4, hy + 12], 'rd1', 1.5); }
  else if (sm === 'o') H.ell(g, 0, hy + 14, 2.4, 3, 'rd1');
  else H.curve(g, [-4, hy + 15, 0, hy + 12, 4, hy + 15], 'rd1', 1.5);
  if (pose === 'cheer') H.half(g, 0, hy + 12, 5, 4, 'rd1', false);
}

/* ---------------- Bruno the bear chef (box 140 × 196, feet 70,192; behind a counter the bottom is hidden) ---------------- */
function bruno(g, o) {
  const pose = o.pose || 'idle';
  g.translate(70, 192);
  const fur = ['br1', 'br2', 'br3', 'br4'];
  // body: a big white jacket with two rows of buttons, a red neckerchief
  H.blob(g, [-42, 0, -46, -50, -30, -78, 30, -78, 46, -50, 42, 0], 'wh1');
  H.blob(g, [-38, 0, -42, -50, -26, -74, 24, -74, 36, -48, 30, 0], 'wh2');
  for (const y of [-60, -44, -28]) { H.ell(g, -8, y, 2.6, 2.6, 'mt2'); H.ell(g, 8, y, 2.6, 2.6, 'mt2'); }
  H.poly(g, [-16, -78, 16, -78, 0, -62], 'rd2'); H.poly(g, [-4, -70, 4, -70, 2, -58, -2, -58], 'rd1');
  // apron string, a towel at the hip
  H.rect(g, -40, -24, 80, 4, 'wh1'); H.poly(g, [26, -22, 36, -22, 34, -4, 28, -4], 'bl3'); H.rect(g, 28, -16, 6, 2, 'wh2');
  // arms: the left on the counter / the right with the spatula (wind-up low, flip high)
  const sp = { idle: [40, -60, 60, -40, 70, -60], wind: [40, -60, 62, -30, 76, -20], flip: [40, -60, 62, -84, 64, -112], cheer: [40, -60, 58, -86, 56, -112], oops: [40, -60, 58, -40, 66, -50] }[pose] || [40, -60, 60, -40, 70, -60];
  const lft = pose === 'cheer' ? [-40, -60, -58, -86, -56, -112] : [-40, -60, -60, -36, -50, -20];
  for (const a of [lft, sp]) { H.line(g, a.slice(0, 4), 'wh1', 20); H.line(g, a.slice(0, 4), 'wh2', 16); H.line(g, a.slice(2), fur[1], 14); H.ell(g, a[4], a[5], 9, 9, fur[1]); H.ell(g, a[4] - 2, a[5] - 2, 5, 5, fur[2]); }
  // the spatula: a long handle and a wide steel blade
  if (pose !== 'cheer') {
    const [, , , , hx, hy] = sp, ang = { idle: -0.5, wind: 0.6, flip: -1.4, oops: 0.2 }[pose] || -0.5;
    const bx = hx + Math.cos(ang) * 30, by = hy + Math.sin(ang) * 30;
    H.line(g, [hx, hy, bx, by], 'br1', 4); H.line(g, [hx, hy, bx, by], 'br3', 2);
    g.save(); g.translate(bx, by); g.rotate(ang); H.rr(g, 0, -8, 18, 16, 3, 'mt2'); H.rr(g, 2, -6, 14, 9, 2, 'mt3'); for (let i = 0; i < 3; i++) H.rect(g, 5 + i * 4, -5, 1.5, 9, 'mt1'); g.restore();
  }
  // head: round bear, cream muzzle, a big brown mustache, small eyes
  const hy = -100;
  H.ell(g, -26, hy - 22, 10, 10, fur[1]); H.ell(g, 26, hy - 22, 10, 10, fur[1]); H.ell(g, -26, hy - 22, 5, 5, 'pc4'); H.ell(g, 26, hy - 22, 5, 5, 'pc4');
  H.ell(g, 0, hy, 32, 28, fur[1]); H.ell(g, -4, hy - 4, 28, 22, fur[2]); H.ell(g, -10, hy - 12, 12, 8, fur[3]);
  H.ell(g, 0, hy + 10, 16, 12, 'pc5'); H.ell(g, 0, hy + 2, 6, 4.5, 'ink'); H.ell(g, -2, hy + 1, 2, 1.4, 'gy3');
  H.blob(g, [0, hy + 6, -10, hy + 6, -22, hy + 12, -14, hy + 16, -4, hy + 12, 0, hy + 14, 4, hy + 12, 14, hy + 16, 22, hy + 12, 10, hy + 6], fur[0]);
  if (pose === 'cheer' || pose === 'flip') H.half(g, 0, hy + 17, 6, 5, 'rd1', false);
  const ey = hy - 6;
  if (pose === 'oops') { H.line(g, [-15, ey - 2, -9, ey + 2], 'ink', 2); H.line(g, [-15, ey + 2, -9, ey - 2], 'ink', 2); H.line(g, [9, ey - 2, 15, ey + 2], 'ink', 2); H.line(g, [9, ey + 2, 15, ey - 2], 'ink', 2); }
  else if (pose === 'cheer') { H.curve(g, [-16, ey + 1, -12, ey - 3, -8, ey + 1], 'ink', 2); H.curve(g, [8, ey + 1, 12, ey - 3, 16, ey + 1], 'ink', 2); }
  else { H.ell(g, -12, ey, 3, 3.6, 'ink'); H.ell(g, 12, ey, 3, 3.6, 'ink'); H.rect(g, -13, ey - 2, 1.4, 1.4, 'white'); H.rect(g, 11, ey - 2, 1.4, 1.4, 'white'); }
  H.line(g, [-18, ey - 9, -8, ey - 10], fur[0], 2.4); H.line(g, [8, ey - 10, 18, ey - 9], fur[0], 2.4);
  // the toque: a tall white chef's hat, puffed
  H.rr(g, -24, hy - 40, 48, 14, 3, 'wh1'); H.rr(g, -22, hy - 40, 40, 11, 3, 'wh2');
  H.blob(g, [-26, hy - 40, -34, hy - 62, -20, hy - 80, 0, hy - 86, 20, hy - 80, 34, hy - 62, 26, hy - 40], 'wh1');
  H.blob(g, [-24, hy - 42, -30, hy - 62, -18, hy - 78, 0, hy - 82, 12, hy - 74, 8, hy - 56, 0, hy - 42], 'wh2');
  H.line(g, [-8, hy - 44, -10, hy - 72], 'wh1', 1.5); H.line(g, [8, hy - 44, 10, hy - 70], 'wh1', 1.5);
}

/* ---------------- Coco the squirrel (box 70 × 80, feet 35,78) ---------------- */
function coco(g, o) {
  const pose = o.pose || 'idle';
  g.translate(35, 78);
  // the big tail curling up behind
  H.blob(g, [10, -6, 30, -20, 34, -46, 22, -66, 6, -62, 14, -44, 12, -24], 'or1');
  H.blob(g, [12, -10, 28, -22, 30, -44, 20, -60, 10, -56, 16, -42, 14, -24], 'or2'); H.blob(g, [22, -30, 26, -46, 20, -56, 18, -44], 'or3');
  // body, striped apron
  H.ell(g, 0, -20, 14, 18, 'or1'); H.ell(g, -2, -22, 11, 15, 'or2');
  H.poly(g, [-10, -30, 10, -30, 12, -4, -12, -4], 'wh2'); for (let i = 0; i < 4; i++) H.rect(g, -11, -26 + i * 6, 22, 2, 'bl3');
  H.ell(g, -7, -2, 6, 3.5, 'or1'); H.ell(g, 7, -2, 6, 3.5, 'or1');
  // arms (throwing: one up and back)
  if (pose === 'throw') { H.line(g, [8, -30, 18, -42, 22, -54], 'or1', 5); H.ell(g, 22, -55, 3.5, 3.5, 'or2'); }
  else H.line(g, [8, -30, 12, -20, 8, -14], 'or1', 5);
  H.line(g, [-8, -30, -12, -20, -6, -16], 'or1', 5);
  if (pose !== 'throw') H.ell(g, 0, -16, 6, 5, 'rd2');   // holding a strawberry
  // head, cheeks, big eyes, the bandana with a knot
  const hy = -44;
  H.ell(g, -9, hy - 12, 5, 7, 'or1', -0.3); H.ell(g, 9, hy - 12, 5, 7, 'or1', 0.3); H.ell(g, -9, hy - 12, 2.5, 4, 'pk3', -0.3); H.ell(g, 9, hy - 12, 2.5, 4, 'pk3', 0.3);
  H.ell(g, 0, hy, 14, 12, 'or2'); H.ell(g, 0, hy + 5, 9, 6, 'or4');
  H.ell(g, -5, hy, 2.6, 3.2, 'ink'); H.ell(g, 5, hy, 2.6, 3.2, 'ink'); H.rect(g, -6, hy - 2, 1, 1, 'white'); H.rect(g, 4, hy - 2, 1, 1, 'white');
  H.ell(g, 0, hy + 4, 2, 1.4, 'br0'); H.curve(g, [-3, hy + 7, 0, hy + 9, 3, hy + 7], 'br0', 1); H.rect(g, -1, hy + 8, 2, 2, 'white');
  H.ell(g, -9, hy + 5, 2.4, 1.4, 'pk3'); H.ell(g, 9, hy + 5, 2.4, 1.4, 'pk3');
  H.half(g, 0, hy - 5, 14, 8, 'yl2', true); H.rect(g, -14, hy - 6, 28, 3, 'yl1'); H.blob(g, [12, hy - 6, 20, hy - 10, 20, hy - 2], 'yl2');
  for (const [x, y] of [[-6, hy - 9], [2, hy - 11], [8, hy - 8]]) H.ell(g, x, y, 1.4, 1.4, 'wh2');
}

/* ---------------- Baron Burnt (box 120 × 210, feet 60,206) ---------------- */
function baron(g, o) {
  const pose = o.pose || 'sneer', ph = (o.ph || 0) * Math.PI * 2;
  g.translate(60, 206);
  // long thin legs, pointed black shoes
  for (const sd of [-1, 1]) { H.line(g, [sd * 6, -50, sd * 8, -6], 'pu1', 7); H.blob(g, [sd * 4, -6, sd * 22, -6, sd * 24, -2, sd * 4, 0], 'bu1'); }
  // the coat: black with purple lapels and trim, tails behind
  H.poly(g, [-18, -50, -24, -116, 24, -116, 18, -50], 'bu1');
  H.poly(g, [-20, -50, -30, -30, -16, -46], 'bu1'); H.poly(g, [20, -50, 30, -30, 16, -46], 'bu1');
  H.poly(g, [4, -50, 8, -116, 24, -116, 18, -50], 'bu0');
  H.poly(g, [-12, -116, 0, -84, 12, -116, 6, -116, 0, -98, -6, -116], 'pu3');
  for (const y of [-96, -82, -68]) { H.ell(g, -5, y, 2.2, 2.2, 'gd2'); H.ell(g, 5, y, 2.2, 2.2, 'gd2'); }
  H.rect(g, -18, -54, 36, 4, 'pu2');
  // a soot smudge or two
  H.ell(g, -10, -70, 4, 2, 'bu2'); H.ell(g, 12, -92, 3, 2, 'bu2');
  // arms
  const throwA = pose === 'throw', laugh = pose === 'laugh';
  const ra = throwA ? [20, -110, 38, -130, 40, -152] : laugh ? [20, -110, 32, -96, 18, -86] : [20, -110, 30, -86, 26, -64];
  const la = laugh ? [-20, -110, -32, -96, -18, -86] : [-20, -110, -34, -100, -30, -124];
  for (const a of [la, ra]) { H.line(g, a.slice(0, 4), 'bu1', 9); H.line(g, a.slice(2), 'bu1', 8); H.ell(g, a[4], a[5], 5, 5, 'wh2'); }
  if (throwA) { H.ell(g, 40, -158, 8, 4, 'bu1'); H.ell(g, 40, -159, 6, 2.5, 'bu2'); }   // a burnt pancake held up
  // head: long, pale, a hooked nose, curled mustache, monocle, sly eyes
  const hy = -136;
  H.ell(g, 0, hy, 13, 17, 'sk2'); H.ell(g, -3, hy - 3, 9, 12, 'sk3');
  H.blob(g, [0, hy - 2, 8, hy + 6, 2, hy + 8], 'sk1');
  H.blob(g, [-2, hy + 9, -12, hy + 6, -20, hy + 2, -22, hy - 4, -16, hy + 2, -8, hy + 4, 0, hy + 6, 8, hy + 4, 16, hy + 2, 22, hy - 4, 20, hy + 2, 12, hy + 6, 2, hy + 9], 'bu1');
  if (laugh) H.half(g, 0, hy + 11, 6, 5, 'rd1', false);
  else H.line(g, [-4, hy + 12, 4, hy + 11], 'sk0', 1.5);
  H.line(g, [-10, hy - 8, -3, hy - 6], 'bu0', 2); H.line(g, [3, hy - 6, 11, hy - 9], 'bu0', 2);
  H.ell(g, -6, hy - 3, 2.6, laugh ? 1 : 2, 'ink'); H.ell(g, 6, hy - 3, 2.6, laugh ? 1 : 2, 'ink');
  g.beginPath(); g.arc(6, hy - 3, 5, 0, Math.PI * 2); g.strokeStyle = PP.gd2; g.lineWidth = 1.5; g.stroke(); H.line(g, [11, hy - 2, 14, hy + 14], 'gd2', 1);
  // the crooked black toque, a trail of smoke from it
  g.save(); g.translate(0, hy - 16); g.rotate(0.15);
  H.rr(g, -14, -8, 28, 10, 2, 'bu2'); H.blob(g, [-16, -6, -22, -30, -12, -46, 4, -50, 18, -40, 20, -22, 14, -6], 'bu1'); H.blob(g, [-12, -10, -16, -30, -8, -42, 0, -44, -4, -26], 'bu2');
  g.restore();
  for (let i = 0; i < 3; i++) H.ell(g, 12 + i * 6 + Math.sin(ph + i) * 3, hy - 64 - i * 10, 6 + i * 2, 5 + i * 2, i ? 'gy2' : 'gy1');
}

/* ---------------- King Syrup XIII (box 160 × 200, feet 80,196) ---------------- */
function king(g, o) {
  const pose = o.pose || 'sit';
  g.translate(80, 196);
  // the robe: syrup brown with ermine, round as a pancake stack
  H.blob(g, [-60, 0, -66, -50, -40, -96, 40, -96, 66, -50, 60, 0], 'sy1');
  H.blob(g, [-54, 0, -58, -50, -36, -90, 28, -90, 50, -50, 44, 0], 'sy2');
  H.poly(g, [-12, -92, 12, -92, 16, 0, -16, 0], 'wh2'); for (let y = -84; y < 0; y += 12) { H.rect(g, -3, y, 3, 4, 'ink'); }
  H.blob(g, [-44, -92, -24, -104, 24, -104, 44, -92, 24, -84, -24, -84], 'wh2'); for (const x of [-30, -12, 8, 26]) H.rect(g, x, -96, 3, 4, 'ink');
  // hands: holding a fork and knife, or up
  const up = pose === 'cheer';
  for (const sd of [-1, 1]) {
    const hx = sd * (up ? 56 : 46), hy = up ? -118 : -54;
    H.line(g, [sd * 40, -86, sd * (up ? 56 : 52), up ? -104 : -70, hx, hy], 'sy1', 16); H.ell(g, hx, hy, 9, 9, 'sk2');
    if (!up) { H.line(g, [hx, hy, hx + sd * 4, hy - 30], 'mt3', 3); if (sd < 0) for (let i = -1; i <= 1; i++) H.line(g, [hx - 4 + i * 3, hy - 30, hx - 4 + i * 3, hy - 38], 'mt3', 1.5); else H.ell(g, hx + 4, hy - 34, 3, 7, 'mt3'); }
  }
  // the face: round, rosy, a white beard like whipped cream
  const hy = -124;
  H.ell(g, 0, hy, 30, 28, 'sk2'); H.ell(g, -6, hy - 6, 20, 16, 'sk3');
  H.blob(g, [-30, hy + 2, -28, hy + 22, -14, hy + 34, 0, hy + 38, 14, hy + 34, 28, hy + 22, 30, hy + 2, 18, hy + 14, 0, hy + 16, -18, hy + 14], 'wh2');
  H.blob(g, [-8, hy + 10, -20, hy + 8, -24, hy + 2, -12, hy + 5, 0, hy + 6, 12, hy + 5, 24, hy + 2, 20, hy + 8, 8, hy + 10], 'wh1');
  H.ell(g, 0, hy + 2, 7, 6, 'rd3'); H.ell(g, -2, hy, 2.5, 2, 'rd4');
  H.ell(g, -18, hy + 6, 6, 4, 'rd3'); H.ell(g, 18, hy + 6, 6, 4, 'rd3');
  if (pose === 'cheer' || pose === 'eat') { H.curve(g, [-15, hy - 6, -10, hy - 11, -5, hy - 6], 'ink', 2.2); H.curve(g, [5, hy - 6, 10, hy - 11, 15, hy - 6], 'ink', 2.2); H.half(g, 0, hy + 14, 8, 7, 'rd1', false); }
  else { H.ell(g, -10, hy - 7, 3.4, 4, 'ink'); H.ell(g, 10, hy - 7, 3.4, 4, 'ink'); H.rect(g, -11, hy - 9, 1.6, 1.6, 'white'); H.rect(g, 9, hy - 9, 1.6, 1.6, 'white'); }
  H.line(g, [-17, hy - 16, -5, hy - 14], 'wh1', 3); H.line(g, [5, hy - 14, 17, hy - 16], 'wh1', 3);
  // the crown: a stack of three golden pancakes with a pat of butter and a dribble of syrup, jewels round the band
  const cy = hy - 28;
  for (let i = 0; i < 3; i++) { H.ell(g, 0, cy - i * 8 + 4, 26 - i * 2, 7, 'gd1'); H.rect(g, -26 + i * 2, cy - i * 8 - 3, 52 - i * 4, 7, 'gd2'); H.ell(g, 0, cy - i * 8 - 3, 26 - i * 2, 7, 'gd3'); }
  H.rect(g, -8, cy - 30, 16, 6, 'bt2'); H.rect(g, -8, cy - 30, 16, 2, 'bt3');
  H.blob(g, [-20, cy - 20, 4, cy - 22, 18, cy - 18, 14, cy - 10, 6, cy - 14, -4, cy - 8, -10, cy - 16], 'sy2');
  for (const [x, c] of [[-16, 'rd2'], [0, 'bl2'], [16, 'gr3']]) H.ell(g, x, cy + 3, 3, 3, c);
}

/* ---------------- customers (box 90 × 100, feet 45,96): an animal at a little round table ---------------- */
const SPECIES = {
  cat: { f: ['gy2', 'gy3', 'gy4'], ear: 'pt', in: 'pk3', snout: 'wh1' },
  rabbit: { f: ['wh0', 'wh1', 'wh2'], ear: 'long', in: 'pk3', snout: 'wh2' },
  dog: { f: ['br2', 'br3', 'br4'], ear: 'flop', in: 'br2', snout: 'br5' },
  frog: { f: ['gr1', 'gr2', 'gr3'], ear: 'eyes', in: 'gr4', snout: 'gr4' },
  sheep: { f: ['wh1', 'wh2', 'white'], ear: 'side', in: 'sk1', snout: 'sk2', wool: 1 },
  owl: { f: ['br1', 'br2', 'br3'], ear: 'tuft', in: 'br4', snout: 'or2' },
  fox: { f: ['or1', 'or2', 'or3'], ear: 'pt', in: 'wh2', snout: 'wh2' },
  panda: { f: ['wh1', 'wh2', 'white'], ear: 'round', in: 'bu1', snout: 'wh2', patch: 1 },
};
const SHIRTS = ['rd2', 'bl2', 'gd2', 'mn2', 'pk2', 'pu3', 'gr2', 'or2'];
function customer(g, o) {
  const sp = SPECIES[o.sp] || SPECIES.cat, mood = o.mood || 'wait', shirt = SHIRTS[(o.c || 0) % SHIRTS.length];
  g.translate(45, 96);
  const [f0, f1, f2] = sp.f;
  // body in a shirt, sitting
  H.ell(g, 0, -34, 18, 16, shirt); H.ell(g, -4, -38, 12, 10, shirt === 'gd2' ? 'gd3' : shirt === 'wh2' ? 'white' : shirt);
  // head
  const hy = -60, bob = mood === 'happy' || mood === 'eat' ? -2 : 0;
  g.save(); g.translate(0, bob);
  if (sp.ear === 'pt') { H.poly(g, [-16, hy - 6, -14, hy - 24, -4, hy - 12], f1); H.poly(g, [16, hy - 6, 14, hy - 24, 4, hy - 12], f1); H.poly(g, [-13, hy - 9, -12, hy - 19, -6, hy - 12], sp.in); H.poly(g, [13, hy - 9, 12, hy - 19, 6, hy - 12], sp.in); }
  if (sp.ear === 'long') { H.ell(g, -7, hy - 24, 5, 14, f1, -0.15); H.ell(g, 7, hy - 24, 5, 14, f1, 0.15); H.ell(g, -7, hy - 24, 2.2, 10, sp.in, -0.15); H.ell(g, 7, hy - 24, 2.2, 10, sp.in, 0.15); }
  if (sp.ear === 'flop') { H.ell(g, -16, hy - 2, 6, 12, f0, 0.3); H.ell(g, 16, hy - 2, 6, 12, f0, -0.3); }
  if (sp.ear === 'round') { H.ell(g, -13, hy - 13, 6, 6, sp.in); H.ell(g, 13, hy - 13, 6, 6, sp.in); }
  if (sp.ear === 'tuft') { H.poly(g, [-14, hy - 8, -12, hy - 22, -6, hy - 12], f0); H.poly(g, [14, hy - 8, 12, hy - 22, 6, hy - 12], f0); }
  if (sp.ear === 'side') { H.ell(g, -17, hy, 6, 3.5, sp.in, -0.3); H.ell(g, 17, hy, 6, 3.5, sp.in, 0.3); }
  H.ell(g, 0, hy, 16, 14, f1); H.ell(g, -3, hy - 3, 11, 9, f2);
  if (sp.wool) for (let i = 0; i < 6; i++) H.ell(g, -12 + i * 5, hy - 12 + (i & 1) * 2, 4.5, 4.5, 'white');
  if (sp.patch) { H.ell(g, -6, hy - 1, 4.5, 5.5, 'bu1', 0.4); H.ell(g, 6, hy - 1, 4.5, 5.5, 'bu1', -0.4); }
  if (sp.ear === 'eyes') { H.ell(g, -8, hy - 12, 6, 6, f1); H.ell(g, 8, hy - 12, 6, 6, f1); }
  H.ell(g, 0, hy + 5, 7, 5, sp.snout);
  // eyes by mood
  const ey = sp.ear === 'eyes' ? hy - 12 : hy - 2;
  for (const sd of [-1, 1]) {
    const ex = sd * 6;
    if (mood === 'happy' || mood === 'eat') H.curve(g, [ex - 3, ey + 1, ex, ey - 2, ex + 3, ey + 1], 'ink', 1.6);
    else if (mood === 'angry') { H.ell(g, ex, ey + 1, 2, 2, 'ink'); H.line(g, [ex - sd * 4, ey - 4, ex + sd * 2, ey - 2], 'ink', 1.8); }
    else { H.ell(g, ex, ey, 2.4, 3, 'ink'); H.rect(g, ex - 1, ey - 2, 1, 1, 'white'); }
  }
  if (sp.ear === 'tuft') { H.poly(g, [-3, hy + 2, 3, hy + 2, 0, hy + 7], sp.snout); }
  else H.ell(g, 0, hy + 3, 2, 1.4, 'ink');
  if (mood === 'angry') { H.curve(g, [-4, hy + 9, 0, hy + 7, 4, hy + 9], 'ink', 1.4); H.blob(g, [10, hy - 18, 16, hy - 20, 14, hy - 14], 'rd2'); }
  else if (mood === 'happy' || mood === 'eat') H.half(g, 0, hy + 8, 4, 3.4, 'rd1', false);
  else H.line(g, [-2, hy + 8, 2, hy + 8], 'ink', 1.2);
  H.ell(g, -10, hy + 4, 2.4, 1.4, 'pk3'); H.ell(g, 10, hy + 4, 2.4, 1.4, 'pk3');
  g.restore();
  // arms: waiting, waving the fork when angry, eating
  const ang = mood === 'angry';
  H.line(g, [-14, -40, -20, -26, -14, -20], shirt, 6); H.line(g, [14, -40, ang ? 24 : 20, ang ? -50 : -26, ang ? 26 : 14, ang ? -62 : -20], shirt, 6);
  H.ell(g, -14, -20, 3.5, 3.5, f1); H.ell(g, ang ? 26 : 14, ang ? -62 : -20, 3.5, 3.5, f1);
  if (ang || mood === 'wait') H.line(g, [ang ? 26 : 14, ang ? -62 : -20, ang ? 28 : 18, ang ? -76 : -34], 'mt3', 2);
  // the table: a round top with a red-check cloth, one leg
  H.rect(g, -3, -16, 6, 16, 'mt1'); H.ell(g, 0, -1, 10, 3, 'mt1');
  H.ell(g, 0, -18, 30, 7, 'wh1'); H.ell(g, 0, -19, 30, 6.5, 'wh2');
  for (let i = -3; i <= 3; i++) H.rect(g, i * 8 - 2, -24, 4, 10, i & 1 ? 'rd2' : 'wh2');
  H.ell(g, 0, -19, 26, 5, 'rd3'); H.ell(g, 0, -19, 22, 4, 'wh2');
  // on it: a glass of milk and a little vase
  H.rect(g, -22, -30, 6, 10, 'wh2'); H.rect(g, -22, -30, 2, 10, 'white');
  H.rect(g, 18, -28, 5, 8, 'bl3'); H.ell(g, 20, -31, 3.4, 3.4, 'pk2');
  if (mood === 'eat') { H.ell(g, 0, -22, 12, 3.5, 'mt3'); for (let i = 0; i < 4; i++) H.ell(g, 0, -24 - i * 2.5, 9, 2.4, i & 1 ? 'pc4' : 'pc3'); }
}

/* ---------------- the baking, kept ---------------- */
const DRAW = { pomFront: [120, 170, pomFront], bruno: [140, 196, bruno], coco: [70, 80, coco], baron: [120, 210, baron], king: [160, 200, king], customer: [90, 100, customer] };
const CC = new Map();
// a picture at scale s (dots per canonical unit), with its foot anchor (ax, ay) and ppu for the billboards (u: canonical units a world unit)
function pic(name, o, s, u) {
  o = o || {}; s = s || 1;
  const key = name + '|' + JSON.stringify(o) + '|' + s; let c = CC.get(key); if (c) return c;
  if (CC.size > 400) CC.clear();
  const [w, h, fn] = DRAW[name];
  c = A.bake(Math.ceil(w * s), Math.ceil(h * s), g => { g.scale(s, s); fn(g, o); });
  c.ax = w / 2 * s; c.ay = (h - 4) * s; c.ppu = (u || 60) * s;
  CC.set(key, c); return c;
}
window.PancakeChars = { pic, SPECIES, DRAW };
})();
