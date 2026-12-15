/* CART RUSH — every screen around the ride (claude/bitbox-cart-spec.md §6): the title, the cast and the board (the
   attract loop with the demo ride between), the story before the first shaft, the shaft's brass plate, the shift report
   after it, TIME UP, CONTINUE? by the lamp running dry, the CAVED IN! stamp of the game over, the ending at sunrise and
   the name entry on a claim ticket. All drawn on the 640×480 board itself, in the game's palette; the words on these
   screens are arcade English in every language, the story and the lessons are in the player's language (i18n.js).
   The pictures are baked once (faces.js, the plates and lines of text here): a frame is a few drawImage calls. */
(function () {
'use strict';
const G = window.CartGame, { D, IN } = BB, A = window.CartArt, F = window.CartFaces, R = window.CartRender, W = window.CartWorld, { BP, H } = A;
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
  gold: [BP.gd4, BP.gd3, BP.gd3, BP.gd2, BP.gd1], cream: [BP.white, BP.cream, BP.cream, BP.cream2],
  fire: [BP.f5, BP.f4, BP.f3, BP.f2], red: [BP.rd3, BP.rd2, BP.rd2, BP.rd1], ice: [BP.white, BP.cr4, BP.cr3, BP.cr2], em: [BP.white, BP.em3, BP.em2, BP.em1],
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
  const gl = window.CartJP && CartJP.g; let w = 0; for (const ch of str) w += ch.charCodeAt(0) < 128 ? 8 : 16;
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
  if (this.lang === 'ja' && window.CartJP) {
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
  const bk = (w, h, fn) => { const c = BB.cv(w, h), g = c.getContext('2d'); fn(g); return A.toCanvas(A.finish(c, A.ALL, BP.ink, 1, false), w, h); };
  FX.gem = k => FX['gem_' + k] || (FX['gem_' + k] = bk(26, 26, g => A.gem(g, 13, 13, 10, k, k === 'dm' || k === 'rb' ? 'round' : '')));
  FX.rivet = bk(10, 10, g => { H.ell(g, 5, 5, 3.4, 3.4, 'fe1'); H.ell(g, 4.4, 4.4, 2, 2, 'fe4'); });
  FX.pick = bk(40, 40, g => { H.line(g, [8, 34, 30, 8], 'wd3', 4); H.line(g, [8, 34, 30, 8], 'wd4', 1.5); g.beginPath(); g.moveTo(16, 4); g.quadraticCurveTo(30, 2, 38, 14); g.lineTo(34, 14); g.quadraticCurveTo(28, 8, 18, 8); g.closePath(); H.fill(g, 'fe3'); H.line(g, [18, 5, 34, 12], 'fe5', 1); });
  FX.lamp = bk(20, 28, g => { H.rect(g, 6, 1, 8, 3, 'fe2'); H.line(g, [4, 6, 10, 1, 16, 6], 'fe2', 1.5); H.rect(g, 3, 6, 14, 16, 'fe2'); H.rect(g, 5, 8, 10, 12, 'f4'); H.rect(g, 6, 9, 4, 6, 'f5'); H.rect(g, 3, 22, 14, 4, 'fe1'); });
  return FX;
}
// a riveted iron plate, with a timber frame
function plate(x, y, w, h, o) {
  o = o || {}; const g = D.g;
  g.fillStyle = BP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6);
  g.fillStyle = o.bg || BP.fe1; g.fillRect(x, y, w, h);
  K().dith(x, y, w, h, BP.fe0, 5);
  g.fillStyle = o.rim || BP.wd3; g.fillRect(x, y, w, 3); g.fillRect(x, y + h - 3, w, 3); g.fillRect(x, y, 3, h); g.fillRect(x + w - 3, y, 3, h);
  g.fillStyle = BP.wd5; g.fillRect(x + 3, y + 3, w - 6, 1);
  for (const [cx, cy] of [[x + 9, y + 9], [x + w - 9, y + 9], [x + 9, y + h - 9], [x + w - 9, y + h - 9]]) g.drawImage(fx().rivet, cx - 5, cy - 5);
}
function sparkles(t, x, y, w, h, n, seed, col) {
  for (let i = 0; i < n; i++) {
    const p = ((t + i * 37 + seed * 11) % 60), cyc = Math.floor((t + i * 37 + seed * 11) / 60), hh = q => ((Math.imul(seed * 977 + i * 131 + cyc * 7919 + q, 2654435761) >>> 8) & 1023) / 1024;
    const sx = x + hh(1) * w, sy = y + hh(2) * h, a = p < 30 ? p / 30 : (60 - p) / 30, s = Math.round(1 + a * 3);
    D.rect(sx - s, sy, s * 2 + 1, 1, col || BP.gd3); D.rect(sx, sy - s, 1, s * 2 + 1, col || BP.gd3); if (s > 2) D.rect(sx - 1, sy - 1, 3, 3, BP.white);
  }
}
// dust falling from the roof (the quake)
function dust(t, n, seed, a) {
  const g = D.g; g.globalAlpha = a || 1;
  for (let i = 0; i < n; i++) { const hh = q => ((Math.imul(seed * 31 + i * 131 + q, 2654435761) >>> 8) & 1023) / 1024; const x = hh(1) * 640 + Math.sin(t * 0.02 + i) * 6, y = (hh(2) * 520 + t * (0.8 + hh(3) * 1.6)) % 520 - 20; D.rect(x, y, 1 + (i % 4 === 0), 1 + (i % 4 === 0), i & 1 ? BP.rk4 : BP.rk5); }
  g.globalAlpha = 1;
}
const dimAll = (lv, c) => K().dim(SW, SH, c || BP.ink, lv);

/* =====================================================================================================
   the story (before shaft 1) and the ending (after shaft 5): painted scenes with a typewriter
   ===================================================================================================== */
const STORY = [
  { bg: 'night', key: 'caS1', anim: 'quake' },
  { bg: 'office', key: 'caS2', who: 'bolt', expr: 'talk', anim: 'office' },
  { bg: 'office', key: 'caS3', who: 'nora', expr: 'shout', also: 'bolt', anim: 'office' },
  { bg: 'portal', key: 'caS4', name: 'caNBolt', anim: 'board' },
];
const ENDING = [
  { bg: 'lode', key: 'caE1', anim: 'lode' },
  { bg: 'sunrise', key: 'caE2', anim: 'fly' },
  { bg: 'office', key: 'caE3', who: 'bolt', expr: 'smile', anim: 'office' },
  { bg: 'office', key: 'caE4', who: 'nora', expr: 'gold', also: 'bolt', alsoExpr: 'smile', anim: 'badge' },
  { fin: 1 },
];
const speed = gm => gm.lang === 'ja' || gm.lang === 'zh' || gm.lang === 'ko' ? 0.45 : 1.15;
G.sceneFull = function (sc) { if (sc.fin) return 120; const P = this.para(this.tr(sc.key), 560); return 26 + Math.ceil(plen(P) / speed(this)); };
G.stepScenes = function (list, done, skip) {
  const S = this.S; S.sc = S.sc || 0; S.st = (S.st || 0) + 1;
  if (S.fo) { if (++S.fo > 14) { S.fo = 0; S.sc++; S.st = 0; Chip.sfx('page'); if (S.sc >= list.length) return done(); } return; }
  const sc = list[S.sc], full = this.sceneFull(sc);
  if (skip && IN.p('st') && S.t > 20) return done();
  if (sc.fin) { if ((S.st > 240 && (IN.p('a') || IN.p('st'))) || S.st > 1200) return done(); return; }
  if (sc.anim === 'quake' && S.st % 50 === 1) Chip.sfx('rumble');
  if (S.st < full && S.st > 26 && (S.st & 3) === 0) Chip.sfx('type');
  if ((IN.p('a') || IN.p('st')) && S.st > 12) { if (S.st < full) S.st = full; else S.fo = 1; }
  else if (S.st > full + 200) S.fo = 1;
};
G.stepStory = function () { this.stepScenes(STORY, () => { const S = this.S; S.mode = 'pre'; this.startStage(false); if (this.onStart) this.onStart(); }, true); };
G.stepEnding = function () { this.stepScenes(ENDING, () => { this.S.cleared = 1; this.afterGame(); }, false); };
G.drawStory = function () { this.drawScenes(STORY); };
G.drawEnding = function () { this.drawScenes(ENDING); };
G.drawScenes = function (list) {
  const S = this.S, sc = list[Math.min(S.sc || 0, list.length - 1)], t = S.st || 0, g = D.g;
  if (sc.fin) return this.drawFin(t);
  const shake = sc.anim === 'quake' ? Math.round(Math.sin(t * 1.3) * (t % 50 < 20 ? 3 : 0)) : 0;
  g.drawImage(F.scene(sc.bg), shake, 0);
  this.sceneAnim(sc, t);
  const talking = (who) => sc.who === who && t < this.sceneFull(sc) && ((t >> 3) & 1);
  const fpos = (who, side, k) => {
    const c = who === 'bolt' ? F.bolt(sc.who === 'bolt' ? (talking('bolt') ? 'talk' : sc.expr === 'talk' ? 'calm' : sc.expr) : sc.alsoExpr || 'calm') : F.nora(sc.expr);
    const x = who === 'bolt' ? 420 : 36, y = 160 + Math.round((1 - outB(k)) * 220);
    g.drawImage(c, x, y);
  };
  if (sc.also) fpos(sc.also, 1, k01(t, 0, 1));
  if (sc.who) fpos(sc.who, 0, k01(t, 2, 22));
  if (sc.who === 'nora') { const k = outB(k01(t, 14, 34)); g.drawImage(F.pico(t % 160 < 8 ? 'blink' : sc.expr === 'gold' || sc.expr === 'shout' ? 'sing' : ''), 186, 186 + Math.round((1 - k) * 200)); }
  if (sc.anim === 'badge') {
    const k = outB(k01(t, 30, 54)), b = F.badge();
    g.drawImage(b, 300 - 48, 90 + Math.round((1 - k) * 40) + Math.round(Math.sin(t * 0.06) * 3));
    if (k > 0.9) { const sx = 300 - 48 + ((t * 3) % 220) - 60; g.save(); g.beginPath(); g.rect(300 - 48, 90, 96, 88); g.clip(); g.globalAlpha = 0.6; g.fillStyle = BP.white; g.fillRect(sx, 80, 6, 120); g.fillRect(sx + 10, 80, 2, 120); g.restore(); }
    sparkles(t, 230, 70, 140, 130, 6, 3, BP.gd3);
  }
  // the text box: an iron plate, a name tag when someone speaks
  const P = this.para(this.tr(sc.key), 560), n = Math.max(0, Math.floor((t - 26) * speed(this)));
  const by = 358, bh = 112;
  plate(24, by, 592, bh);
  const nm = sc.who === 'bolt' ? 'caNBolt' : sc.who === 'nora' ? 'caNNora' : sc.name;
  if (nm) {
    const NP = this.para(this.tr(nm), 400), s0 = NP.l[0] || '', w = NP.k === 'ja' ? jcan(s0, BP.gd3).lw : NP.k === 'tf' ? BB.TF.w(s0) : s0.length * 16;
    const nx = sc.who === 'bolt' || sc.name ? 616 - w - 34 : 40;
    g.fillStyle = BP.ink; g.fillRect(nx - 3, by - 20, w + 30, 30); g.fillStyle = sc.who === 'nora' ? BP.rd1 : BP.wd2; g.fillRect(nx, by - 17, w + 24, 24); g.fillStyle = BP.gd2; g.fillRect(nx, by - 17, w + 24, 2);
    this.line(NP, s0, nx + 12, by - 14, BP.gd3);
  }
  let left = n, y = by + 16 + Math.max(0, (3 - P.l.length) * LH / 2);
  for (const s of P.l) { this.line(P, s, 48, y, BP.cream, { n: left }); left -= [...s].length; y += LH; if (left <= 0 && n < plen(P)) break; }
  if (n >= plen(P) && blink(t, 4)) g.drawImage(fx().gem('rb'), 578, by + bh - 30 + ((t >> 3) & 1));
  if (t < 14) dimAll(16 - t * 16 / 14);
  if (S.fo) dimAll(S.fo * 16 / 14);
};
G.sceneAnim = function (sc, t) {
  const g = D.g;
  if (sc.anim === 'quake') {
    dust(t, 70, 3);
    if (t % 50 < 18) { const k = 1 - (t % 50) / 18; for (let i = 0; i < 6; i++) { const x = 60 + i * 100 + Math.sin(i * 7) * 30, y = 120 + ((t % 50) * (6 + i)) ; D.rect(x, y, 4, 4, BP.rk3); D.rect(x + 1, y + 1, 2, 2, BP.rk5); } dimAll(Math.round(k * 2), BP.rk4); }
  } else if (sc.anim === 'office') {
    // the lamp's flame breathing
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35 + 0.08 * Math.sin(t * 0.21) + 0.04 * Math.sin(t * 0.67); g.drawImage(R.glowCv(BP.f4, 64), 291 - 70, 300 - 70, 140, 140); g.restore();
    dust(t, 10, 5, 0.5);
  } else if (sc.anim === 'board') {
    // the cart rolls to the edge, Nora in it, Pico on the rim
    const k = outQ(k01(t, 0, 120)), x = 320, y = 470 - k * 30, s = 0.95 - k * 0.15;
    const c = A.cart(Math.sin(t * 0.03) * 0.2, 0, (t * 0.02) % 1, t > 120 ? 'cheer' : '');
    g.imageSmoothingEnabled = false; g.drawImage(c, Math.round(x - A.CX * s), Math.round(y - A.CY * s), Math.round(c.width * s), Math.round(c.height * s));
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; g.drawImage(R.glowCv(BP.f5, 64), x - 26, y - 166 * s - 26, 52, 52); g.restore();
    g.drawImage(A.bird((t >> 4) & 1 ? 'sing' : '', 0), Math.round(x + 50 * s), Math.round(y - 150 * s));
  } else if (sc.anim === 'lode') {
    sparkles(t, 0, 0, 640, 440, 18, 7, BP.white); sparkles(t + 20, 0, 0, 640, 440, 10, 8, BP.gd3);
    const c = A.cart(0, 0, (t * 0.01) % 1, 'cheer'); g.drawImage(c, Math.round(320 - A.CX * 0.6), Math.round(476 - A.CY * 0.6), Math.round(c.width * 0.6), Math.round(c.height * 0.6));
  } else if (sc.anim === 'fly') {
    // No.7 sails out of the cliff in an arc toward the sun, sparks trailing
    const k = k01(t, 0, 240), x = 170 + k * 300, y = 250 - Math.sin(k * Math.PI * 0.8) * 160 + k * 40, s = 0.5 - k * 0.2;
    for (let i = 1; i < 16; i++) { const kk = k01(t - i * 3, 0, 240); D.rect(170 + kk * 300 + Math.sin(i * 2.1) * 3, 250 - Math.sin(kk * Math.PI * 0.8) * 160 + kk * 40 + 30 * s, 2, 2, i % 3 ? BP.f4 : BP.gd3); }
    const c = A.cart(0, 0, 0, 'cheer');
    g.save(); g.translate(x, y); g.rotate(-0.25 + k * 0.4); g.imageSmoothingEnabled = false; g.drawImage(c, -A.CX * s, -A.CY * s, c.width * s, c.height * s); g.restore();
  }
};
G.drawFin = function (t) {
  const S = this.S, g = D.g;
  g.drawImage(F.scene('sunrise'), 0, 0);
  K().dim(SW, SH, BP.ink, 6);
  const k = outB(k01(t, 10, 40));
  big('THE END', 320, 64 - Math.round((1 - k) * 60), BIG('gold', 7, { a: 'c', ital: 4 }));
  g.drawImage(F.badge(), 320 - 48, 150 + Math.round(Math.sin(t * 0.05) * 3));
  sparkles(t, 250, 140, 140, 110, 5, 9, BP.gd3);
  if (t > 50) {
    D.text('FINAL SCORE', 320, 270, BP.gd2, { a: 'c', s: 2, sh: BP.ink });
    big(String(S.score || 0).padStart(8, '0'), 320, 294, BIG('cream', 3, { a: 'c' }));
    D.text('GEMS ' + (S.gems || 0) + '   CONTINUES ' + (S.conts || 0) + '   MODE ' + String(S.gm || 'normal').toUpperCase(), 320, 334, BP.cream2, { a: 'c', sh: BP.ink });
  }
  if (t > 90) {
    D.text('THE BOLT MINE THANKS YOU, FOREMAN!', 320, 374, BP.gd3, { a: 'c', s: 1, sh: BP.ink });
    D.text('NORA - PICO - GRANDPA BOLT', 320, 392, BP.rd3, { a: 'c', sh: BP.ink });
    D.text('© 2026 CALMDUST', 320, 440, BP.cream, { a: 'c', sh: BP.ink });
  }
  if (t < 14) dimAll(16 - t * 16 / 14);
  if (S.fo) dimAll(S.fo * 16 / 14);
};

/* =====================================================================================================
   the shaft's brass plate: it drops on its chains, swings, the time is stamped on, it is hauled up
   ===================================================================================================== */
const ICON = ['cu', 'cr', 'f', 'ic', 'gd'];
const PCV = {};
function plateCv(si, st) {
  if (PCV[si]) return PCV[si];
  const w = 320, h = 150, c = BB.cv(w, h), g = c.getContext('2d');
  const th = ['cu', 'cr', 'rd', 'ic', 'gd'][si] || 'cu';
  const pal = { cu: ['cu1', 'cu2', 'cu3'], cr: ['cr1', 'cr2', 'cr3'], rd: ['f0', 'f1', 'f2'], ic: ['ic1', 'ic2', 'ic3'], gd: ['gd0', 'gd1', 'gd2'] }[th];
  H.rect(g, 0, 0, w, h, pal[1]); H.rect(g, 0, 0, w, 5, pal[2]); H.rect(g, 0, h - 6, w, 6, pal[0]); H.rect(g, 0, 0, 5, h, pal[2]); H.rect(g, w - 6, 0, 6, h, pal[0]);
  H.rect(g, 12, 12, w - 24, h - 24, pal[0]); H.rect(g, 14, 14, w - 28, h - 28, pal[1]);
  for (const [x, y] of [[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]]) { H.ell(g, x, y, 4, 4, 'ink2'); H.ell(g, x - 1, y - 1, 2, 2, pal[2]); }
  // the shaft's mark at the right: its ore
  const X = w - 52, Y = 76, gk = ['rb', 'cr', 'rb', 'cr', 'dm'][si] || 'rb';
  H.ell(g, X, Y, 30, 30, pal[0]); A.gem(g, X, Y, 20, gk, gk === 'dm' ? 'round' : '');
  const o = D.use(g);
  try {
    D.text('BOLT MINE', 24, 22, BP.ink2);
    D.text('SHAFT ' + (si + 1), 24, 36, BP.ink, { s: 2 });
    big(st.name, 24, 58, { s: 2, fill: [BP.cream, BP.cream2], sh: BP.ink, sd: 1 });
    D.text('TIME  ' + st.time + ' SEC', 24, 94, BP.ink2);
    D.text('STATIONS ' + (st.cps || []).length, 24, 108, BP.ink2);
    D.text('MIND THE TRACK.', 24, 124, BP.ink2);
  } finally { D.use(o); }
  return PCV[si] = A.toCanvas(A.finish(c, A.ALL, BP.ink, 1, false), w, h);
}
G.introSfx = function (t) { if (t === 2) Chip.sfx('chain'); if (t === 40) Chip.sfx('clank'); if (t === 96) Chip.sfx('stamp'); if (t === 170) Chip.sfx('chain'); };
G.drawIntro = function () {
  const S = this.S, t = S.t, g = D.g, st = this.lv.tk.st, si = S.tut ? 0 : S.si || 0;
  if (S.tut) { if (t < 100) { dimAll(8 * (1 - k01(t, 70, 100))); big('PRACTICE SPUR', 320, 180, BIG('gold', 4, { a: 'c' })); } return; }
  dimAll(7 * (1 - k01(t, 170, 206)));
  // the plate comes down on two chains, swings and settles; it is hauled up at the end
  const drop = outB(k01(t, 0, 40)), up = inQ(k01(t, 168, 200));
  const py = -170 + drop * 330 - up * 400, sw = Math.sin(t * 0.12) * Math.exp(-t * 0.02) * 0.1;
  const L = plateCv(si, st);
  g.save(); g.translate(320, py - 120); g.rotate(sw);
  for (const sd of [-1, 1]) for (let k = 0; k < 18; k++) { const x = sd * 120, y = -k * 12 + 110; g.fillStyle = BP.ink; g.fillRect(x - 4, y - 7, 8, 12); g.fillStyle = k & 1 ? BP.fe3 : BP.fe4; g.fillRect(x - 3, y - 6, 6, 10); g.fillStyle = BP.fe1; g.fillRect(x - 1, y - 4, 2, 6); }
  g.drawImage(L, -L.width / 2, 120);
  // the time stamp, thumped on
  if (t >= 96) {
    const k = outB(k01(t, 96, 104)), s = 1.8 - k * 0.8;
    g.save(); g.translate(70, 246); g.rotate(-0.12); g.scale(s, s); g.globalAlpha = Math.min(1, k * 1.4);
    g.drawImage(F.stamp('GO!', BP.rd2, 110, 56), -55, -28);
    g.restore();
  }
  g.restore();
  if (t > 30 && t < 168) { D.text('GET READY', 320, 380, (t >> 3) & 1 ? BP.gd3 : BP.cream, { a: 'c', s: 2, sh: BP.ink }); }
};

/* =====================================================================================================
   the shift report: a chalkboard at the station, the bonuses, the GOOD SHIFT stamp
   ===================================================================================================== */
const LROWS = T => [
  ['GEMS', T.gems + '/' + T.gemMax, BP.cream, 'em'], ['DIAMONDS', T.dm + '/' + T.dmMax, BP.white, 'dm'],
  ['ALL DIAMONDS', T.dmAll ? '+10000' : '----', T.dmAll ? BP.gd3 : BP.gy1], ['NO CRASH', T.flawless ? '+5000' : '----', T.flawless ? BP.gd3 : BP.gy1],
  ['TIME LEFT ' + T.sec + ' SEC', '+' + T.timeB, T.timeB ? BP.gd3 : BP.gy1],
];
G.clearSfx = function (t) { const S = this.S; if (!S.tally) return; if (t >= 60 && t < 60 + 5 * 22 && (t - 60) % 22 === 0) Chip.sfx('chalk'); if (t === 216) Chip.sfx('stamp'); };
G.drawClear = function () {
  const S = this.S, T = S.tally, t = S.t, g = D.g; if (!T) return;
  dimAll(6 * k01(t, 0, 20));
  const kb = outB(k01(t, 6, 30));
  big('SHAFT ' + ((S.si || 0) + 1), 320, 26 - Math.round((1 - kb) * 80), BIG('cream', 3, { a: 'c' }));
  big('CLEAR!', 320, 56 - Math.round((1 - kb) * 80), BIG('gold', 6, { a: 'c', ital: 3, fx: (i) => ({ dy: Math.round(Math.sin(t * 0.15 + i * 0.6) * 2) }) }));
  // the chalkboard
  const kp = outB(k01(t, 24, 46)), x = 130, y = 128 + Math.round((1 - kp) * 400), w = 380, h = 270;
  g.fillStyle = BP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = BP.wd3; g.fillRect(x, y, w, h); g.fillStyle = BP.wd5; g.fillRect(x, y, w, 2);
  g.fillStyle = BP.gr0; g.fillRect(x + 10, y + 10, w - 20, h - 20); K().dith(x + 10, y + 10, w - 20, h - 20, BP.gr1, 5);
  D.text('SHIFT REPORT', x + w / 2, y + 20, BP.cream, { a: 'c', s: 2 });
  D.text(this.lv.tk.st.name, x + w / 2, y + 40, BP.gd3, { a: 'c' });
  LROWS(T).forEach((r, i) => {
    const rt = 60 + i * 22; if (t < rt) return;
    const yy = y + 62 + i * 30, k = outQ(k01(t, rt, rt + 8));
    g.globalAlpha = k;
    if (r[3]) g.drawImage(fx().gem(r[3]), x + 22, yy - 6);
    D.text(r[0], x + 56, yy + 2, BP.cream2); D.text(r[1], x + w - 24, yy - 2, r[2], { a: 'r', s: 2 });
    g.globalAlpha = 1;
  });
  if (t >= 60 + 5 * 22) {
    const yy = y + h - 46; g.fillStyle = BP.cream2; g.fillRect(x + 24, yy - 6, w - 48, 2);
    D.text('BONUS', x + 56, yy + 4, BP.cream); D.text(String(Math.round(T.bonus * k01(t, 176, 206))), x + w - 24, yy, BP.gd3, { a: 'r', s: 2 });
  }
  if (t >= 216) {
    const k = k01(t, 216, 224), s = 1.9 - outB(k) * 0.9, word = T.dmAll && T.flawless ? 'PERFECT' : 'GOOD SHIFT';
    const stp = F.stamp(word, BP.rd2, 210, 60);
    g.save(); g.translate(x + 118, y + h - 44); g.rotate(-0.12); g.scale(s, s); g.globalAlpha = Math.min(1, k * 2); g.drawImage(stp, -105, -30); g.restore();
  }
  const nx = !S.tut && W.STAGES[(S.si || 0) + 1];
  if (t > 120 && nx) D.text('NEXT: ' + nx.name, 320, 436, BP.cream2, { a: 'c', sh: BP.ink });
  if (t > 170 && blink(t)) D.text('PUSH A', 320, 456, BP.gd2, { a: 'c', sh: BP.ink });
};

/* ---------------- TIME UP ---------------- */
G.drawTimeUp = function () {
  const S = this.S, t = S.t, g = D.g;
  dimAll(Math.min(10, t / 6));
  // the fuse reaches the stick: a flash and smoke, no bang (the dynamite is a clock)
  if (t < 24) { dimAll(Math.max(0, 10 - t), BP.f5); }
  for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 20 + (t * (1 + (i % 3))) % 140; g.globalAlpha = Math.max(0, 1 - r / 140) * 0.7; K().disc(320 + Math.cos(a) * r, 180 + Math.sin(a) * r * 0.6 - t * 0.3, 10 + (i % 4) * 4, BP.gy1); }
  g.globalAlpha = 1;
  big('TIME UP!', 320, 220, BIG('red', 6, { a: 'c', ital: 4, fx: i => ({ dy: Math.round((1 - outB(k01(t, 10 + i * 3, 26 + i * 3))) * -120) }) }));
  if (t > 50) D.text('THE SHAFT IS CAVING IN...', 320, 300, BP.cream, { a: 'c', s: 2, sh: BP.ink });
  if (t > 20) dust(t, 60, 9);
};

/* =====================================================================================================
   CONTINUE?: the desk at night, the oil lamp burning down with the count, Grandpa tapping the map
   ===================================================================================================== */
G.contSfx = function (t) { if (t === 1) Chip.sfx('bell'); };
G.drawContinue = function () {
  const S = this.S, t = S.t, g = D.g, n = Math.max(0, 9 - Math.floor(t / 60)), f = t / 600;
  g.drawImage(F.scene('desk'), 0, 0);
  // the window: the night going grey toward dawn
  const sk = [BP.nt0, BP.nt1, BP.nt1, BP.nt2, BP.nt2, BP.nt3, BP.sk1, BP.sk2, BP.sk3, BP.sk4][Math.min(9, Math.floor(f * 10))];
  g.fillStyle = sk; g.fillRect(370, 50, 220, 210); K().dith(370, 160, 220, 100, BP.ink, 6);
  D.rect(478, 50, 4, 210, BP.wd1); D.rect(370, 152, 220, 4, BP.wd1);
  // the lamp: its oil (the count) going down, the flame shrinking
  const lx = 180, ly = 240, oil = n / 9;
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.2 + oil * 0.5; g.drawImage(R.glowCv(BP.f4, 64), lx - 160, ly - 190, 320, 320); g.restore();
  D.rect(lx - 50, ly + 60, 100, 16, BP.ink); D.rect(lx - 48, ly + 62, 96, 12, BP.gd1);
  D.rect(lx - 42, ly - 10, 84, 72, BP.ink); D.rect(lx - 40, ly - 8, 80, 68, BP.ic2); D.rect(lx - 40, ly - 8 + Math.round((1 - oil) * 68), 80, Math.round(oil * 68), BP.gd2); D.rect(lx - 36, ly - 6, 6, 60, BP.ic4);
  D.rect(lx - 26, ly - 110, 52, 100, BP.ink); D.rect(lx - 24, ly - 108, 48, 96, BP.cream);
  const fl = 0.3 + oil * 0.7, fh = Math.round(46 * fl + Math.sin(t * 0.4) * 3);
  K().disc(lx, ly - 30 - fh / 2, Math.round(14 * fl), BP.f3); K().disc(lx, ly - 26 - fh / 3, Math.round(9 * fl), BP.f4); K().disc(lx, ly - 22, Math.round(5 * fl), BP.f5);
  D.rect(lx - 30, ly - 116, 60, 10, BP.fe2);
  big(String(n), lx, ly + 90, BIG(n <= 3 ? 'red' : 'gold', 5, { a: 'c' }));
  g.drawImage(F.bolt(n <= 3 ? 'stern' : (t >> 4) & 1 ? 'talk' : 'calm'), 440, 230);
  g.drawImage(F.nora(n <= 3 ? 'sad' : 'oh'), 250, 236 + Math.round(Math.sin(t * 0.1) * 2));
  big('CONTINUE?', 320, 18, BIG('gold', 4, { a: 'c', ital: 3 }));
  ['YES', 'NO'].forEach((o, i) => {
    const on = S.cs === i, x = 330 + i * 110, y = 70;
    plate(x, y, 90, 44, { bg: on ? BP.rd1 : BP.fe1 });
    big(o, x + 45, y + 14, { s: 2, fill: on ? FILL.gold : [BP.gy2], a: 'c', sh: BP.ink, sd: 1 });
    if (on) g.drawImage(fx().gem('rb'), x - 30 + ((t >> 3) & 1) * 3, y + 10);
  });
  D.text(BB.coinTxt(), 20, 456, BP.cream2, { sh: BP.ink });
  if (BB.contN(S) >= 0 && !(window.BBSvc && BBSvc.ovOn && BBSvc.ovOn())) D.text('LEFT ' + Math.max(0, BB.contN(S)), 20, 440, BP.cream2, { sh: BP.ink });
  if (t < 12) dimAll(16 - t * 16 / 12);
};

/* =====================================================================================================
   GAME OVER: the shaft fallen in, CAVED IN! stamped across the shift card
   ===================================================================================================== */
G.drawOver = function () {
  const S = this.S, t = S.t, g = D.g;
  g.drawImage(F.scene('rubble'), 0, 0);
  dust(t, 40, 13, 0.7);
  big('GAME OVER', 320, 26, BIG('fire', 6, { a: 'c', ital: 4, fx: i => ({ dy: Math.round((1 - outB(k01(t, i * 4, 20 + i * 4))) * -100) }) }));
  const k = outB(k01(t, 10, 34)), x = 190, y = 120 + Math.round((1 - k) * 360), w = 260, h = 190;
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(0.04);
  g.fillStyle = BP.ink; g.fillRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6); g.fillStyle = BP.cream; g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = BP.cream2; for (let yy = -h / 2 + 50; yy < h / 2 - 10; yy += 20) g.fillRect(-w / 2 + 12, yy, w - 24, 1);
  const o = D.use(g);
  try {
    D.text('SHIFT CARD', 0, -h / 2 + 12, BP.wd1, { a: 'c', s: 2 });
    D.text('SHAFT ' + ((S.si || 0) + 1), -w / 2 + 16, -h / 2 + 40, BP.wd2);
    D.text('SCORE ' + (S.score || 0), -w / 2 + 16, -h / 2 + 60, BP.wd2);
    D.text('GEMS  ' + (S.gems || 0), -w / 2 + 16, -h / 2 + 80, BP.wd2);
    D.text('MINER  NORA', -w / 2 + 16, -h / 2 + 100, BP.wd2);
  } finally { D.use(o); }
  g.restore();
  if (t >= 46) {
    const k2 = k01(t, 46, 54), s = 2.2 - outB(k2) * 1.2, stp = F.stamp('CAVED IN!', BP.rd2, 250, 84);
    g.save(); g.translate(320, 236); g.rotate(-0.26); g.scale(s, s); g.globalAlpha = Math.min(1, k2 * 2); g.drawImage(stp, -125, -42); g.restore();
    if (t === 46 || t === 47) dimAll(4, BP.white);
  }
  g.drawImage(F.nora('sad'), 10, 290 + Math.round((1 - outQ(k01(t, 60, 80))) * 200));
  g.drawImage(F.bolt('stern'), 450, 290 + Math.round((1 - outQ(k01(t, 70, 90))) * 200));
};

/* =====================================================================================================
   the name entry: the miner's name punched on a claim ticket
   ===================================================================================================== */
G.drawEntry = function () {
  const S = this.S, t = S.t, g = D.g;
  g.drawImage(F.scene('office'), 0, 0); dimAll(5);
  big('NEW RECORD!', 320, 24, BIG('gold', 5, { a: 'c', ital: 3, fx: i => ({ dy: Math.round(Math.sin(t * 0.12 + i * 0.5) * 3) }) }));
  D.text('STAKE YOUR CLAIM', 320, 76, BP.cream, { a: 'c', s: 2, sh: BP.ink });
  const x = 120, y = 110, w = 400, h = 230;
  g.fillStyle = BP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = BP.cream; g.fillRect(x, y, w, h);
  for (let yy = y + 12; yy < y + h; yy += 22) D.rect(x + 6, yy, 4, 4, BP.wd1);
  D.rect(x + w - 90, y + 16, 72, 72, BP.gd2); D.rect(x + w - 86, y + 20, 64, 64, BP.gd1); g.drawImage(fx().pick, x + w - 74, y + 32);
  D.text('BOLT MINE  CLAIM TICKET', x + 20, y + 20, BP.wd2); D.text('MINER:', x + 20, y + 70, BP.wd1, { s: 2 });
  for (let i = 0; i < 3; i++) {
    const lx = x + 130 + i * 64, ly = y + 60, on = i === S.ni;
    D.rect(lx - 4, ly + 54, 52, 3, on ? BP.rd2 : BP.wd2);
    big(S.name[i] || 'A', lx + 22, ly, { s: 6, fill: on ? FILL.red : [BP.wd1], a: 'c', sh: BP.cream2, sd: 2 });
    if (on && blink(t, 3)) { D.text('↑', lx + 22, ly - 18, BP.rd2, { a: 'c' }); D.text('↓', lx + 22, ly + 60, BP.rd2, { a: 'c' }); }
  }
  D.text('SCORE', x + 20, y + 160, BP.wd1); big(String(S.score).padStart(8, '0'), x + 20, y + 176, { s: 3, fill: [BP.rd2, BP.rd2, BP.rd1], a: 'l' });
  D.text('SHAFT ' + ((S.si || 0) + 1) + (S.cleared ? '  ALL CLEAR' : ''), x + w - 20, y + 190, BP.wd2, { a: 'r' });
  D.text('↑↓ LETTER   A NEXT   B BACK   START OK', 320, 360, BP.cream2, { a: 'c', sh: BP.ink });
  const left = Math.max(0, Math.ceil((3600 - t) / 60)); D.text('TIME ' + left, 600, 456, left < 10 ? BP.rd2 : BP.cream2, { a: 'r', sh: BP.ink });
  g.drawImage(F.pico(t % 120 < 6 ? 'blink' : 'sing'), 40, 390);
};

/* =====================================================================================================
   the attract loop: title (over a slow ride down the copper shaft), the cast, the board
   ===================================================================================================== */
let LOGO = null;
function logoCv() {
  if (LOGO) return LOGO;
  const w = 600, h = 200, c = BB.cv(w, h), g = c.getContext('2d'), o = D.use(g);
  try {
    // the rails swooping under the words, ties and all
    for (let k = 0; k < 48; k++) { const x = 30 + k * 11.5, y = 170 - Math.sin(k / 47 * Math.PI) * 26 + k * 0.4; H.rect(g, x - 1, y - 2, 6, 10, 'wd2'); H.rect(g, x, y - 1, 4, 3, 'wd4'); }
    for (const dy of [0, 7]) { g.beginPath(); for (let k = 0; k <= 48; k++) { const x = 30 + k * 11.5, y = 168 - Math.sin(k / 47 * Math.PI) * 26 + k * 0.4 + dy; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokeStyle = BP.ink; g.lineWidth = 4; g.stroke(); g.strokeStyle = BP.fe4; g.lineWidth = 2; g.stroke(); }
    big('CART', 300, 12, { s: 9, fill: FILL.gold.concat([BP.gd1]), ol: BP.ink, ow: 4, ol2: BP.wd1, ow2: 3, sh: BP.ink, sd: 4, ital: 14, a: 'c', hi: BP.white });
    big('RUSH!', 300, 98, { s: 7, fill: FILL.fire, ol: BP.ink, ow: 3, ol2: BP.rd0, ow2: 2, sh: BP.ink, sd: 3, ital: 12, a: 'c', hi: BP.white });
  } finally { D.use(o); }
  // speed lines off the left of RUSH, gems on the corners
  for (let k = 0; k < 5; k++) H.rect(g, 40 + k * 8, 110 + k * 12, 80 - k * 10, 4, k & 1 ? 'f3' : 'f4');
  for (const [k, x, y] of [['rb', 520, 26], ['em', 552, 50], ['cr', 70, 24], ['dm', 548, 112]]) { g.drawImage(fx().gem(k), x - 13, y - 13); }
  return LOGO = c;
}
G.logo = function (x, y) { const c = logoCv(); D.g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); };
// the title's ride: the camera rolls down shaft 1 on its own (the title's clock moves it, nothing in S)
G.titleRide = function (ctx, t, si) {
  const keep = this.S, keepLv = this.lv; let lv;
  try { this.S = { si: si || 0, t, sw: [] }; this.lv = null; lv = this.level(); } finally { this.S = keep; this.lv = keepLv; }
  const tk = lv.tk, N = tk.N, z = 20 + (t * 0.18) % Math.max(60, N - 120), i = Math.floor(z);
  const cam = { z, x: Math.sin(t * 0.004) * 0.6, y: tk.Y[i] + 2.4, hd: tk.HD[Math.min(N - 1, i + 3)], f: 380, hor: 170, roll: Math.sin(t * 0.006) * 0.03, shx: 0, shy: 0 };
  R.draw(ctx, { tk, cam, tex: lv.tex, props: window.CartProps, t, S: { t, got: {}, smash: {}, cr: {} }, air: [], head: { z: z + 4, x: 0 } });
  this._titleLv = lv;
  return cam;
};
G.drawTitle = function () {
  const S = this.S, t = S.t, g = D.g;
  this.titleRide(g, t + (S.tt || 0), 0);
  // the cart rising in from below, rocking on the rails
  const k = outQ(k01(t, 0, 60)), cx = 320, cy = 484 + (1 - k) * 220;
  const c = A.cart(Math.sin(t * 0.02) * 0.4, 0, (t * 0.03) % 1, (t % 300) < 40 ? 'cheer' : '');
  g.drawImage(c, Math.round(cx - A.CX), Math.round(cy - A.CY));
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.55; g.drawImage(R.glowCv(BP.f5, 64), cx - 24, cy - 166 - 24, 48, 48); g.restore();
  K().dith(0, 0, SW, 210, BP.ink, 7); K().dith(0, 210, SW, 20, BP.ink, 3);
  const kl = outB(k01(t, 10, 40)), L = logoCv();
  g.drawImage(L, 20, 0 - Math.round((1 - kl) * 220));
  if (t > 40) {
    if (this.lang === 'ja' && window.CartJP) { const j = jcan(this.tr('caTitle'), BP.cream); g.imageSmoothingEnabled = false; g.drawImage(j, 320 - j.lw, 188, (j.lw + 2) * 2, 36); }
    else D.text('DOWN THE BOLT MINE', 320, 194, BP.cream, { a: 'c', s: 2, sh: BP.ink });
  }
  sparkles(t, 40, 10, 560, 180, 5, 4, BP.gd3);
  D.text('HI-SCORE', 320, 226, BP.rb3, { a: 'c', sh: BP.ink }); D.text(String(this.hiScore()).padStart(8, '0'), 320, 238, BP.white, { a: 'c', s: 2, sh: BP.ink });
  if (t > 60 && blink(t)) big(BB.startTxt(), 320, 266, BIG('cream', 3, { a: 'c' }));
  D.text('© 2026 CALMDUST', 320, 462, BP.cream, { a: 'c', sh: BP.ink });
  D.text(BB.coinTxt(), 628, 462, BP.cream2, { a: 'r', sh: BP.ink });
};
G.drawDemoBadge = function () {
  const look = BB.demo && BB.demo.looks && (BB.demo.looks.cart || BB.demo.looks._);
  if (look) BB.lowUI(D.g, 2, (w, h) => look(w, h, this.S.t), true);
};
// the cast: the crew, then what is down the shafts
G.drawCast = function () {
  const S = this.S, t = S.t, g = D.g, page = t < 380 ? 0 : 1, pt = t % 380;
  g.drawImage(F.scene('night'), 0, 0); dimAll(6);
  if (page === 0) {
    big('THE NIGHT SHIFT', 320, 20, BIG('gold', 4, { a: 'c', ital: 3 }));
    const crew = [['NORA', 'MINER, AGE 14', () => F.nora(pt % 200 < 100 ? 'smile' : 'grin'), 20], ['PICO', 'CANARY, LOOKOUT', () => F.pico(pt % 90 < 6 ? 'blink' : pt % 60 < 30 ? 'sing' : ''), 270], ['GRANDPA BOLT', 'OLD FOREMAN', () => F.bolt(pt % 160 < 20 ? 'talk' : 'calm'), 436]];
    crew.forEach(([nm, role, pic, x], i) => {
      const k = outB(k01(pt, 10 + i * 20, 34 + i * 20)); if (k <= 0) return;
      const c = pic(), y = i === 1 ? 210 : 110;
      g.drawImage(c, x, y + Math.round((1 - k) * 300));
      if (k > 0.95) { const bw = Math.max(nm.length * 16, role.length * 8) + 20; g.fillStyle = 'rgba(12,8,6,0.78)'; g.fillRect(Math.round(x + c.width / 2 - bw / 2), 334, bw, 42); D.text(nm, x + c.width / 2, 340, BP.gd3, { a: 'c', s: 2, sh: BP.ink }); D.text(role, x + c.width / 2, 362, BP.cream2, { a: 'c', sh: BP.ink }); }
    });
  } else {
    big('DOWN THE LINE', 320, 20, BIG('fire', 4, { a: 'c', ital: 3 }));
    const PR = window.CartProps;
    const items = [['RUBY 100', 'EMERALD 200', PR.item.rb], ['SAPPHIRE 300', 'CHAIN = X2..X5', PR.item.cr], ['DIAMOND 1000', 'FILLS RUSH', PR.item.dm], ['WATCH', '+3 SEC', PR.item.tm], ['ROCK', 'JUMP: A', PR.rock(0)], ['BEAM', 'DUCK: ↓', PR.beam('copper', 3)], ['BATS', 'DUCK: ↓', PR.bat[0]], ['BROKEN TRACK', 'JUMP: A', PR.shard[0]]];
    items.forEach(([nm, note, sp], i) => {
      const k = outB(k01(pt, 6 + i * 12, 24 + i * 12)); if (k <= 0 || !sp) return;
      const col = i & 1, row = i >> 1, x = 60 + col * 300, y = 88 + row * 90;
      let m = sp; for (const q of sp.m || []) if (q.h >= 34) m = q;
      if (!m.cv) m.cv = A.toCanvas(m.d, m.w, m.h);
      K().disc(x + 40, y + 36, 38 * k, BP.ink); K().disc(x + 40, y + 36, 36 * k, BP.rk2); K().disc(x + 40, y + 34, 32 * k, BP.rk3);
      const s = clamp(Math.round(64 / Math.max(m.w, m.h) * 2) / 2, 0.5, 4) * k;
      g.drawImage(m.cv, Math.round(x + 40 - m.w * s / 2), Math.round(y + 36 - m.h * s / 2 + Math.sin(pt * 0.08 + i) * 2), Math.round(m.w * s), Math.round(m.h * s));
      if (k > 0.95) { D.text(nm, x + 90, y + 22, BP.gd3, { s: 2, sh: BP.ink }); D.text(note, x + 90, y + 44, BP.cream2, { sh: BP.ink }); }
    });
  }
  if (blink(t)) D.text(BB.startTxt(), 320, 452, BP.gd2, { a: 'c', s: 2, sh: BP.ink });
};
// the board: the best miners, chalked up at the pithead
G.drawScores = function () {
  const S = this.S, t = S.t, g = D.g, gm = S.board || 'normal', sc = this.scores(gm);
  g.drawImage(F.scene('office'), 0, 0); dimAll(6);
  const x = 90, y = 40, w = 460, h = 400;
  g.fillStyle = BP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = BP.wd3; g.fillRect(x, y, w, h);
  g.fillStyle = BP.gr0; g.fillRect(x + 10, y + 10, w - 20, h - 20); K().dith(x + 10, y + 10, w - 20, h - 20, BP.gr1, 5);
  big('BEST MINERS', x + w / 2, y + 22, { s: 3, fill: [BP.cream, BP.cream2], a: 'c', sh: BP.ink, sd: 1 });
  D.text(gm.toUpperCase() + ' MODE', x + w / 2, y + 54, BP.gd3, { a: 'c', s: 1 });
  sc.forEach((r, i) => {
    const k = outQ(k01(t, 8 + i * 5, 20 + i * 5)); if (k <= 0) return;
    const yy = y + 76 + i * 31, hl = S.hl && S.hl === r.n + r.s, c = hl ? (blink(t, 3) ? BP.rd3 : BP.white) : i < 3 ? BP.gd3 : BP.cream;
    g.globalAlpha = k;
    D.text((i + 1) + (i === 0 ? 'ST' : i === 1 ? 'ND' : i === 2 ? 'RD' : 'TH'), x + 30, yy, c, { s: 2 });
    D.text(r.n, x + 120, yy, c, { s: 2 }); D.text(String(r.s).padStart(8, ' '), x + 330, yy, c, { s: 2, a: 'r' });
    if (r.d) D.text('S' + r.d, x + w - 30, yy + 4, BP.cream2, { a: 'r' });
    if (i < 3) g.drawImage(fx().gem(['dm', 'rb', 'em'][i]), x + 4, yy - 6);
    g.globalAlpha = 1;
  });
  if (blink(t)) D.text(BB.startTxt(), 320, 452, BP.gd2, { a: 'c', s: 2, sh: BP.ink });
};
})();
