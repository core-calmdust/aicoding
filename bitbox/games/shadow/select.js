/* SHADOWPLAY — the mode select (こあ2 2026-12-13「難易度選択画面がやや殺風景なので豪華にテコ入れを」).
   The theatre before the show: the lamp glows, the red curtains are drawn back, and tonight's three programmes are paper
   cards on threads (the chosen one swings into the lamp light, its title in puppet letters). Kage stands beside it,
   casting. At the right a paper screen is lit from behind by a candle and plays the mode in shadow puppets — a slow drip
   and a sleepy cat, a spider and a blob, the ink eel with eyes all over the dark. Choosing: the stage bell, the cards
   flutter up, the curtains close into the stage card. B goes back to the title. Shared bookkeeping: js/modesel.js. */
(function () {
'use strict';
const { D } = BB, K = BBCard, SL = BBSel;
const G = BB.GAMES.find(g => g.id === 'shadow'); if (!G) return;
const W = 320, H = 240, PY = 16, WH = 224;
const CX0 = 40, CW = 146, CH = 46, CG = 8, CY0 = 64;   // the programme cards
const SX = 194, SY = 52, SWD = 112, SHT = 104;          // the shadow screen

const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', ic: 'heart', l1: 'CONTINUE x 2', l2: 'SLOW INK 1 ROUND', lv: 1 },
  { key: 'normal', board: 'normal', name: 'NORMAL', ic: 'heart', l1: 'CONTINUE x ' + g.contStock(), l2: 'THE REAL SHOW', lv: 2 },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', ic: 'skull', l1: 'NO CONTINUE', l2: 'NIGHT OWLS ONLY', lv: 3 },
];
const sil = (n, x, y, o) => D.spr(n, Math.round(x), Math.round(y), Object.assign({ tint: '0' }, o || {}));

// the shadow-play on the screen (clipped): paper lit from below by a candle, puppets in black
function screen(i, t) {
  const x0 = SX, y0 = SY, fl = Math.sin(t / 5) * 0.5 + Math.sin(t / 13) * 0.5;
  D.rect(x0, y0, SWD, SHT, 'c');
  const cx = x0 + SWD / 2, cy = y0 + SHT - 8;
  for (const [c, r] of [['b', 76], ['G', 58], ['a', 40], ['D', 22]]) { const rr = r + fl * 2; for (let y = -rr; y <= 0; y++) { const hw = Math.round(rr * 1.25 * Math.sqrt(1 - (y * y) / (rr * rr))); D.rect(cx - hw, cy + y, hw * 2, 1, c); } }
  D.rect(x0, y0 + SHT - 10, SWD, 10, 'd'); D.rect(x0, y0 + SHT - 10, SWD, 1, 'e');   // the floor line of the puppets
  const gy = y0 + SHT - 10, cyc = per => (t % per) / per;
  if (i === 0) {
    // EASY: Kage tiptoes; a drip falls slowly; a sleepy cat curls by the edge
    const u = cyc(300), x = x0 - 10 + u * (SWD + 20);
    sil('kage_w' + ((t >> 4) & 3), x, gy - 16);
    const dy = (t * 0.6) % 60; sil('drip', x0 + 70, y0 + 6 + dy);
    sil('cat_crouch', x0 + 10, gy - 12);
    if ((t % 80) < 50) D.text('z', x0 + 26, gy - 20 - ((t % 80) >> 4), '0', { sh: false });
  } else if (i === 1) {
    // NORMAL: a spider lowers on its thread, a blob creeps after her
    const u = cyc(220), x = x0 - 10 + u * (SWD + 30);
    sil('kage_w' + ((t >> 3) & 3), x, gy - 16);
    const sy = y0 + 10 + Math.abs(Math.sin(t / 26)) * 44; D.rect(x0 + 80, y0, 1, sy - y0 + 2, '0'); sil((t >> 3) & 1 ? 'spider0' : 'spider1', x0 + 73, sy);
    sil((t >> 4) & 1 ? 'blob0' : 'blob1', x - 30, gy - 12);
  } else {
    // ARCADE: the ink eel swims over her, eyes open all through the dark edges
    const u = cyc(160), x = x0 - 10 + u * (SWD + 30);
    sil((t >> 3) & 1 ? 'kage_jump' : 'kage_w1', x, gy - 16 - Math.abs(Math.sin(t / 10)) * 6);
    sil((t >> 3) & 1 ? 'eel0' : 'eel1', x0 + SWD - ((t * 1.3) % (SWD + 40)), y0 + 30 + Math.sin(t / 12) * 8, { flip: true });
    sil((t >> 3) & 1 ? 'cat0' : 'cat1', x - 34, gy - 14);
    for (let k = 0; k < 6; k++) { const ex = x0 + 6 + (k * 37) % (SWD - 12), ey = y0 + 6 + (k * 23) % 30; if (((t >> 4) + k) % 4) { D.rect(ex, ey, 2, 2, 'l'); D.rect(ex + 4, ey, 2, 2, 'l'); } }
  }
  // the candle at the bottom, behind the paper
  D.rect(cx - 2, cy - 6, 4, 8, 'D'); D.rect(cx - 1, cy - 9 - Math.round(fl), 2, 3, 'm'); D.px(cx, cy - 10 - Math.round(fl), 'l');
}

SL.install(G, {
  goLen: 52, sfx: 'coin',
  rows: ROWS,
  back(g) { g.S = g.attractState(); Chip.play('title'); if (g.onEnd) g.onEnd(); },
  pick(g, i) { g.newGame(['easy', 'normal', 'arcade'][i]); },
  draw(g, st) {
    const t = st.t, go = st.go, gg = D.g, rows = st.rows;
    // ---- the stage: the wall in the lamp's glow (the lamp stays put, so the baked picture is reused), the curtains drawn back
    g.stageBack(t, 113, 18);
    const cg = go ? K.inn(K.k(st.gf, 24, 50)) : 0, open = K.out(K.k(t, 0, 18));
    // ---- title in puppet letters on sticks
    g.puppetWord('SELECT MODE', 113, 38, t, 2, 2, 62);
    // ---- the programme cards on threads
    rows.forEach((r, i) => {
      const on = i === st.sel, e = st.enter(i), y0 = CY0 + i * (CH + CG);
      let y = y0 - Math.round((1 - e) * (y0 + CH + 10)), sw = 0;
      if (on) sw = K.swing(st.since === 999 ? t : st.since, 40, 30) * 0.06 + Math.sin(t / 50) * 0.01;
      if (go && !on) y -= Math.round(K.inn(K.k(st.gf, 2, 24)) * 260);
      if (y + CH < PY) return;
      const x = CX0, mx = x + CW / 2;
      gg.save(); gg.translate(mx, y - 6); gg.rotate(sw); gg.translate(-mx, -(y - 6));
      // threads up out of sight
      { const top = i === 0 ? PY : y - CG; for (const tx of [x + 18, x + CW - 19]) D.rect(tx, top, 1, y - top, on ? 'e' : 'f'); }
      if (on) {
        D.rect(x + 3, y + 3, CW, CH, 'd'); D.rect(x, y, CW, CH, 'D'); D.frame(x, y, CW, CH, 'F'); D.frame(x + 2, y + 2, CW - 4, CH - 4, 'E');
        for (const [px2, py2] of [[x + 4, y + 4], [x + CW - 5, y + 4], [x + 4, y + CH - 5], [x + CW - 5, y + CH - 5]]) D.px(px2, py2, 'q');
        SL.shine(x + 3, y + 3, CW - 6, CH - 6, t, '7', 110, 4);
        K.big(r.name, x + 10, y + 8, { s: 2, fill: ['0'], ol2: 'd', ow2: 1, sh: 'c', sd: 1 });
        SL.icon(r.ic, x + 10, y + 27, r.ic === 'skull' ? 'f' : 'q', r.ic === 'heart' ? 'p' : 'D'); D.text(r.l1, x + 20, y + 27, 'e', { sh: false });
        D.text(r.l2, x + 10, y + 36, 'F', { sh: false });
        SL.stars(x + CW - 10 - r.lv * 8, y + 9, r.lv, r.lv, 'n', 'E');
      } else {
        D.rect(x + 2, y + 2, CW, CH - 12, '0'); D.rect(x, y, CW, CH - 12, 'e'); D.frame(x, y, CW, CH - 12, 'd');
        D.text(r.name, x + 10, y + 7, 'c', { s: 2, sh: '0' });
        D.text(r.l1, x + 10, y + 23, 'd', { sh: false });
      }
      gg.restore();
    });
    // ---- Kage beside the chosen card, casting light from her hands
    if (st.enter(0) > 0.5) {
      const fy = CY0 + st.cur * (CH + CG) + 14, moving = st.since < 8, hop = moving ? Math.round(Math.sin(st.since / 8 * Math.PI) * 8) : 0;
      let sp = moving ? 'kage_jump' : ((t >> 4) & 1 ? 'kage_cast' : 'kage_cast1');
      if (go) sp = (st.gf >> 3) & 1 ? 'kage_cheer' : 'kage_cast';
      D.spr(sp, 20, fy - hop);
      if (!moving && !go && ((t >> 4) & 1)) K.spark(36, fy + 6, 2, 'l', 'm');
    }
    // ---- the shadow screen at the right: paper in a black lacquered frame on legs
    {
      const ek = K.out(K.k(t, 8, 24)), oy = Math.round((1 - ek) * 200);
      gg.save(); gg.translate(0, oy);
      D.rect(SX - 5, SY - 5, SWD + 10, SHT + 10, '0'); D.rect(SX - 4, SY - 4, SWD + 8, 1, 'e'); D.rect(SX + 10, SY + SHT + 5, 3, 16, '0'); D.rect(SX + SWD - 13, SY + SHT + 5, 3, 16, '0');
      gg.save(); gg.beginPath(); gg.rect(SX, SY, SWD, SHT); gg.clip();
      screen(st.since < 9 ? st.old : st.sel, t);
      // on a change the candle is blown and lit again: the screen goes dark and back
      if (st.since < 18) K.dith(SX, SY, SWD, SHT, '0', 16 * Math.sin(K.k(st.since, 0, 18) * Math.PI));
      gg.restore();
      gg.restore();
      const r = rows[st.sel], ny = SY + SHT + 8 + oy;
      if (ek >= 1) {
        g.paperTag(SX + SWD / 2, ny, r.name, 'q', 0);
        SL.icon('crown', SX + 4, ny + 20, 'm', 'n'); D.text('BEST ' + SL.num(st.best(st.sel)), SX + 14, ny + 20, 'm', { sh: '0' });
      }
    }
    // ---- the curtains: drawn back at the start, closing when the mode is chosen
    g.curtains(Math.round(14 + (1 - open) * 150 + cg * 150), 10);
    D.rect(0, WH, W, H - WH, '0'); D.rect(0, WH, W, 1, 'e');
    if (!go) SL.hint(W / 2, WH + 4, 'G', t, 'A / START = GO', '0');
  },
});
})();
