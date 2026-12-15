/* SNOWBALL FRONT — the screens between the fighting (BITBOX, YOKO 640×480). claude/bitbox-snow-spec.md §7.
   The title (the logo of snowballs drops onto the village square, Mitten tossing snowballs at the army on the horizon),
   the cast (the Snowman Army, one by one), BEST 10, the opening (four pages: the General, the army on the march, the
   village, Mitten), each front's card, the tally, CONTINUE?, GAME OVER (Mitten buried in a snowman of her own), the name
   entry and the ending (the first sun of spring; the festival; the staff). The story's lines in 14 languages: the
   arcade font where it spells them (doubled), else the hall's 16-dot letters (BB.TF). */
(function () {
'use strict';
const { D } = BB, P = window.SnowPix, SC = window.SnowScene, V = SC.V, ST = window.SnowStages, G = window.SNOW_G, K = window.SNOW_K;
const { W, H, T2, T1, clamp, lerp, ease } = K;
const STAGES = ST.STAGES;
const T3 = (s, x, y, c, o) => D.text(s, x, y, c, Object.assign({ s: 3 }, o));
const T4 = (s, x, y, c, o) => D.text(s, x, y, c, Object.assign({ s: 4 }, o));
const k01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const back = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const bounce = t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; };
const rgba = (r, g, b, a) => `rgba(${r},${g},${b},${a.toFixed(3)})`;

/* ---------------- the logo: letters built of snowballs ---------------- */
// each dot of the arcade font's letter is a shaded ball (lit from the top left, an ink rim); SNOWBALL in snow-white with
// blue shade, FRONT in the army's red with a gold rim, a cap of fresh snow on the tops. Baked once.
let LOGO = null;
function ballDot(g, cx, cy, r, ramp, ink) {
  const R = P.RAMPS[ramp], BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
    const dx = (x + 0.5 - cx) / r, dy = (y + 0.5 - cy) / r, d = dx * dx + dy * dy;
    if (d > 1.18) continue;
    if (d > 1) { g.fillStyle = ink; g.fillRect(x, y, 1, 1); continue; }
    const nz = Math.sqrt(1 - Math.min(1, d)), l = clamp(-dx * 0.55 - dy * 0.7 + nz * 0.55, -1, 1);
    let t = (1 - l) * (R.length - 1) * 0.62; if (d > 0.72) t += 0.6;
    const lo = Math.floor(t), f = t - lo;
    g.fillStyle = R[clamp(f > (BY[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? lo + 1 : lo, 0, R.length - 1)]; g.fillRect(x, y, 1, 1);
  }
}
function bakeLogo() {
  const c = SC.cv(600, 210), g = c.getContext('2d'), ink = '#151a3a';
  const word = (s, x0, y0, p, ramp, capC, wob) => {
    [...s].forEach((ch, i) => {
      const rows = BB.FONT[ch]; if (!rows) return;
      const lx = x0 + i * p * 8, ly = y0 + Math.round(Math.sin(i * 1.9 + wob) * p * 0.45);
      // the drop shadow first (all the dots, offset), then the balls
      for (const pass of [0, 1]) for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) {
        if (rows[r * 7 + q] !== '#') continue;
        const cx = lx + q * p + p / 2, cy = ly + r * p + p / 2;
        if (!pass) { g.fillStyle = '#1b2660'; g.beginPath(); g.arc(cx + p * 0.3, cy + p * 0.45, p * 0.58 + 4, 0, 7); g.fill(); g.fillStyle = ink; g.beginPath(); g.arc(cx, cy, p * 0.58 + 3, 0, 7); g.fill(); }
        else ballDot(g, cx, cy, p * 0.58, ramp, ink);
      }
      // snow caps: on each dot with nothing above it, a little white lump
      for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) {
        if (rows[r * 7 + q] !== '#' || (r > 0 && rows[(r - 1) * 7 + q] === '#')) continue;
        const cx = lx + q * p + p / 2, cy = ly + r * p + p / 2 - p * 0.42;
        g.fillStyle = ink; g.beginPath(); g.ellipse(cx, cy, p * 0.5, p * 0.26, 0, 0, 7); g.fill();
        g.fillStyle = capC; g.beginPath(); g.ellipse(cx, cy - 0.5, p * 0.44, p * 0.2, 0, 0, 7); g.fill();
        g.fillStyle = '#ffffff'; g.fillRect(Math.round(cx - p * 0.22), Math.round(cy - p * 0.12), Math.max(1, Math.round(p * 0.2)), 1);
      }
    });
  };
  word('SNOWBALL', 12, 6, 9, 'snow', '#ffffff', 0.4);
  word('FRONT', 122, 84, 11, 'red', '#f4f8ff', 2.2);
  // a gold star between the words' ends like a medal, and a small snowball tossed over the T
  ballDot(g, 560, 120, 14, 'gold', ink); ballDot(g, 556, 116, 5, 'snow', ink);
  return c;
}
function logo(cx, y, k) {
  if (!LOGO) LOGO = bakeLogo();
  const s = k || 1, w = LOGO.width * s, h = LOGO.height * s;
  D.g.drawImage(LOGO, Math.round(cx - w / 2), Math.round(y), Math.round(w), Math.round(h));
}

/* ---------------- a little world for the screens ---------------- */
// a theme's sky and field with a few props at fixed spots, the camera drifting; troopers marching on the horizon
const PROPS = {};
function propsOf(i) { return PROPS[i] || (PROPS[i] = ST.props(STAGES[i], 4242 + i)); }
function setTheme(id) { const T = SC.theme(id); V.HY = T.hy; return T; }
function backdrop(g, id, si, camX, camZ, t, extra) {
  const T = setTheme(id);
  SC.sky(g, T, camX, t); SC.field(g, T, camX, camZ, t);
  const list = [];
  for (const p of propsOf(si)) { const z = p.z - camZ; if (z > 1 && z < V.ZMAX) list.push({ z, p }); }
  if (extra) for (const e of extra) list.push(e);
  list.sort((a, b) => b.z - a.z);
  for (const it of list) {
    if (it.draw) { it.draw(g); continue; }
    const p = it.p, z = it.z, s = V.scale(z), x = 320 + (p.x - camX) * s, y = V.gy(z), h = p.h * s;
    if (x < -h || x > W + h) continue;
    const q = Math.round(SC.fogAt(T, z) * 5);
    P.draw(g, p.n, p.n === 'flag' ? (t >> 4) & 1 : 0, x, y + 1, h, { v: p.v, flip: p.flip, fog: q > 0 ? { k: T.id + q, c: T.fogC, f: q / 5 * 0.9 } : null });
  }
  return T;
}
// a world-space sprite for backdrop()'s list
function thing(n, f, x, z, hw, camX, o) {
  return { z, draw: g => { const s = V.scale(z), sx = 320 + (x - camX) * s, y = V.gy(z), h = hw * s; if (h > 8) { g.fillStyle = 'rgba(90,108,170,.28)'; g.beginPath(); g.ellipse(sx + 2, y, h * 0.3, h * 0.06, 0, 0, 7); g.fill(); } P.draw(g, n, f, sx, y - (o && o.y ? o.y * s : 0), h, o); } };
}
const dim = (g, a, c) => { g.fillStyle = c ? c.replace('A', a.toFixed(3)) : rgba(12, 16, 44, a); g.fillRect(0, 0, W, H); };
const fade = (g, a) => { if (a > 0) { g.fillStyle = rgba(0, 0, 0, Math.min(1, a)); g.fillRect(0, 0, W, H); } };
// a frosted panel: a dark blue glass with a white rim and a cap of snow along its top
function panel(g, x, y, w, h, a) {
  g.fillStyle = rgba(16, 22, 60, a == null ? 0.78 : a); g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(190,214,255,.9)'; g.fillRect(x, y, w, 2); g.fillRect(x, y + h - 2, w, 2); g.fillRect(x, y, 2, h); g.fillRect(x + w - 2, y, 2, h);
  g.fillStyle = '#ffffff';
  for (let i = 0; i < w; i += 6) { const hh = 2 + ((i * 7) % 5 === 0 ? 3 : (i * 13) % 4 === 0 ? 2 : 1); g.fillRect(x + i, y - hh + 1, 6, hh); }
}

/* ---------------- the story's words ---------------- */
const EN = {
  snOp1: 'Far in the north, in a castle of ice, GENERAL BLIZZARD built an army of snowmen.',
  snOp2: '"Winter forever! No more spring!" And the Snowman Army marched south over the snowfields.',
  snOp3: 'Only one little village stood in their way... and its snow wall was not very tall.',
  snOp4: 'But the village had MITTEN, the best throwing arm in the valley. Hold the front, Mitten!',
  snEd1: 'The first sun of spring rose over the Ice Castle, and the General began to melt.',
  snEd2: 'The snowmen were only snow again. The village held its spring festival at last.',
  snEd3: 'And next winter? Mitten is ready.',
};
const str = k => (G.tutStr ? G.tutStr(k) : null) || EN[k];
// lines of a text for a box maxW dots wide: { big: lines in the arcade font at s 2 } or { tf: lines of 16-dot letters }
function lines(k, maxW) {
  const s = str(k), up = BB.TF && BB.TF.g7 ? BB.TF.g7(s) : s.toUpperCase();
  if (up && !(BB.TF && ['ja', 'zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(BB.TF.lang))) {
    const n = Math.floor(maxW / 16), out = []; let cur = '';
    for (const w of up.split(' ')) { const t = cur ? cur + ' ' + w : w; if (t.length > n && cur) { out.push(cur); cur = w; } else cur = t; }
    if (cur) out.push(cur); return { big: out };
  }
  return { tf: BB.TF.lines(s, maxW).l };
}
// the words typed out (n letters shown so far), in a frosted box at the bottom
function storyBox(g, k, n, y0) {
  const L = lines(k, 560), rows = L.big || L.tf, lh = L.big ? 24 : 22, h = rows.length * lh + 26, y = y0 != null ? y0 : H - h - 14;
  panel(g, 30, y, 580, h, 0.74);
  let left = n;
  rows.forEach((row, i) => {
    const ty = y + 14 + i * lh;
    if (L.big) { const s = row.slice(0, Math.max(0, left)); left -= row.length; if (s) T2(s, 46, ty, '7', { sh: '1' }); }
    else if (left > 0) { BB.TF.text(row, 320, ty + 2, '7', { a: 'c' }); left -= row.length * 2; }
  });
  return rows.reduce((a, r) => a + r.length, 0);
}

/* ---------------- the hall's attract: title, cast, BEST 10 ---------------- */
const CAST = [
  ['trooper', 0, 0, 'PRIVATE', 100, 'ONE HIT'],
  ['trooper', 0, 1, 'OFFICER', 100, 'TWO HITS'],
  ['guard', 0, 0, 'SHIELD GUARD', 300, 'HIT HIM AS HE THROWS'],
  ['sled', 0, 0, 'SLEDDER', 200, 'STOP HIM BEFORE THE WALL'],
  ['mortar', 0, 0, 'MORTAR TEAM', 500, 'DUCK UNDER THE RING'],
  ['para', 1, 0, 'UMBRELLA DROP', 200, 'POP THE UMBRELLA'],
  ['rollball', 0, 0, 'ROLLER', 800, 'SIX HITS - IT BREAKS WALLS'],
  ['sniper', 0, 0, 'ICICLE SNIPER', 400, 'DUCK AT THE GLINT'],
  ['bunny', 0, 0, 'SNOW BUNNY', -1, "DON'T HIT! LET IT HOP BY"],
  ['balloon', 0, 4, 'ITEM BALLOON', 0, 'POP IT FOR A PRIZE'],
];
function mittenToss(g, t, mx, my, tx, ty, per) {
  // a snowball arcs from Mitten's hand to (tx, ty) every per frames; returns 0..1 of the throw, or -1
  const u = (t % per) / 40; if (u > 1) return -1;
  const x = lerp(mx, tx, u), y = lerp(my, ty, u) - Math.sin(u * Math.PI) * 120, r = lerp(9, 3, u);
  P.draw(g, 'ball', 0, x, y, r * 2);
  return u;
}

Object.assign(G, {
  logo(cx, y) { logo(cx, y - 40, 0.9); },
  logoAt: [320, 80],

  drawAttract() {
    const S = this.S, g = D.g, t = S.t;
    if (S.mode === 'title') return this.drawTitle(g, t);
    if (S.mode === 'cast') return this.drawCast(g, t);
    return this.drawScores(g, t);
  },
  drawTitle(g, t) {
    const camX = Math.sin(t / 300) * 1.2, ft = (this.tt = (this.tt || 0) + 1);
    // the army marching along the horizon, far off, left to right; one of them is knocked over by Mitten's snowball
    const army = [];
    for (let i = 0; i < 9; i++) { const x = ((i * 3.1 + ft * 0.012) % 28) - 14, z = 34 + (i % 3) * 5; army.push(thing('trooper', (ft >> 3) + i & 1 ? 0 : 5, x, z, 3.2, camX)); }
    const T = backdrop(g, 'village', 0, camX, 0, ft, army);
    SC.snowfall(g, T, ft, 0.3);
    // the logo falls into place with a bounce and a puff of snow
    const lk = bounce(k01(t, 0, 50)), ly = lerp(-220, 46, lk);
    logo(320, ly, 1);
    if (t >= 30 && t < 70) for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, d = (t - 30) * 3; g.fillStyle = rgba(255, 255, 255, 1 - (t - 30) / 40); g.beginPath(); g.arc(320 + Math.cos(a) * (200 + d), 160 + Math.sin(a) * (24 + d * 0.3), 6, 0, 7); g.fill(); }
    // Mitten, front on, bottom left: she winds up and throws at the horizon now and then
    const mk = ease(k01(t, 40, 80)), mx = lerp(-120, 118, mk), bob = Math.sin(ft / 14) * 3;
    const u = t > 120 ? mittenToss(g, ft, mx + 50, 330, 470, 205, 180) : -1;
    P.draw(g, 'mittenF', u >= 0 && u < 0.3 ? 3 : 0, mx, 482 + bob, 250);
    if (u > 0.95) { this.pop && 0; for (let i = 0; i < 8; i++) { g.fillStyle = '#ffffff'; g.fillRect(470 + Math.cos(i) * 10 * (u * 4 - 3.4), 205 + Math.sin(i * 2) * 8, 3, 3); } }
    // the words: PUSH START blinking, the credit, the hi-score, the copyright
    const hi = this.hi();
    T1('HI-SCORE', 320, 6, 'm', { a: 'c', sh: '1' }); T2(D.num ? D.num(hi, 7) : String(hi).padStart(7, '0'), 320, 16, '7', { a: 'c', sh: '1' });
    if (t > 70 && (t >> 5) % 3 !== 2) T2(BB.startTxt(), 400, 330, 'p', { a: 'c', sh: '1' });
    if (t > 70) T1(BB.coinTxt(), 400, 360, '6', { a: 'c', sh: '1' });
    T1('© 2026 CALMDUST', 400, 456, '7', { a: 'c', sh: '1' });
  },
  drawCast(g, t) {
    const ft = (this.tt = (this.tt || 0) + 1), T = backdrop(g, 'forest', 2, Math.sin(ft / 260), 0, ft);
    dim(g, 0.45);
    SC.snowfall(g, T, ft, 0.2);
    const hk = back(k01(t, 0, 24));
    T3('THE SNOWMAN ARMY', 320, lerp(-40, 22, hk), 'x', { a: 'c', sh: '1' });
    CAST.forEach((c, i) => {
      const col = i % 2, row = i >> 1, x = 24 + col * 302, y = 74 + row * 78, at = 20 + i * 30, k = ease(k01(t, at, at + 22));
      if (k <= 0) return;
      const ox = (1 - k) * (col ? 340 : -340);
      panel(g, x + ox, y, 290, 68, 0.72);
      const bob = (ft >> 3) & 1, f = c[0] === 'trooper' || c[0] === 'guard' ? (bob ? 0 : 5 % 6) : c[0] === 'bunny' || c[0] === 'balloon' ? bob : (ft >> 4) % 2;
      P.draw(g, c[0], c[0] === 'trooper' ? (bob ? 0 : 1) : f, x + ox + 40, y + 64, c[0] === 'para' ? 64 : c[0] === 'sled' || c[0] === 'rollball' ? 44 : 58, { v: c[2] });
      T2(c[3], x + ox + 82, y + 10, c[4] < 0 ? 's' : 'm', { sh: '1' });
      T1(c[5], x + ox + 82, y + 32, '6', { sh: '1' });
      T1(c[4] < 0 ? '-1000 PTS' : c[4] ? c[4] + ' PTS' : 'ITEM', x + ox + 82, y + 48, c[4] < 0 ? 'p' : '7', { sh: '1' });
    });
    if (t > 340 && (t >> 4) & 1) T2(BB.startTxt(), 320, 462, 'p', { a: 'c', sh: '1' });
  },
  drawScores(g, t) {
    const ft = (this.tt = (this.tt || 0) + 1), S = this.S, T = backdrop(g, 'castle', 4, Math.sin(ft / 300) * 0.8, 0, ft);
    dim(g, 0.5);
    SC.snowfall(g, T, ft, 0.1);
    const gm = S.board || 'normal', sc = this.scores(gm);
    T3('BEST 10', 320, 18, 'm', { a: 'c', sh: '1' });
    T1(gm === 'arcade' ? 'ARCADE' : gm === 'easy' ? 'EASY' : 'NORMAL', 320, 50, gm === 'arcade' ? 'p' : gm === 'easy' ? 'h' : 'x', { a: 'c', sh: '1' });
    panel(g, 110, 70, 420, 360, 0.72);
    const RK = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH', '9TH', '10TH'];
    sc.forEach((r, i) => {
      const k = ease(k01(t, 8 + i * 6, 24 + i * 6)); if (k <= 0) return;
      const y = 86 + i * 34, x = lerp(700, 0, k), hl = S.hl && S.hl === r.n + r.s && (t >> 3) & 1;
      const c = hl ? 'p' : i === 0 ? 'm' : i < 3 ? 'l' : '7';
      T2(RK[i], 146 + x, y, c, { sh: '1' });
      T2(String(r.s).padStart(7, '0'), 300 + x, y, c, { sh: '1' });
      T2(r.n, 466 + x, y, c, { sh: '1' });
    });
    // Mitten peeps in from the corner and waves
    const mk = ease(k01(t, 60, 90)); P.draw(g, 'mittenF', (ft >> 5) & 1 ? 1 : 0, lerp(-80, 60, mk), 500, 200);
  },

  /* ---------------- the opening: four pages ---------------- */
  drawOpening() {
    const S = this.S, g = D.g, pg = S.page || 0, t = S.pt || 0, ft = S.t;
    if (pg === 0) {
      // the Ice Castle under the aurora; the General rises on its steps and raises his sabre
      const T = backdrop(g, 'castle', 4, 0, 6 - t * 0.004, ft, [thing('general', t > 140 ? 1 : 0, 0, 24 - t * 0.012, 10.5, 0, { y: Math.sin(ft / 40) * 0.4 + 0.6 })]);
      SC.snowfall(g, T, ft, 0.4);
      if (t > 140 && t < 170) { g.fillStyle = rgba(220, 235, 255, (170 - t) / 30 * 0.6); g.fillRect(0, 0, W, H); }
    } else if (pg === 1) {
      // the army comes over the snowfield toward us, rank after rank
      const ex = [];
      for (let r = 0; r < 6; r++) for (let i = 0; i < 7; i++) { const z = 60 - r * 7 - t * 0.06 + (i % 2) * 1.5; if (z < 6) continue; ex.push(thing(i === 3 && r === 0 ? 'mortar' : 'trooper', i === 3 && r === 0 ? 0 : ((ft >> 3) + i + r) & 1 ? 0 : 5, (i - 3) * 2.6 + (r % 2) * 1.3, z, i === 3 && r === 0 ? 3 : 3.2, 0, { v: r === 0 && i === 1 ? 1 : 0 })); }
      const T = backdrop(g, 'forest', 2, Math.sin(ft / 120) * 0.3, 0, ft, ex);
      SC.snowfall(g, T, ft, 0.6);
    } else if (pg === 2) {
      // the village: the elder points at the low wall; houses with warm windows
      const T = backdrop(g, 'village', 0, -1 + t * 0.003, 0, ft);
      SC.snowfall(g, T, ft, 0.2);
      P.draw(g, 'elder', (ft >> 5) & 1, 180, 470, 230);
      P.draw(g, 'mittenF', t > 200 ? 0 : 2, 470, 482, 220);
    } else {
      // Mitten, close: she winks, a snowball in her hand; behind her the wall and the field
      const T = backdrop(g, 'village', 0, 0.5, 0, ft);
      dim(g, 0.15);
      SC.snowfall(g, T, ft, 0.3);
      const k = ease(k01(t, 0, 30));
      g.save(); g.translate(320, 560); const s = lerp(0.8, 1, k); g.scale(s, s); P.draw(g, 'mittenF', t > 60 ? 3 : 0, 0, 0, 470); g.restore();
      if (t > 60 && t < 70) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 0, W, H); }
    }
    const n = Math.max(0, Math.floor((t - 24) * 0.9));
    storyBox(g, 'snOp' + (pg + 1), n, pg === 3 ? 18 : null);
    if (pg === 3 && t > 120) { const k = back(k01(t, 120, 140)); g.save(); g.translate(320, 400); g.scale(k, k); T4('HOLD THE FRONT!', 0, -16, 'm', { a: 'c', sh: '1' }); g.restore(); }
    fade(g, 1 - k01(t, 0, 18));
    if ((ft >> 5) & 1) T1('A / START', 620, 6, '6', { a: 'r', sh: '1' });
  },

  /* ---------------- a front's card, the tally, continue ---------------- */
  drawIntro() {
    const S = this.S, g = D.g, t = S.t, def = this.def();
    if (S.tut) return;
    const ki = back(k01(t, 4, 30)), ko = ease(k01(t, 120, 145)), x = lerp(-640, 0, ki) + ko * 700;
    if (t < 150) {
      g.save(); g.translate(x, 0);
      g.fillStyle = rgba(16, 22, 60, 0.82); g.fillRect(0, 150, W, 120);
      g.fillStyle = '#c8daff'; g.fillRect(0, 150, W, 3); g.fillRect(0, 267, W, 3);
      for (let i = 0; i < W; i += 8) { g.fillStyle = '#ffffff'; g.fillRect(i, 147 - ((i * 7) % 3), 8, 3 + ((i * 7) % 3)); }
      T4('FRONT ' + (S.stage + 1), 320, 166, 'm', { a: 'c', sh: '1' });
      T2(def.name, 320, 212, '7', { a: 'c', sh: '1' });
      T1(def.sub, 320, 240, 'x', { a: 'c', sh: '1' });
      g.restore();
    }
    if (t >= 120 && t < 170) {
      const w = t < 145 ? 'READY...' : 'THROW!', k = back(k01(t, t < 145 ? 120 : 145, t < 145 ? 132 : 155));
      g.save(); g.translate(320, 220); g.scale(k, k); T4(w, 0, -16, t < 145 ? '7' : 'p', { a: 'c', sh: '1' }); g.restore();
    }
  },
  drawClear() {
    const S = this.S, g = D.g, t = S.t, T = S.tally; if (!T) return;
    dim(g, Math.min(0.5, t / 60));
    // FRONT CLEAR! letter by letter, each one dropping in
    const w = 'FRONT CLEAR!', cw = 32, x0 = 320 - (w.length * cw) / 2;
    [...w].forEach((ch, i) => { const k = bounce(k01(t, i * 3, i * 3 + 24)); if (k <= 0) return; T4(ch, x0 + i * cw + 2, lerp(-60, 40, k), (t >> 2) & 1 && t < 60 ? '7' : 'm', { sh: '1' }); });
    // Mitten cheering, from the left
    const mk = back(k01(t, 30, 60)); P.draw(g, 'mittenF', (t >> 4) & 1 ? 1 : 3, lerp(-140, 130, mk), 492 + Math.abs(Math.sin(t / 10)) * -10, 270);
    // the tally lines
    const rows = [['ACCURACY ' + T.acc + '%', T.accB], ['WALL LEFT', T.wall], ['NO DAMAGE', T.nodmg], ['BEST CHAIN ' + (S.best || 0), T.chain]];
    panel(g, 262, 120, 350, 250, 0.8);
    rows.forEach((r, i) => {
      const k = ease(k01(t, 60 + i * 18, 76 + i * 18)); if (k <= 0) return;
      const y = 140 + i * 42, x = lerp(80, 0, k);
      g.globalAlpha = k; T2(r[0], 282 + x, y, '6', { sh: '1' }); T2(String(r[1]), 592 + x, y + 18, r[1] ? '7' : '9', { a: 'r', sh: '1' }); g.globalAlpha = 1;
    });
    if (t > 140) { g.fillStyle = '#c8daff'; g.fillRect(282, 312, 310, 2); T2('BONUS', 282, 326, 'm', { sh: '1' }); T2(String(T.got), 592, 326, T.got && (t >> 2) & 1 && t < 272 ? '7' : 'm', { a: 'r', sh: '1' }); }
    if (t > 330 && (t >> 4) & 1) T2(S.stage + 1 >= STAGES.length ? 'A - ONWARD!' : 'A - NEXT FRONT', 437, 390, 'p', { a: 'c', sh: '1' });
  },
  drawContinue() {
    const S = this.S, g = D.g, t = S.t, n = Math.max(0, 9 - Math.floor(t / 60)), f = (t % 60) / 60;
    dim(g, 0.62);
    // the army closes in as the count runs down: three snowmen grow at the edges
    const close = 1 - n / 9;
    for (let i = 0; i < 3; i += 2) { const h = lerp(90, 300, close) * 0.9, x = [40, 320, 600][i] + (i - 1) * close * -50; g.globalAlpha = 0.85; P.draw(g, 'trooper', ((t >> 3) + i) & 1 ? 0 : 5, x, 490 + (i === 1 ? 30 : 0), h, { v: i === 1 ? 1 : 0 }); g.globalAlpha = 1; }
    dim(g, 0.25);
    T4('CONTINUE?', 320, 60, '7', { a: 'c', sh: '1' });
    // the number: snow-white, it drops a little and swells on each second
    const s = 9 - (f < 0.15 ? (0.15 - f) * 14 : 0);
    D.text(String(n), 320, 120, n <= 3 ? 'p' : 'm', { a: 'c', s: Math.round(s), sh: '1' });
    P.draw(g, 'mittenF', 2, 120, 470, 180);
    const sel = S.cs || 0;
    ['YES', 'NO'].forEach((w, i) => { const x = 250 + i * 140, on = sel === i; if (on) { panel(g, x - 54, 330, 108, 40, 0.9); } T3(w, x, 338, on ? 'm' : '9', { a: 'c', sh: '1' }); });
    T1('CREDITS LEFT ' + BB.contN(S), 320, 392, '6', { a: 'c', sh: '1' });
    T2(String(S.score).padStart(7, '0'), 320, 420, '7', { a: 'c', sh: '1' });
  },

  /* ---------------- GAME OVER: Mitten, snowed in ---------------- */
  drawOver() {
    const S = this.S, g = D.g, t = S.t;
    this.drawWorld(g); this.drawFront(g);
    // a huge snowball rolls in from the field and lands on her: then she is the snowman, only her hat, eyes and mittens out
    if (t < 50) { const k = t / 50, z = lerp(30, 1, k * k), s = V.scale(z), x = 320 + (this.S.px - 320) * k; P.draw(g, 'bigball', (t >> 2) & 1, x, V.gy(z) - 1.2 * s, 2.4 * s); return; }
    if (t < 58) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); return; }
    dim(g, 0.35);
    const k = bounce(k01(t, 58, 90)), sy = lerp(520, 420, k), cx = 320;
    // the heap, two balls
    g.save(); g.translate(cx, sy);
    const ink = '#151a3a';
    const blob = (x, y, rx, ry) => { g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, rx + 3, ry + 3, 0, 0, 7); g.fill(); const gr = g.createRadialGradient(x - rx * 0.35, y - ry * 0.4, 4, x, y, rx * 1.1); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, '#e4ecfb'); gr.addColorStop(1, '#a9bbe4'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
    blob(0, 0, 150, 110); blob(0, -150, 100, 84);
    // mittens waving out of the sides
    const wv = Math.sin(t / 5) * 12;
    for (const sd of [-1, 1]) { g.fillStyle = ink; g.beginPath(); g.arc(sd * 150, -40 + wv * sd, 26, 0, 7); g.fill(); g.fillStyle = '#3b6fe0'; g.beginPath(); g.arc(sd * 150, -40 + wv * sd, 22, 0, 7); g.fill(); g.fillStyle = '#7fa8ff'; g.beginPath(); g.arc(sd * 144, -48 + wv * sd, 8, 0, 7); g.fill(); }
    // her eyes blinking in the snow, a worried brow
    const blink = (t % 120) > 112;
    for (const sd of [-1, 1]) { g.fillStyle = ink; if (blink) g.fillRect(sd * 30 - 10, -158, 20, 3); else { g.beginPath(); g.ellipse(sd * 30, -156, 9, 12, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(sd * 30 - 4, -164, 4, 4); } g.fillStyle = ink; g.fillRect(sd * 30 - 12, -182 - (sd > 0 ? 0 : 0), 24, 3); }
    // the yellow hat with its pompom on top
    g.fillStyle = ink; g.beginPath(); g.ellipse(0, -228, 82, 46, 0, Math.PI, 0); g.fill(); g.fillRect(-86, -232, 172, 20);
    g.fillStyle = '#ffc42e'; g.beginPath(); g.ellipse(0, -228, 78, 42, 0, Math.PI, 0); g.fill(); g.fillStyle = '#e8a218'; g.fillRect(-82, -230, 164, 16);
    for (let i = -70; i <= 70; i += 14) { g.fillStyle = '#ffd863'; g.fillRect(i, -262, 4, 30); }
    g.fillStyle = ink; g.beginPath(); g.arc(0, -276, 26, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, -276, 22, 0, 7); g.fill(); g.fillStyle = '#d6e2fa'; g.beginPath(); g.arc(6, -270, 12, 0, 7); g.fill();
    g.restore();
    // GAME OVER: each letter a falling snowball that turns into the letter
    const w = 'GAME OVER', cw = 40, x0 = 320 - (w.length * cw) / 2;
    [...w].forEach((ch, i) => { if (ch === ' ') return; const kk = bounce(k01(t, 90 + i * 6, 120 + i * 6)); if (kk <= 0) return; D.text(ch, x0 + i * cw + 4, lerp(-60, 50, kk), 'p', { s: 5, sh: '1' }); });
    if (t > 170) T2(String(S.score).padStart(7, '0'), 320, 110, '7', { a: 'c', sh: '1' });
  },

  /* ---------------- the name entry ---------------- */
  drawEntry() {
    const S = this.S, g = D.g, t = S.t, ft = (this.tt = (this.tt || 0) + 1);
    const T = backdrop(g, 'village', 0, Math.sin(ft / 200) * 0.5, 0, ft);
    dim(g, 0.5); SC.snowfall(g, T, ft, 0.2);
    T3('NEW RECORD!', 320, 30, (t >> 3) & 1 ? 'm' : 'l', { a: 'c', sh: '1' });
    const sc = this.scores(), rank = sc.filter(r => r.s >= S.score).length;
    T2((['1ST', '2ND', '3RD'][rank] || (rank + 1) + 'TH') + '  ' + String(S.score).padStart(7, '0'), 320, 80, '7', { a: 'c', sh: '1' });
    T2('ENTER YOUR NAME', 320, 130, 'x', { a: 'c', sh: '1' });
    for (let i = 0; i < 3; i++) {
      const x = 216 + i * 104, on = i === S.ni, y = 180;
      panel(g, x, y, 80, 100, on ? 0.9 : 0.6);
      const ch = S.name[i] || 'A';
      D.text(ch, x + 40, y + 22, on && (t >> 3) & 1 ? 'p' : on ? 'm' : '7', { a: 'c', s: 7, sh: '1' });
      if (on) { const b = (t >> 3) & 1; T2('↑', x + 40, y - 26 - b, 'm', { a: 'c', sh: '1' }); T2('↓', x + 40, y + 108 + b, 'm', { a: 'c', sh: '1' }); }
    }
    T1('↑↓ LETTER   A NEXT   B BACK   START OK', 320, 330, '6', { a: 'c', sh: '1' });
    P.draw(g, 'mittenF', (ft >> 4) & 1 ? 1 : 3, 560, 490, 220);
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },

  /* ---------------- the ending ---------------- */
  drawEnding() {
    const S = this.S, g = D.g, t = S.t;
    if (t < 420) {
      // the first sun rises behind the Ice Castle; the General slumps into a puddle with his crown in it
      const melt = k01(t, 80, 330), ex = [];
      ex.push({ z: 17, draw: gg => {
        const s = V.scale(17), x = 320, y = V.gy(17), h = 10.5 * s * (1 - melt * 0.85);
        gg.fillStyle = rgba(150, 190, 240, 0.7 * Math.min(1, melt * 2)); gg.beginPath(); gg.ellipse(x, y, 2.5 * s * (0.5 + melt), 0.5 * s * (0.5 + melt), 0, 0, 7); gg.fill();
        if (melt < 0.98) { gg.save(); gg.translate(x, y); gg.scale(1 + melt * 0.5, 1); P.draw(gg, 'general', melt > 0.3 ? 3 : 0, 0, 0, h / (1 - melt * 0.85), { a: 1 - melt * 0.3 }); gg.restore(); }
        if (melt > 0.6) P.draw(gg, 'crown', 0, x + 0.8 * s, y - 0.2 * s, 1.2 * s);
      } });
      backdrop(g, 'castle', 4, 0, 0, t, ex);
      // the dawn: a warm glow from the bottom, growing
      const d = k01(t, 20, 260), gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, rgba(255, 180, 140, 0.0)); gr.addColorStop(0.35, rgba(255, 190, 150, 0.35 * d)); gr.addColorStop(1, rgba(255, 230, 200, 0.4 * d));
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      const sy = lerp(200, 120, d); g.fillStyle = rgba(255, 230, 150, 0.9 * d); g.beginPath(); g.arc(500, sy, 30, 0, 7); g.fill(); g.fillStyle = rgba(255, 220, 150, 0.25 * d); g.beginPath(); g.arc(500, sy, 60, 0, 7); g.fill();
      storyBox(g, 'snEd1', Math.max(0, Math.floor((t - 40) * 0.9)));
      fade(g, 1 - k01(t, 0, 30) + k01(t, 390, 420));
    } else if (t < 900) {
      // spring in the village: the snow goes green in patches, flowers, the troopers are only heaps; Mitten and Grandpa cheer
      const u = t - 420, sp = k01(u, 0, 260);
      const T = backdrop(g, 'village', 0, Math.sin(u / 160) * 0.4, 0, t);
      const R = SC.rnd(77);
      for (let i = 0; i < 70; i++) { const z = 2 + R() * 40, x = (R() - 0.5) * 30, s = V.scale(z), sx = 320 + x * s, sy = V.gy(z), r = (0.8 + R()) * s * sp; if (r < 1) continue; g.fillStyle = i % 3 ? '#8fd06a' : '#6cb850'; g.beginPath(); g.ellipse(sx, sy, r * 1.6, r * 0.4, 0, 0, 7); g.fill(); if (sp > 0.5 && i % 2) { g.fillStyle = ['#ff7aa8', '#fff27a', '#ffffff', '#b07ae0'][i % 4]; g.fillRect(sx - 1, sy - r * 0.3, Math.max(2, s * 0.12), Math.max(2, s * 0.12)); } }
      g.fillStyle = rgba(255, 240, 200, 0.18 * sp); g.fillRect(0, 0, W, H);
      // bunting across the square
      for (let i = 0; i < 16; i++) { const x = i * 42 + 10, y = 60 + Math.sin(i / 15 * Math.PI) * 30; g.fillStyle = ['#ff4d6d', '#ffd23f', '#7ee8ff', '#6cc644'][i % 4]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y + 2); g.lineTo(x + 13, y + 24); g.fill(); }
      g.fillStyle = '#3c2414'; for (let x = 0; x < W; x++) g.fillRect(x, Math.round(60 + Math.sin(x / 640 * Math.PI) * 30), 1, 2);
      P.draw(g, 'elder', 0, 150, 470, 220);
      P.draw(g, 'mittenF', (u >> 4) & 1 ? 1 : 3, 470, 482 - Math.abs(Math.sin(u / 9)) * 16, 240);
      storyBox(g, 'snEd2', Math.max(0, Math.floor((u - 30) * 0.9)));
      fade(g, 1 - k01(u, 0, 30) + k01(u, 450, 480));
    } else {
      // the staff, over the night of the festival: fireworks; THE END and the score
      const u = t - 900, T = backdrop(g, 'castle', 4, 0, 0, t);
      dim(g, 0.35);
      for (let i = 0; i < 4; i++) {
        const per = 110, ph = (u + i * 37) % per, bx = 120 + ((i * 173 + Math.floor((u + i * 37) / per) * 91) % 400), by = 90 + (i * 41) % 90;
        if (ph < 30) { g.fillStyle = '#fff27a'; g.fillRect(bx, by + (30 - ph) * 6, 2, 8); continue; }
        const r = (ph - 30) * 1.8, a = 1 - (ph - 30) / (per - 30);
        for (let k = 0; k < 18; k++) { const an = k / 18 * Math.PI * 2; g.fillStyle = rgba([255, 126, 255, 255][i], [77, 232, 210, 242][i], [109, 255, 63, 122][i], a); g.fillRect(bx + Math.cos(an) * r, by + Math.sin(an) * r + (ph - 30) * 0.2, 3, 3); }
      }
      const roll = [['SNOWBALL FRONT', 'm'], ['', ''], ['MITTEN', 'x'], ['GRANDPA', 'x'], ['', ''], ['THE SNOWMAN ARMY', 'p'], ['SGT. BIGMAN', '7'], ['FROSTBITE TANK', '7'], ['IGLOO FORT', '7'], ['AVALANCHE EXPRESS', '7'], ['GENERAL BLIZZARD', '7'], ['', ''], ['PRESENTED BY', '6'], ['CALMDUST', 'm']];
      const y0 = 480 - u * 1.5;
      roll.forEach(([s, c], i) => { const y = y0 + i * 34; if (y > -20 && y < 480 && s) T2(s, 320, y, c, { a: 'c', sh: '1' }); });
      if (y0 + roll.length * 34 < 200) { const k = back(k01(u, 510, 540)); g.save(); g.translate(320, 200); g.scale(k, k); T4('THE END', 0, -16, 'm', { a: 'c', sh: '1' }); g.restore(); T2(String(S.score).padStart(7, '0'), 320, 260, '7', { a: 'c', sh: '1' }); storyBox(g, 'snEd3', 99, 330); }
      P.draw(g, 'mittenF', 3, 560, 490, 200);
      fade(g, 1 - k01(u, 0, 30));
    }
  },
});
window.SnowScreens = { logo, EN, lines, storyBox, panel, backdrop, thing };
})();
