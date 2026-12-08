#!/usr/bin/env node
/* ブラックホールさがし — builds blackhole/stages.json: 20 LEVEL × 30 STAGE.
   A candidate is a random placement the full probe pins down (engine gen), measured by the CPU prober (par = the median rays of
   three runs, d = their mean). Candidates are made per box kind (size, holes, the ways the light may show) — POOLS — and kept in
   tools/cands.json (not served). Then the LEVELs are dealt from the pools in order so the difficulty never steps back: a LEVEL takes,
   from its pool's unused candidates at least as hard as the LEVEL before (median), the easier share it needs (a pool feeding two
   LEVELs gives the first the easier half), 30 of them evenly along the difficulty, ordered in groups of five whose fifth is the hardest.
   node blackhole/tools/gen-stages.js [--seed N] [--reselect]   (--reselect: deal again from cands.json without making candidates) */
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
const OUT = path.join(__dirname, '..', 'stages.json'), CACHE = path.join(__dirname, 'cands.json');
// pools: w h n box · r the ways the light may show · need: tags every candidate must show (the pool brings that way in)
const POOLS = {
  p52: { w: 5, h: 5, n: 2, r: 'hbr', need: 'hbr', c: 180 },
  p63: { w: 6, h: 6, n: 3, r: 'hbr', c: 90 },
  p63m: { w: 6, h: 6, n: 3, r: 'hbrm', need: 'm', c: 90 },
  p64: { w: 6, h: 6, n: 4, r: 'hbrm', c: 90 },
  p74: { w: 7, h: 7, n: 4, r: 'hbrmk', c: 180 },
  p84: { w: 8, h: 8, n: 4, r: 'hbrmk', c: 90 },
  p75: { w: 7, h: 7, n: 5, r: 'hbrmk', c: 90 },
  p85: { w: 8, h: 8, n: 5, r: 'hbrmk', c: 180 },
  p95: { w: 9, h: 9, n: 5, r: 'hbrmk', c: 90 },
  p86: { w: 8, h: 8, n: 6, r: 'hbrmk', c: 180 },
  p96: { w: 9, h: 9, n: 6, r: 'hbrmk', c: 180 },
  p97: { w: 9, h: 9, n: 7, r: 'hbrmk', c: 180 },
  p98: { w: 9, h: 9, n: 8, r: 'hbrmk', c: 180 },
};
// the LEVELs: g group (入門 初級 中級 上級 達人) · pool · need: tags each of its stages must show (the LEVEL that brings a way in)
const LEVELS = [
  { g: 'a', p: 'p52', need: 'hbr' }, { g: 'a', p: 'p52' }, { g: 'a', p: 'p63' },
  { g: 'b', p: 'p63m' }, { g: 'b', p: 'p64' }, { g: 'b', p: 'p74', need: 'k' }, { g: 'b', p: 'p74' },
  { g: 'c', p: 'p84' }, { g: 'c', p: 'p85' }, { g: 'c', p: 'p75' }, { g: 'c', p: 'p95' },
  { g: 'd', p: 'p85' }, { g: 'd', p: 'p96' }, { g: 'd', p: 'p86' }, { g: 'd', p: 'p96' },
  { g: 'e', p: 'p86' }, { g: 'e', p: 'p97' }, { g: 'e', p: 'p97' }, { g: 'e', p: 'p98' }, { g: 'e', p: 'p98' },
];
const PER = 30;
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const SEED = +(opt('--seed') || 2026), RESEL = args.includes('--reselect');
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
const key = J => J.a.join(',') + '/' + J.w + 'x' + J.h;

// ---- 1. candidates
const seen = new Set(); Object.values(cache).forEach(L => L.forEach(J => seen.add(key(J))));
for (const id in POOLS) {
  const D = POOLS[id], cands = cache[id] = cache[id] || []; let tries = 0; const t0 = Date.now();
  while (!RESEL && cands.length < D.c && tries < D.c * 400) {
    tries++;
    const P = E.gen(D.w, D.h, D.n, E.hash('bhst:' + SEED + ':' + id + ':' + tries));
    if (!P) continue;
    const J = E.pack(P); if (seen.has(key(J))) continue;
    const tg = E.tags(P);
    if ([...tg].some(c => !D.r.includes(c)) || [...(D.need || '')].some(c => !tg.includes(c))) continue;
    const m = E.measure(P, 3);
    if (!m.runs.every(x => x > 0)) continue;
    J.par = m.par; J.d = Math.round(m.runs.reduce((a, b) => a + b, 0) / m.runs.length * 10) / 10; J.t = tg;
    seen.add(key(J)); cands.push(J);
    if (cands.length % 30 === 0) fs.writeFileSync(CACHE, JSON.stringify(cache));
  }
  fs.writeFileSync(CACHE, JSON.stringify(cache));
  if (tries) console.log(`pool ${id} ${cands.length} candidates ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}

// ---- 2. the LEVELs, dealt in order
const used = new Set(), out = { v: 1, levels: [] };
let prev = 0;
LEVELS.forEach((L, l) => {
  const D = POOLS[L.p], left = LEVELS.slice(l).filter(x => x.p === L.p).length;
  // the pool's unused candidates, the hardest 6 % of the pool left out (outliers), the LEVEL's own need
  const all = cache[L.p].slice().sort((a, b) => a.d - b.d || a.par - b.par), top = all[Math.floor(all.length * 0.94)].d;
  let c = all.filter(J => !used.has(key(J)) && J.d <= top && [...(L.need || '')].every(t => J.t.includes(t)));
  // at least as hard as the LEVEL before (a little give for the first LEVEL of a new box)
  const up = c.filter(J => J.d >= prev * 0.98);
  if (up.length >= PER) c = up; else c = c.slice(-Math.max(PER, up.length));
  // a pool that feeds more LEVELs: this one takes its share from the easy end
  const share = left > 1 ? Math.max(PER, Math.floor(c.length / left)) : c.length;
  // the easiest of LEVEL 1 stay; elsewhere the easiest tenth of the share is skipped when there is room
  const skip = l > 0 && share - PER >= 6 ? Math.floor((share - PER) / 3) : 0;
  const mid = c.slice(skip, share);
  const pick = []; for (let i = 0; i < PER; i++) pick.push(mid[Math.min(mid.length - 1, Math.floor((i + 0.5) * mid.length / PER))]);
  pick.forEach(J => used.add(key(J)));
  const s = [];
  for (let i = 0; i < PER; i += 5) { const grp = pick.slice(i, i + 5).sort((a, b) => a.d - b.d); const last = grp.pop(); s.push(grp[1], grp[3], grp[0], grp[2], last); }
  if (l === 0) s.splice(0, 5, ...pick.slice(0, 5).sort((a, b) => a.d - b.d));   // the very first stages are the gentlest
  out.levels.push({ g: L.g, r: D.r, w: D.w, h: D.h, n: D.n, s: s.map(J => { const o = { w: J.w, h: J.h, a: J.a, par: J.par, d: J.d, t: J.t }; return o; }) });
  const ds = s.map(J => J.d).sort((a, b) => a - b); prev = ds[PER >> 1];
  console.log(`LEVEL ${l + 1} ${D.w}x${D.h} n${D.n} ${L.p} median d ${prev} (min ${ds[0]} max ${ds[PER - 1]}) par ${s.map(J => J.par).join(',')}`);
});
if (used.size !== LEVELS.length * PER) throw new Error('duplicate stages: ' + used.size);
fs.writeFileSync(OUT, JSON.stringify(out));
