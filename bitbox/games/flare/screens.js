/* FLARE DIVE — the stage card and the screens between stages (claude/bitbox-flare-spec.md §8, bitbox-spec §2).
   The look: the dark of the shaft, warm flare light, carved stone slabs hung on ropes, flame lettering.
   Stage card: a flare drops out of the dark, lands, and its light shows a slab lowered on two ropes (STAGE n, the shaft's
   name, how deep it starts). Clear: the beacon's fire, BEACON LIT! in flame letters, a slab tallying the lanterns lit and
   the flares kept. Continue: a flare stuck in the rock burns down as the count; YES / NO are two lanterns. Game over:
   GLIM's light gutters and goes out over carved stone letters. The end: dawn over Lantern Hollow, the light climbing
   the shaft lantern by lantern from the Heartlight. Lettering stays English (all 14 languages). */
(function () {
'use strict';
const { D } = BB, C = window.BBCard, G = window.FlareGame;
const SW = 240, SH = 320;

// ---- cached art: a dithered glow (rings of colours fading out), a carved slab ----
const CV = new Map();
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function glow(r, cols) {
  const key = 'g' + r + cols.join(''); let cv = CV.get(key); if (cv) return cv;
  const n = r * 2 + 1; cv = document.createElement('canvas'); cv.width = cv.height = n;
  const g = cv.getContext('2d'), im = g.createImageData(n, n), d = im.data, m = cols.length;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const q = Math.hypot(x - r, y - r) / r; if (q >= 1) continue;
    const f = q * m, i = Math.floor(f), fr = f - i;   // colour band i, blending to the next with a 4×4 dither
    const k = fr * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? i + 1 : i; if (k >= m) continue;
    const h = BB.PAL[cols[k]]; d.set([parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255], (y * n + x) * 4);
  }
  g.putImageData(im, 0, 0); CV.set(key, cv); return cv;
}
const drawGlow = (cx, cy, r, cols) => D.g.drawImage(glow(r, cols), Math.round(cx - r), Math.round(cy - r));
// a slab of the shaft's rock: bevelled, chipped corners, cracks, iron rings for the ropes
function slab(w, h, tone) {
  const key = 's' + w + 'x' + h + tone; let cv = CV.get(key); if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
  const P = (c, x, y, ww, hh) => { g.fillStyle = BB.PAL[c]; g.fillRect(x, y, ww || 1, hh || 1); };
  const [lo, mid, hi, edge] = tone === 'warm' ? ['f', 'e', 'd', 'c'] : ['1', '2', '3', '4'];
  P('0', 2, 0, w - 4, h); P('0', 0, 2, w, h - 4); P('0', 1, 1, w - 2, h - 2);
  P(mid, 2, 2, w - 4, h - 4);
  P(hi, 2, 2, w - 4, 1); P(hi, 2, 2, 1, h - 4); P(lo, 2, h - 3, w - 4, 1); P(lo, w - 3, 2, 1, h - 4);
  P(edge, 3, 3, w - 8, 1);
  const rnd = C.rnd(w * 31 + h);
  for (let i = 0; i < (w * h) / 90; i++) { const x = 4 + Math.floor(rnd() * (w - 8)), y = 4 + Math.floor(rnd() * (h - 8)); P(rnd() < 0.5 ? lo : hi, x, y); }
  // two cracks
  for (const sx of [Math.floor(w * 0.18), Math.floor(w * 0.83)]) { let x = sx, y = 2; for (let i = 0; i < 7; i++) { P(lo, x, y); P(hi, x + 1, y); y++; x += rnd() < 0.5 ? 1 : -1; } }
  // chipped corners
  P('0', 2, 2); P('0', w - 3, 2); P('0', 2, h - 3); P('0', w - 3, h - 3);
  CV.set(key, cv); return cv;
}
// two ropes from the top of the screen to the slab's rings
function ropes(x, y, w, sway) {
  for (const rx of [x + 14, x + w - 15]) {
    const top = -2, n = Math.max(0, y - top);
    for (let i = 0; i < n; i++) { const yy = top + i, dx = Math.round(sway * (i / Math.max(1, n))); D.px(rx + dx, yy, (yy >> 1) & 1 ? 'F' : 'd'); D.px(rx + dx + 1, yy, (yy >> 1) & 1 ? 'd' : 'f'); }
    C.ring(rx + Math.round(sway), y + 1, 2, '9'); D.px(rx + Math.round(sway), y - 1, '8');
  }
}
// flame lettering and carved lettering (BBCard styles)
const FLAME = s => ({ s, fill: ['l', 'm', 'n', 'o'], ol: '0', ol2: 'r', sh: '0', sd: 1, hi: '7' });
const CARVE = s => ({ s, fill: ['1', '0'], hi: '0', lo: '4' });
const STONE = s => ({ s, fill: ['6', '8', '9', '9'], ol: '0', sh: '1', sd: Math.max(1, s >> 1), hi: '7' });
const EMBER = s => ({ s, fill: ['n', 'o', 'q'], ol: '0', hi: 'm' });
// sparks of a flare: a few seeded embers drifting up from (x, y)
function embers(x, y, t, n, spread) {
  for (let i = 0; i < n; i++) {
    const ph = (t * (1.3 + (i % 3) * 0.4) + i * 37) % 40, k = ph / 40;
    const ex = x + Math.sin(i * 2.3 + t / 9) * spread * k + (i - n / 2) * 0.6, ey = y - ph * 0.9;
    D.px(Math.round(ex), Math.round(ey), k < 0.3 ? 'l' : k < 0.7 ? 'n' : 'o');
  }
}

Object.assign(G, {
  /* ---------------- the stage card ---------------- */
  drawIntro() {
    const S = this.S, t = S.t, def = this.def();
    if (t > 150) return;
    const out = C.k(t, 122, 148);   // leaving: the slab is hauled up, the light dies
    // the dark closes over the shaft while the card is up
    C.dim(SW, SH, '0', 12 * C.k(t, 0, 10) * (1 - out));
    // the flare falls out of the dark and lands
    const land = 96, fk = C.k(t, 0, 22), fy = -10 + (land + 10) * C.inn(fk);
    const lit = C.k(t, 20, 30) * (1 - out);
    if (lit > 0) {
      const fl = 0.94 + 0.06 * Math.sin(t / 3) + 0.03 * Math.sin(t * 1.7);
      drawGlow(120, land + 40, Math.round(118 * lit * fl), ['n', 'o', 'e', 'f', '1']);
      drawGlow(120, land + 40, Math.round(70 * lit * fl), ['l', 'm', 'n', 'o']);
    }
    // the slab: lowered on its ropes, swinging to rest
    const W = 196, H = 118, x = 22;
    const dk = C.k(t, 18, 48), y0 = 64, y = Math.round(-H - 10 + (y0 + H + 10) * C.bounce(dk) - out * (y0 + H + 40));
    const sway = C.swing(Math.max(0, t - 40), 46, 50) * 3;
    ropes(x, y, W, sway);
    D.g.drawImage(slab(W, H, 'warm'), x, y);
    // carved frame inside the slab
    D.frame(x + 8, y + 8, W - 16, H - 16, 'f'); D.frame(x + 9, y + 9, W - 18, H - 18, 'd');
    // STAGE n in flame
    C.big('STAGE', 120, y + 16, Object.assign(CARVE(2), { a: 'c' }));
    const n = String(S.stage + 1);
    C.big(n, 120, y + 36, Object.assign(FLAME(5), { a: 'c', fx: (i) => ({ dy: Math.round(Math.sin(t / 6) * 0.6) }) }));
    // the shaft's name, cut into a strip of darker stone
    const nm = def.name; D.rect(x + 14, y + 80, W - 28, 13, '0'); D.rect(x + 15, y + 81, W - 30, 11, 'f');
    D.text(C.type(nm, t - 46, 0.7), 120, y + 83, 'm', { a: 'c' });
    // the depth it starts at
    if (t > 60) {
      const d = Math.floor(S.depth0 || 0), shown = Math.floor(d * C.out(C.k(t, 60, 84)));
      D.text('↓ ' + shown + 'M', 120, y + 99, 'c', { a: 'c' });
    }
    // the flare itself: falling with a trail, then lying lit at the slab's foot
    if (fk < 1) { for (let i = 1; i < 6; i++) D.px(120, Math.round(fy - i * 4), i < 3 ? 'n' : 'o'); D.spr((t >> 1) & 1 ? 'flare0' : 'flare1', 116, Math.round(fy) - 8); }
    else if (out < 1) {
      const fy2 = y + H + 6; D.spr((t >> 2) & 1 ? 'flare0' : 'flare1', 116, fy2 - 8); embers(120, fy2 - 6, t, 6, 6);
      if (t < 34) C.ring(120, land + 2, (t - 22) * 4, (t & 2) ? 'l' : 'n');
    }
    // the boss's name under the card on a boss stage
    if (def.boss && t > 70 && out < 1 && ((t >> 3) & 3) !== 0) D.text('WARNING: ' + def.bossName, 120, y + H + 18, 'p', { a: 'c' });
  },

  /* ---------------- BEACON LIT! ---------------- */
  drawClear() {
    const S = this.S, t = S.t, B = S.bonus || { lan: 0, of: 0, all: false, flares: 0 };
    if (t < 40) return;
    C.dim(SW, SH, '0', 10 * C.k(t, 40, 70));
    // the beacon's fire behind the title
    const fk = C.out(C.k(t, 40, 70)), fl = 0.95 + 0.05 * Math.sin(t / 4);
    drawGlow(120, 62, Math.round(80 * fk * fl), ['m', 'n', 'o', 'e', 'f']);
    // BEACON / LIT! dropping in letter by letter
    const drop = (base) => (i) => { const k = C.k(t, base + i * 3, base + i * 3 + 12); return k <= 0 ? { hide: true } : { dy: Math.round(-24 * (1 - C.back(k))) }; };
    C.big('BEACON', 120, 34, Object.assign(FLAME(3), { a: 'c', fx: drop(46) }));
    C.big('LIT!', 120, 62, Object.assign(FLAME(4), { a: 'c', fx: drop(64) }));
    if (t > 80) embers(120, 96, t, 14, 40);
    // the tally slab
    if (t < 100) return;
    const W = 208, H = 132, x = 16, y = Math.round(116 + 60 * (1 - C.out(C.k(t, 100, 118))));
    D.g.drawImage(slab(W, H, 'cold'), x, y); D.frame(x + 6, y + 6, W - 12, H - 12, '1');
    // lanterns: one lights per few frames from t=130
    const nl = Math.max(1, B.of), per = Math.min(20, Math.floor(176 / nl)), lx0 = 120 - (nl * per) / 2 + per / 2 - 5;
    D.text('LANTERNS', x + 14, y + 12, '6');
    for (let i = 0; i < B.of; i++) {
      const on = i < B.lan && t > 124 + i * 6, lx = Math.round(lx0 + i * per);
      if (on) drawGlow(lx + 5, y + 32, 9, ['m', 'n', 'o']);
      D.spr(on ? 'lantern_on' : 'lantern_off', lx, y + 24);
    }
    if (!B.of) D.text('NONE IN THIS SHAFT', 120, y + 30, '9', { a: 'c' });
    if (t > 130) D.text(B.lan + ' x 500', x + W - 14, y + 12, 'm', { a: 'r' });
    // ALL LIT! stamped across
    if (B.all && t > 170) { const k = C.k(t, 170, 180), s = k < 1 ? 3 : 2; C.big('ALL LIT! +3000', 120, y + 50, Object.assign(EMBER(1), { a: 'c', fx: () => k < 1 ? { dy: Math.round((1 - k) * -6) } : null })); }
    // flares kept
    if (t > 206) {
      D.text('FLARES KEPT', x + 14, y + 68, '6'); D.text(B.flares + ' x 200', x + W - 14, y + 68, 'm', { a: 'r' });
      for (let i = 0; i < B.flares; i++) D.spr('fl_ico', 60 + i * 8 + Math.round((120 - 60) - B.flares * 4), y + 82);
    }
    if (t > 240) { D.rect(x + 12, y + 98, W - 24, 1, '1'); D.text('SCORE', x + 14, y + 106, '8'); D.text(D.num(S.score, 7), x + W - 14, y + 106, '7', { a: 'r' }); }
  },

  /* ---------------- CONTINUE? ---------------- */
  drawContinue() {
    const S = this.S, t = S.t, cs = S.cs || 0, n = Math.max(0, 9 - Math.floor(t / 60)), part = 1 - (t % 60) / 60;
    C.dim(SW, SH, '0', 13);
    C.big('CONTINUE?', 120, 20, Object.assign(STONE(3), { a: 'c' }));
    // the flare stuck in the rock: its stick burns down with the count
    const left = (n + part) / 10, top = Math.round(176 - 80 * left), cx = 120;
    drawGlow(cx, top, Math.round(40 + 6 * Math.sin(t / 3)), ['n', 'o', 'e', 'f']);
    D.g.drawImage(slab(80, 26, 'cold'), cx - 40, 176);
    D.rect(cx - 3, top, 7, 176 - top, 'q'); D.rect(cx - 3, top, 2, 176 - top, 'p'); D.rect(cx + 3, top, 1, 176 - top, 'r');
    for (let yy = top + 6; yy < 176; yy += 10) D.rect(cx - 3, yy, 7, 2, '7');
    // the burning tip
    C.disc(cx, top - 2, 5 + ((t >> 1) & 1), 'n'); C.disc(cx, top - 2, 3, 'l'); D.px(cx, top - 3, '7');
    embers(cx, top - 4, t, 10, 14);
    // the count, carved into the slab under it
    C.big(String(n), cx, 50, Object.assign(n <= 3 ? FLAME(4) : STONE(4), { a: 'c', fx: () => ({ dy: t % 60 < 6 ? -2 : 0, hide: false }) }));
    // YES / NO: two lanterns, the chosen one lit
    [['YES', 66], ['NO', 174]].forEach(([w, lx], i) => {
      const on = cs === i, ly = 214;
      D.rect(lx, ly - 18, 1, 8, '9');
      if (on) drawGlow(lx, ly, 22 + ((t >> 3) & 1), ['m', 'n', 'o', 'e']);
      D.spr(on ? 'lantern_on' : 'lantern_off', lx - 5, ly - 10, { s: 1 });
      C.big(w, lx, ly + 10, Object.assign(on ? FLAME(2) : CARVE(2), { a: 'c' }));
    });
    // credits: flare icons
    D.text('CREDIT', 120, 268, '8', { a: 'c' });
    for (let i = 0; i < S.cont; i++) D.spr('fl_ico', 120 - S.cont * 4 + i * 8, 280);
  },

  /* ---------------- GAME OVER ---------------- */
  drawOver() {
    const S = this.S, t = S.t;
    C.dim(SW, SH, '0', 16 * C.k(t, 0, 50));
    // GLIM sinks, flickering, and goes out
    const gk = C.k(t, 10, 140), gx = 120 + Math.sin(t / 11) * 18 * (1 - gk), gy = 70 + gk * 70;
    const alive = t < 150 && !(t > 100 && ((t * 7) % 13) < (t - 100) / 6);
    if (alive) { drawGlow(gx, gy, Math.round(56 * (1 - gk * 0.6)), ['l', 'C', 'i', 'k']); D.spr((t >> 2) & 1 ? 'glim0' : 'glim1', Math.round(gx) - 3, Math.round(gy) - 3); }
    else if (t < 200) D.px(Math.round(gx), Math.round(gy), (t >> 2) & 1 ? 'i' : 'k');
    // the carved letters show in GLIM's last light, and stay faintly
    const lit = alive ? 1 : 0;
    C.big('GAME', 120, 118, Object.assign(lit ? STONE(4) : { s: 4, fill: ['2', '1'], ol: '0' }, { a: 'c' }));
    C.big('OVER', 120, 158, Object.assign(lit ? STONE(4) : { s: 4, fill: ['2', '1'], ol: '0' }, { a: 'c' }));
    if (t > 160) {
      D.text('SCORE ' + D.num(S.score, 7), 120, 214, '9', { a: 'c' });
      D.text('THE DARK KEEPS ITS SECRETS', 120, 234, '3', { a: 'c' });
    }
  },

  /* ---------------- THE END ---------------- */
  drawTheEnd() {
    const S = this.S, t = S.t, g = D.g;
    D.clear('0');
    // dawn over the rim
    const sky = [['I', 0], ['H', 22], ['v', 40], ['u', 54], ['o', 66], ['n', 76]];
    sky.forEach(([c, y], i) => { const y2 = i + 1 < sky.length ? sky[i + 1][1] : 86; D.rect(0, y, SW, y2 - y, c); if (i) C.dith(0, y - 4, SW, 4, c, 8); });
    const sun = C.out(C.k(t, 0, 400)); drawGlow(120, 92 - sun * 10, 26, ['l', 'm', 'n']);
    // Lantern Hollow on the rim, its windows coming on
    D.rect(0, 86, SW, 14, '1');
    for (let i = 0; i < 11; i++) {
      const hx = 4 + i * 22 + (i % 2) * 3, hh = 14 + (i * 7) % 12; if (hx > 92 && hx < 140) continue;
      D.rect(hx, 86 - hh, 16, hh, '1'); D.rect(hx + 2, 86 - hh - 4, 12, 4, '1'); D.rect(hx + 5, 86 - hh - 7, 6, 3, '1');
      if (t > 300 + i * 12) { D.rect(hx + 4, 86 - hh + 4, 3, 3, 'm'); if (i % 3) D.rect(hx + 10, 86 - hh + 4, 3, 3, 'l'); }
    }
    // the shaft: rock walls, the light climbing it lantern by lantern from the Heartlight
    D.rect(0, 100, 92, 220, '1'); D.rect(148, 100, 92, 220, '1');
    for (let y = 104; y < 320; y += 8) { D.rect(88 + ((y >> 3) % 3), y, 4, 7, '2'); D.rect(148 - ((y >> 3) % 2), y, 4, 7, '2'); }
    const climb = C.k(t, 20, 300), ly = 300 - climb * 200;
    drawGlow(120, 330, Math.round(70 + 6 * Math.sin(t / 5)), ['7', 'l', 'm', 'n', 'o']);
    for (let i = 0; i < 6; i++) {
      const y = 280 - i * 34, x = i % 2 ? 86 : 146, on = y > ly;
      if (on) drawGlow(x + 5, y + 6, 16, ['m', 'n', 'o', 'e']);
      D.spr(on ? 'lantern_on' : 'lantern_off', x, y);
    }
    // Flint and GLIM on the rim
    D.spr(t > 320 && (t >> 4) & 1 ? 'fl_cheer' : 'fl_stand', 113, 70);
    D.spr((t >> 2) & 1 ? 'glim0' : 'glim1', 132 + Math.round(Math.sin(t / 10) * 4), 66 + Math.round(Math.cos(t / 13) * 3));
    // the words, on a slab hung across the shaft
    if (t > 110) { const sy = Math.round(128 + 40 * (1 - C.out(C.k(t, 110, 130)))); D.g.drawImage(slab(208, 116, 'cold'), 16, sy); D.frame(22, sy + 6, 196, 104, '1'); }
    if (t > 120) C.big('THE END', 120, 144, Object.assign(FLAME(3), { a: 'c', fx: (i) => { const k = C.k(t, 120 + i * 5, 136 + i * 5); return k <= 0 ? { hide: true } : { dy: Math.round(8 * (1 - C.out(k))) }; } }));
    if (t > 200) D.text('THANK YOU FOR PLAYING!', 120, 182, 'l', { a: 'c' });
    if (t > 230) { D.text('SCORE', 120, 200, '8', { a: 'c' }); D.text(D.num(S.score, 7), 120, 212, '7', { a: 'c' }); }
    if (t > 260 && S.conts === 0) D.text('NO CONTINUE!', 120, 228, 'C', { a: 'c' });
  },
});
})();
