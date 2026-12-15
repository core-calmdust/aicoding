/* GHOST TAXI — every screen around the drive (claude/bitbox-taxi-spec.md §6): the title (over OLD MOTH driving itself
   down LANTERN ROW), the cast and the board (the attract loop, with the demo drive between), the story before the first
   district, the dispatch ticket of each district, the meter's receipt after it, TIME UP, CONTINUE? at the office,
   the trip sheet stamped LATE! for the game over, the ending at the clock tower and the name entry on a licence plate.
   All drawn on the 640×480 board itself, in the game's palette; the words on these screens are arcade English in
   every language, the story and the lessons are in the player's language (i18n.js). Pictures are baked once
   (faces.js, the tickets and lines of text here): a frame is a few drawImage calls. */
(function () {
'use strict';
const G = window.TaxiGame, { D, IN } = BB, A = window.TaxiArt, F = window.TaxiFaces, R = window.TaxiRender, PR = window.TaxiProps, TW = window.TaxiTown, { TP, H } = A;
const K = () => window.BBCard;
const SW = 640, SH = 480;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const k01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const outB = x => { const c = 1.70158; x -= 1; return 1 + x * x * ((c + 1) * x + c); };
const outQ = x => 1 - (1 - x) * (1 - x);
const inQ = x => x * x;
const big = (s, x, y, o) => K().big(s, x, y, o);
const FILL = {
  gold: [TP.gd3, TP.gd3, TP.gd2, TP.gd2, TP.gd1], cream: [TP.white, TP.cream, TP.cream, TP.cream2], cab: [TP.cb5, TP.cb4, TP.cb4, TP.cb3, TP.cb2],
  ghost: [TP.gh5, TP.gh3, TP.gh3, TP.gh2], red: [TP.rd5, TP.rd4, TP.rd4, TP.rd3], violet: [TP.vi5, TP.vi4, TP.vi4, TP.vi3],
};
const BIG = (fill, s, o) => Object.assign({ s, fill: FILL[fill] || fill, ol: TP.ink, ow: Math.max(1, s >> 1), sh: TP.ink, sd: Math.max(1, s >> 1) }, o || {});
const blink = (t, p) => ((t >> (p || 4)) & 1) === 0;

/* ---------------- words in the player's language ---------------- */
G.tr = function (k) { const L = this.i18n || {}; return ((L[this.lang] || {})[k]) || ((L.en || {})[k]) || k; };
const NOHEAD = '、。，．,.！？!?：:；;）)」』】〉》”’ーっゃゅょァィゥェォッャュョぁぃぅぇぉ…・';
const JLC = new Map();
function jcan(str, col) {
  const key = str + '\u0001' + col; let c = JLC.get(key); if (c) return c;
  if (JLC.size > 64) JLC.clear();
  const gl = window.TaxiJP && TaxiJP.g; let w = 0; for (const ch of str) w += ch.charCodeAt(0) < 128 ? 8 : 16;
  c = BB.cv(w + 2, 18); const g = c.getContext('2d'); let x = 0;
  for (const ch of str) {
    const half = ch.charCodeAt(0) < 128, hx = gl && gl[ch];
    if (hx) for (const [cc, dx] of [[TP.ink, 1], [col, 0]]) {
      g.fillStyle = cc;
      for (let r = 0; r < 16; r++) { const b = parseInt(hx.substr(r * 4, 4), 16); if (b) for (let q = 0; q < 16; q++) if (b & (0x8000 >> q)) g.fillRect(x + q + dx, r + dx, 1, 1); }
    }
    x += half ? 8 : 16;
  }
  c.lw = w; JLC.set(key, c); return c;
}
const PC = new Map();
G.para = function (str, maxW) {
  const key = this.lang + '\u0001' + maxW + '\u0001' + str; let r = PC.get(key); if (r) return r;
  if (PC.size > 48) PC.clear();
  if (this.lang === 'ja' && window.TaxiJP) {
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
  else D.text(s.toUpperCase(), x0, y + 1, col, { s: 2, sh: TP.ink });
  if (clip != null) g.restore();
};
const LH = 24;
const plen = P => P.l.reduce((n, s) => n + [...s].length, 0);

/* ---------------- shared pieces ---------------- */
// a dashboard panel: dark violet glass, a cab-chequer rule along the top and the bottom
function panel(x, y, w, h, o) {
  o = o || {}; const g = D.g;
  g.fillStyle = TP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6);
  g.fillStyle = o.bg || TP.vi0; g.fillRect(x, y, w, h);
  K().dith(x, y, w, h, TP.sky0, 5);
  for (let xx = x; xx < x + w; xx += 6) { const c = ((xx - x) / 6) & 1; D.rect(xx, y, Math.min(6, x + w - xx), 3, c ? TP.ink : TP.cb4); D.rect(xx, y + h - 3, Math.min(6, x + w - xx), 3, c ? TP.cb4 : TP.ink); }
  g.fillStyle = TP.cb2; g.fillRect(x, y + 3, w, 1); g.fillRect(x, y + h - 4, w, 1);
}
// little sparkles of ghost-light
function sparkles(t, x, y, w, h, n, seed, col) {
  for (let i = 0; i < n; i++) {
    const p = ((t + i * 37 + seed * 11) % 60), cyc = Math.floor((t + i * 37 + seed * 11) / 60), hh = q => ((Math.imul(seed * 977 + i * 131 + cyc * 7919 + q, 2654435761) >>> 8) & 1023) / 1024;
    const sx = x + hh(1) * w, sy = y + hh(2) * h, a = p < 30 ? p / 30 : (60 - p) / 30, s = Math.round(1 + a * 3);
    D.rect(sx - s, sy, s * 2 + 1, 1, col || TP.gh3); D.rect(sx, sy - s, 1, s * 2 + 1, col || TP.gh3); if (s > 2) D.rect(sx - 1, sy - 1, 3, 3, TP.white);
  }
}
const dimAll = (lv, c) => K().dim(SW, SH, c || TP.ink, lv);
// a sprite of props.js as a canvas at about px dots tall
const SPC = new Map();
function spr(key, px) {
  const k = key + '|' + px; let c = SPC.get(k); if (c) return c;
  const s = PR.get(key); if (!s) return null;
  let m = s; for (const q of s.m) if (q.h >= px) m = q;
  c = A.toCanvas(m.d, m.w, m.h); SPC.set(k, c); return c;
}
// lanterns floating up (the story, the ending)
function lanterns(t, n, seed) {
  const g = D.g; g.save();
  for (let i = 0; i < n; i++) {
    const hh = q => ((Math.imul(i * 7 + q + seed * 31, 2654435761) >>> 8) & 1023) / 1024, x0 = hh(1) * 640, sp = 0.3 + hh(2) * 0.4, p = (t * sp + hh(3) * 700) % 700, x = x0 + Math.sin(p * 0.02 + i) * 14, y = 500 - p, s = 0.6 + hh(4) * 0.7;
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.drawImage(R.glowCv(TP.lp3, 64), x - 16 * s, y - 14 * s, 32 * s, 32 * s);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; D.rect(x - 4 * s, y - 6 * s, 8 * s, 11 * s, TP.rd3); D.rect(x - 3 * s, y - 5 * s, 3 * s, 8 * s, TP.rd4); D.rect(x - 4 * s, y - 7 * s, 8 * s, 2 * s, TP.ink); D.rect(x - 4 * s, y + 5 * s, 8 * s, 2 * s, TP.ink);
  }
  g.restore();
}

/* =====================================================================================================
   the story (before district 1) and the ending (after district 5)
   ===================================================================================================== */
const STORY = [
  { bg: 'street', key: 'txS1', anim: 'lanterns' },
  { bg: 'office', key: 'txS2', who: 'moira', expr: 'talk' },
  { bg: 'office', key: 'txS3', who: 'tomori', expr: 'shout', also: 'moira', alsoExpr: 'smile' },
  { bg: 'street', key: 'txS4', who: 'hinoko', name: 'txNHinoko', anim: 'wisp' },
];
const ENDING = [
  { bg: 'dawn', key: 'txE1', anim: 'lanterns' },
  { bg: 'dawn', key: 'txE2', who: 'gramps', expr: 'talk', also: 'tomori', alsoExpr: 'oh' },
  { bg: 'office', key: 'txE3', who: 'moira', expr: 'smile', anim: 'licence' },
  { bg: 'dawn', key: 'txE4', who: 'tomori', expr: 'joy', also: 'gramps', alsoExpr: 'smile', anim: 'fade' },
  { fin: 1 },
];
const speed = gm => gm.lang === 'ja' || gm.lang === 'zh' || gm.lang === 'zh-TW' || gm.lang === 'ko' ? 0.45 : 1.15;
G.sceneFull = function (sc) { if (sc.fin) return 120; const P = this.para(this.tr(sc.key), 560); return 26 + Math.ceil(plen(P) / speed(this)); };
G.storyLen = () => 99999; G.endLen = () => 99999;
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
G.stepStory = function () { this.stepScenes(STORY, () => { const S = this.S; S.mode = 'pre'; this.startStage(false); if (this.onStart) this.onStart(); }, true); };
G.stepEnding = function () { this.stepScenes(ENDING, () => { this.S.cleared = 1; this.afterGame(); }, false); };
G.drawStory = function () { this.drawScenes(STORY); };
G.drawEnding = function () { this.drawScenes(ENDING); };
const FACE = (who, expr) => who === 'moira' ? F.moira(expr) : who === 'gramps' ? F.gramps(expr) : F.tomori(expr);
G.drawScenes = function (list) {
  const S = this.S, sc = list[Math.min(S.sc || 0, list.length - 1)], t = S.st || 0, g = D.g;
  if (sc.fin) return this.drawFin(t);
  g.drawImage(F.scene(sc.bg), 0, 0);
  if (sc.anim === 'lanterns') lanterns(t, 26, 1);
  if (sc.anim === 'fade') { lanterns(t + 300, 40, 2); }
  // the faces: the one speaking slides up on the left, the other already standing on the right
  const talking = t < this.sceneFull(sc) && ((t >> 3) & 1);
  if (sc.also) { const c = FACE(sc.also, sc.alsoExpr || 'smile'); g.drawImage(c, 430, 160 + Math.round((1 - outB(k01(t, 0, 1))) * 220)); }
  if (sc.who === 'hinoko') {
    const k = outB(k01(t, 2, 26)), c = F.hinoko((t >> 3) & 1), y = 200 + Math.round(Math.sin(t * 0.08) * 6) + Math.round((1 - k) * 260);
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; g.drawImage(R.glowCv(TP.lp3, 64), 220, y - 40, 200, 200); g.restore();
    g.imageSmoothingEnabled = false; g.drawImage(c, 320 - 72, y, 144, 160);
  } else if (sc.who) {
    const ex = sc.who === 'moira' && sc.expr === 'talk' ? (talking ? 'talk' : 'calm') : sc.who === 'gramps' && sc.expr === 'talk' ? (talking ? 'talk' : 'smile') : sc.expr;
    g.drawImage(FACE(sc.who, ex), 36, 160 + Math.round((1 - outB(k01(t, 2, 22))) * 220));
  }
  if (sc.anim === 'licence') {
    const k = outB(k01(t, 30, 54)), L = F.licence();
    g.imageSmoothingEnabled = false; g.drawImage(L, 320 - 60, 110 + Math.round((1 - k) * 40) + Math.round(Math.sin(t * 0.06) * 3), 120, 84);
    sparkles(t, 240, 90, 160, 130, 6, 3, TP.gd3);
  }
  const P = this.para(this.tr(sc.key), 560), n = Math.max(0, Math.floor((t - 26) * speed(this)));
  const by = 358, bh = 112;
  panel(24, by, 592, bh);
  const nm = sc.who === 'moira' ? 'txNMoira' : sc.who === 'tomori' ? 'txNTomori' : sc.who === 'gramps' ? 'txNGramps' : sc.name;
  if (nm) {
    const NP = this.para(this.tr(nm), 400), s0 = NP.l[0] || '', w = NP.k === 'ja' ? jcan(s0, TP.gd3).lw : NP.k === 'tf' ? BB.TF.w(s0) : s0.length * 16;
    const right = sc.who === 'hinoko', nx = right ? 320 - (w + 24) / 2 : 40;
    g.fillStyle = TP.ink; g.fillRect(nx - 3, by - 20, w + 30, 30); g.fillStyle = sc.who === 'moira' ? TP.vi2 : sc.who === 'gramps' ? TP.gh0 : sc.who === 'hinoko' ? TP.lp1 : TP.co2; g.fillRect(nx, by - 17, w + 24, 24); g.fillStyle = TP.cb4; g.fillRect(nx, by - 17, w + 24, 2);
    this.line(NP, s0, nx + 12, by - 14, TP.gd3);
  }
  let left = n, y = by + 16 + Math.max(0, (3 - P.l.length) * LH / 2);
  for (const s of P.l) { this.line(P, s, 48, y, TP.cream, { n: left }); left -= [...s].length; y += LH; if (left <= 0 && n < plen(P)) break; }
  if (n >= plen(P) && blink(t, 4)) { const c = spr('wisp' + ((t >> 3) & 3), 20); if (c) g.drawImage(c, 584, by + bh - 30 + ((t >> 3) & 1)); }
  if (t < 14) dimAll(16 - t * 16 / 14);
  if (S.fo) dimAll(S.fo * 16 / 14);
};
G.drawFin = function (t) {
  const S = this.S, g = D.g;
  g.drawImage(F.scene('dawn'), 0, 0);
  lanterns(t + 600, 40, 3);
  K().dim(SW, SH, TP.ink, 6);
  const k = outB(k01(t, 10, 40));
  big('THE END', 320, 60 - Math.round((1 - k) * 60), BIG('cab', 7, { a: 'c', ital: 4 }));
  g.imageSmoothingEnabled = false; g.drawImage(F.licence(), 320 - 60, 140 + Math.round(Math.sin(t * 0.05) * 3), 120, 84);
  sparkles(t, 250, 130, 140, 110, 5, 9, TP.gd3);
  if (t > 50) {
    D.text('FINAL SCORE', 320, 260, TP.gd2, { a: 'c', s: 2, sh: TP.ink });
    big(String(S.score || 0).padStart(8, '0'), 320, 288, BIG('cream', 3, { a: 'c' }));
    D.text('CONTINUES ' + (S.conts || 0) + '   MODE ' + String(S.gm || 'normal').toUpperCase(), 320, 322, TP.st6, { a: 'c', sh: TP.ink });
  }
  if (t > 90) {
    D.text('THANK YOU FOR RIDING THE GHOST TAXI!', 320, 366, TP.gh3, { a: 'c', s: 1, sh: TP.ink });
    D.text('TOMORI - HINOKO - MADAM MOIRA - GRANDPA GEN', 320, 386, TP.cb4, { a: 'c', sh: TP.ink });
    D.text('© 2026 CALMDUST', 320, 440, TP.cream, { a: 'c', sh: TP.ink });
  }
  if (t < 14) dimAll(16 - t * 16 / 14);
  if (S.fo) dimAll(S.fo * 16 / 14);
};

/* =====================================================================================================
   the dispatch ticket: the radio crackles, Moira calls the district, the ticket prints out of the meter
   ===================================================================================================== */
const TCV = {};
function ticketCv(si, st, quota, time) {
  const key = si + '|' + quota + '|' + time; if (TCV[key]) return TCV[key];
  const w = 280, h = 200, c = BB.cv(w, h), g = c.getContext('2d');
  H.rect(g, 0, 0, w, h, 'cream'); for (let x = 0; x < w; x += 10) { H.rect(g, x, h - 4, 5, 4, 'cream2'); }
  H.rect(g, 0, 0, w, 20, 'cab:2'); for (let k = 0; k < w / 10; k++) H.rect(g, k * 10, 20, 5, 5, k & 1 ? 'ink:2' : 'white'); for (let k = 0; k < w / 10; k++) H.rect(g, k * 10 + 5, 20, 5, 5, k & 1 ? 'white' : 'ink:2');
  for (let y = 70; y < h - 14; y += 18) H.rect(g, 14, y, w - 28, 1, 'cream2');
  const o = D.use(g);
  try {
    D.text('GHOST CAB OFFICE  DISPATCH', 10, 6, TP.ink, { sh: false });
    D.text('DISTRICT ' + (si + 1), 14, 34, TP.wd1, { s: 2, sh: false });
    big(st.name, 14, 56, { s: 2, fill: [TP.vi2, TP.vi1], sh: TP.cream2, sd: 1 });
    D.text('SOULS TO TAKE HOME', 14, 92, TP.wd2, { sh: false }); D.text(String(quota), w - 14, 88, TP.rd3, { a: 'r', s: 2, sh: false });
    D.text('BEFORE THE BELL', 14, 110, TP.wd2, { sh: false }); D.text(time + ' SEC', w - 14, 106, TP.rd3, { a: 'r', s: 2, sh: false });
    D.text('STOP IN THE GREEN LIGHT', 14, 132, TP.gh0, { sh: false });
    D.text('DROP OFF IN THE GOLD LIGHT', 14, 150, TP.gd1, { sh: false });
    D.text('DRIVER: TOMORI   CAB: OLD MOTH', 14, 174, TP.st3, { sh: false });
  } finally { D.use(o); }
  return TCV[key] = A.toCanvas(A.finish(c, A.ALL, TP.ink, 1), w, h);
}
G.introSfx = function (t) { if (t === 4) Chip.sfx('radio'); if (t === 40) Chip.sfx('print'); if (t === 96) Chip.sfx('stamp'); if (t === 176) Chip.sfx('honk'); };
G.drawIntro = function () {
  const S = this.S, t = S.t, g = D.g, st = this.lv.T.st, si = S.si || 0;
  if (S.tut) { if (t < 120) { K().dim(SW, SH, TP.ink, 8 * (1 - k01(t, 90, 120))); big('DRIVING SCHOOL', 320, 180, BIG('cab', 4, { a: 'c' })); } return; }
  K().dim(SW, SH, TP.ink, 8 * (1 - k01(t, 160, 196)));
  const out = inQ(k01(t, 160, 196));
  // Moira on the radio, from the left
  const km = outB(k01(t, 0, 20)) - out * 1.4, mx = -200 + Math.round(km * 230);
  g.drawImage(F.moira(t < 90 && ((t >> 3) & 1) ? 'talk' : 'smile'), mx, 160);
  if (t > 10 && t < 150) { const w2 = 230, bx = mx + 170, by = 120; panel(bx, by, w2, 44); D.text(S.quota + ' SOULS TONIGHT,', bx + 12, by + 10, TP.cream, { sh: TP.ink }); D.text('DEAR. MIND THE BELL!', bx + 12, by + 26, TP.cream, { sh: TP.ink }); }
  // the ticket rising out of the meter's slot
  const T0 = ticketCv(si, st, S.quota, Math.round(S.time / 60)), lift = outQ(k01(t, 40, 90)), mx2 = 360, my2 = 300 - Math.round(out * 500);
  // the meter
  g.fillStyle = TP.ink; g.fillRect(mx2 - 6, my2 - 6, 252, 92); g.fillStyle = TP.st1; g.fillRect(mx2 - 3, my2 - 3, 246, 86); g.fillStyle = TP.black; g.fillRect(mx2 + 10, my2 + 16, 150, 40);
  big(String(Math.round(S.time / 60)).padStart(3, '0'), mx2 + 85, my2 + 22, { s: 3, fill: [TP.gh3, TP.gh2], a: 'c' });
  D.rect(mx2 + 172, my2 + 16, 56, 18, (t >> 3) & 1 ? TP.rd3 : TP.rd1); D.text('FOR HIRE', mx2 + 200, my2 + 22, TP.white, { a: 'c', sh: false });
  D.rect(mx2 + 6, my2 - 2, 226, 6, TP.ink);
  g.save(); g.beginPath(); g.rect(mx2 - 60, -600, 400, my2 + 600); g.clip();
  g.drawImage(T0, mx2 - 22, my2 - Math.round(lift * 210));
  if (t >= 96) {
    const k = outB(k01(t, 96, 104)), s = 1.8 - k * 0.8, st2 = F.stamp('GO!', TP.rd3, 110, 54);
    g.save(); g.translate(mx2 + 200, my2 - Math.round(lift * 210) + 120); g.rotate(-0.25); g.scale(s, s); g.globalAlpha = Math.min(1, k * 1.4); g.drawImage(st2, -55, -27); g.restore();
  }
  g.restore();
  if (t > 120 && t < 170) big('READY?', 320, 70, BIG('ghost', 5, { a: 'c', ital: 4 }));
};

/* =====================================================================================================
   the meter's receipt after a district
   ===================================================================================================== */
G.clearSfx = function (t) { const S = this.S; if (!S.bonus) return; if (t >= 50 && t < 50 + 6 * 18 && (t - 50) % 18 === 0) Chip.sfx('tick'); if (t === 200) Chip.sfx('stamp'); };
G.drawClear = function () {
  const S = this.S, B = S.bonus, t = S.t, g = D.g; if (!B) return;
  K().dim(SW, SH, TP.ink, 6 * k01(t, 0, 20));
  const kb = outB(k01(t, 6, 30));
  big('DISTRICT ' + ((S.si || 0) + 1), 320, 24 - Math.round((1 - kb) * 80), BIG('ghost', 3, { a: 'c' }));
  big('ALL HOME!', 320, 54 - Math.round((1 - kb) * 80), BIG('cab', 5, { a: 'c', ital: 3, fx: i => ({ dy: Math.round(Math.sin(t * 0.15 + i * 0.6) * 2) }) }));
  // the receipt rolling out
  const kp = outQ(k01(t, 24, 50)), x = 170, w = 300, h = 300, y = 112 + Math.round((1 - kp) * 380);
  g.fillStyle = TP.ink; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = TP.cream; g.fillRect(x, y, w, h);
  for (let xx = x; xx < x + w; xx += 10) { g.fillStyle = TP.cream2; g.fillRect(xx, y + h - 4, 5, 4); }
  D.text('GHOST TAXI  OLD MOTH', x + w / 2, y + 10, TP.wd1, { a: 'c', sh: false }); D.text(this.lv.T.st.name, x + w / 2, y + 24, TP.vi2, { a: 'c', sh: false });
  D.rect(x + 12, y + 38, w - 24, 1, TP.st4);
  const rows = [
    ['FARES', S.fares, TP.wd1], ['TIPS', S.tips, TP.wd1], ['SOULS', S.done + ' / ' + S.quota, TP.gh0, 1],
    ['TIME LEFT', '+' + B.time, B.time ? TP.rd3 : TP.st4], ['PERFECT STOPS', '+' + B.perfect, B.perfect ? TP.rd3 : TP.st4], ['NO CRASH', B.safe ? '+' + B.safe : '----', B.safe ? TP.rd3 : TP.st4],
  ];
  rows.forEach((r, i) => {
    const rt = 50 + i * 18; if (t < rt) return;
    const yy = y + 48 + i * 30, k = outQ(k01(t, rt, rt + 8));
    g.globalAlpha = k; D.text(r[0], x + 16, yy + 4, TP.wd1, { sh: false }); D.text(String(r[1]), x + w - 16, yy, r[2], { a: 'r', s: 2, sh: false }); g.globalAlpha = 1;
  });
  if (t >= 50 + 6 * 18) {
    const yy = y + h - 60; D.rect(x + 12, yy - 6, w - 24, 2, TP.wd1);
    D.text('TOTAL', x + 16, yy + 6, TP.wd1, { sh: false }); D.text(String(Math.round(S.score * k01(t, 158, 190))).padStart(8, '0'), x + w - 16, yy, TP.vi2, { a: 'r', s: 2, sh: false });
  }
  if (t >= 200) {
    const k = k01(t, 200, 208), s = 1.9 - outB(k) * 0.9, st = F.stamp('PAID', TP.rd3, 160, 58);
    g.save(); g.translate(x + w - 90, y + 150); g.rotate(-0.22); g.scale(s, s); g.globalAlpha = Math.min(1, k * 2); g.drawImage(st, -80, -29); g.restore();
  }
  const nx = !S.tut && TW.STAGES[(S.si || 0) + 1];
  if (t > 120 && nx) D.text('NEXT: ' + nx.name, 320, 438, TP.st6, { a: 'c', sh: TP.ink });
  if (t > 150 && blink(t)) D.text('PUSH A', 320, 456, TP.cb4, { a: 'c', sh: TP.ink });
};

/* ---------------- TIME UP ---------------- */
G.drawTimeUp = function () {
  const S = this.S, t = S.t;
  K().dim(SW, SH, TP.ink, Math.min(10, t / 6));
  big('TIME UP!', 320, 170, BIG('red', 6, { a: 'c', ital: 4, fx: i => ({ dy: Math.round((1 - outB(k01(t, 10 + i * 3, 26 + i * 3))) * -120) }) }));
  // the dawn bell swinging
  const sw = Math.sin(t * 0.25) * 0.5 * Math.max(0, 1 - t / 140), g = D.g;
  g.save(); g.translate(320, 70); g.rotate(sw); D.rect(-3, 0, 6, 14, TP.wd1); g.fillStyle = TP.gd2; g.beginPath(); g.moveTo(-26, 64); g.quadraticCurveTo(-24, 14, 0, 12); g.quadraticCurveTo(24, 14, 26, 64); g.closePath(); g.fill(); D.rect(-28, 62, 56, 6, TP.gd1); K().disc(0, 72, 6, TP.gd1); g.restore();
  if (t > 50) D.text('THE DAWN BELL IS RINGING...', 320, 260, TP.cream, { a: 'c', s: 2, sh: TP.ink });
};

/* =====================================================================================================
   CONTINUE?: the office, the meter running down, Moira tapping the switchboard
   ===================================================================================================== */
G.drawContinue = function () {
  const S = this.S, t = S.t, g = D.g, n = Math.max(0, 9 - Math.floor(t / 60));
  g.drawImage(F.scene('office'), 0, 0); K().dim(SW, SH, TP.ink, 5);
  big('CONTINUE?', 320, 18, BIG('cab', 4, { a: 'c', ital: 3 }));
  // the meter, big, counting down
  const mx = 320 - 110, my = 80;
  g.fillStyle = TP.ink; g.fillRect(mx - 6, my - 6, 232, 132); g.fillStyle = TP.st1; g.fillRect(mx - 3, my - 3, 226, 126); g.fillStyle = TP.black; g.fillRect(mx + 14, my + 14, 192, 80);
  big(String(n), 320, my + 22, BIG(n <= 3 ? 'red' : 'ghost', 8, { a: 'c' }));
  D.text('FARE', mx + 14, my + 102, TP.st5, { sh: false }); D.rect(mx + 160, my + 100, 46, 12, (t >> 4) & 1 ? TP.rd3 : TP.rd1);
  g.drawImage(F.moira(n <= 3 ? 'stern' : (t >> 4) & 1 ? 'talk' : 'calm'), 446, 250);
  g.drawImage(F.tomori(n <= 3 ? 'sad' : 'oh'), 10, 250 + Math.round(Math.sin(t * 0.1) * 2));
  ['YES', 'NO'].forEach((o, i) => {
    const on = S.cs === i, x = 210 + i * 120, y = 250;
    panel(x, y, 100, 44, { bg: on ? TP.vi2 : TP.ink2 });
    big(o, x + 50, y + 14, { s: 2, fill: on ? FILL.cab : [TP.st3], a: 'c', sh: TP.ink, sd: 1 });
    if (on) { const c = spr('wisp' + ((t >> 3) & 3), 22); if (c) g.drawImage(c, x - 24 + ((t >> 3) & 1) * 3, y + 10); }
  });
  D.text(BB.coinTxt(), 320, 456, TP.st5, { a: 'c', sh: TP.ink });
  if (BB.contN(S) >= 0 && !(window.BBSvc && BBSvc.ovOn && BBSvc.ovOn())) D.text('LEFT ' + Math.max(0, BB.contN(S)), 320, 440, TP.st5, { a: 'c', sh: TP.ink });
  if (t < 12) dimAll(16 - t * 16 / 12);
};

/* =====================================================================================================
   GAME OVER: the trip sheet, LATE! across it, the sun coming up over the lantern street
   ===================================================================================================== */
G.drawOver = function () {
  const S = this.S, t = S.t, g = D.g;
  g.drawImage(F.scene('late'), 0, 0); K().dim(SW, SH, TP.ink, 3);
  big('GAME OVER', 320, 26, BIG('violet', 6, { a: 'c', ital: 4, fx: i => ({ dy: Math.round((1 - outB(k01(t, i * 4, 20 + i * 4))) * -100) }) }));
  const k = outB(k01(t, 10, 34)), x = 190, y = 120 + Math.round((1 - k) * 360), w = 260, h = 200;
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(0.04);
  g.fillStyle = TP.ink; g.fillRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6); g.fillStyle = TP.cream; g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = TP.cream2; for (let yy = -h / 2 + 50; yy < h / 2 - 10; yy += 20) g.fillRect(-w / 2 + 12, yy, w - 24, 1);
  const o = D.use(g);
  try {
    D.text('TRIP SHEET', 0, -h / 2 + 12, TP.wd1, { a: 'c', s: 2, sh: false });
    D.text('DISTRICT ' + ((S.si || 0) + 1), -w / 2 + 16, -h / 2 + 40, TP.wd2, { sh: false });
    D.text('SOULS ' + (S.done || 0) + ' / ' + (S.quota || 0), -w / 2 + 16, -h / 2 + 60, TP.wd2, { sh: false });
    D.text('SCORE ' + (S.score || 0), -w / 2 + 16, -h / 2 + 80, TP.wd2, { sh: false });
    D.text('DRIVER  TOMORI', -w / 2 + 16, -h / 2 + 100, TP.wd2, { sh: false });
    D.text('HOME  AFTER DAWN', -w / 2 + 16, -h / 2 + 120, TP.wd2, { sh: false });
  } finally { D.use(o); }
  g.restore();
  if (t >= 46) {
    const k2 = k01(t, 46, 54), s = 2.2 - outB(k2) * 1.2, st = F.stamp('LATE!', TP.rd3, 230, 84);
    g.save(); g.translate(320, 240); g.rotate(-0.28); g.scale(s, s); g.globalAlpha = Math.min(1, k2 * 2); g.drawImage(st, -115, -42); g.restore();
    if (t === 46 || t === 47) dimAll(4, TP.white);
  }
  g.drawImage(F.tomori('sad'), 10, 290 + Math.round((1 - outQ(k01(t, 60, 80))) * 200));
  g.drawImage(F.moira('stern'), 450, 290 + Math.round((1 - outQ(k01(t, 70, 90))) * 200));
};

/* =====================================================================================================
   the name entry: on a cab's licence plate
   ===================================================================================================== */
G.drawEntry = function () {
  const S = this.S, t = S.t, g = D.g;
  g.drawImage(F.scene('street'), 0, 0); K().dim(SW, SH, TP.ink, 7);
  big('NEW RECORD!', 320, 24, BIG('cab', 5, { a: 'c', ital: 3, fx: i => ({ dy: Math.round(Math.sin(t * 0.12 + i * 0.5) * 3) }) }));
  D.text('PUT YOUR NAME ON THE PLATE', 320, 76, TP.cream, { a: 'c', s: 2, sh: TP.ink });
  // the plate: cab yellow, a raised rim, four bolts
  const x = 130, y = 116, w = 380, h = 190;
  g.fillStyle = TP.ink; g.fillRect(x - 4, y - 4, w + 8, h + 8); g.fillStyle = TP.cb3; g.fillRect(x, y, w, h); g.fillStyle = TP.cb4; g.fillRect(x + 6, y + 6, w - 12, h - 12); g.fillStyle = TP.cb2; g.fillRect(x + 10, y + 10, w - 20, h - 20); g.fillStyle = TP.cb4; g.fillRect(x + 12, y + 12, w - 24, h - 24);
  for (const [bx, by] of [[x + 22, y + 22], [x + w - 22, y + 22], [x + 22, y + h - 22], [x + w - 22, y + h - 22]]) { K().disc(bx, by, 6, TP.st3); K().disc(bx - 1, by - 1, 3, TP.st6); }
  D.text('GHOST CAB  - NIGHT OF LANTERNS -', x + w / 2, y + 22, TP.cb1, { a: 'c', sh: false });
  for (let i = 0; i < 3; i++) {
    const lx = x + 120 + i * 70, ly = y + 54, on = i === S.ni;
    D.rect(lx - 6, ly + 62, 56, 4, on ? TP.rd3 : TP.cb2);
    big(S.name[i] || 'A', lx + 22, ly, { s: 7, fill: on ? [TP.ink3, TP.ink2] : [TP.ink2], a: 'c', sh: TP.cb2, sd: 2 });
    if (on && blink(t, 3)) { D.text('↑', lx + 22, ly - 16, TP.rd3, { a: 'c', sh: false }); D.text('↓', lx + 22, ly + 70, TP.rd3, { a: 'c', sh: false }); }
  }
  D.text('SCORE', 160, 330, TP.cb4, { sh: TP.ink }); big(String(S.score).padStart(8, '0'), 160, 344, { s: 3, fill: FILL.cream, a: 'l', sh: TP.ink, sd: 1 });
  D.text('DISTRICT ' + ((S.si || 0) + 1) + (S.cleared ? '  ALL CLEAR' : ''), 480, 358, TP.gh3, { a: 'r', sh: TP.ink });
  D.text('↑↓ LETTER   A NEXT   B BACK   START OK', 320, 400, TP.st5, { a: 'c', sh: TP.ink });
  const left = Math.max(0, Math.ceil((3600 - t) / 60)); D.text('TIME ' + left, 600, 456, left < 10 ? TP.rd4 : TP.st5, { a: 'r', sh: TP.ink });
  g.imageSmoothingEnabled = false; g.drawImage(F.hinoko((t >> 3) & 1), 40, 370 + Math.round(Math.sin(t * 0.1) * 4), 54, 60);
};

/* =====================================================================================================
   the attract loop: title (over OLD MOTH driving itself), the cast, the board
   ===================================================================================================== */
let LOGO = null;
function logoCv() {
  if (LOGO) return LOGO;
  const w = 600, h = 210, c = BB.cv(w, h), g = c.getContext('2d'), o = D.use(g);
  try {
    // the roof sign of a cab behind the words, lit ghost-green
    g.fillStyle = TP.ink; g.fillRect(222, 4, 156, 44); g.fillStyle = TP.gh1; g.fillRect(226, 8, 148, 36); g.fillStyle = TP.gh2; g.fillRect(226, 8, 148, 10);
    D.text('FOR THE DEAD', 300, 20, TP.ink, { a: 'c', s: 1, sh: false });
    big('GHOST', 300, 38, { s: 9, fill: FILL.ghost.concat([TP.gh1]), ol: TP.ink, ow: 4, ol2: TP.vi1, ow2: 3, sh: TP.ink, sd: 4, ital: 12, a: 'c', hi: TP.white, fx: i => ({ dy: Math.round(Math.sin(i * 1.3) * 3) }) });
    // the chequered band
    for (let k = 0; k < 44; k++) for (let r = 0; r < 2; r++) { g.fillStyle = (k + r) & 1 ? TP.ink : TP.white; g.fillRect(80 + k * 10, 116 + r * 6, 10, 6); }
    g.fillStyle = TP.ink; g.fillRect(78, 114, 444, 2); g.fillRect(78, 128, 444, 2);
    big('TAXI', 300, 134, { s: 8, fill: FILL.cab.concat([TP.cb2]), ol: TP.ink, ow: 4, ol2: TP.cb0, ow2: 3, sh: TP.ink, sd: 4, ital: 12, a: 'c', hi: TP.white });
  } finally { D.use(o); }
  // Hinoko on the G, a ghost peeking over the I
  const hk = F.hinoko(0); g.imageSmoothingEnabled = false; g.drawImage(hk, 60, 10, 54, 60);
  const p = spr('p_granny0', 60); if (p) g.drawImage(p, 470, 92 - p.height + 20);
  return LOGO = c;
}
G.logo = function (x, y) { const c = logoCv(); D.g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); };
G.drawTitle = function () {
  const S = this.S, t = S.t, g = D.g;
  if (S.inner) { const keep = this.S; this.S = S.inner; try { this.drawWorld(g, true, true); } finally { this.S = keep; } }
  else { g.drawImage(F.scene('street'), 0, 0); }
  K().dith(0, 0, SW, 226, TP.ink, 6); K().dith(0, 226, SW, 20, TP.ink, 3);
  const kl = outB(k01(t, 10, 40)), L = logoCv();
  g.drawImage(L, 20, 13 - Math.round((1 - kl) * 230));
  if (t > 40) {
    if (this.lang === 'ja' && window.TaxiJP) {   // a dark plate, a full outline and the letters at exactly x2
      const j = jcan(this.tr('txTitle'), TP.cream), o = jcan(this.tr('txTitle'), TP.ink), w = (j.lw + 2) * 2, x = 320 - j.lw;
      g.imageSmoothingEnabled = false; g.globalAlpha = 0.72; g.fillStyle = TP.ink; g.fillRect(x - 14, 219, w + 24, 42); g.fillRect(x - 10, 216, w + 16, 48); g.globalAlpha = 1;
      for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [2, 2]]) g.drawImage(o, x + dx, 222 + dy, w, 36);
      g.drawImage(j, x, 222, w, 36);
    }
    else D.text('NIGHT OF LANTERNS', 320, 228, TP.cream, { a: 'c', s: 2, sh: TP.ink });
  }
  sparkles(t, 40, 10, 560, 200, 5, 4, TP.gh3);
  D.text('HI-SCORE', 320, 276, TP.cb4, { a: 'c', sh: TP.ink }); D.text(String(this.hiScore()).padStart(8, '0'), 320, 288, TP.white, { a: 'c', s: 2, sh: TP.ink });
  if (t > 60 && blink(t)) big(BB.startTxt(), 320, 330, BIG('cream', 3, { a: 'c' }));
  D.text('© 2026 CALMDUST', 320, 462, TP.cream, { a: 'c', sh: TP.ink });
  D.text(BB.coinTxt(), 628, 462, TP.st5, { a: 'r', sh: TP.ink });
};
G.drawDemoBadge = function () {
  const look = BB.demo && BB.demo.looks && (BB.demo.looks.taxi || BB.demo.looks._);
  if (look) BB.lowUI(D.g, 2, (w, h) => look(w, h, this.S.t), true);
};
const FARES = [['granny', 'GRANNY UME', 'TO HER OLD HOUSE'], ['bones', 'MR. BONES', 'A LITTLE RATTLY'], ['chochin', 'CHOCHIN', 'A LANTERN WITH A TONGUE'], ['knight', 'SIR NOHEAD', 'CARRIES HIS HELMET'], ['bride', 'THE BRIDE', 'LATE FOR HER WEDDING'], ['kasa', 'KASA', 'ONE LEG, ONE EYE'], ['neko', 'NEKOMATA', 'TWO TAILS, TIPS WELL']];
const HAZ = [['cat0', 'BLACK CAT', 'CROSSES THE STREET'], ['kasaH0', 'HOPPING KASA', 'BOUNCES ABOUT'], ['pumpkin0', 'PUMPKIN', 'ROLLS DOWNHILL'], ['skel0', 'SKELETON', 'WALKS ACROSS'], ['lion0', 'LION DANCE', 'TAKES THE WHOLE ROAD'], ['hitodama0', 'WILL-O-WISP', 'FLOATS ABOUT'], ['barrier', 'ROAD WORKS', 'HALF THE STREET'], ['puddle', 'PUDDLE', 'SPINS YOU ROUND']];
G.drawCast = function () {
  const S = this.S, t = S.t, g = D.g, page = Math.min(2, Math.floor(t / 360)), pt = t % 360;
  g.drawImage(F.scene('office'), 0, 0); K().dim(SW, SH, TP.ink, 6);
  if (page === 0) {
    big('THE NIGHT SHIFT', 320, 20, BIG('cab', 4, { a: 'c', ital: 3 }));
    const crew = [['TOMORI', 'THE DRIVER', () => F.tomori(pt % 200 < 100 ? 'smile' : 'grin'), 20, 0], ['HINOKO', 'THE GUIDE WISP', () => F.hinoko((pt >> 3) & 1), 268, 1], ['MADAM MOIRA', 'THE DISPATCHER', () => F.moira(pt % 160 < 20 ? 'talk' : 'calm'), 436, 0]];
    crew.forEach(([nm, role, pic, x, small], i) => {
      const k = outB(k01(pt, 10 + i * 20, 34 + i * 20)); if (k <= 0) return;
      const c = pic(), y = small ? 190 : 110, cx = small ? x + 52 : x + c.width / 2;
      if (small) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.drawImage(R.glowCv(TP.lp3, 64), x - 20, y - 30 + Math.round((1 - k) * 300), 144, 160); g.restore(); g.imageSmoothingEnabled = false; g.drawImage(c, x + 16, y + Math.round(Math.sin(pt * 0.08) * 5) + Math.round((1 - k) * 300), 72, 80); }
      else g.drawImage(c, x, y + Math.round((1 - k) * 300));
      if (k > 0.95) { D.text(nm, cx, 340, TP.gd3, { a: 'c', s: 2, sh: TP.ink }); D.text(role, cx, 362, TP.st6, { a: 'c', sh: TP.ink }); }
    });
    if (pt > 90) D.text('AND OLD MOTH, GRANDPA\'S CAB', 320, 400, TP.gh3, { a: 'c', sh: TP.ink });
  } else {
    const list = page === 1 ? FARES : HAZ;
    big(page === 1 ? 'TONIGHT\'S FARES' : 'IN THE WAY', 320, 20, BIG(page === 1 ? 'ghost' : 'red', 4, { a: 'c', ital: 3 }));
    list.forEach(([key, nm, note], i) => {
      const k = outB(k01(pt, 6 + i * 12, 24 + i * 12)); if (k <= 0) return;
      const col = i & 1, row = i >> 1, x = 50 + col * 300, y = 80 + row * 88;
      const c = spr(page === 1 ? 'p_' + key + ((pt >> 4) & 1) : key, 64); if (!c) return;
      K().disc(x + 40, y + 36, 38 * k, TP.ink); K().disc(x + 40, y + 36, 36 * k, page === 1 ? TP.gh0 : TP.vi1); K().disc(x + 40, y + 34, 32 * k, page === 1 ? TP.gh1 : TP.vi2);
      const s = clamp(Math.round(64 / Math.max(c.width, c.height) * 2) / 2, 0.5, 4) * k;
      g.drawImage(c, Math.round(x + 40 - c.width * s / 2), Math.round(y + 36 - c.height * s / 2 + Math.sin(pt * 0.08 + i) * 2), Math.round(c.width * s), Math.round(c.height * s));
      if (k > 0.95) { D.text(nm, x + 90, y + 22, page === 1 ? TP.gh3 : TP.rd4, { s: 2, sh: TP.ink }); D.text(note, x + 90, y + 44, TP.st6, { sh: TP.ink }); }
    });
    if (page === 2 && pt > 120) D.text('A: SPIRIT DASH - GO RIGHT THROUGH THEM', 320, 438, TP.gh3, { a: 'c', sh: TP.ink });
  }
  if (blink(t) && !(page === 2 && pt > 120)) D.text(BB.startTxt(), 320, 452, TP.cb4, { a: 'c', s: 2, sh: TP.ink });
};
// the board: the office's roster of the best drivers
G.drawScores = function () {
  const S = this.S, t = S.t, g = D.g, gm = S.board || 'normal', sc = this.scores(gm);
  g.drawImage(F.scene('office'), 0, 0); K().dim(SW, SH, TP.ink, 7);
  const x = 90, y = 36, w = 460, h = 404;
  panel(x, y, w, h);
  big('TOP DRIVERS', x + w / 2, y + 18, BIG('cab', 3, { a: 'c' }));
  D.text(gm.toUpperCase() + ' MODE', x + w / 2, y + 52, TP.gh3, { a: 'c', sh: TP.ink });
  sc.forEach((r, i) => {
    const k = outQ(k01(t, 8 + i * 5, 20 + i * 5)); if (k <= 0) return;
    const yy = y + 76 + i * 31, hl = S.hl && S.hl === r.n + r.s, c = hl ? (blink(t, 3) ? TP.rd4 : TP.white) : i < 3 ? TP.cb4 : TP.st6;
    g.globalAlpha = k;
    D.text((i + 1) + (i === 0 ? 'ST' : i === 1 ? 'ND' : i === 2 ? 'RD' : 'TH'), x + 30, yy, c, { s: 2, sh: TP.ink });
    D.text(r.n, x + 120, yy, c, { s: 2, sh: TP.ink }); D.text(String(r.s).padStart(8, ' '), x + 340, yy, c, { s: 2, a: 'r', sh: TP.ink });
    if (r.d) D.text('D' + r.d, x + w - 24, yy + 4, TP.st4, { a: 'r', sh: TP.ink });
    g.globalAlpha = 1;
  });
  if (blink(t)) D.text(BB.startTxt(), 320, 452, TP.cb4, { a: 'c', s: 2, sh: TP.ink });
};
})();
