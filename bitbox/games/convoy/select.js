/* CONVOY KING — the mode select (こあ2 2026-12-13「難易度選択画面がやや殺風景なので豪華にテコ入れを」).
   The night highway. SELECT MODE is a green guide sign on a gantry over the road. Below it Buck's chrome rear-view mirror
   shows what's coming up behind for that mode (EASY: an empty desert road, one biker far back; NORMAL: chain riders and a
   firebomber closing in; ARCADE: a sidecar gunner, a hot rod and a dune buggy all at once, bottles flying; TRAINING: a
   course of cones). The modes are the exit signs along the shoulder: green with a yellow EXIT tab, white letters, the stars
   and the best score; TRAINING is the blue TRUCK STOP sign. The chosen sign is lit, the others stand dark. Buck's rig
   drives up the lane at the left and changes to the chosen exit. Choosing: the air horn — HONK! — the headlights flash,
   the rig floors it off the top of the screen and 10-4! ROLL OUT! comes over the CB. Shared bookkeeping: js/modesel.js.
   Loaded last (screens.js puts the old select screen in with Object.assign). TRAINING only when the game has a tutorial. */
(function () {
'use strict';
const G = window.ConvoyGame; if (!G || !G._h) return;
const { D } = BB, K = BBCard, SL = BBSel;
const { drawRot, SW, SH } = G._h;
const MX = 22, MY = 40, MW = 196, MH = 80;                // the mirror
const CX = 46, CW = 184, BIG = 48, SMALL = 24, GAP = 7, CY0 = 146;
const LX = 22;                                            // the rig's lane (its middle)
const WHITE = { fill: ['7', '7', 'D', 'D', 'E'], ol: 'j', sh: '0', sd: 1 };
const CHROME = { fill: ['7', 'D', '6', '6', '5', '8', '9'], hi: '7', lo: '3', ol: '0', ol2: 'q', sh: 'r', sd: 2 };

const ROWS = g => {
  const r = [
    { key: 'easy', board: 'easy', name: 'EASY', l1: 'CONTINUE x 2', l2: 'ONE TRIP', lv: 1, exit: 'EXIT 1' },
    { key: 'normal', board: 'normal', name: 'NORMAL', l1: 'CONTINUE x ' + g.contStock(), l2: 'THE FULL RUN', lv: 2, exit: 'EXIT 2' },
    { key: 'arcade', board: 'arcade', name: 'ARCADE', l1: 'NO CONTINUE', l2: 'MEANER HYENAS', lv: 3, exit: 'EXIT 3' },
  ];
  if (g.startTutorial) r.push({ key: 'train', name: 'TRAINING', l1: 'LEARN BY DRIVING', l2: 'TRUCK STOP', lv: 0, exit: 'P' });
  return r;
};
const rowY = (i, sel) => CY0 + i * (SMALL + GAP) + (i > sel ? BIG - SMALL : 0);
const rowYf = cur => { const i = Math.floor(cur), f = cur - i; return rowY(i, i) + f * (SMALL + GAP); };

// the road behind, in the mirror (seen from above, the rig's tail at the top, the hyenas coming up from below)
function behind(i, t, f) {
  const x0 = MX, y0 = MY, cx = MX + MW / 2;
  D.rect(x0, y0, MW, MH, i === 0 ? 'e' : 'f');
  for (let y = y0; y < y0 + MH; y += 3) { const k = ((y * 7) % 11); if (k < 2) D.rect(x0 + (y * 13) % MW, y, 2, 1, 'd'); }
  D.rect(cx - 50, y0, 100, MH, '9'); D.rect(cx - 50, y0, 2, MH, 'D'); D.rect(cx + 48, y0, 2, MH, 'D');
  for (let y = y0 - 12 + ((f * 3) % 12); y < y0 + MH; y += 12) { D.rect(cx - 17, y, 2, 6, 'm'); D.rect(cx + 15, y, 2, 6, 'm'); }
  // the back of our last trailer at the top
  drawRot('tr_water', cx, y0 + 4, Math.PI);
  const ride = (name, x, y, a) => { drawRot(name, x + 2, y + 2, a || 0, '1'); drawRot(name, x, y, a || 0); };
  if (i === 0) {
    ride('spike0', cx + 30 + Math.sin(t / 40) * 6, y0 + MH - 10 + Math.sin(t / 30) * 4);
    for (let k = 0; k < 2; k++) drawRot('tumble', x0 + 20 + ((t * 0.6 + k * 90) % (MW - 20)), y0 + 30 + k * 26, t / 6);
  } else if (i === 1) {
    for (let k = 0; k < 2; k++) { const bx = cx + (k ? 28 : -30) + Math.sin(t / 18 + k) * 6, by = y0 + 40 + Math.sin(t / 24 + k * 2) * 10; ride(k ? 'torch0' : 'spike0', bx, by); if (!k && (t >> 3) & 1) drawRot('chain', bx + 6, by - 8, f * 0.5); }
    const q = (t % 50) / 50; if (q < 0.8) D.spr('bottle', cx + 28 - q * 30, y0 + 30 - Math.sin(q * Math.PI) * 14);
  } else if (i === 2) {
    ride('rod', cx - 30 + Math.sin(t / 10) * 6, y0 + 44 + Math.sin(t / 14) * 8);
    ride('sidecar', cx + 26 + Math.sin(t / 12) * 4, y0 + 36 + Math.cos(t / 9) * 6);
    ride('buggy', cx + Math.sin(t / 16) * 10, y0 + MH - 6);
    for (let k = 0; k < 3; k++) { const q = ((t * 1.5 + k * 30) % 60) / 60; D.rect(cx + 26 - k * 3, y0 + 30 - q * 30, 1, 3, 'l'); }
  } else {
    for (let k = 0; k < 6; k++) { const y = y0 + ((k * 22 + f * 2) % (MH + 30)) - 10; D.spr('cone', cx - 4 + (k & 1 ? 22 : -24), y); }
    if ((t >> 4) & 1) D.text('SLALOM!', cx, y0 + MH - 12, 'l', { a: 'c', sh: '0' });
  }
}

// the mirror: chrome rim, rounded corners, the stem up to the gantry, a glare across the glass
function mirror(t, f, sel, since) {
  const g = D.g;
  D.rect(SW / 2 - 3, MY - 8, 6, 8, '8'); D.rect(SW / 2 - 3, MY - 8, 1, 8, '7');
  D.rect(MX - 4, MY - 2, MW + 8, MH + 4, '9'); D.rect(MX - 2, MY - 4, MW + 4, MH + 8, '9');
  D.rect(MX - 3, MY - 1, MW + 6, MH + 2, '8'); D.rect(MX - 1, MY - 3, MW + 2, MH + 6, '8'); D.rect(MX - 1, MY - 3, MW + 2, 1, '7');
  g.save(); g.beginPath(); g.rect(MX, MY, MW, MH); g.clip();
  behind(sel, t, f);
  if (since < 10) K.dim(SW, SH, '0', 16 * (1 - since / 10), MY, MY + MH);
  for (let k = 0; k < 30; k++) D.px(MX + 20 + k * 2, MY + 4 + k, '6');
  for (let k = 0; k < 20; k++) D.px(MX + 32 + k * 2, MY + 4 + k, '6');
  g.restore();
  D.text('OBJECTS IN MIRROR', SW / 2, MY + MH + 6, '8', { a: 'c', sh: '0' });
}

// a guide sign: green (or blue) board, white border, rounded corners, its posts
function sign(x, y, w, h, c, lit) {
  D.rect(x + 2, y + 2, w, h, '0');
  D.rect(x + 1, y, w - 2, h, c); D.rect(x, y + 1, w, h - 2, c);
  D.frame(x + 2, y + 2, w - 4, h - 4, lit ? '7' : '8');
  if (lit) K.dith(x + 3, y + 3, w - 6, 6, '7', 2);
}

SL.install(G, {
  goLen: 56, rec: 'convoy',
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'arcade'][i]); if (g.onStart) g.onStart(); },
  draw(g, st) {
    const S = g.S, t = st.t, f = S.frame || t, go = st.go, gf = st.gf, gg = D.g, rows = st.rows, sel = st.sel;
    D.clear('0'); g.menuBg(f);
    // ---- the rig's lane down the left
    D.rect(LX - 16, 0, 32, SH, '1'); D.rect(LX - 16, 0, 1, SH, '8'); D.rect(LX + 15, 0, 1, SH, '3');
    for (let y = ((f * 2) % 16) - 16; y < SH; y += 16) D.rect(LX + 14, y, 1, 8, 'D');
    // ---- the gantry and the SELECT MODE sign
    const gy = Math.round(6 - (1 - K.out(K.k(t, 0, 18))) * 40);
    D.rect(0, gy + 6, SW, 4, '9'); D.rect(0, gy + 6, SW, 1, '8'); for (let x = 0; x < SW; x += 8) D.px(x + ((x >> 3) & 1) * 4, gy + 8, '3');
    sign(48, gy, 144, 28, 'i', true);
    K.big('SELECT MODE', SW / 2, gy + 9, Object.assign({ s: 1, a: 'c' }, WHITE, { s: 2, sp: -3 }));
    // ---- the mirror
    mirror(t, f, sel, st.since);
    // ---- the exit signs
    rows.forEach((r, i) => {
      const on = i === sel, e = st.enter(i), y = rowY(i, sel), h = on ? BIG : SMALL, c = r.lv ? 'i' : 'z';
      let x = CX + Math.round((1 - e) * 200);
      if (go && !on) x += Math.round(K.inn(K.k(gf, 4, 24)) * 200);
      if (x > SW) return;
      if (on) {
        const pk = K.back(st.pop), sc = 0.92 + 0.08 * pk, flash = go && gf < 20 && (gf >> 2) & 1;
        gg.save(); gg.translate(x + CW / 2, y + h / 2); gg.scale(sc, sc); gg.translate(-(x + CW / 2), -(y + h / 2));
        // the EXIT tab on top
        const tw = D.tw(r.exit) + 10; D.rect(x + CW - tw - 6, y - 9, tw, 11, '0'); D.rect(x + CW - tw - 7, y - 10, tw, 11, r.lv ? 'm' : '7'); D.text(r.exit, x + CW - tw / 2 - 7, y - 8, r.lv ? '1' : 'z', { a: 'c', sh: false });
        sign(x, y, CW, h, flash ? 'h' : c, true);
        K.big(r.name, x + 10, y + 7, Object.assign({}, WHITE, { s: 2, sp: -2, ol: r.lv ? 'j' : 'A' }));
        D.text(r.l1, x + 10, y + 27, 'l', { sh: '0' }); D.text(r.l2, x + 10, y + 37, '7', { sh: '0' });
        if (r.lv) SL.stars(x + CW - 34, y + 7, r.lv, 3, 'l', r.lv ? 'j' : 'A');
        else SL.icon(st.done ? 'check' : 'book', x + CW - 18, y + 7, st.done ? 'g' : 'l', 'A');
        const b = r.board ? st.best(i) : 0; if (b) { D.text(D.num(b, 7), x + CW - 9, y + 18, '7', { a: 'r', sh: '0' }); SL.icon('crown', x + CW - 75, y + 18, 'm', 'n'); }
        // an arrow down to the lane: this way
        const ax = x - 10, ay = y + h / 2 - 3, nud = (t >> 3) & 1;
        for (let k = 0; k < 4; k++) D.rect(ax - k - nud, ay + 3 - k, 1, 1 + k * 2, 'l');
        SL.shine(x + 3, y + 3, CW - 6, h - 6, t, 'h', 120, 4);
        gg.restore();
      } else {
        sign(x + 12, y, CW - 24, h, c === 'i' ? 'j' : 'A', false);
        D.text(r.name, x + 24, y + 8, '6', { sh: '0' });
        D.text(r.exit, x + CW - 20, y + 8, '8', { a: 'r', sh: false });
      }
    });
    // ---- Buck's rig in the lane by the chosen exit; on GO: HONK!, lights, and off the top
    const ry = rowYf(st.cur) + BIG / 2 - (go ? K.inn(K.k(gf, 16, 44)) * 260 : 0), sway = st.since < 10 ? Math.sin(st.since / 10 * Math.PI) * 0.25 : 0;
    if (ry > -40) {
      if (go && gf > 4) { const on = (gf >> 2) & 1; if (on) for (const s of [-5, 5]) { gg.globalAlpha = 0.5; K.disc(LX + s, ry - 20, 5, 'l'); gg.globalAlpha = 1; } }
      drawRot('rig', LX + 2, ry + 2, sway, '1'); drawRot('rig', LX, ry, sway);
      if (go && gf > 16) for (let k = 0; k < 6; k++) D.rect(LX - 6 + (k % 3) * 5, ry + 18 + ((k * 5 + gf * 3) % 18), 2, 3, k & 1 ? '8' : '9');
    }
    if (go) {
      if (gf < 26) { const k = K.k(gf, 0, 6); D.text('HONK!', LX + 2, Math.round(rowYf(st.cur) - 10 - k * 8), (gf >> 1) & 1 ? 'l' : '7', { a: 'c', sh: '0' }); }
      if (gf > 14) {
        D.rect(0, 270, SW, 30, '0'); D.rect(0, 270, SW, 1, 'q'); D.rect(0, 299, SW, 1, 'q');
        K.big('10-4! ROLL OUT!', SW / 2, 278, Object.assign({}, CHROME, { s: 2, sp: -3, a: 'c', fx: i => (K.k(gf, 14 + i, 18 + i) <= 0 ? { hide: 1 } : null) }));
      }
      if (gf > 38) K.dim(SW, SH, '0', Math.round(16 * K.k(gf, 38, 56)));
    } else SL.hint(SW / 2 + 12, SH - 12, '7', t, 'A / START = GO', '0');
    if (S.tutDone > 0) { S.tutDone--; g.banner('TRAINING CLEAR!', 'm'); }
  },
});
})();
