/* BROOM EXPRESS — every screen around the flight (claude/bitbox-broom-spec.md §6): the title, the cast and the board (the
   attract loop with the demo flight between), the story before the first district, the district's letter card, the
   delivery ledger after it, TIME UP, CONTINUE? at the office clock, the LATE! stamp of the game over, the ending at dawn
   and the name entry on an envelope. All drawn on the 640×480 board itself, in the game's palette; the words on these
   screens are arcade English in every language, the story and the lessons are in the player's language (i18n.js).
   The pictures are baked once (faces.js, the letter cards and lines of text here): a frame is a few drawImage calls. */
(function () {
'use strict';
const G = window.BroomGame, { D, IN } = BB, A = window.BroomArt, F = window.BroomFaces, R = window.BroomRender, W = window.BroomWorld, { BP, H } = A;
const K = () => window.BBCard;
const SW = 640, SH = 480;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const k01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const outB = x => { const c = 1.70158; x -= 1; return 1 + x * x * ((c + 1) * x + c); };
const outQ = x => 1 - (1 - x) * (1 - x);
const inQ = x => x * x;
// the palette's colours as BBCard fills (it looks colours up by key: the hex is its own key)
for (const h of Object.values(BP)) if (!BB.RGB[h]) BB.RGB[h] = A.hex(h);
const big = (s, x, y, o) => K().big(s, x, y, o);
const FILL = {
  gold: [BP.gd3, BP.gd3, BP.gd2, BP.gd2, BP.gd1], cream: [BP.white, BP.cream, BP.cream, BP.cream2],
  mg: [BP.mg3, BP.mg2, BP.mg2, BP.mg1], pink: [BP.white, BP.pk2, BP.pk2, BP.pk1], red: [BP.red2, BP.red2, BP.red], violet: [BP.hat3, BP.hat3, BP.hat2],
};
const BIG = (fill, s, o) => Object.assign({ s, fill: FILL[fill] || fill, ol: BP.ink, ow: Math.max(1, s >> 1), sh: BP.ink, sd: Math.max(1, s >> 1) }, o || {});
const tw = (s, sc) => String(s).length * 8 * (sc || 1);
const blink = (t, p) => ((t >> (p || 4)) & 1) === 0;

/* ---------------- words in the player's language ---------------- */
G.tr = function (k) { const L = this.i18n || {}; return ((L[this.lang] || {})[k]) || ((L.en || {})[k]) || k; };
const NOHEAD = '、。，．,.！？!?：:；;）)」』】〉》”’ーっゃゅょァィゥェォッャュョぁぃぅぇぉ…・';
// a Japanese line in the game's 16-dot glyphs (jpfont.js), baked once per line and colour, with a 1-dot shadow
const JLC = new Map();
function jcan(str, col) {
  const key = str + '\u0001' + col; let c = JLC.get(key); if (c) return c;
  if (JLC.size > 64) JLC.clear();
  const gl = window.BroomJP && BroomJP.g; let w = 0; for (const ch of str) w += ch.charCodeAt(0) < 128 ? 8 : 16;
  c = BB.cv(w + 2, 18); const g = c.getContext('2d'); let x = 0;
  for (const ch of str) {
    const half = ch.charCodeAt(0) < 128, hx = gl && gl[ch];
    if (hx) for (const [cc, dx] of [[BP.ink, 1], [col, 0]]) {
      g.fillStyle = cc;
      for (let r = 0; r < 16; r++) { const b = parseInt(hx.substr(r * 4, 4), 16); if (b) for (let q = 0; q < 16; q++) if (b & (0x8000 >> q)) g.fillRect(x + q + dx, r + dx, 1, 1); }
    }
    x += half ? 8 : 16;
  }
  c.lw = w; JLC.set(key, c); return c;
}
// a paragraph set into lines for a box maxW dots wide: { k: 'ja' | 'tf' | 'g7', l: [lines] } (kept per text and width)
const PC = new Map();
G.para = function (str, maxW) {
  const key = this.lang + '\u0001' + maxW + '\u0001' + str; let r = PC.get(key); if (r) return r;
  if (PC.size > 48) PC.clear();
  if (this.lang === 'ja' && window.BroomJP) {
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
// one line: x is the left (a: 'c' centres it); n: letters shown (a typewriter), or all
G.line = function (P, s, x, y, col, o) {
  o = o || {}; const g = D.g;
  let w = P.k === 'ja' ? jcan(s, col).lw : P.k === 'tf' ? BB.TF.w(s) : s.length * 16;
  const x0 = Math.round(o.a === 'c' ? x - w / 2 : x);
  let clip = null;
  if (o.n != null && o.n < [...s].length) {
    const n = Math.max(0, o.n);
    if (P.k === 'ja') { let cw = 0, i = 0; for (const ch of s) { if (i++ >= n) break; cw += ch.charCodeAt(0) < 128 ? 8 : 16; } clip = cw; }
    else clip = Math.round(w * n / [...s].length);
    if (this.lang === 'ar') clip = null;   // (right to left: shown whole)
  }
  if (clip != null) { if (clip <= 0) return; g.save(); g.beginPath(); g.rect(x0 - 2, y - 4, clip + 2, 26); g.clip(); }
  if (P.k === 'ja') g.drawImage(jcan(s, col), x0, y);
  else if (P.k === 'tf') BB.TF.text(s, x0, y, col, {});
  else D.text(s.toUpperCase(), x0, y + 1, col, { s: 2, sh: BP.ink });
  if (clip != null) g.restore();
};
const LH = 24;
const plen = P => P.l.reduce((n, s) => n + [...s].length, 0);

/* ---------------- shared pieces ---------------- */
let FX = null;
function fx() {
  if (FX) return FX;
  FX = {};
  // a small envelope (the ledger, the board, the cursors)
  FX.env = (() => { const c = BB.cv(26, 20), g = c.getContext('2d'); H.rect(g, 2, 3, 22, 15, 'cream'); g.beginPath(); g.moveTo(2, 3); g.lineTo(13, 12); g.lineTo(24, 3); g.strokeStyle = BP.cream2; g.lineWidth = 2; g.stroke(); H.ell(g, 13, 12, 3, 3, 'red'); return A.toCanvas(A.finish(c, Object.values(BP), BP.ink, 1), 26, 20); })();
  FX.lantern = (() => { const c = BB.cv(14, 20), g = c.getContext('2d'); H.rect(g, 5, 1, 4, 3, 'wd1'); H.ell(g, 7, 10, 5.5, 7, 'lamp2'); H.ell(g, 6, 9, 3, 4.5, 'lamp'); H.rect(g, 4, 16, 6, 2, 'wd1'); return A.toCanvas(A.finish(c, Object.values(BP), BP.ink, 1), 14, 20); })();
  FX.star = (() => { const c = BB.cv(18, 18), g = c.getContext('2d'); H.star(g, 9, 9.5, 8, 'gd2'); H.star(g, 8.5, 9, 4, 'gd3'); return A.toCanvas(A.finish(c, Object.values(BP), BP.ink, 1), 18, 18); })();
  return FX;
}
// a panel of night-blue glass with a gold double rule and stars at its corners
function panel(x, y, w, h, o) {
  o = o || {}; const g = D.g;
  g.fillStyle = BP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6);
  g.fillStyle = o.bg || BP.sky1; g.fillRect(x, y, w, h);
  K().dith(x, y, w, h, BP.sky0, 6);
  g.fillStyle = BP.gd1; g.fillRect(x, y, w, 2); g.fillRect(x, y + h - 2, w, 2); g.fillRect(x, y, 2, h); g.fillRect(x + w - 2, y, 2, h);
  g.fillStyle = BP.gd2; g.fillRect(x + 5, y + 5, w - 10, 1); g.fillRect(x + 5, y + h - 6, w - 10, 1); g.fillRect(x + 5, y + 5, 1, h - 10); g.fillRect(x + w - 6, y + 5, 1, h - 10);
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) g.drawImage(fx().star, cx - 9, cy - 9);
}
// sparkles from a seed, for a moment each
function sparkles(t, x, y, w, h, n, seed, col) {
  for (let i = 0; i < n; i++) {
    const p = ((t + i * 37 + seed * 11) % 60), cyc = Math.floor((t + i * 37 + seed * 11) / 60), hh = q => ((Math.imul(seed * 977 + i * 131 + cyc * 7919 + q, 2654435761) >>> 8) & 1023) / 1024;
    const sx = x + hh(1) * w, sy = y + hh(2) * h, a = p < 30 ? p / 30 : (60 - p) / 30, s = Math.round(1 + a * 3);
    D.rect(sx - s, sy, s * 2 + 1, 1, col || BP.gd3); D.rect(sx, sy - s, 1, s * 2 + 1, col || BP.gd3); if (s > 2) D.rect(sx - 1, sy - 1, 3, 3, BP.white);
  }
}
const dimAll = (lv, c) => K().dim(SW, SH, c || BP.ink, lv);

/* =====================================================================================================
   the story (before district 1) and the ending (after district 5): painted scenes with a typewriter
   ===================================================================================================== */
const STORY = [
  { bg: 'post', key: 'brS1', anim: 'post' },
  { bg: 'counter', key: 'brS2', who: 'owl', expr: 'talk', anim: 'counter' },
  { bg: 'counter', key: 'brS3', who: 'pechka', expr: 'shout', also: 'owl', anim: 'counter' },
  { bg: 'sky', key: 'brS4', name: 'brNOwl', anim: 'takeoff' },
];
const ENDING = [
  { bg: 'dawn', key: 'brE1', anim: 'dawn' },
  { bg: 'dawn', key: 'brE2', anim: 'lanterns' },
  { bg: 'counter', key: 'brE3', who: 'owl', expr: 'smile', anim: 'counter' },
  { bg: 'counter', key: 'brE4', who: 'pechka', expr: 'badge', also: 'owl', alsoExpr: 'smile', anim: 'badge' },
  { fin: 1 },
];
const speed = gm => gm.lang === 'ja' || gm.lang === 'zh' || gm.lang === 'zh-TW' || gm.lang === 'ko' ? 0.45 : 1.15;
G.sceneFull = function (sc) { if (sc.fin) return 120; const P = this.para(this.tr(sc.key), 560); return 26 + Math.ceil(plen(P) / speed(this)); };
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
G.stepStory = function () {
  this.stepScenes(STORY, () => { const S = this.S; S.mode = 'pre'; this.startStage(false); if (this.onStart) this.onStart(); }, true);
};
G.stepEnding = function () {
  this.stepScenes(ENDING, () => { this.S.cleared = 1; this.afterGame(); }, false);
};
G.drawStory = function () { this.drawScenes(STORY); };
G.drawEnding = function () { this.drawScenes(ENDING); };
G.drawScenes = function (list) {
  const S = this.S, sc = list[Math.min(S.sc || 0, list.length - 1)], t = S.st || 0, g = D.g;
  if (sc.fin) return this.drawFin(t);
  g.drawImage(F.scene(sc.bg), 0, 0);
  this.sceneAnim(sc, t);
  // the faces, sliding up into place behind the text box
  const fpos = (who, side, k) => {
    const c = who === 'owl' ? F.owl(sc.who === 'owl' || side ? (sc.who === 'owl' && sc.expr === 'talk' && t < this.sceneFull(sc) && ((t >> 3) & 1) ? 'talk' : (sc.who === 'owl' ? (sc.expr === 'talk' ? 'calm' : sc.expr) : sc.alsoExpr || 'calm')) : 'calm') : F.pechka(sc.expr);
    const x = who === 'owl' ? 420 : 36, y = 160 + Math.round((1 - outB(k)) * 220);
    g.drawImage(c, x, y);
  };
  if (sc.also) fpos(sc.also, 1, k01(t, 0, 1));
  if (sc.who) fpos(sc.who, 0, k01(t, 2, 22));
  if (sc.who === 'pechka') { const k = outB(k01(t, 14, 34)); g.drawImage(F.susu(t % 160 < 8 ? 'blink' : sc.expr === 'badge' ? 'cheer' : ''), 150, 170 + Math.round((1 - k) * 200)); }
  if (sc.anim === 'badge') {
    const k = outB(k01(t, 30, 54)), b = F.badge();
    g.drawImage(b, 300 - 48, 90 + Math.round((1 - k) * 40) + Math.round(Math.sin(t * 0.06) * 3));
    if (k > 0.9) { const sx = 300 - 48 + ((t * 3) % 220) - 60; g.save(); g.beginPath(); g.rect(300 - 48, 90, 96, 112); g.clip(); g.globalAlpha = 0.6; g.fillStyle = BP.white; g.fillRect(sx, 80, 6, 140); g.fillRect(sx + 10, 80, 2, 140); g.restore(); }
    sparkles(t, 230, 70, 140, 150, 6, 3, BP.gd3);
  }
  // the text box: night glass with a gold rule, a name plate when someone speaks
  const P = this.para(this.tr(sc.key), 560), n = Math.max(0, Math.floor((t - 26) * speed(this)));
  const by = 358, bh = 112;
  panel(24, by, 592, bh);
  const nm = sc.who === 'owl' ? 'brNOwl' : sc.who === 'pechka' ? 'brNPechka' : sc.name;
  if (nm) {
    const NP = this.para(this.tr(nm), 400), s0 = NP.l[0] || '', w = NP.k === 'ja' ? jcan(s0, BP.gd3).lw : NP.k === 'tf' ? BB.TF.w(s0) : s0.length * 16;
    const nx = sc.who === 'owl' || sc.name ? 616 - w - 34 : 40;
    g.fillStyle = BP.ink; g.fillRect(nx - 3, by - 20, w + 30, 30); g.fillStyle = sc.who === 'pechka' ? BP.hat2 : BP.sky3; g.fillRect(nx, by - 17, w + 24, 24); g.fillStyle = BP.gd2; g.fillRect(nx, by - 17, w + 24, 2);
    this.line(NP, s0, nx + 12, by - 14, BP.gd3);
  }
  let left = n, y = by + 16 + Math.max(0, (3 - P.l.length) * LH / 2);
  for (const s of P.l) { this.line(P, s, 48, y, BP.cream, { n: left }); left -= [...s].length; y += LH; if (left <= 0 && n < plen(P)) break; }
  if (n >= plen(P) && blink(t, 4)) { const x = 590, yy = by + bh - 18 + ((t >> 3) & 1); g.drawImage(fx().env, x - 13, yy - 10); }
  if (t < 14) dimAll(16 - t * 16 / 14);
  if (S.fo) dimAll(S.fo * 16 / 14);
};
// the little things that move in each painted scene
G.sceneAnim = function (sc, t) {
  const g = D.g;
  if (sc.anim === 'post') {
    // letters fluttering up out of the door and the windows, toward the moon
    for (let k = 0; k < 12; k++) {
      const p = (t * 0.7 + k * 41) % 320, sd = k & 1 ? 1 : -1, x = 415 + sd * p * 0.5 + Math.sin(p * 0.05 + k) * 18, y = 360 - p * 1.1;
      if (y < -20) continue; const c = fx().env; g.save(); g.translate(x, y); g.rotate(Math.sin(p * 0.08 + k) * 0.5); g.drawImage(c, -13, -10); g.restore();
    }
    sparkles(t, 0, 0, 640, 280, 8, 1, BP.star);
  } else if (sc.anim === 'counter') {
    sparkles(t, 280, 30, 80, 60, 2, 2, BP.lamp);
  } else if (sc.anim === 'takeoff') {
    // she lifts off the rooftops and climbs toward the moon, a trail of sparkles behind
    const k = outQ(k01(t, 0, 200)), x = 300 + k * 90, y = 520 - k * 260, s = 1.15 - k * 0.55;
    for (let i = 1; i < 18; i++) { const kk = outQ(k01(t - i * 4, 0, 200)); const tx = 300 + kk * 90 + Math.sin(i * 1.7 + t * 0.2) * 5, ty = 520 - kk * 260 + 40 * (1.15 - kk * 0.55); D.rect(tx, ty, i & 1 ? 2 : 3, i & 1 ? 2 : 3, i % 3 ? BP.mg2 : BP.gd3); }
    const c = A.witch(Math.sin(t * 0.05) * 0.12, -0.8, (t * 0.05) % 1, t > 120 ? 'cheer' : '', 0);
    g.imageSmoothingEnabled = false; g.drawImage(c, Math.round(x - A.WX * s), Math.round(y - A.WY * s), Math.round(c.width * s), Math.round(c.height * s));
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; g.drawImage(R.glowCv(BP.lamp, 64), x - 19 * s - 22, y + 18 * s - 22, 44, 44); g.restore();
  } else if (sc.anim === 'dawn' || sc.anim === 'lanterns') {
    // the sky lanterns rising all over town
    const n = sc.anim === 'lanterns' ? 46 : 14;
    g.save();
    for (let i = 0; i < n; i++) {
      const hh = q => ((Math.imul(i * 7 + q, 2654435761) >>> 8) & 1023) / 1024, x0 = hh(1) * 640, sp = 0.35 + hh(2) * 0.45, p = (t * sp + hh(3) * 700) % 700, x = x0 + Math.sin(p * 0.02 + i) * 14, y = 500 - p;
      const sc2 = 0.6 + hh(4) * 0.7, c = fx().lantern;
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.drawImage(R.glowCv(BP.lamp2, 64), x - 16 * sc2, y - 14 * sc2, 32 * sc2, 32 * sc2);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(c, Math.round(x - 7 * sc2), Math.round(y - 10 * sc2), Math.round(14 * sc2), Math.round(20 * sc2));
    }
    g.restore();
    if (sc.anim === 'dawn') {
      const c = A.witch(Math.sin(t * 0.04) * 0.1, -0.2, (t * 0.04) % 1, 'cheer', 0), y = 330 + Math.sin(t * 0.05) * 4;
      g.drawImage(c, Math.round(320 - A.WX), Math.round(y - A.WY));
    }
  }
};
// THE END: the dawn, the lanterns, the badge, the score
G.drawFin = function (t) {
  const S = this.S, g = D.g;
  g.drawImage(F.scene('dawn'), 0, 0);
  this.sceneAnim({ anim: 'lanterns' }, t + 600);
  K().dim(SW, SH, BP.ink, 6);
  const k = outB(k01(t, 10, 40));
  big('THE END', 320, 70 - Math.round((1 - k) * 60), BIG('gold', 7, { a: 'c', ital: 4 }));
  g.drawImage(F.badge(), 320 - 48, 150 + Math.round(Math.sin(t * 0.05) * 3));
  sparkles(t, 250, 140, 140, 130, 5, 9, BP.gd3);
  if (t > 50) {
    D.text('FINAL SCORE', 320, 290, BP.gd2, { a: 'c', s: 2, sh: BP.ink });
    big(String(S.score || 0).padStart(8, '0'), 320, 314, BIG('cream', 3, { a: 'c' }));
    D.text('CONTINUES ' + (S.conts || 0) + '   MODE ' + String(S.gm || 'normal').toUpperCase(), 320, 352, BP.st6, { a: 'c', sh: BP.ink });
  }
  if (t > 90) {
    D.text('THANK YOU FOR FLYING THE MOONLIGHT POST!', 320, 386, BP.mg2, { a: 'c', s: 1, sh: BP.ink });
    D.text('PECHKA - SUSU - POSTMASTER HOO', 320, 404, BP.pk2, { a: 'c', sh: BP.ink });
    D.text('© 2026 CALMDUST', 320, 440, BP.cream, { a: 'c', sh: BP.ink });
  }
  if (t < 14) dimAll(16 - t * 16 / 14);
  if (S.fo) dimAll(S.fo * 16 / 14);
};

/* =====================================================================================================
   the district's letter: an envelope slides in, opens, the letter rises with the district, the postmark
   ===================================================================================================== */
const ICON = ['anchor', 'lantern', 'clock', 'snow', 'castle'];
const LCV = {};
function letterCv(si, st) {
  if (LCV[si]) return LCV[si];
  const w = 300, h = 176, c = BB.cv(w, h), g = c.getContext('2d');
  // the paper: cream, a deckled edge, faint rules
  H.rect(g, 0, 0, w, h, 'cream'); H.rect(g, 0, 0, w, 3, 'white'); H.rect(g, 0, h - 4, w, 4, 'cream2');
  for (let y = 70; y < h - 12; y += 14) H.rect(g, 16, y, w - 32, 1, 'cream2');
  // the district's picture, bottom right
  const ic = ICON[si] || 'anchor', X = w - 56, Y = h - 46;
  if (ic === 'anchor') { H.ell(g, X, Y - 18, 5, 5, 'wa3'); H.ell(g, X, Y - 18, 2.5, 2.5, 'cream'); H.rect(g, X - 2, Y - 14, 4, 30, 'wa3'); H.rect(g, X - 10, Y - 8, 20, 3, 'wa3'); g.beginPath(); g.arc(X, Y + 6, 14, 0.15, Math.PI - 0.15); g.strokeStyle = BP.wa3; g.lineWidth = 4; g.stroke(); }
  if (ic === 'lantern') { H.rect(g, X - 2, Y - 26, 4, 6, 'wd2'); H.ell(g, X, Y - 6, 13, 17, 'red'); H.ell(g, X - 3, Y - 8, 6, 11, 'red2'); H.rect(g, X - 8, Y + 10, 16, 4, 'wd2'); for (let k = -1; k <= 1; k++) H.rect(g, X + k * 6, Y - 20, 1, 28, 'tl1'); }
  if (ic === 'clock') { H.ell(g, X, Y, 20, 20, 'gd1'); H.ell(g, X, Y, 16, 16, 'white'); for (let k = 0; k < 12; k++) H.rect(g, X + Math.cos(k / 6 * Math.PI) * 13 - 1, Y + Math.sin(k / 6 * Math.PI) * 13 - 1, 2, 2, 'ink'); H.line(g, [X, Y, X, Y - 11], 'ink', 2); H.line(g, [X, Y, X + 8, Y + 3], 'ink', 2); }
  if (ic === 'snow') { for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; H.line(g, [X, Y, X + Math.cos(a) * 20, Y + Math.sin(a) * 20], 'sn0', 3); H.line(g, [X + Math.cos(a) * 12, Y + Math.sin(a) * 12, X + Math.cos(a + 0.5) * 17, Y + Math.sin(a + 0.5) * 17], 'sn0', 2); } }
  if (ic === 'castle') { H.rect(g, X - 22, Y - 6, 44, 24, 'hat1'); for (const dx of [-22, -6, 10]) H.rect(g, X + dx, Y - 12, 12, 8, 'hat1'); H.rect(g, X - 8, Y - 30, 16, 26, 'hat2'); g.beginPath(); g.moveTo(X - 11, Y - 30); g.lineTo(X, Y - 46); g.lineTo(X + 11, Y - 30); g.closePath(); H.fill(g, 'hat0'); H.rect(g, X - 4, Y + 6, 8, 12, 'ink'); }
  const o = D.use(g);
  try {
    D.text('THE MOONLIGHT POST', 18, 14, BP.wd2);
    D.text('DISTRICT ' + (si + 1), 18, 30, BP.wd1, { s: 2 });
    big(st.name, 18, 54, { s: 2, fill: [BP.hat2, BP.hat1], sh: BP.cream2, sd: 1 });
    D.text('DELIVERIES', 18, 92, BP.wd2); D.text(String(st.deliveries || 0), 120, 92, BP.red);
    D.text('CHECK POINTS', 18, 106, BP.wd2); D.text(String((st.cps || [3, 6]).length), 120, 106, BP.red);
    D.text('FLY LOW. MIND THE LINES.', 18, 128, BP.wd3);
    D.text('PECHKA, APPRENTICE', 18, 150, BP.hat2);
  } finally { D.use(o); }
  return LCV[si] = A.toCanvas(A.finish(c, Object.values(BP), BP.ink, 1), w, h);
}
G.introSfx = function (t) { if (t === 4) Chip.sfx('whoosh'); if (t === 24) Chip.sfx('page'); if (t === 76) Chip.sfx('stamp'); if (t === 150) Chip.sfx('whoosh'); };
G.drawIntro = function () {
  const S = this.S, t = S.t, g = D.g, st = this.lv.tk.st, si = S.tut ? 0 : S.si || 0;
  if (S.tut) { if (t < 120) { K().dim(SW, SH, BP.ink, 8 * (1 - k01(t, 90, 120))); big('TRAINING FLIGHT', 320, 180, BIG('mg', 4, { a: 'c' })); } return; }
  const out = inQ(k01(t, 150, 186)), cx = 320 + Math.round((1 - outB(k01(t, 0, 22))) * 520), cy = 300 - Math.round(out * 460);
  K().dim(SW, SH, BP.ink, 7 * (1 - k01(t, 160, 196)));
  // the envelope (behind the letter)
  const ew = 330, eh = 190, ex = cx - ew / 2, ey = cy - eh / 2 + 30;
  g.fillStyle = BP.ink; g.fillRect(ex - 3, ey - 3, ew + 6, eh + 6);
  g.fillStyle = BP.cream2; g.fillRect(ex, ey, ew, eh);
  const fl = k01(t, 18, 30);
  const flap = () => {
    g.fillStyle = fl < 0.5 ? BP.cream2 : BP.cream; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + ew / 2, ey + (1 - fl * 2) * 80); g.lineTo(ex + ew, ey); g.closePath(); g.fill();
    if (fl < 0.6) { g.fillStyle = BP.red; g.beginPath(); g.arc(ex + ew / 2, ey + (1 - fl * 2) * 70, 10, 0, Math.PI * 2); g.fill(); }
  };
  if (fl >= 0.5) flap();   // opened: it stands up behind the letter
  // the letter rises out between t 30 and 70
  const lift = outQ(k01(t, 30, 70)), L = letterCv(si, st);
  g.drawImage(L, cx - L.width / 2, ey + 10 - Math.round(lift * 186));
  // the envelope's front pocket
  g.fillStyle = BP.cream; g.beginPath(); g.moveTo(ex, ey + 40); g.lineTo(ex + ew / 2, ey + 110); g.lineTo(ex + ew, ey + 40); g.lineTo(ex + ew, ey + eh); g.lineTo(ex, ey + eh); g.closePath(); g.fill();
  g.strokeStyle = BP.cream2; g.lineWidth = 2; g.beginPath(); g.moveTo(ex, ey + eh); g.lineTo(ex + ew / 2, ey + 110); g.lineTo(ex + ew, ey + eh); g.stroke();
  if (fl < 0.5) flap();   // still closed: over everything
  // airmail stripes round the edge
  for (let x = ex; x < ex + ew; x += 20) { D.rect(x, ey + eh - 6, 10, 6, (x / 20) & 1 ? BP.red : BP.sky3); }
  // the postmark, thumped on at t 76
  if (t >= 76) {
    const k = outB(k01(t, 76, 84)), s = 1.8 - k * 0.8, px = ex + ew - 70, py = ey + 70;
    g.save(); g.translate(px, py); g.rotate(-0.25); g.scale(s, s);
    g.globalAlpha = Math.min(1, k * 1.4);
    g.strokeStyle = BP.red; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 24, 0, Math.PI * 2); g.stroke();
    for (let k2 = 0; k2 < 3; k2++) { g.beginPath(); for (let x = 34; x < 110; x += 2) g.lineTo(x, -10 + k2 * 10 + Math.sin(x * 0.15) * 3); g.stroke(); }
    const o = D.use(g); try { D.text('NO.' + (si + 1), 0, -14, BP.red, { a: 'c' }); D.text('NIGHT', 0, -3, BP.red, { a: 'c' }); D.text('POST', 0, 8, BP.red, { a: 'c' }); } finally { D.use(o); }
    g.restore();
  }
};

/* =====================================================================================================
   the delivery ledger: what each house got, the bonuses, the APPROVED stamp
   ===================================================================================================== */
const LROWS = T => [
  ['PERFECT', 'x ' + T.p, BP.gd2, 'star'], ['GOOD', 'x ' + T.g, BP.mg1], ['OK', 'x ' + T.o, BP.st4], ['MISSED', 'x ' + T.m, T.m ? BP.red : BP.st3],
  ['RINGS', T.rings + '/' + T.ringMax, BP.mg1],
  ['ALL DELIVERED', T.all ? '+10000' : '----', T.all ? BP.red : BP.st3], ['NO DAMAGE', T.flawless ? '+5000' : '----', T.flawless ? BP.red : BP.st3], ['EVERY RING', T.rings === T.ringMax ? '+5000' : '----', T.rings === T.ringMax ? BP.red : BP.st3],
  T.last ? ['TIME LEFT ' + T.sec + ' SEC', '+' + T.timeB, T.timeB ? BP.red : BP.st3] : ['TIME CARRIED ON', T.sec + ' SEC', BP.hat2],
];
G.clearSfx = function (t) { const S = this.S; if (!S.tally) return; if (t >= 50 && t < 50 + 9 * 18 && (t - 50) % 18 === 0) Chip.sfx('tick'); if (t === 246) Chip.sfx('stamp'); };
G.drawClear = function () {
  const S = this.S, T = S.tally, t = S.t, g = D.g; if (!T) return;
  K().dim(SW, SH, BP.ink, 6 * k01(t, 0, 20));
  // the banner
  const kb = outB(k01(t, 6, 30));
  big('DISTRICT ' + ((S.si || 0) + 1), 320, 30 - Math.round((1 - kb) * 80), BIG('mg', 3, { a: 'c' }));
  big('DELIVERED!', 320, 60 - Math.round((1 - kb) * 80), BIG('gold', 5, { a: 'c', ital: 3, fx: (i) => ({ dy: Math.round(Math.sin(t * 0.15 + i * 0.6) * 2) }) }));
  // the ledger page
  const kp = outB(k01(t, 24, 46)), x = 140, y = 120 + Math.round((1 - kp) * 400), w = 360, h = 300;
  g.fillStyle = BP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = BP.cream; g.fillRect(x, y, w, h);
  g.fillStyle = BP.cream2; for (let yy = y + 44; yy < y + h - 10; yy += 24) g.fillRect(x + 10, yy + 18, w - 20, 1);
  g.fillStyle = BP.red; g.fillRect(x + 42, y + 6, 1, h - 12);
  D.text('DELIVERY LEDGER', x + w / 2, y + 12, BP.wd1, { a: 'c', s: 2 });
  D.text(this.lv.tk.st.name, x + w / 2, y + 32, BP.hat2, { a: 'c' });
  const rows = LROWS(T);
  rows.forEach((r, i) => {
    const rt = 50 + i * 18; if (t < rt) return;
    const yy = y + 48 + i * 24, k = outQ(k01(t, rt, rt + 8));
    g.globalAlpha = k;
    if (i < 4) g.drawImage(fx().env, x + 12, yy - 2);
    D.text(r[0], x + 50, yy + 4, BP.wd1, { s: 1 }); D.text(r[1], x + w - 16, yy, r[2], { a: 'r', s: 2 });
    g.globalAlpha = 1;
  });
  if (t >= 50 + 9 * 18) {
    const yy = y + h - 34; g.fillStyle = BP.wd1; g.fillRect(x + 10, yy - 6, w - 20, 2);
    D.text('BONUS', x + 50, yy + 4, BP.wd1); D.text(String(Math.round(T.bonus * k01(t, 212, 238))), x + w - 16, yy, BP.red, { a: 'r', s: 2 });
  }
  // the owl's stamp
  if (t >= 246) {
    const k = k01(t, 246, 254), s = 1.9 - outB(k) * 0.9, word = T.all ? 'APPROVED' : 'CHECKED';
    const st = F.stamp(word, BP.red, 190, 60);
    g.save(); g.translate(x + w - 110, y + 150); g.rotate(-0.22); g.scale(s, s); g.globalAlpha = Math.min(1, k * 2); g.drawImage(st, -95, -30); g.restore();
  }
  // where the night goes next (the time left goes with her: a race against the clock to the end)
  const nx = !S.tut && window.BroomWorld.STAGES[(S.si || 0) + 1];
  if (t > 120 && nx) D.text('NEXT: ' + nx.name, 320, 438, BP.st6, { a: 'c', sh: BP.ink });
  if (t > 150 && blink(t)) D.text('PUSH A', 320, 456, BP.gd2, { a: 'c', sh: BP.ink });
};

/* ---------------- TIME UP ---------------- */
G.drawTimeUp = function () {
  const S = this.S, t = S.t, g = D.g;
  K().dim(SW, SH, BP.ink, Math.min(10, t / 6));
  const k = outB(k01(t, 4, 26)), sh = t < 60 ? Math.sin(t * 1.4) * 4 : 0;
  // the pocket watch, ringing
  const wc = this.watchCv; if (wc) { g.imageSmoothingEnabled = false; g.drawImage(wc, 320 - 60 + sh, 150 - 60 + Math.round((1 - k) * -200), 120, 120); }
  if (t < 90 && (t >> 2) & 1) for (const sd of [-1, 1]) { D.rect(320 + sd * 76, 140, sd * 14, 3, BP.gd3); D.rect(320 + sd * 72, 120, sd * 12, 3, BP.gd3); D.rect(320 + sd * 72, 160, sd * 12, 3, BP.gd3); }
  big('TIME UP!', 320, 250, BIG('red', 6, { a: 'c', ital: 4, fx: i => ({ dy: Math.round((1 - outB(k01(t, 10 + i * 3, 26 + i * 3))) * -120) }) }));
  if (t > 50) D.text('THE DAWN BELL IS RINGING...', 320, 320, BP.cream, { a: 'c', s: 2, sh: BP.ink });
};

/* =====================================================================================================
   CONTINUE?: the office at dawn, the wall clock running to six, the owl tapping his watch
   ===================================================================================================== */
G.contSfx = function (t) { if (t === 1) Chip.sfx('bell'); };
G.drawContinue = function () {
  const S = this.S, t = S.t, g = D.g, n = Math.max(0, 9 - Math.floor(t / 60)), f = t / 600;
  g.drawImage(F.scene('desk'), 0, 0);
  // the window: the sky paling as the count runs down
  const sk = [BP.sky1, BP.sky2, BP.sky3, BP.sky4, BP.sky5, BP.glow1, BP.glow2, BP.glow3, BP.win2, BP.win3][Math.min(9, Math.floor(f * 10))];
  g.fillStyle = sk; g.fillRect(370, 50, 220, 210); K().dith(370, 150, 220, 110, BP.glow3, Math.round(f * 12));
  g.drawImage(F.winRoofs(), 370, 50); D.rect(478, 50, 4, 210, BP.wd1); D.rect(370, 152, 220, 4, BP.wd1);
  // the wall clock: its hands run to six
  const cx = 180, cy = 150, r = 74;
  K().disc(cx + 4, cy + 4, r + 8, BP.ink); K().disc(cx, cy, r + 8, BP.wd2); K().disc(cx, cy, r + 3, BP.gd1); K().disc(cx, cy, r, BP.cream);
  for (let k = 0; k < 12; k++) { const a = k / 6 * Math.PI - Math.PI / 2; D.rect(cx + Math.cos(a) * (r - 10) - 2, cy + Math.sin(a) * (r - 10) - 2, 4, 4, k % 3 ? BP.wd2 : BP.wd0); }
  const mn = (55 + f * 5) / 60, hr = (5 + (55 + f * 5) / 60) / 12;
  g.strokeStyle = BP.ink; g.lineCap = 'round';
  g.lineWidth = 6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(hr * Math.PI * 2 - Math.PI / 2) * 40, cy + Math.sin(hr * Math.PI * 2 - Math.PI / 2) * 40); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(mn * Math.PI * 2 - Math.PI / 2) * 60, cy + Math.sin(mn * Math.PI * 2 - Math.PI / 2) * 60); g.stroke();
  K().disc(cx, cy, 6, BP.red);
  // the count, big, on the clock's face
  big(String(n), cx, cy + 22, BIG(n <= 3 ? 'red' : 'violet', 5, { a: 'c' }));
  // the owl (stern) and Pechka (worried)
  g.drawImage(F.owl(n <= 3 ? 'stern' : (t >> 4) & 1 ? 'talk' : 'calm'), 440, 230);
  g.drawImage(F.pechka(n <= 3 ? 'sad' : 'oh'), 250, 236 + Math.round(Math.sin(t * 0.1) * 2));
  // the question and the choice
  big('CONTINUE?', 320, 18, BIG('gold', 4, { a: 'c', ital: 3 }));
  const opts = ['YES', 'NO'];
  opts.forEach((o, i) => {
    const on = S.cs === i, x = 60 + i * 110, y = 300;
    panel(x, y, 90, 44, { bg: on ? BP.hat1 : BP.ink2 });
    big(o, x + 45, y + 14, { s: 2, fill: on ? FILL.gold : [BP.st3], a: 'c', sh: BP.ink, sd: 1 });
    if (on) g.drawImage(fx().env, x - 30 + ((t >> 3) & 1) * 3, y + 12);
  });
  D.text(BB.coinTxt(), 20, 456, BP.st5, { sh: BP.ink });
  if (BB.contN(S) >= 0 && !(window.BBSvc && BBSvc.ovOn && BBSvc.ovOn())) D.text('LEFT ' + Math.max(0, BB.contN(S)), 20, 440, BP.st5, { sh: BP.ink });
  if (t < 12) dimAll(16 - t * 16 / 12);
};

/* =====================================================================================================
   GAME OVER: a delivery slip, LATE! stamped across it, the owl not pleased
   ===================================================================================================== */
G.drawOver = function () {
  const S = this.S, t = S.t, g = D.g;
  g.drawImage(F.scene('late'), 0, 0);
  big('GAME OVER', 320, 26, BIG('violet', 6, { a: 'c', ital: 4, fx: i => ({ dy: Math.round((1 - outB(k01(t, i * 4, 20 + i * 4))) * -100) }) }));
  // the slip
  const k = outB(k01(t, 10, 34)), x = 190, y = 120 + Math.round((1 - k) * 360), w = 260, h = 200;
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(0.04);
  g.fillStyle = BP.ink; g.fillRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6); g.fillStyle = BP.cream; g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = BP.cream2; for (let yy = -h / 2 + 50; yy < h / 2 - 10; yy += 20) g.fillRect(-w / 2 + 12, yy, w - 24, 1);
  const o = D.use(g);
  try {
    D.text('DELIVERY SLIP', 0, -h / 2 + 12, BP.wd1, { a: 'c', s: 2 });
    D.text('DISTRICT ' + ((S.si || 0) + 1), -w / 2 + 16, -h / 2 + 40, BP.wd2);
    D.text('SCORE ' + (S.score || 0), -w / 2 + 16, -h / 2 + 60, BP.wd2);
    D.text('COURIER  PECHKA', -w / 2 + 16, -h / 2 + 80, BP.wd2);
    D.text('ARRIVED  AFTER DAWN', -w / 2 + 16, -h / 2 + 100, BP.wd2);
  } finally { D.use(o); }
  g.restore();
  // LATE!, thumped on
  if (t >= 46) {
    const k2 = k01(t, 46, 54), s = 2.2 - outB(k2) * 1.2, st = F.stamp('LATE!', BP.red, 230, 84);
    g.save(); g.translate(320, 240); g.rotate(-0.28); g.scale(s, s); g.globalAlpha = Math.min(1, k2 * 2); g.drawImage(st, -115, -42); g.restore();
    if (t === 46 || t === 47) dimAll(4, BP.white);
  }
  g.drawImage(F.pechka('sad'), 10, 290 + Math.round((1 - outQ(k01(t, 60, 80))) * 200));
  g.drawImage(F.owl('stern'), 450, 290 + Math.round((1 - outQ(k01(t, 70, 90))) * 200));
};

/* =====================================================================================================
   the name entry: the sender's name on an envelope
   ===================================================================================================== */
G.drawEntry = function () {
  const S = this.S, t = S.t, g = D.g;
  g.drawImage(F.scene('roofs'), 0, 0);
  big('NEW RECORD!', 320, 24, BIG('gold', 5, { a: 'c', ital: 3, fx: i => ({ dy: Math.round(Math.sin(t * 0.12 + i * 0.5) * 3) }) }));
  D.text('SIGN YOUR NAME ON THE PARCEL', 320, 76, BP.cream, { a: 'c', s: 2, sh: BP.ink });
  // the envelope
  const x = 120, y = 110, w = 400, h = 230;
  g.fillStyle = BP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = BP.cream; g.fillRect(x, y, w, h);
  for (let xx = x; xx < x + w; xx += 24) { D.rect(xx, y, 12, 6, (xx / 24) & 1 ? BP.red : BP.sky3); D.rect(xx + 12, y + h - 6, 12, 6, (xx / 24) & 1 ? BP.sky3 : BP.red); }
  // a stamp with the moon in the corner
  D.rect(x + w - 74, y + 18, 56, 64, BP.white); D.rect(x + w - 70, y + 22, 48, 56, BP.sky2); K().disc(x + w - 46, y + 46, 14, BP.moon); K().disc(x + w - 40, y + 42, 12, BP.sky2);
  D.text('MOONLIGHT POST', x + 20, y + 22, BP.wd2); D.text('FROM:', x + 20, y + 70, BP.wd1, { s: 2 });
  // the three letters
  for (let i = 0; i < 3; i++) {
    const lx = x + 130 + i * 64, ly = y + 60, on = i === S.ni;
    D.rect(lx - 4, ly + 54, 52, 3, on ? BP.red : BP.wd2);
    big(S.name[i] || 'A', lx + 22, ly, { s: 6, fill: on ? FILL.violet : [BP.wd1], a: 'c', sh: BP.cream2, sd: 2 });
    if (on && blink(t, 3)) { D.text('↑', lx + 22, ly - 18, BP.red, { a: 'c' }); D.text('↓', lx + 22, ly + 60, BP.red, { a: 'c' }); }
  }
  D.text('SCORE', x + 20, y + 160, BP.wd1); big(String(S.score).padStart(8, '0'), x + 20, y + 176, { s: 3, fill: [BP.red, BP.red, BP.tl2], a: 'l' });
  D.text('DISTRICT ' + ((S.si || 0) + (S.cleared ? 1 : 1)) + (S.cleared ? '  ALL CLEAR' : ''), x + w - 20, y + 190, BP.hat2, { a: 'r' });
  D.text('↑↓ LETTER   A NEXT   B BACK   START OK', 320, 360, BP.st5, { a: 'c', sh: BP.ink });
  const left = Math.max(0, Math.ceil((3600 - t) / 60)); D.text('TIME ' + left, 600, 456, left < 10 ? BP.red2 : BP.st5, { a: 'r', sh: BP.ink });
  g.drawImage(F.susu(t % 120 < 6 ? 'blink' : 'cheer'), 40, 380);
};

/* =====================================================================================================
   the attract loop: title (over a slow flight through the harbour), the cast, the board
   ===================================================================================================== */
let LOGO = null;
function logoCv() {
  if (LOGO) return LOGO;
  const w = 600, h = 200, c = BB.cv(w, h), g = c.getContext('2d'), o = D.use(g);
  try {
    // the trail of magic sweeping under the words
    g.save(); g.translate(0, 0);
    for (let k = 0; k < 40; k++) { const x = 40 + k * 13, y = 150 - Math.sin(k / 40 * Math.PI) * 30 + k * 0.6; g.fillStyle = k % 3 ? BP.mg2 : BP.gd3; g.fillRect(x, y, 6 - (k % 3) * 2, 6 - (k % 3) * 2); }
    g.restore();
    big('BROOM', 300, 20, { s: 9, fill: FILL.gold.concat([BP.gd1]), ol: BP.ink, ow: 4, ol2: BP.hat1, ow2: 3, sh: BP.ink, sd: 4, ital: 14, a: 'c', hi: BP.white });
    big('EXPRESS', 300, 112, { s: 6, fill: FILL.mg, ol: BP.ink, ow: 3, ol2: BP.hat1, ow2: 2, sh: BP.ink, sd: 3, ital: 10, a: 'c', hi: BP.white });
  } finally { D.use(o); }
  // a crescent moon hooked on the B, a star on the last S
  const m = BB.cv(60, 60), mg = m.getContext('2d'); H.ell(mg, 30, 30, 24, 24, 'moon'); H.ell(mg, 40, 24, 20, 20, 'rf0'); mg.globalCompositeOperation = 'destination-out'; H.ell(mg, 40, 24, 20, 20, 'rf0');
  const md = A.toCanvas(A.finish(m, Object.values(BP), BP.ink, 1), 60, 60);
  g.drawImage(md, 60, 0);
  g.drawImage(fx().star, 520, 108); g.drawImage(fx().star, 548, 128);
  return LOGO = c;
}
// the title's logo centred on (x, y) of the current picture (the hall cuts it out for a plain marquee: game.logoAt)
G.logo = function (x, y) { const c = logoCv(); D.g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); };
// the title's flight: the camera glides down the harbour on its own (nothing in S moves it: it is the title's clock)
G.titleFlight = function (ctx, t, si) {
  const keep = this.S; let lv;
  try { this.S = { si: si || 0, t }; lv = this.level(); } finally { this.S = keep; }
  const tk = lv.tk, N = tk.N, z = 30 + (t * 0.2) % Math.max(60, N - 90), i = Math.floor(z);
  const gy = z0 => tk.Y[Math.max(0, Math.min(N - 1, Math.floor(z0)))];
  const cam = { z, x: Math.sin(t * 0.004) * 1.5, y: gy(z + 4) + 4.6, hd: tk.HD[Math.min(N - 1, i + 3)], f: 380, hor: 150, roll: Math.sin(t * 0.006) * 0.05, shx: 0, shy: 0 };
  R.draw(ctx, { tk, cam, props: lv.props, tex: lv.tex, t, S: { t, got: [], tdone: [], pop: [] }, air: [] });
  return cam;
};
G.drawTitle = function () {
  const S = this.S, t = S.t, g = D.g;
  this.titleFlight(g, t + (S.tt || 0), 0);
  // the witch flying in, from below, her lantern swinging
  const k = outQ(k01(t, 0, 60)), wx = 320 + Math.sin(t * 0.02) * 40, wy = 372 + (1 - k) * 160 + Math.sin(t * 0.05) * 6;
  const c = A.witch(Math.cos(t * 0.02) * -0.25, -0.2, (t * 0.04) % 1, '', 0);
  for (let i = 1; i < 14; i++) D.rect(320 + Math.sin(t * 0.02 - i * 0.12) * 40 + Math.sin(i * 2.3 + t * 0.3) * 4, wy + 36 + i * 5, i & 1 ? 2 : 3, i & 1 ? 2 : 3, i % 3 ? BP.mg2 : BP.gd3);
  g.drawImage(c, Math.round(wx - A.WX), Math.round(wy - A.WY));
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.55; g.drawImage(R.glowCv(BP.lamp, 64), wx - 46, wy - 6, 52, 52); g.restore();
  // a dark band behind the logo
  K().dith(0, 0, SW, 210, BP.ink, 7); K().dith(0, 210, SW, 20, BP.ink, 3);
  const kl = outB(k01(t, 10, 40)), L = logoCv();
  g.drawImage(L, 20, 0 - Math.round((1 - kl) * 220));   // (= G.logo at logoAt)
  if (t > 40) {
    if (this.lang === 'ja' && window.BroomJP) { const j = jcan(this.tr('brTitle'), BP.cream); g.imageSmoothingEnabled = false; g.drawImage(j, 320 - j.lw, 190, (j.lw + 2) * 2, 36); }
    else D.text('THE NIGHT POST', 320, 196, BP.cream, { a: 'c', s: 2, sh: BP.ink });
  }
  sparkles(t, 40, 10, 560, 180, 5, 4, BP.gd3);
  // HI-SCORE, PUSH START, the credit, the maker
  D.text('HI-SCORE', 320, 238, BP.pk2, { a: 'c', sh: BP.ink }); D.text(String(this.hiScore()).padStart(8, '0'), 320, 250, BP.white, { a: 'c', s: 2, sh: BP.ink });
  if (t > 60 && blink(t)) big(BB.startTxt(), 320, 300, BIG('cream', 3, { a: 'c' }));
  D.text('© 2026 CALMDUST', 320, 462, BP.cream, { a: 'c', sh: BP.ink });
  D.text(BB.coinTxt(), 628, 462, BP.st5, { a: 'r', sh: BP.ink });
};
G.drawDemoBadge = function () {
  const look = BB.demo && BB.demo.looks && (BB.demo.looks.broom || BB.demo.looks._);
  if (look) BB.lowUI(D.g, 2, (w, h) => look(w, h, this.S.t), true);
};
// the cast: the night crew, then what is out on the route
G.drawCast = function () {
  const S = this.S, t = S.t, g = D.g, page = t < 360 ? 0 : 1, pt = t % 360;
  g.drawImage(F.scene('roofs'), 0, 0); K().dim(SW, SH, BP.ink, 5);
  if (page === 0) {
    big('THE NIGHT CREW', 320, 20, BIG('gold', 4, { a: 'c', ital: 3 }));
    const crew = [['PECHKA', 'APPRENTICE WITCH', () => F.pechka(pt % 200 < 100 ? 'smile' : 'joy'), 20], ['SUSU', 'HER CAT, NAVIGATOR', () => F.susu(pt % 90 < 6 ? 'blink' : ''), 270], ['POSTMASTER HOO', 'THE MOONLIGHT POST', () => F.owl(pt % 160 < 20 ? 'talk' : 'calm'), 436]];
    crew.forEach(([nm, role, pic, x], i) => {
      const k = outB(k01(pt, 10 + i * 20, 34 + i * 20)); if (k <= 0) return;
      const c = pic(), y = i === 1 ? 210 : 110;
      g.drawImage(c, x, y + Math.round((1 - k) * 300));
      if (k > 0.95) { D.text(nm, x + c.width / 2, 340, BP.gd3, { a: 'c', s: 2, sh: BP.ink }); D.text(role, x + c.width / 2, 362, BP.st6, { a: 'c', sh: BP.ink }); }
    });
  } else {
    big('ON THE ROUTE', 320, 20, BIG('mg', 4, { a: 'c', ital: 3 }));
    const lv = this.level(), PR = lv.props;
    const items = [['CHECK POINT', 'EXTEND TIME', PR.cpgate], ['MAGIC STAR', 'MAGIC BACK', PR.mstar], ['RING', 'MAGIC  CHAIN', PR.ring], ['GOLD RING', '1000  MAGIC', PR.gring], ['CROW', 'AVOID', PR.crow[0]], ['BELL', 'AVOID', PR.bell], ['FIREWORK', 'AVOID THE BURST', PR.firework], ['LETTER', 'DELIVER HERE', PR.sigil]];
    items.forEach(([nm, note, sp], i) => {
      const k = outB(k01(pt, 6 + i * 12, 24 + i * 12)); if (k <= 0 || !sp) return;
      const col = i & 1, row = i >> 1, x = 60 + col * 300, y = 90 + row * 92;
      let m = sp; for (const q of sp.m) if (q.h >= 34) m = q;
      if (!m.cv) m.cv = A.toCanvas(m.d, m.w, m.h);
      K().disc(x + 40, y + 36, 38 * k, BP.ink); K().disc(x + 40, y + 36, 36 * k, BP.sky2); K().disc(x + 40, y + 34, 32 * k, BP.sky3);
      const s = clamp(Math.round(64 / Math.max(m.w, m.h) * 2) / 2, 0.5, 4) * k;
      g.drawImage(m.cv, Math.round(x + 40 - m.w * s / 2), Math.round(y + 36 - m.h * s / 2 + Math.sin(pt * 0.08 + i) * 2), Math.round(m.w * s), Math.round(m.h * s));
      if (k > 0.95) { D.text(nm, x + 90, y + 22, BP.gd3, { s: 2, sh: BP.ink }); D.text(note, x + 90, y + 44, BP.st6, { sh: BP.ink }); }
    });
  }
  if (blink(t)) D.text(BB.startTxt(), 320, 452, BP.gd2, { a: 'c', s: 2, sh: BP.ink });
};
// the board: a notice of the best couriers, pinned at the post office
G.drawScores = function () {
  const S = this.S, t = S.t, g = D.g, gm = S.board || 'normal', sc = this.scores(gm);
  g.drawImage(F.scene('counter'), 0, 0); K().dim(SW, SH, BP.ink, 6);
  const x = 90, y = 40, w = 460, h = 400;
  g.fillStyle = BP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = BP.cream; g.fillRect(x, y, w, h); K().dith(x, y, w, h, BP.cream2, 3);
  for (const [px, py] of [[x + 14, y + 12], [x + w - 14, y + 12]]) { K().disc(px, py, 6, BP.red); K().disc(px - 2, py - 2, 2, BP.red2); }
  big('BEST COURIERS', x + w / 2, y + 22, { s: 3, fill: [BP.hat2, BP.hat1], a: 'c', sh: BP.cream2, sd: 1 });
  D.text(gm.toUpperCase() + ' MODE', x + w / 2, y + 54, BP.red, { a: 'c', s: 1 });
  sc.forEach((r, i) => {
    const k = outQ(k01(t, 8 + i * 5, 20 + i * 5)); if (k <= 0) return;
    const yy = y + 76 + i * 31, hl = S.hl && S.hl === r.n + r.s, c = hl ? (blink(t, 3) ? BP.red : BP.wd1) : i < 3 ? BP.hat2 : BP.wd1;
    g.globalAlpha = k;
    D.text((i + 1) + (i === 0 ? 'ST' : i === 1 ? 'ND' : i === 2 ? 'RD' : 'TH'), x + 30, yy, c, { s: 2 });
    D.text(r.n, x + 120, yy, c, { s: 2 }); D.text(String(r.s).padStart(8, ' '), x + 330, yy, c, { s: 2, a: 'r' });
    if (r.d) D.text('D' + r.d, x + w - 30, yy + 4, BP.st3, { a: 'r' });
    if (i < 3) g.drawImage(fx().star, x + 8, yy - 2);
    g.globalAlpha = 1;
  });
  if (blink(t)) D.text(BB.startTxt(), 320, 452, BP.gd2, { a: 'c', s: 2, sh: BP.ink });
};
})();
