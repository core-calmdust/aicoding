// generates bridge/puzzles-data.js: double-dummy problems, every answer checked by the solver.
// node bridge/tools/gen-puzzles.js [perTheme] [seed]
// Themes: nt (no trump, declarer), suit (a trump suit, declarer), def (North–South defend), end (bigger endings).
// Kept: the target is the double-dummy maximum; a plain "win it now if you can, else play low" line falls short of it;
// at least `only` decisions on the main line have a single right card (group). Difficulty: cards per hand + only-moves.
const fs = require('fs'), path = require('path');
const BR = require('../engine.js'), DDS = require('../dds.js'), PC = require('../puzzle-core.js');
const PER = +process.argv[2] || 30, rng = BR.rng32(+process.argv[3] || 2026);
const { suit, rank, side } = BR;
const THEMES = [
  { id: 'nt', k: [3, 4, 4, 5, 5, 6], tr: () => 4, def: false },
  { id: 'suit', k: [3, 4, 4, 5, 5, 6], tr: () => Math.floor(rng() * 4), def: false },
  { id: 'def', k: [3, 4, 4, 5, 5, 6], tr: () => rng() < .4 ? 4 : Math.floor(rng() * 4), def: true },
  { id: 'end', k: [6, 6, 7, 7, 7], tr: () => rng() < .5 ? 4 : Math.floor(rng() * 4), def: false },
];
// the plain line: N–S win the trick when they can (cheapest winner), else play low; E–W defend perfectly
function greedy(S0) {
  const S = BR.clone(S0);
  while (S.phase === 'play') {
    const seat = S.turn;
    if ((seat & 1) === 1) { BR.play(S, seat, PC.bestCards(S).best[0]); continue; }
    const L = BR.legal(S, seat), tr = BR.trumpOf(S);
    let c;
    if (!S.trick.length) c = L.reduce((a, x) => rank(x) > rank(a) ? x : a, L[0]);
    else {
      const w = BR.winnerOf(S.trick, tr), wc = S.trick.find(x => x.s === w).c;
      if (side(w) === 0) c = L.reduce((a, x) => rank(x) < rank(a) ? x : a, L[0]);
      else {
        const beats = L.filter(x => (suit(x) === suit(wc) && x > wc) || (suit(x) === tr && suit(wc) !== tr)).sort((a, b) => (suit(a) === tr) - (suit(b) === tr) || rank(a) - rank(b));
        c = beats.length ? beats[0] : L.reduce((a, x) => rank(x) < rank(a) ? x : a, L[0]);
      }
    }
    BR.play(S, seat, c);
  }
  return S.won[0];
}
// the main line (N–S: a best card; E–W: PC.defend) and how many N–S decisions had one right group only
function mainLine(S0, need) {
  const S = BR.clone(S0), line = []; let only = 0, choices = 0, first = -1;
  while (S.phase === 'play') {
    const seat = S.turn;
    let c;
    if ((seat & 1) === 0) {
      const b = PC.bestCards(S);
      const L = BR.legal(S, seat);
      const groups = new Set(); b.all.forEach(x => { if (x.t === b.val) groups.add(x.t + ':' + suit(x.c) + ':' + grp(b.all, x.c)); });
      if (L.length > 1 && distinctGroups(S, L) > 1) { choices++; const one = b.best.length < L.length && distinctGroups(S, b.best) === 1; if (one) only++; if (first < 0) first = one ? 1 : 0; }
      c = b.best.slice().sort((a, b2) => rank(b2) - rank(a))[0];
    } else c = PC.defend(S);
    line.push(c); BR.play(S, seat, c);
  }
  return { line, only, choices, won: S.won[0], first };
}
function grp() { return 0; }
// how many separate groups of equivalent cards are among `cards` (cards next to each other in rank, with nothing outstanding between)
function distinctGroups(S, cards) {
  const all = new Set(); S.hands.forEach(h => h.forEach(c => all.add(c))); S.trick.forEach(x => all.add(x.c));
  const cs = cards.slice().sort((a, b) => a - b); let n = 0;
  for (let i = 0; i < cs.length; i++) {
    if (i && suit(cs[i]) === suit(cs[i - 1])) { let gap = false; for (let x = cs[i - 1] + 1; x < cs[i]; x++) if (all.has(x) && !cards.includes(x)) { gap = true; break; } if (!gap) continue; }
    n++;
  }
  return n;
}
function randomEnding(k, tr, defend) {
  const d = BR.shuffled(rng), hands = [0, 1, 2, 3].map(i => d.slice(i * 13, i * 13 + k));
  const lead = Math.floor(rng() * 4);
  return { hands, tr, lead };
}
const out = [];
const t0 = Date.now();
for (const T of THEMES) {
  const got = [];
  let tries = 0;
  const want = PER;
  const byK = {};
  while (got.length < want && tries < 400000) {
    tries++;
    const k = T.k[got.length * T.k.length / want | 0];
    const tr = T.tr();
    const E = randomEnding(k, tr, T.def);
    const P = { h: E.hands.map(BR.handStr), tr, lead: E.lead, decl: T.def ? (rng() < .5 ? 1 : 3) : (rng() < .5 ? 0 : 2) };
    // the opening leader of a real contract is declarer's left-hand opponent — not required in an ending
    const S = PC.stateOf(P);
    const need = PC.nsMax(S);
    if (need === 0 || need === k) continue;          // nothing to find / everything is easy
    const g = greedy(S);
    if (g >= need) continue;                          // the plain line already works: too easy
    const M = mainLine(S, need);
    if (M.won !== need) { console.error('line mismatch', P); continue; }
    if (M.only < (k >= 6 ? 3 : k >= 5 ? 2 : 1) || M.first !== 1) continue;
    // the first decision of N–S should not be a free choice among many groups
    const key = P.h.join('|');
    if (got.some(x => x.h.join('|') === key)) continue;
    got.push(Object.assign(P, { n: need, k, only: M.only, gr: g, line: M.line.map(c => BR.name(c)).join(' ') }));
  }
  got.sort((a, b) => a.k - b.k || a.only - b.only);
  console.log(T.id, got.length, 'puzzles from', tries, 'deals', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  got.forEach((P, i) => out.push(Object.assign({ id: T.id + '-' + (i + 1), th: T.id }, P)));
}
const js = '/* コントラクトブリッジ — the double-dummy puzzles (bridge/puzzles-data.js). Built by tools/gen-puzzles.js — every answer solved by dds.js;\n   checked by tools/verify-puzzles.js. h: hands S W N E (♠.♥.♦.♣), tr: trump (4 NT), lead: seat on lead, decl: declarer, n: N–S target,\n   k: cards per hand, only: decisions with one right card on the main line, gr: tricks of the plain line, line: the main line. */\nwindow.BR_PUZZLES = ' + JSON.stringify(out).replace(/\},\{/g, '},\n{') + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'puzzles-data.js'), js);
console.log('wrote', out.length);
