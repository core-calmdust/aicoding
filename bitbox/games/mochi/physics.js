/* MOCHI MOON — level grid and Pyon's movement. Pure logic (no drawing), shared with tools/bitbox-reach.js so the
   reachability check runs the exact same physics as the game.
   Playfield 320×224 = 40×28 tiles of 8px. y grows downward; a floor in row r has its top at y = 8r; Pyon's y is her feet.
   Jump (held) rises 31px: enough for a 3-tile step, never enough for the next floor (5 tiles up). Gaps up to 4 tiles
   are a comfortable jump. Coyote time and a jump buffer make the timing forgiving; letting go of jump early cuts it. */
(function () {
'use strict';
const T = { E: 0, SOLID: 1, PLAT: 2, LTOP: 3, LAD: 4, POLE: 5, CONVL: 6, CONVR: 7, STICKY: 8, BLINK: 9, SPIKE: 10 };
const W = 40, H = 28;
const K = {
  // ground: quick to get going, a short slide when you let go (inertia kept light: こあ 2026-12-11「慣性がちょっと強い」)
  // START: walking off from a stand moves a whole pixel on the very first frame (こあ 2026-12-11「歩き出しを早めて」);
  // the speed then builds to WALK as before, and stopping / turning keep their slide
  WALK: 1.6, WALK_STICKY: 0.7, START: 1, ACC: 0.3, DEC: 0.28, SKID: 0.45, AIR_ACC: 0.3, AIR_DRAG: 0.04, AIR_RUN: 1.6, JUMP_KICK: 0,
  // a snappy arc: fast rise, a short hang at the top while A is held, a faster fall; ~23 frames, 29px high
  JUMP: 4.6, JUMP_STICKY: 3.45, G_UP: 0.36, G_APEX: 0.18, G_CUT: 0.85, G_DOWN: 0.55, MAXFALL: 5,
  // the jump pad: one floor up, softly (こあ 2026-12-11「もっとゆったり」→「2段分飛ぶけど1段分をふわっと飛ぶ感じでOK」→「ふんわりしすぎ」;
  // was 7.9 with the normal gravity ~83px in 48 frames → 5.85 ~84px in 65 → 3.2/0.1/0.06/0.16 ~52px, apex at 37f, on the floor above at 56f
  // → now the same ~52px with the apex at 24f and on the floor above at 37f)
  SPRING: 4.75, G_SPR_UP: 0.21, G_SPR_APEX: 0.13, G_SPR_DOWN: 0.34, SPR_MAXFALL: 3.8, CLIMB: 1.15, POLE_HOP: 3.06,
  COYOTE: 6, BUFFER: 8, HALFW: 4, FOOT: 3, BODY: 13, CONV: 0.55,
};

function makeLevel(def) {
  const g = new Uint8Array(W * H);
  const L = { g, W, H, springs: [], clouds: [], dango: [], items: [], spawns: [], mallets: [], def, blinkOn: true };
  const set = (c, r, v) => { if (c >= 0 && c < W && r >= 0 && r < H) g[r * W + c] = v; };
  for (const op of def.build) {
    const [k] = op;
    if (k === 'floor') { const [, r, c0, c1, kind] = op; for (let c = c0; c <= c1; c++) set(c, r, kind === 'solid' ? T.SOLID : kind === 'convL' ? T.CONVL : kind === 'convR' ? T.CONVR : kind === 'sticky' ? T.STICKY : kind === 'blink' ? T.BLINK : T.PLAT); }
    else if (k === 'block') { const [, c0, r0, c1, r1] = op; for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) set(c, r, T.SOLID); }
    else if (k === 'ladder') { const [, c, rTop, rBot] = op; set(c, rTop, T.LTOP); for (let r = rTop + 1; r < rBot; r++) set(c, r, T.LAD); }
    else if (k === 'pole') { const [, c, r0, r1] = op; for (let r = r0; r <= r1; r++) if (!g[r * W + c]) set(c, r, T.POLE); else if (g[r * W + c] === T.PLAT) g[r * W + c] = T.PLAT; }
    else if (k === 'spike') { const [, r, c0, c1] = op; for (let c = c0; c <= c1; c++) set(c, r, T.SPIKE); }
    else if (k === 'spring') { const [, c, r] = op; L.springs.push({ x: c * 8, y: r * 8, w: 16 }); }
    else if (k === 'cloud') { const [, x0, y0, x1, y1, w, period] = op; L.clouds.push({ x0, y0, x1, y1, w, period, x: x0, y: y0, dx: 0, dy: 0 }); }
    else if (k === 'dango') { const [, r, cols] = op; for (const c of cols) L.dango.push({ x: c * 8 + 4, y: r * 8, got: false }); }
    else if (k === 'item') { const [, c, r] = op; L.items.push({ x: c * 8 + 4, y: r * 8 }); }
    else if (k === 'enemy') { const [, type, c, r, dir] = op; L.spawns.push({ type, x: c * 8 + 4, y: r * 8, dir: dir || 1 }); }
    else if (k === 'mallet') { const [, c, r, phase] = op; L.mallets.push({ x: c * 8, y: r * 8, phase: phase || 0 }); }
  }
  // poles keep their own list (the pole tile can share a cell with a platform it passes)
  L.ladders = def.build.filter(o => o[0] === 'ladder').map(o => ({ c: o[1], cx: o[1] * 8 + 4, top: o[2] * 8, bot: o[3] * 8 }));
  L.fans = def.build.filter(o => o[0] === 'fan').map(o => ({ x: o[1] * 8 + 4, y: o[2] * 8 }));
  L.poles = (def.build.filter(o => o[0] === 'pole')).map(o => ({ c: o[1], r0: o[2], r1: o[3] }));
  L.start = { x: def.start[0] * 8 + 4, y: def.start[1] * 8 };
  L.perch = { x: def.perch[0] * 8, y: def.perch[1] * 8 };
  return L;
}
// the playfield wraps left/right (walk off one side, come in on the other): columns are taken modulo W
const tile = (L, c, r) => (r < 0 ? T.E : r >= H ? T.SOLID : L.g[r * W + (((c % W) + W) % W)]);
const wrapX = x => ((x % 320) + 320) % 320;
const wdx = (a, b) => { let d = a - b; d -= Math.round(d / 320) * 320; return d; };   // shortest signed distance a−b across the wrap
const isSolid = v => v === T.SOLID;
const isTop = (v, L) => v === T.SOLID || v === T.PLAT || v === T.LTOP || v === T.CONVL || v === T.CONVR || v === T.STICKY || (v === T.BLINK && L.blinkOn);
const isLadder = v => v === T.LAD || v === T.LTOP;

// what Pyon stands on at feet y (exact floor top): returns {kind, y, cloud} or null
function support(L, x, y) {
  if (y % 8 === 0) {
    const r = y / 8;
    for (const dx of [0, -K.FOOT, K.FOOT]) { const v = tile(L, Math.floor((x + dx) / 8), r); if (isTop(v, L)) return { kind: v, y }; }
  }
  for (const c of L.clouds) if (Math.abs(y - c.y) < 0.01 && x + K.FOOT > c.x && x - K.FOOT < c.x + c.w) return { kind: T.PLAT, y: c.y, cloud: c };
  return null;
}
function ladderAt(L, x, y) { // ladder whose column Pyon's body overlaps (x within 6px of its centre)
  const c = Math.floor(wrapX(x) / 8), cx = c * 8 + 4; if (Math.abs(x - cx) > 6) return null;
  for (const yy of [y - 2, y - 10]) { const v = tile(L, c, Math.floor(yy / 8)); if (isLadder(v)) return { c, cx }; }
  return null;
}
function ladderBelow(L, x, y) {
  if (y % 8) return null; const c = Math.floor(wrapX(x) / 8), cx = c * 8 + 4; if (Math.abs(x - cx) > 6) return null;
  return tile(L, c, y / 8) === T.LTOP ? { c, cx } : null;
}
function ladderSpan(L, c, y) { // top floor y and bottom floor y of the ladder in column c around y
  // the row Pyon's body is in; just below the top floor (stepping down onto the ladder) that is the LTOP row itself
  let r = Math.floor((y - 1) / 8);
  if (!isLadder(tile(L, c, r)) && isLadder(tile(L, c, r + 1))) r++;
  while (r > 0 && tile(L, c, r) === T.LAD) r--;
  const top = r * 8; let rb = r + 1; while (rb < H && tile(L, c, rb) === T.LAD) rb++;
  return { top, bot: rb * 8 };
}
function poleAt(L, x, y) {
  for (const p of L.poles) { const cx = p.c * 8 + 4; if (Math.abs(x - cx) <= 5 && y - 4 >= p.r0 * 8 && y - 10 <= (p.r1 + 1) * 8) return p; }
  return null;
}

// can Pyon pick up a thing sitting at (x, y)? Things standing on a floor are only taken from that floor (feet at or above
// its top): jumping up through the one-way floor from below does not grab them (こあ 2026-12-11). Things in mid-air are
// taken by touching them. rx: half width, h: height of the thing.
function canTake(L, P, x, y, rx, h) {
  if (!(Math.abs(wdx(P.x, x)) < rx && P.y - K.BODY < y && P.y > y - h)) return false;
  const v = y % 8 === 0 ? tile(L, Math.floor(wrapX(x) / 8), y / 8) : T.E;
  const onFloor = v !== T.E && v !== T.LAD && v !== T.POLE && v !== T.SPIKE;
  return !onFloor || P.y <= y + 1;
}
function newPlayer(L) { return { x: L.start.x, y: L.start.y, vx: 0, vy: 0, st: 'ground', face: 1, coy: 0, buf: 0, dropY: -1, pole: null, lad: null, held: false, t: 0, airT: 0 }; }

// one 60 Hz step. inp: {l, r, u, d, jp (jump pressed this step), jh (jump held)}. Returns a list of event names.
function step(P, inp, L) {
  const ev = [];
  const dx = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
  if (inp.jp) P.buf = K.BUFFER; else if (P.buf > 0) P.buf--;
  if (dx) P.face = dx;
  // ---- ladders ----
  if (P.st === 'lad') {
    const sp = ladderSpan(L, P.lad.c, P.y);
    const dy = (inp.d ? 1 : 0) - (inp.u ? 1 : 0);
    P.vx = 0; P.vy = 0; P.y += dy * K.CLIMB; P.x = P.lad.cx;
    if (dy) ev.push('climb');
    if (P.y <= sp.top) { P.y = sp.top; P.st = 'ground'; P.buf = 0; }
    else if (P.y >= sp.bot) { P.y = sp.bot; P.st = 'ground'; }
    else if (P.buf > 0 && dx) { P.buf = 0; P.st = 'air'; P.hop = true; P.vy = -K.POLE_HOP; P.vx = dx * K.WALK; ev.push('jump'); }
    return ev;
  }
  if (P.st === 'pole') {
    const p = P.pole, cx = p.c * 8 + 4, top = p.r0 * 8 + 12, bot = (p.r1 + 1) * 8;
    const dy = (inp.d ? 1 : 0) - (inp.u ? 1 : 0);
    P.x = cx; P.vx = 0; P.vy = 0;
    P.y = Math.max(top, Math.min(bot, P.y + dy * K.CLIMB));
    if (dy && P.y > top && P.y < bot) ev.push('climb');
    const sup = support(L, P.x, P.y);
    if (P.buf > 0 || (dx && !inp.u && !inp.d)) {
      P.buf = 0; P.st = 'air'; P.hop = true; P.vy = dx ? -K.POLE_HOP : 0.5; P.vx = dx * K.WALK; P.grabCool = 14; if (dx) ev.push('jump');
    } else if (dy > 0 && P.y >= bot && sup) { P.st = 'ground'; P.y = sup.y; }
    return ev;
  }
  const sup0 = P.st === 'ground' ? support(L, P.x, P.y) : null;
  const sticky = sup0 && sup0.kind === T.STICKY;
  // enter a ladder
  if (P.st === 'ground' && (inp.u || inp.d)) {
    const la = inp.u ? ladderAt(L, P.x, P.y) : ladderBelow(L, P.x, P.y);
    if (la && (inp.u ? ladderSpan(L, la.c, P.y).top < P.y : true)) { P.st = 'lad'; P.lad = la; P.x = la.cx; P.vx = 0; if (inp.d) P.y += 1; return ev; }
  }
  // grab a pole (from the ground with up, or in the air with up/down)
  if ((P.grabCool || 0) > 0) P.grabCool--;
  if ((inp.u || (P.st === 'air' && inp.d && 0)) && !(P.grabCool > 0)) {
    const p = poleAt(L, P.x, P.y);
    if (p) { P.st = 'pole'; P.pole = p; P.x = p.c * 8 + 4; P.vx = 0; P.vy = 0; ev.push('grab'); return ev; }
  }
  // horizontal
  const maxV = sticky ? K.WALK_STICKY : P.st === 'air' && !P.hop ? K.AIR_RUN : K.WALK;
  const acc = P.st === 'ground' ? (dx ? (dx * P.vx < 0 ? K.SKID : K.ACC) : K.DEC) : (dx ? K.AIR_ACC : K.AIR_DRAG);
  const want = dx * maxV;
  if (P.st === 'ground' && dx && dx * P.vx < -0.6) P.skid = 6; else if (P.skid > 0) P.skid--;
  if (P.vx < want) P.vx = Math.min(want, P.vx + acc); else if (P.vx > want) P.vx = Math.max(want, P.vx - acc);
  if (P.st === 'ground' && dx && dx * P.vx >= 0 && dx * P.vx < K.START) P.vx = dx * Math.min(K.START, maxV);
  // jump / drop through
  if (P.st === 'ground') P.coy = K.COYOTE; else if (P.coy > 0) P.coy--;
  if (P.buf > 0 && P.coy > 0) {
    const s = P.st === 'ground' ? sup0 : null;
    if (inp.d && s && s.kind !== T.SOLID && !s.cloud && !ladderBelow(L, P.x, P.y)) { P.dropY = P.y; P.st = 'air'; P.hop = true; P.vy = 0.6; P.y += 1; P.buf = 0; P.coy = 0; ev.push('drop'); }
    else { P.vy = -(sticky ? K.JUMP_STICKY : K.JUMP); P.st = 'air'; P.buf = 0; P.coy = 0; P.airT = 0; P.hop = sticky; if (dx && !sticky) P.vx = dx * Math.min(K.AIR_RUN, Math.max(0, dx * P.vx) + K.JUMP_KICK); ev.push('jump'); }
  }
  // carry (conveyors, clouds)
  let carry = 0, carryY = 0;
  if (P.st === 'ground' && sup0) {
    if (sup0.kind === T.CONVL) carry = -K.CONV; else if (sup0.kind === T.CONVR) carry = K.CONV;
    if (sup0.cloud) { carry = sup0.cloud.dx; carryY = sup0.cloud.dy; }
  }
  // gravity
  if (P.st === 'air') {
    P.airT++;
    if (P.spr) { const gs = P.vy < 0 ? (P.vy > -0.9 ? K.G_SPR_APEX : K.G_SPR_UP) : (P.vy < 0.7 ? K.G_SPR_APEX : K.G_SPR_DOWN); P.vy = Math.min(K.SPR_MAXFALL, P.vy + gs); }
    else {
      const gg = P.vy < 0 ? (inp.jh ? (P.vy > -0.9 ? K.G_APEX : K.G_UP) : K.G_CUT) : (inp.jh && P.vy < 0.7 ? K.G_APEX : K.G_DOWN);
      P.vy = Math.min(K.MAXFALL, P.vy + gg);
    }
  } else P.spr = false;
  // move x with solid walls
  let nx = P.x + P.vx + carry;
  const top = P.y - K.BODY, bot = P.y - 1;
  const hitsSolid = x => { for (let yy = top; yy <= bot; yy += 4) { if (isSolid(tile(L, Math.floor(x / 8), Math.floor(yy / 8)))) return true; } return isSolid(tile(L, Math.floor(x / 8), Math.floor(bot / 8))); };
  if (P.vx + carry > 0 && hitsSolid(nx + K.HALFW)) { nx = Math.floor((nx + K.HALFW) / 8) * 8 - K.HALFW - 0.01; P.vx = 0; }
  else if (P.vx + carry < 0 && hitsSolid(nx - K.HALFW)) { nx = Math.floor((nx - K.HALFW) / 8) * 8 + 8 + K.HALFW; P.vx = 0; }
  nx = wrapX(nx);
  P.x = nx;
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
    // springs
    for (const s of L.springs) {
      const sy = s.y - 6;
      if (y0 <= sy && ny >= sy && P.x + K.FOOT > s.x + 2 && P.x - K.FOOT < s.x + s.w - 2) { ny = sy; P.vy = -K.SPRING; P.hop = true; P.spr = true; P.airT = 0; ev.push('spring'); s.hit = 12; P.y = ny; return ev; }
    }
    // tiles: every row top crossed
    for (let r = Math.floor(y0 / 8) + (y0 % 8 === 0 ? 1 : 1); r * 8 <= ny; r++) {
      const ty = r * 8; if (ty < y0) continue; if (ty === P.dropY) continue;
      let hit = false;
      for (const dxf of [0, -K.FOOT, K.FOOT]) if (isTop(tile(L, Math.floor((P.x + dxf) / 8), r), L)) { hit = true; break; }
      if (hit) { ny = ty; P.vy = 0; P.st = 'ground'; P.dropY = -1; ev.push(P.airT > 10 ? 'land' : 'step'); break; }
    }
    if (P.st !== 'ground') for (const c of L.clouds) {
      if (y0 <= c.y + 0.01 && ny >= c.y && P.x + K.FOOT > c.x && P.x - K.FOOT < c.x + c.w) { ny = c.y; P.vy = 0; P.st = 'ground'; P.dropY = -1; ev.push('land'); break; }
    }
    if (P.dropY >= 0 && ny > P.dropY + 10) P.dropY = -1;
  }
  P.y = ny;
  if (P.y > 240) ev.push('pit');
  return ev;
}
function stepClouds(L, t) {
  for (const c of L.clouds) {
    const k = (1 - Math.cos((t % c.period) / c.period * Math.PI * 2)) / 2;
    const nx = c.x0 + (c.x1 - c.x0) * k, ny = Math.round(c.y0 + (c.y1 - c.y0) * k);
    c.dx = nx - c.x; c.dy = ny - c.y; c.x = nx; c.y = ny;
  }
}
window.MochiPhys = { T, K, W, H, wrapX, wdx, canTake, makeLevel, tile, isTop, isSolid, isLadder, support, ladderAt, ladderBelow, ladderSpan, poleAt, newPlayer, step, stepClouds };
})();
