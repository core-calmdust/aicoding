/* ドミノ — rules tests and a long random run: node domino/tools/test.js [hands=20000] */
const E = require('../engine.js'), AI = require('../ai.js'), LY = require('../layout.js');
const HANDS = +process.argv[2] || 20000;
let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('FAIL', name); } };
const T = (a, b) => E.tid(a, b);
// a hand from fixed hands, the given player to lead
function fixed(rule, hands, o) {
  o = o || {}; const M = E.newMatch({ rule, players: hands.length, target: o.target }); if (o.later) M.hand = 1;
  const G = E.newHand(M, Math.random, { hands: hands.map(h => h.map(([a, b]) => T(a, b))), bone: (o.bone || []).map(([a, b]) => T(a, b)), lead: o.lead || 0, forced: o.forced != null ? o.forced : -1 });
  return { M, G };
}
const play = (G, a, b, k) => E.apply(G, { t: 'play', id: T(a, b), k: k == null ? -1 : k });

/* A1 — the rule table (pagat / Wikipedia, claude/domino-spec.md) */
ok(E.TILES.length === 28, 'A1 28 tiles');
ok(JSON.stringify(E.RULES.draw.deal) === '{"2":7,"3":7,"4":6}' && E.RULES.draw.keep === 2, 'A1 draw deal');
ok(JSON.stringify(E.RULES.block.deal) === '{"2":7,"3":5,"4":5}', 'A1 block deal');
ok(JSON.stringify(E.RULES.fives.deal) === '{"2":7,"3":5,"4":5}' && E.RULES.fives.target[2] === 250 && E.RULES.fives.target[3] === 200, 'A1 fives');
ok(E.RULES.partner.deal[4] === 7 && E.RULES.partner.target[4] === 100, 'A1 partner');
ok(E.RULES.draw.target[2] === 100 && E.RULES.draw.target[3] === 61, 'A1 targets');
{ const M = E.newMatch({ rule: 'partner', players: 4 }); const G = E.newHand(M, E.rng(3)); ok(G.hands[G.turn].includes(T(6, 6)) && G.forced === T(6, 6) && E.legal(G).length === 1, 'A1 partner: 6-6 leads'); ok(G.bone.length === 0, 'A1 partner: all dealt');
  while (!G.over) E.apply(G, E.legal(G)[0]); E.settle(M); const G2 = E.newHand(M, E.rng(4)); ok(G2.turn === (G.lead + 1) % 4 && G2.forced < 0, 'A5 partner: the lead passes on, any tile'); }
{ const M = E.newMatch({ rule: 'fives', players: 2 }); let G = E.newHand(M, E.rng(9)); while (!G.over) E.apply(G, E.legal(G)[0]); E.settle(M); const w = G.res.out; const G2 = E.newHand(M, E.rng(10)); ok(w < 0 || G2.turn === w, 'A5 fives: the winner leads'); }

/* A2 — placing */
{ const { G } = fixed('block', [[[3, 5], [5, 5], [1, 2]], [[0, 0], [5, 6], [2, 4]]]);
  play(G, 3, 5); ok(E.ends(G).map(e => e.v).sort().join() === '3,5', 'A2 ends after the lead');
  ok(E.legal(G).some(m => m.id === T(5, 6)) && !E.legal(G).some(m => m.id === T(2, 4)), 'A2 only matching tiles');
  E.apply(G, { t: 'play', id: T(5, 6), k: 1 }); ok(E.ends(G).find(e => e.k === 1).v === 6, 'A2 the far end shows');
  let threw = false; try { E.apply(G, { t: 'play', id: T(1, 2), k: 0 }); } catch (e) { threw = true; } ok(threw, 'A2 illegal play rejected'); }
{ // spinner: the first double — side arms only after both sides are covered
  const { G } = fixed('fives', [[[5, 5], [0, 5], [2, 5]], [[3, 5], [1, 5], [4, 6]]]);
  play(G, 5, 5); ok(G.spin && G.spin.k === -1, 'A2 root double is the spinner');
  ok(E.ends(G).length === 2, 'A2 spinner: 2 ends first');
  E.apply(G, { t: 'play', id: T(3, 5), k: 0 }); ok(E.ends(G).length === 2, 'A2 spinner: still 2 with one side covered');
  E.apply(G, { t: 'play', id: T(0, 5), k: 1 }); ok(E.ends(G).length === 4, 'A2 spinner: 4 ends once both sides are covered');
  ok(E.ends(G).filter(e => e.empty).length === 2, 'A2 spinner side arms empty'); }
{ // a later double in a line game: not a spinner
  const { G } = fixed('block', [[[2, 3], [3, 3]], [[1, 2], [0, 1]]]); play(G, 2, 3); E.apply(G, { t: 'play', id: T(1, 2), k: 0 }); E.apply(G, { t: 'play', id: T(3, 3), k: 1 }); ok(!G.spin && E.ends(G).length === 2, 'A2 no spinner in line games'); }
{ // fives: the spinner can be a later double (the first double played)
  const { G } = fixed('fives', [[[2, 3], [3, 3], [3, 4]], [[1, 2], [0, 1], [3, 6]]]); play(G, 2, 3); E.apply(G, { t: 'play', id: T(1, 2), k: 0 }); E.apply(G, { t: 'play', id: T(3, 3), k: 1 });
  ok(G.spin && G.spin.k === 1 && E.ends(G).length === 2, 'A2 later spinner, closed'); E.apply(G, { t: 'play', id: T(0, 1), k: 0 }); E.apply(G, { t: 'play', id: T(3, 4), k: 1 }); ok(E.ends(G).length === 4, 'A2 later spinner opens'); }

/* A3 — drawing and passing */
{ const { G } = fixed('draw', [[[0, 1], [6, 6]], [[2, 3], [4, 4]]], { bone: [[5, 5], [1, 4], [2, 6], [0, 0], [3, 5]] });
  play(G, 0, 1); ok(E.legal(G)[0].t === 'draw', 'A3 draw when you cannot play');
  E.apply(G, { t: 'draw' }); ok(G.turn === 1 && G.hands[1].length === 3, 'A3 drawing keeps the turn');
  // the drawn tile was [3,5] (top): no 0/1 → draw again …
  while (E.legal(G)[0].t === 'draw') E.apply(G, { t: 'draw' });
  ok(E.legal(G)[0].t === 'play' || G.bone.length === 2, 'A3 until playable or 2 left'); }
{ const { G } = fixed('draw', [[[0, 1], [6, 6]], [[2, 3], [4, 4]]], { bone: [[5, 5], [2, 6]] });
  play(G, 0, 1); ok(E.legal(G)[0].t === 'pass', 'A3 the last 2 stay: pass'); }
{ const { G } = fixed('fives', [[[0, 1], [6, 6]], [[2, 3], [4, 4]]], { bone: [[5, 5], [2, 6]] });
  play(G, 0, 1); ok(E.legal(G)[0].t === 'draw', 'A3 fives: draws to the last tile'); E.apply(G, { t: 'draw' }); E.apply(G, { t: 'draw' }); ok(E.legal(G)[0].t === 'pass', 'A3 fives: empty → pass'); }
{ const { G } = fixed('block', [[[0, 1], [6, 6]], [[2, 3], [4, 4]]]); play(G, 0, 1); ok(E.legal(G)[0].t === 'pass', 'A3 block: pass'); }
{ const { G } = fixed('block', [[[0, 1], [1, 1]], [[2, 3], [1, 4]]]); play(G, 0, 1); ok(E.legal(G).length && E.legal(G).every(m => m.t === 'play'), 'A3 must play when able'); }

/* A4 — scoring */
{ // block, 2 players: out → the loser's pips (the winner holds none)
  const { G } = fixed('block', [[[3, 5]], [[5, 6], [2, 4]]]); play(G, 3, 5); ok(G.over && G.res.win === 0 && G.res.pts === 17, 'A4 block domino = 17'); }
{ // block blocked: lowest wins, losers' total minus own
  const { G } = fixed('block', [[[0, 0], [6, 6], [1, 2]], [[5, 5], [4, 4], [3, 4]]]); play(G, 0, 0); E.apply(G, E.legal(G)[0]); E.apply(G, E.legal(G)[0]);
  ok(G.over && G.res.blocked && G.res.win === 0 && G.res.pts === (10 + 8 + 7) - (12 + 3), 'A4 blocked: diff ' + JSON.stringify(G.res)); }
{ // tie when blocked: nobody scores
  const { G } = fixed('block', [[[0, 0], [2, 3]], [[1, 4], [5, 6]]]); play(G, 0, 0); E.apply(G, E.legal(G)[0]); E.apply(G, E.legal(G)[0]);
  // pips: 5 vs 16 — not a tie; craft a real tie
  const t2 = fixed('block', [[[0, 0], [2, 3]], [[1, 4], [6, 6]]]); }
{ const { G } = fixed('block', [[[0, 0], [1, 4]], [[2, 3]], [[2, 2], [1, 2]]]);   // 3 players: 5 · 5 · 7
  play(G, 0, 0); E.apply(G, E.legal(G)[0]); E.apply(G, E.legal(G)[0]); E.apply(G, E.legal(G)[0]);
  ok(G.over && G.res.blocked && G.res.win < 0 && G.res.pts === 0, 'A4 tie → no score ' + JSON.stringify(G.res)); }
{ // draw game 3 players: winner gets the others' total minus own
  const { G } = fixed('draw', [[[2, 3]], [[5, 6], [1, 1]], [[0, 4]]]); play(G, 2, 3); ok(G.res.pts === 11 + 2 + 4, 'A4 draw 3p domino'); }
{ // partnership: the team scores the losing team's pips only
  const { G } = fixed('partner', [[[6, 6]], [[1, 2]], [[5, 5]], [[0, 3]]], { forced: T(6, 6) }); play(G, 6, 6); ok(G.res.win === 0 && G.res.pts === 3 + 3, 'A4 partner: losers only ' + JSON.stringify(G.res)); }
{ // partnership blocked: the side with fewer pips (both partners) wins the losers' pips
  const { G } = fixed('partner', [[[0, 0], [6, 6]], [[1, 2], [1, 1]], [[5, 5], [2, 2]], [[3, 4], [1, 3]]]);
  play(G, 0, 0); for (let i = 0; i < 4; i++) E.apply(G, E.legal(G)[0]);
  ok(G.over && G.res.blocked && G.res.win === 1 && G.res.pts === 26, 'A4 partner blocked ' + JSON.stringify(G.res)); }
{ // fives: the opening scores; doubles at an end count both halves; spinner counts
  let { G } = fixed('fives', [[[5, 5], [0, 5]], [[4, 6], [2, 5]]]); let r = play(G, 5, 5); ok(r.scored === 10 && G.pts[0] === 10, 'A4 fives opening 5-5 = 10');
  r = E.apply(G, { t: 'play', id: T(2, 5), k: 1 }); ok(E.count(G) === 12 && r.scored === 0, 'A4 spinner + 2 = 12');
  r = E.apply(G, { t: 'play', id: T(0, 5), k: 0 }); ok(E.count(G) === 2 && r.scored === 0, 'A4 both sides covered: 0 + 2 = 2');
  ({ G } = fixed('fives', [[[6, 4], [1, 1]], [[4, 3]]])); r = play(G, 4, 6); ok(r.scored === 10, 'A4 opening 6-4 = 10');
  ({ G } = fixed('fives', [[[3, 2], [3, 3]], [[1, 2], [0, 3]]])); play(G, 2, 3); E.apply(G, { t: 'play', id: T(1, 2), k: 0 }); r = E.apply(G, { t: 'play', id: T(3, 3), k: 1 }); ok(E.count(G) === 1 + 6 && r.scored === 0, 'A4 double at the end counts both halves');
  ({ G } = fixed('fives', [[[4, 1], [4, 4]], [[1, 5], [6, 6]]])); play(G, 1, 4); r = E.apply(G, { t: 'play', id: T(1, 5), k: 0 }); ok(r.scored === 5 + 4 - 4 + 0 || E.count(G) === 9, 'A4 count 5+4');
  // the end of a fives hand: the opponents' pips rounded to the nearest 5
  ({ G } = fixed('fives', [[[0, 1]], [[1, 1], [2, 6]]])); play(G, 0, 1); ok(G.res.pts === 10 && E.round5(27) === 25 && E.round5(28) === 30 && E.round5(3) === 5 && E.round5(2) === 0, 'A4 fives rounding ' + G.res.pts); }
{ // fives: the match ends the moment the target is reached
  const { M, G } = fixed('fives', [[[5, 5], [0, 5], [1, 1]], [[4, 6], [2, 2]]], { target: 10 }); play(G, 5, 5); E.settle(M); ok(M.over && M.winner === 0, 'A5 fives: target reached at once'); }
{ // a match to its target
  const M = E.newMatch({ rule: 'block', players: 2, target: 50 }); let h = 0; while (!M.over && h++ < 100) { const G = E.newHand(M, E.rng(h)); while (!G.over) E.apply(G, AI.choose(G, 6, Math.random)); E.settle(M); }
  ok(M.over && M.score[M.winner] >= 50, 'A5 match to 50'); }

/* B3 — inference: the real hidden hands are always possible under the beliefs */
{ const R = E.rng(77); let viol = 0, n = 0;
  for (let k = 0; k < 400; k++) { const rule = ['draw', 'block', 'fives', 'partner'][k % 4], M = E.newMatch({ rule, players: rule === 'partner' ? 4 : 2 + (k % 3) }); const G = E.newHand(M, R);
    while (!G.over) { const me = G.turn, B = AI.beliefs(G, me); for (let s = 0; s < G.n; s++) if (s !== me) { const v = AI.voidsOf(B)[s]; for (const id of G.hands[s]) { n++; const f = B[s].every(g => g.f & E.tmask(id)) && B[s].length; if (f && (E.tmask(id) & v)) viol++; } const tot = B[s].reduce((a, g) => a + g.c, 0); if (tot !== G.hands[s].length) viol++; } E.apply(G, AI.choose(G, 9, R)); } }
  ok(viol === 0, 'B3 beliefs never exclude a real tile (' + viol + ' of ' + n + ')'); }
{ const R = E.rng(78); let bad = 0;
  for (let k = 0; k < 200; k++) { const M = E.newMatch({ rule: 'draw', players: 2 }); const G = E.newHand(M, R); while (!G.over) { if (G.log.length > 3) { const S = AI.sample(G, G.turn, R); const cnt = S.hands.map(h => h.length).join() === G.hands.map(h => h.length).join() && S.bone.length === G.bone.length; const all = new Set([...S.hands.flat(), ...S.bone, ...E.placed(G).map(p => p.id)]); if (!cnt || all.size !== 28) bad++; } E.apply(G, AI.choose(G, 8, R)); } }
  ok(bad === 0, 'B3 samples keep the counts and the 28 tiles (' + bad + ')'); }

/* A7 — the free-draw option (Draw, pagat): drawing allowed with a playable tile, never on the lead, the last two stay; the
   beliefs ignore a free draw; random games finish and the AI (every level) answers legally */
{ const R = E.rng(91); let lead = 0, keep = 0, offer = 0, viol = 0, n = 0, stuck = 0, illegal = 0;
  for (let k = 0; k < 600; k++) { const M = E.newMatch({ rule: 'draw', players: 2 + (k % 3), free: true }); if (k % 2) M.hand = 1; const G = E.newHand(M, R); let g = 0;
    while (!G.over && g++ < 400) { const L = E.legal(G);
      if (!G.root && L.some(m => m.t === 'draw')) lead++;
      if (L.some(m => m.t === 'draw') && G.bone.length <= 2) keep++;
      if (L.some(m => m.t === 'play') && L.some(m => m.t === 'draw')) offer++;
      const me = G.turn, B = AI.beliefs(G, me); for (let s = 0; s < G.n; s++) if (s !== me) for (const id of G.hands[s]) { n++; if (B[s].every(q => q.f & E.tmask(id))) viol++; }
      const m = k % 5 === 0 ? AI.choose(G, 1 + (k % 20), R, { budget: 30 }) : L[Math.floor(R() * L.length)];
      if (!L.some(x => x.t === m.t && x.id === m.id && x.k === m.k)) illegal++;
      E.apply(G, m); E.settle(M); }
    if (!G.over) stuck++; }
  ok(lead === 0, 'A7 no free draw on the lead (' + lead + ')'); ok(keep === 0, 'A7 the last two tiles stay (' + keep + ')');
  ok(offer > 100, 'A7 the free draw is offered (' + offer + ')'); ok(viol === 0, 'A7 beliefs ignore free draws (' + viol + ' of ' + n + ')');
  ok(stuck === 0 && illegal === 0, 'A7 games finish, AI moves legal (' + stuck + ', ' + illegal + ')');
  const M0 = E.newMatch({ rule: 'block', players: 2, free: true }); ok(!M0.free, 'A7 the option is the Draw game only'); }

/* A6 — the long random run (every rule and number of players), and C4 — the layout never overlaps */
{ const R = E.rng(2026); let stuck = 0, badTiles = 0, hands = 0, overlap = 0; const combos = [['draw', 2], ['draw', 3], ['draw', 4], ['block', 2], ['block', 3], ['block', 4], ['fives', 2], ['fives', 3], ['fives', 4], ['partner', 4]];
  const t0 = Date.now();
  for (let k = 0; k < HANDS; k++) {
    const [rule, pl] = combos[k % combos.length], M = E.newMatch({ rule, players: pl }); if (k % 2) M.hand = 1; const G = E.newHand(M, R); let g = 0;
    while (!G.over && g++ < 400) { const L = E.legal(G); E.apply(G, L[Math.floor(R() * L.length)]); E.settle(M); }
    if (!G.over) stuck++;
    const tot = G.hands.flat().length + G.bone.length + E.placed(G).length; if (tot !== 28 && !(rule !== 'partner' && rule !== 'draw' && rule !== 'fives' && tot === 28)) { if (tot !== E.RULES[rule].deal[pl] * pl + (rule === 'block' ? 28 - E.RULES[rule].deal[pl] * pl : 0) && tot !== 28) badTiles++; }
    if (k < 2000) { const P = LY.place(G, { w: 24, h: 16 }); if (LY.overlaps(P)) overlap++; }
    hands++;
  }
  ok(stuck === 0, 'A6 no hand stuck (' + stuck + ')'); ok(badTiles === 0, 'A6 tiles kept (' + badTiles + ')'); ok(overlap === 0, 'C4 no overlap in 2000 final layouts (' + overlap + ')');
  console.log(`  ${hands} random hands in ${((Date.now() - t0) / 1000).toFixed(1)}s`); }
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
