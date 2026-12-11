// lessons: every generator N times in the page — an answer exists, is legal / consistent, play answers are the only best cards
// (double dummy), bids are the system's call, and no problem takes long to make. node bridge/tools/verify-lessons.js [N]
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
(async () => {
  const N = +process.argv[2] || 100;
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }).catch(() => chromium.launch());
  const p = await (await b.newContext()).newPage();
  await p.goto('http://localhost:8805/card/bridge/?lang=ja&notut=1', { waitUntil: 'commit', timeout: 120000 }); await p.waitForFunction(() => window.BrLessons, null, { timeout: 120000 }); await p.waitForTimeout(800);
  const r = await p.evaluate(N => {
    const L = window.BrLessons, BR = window.BR, BS = window.BS, DDS = window.DDS, out = {};
    for (const { id } of L.ALL) {
      let bad = 0, mx = 0, msg = [];
      for (let i = 0; i < N; i++) {
        const t0 = performance.now(); let q; try { q = L.GEN[id](); } catch (e) { bad++; msg.push(String(e)); continue; }
        mx = Math.max(mx, performance.now() - t0);
        if (!q || !q.ans || !q.ans.length) { bad++; msg.push('no answer'); continue; }
        if (q.kind === 'win') { const w = BR.winnerOf(q.trick.map((c, j) => ({ s: j, c })), q.trump); if (q.ans[0] !== q.trick[w]) { bad++; msg.push('win'); } }
        if (q.kind === 'tap') { const ls = BR.suit(q.trick[0]); if (!q.ans.every(c => BR.suit(c) === ls && q.hand.includes(c)) || q.ans.length !== q.hand.filter(c => BR.suit(c) === ls).length) { bad++; msg.push('tap'); } }
        if (q.kind === 'opt' && !q.opts.includes(q.ans[0])) { bad++; msg.push('opt'); }
        if (q.kind === 'suit' && !q.opts.includes(q.ans[0])) { bad++; msg.push('suit'); }
        if (q.kind === 'bid') { const S = BR.newBoard([q.hand, [], [], []], q.dealer, [false, false], 1); S.calls = q.calls.slice(); S.turn = 0; if (BS.choose(S, 0, 20).c !== q.ans[0]) { bad++; msg.push('bid'); } }
        if (q.kind === 'play') { const an = DDS.analyze(q.S.hands, q.S.contract.strain, q.S.turn, q.S.trick); const best = Math.max(...an.map(x => x.t)); const good = an.filter(x => x.t === best).map(x => x.c).sort().join(); if (good !== q.ans.slice().sort().join() || an.every(x => x.t === best)) { bad++; msg.push('play'); } }
        if (q.kind === 'seat' && !(q.ans[0] >= 0 && q.ans[0] < 4)) { bad++; msg.push('seat'); }
      }
      out[id] = { bad, maxMs: Math.round(mx), msg: [...new Set(msg)].slice(0, 3) };
    }
    return out;
  }, N);
  let tot = 0; for (const [id, v] of Object.entries(r)) { tot += v.bad; console.log(id.padEnd(9), 'bad', v.bad, 'max', v.maxMs + 'ms', v.msg.join(' | ')); }
  console.log(tot ? 'FAILED' : 'all lessons ok', N, 'each');
  await b.close(); process.exit(tot ? 1 : 0);
})();
