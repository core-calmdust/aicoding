/* PUFFER RISE — the screens between play: title / cast / BEST 10, the stage intro, the stage clear tally, CONTINUE?,
   GAME OVER, THE END and the name entry. claude/bitbox-puffer-spec.md §6. Loaded after game.js (it adds the draw* the
   game calls). Everything moves smoothly (eased, faded, bobbing); sound cues fire once on their frame (cue()). */
(function () {
'use strict';
const { D } = BB, K = BBCard;
const G = BB.GAMES.find(g => g.id === 'puffer'); if (!G) return;
const SW = 240, SH = 320;
const LOGO1 = s => ({ s, fill: ['l', 'm', 'n'], ol: '1', ow: 1, ol2: 'z', sh: '0', a: 'c' });
const LOGO2 = s => ({ s, fill: ['D', 'x', 'y'], ol: '1', ow: 2, sh: '0', sd: 2, a: 'c' });
const BIGT = (s, f) => ({ s, fill: f || ['l', 'm', 'n'], ol: '1', ow: 1, sh: '0', a: 'c' });

// one sound per scene and frame, even if a frame is drawn twice (or skipped ahead by BB.ahead)
const CUE = {};
function cue(scene, t, at, name) { if (t < at || BB.ahead) return; const key = scene + at; if (CUE[key] === G.S) return; if (t > at + 3) { CUE[key] = G.S; return; } CUE[key] = G.S; Chip.sfx(name); }

// ---- the sea, baked once per look: 'title' sunlit shallows / 'deep' the trench / 'top' the surface
const BACKS = {};
function sea(kind) {
  if (BACKS[kind]) return BACKS[kind];
  const c = BB.cv(SW, SH), prev = D.use(c.getContext('2d'));
  const cols = kind === 'deep' ? ['A', 'I', '1', '1'] : kind === 'top' ? ['y', 'z', 'A', 'I'] : ['y', 'z', 'A', 'I'];
  for (let y = 0; y < SH; y += 8) {
    const f = y / SH * (cols.length - 1), i = Math.min(cols.length - 1, Math.floor(f)), j = Math.min(cols.length - 1, i + 1);
    D.rect(0, y, SW, 8, cols[i]); if (j !== i) K.alpha(f - i, () => D.rect(0, y, SW, 8, cols[j]));
  }
  if (kind !== 'deep') {
    // light rays from above, slanting
    for (let r = 0; r < 6; r++) { const x0 = 20 + r * 42; for (let y = 0; y < 220; y += 2) K.alpha(Math.max(0, 5 - y / 50) / 16, () => D.rect(x0 + y * 0.25, y, 12 - y / 30, 2, 'x')); }
  }
  // the sea floor: dark rock humps, sand, sponges and kelp
  const fy = kind === 'deep' ? 280 : 286;
  for (let x = 0; x < SW; x += 2) { const h = 10 + Math.round(6 * Math.sin(x / 23) + 4 * Math.sin(x / 9 + 1)); D.rect(x, fy - h, 2, SH - fy + h, '2'); D.px(x, fy - h, '3'); }
  D.rect(0, fy + 6, SW, SH - fy - 6, 'F'); K.alpha(6 / 16, () => D.rect(0, fy + 6, SW, 4, 'E')); for (let i = 0; i < 40; i++) D.px((i * 53) % SW, fy + 9 + (i * 7) % (SH - fy - 10), i % 3 ? 'E' : 'd');
  for (let i = 0; i < 7; i++) { const x = 12 + i * 34 + (i * 13) % 9, h = 30 + (i * 17) % 40; for (let y = 0; y < h; y++) D.px(x + Math.round(Math.sin(y / 6 + i) * 2), fy - y, y % 5 ? 'i' : 'h'); }
  for (let i = 0; i < 5; i++) { const x = 30 + i * 46, c2 = ['t', 'u', 'C', 'w', 'n'][i]; for (let k = 0; k < 3; k++) D.rect(x + k * 3, fy - 4 - ((i + k) % 3) * 2, 2, 6 + ((i + k) % 3) * 2, c2); }
  D.use(prev); return (BACKS[kind] = c);
}
// drifting marine snow and rising bubbles over a backdrop
function snow(t, n, c) { for (let i = 0; i < n; i++) { const x = (i * 67 + Math.sin((t + i * 40) / 90) * 6 + 240) % 240, y = ((i * 131 + t * (0.12 + (i % 3) * 0.06)) % SH + SH) % SH; D.px(x, y, c || (i % 4 ? '9' : '6')); } }
function bubbles(t, n, x0, w, y0) { for (let i = 0; i < n; i++) { const per = 160 + (i * 37) % 90, q = ((t + i * 53) % per) / per, x = x0 + ((i * 41) % w) + Math.sin(t / 14 + i) * 3, y = y0 - q * (y0 + 10); K.alpha(1 - q * 0.6, () => K.ring(x, y, 1 + (i % 3), 'x')); } }
function plate(x, y, w, h) { K.alpha(0.82, () => D.rect(x, y, w, h, '1')); D.frame(x, y, w, h, 'z'); D.frame(x + 1, y + 1, w - 2, h - 2, 'A'); }

Object.assign(G, {
  logo(cx, y) { this.drawLogo(cx, y, 999); },   // the hall's marquee (js/app.js dotLogo)
  /* ---------------- attract: title / cast / BEST 10 ---------------- */
  drawLogo(cx, y, t) {
    const g = D.g, k = K.back(K.k(t, 0, 24));
    g.save(); g.translate(cx, y); g.scale(k, k); g.translate(-cx, -y);
    K.big('PUFFER', cx, y - 26, Object.assign(LOGO1(3), { fx: i => ({ dy: K.bob(t, 90, 2, i / 6) }) }));
    K.big('RISE', cx, y + 2, Object.assign(LOGO2(4), { fx: i => ({ dy: K.bob(t, 70, 2, i / 4 + 0.5) }) }));
    g.restore();
  },
  drawAttract() {
    const S = this.S, t = S.t, g = D.g;
    if (S.mode === 'title') {
      g.drawImage(sea('title'), 0, 0); snow(t, 24, '6');
      bubbles(t, 14, 20, 200, 300);
      // Popo breathes: puffs up, holds, lets the water out with a little spurt — and rises a little with each puff
      const ph = (t % 240) / 240, sz = ph < 0.35 ? K.out(ph / 0.35) : ph < 0.7 ? 1 : 1 - K.inn((ph - 0.7) / 0.3);
      const py = 196 - sz * 10 + K.bob(t, 80, 2);
      this.drawPopo(120, py, sz, Math.sin(t / 300) < 0 ? -1 : 1, { fin: t, eye: ph > 0.33 && ph < 0.37 ? 'c' : 'o', s: 2 });
      if (ph > 0.35 && ph < 0.55) K.pop('PUFF!', 150, 156, 'm', Math.round((ph - 0.35) * 240), 48, { rise: 8 });
      if (ph > 0.72 && ph < 0.95) for (let i = 0; i < 3; i++) { const q = (ph - 0.72) / 0.23; K.ring(96 - q * 10 - i * 4, py + 6 - q * 30 - i * 6, 1 + i, 'x'); }
      this.drawLogo(120, 70, t);
      K.alpha(K.pulse(t, 64, 0.25), () => D.text(BB.startTxt(), 120, 128, '7', { a: 'c', sh: '1' }));
      D.text('© 2026 CALMDUST', 120, 300, '7', { a: 'c', sh: '1' });
      D.text(BB.coinTxt(), 236, 310, 'D', { a: 'r', sh: '1' });
      return;
    }
    if (S.mode === 'cast') {
      g.drawImage(sea('deep'), 0, 0); snow(t, 20);
      K.big('- THE SEA FOLK -', 120, 10, BIGT(1, ['x', 'y', 'z']));
      const rows = [
        [y => this.drawPopo(32, y, K.pulse(t, 60, 0), 1, { fin: t }), 'POPO', 'THE PUFFERFISH', 'm', ''],
        [y => D.spr((t >> 4) & 1 ? 'jel1' : 'jel0', 26, y - 8), 'PURUN', 'JELLYFISH', 's', '200 PTS'],
        [y => { for (let k = 0; k < 3; k++) D.spr((t >> 3) & 1 ? 'fry1' : 'fry0', 18 + k * 9, y - 3 + (k === 1 ? -4 : 0)); }, 'FRY', 'A LITTLE SCHOOL', 'x', '100 PTS'],
        [y => D.spr(((t >> 4) & 3) === 0 ? 'eelH1' : 'eelH0', 22, y - 5), 'GRUMBLE', 'MORAY IN THE ROCK', 'h', '500 PTS'],
        [y => D.spr((t >> 4) & 1 ? 'urc1' : 'urc0', 28, y - 4), 'URCHIN', 'DO NOT TOUCH', 'w', 'OUCH!'],
        [y => { D.spr('pearl', 22, y - 3); K.ring(39, y, 4, 'x'); D.px(37, y - 2, '7'); }, 'PEARL/BUBBLE', 'PICK THEM UP', 'D', '100/AIR'],
      ];
      rows.forEach(([pic, name, what, c, pts], i) => {
        const e = K.out(K.k(t, i * 26, i * 26 + 20)); if (e <= 0) return;
        const y = 46 + i * 30, x = Math.round((1 - e) * 200);
        g.save(); g.translate(x, 0); pic(y); g.restore();
        D.text(name, 60 + x, y - 8, c, { sh: '1' }); D.text(what, 60 + x, y + 2, '6', { sh: '1' }); D.text(pts, 232 + x, y - 8, 'D', { a: 'r', sh: '1' });
      });
      if (t > 170) {
        const k = K.out(K.k(t, 170, 220));
        K.alpha(k, () => {
          const B = { x: 120, y: 270, dir: 1, open: K.pulse(t, 50, 0) > 0.7 ? 1 : 0, st: 'swim', t: 0, inv: 0, sc: 1 }, keep = this.S.B;
          this.S.B = B; this.drawAngler(B, 0); this.S.B = keep;
          D.text('LANTERN JAW', 120, 222, 'm', { a: 'c', sh: '1' }); D.text('THE MASTER OF THE TRENCH', 120, 232, '6', { a: 'c', sh: '1' });
          D.text('POKE ITS BELLY!', 120, 302, 'p', { a: 'c', sh: '1' });
        });
      }
      return;
    }
    // BEST 10
    g.drawImage(sea('deep'), 0, 0); bubbles(t, 10, 0, 240, 320);
    const gm = S.board || 'normal', sc = this.scores(gm);
    K.big('BEST 10', 120, 14, BIGT(2));
    D.text(gm.toUpperCase(), 120, 38, 'x', { a: 'c', sh: '1' });
    plate(24, 54, 192, 236);
    sc.forEach((e, i) => {
      const k = K.out(K.k(t, i * 8, i * 8 + 16)); if (k <= 0) return;
      const y = 64 + i * 22 + Math.round((1 - k) * 12), hl = S.hl && e.n + e.s === S.hl;
      const c = hl ? 'l' : i === 0 ? 'm' : '7';
      K.alpha(k, () => {
        if (hl) K.alpha(0.5 * K.pulse(t, 30, 0.2), () => D.rect(28, y - 3, 184, 14, 'z'));
        D.text(String(i + 1).padStart(2, ' '), 36, y, c, { sh: '1' }); D.text(e.n, 76, y, c, { sh: '1' }); D.text(D.num(e.s, 7), 204, y, c, { a: 'r', sh: '1' });
        if (i < 3) D.spr('pearl', 60, y + 1);
      });
    });
  },

  /* ---------------- the stage intro: the clam opens, Popo wakes, STAGE 1 rises in a bubble ---------------- */
  drawIntro() {
    const S = this.S, t = S.t, cam = Math.round(S.cam), cx = S.start.x, cy = S.start.y - cam;
    const open = t > 50;
    // the clam she slept in (open: she sits in it and rubs her eyes)
    const shake = t > 30 && t < 50 ? ((t >> 1) & 1 ? 1 : -1) : 0;
    D.spr(open ? 'clam1' : 'clam0', cx - 12 + shake, cy - 4);
    if (!open) { /* shut: the shell covers her */ }
    else {
      this.drawPopo(cx, cy - K.out(K.k(t, 50, 70)) * 4, 0, 1, { fin: t, eye: t < 74 ? 'c' : 'o' });
      if (t > 74 && t < 104) K.pop('!', cx + 8, cy - 18, 'l', t - 74, 30, { s: 2 });
    }
    cue('intro', t, 36, 'clam'); cue('intro', t, 76, 'pearl');
    // the bubble with the stage number rises from the clam and pops into the stage's name
    const def = this.def();
    if (t > 90 && t < 160) {
      const q = K.out(K.k(t, 90, 150)), by = cy - 20 - q * (cy - 120), r = 10 + q * 34, wob = Math.sin(t / 5) * 1.5;
      K.alpha(0.35, () => K.disc(120 + (cx - 120) * (1 - q), by, r, 'x')); K.ring(120 + (cx - 120) * (1 - q), by, r + wob * 0.3, 'x'); K.ring(120 + (cx - 120) * (1 - q) - r * 0.4, by - r * 0.5, Math.max(1, r * 0.15), '7');
      if (q > 0.6) K.alpha(K.k(q, 0.6, 0.9), () => K.big('STAGE ' + (S.stage + 1), 120, by - 8, BIGT(2, ['D', 'x', 'y'])));
    }
    cue('intro', t, 156, 'bubpop');
    if (t >= 156) {
      const k = t - 156;
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, d = 10 + K.out(Math.min(1, k / 20)) * 40; if (k < 24) K.alpha(1 - k / 24, () => D.px(120 + Math.cos(a) * d, 120 + Math.sin(a) * d, '7')); }
      K.alpha(6 / 16, () => D.rect(0, 96, SW, 60, '1'));
      K.big('STAGE ' + (S.stage + 1), 120, 102, Object.assign(BIGT(2, ['D', 'x', 'y']), { fx: i => { const kk = K.k(k, i * 2, i * 2 + 8); return { dy: -(1 - K.bounce(kk)) * 10 }; } }));
      K.alpha(K.k(k, 10, 24), () => D.text(def.name, 120, 126, 'l', { a: 'c', sh: '1' }));
      if (k > 30) K.pop('RISE!', 120, 146, 'm', k - 30, 0, { s: 2, squash: 1 });
    }
    cue('intro', t, 186, 'puff');
  },

  /* ---------------- stage clear: the seahorse keeps the score ---------------- */
  drawClear() {
    const S = this.S, t = S.t, b = S.bonus || { pearls: 0, air: 0, time: 0 };
    K.alpha(6 / 16 * K.k(t, 0, 30), () => D.rect(0, 0, SW, SH, '1'));
    K.big('STAGE CLEAR!', 120, 54, Object.assign(BIGT(2), { fx: i => { const kk = K.k(t, i * 3, i * 3 + 12); return kk <= 0 ? { hide: 1 } : { dy: -(1 - K.bounce(kk)) * 16 }; } }));
    const k = K.out(K.k(t, 30, 60)); if (k <= 0) return;
    const py = 96 + Math.round((1 - k) * 220);
    plate(20, py, 200, 132);
    D.spr('horse', 30, py + 10 + K.bob(t, 50, 2));
    const lines = [['pearl', 'PEARL  x ' + S.pearls, b.pearls], ['air', 'AIR    x ' + S.air, b.air], [null, 'TIME', b.time]];
    lines.forEach(([ic, lab, v], i) => {
      const a = K.k(t, 60 + i * 20, 72 + i * 20); if (a <= 0) return;
      const y = py + 14 + i * 22;
      K.alpha(a, () => { if (ic) D.spr(ic, 56, y); else K.ring(59, y + 3, 3, 'D'); D.text(lab, 70, y, '7', { sh: '1' }); D.text(String(v), 212, y, 'D', { a: 'r', sh: '1' }); });
      cue('clear', t, 60 + i * 20, 'pearl');
    });
    if (t > 120) {
      D.rect(56, py + 82, 156, 1, 'z');
      D.text('BONUS', 56, py + 90, 'x', { sh: '1' }); D.text(String(S.bonusPaid || 0), 212, py + 90, 'l', { a: 'r', sh: '1' });
      D.text('SCORE ' + D.num(S.score, 7), 120, py + 112, '7', { a: 'c', sh: '1' });
    }
  },

  /* ---------------- CONTINUE? : a hook comes down out of the light ---------------- */
  drawContinue() {
    const S = this.S, t = S.t, n = Math.max(0, 9 - Math.floor(t / 60)), g = D.g;
    g.drawImage(sea('deep'), 0, 0); snow(t, 20);
    // Popo lies on the sand belly-up, a little dazed; the hook lowers a bit more each second
    const px = 120, py = 262 + K.bob(t, 70, 1);
    this.drawPopo(px, py, 0.15, 1, { eye: 'x', rot: Math.PI });
    for (let i = 0; i < 3; i++) { const a = t / 20 + i * 2.1; D.px(px + Math.cos(a) * 12, py - 14 + Math.sin(a) * 3, 'l'); }
    const hy = -20 + (240 - 40) * K.out(Math.min(1, t / 560));
    for (let y = -10; y < hy; y += 2) D.px(126 + Math.sin(y / 30) * 1, y, '8');
    D.spr('hook', 122, hy); D.spr('worm', 124, hy + 12 + K.bob(t, 24, 1));
    // the count
    K.big('CONTINUE?', 120, 36, BIGT(2));
    const sec = t % 60, pk = K.back(K.k(sec, 0, 12));
    g.save(); g.translate(120, 98); g.scale(pk, pk); g.translate(-120, -98);
    K.big(String(n), 120, 78, BIGT(5, n <= 3 ? ['s', 'p', 'q'] : ['D', 'x', 'y']));
    g.restore();
    const opt = (s, x, on) => { if (on) { K.alpha(0.6, () => D.rect(x - 26, 134, 52, 16, 'z')); D.frame(x - 26, 134, 52, 16, 'x'); } D.text(s, x, 138, on ? 'l' : '8', { a: 'c', sh: '1' }); };
    opt('YES', 84, S.cs === 0); opt('NO', 156, S.cs === 1);
    D.text('CREDIT ' + BB.contN(S), 232, 306, 'D', { a: 'r', sh: '1' });
    D.text('SCORE ' + D.num(S.score, 7), 8, 306, '7', { sh: '1' });
  },

  /* ---------------- GAME OVER: hooked and pulled up out of the sea ---------------- */
  drawOver() {
    const S = this.S, t = S.t, g = D.g;
    g.drawImage(sea('deep'), 0, 0); snow(t, 20);
    const px = 120, py0 = 262;
    // the hook drops to her (0-40), snags (40), yanks her up and away (60-120)
    const down = K.out(K.k(t, 0, 40)), up = K.inn(K.k(t, 60, 120));
    const hy = -20 + (py0 - 28 + 20) * down - up * 360, py = t < 60 ? py0 : hy + 28;
    for (let y = -10; y < hy; y += 2) D.px(126, y, '8');
    D.spr('hook', 122, hy);
    if (py > -30) this.drawPopo(px, py + (t > 40 && t < 60 ? Math.sin(t) * 1.5 : 0), t > 60 ? 0.6 : 0.15, 1, { eye: 'x', rot: t < 40 ? Math.PI : Math.PI * (1 - K.out(K.k(t, 40, 70))) });
    if (t > 40 && t < 70) K.pop('!?', px + 14, py0 - 24, 'l', t - 40, 30, { s: 2 });
    cue('over', t, 40, 'hook'); cue('over', t, 60, 'yank');
    for (let i = 0; i < 8; i++) { const q = K.k(t, 60 + i * 3, 110 + i * 3); if (q > 0 && q < 1) K.ring(px - 6 + (i % 3) * 6, py0 - q * 200 - i * 6, 1 + (i % 2), 'x'); }
    // the plate drops and lands in the sand
    if (t > 110) {
      const k = t - 110, fall = K.bounce(K.k(k, 0, 36)), y = -40 + fall * 170;
      K.big('GAME', 120, y, BIGT(4, ['s', 'p', 'q'])); K.big('OVER', 120, y + 38, BIGT(4, ['s', 'p', 'q']));
      cue('over', t, 128, 'land');
      if (k > 18 && k < 60) for (let i = 0; i < 12; i++) { const a = Math.PI + (i / 11) * Math.PI, d = K.out(K.k(k, 18, 60)) * (20 + (i % 4) * 8); K.alpha(1 - K.k(k, 30, 60), () => D.rect(120 + Math.cos(a) * (60 + d), 280 + Math.sin(a) * d * 0.5, 2, 2, 'E')); }
    }
    if (t > 160) D.text('SCORE ' + D.num(S.score, 7), 120, 300, '7', { a: 'c', sh: '1' });
  },

  /* ---------------- THE END: the surface, sunlight (stage 1 for now: TO BE CONTINUED) ---------------- */
  drawTheEnd() {
    const S = this.S, t = S.t, g = D.g, wl = 120;
    // the sky and the sun above the waterline, the sea below
    for (let y = 0; y < wl; y += 8) { const f = y / wl; D.rect(0, y, SW, 8, f < 0.5 ? 'x' : 'B'); if (f > 0.4 && f < 0.6) K.alpha((f - 0.4) * 5, () => D.rect(0, y, SW, 8, 'B')); }
    K.disc(190, 40, 16, 'l'); K.alpha(0.4, () => K.disc(190, 40, 22, 'l'));
    for (let i = 0; i < 4; i++) { const x = ((i * 70 + t * 0.2) % 300) - 30; D.rect(x, 20 + i * 12, 30, 4, 'D'); D.rect(x + 6, 16 + i * 12, 16, 4, 'D'); }
    g.drawImage(sea('top'), 0, wl, SW, SH - wl);
    for (let x = 0; x < SW; x += 2) { const w = Math.round(Math.sin((x + t) / 9) * 1.5); D.rect(x, wl + w - 1, 2, 2, '7'); }
    bubbles(t, 12, 0, 240, 320);
    // Popo, puffed, bobbing at the surface; the seahorse waves beside her
    const k = K.out(K.k(t, 0, 90)), py = 300 - k * (300 - wl - 4) + (k >= 1 ? K.bob(t, 60, 2) : 0);
    this.drawPopo(110, py, 1, 1, { fin: t, eye: (t % 200) < 8 ? 'c' : 'o', s: 2 });
    D.spr('horse', 156, wl + 14 + K.bob(t, 50, 2, 0.3));
    if (t > 90 && t < 140) K.pop('PUFF!', 136, wl - 30, 'm', t - 90, 50);
    cue('end', t, 90, 'full');
    K.big('THE END', 120, 172, Object.assign(BIGT(3), { fx: i => { const kk = K.k(t, 100 + i * 4, 112 + i * 4); return kk <= 0 ? { hide: 1 } : { dy: -(1 - K.bounce(kk)) * 20 }; } }));
    K.ftext('...TO BE CONTINUED', 120, 210, 'D', t, 160, 99999, { a: 'c', sh: '1' });
    K.ftext('SCORE ' + D.num(S.score, 7), 120, 228, '7', t, 200, 99999, { a: 'c', sh: '1' });
  },

  /* ---------------- name entry: three letters in bubbles ---------------- */
  drawEntry() {
    const S = this.S, t = S.t, g = D.g;
    g.drawImage(sea('deep'), 0, 0); bubbles(t, 10, 0, 240, 320);
    K.big('NAME ENTRY', 120, 40, BIGT(2));
    D.text('SCORE ' + D.num(S.score, 7), 120, 76, '7', { a: 'c', sh: '1' });
    S.name.forEach((ch, i) => {
      const x = 84 + i * 36, on = S.ni === i, y = 136 + (on ? K.bob(t, 40, 3) : 0);
      K.alpha(on ? 0.5 : 0.25, () => K.disc(x, y, 15, 'x')); K.ring(x, y, 15, on ? '7' : 'x'); D.px(x - 7, y - 8, '7'); D.px(x - 6, y - 9, '7');
      K.big(ch, x, y - 8, BIGT(2, on ? ['l', 'm', 'n'] : ['D', 'E', '8']));
    });
    this.drawPopo(84 + S.ni * 36, 186 + K.bob(t, 60, 2), 0.5, 1, { fin: t });
    D.text('↑↓ LETTER  A NEXT  B BACK', 120, 232, '6', { a: 'c', sh: '1' });
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },
});
})();
