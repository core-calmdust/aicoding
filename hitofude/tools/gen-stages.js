#!/usr/bin/env node
/* ひとふでライン — builds hitofude/stages.json (24 LEVELs × 20 STAGEs).
   Each level: hand-made figures (tools/shapes.js) and generated symmetric figures (engine.generate), every one solved by the
   solver; the stages of a level are put in order of the difficulty score D (engine.metrics), and each level's band of D
   sits above the one before (checked by tools/test.js).  node hitofude/tools/gen-stages.js [--stats] */
const fs = require('fs'), path = require('path');
const H = require('../engine.js'), SH = require('./shapes.js'), { build, check } = require('./shapelib.js');
const shape = {}; SH.forEach(s => { shape[s.k] = build(s); });
const STATS = process.argv.includes('--stats');

// rule: 'p' plain, 'o' one-way, 'd' double, 'c' colour; hand: hand-made figures in this level (stage order follows D)
const LEVELS = [
  { hand: ['tri', 'moon', 'origami', 'inf', 'cat', 'heart', 'envelope', 'star', 'fish', 'pyramid'], cfg: { w: 3, h: 3, len: [4, 7] }, D: [0, 1.6] },
  { hand: ['house', 'nikolaus', 'hourglass', 'mushroom', 'glass', 'apple'], cfg: { w: 3, h: 4, len: [6, 10] }, D: [1.2, 2.6] },
  { hand: ['fuji', 'crown', 'key', 'umbrella'], cfg: { w: 4, h: 4, len: [9, 13], maxX: 1 }, D: [2.0, 3.4] },
  { hand: ['tree', 'sailboat', 'butterfly', 'rocket'], cfg: { w: 4, h: 5, len: [11, 15], maxX: 2 }, D: [2.8, 4.2] },
  { hand: ['gift', 'box', 'flower', 'shuriken'], cfg: { w: 5, h: 5, len: [13, 17], maxX: 3 }, D: [3.6, 5.0] },
  { hand: ['airplane', 'gem', 'starpent', 'hexagram'], cfg: { w: 5, h: 5, len: [15, 20], maxX: 4 }, D: [4.4, 6.0] },
  { cfg: { w: 5, h: 6, len: [20, 26], maxX: 6, crossW: 1.2, knight: .5 }, D: [5.4, 7.0] },
  { hand: ['shuriken'], cfg: { w: 6, h: 6, len: [26, 32], maxX: 9, crossW: 1.4, knight: .6 }, D: [6.6, 9.0] },
  { rule: 'o', hand: ['house', 'star'], cfg: { w: 4, h: 4, len: [10, 14], oneway: 1, maxX: 2 }, D: [3.0, 5.6] },
  { rule: 'o', hand: ['crown'], cfg: { w: 4, h: 5, len: [13, 17], oneway: 2, maxX: 3 }, D: [4.6, 6.6] },
  { rule: 'o', hand: ['hexagram'], cfg: { w: 5, h: 5, len: [16, 21], oneway: 3, maxX: 4 }, D: [5.6, 7.6] },
  { rule: 'd', cfg: { w: 4, h: 4, len: [10, 14], dbl: 1, maxX: 2 }, D: [3.0, 6.0] },
  { rule: 'd', cfg: { w: 4, h: 5, len: [14, 18], dbl: 2, maxX: 3 }, D: [5.0, 7.2] },
  { rule: 'd', cfg: { w: 5, h: 5, len: [17, 22], dbl: 2, maxX: 4 }, D: [6.0, 8.2] },
  { rule: 'c', hand: ['fish', 'envelope'], cfg: { w: 4, h: 4, len: [10, 14], pots: 2, colEdges: 2, maxX: 2 }, D: [3.4, 7.0] },
  { rule: 'c', hand: ['sailboat'], cfg: { w: 4, h: 5, len: [13, 17], pots: 2, colEdges: 3, maxX: 3 }, D: [5.6, 8.2] },
  { rule: 'c', hand: ['butterfly'], cfg: { w: 5, h: 5, len: [16, 21], pots: 3, colEdges: 4, maxX: 4 }, D: [6.8, 9.2] },
  { rule: 'od', cfg: { w: 5, h: 5, len: [16, 21], oneway: 2, dbl: 2, maxX: 4 }, D: [7.0, 9.6] },
  { rule: 'dc', cfg: { w: 5, h: 5, len: [17, 22], dbl: 2, pots: 2, colEdges: 3, maxX: 4 }, D: [7.6, 10.2] },
  { rule: 'oc', hand: ['starpent'], cfg: { w: 5, h: 5, len: [17, 22], oneway: 2, pots: 2, colEdges: 3, maxX: 4 }, D: [8.2, 10.8] },
  { rule: 'odc', cfg: { w: 5, h: 6, len: [20, 26], oneway: 2, dbl: 2, pots: 2, colEdges: 3, maxX: 5 }, D: [9.4, 12.6] },
  { rule: 'odc', cfg: { w: 6, h: 6, len: [24, 30], oneway: 3, dbl: 2, pots: 2, colEdges: 4, maxX: 6 }, D: [11.0, 14.5] },
  { rule: 'od', cfg: { w: 6, h: 7, len: [28, 34], oneway: 4, dbl: 3, maxX: 8, crossW: 1.1 }, D: [12.0, 16.0] },
  { rule: 'odc', cfg: { w: 6, h: 7, len: [30, 36], oneway: 4, dbl: 3, pots: 3, colEdges: 5, maxX: 9, crossW: 1.2 }, D: [13.0, 20.0] },
];
const PER = 20;

function decorateHand(J, L, seed) {
  // a hand-made figure in a rule level: one-way lines / dips along one of its solutions
  const P = H.parse(J), R = H.rng(seed), s = H.solve(P); if (!s) throw new Error('hand ' + J.t);
  const c = L.cfg;
  H.decorate(R, P, s.path, { oneway: c.oneway || 0, pots: c.pots || 0, colEdges: c.colEdges || 0 });
  const out = H.pack(P); out.t = J.t; return out;
}
// shape variety: mirror figures stand up (axis vertical) or lie down (transposed); half-turn figures either way
function transpose(J) { J.n = J.n.map(([x, y]) => [y, x]); return J; }

const levels = [], seen = new Set();
let seed = 1;
LEVELS.forEach((L, li) => {
  const pool = [];
  (L.hand || []).forEach((k, i) => {
    let J = JSON.parse(JSON.stringify(shape[k]));
    if (L.rule) J = decorateHand(J, L, 9000 + li * 50 + i);
    const P = H.parse(J); if (!H.solve(P)) throw new Error('unsolvable hand ' + k);
    pool.push({ J, M: H.metrics(P), hand: true });
  });
  const need = PER - pool.length, cand = [];
  for (let t = 0; t < 2600 && cand.length < need * 6; t++) {
    const sym = t % 4 === 3 ? 'r' : 'm';
    const cfg = Object.assign({ sym }, L.cfg, { D: L.D });
    const P = H.generate(li * 100000 + (seed++), cfg, 60); if (!P) continue;
    let J = H.pack(P); if (t % 3 === 2 && sym === 'm') J = transpose(J);
    const key = JSON.stringify(J.e) + JSON.stringify(J.n); if (seen.has(key)) continue; seen.add(key);
    cand.push({ J, M: P.M });
  }
  // spread over the band: sort by D, take evenly spaced ones
  cand.sort((a, b) => a.M.D - b.M.D);
  const pick = [];
  for (let i = 0; i < need && cand.length; i++) { const j = Math.min(cand.length - 1, Math.round(i * (cand.length - 1) / Math.max(1, need - 1))); pick.push(cand.splice(j, 1)[0]); }
  const all = pool.concat(pick);
  if (all.length < PER) console.warn(`LEVEL ${li + 1}: only ${all.length}`);
  // order: by D, but a hand-made figure opens the level and one closes it when there are two or more
  // order: by D; from LEVEL 2 on the hand-made figures are spread through the level (not bunched at its start)
  let seq;
  if (li === 0) seq = all.sort((a, b) => a.M.D - b.M.D);
  else {
    const hd = all.filter(x => x.hand).sort((a, b) => a.M.D - b.M.D), gn = all.filter(x => !x.hand).sort((a, b) => a.M.D - b.M.D);
    seq = new Array(all.length).fill(null);
    hd.forEach((x, i) => { let p = Math.min(all.length - 1, Math.round((i + .5) * all.length / hd.length) - 1); while (seq[p]) p++; seq[p] = x; });
    let j = 0; for (let i = 0; i < seq.length; i++) if (!seq[i]) seq[i] = gn[j++];
  }
  const st = seq.map(x => { const o = Object.assign({}, x.J); o.d = x.M.D; return o; });
  levels.push({ r: L.rule || 'p', s: st });
  if (STATS) { const Ds = all.map(x => x.M.D); console.log(`LEVEL ${String(li + 1).padStart(2)} ${(L.rule || 'p').padEnd(3)} n=${all.length} hand=${pool.length} D min ${Math.min(...Ds).toFixed(1)} med ${Ds.sort((a, b) => a - b)[Ds.length >> 1].toFixed(1)} max ${Math.max(...Ds).toFixed(1)}  cand ${cand.length + pick.length}`); }
});
const out = { v: 1, levels };
fs.writeFileSync(path.join(__dirname, '..', 'stages.json'), JSON.stringify(out));
console.log('stages.json:', levels.reduce((s, l) => s + l.s.length, 0), 'stages,', (fs.statSync(path.join(__dirname, '..', 'stages.json')).size / 1024).toFixed(1), 'KB');
