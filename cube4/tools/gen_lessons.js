// 立体四目並べ — レッスン generator: node cube4/tools/gen_lessons.js [out]
// The game of the 16 posts (gravity). 8 lessons, each: 導入 (say pages, the board marked) → 準備 (a warm-up question, no points) →
// 本番 (scored questions; 20 points, 75 to pass). Every question's set of right answers is the engine's own (ok = every post that
// does what the question asks — a post is the cell its bead lands in), so another answer that also works is right too.
// Positions come from AI games (seeded) and are checked: legal, no line finished, exactly the threats the question is about.
// Texts: cube4/lessons-tx.json (14 languages; the guide キューピヨ's voice).
'use strict';
const fs = require('fs');
const E = require('../engine.js');
const OUT = process.argv[2] || __dirname + '/../lessons.json';
const TXF = __dirname + '/../lessons-tx.json';
const r = E.rng('cube4-grav-lessons-v1');
const G = E.geo();
// play AI games (random levels) and return the first position where test(pos) gives an answer
function find(test, opt) {
  const o = opt || {};
  for (let t = 0; t < (o.tries || 4000); t++) {
    const pos = new E.Pos(); const la = (o.lo || 3) + Math.floor(r() * (o.span || 6)), lb = (o.lo || 3) + Math.floor(r() * (o.span || 6));
    const nr = Math.floor(r() * 4); for (let i = 0; i < nr; i++) { const L = pos.moves(); pos.play(L[Math.floor(r() * L.length)]); }
    while (!pos.over() && pos.ply < (o.maxPly || 40)) {
      if (pos.ply >= (o.minPly || 6)) { const q = test(pos); if (q) { process.stderr.write((o.name || '?') + '@' + t + ' '); return Object.assign({ m: pos.mv.slice() }, q); } }
      pos.play(E.think(pos, { level: pos.side() === 1 ? la : lb, rnd: r }).move);
    }
  }
  throw new Error('no position: ' + (o.name || ''));
}
const quiet = (pos, a) => !pos.threats(a, true).length && !pos.threats(3 - a, true).length;
// the line kind of p's threat at cell c (1 a row of a level · 2 a post · 3 a level's diagonal · 4 a slant across levels · 5 a long diagonal)
function threatKinds(pos, p, c) { const out = []; for (let o = G.CLo[c]; o < G.CLo[c + 1]; o++) { const li = G.CL[o]; if (pos.c[p][li] === 3 && !pos.c[3 - p][li]) out.push(G.lines[li].kind); } return out; }
const threatKind = (pos, p, c) => { const k = threatKinds(pos, p, c); return k.length === 1 ? k[0] : 0; };
// win now: exactly one playable threat of a, of line kind k; the other has none
const finishQ = k => find(pos => { const a = pos.side(), T = pos.threats(a, true); if (T.length === 1 && !pos.threats(3 - a, true).length && threatKind(pos, a, T[0]) === k && pos.threats(a, false).length <= 2) return { ok: T }; return null; }, { name: 'finish' + k, lo: 1, span: 4 });
const blockQ = k => find(pos => { const a = pos.side(), q = 3 - a, T = pos.threats(q, true); if (T.length === 1 && !pos.threats(a, true).length && threatKind(pos, q, T[0]) === k) return { ok: T }; return null; }, { name: 'block' + k, lo: 1, span: 4 });
// the cell under the other's threat: every move that does not hand it the win (one or two posts are poison)
const safeQ = () => find(pos => { const a = pos.side(), q = 3 - a; if (!quiet(pos, a)) return null; const ok = [], bad = []; for (const c of pos.moves()) { pos.play(c); (pos.threats(q, true).length ? bad : ok).push(c); pos.undo(); } if (bad.length >= 1 && bad.length <= 2 && ok.length >= 3) return { ok, bad }; return null; }, { name: 'safe', lo: 4 });
// a double threat now (two cells a bead can take at once)
const doubleQ = lim => find(pos => { const a = pos.side(), q = 3 - a; if (!quiet(pos, a)) return null; const ok = []; let thr = 0; for (const c of pos.moves()) { pos.play(c); const T = pos.threats(a, true).length, bad = pos.threats(q, true).length; pos.undo(); if (T >= 2 && !bad) ok.push(c); if (T >= 1) thr++; } if (ok.length >= 1 && ok.length <= lim && thr >= 3) return { ok }; return null; }, { name: 'double' });
// a stacked threat: after the move a has a threat t a bead can take now and another of its own right above t (t + 16)
function stackWin(pos, a) { const T = pos.threats(a, true), all = pos.threats(a, false); return T.some(t => t < 48 && all.includes(t + 16)); }
const stackQ = lim => find(pos => { const a = pos.side(), q = 3 - a; if (!quiet(pos, a)) return null; const ok = [], dbl = []; for (const c of pos.moves()) { pos.play(c); if (!pos.threats(q, true).length) { if (pos.threats(a, true).length >= 2) dbl.push(c); else if (stackWin(pos, a)) ok.push(c); } pos.undo(); } if (ok.length >= 1 && ok.length <= lim && !dbl.length) return { ok }; return null; }, { name: 'stack', tries: 8000 });
// a threat chain: every first move that still wins within L of one's moves
function chainOk(pos, a, L) { const ok = []; for (const c of pos.moves()) { pos.play(c); let w = false; if (pos.win === a) w = true; else if (!pos.threats(3 - a, true).length) { const T = pos.threats(a, true); if (T.length >= 2) w = true; else if (T.length === 1) { pos.play(T[0]); w = pos.win !== 3 - a && E.vcf(pos, a, L - 1, 30000) > 0; pos.undo(); } } pos.undo(); if (w) ok.push(c); } return ok; }
const chainQ = L => find(pos => { const a = pos.side(); if (!quiet(pos, a) || E.vcf(pos, a, L, 30000) !== L) return null; const ok = chainOk(pos, a, L); if (ok.length >= 1 && ok.length <= 2) return { ok }; return null; }, { name: 'chain' + L, tries: 6000 });
// the levels: a threat waiting higher up on one's own level (the first player: 1st and 3rd, the second: 2nd and 4th)
function newGood(pos, a, before) { return pos.threats(a, false).filter(c => !before.includes(c) && !pos.legal(c) && E.goodZ(a, c >> 4)); }
const levelQ = () => find(pos => { const a = pos.side(), q = 3 - a; if (!quiet(pos, a)) return null; const before = pos.threats(a, false), ok = []; let other = 0; for (const c of pos.moves()) { pos.play(c); if (!pos.threats(q, true).length && !pos.threats(a, true).length) { if (newGood(pos, a, before).length) ok.push(c); else if (pos.threats(a, false).length > before.length) other++; } pos.undo(); } if (ok.length >= 1 && ok.length <= 2 && other >= 1) return { ok }; return null; }, { name: 'level', tries: 8000, minPly: 10 });
// the other side threatens a chain: every move after which it has no chain (4 moves) and no threat a bead can take
const defendOk = pos => { const q = 3 - pos.side(); return pos.moves().filter(c => { pos.play(c); const bad = pos.threats(q, true).length > 0 || E.vcf(pos, q, 4, 20000) > 0; pos.undo(); return !bad; }); };
const defendQ = () => find(pos => { const a = pos.side(); if (!quiet(pos, a) || E.vcf(pos, a, 6, 20000)) return null; const ok = defendOk(pos); if (ok.length >= 1 && ok.length <= 3 && pos.moves().length - ok.length >= 6) return { ok }; return null; }, { name: 'defend', tries: 8000, minPly: 8 });

const LS = [];
// 1 4つの並べ方: 段の上の列 · 柱 · 段をまたぐ斜め · 立方体の対角線
{ const ex = k => G.lines.find(l => l.kind === k).cells;
  const w = finishQ(1), a = finishQ(2), b = finishQ(4), c = finishQ(3);
  LS.push({ id: 'lines', steps: [
    { kind: 'say', t: 'lines.s1', m: [], line: ex(1) }, { kind: 'say', t: 'lines.s2', m: [], line: ex(2) }, { kind: 'say', t: 'lines.s3', m: [], line: ex(4) }, { kind: 'say', t: 'lines.s4', m: [], line: ex(5) },
    { kind: 'q', free: true, t: 'lines.w', task: 'task.win', m: w.m, ok: w.ok, done: 'lines.wd' },
    { kind: 'q', t: 'lines.q1', task: 'task.win', m: a.m, ok: a.ok, done: 'lines.d1', h1: 'lines.h1' },
    { kind: 'q', t: 'lines.q2', task: 'task.win', m: b.m, ok: b.ok, done: 'lines.d2', h1: 'lines.h2' },
    { kind: 'q', t: 'lines.q3', task: 'task.win', m: c.m, ok: c.ok, done: 'lines.d3', h1: 'lines.h3' } ] }); }
// 2 リーチを止める
{ const w = blockQ(1), a = blockQ(2), b = blockQ(4), c = blockQ(3);
  LS.push({ id: 'block', steps: [
    { kind: 'say', t: 'block.s1', m: w.m, mk: w.ok },
    { kind: 'q', free: true, t: 'block.w', task: 'task.block', m: w.m, ok: w.ok, done: 'block.wd' },
    { kind: 'q', t: 'block.q1', task: 'task.block', m: a.m, ok: a.ok, done: 'block.d', h1: 'block.h' },
    { kind: 'q', t: 'block.q2', task: 'task.block', m: b.m, ok: b.ok, done: 'block.d', h1: 'block.h' },
    { kind: 'q', t: 'block.q3', task: 'task.block', m: c.m, ok: c.ok, done: 'block.d', h1: 'block.h' } ] }); }
// 3 リーチの下に置かない
{ const w = safeQ(), a = safeQ(), b = safeQ(), c = safeQ();
  LS.push({ id: 'under', steps: [
    { kind: 'say', t: 'under.s1', m: w.m, mk: w.bad.map(c => c + 16) },
    { kind: 'say', t: 'under.s2', m: w.m, mk: w.bad },
    { kind: 'q', free: true, t: 'under.w', task: 'task.safe', m: w.m, ok: w.ok, done: 'under.wd', ng: 'under.ng' },
    { kind: 'q', t: 'under.q', task: 'task.safe', m: a.m, ok: a.ok, done: 'under.d', h1: 'under.h', ng: 'under.ng' },
    { kind: 'q', t: 'under.q', task: 'task.safe', m: b.m, ok: b.ok, done: 'under.d', h1: 'under.h', ng: 'under.ng' },
    { kind: 'q', t: 'under.q', task: 'task.safe', m: c.m, ok: c.ok, done: 'under.d', h1: 'under.h', ng: 'under.ng' } ] }); }
// 4 ダブルリーチ
{ const w = doubleQ(3), a = doubleQ(2), b = doubleQ(2), c = doubleQ(1);
  LS.push({ id: 'double', steps: [
    { kind: 'say', t: 'double.s1', m: w.m, mk: w.ok },
    { kind: 'q', free: true, t: 'double.w', task: 'task.double', m: w.m, ok: w.ok, goal: 'double', done: 'double.wd' },
    { kind: 'q', t: 'double.q', task: 'task.double', m: a.m, ok: a.ok, goal: 'double', done: 'double.d', h1: 'double.h' },
    { kind: 'q', t: 'double.q', task: 'task.double', m: b.m, ok: b.ok, goal: 'double', done: 'double.d', h1: 'double.h' },
    { kind: 'q', t: 'double.q', task: 'task.double', m: c.m, ok: c.ok, goal: 'double', done: 'double.d', h1: 'double.h' } ] }); }
// 5 重ねリーチ
{ const w = stackQ(3), a = stackQ(2), b = stackQ(2), c = stackQ(2);
  LS.push({ id: 'stack', steps: [
    { kind: 'say', t: 'stack.s1', m: [], mk: [] },
    { kind: 'q', free: true, t: 'stack.w', task: 'task.stack', m: w.m, ok: w.ok, goal: 'reach', done: 'stack.wd', h1: 'stack.h' },
    { kind: 'q', t: 'stack.q', task: 'task.stack', m: a.m, ok: a.ok, goal: 'reach', done: 'stack.d', h1: 'stack.h' },
    { kind: 'q', t: 'stack.q', task: 'task.stack', m: b.m, ok: b.ok, goal: 'reach', done: 'stack.d', h1: 'stack.h' },
    { kind: 'q', t: 'stack.q', task: 'task.stack', m: c.m, ok: c.ok, goal: 'reach', done: 'stack.d', h1: 'stack.h' } ] }); }
// 6 連続リーチ
{ const w = chainQ(3), a = chainQ(3), b = chainQ(3), c = chainQ(4);
  LS.push({ id: 'chain', steps: [
    { kind: 'say', t: 'chain.s1', m: w.m, mk: [] },
    { kind: 'q', free: true, t: 'chain.w', task: 'task.chain', m: w.m, ok: w.ok, done: 'chain.wd', h1: 'chain.h' },
    { kind: 'q', t: 'chain.q', task: 'task.chain', m: a.m, ok: a.ok, done: 'chain.d', h1: 'chain.h' },
    { kind: 'q', t: 'chain.q', task: 'task.chain', m: b.m, ok: b.ok, done: 'chain.d', h1: 'chain.h' },
    { kind: 'q', t: 'chain.q4', task: 'task.chain', m: c.m, ok: c.ok, done: 'chain.d', h1: 'chain.h' } ] }); }
// 7 段の奇数・偶数
{ const w = levelQ(), a = levelQ(), b = levelQ();
  LS.push({ id: 'level', steps: [
    { kind: 'say', t: 'level.s1', m: [], mk: [] },
    { kind: 'say', t: 'level.s2', m: [], mk: [] },
    { kind: 'q', free: true, t: 'level.w', task: 'task.level', m: w.m, ok: w.ok, done: 'level.wd', h1: 'level.h' },
    { kind: 'q', t: 'level.q', task: 'task.level', m: a.m, ok: a.ok, done: 'level.d', h1: 'level.h' },
    { kind: 'q', t: 'level.q', task: 'task.level', m: b.m, ok: b.ok, done: 'level.d', h1: 'level.h' } ] }); }
// 8 先回りの受け
{ const w = defendQ(), a = defendQ(), b = defendQ();
  LS.push({ id: 'defend', steps: [
    { kind: 'say', t: 'defend.s1', m: w.m, mk: [] },
    { kind: 'q', free: true, t: 'defend.w', task: 'task.defend', m: w.m, ok: w.ok, done: 'defend.wd', h1: 'defend.h' },
    { kind: 'q', t: 'defend.q', task: 'task.defend', m: a.m, ok: a.ok, done: 'defend.d', h1: 'defend.h' },
    { kind: 'q', t: 'defend.q', task: 'task.defend', m: b.m, ok: b.ok, done: 'defend.d', h1: 'defend.h' } ] }); }
LS.forEach(l => { l.name = l.id + '.name'; l.desc = l.id + '.desc'; });
const text = fs.existsSync(TXF) ? JSON.parse(fs.readFileSync(TXF, 'utf8')) : { ja: {}, en: {} };
const keys = new Set(); LS.forEach(l => { keys.add(l.name); keys.add(l.desc); l.steps.forEach(s => ['t', 'task', 'done', 'h1', 'ng'].forEach(k => s[k] && keys.add(s[k]))); });
let miss = 0; for (const lang of Object.keys(text)) for (const k of keys) if (text[lang][k] == null) { miss++; if (miss < 12) console.log('missing', lang, k); }
fs.writeFileSync(OUT, JSON.stringify({ v: 2, lessons: LS, text }));
console.log(LS.length, 'lessons,', LS.reduce((a, l) => a + l.steps.filter(s => s.kind === 'q' && !s.free).length, 0), 'questions →', OUT, '· keys', keys.size, '· missing', miss);
module.exports = { safeQ, defendOk };
