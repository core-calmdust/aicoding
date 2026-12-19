/* DEMOLITION DROP — the mode select (こあ2 2026-12-13「難易度選択画面がやや殺風景なので豪華にテコ入れを」).
   The demolition site at night, the KRUSH tower lit behind it. SELECT MODE
   in the logo's chunky letters. The blueprint board shows that mode's job as a little floor in section, drawn on as you
   choose (EASY: a guard dozing while a tenant tiptoes out; NORMAL: goons on patrol, Hanna pounds one flat; ARCADE: a
   welder, tin bots hopping, rats and a bomb ticking; TUTORIAL: a practice crate with POUND! and the cash inside). The modes
   are the floors of a building in section, one on top of the other: the chosen floor is lit, hazard tape on its slab, its
   name stencilled big with the stars and the best score; the others are dark floors with their names on the windows.
   Hanna hops along the scaffold at the left to the chosen floor. Choosing: she winds up and slams the floor — cracks
   run across it, chunks fly, DROP! — and the floors fall away. Shared bookkeeping: js/modesel.js. Loaded last. */
(function () {
'use strict';
const { D } = BB, K = BBCard, SL = BBSel;
const G = BB.GAMES.find(g => g.id === 'wreck'); if (!G) return;
const SW = 240, SH = 320;
const BX = 16, BY = 34, BW = 208, BH = 92;               // the blueprint board
const CX = 40, CW = 188, BIG = 52, SMALL = 24, CY0 = 150; // the building in section (no gaps: floor on floor)
const SCX = 8, SCW = 28;                                  // the scaffold
const LOGO = s => ({ s, fill: ['l', 'm', 'n'], ol: '1', ow: 1, ol2: 'q', sh: '0', a: 'c' });
const STEN = s => ({ s, fill: ['l', 'm', 'n'], ol: '1', sh: '0', sd: 1 });

const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', l1: 'CONTINUE x 2', l2: 'GENTLE COLLAPSE', lv: 1 },
  { key: 'normal', board: 'normal', name: 'NORMAL', l1: 'CONTINUE x ' + g.contStock(), l2: 'THE REAL DEAL', lv: 2 },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', l1: 'NO CONTINUE', l2: 'FASTER COLLAPSE', lv: 3 },
  { key: 'tut', name: 'TUTORIAL', l1: 'LEARN TO DROP', l2: SL.tutCount(g) + ' LESSONS', lv: 0 },
];
const rowY = (i, sel) => CY0 + i * SMALL + (i > sel ? BIG - SMALL : 0);
const rowYf = cur => { const i = Math.floor(cur), f = cur - i; return rowY(i, i) + f * SMALL; };

// ---- the site at night, baked once (sky, skyline, the KRUSH tower, the fence)
let BACK = null;
function back() {
  if (BACK) return BACK;
  const c = document.createElement('canvas'); c.width = SW; c.height = SH; const prev = D.g; D.use(c.getContext('2d'));
  D.rect(0, 0, SW, SH, 'I');
  for (let i = 0; i < 60; i++) D.px((i * 97) % 240, (i * 41) % 160, i % 4 ? '5' : '7');
  for (let x = 0; x < SW; x += 14) { const h = 90 + ((x * 31) % 110); D.rect(x, SH - h, 13, h, '1'); for (let y = SH - h + 4; y < SH; y += 7) if (((x + y) >> 2) % 3) D.px(x + 4, y, '3'); }
  const tx = 150, tw = 60; D.rect(tx, 60, tw, 260, '2'); D.rect(tx + 2, 62, tw - 4, 258, '3');
  for (let y = 68; y < SH; y += 10) for (let x = tx + 6; x < tx + tw - 6; x += 9) D.rect(x, y, 5, 6, ((x * 3 + y) % 7) ? 'H' : 'm');
  D.rect(tx - 4, 52, tw + 8, 10, '1'); D.text('KRUSH', tx + tw / 2, 53, 'q', { a: 'c', sh: false });
  K.dim(SW, SH, '1', 6);
  D.use(prev); return (BACK = c);
}

// a floor in section inside the blueprint board: walls, slab, then the mode's job
function job(i, t) {
  const x0 = BX, y0 = BY, fy = y0 + BH - 14, g = D.g;
  D.rect(x0, y0, BW, BH, 'A');
  for (let x = x0; x < x0 + BW; x += 8) D.rect(x, y0, 1, BH, 'z'); for (let y = y0; y < y0 + BH; y += 8) D.rect(x0, y, BW, 1, 'z');
  // the section: ceiling slab, floor slab, the walls, the windows behind
  D.rect(x0 + 6, y0 + 10, BW - 12, 4, 'x'); D.rect(x0 + 6, fy, BW - 12, 4, 'x'); D.rect(x0 + 6, y0 + 10, 3, fy - y0 - 6, 'x'); D.rect(x0 + BW - 9, y0 + 10, 3, fy - y0 - 6, 'x');
  for (let k = 0; k < 4; k++) D.frame(x0 + 26 + k * 44, y0 + 22, 20, 18, '4');
  for (let k = 0; k < 12; k++) D.px(x0 + 20 + k * 15, fy + 6 + (k & 1), 'z');
  D.text(['JOB 01 - EASY', 'JOB 02 - NORMAL', 'JOB 03 - ARCADE', 'DRILL - TRAINING'][i], x0 + 6, y0 + 1, 'x', { sh: false });
  const hx = x0 + 40, run = (t >> 3) & 1 ? 'h_run1' : 'h_run2';
  if (i === 0) {
    // a guard asleep, a tenant tiptoes past to the exit
    D.spr((t >> 5) & 1 ? 'dozy1' : 'dozy2', x0 + 120, fy - 13);
    if ((t >> 5) & 1) D.text('Z', x0 + 140, fy - 22 - ((t >> 3) & 3), '6', { sh: false });
    const q = (t % 200) / 200; D.spr('tenant_run', x0 + 30 + q * 140, fy - 18, { tint: { s: 's', d: 'D' } });
    D.spr('h_stand', hx - 24, fy - 20);
  } else if (i === 1) {
    const ph = t % 110, gx = x0 + 150 - Math.min(1, ph / 50) * 60;
    if (ph < 64) D.spr((t >> 3) & 1 ? 'goon1' : 'goon2', gx, fy - 18, { flip: true }); else D.spr('goon_flat', gx - 1, fy - 6);
    const jumpY = ph > 46 && ph < 62 ? -Math.sin((ph - 46) / 16 * Math.PI) * 22 : 0, pound = ph > 54 && ph < 64;
    D.spr(pound ? 'h_pound' : jumpY ? 'h_jump' : run, gx - 1, fy - 20 + jumpY - (ph < 46 ? 0 : 0) + (ph < 46 ? 0 : 0) - 0);
    if (pound) { D.spr('ham_down', gx + 3, fy - 4 + jumpY); }
    if (ph >= 62 && ph < 80) { D.text('BONK!', gx + 8, fy - 34, 'l', { a: 'c', sh: '1' }); for (let k = 0; k < 4; k++) D.spr('chunk', gx - 6 + k * 7, fy - 8 - ((ph - 62) * (k + 1)) % 10); }
    D.spr((t >> 3) & 1 ? 'goon2' : 'goon1', x0 + 170, fy - 18, { flip: true });
  } else if (i === 2) {
    D.spr((t >> 2) & 1 ? 'welder_hot' : 'welder', x0 + 150, fy - 17, { flip: true });
    for (let k = 0; k < 3; k++) D.spr('spark', x0 + 146 - k * 3, fy - 10 - ((t + k * 4) % 8));
    for (let k = 0; k < 2; k++) { const bx = x0 + 70 + k * 40 + Math.sin(t / 12 + k) * 12, hop = Math.abs(Math.sin(t / 7 + k)) * 12; D.spr(hop > 6 ? 'tinbot2' : 'tinbot1', bx, fy - 13 - hop); }
    D.spr((t >> 2) & 1 ? 'rat1' : 'rat2', x0 + 20 + (t * 2) % 160, fy - 6);
    D.spr('bomb', x0 + 112, fy - 10); if ((t >> 3) & 1) D.rect(x0 + 118, fy - 13, 2, 2, 'p');
    D.spr(run, x0 + 30, fy - 20);
  } else {
    // the practice crate: POUND! — it bursts and the cash pops out
    const ph = t % 120, cx = x0 + 110;
    if (ph < 70) { D.rect(cx, fy - 14, 16, 14, 'd'); D.frame(cx, fy - 14, 16, 14, 'e'); D.rect(cx + 2, fy - 8, 12, 1, 'e'); }
    else { for (let k = 0; k < 4; k++) D.spr('chunk', cx + k * 4 - 2 + (k - 1.5) * (ph - 70) * 0.4, fy - 6 - Math.sin((ph - 70) / 20) * 10); D.spr('cash', cx + 4, fy - 22 - Math.min(10, (ph - 70) * 0.4)); }
    const jy = ph > 40 && ph < 70 ? -Math.sin((ph - 40) / 30 * Math.PI) * 24 : 0, pd = ph > 56 && ph < 72;
    D.spr(pd ? 'h_pound' : jy ? 'h_jump' : 'h_stand', cx, fy - 20 + jy - (jy ? 14 : 0));
    if (pd) D.spr('ham_down', cx + 4, fy - 4 + jy - 14);
    if (ph < 40) { D.text('POUND!', cx + 8, fy - 46, 'l', { a: 'c', sh: '1' }); for (let k = 0; k < 4; k++) D.rect(cx + 7 - k, fy - 36 + k, 1 + k * 2, 1, 'l'); }
  }
}

// hazard stripes along a slab
function tape(x, y, w, t) { for (let i = 0; i < w; i += 4) D.rect(x + i, y, 4, 3, ((i + (t >> 2)) >> 2) & 1 ? '1' : 'm'); }

SL.install(G, {
  goLen: 60, rec: 'wreck',
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'arcade'][i]); if (g.onStart) g.onStart(); },
  draw(g, st) {
    const t = st.t, go = st.go, gf = st.gf, gg = D.g, rows = st.rows, sel = st.sel;
    const hit = 22, shake = go && gf > hit && gf < hit + 14 ? ((gf & 1) ? 2 : -2) : 0;
    gg.save(); gg.translate(0, shake);
    gg.drawImage(back(), 0, 0);
    // ---- title
    const tk = K.back(K.k(t, 0, 16));
    gg.save(); gg.translate(SW / 2 - 14, 16); gg.scale(tk, tk); gg.translate(-(SW / 2 - 14), -16);
    K.big('SELECT MODE', SW / 2 - 14, 8, LOGO(2));   // (left of the clock in the top right corner)
    gg.restore();
    // ---- the blueprint board on its easel legs: the job drawn on (a wipe from the left when the choice changes)
    D.rect(BX - 3, BY - 3, BW + 6, BH + 6, '1'); D.rect(BX - 2, BY - 2, BW + 4, BH + 4, 'E');
    gg.save(); gg.beginPath(); gg.rect(BX, BY, Math.round(BW * K.out(Math.min(1, st.since / 14))), BH); gg.clip();
    job(sel, t);
    gg.restore();
    if (st.since < 14) { const wx = BX + BW * K.out(st.since / 14); D.rect(wx, BY, 2, BH, '7'); }
    for (const [x, y] of [[BX + 2, BY + 2], [BX + BW - 6, BY + 2]]) { D.rect(x, y, 4, 4, 'p'); D.px(x + 1, y + 1, 's'); }
    // ---- the building in section and the scaffold
    const fallK = go ? K.inn(K.k(gf, hit + 10, 56)) : 0;
    const by0 = CY0 - 6, by1 = rowY(3, sel) + (sel === 3 ? BIG : SMALL);
    D.rect(CX - 4, by0, CW + 8, by1 - by0 + 4, '1');
    // scaffold poles and planks
    for (const x of [SCX, SCX + SCW - 2]) { D.rect(x, by0 - 4, 2, SH - by0 + 4, '8'); D.px(x, by0 - 4, '7'); }
    rows.forEach((r, i) => {
      const on = i === sel, e = st.enter(i), h = on ? BIG : SMALL;
      let y = rowY(i, sel); if (go) y += Math.round(fallK * (260 + i * 30) * (i >= sel ? 1 : 0.6));
      const x = CX + Math.round((1 - e) * 210);
      if (y > SH) return;
      // the plank at this floor's level
      D.rect(SCX - 2, y + h - 3, SCW + 4, 3, 'd'); D.rect(SCX - 2, y + h - 3, SCW + 4, 1, 'c');
      if (on) {
        const pk = K.back(st.pop), sc = 0.94 + 0.06 * pk;
        gg.save(); gg.translate(x + CW / 2, y + h / 2); gg.scale(sc, sc); gg.translate(-(x + CW / 2), -(y + h / 2));
        // a lit floor: warm wall, the slab at its foot with hazard tape, a lamp
        D.rect(x, y, CW, h, 'e'); D.rect(x, y, CW, h - 6, 'd'); K.dith(x, y, CW, 10, 'c', 4);
        D.rect(x, y + h - 6, CW, 6, '8'); D.rect(x, y + h - 6, CW, 1, 'E'); tape(x, y + h - 4, CW, t);
        K.big(r.name, x + 8, y + 6, Object.assign(STEN(2), { sp: -2 }));
        D.text(r.l1, x + 8, y + 25, '7', { sh: '1' }); D.text(r.l2, x + 8, y + 35, 'G', { sh: '1' });
        if (r.lv) SL.stars(x + CW - 32, y + 6, r.lv, 3, 'l', 'e');
        else SL.icon(st.done ? 'check' : 'book', x + CW - 16, y + 6, st.done ? 'C' : 'l', 'e');
        const b = r.board ? st.best(i) : 0; if (b) { D.text(D.num(b, 7), x + CW - 8, y + 17, 'l', { a: 'r', sh: '1' }); SL.icon('crown', x + CW - 74, y + 17, 'm', 'n'); }
        // the cracks running across it after the hammer lands
        if (go && gf > hit) {
          const kc = K.out(K.k(gf, hit, hit + 10));
          for (const [sx, dir] of [[x + 20, 1], [x + 20, -1], [x + 20, 0.4]]) { let cx = sx, cy = y + h / 2; for (let s = 0; s < 22 * kc; s++) { cx += 4; cy += dir * ((s * 7) % 3 - 1) + (s % 2 ? dir : 0); if (cy > y && cy < y + h) D.rect(cx, cy, 4, 1, '1'); } }
        }
        gg.restore();
      } else {
        D.rect(x, y, CW, h, '2'); D.rect(x, y + h - 4, CW, 4, '9'); D.rect(x, y + h - 4, CW, 1, '8');
        for (let k = 0; k < 4; k++) D.rect(x + 10 + k * 46, y + 4, 30, h - 10, '1');
        D.text(r.name, x + CW / 2, y + 7, '8', { a: 'c', sh: '1' });
        if (r.lv) for (let k = 0; k < r.lv; k++) D.px(x + 16 + k * 4, y + 10, 'm');
      }
    });
    // ---- Hanna on the scaffold: hops to the chosen floor's plank; on GO she winds up and slams the floor
    const fl = rowYf(st.cur), cy = fl + BIG - 3, hop = st.since < 10 ? -Math.sin(st.since / 10 * Math.PI) * 10 : 0;
    const hx = SCX + 6 + (go ? Math.round(K.out(K.k(gf, 0, 12)) * 26) : 0), hy = Math.round(cy - 20 + hop - (go && gf < hit ? Math.sin(Math.min(1, gf / hit) * Math.PI) * 18 : 0));
    if (!go) { D.spr(hop ? 'h_jump' : 'h_stand', hx, hy); }
    else if (gf < hit - 6) { D.spr('h_wind', hx, hy); D.spr('ham_up', hx - 1, hy - 11); }
    else if (gf < hit + 12) { D.spr('h_pound', hx, hy); D.spr('ham_down', hx + 4, hy + 16); }
    else if (fallK < 0.6) D.spr('h_joy', hx, Math.round(hy + fallK * 200));
    // ---- GO: the hit, chunks and DROP!
    if (go && gf > hit) {
      const kk = gf - hit, ox = hx + 10, oy = cy - 4;
      for (let k = 0; k < 10; k++) { const a = -Math.PI * (0.1 + 0.8 * k / 9), sp = 2 + (k % 3); D.spr(k & 1 ? 'chunk' : 'brick', ox + Math.cos(a) * sp * kk * 1.5, oy + Math.sin(a) * sp * kk * 1.5 + kk * kk * 0.12); }
      if (kk < 4) K.dim(SW, SH, '7', 8 - kk * 2);
      K.big('DROP!', SW / 2, 120, Object.assign({ s: 4, fill: ['p', 'q', 'r'], ol: '1', ow: 2, sh: '0', sd: 2, a: 'c' }, { fx: i => { const k = K.k(kk, i * 2, i * 2 + 6); return k <= 0 ? { hide: 1 } : k < 1 ? { dy: -(1 - K.bounce(k)) * 20 } : null; } }));
      if (gf > 44) K.dim(SW, SH, '1', Math.round(16 * K.k(gf, 44, 60)));
    } else if (!go) SL.hint(SW / 2, SH - 12, 'l', t, 'A / START = GO', '1');
    gg.restore();
  },
});
})();
