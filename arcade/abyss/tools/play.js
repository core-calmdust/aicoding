// 画面を実際に操作して1回の冒険を通す（エラー・止まり・画面の記録）。node tools/play.js [出力の頭] [幅] [高さ] [種]
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const OUT = process.argv[2] || '/tmp/pl', W = +process.argv[3] || 390, H = +process.argv[4] || 844, SEED = +process.argv[5] || 4242, LANG = process.env.LANG2 || 'ja';
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: W > 1000 ? 1 : 2, hasTouch: W < 1000, isMobile: W < 1000 });
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto('http://localhost:8737/arcade/abyss/?t=' + Date.now()); await p.evaluate(l => { localStorage.clear(); localStorage.setItem('aicoding-lang', l); localStorage.setItem('abyss-meta-v4', JSON.stringify({ seenRules: 1 })); }, LANG); await p.reload(); await p.waitForTimeout(600);
    await p.evaluate(s => { AbyssApp.S = AbyssEngine.newRun(s); AbyssApp.enterPlay(true); }, SEED); await p.waitForTimeout(900);
    const seen = {}; let taps = 0, turns = 0, idle = 0;
    const shot = async k => { if (seen[k]) return; seen[k] = 1; await p.waitForTimeout(1300); await p.screenshot({ path: `${OUT}-${k}.png` }); };
    for (let step = 0; step < 900; step++) {
      const st = await p.evaluate(() => { const S = AbyssApp.S, ov = [...document.querySelectorAll('.ov.in')].pop(); return { over: S.over, floor: S.floor, turn: S.turn, hp: S.hp, busy: AbyssApp.busy, ov: ov ? ov.className : '', pend: (AbyssEngine.top(S) || {}).type }; });
      if (st.ov) {
        idle = 0; const cls = st.ov.includes('result') ? 'result' : st.ov.includes('shop') ? 'shop' : st.ov.includes('choice') ? 'choice-' + (st.pend || 'x') : st.ov.includes('fight') ? 'fight' : st.ov.includes('plain') ? 'plain-' + (st.pend || 'x') : 'card-' + (st.pend || 'auto');
        await shot(cls);
        if (cls === 'result') break;
        const ov = p.locator('.ov.in').last();
        if (await ov.locator('.pk').count()) { await ov.locator('.pk').first().tap ? await ov.locator('.pk').first().click() : 0; await p.waitForTimeout(150); await shot(cls + '-sel'); await ov.locator('.btn.go').click(); }
        else if (await ov.locator('.shopit:not(.sold):not(.poor)').count()) { await ov.locator('.shopit:not(.sold):not(.poor)').first().click(); }
        else { const n = await ov.locator('.btns .btn').count(); await ov.locator('.btns .btn').nth(st.pend === 'camp' || st.pend === 'boon' ? 0 : n - 1).click(); }
        taps++; await p.waitForTimeout(320); continue;
      }
      if (st.busy) { await p.waitForTimeout(150); if (++idle > 80) { errs.push('stuck busy at turn ' + st.turn); break; } continue; }
      idle = 0; if (st.over) { await p.waitForTimeout(500); continue; }
      // 行き先：敵（隣）＞ 記号のマス ＞ 遠くのマス。松明が少なければ階段へ
      const tgt = await p.evaluate(() => {
        const E = AbyssEngine, S = AbyssApp.S, O = E.options(S); const fo = Object.keys(O.foes).map(Number);
        const adj = fo.filter(id => O.foes[id].die === -1); if (adj.length) { const f = S.foes.find(q => q.id === adj[0]); return [f.x, f.y]; }
        const cells = Object.keys(O.cells).map(k => k.split(',').map(Number));
        const stairs = cells.find(([x, y]) => S.cells[y][x].t === 'D'); if (stairs && (S.torch < 5 || S.turn % 3 === 0)) return stairs;
        const feats = cells.filter(([x, y]) => E.feature(S, x, y) && S.cells[y][x].t !== 'D' && !(S.cells[y][x].t === 'M' && S._m)); 
        if (feats.length) { const c = feats[Math.floor(Math.random() * feats.length)]; if (S.cells[c[1]][c[0]].t === 'M') S._m = 1; return c; }
        const closed = cells.filter(([x, y]) => !S.secs[E.secOf(x, y)].open); if (closed.length) return closed[0];
        if (fo.length && Math.random() < .6) { const f = S.foes.find(q => q.id === fo[0]); return [f.x, f.y]; }
        if (cells.length) return cells[Math.floor(Math.random() * cells.length)]; return [S.x, S.y];
      });
      const pt = await p.evaluate(([x, y]) => { const svg = document.getElementById('sheet'), m = svg.getScreenCTM(); return [m.a * (18 + x * 34 + 17) + m.e, m.d * (82 + y * 34 + 17) + m.f]; }, tgt);
      if (!seen.turn3 && st.turn === 3) await shot('turn3');
      if (W < 1000) await p.touchscreen.tap(pt[0], pt[1]); else await p.mouse.click(pt[0], pt[1]);
      taps++; turns++; await p.waitForTimeout(200);
    }
    const fin = await p.evaluate(() => { const S = AbyssApp.S; return { over: S.over, floor: S.floor, turn: S.turn, cards: S.cards, kills: S.kills, gear: S.gear }; });
    await p.screenshot({ path: OUT + '-end.png' });
    console.log(JSON.stringify(fin), 'taps', taps, 'turns', turns, 'taps/turn', (taps / Math.max(1, fin.turn)).toFixed(2), Object.keys(seen).join(' '));
    console.log(errs.join('\n') || 'no errors');
  } finally { await b.close(); }
})();
