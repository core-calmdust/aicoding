// GHOST TRAIN (NEOGEO): the set pieces a ride passes (bitbox/games/ghost/scenery.js, stages 7 and 9-16): the three
// ruins of a stage, drawn by the browser's own code, as one more layer (layer.c: between the far strip and the near
// strip, or in front of the near strip for the themes whose pieces are 'mid').
// All three of a stage cross at the same rate p, so they make one strip: piece i stands in it where it is on the screen
// when the camera is at x 0 (scenery.js place(): 160 - w / 2 + (at × run - 60) × p), and the layer scrolls at p. The
// piece with `stay` stops at that screen x: by then the others are long gone, so the layer stops (pomax).
// What moves on a piece (live, under: lamps, swings, smoke, sparks) is drawn phase by phase on a clock of its own (nph
// phases of step frames, like tools/ngamb.js): the browser's motions are set to go round a whole number of times in
// the clock's period (their speeds change by a few %), so that it loops without a jump.
//   const S = await require('./ngsc.js').bake(p, th) -> null, or { ims: [phase pictures], step, nph, ox, oy, pomax, pp, mid }
'use strict';
const { px } = require('./page.js');

// the clock of each theme (frames): a multiple of the blinks' and the sparks' own cycles where it can be
const PER = { clock: 360, grave: 480, halls: 360 }, STEP = 6;   // (halls: the fireplace's embers rise on 120)

async function bake(p, th) {
  const r = await p.evaluate(([th, P, STEP]) => {
    const T = window.__GT, G = BBX.game, ST = window.GhostStages, D = BB.D;
    const si = ST.DEFS.findIndex(d => d.theme === th); if (si < 0) return null;
    // the helpers scenery.js is made with (the game's own): taken as the game makes it
    if (!window.__SCH) { const o = window.GhostScenery; window.GhostScenery = h => (window.__SCH = h, o(h)); G.scenery = null;
      G.newGame('normal'); G.S.stage = si; G.loadStage(true); const [c, g] = T.canvas(320, 240); G.drawWorld(g); window.GhostScenery = o; }
    // the source with its motions on the clock
    if (!window.__SCSRC) { const x = new XMLHttpRequest(); x.open('GET', [...document.scripts].find(s => /scenery\.js/.test(s.src)).src, false); x.send(); window.__SCSRC = x.responseText; }
    let src = window.__SCSRC; const pats = [
      [/Math\.sin\(f \/ (\d+)([ )])/g, 'Math.sin(__SCW(f, $1)$2'],                             // a swing: whole turns in the period
      [/\(f \/ (\d+)\) % \(Math\.PI \* 2\)/g, '__SCW(f, $1) % (Math.PI * 2)'],                    // a lamp going round
      [/\(f \* ([\d.]+) \+ ([^)]*)\) % (\d+)/g, '(__SCC(f, $1, $3) + $2) % $3'],                  // a drift that starts over every M px
      [/a = f \* 0\.4;/g, 'a = __SCC(f, 0.12, 2.0943951);'],                                       // the anemometer (3 cups): slower, or the clock's steps would freeze it
      [/const t = f \/ 300, hs = \[\];/, 'const t = __SCC(f, 1 / 300, Math.PI / 5), hs = [];'],   // the carousel: whole horses' steps in the period,
      [/if \(i === 6\) continue; /, ''],                                                          // and all ten horses (a gap would jump)
      [/  PIECES,\n\};/, '  PIECES, fogBand, FOG,\n};'],                                         // the mist at the pieces' feet (drawn still: see below)
    ];
    for (const [a, b] of pats) { if (src.search(a) < 0) throw new Error('ngsc: scenery.js no longer has ' + a); src = src.replace(a, b); }
    window.__SCW = (f, N) => f * 2 * Math.PI * Math.max(1, Math.round(P / (2 * Math.PI * N))) / P;
    window.__SCC = (f, C, M) => f * M * Math.max(1, Math.round(P * C / M)) / P;
    const keep = window.GhostScenery; (0, eval)(src); const SC = window.GhostScenery(window.__SCH); window.GhostScenery = keep;
    const PC = SC.PIECES[th]; if (!PC) return null;
    G.newGame('normal'); G.S.stage = si; G.loadStage(true);
    const L = G.L, run = L.bossX || L.goal || 3000, its = PC.items, p0 = its[0].p;
    if (its.some(it => it.p !== p0)) throw new Error('ngsc: ' + th + ': pieces at different rates');
    // (FE: the mist's feathered ends past each piece's sides)
    const FE = 34, X = its.map(it => Math.round(320 / 2 - it.w / 2 + (it.at * run - 60) * it.p)), x0 = Math.min(...X) - FE, y0 = Math.min(...its.map(it => it.dy - it.h));
    const W = Math.ceil((Math.max(...its.map((it, i) => X[i] + it.w)) + FE - x0) / 16) * 16, H = Math.max(...its.map(it => it.dy)) - y0;
    // the stay: the camera x where that piece reaches its stop, and every other piece is off the screen by then
    let pomax = 32767;
    its.forEach((it, i) => { if (it.stay == null) return; const ox = X[i] - it.stay; pomax = ox - x0;
      its.forEach((o, j) => { if (j !== i && X[j] - ox + o.w > 0 && X[j] - ox < 320) throw new Error('ngsc: ' + th + ': piece ' + j + ' still on the screen at the stay'); }); });
    const baked = its.map(it => { const [c, g] = T.canvas(it.w, it.h), o = D.use(g); it.bake(g); D.use(o); return c; });
    const nph = P / STEP, ims = [];
    for (let k = 0; k < nph; k++) {
      const f = k * STEP, [c, g] = T.canvas(W, H);
      its.forEach((it, i) => { const x = X[i] - x0, y = it.dy - it.h - y0; if (it.under) it.under(g, x, y, f); g.drawImage(baked[i], x, y); if (it.live) it.live(g, x, y, f);
        // the mist (scenery.js fogBand), still: its banks drift a few px a second in the browser, and drawn phase by phase
        // they would make the whole foot of each piece new pictures in every phase (tens of thousands of tiles)
        SC.fogBand(g, x, y, it, SC.FOG[th], PC.layer === 'mid' && (th === 'attic' ? 'side' : 'open'), 0, i); });
      ims.push(c);
    }
    window.__scp = ims;
    return { nph, step: STEP, ox: -x0, oy: y0, pomax, pp: Math.round(p0 * 100), mid: PC.layer === 'mid' ? 1 : 0 };
  }, [th, PER[th] || 384, STEP]);
  if (!r) return null;
  r.ims = []; for (let k = 0; k < r.nph; k++) r.ims.push(await px(p, `__scp[${k}]`));
  await p.evaluate(() => { window.__scp = null; });
  return r;
}
module.exports = { bake };
