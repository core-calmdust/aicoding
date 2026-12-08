// Flick Links — no course without wind (2026-12-08 ユーザー：無風のコースを極力無くしたい（屋内であれ）／屋内系は弱め／海底は水流というてい)
//   node golf/tools/wind_patch.js   → rewrites the wind of the holes in golf/holes.js that have (almost) none
// The layouts are not regenerated (a regeneration would change every hole of the course): only `wind` is filled in, from the hole's own
// seed, so the result is the same every run. Run it again after gen_holes.js makes a hole whose wind came out under the floor.
const fs = require('fs'), path = require('path'), F = path.join(__dirname, '..', 'holes.js');
// [min, max] cm/s² for a hole that has less than min — indoors: a draught (level 1); the sea floor: a current; open space: the solar wind
// (同日 ユーザー：全体的にもう少し強めに — the floors on the stronger scale: 70·(m/70)^0.7)
const FLOOR = { factory: [11, 20], toy: [11, 19], clock: [11, 20], crystal: [11, 20], giant: [11, 19], reef: [20, 40], moon: [11, 18], galaxy: [11, 18] }, DEF = [11, 17];
if (typeof window === 'undefined') global.window = global;
const src = fs.readFileSync(F, 'utf8'), H = require(F), G = H && H.holes ? H : global.GolfHoles;
let n = 0;
for (const c of G.courses) for (const id of c.holes) { const h = G.holes[id], w = h.wind || [0, 0], v = Math.hypot(w[0], w[1]), [a, b] = FLOOR[c.id] || DEF; if (v >= a - .5) continue;
  let s = ((h.seed || 1) * 2654435761 + 97) >>> 0; const R = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const m = a + R() * (b - a), an = v >= 1 ? Math.atan2(w[1], w[0]) : R() * 6.2832; h.wind = [Math.round(Math.cos(an) * m), Math.round(Math.sin(an) * m)]; n++; }
const i = src.indexOf('GolfHoles = ') + 12, j = src.indexOf(';\nif (typeof module');
fs.writeFileSync(F, src.slice(0, i) + JSON.stringify(G) + src.slice(j));
console.log('wind set on', n, 'holes');
