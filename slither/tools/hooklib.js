/* すうじループ — puzzles made from their entrances (2026-12-07 ユーザー「ヒントの要になる0が全く無いか、0に隣接して3がある、みたいな
   ヒントの連鎖が無いので最初からハードルが高い問題が多い…パズルゲームとして難易度設計を適切に考え直して欲しい」→ 案A：全部作り直し).
   make(w, h, band, seed, o) → a puzzle { w, h, c, s, g, d, q, k, h: {…} } or null
   1 a loop (engine genRegion; the easy bands grow thicker regions and add one-cell spurs / bays: addTips — that is where a 0 sits
     beside a 3)
   2 every number of the full board; the entrances in it (0, 0 beside 3, two 3s together, a corner 1 / 2 / 3) are picked one per
     3×3 block of the board, in the band's order of preference, and kept (with their symmetric places)
   3 the other numbers are taken away while the puzzle stays solvable within the band's tier (engine reduce, but never a kept one)
   4 the band's targets (BANDS, claude/slither-puzzle-quality.md「入口」) are checked with engine hookInfo; a board that misses one is
     made again. Every puzzle kept has exactly one answer (a plain search with the counting rules, as tools/uniq.js). */
'use strict';
const E = require('../engine.js');
// the targets of each band (REPORT 4-1, 2026-12-07; sites: a count, or below 1 a share of the cells (at least 3); the spread a little under the report's figure: a board's edge blocks are small)
const BANDS = {
  intro: { tier: 2, z: [.01, .20], sites: 3, pair: 1, spread: .65, flow: [.60, 1], n2: 1.6, hi: [0, 0], wig: .5, tips: 3, prefer: ['03', '0', '33', 'c3', 'c1', 'c2'] },
  easy:  { tier: 2, z: [1 / 12, .17], sites: 1 / 7, spread: .70, flow: [.50, .85], n2: 1.4, hi: [0, 0], k: 'a', wig: .5, tips: 4, prefer: ['03', '0', '33', 'c3', 'c1', 'c2'] },
  big:   { tier: 2, z: [1 / 14, .11], sites: 1 / 11, spread: .70, flow: [.40, .65], n2: 1.9, hi: [0, 0], wig: 1, tips: 4, prefer: ['03', '0', '33', 'c3', 'c1', 'c2'] },
  // (2026-12-08 今日のふつう: ユーザー「ふつうがちょっと簡単寄り」) between the easy and the hard tier: corner reasoning allowed (k a or b)
  normal: { tier: 2, z: [1 / 16, .12], sites: 1 / 10, spread: .65, flow: [.50, .62], n2: 2.2, hi: [0, 0], wig: 1, tips: 3, prefer: ['03', '0', '33', 'c3', 'c1', 'c2'] },
  dh:    { tier: 2, z: [1 / 20, .09], sites: 1 / 11, spread: .60, flow: [.30, .55], n2: 2.8, hi: [0, 0], wig: 2, tips: 2, prefer: ['33', '03', '0', 'c3', 'c2', 'c1'] },
  mid:   { tier: 3, z: [1 / 16, .10], sites: 1 / 12, spread: .65, flow: [.35, .70], n2: 2.6, hi: [1, 3], beforeHi: .55, wig: 2, tips: 2, prefer: ['0', '33', '03', 'c3', 'c1', 'c2'] },
  hard:  { tier: 4, z: [1 / 24, .10], sites: 1 / 14, spread: .60, flow: [.25, .60], n2: 3.0, hi: [1, 6], beforeHi: .40, wig: 3, tips: 1, prefer: ['33', '0', 'c3', 'c2', '03', 'c1'] },
  shape: { tier: 3, z: [1 / 16, .15], sites: 1 / 12, spread: .60, flow: [.35, .90], n2: 2.6, hi: [0, 3], beforeHi: .50, wig: 1, tips: 2, prefer: ['03', '0', '33', 'c3', 'c1', 'c2'] },
  few:   { tier: 4, z: [1 / 49, .06], sites: 1 / 14, spread: .50, flow: [.15, .60], n2: 3.5, hi: [1, 8], beforeHi: .30, wig: 3, tips: 1, prefer: ['33', 'c3', '0', 'c2', '03', 'c1'] },
};
const nb4 = (w, h, c) => { const x = c % w, y = (c / w) | 0, o = []; if (x > 0) o.push(c - 1); if (x < w - 1) o.push(c + 1); if (y > 0) o.push(c - w); if (y < h - 1) o.push(c + w); return o; };
const nb8 = (w, h, c) => { const x = c % w, y = (c / w) | 0, o = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h) o.push(Y * w + X); } return o; };
function anchorsOf(w, h, full) {
  const A = [], corner = c => { const x = c % w, y = (c / w) | 0; return (x === 0 || x === w - 1) && (y === 0 || y === h - 1); };
  for (let c = 0; c < w * h; c++) {
    const v = full[c];
    if (v === '0') { A.push(['0', [c]]); for (const d of nb4(w, h, c)) if (full[d] === '3') A.push(['03', [c, d]]); }
    if (v === '3') for (const d of nb8(w, h, c)) if (d > c && full[d] === '3') A.push(['33', [c, d]]);
    if (corner(c) && /[123]/.test(v)) A.push(['c' + v, [c]]);
  }
  return A;
}
const orbitOf = (w, h, sym, i) => { const x = i % w, y = (i / w) | 0, o = new Set([i]); if (sym === 2) o.add((h - 1 - y) * w + (w - 1 - x)); if (sym === 1) o.add(y * w + (w - 1 - x)); return [...o]; };
function reduceLocked(w, h, full, R, tier, sym, locked, mask) {
  const n = w * h, arr = full.split(''), done = new Uint8Array(n), orbs = [];
  for (let i = 0; i < n; i++) { if (done[i]) continue; const o = orbitOf(w, h, sym, i); o.forEach(j => { done[j] = 1; }); orbs.push(o); }
  R.shuffle(orbs);
  const ok = s => { const P = E.parse({ w, h, c: s }); for (let t = Math.min(2, tier); t <= tier; t++) { const r = E.solve(P, t); if (r.status === 'solved') return true; if (r.status === 'x') return false; } return false; };
  if (!ok(arr.join(''))) return null;
  for (const o of orbs) {
    if (o.some(i => locked.has(i))) continue;
    if (o.every(i => arr[i] === '.' || arr[i] === '#')) continue;
    const old = o.map(i => arr[i]); o.forEach(i => { if (arr[i] !== '#') arr[i] = '.'; });
    if (!ok(arr.join(''))) o.forEach((i, k) => { arr[i] = old[k]; });
  }
  return arr.join('');
}
function uniq(P) {
  const count = (tier, budget) => { let found = 0, nodes = 0, over = false;
    const rec = S0 => { if (found >= 2 || over) return; if (++nodes > budget) { over = true; return; } const r = E.run(P, S0, tier); if (r === 'x') return; if (r === 'solved') { found++; return; }
      let e = -1; for (let i = 0; i < S0.E.length; i++) if (S0.E[i] === 0) { e = i; break; } for (const v of [1, 2]) { const T = E.cloneState(S0); T.E[e] = v; rec(T); } };
    rec(E.newState(P)); return over ? -1 : found; };
  const a = count(1, 20000); return a >= 0 ? a : count(2, 400000);
}
// does a puzzle meet its band? (the same rules tools/test.js checks)
function meets(H, band, g, cells) {
  const T = BANDS[band], z = H.zeros, zLo = Math.max(1, Math.round(cells * T.z[0])), zHi = Math.max(zLo, Math.round(cells * T.z[1]));
  const why = [];
  if (z < zLo || z > zHi) why.push('zeros ' + z + ' ∉ ' + zLo + '–' + zHi);
  const sN = T.sites >= 1 ? T.sites : Math.max(3, Math.ceil(cells * T.sites));
  if (H.nSites < sN) why.push('entrances ' + H.nSites + ' < ' + sN);
  if (T.pair && !H.sites.some(s => s[0] === '33adj' || s[0] === '33diag') && !H.z3) why.push('no 0-3 / 3-3');
  if (H.spread < T.spread) why.push('spread ' + H.spread.toFixed(2));
  if (H.flow < T.flow[0] || H.flow > T.flow[1]) why.push('flow ' + H.flow.toFixed(2));
  if (H.n2 > T.n2) why.push('n2 ' + H.n2.toFixed(2));
  if (g >= 3 && (H.hi < T.hi[0] || H.hi > T.hi[1])) why.push('hi ' + H.hi);
  if (g >= 3 && T.beforeHi && H.beforeHi < T.beforeHi) why.push('beforeHi ' + H.beforeHi.toFixed(2));
  if (T.k && H.k !== T.k) why.push('k ' + H.k);
  return why;
}
// o: { g: [lo, hi] grades accepted (default [band tier, band tier], the easy bands [1, 2]), mask: { w, h, m, t }, frac, sym, tries }
function make(w, h, band, seed, o = {}) {
  const T = BANDS[band], mask = o.mask ? o.mask.m : '', gr0 = o.g || (T.tier <= 2 ? [1, 2] : [T.tier, T.tier]);
  const G = E.geom(w, h, mask), cells = G.act.reduce((a, x) => a + x, 0);
  const regs = []; for (let by = 0; by < h; by += 3) for (let bx = 0; bx < w; bx += 3) regs.push([bx, by]);
  const regOf = c => regs.findIndex(([bx, by]) => c % w >= bx && c % w < bx + 3 && ((c / w) | 0) >= by && ((c / w) | 0) < by + 3);
  for (let k = 0; k < (o.tries || 300); k++) {
    const R = E.rng(E.hash(`hooks:${band}:${w}x${h}:${mask}:${seed}:${k}`)), sym = mask ? 0 : (o.sym != null ? o.sym : (R() < .7 ? 2 : 1));
    const inR = E.genRegion(w, h, mask, R, o.frac || (.42 + R() * .2), T.wig);
    if (T.tips) E.addTips(w, h, mask, inR, R, T.tips);
    const EE = E.loopOf(w, h, mask, inR), full = E.fullClues(w, h, mask, EE);
    if (full.includes('4')) continue;
    const A = anchorsOf(w, h, full).filter(a => a[1].every(c => G.act[c])), locked = new Set();
    const zLo = Math.max(1, Math.round(cells * T.z[0]));
    let zeros = 0, got = 0; const want = Math.ceil(regs.length * T.spread) + (T.tier >= 3 ? 0 : 1);
    const order = regs.map((_, i) => i); R.shuffle(order);
    for (const ri of order) {
      if (got >= want) break;
      const here = A.filter(a => regOf(a[1][0]) === ri && !a[1].some(c => nb4(w, h, c).some(d => locked.has(d) && full[d] === '0' && full[c] === '0')));
      if (!here.length) continue;
      const rank = a => { let r = T.prefer.indexOf(a[0]); if (r < 0) r = 9; if (a[0].includes('0') && zeros < zLo) r -= 3; return r + R() * .6; };
      here.sort((a, b) => rank(a) - rank(b));
      here[0][1].forEach(c => orbitOf(w, h, sym, c).forEach(x => { if (G.act[x]) locked.add(x); })); if (here[0][0].includes('0')) zeros++; got++;
    }
    const c = reduceLocked(w, h, full, R, T.tier, sym, locked, mask);
    if (!c) { if (o.dbg) o.dbg(['reduce']); continue; }
    const J = { w, h, c, s: E.solEncode(Uint8Array.from(EE)) }, P = E.parse(J);
    const grd = E.grade(P, T.tier); if (grd.tier < gr0[0] || grd.tier > gr0[1]) { if (o.dbg) o.dbg(['grade ' + grd.tier]); continue; }
    const st = grd.r.stats, H = E.hookInfo(P, Uint8Array.from(EE), st);
    { const why = meets(H, band, grd.tier, cells); if (why.length) { if (o.dbg) o.dbg(why); continue; } }
    if (uniq(P) !== 1) continue;
    const m = E.metrics(P, st);
    return Object.assign(J, { g: grd.tier, D: m.D, fun: m.fun, n: m.n, k: grd.tier === 2 ? H.k : undefined, H: { z: H.zeros, z3: H.z3, e: H.nSites, f: +H.flow.toFixed(2), sp: +H.spread.toFixed(2), n2: +H.n2.toFixed(2), hi: H.hi, bh: +H.beforeHi.toFixed(2) }, tries: k + 1 }, o.mask ? { t: o.mask.t } : {});
  }
  return null;
}
// ★3 target time (tenths of a second), as gen-stages.js par()
function par(c) { const P = E.parse(c), sol = E.solution(P); let L = 0; for (const v of sol) L += v; const n = c.n || [0, 0, 0, 0, 0];
  return Math.round((4 + L * .95 + (n[1] || 0) * .25 + (n[2] || 0) * 1.6 + (n[3] || 0) * 5 + (n[4] || 0) * 13) * 10); }
const slim = (c, extra) => Object.assign({ w: c.w, h: c.h, c: c.c, s: c.s, g: c.g, d: +c.D.toFixed(1), q: c.fun, tm: par(c) }, c.k ? { k: c.k } : {}, c.t ? { t: c.t } : {}, extra || {});
module.exports = { BANDS, make, meets, uniq, par, slim };
