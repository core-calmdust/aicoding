// GHOST TRAIN: ALL TICKETS check (claude/bitbox-ghost-spec.md §7). For every stage of the 16-stage run, at the speeds of the
// 1st/2nd/3rd loop and EASY, drive one ride per fork choice and speed (none / → / ←): every broken rail jumped (A held) on
// the take-off frame that takes the most tickets, plus a jump of its own wherever one takes more tickets than riding on.
// Every stage must give up all its tickets in one ride.   node tools/bitbox-ghost-tickets.js   (ONLY=5,10 for some stages)
// one ride per route choice (forks: none / ↑ / ↓), cruise speed, every broken rail jumped (A held) on the middle frame of
// its take-off window: how many tickets does that single ride take?
const fs = require('fs'), vm = require('vm');
const sb = { console, Math, Error, Array, Object }; sb.globalThis = sb; sb.location = { search: '?gt16' }; vm.createContext(sb);
for (const f of ['physics.js', 'stages.js']) vm.runInContext(fs.readFileSync(require('path').join(__dirname, '../bitbox/games/ghost', f), 'utf8'), sb);
const Ph = sb.GhostPhys, ST = sb.GhostStages, clone = c => Object.assign({}, c);
const hit = (it, C) => Math.abs(it.x - C.x) < 14 && it.y > C.y - 34 && it.y < C.y + 4;
let bad = 0;
for (const [rd, easy] of [[1, false], [2, false], [3, false], [1, true]]) for (let i = 0; i < ST.count; i++) { if (process.env.ONLY && !process.env.ONLY.split(",").includes(String(i + 1))) continue;
  const L = ST.setSpeeds(ST.build(i), rd, easy), tks = L.items.filter(it => it.k === 'tk'); let best = -1, bestMiss = null, bb;
  const fx = L.marks.filter(m => m.k === 'fork').map(m => m.x).sort((a, b) => a - b), combos = [[]];
  for (const _ of fx) { const n = []; for (const c of combos) for (const o of [{}, { u: 1 }, { d: 1 }]) n.push(c.concat([o])); combos.length = 0; combos.push(...n); }
  for (const spd of [{}, { r: 1 }, { l: 1 }]) for (const combo of combos) {
    const C = Ph.newCart(L, 0), mine = new Set(); let plan = null, falls = 0, base = {}, voluntary = 0;
    const routeAt = x => { let k = fx.findIndex(f => f > x - 4); return Object.assign({}, spd, k < 0 ? {} : combo[k], Ph.bigAhead(L, x) ? { r: 1, l: 0 } : {}); };   // (→ held up to and over a BIG JUMP)
    const lands = k => { const J = clone(C), g = new Set(), see = () => { for (const it of tks) if (hit(it, J) && !mine.has(it)) g.add(it); }; for (let q = 0; q < k; q++) { see(); Ph.step(J, routeAt(J.x), L); if (J.rail < 0) return false; } Ph.step(J, Object.assign({}, routeAt(J.x), { jp: true, jh: true }), L); if (J.rail >= 0) return false; for (let q = 0; q < 240; q++) { see(); Ph.step(J, Object.assign({}, routeAt(J.x), { jh: true }), L); if (J.y > L.H + 40) return false; if (J.rail >= 0) { for (let w = 0; w < 30; w++) { see(); Ph.step(J, routeAt(J.x), L); } return g.size + 1; } } return false; };
    for (let f = 0; f < 30000 && C.x < (L.goal || L.x1); f++) {
      for (const it of tks) if (hit(it, C)) mine.add(it);
      base = routeAt(C.x); const inp = Object.assign({}, base);
      // a jump of its own when it takes tickets and lands safely (not while a broken rail's take-off is planned)
      if (C.rail >= 0 && plan == null && !voluntary) for (const hold of [true, false]) { const J = clone(C), g2 = []; Ph.step(J, Object.assign({}, base, { jp: true, jh: hold }), L); let ok = false;
        for (let q = 0; q < 240; q++) { for (const it of tks) if (hit(it, J) && !mine.has(it)) g2.push(it); Ph.step(J, Object.assign({}, routeAt(J.x), { jh: hold }), L); if (J.y > L.H + 40) break; if (J.rail >= 0) { ok = true; break; } }
        if (ok && g2.length) { const R = clone(C), r2 = new Set(); for (let q = 0; q < 120; q++) { for (const it of tks) if (hit(it, R) && !mine.has(it)) r2.add(it); Ph.step(R, routeAt(R.x), L); if (R.rail < 0) break; }
          const s2 = new Set(g2); if ([...r2].every(it => s2.has(it)) && s2.size > r2.size) { inp.jp = true; voluntary = hold ? 1 : 2; break; } } }
      if (C.rail >= 0) { const r = L.rails[C.rail]; if (plan == null && !Ph.nexts(L, r).length && r.x1 - C.x < 150) { const ok = []; for (let k = 0; k < 100; k++) { const v = lands(k); if (v) ok.push([k, v]); } if (!ok.length) plan = -1; else { const mx = Math.max(...ok.map(o => o[1])), good = ok.filter(o => o[1] === mx); plan = f + good[good.length >> 1][0]; } } if (plan === f) inp.jp = true; }
      else plan = null;
      inp.jh = voluntary === 2 ? false : true; if (C.rail >= 0 && !inp.jp) voluntary = 0; Ph.step(C, inp, L);
      if (C.y > L.H + 40) { falls++; Object.assign(C, Ph.newCart(L, C.x + 80)); plan = null; }
    }
    if (mine.size > best) { best = mine.size; bestMiss = tks.filter(t => !mine.has(t)); bb = JSON.stringify(spd) + JSON.stringify(combo) + ' falls ' + falls; }
  }
  if (best < tks.length) bad++;
  console.log((easy ? 'E' : 'L' + rd), 'stage', i + 1, L.name, best + '/' + tks.length, bb, bestMiss.map(t => Math.round(t.x) + '@' + Math.round(t.y)).join(' '));
}
process.exit(bad ? 1 : 0);
