/* SNOWBALL FRONT — drawing the front: the field and everything on it far to near, the snow wall, Mitten, the snowballs
   in the air, the aim, the HUD (BITBOX, YOKO 640×480). claude/bitbox-snow-spec.md §3. */
(function () {
'use strict';
const { D } = BB, P = window.SnowPix, SC = window.SnowScene, V = SC.V, G = window.SNOW_G, K = window.SNOW_K;
const { W, H, WALL_Y, SEG, SEGW, WALL_HP, FEET, AMMO, CHARGE, T2, T1, clamp } = K;

/* ---------------- the snow wall: baked per segment and wear ---------------- */
// a parapet of packed snow blocks: a rounded lumpy top, the blocks' seams, shadow under the lip; the wear bites
// chunks out of the top (hp 4 whole … 1 a stump, 0 gone: a heap of loose snow)
const WALLC = {};
function wallSeg(hp, i) {
  const key = hp + '|' + (i % 4); if (WALLC[key]) return WALLC[key];
  const CW = SEGW + 8, c = SC.cv(CW, 140), g = c.getContext('2d'), r = SC.rnd(31 + i * 7);
  const R = P.RAMPS.snow, base = 16 + (WALL_HP - hp) * 20;
  // the top's line: a gentle roll, then round bites taken out of it (more as it wears)
  const bites = []; for (let k = 0; k < (WALL_HP - hp) * 2 + 1; k++) bites.push([r() * CW, 6 + r() * 10 + (WALL_HP - hp) * 3]);
  const top = new Float32Array(CW);
  for (let x = 0; x < CW; x++) {
    let y = base + Math.sin(x * 0.09 + i * 1.7) * 2.5 + Math.sin(x * 0.23 + i) * 1.2;
    for (const [bx, br] of bites) { const d = Math.abs(x - bx); if (d < br && hp < WALL_HP) y = Math.max(y, base + Math.sqrt(br * br - d * d) * 0.8); }
    top[x] = y;
  }
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let x = 0; x < CW; x++) for (let y = Math.floor(top[x]); y < 140; y++) {
    const d = y - top[x], slope = (top[Math.min(CW - 1, x + 1)] - top[Math.max(0, x - 1)]) / 2;
    // the rounded lip catches the light, the face falls into blue shade, the right edge of each block darker
    let t = d < 2 ? 0 : d < 6 ? 0.6 + slope * 0.4 : 1.4 + Math.min(1.6, (d - 6) / 50);
    if (x > CW - 6) t += 1.0 * (x - (CW - 6)) / 6;
    if (x < 4) t -= 0.5;
    const row = Math.floor((d + 4) / 24), sx = (x + (row & 1) * 20) % 40;
    if (hp > 1 && d > 10 && ((Math.floor(d + 4) % 24) === 0 || sx === 0)) t += 1.4;
    if (hp > 1 && d > 10 && ((Math.floor(d + 4) % 24) === 1 || sx === 1)) t -= 0.5;
    t = Math.max(0, t);
    const lo = Math.floor(t), f = t - lo;
    g.fillStyle = R[Math.min(R.length - 1, f > (BY[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? lo + 1 : lo)]; g.fillRect(x, y, 1, 1);
  }
  // the ink edge along the top and sparkles
  g.fillStyle = 'rgba(21,26,58,.55)'; for (let x = 0; x < CW; x++) g.fillRect(x, Math.floor(top[x]) - 1, 1, 1);
  for (let k = 0; k < 8; k++) { const x = (r() * (CW - 4)) | 0; g.fillStyle = '#ffffff'; g.fillRect(x, Math.floor(top[x]) + 1 + ((r() * 3) | 0), 1, 1); }
  return (WALLC[key] = c);
}
const RUB = SC.cv(SEGW + 8, 140);
(function bakeRubble() {
  const g = RUB.getContext('2d'), R = P.RAMPS.snow;
  for (let k = 0; k < 7; k++) { const cx = 6 + k * 13, cy = 116 + (k % 2) * 6, rr = 10 + (k % 3) * 4; for (let y = cy - rr; y < cy + rr; y++) for (let x = cx - rr; x < cx + rr; x++) { const d = ((x - cx) ** 2 + (y - cy) ** 2) / (rr * rr); if (d > 1 || y < 0 || x < 0) continue; g.fillStyle = R[Math.min(4, Math.floor(d * 3 + (y - cy) / rr * 1.2 + 1.2))]; g.fillRect(x, y, 1, 1); } }
})();

Object.assign(G, {
  wallSegCv: wallSeg,
  draw(ctx) {
    const S = this.S; D.use(ctx);
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.drawAttract();
    if (S.mode === 'entry') return this.drawEntry();
    if (S.mode === 'select') return this.drawSelect();
    if (S.mode === 'ending') return this.drawEnding();
    if (S.mode === 'opening') return this.drawOpening();
    if (S.mode === 'gameover') return this.drawOver();
    const g = ctx, sh = S.shake ? ((S.shake & 2) ? 3 : -3) * Math.min(1, S.shake / 6) : 0;
    g.save(); if (sh) g.translate(0, sh);
    this.drawWorld(g);
    this.drawFront(g);
    g.restore();
    this.drawLens(g);
    if (S.mode === 'play' || S.mode === 'dying') this.drawAim(g);
    this.drawHud(g);
    if (S.boss && window.SnowBosses) SnowBosses.drawBar(this, S.boss);
    if (S.tut) this.drawTut(g);
    if (S.flash) { g.fillStyle = `rgba(255,255,255,${(S.flash / 20 * 0.7).toFixed(3)})`; g.fillRect(0, 0, W, H); }
    if (S.mode === 'intro') this.drawIntro();
    if (S.mode === 'clear') this.drawClear();
    if (S.mode === 'continue') this.drawContinue();
    if (S.mode === 'dying' && S.t > 60) { g.fillStyle = `rgba(20,26,58,${Math.min(0.5, (S.t - 60) / 120).toFixed(3)})`; g.fillRect(0, 0, W, H); }
  },
  // the sky, the field, then props, actors, the boss and the snowballs in flight, far to near
  drawWorld(g, t0) {
    const S = this.S, T = this.T, t = t0 != null ? t0 : S.frame;
    SC.sky(g, T, S.camX, t);
    SC.field(g, T, S.camX, S.camZ, t);
    const list = [];
    for (const p of this.props) { const z = p.z - S.camZ; if (z < -1.5 || z > V.ZMAX) continue; list.push({ z, p }); }
    for (const a of S.acts) list.push({ z: a.z, a });
    for (const e of S.eshots) { const q = this.eshotScr(e); list.push({ z: q.z, e, q }); }
    if (S.boss && window.SnowBosses) for (const b of SnowBosses.layers(this, S.boss)) list.push(b);
    list.sort((a, b) => b.z - a.z);
    for (const it of list) {
      if (it.p) this.drawProp(g, it.p, it.z, t);
      else if (it.a) this.drawActor(g, it.a);
      else if (it.e) this.drawEShot(g, it.e, it.q);
      else if (it.draw) it.draw(g);
    }
    for (const f of S.fx) if (f.k === 'mark') { const a = Math.min(1, f.t / 30); g.fillStyle = `rgba(150,166,210,${(0.5 * a).toFixed(3)})`; g.fillRect(f.x - f.r, f.y - f.r * 0.3, f.r * 2, f.r * 0.6); }
    if (T.blizzard) SC.gusts(g, t, 0.6 + Math.abs(S.gust || 0));
  },
  drawProp(g, p, z, t) {
    const s = V.scale(z), x = this.scrX(p.x, z), y = V.gy(z), h = p.h * s;
    if (x < -h * 1.2 || x > W + h * 1.2) return;
    const fog = SC.fogAt(this.T, z);
    // a soft blue shadow on the snow
    if (h > 10) { g.fillStyle = 'rgba(110,128,190,.28)'; g.beginPath(); g.ellipse(x + h * 0.08, y, h * 0.32, h * 0.06, 0, 0, 7); g.fill(); }
    P.draw(g, p.n, p.n === 'flag' ? (t >> 4) & 1 : 0, x, y + 1, h, { v: p.v, flip: p.flip, fog: this.fogK(fog) });
  },
    // the haze over something far, in five steps (each a washed copy of the sprite, kept by the painter)
  fogK(f) { const q = Math.round(f * 5); if (q <= 0) return null; const T = this.T; return { k: T.id + q, c: T.fogC, f: q / 5 * 0.9 }; },
  drawActor(g, a) {
    const L = this.look(a); if (L.h < 2 || L.x < -L.h || L.x > W + L.h) return;
    const S = this.S;
    // the shadow on the snow (the para's grows as he comes down)
    if (L.h > 6) { const sa = a.k === 'A' ? clamp(1 - a.y / 10, 0.2, 1) : 1, sw = L.h * (a.k === 'S' ? 0.45 : a.k === 'M' ? 0.5 : a.k === 'R' ? 0.48 : a.k === 'A' ? 0.25 : 0.3); g.fillStyle = `rgba(90,108,170,${(0.3 * sa).toFixed(3)})`; g.beginPath(); g.ellipse(L.x + 2, L.gy, sw, sw * 0.22, 0, 0, 7); g.fill(); }
    // the sniper's glint before he throws
    if (a.k === 'N' && a.st === 'aim' && (a.t & 4)) { const gx = L.x - L.h * 0.09, gy = L.y - L.h * 0.68; g.fillStyle = '#ffffff'; g.fillRect(gx - 7, gy, 15, 1); g.fillRect(gx, gy - 7, 1, 15); g.fillRect(gx - 2, gy - 2, 5, 5); }
    let o = { v: a.k === 'G' ? 3 - Math.max(1, a.shield) : a.v };
    if (a.k === 'G') o.v = Math.max(0, Math.min(2, 3 - a.shield));
    if (a.st === 'die') o.a = clamp(1 - (a.t - 18) / 22, 0, 1);
    o.fog = this.fogK(SC.fogAt(this.T, a.z));
    P.draw(g, L.n, L.f, L.x, L.y, L.h, o);
    if (a.hitT > 0 && (a.hitT & 2)) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; P.draw(g, L.n, L.f, L.x, L.y, L.h, o); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (a.k === 'I' && a.st !== 'die') { /* the item's name floats under its crate when near */ if (L.h > 40) T1(K.ITEMS[a.item], L.x, L.y + 6, 'l', { a: 'c' }); }
  },
  drawEShot(g, e, q) {
    // the shadow on the snow where it is coming down, and the ball
    if (q.z > -1) { const sa = 0.35 * (e.big ? 1.4 : 1); g.fillStyle = `rgba(70,84,150,${sa.toFixed(3)})`; g.beginPath(); g.ellipse(q.x, q.gy, q.r * 1.1, q.r * 0.3, 0, 0, 7); g.fill(); }
    if (e.ice) { const ang = Math.atan2(1, 0); g.save(); g.translate(q.x, q.y); g.rotate(0); P.draw(g, 'icicle', 0, 0, 0, Math.max(6, q.r * 3)); g.restore(); return; }
    P.draw(g, e.big ? 'bigball' : 'ball', e.big ? (e.t >> 3) & 1 : 0, q.x, q.y, Math.max(3, q.r * 2));
    // the warning ring at the wall where a big one will land
    if (e.big) { const p = this.eshotScr({ ...e, t: e.T }), k = e.t / e.T; g.strokeStyle = `rgba(255,80,90,${(0.3 + 0.5 * k).toFixed(3)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(p.x, WALL_Y - 6, 50 - k * 16, 10 - k * 3, 0, 0, 7); g.stroke(); }
  },
  // the wall, Mitten and her snowballs (all in front of the field)
  drawFront(g) {
    const S = this.S, wy = WALL_Y + (S.wallY || 0);
    // the trench's back shadow behind the wall
    g.fillStyle = 'rgba(80,96,160,.18)'; g.fillRect(0, wy - 8, W, 10);
    for (let i = 0; i < SEG; i++) {
      const hp = S.wall[i], x = i * SEGW - 4;
      g.drawImage(RUB, x, wy - 18);
      if (hp > 0) g.drawImage(wallSeg(hp, i), x, wy - 18);
      else if (S.frame & 16 && S.mode === 'play' && Math.abs(S.px - (i + 0.5) * SEGW) < SEGW) T1('NO COVER', (i + 0.5) * SEGW, wy + 40, 'p', { a: 'c' });
    }
    this.drawMitten(g, wy);
    // snowballs thrown: from her hand toward the aim, shrinking with the distance, on an arc
    for (const s of S.shots) {
      const u = s.t / s.T, x = s.x0 + (s.tx - s.x0) * u, y = s.y0 + (s.ty - s.y0) * u - Math.sin(u * Math.PI) * (40 + Math.abs(s.ty - s.y0) * 0.15);
      const tz = s.ty > V.HY + 4 ? V.zAt(s.ty) : 60, endR = Math.max(3, V.scale(tz) * 0.32) * (s.big ? 2.4 : 1), r = (s.big ? 26 : 14) * (1 - u) + endR * u;
      P.draw(g, s.ice ? 'iceball' : s.big ? 'bigball' : 'ball', 0, x, y, r * 2);
    }
    for (const f of S.fx) {
      if (f.k === 'mark') continue;
      const a = Math.min(1, f.t / 12);
      g.fillStyle = f.k === 'chunk' ? `rgba(232,240,255,${a.toFixed(3)})` : `rgba(255,255,255,${a.toFixed(3)})`;
      g.fillRect(Math.round(f.x - f.r / 2), Math.round(f.y - f.r / 2), Math.ceil(f.r), Math.ceil(f.r));
    }
    for (const d of S.drops) { const u = d.t / 40, x = d.x + (S.px - d.x) * u, y = d.y + (330 - d.y) * u - Math.sin(u * Math.PI) * 60; P.draw(g, 'item', 0, x, y + 20, 36 * (1 - u * 0.4), { v: d.it }); }
  },
  drawMitten(g, wy) {
    const S = this.S, x = Math.round(S.px), hurt = S.hurt > 0, dying = S.mode === 'dying';
    let f = 0, y = FEET + (S.wallY || 0) * 0.6, h = 176;
    if (dying) { f = 4; y += Math.min(120, Math.max(0, S.t - 30) * 1.5); }
    else if (hurt) f = 4;
    else if (S.duck) { f = (S.packT >> 3) & 1 ? 3 : 2; y += 26; }
    else if (S.throwT > 6) f = 1;
    else if (S.chg >= 8) f = 8;
    else if (S.walk && S.adv) f = 6 + ((S.frame >> 3) & 1);
    else if (S.walk) f = 6 + ((Math.floor(S.walk / 16)) & 1);
    if (S.adv) { y += Math.abs(Math.sin(S.frame / 6)) * -6; f = 6 + ((S.frame >> 3) & 1); }
    if (S.inv > 0 && !hurt && (S.inv & 4)) g.globalAlpha = 0.55;
    // her shadow on the trench floor
    g.fillStyle = 'rgba(70,84,150,.3)'; g.beginPath(); g.ellipse(x, 478, 46, 8, 0, 0, 7); g.fill();
    P.draw(g, 'mitten', f, x, y, h);
    g.globalAlpha = 1;
    // the big one packing in her hand: a growing ring
    if (S.chg >= 8 && !S.duck) { const k = Math.min(1, S.chg / CHARGE); g.strokeStyle = k >= 1 ? ((S.frame & 4) ? '#ffe066' : '#ffffff') : 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(x + 40, y - 158, 20, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); g.stroke(); }
    if (S.items.bucket) P.draw(g, 'item', 0, x, y - 138 + (S.duck ? 0 : 0), 30, { v: 3 });
  },
  // snow splattered on the lens when she is hit: a white blot that slides down and melts
  drawLens(g) {
    for (const s of this.S.splat) {
      const a = s.t < 60 ? 0.92 : Math.max(0, 0.92 - (s.t - 60) / 90), r = SC.rnd(s.seed);
      g.fillStyle = `rgba(248,251,255,${a.toFixed(3)})`;
      g.beginPath(); g.arc(s.x, s.y, s.r * 0.6, 0, 7); g.fill();
      for (let i = 0; i < 9; i++) { const an = r() * 7, d = s.r * (0.5 + r() * 0.5), rr = s.r * (0.15 + r() * 0.2); g.beginPath(); g.arc(s.x + Math.cos(an) * d, s.y + Math.sin(an) * d * 0.8, rr, 0, 7); g.fill(); }
      for (let i = 0; i < 4; i++) { const dx = (r() - 0.5) * s.r, len = 20 + r() * 50 + s.t * 0.4; g.fillRect(s.x + dx - 3, s.y, 6, len); g.beginPath(); g.arc(s.x + dx, s.y + len, 4, 0, 7); g.fill(); }
      g.fillStyle = `rgba(190,208,240,${(a * 0.6).toFixed(3)})`; g.beginPath(); g.arc(s.x + s.r * 0.15, s.y + s.r * 0.2, s.r * 0.35, 0, 7); g.fill();
    }
  },
  // the aim: a snowflake reticle; red and closing in over a target, a ring filling while a big one packs
  drawAim(g) {
    const S = this.S, x = Math.round(S.cx), y = Math.round(S.cy);
    let over = false;
    for (const a of S.acts) { if (a.st === 'die' || a.k === 'B') continue; const b = this.box(a); if (b && x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) { over = true; break; } }
    if (!over && S.boss && window.SnowBosses && SnowBosses.hitTest(this, S.boss, x, y)) over = true;
    const c = over ? '#ff4d6d' : '#ffffff', r = over ? 13 : 16 + Math.sin(S.frame / 8) * 1.5, ink = '#151a3a';
    const arm = (dx, dy, len, col, w) => { g.fillStyle = col; if (dx) g.fillRect(x + dx * r - (dx < 0 ? len : 0), y - (w >> 1), len, w); else g.fillRect(x - (w >> 1), y + dy * r - (dy < 0 ? len : 0), w, len); };
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { arm(dx, dy, 10, ink, 5); }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { arm(dx, dy, 9, c, 3); }
    // the little snowflake in the middle
    g.fillStyle = ink; g.fillRect(x - 3, y - 1, 7, 3); g.fillRect(x - 1, y - 3, 3, 7);
    g.fillStyle = c; g.fillRect(x - 2, y, 5, 1); g.fillRect(x, y - 2, 1, 5);
    for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.fillStyle = c; g.fillRect(x + dx * (r - 4) - 1, y + dy * (r - 4) - 1, 2, 2); }
    if (S.chg >= 8 && !S.duck) { const k = Math.min(1, S.chg / CHARGE); g.strokeStyle = k >= 1 ? ((S.frame & 4) ? '#ffe066' : '#ffffff') : '#bfe6ff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 9, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); g.stroke(); if (k >= 1) T1('BIG!', x, y + r + 16, 'l', { a: 'c' }); }
    if (S.ammo <= 0 && !S.duck && (S.frame & 16)) T1('RELOAD', x, y + r + 16, 'p', { a: 'c' });
  },
  // the HUD: score and HI-SCORE along the top; hearts and the snowballs in hand at the bottom left; items right
  drawHud(g) {
    const S = this.S, t = S.frame;
    g.fillStyle = 'rgba(16,22,52,.42)'; g.fillRect(0, 0, W, 36);
    T2('1UP', 14, 4, 'p'); T2(D.num(S.score, 7), 14, 20, '7');
    T2('HI-SCORE', 320, 4, 'm', { a: 'c' }); T2(D.num(Math.max(S.score, this.hi()), 7), 320, 20, '7', { a: 'c' });
    T2('FRONT ' + (S.stage + 1), 626, 4, 'x', { a: 'r' });
    T1(this.def().name, 626, 22, '6', { a: 'r' });
    // hearts
    for (let i = 0; i < Math.max(S.hearts, 0); i++) this.heart(g, 16 + i * 26, 444, i === S.hearts - 1 && S.hearts <= 1 && (t & 16) ? 'p' : 'q');
    // snowballs in hand
    for (let i = 0; i < AMMO; i++) { const on = i < S.ammo; P.draw(g, S.items.ice && on ? 'iceball' : 'ball', 0, 22 + i * 20, 470, on ? 16 : 10, { a: on ? 1 : 0.35 }); }
    // items running
    let iy = 444; const it = (txt, c) => { T1(txt, 626, iy, c, { a: 'r' }); iy -= 14; };
    if (S.items.ice) it('ICE x' + S.items.ice, 'x');
    if (S.items.triple) it('TRIPLE x' + S.items.triple, 'm');
    if (S.items.cannon) it('CANNON ' + Math.ceil(S.items.cannon / 60), 'y');
    if (S.items.bucket) it('BUCKET', '8');
    if (S.chain >= 5) T2('CHAIN x' + this.chainMul(), 626, 456, (t & 8) ? 'm' : 'l', { a: 'r' });
    for (const p of S.pops) { const k = Math.min(1, p.t / 10), y = p.y - (46 - p.t) * 0.5; BBCard.alpha(k, () => T1(p.n, p.x, y, p.c, { a: 'c' })); }
  },
  heart(g, x, y, c) {
    const R = [' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   '];
    R.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') D.rect(x + i * 3, y + j * 3, 3, 3, (j === 1 && i === 1) ? '7' : c); }));
  },
});
})();
