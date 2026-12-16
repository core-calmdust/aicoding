/* PANCAKE TOWER — every screen around the play (claude/bitbox-pancake-spec.md §6): the title, the cast and the board
   (the attract loop with the demo between), the story before the first place, the place's chalkboard menu, the
   receipt after it, CONTINUE? at the kitchen timer, the CLOSED sign of the game over, the ending at the banquet and the
   name entry on an order pad. Drawn on the 640×480 board in the game's palette, over the places themselves (scene.js);
   the words on these screens are arcade English in every language, the story and the lessons are in the player's
   language (i18n.js). */
(function () {
'use strict';
const G = window.PancakeGame, { D, IN } = BB, A = window.PancakeArt, C = window.PancakeChars, SC = window.PancakeScene, { PP, H } = A;
const K = () => window.BBCard;
const SW = 640, SH = 480;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const k01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const outB = x => { const c = 1.70158; x -= 1; return 1 + x * x * ((c + 1) * x + c); };
const outQ = x => 1 - (1 - x) * (1 - x);
const blink = (t, p) => ((t >> (p || 4)) & 1) === 0;
const big = (s, x, y, o) => K().big(s, x, y, o);
const { FILL, BIG } = G;
const dimAll = (lv, c) => K().dim(SW, SH, c || PP.ink, lv);
const PAL = Object.values(PP);

/* ---------------- words in the player's language ---------------- */
G.tr = function (k) { const L = this.i18n || {}; return ((L[this.lang] || {})[k]) || ((L.en || {})[k]) || k; };
const NOHEAD = '、。，．,.！？!?：:；;）)」』】〉》”’ーっゃゅょァィゥェォッャュョぁぃぅぇぉ…・';
const JLC = new Map();
function jcan(str, col) {
  const key = str + '\u0001' + col; let c = JLC.get(key); if (c) return c;
  if (JLC.size > 64) JLC.clear();
  const gl = window.PancakeJP && PancakeJP.g; let w = 0; for (const ch of str) w += ch.charCodeAt(0) < 128 ? 8 : 16;
  c = BB.cv(w + 2, 18); const g = c.getContext('2d'); let x = 0;
  for (const ch of str) {
    const half = ch.charCodeAt(0) < 128, hx = gl && gl[ch];
    if (hx) for (const [cc, dx] of [[PP.ink, 1], [col, 0]]) {
      g.fillStyle = cc;
      for (let r = 0; r < 16; r++) { const b = parseInt(hx.substr(r * 4, 4), 16); if (b) for (let q = 0; q < 16; q++) if (b & (0x8000 >> q)) g.fillRect(x + q + dx, r + dx, 1, 1); }
    }
    x += half ? 8 : 16;
  }
  c.lw = w; JLC.set(key, c); return c;
}
G.jcan = jcan;
const PC = new Map();
G.para = function (str, maxW) {
  const key = this.lang + '\u0001' + maxW + '\u0001' + str; let r = PC.get(key); if (r) return r;
  if (PC.size > 48) PC.clear();
  if (this.lang === 'ja' && window.PancakeJP) {
    const l = []; let cur = '', w = 0;
    for (const ch of str) {
      const cw = ch.charCodeAt(0) < 128 ? 8 : 16;
      if (w + cw > maxW && !NOHEAD.includes(ch)) { l.push(cur); cur = ''; w = 0; if (ch === ' ' || ch === '　') continue; }
      cur += ch; w += cw;
    }
    if (cur) l.push(cur); r = { k: 'ja', l };
  } else {
    const a = BB.TF.lines(str, Math.floor(maxW / 2));
    r = a.u ? { k: 'tf', l: BB.TF.lines(str, maxW).l } : { k: 'g7', l: a.l };
  }
  PC.set(key, r); return r;
};
G.line = function (P, s, x, y, col, o) {
  o = o || {}; const g = D.g;
  const w = P.k === 'ja' ? jcan(s, col).lw : P.k === 'tf' ? BB.TF.w(s) : s.length * 16;
  const x0 = Math.round(o.a === 'c' ? x - w / 2 : x);
  let clip = null;
  if (o.n != null && o.n < [...s].length) {
    const n = Math.max(0, o.n);
    if (P.k === 'ja') { let cw = 0, i = 0; for (const ch of s) { if (i++ >= n) break; cw += ch.charCodeAt(0) < 128 ? 8 : 16; } clip = cw; }
    else clip = Math.round(w * n / [...s].length);
    if (this.lang === 'ar') clip = null;
  }
  if (clip != null) { if (clip <= 0) return; g.save(); g.beginPath(); g.rect(x0 - 2, y - 4, clip + 2, 26); g.clip(); }
  if (P.k === 'ja') g.drawImage(jcan(s, col), x0, y);
  else if (P.k === 'tf') BB.TF.text(s, x0, y, col, {});
  else D.text(s.toUpperCase(), x0, y + 1, col, { s: 2, sh: PP.ink });
  if (clip != null) g.restore();
};
const LH = 24;
const plen = P => P.l.reduce((n, s) => n + [...s].length, 0);

/* ---------------- shared pieces ---------------- */
// a panel: cream card with a chocolate double rule and little hearts at the corners
function panel(x, y, w, h, o) {
  o = o || {};
  D.rect(x - 3, y - 3, w + 6, h + 6, PP.ink); D.rect(x, y, w, h, o.bg || PP.wh2);
  if (!o.bg) K().dith(x, y + h - 20, w, 20, PP.wh1, 6);
  const r = o.rule || PP.br2;
  D.rect(x + 3, y + 3, w - 6, 2, r); D.rect(x + 3, y + h - 5, w - 6, 2, r); D.rect(x + 3, y + 3, 2, h - 6, r); D.rect(x + w - 5, y + 3, 2, h - 6, r);
  D.rect(x + 7, y + 7, w - 14, 1, o.rule2 || PP.pk2); D.rect(x + 7, y + h - 8, w - 14, 1, o.rule2 || PP.pk2); D.rect(x + 7, y + 7, 1, h - 14, o.rule2 || PP.pk2); D.rect(x + w - 8, y + 7, 1, h - 14, o.rule2 || PP.pk2);
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) G.heart(cx, cy, PP.pk3);
}
G.panel = panel;
function sparkles(t, x, y, w, h, n, seed, col) {
  for (let i = 0; i < n; i++) {
    const p = ((t + i * 37 + seed * 11) % 60), cyc = Math.floor((t + i * 37 + seed * 11) / 60), hh = q => ((Math.imul(seed * 977 + i * 131 + cyc * 7919 + q, 2654435761) >>> 8) & 1023) / 1024;
    const sx = x + hh(1) * w, sy = y + hh(2) * h, a = p < 30 ? p / 30 : (60 - p) / 30, s = Math.round(1 + a * 3);
    D.rect(sx - s, sy, s * 2 + 1, 1, col || PP.gd3); D.rect(sx, sy - s, 1, s * 2 + 1, col || PP.gd3); if (s > 2) D.rect(sx - 1, sy - 1, 3, 3, PP.white);
  }
}
G.sparkles = sparkles;
// a place as a backdrop: its 3D picture from a still camera (x sways a little), with Bruno and Coco at their stations
G.backdrop = function (si, t, o) {
  o = o || {};
  const L = SC.build(si, false), D0 = o.D || 6.5, cam = { x: (o.x || 0) + Math.sin(t * 0.004) * (o.sway == null ? 0.8 : o.sway), y: 330 * D0 / 420, z: -D0 };
  const list = [];
  if (o.cast !== false) {
    list.push({ c: C.pic('bruno', { pose: o.bru || (t % 200 < 16 ? 'flip' : 'idle') }, 0.75, 44), x: 0, z: 13.9 });
    list.push({ c: C.pic('coco', { pose: t % 160 < 14 ? 'throw' : 'idle' }, 0.75, 50), x: -6.2, y: si === 0 ? 0 : 1.1, z: 11.45 });
  }
  SC.render(D.g, L, cam, list.concat(o.list || []), t, 0);
  return cam;
};
// a big picture of a character standing at (x, feet y) on the screen
const pic = (name, o, s, x, y) => { const c = C.pic(name, o, s); D.g.drawImage(c, Math.round(x - c.ax), Math.round(y - c.ay)); return c; };
G.picAt = pic;
// a little drawn stack of pancakes for the screens (n layers, rx dots)
function stack(x, y, n, rx, kinds) {
  for (let i = 0; i < n; i++) { const c = A.layer(kinds ? kinds[i % kinds.length] : 'plain', rx, 0.32, rx * 0.22, i); D.g.drawImage(c, Math.round(x - c.ax + Math.sin(i * 1.3) * rx * 0.05), Math.round(y - c.ay - i * rx * 0.22)); }
}
G.stackPic = stack;

/* =====================================================================================================
   the story (before stage 1) and the ending (after stage 5): the places, the cast big in front, a typewriter
   ===================================================================================================== */
const STORY = [
  { si: 0, key: 'ptS1', cast: [['pomFront', { pose: 'wave' }, 1.25, 150, 428], ['bruno', { pose: 'flip' }, 1.05, 470, 428], ['coco', { pose: 'throw' }, 1.2, 330, 360]] },
  { si: 0, key: 'ptS2', who: 'ptNBaron', cast: [['baron', { pose: 'laugh' }, 1.25, 470, 428], ['pomFront', { pose: 'oops' }, 1.2, 150, 428]], tint: PP.pu0 },
  { si: 4, key: 'ptS3', who: 'ptNKing', cast: [['king', { pose: 'cheer' }, 1.3, 460, 428], ['pomFront', { pose: 'plate' }, 1.2, 150, 428]] },
  { si: 0, key: 'ptS4', who: 'ptNPom', cast: [['pomFront', { pose: 'cheer' }, 1.35, 320, 428]], stack: 1 },
];
const ENDING = [
  { si: 4, key: 'ptE1', cast: [['king', { pose: 'eat' }, 1.3, 320, 428]], tower: 1 },
  { si: 4, key: 'ptE2', who: 'ptNBaron', cast: [['baron', { pose: 'sneer' }, 1.2, 320, 428]], syrup: 1 },
  { si: 4, key: 'ptE3', who: 'ptNKing', cast: [['king', { pose: 'cheer' }, 1.3, 460, 428], ['pomFront', { pose: 'plate' }, 1.2, 150, 428]], warrant: 1 },
  { si: 0, key: 'ptE4', who: 'ptNPom', cast: [['pomFront', { pose: 'cheer' }, 1.25, 320, 428], ['bruno', { pose: 'cheer' }, 1.0, 120, 428], ['coco', { pose: 'throw' }, 1.2, 520, 428]] },
  { fin: 1 },
];
const speed = gm => gm.lang === 'ja' || gm.lang === 'zh' || gm.lang === 'zh-TW' || gm.lang === 'ko' ? 0.45 : 1.15;
G.sceneFull = function (sc) { if (sc.fin) return 120; const P = this.para(this.tr(sc.key), 560); return 26 + Math.ceil(plen(P) / speed(this)); };
G.storyLen = () => 1e9;
G.endLen = () => 1e9;
G.stepScenes = function (list, done, skip) {
  const S = this.S; S.sc = S.sc || 0; S.st = (S.st || 0) + 1;
  if (S.fo) { if (++S.fo > 14) { S.fo = 0; S.sc++; S.st = 0; Chip.sfx('page'); if (S.sc >= list.length) return done(); } return; }
  const sc = list[S.sc], full = this.sceneFull(sc);
  if (skip && IN.p('st') && S.t > 20) return done();
  if (sc.fin) { if ((S.st > 240 && (IN.p('a') || IN.p('st'))) || S.st > 1200) return done(); return; }
  if (S.st < full && S.st > 26 && (S.st & 3) === 0) Chip.sfx('type');
  if ((IN.p('a') || IN.p('st')) && S.st > 12) { if (S.st < full) S.st = full; else S.fo = 1; }
  else if (S.st > full + 200) S.fo = 1;
};
G.stepStory = function () { this.stepScenes(STORY, () => { this.startStage(false); if (this.onStart) this.onStart(); }, true); };
G.stepEnding = function () { this.stepScenes(ENDING, () => { this.S.cleared = 1; this.afterGame(); }, false); };
G.drawStory = function () { this.drawScenes(STORY); };
G.drawEnding = function () { this.drawScenes(ENDING); };
G.drawScenes = function (list) {
  const S = this.S, sc = list[Math.min(S.sc || 0, list.length - 1)], t = S.st || 0, g = D.g;
  if (sc.fin) return this.drawFin(t);
  this.backdrop(sc.si, t + 100, { cast: sc.si === 0 && !sc.cast.some(c => c[0] === 'bruno'), sway: 0.4 });
  dimAll(sc.tint ? 7 : 4, sc.tint || PP.ink);
  // a sunburst behind the cast
  if (sc.warrant || sc.stack || sc.tower) { g.save(); g.globalAlpha = 0.25; g.fillStyle = PP.gd3; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + t * 0.004; g.beginPath(); g.moveTo(320, 200); g.arc(320, 200, 420, a, a + 0.14); g.closePath(); g.fill(); } g.restore(); }
  sc.cast.forEach(([nm, o, s, x, y], i) => {
    const k = outB(k01(t, 2 + i * 8, 22 + i * 8)), bob = Math.round(Math.sin(t * 0.08 + i) * 2);
    const oo = Object.assign({}, o); if (nm === 'pomFront') oo.blink = t % 150 < 6;
    if (nm === 'baron') oo.ph = ((t >> 3) & 3) / 4;
    pic(nm, oo, s, x, y + Math.round((1 - k) * 260) + bob);
  });
  if (sc.stack) stack(320, 150 + Math.round(Math.sin(t * 0.05) * 3), 9, 46, ['plain', 'plain', 'choco', 'plain', 'berry', 'plain', 'matcha', 'plain', 'cream']);
  if (sc.tower) { const n = Math.max(0, 16 - Math.floor(t / 14)); stack(190, 338, n, 40, ['plain', 'choco', 'plain', 'golden', 'plain', 'blue', 'plain', 'matcha']); }
  if (sc.syrup) { for (let i = 0; i < 14; i++) { const x = 230 + i * 14, len = Math.min(220, t * (1.2 + (i % 4) * 0.3)); D.rect(x, 120, 8, len, PP.sy2); D.rect(x + 2, 120, 2, len, PP.sy4); K().disc(x + 4, 120 + len, 6, PP.sy2); } }
  if (sc.warrant) {
    const k = outB(k01(t, 30, 54)), x = 320, y = 150 + Math.round((1 - k) * 60);
    D.rect(x - 70, y - 50, 140, 100, PP.ink); D.rect(x - 67, y - 47, 134, 94, PP.wh2); D.rect(x - 60, y - 40, 120, 2, PP.gd2);
    D.text('ROYAL', x, y - 30, PP.br2, { a: 'c', sh: false }); D.text('WARRANT', x, y - 18, PP.br2, { a: 'c', s: 1, sh: false });
    stack(x, y + 22, 3, 18); K().disc(x + 46, y + 30, 12, PP.rd2); K().disc(x + 46, y + 30, 8, PP.rd3);
    sparkles(t, x - 90, y - 70, 180, 140, 6, 3, PP.gd3);
  }
  // the text box
  const P = this.para(this.tr(sc.key), 560), n = Math.max(0, Math.floor((t - 26) * speed(this)));
  const by = 352, bh = 116;
  panel(24, by, 592, bh, { bg: PP.br0, rule: PP.gd2, rule2: PP.br2 });
  if (sc.who) {
    const NP = this.para(this.tr(sc.who), 400), s0 = NP.l[0] || '', w = NP.k === 'ja' ? jcan(s0, PP.gd3).lw : NP.k === 'tf' ? BB.TF.w(s0) : s0.length * 16;
    const right = sc.who !== 'ptNPom', nx = right ? 616 - w - 34 : 40;
    D.rect(nx - 3, by - 20, w + 30, 30, PP.ink); D.rect(nx, by - 17, w + 24, 24, sc.who === 'ptNBaron' ? PP.pu1 : sc.who === 'ptNKing' ? PP.rd1 : PP.pk1); D.rect(nx, by - 17, w + 24, 2, PP.gd2);
    this.line(NP, s0, nx + 12, by - 14, PP.gd3);
  }
  let left = n, y = by + 18 + Math.max(0, (3 - P.l.length) * LH / 2);
  for (const s of P.l) { this.line(P, s, 48, y, PP.wh2, { n: left }); left -= [...s].length; y += LH; if (left <= 0 && n < plen(P)) break; }
  if (n >= plen(P) && blink(t, 4)) { const x = 592, yy = by + bh - 22 + ((t >> 3) & 1); stack(x, yy + 8, 2, 9); }
  if (t < 14) dimAll(16 - t * 16 / 14);
  if (S.fo) dimAll(S.fo * 16 / 14);
};
// THE END: the café packed, the score
G.drawFin = function (t) {
  const S = this.S;
  this.backdrop(0, t + 300, { bru: 'cheer' });
  dimAll(6);
  const k = outB(k01(t, 10, 40));
  big('THE END', 320, 56 - Math.round((1 - k) * 60), BIG('gold', 7, { a: 'c', ital: 4 }));
  stack(320, 250, 12, 40, ['plain', 'choco', 'plain', 'berry', 'plain', 'golden', 'plain', 'matcha', 'plain', 'blue', 'plain', 'cream']);
  sparkles(t, 240, 110, 160, 160, 6, 9, PP.gd3);
  if (t > 50) {
    D.text('FINAL SCORE', 320, 300, PP.gd3, { a: 'c', s: 2, sh: PP.ink });
    big(String(S.score || 0).padStart(8, '0'), 320, 324, BIG('cream', 3, { a: 'c' }));
    D.text('CONTINUES ' + (S.conts || 0) + '   MODE ' + String(S.gm || 'normal').toUpperCase(), 320, 362, PP.wh1, { a: 'c', sh: PP.ink });
  }
  if (t > 90) {
    D.text('THANK YOU FOR EATING AT CAFE FLUFFY!', 320, 392, PP.pk3, { a: 'c', s: 1, sh: PP.ink });
    D.text('POM - BRUNO - COCO', 320, 410, PP.wh2, { a: 'c', sh: PP.ink });
    D.text('© 2026 CALMDUST', 320, 444, PP.wh2, { a: 'c', sh: PP.ink });
  }
  if (t < 14) dimAll(16 - t * 16 / 14);
  if (S.fo) dimAll(S.fo * 16 / 14);
};

/* =====================================================================================================
   the place's chalkboard: it swings down with the place, the time, the orders of the day
   ===================================================================================================== */
const BCV = {};
function boardCv(si, st, tut) {
  const key = tut ? 'T' : si; if (BCV[key]) return BCV[key];
  const w = 340, h = 230, c = BB.cv(w, h), g = c.getContext('2d');
  H.rect(g, 0, 0, w, h, 'br1'); H.rect(g, 4, 4, w - 8, h - 8, 'br2'); H.rect(g, 12, 12, w - 24, h - 24, 'gr0');
  const o = D.use(g);
  try {
    K().dith(12, 12, w - 24, h - 24, PP.gy0, 4);
    D.text(tut ? 'TRAINING' : 'STAGE ' + (si + 1), w / 2, 24, PP.wh1, { a: 'c', s: 2, sh: false });
    big(st.name, w / 2, 50, { s: st.name.length > 13 ? 2 : 3, fill: [PP.white, PP.wh2], a: 'c', ital: 2 });
    D.text(tut ? 'AFTER CLOSING' : st.sub, w / 2, 86, PP.pk3, { a: 'c', sh: false });
    D.rect(30, 102, w - 60, 1, PP.wh0);
    D.text('TODAY\'S ORDERS', 30, 114, PP.yl2, { sh: false });
    st.orders.forEach((n, i) => {
      const x = 40 + i * 70, y = 190, grand = st.boss && i === st.orders.length - 1;
      for (let k = 0; k < Math.min(6, Math.ceil(n / 2)); k++) { H.ell(g, x + 14, y - 8 - k * 7, 14, 4, k & 1 ? 'wh1' : 'wh2'); }
      D.text(String(n), x + 34, y - 30, grand ? PP.rd3 : PP.wh2, { s: 2, sh: false });
      if (grand) D.text('GRAND', x + 14, y + 4, PP.rd3, { a: 'c', sh: false });
    });
    D.text(st.clock, w - 30, 114, PP.wh1, { a: 'r', sh: false });
  } finally { D.use(o); }
  // chalk dust: a few dots rubbed out
  return BCV[key] = A.toCanvas(A.finish(c, PAL, PP.ink, 1), w, h);
}
G.introSfx = function (t) { if (t === 4) Chip.sfx('swing'); if (t === 40) Chip.sfx('chalk'); if (t === 160) Chip.sfx('swing'); };
G.drawIntro = function () {
  const S = this.S, t = S.t, g = D.g, si = S.si || 0, st = this.st();
  K().dim(SW, SH, PP.ink, 6 * (1 - k01(t, 160, 196)));
  const drop = outB(k01(t, 0, 26)), up = k01(t, 160, 190) ** 2, y = -240 + drop * 300 - up * 320;
  const sw = Math.sin(t * 0.12) * Math.max(0, 1 - t / 60) * 0.08;
  const bc = boardCv(si, st, S.tut);
  // the two chains
  D.rect(220, 0, 3, Math.max(0, y + 4), PP.gy2); D.rect(417, 0, 3, Math.max(0, y + 4), PP.gy2);
  g.save(); g.translate(320, y); g.rotate(sw); g.drawImage(bc, -bc.width / 2, 0); g.restore();
  // Pom skating in below it
  if (t < 190) { const k = outQ(k01(t, 20, 60)); pic('pomFront', { pose: t > 60 ? 'wave' : 'plate', blink: t % 120 < 6 }, 0.9, 640 - k * 180 + up * 300, 470); }
};

/* =====================================================================================================
   the receipt: what was caught, served and dropped, the bonuses, PAID stamped on it
   ===================================================================================================== */
const RROWS = T => [
  ['CAUGHT', 'x ' + T.catch, PP.br3], ['PERFECT', 'x ' + T.perf, PP.gd1], ['DROPPED', 'x ' + T.drop, T.drop ? PP.rd2 : PP.br3],
  ['TALLEST', T.maxH + ' HIGH', PP.br3], ['SERVED', 'x ' + T.served, PP.br3], ['TIPS', String(T.tips), PP.br3],
  ['NO MISS', T.nomiss ? '+10000' : '----', T.nomiss ? PP.rd2 : PP.gy2], ['PERFECT ' + Math.round(T.perfRate * 100) + '%', '+' + Math.round(T.perfRate * 10) * 1000, PP.rd2],
  ['SKY HIGH 10+', T.maxH >= 10 ? '+3000' : '----', T.maxH >= 10 ? PP.rd2 : PP.gy2],
];
G.clearSfx = function (t) { if (t >= 50 && t < 50 + 9 * 16 && (t - 50) % 16 === 0) Chip.sfx('tick'); if (t === 230) Chip.sfx('register'); if (t === 250) Chip.sfx('stamp'); };
G.drawClear = function () {
  const S = this.S, T = S.tally, t = S.t, g = D.g; if (!T) return;
  K().dim(SW, SH, PP.ink, 6 * k01(t, 0, 20));
  const kb = outB(k01(t, 6, 30));
  big(S.tut ? 'TRAINING' : 'STAGE ' + ((S.si || 0) + 1), 320, 18 - Math.round((1 - kb) * 80), BIG('pink', 3, { a: 'c' }));
  big('CLEAR!', 320, 46 - Math.round((1 - kb) * 80), BIG('gold', 6, { a: 'c', ital: 3, fx: i => ({ dy: Math.round(Math.sin(t * 0.15 + i * 0.6) * 2) }) }));
  // the receipt, printed up out of the register
  const kp = k01(t, 24, 60), x = 180, w = 280, h = 330, y = 110, shown = Math.round(h * kp);
  g.save(); g.beginPath(); g.rect(x - 4, y - 4, w + 8, shown + 8); g.clip();
  D.rect(x - 2, y - 2, w + 4, h + 4, PP.ink); D.rect(x, y, w, h, PP.white);
  for (let i = 0; i < w; i += 10) { D.rect(x + i, y + h - 4, 5, 4, PP.ink); }
  D.text('CAFE FLUFFY', x + w / 2, y + 10, PP.br2, { a: 'c', s: 2, sh: false });
  D.text(this.st().name + '  ' + this.st().clock, x + w / 2, y + 30, PP.gy2, { a: 'c', sh: false });
  D.rect(x + 12, y + 42, w - 24, 1, PP.gy3);
  RROWS(T).forEach((r, i) => {
    const rt = 50 + i * 16; if (t < rt) return;
    const yy = y + 50 + i * 22;
    D.text(r[0], x + 16, yy + 4, PP.br1, { sh: false }); D.text(r[1], x + w - 16, yy, r[2], { a: 'r', s: 2, sh: false });
    if (i === 5) D.rect(x + 12, yy + 18, w - 24, 1, PP.gy3);
  });
  if (t >= 50 + 9 * 16) {
    const yy = y + h - 58; D.rect(x + 12, yy - 6, w - 24, 2, PP.br1);
    D.text('BONUS', x + 16, yy + 4, PP.br1, { s: 2, sh: false }); D.text(String(Math.round(T.bonus * k01(t, 200, 228))), x + w - 16, yy, PP.rd2, { a: 'r', s: 2, sh: false });
    D.text('THANK YOU!', x + w / 2, yy + 26, PP.gy2, { a: 'c', sh: false });
  }
  g.restore();
  if (t >= 250) {
    const k = k01(t, 250, 258), s = 1.9 - outB(k) * 0.9;
    g.save(); g.translate(x + w - 80, y + 120); g.rotate(-0.22); g.scale(s, s); g.globalAlpha = Math.min(1, k * 2);
    g.strokeStyle = PP.rd2; g.lineWidth = 4; g.strokeRect(-62, -24, 124, 48); g.lineWidth = 2; g.strokeRect(-56, -18, 112, 36);
    const o = D.use(g); try { D.text('PAID', 0, -10, PP.rd2, { a: 'c', s: 3, sh: false }); } finally { D.use(o); }
    g.restore();
  }
  const nx = !S.tut && SC.STAGES[(S.si || 0) + 1];
  if (t > 120 && nx) D.text('NEXT: ' + nx.name, 320, 446, PP.wh1, { a: 'c', sh: PP.ink });
  if (t > 180 && blink(t)) D.text('PUSH A', 320, 462, PP.gd3, { a: 'c', sh: PP.ink });
};

/* =====================================================================================================
   CONTINUE?: the kitchen timer runs down from 9, Pom in tears, Bruno holding out a fresh plate
   ===================================================================================================== */
G.contSfx = function (t) { if (t === 1) Chip.sfx('bell'); };
G.drawContinue = function () {
  const S = this.S, t = S.t, g = D.g, n = Math.max(0, 9 - Math.floor(t / 60)), f = (t % 60) / 60;
  this.backdrop(S.si || 0, t, { sway: 0.2 });
  dimAll(8);
  // the egg timer
  const cx = 320, cy = 190, r = 80, sh = n <= 3 && f < 0.15 ? Math.round(Math.sin(t * 2) * 3) : 0;
  K().disc(cx + 4 + sh, cy + 6, r + 6, PP.ink); K().disc(cx + sh, cy, r + 6, PP.ink); K().disc(cx + sh, cy, r + 3, PP.rd2); K().disc(cx + sh, cy, r - 4, PP.rd3);
  K().disc(cx + sh, cy - 6, r - 18, PP.wh2); K().disc(cx + sh, cy - 6, r - 24, PP.white);
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 - Math.PI / 2 - (t / 600) * Math.PI * 2; D.rect(cx + sh + Math.cos(a) * (r - 30) - 2, cy - 6 + Math.sin(a) * (r - 30) - 2, 4, 4, k === 0 ? PP.rd2 : PP.gy3); }
  D.rect(cx - 6 + sh, cy - r - 16, 12, 14, PP.ink); D.rect(cx - 4 + sh, cy - r - 14, 8, 12, PP.mt3);
  big(String(n), cx + sh, cy - 34, BIG(n <= 3 ? 'red' : 'pink', 6, { a: 'c' }));
  big('CONTINUE?', 320, 20, BIG('gold', 4, { a: 'c', ital: 3 }));
  pic('pomFront', { pose: 'cry' }, 1.0, 110, 470 + Math.round(Math.sin(t * 0.1) * 2));
  pic('bruno', { pose: n <= 3 ? 'oops' : 'idle' }, 0.8, 540, 470);
  ['YES', 'NO'].forEach((o, i) => {
    const on = S.cs === i, x = 210 + i * 130, y = 320;
    panel(x, y, 100, 46, { bg: on ? PP.pk2 : PP.br0, rule: on ? PP.gd3 : PP.br2 });
    big(o, x + 50, y + 15, { s: 2, fill: on ? FILL.gold : [PP.gy3], a: 'c', sh: PP.ink, sd: 1 });
    if (on) stack(x - 18 + ((t >> 3) & 1) * 3, y + 34, 3, 10);
  });
  D.text(BB.coinTxt(), 20, 456, PP.wh1, { sh: PP.ink });
  if (BB.contN(S) >= 0 && !(window.BBSvc && BBSvc.ovOn && BBSvc.ovOn())) D.text('LEFT ' + Math.max(0, BB.contN(S)), 20, 440, PP.wh1, { sh: PP.ink });
  if (t < 12) dimAll(16 - t * 16 / 12);
};

/* =====================================================================================================
   GAME OVER: the CLOSED sign turns on the door, the fallen tower on the floor
   ===================================================================================================== */
G.drawOver = function () {
  const S = this.S, t = S.t, g = D.g;
  this.backdrop(S.si || 0, t, { sway: 0.1, bru: 'oops' });
  dimAll(9);
  big('GAME OVER', 320, 30, BIG('red', 6, { a: 'c', ital: 4, fx: i => ({ dy: Math.round((1 - outB(k01(t, i * 4, 20 + i * 4))) * -100) }) }));
  // the sign on its string, swinging round to CLOSED
  const k = outB(k01(t, 10, 34)), y = 130 + Math.round((1 - k) * -260), sw = Math.cos(Math.min(1, t / 70) * Math.PI) * -1;
  D.rect(260, y - 40, 2, 40, PP.br3); D.rect(378, y - 40, 2, 40, PP.br3); D.rect(260, y - 42, 120, 2, PP.br3); K().disc(320, y - 52, 6, PP.gd2);
  const w = Math.max(4, Math.round(200 * Math.abs(sw))), closed = sw > 0;
  D.rect(320 - w / 2 - 3, y - 3, w + 6, 96, PP.ink); D.rect(320 - w / 2, y, w, 90, closed ? PP.rd2 : PP.mn2);
  if (w > 120) { D.rect(320 - w / 2 + 6, y + 6, w - 12, 78, closed ? PP.rd3 : PP.mn3); big(closed ? 'CLOSED' : 'OPEN', 320, y + 30, { s: 3, fill: [PP.white, PP.wh2], a: 'c', sh: PP.ink, sd: 1 }); }
  // the score
  if (t > 60) { D.text('SCORE', 320, 260, PP.pk3, { a: 'c', s: 2, sh: PP.ink }); big(String(S.score || 0).padStart(8, '0'), 320, 282, BIG('cream', 3, { a: 'c' })); D.text('STAGE ' + ((S.si || 0) + 1) + ' - ' + (SC.STAGES[S.si || 0].name), 320, 318, PP.wh1, { a: 'c', sh: PP.ink }); }
  pic('pomFront', { pose: 'cry' }, 0.95, 140, 470 + Math.round((1 - outQ(k01(t, 60, 80))) * 200));
  for (let i = 0; i < 6; i++) { const c = A.splat(['plain', 'choco', 'plain', 'berry', 'plain', 'matcha'][i]); g.drawImage(c, 380 + i * 36 - (i & 1) * 20, 420 + (i & 1) * 18); }
};

/* =====================================================================================================
   the name entry: on the order pad
   ===================================================================================================== */
G.drawEntry = function () {
  const S = this.S, t = S.t;
  this.backdrop(S.cleared ? 0 : S.si || 0, t, { sway: 0.3 });
  dimAll(6);
  big('NEW RECORD!', 320, 18, BIG('gold', 5, { a: 'c', ital: 3, fx: i => ({ dy: Math.round(Math.sin(t * 0.12 + i * 0.5) * 3) }) }));
  D.text('WRITE YOUR NAME ON THE ORDER', 320, 70, PP.wh2, { a: 'c', s: 2, sh: PP.ink });
  const x = 140, y = 100, w = 360, h = 250;
  D.rect(x - 3, y - 3, w + 6, h + 6, PP.ink); D.rect(x, y, w, h, PP.wh2); D.rect(x, y, w, 24, PP.rd2);
  for (let i = 0; i < w; i += 16) K().disc(x + 8 + i, y + 6, 3, PP.ink);
  for (let yy = y + 50; yy < y + h - 10; yy += 26) D.rect(x + 12, yy, w - 24, 1, PP.sb3);
  D.text('CAFE FLUFFY  ORDER PAD', x + 16, y + 34, PP.br2, { sh: false });
  D.text('NAME', x + 16, y + 84, PP.br1, { s: 2, sh: false });
  for (let i = 0; i < 3; i++) {
    const lx = x + 120 + i * 64, ly = y + 60, on = i === S.ni;
    D.rect(lx - 4, ly + 54, 52, 3, on ? PP.rd2 : PP.br2);
    big(S.name[i] || 'A', lx + 22, ly, { s: 6, fill: on ? FILL.pink : [PP.br1], a: 'c', sh: PP.wh0, sd: 2 });
    if (on && blink(t, 3)) { D.text('↑', lx + 22, ly - 18, PP.rd2, { a: 'c', sh: false }); D.text('↓', lx + 22, ly + 60, PP.rd2, { a: 'c', sh: false }); }
  }
  D.text('SCORE', x + 16, y + 166, PP.br1, { sh: false }); big(String(S.score).padStart(8, '0'), x + 16, y + 182, { s: 3, fill: [PP.rd2, PP.rd2, PP.rd1], a: 'l' });
  D.text('STAGE ' + ((S.si || 0) + 1) + (S.cleared ? '  ALL CLEAR' : ''), x + w - 16, y + 196, PP.pk1, { a: 'r', sh: false });
  D.text('↑↓ LETTER   A NEXT   B BACK   START OK', 320, 372, PP.wh1, { a: 'c', sh: PP.ink });
  const left = Math.max(0, Math.ceil((3600 - t) / 60)); D.text('TIME ' + left, 620, 456, left < 10 ? PP.rd3 : PP.wh1, { a: 'r', sh: PP.ink });
  pic('coco', { pose: t % 90 < 12 ? 'throw' : 'idle' }, 1.1, 70, 470);
};

/* =====================================================================================================
   the attract loop: the title over the café, the cast, the board
   ===================================================================================================== */
let LOGO = null;
function logoCv() {
  if (LOGO) return LOGO;
  const w = 600, h = 210, c = BB.cv(w, h), g = c.getContext('2d'), o = D.use(g);
  try {
    // a short stack under the words, dripping syrup
    for (let i = 0; i < 4; i++) { const L = A.layer(['plain', 'choco', 'plain', 'golden'][i], 70, 0.3, 14, i); g.drawImage(L, 300 - L.ax, 196 - L.ay - i * 14); }
    big('PANCAKE', 300, 8, { s: 9, fill: [PP.pc5, PP.pc4, PP.pc4, PP.pc3, PP.pc2], ol: PP.ink, ow: 4, ol2: PP.br1, ow2: 3, sh: PP.ink, sd: 4, ital: 10, a: 'c', hi: PP.white });
    big('TOWER', 300, 98, { s: 8, fill: FILL.pink.concat([PP.pk1]), ol: PP.ink, ow: 4, ol2: PP.pu1, ow2: 3, sh: PP.ink, sd: 4, ital: 10, a: 'c', hi: PP.white });
    // syrup over the top of the T
    g.fillStyle = PP.sy2; for (const [x, l] of [[176, 18], [196, 30], [214, 12], [402, 22], [424, 10]]) { g.fillRect(x, 92, 8, l); g.beginPath(); g.arc(x + 4, 92 + l, 5, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = PP.sy4; for (const [x, l] of [[178, 18], [198, 30], [404, 22]]) g.fillRect(x, 94, 2, l - 4);
  } finally { D.use(o); }
  // a butter pat on the top
  const b = A.item('butter', 0); g.drawImage(b, 470, -6, 54, 54);
  const s = A.item('berry', 0); g.drawImage(s, 66, 76, 48, 48);
  return LOGO = c;
}
G.logo = function (x, y) { const c = logoCv(); D.g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); };
G.drawTitle = function () {
  const S = this.S, t = S.t, g = D.g;
  this.backdrop(0, t + (S.tt || 0), { sway: 1.2 });
  K().dith(0, 0, SW, 236, PP.ink, 7); K().dith(0, 236, SW, 16, PP.ink, 3);
  const kl = outB(k01(t, 10, 40)), L = logoCv();
  g.drawImage(L, 20, 6 - Math.round((1 - kl) * 230));
  if (t > 40) {
    if (this.lang === 'ja' && window.PancakeJP) { const j = jcan(this.tr('ptTitle'), PP.wh2); g.imageSmoothingEnabled = false; g.drawImage(j, 320 - j.lw, 204, (j.lw + 2) * 2, 36); }
    else D.text('STACK IT HIGH!', 320, 214, PP.wh2, { a: 'c', s: 2, sh: PP.ink });
  }
  sparkles(t, 40, 10, 560, 200, 5, 4, PP.gd3);
  // Pom skating to and fro along the bottom with a stack (drawn smaller, under the words)
  const px = 320 + Math.sin(t * 0.018) * 200, lean = Math.cos(t * 0.018), SC2 = 0.74, by = 464;
  g.save(); g.translate(Math.round(px), by); g.scale(SC2, SC2);
  const c = A.pom({ lean: -lean * 0.6, leg: (t >> 3) & 3, ph: (t * 0.03) % 1 });
  g.drawImage(c, -A.PX, -A.PY);
  const [hx, hy] = A.handAt(Math.round(-lean * 0.6 * 4) / 4);
  { const pl = A.plate(46, 0.34); g.drawImage(pl, Math.round(-A.PX + hx - pl.ax), Math.round(-A.PY + hy - pl.ay)); }
  for (let i = 0; i < 5; i++) { const L2 = A.layer(['plain', 'choco', 'plain', 'berry', 'cream'][i], 40, 0.34, 9, i); g.drawImage(L2, Math.round(-A.PX + hx - L2.ax + Math.sin(t * 0.05 + i * 0.4) * i * 0.6), Math.round(-A.PY + hy - L2.ay - i * 9 - 4)); }
  g.restore();
  D.text('HI-SCORE', 320, 242, PP.pk3, { a: 'c', sh: PP.ink }); D.text(String(this.hiScore()).padStart(8, '0'), 320, 254, PP.white, { a: 'c', s: 2, sh: PP.ink });
  if (t > 60 && blink(t)) big(BB.startTxt(), 320, 278, BIG('cream', 3, { a: 'c' }));
  D.text('© 2026 CALMDUST', 320, 462, PP.wh2, { a: 'c', sh: PP.ink });
  D.text(BB.coinTxt(), 628, 462, PP.wh1, { a: 'r', sh: PP.ink });
};
G.drawDemoBadge = function () {
  const look = BB.demo && BB.demo.looks && (BB.demo.looks.pancake || BB.demo.looks._);
  if (look) BB.lowUI(D.g, 2, (w, h) => look(w, h, this.S.t), true);
};
// the cast: the café's crew and its trouble, then what flies through the air
G.drawCast = function () {
  const S = this.S, t = S.t, page = t < 450 ? 0 : 1, pt = t % 450;
  this.backdrop(0, t, { cast: false, sway: 0.3 }); dimAll(7);
  if (page === 0) {
    big('CAFE FLUFFY', 320, 14, BIG('pink', 4, { a: 'c', ital: 3 }));
    const crew = [
      ['POM', 'ROLLER WAITRESS', 'pomFront', { pose: pt % 200 < 100 ? 'plate' : 'wave', blink: pt % 120 < 6 }, 0.85, 80],
      ['BRUNO', 'THE CHEF', 'bruno', { pose: pt % 80 < 16 ? 'flip' : 'idle' }, 0.72, 205],
      ['COCO', 'TOPPINGS', 'coco', { pose: pt % 70 < 14 ? 'throw' : 'idle' }, 1.2, 320],
      ['BARON SCORCH', 'THE RIVAL', 'baron', { pose: pt % 120 < 40 ? 'laugh' : 'sneer', ph: ((pt >> 3) & 3) / 4 }, 0.72, 440],
      ['KING MAPLE', 'VERY HUNGRY', 'king', { pose: pt % 160 < 60 ? 'cheer' : 'sit' }, 0.68, 565],
    ];
    crew.forEach(([nm, role, name, o, s, x], i) => {
      const k = outB(k01(pt, 10 + i * 16, 34 + i * 16)); if (k <= 0) return;
      pic(name, o, s, x, 330 + Math.round((1 - k) * 300));
      if (k > 0.95) { D.text(nm, x, 344 + (i & 1) * 34, PP.gd3, { a: 'c', s: nm.length > 8 ? 1 : 2, sh: PP.ink }); D.text(role, x, 362 + (i & 1) * 34, PP.wh1, { a: 'c', sh: PP.ink }); }
    });
  } else {
    big('ON THE MENU', 320, 14, BIG('gold', 4, { a: 'c', ital: 3 }));
    const items = [['PANCAKE', 'CATCH AND STACK', 'plain'], ['GOLDEN', '+5000  PATIENCE FULL', 'golden'], ['BERRY', 'TOPPING +300', 'berry'], ['BANANA', 'SLIPPERY!', 'banana'],
      ['CREAM', 'STICKY: NEXT IS PERFECT', 'cream'], ['BUTTER', 'SYRUP +1/3', 'butter'], ['SYRUP', 'BOTTLE FULL', 'syrup'], ['BURNT', 'AVOID! TOP COMES OFF', 'burnt'], ['JUNK', 'THE BARON THROWS IT', 'boot']];
    items.forEach(([nm, note, k], i) => {
      const kk = outB(k01(pt, 6 + i * 10, 24 + i * 10)); if (kk <= 0) return;
      const col = i % 2, row = i >> 1, x = 40 + col * 300 + (i === 8 ? 150 : 0), y = 72 + row * 74;
      K().disc(x + 32, y + 30, 31 * kk, PP.ink); K().disc(x + 32, y + 30, 29 * kk, i >= 7 ? PP.rd1 : PP.br0); K().disc(x + 32, y + 28, 25 * kk, i >= 7 ? PP.rd2 : PP.br1);
      const c = A.item(k, (pt >> 3) & 7), s = 0.75 * kk;
      D.g.drawImage(c, Math.round(x + 32 - c.width * s / 2), Math.round(y + 30 - c.height * s / 2), Math.round(c.width * s), Math.round(c.height * s));
      if (kk > 0.95) { D.text(nm, x + 72, y + 14, i >= 7 ? PP.rd3 : PP.gd3, { s: 2, sh: PP.ink }); D.text(note, x + 72, y + 36, PP.wh1, { sh: PP.ink }); }
    });
  }
  if (blink(t)) D.text(BB.startTxt(), 320, 456, PP.gd3, { a: 'c', s: 2, sh: PP.ink });
};
// the board: the café's wall of fame
G.drawScores = function () {
  const S = this.S, t = S.t, gm = S.board || 'normal', sc = this.scores(gm);
  this.backdrop(0, t, { sway: 0.3 }); dimAll(6);
  const x = 90, y = 34, w = 460, h = 406;
  panel(x, y, w, h);
  big('TOP WAITERS', x + w / 2, y + 18, { s: 3, fill: [PP.pk2, PP.pk1], a: 'c', sh: PP.wh0, sd: 1 });
  D.text(gm.toUpperCase() + ' MODE', x + w / 2, y + 50, PP.rd2, { a: 'c', s: 1, sh: false });
  sc.forEach((r, i) => {
    const k = outQ(k01(t, 8 + i * 5, 20 + i * 5)); if (k <= 0) return;
    const yy = y + 72 + i * 32, hl = S.hl && S.hl === r.n + r.s, c = hl ? (blink(t, 3) ? PP.rd3 : PP.br1) : i < 3 ? PP.pk1 : PP.br1;
    D.g.globalAlpha = k;
    D.text((i + 1) + (i === 0 ? 'ST' : i === 1 ? 'ND' : i === 2 ? 'RD' : 'TH'), x + 34, yy, c, { s: 2, sh: false });
    D.text(r.n, x + 124, yy, c, { s: 2, sh: false }); D.text(String(r.s).padStart(8, ' '), x + 334, yy, c, { s: 2, a: 'r', sh: false });
    if (r.d) D.text('ST' + r.d, x + w - 30, yy + 4, PP.gy2, { a: 'r', sh: false });
    if (i < 3) stack(x + 18, yy + 12, 3 - i, 8, ['golden', 'plain', 'plain']);
    D.g.globalAlpha = 1;
  });
  if (blink(t)) D.text(BB.startTxt(), 320, 456, PP.gd3, { a: 'c', s: 2, sh: PP.ink });
};
})();
