/* DEEP SONAR — the mode select (こあ2 2026-12-13「難易度選択画面がやや殺風景なので豪華にテコ入れを」).
   The dive plan: at the left a cut-away of the sea, getting darker with depth, and the PEARL itself is the cursor — it
   sinks or rises to the depth of the chosen plan (EASY in the bright shallows, ARCADE down in the abyss where the lamps
   of the deep glow, TRAINING in the test tank by the dock). The plans are console keys; the chosen one lights up with
   scanlines. At the right the sonar scope sweeps and shows the contacts of that plan; below, Maru calls the plan over
   the comm. Choosing: DIVE! DIVE! — the sub blows its tanks and plunges out of the column, the screen goes dark from
   the top down into the stage card. Shared bookkeeping: js/modesel.js. */
(function () {
'use strict';
const { D } = BB, K = BBCard, SL = BBSel;
const G = BB.GAMES.find(g => g.id === 'sonar'); if (!G) return;
const W = 320, H = 240;
const CX0 = 64, CW = 144, CH = 34, CG = 4, CY0 = 28;   // the plan keys
const SX = 264, SY = 84, SR = 42;                      // the scope
const MX = 64, MY = 186, MW = 252;                     // Maru's comm
const COLW = 58;                                       // the water column at the left

let TUTN = 0;
const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', ic: 'heart', l1: 'CONTINUE x 2', l2: 'CALM SEA 1 ROUND', lv: 1, depth: '100M', say: 'CALM SEAS. EASY DOES IT!', blips: 2, sp: 0.6 },
  { key: 'normal', board: 'normal', name: 'NORMAL', ic: 'heart', l1: 'CONTINUE x ' + g.contStock(), l2: 'CONTINUES GROW TO 2', lv: 2, depth: '500M', say: 'STAY SHARP DOWN THERE!', blips: 5, sp: 1 },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', ic: 'skull', l1: 'NO CONTINUE', l2: 'MORE ENEMIES', lv: 3, depth: '999M', say: 'CONTACTS ALL OVER! GO!', blips: 9, sp: 1.4 },
  { key: 'tut', name: 'TRAINING', ic: 'book', l1: (TUTN || (TUTN = SL.tutCount(g))) + ' LESSONS', l2: 'LEARN BY PLAYING', lv: 0, depth: 'TANK', say: 'TEST TANK. WATCH ME!', blips: 1, sp: 0.5 },
];
const rowY = i => CY0 + i * (CH + CG) + CH / 2;   // the centre of a key (the sub's depth for it)

// the water column: bands of blue to black, the light rays, the abyss's lamps, the dock at the top of the tank
function column(t, go) {
  const bands = ['y', 'z', 'A', '1', '0'];
  for (let i = 0; i < 5; i++) D.rect(0, 16 + i * 44, COLW, 46, bands[i]);
  for (let i = 0; i < 4; i++) K.dith(0, 16 + (i + 1) * 44 - 8, COLW, 8, bands[i + 1], 8);
  // light rays in the shallows
  for (let k = 0; k < 3; k++) { const x = 6 + k * 18 + Math.sin(t / 50 + k) * 3; for (let y = 16; y < 80; y += 2) if (((y >> 1) + k) % 3) D.px(x + (y - 16) * 0.25, y, 'x'); }
  // the deep: lamps of anglerfish blinking
  for (let k = 0; k < 3; k++) { const x = 8 + k * 19, y = 150 + (k * 13) % 30 + Math.sin(t / 30 + k) * 3; if (((t >> 4) + k) % 4) { D.px(x, y, 'l'); D.px(x + 1, y, 'm'); } }
  // the seabed and the depth scale
  D.rect(0, 212, COLW, 14, 'e'); for (let x = 0; x < COLW; x += 5) D.rect(x, 211 - ((x * 7) % 3), 3, 2, 'd');
  D.rect(COLW, 16, 2, 210, '9'); D.rect(COLW + 2, 16, 1, 210, '2');
  for (let y = 20; y < 224; y += 8) D.rect(COLW - 3, y, 3, 1, '8');
  // drifting particles (marine snow)
  for (let i = 0; i < 16; i++) { const x = (i * 37) % COLW, y = 16 + ((i * 53 + t * 0.3) % 196); D.px(x, y, i % 3 ? '3' : '8'); }
}

// the scope: green phosphor, rings, a sweep, the contacts of the plan
function scope(r, t, cx, cy) {
  const g = D.g;
  K.disc(cx, cy, SR + 3, '2'); K.disc(cx, cy, SR, 'k');
  K.ring(cx, cy, SR, 'i'); K.ring(cx, cy, SR * 2 / 3, 'j'); K.ring(cx, cy, SR / 3, 'j');
  D.rect(cx - SR, cy, SR * 2, 1, 'j'); D.rect(cx, cy - SR, 1, SR * 2, 'j');
  const a = (t / 40) % (Math.PI * 2);
  for (let k = 0; k < 10; k++) { const aa = a - k * 0.07; for (let d = 2; d < SR; d += 2) D.px(cx + Math.cos(aa) * d, cy + Math.sin(aa) * d, k < 2 ? 'B' : k < 5 ? 'C' : 'i'); }
  const rnd = K.rnd(r.blips * 7 + 3);
  for (let i = 0; i < r.blips; i++) {
    const ba = rnd() * Math.PI * 2 + t / 300 * r.sp * (i & 1 ? 1 : -1), bd = 10 + rnd() * (SR - 14) - ((t * r.sp * 0.05 + i * 9) % 8);
    const bx = cx + Math.cos(ba) * bd, by = cy + Math.sin(ba) * bd;
    let da = (a - ba) % (Math.PI * 2); if (da < 0) da += Math.PI * 2;
    const fresh = da < 1.2, big = r.key === 'arcade' && i < 3;
    if (!fresh && da < 4.5 && (i + (t >> 3)) % 2) continue;
    const c = big ? (fresh ? 'p' : 'q') : r.key === 'tut' ? (fresh ? 'l' : 'n') : (fresh ? 'B' : 'C');
    D.rect(bx - 1, by - 1, big ? 3 : 2, big ? 3 : 2, c);
    if (r.key === 'tut' && fresh) K.ring(bx, by, 3 + ((t >> 2) & 3), 'm');
  }
  // the PEARL at the centre
  D.rect(cx - 2, cy - 1, 5, 3, 'x'); D.px(cx, cy - 2, 'x');
}

SL.install(G, { clockSmall: 1, 
  rec: 'sonar', goLen: 50,
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'arcade'][i]); if (g.onStart) g.onStart(); },
  draw(g, st) {
    const t = st.t, go = st.go, gg = D.g, S = g.S, rows = st.rows;
    D.clear('0'); g.waterBg(t);
    // ---- title
    const tk = K.out(K.k(t, 0, 16));
    K.big('SELECT MODE', 186, 6 - Math.round((1 - tk) * 30), { s: 2, fill: ['x', 'x', 'y', 'y', 'z'], hi: '7', ol: 'A', ol2: '0', a: 'c' });
    // ---- the water column and the sub at the chosen depth
    column(t, go);
    {
      const sy0 = rowY(st.cur) - 7, moving = st.since < 8;
      let sy = sy0, sx = 18;
      if (go) { const k = K.inn(K.k(st.gf, 6, 30)); sy = sy0 + k * 260; sx = 18 + Math.sin(st.gf / 3) * (1 - k); }
      if (st.enter(0) > 0.3) {
        D.spr('sub' + ((t >> 3) & 1), sx, Math.round(sy + (moving || go ? 0 : Math.sin(t / 18) * 1.5)));
        // bubbles: a trail while it moves or dives, a few lazily otherwise
        const n = go ? 8 : moving ? 5 : 2;
        for (let i = 0; i < n; i++) { const ph = (t * (go ? 2 : 1) + i * 13) % 40, bx = sx + 2 + Math.sin(ph / 5 + i) * 2, by = sy + 4 - ph * 1.2; if (by > 18) D.spr(ph < 20 ? 'bub' : 'bubS', bx, by); }
        // the hull lamp's beam
        if (!go) { gg.save(); gg.beginPath(); gg.moveTo(sx + 24, sy + 9); gg.lineTo(COLW, sy - 2); gg.lineTo(COLW, sy + 20); gg.closePath(); gg.clip(); K.dith(sx + 20, sy - 4, COLW - sx, 26, 'l', 3); gg.restore(); }
      }
    }
    // ---- the plan keys
    rows.forEach((r, i) => {
      const on = i === st.sel, e = st.enter(i), y = CY0 + i * (CH + CG);
      let x = CX0 + Math.round((1 - e) * 260);
      if (go && !on) x += Math.round(K.inn(K.k(st.gf, 2, 22)) * 260);
      if (x > W) return;
      // a link from the depth scale to the key
      if (on && !go) for (let xx = COLW + 3; xx < x - 1; xx += 2) D.px(xx, rowY(i), (xx + (t >> 1)) % 4 < 2 ? 'B' : 'C');
      const lit = on && !(go && (st.gf >> 2) & 1 && st.gf < 20);
      g.consoleFrame(x, y, x + CW, y + CH, { t });
      if (on) {
        D.rect(x + 9, y + 5, CW - 18, CH - 10, 'A');
        for (let yy = y + 6; yy < y + CH - 5; yy += 2) D.rect(x + 9, yy, CW - 18, 1, 'z');
        D.frame(x + 8, y + 4, CW - 16, CH - 8, lit ? 'B' : 'C');
        SL.shine(x + 9, y + 5, CW - 18, CH - 10, t, 'y', 90, 4);
      }
      const tx = x + 13, c1 = on ? (lit ? '7' : 'x') : '9', c2 = on ? 'B' : '3';
      D.text(r.name, tx, y + 7, on ? 'm' : '8', { s: 2, sh: on ? 'n' : '1' });
      SL.icon(r.ic, tx, y + 23, on ? (r.ic === 'skull' ? '6' : 'p') : '3', on ? 's' : '3'); D.text(r.l1, tx + 10, y + 23, c2, { sh: false });
      // the depth on the scale at the left
      if (e > 0.5) D.text(r.depth, COLW - 4, rowY(i) + 6, on ? '7' : '6', { a: 'r', sh: '0' });
          });
    // ---- the scope console at the right
    {
      const ek = K.out(K.k(t, 6, 24)), ox = Math.round((1 - ek) * 140);
      g.consoleFrame(212 + ox, 24, 318 + ox, 180, { t });
      const r = rows[st.sel], show = st.since < 7 ? rows[st.old] : r;
      gg.save(); gg.beginPath(); gg.rect(222 + ox, 30, 86, 144); gg.clip();
      scope(show, t, SX + ox, SY);
      // the re-tune: a bright line sweeping down the scope when the plan changes
      if (st.since < 14) { const yy = 30 + st.since / 14 * 110; D.rect(222 + ox, yy, 86, 2, 'B'); K.dith(222 + ox, 30, 86, yy - 30, 'k', 6); }
      D.text('SONAR', SX + ox, SY + SR + 5, 'i', { a: 'c', sh: false });
      D.text(r.name, SX + ox, 140, 'x', { a: 'c', sh: false });
      if (r.lv) SL.stars(SX + ox - 12, 151, r.lv, 3, 'm', '2'); else SL.icon(st.done ? 'check' : 'book', SX + ox - 3, 151, st.done ? 'B' : 'x', 'A');
      if (r.board) { SL.icon('crown', 226 + ox, 162, 'm', 'n'); D.text(SL.num(st.best(st.sel)), 236 + ox, 162, 'm', { sh: false }); }
      else D.text(st.done ? 'CLEARED!' : 'NEW!', SX + ox, 162, st.done ? 'B' : ((t >> 4) & 1 ? 'l' : 'm'), { a: 'c', sh: false });
      gg.restore();
    }
    // ---- Maru on the comm
    {
      const ek = K.out(K.k(t, 14, 30)), oy = Math.round((1 - ek) * 70);
      const line = go ? 'DIVE! DIVE!' : rows[st.sel].say, lt = go ? st.gf * 2 : Math.max(0, st.since === 999 ? t - 20 : st.since);
      g.comm(MX, MY + oy, MW, line, lt, { talk: true, wink: !go, c: go ? 'm' : 'B' });
    }
    if (!go) D.text('A / START = GO', 190, 230 - 2, '8', { a: 'c', sh: '0' });
    // ---- the dive: the screen goes dark from the top down
    if (go) { const k = K.k(st.gf, 22, 50), hh = Math.round(k * H); K.dith(0, 0, W, hh, '0', 16); K.dith(0, hh, W, 10, '0', 8); }
    if (S.tutDone > 0) { S.tutDone--; g.banner('TRAINING CLEAR!', 'm', -10); }
  },
});
})();
