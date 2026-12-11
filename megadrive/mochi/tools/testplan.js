// PETTANTAN! (Mega Drive): a scripted pad for test builds. Each line of the plan: <frames> <buttons> (U D L R A B C S, or -)
//   node tools/testplan.js plan.txt > build/testplan.h     (build.sh does this when TEST=plan.txt)
const fs = require('fs');
const BIT = { U: 0x1, D: 0x2, L: 0x4, R: 0x8, B: 0x10, C: 0x20, A: 0x40, S: 0x80 };
const rows = [];
for (const ln of fs.readFileSync(process.argv[2], 'utf8').split('\n')) {
  const t = ln.replace(/#.*/, '').trim(); if (!t) continue;
  const [n, b = '-'] = t.split(/\s+/); let m = 0; for (const ch of b) m |= BIT[ch] || 0;
  rows.push(`{${n | 0},${m}}`);
}
console.log(`static const unsigned short PLAN[][2] = {${rows.join(',')},{0,0}};
static unsigned short plan_i, plan_n, plan_prev;
void test_input(void) {
  unsigned short m;
  while (PLAN[plan_i][0] && plan_n >= PLAN[plan_i][0]) { plan_i++; plan_n = 0; }
  m = PLAN[plan_i][0] ? PLAN[plan_i][1] : 0; plan_n++;
  pad_p = m & ~plan_prev; pad_r = plan_prev & ~m; pad_h = m; plan_prev = m;
}`);
