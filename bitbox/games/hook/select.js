/* HOOK & LADDER — the mode select (こあ2 2026-12-13「難易度選択画面がやや殺風景なので豪華にテコ入れを」).
   Inside Ladder 9's fire house at night. The red enamel sign at the top says SELECT MODE in gold leaf, with the alarm bell
   that rings whenever the choice changes. Through the arched bay window the city shows tonight's call for that mode
   (EASY: one window smoking on a low block, Ruby's bucket already spraying; NORMAL: a tower with flames on three floors and
   somebody waving; ARCADE: a tall tower roaring, glass falling and a firebug on his rope; TRAINING: the concrete drill
   tower, Chief Gus with his whistle and a straw dummy at a smoke window). The modes are the duty boards on the wall: the
   chosen one is a red enamel plate with gold letters, its stars and the best score, the others narrow brass tags; Ruby
   slides along the brass pole at the left to the chosen board. Choosing: the bell rings hard, the light bar sweeps red
   across the house, Ruby drops down the pole and LADDER 9 — RESPOND! runs over the window. Shared bookkeeping: js/modesel.js.
   Loaded after draw.js / screens.js (their Object.assign would otherwise put the old select screen back). */
(function () {
'use strict';
const SP = window.HookPix.spr;
const { D } = BB, K = BBCard, SL = BBSel;
const G = window.HookGame; if (!G) return;
const { line, hsh, SW, SH } = G._h;
const SC = window.HookScenery, TINTS = G.TINTS;
const GOLD = { fill: ['l', 'm', 'm', 'n', 'n', 'o', 'o'], hi: 'l', ol: 'r', sh: '0', sd: 2 };
const POLE = 16;                                       // the brass pole's x
const WX = 34, WY = 54, WW = 196, WH = 96;             // the bay window
const CX = 34, CW = 196, BIG = 54, SMALL = 22, GAP = 5, CY0 = 158;

const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', l1: 'CONTINUE x 2', l2: 'SLOW FIRE - 1 ROUND', lv: 1 },
  { key: 'normal', board: 'normal', name: 'NORMAL', l1: 'CONTINUE x ' + g.contStock(), l2: 'THE REAL ALARM', lv: 2 },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', l1: 'NO CONTINUE', l2: 'FASTER FLAMES', lv: 3 },
  { key: 'train', name: 'TRAINING', l1: 'LEARN BY PLAYING', l2: G.TUT.length + ' SHORT LESSONS', lv: 0 },
];
const rowY = (i, sel) => CY0 + i * (SMALL + GAP) + (i > sel ? BIG - SMALL : 0);
const rowYf = (cur) => { const i = Math.floor(cur), f = cur - i; return rowY(i, i) + f * (SMALL + GAP); };

// ---- the brick wall of the fire house, baked once
let WALL = null;
function wall() {
  if (WALL) return WALL;
  const c = document.createElement('canvas'); c.width = SW; c.height = SH; const prev = D.g; D.use(c.getContext('2d'));
  D.rect(0, 0, SW, SH, 'e');
  for (let y = 0; y < SH; y += 8) for (let x = ((y >> 3) & 1) * 8 - 8; x < SW; x += 16) {
    const k = hsh(x, y); D.rect(x + 1, y + 1, 14, 6, k < 0.25 ? 'f' : k < 0.8 ? 'd' : 'c'); if (k > 0.9) D.rect(x + 3, y + 2, 4, 1, 'c');
  }
  K.dim(SW, SH, '1', 7);
  // the wainscot under the boards and the floor
  D.rect(0, SH - 12, SW, 12, 'f'); D.rect(0, SH - 12, SW, 1, 'F'); for (let x = 0; x < SW; x += 20) D.rect(x, SH - 11, 1, 11, '1');
  D.use(prev); return (WALL = c);
}

// a little building in the window: x, floors, width; the fires in windows (set of 'floor,col')
function block(x, y0, nf, nc, burn, f, skin) {
  const w = nc * 14 + 6, top = y0 - nf * 14 - 4;
  D.rect(x, top, w, y0 - top, skin === 'drill' ? '9' : 'd'); D.rect(x, top, w, 2, skin === 'drill' ? '8' : 'c'); D.rect(x + w - 2, top, 2, y0 - top, skin === 'drill' ? '3' : 'e');
  for (let r = 0; r < nf; r++) for (let c = 0; c < nc; c++) {
    const wx = x + 5 + c * 14, wy = y0 - (r + 1) * 14, k = burn(r, c);
    if (k > 0) { D.rect(wx, wy, 8, 9, k > 1 ? 'n' : 'r'); SC.flame(wx - 1, wy + 9, 10, 8 + k * 6, f, r * 7 + c, 0.5 + k * 0.25); }
    else D.rect(wx, wy, 8, 9, hsh(r + nf, c) < 0.3 ? 'm' : '1');
  }
  return { w, top };
}
// the truck's ladder rising from the bottom left to the bucket at (bx, by), Ruby in it
function ladder(x0, y0, bx, by, spray, t, tx, ty) {
  for (let s = 0; s <= 1; s += 0.025) { const x = x0 + (bx - 6 - x0) * s, y = y0 - (y0 - by) * s; D.px(x - 1, y, '8'); D.px(x + 1, y + 1, '8'); if (Math.round(s * 40) % 3 === 0) D.px(x, y, '9'); }
  SP(spray ? 'rubyS' : 'ruby', bx - 6, by - 24); D.rect(bx - 10, by - 12, 20, 11, 'q'); D.rect(bx - 10, by - 7, 20, 2, '7'); D.rect(bx - 11, by - 14, 22, 1, '8');
  if (spray) for (let i = 0; i < 12; i++) { const q = ((i * 9 + t * 3) % 60) / 60, x = bx + 6 + (tx - bx - 6) * q, y = by - 16 + (ty - by + 16) * q - Math.sin(q * Math.PI) * 10; D.rect(x, y, 2, 2, i & 1 ? 'x' : '7'); }
}

// tonight's call through the window, per mode
function scene(i, t, f) {
  const x0 = WX, y0 = WY, gy = y0 + WH - 8, g = D.g;
  SC.sky({ skin: i === 3 ? 'lab' : 'brick' }, 0, f, y0 - 40, y0 + WH + 60);
  // the far skyline
  for (let k = 0; k < 14; k++) { const h = 10 + hsh(k, 3) * 26, bx = x0 + k * 15 - 4; D.rect(bx, gy - h, 14, h, '2'); if (hsh(k, 5) < 0.5) D.rect(bx + 4, gy - h + 5, 2, 2, (f >> 5) + k & 3 ? 'H' : 'm'); }
  D.rect(x0, gy, WW, 8, '1'); D.rect(x0, gy, WW, 1, '9'); for (let x = x0 + ((f >> 1) % 12); x < x0 + WW; x += 12) D.rect(x, gy + 4, 6, 1, 'm');
  if (i === 0) {
    // EASY: a low block, one window smoking, the bucket already on it
    const b = block(x0 + 104, gy, 3, 4, (r, c) => (r === 1 && c === 1 ? (Math.sin(t / 40) > -0.2 ? 1 : 0) : 0), f);
    SC.puff(x0 + 128, gy - 40 - (t % 60) * 0.3, 4 + (t % 60) / 15, '3', 0.4);
    ladder(x0 + 14, gy + 6, x0 + 92 + Math.sin(t / 50) * 3, gy - 22, true, t, x0 + 126, gy - 24);
    SP((f >> 4) & 1 ? 'vicA' : 'vicB', x0 + 104 + 5 + 3 * 14 - 1, gy - 2 * 14 - 2, { tint: TINTS[2] });
  } else if (i === 1) {
    // NORMAL: a tower, flames on three floors, someone waving at the top; the ladder climbs
    const b = block(x0 + 96, gy, 6, 5, (r, c) => ((r === 1 && c === 3) || (r === 3 && c === 1) || (r === 4 && c === 4) ? 1 + ((f >> 4) + r & 1) * 0.6 : 0), f);
    const up = 0.5 + 0.5 * Math.sin(t / 60), by = gy - 26 - up * 40;
    ladder(x0 + 14, gy + 6, x0 + 84, by, up < 0.6, t, x0 + 96 + 5 + 14 + 4, gy - 2 * 14 + 2);
    SP((f >> 3) & 1 ? 'vicA' : 'vicB', x0 + 96 + 5 + 2 * 14 - 2, gy - 6 * 14 - 4, { tint: TINTS[3] });
    if ((t >> 4) & 1) D.text('HELP!', x0 + 96 + 2 * 14 + 2, gy - 6 * 14 - 14, '7', { a: 'c', sh: '0' });
  } else if (i === 2) {
    // ARCADE: a tall tower roaring, glass coming down, a firebug on his rope at the roof
    const b = block(x0 + 92, gy + 4, 7, 6, (r, c) => (hsh(r, c + 2) < 0.45 ? 1 + hsh(r + 9, c) : 0), f);
    for (let k = 0; k < 6; k++) { const q = ((t * 1.4 + k * 31) % 90) / 90, x = x0 + 96 + hsh(k, 1) * 80 + q * 8, y = b.top + 10 + q * q * (gy - b.top - 10); D.rect(x, y, 2, 2, k & 1 ? 'x' : '6'); D.px(x + 1, y - 1, '7'); }
    const ry = b.top + 14 + Math.sin(t / 25) * 6; line(x0 + 140, b.top - 10, x0 + 140, ry, 'E'); SP((t >> 4) & 1 ? 'bug' : 'bugF', x0 + 134, ry);
    ladder(x0 + 14, gy + 6, x0 + 82 + Math.sin(t / 30) * 4, gy - 48 + Math.sin(t / 22) * 6, true, t, x0 + 104, gy - 4 * 14);
    for (let k = 0; k < 4; k++) K.dith(x0, y0 + k * 6, WW, 6, 'r', 8 - k * 2);
  } else {
    // TRAINING: the drill tower, a straw dummy at the smoke window, the chief blowing his whistle
    const b = block(x0 + 112, gy, 5, 3, () => 0, f, 'drill');
    SC.puff(x0 + 112 + 5 + 14 + 4, gy - 3 * 14 - 6 - (t % 80) * 0.2, 5, '8', 0.35);
    const dx = x0 + 112 + 5 + 14, dy = gy - 3 * 14; D.rect(dx + 1, dy + 1, 6, 8, 'F'); D.rect(dx + 2, dy - 2, 4, 4, 'm'); D.px(dx + 3, dy - 1, '0');
    SP('chief', x0 + 54, gy - 16);
    if ((t % 60) < 20) { D.text('PHWEET!', x0 + 60, gy - 30, '7', { a: 'c', sh: '0' }); for (let k = 0; k < 3; k++) D.px(x0 + 70 + k * 3, gy - 12 - k, 'x'); }
    // cones on the yard
    for (let k = 0; k < 3; k++) { const cx = x0 + 18 + k * 18; D.rect(cx, gy - 5, 5, 5, 'n'); D.rect(cx + 1, gy - 7, 3, 2, 'n'); D.rect(cx, gy - 3, 5, 1, '7'); }
    ladder(x0 + 84, gy + 6, x0 + 104, gy - 30 - Math.abs(Math.sin(t / 50)) * 14, false, t, 0, 0);
  }
}

// the arched bay window: brick arch, white frame with mullions, the glass glint
function bayWindow(t) {
  D.rect(WX - 7, WY - 7, WW + 14, WH + 14, 'f');
  for (let x = WX - 6; x < WX + WW + 6; x += 6) D.rect(x, WY - 7, 5, 5, ((x - WX) / 6) & 1 ? 'c' : 'd');
  D.frame(WX - 2, WY - 2, WW + 4, WH + 4, 'D'); D.frame(WX - 1, WY - 1, WW + 2, WH + 2, 'E');
  D.rect(WX + WW / 2 - 1, WY, 2, WH, 'E'); D.rect(WX, WY + 32, WW, 1, 'E');
  // a glint that slides over the glass
  const gx = WX + ((t * 1.2) % (WW + 80)) - 40; for (let k = 0; k < 18; k++) { const xx = gx + k, yy = WY + 2 + k * 2; if (xx > WX && xx < WX + WW - 4 && yy < WY + WH - 2) D.rect(xx, yy, 3, 1, '6'); }
  D.rect(WX - 9, WY + WH + 6, WW + 18, 3, 'E'); D.rect(WX - 9, WY + WH + 9, WW + 18, 1, '9');
}

// Ruby on the pole (hands on the brass, the friction sparks when she slides)
function rubyPole(y, moving, t) {
  SP('ruby', POLE - 9, Math.round(y) - 6, { flip: true });
  D.rect(POLE - 2, Math.round(y) + 3, 4, 2, 'b');
  if (moving) for (let k = 0; k < 3; k++) D.px(POLE + (k - 1) * 3, Math.round(y) + 12 + ((t + k * 2) % 5), k & 1 ? 'l' : 'n');
}

SL.install(G, {
  goLen: 60, rec: 'hook',
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'arcade'][i]); if (g.onStart) g.onStart(); },
  draw(g, st) {
    const S = g.S, t = st.t, f = S.frame, go = st.go, gf = st.gf, gg = D.g, rows = st.rows, sel = st.sel;
    D.g.drawImage(wall(), 0, 0);
    // ---- the brass pole, down through a hole in the floor
    D.rect(POLE - 2, 0, 4, SH - 12, 'n'); D.rect(POLE - 2, 0, 1, SH - 12, 'l'); D.rect(POLE + 1, 0, 1, SH - 12, 'o');
    for (let y = (t * 2) % 40; y < SH; y += 40) D.px(POLE - 1, y, '7');
    D.rect(POLE - 9, SH - 13, 18, 3, '0');
    // ---- the window and tonight's call
    bayWindow(t);
    gg.save(); gg.beginPath(); gg.rect(WX, WY, WW, WH); gg.clip();
    scene(sel, t, f);
    if (st.since < 10) K.dim(SW, SH, '0', 16 * (1 - st.since / 10), WY, WY + WH);
    if (go) {
      // LADDER 9 — RESPOND! runs over the window on a ticker
      const ty = WY + WH / 2 - 7; D.rect(WX, ty, WW, 15, '0'); D.rect(WX, ty, WW, 1, 'p'); D.rect(WX, ty + 14, WW, 1, 'p');
      const msg = ' LADDER 9 ★ RESPOND! ★', w = D.tw(msg) + 8, x0 = WX + WW - (gf * 3.2) % w;
      for (let x = x0 - w; x < WX + WW; x += w) D.text(msg, Math.round(x), ty + 4, (gf >> 2) & 1 ? 'l' : 'n', { sh: false });
    }
    gg.restore();
    D.rect(WX + WW / 2 - 1, WY, 2, WH, 'E');
    // ---- the sign on its chains, the bell ringing when the choice changes (and hard on GO)
    const sw = 150, sh = 34, sx = (SW - sw) / 2 + 10, drop = K.bounce(K.k(t, 0, 24)), sy = Math.round(10 - (1 - drop) * 60);
    const rang = st.since < 22 || (go && gf < 40);
    g.chain(sx + 22, 0, sy); g.chain(sx + sw - 22, 0, sy);
    g.enamel(sx, sy, sw, sh);
    K.big('SELECT MODE', sx + sw / 2, sy + 10, Object.assign({ s: 2, sp: -2, a: 'c' }, GOLD));
    g.bell(sx - 16, sy + 17, 9, t, rang);
    // ---- the duty boards
    rows.forEach((r, i) => {
      const on = i === sel, e = st.enter(i), y = rowY(i, sel);
      let x = CX + Math.round((1 - e) * 220);
      if (go && !on) x += Math.round(K.inn(K.k(gf, 4, 24)) * 220);
      if (x > SW) return;
      // the hook it hangs from
      D.rect(x + CW / 2 - 1, y - 4, 2, 4, '8');
      if (on) {
        const pk = K.back(st.pop), h = BIG, sc = 0.92 + 0.08 * pk;
        gg.save(); gg.translate(x + CW / 2, y + h / 2); gg.scale(sc, sc); gg.translate(-(x + CW / 2), -(y + h / 2));
        g.enamel(x, y, CW, h);
        if (go && (gf >> 2) & 1) K.dim(SW, SH, 'p', 6, y, y + h);
        K.big(r.name, x + 12, y + 9, Object.assign({ s: 2, sp: -2 }, GOLD));
        D.text(r.l1, x + 12, y + 29, 'D', { sh: 'r' }); D.text(r.l2, x + 12, y + 39, 'G', { sh: 'r' });
        if (r.lv) SL.stars(x + CW - 35, y + 8, r.lv, 3, 'l', 'r');
        else SL.icon(st.done ? 'check' : 'book', x + CW - 18, y + 9, st.done ? 'C' : 'l', 'r');
        const b = r.board ? st.best(i) : 0; if (b) D.text('HI ' + D.num(b, 7), x + CW - 11, y + 19, 'l', { a: 'r', sh: 'r' });
        SL.shine(x + 2, y + 2, CW - 4, h - 4, t, 'p', 110, 5);
        gg.restore();
      } else {
        // a brass tag with the name stamped in
        SL.box(x + 18, y, CW - 36, SMALL, 'F', 'E', '9', '0');
        D.rect(x + 22, y + 4, CW - 44, SMALL - 8, 'f');
        D.text(r.name, x + CW / 2, y + 7, 'n', { a: 'c', sh: '0' });
        if (r.lv) for (let k = 0; k < r.lv; k++) D.px(x + 28 + k * 4, y + 10, 'm');
        D.rect(x + 20, y + 2, 2, 2, '8'); D.rect(x + CW - 22, y + 2, 2, 2, '8');
      }
    });
    // ---- Ruby on the pole: slides to the chosen board, drops out of sight on GO
    const moving = st.since < 10;
    let ry = rowYf(st.cur) + BIG / 2 - 10;
    if (go) ry += K.inn(K.k(gf, 8, 34)) * 200;
    if (ry < SH) rubyPole(ry, moving || (go && gf > 8), t);
    // ---- GO: the light bar sweeps red over the whole house
    if (go) {
      const ph = Math.sin(gf * 0.5); if (ph > 0.3) K.dim(SW, SH, 'p', Math.round(3 * ph));
      g.beacon(24, 6, gf * 2, 0); g.beacon(SW - 24, 6, gf * 2, Math.PI);
      if (gf > 44) K.dim(SW, SH, '0', Math.round(16 * K.k(gf, 44, 60)));
    } else SL.hint(SW / 2 + 8, SH - 10, '7', t, 'A / START = GO', 'f');
    if (S.tutDone > 0) { S.tutDone--; g.banner('TRAINING CLEAR!', 'm', -10); }
  },
});
})();
