// The shot fan: a ball launched from a flipper's sweet spot at angle φ (speed v) — what it hits first. Shows which feature
// sits where in each flipper's fan, how wide each window is, and the paths (--svg).
// node pinball/tools/fan.js [--v 4500] [--svg out.svg] [--lifts] (the up-posts raised) [--comet 0…1] (the comet up, parked there)
const fs = require('fs');
const P = require('../engine.js'); global.PinPhys = P;
const TB = require('../tables/observatory.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const V = +arg('--v', 4500);
function label(ev) {
  for (const e of ev) { if (e.type === 'railOut' && e.made) return 'RAMP:' + e.id; if (e.type === 'sw' && e.dev === 'scoop') return 'SCOOP'; }
  for (const e of ev) {
    if (e.type === 'railIn') return 'rampFail:' + e.id;
    if (e.type !== 'sw') continue;
    if (e.dev === 'spinnerHit') return 'ORBIT-L';
    if (e.id === 'orbR') return 'ORBIT-R';
    if (e.dev === 'drop') return 'DROP';
    if (e.dev === 'target') return 'TGT:' + e.id;
    if (e.dev === 'mover') return 'COMET';
    if (e.dev === 'bumper') return 'pop';
    if (e.dev === 'rollover' && /^lane/.test(e.id)) return 'lane';
    if (e.dev === 'sling') return 'sling';
  }
  const h = ev.find(e => e.type === 'hit'); return h ? 'wall' : 'none';
}
const T0 = TB.build();
const starts = { left: [T0.flippers[0], 1], right: [T0.flippers[1], -1], up: [T0.flippers.find(f => f.id === 'fu'), -1] };
const paths = [];
for (const side of Object.keys(starts)) {
  const [f, sg] = starts[side]; if (!f) continue;
  const d = f.L * .6, a = f.rest + (f.up - f.rest) * .3, nx = -Math.sin(a) * sg, ny = Math.cos(a) * sg;
  const x = f.x + Math.cos(a) * d + nx * 24, y = f.y + Math.sin(a) * d + ny * 24;
  let row = [], prev = '', from = 0;
  for (let phi = 30; phi <= 150; phi += 1) {
    const T = TB.build(); T.flippers.forEach(q => { q.a = q.rest; });
    if (process.argv.includes('--lifts')) T.lifts.forEach(L => { L.up = true; L.h = 1; L.ps.forEach(q => { q.on = true; }); });
    if (arg('--comet') != null) T.movers.forEach(M => { M.up = true; M.h = 1; M.pos = +arg('--comet'); M.speed = 0; M.x = M.p0[0] + (M.p1[0] - M.p0[0]) * M.pos; M.y = M.p0[1] + (M.p1[1] - M.p0[1]) * M.pos; });
    const w = P.World(T, 5); const b = w.addBallAt(x, y, Math.cos(phi * Math.PI / 180) * V, Math.sin(phi * Math.PI / 180) * V);
    const ev = [], path = [];
    for (let i = 0; i < 240 * 3 && w.balls.length; i++) { ev.push(...w.step(1 / 240)); const q = w.balls[0]; if (q) path.push([q.x, q.y]); const Lb = label(ev); if (Lb !== 'none' && Lb !== 'wall' && !Lb.startsWith('rampFail') && i > 10) { for (let k = 0; k < 40 && w.balls.length; k++) { w.step(1 / 240); const q2 = w.balls[0]; if (q2) path.push([q2.x, q2.y]); } break; } }
    const L = label(ev);
    if (L !== prev) { if (prev) row.push(`${from}-${phi - 1}° ${prev}`); prev = L; from = phi; }
    paths.push({ side, phi, L, path });
  }
  row.push(`${from}-150° ${prev}`);
  console.log(`== ${side} (from ${x.toFixed(0)},${y.toFixed(0)}, ${V / 1000} m/s)\n  ` + row.join('\n  '));
}
const out = arg('--svg');
if (out) {
  const T = TB.build(); const Y = y => T.H + 40 - y, X = x => x + 20;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${T.W + 40}" height="${T.H + 80}" style="background:#122"><g fill="none" stroke-linecap="round">`;
  T.prims.forEach(p => { if (p.t === 's') s += `<line x1="${X(p.ax)}" y1="${Y(p.ay)}" x2="${X(p.bx)}" y2="${Y(p.by)}" stroke="#9ab" stroke-width="${Math.max(1, p.r * 2)}"/>`; else s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${p.r}" stroke="#fd6"/>`; });
  T.rails.forEach(r => { s += `<polyline points="${r.path.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}" stroke="#39f4" stroke-width="20"/>`; });
  const C = { RAMP: '#3af', SCOOP: '#f0f', ORBIT: '#ff0', DROP: '#0ff', TGT: '#6f6', pop: '#f55', lane: '#fa0' };
  paths.filter(p => p.side === (arg('--only') || p.side)).forEach(p => { const k = Object.keys(C).find(k => p.L.startsWith(k)); s += `<polyline points="${p.path.filter((q, i) => i % 2 === 0).map(q => X(q[0]) + ',' + Y(q[1])).join(' ')}" stroke="${k ? C[k] : '#fff3'}" stroke-width="1" opacity=".8"/>`; });
  fs.writeFileSync(out, s + '</g></svg>');
}
