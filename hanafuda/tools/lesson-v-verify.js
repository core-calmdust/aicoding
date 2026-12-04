// node hanafuda/tools/lesson-v-verify.js : checks the answers of the added rules' lessons (lessons-v.js)
//  - captures: the answer gives the most (yaku and card points) by the engine
//  - stop / go on, block, discard: the AI (Lv.10) reads the same position from many random deals of the unseen cards
//  - おいちょかぶ: draw / stand by counting all completions
const HF = require('../engine.js'); global.HF = HF;
const V = require('../engine-v.js'); global.HFV = V;
const AI = require('../ai-v.js');
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const vm = global.window = { HFApp: { LANG: () => 'ja', t: k => k, esc: s => s }, HF, HFCards: {} };
global.self = global; global.document = { addEventListener() {} };
require('../lessons-v.js');
const CATS = global.window.HFVLessons.CATS;
const R = it => Object.fromEntries(it.rows.map(r => [r[0], r[1]]));

// h1: the cherry ribbon makes Poetry Ribbons (a dekiyaku); the curtain does not
{ const it = CATS.hachi.items[0], r = R(it); const a = V.dekiyaku(r.caps.concat([11, 9])), b = V.dekiyaku(r.caps.concat([11, 8]));
  ok(it.ans === 9 && a.some(y => y.id === 'akatan') && !b.length, 'h1 赤短 by the cherry ribbon'); }
// h2
{ const it = CATS.hachi.items[1]; ok(V.teyaku(R(it).hand).list.map(y => y.id).join() === it.ans, 'h2 はねけん'); }
// h3: stop beats going on (AI read, several seeds)
{ const it = CATS.hachi.items[2], r = R(it);
  const used = new Set([].concat(r.caps, r.opp1, r.field));
  const rest = [...Array(48).keys()].filter(c => !used.has(c));
  let wins = 0, N = 6;
  for (let k = 0; k < N; k++) {
    const rr = HF.rng(100 + k), u = HF.shuffle(rest.slice(), rr);
    const s = V.layout('hachi', { hands: [u.slice(0, 3), u.slice(3, 7), u.slice(7, 11)], field: r.field, caps: [r.caps, r.opp1, []], draws: [], oya: 0 });
    s.deki[0] = V.dekiyaku(r.caps); s.phase = 'sage'; s.turn = 0;
    const res = AI.choose(s, 10, 7 + k), sc = Object.fromEntries(res.scores.map(x => [x.a, x.v]));
    if (sc.stop > sc.sage) wins++;
  }
  ok(wins >= 5, `h3 勝負 > 下げ (${wins}/${N})`); }
// n1: the most yaku points
{ const it = CATS.hana.items[0], r = R(it), O = V.opts('hana');
  const val = (hc) => { const f = r.field.find(x => HF.month(x) === HF.month(hc)); if (f == null) return -1; const caps = r.caps.concat([hc, f]); return V.hanaYaku(caps, O).reduce((a, y) => a + y.pts, 0) * 2 + V.sumPts([hc, f]); };
  const best = r.hand.reduce((b, c) => val(c) > val(b) ? c : b);
  ok(best === it.ans, 'n1 best capture = ' + best); }
// n2 / n3: the AI's choice from the position (seat 0 to play), many deals of the unseen cards
{ const it = CATS.hana.items[2], r = R(it); const s = V.layout('hana', { hands: [r.hand, [], []], field: r.field, draws: [], oya: 0 }); const got = c => { const x = V.apply(s, c); return x.caps[0].length; };
  ok(r.hand.every(c => c === it.ans || got(c) < got(it.ans)) && got(it.ans) === 4, 'n3 the fourth cherry takes three'); }
for (const [k, it] of [['n2', CATS.hana.items[1]]]) {
  const r = R(it), used = new Set([].concat(r.hand, r.field, r.opp1 || []));
  const rest = [...Array(48).keys()].filter(c => !used.has(c));
  let hit = 0, N = 6;
  for (let j = 0; j < N; j++) {
    const rr = HF.rng(200 + j), u = HF.shuffle(rest.slice(), rr), n = r.hand.length;
    const s = V.layout('hana', { hands: [r.hand, u.slice(0, n), u.slice(n, 2 * n)], field: r.field, caps: [[], r.opp1 || [], []], draws: [], oya: 0 });
    if (AI.choose(s, 10, 31 + j).action === it.ans) hit++;
  }
  ok(hit >= 4, `${k} AI picks ${it.ans} (${hit}/${N})`);
}
// おいちょかぶ: exact count over every (dealer cards, third card) completion with the dealer's 4-5 habit
function childEVexact(pile, o) {
  const O = V.oicho, seen = new Set(pile), u = [...Array(40).keys()].filter(c => !seen.has(c));
  let d = 0, s = 0, n = 0;
  for (let a = 0; a < u.length; a++) for (let b = 0; b < u.length; b++) if (b !== a) for (let x = 0; x < u.length; x++) if (x !== a && x !== b) {
    let dc = [u[a], u[b]]; const rule = O.drawRule(dc, true, o);
    if (rule === 'must' || (rule === 'may' && O.val(dc) <= 5)) { const y = u.find((c, i) => i !== a && i !== b && i !== x); dc = dc.concat([y]); }
    s += O.compare(pile, dc, o); d += O.compare(pile.concat([u[x]]), dc, o); n++;
  }
  return { draw: d / n, stand: s / n };
}
{ const o = V.opts('oicho');
  const e1 = childEVexact(R(CATS.oicho.items[0]).yours, o); ok(e1.draw > e1.stand, `o1 4: draw ${e1.draw.toFixed(3)} > stand ${e1.stand.toFixed(3)}`);
  const e2 = childEVexact(R(CATS.oicho.items[1]).yours, o); ok(e2.stand > e2.draw, `o2 シッピン: stand ${e2.stand.toFixed(3)} > draw ${e2.draw.toFixed(3)}`);
  ok(HF.month(CATS.oicho.items[2].ans) + 1 === 1, 'o3 the pile of a 1'); }
console.log(fail ? fail + ' FAILED' : 'all lesson answers ok');
process.exit(fail ? 1 : 0);
