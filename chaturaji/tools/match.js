/* チャトラジ — self-play: node chaturaji/tools/match.js <rule> <LvA> <LvB> <games> [seed]
   The partnership game: Lv A plays seats 0 + 2, Lv B seats 1 + 3; the sides swap every game (same seed for the pair).
   Four alone (ffa): Lv A plays seat (g % 4), Lv B the other three; the score is A's wins. */
const E = require('../engine.js');
const [rule = 'biruni', A = 5, B = 3, N = 20, seed0 = 1] = process.argv.slice(2);
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function game(lvOf, seed) {
  const s = E.newGame(rule, null, seed), rnd = mulberry(seed * 77 + 5); let n = 0, ms = 0, turns = 0;
  while (!s.done && n++ < 4000) {
    if (s.ph === 'roll') { E.roll(s); continue; }
    const t0 = Date.now(), r = E.think(s, lvOf(s.turn), { rnd }); ms = Math.max(ms, Date.now() - t0); turns++;
    const k = s.turn; if (!r || !r.plan.length) { E.pass(s); continue; }
    for (const m of r.plan) { const mm = E.moves(s).find(x => x.f === m.f && x.t === m.t && x.pr === m.pr); if (!mm || s.turn !== k) break; E.apply(s, mm); if (s.done || s.turn !== k || s.ph !== 'move') break; }
    if (!s.done && s.turn === k && s.ph === 'move') E.pass(s);
  }
  return { s, ms, turns };
}
let w = 0, l = 0, d = 0, mx = 0, tt = 0;
for (let g = 0; g < +N; g++) {
  const seed = +seed0 + (rule === 'ffa' ? g : g >> 1);
  if (rule === 'ffa') { const me = g & 3, r = game(k => k === me ? +A : +B, seed); mx = Math.max(mx, r.ms); tt += r.turns; if (r.s.done.win === me) w++; else if (r.s.done.draw) d++; else l++; continue; }
  const aTeam = g & 1, r = game(k => E.team(k) === aTeam ? +A : +B, seed); mx = Math.max(mx, r.ms); tt += r.turns;
  if (r.s.done.draw) d++; else if (r.s.done.win === aTeam) w++; else l++;
}
console.log(`${rule} Lv.${A} vs Lv.${B}: ${w}-${l}${d ? '-' + d : ''} (${Math.round(w / (w + l + d || 1) * 100)}%) maxThink ${mx}ms avgTurns ${Math.round(tt / N)}`);
