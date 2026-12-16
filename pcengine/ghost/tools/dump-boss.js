// GHOST TRAIN (PC Engine): the bosses' pictures, drawn by the browser version's own code (game.js drawMidnight …) and
// read back as palette letters, for tools/boss.py (build/art/boss.json). Each boss is drawn in its poses (its states and
// the steps of its sway, frame = step × 8) at the same place on a clear canvas; its dark aura (a soft haze) is left out,
// and so are the juggled balls and the wind-up (sprites of their own). The bar of its strength (bossBar) full and empty.
//   node pcengine/ghost/tools/dump-boss.js
'use strict';
const fs = require('fs'), path = require('path');
const { open } = require('./page.js');
const OUT = path.join(__dirname, '../build/art'); fs.mkdirSync(OUT, { recursive: true });
// boss: canvas w, h, the anchor (x, y) the browser draws it at, its poses [name, B, frame], its bar's name
const BOSSES = {
  ring: { w: 128, h: 192, x: 64, y: 72, name: 'MR. MIDNIGHT', poses: [] },
};
for (let a = 0; a < 8; a++) BOSSES.ring.poses.push([`c${a}`, { st: 'closed', t: 0 }, a * 8]);
for (const o of [3, 7]) BOSSES.ring.poses.push([`r${o}`, { st: 'open', t: o }, 0]);   // (the hat going up)
for (let a = 0; a < 8; a++) BOSSES.ring.poses.push([`o${a}`, { st: 'open', t: 20 }, a * 8]);
// KING CUCKOO: the house with its door and its dial, its ring of glow and the tops of its chains (to 2 px over a
// weight's cap at its highest: wy 66; drawCuckoo with its other parts left out: page.js GhostOff; they are
// sprites of their own, tools/dump-shots.js). Its eyes calm or angry; on the hour the cuckoo out (out 2 .. 14: t = 8 + out
// / 2) with its beak shut or open (frame bit 2). (The frame is picked so the house does not shake: chime's wobble 0.)
BOSSES.clock = { w: 128, h: 112, x: 64, y: 36, name: 'KING CUCKOO', off: { wy: 66, cone: 1, rod: 1, glow: 1, bob: 1, twinkle: 1, dancers: 1, mhand: 1, hhand: 1 }, poses: [] };
{ const fr = (op) => { for (let f = 0; ; f++) if (((f >> 2) & 1) === op && Math.round(Math.sin(f / 2)) === 0) return f; };
  BOSSES.clock.poses.push(['calm', { st: 'swing', t: 0, hp: 10, max: 10 }, 0], ['angry', { st: 'swing', t: 0, hp: 1, max: 10 }, 0]);
  for (let out = 2; out <= 14; out += 2) for (const op of [0, 1]) BOSSES.clock.poses.push([`out${out}${op}`, { st: 'chime', t: 8 + out / 2, hp: 10, max: 10 }, fr(op)]); }
(async () => {
  const P = await open();
  const r = await P.pg.evaluate((BOSSES) => {
    const G = BBX.game, S0 = G.S, inv = {};
    for (const k in BB.PAL) inv[parseInt(BB.PAL[k].slice(1, 7), 16)] = k;
    const read = (g, w, h) => { const d = g.getImageData(0, 0, w, h).data, rows = []; let bad = 0;
      for (let y = 0; y < h; y++) { let s = ''; for (let x = 0; x < w; x++) { const p = (y * w + x) * 4; const c = d[p + 3] < 128 ? '.' : inv[(d[p] << 16) | (d[p + 1] << 8) | d[p + 2]]; if (!c) bad++; s += c || '?'; } rows.push(s); }
      return { rows, bad }; };
    const out = {};
    for (const k in BOSSES) {
      const Bd = BOSSES[k], o = { poses: {}, w: Bd.w, h: Bd.h, x: Bd.x, y: Bd.y, bad: 0 };
      for (const [nm, b, f] of Bd.poses) {
        const c = document.createElement('canvas'); c.width = Bd.w; c.height = Bd.h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
        const di = g.drawImage.bind(g); g.drawImage = (im, ...a) => { if (im.width === 64 && im.height === 64) return; di(im, ...a); };   // (the aura: glow sprites)
        G.S = { cam: { x: 0, y: 0 }, frame: f, gm: 'normal', shots: [{ k: 'ball' }] };   // (a ball out: no juggling)
        const B = Object.assign({ wind: 0, dead: 0, hit: 0 }, b);
        const D0 = BB.D.use(g);
        window.GhostOff = Bd.off || null;
        try {
          if (k === 'ring') G.drawMidnight(g, Bd.x, Bd.y, B, B.st === 'open', G.ringOpen(B), 0);
          else if (k === 'clock') { B.sx = Bd.x; B.sy = Bd.y; B.pa = 0; G.drawCuckoo(g, Bd.x, Bd.y, B, 0); }
        } finally { BB.D.use(D0); G.S = S0; window.GhostOff = null; }
        const rd = read(g, Bd.w, Bd.h); o.poses[nm] = rd.rows; o.bad += rd.bad;
      }
      // the bar: full and empty (bossBar at (8, 4) of the world: here at (0, 0) of a 128 × 16 canvas)
      o.bar = [1, 0].map((v) => { const c = document.createElement('canvas'); c.width = 128; c.height = 16; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
        const D0 = BB.D.use(g); try { g.translate(-8, -4); G.S = { cam: { x: 0, y: 0 }, frame: 0 }; G.bossBar(Bd.name, v); } finally { BB.D.use(D0); G.S = S0; }
        const rd = read(g, 128, 16); o.bad += rd.bad; return rd.rows; });
      out[k] = o;
    }
    return out;
  }, BOSSES);
  for (const k in r) if (r[k].bad) console.log('off-palette pixels in', k, r[k].bad);
  fs.writeFileSync(path.join(OUT, 'boss.json'), JSON.stringify(r));
  console.log('bosses', Object.keys(r).map((k) => k + ' ' + Object.keys(r[k].poses).length).join(', '));
  await P.close();
})();
