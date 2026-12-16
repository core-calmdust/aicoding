/* PANCAKE TOWER — the picture of play (claude/bitbox-pancake-spec.md §6): the place in 3D (scene.js), the cast at
   their stations, the things in the air with their shadows on the floor, Pom and her tower, the tower on its way to
   the table, the effects, and the HUD (the order ticket, the score, the hearts, the syrup bottle, the balance level).
   Drawing reads this.S and never changes it (run-ahead draws a frame that is then thrown away). */
(function () {
'use strict';
const G = window.PancakeGame, { D } = BB, A = window.PancakeArt, C = window.PancakeChars, SC = window.PancakeScene, PL = window.PancakePlaces, { PP, H } = A;
const { T, POMU } = G, { POS } = PL;
const K = () => window.BBCard;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const k01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const outB = x => { const c = 1.70158; x -= 1; return 1 + x * x * ((c + 1) * x + c); };
const blink = (t, p) => ((t >> (p || 4)) & 1) === 0;
for (const h of Object.values(PP)) if (!BB.RGB[h]) BB.RGB[h] = A.hex(h);
const big = (s, x, y, o) => K().big(s, x, y, o);
const FILL = {
  gold: [PP.gd4, PP.gd3, PP.gd3, PP.gd2, PP.gd1], cream: [PP.white, PP.wh2, PP.wh2, PP.wh1],
  pink: [PP.white, PP.pk3, PP.pk3, PP.pk2], red: [PP.rd4, PP.rd3, PP.rd3, PP.rd2], syrup: [PP.sy4, PP.sy3, PP.sy3, PP.sy2], mint: [PP.white, PP.mn3, PP.mn3, PP.mn2],
};
const BIG = (fill, s, o) => Object.assign({ s, fill: FILL[fill] || fill, ol: PP.ink, ow: Math.max(1, s >> 1), sh: PP.ink, sd: Math.max(1, s >> 1) }, o || {});
G.FILL = FILL; G.BIG = BIG;
const TABLE_Y = 1.02;   // the top of a customer's table (units)
const TAB = side => POS.tables[side];

/* ---------------- pictures made once ---------------- */
// an item canvas carries its anchor at its middle and its dots a unit (a pancake's 2·0.46·IS dots across are 2R)
function itemC(k, f) { const c = A.item(k, f); if (c.ppu == null) { c.ax = c.width / 2; c.ay = c.height / 2; c.ppu = A.IS * 0.46 / T.R; } return c; }
const MC = {};
function tableC() {
  return MC.table || (MC.table = SC.prop([-1.1, -1.2, 1.1, 0.05], 40, g => {
    H.ell(g, 0, -0.02, 0.45, 0.09, 'mt1'); H.rect(g, -0.07, -1, 0.14, 1, 'mt2'); H.rect(g, -0.02, -1, 0.04, 1, 'mt3');
    H.ell(g, 0, -0.97, 1.0, 0.22, 'wh0'); H.ell(g, 0, -1.0, 1.0, 0.2, 'wh2'); H.ell(g, 0, -1.0, 0.92, 0.16, 'white');
    // the cloth's hem in pink checks
    for (let i = -5; i <= 5; i++) H.rect(g, i * 0.18 - 0.08, -0.84 + Math.abs(i) * 0.012, 0.16, 0.08, i & 1 ? 'pk2' : 'white');
    H.rect(g, 0.55, -1.16, 0.08, 0.14, 'mt3'); H.rect(g, 0.68, -1.2, 0.06, 0.2, 'mt3');   // a knife and fork laid out
  }));
}
// the BURNT-O-MATIC: an iron stove on caterpillar tracks, a chimney, a hopper, a mouth of a chute; the Baron at the levers
function machineC(heat) {
  const key = 'mach' + heat; if (MC[key]) return MC[key];
  return MC[key] = SC.prop([-2.6, -5.6, 2.6, 0.05], 30, g => {
    // tracks
    H.rr(g, -2.4, -0.9, 4.8, 0.9, 0.4, 'gy0'); H.rr(g, -2.3, -0.82, 4.6, 0.72, 0.34, 'gy1'); for (let i = 0; i < 7; i++) H.ell(g, -1.9 + i * 0.63, -0.45, 0.24, 0.24, i & 1 ? 'gy2' : 'mt1');
    // the body: a pot-bellied stove
    H.blob(g, [-2.0, -0.9, -2.2, -2.6, -1.6, -3.6, 1.6, -3.6, 2.2, -2.6, 2.0, -0.9], 'bu1');
    H.blob(g, [-1.8, -1.0, -2.0, -2.6, -1.4, -3.4, 1.2, -3.4, 1.8, -2.6, 1.6, -1.0], 'bu2');
    H.rect(g, -2.1, -2.0, 4.2, 0.2, 'gd1'); H.rect(g, -2.1, -1.95, 4.2, 0.06, 'gd3');
    for (const x of [-1.7, -0.9, 0.9, 1.7]) H.ell(g, x, -2.9, 0.08, 0.08, 'gd2');
    // the fire door: glowing
    H.rr(g, -0.9, -1.8, 1.8, 0.85, 0.2, 'ink'); H.rr(g, -0.8, -1.72, 1.6, 0.7, 0.16, heat ? 'or3' : 'or1');
    for (let i = 0; i < 5; i++) H.rect(g, -0.7 + i * 0.32, -1.7, 0.1, 0.66, 'bu0');
    if (heat) { H.ell(g, 0, -1.3, 0.5, 0.22, 'yl3'); }
    // the chute at the top right (where things fly out), the chimney at the left
    H.poly(g, [0.9, -3.4, 1.9, -4.6, 2.5, -4.2, 1.6, -3.2], 'gy1'); H.ell(g, 2.2, -4.4, 0.42, 0.32, 'ink', -0.6); H.ell(g, 2.2, -4.42, 0.32, 0.22, heat ? 'or2' : 'bu0', -0.6);
    H.rect(g, -1.5, -5.4, 0.6, 2.0, 'gy1'); H.rect(g, -1.6, -5.6, 0.8, 0.3, 'gy2'); H.rect(g, -1.45, -5.3, 0.15, 1.8, 'gy3');
    // the Baron's seat and his crest: a burnt pancake with a skull
    H.ell(g, 0, -2.6, 0.5, 0.42, 'bu0'); H.ell(g, 0, -2.66, 0.28, 0.24, 'wh1'); H.rect(g, -0.12, -2.52, 0.08, 0.1, 'ink'); H.rect(g, 0.04, -2.52, 0.08, 0.1, 'ink');
    // big gauges
    H.ell(g, 1.25, -2.55, 0.3, 0.3, 'mt3'); H.ell(g, 1.25, -2.55, 0.22, 0.22, 'white'); H.line(g, [1.25, -2.55, 1.25 + (heat ? 0.18 : -0.1), -2.7], 'rd2', 0.05);
  });
}

/* ================= the frame ================= */
G.draw = function (ctx) {
  const prev = D.use(ctx), S = this.S, m = S.mode;
  try {
    if (m === 'title') this.drawTitle();
    else if (m === 'demo') { const keep = this.S; if (S.inner) { this.S = S.inner; try { this.drawPlay(ctx, true); } finally { this.S = keep; } } this.drawDemoBadge(); }
    else if (m === 'cast') this.drawCast();
    else if (m === 'scores') this.drawScores();
    else if (m === 'select') this.drawSelect();
    else if (m === 'story') this.drawStory();
    else if (m === 'entry') this.drawEntry();
    else if (m === 'continue') this.drawContinue();
    else if (m === 'gameover') this.drawOver();
    else if (m === 'ending') this.drawEnding();
    else {
      this.drawPlay(ctx, false);
      if (m === 'intro') this.drawIntro();
      if (m === 'clear') this.drawClear();
      if (m === 'down') this.drawDown();
      if (S.tut && this.drawTut) this.drawTut();
    }
  } finally { D.use(prev); }
};

/* ---------------- the place and everything in it ---------------- */
G.drawPlay = function (ctx, demo) {
  const S = this.S, P = S.P, L = this.place(), t = S.t;
  if (!P) return;
  const sh = S.shake > 0 ? Math.sin(t * 2.1) * S.shake * 0.008 : 0;
  const cam = { x: S.cam.x + sh, y: S.cam.y + (S.shake > 0 ? Math.cos(t * 2.7) * S.shake * 0.004 : 0), z: S.cam.z };
  this._cam = cam;
  const list = [], st = this.st();
  // Bruno behind his counter, Coco on her crate
  list.push({ c: C.pic('bruno', { pose: S.mode === 'clear' ? 'cheer' : S.mode === 'down' ? 'oops' : S.bru.pose }, 0.75, 44), x: POS.bruno[0], z: POS.bruno[1] + 0.9 });
  list.push({ c: C.pic('coco', { pose: S.coco.pose === 'throw' ? 'throw' : 'idle' }, 0.75, 50), x: POS.coco[0], y: st.key === 'cafe' ? 0 : 1.1, z: POS.coco[1] - 0.05 });
  // the Baron, in a puff of smoke
  const b = S.bar;
  if (b && b.st !== 'hide') {
    const at = POS.baron[b.at], pose = b.st === 'throw' ? 'throw' : b.st === 'laugh' ? 'laugh' : 'sneer';
    const vis = b.st === 'up' ? b.t > 10 : b.st === 'down' ? b.t < 6 : true;
    if (vis) list.push({ c: C.pic('baron', { pose, ph: ((t >> 3) & 3) / 4 }, 0.7, 54), x: at[0], z: at[1], flip: at[0] > 0 });
    if ((b.st === 'up' && b.t < 22) || b.st === 'down') { const k = b.st === 'up' ? b.t / 22 : b.t / 14; list.push({ z: at[1] - 0.3, x: at[0], y: 1.2, draw: (g, p) => this.puff(g, p, k) }); }
  }
  // the BURNT-O-MATIC rolling about at the back
  if (S.boss && S.boss.on) {
    const B = S.boss, bx = B.x + Math.sin(B.t * 0.012) * 2.2, heat = (B.warn > 0 && blink(t, 2)) || B.shot > 0 ? 1 : 0;
    list.push({ c: machineC(heat), x: bx, z: B.z, y: B.shot > 0 ? Math.sin(B.shot * 0.8) * 0.06 : 0 });
    list.push({ c: C.pic('baron', { pose: B.shot > 0 ? 'throw' : B.warn > 0 ? 'laugh' : 'sneer', ph: ((t >> 3) & 3) / 4 }, 0.7, 54), x: bx + 0.1, y: 2.9, z: B.z - 0.3 });
    for (let i = 0; i < 4; i++) { const p = ((t + i * 23) % 92) / 92; list.push({ z: B.z + 0.2, x: bx - 1.2 + Math.sin(p * 6 + i) * 0.2, y: 5.6 + p * 3, draw: (g, q) => this.smoke(g, q, p, 0.5 + p) }); }
  }
  // the two tables and whoever sits at them
  for (let side = 0; side < 2; side++) {
    const [tx, tz] = TAB(side), c = S.tab && S.tab[side], sd = side ? 1 : -1;
    list.push({ c: tableC(), x: tx, z: tz - 0.2 });
    if (!c) continue;
    let cx = tx + sd * 1.45, cy = 0, a = 1;
    if (c.st === 'out' || c.st === 'mad') { const k = k01(c.t, 0, c.st === 'mad' ? 50 : 30); cx += sd * k * 4; cy = Math.abs(Math.sin(c.t * 0.5)) * 0.15; if (k >= 1) continue; }
    if (c.st === 'in' && c.t < 30) { cx += sd * (1 - c.t / 30) * 4; cy = Math.abs(Math.sin(c.t * 0.5)) * 0.15; }
    const mood = c.mood === 'angry' && (t >> 3) & 1 ? 'angry' : c.mood;
    if (c.king) list.push({ c: C.pic('king', { pose: c.st === 'eat' ? 'eat' : c.mood === 'happy' ? 'cheer' : 'sit' }, 0.75, 64), x: cx + sd * 0.3, y: cy, z: tz - 0.1, flip: side === 1, a });
    else list.push({ c: C.pic('customer', { sp: c.sp, mood, c: c.c }, 0.95, 50), x: cx, y: cy, z: tz - 0.1, flip: side === 1 });
    if (S.O && S.O.side === side && c.st === 'in' && !S.srv && c.t >= 30) list.push({ z: tz + 0.29, x: cx, y: c.king ? 2.5 : 1.75, draw: (g, p) => this.bubble(g, p, S.O), o: 4 });
  }
  // dropped pancakes on the floor
  for (const sp of S.splat) list.push({ z: sp.z, x: sp.x, o: -5, draw: (g, p) => this.flat(g, p, A.splat(sp.k), 1.5, cam, sp.z) });
  // the things in the air, their shadows on the floor (red rings under the bad ones)
  const topY = T.HAND + this.stackH();
  for (const it of S.items) {
    list.push({ z: it.z, x: it.x, o: -4, draw: (g, p) => this.shadowAt(g, p, it, cam) });
    const near = Math.abs(it.z - P.z) < 1.2 && it.y > topY - 0.4;
    list.push({ c: itemC(it.k, Math.floor(it.spin)), x: it.x, y: it.y, z: near ? Math.min(it.z, P.z - 0.02) : it.z, o: 2 });
  }
  for (const f of S.fall) list.push({ c: itemC(f.junk || f.k, Math.floor(f.r) & 7), x: f.x, y: f.y, z: f.z, o: 2 });
  // Pom and her tower
  list.push({ z: P.z, x: P.x, o: 1, draw: (g, p) => this.drawPom(g, p) });
  // on a polished floor Pom shows in it, faintly (the café's glazed tiles, the palace marble)
  if (L.gloss) list.push({ z: P.z, x: P.x, o: -4, draw: (g, p) => this.drawPomRefl(g, p, L.gloss) });
  list.push({ z: P.z, x: P.x, o: -3, draw: (g, p) => { const s = A.shadow(0.55 * p.s, 0.55 * p.s * clamp(cam.y / (P.z - cam.z), 0.1, 0.6)); g.drawImage(s, Math.round(p.x - s.width / 2), Math.round(p.y - s.height / 2)); } });
  // the tower on its way to the table / being eaten
  if (S.srv) list.push(this.srvEntry(S.srv));
  // the effects in the world
  for (const f of S.fx) if (f.w) list.push({ z: f.z, x: f.x, y: f.y, o: 3, draw: (g, p) => this.fxAt(g, p, f) });
  SC.render(ctx, L, cam, list, t, S.wind ? S.wind.v : 0);
  // over everything: the wind's leaves, the words
  for (const f of S.fx) if (!f.w && f.k === 'leaf') { ctx.fillStyle = f.c; ctx.fillRect(Math.round(f.x), Math.round(f.y), 4, 2); ctx.fillRect(Math.round(f.x) + 1, Math.round(f.y) - 1, 2, 1); }
  this.drawHud(ctx, demo);
  this.drawWords(ctx);
};
// Pom and the tower she carries
G.drawPom = function (g, p) {
  const S = this.S, P = S.P, t = S.t, k = p.s / POMU;
  let pose = P.pose;
  if (S.mode === 'clear') pose = t > 30 ? 'cheer' : 'serve';
  const hurt = P.pose === 'hurt' && (t >> 1) & 1;
  const c = A.pom({ lean: P.lean, leg: P.leg, pose, ph: (t * 0.03) % 1 });
  if (!hurt) g.drawImage(c, Math.round(p.x - A.PX * k), Math.round(p.y - A.PY * k), Math.round(c.width * k), Math.round(c.height * k));
  if (pose === 'cheer' || pose === 'oops' || pose === 'serve') return;   // her hands are not under the plate
  this.drawStack(g, S.T.L, P.x + this.hx(), T.HAND, P.z, S.T.u + (S.T.wb || 0), S.T.glue, this.leanK());
};
G.drawPomRefl = function (g, p, a) {
  const S = this.S, P = S.P, t = S.t, k = p.s / POMU;
  const c = A.pom({ lean: P.lean, leg: P.leg, pose: P.pose, ph: (t * 0.03) % 1 });
  const w = Math.round(c.width * k), h = Math.round(c.height * k), x = Math.round(p.x - A.PX * k), y0 = Math.round(p.y);
  g.save(); g.beginPath(); g.rect(x - 4, y0, w + 8, h * 0.45); g.clip();
  g.globalAlpha = a; g.translate(0, y0 * 2 + Math.round((c.height - A.PY) * k) * 0); g.scale(1, -1);
  g.drawImage(c, x, Math.round(p.y - A.PY * k), w, h); g.restore();
};
// a stack of layers on a plate whose middle is at world (x, y, z); u: the top's sway; L: the layers
G.drawStack = function (g, L, x, y, z, u, glue, lk, eatN) {
  const cam = this._cam, R = T.R, S = this.S;
  const p0 = SC.proj(cam, x, y, z); if (!p0) return;
  const tilt = q => clamp((cam.y - q) / (z - cam.z), 0.06, 0.8);
  const pl = A.plate(R * 1.18 * p0.s, tilt(y));
  g.drawImage(pl, Math.round(p0.x - pl.ax), Math.round(p0.y - pl.ay));
  let h = 0; const H0 = Math.max(0.6, this.stackOf(L)), n = eatN == null ? L.length : eatN;
  let topP = p0;
  for (let i = 0; i < n; i++) {
    const l = L[i], th = (A.LAYER[l.k] || A.LAYER.plain).th;
    h += th;
    const f = h / H0, ox = l.dx + u * Math.pow(f, 1.4);
    const p = SC.proj(cam, x + ox, y + h, z); if (!p) continue;
    const c = A.layer(l.k, R * p.s * (l.k === 'butter' ? 0.42 : 1), tilt(y + h), th * p.s, i);
    g.drawImage(c, Math.round(p.x - c.ax), Math.round(p.y - c.ay));
    topP = p;
  }
  // glued: syrup running down the sides while it holds
  if (glue > 0 && n > 1) {
    const k = 1 - glue / T.SYR_T, len = Math.min(n, 6);
    g.fillStyle = PP.sy3;
    for (const sd of [-0.8, -0.35, 0.55, 0.85]) {
      let hh = h; const run = Math.max(1, Math.round(len * Math.min(1, k * 3 + 0.2) * (0.6 + Math.abs(sd) * 0.4)));
      for (let i = n - 1; i >= Math.max(0, n - run); i--) {
        const l = L[i], f = hh / H0, p = SC.proj(cam, x + l.dx + u * Math.pow(f, 1.4) + sd * R, y + hh, z); if (!p) break;
        const w = Math.max(2, Math.round(p.s * 0.09)), lh = Math.round((A.LAYER[l.k] || A.LAYER.plain).th * p.s) + 2;
        g.fillRect(Math.round(p.x - w / 2), Math.round(p.y - 1), w, lh);
        hh -= (A.LAYER[l.k] || A.LAYER.plain).th;
      }
    }
    if (blink(S.t, 3)) { g.fillStyle = PP.sy4; g.fillRect(Math.round(topP.x - R * topP.s * 0.4), Math.round(topP.y - 1), Math.round(R * topP.s * 0.3), 2); }
  }
  // about to fall: a red ! over the top
  if (lk != null && Math.abs(lk) > 0.72 && S.mode === 'play' && blink(S.t, 2)) big('!', Math.round(topP.x + Math.sign(lk) * R * topP.s * 1.3), Math.round(topP.y - 40), BIG('red', 4, { a: 'c' }));
  this._top = topP;
};
G.stackOf = function (L) { let h = 0; for (const l of L) h += (A.LAYER[l.k] || A.LAYER.plain).th; return h; };
// the served tower: a hop from Pom's hands to the table, then eaten from the top
G.srvEntry = function (sv) {
  const S = this.S, [tx, tz] = TAB(sv.side), f = Math.min(1, sv.t / 46), e = f * f * (3 - 2 * f);
  const x = sv.x0 + this.hx() + (tx - sv.x0 - this.hx()) * e, z = sv.z0 + (tz - 0.2 - sv.z0) * e, y = T.HAND + (TABLE_Y - T.HAND) * e + Math.sin(f * Math.PI) * 1.4;
  const c = S.tab[sv.side];
  let n = sv.L.length; if (c && c.st === 'eat') n = Math.max(0, Math.round(sv.L.length * (1 - c.t / 100)));
  if (c && c.st === 'out') n = 0;
  return { z: z - 0.01, x, o: 1, draw: g => this.drawStack(g, sv.L, x, y, z, sv.u * (1 - e), 0, null, n) };
};
// a dropped thing lying flat on the floor
G.flat = function (g, p, c, wu, cam, z) {
  const tilt = clamp(cam.y / (z - cam.z), 0.08, 0.7), w = Math.round(wu * p.s), h = Math.max(2, Math.round(c.height / c.width * wu * p.s * tilt * 1.6));
  g.drawImage(c, Math.round(p.x - w / 2), Math.round(p.y - h / 2), w, h);
};
// the shadow under a thing in the air: smaller the higher it is; the bad ones get a red ring that tightens as they fall
G.shadowAt = function (g, p, it, cam) {
  const tilt = clamp(cam.y / (it.z - cam.z), 0.08, 0.7), r = T.R * (0.85 - Math.min(0.4, it.y * 0.05)) * p.s;
  const s = A.shadow(r, r * tilt); g.drawImage(s, Math.round(p.x - s.width / 2), Math.round(p.y - s.height / 2));
  if (it.bad && !it.out) {
    const k = clamp(it.t / it.T, 0, 1), rr = (1.6 - k * 0.7) * p.s;
    g.strokeStyle = blink(this.S.t, 2) ? PP.rd3 : PP.rd2; g.lineWidth = 2; g.beginPath(); g.ellipse(Math.round(p.x), Math.round(p.y), rr, rr * tilt, 0, 0, Math.PI * 2); g.stroke();
  }
};
// the effects that live in the world
G.fxAt = function (g, p, f) {
  const a = 1 - f.t / f.life;
  if (f.k === 'smoke') return this.smoke(g, p, f.t / f.life, 0.6);
  if (f.k === 'dust') { g.fillStyle = PP.wh1; const r = (1 - a) * 0.8 * p.s; for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2; g.fillRect(Math.round(p.x + Math.cos(an) * r), Math.round(p.y + Math.sin(an) * r * 0.35), 3, 2); } return; }
  if (f.k === 'star') { const s = Math.max(1, Math.round(1 + a * 3)); g.fillStyle = a > 0.5 ? PP.white : PP.gd3; g.fillRect(Math.round(p.x - s), Math.round(p.y), s * 2 + 1, 1); g.fillRect(Math.round(p.x), Math.round(p.y - s), 1, s * 2 + 1); return; }
  if (f.k === 'coin') { const w = Math.max(1, Math.round(Math.abs(Math.cos(f.t * 0.3)) * 6)); g.fillStyle = PP.ink; g.fillRect(Math.round(p.x - w / 2) - 1, Math.round(p.y) - 5, w + 2, 10); g.fillStyle = PP.gd3; g.fillRect(Math.round(p.x - w / 2), Math.round(p.y) - 4, w, 8); g.fillStyle = PP.gd4; g.fillRect(Math.round(p.x - w / 2), Math.round(p.y) - 4, Math.max(1, w >> 1), 3); }
};
G.smoke = function (g, p, k, size) {
  const r = (0.25 + k * 0.6) * size * p.s, c = k < 0.3 ? PP.gy3 : k < 0.7 ? PP.gy2 : PP.gy1;
  for (let i = 0; i < 4; i++) { const an = i * 1.7 + k * 2; K().disc(Math.round(p.x + Math.cos(an) * r * 0.6), Math.round(p.y - k * p.s * 0.6 + Math.sin(an) * r * 0.4), Math.max(1, Math.round(r * (0.7 - i * 0.08))), c); }
};
G.puff = function (g, p, k) {
  const r = Math.max(2, (0.4 + k * 1.1) * p.s * 0.8);
  for (let i = 0; i < 7; i++) { const an = i / 7 * Math.PI * 2 + k; K().disc(Math.round(p.x + Math.cos(an) * r), Math.round(p.y + Math.sin(an) * r * 0.8), Math.max(1, Math.round(r * 0.55 * (1 - k * 0.5))), i & 1 ? PP.pu1 : PP.gy2); }
};
// the order's speech bubble over the customer: the number of pancakes wanted
G.bubble = function (g, p, O) {
  const S = this.S, x = Math.round(p.x), y = Math.round(p.y) - 6 + (O.pat < O.pat0 * 0.25 ? Math.round(Math.sin(S.t * 0.8) * 2) : 0);
  const w = 44, h = 26;
  D.rect(x - w / 2 - 2, y - h - 2, w + 4, h + 4, PP.ink); D.rect(x - w / 2, y - h, w, h, O.pat < O.pat0 * 0.25 ? PP.rd4 : PP.white);
  D.rect(x - 4, y + 2, 8, 2, PP.ink); D.rect(x - 2, y + 4, 4, 2, PP.ink); D.rect(x - 3, y, 6, 2, O.pat < O.pat0 * 0.25 ? PP.rd4 : PP.white);
  // a tiny stack icon and the number
  for (let i = 0; i < 3; i++) { D.rect(x - 17, y - 8 - i * 4, 12, 3, i === 2 ? PP.pc4 : PP.pc2); D.rect(x - 16, y - 8 - i * 4, 10, 1, PP.pc5); }
  D.text(String(O.need), x + 8, y - h + 6, O.grand ? PP.rd2 : PP.ink, { a: 'c', s: 2, sh: false });
};

/* ---------------- the HUD ---------------- */
G.drawHud = function (ctx, demo) {
  const S = this.S, t = S.t, O = S.O;
  // the score, top middle (not in training: the lesson takes the top there)
  if (!S.tut) {
  D.text('SCORE', 320, 6, PP.pk3, { a: 'c', sh: PP.ink });
  D.text(String(S.score || 0).padStart(8, '0'), 320, 16, PP.white, { a: 'c', s: 2, sh: PP.ink });
  if (!demo) D.text('HI ' + String(this.hiScore()).padStart(8, '0'), 320, 36, PP.gd3, { a: 'c', sh: PP.ink });
  // the hearts and the place, top right
  const nh = S.tut ? 0 : Math.max(0, S.lives || 0);
  for (let i = 0; i < Math.min(nh, 8); i++) this.heart(612 - i * 22, 14, PP.rd3);
  if (nh > 8) D.text('x' + nh, 612 - 8 * 22, 10, PP.white, { a: 'r', sh: PP.ink });
  D.text('STAGE ' + ((S.si || 0) + 1), 626, 32, PP.wh2, { a: 'r', sh: PP.ink });
  }
  if (S.combo >= 3 && !S.tut) { const mult = Math.min(5, 1 + Math.floor(S.combo / 5)); D.text(S.combo + ' COMBO' + (mult > 1 ? ' x' + mult : ''), 626, 46, mult > 1 ? PP.pk3 : PP.wh1, { a: 'r', sh: PP.ink }); }
  // the order ticket, top left
  if (!S.tut) this.ticket(10, 6, O, t);
  // the syrup bottle, bottom left
  this.bottle(14, 386, t);
  // the balance level, bottom middle
  if (S.P) this.levelBar(320, 452, t);
  // SERVE prompt, bottom right
  const n = this.height();
  if (O && n >= O.need && !S.srv && S.mode === 'play') {
    const k = blink(t, 3);
    D.rect(500, 412, 128, 52, PP.ink); D.rect(503, 415, 122, 46, k ? PP.gd3 : PP.gd2);
    K().disc(526, 438, 14, PP.ink); K().disc(526, 438, 12, PP.rd3); D.text('B', 526, 431, PP.white, { a: 'c', s: 2, sh: false });
    D.text('SERVE!', 584, 432, PP.ink, { a: 'c', s: 2, sh: false });
  }
  // the Baron's machine warning
  if (S.boss && S.boss.on && S.boss.warn > 0 && blink(t, 2)) big('INCOMING!', 320, 96, BIG('red', 3, { a: 'c' }));
};
G.heart = function (x, y, col) {
  D.rect(x - 7, y - 3, 6, 6, PP.ink); D.rect(x + 1, y - 3, 6, 6, PP.ink); D.rect(x - 8, y - 2, 16, 5, PP.ink); D.rect(x - 6, y + 3, 12, 3, PP.ink); D.rect(x - 4, y + 6, 8, 2, PP.ink); D.rect(x - 2, y + 8, 4, 2, PP.ink);
  D.rect(x - 6, y - 2, 4, 5, col); D.rect(x + 2, y - 2, 4, 5, col); D.rect(x - 7, y - 1, 14, 4, col); D.rect(x - 5, y + 3, 10, 2, col); D.rect(x - 3, y + 5, 6, 2, col); D.rect(x - 1, y + 7, 2, 2, col);
  D.rect(x - 5, y - 1, 2, 2, PP.white);
};
// the order ticket: the customer's face, the height asked, the stack so far, the patience running down
G.ticket = function (x, y, O, t) {
  const S = this.S, w = 168, h = 96, n = this.height();
  D.rect(x - 2, y - 2, w + 4, h + 4, PP.ink); D.rect(x, y, w, h, PP.wh2); D.rect(x, y, w, 14, O && O.grand ? PP.gd2 : PP.rd2);
  for (let i = 0; i < w; i += 8) D.rect(x + i, y + h - 2, 4, 2, PP.wh0);
  D.text(O ? (O.grand ? 'GRAND TOWER' : 'ORDER ' + (S.oi + 1) + '/' + this.st().orders.length) : S.srv ? 'SERVED!' : 'ORDER', x + w / 2, y + 4, PP.white, { a: 'c', sh: PP.ink });
  const c = O && S.tab && S.tab[O.side];
  if (c) {
    const pc = c.king ? C.pic('king', { pose: 'sit' }, 0.32, 92) : C.pic('customer', { sp: c.sp, mood: c.mood, c: c.c }, 0.62, 66);
    const g = D.g; g.save(); g.beginPath(); g.rect(x + 4, y + 17, 52, 52); g.clip();
    D.rect(x + 4, y + 17, 52, 52, O.pat < O.pat0 * 0.25 && blink(t, 3) ? PP.rd4 : PP.sb4);
    g.drawImage(pc, Math.round(x + 30 - pc.width / 2), Math.round(y + (c.king ? 14 : 22)));
    g.restore(); D.rect(x + 4, y + 69, 52, 1, PP.ink);
  }
  if (O) {
    const ok = n >= O.need;
    D.text('HEIGHT', x + 64, y + 20, PP.br2, { sh: false });
    D.text(String(n), x + 64, y + 32, ok ? PP.gr2 : PP.ink, { s: 3, sh: false });
    D.text('/' + O.need, x + 64 + String(n).length * 24 + 2, y + 40, PP.br3, { s: 2, sh: false });
    if (ok && blink(t, 3)) D.text('READY!', x + 64, y + 58, PP.gr2, { sh: false });
    // patience: a bar from green to red
    const f = clamp(O.pat / O.pat0, 0, 1), col = f > 0.5 ? PP.gr2 : f > 0.25 ? PP.yl2 : PP.rd3;
    D.rect(x + 6, y + 76, w - 12, 12, PP.ink); D.rect(x + 8, y + 78, Math.round((w - 16) * f), 8, col);
    if (f > 0) D.rect(x + 8, y + 78, Math.round((w - 16) * f), 2, f > 0.5 ? PP.gr3 : f > 0.25 ? PP.yl3 : PP.rd4);
    if (!S.tut) D.text(Math.ceil(O.pat / 60) + 'S', x + w - 10, y + 60, f > 0.25 ? PP.br2 : PP.rd2, { a: 'r', sh: false });
  } else {
    // between orders: a thank-you and the next one coming
    D.text(S.srv ? 'THANK YOU!' : 'NEXT ORDER', x + w / 2, y + 34, S.srv ? PP.gr2 : PP.br2, { a: 'c', s: 2, sh: false });
    for (let i = 0; i < 3; i++) D.rect(x + w / 2 - 14 + i * 12, y + 64, 6, 6, ((t >> 4) % 3) === i ? PP.rd2 : PP.wh0);
  }
};
// the syrup bottle: two doses; it glows while the tower is glued
G.bottle = function (x, y, t) {
  const S = this.S, f = clamp((S.syrup || 0) / 100, 0, 1), g = D.g, glue = S.T && S.T.glue > 0;
  const bx = x + 6, by = y + 22, bw = 36, bh = 54;
  D.rect(bx + 9, y, 18, 10, PP.ink); D.rect(bx + 11, y + 2, 14, 8, PP.br3);
  D.rect(bx + 7, y + 10, 22, 14, PP.ink); D.rect(bx + 9, y + 10, 18, 14, PP.sb4);
  D.rect(bx - 2, by - 2, bw + 4, bh + 4, PP.ink); D.rect(bx, by, bw, bh, PP.sb4);
  const fh = Math.round((bh - 4) * f); D.rect(bx + 2, by + bh - 2 - fh, bw - 4, fh, f >= T.SYR_COST / 100 ? PP.sy2 : PP.sy1);
  if (fh > 2) D.rect(bx + 2, by + bh - 2 - fh, bw - 4, 2, PP.sy4);
  D.rect(bx + 4, by + 4, 3, bh - 8, PP.white);
  // the dose marks
  D.rect(bx + bw - 10, by + 2 + Math.round((bh - 4) / 2), 8, 2, PP.ink);
  D.rect(bx + 6, by + 16, bw - 12, 18, PP.wh2); g.fillStyle = PP.rd2; D.rect(bx + 15, by + 20, 6, 6, PP.rd2); D.rect(bx + 13, by + 22, 10, 3, PP.rd2);
  if (glue) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35 + 0.2 * Math.sin(t * 0.4); D.rect(bx - 6, by - 6, bw + 12, bh + 12, PP.sy2); g.restore(); }
  K().disc(x + 58, y + 62, 11, PP.ink); K().disc(x + 58, y + 62, 9, f >= T.SYR_COST / 100 ? PP.gr2 : PP.gy2);
  D.text('A', x + 58, y + 58, PP.white, { a: 'c', sh: false });
  D.text('SYRUP', x + 48, y + 78, f >= T.SYR_COST / 100 ? PP.sy4 : PP.gy3, { sh: PP.ink });
};
// the balance: a spirit level; its bubble is the tower's lean, red at the ends
G.levelBar = function (cx, y, t) {
  const S = this.S, lk = clamp(this.leanK(), -1.1, 1.1), w = 220, x = cx - w / 2, danger = Math.abs(lk) > 0.72;
  D.rect(x - 4, y - 4, w + 8, 22, PP.ink); D.rect(x - 2, y - 2, w + 4, 18, PP.gd1); D.rect(x, y, w, 14, PP.mn3);
  D.rect(x, y, 30, 14, PP.rd3); D.rect(x + w - 30, y, 30, 14, PP.rd3); D.rect(x + 30, y, 2, 14, PP.ink); D.rect(x + w - 32, y, 2, 14, PP.ink);
  D.rect(cx - 13, y, 2, 14, PP.mn1); D.rect(cx + 11, y, 2, 14, PP.mn1);
  D.rect(x, y, w, 3, PP.mn4);
  const bx = Math.round(cx + lk * (w / 2 - 14));
  const bc = danger ? (blink(t, 2) ? PP.rd4 : PP.white) : PP.white;
  D.rect(bx - 11, y + 2, 22, 10, PP.ink); D.rect(bx - 10, y + 3, 20, 8, bc); D.rect(bx - 8, y + 4, 6, 2, PP.white);
  if (S.T && S.T.glue > 0) D.text('GLUED', cx, y - 14, PP.sy4, { a: 'c', sh: PP.ink });
  else if (danger) D.text(lk > 0 ? 'LEAN →' : '← LEAN', cx, y - 14, blink(t, 2) ? PP.rd3 : PP.white, { a: 'c', sh: PP.ink });
};
// the words: messages and score pops
G.drawWords = function (ctx) {
  const S = this.S;
  for (const m of S.msg) {
    const k = outB(k01(m.t, 0, 10)), out = m.t > m.life - 10 ? (m.life - m.t) / 10 : 1;
    if (out <= 0) continue;
    if (m.size === 2) big(m.txt, 320, m.y - Math.round((1 - k) * 30), BIG(m.col === PP.rd3 ? 'red' : m.col === PP.gd3 ? 'gold' : 'pink', 5, { a: 'c', ital: 3, fx: i => ({ dy: Math.round(Math.sin(m.t * 0.2 + i * 0.6) * 2) }) }));
    else if (m.size === 1) big(m.txt, 320, m.y - Math.round((1 - k) * 16), BIG(m.col === PP.rd3 ? 'red' : m.col === PP.gd3 ? 'gold' : m.col === PP.pk3 ? 'pink' : 'cream', 3, { a: 'c', ital: 2 }));
    else D.text(m.txt, 320, m.y - Math.min(14, m.t * 0.4), m.col, { a: 'c', s: 2, sh: PP.ink });
  }
  for (const p of S.pops) { const y = p.y - Math.min(30, p.t); D.text(p.txt, p.x, y, p.t & 4 ? PP.white : p.col, { a: 'c', s: 2, sh: PP.ink }); }
};
// the last heart gone: the place dims under the fallen tower
G.drawDown = function () {
  const S = this.S, t = S.t;
  K().dim(640, 480, PP.ink, Math.min(8, t / 10));
  if (t > 20) big('CLOSED!', 320, 190, BIG('red', 6, { a: 'c', ital: 4, fx: i => ({ dy: Math.round((1 - outB(k01(t, 20 + i * 3, 40 + i * 3))) * -100) }) }));
};
})();
