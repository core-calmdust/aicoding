/* GHOST TRAIN — the mode select (こあ2 2026-12-13「難易度選択画面がやや殺風景なので豪華にテコ入れを」).
   The park's ticket booth at night: the bulb sign asks SELECT MODE, the modes are paper tickets on the booth's counter
   (the chosen one lifts out, lit, with ADMIT ONE on its stub), Stella hops from ticket to ticket, and a little peep-show
   window beside the booth plays each ride: her cart on the rail, the ghosts of that mode in her lamp's beam (curtains
   swish shut and open when the choice changes). Choosing: Fuwarin the conductor punches the ticket, the stub tears off and
   the night goes dark into the stage card. Shared bookkeeping: js/modesel.js. */
(function () {
'use strict';
const { D } = BB, K = BBCard, SL = BBSel;
const G = BB.GAMES.find(g => g.id === 'ghost'); if (!G) return;
const W = 320, H = 240;
const BX = 8, BY = 44, BW = 196, BH = 172;        // the booth's window (tickets inside)
const TX = 32, TW = 162, TH = 34, TG = 4, TY = 60;  // the tickets
const VX = 212, VY = 54, VW = 100, VH = 90;        // the peep-show window

let TUTN = 0;
const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', ic: 'heart', l1: 'SLOW GHOSTS', l2: 'ONE ROUND ONLY', lv: 1, cont: 2 },
  { key: 'normal', board: 'normal', name: 'NORMAL', ic: 'heart', l1: 'THE REAL RIDE', l2: 'ROUNDS GET FASTER', lv: 2, cont: g.contStock() },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', ic: 'skull', l1: 'FAST GHOSTS', l2: 'PEEKABOO EVERYWHERE', lv: 3, cont: g.contStock() },
  { key: 'tut', name: 'TUTORIAL', ic: 'book', l1: (TUTN || (TUTN = SL.tutCount(g))) + ' LESSONS', l2: 'LEARN BY PLAYING', lv: 0 },
];

// a string of party bulbs hanging between two points (sagging), chasing colours
function bulbString(x0, y0, x1, y1, sag, t, n) {
  const cols = ['l', 'p', 'x', 'C', 'm'];
  for (let i = 0; i <= n; i++) {
    const q = i / n, x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q + Math.sin(q * Math.PI) * sag;
    if (i < n) for (let k = 1; k < 4; k++) { const qq = (i + k / 4) / n; D.px(x0 + (x1 - x0) * qq, y0 + (y1 - y0) * qq + Math.sin(qq * Math.PI) * sag, '2'); }
    const on = ((i + (t >> 3)) % 4) !== 0; D.rect(x - 1, y + 1, 3, 3, on ? cols[i % 5] : '9'); if (on) D.px(x, y + 1, '7');
  }
}

// one ride in the peep-show window (clipped). t: frames. The rail is at ry.
function ride(g, i, t) {
  const ry = VY + VH - 10, x0 = VX, x1 = VX + VW;
  // the dark tunnel: a painted backdrop of tomb stones and a crooked tree
  D.rect(x0, VY, VW, VH, 'I'); K.dith(x0, VY, VW, 30, '2', 6);
  for (let k = 0; k < 4; k++) { const sx = x0 + 8 + k * 26, sy = ry - 16 - (k & 1) * 3; D.rect(sx, sy, 10, 14, '2'); D.rect(sx + 1, sy - 2, 8, 2, '2'); D.rect(sx + 3, sy + 4, 4, 1, '3'); }
  D.rect(x0 + 70, VY + 20, 3, ry - VY - 20, '1'); for (let k = 0; k < 4; k++) D.rect(x0 + 72, VY + 26 + k * 9, 8 - k, 1, '1');
  g.storyRail(ry, x0, x1);
  const cyc = per => (t % per) / per;
  const ghost = (x, y, sp, lit, flip) => D.spr(lit ? sp + '_lit' : sp + (((t >> 4) & 1) ? '1' : '0'), Math.round(x) - 8, Math.round(y) - 8, { flip: !!flip });
  if (i === 0) {
    // EASY: two slow sheets drift by; Stella lights one up and it bursts into sparkles
    const cx = x0 + 26, u = cyc(160), gx = x1 + 8 - u * 70, gy = VY + 30 + Math.sin(t / 30) * 4, hit = u > 0.6;
    g.storyCart(cx, ry, t, { aim: -0.35, beam: 56, lv: 6 });
    if (u < 0.82) ghost(gx, gy, 'sheet', hit && (t & 4));
    else K.spark(x1 + 8 - 0.82 * 70, VY + 30, 3, 'l', 'D');
    ghost(x0 + 66 + Math.sin(t / 40) * 6, VY + 16, 'sheet', false, true);
  } else if (i === 1) {
    // NORMAL: the cart rolls, the lamp sweeps, popcorn ghosts and imps come from every side
    const cx = x0 + 30 + Math.sin(t / 50) * 6, aim = -0.2 - Math.sin(t / 22) * 0.4;
    g.storyCart(cx, ry, t, { aim, beam: 60, lv: 7, roll: true });
    for (let k = 0; k < 3; k++) {
      const u = cyc(110 + k * 23), gx = x1 + 10 - ((u + k * 0.33) % 1) * (VW + 20), gy = VY + 18 + k * 14 + Math.sin(t / 15 + k) * 3;
      ghost(gx, gy, ['pop', 'imp', 'sheet'][k], ((t >> 3) + k) % 5 === 0);
    }
  } else if (i === 2) {
    // ARCADE: peekaboos pop out of the stones all round her
    const cx = x0 + 34, aim = -0.6 + Math.sin(t / 16) * 0.6;
    g.storyCart(cx, ry, t, { aim, beam: 60, lv: 8, roll: true });
    for (let k = 0; k < 4; k++) {
      const ph = (t + k * 31) % 96, up = ph < 48 ? Math.min(1, ph / 10) : Math.max(0, 1 - (ph - 48) / 10);
      if (up <= 0) continue;
      const sx = x0 + 12 + k * 26, sy = ry - 16 - (k & 1) * 3;
      ghost(sx + 5, sy - 6 * up + 4, 'peek', false, k & 1);
    }
    ghost(x1 - 16 + Math.sin(t / 9) * 4, VY + 14, 'imp', (t & 8) > 0);
    if ((t >> 3) & 1) D.text('!', cx + 2, ry - 42, 'p', { sh: '1' });
  } else {
    // TUTORIAL: Fuwarin the conductor beside the cart shows how to aim; an UP / A prompt lights in time
    const cx = x0 + 30, ph = t % 80, up = ph < 40;
    g.storyCart(cx, ry, t, { aim: up ? -0.9 : -0.15, beam: 52, lv: 6 });
    g.conductor(x1 - 26, VY + 34, t, ph % 40 < 6);
    ghost(x0 + 40 + (up ? 6 : 50), up ? VY + 14 : VY + 44, 'sheet', true);
    const bx = x0 + 39, by = VY + 9; D.rect(bx, by, 22, 11, '1'); D.frame(bx, by, 22, 11, '9'); D.text(up ? 'UP' : 'A', bx + 11, by + 2, (t >> 3) & 1 ? 'l' : 'm', { a: 'c', sh: false });
  }
}

SL.install(G, {
  rec: 'ghost', goLen: 52, sfx: 'coin',
  rows: ROWS,
  back(g) { g.S = g.attractState(); Chip.play('title'); if (g.onEnd) g.onEnd(); },
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'arcade'][i]); },
  draw(g, st) {
    const t = st.t, gg = D.g, go = st.go, S = g.S;
    // ---- the midway at night: sky, the big wheel turning, bulb strings swaying
    D.clear('0');
    const B = g.bg('midway'); gg.drawImage(B.sky, 0, -40);
    if (S.frame == null) S.frame = 0; S.frame = t;
    g.drawFerris(gg, 262, 196);
    bulbString(-4, 30, 120, 26, 10, t, 12); bulbString(200, 26, 324, 34, 9, t + 7, 12);
    // ---- the title: a bulb sign
    const tk = K.out(K.k(t, 0, 18));
    g.bulbSign('SELECT MODE', 4 - Math.round((1 - tk) * 50), t, { s: 2, on0: 2, padX: 28, padY: 4, chains: false });
    // ---- the booth: red and white awning, wooden frame, the dark window with the counter
    const by = BY + Math.round((1 - K.out(K.k(t, 2, 16))) * 200);
    D.rect(BX - 2, by + 6, BW + 4, BH, 'e'); D.rect(BX - 2, by + 6, 2, BH, 'd'); D.rect(BX + BW, by + 6, 2, BH, 'f');
    D.rect(BX + 4, by + 12, BW - 8, BH - 12, 'I'); K.dith(BX + 4, by + 12, BW - 8, 20, '1', 8);
    for (let k = 0; k < 14; k++) { const ax = BX - 4 + k * 15; D.rect(ax, by, 15, 8, k & 1 ? 'D' : 'q'); K.disc(ax + 7, by + 8, 7, k & 1 ? 'D' : 'q'); }
    D.rect(BX - 4, by, BW + 8, 1, 'p');
    gg.save(); gg.beginPath(); gg.rect(BX - 4, by, BW + 8, 16); gg.clip(); gg.restore();
    D.rect(BX - 4, by + BH + 2, BW + 8, 6, 'd'); D.rect(BX - 4, by + BH + 2, BW + 8, 1, 'c');
    // ---- the tickets
    const rows = st.rows, cur = st.cur, dy = by - BY;
    rows.forEach((r, i) => {
      const on = i === st.sel, e = st.enter(i), y = TY + dy + i * (TH + TG);
      let x = TX + Math.round((1 - e) * 240);
      if (on) x += Math.round(K.back(st.pop) * 4) - 4;
      let fly = 0;
      if (go && on) fly = K.inn(K.k(st.gf, 24, 44));
      if (go && !on) x += Math.round(K.inn(K.k(st.gf, 2, 22)) * 240);
      if (x > W) return;
      const stub = 22;
      const stubStars = (sx, sy, ink, off) => { if (r.lv) for (let s2 = 0; s2 < 3; s2++) SL.icon('star', sx + 7, sy + 5 + s2 * 8, s2 < r.lv ? ink : off); else SL.icon(on && st.done ? 'check' : 'book', sx + 7, sy + 13, ink, off); };
      if (on) {
        // lifted: a shadow, bright paper, red ink; ADMIT ONE on the stub; a sheen
        const torn = go && st.gf > 16, tx = x + (torn ? Math.round(fly * 200) : 0), tyy = y - 1 - Math.round(fly * 30);
        g.ticketCard(torn ? tx + stub : tx, tyy, torn ? TW - stub : TW, TH, torn ? 0 : stub, { bg: 'I' });
        if (!torn) stubStars(tx + 1, tyy, 'q', 'E');
        else {
          // the stub, torn off, falls and turns
          const fk = K.k(st.gf, 16, 40), sx = x, sy = y + fk * fk * 60;
          gg.save(); gg.translate(sx + stub / 2, sy + TH / 2); gg.rotate(-fk * 1.2); D.rect(-stub / 2, -TH / 2, stub, TH, 'D'); D.frame(-stub / 2 + 2, -TH / 2 + 2, stub - 4, TH - 4, 'q'); K.disc(0, TH / 2 - 8, 2, 'I'); gg.restore();
        }
        if (go && st.gf > 6 && !torn) K.disc(tx + stub / 2, tyy + TH - 8, 2, 'I');   // the punched hole
        const lx = (torn ? tx + stub : tx) + (torn ? 6 : stub + 6);
        SL.shine((torn ? tx + stub : tx) + 4, tyy + 4, (torn ? TW - stub : TW) - 8, TH - 8, t, '7', 110, 4);
        D.text(r.name, lx, tyy + 5, 'q', { s: 2, sh: 's' });
        SL.icon(r.ic, lx, tyy + 22, r.ic === 'skull' ? 'f' : 'q', r.ic === 'heart' ? 's' : 'D'); D.text(r.l1, lx + 10, tyy + 22, 'r', { sh: false });
      } else {
        g.ticketCard(x, y, TW, TH, stub, { bg: 'I', paper: '3', ink: '4', ink2: '2' });
        stubStars(x + 1, y, '5', '2');
        D.text(r.name, x + stub + 6, y + 6, '5', { s: 2, sh: '2' });
        D.text(r.l1, x + stub + 6, y + 22, '4', { sh: false });
      }
    });
    // ---- Stella, the cursor
    if (st.enter(0) > 0.5) {
      const fy = TY + dy + cur * (TH + TG) + 6, moving = st.since < 8, hop = moving ? Math.round(Math.sin(st.since / 8 * Math.PI) * 8) : 0;
      let sp = moving ? 'lumi_jump' : 'lumi'; if (go) sp = (st.gf >> 3) & 1 ? 'lumi_cheer' : 'lumi_jump';
      D.spr(sp, 6, fy - hop - (go ? Math.round(Math.abs(Math.sin(st.gf / 8 * Math.PI)) * 6) : 0));
    }
    // Fuwarin the conductor comes to punch the chosen ticket
    if (go) {
      const k = K.out(K.k(st.gf, 0, 8)), y = TY + dy + st.sel * (TH + TG) + 20;
      g.conductor(TX + 30 + 40 * (1 - k), y - 8, t, st.gf > 5 && st.gf < 12, false);
      if (st.gf > 5 && st.gf < 16) D.text('PUNCH!', TX + 44, y - 30, (t >> 1) & 1 ? 'l' : 'm', { sh: '1' });
    }
    // ---- the peep-show window: a little stage with red curtains and a bulb frame
    {
      const ek = K.out(K.k(t, 8, 26)), vy = Math.round((1 - ek) * 200);
      gg.save(); gg.translate(0, vy);
      D.rect(VX - 6, VY - 6, VW + 12, VH + 12, 'q'); D.rect(VX - 5, VY - 5, VW + 10, 1, 'p'); D.rect(VX - 3, VY - 3, VW + 6, VH + 6, 'm'); D.rect(VX - 6, VY + VH + 6, VW + 12, 2, 'r');
      let n = 0; const bulb = (x, y) => { const on = (n++ + (t >> 2)) % 3 !== 0; D.rect(x - 1, y, 3, 1, on ? 'l' : 'd'); D.rect(x, y - 1, 1, 3, on ? 'l' : 'd'); if (on) D.px(x, y, 'D'); };
      for (let x = VX - 2; x < VX + VW + 2; x += 6) { bulb(x, VY - 5); bulb(x, VY + VH + 4); }
      gg.beginPath(); gg.rect(VX, VY, VW, VH); gg.clip();
      const show = st.since < 9 ? st.old : st.sel;
      ride(g, show, t);
      // curtains: swish shut and open on a change, rest gathered at the sides
      const shut = st.since < 18 ? Math.sin(K.k(st.since, 0, 18) * Math.PI) : 0, cw = 10 + Math.round(shut * (VW / 2 - 10));
      for (const side of [0, 1]) {
        const cx = side ? VX + VW - cw : VX;
        D.rect(cx, VY, cw, VH, 'q');
        for (let k = 2; k < cw; k += 5) { D.rect(cx + k, VY, 1, VH, 'r'); D.rect(cx + k + 2, VY, 1, VH, 'p'); }
      }
      D.rect(VX, VY, VW, 6, 'r'); for (let k = 0; k < VW; k += 8) K.disc(VX + k + 4, VY + 6, 4, 'r'); D.rect(VX, VY, VW, 1, 'm');
      gg.restore();
      // the ride's name and the best score under it
      const r = rows[st.sel], ny = VY + VH + 14 + vy;
      if (ek >= 1) {
        const w = D.tw(r.name) + 16, nx = VX + VW / 2 - w / 2;
        D.rect(nx, ny, w, 13, '1'); D.frame(nx, ny, w, 13, 'm'); D.text(r.name, VX + VW / 2, ny + 3, 'l', { a: 'c', sh: false });
        // the best, and under it the continues (こあ 2026-12-16「今まで2にしたゲーム同様の対応」: the tickets say how the mode plays, as ツェッペリン・ぺったんたん！ #6479)
        if (r.board) { SL.icon('crown', VX + 4, ny + 20, 'm', 'n'); D.text('BEST ' + SL.num(st.best(st.sel)), VX + 14, ny + 20, 'm', { sh: '1' });
          SL.icon('heart', VX + 4, ny + 30, 'q', 's'); D.text('CONTINUE x' + r.cont, VX + 14, ny + 30, 'D', { sh: '1' }); }
        else D.text(st.done ? 'CLEARED!' : 'NEW!', VX + VW / 2, ny + 20, st.done ? 'C' : ((t >> 4) & 1 ? 'l' : 'm'), { a: 'c', sh: '1' });
      }
    }
    if (!go) SL.hint(BX + BW / 2, H - 13, 'D', t, 'A / START = GO', '1');
    if (go) K.dim(W, H, '0', 16 * K.k(st.gf, 30, 50));
  },
});
})();
