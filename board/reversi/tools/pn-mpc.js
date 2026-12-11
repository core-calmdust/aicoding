#!/usr/bin/env node
// Multi-ProbCut's sigma for an evaluation (the pattern network: tools/train/rvlabel mpc only knows the tables), through the
// wasm engine: for sample positions, full-width searches of depth 0…D; sigma(depth, empties) is fitted to
// |v(depth) - v(shallow(depth))| × sqrt(pi/2), shallow = 2·(depth>>2) + (depth&1), as A + B·depth + C·empties.
//   node tools/pn-mpc.js positions.bin [--pnet blob.bin] [--n 1500] [--depth 12] [--procs N] [--weights w.bin.gz]
// positions.bin: 17-byte records (rvtrain). --pnet: a blob or any weights file; without it the site's weights.bin.gz.
// The three numbers go into the blob (tools/train/netz/pnet-export.py --mpc A,B,C), or to edax-anchor.js / pn-match.js as --mpc.
const fs = require('fs'), os = require('os'), cp = require('child_process'), path = require('path');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const PNET = opt('pnet', ''), NS = +opt('n', 1500), DEPTH = +opt('depth', 12), PROCS = +opt('procs', Math.max(1, os.cpus().length - 2)), WFILE = opt('weights', '');
if (args[0] === '--worker') {
  const { E, WX } = require('./pn-load.js')(PNET ? path.resolve(PNET) : WFILE ? path.resolve(WFILE) : null), k = +args[1], IN = args[2];
  const fd = fs.openSync(IN, 'r'), tot = fs.fstatSync(fd).size / 17 | 0, step = Math.max(1, tot / NS | 0), b = Buffer.alloc(17), T = E.TUNE; let j = 0;
  for (let i = 0; i < tot && j < NS; i += step) {
    fs.readSync(fd, b, 0, 17, i * 17); const pl = b.readInt32LE(0), ph = b.readInt32LE(4), ol = b.readInt32LE(8), oh = b.readInt32LE(12), e = 64 - E.pc(pl | ol) - E.pc(ph | oh);
    if (e < DEPTH + 8 || e > 52 || !E.legalList(pl, ph, ol, oh).length) continue;
    if (j++ % PROCS !== k) continue;
    WX.clear_tt(); const v = [e];
    for (let d = 0; d <= DEPTH; d++) { WX.set_state(0, 0, 0, 1.5, 0, 0, 0, 2, T.evalMin, T.searchMin, T.sDepth, T.kE); v.push(WX.search(pl, ph, ol, oh, d, -32000, 32000, 0, 0)); }
    process.stdout.write(v.join(' ') + '\n');
  }
} else {
  const IN = path.resolve(args[0]), rows = []; let left = PROCS;
  for (let k = 0; k < PROCS; k++) { const c = cp.spawn(process.execPath, [__filename, '--worker', String(k), IN, ...args.slice(1)], { stdio: ['ignore', 'pipe', 'inherit'] }); let buf = '';
    c.stdout.on('data', x => { buf += x; let q; while ((q = buf.indexOf('\n')) >= 0) { rows.push(buf.slice(0, q).split(' ').map(Number)); buf = buf.slice(q + 1); process.stderr.write(`\r${rows.length} positions  `); } });
    c.on('exit', () => { if (--left) return;
      const X = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], Y = [0, 0, 0], sd = [], nd = [];
      for (const r of rows) for (let d = 3; d <= DEPTH; d++) { const ds = 2 * (d >> 2) + (d & 1), df = r[1 + d] - r[1 + ds], y = Math.abs(df) * 1.2533141, x = [1, d, r[0]];
        for (let a = 0; a < 3; a++) { Y[a] += x[a] * y; for (let c2 = 0; c2 < 3; c2++) X[a][c2] += x[a] * x[c2]; } sd[d] = (sd[d] || 0) + df * df; nd[d] = (nd[d] || 0) + 1; }
      const A = X.map((r, a) => [...r, Y[a]]);
      for (let c2 = 0; c2 < 3; c2++) { let p = c2; for (let a = c2 + 1; a < 3; a++) if (Math.abs(A[a][c2]) > Math.abs(A[p][c2])) p = a; [A[c2], A[p]] = [A[p], A[c2]];
        for (let a = 0; a < 3; a++) if (a !== c2) { const q = A[a][c2] / A[c2][c2]; for (let z = 0; z < 4; z++) A[a][z] -= q * A[c2][z]; } }
      const fa = A[0][3] / A[0][0], fb = A[1][3] / A[1][1], fc = A[2][3] / A[2][2];
      console.log(`\r${rows.length} positions, ${path.basename(PNET || WFILE || 'weights.bin.gz')}\ndepth  shallow  rms(deep - shallow) (1/100 disc)   fit at 30 / 40 empties`);
      for (let d = 3; d <= DEPTH; d++) if (nd[d]) console.log(`${String(d).padStart(5)}  ${String(2 * (d >> 2) + (d & 1)).padStart(7)}  ${Math.sqrt(sd[d] / nd[d]).toFixed(0).padStart(8)}                       ${(fa + fb * d + fc * 30).toFixed(0)} / ${(fa + fb * d + fc * 40).toFixed(0)}`);
      console.log(`MPC sigma = ${fa.toFixed(2)} + ${fb.toFixed(3)}*depth + ${fc.toFixed(3)}*empties      --mpc ${fa.toFixed(2)},${fb.toFixed(3)},${fc.toFixed(3)}`);
    }); }
}
