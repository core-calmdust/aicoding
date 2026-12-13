/* ぺったんたたん！ — the mode select (こあ2 2026-12-13「難易度選択画面がやや殺風景なので豪華にテコ入れを」).
   The jungle at night under the moon: the modes are plank boards hanging on vines (the chosen one turns to sunlit planks in
   a bamboo frame and sways), Tsukimi climbs a vine up and down beside them to the chosen board, and a bamboo-framed
   peephole at the right shows what that mode is like (fireflies and a lazy wisp, a spider and a tanuki, the hopping
   umbrella ghost, Kurobane drilling her on the vines). Choosing: the Mochi King's round seal says GO, the board swings,
   Tsukimi shins up out of sight and the night fades into the stage card. Shared bookkeeping: js/modesel.js. */
(function () {
'use strict';
const { D } = BB, K = BBCard, SL = BBSel;
const G = BB.GAMES.find(g => g.id === 'tatan'); if (!G) return;
const W = 320, H = 240;
const BX = 34, BW = 172, BH = 40, BG = 4, BY0 = 36;   // the boards
const VX = 222, VY = 44, VW = 90, VH = 112;           // the peephole
const LX = 14;                                         // Tsukimi's vine

let TUTN = 0;
const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', ic: 'heart', l1: 'CONTINUE x 2', l2: 'GENTLE YOKAI 1 ROUND', lv: 1 },
  { key: 'normal', board: 'normal', name: 'NORMAL', ic: 'heart', l1: 'CONTINUE x ' + g.contStock(), l2: 'CONTINUES GROW TO 2', lv: 2 },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', ic: 'skull', l1: 'NO CONTINUE', l2: '+ KASA-OBAKE', lv: 3 },
  { key: 'tut', name: 'TUTORIAL', ic: 'book', l1: (TUTN || (TUTN = SL.tutCount(g))) + ' SHORT LESSONS', l2: 'LEARN BY PLAYING', lv: 0 },
];
const vineCol = (x, y0, y1, ph) => { for (let y = y0; y < y1; y++) { D.rect(x, y, 2, 1, ((y + ph) >> 2) & 1 ? 'i' : 'h'); if ((y + ph) % 11 === 0) { D.rect(x + 2, y - 1, 4, 2, 'g'); D.px(x + 5, y - 2, 'h'); } if ((y + ph) % 11 === 6) { D.rect(x - 4, y, 4, 2, 'h'); D.px(x - 5, y + 1, 'g'); } } };

// the peephole's little scene (clipped). gy: the ground line
function scene(g, i, t) {
  const x0 = VX, y0 = VY, gy = y0 + VH - 14;
  D.rect(x0, y0, VW, VH, '1'); K.dith(x0, y0, VW, 50, '2', 8);
  K.disc(x0 + 66, y0 + 22, 12, 'E'); K.disc(x0 + 65, y0 + 21, 11, 'D');
  for (let k = 0; k < 4; k++) { const bx = x0 + 6 + k * 24; D.rect(bx, y0, 4, VH, 'k'); for (let y = y0 + 8 + k * 5; y < gy; y += 16) D.rect(bx - 1, y, 6, 1, 'j'); }
  D.rect(x0, gy, VW, 14, 'j'); D.rect(x0, gy, VW, 1, 'h'); for (let x = x0; x < x0 + VW; x += 6) D.px(x + 2, gy - 1, 'i');
  const cyc = per => (t % per) / per;
  if (i === 0) {
    // EASY: Tsukimi strolls among fireflies; a sleepy wisp floats along
    for (let k = 0; k < 7; k++) { const fx = x0 + (k * 29 + Math.sin(t / 30 + k) * 8) % VW, fy = y0 + 40 + (k * 17) % 50 + Math.sin(t / 19 + k) * 5; if (((t >> 3) + k) % 4) D.px(fx, fy, 'g'); }
    const u = cyc(360), x = x0 - 16 + u * (VW + 32);
    D.spr((t >> 4) & 1 ? 'py_run1' : 'py_run3', x, gy - 16);
    D.spr((t >> 5) & 1 ? 'wisp0' : 'wisp1', x - 30, gy - 30 + Math.sin(t / 24) * 3, { a: 0.85 });
  } else if (i === 1) {
    // NORMAL: hand over hand along a vine, a spider drops on its thread, a tanuki prowls below
    const vy = y0 + 34;
    for (let x = x0; x < x0 + VW; x++) D.px(x, vy + Math.round(Math.sin((x - x0) / 14) * 2), (x >> 2) & 1 ? 'h' : 'i');
    const u = cyc(220), x = x0 - 14 + u * (VW + 28);
    D.spr((t >> 3) & 1 ? 'py_hang0' : 'py_hang1', x, vy - 2);
    const sy = y0 + 20 + Math.abs(Math.sin(t / 30)) * 50, sx = x0 + 58; D.rect(sx + 7, y0, 1, sy - y0, '8'); D.spr((t >> 3) & 1 ? 'spider0' : 'spider1', sx, sy);
    D.spr((t >> 3) & 1 ? 'tanuki0' : 'tanuki1', x0 + VW - 10 - ((t * 0.8) % (VW + 20)), gy - 16, { flip: true });
  } else if (i === 2) {
    // ARCADE: the umbrella ghost hops after her, the oni stomps in
    const u = cyc(200), x = x0 - 16 + u * (VW + 56);
    D.spr(['py_run0', 'py_run1', 'py_run2', 'py_run3'][(t >> 2) & 3], x, gy - 16);
    D.spr((t >> 3) & 1 ? 'kasa0' : 'kasa1', x - 26, gy - 16 - Math.abs(Math.sin(t / 9)) * 16);
    D.spr((t >> 4) & 1 ? 'oni0' : 'oni1', x - 58, gy - 32);
    if ((t >> 3) & 1) D.text('!', x + 5, gy - 30, 'p', { sh: '1' });
  } else {
    // TUTORIAL: Kurobane taps a sign while Tsukimi practises climbing up and down a vine
    const vx = x0 + 30; vineCol(vx, y0, gy, 0);
    const ph = (t % 120) / 120, cy = gy - 20 - Math.sin(ph * Math.PI * 2) * 30 - 30;
    D.spr((t >> 3) & 1 ? 'py_climb0' : 'py_climb1', vx - 7, cy);
    D.spr((t >> 4) & 1 ? 'tg_idle0' : 'tg_idle1', x0 + 58, gy - 24, { flip: true });
    D.rect(x0 + 52, gy - 44, 30, 16, 'e'); D.rect(x0 + 53, gy - 43, 28, 14, 'c'); D.rect(x0 + 66, gy - 28, 2, 14, 'f');
    D.text((t >> 5) & 1 ? 'UP' : 'DN', x0 + 67, gy - 39, (t >> 3) & 1 ? 'D' : 'a', { a: 'c', sh: 'f' });
  }
}

SL.install(G, {
  rec: 'tatan', goLen: 52,
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'arcade'][i]); if (g.onStart) g.onStart(); },
  draw(g, st) {
    const t = st.t, go = st.go, gg = D.g, rows = st.rows;
    // ---- the jungle at night: sky, moon, bamboo and canopy silhouettes, fireflies, falling leaves
    D.rect(0, 0, W, H, '1'); K.dim(W, H, '2', 9, 0, 120);
    for (let i = 0; i < 40; i++) { const x = (i * 97 + 13) % 320, y = (i * 61 + 7) % 120; if (((t >> 4) + i) % 7) D.px(x, y, i % 3 ? '3' : '5'); }
    K.disc(176, 30, 22, '3'); K.disc(176, 30, 17, 'E'); K.disc(175, 29, 16, 'D'); K.disc(170, 25, 3, 'E'); K.disc(181, 34, 2, 'E');
    for (let i = 0; i < 9; i++) { const x = 4 + i * 38 + (i * 13) % 11, h = 150 + (i * 29) % 60; D.rect(x, H - h, 5, h, 'k'); for (let y = H - h + 10; y < H; y += 18) D.rect(x - 1, y, 7, 1, 'j'); }
    for (let x = 0; x < W; x += 2) { const y = 6 + Math.round(Math.sin(x / 11) * 4 + Math.sin(x / 4) * 2); D.rect(x, 0, 2, y, 'k'); }
    for (let x = 0; x < W; x += 2) { const y = 222 + Math.round(Math.sin(x / 13) * 4 + Math.sin(x / 5) * 2); D.rect(x, y, 2, H - y, 'k'); }
    for (let i = 0; i < 14; i++) { const x = (i * 59 + Math.sin(t / 30 + i) * 20 + 400) % 320, y = 120 + (i * 37) % 90 + Math.sin(t / 19 + i * 2) * 8; if (((t >> 3) + i) % 5) D.px(x, y, 'g'); }
    g.leaves(t, 8, 3);
    // ---- title: wooden letters hopping on, on a vine-hung strip
    K.big('SELECT MODE', BX + BW / 2, 12, { s: 2, sp: -1, fill: ['7', 'D', 'D', 'a', 'a', 'G', 'b'], ol: 'f', sh: 'e', sd: 1, a: 'c', fx: i => { const k = K.k(t, i * 2, 10 + i * 2); return k <= 0 ? { hide: 1 } : k < 1 ? { dy: -Math.sin(k * Math.PI) * 10 } : null; } });
    // ---- Tsukimi's vine and the boards on theirs
    vineCol(LX + 2, 0, H, 0);
    rows.forEach((r, i) => {
      const on = i === st.sel, e = st.enter(i), drop = Math.round((1 - e) * -(BY0 + i * (BH + BG) + 60));
      let y = BY0 + i * (BH + BG) + drop, sway = 0;
      if (on) sway = Math.round(K.swing(st.since === 999 ? t : st.since, 34, 26) * 3 + Math.sin(t / 40) * 1);
      if (go && on) sway = Math.round(K.swing(st.gf, 20, 30) * 6);
      if (go && !on) y += Math.round(K.inn(K.k(st.gf, 2, 24)) * 260);
      const x = BX + sway;
      if (y + BH < 0 || y > H) return;
      // the cords up to the canopy
      { const top = i === 0 ? 0 : y - BG - 6; for (const vx of [x + 22, x + BW - 23]) for (let yy = Math.max(0, top); yy < y + 5; yy++) D.rect(Math.round(vx - sway * (y + 5 - yy) / Math.max(1, y + 5 - top)), yy, 2, 1, (yy >> 2) & 1 ? 'i' : 'h'); }
      if (on) {
        g.plankBoard(x, y, BW, BH, i);
        SL.shine(x + 1, y + 4, BW - 2, BH - 8, t, 'b', 110, 4);
        D.text(r.name, x + 10, y + 7, 'D', { s: 2, sh: 'f' });
        SL.icon(r.ic, x + 10, y + 25, r.ic === 'skull' ? 'f' : 'q', r.ic === 'heart' ? 'p' : 'D'); D.text(r.l1, x + 20, y + 25, 'a', { sh: 'f' });
        if (r.lv) SL.stars(x + BW - 10 - r.lv * 8, y + 8, r.lv, r.lv, 'l', 'e'); else SL.icon(st.done ? 'check' : 'book', x + BW - 17, y + 8, st.done ? 'g' : 'l', 'e');
        if (go) g.sealRound(x + BW - 24, y + 26, 13, ['GO'], K.k(st.gf, 4, 10), -0.2);
      } else {
        D.rect(x + 3, y + 3, BW, BH - 8, '0');
        D.rect(x, y + 4, BW, BH - 8, 'f'); D.rect(x, y + 4, BW, 1, 'e'); for (let k = 0; k < 3; k++) D.rect(x, y + 4 + Math.round((BH - 8) * (k + 1) / 3) - 1, BW, 1, '1');
        D.rect(x - 3, y + 4, 3, BH - 8, 'j'); D.rect(x + BW, y + 4, 3, BH - 8, 'j');
        D.text(r.name, x + 10, y + 9, '9', { s: 2, sh: '1' });
        D.text(r.l1, x + 10, y + 26, '9', { sh: false });
      }
    });
    // ---- Tsukimi climbs her vine to the chosen board (and shins up and away when it's chosen)
    if (st.enter(0) > 0.4) {
      let fy = BY0 + st.cur * (BH + BG) + 12; const moving = st.since < 8;
      let sp = moving ? ((st.since >> 1) & 1 ? 'py_climb0' : 'py_climb1') : ((t >> 5) & 1 ? 'py_hang0' : 'py_hang1');
      if (go) { if (st.gf < 14) sp = (st.gf >> 3) & 1 ? 'py_cheer' : 'py_hang0'; else { sp = (st.gf >> 2) & 1 ? 'py_climb0' : 'py_climb1'; fy -= (st.gf - 14) * 6; } }
      D.spr(sp, LX - 5, fy);
    }
    // ---- the peephole: bamboo frame, scene, leafy curtain on a change
    {
      const ek = K.out(K.k(t, 8, 24)), oy = Math.round((1 - ek) * 200);
      gg.save(); gg.translate(0, oy);
      for (const vx of [VX + 14, VX + VW - 16]) vineCol(vx, 0, VY - 4, 3);
      gg.save(); gg.beginPath(); gg.rect(VX, VY, VW, VH); gg.clip();
      scene(g, st.since < 9 ? st.old : st.sel, t);
      // a curtain of leaves sweeps across on a change
      if (st.since < 18) { const k = K.k(st.since, 0, 18), lx = VX - 30 + k * (VW + 60); for (let n = 0; n < 60; n++) { const r = (n * 2654435761 >>> 0) / 4294967296, r2 = (n * 40503 % 997) / 997, x = lx + (r - 0.5) * 50 + Math.sin(st.since / 3 + n) * 3, y = VY + r2 * VH; D.rect(x, y, 6, 3, n % 3 ? 'h' : 'i'); D.rect(x + 1, y + 1, 4, 1, 'g'); D.px(x + 6, y + 1, 'i'); } }
      gg.restore();
      // the bamboo frame
      for (const by of [VY - 4, VY + VH]) { D.rect(VX - 4, by, VW + 8, 4, 'h'); D.rect(VX - 4, by, VW + 8, 1, 'g'); D.rect(VX - 4, by + 3, VW + 8, 1, 'i'); for (let x = VX + 8; x < VX + VW; x += 26) D.rect(x, by, 1, 4, 'j'); }
      for (const bx of [VX - 4, VX + VW]) { D.rect(bx, VY - 4, 4, VH + 8, 'h'); D.rect(bx, VY - 4, 1, VH + 8, 'g'); D.rect(bx + 3, VY - 4, 1, VH + 8, 'i'); }
      gg.restore();
      const r = rows[st.sel];
      if (ek >= 1) {
        g.namePlank(VX + VW / 2, VY + VH + 4, VY + VH + 10, r.name, 'l', Math.round(Math.sin(t / 30) * 2));
        if (r.board) { SL.icon('crown', VX - 2, VY + VH + 32, 'm', 'n'); D.text('BEST ' + SL.num(st.best(st.sel)), VX + 8, VY + VH + 32, 'm', { sh: '1' }); }
        else D.text(st.done ? 'CLEARED!' : 'NEW!', VX + VW / 2, VY + VH + 32, st.done ? 'g' : ((t >> 4) & 1 ? 'l' : 'm'), { a: 'c', sh: '1' });
      }
    }
    if (!go) SL.hint(BX + BW / 2, H - 12, 'a', t, 'A / START = GO', 'f');
    if (go) K.dim(W, H, '0', 16 * K.k(st.gf, 30, 52));
  },
});
})();
