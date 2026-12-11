/* PETTATATAN! (ぺったんたたん！, id 'tatan') — level grid and Tsukimi's movement. Pure logic (no drawing), shared with
   tools/bitbox-tatan-reach.js so the reachability check runs the exact same physics as the game.
   Playfield 320×224 = 40×28 tiles of 8px. y grows downward; a floor in row r has its top at y = 8r; Tsukimi's y is her
   feet, her hands are HAND px above them. Left and right wrap, as in the first game.
   The athletics (claude/bitbox-tatan-spec.md §3):
   - vines: climb; two vines side by side (←/→ reaches for the next one) climb fast and slide slowly, one vine climbs
     slowly and slides fast. A with ←/→ leaps off sideways, A alone lets go. A vine hanging from a floor is climbed
     over onto it at the top.
   - bars (horizontal): caught by the hands from the air, travelled hand over hand; ↓ lets go, A swings up off it.
   - swinging ropes: a pendulum that keeps its own beat; caught from the air, ↑/↓ climbs along it, A lets go with the
     rope's speed — the swing throws her.
   - lifts (back and forth on a path), elevators (a column of platforms that keeps rising or sinking and vanishes at
     the end), taiko springs, floors that fade in and out.
   Everything that moves is a pure function of the stage frame t (setTime), so the checker can replay any moment. */
(function () {
'use strict';
const T = { E: 0, SOLID: 1, PLAT: 2, BLINK: 9, SPIKE: 10 };
const W = 40, H = 28;
const K = {
  // ground: the first game's feel. The jump floats longer than the first game's (こあ 2026-12-11「ジャンプ主体なので
  // 滞空時間を少し長めに」): the same take-off, a wider and softer apex while the button is held, a gentler fall. A held
  // jump stays in the air 34 frames (was 27) and rises 29px (was 28); a tapped jump is unchanged
  WALK: 1.6, START: 1, ACC: 0.3, DEC: 0.28, SKID: 0.45, AIR_ACC: 0.3, AIR_DRAG: 0.04, AIR_RUN: 1.6,
  JUMP: 4.6, G_UP: 0.38, G_APEX: 0.13, G_CUT: 0.85, G_DOWN: 0.5, MAXFALL: 4.8,
  APEX_UP: 1.2, APEX_DN: 1.0,   // the apex band: rising slower than this / falling slower than this, the held gravity is G_APEX
  SPRING: 4.75, G_SPR_UP: 0.21, G_SPR_APEX: 0.13, G_SPR_DOWN: 0.34, SPR_MAXFALL: 3.8,
  COYOTE: 6, BUFFER: 8, HALFW: 4, FOOT: 3, BODY: 13,
  // athletics
  HAND: 14,             // hands above the feet
  UP1: 0.75, UP2: 1.5,  // climbing up one vine / two vines
  DN1: 2.1, DN2: 1.0,   // sliding down one vine (fast) / two vines (held back)
  PAIR: 14,             // two vines this close (centre to centre) are held together
  LEAP_VX: 1.6, LEAP_VY: 2.7, DROP_VY: 0.4,
  BAR_V: 1.0, BAR_JUMP: 3.5, BAR_VX: 1.3,
  ROPE_CLIMB: 0.8, ROPE_KICK: 1.4, ROPE_MIN: 14,
  REGRAB: 18,
  CATCH_VY: 1.0,        // a vine is caught only once the jump has slowed to this (near its top) or is falling
  MOUNT: 14,            // frames to haul herself over the top of a vine onto the floor it hangs from           // frames before the thing she just left can catch her again
};

function makeLevel(def) {
  const g = new Uint8Array(W * H);
  const L = { g, W, H, springs: [], lifts: [], elevs: [], vines: [], bars: [], swings: [], spikes: [], dango: [], fruit: [], items: [], fans: [], spawns: [], def, blinkOn: true, t: 0 };
  const set = (c, r, v) => { if (c >= 0 && c < W && r >= 0 && r < H) g[r * W + c] = v; };
  for (const op of def.build) {
    const [k] = op;
    if (k === 'floor') { const [, r, c0, c1, kind] = op; for (let c = c0; c <= c1; c++) set(c, r, kind === 'solid' ? T.SOLID : kind === 'blink' ? T.BLINK : T.PLAT); }
    else if (k === 'block') { const [, c0, r0, c1, r1] = op; for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) set(c, r, T.SOLID); }
    else if (k === 'spike') { const [, r, c0, c1] = op; for (let c = c0; c <= c1; c++) set(c, r, T.SPIKE); }
    // vine(col, topRow, bottomRow, dx): hangs from the top of row topRow to the top of row bottomRow (+dx px sideways)
    else if (k === 'vine') { const [, c, r0, r1, dx] = op; L.vines.push({ x: c * 8 + 4 + (dx || 0), top: r0 * 8, bot: r1 * 8 }); }
    // bar(row, c0, c1): a rod 2px below the top of row
    else if (k === 'bar') { const [, r, c0, c1] = op; L.bars.push({ y: r * 8 + 2, x0: c0 * 8, x1: (c1 + 1) * 8 }); }
    // swing(anchorX, anchorY, length, amplitude (rad), period (frames), phase (0..1))
    else if (k === 'swing') { const [, ax, ay, len, amp, per, ph] = op; L.swings.push({ ax, ay, len, amp, per, ph: ph || 0, th: 0, w: 0 }); }
    else if (k === 'spring') { const [, c, r] = op; L.springs.push({ x: c * 8, y: r * 8, w: 16 }); }
    // lift(x0, y0, x1, y1, width, period, phase): back and forth, eased at the ends
    else if (k === 'lift') { const [, x0, y0, x1, y1, w, per, ph] = op; L.lifts.push({ x0, y0, x1, y1, w, per, ph: ph || 0, x: x0, y: y0, dx: 0, dy: 0, on: true }); }
    // elev(x, yTop, yBottom, width, count, framesPerTrip, dir -1 up / 1 down): a column of platforms always moving
    else if (k === 'elev') { const [, x, yt, yb, w, n, per, dir] = op; const e = { x, yt, yb, w, n, per, dir: dir || -1, ps: [] }; for (let i = 0; i < n; i++) { const p = { x, y: yb, w, dx: 0, dy: 0, on: true, elev: e, i }; e.ps.push(p); L.lifts.push(p); } L.elevs.push(e); }
    else if (k === 'dango') { const [, r, cols, dy] = op; for (const c of cols) L.dango.push({ x: c * 8 + 4, y: r * 8 + (dy || 0), got: false }); }
    else if (k === 'fruit') { const [, x, y, kind] = op; L.fruit.push({ x, y, kind: kind || 0 }); }
    else if (k === 'item') { const [, c, r] = op; L.items.push({ x: c * 8 + 4, y: r * 8 }); }
    else if (k === 'fan') { const [, c, r] = op; L.fans.push({ x: c * 8 + 4, y: r * 8 }); }
    else if (k === 'enemy') { const [, type, c, r, dir, o] = op; L.spawns.push(Object.assign({ type, x: c * 8 + 4, y: r * 8, dir: dir || 1 }, o || {})); }
  }
  L.start = { x: def.start[0] * 8 + 4, y: def.start[1] * 8 };
  L.goal = def.moon ? { x: def.moon[0] * 8 - 4, y: def.moon[1] * 8 } : null;   // the Moon Mochi's place (its feet line)
  L.period = def.period || 1;
  setTime(L, 0);
  return L;
}
// the playfield wraps left/right like the first game's (walk off one side, come in on the other): columns modulo W
const tile = (L, c, r) => (r < 0 ? T.E : r >= H ? T.E : L.g[r * W + (((c % W) + W) % W)]);
const wrapX = x => ((x % 320) + 320) % 320;
const wdx = (a, b) => { let d = a - b; d -= Math.round(d / 320) * 320; return d; };   // shortest signed distance a−b across the wrap
const isSolid = v => v === T.SOLID;
const isTop = (v, L) => v === T.SOLID || v === T.PLAT || (v === T.BLINK && L.blinkOn);

/* ---------------- time: everything that moves ---------------- */
function swingAt(s, t) { const a = (t / s.per + s.ph) * Math.PI * 2; return { th: s.amp * Math.sin(a), w: s.amp * Math.cos(a) * Math.PI * 2 / s.per }; }
function setTime(L, t) {
  L.t = t;
  const bp = ((t % 240) + 240) % 240; L.blinkOn = bp < 190; L.blinkWarn = bp >= 150 && bp < 190;
  for (const c of L.lifts) {
    let nx, ny;
    if (c.elev) {
      const e = c.elev, span = e.yb - e.yt, k = (((t / e.per + c.i / e.n) % 1) + 1) % 1;
      nx = e.x; ny = Math.round(e.dir < 0 ? e.yb - span * k : e.yt + span * k);
      const jump = Math.abs(ny - c.y) > 8;
      c.dx = 0; c.dy = jump ? 0 : ny - c.y; c.on = !jump; c.x = nx; c.y = ny;
      continue;
    }
    const k = (1 - Math.cos(((t / c.per + c.ph) % 1) * Math.PI * 2)) / 2;
    nx = c.x0 + (c.x1 - c.x0) * k; ny = Math.round(c.y0 + (c.y1 - c.y0) * k);
    c.dx = nx - c.x; c.dy = ny - c.y; c.x = nx; c.y = ny;
  }
  // an elevator's platform that wrapped this frame is gone for the frame (the one she stood on drops her)
  for (const s of L.swings) { const q = swingAt(s, t); s.th = q.th; s.w = q.w; }
}
// a point on a swinging rope at distance d from the anchor
const ropePt = (s, d) => ({ x: s.ax + Math.sin(s.th) * d, y: s.ay + Math.cos(s.th) * d });

/* ---------------- what she stands on / holds ---------------- */
function support(L, x, y) {
  if (y % 8 === 0) {
    const r = y / 8;
    for (const dx of [0, -K.FOOT, K.FOOT]) { const v = tile(L, Math.floor((x + dx) / 8), r); if (isTop(v, L)) return { kind: v, y }; }
  }
  for (const c of L.lifts) if (c.on && Math.abs(y - c.y) < 0.01 && x + K.FOOT > c.x && x - K.FOOT < c.x + c.w) return { kind: T.PLAT, y: c.y, lift: c };
  return null;
}
// a vine whose rope her hands can reach at hand height hy (x within r of it)
function vineAt(L, x, hy, r, skip) {
  let best = -1, bd = 1e9;
  L.vines.forEach((v, i) => { if (i === skip) return; const d = Math.abs(wdx(v.x, x)); if (d <= r && hy >= v.top + 1 && hy <= v.bot && d < bd) { bd = d; best = i; } });
  return best;
}
// the vine next to vine i on side dir (−1/1), close enough to hold both, at hand height hy
function partner(L, i, dir, hy) {
  const v = L.vines[i]; let best = -1, bd = 1e9;
  L.vines.forEach((u, j) => { if (j === i) return; const d = (u.x - v.x) * dir; if (d >= 6 && d <= K.PAIR && hy >= u.top + 2 && hy <= u.bot && d < bd) { bd = d; best = j; } });
  return best;
}
const vineRange = (L, P) => {   // the hands' range on the vine(s) she holds
  const a = L.vines[P.vine], b = P.vine2 >= 0 ? L.vines[P.vine2] : a;
  return { top: Math.max(a.top, b.top) + 2, bot: Math.min(a.bot, b.bot) };
};
function canTake(L, P, x, y, rx, h) {
  return Math.abs(wdx(P.x, x)) < rx && P.y - K.BODY < y && P.y > y - h;
}
function newPlayer(L) { return { x: L.start.x, y: L.start.y, vx: 0, vy: 0, st: 'ground', face: 1, coy: 0, buf: 0, dropY: -1, vine: -1, vine2: -1, bar: -1, sw: -1, sd: 0, cool: 0, coolK: '', airT: 0, pl: false, pr: false, hop: false, spr: false }; }

function leave(P, key) { P.cool = K.REGRAB; P.coolK = key; }
const cooling = (P, key) => P.cool > 0 && P.coolK === key;
function toAir(P) { P.st = 'air'; P.hop = true; P.airT = 0; P.vine = -1; P.vine2 = -1; P.bar = -1; P.sw = -1; }

// catch something while in the air: a swinging rope, a bar, a vine (in that order of priority). Returns an event or null.
function tryCatch(L, P, y0) {
  const hy = P.y - K.HAND, hy0 = y0 - K.HAND;
  for (let i = 0; i < L.swings.length; i++) {
    if (cooling(P, 's' + i)) continue;
    const s = L.swings[i], dx = Math.sin(s.th), dy = Math.cos(s.th);
    const px = P.x - s.ax, py = hy - s.ay, d = px * dx + py * dy;
    if (d < K.ROPE_MIN || d > s.len + 2) continue;
    const perp = Math.abs(px * dy - py * dx);
    if (perp <= 5) { P.st = 'swing'; P.sw = i; P.sd = Math.min(s.len, d); P.vx = 0; P.vy = 0; const p = ropePt(s, P.sd); P.x = p.x; P.y = p.y + K.HAND; return 'grab'; }
  }
  for (let i = 0; i < L.bars.length; i++) {
    if (cooling(P, 'b' + i)) continue;
    const b = L.bars[i];
    if (P.x < b.x0 + 2 || P.x > b.x1 - 2) continue;
    if ((hy0 >= b.y - 1 && hy <= b.y + 1) || (hy0 <= b.y + 1 && hy >= b.y - 1 && P.vy > 0 && hy0 < b.y)) {
      P.st = 'bar'; P.bar = i; P.y = b.y + K.HAND; P.vx = 0; P.vy = 0; return 'grab';
    }
  }
  // a vine is caught from the top of the jump on (not while still shooting up past it): a jump onto a vine takes her
  // to about the same grip every time (こあ2 2026-12-11)
  const vi = P.vy > -K.CATCH_VY ? vineAt(L, P.x, hy, 4, -1) : -1;
  if (vi >= 0 && !cooling(P, 'v' + vi)) {
    P.st = 'vine'; P.vine = vi; P.vine2 = -1; P.x = L.vines[vi].x; P.vx = 0; P.vy = 0;
    const R = vineRange(L, P); P.y = Math.max(R.top, Math.min(R.bot, hy)) + K.HAND;
    return 'grab';
  }
  return null;
}

// one 60 Hz step. inp: {l, r, u, d, jp (jump pressed this step), jh (jump held)}. Returns a list of event names.
function step(P, inp, L) {
  const ev = [];
  const dx = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
  const pl = inp.l && !P.pl, pr = inp.r && !P.pr; P.pl = !!inp.l; P.pr = !!inp.r;
  if (inp.jp) P.buf = K.BUFFER; else if (P.buf > 0) P.buf--;
  if (P.cool > 0) P.cool--;
  if (dx) P.face = dx;
  const dy = (inp.d ? 1 : 0) - (inp.u ? 1 : 0);

  /* ---- on a vine ---- */
  if (P.st === 'vine') {
    const two = P.vine2 >= 0;
    // reach for the vine beside, or let go of one of the two
    if (pl || pr) {
      const dir = pl ? -1 : 1, hy = P.y - K.HAND;
      if (!two) { const j = partner(L, P.vine, dir, hy); if (j >= 0) { P.vine2 = j; ev.push('reach'); } }
      else { const a = L.vines[P.vine], b = L.vines[P.vine2], keep = (b.x - a.x) * dir > 0 ? P.vine2 : P.vine; P.vine = keep; P.vine2 = -1; ev.push('reach'); }
    }
    // a bar crossing at hand height: ←/→ takes it
    if (dx && !P.buf) for (let i = 0; i < L.bars.length; i++) { const b = L.bars[i]; if (Math.abs(P.y - K.HAND - b.y) <= 2 && P.x >= b.x0 + 2 && P.x <= b.x1 - 2 && P.x + dx * 4 >= b.x0 + 2 && P.x + dx * 4 <= b.x1 - 2) { leave(P, 'v' + P.vine); P.st = 'bar'; P.bar = i; P.y = b.y + K.HAND; P.vine = -1; P.vine2 = -1; P.x += dx; ev.push('grab'); return ev; } }
    const a = L.vines[P.vine], b = P.vine2 >= 0 ? L.vines[P.vine2] : a;
    P.x = (a.x + b.x) / 2; P.vx = 0; P.vy = 0;
    if (P.buf > 0) {   // leap off to a side, or just let go
      P.buf = 0; leave(P, 'v' + P.vine);
      if (dx) { const keepK = P.coolK; toAir(P); P.cool = K.REGRAB; P.coolK = keepK; P.vx = dx * K.LEAP_VX; P.vy = -K.LEAP_VY; ev.push('jump'); }
      else { const keepK = P.coolK; toAir(P); P.cool = K.REGRAB; P.coolK = keepK; P.vy = K.DROP_VY; ev.push('drop'); }
      return ev;
    }
    const R = vineRange(L, P), sp = dy < 0 ? (P.vine2 >= 0 ? K.UP2 : K.UP1) : (P.vine2 >= 0 ? K.DN2 : K.DN1);
    const y0 = P.y; let ny = P.y + dy * sp, hy = ny - K.HAND;
    if (dy) ev.push(dy < 0 ? 'climb' : 'slide');
    if (dy > 0) {   // feet reach a floor on the way down: stand
      for (let r = Math.floor(y0 / 8) + 1; r * 8 <= ny; r++) { if (r * 8 <= y0) continue; if (support(L, P.x, r * 8)) { P.y = r * 8; P.st = 'ground'; leave(P, 'v' + P.vine); P.vine = -1; P.vine2 = -1; ev.push('step'); return ev; } }
      if (y0 % 8 === 0 && support(L, P.x, y0) && hy > R.bot) { P.st = 'ground'; leave(P, 'v' + P.vine); P.vine = -1; P.vine2 = -1; return ev; }
    }
    if (hy < R.top) {
      // at the top: climb over onto the floor the vine hangs from
      const top = Math.min(a.top, b.top);
      if (dy < 0 && support(L, P.x, top) && hy <= R.top - 0) { P.st = 'mount'; P.mt = 0; P.my0 = P.y; P.mtop = top; leave(P, 'v' + P.vine); P.vine = -1; P.vine2 = -1; ev.push('mount'); return ev; }
      ny = R.top + K.HAND;
    }
    if (hy > R.bot) {   // past the end of the vine: she drops off it
      if (dy > 0) { const k = P.vine; P.y = ny; toAir(P); leave(P, 'v' + k); P.vy = 1; ev.push('drop'); return ev; }
      ny = R.bot + K.HAND;
    }
    P.y = ny;
    // a single vine that ends under her (shorter than its partner) — handled by vineRange; a partner that ends: let go of it
    if (P.vine2 >= 0) { const u = L.vines[P.vine2]; if (P.y - K.HAND < u.top + 2 || P.y - K.HAND > u.bot) P.vine2 = -1; }
    return ev;
  }

  /* ---- hauling herself over the top of a vine onto its floor ---- */
  if (P.st === 'mount') {
    P.mt++; const k = Math.min(1, P.mt / K.MOUNT), e = k * k * (3 - 2 * k);
    P.y = P.my0 + (P.mtop - P.my0) * e; P.vx = 0; P.vy = 0;
    if (P.mt >= K.MOUNT) { P.y = P.mtop; P.st = 'ground'; ev.push('step'); }
    return ev;
  }

  /* ---- hanging from a bar ---- */
  if (P.st === 'bar') {
    const b = L.bars[P.bar];
    P.vy = 0; P.y = b.y + K.HAND;
    if (P.buf > 0) {   // swing up off it
      P.buf = 0; const k = P.bar; toAir(P); leave(P, 'b' + k); P.hop = false; P.vy = -K.BAR_JUMP; P.vx = dx * K.BAR_VX; ev.push('jump'); return ev;
    }
    if (dy > 0 && !dx) { const k = P.bar; toAir(P); leave(P, 'b' + k); P.vy = K.DROP_VY; ev.push('drop'); return ev; }
    // a vine crossing the bar: ↑/↓ takes it
    if (dy) { const vi = vineAt(L, P.x, P.y - K.HAND, 4, -1); if (vi >= 0) { leave(P, 'b' + P.bar); P.st = 'vine'; P.vine = vi; P.vine2 = -1; P.bar = -1; P.x = L.vines[vi].x; ev.push('grab'); return ev; } }
    P.vx = dx * K.BAR_V; P.x = Math.max(b.x0 + 3, Math.min(b.x1 - 3, P.x + P.vx));
    if (dx) ev.push('hand');
    return ev;
  }

  /* ---- on a swinging rope ---- */
  if (P.st === 'swing') {
    const s = L.swings[P.sw];
    if (P.buf > 0) {   // let go: the rope throws her with its own speed
      P.buf = 0;
      const vx = s.w * P.sd * Math.cos(s.th), vy = -s.w * P.sd * Math.sin(s.th);
      const k = P.sw; toAir(P); leave(P, 's' + k); P.hop = false;
      P.vx = Math.max(-2.6, Math.min(2.6, vx * 1.15 + dx * 0.5)); P.vy = Math.min(1, vy - K.ROPE_KICK); ev.push('jump'); return ev;
    }
    P.sd = Math.max(K.ROPE_MIN, Math.min(s.len, P.sd + dy * K.ROPE_CLIMB));
    if (dy) ev.push(dy < 0 ? 'climb' : 'slide');
    const p = ropePt(s, P.sd); P.x = p.x; P.y = p.y + K.HAND; P.vx = 0; P.vy = 0;
    if (dx) P.face = dx;
    return ev;
  }

  const sup0 = P.st === 'ground' ? support(L, P.x, P.y) : null;
  // ↑ at a vine from the floor
  if (P.st === 'ground' && inp.u) {
    const vi = vineAt(L, P.x, P.y - K.HAND, 6, -1);
    if (vi >= 0) { P.st = 'vine'; P.vine = vi; P.vine2 = -1; P.x = L.vines[vi].x; P.vx = 0; ev.push('grab'); return ev; }
    // a bar just over her head: ↑ hangs from it
    for (let i = 0; i < L.bars.length; i++) { const b = L.bars[i]; if (P.x >= b.x0 + 2 && P.x <= b.x1 - 2 && P.y - K.HAND - b.y >= 0 && P.y - K.HAND - b.y <= 3) { P.st = 'bar'; P.bar = i; P.y = b.y + K.HAND; P.vx = 0; ev.push('grab'); return ev; } }
  }
  // horizontal
  const maxV = P.st === 'air' && !P.hop ? K.AIR_RUN : K.WALK;
  const acc = P.st === 'ground' ? (dx ? (dx * P.vx < 0 ? K.SKID : K.ACC) : K.DEC) : (dx ? K.AIR_ACC : K.AIR_DRAG);
  const want = dx * maxV;
  if (P.st === 'ground' && dx && dx * P.vx < -0.6) P.skid = 6; else if (P.skid > 0) P.skid--;
  // in the air after a rope's throw she keeps her speed (air control only adds to it)
  if (P.st === 'air' && Math.abs(P.vx) > K.AIR_RUN) { if (dx && dx * P.vx < 0) P.vx += dx * K.AIR_ACC; }
  else if (P.vx < want) P.vx = Math.min(want, P.vx + acc); else if (P.vx > want) P.vx = Math.max(want, P.vx - acc);
  if (P.st === 'ground' && dx && dx * P.vx >= 0 && dx * P.vx < K.START) P.vx = dx * Math.min(K.START, maxV);
  // jump / drop through
  if (P.st === 'ground') P.coy = K.COYOTE; else if (P.coy > 0) P.coy--;
  if (P.buf > 0 && P.coy > 0) {
    const s = P.st === 'ground' ? sup0 : null;
    if (inp.d && s && s.kind !== T.SOLID && !s.lift) { P.dropY = P.y; P.st = 'air'; P.hop = true; P.vy = 0.6; P.y += 1; P.buf = 0; P.coy = 0; ev.push('drop'); }
    else { P.vy = -K.JUMP; P.st = 'air'; P.buf = 0; P.coy = 0; P.airT = 0; P.hop = false; if (dx) P.vx = dx * Math.min(K.AIR_RUN, Math.max(0, dx * P.vx)); ev.push('jump'); }
  }
  // carry (lifts)
  let carry = 0, carryY = 0;
  if (P.st === 'ground' && sup0 && sup0.lift) { carry = sup0.lift.dx; carryY = sup0.lift.dy; }
  // gravity
  if (P.st === 'air') {
    P.airT++;
    if (P.spr) { const gs = P.vy < 0 ? (P.vy > -0.9 ? K.G_SPR_APEX : K.G_SPR_UP) : (P.vy < 0.7 ? K.G_SPR_APEX : K.G_SPR_DOWN); P.vy = Math.min(K.SPR_MAXFALL, P.vy + gs); }
    else {
      const gg = P.vy < 0 ? (inp.jh ? (P.vy > -K.APEX_UP ? K.G_APEX : K.G_UP) : K.G_CUT) : (inp.jh && P.vy < K.APEX_DN ? K.G_APEX : K.G_DOWN);
      P.vy = Math.min(K.MAXFALL, P.vy + gg);
    }
  } else P.spr = false;
  // move x with solid walls (the screen's sides are walls too)
  let nx = P.x + P.vx + carry;
  const top = P.y - K.BODY, bot = P.y - 1;
  const hitsSolid = x => { for (let yy = top; yy <= bot; yy += 4) { if (isSolid(tile(L, Math.floor(x / 8), Math.floor(yy / 8)))) return true; } return isSolid(tile(L, Math.floor(x / 8), Math.floor(bot / 8))); };
  if (P.vx + carry > 0 && hitsSolid(nx + K.HALFW)) { nx = Math.floor((nx + K.HALFW) / 8) * 8 - K.HALFW - 0.01; P.vx = 0; }
  else if (P.vx + carry < 0 && hitsSolid(nx - K.HALFW)) { nx = Math.floor((nx - K.HALFW) / 8) * 8 + 8 + K.HALFW; P.vx = 0; }
  P.x = wrapX(nx);
  if (P.st === 'ground') {
    P.y += carryY;
    const s = support(L, P.x, Math.round(P.y * 100) / 100);
    if (!s) { P.st = 'air'; P.hop = true; P.vy = Math.max(0, carryY); P.airT = 0; }
    else P.y = s.y;
    return ev;
  }
  // move y
  const y0 = P.y; let ny = P.y + P.vy;
  if (P.vy < 0) { // head against solid
    const hy = ny - K.BODY;
    for (const dxh of [-K.HALFW + 1, K.HALFW - 1]) if (isSolid(tile(L, Math.floor((P.x + dxh) / 8), Math.floor(hy / 8)))) { ny = Math.floor(hy / 8) * 8 + 8 + K.BODY; P.vy = 0; break; }
  }
  if (P.vy > 0) {
    for (const s of L.springs) {
      const sy = s.y - 6;
      if (y0 <= sy && ny >= sy && P.x + K.FOOT > s.x + 2 && P.x - K.FOOT < s.x + s.w - 2) { ny = sy; P.vy = -K.SPRING; P.hop = true; P.spr = true; P.airT = 0; ev.push('spring'); s.hit = 12; P.y = ny; return ev; }
    }
    for (let r = Math.floor(y0 / 8) + 1; r * 8 <= ny; r++) {
      const ty = r * 8; if (ty < y0) continue; if (ty === P.dropY) continue;
      let hit = false;
      for (const dxf of [0, -K.FOOT, K.FOOT]) if (isTop(tile(L, Math.floor((P.x + dxf) / 8), r), L)) { hit = true; break; }
      if (hit) { ny = ty; P.vy = 0; P.st = 'ground'; P.dropY = -1; ev.push(P.airT > 10 ? 'land' : 'step'); break; }
    }
    if (P.st !== 'ground') for (const c of L.lifts) {
      if (c.on && y0 <= c.y + 0.01 && ny >= c.y && P.x + K.FOOT > c.x && P.x - K.FOOT < c.x + c.w) { ny = c.y; P.vy = 0; P.st = 'ground'; P.dropY = -1; ev.push('land'); break; }
    }
    if (P.dropY >= 0 && ny > P.dropY + 10) P.dropY = -1;
  }
  P.y = ny;
  if (P.st === 'air') { const e = tryCatch(L, P, y0); if (e) { ev.push(e); return ev; } }
  if (P.y > 240) ev.push('pit');
  return ev;
}
window.TatanPhys = { T, K, W, H, wrapX, wdx, canTake, makeLevel, setTime, tile, isTop, isSolid, support, vineAt, partner, ropePt, swingAt, newPlayer, step };
})();
