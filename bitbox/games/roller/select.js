/* ROLLER BLAZE — the mode select (こあ2 2026-12-13「難易度選択画面がやや殺風景なので豪華にテコ入れを」).
   Rikka's boombox on the curb at sunset: two tape decks, DECK A = NORMAL and DECK B = ARCADE. The chosen deck's door
   glows with its tape turning, the LCD shows the mode and its best, the speakers thump to the beat and the EQ bars dance.
   Down on the road Rikka skates through what the mode throws at her (the punks, or the Dust Devils' bikes and a charging
   bull). Choosing: the PLAY key goes down, the speakers boom, Rikka spins and blasts off right, and a pink diagonal wipe
   takes it into the stage card. Shared bookkeeping: js/modesel.js. */
(function () {
'use strict';
const { D } = BB, K = BBCard, SL = BBSel;
const G = BB.GAMES.find(g => g.id === 'roller'); if (!G) return;
const W = 320, H = 240;
const BX = 22, BY = 36, BW = 276, BH = 132;   // the boombox body
const LX = 104, LY = 46, LW = 112, LH = 50;   // its LCD
const DY = 104, DW = 52, DH = 44;             // the decks

const ROWS = g => [
  { key: 'normal', board: 'normal', name: 'NORMAL', deck: 'A', l1: 'CONTINUES', l2: 'ALLOWED', c: 'x', c2: 'y', lv: 2 },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', deck: 'B', l1: 'NO CONTINUE', l2: 'HEROES TOP 10', c: 'p', c2: 'q', lv: 3 },
];

function speaker(cx, cy, r, beat) {
  K.disc(cx, cy, r + 3, '1'); K.disc(cx, cy, r + 2, '3'); K.ring(cx, cy, r + 2, '4');
  for (let y = -r; y <= r; y += 3) { const w = Math.round(Math.sqrt(r * r - y * y)); for (let x = -w; x <= w; x += 3) D.px(cx + x, cy + y, '2'); }
  const p = Math.round(beat * 3);
  K.disc(cx, cy, r * 0.55 + p, '1'); K.disc(cx, cy, r * 0.5 + p, '2'); K.ring(cx, cy, r * 0.5 + p, 't'); K.disc(cx, cy, 5 + p * 0.5, '4'); D.px(cx - 2, cy - 2, '6');
}

function deck(x, y, r, on, t, spin, door) {
  D.rect(x, y, DW, DH, '1'); D.frame(x, y, DW, DH, on ? r.c : '3'); D.rect(x + 1, y + 1, DW - 2, 1, on ? '6' : '2');
  // the window with the cassette in it
  const wx = x + 4, wy = y + 4, ww = DW - 8, wh = 26;
  D.rect(wx, wy, ww, wh, on ? 'I' : '0');
  if (door > 0) {
    D.rect(wx + 2, wy + 3, ww - 4, wh - 6, on ? '2' : '1');
    D.rect(wx + 4, wy + 4, ww - 8, 7, on ? r.c : '3'); D.text(r.name.slice(0, 3), wx + ww / 2, wy + 4, on ? '1' : '2', { a: 'c', sh: false });
    for (const rx of [wx + 13, wx + ww - 13]) { K.disc(rx, wy + 17, 4, on ? 'D' : '9'); K.disc(rx, wy + 17, 2, '1'); const a = spin; D.px(rx + Math.round(Math.cos(a) * 3), wy + 17 + Math.round(Math.sin(a) * 3), on ? 'D' : '9'); D.px(rx - Math.round(Math.cos(a) * 3), wy + 17 - Math.round(Math.sin(a) * 3), on ? 'D' : '9'); }
    if (on) K.dith(wx, wy, ww, wh, r.c, 2);
  }
  D.frame(wx, wy, ww, wh, on ? '6' : '2');
  // DECK A / B
  D.text('DECK ' + r.deck, x + DW / 2, y + DH - 10, on ? r.c : '3', { a: 'c', sh: false });
}

SL.install(G, {
  goLen: 54,
  rows: ROWS,
  pick(g, i) { g.newGame(i ? 'arcade' : 'normal'); if (g.onStart) g.onStart(); },
  draw(g, st) {
    const t = st.t, go = st.go, gg = D.g, rows = st.rows, r = rows[st.sel];
    g.drawBackdrop(t);
    const beat = Math.max(0, 1 - ((t % 30) / 10)) * (go ? 2 : 1);
    // ---- title: chrome italic with a hot pink rim
    const tk = K.out(K.k(t, 0, 14));
    K.big('SELECT MODE', W / 2 - Math.round((1 - tk) * 200), 8, { s: 2, fill: ['7', '6', 'x', 'y', 'z', 'u', 't'], ol: 'u', ol2: '1', ital: 4, a: 'c' });
    for (let i = 0; i < 4; i++) D.rect(((i * 83 + t * 5) % 360) - 40, 12 + i * 4, 18 + (i % 2) * 10, 1, i & 1 ? 't' : 'p');
    // ---- the boombox
    const ek = K.out(K.k(t, 2, 18)), oy = Math.round((1 - ek) * 200) + Math.round(beat * 1);
    gg.save(); gg.translate(0, oy);
    // handle
    D.rect(BX + 70, BY - 12, BW - 140, 4, '3'); D.rect(BX + 70, BY - 12, BW - 140, 1, '5'); D.rect(BX + 70, BY - 12, 4, 12, '3'); D.rect(BX + BW - 74, BY - 12, 4, 12, '3');
    D.rect(BX + 2, BY + 2, BW, BH, '0');
    D.rect(BX, BY, BW, BH, '2'); D.rect(BX, BY, BW, 2, '4'); D.rect(BX, BY + BH - 2, BW, 2, '1');     for (let x = BX + 4; x < BX + BW - 4; x += 4) D.px(x, BY + 6, '3');
    D.text('BLAZE BOX', BX + 44, BY + BH - 14, 't', { a: 'c', sh: '1' }); D.text('STEREO', BX + BW - 44, BY + BH - 14, '5', { a: 'c', sh: false });
    // speakers (they thump on the beat)
    speaker(BX + 44, BY + 58, 30, beat); speaker(BX + BW - 44, BY + 58, 30, beat);
    // the LCD: mode, what it means, the best
    D.rect(LX - 2, LY - 2, LW + 4, LH + 4, '1'); D.rect(LX, LY, LW, LH, 'I'); for (let y = LY + 1; y < LY + LH; y += 2) D.rect(LX, y, LW, 1, 'H');
    const sw = st.since < 10;
    if (!sw || (st.since >> 1) & 1) {
      K.big(r.name, LX + LW / 2, LY + 4, { s: 2, fill: [r.c, r.c, '7', r.c2], ol: '1', ital: 2, a: 'c' });
      D.text(r.l1, LX + LW / 2, LY + 21, '7', { a: 'c', sh: false }); D.text(r.l2, LX + LW / 2, LY + 30, r.key === 'arcade' ? 's' : 'B', { a: 'c', sh: false });
      SL.icon('crown', LX + 6, LY + 40, 'm', 'n'); D.text(SL.num(st.best(st.sel)), LX + 16, LY + 40, 'm', { sh: false });
      SL.stars(LX + LW - 6 - r.lv * 8, LY + 40, r.lv, r.lv, 'l', '3');
    }
    // EQ bars beside the LCD
    for (let k = 0; k < 6; k++) { const h = 4 + Math.round((Math.sin(t / 5 + k * 1.3) * 0.5 + 0.5) * 12 * (0.6 + beat * 0.4)); for (let y = 0; y < h; y += 2) D.rect(LX - 14 + (k > 2 ? LW + 22 : 0) + (k % 3) * 4, LY + LH - y, 3, 1, y > 12 ? 'p' : y > 7 ? 'm' : 'B'); }
    // the decks: the chosen one's door lit, its tape turning
    rows.forEach((rr, i) => {
      const on = i === st.sel, e = st.enter(i), x = LX + 2 + i * (DW + 4), y = DY + Math.round((1 - e) * 60);
      deck(x, y, rr, on, t, on ? t / (go ? 2 : 5) : 0, 1);
      if (on && !go) { const ay = y - 6 + ((t >> 3) & 1); for (let k = 0; k < 4; k++) D.rect(x + DW / 2 - 3 + k, ay + k, 7 - k * 2, 1, rr.c); }
    });
    // the keys under the decks: PLAY goes down when chosen
    const keys = ['<<', 'PLAY', '>>', 'STOP'];
    keys.forEach((k2, i) => { const kx = LX + 2 + i * 28, ky = DY + DH + 4, down = k2 === 'PLAY' && go; D.rect(kx, ky + (down ? 2 : 0), 26, 9 - (down ? 2 : 0), down ? 'p' : '3'); D.rect(kx, ky + (down ? 2 : 0), 26, 1, down ? 's' : '4'); D.text(k2 === 'PLAY' ? 'PLAY' : k2, kx + 13, ky + 1 + (down ? 2 : 0), down ? '7' : '6', { a: 'c', sh: false }); });
    gg.restore();
    // music notes popping out of the speakers on the boom
    if (go) for (let k = 0; k < 6; k++) { const ph = (st.gf * 2 + k * 9) % 40, side = k & 1, x = (side ? BX + BW - 44 : BX + 44) + (side ? 1 : -1) * ph * 1.2, y = BY + 58 - ph * 1.3 + oy; D.rect(x, y, 2, 2, k % 3 ? 't' : 'x'); D.rect(x + 1, y - 5, 1, 5, k % 3 ? 't' : 'x'); D.rect(x + 1, y - 5, 3, 1, k % 3 ? 't' : 'x'); }
    // ---- the road: Rikka skates through the mode's trouble
    {
      const ry = 196, cyc = per => (t % per) / per;
      if (!go) {
        const u = cyc(r.key === 'arcade' ? 160 : 220), x = -20 + u * 360;
        const jump = r.key === 'arcade' ? (t % 60) < 22 : (t % 90) < 20, jy = jump ? Math.round(Math.sin(((t % (r.key === 'arcade' ? 60 : 90)) / 22) * Math.PI) * 14) : 0;
        D.spr(jump ? 'rk_jump' : ['rk_skate0', 'rk_skate1', 'rk_skate2'][(t >> 3) % 3], x, ry - 24 - jy);
        if (r.key === 'normal') { D.spr((t >> 3) & 1 ? 'punk0' : 'punk1', x + 70 - (t % 40), ry - 24, { flip: true }); D.spr('cone', ((x + 140) % 360) - 20, ry - 10); }
        else { D.spr((t >> 2) & 1 ? 'biker0' : 'biker1', x - 50, ry - 24); D.spr((t >> 2) & 1 ? 'bull0' : 'bull1', 320 - ((t * 2.4) % 400), ry - 24, { flip: true }); for (let k = 0; k < 4; k++) D.rect(x - 60 - k * 9, ry - 6 + (k & 1), 6, 1, '8'); }
      } else {
        const f = st.gf, x = 140 + (f > 22 ? (f - 22) * (f - 22) * 0.6 : 0);
        D.spr(f < 22 ? ((f >> 2) & 1 ? 'rk_cheer' : 'rk_tuck') : 'rk_tuck', x, ry - 24);
        if (f > 22) for (let k = 0; k < 6; k++) D.rect(x - 14 - k * 10, ry - 20 + k * 3, 10, 1, k & 1 ? 't' : 'x');
      }
    }
    if (!go) SL.hint(W / 2, 228, '7', t, 'A / START = GO', 'u');
    // ---- the pink diagonal wipe
    if (go) { const k = K.inn(K.k(st.gf, 30, 54)), x = -120 + k * 560; gg.save(); gg.beginPath(); gg.moveTo(x, 0); gg.lineTo(x - 120, H); gg.lineTo(-200, H); gg.lineTo(-200, 0); gg.closePath(); gg.clip(); D.rect(0, 0, W, H, '1'); gg.restore(); for (let y = 0; y < H; y++) D.rect(x - y / 2, y, 3, 1, 'p'); }
  },
});
})();
