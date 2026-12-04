/* チャトラジ — the lessons (chaturaji/lessons.json): node chaturaji/tools/gen_lessons.js [seed]
   Ten lessons × five problems, concept → practice (the intro tells the idea on the first position). You are red (seat 3);
   the throw is given; the FIRST move is judged (ok: every first move that does the job, checked by the engine).
   きほん (basic): king · elephant · horse · boat · pawn (take with that piece; built positions with exactly one capture for it,
     the later problems with more pieces in the way) · dice (find the capture the throw allows).
   作戦 (strategy): bigger (two captures, take the bigger) · kingtake (a king can be taken this turn) · safe (your king is attacked:
     the first move of a turn that ends with it safe) · boat (the first move toward the boat triumph).
   Each problem: { b: [64], d: [a, b], me: 3, ok: ['f.t'], best: { f, t, pr }, ring: [squares the hint rings], lv }. */
const E = require('../engine.js');
const fs = require('fs'), path = require('path');
let seed = +(process.argv[2] || 11);
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const pick = a => a[Math.floor(rnd() * a.length)];
const K = E.K, EL = E.EL, HO = E.HO, BO = E.BO, PA = E.PA, ME = 3;
const DIE_OF = { [K]: 5, [EL]: 4, [HO]: 3, [BO]: 2, [PA]: 5 };
const u = m => m.f + '.' + m.t;
function blank() { const s = E.newGame('biruni', null, 1); s.b.fill(0); s.turn = ME; s.ph = 'roll'; s.dice = null; return s; }
function finish(s, d) { s.ctrl = [0, 1, 2, 3].map(k => E.kingOn(s, k) ? k : -1); if (s.ctrl[ME] < 0) return null; s.kc = s.ctrl.map(c => c < 0 ? 1 : 0); E.roll(s, d); return s.ph === 'move' && s.turn === ME ? s : null; }
function free(s, avoid) { for (let n = 0; n < 300; n++) { const i = Math.floor(rnd() * 64); if (!s.b[i] && !(avoid && avoid.includes(i))) return i; } return -1; }
const enemy = () => pick([0, 2]);
// pawns may not stand on their own far edge
function cleanPawns(s) { for (let i = 0; i < 64; i++) { const v = s.b[i]; if (v && E.typeOf(v) === PA && E.edgeOf(E.seatOf(v), i) >= 0) s.b[i] = 0; } }
function out(s, ok, best, ring, lv) { return { b: Array.from(s.b), d: s.dice.slice(), me: ME, ok, best: { f: best.f, t: best.t, pr: best.pr | 0 }, ring: ring || [], lv: lv || 0 }; }
const seen = new Set(); const key = s => Array.from(s.b).join(',') + s.dice.join(',');
// one piece of yours of type tp; exactly one capture for it among the legal moves; the level = how many pieces stand around
const usedDice = {};   // (per lesson: the throws already given, so the five differ)
function pieceLesson(tp, lv) {
  const U = usedDice[tp] = usedDice[tp] || new Set();
  for (let tries = 0; tries < 3000; tries++) {
    const s = blank(); const at = free(s); s.b[at] = E.PC(ME, tp);
    if (tp !== K) { const k = free(s, [at]); s.b[k] = E.PC(ME, K); }
    // enemy kings far, a partner king
    for (const k of [0, 1, 2]) { const i = free(s); s.b[i] = E.PC(k, K); }
    const nPcs = 2 + lv * 2;
    for (let n = 0; n < nPcs; n++) { const i = free(s); if (i < 0) break; const k = rnd() < .6 ? enemy() : rnd() < .5 ? ME : 1, t = pick([EL, HO, BO, PA, PA]); if (k === ME && t === tp) continue; s.b[i] = E.PC(k, t); }
    cleanPawns(s);
    // (2026-12-04 review: five lessons in a row had the same doubles and one answer) the other die differs, so other pieces move
    // too — and may take: those are the wrong answers; from the third problem on there may be two right captures
    const d = DIE_OF[tp], d2 = pick([2, 3, 4, 5].filter(x => x !== d)), dd = rnd() < .5 ? [d, d2] : [d2, d]; if (!finish(s, dd)) continue;
    const ms = E.moves(s), mine = ms.filter(m => m.f === at), caps = mine.filter(m => s.b[m.t] && E.typeOf(s.b[m.t]) !== K);
    if (caps.length < 1 || caps.length > (lv >= 2 ? 2 : 1) || mine.length < 2) continue;
    if (tries < 2500 && (U.has(dd.join()) || lv >= 3 && caps.length < 2)) continue;
    if (lv >= 1 && !ms.some(m => m.f !== at && s.b[m.t])) continue;   // (a capture by another piece as the trap)
    if (ms.some(m => s.b[m.t] && E.typeOf(s.b[m.t]) === K)) continue;
    const k2 = key(s); if (seen.has(k2)) continue; seen.add(k2);
    U.add(dd.join()); return out(s, caps.map(u), caps[0], [at], lv);
  }
  throw new Error('piece lesson ' + tp);
}
// the throw allows two kinds: exactly one capture among the legal moves, while pieces of the other kinds could take too
function diceLesson(lv) {
  for (let tries = 0; tries < 5000; tries++) {
    const s = blank(); const kinds = [EL, HO, BO], mine = [];
    const kq = free(s); s.b[kq] = E.PC(ME, K);
    for (const t of kinds) { const i = free(s); s.b[i] = E.PC(ME, t); mine.push(i); }
    for (const k of [0, 1, 2]) { const i = free(s); s.b[i] = E.PC(k, K); }
    for (let n = 0; n < 4 + lv; n++) { const i = free(s); if (i < 0) break; s.b[i] = E.PC(enemy(), pick([EL, HO, BO, PA])); }
    cleanPawns(s);
    const d = [pick([2, 3, 4]), pick([2, 3, 4])]; if (d[0] === d[1]) continue; if (!finish(s, d)) continue;
    const ms = E.moves(s), caps = ms.filter(m => s.b[m.t] && E.typeOf(s.b[m.t]) !== K);
    if (caps.length !== 1 || ms.some(m => s.b[m.t] && E.typeOf(s.b[m.t]) === K)) continue;
    // a piece of a kind the throw does not allow could take something too (the trap)
    const all = []; for (const i of mine) { const tmp = []; E.targets(s, i, tmp, true); if (tmp.length && !E.kindsOf(s.o, d[0]).concat(E.kindsOf(s.o, d[1])).includes(E.typeOf(s.b[i]))) all.push(i); }
    if (!all.length) continue;
    const k2 = key(s); if (seen.has(k2)) continue; seen.add(k2);
    return out(s, caps.map(u), caps[0], [caps[0].f], lv);
  }
  throw new Error('dice lesson');
}
// two or three captures, one bigger
function biggerLesson(lv) {
  for (let tries = 0; tries < 5000; tries++) {
    const s = blank(); const kq = free(s); s.b[kq] = E.PC(ME, K);
    for (const t of [EL, HO, BO, PA]) { const i = free(s); s.b[i] = E.PC(ME, t); }
    for (const k of [0, 1, 2]) { const i = free(s); s.b[i] = E.PC(k, K); }
    for (let n = 0; n < 5 + lv * 2; n++) { const i = free(s); if (i < 0) break; s.b[i] = E.PC(enemy(), pick([EL, HO, BO, PA, PA])); }
    cleanPawns(s);
    const d = [pick([2, 3, 4, 5]), pick([2, 3, 4, 5])]; if (!finish(s, d)) continue;
    const ms = E.moves(s), caps = ms.filter(m => s.b[m.t] && E.typeOf(s.b[m.t]) !== K);
    if (caps.length < 2 || ms.some(m => s.b[m.t] && E.typeOf(s.b[m.t]) === K)) continue;
    const val = m => E.VAL[E.typeOf(s.b[m.t])], top = Math.max(...caps.map(val)), best = caps.filter(m => val(m) === top);
    if (best.length !== 1 || caps.filter(m => val(m) === top - 0).length !== 1 || caps.every(m => val(m) === top)) continue;
    if (lv >= 2 && caps.length < 3) continue;
    const k2 = key(s); if (seen.has(k2)) continue; seen.add(k2);
    return out(s, best.map(u), best[0], [], lv);
  }
  throw new Error('bigger lesson');
}
// from self-play: the first moves of the plans that do the job this turn
function turnPos(s, d) {
  d = ((d % 4) + 4) % 4; const c = E.clone(s); if (!d) return c; c.b = new Int8Array(64);
  for (let i = 0; i < 64; i++) { const v = s.b[i]; if (!v) continue; let [x, y] = [i & 7, i >> 3]; for (let n = 0; n < d; n++) [x, y] = [y, 7 - x]; c.b[y * 8 + x] = E.PC((E.seatOf(v) + d) & 3, E.typeOf(v)); }
  const rot = a => [0, 1, 2, 3].map(k => a[(k - d + 4) & 3]); c.ctrl = rot(s.ctrl).map(x => x < 0 ? -1 : (x + d) & 3); c.kc = rot(s.kc); c.pts = rot(s.pts); c.thr = [0, 0, 0, 0]; c.held = []; c.turn = (s.turn + d) & 3; c.last = null; return c;
}
function plansEnd(s) { return E.plans(s, 4000).map(p => { if (!p.s.done && p.s.turn === s.turn && p.s.ph === 'move') { const c = E.clone(p.s); E.pass(c); p.s = c; } return p; }); }
function kingSafe(st) { const k = E.kingSq(st, ME); if (k < 0) return false; for (let i = 0; i < 64; i++) { const v = st.b[i]; if (!v || E.friend(st, E.seatOf(v), ME) || st.ctrl[E.seatOf(v)] < 0) continue; if (E.attacks(st, i, []).includes(k)) return false; } return true; }
const pool = { kingtake: [], safe: [] };
function harvest(want) {
  let g = 0;
  while ((pool.kingtake.length < want || pool.safe.length < want) && g++ < 800) {
    const s = E.newGame('biruni', null, Math.floor(rnd() * 1e9) + 1), lv = 5 + Math.floor(rnd() * 4); let n = 0;
    while (!s.done && n++ < 500) {
      if (s.ph === 'roll') { E.roll(s); if (s.ph === 'move' && rnd() < .5) { const p = turnPos(s, 3 - s.turn); if (p.ctrl[ME] === ME && E.kingOn(p, ME)) consider(p); } continue; }
      const k = s.turn, r = E.think(s, lv, { rnd }); if (!r || !r.plan.length) { E.pass(s); continue; }
      for (const m of r.plan) { const mm = E.moves(s).find(x => x.f === m.f && x.t === m.t && x.pr === m.pr); if (!mm || s.turn !== k) break; E.apply(s, mm); if (s.done || s.turn !== k || s.ph !== 'move') break; }
      if (!s.done && s.turn === k && s.ph === 'move') E.pass(s);
    }
  }
}
function consider(s) {
  const k2 = key(s); if (seen.has(k2)) return; const ps = plansEnd(s), firsts = new Set(E.moves(s).map(u)); if (ps.length < 6 || firsts.size < 4) return;
  if (pool.kingtake.length < 30) { const ok = ps.filter(p => p.ms.length && [0, 1, 2].some(k => k !== 1 && E.kingOn(s, k) && !E.kingOn(p.s, k))); const f = new Set(ok.map(p => u(p.ms[0]))); if (ok.length && f.size / firsts.size <= .25) { seen.add(k2); const best = ok.sort((a, b) => a.ms.length - b.ms.length)[0].ms[0]; pool.kingtake.push(out(s, [...f], best, [], ok.every(p => p.ms.length === 2) ? 2 : 0)); return; } }
  if (pool.safe.length < 30 && !kingSafe(s)) { const ok = ps.filter(p => p.ms.length && kingSafe(p.s)); const f = new Set(ok.map(p => u(p.ms[0]))); if (ok.length && f.size / firsts.size <= .4) { seen.add(k2); const best = ok.sort((a, b) => a.ms.length - b.ms.length)[0].ms[0]; pool.safe.push(out(s, [...f], best, [E.kingSq(s, ME)], ok.every(p => p.ms.length === 2) ? 2 : 0)); } }
}
// the boat triumph: built like the puzzles' (three boats in a square, yours one jump away, maybe your piece on the corner first)
function boatLesson(lv) {
  for (let tries = 0; tries < 3000; tries++) {
    const s = blank(); const c0 = 2 * Math.floor(rnd() * 3.5), r0 = 2 * Math.floor(rnd() * 3.5); if (c0 > 6 || r0 > 6) continue;
    const corners = [[c0, r0], [c0 + 1, r0], [c0, r0 + 1], [c0 + 1, r0 + 1]], latt = ([c, r]) => (c & 1) === 0 ? ((r & 1) === 0 ? 0 : 1) : ((r & 1) === 1 ? 2 : 3);
    const mine = corners.find(q => latt(q) === 3); corners.forEach(q => { if (q !== mine) s.b[E.sq(q[0], q[1])] = E.PC(latt(q), BO); });
    const opts = [[2, 2], [2, -2], [-2, 2], [-2, -2]].map(([dc, dr]) => [mine[0] + dc, mine[1] + dr]).filter(([c, r]) => c >= 0 && c < 8 && r >= 0 && r < 8 && !s.b[E.sq(c, r)]);
    if (!opts.length) continue; const at = pick(opts); s.b[E.sq(at[0], at[1])] = E.PC(ME, BO);
    const block = lv >= 3; if (block) s.b[E.sq(mine[0], mine[1])] = E.PC(ME, rnd() < .5 ? HO : PA);
    for (let k = 0; k < 4; k++) { const i = free(s, corners.map(q => E.sq(q[0], q[1]))); s.b[i] = E.PC(k, K); }
    for (let n = 0; n < 3 + lv; n++) { const i = free(s, corners.map(q => E.sq(q[0], q[1]))); if (i < 0) break; s.b[i] = E.PC(pick([0, 1, 2, 3]), pick([EL, HO, PA])); }
    cleanPawns(s);
    const bt = block ? E.typeOf(s.b[E.sq(mine[0], mine[1])]) : 0;
    const d = block ? [2, bt === HO ? 3 : 5] : [2, pick([3, 4, 5])]; if (!s.b[E.sq(mine[0], mine[1])] && block) continue; if (!finish(s, d)) continue;
    const ps = plansEnd(s), firsts = new Set(E.moves(s).map(u));
    const ok = []; for (const p of ps) { if (!p.ms.length) continue; const c = E.clone(s); let hit = false; for (const m of p.ms) { const mm = E.moves(c).find(x => x.f === m.f && x.t === m.t && x.pr === m.pr); if (!mm) break; const ev = E.apply(c, mm); if (ev.boat) hit = true; } if (hit) ok.push(p); }
    const f = new Set(ok.map(p => u(p.ms[0]))); if (!ok.length || f.size / firsts.size > .35 || firsts.size < 4) continue;
    const k2 = key(s); if (seen.has(k2)) continue; seen.add(k2);
    const best = ok.sort((a, b) => a.ms.length - b.ms.length)[0].ms[0];
    return out(s, [...f], best, corners.map(q => E.sq(q[0], q[1])), lv);
  }
  throw new Error('boat lesson');
}
const steps = [];
for (const [id, tp] of [['king', K], ['elephant', EL], ['horse', HO], ['boat', BO], ['pawn', PA]]) steps.push({ id, course: 'basic', icon: tp, problems: [0, 1, 1, 2, 3].map(lv => pieceLesson(tp, lv)) });
steps.push({ id: 'dice', course: 'basic', problems: [0, 1, 2, 2, 3].map(diceLesson) });
steps.push({ id: 'bigger', course: 'strategy', problems: [0, 1, 1, 2, 2].map(biggerLesson) });
harvest(12);
const by = (L, n) => L.sort((a, b) => a.lv - b.lv || a.ok.length - b.ok.length).filter((_, i, a) => i % Math.max(1, Math.floor(a.length / n)) === 0).slice(0, n);
steps.push({ id: 'kingtake', course: 'strategy', problems: by(pool.kingtake, 5) });
steps.push({ id: 'safe', course: 'strategy', problems: by(pool.safe, 5) });
steps.push({ id: 'triumph', course: 'strategy', problems: [0, 1, 2, 3, 3].map(boatLesson) });
for (const L of steps) if (L.problems.length < 5) throw new Error('short ' + L.id + ' ' + L.problems.length);
fs.writeFileSync(path.join(__dirname, '..', 'lessons.json'), JSON.stringify({ v: 1, steps }));
console.log(steps.map(L => L.id + ':' + L.problems.length).join(' '));
