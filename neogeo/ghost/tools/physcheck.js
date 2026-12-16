// The C physics (src/phys.c, fixed point) against the browser's physics.js on every course, with the same random
// inputs: `node tools/physcheck.js [frames]`. Builds the C on the PC (gcc -DHOST). Reports the worst gap per course.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const D = path.join(__dirname, '..'), R = path.join(D, '../..'), T = '/tmp/gtphys'; fs.mkdirSync(T, { recursive: true });
require(R + '/bitbox/games/ghost/physics.js'); require(R + '/bitbox/games/ghost/stages.js');
const P = globalThis.GhostPhys, G = globalThis.GhostStages;
cp.execSync(`gcc -O1 -w -DHOST -I${D}/src -I${D}/data -o ${T}/phys ${D}/tools/host/physmain.c ${D}/tools/host/hostrt.c ${D}/src/phys.c ${D}/src/fxm.c ${D}/data/stages.c`, { stdio: "inherit" });
const N = +process.argv[2] || 4000;
const courses = [];
for (let i = 0; i < 16; i++) courses.push(G.build(i));
for (let i = 0; i < G.TUT.length; i++) courses.push(G.buildTut(i));
courses.push(G.buildBonus());
let bad = 0;
courses.forEach((L, ci) => {
  if (!L.rails) return;
  delete L.cruise; delete L.fast; delete L.slow;
  for (let trial = 0; trial < 3; trial++) {
    let s = ci * 7 + trial * 1000 + 1; const rnd = () => (s = (s * 1103515245 + 12345) >>> 0) / 4294967296;
    const ins = Buffer.alloc(N); let hold = 0, sp = 0;
    for (let f = 0; f < N; f++) {
      if (rnd() < 0.02) sp = (rnd() * 4) | 0;   // 0 none 1 left 2 right
      let b = sp === 1 ? 1 : sp === 2 ? 2 : 0;
      if (rnd() < 0.3) b |= rnd() < 0.5 ? 4 : 8;
      if (hold) { hold--; b |= 32; } else if (rnd() < 0.015 * (trial + 1)) { hold = (rnd() * 20) | 0; b |= 48; }
      ins[f] = b;
    }
    fs.writeFileSync(T + '/in.bin', ins);
    const x0 = L.rails[0].x0 + 8;
    const out = cp.execFileSync(T + '/phys', [ci, T + '/in.bin', x0], { maxBuffer: 1 << 28 }).toString().trim().split('\n').map(l => l.split(' ').map(Number));
    // step by step: the browser's step from the C's state of the frame before, against the C's next state
    const EVN = { jump: 1, land: 2, fork: 4, off: 8, clack: 16 };
    let worst = 0, wf = -1, first = -1, nbad = 0; const C0 = P.newCart(L, x0);
    for (let f = 0; f < out.length; f++) {
      const p = f ? out[f - 1] : null;
      const C = p ? { x: p[1], y: p[2], rail: p[3], vx: p[5], vy: p[6], coy: p[7], buf: p[8], jumping: !!p[9], air: p[10] } : Object.assign({}, C0);
      const b = ins[f], ev = P.step(C, { l: b & 1, r: b & 2, u: b & 4, d: b & 8, jp: b & 16, jh: b & 32 }, L).reduce((a, e) => a | EVN[e], 0);
      const o = out[f], d = Math.max(Math.abs(o[1] - C.x), Math.abs(o[2] - C.y), Math.abs(o[5] - C.vx), Math.abs(o[6] - C.vy));
      if (d > worst) { worst = d; wf = f; }
      if (o[3] !== C.rail || o[4] !== ev || d > 0.01) { nbad++; if (first < 0) first = f;
        if (process.env.DBG && nbad < 4) console.log('  f', f, 'in', b, 'from', p && p.join(' '), '\n   C ', o.join(' '), '\n   JS', C.x.toFixed(6), C.y.toFixed(6), C.rail, ev, C.vx.toFixed(6), C.vy.toFixed(6), C.coy, C.buf, C.jumping, C.air); }
    }
    const ok = first < 0;
    if (!ok) bad++;
    if (!ok || trial === 0) console.log(`course ${ci} (${L.name || ''}) trial ${trial}: frames ${out.length} worst ${worst.toFixed(4)} @${wf}` + (first >= 0 ? ` ${nbad} steps differ, first @${first}` : '') + (ok ? '' : '  <-- BAD'));
  }
});
console.log(bad ? bad + ' runs differ' : 'all runs agree');
