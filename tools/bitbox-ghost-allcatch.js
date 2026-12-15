// GHOST TRAIN "can every ghost be caught?" check (claude/bitbox-ghost-spec.md, おばけボーナス: ★5 = every ghost of the stage).
// Each wave on its own: the cart starts a little before it (several distances, every rail there = every route), full battery,
// no harm, and tries cruise / brake / full speed, with and without jumping at ghosts above the beam's reach. A wave fails only
// if no try catches all of it. A pass means each wave can be caught by good play (doing it all in one run is the hard part).
// Needs a local server at the repo root (python3 -m http.server 8765 &) and Playwright.
//   node tools/bitbox-ghost-allcatch.js [stage indices, e.g. 0,6] [normal|easy|arcade] [round]   (exit 1 when a wave fails)
const path = require('path'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const BASE = process.env.GT_BASE || 'http://localhost:8765';
(async () => {
  let b; try { b = await pw.chromium.launch(); } catch (e) { b = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); }
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '/bitbox/?g=ghost'); await p.waitForFunction(() => window.BBX && BBX.game && window.GhostStages);
  await p.addScriptTag({ path: path.join(__dirname, 'ghost/bot.js') });
  const sts = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',').map(Number) : [...Array(16).keys()];
  const gm = process.argv[3] || 'normal', round = +(process.argv[4] || 1);
  let bad = 0;
  for (const st of sts) {
    const r = await p.evaluate(([st, gm, round]) => { const G = BBX.game, out = [];
      G.newGame(gm); G.S.stage = st; G.S.round = round; G.loadStage(true); const L = G.L;
      L.waves.forEach((w, i) => { const a = L.gi0[i]; if (a == null) return; const n = w[1] === 'pop' ? w[3].n : 1, bE = a + n; let best = -1, how = '';
        outer: for (const dx of [300, 180, 420, 560, 120, 60]) for (let ri = 0; ri < 3; ri++) for (const [spd, jmp] of [['', 0], ['l', 0], ['r', 0], ['', 1], ['l', 1], ['r', 1]]) {
          G.newGame(gm); G.S.stage = st; G.S.round = round; G.loadStage(true); G.S.lives = 9; const x0 = Math.max(-200, w[0] - dx); G.spawnAt(x0);
          const rs = G.L.rails.filter(q => q.x0 <= x0 && q.x1 > x0 + 24); if (ri >= rs.length) break; const r = rs[ri], C = G.S.C; C.rail = G.L.rails.indexOf(r); C.y = GhostPhys.yAt(r, C.x); G.S.cam.y = Math.max(0, Math.min(G.L.H - 240, C.y - 140));
          G.S.wi = i; G.S.mode = 'play'; G.S.bat = 100;
          GTBOT(st, 1100, { cont: 1, god: 1, all: 1, only: [a, bE], spd, jmp, until: `(()=>{for(let j=${a};j<${bE};j++) if(!S.gotG[j]) return false; return true})()` });
          let c = 0; for (let j = a; j < bE; j++) c += G.S.gotG[j]; if (c > best) { best = c; how = (spd || 'n') + jmp; } if (c === n) break outer; }
        if (best < n) out.push(w[1] + '@' + w[0] + ' ' + best + '/' + n + ' y' + w[2]);
      });
      return { st: st + 1, total: L.total, short: out.join(', ') }; }, [st, gm, round]);
    if (r.short) bad++;
    console.log(JSON.stringify(r));
  }
  console.log('stages with misses', bad, errs.slice(0, 3));
  await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
