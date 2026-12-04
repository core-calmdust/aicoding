// レッスンの問題が続けて似ていないか（同じ答え・同じ筋が直前2問以内に来る率）を測る。node bridge/tools/lesson-variety.js [url]
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const base = (process.argv[2] || 'http://localhost:8805/').replace(/\/?$/, '/');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }).catch(() => chromium.launch());
  const p = await b.newPage(); await p.addInitScript(() => localStorage.setItem('aicoding-bridge-tut-hide', '1'));
  await p.goto(base + 'bridge/?notut', { waitUntil: 'commit', timeout: 120000 }); await p.waitForFunction(() => window.BrLessons && window.BrApp, null, { timeout: 120000 }); await p.waitForTimeout(600);
  const r = await p.evaluate(() => {
    const L = BrLessons, out = {};
    for (const id of Object.keys(L.GEN)) {
      let raw = 0, fixed = 0, n = 0;
      for (let k = 0; k < 40; k++) {
        const a = [], f = [];
        for (let i = 0; i < 6; i++) { a.push(L.qSig(L.GEN[id]())); const q = L.freshQ(id, f.slice(-2)); f.push(L.qSig(q)); }
        for (let i = 1; i < 6; i++) { n++; if (a.slice(Math.max(0, i - 2), i).includes(a[i])) raw++; if (f.slice(Math.max(0, i - 2), i).includes(f[i])) fixed++; }
      }
      out[id] = [Math.round(raw / n * 100), Math.round(fixed / n * 100)];
    }
    return out;
  });
  let worst = 0;
  for (const [id, [a, f]] of Object.entries(r)) { console.log(`${id.padEnd(9)} 直前2問と同じ型：対策前 ${a}% → 対策後 ${f}%`); worst = Math.max(worst, f); }
  console.log('最大', worst + '%');
  await b.close(); process.exit(worst > 10 ? 1 : 0);
})();
