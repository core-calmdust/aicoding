/* HOOK & LADDER — the opening, painted at the board's full 480×640 (こあ2 2026-12-18「オープニングのアニメーションなども
   解像度を増やして見応えある感じに作りかえ」). claude/bitbox-hook-spec.md §10.
   The play is drawn at 240×320 and doubled (draw.js); the opening's pictures are painted at twice that, so they have
   four times the dots: the art (480×432) over the story's text box (drawn at 240×320 and doubled, BB.lowUI).
   Three scenes, the same story as before:
   city     the camera sinks from the moon down the Spire to the street; the Spire's windows go dark one by one; in the
            lamp-lit street a tall thin man in a red top hat tiptoes in, stops and looks up at the tower (HEH HEH...)
   match    in the dark his gloved hand drags a match along the box (SKRITCH!); it flares, grows eyes and a grin, the
            firebugs pour out of it and buzz off upwards; he laughs, lit from below (HA HA HA!)
   station  the alarm bell (CLANG CLANG), the beacon; the door rolls up on LADDER 9; Ruby slides down the pole, grabs the
            bucket, the chief points (GO! GO!) and the truck rolls out with Ruby on the back step
   The still layers are painted once (HookPix surfaces → canvases); what moves is drawn over them each frame. */
(function () {
'use strict';
const { D } = BB;
const P = window.HookPix, C = P.c, PL = P.pal, INK = P.INK, bay = P.bay, hsh = P.hsh;
const W = 480, H = 432;
const CV = {};
const painted = (key, w, h, fn) => CV[key] || (CV[key] = (() => { const S = P.surf(w, h); fn(S); return S.canvas(); })());
const K = () => window.BBCard;
const PALS = ['0', '1', 'I', 'H', 'v', 'r'].map(PL);
// a palette gradient dithered (so the glow sees the palette's colours), stops: [y, step] pairs
function gradRows(S, y0, y1, stops, cols) {
  for (let y = y0; y < y1; y++) {
    let i = 0; while (i < stops.length - 2 && y > stops[i + 1][0]) i++;
    const [ya, a] = stops[i], [yb, b] = stops[i + 1], k = Math.max(0, Math.min(1, (y - ya) / ((yb - ya) || 1))), v = a + (b - a) * k;
    for (let x = 0; x < S.w; x++) S.d[y * S.w + x] = cols[Math.min(cols.length - 1, Math.floor(v + bay(x, y)))];
  }
}

/* ---------------- figures, painted at the opening's size ---------------- */
// MATCHSTICK: a tall thin man in a long black coat and a red top hat, a pale long face with a wide grin. pose: 0 / 1 the
// tiptoe steps, 2 standing looking up, 3 laughing (head back). lit: the warm light of the match from below.
function matchFig(pose, lit) {
  return painted('mf' + pose + lit, 44, 104, S => {
    const coat = lit ? 'violet' : 'dark', cb = lit ? 3.6 : 4.4, up = pose === 2 || pose === 3;
    const legX = pose === 0 ? [-5, 6] : pose === 1 ? [4, -3] : [-3, 3];
    // the legs: thin, long; pointed shoes
    for (let k = 0; k < 2; k++) {
      const x0 = 22 + (k ? 2 : -3), x1 = 22 + legX[k];
      for (let y = 70; y < 100; y++) { const x = Math.round(x0 + (x1 - x0) * (y - 70) / 30); S.rect(x, y, 3, 1, C('dark', k ? 5 : 4)); }
      S.rect(x1 - 1, 99, 8, 3, C('dark', 5)); S.px(x1 + 7, 100, C('dark', 5)); S.rect(x1, 99, 6, 1, C('dark', 3));
    }
    // the coat: long, flaring to the knees, its collar up
    for (let y = 30; y < 78; y++) { const hw = 6 + (y - 30) * 0.16 + (y > 66 ? (y - 66) * 0.4 : 0); S.tone(Math.round(22 - hw), y, Math.round(hw * 2), 1, coat, (x) => cb + (x < 22 - hw + 2 ? -0.8 : x > 22 + hw - 3 ? 1.2 : 0) + (lit && y > 60 ? -(y - 60) * 0.06 : 0)); }
    S.tone(14, 26, 6, 8, coat, () => cb - 0.6); S.tone(24, 26, 6, 8, coat, () => cb + 0.6);   // the collar
    for (let y = 40; y < 74; y += 8) S.px(24, y, C('gold', 2));   // buttons
    // the arms: thin, the gloves (dark red)
    const arm = (x0, y0, x1, y1) => { S.line(x0, y0, x1, y1, C(coat, cb + 0.6), 3); S.ell(x1, y1, 3, 3, C('red', 4)); S.px(x1 - 1, y1 - 1, C('red', 2)); };
    if (pose === 3) { arm(14, 34, 6, 20); arm(30, 34, 38, 46); } else if (pose === 2) { arm(14, 34, 10, 58); arm(30, 34, 34, 56); } else { arm(14, 34, 8 + pose * 2, 52); arm(30, 34, 38 - pose * 4, 44); }
    // the head: a long pale face, a sharp nose, the grin
    const hx = 22 + (pose === 3 ? 2 : 0), hy = pose === 3 ? 14 : 16;
    S.ell(hx, hy, 6, 9, (x, y, dx, dy) => C('skin', (lit ? 1.4 : 2.6) + dx * 0.9 - dy * (lit ? -0.8 : 0.5) + bay(x, y) * 0.6 - 0.3));
    S.rect(hx + 5, hy - 1, 3, 2, C('skin', lit ? 2 : 3)); S.px(hx + 7, hy + 1, C('skin', 4));   // the nose
    if (up) { S.rect(hx - 1, hy - 4, 3, 1, INK); S.rect(hx + 3, hy - 4, 2, 1, INK); } else { S.rect(hx - 2, hy - 2, 3, 1, INK); S.rect(hx + 2, hy - 2, 2, 1, INK); S.px(hx - 3, hy - 3, INK); }
    if (pose === 3) { S.ell(hx + 1, hy + 4, 4, 3, INK); S.rect(hx - 2, hy + 2, 7, 1, C('stone', 0)); S.ell(hx + 1, hy + 6, 2, 1, C('red', 2)); }
    else { for (let x = -3; x <= 5; x++) S.px(hx + x, hy + 4 - (x === -3 || x === 5 ? 1 : 0), INK); for (let x = -2; x <= 4; x += 2) S.px(hx + x, hy + 5, C('stone', 1)); }
    // the top hat: tall, red, a black band, the brim
    const tx = hx + (pose === 3 ? -2 : 0), ty = hy - 9 - (pose === 3 ? 2 : 0);
    S.tone(tx - 6, ty - 15, 12, 15, 'red', (x, y) => 2 + (x - (tx - 6)) * 0.22 + (x === tx - 6 ? -0.8 : 0));
    S.rect(tx - 6, ty - 5, 12, 3, C('dark', 5)); S.rect(tx - 6, ty - 5, 12, 1, C('dark', 3));
    S.tone(tx - 10, ty - 1, 20, 3, 'red', (x, y) => y === ty - 1 ? 1.6 : 3.6);
    S.rect(tx - 5, ty - 15, 3, 1, C('red', 0));
    if (lit) S.tint(0, 60, 44, 44, PL('n'), (x, y) => (y - 60) / 44 * 0.25);
    S.outline(INK);
  });
}
// RUBY at the opening's size: helmet with its shield, the ponytail, the turnout coat with its bands. pose: 'slide' (on
// the pole), 'run0' / 'run1', 'stand', 'step' (on the back step, holding on)
function rubyFig(pose) {
  return painted('rf' + pose, 30, 46, S => {
    const run = pose === 'run0' || pose === 'run1', ph = pose === 'run1' ? 1 : 0;
    // legs
    const legs = pose === 'slide' ? [[11, 30, 15, 40], [18, 30, 14, 40]] : run ? [[12, 31, ph ? 18 : 8, 42], [17, 31, ph ? 9 : 20, 41]] : [[12, 31, 12, 42], [17, 31, 17, 42]];
    for (const [x0, y0, x1, y1] of legs) { S.line(x0, y0, x1, y1, C('coat', 3), 4); S.rect(x1 - 2, y1, 6, 3, C('dark', 4)); S.rect(x1 - 2, y1, 6, 1, C('dark', 2)); }
    // the coat
    S.tone(9, 17, 12, 15, 'coat', (x, y) => 1.8 + (x - 9) * 0.12 + (x === 9 ? -0.8 : 0) + (y > 28 ? 0.6 : 0));
    S.rect(9, 26, 12, 2, C('gold', 1)); S.rect(9, 27, 12, 1, C('lamp', 3)); S.rect(15, 17, 1, 15, C('coat', 4));
    // arms
    const arms = pose === 'slide' ? [[10, 19, 13, 4], [19, 19, 16, 4]] : pose === 'step' ? [[11, 19, 4, 14], [19, 19, 24, 12]] : run ? [[11, 19, ph ? 5 : 16, 27], [19, 19, ph ? 24 : 13, 26]] : [[11, 19, 8, 29], [19, 19, 22, 29]];
    for (const [x0, y0, x1, y1] of arms) { S.line(x0, y0, x1, y1, C('coat', 2), 3); S.ell(x1, y1, 2, 2, C('dark', 3)); }
    // the head, the ponytail behind, the helmet
    S.rect(4, 10, 6, 3, C('hair', 1)); S.rect(2, 12, 5, 4, C('hair', 2)); S.px(1, 15, C('hair', 3));
    S.ell(15, 12, 5, 5, (x, y, dx, dy) => C('skin', 1.2 + dx * 0.6 + dy * 0.6 + bay(x, y) * 0.5 - 0.25));
    S.rect(17, 11, 1, 2, INK); S.px(19, 14, C('skin', 3)); S.rect(16, 15, 2, 1, C('red', 3));
    S.ell(14, 7, 8, 5, (x, y, dx, dy) => y > 8 ? 0 : C('red', 1.6 + dx * 0.6 + dy * 0.9 + bay(x, y) * 0.5 - 0.25));
    S.tone(19, 3, 4, 5, 'stone', (x, y) => 0.4 + (y - 3) * 0.3); S.rect(5, 8, 19, 2, C('red', 3)); S.rect(5, 8, 19, 1, C('red', 2));
    S.px(10, 3, C('red', 0)); S.px(11, 3, PL('7'));
    S.outline(INK);
  });
}
// the chief: a white helmet, the grey moustache, the long coat; pointing (pt) or not
function chiefFig(pt) {
  return painted('cf' + pt, 34, 50, S => {
    for (const x of [12, 19]) { S.rect(x, 36, 4, 10, C('dark', 3)); S.rect(x - 1, 45, 7, 3, C('dark', 5)); }
    S.tone(9, 18, 16, 20, 'coat', (x, y) => 2 + (x - 9) * 0.1 + (x === 9 ? -0.8 : 0) + (y > 32 ? 0.6 : 0));
    S.rect(9, 30, 16, 2, C('gold', 1)); S.rect(16, 18, 1, 20, C('coat', 4));
    S.line(10, 20, 7, 32, C('coat', 3), 3); S.ell(7, 33, 2, 2, C('dark', 3));
    if (pt) { S.line(23, 21, 32, 15, C('coat', 2), 3); S.ell(32, 14, 2, 2, C('skin', 2)); } else { S.line(23, 21, 26, 32, C('coat', 3), 3); S.ell(26, 33, 2, 2, C('dark', 3)); }
    S.ell(17, 12, 6, 6, (x, y, dx, dy) => C('skin', 1.6 + dx * 0.6 + dy * 0.5 + bay(x, y) * 0.5 - 0.25));
    S.rect(13, 14, 9, 2, C('steel', 2)); S.px(12, 15, C('steel', 3)); S.px(22, 15, C('steel', 3)); S.rect(19, 10, 1, 2, INK);
    S.ell(16, 7, 9, 5, (x, y, dx, dy) => y > 8 ? 0 : C('stone', 0.4 + dx * 0.6 + dy * 0.8 + bay(x, y) * 0.5 - 0.25));
    S.rect(6, 8, 21, 2, C('stone', 2)); S.rect(14, 2, 4, 5, C('gold', 1));
    S.outline(INK);
  });
}
// a FIREBUG: a hooded imp, glowing goggles, a torch; f the buzz frame
function bugFig(f) {
  return painted('bf' + f, 22, 26, S => {
    S.ell(11, 15, 7, 8, (x, y, dx, dy) => C('dark', 3.6 + dx * 0.6 + dy * 0.6 + bay(x, y) * 0.5 - 0.25));
    S.ell(11, 7, 6, 6, (x, y, dx, dy) => C('dark', 3.2 + dx * 0.6 + dy * 0.5 + bay(x, y) * 0.5 - 0.25));
    S.px(11, 0, C('dark', 3)); S.px(10, 1, C('dark', 3));
    S.rect(7, 6, 3, 2, PL('l')); S.rect(12, 6, 3, 2, PL('l')); S.px(7, 6, PL('7')); S.px(12, 6, PL('7')); S.rect(10, 6, 2, 1, C('steel', 3));
    S.rect(9, 10, 4, 1, C('red', 3));
    for (const [x, y] of f ? [[6, 22], [15, 23]] : [[7, 23], [14, 22]]) { S.rect(x, y, 2, 3, C('dark', 4)); }
    S.line(17, 14, 20, 9, C('wood', 3), 2);
    S.outline(INK);
  });
}

/* ---------------- the city (a tall picture the camera sinks down) ---------------- */
const CITY_H = 900, SPX = 300, SPW = 126, SPT = 170;
const spCells = [];   // the Spire's windows: [x, y, lit at first, goes dark at]
for (let y = SPT + 16, n = 0; y < CITY_H - 70; y += 14) for (let x = SPX + 8; x < SPX + SPW - 8; x += 11) { n++; spCells.push([x, y, hsh(x, y, 3) < 0.45, 60 + (n * 7) % 180]); }
// painted in steps (the clouds and the city are the slow parts), so the warm-up can spread it over frames
let CITY_S = null, CITY_STEP = 0;
const CITY_STEPS = [
  S => {
    gradRows(S, 0, CITY_H, [[0, 0], [260, 1], [520, 2], [700, 3], [800, 4], [880, 5]], PALS);
    for (let i = 0; i < 260; i++) { const x = Math.floor(hsh(i, 1, 0) * W), y = Math.floor(hsh(i, 2, 0) * 620), k = hsh(i, 3, 0); S.px(x, y, k < 0.1 ? PL('7') : k < 0.4 ? PL('5') : PL('3')); if (k < 0.04) { S.px(x - 1, y, PL('4')); S.px(x + 1, y, PL('4')); S.px(x, y - 1, PL('4')); S.px(x, y + 1, PL('4')); } }
  },
  S => {
    // the moon: a halo, craters, the shadowed limb
    const mx = 96, my = 96, mr = 30;
    for (let y = my - mr - 26; y < my + mr + 26; y++) for (let x = mx - mr - 26; x < mx + mr + 26; x++) { const d = Math.hypot(x - mx, y - my); if (d > mr && d < mr + 26 && bay(x, y) < (1 - (d - mr) / 26) * 0.3) S.px(x, y, C('stone', 6)); }
    S.ell(mx, my, mr, mr, (x, y, dx, dy) => {
      let t = 0.5 + (dx * 0.7 + dy * 0.5 + 0.3) * 1.4 + (P.fbm(x / 9, y / 9, 7, 4) - 0.5) * 1.6;
      for (const [kx, ky, kr] of [[-10, -8, 7], [9, 6, 9], [-6, 14, 5], [14, -12, 4], [0, 22, 4], [-20, 4, 3]]) { const q = Math.hypot(x - mx - kx, y - my - ky) / kr; if (q < 1) t += q < 0.75 ? 0.9 : -0.6; }
      return C('stone', Math.max(0, Math.min(6, Math.floor(t + bay(x, y)))));
    });
  },
  S => {
    // cloud banks, silver on top, lit from below by the city
    for (const [cy, sd, len] of [[230, 1, 300], [360, 2, 360], [520, 3, 260]]) {
      const cx0 = Math.floor(hsh(sd, 9, 0) * 200) - 40;
      for (let y = cy - 24; y < cy + 24; y++) for (let x = cx0; x < cx0 + len; x++) {
        const e = Math.sin(Math.PI * (x - cx0) / len), n = P.fbm(x / 26, y / 9, 40 + sd, 4), th = (n - 0.4) * 2.4 * e - Math.abs(y - cy) / 24 * 0.8;
        if (th < 0.05) continue;
        const top = y < cy - 6 + (n - 0.5) * 14, rim = th < 0.18;
        S.px(x, y, top ? (rim ? C('smoke', 1) : C('smoke', Math.floor(2.4 + bay(x, y)))) : rim ? PL('H') : C('smoke', Math.floor(3.6 + (y - cy) / 24 + bay(x, y))));
      }
    }
  },
  S => {
    // the far city
    for (let x = -10, i = 0; x < W; i++) { const bw = 16 + Math.floor(hsh(i, 1, 5) * 34), bh = 60 + Math.floor(hsh(i, 2, 5) * 170), top = CITY_H - 40 - bh; S.tone(x, top, bw, bh, 'dark', (xx, yy) => 4.4 + (yy - top) / bh); for (let yy = top + 5; yy < CITY_H - 44; yy += 6) for (let xx = x + 3; xx < x + bw - 3; xx += 5) if (hsh(xx, yy, i) < 0.14) S.rect(xx, yy, 2, 2, C('lamp', 3 + (hsh(xx, yy, 2) < 0.5 ? 0 : 1))); if (hsh(i, 3, 5) < 0.3) { S.rect(x + (bw >> 1), top - 16, 1, 16, C('dark', 4)); S.px(x + (bw >> 1), top - 17, PL('p')); } x += bw + 2; }
    // the Spire: a glass tower, its crown and needle; the windows' frames (the lamps are drawn over them)
    S.tone(SPX, SPT, SPW, CITY_H - SPT, 'glass', (x, y) => 5 + (x - SPX) / SPW * 1.6 + (((x + y) % 53) < 4 ? -1 : 0) + (P.noise(x / 9, y / 40, 3) - 0.5) * 0.8);
    S.tone(SPX, SPT, 4, CITY_H - SPT, 'steel', (x) => x === SPX ? 2 : 4);
    for (const [x, y] of spCells) { S.rect(x, y, 7, 9, C('night', 4)); S.rect(x, y, 7, 1, C('steel', 4)); }
    for (let k = 0; k < 4; k++) S.tone(SPX + 10 + k * 14, SPT - 30 + k * 0, SPW - 20 - k * 28, 30 - k * 8, 'steel', (x, y) => 3 + (x - SPX) / SPW * 2 + (y & 3 ? 0 : 1));
    S.tone(SPX + 60, SPT - 110, 4, 90, 'steel', (x) => x === SPX + 60 ? 1 : 3.4); S.rect(SPX + 58, SPT - 112, 8, 3, C('steel', 3));
  },
  S => {
    // the near city: brick tenements and an office block, water towers, a fire escape, lamps in a few windows
    const blocks = [[0, 600, 90, 'brick'], [86, 650, 80, 'concrete'], [168, 700, 72, 'brick'], [236, 720, 60, 'stone'], [430, 640, 60, 'brick']];
    for (const [bx, top, bw, mat] of blocks) {
      S.tone(bx, top, bw, CITY_H - top, mat, (x, y) => (mat === 'brick' ? 4 : 4.4) + (x - bx) / bw * 1 + ((y & 3) === 3 ? 0.6 : 0) + (P.hsh(x >> 3, y >> 2, bx) - 0.5) * 0.6);
      S.rect(bx, top, bw, 2, C(mat, 3)); S.rect(bx - 2, top + 2, bw + 4, 2, C(mat, 5));
      for (let y = top + 12; y < CITY_H - 50; y += 22) for (let x = bx + 6; x < bx + bw - 12; x += 16) { const lit = hsh(x, y, bx) < 0.3; S.tone(x, y, 9, 13, lit ? 'lamp' : 'night', (xx, yy) => (lit ? 1.4 : 2.8) + (yy - y) / 13 * 1.6); S.rect(x + 4, y, 1, 13, C('dark', 4)); S.rect(x - 1, y + 13, 11, 2, C(mat, 3)); }
      if (mat === 'brick' && bw > 70) { const tx = bx + 20; S.tone(tx, top - 26, 22, 16, 'wood', (x) => 2.6 + (x - tx) / 22 * 2); for (let k = 0; k < 6; k++) S.rect(tx + k * 2, top - 27 - k, 22 - k * 4, 1, C('wood', 4)); for (const lx of [tx + 2, tx + 18]) S.rect(lx, top - 10, 2, 10, C('dark', 3)); }
    }
    // the street: the pavement, the kerb, the road; the alley's mouth dark between two buildings; the lamp post
    S.tone(0, CITY_H - 40, W, 12, 'concrete', (x, y) => (y === CITY_H - 40 ? 1.4 : 3.4) + (x % 24 === 0 ? 1 : 0));
    S.tone(0, CITY_H - 28, W, 28, 'asph', (x, y) => 2.6 + (P.fbm(x / 12, y / 6, 3) - 0.5) * 1.4);
    for (let x = 10; x < W; x += 48) S.rect(x, CITY_H - 12, 24, 2, C('stone', 2));
    S.tone(296, 760, 6, 100, 'dark', () => 5.4);
    const lx = 222; S.tone(lx, CITY_H - 140, 4, 100, 'dark', (x) => x === lx ? 2 : 3.6); S.tone(lx - 12, CITY_H - 146, 28, 6, 'dark', (x, y) => y === CITY_H - 146 ? 2 : 3.6); S.rect(lx - 8, CITY_H - 140, 20, 2, PL('l'));
  },
];
function cityStep() { if (CV.city) return true; CITY_S = CITY_S || P.surf(W, CITY_H); CITY_STEPS[CITY_STEP++](CITY_S); if (CITY_STEP >= CITY_STEPS.length) { CV.city = CITY_S.canvas(); CITY_S = null; return true; } return false; }
function cityPic() { while (!cityStep()); return CV.city; }
function city(t, f) {
  const C2 = K(), g = D.g, cam = Math.round(C2.inn(C2.k(t, 0, 160)) * (CITY_H - H));
  g.save(); g.translate(0, -cam);
  g.drawImage(cityPic(), 0, 0);
  // the Spire's lamps, going out one by one; the beacon on its needle
  for (const [x, y, on, off] of spCells) if (on && t < off && y + 10 > cam && y < cam + H) { D.rect(x, y + 1, 7, 8, (x + y) % 3 ? 'm' : 'l'); D.rect(x, y + 1, 7, 2, 'l'); D.rect(x + 3, y + 1, 1, 8, 'n'); }
  if ((f >> 4) & 1) { D.rect(SPX + 59, SPT - 116, 6, 5, 'p'); C2.alpha(0.3, () => { C2.disc(SPX + 62, SPT - 114, 10, 'p'); }); }
  // a few stars twinkle
  for (let i = 0; i < 24; i++) { const x = Math.floor(hsh(i, 21, 0) * W), y = Math.floor(hsh(i, 22, 0) * 560); if (((f >> 3) + i * 5) % 19 === 0) { D.rect(x - 2, y, 5, 1, '6'); D.rect(x, y - 2, 1, 5, '6'); D.px(x, y, '7'); } }
  // the lamp's pool of light on the pavement (light: see-through)
  const lx = 224, ly = CITY_H - 138; C2.alpha(0.16, () => { g.fillStyle = BB.PAL.l; g.beginPath(); g.moveTo(lx - 8, ly); g.lineTo(lx + 8, ly); g.lineTo(lx + 64, CITY_H - 28); g.lineTo(lx - 64, CITY_H - 28); g.closePath(); g.fill(); });
  C2.alpha(0.12, () => { g.fillStyle = BB.PAL.m; g.beginPath(); g.ellipse(lx, CITY_H - 30, 70, 8, 0, 0, 6.3); g.fill(); });
  // MATCHSTICK tiptoes in from the left, under the lamp, stops and looks up at the Spire
  if (t > 150) {
    const k = C2.k(t, 150, 260), mx = Math.round(-30 + k * 280), stop = k >= 1, pose = stop ? 2 : ((t >> 4) & 1), lit = mx > 170 && mx < 280;
    const yy = CITY_H - 30 - 102 - (stop ? 0 : Math.abs(Math.sin(t / 16 * Math.PI)) * 4);
    // his long shadow across the road, away from the lamp
    C2.alpha(0.35, () => { g.fillStyle = '#000'; g.beginPath(); g.ellipse(mx + (mx < lx ? -26 : 26), CITY_H - 28, 34, 3, 0, 0, 6.3); g.fill(); });
    g.drawImage(matchFig(pose, lit ? 1 : 0), mx - 22, Math.round(yy));
    if (!stop) C2.alpha(C2.k(t, 150, 162) * C2.pulse(t, 32, 0.35), () => D.text('TIP TOE', mx, CITY_H - 160 + C2.bob(t, 32, 2), '8', { a: 'c', sh: '0', s: 2 }));
    if (stop && t < 400) C2.pop('HEH HEH...', mx + 8, CITY_H - 170 + C2.bob(t, 30, 2), 'q', t - 260, Math.max(1, 400 - 260), { sh: '0', s: 2 });
  }
  g.restore();
}

/* ---------------- the match ---------------- */
function matchbox() {
  return painted('mbox', 200, 64, S => {
    // the drawer side on, its sandpaper strip along the top, the label with a flame and FIRE in old print
    S.tone(0, 10, 200, 54, 'red', (x, y) => 2.2 + (y - 10) / 54 * 1.6 + (x < 3 ? -0.8 : x > 196 ? 1.2 : 0) + (P.noise(x / 6, y / 6, 2) - 0.5) * 0.5);
    S.tone(0, 0, 200, 12, 'wood', (x, y) => 3.2 + (P.hsh(x, y, 5) < 0.35 ? 1 : 0) + (y === 0 ? -1 : y === 11 ? 1.4 : 0));
    S.tone(50, 22, 100, 34, 'tile', (x, y) => 0.6 + (y - 22) / 34 + (x === 50 || x === 149 || y === 22 || y === 55 ? 2.4 : 0));
    S.tone(62, 30, 18, 20, 'gold', (x, y) => { const dx = (x - 71) / 8, dy = (y - 46) / 16; return dx * dx + dy * (dy < 0 ? 0.6 : 1) * dy < 1 - (dy < 0 ? -dy * 0.5 : 0) ? 1 + (y - 30) / 20 * 2 : null; });
    S.rect(0, 62, 200, 2, C('red', 5));
    S.outline(INK);
  });
}
function handPic() {
  return painted('hand', 64, 40, S => {
    // the gloved hand pinching the match: the cuff of the coat, the glove's fingers
    S.tone(0, 8, 22, 26, 'violet', (x, y) => 3.8 + (y > 26 ? 0.8 : 0) + (x < 2 ? -0.6 : 0));
    S.ell(32, 20, 13, 11, (x, y, dx, dy) => C('red', 3.2 + dx * 0.5 + dy * 0.7 + bay(x, y) * 0.5 - 0.25));
    for (let k = 0; k < 3; k++) S.ell(44 + k * 2, 14 + k * 6, 6, 3, (x, y, dx, dy) => C('red', 2.8 + dy * 0.8 + bay(x, y) * 0.5 - 0.25));
    S.ell(42, 8, 6, 3, (x, y, dx, dy) => C('red', 2.4 + dy * 0.8 + bay(x, y) * 0.5 - 0.25));
    S.outline(INK);
  });
}
function match(t, f) {
  const C2 = K(), g = D.g;
  D.rect(0, 0, W, H, '0');
  const strike = C2.inn(C2.k(t, 20, 40)), lit = t >= 40, k = lit ? Math.min(1, (t - 40) / 60) : 0, mx = Math.round(130 + strike * 110), my = 300;
  // the light of the flame on the dark: rings of warm light
  if (lit) for (let i = 0; i < 7; i++) C2.alpha((0.035 + 0.03 * k) * (1 + Math.sin(f / 5 + i) * 0.2), () => { g.fillStyle = BB.PAL[i < 3 ? 'r' : i < 5 ? 'o' : 'n']; g.beginPath(); g.ellipse(mx + 70, my - 60, 40 + (k * 170) * (1 - i / 8), 34 + (k * 140) * (1 - i / 8), 0, 0, 6.3); g.fill(); });
  g.drawImage(matchbox(), 70, 318);
  // the match: a long stick with its red head, the hand dragging it along the strip
  D.rect(mx, my, 68, 5, 'F'); D.rect(mx, my, 68, 1, 'E'); D.rect(mx, my + 4, 68, 1, 'f'); C2.disc(mx + 70, my + 2, 6, 'q'); C2.disc(mx + 69, my + 1, 3, 'p');
  g.drawImage(handPic(), mx - 48, my - 18);
  if (t >= 34 && t < 52) for (let i = 0; i < 10; i++) { const a = -0.3 - hsh(i, t, 2) * 2.6, d = 6 + ((t - 34) * 2 + i * 3) % 22; D.rect(mx + 70 + Math.cos(a) * d, my + Math.sin(a) * d, 2, 2, i & 1 ? 'l' : 'n'); }
  if (t >= 36 && t < 64) C2.pop('SKRITCH!', mx + 60, my - 70, 'l', t - 36, 28, { s: 4, rise: 12 });
  if (lit) {
    // the flame (painted at this size: finer licks), and its face
    const fw = 64, fh = Math.round(60 + k * 120);
    P.flame(mx + 70 - fw / 2, my + 6, fw, fh, f, 5, 1);
    if (t > 90) {
      const fy = my - 40 - k * 50, ex = mx + 70, blink = (t % 90) < 5;
      for (const s of [-1, 1]) { C2.disc(ex + s * 12, fy, 7, '0'); if (!blink) { C2.disc(ex + s * 12 + 1, fy + 1, 3, 'l'); D.px(ex + s * 12 + 2, fy, '7'); } else D.rect(ex + s * 12 - 6, fy, 12, 2, 'r'); }
      for (const s of [-1, 1]) D.rect(ex + s * 12 - 7, fy - 10 - (s < 0 ? 2 : 0), 14, 3, '0');   // the brows
      // the grin: a black crescent with teeth
      for (let x = -18; x <= 18; x++) { const yy = fy + 18 + Math.round((x * x) / 40); D.rect(ex + x, yy - 4, 1, 6, '0'); if ((x + 18) % 6 < 3 && Math.abs(x) < 16) D.rect(ex + x, yy - 4, 1, 2, 'D'); }
    }
  }
  // the firebugs pour out of the flame and buzz off upwards
  for (let i = 0; i < 12; i++) { const t0 = 120 + i * 8; if (t < t0) continue; const a = t - t0, dir = (hsh(i, 1, 7) - 0.5) * 3.2, x = mx + 70 + Math.sin(a / 6 + i * 2) * (10 + a * 0.3) + dir * a, y = my - 90 - a * (1.6 + hsh(i, 2, 7) * 1.4); if (y > -30) g.drawImage(bugFig((f >> 1) & 1), Math.round(x - 11), Math.round(y - 13)); }
  if (t > 130 && t < 260) C2.alpha(C2.fa(t, 130, 260, 12) * C2.pulse(t, 16, 0.5), () => D.text('BZZZZ', 390 + Math.sin(t * 0.9) * 4, 110 + Math.cos(t * 0.7) * 2, 'n', { a: 'c', sh: '0', s: 3 }));
  // MATCHSTICK, lit from below, laughing
  if (t > 150) { const k2 = C2.out(C2.k(t, 150, 180)); C2.alpha(k2, () => g.drawImage(matchFig(3, 1), 370, 210)); if (t > 180) C2.pop('HA HA HA!', 380, 176 + C2.bob(t, 10, 2), 'q', (t - 180) % 60, 50, { sh: '0', s: 2 }); }
}

/* ---------------- the station ---------------- */
function stationPic() {
  return painted('station', W, H, S => {
    // the wall: brick, darker up in the rafters; a stone band; the bay's frame
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const cr = y >> 3, row = y & 7, off = (cr & 1) * 8, col = (x + off) & 15;
      if (row === 7 || col === 15) { S.d[y * W + x] = C('mortar', Math.floor(3 + bay(x, y))); continue; }
      const id = hsh((x + off) >> 4, cr, 8);
      S.d[y * W + x] = C('brick', Math.floor(2.6 + (id - 0.5) * 1.4 + (row === 0 ? -0.7 : row === 6 ? 0.5 : 0) + (1 - y / H) * 1.2 + (P.fbm(x / 40, y / 30, 4) - 0.5) * 1.2 + bay(x, y)));
    }
    // the sign board over the bay
    S.tone(120, 30, 240, 40, 'red', (x, y) => (y === 30 ? 1 : y < 33 ? 2 : y > 66 ? 4.4 : 3) + (x < 122 || x > 357 ? 1.2 : 0));
    S.tone(116, 26, 248, 4, 'gold', (x, y) => y === 26 ? 0.6 : 2.2); S.tone(116, 70, 248, 4, 'gold', (x, y) => y === 70 ? 1.4 : 3.2);
    // the bay: a stone frame, the dark inside with the floor
    S.tone(52, 100, 376, 10, 'stone', (x, y) => (y === 100 ? 0.6 : 2.4) + (x % 40 === 0 ? 1.4 : 0));
    S.tone(52, 110, 12, H - 110, 'stone', (x) => x === 52 ? 1 : 3); S.tone(416, 110, 12, H - 110, 'stone', (x) => x === 427 ? 4.6 : 3);
    S.tone(64, 110, 352, H - 110, 'dark', (x, y) => 5 - (y - 110) / (H - 110) * 1.4 + (P.noise(x / 20, y / 20, 6) - 0.5) * 0.5);
    // the back of the bay: a plank wall, the lockers, the hose on its rack, the hanging lamps
    for (let x = 64; x < 416; x += 12) S.tone(x, 130, 11, H - 160, 'wood', (xx, y) => 4.6 + (xx === x ? -0.5 : 0) + (P.noise(xx / 3, y / 30, 5) - 0.5) * 0.6);
    for (let k = 0; k < 5; k++) { const lx = 300 + k * 22; S.tone(lx, 220, 20, 120, 'steel', (x, y) => 3.8 + (x === lx ? -0.8 : 0) + (y === 220 ? -1 : 0)); for (let y = 228; y < 240; y += 3) S.rect(lx + 4, y, 12, 1, C('steel', 5)); S.rect(lx + 16, 280, 2, 6, C('steel', 2)); }
    for (let k = 0; k < 6; k++) S.ell(160 + k * 3, 230, 22 - k * 3, 22 - k * 3, (x, y, dx, dy) => (Math.hypot(dx, dy) > 0.82 ? C('red', 3 + dy * 0.6) : 0));
    S.tone(150, 254, 40, 4, 'steel', () => 3);
    for (const lx of [150, 330]) { S.rect(lx, 110, 1, 20, C('dark', 3)); S.tone(lx - 10, 130, 21, 6, 'green', (x, y) => y === 130 ? 1 : 3); }
    S.tone(64, H - 30, 352, 30, 'concrete', (x, y) => 4.2 + (y - (H - 30)) / 30 + (x % 32 === 0 ? 0.6 : 0)); S.rect(64, H - 18, 352, 3, PL('q'));
    // the turnout gear on its hooks at the left of the bay: helmets and coats
    for (let i = 0; i < 3; i++) { const gx = 6 + i * 15; S.tone(gx, 150, 12, 30, 'coat', (x, y) => 2.4 + (x - gx) * 0.12); S.rect(gx, 168, 12, 2, C('gold', 1)); S.ell(gx + 6, 145, 7, 5, (x, y, dx, dy) => y > 146 ? 0 : C('red', 1.6 + dx * 0.6 + dy)); S.rect(gx + 5, 138, 2, 3, C('steel', 3)); }
    // the brass pole down through its hole in the ceiling (the pole itself is drawn over the open door)
  });
}
function door(open) {
  // the roll-up door: corrugated steel slats, the bottom rail with its handle; open 0..1 how far it has rolled up
  return painted('door', 352, 322, S => {
    for (let y = 0; y < 322; y++) { const r = y % 10; S.tone(0, y, 352, 1, 'steel', (x) => (r === 0 ? 1.2 : r === 1 ? 2 : r < 7 ? 3 : r < 9 ? 4 : 5.2) + (P.noise(x / 30, y / 50, 3) - 0.5) * 0.6); }
    S.tone(0, 312, 352, 10, 'steel', (x, y) => y === 312 ? 1 : 3.6); S.tone(160, 314, 32, 4, 'dark', () => 3);
  });
}
function truckBig() {
  return painted('truckBig', 300, 120, S => {
    const by = 110;
    // the body, the lockers with chrome edges, the white band, gold leaf lettering is drawn later
    S.tone(4, by - 58, 220, 40, 'red', (x, y) => { const yy = y - (by - 58); return (yy < 2 ? 0.8 : yy < 4 ? 1.4 : yy > 36 ? 3.6 : 2.2) + (P.noise(x / 30, y / 8, 1) - 0.5) * 0.3; });
    for (let k = 0; k < 6; k++) { const lx = 70 + k * 25; S.tone(lx, by - 54, 22, 22, 'red', (x, y) => 2.8 + (x === lx ? -1 : 0) + (y === by - 54 ? -1.2 : 0)); S.rect(lx, by - 54, 22, 1, C('steel', 1)); S.rect(lx + 18, by - 44, 2, 5, C('steel', 0)); }
    S.tone(4, by - 30, 220, 6, 'stone', (x, y) => y === by - 30 ? 0 : y === by - 25 ? 1.8 : 0.8);
    for (let x = 8; x < 220; x += 10) for (let k = 0; k < 4; k++) S.px(x + k, by - 29 + k, C('red', 2));
    S.tone(4, by - 24, 220, 6, 'red', () => 3.4); S.tone(4, by - 19, 220, 2, 'steel', (x, y) => y === by - 19 ? 1 : 3);
    // the cab at the front (right): its roof, the windscreen with the street in it, the grille and the lamps
    S.tone(222, by - 84, 70, 66, 'red', (x, y) => (y < by - 81 ? 1 : 2.2) + (x > 286 ? 1.2 : 0));
    S.tone(238, by - 78, 48, 24, 'glass', (x, y) => 3.4 + (y - (by - 78)) * 0.08 - (((x - y) % 17) < 3 ? 1.6 : 0)); S.rect(238, by - 78, 48, 1, C('glass', 1)); S.rect(262, by - 78, 2, 24, C('red', 4));
    S.tone(286, by - 50, 10, 30, 'steel', (x, y) => 1 + ((y & 1) ? 1.4 : 0)); S.tone(284, by - 46, 6, 6, 'lamp', () => 0);
    S.tone(226, by - 52, 30, 28, 'red', (x) => 2.6 + (x === 226 ? -1 : 0)); S.rect(248, by - 40, 6, 2, C('steel', 1));
    S.tone(228, by - 92, 56, 8, 'dark', () => 4); for (let k = 0; k < 6; k++) S.tone(230 + k * 9, by - 91, 7, 5, 'red', () => 1.4);
    // the ladder on its bed over the body, the turntable
    S.tone(30, by - 76, 190, 4, 'steel', (x, y) => y === by - 76 ? 1 : 3); S.tone(30, by - 66, 190, 4, 'steel', (x, y) => y === by - 66 ? 1.4 : 3.6);
    for (let x = 34; x < 220; x += 8) S.tone(x, by - 72, 2, 6, 'steel', () => 2.6);
    S.tone(20, by - 72, 30, 14, 'steel', (x, y) => (y === by - 72 ? 1 : 3) + (x === 20 ? -0.6 : 0));
    // the wheels: tyres, chrome rims with the nuts, the hubs
    for (const wx of [60, 190, 250]) { S.ell(wx, by - 8, 18, 18, (x, y, dx, dy) => C('rubber', 2.6 + dx * 0.4 + dy * 0.6 + bay(x, y) * 0.5)); S.ell(wx, by - 8, 10, 10, (x, y, dx, dy) => C('steel', 1.6 + dx * 0.8 + dy * 0.8 + bay(x, y) * 0.5)); S.ell(wx, by - 8, 4, 4, C('steel', 4)); for (let a = 0; a < 6; a++) S.px(Math.round(wx + Math.cos(a * 1.05) * 7), Math.round(by - 8 + Math.sin(a * 1.05) * 7), C('steel', 4)); S.tone(wx - 22, by - 30, 44, 3, 'red', () => 3.8); }
    S.outline(INK);
  });
}
function station(t, f) {
  const C2 = K(), g = D.g, ring = t < 150, out = Math.max(0, t - 260);
  g.drawImage(stationPic(), 0, 0);
  D.text('LADDER 9', 240, 36, 'm', { a: 'c', s: 4, sh: 'r' });
  // the hanging lamps' light (light: see-through)
  for (const lx of [150, 330]) C2.alpha(0.1, () => { g.fillStyle = BB.PAL.l; g.beginPath(); g.moveTo(lx - 9, 136); g.lineTo(lx + 9, 136); g.lineTo(lx + 70, H - 30); g.lineTo(lx - 70, H - 30); g.closePath(); g.fill(); });
  // inside the bay: the truck (its lights on from 60), rolling out to the right from 260 with Ruby on the back step
  const tx = Math.round(100 + out * out * 0.024 + out * 0.8);
  g.save(); g.beginPath(); g.rect(64, 110, 352, H - 110); g.clip();
  if (tx < 480) {
    const ty = H - 128;
    if (t > 60) C2.alpha(0.22, () => { g.fillStyle = BB.PAL.l; g.beginPath(); g.moveTo(tx + 292, ty + 70); g.lineTo(tx + 470, ty + 30); g.lineTo(tx + 470, ty + 118); g.closePath(); g.fill(); });
    g.drawImage(truckBig(), tx, ty);
    for (let k = 0; k < 6; k++) if (((t >> 2) + k) % 3 === 0) D.rect(tx + 230 + k * 9, ty + 19, 7, 5, (k & 1) ? 'p' : '7');
    window.HookGame.beacon(tx + 256, ty + 14, t, 0);
    if (t >= 110) g.drawImage(rubyFig('step'), tx - 6, ty + 30 + (out ? C2.bob(t, 16, 1) : 0));
    if (out) C2.alpha(C2.pulse(t, 32, 0.3), () => D.text('WEE-OO', tx + 256, ty - 30 + C2.bob(t, 32, 2), 'p', { a: 'c', sh: '0', s: 2 }));
  }
  // the brass pole, Ruby sliding down it (50..90), running to the truck (90..110)
  const rk = C2.inn(C2.k(t, 56, 90));
  D.rect(88, 110, 6, H - 140, 'n'); D.rect(88, 110, 2, H - 140, 'l'); D.rect(93, 110, 1, H - 140, 'o');
  if (t < 90) { if (t > 50) g.drawImage(rubyFig('slide'), 76, Math.round(110 + rk * (H - 190))); if (t > 56 && t < 84) C2.pop('WHEEE', 150, 180 + rk * 120, '7', t - 56, 28, { s: 2 }); }
  else if (t < 110) g.drawImage(rubyFig((t >> 2) & 1 ? 'run0' : 'run1'), Math.round(80 + (t - 90) * 1.8), H - 76);
  if (t > 92 && t < 140) { if (t < 118) C2.pop('BUCKET!', 140, 280, 'l', t - 92, 26, { rise: 8, s: 2 }); }
  // the chief points: GO! GO!
  if (t > 140) { g.drawImage(chiefFig((t >> 4) & 1), 116, H - 80); if (t < 300) C2.pop('GO! GO!', 150, 300, 'l', (t - 140) % 40, Math.min(36, 300 - t + (t - 140) % 40), { squash: 1, s: 3 }); }
  g.restore();
  // the door rolling up over the bay (it is up by 60)
  const up = Math.min(322, t * 5.4); if (up < 322) { g.save(); g.beginPath(); g.rect(64, 110, 352, 322); g.clip(); g.drawImage(door(), 64, 110 - up); g.restore(); }
  // the bell up by the sign, ringing
  g.save(); g.translate(240, 88); g.scale(2, 2); window.HookGame.bell(0, 0, 8, t, ring); g.restore();
  if (ring) { C2.pop('CLANG', 110, 90, 'l', t % 16, 16, { sh: '0', s: 3 }); C2.pop('CLANG', 370, 90, 'l', (t + 8) % 16, 16, { sh: '0', s: 3 }); }
}

// the opening's picture for a scene (480×432), and a warm-up so the first frames do not wait for the painting
function draw(sc, t, f) {
  const g = D.g; g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
  if (sc === 'city') city(t, f); else if (sc === 'match') match(t, f); else station(t, f);
  g.restore();
}
const WARM = [...CITY_STEPS.map(() => cityStep), () => { for (let p = 0; p < 4; p++) matchFig(p, 0); for (let p = 2; p < 4; p++) matchFig(p, 1); }, matchbox, handPic, () => { bugFig(0); bugFig(1); }, stationPic, door, truckBig, () => { for (const p of ['slide', 'run0', 'run1', 'step']) rubyFig(p); chiefFig(0); chiefFig(1); }];
function warm(ms) { const t0 = performance.now(); while (WARM.length && performance.now() - t0 < ms) WARM.shift()(); return !WARM.length; }
window.HookOpening = { draw, warm, W, H };
})();
