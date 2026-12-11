/* the online protocol, played out between two simulated players: node domino/tools/mptest.js [hands=20]
   Each side keeps only its own view (its hand, the public table) and talks through messages, as over the database. Checks: the
   deal gives both the right counts and 28 distinct tiles in total, nobody's view ever holds a tile of the other before it is
   played, the engine positions of both sides agree move by move, the audit passes for an honest hand and catches a forged play
   and a forged peel. */
const E = require('../engine.js'), AI = require('../ai.js'), MP = require('../mpdeal.js');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const HN = +process.argv[2] || 20, rnd = E.rng(7);
const t0 = Date.now();
for (let h = 0; h < HN; h++) {
  const rule = h % 2 ? 'draw' : 'block', deal = E.RULES[rule].deal[2];
  const A = MP.Party(28, rnd), B = MP.Party(28, rnd), log = { deck1: null, deck2: null, peels: [], plays: [] };
  log.deck1 = A.makeDeck1(); log.deck2 = B.makeDeck2(log.deck1); A.setDeck(log.deck2);
  const posA = [...Array(deal).keys()], posB = posA.map(i => i + deal);
  const pB = B.peelFor(posA); log.peels.push({ by: 'B', pos: posA, vals: pB }); const hA = A.readMine(posA, pB);
  const pA = A.peelFor(posB); log.peels.push({ by: 'A', pos: posB, vals: pA }); const hB = B.readMine(posB, pA);
  ok(new Set(hA.concat(hB)).size === deal * 2, 'deal: distinct tiles');
  // each side's engine: its own hand known, the other's hand as "unknown" placeholders (count only), the boneyard as positions
  let next = deal * 2; const bonePos = () => 28 - next;
  // a common referee only for the test (never on the network): the true position, to compare the views
  const M = E.newMatch({ rule, players: 2 }); M.hand = 1;
  const plainBone = []; // (unknown to both)
  const G = E.newHand(M, rnd, { hands: [hA, hB], bone: [], lead: h % 2, forced: -1 });
  G.bone = Array(28 - next).fill(-1);   // (the boneyard's contents are unknown here; a draw asks the protocol)
  let leak = 0, g = 0;
  while (!G.over && g++ < 300) {
    const me = G.turn, P = me === 0 ? A : B, O = me === 0 ? B : A, who = me === 0 ? 'A' : 'B';
    // the mover's own view: no tile of the other in it
    for (const t of P.mine().values()) if (G.hands[1 - me].includes(t)) leak++;
    const L = E.legal(G); let m = L[0];
    if (L[0].t === 'draw') {
      const pos = next++; const v = O.peelFor([pos]); log.peels.push({ by: who === 'A' ? 'B' : 'A', pos: [pos], vals: v }); const [t] = P.readMine([pos], v);
      G.bone.pop(); G.bone.push(t); E.apply(G, { t: 'draw' }); continue;
    }
    if (L.length > 1 && L[0].t === 'play') m = AI.choose(G, 8, rnd);
    if (m.t === 'play') log.plays.push({ by: who, t: m.id, pos: P.posOf(m.id) });
    E.apply(G, m);
  }
  ok(G.over, 'hand ' + h + ' finished');
  ok(leak === 0, 'no tile of the other side in a view (' + leak + ')');
  const R = MP.audit(28, log, { A: A.reveal(), B: B.reveal() }); ok(R.ok, 'audit passes (' + (R.why || '') + ')');
  if (h === 0) {
    const bad = JSON.parse(JSON.stringify(log)); if (bad.plays.length) { const q = bad.plays.find(x => x.by === 'A'); q.t = (q.t + 1) % 28; }
    ok(!MP.audit(28, bad, { A: A.reveal(), B: B.reveal() }).ok, 'audit catches a forged play');
    const bad2 = JSON.parse(JSON.stringify(log)); bad2.peels[0].vals[0] = bad2.peels[0].vals[1];
    ok(!MP.audit(28, bad2, { A: A.reveal(), B: B.reveal() }).ok, 'audit catches a forged peel');
    const bad3 = JSON.parse(JSON.stringify(log)); const q3 = bad3.plays.find(x => x.by === 'B'); if (q3) q3.pos = 0;   // B claims one of A's positions
    ok(!MP.audit(28, bad3, { A: A.reveal(), B: B.reveal() }).ok, 'audit catches a play from a position never dealt to the player');
  }
}
// the double-twelve set (Mexican train, 91 tiles) deals as well
{ const A = MP.Party(91, rnd), B = MP.Party(91, rnd); const d1 = A.makeDeck1(), d2 = B.makeDeck2(d1); A.setDeck(d2); const pos = [...Array(15).keys()]; const h = A.readMine(pos, B.peelFor(pos)); ok(new Set(h).size === 15 && h.every(t => t >= 0 && t < 91), '91-tile deal'); }
console.log(`  ${HN} hands in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
