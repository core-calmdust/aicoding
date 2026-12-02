#!/usr/bin/env node
// Two evaluations against each other in the same engine (e.g. the pattern network against the tables it replaced):
//   node tools/pn-match.js --a blob.bin|w.bin.gz --b w.bin.gz [--cfg 12,20,22,26] [--cfgb 13,20,22,26 (side b; default the same)] [--n 200] [--procs 2] [--mpc A,B,C (side a)]
// --a default: the site's weights.bin.gz. Each side uses the Multi-ProbCut sigma its file carries.
// Openings: 10 random plies from the start (seeded), each played twice with the colours swapped. Prints the network's score,
// Elo, mean disc difference and both sides' thinking time.
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const PNET = opt('a', opt('pnet', '')), TABLE = opt('b', opt('weights', '')), bv = opt('cfg', '12,20,22,26').split(',').map(Number), N = +opt('n', 200), PROCS = +opt('procs', Math.max(1, os.cpus().length)), MPCV = opt('mpc', '');
const CFG = { depth: bv[0], exact: bv[1], wld: bv[2], end: bv[3], mpc: 1 };
const bb = opt('cfgb', bv.join(',')).split(',').map(Number), CFGB = { depth: bb[0], exact: bb[1], wld: bb[2], end: bb[3], mpc: 1 };   // --cfgb: the tables' side (to compare at the same time)
if (!TABLE) { console.error('--b <weights file> is required'); process.exit(1); }
if (args[0] === '--worker') {
  const load = require('./pn-load.js'), A = load(PNET ? path.resolve(PNET) : null), B = load(path.resolve(TABLE));
  if (MPCV) { const m = MPCV.split(',').map(Number); A.E.MPC.A = m[0]; A.E.MPC.B = m[1]; A.E.MPC.C = m[2]; }
  const E = B.E, k = +args[1];
  const mv = (X, p, cfg) => { const c = []; for (let q = 0; q < 64; q++) c.push(((q < 32 ? p[0] >>> q : p[1] >>> (q - 32)) & 1) ? 1 : ((q < 32 ? p[2] >>> q : p[3] >>> (q - 32)) & 1) ? 2 : 0);
    const t0 = process.cpuUsage(), t = X.E.think(c, 1, { cfg, noBook: true, variety: false, time: 0 }), u = process.cpuUsage(t0); return { move: t.move, sec: (u.user + u.system) / 1e6 }; };
  const game = (p, netFirst) => { let side = netFirst ? 0 : 1, passes = 0; const tm = [0, 0]; A.E.clearTT(); B.E.clearTT();
    while (passes < 2) { const ms = E.legalList(p[0], p[1], p[2], p[3]); if (!ms.length) { p = [p[2], p[3], p[0], p[1]]; side ^= 1; passes++; continue; } passes = 0;
      let m = ms[0]; if (ms.length > 1) { const r = mv(side ? B : A, p, side ? CFGB : CFG); m = r.move; tm[side] += r.sec; }
      p = E.childOf(p[0], p[1], p[2], p[3], m); side ^= 1; }
    const a = E.pc(p[0]) + E.pc(p[1]), b = E.pc(p[2]) + E.pc(p[3]), em = 64 - a - b; let df = a - b; df = df > 0 ? df + em : df < 0 ? df - em : 0;
    return { d: side === 0 ? df : -df, tm }; };
  for (let i = k; i < N; i += PROCS) {
    let seed = (i + 1) * 2654435761 >>> 0; const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed / 4294967296; };
    let p = [0x10000000, 0x8, 0x08000000, 0x10], ok = true;
    for (let ply = 0; ply < 10 && ok; ply++) { const ms = E.legalList(p[0], p[1], p[2], p[3]); if (!ms.length) ok = false; else p = E.childOf(p[0], p[1], p[2], p[3], ms[rnd() * ms.length | 0]); }
    if (!ok) continue;
    const a = game(p, true), c = game(p, false);
    process.stdout.write(JSON.stringify({ i, d1: a.d, d2: c.d, tA: a.tm[0] + c.tm[0], tB: a.tm[1] + c.tm[1] }) + '\n');
  }
} else {
  const rs = []; let left = PROCS;
  for (let k = 0; k < PROCS; k++) { const c = cp.spawn(process.execPath, [__filename, '--worker', String(k), ...args], { stdio: ['ignore', 'pipe', 'inherit'] }); let buf = '';
    c.stdout.on('data', x => { buf += x; let j; while ((j = buf.indexOf('\n')) >= 0) { rs.push(JSON.parse(buf.slice(0, j))); buf = buf.slice(j + 1); process.stderr.write(`\r${rs.length} / ${N}  `); } });
    c.on('exit', () => { if (--left) return;
      const n = rs.length; let sw = 0, sw2 = 0, sd = 0, tA = 0, tB = 0;
      for (const r of rs) { const s = ((r.d1 > 0 ? 1 : r.d1 ? 0 : 0.5) + (r.d2 > 0 ? 1 : r.d2 ? 0 : 0.5)) / 2; sw += s; sw2 += s * s; sd += (r.d1 + r.d2) / 2; tA += r.tA / 2; tB += r.tB / 2; }
      const sc = sw / n, se = Math.sqrt((sw2 / n - sc * sc) / n), cl = Math.min(0.999, Math.max(0.001, sc)), elo = -400 * Math.log10(1 / cl - 1), dElo = se * 400 / (Math.LN10 * cl * (1 - cl));
      console.log(`\r${path.basename(PNET || 'weights.bin.gz')}${MPCV ? ' mpc' + MPCV : ''}（${bv.join(',')}）対 ${path.basename(TABLE)}（${bb.join(',')}）、${n}序盤×2局：先の側の得点率 ${(100 * sc).toFixed(1)}%  Elo ${elo >= 0 ? '+' : ''}${Math.round(elo)} ± ${Math.round(dElo)}  平均石差 ${(sd / n).toFixed(2)}  時間（1局）${(tA / n).toFixed(2)}秒 / ${(tB / n).toFixed(2)}秒（×${(tA / tB).toFixed(2)}）`);
    }); }
}
