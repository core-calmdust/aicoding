// FLARE DIVE: the generated shafts (NORMAL and DAILY, claude/bitbox-flare-spec.md §12). Makes the pool of layouts the game
// draws from (bitbox/games/flare/gen.js). A layout of a stage keeps every chunk the stage has (so its foes, rock, gems,
// lanterns and difficulty stay the same) and only reorders and mirrors the chunks between its first (the start) and its
// last (the beacon, or the boss's lair). A layout goes in the pool only when
//   1. no column of open shaft runs straight down further than the longest one in the stage as it was made (the floors'
//      gaps still swing from side to side: no new drop that skips a whole stretch), and
//   2. tools/bitbox-flare-check.js passes it: the beacon is reached, there is no pit with no way out, and every gem,
//      heart and pouch can be picked up.
//   node tools/bitbox-flare-gen.js [layouts per stage, default 40] [first stage] [last stage]
// Runs a worker per CPU. Rewrites the POOL in bitbox/games/flare/gen.js (bump its ?v= in bitbox/js/games.js).
const fs = require('fs'), path = require('path'), { fork } = require('child_process'), os = require('os');
const GEN = path.join(__dirname, '../bitbox/games/flare/gen.js');

function load() {
  const C = require('./bitbox-flare-check.js'), sb = C.sb, vm = require('vm');
  vm.runInContext(fs.readFileSync(GEN, 'utf8'), sb, { filename: 'gen.js' });
  return { C, sb, Ph: sb.FlarePhys, STAGES: sb.FlareStages, CH: sb.FlareChunks, FG: sb.FlareGen };
}
// the longest run of open tiles straight down any column (inside the walls)
function straight(L, Ph) {
  const T = Ph.T; let best = 0;
  for (let c = 1; c < L.W - 1; c++) { let run = 0; for (let r = 0; r < L.H; r++) { const v = L.g[r * L.W + c]; if (v === T.E || v === T.WATER) { run++; if (run > best) best = run; } else run = 0; } }
  return best;
}
const rng = seed => () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

if (process.argv[2] === '--worker') {
  // one worker: stage si, tries layouts from its own seed, sends each one that passes
  const si = +process.argv[3], seed = +process.argv[4];
  const { C, Ph, STAGES, CH, FG } = load(), def = STAGES[si], R = rng(seed);
  const limit = straight(Ph.makeLevel(def, CH), Ph), n = def.chunks.length - 2;
  for (;;) {
    const ord = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
    const code = ord.map(i => (R() < 0.5 ? '~' : '') + i.toString(36)).join('');
    const d = Object.assign({}, def, { chunks: FG.build(def, code) }), L = Ph.makeLevel(d, CH);
    const st = straight(L, Ph);
    if (st > limit) { process.send({ si, code, ok: false, why: 'straight ' + st + '>' + limit }); continue; }
    process.send({ si, code, ok: C.ok(d) });
  }
} else {
  const want = +(process.argv[2] || 40), s0 = +(process.argv[3] || 1) - 1, s1 = +(process.argv[4] || 5) - 1;
  const { FG } = load(), pool = FG.POOL.map(a => a.slice()), t0 = Date.now();
  const one = si => new Promise(done => {
    const got = new Set(); let tried = 0; const ws = [];
    for (let k = 0; k < os.cpus().length; k++) {
      const w = fork(__filename, ['--worker', si, 1000 + si * 101 + k * 7919]); ws.push(w);
      w.on('message', m => {
        tried++;
        if (!m.ok || got.has(m.code) || got.size >= want) return;
        got.add(m.code); console.log(`stage ${si + 1}: ${got.size}/${want} (${tried} tried, ${Math.round((Date.now() - t0) / 1000)} s)`);
        if (got.size >= want) { ws.forEach(x => x.kill()); done([...got]); }
      });
    }
  });
  (async () => {
    for (let si = s0; si <= s1; si++) {
      pool[si] = await one(si);
      const src = fs.readFileSync(GEN, 'utf8').replace(/\/\/ POOL[\s\S]*?\/\/ END POOL/, '// POOL (tools/bitbox-flare-gen.js)\nconst POOL = [\n  ' + pool.map(a => JSON.stringify(a)).join(',\n  ') + ',\n];\n// END POOL');
      fs.writeFileSync(GEN, src);
    }
    console.log('wrote', GEN, pool.map(a => a.length).join(' ')); process.exit(0);
  })();
}
