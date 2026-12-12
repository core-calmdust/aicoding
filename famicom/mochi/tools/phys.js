/* MOCHI MOON (Famicom) — reference model of the ROM's physics, in the same 8.8 fixed point as the 6502 code
   (src/player.s). The arcade original is bitbox/games/mochi/physics.js (floats, 320 px wide); this one is 256 px wide
   (32 columns) and every number is a whole 1/256 px, so the reachability check (reach.js) runs exactly what the ROM runs.
   x: 16-bit, hi byte = pixel (the 256 px playfield wraps for free). y: 16-bit, hi byte = pixel. v: signed 1/256 px/frame. */
'use strict';
const T = { E: 0, SOLID: 1, PLAT: 2, LTOP: 3, LAD: 4, POLE: 5, CONVL: 6, CONVR: 7, STICKY: 8, BLINK: 9, SPIKE: 10 };
const W = 32, H = 28;
const K = {
  WALK: 410, WALK_STICKY: 179, START: 256, ACC: 77, DEC: 72, SKID: 115, AIR_ACC: 77, AIR_DRAG: 10, AIR_RUN: 410,
  JUMP: 1178, JUMP_STICKY: 883, G_UP: 92, G_APEX: 46, G_CUT: 218, G_DOWN: 141, MAXFALL: 1280, APEX_UP: -230, APEX_DN: 179,
  SPRING: 1216, G_SPR_UP: 54, G_SPR_APEX: 33, G_SPR_DOWN: 87, SPR_MAXFALL: 973, CLIMB: 294, POLE_HOP: 783, POLE_DROP: 128, DROP: 154, SKIDV: -154,
  COYOTE: 6, BUFFER: 8, HALFW: 4, FOOT: 3, BODY: 13, CONV: 141,
};
const PX = 256;

function makeLevel(def) {
  const g = new Uint8Array(W * H);
  const L = { g, springs: [], clouds: [], dango: [], items: [], spawns: [], mallets: [], def, blinkOn: true };
  const set = (c, r, v) => { if (c >= 0 && c < W && r >= 0 && r < H) g[r * W + c] = v; };
  for (const op of def.build) {
    const [k] = op;
    if (k === 'floor') { const [, r, c0, c1, kind] = op; for (let c = c0; c <= c1; c++) set(c, r, kind === 'solid' ? T.SOLID : kind === 'convL' ? T.CONVL : kind === 'convR' ? T.CONVR : kind === 'sticky' ? T.STICKY : kind === 'blink' ? T.BLINK : T.PLAT); }
    else if (k === 'ladder') { const [, c, rTop, rBot] = op; set(c, rTop, T.LTOP); for (let r = rTop + 1; r < rBot; r++) set(c, r, T.LAD); }
    else if (k === 'pole') { const [, c, r0, r1] = op; for (let r = r0; r <= r1; r++) if (!g[r * W + c]) set(c, r, T.POLE); }
    else if (k === 'block') { const [, c0, r0, c1, r1] = op; for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) set(c, r, T.SOLID); }
    else if (k === 'spike') { const [, r, c0, c1] = op; for (let c = c0; c <= c1; c++) set(c, r, T.SPIKE); }
    else if (k === 'spring') { const [, c, r] = op; L.springs.push({ x: c * 8, y: r * 8, w: 16 }); }
    else if (k === 'cloud') { const [, x0, y0, x1, y1, w, period] = op; L.clouds.push({ x0, y0, x1, y1, w, period, x: x0 * PX, y: y0, dx: 0, dy: 0 }); }
    else if (k === 'dango') { const [, r, cols] = op; for (const c of cols) L.dango.push({ x: c * 8 + 4, y: r * 8, c, r, got: false }); }
    else if (k === 'item') { const [, c, r] = op; L.items.push({ x: c * 8 + 4, y: r * 8 }); }
    else if (k === 'enemy') { const [, type, c, r, dir] = op; L.spawns.push({ type, x: c * 8 + 4, y: r * 8, dir: dir || 1 }); }
    else if (k === 'mallet') { const [, c, r, phase] = op; L.mallets.push({ x: c * 8, y: r * 8, phase: phase || 0 }); }
  }
  L.ladders = def.build.filter(o => o[0] === 'ladder').map(o => ({ c: o[1], cx: o[1] * 8 + 4, top: o[2] * 8, bot: o[3] * 8 }));
  L.fans = def.build.filter(o => o[0] === 'fan').map(o => ({ x: o[1] * 8 + 4, y: o[2] * 8 }));
  L.poles = def.build.filter(o => o[0] === 'pole').map(o => ({ c: o[1], r0: o[2], r1: o[3] }));
  L.start = { x: def.start[0] * 8 + 4, y: def.start[1] * 8 };
  L.perch = { x: def.perch[0], y: def.perch[1] * 8 };
  return L;
}
const tile = (L, c, r) => (r < 0 ? T.E : r >= H ? T.SOLID : L.g[r * W + (c & 31)]);
const isSolid = v => v === T.SOLID;
const isTop = (v, L) => v === T.SOLID || v === T.PLAT || v === T.LTOP || v === T.CONVL || v === T.CONVR || v === T.STICKY || (v === T.BLINK && L.blinkOn);
const isLadder = v => v === T.LAD || v === T.LTOP;
const pix = v => v >> 8;                    // fixed → whole pixel (floor)
const colOf = px => (px & 255) >> 3;        // pixel → column (wraps)
const s16 = v => ((v & 0xffff) ^ 0x8000) - 0x8000;
// shortest signed pixel distance a−b across the 256 px wrap
const wdx = (a, b) => (((a - b) & 255) ^ 128) - 128;

// what stands under feet at fixed y (exact floor top): {kind, y, cloud} or null
function support(L, x, y) {
  const px = pix(x), py = pix(y);
  if ((y & 0x7ff) === 0) {
    const r = py >> 3;
    for (const dx of [0, -K.FOOT, K.FOOT]) { const v = tile(L, colOf(px + dx), r); if (isTop(v, L)) return { kind: v, y }; }
  }
  for (const c of L.clouds) if (y === c.y * PX && cloudOver(c, px)) return { kind: T.PLAT, y: c.y * PX, cloud: c };
  return null;
}
// a cloud spans [x, x+w) in pixels (its x is fixed point); feet ±FOOT overlap it
function cloudOver(c, px) { const cx = pix(c.x); return px + K.FOOT > cx && px - K.FOOT < cx + c.w; }
function ladderAt(L, x, y) {
  const px = pix(x), c = colOf(px), cx = c * 8 + 4; if (Math.abs(px - cx) > 6) return null;
  for (const yy of [pix(y) - 2, pix(y) - 10]) { const v = tile(L, c, yy >> 3); if (isLadder(v)) return { c, cx }; }
  return null;
}
function ladderBelow(L, x, y) {
  if (y & 0x7ff) return null; const px = pix(x), c = colOf(px), cx = c * 8 + 4; if (Math.abs(px - cx) > 6) return null;
  return tile(L, c, pix(y) >> 3) === T.LTOP ? { c, cx } : null;
}
function ladderSpan(L, c, y) { // top and bottom floor y (pixels) of the ladder in column c around fixed y
  let r = (pix(y) - 1) >> 3;
  if (!isLadder(tile(L, c, r)) && isLadder(tile(L, c, r + 1))) r++;
  while (r > 0 && tile(L, c, r) === T.LAD) r--;
  const top = r * 8; let rb = r + 1; while (rb < H && tile(L, c, rb) === T.LAD) rb++;
  return { top, bot: rb * 8 };
}
function poleAt(L, x, y) {
  const px = pix(x), py = pix(y);
  for (const p of L.poles) { const cx = p.c * 8 + 4; if (Math.abs(px - cx) <= 5 && py - 4 >= p.r0 * 8 && py - 10 <= (p.r1 + 1) * 8) return p; }
  return null;
}
function canTake(L, P, x, y, rx, h) {
  const px = pix(P.x), py = pix(P.y);
  if (!(Math.abs(wdx(px, x)) < rx && py - K.BODY < y && py > y - h)) return false;
  const v = y % 8 === 0 ? tile(L, colOf(x), y / 8) : T.E;
  const onFloor = v !== T.E && v !== T.LAD && v !== T.POLE && v !== T.SPIKE;
  return !onFloor || py <= y + 1;
}
function newPlayer(L) { return { x: L.start.x * PX, y: L.start.y * PX, vx: 0, vy: 0, st: 'ground', face: 1, coy: 0, buf: 0, dropY: -1, pole: null, lad: null, hop: false, airT: 0, skid: 0, grabCool: 0 }; }

// one 60 Hz step. inp: {l, r, u, d, jp, jh}. Returns a list of event names. Mirrors src/player.s line by line.
function step(P, inp, L) {
  const ev = [];
  const dx = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
  if (inp.jp) P.buf = K.BUFFER; else if (P.buf > 0) P.buf--;
  if (dx) P.face = dx;
  if (P.st === 'lad') {
    const sp = ladderSpan(L, P.lad.c, P.y);
    const dy = (inp.d ? 1 : 0) - (inp.u ? 1 : 0);
    P.vx = 0; P.vy = 0; P.y += dy * K.CLIMB; P.x = P.lad.cx * PX;
    if (dy) ev.push('climb');
    if (P.y <= sp.top * PX) { P.y = sp.top * PX; P.st = 'ground'; P.buf = 0; }
    else if (P.y >= sp.bot * PX) { P.y = sp.bot * PX; P.st = 'ground'; }
    else if (P.buf > 0 && dx) { P.buf = 0; P.st = 'air'; P.hop = true; P.vy = -K.POLE_HOP; P.vx = dx * K.WALK; ev.push('jump'); }
    return ev;
  }
  if (P.st === 'pole') {
    const p = P.pole, cx = p.c * 8 + 4, top = (p.r0 * 8 + 12) * PX, bot = (p.r1 + 1) * 8 * PX;
    const dy = (inp.d ? 1 : 0) - (inp.u ? 1 : 0);
    P.x = cx * PX; P.vx = 0; P.vy = 0;
    P.y = Math.max(top, Math.min(bot, P.y + dy * K.CLIMB));
    if (dy && P.y > top && P.y < bot) ev.push('climb');
    const sup = support(L, P.x, P.y);
    if (P.buf > 0 || (dx && !inp.u && !inp.d)) {
      P.buf = 0; P.st = 'air'; P.hop = true; P.vy = dx ? -K.POLE_HOP : K.POLE_DROP; P.vx = dx * K.WALK; P.grabCool = 14; if (dx) ev.push('jump');
    } else if (dy > 0 && P.y >= bot && sup) { P.st = 'ground'; P.y = sup.y; }
    return ev;
  }
  const sup0 = P.st === 'ground' ? support(L, P.x, P.y) : null;
  const sticky = sup0 && sup0.kind === T.STICKY;
  if (P.st === 'ground' && (inp.u || inp.d)) {
    const la = inp.u ? ladderAt(L, P.x, P.y) : ladderBelow(L, P.x, P.y);
    if (la && (inp.u ? ladderSpan(L, la.c, P.y).top * PX < P.y : true)) { P.st = 'lad'; P.lad = la; P.x = la.cx * PX; P.vx = 0; if (inp.d) P.y += PX; return ev; }
  }
  if (P.grabCool > 0) P.grabCool--;
  if (inp.u && !(P.grabCool > 0)) {
    const p = poleAt(L, P.x, P.y);
    if (p) { P.st = 'pole'; P.pole = p; P.x = (p.c * 8 + 4) * PX; P.vx = 0; P.vy = 0; ev.push('grab'); return ev; }
  }
  const maxV = sticky ? K.WALK_STICKY : P.st === 'air' && !P.hop ? K.AIR_RUN : K.WALK;
  const acc = P.st === 'ground' ? (dx ? (dx * P.vx < 0 ? K.SKID : K.ACC) : K.DEC) : (dx ? K.AIR_ACC : K.AIR_DRAG);
  const want = dx * maxV;
  if (P.st === 'ground' && dx && dx * P.vx < K.SKIDV) P.skid = 6; else if (P.skid > 0) P.skid--;
  if (P.vx < want) P.vx = Math.min(want, P.vx + acc); else if (P.vx > want) P.vx = Math.max(want, P.vx - acc);
  if (P.st === 'ground' && dx && dx * P.vx >= 0 && dx * P.vx < K.START) P.vx = dx * Math.min(K.START, maxV);
  if (P.st === 'ground') P.coy = K.COYOTE; else if (P.coy > 0) P.coy--;
  if (P.buf > 0 && P.coy > 0) {
    const s = P.st === 'ground' ? sup0 : null;
    if (inp.d && s && s.kind !== T.SOLID && !s.cloud && !ladderBelow(L, P.x, P.y)) { P.dropY = pix(P.y); P.st = 'air'; P.hop = true; P.vy = K.DROP; P.y += PX; P.buf = 0; P.coy = 0; ev.push('drop'); }
    else { P.vy = -(sticky ? K.JUMP_STICKY : K.JUMP); P.st = 'air'; P.buf = 0; P.coy = 0; P.airT = 0; P.hop = !!sticky; if (dx && !sticky) P.vx = dx * Math.min(K.AIR_RUN, Math.max(0, dx * P.vx)); ev.push('jump'); }
  }
  let carry = 0, carryY = 0;
  if (P.st === 'ground' && sup0) {
    if (sup0.kind === T.CONVL) carry = -K.CONV; else if (sup0.kind === T.CONVR) carry = K.CONV;
    if (sup0.cloud) { carry = sup0.cloud.dx; carryY = sup0.cloud.dy; }
  }
  if (P.st === 'air') {
    P.airT = Math.min(255, P.airT + 1);
    if (P.spr) { const gs = P.vy < 0 ? (P.vy > K.APEX_UP ? K.G_SPR_APEX : K.G_SPR_UP) : (P.vy < K.APEX_DN ? K.G_SPR_APEX : K.G_SPR_DOWN); P.vy = Math.min(K.SPR_MAXFALL, P.vy + gs); }
    else {
      const gg = P.vy < 0 ? (inp.jh ? (P.vy > K.APEX_UP ? K.G_APEX : K.G_UP) : K.G_CUT) : (inp.jh && P.vy < K.APEX_DN ? K.G_APEX : K.G_DOWN);
      P.vy = Math.min(K.MAXFALL, P.vy + gg);
    }
  } else P.spr = false;
  // x, with solid walls (rows of the body at y-13, y-9, y-5, y-1)
  let nx = P.x + P.vx + carry;
  const py = pix(P.y);
  const hitsSolid = xp => { for (const yy of [py - 13, py - 9, py - 5, py - 1]) if (isSolid(tile(L, colOf(xp), yy >> 3))) return true; return false; };
  const mv = P.vx + carry;
  if (mv > 0 && hitsSolid(pix(nx) + K.HALFW)) { nx = (((pix(nx) + K.HALFW) & ~7) - K.HALFW) * PX - 1; P.vx = 0; }
  else if (mv < 0 && hitsSolid(pix(nx) - K.HALFW)) { nx = (((pix(nx) - K.HALFW) & ~7) + 8 + K.HALFW) * PX; P.vx = 0; }
  P.x = nx & 0xffff;
  if (P.st === 'ground') {
    P.y += carryY * PX;
    const s = support(L, P.x, P.y);
    if (!s) { P.st = 'air'; P.hop = true; P.vy = Math.max(0, carryY * PX); P.airT = 0; }
    else P.y = s.y;
    return ev;
  }
  const y0 = P.y; let ny = P.y + P.vy;
  if (P.vy < 0) {
    const hy = pix(ny) - K.BODY;
    for (const dxh of [-K.HALFW + 1, K.HALFW - 1]) if (isSolid(tile(L, colOf(pix(P.x) + dxh), hy >> 3))) { ny = ((hy & ~7) + 8 + K.BODY) * PX; P.vy = 0; break; }
  }
  if (P.vy > 0) {
    const px = pix(P.x);
    for (const s of L.springs) {
      const sy = (s.y - 6) * PX;
      if (y0 <= sy && ny >= sy && px + K.FOOT > s.x + 2 && px - K.FOOT < s.x + s.w - 2) { P.vy = -K.SPRING; P.hop = true; P.spr = true; P.airT = 0; ev.push('spring'); s.hit = 12; P.y = sy; return ev; }
    }
    for (let r = (pix(y0) >> 3) + 1; r * 8 * PX <= ny; r++) {
      if (r * 8 === P.dropY) continue;
      let hit = false;
      for (const dxf of [0, -K.FOOT, K.FOOT]) if (isTop(tile(L, colOf(px + dxf), r), L)) { hit = true; break; }
      if (hit) { ny = r * 8 * PX; P.vy = 0; P.st = 'ground'; P.dropY = -1; ev.push(P.airT > 10 ? 'land' : 'step'); break; }
    }
    if (P.st !== 'ground') for (const c of L.clouds) {
      if (y0 <= c.y * PX && ny >= c.y * PX && cloudOver(c, px)) { ny = c.y * PX; P.vy = 0; P.st = 'ground'; P.dropY = -1; ev.push('land'); break; }
    }
    if (P.dropY >= 0 && pix(ny) > P.dropY + 10) P.dropY = -1;
  }
  P.y = ny;
  if (pix(P.y) > 240) ev.push('pit');
  return ev;
}
// clouds ease back and forth: phase ph (16 bit) += step each frame, k = KTAB[ph >> 8] (0..255) — the same integers as
// step_clouds in src/level.s
const KTAB = Array.from({ length: 256 }, (_, i) => Math.min(255, Math.round((1 - Math.cos(i / 256 * 2 * Math.PI)) / 2 * 255)));
const cloudStep = c => Math.round(65536 / c.period);
function stepClouds(L) {
  for (const c of L.clouds) {
    c.ph = ((c.ph || 0) + cloudStep(c)) & 0xffff;
    const k = KTAB[c.ph >> 8];
    const nx = (c.x0 * PX + (c.x1 - c.x0) * k) & 0xffff, ny = c.y0 + (((c.y1 - c.y0) * k + 128) >> 8);
    c.dx = s16(nx - c.x); c.dy = ny - c.y; c.x = nx; c.y = ny;
  }
}
module.exports = { T, K, W, H, PX, wdx, pix, colOf, s16, canTake, makeLevel, tile, isTop, isSolid, isLadder, support, cloudOver, ladderAt, ladderBelow, ladderSpan, poleAt, newPlayer, step, stepClouds, KTAB, cloudStep };
