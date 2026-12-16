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
// THUNDERHEAD: the cloud with its face, drifting (its eyes to the left or the right of it, or blinking) and charging (the
// rent with the heart's glow open under it; the heart and its rays: a block of their own, tools/dump-shots.js); its
// rain, the lightning flickering in it and the strikes: sprites of their own. (Frame 0: the glows at their middle size.)
// Its glows are translucent: drawn alone over black and laid over the cloud dithered (4 × 4), in their own colours.
BOSSES.storm = { w: 136, h: 88, x: 68, y: 26, name: 'THUNDERHEAD', off: { rain: 1, flick: 1, hdisc: 1, rays: 1, hglow: 1, mglow: 1 }, under: { rain: 1, flick: 1, hdisc: 1, rays: 1, body: 1 }, poses: [
  ['l', { st: 'drift' }, 10, -1], ['r', { st: 'drift' }, 10, 1], ['blink', { st: 'drift' }, 0, 1], ['cl', { st: 'charge' }, 0, -1], ['cr', { st: 'charge' }, 0, 1]] };
// THE MANOR: the house alone (page.js GhostOff body: its windows' insides but shut and unlit, its mouth, the pupil and the red ring of its
// eye, the wheels' spokes, the vane, the smoke, the dust and the hint are sprites of their own, tools/dump-shots.js): its
// roof's bob (wob −1.5 … 1.5 by 0.75), its door's eye open, and as it falls its walls sinking (fx 1/8 … 7/8; it fades as
// they go, bossv.c blinks it out)
BOSSES.manor = { w: 128, h: 144, x: 12, y: 18, name: 'THE MANOR', snap: 1, poses: [] };
for (let wi = 0; wi < 5; wi++) BOSSES.manor.poses.push([`w${wi}`, { st: 'win' }, 0, 0, { body: 1, wob: (wi - 2) * 0.75, wlit: -1 }]);
BOSSES.manor.poses.push(['e', { st: 'door', t: 50 }, 0, 0, { body: 1, wob: 0, wlit: -1 }]);
for (let d = 1; d <= 7; d++) BOSSES.manor.poses.push([`d${d}`, { st: 'door', t: 50, dead: 1, t2: d * 10 }, 0, 0, { body: 1, wob: 0, wlit: -1 }]);
(async () => {
  const P = await open();
  const r = await P.pg.evaluate((BOSSES) => {
    const G = BBX.game, S0 = G.S, inv = {};
    for (const k in BB.PAL) inv[parseInt(BB.PAL[k].slice(1, 7), 16)] = k;
    const near = (r, gg, bb) => { let best = '?', bd = 1e9; for (const k in BB.PAL) { const v = parseInt(BB.PAL[k].slice(1, 7), 16), e = ((v >> 16) - r) ** 2 + (((v >> 8) & 255) - gg) ** 2 + ((v & 255) - bb) ** 2; if (e < bd) { bd = e; best = k; } } return best; };
    // (a pixel a translucent glow or haze has blended: the palette colour nearest to it; only THUNDERHEAD has them)
    const read = (g, w, h, snap) => { const d = g.getImageData(0, 0, w, h).data, rows = []; let bad = 0;
      for (let y = 0; y < h; y++) { let s = ''; for (let x = 0; x < w; x++) { const p = (y * w + x) * 4; const c = d[p + 3] < 128 ? '.' : inv[(d[p] << 16) | (d[p + 1] << 8) | d[p + 2]] || (snap ? near(d[p], d[p + 1], d[p + 2]) : null); if (!c) bad++; s += c || '?'; } rows.push(s); }
      return { rows, bad }; };
    const out = {};
    for (const k in BOSSES) {
      const Bd = BOSSES[k], o = { poses: {}, w: Bd.w, h: Bd.h, x: Bd.x, y: Bd.y, bad: 0 };
      for (const [nm, b, f, look, off] of Bd.poses) {
        const c = document.createElement('canvas'); c.width = Bd.w; c.height = Bd.h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
        const di = g.drawImage.bind(g); if (!Bd.under) g.drawImage = (im, ...a) => { if (im.width === 64 && im.height === 64) return; di(im, ...a); };   // (the aura: glow sprites; THUNDERHEAD's glows are kept)
        G.S = { cam: { x: 0, y: 0 }, frame: f, gm: 'normal', shots: [{ k: 'ball' }] };   // (a ball out: no juggling)
        const B = Object.assign({ wind: 0, dead: 0, hit: 0 }, b);
        const D0 = BB.D.use(g);
        window.GhostOff = off || Bd.off || null;
        try {
          if (k === 'ring') G.drawMidnight(g, Bd.x, Bd.y, B, B.st === 'open', G.ringOpen(B), 0);
          else if (k === 'clock') { B.sx = Bd.x; B.sy = Bd.y; B.pa = 0; G.drawCuckoo(g, Bd.x, Bd.y, B, 0); }
          else if (k === 'manor') { Object.assign(B, { k: 'manor', sx: Bd.x, sy: 0, my: Bd.y, hp: 3, max: 3, core: 10, coreMax: 10, win: [1, 1, 1], wo: -1, wcap: [0, 0, 0], open: 0, fw: 0, fn: 0 });
            G.S.boss = B; G.S.mode = 'play'; G.S.C = { x: 0 }; const bb = G.bossBar; G.bossBar = () => {}; try { G.drawBoss(g); } finally { G.bossBar = bb; } }
          else if (k === 'storm') { G.S.C = { x: Bd.x + look * 50 }; B.strikes = []; B.cyc = 0; G.drawThunder(g, Bd.x, Bd.y, B, 0); }
        } finally { BB.D.use(D0); G.S = S0; window.GhostOff = null; }
        const rd = read(g, Bd.w, Bd.h, !!(Bd.under || Bd.snap)); o.poses[nm] = rd.rows; o.bad += rd.bad;
        if (Bd.under && b.st === 'charge') {   // (the glows alone over black, dithered over the cloud)
          const c2 = document.createElement('canvas'); c2.width = Bd.w; c2.height = Bd.h; const g2 = c2.getContext('2d'); g2.imageSmoothingEnabled = false;
          g2.fillStyle = '#000'; g2.fillRect(0, 0, Bd.w, Bd.h);
          G.S = { cam: { x: 0, y: 0 }, frame: f, gm: 'normal', C: { x: Bd.x + look * 50 } }; const D1 = BB.D.use(g2); window.GhostOff = Bd.under;
          try { G.drawThunder(g2, Bd.x, Bd.y, Object.assign({ wind: 0, dead: 0, hit: 0, strikes: [], cyc: 0 }, b), 0); } finally { BB.D.use(D1); G.S = S0; window.GhostOff = null; }
          const d = g2.getImageData(0, 0, Bd.w, Bd.h).data, BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], M = parseInt(BB.PAL['m'].slice(1, 3), 16);
          for (let yy = 0; yy < Bd.h; yy++) { const row = rd.rows[yy].split('');
            for (let xx = 0; xx < Bd.w; xx++) { const p = (yy * Bd.w + xx) * 4, m = Math.max(d[p], d[p + 1], d[p + 2]), a0 = Math.min(1, m / M), a = row[xx] === '.' ? a0 : a0 * a0 * 0.7;   // (over the cloud fainter: 'screen' lightens a light colour less)
              if (a > 0.06 && a * 16 > BY[((yy & 3) << 2) | (xx & 3)] + 0.5) { const q = 255 / Math.max(1, m); row[xx] = near(Math.min(255, d[p] * q), Math.min(255, d[p + 1] * q), Math.min(255, d[p + 2] * q)); } }
            o.poses[nm][yy] = row.join(''); }
        }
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
