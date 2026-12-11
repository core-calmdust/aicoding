// GHOST TRAIN reach check (claude/bitbox-ghost-spec.md §3): drive every course with the game's own cart physics.
// For every broken rail the cart meets, try taking off on each frame before it (A held until landing) and keep the
// frames that land on a rail; the longest run of good frames is the take-off window. Every window must be ≥ 8 frames
// at cruise speed with no other input. Every route is driven: forks neutral (main), ↑ (upper) and ↓ (lower).
//   node tools/bitbox-ghost-reach.js [-v]
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { console, Math, Error, Array, Object }; sb.globalThis = sb; vm.createContext(sb);
for (const f of ['physics.js', 'stages.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../bitbox/games/ghost', f), 'utf8'), sb, { filename: f });
const Ph = sb.GhostPhys, ST = sb.GhostStages, verbose = process.argv.includes('-v');
const MIN_WIN = 8;
let bad = 0;
const clone = c => Object.assign({}, c);
function run(L, C, inp, n) { for (let i = 0; i < n; i++) { Ph.step(C, inp, L); if (C.y > L.H + 40) return false; } return true; }
// from C, does taking off after k frames get the cart onto a rail again (and keep it alive a moment)?
function tryJump(L, C0, base, k, hold, endX) {
  const C = clone(C0);
  if (!run(L, C, base, k)) return false;
  const was = C.rail;
  Ph.step(C, Object.assign({}, base, { jp: true, jh: true }), L);
  if (C.rail >= 0) return false;   // could not take off (in the air already, coyote time gone)
  for (let f = 0; f < 240; f++) {
    Ph.step(C, Object.assign({}, base, { jh: hold }), L);
    if (C.y > L.H + 40) return false;
    if (C.rail >= 0) return C.x > endX && run(L, C, base, 20);
  }
  return false;
}
// the five stages, the tutorial's lessons and the bonus stage
const COURSES = [];
for (let i = 0; i < ST.count; i++) COURSES.push({ lab: 'stage ' + (i + 1), make: () => ST.build(i) });
ST.TUT.forEach((d, i) => COURSES.push({ lab: 'lesson ' + (i + 1), make: () => ST.buildTut(i) }));
COURSES.push({ lab: 'bonus', make: () => ST.buildBonus() });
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
              run(L, C, base, k); Ph.step(C, Object.assign({}, base, { jp: true, jh: true }), L);
              let f = 0; while (C.rail < 0 && f++ < 300) Ph.step(C, Object.assign({}, base, { jh: true }), L);
              continue;
            }
          }
        }
      }
      Ph.step(C, base, L); frames++;
      if (C.y > L.H + 40) { console.log(`  ${lab} route ${route}: fell at x=${Math.round(C.x)}`); bad++; ok = false; break; }
    }
    if (C.x < L.goal && ok) { console.log(`  ${lab} route ${route}: did not reach the goal (x=${Math.round(C.x)})`); bad++; }
    console.log(`${lab.padEnd(9)} ${L.name.padEnd(17)} route ${route}: ${gaps} gaps, tightest window ${minW === 99 ? '-' : minW + 'f'}, ${(frames / 60).toFixed(0)}s${ok ? '' : '  FAIL'}`);
  }
}
function tryJumpFree(L, C0, base) {
  const C = clone(C0);
  for (let f = 0; f < 300; f++) { Ph.step(C, base, L); if (C.y > L.H + 40) return false; if (C.rail >= 0 && C.x > C0.x + 4 && !sameRail(L, C0, C)) return true; }
  return false;
}
function sameRail(L, a, b) { return a.rail === b.rail; }
process.exit(bad ? 1 : 0);
