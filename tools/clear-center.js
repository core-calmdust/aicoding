#!/usr/bin/env node
/* クリアのカードは画面の中央に (2026-12-07 ユーザー「CLEARのボックスを中央に出してください」).
   node tools/clear-center.js [baseURL] [--only g1,g2] [--shots dir]
   Each puzzle: a stage played to its clear (the game's own solution; the last move by a real tap where the game takes taps), then the
   result card's centre against the centre of the free area — below the header (the common header, and the game's bar when it spans
   the top), above the bottom band (the game's button band when it spans the bottom) — at 1440×900 · 1920×1080 · 1024×768 (PC) and
   iPhone 375 · 390 · 430 (portrait, touch). Passes at ±2 px both ways (a card taller than the area: it fills the area). */
const path = require('path'), fs = require('fs');
const { fixUrl } = require('./gamedirs.js');   // (games moved into category folders: open them where they are now)
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://127.0.0.1:8812/').replace(/\/?$/, '/');
const shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (shots) fs.mkdirSync(shots, { recursive: true });
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const today = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());
const login = { last: today, n: 1 };
const SIZES = [['PC 1440×900', 1440, 900, false], ['PC 1920×1080', 1920, 1080, false], ['PC 1024×768', 1024, 768, false], ['iPhone 375', 375, 667, true], ['iPhone 390', 390, 844, true], ['iPhone 430', 430, 932, true]];

const tab = (g, app, seed, play, solve) => ({ seed: { ['aicoding-' + g]: Object.assign({ gift: 1, migSeen: 1, login, auto: false, name: 'c' }, seed) }, url: g + '/?nofreeze&mock=1', play: () => play, solve,
  card: '#clearOv .cbox', top: 'header.top, .top', bar: '#play .pbar', band: '#play .pctl' });
const GAMES = {
  slither: tab('slither', 'SlitherApp', { seenRule: { c: 1, t: 1 } }, 'SlitherApp.play(1, 26)', async h => {
    const es = await h.p.evaluate(() => { const B = SlitherApp.board, sol = SlitherEngine.solution(B.puzzle), r = []; sol.forEach((v, e) => { if (v === 1) r.push(B.edgeXY(e)); }); return r; });
    for (const [x, y] of es) await h.tap(x, y); }),
  hitofude: tab('hitofude', 'HitoApp', { seenRule: { o: 1, d: 1, c: 1 } }, 'HitoApp.play(0, 2)', async h => {
    await h.p.waitForTimeout(1200);
    await h.p.evaluate(() => { const B = HitoApp.board, P = B.puzzle, r = HitofudeEngine.solve(P), pts = [B.localXY(r.start)].concat(r.path.map(m => B.localXY(m.to)));
      B.synth('down', pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 4; k++) B.synth('move', pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 4, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 4); B.synth('up'); }); }),
  mines: tab('mines', 'MinesApp', { st: {}, seenTech: { 2: 1, 3: 1, 4: 1 } }, 'MinesApp.play(1, 0)', async h => {
    await h.p.waitForFunction(() => MinesApp.board && MinesApp.board.puzzle && MinesApp.G && MinesApp.board.puzzle === MinesApp.G.P, null, { timeout: 30000 }); await h.p.waitForTimeout(400);
    const last = await h.p.evaluate(() => { const B = MinesApp.board, P = B.puzzle, E = MinesApp.E, st = E.newState(P); let last = -1; for (let i = 0; i < P.N; i++) if (!P.mines[i] && (!P.on || P.on[i])) { if (last < 0 && i !== P.s) { last = i; continue; } st.open[i] = 1; st.opened++; } B.load(P, st); return last; });
    const [x, y] = await h.p.evaluate(i => { const B = MinesApp.board, cv = document.getElementById('board'), q = cv.parentNode.getBoundingClientRect(), r = B.cellRect(i); return [q.left + r.x + r.s / 2, q.top + r.y + r.s / 2]; }, last);
    await h.tap(x, y); }),
  nobiru: tab('nobiru', 'NobiApp', { seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, st: { '1-1': { s: 3, t: 4000 } } }, 'NobiApp.play(0, 1)', async h => {
    await h.p.waitForTimeout(600); await h.p.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; for (let i = 1; i < P.sol.length; i++) { if (B.state.path.length > i) continue; B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], P.sol[i])); } }); }),
  blackhole: tab('blackhole', 'BlackHoleApp', { seenRule: { h: 1, b: 1, r: 1, m: 1, k: 1 } }, 'BlackHoleApp.play(1, 0)', async h => {
    await h.p.waitForTimeout(600);
    const q = await h.p.evaluate(() => { const B = BlackHoleApp.board, P = B.puzzle; return { lamp: B.portXY(0), cells: P.A.filter(c => B.state.marks[c] !== 1).map(c => B.cellXY(c)) }; });
    await h.tap(q.lamp[0], q.lamp[1]); await h.p.waitForTimeout(1300);
    for (const [x, y] of q.cells) { await h.tap(x, y); await h.p.waitForTimeout(160); }
    await h.p.waitForTimeout(200); await h.p.evaluate(() => document.getElementById('cCheck').click()); }),
  neonmirror: tab('neonmirror', 'NeonMirrorApp', { seenRule: { m: 1, b: 1, s: 1, c: 1 } }, 'NeonMirrorApp.play(1, 0)', async h => {
    await h.p.waitForTimeout(600);
    const q = await h.p.evaluate(() => { const B = NeonMirrorApp.board; return B.portXY(0); });
    await h.tap(q[0], q[1]); await h.p.waitForTimeout(1500);
    await h.p.evaluate(() => { const B = NeonMirrorApp.board, P = B.puzzle; P.A.forEach(([c, v]) => B.mark(c, v, 'force')); });
    await h.p.waitForTimeout(200); await h.p.evaluate(() => document.getElementById('cCheck').click()); }),
  hashi: tab('hashi', 'HashiApp', { seenRule: { f: 1, l: 1, i: 1, c: 1, t: 1 } }, 'HashiApp.play(1, 0)', async h => {
    await h.p.waitForTimeout(600);
    const mv = await h.p.evaluate(() => { const B = HashiApp.board, P = B.puzzle, m = []; for (let e = 0; e < P.E; e++) for (let v = B.state.br[e]; v < P.sol[e]; v++) m.push([B.nodeXY(P.edges[e].a), B.nodeXY(P.edges[e].b)]); return m; });
    for (const [a, c] of mv) { await h.tap(a[0], a[1]); await h.p.waitForTimeout(50); await h.tap(c[0], c[1]); await h.p.waitForTimeout(90); } }),
  mathcross: { seed: { 'aicoding-mathcross': { set: { skin: 'paper', input: 'key', slots: true }, login, gift: 1, name: 'c' }, 'aicoding-mathcross-rules-seen': '1' }, url: 'puzzle/mathcross/?lang=ja',
    play: () => 'MathCross.startStage(0, 0)', card: '#ov:not([hidden]) #dlg', top: 'header.top, .top, .hdr, header', bar: '#play .pbar, #play .phead', band: '#play .ptray, #pad',
    async solve(h) { await h.p.waitForTimeout(800);
      const last = await h.p.evaluate(() => { const G = MathCross.G, E = MathCrossEngine, d = () => G.debug();
        for (let guard = 0; guard < 300; guard++) { const st = d(); const left = st.blanks.filter(v => st.cur[v] !== st.P.ans[v]); if (left.length <= 1) return left[0]; const hh = E.hint(st.P, st.cur.map((x, v) => st.P.given[v] == null ? x : null)); if (!hh) return -1; const v = hh.v, x = st.P.ans[v];
          if (d().sel !== v) document.querySelector(`.c.num[data-v="${v}"]`).click(); for (const ch of String(x)) document.querySelector(`#pad .tile[data-k="${ch}"]`).click(); } return -1; });
      const ans = await h.p.evaluate(v => String(MathCross.G.debug().P.ans[v]), last);
      await h.p.evaluate(v => document.querySelector(`.c.num[data-v="${v}"]`).click(), last); for (const ch of ans) await h.p.evaluate(ch => document.querySelector(`#pad .tile[data-k="${ch}"]`).click(), ch); } },
  sudoku: { seed: { 'mainichi-sudoku-v1': { prof: { name: 'T', icon: -1, ch: 3 }, pts: 5000, ptsAll: 9000, icons: {}, ch: { 3: 1 }, mig2: { at: 1, coins: 0, n: 0, rows: [], gift: -1, seen: 1 }, daily: {}, seenTut: 1, seenHelp: 1, gm: 'su', homeTab: 'daily', mt: 1, login, claim: {}, f10: 1, gift: 1 } },
    url: 'puzzle/sudoku/?debug=1#d/' + today + '/m', play: () => '0', card: '#mRes.on .sheet', top: 'header, .hdr', bar: '#game .gbar, .gbar', band: '#pad, .pad',
    async solve(h) { await h.p.waitForTimeout(1200); await h.p.evaluate(() => { const S = window.__sudoku, G = S.G; for (let i = 0; i < 81; i++) if (!G.grid[i]) S.setValue(i, G.sol[i]); }); } },
};

(async () => {
  const b = await chromium.launch(); const rows = [];
  for (const [g, G] of Object.entries(GAMES)) {
    if (only && !only.includes(g)) continue;
    for (const [sz, w, hgt, phone] of SIZES) {
      const ctx = await b.newContext(phone ? { viewport: { width: w, height: hgt }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: w, height: hgt } });
      const p = await ctx.newPage();
      await p.addInitScript(seed => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', 1); localStorage.setItem('aicoding-lang', 'ja'); for (const k in seed) localStorage.setItem(k, typeof seed[k] === 'string' ? seed[k] : JSON.stringify(seed[k])); }, G.seed);
      await p.goto(fixUrl(base + G.url), { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
      const tap = async (x, y) => { if (phone) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); };
      await p.evaluate(G.play()); await p.waitForTimeout(1200);
      await p.evaluate(() => { for (const q of ['#mw #mX', '#lvx .lvxgo', '#lvx button']) { const e = document.querySelector(q); if (e && e.offsetParent) e.click(); } }); await p.waitForTimeout(500);
      try { await G.solve({ p, tap }); } catch (e) { console.log(g, sz, 'solve', e.message.split('\n')[0]); }
      await p.waitForSelector(G.card, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(2200);
      const m = await p.evaluate(G0 => { const vis = e => { if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' ? r : null; };
        const card = vis(document.querySelector(G0.card)); if (!card) return null;
        // the header: the lowest bottom of visible bars spanning the top (common header, the game's bar) above the card's middle
        let top = 0; for (const q of [G0.top, G0.bar]) document.querySelectorAll(q).forEach(e => { const r = vis(e); if (r && r.top < innerHeight * .3 && r.left < innerWidth / 2 && r.right > innerWidth / 2 && r.bottom > top && r.bottom < innerHeight * .45) top = r.bottom; });
        let bot = innerHeight; document.querySelectorAll(G0.band).forEach(e => { const r = vis(e); if (r && r.top > innerHeight * .55 && r.left < innerWidth / 2 && r.right > innerWidth / 2 && r.top < bot) bot = r.top; });
        const cy = (card.top + card.bottom) / 2, cx = (card.left + card.right) / 2, ay = (top + bot) / 2;
        return { dy: Math.round((cy - ay) * 10) / 10, dx: Math.round((cx - innerWidth / 2) * 10) / 10, top: Math.round(top), bot: Math.round(bot), ct: Math.round(card.top), cb: Math.round(card.bottom), fills: card.height >= bot - top - 40 }; }, { card: G.card, top: G.top, bar: G.bar, band: G.band });
      const okk = m && Math.abs(m.dx) <= 2 && (Math.abs(m.dy) <= 2 || m.fills && m.ct >= m.top - 2 && m.cb <= m.bot + 2);
      rows.push([g, sz, m ? m.dx : '—', m ? m.dy : '—', m ? `${m.top}–${m.bot}` : '—', m ? `${m.ct}–${m.cb}` : '—', okk ? 'OK' : 'NG']);
      console.log(rows[rows.length - 1].join('\t'));
      if (shots) await p.screenshot({ path: path.join(shots, `${g}-${sz.replace(/[ ×]/g, '_')}.png`) });
      await ctx.close();
    }
  }
  await b.close();
  const bad = rows.filter(r => r[6] !== 'OK').length; console.log(`clear-center: ${rows.length - bad} OK, ${bad} NG`); process.exit(bad ? 1 : 0);
})();
