// (2026-12-12 担当A, claude/lesson-quality.md 追14・追32・追45) tafl: the diagrams, the warm-up and the tips the other checks of
// tools/lesson-verify.js tafl do not read (the basics, t_shield, t_tuichi):
//   追14 — each diagram's arrow does what its lesson teaches on that board: b_move the king reaches the edge, b_cap / b_hostile /
//     t_shield take (b_hostile against a corner or the throne, t_shield two or more along the edge), b_safe leaves nothing of the mover
//     to take where something could be taken before, t_tuichi opens two roads, b_escape / b_kingcap win in 3 by the solver; b_hostile's
//     warm-up: the explain's move takes the piece it names against the corner it names, the try's answers are the only captures;
//   追45 — b_escape's tip (「攻め手がふさげない道：届かない道か、2本同時の道」): on every problem's line, after the player's last
//     move but one the king has a road to a corner no attacker's reply closes, and the words (2D 14 languages, 3D) say both kinds;
//     b_kingcap's tip (「先に王の逃げ道をふさいでから」): every answer takes moves from the king; t_tuichi's hint (「王を盤の端へ」):
//     every answer brings the king to the edge with two roads.
// Usage: node tools/lesson-verify-tftips.js   (lesson-verify.js tafl calls verify())
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
function verify(opt) {
  opt = opt || {};
  const E = require(path.join(ROOT, 'board/tafl/engine.js')), D = opt.lessons || JSON.parse(fs.readFileSync(path.join(ROOT, 'board/tafl/lessons.json'), 'utf8'));
  const X = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(ROOT, 'board/tafl/engine.wasm'))), { env: { now: () => Date.now(), progress: () => {} } }).exports;
  const io = () => new Int32Array(X.memory.buffer, X.io_ptr(), 8192);
  const solve = (pos, n) => { const a = [E.VID[pos.v], pos.turn === 2 ? 1 : 0]; for (const x of pos.b) a.push(x); a.push(0); io().set(a); X.setup(); X.puzzle(n, 0, 20000); const r = io(), m = new Map(); for (let i = 0; i < r[0]; i++) { const x = r[1 + 2 * i]; m.set((x & 255) + 256 * ((x >> 8) & 255), r[2 + 2 * i]); } return m; };
  const out = [], add = (id, j, m) => out.push({ step: id, q: j, msg: m }), st = id => D.steps.find(s => s.id === id);
  const edge = (p, i) => { const n = p.n, r = Math.floor(i / n), c = i % n; return r === 0 || c === 0 || r === n - 1 || c === n - 1; };
  const takes = q => q.moves().filter(x => q.clone().play(x).lastCaps.length);
  const kingMoves = q => { const c = q.clone(); c.turn = 2; return c.moves().filter(m => m % 256 === c.king).length; };
  // ---- 追14: the diagrams
  for (const id of ['b_move', 'b_cap', 'b_hostile', 'b_escape', 'b_kingcap', 'b_safe', 't_shield', 't_tuichi']) {
    const s = st(id); if (!s || !s.diagram) { add(id, 0, '追14 no diagram'); continue; }
    const p = E.Pos.from(s.diagram.s);
    for (const [fr, to] of s.diagram.arrows || []) {
      const m = E.parse(p, fr + '-' + to); if (m == null) { add(id, 0, `追14 diagram: ${fr}-${to} is not legal`); continue; }
      const q = p.clone().play(m), caps = q.lastCaps;
      const ok = id === 'b_move' ? p.at(m % 256) === 3 && edge(q, q.king)
        : id === 'b_cap' ? caps.length > 0
        : id === 'b_hostile' ? caps.some(c => [1, -1, p.n, -p.n].some(d => { const h = c + d; return h >= 0 && h < p.n * p.n && Math.abs((h % p.n) - (c % p.n)) <= 1 && h !== (m >> 8) && !!(p.G.F[h] & 6) && !p.at(h); }))
        : id === 't_shield' ? caps.length >= 2 && caps.every(c => edge(p, c))
        : id === 'b_safe' ? (() => { const t = p.clone(); t.turn = 3 - p.turn; return takes(t).length > 0 && takes(q).length === 0; })()
        : id === 't_tuichi' ? p.at(m % 256) === 3 && q.kingLines().length >= 2
        : (() => { const need = solve(p, 3).get(m); return need > 0 && need <= 3; })();
      if (!ok) add(id, 0, `追14 diagram: ${fr}-${to} does not show what the lesson teaches`);
    }
  }
  { const s = st('b_hostile');
    (s.ramp || []).forEach((r, k) => { const p = E.Pos.from(r.s);
      if (r.k === 'explain') for (const [mv] of r.seq || []) { const m = E.parse(p, mv), q = m == null ? null : p.clone().play(m), tx = (r.body && r.body.ja || '').replace(/<[^>]+>/g, '');
        if (!q || !q.lastCaps.length) { add('b_hostile', -1, `追14 warm-up ${k + 1}: ${mv} takes nothing`); continue; }
        for (const c of q.lastCaps) if (!tx.includes(E.sqName(c, p.n))) add('b_hostile', -1, `追14 warm-up ${k + 1}: the words do not name the piece taken ${E.sqName(c, p.n)}`); }
      if (r.k === 'try') { const T = takes(p).sort(), O = (r.ok || []).slice().sort(); if (JSON.stringify(T) !== JSON.stringify(O)) add('b_hostile', -1, `追14 warm-up ${k + 1}: the answers are not the captures`); } });
  }
  // ---- 追45: the tips
  st('b_escape').problems.forEach((P, j) => {
    const L = P.line || []; if (L.length < 4) { add('b_escape', j + 1, '追45 no line'); return; }
    let p = E.Pos.from(P.s); for (let i = 0; i < L.length - 2; i++) p = p.clone().play(L[i]);   // after the player's move before the last
    const roads = p.kingLines().length, closers = p.moves().filter(r => { const q = p.clone().play(r); return !q.res && q.kingLines().length === 0; });
    if (!roads || closers.length) add('b_escape', j + 1, `追45 the road before the last move: ${roads} road(s), ${closers.length} reply(ies) close all`);
  });
  const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'board/tafl/i18n.js'), 'utf8'))(w);
  for (const [l, T] of Object.entries(w.I18N)) { const x = T['ls.b_escape.intro'] || ''; if (!/<b>[^<]*<\/b>[^<]*<b>[^<]*<\/b>[^<]*<\/p>$/.test(x.slice(x.indexOf('class=\\"note') >= 0 ? x.indexOf('class=\\"note') : x.indexOf('class="note')))) add('b_escape', 0, `追45 ${l} intro: the tip does not name both kinds of road (one no attacker reaches, two at once)`); }
  { const src = fs.readFileSync(path.join(ROOT, 'atlas/lessons3d.js'), 'utf8'), m = src.match(/\n\s*b_escape: '王が<b>四隅のどれか<\/b>[^\n]*/); if (!m || !/届かない道/.test(m[0]) || !/2本同時/.test(m[0])) add('b_escape', 0, '追45 the 3D intro does not name both kinds of road'); }
  st('b_kingcap').problems.forEach((P, j) => { const p = E.Pos.from(P.s); if (!(kingMoves(p.clone().play(P.best)) < kingMoves(p))) add('b_kingcap', j + 1, '追45 the answer does not take moves from the king'); });
  st('t_tuichi').problems.forEach((P, j) => { const p = E.Pos.from(P.s); for (const m of P.ok) { const q = p.clone().play(m); if (!(p.at(m % 256) === 3 && edge(q, q.king) && q.kingLines().length >= 2)) add('t_tuichi', j + 1, '追45 an answer does not bring the king to the edge with two roads'); } });
  return out;
}
module.exports = { verify };
if (require.main === module) {
  const r = verify();
  r.forEach(o => console.log(`NG ${o.step} ${o.q}: ${o.msg}`));
  console.log(`tafl tips (追14・追45): ${r.length ? r.length + ' NG' : 'all hold'}`);
  process.exit(r.length ? 1 : 0);
}
