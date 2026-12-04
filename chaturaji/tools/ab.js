/* 評価の比べっこ: node chaturaji/tools/ab.js <rule> <Lv> <games> '<TUNE A json>' '<TUNE B json>' [seed]
   同じ Lv で評価の定数だけ違う2つを、同盟戦で席を入れ替えて対戦させる（A の勝率）。 */
const E = require('../engine.js');
const [rule = 'biruni', LV = 8, N = 100, ja = '{}', jb = '{}', seed0 = 1] = process.argv.slice(2);
const TA = Object.assign({}, E.TUNE, JSON.parse(ja)), TB = Object.assign({}, E.TUNE, JSON.parse(jb));
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let w = 0, l = 0, d = 0;
for (let g = 0; g < +N; g++) {
  const seed = +seed0 + (g >> 1), aTeam = g & 1, s = E.newGame(rule, null, seed), rnd = mulberry(seed * 77 + 5); let n = 0;
  while (!s.done && n++ < 4000) {
    if (s.ph === 'roll') { E.roll(s); continue; }
    Object.assign(E.TUNE, E.team(s.turn) === aTeam ? TA : TB);
    const r = E.think(s, +LV, { rnd }), k = s.turn; if (!r || !r.plan.length) { E.pass(s); continue; }
    for (const m of r.plan) { const mm = E.moves(s).find(x => x.f === m.f && x.t === m.t && x.pr === m.pr); if (!mm || s.turn !== k) break; E.apply(s, mm); if (s.done || s.turn !== k || s.ph !== 'move') break; }
    if (!s.done && s.turn === k && s.ph === 'move') E.pass(s);
  }
  if (s.done.draw) d++; else if (s.done.win === aTeam) w++; else l++;
}
console.log(`Lv.${LV} A${ja} vs B${jb}: ${w}-${l}${d ? '-' + d : ''} (${Math.round(w / (w + l + d) * 100)}%)`);
