#!/usr/bin/env node
/* ひとふでライン — builds hitofude/stages.json: 24 LEVELs × 50 STAGEs (2026-12-02: 480 → 1200, chosen by quality).
   Candidates per level: the hand-made figures (shapes.js), the picture motifs (motifs.js, and "richer" versions of them with a
   few extra lines), and generated symmetric figures (engine.generate); every one is solved and scored (tools/quality.js:
   solutions, starts, traps and how far a wrong turn goes, the look, the rules' bite, the ★3 target time). Per level the best
   are taken across the level's difficulty band (no duplicates, nothing alike in a row), then ordered so the level rises
   with small dips (a saw-tooth: every few stages a harder one, then a breather).
   node hitofude/tools/gen-stages.js            — analyse every level (2 workers, cached in /tmp/hito-gen) and write stages.json
   node hitofude/tools/gen-stages.js --pick     — only the choice and the order from the cache
   node hitofude/tools/gen-stages.js --level N  — (worker) the candidates of one level
   node hitofude/tools/gen-stages.js --pace 1,2,3 — rework the early levels in place: meatier stages every five (see pace()) */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const H = require('../engine.js'), SH = require('./shapes.js'), MO = require('./motifs.js'), Q = require('./quality.js'), { build, check } = require('./shapelib.js');
const CACHE = process.env.HITO_CACHE || '/tmp/hito-gen';
const PER = 50;

// rule: 'p' plain, 'o' one-way, 'd' double, 'c' colour. cfgs: generator settings (the first is the main one); D: band of the
// engine's difficulty D; E: lines (passes) a motif must have to join the level
const LEVELS = [
  { hand: ['tri', 'moon', 'origami', 'inf', 'cat', 'heart', 'envelope', 'star', 'fish', 'pyramid'], cfgs: [{ w: 3, h: 3, len: [4, 7] }, { w: 4, h: 3, len: [5, 8] }, { w: 3, h: 4, len: [5, 8] }], D: [0, 1.8], E: [2, 7] },
  { hand: ['house', 'nikolaus', 'hourglass', 'mushroom', 'glass', 'apple'], cfgs: [{ w: 3, h: 4, len: [6, 10] }, { w: 4, h: 4, len: [7, 10], maxX: 1 }], D: [1.2, 2.8], E: [6, 10] },
  { hand: ['fuji', 'crown', 'key', 'umbrella'], cfgs: [{ w: 4, h: 4, len: [9, 13], maxX: 1 }, { w: 4, h: 5, len: [9, 13], maxX: 1 }], D: [2.0, 3.6], E: [9, 12] },
  { hand: ['tree', 'sailboat', 'butterfly', 'rocket'], cfgs: [{ w: 4, h: 5, len: [11, 15], maxX: 2 }, { w: 5, h: 4, len: [11, 15], maxX: 2 }], D: [2.8, 4.4], E: [11, 13] },
  { hand: ['gift', 'box', 'flower', 'shuriken'], cfgs: [{ w: 5, h: 5, len: [13, 17], maxX: 3 }], D: [3.6, 5.2], E: [13, 15] },
  { hand: ['airplane', 'gem', 'starpent', 'hexagram'], cfgs: [{ w: 5, h: 5, len: [15, 20], maxX: 4 }], D: [4.4, 6.2], E: [15, 19] },
  { cfgs: [{ w: 5, h: 6, len: [20, 26], maxX: 6, crossW: 1.2, knight: .5 }], D: [5.4, 7.2], E: [19, 24] },
  { hand: ['shuriken'], cfgs: [{ w: 6, h: 6, len: [26, 32], maxX: 9, crossW: 1.4, knight: .6 }], D: [6.6, 9.2], E: [24, 34] },
  { rule: 'o', hand: ['house', 'star'], cfgs: [{ w: 4, h: 4, len: [10, 14], oneway: 1, maxX: 2 }], D: [3.0, 5.6], E: [8, 13] },
  { rule: 'o', hand: ['crown'], cfgs: [{ w: 4, h: 5, len: [13, 17], oneway: 2, maxX: 3 }], D: [4.6, 6.6], E: [12, 16] },
  { rule: 'o', hand: ['hexagram'], cfgs: [{ w: 5, h: 5, len: [16, 21], oneway: 3, maxX: 4 }], D: [5.6, 7.6], E: [15, 20] },
  { rule: 'd', cfgs: [{ w: 4, h: 4, len: [10, 14], dbl: 1, maxX: 2 }], D: [3.0, 6.0] },
  { rule: 'd', cfgs: [{ w: 4, h: 5, len: [14, 18], dbl: 2, maxX: 3 }], D: [5.0, 7.2] },
  { rule: 'd', cfgs: [{ w: 5, h: 5, len: [17, 22], dbl: 2, maxX: 4 }], D: [6.0, 8.2] },
  { rule: 'c', hand: ['fish', 'envelope'], cfgs: [{ w: 4, h: 4, len: [10, 14], pots: 2, colEdges: 2, maxX: 2 }], D: [3.4, 7.0], E: [6, 12] },
  { rule: 'c', hand: ['sailboat'], cfgs: [{ w: 4, h: 5, len: [13, 17], pots: 2, colEdges: 3, maxX: 3 }], D: [5.6, 8.2], E: [11, 16] },
  { rule: 'c', hand: ['butterfly'], cfgs: [{ w: 5, h: 5, len: [16, 21], pots: 3, colEdges: 4, maxX: 4 }], D: [6.8, 9.2], E: [14, 20] },
  { rule: 'od', cfgs: [{ w: 5, h: 5, len: [16, 21], oneway: 2, dbl: 2, maxX: 4 }], D: [7.0, 9.6] },
  { rule: 'dc', cfgs: [{ w: 5, h: 5, len: [17, 22], dbl: 2, pots: 2, colEdges: 3, maxX: 4 }], D: [7.6, 10.2] },
  { rule: 'oc', hand: ['starpent'], cfgs: [{ w: 5, h: 5, len: [17, 22], oneway: 2, pots: 2, colEdges: 3, maxX: 4 }], D: [8.2, 10.8], E: [14, 22] },
  { rule: 'odc', cfgs: [{ w: 5, h: 6, len: [20, 26], oneway: 2, dbl: 2, pots: 2, colEdges: 3, maxX: 5 }], D: [9.4, 12.6] },
  { rule: 'odc', cfgs: [{ w: 6, h: 6, len: [24, 30], oneway: 3, dbl: 2, pots: 2, colEdges: 4, maxX: 6 }], D: [11.0, 14.5] },
  { rule: 'od', cfgs: [{ w: 6, h: 7, len: [28, 34], oneway: 4, dbl: 3, maxX: 8, crossW: 1.1 }], D: [12.0, 16.0] },
  { rule: 'odc', cfgs: [{ w: 6, h: 7, len: [30, 36], oneway: 4, dbl: 3, pots: 3, colEdges: 5, maxX: 9, crossW: 1.2 }], D: [13.0, 20.0] },
];
// the lowest quality a stage may have (LEVEL 1–2 are first lessons: tiny figures can't hold traps)
const MIN_SCORE = l => l === 0 ? 30 : l === 1 ? 40 : 50;

// ---------------------------------------------------------------- motifs (hand-made + motifs.js), and richer versions of them
const SHAPE = {}; SH.forEach(s => { SHAPE[s.k] = build(s); });
const MOTIF = {}; MO.forEach(s => { try { MOTIF[s.k] = build(s); } catch (e) {} });
const okFig = (J, hand) => { const P = H.parse(J); return P.deg.filter(d => d & 1).length <= 2 && !check(J).length && Q.geomOk(P, hand) && Q.boardScale(P).mdPx >= 46 && !!H.solve(P, { budget: 200000 }); };
// a few extra straight lines between the motif's points (still one stroke, every check passing): a harder version of the same picture
function enrich(J, R, n) {
  const P = H.parse(J), N = P.N, have = new Set(P.edges.map(E => Math.min(E.a, E.b) + ',' + Math.max(E.a, E.b)));
  for (let t = 0; t < 120; t++) {
    const add = [];
    for (let i = 0; i < n; i++) { const a = R.int(N), b = R.int(N); if (a === b) { i--; continue; } const k = Math.min(a, b) + ',' + Math.max(a, b); if (have.has(k) || add.includes(k)) continue; add.push(k); }
    const K = { n: J.n.map(p => p.slice()), e: J.e.map(r => r.slice()).concat(add.map(k => k.split(',').map(Number))), t: J.t };
    if (okFig(K, true)) return K;
  }
  return null;
}
function motifPool() {
  const out = [];
  const R = H.rng(4242);
  const all = Object.entries(MOTIF).map(([k, J]) => ({ k, J })).concat(Object.entries(SHAPE).map(([k, J]) => ({ k, J, old: true })));
  all.forEach(({ k, J, old }) => {
    if (okFig(J, true)) out.push({ J, k, base: true, old });
    for (let n = 1; n <= 3; n++) for (let r = 0; r < 2; r++) { const K = enrich(J, R, n); if (K) out.push({ J: K, k, rich: n }); }
  });
  return out;
}

// ---------------------------------------------------------------- one level's candidates (worker)
function decorateRule(J, L, seed) {
  const P = H.parse(J), R = H.rng(seed), s = H.solve(P); if (!s) return null;
  const c = L.cfgs[0]; H.decorate(R, P, s.path, { oneway: c.oneway || 0, pots: c.pots || 0, colEdges: c.colEdges || 0 });
  const out = H.pack(P); out.t = J.t; return out;
}
function transpose(J) { J.n = J.n.map(([x, y]) => [y, x]); return J; }
function workLevel(li) {
  const L = LEVELS[li], cand = [], seen = new Set(), t0 = Date.now();
  const push = (J, src) => {
    const key = Q.canon(J); if (seen.has(key)) return; seen.add(key);
    const P = H.parse(J); if (!H.solve(P, { budget: 300000 })) return;
    const a = Q.analyze(P, { motif: !!J.t, seed: 17 }); if (!a.ok) return;
    const M = H.metrics(P);
    cand.push({ J, src, D: M.D, a: { ok: a.ok, E: a.E, sol: a.lsol, starts: a.starts, all: a.allPts, odd: a.odd, trapSteps: +a.trapSteps.toFixed(2), traps: +a.traps.toFixed(2), depth: +a.depth.toFixed(2), sym: a.sym, look: a.look, bite: a.bite, X: a.X, mdPx: a.mdPx, diff: a.diff, score: a.score, par: a.par, bot: a.bot, reach: a.reach, pClean: a.pClean, med: a.med } });
  };
  // the hand-made figures named for this level, then motifs whose size fits
  (L.hand || []).forEach((k, i) => { let J = JSON.parse(JSON.stringify(SHAPE[k])); if (L.rule) J = decorateRule(J, L, 9000 + li * 50 + i); if (J) push(J, 'hand'); });
  if (L.E && (!L.rule || /^[oc]+$/.test(L.rule))) {
    motifPool().forEach((m, i) => { const P = H.parse(m.J); if (P.total < L.E[0] || P.total > L.E[1]) return; let J = JSON.parse(JSON.stringify(m.J)); if (L.rule) { J = decorateRule(J, L, 7000 + li * 300 + i); if (!J) return; } push(J, m.base ? 'motif' : 'rich'); });
  }
  // generated figures
  let seed = 1, need = PER * 3.2;
  for (let t = 0; t < 9000 && cand.filter(c => c.src === 'gen').length < need; t++) {
    const sym = t % 4 === 3 ? 'r' : 'm';
    const cfg = Object.assign({ sym }, L.cfgs[t % L.cfgs.length], { D: L.D });
    const P = H.generate(li * 100000 + (seed++), cfg, 60); if (!P) continue;
    let J = H.pack(P); if (t % 3 === 2 && sym === 'm') J = transpose(J);
    if (!Q.geomOk(H.parse(J))) continue;
    push(J, 'gen');
  }
  fs.mkdirSync(CACHE, { recursive: true });
  fs.writeFileSync(path.join(CACHE, 'lv' + li + '.json'), JSON.stringify(cand));
  console.log(`LEVEL ${li + 1}: ${cand.length} candidates (${cand.filter(c => c.src !== 'gen').length} pictures) in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

// ---------------------------------------------------------------- choose and order
// the saw-tooth: the level rises overall, and in every run of five stages the third is a step up and the fourth a breather
const SAW = [0, .35, 1, -.15, .6];
function sawOrder(items, li) {
  const n = items.length, sorted = items.slice().sort((a, b) => a.a.diff - b.a.diff);
  const target = Array.from({ length: n }, (_, i) => ({ i, q: i / (n - 1) * .82 + (li === 0 && i < 8 ? 0 : SAW[i % 5] * .16) }));
  target.sort((a, b) => a.q - b.q);
  const out = new Array(n); target.forEach((t, r) => { out[t.i] = sorted[r]; });
  return out;
}
function pick() {
  const OLD = fs.existsSync(path.join(CACHE, 'old.json')) ? JSON.parse(fs.readFileSync(path.join(CACHE, 'old.json'))) : null; let keptOld = 0;
  const levels = [], allR = [], usedCanon = new Set();   // the same figure never twice in the whole game
  let report = [];
  LEVELS.forEach((L, li) => {
    const cand = JSON.parse(fs.readFileSync(path.join(CACHE, 'lv' + li + '.json')));
    cand.forEach(c => { c.R = Q.raster(H.parse(c.J)); });
    const good = cand.filter(c => c.a.ok && c.a.mdPx >= 44 && c.a.score >= MIN_SCORE(li) && (c.src !== 'gen' || (c.D >= L.D[0] && c.D <= L.D[1])));
    const chosen = [];
    // the analysis with the check's seed (tools/hitofude-quality-check.js recomputes it the same way): a candidate must still pass
    const fin = c => { if (!c.fin) { const a = Q.analyze(H.parse(c.J), { motif: !!c.J.t, seed: 17 }); Object.assign(c.a, { par: a.par, bot: a.bot, reach: a.reach, diff: a.diff, score: a.score, pClean: a.pClean, med: a.med }); c.fin = 1; } return c.a.score >= MIN_SCORE(li) && c.a.pClean >= .15; };
    const alike = c => usedCanon.has(Q.canon(c.J)) || chosen.some(x => Q.likeness(c.R, x.R) >= .75) || (li > 0 && levels[li - 1].some(x => Q.likeness(c.R, x.R) >= .85)) || !fin(c);
    // the stages already published (the 480 before 2026-12-02, /tmp/hito-gen/old.json = git show <before>:hitofude/stages.json):
    // kept when they pass the quality floor and nothing alike is chosen; the low ones and the duplicates are replaced
    if (OLD && OLD.levels[li]) OLD.levels[li].s.forEach(J0 => { const J = Object.assign({}, J0); delete J.d; delete J.tm; delete J.q; const P = H.parse(J);
      const c = { J, src: J.t ? 'hand' : 'old', D: H.metrics(P).D, a: { ok: true, mdPx: Q.analyze(P, { seed: 17 }).mdPx }, R: Q.raster(P) };
      if (c.a.mdPx >= 44 && !alike(c)) { chosen.push(c); keptOld++; } });
    // pictures first (up to 16 a level), best first
    good.filter(c => c.src !== 'gen').sort((a, b) => (b.src === 'hand') - (a.src === 'hand') || b.a.score - a.a.score).forEach(c => { if (chosen.filter(x => x.src !== 'gen' && x.src !== 'old').length < 16 && !alike(c)) chosen.push(c); });
    // then generated ones, across the level's band of difficulty: ten slices, the best of each
    const gen = good.filter(c => c.src === 'gen').sort((a, b) => a.a.diff - b.a.diff);
    const slices = 10, per = Math.ceil((PER - chosen.length) / slices);
    for (let s = 0; s < slices && chosen.length < PER; s++) {
      const sl = gen.slice(Math.floor(s * gen.length / slices), Math.floor((s + 1) * gen.length / slices)).sort((a, b) => b.a.score - a.a.score);
      let k = 0; for (const c of sl) { if (k >= per || chosen.length >= PER) break; if (!alike(c)) { chosen.push(c); k++; } }
    }
    // fill up if a slice ran short
    gen.slice().sort((a, b) => b.a.score - a.a.score).forEach(c => { if (chosen.length < PER && !chosen.includes(c) && !alike(c)) chosen.push(c); });
    if (chosen.length < PER) { console.warn(`LEVEL ${li + 1}: only ${chosen.length} (good ${good.length} of ${cand.length})`); cand.filter(c => c.a.ok && c.a.mdPx >= 44 && !chosen.includes(c)).sort((a, b) => b.a.score - a.a.score).forEach(c => { if (chosen.length < PER && !alike(c)) chosen.push(c); }); }
    let seq = sawOrder(chosen, li);
    // nothing alike next to each other (within two places)
    const left = Q.spreadAlike(seq); if (left) console.warn(`LEVEL ${li + 1}: ${left} look-alikes left in a row`);
    seq.forEach(c => usedCanon.add(Q.canon(c.J)));
    levels.push(seq);
    allR.push(...seq.map(c => c.R));
    const sc = seq.map(c => c.a.score).sort((a, b) => a - b), Ds = seq.map(c => c.D).sort((a, b) => a - b);
    report.push(`LEVEL ${String(li + 1).padStart(2)} ${(L.rule || 'p').padEnd(3)} cand ${String(cand.length).padStart(4)} good ${String(good.length).padStart(4)} pics ${seq.filter(c => c.src !== 'gen').length} score min ${sc[0]} med ${sc[sc.length >> 1]} · D med ${Ds[Ds.length >> 1].toFixed(1)} · par ${(Math.min(...seq.map(c => c.a.par)) / 10).toFixed(1)}–${(Math.max(...seq.map(c => c.a.par)) / 10).toFixed(1)} s`);
  });
  const out = { v: 2, levels: levels.map((seq, li) => ({ r: LEVELS[li].rule || 'p', s: seq.map(c => { const o = Object.assign({}, c.J); o.d = c.D; o.tm = c.a.par; o.q = c.a.score; return o; }) })) };
  fs.writeFileSync(path.join(__dirname, '..', 'stages.json'), JSON.stringify(out));
  // the analysis of every chosen stage, for the quality report and the check
  fs.writeFileSync(path.join(CACHE, 'chosen.json'), JSON.stringify(levels.map(seq => seq.map(c => Object.assign({ src: c.src, t: c.J.t || null, D: c.D }, c.a)))));
  console.log(report.join('\n'));
  if (OLD) console.log('kept from the stages before:', keptOld, 'of', OLD.levels.reduce((a, L) => a + L.s.length, 0));
  console.log('stages.json:', out.levels.reduce((s, l) => s + l.s.length, 0), 'stages,', (fs.statSync(path.join(__dirname, '..', 'stages.json')).size / 1024).toFixed(1), 'KB');
}

// ---------------------------------------------------------------- the early levels' pace (2026-12-02 ユーザー「ひとふでの序盤の
// 問題集が簡単すぎる問題のオンパレードなのでもう少し難易度の振れ幅が欲しい」)
// LEVEL 1–3 of stages.json are reworked in place: the opening teaching stages stay where they are, the easiest of the rest (never a
// hand-made figure) give way to new, meatier figures made with the next level's generator settings (and pictures of that size),
// and the level is ordered in blocks of five — four that climb gently (the third a small step up) and a meaty one at the fifth,
// the meaty ones climbing too. Every new figure passes the quality floor (`floor`, above the level's own), the geometry checks,
// has forks with traps (one in four walks at least), is alike to nothing in this level or the ones around it and is not already in the game.
//   node hitofude/tools/gen-stages.js --pace 1,2,3      (then node hitofude/tools/retime.js --write for the ★3 targets)
const PACE = [
  { keep: 6, drop: 20, thr: .5, cfgs: [{ w: 3, h: 4, len: [6, 10] }, { w: 4, h: 4, len: [7, 10], maxX: 1 }, { w: 4, h: 3, len: [6, 9] }], D: [1.2, 3.6], E: [6, 10], floor: 40, cap: 6 },
  { keep: 0, drop: 12, thr: .7, cfgs: LEVELS[2].cfgs, D: [2.0, 4.2], E: [8, 13], floor: 45, cap: 8 },
  { keep: 0, drop: 10, thr: .7, cfgs: LEVELS[3].cfgs, D: [2.8, 5.0], E: [10, 15], floor: 50, cap: 9.5 },
];
function pace(only) {
  const file = path.join(__dirname, '..', 'stages.json'), S = JSON.parse(fs.readFileSync(file));
  const an = J => { const P = H.parse(J); return { J, a: Q.analyze(P, { motif: !!J.t, seed: 17 }), R: Q.raster(P), D: H.metrics(P).D }; };
  const used = new Set(); S.levels.forEach(L => L.s.forEach(J => used.add(Q.canon(J))));
  let pool = null;
  only.forEach(li => {
    const C = PACE[li], L = S.levels[li], n = L.s.length, t0 = Date.now();
    const cur = L.s.map(J => { const J0 = Object.assign({}, J); delete J0.d; delete J0.tm; delete J0.q; return Object.assign(an(J0), { old: J }); });
    // the stages that give way: the easiest after the opening ones (never a hand-made figure)
    const drop = new Set(cur.map((c, i) => ({ c, i })).filter(x => x.i >= C.keep && !x.c.J.t).sort((a, b) => a.c.a.diff - b.c.a.diff || a.c.a.score - b.c.a.score).slice(0, C.drop).map(x => x.c));
    const kept = cur.filter(c => !drop.has(c));
    const near = [li - 1, li + 1].filter(k => S.levels[k]).flatMap(k => S.levels[k].s.map(J => Q.raster(H.parse(J))));
    const thr = kept.map(c => c.a.diff).sort((a, b) => a - b)[Math.floor(kept.length * C.thr)];   // new ones at least this hard (a share of what stays)
    // candidates: generated with the next level's settings, and pictures (motifs and their richer versions) of that size
    const cand = [], seen = new Set();
    const push = (J, src) => {
      const k = Q.canon(J); if (used.has(k) || seen.has(k)) return; seen.add(k);
      const P = H.parse(J); if (P.total < C.E[0] || P.total > C.E[1] || !Q.geomOk(P, !!J.t) || !H.solve(P, { budget: 300000 })) return;
      const c = an(J); c.src = src;
      if (!c.a.ok || c.a.mdPx < 44 || c.a.score < C.floor || c.a.pClean < .2 || c.a.trapSteps < .25 || c.a.diff < thr || c.a.diff > C.cap) return;
      cand.push(c);
    };
    pool = pool || motifPool();
    pool.forEach(m => push(JSON.parse(JSON.stringify(m.J)), m.base ? 'motif' : 'rich'));
    for (let t = 0; t < 6000 && cand.length < C.drop * 6; t++) {
      const sym = t % 4 === 3 ? 'r' : 'm', cfg = Object.assign({ sym }, C.cfgs[t % C.cfgs.length], { D: C.D });
      const P = H.generate(777000 + li * 100000 + t, cfg, 60); if (!P) continue;
      let J = H.pack(P); if (t % 3 === 2 && sym === 'm') J = transpose(J);
      push(J, 'gen');
    }
    // choose across the candidates' difficulty (five slices, the best of each), nothing alike to what stays or what is near
    const chosen = [], alike = c => kept.concat(chosen).some(x => Q.likeness(c.R, x.R) >= .75) || near.some(r => Q.likeness(c.R, r) >= .85);
    const byD = cand.slice().sort((a, b) => a.a.diff - b.a.diff), per = Math.ceil(C.drop / 5);
    for (let s = 0; s < 5; s++) { const sl = byD.slice(Math.floor(s * byD.length / 5), Math.floor((s + 1) * byD.length / 5)).sort((a, b) => b.a.score - a.a.score); let k = 0; for (const c of sl) { if (k >= per || chosen.length >= C.drop) break; if (!alike(c)) { chosen.push(c); k++; } } }
    byD.slice().sort((a, b) => b.a.score - a.a.score).forEach(c => { if (chosen.length < C.drop && !chosen.includes(c) && !alike(c)) chosen.push(c); });
    if (chosen.length < C.drop) throw new Error(`LEVEL ${li + 1}: only ${chosen.length} new figures of ${cand.length} candidates`);
    chosen.forEach(c => used.add(Q.canon(c.J)));
    if (process.env.HITO_DEBUG) console.log(`  thr ${thr} · candidates ${byD.map(c => c.a.diff.toFixed(1)).join(' ')}\n  chosen ${chosen.map(c => c.a.diff.toFixed(1) + '/' + c.a.score + '/E' + c.a.E).join(' ')}`);
    // the order: the opening stays; then blocks of five, the fifth a meaty one (the hardest of the level, climbing)
    const fixed = cur.slice(0, C.keep), rest = kept.slice(C.keep).concat(chosen);
    const slots = []; for (let i = C.keep; i < n; i++) slots.push(i % 5 === 4 ? 'M' : 'b');
    const nM = slots.filter(x => x === 'M').length, sorted = rest.slice().sort((a, b) => a.a.diff - b.a.diff);
    // the meaty ones climb from the level's upper 40 % to its hardest: for each, the one nearest its share of the level
    const meaty = [], left0 = sorted.slice();
    for (let k = nM - 1; k >= 0; k--) { const want = sorted[Math.round((.62 + .38 * k / (nM - 1)) * (sorted.length - 1))].a.diff;
      let bj = 0; left0.forEach((c, j) => { if (Math.abs(c.a.diff - want) < Math.abs(left0[bj].a.diff - want)) bj = j; }); meaty.unshift(left0.splice(bj, 1)[0]); }
    meaty.sort((a, b) => a.a.diff - b.a.diff);
    const base = left0;
    // the base climbs with a small saw (the third of a block a step up, the fourth eases off); a level opens on its two easiest
    const SAWB = [-.25, 0, .7, .15], bpos = []; slots.forEach((x, k) => { if (x === 'b') bpos.push((C.keep + k) % 5); });
    const tq = bpos.map((b, i) => ({ i, q: !C.keep && i < 2 ? i - 2 : i / (bpos.length - 1) + SAWB[b] * .1 })).sort((a, b) => a.q - b.q);
    const bseq = new Array(base.length); tq.forEach((x, r) => { bseq[x.i] = base[r]; });
    let bi = 0, mi = 0; const seq = fixed.slice(); slots.forEach(x => seq.push(x === 'M' ? meaty[mi++] : bseq[bi++]));
    // nothing alike within two places: swap with one of the same kind (base / meaty) close by
    const kind = i => i < C.keep ? 'f' : slots[i - C.keep];
    const al = (i, j) => j >= 0 && j < n && Q.likeness(seq[i].R, seq[j].R) >= .5;
    const clash = i => [-2, -1, 1, 2].some(d => al(i, i + d));
    for (let pass = 0; pass < 6; pass++) for (let i = C.keep; i < n; i++) { if (!clash(i)) continue;
      for (let d = 1; d <= 8; d++) { let done = false; for (const j of [i + d, i - d]) { if (j < C.keep || j >= n || kind(j) !== kind(i)) continue; [seq[i], seq[j]] = [seq[j], seq[i]];
        if (!clash(i) && !clash(j) && ![-2, -1, 1, 2].some(e => (i + e >= 0 && i + e < n && clash(i + e)) || (j + e >= 0 && j + e < n && clash(j + e)))) { done = true; break; } [seq[i], seq[j]] = [seq[j], seq[i]]; } if (done) break; } }
    let left = 0; for (let i = 0; i < n; i++) if (al(i, i + 1) || al(i, i + 2)) left++;
    L.s = seq.map(c => c.old || Object.assign({}, c.J, { d: c.D, tm: c.a.par, q: c.a.score }));
    console.log(`LEVEL ${li + 1}: ${cand.length} candidates, ${chosen.length} new (${chosen.filter(c => c.src !== 'gen').length} pictures) for the easiest ${drop.size} · meaty ${meaty.map(c => c.a.diff.toFixed(1)).join(' ')} · ${left} alike left · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    console.log('  diff ' + seq.map(c => c.a.diff.toFixed(1)).join(' '));
  });
  fs.writeFileSync(file, JSON.stringify(S));
}

// ---------------------------------------------------------------- main
const args = process.argv.slice(2);
if (args.includes('--level')) workLevel(+args[args.indexOf('--level') + 1]);
else if (args.includes('--pick')) pick();
else if (args.includes('--pace')) pace(args[args.indexOf('--pace') + 1].split(',').map(x => +x - 1));
else {
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',').map(Number) : LEVELS.map((_, i) => i);
  const todo = only.slice().sort((a, b) => (LEVELS[b].cfgs[0].len[1]) - (LEVELS[a].cfgs[0].len[1]));   // big ones first
  let running = 0; const W = +(process.env.HITO_WORKERS || 2);
  const next = () => { if (!todo.length) { if (!running) pick(); return; } const li = todo.shift(); running++; const p = cp.fork(__filename, ['--level', String(li)]); p.on('exit', () => { running--; next(); }); };
  for (let i = 0; i < W; i++) next();
}
module.exports = { LEVELS, PER };
