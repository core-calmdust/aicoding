#!/usr/bin/env node
// solve-bench.js — the exact solver on fixed positions, as a game reaches it (think at a level whose exact solve covers them,
// without its time limit: the midgame search first, then the solve), one thread. For comparing settings of the solver (engine.js TUNE) on the same machine:
// the configurations are run in turn within every round, the time reported is the best round's.
//   node tools/solve-bench.js [--sets 18,20,22,24] [--rounds 3] [--level 35] [--cfg ""] [--cfg "mgh=14,preEnd=1"] ...
//   node tools/solve-bench.js --make 24 --n 8     (writes tools/solve-bench/e24.txt: positions with 24 empties from games of random moves then Lv.12)
// The positions: tools/solve-bench/eNN.txt, one a line, 64 characters (X: the side to move, O, -) as Edax's -solve reads them
// (MODEL_CARD.md「完全読みの速さ」has Edax's and Neural Reversi's times on e18 / e20 / e22).
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const RV = path.join(__dirname, '..'), DIR = path.join(__dirname, 'solve-bench');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); return i >= 0 ? A[i + 1] : d; };
const E = require(path.join(RV, 'engine.js'));
{ const b = new Uint8Array(zlib.gunzipSync(fs.readFileSync(path.join(RV, 'weights.bin.gz')))); E.setWeights(new Int16Array(b.buffer, 0, b.length >> 1), 30); }
const str = (c, tm) => c.map(v => !v ? '-' : v === tm ? 'X' : 'O').join('') + ' X';
if (A.includes('--make')) {
  const e = +opt('make'), n = +opt('n', 8); let s = 20261208; const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const play = (c, sq, col) => { const o = 3 - col, r = c.slice(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { let x = sq % 8 + dx, y = (sq >> 3) + dy; const l = []; while (x >= 0 && x < 8 && y >= 0 && y < 8 && r[y * 8 + x] === o) { l.push(y * 8 + x); x += dx; y += dy; } if (l.length && x >= 0 && x < 8 && y >= 0 && y < 8 && r[y * 8 + x] === col) l.forEach(q => r[q] = col); } r[sq] = col; return r; };
  const out = [];
  while (out.length < n) {
    let c = new Array(64).fill(0); c[27] = 2; c[28] = 1; c[35] = 1; c[36] = 2; let col = 1, ok = true;
    for (;;) {
      const em = c.filter(v => !v).length; if (em === e) break;
      const b = E.toBits(c, col), mv = E.legalList(b[0], b[1], b[2], b[3]);
      if (!mv.length) { col = 3 - col; const b2 = E.toBits(c, col); if (!E.legalList(b2[0], b2[1], b2[2], b2[3]).length) { ok = false; break; } continue; }
      const m = em > 52 ? mv[Math.floor(rnd() * mv.length)] : E.think(c, col, { level: 12, noBook: true, random: rnd }).move;
      c = play(c, m, col); col = 3 - col;
    }
    if (!ok) continue;
    const b = E.toBits(c, col); if (!E.legalList(b[0], b[1], b[2], b[3]).length) continue;
    const v = E.think(c, col, { level: 20, noBook: true }).score; if (Math.abs(v) > 12) continue;   // (close positions: the hard ones)
    out.push(str(c, col));
  }
  fs.writeFileSync(path.join(DIR, 'e' + e + '.txt'), out.join('\n') + '\n'); console.log('wrote', out.length, 'positions, e' + e + '.txt'); process.exit(0);
}
const SETS = opt('sets', '18,20,22').split(',').map(Number), ROUNDS = +opt('rounds', 3), LEVEL = +opt('level', 35);
const CFG = []; A.forEach((a, i) => { if (a === '--cfg') CFG.push(A[i + 1] || ''); }); if (!CFG.length) CFG.push('');
const BASE = Object.assign({}, E.TUNE);
const run = (set, cfg) => {
  Object.assign(E.TUNE, BASE); for (const kv of cfg.split(',').filter(Boolean)) { const [k, v] = kv.split('='); E.TUNE[k] = +v; }
  let tn = 0, tt = 0; const sc = [];
  for (const l of fs.readFileSync(path.join(DIR, 'e' + set + '.txt'), 'utf8').trim().split('\n')) {
    const c = [...l.slice(0, 64)].map(x => x === 'X' ? 1 : x === 'O' ? 2 : 0); E.clearTT();
    const t0 = process.hrtime.bigint(), r = E.think(c, 1, { cfg: Object.assign({}, E.LEVELS[LEVEL], { time: 0, max: 0 }), noBook: true }), dt = Number(process.hrtime.bigint() - t0) / 1e6;
    if (r.forced) continue;   // (one legal move: nothing is solved)
    if (!r.exact) throw new Error('not solved exactly at Lv.' + LEVEL + ': ' + l);
    tn += r.nodes; tt += dt; sc.push(Math.round(r.score));
  }
  return { tn, tt, sc: sc.join(',') };
};
for (const set of SETS) {
  const best = CFG.map(() => null);
  for (let r = 0; r < ROUNDS; r++) CFG.forEach((cfg, i) => { const x = run(set, cfg); if (!best[i] || x.tt < best[i].tt) best[i] = x; });
  CFG.forEach((cfg, i) => { const b = best[i]; console.log(`e${set} [${cfg || 'default'}] time ${(b.tt / 1000).toFixed(2)} s (x${(b.tt / best[0].tt).toFixed(3)})  nodes ${(b.tn / 1e6).toFixed(1)}M (x${(b.tn / best[0].tn).toFixed(3)})  ${b.sc === best[0].sc ? 'same values' : 'VALUES DIFFER: ' + b.sc}`); });
}
