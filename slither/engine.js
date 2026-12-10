/* SlitherEngine — すうじループ（スリザーリンク型のループパズル）for the 世界のボドゲ大百科. No DOM: page, worker and node.
   A puzzle: a grid of w × h cells, some with a number 0–3. Draw one closed loop along the grid lines (no branches, no crossings);
   each number tells how many of the four sides of its cell the loop uses.
   Packed form (stages.json / variants.json / daily.json): { w, h, c: 'string of w·h chars: 0-3 clue, . blank, # no cell' , … }
     c may carry '#': cells that are not part of the board (shaped boards). A line between two missing cells does not exist.
   Edges: the horizontal ones first (row y = 0…h, x = 0…w−1: y·w + x), then the vertical ones (row y = 0…h−1, x = 0…w:
   nH + y·(w+1) + x). Points: y·(w+1) + x. Edge states: 0 unknown, 1 line, 2 cross (×).

   The logical solver works in tiers of human techniques (the grade of a puzzle is the highest tier it needs):
     1  count  — a number's sides and a point's lines (a point has 0 or 2 lines); a finished loop closes the rest
     2  loop   — no small loop (an edge that would close a loop early is ×), and corner pairs: for each corner of a cell, which of
                 the four combinations of its two sides are still possible (from the number and from the point) — this is
                 what the familiar patterns (3 beside 3, 3 diagonal to 3, 1 in a corner, 3 in a corner, 2 on the edge …) are
     3  colour — inside / outside: a line separates two cells of different colour, a × joins two of the same; the colours of
                 cells far apart combine with the numbers
     4  trial  — suppose one edge; if tiers 1–3 reach a contradiction, the other choice is right
   Every puzzle shipped is solved to the end by these tiers alone (so its answer is unique), and checked again by an
   independent search that counts the solutions (count(P) === 1). */
(function (root) {
'use strict';
// ------------------------------------------------------------------ random (seeded, exact across engines)
function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n);
  f.pick = a => a[Math.floor(f() * a.length)];
  f.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); const x = a[i]; a[i] = a[j]; a[j] = x; } return a; };
  return f;
}
function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0; return h; }

// ------------------------------------------------------------------ geometry (cached per w × h × mask)
const GEO = new Map();
function geom(w, h, maskStr) {
  const key = w + 'x' + h + ':' + (maskStr || '');
  let G = GEO.get(key); if (G) return G;
  const nC = w * h, nH = (h + 1) * w, nV = h * (w + 1), nE = nH + nV, nP = (w + 1) * (h + 1), OUT = nC;
  const act = new Uint8Array(nC).fill(1);
  if (maskStr) for (let i = 0; i < nC; i++) act[i] = maskStr[i] === '#' ? 0 : 1;
  const hE = (x, y) => y * w + x, vE = (x, y) => nH + y * (w + 1) + x, pt = (x, y) => y * (w + 1) + x;
  const cellE = new Int32Array(nC * 4);       // top, right, bottom, left
  const edgeC = new Int32Array(nE * 2);       // the two nodes (cells, OUT = outside) an edge separates
  const edgeP = new Int32Array(nE * 2);       // its two points
  const ptE = new Int32Array(nP * 4).fill(-1);  // up, right, down, left
  const exist = new Uint8Array(nE);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = y * w + x; cellE[c * 4] = hE(x, y); cellE[c * 4 + 1] = vE(x + 1, y); cellE[c * 4 + 2] = hE(x, y + 1); cellE[c * 4 + 3] = vE(x, y);
  }
  for (let y = 0; y <= h; y++) for (let x = 0; x < w; x++) {
    const e = hE(x, y), a = y > 0 ? (y - 1) * w + x : OUT, b = y < h ? y * w + x : OUT;
    edgeC[e * 2] = a; edgeC[e * 2 + 1] = b; edgeP[e * 2] = pt(x, y); edgeP[e * 2 + 1] = pt(x + 1, y);
    exist[e] = (a !== OUT && act[a]) || (b !== OUT && act[b]) ? 1 : 0;
    ptE[pt(x, y) * 4 + 1] = e; ptE[pt(x + 1, y) * 4 + 3] = e;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x <= w; x++) {
    const e = vE(x, y), a = x > 0 ? y * w + x - 1 : OUT, b = x < w ? y * w + x : OUT;
    edgeC[e * 2] = a; edgeC[e * 2 + 1] = b; edgeP[e * 2] = pt(x, y); edgeP[e * 2 + 1] = pt(x, y + 1);
    exist[e] = (a !== OUT && act[a]) || (b !== OUT && act[b]) ? 1 : 0;
    ptE[pt(x, y) * 4 + 2] = e; ptE[pt(x, y + 1) * 4] = e;
  }
  // corners: cell c, corner k (0 TL: top+left, 1 TR: top+right, 2 BR: bottom+right, 3 BL: bottom+left)
  const cornA = new Int32Array(nC * 4), cornB = new Int32Array(nC * 4), cornP = new Int32Array(nC * 4);
  const ptCorn = []; for (let p = 0; p < nP; p++) ptCorn.push([]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = y * w + x, T = cellE[c * 4], R = cellE[c * 4 + 1], B = cellE[c * 4 + 2], L = cellE[c * 4 + 3];
    const def = [[T, L, pt(x, y)], [T, R, pt(x + 1, y)], [B, R, pt(x + 1, y + 1)], [B, L, pt(x, y + 1)]];
    for (let k = 0; k < 4; k++) { const i = c * 4 + k; cornA[i] = def[k][0]; cornB[i] = def[k][1]; cornP[i] = def[k][2]; if (act[c]) ptCorn[def[k][2]].push(i); }
  }
  // the edges (existing) of each point, as a compact list
  const ptList = []; for (let p = 0; p < nP; p++) { const L = []; for (let k = 0; k < 4; k++) { const e = ptE[p * 4 + k]; if (e >= 0 && exist[e]) L.push(e); } ptList.push(L); }
  G = { w, h, nC, nH, nV, nE, nP, OUT, act, cellE, edgeC, edgeP, ptE, exist, cornA, cornB, cornP, ptCorn, ptList, hE, vE, pt, mask: maskStr || '' };
  GEO.set(key, G);
  return G;
}

// ------------------------------------------------------------------ puzzle in / out
function parse(J) {
  const w = J.w, h = J.h, s = J.c;
  const mask = s.includes('#') ? s.replace(/[^#]/g, '.') : '';
  const G = geom(w, h, mask);
  const clue = new Int8Array(w * h).fill(-1);
  for (let i = 0; i < w * h; i++) { const ch = s[i]; if (ch >= '0' && ch <= '4') clue[i] = ch.charCodeAt(0) - 48; }
  return { w, h, G, clue, c: s, t: J.t || null, tm: J.tm || 0, tl: J.tl || 0, d: J.d || 0, g: J.g || 0, v: J.v || null, sol: J.s || null, id: J.id || null };
}
function pack(P) {
  const J = { w: P.w, h: P.h, c: P.c };
  if (P.sol) J.s = P.sol; if (P.t) J.t = P.t; if (P.tm) J.tm = P.tm; if (P.tl) J.tl = P.tl; if (P.d) J.d = P.d; if (P.g) J.g = P.g; if (P.v) J.v = P.v;
  return J;
}
// the solution as a bit string over the edges (1 = line), base-36 chunks for compactness in json
function solEncode(E) { let out = ''; for (let i = 0; i < E.length; i += 25) { let v = 0; for (let j = 0; j < 25 && i + j < E.length; j++) if (E[i + j] === 1) v |= 1 << j; out += v.toString(36).padStart(5, '0'); } return out; }
function solDecode(str, nE) { const E = new Uint8Array(nE); for (let i = 0, k = 0; k < str.length; i += 25, k += 5) { const v = parseInt(str.slice(k, k + 5), 36); for (let j = 0; j < 25 && i + j < nE; j++) if (v & (1 << j)) E[i + j] = 1; } return E; }

// ------------------------------------------------------------------ solver state
// E: edge states, M: corner masks (bit a·2+b allowed), X: extra colour relations [a, b, parity] found by reasoning
function newState(P) {
  const G = P.G, E = new Uint8Array(G.nE);
  for (let e = 0; e < G.nE; e++) if (!G.exist[e]) E[e] = 2;
  const M = new Uint8Array(G.nC * 4).fill(15);
  return { E, M, X: [], contra: false };
}
const cloneState = S => ({ E: S.E.slice(), M: S.M.slice(), X: S.X.slice(), contra: S.contra });

// colour DSU (cells + OUT) from the decided edges and the relations in X; returns { f: find, par } or null on a contradiction
function colours(P, S) {
  const G = P.G, n = G.nC + 1, up = new Int32Array(n), pr = new Uint8Array(n);
  for (let i = 0; i < n; i++) up[i] = i;
  const find = a => { let p = 0, x = a; while (up[x] !== x) { p ^= pr[x]; x = up[x]; }
    // path compression
    let y = a, q = p; while (up[y] !== y) { const nx = up[y], np = q ^ pr[y]; up[y] = x; pr[y] = q; y = nx; q = np; } return x; };
  const par = a => { let p = 0, x = a; while (up[x] !== x) { p ^= pr[x]; x = up[x]; } return p; };
  const uni = (a, b, d) => { const ra = find(a), rb = find(b), pa = par(a), pb = par(b); if (ra === rb) return (pa ^ pb) === d; up[ra] = rb; pr[ra] = pa ^ pb ^ d; return true; };
  for (let e = 0; e < G.nE; e++) { const v = S.E[e]; if (!v) continue; if (!uni(G.edgeC[e * 2], G.edgeC[e * 2 + 1], v === 1 ? 1 : 0)) return null; }
  for (const [a, b, d] of S.X) if (!uni(a, b, d)) return null;
  return { find, par, uni };
}
// the colour relation of two edges: e1 xor e2 known? → 0 / 1, else −1
function relEdges(G, C, e1, e2) {
  const ns = [G.edgeC[e1 * 2], G.edgeC[e1 * 2 + 1], G.edgeC[e2 * 2], G.edgeC[e2 * 2 + 1]];
  const roots = [], cnt = [], px = [];
  for (const x of ns) { const r = C.find(x), p = C.par(x); let i = roots.indexOf(r); if (i < 0) { roots.push(r); cnt.push(0); px.push(0); i = roots.length - 1; } cnt[i]++; px[i] ^= p; }
  let v = 0; for (let i = 0; i < roots.length; i++) { if (cnt[i] & 1) return -1; v ^= px[i]; }
  return v;
}

// ------------------------------------------------------------------ the local reasoning
// enumerate the assignments of the unknown edges of a group (a cell's four sides or a point's lines); keep those that fit
// the count, the corner masks (tier ≥ 2) and the colour relations (tier ≥ 3). Returns the deductions as a list, or null on a
// contradiction. kind: 'c' cell (count = clue), 'p' point (count 0 or 2).
const scratchVals = new Int8Array(4);
function groupInfer(P, S, C, tier, edges, kind, count, corners) {
  const n = edges.length, unk = [];
  let base = 0;
  for (let i = 0; i < n; i++) { const v = S.E[edges[i]]; if (v === 0) unk.push(i); else if (v === 1) base++; }
  if (!unk.length && !(tier >= 2 && corners)) return [];
  const u = unk.length;
  // colour relations among the unknown edges
  let rels = null;
  if (tier >= 3 && C && u >= 2) { rels = []; for (let a = 0; a < u; a++) for (let b = a + 1; b < u; b++) { const r = relEdges(P.G, C, edges[unk[a]], edges[unk[b]]); if (r >= 0) rels.push(a, b, r); } }
  let seen0 = 0, seen1 = 0, ok = 0;
  const cm = corners ? corners.length : 0, seenC = corners ? new Uint8Array(cm) : null;
  for (let m = 0; m < (1 << u); m++) {
    let lines = base; for (let j = 0; j < u; j++) if (m & (1 << j)) lines++;
    if (kind === 'c') { if (count >= 0 && lines !== count) continue; } else if (lines !== 0 && lines !== 2) continue;
    if (rels) { let bad = false; for (let q = 0; q < rels.length; q += 3) { const x = (m >> rels[q]) & 1, y = (m >> rels[q + 1]) & 1; if ((x ^ y) !== rels[q + 2]) { bad = true; break; } } if (bad) continue; }
    // the full values of this assignment
    for (let i = 0; i < n; i++) scratchVals[i] = S.E[edges[i]] === 1 ? 1 : 0;
    for (let j = 0; j < u; j++) if (m & (1 << j)) scratchVals[unk[j]] = 1;
    if (tier >= 2 && corners) {
      let bad = false;
      for (let q = 0; q < cm; q++) { const ci = corners[q], a = valOf(edges, scratchVals, P.G.cornA[ci]), b = valOf(edges, scratchVals, P.G.cornB[ci]); if (!(S.M[ci] & (1 << (a * 2 + b)))) { bad = true; break; } }
      if (bad) continue;
      for (let q = 0; q < cm; q++) { const ci = corners[q], a = valOf(edges, scratchVals, P.G.cornA[ci]), b = valOf(edges, scratchVals, P.G.cornB[ci]); seenC[q] |= 1 << (a * 2 + b); }
    }
    ok++; seen0 |= ~m & ((1 << u) - 1); seen1 |= m;
  }
  if (!ok) return null;
  const out = [];
  for (let j = 0; j < u; j++) {
    const b = 1 << j;
    if (!(seen0 & b)) out.push(['e', edges[unk[j]], 1]); else if (!(seen1 & b)) out.push(['e', edges[unk[j]], 2]);
  }
  if (tier >= 2 && corners) for (let q = 0; q < cm; q++) { const ci = corners[q], nm = S.M[ci] & seenC[q]; if (nm !== S.M[ci]) out.push(['m', ci, nm]); }
  if (tier >= 3 && C && u >= 2 && ok > 1) {
    // two unknown edges that sharing one node are always equal / opposite → the other two nodes' colours are related
    for (let a = 0; a < u; a++) for (let b = a + 1; b < u; b++) {
      const ea = edges[unk[a]], eb = edges[unk[b]];
      let eq = true, op = true;
      for (let m = 0; m < (1 << u) && (eq || op); m++) {
        // re-check validity (cheap: small groups)
        if (!validAssign(P, S, C, tier, edges, kind, count, corners, unk, m, base, rels)) continue;
        const x = (m >> a) & 1, y = (m >> b) & 1; if (x !== y) eq = false; else op = false;
      }
      if (!eq && !op) continue;
      if (relEdges(P.G, C, ea, eb) >= 0) continue;
      const na = [P.G.edgeC[ea * 2], P.G.edgeC[ea * 2 + 1]], nb = [P.G.edgeC[eb * 2], P.G.edgeC[eb * 2 + 1]];
      let sh = -1; for (const x of na) if (nb.includes(x)) sh = x;
      if (sh < 0) continue;
      const oa = na[0] === sh ? na[1] : na[0], ob = nb[0] === sh ? nb[1] : nb[0];
      out.push(['x', oa, ob, eq ? 0 : 1]);
    }
  }
  return out;
}
function validAssign(P, S, C, tier, edges, kind, count, corners, unk, m, base, rels) {
  const u = unk.length; let lines = base; for (let j = 0; j < u; j++) if (m & (1 << j)) lines++;
  if (kind === 'c') { if (count >= 0 && lines !== count) return false; } else if (lines !== 0 && lines !== 2) return false;
  if (rels) for (let q = 0; q < rels.length; q += 3) { const x = (m >> rels[q]) & 1, y = (m >> rels[q + 1]) & 1; if ((x ^ y) !== rels[q + 2]) return false; }
  if (tier >= 2 && corners) {
    const n = edges.length; for (let i = 0; i < n; i++) scratchVals[i] = S.E[edges[i]] === 1 ? 1 : 0;
    for (let j = 0; j < u; j++) if (m & (1 << j)) scratchVals[unk[j]] = 1;
    for (let q = 0; q < corners.length; q++) { const ci = corners[q], a = valOf(edges, scratchVals, P.G.cornA[ci]), b = valOf(edges, scratchVals, P.G.cornB[ci]); if (!(S.M[ci] & (1 << (a * 2 + b)))) return false; }
  }
  return true;
}
function valOf(edges, vals, e) { for (let i = 0; i < edges.length; i++) if (edges[i] === e) return vals[i]; return 0; }

// the groups of a puzzle (cells with a number or any active cell for corner masks; every point)
function groups(P) {
  if (P._groups) return P._groups;
  const G = P.G, out = [];
  for (let c = 0; c < G.nC; c++) { if (!G.act[c]) continue; const edges = [G.cellE[c * 4], G.cellE[c * 4 + 1], G.cellE[c * 4 + 2], G.cellE[c * 4 + 3]]; out.push({ kind: 'c', id: c, edges, count: P.clue[c], corners: [c * 4, c * 4 + 1, c * 4 + 2, c * 4 + 3] }); }
  for (let p = 0; p < G.nP; p++) { const L = G.ptList[p]; if (!L.length) continue; out.push({ kind: 'p', id: p, edges: L, count: -1, corners: G.ptCorn[p] }); }
  P._groups = out; return out;
}

// lines as chains: DSU over points, the number of lines, whether a closed loop exists
function chains(P, S) {
  const G = P.G, up = new Int32Array(G.nP), cnt = new Int32Array(G.nP); for (let i = 0; i < G.nP; i++) up[i] = i;
  const find = a => { while (up[a] !== a) { up[a] = up[up[a]]; a = up[a]; } return a; };
  let lines = 0, cycle = -1;
  for (let e = 0; e < G.nE; e++) { if (S.E[e] !== 1) continue; lines++; const a = find(G.edgeP[e * 2]), b = find(G.edgeP[e * 2 + 1]); if (a === b) { cycle = a; cnt[a]++; } else { up[a] = b; cnt[b] += cnt[a] + 1; } }
  return { find, cnt, lines, cycle };
}
function cluesMet(P, S, extra) {
  const G = P.G;
  for (let c = 0; c < G.nC; c++) { const k = P.clue[c]; if (k < 0) continue; let n = 0; for (let j = 0; j < 4; j++) { const e = G.cellE[c * 4 + j]; if (S.E[e] === 1 || e === extra) n++; } if (n !== k) return false; }
  return true;
}

// one deduction step at a tier. Applies it to S and returns { tier, tech, at, sets: [[e, v] …] }, false when nothing was found,
// or 'x' on a contradiction. Techniques: 'cell' 'point' 'done' (tier 1); 'loop' 'corner' (2); 'colour' (3); 'trial' (4).
function stepTier(P, S, tier, pick) {
  const G = P.G;
  if (tier === 1 || tier === 2) {
    // a closed loop: if it is the whole answer, the rest is ×; otherwise a contradiction
    const ch = chains(P, S);
    if (ch.cycle >= 0) {
      if (ch.cnt[ch.cycle] !== ch.lines || !cluesMet(P, S, -1)) return 'x';
      const sets = []; for (let e = 0; e < G.nE; e++) if (S.E[e] === 0) { S.E[e] = 2; sets.push([e, 2]); }
      return sets.length ? { tier: 1, tech: 'done', at: null, sets } : false;
    }
    if (tier === 2) {
      // no small loop
      for (let e = 0; e < G.nE; e++) {
        if (S.E[e] !== 0) continue;
        const a = ch.find(G.edgeP[e * 2]), b = ch.find(G.edgeP[e * 2 + 1]);
        if (a !== b) continue;
        if (ch.cnt[a] === ch.lines && cluesMet(P, S, e)) continue;   // closing here would finish the puzzle
        S.E[e] = 2; return { tier: 2, tech: 'loop', at: ['e', e], sets: [[e, 2]] };
      }
    }
  }
  if (tier <= 3) {
    const C = tier >= 3 ? colours(P, S) : null;
    if (tier >= 3 && !C) return 'x';
    if (tier >= 3) {
      // an unknown edge whose two cells are already known to be the same / different colour
      for (let e = 0; e < G.nE; e++) {
        if (S.E[e] !== 0) continue;
        const a = G.edgeC[e * 2], b = G.edgeC[e * 2 + 1];
        if (C.find(a) === C.find(b)) { const v = (C.par(a) ^ C.par(b)) ? 1 : 2; S.E[e] = v; return { tier: 3, tech: 'colour', at: ['e', e], sets: [[e, v]] }; }
      }
    }
    const GR = groups(P), NG = GR.length, c0 = (S.cur || 0) % NG;
    for (let gi = 0; gi < NG; gi++) {
      const g = GR[(c0 + gi) % NG];
      if (g.kind === 'c' && g.count < 0 && tier < 2) continue;
      const res = groupInfer(P, S, C, tier, g.edges, g.kind, g.count, tier >= 2 ? g.corners : null);
      if (res === null) return 'x';
      if (!res.length) continue;
      const sets = []; let mk = false, xr = false;
      for (const r of res) {
        if (r[0] === 'e') { S.E[r[1]] = r[2]; sets.push([r[1], r[2]]); }
        else if (r[0] === 'm') { if (!r[2]) return 'x'; S.M[r[1]] = r[2]; mk = true; }
        else if (r[0] === 'x') { S.X.push([r[1], r[2], r[3]]); xr = true; }
      }
      if (!sets.length && !mk && !xr) continue;
      if (tier > 1) S.cur = (c0 + gi) % NG;
      const tech = tier === 1 ? (g.kind === 'c' ? 'cell' : 'point') : tier === 2 ? 'corner' : 'colour';
      return { tier, tech, at: [g.kind, g.id], sets, quiet: !sets.length };
    }
    return false;
  }
  // tier 4: suppose an edge
  const order = pick || trialOrder(P, S);
  for (const e of order) {
    if (S.E[e] !== 0) continue;
    for (const v of [1, 2]) {
      const T = cloneState(S); T.E[e] = v;
      const r = run(P, T, 3);
      if (r === 'x') { const w = v === 1 ? 2 : 1; S.E[e] = w; return { tier: 4, tech: 'trial', at: ['e', e], sets: [[e, w]], tried: v }; }
    }
  }
  return false;
}
// edges worth supposing first: next to a line end, then next to a number
function trialOrder(P, S) {
  const G = P.G, deg = new Uint8Array(G.nP), sc = [];
  for (let e = 0; e < G.nE; e++) if (S.E[e] === 1) { deg[G.edgeP[e * 2]]++; deg[G.edgeP[e * 2 + 1]]++; }
  for (let e = 0; e < G.nE; e++) {
    if (S.E[e] !== 0) continue;
    let s = 0; if (deg[G.edgeP[e * 2]] === 1 || deg[G.edgeP[e * 2 + 1]] === 1) s += 4;
    const a = G.edgeC[e * 2], b = G.edgeC[e * 2 + 1]; if (a < G.nC && P.clue[a] >= 0) s += 1 + P.clue[a] % 3; if (b < G.nC && P.clue[b] >= 0) s += 1 + P.clue[b] % 3;
    sc.push([s, e]);
  }
  sc.sort((x, y) => y[0] - x[0] || x[1] - y[1]);
  return sc.map(x => x[1]);
}
// tier 1 to a fixed point with a work queue (the fast path when no trace is needed): counts each productive group as a step
function prop1(P, S, stats, seed) {
  const G = P.G, GR = groups(P);
  if (!P._gOfE) { const m = []; for (let e = 0; e < G.nE; e++) m.push([]); GR.forEach((g, i) => g.edges.forEach(e => m[e].push(i))); P._gOfE = m; }
  const inQ = new Uint8Array(GR.length), q = [];
  if (seed) { for (const e of seed) for (const j of P._gOfE[e]) if (!inQ[j]) { inQ[j] = 1; q.push(j); } }
  else for (let i = 0; i < GR.length; i++) { inQ[i] = 1; q.push(i); }
  let any = false;
  while (q.length) {
    const i = q.pop(); inQ[i] = 0; const g = GR[i];
    if (g.kind === 'c' && g.count < 0) continue;
    const res = groupInfer(P, S, null, 1, g.edges, g.kind, g.count, null);
    if (res === null) return 'x';
    if (!res.length) continue;
    any = true;
    if (stats) { stats.n[1]++; stats.e[1] += res.length; if (stats.max < 1) stats.max = 1; stats.steps++; stats.waves.push(1); }
    for (const r of res) { S.E[r[1]] = r[2]; for (const j of P._gOfE[r[1]]) if (!inQ[j]) { inQ[j] = 1; q.push(j); } }
  }
  return any;
}
// run tiers 1…maxTier to a fixed point. Returns 'x' (contradiction), 'solved' or 'stuck'. stats (optional) counts the steps.
function run(P, S, maxTier, stats, trace) {
  let seed = null;
  for (let guard = 0; guard < 100000; guard++) {
    let r = false;
    if (!trace && (seed === null || seed.length)) { const q = prop1(P, S, stats, seed); if (q === 'x') { S.contra = true; return 'x'; } }
    seed = [];
    for (let t = 1; t <= maxTier; t++) {
      r = stepTier(P, S, t);
      if (r === 'x') { S.contra = true; return 'x'; }
      if (r) { if (stats && !r.quiet) { stats.n[r.tier] = (stats.n[r.tier] || 0) + 1; stats.e[r.tier] = (stats.e[r.tier] || 0) + r.sets.length; if (r.tier > stats.max) stats.max = r.tier; stats.steps++; stats.waves.push(r.tier); } if (trace) trace.push(r); break; }
    }
    if (!r) break;
    if (r.sets) for (const x of r.sets) seed.push(x[0]);
    if (r.sets && r.sets.length) { let any = false; for (let e = 0; e < P.G.nE; e++) if (S.E[e] === 0) { any = true; break; } if (!any) break; }
  }
  let unk = 0; for (let e = 0; e < P.G.nE; e++) if (S.E[e] === 0) unk++;
  if (unk) return 'stuck';
  return isSolution(P, S.E) ? 'solved' : 'x';
}
function isSolution(P, E) {
  const G = P.G; const S = { E };
  for (let p = 0; p < G.nP; p++) { let d = 0; for (const e of G.ptList[p]) if (E[e] === 1) d++; if (d !== 0 && d !== 2) return false; }
  const ch = chains(P, S); if (ch.cycle < 0 || ch.cnt[ch.cycle] !== ch.lines) return false;
  // one loop: every line in the cycle's component
  for (let e = 0; e < G.nE; e++) if (E[e] === 1 && ch.find(G.edgeP[e * 2]) !== ch.cycle) return false;
  return cluesMet(P, S, -1);
}
// solve with tiers up to maxTier; returns { status, E, grade (highest tier used), stats }
function solve(P, maxTier = 4, opt = {}) {
  const S = newState(P), stats = { n: [0, 0, 0, 0, 0], e: [0, 0, 0, 0, 0], max: 0, steps: 0, waves: [] };
  const status = run(P, S, maxTier, stats, opt.trace || null);
  return { status, E: S.E, grade: stats.max, stats, S };
}
// the lowest tier that solves the puzzle (0 if none up to maxTier)
function grade(P, maxTier = 4) {
  for (let t = 1; t <= maxTier; t++) { const r = solve(P, t); if (r.status === 'solved') return { tier: t, r }; if (r.status === 'x') return { tier: -1, r }; }
  return { tier: 0, r: null };
}

// ------------------------------------------------------------------ independent search: how many solutions (up to limit)?
function count(P, limit = 2, tier = 2) {
  let found = 0, sol = null;
  const rec = S => {
    if (found >= limit) return;
    const r = run(P, S, tier);
    if (r === 'x') return;
    if (r === 'solved') { found++; if (!sol) sol = S.E.slice(); return; }
    const e = trialOrder(P, S)[0];
    for (const v of [1, 2]) { const T = cloneState(S); T.E[e] = v; rec(T); if (found >= limit) return; }
  };
  rec(newState(P));
  return { n: found, sol };
}

// ------------------------------------------------------------------ player-side helpers
// the player's marks: E (0 empty, 1 line, 2 ×). Is it the answer? (lines only; × marks do not matter)
function isDone(P, E) {
  const F = new Uint8Array(E.length); for (let i = 0; i < E.length; i++) F[i] = E[i] === 1 ? 1 : 0;
  return isSolution(P, F);
}
// numbers whose count is broken (too many lines, or no room left) — shown in red
function badClues(P, E) {
  const G = P.G, out = [];
  for (let c = 0; c < G.nC; c++) { const k = P.clue[c]; if (k < 0) continue; let n = 0, x = 0; for (let j = 0; j < 4; j++) { const v = E[G.cellE[c * 4 + j]]; if (v === 1) n++; else if (v === 2) x++; } if (n > k || 4 - x < k) out.push(c); }
  return out;
}
// numbers that are exactly satisfied (lines = number) — shown calm
function metClues(P, E) {
  // a 0 counts as done only once its four sides are crossed (else every 0 would look finished from the start)
  const G = P.G, out = [];
  for (let c = 0; c < G.nC; c++) { const k = P.clue[c]; if (k < 0) continue; let n = 0, x = 0; for (let j = 0; j < 4; j++) { const v = E[G.cellE[c * 4 + j]]; if (v === 1) n++; else if (v === 2) x++; } if (n === k && (k > 0 || x === 4)) out.push(c); }
  return out;
}
// points with three or more lines (a branch) — shown in red
function badPoints(P, E) {
  const G = P.G, out = [];
  for (let p = 0; p < G.nP; p++) { let d = 0; for (const e of G.ptList[p]) if (E[e] === 1) d++; if (d > 2) out.push(p); }
  return out;
}
// a small closed loop that is not the answer
function strayLoop(P, E) {
  const F = new Uint8Array(E.length); for (let i = 0; i < E.length; i++) F[i] = E[i] === 1 ? 1 : 0;
  const ch = chains(P, { E: F }); if (ch.cycle < 0) return null;
  if (ch.cnt[ch.cycle] === ch.lines && isSolution(P, F)) return null;
  const out = []; for (let e = 0; e < E.length; e++) if (F[e] && ch.find(P.G.edgeP[e * 2]) === ch.cycle) out.push(e); return out;
}
// the solution of a puzzle (from the json, or solved now)
function solution(P) {
  if (P._sol) return P._sol;
  if (P.sol) P._sol = solDecode(P.sol, P.G.nE);
  else { const r = solve(P, 4); P._sol = r.status === 'solved' ? Uint8Array.from(r.E, v => v === 1 ? 1 : 0) : count(P, 1).sol.map(v => v === 1 ? 1 : 0); }
  return P._sol;
}
// ------------------------------------------------------------------ entrances (2026-12-07 ユーザー「ヒントの要になる0が全く無いか、0に隣接して3がある、
// みたいなヒントの連鎖が無いので最初からハードルが高い」; claude/slither-puzzle-quality.md「入口」)
// An entrance: a number (or a pair of numbers side by side / diagonal) whose own shape decides a line or a × on an empty board —
// a 0, a 1 / 2 / 3 in a corner, a number on the edge that its neighbours pin, two 3s together. hookInfo measures how a puzzle starts:
//   sites   the entrances ([kind, cells]); kinds: '0', 'corner1..3', 'edge1..3', '33adj', '33diag', and other pairs
//   flow    the share of the board decided by the entrances and then counting only (a number's sides, a point's 0 or 2 lines)
//   spread  the share of the board's 3×3 blocks that hold an entrance
//   zeros   0s · z3: 0s beside a 3 · zz: 0s beside another 0
//   n2      tier-2 steps (corner pairs, no small loop) per 10 cells, in the full solve · hi: tier-3 / 4 steps · beforeHi: the share
//           decided before the first tier-3 / 4 step
//   k       grade 2 split: 'a' (patterns: the entrances and counting carry half the board, n2 ≤ 1.4) or 'b' (corner reasoning)
function localFix(P, cells) {
  const w = P.w, h = P.h; let c = '';
  for (let i = 0; i < w * h; i++) c += P.c[i] === '#' ? '#' : cells.includes(i) ? P.c[i] : '.';
  const Q = parse({ w, h, c }), S = newState(Q); run(Q, S, 2);
  const out = []; for (let e = 0; e < Q.G.nE; e++) if (Q.G.exist[e] && S.E[e] !== 0) out.push(e);
  return out;
}
function hookInfo(P, solE, st) {
  const G = P.G, w = P.w, h = P.h, clues = [], sol = solE || solution(P);
  for (let i = 0; i < w * h; i++) if (P.clue[i] >= 0) clues.push(i);
  const X = i => i % w, Y = i => (i / w) | 0, border = i => (X(i) === 0 || X(i) === w - 1 ? 1 : 0) + (Y(i) === 0 || Y(i) === h - 1 ? 1 : 0);
  const sites = [], hook = new Set(), single = new Map();
  for (const a of clues) { const f = localFix(P, [a]); single.set(a, f.length); if (f.length) { const v = P.clue[a]; sites.push([v === 0 ? '0' : (border(a) === 2 ? 'corner' : 'edge') + v, [a]]); f.forEach(e => hook.add(e)); } }
  for (let i = 0; i < clues.length; i++) for (let j = i + 1; j < clues.length; j++) {
    const a = clues[i], b = clues[j]; if (Math.abs(X(a) - X(b)) > 1 || Math.abs(Y(a) - Y(b)) > 1) continue;
    if (single.get(a) || single.get(b)) continue;
    const diag = X(a) !== X(b) && Y(a) !== Y(b), CE = (c, k) => G.cellE[c * 4 + k];
    if (P.clue[a] === 3 && P.clue[b] === 3) {   // the textbook pairs (tier 2 reaches them only later, through its corner masks)
      const f = Y(a) === Y(b) ? [CE(a, 3), CE(a, 1), CE(b, 1)] : X(a) === X(b) ? [CE(a, 0), CE(a, 2), CE(b, 2)] : X(b) > X(a) ? [CE(a, 0), CE(a, 3), CE(b, 2), CE(b, 1)] : [CE(a, 0), CE(a, 1), CE(b, 2), CE(b, 3)];
      sites.push([diag ? '33diag' : '33adj', [a, b]]); f.forEach(e => hook.add(e)); continue;
    }
    const f = localFix(P, [a, b]); if (!f.length) continue;
    sites.push([[P.clue[a], P.clue[b]].sort().join('') + (diag ? 'diag' : 'adj'), [a, b]]); f.forEach(e => hook.add(e));
  }
  const S = newState(P); for (const e of hook) S.E[e] = sol[e] ? 1 : 2;
  run(P, S, 1);
  let nE = 0, dec = 0; for (let e = 0; e < G.nE; e++) if (G.exist[e]) { nE++; if (S.E[e]) dec++; }
  const hc = new Set(); sites.forEach(x => x[1].forEach(c => hc.add(c)));
  let regs = 0, withH = 0; for (let by = 0; by < h; by += 3) for (let bx = 0; bx < w; bx += 3) { let any = false, act = false; for (let y = by; y < Math.min(h, by + 3); y++) for (let x = bx; x < Math.min(w, bx + 3); x++) { if (G.act[y * w + x]) act = true; if (hc.has(y * w + x)) any = true; } if (act) { regs++; if (any) withH++; } }
  let zeros = 0, z3 = 0, zz = 0;
  for (const c of clues) { if (P.clue[c] !== 0) continue; zeros++; const nb = [[X(c) - 1, Y(c)], [X(c) + 1, Y(c)], [X(c), Y(c) - 1], [X(c), Y(c) + 1]].filter(([x, y]) => x >= 0 && y >= 0 && x < w && y < h).map(([x, y]) => P.clue[y * w + x]); if (nb.includes(3)) z3++; if (nb.includes(0)) zz++; }
  if (!st) st = solve(P, 4).stats;
  const tr = [], T = newState(P); run(P, T, 4, null, tr); let before = 0, hiSeen = false; for (const r of tr) { if (r.tier >= 3) { hiSeen = true; break; } before += r.sets.length; }
  const cells = G.act.reduce((a, x) => a + x, 0), n2 = (st.n[2] || 0) / cells * 10, flow = dec / nE;
  return { sites, nSites: sites.length, flow, spread: regs ? withH / regs : 0, zeros, z3, zz, n2, hi: (st.n[3] || 0) + (st.n[4] || 0), beforeHi: hiSeen ? before / nE : 1, k: flow >= .5 && n2 <= 1.4 ? 'a' : 'b' };
}
// a hint: first a wrong mark (a line that is not in the answer, a × on a line of the answer); otherwise the next deduction
// from the marks the player already has, at the lowest tier — with the technique and where to look.
function hint(P, E) {
  const sol = solution(P), G = P.G;
  const wrong = []; for (let e = 0; e < G.nE; e++) { if (!G.exist[e]) continue; if (E[e] === 1 && !sol[e]) wrong.push(e); else if (E[e] === 2 && sol[e]) wrong.push(e); }
  if (wrong.length) return { type: 'wrong', edges: wrong };
  const S = newState(P); for (let e = 0; e < G.nE; e++) if (G.exist[e] && E[e]) S.E[e] = E[e];
  // corner masks and colour relations the player cannot see are re-derived silently (quiet steps) until an edge is found
  for (let guard = 0; guard < 4000; guard++) {
    let r = false;
    for (let t = 1; t <= 4; t++) { r = stepTier(P, S, t); if (r === 'x') r = false; if (r) break; }
    if (!r) break;
    if (r.sets && r.sets.length) {
      const sets = r.sets.filter(([e, v]) => E[e] !== v);
      if (sets.length) return { type: 'step', tier: r.tier, tech: r.tech, at: r.at, sets };
    }
  }
  // no deduction (should not happen with a shipped puzzle): show one edge of the answer
  for (let e = 0; e < G.nE; e++) if (G.exist[e] && !E[e]) return { type: 'step', tier: 0, tech: 'answer', at: ['e', e], sets: [[e, sol[e] ? 1 : 2]] };
  return null;
}

// ------------------------------------------------------------------ generator
// a random loop: a region of cells grown from one cell, kept simply connected (its outside connected to the border) and
// without two cells touching only at a corner (that would make the loop touch itself). Its boundary is the loop.
function genRegion(w, h, mask, R, frac, wig) {
  const G = geom(w, h, mask), n = w * h, act = G.act;
  const actCells = []; for (let i = 0; i < n; i++) if (act[i]) actCells.push(i);
  const target = Math.max(2, Math.round(actCells.length * frac));
  const inR = new Uint8Array(n);
  const start = actCells[R.int(actCells.length)]; inR[start] = 1; let size = 1;
  const nb = c => { const x = c % w, y = (c / w) | 0, o = []; if (x > 0) o.push(c - 1); if (x < w - 1) o.push(c + 1); if (y > 0) o.push(c - w); if (y < h - 1) o.push(c + w); return o; };
  const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : inR[y * w + x];
  const pinch = c => {   // would adding c make two region cells touch only at a corner (or two outside cells)?
    inR[c] = 1; const x = c % w, y = (c / w) | 0; let bad = false;
    for (const [px, py] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]) {
      const a = at(px - 1, py - 1), b = at(px, py - 1), d = at(px - 1, py), e = at(px, py);
      if ((a && e && !b && !d) || (b && d && !a && !e)) { bad = true; break; }
    }
    inR[c] = 0; return bad;
  };
  const outsideOk = c => {   // every non-region cell still reaches the border through non-region cells
    inR[c] = 1;
    const seen = new Uint8Array(n), q = [];
    for (let x = 0; x < w; x++) for (const y of [0, h - 1]) { const i = y * w + x; if (!inR[i] && !seen[i]) { seen[i] = 1; q.push(i); } }
    for (let y = 0; y < h; y++) for (const x of [0, w - 1]) { const i = y * w + x; if (!inR[i] && !seen[i]) { seen[i] = 1; q.push(i); } }
    while (q.length) { const c2 = q.pop(); for (const d of nb(c2)) if (!inR[d] && !seen[d]) { seen[d] = 1; q.push(d); } }
    let ok = true; for (let i = 0; i < n; i++) if (!inR[i] && !seen[i]) { ok = false; break; }
    inR[c] = 0; return ok;
  };
  let fails = 0;
  while (size < target && fails < 400) {
    const cand = [];
    for (let c = 0; c < n; c++) {
      if (inR[c] || !act[c]) continue;
      let k = 0; for (const d of nb(c)) if (inR[d]) k++;
      if (!k) continue;
      const wt = k === 1 ? wig : k === 2 ? 1 : .25;
      cand.push([c, wt]);
    }
    if (!cand.length) break;
    let tot = 0; for (const x of cand) tot += x[1];
    let r = R() * tot, pick = cand[0][0]; for (const x of cand) { r -= x[1]; if (r <= 0) { pick = x[0]; break; } }
    if (pinch(pick) || !outsideOk(pick)) { fails++; continue; }
    inR[pick] = 1; size++;
  }
  return inR;
}
// (2026-12-07) 0 beside a 3 — the classic first move — needs a one-cell spur sticking out of a thick part of the region (the spur is
// the 3, the cell it grows from the 0) or a one-cell bay opening onto open ground. addTips adds up to n of them to a region:
// it never makes two cells touch only at a corner, keeps the region in one piece and its outside connected to the border.
function addTips(w, h, mask, inR, R, n) {
  const G = geom(w, h, mask), act = G.act, N = w * h;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : inR[y * w + x];
  const nb = c => { const x = c % w, y = (c / w) | 0, o = []; if (x > 0) o.push(c - 1); if (x < w - 1) o.push(c + 1); if (y > 0) o.push(c - w); if (y < h - 1) o.push(c + w); return o; };
  const inside = c => c >= 0 && c < N && act[c] && inR[c];
  const pinchAt = c => { const x = c % w, y = (c / w) | 0; for (const [px, py] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]) { const a = at(px - 1, py - 1), b = at(px, py - 1), d = at(px - 1, py), e = at(px, py); if ((a && e && !b && !d) || (b && d && !a && !e)) return true; } return false; };
  const connected = () => {   // the region in one piece, the outside reaching the border
    let s0 = -1, cnt = 0; for (let i = 0; i < N; i++) if (inR[i]) { cnt++; if (s0 < 0) s0 = i; }
    const seen = new Uint8Array(N), q = [s0]; seen[s0] = 1; let k = 0;
    while (q.length) { const c = q.pop(); k++; for (const d of nb(c)) if (inR[d] && !seen[d]) { seen[d] = 1; q.push(d); } }
    if (k !== cnt) return false;
    const so = new Uint8Array(N), qo = [];
    for (let i = 0; i < N; i++) { const x = i % w, y = (i / w) | 0; if (!inR[i] && (x === 0 || y === 0 || x === w - 1 || y === h - 1)) { so[i] = 1; qo.push(i); } }
    while (qo.length) { const c = qo.pop(); for (const d of nb(c)) if (!inR[d] && !so[d]) { so[d] = 1; qo.push(d); } }
    for (let i = 0; i < N; i++) if (!inR[i] && !so[i]) return false;
    return true;
  };
  const cand = [];
  for (let c = 0; c < N; c++) {
    if (!act[c]) continue;
    const ns = nb(c), inN = ns.filter(inside), outN = ns.filter(d => !inside(d));
    // a spur: c outside, one inside neighbour p whose other neighbours are all inside (p becomes a 0, c a 3)
    if (!inR[c] && inN.length === 1 && outN.length === ns.length - 1) { const p = inN[0], pn = nb(p).filter(d => d !== c); if (pn.length === 3 && pn.every(inside)) cand.push([c, 1]); }
    // a bay: c inside, one outside neighbour q whose other neighbours are all outside and on the board (q becomes a 0, c a 3)
    if (inR[c] && outN.length === 1 && inN.length === ns.length - 1 && ns.length === 4) { const q = outN[0], qn = nb(q).filter(d => d !== c); if (qn.length === 3 && qn.every(d => !inside(d))) cand.push([c, 0]); }
  }
  R.shuffle(cand); let made = 0;
  for (const [c, v] of cand) {
    if (made >= n) break;
    if (inR[c] === v) continue;
    inR[c] = v;
    if (pinchAt(c) || !connected()) { inR[c] = v ? 0 : 1; continue; }
    made++;
  }
  return made;
}
function loopOf(w, h, mask, inR) {
  const G = geom(w, h, mask), E = new Uint8Array(G.nE);
  for (let e = 0; e < G.nE; e++) { const a = G.edgeC[e * 2], b = G.edgeC[e * 2 + 1]; const ia = a < G.nC ? inR[a] : 0, ib = b < G.nC ? inR[b] : 0; E[e] = ia !== ib ? 1 : 0; }
  return E;
}
function fullClues(w, h, mask, E) {
  const G = geom(w, h, mask); let s = '';
  for (let c = 0; c < G.nC; c++) { if (!G.act[c]) { s += '#'; continue; } let k = 0; for (let j = 0; j < 4; j++) if (E[G.cellE[c * 4 + j]]) k++; s += String(k); }
  return s;
}
// remove numbers while the puzzle stays solvable within maxTier. sym: 0 none, 2 point symmetry (180°), 4 (90° on squares),
// 1 left-right mirror. keep4: numbers equal to 4 are never kept (a 4 is a whole cell loop — not used).
function reduce(w, h, full, R, maxTier, sym, opt = {}) {
  const n = w * h, arr = full.split('');
  const orbit = i => { const x = i % w, y = (i / w) | 0, o = new Set([i]); if (sym === 2 || sym === 4) o.add((h - 1 - y) * w + (w - 1 - x)); if (sym === 4 && w === h) { o.add(x * w + (w - 1 - y)); o.add((w - 1 - x) * w + y); } if (sym === 1) o.add(y * w + (w - 1 - x)); return [...o]; };
  const done = new Uint8Array(n), orbs = [];
  for (let i = 0; i < n; i++) { if (done[i]) continue; const o = orbit(i); o.forEach(j => { done[j] = 1; }); orbs.push(o); }
  R.shuffle(orbs);
  // the 4s and (optionally) some numbers go first
  orbs.sort((a, b) => (arr[b[0]] === '4' ? 1 : 0) - (arr[a[0]] === '4' ? 1 : 0));
  // cheaper tiers first: a board the lower tiers already finish is finished by the higher ones too
  const ok = s => { const P = parse({ w, h, c: s }); for (let t = Math.min(2, maxTier); t <= maxTier; t++) { const r = solve(P, t); if (r.status === 'solved') return true; if (r.status === 'x') return false; } return false; };
  if (!ok(arr.join(''))) return null;
  for (const o of orbs) {
    if (o.every(i => arr[i] === '.' || arr[i] === '#')) continue;
    const old = o.map(i => arr[i]);
    o.forEach(i => { if (arr[i] !== '#') arr[i] = '.'; });
    if (!ok(arr.join(''))) { o.forEach((i, k) => { arr[i] = old[k]; }); if (old.some(x => x === '4')) return null; }
  }
  return arr.join('');
}
// make one puzzle: { w, h, c, s (solution), g (grade), st (stats) } or null
function generate(w, h, R, o = {}) {
  const mask = o.mask || '';
  const inR = genRegion(w, h, mask, R, o.frac || (.42 + R() * .2), o.wig || 3);
  const E = loopOf(w, h, mask, inR);
  const full = fullClues(w, h, mask, E);
  const c = reduce(w, h, full, R, o.tier || 2, o.sym != null ? o.sym : 2, o);
  if (!c) return null;
  const P = parse({ w, h, c });
  const gr = grade(P, o.tier || 2);
  if (gr.tier <= 0) return null;
  return { w, h, c, s: solEncode(Uint8Array.from(E)), g: gr.tier, st: gr.r.stats };
}

// ------------------------------------------------------------------ difficulty and fun
// D: from the work a person does (steps by tier, weighted), the board size and how few numbers there are.
// fun (0–100): share of the work above tier 1, the mix of techniques, few numbers, numbers spread out, few 0s.
function metrics(P, st) {
  if (!st) { const g = grade(P, 4); st = g.r ? g.r.stats : null; if (!st) return null; }
  const G = P.G, cells = G.act.reduce((a, x) => a + x, 0);
  let clues = 0, zeros = 0; for (let c = 0; c < G.nC; c++) if (P.clue[c] >= 0) { clues++; if (P.clue[c] === 0) zeros++; }
  const e1 = st.e[1] || 0, e2 = st.e[2] || 0, e3 = st.e[3] || 0, e4 = st.e[4] || 0, n2 = st.n[2] || 0, n3 = st.n[3] || 0, n4 = st.n[4] || 0;
  const tot = Math.max(1, e1 + e2 + e3 + e4);
  const D = Math.sqrt(cells) * .55 + n2 * .05 + n3 * .22 + n4 * .9 + (st.max - 1) * 1.1 + (1 - clues / cells) * 2;
  const hi = (e2 + e3 + e4) / tot;
  const mixT = [n2 > 0, n3 > 0, n4 > 0].filter(Boolean).length;
  // numbers spread: the share of 3×3 blocks with a number
  let blocks = 0, withN = 0; for (let by = 0; by < P.h; by += 3) for (let bx = 0; bx < P.w; bx += 3) { blocks++; let f = false; for (let y = by; y < Math.min(P.h, by + 3); y++) for (let x = bx; x < Math.min(P.w, bx + 3); x++) if (P.clue[y * P.w + x] >= 0) f = true; if (f) withN++; }
  const spread = withN / Math.max(1, blocks);
  const sparse = 1 - clues / cells;
  const fun = Math.round(100 * (.32 * Math.min(1, hi / .45) + .18 * (mixT / 3) + .22 * Math.min(1, sparse / .62) + .16 * spread + .12 * Math.min(1, (zeros + 1) / Math.max(2, cells / 12))));   // (2026-12-07: 0s are entrances — no longer marked down)
  return { D: +D.toFixed(2), fun, clues, cells, zeros, tier: st.max, n: st.n.slice(), e: st.e.slice(), steps: st.steps };
}

// ------------------------------------------------------------------ the daily puzzles: picked from daily.json by the date
// (pre-made pools so every device shows the same three puzzles; DAILY_V names the pool order)
const DAILY_V = 1;
function dailyIndex(date, tier, poolLen) {
  // days since 2026-01-01, spread over the pool by a fixed permutation (each puzzle once per cycle)
  const [y, m, d] = date.split('-').map(Number);
  const days = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2026, 0, 1)) / 864e5);
  const k = ((days % poolLen) + poolLen) % poolLen;
  const step = [7, 11, 13, 17, 19, 23, 29, 31].find(s => poolLen % s) || 1;
  return (k * step + hash('slither:' + DAILY_V + ':' + tier) % poolLen) % poolLen;
}

// (2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合はデイリーのふつう〜難しいに取り入れて欲しい（入って無い普通のステージ
// だけの日があってもよい）」) 変わり種の日: shared/dailyvar.js picks the days and the rule (ふつう 3 days a week, むずかしい 4, two days a week
// ordinary for both); the puzzles come from daily-var.json (tools/gen-daily-var.js: the variant sets' rules, the tier's difficulty).
// A rule added later: a new entry from a future date (the days before keep theirs) and its pools.
const DVAR_PLAN = [{ from: '2026-12-12', m: ['shape', 'few'], h: ['shape', 'few'] }];

const API = { DVAR_PLAN, rng, hash, geom, parse, pack, solEncode, solDecode, newState, cloneState, solve, grade, run, stepTier, count, isSolution, isDone, badClues, metClues, badPoints, strayLoop, solution, hint,
  genRegion, loopOf, fullClues, reduce, generate, metrics, dailyIndex, DAILY_V, colours, chains, hookInfo, localFix, addTips };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
root.SlitherEngine = API;
})(typeof window !== 'undefined' ? window : globalThis);
