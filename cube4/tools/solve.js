// 立体四目並べ — the first player's win on the 4×4×4 cube (Patashnik 1980; Allis & Schoo 1992 with threat-space search and
// proof-number search), found again here: proof-number search over the positions up to the cube's 192 symmetries, every new
// position first tried with the threat-space search (VCF). The proof's moves for the first player become the opening book
// (cube4/book.json: { canonical key → the cell to play on the canonical board }); positions the VCF solves are left out (the AI's
// own threat search finds them, with the same depth and budget).
//   node cube4/tools/solve.js [seconds] [out]          (state is saved to /tmp/cube4-pn.json between runs)
'use strict';
const fs = require('fs');
const E = require('../engine.js');
const SEC = +process.argv[2] || 600, OUT = process.argv[3] || __dirname + '/../book.json';
const VD = 40, VB = 4000;   // the VCF depth / budget at each new position (the runtime uses the same: engine.js think rootVcf)
const G = E.geo(4), N = 64, S = G.syms;
const INF = 1e9;
// a node per canonical position: { k (key), b (Int8Array canonical board), or (attacker = player 1 to move), pn, dn, kids: [[cell, key]], par: Set }
const T = new Map();
let created = 0, expanded = 0;
function canonB(b) {
  let best = null;
  const img = new Int8Array(N);
  for (let s = 0; s < S.length; s++) {
    const P = S[s]; for (let c = 0; c < N; c++) img[P[c]] = b[c];
    if (!best) { best = Int8Array.from(img); continue; }
    for (let c = 0; c < N; c++) { if (img[c] !== best[c]) { if (img[c] < best[c]) best.set(img); break; } }
  }
  return best;
}
const keyOf = b => { let s = ''; for (let c = 0; c < N; c += 2) s += String.fromCharCode(48 + b[c] * 3 + b[c + 1]); return s; };
function posOf(b) { const p = new E.Pos(1); const m1 = [], m2 = []; for (let c = 0; c < N; c++) if (b[c] === 1) m1.push(c); else if (b[c] === 2) m2.push(c); for (let i = 0; i < m1.length; i++) { p.play(m1[i]); if (i < m2.length) p.play(m2[i]); } return p; }
function evalNode(nd) {
  const p = posOf(nd.b);
  if (p.win === 1) { nd.pn = 0; nd.dn = INF; return; }
  if (p.win === 2 || p.full()) { nd.pn = INF; nd.dn = 0; return; }
  const me = p.side();
  if (me === 1) {
    if (E.vcf(p, 1, VD, VB)) { nd.pn = 0; nd.dn = INF; nd.vcf = 1; return; }
    // the defender has two threats open: lost
    if (p.threats(2, true).length >= 2 && !p.threats(1, true).length) { nd.pn = INF; nd.dn = 0; return; }
  } else {
    if (p.threats(1, true).length >= 2 && !p.threats(2, true).length) { nd.pn = 0; nd.dn = INF; return; }
    if (!p.threats(1, true).length && E.vcf(p, 2, 24, 1500)) { nd.pn = INF; nd.dn = 0; return; }
  }
  const mv = moveList(p);
  nd.n0 = mv.length;
  if (me === 1) { nd.pn = 1; nd.dn = mv.length; } else { nd.pn = mv.length; nd.dn = 1; }
}
function moveList(p) {
  const me = p.side(), op = 3 - me;
  const w = p.threats(me, true); if (w.length) return [w[0]];
  const t = p.threats(op, true); if (t.length) return [t[0]];
  // distinct moves up to the symmetries that keep the position (the children dedupe by key anyway)
  return p.moves();
}
function getNode(b) {
  const k = keyOf(b); let nd = T.get(k); if (nd) return nd;
  nd = { k, b, or: (b.reduce((a, v) => a + (v ? 1 : 0), 0) % 2) === 0, pn: 1, dn: 1, kids: null, par: [] };
  T.set(k, nd); created++; evalNode(nd); return nd;
}
let pruned = 0;
function expand(nd) {
  const p = posOf(nd.b), me = p.side(), kids = [], seen = new Set();
  let list = moveList(p), S = null, zone = null;
  // the defender (an AND node) with no threat to answer: if the attacker would win by a threat chain after a pass, every move off
  // that chain that leaves it working is lost at once (checked by replaying the chain) — only the rest become positions
  if (!nd.or && list.length > 1) {
    p.sw ^= 1; S = E.vcfPath(p, 1, VD, VB * 2); p.sw ^= 1;
    if (S) zone = new Set(S.filter(c => c >= 0));
  }
  for (const c of list) {
    if (S && !zone.has(c)) { p.play(c); const ok = E.replay(p, 1, S); p.undo(); if (ok) { pruned++; continue; } }
    const b = Int8Array.from(nd.b); b[c] = me; const cb = canonB(b), k = keyOf(cb);
    if (seen.has(k)) continue; seen.add(k);
    const ch = getNode(cb); ch.par.push(nd); kids.push([c, ch]);
  }
  if (!kids.length) { nd.pn = 0; nd.dn = INF; nd.kids = []; expanded++; return; }   // (every answer loses to the chain)
  nd.kids = kids; expanded++;
}
function update(nd) {
  if (!nd.kids || !nd.kids.length) return;
  if (nd.or) { let pn = INF, dn = 0; for (const [, ch] of nd.kids) { if (ch.pn < pn) pn = ch.pn; dn = Math.min(INF, dn + ch.dn); } nd.pn = pn; nd.dn = dn; }
  else { let pn = 0, dn = INF; for (const [, ch] of nd.kids) { pn = Math.min(INF, pn + ch.pn); if (ch.dn < dn) dn = ch.dn; } nd.pn = pn; nd.dn = dn; }
}
function mpn(root) {   // the most-proving node
  let nd = root;
  while (nd.kids) {
    let best = null;
    if (nd.or) { for (const [, ch] of nd.kids) if (!best || ch.pn < best.pn) best = ch; }
    else { for (const [, ch] of nd.kids) if (ch.pn > 0 && (!best || ch.dn < best.dn)) best = ch; }
    if (!best) break; nd = best;
  }
  return nd;
}
function bubble(nd) {   // update the ancestors (a DAG: every parent; stop where nothing changed)
  const st = nd.par.slice();
  while (st.length) { const x = st.pop(), pn = x.pn, dn = x.dn; update(x); if (x.pn !== pn || x.dn !== dn) for (const p of x.par) st.push(p); }
}
function solve(rootB, sec) {
  const root = getNode(canonB(rootB)); const t0 = Date.now(); let it = 0;
  let lastSave = Date.now();
  while (root.pn && root.dn && Date.now() - t0 < sec * 1000) {
    if (Date.now() - lastSave > 600000) { lastSave = Date.now(); savePart(); }
    if ((it & 255) === 0 && process.memoryUsage().heapUsed > 4.6e9) { console.log('\nmemory cap'); break; }
    const nd = mpn(root); if (nd.kids) { update(nd); bubble(nd); continue; }
    expand(nd); update(nd); bubble(nd); it++;
    if (it % 200 === 0) process.stdout.write(`\r${((Date.now() - t0) / 1000).toFixed(0)}s it ${it} nodes ${T.size} root pn ${root.pn} dn ${root.dn} pruned ${pruned} mem ${(process.memoryUsage().heapUsed / 1e6).toFixed(0)}MB   `);
  }
  console.log(`\nroot pn ${root.pn} dn ${root.dn} nodes ${T.size} expanded ${expanded}`);
  return root;
}
// every proven position of the first player (to move) that the VCF did not solve: its winning move (a partial book — used when a
// game reaches one of them, even before the whole proof is done)
function partial() { const B = {}; let n = 0; for (const nd of T.values()) if (nd.or && nd.pn === 0 && !nd.vcf && nd.kids && nd.kids.length) { const w = nd.kids.find(([, ch]) => ch.pn === 0); if (w) { B[nd.k] = w[0]; n++; } } return { B, n }; }
function savePart() { const { B, n } = partial(); fs.writeFileSync('/tmp/cube4-partial.json', JSON.stringify(B)); console.log('\npartial book', n); }
// the book: the proof tree's moves for player 1 (OR nodes not solved by VCF)
function book(root) {
  const B = {}, seen = new Set(); let size = 0;
  (function walk(nd) {
    if (seen.has(nd.k)) return; seen.add(nd.k);
    if (nd.pn !== 0 || !nd.kids) return;
    if (nd.or) { const win = nd.kids.find(([, ch]) => ch.pn === 0); if (!win) return; if (!nd.vcf) { B[nd.k] = win[0]; size++; } walk(win[1]); }
    else for (const [, ch] of nd.kids) walk(ch);
  })(root);
  return { B, size };
}
module.exports = { solve, book, canonB, keyOf, getNode, T };
if (require.main === module) {
  const root = solve(new Int8Array(N), SEC);
  savePart();
  if (root.pn === 0) { const { B, size } = book(root); fs.writeFileSync(OUT, JSON.stringify(B)); console.log('book', size, 'positions →', OUT); }
}
