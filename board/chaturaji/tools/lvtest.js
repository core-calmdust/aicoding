/* 設定の比べっこ: node chaturaji/tools/lvtest.js <rule> '<設定A json>' '<設定B json>' <局数> [seed]
   設定 = engine の LEVELS の1段と同じ形（例 {"look":1,"top":8} / {"roll":{"turns":8},"top":6,"ms":1500}）。A が黒＋黄、席を毎局入れ替え。 */
const E = require('../engine.js');
const [rule = 'biruni', ja, jb, N = 40, seed0 = 1] = process.argv.slice(2);
const A = JSON.parse(ja), B = JSON.parse(jb);
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let w = 0, l = 0, d = 0, mx = 0;
for (let g = 0; g < +N; g++) {
  const seed = +seed0 + (g >> 1), aTeam = g & 1, s = E.newGame(rule, null, seed), rnd = mulberry(seed * 77 + 5); let n = 0;
  while (!s.done && n++ < 4000) {
    if (s.ph === 'roll') { E.roll(s); continue; }
    const t0 = Date.now(), r = E.think(s, 1, { rnd, L: E.team(s.turn) === aTeam ? A : B }), k = s.turn; mx = Math.max(mx, Date.now() - t0);
    if (!r || !r.plan.length) { E.pass(s); continue; }
    for (const m of r.plan) { const mm = E.moves(s).find(x => x.f === m.f && x.t === m.t && x.pr === m.pr); if (!mm || s.turn !== k) break; E.apply(s, mm); if (s.done || s.turn !== k || s.ph !== 'move') break; }
    if (!s.done && s.turn === k && s.ph === 'move') E.pass(s);
  }
  if (s.done.draw) d++; else if (s.done.win === aTeam) w++; else l++;
}
const p = w / (w + l + d || 1), se = Math.sqrt(p * (1 - p) / (w + l + d || 1));
console.log(`A${ja} vs B${jb}: ${w}-${l}${d ? '-' + d : ''} ${(p * 100).toFixed(0)}% ±${(se * 196).toFixed(0)} maxThink ${mx}ms`);
