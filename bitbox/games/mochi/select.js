/* ぺったんたん！ — the mode select (こあ2 2026-12-13「難易度選択画面がやや殺風景なので豪華にテコ入れを」).
   A moon-viewing night on the veranda: the modes are lacquer plaques that turn to washi with the King's seal when chosen,
   Tsukimi hops from plaque to plaque, and a round moon window (marumado) shows what each mode is like — behind sliding
   shoji that close and open again when the choice changes. Kurobane keeps watch from the window's top. Choosing stamps
   the plaque, Tsukimi cheers, Kurobane flies off and the night fades into the stage card. Shared bookkeeping: js/modesel.js. */
(function () {
'use strict';
const { D } = BB, K = BBCard, SL = BBSel;
const G = BB.GAMES.find(g => g.id === 'mochi'); if (!G) return;
const W = 320, H = 240;
const CX = 263, CY = 100, R = 48;            // the moon window
const CW = 184, CH0 = 40, GAP = 4, X0 = 22, Y0 = 38;   // the plaques

let TUTN = 0;
const ROWS = g => [
  // the continues are under the window, not on the plaques (こあ2 2026-12-15「アーケードモードもコンテニューは通常モードと揃えます」
  // 「共通にするのでモード下のコンテニュー数は出さずに、別のところに出す」): ARCADE has NORMAL's now
  { key: 'easy', board: 'easy', name: 'EASY', ic: 'heart', l1: 'GENTLE YOKAI', l2: 'ONE ROUND ONLY', lv: 1, cont: 2 },
  { key: 'normal', board: 'normal', name: 'NORMAL', ic: 'heart', l1: 'THE FULL GAME', l2: 'ROUNDS GET FASTER', lv: 2, cont: g.contStock() },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', ic: 'skull', l1: '+ KASA-OBAKE', l2: 'FOR EXPERTS', lv: 3, cont: g.contStock() },
  { key: 'tut', name: 'TUTORIAL', ic: 'book', l1: 'LEARN BY PLAYING', l2: (TUTN || (TUTN = SL.tutCount(g))) + ' SHORT LESSONS', lv: 0 },
];

// cached pictures: the moon's face, the window's wooden ring, the shoji panel
let ART = null;
function art() {
  if (ART) return ART;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const pp = (c) => { const x = c.getContext('2d'); return (px, py, k, w, h) => { x.fillStyle = BB.PAL[k]; x.fillRect(px, py, w || 1, h || 1); }; };
  // the window's ring: lacquered wood with a gold inner rim and a few grain lines
  const ring = mk(R * 2 + 17, R * 2 + 17), pr = pp(ring), rc = R + 8;
  for (let y = 0; y < ring.height; y++) for (let x = 0; x < ring.width; x++) {
    const dx = x - rc + 0.5, dy = y - rc + 0.5, d = Math.sqrt(dx * dx + dy * dy);
    if (d > R + 8 || d < R) continue;
    const a = Math.atan2(dy, dx);
    let k = d > R + 7 ? 'f' : d < R + 1 ? 'm' : d < R + 2 ? 'n' : 'e';
    if (k === 'e') { if (dy < -d * 0.55 && d > R + 4) k = 'd'; else if (dy > d * 0.6 && d > R + 3) k = 'f'; if (((a * 18 + d * 0.7) | 0) % 9 === 0) k = 'd'; }
    pr(x, y, k);
  }
  // the moon: a big pale disc with soft craters (drawn once)
  const moon = mk(R * 2, R * 2), pm = pp(moon);
  for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) {
    const dx = x - R + 0.5, dy = y - R + 0.5; if (dx * dx + dy * dy > R * R) continue;
    pm(x, y, 'D');
  }
  const crater = (x, y, r) => { for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) pm(x + xx, y + yy, (xx + yy < -r * 0.6) ? 'D' : 'E'); };
  crater(30, 34, 9); crater(62, 26, 5); crater(70, 54, 7); crater(40, 62, 4); crater(22, 52, 3); crater(54, 44, 3);
  // a shoji panel (half the window's width, the whole height): paper with a wooden lattice
  const sho = mk(R + 2, R * 2), ps = pp(sho);
  ps(0, 0, 'E', R + 2, R * 2); ps(1, 0, 'D', R, R * 2);
  for (let x = 0; x < R + 2; x += 12) ps(x, 0, 'F', 1, R * 2);
  for (let y = 0; y < R * 2; y += 14) ps(0, y, 'F', R + 2, 1);
  ps(0, 0, 'e', 2, R * 2); ps(R, 0, 'e', 2, R * 2);
  return (ART = { ring, moon, sho });
}

// grass on the hill inside the window and along the veranda
function susuki(x, y, h, t, i, c, c2) {
  const sw = Math.round(Math.sin(t / 40 + i * 1.7) * 2);
  for (let k = 0; k < h; k++) D.px(x + Math.round(sw * k / h), y - k, c);
  D.rect(x + sw - 1, y - h - 3, 2, 4, c2); D.px(x + sw + 1, y - h - 2, c2);
}

// one mode's little scene in the moon window (clipped to it). t: frames
function scene(i, t) {
  const gy = CY + 28;   // the hill's top
  // the hill
  D.rect(CX - R, gy, R * 2, R, 'k'); D.rect(CX - R, gy, R * 2, 1, 'j');
  for (let k = 0; k < 9; k++) susuki(CX - R + 6 + k * 11, gy + 1, 8 + (k * 5) % 6, t, k, 'j', 'F');
  const cyc = (per) => (t % per) / per;
  if (i === 0) {
    // EASY: Tsukimi strolls, a sleepy wisp drifts after her, dango hang in the air
    const u = cyc(420), x = CX - R - 16 + u * (R * 2 + 32);
    for (let k = 0; k < 3; k++) { const dx = CX - 30 + k * 30, dy = gy - 30 + Math.round(Math.sin(t / 30 + k) * 2); if (x < dx) D.spr('dango_p', dx - 4, dy); }
    D.spr(((t >> 4) & 1) ? 'py_run1' : 'py_run3', x, gy - 16);
    const wx = x - 34, wy = gy - 22 + Math.round(Math.sin(t / 24) * 3);
    D.spr(((t >> 5) & 1) ? 'wisp0' : 'wisp1', wx, wy, { a: 0.85 });
    if ((t % 90) < 60) D.text('z', wx + 14, wy - 6 - ((t % 90) >> 4), '8', { sh: false });
  } else if (i === 1) {
    // NORMAL: a dash across the hill with a tanuki on her heels, grabbing dango as she goes
    const u = cyc(200), x = CX - R - 16 + u * (R * 2 + 56);
    for (let k = 0; k < 4; k++) { const dx = CX - 36 + k * 22, dy = gy - 14 - (k & 1) * 10; if (x + 8 < dx) D.spr('dango_p', dx - 4, dy); else if (x + 8 - dx < 10) K.spark(dx, dy + 4, 3, 'l', 'm'); }
    const jump = (t % 50) < 18, jy = jump ? Math.round(Math.sin((t % 50) / 18 * Math.PI) * 12) : 0;
    D.spr(jump ? 'py_jump' : ['py_run0', 'py_run1', 'py_run2', 'py_run3'][(t >> 2) & 3], x, gy - 16 - jy);
    D.spr(((t >> 3) & 1) ? 'tanuki0' : 'tanuki1', x - 28, gy - 16);
  } else if (i === 2) {
    // ARCADE: the hopping umbrella ghost and the oni close in from both sides
    const u = cyc(240), x = CX - R - 16 + u * (R * 2 + 56);
    D.spr(['py_run0', 'py_run1', 'py_run2', 'py_run3'][(t >> 2) & 3], x, gy - 16);
    const hop = Math.abs(Math.sin(t / 9)) * 14;
    D.spr(((t >> 3) & 1) ? 'kasa0' : 'kasa1', x - 26, gy - 16 - hop);
    D.spr(((t >> 4) & 1) ? 'oni0' : 'oni1', x - 58, gy - 32);
    if ((t >> 3) & 1) D.text('!', x + 5, gy - 30, 'p', { sh: '1' });
  } else {
    // TUTORIAL: Kurobane points at a lesson; Tsukimi practises a jump over a dango, an A button lights up as she does
    D.spr(((t >> 4) & 1) ? 'tg_idle0' : 'tg_idle1', CX + 14, gy - 24, { flip: true });
    const ph = t % 60, jy = ph < 24 ? Math.round(Math.sin(ph / 24 * Math.PI) * 16) : 0;
    D.spr('dango_p', CX - 12, gy - 9);
    D.spr(jy ? 'py_jump' : 'py_stand', CX - 30 + (ph < 24 ? ph : 24) * 0.9, gy - 16 - jy);
    const on = ph < 8; K.disc(CX - 30, gy - 40, 6, on ? 'p' : 'q'); K.disc(CX - 30, gy - 41, 5, on ? 't' : 'p'); D.text('A', CX - 33, gy - 44, '7', { sh: false });
    // his pointer stick
    for (let k = 0; k < 10; k++) D.px(CX + 12 - k, gy - 16 - (k >> 1) + (ph < 30 ? 0 : 1), 'F');
  }
}

SL.install(G, {
  rec: 'mochi', goLen: 50,
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'arcade'][i]); if (g.onStart) g.onStart(); },
  draw(g, st) {
    const t = st.t, A = art(), gg = D.g, go = st.go;
    // ---- the night: sky bands, stars, a drifting cloud, the far hills
    D.clear('1'); K.dith(0, 0, W, 70, '2', 8); K.dith(0, 0, W, 34, '2', 16); K.dith(0, 150, W, 90, 'I', 8);
    for (let i = 0; i < 46; i++) { const x = (i * 97 + 13) % 320, y = (i * 53 + 7) % 170; const tw = ((t >> 3) + i * 5) % 23; if (tw) D.px(x, y, i % 5 ? '3' : (tw < 3 ? '7' : '5')); }
    for (let k = 0; k < 2; k++) { const x = ((t * (0.12 + k * 0.08) + k * 170) % 420) - 60, y = 54 + k * 74; for (let j = 0; j < 4; j++) K.disc(x + j * 11, y - (j === 1 || j === 2 ? 3 : 0), 6, '3'); D.rect(x - 5, y + 2, 44, 4, '3'); K.dith(x - 5, y + 6, 44, 2, '3', 8); }
    // ---- the veranda's edge and swaying grass at the bottom
    D.rect(0, 218, W, 22, 'f'); D.rect(0, 218, W, 1, 'd'); D.rect(0, 219, W, 1, 'e'); for (let x = 0; x < W; x += 40) D.rect(x, 220, 1, 20, '1');
    for (let k = 0; k < 22; k++) susuki(4 + k * 15 + (k * 7) % 5, 218, 10 + (k * 7) % 8, t, k, 'I', 'F');
    // ---- title
    const tk = K.out(K.k(t, 0, 16));
    K.big('SELECT MODE', X0 + CW / 2, 10 - Math.round((1 - tk) * 30), { s: 2, fill: ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: '7', ol: 'f', ol2: '1', sh: '0', sd: 1, a: 'c' });
    // ---- the plaques
    const rows = st.rows, cur = st.cur;
    rows.forEach((r, i) => {
      const on = i === st.sel, e = st.enter(i), y = Y0 + i * (CH0 + GAP);
      let x = X0 - Math.round((1 - e) * 220);
      if (on) x += Math.round(K.back(st.pop) * 6);
      if (go && !on) x -= Math.round(K.inn(K.k(st.gf, 4, 24)) * 230);
      if (x < -CW) return;
      // hanging cords to the beam above
      if (on) {
        // washi with the seigaiha border, ink text, the King's seal with the stars of the mode
        SL.box(x, y, CW, CH0, 'D', '7', 'E', 'f');
        gg.drawImage(g.cardStrip(), 0, 0, CW - 2, 4, x + 1, y + 1, CW - 2, 4);
        D.rect(x + 1, y + 5, CW - 2, 1, 'q');
        SL.shine(x + 1, y + 6, CW - 2, CH0 - 7, t, '7', 100, 4);
        D.text(r.name, x + 8, y + 7, 'q', { s: 2, sh: 'E' });
        SL.icon(r.ic, x + 8, y + 23, r.ic === 'skull' ? 'f' : 'q', r.ic === 'heart' ? 's' : 'D');
        D.text(r.l1, x + 18, y + 23, 'f', { sh: false }); D.text(r.l2, x + 8, y + 31, 'F', { sh: false });
        // seal (square vermilion stamp) at the right
        const sk = go ? K.k(st.gf, 0, 7) : 1, sz = Math.round(22 + (1 - sk) * 16), sx = x + CW - 16 - (sz >> 1), sy = y + 14 - (sz >> 1);
        if (!go || sk >= 1) {
          if (r.lv) { D.rect(x + CW - 27, y + 3, 22, 22, 'q'); D.frame(x + CW - 25, y + 5, 18, 18, 'D'); for (let s = 0; s < r.lv; s++) SL.icon('star', x + CW - 23 + (r.lv === 1 ? 5 : r.lv === 2 ? s * 7 + 1 : (s === 2 ? 4 : s * 7)), y + (r.lv === 3 ? (s === 2 ? 14 : 7) : 10), 'D'); }
          else { D.rect(x + CW - 27, y + 3, 22, 22, st.done ? 'q' : 'F'); D.frame(x + CW - 25, y + 5, 18, 18, 'D'); SL.icon(st.done ? 'check' : 'book', x + CW - 19, y + 10, 'D', 'E'); }
        }
        if (go) {
          // the GO seal slams down over it
          if (sk < 1) D.rect(sx + 3, sy + 3, sz, sz, 'E');
          D.rect(sx, sy, sz, sz, 'q'); D.frame(sx + 2, sy + 2, sz - 4, sz - 4, 'D');
          if (sk >= 1) { D.text('GO', sx + sz / 2 - 7, sy + sz / 2 - 3, 'D', { sh: false }); if (st.gf < 16) for (let s = 0; s < 6; s++) { const a = s / 6 * Math.PI * 2, d = 14 + st.gf; D.px(sx + sz / 2 + Math.cos(a) * d, sy + sz / 2 + Math.sin(a) * d, 'l'); } }
        }
      } else {
        // lacquer, gold edge, dim text
        SL.box(x, y, CW, CH0, 'I', 'H', '1', '0');
        D.rect(x + 2, y + 2, CW - 4, 1, 'v');
        D.text(r.name, x + 8, y + 8, '8', { s: 2, sh: '1' });
        SL.icon(r.ic, x + 8, y + 26, '9'); D.text(r.l1, x + 18, y + 26, '9', { sh: false });
        if (r.lv) SL.stars(x + CW - 6 - r.lv * 8, y + 4, r.lv, r.lv, '9', '9');
      }
      D.px(x + 2, y + 2, on ? 'm' : 'F'); D.px(x + CW - 3, y + 2, on ? 'm' : 'F'); D.px(x + 2, y + CH0 - 3, on ? 'm' : 'F'); D.px(x + CW - 3, y + CH0 - 3, on ? 'm' : 'F');
    });
    // ---- Tsukimi, the cursor: hops between plaques
    {
      const fy = Y0 + cur * (CH0 + GAP) + 14, moving = st.since < 8, hop = moving ? Math.round(Math.sin(st.since / 8 * Math.PI) * 8) : 0;
      let sp = moving ? 'py_jump' : ((t >> 5) & 1 ? 'py_stand' : ((t % 64) < 4 ? 'py_blink' : 'py_stand'));
      if (go) sp = (st.gf >> 3) & 1 ? 'py_cheer' : 'py_jump';
      const gy2 = go ? Math.round(Math.abs(Math.sin(st.gf / 8 * Math.PI)) * 6) : 0;
      if (st.enter(0) > 0.5) D.spr(sp, 3, fy - hop - gy2);
    }
    // ---- the moon window: the scene (old one behind the shoji until they shut), the ring, Kurobane on top
    {
      const ek = K.out(K.k(t, 6, 26)), cy = CY + Math.round((1 - ek) * 180);
      const shut = st.since < 18 ? Math.sin(K.k(st.since, 0, 18) * Math.PI) : 0, show = st.since < 9 ? st.old : st.sel;
      gg.save(); gg.beginPath(); gg.arc(CX, cy, R, 0, Math.PI * 2); gg.clip();
      D.rect(CX - R, cy - R, R * 2, R * 2, '2'); K.dith(CX - R, cy - R, R * 2, R, '3', 6);
      gg.drawImage(A.moon, CX - R + 16, cy - R - 4, R * 2 - 18, R * 2 - 18);
      if (cy === CY) scene(show, t);
      // the shoji slide in from both sides and back
      const sw = Math.round((R + 2) * shut);
      if (sw > 0) { gg.drawImage(A.sho, CX - R - (R + 2) + sw, cy - R); gg.drawImage(A.sho, CX + R - sw, cy - R); }
      gg.restore();
      gg.drawImage(A.ring, CX - R - 8, cy - R - 8);
      // Kurobane: perched on top, flies off when the mode is chosen
      if (go) { const k = K.inn(K.k(st.gf, 2, 30)); D.spr((st.gf >> 2) & 1 ? 'tg_fly0' : 'tg_fly1', CX - 8 - k * 120, cy - R - 26 - k * 60, { flip: true }); }
      else D.spr(((t >> 4) & 1) ? 'tg_idle0' : 'tg_idle1', CX - 8, cy - R - 22, { flip: true });
      // under the window: the mode's name on a ribbon, the best score
      const r = rows[st.sel], ry = cy + R + 14;
      if (ek >= 1) {
        const w = D.tw(r.name) + 20, rx = CX - (w >> 1);
        D.rect(rx, ry, w, 12, 'q'); D.rect(rx, ry, w, 1, 'p'); D.rect(rx, ry + 11, w, 1, 'r');
        for (let k = 0; k < 5; k++) { D.rect(rx - 6 + k, ry + 1 + k, 6 - k, 1, 'r'); D.rect(rx - 6 + k, ry + 10 - k, 6 - k, 1, 'r'); D.rect(rx + w, ry + 1 + k, 6 - k, 1, 'r'); D.rect(rx + w, ry + 10 - k, 6 - k, 1, 'r'); }
        D.text(r.name, CX, ry + 3, 'D', { a: 'c', sh: 'r' });
        if (r.board) {
          SL.icon('crown', CX - 44, ry + 18, 'm', 'n'); D.text('BEST ' + SL.num(st.best(st.sel)), CX - 34, ry + 18, 'm', { sh: '1' });
          const ct = 'CONTINUE x ' + r.cont, cx = CX - ((D.tw(ct) + 10) >> 1); SL.icon('heart', cx, ry + 29, 'q', 's'); D.text(ct, cx + 10, ry + 29, 'm', { sh: '1' });   // (the DIP's CONTINUE: as the mode here)
        }
        else D.text(st.done ? 'CLEARED!' : 'NEW!', CX, ry + 18, st.done ? 'B' : ((t >> 4) & 1 ? 'l' : 'm'), { a: 'c', sh: '1' });
      }
    }
    // ---- hint, then the fade out into the stage card
    if (!go) SL.hint(W / 2, 228, 'E', t, 'A / START = GO', 'f');
    if (go) K.dim(W, H, '0', 16 * K.k(st.gf, 26, 48));
  },
});
})();
