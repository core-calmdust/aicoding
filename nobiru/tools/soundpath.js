#!/usr/bin/env node
/* にょろろんアナゴン — the sounds reach the speakers (2026-12-06 ユーザー「サウンドが聞こえない？」). On an iPhone 13 emulation, every
   connect() is recorded; after real touches each step's oscillators must have a path to the context's destination, the context must be
   running, and the step sounds must keep coming after the context is rebuilt (what iPhone does after the page lost focus).
   node nobiru/tools/soundpath.js */
'use strict';
const W = require('./pw.js');
(async () => { const b = await W.browser(); let bad = 0; const chk = (c, m) => { console.log((c ? 'OK  ' : 'NG! ') + m); if (!c) bad++; };
  try { const ctx = await W.context(b, Object.assign({}, W.devices['iPhone 13'])); const pg = await ctx.newPage(); pg.on('pageerror', e => { bad++; console.log('JS', e.message); });
    await pg.addInitScript(() => {
      const d = (x => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'))(new Date());
      localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'x', gift: 1, migSeen: 1, auto: 0, snd: true, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: d, n: 1 } }));
      const E = new Map(); window.__E = E; window.__osc = [];
      const c0 = AudioNode.prototype.connect; AudioNode.prototype.connect = function (n, ...a) { if (!E.has(this)) E.set(this, new Set()); E.get(this).add(n); return c0.call(this, n, ...a); };
      const o0 = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { const o = o0.call(this); window.__osc.push(o); return o; };
      window.__reach = n => { const seen = new Set(), st = [n]; while (st.length) { const x = st.pop(); if (x instanceof AudioDestinationNode) return true; if (seen.has(x)) continue; seen.add(x); const s = E.get(x); if (s) s.forEach(y => { if (y instanceof AudioNode) st.push(y); }); } return false; };
    });
    await pg.goto(W.BASE + 'nobiru/?mock=1&stage=3-5', { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 }); await pg.waitForTimeout(1200);
    const geo = await pg.evaluate(() => { const B = NobiApp.board, m = B.metrics, r = document.getElementById('pBoardWrap').getBoundingClientRect(); return { x: r.left + m.x0, y: r.top + m.y0, cs: m.cs, sol: B.puzzle.sol, w: B.puzzle.w }; });
    const at = c => [geo.x + (c % geo.w + .5) * geo.cs, geo.y + (Math.floor(c / geo.w) + .5) * geo.cs];
    const steps = async (from, n) => { for (let i = from; i < from + n; i++) { const [x, y] = at(geo.sol[i]); await pg.touchscreen.tap(x, y); await pg.waitForTimeout(90); if (process.env.DBG) console.log(i, await pg.evaluate(() => [NobiApp.board.state.path.length, !document.getElementById('mw').hidden, document.body.dataset.screen])); } };
    const probe = () => pg.evaluate(() => { const o = window.__osc, r = o.filter(x => window.__reach(x)); return { state: NobiSound.state || 'n/a', osc: o.length, reach: r.length, len: NobiApp.board.state.path.length, ctxs: new Set(o.map(x => x.context)).size }; });
    await steps(1, 6); let p = await probe();
    chk(p.state === 'running' || p.state === 'n/a', `the context is running after a touch (${p.state})`); chk(p.osc > 6 && p.reach === p.osc, `each step's oscillators reach the speakers (${p.reach}/${p.osc})`);
    const before = p.osc; await pg.evaluate(() => NobiSound._rebuild());   /* (what iPhone does on the next touch after the page lost focus: a new context, its clock from 0) */ await pg.waitForTimeout(400); await steps(7, 6); p = await probe();
    chk(p.state === 'running' || p.state === 'n/a', `after a rebuild the new context runs (${p.state})`); chk(p.osc - before >= 6 * 3, `steps keep sounding after the rebuild (+${p.osc - before} oscillators for 6 steps; path ${p.len}, contexts ${p.ctxs})`);
    chk(p.reach >= p.osc - 0, `all reach the speakers (${p.reach}/${p.osc})`);
    for (let i = 0; i < 4; i++) await pg.tap('#cUndo'); await pg.waitForTimeout(300); const q = await probe(); chk(q.osc > p.osc, `the step back sounds (+${q.osc - p.osc})`);
  } finally { await b.close(); } console.log(bad ? `soundpath: ${bad} NG` : 'soundpath: all OK'); process.exit(bad ? 1 : 0); })();
