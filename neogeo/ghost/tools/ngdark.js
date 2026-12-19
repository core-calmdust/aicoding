// GHOST TRAIN (NEOGEO): the dark stages' light (game.js drawDark), as stamps for the fix layer (src/dark.c).
// The browser lays a sheet of black (86 %) over the play and cuts soft holes in it ('destination-out'): round pools of
// light (the cart's lamp, the checkpoints, a glow round each ghost), the headlamp's wedges, the flashlight's cone, the
// attic's windows. Here the browser does exactly that, one light at a time, on a sheet of full black, and what is left
// of the black over each 8×8 cell of the fix layer is kept: a stamp of how much each light lets through, cell by cell,
// as -log2 × 32 (so that lights that overlap add up). Each stamp is made at 2×2 places inside a cell (0 or 4 px) so
// that the light moves in 4 px steps. The ROM adds the stamps of a frame and turns the sum into one of 17 dithers.
//   node neogeo/ghost/tools/ngdark.js   -> data/dkdata.c, data/dkdata.h
'use strict';
const fs = require('fs'), path = require('path');
const { open } = require('./page.js');
const OUT = path.join(__dirname, '../data');

function pageStamps() {
  const GT = window.__GT, G = BBX.game, W = 512, A0 = 256;   // the anchor at (256 + sub, 256 + sub), a cell corner
  const [c, d] = GT.canvas(W, W);
  const glowSpr = GT.glowSpr;
  const out = [];
  // one stamp: fn draws its holes round the anchor (0, 0)
  const stamp = (name, fn) => {
    for (const sy of [0, 4]) for (const sx of [0, 4]) {
      d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.globalAlpha = 1; d.clearRect(0, 0, W, W);
      d.fillStyle = '#000'; d.fillRect(0, 0, W, W);
      d.globalCompositeOperation = 'destination-out'; d.imageSmoothingEnabled = true;
      d.setTransform(1, 0, 0, 1, A0 + sx, A0 + sy); fn(d); d.setTransform(1, 0, 0, 1, 0, 0);
      const px = d.getImageData(0, 0, W, W).data, rows = [];
      for (let r = 0; r < W / 8; r++) { let row = null;
        for (let cc = 0; cc < W / 8; cc++) {
          let s = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) s += px[((r * 8 + y) * W + cc * 8 + x) * 4 + 3];
          const t = s / 64 / 255, L = Math.min(255, Math.round(-Math.log2(Math.max(t, 1 / 4096)) * 32));
          if (L > 0) { if (!row) row = { dr: r - A0 / 8, cells: [] }; row.cells.push([cc - A0 / 8, L]); }
        }
        if (row) rows.push(row);
      }
      out.push({ name, sx, sy, rows });
    }
  };
  const hole = (d, x, y, r, a) => { d.globalAlpha = a; const R2 = r * 1.35; d.drawImage(glowSpr('7'), x - R2, y - R2, R2 * 2, R2 * 2); };
  const wedge = (d, x0, y0, pts, a) => { const [xe, ye] = pts[pts.length >> 1], gr = d.createLinearGradient(x0, y0, xe, ye); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.globalAlpha = a; d.beginPath(); d.moveTo(x0, y0); for (const q of pts) d.lineTo(q[0], q[1]); d.closePath(); d.fill(); };
  // the cart (anchor: the cart's x, y): its pool of light and the headlamp's three wedges
  stamp('cart', d => { hole(d, 0, -14, 20, 0.85); const hx = 16, hy = -6; for (const [l, w, a] of [[104, 0.26, 0.25], [96, 0.2, 0.3], [70, 0.14, 0.45]]) wedge(d, hx, hy, [[hx + l, hy - l * w], [hx + l, hy + l * w * 0.3], [hx + l, hy + l * w * 1.6]], a); });
  // round holes (anchor: the middle)
  stamp('ghost', d => hole(d, 0, 0, 9, 0.45));
  stamp('peek', d => hole(d, 0, 0, 9, 0.7));
  stamp('peeke', d => hole(d, 0, -1, 4, 0.8));
  // a far ghost's glow, fading with its distance from the cart's light (game.js drawDark DARK.far: smoothstep 1 → 0 from
  // 88 to 144 px). The fix layer's dark is a cell black or clear (13 of 16 is black), so a fainter hole would clear the
  // same cells: the fade is the hole's size instead, the whole one nearer than 104 px, then (to 124 px) only the 2 cells
  // over its middle (the column it is in: the ghost half seen), none beyond. Those 2 cells are put below, not drawn
  stamp('ghostm', d => {});
  stamp('peekm', d => {});
  stamp('shot', d => hole(d, 0, 0, 6, 0.6));
  stamp('bat', d => hole(d, 0, 0, 8, 0.6));
  stamp('gap', d => hole(d, 1, -24, 16, 0.7));                               // (anchor: the lamp's post on the rail)
  stamp('cp', d => { hole(d, 1, -34, 24, 0.75); hole(d, 1, -34, 14, 0.9); });   // (anchor: the checkpoint on the rail)
  // the attic's round window and the moonlight slanting down from it (anchor: the window's middle)
  stamp('win', d => { const x = 0, y = 0; hole(d, x, y, 22, 0.8);
    for (const [k, a] of [[0, 0.3], [5, 0.15]]) { const gr = d.createLinearGradient(0, y + 12, 0, y + 126); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0.15)'); d.fillStyle = gr; d.globalAlpha = a; d.beginPath(); d.moveTo(x - 14 - k, y + 12); d.lineTo(x + 14 + k, y + 12); d.lineTo(x + 14 - 110 * 0.35 + 44 + k * 2, y + 126); d.lineTo(x - 14 - 110 * 0.35 - k * 2, y + 126); d.closePath(); d.fill(); } });
  // the flashlight's cone (anchor: the lamp), for the battery in 10 steps and the aim in 27, as the beam sprites
  const o = {};
  for (let b = 0; b < 10; b++) for (let q = 0; q <= 26; q++) {
    const bat = 5 + b * 10, a = -0.72 + q * 0.04, len = 40 + bat * 0.9, h = (10 + bat * 0.08) * Math.PI / 180;
    stamp('beam', d => {
      const bf = G.beamPix.call(o, 160, 120, a, len, h, 0.96, bat < 25, true, 240);
      d.globalAlpha = 1; if (bf.w && bf.h) d.drawImage(o._hc[0], bf.x, bf.y, bf.w, bf.h, bf.x - 160, bf.y - 120, bf.w, bf.h);
    });
  }
  return out;
}

(async () => {
  const { p, errs, close } = await open();
  await p.evaluate(() => { if (!window.__GT.glowSpr) throw new Error('page.js: glowSpr not handed out'); });
  const S = await p.evaluate(pageStamps);
  for (const s of S) if (s.name === 'ghostm' || s.name === 'peekm') s.rows = [{ dr: -1, cells: [[0, 64]] }, { dr: 0, cells: [[0, 64]] }];
  if (errs.length) throw new Error(errs.join('\n'));
  await close();
  // the stamps: a byte stream each (rows: dr, dc0, n, n values), in the order dark.c names them
  const bytes = [], offs = [], names = []; let maxw = 0;
  for (const s of S) {
    offs.push(bytes.length); if (s.sx === 0 && s.sy === 0 && !names.includes(s.name)) names.push(s.name);
    // a row's cells in runs (a run of the cells from its first to its last, zeros between kept)
    const rows = []; for (const r of s.rows) { const c0 = r.cells[0][0], c1 = r.cells[r.cells.length - 1][0], v = new Array(c1 - c0 + 1).fill(0); for (const [cc, L] of r.cells) v[cc - c0] = L; rows.push([r.dr, c0, v]); maxw = Math.max(maxw, v.length); }
    bytes.push(rows.length); for (const [dr, c0, v] of rows) { bytes.push(dr & 255, c0 & 255, v.length, ...v); }
  }
  // the level (0..16 of black) for a sum of L, for each strength of the dark (the attic's lightning thins it)
  const BASE = [0.86, 0.6, 0.35, 0.1], LVL = [];
  // (no see-through dither, ngart.js FIX_DARK: a cell is black from step 13 or clear, so the levels are only 0 and 16
  // and a cell is written to the fix layer only when it turns, not at every step of its light)
  for (const b of BASE) for (let L = 0; L < 256; L++) LVL.push(Math.round(16 * b * Math.pow(2, -L / 32)) >= 13 ? 16 : 0);
  let c = '/* GHOST TRAIN (NEOGEO) — the dark stages\' light, made by tools/ngdark.js from the browser version\'s drawDark. */\n#include "dkdata.h"\n';
  c += `const u8 DK_DATA[${bytes.length}] = {${bytes.join(',')}};\n`;
  c += `const u32 DK_OFF[${offs.length}] = {${offs.join(',')}};\n`;
  c += `const u8 DK_LVL[${LVL.length}] = {${LVL.join(',')}};\n`;
  let h = '#ifndef DKDATA_H\n#define DKDATA_H\n#include "md.h"\n/* stamps: DK_<name> + sub (0..3: x 0/4 + 2 × y 0/4); the beam: DK_BEAM + (b · 27 + q) · 4 + sub */\n';
  let k = 0; for (const n of names) { h += `#define DK_${n.toUpperCase()} ${k}\n`; k += n === 'beam' ? 270 * 4 : 4; }
  h += `extern const u8 DK_DATA[]; extern const u32 DK_OFF[]; extern const u8 DK_LVL[4 * 256];\n#endif\n`;
  fs.writeFileSync(path.join(OUT, 'dkdata.c'), c); fs.writeFileSync(path.join(OUT, 'dkdata.h'), h);
  console.log('dark stamps', S.length, 'bytes', bytes.length, 'widest row', maxw);
})().catch(e => { console.error(e); process.exit(1); });
