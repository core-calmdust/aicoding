// IRON ZEPPELIN: can the bosses be beaten by dodging? (claude/bitbox-zeppelin-spec.md §9)
// Runs the real game in a headless Chromium (Playwright) with two autopilots and prints, for each boss, the time to kill
// it and the damage the ship took during the fight (the hull is kept topped up so the run goes on):
//   dodge — aims the turrets at the open weak point (like the second stick), steers by simulating 9×9 two-step inputs
//           36 frames ahead against every enemy bullet, small plane, the boss's hull and the lightning, commits to its
//           choice for 6 frames, and fires the broadside at a weak point in reach (or when nowhere is safe)
//   aim   — the same aim, but it only lines up with the weak point and takes what comes
// The dodge autopilot should take little damage and kill each boss in about 30–60 s; the aim one should take several
// hulls' worth (dodging is the game).  --road measures the stage before the boss instead (from its start to the boss).
// shots = the enemy bullets fired while measured (to compare how much the enemy fires); with --road also those of the first 20 s.
//   node tools/bitbox-zeppelin-dodge.js [stage 1-5 ...] [--road] [--aim-only|--dodge-only] [--easy|--arcade] [--round N] [--runs N] [--power 1-3]
//   node tools/bitbox-zeppelin-dodge.js --full [--easy|--arcade] [--runs N]   (the whole game from 1-1, no help: misses by stage)
//   (--power: the ship's P for the whole fight, 1 by default; a boss should fall faster at P3 than at P1, but never be out of reach at P1)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2), road = args.includes('--road');
const stages = args.filter((a, i) => /^\d$/.test(a) && !/^--(round|runs|power)$/.test(args[i - 1])).map(a => +a - 1);
const gm = args.includes('--easy') ? 'easy' : args.includes('--arcade') ? 'arcade' : 'normal';
const opt = k => { const i = args.indexOf(k); return i >= 0 ? +args[i + 1] : 1; }, round = opt('--round'), runs = opt('--runs'), power = opt('--power');
const modes = args.includes('--aim-only') ? ['aim'] : args.includes('--dodge-only') ? ['dodge'] : ['dodge', 'aim'];

const BOT = function (mode) {
  const G = ZepGame, H = G._h, SW = H.SW, PH = H.PH;
  const ACC = 0.15, VMAX = 1.75, DRAG = 0.86, T = 36, T1 = 6;   // as stepPlayer
  const DIRS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const st = { lastCam: null, lastF: 0, dir: [0, 0], K: {} };
  const sim = (P, d1, d2, slow) => { let { x, y, vx, vy } = P; const out = [];
    for (let t = 0; t < T; t++) { const [ix, iy] = t < T1 ? d1 : d2, mx = VMAX * (slow ? 0.55 : 1) * (ix && iy ? 0.7071 : 1);
      vx = ix ? Math.max(-mx, Math.min(mx, vx + ix * ACC)) : vx * DRAG; vy = iy ? Math.max(-mx, Math.min(mx, vy + iy * ACC)) : vy * DRAG;
      x = Math.max(36, Math.min(SW - 32, x + vx)); y = Math.max(15, Math.min(PH - 20, y + vy)); out.push([x, y]); }
    return out; };
  const target = () => { const S = G.S, P = S.P, B = S.boss, px = S.cam + P.x;
    if (B && B.st === 'fight') return B.parts.filter(q => G.vuln(q)).sort((a, b) => Math.hypot(a.x - px, a.y - P.y) - Math.hypot(b.x - px, b.y - P.y))[0] || null;
    let best = null, bd = 1e9; for (const e of S.en) { if (e.dead || e.x < S.cam || e.x > S.cam + SW) continue; const d = Math.hypot(e.x - px, e.y - P.y); if (d < bd) { bd = d; best = e; } }
    return best; };
  const aim = tg => { const S = G.S, P = S.P; if (tg) P.aimT = Math.atan2(tg.y - P.y, tg.x - (S.cam + P.x)); };
  function think() {
    const S = G.S, P = S.P, B = S.boss, tg = target(); aim(tg);
    const dc = st.lastCam == null ? 0.5 : (S.cam - st.lastCam) / Math.max(1, S.frame - st.lastF); st.lastCam = S.cam; st.lastF = S.frame;
    const k = {};
    if (mode === 'aim') { if (tg && Math.abs(tg.y - P.y) > 30) k[tg.y > P.y ? 'd' : 'u'] = 1; return k; }
    const bul = S.eb.filter(b => Math.abs(b.x - S.cam - P.x) < 160 && Math.abs(b.y - P.y) < 120);
    const ens = S.en.filter(e => !e.dead && e.k !== 'corv' && e.k !== 'carr' && e.k !== 'flak' && Math.abs(e.x - S.cam - P.x) < 140);
    const body = B && B.st === 'fight' ? [...(B.body || []), ...B.parts.filter(p => !p.dead)] : [];
    const sx = P.x, sy = P.y, sc = S.cam, ty = tg ? Math.max(30, Math.min(PH - 35, tg.y)) : PH / 2;
    let best = null, bc = 1e18, goal = null;
    if (mode === 'full') { let gd = 1e9; for (const q of [...S.items, ...S.men.filter(m => !m.ours && !m.nocatch)]) { const x = q.x - sc; if (x < 30 || x > SW - 40 || q.y < 20 || q.y > PH - 24) continue; const d = Math.abs(x - sx) + Math.abs(q.y - sy); if (d < gd) { gd = d; goal = q; } } }
    for (const d1 of DIRS) for (const d2 of DIRS) {
      const path = sim({ x: sx, y: sy, vx: P.vx, vy: P.vy }, d1, d2, S.st.eng.broken); let cost = 0;
      for (let t = 0; t < T; t++) {
        const [x, y] = path[t], cam = sc + dc * (t + 1), w = (T - t) * (T - t); P.x = x; P.y = y; S.cam = cam;
        for (const b of bul) {
          const bx = b.x + b.vx * (t + 1), by = b.y + b.vy * (t + 1) + (b.g ? b.g * (t + 1) * (t + 2) / 2 : 0);
          if (b.k === 'flak' && b.fuse != null && b.t + t + 1 >= b.fuse) continue;
          const dx = bx - cam - x, dy = by - y; if (dx < -34 || dx > 34 || dy < -16 || dy > 26) continue;
          if ([[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].some(([ox, oy]) => G.hitsShip(bx + ox, by + oy))) { cost += 60 * w * (b.k === 'big' || b.k === 'bomb' ? 3 : 1); break; }
        }
        for (const bo of S.bolts || []) { const tt = bo.t + t + 1; if (tt >= 66 && tt < 86 && Math.abs(x - bo.sx) < 36) cost += 60 * w; }
        for (const e of ens) if (Math.abs(e.x + (e.vx || 0) * (t + 1) - cam - x) < 34 && Math.abs(e.y + (e.vy || 0) * (t + 1) - y) < 18) cost += 40 * w;
        for (const q of body) { const d = Math.hypot(q.x - cam - x, q.y - y) - (q.r || 10); if (d < 30) cost += 20 * w * (30 - d) / 30; }
      }
      const [fx, fy] = path[T - 1];
      if (goal) cost += Math.abs(fx - (goal.x - sc)) * 1.2 + Math.abs(fy - goal.y) * 1.2;   // --full: go for the crate / the airman on screen
      else cost += Math.abs(fx - 90) * 0.6 + Math.abs(fy - ty) * 0.25;
      cost += 0 + (fy < 34 || fy > PH - 34 ? 120 : 0) + (fx < 48 || fx > SW - 60 ? 120 : 0) - (d1[0] === st.dir[0] && d1[1] === st.dir[1] ? 3 : 0);
      if (cost < bc) { bc = cost; best = d1; }
    }
    P.x = sx; P.y = sy; S.cam = sc; st.dir = best;
    if (best[0]) k[best[0] > 0 ? 'r' : 'l'] = 1; if (best[1]) k[best[1] > 0 ? 'd' : 'u'] = 1;
    if (S.bs >= 1 && !S.bside && ((tg && B && B.st === 'fight' && Math.hypot(tg.x - S.cam - P.x, tg.y - P.y) < 140) || bc > 60 * T * T * 3)) k.a = 1;
    return k;
  }
  return f => { if (f % T1 === 0 || mode === 'aim') st.K = think(); else { aim(target()); st.K = Object.assign({}, st.K, { a: 0 }); } return st.K; };
};

const RUN = ([stage, mode, road, botSrc, gm, round, power]) => {
  const G = ZepGame, IN = BB.IN; window.__stop = true;
  G.newGame(gm); G.S.round = round; G.S.stage = stage; G.loadStage(true); G.S.mode = 'play'; G.S.power = power;
  if (!road) { G.S.cam = G.def().len - 340; G.S.si = G.def().spawn.length; }
  const bot = eval('(' + botSrc + ')')(mode);
  let dmg = 0, hits = 0, f0 = 0, f = 0, res = 'timeout', shots = 0, open = 0; const seen = new WeakSet();   // shots: enemy bullets fired while measured
  const od = G.damage.bind(G);
  const kinds = {}, phase = {};
  G.damage = function (n, x, y) { const S = G.S, live = road ? !S.boss : S.boss && S.boss.st === 'fight', h0 = S.hull; od(n, x, y);
    if (live && h0 > S.hull) { dmg += h0 - S.hull; hits++; const b = S.eb.find(q => Math.abs(q.x - x) < 1 && Math.abs(q.y - y) < 1), k = b ? b.k : n === 16 ? 'bolt' : 'ram/other'; kinds[k] = (kinds[k] || 0) + h0 - S.hull;
      if (S.boss) { const ph = S.boss.parts.filter(p => !p.dead).map(p => p.id).join('+'); phase[ph] = (phase[ph] || 0) + h0 - S.hull; } } };
  for (; f < (road ? 14000 : 7200); f++) {
    const K = bot(f); for (const k of ['u', 'd', 'l', 'r', 'a']) { if (K[k]) { if (!IN.held[k]) IN.press[k] = true; IN.held[k] = 8; } else IN.held[k] = 0; }
    const S = G.S; S.hull = Math.max(S.hull, 60); S.lives = Math.max(S.lives, 3); S.power = power;
    G.step(); IN.endStep();
    { const S2 = G.S, live = road ? !S2.boss : S2.boss && S2.boss.st === 'fight'; for (const b of S2.eb) if (!seen.has(b)) { seen.add(b); if (live) { shots++; if (f < 1200) open++; } } }
    const B = G.S.boss; if (road && B) { res = 'boss'; break; }
    if (B && B.st === 'fight' && !f0) f0 = f; if (B && B.st === 'die') { res = 'kill'; break; }
  }
  return { res, sec: +((f - f0) / 60).toFixed(1), dmg, hits, shots, open, kinds, phase };
};

// --full: the whole game from 1-1 as a player would (no topping up, the power as it is earned, crates and airmen picked up):
// misses and the hull left at each stage clear, and where it ended
const FULL = ([botSrc, gm, seed, round, power]) => {
  const G = ZepGame, IN = BB.IN; window.__stop = true; Math.random = (() => { let x = seed * 2654435761 >>> 0 || 1; return () => ((x ^= x << 13, x ^= x >>> 17, x ^= x << 5) >>> 0) / 4294967296; })();
  G.newGame(gm); G.S.round = round; if (power > 1) G.S.power = power; G.loadStage(true);
  const bot = eval('(' + botSrc + ')')('full'), log = []; let f = 0, miss = 0, sm = 0;   // (S.miss counts the stage's only)
  for (; f < 60 * 60 * 25; f++) {
    const S = G.S;
    if (S.mode === 'play') { const K = bot(f); for (const k of ['u', 'd', 'l', 'r', 'a']) { if (K[k]) { if (!IN.held[k]) IN.press[k] = true; IN.held[k] = 8; } else IN.held[k] = 0; } }
    else for (const k of ['u', 'd', 'l', 'r', 'a']) IN.held[k] = 0;
    if (S.mode === 'clear' && S.t === 150) { log.push(`${S.round}-${S.stage + 1} clear  miss ${sm}  hull ${Math.round(S.hull)}  P${S.power}  crew ${S.crew}`); sm = 0; }
    if (S.mode === 'ending' || S.round > round) return { res: 'ALL CLEAR', miss, log, min: +(f / 3600).toFixed(1) };
    if (S.mode === 'continue' || S.mode === 'gameover') return { res: `GAME OVER at ${S.round}-${S.stage + 1}`, miss, log, min: +(f / 3600).toFixed(1) };
    if (S.mode === 'dying' && S.t === 1) { miss++; sm++; } if (S.mode === 'dying' && S.t === 1) log.push(`  miss at ${S.round}-${S.stage + 1} ${S.boss && !S.bossDone ? 'boss' : 'stage'}`);
    G.step(); IN.endStep();
  }
  return { res: 'timeout', miss, log, min: +(f / 3600).toFixed(1) };
};

(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
    fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' }[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/bitbox/index.html?g=zeppelin`;
  const browser = await chromium.launch(); const jobs = [];
  if (args.includes('--full')) {
    // (8 pages at a time; --summary: only the totals — how many cleared with no miss, and where the misses fell)
    const one = async n => {
      const p = await browser.newPage(); p.on('pageerror', e => console.log('page error', e.message));
      await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.ZepGame && ZepGame.startBoss && ZepGame.cab, null, { timeout: 20000 });
      const r = await p.evaluate(FULL, [BOT.toString(), gm, n + 1, round, power]); await p.close(); return r;
    };
    const res = []; let next = 0; await Promise.all(Array.from({ length: Math.min(8, runs) }, async () => { while (next < runs) { const n = next++; res[n] = await one(n); } }));
    if (!args.includes('--summary')) res.forEach((r, n) => console.log(`${gm} run ${n + 1}: ${r.res}  misses ${r.miss}  (${r.min} min)\n    ` + r.log.join('\n    ')));
    const at = {}; for (const r of res) for (const l of r.log) { const m = l.match(/miss at (\S+ \S+)/); if (m) at[m[1]] = (at[m[1]] || 0) + 1; }
    console.log(`${gm} round ${round} P${power}: ${runs} runs — clear ${res.filter(r => r.res === 'ALL CLEAR').length}, no-miss clear ${res.filter(r => r.res === 'ALL CLEAR' && !r.miss).length}, game over ${res.filter(r => /GAME OVER/.test(r.res)).length}`);
    console.log('  misses by place: ' + Object.entries(at).sort().map(([k, v]) => k + ' ' + v).join(', '));
    await browser.close(); srv.close(); return;
  }
  for (const s of stages.length ? stages : [0, 1, 2, 3, 4]) for (const m of modes) for (let n = 0; n < runs; n++) jobs.push((async () => {
    const p = await browser.newPage(); p.on('pageerror', e => console.log('page error', e.message));
    await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.ZepGame && ZepGame.startBoss && ZepGame.cab, null, { timeout: 20000 });
    const r = await p.evaluate(RUN, [s, m, road, BOT.toString(), gm, round, power]); await p.close();
    return `${gm} P${power} ${round}-${s + 1} ${road ? 'stage' : 'boss'}  ${m.padEnd(5)}  ${r.res.padEnd(7)} ${String(r.sec).padStart(6)} s   damage ${String(r.dmg).padStart(5)} (${r.hits} hits)  shots ${r.shots}` + (road ? ` (first 20 s ${r.open})` : '') + (args.includes('--detail') ? '\n    ' + JSON.stringify(r.kinds) + '\n    ' + JSON.stringify(r.phase) : '');
  })());
  for (const line of await Promise.all(jobs)) console.log(line);
  await browser.close(); srv.close();
})();
