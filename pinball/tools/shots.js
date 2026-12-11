// The shot map: which flip timing makes which shot (and the layout's health: escapes, stuck balls).
// node pinball/tools/shots.js [--side left|right|up|both] [--mode cradle|roll] [--svg out.svg]
//   cradle: the ball rests in the raised flipper's crook, the flipper drops and flips again after τ ms (a drop-catch flip)
//   roll:   the ball comes down the inlane and the flipper fires as it rolls (τ ms after it reaches the inlane's bottom)
const fs = require('fs');
const P = require('../engine.js'); global.PinPhys = P;
const TB = require('../tables/observatory.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const sides = (arg('--side', 'both') === 'both' ? ['left', 'right'] : [arg('--side')]);
const mode = arg('--mode', 'cradle');
const FEED = { left: [76, 340], right: [2 * TB.CX - 76, 340], up: [400, 820] };
function label(ev) {
  for (const e of ev) {
    if (e.type === 'railOut' && e.made) return 'RAMP:' + e.id;
    if (e.type === 'sw' && e.dev === 'scoop') return 'SCOOP';
  }
  const sw = ev.filter(e => e.type === 'sw' || e.type === 'railOut' || e.type === 'railIn');
  for (const e of sw) {
    if (e.type === 'railIn') return 'rampFail:' + e.id;
    if (e.dev === 'spinnerHit') return 'ORBIT-L';
    if (e.id === 'orbR') return 'ORBIT-R';
    if (e.dev === 'drop') return 'DROP:' + e.id;
    if (e.dev === 'target') return 'TGT:' + e.id;
    if (e.dev === 'bumper') return 'pop';
    if (e.dev === 'rollover' && /^lane/.test(e.id)) return 'lane';
  }
  return sw.length ? 'other:' + (sw[0].id || sw[0].dev) : 'none';
}
function trial(side, tau) {
  const T = TB.build(), w = P.World(T, 3);
  const [fx, fy] = FEED[side];
  const b = w.addBallAt(fx, fy, 0, -100);
  const btn = side === 'up' ? 'fu' : side;
  const flip = on => { if (side === 'up') { T.flippers.forEach(f => { if (f.id === 'fu') { if (on && !f.on) f.tOn = w.t; f.on = on; } }); } else w.flip(side, on); };
  const dt = 1 / 240; let t = 0, all = [], path = [];
  if (mode === 'cradle') {
    flip(true); for (let i = 0; i < 240 * 6; i++) { w.step(dt); }
    const q = w.balls[0]; if (!q || Math.hypot(q.vx, q.vy) > 30) return { out: 'noCradle', path: [] };
    flip(false); w.flush();
    for (let i = 0; i < 240 * 3; i++) { t += dt; if (Math.abs(t - tau / 1000) < dt / 2) flip(true); if (t > tau / 1000 + .35) flip(false); const ev = w.step(dt); all.push(...ev); const q2 = w.balls[0]; if (q2) path.push([q2.x, q2.y]); if (!w.balls.length) break; }
  } else {
    let t0 = null;
    for (let i = 0; i < 240 * 4; i++) { t += dt; const q = w.balls[0]; if (t0 == null && q && q.y < 220) t0 = t; if (t0 != null && Math.abs(t - t0 - tau / 1000) < dt / 2) flip(true); if (t0 != null && t > t0 + tau / 1000 + .35) flip(false); const ev = w.step(dt); all.push(...ev); const q2 = w.balls[0]; if (q2) path.push([q2.x, q2.y]); if (!w.balls.length) break; }
  }
  const q = w.balls[0]; let health = ''; let exitA = null; for (let i = 1; i < path.length; i++) if (path[i][1] > 280 && path[i - 1][1] <= 280) { exitA = Math.atan2(path[i][1] - path[i - 2][1], path[i][0] - path[i - 2][0]) * 180 / Math.PI; break; }
  path.forEach(([x, y]) => { if (x < 0 || x > T.W || y > T.H + 5) health = 'ESCAPE'; });
  return { out: label(all), path, health, drained: !q, maxV: w.stats.maxV, exitA };
}
const svgPaths = [];
for (const side of sides) {
  const row = [];
  for (let tau = 0; tau <= (mode === 'cradle' ? 960 : 300); tau += (mode === 'cradle' ? 16 : 10)) { const r = trial(side, tau); row.push(`${String(tau).padStart(3)}ms ${r.exitA != null ? r.exitA.toFixed(0) + '°' : '  -'} ${r.out}${r.health ? ' ' + r.health : ''} (vmax ${(r.maxV / 1000).toFixed(1)} m/s)`); svgPaths.push({ side, tau, path: r.path, out: r.out }); }
  console.log(`== ${side} flipper (${mode})\n` + row.join('\n'));
}
const out = arg('--svg');
if (out) {
  const T = TB.build(); const Y = y => T.H + 40 - y, X = x => x + 20;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${T.W + 40}" height="${T.H + 80}" style="background:#122"><g fill="none" stroke-linecap="round">`;
  T.prims.forEach(p => { if (p.t === 's') s += `<line x1="${X(p.ax)}" y1="${Y(p.ay)}" x2="${X(p.bx)}" y2="${Y(p.by)}" stroke="#9ab" stroke-width="${Math.max(1, p.r * 2)}"/>`; else s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${p.r}" stroke="#fd6"/>`; });
  T.rails.forEach(r => { s += `<polyline points="${r.path.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}" stroke="#39f5" stroke-width="20"/>`; });
  const C = { RAMP: '#3af', SCOOP: '#f0f', ORBIT: '#ff0', DROP: '#0ff', TGT: '#6f6', pop: '#f55', lane: '#fa0' };
  svgPaths.forEach(p => { const k = Object.keys(C).find(k => p.out.startsWith(k)); s += `<polyline points="${p.path.filter((q, i) => i % 3 === 0).slice(0, 300).map(q => X(q[0]) + ',' + Y(q[1])).join(' ')}" stroke="${k ? C[k] : '#fff4'}" stroke-width="1" opacity=".8"/>`; });
  fs.writeFileSync(out, s + '</g></svg>');
}
