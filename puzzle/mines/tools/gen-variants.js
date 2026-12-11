/* はちみつスイーパー 変わり種 — the boards of the variant sets (mines/variants.json). The rules are the ones that passed
   tools/var-eval.js (score ≥ 70: far 遠見の花 · line 光の道; prank いたずら数字 passed too but was taken out 2026-12-08: a number that may be one off can't be read in a straight line), each with its best setting there.
   A set is 30 boards in three sizes (10 each, small → large). Each size: a pool five times as big (claude/puzzle-fun-score.md: 3× or more);
   the first size takes boards spread from the gentlest to the middle of its pool (all use the rule three times or more: they teach it), the others the boards with the
   most "I see!" moments (the rule and two clues or more), and each size is ordered easy → hard. Every board is solved by
   variant.js's solver from its start, without a guess. node mines/tools/gen-variants.js */
'use strict';
const path = require('path'), fs = require('fs');
const E = require('../engine.js'), V = require('../variant.js');
const SETS = [
  { k: 'far', o: { rate: .22 }, dens: 1 },
  { k: 'line', o: { rate: .28 }, dens: 1.25 },
  // second round (2026-12-08): ring ドーナツ 85 · axis てんびん 80 · star ほしの目 79 (wall 66 · pot 60 · fan 56 · rows 44 did not pass)
  { k: 'ring', o: { rate: .22 }, dens: 1 },
  { k: 'axis', o: { rate: .28 }, dens: 1.25 },
  // third round (2026-12-08, ユーザーが選んだ案): つながり／ばらばら — a number still counts its six cells; a mark adds how its bees sit.
  // The marks are put where they are the key (variant.js o.place), plus a few more; denser boards for the later sizes.
  // (star ほし 79 was taken out: a number that counts 26 cells on average is too much to trace)
  { k: 'shape', o: { rate: .25, place: 1 }, dens: [1.5, 1.75, 2], minSp: 2 },
  // (2026-12-10 ユーザー「ミックスのコースは作れますか」) ミックス: the five rules' cells on one board (each marked cell takes one at
  // random; the shape marks also go where they are the key, as in ならび)
  // (同日 ユーザー「2つだけとか3つとかで難易度幅を。5つは最難関扱い」) its chapters by the number of rules on a board: each board takes
  // kr of the five (the combinations in turn, so a chapter meets them all), and every rule it takes shows on it
  { k: 'mix', o: { rate: .26, place: 1, mix: ['far', 'line', 'ring', 'axis', 'shape'] }, dens: 1.25,
    chs: [{ z: 1, kr: 2, w: 8, h: 11, n: 13 }, { z: 2, kr: 2, w: 9, h: 13, n: 20 }, { z: 3, kr: 3, w: 9, h: 13, n: 20 }, { z: 4, kr: 3, w: 10, h: 15, n: 28 },
      { z: 5, kr: 4, w: 10, h: 15, n: 28 }, { z: 6, kr: 5, w: 10, h: 17, n: 40, hard: 1 }] },
];
const SIZES = [{ w: 8, h: 11, n: 13 }, { w: 9, h: 13, n: 20 }, { w: 10, h: 15, n: 28 }];
// (2026-12-10 ユーザー「問題数が少ないので拡充。中間の難しさでも厚みを出して良い。これ以上難しくならないなら打ち切り」) three more
// chapters a course, generated with their own seeds after the first three (those stay byte for byte: their records are kept):
// z 4 between the small and the middle nest, z 5 between the middle and the large, z 6 the hardest (10×17) — kept only where its
// boards are clearly harder than the large nest's (median D ≥ 1.1×), otherwise the rule has reached its limit and gets no z 6.
// n: the bees before the rule's density; for z 6 the density that still builds (line · axis fail to build above ~50 on 10×17)
const MORE = [{ z: 4, w: 9, h: 12, n: 17 }, { z: 5, w: 10, h: 14, n: 24 }, { z: 6, w: 10, h: 17, n: { far: 40, line: 50, ring: 52, axis: 50, shape: 56, mix: 50 }, hard: 1 }];
const MORE_WH = { far: { w: 10, h: 15 } };   // ひまわり: 10×17 builds slowly and no harder than 10×15 with more bees
const ORDER = [1, 4, 2, 5, 3, 6];   // the chapters as they show: by difficulty
const PER = 10, POOL = 5;
// (2026-12-10 ユーザー「1コース20面を目標に」) ten more boards a chapter, after its ten (those and their records stay): their own seeds
// (mines-var:4:), the same size and rules, from the chapter's middle difficulty up (median D or more), the ones where the rule
// matters most; ミックス keeps its combinations in turn. A chapter's boards: s[a…a+9] then s[b…b+9] (ch: [z, a, b])
const EXTRA = 10;
const med = a => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };
function buildSet(S) {
  const list = [], dOf = {};
  const prm = {};
  const gen = (Z, zi, pre, nn, hard, kr, raw) => {
    const pool = [], all = S.o.mix, combos = [];
    if (kr) (function walk(a, from) { if (a.length === kr) { combos.push(a); return; } for (let q = from; q < all.length; q++) walk(a.concat(all[q]), q + 1); })([], 0);
    for (let k = 0; pool.length < PER * POOL && k < PER * POOL * 6; k++) {
      const sub = kr ? combos[k % combos.length] : null;
      const P = V.generate(Object.assign({ v: S.k, g: 'c', seed: E.hash(pre + S.k + ':' + zi + ':' + k), tries: 8, maxTech: 4, keys: !!S.o.place }, Z, S.o, { n: nn }, sub ? { mix: sub } : {}));
      if (!P) continue;
      if (sub) { const has = new Set(); for (let i = 0; i < P.N; i++) if (P.mk[i]) has.add(P.mk[i] >= 10 ? 'shape' : { 3: 'far', 5: 'line', 7: 'axis', 8: 'ring' }[P.mk[i]]); if (sub.some(x => !has.has(x)) || has.size !== sub.length) continue; }
      const r = P.r, aha = r.steps.filter(s => (s.sp && s.tech >= 2) || s.key).length,   // (shape marks: the moments the mark is the key)
        hard = r.steps.filter(s => s.tech >= 2).length;
      if (r.sp < (S.minSp || 3)) continue;
      pool.push({ P, r, aha, D: E.metrics(P, r).D, fun: aha * 3 + r.sp / Math.max(1, r.steps.length) * 10 + hard, cb: sub ? sub.join('+') : '' });
    }
    if (raw) return pool;
    // ミックス: the combinations in turn (the best of each, so no pair of rules takes the chapter over); its first chapter takes the
    // gentler half of each combination's boards
    if (kr && kr < all.length) {
      const by = new Map(); pool.filter(x => zi === 1 || x.aha >= 1).forEach(x => { if (!by.has(x.cb)) by.set(x.cb, []); by.get(x.cb).push(x); });
      const qs = [...by.values()].map(A => zi === 1 ? A.sort((a, b) => a.D - b.D).slice(0, Math.max(1, Math.ceil(A.length * .6))).sort((a, b) => b.fun - a.fun) : A.sort((a, b) => b.fun - a.fun));
      const pick = []; for (let q = 0; pick.length < PER && qs.some(A => A.length); q = (q + 1) % qs.length) if (qs[q].length) pick.push(qs[q].shift());
      if (pick.length < PER) throw new Error('not enough boards mix z' + zi);
      return pick.sort((a, b) => a.D - b.D);
    }
    // the first size: boards spread evenly from the gentlest to the middle of the pool (a ramp into the rule, not ten of the easiest);
    // the hardest chapter: the hardest boards of its pool among those where the rule is the key twice or more (not just a big board)
    const pick = (hard ? pool.filter(x => x.aha >= 2).sort((a, b) => b.D - a.D).slice(0, PER) : zi === 0 ? (A => Array.from({ length: PER }, (_, q) => A[Math.round(q * (A.length * .6 - 1) / (PER - 1))]))(pool.sort((a, b) => a.D - b.D)) : pool.sort((a, b) => b.fun - a.fun).slice(0, PER)).sort((a, b) => a.D - b.D);
    if (hard && pick.length < PER) return null;   // the hardest chapter: too few boards where the rule is the key — the limit
    if (pick.length < PER) throw new Error('not enough boards ' + S.k + ' ' + zi + ': ' + pick.length);
    return pick;
  };
  // the ten more of a chapter (EXTRA): returns where they start in the list
  const more = z => {
    const p = prm[z], pool = gen(p.Z, p.zi, 'mines-var:4:', p.nn, p.hard, p.kr, true), m = med(dOf[z]), minA = p.hard ? 2 : z === 1 ? 0 : 1;
    const fit = pool.filter(x => x.aha >= minA), up = fit.filter(x => x.D >= m);
    let pick;
    if (p.kr && p.kr < S.o.mix.length) {
      const by = new Map(); up.forEach(x => { if (!by.has(x.cb)) by.set(x.cb, []); by.get(x.cb).push(x); });
      const qs = [...by.values()].map(A => A.sort((a, b) => b.fun - a.fun)); pick = [];
      for (let q = 0; pick.length < EXTRA && qs.some(A => A.length); q = (q + 1) % qs.length) if (qs[q].length) pick.push(qs[q].shift());
    } else pick = up.sort((a, b) => b.fun - a.fun).slice(0, EXTRA);
    // too few from the middle up: the hardest of the rest
    if (pick.length < EXTRA) pick = pick.concat(fit.filter(x => !pick.includes(x)).sort((a, b) => b.D - a.D).slice(0, EXTRA - pick.length));
    if (pick.length < EXTRA) throw new Error('not enough extra boards ' + S.k + ' z' + z + ': ' + pick.length);
    pick.sort((a, b) => a.D - b.D);
    const at = list.length; put(pick, z + '+'); return at;
  };
  const put = (pick, z) => {
    if (!dOf[z]) dOf[z] = pick.map(x => x.D);
    pick.forEach(x => { const P = x.P; P.d = x.D; P.tm = Math.round(E.parTime(P, x.r) / 100); P.id = 'v:' + S.k + ':' + (list.length + 1); const J = V.pack(P); delete J.c; J.c = x.r.clicks; list.push(J); });
    console.error(S.k, 'z' + z, 'D', pick.map(x => x.D).join(' '), 'aha', pick.map(x => x.aha).join(' '));
  };
  if (S.chs) {   // ミックス: its own chapters, in order
    S.chs.forEach(C => { prm[C.z] = { Z: { w: C.w, h: C.h }, zi: C.z, nn: Math.round(C.n * S.dens), hard: C.hard, kr: C.kr }; const pick = gen({ w: C.w, h: C.h }, C.z, 'mines-var:3:', Math.round(C.n * S.dens), C.hard, C.kr); if (!pick) throw new Error('mix z' + C.z + ': too few boards'); put(pick, C.z); });
    const ch = S.chs.map((C, q) => [C.z, q * PER]); ch.forEach(c => c.push(more(c[0])));
    list.forEach(J => { const P = V.parse(J), r = V.solveFrom(P); if (!r.ok) throw new Error('unsolvable ' + J.id); });
    return { k: S.k, s: list, ch };
  }
  SIZES.forEach((Z, zi) => { const nn = Math.round(Z.n * (Array.isArray(S.dens) ? S.dens[zi] : S.dens)); prm[zi + 1] = { Z, zi, nn }; put(gen(Z, zi, 'mines-var:1:', nn), zi + 1); });
  const ch = [[1, 0], [2, 10], [3, 20]];
  for (const M of MORE) {
    const Z = Object.assign({ w: M.w, h: M.h }, M.hard && MORE_WH[S.k] || {}), nn = typeof M.n === 'object' ? M.n[S.k] : Math.round(M.n * (Array.isArray(S.dens) ? S.dens[1] : S.dens));
    const pick = gen(Z, M.z, 'mines-var:2:', nn, M.hard);
    if (M.hard && !pick) { console.error(S.k, 'z6: too few boards where the rule is the key — the limit'); continue; }
    if (M.hard && med(pick.map(x => x.D)) < med(dOf[3]) * 1.1) { console.error(S.k, 'z6 not harder: median', med(pick.map(x => x.D)), 'vs', med(dOf[3]), '— the limit'); continue; }
    prm[M.z] = { Z, zi: M.z, nn, hard: M.hard }; ch.push([M.z, list.length]); put(pick, M.z);
  }
  ch.forEach(c => c.push(more(c[0])));
  // every board again from its packed form: solvable without a guess, the same rule steps
  list.forEach(J => { const P = V.parse(J), r = V.solveFrom(P); if (!r.ok) throw new Error('unsolvable ' + J.id); });
  // ch: the chapters in the order they show, [z, the index of their first board in s]
  return { k: S.k, s: list, ch: ORDER.map(z => ch.find(c => c[0] === z)).filter(Boolean) };
}
// one process a rule (the big boards take minutes): node gen-variants.js --one <rule> prints the set as JSON
if (process.argv[2] === '--one') { process.stdout.write(JSON.stringify(buildSet(SETS.find(S => S.k === process.argv[3])))); return; }
const kids = SETS.map(S => new Promise((ok, no) => { const c = require('child_process').spawn(process.execPath, [__filename, '--one', S.k], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => code ? no(new Error(S.k + ' failed')) : ok(JSON.parse(b))); }));
Promise.all(kids).then(sets => {
const out = { v: 1, sets };
fs.writeFileSync(path.join(__dirname, '..', 'variants.json'), JSON.stringify(out) + '\n');
console.log('variants.json', out.sets.map(S => S.k + ' ' + S.s.length).join(', '), fs.statSync(path.join(__dirname, '..', 'variants.json')).size, 'bytes');
});
