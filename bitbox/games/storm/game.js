/* STORM HERDER — BITBOX YOKO (320×240) one-screen herding action. claude/bitbox-storm-spec.md is the spec.
   Smoke the border collie has to get the flock into the pen before the storm breaks. Sheep walk away from her; a bark
   (A) pushes the ones near her hard, a dash (B, held) gets her round fast but rushed sheep scatter. Wolves come in from
   the edges and go for a sheep standing on its own (one with fewer than three others close by is fair game); a bark or
   running into a wolf drives it off, and one carrying a sheep drops it (SAVED!). When the gauge is down to its last part
   the storm breaks: the music turns, the rain thickens and lightning strikes where its shadow shows (it stuns Smoke and
   scatters the sheep). Enough sheep in the pen (the farm's quota) when the last free one is in, or when the gauge runs
   out, clears the farm; fewer than the quota left, or the storm coming with too few in, is a miss and the farm starts
   again. Plain BB.PAL drawing; state S is plain JSON (seeded RNG), the level L is rebuilt from stages.js. */
(function () {
'use strict';
const { D, IN, rng } = BB, K = BBCard;
BB.defSprites(window.StormSprites);
const STAGES = window.StormStages;
const SW = 320, SH = 240, RECKEY = 'storm';
const FX0 = 6, FX1 = 314, FY0 = 44, FY1 = 222;    // the field
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// a smooth tint over a band of the screen: k 0…1 of colour c. Not a dither: a regular grid of dark dots under the
// scanlines looks like dirt on the glass (こあ2 2026-12-15「黒いドットがいっぱいで汚く見えます」)
const shade = (c, k, y0, y1) => { if (k > 0) K.alpha(Math.min(1, k), () => D.rect(0, y0 || 0, SW, (y1 == null ? SH : y1) - (y0 || 0), c)); };
// ground: one colour with tufts of a second, scattered (seeded), not a checkerboard
function ground(x, y, w, h, c, c2, n, seed) {
  D.rect(x, y, w, h, c); const r = K.rnd(seed || 9);
  for (let i = 0; i < n; i++) { const tx = x + Math.floor(r() * w), ty = y + Math.floor(r() * h), l = 2 + Math.floor(r() * 3); D.rect(tx, ty, l, 1, c2); if (r() < 0.5) D.px(tx + 1, ty - 1, c2); }
}
const hyp = Math.hypot;
const PROP = { tree: { r: 6, oy: -3, w: 18, h: 19 }, rock: { r: 7, oy: -3, w: 14, h: 8 }, bush: { r: 6, oy: -3, w: 14, h: 8 } };
const THEME = {
  meadow: { g: ['h', 'i'], dots: ['g', 'j'], fl: ['l', 'D', 's'], dusk: 0 },
  pond: { g: ['i', 'h'], dots: ['j', 'g'], fl: ['D', 'x', 'l'], dusk: 2 },
  crag: { g: ['i', 'j'], dots: ['k', 'h'], fl: ['8', 'D'], dusk: 4 },
};

/* ---------------- the farm's geometry: fences as thin boxes, the pen's inside, the props as circles ---------------- */
function level(def) {
  const p = def.pen, T = 3, walls = [];
  const side = (k, x, y, w, h) => {   // one side of the pen, with the gate cut out of it
    if (p.gate !== k) { walls.push({ x, y, w, h }); return; }
    if (k === 'l' || k === 'r') { walls.push({ x, y, w, h: p.g0 - y }); walls.push({ x, y: p.g1, w, h: y + h - p.g1 }); }
    else { walls.push({ x, y, w: p.g0 - x, h }); walls.push({ x: p.g1, y, w: x + w - p.g1, h }); }
  };
  side('t', p.x, p.y, p.w, T); side('b', p.x, p.y + p.h - T, p.w, T); side('l', p.x, p.y, T, p.h); side('r', p.x + p.w - T, p.y, T, p.h);
  // the chute: two short rails out from the gate's posts
  const CH = 16, chute = [];
  if (p.gate === 'l') { chute.push({ x: p.x - CH, y: p.g0 - 1, w: CH, h: T }, { x: p.x - CH, y: p.g1 - 2, w: CH, h: T }); }
  if (p.gate === 'r') { chute.push({ x: p.x + p.w, y: p.g0 - 1, w: CH, h: T }, { x: p.x + p.w, y: p.g1 - 2, w: CH, h: T }); }
  if (p.gate === 't') { chute.push({ x: p.g0 - 1, y: p.y - CH, w: T, h: CH }, { x: p.g1 - 2, y: p.y - CH, w: T, h: CH }); }
  if (p.gate === 'b') { chute.push({ x: p.g0 - 1, y: p.y + p.h, w: T, h: CH }, { x: p.g1 - 2, y: p.y + p.h, w: T, h: CH }); }
  for (const c of chute) walls.push(c);
  const inner = { x0: p.x + T + 3, y0: p.y + T + 4, x1: p.x + p.w - T - 3, y1: p.y + p.h - T - 2 };
  const circ = def.props.map(q => ({ x: q.x, y: q.y + PROP[q.k].oy, r: PROP[q.k].r }));
  // the gate's mouth (a point just outside it) and the way in, for the attract's autopilot and the wolves' paths
  const gm = p.gate === 'l' ? { x: p.x - 24, y: (p.g0 + p.g1) / 2, dx: 1, dy: 0 } : p.gate === 'r' ? { x: p.x + p.w + 24, y: (p.g0 + p.g1) / 2, dx: -1, dy: 0 }
    : p.gate === 't' ? { x: (p.g0 + p.g1) / 2, y: p.y - 24, dx: 0, dy: 1 } : { x: (p.g0 + p.g1) / 2, y: p.y + p.h + 24, dx: 0, dy: -1 };
  return { def, pen: p, walls, chute, inner, circ, pond: def.pond || null, mouth: gm };
}

/* ---------------- the game ---------------- */
const G = {
  id: 'storm', name: 'STORM HERDER', screen: 'yoko', w: SW, h: SH, color: '#6cc644',
  music: window.StormMusic,
  resumeSong(S) { return S.phase === 'storm' ? 'storm' : 'st1'; },
  saveLabel(S) { return 'FARM ' + (S.stage + 1); },
  padLabels: { a: 'shBark', b: 'shDash' },
  howKeys(touch) {
    return touch ? [['✚', 'shMove'], ['A', 'shBarkK'], ['B', 'shDashK'], ['★', 'shGoalK']]
      : [['← → ↑ ↓', 'shMove'], ['Z / Space', 'shBarkK'], ['X / Shift', 'shDashK'], ['★', 'shGoalK']];
  },
  i18n: window.StormI18n || {},
  logoAt: [160, 60],
  glow: 0.7,
  noPause: ['entry', 'select', 'continue'],
  noPauseMenu: ['gameover', 'entry', 'clear', 'miss'],
  S: null, L: null,
  boot() { this.S = this.attractState(); },
  def() { return STAGES[this.S.stage || 0]; },
  attractState() { return { mode: 'title', t: 0, seed: 7 }; },
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'SMK', s: 60000 }, { n: 'BAA', s: 45000 }, { n: 'EWE', s: 35000 }, { n: 'RAM', s: 28000 }, { n: 'LMB', s: 22000 }, { n: 'WLF', s: 16000 }, { n: 'BRN', s: 12000 }, { n: 'HAY', s: 8000 }, { n: 'BIT', s: 5000 }, { n: 'BOX', s: 2000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(3, 1 + Math.floor(n / 3)); },
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY]; this.S = { mode: 'select', t: 0, sel: g === 'arcade' ? 1 : 0, seed: 11 }; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any stage
  dbg: {
    stages() { return STAGES.map(s => s.name); }, inv: false,
    jump(i) { this.S.stage = i; this.loadStage(); },
  },
  newGame(gm) {
    gm = gm === 'arcade' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'intro', t: 0, stage: 0, score: 0, lives: 3, nextLife: 30000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm,
      cont: gm === 'arcade' ? 0 : this.contStock(), conts: 0 };
    BB.dipRun(this.S, this.id);   // the operator's DIP settings (core.js)
    this.loadStage();
  },
  R() { return rng(this.S); },
  // the storm gauge: shorter at a higher rank (core.js BB.rk)
  stormLen(def) { return Math.round(def.time * 60 / BB.rk(this.S, 0.06)); },
  wolfSpd() { return BB.rk(this.S, 0.08); },
  loadStage() {
    const S = this.S, def = this.def();
    this.L = level(def);
    S.storm = S.total = this.stormLen(def);
    S.phase = 'calm'; S.time = 0; S.penned = 0; S.lost = 0; S.combo = 0; S.comboT = 0; S.wi = 0; S.nid = 1;
    S.wo = []; S.fx = []; S.pops = []; S.bolts = []; S.marks = []; S.boltT = 0; S.shake = 0; S.flash = 0; S.gate = 0; S.saved = 0; S.chased = 0;
    S.P = { x: def.dog.x, y: def.dog.y, vx: 0, vy: 0, dir: -1, an: 0, cd: 0, st: 90, tired: 0, dash: 0, stun: 0, bark: 0 };
    S.sh = [];
    // the flock grazes in small groups at the start: rounding them up is the first job
    const grp = [].concat(def.flock), at = [];
    for (const f of grp) for (let j = 0; j < (f.n || def.sheep); j++) at.push([f, j, f.n || def.sheep]);
    for (let i = 0; i < def.sheep; i++) {
      const [f, j, n] = at[i] || at[0], a = j / n * Math.PI * 2 + this.R() * 0.6, d = f.r * (0.35 + 0.65 * Math.sqrt(this.R()));
      S.sh.push({ id: i, x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d * 0.8, vx: 0, vy: 0, st: 'free', pan: 0, calm: 60 + i * 7, face: this.R() < 0.5 ? 1 : -1, an: this.R() * 4, wt: 0, wa: 0, nb: 0 });
    }
    S.mode = 'intro'; S.t = 0; Chip.stop(); Chip.play('start');
  },
  pop(x, y, n, c, t) { const S = this.S; for (const q of S.pops) if (q.t > 30 && Math.abs(q.x - x) < 36 && Math.abs(q.y - y) < 9) y = q.y - 9; S.pops.push({ x, y, t: t || 50, n: String(n), c: c || '7' }); },
  addScore(n, x, y, c) {
    const S = this.S; S.score += n;
    if (x != null) this.pop(x, y, n, c);
    if (S.score >= S.nextLife * BB.ext(S)) { S.lives++; S.nextLife += 60000; Chip.sfx('oneup'); this.pop(S.P.x, S.P.y - 24, '1UP!', 'C', 80); }
  },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.stepAttract();
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') return this.stepSelect();
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'gameover') {
      if (S.t > (S.fin ? 900 : 480) || (S.t > (S.fin ? 180 : 90) && (IN.p('a') || IN.p('st') || IN.p('b')))) this.afterGame();
      return;
    }
    if (S.mode === 'intro') {
      this.stepFlock(true); this.stepFx();
      if (S.t > 220 || (S.t > 60 && (IN.p('a') || IN.p('st')))) { S.mode = 'play'; S.t = 0; Chip.play('st1'); }
      return;
    }
    if (S.mode === 'clear') return this.stepClear();
    if (S.mode === 'miss') return this.stepMiss();
    this.stepPlay();
  },
  stepPlay() {
    const S = this.S;
    S.time++;
    if (S.storm > 0) S.storm--;
    if (S.phase === 'calm' && S.storm < S.total * 0.3) {
      S.phase = 'storm'; S.boltT = 90; Chip.play('storm'); Chip.sfx('thunder'); S.flash = 10; S.shake = 10;
      this.pop(160, 120, 'THE STORM BREAKS!', 'l', 110);
    }
    // the wolves come in on the farm's schedule (the part of the gauge gone)
    const gone = 1 - S.storm / S.total, wl = this.def().wolves;
    while (S.wi < wl.length && gone >= wl[S.wi].at) { this.addWolf(wl[S.wi].side); S.wi++; }
    this.stepDog();
    this.stepFlock(false);
    this.stepWolves();
    this.stepBolts();
    this.stepFx();
    if (S.comboT > 0 && --S.comboT === 0) S.combo = 0;
    // how it ends
    const def = this.def(), free = S.sh.filter(a => a.st === 'free' || a.st === 'grab').length;
    if (S.penned + free < def.quota) return this.miss('lost');
    if (free === 0) return this.stageClear();
    if (S.storm <= 0) return S.penned >= def.quota ? this.stageClear() : this.miss('storm');
  },

  /* ---------------- Smoke ---------------- */
  stepDog() {
    const S = this.S, P = S.P;
    if (P.cd > 0) P.cd--;
    if (P.bark > 0) P.bark--;
    if (P.stun > 0) { P.stun--; P.vx *= 0.8; P.vy *= 0.8; P.x += P.vx; P.y += P.vy; this.solve(P, 6, true); P.dash = 0; return; }
    const dx = (IN.h('r') ? 1 : 0) - (IN.h('l') ? 1 : 0), dy = (IN.h('d') ? 1 : 0) - (IN.h('u') ? 1 : 0);
    const want = IN.h('b') && (dx || dy) && !P.tired;
    if (want) { if (!P.dash) Chip.sfx('dash'); P.dash = 1; P.st -= 1; if (P.st <= 0) { P.st = 0; P.tired = 1; } }
    else { P.dash = 0; P.st = Math.min(90, P.st + 0.55); if (P.tired && P.st > 36) P.tired = 0; }
    const spd = P.dash ? 2.7 : 1.6, n = hyp(dx, dy) || 1;
    P.vx += (dx / n * spd - P.vx) * 0.28; P.vy += (dy / n * spd - P.vy) * 0.28;
    if (!dx && !dy) { P.vx *= 0.8; P.vy *= 0.8; }
    P.x += P.vx; P.y += P.vy;
    this.solve(P, 6, true);
    if (dx) P.dir = dx;
    P.an += hyp(P.vx, P.vy) * 0.16;
    if (P.dash && (S.t & 3) === 0) S.fx.push({ k: 'dust', x: P.x - P.dir * 8, y: P.y + 4, vx: -P.vx * 0.2, vy: -0.2, t: 0, life: 14 });
    if (IN.p('a') && P.cd === 0) this.bark();
  },
  bark() {
    const S = this.S, P = S.P;
    P.cd = 26; P.bark = 16; Chip.sfx('bark');
    S.fx.push({ k: 'ring', x: P.x + P.dir * 8, y: P.y - 4, t: 0, life: 18 });
    let bleat = 0;
    for (const a of S.sh) {
      if (a.st !== 'free') continue;
      const ex = a.x - P.x, ey = a.y - P.y, d = hyp(ex, ey) || 1;
      if (d > 70) continue;
      const k = 1 - d / 70, f = 1.5 * k + 0.45;
      a.vx += ex / d * f; a.vy += ey / d * f; a.pan = Math.max(a.pan, 46); a.calm = 0; bleat++;
    }
    if (bleat && this.R() < 0.6) Chip.sfx('bleat');
    for (const w of S.wo) if (['enter', 'stalk', 'lunge', 'carry'].includes(w.st) && hyp(w.x - P.x, w.y - P.y) < 80) this.scare(w, false);
  },
  // push a body (circle of radius r) out of what stands in the field: props, the pond, the fences, the field's edge
  pondOut(o, r) {
    const pd = this.L.pond; if (!pd) return;
    const ex = o.x - pd.x, ey = o.y - pd.y, q = (ex / (pd.rx + r * 0.6)) ** 2 + (ey / (pd.ry + r * 0.6)) ** 2;
    if (q < 1) { const s = 1 / Math.sqrt(Math.max(q, 0.0001)); o.x = pd.x + ex * s; o.y = pd.y + ey * s; }
  },
  solve(o, r, dog) {
    const L = this.L;
    for (const c of L.circ) { const ex = o.x - c.x, ey = o.y - c.y, d = hyp(ex, ey), m = c.r + r * 0.7; if (d < m) { const k = d > 0.01 ? (m - d) / d : 1; o.x += ex * k; o.y += ey * k; } }
    this.pondOut(o, r);
    const rr = dog ? r - 2 : r * 0.55;
    for (const w of L.walls) {
      const cx = clamp(o.x, w.x, w.x + w.w), cy = clamp(o.y, w.y, w.y + w.h), ex = o.x - cx, ey = o.y - cy, d = hyp(ex, ey);
      if (d < rr) {
        if (d > 0.01) { o.x += ex / d * (rr - d); o.y += ey / d * (rr - d); }
        else { const l = o.x - w.x, rt = w.x + w.w - o.x, t = o.y - w.y, b = w.y + w.h - o.y, m = Math.min(l, rt, t, b); if (m === l) o.x = w.x - rr; else if (m === rt) o.x = w.x + w.w + rr; else if (m === t) o.y = w.y - rr; else o.y = w.y + w.h + rr; }
        if (o.vx != null) { if (Math.abs(ex) > Math.abs(ey)) o.vx *= -0.3; else o.vy *= -0.3; }
      }
    }
    if (o.x < FX0 + r) { o.x = FX0 + r; if (o.vx < 0) o.vx *= -0.4; }
    if (o.x > FX1 - r) { o.x = FX1 - r; if (o.vx > 0) o.vx *= -0.4; }
    if (o.y < FY0 + r * 0.6) { o.y = FY0 + r * 0.6; if (o.vy < 0) o.vy *= -0.4; }
    if (o.y > FY1 - 2) { o.y = FY1 - 2; if (o.vy > 0) o.vy *= -0.4; }
  },

  /* ---------------- the flock ---------------- */
  stepFlock(still) {
    const S = this.S, P = S.P, L = this.L, I = L.inner, sh = S.sh;
    for (const a of sh) {
      if (a.st === 'grab' || a.st === 'gone') continue;
      if (a.st === 'pen') { this.stepPenned(a); continue; }
      let n = 0, cx = 0, cy = 0, avx = 0, avy = 0; a.nb = 0;
      for (const b of sh) {
        if (b === a || b.st !== 'free') continue;
        const ex = a.x - b.x, ey = a.y - b.y, d = hyp(ex, ey);
        if (d < 24) a.nb++;
        if (d < 46) { n++; cx += b.x; cy += b.y; avx += b.vx; avy += b.vy; }
        if (d < 12 && d > 0.01) { const k = (12 - d) / 12 * 0.14; a.vx += ex / d * k; a.vy += ey / d * k; }
      }
      if (n) { const ck = a.pan ? 0.0016 : 0.0034; a.vx += (cx / n - a.x) * ck; a.vy += (cy / n - a.y) * ck; a.vx += (avx / n - a.vx) * 0.03; a.vy += (avy / n - a.vy) * 0.03; }
      let pushed = 0;
      if (!still) {
        // Smoke: the sheep walk away from her (further and harder when she runs at them)
        const ex = a.x - P.x, ey = a.y - P.y, d = hyp(ex, ey) || 1, R = P.dash ? 62 : 48;
        if (d < R && !P.stun) { const k = (1 - d / R) * (P.dash ? 0.3 : 0.19); a.vx += ex / d * k; a.vy += ey / d * k; pushed = 1; if (d < R * 0.55) a.pan = Math.max(a.pan, P.dash ? 42 : 10); }
        for (const w of S.wo) {
          if (w.st === 'gone' || w.st === 'flee') continue;
          const wx = a.x - w.x, wy = a.y - w.y, wd = hyp(wx, wy) || 1;
          if (wd < 50) { const k = (1 - wd / 50) * 0.2; a.vx += wx / wd * k; a.vy += wy / wd * k; pushed = 1; a.pan = Math.max(a.pan, 24); }
        }
        // the gate draws them in a little once they stand at its mouth (the way sheep follow a gap)
        const m = L.mouth, mx = m.x - a.x, my = m.y - a.y, md = hyp(mx, my);
        if (md < 40) {
          // in line with the gap (between the chute's rails): walk on in. Beside it: drift to the front of the chute first
          const lat = (a.x - m.x) * -m.dy + (a.y - m.y) * m.dx, half = (L.pen.g1 - L.pen.g0) / 2;
          if (Math.abs(lat) < half - 3) { a.vx += m.dx * 0.05 + m.dy * lat * 0.004; a.vy += m.dy * 0.05 - m.dx * lat * 0.004; }
          else { a.vx += mx / (md || 1) * 0.035; a.vy += my / (md || 1) * 0.035; }
        }
      }
      if (pushed || a.pan) a.calm = 0; else a.calm++;
      // grazing: they slow and drift now and then
      if (a.calm > 30) {
        a.vx *= 0.86; a.vy *= 0.86;
        if (a.wt > 0) { a.wt--; a.vx += Math.cos(a.wa) * 0.03; a.vy += Math.sin(a.wa) * 0.03; }
        else if (this.R() < 0.006) { a.wa = this.R() * Math.PI * 2; a.wt = 26 + Math.floor(this.R() * 30); if (this.R() < 0.25) Chip.sfx('baa'); }
      }
      const damp = a.pan ? 0.95 : 0.9; a.vx *= damp; a.vy *= damp;
      const v = hyp(a.vx, a.vy), mx2 = a.pan ? 1.6 : 0.9; if (v > mx2) { a.vx *= mx2 / v; a.vy *= mx2 / v; }
      a.x += a.vx; a.y += a.vy;
      this.solve(a, 7, false);
      if (Math.abs(a.vx) > 0.12) a.face = a.vx > 0 ? 1 : -1;
      a.an += hyp(a.vx, a.vy) * 0.3;
      if (a.pan > 0) a.pan--;
      // in the pen?
      const pp = L.pen;
      if (!still && a.x > pp.x + 4 && a.x < pp.x + pp.w - 4 && a.y > pp.y + 5 && a.y < pp.y + pp.h - 3) this.penSheep(a);
    }
  },
  penSheep(a) {
    const S = this.S;
    a.st = 'pen'; a.pan = 0; a.calm = 0; S.penned++;
    S.combo = S.comboT > 0 ? Math.min(5, S.combo + 1) : 1; S.comboT = 100;
    const pts = 500 * S.combo;
    this.addScore(pts, a.x, a.y - 14, S.combo > 1 ? 'm' : '7');
    if (S.combo > 1) this.pop(a.x, a.y - 22, 'FLOCK x' + S.combo, 'l', 60);
    Chip.sfx('pen');
    for (let i = 0; i < 5; i++) S.fx.push({ k: 'star', x: a.x, y: a.y - 6, vx: Math.cos(i * 1.26) * 1.2, vy: Math.sin(i * 1.26) * 1.2 - 0.4, t: 0, life: 16 });
  },
  stepPenned(a) {
    const S = this.S, I = this.L.inner;
    for (const b of S.sh) { if (b === a || b.st !== 'pen') continue; const ex = a.x - b.x, ey = a.y - b.y, d = hyp(ex, ey); if (d < 11 && d > 0.01) { const k = (11 - d) / 11 * 0.1; a.vx += ex / d * k; a.vy += ey / d * k; } }
    if (a.wt > 0) { a.wt--; a.vx += Math.cos(a.wa) * 0.02; a.vy += Math.sin(a.wa) * 0.02; }
    else if (this.R() < 0.008) { a.wa = this.R() * Math.PI * 2; a.wt = 20 + Math.floor(this.R() * 20); }
    // they wander off the gate a little, so the way in stays clear for the next ones
    const m = this.L.mouth; if (hyp(a.x - m.x, a.y - m.y) < 60) { a.vx += m.dx * 0.012; a.vy += m.dy * 0.012; }
    a.vx *= 0.88; a.vy *= 0.88; a.x += a.vx; a.y += a.vy;
    a.x = clamp(a.x, I.x0, I.x1); a.y = clamp(a.y, I.y0, I.y1);
    if (Math.abs(a.vx) > 0.08) a.face = a.vx > 0 ? 1 : -1;
    a.an += hyp(a.vx, a.vy) * 0.3; a.calm++;
  },

  /* ---------------- the wolves ---------------- */
  addWolf(side) {
    const S = this.S, r = this.R();
    const p = side === 'l' ? { x: -14, y: FY0 + 30 + r * (FY1 - FY0 - 60) } : side === 'r' ? { x: SW + 14, y: FY0 + 30 + r * (FY1 - FY0 - 60) } : { x: 40 + r * 240, y: SH + 10 };
    S.wo.push({ id: S.nid++, x: p.x, y: p.y, vx: 0, vy: 0, st: 'enter', t: 0, tg: -1, face: side === 'r' ? -1 : 1, an: 0, cd: 60, back: 0, hit: 0 });
    Chip.sfx('howl');
    this.pop(clamp(p.x, 40, 280), clamp(p.y, 60, 206), 'WOLF!', 'p', 70);
  },
  // the sheep a wolf goes for: one on its own, far from Smoke, near the wolf
  pickTarget(w) {
    const S = this.S, P = S.P; let best = null, bs = 1e9;
    for (const a of S.sh) { if (a.st !== 'free') continue; const s = a.nb * 40 - hyp(a.x - P.x, a.y - P.y) * 0.5 + hyp(a.x - w.x, a.y - w.y) * 0.3; if (s < bs) { bs = s; best = a; } }
    return best;
  },
  wolfMove(w, tx, ty, spd, k) {
    const ex = tx - w.x, ey = ty - w.y, d = hyp(ex, ey) || 1;
    w.vx += (ex / d * spd - w.vx) * (k || 0.12); w.vy += (ey / d * spd - w.vy) * (k || 0.12);
  },
  stepWolves() {
    const S = this.S, P = S.P, ws = this.wolfSpd();
    for (const w of S.wo) {
      w.t++; if (w.cd > 0) w.cd--; if (w.hit > 0) w.hit--;
      if (w.st === 'gone') {
        if (--w.back <= 0 && S.storm > 240) { const sd = ['l', 'r', 'b'][Math.floor(this.R() * 3)]; const nw = S.wo.length; this.addWolf(sd); const q = S.wo.pop(); Object.assign(w, q, { id: w.id }); void nw; }
        continue;
      }
      const tgt = w.tg >= 0 ? S.sh[w.tg] : null;
      if (w.st === 'enter') {
        this.wolfMove(w, 160, 130, 1.2 * ws);
        if (w.x > FX0 + 16 && w.x < FX1 - 16 && w.y > FY0 + 10 && w.y < FY1 - 12) { w.st = 'stalk'; w.t = 0; }
      } else if (w.st === 'stalk') {
        if (w.t % 20 === 1 || !tgt || tgt.st !== 'free') { const a = this.pickTarget(w); w.tg = a ? a.id : -1; }
        const a = w.tg >= 0 ? S.sh[w.tg] : null;
        if (!a) { this.wolfMove(w, 160, 130, 0.6 * ws); }
        else if (a.nb >= 3) {
          // the flock is tight: circle it, waiting for one to stray
          let cx = 0, cy = 0, n = 0; for (const b of S.sh) if (b.st === 'free' && hyp(b.x - a.x, b.y - a.y) < 30) { cx += b.x; cy += b.y; n++; }
          cx /= n; cy /= n; const ang = Math.atan2(w.y - cy, w.x - cx) + 0.02;
          this.wolfMove(w, cx + Math.cos(ang) * 58, cy + Math.sin(ang) * 46, 0.9 * ws);
        } else {
          this.wolfMove(w, a.x, a.y, 1.15 * ws);
          if (hyp(a.x - w.x, a.y - w.y) < 38 && w.cd === 0) { w.st = 'lunge'; w.t = 0; }
        }
        // wary of the dog
        const ex = w.x - P.x, ey = w.y - P.y, d = hyp(ex, ey) || 1;
        if (d < 46 && !P.stun) { w.vx += ex / d * 0.22; w.vy += ey / d * 0.22; }
      } else if (w.st === 'lunge') {
        if (!tgt || tgt.st !== 'free') { w.st = 'stalk'; w.t = 0; w.cd = 60; }
        else {
          this.wolfMove(w, tgt.x, tgt.y, 2.3 * ws, 0.25);
          if (hyp(tgt.x - w.x, tgt.y - w.y) < 8) { w.st = 'carry'; w.t = 0; tgt.st = 'grab'; Chip.sfx('grab'); this.pop(w.x, w.y - 18, 'HELP!', 's', 50); }
          else if (w.t > 40) { w.st = 'stalk'; w.t = 0; w.cd = 90; }
        }
      } else if (w.st === 'carry') {
        // off to the nearest edge (not the top: the storm is there)
        const ex = Math.min(w.x, SW - w.x), eb = SH - w.y;
        const tx = eb < ex ? w.x : (w.x < SW / 2 ? -30 : SW + 30), ty = eb < ex ? SH + 30 : w.y;
        this.wolfMove(w, tx, ty, 0.95 * ws);
        if (tgt) { tgt.x = w.x + w.face * 12; tgt.y = w.y - 2; tgt.face = w.face; }
        if (w.x < -16 || w.x > SW + 16 || w.y > SH + 14) {
          if (tgt) { tgt.st = 'gone'; S.lost++; } Chip.sfx('lost');
          this.pop(clamp(w.x, 30, 290), clamp(w.y, 60, 210), 'LOST!', 'q', 60);
          w.st = 'gone'; w.back = 600; w.tg = -1;
        }
      } else if (w.st === 'flee') {
        const ex = w.x - P.x, ey = w.y - P.y, d = hyp(ex, ey) || 1;
        w.vx += ex / d * 0.3; w.vy += Math.max(0.05, ey / d * 0.3); const v = hyp(w.vx, w.vy); if (v > 2.6) { w.vx *= 2.6 / v; w.vy *= 2.6 / v; }
        if (w.x < -16 || w.x > SW + 16 || w.y > SH + 14 || w.y < 0) { w.st = 'gone'; w.back = 420 + Math.floor(this.R() * 300); w.tg = -1; }
      }
      w.x += w.vx; w.y += w.vy;
      if (w.st === 'stalk' || w.st === 'lunge') this.solve(w, 7, true);
      else if (w.st !== 'gone') this.pondOut(w, 7);   // wolves jump fences, but they go round the pond
      if (Math.abs(w.vx) > 0.15) w.face = w.vx > 0 ? 1 : -1;
      w.an += hyp(w.vx, w.vy) * 0.18;
      // Smoke runs into it
      if (w.st !== 'flee' && w.st !== 'gone' && !P.stun && hyp(w.x - P.x, w.y - P.y) < 14) this.scare(w, true);
    }
  },
  scare(w, touch) {
    const S = this.S, P = S.P;
    if (w.st === 'carry') {
      const a = S.sh[w.tg];
      if (a) { a.st = 'free'; a.pan = 80; const ex = a.x - w.x, ey = a.y - w.y, d = hyp(ex, ey) || 1; a.vx = ex / d * 1.6; a.vy = ey / d * 1.6; }
      S.saved++; this.addScore(1000, w.x, w.y - 16, 'C'); this.pop(w.x, w.y - 26, 'SAVED!', 'B', 70); Chip.sfx('save');
    } else { this.addScore(touch && P.dash ? 500 : 300, w.x, w.y - 16, 'x'); Chip.sfx('scare'); }
    S.chased++;
    w.st = 'flee'; w.t = 0; w.hit = 12; w.tg = -1;
    const ex = w.x - P.x, ey = w.y - P.y, d = hyp(ex, ey) || 1; w.vx = ex / d * 2.4; w.vy = ey / d * 2.4;
    for (let i = 0; i < 4; i++) S.fx.push({ k: 'hit', x: w.x, y: w.y - 4, vx: Math.cos(i * 1.57 + 0.8) * 1.6, vy: Math.sin(i * 1.57 + 0.8) * 1.6, t: 0, life: 10 });
  },

  /* ---------------- the lightning: a shadow, then the strike ---------------- */
  stepBolts() {
    const S = this.S, P = S.P;
    if (S.phase === 'storm' && S.storm > 30) {
      if (--S.boltT <= 0) {
        S.boltT = Math.round((100 + this.R() * 70) / BB.rk(S, 0.1));
        const near = this.R() < 0.5, r = this.R(), r2 = this.R();
        const x = near ? P.x + (r - 0.5) * 40 : FX0 + 20 + r * (FX1 - FX0 - 40), y = near ? P.y + (r2 - 0.5) * 30 : FY0 + 20 + r2 * (FY1 - FY0 - 40);
        S.bolts.push({ x: clamp(x, FX0 + 10, FX1 - 10), y: clamp(y, FY0 + 14, FY1 - 6), t: 0, seed: (this.R() * 1e6) | 0 });
      }
    }
    for (const b of S.bolts) {
      b.t++;
      if (b.t < 54 && b.t % 12 === 1) Chip.sfx('warn');
      if (b.t === 54) {
        Chip.sfx('thunder'); S.flash = 8; S.shake = 8; S.marks.push({ x: b.x, y: b.y, t: 0 });
        if (hyp(P.x - b.x, P.y - b.y) < 16 && !P.stun) { P.stun = 80; P.vx = (P.x - b.x) * 0.2; P.vy = (P.y - b.y) * 0.2; Chip.sfx('zap'); this.pop(P.x, P.y - 22, 'ZAP!', 'l', 50); }
        for (const a of S.sh) { if (a.st !== 'free') continue; const ex = a.x - b.x, ey = a.y - b.y, d = hyp(ex, ey) || 1; if (d < 48) { const k = (1 - d / 48) * 2.6 + 0.4; a.vx += ex / d * k; a.vy += ey / d * k; a.pan = 90; } }
        for (const w of S.wo) if (w.st !== 'gone' && w.st !== 'flee' && w.st !== 'carry' && hyp(w.x - b.x, w.y - b.y) < 44) { w.st = 'flee'; w.t = 0; w.tg = -1; }
        for (let i = 0; i < 8; i++) S.fx.push({ k: 'spark', x: b.x, y: b.y - 2, vx: Math.cos(i * 0.785) * 2, vy: Math.sin(i * 0.785) * 1.4 - 0.6, t: 0, life: 14 });
      }
    }
    S.bolts = S.bolts.filter(b => b.t < 66);
    for (const m of S.marks) m.t++;
    S.marks = S.marks.filter(m => m.t < 150);
  },
  stepFx() {
    const S = this.S;
    for (const f of S.fx) { f.t++; f.x += f.vx || 0; f.y += f.vy || 0; }
    S.fx = S.fx.filter(f => f.t < f.life);
    for (const p of S.pops) { p.t--; p.y -= 0.35; } S.pops = S.pops.filter(p => p.t > 0);
    if (S.shake > 0) S.shake--; if (S.flash > 0) S.flash--;
  },

  /* ---------------- the farm cleared / missed ---------------- */
  stageClear() {
    const S = this.S, def = this.def();
    S.mode = 'clear'; S.t = 0; Chip.stop(); Chip.play('clear');
    const left = S.sh.filter(a => a.st === 'free').length;
    S.tally = { time: Math.ceil(S.storm / 60) * 50, perfect: S.penned === def.sheep ? 5000 : 0, left };
    S.paid = 0; S.doneT = 0;
    for (const w of S.wo) if (w.st !== 'gone') { w.st = 'flee'; w.tg = -1; }
  },
  stepClear() {
    const S = this.S, P = S.P, T = S.tally;
    S.gate = Math.min(1, S.t / 40);
    if (S.t === 40) Chip.sfx('gate');
    // Smoke trots to the gate and sits; the penned sheep mill about
    const m = this.L.mouth, tx = m.x - m.dx * 10, ty = m.y - m.dy * 10;
    if (S.t < 120) { const ex = tx - P.x, ey = ty - P.y, d = hyp(ex, ey); if (d > 2) { P.vx = ex / d * 1.4; P.vy = ey / d * 1.4; P.x += P.vx; P.y += P.vy; if (ex) P.dir = ex > 0 ? 1 : -1; P.an += 0.22; } else { P.vx = P.vy = 0; } }
    for (const a of S.sh) if (a.st === 'pen') this.stepPenned(a);
    for (const w of S.wo) if (w.st === 'flee') { w.x += w.vx; w.y += w.vy; w.an += 0.4; }
    this.stepFx();
    if (S.t > 130 && T.time > 0) { const k = Math.min(T.time, 150); T.time -= k; this.addScore(k); if (S.t % 3 === 0) Chip.sfx('count'); }
    if (S.t > 130 && T.time <= 0 && T.perfect && !S.perT) { S.perT = S.t; this.addScore(T.perfect); Chip.sfx('oneup'); }
    if (S.t > 130 && T.time <= 0 && !S.doneT) S.doneT = S.t + (T.perfect ? 80 : 30);
    if (S.doneT && (S.t > S.doneT + 120 || (S.t > S.doneT + 30 && (IN.p('a') || IN.p('st'))))) {
      S.doneT = 0; S.perT = 0;
      if (S.stage >= STAGES.length - 1) { S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear'); return; }
      S.stage++; this.loadStage();
    }
  },
  miss(why) {
    const S = this.S;
    S.mode = 'miss'; S.t = 0; S.why = why; Chip.stop(); Chip.sfx('thunder'); S.flash = 12; S.shake = 12;
    for (const a of S.sh) if (a.st === 'free') { a.pan = 120; a.vx += (this.R() - 0.5) * 3; a.vy += (this.R() - 0.5) * 3; }
  },
  stepMiss() {
    const S = this.S, P = S.P;
    if (S.t === 50) Chip.play('miss');
    if (S.t === 90 || S.t === 150) { Chip.sfx('thunder'); S.flash = 6; }
    P.vx *= 0.8; P.vy *= 0.8;
    this.stepFlock(true);
    for (const w of S.wo) if (w.st !== 'gone') { w.x += w.vx; w.y += w.vy; w.an += 0.2; }
    this.stepFx();
    if (S.t > 230 || (S.t > 120 && (IN.p('a') || IN.p('st')))) {
      S.lives--;
      if (S.lives <= 0) { if (S.cont > 0) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.stop(); Chip.play('cont'); } else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); } return; }
      this.loadStage();
    }
  },

  /* ---------------- continue / game over / entry / attract ---------------- */
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = S.lv0 || 3; S.score = 0; S.nextLife = 30000; Chip.sfx('coin'); this.loadStage(); return; }
      S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.play('over'); return;
    }
    if (n < 0) { S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('tick');
  },
  afterGame() {
    const S = this.S, sc = this.scores();
    if (S.score > sc[sc.length - 1].s) { S.mode = 'entry'; S.t = 0; const last = BB.load().name; S.name = (typeof last === 'string' && last.length === 3 ? last : 'AAA').split(''); S.ni = 0; Chip.play('entry'); }
    else { this.S = this.attractState(); Chip.play('title'); if (this.onEnd) this.onEnd(); }
  },
  stepEntry() {
    const S = this.S, AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.-♥★';
    let k = AL.indexOf(S.name[S.ni]); if (k < 0) k = 0;
    if (IN.p('u') || IN.p('r')) { k = (k + 1) % AL.length; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('l')) { k = (k + AL.length - 1) % AL.length; Chip.sfx('move'); }
    S.name[S.ni] = AL[k];
    if (IN.p('st')) { Chip.sfx('select'); return this.commitEntry(); }
    if (IN.p('a')) { Chip.sfx('select'); S.ni++; if (S.ni >= 3) return this.commitEntry(); }
    if (IN.p('b') && S.ni > 0) { S.ni--; Chip.sfx('move'); }
    if (BBSel.entryTick(S)) this.commitEntry();   // 20 s, then the name as it stands (js/modesel.js)
  },
  commitEntry() {
    const S = this.S, r = BB.load(); r.scores = r.scores || {};
    const sc = this.scores().concat([{ n: S.name.join(''), s: S.score }]).sort((a, b) => b.s - a.s).slice(0, 10);
    r.scores[this.boardKey(S.gm)] = sc; r.name = S.name.join(''); BB.save(r);
    this.S = this.attractState(); this.S.mode = 'scores'; this.S.board = S.gm; this.S.hl = S.name.join('') + S.score;
    Chip.play('title'); if (this.onEnd) this.onEnd();
  },
  stepAttract() {
    const S = this.S, len = S.mode === 'title' ? 660 : S.mode === 'cast' ? 560 : 480;
    if (S.t > len) { S.mode = S.mode === 'title' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade'][(this.boardTurn = (this.boardTurn || 0) + 1) % 2]; }
  },

  /* ================= draw ================= */
  draw(ctx) {
    const prev = D.use(ctx), S = this.S, m = S.mode;
    BB.useSprites(this.id);
    if (m === 'title' || m === 'cast' || m === 'scores') this.drawAttract();
    else if (m === 'select') this.drawSelect();
    else if (m === 'entry') this.drawEntry();
    else if (m === 'continue') this.drawContinue();
    else if (m === 'gameover') { if (S.fin) this.drawTheEnd(); else this.drawOver(); }
    else {
      this.drawWorld();
      this.drawHud();
      if (m === 'intro') this.drawIntro();
      if (m === 'clear') this.drawClear();
      if (m === 'miss') this.drawMiss();
    }
    D.use(prev);
  },
  // the field of a farm, baked once: grass, flowers, the pond, the pen's straw and its fences
  bakeField(si) {
    this._bg = this._bg || {};
    if (this._bg[si]) return this._bg[si];
    const def = STAGES[si], L = level(def), th = THEME[def.theme], c = BB.cv(SW, SH), prev = D.use(c.getContext('2d')), rnd = K.rnd(31 + si * 7);
    ground(0, 0, SW, SH, th.g[0], th.g[1], 1400, 31 + si * 7);
    for (let i = 0; i < 260; i++) { const x = rnd() * SW, y = FY0 + rnd() * (FY1 - FY0 + 18); D.rect(x, y, 1, 2, th.dots[i & 1]); D.px(x + 1, y + 1, th.dots[i & 1]); }
    for (let i = 0; i < 40; i++) { const x = rnd() * SW, y = FY0 + 6 + rnd() * (FY1 - FY0); D.px(x, y, th.fl[i % th.fl.length]); D.px(x + 1, y, th.fl[i % th.fl.length]); D.px(x, y + 1, 'i'); }
    const pd = L.pond;
    if (pd) {
      const ell = (rx, ry, col) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); D.rect(pd.x - w, pd.y + y, w * 2 + 1, 1, col); } };
      ell(pd.rx + 4, pd.ry + 3, 'F'); ell(pd.rx + 2, pd.ry + 1, 'E'); ell(pd.rx, pd.ry, 'z'); ell(pd.rx - 4, pd.ry - 3, 'y');
      for (let i = 0; i < 7; i++) D.rect(pd.x - 28 + i * 9 + (i & 1) * 3, pd.y - 10 + (i % 3) * 8, 6, 1, 'x');
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, x = pd.x + Math.cos(a) * (pd.rx + 2), y = pd.y + Math.sin(a) * (pd.ry + 1); D.rect(x, y - 6, 1, 6, 'i'); D.rect(x + 2, y - 4, 1, 4, 'j'); D.rect(x, y - 7, 1, 2, 'e'); }
    }
    // the pen: straw on the ground inside
    const p = L.pen;
    ground(p.x + 2, p.y + 2, p.w - 4, p.h - 4, 'F', 'G', 160, 5 + si);
    for (let i = 0; i < 50; i++) { const x = p.x + 4 + rnd() * (p.w - 8), y = p.y + 4 + rnd() * (p.h - 8); D.rect(x, y, 3, 1, i & 1 ? 'm' : 'E'); }
    // the fences: two rails with posts
    for (const w of L.walls) this.fence(w);
    D.use(prev);
    return (this._bg[si] = c);
  },
  fence(w) {
    if (w.w >= w.h) {
      D.rect(w.x, w.y - 3, w.w, 1, 'c'); D.rect(w.x, w.y + 1, w.w, 1, 'c'); D.rect(w.x, w.y - 2, w.w, 1, 'd'); D.rect(w.x, w.y + 2, w.w, 1, 'e');
      for (let x = w.x; x <= w.x + w.w - 2; x += 12) { D.rect(x, w.y - 5, 3, 9, 'e'); D.rect(x, w.y - 5, 2, 8, 'd'); D.px(x, w.y - 5, 'b'); }
      D.rect(w.x + w.w - 3, w.y - 5, 3, 9, 'e'); D.rect(w.x + w.w - 3, w.y - 5, 2, 8, 'd');
    } else {
      D.rect(w.x, w.y, 1, w.h, 'c'); D.rect(w.x + 2, w.y, 1, w.h, 'c'); D.rect(w.x + 1, w.y, 1, w.h, 'd');
      for (let y = w.y; y <= w.y + w.h - 2; y += 12) { D.rect(w.x - 1, y - 4, 5, 7, 'e'); D.rect(w.x - 1, y - 4, 4, 6, 'd'); D.px(w.x - 1, y - 4, 'b'); }
      D.rect(w.x - 1, w.y + w.h - 6, 5, 7, 'e'); D.rect(w.x - 1, w.y + w.h - 6, 4, 6, 'd');
    }
  },
  gone() { const S = this.S; return S.total ? 1 - S.storm / S.total : 0; },
  drawSky(y1, k, t) {
    // k: how near the storm is (0 sunny … 1 broken). The cloud bank thickens, darkens and creeps down
    const sky = k < 0.35 ? 'y' : k < 0.7 ? '4' : '2', c1 = k < 0.35 ? 'D' : k < 0.7 ? '8' : '3', c2 = k < 0.35 ? 'E' : k < 0.7 ? '9' : '1';
    D.rect(0, 0, SW, y1, sky);
    if (k < 0.35) K.alpha(0.35, () => D.rect(0, 0, SW, Math.round(y1 * 0.55), 'x'));
    const n = 9, drift = t * (0.15 + k * 0.5);
    for (let i = 0; i < n; i++) {
      const x = ((i * 47 + drift) % (SW + 80)) - 40, y = y1 - 6 - (i % 3) * 4, r = 10 + (i % 4) * 3;
      K.disc(x, y + 2, r, c2); K.disc(x + r * 0.6, y + 4, r * 0.8, c2); K.disc(x, y, r - 1, c1); K.disc(x - r * 0.7, y + 3, r * 0.6, c1);
    }
    D.rect(0, y1 - 3, SW, 3, c2);
  },
  drawWorld() {
    const S = this.S, L = this.L, g = D.g, t = S.t, P = S.P, k = this.gone();
    const sx = S.shake ? ((S.t & 1) ? 1 : -1) * Math.min(3, S.shake >> 1) : 0, sy = S.shake ? ((S.t & 2) ? 1 : -1) * Math.min(2, S.shake >> 2) : 0;
    g.save(); g.translate(sx, sy);
    g.drawImage(this.bakeField(S.stage), 0, 0);
    // the gate swings shut at the clear
    if (S.gate > 0) this.drawGate(S.gate);
    for (const m of S.marks) { K.disc(m.x, m.y, 5, 'k'); if (m.t < 100) { D.px(m.x - 3, m.y - 1, '9'); D.px(m.x + 2, m.y + 1, '9'); } }
    // the lightning's shadow, growing
    for (const b of S.bolts) if (b.t < 54) {
      const r = 5 + b.t / 54 * 10; K.alpha(0.3 + b.t / 54 * 0.4, () => { for (let yy = -Math.floor(r * 0.6); yy <= r * 0.6; yy++) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (yy / (r * 0.6)) ** 2))); D.rect(b.x - w, b.y + yy, w * 2, 1, '1'); } });
      if (Math.sin(b.t * (0.3 + b.t / 54 * 0.5)) > 0) K.ring(b.x, b.y, r, 'l');
    }
    // everything standing, back to front
    const list = [];
    for (const q of L.def.props) list.push({ y: q.y, f: () => this.drawProp(q) });
    for (const a of S.sh) if (a.st !== 'gone') list.push({ y: a.y, f: () => this.drawSheep(a) });
    for (const w of S.wo) if (w.st !== 'gone') list.push({ y: w.y, f: () => this.drawWolf(w) });
    list.push({ y: P.y, f: () => this.drawDog() });
    list.sort((a, b) => a.y - b.y); for (const o of list) o.f();
    for (const f of S.fx) this.drawFx(f);
    // the storm coming on: the light goes, the rain thickens
    const dk = Math.round(k * 5) + (S.phase === 'storm' ? 1 : 0) + THEME[L.def.theme].dusk * (S.phase === 'storm' ? 0.5 : 0.25);
    shade('I', dk / 16, FY0 - 6, FY1 + 2);
    this.drawRain(S.mode === 'miss' ? 1 : S.phase === 'storm' ? 0.8 : k > 0.45 ? (k - 0.45) * 0.8 : 0, t);
    for (const b of S.bolts) if (b.t >= 54) this.drawBolt(b);
    g.restore();
    this.drawSky(34 + Math.round(k * 6), k, t);
    for (const p of S.pops) D.text(p.n, p.x, p.y, p.c, { a: 'c' });
    if (S.flash > 0) shade('7', S.flash * 0.1);
  },
  drawGate(k) {
    const p = this.L.pen, ln = (p.g1 - p.g0) * k;
    if (p.gate === 'l' || p.gate === 'r') { const x = p.gate === 'l' ? p.x : p.x + p.w - 3; this.fence({ x, y: p.g0, w: 3, h: ln }); }
    else { const y = p.gate === 't' ? p.y : p.y + p.h - 3; this.fence({ x: p.g0, y, w: ln, h: 3 }); }
  },
  drawRain(n, t) {
    if (n <= 0) return;
    const cnt = Math.round(n * 90);
    for (let i = 0; i < cnt; i++) {
      const x = (i * 53 + t * 2 + ((i * i) % 17) * 7) % 340 - 10, y = (i * 37 + t * 7 + (i % 5) * 31) % 232;
      D.rect(x, y, 1, 3, i % 3 ? '5' : '6'); D.px(x - 1, y + 3, '5');
      if (y > 200 && (i & 3) === 0) { D.px(x - 2, y + 6, '6'); D.px(x + 1, y + 6, '6'); }
    }
  },
  drawBolt(b) {
    const r = K.rnd(b.seed), k = b.t - 54;
    if (k > 8) return;
    let x = b.x + (r() - 0.5) * 30, y = 10;
    const col = k < 3 ? '7' : 'l';
    while (y < b.y) { const ny = Math.min(b.y, y + 6 + r() * 10), nx = ny >= b.y ? b.x : x + (r() - 0.5) * 18; const st = Math.max(Math.abs(nx - x), ny - y); for (let i = 0; i <= st; i++) { const px = x + (nx - x) * i / st, py = y + (ny - y) * i / st; D.rect(px - 1, py, 3, 1, 'l'); D.px(px, py, col); } x = nx; y = ny; }
    K.ring(b.x, b.y, 4 + k * 2, k < 4 ? '7' : 'l');
  },
  drawProp(q) {
    const P2 = PROP[q.k];
    D.rect(q.x - 6, q.y - 1, 12, 2, 'j');
    D.spr(q.k, q.x - Math.floor(P2.w / 2), q.y - P2.h + 1);
  },
  drawSheep(a) {
    const S = this.S, t = S.t;
    let k;
    if (a.st === 'grab') k = 'shp';
    else if (S.mode === 'miss' || (S.phase === 'storm' && a.st === 'free' && a.pan > 60)) k = (t >> 2) & 1 ? 'shp' : 'sh1';
    else if (a.pan > 0) k = Math.floor(a.an * 1.5) & 1 ? 'sh1' : 'shp';
    else if (a.calm > 30 && hyp(a.vx, a.vy) < 0.25) k = ((t + a.id * 23) % 90) < 45 ? 'shg0' : 'shg1';
    else k = Math.floor(a.an) & 1 ? 'sh1' : 'sh0';
    if (a.st !== 'grab') D.rect(a.x - 6, a.y, 12, 2, 'j');
    const bob = a.pan > 0 && a.st === 'free' ? -(Math.floor(a.an * 1.5) & 1) : 0;
    D.spr(k, a.x - 8, a.y - 10 + bob, { flip: a.face < 0 });
  },
  drawDog() {
    const S = this.S, P = S.P, t = S.t;
    if (S.mode === 'miss' && S.t > 40) { D.rect(P.x - 7, P.y, 14, 2, 'j'); D.spr('dogwet', P.x - 7, P.y - 12, { flip: P.dir < 0 }); return; }
    let k = 'dogs';
    if (P.bark > 0) k = 'dogb';
    else if (P.stun > 0) k = 'dogs';
    else if (hyp(P.vx, P.vy) > 0.3) k = Math.floor(P.an) & 1 ? 'dog1' : 'dog0';
    D.rect(P.x - 8, P.y, 16, 2, 'j');
    if (P.stun > 0 && (t & 2)) { D.spr(k, P.x - 11, P.y - 12, { flip: P.dir < 0, tint: 'l' }); }
    else D.spr(k, P.x - 11, P.y - 12, { flip: P.dir < 0 });
    if (P.stun > 0) for (let i = 0; i < 3; i++) { const a = t / 6 + i * 2.1; D.spr('bolti', P.x + Math.cos(a) * 9 - 3, P.y - 18 + Math.sin(a) * 3, {}); }
    if (P.st < 90 && S.mode === 'play') { D.rect(P.x - 8, P.y - 17, 16, 3, '1'); D.rect(P.x - 7, P.y - 16, Math.round(14 * P.st / 90), 1, P.tired ? 'p' : 'C'); }
  },
  drawWolf(w) {
    const t = this.S.t, fl = w.st === 'flee', k = (fl ? 'wf' : 'wo') + (Math.floor(w.an) & 1);
    D.rect(w.x - 8, w.y, 16, 2, 'j');
    D.spr(k, w.x - 11, w.y - 11, { flip: w.face < 0, tint: w.hit && (t & 2) ? '7' : null });
    if (w.st === 'carry') { const a = this.S.sh[w.tg]; if (a) D.spr('shp', a.x - 8, a.y - 10 + ((t >> 3) & 1), { flip: a.face < 0 }); }
    if (w.st === 'lunge' && w.t < 10) D.text('!', w.x, w.y - 22, 'p', { a: 'c' });
  },
  drawFx(f) {
    const k = f.t / f.life;
    if (f.k === 'ring') { K.ring(f.x, f.y, 4 + k * 26, k < 0.5 ? '7' : 'l'); if (k < 0.6) K.ring(f.x, f.y, 2 + k * 18, 'D'); if (f.t < 8) D.text('WOOF!', f.x, f.y - 16 - f.t, 'l', { a: 'c' }); }
    else if (f.k === 'dust') D.rect(f.x - 1, f.y - 1, 3 - Math.floor(k * 2), 2, k < 0.5 ? 'E' : 'F');
    else if (f.k === 'star') { D.px(f.x, f.y, 'l'); D.px(f.x - 1, f.y, 'm'); D.px(f.x + 1, f.y, 'm'); D.px(f.x, f.y - 1, 'm'); D.px(f.x, f.y + 1, 'm'); }
    else if (f.k === 'hit') D.rect(f.x - 1, f.y - 1, 2, 2, k < 0.5 ? '7' : 'l');
    else if (f.k === 'spark') D.rect(f.x, f.y, 2, 1, k < 0.5 ? '7' : 'l');
  },
  drawHud() {
    const S = this.S, def = this.def();
    D.text('1UP', 6, 3, 'p'); D.text(D.num(S.score, 7), 32, 3, '7');
    D.text('HI', 104, 3, 'p'); D.text(D.num(Math.max(S.score, this.hi()), 7), 122, 3, '7');
    D.spr('sheepi', 214, 1);
    D.text('PEN', 226, 3, 'm'); D.text(String(S.penned).padStart(2, '0') + '/' + String(def.quota).padStart(2, '0'), 254, 3, S.penned >= def.quota ? 'C' : '7');
    if (S.lost) D.text('-' + S.lost, 314, 3, 'p', { a: 'r' });
    // the bottom: the storm gauge, Smoke's lives, the farm
    D.rect(0, 224, SW, 16, '1'); D.rect(0, 224, SW, 1, '3');
    D.spr('bolti', 4, 227);
    const k = S.storm / S.total, bw = 140, storm = S.phase === 'storm';
    D.rect(13, 229, bw + 2, 7, '0'); D.frame(13, 229, bw + 2, 7, storm ? 'p' : '4');
    const fill = Math.round(bw * k), c = storm ? (Math.sin(S.t / 5) > 0 ? 'p' : 'q') : k < 0.5 ? 'n' : '5';
    D.rect(14, 230, fill, 5, c); D.rect(14, 230, fill, 1, storm ? 's' : '6');
    // the mark where the storm breaks
    D.rect(14 + Math.round(bw * 0.3), 228, 1, 9, '7');
    D.text('STORM', 160, 228, storm ? 'p' : '6', { sh: false });
    for (let i = 0; i < Math.min(S.lives - 1, 4); i++) D.spr('doghead', 214 + i * 11, 229);
    D.text('FARM ' + (S.stage + 1), 314, 228, 'm', { a: 'r', sh: false });
  },

  /* ---------------- the stage card: a wooden farm sign drops in on its chains ---------------- */
  drawIntro() {
    const S = this.S, t = S.t, def = this.def(), g = D.g;
    const kin = K.back(K.k(t, 4, 30)), kout = K.inn(K.k(t, 190, 220));
    const y = Math.round(-110 + kin * 150 - kout * 170), x = 60, w = 200, h = 100;
    shade('1', 0.5 * (1 - kout));
    const sw = K.swing(t - 30, 70, 50) * 3 * (t > 30 ? 1 : 0);
    g.save(); g.translate(160, y); g.rotate(sw * 0.01); g.translate(-160, -y);
    // chains
    for (let i = 0; i < 14; i++) { D.rect(x + 30, y - 6 - i * 6, 2, 4, '8'); D.rect(x + w - 32, y - 6 - i * 6, 2, 4, '8'); }
    BBSel.box(x, y, w, h, 'd', 'c', 'e', '1');
    for (let i = 0; i < 4; i++) D.rect(x + 4, y + 10 + i * 24, w - 8, 1, 'e');
    BBSel.box(x + 8, y + 6, w - 16, 30, 'f', 'e', '1', null);
    K.big('FARM ' + (S.stage + 1), 160, y + 10, { s: 3, fill: ['l', 'm', 'm', 'n', 'o'], ol: '1', sh: '0', a: 'c' });
    D.text(def.name, 160, y + 42, 'D', { a: 'c', sh: 'e' });
    D.text(def.sub, 160, y + 53, 'a', { a: 'c', sh: 'e' });
    // the quota: a row of sheep, the ones to pen lit
    const n = def.sheep, sx = 160 - n * 5;
    for (let i = 0; i < n; i++) { const on = i < def.quota, pop = K.out(K.k(t, 40 + i * 4, 52 + i * 4)); if (pop <= 0) continue; D.spr('sheepi', sx + i * 10, y + 66 - Math.round((1 - pop) * 6), { tint: on ? null : '9' }); }
    D.text('PEN ' + def.quota + ' OF ' + n, 160, y + 80, 'l', { a: 'c', sh: 'e' });
    g.restore();
    // under the sign Smoke runs across, a sheep ahead
    if (t > 30 && t < 200) { const rx = -30 + (t - 30) * 2.4; D.spr(Math.floor(t / 5) & 1 ? 'dog0' : 'dog1', rx - 11, 196); D.spr(Math.floor(t / 4) & 1 ? 'sh0' : 'sh1', rx + 26, 199); }
    if (t > 60 && t < 190 && ((t >> 4) & 1)) D.text('A = BARK   B = DASH', 160, 172, '6', { a: 'c' });
  },
  drawClear() {
    const S = this.S, t = S.t, T = S.tally, def = this.def();
    const k = K.bounce(K.k(t, 10, 40));
    K.big('FARM CLEAR!', 160, Math.round(-30 + k * 80), { s: 2, fill: ['7', 'l', 'm', 'n'], ol: '1', ol2: 'e', sh: '0', a: 'c' });
    if (t > 60) {
      const yy = 82;
      BBSel.box(80, yy, 160, 62, '1', '3', '0', '0');
      D.text('PENNED', 92, yy + 8, '6'); D.text(S.penned + '/' + def.sheep, 228, yy + 8, '7', { a: 'r' });
      D.text('TIME BONUS', 92, yy + 22, '6'); D.text(D.num(T.time, 5), 228, yy + 22, 'm', { a: 'r' });
      if (S.saved) { D.text('SAVED', 92, yy + 36, '6'); D.text(String(S.saved), 228, yy + 36, 'B', { a: 'r' }); }
      if (T.perfect && S.perT) { const p = K.back(K.k(t - S.perT, 0, 16)); K.big('PERFECT!', 160, yy + 50 - Math.round((1 - p) * 10), { s: 1, fill: ['l', 'm'], ol: '1', a: 'c' }); D.text('5000', 200, yy + 50, 'l'); }
      else if (T.left) D.text(T.left + ' LEFT IN THE RAIN', 160, yy + 50, '5', { a: 'c' });
    }
    if (t > 40 && t < 140) D.text('JUST IN TIME!', 160, 152, (t >> 3) & 1 ? 'l' : '7', { a: 'c' });
  },
  drawMiss() {
    const S = this.S, t = S.t;
    if (t < 40) return;
    const k = K.out(K.k(t, 40, 60));
    const msg = S.why === 'storm' ? 'THE STORM CAME!' : 'TOO MANY LOST!';
    K.big(msg, 160, 92 - Math.round((1 - k) * 20), { s: 2, fill: ['6', '5', '4'], ol: '1', ol2: 'I', sh: '0', a: 'c' });
    if (t > 80) D.text(S.why === 'storm' ? 'NOT ENOUGH SHEEP IN THE PEN' : 'THE WOLVES TOOK TOO MANY', 160, 116, '7', { a: 'c' });
  },

  /* ---------------- CONTINUE?: Smoke and a soaked sheep under the cloud, which comes lower every second ---------------- */
  drawContinue() {
    const S = this.S, t = S.t, n = Math.max(0, 9 - Math.floor(t / 60)), low = (9 - n) + (t % 60) / 60;
    D.rect(0, 0, SW, SH, 'I'); shade('1', 0.5);
    ground(0, 180, SW, 60, 'j', 'k', 260, 4);
    this.drawSky(30 + Math.round(low * 9), 1, t);
    this.drawRain(1, t);
    if ((t % 60) > 54 && n < 5) shade('7', 0.35);
    const shiver = (t >> 1) & 1;
    const dw = BB.SPR.dogwet, sw = BB.SPR.shw;
    D.spr('dogwet', 124 + shiver, 200 - dw.h * 2, { s: 2 }); D.spr('shw', 164 - shiver, 200 - sw.h * 2, { flip: true, s: 2 });
    for (let i = 0; i < 3; i++) { const d = (t * 1.5 + i * 17) % 34; D.spr('drop', 132 + i * 18, 166 + d); }
    K.big('CONTINUE?', 160, 40 + Math.round(low * 4), { s: 2, fill: ['7', '6', '5'], ol: '1', sh: '0', a: 'c' });
    const p = 1 + Math.max(0, 1 - (t % 60) / 12) * 0.5;
    K.big(String(n), 160, 70 + Math.round(low * 4) - Math.round((p - 1) * 10), { s: Math.round(4 * p), fill: n < 4 ? ['l', 'p', 'q'] : ['l', 'm', 'n'], ol: '1', sh: '0', a: 'c' });
    const yes = S.cs === 0;
    D.text('YES', 120, 130, yes ? 'm' : '9', { a: 'c', s: 2 }); D.text('NO', 200, 130, yes ? '9' : 'm', { a: 'c', s: 2 });
    D.text('>', yes ? 92 : 180, 130 + ((t >> 3) & 1), 'm', { s: 2 });
    D.text((window.BBSvc && !BBSvc.free() ? 'CREDIT ' : 'CONTINUE ') + BB.contN(S), 160, 152, '6', { a: 'c' });
  },
  // the barn, for the skits
  barn(x, y, lit, t) {
    D.rect(x, y + 18, 90, 50, 'q'); D.rect(x, y + 18, 90, 2, 'p');
    for (let i = 0; i < 30; i++) D.rect(x + 45 - i * 1.6, y - 12 + i, i * 3.2, 1, i < 2 ? 'p' : 'r');
    D.rect(x - 4, y + 18, 98, 3, 'p');
    for (let xx = x + 6; xx < x + 90; xx += 8) D.rect(xx, y + 22, 1, 46, 'r');
    D.rect(x + 30, y + 36, 30, 32, 'e'); D.rect(x + 30, y + 36, 30, 1, 'D'); D.rect(x + 30, y + 36, 1, 32, 'D'); D.rect(x + 59, y + 36, 1, 32, 'D');
    for (let i = 0; i < 30; i++) { D.px(x + 30 + i, y + 36 + i, 'D'); D.px(x + 59 - i, y + 36 + i, 'D'); }
    // the loft window
    D.rect(x + 33, y - 2, 24, 16, lit ? 'm' : '1'); D.frame(x + 32, y - 3, 26, 18, 'D');
    if (lit) K.alpha(0.35 + ((t >> 4) & 1) * 0.15, () => D.rect(x + 33, y - 2, 24, 16, 'l'));
  },
  drawOver() {
    const S = this.S, t = S.t;
    D.rect(0, 0, SW, SH, '1'); shade('I', 0.5);
    ground(0, 170, SW, 70, 'j', 'k', 300, 6);
    this.barn(170, 92, true, t);
    // in the loft window: the flock and the wolf, all dry, side by side
    if (t > 60) { const k = K.out(K.k(t, 60, 90)), oy = Math.round((1 - k) * 10); D.g.save(); D.g.beginPath(); D.g.rect(203, 90, 24, 16); D.g.clip(); D.spr('sheepi', 204, 98 + oy); D.spr('wolfhead', 214, 96 + oy); D.spr('sheepi', 220, 99 + oy, { flip: true }); D.g.restore(); }
    this.drawRain(1, t);
    // Smoke out in the rain, soaked
    const dw = BB.SPR.dogwet;
    D.spr('dogwet', 112, 184 - dw.h * 2 + ((t >> 3) & 1 ? 0 : 1), { s: 2 });
    for (let i = 0; i < 3; i++) { const d = (t * 1.2 + i * 13) % 26; D.spr('drop', 118 + i * 9, 150 + d); }
    if (t % 140 < 6 && t > 30) shade('7', 0.45);
    const k = K.bounce(K.k(t, 0, 40));
    K.big('GAME OVER', 160, Math.round(-30 + k * 70), { s: 3, fill: ['6', '5', '4', '3'], ol: '1', ol2: 'I', sh: '0', a: 'c' });
    if (t > 150) K.ftext('EVEN THE WOLF GOT A DRY SPOT.', 160, 206, 'l', t, 150, 100000, { a: 'c' });
  },
  drawTheEnd() {
    const S = this.S, t = S.t;
    const bands = ['n', 'n', 'm', 'm', 'l', 'G', 'a'];
    bands.forEach((c, i) => D.rect(0, i * 20, SW, 20, c));
    K.disc(250, 112, 20, 'l'); K.disc(250, 112, 16, 'D');
    const rb = ['p', 'n', 'm', 'h', 'y', 'w'], rk = K.out(K.k(t, 30, 120));
    if (rk > 0) for (let i = 0; i < rb.length; i++) for (let a = 0; a <= Math.PI * rk; a += 0.02) { const r = 110 - i * 3; D.rect(160 - Math.cos(a) * r, 150 - Math.sin(a) * r * 0.55, 2, 3, rb[i]); }
    ground(0, 140, SW, 100, 'h', 'g', 500, 8);
    // the pen, the flock sleeping, Smoke asleep at the gate
    this.fence({ x: 40, y: 168, w: 120, h: 3 }); this.fence({ x: 40, y: 168, w: 3, h: 50 }); this.fence({ x: 40, y: 216, w: 120, h: 3 });
    for (let i = 0; i < 8; i++) D.spr(i & 1 ? 'shg1' : 'shg0', 50 + (i % 4) * 26 + (i >> 2) * 10, 178 + (i >> 2) * 18, { flip: i % 3 === 0 });
    D.spr('dogz', 170, 196);
    for (let i = 0; i < 3; i++) { const z = (t * 0.6 + i * 24) % 72; K.alpha(1 - z / 72, () => D.text('Z', 186 + z * 0.4 + Math.sin(z / 9) * 3, 192 - z * 0.6, '7')); }
    const k = K.back(K.k(t, 20, 50));
    K.big('THE END', 160, Math.round(-30 + k * 52), { s: 3, fill: ['7', 'D', 'a', 'G'], ol: 'e', ol2: '1', sh: '0', a: 'c' });
    K.ftext('THE STORM HAS PASSED', 160, 60, 'f', t, 90, 100000, { a: 'c', sh: false });
    K.ftext('THANK YOU FOR PLAYING', 160, 72, 'e', t, 140, 100000, { a: 'c', sh: false });
    K.ftext('SCORE ' + D.num(S.score, 7), 160, 226, '7', t, 180, 100000, { a: 'c' });
  },

  /* ---------------- attract ---------------- */
  logo(cx, y) {
    const t = this.S ? this.S.t : 0;
    K.big('STORM', cx, y, { s: 4, fill: ['7', '6', '5', '4', '3'], ol: '1', ol2: 'I', sh: '0', ital: 4, a: 'c' });
    K.big('HERDER', cx, y + 34, { s: 3, fill: ['l', 'm', 'n', 'o'], ol: 'e', ol2: '1', sh: '0', a: 'c' });
    // a bolt through the gap between the words, flickering
    if ((t % 120) < 8 || ((t % 120) > 14 && (t % 120) < 18)) { const r = K.rnd(((t / 120) | 0) + 3); let x = cx + 70, yy = y - 6; while (yy < y + 30) { const nx = x + (r() - 0.5) * 10, ny = yy + 4 + r() * 4; D.rect(Math.min(x, nx), yy, Math.abs(nx - x) + 1, 1, 'l'); D.rect(nx, yy, 1, ny - yy, '7'); x = nx; yy = ny; } }
  },
  drawMeadow(t) {
    this.drawSky(60, 0.2 + 0.2 * Math.sin(t / 200), t);
    ground(0, 60, SW, 180, 'h', 'i', 900, 5);
    const r = K.rnd(5); for (let i = 0; i < 120; i++) { const x = r() * SW, y = 64 + r() * 176; D.rect(x, y, 1, 2, i & 1 ? 'g' : 'j'); }
  },
  drawAttract() {
    const S = this.S, t = S.t;
    this.drawMeadow(t);
    if (S.mode === 'title') {
      shade('1', 0.25, 60, 160);
      this.logo(160, 40);
      // Smoke drives three sheep across the bottom, again and again
      const u = (t % 400) / 400, x = -60 + u * 440;
      for (let i = 0; i < 3; i++) { const sx = x + 30 + i * 16, sy = 196 + (i % 2) * 8; D.rect(sx - 6, sy, 12, 2, 'j'); D.spr(Math.floor(t / 6 + i) & 1 ? 'sh0' : 'sh1', sx - 8, sy - 10); }
      D.rect(x - 8, 206, 16, 2, 'j'); D.spr((t % 90) < 12 ? 'dogb' : Math.floor(t / 5) & 1 ? 'dog0' : 'dog1', x - 11, 194);
      if ((t % 90) < 10) D.text('WOOF!', x, 180, 'l', { a: 'c' });
      if ((t >> 5) % 2 === 0) D.text(BB.startTxt(), 160, 128, 'l', { a: 'c' });
      D.text('NORMAL ' + D.num(this.hi('normal')) + '  ARCADE ' + D.num(this.hi('arcade')), 160, 146, '7', { a: 'c' });
      D.text('© 2026 CALMDUST', 160, 226, 'D', { a: 'c' });
      D.text(BB.coinTxt(), 314, 226, 'a', { a: 'r', sh: false });
    } else if (S.mode === 'cast') {
      shade('1', 0.8);
      D.text('- WHO IS WHO -', 160, 10, 'l', { a: 'c', s: 2 });
      const rows = [['dog0', 'SMOKE', 'A = BARK   B = DASH', 'n'], ['sh0', 'SHEEP', 'WALK AWAY FROM SMOKE - PEN 500', 'D'], ['wo0', 'WOLF', 'GOES FOR A SHEEP ON ITS OWN', '8'], ['wf0', 'CHASE IT', 'BARK OR RUN INTO IT  300', 'x'], ['shp', 'SAVE IT', 'MAKE IT DROP THE SHEEP  1000', 'B'], ['bolti', 'LIGHTNING', 'STRIKES WHERE THE SHADOW SHOWS', 'l']];
      rows.forEach((r, i) => { if (t < 20 + i * 30) return; const y = 40 + i * 26, sp = BB.SPR[r[0]]; D.spr(r[0], 40 - sp.w / 2, y + 10 - sp.h); D.text(r[1], 72, y - 4, r[3]); D.text(r[2], 72, y + 5, '6'); });
      if (t > 220) D.text('PEN THE FLOCK BEFORE THE STORM', 160, 204, 'm', { a: 'c' });
      if (t > 260) D.text('KEEP THEM TOGETHER!', 160, 216, 'l', { a: 'c' });
    } else {
      shade('1', 0.8);
      const bd = S.board || 'normal';
      D.text('BEST 10', 160, 8, 'l', { a: 'c', s: 2 }); D.text(bd.toUpperCase(), 160, 28, bd === 'arcade' ? 'p' : 'C', { a: 'c' });
      this.scores(bd).forEach((r, i) => { const y = 44 + i * 17, c = S.hl === r.n + r.s ? ((t >> 3) & 1 ? 'm' : '7') : i < 3 ? ['m', 'E', 'n'][i] : '6'; D.text(String(i + 1).padStart(2, ' ') + '.', 76, y, c); D.text(r.n, 116, y, c); D.text(D.num(r.s, 7), 244, y, c, { a: 'r' }); });
    }
  },
  drawEntry() {
    const S = this.S, t = S.t; this.drawMeadow(t); shade('1', 0.65);
    D.text('WELL HERDED!', 160, 30, 'l', { a: 'c', s: 2 });
    D.text('ENTER YOUR NAME', 160, 66, '7', { a: 'c' });
    D.text('SCORE ' + D.num(S.score), 160, 84, 'C', { a: 'c' });
    for (let i = 0; i < 3; i++) { const x = 136 + i * 20, on = i === S.ni; D.text(S.name[i], x, 116, on && (t >> 3) & 1 ? 'm' : '7', { s: 2 }); D.rect(x, 134, 14, 2, on ? 'm' : '9'); }
    D.text('↑↓ SELECT   A NEXT   B BACK', 160, 164, '6', { a: 'c' }); D.text('START = DONE', 160, 176, '6', { a: 'c' });
    D.spr('dogsit', 150, 192); D.spr((t >> 4) & 1 ? 'shg0' : 'shg1', 168, 198);
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },
  drawSelect() { this.drawMeadow(this.S.t); },   // replaced by select.js (BBSel)
  stepSelect() {},

  // ---- save support ----
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.L = level(STAGES[S.stage]); if (S.mode !== 'intro') { S.mode = 'play'; S.t = 0; } },
  canSave() { const m = this.S && this.S.mode; return m === 'play' || m === 'intro'; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
};
window.StormGame = G;
BB.add(G);
})();
