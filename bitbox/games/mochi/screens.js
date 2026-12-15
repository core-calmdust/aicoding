/* PETTANTAN! — the screens between stages, told as little scenes of the story (こあ2 2026-12-13「スタート、エンドなどの演出の
   グラフィックをよりリッチに。カウントダウンの線香が落ち切ったら上から大量の請求書が降ってきて潰されるとか」).
   game.js mixes these methods into the game (Object.assign); they use its helpers (scrollPaper, scrollRollers, sealRound,
   skewer, cardStrip). claude/bitbox-spec.md §2.
   - STAGE CLEAR: the IOU scroll with a soroban that counts the bonus while the collected souls fly into it, the five debts
     of the round as seal boxes (this stage's box is stamped with PAID) and a brush stroke through the stage's name.
   - CONTINUE?: Kurobane the bailiff hovers by the plaque and flicks a bill at Tsukimi every second. When the incense is
     gone (or NO) he cries PAY UP!, a shadow spreads, and an avalanche of bills buries her; the PAST DUE notice lands on
     top, her ears and a white flag stick out. YES: she pays a coin into the censer, the bills burn and he flies off.
   - GAME OVER: the same pile; the Mochi King rises laughing behind the clouds, his seal slams GAME OVER on the scene and
     Kurobane perches on the pile. (Without a continue the avalanche plays first.)
   - THE END: fireworks over the moon, Tsukimi pounding mochi with the King turning it, the cast walking by on the golden clouds.
   Cost: everything is a few dozen rects and drawImage calls of small canvases baked once (no pixel loops per frame). */
(function () {
'use strict';
const { D, PAL } = BB;
const SW = 320, SH = 240, OY = 16;
const TX = 200, GY = 204, CX = 252;   // the continue scene: Tsukimi's centre, the floor, the censer
const KX = 258, KY = 38;              // Kurobane hovering (2×, facing left)
const CR = 170;                       // frames the crush takes, before GAME OVER
const NB = 84, NA = 12;               // bills in the avalanche, baked angles
const PRE = [-30, 34, -44, 22, -20, 46, -36, 30, -52];   // where the bills flicked during the countdown land (from TX)

/* ---------------- baked art ---------------- */
let ART = null;
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function art() {
  if (ART) return ART;
  const BW = 12, BH = 15;
  const bill = (band, front) => {
    const m = [];
    for (let y = 0; y < BH; y++) {
      const r = [];
      for (let x = 0; x < BW; x++) {
        let c = front ? 'D' : 'E';
        if (x === 0 || y === 0 || x === BW - 1 || y === BH - 1) c = '9';
        else if (front) {
          if (y <= 3) c = band;
          if (y === 2 && x >= 3 && x <= 8) c = 'D';
          if ((y === 6 && x >= 2 && x <= 9) || (y === 8 && x >= 2 && x <= 7) || (y === 10 && x >= 2 && x <= 5)) c = '8';
          const sx = x - 7, sy = y - 10;   // the red stamp in the corner
          if (sx >= 0 && sx <= 3 && sy >= 0 && sy <= 3 && !((sx === 0 || sx === 3) && (sy === 0 || sy === 3)) && !(sx >= 1 && sx <= 2 && sy >= 1 && sy <= 2)) c = 'q';
          if ((x === BW - 2 || y === BH - 2) && c === 'D') c = 'E';
        } else if (y === 2 || y === 12) c = '8';
        r.push(c);
      }
      m.push(r);
    }
    return m;
  };
  const paint = m => { const c = mk(m[0].length, m.length), g = c.getContext('2d'); m.forEach((r, y) => r.forEach((ch, x) => { g.fillStyle = PAL[ch]; g.fillRect(x, y, 1, 1); })); return c; };
  const rot = (m, a) => {
    const w = m[0].length, h = m.length, S = Math.ceil(Math.hypot(w, h)) + 1, c = mk(S, S), g = c.getContext('2d'), ca = Math.cos(a), sa = Math.sin(a);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = x + 0.5 - S / 2, dy = y + 0.5 - S / 2, sx = Math.floor(ca * dx + sa * dy + w / 2), sy = Math.floor(-sa * dx + ca * dy + h / 2);
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
      g.fillStyle = PAL[m[sy][sx]]; g.fillRect(x, y, 1, 1);
    }
    return c;
  };
  const fronts = ['q', 'r', 'n', 'H'].map(b => bill(b, true)), back = bill('q', false);
  const ang = i => -Math.PI / 2 + (i + 0.5) * Math.PI / NA;
  ART = {
    flat: fronts.map(paint), flatBack: paint(back),
    lie: fronts.map(m => Array.from({ length: NA }, (_, i) => rot(m, ang(i)))), lieBack: Array.from({ length: NA }, (_, i) => rot(back, ang(i))),
  };
  // the PAST DUE notice that lands last
  const big = mk(74, 50), prev = D.use(big.getContext('2d'));
  D.rect(2, 2, 72, 48, '0');
  D.rect(0, 0, 72, 48, '9'); D.rect(1, 1, 70, 46, 'D'); D.rect(70, 1, 1, 46, 'E'); D.rect(1, 46, 70, 1, 'E');
  D.rect(1, 1, 70, 12, 'q'); D.rect(1, 13, 70, 1, 'r'); D.rect(1, 1, 70, 1, 'p');
  D.text('PAST DUE', 36, 3, 'D', { a: 'c', sh: 'r' });
  D.rect(6, 18, 40, 1, '8'); D.rect(6, 22, 50, 1, '8'); D.rect(6, 26, 30, 1, '8');
  D.text('PAY', 6, 34, 'f', { sh: false }); D.rect(32, 41, 20, 1, '8');
  BBCard.ring(59, 33, 9, 'q'); BBCard.ring(59, 33, 8, 'q'); BBCard.ring(59, 33, 5, 'q'); D.rect(57, 31, 5, 5, 'q'); D.px(52, 25, 'q'); D.px(68, 42, 'q');
  D.use(prev); ART.big = big;
  return ART;
}
// the avalanche: where each bill lands on the growing pile (a height map), when it starts to fall and how it tumbles
const PILES = {};
function pileOf(seed) {
  if (PILES[seed]) return PILES[seed];
  const r = BBCard.rnd(seed), H = new Float32Array(240), off = TX - 120, list = [];
  const at = x => H[x - off] || 0;
  for (let i = 0; i < NB; i++) {
    let x = Math.round(TX + ((r() + r()) / 2 - 0.5) * 120);
    // paper slides off a steep side: walk downhill until the slope is gentle (a heap, not a tower)
    for (let n = 0; n < 40; n++) { const l = at(x - 5), c = at(x), rr = at(x + 5); if (l < c - 2.5 && l <= rr) x -= 2; else if (rr < c - 2.5) x += 2; else break; }
    let top = 0; for (let k = -5; k <= 5; k++) top = Math.max(top, at(x + k));
    for (let k = -8; k <= 8; k++) { const j = x - off + k; if (j >= 0 && j < 240) H[j] = Math.max(H[j], top + 3 - Math.abs(k) * 0.2); }
    list.push({ x, y: GY - top - 5, v: (r() * 4) | 0, a: (r() * NA) | 0, s: 28 + i * 0.75 + r() * 7, d: 15 + r() * 9, ph: r() * 6.3, sw: 4 + r() * 8, back: r() < 0.22 });
  }
  return (PILES[seed] = { list, H, off, surf: x => GY - (H[Math.round(x) - off] || 0) });
}
// a bill tumbling through the air: its face flips as it turns (a squashed height), front or back
function flutter(x, y, ph, v, back) {
  const A = art(), c = Math.cos(ph), h = Math.max(1, Math.round(Math.abs(c) * 15)), img = (c < 0) !== !!back ? A.flatBack : A.flat[v];
  D.g.drawImage(img, Math.round(x - 6), Math.round(y - h / 2), 12, h);
}
function lying(x, y, v, a, back) { const A = art(), c = back ? A.lieBack[a] : A.lie[v][a]; D.g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); }
// a whole-screen shade toward a colour, translucent (it was an ordered dither, BBCard.dim; lv 0..16 as there)
// (こあ 2026-12-16「半透明を使うとバエそうな部分に半透明を」, claude/bitbox-spec.md §2)
function shade(c, lv, y0, y1) { if (!MochiLight.soft(D.g)) { BBCard.dim(SW, SH, c, lv, y0, y1); return; } if (lv <= 0) return; const g = D.g; g.save(); g.globalAlpha = Math.min(1, lv / 16); D.rect(0, y0, SW, y1 - y0, c); g.restore(); }
// a soft dark ellipse, translucent and darkest in the middle (shadows on the floor; lv 0..16)
function shadowAt(cx, cy, rw, rh, lv) {
  if (!MochiLight.soft(D.g)) { for (let y = -rh; y <= rh; y++) { const w = Math.round(rw * Math.sqrt(1 - (y / (rh + 0.5)) ** 2)); BBCard.dith(cx - w, cy + y, w * 2, 1, '0', lv); } return; }   // (the consoles' tools: the old dither)
  if (lv <= 0 || rw <= 0) return; const g = D.g, gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  gr.addColorStop(0, MochiLight.rgba('0', Math.min(1, lv / 16) * 0.85)); gr.addColorStop(0.7, MochiLight.rgba('0', Math.min(1, lv / 16) * 0.6)); gr.addColorStop(1, MochiLight.rgba('0', 0));
  g.save(); g.translate(cx, cy); g.scale(rw, rh + 0.5); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
}
// a speech bubble with a tail pointing up-right
function bubble(x, y, str, c) {
  const w = D.tw(str) + 10;
  D.rect(x + 1, y + 1, w, 13, '0'); D.rect(x, y, w, 13, '7'); D.rect(x + 1, y + 1, w - 2, 11, 'D'); D.frame(x, y, w, 13, '1');
  for (let i = 0; i < 4; i++) D.rect(x + w - 12 + i, y - 4 + i, 4 - i, 1, i === 3 ? 'D' : '7'), D.px(x + w - 13 + i, y - 4 + i, '1');
  D.text(str, x + 5, y + 3, c || 'q', { sh: false });
}

const SCR = {
  /* ================= STAGE CLEAR ================= */
  drawClear() {
    const S = this.S, t = S.t, K = BBCard, def = window.MochiStages[S.stage], g = D.g;
    shade('1', 9 * K.k(t, 10, 30), OY, SH);
    const open = K.out(K.k(t, 24, 44)), hw = Math.round(140 * open), y0 = 40, y1 = 196;
    if (hw < 2) return;
    const x0 = 160 - hw, x1 = 160 + hw;
    this.scrollPaper(x0, x1, y0, y1, S.stage + 3);
    D.text(S.round > 1 ? 'ROUND ' + S.round + '  STAGE ' + (S.stage + 1) : 'STAGE ' + (S.stage + 1), 160, y0 + 19, 'e', { a: 'c', sh: false });
    const sty = { s: 3, fill: ['p', 'p', 'q', 'q', 'q', 'r', 'r'], hi: 't', ol: 'f', ol2: 'D', sh: 'E', sd: 2, a: 'c' };
    K.big('CLEAR!', 160, y0 + 29, Object.assign(sty, { fx: i => { const k = K.k(t, 36 + i * 3, 50 + i * 3); return k <= 0 ? { hide: 1 } : { dy: -(1 - K.bounce(k)) * 18 }; } }));
    const paid = S.clearT ? K.k(t, S.clearT, S.clearT + 6) : 0;
    if (t > 40) {
      // Tsukimi hops with the stage's skewer, both hands up; the King nods (and grins once it is paid)
      // the paws pump (low, up, highest, up; 8 frames each) and she hops a little as they come up highest
      const bz = (t >> 3) & 3, hop = -Math.round(Math.max(0, Math.sin(((t % 32) - 12) / 16 * Math.PI)) * 3);
      D.spr('py_banzai' + bz, x0 + 12, y0 + 62 + hop, { s: 2 });
      this.skewer(x0 + 52, y0 + 80, K.k(t, 56, 80), 2);
      D.spr((t > 60 && t < 140) || (paid >= 1 && t < S.clearT + 60) ? ((t >> 3) & 1 ? 'king1' : 'king0') : 'king0', x1 - 46, y0 + 18);
    }
    // the ledger line, the soroban counting the bonus off, the score
    const lx = 142;
    if (t > 90) {
      const ly = y0 + 62;
      D.text(def.name, lx, ly, 'F', { sh: false });
      if (S.clearT) { const k = K.out(K.k(t, S.clearT + 10, S.clearT + 18)), w = Math.round((D.tw(def.name) + 6) * k); D.rect(lx - 3, ly + 3, w, 2, 'q'); D.rect(lx - 2, ly + 5, Math.max(0, w - 4), 1, 'r'); if (k >= 1) D.px(lx + w - 3, ly + 2, 'q'); }
      D.text('BONUS', lx, ly + 11, 'f', { sh: false }); D.text(D.num(Math.max(0, S.bonus), 5), 246, ly + 11, S.bonus > 0 ? 'q' : 'E', { a: 'r', sh: false });
      this.soroban(lx + 4, y0 + 84, Math.max(0, S.bonus), K.k(t, 90, 104));
      if (S.clearT) D.text('SCORE ' + D.num(S.score, 7), 246, y0 + 117, 'f', { a: 'r', sh: false });
    }
    // the five debts of the round: the ones paid carry the King's little seal, this one gets it now
    if (t > 70) {
      for (let i = 0; i < 5; i++) {
        const bx = x0 + 16 + i * 18, by = y0 + 110, on = i < S.stage || (i === S.stage && paid >= 1), k = K.out(K.k(t, 70 + i * 4, 80 + i * 4));
        if (k <= 0) continue;
        D.rect(bx, by, 14, 14, 'E'); D.frame(bx, by, 14, 14, 'F'); D.text(String(i + 1), bx + 7, by + 4, 'F', { a: 'c', sh: false });
        if (on) { D.rect(bx + 1, by + 1, 12, 12, 'q'); D.frame(bx + 2, by + 2, 10, 10, 'D'); D.px(bx + 1, by + 1, 'E'); D.px(bx + 12, by + 12, 'E'); D.text(String(i + 1), bx + 7, by + 4, 'D', { a: 'c', sh: false }); }
        if (i === S.stage && S.clearT && paid < 1) { const sz = Math.round(14 + (1 - paid) * 12); g.globalAlpha = 0.6; D.rect(bx + 7 - (sz >> 1), by + 7 - (sz >> 1), sz, sz, 'q'); g.globalAlpha = 1; }
      }
      if (t > 92) D.text('DEBTS', x0 + 16, y0 + 101, 'F', { sh: false });
    }
    // the souls of the collected dango fly into the soroban while the bonus counts down
    if (t > 230) {
      const end = S.clearT || t, sx = lx + 4 + 50, sy = y0 + 98;
      for (let j = 0; ; j++) {
        const t0 = 230 + j * 4; if (t0 > end || t0 > t) break;
        const k = (t - t0) / 22; if (k >= 1) continue;
        const fx = 40 + (j * 73) % 240, fy = y0 + 24, e = k * k, x = fx + (sx - fx) * e + Math.sin(k * 6 + j) * 10 * (1 - k), y = fy + (sy - fy) * e - Math.sin(k * Math.PI) * 18;
        for (let q = 4; q >= 1; q--) { const kk = Math.max(0, k - q * 0.045), ee = kk * kk; K.disc(fx + (sx - fx) * ee + Math.sin(kk * 6 + j) * 10 * (1 - kk), fy + (sy - fy) * ee - Math.sin(kk * Math.PI) * 18, q > 2 ? 1 : 2, q > 2 ? '6' : '5'); }
        K.disc(x, y, 4, 'F'); K.disc(x, y, 3, ['s', 'D', 'g'][j % 3]); D.px(x - 1, y - 2, '7'); D.px(x - 1, y, '1'); D.px(x + 1, y, '1');
      }
    }
    if (S.clearT) {
      this.sealRound(x1 - 34, y0 + 92, 16, ['PAID'], paid);
      if (paid >= 1 && t < S.clearT + 30) { const k = (t - S.clearT - 6) / 24, r = K.rnd(S.stage + 9); for (let i = 0; i < 10; i++) { const a = r() * 6.3, d = 18 + k * (16 + r() * 16); D.rect(x1 - 34 + Math.cos(a) * d, y0 + 92 + Math.sin(a) * d, 2, 2, (i + (t >> 2)) & 1 ? 'm' : 'l'); } }
    }
    g.restore();
    this.scrollRollers(x0, x1, y0, y1);
  },
  // a soroban of five rods showing a number: the upper bead counts five, the four lower ones count one each
  soroban(x, y, v, k) {
    if (k <= 0) return;
    const w = 98, h = 30, by = y + 10, g = D.g;
    if (k < 1) { g.save(); g.beginPath(); g.rect(x, y, w * BBCard.out(k), h); g.clip(); }
    D.rect(x + 2, y + 2, w, h, 'E'); D.rect(x, y, w, h, 'e'); D.rect(x + 2, y + 2, w - 4, h - 4, 'f'); D.rect(x, y, w, 1, 'c'); D.rect(x, by, w, 2, 'e'); D.rect(x, by, w, 1, 'c');
    const ds = D.num(v, 5);
    for (let i = 0; i < 5; i++) {
      const rx = x + 11 + i * 19, d = +ds[i], five = d >= 5, a = d % 5;
      D.rect(rx, y + 2, 1, h - 4, 'F');
      const bead = (yy, on) => { D.rect(rx - 2, yy, 5, 1, on ? 'p' : 'c'); D.rect(rx - 3, yy + 1, 7, 1, on ? 'q' : 'd'); D.rect(rx - 2, yy + 2, 5, 1, on ? 'r' : 'e'); };
      bead(five ? by - 3 : y + 2, five);
      for (let j = 0; j < 4; j++) bead(j < a ? by + 2 + j * 3 : y + h - 2 - (4 - j) * 3, j < a);
      D.px(rx, by, 'm');
    }
    if (k < 1) g.restore();
  },

  /* ================= CONTINUE? ================= */
  drawContinue() {
    const S = this.S, t = S.t, K = BBCard, g = D.g, u = S.crush, te = S.cend != null ? S.cend : t, yes = S.cyes;
    const n = Math.max(0, 9 - Math.floor(te / 60)), cs = S.cs || 0;
    shade('1', Math.min(12, t / 1.5), OY, SH);
    const shk = u != null && u >= 110 && u < 122 ? ((u & 1) ? 2 : -2) * (1 - (u - 110) / 12) : 0;
    if (shk) { g.save(); g.translate(0, Math.round(shk)); }
    const k = K.out(K.k(t, 0, 18)), yo = Math.round((1 - k) * 30);
    this.floorStrip(yo);
    // the plaque: CONTINUE? and the number
    const px = 76, py = 34 - yo, pw = 168, ph = 74;
    for (const rx of [px + 30, px + pw - 31]) { D.rect(rx, OY, 1, py - OY, 'F'); }
    D.rect(px + 3, py + 3, pw, ph, '0'); D.rect(px, py, pw, ph, 'e'); D.rect(px + 2, py + 2, pw - 4, ph - 4, 'd'); D.rect(px + 4, py + 4, pw - 8, ph - 8, 'c');
    for (let i = 0; i < 7; i++) D.rect(px + 8 + ((i * 41) % (pw - 40)), py + 10 + i * 8, 14 + (i * 5) % 12, 1, 'd');
    D.rect(px, py, pw, 1, 'b'); D.rect(px, py + ph - 1, pw, 1, 'f');
    for (const [nx, ny] of [[px + 6, py + 6], [px + pw - 7, py + 6], [px + 6, py + ph - 7], [px + pw - 7, py + ph - 7]]) { D.rect(nx - 1, ny - 1, 3, 3, 'n'); D.px(nx - 1, ny - 1, 'l'); }
    K.big('CONTINUE?', 160, py + 9, { s: 2, fill: ['D', 'D', 'a', 'a', 'G', 'b', 'b'], ol: 'f', sh: 'e', sd: 1, a: 'c' });
    if (yes != null) K.big('PAID!', 160, py + 34, { s: 4, fill: ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: 'D', ol: 'f', ol2: 'e', sh: '0', sd: 2, a: 'c', fx: i => { const kk = K.k(yes, 4 + i * 2, 12 + i * 2); return kk <= 0 ? { hide: 1 } : { dy: -(1 - K.bounce(kk)) * 10 }; } });
    else {
      const f = (te % 60) / 60, pop = u == null && f < 0.1 ? (1 - f / 0.1) : 0, late = n <= 3, shake = late && u == null ? ((t >> 1) & 1) : 0;
      K.big(String(n), 160 + shake, py + 30 - Math.round(pop * 4), { s: 5, fill: late ? ['p', 'p', 'q', 'q', 'q', 'r', 'r'] : ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: late ? 't' : 'D', ol: 'f', ol2: late ? 'D' : 'e', sh: '0', sd: 2, a: 'c' });
    }
    // the censer and the incense: it burns down with the count; YES lights a fresh stick
    const relit = yes != null ? K.k(yes, 18, 34) : 0, len = yes != null ? Math.round(52 * relit) : Math.round(52 * Math.max(0, 1 - te / 600));
    this.censer(CX, GY - 15 + yo, len, u == null || u < 14, u == null ? 1 : Math.max(0, 1 - u / 60), t);
    // the votive tablets on a rope
    if (u == null || u < 40) {
      const ry = 120 - yo; for (let x = 70; x < 212; x += 2) D.px(x, ry + Math.round(Math.sin((x - 70) / 142 * Math.PI) * 4), (x >> 1) & 1 ? 'm' : 'n');
      [['YES', 104], ['NO', 166]].forEach(([w, x], i) => {
        const on = cs === i && yes == null, sw = on ? Math.sin(t / 7) * 1.5 : 0;
        g.save(); g.translate(x, ry + 4); g.rotate(sw * 0.05);
        D.rect(-1, 0, 1, 4, 'F');
        const w2 = 40, h2 = 26, x2 = -w2 / 2, y2 = 4;
        D.rect(x2 + 2, y2 + 2, w2, h2, '0');
        D.rect(x2 + 4, y2, w2 - 8, 1, on ? 'b' : 'd'); D.rect(x2 + 2, y2 + 1, w2 - 4, 1, on ? 'b' : 'd'); D.rect(x2, y2 + 2, w2, h2 - 2, on ? 'b' : 'd');
        D.rect(x2 + 2, y2 + 4, w2 - 4, h2 - 6, on ? 'a' : 'c'); D.rect(x2, y2 + h2 - 1, w2, 1, 'f');
        D.text(w, 0, y2 + 11, on ? 'q' : 'e', { a: 'c', sh: false });
        if (on) D.rect(x2 + 4, y2 + 6, 3, 3, 'q');
        g.restore();
        if (on && (t >> 3) & 1) D.text('>', x - 32, ry + 16, 'm', { sh: 'f' });
      });
    }
    // the bills Kurobane flicked at her, one a second (YES burns them)
    const thrown = Math.min(PRE.length, Math.floor(te / 60));
    for (let i = 0; i < PRE.length; i++) {
      const t0 = (i + 1) * 60; if (t0 > te) break;
      const kk = Math.min(1, (t - t0) / 34), sx = KX + 6, sy = KY + 30, ex = TX + PRE[i], ey = GY - 3;
      if (yes != null && yes > 18 + i * 2) { this.burning(ex, ey, yes - 18 - i * 2); continue; }
      if (kk < 1) flutter(sx + (ex - sx) * kk, sy + (ey - sy) * kk - Math.sin(kk * Math.PI) * 26, t * 0.35 + i, i & 3, false);
      else lying(ex, ey, i & 3, (i * 5 + 3) % 3 === 0 ? 0 : (i * 5 + 3) % 3 === 1 ? NA - 1 : NA >> 1, false);
    }
    // Tsukimi, kneeling and waiting (sweating when the count is low); YES: she flips a coin into the censer
    const pose = yes != null ? (yes < 16 ? 'py_fan' : 'py_cheer') : u != null && u >= 22 ? 'py_ouch' : (t >> 5) % 3 === 2 ? 'py_blink' : 'py_stand';
    if (u != null && u > 24) shadowAt(TX, GY - 1, Math.min(58, (u - 24) * 3), 4, Math.min(10, (u - 24) / 2));
    D.spr(pose, TX - 16, GY - 32 + yo, { s: 2, flip: pose === 'py_fan' });
    if (n <= 3 && u == null && yes == null) { const d = (t % 24) / 24; D.rect(TX - 15, GY - 30 + d * 8, 2, 3, 'x'); D.px(TX - 15, GY - 31 + d * 8, '6'); }
    if (yes != null && yes < 18) { const kk = yes / 16, x = TX - 10 + (CX - TX + 10) * kk, y = GY - 24 - Math.sin(kk * Math.PI) * 30 + kk * 6, w = Math.max(1, Math.round(Math.abs(Math.cos(yes * 0.6)) * 3)); D.rect(x - w, y - 3, w * 2 + 1, 7, 'n'); D.rect(x - w, y - 3, w * 2 + 1, 1, 'l'); if (w > 1) D.px(x, y, 'o'); }
    if (yes != null && yes >= 16 && yes < 30) { K.spark(CX, GY - 22, 3 - ((yes - 16) >> 2), 'D', 'l'); K.spark(CX - 8, GY - 30, 2, 'l', 'm'); }
    // the avalanche
    if (u != null) this.crush(u, 0);
    // Kurobane: hovers and flicks a bill each second; YES sends him off in a huff
    if (yes != null) {
      const kk = K.inn(K.k(yes, 8, 50)); D.spr(yes < 20 ? 'tg_angry' : ((yes >> 2) & 1 ? 'tg_fly0' : 'tg_fly1'), KX + kk * 90, KY - kk * 70, { s: 2, flip: true });
      if (yes < 26) bubble(310 - D.tw('TCH!') - 10, KY + 54, 'TCH!', 'f');
    } else if (u == null) {
      const throwing = te >= 60 && te % 60 < 10, bob = Math.round(Math.sin(t / 9) * 2);
      D.spr(throwing ? 'tg_throw' : ((t >> 3) & 1 ? 'tg_fly0' : 'tg_fly1'), KX, KY + bob - (1 - k) * 60, { s: 2, flip: true });
    } else this.bailiff(u, false);
    if (u == null && yes == null) D.text('CREDIT ' + BB.contN(S), 160, 214, 'm', { a: 'c', sh: 'f' });
    if (shk) g.restore();
  },
  // the floor the continue / game over scene stands on: dark boards
  floorStrip(yo) {
    const y = GY + (yo || 0);
    D.rect(0, y, SW, 2, 'e'); D.rect(0, y, SW, 1, 'd'); BBCard.dith(0, y + 2, SW, 4, 'f', 10);
    for (let x = 23; x < SW; x += 57) D.rect(x, y, 1, 2, 'f');
  },
  censer(cx, cy, len, ember, smoke, t) {
    D.rect(cx - 13, cy - 2, 27, 3, 'n'); D.rect(cx - 12, cy + 1, 25, 8, 'm'); D.rect(cx - 10, cy + 9, 21, 3, 'n'); D.rect(cx - 12, cy + 1, 25, 1, 'l'); D.rect(cx - 9, cy + 12, 3, 3, 'o'); D.rect(cx + 7, cy + 12, 3, 3, 'o');
    for (let x = cx - 8; x < cx + 9; x += 4) D.px(x, cy + 5, 'o');
    D.rect(cx - 9, cy - 3, 19, 1, 'E');
    const tip = cy - 4 - len;
    if (len > 0) { D.rect(cx, cy - 3 - len, 1, len, 'i'); D.rect(cx + 1, cy - 3 - len, 1, len, 'j'); if (ember) { const k = 0.75 + 0.25 * Math.sin(t / 3.3); MochiLight.light(D.g, cx + 1, tip + 1, 10, [[0, 'n', 0.55 * k], [0.4, 'o', 0.18 * k], [1, 'q', 0]]); D.rect(cx, tip, 2, 2, (t >> 2) & 1 ? 'p' : 'o'); D.px(cx, tip - 1, 'l'); } }
    if (smoke > 0) {   // the smoke thins away as it rises (translucent; the consoles' tools keep the old grey steps)
      const a0 = D.g.globalAlpha, sf = MochiLight.soft(D.g);
      for (let i = 0; i < 14 * smoke; i++) {
        const ph = (t * 0.6 + i * 5) % 70, sy = tip - 2 - ph, sx = cx + Math.sin((ph + t * 0.2) / 9) * (2 + ph / 9); if (sy <= OY) continue;
        if (!sf) { D.rect(sx, sy, ph < 24 ? 2 : 1, 1, ph < 24 ? '6' : ph < 48 ? '8' : '9'); continue; }
        D.g.globalAlpha = a0 * 0.85 * Math.min(1, ph / 6) * (1 - ph / 70); D.rect(sx, sy, ph < 24 ? 2 : 1 + (ph > 40), 1, ph < 24 ? '6' : '8');
      }
      D.g.globalAlpha = a0;
    }
    for (let i = 0; i < 4; i++) D.px(cx - 6 + i * 4, cy - 4, 'E');
  },
  // a bill catching fire and crumbling to ash (f: frames since it caught)
  burning(x, y, f) {
    if (f < 22) { const q = f < 4 ? f / 4 : 1 - (f - 4) / 18; MochiLight.light(D.g, x, y - 4, 16, [[0, 'l', 0.4 * q], [0.3, 'n', 0.2 * q], [1, 'o', 0]]); }   // the flare of the paper catching
    if (f < 14) { lying(x, y, 0, NA >> 1, false); const r = BBCard.rnd(x * 13 + (f >> 1)); for (let i = 0; i < 6; i++) D.rect(x - 6 + r() * 12, y - 2 - r() * (4 + f * 0.6), 1, 2, r() < 0.5 ? 'n' : r() < 0.5 ? 'm' : 'p'); return; }
    if (f < 30) { const k = (f - 14) / 16; for (let i = 0; i < 5; i++) D.px(x - 5 + i * 2.5 + Math.sin(f / 3 + i) * 2, y - k * (8 + i * 3), k < 0.5 ? '8' : '9'); D.rect(x - 4, y + 1, 9, 1, '9'); }
  },
  // the avalanche of bills onto Tsukimi (u: frames since the crush began); over: drawn under GAME OVER (no censer smoke etc.)
  crush(u, over) {
    const P = pileOf(7), A = art(), K = BBCard;
    // the bills, in the order they land (later ones on top)
    for (const b of P.list) {
      const k = (u - b.s) / b.d; if (k < 0) continue;
      if (k >= 1) { lying(b.x, b.y, b.v, b.a, b.back); continue; }
      const kk = k * k, x = b.x + Math.sin(u * 0.2 + b.ph) * b.sw * (1 - k), y = -16 + (b.y + 16) * kk;
      flutter(x, y, u * 0.45 + b.ph, b.v, b.back);
    }
    // a burst of dust as the pile settles, on both sides
    if (u > 70 && u < 128) for (let i = 0; i < 6; i++) { const f = (u - 70 + i * 9) % 28, sd = i & 1 ? 1 : -1, x = TX + sd * (46 + f * 0.9), y = GY - 3 - f * 0.4; if (f < 24) K.disc(x, y, 1 + f / 8, f < 12 ? 'E' : '8'); }
    // PAST DUE lands last, with a thud
    const bx = TX - 26, bt = P.surf(bx) - 36;
    if (u >= 100) {
      const k = Math.min(1, (u - 100) / 10), y = -60 + (bt + 60) * k * k;
      D.g.drawImage(A.big, bx - 36, Math.round(y));
      if (u >= 110 && u < 124) { const f = u - 110; for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) K.disc(bx + sd * (38 + f * 1.5 + i * 4), bt + 44 - i * 3 - f * 0.3, 2 + (f >> 2) - i * 0.5, f < 7 ? 'E' : '8'); }
    }
    // her ears poke out of the pile (twitching), and a paw waves a white flag
    if (u >= 124) {
      const ex = TX + 22, ey = P.surf(ex) + 2, k = K.out(K.k(u, 124, 132)), h = Math.round(10 * k), tw = ((u >> 4) % 4 === 0) ? 2 : 0, spr = BB.sprCanvas('py_stand');
      D.g.drawImage(spr, 4, 0, 4, 5, ex - 9, ey - h + tw, 8, 10); D.g.drawImage(spr, 9, 0, 4, 5, ex + 1, ey - h, 8, 10);
      lying(ex - 4, ey + 3, 1, 2, false); lying(ex + 6, ey + 4, 3, NA - 3, false);
    }
    if (u >= 138) {
      const fx = TX + 46, fy = P.surf(fx + 4) + 2, k = K.out(K.k(u, 138, 146)), top = fy - Math.round(26 * k);
      D.rect(fx, top, 1, fy - top, 'F'); D.rect(fx + 1, top, 1, fy - top, 'e');
      const wv = u * 0.25; for (let x = 0; x < 13; x++) { const dy = Math.round(Math.sin(wv - x * 0.6) * 1.5 * x / 12); D.rect(fx + 2 + x, top + 1 + dy, 1, 8, x === 12 ? '8' : 'D'); D.px(fx + 2 + x, top + 9 + dy, '8'); }
      K.disc(fx + 1, fy - 1, 2, '7'); D.px(fx - 1, fy - 2, '1'); D.px(fx + 3, fy - 2, '1');
      lying(fx + 2, fy + 4, 2, NA >> 1, false);
    }
  },
  // Kurobane during the crush: PAY UP!, laughing as the bills come down
  bailiff(u, enter) {
    const bob = Math.round(Math.sin(u / 9) * 2), x = enter ? KX + (1 - BBCard.out(BBCard.k(u, 0, 24))) * 90 : KX;
    D.spr(u < 60 ? 'tg_throw' : (u >> 3) & 1 ? 'tg_angry' : 'tg_idle0', x, KY + bob, { s: 2, flip: true });
    if (u >= 6 && u < 76) bubble(310 - D.tw('PAY UP!') - 10, KY + 54, 'PAY UP!', 'q');
    else if (u >= 80 && u < CR) bubble(310 - D.tw('HAW!') - 10, KY + 54, 'HAW!', 'f');
  },

  /* ================= GAME OVER ================= */
  drawOver() {
    const S = this.S, t = S.t, K = BBCard, g = D.g, u = (S.crushed ? CR : 0) + t, v = u - CR;
    shade('1', S.crushed ? 12 + Math.min(1, t / 30) : Math.min(13, t / 2), OY, SH);
    const shk = (u >= 110 && u < 122 ? ((u & 1) ? 2 : -2) * (1 - (u - 110) / 12) : 0) + (v >= 46 && v < 56 ? ((v & 1) ? 3 : -3) * (1 - (v - 46) / 10) : 0);
    if (shk) { g.save(); g.translate(0, Math.round(shk)); }
    // the night goes dark: clouds roll in and the Mochi King rises behind them at the right, laughing
    if (v >= 0) {
      const kc = K.out(K.k(v, 0, 70)), rise = K.out(K.k(v, 12, 44)), ky = Math.round(124 - rise * 108);
      this.cloudBank(-190 + kc * 150, 140, -1, '2', '3', t);
      if (rise > 0) {
        D.spr(v > 20 && (v >> 3) & 1 ? 'king1' : 'king0', 196, ky, { s: 3 });
        for (let i = 0; i < 3; i++) { const t0 = 30 + i * 22, f = (v - t0) % 66; if (v >= t0 && f < 40) D.text('HA', 184 - i * 14 - f * 0.4, ky + 58 - f * 0.7 - i * 4, f < 30 ? 'm' : 'n', { sh: '1' }); }
      }
      this.cloudBank(330 - kc * 180, 144, 1, '2', '3', t);
    }
    this.floorStrip(0);
    if (S.crushed) this.censer(CX, GY - 15, 0, false, 0, t);
    else {
      shadowAt(TX, GY - 1, Math.min(58, Math.max(0, u - 24) * 3), 4, u > 24 ? Math.min(10, (u - 24) / 2) : 0);
      if (u < 128) D.spr(u >= 22 ? 'py_ouch' : 'py_stand', TX - 16, GY - 32, { s: 2 });
    }
    if (S.crushed) for (let i = 0; i < Math.min(PRE.length, S.thrown || 0); i++) lying(TX + PRE[i], GY - 3, i & 3, (i * 5 + 3) % 3 === 0 ? 0 : (i * 5 + 3) % 3 === 1 ? NA - 1 : NA >> 1, false);
    this.crush(u, 1);
    // Kurobane: comes for the debt, then lands beside the pile and taps his foot
    if (v < 20) this.bailiff(u, !S.crushed);
    else {
      const px = 268, py = GY - 46, k = K.out(K.k(v, 20, 50)), land = k >= 1;
      D.spr(!land ? ((v >> 2) & 1 ? 'tg_fly0' : 'tg_fly1') : ((v >> 4) & 1 ? 'tg_idle1' : 'tg_idle0'), KX + (px - KX) * k, KY + (py - KY) * k - Math.sin(k * Math.PI) * 20, { s: 2, flip: true });
    }
    if (shk) g.restore();
    if (v < 40) return;
    // the King's square seal slams GAME OVER onto the scene
    const k = K.k(v, 40, 46), SX = 104, SY = 84, sz = Math.round(96 * (1 + (1 - k) * 0.5)), sx = SX - (sz >> 1), sy = SY - (sz >> 1) + (k >= 1 && v < 52 ? ((v & 1) ? 1 : -1) : 0);
    if (k < 1) g.globalAlpha = 0.5;
    D.rect(sx + 3, sy + 3, sz, sz, '1'); D.rect(sx, sy, sz, sz, 'q'); D.frame(sx + 4, sy + 4, sz - 8, sz - 8, 'D'); D.frame(sx + 5, sy + 5, sz - 10, sz - 10, 'D');
    g.globalAlpha = 1;
    if (k < 1) return;
    const r = K.rnd(41); for (let i = 0; i < 26; i++) { const e = r() * 4 | 0, p = r() * sz; D.px(e < 2 ? sx + p : e === 2 ? sx : sx + sz - 1, e === 0 ? sy : e === 1 ? sy + sz - 1 : sy + p, '1'); }
    const sty = { s: 3, fill: ['D'], ol: 'r', a: 'c' };
    K.big('GAME', SX, sy + 16, sty); K.big('OVER', SX, sy + 48, sty);
    D.rect(sx + 10, sy + 42, sz - 20, 1, 's');
    // ink splashed by the slam
    const r2 = K.rnd(77), sp = K.out(K.k(v, 46, 56));
    for (let i = 0; i < 16; i++) { const a = r2() * 6.3, d = sz * 0.56 + r2() * 22 * sp, s = 1 + (r2() * 3 | 0); D.rect(SX + Math.cos(a) * d, SY + Math.sin(a) * d, s, s, 'q'); }
    if (v > 70) D.text('THE DEBT REMAINS...', 160, 212, (v >> 5) & 1 ? 'E' : '8', { a: 'c', sh: '1' });
    if (S.score > 0 && v > 70) D.text('SCORE ' + D.num(S.score), 160, 224, '7', { a: 'c', sh: '1' });
  },
  // a bank of rolling night clouds, sliding in from one side: heaped tops caught by the moonlight, dark scalloped
  // undersides (the same banks as stage 4's sunset, MochiScenery.nightCloud), each row wavering a pixel
  cloudBank(x, y, sd, c, c2, t) {
    const SC = window.MochiScenery, H = 62;
    // pal: underside, body, lit slopes, moonlit rim; c/c2 are the body and lit slope colours
    const cv = SC.nightCloud(204, H, sd > 0 ? 11 : 23, ['1', c, c2, '4'], -sd);
    SC.cloudRows(D.g, cv, x - 12, y + 14 - H, t, sd > 0 ? 0 : 2.3);
  },

  /* ================= THE END ================= */
  drawTheEnd() {
    const S = this.S, t = S.t, K = BBCard, g = D.g;
    D.rect(0, 0, 320, 240, '1');
    if (!MochiLight.soft(g)) K.dim(320, 240, '2', 8, 0, 120);
    else { const sk = g.createLinearGradient(0, 0, 0, 150); sk.addColorStop(0, MochiLight.rgba('2', 0.75)); sk.addColorStop(1, MochiLight.rgba('2', 0)); g.fillStyle = sk; g.fillRect(0, 0, 320, 150); }
    for (let i = 0; i < 60; i++) { const x = (i * 97 + 13) % 320, y = (i * 61 + 7) % 240; if (((t >> 4) + i) % 7) D.px(x, y, i % 3 ? '3' : '5'); }
    // fireworks behind the moon
    if (t > 24) for (let j = Math.max(0, ((t - 24) / 22 | 0) - 4); j * 22 + 24 <= t; j++) this.firework(j, t - 24 - j * 22);
    // the moon and its halo
    // (the halo is light now, translucent over the sky and the fireworks: it was two flat rings)
    if (!MochiLight.soft(g)) { K.disc(160, 92, 66, '2'); K.disc(160, 92, 60, '3'); }
    MochiLight.light(g, 160, 92, 112, [[0.42, '6', 0.4], [0.5, '5', 0.2], [0.68, '4', 0.08], [1, '3', 0]]);
    K.disc(160, 92, 54, 'E'); K.disc(158, 90, 52, 'D'); K.disc(150, 80, 10, 'E'); K.disc(184, 106, 7, 'E'); K.disc(176, 70, 5, 'E');
    // Tsukimi pounding mochi on the moon, the King turning it between the blows (こあ2 2026-12-15「もっと餅つきしてる感じに」)
    this.pound(t);
    // golden clouds drifting across the moon's foot (こあ2 2026-12-15: the round ones, as before — the nightCloud banks
    // looked like bread — with the dark gap under the two raised middle puffs filled in)
    for (let i = 0; i < 4; i++) {
      const x = ((i * 97 + t * 0.25) % 400) - 40, y = 130 + (i & 1) * 12;
      D.rect(x - 2, y - 4, 40, 8, 'n');
      for (let k = 0; k < 4; k++) { K.disc(x + k * 12, y - (k === 1 || k === 2 ? 4 : 0), 7, 'n'); K.disc(x + k * 12 - 1, y - 2 - (k === 1 || k === 2 ? 4 : 0), 5, 'm'); }
      D.rect(x - 6, y + 3, 48, 3, 'n');
    }
    // the cast walks by on the clouds: the yokai who paid, Kurobane flying over them with his ledger closed
    const CAST = [['tanuki0', 'tanuki1'], ['wisp0', 'wisp1'], ['daruma0', 'daruma_side'], ['kasa0', 'kasa1'], ['crow0', 'crow1'], ['oni0', 'oni1']];
    const span = 320 + CAST.length * 30 + 60, base = (t * 0.5) % span - CAST.length * 30 - 30;
    CAST.forEach(([a, b], i) => {
      const x = Math.round(base + (CAST.length - 1 - i) * 30), big = a === 'oni0', step = ((t >> 3) + i) & 1, h = big ? 32 : 16;
      if (x < -30 || x > 330) return;
      D.spr(step ? b : a, x, 146 - h - (step && !big ? 1 : 0));
      if (!big && (i & 1)) { D.rect(x + 7, 146 - h - 10, 1, 10, 'F'); K.disc(x + 7, 146 - h - 12, 3, 'p'); D.px(x + 6, 146 - h - 13, 'l'); }
    });
    { const x = Math.round(base + CAST.length * 30 + 10); if (x > -30 && x < 330) D.spr((t >> 3) & 1 ? 'tg_fly0' : 'tg_fly1', x, 30 + Math.round(Math.sin(t / 12) * 3)); }
    // petals
    for (let i = 0; i < 18; i++) { const x = (i * 53 + t * 0.4 + Math.sin(t / 20 + i) * 10) % 330 - 5, y = (i * 37 + t * (0.5 + (i % 3) * 0.2)) % 250 - 5; D.rect(x, y, 2, 1, 's'); D.px(x + (i & 1), y + 1, 't'); }
    // the scroll
    const open = K.out(K.k(t, 10, 34)), hw = Math.round(112 * open), y0 = 148, y1 = 230;
    if (hw > 2) {
      const x0 = 160 - hw, x1 = 160 + hw;
      this.scrollPaper(x0, x1, y0, y1, 7);
      if (t > 30) K.big('THE END', 160, y0 + 20, { s: 2, fill: ['p', 'p', 'q', 'q', 'q', 'r', 'r'], hi: 't', ol: 'f', ol2: 'D', sh: 'E', sd: 1, a: 'c', fx: i => { const k = K.k(t, 30 + i * 3, 42 + i * 3); return k <= 0 ? { hide: 1 } : { dy: -(1 - K.bounce(k)) * 12 }; } });
      if (t > 60) { D.text('THANK YOU FOR PLAYING!', 160, y0 + 41, 'f', { a: 'c', sh: 'E' }); D.text('SCORE ' + D.num(S.score), 160, y0 + 53, 'F', { a: 'c', sh: false }); }
      if (t > 80) this.sealRound(x1 - 22, y0 + 23, 12, ['END'], K.k(t, 80, 86), -0.2);
      g.restore(); this.scrollRollers(x0, x1, y0, y1);
    }
  },
  /* the mochi pounding (こあ2 2026-12-15「ENDの餅つきをもっと餅つきしてる感じに」): a real yokogine — a log head on a handle at a
     right angle — swung by Tsukimi over her shoulder and down flat onto the mochi in the usu; the mochi squashes, clings to
     the head as it lifts and tears off; at the top of the swing the King wets his paw in the bucket and folds the mochi
     over; then the next blow. Drawn on a 2-px grid (the sprites' s:2) so the turning kine stays pixel art at every angle.
     One blow every POUND frames; game.js overSfx plays the pettan on the blow. */
  pound(t) {
    const K = BBCard, A = (x, y, w, h, c) => D.rect(x * 2, y * 2, w * 2, h * 2, c), N = SCR.POUND;
    const c = (t + N - SCR.POUND0) % N, n = Math.floor((t + N - SCR.POUND0) / N);   // c 0 = the blow
    const ease = (a, b, k) => a + (b - a) * k, io = k => k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
    // the swing: angle of the handle from her paws (0 = pointing right), and where her paws are
    const TH0 = -0.13, TH1 = -2.4, G0 = [67.5, 57], G1 = [63.5, 55];
    let th, gk;
    if (c < 5) th = TH0;
    else if (c < 11) th = ease(TH0, -0.55, ((c - 5) / 6) ** 2);                     // heaves it off the clinging mochi
    else if (c < 22) th = ease(-0.55, TH1, K.out((c - 11) / 11));                   // up and over her shoulder
    else if (c < 36) th = TH1 - Math.sin((c - 22) / 14 * Math.PI) * 0.08;           // the top: a breath while the King turns it
    else if (c < 46) th = ease(TH1, TH0, ((c - 36) / 10) ** 2.2);                   // down, faster and faster
    else th = TH0;
    gk = (TH0 - th) / (TH0 - TH1);
    const gx = ease(G0[0], G1[0], gk), gy = ease(G0[1], G1[1], gk) + (c < 4 ? 0.6 : 0);
    const dx = Math.cos(th), dy = Math.sin(th), Lh = 14.5, hx = gx + dx * Lh, hy = gy + dy * Lh;
    const hit = c < 5 || c >= 46, squash = c < 3 ? 1 : c < 5 ? 0.6 : 0;
    // the mochi's state: fresh from the fold (a high dome with a crease) until the blow, then pressed flat
    const UX = 80, RIM = 60, folded = c >= 29 && c < 46, grains = Math.max(0, 6 - n);
    // the King: behind the usu on the right, his paw in the bucket, then folding the mochi
    const KX = 90, KY = 34;   // (at the sprites' s:2, like Tsukimi: こあ2 2026-12-15「大王を大きくしたい」)
    D.spr(c >= 22 && c < 34 ? 'king1_e' : 'king0_e', KX * 2, KY * 2 + 2 + ((t >> 4) & 1) * 2, { s: 2 });
    // the bucket of water (temizu) at his feet, and the rabbit
    const BX = 91, BY = 66;   // a small wooden pail, nearer than the King, at his feet
    A(BX, BY, 8, 1, '1'); A(BX, BY + 1, 1, 5, '1'); A(BX + 7, BY + 1, 1, 5, '1'); A(BX + 1, BY + 5, 6, 1, '1');
    A(BX + 1, BY + 1, 6, 4, 'd'); A(BX + 1, BY + 1, 2, 4, 'c'); A(BX + 5, BY + 1, 2, 4, 'e'); A(BX + 1, BY + 2, 6, 1, 'f'); A(BX + 1, BY + 4, 6, 0.5, 'f');
    A(BX + 1, BY, 6, 1, 'y'); A(BX + 2, BY, 2, 1, 'x');
    const back = th < -1.7;   // the kine over her shoulder goes behind her head
    if (back) this.kine(hx, hy, th);
    D.spr(hit && c < 4 ? 'py_pound1' : 'py_pound', 49 * 2 - (gk > 0.6 ? 2 : 0), 50 * 2 + (c < 4 ? 2 : 0), { s: 2 });
    // the usu: a wooden mortar, a little nearer than she is (its foot lower), a hollow full of mochi
    this.usu(UX, RIM);
    this.mochi(UX, RIM, c, squash, folded, grains, hx, hy, th);
    this.usuLip(UX, RIM);
    if (!back) this.kine(hx, hy, th);
    // her two round paws on the handle
    for (const q of [0, 2.6]) { const px = Math.round(gx + dx * q - 1), py = Math.round(gy + dy * q - 1); A(px - 0.5, py - 0.5, 3, 3, '1'); A(px, py, 2, 2, '7'); A(px + 1, py + 1, 1, 1, 'E'); }
    // the King's paw: to the bucket, into the usu (folding), back
    const kp = this.turnPaw(c, BX, BY, UX, RIM);
    if (kp) { const [px, py, wet] = kp; A(px, py - 0.5, 3, 3, '1'); A(px - 0.5, py, 4, 2, '1'); A(px, py, 3, 2, 'D'); A(px + 0.5, py + 1.5, 2, 0.5, 'E'); if (wet) { A(px + 1, py, 1, 1, 'x'); if ((t & 3) < 2) A(px + 1, py + 2.5, 0.5, 0.5, 'x'); } }
    // the blow: a puff of rice flour and drops of water off the mochi, short strokes either side
    if (c < 10) {
      const r = K.rnd(n * 7 + 3), k = c / 10;
      for (let i = 0; i < 8; i++) { const a = -Math.PI * (0.1 + r() * 0.8), sp = 5 + r() * 6, x = UX + Math.cos(a) * sp * k * 1.6, y = RIM - 2 + Math.sin(a) * sp * k + k * k * 6; D.rect(Math.round(x * 2), Math.round(y * 2), i & 1 ? 1 : 2, i & 1 ? 2 : 1, i % 3 ? '7' : 'x'); }
      if (c < 4) for (const s of [-1, 1]) for (let j = 0; j < 3; j++) A(UX + s * (11 + j * 1.5 + c * 0.5), RIM - 3 + (j - 1) * 2 - c * 0.3, 1, 0.5, 'D');
    }
  },
  // the kine: a log head (9 long, 6 across, its two striking faces end grain) on a handle at a right angle; hx,hy its centre
  kine(hx, hy, th) {
    const dx = Math.cos(th), dy = Math.sin(th), ax = -dy, ay = dx, HL = 4.6, HR = 3.1, grid = new Map();
    const put = (x, y, c, z) => { const k = x + ',' + y, o = grid.get(k); if (!o || z >= o[1]) grid.set(k, [c, z]); };
    // the handle: from behind her paws to the head
    const x0 = hx - dx * 17.5, y0 = hy - dy * 17.5;
    const minx = Math.floor(Math.min(x0, hx) - 6), maxx = Math.ceil(Math.max(x0, hx) + 6), miny = Math.floor(Math.min(y0, hy) - 6), maxy = Math.ceil(Math.max(y0, hy) + 6);
    const lit = (ax * -0.6 + ay * -0.8) > 0 ? 1 : -1, litH = (dx * -0.6 + dy * -0.8) > 0 ? 1 : -1;
    for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
      const px = x + 0.5 - hx, py = y + 0.5 - hy, u = px * ax + py * ay, v = px * dx + py * dy;   // u along the head, v along the handle
      // the head: a round log — its ends bulge a little (the end grain is a shallow dome), its corners are rounded, and
      // across it the light runs highlight / body / shade / reflected rim (こあ2 2026-12-15「横杵に丸みを出せる？」)
      const q = v / HR, end = HL - 0.9 * q * q, au = Math.abs(u), av = Math.abs(v);
      if (au <= end && av <= HR) {
        const edge = au > end - 1 || av > HR - 1;
        if (edge) { put(x, y, '1', 2); continue; }
        const w = -q * litH, face = au > end - 2.1;
        if (face) put(x, y, w > 0.3 ? 'G' : w > -0.45 ? 'c' : 'd', 3);                     // the end grain, lit like a dome
        else if (au > end - 3 && au <= end - 2.1) put(x, y, w > 0.3 ? 'c' : 'e', 3);       // the dark ring where the bark is cut
        else put(x, y, w > 0.55 ? 'G' : w > 0.18 ? 'c' : w > -0.5 ? 'd' : w > -0.8 ? 'e' : 'd', 3);
        continue;
      }
      // the handle (v from -17.5 to the head), 2 wide
      if (v < -HR + 0.5 && v > -17.5 && Math.abs(u) < 1.9) put(x, y, Math.abs(u) > 1.05 ? '1' : u * lit * -1 > 0 ? 'G' : 'c', 1);
      else if (v <= -17.5 && v > -18.6 && Math.abs(u) < 1.9) put(x, y, '1', 1);
    }
    for (const [k, [c]] of grid) { const i = k.indexOf(','); D.rect(+k.slice(0, i) * 2, +k.slice(i + 1) * 2, 2, 2, c); }
  },
  // the usu (art px): a wooden mortar seen a little from above — a 22-across log with a waist, its cut top an ellipse of end
  // grain round a dark hollow (rim at RIM), lit from the left, the grain running down it, a rope tied round its waist
  usu(ux, rim) {
    const A = (x, y, w, h, c) => D.rect(x * 2, y * 2, w * 2, h * 2, c), H = 14, RX = 10, RY = 3;
    for (let y = 1; y <= H; y++) {
      const hw = Math.round(RX - Math.sin(y / H * Math.PI) * 1.5), x0 = ux - hw, yy = rim + y;
      A(x0 - 1, yy, hw * 2 + 2, 1, '1');
      if (y === H) continue;
      for (let x = 0; x < hw * 2; x++) { const k = (x + 0.5) / (hw * 2); A(x0 + x, yy, 1, 1, k < 0.16 ? 'b' : k < 0.34 ? 'c' : k < 0.74 ? 'd' : 'e'); }
      for (const gx of [-6, -1, 4, 8]) if ((y + gx) % 4) A(ux + Math.round(gx * hw / RX), yy, 1, 1, gx < -3 ? 'd' : 'e');   // the grain
      if (y === 7 || y === 8) { A(x0, yy, hw * 2, 1, y === 7 ? 'F' : 'f'); for (let x = (y & 1); x < hw * 2; x += 3) A(x0 + x, yy, 1, 1, y === 7 ? 'E' : 'F'); }   // the rope
    }
    // the cut top: an ellipse of pale end grain with a ring or two, the hollow in it
    for (let y = -RY; y <= RY; y++) {
      const w = Math.round(Math.sqrt(1 - (y / (RY + 0.5)) ** 2) * (RX + 0.5)); A(ux - w - 1, rim + y, w * 2 + 2, 1, '1');
      const wi = Math.round(Math.sqrt(Math.max(0, 1 - (y / (RY + 0.5)) ** 2)) * (RX - 0.5)); A(ux - wi, rim + y, wi * 2, 1, y < 0 ? 'b' : 'G');
    }
    for (let y = -2; y <= 1; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((y + 0.5) / 2.5) ** 2)) * 7.5); if (w > 0) A(ux - w, rim + y, w * 2, 1, y < 0 ? 'f' : 'e'); }
  },
  // the front of the rim, over the bottom of the mochi
  usuLip(ux, rim) {
    const A = (x, y, w, h, c) => D.rect(x * 2, y * 2, w * 2, h * 2, c);
    A(ux - 8, rim + 2, 16, 1, 'G'); A(ux - 4, rim + 2, 8, 1, 'a'); A(ux - 10, rim + 3, 20, 1, '1');
  },
  // the mochi in the hollow: pressed flat by the blow, pulled up after the head as it lifts, folded into a dome by the King
  mochi(ux, rim, c, squash, folded, grains, hx, hy, th) {
    const A = (x, y, w, h, c2) => D.rect(x * 2, y * 2, w * 2, h * 2, c2);
    let rx = folded ? 6.4 : 7.6, ry = folded ? 4.6 : 3.2;
    if (squash) { rx += squash * 2; ry -= squash * 1; }
    const cy = rim + 1.5;
    for (let y = -Math.ceil(ry) - 1; y <= 0; y++) {
      const yy = (y + 0.5) / (ry + 0.5), w = Math.sqrt(Math.max(0, 1 - yy * yy)) * (rx + 0.5);
      if (w < 0.5) continue;
      const x0 = Math.round(ux - w), x1 = Math.round(ux + w);
      A(x0, cy + y, x1 - x0, 1, '1');
      if (x1 - x0 > 2 && y > -Math.ceil(ry) - 1) A(x0 + 1, cy + y, x1 - x0 - 2, 1, y > -1.5 ? 'E' : y > -ry * 0.45 ? 'D' : '7');
    }
    if (folded && ry > 3) { A(ux - 3, cy - 2, 5, 1, 'E'); A(ux + 2, cy - 3, 2, 1, 'E'); }   // the crease of the fold
    A(ux - Math.round(rx * 0.45), cy - Math.round(ry * 0.8) - 0.5, 2, 1, '7');           // its shine
    for (let i = 0; i < grains; i++) { const x = ux - rx + 2 + ((i * 5 + 3) % Math.max(3, Math.floor(rx * 2 - 3))), y = cy - 1 - (i % 2); A(x, y, 1, 1, 'E'); }   // rice grains, fewer each blow
    // clinging to the lifting kine: a strand from the mochi to the striking face, thinning, then torn off
    if (c >= 5 && c < 12) {
      const fx = hx + -Math.sin(th) * 4.6, fy = hy + Math.cos(th) * 4.6, k = (c - 5) / 7, th2 = Math.max(1, 4 - k * 4);
      const sx = ux + 1, sy = cy - ry, n = Math.ceil(Math.hypot(fx - sx, fy - sy));
      if (c < 11) for (let i = 0; i <= n; i++) { const q = i / n, x = sx + (fx - sx) * q, y = sy + (fy - sy) * q, w = Math.max(1, Math.round(th2 * (1 - Math.sin(q * Math.PI) * 0.6))); A(Math.round(x - w / 2) - 0.5, Math.round(y), w + 1, 1, '1'); A(Math.round(x - w / 2), Math.round(y), w, 1, q > 0.5 ? 'D' : '7'); }
      else { A(sx - 1, sy - 2, 3, 2, '1'); A(sx - 0.5, sy - 1.5, 2, 1, '7'); }   // torn: the end snaps back
    }
  },
  // the King's paw (art px) for this frame of the pounding, or null: dipped in the bucket, then into the usu to fold, then home
  turnPaw(c, bx, by, ux, rim) {
    const HOME = [bx + 4, by - 9], DIP = [bx + 3, by], IN = [ux + 3, rim - 2], OUT = [ux - 4, rim - 3];
    const L = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    if (c < 14 || c >= 38) return null;
    let p, wet = c >= 18;
    if (c < 17) p = L(HOME, DIP, (c - 14) / 3);
    else if (c < 19) p = [DIP[0], DIP[1] + 1];
    else if (c < 24) p = L(DIP, IN, BBCard.out((c - 19) / 5));
    else if (c < 29) p = L(IN, OUT, (c - 24) / 5).map((v, i) => i ? v - Math.sin((c - 24) / 5 * Math.PI) * 2.5 : v);   // lifts the far edge over
    else if (c < 32) p = OUT;
    else p = L(OUT, HOME, (c - 32) / 6);
    return [Math.round(p[0]), Math.round(p[1]), wet];
  },
  // one firework (j: which, f: frames since it went up): a rising spark, then a ring of embers that droop and fade
  firework(j, f) {
    const r = BBCard.rnd(j * 31 + 5), side = j & 1, x = side ? 236 + r() * 70 : 14 + r() * 70, y = 26 + r() * 60, cols = [['m', 'l', 'n'], ['p', 's', 'q'], ['x', '6', 'y'], ['g', 'B', 'h'], ['w', 's', 'u']][(j * 3) % 5];
    if (f < 16) { const k = BBCard.out(f / 16), yy = 150 - (150 - y) * k; MochiLight.light(D.g, x + 0.5, yy + 2, 6, [[0, 'm', 0.4], [1, 'n', 0]]); D.rect(x, yy, 1, 3, 'l'); D.px(x, yy + 4, 'n'); return; }
    const k = (f - 16) / 64; if (k >= 1) return;
    if (k < 0.08) BBCard.disc(x, y, 6 - k * 50, 'D');
    const R = (28 + r() * 10) * BBCard.out(Math.min(1, k * 1.8)), droop = k * k * 18, n = 24, g = D.g;
    // the burst lights the sky round it, then the glow dies away; the sparks fade out instead of flickering (translucent, spec §2)
    if (k < 0.55) { const q = 1 - k / 0.55; MochiLight.light(g, x, y + droop * 0.5, R * 1.35 + 10, [[0, cols[1], 0.38 * q], [0.45, cols[0], 0.14 * q], [1, cols[2], 0]]); }
    const sf = MochiLight.soft(g); g.save(); if (k > 0.6 && sf) g.globalAlpha = Math.max(0, (1 - k) / 0.4);
    for (let i = 0; i < n; i++) {
      if (!sf && k > 0.62 && ((i + f) & 1)) continue;   // (the consoles' tools: the old flicker)
      const a = i / n * Math.PI * 2, px = x + Math.cos(a) * R, py = y + Math.sin(a) * R + droop, c = k < 0.35 ? cols[1] : k < 0.65 ? cols[0] : cols[2];
      D.rect(px, py, 2, 2, c);
      if (k < 0.55) { D.px(x + Math.cos(a) * R * 0.78, y + Math.sin(a) * R * 0.78 + droop * 0.8, cols[0]); D.px(x + Math.cos(a) * R * 0.58, y + Math.sin(a) * R * 0.58 + droop * 0.6, cols[2]); }
      if (i % 3 === 0 && k < 0.8) D.px(x + Math.cos(a + 0.13) * R * 0.5, y + Math.sin(a + 0.13) * R * 0.5 + droop * 0.5, cols[1]);
    }
    g.restore();
  },
};
SCR.POUND = 56; SCR.POUND0 = 48;   // one blow every 56 frames, the first 48 frames in (game.js overSfx)
window.MochiScreens = SCR;
})();
