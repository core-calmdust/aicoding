// RAPID RAFTERS — the river checker (claude/bitbox-rapid-spec.md §10).
//   node tools/bitbox-rapid-check.js [stage 1-5 | t1-t6 | all] [--logs N] [--easy] [--trace]
// 1. Width: at every 4 px of river, the water left free by the tall rocks (low rocks can be hopped) must leave a lane
//    the widest raft (six logs) fits through, with room to spare.
// 2. Ride: an autopilot that uses the game's own water and raft (river.js) searches ahead (a beam of the best rafts, six
//    frames per move: paddle left / none / right × on / none / hold back, and a hop) and must run the whole river to the
//    finish without a rock, a jam or the low ceiling touching the raft. Enemies are not ridden here: only the river.
// 3. Time (the flood clock, こあ2 2026-12-13): the ride is run again with the starting raft (four logs) and timed from
//    bell to bell (def.cps). Each stretch's time (def.tl, seconds) must give that ride between TL_MIN and TL_MAX of room:
//    the autopilot meets no enemies and never misses, a player does; but a clock looser than that never bites (time left
//    over carries on to the next stretch). Without def.tl it prints the times to write in.
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { window: {}, console, Math };
sb.window = sb; vm.createContext(sb);
for (const f of ['bitbox/games/rapid/river.js', 'bitbox/games/rapid/stages.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), sb, { filename: f });
const Rv = sb.RapidRiver, STAGES = sb.RapidStages, TUT = sb.RapidTutorial;
const args = process.argv.slice(2), opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const which = args.find(a => !a.startsWith('--') && !/^\d+$/.test(a) || /^[1-5]$/.test(a)) || 'all';
const TL_MIN = 1.2, TL_MAX = 1.55, TL_SUGGEST = 1.27;   // (こあ2 2026-12-15: at ×1.65 the clock was too loose; past TL_MAX is NG too. 12-19: the first rivers a little easier)
const LOGS = +(opt('--logs') || 6), EASY = args.includes('--easy'), TRACE = args.includes('--trace');

function widthCheck(def, L) {
  const need = Rv.halfW(LOGS) * 2 + 6; let worst = 1e9, at = -1, bad = [];
  for (let y = def.start[1]; y < (def.finish || L.len) ; y += 4) {
    const i = Rv.rowOf(L, y), segs = [];
    const chans = L.IL[i] >= 0 ? [[L.Lb[i], L.IL[i]], [L.IR[i], L.Rb[i]]] : [[L.Lb[i], L.Rb[i]]];
    let best = 0;
    for (const [a, b] of chans) {
      // cut the channel by the tall rocks across this row
      let free = [[a + 1, b - 1]];
      for (const r of Rv.rocksNear(L, y - 30, y + 30)) {
        if (!r.tall) continue;
        const dy = Math.abs(r.y - y); if (dy >= r.r + Rv.RAFT_HH) continue;
        const half = r.r;   // the rock's full width blocks every raft row that overlaps it
        free = free.flatMap(([u, v]) => { const x0 = r.x - half, x1 = r.x + half; if (x1 <= u || x0 >= v) return [[u, v]]; const o = []; if (x0 > u) o.push([u, x0]); if (x1 < v) o.push([x1, v]); return o; });
      }
      for (const [u, v] of free) best = Math.max(best, v - u);
    }
    if (best < worst) { worst = best; at = y; }
    if (best < need) bad.push(y);
  }
  return { worst, at, need, bad };
}

const ACTS = [];
for (const lr of [-1, 0, 1]) for (const ud of [-1, 0, 1]) for (const hop of [0, 1]) ACTS.push({ l: lr < 0, r: lr > 0, u: ud > 0, d: ud < 0, hop });
const STEP = 6;
function ride(def, L, logs) {
  const fin = def.finish || L.len - 100;
  const cps = def.cps || [];
  let beam = [{ R: Rv.newRaft(def.start[0], def.start[1], logs || LOGS), t: 0, hits: 0, path: [], cx: [] }];
  beam[0].R.vy = 0.6;
  let frames = 0;
  while (frames < 60 * 300) {
    const next = [];
    for (const s of beam) for (const a of ACTS) {
      if (a.hop && (s.R.z > 0 || s.R.lock > 0)) continue;
      const R = Object.assign({}, s.R); let hits = s.hits, t = s.t, cx = s.cx;
      for (let k = 0; k < STEP; k++) {
        const ev = Rv.stepRaft(L, R, { l: a.l, r: a.r, u: a.u, d: a.d, hop: a.hop && k === 0 }, t++, []);
        for (const e of ev) if (e[0] === 'rock' || e[0] === 'ceiling' || e[0] === 'jam') hits += e[0] === 'jam' ? 0.5 : 1;
        if (cx.length < cps.length && R.y >= cps[cx.length]) cx = cx.concat([t]);
      }
      // keep the raft on the screen as the game does (it cannot fall back under the camera)
      next.push({ R, t, hits, cx, path: TRACE ? s.path.concat([[Math.round(R.x), Math.round(R.y), a.hop ? 'H' : '']]) : null, p: s });
    }
    // score: no hits first, then progress, a little room from the banks
    for (const n of next) { const [a, b] = Rv.channel(L, n.R.x, n.R.y); n.score = n.R.y - n.hits * 2000 + Math.min(n.R.x - a, b - n.R.x, 30) * 0.3 - (n.R.spin > 0 ? 20 : 0); }
    next.sort((u, v) => v.score - u.score);
    // keep variety: at most a few rafts per 8 px of x
    // and both ways round an island: up to half the beam each (a narrow way can be a dead end for a wide raft)
    const seen = {}, side = {}; beam = [];
    for (const n of next) {
      const key = Math.round(n.R.x / 8) + ':' + Math.round(n.R.y / 16) + ':' + (n.R.z > 0 ? 1 : 0); if ((seen[key] = (seen[key] || 0) + 1) > 2) continue;
      const i = Rv.rowOf(L, n.R.y), sd = L.IL[i] >= 0 ? (n.R.x < (L.IL[i] + L.IR[i]) / 2 ? 'l' : 'r') : 'm';
      if (sd !== 'm' && (side[sd] = (side[sd] || 0) + 1) > 30) continue;
      beam.push(n); if (beam.length >= 60) break;
    }
    frames += STEP;
    const best = beam[0];
    if (best.R.y >= fin) return { ok: best.hits === 0, hits: best.hits, frames: best.t, path: best.path, cx: best.cx };
    if (best.hits > 0 && beam.every(b => b.hits > 0)) {
      // every way ahead hits something: report where
      return { ok: false, hits: best.hits, frames: best.t, at: Math.round(best.R.y), x: Math.round(best.R.x), path: best.path };
    }
  }
  return { ok: false, timeout: true };
}

const list = which === 'all' ? STAGES.map((d, i) => [String(i + 1), d]).concat(TUT.map((d, i) => ['t' + (i + 1), d]))
  : /^t\d$/.test(which) ? [[which, TUT[+which.slice(1) - 1]]] : [[which, STAGES[+which - 1]]];
let bad = 0;
for (const [name, def] of list) {
  const L = Rv.makeLevel(def, { easy: EASY });
  const w = widthCheck(def, L), r = ride(def, L);
  const secs = r.frames ? (r.frames / 60).toFixed(1) : '-';
  const okW = !w.bad.length;
  console.log(`${name.padEnd(3)} ${(def.name || def.key).padEnd(15)} width ${okW ? 'ok' : 'NG'} (narrowest ${w.worst.toFixed(0)} px at y=${w.at}, need ${w.need})  ride ${r.ok ? 'ok' : 'NG'} ${secs}s${r.ok ? '' : ' hits ' + r.hits + (r.at != null ? ' at y=' + r.at + ' x=' + r.x : '') + (r.timeout ? ' TIMEOUT' : '')}`);
  if (!okW) console.log('    too narrow at y =', w.bad.slice(0, 12).join(', '), w.bad.length > 12 ? '…' : '');
  if (TRACE && r.path) console.log(JSON.stringify(r.path.filter((p, i) => i % 10 === 0)));
  let okT = true;
  if (def.cps && !def.goal) {
    // the stretches end at the bells and at the finish (a boss stage: where the boss comes on)
    const L4 = Rv.makeLevel(def, { easy: EASY }), r4 = ride(Object.assign({}, def, { finish: def.boss ? def.finish - 260 : def.finish }), L4, 4);
    if (!r4.ok || !r4.cx || r4.cx.length < def.cps.length) { console.log('    time: the 4-log ride did not finish'); okT = false; }
    else {
      const ends = r4.cx.concat([r4.frames]), seg = ends.map((e, i) => (e - (i ? ends[i - 1] : 0)) / 60);
      const tl = def.tl, row = seg.map((x, i) => `${x.toFixed(1)}s` + (tl ? `/${tl[i]}s ×${(tl[i] / x).toFixed(2)}` : ''));
      if (tl) seg.forEach((x, i) => { if (!(tl[i] >= x * TL_MIN && tl[i] <= x * TL_MAX)) okT = false; });
      console.log(`    time ${tl ? (okT ? 'ok' : 'NG') : '(no tl)'}  4-log ride by stretch: ${row.join('  ')}${tl ? '' : '  → tl: [' + seg.map((x, i) => Math.round(x * TL_SUGGEST) + (i ? 0 : 1)).join(', ') + ']'}`);
    }
  }
  if (!okW || !r.ok || !okT) bad++;
}
process.exit(bad ? 1 : 0);
