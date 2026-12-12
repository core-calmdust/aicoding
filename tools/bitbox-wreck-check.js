#!/usr/bin/env node
// DEMOLITION DROP (bitbox/games/wreck) check.
//   node tools/bitbox-wreck-check.js          静的検査：部屋の大きさ・各階に下へ抜ける床があるか・置いた物が壁に埋まっていないか・出口
//   node tools/bitbox-wreck-check.js --play   上に加えて、ブラウザで自動操縦（チュートリアル8課・ボスのない面を降りきる・ボス2体に当てられる）
//                                            要 npx http-server -p 8123 -s -c-1（リポジトリ直下）、Playwright と /usr/bin/google-chrome
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { console, Math, Uint8Array, Object, Array, Error, JSON, Set, Map }; sb.window = sb; vm.createContext(sb);
for (const f of ['physics.js', 'stages.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../bitbox/games/wreck', f), 'utf8'), sb);
const Ph = sb.WreckPhys, K = Ph.K, ROOMS = sb.WreckRooms, STAGES = sb.WreckStages, TUT = sb.WreckTutorial;
let bad = 0; const ng = (m) => { bad++; console.log('NG ' + m); };

function checkLevel(name, def) {
  let L; try { L = Ph.makeLevel(ROOMS, def.floors); } catch (e) { return ng(name + ': ' + e.message); }
  const t = (c, r) => (c < 0 || c >= Ph.W || r < 0 || r >= L.n * Ph.FR) ? K.WALL : L.g[r * Ph.W + c];
  // every floor but the last (and a boss pit) needs a way down: a breakable slab, a hole or a ladder
  const last = def.boss ? L.n - 2 : L.n - 1;
  for (let fi = 0; fi < last; fi++) {
    const r = fi * Ph.FR + 7; let ok = 0;
    for (let c = 1; c < Ph.W - 1; c++) { const k = t(c, r); if (k === K.AIR || k === K.LADDER || Ph.breakable(k, !!def.mega)) ok = 1; }
    if (!ok) ng(name + ' ' + fi + '階目（' + def.floors[fi] + '）：下へ抜ける床がない');
  }
  if (!def.boss && (!def.goal || def.goal === 'exit') && !L.exit) ng(name + '：出口（E）がない');
  if (L.exit && Math.floor((L.exit.y - 1) / Ph.FH) !== L.n - 1) ng(name + '：出口が最下階にない');
  // things must stand in the open, on something
  for (const s of L.spawns) {
    if (s.type === 'crate') continue;
    const c = Math.floor(s.x / Ph.TS), r = Math.floor((s.y - 1) / Ph.TS);
    if (Ph.SOLID[t(c, r)]) ng(name + '：' + s.type + ' が壁に埋まっている（' + s.x + ',' + s.y + '）');
    const fly = s.type === 'bomb' || s.type === 'cash' || s.type === 'helmet' || s.type === 'jack' || s.type === 'mega';
    if (!fly) { const u = t(c, r + 1); if (!Ph.SOLID[u] && u !== K.ONE && u !== K.LADDER) ng(name + '：' + s.type + ' の足元が空（' + s.x + ',' + s.y + '）'); }
  }
  return L;
}

let floors = 0;
STAGES.forEach((d, i) => { const L = checkLevel('STAGE ' + (i + 1), d); if (L) floors += L.n; });
TUT.forEach((d, i) => checkLevel('TUTORIAL ' + (i + 1), d));
console.log('静的検査：' + STAGES.length + '面 ' + floors + '階・チュートリアル' + TUT.length + '課' + (bad ? ' NG ' + bad : ' OK'));

if (!process.argv.includes('--play')) process.exit(bad ? 1 : 0);

// ---------------- autopilot in the browser ----------------
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 400, height: 400 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto((process.env.BASE || 'http://localhost:8123') + '/bitbox/?g=wreck', { waitUntil: 'load' });
  await p.waitForFunction(() => window.BB && BB.GAMES.find(g => g.id === 'wreck'), null, { timeout: 30000 });
  await p.waitForTimeout(1000);
  const run = (job) => p.evaluate((job) => {
    const G = BB.GAMES.find(g => g.id === 'wreck'), IN = BB.IN, Ph = WreckPhys, K = Ph.K;
    window.Chip.play = () => {}; window.Chip.sfx = () => {}; window.Chip.stop = () => {};
    if (job.tut != null) { G.startTutorial(); G.S.tut.i = job.tut; } else { G.newGame('normal'); G.S.stage = job.stage; }
    G.loadStage(true); G.S.mode = 'play'; G.S.t = 0; G.S.lives = 99;
    let f = 0, held = {}, deaths = 0, lastFl = -1, stuck = 0;
    const press = (a) => { IN.down(a, 1); held[a] = 1; }, release = () => { for (const a in held) IN.up(a, 1); held = {}; };
    const goal = job.tut != null ? WreckTutorial[job.tut].goal : null;
    while (f < 60 * (job.tut != null ? 60 : 300)) {
      f++; const S = G.S, P = S.P, L = G.L;
      if (S.mode === 'dying' && S.t === 1) deaths++;
      if (S.mode === 'clear' || S.mode === 'ending' || S.mode === 'bossdie') break;
      if (job.tut != null && (S.tut.ok || S.tut.i !== job.tut)) break;
      if (S.mode === 'continue') { S.lives = 99; S.mode = 'ready'; }
      release();
      if (S.mode === 'play' && !S.boss) {
        const fl = Ph.floorOf(P.y - 1); if (fl !== lastFl) { lastFl = fl; stuck = 0; } else stuck++;
        const slabR = fl * 8 + 7;
        const near = S.en.find(e => e.act && !e.dead && !e.gone && ['goon', 'rat', 'welder', 'tinbot', 'bomb'].includes(e.k) && Math.abs(e.y - P.y) < 10 && Math.abs(e.x - P.x) < 26);
        if (near) { press(near.x < P.x ? 'l' : 'r'); if (f % 6 === 0) press('b'); }
        else {
          const ten = S.en.find(e => (e.k === 'tenant' || e.k === 'cat') && e.st === 'idle' && Math.abs(e.y - P.y) < 30 && !e.dead);
          const gn = S.en.find(e => e.k === 'goon' && !e.dead && e.y > P.y + 20 && e.y < P.y + 140), cr = S.en.find(e => e.k === 'crate' && !e.gone);
          const k = Ph.tileAt(L, Math.floor(P.x / 8), slabR);
          let tx = null;
          if (goal === 'chain' && gn) tx = gn.x;
          else if (goal === 'crate' && cr) { tx = cr.x + (cr.x > P.x ? -16 : 16); if (Math.abs(tx - P.x) <= 3) { P.face = Math.sign(cr.x - P.x); if (f % 8 === 0) press('b'); } }
          else if (ten && P.y - S.col > 100) tx = ten.x;
          else if (L.exit && Math.abs(L.exit.y - P.y) < 30) tx = L.exit.x;
          else if (!Ph.breakable(k, S.gauge >= 100) || k === K.REBAR) {
            let best = null;
            for (let c = 2; c < 28; c++) { const kk = Ph.tileAt(L, c, slabR); const ok = kk === K.AIR || (Ph.breakable(kk, S.gauge >= 100) && kk !== K.REBAR) || kk === K.REBAR2; if (ok && (best === null || Math.abs(c * 8 + 4 - P.x) < Math.abs(best - P.x))) best = c * 8 + 4; }
            tx = best; if (k === K.REBAR && (best === null || Math.abs(best - P.x) > 60)) tx = null;
          }
          if (tx != null && Math.abs(tx - P.x) > 3) press(tx < P.x ? 'l' : 'r');
          else if (P.st === 'ground' && goal !== 'crate') press('a');
          if (P.st === 'air' && P.vy > -0.5 && (tx == null || Math.abs(tx - P.x) <= 3)) press('a');
          if (stuck > 600 && stuck % 120 < 60) press(f % 240 < 120 ? 'l' : 'r');
        }
      } else if (S.mode === 'play' && S.boss) break;
      G.step(); IN.endStep();
    }
    const S = G.S;
    return { ok: job.tut != null ? !!S.tut.ok : (S.mode === 'clear' || !!S.boss), sec: +(f / 60).toFixed(1), deaths, saved: S.saved + '/' + S.tenants, best: S.best, boss: !!S.boss };
  }, job);
  for (let i = 0; i < 8; i++) { const r = await run({ tut: i }); console.log('TUTORIAL ' + (i + 1) + (r.ok ? ' OK ' : ' NG ') + r.sec + '秒'); if (!r.ok) bad++; }
  for (let i = 0; i < 5; i++) {
    const r = await run({ stage: i });
    console.log('STAGE ' + (i + 1) + (r.ok ? ' OK ' : ' NG ') + r.sec + '秒 ミス' + r.deaths + ' 救出' + r.saved + ' 最大' + r.best + '階' + (r.boss ? '（ボスの部屋まで）' : ''));
    if (!r.ok || r.deaths > 3) bad++;
  }
  // bosses: from the left ledge / left car, a held jump and a POUND at the right moment lands a hit
  const boss = (kind, bx) => p.evaluate(({ kind, bx }) => {
    const G = BB.GAMES.find(g => g.id === 'wreck'), IN = BB.IN;
    G.newGame('normal'); G.S.stage = kind === 'bruno' ? 2 : 4; G.loadStage(true); G.S.mode = 'play';
    const L = G.L, P = G.S.P, hp = kind === 'bruno' ? 3 : 6;
    if (kind === 'bruno') { P.x = 38; P.y = L.bottom - 72; G.S.boss = { k: 'bruno', hp, max: hp, st: 'drive', t: 0, x: bx, dir: -1, inv: 0, ceil: 0 }; }
    else { P.x = 52; P.y = L.bottom - 32; G.S.boss = { k: 'krusher', hp, max: hp, st: 'open', t: 0, x: bx, h: 46, dir: -1, inv: 0, ceil: 0 }; }
    P.st = 'ground';
    for (let f = 0; f < 120; f++) {
      IN.down('r', 1); if (f >= 2 && f < 22) IN.down('a', 1); else IN.up('a', 1);
      if (kind === 'bruno') { const bb = G.bullBox(G.S.boss), cx = (bb.cx0 + bb.cx1) / 2; if (P.st === 'air' && Math.abs(P.x - cx) < 8 && P.y < bb.y0 - 4) IN.down('d', 1); }
      else if (P.st === 'air' && Math.abs(P.x - bx) < 9 && P.y < L.bottom - 58) IN.down('d', 1);
      G.step(); IN.endStep(); IN.up('d', 1); IN.up('r', 1);
      if (G.S.boss && G.S.boss.hp < hp) return 'hit';
      if (G.S.mode !== 'play') break;
    }
    IN.up('a', 1); return 'miss';
  }, { kind, bx });
  for (const [k, xs] of [['bruno', [70, 90, 110]], ['krusher', [70, 90, 110]]]) {
    const res = []; for (const x of xs) res.push(x + ':' + await boss(k, x));
    const ok = res.every(s => s.endsWith('hit')); if (!ok) bad++;
    console.log((k === 'bruno' ? 'BIG BRUNO' : 'THE KRUSHER') + (ok ? ' OK ' : ' NG ') + res.join(' '));
  }
  if (errs.length) { console.log(errs.join('\n')); bad++; }
  await b.close();
  console.log(bad ? 'NG ' + bad : 'ALL OK');
  process.exit(bad ? 1 : 0);
})();
