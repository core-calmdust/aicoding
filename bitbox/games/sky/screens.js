/* SKY PINBALL — every screen around the table (claude/bitbox-sky-spec.md §6): the title over the table, the cast and the
   board (the attract loop with the table playing itself between), the story before the first island, the chart card of
   each island (the airship flying in), the bonus count after a ball, SET SAIL (the airship leaving, the island's tally),
   CONTINUE? (Captain Gusto's blimp closing on POMPOM), GAME OVER (its punchline), the ending at the lit lighthouse and
   the name entry. Arcade English on these screens in every language; the story and the lessons in the player's
   language (i18n.js; Japanese in the game's own 16-dot glyphs, jpfont.js). */
(function () {
'use strict';
const G = window.SkyGame, { D, IN } = BB, A = window.SkyArt, F = window.SkyFaces, R = window.SkyRender, { SP, H } = A;
const K = () => window.BBCard;
const SW = 640, SH = 480;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const k01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const outB = x => { const c = 1.70158; x -= 1; return 1 + x * x * ((c + 1) * x + c); };
const outQ = x => 1 - (1 - x) * (1 - x);
const inQ = x => x * x;
const big = (s, x, y, o) => K().big(s, x, y, o);
const FILL = {
  gold: [SP.ye4, SP.ye3, SP.ye2, SP.ye2, SP.ye1], cream: [SP.white, SP.cream, SP.cream, SP.cream2],
  sky: [SP.cy4, SP.cy3, SP.cy2, SP.cy1], red: [SP.red3, SP.red3, SP.red2], pink: [SP.white, SP.pk3, SP.pk2, SP.pk1], mint: [SP.mn3, SP.mn2, SP.mn1],
};
const BIG = (fill, s, o) => Object.assign({ s, fill: FILL[fill] || fill, ol: SP.ink, ow: Math.max(1, s >> 1), sh: SP.ink, sd: Math.max(1, s >> 1) }, o || {});
const blink = (t, p) => ((t >> (p || 4)) & 1) === 0;
const dimAll = (lv, c) => K().dim(SW, SH, c || SP.ink, lv);

/* ---------------- words in the player's language ---------------- */
G.tr = function (k) { const L = this.i18n || {}; return ((L[this.lang] || {})[k]) || ((L.en || {})[k]) || k; };
const NOHEAD = '、。，．,.！？!?：:；;）)」』】〉》”’ーっゃゅょァィゥェォッャュョぁぃぅぇぉ…・';
const JLC = new Map();
function jcan(str, col) {
  const key = str + '\u0001' + col; let c = JLC.get(key); if (c) return c;
  if (JLC.size > 64) JLC.clear();
  const gl = window.SkyJP && SkyJP.g; let w = 0; for (const ch of str) w += ch.charCodeAt(0) < 128 ? 8 : 16;
  c = BB.cv(w + 2, 18); const g = c.getContext('2d'); let x = 0;
  for (const ch of str) {
    const half = ch.charCodeAt(0) < 128, hx = gl && gl[ch];
    if (hx) for (const [cc, dx] of [[SP.ink, 1], [col, 0]]) {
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
  if (this.lang === 'ja' && window.SkyJP) {
    const l = []; let cur = '', w = 0;
    for (const ch of str) {
      if (ch === '\n') { l.push(cur); cur = ''; w = 0; continue; }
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
  else D.text(s.toUpperCase(), x0, y + 1, col, { s: 2, sh: SP.ink });
  if (clip != null) g.restore();
};
const LH = 24;
const plen = P => P.l.reduce((n, s) => n + [...s].length, 0);

/* ---------------- shared pieces ---------------- */
// a panel of evening-blue glass with a cyan rule and a small cloud at its corners
function panel(x, y, w, h, o) {
  o = o || {}; const g = D.g;
  g.fillStyle = SP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6);
  g.fillStyle = o.bg || SP.bl0; g.fillRect(x, y, w, h); K().dith(x, y, w, h, SP.ink, 5);
  g.fillStyle = o.rule || SP.cy1; g.fillRect(x, y, w, 2); g.fillRect(x, y + h - 2, w, 2); g.fillRect(x, y, 2, h); g.fillRect(x + w - 2, y, 2, h);
  g.fillStyle = o.rule2 || SP.cy3; g.fillRect(x + 5, y + 5, w - 10, 1); g.fillRect(x + 5, y + h - 6, w - 10, 1);
}
function sparkles(t, x, y, w, h, n, seed, col) {
  for (let i = 0; i < n; i++) {
    const p = ((t + i * 37 + seed * 11) % 60), cyc = Math.floor((t + i * 37 + seed * 11) / 60), hh = q => ((Math.imul(seed * 977 + i * 131 + cyc * 7919 + q, 2654435761) >>> 8) & 1023) / 1024;
    const sx = x + hh(1) * w, sy = y + hh(2) * h, a = p < 30 ? p / 30 : (60 - p) / 30, s = Math.round(1 + a * 3);
    D.rect(sx - s, sy, s * 2 + 1, 1, col || SP.ye3); D.rect(sx, sy - s, 1, s * 2 + 1, col || SP.ye3); if (s > 2) D.rect(sx - 1, sy - 1, 3, 3, SP.white);
  }
}
// POMPOM (the scenes' own, bigger): x, y the envelope's middle, s scale
const PCV = new Map();
function pompomCv(s, lit) { const k = s + (lit ? 'L' : ''); let c = PCV.get(k); if (!c) { const w = Math.round(170 * s), h = Math.round(110 * s); c = A.bake(w, h, g => F.pompom(g, w / 2 + 8 * s, h * 0.32, s, lit)); c.ox = w / 2 + 8 * s; c.oy = h * 0.32; PCV.set(k, c); } return c; }
function drawPompom(x, y, s, lit, t) {
  const c = pompomCv(s, lit), g = D.g; g.drawImage(c, Math.round(x - c.ox), Math.round(y - c.oy + Math.sin((t || 0) / 20) * 2));
  // the propeller's blur
  const px = x + 70 * s, py = y + Math.sin((t || 0) / 20) * 2, f = [0.2, 0.7, 1, 0.7][((t || 0) >> 2) & 3];
  g.fillStyle = SP.mt3; g.fillRect(Math.round(px - 1), Math.round(py - 12 * s * f), 2, Math.round(24 * s * f));
}
const BCV = new Map();
function blimpCv(s) { let c = BCV.get(s); if (!c) { const BF = R.bossFrames(), fr = BF.f[0]; c = fr.c; BCV.set(s, c); } return c; }

/* =====================================================================================================
   the story and the ending: painted scenes, a portrait, a typewriter
   ===================================================================================================== */
const STORY = [
  { bg: 'night', key: 'skS1', anim: 'dark' },
  { bg: 'storm', key: 'skS2', who: 'gusto', expr: 'laugh', anim: 'pirate' },
  { bg: 'deck', key: 'skS3', who: 'lulu', expr: 'shout', also: 'puff', anim: 'deck' },
  { bg: 'sky', key: 'skS4', who: 'puff', expr: 'happy', name: 'skNPuff', anim: 'fly' },
];
const ENDING = [
  { bg: 'storm', key: 'skE1', who: 'gusto', expr: 'dizzy', anim: 'fall' },
  { bg: 'dawn', key: 'skE2', anim: 'light' },
  { bg: 'dawn', key: 'skE3', who: 'lulu', expr: 'joy', also: 'puff', anim: 'light' },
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
  if ((IN.p('a') || IN.p('st') || IN.p('b')) && S.st > 12) { if (S.st < full) S.st = full; else S.fo = 1; }
  else if (S.st > full + 200) S.fo = 1;
};
G.stepStory = function () { this.stepScenes(STORY, () => { this.startIsle(); if (this.onStart) this.onStart(); }, true); };
G.stepEnding = function () { this.stepScenes(ENDING, () => { this.S.cleared = 1; this.afterGame(); }, false); };
G.drawStory = function () { this.drawScenes(STORY); };
G.drawEnding = function () { this.drawScenes(ENDING); };
G.storyLen = () => 1e9;
const face = (who, expr) => who === 'lulu' ? F.lulu(expr || 'smile') : who === 'gusto' ? F.gusto(expr || 'smug') : F.puff(expr || '');
G.drawScenes = function (list) {
  const S = this.S, sc = list[Math.min(S.sc || 0, list.length - 1)], t = S.st || 0, g = D.g;
  if (sc.fin) return this.drawFin(t);
  g.drawImage(F.scene(sc.bg), 0, 0);
  this.sceneAnim(sc, t);
  const talking = t < this.sceneFull(sc) && ((t >> 3) & 1);
  if (sc.also) { const c = face(sc.also, sc.also === 'puff' ? 'happy' : 'smile'), k = outB(k01(t, 0, 16)); g.drawImage(c, 470, 220 + Math.round((1 - k) * 260) + Math.round(Math.sin(t / 14) * 3)); }
  if (sc.who && sc.who !== 'puff') { const c = face(sc.who, talking && sc.expr === 'smile' ? 'joy' : sc.expr), k = outB(k01(t, 2, 22)); g.drawImage(c, sc.who === 'gusto' ? 440 : 30, 186 + Math.round((1 - k) * 240)); }
  if (sc.who === 'puff') { const c = F.puff(talking ? 'happy' : ''), k = outB(k01(t, 2, 22)); g.drawImage(c, 40, 240 + Math.round((1 - k) * 240) + Math.round(Math.sin(t / 10) * 4)); }
  // the text box
  const P = this.para(this.tr(sc.key), 560), n = Math.max(0, Math.floor((t - 26) * speed(this)));
  const by = 358, bh = 112;
  panel(24, by, 592, bh);
  const nm = sc.who === 'lulu' ? 'skNLulu' : sc.who === 'gusto' ? 'skNGusto' : sc.who === 'puff' ? 'skNPuff' : null;
  if (nm) {
    const NP = this.para(this.tr(nm), 400), s0 = NP.l[0] || '', w = NP.k === 'ja' ? jcan(s0, SP.ye3).lw : NP.k === 'tf' ? BB.TF.w(s0) : s0.length * 16;
    const nx = sc.who === 'gusto' ? 616 - w - 34 : 40;
    g.fillStyle = SP.ink; g.fillRect(nx - 3, by - 20, w + 30, 30); g.fillStyle = sc.who === 'gusto' ? SP.red1 : sc.who === 'lulu' ? SP.wd2 : SP.cy1; g.fillRect(nx, by - 17, w + 24, 24); g.fillStyle = SP.ye2; g.fillRect(nx, by - 17, w + 24, 2);
    this.line(NP, s0, nx + 12, by - 14, SP.ye3);
  }
  let left = n, y = by + 16 + Math.max(0, (3 - P.l.length) * LH / 2);
  for (const s of P.l) { this.line(P, s, 48, y, SP.cream, { n: left }); left -= [...s].length; y += LH; if (left <= 0 && n < plen(P)) break; }
  if (n >= plen(P) && blink(t, 4)) { const x = 592, yy = by + bh - 20 + ((t >> 3) & 1); K().disc(x, yy, 5, SP.ink); K().disc(x, yy, 4, SP.white); }
  if (t < 14) dimAll(16 - t * 16 / 14);
  if (S.fo) dimAll(S.fo * 16 / 14);
};
G.sceneAnim = function (sc, t) {
  const g = D.g;
  if (sc.anim === 'dark') {
    // the lighthouse dark; a blimp's shadow slides over the moon with the lens glinting under it
    const x = -120 + t * 1.6;
    g.globalAlpha = 0.9; const c = blimpCv(1); g.drawImage(c, Math.round(x), 60, Math.round(c.width * 0.8), Math.round(c.height * 0.8)); g.globalAlpha = 1;
    if (t % 40 < 20) sparkles(t, x + 60, 120, 30, 20, 2, 3, SP.cy4);
  } else if (sc.anim === 'pirate') {
    const c = blimpCv(1), y = 60 + Math.sin(t / 20) * 6; g.drawImage(c, Math.round(140 - c.width / 2 + 60), Math.round(y));
    if (t % 120 < 6) dimAll(3, SP.white);
  } else if (sc.anim === 'deck') {
    sparkles(t, 0, 0, 640, 300, 4, 2, SP.white);
  } else if (sc.anim === 'fly') {
    const k = outQ(k01(t, 0, 220)); drawPompom(140 + k * 360, 260 - k * 120, 1.1 - k * 0.5, false, t);
    for (let i = 1; i < 12; i++) { const kk = outQ(k01(t - i * 5, 0, 220)); D.rect(140 + kk * 360 - 80 + Math.sin(i + t * 0.2) * 3, 260 - kk * 120 + 10, 3, 3, i % 2 ? SP.white : SP.cl2); }
  } else if (sc.anim === 'fall') {
    const c = blimpCv(1), y = 40 + t * 0.6, r = Math.min(0.6, t * 0.004);
    g.save(); g.translate(260, y + 50); g.rotate(r); g.drawImage(c, -c.width / 2, -c.height / 2); g.restore();
    for (let k = 0; k < 5; k++) { const p = (t + k * 12) % 60; g.globalAlpha = 1 - p / 60; H.ell(g, 260 + Math.cos(k) * 30, y + 40 - p, 8 + p * 0.3, 6 + p * 0.2, 'st2'); g.globalAlpha = 1; }
    // the Star Lens, rising out of the falling gondola, back to the lighthouse
    const lk = k01(t, 60, 200); if (lk > 0) { const lx = 260 + lk * 80, ly = y + 70 - lk * 120; H.star(g, lx, ly, 10, 'ye3', 4, 0.35); sparkles(t, lx - 20, ly - 20, 40, 40, 3, 5, SP.ye4); }
  } else if (sc.anim === 'light') {
    drawPompom(150 + Math.sin(t / 60) * 20, 150, 0.7, true, t);
    sparkles(t, 200, 0, 300, 200, 5, 8, SP.ye4);
  }
};
G.drawFin = function (t) {
  const S = this.S, g = D.g;
  g.drawImage(F.scene('dawn'), 0, 0);
  dimAll(6);
  const k = outB(k01(t, 10, 40));
  big('THE END', 320, 60 - Math.round((1 - k) * 60), BIG('gold', 7, { a: 'c', ital: 4 }));
  drawPompom(320, 170, 0.8, true, t);
  if (t > 50) {
    D.text('FINAL SCORE', 320, 270, SP.ye2, { a: 'c', s: 2, sh: SP.ink });
    big(String(S.score || 0).padStart(9, ' '), 320, 294, BIG('cream', 3, { a: 'c' }));
    D.text('CONTINUES ' + (S.conts || 0) + '   MODE ' + String(S.gm || 'normal').toUpperCase(), 320, 334, SP.st5, { a: 'c', sh: SP.ink });
  }
  if (t > 90) {
    D.text('THE STAR LENS SHINES AGAIN!', 320, 372, SP.cy3, { a: 'c', s: 2, sh: SP.ink });
    D.text('LULU - PUFF - THE AIRSHIP POMPOM', 320, 400, SP.pk2, { a: 'c', sh: SP.ink });
    D.text('© 2026 CALMDUST', 320, 440, SP.cream, { a: 'c', sh: SP.ink });
  }
  if (t < 14) dimAll(16 - t * 16 / 14);
  if (S.fo) dimAll(S.fo * 16 / 14);
};

/* =====================================================================================================
   the island's card: the sky chart, POMPOM flying the dotted route, the island's name and its goals
   ===================================================================================================== */
G.introSfx = function (t) { if (t === 4) Chip.sfx('whoosh'); if (t === 60) Chip.sfx('stamp'); if (t === 170) Chip.sfx('whoosh'); };
G.shipOverride = function (st) {
  const S = this.S, t = S.t;
  if (S.mode === 'intro') { const k = outQ(k01(t, 120, 200)); st.ship.dy = -Math.round((1 - k) * 260); st.ship.dx = Math.round((1 - k) * -160); }
  if (S.mode === 'sail') { const k = inQ(k01(t, 30, 160)); st.ship.dy = -Math.round(k * 300); st.ship.dx = Math.round(k * 220); st.ship.hatch = t < 30 ? 2 : 0; }
};
G.drawIntro = function () {
  const S = this.S, t = S.t, g = D.g, si = S.si || 0, th = R.THEMES[si];
  if (S.tut) { if (t < 120) { dimAll(8 * (1 - k01(t, 90, 120))); big('TRAINING', 320, 180, BIG('sky', 5, { a: 'c' })); } return; }
  const out = inQ(k01(t, 150, 190));
  dimAll(8 * (1 - k01(t, 150, 200)));
  // the chart slides in, then away
  const cx = 320, cy = 214 - Math.round(out * 480) + Math.round((1 - outB(k01(t, 0, 22))) * 480), w = 440, h = 250, x = cx - w / 2, y = cy - h / 2;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.drawImage(F.scene('map'), 100, 115, 440, 250, x, y, w, h);
  // the route, dotted, from island to island
  const M = F.MAP.map(([mx, my]) => [x + (mx - 100) * w / 440, y + (my - 115) * h / 250 - 20]);
  for (let i = 0; i < M.length - 1; i++) for (let k = 0; k < 10; k++) { const f = k / 10; D.rect(M[i][0] + (M[i + 1][0] - M[i][0]) * f, M[i][1] + (M[i + 1][1] - M[i][1]) * f - Math.sin(f * Math.PI) * 12, 2, 2, i < si ? SP.red2 : SP.wd3); }
  M.forEach(([mx, my], i) => { K().disc(mx, my, 10, SP.ink); K().disc(mx, my, 9, i < si ? SP.gr3 : i === si ? SP.ye2 : SP.cream2); D.text(String(i + 1), mx, my - 3, SP.ink, { a: 'c' }); });
  // POMPOM along the route to this island
  const fk = outQ(k01(t, 10, 60)), a = M[Math.max(0, si - 1)], b = M[si], px = a[0] + (b[0] - a[0]) * fk, py = a[1] + (b[1] - a[1]) * fk - Math.sin(fk * Math.PI) * 12 - 20;
  drawPompom(px, py, 0.32, false, t);
  g.restore();
  g.fillStyle = SP.ink; g.fillRect(x - 3, y - 3, w + 6, 3); g.fillRect(x - 3, y + h, w + 6, 3); g.fillRect(x - 3, y, 3, h); g.fillRect(x + w, y, 3, h);
  // the island's name on a ribbon
  const rk = outB(k01(t, 40, 64)), ry = y - 34 + Math.round((1 - rk) * -80);
  g.fillStyle = SP.ink; g.fillRect(cx - 200, ry - 3, 400, 46); g.fillStyle = SP.red1; g.fillRect(cx - 197, ry, 394, 40); g.fillStyle = SP.red2; g.fillRect(cx - 197, ry, 394, 6);
  D.text('ISLE ' + (si + 1), cx, ry + 4, SP.ye3, { a: 'c', sh: SP.ink });
  big(th.name, cx, ry + 16, BIG('cream', th.name.length > 16 ? 2 : 3, { a: 'c' }));
  // the goals, stamped one by one
  const gy = y + h - 64;
  const gl = [['SKY TARGETS', this.need(0), SP.red3], ['WINDMILL SPINS', this.need(1), SP.mn2], ['BRIDGE SHOTS', this.need(2), SP.cy2]];
  gl.forEach(([nm, n, c], i) => {
    const kt = k01(t, 64 + i * 12, 74 + i * 12); if (kt <= 0) return;
    g.globalAlpha = kt; const yy = gy + i * 18;
    g.fillStyle = SP.ink; g.fillRect(x + 60, yy - 3, 320, 16); D.text(nm, x + 72, yy, c, { sh: SP.ink }); D.text('X ' + n, x + 368, yy, SP.white, { a: 'r', sh: SP.ink });
    g.globalAlpha = 1;
  });
  if (si === 2 || si === 4) { if (t > 110 && blink(t, 3)) D.text('WARNING: SKY PIRATE AHEAD', cx, y + h + 10, SP.red3, { a: 'c', s: 2, sh: SP.ink }); }
};

/* =====================================================================================================
   the bonus after a ball
   ===================================================================================================== */
G.bonusSfx = function (t) { if (t >= 30 && t < 30 + 4 * 18 && (t - 30) % 18 === 0) Chip.sfx('tick'); if (t === 120) Chip.sfx('bx'); if (t === 150) Chip.sfx('total'); };
G.drawBonus = function () {
  const S = this.S, T = S.tally, t = S.t, g = D.g; if (!T) return;
  dimAll(7 * k01(t, 0, 16));
  if (T.tilt) { big('TILT', 320, 170, BIG('red', 8, { a: 'c', ital: 4 })); D.text('NO BONUS', 320, 260, SP.white, { a: 'c', s: 2, sh: SP.ink }); return; }
  const kp = outB(k01(t, 4, 24)), x = 160, y = 110 + Math.round((1 - kp) * 420), w = 320, h = 240;
  panel(x, y, w, h);
  big('BONUS', 320, y + 14, BIG('gold', 4, { a: 'c', ital: 3 }));
  T.rows.forEach((r, i) => {
    const rt = 30 + i * 18; if (t < rt) return;
    const yy = y + 60 + i * 26;
    D.text(r[0], x + 20, yy, SP.cy3, { sh: SP.ink }); D.text(r[1] + ' X ' + r[2], x + 170, yy, SP.st4, { a: 'r', sh: SP.ink });
    D.text(String(r[1] * r[2]), x + w - 20, yy, SP.white, { a: 'r', sh: SP.ink });
  });
  if (t >= 120) { const yy = y + 172; g.fillStyle = SP.cy1; g.fillRect(x + 16, yy - 8, w - 32, 2); D.text('MULTIPLIER', x + 20, yy, SP.pk2, { sh: SP.ink }); big('X' + T.bx, x + w - 20, yy - 4, BIG('pink', 2, { a: 'r' })); }
  if (t >= 150) big(String(T.total), 320, y + 200, BIG('gold', 3, { a: 'c' }));
  const left = Math.max(0, S.lives - S.ballNo);
  if (t > 170) D.text(left > 0 ? 'BALLS LEFT ' + left : 'LAST BALL OVER', 320, y + h + 12, left > 0 ? SP.cream : SP.red3, { a: 'c', s: 2, sh: SP.ink });
};

/* =====================================================================================================
   SET SAIL: the ball goes up into the hatch, POMPOM casts off and climbs away; the island's tally
   ===================================================================================================== */
G.sailSfx = function (t) { if (t === 2) Chip.sfx('hatch'); if (t === 40) Chip.sfx('whoosh'); if (t >= 150 && t < 150 + 3 * 20 && (t - 150) % 20 === 0) Chip.sfx('tick'); if (t === 230) Chip.sfx('stamp'); };
G.drawSail = function () {
  const S = this.S, T = S.tally, t = S.t, g = D.g; if (!T) return;
  const kb = outB(k01(t, 30, 60));
  if (t > 20) dimAll(6 * k01(t, 100, 140));
  big('ISLE ' + (T.isle + 1) + ' CLEAR!', 320, 60 - Math.round((1 - kb) * 120), BIG('gold', 5, { a: 'c', ital: 3, fx: i => ({ dy: Math.round(Math.sin(t * 0.15 + i * 0.6) * 2) }) }));
  if (t < 140) return;
  const kp = outB(k01(t, 140, 160)), x = 150, y = 150 + Math.round((1 - kp) * 400), w = 340, h = 180;
  panel(x, y, w, h);
  D.text(R.THEMES[T.isle].name, 320, y + 14, SP.cy3, { a: 'c', s: 2, sh: SP.ink });
  const rows = [['SET SAIL BONUS', T.sail], ['NO BALL LOST', T.save || '----']];
  rows.forEach(([nm, v], i) => { if (t < 150 + i * 20) return; const yy = y + 50 + i * 26; D.text(nm, x + 20, yy, SP.st5, { sh: SP.ink }); D.text(String(v), x + w - 20, yy, v === '----' ? SP.st2 : SP.ye3, { a: 'r', s: 2, sh: SP.ink }); });
  if (t >= 200) { D.text('SCORE', x + 20, y + 120, SP.pk2, { sh: SP.ink }); big(String(S.score), x + w - 20, y + 114, BIG('cream', 3, { a: 'r' })); }
  if (t >= 230) {
    const k = k01(t, 230, 238), s = 1.8 - outB(k) * 0.8, word = T.isle >= 4 ? 'HOME!' : 'NEXT ISLE';
    g.save(); g.translate(x + w - 4, y - 2); g.rotate(-0.2); g.scale(s, s); g.globalAlpha = Math.min(1, k * 2);
    g.fillStyle = SP.cl3; g.fillRect(-56, -14, 112, 28); g.strokeStyle = SP.red2; g.lineWidth = 3; g.strokeRect(-56, -14, 112, 28); g.lineWidth = 1; g.strokeRect(-51, -9, 102, 18);
    const o = D.use(g); try { D.text(word, 0, -4, SP.red2, { a: 'c', s: 1 }); } finally { D.use(o); }
    g.restore();
  }
  const nx = T.isle < 4 ? R.THEMES[T.isle + 1] : null;
  if (t > 250 && nx) D.text('NEXT: ' + nx.name, 320, y + h + 14, SP.st5, { a: 'c', sh: SP.ink });
  if (t > 260 && blink(t)) D.text('PUSH A', 320, 456, SP.ye2, { a: 'c', s: 2, sh: SP.ink });
};

/* =====================================================================================================
   CONTINUE?: the sky pirate's blimp closing in on little POMPOM as the count runs down
   ===================================================================================================== */
G.contSfx = function (t) { if (t === 1) Chip.sfx('alarm'); };
G.drawContinue = function () {
  const S = this.S, t = S.t, g = D.g, n = Math.max(0, 9 - Math.floor(t / 60)), f = clamp(t / 600, 0, 1);
  g.drawImage(F.scene('storm'), 0, 0);
  // POMPOM, shaking, on the right; the blimp closing from the left
  drawPompom(470 + Math.sin(t * 0.6) * (n <= 3 ? 3 : 1), 230, 0.9, false, t);
  const c = blimpCv(1), bx = -60 + f * 300;
  g.drawImage(c, Math.round(bx - c.width / 2 + 60), 150 + Math.round(Math.sin(t / 18) * 4));
  // the grappling hook on its rope, reaching
  const hx = bx + 120 + f * 60, hy = 250;
  H.lineP(g, [[bx + 60, 220], [hx, hy]], 'wd3', 2); H.line(g, [hx - 6, hy - 6, hx, hy, hx - 6, hy + 6], 'mt3', 3);
  g.drawImage(F.gusto(n <= 3 ? 'laugh' : 'smug'), 10, 300);
  g.drawImage(F.lulu(n <= 3 ? 'worry' : 'shout'), 480, 300);
  big('CONTINUE?', 320, 18, BIG('gold', 4, { a: 'c', ital: 3 }));
  big(String(n), 320, 64, BIG(n <= 3 ? 'red' : 'sky', 6, { a: 'c' }));
  ['YES', 'NO'].forEach((o, i) => {
    const on = S.cs === i, x = 210 + i * 120, y = 380;
    panel(x, y, 100, 40, { bg: on ? SP.red0 : SP.ink2, rule: on ? SP.ye2 : SP.st2 });
    big(o, x + 50, y + 12, { s: 2, fill: on ? FILL.gold : [SP.st3], a: 'c', sh: SP.ink, sd: 1 });
  });
  D.text(BB.coinTxt(), 320, 456, SP.st5, { a: 'c', sh: SP.ink });
  if (BB.contN(S) >= 0 && !(window.BBSvc && BBSvc.ovOn && BBSvc.ovOn())) D.text('LEFT ' + Math.max(0, BB.contN(S)), 320, 440, SP.st5, { a: 'c', sh: SP.ink });
  if (t < 12) dimAll(16 - t * 16 / 12);
};
/* GAME OVER: the hook catches POMPOM; the blimp tows it off into the storm, the captain laughing */
G.drawOver = function () {
  const S = this.S, t = S.t, g = D.g;
  g.drawImage(F.scene('storm'), 0, 0);
  const k = inQ(k01(t, 40, 260)), bx = 240 + k * 520, by = 150 - k * 80;
  const c = blimpCv(1); g.drawImage(c, Math.round(bx - c.width / 2), Math.round(by));
  const px = bx - 40 + Math.sin(t / 9) * 6, py = by + 150 + Math.sin(t / 11) * 4;
  H.lineP(g, [[bx, by + 60], [px, py - 20]], 'wd3', 2);
  drawPompom(px, py, 0.7, false, t);
  if (t > 30 && t < 200) { const o = outB(k01(t, 30, 50)); g.drawImage(F.gusto('laugh'), 460, 300 + Math.round((1 - o) * 200)); if ((t >> 4) & 1) D.text('GA-HA-HA!', 540, 280, SP.ye3, { a: 'c', s: 2, sh: SP.ink }); }
  big('GAME OVER', 320, 26, BIG('red', 6, { a: 'c', ital: 4, fx: i => ({ dy: Math.round((1 - outB(k01(t, i * 4, 20 + i * 4))) * -100) }) }));
  if (t > 60) { D.text('SCORE ' + (S.score || 0), 320, 100, SP.white, { a: 'c', s: 2, sh: SP.ink }); D.text('ISLE ' + ((S.si || 0) + 1) + '  ' + R.THEMES[S.si || 0].name, 320, 124, SP.st5, { a: 'c', sh: SP.ink }); }
  g.drawImage(F.puff(t > 120 ? 'sad' : 'shut'), 40, 380 + Math.round(Math.sin(t / 12) * 3));
};

/* =====================================================================================================
   the name entry: painted on POMPOM's envelope
   ===================================================================================================== */
G.drawEntry = function () {
  const S = this.S, t = S.t, g = D.g;
  g.drawImage(F.scene('sky'), 0, 0);
  big('NEW RECORD!', 320, 20, BIG('gold', 5, { a: 'c', ital: 3, fx: i => ({ dy: Math.round(Math.sin(t * 0.12 + i * 0.5) * 3) }) }));
  D.text('PAINT YOUR NAME ON THE AIRSHIP', 320, 72, SP.white, { a: 'c', s: 2, sh: SP.ink });
  const x = 110, y = 110, w = 420, h = 200;
  g.fillStyle = SP.ink; g.beginPath(); g.ellipse(320, y + h / 2, w / 2 + 3, h / 2 + 3, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = SP.cream; g.beginPath(); g.ellipse(320, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill();
  g.save(); g.beginPath(); g.ellipse(320, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); g.clip();
  for (let i = -4; i <= 4; i++) { g.fillStyle = SP.red2; g.fillRect(320 + i * 50 - 6, y, 12, h); }
  g.fillStyle = SP.cream; g.fillRect(150, y + 50, 340, 100);
  g.restore();
  for (let i = 0; i < 3; i++) {
    const lx = 220 + i * 70, ly = y + 64, on = i === S.ni;
    D.rect(lx - 4, ly + 54, 56, 3, on ? SP.red2 : SP.wd3);
    big(S.name[i] || 'A', lx + 24, ly, { s: 6, fill: on ? FILL.red : [SP.wd2], a: 'c', sh: SP.cream2, sd: 2 });
    if (on && blink(t, 3)) { D.text('↑', lx + 24, ly - 18, SP.red2, { a: 'c' }); D.text('↓', lx + 24, ly + 60, SP.red2, { a: 'c' }); }
  }
  D.text('SCORE', 320, 340, SP.ink, { a: 'c' }); big(String(S.score), 320, 354, BIG('gold', 3, { a: 'c' }));
  D.text('↑↓ LETTER   A NEXT   B BACK   START OK', 320, 410, SP.ink2, { a: 'c' });
  const left = Math.max(0, Math.ceil((3600 - t) / 60)); D.text('TIME ' + left, 600, 456, left < 10 ? SP.red2 : SP.ink2, { a: 'r' });
};

/* =====================================================================================================
   the attract loop
   ===================================================================================================== */
let LOGO = null;
function logoCv() {
  if (LOGO) return LOGO;
  const w = 600, h = 170, c = BB.cv(w, h), g = c.getContext('2d');
  // a cloud under the words, the ball arcing over them
  const cl = A.bake(520, 90, gg => H.cloud(gg, 260, 56, 500, 48, 'white', 'cl3', 'cl1', 12));
  g.drawImage(cl, 40, 80);
  const o = D.use(g);
  try {
    big('SKY', 300, 6, { s: 9, fill: FILL.sky.concat([SP.cy0]), ol: SP.ink, ow: 4, ol2: SP.bl1, ow2: 3, sh: SP.ink, sd: 4, ital: 12, a: 'c', hi: SP.white });
    big('PINBALL', 300, 92, { s: 6, fill: FILL.gold, ol: SP.ink, ow: 3, ol2: SP.red1, ow2: 2, sh: SP.ink, sd: 3, ital: 9, a: 'c', hi: SP.white });
  } finally { D.use(o); }
  // a silver ball with a trail of stars, and a little airship
  const b = A.bake(30, 30, gg => { H.ell(gg, 15, 15, 12, 12, 'mt2'); H.ell(gg, 13, 13, 9, 9, 'mt3'); H.ell(gg, 10, 10, 3, 3, 'white'); });
  for (let k = 0; k < 9; k++) { const a = k / 9; H.star(g, 440 + a * 70, 30 - Math.sin(a * Math.PI) * 20 + a * 10, 3 + a * 3, k & 1 ? 'ye3' : 'white', 4, 0.4); }
  g.drawImage(b, 512, 26);
  const pp = A.bake(120, 70, gg => F.pompom(gg, 60, 22, 0.42, false));
  g.drawImage(pp, 20, 6);
  return LOGO = c;
}
G.logo = function (x, y) { const c = logoCv(); D.g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); };
G.drawTitle = function () {
  const S = this.S, t = S.t, g = D.g;
  // the first island's table, the windmill turning, lamps chasing
  const lamps = {}, ids = ['lane0', 'lane1', 'lane2', 'ramp0', 'ramp1', 'lock', 'jackpot', 'orbL0', 'orbL1', 'orbR0', 'orbR1', 'goal0', 'goal1', 'goal2', 'sail', 'bx0', 'bx1', 'bx2', 'bx3', 'bx4', 'kickL', 'kickR', 'save'];
  ids.forEach((id, i) => { lamps[id] = ((t >> 3) + i) % 6 < 2 ? 1 : 0; });
  R.draw(g, 0, { t, balls: [], fl: [{ a: TBF.REST }, { a: TBF.REST }], drop: [0, 0, 0], lamps, bump: [0, 0, 0], bumpLit: [(t >> 4) % 3 === 0, (t >> 4) % 3 === 1, (t >> 4) % 3 === 2], mill: t * 0.03, ship: { prop: (t >> 2) & 3 }, post: 1, pull: 0 });
  K().dith(0, 0, SW, 210, SP.ink, 8); K().dith(0, 210, SW, 20, SP.ink, 4);
  const kl = outB(k01(t, 10, 40)), L = logoCv();
  g.drawImage(L, 20, 6 - Math.round((1 - kl) * 220));
  if (t > 40) {
    if (this.lang === 'ja' && window.SkyJP) { const j = jcan(this.tr('skTitle'), SP.cream); g.imageSmoothingEnabled = false; g.drawImage(j, 320 - j.lw, 178, (j.lw + 2) * 2, 36); }
    else D.text('ISLANDS IN THE SKY', 320, 186, SP.cream, { a: 'c', s: 2, sh: SP.ink });
  }
  sparkles(t, 40, 10, 560, 170, 5, 4, SP.ye4);
  D.text('HI-SCORE', 320, 238, SP.pk2, { a: 'c', sh: SP.ink }); D.text(String(this.hiScore()), 320, 250, SP.white, { a: 'c', s: 2, sh: SP.ink });
  if (t > 60 && blink(t)) { K().dith(150, 292, 340, 36, SP.ink, 8); big(BB.startTxt(), 320, 300, BIG('cream', 3, { a: 'c' })); }
  K().dith(0, 452, SW, 28, SP.ink, 8);
  D.text('© 2026 CALMDUST', 320, 462, SP.cream, { a: 'c', sh: SP.ink });
  D.text(BB.coinTxt(), 628, 462, SP.st5, { a: 'r', sh: SP.ink });
};
const TBF = window.SkyTable.FLIP;
G.drawDemoBadge = function () {
  const look = BB.demo && BB.demo.looks && (BB.demo.looks.sky || BB.demo.looks._);
  if (look) BB.lowUI(D.g, 2, (w, h) => look(w, h, this.S.t), true);
};
G.drawCast = function () {
  const S = this.S, t = S.t, g = D.g, page = t < 360 ? 0 : 1, pt = t % 360;
  g.drawImage(F.scene('sky'), 0, 0); dimAll(4);
  if (page === 0) {
    big('THE CREW', 320, 20, BIG('gold', 4, { a: 'c', ital: 3 }));
    const crew = [['LULU', 'PILOT OF POMPOM', () => F.lulu(pt % 200 < 100 ? 'smile' : 'joy'), 30, 120], ['PUFF', 'CLOUD SPIRIT', () => F.puff(pt % 90 < 6 ? 'shut' : 'happy'), 265, 200], ['CAPT. GUSTO', 'THE SKY PIRATE', () => F.gusto(pt % 160 < 80 ? 'smug' : 'laugh'), 440, 120]];
    crew.forEach(([nm, role, pic, x, y], i) => {
      const k = outB(k01(pt, 10 + i * 20, 34 + i * 20)); if (k <= 0) return;
      const c = pic(); g.drawImage(c, x, y + Math.round((1 - k) * 300));
      if (k > 0.95) { D.text(nm, x + c.width / 2, 340, SP.ye3, { a: 'c', s: 2, sh: SP.ink }); D.text(role, x + c.width / 2, 362, SP.st5, { a: 'c', sh: SP.ink }); }
    });
  } else {
    big('ON THE TABLE', 320, 20, BIG('sky', 4, { a: 'c', ital: 3 }));
    const items = [['SKY TARGETS', 'DROP ALL 3: LIGHT LOCK'], ['WINDMILL', 'SPIN IT: LEFT ORBIT'], ['SKY BRIDGE', 'RAMP UP TO THE AIRSHIP'], ['3 LOCKS', 'AIRSHIP MULTIBALL'], ['SAUCER', 'MYSTERY AWARD'], ['GOALS DONE', 'SET SAIL! NEXT ISLE']];
    items.forEach(([nm, note], i) => {
      const k = outB(k01(pt, 6 + i * 12, 24 + i * 12)); if (k <= 0) return;
      const y = 80 + i * 58, x = 90 + Math.round((1 - k) * -500);
      panel(x, y, 460, 44);
      D.text(nm, x + 20, y + 10, SP.ye3, { s: 2, sh: SP.ink }); D.text(note, x + 20, y + 30, SP.st5, { sh: SP.ink });
    });
  }
  if (blink(t)) D.text(BB.startTxt(), 320, 452, SP.ye2, { a: 'c', s: 2, sh: SP.ink });
};
G.drawScores = function () {
  const S = this.S, t = S.t, g = D.g, gm = S.board || 'normal', sc = this.scores(gm);
  g.drawImage(F.scene('sky'), 0, 0); dimAll(5);
  const x = 90, y = 40, w = 460, h = 400;
  panel(x, y, w, h);
  big('TOP PILOTS', x + w / 2, y + 18, BIG('gold', 3, { a: 'c' }));
  D.text(gm.toUpperCase() + ' MODE', x + w / 2, y + 50, SP.cy3, { a: 'c' });
  sc.forEach((r, i) => {
    const k = outQ(k01(t, 8 + i * 5, 20 + i * 5)); if (k <= 0) return;
    const yy = y + 74 + i * 31, hl = S.hl && S.hl === r.n + r.s, c = hl ? (blink(t, 3) ? SP.red3 : SP.white) : i < 3 ? SP.ye3 : SP.st5;
    g.globalAlpha = k;
    D.text((i + 1) + (i === 0 ? 'ST' : i === 1 ? 'ND' : i === 2 ? 'RD' : 'TH'), x + 30, yy, c, { s: 2, sh: SP.ink });
    D.text(r.n, x + 120, yy, c, { s: 2, sh: SP.ink }); D.text(String(r.s).padStart(9, ' '), x + 380, yy, c, { s: 2, a: 'r', sh: SP.ink });
    if (r.d) D.text('I' + r.d, x + w - 24, yy + 4, SP.st3, { a: 'r' });
    g.globalAlpha = 1;
  });
  if (blink(t)) D.text(BB.startTxt(), 320, 452, SP.ye2, { a: 'c', s: 2, sh: SP.ink });
};
G.panel = panel; G.sparkles = sparkles; G.drawPompom = drawPompom; G.FILL = FILL; G.BIG = BIG;
})();
