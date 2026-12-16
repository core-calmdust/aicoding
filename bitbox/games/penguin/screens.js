/* PENGUIN SLIDER — every screen around the run (claude/bitbox-penguin-spec.md §6): the title (over a slow slide down the
   summit), the cast and the board (the attract loop with the demo run between), the story at the top of the canyon, the
   course card, the finish tally, CAUGHT!, CONTINUE? (an ice block thawing), GAME OVER, the ending in the bay at sunset
   and the name entry carved in the snow. All drawn on the 640×480 board in the game's palette; the screens' words are
   arcade English in every language, the story and the lessons are in the player's language (i18n.js).
   The backdrops of the scenes are the game's own 3D picture of a course, rendered once and kept. */
(function () {
'use strict';
const G = window.PenguinGame, { D, IN } = BB, A = window.PenguinArt, F = window.PenguinFaces, R = window.PenguinRender, W = window.PenguinWorld, { BP, H } = A;
const K = () => window.BBCard;
const SW = 640, SH = 480;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const k01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const outB = x => { const c = 1.70158; x -= 1; return 1 + x * x * ((c + 1) * x + c); };
const outQ = x => 1 - (1 - x) * (1 - x);
const inQ = x => x * x;
for (const h of Object.values(BP)) if (!BB.RGB[h]) BB.RGB[h] = A.hex(h);
const big = (s, x, y, o) => K().big(s, x, y, o);
const FILL = {
  ice: [BP.white, BP.ic6, BP.ic5, BP.ic4, BP.ic3], gold: [BP.ye3, BP.ye3, BP.ye2, BP.ye2, BP.ye1], cream: [BP.white, BP.sn4, BP.sn4, BP.sn3],
  red: [BP.rd4, BP.rd3, BP.rd2, BP.rd1], fish: [BP.fs3, BP.fs3, BP.fs2, BP.fs1], sunset: [BP.ss5, BP.ss4, BP.ss3, BP.ss2],
};
const BIG = (fill, s, o) => Object.assign({ s, fill: FILL[fill] || fill, ol: BP.ink, ow: Math.max(1, s >> 1), sh: BP.ink, sd: Math.max(1, s >> 1) }, o || {});
const blink = (t, p) => ((t >> (p || 4)) & 1) === 0;

/* ---------------- words in the player's language ---------------- */
G.tr = function (k) { const L = this.i18n || {}; return ((L[this.lang] || {})[k]) || ((L.en || {})[k]) || k; };
const NOHEAD = '、。，．,.！？!?：:；;）)」』】〉》”’ーっゃゅょァィゥェォッャュョぁぃぅぇぉ…・';
const JLC = new Map();
function jcan(str, col) {
  const key = str + '\u0001' + col; let c = JLC.get(key); if (c) return c;
  if (JLC.size > 64) JLC.clear();
  const gl = window.PenguinJP && PenguinJP.g; let w = 0; for (const ch of str) w += ch.charCodeAt(0) < 128 ? 8 : 16;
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
G.jcan = jcan;
const PC = new Map();
G.para = function (str, maxW) {
  const key = this.lang + '\u0001' + maxW + '\u0001' + str; let r = PC.get(key); if (r) return r;
  if (PC.size > 48) PC.clear();
  if (this.lang === 'ja' && window.PenguinJP) {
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
  else D.text(s.toUpperCase(), x0, y + 1, col, { s: 2, sh: BP.ink });
  if (clip != null) g.restore();
};
const LH = 24;
const plen = P => P.l.reduce((n, s) => n + [...s].length, 0);

/* ---------------- shared pieces ---------------- */
let FX = null;
function fx() {
  if (FX) return FX;
  const mk = (w, h, fn) => { const c = BB.cv(w, h), g = c.getContext('2d'); fn(g); return A.toCanvas(A.finish(c, Object.values(BP), BP.ink, 1), w, h); };
  FX = {};
  FX.fish = mk(30, 16, g => { H.ell(g, 13, 8, 10, 5.5, 'fs2'); H.ell(g, 12, 6.5, 7, 2.6, 'fs3'); H.poly(g, [22, 8, 29, 2, 28, 14], 'fs1'); H.ell(g, 7, 7, 1.6, 1.6, 'ink'); });
  FX.gfish = mk(30, 16, g => { H.ell(g, 13, 8, 10, 5.5, 'gd2'); H.ell(g, 12, 6.5, 7, 2.6, 'gd3'); H.poly(g, [22, 8, 29, 2, 28, 14], 'gd1'); H.ell(g, 7, 7, 1.6, 1.6, 'ink'); });
  FX.flake = mk(18, 18, g => { for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; H.line(g, [9, 9, 9 + Math.cos(a) * 7.5, 9 + Math.sin(a) * 7.5], 'ic6', 2); } H.ell(g, 9, 9, 2, 2, 'white'); });
  FX.flag = mk(20, 26, g => { H.rect(g, 3, 2, 2.5, 23, 'wd2'); H.poly(g, [5, 3, 19, 7, 5, 12], 'rd2'); H.poly(g, [5, 3, 14, 5.5, 5, 7], 'rd3'); });
  return FX;
}
// a panel of frosted ice: a deep blue glass, a white rim, frost at the corners
function panel(x, y, w, h, o) {
  o = o || {}; const g = D.g;
  g.fillStyle = BP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6);
  g.fillStyle = o.bg || BP.ic1; g.fillRect(x, y, w, h);
  K().dith(x, y, w, h, o.bg2 || BP.ic0, 7);
  g.fillStyle = BP.ic4; g.fillRect(x, y, w, 2); g.fillRect(x, y, 2, h);
  g.fillStyle = BP.ic2; g.fillRect(x, y + h - 2, w, 2); g.fillRect(x + w - 2, y, 2, h);
  g.fillStyle = BP.ic6; g.fillRect(x + 2, y + 2, w - 4, 1);
  // frost: little crystals in the corners
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) g.drawImage(fx().flake, cx - 9, cy - 9);
}
function sparkles(t, x, y, w, h, n, seed, col) {
  for (let i = 0; i < n; i++) {
    const p = ((t + i * 37 + seed * 11) % 60), cyc = Math.floor((t + i * 37 + seed * 11) / 60), hh = q => ((Math.imul(seed * 977 + i * 131 + cyc * 7919 + q, 2654435761) >>> 8) & 1023) / 1024;
    const sx = x + hh(1) * w, sy = y + hh(2) * h, a = p < 30 ? p / 30 : (60 - p) / 30, s = Math.round(1 + a * 3);
    D.rect(sx - s, sy, s * 2 + 1, 1, col || BP.ic6); D.rect(sx, sy - s, 1, s * 2 + 1, col || BP.ic6); if (s > 2) D.rect(sx - 1, sy - 1, 3, 3, BP.white);
  }
}
// falling snow over a screen
function snowfall(t, n, sp) {
  for (let k = 0; k < n; k++) {
    const hh = q => ((Math.imul(k * 7 + q, 2654435761) >>> 8) & 1023) / 1024, s = hh(3) < 0.3 ? 3 : 2;
    const x = (hh(1) * 700 + Math.sin(t * 0.02 + k) * 16 + t * 0.3 * (sp || 1)) % 660 - 10, y = (hh(2) * 520 + t * (0.6 + hh(4) * 0.9) * (sp || 1)) % 500 - 10;
    D.rect(Math.round(x), Math.round(y), s, s, hh(5) < 0.5 ? BP.white : BP.sn4);
  }
}
const dimAll = (lv, c) => K().dim(SW, SH, c || BP.ink, lv);
// a backdrop darkened smoothly (the dither of dimAll is for fades: over a busy picture it turns to noise)
const shade = (a, c) => { const g = D.g; g.fillStyle = c || 'rgba(6,12,34,' + a + ')'; g.fillRect(0, 0, SW, SH); };
G.shade = shade;

/* ---------------- a course in 3D, as a backdrop ---------------- */
// the game's own picture of course si seen from z (a few frames' worth of work: kept per view)
const VIEW = new Map();
G.courseView = function (si, z, o) {
  o = o || {};
  const key = si + '|' + z + '|' + (o.x || 0) + '|' + (o.up || 0) + '|' + (o.t || 0);
  let c = VIEW.get(key); if (c) return c;
  if (VIEW.size > 10) VIEW.clear();
  const lv = this.levelOf(si), tk = lv.tk, i = Math.max(0, Math.min(tk.N - 2, Math.floor(z)));
  c = BB.cv(SW, SH); const g = c.getContext('2d'), keep = D.use(g);
  try {
    const cam = { z, x: o.x || 0, y: tk.Y[Math.min(tk.N - 1, i + 4)] + (o.up || 4.2), hd: tk.HD[Math.min(tk.N - 1, i + 3)], f: 380, hor: o.hor || 150, shor: 186, roll: o.roll || 0, shx: 0, shy: 0 };
    R.draw(g, { tk, cam, props: lv.props, tex: lv.tex, wall: lv.wall, roof: lv.roof, t: o.t || 0, S: { t: o.t || 0, got: [] }, air: [], shadows: [] });
  } finally { D.use(keep); }
  VIEW.set(key, c); return c;
};
// the course for a picture (the attract screens have no run of their own)
G.levelOf = function (si) {
  const keep = this.S; let lv;
  try { this.S = { si, t: 0 }; lv = this.level(); } finally { this.S = keep; }
  return lv;
};
// the title's slide: the camera glides down the summit on its own clock
G.titleRun = function (ctx, t) {
  const lv = this.levelOf(0), tk = lv.tk, N = tk.N, z = 90 + (t * 0.22) % Math.max(60, N - 200), i = Math.floor(z);
  const gy = z0 => { const j = Math.max(0, Math.min(N - 2, Math.floor(z0))), f = z0 - j; return tk.Y[j] + (tk.Y[j + 1] - tk.Y[j]) * f; };
  const cam = { z, x: Math.sin(t * 0.004) * 1.8, y: gy(z + 4) + 3.6, hd: tk.HD[Math.min(N - 1, i + 3)], f: 380, hor: 150, shor: 186, roll: Math.sin(t * 0.006) * 0.04, shx: 0, shy: 0 };
  R.draw(ctx, { tk, cam, props: lv.props, tex: lv.tex, wall: lv.wall, roof: lv.roof, t, S: { t, got: [] }, air: [], shadows: [] });
};

/* =====================================================================================================
   the story (at the top of the canyon) and the ending (in the bay at sunset)
   ===================================================================================================== */
const STORY = [
  { bg: [0, 8, { up: 5.4 }], key: 'pgS1', anim: 'colony' },
  { bg: [0, 8, { up: 5.4 }], key: 'pgS2', who: 'norda', expr: 'talk', also: 'pino', alsoExpr: 'oh', anim: 'flakes' },
  { bg: [0, 8, { up: 5.4 }], key: 'pgS3', who: 'kai', expr: 'talk', anim: 'avalanche' },
  { bg: [0, 30, { up: 3.2 }], key: 'pgS4', who: 'pino', expr: 'grit', anim: 'ready' },
];
const ENDING = [
  { bg: [4, -1, { up: 6, hor: 170 }], key: 'pgE1', anim: 'splash' },
  { bg: [4, -1, { up: 6, hor: 170 }], key: 'pgE2', who: 'norda', expr: 'smile', also: 'pino', alsoExpr: 'joy', anim: 'bay' },
  { bg: [4, -1, { up: 6, hor: 170 }], key: 'pgE3', who: 'kai', expr: 'grin', anim: 'gfish' },
  { bg: [4, -1, { up: 6, hor: 170 }], key: 'pgE4', who: 'pino', expr: 'joy', anim: 'bay' },
  { fin: 1 },
];
const speed = gm => gm.lang === 'ja' || gm.lang === 'zh' || gm.lang === 'zh-TW' || gm.lang === 'ko' ? 0.45 : 1.15;
G.sceneFull = function (sc) { if (sc.fin) return 120; const P = this.para(this.tr(sc.key), 540); return 26 + Math.ceil(plen(P) / speed(this)); };
G.storyLen = function () { return 1e9; };
G.endLen = function () { return 1e9; };
G.stepScenes = function (list, done, skip) {
  const S = this.S; S.sc = S.sc || 0; S.st = (S.st || 0) + 1;
  if (S.fo) { if (++S.fo > 14) { S.fo = 0; S.sc++; S.st = 0; Chip.sfx('page'); if (S.sc >= list.length) return done(); } return; }
  const sc = list[S.sc], full = this.sceneFull(sc);
  if (skip && IN.p('st') && S.t > 20) return done();
  if (sc.fin) { if ((S.st > 240 && (IN.p('a') || IN.p('st'))) || S.st > 1200) return done(); return; }
  if (sc.anim === 'avalanche' && S.st === 20) Chip.sfx('rumble');
  if (sc.anim === 'avalanche' && S.st % 24 === 0 && S.st > 30) Chip.sfx('rumble');
  if (sc.anim === 'splash' && S.st === 36) Chip.sfx('splash');
  if (S.st < full && S.st > 26 && (S.st & 3) === 0) Chip.sfx('type');
  if ((IN.p('a') || IN.p('st')) && S.st > 12) { if (S.st < full) S.st = full; else S.fo = 1; }
  else if (S.st > full + 220) S.fo = 1;
};
G.stepStory = function () {
  this.stepScenes(STORY, () => { this.startStage(false); if (this.onStart) this.onStart(); }, true);
};
G.stepEnding = function () {
  this.stepScenes(ENDING, () => { this.S.cleared = 1; this.afterGame(); }, false);
};
G.drawStory = function () { this.drawScenes(STORY); };
G.drawEnding = function () { this.drawScenes(ENDING); };
G.sceneBg = function (b) {
  const [si, z, o] = b; const tk = this.levelOf(si).tk;
  return this.courseView(si, z < 0 ? Math.max(4, tk.goal - 18) : z, o);
};
G.drawScenes = function (list) {
  const S = this.S, sc = list[Math.min(S.sc || 0, list.length - 1)], t = S.st || 0, g = D.g;
  if (sc.fin) return this.drawFin(t);
  const shake = sc.anim === 'avalanche' && t > 20 ? Math.round(Math.sin(t * 1.7) * Math.min(4, (t - 20) / 10)) : 0;
  g.drawImage(this.sceneBg(sc.bg), shake, 0);
  this.sceneAnim(sc, t);
  // the faces, sliding up into place behind the text box
  const face = (who, ex) => who === 'norda' ? F.norda(ex) : who === 'kai' ? F.kai(ex) : F.pino(ex);
  const talking = sc.who && t < this.sceneFull(sc) && ((t >> 3) & 1);
  const fpos = (who, ex, right, k) => {
    let e = ex; if (talking && who === sc.who && ex === 'talk') e = 'calm'; if (talking && who === sc.who && who === 'pino' && ex === 'grit') e = 'shout';
    const c = face(who, e), x = right ? 620 - c.width : 20, y = 360 - c.height + 20 + Math.round((1 - outB(k)) * 260);
    g.drawImage(c, x, y);
  };
  if (sc.also) fpos(sc.also, sc.alsoExpr, sc.who === 'pino', k01(t, 0, 16));
  if (sc.who) fpos(sc.who, sc.expr, sc.who !== 'pino', k01(t, 2, 22));
  // the text box
  const P = this.para(this.tr(sc.key), 540), n = Math.max(0, Math.floor((t - 26) * speed(this)));
  const by = 358, bh = 112;
  panel(24, by, 592, bh);
  const nm = sc.who === 'norda' ? 'pgNNorda' : sc.who === 'kai' ? 'pgNKai' : sc.who === 'pino' ? 'pgNPino' : null;
  if (nm) {
    const NP = this.para(this.tr(nm), 400), s0 = NP.l[0] || '', w = NP.k === 'ja' ? jcan(s0, BP.ye3).lw : NP.k === 'tf' ? BB.TF.w(s0) : s0.length * 16;
    const nx = sc.who !== 'pino' ? 616 - w - 34 : 40;
    g.fillStyle = BP.ink; g.fillRect(nx - 3, by - 20, w + 30, 30); g.fillStyle = sc.who === 'pino' ? BP.rd1 : sc.who === 'kai' ? BP.bu1 : BP.gn1; g.fillRect(nx, by - 17, w + 24, 24); g.fillStyle = BP.ye2; g.fillRect(nx, by - 17, w + 24, 2);
    this.line(NP, s0, nx + 12, by - 14, BP.ye3);
  }
  let left = n, y = by + 16 + Math.max(0, (3 - P.l.length) * LH / 2);
  for (const s of P.l) { this.line(P, s, 50, y, BP.sn4, { n: left }); left -= [...s].length; y += LH; if (left <= 0 && n < plen(P)) break; }
  if (n >= plen(P) && blink(t, 4)) g.drawImage(fx().fish, 578, by + bh - 26 + ((t >> 3) & 1));
  if (t < 14) dimAll(16 - t * 16 / 14);
  if (S.fo) dimAll(S.fo * 16 / 14);
};
// a crowd of little penguins (the colony), waddling or waving; f: 0 front, 1 waving, 2 from behind
function colony(g, t, n, y0, f) {
  const L = [];
  for (let i = 0; i < n; i++) { const hh = q => ((Math.imul(i * 13 + q, 2654435761) >>> 8) & 1023) / 1024; L.push([hh(2), hh(3), i, hh(4)]); }
  L.sort((a, b) => a[1] - b[1]);
  for (const [hx, hy, i, hv] of L) {
    const x = 30 + hx * 580, y = y0 + hy * 40 - Math.abs(Math.sin(t * 0.12 + i)) * 2, fr = f === 1 ? (((t >> 3) + i) & 1) : f;
    g.drawImage(F.mini(i, fr), Math.round(x - 13), Math.round(y - 32));
  }
}
G.sceneAnim = function (sc, t) {
  const g = D.g;
  if (sc.anim === 'colony') {
    // the colony at the top, setting off one by one down the slope (from behind, sliding away, smaller and smaller)
    for (let k = 0; k < 6; k++) {
      const p = ((t * 0.8 + k * 50) % 300) / 300, x = 320 + Math.sin(k * 2.1) * 140 * (1 - p), y = 300 - p * 120, c = A.pino(Math.sin(k + t * 0.05) * 0.4, (t * 0.07 + k * 0.3) % 1, 'slide', 0, 0), s = 0.55 * (1 - p * 0.8);
      g.drawImage(c, Math.round(x - A.PX * s), Math.round(y - A.PY * s), Math.round(c.width * s), Math.round(c.height * s));
    }
    colony(g, t, 14, 300, 2);
    snowfall(t, 30, 0.6);
  } else if (sc.anim === 'flakes') {
    snowfall(t, 40, 0.8);
    // the glacier groaning: a crack running across the top of the picture
    const k = k01(t, 40, 120); if (k > 0) { g.strokeStyle = BP.ic0; g.lineWidth = 3; g.beginPath(); for (let x = 0; x < 640 * k; x += 16) g.lineTo(x, 60 + Math.sin(x * 0.13) * 8 + ((x / 16) & 1) * 6); g.stroke(); }
  } else if (sc.anim === 'avalanche') {
    // the white wall boiling up behind (the game's own avalanche, rising), the edges throbbing red
    this.drawAvalanche(g, 0.15 + outQ(k01(t, 10, 200)) * 0.5);
  } else if (sc.anim === 'ready') {
    // the colony's last ones waving him off at the start line
    colony(g, t, 10, 296, 1);
    snowfall(t, 24, 1);
  } else if (sc.anim === 'splash' || sc.anim === 'bay' || sc.anim === 'gfish') {
    // the bay: the colony bobbing in the sea, the evening light glittering on the water
    sparkles(t, 0, 250, 640, 120, 10, 5, BP.ss5);
    for (let i = 0; i < 14; i++) {
      const hh = q => ((Math.imul(i * 11 + q, 2654435761) >>> 8) & 1023) / 1024, x = 30 + hh(1) * 580, y = 260 + hh(2) * 70 + Math.sin(t * 0.08 + i) * 2, s = 0.8 + hh(3) * 0.6;
      const m = F.mini(i, sc.anim === 'bay' && (i % 3 === 0) ? 1 : 0); g.save(); g.beginPath(); g.rect(x - 16, y - 40, 32, 26 + 14); g.clip(); g.drawImage(m, Math.round(x - 13), Math.round(y - 22)); g.restore();
      D.rect(Math.round(x - 12 * s), Math.round(y + 2), Math.round(24 * s), 2, BP.sea3); D.rect(Math.round(x - 8 * s), Math.round(y + 5), Math.round(16 * s), 1, BP.ss4);
    }
    if (sc.anim === 'splash') {
      const k = k01(t, 0, 36), px = 320, py = 80 + inQ(k) * 230;
      if (t < 36) { const c = A.pino(0, (t * 0.1) % 1, 'air', 0, 4); g.drawImage(c, Math.round(px - A.PX), Math.round(py - A.PY)); }
      else for (let i = 0; i < 26; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 25), p = (t - 36) * (2.4 + (i % 4)), d = p - 0.04 * p * p; if (d > 0) D.rect(Math.round(px + Math.cos(a) * d * 1.4), Math.round(310 + Math.sin(a) * d), 4, 4, i & 1 ? BP.white : BP.sea3); }
    }
    if (sc.anim === 'gfish') {
      // Kai's golden fish, tumbling down from the sky
      const y = Math.min(250, -20 + t * 2.4), c = fx().gfish;
      g.save(); g.translate(300, y); g.rotate(t * 0.2); g.drawImage(c, -15, -8); g.restore();
      if (y >= 250) sparkles(t, 260, 220, 80, 60, 5, 6, BP.gd3);
    }
  }
};
// THE END
G.drawFin = function (t) {
  const S = this.S, g = D.g;
  g.drawImage(this.sceneBg(ENDING[0].bg), 0, 0);
  this.sceneAnim({ anim: 'bay' }, t + 400);
  shade(0.35);
  const k = outB(k01(t, 10, 40));
  big('THE END', 320, 60 - Math.round((1 - k) * 60), BIG('sunset', 7, { a: 'c', ital: 4 }));
  const c = F.pino('joy'); g.drawImage(c, 320 - c.width / 2, 120 + Math.round(Math.sin(t * 0.06) * 3));
  sparkles(t, 220, 120, 200, 200, 5, 9, BP.ye3);
  if (t > 50) {
    D.text('FINAL SCORE', 320, 300, BP.ss4, { a: 'c', s: 2, sh: BP.ink });
    big(String(S.score || 0).padStart(8, '0'), 320, 322, BIG('cream', 3, { a: 'c' }));
    D.text('CONTINUES ' + (S.conts || 0) + '   MODE ' + String(S.gm || 'normal').toUpperCase(), 320, 360, BP.sn3, { a: 'c', sh: BP.ink });
  }
  if (t > 90) {
    D.text('THANK YOU FOR SLIDING WITH PINO!', 320, 392, BP.ic5, { a: 'c', s: 1, sh: BP.ink });
    D.text('PINO - GRANNY NORDA - KAI', 320, 408, BP.ss4, { a: 'c', sh: BP.ink });
    D.text('© 2026 CALMDUST', 320, 444, BP.sn4, { a: 'c', sh: BP.ink });
  }
  if (t < 14) dimAll(16 - t * 16 / 14);
  if (S.fo) dimAll(S.fo * 16 / 14);
};

/* =====================================================================================================
   the course card: a frosted plate slides in with the course and its line, the course drawn as a map, 3-2-1
   ===================================================================================================== */
const MAPC = {};
function mapCv(si, tk) {
  if (MAPC[si]) return MAPC[si];
  // the run seen from above: the heading integrated, scaled into a strip 240×60, the checkpoints and the finish
  const w = 240, h = 64, c = BB.cv(w, h), g = c.getContext('2d'), pts = [];
  let x = 0, y = 0; for (let i = 0; i < tk.goal; i += 4) { pts.push([x, y]); x += Math.cos(tk.HD[i]) * 4; y += Math.sin(tk.HD[i]) * 4; }
  let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  const sx = (w - 16) / Math.max(1, x), sy = Math.min(sx * 3, (h - 20) / Math.max(1, y1 - y0));
  const P = p => [8 + p[0] * sx, h / 2 + (p[1] - (y0 + y1) / 2) * sy];
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [col, lw] of [[BP.ink, 9], [BP.sn2, 6], [BP.white, 3]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.forEach((p, i) => { const q = P(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.stroke(); }
  // the crevasses as blue ticks
  for (const cr of tk.cre) { const q = P(pts[Math.min(pts.length - 1, Math.round(cr.i / 4))]); g.fillStyle = BP.ic2; g.fillRect(q[0] - 1, q[1] - 4, 3, 8); }
  tk.cps.forEach(cp => { const q = P(pts[Math.min(pts.length - 1, Math.round(cp / 4))]); g.fillStyle = BP.ink; g.fillRect(q[0] - 3, q[1] - 7, 7, 14); g.fillStyle = BP.ye2; g.fillRect(q[0] - 2, q[1] - 6, 5, 12); });
  const e = P(pts[pts.length - 1]); g.fillStyle = BP.rd2; g.fillRect(e[0] - 4, e[1] - 4, 8, 8);
  return MAPC[si] = c;
}
G.introSfx = function (t) { const S = this.S; if (S.tut) return; if (t === 4) Chip.sfx('whoosh'); if (t === 120 || t === 150 || t === 180) Chip.sfx('tick'); };
G.drawIntro = function () {
  const S = this.S, t = S.t, g = D.g, tk = this.lv.tk, st = tk.st, si = S.tut ? 5 : S.si || 0;
  if (S.tut) { if (t < 40) big('SLIDING SCHOOL', 320, 180, BIG('ice', 4, { a: 'c' })); return; }
  // the plate
  const kin = outB(k01(t, 0, 22)), kout = inQ(k01(t, 104, 124)), x = 70 + Math.round((1 - kin) * -640) + Math.round(kout * 700), y = 100, w = 500, h = 196;
  if (kout < 1) {
    panel(x, y, w, h);
    D.text('COURSE ' + (si + 1) + ' / ' + W.STAGES.length, x + 20, y + 16, BP.ic5, { s: 2, sh: BP.ink });
    big(st.name, x + w / 2, y + 44, BIG('ice', 4, { a: 'c', ital: 3 }));
    D.text(st.sub || '', x + w / 2, y + 88, BP.ye2, { a: 'c', s: 2, sh: BP.ink });
    g.drawImage(mapCv(si, tk), x + 20, y + 116);
    D.text('LENGTH ' + Math.round(tk.goal * 2 / 100) / 10 + ' KM', x + 280, y + 124, BP.sn3, { sh: BP.ink });
    D.text('FISH ' + tk.fish.length, x + 280, y + 140, BP.fs3, { sh: BP.ink });
    D.text('CHECKPOINTS ' + tk.cps.length, x + 280, y + 156, BP.ye2, { sh: BP.ink });
    D.text('THE AVALANCHE IS BEHIND YOU', x + 280, y + 172, BP.rd3, { sh: BP.ink });
  }
  // 3, 2, 1
  if (t >= 120 && t < 210) {
    const n = 3 - Math.floor((t - 120) / 30), k = ((t - 120) % 30) / 30, s = Math.round(9 - outQ(Math.min(1, k * 3)) * 3);
    g.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1;
    big(String(n), 320, 160 - s * 4, BIG(n === 1 ? 'red' : 'gold', s, { a: 'c' }));
    g.globalAlpha = 1;
  }
};

/* =====================================================================================================
   the finish: the tally on an ice board, the bonuses, the rank flag
   ===================================================================================================== */
const ROWS = T => [
  ['FISH', T.fish + '/' + T.fishMax, BP.fs3], ['FLIPS', 'x ' + T.flips, BP.ye2],
  ['AVALANCHE GAP ' + T.gapM + 'M', '+' + T.gapB, T.gapB ? BP.white : BP.sn1],
  ['PLACE ' + (T.place ? G.ord(T.place) : '-'), T.placeB ? '+' + T.placeB : '----', T.placeB ? BP.ye3 : BP.sn1],
  ['ALL THE FISH', T.all ? '+10000' : '----', T.all ? BP.ye3 : BP.sn1], ['NO MISS', T.clean ? '+5000' : '----', T.clean ? BP.ye3 : BP.sn1],
];
const RANK = T => { const f = T.fish / Math.max(1, T.fishMax); return T.all && T.clean && T.place === 1 ? 'S' : f > 0.8 && T.gapM > 40 && T.place <= 3 ? 'A' : f > 0.6 ? 'B' : 'C'; };
G.drawClear = function () {
  const S = this.S, T = S.tally, t = S.t, g = D.g; if (!T || t < 60) return;
  const tt = t - 60;
  shade(0.4 * k01(tt, 0, 20));
  const kb = outB(k01(tt, 4, 26));
  big('COURSE ' + ((S.si || 0) + 1), 320, 28 - Math.round((1 - kb) * 80), BIG('ice', 3, { a: 'c' }));
  big(S.si === 4 ? 'SPLASHDOWN!' : 'FINISH!', 320, 58 - Math.round((1 - kb) * 80), BIG('gold', 5, { a: 'c', ital: 3, fx: i => ({ dy: Math.round(Math.sin(t * 0.15 + i * 0.6) * 2) }) }));
  const kp = outB(k01(tt, 20, 40)), x = 120, y = 112 + Math.round((1 - kp) * 400), w = 400, h = 276;
  panel(x, y, w, h);
  D.text(this.lv.tk.st.name, x + w / 2, y + 14, BP.ic5, { a: 'c', s: 2, sh: BP.ink });
  ROWS(T).forEach((r, i) => {
    const rt = 44 + i * 16; if (tt < rt) return;
    const yy = y + 44 + i * 29; g.globalAlpha = outQ(k01(tt, rt, rt + 8));
    if (i === 0) g.drawImage(fx().fish, x + 18, yy - 2);
    D.text(r[0], x + 56, yy + 2, BP.sn4, { sh: BP.ink }); D.text(r[1], x + w - 20, yy - 2, r[2], { a: 'r', s: 2, sh: BP.ink });
    g.globalAlpha = 1;
  });
  if (tt >= 44 + 6 * 16) {
    const yy = y + h - 36; D.rect(x + 16, yy - 8, w - 32, 2, BP.ic4);
    D.text('BONUS', x + 56, yy + 4, BP.ye2, { sh: BP.ink }); D.text(String(Math.round(T.bonus * k01(tt, 140, 166))), x + w - 20, yy, BP.ye3, { a: 'r', s: 2, sh: BP.ink });
  }
  // the rank: a flag stuck into the snow
  if (tt >= 172) {
    const k = outB(k01(tt, 172, 186)), r = RANK(T), fx0 = x + w + 34, fy = y + 70;
    g.save(); g.translate(fx0, fy + Math.round((1 - k) * -120)); g.rotate(-0.1);
    D.rect(-2, -40, 4, 80, BP.wd2); D.rect(2, -40, 48, 34, r === 'S' ? BP.ye2 : r === 'A' ? BP.rd2 : BP.bu1); D.rect(2, -40, 48, 3, BP.white);
    const o = D.use(g); try { big(r, 26, -36, BIG(r === 'S' ? 'red' : 'cream', 3, { a: 'c' })); } finally { D.use(o); }
    g.restore();
  }
  const nx = !S.tut && W.STAGES[(S.si || 0) + 1];
  if (tt > 120 && nx) D.text('NEXT: ' + nx.name, 320, 420, BP.sn4, { a: 'c', sh: BP.ink });
  if (tt > 110 && blink(t)) D.text('PUSH A', 320, 444, BP.ye2, { a: 'c', s: 2, sh: BP.ink });
};
G.clearSfx = function (t) { const tt = t - 60; for (let i = 0; i < 6; i++) if (tt === 44 + i * 16) Chip.sfx('tick'); if (tt === 172) Chip.sfx('stamp'); };
G.drawCaught = function () {};

/* =====================================================================================================
   CONTINUE?: Pino frozen in an ice block that thaws as the count runs down
   ===================================================================================================== */
G.drawContinue = function () {
  const S = this.S, t = S.t, g = D.g, n = Math.max(0, 9 - Math.floor(t / 60)), f = clamp(t / 600, 0, 1);
  g.drawImage(this.courseView(0, 8, { up: 5.4 }), 0, 0); shade(0.55);
  snowfall(t, 36, 0.8);
  big('CONTINUE?', 320, 18, BIG('ice', 5, { a: 'c', ital: 3 }));
  // the ice block, Pino inside it (shivering), cracks spreading as it counts down
  const bx = 220, by = 90, bw = 200, bh = 210, c = F.pino(n <= 3 ? 'sad' : 'oh'), sh = n <= 3 ? Math.round(Math.sin(t * 1.3)) : 0;
  g.drawImage(c, bx + bw / 2 - c.width / 2 + sh, by + 4);
  g.save(); g.globalAlpha = 0.55 - f * 0.25; g.fillStyle = BP.ic4; g.fillRect(bx, by, bw, bh); g.restore();
  g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip(); g.globalAlpha = 0.35; g.fillStyle = BP.white; for (const [o, w2] of [[30, 26], [70, 8], [150, 14]]) { g.beginPath(); g.moveTo(bx + o, by); g.lineTo(bx + o + w2, by); g.lineTo(bx + o + w2 - 120, by + bh); g.lineTo(bx + o - 120, by + bh); g.closePath(); g.fill(); } g.restore();
  D.rect(bx, by, bw, 3, BP.ic6); D.rect(bx, by, 3, bh, BP.ic6); D.rect(bx + bw - 3, by, 3, bh, BP.ic2); D.rect(bx, by + bh - 3, bw, 3, BP.ic2);
  D.rect(bx + 14, by + 12, 6, 60, BP.white); D.rect(bx + 26, by + 12, 3, 36, BP.white);
  g.strokeStyle = BP.ic0; g.lineWidth = 2;
  for (let k = 0; k < Math.floor(f * 8); k++) { const hh = q => ((Math.imul(k * 3 + q, 2654435761) >>> 8) & 1023) / 1024; g.beginPath(); let x = bx + hh(1) * bw, y = by + hh(2) * bh; g.moveTo(x, y); for (let s = 0; s < 4; s++) { x += (hh(3 + s) - 0.5) * 50; y += (hh(7 + s) - 0.5) * 50; g.lineTo(clamp(x, bx, bx + bw), clamp(y, by, by + bh)); } g.stroke(); }
  // drips
  for (let k = 0; k < 5; k++) { const y = by + bh + ((t * 1.5 + k * 30) % 60); D.rect(bx + 20 + k * 40, y, 3, 5, BP.ic5); }
  big(String(n), 320, 312, BIG(n <= 3 ? 'red' : 'gold', 6, { a: 'c' }));
  ['YES', 'NO'].forEach((o, i) => {
    const on = S.cs === i, x = 200 + i * 150, y = 384;
    panel(x, y, 100, 40, { bg: on ? BP.ic2 : BP.ink2, bg2: on ? BP.ic1 : BP.ink });
    big(o, x + 50, y + 12, { s: 2, fill: on ? FILL.gold : [BP.sn1], a: 'c', sh: BP.ink, sd: 1 });
    if (on) g.drawImage(fx().fish, x - 36 + ((t >> 3) & 1) * 3, y + 12);
  });
  D.text(BB.coinTxt(), 20, 456, BP.sn3, { sh: BP.ink });
  if (BB.contN(S) >= 0 && !(window.BBSvc && BBSvc.ovOn && BBSvc.ovOn())) D.text('LEFT ' + Math.max(0, BB.contN(S)), 20, 440, BP.sn3, { sh: BP.ink });
  if (t < 12) dimAll(16 - t * 16 / 12);
};

/* =====================================================================================================
   GAME OVER: the snow settles; Pino's goggles on top of the drift
   ===================================================================================================== */
G.drawOver = function () {
  const S = this.S, t = S.t, g = D.g;
  g.drawImage(this.courseView(0, 8, { up: 5.4 }), 0, 0); shade(0.62);
  // the drift rising from the bottom
  const k = outQ(k01(t, 0, 60)), top = 480 - k * 170;
  g.fillStyle = BP.sn3; g.beginPath(); g.moveTo(0, 480); for (let x = 0; x <= 640; x += 20) g.lineTo(x, top + Math.sin(x * 0.02) * 18 + Math.sin(x * 0.07) * 6); g.lineTo(640, 480); g.closePath(); g.fill();
  g.fillStyle = BP.sn4; g.beginPath(); g.moveTo(0, 480); for (let x = 0; x <= 640; x += 20) g.lineTo(x, top + 14 + Math.sin(x * 0.02) * 18 + Math.sin(x * 0.07) * 6); g.lineTo(640, 480); g.closePath(); g.fill();
  // the goggles, then a flipper waving out of the snow
  if (t > 60) {
    const gx = 320, gy = top - 4 + Math.sin(320 * 0.02) * 18;
    D.rect(gx - 30, gy - 3, 60, 5, BP.wd1); for (const dx of [-14, 14]) { K().disc(gx + dx, gy, 12, BP.gl1); K().disc(gx + dx, gy, 9, BP.ln1); D.rect(gx + dx - 4, gy - 4, 3, 2, BP.ln2); }
    if (t > 120) { const w = Math.sin(t * 0.25) * 0.4; g.save(); g.translate(gx + 60, gy + 10); g.rotate(-0.4 + w); D.rect(-5, -34, 10, 34, BP.pg1); D.rect(-3, -30, 4, 20, BP.pg3); g.restore(); }
  }
  snowfall(t, 50, 0.6);
  big('GAME OVER', 320, 120, BIG('ice', 7, { a: 'c', ital: 4, fx: i => ({ dy: Math.round((1 - outB(k01(t, i * 4, 20 + i * 4))) * -140) }) }));
  if (t > 40) {
    D.text('COURSE ' + ((S.si || 0) + 1) + '  ' + (W.STAGES[S.si || 0] || {}).name, 320, 200, BP.sn4, { a: 'c', s: 2, sh: BP.ink });
    D.text('SCORE ' + (S.score || 0), 320, 226, BP.ye2, { a: 'c', s: 2, sh: BP.ink });
  }
};

/* =====================================================================================================
   the name entry: the letters stamped into the snow by Pino's feet
   ===================================================================================================== */
G.drawEntry = function () {
  const S = this.S, t = S.t, g = D.g;
  g.drawImage(this.courseView(0, 30, { up: 3.2 }), 0, 0); shade(0.5);
  big('NEW RECORD!', 320, 24, BIG('gold', 5, { a: 'c', ital: 3, fx: i => ({ dy: Math.round(Math.sin(t * 0.12 + i * 0.5) * 3) }) }));
  D.text('WRITE YOUR NAME IN THE SNOW', 320, 76, BP.sn4, { a: 'c', s: 2, sh: BP.ink });
  const x = 120, y = 110, w = 400, h = 230;
  panel(x, y, w, h, { bg: BP.sn3, bg2: BP.sn2 });
  for (let i = 0; i < 3; i++) {
    const lx = x + 100 + i * 80, ly = y + 48, on = i === S.ni;
    D.rect(lx - 8, ly + 58, 60, 3, on ? BP.rd2 : BP.sn1);
    big(S.name[i] || 'A', lx + 22, ly, { s: 7, fill: on ? [BP.ic2, BP.ic1] : [BP.sn1, BP.sn0], a: 'c', sh: BP.white, sd: 2 });
    if (on && blink(t, 3)) { D.text('↑', lx + 22, ly - 18, BP.rd2, { a: 'c' }); D.text('↓', lx + 22, ly + 66, BP.rd2, { a: 'c' }); }
  }
  D.text('SCORE', x + 24, y + 170, BP.ic1); big(String(S.score).padStart(8, '0'), x + 24, y + 186, { s: 3, fill: [BP.rd2, BP.rd2, BP.rd1], a: 'l' });
  D.text('COURSE ' + ((S.si || 0) + 1) + (S.cleared ? '  ALL CLEAR' : ''), x + w - 24, y + 196, BP.ic1, { a: 'r' });
  D.text('↑↓ LETTER   A NEXT   B BACK', 320, 360, BP.sn4, { a: 'c', sh: BP.ink });
  const c = A.pino(Math.sin(t * 0.1) * 0.3, (t * 0.05) % 1, 'cheer', 0, 0); g.drawImage(c, 10, 470 - A.PY - 30);
  BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
};

/* =====================================================================================================
   the attract loop: title (over a slow slide down the summit), the cast, the board
   ===================================================================================================== */
let LOGO = null;
function logoCv() {
  if (LOGO) return LOGO;
  const w = 600, h = 210, c = BB.cv(w, h), g = c.getContext('2d'), o = D.use(g);
  try {
    // a speed trail of snow sweeping under the words
    for (let k = 0; k < 46; k++) { const x = 30 + k * 12, y = 176 - Math.sin(k / 46 * Math.PI) * 20 + k * 0.4; g.fillStyle = k % 3 ? BP.sn4 : BP.ic5; g.fillRect(x, y, 7 - (k % 3) * 2, 5 - (k % 3)); }
    big('PENGUIN', 300, 22, { s: 9, fill: FILL.ice.concat([BP.ic2]), ol: BP.ink, ow: 4, ol2: BP.ic1, ow2: 3, sh: BP.ink, sd: 4, ital: 14, a: 'c', hi: BP.white });
    big('SLIDER', 300, 112, { s: 7, fill: FILL.red, ol: BP.ink, ow: 3, ol2: BP.rd0, ow2: 2, sh: BP.ink, sd: 3, ital: 12, a: 'c', hi: BP.white });
  } finally { D.use(o); }
  // icicles hanging under PENGUIN, a fish leaping over the I
  g.fillStyle = BP.ic6; for (let k = 0; k < 9; k++) { const x = 80 + k * 52 + (k % 3) * 6, l = 8 + (k * 7) % 12; g.beginPath(); g.moveTo(x - 4, 96); g.lineTo(x + 4, 96); g.lineTo(x, 96 + l); g.closePath(); g.fill(); }
  g.save(); g.translate(470, 26); g.rotate(-0.5); g.drawImage(fx().fish, -15, -8); g.restore();
  g.drawImage(fx().flake, 70, 6); g.drawImage(fx().flake, 540, 120);
  return LOGO = c;
}
G.logo = function (x, y) { const c = logoCv(); D.g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); };
G.drawTitle = function () {
  const S = this.S, t = S.t, g = D.g;
  this.titleRun(g, t + (S.tt || 0));
  // Pino sliding in from below, weaving
  const k = outQ(k01(t, 0, 60)), lean = Math.cos(t * 0.03) * 0.8, px = 320 + Math.sin(t * 0.03) * 70, py = 420 + (1 - k) * 140;
  for (let i = 1; i < 12; i++) D.rect(320 + Math.sin(t * 0.03 - i * 0.1) * 70 + (Math.random() - 0.5) * 6, py + i * 4, 3, 3, BP.white);
  const c = A.pino(lean, (t * 0.06) % 1, 'slide', 0, 0); g.drawImage(c, Math.round(px - A.PX), Math.round(py - A.PY));
  { const gr = g.createLinearGradient(0, 0, 0, 290); gr.addColorStop(0, 'rgba(6,12,34,0.72)'); gr.addColorStop(0.7, 'rgba(6,12,34,0.5)'); gr.addColorStop(1, 'rgba(6,12,34,0)'); g.fillStyle = gr; g.fillRect(0, 0, SW, 290); }
  const kl = outB(k01(t, 10, 40)), L = logoCv();
  g.drawImage(L, 20, 5 - Math.round((1 - kl) * 230));
  if (t > 40) {
    if (this.lang === 'ja' && window.PenguinJP) { const j = jcan(this.tr('pgTitle'), BP.ye3); g.fillStyle = BP.rd1; g.fillRect(320 - j.lw / 2 - 14, 205, j.lw + 28, 24); g.fillStyle = BP.ink; g.fillRect(320 - j.lw / 2 - 14, 229, j.lw + 28, 2); g.drawImage(j, Math.round(320 - j.lw / 2), 209); }
    else D.text('A RACE AGAINST THE AVALANCHE', 320, 212, BP.sn4, { a: 'c', s: 2, sh: BP.ink });
  }
  sparkles(t, 40, 10, 560, 190, 5, 4, BP.ic6);
  D.text('HI-SCORE', 320, 250, BP.pk2, { a: 'c', sh: BP.ink }); D.text(String(this.hiScore()).padStart(8, '0'), 320, 262, BP.white, { a: 'c', s: 2, sh: BP.ink });
  if (t > 60 && blink(t)) big(BB.startTxt(), 320, 304, BIG('cream', 3, { a: 'c' }));
  D.text('© 2026 CALMDUST', 320, 462, BP.sn4, { a: 'c', sh: BP.ink });
  D.text(BB.coinTxt(), 628, 462, BP.sn3, { a: 'r', sh: BP.ink });
};
G.drawDemoBadge = function () {
  const look = BB.demo && BB.demo.looks && (BB.demo.looks.penguin || BB.demo.looks._);
  if (look) BB.lowUI(D.g, 2, (w, h) => look(w, h, this.S.t), true);
};
G.pinoHead = function () { return F.headDazed(); };
G.pinoIcon = function () { return F.icon(); };
// the cast: the colony, then what is on the slope
G.drawCast = function () {
  const S = this.S, t = S.t, g = D.g, page = t < 360 ? 0 : 1, pt = t % 360;
  g.drawImage(this.courseView(0, 8, { up: 5.4 }), 0, 0); shade(0.5);
  snowfall(t, 24, 0.5);
  if (page === 0) {
    big('THE COLONY', 320, 18, BIG('ice', 4, { a: 'c', ital: 3 }));
    const crew = [['PINO', 'THE SLIDER', () => F.pino(pt % 200 < 100 ? 'smile' : 'joy'), 12], ['GRANNY NORDA', 'THE ELDER', () => F.norda(pt % 160 < 20 ? 'talk' : 'calm'), 222], ['KAI', 'THE LOOKOUT', () => F.kai(pt % 120 < 60 ? 'calm' : 'grin'), 412]];
    crew.forEach(([nm, role, pic, x], i) => {
      const k = outB(k01(pt, 10 + i * 20, 34 + i * 20)); if (k <= 0) return;
      const c = pic(), y = 100;
      g.drawImage(c, x, y + Math.round((1 - k) * 300));
      if (k > 0.95) { D.text(nm, x + c.width / 2, 328, BP.ye3, { a: 'c', s: 2, sh: BP.ink }); D.text(role, x + c.width / 2, 350, BP.sn3, { a: 'c', sh: BP.ink }); }
    });
  } else {
    big('ON THE SLOPE', 320, 18, BIG('fish', 4, { a: 'c', ital: 3 }));
    const PR = this.levelOf(0).props;
    const items = [['FISH', 'MEAL + DASH', PR.fish && PR.fish[0]], ['GOLDEN FISH', 'BIG MEAL', PR.gfish && PR.gfish[0]], ['SEAL', 'BOING! A SPRING', PR.seal && PR.seal[0]], ['KICKER', 'A: BIG AIR + FLIP', PR.flag && PR.flag[0] && PR.flag[0][0]], ['ROCK', 'AVOID', PR.rock && PR.rock[0]], ['WALRUS', 'AVOID', PR.walrus && PR.walrus[0]], ['SNOWBALL', 'DODGE', PR.snowball && PR.snowball[0]], ['CREVASSE', 'A: JUMP!', PR.sign && PR.sign.jump]];
    items.forEach(([nm, note, sp], i) => {
      const k = outB(k01(pt, 6 + i * 12, 24 + i * 12)); if (k <= 0 || !sp) return;
      const col = i & 1, row = i >> 1, x = 50 + col * 300, y = 84 + row * 90;
      let m = sp; if (sp.m) for (const q of sp.m) if (q.h >= 34) m = q;
      if (!m.cv) m.cv = A.toCanvas(m.d, m.w, m.h);
      K().disc(x + 40, y + 36, 38 * k, BP.ink); K().disc(x + 40, y + 36, 36 * k, BP.ic2); K().disc(x + 40, y + 34, 32 * k, BP.ic4);
      const s = clamp(Math.round(64 / Math.max(m.w, m.h) * 2) / 2, 0.5, 4) * k;
      g.drawImage(m.cv, Math.round(x + 40 - m.w * s / 2), Math.round(y + 36 - m.h * s / 2 + Math.sin(pt * 0.08 + i) * 2), Math.round(m.w * s), Math.round(m.h * s));
      if (k > 0.95) { D.text(nm, x + 90, y + 22, BP.ye3, { s: 2, sh: BP.ink }); D.text(note, x + 90, y + 44, BP.sn3, { sh: BP.ink }); }
    });
  }
  if (blink(t)) D.text(BB.startTxt(), 320, 452, BP.ye2, { a: 'c', s: 2, sh: BP.ink });
};
// the board: the fastest bellies, on an ice slab
G.drawScores = function () {
  const S = this.S, t = S.t, g = D.g, gm = S.board || 'normal', sc = this.scores(gm);
  g.drawImage(this.courseView(0, 30, { up: 3.2 }), 0, 0); shade(0.45);
  const x = 90, y = 40, w = 460, h = 400;
  panel(x, y, w, h);
  big('FASTEST BELLIES', x + w / 2, y + 20, BIG('ice', 3, { a: 'c' }));
  D.text(gm.toUpperCase() + ' MODE', x + w / 2, y + 54, BP.ye2, { a: 'c', sh: BP.ink });
  sc.forEach((r, i) => {
    const k = outQ(k01(t, 8 + i * 5, 20 + i * 5)); if (k <= 0) return;
    const yy = y + 76 + i * 31, hl = S.hl && S.hl === r.n + r.s, c = hl ? (blink(t, 3) ? BP.rd3 : BP.white) : i < 3 ? BP.ye3 : BP.sn4;
    g.globalAlpha = k;
    D.text((i + 1) + (i === 0 ? 'ST' : i === 1 ? 'ND' : i === 2 ? 'RD' : 'TH'), x + 36, yy, c, { s: 2, sh: BP.ink });
    D.text(r.n, x + 126, yy, c, { s: 2, sh: BP.ink }); D.text(String(r.s).padStart(8, ' '), x + 336, yy, c, { s: 2, a: 'r', sh: BP.ink });
    if (r.d) D.text('C' + r.d, x + w - 30, yy + 4, BP.sn2, { a: 'r', sh: BP.ink });
    if (i < 3) g.drawImage(i === 0 ? fx().gfish : fx().fish, x + 6, yy);
    g.globalAlpha = 1;
  });
  if (blink(t)) D.text(BB.startTxt(), 320, 452, BP.ye2, { a: 'c', s: 2, sh: BP.ink });
};
})();
