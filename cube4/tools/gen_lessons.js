// 立体四目並べ — レッスン generator: node cube4/tools/gen_lessons.js [out]
// 8 lessons, each: 導入 (say pages, the board marked) → 準備 (a warm-up question, no points) → 本番 (scored questions; 20 points,
// 75 to pass). Every question's set of right answers is the engine's own (ok = every cell that does what the question asks),
// so another cell that also works is right too. Positions are built (the line or the threat placed, the rest scattered) and
// checked: legal piece counts, no line finished, exactly the threats the question is about.
// Texts: cube4/lessons-tx.json (14 languages; ja / en written here first — the guide キューピヨ's voice).
'use strict';
const fs = require('fs');
const E = require('../engine.js');
const OUT = process.argv[2] || __dirname + '/../lessons.json';
const TXF = __dirname + '/../lessons-tx.json';
const r = E.rng('cube4-lessons-v1');
const G4 = E.geo(4), N = 64, idx = (x, y, z) => x + 4 * y + 16 * z;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const lineOf = pred => shuffle(G4.lines.map((l, i) => ({ l, i })).filter(({ l }) => pred(l)));
const STRONG = [...Array(64).keys()].filter(c => G4.deg[c] === 7);
// a position: side a to move, a's stones A and the other's B (counts made legal by random extras), moves interleaved
function build(z, a, A, B, extra, check) {
  for (let tries = 0; tries < 6000; tries++) {
    const b = new Int8Array(N), Aa = A.slice(), Bb = B.slice();
    Aa.forEach(c => { b[c] = a; }); Bb.forEach(c => { b[c] = 3 - a; });
    // a to move: the first player has as many as the second (a = 1) or one more (a = 2)
    const t = Math.max(extra + Math.floor(r() * 3), Aa.length, Bb.length - (a === 2 ? 1 : 0)), fA = t, fB = t + (a === 2 ? 1 : 0);
    const free = shuffle([...Array(N).keys()].filter(c => !b[c])); let k = 0;
    while (Aa.length < fA) { const c = free[k++]; b[c] = a; Aa.push(c); }
    while (Bb.length < fB) { const c = free[k++]; b[c] = 3 - a; Bb.push(c); }
    const P1 = a === 1 ? Aa : Bb, P2 = a === 1 ? Bb : Aa, m = [];
    for (let i = 0; i < P1.length; i++) { m.push(P1[i]); if (i < P2.length) m.push(P2[i]); }
    const pos = E.Pos.from(z, m); if (pos.mv.length !== m.length || pos.over() || pos.side() !== a) continue;
    if (check(pos)) return m;
  }
  throw new Error('no position');
}
const same = (x, y) => x.length === y.length && x.every(v => y.includes(v));
// a's line of three with the fourth open, and nothing else threatening
function finishQ(pred) { const L = lineOf(pred)[0].l.cells, hole = L[Math.floor(r() * 4)], A = L.filter(c => c !== hole); const m = build(1, 1, A, [], 5, p => same(p.threats(1, true), [hole]) && !p.threats(2, true).length); return { m, ok: [hole] }; }
function blockQ(pred) { const L = lineOf(pred)[0].l.cells, hole = L[Math.floor(r() * 4)], B = L.filter(c => c !== hole); const m = build(1, 1, [], B, 5, p => same(p.threats(2, true), [hole]) && !p.threats(1, true).length); return { m, ok: [hole] }; }
// a double threat in one move (the puzzles' 3-move ones: every first move that makes two threats at once)
function doubleQ(lim) {
  for (let t = 0; t < 400; t++) {
    const pos = new E.Pos(1); const la = 5 + Math.floor(r() * 4);
    while (!pos.over() && pos.ply < 30) {
      const a = pos.side();
      if (pos.ply >= 8 && !pos.threats(a, true).length && !pos.threats(3 - a, true).length) {
        const ok = []; let thr = 0; for (const c of pos.moves()) { pos.play(c); const T = pos.threats(a, true).length; pos.undo(); if (T >= 2) ok.push(c); if (T >= 1) thr++; }
        if (ok.length >= 1 && ok.length <= lim && thr >= 4) return { m: pos.mv.slice(), ok };
      }
      pos.play(E.think(pos, { level: la, rnd: r }).move);
    }
  }
  throw new Error('no double');
}
// a threat chain: every first move that still wins within L of one's moves
function chainQ(L) {
  for (let t = 0; t < 600; t++) {
    const pos = new E.Pos(1); const la = 5 + Math.floor(r() * 4);
    while (!pos.over() && pos.ply < 32) {
      const a = pos.side();
      if (pos.ply >= 8 && !pos.threats(a, true).length && !pos.threats(3 - a, true).length && E.vcf(pos, a, L, 30000) === L && !E.vcf(pos, a, L - 1, 30000)) {
        const ok = []; for (const c of pos.moves()) { pos.play(c); const T = pos.threats(a, true); let w = false; if (T.length >= 2) w = true; else if (T.length === 1) { pos.play(T[0]); w = pos.win !== 3 - a && E.vcf(pos, a, L - 1, 30000) > 0; pos.undo(); } pos.undo(); if (w) ok.push(c); }
        if (ok.length >= 1 && ok.length <= 2) return { m: pos.mv.slice(), ok, s: E.vcfPath(pos, a, L, 60000) };
      }
      pos.play(E.think(pos, { level: la, rnd: r }).move);
    }
  }
  throw new Error('no chain');
}
// the other side has a threat chain: every move after which it has none (and no threat is left open)
function defendQ() {
  for (let t = 0; t < 600; t++) {
    const pos = new E.Pos(1); const la = 5 + Math.floor(r() * 4);
    while (!pos.over() && pos.ply < 30) {
      const a = pos.side(), q = 3 - a;
      if (pos.ply >= 8 && !pos.threats(a, true).length && !pos.threats(q, true).length && !E.vcf(pos, a, 6, 20000)) {
        pos.sw ^= 1; const v = E.vcf(pos, q, 3, 20000); pos.sw ^= 1;
        if (v === 2 || v === 3) {
          const ok = []; for (const c of pos.moves()) { pos.play(c); const bad = pos.threats(q, true).length > 0 || E.vcf(pos, q, 6, 20000) > 0; pos.undo(); if (!bad) ok.push(c); }
          if (ok.length >= 1 && ok.length <= 4) return { m: pos.mv.slice(), ok };
        }
      }
      pos.play(E.think(pos, { level: la, rnd: r }).move);
    }
  }
  throw new Error('no defence');
}
// a strong cell (7 lines) in an early position
function strongQ() { const m = build(1, 1, [], [], 2, p => STRONG.some(c => !p.b[c]) && !p.threats(1, true).length && !p.threats(2, true).length); const p = E.Pos.from(1, m); return { m, ok: STRONG.filter(c => !p.b[c]) }; }
// gravity: (a) block a threat that can be played now; (b) the cell under the other's threat — every move but that one is fine
function gravBlockQ() { for (let t = 0; t < 3000; t++) { const pos = new E.Pos(2); const la = 4 + Math.floor(r() * 4); while (!pos.over() && pos.ply < 30) { const a = pos.side(), T = pos.threats(3 - a, true); if (pos.ply >= 8 && T.length === 1 && !pos.threats(a, true).length && pos.threats(3 - a, false).length === 1) return { m: pos.mv.slice(), ok: T }; pos.play(E.think(pos, { level: la, rnd: r }).move); } } throw new Error('no grav block'); }
function gravUnderQ() {
  for (let t = 0; t < 4000; t++) {
    const pos = new E.Pos(2); const la = 4 + Math.floor(r() * 4);
    while (!pos.over() && pos.ply < 34) {
      const a = pos.side(), q = 3 - a;
      if (pos.ply >= 8 && !pos.threats(a, true).length && !pos.threats(q, true).length) {
        const ok = [], badM = []; for (const c of pos.moves()) { pos.play(c); const l = pos.threats(q, true).length > 0; pos.undo(); (l ? badM : ok).push(c); }
        if (badM.length === 1 && ok.length >= 3) return { m: pos.mv.slice(), ok, bad: badM };
      }
      pos.play(E.think(pos, { level: la, rnd: r }).move);
    }
  }
  throw new Error('no grav under');
}
const K = l => l.d[2] === 0;   // inside one layer
const L = [];
// 1 ラインの種類
{ const a = finishQ(l => l.kind === 1 && K(l)), b = finishQ(l => l.kind === 1 && !K(l)), c = finishQ(l => l.kind === 2 && !K(l)), d = finishQ(l => l.kind === 3);
  const sh = { line: lineOf(l => l.kind === 1 && K(l))[0].l.cells }, sv = { line: lineOf(l => l.kind === 1 && !K(l))[0].l.cells }, sd = { line: lineOf(l => l.kind === 2 && !K(l))[0].l.cells }, s3 = { line: lineOf(l => l.kind === 3)[0].l.cells };
  L.push({ id: 'lines', z: 1, steps: [
    { kind: 'say', t: 'lines.s1', m: [], line: sh.line }, { kind: 'say', t: 'lines.s2', m: [], line: sv.line }, { kind: 'say', t: 'lines.s3', m: [], line: sd.line }, { kind: 'say', t: 'lines.s4', m: [], line: s3.line },
    { kind: 'q', free: true, t: 'lines.w', task: 'task.win', m: a.m, ok: a.ok, done: 'lines.wd' },
    { kind: 'q', t: 'lines.q1', task: 'task.win', m: b.m, ok: b.ok, done: 'lines.d1', h1: 'lines.h1' },
    { kind: 'q', t: 'lines.q2', task: 'task.win', m: c.m, ok: c.ok, done: 'lines.d2', h1: 'lines.h2' },
    { kind: 'q', t: 'lines.q3', task: 'task.win', m: d.m, ok: d.ok, done: 'lines.d3', h1: 'lines.h3' } ] }); }
// 2 リーチを止める
{ const w = blockQ(l => l.kind === 1 && K(l)), q1 = blockQ(l => l.kind === 1 && !K(l)), q2 = blockQ(l => l.kind === 2 && !K(l)), q3 = blockQ(l => l.kind === 3);
  L.push({ id: 'block', z: 1, steps: [
    { kind: 'say', t: 'block.s1', m: w.m, mk: [] },
    { kind: 'q', free: true, t: 'block.w', task: 'task.block', m: w.m, ok: w.ok, done: 'block.wd' },
    { kind: 'q', t: 'block.q1', task: 'task.block', m: q1.m, ok: q1.ok, done: 'block.d', h1: 'block.h' },
    { kind: 'q', t: 'block.q2', task: 'task.block', m: q2.m, ok: q2.ok, done: 'block.d', h1: 'block.h' },
    { kind: 'q', t: 'block.q3', task: 'task.block', m: q3.m, ok: q3.ok, done: 'block.d3', h1: 'block.h' } ] }); }
// 3 強いマス
{ const a = strongQ(), b = strongQ(), c = strongQ();
  L.push({ id: 'strong', z: 1, steps: [
    { kind: 'say', t: 'strong.s1', m: [], mk: STRONG.filter(c => [0, 3, 12, 15, 48, 51, 60, 63].includes(c)) },
    { kind: 'say', t: 'strong.s2', m: [], mk: STRONG.filter(c => ![0, 3, 12, 15, 48, 51, 60, 63].includes(c)) },
    { kind: 'q', free: true, t: 'strong.w', task: 'task.strong', m: a.m, ok: a.ok, done: 'strong.wd' },
    { kind: 'q', t: 'strong.q1', task: 'task.strong', m: b.m, ok: b.ok, done: 'strong.d', h1: 'strong.h' },
    { kind: 'q', t: 'strong.q2', task: 'task.strong', m: c.m, ok: c.ok, done: 'strong.d', h1: 'strong.h' } ] }); }
// 4 ダブルリーチ
{ const w = doubleQ(4), a = doubleQ(2), b = doubleQ(2), c = doubleQ(1);
  L.push({ id: 'double', z: 1, steps: [
    { kind: 'say', t: 'double.s1', m: w.m, mk: w.ok },
    { kind: 'q', free: true, t: 'double.w', task: 'task.double', m: w.m, ok: w.ok, goal: 'double', done: 'double.wd' },
    { kind: 'q', t: 'double.q', task: 'task.double', m: a.m, ok: a.ok, goal: 'double', done: 'double.d', h1: 'double.h' },
    { kind: 'q', t: 'double.q', task: 'task.double', m: b.m, ok: b.ok, goal: 'double', done: 'double.d', h1: 'double.h' },
    { kind: 'q', t: 'double.q', task: 'task.double', m: c.m, ok: c.ok, goal: 'double', done: 'double.d', h1: 'double.h' } ] }); }
// 5 見えにくいライン（段をまたぐリーチ）
{ const w = blockQ(l => l.kind === 2 && !K(l)), a = blockQ(l => l.kind === 3), b = blockQ(l => l.kind === 2 && !K(l)), c = blockQ(l => l.kind === 3);
  L.push({ id: 'hidden', z: 1, steps: [
    { kind: 'say', t: 'hidden.s1', m: w.m, mk: [] },
    { kind: 'q', free: true, t: 'hidden.w', task: 'task.block', m: w.m, ok: w.ok, done: 'hidden.wd' },
    { kind: 'q', t: 'hidden.q', task: 'task.block', m: a.m, ok: a.ok, done: 'hidden.d', h1: 'hidden.h' },
    { kind: 'q', t: 'hidden.q', task: 'task.block', m: b.m, ok: b.ok, done: 'hidden.d', h1: 'hidden.h' },
    { kind: 'q', t: 'hidden.q', task: 'task.block', m: c.m, ok: c.ok, done: 'hidden.d', h1: 'hidden.h' } ] }); }
// 6 連続リーチ
{ const w = chainQ(3), a = chainQ(3), b = chainQ(3), c = chainQ(4);
  L.push({ id: 'chain', z: 1, steps: [
    { kind: 'say', t: 'chain.s1', m: w.m, mk: [] },
    { kind: 'q', free: true, t: 'chain.w', task: 'task.chain', m: w.m, ok: w.ok, done: 'chain.wd', h1: 'chain.h' },
    { kind: 'q', t: 'chain.q', task: 'task.chain', m: a.m, ok: a.ok, done: 'chain.d', h1: 'chain.h' },
    { kind: 'q', t: 'chain.q', task: 'task.chain', m: b.m, ok: b.ok, done: 'chain.d', h1: 'chain.h' },
    { kind: 'q', t: 'chain.q4', task: 'task.chain', m: c.m, ok: c.ok, done: 'chain.d', h1: 'chain.h' } ] }); }
// 7 守りの先読み
{ const w = defendQ(), a = defendQ(), b = defendQ();
  L.push({ id: 'defend', z: 1, steps: [
    { kind: 'say', t: 'defend.s1', m: w.m, mk: [] },
    { kind: 'q', free: true, t: 'defend.w', task: 'task.defend', m: w.m, ok: w.ok, done: 'defend.wd', h1: 'defend.h' },
    { kind: 'q', t: 'defend.q', task: 'task.defend', m: a.m, ok: a.ok, done: 'defend.d', h1: 'defend.h' },
    { kind: 'q', t: 'defend.q', task: 'task.defend', m: b.m, ok: b.ok, done: 'defend.d', h1: 'defend.h' } ] }); }
// 8 重力あり
{ const w = gravBlockQ(), a = gravUnderQ(), b = gravUnderQ();
  L.push({ id: 'gravity', z: 2, steps: [
    { kind: 'say', t: 'grav.s1', m: [], mk: [] },
    { kind: 'q', free: true, t: 'grav.w', task: 'task.block', m: w.m, ok: w.ok, done: 'grav.wd' },
    { kind: 'say', t: 'grav.s2', m: a.m, mk: a.bad },
    { kind: 'q', t: 'grav.q', task: 'task.safe', m: a.m, ok: a.ok, done: 'grav.d', h1: 'grav.h', ng: 'grav.ng' },
    { kind: 'q', t: 'grav.q', task: 'task.safe', m: b.m, ok: b.ok, done: 'grav.d', h1: 'grav.h', ng: 'grav.ng' } ] }); }
L.forEach(l => { l.name = l.id + '.name'; l.desc = l.id + '.desc'; });
const text = JSON.parse(fs.readFileSync(TXF, 'utf8'));
// every key used is there in ja and en
const keys = new Set(); L.forEach(l => { keys.add(l.name); keys.add(l.desc); l.steps.forEach(s => ['t', 'task', 'done', 'h1', 'ng'].forEach(k => s[k] && keys.add(s[k]))); });
for (const lang of Object.keys(text)) for (const k of keys) if (text[lang][k] == null) console.log('missing', lang, k);
fs.writeFileSync(OUT, JSON.stringify({ v: 1, lessons: L, text }));
console.log(L.length, 'lessons,', L.reduce((a, l) => a + l.steps.filter(s => s.kind === 'q' && !s.free).length, 0), 'questions →', OUT);
