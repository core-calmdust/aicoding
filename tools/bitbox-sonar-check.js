// DEEP SONAR: check every dive's cave and spawns (claude/bitbox-sonar-spec.md §8).
//   node tools/bitbox-sonar-check.js
// - the way through is never under 48 px; between two columns the open span overlaps by the sub's height and the sub
//   (1.7 px a frame up or down, 8 frames a column at the scroll of 0.5 px) can follow the middle of the way
// - creatures that swim in come in inside the open water; rock dwellers (crab, urchin, gulper) have rock under them
// - air vents stand on a floor; the boss arena (the last screen) is wide open
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { window: {}, Math, console }; sb.window = sb; vm.createContext(sb);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../bitbox/games/sonar/stages.js'), 'utf8'), sb);
const { COL, PH } = sb.SonarCave, MIN = 48, SUB_H = 14, PER_COL = 1.7 * COL / 0.5;
let bad = 0;
const fail = (s, m) => { bad++; console.log(`  stage ${s.n} ${s.name}: ${m}`); };
for (const s of sb.SonarStages) {
  const n = Math.ceil(s.len / COL); let minGap = 1e9, minAt = 0;
  for (let i = 0; i < n; i++) {
    const g = s.bot[i] - s.top[i]; if (g < minGap) { minGap = g; minAt = i * COL; }
    if (g < MIN) fail(s, `the way is ${g} px at x ${i * COL}`);
    if (i + 1 < n) {
      const ov = Math.min(s.bot[i], s.bot[i + 1]) - Math.max(s.top[i], s.top[i + 1]);
      if (ov < SUB_H + 4) fail(s, `columns ${i * COL}-${(i + 1) * COL} overlap only ${ov} px`);
      const m0 = (s.top[i] + s.bot[i]) / 2, m1 = (s.top[i + 1] + s.bot[i + 1]) / 2;
      if (Math.abs(m1 - m0) > PER_COL) fail(s, `the middle moves ${Math.abs(m1 - m0).toFixed(1)} px in one column at x ${i * COL}`);
    }
  }
  const col = x => Math.max(0, Math.min(s.top.length - 1, Math.floor(x / COL)));
  for (const [x, kind, y] of s.spawn) {
    const wx = x + 334, c = col(wx);
    if (kind === 'crab' || kind === 'urch' || kind === 'gulp') {
      const rockY = y === 'F' ? s.bot[c] : s.top[c];
      if ((y === 'F' && rockY >= PH - 2) || (y === 'C' && rockY <= 2)) fail(s, `${kind} at ${x} has no rock (${y})`);
      continue;
    }
    if (kind === 'kibD') continue;   // dives in from above / below on purpose
    // swimmers come in inside the open water and stay in it for their first FIT px (stages.js fit(); after that the game keeps
    // them off the rock); a school that cannot fit its whole width is only noted, the game squeezes it
    const yy = y, span = sb.SonarFit.SPAN[kind], formation = kind === 'kibW' || kind === 'kibV';
    for (let dx = 0; dx <= sb.SonarFit.FIT; dx += COL) { const cc = col(wx - dx); if (yy - span < s.top[cc] || yy + span > s.bot[cc]) { if (formation) console.log(`  (stage ${s.n}: the ${kind} school at ${x} is squeezed by the rock)`); else fail(s, `${kind} at ${x} (y ${yy}) runs into rock ${dx} px after coming in`); break; } }
  }
  for (const v of s.vents) if (s.bot[col(v)] >= PH - 1) fail(s, `vent at ${v} has no floor`);
  let arena = 1e9; for (let x = s.len - 320; x < s.len; x += COL) arena = Math.min(arena, s.bot[col(x)] - s.top[col(x)]);
  if (arena < 170) fail(s, `the boss arena is only ${arena} px high`);
  console.log(`stage ${s.n} ${s.name.padEnd(16)} len ${s.len}  narrowest ${minGap} px at x ${minAt}  arena ${arena} px  ${s.spawn.length} spawns`);
}
console.log(bad ? bad + ' problem(s)' : 'all clear');
process.exit(bad ? 1 : 0);
