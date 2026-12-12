// PETTANTAN! (Famicom): prove every dango, item spot, fan and the perch of every stage can be reached with the ROM's own
// fixed-point physics (phys.js). Breadth-first search like tools/bitbox-reach.js for the arcade.
//   node famicom/mochi/tools/reach.js [stageNumber] [--map] [--tut]
'use strict';
const Ph = require('./phys.js'), { STAGES: ST, TUT } = require('./stages.js'), K = Ph.K, PX = Ph.PX;
const STAGES = process.argv.includes('--tut') ? TUT : ST;   // --tut: the tutorial's lessons (no fruit; the perch only in the Moon lesson)
const only = +process.argv[2] || 0, showMap = process.argv.includes('--map');
let bad = 0;
function map(L) {
  const ch = { 0: '.', 1: '#', 2: '=', 3: 'H', 4: 'H', 5: '|', 6: '<', 7: '>', 8: '~', 9: ':', 10: '^' };
  const rows = [];
  for (let r = 0; r < Ph.H; r++) { let s = ''; for (let c = 0; c < Ph.W; c++) s += ch[L.g[r * Ph.W + c]]; rows.push(s.split('')); }
  for (const d of L.dango) rows[d.r - 1][d.c] = 'o';
  for (const s of L.springs) { rows[s.y / 8 - 1][s.x / 8] = 'S'; rows[s.y / 8 - 1][s.x / 8 + 1] = 'S'; }
  for (const f of L.fans) rows[f.y / 8 - 1][(f.x - 4) / 8] = 'F';
  for (const e of L.spawns) if (e.y / 8 - 1 >= 0 && e.y / 8 - 1 < 28) rows[e.y / 8 - 1][(e.x - 4) / 8] = e.type[0].toUpperCase();
  for (let i = 0; i < 3; i++) rows[L.perch.y / 8 - 1][(L.perch.x >> 3) + i] = 'T';
  return rows.map((r, i) => String(i).padStart(2) + ' ' + r.join('')).join('\n');
}
STAGES.forEach((def, si) => {
  if (only && only !== si + 1) return;
  const base = Ph.makeLevel(def);
  if (showMap) console.log(map(base));
  const variants = base.clouds.length ? [0, 0.25, 0.5, 0.75, 1] : [0];
  const Ls = variants.map(k => { const L = Ph.makeLevel(def); L.blinkOn = true; for (const c of L.clouds) { c.x = Math.round((c.x0 + (c.x1 - c.x0) * k) * PX); c.y = Math.round(c.y0 + (c.y1 - c.y0) * k); c.dx = 0; c.dy = 0; } return L; });
  const got = new Set(), items = new Set(), fans = new Set(); let perch = false;
  const seen = new Set(), Q = [];
  const key = (v, P) => { const s = P.st === 'ground' ? Ph.support(Ls[v], P.x, P.y) : null; return `${P.st === 'ground' && !(s && s.cloud) ? '*' : v}|${P.st}|${P.x >> 9}|${P.y >> 9}`; };
  const push = (v, P) => { const k = key(v, P); if (seen.has(k)) return; seen.add(k); Q.push([v, P]); };
  const mark = P => {
    base.dango.forEach((d, i) => { if (Ph.canTake(base, P, d.x, d.y, 7, 14)) got.add(i); });
    base.items.forEach((d, i) => { if (Ph.canTake(base, P, d.x, d.y, 12, 16)) items.add(i); });
    base.fans.forEach((d, i) => { if (Ph.canTake(base, P, d.x, d.y, 9, 18)) fans.add(i); });
    const pr = base.perch, px = P.x >> 8, py = P.y >> 8; if (px + 4 > pr.x && px - 4 < pr.x + 24 && py - 13 < pr.y && py > pr.y - 24) perch = true;
  };
  const clone = P => JSON.parse(JSON.stringify(P));
  function sim(v, P0, inpAt, maxF, stopWhen) {
    const L = Ls[v]; const P = clone(P0); if (P.pole) P.pole = L.poles.find(p => p.c === P.pole.c && p.r0 === P.pole.r0);
    for (let f = 0; f < maxF; f++) {
      const inp = inpAt(f, P); Ph.step(P, inp, L); mark(P);
      if ((P.y >> 8) > 250) return null;
      if (f > 0 && stopWhen(P, f)) break;
    }
    return P;
  }
  const settled = P => (P.st === 'ground' && P.vx === 0) || P.st === 'pole';
  for (let v = 0; v < Ls.length; v++) push(v, Ph.newPlayer(Ls[v]));
  let n = 0;
  while (Q.length && n < 400000) {
    const [v0, P] = Q.shift(); n++; mark(P);
    const sup = P.st === 'ground' ? Ph.support(Ls[v0], P.x, P.y) : null;
    const vs = P.st === 'ground' && !(sup && sup.cloud) ? Ls.map((_, i) => i) : [v0];
    if (sup && sup.cloud) {
      const ci = Ls[v0].clouds.indexOf(sup.cloud), ox = P.x - sup.cloud.x;
      Ls.forEach((L2, v2) => { if (v2 === v0) return; const c2 = L2.clouds[ci]; const P2 = clone(P); P2.x = (c2.x + ox) & 0xffff; P2.y = c2.y * PX; push(v2, P2); });
    }
    for (const v of vs) {
      if (P.st === 'ground') {
        for (const d of [-1, 1]) for (const hold of [2, 6]) { const r = sim(v, P, f => ({ l: d < 0 && f < hold, r: d > 0 && f < hold }), 200, settled); if (r) push(v, r); }
        for (const d of [-1, 0, 1]) for (const jh of [3, 9, 40]) for (const run of (d ? [0, 1] : [0])) for (const up of (base.poles.length ? [0, 1] : [0])) for (const late of (d ? [0, 12] : [0])) {
          const P1 = clone(P); if (run) P1.vx = d * K.WALK;
          const r = sim(v, P1, (f, Q2) => { const go = (f < 2 || Q2.st !== 'ground') && (late ? f >= late : true); return { l: d < 0 && go, r: d > 0 && go, u: !!up && f > 6, jp: f === 0, jh: f < jh }; }, 240, (Q2, f) => f > 2 && settled(Q2));
          if (r) push(v, r);
        }
        for (const dir of ['u', 'd']) {
          const r = sim(v, P, () => ({ [dir]: true }), 300, (Q2, f) => Q2.st !== 'lad' && f > 1); if (r && r.st === 'ground') push(v, r);
          const r2 = sim(v, P, () => ({ [dir]: true }), 12, () => false);
          if (r2 && r2.st === 'lad') for (const d of [-1, 1]) { const r3 = sim(v, r2, (f, Q2) => ({ jp: f === 0, l: d < 0 && (f < 2 || Q2.st !== 'ground'), r: d > 0 && (f < 2 || Q2.st !== 'ground'), jh: true }), 200, (Q2, f) => f > 2 && settled(Q2)); if (r3) push(v, r3); }
        }
        { const r = sim(v, P, f => ({ d: true, jp: f === 0 }), 200, (Q2, f) => f > 2 && settled(Q2)); if (r) push(v, r); }
        { const r = sim(v, P, () => ({ u: true }), 2, () => false); if (r && r.st === 'pole') push(v, r); }
      } else if (P.st === 'pole') {
        for (const dir of ['u', 'd']) { const r = sim(v, P, () => ({ [dir]: true }), 8, Q2 => Q2.st !== 'pole'); if (r) push(v, r); }
        for (const d of [-1, 1]) for (const jh of [4, 40]) { const r = sim(v, P, (f, Q2) => ({ jp: f === 0, l: d < 0 && (f < 2 || Q2.st !== 'ground'), r: d > 0 && (f < 2 || Q2.st !== 'ground'), jh: f < jh }), 240, (Q2, f) => f > 2 && settled(Q2) && Q2.st !== 'pole'); if (r) push(v, r); }
        { const r = sim(v, P, () => ({ d: true }), 200, Q2 => Q2.st === 'ground'); if (r) push(v, r); }
      }
    }
  }
  const fmt = d => `(${(d.x - 4) / 8},${d.y / 8})`;
  const tut = !!def.key; if (tut && def.goal !== 'moon') perch = true;
  const miss = base.dango.filter((d, i) => !got.has(i)).map(fmt), missI = tut ? [] : base.items.filter((d, i) => !items.has(i)).map(fmt), missF = base.fans.filter((d, i) => !fans.has(i)).map(fmt);
  const ok = !miss.length && !missI.length && !missF.length && perch;
  if (!ok) bad++;
  console.log(`${tut ? def.key.padEnd(6) : 'stage ' + (si + 1)} ${def.name.padEnd(15)} ${ok ? 'OK ' : 'NG '} states ${seen.size}  dango ${got.size}/${base.dango.length}${miss.length ? '  missing ' + miss.join(' ') : ''}${missI.length ? '  items missing ' + missI.join(' ') : ''}${missF.length ? '  fans missing ' + missF.join(' ') : ''}${perch ? '' : '  PERCH UNREACHABLE'}`);
});
process.exit(bad ? 1 : 0);
