// GHOST TRAIN reach check (claude/bitbox-ghost-spec.md §3): drive every course with the game's own cart physics.
// For every broken rail the cart meets, try taking off on each frame before it (A held until landing) and keep the
// frames that land on a rail; the longest run of good frames is the take-off window. Every window must be ≥ 8 frames
// at cruise speed with no other input. Every route is driven: forks neutral (main), ↑ (upper) and ↓ (lower).
// RAIL IMPs (§5) are checked too: ridden at brake, cruise and full speed on every route, and on the first and the
// last loop's imp speed, the cart must meet each imp on solid rail: at least IMP_LAND px after landing from a broken
// rail and IMP_END px before the next one, so there is always room to jump it (or light it) and land again.
// An imp that no route ever meets (it hops into a gap) is an error too.
//   node tools/bitbox-ghost-reach.js [-v] [--16] [--stage N]   (--16: the 16-stage run that ?gt16 plays, claude/bitbox-ghost-spec.md §16)
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { console, Math, Error, Array, Object }; sb.globalThis = sb; if (process.argv.includes('--16')) sb.location = { search: '?gt16' }; vm.createContext(sb);
for (const f of ['physics.js', 'stages.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../bitbox/games/ghost', f), 'utf8'), sb, { filename: f });
const Ph = sb.GhostPhys, ST = sb.GhostStages, verbose = process.argv.includes('-v');
const MIN_WIN = 8, IMP_LAND = 120, IMP_END = 90, CARTX = 100;
let bad = 0;
const clone = c => Object.assign({}, c);
// a BIG JUMP (physics.js big) is made at full speed: → is held from BIG_RUN px before it until over it, on every route
const dash = (L, C, inp) => Ph.bigAhead(L, C.x) ? Object.assign({}, inp, { r: true, l: false }) : inp;
function run(L, C, inp, n) { for (let i = 0; i < n; i++) { Ph.step(C, dash(L, C, inp), L); if (C.y > L.H + 40) return false; } return true; }
// from C, does taking off after k frames get the cart onto a rail again (and keep it alive a moment)?
function tryJump(L, C0, base, k, hold, endX) {
  const C = clone(C0);
  if (!run(L, C, base, k)) return false;
  const was = C.rail;
  Ph.step(C, dash(L, C, Object.assign({}, base, { jp: true, jh: true })), L);
  if (C.rail >= 0) return false;   // could not take off (in the air already, coyote time gone)
  for (let f = 0; f < 240; f++) {
    Ph.step(C, dash(L, C, Object.assign({}, base, { jh: hold })), L);
    if (C.y > L.H + 40) return false;
    if (C.rail >= 0) return C.x > endX && run(L, C, base, 20);
  }
  return false;
}
// the five stages, the tutorial's lessons and the bonus stage
const COURSES = [];
for (let i = 0; i < ST.count; i++) COURSES.push({ lab: 'stage ' + (i + 1), make: () => ST.setSpeeds(ST.build(i), 1, false) });
// the faster loops (the cart ×1.1 on the 2nd, ×1.2 from the 3rd) and EASY's slower cruise
for (const rd of [2, 3]) for (let i = 0; i < ST.count; i++) COURSES.push({ lab: 'stage ' + (i + 1) + ' L' + rd, make: () => ST.setSpeeds(ST.build(i), rd, false) });
for (let i = 0; i < ST.count; i++) COURSES.push({ lab: 'stage ' + (i + 1) + ' E', make: () => ST.setSpeeds(ST.build(i), 1, true) });
ST.TUT.forEach((d, i) => COURSES.push({ lab: 'lesson ' + (i + 1), make: () => ST.buildTut(i) }));
COURSES.push({ lab: 'bonus', make: () => ST.buildBonus() });
{ const k = process.argv.indexOf('--stage'); if (k > 0) { const n = process.argv[k + 1], keep = COURSES.filter(c => c.lab === 'stage ' + n || c.lab.startsWith('stage ' + n + ' ')); COURSES.length = 0; COURSES.push(...keep); } }
for (let si = 0; si < COURSES.length; si++) {
  let L; const lab = COURSES[si].lab;
  try { L = COURSES[si].make(); } catch (e) { console.log(lab.toUpperCase() + ' BUILD ERROR: ' + e.message); bad++; continue; }
  // every rail stays inside the world: not under the ground, not into the HUD
  for (const r of L.rails) for (let x = r.x0; x < r.x1; x += 4) { const y = Ph.yAt(r, x); if (y > L.H - 16 || y < 40) { console.log(`  ${lab}: rail out of bounds at x=${Math.round(x)} y=${Math.round(y)} (world height ${L.H})`); bad++; break; } }
  for (const route of ['n', 'u', 'd']) {
    const base = { l: false, r: false, u: route === 'u', d: route === 'd', jp: false, jh: false };
    const C = Ph.newCart(L, -200);
    let gaps = 0, minW = 99, frames = 0, ok = true;
    const seen = new Set();
    while (C.x < L.goal + 40 && frames < 60 * 600) {
      // the end of the rail the cart is on: broken?
      if (C.rail >= 0) {
        const r = L.rails[C.rail];
        if (!Ph.nexts(L, r).length && !seen.has(r)) {
          if (r.x1 - C.x < 150) {
            seen.add(r); gaps++;
            // can it fly over without jumping (a drop onto a lower rail)?
            const free = tryJumpFree(L, C, base);
            const good = []; for (let k = 0; k < 220; k++) good.push(tryJump(L, C, base, k, true, r.x1));
            let best = 0, bs = -1, cur = 0;
            good.forEach((g, k) => { if (g) { cur++; if (cur > best) { best = cur; bs = k - cur + 1; } } else cur = 0; });
            const tap = []; for (let k = 0; k < 220; k++) tap.push(tryJump(L, C, base, k, false, r.x1));
            const tapW = tap.filter(Boolean).length;
            const msg = `  ${lab} route ${route} gap at x=${Math.round(r.x1)} (vx ${C.vx.toFixed(2)}): window ${best}f${free ? ' (also clears without a jump)' : ''}, tap ${tapW}f`;
            if (!free && best < MIN_WIN) { console.log(msg + '  << TOO TIGHT'); bad++; ok = false; }
            else if (verbose) console.log(msg);
            minW = Math.min(minW, free ? 99 : best);
            if (!free) {
              if (best === 0) break;
              const k = bs + (best >> 1);
              run(L, C, base, k); Ph.step(C, dash(L, C, Object.assign({}, base, { jp: true, jh: true })), L);
              let f = 0; while (C.rail < 0 && f++ < 300) Ph.step(C, dash(L, C, Object.assign({}, base, { jh: true })), L);
              continue;
            }
          }
        }
      }
      Ph.step(C, dash(L, C, base), L); frames++;
      if (C.y > L.H + 40) { console.log(`  ${lab} route ${route}: fell at x=${Math.round(C.x)}`); bad++; ok = false; break; }
    }
    if (C.x < L.goal && ok) { console.log(`  ${lab} route ${route}: did not reach the goal (x=${Math.round(C.x)})`); bad++; }
    console.log(`${lab.padEnd(9)} ${L.name.padEnd(17)} route ${route}: ${gaps} gaps, tightest window ${minW === 99 ? '-' : minW + 'f'}, ${(frames / 60).toFixed(0)}s${ok ? '' : '  FAIL'}`);
  }
  if (!L.tut) impCheck(L, lab);
  // the boss ring: game.js wraps the world back by whole laps, so lap after lap must be the same track to the pixel
  if (L.lap) {
    let off = 0;
    for (let x = L.bossX; x < L.bossX + L.lap; x += 2) for (let k = 1; k <= 4; k++) {
      const a = Ph.railBelow(L, x, -999), b = Ph.railBelow(L, x + k * L.lap, -999);
      if (!a !== !b || (a && Math.abs(a.y - b.y) > 0.5)) { if (!off++) console.log(`  ${lab}: lap ${k + 1} differs from lap 1 at x=${x} (lap ${L.lap})  << LAP MISMATCH`); }
    }
    if (off) bad++; else console.log(`${lab.padEnd(9)} ${L.name.padEnd(17)} boss laps repeat every ${L.lap}px`);
  }
}
// ---- RAIL IMPs ----

// drive a course like the gap check does (take off in the middle of each window), calling each(C, landX) per frame
function drive(L, base, each) {
  const C = Ph.newCart(L, -200), seen = new Set(); let landX = -1e9, frames = 0;
  const step = inp => { Ph.step(C, dash(L, C, inp), L); frames++; return each(C, landX) !== false && C.y <= L.H + 40; };
  while (C.x < L.goal + 40 && frames < 60 * 600) {
    if (C.rail >= 0) {
      const r = L.rails[C.rail];
      if (!Ph.nexts(L, r).length && !seen.has(r) && r.x1 - C.x < 150) {
        seen.add(r);
        if (!tryJumpFree(L, C, base)) {
          const good = []; for (let k = 0; k < 220; k++) good.push(tryJump(L, C, base, k, true, r.x1));
          let best = 0, bs = -1, cur = 0; good.forEach((g, k) => { if (g) { cur++; if (cur > best) { best = cur; bs = k - cur + 1; } } else cur = 0; });
          if (!best) return;
          for (let k = bs + (best >> 1); k > 0; k--) if (!step(base)) return;
          if (!step(Object.assign({}, base, { jp: true, jh: true }))) return;
          let f = 0; while (C.rail < 0 && f++ < 300) if (!step(Object.assign({}, base, { jh: true }))) return;
          landX = C.x; continue;
        }
      }
    }
    if (!step(base)) return;
  }
}
function impCheck(L, lab) {
  const imps = (L.waves || []).filter(w => w[1] === 'imp'); if (!imps.length) return;
  const met = imps.map(() => false);
  for (const route of ['n', 'u', 'd']) for (const pace of ['l', 'n', 'r']) for (const sp of [1, 2]) {
    const base = { l: pace === 'l', r: pace === 'r', u: route === 'u', d: route === 'd', jp: false, jh: false };
    const gh = imps.map(() => null), done = imps.map(() => false);
    drive(L, base, (C, landX) => {
      const camx = C.x - CARTX + (C.vx - 1.6) * 18;
      imps.forEach((w, i) => {
        if (done[i]) return;
        let g = gh[i];
        if (!g) {
          if (w[0] >= camx + 340) return;
          const ix = w[0] + 40, down = w[3] && w[3].route === 'down'; let ry = null;
          for (const r of L.rails) if (ix >= r.x0 && ix < r.x1) { const yy = Ph.yAt(r, ix); if (ry == null || (down ? yy > ry : yy < ry)) ry = yy; }
          if (ry == null) { done[i] = true; return; }
          g = gh[i] = { x: ix, y: ry, vy: 0, st: 'sit', t: 0 };
        }
        g.t++;
        if (g.st === 'sit') { if (g.x - C.x < 150) { g.st = 'hop'; g.vy = -2.6; } }
        else {
          g.x -= 0.7 * sp; g.vy += 0.18; g.y += g.vy;
          if (g.vy >= 0) { const rb = Ph.railBelow(L, g.x, g.y - 6); if (rb && g.y >= rb.y) { g.y = rb.y; g.vy = -2.4 - (g.t % 3) * 0.3; } if (!rb && g.y > L.H + 40) { done[i] = true; return; } }
        }
        if (g.x < C.x - 80) { done[i] = true; return; }
        const gy = g.y - 6, rr = 5;
        if (g.x + rr > C.x - 14 && g.x - rr < C.x + 16 && gy + rr > C.y - 26 && gy - rr < C.y - 2) {
          done[i] = true; met[i] = true;
          const r = C.rail >= 0 ? L.rails[C.rail] : null, toEnd = r && !Ph.nexts(L, r).length ? r.x1 - C.x : 1e9, since = C.x - landX;
          const msg = `  ${lab} imp at x=${w[0] + 40} route ${route} pace ${pace} speed ${sp}: met at x=${Math.round(C.x)}, ${C.rail < 0 ? 'IN THE AIR' : 'on the rail'}, ${Math.round(since)}px after landing, ${toEnd > 1e8 ? '-' : Math.round(toEnd) + 'px'} before a broken rail`;
          if (C.rail < 0 || since < IMP_LAND || toEnd < IMP_END) { console.log(msg + '  << UNFAIR'); bad++; }
          else if (verbose) console.log(msg);
        }
      });
    });
  }
  imps.forEach((w, i) => { if (!met[i]) { console.log(`  ${lab} imp at x=${w[0] + 40}: no route ever meets it (it falls into a gap)  << WASTED`); bad++; } });
  console.log(`${lab.padEnd(9)} ${L.name.padEnd(17)} ${imps.length} rail imps checked`);
}
function tryJumpFree(L, C0, base) {
  const C = clone(C0);
  for (let f = 0; f < 300; f++) { Ph.step(C, dash(L, C, base), L); if (C.y > L.H + 40) return false; if (C.rail >= 0 && C.x > C0.x + 4 && !sameRail(L, C0, C)) return true; }
  return false;
}
function sameRail(L, a, b) { return a.rail === b.rail; }
process.exit(bad ? 1 : 0);
