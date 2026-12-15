// GHOST TRAIN (NEOGEO): the stages' backdrops, drawn by the browser version (bakeTheme, drawRail) and cut into layers
// of 16 px sprite columns:
//   farsky  the sky with the far strip over it (640 wide, scrolls at the far strip's 0.15): the NEOGEO shows 96 sprites
//           on a line, so the fixed sky cannot be a layer of its own under three scrolling ones. Its big lights (the moon
//           and its halo) stay put as a picture of their own (sky objects), the stars drift with the far strip.
//   mid     the near strip (640 wide, 0.35)
//   rails   each course's track, trestles, ground and signs, the whole length (1.0)
// Every column keeps only the tiles from its first to its last drawn one.
//   const B = await require('./ngbg.js').bake(p, th, courses)   -> { farsky, mid, moon, rails: [per course] } (RGBA)
'use strict';
const { px } = require('./page.js');

// a picture's 16 px columns: [{ r0, rows: [rgba tile] }] (tiles as 1024-byte RGBA)
function columns(im, x0, w) {
  const cols = [], th = Math.ceil(im.h / 16);
  for (let c = 0; c < Math.ceil(w / 16); c++) {
    const ts = [];
    for (let r = 0; r < th; r++) {
      const t = Buffer.alloc(1024); let any = false;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const sx = x0 + c * 16 + x, sy = r * 16 + y; if (sx < 0 || sy >= im.h || sx >= im.w) continue;
        const o = (sy * im.w + sx) * 4, d = (y * 16 + x) * 4;
        if (im.d[o + 3]) { t[d] = im.d[o]; t[d + 1] = im.d[o + 1]; t[d + 2] = im.d[o + 2]; t[d + 3] = im.d[o + 3]; any = true; }
      }
      ts.push(any ? t : null);
    }
    let a = 0, b = ts.length; while (a < b && !ts[a]) a++; while (b > a && !ts[b - 1]) b--;
    cols.push({ r0: a, rows: ts.slice(a, b) });
  }
  return cols;
}

async function bake(p, th) {
  await p.evaluate(th => {
    const T = window.__GT, B = T.bakeTheme(th); window.__NOMOON = 1; const N = T.bakeTheme(th); window.__NOMOON = 0;
    const [fs, g] = T.canvas(640, 240);   // farsky: the sky (without its moon) tiled twice, the far strip over it, in the far strip's rows
    for (const x of [0, 320]) g.drawImage(N.sky, x, 14);
    g.drawImage(N.sky, 0, 0, 1, 1, 0, 0, 640, 14);   // (above the sky: its top colour; a row stretched down would draw its stars as streaks)
    g.drawImage(B.far, 0, 0);
    // the moon: where the sky with it differs from the sky without (in the sky's own rows)
    const a = B.sky.getContext('2d').getImageData(0, 0, 320, 240).data, b = N.sky.getContext('2d').getImageData(0, 0, 320, 240).data;
    const [mc, mg] = T.canvas(320, 240), md = mg.createImageData(320, 240);
    let x0 = 320, y0 = 240, x1 = -1, y1 = -1;
    for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) {
      md.data[i] = a[i]; md.data[i + 1] = a[i + 1]; md.data[i + 2] = a[i + 2]; md.data[i + 3] = 255;
      const p = i >> 2, x = p % 320, y = (p / 320) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    // Round the moon the sky stays still (the moon's own rows: what crosses it, rings of haze about it): there the
    // layer is the whole sky as drawn, not only where the moon changed it, so that what the farsky layer has there
    // (drifting with the far strip) never shows through it. Only down to where the far strip may reach (its top row,
    // less 14 for where it is drawn and 16 for its own slower slide down as the camera goes up).
    if (x1 >= 0) {
      const fd = B.far.getContext('2d').getImageData(0, 0, B.far.width, B.far.height).data; let ft = B.far.height;
      for (let i = 3; i < fd.length; i += 4) if (fd[i]) { ft = (i >> 2) / B.far.width | 0; break; }
      const m = 24, px0 = Math.max(0, x0 - m), px1 = Math.min(319, x1 + m), py0 = Math.max(0, y0 - m), py1 = Math.min(y1 + m, ft - 14 - 16);
      for (let y = py0; y <= py1; y++) for (let x = px0; x <= px1; x++) { const i = (y * 320 + x) * 4; md.data[i] = a[i]; md.data[i + 1] = a[i + 1]; md.data[i + 2] = a[i + 2]; md.data[i + 3] = 255; }
    }
    mg.putImageData(md, 0, 0);
    window.__bg = { farsky: fs, mid: B.mid, moon: mc };
  }, th);
  return { farsky: await px(p, '__bg.farsky'), mid: await px(p, '__bg.mid'), moon: await px(p, '__bg.moon') };
}
// a course's rails layer: the track drawn by the game's own drawRail, chunk by chunk along the course, with the ground
// (its stripes every 16 px) and the fork signs; x from X0 = -256, y from 0 to H + 40
const X0 = -256;
async function rails(p, ci, th) {
  const w = await p.evaluate(([ci, th]) => {
    const T = window.__GT, ST = window.GhostStages, Ph = window.GhostPhys;
    const L = ci < ST.count ? ST.build(ci) : ci < ST.count + ST.TUT.length ? ST.buildTut(ci - ST.count) : ST.buildBonus();
    const TH = T.THEMES[th], W = Math.ceil((L.x1 + 64 - -256) / 16) * 16, H = L.H + 40;
    const [cv, g] = T.canvas(W, H);
    for (let x0 = -256; x0 < L.x1 + 64; x0 += 320) {
      const [c, cg] = T.canvas(320, H), self = { S: { cam: { x: x0, y: 0 }, frame: 0 }, L };
      const gy = L.H;
      T.R(cg, 0, gy, 320, 40, TH.ground[0]); T.R(cg, 0, gy, 320, 1, TH.ground[1]);
      for (let x = -(((x0 % 16) + 16) % 16); x < 320; x += 16) T.R(cg, x, gy + 3, 8, 1, TH.ground[1]);
      for (const r of L.rails) T.G.drawRail.call(self, cg, r, TH);
      g.drawImage(c, x0 + 256, 0);
    }
    window.__rl = cv; return W;
  }, [ci, th]);
  return await px(p, '__rl');
}
module.exports = { bake, rails, columns, X0 };
