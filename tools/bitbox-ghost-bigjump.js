// GHOST TRAIN: can every BIG JUMP still be cleared, with the ghosts and hazards around it, in every round and mode?
// (こあ 2026-12-19「ビックジャンプがあるステージ＋飛ぶ間や先に敵がいる場合、周回を重ねても先へ進めるかどうか」; spec §3 BIG JUMP)
// For each BIG JUMP of the 16-stage run, each mode (normal / arcade) and each round (the cart's speed tops out in round 3,
// the ghosts' in round 6; after that only the catch time and the battery drain grow):
// 1) A person-like bot (tools/ghost/bot.js, lag 20 and 35) rides the whole stage; its misses in the BIG JUMP's zone (from
//    the run-up to 200 px past the landing) are listed (a hint only: the bot never hops a balloon and plans one jump at a time).
// 2) From where that bot (made unkillable) is 400, 320 and 260 px before the gap, every plan of a set is tried: brake /
//    cruise / full speed until the run-up (then full speed, as the sign says), an optional hop (each 3rd frame, short /
//    mid / full hold), then the BIG JUMP itself at its earliest, middle or latest take-off frame (held), the lamp on the
//    nearest ghost or hazard ahead. A zone is UNFAIR when no plan from any of the three spots gets the cart 220 px past
//    the landing. The share of plans that pass is printed (a rough measure of how tight it is).
//    "plain rides": of the 60 plans with no set hop (they hop only a Bolton, 36 / 27 / 18 px ahead, as a person would),
//    how many pass; a healthy zone has 36-40 of 60 (the brake-to-the-lip plans always miss the jump).
// Needs a local server at the repo root (python3 -m http.server 8765 &) and Playwright.
//   node tools/bitbox-ghost-bigjump.js [rounds, e.g. 1,2,3,6,8] [modes, e.g. normal,arcade]   (exit 1 on an UNFAIR zone)
const path = require('path'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const BASE = process.env.GT_BASE || 'http://localhost:8765';
const ROUNDS = (process.argv[2] || '1,2,3,4,6,8').split(',').map(Number), MODES = (process.argv[3] || 'normal,arcade').split(',');
(async () => {
  let b; try { b = await pw.chromium.launch(); } catch (e) { b = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); }
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '/bitbox/?g=ghost'); await p.waitForFunction(() => window.BBX && BBX.game && window.GhostStages);
  await p.addScriptTag({ path: path.join(__dirname, 'ghost/bot.js') });
  const bigs = await p.evaluate(() => { const o = []; for (let st = 0; st < GhostStages.count; st++) { const L = GhostStages.build(st); for (const g of L.gaps || []) if (g.big) o.push([st, Math.round(g.x), g.w]); } return o; });
  const only = process.env.BJ_ONLY ? process.env.BJ_ONLY.split(',') : null;   // e.g. BJ_ONLY=10:3328,11 (stage[:gap x])
  let bad = 0;
  for (const gm of MODES) for (const round of ROUNDS) for (const [st, GX, GW] of bigs) {
    if (only && !only.some(o => { const [a, x] = o.split(':'); return +a === st + 1 && (!x || Math.abs(+x - GX) < 2); })) continue;
    // 1) the person-like bot's misses near this jump
    const near = [];
    for (const lag of [20, 35]) {
      const xs = await p.evaluate(([st, lag, round, gm]) => { const G = BBX.game; G.newGame(gm); G.S.stage = st; G.S.round = round; G.loadStage(true); G.S.lives = 9;
        const r = GTBOT(st, 14000, { cont: 1, human: 1, lag, haz: 1, until: "S.mode === 'clear'" });
        return r.log.filter(l => /^die/.test(l)).map(l => +l.match(/x=(-?\d+)/)[1]); }, [st, lag, round, gm]);
      for (const x of xs) if (x > GX - 280 && x < GX + GW + 200) near.push(x);
    }
    // 2) the plans
    let best = 0, tot = 0, okD = [], natD = [];
    for (const D of [400, 320, 260]) {
      const r = await p.evaluate(([st, round, gm, GX, GW, D]) => {
        const G = BBX.game, IN = BB.IN, Ph = GhostPhys; G.newGame(gm); G.S.stage = st; G.S.round = round; G.loadStage(true); G.S.lives = 9;
        GTBOT(st, 9000, { cont: 1, god: 1, human: 1, lag: 20, haz: 1, until: 'S.C.x > ' + (GX - D) });
        if (G.S.C.rail < 0 || G.S.mode !== 'play') return null;
        G.S.C.inv = 0; const snap = structuredClone({ S: G.S, L: G.L }); let dead = false; const od = G.die; G.die = function () { dead = true; };
        const END = GX + GW + 220;
        const runUp = x => !!Ph.bigAhead(G.L, x);
        // the take-off frames that clear the gap ahead (physics only, → held), from the cart's state now
        const takeoffs = () => { const L = G.L, C = G.S.C; if (C.rail < 0) return []; const rr = L.rails[C.rail]; if (Ph.nexts(L, rr).length || rr.x1 - C.x > 170) return [];
          const good = []; const I = (x, c) => Object.assign({ r: true }, x);
          for (let k = 0; k < 130; k++) { const c = Object.assign({}, C); let ok = true;
            for (let i = 0; i < k; i++) { Ph.step(c, I({}, c), L); if (c.rail < 0) { ok = false; break; } } if (!ok) break;
            Ph.step(c, I({ jp: true, jh: true }, c), L); let f = 0; while (c.rail < 0 && f++ < 200 && c.y < L.H + 30) Ph.step(c, I({ jh: true }, c), L);
            if (c.rail >= 0 && c.x > rr.x1) good.push(k); }
          return good; };
        let pass = 0, n = 0;
        const pre = [['', 0], ['l', 0], ['r', 0], ['l', 200], ['', 200]];   // [speed before the run-up, how far into it the brake / cruise lasts]
        let nat = 0, nn = 0;
        for (const [spd, keep] of pre) for (let jf = -12; jf < 150; jf += 3) for (const hold of [8, 24, 60]) for (const pick of [0, 1, 2]) {
          if (jf < 0 && hold > 8) continue;
          const hopD = jf < -3 ? -jf * 3 : 0;   // jf −12 / −9 / −6: no set hop, but hop Bolton when it is 36 / 27 / 18 px ahead (as a person would); −3: never hop
          Object.assign(G, structuredClone(snap)); dead = false; n++; if (jf < 0) nn++;
          let f = 0, plan = -1, planned = -1, holdA = 0;
          while (!dead && G.S.C.x < END && f < 700 && G.S.mode === 'play') {
            const S = G.S, C = S.C; IN.clear();
            const zone = runUp(C.x), g0 = Ph.bigAhead(G.L, C.x);
            const sp = zone && !(keep && g0 && g0.x - C.x > 260 - keep) ? 'r' : spd; if (sp) IN.held[sp] = 1;
            if (f === jf) { IN.down('a', 1); holdA = hold; }
            if (hopD && C.rail >= 0 && holdA <= 0) for (const g of S.gh) if (g.k === 'imp' && g.st !== 'caught' && g.x - C.x > hopD - 4 && g.x - C.x <= hopD) { IN.down('a', 1); holdA = 60; plan = -1; planned = -1; }
            // every gap: jump at the chosen take-off frame (planned once per rail)
            if (C.rail >= 0 && holdA <= 0 && planned !== C.rail) { const t = takeoffs(); if (t.length) { planned = C.rail; plan = t[pick === 0 ? 0 : pick === 1 ? t.length >> 1 : t.length - 1]; } }
            if (plan === 0) { IN.down('a', 1); holdA = 60; plan = -1; } else if (plan > 0) plan--;
            if (holdA > 0) { IN.held.a = 1; holdA--; }
            let bt = null, bd = 1e9;
            for (const g of S.gh) { if (g.st === 'caught' || g.x < C.x - 10) continue; const gy = g.k === 'imp' ? g.y - 6 : g.y, d = Math.hypot(g.x - C.x, gy - C.y + 18); if (d < bd) { bd = d; bt = { x: g.x, y: gy }; } }
            for (const s of S.shots) { if (s.x < C.x - 6) continue; const yy = s.k === 'hand' ? s.y - 8 : s.k === 'cog' ? s.y - 9 : s.y, d = Math.hypot(s.x - C.x, yy - C.y + 18); if (d < bd) { bd = d; bt = { x: s.x, y: yy }; } }
            if (bt && bd < G.beamLen() + 6) { IN.held.b = 1; const a = Math.atan2(bt.y - (C.y - 18), bt.x - C.x); if (a < -0.45) IN.held.u = 1; else if (a > 0.1) IN.held.d = 1; }
            G.step(); f++; if (G.S.C.y > G.L.H + 20) dead = true;
          }
          if (!dead && G.S.C.x >= END) { pass++; if (jf < 0) nat++; }
        }
        G.die = od; IN.clear(); return { pass, n, nat, nn };
      }, [st, round, gm, GX, GW, D]);
      if (!r) continue;
      tot += r.n; best += r.pass; if (r.pass) okD.push(D + ':' + Math.round(r.pass / r.n * 100) + '%'); natD.push(D + ':' + r.nat + '/' + r.nn);
    }
    const unfair = !okD.length;
    if (unfair) bad++;
    console.log(gm, 'round', round, 'stage', st + 1, 'BIG x' + GX + '/' + GW, unfair ? 'UNFAIR' : 'ok', 'plans that pass ' + (okD.join(' ') || 'none'), '· plain rides (no set hop) ' + natD.join(' '),
      near.length ? '· bot missed at ' + near.join(' ') : '');
  }
  console.log('unfair zones', bad, errs.slice(0, 3));
  await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
