// (2026-12-12 担当A) backgammon 追63: the play problems of the lessons are scored by rank on the stored values (board/backgammon/app.js
// problemPoints = the 3D BACKGAMMON.points: 20 × (n − 1 − plays better by 0.004+) / (n − 1)), so a play is judged wrong (under 16
// points, the 「ちがう」 headline) only by values that may carry an evaluation error. The values were a mix: 63 of 92 problems had been
// valued by an older engine or another depth (blitz 3: 11 plays crossed the 16-point line between the stored values and the engine's
// 2-ply now). Checks, for every play problem of every step:
//  - the stored values = the engine's 2-ply now (board/backgammon/tools/load.js, analyzePlays ply 2 on every legal play) within 0.002
//  - the answer is the best at 2-ply, and the best at 1-ply too or within 0.02 of it (the 1-ply / 2-ply disagreement is the error)
//  - every play the stored values judge wrong (under 16 points) is 0.02 or more below the best at 1-ply and at 2-ply: no play is
//    judged wrong inside the error band
// It reads every legal play at 2-ply (some minutes). Called from tools/lesson-facts.js backgammon; --write stores the 2-ply values.
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..');
function verify(opt) {
  const { BG: EN } = require(path.join(ROOT, 'board/backgammon/tools/load.js'));
  const file = path.join(ROOT, 'board/backgammon/lessons.json'), L = JSON.parse(fs.readFileSync(file, 'utf8')), out = [];
  const dec = s => { const p = new Int8Array(52); for (let i = 0; i < 52; i++) p[i] = parseInt(s[i], 16); return p; };
  const pts = (Lp, k) => { let r = Lp.findIndex(y => y[0] === k); if (r < 0) r = Lp.length - 1; const eff = Lp.filter(y => y[1] > Lp[r][1] + 0.004).length, n = Lp.length; return n <= 1 || eff === 0 ? 20 : Math.max(0, Math.round(20 * (n - 1 - eff) / (n - 1))); };
  let changed = 0;
  for (const s of L.steps) s.problems.forEach((P, i) => {
    if (P.kind !== 'play') return; const a = m => out.push({ step: s.id, q: i + 1, msg: '追63 ' + m });
    const p = dec(P.pos), sd = P.side, keyOf = m => { const x = p.slice(); for (let k = 0; k + 1 < m.length; k += 2) EN.apply(x, sd, m.charCodeAt(k) - 65, m.charCodeAt(k + 1) - 65); return EN.key(x); };
    const V = {}; for (const ply of [1, 2]) V[ply] = new Map(EN.analyzePlays(p, sd, P.dice[0], P.dice[1], { ply, keep1: 99, margin1: 99, keep2: 99, margin2: 99 }).map(x => [EN.key(x.pos), x.e]));
    const b1 = Math.max(...V[1].values()), b2 = Math.max(...V[2].values()), st = P.plays.map(([m, e]) => [keyOf(m), e, m]);
    if (opt && opt.write) { const nw = st.map(([k, e, m]) => [m, V[2].has(k) ? +V[2].get(k).toFixed(3) : e]).sort((x, y) => y[1] - x[1]); if (JSON.stringify(nw) !== JSON.stringify(P.plays)) { P.plays = nw; changed++; } return; }
    st.forEach(([k, e, m]) => { if (!V[2].has(k)) a(`${m} is not a legal play`); else if (Math.abs(V[2].get(k) - e) > 0.002) a(`${m} stored ${e}, 2-ply now ${V[2].get(k).toFixed(3)}`); });
    const ak = st[0][0];
    if (V[2].get(ak) < b2 - 1e-9) a(`the answer ${st[0][2]} is not the best at 2-ply`);
    if (V[1].get(ak) < b1 - 0.02) a(`the answer ${st[0][2]} is ${(b1 - V[1].get(ak)).toFixed(3)} below the best at 1-ply`);
    const SL = st.map(([k, e]) => [k, e]);
    st.forEach(([k, , m]) => { if (pts(SL, k) >= 16) return; const g1 = b1 - V[1].get(k), g2 = b2 - V[2].get(k); if (Math.min(g1, g2) < 0.02) a(`${m} is judged wrong (${pts(SL, k)} points) but only ${Math.min(g1, g2).toFixed(3)} below the best (1-ply ${g1.toFixed(3)}, 2-ply ${g2.toFixed(3)})`); });
  });
  if (opt && opt.write) { fs.writeFileSync(file, JSON.stringify(L)); console.log(`stored the 2-ply values in ${changed} problems`); }
  return out;
}
module.exports = { verify };
if (require.main === module) { const w = process.argv.includes('--write'), f = verify({ write: w }); if (!w) { f.forEach(x => console.log(`NG ${x.step} q${x.q}: ${x.msg}`)); console.log(f.length ? `${f.length} NG` : 'backgammon play problems (追63): the stored values are the 2-ply now, no play judged wrong within 0.02 of the best'); process.exitCode = f.length ? 1 : 0; } }
