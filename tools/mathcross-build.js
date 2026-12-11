/* さんすうクロス — builds the puzzle files the page plays (v2 2026-12-02: quality selection, claude/mathcross-puzzle-quality.md)
   node tools/mathcross-build.js [days=400] [--keep YYYY-MM-DD] [--stages-only] [--daily-only]
     puzzle/mathcross/daily.json  : { from: 'YYYY-MM-DD', days: [[easy, normal, hard], …] } (encoded puzzles, one triple a day)
     puzzle/mathcross/stages.json : { v: 2, chapters: [[25 encoded puzzles], …] } — the course (stages 1-25), kept for old pages
     puzzle/mathcross/stages/<chapter>.json : { v: 3, id, list: [100 encoded puzzles] } — stages 1-100, loaded per chapter (2026-12-02)
   Stages: for every chapter many candidates are made (shapes turned and mirrored, trees grown for chapter 1, different number
   ranges and operator mixes), scored by tools/mathcross-qlib.js, and 25 are picked in order along a difficulty curve that rises
   with "think a bit" bumps, never putting two puzzles in a row that share two of shape / operators / techniques.
   Every picked puzzle passes the strict uniqueness audit (the chain fixes every blank, and one answer over 0..4×max).
   Daily: the days already published (up to --keep, default today) are kept as they are; later days pick, from a few candidates,
   the best puzzle that is not too basic and not like the day before at the same level. Fixed seeds: the same files every run. */
const fs = require('fs'), path = require('path');
const E = require('../puzzle/mathcross/engine.js'), PL = require('../puzzle/mathcross/pools.js'), Q = require('./mathcross-qlib.js'), SH = require('./mathcross-shapes.js');
const OUT = path.join(__dirname, '..', 'puzzle', 'mathcross');
const FROM = '2026-12-01', DAYS = +(process.argv.find((a, i) => i >= 2 && /^\d+$/.test(a)) || 400);
const KEEP = (() => { const i = process.argv.indexOf('--keep'); if (i > 0) return process.argv[i + 1]; const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
const OLD = (() => { try { return JSON.parse(fs.readFileSync(path.join(OUT, 'daily.json'), 'utf8')); } catch (e) { return null; } })();
const ONLY = process.argv.includes('--stages-only') ? 's' : process.argv.includes('--daily-only') ? 'd' : '';
const uniq = p => { const cap = E.DIFF[p.diff].max * 4; return !E.freeCells(p).length && !E.proveAll(p, cap) && E.countBrute(p, cap, p.meta.blanks <= 9, 5e6) === 1; };
const vars = ids => ids.flatMap(id => SH.variants(id));

/* ---------- chapter recipes ----------
   band: the difficulty D of the first and last stage (kept at the level the chapter had before 2026-12-02); shapes: candidate boards; tunes: generator overrides (number range, operator weights, blank share) cycled over;
   need(m): what every puzzle of the chapter must have (the chapter's theme) */
const RECIPE = {
  first:  { shapes: () => SH.trees(2, 5, 5, 5), cand: 420, okAny: true,
            tunes: [{ max: 10 }, { max: 20 }, { max: 12, w: [3, 5] }, { max: 20, w: [5, 3], blank: [.3, .7] }, { max: 15, w: [4, 4], blank: [.4, .7] }] },
  rings:  { band: [5.5, 11], shapes: () => vars(['ring', 'ladder', 'twin', 'tower', 'window', 'flag', 'key', 'stairs']).concat(SH.withTails('ring', 2, 5, 5)), cand: 360, okAny: true,
            tunes: [{ max: 12 }, { max: 20 }, { max: 20, w: [3, 5] }, { max: 16, blank: [.4, .65] }] },
  times:  { band: [10.5, 15.5], shapes: () => vars(['twin', 'tower', 'crossWin', 'key', 'flag', 'window']).concat(SH.withTails('ring', 2, 5, 5)), cand: 320,
            tunes: [{}, { max: 30 }, { w: [3, 3, 5] }, { max: 40, blank: [.45, .8] }], need: m => m.opSet.includes('×') },
  links:  { band: [12, 19.5], shapes: () => vars(['steps3', 'snake', 'crossWin', 'twin', 'tower', 'key']), cand: 300,
            tunes: [{}, { max: 30 }, { w: [3, 4, 3] }, { w: [4, 3, 4] }] },
  divide: { band: [20, 33], shapes: () => vars(['tower', 'steps3', 'four', 'snake', 'crossWin']), cand: 520,
            tunes: [{}, { w: [3, 3, 2, 3] }, {}, { w: [2, 3, 3, 3] }], need: m => m.opSet.includes('÷') },
  big:    { band: [24, 33], shapes: () => vars(['four', 'chain4', 'steps3', 'snake', 'crossWin']), cand: 520,
            tunes: [{}, { max: 70 }, { w: [3, 3, 3, 3] }, {}] },
  order:  { band: [8, 11.5], shapes: () => vars(['comb4', 'step4', 'ring4x', 'plus4', 'ell4', 'ring4']), cand: 300,
            tunes: [{}, { max: 40 }, { w: [3, 3, 4, 3] }, { w: [4, 4, 2, 2] }], need: m => m.techs.includes('order') },
  master: { band: [26, 34], shapes: () => vars(['four', 'chain4', 'snake', 'steps3']), cand: 480,
            tunes: [{}, { max: 90 }, { w: [3, 3, 3, 3] }, {}], need: m => m.waves >= 9 },
};

function candidates(ch, more) {
  const R = RECIPE[ch.id], shapes = R.shapes(), out = [], seen = new Set(), rnd = E.rngOf('mx-cand:' + ch.id);
  // the first R.cand candidates make the course (stages 1-25, the same as v2 of 2026-12-02); `more` adds candidates for 26-100
  let n = 0;
  for (; out.length < R.cand && n < R.cand * 4; n++) step(n);
  for (const stop = out.length + (more || 0); out.length < stop && n < R.cand * 4 + (more || 0) * 4; n++) step(n);
  return out;
  function step(n) {
    const shape = shapes[Math.floor(rnd() * shapes.length)], tune = R.tunes[n % R.tunes.length];
    const p = E.generate({ diff: ch.diff, shape, seed: `mx-stage2:${ch.id}:${n}`, tune, rounds: 12 });
    if (!p || (!p.meta.ok && !R.okAny) || !E.chain(E.model(p), p.ops, p.given, { pair: !!E.DIFF[ch.diff].pair }).solved) return;
    const m = Q.metrics(p, { unique: false }); if (R.need && !R.need(m)) return;
    if (seen.has(m.code)) return; seen.add(m.code); m.P = p; out.push(m);
  }
}
const q = (a, f) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
function pick(ch, cands) {
  const L = Q.LIMIT, N = PL.COURSE, Ds = cands.filter(m => !m.basic).map(m => m.D);
  const band = RECIPE[ch.id].band, lo = band ? band[0] : q(cands.map(m => m.D), .04), hi = band ? Math.min(band[1], q(Ds, .97)) : q(Ds, .85), span = hi - lo, funCut = q(cands.map(m => m.fun), .3);
  const target = i => { let t = lo + span * Math.pow(i / (N - 1), .95); if (i === 7 || i === 13 || i === 19) t += .12 * span + .7; if (i === 8 || i === 14 || i === 20) t -= .08 * span; return t; };
  const chosen = [], used = new Set();
  for (let i = 0; i < N; i++) {
    const prev = chosen[i - 1];
    let best = null;
    for (const relax of [0, .04, .08, .14]) {
      for (const m of cands) {
        if (used.has(m.code) || m.bad) continue;
        if (m.basic && (i >= L.basicFirst || (prev && prev.basic))) continue;
        if (!m.basic && i === 0 && ch.id === 'first') continue;   // chapter 1 opens with the gentlest kind
        if (i >= 3 && m.fun < funCut - relax * 100) continue;
        if (m.low > (i < 2 ? .3 : .2) + relax) continue;   // not a board full of 1s and 2s
        if (prev && (Q.sameAxes(prev, m) > L.sameAxes || Q.sim(prev, m) > L.neighbourSim + relax)) continue;
        let mx = 0; for (const c of chosen) mx = Math.max(mx, Q.sim(c, m)); if (mx > L.pairSim) continue;
        const novel = (chosen.some(c => c.shape === m.shape) ? 0 : .3) + (chosen.some(c => c.techKey === m.techKey) ? 0 : .2);
        const cost = Math.abs(m.D - target(i)) + 1.5 * (prev ? Q.sim(prev, m) : 0) + 1.2 * Math.max(0, mx - .78) - .004 * m.fun + 2 * m.low - novel;
        if (!best || cost < best.cost) best = { m, cost };
      }
      if (best) break;
    }
    if (!best) throw new Error(`chapter ${ch.id}: nothing fits stage ${i + 1}`);
    if (!uniq(best.m.P)) { best.m.bad = true; i--; continue; }   // never happens with the chain rule; kept as a guard
    best.m.unique = true; chosen.push(best.m); used.add(best.m.code);
  }
  return chosen;
}

// stages 26-100 (2026-12-02 「問題数を爆増」): more practice at the chapter's level — three rounds that each rise from 40 % of the
// band to its top with the same "think a bit" bumps; never too basic; the neighbour rule continues from stage 25
function pickMore(ch, cands, course) {
  const L = Q.LIMIT, N = PL.PER - PL.COURSE, band = RECIPE[ch.id].band, Ds = cands.filter(m => !m.basic).map(m => m.D);
  const lo = band ? band[0] : q(cands.map(m => m.D), .04), hi = band ? Math.min(band[1], q(Ds, .97)) : q(Ds, .85), span = hi - lo, funCut = q(cands.map(m => m.fun), .3);
  const target = j => { const c = j % 25; let t = lo + span * (.4 + .6 * c / 24); if (c === 7 || c === 13 || c === 19) t += .12 * span + .7; if (c === 8 || c === 14 || c === 20) t -= .08 * span; return t; };
  const chosen = course.slice(), used = new Set(course.map(m => m.code));
  for (let j = 0; j < N; j++) {
    const prev = chosen[chosen.length - 1], win = chosen.slice(-25); let best = null;
    for (const relax of [0, .04, .08, .14]) {
      for (const m of cands) {
        if (used.has(m.code) || m.bad || m.basic) continue;
        if (m.fun < funCut - relax * 100 || m.low > .2 + relax) continue;
        if (Q.sameAxes(prev, m) > L.sameAxes || Q.sim(prev, m) > L.neighbourSim + relax) continue;
        let mx = 0; for (const c of win) mx = Math.max(mx, Q.sim(c, m)); if (mx > L.pairSim) continue;
        const novel = (win.some(c => c.shape === m.shape) ? 0 : .3) + (win.some(c => c.techKey === m.techKey) ? 0 : .2);
        const cost = Math.abs(m.D - target(j)) + 1.5 * Q.sim(prev, m) + 1.2 * Math.max(0, mx - .78) - .004 * m.fun + 2 * m.low - novel;
        if (!best || cost < best.cost) best = { m, cost };
      }
      if (best) break;
    }
    if (!best) throw new Error(`chapter ${ch.id}: nothing fits stage ${PL.COURSE + j + 1}`);
    if (!uniq(best.m.P)) { best.m.bad = true; j--; continue; }
    best.m.unique = true; chosen.push(best.m); used.add(best.m.code);
  }
  return chosen.slice(PL.COURSE);
}
const t0 = Date.now(); let bad = 0;
if (ONLY !== 'd') {
  fs.mkdirSync(path.join(OUT, 'stages'), { recursive: true });
  const chapters = PL.CHAPTERS.map(ch => {
    const cands = candidates(ch, RECIPE[ch.id].cand * 3);
    const list = pick(ch, cands.slice(0, RECIPE[ch.id].cand)), more = pickMore(ch, cands, list), r = Q.sequenceReport(list);
    const r2 = Q.sequenceReport(list.concat(more), { curve: false, window: 25 });
    console.log(`  26-${PL.PER}: neighbours mean ${r2.nbMean} max ${r2.nbMax}  basic ${r2.basic}  shapes ${r2.shapes}  fun ${r2.funMean}${r2.viol.length ? '\n  !! ' + r2.viol.join('\n  !! ') : ''}`);
    bad += r2.viol.length;
    fs.writeFileSync(path.join(OUT, 'stages', ch.id + '.json'), JSON.stringify({ v: 3, id: ch.id, list: list.concat(more).map(m => m.code) }));
    console.log(`chapter ${ch.id}: ${cands.length} candidates → 25  neighbours mean ${r.nbMean} max ${r.nbMax}  basic ${r.basic} (run ${r.basicRun})  techniques ${r.techKinds}  shapes ${r.shapes}  rho ${r.rho}  bumps ${r.bumps.join(',')}  fun ${r.funMean}${r.viol.length ? '\n  !! ' + r.viol.join('\n  !! ') : ''}`);
    bad += r.viol.length;
    return list.map(m => m.code);
  });
  fs.writeFileSync(path.join(OUT, 'stages.json'), JSON.stringify({ v: 2, chapters }));
}
if (ONLY !== 's') {
  const days = [], d0 = Date.parse(FROM + 'T00:00:00Z'), last = { e: null, m: null, h: null }, recent = { e: [], m: [], h: [] };
  for (let k = 0; k < DAYS; k++) {
    const ds = new Date(d0 + k * 864e5).toISOString().slice(0, 10);
    if (OLD && OLD.from === FROM && ds <= KEEP && OLD.days[k] && OLD.days[k].every(c => uniq(E.decode(c)))) {
      days.push(OLD.days[k]); ['e', 'm', 'h'].forEach((lv, j) => { last[lv] = Q.metrics(E.decode(OLD.days[k][j]), { unique: false }); recent[lv].push(last[lv].shape); }); continue;
    }
    if (OLD && ds <= KEEP) console.log('replaced (not unique under the strict rule):', ds);
    days.push(['e', 'm', 'h'].map(lv => {
      const [diff, ids] = PL.DAILY[lv], shapes = vars(ids), rnd = E.rngOf(`mx-daily2:${ds}:${lv}`), cs = [];
      for (let n = 0; n < 6 && cs.length < 4; n++) {
        const p = E.generate({ diff, shape: shapes[Math.floor(rnd() * shapes.length)], seed: `mx-daily2:${ds}:${lv}:${n}` });
        if (!p || !p.meta.ok) continue; const m = Q.metrics(p, { unique: false }); if (m.basic) continue; m.P = p; cs.push(m);
      }
      let best = null;
      for (const m of cs) {
        const prev = last[lv], ok = !prev || (Q.sameAxes(prev, m) <= 1 && Q.sim(prev, m) <= Q.LIMIT.neighbourSim);
        const sc = m.fun + (ok ? 100 : 0) - (recent[lv].slice(-3).includes(m.shape) ? 15 : 0);
        if ((!best || sc > best.sc) && uniq(m.P)) best = { m, sc };
      }
      if (!best) throw new Error('no daily ' + ds + lv);
      last[lv] = best.m; recent[lv].push(best.m.shape);
      return best.m.code;
    }));
    if (k % 50 === 49) process.stdout.write(`daily ${k + 1}\n`);
  }
  fs.writeFileSync(path.join(OUT, 'daily.json'), JSON.stringify({ v: 1, from: FROM, days }));
}
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s, problems: ${bad}`);
process.exit(bad ? 1 : 0);
