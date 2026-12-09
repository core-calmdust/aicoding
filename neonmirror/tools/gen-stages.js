#!/usr/bin/env node
/* プリズマティカ — builds neonmirror/stages.json: 6 courses × 4 LEVEL × 30 STAGE = 720.
   A candidate is a random placement the full probe pins down (engine gen), measured by the CPU prober (par = the median lasers of
   three runs, d = their mean, o = the order of the median run: the home page's demo replays it). Candidates are made per box kind
   (size and inventory) — POOLS — in parallel child processes and kept in tools/cands/<pool>.json. Then each LEVEL takes 30 of its
   pool's candidates evenly along the difficulty (the hardest 6 % left out), never easier than the LEVEL before in its course, ordered
   in groups of five whose fifth is the hardest.
   node neonmirror/tools/gen-stages.js [--seed N] [--reselect] [--jobs 4]      (--reselect: deal again from tools/cands/ only)
   node neonmirror/tools/gen-stages.js --pool <id> [--seed N]                     (a child: one pool's candidates) */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const E = require('../engine.js');
const OUT = path.join(__dirname, '..', 'stages.json'), CDIR = path.join(__dirname, 'cands');
// pools: w h inv · need: tags every candidate must show · c: how many candidates
const POOLS = {
  m52: { w: 5, h: 5, inv: { m: 2 }, need: 'b', c: 70 },
  m53: { w: 5, h: 5, inv: { m: 3 }, need: 'd', c: 70 },
  m63: { w: 6, h: 6, inv: { m: 3 }, need: 'd', c: 70 },
  m64: { w: 6, h: 6, inv: { m: 4 }, need: 'd', c: 70 },
  b621: { w: 6, h: 6, inv: { m: 2, b: 1 }, need: 'h', c: 70 },
  b631: { w: 6, h: 6, inv: { m: 3, b: 1 }, need: 'hd', c: 70 },
  b731: { w: 7, h: 7, inv: { m: 3, b: 1 }, need: 'hd', c: 70 },
  b732: { w: 7, h: 7, inv: { m: 3, b: 2 }, need: 'hd', c: 70 },
  s511: { w: 5, h: 5, inv: { m: 1, s: 1 }, need: 's', c: 70 },
  s521: { w: 5, h: 5, inv: { m: 2, s: 1 }, need: 's', c: 70 },
  s621: { w: 6, h: 6, inv: { m: 2, s: 1 }, need: 's', c: 70 },
  s631: { w: 6, h: 6, inv: { m: 3, s: 1 }, need: 's', c: 70 },
  c52: { w: 5, h: 5, inv: { p: 1, c: 1 }, need: 'c', c: 70 },
  c63: { w: 6, h: 6, inv: { p: 1, c: 1, y: 1 }, need: 'c', c: 70 },
  c64: { w: 6, h: 6, inv: { m: 1, p: 1, c: 1, y: 1 }, need: 'ce', c: 70 },
  c74: { w: 7, h: 7, inv: { m: 1, p: 1, c: 1, y: 1 }, need: 'ce', c: 70 },
  x6bs: { w: 6, h: 6, inv: { m: 2, b: 1, s: 1 }, need: 'hs', c: 70 },
  x6cb: { w: 6, h: 6, inv: { p: 1, c: 1, y: 1, b: 1 }, need: 'hc', c: 70 },
  x7bs: { w: 7, h: 7, inv: { m: 3, b: 1, s: 1 }, need: 'hs', c: 70 },
  x6all: { w: 6, h: 6, inv: { m: 1, p: 1, c: 1, b: 1, s: 1 }, need: 'hsc', c: 72, split: 3 },
  // 片面ミラー (2026-12-09): t a laser through a one-way mirror's back · w a laser whose way back is another
  o511: { w: 5, h: 5, inv: { m: 1, o: 1 }, need: 'ot', c: 70 },
  o52: { w: 5, h: 5, inv: { o: 2 }, need: 'otw', c: 70 },
  o622: { w: 6, h: 6, inv: { m: 2, o: 2 }, need: 'otw', c: 70, split: 2 },
  o6b: { w: 6, h: 6, inv: { m: 2, o: 2, b: 1 }, need: 'otwh', c: 72, split: 3 },
};
// the LEVELs: g course (a 鏡 · b ブロック · c ハーフミラー · d 色の鏡 · e ミックス · f 片面ミラー) · k the course's sign · r the pieces · pool
const LEVELS = [
  { g: 'a', k: 'm', p: 'm52' }, { g: 'a', k: 'm', p: 'm53' }, { g: 'a', k: 'm', p: 'm63' }, { g: 'a', k: 'm', p: 'm64' },
  { g: 'b', k: 'b', p: 'b621' }, { g: 'b', k: 'b', p: 'b631' }, { g: 'b', k: 'b', p: 'b731' }, { g: 'b', k: 'b', p: 'b732' },
  { g: 'c', k: 's', p: 's511' }, { g: 'c', k: 's', p: 's521' }, { g: 'c', k: 's', p: 's621' }, { g: 'c', k: 's', p: 's631' },
  { g: 'd', k: 'c', p: 'c52' }, { g: 'd', k: 'c', p: 'c63' }, { g: 'd', k: 'c', p: 'c64' }, { g: 'd', k: 'c', p: 'c74' },
  { g: 'e', k: 'x', p: 'x6bs' }, { g: 'e', k: 'x', p: 'x6cb' }, { g: 'e', k: 'x', p: 'x6all' }, { g: 'e', k: 'x', p: 'x7bs' },
  { g: 'f', k: 'o', p: 'o511' }, { g: 'f', k: 'o', p: 'o52' }, { g: 'f', k: 'o', p: 'o622' }, { g: 'f', k: 'o', p: 'o6b' },
];
const PER = 30;
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const SEED = +(opt('--seed') || 2026), RESEL = args.includes('--reselect'), JOBS = +(opt('--jobs') || 4);
const key = J => J.a.map(x => x.join('.')).join(',') + '/' + J.w + 'x' + J.h;
const rulesOf = inv => 'm' + (inv.b ? 'b' : '') + (inv.s ? 's' : '') + (inv.p || inv.c || inv.y ? 'c' : '') + (inv.o ? 'o' : '');
const file = (id, part) => path.join(CDIR, id + (part != null ? '.' + part : '') + '.json');
// a pool's candidates (a split pool is made by several children, each its own part file)
const load = id => { const D = POOLS[id], rd = f => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : [];
  return D.split ? [].concat(...Array.from({ length: D.split }, (_, i) => rd(file(id, i)))) : rd(file(id)); };

// ---- a child: one pool
if (opt('--pool')) {
  const id = opt('--pool'), D = POOLS[id], part = opt('--part') != null ? +opt('--part') : null, F = file(id, part);
  const n = D.split || 1, C = Math.ceil(D.c / n), cands = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : [];
  const seen = new Set(cands.map(key)); let tries = part || 0; const t0 = Date.now();
  while (cands.length < C && tries < D.c * 300) {
    tries += n;
    const P = E.gen(D.w, D.h, D.inv, E.hash('nmst:' + SEED + ':' + id + ':' + tries), { tries: 400, need: P => { const tg = E.tags(P); return [...D.need].every(c => tg.includes(c)); } });
    if (!P) continue;
    const J = E.pack(P); if (seen.has(key(J))) continue;
    const runs = []; for (let i = 0; i < 3; i++) runs.push(E.autoplay(P, { seed: 7 + i * 131 }));
    if (!runs.every(r => r.solved && r.shots > 0)) continue;
    const srt = runs.slice().sort((a, b) => a.shots - b.shots), med = srt[1];
    J.par = med.shots; J.d = Math.round(runs.reduce((a, r) => a + r.shots, 0) / 3 * 10) / 10; J.t = E.tags(P); J.o = med.order;
    seen.add(key(J)); cands.push(J);
    if (cands.length % 5 === 0) { fs.writeFileSync(F, JSON.stringify(cands)); process.stdout.write(`${id}${part != null ? '.' + part : ''} ${cands.length}/${C} ${((Date.now() - t0) / 1000).toFixed(0)}s\n`); }
  }
  fs.writeFileSync(F, JSON.stringify(cands));
  console.log(`pool ${id} done: ${cands.length} candidates in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  process.exit(0);
}

(async () => {
  fs.mkdirSync(CDIR, { recursive: true });
  // ---- 1. candidates, the pools in parallel (the slow ones first)
  if (!RESEL) {
    const todo = Object.keys(POOLS).filter(id => load(id).length < POOLS[id].c)
      .sort((a, b) => POOLS[b].w * 10 + Object.values(POOLS[b].inv).reduce((x, y) => x + y, 0) - (POOLS[a].w * 10 + Object.values(POOLS[a].inv).reduce((x, y) => x + y, 0)));
    for (let i = todo.length - 1; i >= 0; i--) if (POOLS[todo[i]].split) todo.splice(i, 1, ...Array.from({ length: POOLS[todo[i]].split }, (_, k) => todo[i] + '#' + k));
    await new Promise(done => {
      let run = 0;
      const next = () => {
        if (!todo.length && !run) return done();
        while (run < JOBS && todo.length) {
          const [id, part] = todo.shift().split('#'); run++;
          const ch = cp.spawn(process.execPath, [__filename, '--pool', id, '--seed', String(SEED)].concat(part != null ? ['--part', part] : []), { stdio: 'inherit' });
          ch.on('exit', () => { run--; next(); });
        }
      };
      next();
    });
  }
  // ---- 2. the LEVELs
  const used = new Set(), out = { v: 1, levels: [] };
  let prev = 0;
  LEVELS.forEach((L, l) => {
    const D = POOLS[L.p], all = load(L.p).sort((a, b) => a.d - b.d || a.par - b.par);
    if (l > 0 && LEVELS[l - 1].g !== L.g) prev = 0;   // a new course starts gentle again
    const top = all[Math.min(all.length - 1, Math.floor(all.length * 0.94))].d;
    let c = all.filter(J => !used.has(key(J)) && J.d <= top);
    const up = c.filter(J => J.d >= prev * 0.98);
    if (up.length >= PER) c = up; else c = c.slice(-Math.max(PER, up.length));
    if (c.length < PER) throw new Error(`LEVEL ${l + 1}: only ${c.length} candidates in ${L.p}`);
    const pick = []; for (let i = 0; i < PER; i++) pick.push(c[Math.min(c.length - 1, Math.floor((i + 0.5) * c.length / PER))]);
    pick.forEach(J => used.add(key(J)));
    const s = [];
    for (let i = 0; i < PER; i += 5) { const grp = pick.slice(i, i + 5).sort((a, b) => a.d - b.d); const last = grp.pop(); s.push(grp[1], grp[3], grp[0], grp[2], last); }
    // the first stages of a course are its gentlest, in order
    if (l === 0 || LEVELS[l - 1].g !== L.g) s.splice(0, 5, ...pick.slice(0, 5).sort((a, b) => a.d - b.d));
    out.levels.push({ g: L.g, k: L.k, r: rulesOf(D.inv), w: D.w, h: D.h, inv: D.inv, s: s.map(J => ({ w: J.w, h: J.h, a: J.a, par: J.par, d: J.d, t: J.t, o: J.o })) });
    const ds = s.map(J => J.d).sort((a, b) => a - b); prev = ds[PER >> 1];
    console.log(`LEVEL ${l + 1} ${D.w}x${D.h} ${JSON.stringify(D.inv)} median d ${prev} (min ${ds[0]} max ${ds[PER - 1]}) par ${s.map(J => J.par).join(',')}`);
  });
  if (used.size !== LEVELS.length * PER) throw new Error('duplicate stages: ' + used.size);
  fs.writeFileSync(OUT, JSON.stringify(out));
  console.log('stages.json', fs.statSync(OUT).size, 'bytes');
})();
