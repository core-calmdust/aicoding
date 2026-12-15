// GHOST TRAIN "is anything unavoidable?" check (claude/bitbox-ghost-spec.md §16: hard is fine, impossible is not).
// 1) A person-like bot (tools/ghost/bot.js human: sees a ghost only once it is on screen, reacts lag frames late, lights the
//    nearest danger, jumps broken rail and the hazards it knows) rides the whole stage at lag 20 and 35 and notes where it dies.
// 2) Every place where it died twice is tried from snapshots 40–220 px before it (one jump per try, so the near ones count): cruise / full speed / brake, each with a
//    jump at every 3rd frame (short, mid and full hold), lighting the nearest ghost or hazard ahead. The place is UNFAIR
//    only if none of those gets the cart past it. (The bot dying is only a hint: a place that some try passes is just hard.)
// Needs a local server at the repo root (python3 -m http.server 8765 &) and Playwright.
//   node tools/bitbox-ghost-fair.js [stage indices, e.g. 4,10 | all] [round]   (exit 1 on an UNFAIR place)
const path = require('path'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const BASE = process.env.GT_BASE || 'http://localhost:8765';
(async () => {
  let b; try { b = await pw.chromium.launch(); } catch (e) { b = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); }
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '/bitbox/?g=ghost'); await p.waitForFunction(() => window.BBX && BBX.game && window.GhostStages);
  await p.addScriptTag({ path: path.join(__dirname, 'ghost/bot.js') });
  const sts = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',').map(Number) : [...Array(16).keys()].filter(i => i % 4 !== 3);   // (the boss stages have tools/bitbox-ghost-boss.js)
  const round = +(process.argv[3] || 1);
  let bad = 0;
  for (const st of sts) {
    const spots = {};
    for (const lag of [20, 35]) {
      const xs = await p.evaluate(([st, lag, round]) => { const G = BBX.game; G.newGame('normal'); G.S.stage = st; G.S.round = round; G.loadStage(true); G.S.lives = 9;
        const res = GTBOT(st, 12000, { cont: 1, human: 1, lag, haz: 1, until: "S.mode === 'clear'" });
        return res.log.filter(l => /^die ghost/.test(l)).map(l => +l.match(/x=(-?\d+)/)[1]); }, [st, lag, round]);
      for (const x of xs) { const k = Object.keys(spots).find(q => Math.abs(q - x) < 14); spots[k || x] = (spots[k || x] || 0) + 1; }
    }
    const hard = Object.keys(spots).filter(x => spots[x] >= 2).map(Number), out = [];
    for (const X of hard) {
      let pass = 0;
      for (const D of [160, 220, 120, 100, 80, 60, 40]) {
        pass = await p.evaluate(([st, X, round, D]) => { const G = BBX.game, IN = BB.IN; G.newGame('normal'); G.S.stage = st; G.S.round = round; G.loadStage(true); G.S.lives = 9;
          GTBOT(st, 9000, { cont: 1, god: 1, human: 1, lag: 0, haz: 1, until: 'S.C.x > ' + (X - D) });
          if (G.S.C.rail < 0) return 0;
          G.S.C.inv = 0; const snap = structuredClone({ S: G.S, L: G.L }); let dead = false; const od = G.die; G.die = function () { dead = true; };
          let ok = 0;
          for (const spd of ['', 'r', 'l']) for (let jf = -1; jf < 160 && !ok; jf += 3) for (const hold of [8, 24, 60]) { if (jf < 0 && hold > 8) continue;
            Object.assign(G, structuredClone(snap)); dead = false; let f = 0;
            while (!dead && G.S.C.x < X + 50 && f < 600 && G.S.mode === 'play') { const S = G.S; IN.clear(); if (spd) IN.held[spd] = 1;
              if (f === jf) IN.down('a', 1); if (jf >= 0 && f > jf && f < jf + hold) IN.held.a = 1;
              let best = null, bd = 1e9; for (const g of S.gh) { if (g.st === 'caught' || g.x < S.C.x - 10) continue; const d = Math.hypot(g.x - S.C.x, g.y - S.C.y + 18); if (d < bd) { bd = d; best = g; } }
              for (const s of S.shots) { if (s.x < S.C.x - 6) continue; const yy = s.k === 'hand' ? s.y - 8 : s.k === 'cog' ? s.y - 9 : s.y; const d = Math.hypot(s.x - S.C.x, yy - S.C.y + 18); if (d < bd) { bd = d; best = { x: s.x, y: yy }; } }
              if (best && bd < G.beamLen() + 6) { IN.held.b = 1; const a = Math.atan2(best.y - (S.C.y - 18), best.x - S.C.x); if (a < -0.45) IN.held.u = 1; else if (a > 0.1) IN.held.d = 1; }
              G.step(); f++; if (S.C.y > G.L.H + 20) dead = true; }
            if (!dead && G.S.C.x >= X + 50) { ok++; break; } }
          G.die = od; return ok; }, [st, X, round, D]);
        if (pass) break;
      }
      out.push('x' + X + (pass ? ' hard' : ' UNFAIR'));
      if (!pass) bad++;
    }
    console.log('stage', st + 1, 'round', round, Object.keys(spots).length ? 'bot died at ' + Object.keys(spots).map(x => x + '×' + spots[x]).join(' ') : 'no deaths', out.length ? '→ ' + out.join(', ') : '');
  }
  console.log('unfair places', bad, errs.slice(0, 3));
  await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
