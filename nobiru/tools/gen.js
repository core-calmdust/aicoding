#!/usr/bin/env node
/* にょろろんアナゴン — stage candidates. node nobiru/tools/gen.js <set> <count> [seed] → /tmp/nobi-gen/<set>.json
   set = c1 … c12 (the chapters) or de / dm / dh (today's puzzles: easy / normal / hard).
   1. A random walk (Warnsdorff-leaning, with noise) through a w × h room; the cells it does not reach become walls (blocks).
      In warp chapters the walk sometimes steps into a pipe and comes out of its twin somewhere else.
   2. If the room has more than one answer, a rule mark taken from the walk's own answer (one-way, straight, corner, rug, snack) that the
      other answer breaks is added — only the marks of the chapter — until there is one answer. Then marks that are not needed are
      taken away again (each mark that stays is needed).
   3. Every candidate is measured (engine analyze / funScore). Only one-answer rooms are kept. */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
const SETS = {
  c1: { w: [3, 6], h: [3, 6], fill: [.62, .95], marks: [], blobs: [0, 3], blob: 2 },
  c2: { w: [5, 6], h: [5, 7], fill: [.72, .93], marks: [], blobs: [2, 4], multi: 2 },
  c3: { w: [6, 7], h: [6, 8], fill: [.72, .92], marks: [], blobs: [3, 6], multi: 3 },
  c4: { w: [6, 7], h: [6, 7], fill: [.72, .93], marks: [], blobs: [2, 5], pipes: 1, multi: 2 },
  c5: { w: [6, 7], h: [6, 8], fill: [.84, .97], marks: ['arrow'] },
  c6: { w: [6, 7], h: [7, 8], fill: [.84, .97], marks: ['arrow'], warp: [1, 2] },
  c7: { w: [6, 7], h: [6, 8], fill: [.85, .98], marks: ['zone'] },
  c8: { w: [6, 7], h: [7, 8], fill: [.86, .98], marks: ['str', 'turn'] },
  c9: { w: [6, 7], h: [6, 8], fill: [.86, .98], marks: ['food'] },
  c10: { w: [7, 7], h: [7, 8], fill: [.86, .98], marks: ['zone', 'food'] },
  c11: { w: [7, 7], h: [8, 9], fill: [.86, .97], marks: ['arrow', 'str', 'turn'], warp: [0, 2] },
  c12: { w: [7, 7], h: [8, 10], fill: [.86, .97], marks: ['arrow', 'str', 'turn', 'zone', 'food'], warp: [0, 2] },
  // (2026-12-07 ユーザー「ステージをかなり拡充して欲しい（既存ステージも、新規ルールでも」) one more chapter for every group, and the new
  // rules: the starfish (goal), the sand tunnel (tun), the switch and its rocks (sw + the 'gate' marks)
  c13: { w: [7, 7], h: [7, 9], fill: [.72, .92], marks: [], blobs: [4, 8], multi: 3 },
  c14: { w: [6, 7], h: [7, 8], fill: [.72, .93], marks: [], blobs: [3, 6], pipes: 2, multi: 2 },
  c15: { w: [7, 7], h: [8, 9], fill: [.84, .97], marks: ['arrow'], warp: [1, 2] },
  c16: { w: [7, 7], h: [8, 9], fill: [.85, .98], marks: ['zone'] },
  c17: { w: [7, 7], h: [8, 9], fill: [.86, .98], marks: ['str', 'turn'] },
  c18: { w: [7, 7], h: [8, 9], fill: [.86, .98], marks: ['food'] },
  c19: { w: [7, 7], h: [9, 10], fill: [.86, .97], marks: ['arrow', 'str', 'turn', 'zone', 'food'], warp: [1, 2] },
  c20: { w: [5, 6], h: [5, 7], fill: [.74, .95], marks: [], goal: 1, need: /\*/ },
  c21: { w: [6, 7], h: [7, 8], fill: [.82, .97], marks: ['str', 'turn'], goal: 1, need: /\*/ },
  c22: { w: [5, 6], h: [6, 7], fill: [.8, .97], marks: ['turn'], tun: [1, 2], need: /T/ },
  c23: { w: [6, 7], h: [7, 9], fill: [.84, .97], marks: ['arrow', 'turn'], tun: [2, 3], need: /T/ },
  c24: { w: [5, 6], h: [6, 7], fill: [.8, .97], marks: ['gate'], sw: [1, 1], need: /[rq]/ },
  c25: { w: [6, 7], h: [7, 8], fill: [.84, .97], marks: ['gate'], sw: [1, 2], need: /[rq]/ },
  c26: { w: [7, 7], h: [8, 10], fill: [.86, .97], marks: ['gate', 'arrow', 'turn', 'str'], sw: [1, 2], tun: [1, 2], goal: 1, need: /T/ },
  de: { w: [5, 6], h: [6, 7], fill: [.74, .93], marks: [], blobs: [2, 4], multi: 2 },
  dm: { w: [6, 7], h: [7, 8], fill: [.82, .96], marks: ['arrow', 'str', 'turn'], warp: [0, 1] },
  dh: { w: [7, 7], h: [8, 10], fill: [.84, .97], marks: ['arrow', 'str', 'turn', 'zone', 'food'], warp: [0, 2] },
};
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));

function walk(r, S) {
  const w = ri(r, S.w[0], S.w[1]), h = ri(r, S.h[0], S.h[1]), n = w * h;
  const target = Math.round(n * (S.fill[0] + r() * (S.fill[1] - S.fill[0])));
  const nwarp = S.warp ? ri(r, S.warp[0], S.warp[1]) : 0;
  for (let tries = 0; tries < 60; tries++) {
    const vis = new Uint8Array(n), path = [], pipes = [];
    const nb = (c, d) => { const x = c % w + E.DX[d], y = ((c / w) | 0) + E.DY[d]; return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x; };
    const free = c => { let k = 0; for (let d = 0; d < 4; d++) { const j = nb(c, d); if (j >= 0 && !vis[j]) k++; } return k; };
    let c = Math.floor(r() * n); vis[c] = 1; path.push(c);
    const warpAt = new Set(); for (let k = 0; k < nwarp; k++) warpAt.add(Math.floor(target * (.2 + .6 * (k + r()) / nwarp)));
    const ntun = S.tun ? ri(r, S.tun[0], S.tun[1]) : 0, tuns = new Set();
    while (path.length < target) {
      // a tunnel: straight across a cell the walk went straight through the other way, onto the empty cell beyond
      if (tuns.size < ntun && path.length > 6 && r() < .5) { let done = false;
        for (let d = 0; d < 4 && !done; d++) { const j = nb(c, d); if (j < 0 || !vis[j] || tuns.has(j) || j === path[0]) continue; const k2 = nb(j, d); if (k2 < 0 || vis[k2]) continue;
          const i = path.indexOf(j); if (i <= 0 || i >= path.length - 1 || pipes.some(p => p.includes(j))) continue; const a = path[i - 1], b = path[i + 1];
          const da = [0, 1, 2, 3].find(q => nb(a, q) === j), db = [0, 1, 2, 3].find(q => nb(j, q) === b); if (da == null || db == null || da !== db || (da & 1) === (d & 1)) continue;
          tuns.add(j); path.push(j, k2); vis[k2] = 1; c = k2; done = true; }
        if (done) continue; }
      const opts = []; for (let d = 0; d < 4; d++) { const j = nb(c, d); if (j >= 0 && !vis[j]) opts.push([j, free(j) + r() * 1.6 + (r() < .12 ? 2 : 0)]); }
      if (!opts.length) break;
      opts.sort((a, b) => a[1] - b[1]); const j = opts[0][0];
      vis[j] = 1; path.push(j); c = j;
      if (warpAt.has(path.length) && path.length + 2 < target) {
        // a pipe here; its twin: an empty cell with room to go on, not next to this one, a few steps away
        const cand = []; for (let k = 0; k < n; k++) if (!vis[k] && free(k) >= 2) { const dx = Math.abs(k % w - c % w), dy = Math.abs(((k / w) | 0) - ((c / w) | 0)); if (dx + dy >= 3) cand.push(k); }
        if (cand.length) { const k = cand[Math.floor(r() * cand.length)]; vis[k] = 1; pipes.push([c, k]); path.push(k); c = k; }
      }
    }
    if (path.length < target * .97 || pipes.length < nwarp || tuns.size < (S.tun ? S.tun[0] : 0)) continue;
    const g = []; for (let k = 0; k < n; k++) g.push(vis[k] ? '.' : '#');
    pipes.forEach(([a, b], i) => { g[a] = g[b] = 'abc'[i]; }); tuns.forEach(c => { g[c] = 'T'; });
    if (pipes.some(([a, b]) => a === path[0] || b === path[0])) continue;
    return { w, h, g, s: path[0], path };
  }
  return null;
}
// all answers up to 2
function answers(P, lim = 2, budget = 2.5e6) {
  const out = []; const st = E.newState(P); let nodes = 0, ab = false;
  (function rec() { if (out.length >= lim || ab) return; if (++nodes > budget) { ab = true; return; } if (st.path.length === P.total) { out.push(st.path.slice()); return; } if (!E.viable(P, st)) return; for (let d = 0; d < 4; d++) { if (!E.move(P, st, d)) continue; rec(); E.back(P, st); if (out.length >= lim || ab) return; } })();
  return { out, ab };
}
// does a path of cells keep the rules of grid g?
function keeps(base, g, cells) {
  const P = E.parse({ w: base.w, h: base.h, g: g.join(''), s: base.s }), st = E.newState(P);
  for (let i = 1; i < cells.length; i++) { if (st.path.length > i) continue; const d = E.dirOf(P, E.head(st), cells[i]); if (!E.isAdj(P, E.head(st), cells[i])) return false; if (!E.move(P, st, d)) return false; }
  return true;
}
// the marks the answer allows (each one a change to the grid)
function candidates(r, B, marks, sol, g) {
  const P = E.parse({ w: B.w, h: B.h, g: g.join(''), s: B.s }); const out = [];
  const dirs = []; for (let i = 1; i < sol.length; i++) dirs[i] = P.warp[sol[i - 1]] === sol[i] && !E.isAdj(P, sol[i - 1], sol[i]) ? dirs[i - 1] : E.dirOf(P, sol[i - 1], sol[i]);
  for (let i = 1; i < sol.length - 1; i++) {
    const c = sol[i]; if (g[c] !== '.' || P.warp[sol[i + 1]] === c) continue;
    if (P.warp[c] >= 0) continue;
    const din = dirs[i], dout = P.warp[sol[i + 1]] >= 0 && sol[i + 2] === P.warp[sol[i + 1]] ? E.dirOf(P, c, sol[i + 1]) : dirs[i + 1];
    if (din === dout) { if (marks.includes('arrow')) out.push({ k: 'arrow', c, ch: '^>v<'[din] }); if (marks.includes('str')) out.push({ k: 'str', c, ch: '+' }); }
    else if (marks.includes('turn')) out.push({ k: 'turn', c, ch: 'x' });
  }
  if (marks.includes('food')) { const none = !g.some(x => /[1-9]/.test(x)); for (let i = 2; i < sol.length; i++) if (g[sol[i]] === '.') { if (!none) out.push({ k: 'food', c: [sol[i]] }); else for (let t = 0; t < 3; t++) { const j = ri(r, 1, sol.length - 1); if (j !== i && g[sol[j]] === '.') out.push({ k: 'food', c: [sol[i], sol[j]] }); } } }
  if (marks.includes('gate')) { let sw = 0; for (let i = 1; i < sol.length - 1; i++) { const c = sol[i]; if (g[c] === 'S') { sw++; continue; } if (g[c] === '.') out.push({ k: 'gate', c, ch: sw & 1 ? 'r' : 'q' }); } }
  if (marks.includes('zone')) {
    for (let t = 0; t < 14; t++) { const L = ri(r, 4, 8), i = ri(r, 1, Math.max(1, sol.length - L)); const run = sol.slice(i, i + L); if (run.length < 4 || run.some(c => g[c] !== '.')) continue; out.push({ k: 'zone', run }); }
  }
  return out;
}
function apply(g, m, sol) {
  const h = g.slice();
  if (m.k === 'food') { const foods = []; sol.forEach((c, i) => { if (/[1-9]/.test(h[c]) || m.c.includes(c)) foods.push(c); }); if (foods.length > 9) return null; foods.forEach((c, k) => { h[c] = String(k + 1); }); return h; }
  if (m.k === 'zone') { const used = new Set(h.filter(x => /[A-D]/.test(x))); const z = 'ABCD'.split('').find(x => !used.has(x)); if (!z) return null; if (m.run.some(c => h[c] !== '.')) return null; m.run.forEach(c => { h[c] = z; }); return h; }
  if (h[m.c] !== '.') return null; h[m.c] = m.ch; return h;
}
// a room without marks: cut the walk's end into walls (and try it from either end) until there is one answer
function trim(r, B) {
  const ends = [B.path]; if (!B.g.some(x => /[abc]/.test(x))) ends.push(B.path.slice().reverse());
  const maxCut = Math.floor(B.path.length * .22);
  for (const p of ends) {
    for (let cut = 0; cut <= maxCut; cut += cut < 4 ? 1 : 2) {
      const keep = p.slice(0, p.length - cut); if (B.g[keep[keep.length - 1]] !== '.' && /[abc]/.test(B.g[keep[keep.length - 1]])) continue;
      const g = B.g.map((x, i) => keep.includes(i) ? x : '#');
      if (g.some((x, i) => /[abc]/.test(x) && g.filter(y => y === x).length !== 2)) continue;
      const P = E.parse({ w: B.w, h: B.h, g: g.join(''), s: keep[0] }); const A = answers(P);
      if (!A.ab && A.out.length === 1) return { w: B.w, h: B.h, g, s: keep[0], path: keep };
    }
  }
  return null;
}
// a room with a few blocks dropped in (the reference look): every start is tried; one with exactly one answer is kept
function blocks(r, S) {
  const w = ri(r, S.w[0], S.w[1]), h = ri(r, S.h[0], S.h[1]), n = w * h;
  const g = new Array(n).fill('.');
  const nb = ri(r, S.blobs[0], S.blobs[1]);
  for (let k = 0; k < nb; k++) { let c = Math.floor(r() * n); const sz = ri(r, 1, S.blob || 3); for (let t = 0; t < sz; t++) { g[c] = '#'; const d = Math.floor(r() * 4), x = c % w + E.DX[d], y = ((c / w) | 0) + E.DY[d]; if (x >= 0 && y >= 0 && x < w && y < h) c = y * w + x; } }
  // (2026-12-04 ユーザー「似たようなステージが続く」) notches cut into the room's outline (walls joined to the frame, like the
  // reference's bottom notch), so the rooms are not all plain rectangles
  if (r() < (S.notch != null ? S.notch : .65)) { const nn = ri(r, 1, 3); for (let q = 0; q < nn; q++) { const side = ri(r, 0, 3), len = ri(r, 1, 2), dep = r() < .25 ? 2 : 1;
    for (let t = 0; t < len; t++) for (let d = 0; d < dep; d++) { let x, y; const at = ri(r, 0, (side & 1 ? h : w) - 1);
      if (side === 0) { x = Math.min(w - 1, at + t); y = d; } else if (side === 2) { x = Math.min(w - 1, at + t); y = h - 1 - d; } else if (side === 1) { x = w - 1 - d; y = Math.min(h - 1, at + t); } else { x = d; y = Math.min(h - 1, at + t); }
      g[y * w + x] = '#'; } } }
  if (S.pipes) { for (let k = 0; k < S.pipes; k++) { const fl = g.map((x, i) => x === '.' ? i : -1).filter(i => i >= 0); const a = fl[Math.floor(r() * fl.length)], b = fl[Math.floor(r() * fl.length)]; if (a === b || Math.abs(a % w - b % w) + Math.abs(((a / w) | 0) - ((b / w) | 0)) < 3) return null; g[a] = g[b] = 'abc'[k]; } }
  const floor = g.filter(x => x !== '#').length; if (floor < n * S.fill[0] || floor > n * S.fill[1]) return null;
  const starts = g.map((x, i) => x === '.' ? i : -1).filter(i => i >= 0);
  for (let k = starts.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [starts[k], starts[j]] = [starts[j], starts[k]]; }
  const lim = (S.multi || 1) + 1;
  for (const s of starts.slice(0, 8)) {
    const P = E.parse({ w, h, g: g.join(''), s }); const A = answers(P, lim, 6e5);
    if (!A.ab && A.out.length >= 1 && A.out.length < lim) return { w, h, g, s, path: A.out[0], ns: A.out.length };
  }
  return null;
}
function make(r, S) {
  let B;
  if (S.blobs) { B = blocks(r, S); if (!B) return null; }
  else { B = walk(r, S); if (!B) return null; if (!S.marks.length && !S.goal) { B = trim(r, B); if (!B) return null; } }
  let g = B.g.slice(); const sol = B.path;
  const marks = S.marks;
  if (S.goal) { const e = sol[sol.length - 1]; if (g[e] !== '.') return null; g[e] = '*'; }
  if (S.sw) { const n = ri(r, S.sw[0], S.sw[1]); for (let k = 0; k < n; k++) { const i = Math.floor(sol.length * (.22 + .56 * (k + .2 + r() * .6) / n)), c = sol[i]; if (g[c] !== '.' || c === B.s) return null; g[c] = 'S'; }
    // two rocks to begin with (one of each kind when the walk has room for them)
    const cs = candidates(r, B, ['gate'], sol, g); for (const ch of ['q', 'r']) { const of = cs.filter(m => m.ch === ch && g[m.c] === '.'); if (of.length) { const m = of[Math.floor(r() * of.length)]; g[m.c] = m.ch; } } }
  for (let round = 0; round < 16; round++) {
    const P = E.parse({ w: B.w, h: B.h, g: g.join(''), s: B.s });
    if (B.ns) break;   // a block room: one answer or a few (checked when it was made)
    const A = answers(P); if (A.ab) return null;
    const alt = A.out.find(p => p.join() !== sol.join());
    if (!alt) { if (A.out.length === 1) break; return null; }
    if (!marks.length) return null;
    const cs = candidates(r, B, marks, sol, g).filter(m => { const h = apply(g, m, sol); return h && !keeps(B, h, alt) && keeps(B, h, sol); });
    if (!cs.length) return null;
    g = apply(g, cs[Math.floor(r() * cs.length)], sol);
  }
  let P = E.parse({ w: B.w, h: B.h, g: g.join(''), s: B.s }); let A = answers(P, B.ns ? 9 : 2); if (A.ab || !A.out.length || A.out.length > (B.ns ? 8 : 1)) return null;
  const ns = A.out.length;
  // take away the marks that are not needed (rugs and snacks as a whole kind of mark, one by one for the rest)
  const idx = []; g.forEach((x, i) => { if (/[\^>v<+x]/.test(x)) idx.push(i); });
  { const gs = []; g.forEach((x, i) => { if (/[rq]/.test(x)) gs.push(i); }); for (let k = gs.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [gs[k], gs[j]] = [gs[j], gs[k]]; } idx.push(...gs.slice(2)); }   // (two rocks always stay)
  for (let k = idx.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [idx[k], idx[j]] = [idx[j], idx[k]]; }
  for (const i of idx) { const h = g.slice(); h[i] = '.'; const Q = E.parse({ w: B.w, h: B.h, g: h.join(''), s: B.s }), A2 = answers(Q); if (!A2.ab && A2.out.length === 1) g = h; }
  for (const z of 'ABCD') { if (!g.includes(z)) continue; const h = g.map(x => x === z ? '.' : x); const Q = E.parse({ w: B.w, h: B.h, g: h.join(''), s: B.s }), A2 = answers(Q); if (!A2.ab && A2.out.length === 1) g = h; }
  if (g.some(x => /[1-9]/.test(x))) { // snacks: drop one at a time from the end, renumbering
    for (let tries = 0; tries < 9; tries++) { const fs2 = []; sol.forEach(c => { if (/[1-9]/.test(g[c])) fs2.push(c); }); if (fs2.length <= 1) break; let dropped = false;
      for (const c of fs2) { const h = g.slice(); h[c] = '.'; let k = 0; sol.forEach(x => { if (/[1-9]/.test(h[x])) h[x] = String(++k); }); const Q = E.parse({ w: B.w, h: B.h, g: h.join(''), s: B.s }), A2 = answers(Q); if (!A2.ab && A2.out.length === 1) { g = h; dropped = true; break; } }
      if (!dropped) break; }
  }
  // a chapter's own mark must be there (and needed)
  const has = { arrow: /[\^>v<]/, str: /\+/, turn: /x/, zone: /[A-D]/, food: /[1-9]/ };
  const has2 = Object.assign({ gate: /[rq]/ }, has);
  if (marks.length && !marks.some(k => g.some(x => has2[k].test(x)))) return null;
  if (S.need && !g.some(x => S.need.test(x))) return null;
  // the starfish must matter: without it the room has another answer
  if (S.goal) { const h = g.map(x => x === '*' ? '.' : x); const Q = E.parse({ w: B.w, h: B.h, g: h.join(''), s: B.s }), A2 = answers(Q); if (!A2.ab && A2.out.length < 2) return null; }
  const J = { w: B.w, h: B.h, g: g.join(''), s: B.s };
  if (ns > 1) J.ns = ns;
  P = E.parse(J); const sol2 = E.solve(P); if (!sol2) return null;
  J.sol = E.letters(P, sol2);
  P = E.parse(J);
  const M = E.analyze(P); if (!M || M.multi) return null;
  J.m = { D: +M.D.toFixed(2), dec: M.decisions, trap: M.maxTrap, wr: M.wrong, tr: +M.turnRate.toFixed(2), traps: M.traps, cells: M.cells, ab: M.aborted ? 1 : 0 };
  J.q = E.funScore(P, M);
  return J;
}
if (require.main === module) {
  const set = process.argv[2], N = +process.argv[3] || 100, seed = +process.argv[4] || 1;
  const S = SETS[set]; if (!S) { console.error('set?', Object.keys(SETS).join(' ')); process.exit(1); }
  const r = E.rng(E.hashStr(set + ':' + seed));
  const out = [], seen = new Set(); const t0 = Date.now(); let tries = 0;
  fs.mkdirSync('/tmp/nobi-gen', { recursive: true });
  const f = `/tmp/nobi-gen/${set}-${seed}.json`;
  while (out.length < N && tries < N * 400) { tries++; const J = make(r, S); if (!J || seen.has(J.g + J.s)) continue; seen.add(J.g + J.s); out.push(J); if (out.length % 10 === 0) { fs.writeFileSync(f, JSON.stringify(out)); process.stderr.write(`${set} ${out.length}/${N} tries ${tries} ${((Date.now() - t0) / 1000).toFixed(0)}s\n`); } }
  fs.writeFileSync(f, JSON.stringify(out));
  console.log(set, out.length, 'from', tries, 'tries', ((Date.now() - t0) / 1000).toFixed(1) + 's →', f);
}
module.exports = { SETS, make, walk };
