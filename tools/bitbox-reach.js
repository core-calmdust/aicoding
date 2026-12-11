// BITBOX MOCHI MOON: prove every dango, item spot and the perch of every stage can be reached with the game's own
// physics (bitbox/games/mochi/physics.js), including the fan spots. Breadth-first search over standing / climbing positions; each action is
// simulated frame by frame (walk, standing and running jumps short and full, left/right/none, holding up to catch
// poles, ladders, drop-through). Moving clouds are tried frozen at several points of their path.
//   node tools/bitbox-reach.js [stageNumber]
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { console, Math, Uint8Array, Object, Array, Error }; sb.window = sb; vm.createContext(sb);
for (const f of ['physics.js', 'stages.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../bitbox/games/mochi', f), 'utf8'), sb);
const Ph = sb.MochiPhys, ST = sb.MochiStages.concat(sb.MochiTutorial || []), K = Ph.K;   // the tutorial lessons too
const only = +process.argv[2] || 0;
let bad = 0;
ST.forEach((def, si) => {
  if (only && only !== si + 1) return;
  const base = Ph.makeLevel(def);
  const variants = base.clouds.length ? [0, 0.25, 0.5, 0.75, 1] : [0];
  const Ls = variants.map(k => { const L = Ph.makeLevel(def); L.blinkOn = true; for (const c of L.clouds) { c.x = c.x0 + (c.x1 - c.x0) * k; c.y = Math.round(c.y0 + (c.y1 - c.y0) * k); c.dx = 0; c.dy = 0; } return L; });
  const got = new Set(), items = new Set(), fans = new Set(); let perch = false;
  const seen = new Set(), Q = [];
  const key = (v, P) => `${P.st === 'ground' && !Ph.support(Ls[v], P.x, P.y)?.cloud ? '*' : v}|${P.st}|${Math.round(P.x / 2)}|${Math.round(P.y / 2)}`;
  const push = (v, P) => { const k = key(v, P); if (seen.has(k)) return; seen.add(k); Q.push([v, P]); };
  const mark = P => {
    base.dango.forEach((d, i) => { if (Ph.canTake(base, P, d.x, d.y, 7, 14)) got.add(i); });
    base.items.forEach((d, i) => { if (Ph.canTake(base, P, d.x, d.y, 12, 16)) items.add(i); });
    base.fans.forEach((d, i) => { if (Ph.canTake(base, P, d.x, d.y, 9, 18)) fans.add(i); });
    const pr = base.perch; if (P.x + 4 > pr.x && P.x - 4 < pr.x + 24 && P.y - 13 < pr.y && P.y > pr.y - 24) perch = true;
  };
  const clone = P => JSON.parse(JSON.stringify(P));
  // run inputs (a function of frame -> inp) until the player settles (ground/pole/ladder end) or maxF
  function sim(v, P0, inpAt, maxF, stopWhen) {
    const L = Ls[v]; const P = clone(P0); if (P.pole) P.pole = L.poles.find(p => p.c === P.pole.c && p.r0 === P.pole.r0);
    for (let f = 0; f < maxF; f++) {
      const inp = inpAt(f, P); Ph.step(P, inp, L); mark(P);
      if (P.y > 260) return null;
      if (f > 0 && stopWhen(P, f)) break;
    }
    return P;
  }
  const settled = (P, f) => (P.st === 'ground' && Math.abs(P.vx) < 0.01) || P.st === 'pole';
  for (let v = 0; v < Ls.length; v++) { const P = Ph.newPlayer(Ls[v]); push(v, P); }
  let n = 0;
  while (Q.length && n < 400000) {
    const [v0, P] = Q.shift(); n++; mark(P);
    const sup = P.st === 'ground' ? Ph.support(Ls[v0], P.x, P.y) : null;
    const vs = P.st === 'ground' && !(sup && sup.cloud) ? Ls.map((_, i) => i) : [v0];
    if (sup && sup.cloud) { // ride the cloud: the same spot on it at the other points of its path
      const ci = Ls[v0].clouds.indexOf(sup.cloud), ox = P.x - sup.cloud.x;
      Ls.forEach((L2, v2) => { if (v2 === v0) return; const c2 = L2.clouds[ci]; const P2 = clone(P); P2.x = c2.x + ox; P2.y = c2.y; push(v2, P2); });
    }
    for (const v of vs) {
      if (P.st === 'ground') {
        for (const d of [-1, 1]) for (const hold of [2, 6]) {
          const r = sim(v, P, f => ({ l: d < 0 && f < hold, r: d > 0 && f < hold }), 200, settled); if (r) push(v, r);
        }
        for (const d of [-1, 0, 1]) for (const jh of [3, 9, 40]) for (const run of (d ? [0, 1] : [0])) for (const up of (base.poles.length ? [0, 1] : [0])) for (const late of (d ? [0, 12] : [0])) {
          const P1 = clone(P); if (run) P1.vx = d * K.WALK;
          const r = sim(v, P1, (f, Q2) => { const go = (f < 2 || Q2.st !== 'ground') && (late ? f >= late : true); return { l: d < 0 && go, r: d > 0 && go, u: !!up && f > 6, jp: f === 0, jh: f < jh }; }, 240, (Q2, f) => f > 2 && settled(Q2, f));
          if (r) push(v, r);
        }
        // ladders
        for (const dir of ['u', 'd']) {
          const r = sim(v, P, f => ({ [dir]: true }), 300, (Q2, f) => Q2.st !== 'lad' && f > 1); if (r && r.st === 'ground') push(v, r);
          const r2 = sim(v, P, f => ({ [dir]: true }), 12, () => false); if (r2 && r2.st === 'lad') { for (const d of [-1, 1]) { const r3 = sim(v, r2, (f, Q2) => ({ jp: f === 0, l: d < 0 && (f < 2 || Q2.st !== 'ground'), r: d > 0 && (f < 2 || Q2.st !== 'ground'), jh: true }), 200, (Q2, f) => f > 2 && settled(Q2, f)); if (r3) push(v, r3); } }
        }
        // drop through
        { const r = sim(v, P, f => ({ d: true, jp: f === 0 }), 200, (Q2, f) => f > 2 && settled(Q2, f)); if (r) push(v, r); }
        // grab a pole from the floor
        { const r = sim(v, P, f => ({ u: true }), 2, () => false); if (r && r.st === 'pole') push(v, r); }
      } else if (P.st === 'pole') {
        for (const dir of ['u', 'd']) { const r = sim(v, P, f => ({ [dir]: true }), 8, (Q2) => Q2.st !== 'pole'); if (r) push(v, r); }
        for (const d of [-1, 1]) for (const jh of [4, 40]) { const r = sim(v, P, (f, Q2) => ({ jp: f === 0, l: d < 0 && (f < 2 || Q2.st !== 'ground'), r: d > 0 && (f < 2 || Q2.st !== 'ground'), jh: f < jh }), 240, (Q2, f) => f > 2 && settled(Q2, f) && Q2.st !== 'pole'); if (r) push(v, r); }
        { const r = sim(v, P, f => ({ d: true }), 200, (Q2, f) => Q2.st === 'ground'); if (r) push(v, r); }
      }
    }
  }
  const miss = base.dango.map((d, i) => got.has(i) ? null : `(${(d.x - 4) / 8},${d.y / 8})`).filter(Boolean);
  const missI = base.items.map((d, i) => items.has(i) ? null : `(${(d.x - 4) / 8},${d.y / 8})`).filter(Boolean);
  const missF = base.fans.map((d, i) => fans.has(i) ? null : `(${(d.x - 4) / 8},${d.y / 8})`).filter(Boolean);
  const ok = !miss.length && !missI.length && !missF.length && (perch || (def.goal && def.goal !== 'moon'));   // a tutorial lesson has no tengu unless its goal is the Moon Mochi
  if (!ok) bad++;
  console.log(`stage ${si + 1} ${def.name.padEnd(15)} ${ok ? 'OK ' : 'NG '} states ${seen.size}  dango ${got.size}/${base.dango.length}${miss.length ? '  missing ' + miss.join(' ') : ''}${missI.length ? '  items missing ' + missI.join(' ') : ''}${missF.length ? '  fans missing ' + missF.join(' ') : ''}  fans ${fans.size}/${base.fans.length}${perch || (def.goal && def.goal !== 'moon') ? '' : '  PERCH UNREACHABLE'}`);
});
process.exit(bad ? 1 : 0);
