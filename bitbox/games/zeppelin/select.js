/* IRON ZEPPELIN — the mode select (こあ2 2026-12-13「難易度選択画面がやや殺風景なので豪華にテコ入れを」).
   The ALBATROSS's bridge at dusk: the modes are brass order plates with green enamel; the cursor is the engine-order
   telegraph below the window — its handle swings across the dial to EASY / NORMAL / ARCADE / TRAIN as the choice moves.
   Through the bridge window the ship sails with what each mode sends at her (a few slow biplanes, a full squadron, hornets
   diving through the flak; for training a kite target and tracer practice). Choosing rings the telegraph — the handle is
   thrown twice, DING! DING! — and the ALBATROSS goes full ahead out of the window into the stage card.
   Shared bookkeeping: js/modesel.js. */
(function () {
'use strict';
const { D } = BB, K = BBCard, SL = BBSel;
const G = BB.GAMES.find(g => g.id === 'zeppelin'); if (!G) return;
const W = 320, H = 240;
const VX = 8, VY = 28, VW = 148, VH = 98;            // the bridge window
const TX = 82, TY = 228, TR = 64;                      // the telegraph (half dial, centre at the bottom)
const PX = 164, PW = 150, PH = 42, PG = 4, PY0 = 30;   // the order plates
const ANG = [Math.PI * 1.125, Math.PI * 1.375, Math.PI * 1.625, Math.PI * 1.875];   // the four sectors (up is 1.5π)

let TUTN = 0;
const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', tag: 'EASY', ic: 'heart', l1: 'CALM SKIES', l2: 'ONE ROUND ONLY', lv: 1, cont: 2 },
  { key: 'normal', board: 'normal', name: 'NORMAL', tag: 'NORMAL', ic: 'heart', l1: 'THE FULL GAME', l2: 'ROUNDS GET HARDER', lv: 2, cont: g.contStock() },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', tag: 'ARCADE', ic: 'skull', l1: 'FOR EXPERTS', l2: 'HARDEST SKIES', lv: 3, cont: g.contStock() },
  { key: 'tut', name: 'TRAINING', tag: 'TRAIN', ic: 'book', l1: (TUTN || (TUTN = SL.tutCount(g))) + ' LESSONS', l2: 'LEARN BY PLAYING', lv: 0 },
];

// the scene through the window (clipped): sky, clouds sliding by, the ship, the mode's enemies. t: frames
function view(g, i, t, ahead) {
  const x0 = VX, y0 = VY;
  // dusk sky bands and a low sun
  const bands = ['I', 'v', 'u', 't', 'n'];
  for (let k = 0; k < 5; k++) D.rect(x0, y0 + k * 18, VW, 20, bands[k]);
  for (let k = 0; k < 4; k++) K.dith(x0, y0 + (k + 1) * 18 - 4, VW, 4, bands[k + 1], 8);
  K.disc(x0 + 112, y0 + 76, 14, 'l'); K.disc(x0 + 112, y0 + 76, 11, 'm');
  // clouds: far slow, near fast (faster still at full ahead)
  const sp = ahead ? 4 : 1;
  for (let k = 0; k < 4; k++) { const cx = x0 + ((k * 61 - t * 0.3 * sp) % 220 + 220) % 220 - 30, cy = y0 + 30 + (k * 17) % 30; K.disc(cx, cy, 7, 's'); K.disc(cx + 9, cy - 3, 8, 's'); D.rect(cx - 4, cy + 2, 26, 5, 's'); }
  for (let k = 0; k < 6; k++) { const cx = x0 + ((k * 43 - t * 0.9 * sp) % 230 + 230) % 230 - 40; K.disc(cx, y0 + VH - 6, 14, 'u'); K.disc(cx + 14, y0 + VH - 2, 12, 't'); }
  // the ship, bobbing; full ahead: she leaves to the right
  const sx = x0 + 60 + (ahead ? ahead * ahead * 200 : 0), sy = y0 + 50 + Math.round(Math.sin(t / 26) * 2);
  if (ahead) for (let k = 0; k < 6; k++) D.rect(sx - 60 - k * 12 - (t * 6 % 12), sy - 12 + k * 5, 10, 1, '7');
  g.paintShip(sx, sy, { aim: i === 3 ? -0.5 + Math.sin(t / 20) * 0.3 : 0, prop: (t >> (ahead ? 0 : 1)) % 8, f: t });
  if (ahead) return;
  const cyc = per => (t % per) / per;
  if (i === 0) {
    // EASY: two biplanes drift lazily across, far off
    for (let k = 0; k < 2; k++) { const u = (cyc(300) + k * 0.5) % 1; D.spr((t >> 3) & 1 ? 'gnat1' : 'gnat0', x0 + VW + 10 - u * (VW + 30), y0 + 12 + k * 22 + Math.sin(t / 20 + k) * 3, { flip: true }); }
  } else if (i === 1) {
    // NORMAL: a squadron in a V comes at her, a burst of flak
    const u = cyc(180);
    for (let k = 0; k < 5; k++) { const off = Math.abs(k - 2); D.spr((t >> 2) + k & 1 ? 'gnat1' : 'gnat0', x0 + VW + 10 - u * (VW + 60) + off * 12, y0 + 18 + (k - 2) * 9, { flip: true }); }
    if ((t % 40) < 10) K.spark(x0 + 110 - (t % 40), y0 + 40, 3, 'm', 'l');
  } else if (i === 2) {
    // ARCADE: hornets dive in, bullets everywhere, gyros on the flank
    for (let k = 0; k < 3; k++) { const u = (cyc(90) + k * 0.33) % 1; D.spr('hornet', x0 + VW - u * (VW + 20), y0 + 4 + u * 50 + k * 6, { rot: 0.5 }); }
    D.spr('gyro', x0 + 6 + Math.sin(t / 14) * 4, y0 + 16 + Math.cos(t / 14) * 4);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + t / 30, d = 10 + (t % 30); D.spr('ebul', x0 + 40 + Math.cos(a) * d, y0 + 30 + Math.sin(a) * d * 0.6); }
  } else {
    // TRAINING: a towed kite target; the gunner's tracers walk onto it, hits puff
    const kx = x0 + 120 + Math.sin(t / 30) * 10, ky = y0 + 18 + Math.cos(t / 22) * 6;
    for (let k = 0; k < 12; k++) D.px(kx - 10 - k * 4, ky + 6 + k, '1');
    D.spr('kite', kx - 6, ky - 6);
    for (let k = 0; k < 3; k++) { const ph = (t + k * 7) % 24, q = ph / 24; D.rect(sx + 18 + (kx - sx - 18) * q, sy - 10 + (ky - sy + 10) * q, 2, 1, 'l'); }
    if ((t % 24) > 20) K.spark(kx, ky, 3, '7', 'm');
  }
}

// the engine-order telegraph: a brass half-dial with the four orders, a handle at angle a; bell glints on a ring
function telegraph(a, t, sel, ring) {
  const cx = TX, cy = TY;
  const g = D.g;
  // the pedestal and the dial
  D.rect(cx - 10, cy, 20, H - cy, 'e'); D.rect(cx - 10, cy, 2, H - cy, 'd');
  g.save(); g.beginPath(); g.rect(cx - TR - 6, cy - TR - 6, TR * 2 + 12, TR + 6); g.clip();
  K.disc(cx + 3, cy + 3, TR + 5, '0'); K.disc(cx, cy, TR + 5, 'd'); K.disc(cx, cy, TR + 4, 'n'); K.ring(cx, cy, TR + 4, 'l'); K.disc(cx, cy, TR, 'D'); K.ring(cx, cy, TR, 'e');
  // the sectors: the chosen one lit red, the others cream with a ruled edge
  for (let k = 0; k < 4; k++) {
    const a0 = Math.PI + k * Math.PI / 4, a1 = a0 + Math.PI / 4;
    if (k === sel) { g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, TR - 1, a0, a1); g.closePath(); g.fillStyle = BB.PAL[ring && (t >> 2) & 1 ? 'p' : 'q']; g.fill(); }
    for (let d = 12; d < TR; d += 2) D.px(cx + Math.cos(a0) * d, cy + Math.sin(a0) * d, 'e');
  }
  K.ring(cx, cy, TR - 22, 'E');
  g.restore();
  // each sector's order: 1–3 stars, the book for training
  for (let k = 0; k < 4; k++) {
    const r = TR - 13, x = cx + Math.cos(ANG[k]) * r, y = cy + Math.sin(ANG[k]) * r, c = k === sel ? 'D' : 'e';
    if (k === 3) SL.icon('book', x - 3, y - 3, c, k === sel ? 'q' : 'D');
    else for (let s2 = 0; s2 <= k; s2++) SL.icon('star', x - 3 + (s2 - k / 2) * 7, y - 3 - (k === 2 && s2 === 1 ? 5 : 0), c);
  }
  // the handle: a brass arm with a red grip, from the hub
  const hx = cx + Math.cos(a) * (TR - 4), hy = cy + Math.sin(a) * (TR - 4);
  for (let k = 0; k <= 20; k++) { const q = k / 20; D.rect(cx + (hx - cx) * q - 1, cy + (hy - cy) * q - 1, 3, 3, k > 16 ? 'q' : 'm'); }
  for (let k = 0; k <= 20; k++) { const q = k / 20; D.px(cx + (hx - cx) * q - 1, cy + (hy - cy) * q - 1, k > 16 ? 'p' : 'l'); }
  K.disc(cx, cy, 6, 'd'); K.disc(cx, cy, 5, 'n'); D.px(cx - 2, cy - 2, 'l');
  if (ring) { for (let k = 0; k < 5; k++) { const aa = -Math.PI / 2 + (k - 2) * 0.5; D.rect(cx + Math.cos(aa) * (TR + 12), cy + Math.sin(aa) * (TR + 12), 2, 2, 'l'); } }
}

SL.install(G, {
  rec: 'zeppelin', goLen: 56,
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'arcade'][i]); if (g.onStart) g.onStart(); },
  draw(g, st) {
    const t = st.t, go = st.go, gg = D.g, S = g.S, rows = st.rows;
    D.clear('0'); g.skyBg(t);
    // ---- the bridge: dark riveted iron with brass trim
    D.rect(0, 22, W, H - 22, '2'); K.dith(0, 22, W, H - 22, '1', 6);
    for (let x = 4; x < W; x += 16) { D.px(x, 24, '9'); D.px(x, H - 3, '9'); }
    D.rect(0, 22, W, 1, 'd'); D.rect(0, 23, W, 1, 'n');
    // ---- title on a brass strip
    const tk = K.out(K.k(t, 0, 14));
    K.big('SELECT MODE', W / 2, 4 - Math.round((1 - tk) * 24), { s: 2, fill: ['l', 'm', 'm', 'n', 'n', 'd'], hi: '7', ol: 'e', ol2: '0', a: 'c' });
    // ---- the bridge window
    {
      const ek = K.out(K.k(t, 4, 20)), oy = Math.round((1 - ek) * -140);
      gg.save(); gg.translate(0, oy);
      D.rect(VX - 5, VY - 5, VW + 10, VH + 10, 'e'); D.rect(VX - 4, VY - 4, VW + 8, VH + 8, 'n'); D.rect(VX - 3, VY - 3, VW + 6, 1, 'l'); D.rect(VX - 2, VY - 2, VW + 4, VH + 4, 'd');
      gg.beginPath(); gg.rect(VX, VY, VW, VH); gg.clip();
      const show = st.since < 8 ? st.old : st.sel;
      view(g, show, t, go ? K.k(st.gf, 22, 52) : 0);
      // the window's glazing bars and a reflection streak
      D.rect(VX + VW / 2, VY, 2, VH, 'e'); D.rect(VX, VY + 40, VW, 2, 'e');
      for (let k = 0; k < 18; k++) D.px(VX + 10 + k, VY + 8 + k, '7');
      // a change: the blind rolls down and up
      if (st.since < 14) { const hh = Math.round(Math.sin(K.k(st.since, 0, 14) * Math.PI) * VH); D.rect(VX, VY, VW, hh, 'F'); for (let y = VY + 3; y < VY + hh; y += 4) D.rect(VX, y, VW, 1, 'e'); }
      gg.restore();
      for (const [bx, by] of [[VX - 3, VY - 3], [VX + VW + 2, VY - 3], [VX - 3, VY + VH + 2], [VX + VW + 2, VY + VH + 2]]) { K.disc(bx, by + oy, 2, 'd'); D.px(bx - 1, by - 1 + oy, 'l'); }
    }
    // ---- the telegraph: its handle follows the choice (a little overshoot), rung twice when chosen
    {
      const ek = K.out(K.k(t, 8, 24)), base = ANG[0] + (ANG[1] - ANG[0]) * st.cur;
      let a = base + (st.since < 16 ? K.swing(st.since, 14, 6) * 0.06 : 0);
      // rung: two smooth pulls of the handle within its own order (こあ2 2026-12-16「選択すると左側のメーターがビクッと2〜3に振れる」:
      // it was thrown half a sector back and snapped, so it looked as if another order had been rung)
      if (go) { const f = st.gf; a = ANG[st.sel] - (f < 24 ? 0.13 * Math.abs(Math.sin(f / 12 * Math.PI)) : 0); }
      gg.save(); gg.translate(0, Math.round((1 - ek) * 120));
      telegraph(a, t, st.sel, go && st.gf < 32);
      gg.restore();
      if (go && st.gf > 6 && st.gf < 34) D.text('DING!', TX + (st.gf > 18 ? 58 : -58), TY - 30 - (st.gf % 12 >> 1), 'l', { a: 'c', sh: 'e' });
    }
    // ---- the order plates
    rows.forEach((r, i) => {
      const on = i === st.sel, e = st.enter(i), y = PY0 + i * (PH + PG);
      let x = PX + Math.round((1 - e) * 170);
      if (on) x -= Math.round(K.back(st.pop) * 4);
      if (go && !on) x += Math.round(K.inn(K.k(st.gf, 2, 22)) * 170);
      if (x > W) return;
      if (on) {
        g.brassPlate(x, y, PW, PH);
        SL.shine(x + 5, y + 5, PW - 10, PH - 10, t, 'h', 110, 4);
        D.text(r.name, x + 14, y + 8, 'l', { s: 2, sh: '0' });
        SL.icon(r.ic, x + 14, y + 26, r.ic === 'skull' ? 'D' : 'p', 's'); D.text(r.l1, x + 24, y + 26, 'g', { sh: '0' });
        if (r.lv) SL.stars(x + PW - 14 - r.lv * 8, y + 8, r.lv, r.lv, 'm', 'e'); else SL.icon(st.done ? 'check' : 'book', x + PW - 21, y + 8, st.done ? 'g' : 'm', 'k');
      } else {
        D.rect(x + 2, y + 2, PW, PH, '0'); D.rect(x, y, PW, PH, '9'); D.rect(x, y, PW, 1, '8'); D.rect(x + 4, y + 4, PW - 8, PH - 8, '1'); D.frame(x + 3, y + 3, PW - 6, PH - 6, '2');
        for (const [bx, by] of [[x + 8, y + 8], [x + PW - 9, y + 8], [x + 8, y + PH - 9], [x + PW - 9, y + PH - 9]]) D.rect(bx - 1, by - 1, 2, 2, '8');
        D.text(r.name, x + 14, y + 8, '8', { s: 2, sh: '0' });
        D.text(r.l1, x + 14, y + 26, '9', { sh: false });
      }
    });
    // ---- the best of the chosen order, on a small plate under the window
    {
      const r = rows[st.sel], y = VY + VH + 8, ek = K.k(t, 18, 26);
      if (ek >= 1) {
        // the best, and under it the continues (こあ2 2026-12-15「コンティニュー回数は別のところに書いて、各種難易度のところは別の情報を」, as ぺったんたん！ #6479)
        const ph = r.board ? 23 : 13; D.rect(VX, y, VW, ph, '1'); D.frame(VX, y, VW, ph, 'd');
        if (r.board) {
          SL.icon('crown', VX + 6, y + 3, 'm', 'n'); D.text('BEST ' + SL.num(st.best(st.sel)), VX + 16, y + 3, 'm', { sh: false });
          SL.icon('heart', VX + 6, y + 12, 'q', 's'); D.text('CONTINUE x ' + r.cont, VX + 16, y + 12, 'D', { sh: false });   // (the DIP's CONTINUE: as the mode here)
        } else D.text(st.done ? 'TRAINING CLEARED' : 'NEW RECRUIT!', VX + VW / 2, y + 3, st.done ? 'g' : ((t >> 4) & 1 ? 'l' : 'm'), { a: 'c', sh: false });
      }
    }
    if (!go) SL.hint(PX + PW / 2, H - 14 + 2, 'E', t, 'A / START = GO', '0');
    if (go) K.dim(W, H, '0', 16 * K.k(st.gf, 36, 56));
    if (S.tutDone > 0) { S.tutDone--; g.banner('TRAINING CLEAR!', 'm', -10); }
  },
});
})();
