/* キノコスイーパー — the board (canvas). A forest floor in daylight, like a picture book: mossy cushions over warm earth inside a
   wooden frame; under some sleep the bomb mushrooms. Nothing glows: numbers are inked in natural colours, the effects are leaves,
   crumbs of earth, puffs of spores and a wash of sunlight (normal blending, never additive light).
   Drawing: every material is painted once into small sprites (noise, bevel, tufts of moss, inked numbers, the flag, the mushroom)
   for the cell size and skin; a still buffer holds the board as it stands (redrawn only when something changes); the visible canvas
   copies the buffer and adds the moving things (tiles lifting off in the cascade, spores, the flag dropping in, the burst, the clear
   wave) only while they move — at rest nothing is drawn. Steady pulses (the start sprout, a hint's rings) are DOM elements animated
   by CSS (transform / opacity only), not canvas frames.
   Input: tap / left click opens, a number with its flags all placed opens the rest (chord); long press (touch), right click or the
   flag mode places a flag. The board is kept portrait (w ≤ 10); a landscape area shows it turned (rows ↔ columns: same neighbours).
   API: MineBoard.create(canvas, opts) → { load(P, st?), setSkin(pal), resize(), undoBoom(), giveUp(), showHint(h), clearHint(),
     reset(), act(kind, i), destroy(), state, puzzle, started, cleared, busy, flagMode, cellRect(i) }
   MineBoard.thumb(canvas, P, pal, { open: 0..1 | 'start', at: {x,y,w,h,d} }) · MineBoard.PAL (the skins' palettes) */
(function () {
'use strict';
const E = window.MinesEngine;
// ---------------------------------------------------------------- palettes (a skin = a material set; skins.js adds the rest)
const PAL = {
  // the hive (2026-12-05 ハチの巣版、案A「はちみつの朝」): warm honey-wood frame, golden wax caps, pale honey cells
  honey: { id: 'honey', bg: '#fff3d0', rim: ['#c99257', '#93612f'], grainW: '#6b4320', comb: ['#f3c45e', '#dc9c2c'], wall: '#e8ac3e', tile: ['#ffd978', '#f2b53e', '#d8901c'], capRim: '#a8650f', soil: ['#fff6d8', '#fbecc0'], grain: ['#d9a54a', '#fffaf0'], glow: '#c98a12', cap: ['#ffcf3f', '#3a2a12'], spot: '#fffaf0', cloth: ['#7d8ff0', '#3f4fb0'], wave: '#fff1c2', petal: ['#9aa8ff', '#5b6cd8'], drop: '#f0b53a' },
  moss: { bg: '#dfe3cc', rim: ['#b88a58', '#8a6238'], grainW: '#6e4b2a', tile: ['#a3c287', '#8aab6f', '#719358'], speck: ['#cfe3a8', '#4f7a3c'], tuft: '#d3e8b0', soil: ['#f6f0e3', '#f2ecde'], grain: ['#c4b89c', '#fbf8f1'], glow: '#c08a3e', cap: ['#c96b82', '#8e3f57'], spot: '#fbf1de', cloth: ['#e2703f', '#b4472a'], wave: '#fff4d6' },
};
// numbers (2026-12-05 判読性優先): the eight inks players know from the genre — blue, green, red, indigo, maroon, teal, near-black,
// grey — each muted a little (no primaries) and far enough apart in hue or lightness to tell at a glance; every one ≥ 4:1 on the opened ground
const NUMC = ['', '#2b5fae', '#2e7a34', '#b8402c', '#2a2c80', '#86301e', '#127574', '#24211c', '#736d66'];
const NUMC_HEX = ['', '#1f54a6', '#2a7530', '#b9381f', '#3a2c90', '#862a16', '#0d6f6d'];   // on the pale honey (#fff6d8): every one ≥ 6:1
const FONT = '"Jost","Zen Maru Gothic",system-ui,sans-serif';
function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
const rgba = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
function prng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const ease = { out: t => 1 - Math.pow(1 - t, 3), inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, back: t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };

// ---------------------------------------------------------------- the hive's sprites (hex cells; ho: 1 pointy top, 2 flat top)
const hexPts = (cx, cy, r, ho) => { const a = []; for (let k = 0; k < 6; k++) { const t = Math.PI / 180 * (60 * k + (ho === 2 ? 0 : -90)); a.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } return a; };
const hexPath = (g, cx, cy, r, ho) => { const a = hexPts(cx, cy, r, ho); g.beginPath(); a.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
function hexSprites(cs, pal, ho) {
  const S = { cs, tiles: [], soils: [], nums: [], hex: ho };
  const c0 = cs / 2, R = cs / 2;
  // a capped cell: a domed wax cap, a raised rim (a light ring just inside the edge, a dark line at it), a soft top light, a few
  // tiny air bubbles in the wax — still one calm surface: nothing on it competes with a number next to it
  for (let v = 0; v < 4; v++) {
    const c = canvasOf(cs, cs), g = c.getContext('2d'), r = R * .9, rn = prng(31 + v * 97 + cs);
    hexPath(g, c0, c0 + R * .03, r, ho); g.fillStyle = 'rgba(90,50,0,.35)'; g.fill();   // the rim's foot
    hexPath(g, c0, c0, r, ho); g.save(); g.clip();
    const gr = g.createRadialGradient(c0 - r * .22, c0 - r * .3, r * .05, c0, c0, r * 1.05); gr.addColorStop(0, pal.tile[0]); gr.addColorStop(.55, pal.tile[1]); gr.addColorStop(1, pal.tile[2]);
    g.fillStyle = gr; g.fillRect(0, 0, cs, cs);
    // the raised rim: a pale band just inside the edge, darker below
    g.lineWidth = r * .16; g.strokeStyle = 'rgba(255,240,190,.38)'; hexPath(g, c0, c0, r * .93, ho); g.stroke();
    const sh = g.createLinearGradient(0, c0, 0, c0 + r); sh.addColorStop(0, 'rgba(120,60,0,0)'); sh.addColorStop(1, 'rgba(120,60,0,.28)'); g.fillStyle = sh; g.fillRect(0, 0, cs, cs);
    // the gloss: a soft oval on the dome, a sharp little highlight
    g.fillStyle = 'rgba(255,255,240,.32)'; g.beginPath(); g.ellipse(c0 - r * .2, c0 - r * .34, r * .42, r * .2, -.35, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(c0 - r * .34, c0 - r * .42, r * .1, r * .05, -.35, 0, 6.283); g.fill();
    // tiny air bubbles in the wax
    for (let k = 0; k < 3 + (v & 1); k++) { const bx = c0 + (rn() - .5) * r * 1.1, by = c0 + (rn() - .1) * r * .9, br = r * (.025 + rn() * .035); g.fillStyle = 'rgba(255,248,215,.55)'; g.beginPath(); g.arc(bx, by, br, 0, 6.283); g.fill(); g.fillStyle = 'rgba(150,80,0,.18)'; g.beginPath(); g.arc(bx + br * .3, by + br * .35, br * .8, 0, 6.283); g.fill(); }
    g.restore();
    hexPath(g, c0, c0, r, ho); g.strokeStyle = pal.capRim; g.lineWidth = Math.max(1, cs / 40); g.stroke();
    S.tiles.push(c);
  }
  { const pad = Math.round(cs * .22), c = canvasOf(cs + pad * 2, cs + pad * 2), g = c.getContext('2d');
    g.shadowColor = 'rgba(110,60,0,.4)'; g.shadowBlur = cs * .09; g.shadowOffsetY = cs * .05; g.fillStyle = 'rgba(110,60,0,.3)';
    hexPath(g, pad + c0, pad + c0, R * .88, ho); g.fill(); S.shadow = c; S.pad = pad; }
  // an opened cell: pale honey, flat; the wall's depth as a thin warm shade along the upper inside, a fine rim — nothing else
  for (let v = 0; v < 4; v++) {
    const c = canvasOf(cs, cs), g = c.getContext('2d'), r = R * .9;
    hexPath(g, c0, c0, r, ho); g.fillStyle = pal.soil[0]; g.fill();
    g.save(); hexPath(g, c0, c0, r, ho); g.clip();
    const dg = g.createLinearGradient(0, c0 - r, 0, c0 - r * .55); dg.addColorStop(0, 'rgba(200,130,20,.22)'); dg.addColorStop(1, 'rgba(200,130,20,0)'); g.fillStyle = dg; g.fillRect(0, 0, cs, cs);
    g.restore();
    hexPath(g, c0, c0, r, ho); g.strokeStyle = 'rgba(190,120,30,.55)'; g.lineWidth = Math.max(1, cs / 46); g.stroke();
    S.soils.push(c);
  }
  for (let n = 1; n <= 6; n++) {
    const c = canvasOf(cs, cs), g = c.getContext('2d');
    g.font = `800 ${Math.round(cs * .56)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = Math.max(1, cs * .05); g.strokeStyle = 'rgba(255,252,240,.85)'; g.strokeText(n, c0, c0 + cs * .03);
    g.fillStyle = NUMC_HEX[n]; g.fillText(n, c0, c0 + cs * .03);
    S.nums[n] = c;
  }
  // (変わり種 variant.js) the numbers of the special cells, made when first needed: kind 3 ひまわり (a sunflower: golden petals round a
  // seed disc, the number in cream on it — it counts two rings), 5 ビーム (a pale sky cell, a beam across it and an arrowhead at its edge
  // the way it counts), 4 いたずら (a pink cell, the number a little askew and a small ± tag: one off). k 0: a plain number above 6.
  S.vc = new Map();
  S.vnum = (k, n, ang) => {
    const key = k + ':' + n + ':' + (ang == null ? '' : Math.round(ang * 57.3)); if (S.vc.has(key)) return S.vc.get(key);
    const c = canvasOf(cs, cs), g = c.getContext('2d'), r = R * .9, two = n > 9, fs = Math.round(cs * (two ? .44 : .56));
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (k === 3) {
      g.save(); hexPath(g, c0, c0, r, ho); g.clip();
      for (let q = 0; q < 12; q++) { const a = q / 12 * 6.283 + .26, px = c0 + Math.cos(a) * r * .6, py = c0 + Math.sin(a) * r * .6;
        g.save(); g.translate(px, py); g.rotate(a); const pg = g.createLinearGradient(-r * .2, 0, r * .3, 0); pg.addColorStop(0, '#f0a514'); pg.addColorStop(1, '#ffd84a');
        g.fillStyle = pg; g.beginPath(); g.ellipse(0, 0, r * .3, r * .13, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(160,90,0,.45)'; g.lineWidth = Math.max(1, cs / 70); g.stroke(); g.restore(); }
      g.restore();
      const dg = g.createRadialGradient(c0 - r * .12, c0 - r * .14, r * .05, c0, c0, r * .5); dg.addColorStop(0, '#8a5526'); dg.addColorStop(1, '#4e2c10');
      g.fillStyle = dg; g.beginPath(); g.arc(c0, c0, r * .47, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(255,220,150,.16)'; for (let q = 0; q < 14; q++) { const a = q * 2.4, d = r * .38 * Math.sqrt((q + .5) / 14); g.beginPath(); g.arc(c0 + Math.cos(a) * d, c0 + Math.sin(a) * d, r * .035, 0, 6.283); g.fill(); }
      g.font = `800 ${Math.round(cs * (two ? .38 : .46))}px ${FONT}`; g.fillStyle = '#fff4d6'; g.fillText(n, c0, c0 + cs * .025);
    } else if (k === 5) {
      g.save(); hexPath(g, c0, c0, r * .97, ho); g.clip();
      g.fillStyle = 'rgba(150,215,245,.38)'; g.fillRect(0, 0, cs, cs);
      g.translate(c0, c0); g.rotate(ang || 0);
      const bg = g.createLinearGradient(0, -r * .3, 0, r * .3); bg.addColorStop(0, 'rgba(90,190,235,0)'); bg.addColorStop(.5, 'rgba(90,190,235,.42)'); bg.addColorStop(1, 'rgba(90,190,235,0)');
      g.fillStyle = bg; g.fillRect(-r * .2, -r * .3, r * 1.3, r * .6);
      // the arrow: a shaft from behind the number to a bold head at the cell's edge, the way the beam counts
      g.strokeStyle = 'rgba(26,127,178,.55)'; g.lineWidth = r * .11; g.lineCap = 'round'; g.beginPath(); g.moveTo(-r * .62, 0); g.lineTo(r * .5, 0); g.stroke();
      g.fillStyle = '#1a7fb2'; g.strokeStyle = 'rgba(240,250,255,.95)'; g.lineWidth = Math.max(1, cs / 50); g.lineJoin = 'round';
      g.beginPath(); g.moveTo(r * .93, 0); g.lineTo(r * .5, -r * .3); g.lineTo(r * .58, 0); g.lineTo(r * .5, r * .3); g.closePath(); g.stroke(); g.fill();
      g.restore();
      g.font = `800 ${fs}px ${FONT}`; g.lineWidth = Math.max(1, cs * .05); g.strokeStyle = 'rgba(240,250,255,.9)'; g.strokeText(n, c0, c0 + cs * .03); g.fillStyle = '#0d5f8c'; g.fillText(n, c0, c0 + cs * .03);
    } else if (k === 4) {
      g.save(); hexPath(g, c0, c0, r * .97, ho); g.clip(); g.fillStyle = 'rgba(255,160,200,.36)'; g.fillRect(0, 0, cs, cs);
      g.strokeStyle = 'rgba(220,80,150,.35)'; g.lineWidth = Math.max(1, cs / 40); g.setLineDash([cs * .05, cs * .05]); hexPath(g, c0, c0, r * .78, ho); g.stroke(); g.restore();
      g.save(); g.translate(c0 - cs * .04, c0 + cs * .04); g.rotate(-.14);
      g.font = `800 ${fs}px ${FONT}`; g.lineWidth = Math.max(1, cs * .05); g.strokeStyle = 'rgba(255,248,252,.9)'; g.strokeText(n, 0, 0); g.fillStyle = '#a3226a'; g.fillText(n, 0, 0); g.restore();
      const tx = c0 + r * .5, ty = c0 - r * .42, tr = r * .24; g.fillStyle = '#d6408e'; g.beginPath(); g.arc(tx, ty, tr, 0, 6.283); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, cs / 45); g.stroke();
      g.font = `800 ${Math.round(tr * 1.6)}px ${FONT}`; g.fillStyle = '#fff'; g.fillText('±', tx, ty + tr * .08);
    } else if (k === 6) {   // ほし: a night-blue cell, six fine rays to its corners' ways, a few specks of starlight, the number in gold
      g.save(); hexPath(g, c0, c0, r * .97, ho); g.clip();
      const ng = g.createRadialGradient(c0, c0 - r * .2, r * .1, c0, c0, r); ng.addColorStop(0, '#3f4596'); ng.addColorStop(1, '#262a62'); g.fillStyle = ng; g.fillRect(0, 0, cs, cs);
      g.strokeStyle = 'rgba(255,226,120,.7)'; g.lineWidth = Math.max(1, cs / 34); g.lineCap = 'round';
      for (let q = 0; q < 6; q++) { const a = (ang || 0) + q * Math.PI / 3; g.beginPath(); g.moveTo(c0 + Math.cos(a) * r * .5, c0 + Math.sin(a) * r * .5); g.lineTo(c0 + Math.cos(a) * r * .95, c0 + Math.sin(a) * r * .95); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.55)'; [[-.5, -.18], [.42, .28], [.1, -.62], [-.25, .55]].forEach(([a, b]) => { g.beginPath(); g.arc(c0 + a * r, c0 + b * r, r * .03, 0, 6.283); g.fill(); });
      g.restore();
      g.font = `800 ${Math.round(cs * (two ? .4 : .5))}px ${FONT}`; g.fillStyle = '#ffd95a'; g.fillText(n, c0, c0 + cs * .03);
    } else if (k === 7) {   // つらぬき: a mint cell, a shaft right through it with a head at each end
      g.save(); hexPath(g, c0, c0, r * .97, ho); g.clip(); g.fillStyle = 'rgba(140,215,175,.38)'; g.fillRect(0, 0, cs, cs);
      g.translate(c0, c0); g.rotate(ang || 0);
      g.strokeStyle = 'rgba(30,130,85,.5)'; g.lineWidth = r * .11; g.lineCap = 'round'; g.beginPath(); g.moveTo(-r * .5, 0); g.lineTo(r * .5, 0); g.stroke();
      g.fillStyle = '#1f8a5a'; g.strokeStyle = 'rgba(240,255,248,.95)'; g.lineWidth = Math.max(1, cs / 50); g.lineJoin = 'round';
      [1, -1].forEach(sg => { g.beginPath(); g.moveTo(sg * r * .93, 0); g.lineTo(sg * r * .52, -r * .28); g.lineTo(sg * r * .6, 0); g.lineTo(sg * r * .52, r * .28); g.closePath(); g.stroke(); g.fill(); });
      g.restore();
      g.font = `800 ${fs}px ${FONT}`; g.lineWidth = Math.max(1, cs * .05); g.strokeStyle = 'rgba(240,255,248,.9)'; g.strokeText(n, c0, c0 + cs * .03); g.fillStyle = '#146b45'; g.fillText(n, c0, c0 + cs * .03);
    } else if (k === 8) {   // わっか: a lilac cell, a thick ring round the number (it counts the ring two cells out, not the cells beside it)
      g.save(); hexPath(g, c0, c0, r * .97, ho); g.clip(); g.fillStyle = 'rgba(200,180,240,.4)'; g.fillRect(0, 0, cs, cs); g.restore();
      g.strokeStyle = '#7b5cc4'; g.lineWidth = r * .13; g.beginPath(); g.arc(c0, c0, r * .62, 0, 6.283); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = r * .04; g.beginPath(); g.arc(c0, c0, r * .62, 3.6, 4.6); g.stroke();
      g.font = `800 ${Math.round(cs * (two ? .38 : .46))}px ${FONT}`; g.fillStyle = '#56399e'; g.fillText(n, c0, c0 + cs * .03);
    } else if (k === 10 || k === 11) {   // つながり・ばらばら: the number counts as always; under it three beads — on one bar (its bees sit in one unbroken run) or apart (no two side by side)
      const ch = k === 10, dk = ch ? '#b5471f' : '#3d4e9c';
      g.save(); hexPath(g, c0, c0, r * .97, ho); g.clip(); g.fillStyle = ch ? 'rgba(244,150,110,.34)' : 'rgba(150,165,235,.36)'; g.fillRect(0, 0, cs, cs); g.restore();
      const by = c0 + r * .5, bx = r * .41, br = r * .15;
      if (ch) { g.strokeStyle = dk; g.lineWidth = r * .15; g.lineCap = 'round'; g.beginPath(); g.moveTo(c0 - bx, by); g.lineTo(c0 + bx, by); g.stroke(); }
      g.fillStyle = dk; [-1, 0, 1].forEach(q => { g.beginPath(); g.arc(c0 + q * bx, by, br, 0, 6.283); g.fill(); });
      g.font = `800 ${Math.round(cs * (two ? .4 : .5))}px ${FONT}`; g.lineWidth = Math.max(1, cs * .05); g.strokeStyle = 'rgba(255,252,246,.9)'; g.strokeText(n, c0, c0 - cs * .075); g.fillStyle = dk; g.fillText(n, c0, c0 - cs * .075);
    } else {
      g.font = `800 ${fs}px ${FONT}`; g.lineWidth = Math.max(1, cs * .05); g.strokeStyle = 'rgba(255,252,240,.85)'; g.strokeText(n, c0, c0 + cs * .03); g.fillStyle = NUMC_HEX[n] || '#3a2a12'; g.fillText(n, c0, c0 + cs * .03);
    }
    S.vc.set(key, c); return c;
  };
  S.flag = flowerSprite(cs, pal); S.mush = beeSprite(cs, 0); S.mushHit = beeSprite(cs, 1); S.mushCalm = beeSprite(cs, 2);
  S.glow = (() => { const s = Math.round(cs * .5), c = canvasOf(s * 2, s * 2), g = c.getContext('2d'), rg = g.createRadialGradient(s, s, 0, s, s, s); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.45, 'rgba(255,255,255,.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 2 * s, 2 * s); return c; })();
  // particles: flakes of wax (little hexes), honey drops, petals
  const flake = col => { const s = Math.round(cs * .4), c = canvasOf(s * 2, s * 2), g = c.getContext('2d'); hexPath(g, s, s, s * .8, 1); const fg = g.createLinearGradient(0, 0, 0, s * 2); fg.addColorStop(0, mix(col, '#ffffff', .35)); fg.addColorStop(1, mix(col, '#7a4000', .2)); g.fillStyle = fg; g.fill(); return c; };
  const drop = () => { const s = Math.round(cs * .4), c = canvasOf(s * 2, s * 2), g = c.getContext('2d'); g.translate(s, s); const dg = g.createRadialGradient(-s * .2, s * .05, s * .05, 0, s * .2, s * .8); dg.addColorStop(0, '#ffe9a0'); dg.addColorStop(.6, pal.drop); dg.addColorStop(1, '#c47a0a'); g.fillStyle = dg; g.beginPath(); g.moveTo(0, -s * .85); g.bezierCurveTo(s * .55, -s * .15, s * .62, s * .55, 0, s * .62); g.bezierCurveTo(-s * .62, s * .55, -s * .55, -s * .15, 0, -s * .85); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-s * .18, s * .12, s * .1, s * .16, -.3, 0, 6.283); g.fill(); return c; };
  const petal = () => { const s = Math.round(cs * .4), c = canvasOf(s * 2, s * 2), g = c.getContext('2d'); g.translate(s, s); const pg = g.createLinearGradient(-s, 0, s, 0); pg.addColorStop(0, '#f2f0ff'); pg.addColorStop(1, pal.petal[0]); g.fillStyle = pg; g.beginPath(); g.ellipse(0, 0, s * .8, s * .45, 0, 0, 6.283); g.fill(); return c; };
  S.spore = tint(S.glow, pal.wave); S.sporeCap = tint(S.glow, '#ffe7a8'); S.sporeTuft = flake(pal.tile[1]); S.leaf2 = petal(); S.crumb = flake('#f6d27a'); S.drop = drop();
  return S;
}
// the flower that marks a bee: five round blue-violet petals (the colour farthest from the gold), a yellow heart with seeds, a leaf
function flowerSprite(cs, pal) {
  const c = canvasOf(cs, cs), g = c.getContext('2d'), u = cs / 100, cx = 50 * u, cy = 46 * u;
  g.fillStyle = 'rgba(80,40,0,.28)'; g.beginPath(); g.ellipse(cx + 2 * u, cy + 30 * u, 20 * u, 5 * u, 0, 0, 6.283); g.fill();
  g.fillStyle = '#5f9a3e'; g.beginPath(); g.ellipse(cx + 16 * u, cy + 24 * u, 12 * u, 5.5 * u, -.6, 0, 6.283); g.fill(); g.strokeStyle = '#3f6e28'; g.lineWidth = 1.4 * u; g.beginPath(); g.moveTo(cx + 6 * u, cy + 31 * u); g.lineTo(cx + 25 * u, cy + 17 * u); g.stroke();
  for (let k = 0; k < 5; k++) {
    const a = Math.PI * 2 * k / 5 - Math.PI / 2, px = cx + Math.cos(a) * 17 * u, py = cy + Math.sin(a) * 17 * u;
    const pg = g.createRadialGradient(px - 3 * u, py - 4 * u, 1 * u, px, py, 15 * u); pg.addColorStop(0, '#e6e8ff'); pg.addColorStop(.45, pal.petal[0]); pg.addColorStop(1, pal.petal[1]);
    g.fillStyle = pg; g.beginPath(); g.arc(px, py, 14 * u, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(40,40,110,.55)'; g.lineWidth = 1.3 * u; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.1 * u; g.beginPath(); g.moveTo(cx + Math.cos(a) * 8 * u, cy + Math.sin(a) * 8 * u); g.lineTo(cx + Math.cos(a) * 24 * u, cy + Math.sin(a) * 24 * u); g.stroke();
  }
  const hg = g.createRadialGradient(cx - 3 * u, cy - 3 * u, 1 * u, cx, cy, 11 * u); hg.addColorStop(0, '#fff3a0'); hg.addColorStop(.6, '#ffc82a'); hg.addColorStop(1, '#d88c00');
  g.fillStyle = hg; g.beginPath(); g.arc(cx, cy, 10 * u, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(120,60,0,.6)'; g.lineWidth = 1.2 * u; g.stroke();
  g.fillStyle = 'rgba(140,70,0,.55)'; [[-3, -2], [3, -3], [0, 3], [4, 3], [-4, 3]].forEach(([x, y]) => { g.beginPath(); g.arc(cx + x * u, cy + y * u, 1.2 * u, 0, 6.283); g.fill(); });
  return c;
}
// a bee: a round striped body, glassy wings, antennae, rosy cheeks. mood 0 asleep (the answer), 1 cross (it was woken), 2 happy (a clear)
function beeSprite(cs, mood) {
  // (2026-12-05 ユーザーが選んだ「B もちふわ」) the board's bees are bee.js's drawings (ねむり / ぷんぷん / にっこり); until those images are
  // ready (a moment after the page opens) the old drawing stands in, and the boards redraw when they arrive ('nectabee')
  const im = window.NectaBee && NectaBee.img(mood);
  if (im) { const c = canvasOf(cs, cs), g = c.getContext('2d'), s = cs * .98; g.imageSmoothingQuality = 'high'; g.drawImage(im, (cs - s) / 2, (cs - s) / 2 + cs * .01, s, s); return c; }
  const c = canvasOf(cs, cs), g = c.getContext('2d'), u = cs / 100;
  g.save(); g.translate(50 * u, 54 * u);
  g.fillStyle = 'rgba(80,40,0,.25)'; g.beginPath(); g.ellipse(0, 28 * u, 22 * u, 5 * u, 0, 0, 6.283); g.fill();
  // wings
  [[-12, -22, -.5], [10, -23, .45]].forEach(([x, y, a]) => { g.save(); g.translate(x * u, y * u); g.rotate(a); const wg = g.createLinearGradient(0, -10 * u, 0, 10 * u); wg.addColorStop(0, 'rgba(255,255,255,.95)'); wg.addColorStop(1, 'rgba(190,225,255,.75)'); g.fillStyle = wg; g.beginPath(); g.ellipse(0, 0, 14 * u, 9 * u, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(80,120,170,.7)'; g.lineWidth = 1.3 * u; g.stroke(); g.restore(); });
  // body
  g.save(); g.beginPath(); g.ellipse(0, 4 * u, 27 * u, 22 * u, 0, 0, 6.283); g.clip();
  const bg = g.createRadialGradient(-8 * u, -6 * u, 2 * u, 0, 4 * u, 30 * u); bg.addColorStop(0, '#ffe680'); bg.addColorStop(.6, '#ffc21f'); bg.addColorStop(1, '#e09200'); g.fillStyle = bg; g.fillRect(-30 * u, -20 * u, 60 * u, 50 * u);
  g.fillStyle = '#3a2a12'; [[-2, 7], [12, 7]].forEach(([x, w]) => { g.beginPath(); g.ellipse(x * u, 4 * u, w * u * .55, 24 * u, 0, 0, 6.283); g.fill(); });
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-10 * u, -9 * u, 9 * u, 4 * u, -.4, 0, 6.283); g.fill();
  g.restore();
  g.strokeStyle = '#3a2a12'; g.lineWidth = 2.6 * u; g.beginPath(); g.ellipse(0, 4 * u, 27 * u, 22 * u, 0, 0, 6.283); g.stroke();
  // stinger
  g.fillStyle = '#3a2a12'; g.beginPath(); g.moveTo(26 * u, 2 * u); g.lineTo(34 * u, 5 * u); g.lineTo(26 * u, 8 * u); g.fill();
  // antennae
  g.lineWidth = 2 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(-14 * u, -14 * u); g.quadraticCurveTo(-20 * u, -28 * u, -27 * u, -29 * u); g.moveTo(-6 * u, -17 * u); g.quadraticCurveTo(-6 * u, -30 * u, -12 * u, -34 * u); g.stroke();
  g.fillStyle = '#3a2a12'; g.beginPath(); g.arc(-27 * u, -29 * u, 3 * u, 0, 6.283); g.arc(-12 * u, -34 * u, 3 * u, 0, 6.283); g.fill();
  // face (on the front half, left)
  g.fillStyle = 'rgba(255,120,120,.55)'; g.beginPath(); g.ellipse(-22 * u, 10 * u, 4 * u, 2.6 * u, 0, 0, 6.283); g.fill();
  g.strokeStyle = '#3a2a12'; g.fillStyle = '#3a2a12'; g.lineWidth = 2.2 * u;
  if (mood === 0) { [-19, -9].forEach(x => { g.beginPath(); g.arc(x * u, 2 * u, 3 * u, .15, Math.PI - .15); g.stroke(); }); }
  else if (mood === 1) { [-19, -9].forEach(x => { g.beginPath(); g.arc(x * u, 3 * u, 3.2 * u, 0, 6.283); g.fill(); }); g.beginPath(); g.moveTo(-23 * u, -4 * u); g.lineTo(-16 * u, -2 * u); g.moveTo(-5 * u, -4 * u); g.lineTo(-12 * u, -2 * u); g.stroke(); g.beginPath(); g.arc(-14 * u, 13 * u, 3 * u, Math.PI + .3, -.3); g.stroke(); }
  else { [-19, -9].forEach(x => { g.beginPath(); g.arc(x * u, 4 * u, 3 * u, Math.PI + .2, -.2); g.stroke(); }); g.beginPath(); g.arc(-14 * u, 9 * u, 4 * u, .25, Math.PI - .25); g.stroke(); }
  g.restore();
  return c;
}

// ---------------------------------------------------------------- sprites (per cell size in device px and per palette)
const SPR = new Map();
function sprites(cs, pal, ho) {
  if (ho) { const key = 'hex' + ho + '|' + cs + '|' + pal.id + '|' + pal.tile.join(); if (SPR.has(key)) return SPR.get(key); if (SPR.size > 6) SPR.clear(); const S = hexSprites(cs, pal, ho); SPR.set(key, S); return S; }
  const key = cs + '|' + pal.id + '|' + pal.tile.join() + '|' + (pal.style || 'moss');
  if (SPR.has(key)) return SPR.get(key);
  if (SPR.size > 6) SPR.clear();
  const S = { cs, tiles: [], soils: [], nums: [] };
  const m = Math.round(cs * .05), sty = pal.style || 'moss', R = cs * (sty === 'pebble' ? .26 : sty === 'crystal' ? .12 : .18);
  // (2026-12-05 ユーザー「精細にしようとして見づらくなっている」) the board reads first: a closed cell is one calm, even cushion (a soft
  // top light and a shade below, nothing drawn on it), an opened cell a flat bright surface with a fine line between cells, and the
  // numbers big and bold in eight inks of clearly different hue and lightness. The forest is in the frame, the page and the effects.
  for (let v = 0; v < 4; v++) {
    const c = canvasOf(cs, cs), g = c.getContext('2d');
    rr(g, m, m, cs - 2 * m, cs - 2 * m, R); g.save(); g.clip();
    const gr = g.createLinearGradient(0, m, 0, cs - m); gr.addColorStop(0, pal.tile[0]); gr.addColorStop(.5, pal.tile[1]); gr.addColorStop(1, pal.tile[2]);
    g.fillStyle = gr; g.fillRect(0, 0, cs, cs);
    // a whisper of grain, far below anything that could be read as a mark (keeps it from looking like flat vector)
    const r = prng(17 + v * 131 + cs); for (let k = 0; k < Math.round(cs * cs / 60); k++) { g.fillStyle = r() < .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.035)'; g.fillRect(r() * cs, r() * cs, Math.max(1, cs / 50), Math.max(1, cs / 50)); }
    const hl = g.createLinearGradient(0, m, 0, m + cs * .3); hl.addColorStop(0, 'rgba(255,255,245,.32)'); hl.addColorStop(1, 'rgba(255,255,245,0)'); g.fillStyle = hl; g.fillRect(0, 0, cs, cs);
    const sh = g.createLinearGradient(0, cs * .7, 0, cs - m); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(30,30,10,.22)'); g.fillStyle = sh; g.fillRect(0, 0, cs, cs);
    g.restore();
    rr(g, m + .5, m + .5, cs - 2 * m - 1, cs - 2 * m - 1, R); g.strokeStyle = 'rgba(40,40,20,.38)'; g.lineWidth = Math.max(1, cs / 50); g.stroke();
    g.save(); rr(g, m + 1.5, m + 1.5, cs - 2 * m - 3, cs - 2 * m - 3, R * .9); g.clip(); g.strokeStyle = 'rgba(255,255,240,.4)'; g.lineWidth = Math.max(1, cs / 40); g.beginPath(); g.moveTo(m + R, m + 1.5); g.lineTo(cs - m - R, m + 1.5); g.stroke(); g.restore();
    S.tiles.push(c);
  }
  // the tile's shadow on the opened ground (one soft sprite): it separates closed from open at a glance
  { const pad = Math.round(cs * .22), c = canvasOf(cs + pad * 2, cs + pad * 2), g = c.getContext('2d');
    g.shadowColor = 'rgba(40,30,10,.38)'; g.shadowBlur = cs * .1; g.shadowOffsetY = cs * .05; g.fillStyle = 'rgba(40,30,10,.3)';
    rr(g, pad + m + 1, pad + m + 2, cs - 2 * m - 2, cs - 2 * m - 2, R); g.fill(); S.shadow = c; S.pad = pad; }
  // the opened cell: flat and bright, a fine line at the right and bottom (the grid), nothing else
  for (let v = 0; v < 4; v++) {
    const c = canvasOf(cs, cs), g = c.getContext('2d');
    g.fillStyle = pal.soil[0]; g.fillRect(0, 0, cs, cs);
    const lw = Math.max(1, Math.round(cs / 36)); g.fillStyle = rgba(pal.grain[0], .55); g.fillRect(cs - lw, 0, lw, cs); g.fillRect(0, cs - lw, cs, lw);
    S.soils.push(c);
  }
  // the numbers: big and bold, solid ink (a thin pale rim keeps them crisp on any ground); no glow, no texture
  for (let n = 1; n <= 8; n++) {
    const c = canvasOf(cs, cs), g = c.getContext('2d'), col = NUMC[n];
    g.font = `800 ${Math.round(cs * .7)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = Math.max(1, cs * .05); g.strokeStyle = 'rgba(255,255,250,.7)'; g.strokeText(n, cs / 2, cs * .54);
    g.fillStyle = col; g.fillText(n, cs / 2, cs * .54);
    S.nums[n] = c;
  }
  // (2026-12-05 ハチの巣版) the classic squares hide bees too, and are marked with flowers (the same as the hive)
  S.flag = flowerSprite(cs, PAL.honey); S.mush = beeSprite(cs, 0); S.mushHit = beeSprite(cs, 1); S.mushCalm = beeSprite(cs, 2);
  // the particles (normal blending): little leaves in the tile's greens, crumbs of earth, soft puffs of spores, a wash of sun
  S.glow = (() => { const s = Math.round(cs * .5), c = canvasOf(s * 2, s * 2), g = c.getContext('2d'), rg = g.createRadialGradient(s, s, 0, s, s, s); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.45, 'rgba(255,255,255,.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 2 * s, 2 * s); return c; })();
  const leaf = col => { const s = Math.round(cs * .5), c = canvasOf(s * 2, s * 2), g = c.getContext('2d'); g.translate(s, s); g.rotate(-.6); const lg = g.createLinearGradient(0, -s * .4, 0, s * .4); lg.addColorStop(0, mix(col, '#ffffff', .25)); lg.addColorStop(1, mix(col, '#000000', .2)); g.fillStyle = lg; g.beginPath(); g.moveTo(-s * .9, 0); g.quadraticCurveTo(0, -s * .62, s * .9, 0); g.quadraticCurveTo(0, s * .62, -s * .9, 0); g.fill(); g.strokeStyle = mix(col, '#203018', .45); g.lineWidth = Math.max(1, s * .07); g.beginPath(); g.moveTo(-s * .95, 0); g.lineTo(s * .8, 0); g.stroke(); return c; };
  S.spore = tint(S.glow, pal.wave); S.sporeCap = tint(S.glow, mix(pal.cap[0], '#fbf1de', .55)); S.sporeTuft = leaf(pal.tile[1]); S.leaf2 = leaf(pal.tuft); S.crumb = tint(S.glow, pal.grain[0]);
  SPR.set(key, S);
  return S;
}
// the material's own marks on a tile (drawn inside the tile's clip, before the light)
function decorate(g, sty, pal, cs, m, R, r, v) {
  const u = cs / 100;
  if (sty === 'moss' || sty === 'fern') {
    // (独立レビュー「こけの質感」) the cushion is made of tiny moss stars: many little sprigs (a stem and three or four short leaflets),
    // light ones on top, darker ones lower down, so it reads as a living pile, not a flat speckled tile
    const nS = sty === 'fern' ? 14 : 34;
    for (let k = 0; k < nS; k++) {
      const x = (8 + r() * 84) * u, y = (8 + r() * 84) * u, s0 = (2.2 + r() * 2.6) * u, up = y < 50 * u;
      g.strokeStyle = rgba(up ? pal.speck[0] : pal.speck[1], up ? .55 : .4); g.lineWidth = Math.max(.7, .75 * u); g.lineCap = 'round';
      const a0 = r() * 6.283, nl = 3 + (k % 2);
      g.beginPath(); for (let j = 0; j < nl; j++) { const a = a0 + j * 6.283 / nl; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * s0, y + Math.sin(a) * s0 * .8); } g.stroke();
    }
  } else if (sty === 'ice') {
    // clear ice: a cool glaze, a diagonal sheen and fine frost ferns creeping in from a corner (no snow on it)
    const sh = g.createLinearGradient(0, 0, cs, cs); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.42, 'rgba(255,255,255,0)'); sh.addColorStop(.5, 'rgba(255,255,255,.32)'); sh.addColorStop(.58, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(0, 0, cs, cs);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = Math.max(.7, .8 * u); g.lineCap = 'round';
    const cx = (v % 2 ? 84 : 16) * u, cy = (v > 1 ? 84 : 16) * u, dx = v % 2 ? -1 : 1, dy = v > 1 ? -1 : 1;
    for (let k = 0; k < 3; k++) { const a = (.2 + k * .55) , L0 = (26 + r() * 16) * u, ex = cx + dx * Math.cos(a) * L0, ey = cy + dy * Math.sin(a) * L0; g.beginPath(); g.moveTo(cx, cy); g.lineTo(ex, ey);
      for (let j = 1; j < 5; j++) { const f = j / 5, px = cx + (ex - cx) * f, py = cy + (ey - cy) * f, l = (5 - j) * 1.6 * u; g.moveTo(px, py); g.lineTo(px + dx * l * .3 - dy * l * .6, py + dy * l * .3 + dx * l * .6); g.moveTo(px, py); g.lineTo(px - dx * l * .6 + dy * l * .3, py + dy * l * .3 - dx * l * .2); } g.stroke(); }
  } else if (sty === 'pebble') {
    // a smooth stone: a broad soft highlight and a few fine pores
    const hl = g.createRadialGradient(36 * u, 30 * u, 0, 36 * u, 30 * u, 46 * u); hl.addColorStop(0, 'rgba(255,255,250,.28)'); hl.addColorStop(1, 'rgba(255,255,250,0)'); g.fillStyle = hl; g.fillRect(0, 0, cs, cs);
    for (let k = 0; k < 7; k++) { g.fillStyle = rgba(pal.speck[1], .25); g.beginPath(); g.arc((15 + r() * 70) * u, (20 + r() * 65) * u, (.6 + r()) * u, 0, 6.283); g.fill(); }
  } else if (sty === 'leaf') {
    // two or three fallen leaves lying across the tile: a blade with a darker midrib and veins
    const n = 2 + (v % 2);
    for (let k = 0; k < n; k++) {
      const x = (24 + r() * 52) * u, y = (24 + r() * 52) * u, a = r() * Math.PI, L0 = (26 + r() * 14) * u, W0 = L0 * .42, col = pal.deco[(k + v) % 3];
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(1.5 * u, 2 * u, L0 / 2, W0 / 2, 0, 0, 6.283); g.fill();
      const lg = g.createLinearGradient(0, -W0 / 2, 0, W0 / 2); lg.addColorStop(0, mix(col, '#ffffff', .18)); lg.addColorStop(1, mix(col, '#000000', .2));
      g.fillStyle = lg; g.beginPath(); g.moveTo(-L0 / 2, 0); g.quadraticCurveTo(0, -W0, L0 / 2, 0); g.quadraticCurveTo(0, W0, -L0 / 2, 0); g.fill();
      g.strokeStyle = mix(col, '#2a1a10', .45); g.lineWidth = Math.max(1, 1.2 * u); g.beginPath(); g.moveTo(-L0 / 2 - 3 * u, 0); g.lineTo(L0 / 2, 0); g.stroke();
      g.lineWidth = Math.max(.6, .7 * u); for (let j = -2; j <= 2; j++) { if (!j) continue; g.beginPath(); g.moveTo(j * L0 / 7, 0); g.lineTo(j * L0 / 7 + L0 / 9, (j % 2 ? -1 : 1) * W0 * .32); g.stroke(); }
      g.restore();
    }
  } else if (sty === 'petal') {
    // a scatter of petals, each a soft teardrop with a pale base
    for (let k = 0; k < 4 + (v % 2); k++) {
      const x = (18 + r() * 64) * u, y = (18 + r() * 64) * u, a = r() * 6.283, s = (7 + r() * 5) * u, col = pal.deco[k % 3];
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(1 * u, 1.5 * u, s, s * .62, 0, 0, 6.283); g.fill();
      const pg = g.createLinearGradient(-s, 0, s, 0); pg.addColorStop(0, '#fffaf6'); pg.addColorStop(.5, col); pg.addColorStop(1, mix(col, '#c06080', .2));
      g.fillStyle = pg; g.beginPath(); g.moveTo(-s, 0); g.bezierCurveTo(-s * .4, -s * .9, s * .6, -s * .7, s, -s * .12); g.lineTo(s * .7, 0); g.lineTo(s, s * .12); g.bezierCurveTo(s * .6, s * .7, -s * .4, s * .9, -s, 0); g.fill();
      g.restore();
    }
  } else if (sty === 'frost') {
    // a cap of snow on top (soft white, thicker at the top) and frost sparkles
    const sg = g.createLinearGradient(0, m, 0, cs * .55); sg.addColorStop(0, 'rgba(255,255,255,.75)'); sg.addColorStop(.55, 'rgba(250,252,255,.35)'); sg.addColorStop(1, 'rgba(250,252,255,0)');
    g.fillStyle = sg; g.beginPath(); g.moveTo(0, 0); g.lineTo(cs, 0); g.lineTo(cs, cs * .3); for (let x = cs; x >= 0; x -= cs / 6) g.quadraticCurveTo(x - cs / 12, cs * (.36 + r() * .1), x - cs / 6, cs * (.3 + r() * .06)); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = Math.max(.8, .8 * u);
    for (let k = 0; k < 4; k++) { const x = (15 + r() * 70) * u, y = (40 + r() * 45) * u, s = (2 + r() * 2.5) * u; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x + s, y); g.moveTo(x, y - s); g.lineTo(x, y + s); g.stroke(); }
  } else if (sty === 'crystal') {
    // facets: a few planes from an off-centre point, lighter and darker, with bright edges
    const cx = (40 + r() * 20) * u, cy = (35 + r() * 20) * u, pts = [[m, m], [cs / 2 + (r() - .5) * 20 * u, m], [cs - m, m], [cs - m, cs / 2 + (r() - .5) * 20 * u], [cs - m, cs - m], [cs / 2 + (r() - .5) * 20 * u, cs - m], [m, cs - m], [m, cs / 2 + (r() - .5) * 20 * u]];
    pts.forEach((p, k) => { const q = pts[(k + 1) % pts.length]; g.fillStyle = k % 3 === 0 ? 'rgba(255,255,255,.16)' : k % 3 === 1 ? 'rgba(0,0,20,.14)' : 'rgba(255,255,255,.05)'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.closePath(); g.fill(); });
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = Math.max(.8, .8 * u); pts.forEach(p => { g.beginPath(); g.moveTo(cx, cy); g.lineTo(p[0], p[1]); g.stroke(); });
  } else if (sty === 'fern' || sty === 'glow') {
    // a fern frond laid over the moss: a curved rib with little paired leaflets, lighter than the cushion
    const x0 = (16 + r() * 14) * u, y0 = (80 - r() * 10) * u, a = -.9 - r() * .5, len = (62 + r() * 12) * u, bend = (r() < .5 ? -1 : 1) * .5;
    g.save(); g.translate(x0, y0); g.rotate(a);
    g.strokeStyle = mix(pal.tile[2], '#2a3a14', .25); g.lineWidth = Math.max(1, 1.6 * u); g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .5, bend * 10 * u, len, bend * 4 * u); g.stroke();
    for (let k = 1; k < 9; k++) { const f = k / 9, px = len * f, py = bend * 10 * u * 2 * f * (1 - f) + bend * 4 * u * f * f, l = (11 - k) * 1.35 * u;
      [-1, 1].forEach(sd => { g.fillStyle = sd < 0 ? pal.speck[0] : mix(pal.tuft, pal.tile[1], .35); g.beginPath(); g.ellipse(px + l * .25, py + sd * l * .55, l * .6, l * .26, sd * .9, 0, 6.283); g.fill(); }); }
    g.restore();
  }
}
function tint(src, col) { const c = canvasOf(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; }
function flagSprite(cs, pal) {
  // a little marker on a twig: a wooden stake pushed into the moss, a cloth pennant with a fold, a tiny mound of moss at its foot
  const c = canvasOf(cs, cs), g = c.getContext('2d'), u = cs / 100;
  g.save(); g.translate(0, 2 * u);
  // foot
  const fm = g.createRadialGradient(46 * u, 80 * u, 0, 46 * u, 80 * u, 18 * u); fm.addColorStop(0, 'rgba(0,0,0,.35)'); fm.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = fm; g.fillRect(20 * u, 66 * u, 52 * u, 26 * u);
  // stake
  const st = g.createLinearGradient(42 * u, 0, 50 * u, 0); st.addColorStop(0, '#c9a17a'); st.addColorStop(.5, '#a27a55'); st.addColorStop(1, '#6e4d33');
  g.fillStyle = st; rr(g, 42 * u, 18 * u, 7 * u, 62 * u, 3 * u); g.fill();
  g.fillStyle = 'rgba(255,240,220,.35)'; g.fillRect(43.5 * u, 22 * u, 1.6 * u, 52 * u);
  // pennant: a cloth that waves a little, darker on the fold
  const cl = g.createLinearGradient(49 * u, 20 * u, 82 * u, 48 * u); cl.addColorStop(0, pal.cloth[0]); cl.addColorStop(1, pal.cloth[1]);
  g.fillStyle = cl; g.beginPath(); g.moveTo(49 * u, 19 * u); g.bezierCurveTo(62 * u, 15 * u, 70 * u, 26 * u, 83 * u, 24 * u); g.bezierCurveTo(77 * u, 31 * u, 77 * u, 38 * u, 84 * u, 45 * u); g.bezierCurveTo(70 * u, 47 * u, 62 * u, 38 * u, 49 * u, 44 * u); g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.moveTo(64 * u, 21 * u); g.bezierCurveTo(68 * u, 30 * u, 67 * u, 36 * u, 64 * u, 42 * u); g.lineTo(58 * u, 41 * u); g.bezierCurveTo(61 * u, 34 * u, 61 * u, 28 * u, 58 * u, 20 * u); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,255,240,.45)'; g.lineWidth = 1.6 * u; g.beginPath(); g.moveTo(51 * u, 22 * u); g.bezierCurveTo(60 * u, 19 * u, 68 * u, 27 * u, 79 * u, 26 * u); g.stroke();
  // (2026-12-05 判読性) no stamp, no moss mound: a stake and a strong cloth, outlined so it stands off any tile
  for (const [col, lw] of [['rgba(255,250,235,.85)', 4], ['rgba(40,20,10,.6)', 1.4]]) { g.strokeStyle = col; g.lineWidth = Math.max(1, lw * u); g.beginPath(); g.moveTo(49 * u, 19 * u); g.bezierCurveTo(62 * u, 15 * u, 70 * u, 26 * u, 83 * u, 24 * u); g.bezierCurveTo(77 * u, 31 * u, 77 * u, 38 * u, 84 * u, 45 * u); g.bezierCurveTo(70 * u, 47 * u, 62 * u, 38 * u, 49 * u, 44 * u); g.stroke(); if (lw > 2) { g.fillStyle = cl; g.fill(); } }
  g.restore();
  return c;
}
function mushSprite(cs, pal, hit, calm) {
  // the bomb mushroom: a round plump cap with pale spots, a short stem, a curled sprout like a fuse on top with a spark;
  // calm (after a clear): no spark, a soft glow — the forest is safe again
  const c = canvasOf(cs, cs), g = c.getContext('2d'), u = cs / 100;
  if (calm) { /* after the clear: a little sprig of clover at its foot instead of the fuse */ g.fillStyle = mix(pal.tile[1], '#ffffff', .1); [[24, 80], [30, 77], [27, 84]].forEach(([x, y]) => { g.beginPath(); g.arc(x * u, y * u, 3.6 * u, 0, 6.283); g.fill(); }); }
  // shadow
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(50 * u, 82 * u, 22 * u, 5 * u, 0, 0, 6.283); g.fill();
  // stem
  const sm = g.createLinearGradient(40 * u, 0, 60 * u, 0); sm.addColorStop(0, '#efe2cc'); sm.addColorStop(1, '#bfa98d');
  g.fillStyle = sm; g.beginPath(); g.moveTo(40 * u, 58 * u); g.bezierCurveTo(39 * u, 70 * u, 38 * u, 78 * u, 42 * u, 81 * u); g.lineTo(58 * u, 81 * u); g.bezierCurveTo(62 * u, 78 * u, 61 * u, 70 * u, 60 * u, 58 * u); g.closePath(); g.fill();
  // cap
  const cp = g.createRadialGradient(40 * u, 34 * u, 2 * u, 50 * u, 48 * u, 36 * u); cp.addColorStop(0, mix(pal.cap[0], '#ffffff', .25)); cp.addColorStop(.55, pal.cap[0]); cp.addColorStop(1, pal.cap[1]);
  g.fillStyle = cp; g.beginPath(); g.moveTo(18 * u, 58 * u); g.bezierCurveTo(16 * u, 30 * u, 34 * u, 20 * u, 50 * u, 20 * u); g.bezierCurveTo(66 * u, 20 * u, 84 * u, 30 * u, 82 * u, 58 * u); g.bezierCurveTo(70 * u, 64 * u, 30 * u, 64 * u, 18 * u, 58 * u); g.closePath(); g.fill();
  // spots
  [[36, 36, 6], [56, 30, 5], [66, 46, 5.5], [44, 50, 4], [28, 49, 3.6]].forEach(([x, y, r]) => { g.fillStyle = pal.spot; g.globalAlpha = .9; g.beginPath(); g.ellipse(x * u, y * u, r * u, r * .82 * u, 0, 0, 6.283); g.fill(); });
  g.globalAlpha = 1;
  // gloss
  g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(36 * u, 28 * u, 9 * u, 4 * u, -.5, 0, 6.283); g.fill();
  // rim shade
  g.fillStyle = 'rgba(40,10,25,.35)'; g.beginPath(); g.moveTo(18 * u, 58 * u); g.bezierCurveTo(30 * u, 64 * u, 70 * u, 64 * u, 82 * u, 58 * u); g.bezierCurveTo(70 * u, 60 * u, 30 * u, 60 * u, 18 * u, 58 * u); g.fill();
  // eyes (sleeping arcs, or round when hit)
  g.strokeStyle = 'rgba(60,25,30,.8)'; g.lineWidth = 2.2 * u; g.lineCap = 'round';
  if (hit) { g.fillStyle = 'rgba(60,25,30,.85)'; g.beginPath(); g.arc(44 * u, 69 * u, 2.4 * u, 0, 6.283); g.arc(56 * u, 69 * u, 2.4 * u, 0, 6.283); g.fill(); g.beginPath(); g.arc(50 * u, 75 * u, 2 * u, 0, 6.283); g.stroke(); }
  else { g.beginPath(); g.arc(44 * u, 68 * u, 2.6 * u, .2, Math.PI - .2); g.stroke(); g.beginPath(); g.arc(56 * u, 68 * u, 2.6 * u, .2, Math.PI - .2); g.stroke(); }
  if (!calm) {
    // the fuse: a curled sprout with a little spark (painted, not lit)
    g.strokeStyle = '#8bbf6a'; g.lineWidth = 2.6 * u; g.beginPath(); g.moveTo(50 * u, 21 * u); g.bezierCurveTo(50 * u, 12 * u, 58 * u, 12 * u, 60 * u, 8 * u); g.stroke();
    const sp = g.createRadialGradient(61 * u, 7 * u, 0, 61 * u, 7 * u, 9 * u); sp.addColorStop(0, 'rgba(250,226,160,1)'); sp.addColorStop(.45, 'rgba(232,170,90,.85)'); sp.addColorStop(.7, 'rgba(232,170,90,0)'); g.fillStyle = sp; g.fillRect(50 * u, 0, 22 * u, 18 * u);
  }
  return c;
}

// ---------------------------------------------------------------- the board
function create(canvas, opts) {
  opts = opts || {};
  const host = canvas.parentNode, ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
  const buf = document.createElement('canvas'), bctx = buf.getContext('2d');
  let P = null, st = null, pal = Object.assign({ id: 'moss' }, PAL.moss), S = null;
  let L = null;   // layout: { cs (css px), dpr, x0, y0, cols, rows, rot, W, H }
  let started = false, cleared = false, dead = false, flagMode = false;
  const anim = [];          // { t0, dur, draw(g, k, now) } — while non-empty, frames run
  const hold = new Set();   // cells opening (the buffer draws them as soil without a number until their animation ends)
  let raf = 0, dirty = true, hover = -1, press = -1, peek = -1, peekT = -1, peekTm = 0;
  const ovl = document.createElement('div'); ovl.className = 'mb-ovl'; host.appendChild(ovl);

  // the hive's materials: the skin's (skins.js pal().hive), or the default honey
  const hpal = () => Object.assign({}, PAL.honey, pal && pal.hive ? pal.hive : {});
  const B = {
    get state() { return st; }, get puzzle() { return P; }, get started() { return started; }, get cleared() { return cleared; }, get dead() { return dead; },
    get busy() { return !!ptr; }, get flagMode() { return flagMode; }, set flagMode(v) { flagMode = !!v; },
    get layout() { return L; },
  };
  // ---- layout
  function layout() {
    const r = host.getBoundingClientRect(), W = Math.max(40, r.width), H = Math.max(40, r.height);
    // not on screen yet (a screen still opening): measure again — but a hidden board (its screen or tab not shown: no boxes at all) waits
    // for its ResizeObserver instead (2026-12-06 独立レビュー「見えないヒーローの盤が描き続ける」: 17 layouts and draws a second off screen)
    if ((r.width < 60 || r.height < 60) && P) { clearTimeout(layout.t); if (!host.getClientRects().length) { L = null; return; } layout.t = setTimeout(layout, 60); }
    // the full device ratio (an iPhone's 3 too: a cap made the board soft there), and the canvas on whole device pixels: its size is
    // a whole number of device px, its CSS size exactly that / dpr, and a sub-pixel offset of the host is taken back by a translate
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = canvas.width / dpr + 'px'; canvas.style.height = canvas.height / dpr + 'px';
    { const fx = (r.left * dpr) % 1, fy = (r.top * dpr) % 1, sx = fx > .001 && fx < .999 ? -fx / dpr : 0, sy = fy > .001 && fy < .999 ? -fy / dpr : 0; canvas.style.transform = sx || sy ? `translate(${sx}px,${sy}px)` : ''; }
    buf.width = canvas.width; buf.height = canvas.height;
    if (!P) { L = null; return; }
    if (P.hex) { hexLayout(W, H, dpr); placeOverlays(); dirty = true; frame(); if (opts.onLayout) opts.onLayout(); return; }
    const top = opts.topGap ? opts.topGap() : 0;
    const rot = !opts.noRot && P.h > P.w && W / Math.max(1, H - top) > 1.12;
    const cols = rot ? P.h : P.w, rows = rot ? P.w : P.h;
    // (2026-12-04 押しやすさ) on a phone the board takes the whole width: a thin frame and no margin, so a 10-wide board gets ~37 px
    // cells on a 390 px screen (it was 35) and a 9-wide one ~41 px
    const narrow = !opts.mini && W < 520, padK = opts.mini ? .18 : narrow ? .14 : .32, gap = narrow ? 2 : 8;
    const cap = opts.maxCs ? opts.maxCs() : 0;   // (PC) the largest cell
    const cs = Math.floor(Math.min((W - gap) / (cols + padK * 2), (H - top - gap) / (rows + padK * 2), cap > 0 ? cap : 1e9) * dpr) / dpr;
    const bw = cs * cols, bh = cs * rows;
    L = { cs, dpr, cols, rows, rot, W, H, x0: Math.round((W - bw) / 2 * dpr) / dpr, y0: Math.round((top + (H - top - bh) / 2) * dpr) / dpr, pad: cs * padK, narrow };
    S = sprites(Math.round(cs * dpr), pal);
    placeOverlays();
    dirty = true; frame();
    if (opts.onLayout) opts.onLayout();
  }
  // the hive: cell centres in board units (radius 1) — pointy top, odd rows offset; a tall board on a wide area turns 90° (flat top)
  function hexLayout(W, H, dpr) {
    const S3 = Math.sqrt(3), U = [];
    for (let i = 0; i < P.N; i++) { if (!P.on[i]) { U.push(null); continue; } const x = i % P.w, y = (i / P.w) | 0; U.push([(x + (y & 1) * .5) * S3, y * 1.5]); }
    const box = rot => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; const hx = rot ? 1 : S3 / 2, hy = rot ? S3 / 2 : 1; U.forEach(u => { if (!u) return; const X = rot ? u[1] : u[0], Y = rot ? u[0] : u[1]; a = Math.min(a, X - hx); b = Math.max(b, X + hx); c = Math.min(c, Y - hy); d = Math.max(d, Y + hy); }); return { x0: a, w: b - a, y0: c, h: d - c }; };
    const narrow = !opts.mini && W < 520, padU = opts.mini ? .25 : narrow ? .3 : opts.fill && opts.fill() ? .5 : .7, gap = narrow ? 2 : 8;   // (PC: the frame cut to the comb, a narrower margin — board.js fitFor)
    const cap = opts.maxCs ? opts.maxCs() : 0;
    const fit = bx => Math.min((W - gap) / (bx.w + padU * 2), (H - gap) / (bx.h + padU * 2), cap > 0 ? cap / S3 : 1e9);
    const b0 = box(false), b1 = box(true), rot = !opts.noRot && fit(b1) > fit(b0) * 1.08, bx = rot ? b1 : b0;
    const cs = Math.max(8, Math.floor(fit(bx) * 2 * dpr)) / dpr, r = cs / 2;   // the sprite square: 2 × radius, whole device px
    const ox = (W - bx.w * r) / 2 - bx.x0 * r, oy = (H - bx.h * r) / 2 - bx.y0 * r;
    const cx = new Float32Array(P.N), cy = new Float32Array(P.N), q = v => Math.round(v * dpr) / dpr;
    U.forEach((u, i) => { if (!u) return; cx[i] = q(ox + (rot ? u[1] : u[0]) * r); cy[i] = q(oy + (rot ? u[0] : u[1]) * r); });
    L = { hex: true, ho: rot ? 2 : 1, cs, r, dpr, rot, W, H, cx, cy, bx: (W - bx.w * r) / 2, by: (H - bx.h * r) / 2, bw: bx.w * r, bh: bx.h * r, pad: padU * r, narrow, cols: P.w, rows: P.h };
    S = sprites(Math.round(cs * dpr), hpal(), L.ho);
  }
  // the picture of an opened cell's number (null: none) — a plain one, or a special cell's (変わり種); a special cell shows its 0 too
  const numSpr = i => {
    const n = P.num[i], k = P.mk ? P.mk[i] : 0;
    if (k >= 3) { let ang = null;
      if ((k === 5 || k === 7) && L.hex) { const j = P.view[i][0]; ang = Math.atan2(L.cy[j] - L.cy[i], L.cx[j] - L.cx[i]); }
      if (k === 6 && L.hex) { const j = P.nb[i][0]; ang = Math.atan2(L.cy[j] - L.cy[i], L.cx[j] - L.cx[i]); }   // the rays follow the board's ways (it turns on a wide screen)
      return S.vnum ? S.vnum(k, n, ang) : S.nums[n]; }
    if (!n) return null; return S.nums[n] || (S.vnum ? S.vnum(0, n) : null);
  };
  const cellXY = i => { if (L.hex) return [L.cx[i] / L.r, L.cy[i] / L.r]; const x = i % P.w, y = (i / P.w) | 0; return L.rot ? [y, x] : [x, y]; };
  const cellAt = (px, py) => {
    if (!L) return -1;
    if (L.hex) { let best = -1, bd = L.r * L.r * .92; for (let i = 0; i < P.N; i++) { if (!P.on[i]) continue; const dx = px - L.cx[i], dy = py - L.cy[i], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } } return best; }
    const c = Math.floor((px - L.x0) / L.cs), r = Math.floor((py - L.y0) / L.cs); if (c < 0 || r < 0 || c >= L.cols || r >= L.rows) return -1; return L.rot ? c * P.w + r : r * P.w + c; };
  const cellRect = i => { if (L.hex) return { x: L.cx[i] - L.r, y: L.cy[i] - L.r, s: L.cs }; const [c, r] = cellXY(i); return { x: L.x0 + c * L.cs, y: L.y0 + r * L.cs, s: L.cs }; };
  const live = i => !P.on || P.on[i];
  B.cellRect = i => L && P ? cellRect(i) : null;
  // ---- the still buffer
  // the wooden frame (css px in the canvas). (PC, 2026-12-05 「盤の枠と上下の帯を面に関係なく同じ大きさに」) opts.fill: the frame is the
  // whole board area, the same on every stage, and the comb sits in its middle; otherwise it follows the comb
  function fRect() {
    if (opts.fill && opts.fill() && !opts.mini) return { x: 0, y: 0, w: L.W, h: L.H };
    if (L.hex) { const pd = opts.mini ? 0 : L.pad * .55; return { x: L.bx - pd, y: L.by - pd, w: L.bw + pd * 2, h: L.bh + pd * 2 }; }
    const pd = L.pad * (L.narrow ? .9 : .62); return { x: L.x0 - pd, y: L.y0 - pd, w: L.cols * L.cs + pd * 2, h: L.rows * L.cs + pd * 2 };
  }
  // the hive's still picture: a hive frame of honey-coloured wood (grain, a lit edge, a soft shadow), the comb's wax mass following
  // the shape (each cell's wall), then every cell — capped wax, or an opened honey cell with its number
  function drawHive() {
    const g = bctx, d = L.dpr, cs = S.cs, hp = hpal(), r = L.r * d, ho = L.ho;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, buf.width, buf.height);
    const FR = fRect(), fx = FR.x * d, fy = FR.y * d, fw = FR.w * d, fh = FR.h * d, fr = r * .9;
    if (!opts.mini) {
      g.save(); g.shadowColor = 'rgba(110,60,10,.35)'; g.shadowBlur = r * .9; g.shadowOffsetY = r * .3;
      const wg = g.createLinearGradient(0, fy, 0, fy + fh); wg.addColorStop(0, hp.rim[0]); wg.addColorStop(1, hp.rim[1]); g.fillStyle = wg; rr(g, fx, fy, fw, fh, fr); g.fill(); g.restore();
      g.save(); rr(g, fx, fy, fw, fh, fr); g.clip();
      { const rn = prng(91 + Math.round(fw + fh)); g.strokeStyle = rgba(hp.grainW, .2); g.lineWidth = Math.max(1, d * .8);
        for (let k = 0; k < 34; k++) { const yy = fy + rn() * fh, xx = fx + rn() * fw, ln = r * (2 + rn() * 6), wv = r * (.05 + rn() * .1); g.beginPath(); g.moveTo(xx, yy); g.bezierCurveTo(xx + ln * .33, yy - wv, xx + ln * .66, yy + wv, xx + ln, yy); g.stroke(); }
        for (let k = 0; k < 3; k++) { const x0 = fx + rn() * fw, y0 = fy + rn() * fh; g.strokeStyle = rgba(hp.grainW, .16); g.beginPath(); g.ellipse(x0, y0, r * (.5 + rn()), r * (.2 + rn() * .3), 0, 0, 6.283); g.stroke(); } }
      // the inner floor of the frame: a lighter, warm board the comb rests on
      const ip = L.pad * .3 * d; g.fillStyle = 'rgba(255,235,190,.28)'; rr(g, fx + ip, fy + ip, fw - ip * 2, fh - ip * 2, fr * .7); g.fill();
      g.restore();
      g.strokeStyle = 'rgba(255,240,205,.5)'; g.lineWidth = Math.max(1, d); rr(g, fx + .5, fy + .5, fw - 1, fh - 1, fr); g.stroke();
    }
    // the wax mass: a slightly larger hex per cell, a soft shadow under the whole comb, a lighter top
    g.save(); g.shadowColor = 'rgba(120,60,0,.35)'; g.shadowBlur = r * .5; g.shadowOffsetY = r * .14; g.fillStyle = hp.comb[1];
    g.beginPath(); for (let i = 0; i < P.N; i++) { if (!live(i)) continue; hexPts(L.cx[i] * d, L.cy[i] * d, r * 1.13, ho).forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); } g.fill(); g.restore();
    { const cg = g.createLinearGradient(0, L.by * d, 0, (L.by + L.bh) * d); cg.addColorStop(0, hp.comb[0]); cg.addColorStop(1, hp.comb[1]); g.fillStyle = cg;
      g.beginPath(); for (let i = 0; i < P.N; i++) { if (!live(i)) continue; hexPts(L.cx[i] * d, L.cy[i] * d, r * 1.06, ho).forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); } g.fill(); }
    const at = i => [L.cx[i] * d - cs / 2, L.cy[i] * d - cs / 2];
    for (let i = 0; i < P.N; i++) { if (!live(i)) continue; const [x, y] = at(i); g.drawImage(S.soils[i & 3], x, y); }
    for (let i = 0; i < P.N; i++) { if (!live(i) || isOpen(i)) continue; const [x, y] = at(i); g.drawImage(S.shadow, x - S.pad, y - S.pad); }
    for (let i = 0; i < P.N; i++) {
      if (!live(i)) continue; const [x, y] = at(i);
      if (isOpen(i)) {
        if (P.mines[i]) { if (!hold.has(i)) g.drawImage(cleared ? S.mushCalm : i === st.boom ? S.mushHit : S.mush, x, y); continue; }
        const ns = numSpr(i); if (ns && !hold.has(i)) g.drawImage(ns, x, y);
        continue;
      }
      const v = ((i * 2654435761) >>> 28) & 3;
      if (i === press) { g.globalAlpha = .82; g.drawImage(S.tiles[v], x + cs * .04, y + cs * .05, cs * .92, cs * .92); g.globalAlpha = 1; }
      else g.drawImage(S.tiles[v], x, y);
      if (i === hover && !st.flag[i]) { g.fillStyle = 'rgba(255,255,230,.25)'; hexPath(g, x + cs / 2, y + cs / 2, cs * .42, ho); g.fill(); }
      if (st.flag[i] && !flagHold.has(i)) g.drawImage(S.flag, x, y);
      if (showWrong && st.flag[i] && !P.mines[i]) drawCross(g, x, y, cs);
      if (showAll && P.mines[i] && !st.flag[i]) { g.globalAlpha = .95; g.drawImage(S.mush, x + cs * .06, y + cs * .06, cs * .88, cs * .88); g.globalAlpha = 1; }
    }
    // (変わり種) the cells a special number counts, while the pointer rests on it (a tap on a phone shows them a moment)
    const pk = peek >= 0 ? peek : peekT;
    if (pk >= 0 && P.mk && P.mk[pk] >= 3 && P.view && isOpen(pk)) {
      const col = { 3: '176,84,0', 4: '214,64,142', 5: '26,127,178', 6: '62,66,160', 7: '31,138,90', 8: '123,92,196', 10: '181,71,31', 11: '61,78,156' }[P.mk[pk]];
      g.save(); g.lineJoin = 'round';
      for (const j of P.view[pk]) { if (!live(j)) continue; const [x, y] = at(j); hexPath(g, x + cs / 2, y + cs / 2, cs * .41, ho); g.fillStyle = `rgba(${col},.16)`; g.fill(); g.strokeStyle = `rgba(${col},.85)`; g.lineWidth = Math.max(1.5, cs * .055); g.stroke(); }
      { const [x, y] = at(pk); hexPath(g, x + cs / 2, y + cs / 2, cs * .45, ho); g.strokeStyle = `rgba(${col},1)`; g.lineWidth = Math.max(2, cs * .07); g.stroke(); }
      g.restore();
    }
    dirty = false;
  }
  function drawBuffer() {
    if (L.hex) return drawHive();
    const g = bctx, d = L.dpr, cs = S.cs;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, buf.width, buf.height);
    const bx = Math.round(L.x0 * d), by = Math.round(L.y0 * d), bw = L.cols * cs, bh = L.rows * cs, pad = Math.round(L.pad * d * (L.narrow ? .9 : .62));
    const FR = fRect(), FX = Math.round(FR.x * d), FY = Math.round(FR.y * d), FW = Math.round(FR.w * d), FH = Math.round(FR.h * d);   // the wooden tray (PC: the whole board area)
    // the frame: a tray of warm wood (grain lines, a lit top edge), a soft shadow under it on the page, the inner shade
    g.save(); g.shadowColor = 'rgba(70,50,20,.35)'; g.shadowBlur = cs * .45; g.shadowOffsetY = cs * .14;
    const fr = g.createLinearGradient(0, FY, 0, FY + FH); fr.addColorStop(0, pal.rim[0]); fr.addColorStop(1, pal.rim[1]);
    g.fillStyle = fr; rr(g, FX, FY, FW, FH, cs * .42); g.fill(); g.restore();
    g.save(); rr(g, FX, FY, FW, FH, cs * .42); g.clip();
    { const rn = prng(77 + bw + bh), gw = pal.grainW || mix(pal.rim[1], '#000000', .3); g.strokeStyle = rgba(gw, .22); g.lineWidth = Math.max(1, d * .8);
      for (let k = 0; k < 26; k++) { const yy = FY + rn() * FH, xx = FX + rn() * FW, ln = cs * (1.5 + rn() * 4), wv = cs * (.04 + rn() * .08);
        g.beginPath(); g.moveTo(xx, yy); g.bezierCurveTo(xx + ln * .33, yy - wv, xx + ln * .66, yy + wv, xx + ln, yy); g.stroke(); }
      const vv = g.createLinearGradient(FX, 0, FX + FW, 0); vv.addColorStop(0, 'rgba(255,240,210,.1)'); vv.addColorStop(.5, 'rgba(255,240,210,0)'); vv.addColorStop(1, 'rgba(60,30,10,.1)'); g.fillStyle = vv; g.fillRect(FX, FY, FW, FH); }
    g.restore();
    g.strokeStyle = 'rgba(255,244,215,.45)'; g.lineWidth = Math.max(1, d); rr(g, FX + .5, FY + .5, FW - 1, FH - 1, cs * .42); g.stroke();
    // the board sits a little into the wood: a dark seam all round the field
    g.strokeStyle = rgba(pal.rim[1], .9); g.lineWidth = Math.max(1, d * 1.5); g.strokeRect(bx - d * .75, by - d * .75, bw + d * 1.5, bh + d * 1.5);
    // soil everywhere first (opened cells show it; closed tiles sit on it)
    for (let i = 0; i < P.N; i++) { const [c, r] = cellXY(i); g.drawImage(S.soils[(i * 7 + (i >> 2)) & 3], bx + c * cs, by + r * cs); }
    // the soil is darker where it meets closed tiles (they shade it): shadows first, then the tiles
    for (let i = 0; i < P.N; i++) { if (isOpen(i)) continue; const [c, r] = cellXY(i); g.drawImage(S.shadow, bx + c * cs - S.pad, by + r * cs - S.pad); }
    for (let i = 0; i < P.N; i++) {
      const [c, r] = cellXY(i), x = bx + c * cs, y = by + r * cs;
      if (isOpen(i)) {
        if (P.mines[i]) { g.drawImage(cleared ? S.mushCalm : i === st.boom ? S.mushHit : S.mush, x, y); continue; }
        const n = P.num[i]; if (n && !hold.has(i)) g.drawImage(S.nums[n], x, y);
        continue;
      }
      const v = ((i * 2654435761) >>> 28) & 3;
      if (i === press) { g.globalAlpha = .82; g.drawImage(S.tiles[v], x + cs * .03, y + cs * .05, cs * .94, cs * .94); g.globalAlpha = 1; }
      else g.drawImage(S.tiles[v], x, y);
      if (i === hover && !st.flag[i]) { g.fillStyle = 'rgba(255,252,225,.22)'; rr(g, x + cs * .05, y + cs * .05, cs * .9, cs * .9, cs * .2); g.fill(); }
      if (st.flag[i] && !flagHold.has(i)) g.drawImage(S.flag, x, y);
      if (showWrong && st.flag[i] && !P.mines[i]) drawCross(g, x, y, cs);
      if (showAll && P.mines[i] && !st.flag[i]) { g.globalAlpha = .92; g.drawImage(S.mush, x + cs * .08, y + cs * .06, cs * .84, cs * .84); g.globalAlpha = 1; }
    }
    // the inner shade at the frame's edge (depth)
    const ish = g.createLinearGradient(0, by, 0, by + cs * .5); ish.addColorStop(0, 'rgba(60,40,15,.2)'); ish.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = ish; g.fillRect(bx, by, bw, cs * .5);
    dirty = false;
  }
  const flagHold = new Set();
  let showWrong = false, showAll = false;
  const isOpen = i => st.open[i] || (P.mines[i] && (i === st.boom || cleared));
  function drawCross(g, x, y, cs) { g.save(); g.strokeStyle = 'rgba(150,48,32,.9)'; g.lineWidth = cs * .09; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + cs * .25, y + cs * .25); g.lineTo(x + cs * .75, y + cs * .75); g.moveTo(x + cs * .75, y + cs * .25); g.lineTo(x + cs * .25, y + cs * .75); g.stroke(); g.restore(); }
  // ---- frames: only while something moves
  function frame() { if (!raf) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0; if (!L || !P) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
    if (!canvas.getClientRects().length) { anim.splice(0).forEach(x => { try { if (x.end) x.end(); } catch (e) {} }); shake = null; dirty = true; return; }   // hidden: nothing to show, the moving things are dropped (the still picture is drawn again when it shows)
    if (dirty) drawBuffer();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (shake) { const k = Math.max(0, 1 - (now - shake.t0) / shake.dur); if (k <= 0) shake = null; else ctx.translate(Math.sin(now / 18) * shake.a * k * L.dpr, Math.cos(now / 23) * shake.a * k * .6 * L.dpr); }
    ctx.drawImage(buf, 0, 0);
    let live = !!shake;
    for (let k = anim.length - 1; k >= 0; k--) {
      const a = anim[k], f = (now - a.t0) / a.dur;
      if (f < 0) { live = true; continue; }
      if (f >= 1) { anim.splice(k, 1); if (a.end) a.end(); continue; }
      a.draw(ctx, f, now); live = true;
    }
    if (dirty) live = true;   // an animation ended and changed the board: one more frame
    if (live) frame();
  }
  const add = (delay, dur, draw, end) => { anim.push({ t0: performance.now() + delay, dur, draw, end }); frame(); };
  let shake = null;
  // ---- particles (leaves, crumbs of earth, puffs of spores): little sprites that tumble and fall, normal blending
  function burst(cx, cy, n, spr, o) {
    o = o || {}; const d = L.dpr, cs = S.cs, P0 = [];
    for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, v = (o.v || 1) * (.4 + Math.random()) * cs * 1.6; P0.push({ x: cx * d, y: cy * d, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || .6) * cs, s: (o.s || .22) * cs * (.5 + Math.random() * .8) }); }
    P0.forEach(p => { p.r = Math.random() * 6.283; p.vr = (Math.random() - .5) * 8; });
    add(o.delay || 0, o.dur || 700, (g, f) => { g.save(); const T = f * (o.dur || 700) / 1000;
      P0.forEach(p => { const x = p.x + p.vx * T, y = p.y + p.vy * T + (o.g == null ? .9 : o.g) * cs * T * T, s = p.s * (1 - f * .3); g.globalAlpha = Math.min(1, (1 - f) * 1.6) * (o.a || .8); g.setTransform(1, 0, 0, 1, x, y); g.rotate(p.r + p.vr * T); g.drawImage(spr, -s, -s, s * 2, s * 2); });
      g.restore(); });
  }
  // ---- the cascade: tiles lift off in rings from the tapped cell like leaves blown away; the numbers settle in
  function cascade(list) {
    if (!list.length) return;
    const maxD = list.reduce((m, o) => Math.max(m, o.d), 0), stepMs = Math.min(34, 620 / Math.max(1, maxD)), d = L.dpr, cs = S.cs, many = list.length > 60;
    let lastD = -1;
    list.forEach((o, k) => {
      const i = o.i, delay = o.d * stepMs + (k % 3) * 4, v = ((i * 2654435761) >>> 28) & 3, rc = cellRect(i), x = rc.x * d, y = rc.y * d;
      hold.add(i);
      const rot = (Math.random() - .5) * .9, dx = (Math.random() - .5) * cs * .3;
      if (L.hex) {   // the hive: the wax cap sinks and melts away, and the cell fills with a glint of honey that settles to its pale colour
        add(delay, 380, (g, f) => {
          const k2 = ease.inOut(Math.min(1, f / .6)), cx = x + cs / 2, cy = y + cs / 2;
          g.save(); g.globalAlpha = 1 - k2; g.translate(cx, cy + cs * .06 * k2); g.scale(1 - .35 * k2, 1 - .35 * k2); g.drawImage(S.tiles[v], -cs / 2, -cs / 2); g.restore();
          const hk = f < .35 ? f / .35 : 1 - (f - .35) / .65; if (hk > 0) { g.save(); g.globalAlpha = hk * .55; hexPath(g, cx, cy, cs * .44, L.ho); const hg = g.createRadialGradient(cx - cs * .1, cy - cs * .12, cs * .02, cx, cy, cs * .46); hg.addColorStop(0, '#fff3b0'); hg.addColorStop(.6, '#f4c04a'); hg.addColorStop(1, '#e09a20'); g.fillStyle = hg; g.fill(); g.restore(); }
        });
      } else
      add(delay, 340, (g, f) => {
        // the tile: a small lift, then it shrinks away upward and fades (like a leaf blown off)
        const up = f < .22 ? ease.out(f / .22) : 1, k2 = f < .22 ? 0 : ease.inOut((f - .22) / .78), sc = 1 + .07 * up - .75 * k2;
        g.save(); g.globalAlpha = 1 - k2; g.translate(x + cs / 2 + dx * k2, y + cs / 2 - cs * .25 * k2 - cs * .04 * up); g.rotate(rot * k2); g.scale(sc, sc);
        g.drawImage(S.tiles[v], -cs / 2, -cs / 2); g.restore();
      });
      // the number settles into the earth
      const ns = P.mines[i] ? null : numSpr(i);
      add(delay + 150, 360, (g, f) => {
        const e = ease.back(f), s = .55 + .45 * e;
        if (ns) { g.save(); g.globalAlpha = Math.min(1, f * 2.2); g.translate(x + cs / 2, y + cs / 2); g.scale(s, s); g.drawImage(ns, -cs / 2, -cs / 2); g.restore(); }
        // the earth settles: a faint ring of dust where the tile was
        g.save(); g.globalAlpha = (1 - f) * .22; const rs = cs * (.4 + f * .5); g.drawImage(S.crumb, x + cs / 2 - rs, y + cs / 2 - rs, rs * 2, rs * 2); g.restore();
      }, () => { hold.delete(i); dirty = true; });
      if (!many || k % 2 === 0) burst(rc.x + rc.s / 2, rc.y + rc.s / 2, many ? 1 : 2, L.hex ? (k % 4 ? S.sporeTuft : S.drop) : k % 3 ? S.sporeTuft : k % 2 ? S.leaf2 : S.crumb, { delay: delay + 90, dur: 680, s: k % 3 ? .2 : .1, up: .9, v: .5, a: .9 });
      if (o.d !== lastD) { lastD = o.d; if (opts.sound && opts.sound.open) { const dd = o.d; setTimeout(() => { if (P) opts.sound.open(dd, maxD); }, delay); } }
    });
    if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(list.length > 6 ? [6, 30, 6] : 6); } catch (e) {}
    dirty = true; frame();
  }
  // ---- flag in / out
  function flagIn(i) {
    const rc = cellRect(i), d = L.dpr, cs = S.cs; flagHold.add(i); dirty = true;
    add(0, 380, (g, f) => { const e = ease.back(Math.min(1, f * 1.15)); g.save(); g.translate(rc.x * d + cs / 2, rc.y * d + cs * .85); g.scale(.6 + .4 * e, e); g.translate(-cs / 2, -cs * .85 + (1 - e) * -cs * .5); g.globalAlpha = Math.min(1, f * 3); g.drawImage(S.flag, 0, 0); g.restore(); },
      () => { flagHold.delete(i); dirty = true; });
    burst(rc.x + rc.s * .45, rc.y + rc.s * .8, 4, S.crumb, { delay: 120, dur: 420, s: .08, up: .3, v: .35, a: .7 });
  }
  function flagOut(i) {
    const rc = cellRect(i), d = L.dpr, cs = S.cs; dirty = true;
    add(0, 240, (g, f) => { g.save(); g.globalAlpha = 1 - f; g.translate(rc.x * d, rc.y * d - f * cs * .3); g.drawImage(S.flag, 0, 0); g.restore(); });
  }
  // ---- DOM overlays: the start sprout, hint rings (CSS pulses, no canvas frames)
  let hintH = null;
  function placeOverlays() {
    ovl.innerHTML = ''; if (!L || !P) return;
    ovl.classList.toggle('hx', !!L.hex);
    const hexSvg = L.hex ? `<svg class="hxr" viewBox="0 0 100 100">${(() => { const a = hexPts(50, 50, 44, L.ho).map(p => p.map(v => v.toFixed(1)).join(',')).join(' '); return `<polygon points="${a}"/>`; })()}</svg>` : '';
    const put = (i, cls, extra) => { const r = cellRect(i), e = document.createElement('i'); e.className = 'mb-o ' + cls; e.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.s}px;height:${r.s}px`; e.innerHTML = hexSvg + (extra || ''); ovl.appendChild(e); return e; };
    if (!started && !cleared && !opts.noStart && !st.open[P.s]) put(P.s, 'mb-start', '<svg class="hxd" viewBox="0 0 40 40"><path d="M20 8c5 7 9 11 9 16a9 9 0 0 1-18 0c0-5 4-9 9-16z"/><path d="M16 24a4 4 0 0 0 3 4"/></svg>');
    if (hintH) {
      hintH.from.forEach(i => put(i, 'mb-from'));
      hintH.safe.forEach(i => put(i, 'mb-safe'));
      hintH.mines.forEach(i => put(i, 'mb-mine'));
      if (hintH.wrongFlag != null) put(hintH.wrongFlag, 'mb-wrong');
    }
  }
  // ---- actions
  function doReveal(i) {
    if (cleared || dead || st.open[i] || st.flag[i]) return false;
    if (opts.guard && opts.guard('open', i) === false) { nudge(i); return false; }
    if (!started) {
      if (i !== P.s && !opts.freeStart) { if (opts.onWrongStart) opts.onWrongStart(i); pulseStart(); return false; }
      started = true; if (opts.onStart) opts.onStart();
    }
    const before = { open: new Uint8Array(st.open), opened: st.opened };
    const out = E.reveal(P, st, i);
    if (!out.length) return false;
    if (out[0].boom) { boom(i, before); return true; }
    st.moves.push({ k: 'o', i, n: out.length, b: before });
    clearHint(); cascade(out); placeOverlays();
    if (opts.onChange) opts.onChange({ type: 'open', i, n: out.length, list: out });
    checkDone();
    return true;
  }
  function doChord(i) {
    if (cleared || dead) return false;
    const before = { open: new Uint8Array(st.open), opened: st.opened };
    if (opts.guard && opts.guard('chord', i) === false) { nudge(i); return false; }
    const out = E.chord(P, st, i);
    if (!out) { if (opts.onChange) opts.onChange({ type: 'chordNo', i }); nudge(i); return false; }
    const hit = out.find(o => o.boom);
    if (hit) { boom(hit.i, before); return true; }
    st.moves.push({ k: 'o', i, n: out.length, b: before });
    clearHint(); cascade(out.map(o => ({ i: o.i, d: o.d }))); placeOverlays();
    if (opts.onChange) opts.onChange({ type: 'chord', i, n: out.length, list: out });
    checkDone(); return true;
  }
  function doFlag(i) {
    if (cleared || dead || st.open[i]) return false;
    if (opts.guard && opts.guard(st.flag[i] ? 'unflag' : 'flag', i) === false) { nudge(i); return false; }
    if (!started && !opts.freeStart) { if (opts.onWrongStart) opts.onWrongStart(i); pulseStart(); return false; }
    st.flag[i] ^= 1;
    if (st.flag[i]) flagIn(i); else flagOut(i);
    if (opts.sound) { if (st.flag[i]) opts.sound.flag && opts.sound.flag(!!P.hex); else opts.sound.unflag && opts.sound.unflag(); }
    if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(st.flag[i] ? 12 : 5); } catch (e) {}
    if (hintH) { const hh = hintH; if (hh.wrongFlag === i || hh.mines.includes(i)) clearHint(); }
    if (opts.onChange) opts.onChange({ type: st.flag[i] ? 'flag' : 'unflag', i });
    return true;
  }
  function nudge(i) { const rc = cellRect(i), d = L.dpr, cs = S.cs; add(0, 260, (g, f) => { g.save(); g.globalAlpha = (1 - f) * .35; const s = cs * (.7 + f * .5); g.drawImage(S.spore, rc.x * d + cs / 2 - s, rc.y * d + cs / 2 - s, s * 2, s * 2); g.restore(); }); }
  function pulseStart() { const e = ovl.querySelector('.mb-start'); if (e) { e.classList.remove('nudge'); void e.offsetWidth; e.classList.add('nudge'); } }
  function boom(i, before) {
    dead = true; st.boomPrev = before; hold.delete(i);
    const rc = cellRect(i), d = L.dpr, cs = S.cs, v = ((i * 2654435761) >>> 28) & 3;
    clearHint(); placeOverlays(); dirty = true;
    // the tile flies off, the mushroom springs up, swells, and bursts in a cloud of spores; the board shudders
    add(0, 260, (g, f) => { g.save(); g.globalAlpha = 1 - f; g.translate(rc.x * d + cs / 2, rc.y * d + cs / 2 - f * cs * .5); g.rotate(f * .6); g.drawImage(S.tiles[v], -cs / 2, -cs / 2); g.restore(); });
    if (L.hex) {
      // the hive: the bee pops out, hums round a little loop above its cell (wings a blur), and settles back in a huff
      hold.add(i);
      add(40, 1050, (g, f) => {
        const pop = f < .2 ? ease.back(f / .2) : 1, lp = f < .2 ? 0 : f > .85 ? 1 : (f - .2) / .65, a = lp * Math.PI * 2, R0 = cs * .42 * Math.sin(lp * Math.PI);
        const bx = rc.x * d + cs / 2 + Math.sin(a) * R0, by = rc.y * d + cs / 2 - Math.sin(lp * Math.PI) * cs * .55 - (1 - Math.cos(a)) * R0 * .35, sc = .6 + .55 * pop - (f > .85 ? .15 * (f - .85) / .15 : 0);
        g.save(); g.globalAlpha = .35; g.strokeStyle = '#7a5a2a'; g.lineWidth = Math.max(1, cs * .03); g.setLineDash([cs * .06, cs * .08]); g.beginPath(); g.moveTo(rc.x * d + cs / 2, rc.y * d + cs / 2); g.quadraticCurveTo((bx + rc.x * d + cs / 2) / 2, by - cs * .2, bx, by); g.stroke(); g.restore();
        g.save(); g.translate(bx, by + Math.sin(f * 60) * cs * .015); g.rotate(Math.sin(a) * .25); g.scale(sc, sc); g.drawImage(S.mushHit, -cs / 2, -cs / 2); g.restore();
      }, () => { hold.delete(i); dirty = true; });
      burst(rc.x + rc.s / 2, rc.y + rc.s / 2, 8, S.sporeTuft, { delay: 30, dur: 600, s: .14, up: .7, v: .7, a: .9 });
      setTimeout(() => { shake = { t0: performance.now(), dur: 300, a: cs / d * .035 }; frame(); }, 60);
      if (opts.sound && opts.sound.boom) opts.sound.boom(true);
      if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate([0, 60, 30, 40]); } catch (e) {}
      if (opts.onBoom) setTimeout(() => { if (dead && P) opts.onBoom(i); }, 1150);
      return;
    }
    add(60, 520, (g, f) => { const s = f < .6 ? ease.back(f / .6) * 1.25 : 1.25 - .25 * ease.out((f - .6) / .4); g.save(); g.translate(rc.x * d + cs / 2, rc.y * d + cs / 2); g.scale(s, s); g.drawImage(S.mushHit, -cs / 2, -cs / 2); g.restore(); });
    burst(rc.x + rc.s / 2, rc.y + rc.s * .35, 30, S.sporeCap, { delay: 420, dur: 1200, s: .42, up: .4, v: 1, g: .15, a: .7 });
    burst(rc.x + rc.s / 2, rc.y + rc.s * .35, 10, S.crumb, { delay: 430, dur: 800, s: .1, up: .9, v: .9, a: .8 });
    add(420, 700, (g, f) => { g.save(); g.globalAlpha = (1 - f) * .4; const s = cs * (1 + f * 3.2); g.drawImage(S.sporeCap, rc.x * d + cs / 2 - s, rc.y * d + cs / 2 - s, s * 2, s * 2); g.restore(); });
    setTimeout(() => { shake = { t0: performance.now(), dur: 420, a: cs / d * .07 }; frame(); }, 420);
    if (opts.sound && opts.sound.boom) opts.sound.boom(!!P.hex);
    if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate([0, 420, 30, 40, 60]); } catch (e) {}
    if (opts.onBoom) setTimeout(() => { if (dead && P) opts.onBoom(i); }, 1050);
  }
  // one step back from a mushroom: the board as it was before the fatal tap (★ is capped by the page)
  B.undoBoom = () => {
    if (!dead || !st.boomPrev) return false;
    const b = st.boomPrev, i = st.boom; st.open.set(b.open); st.opened = b.opened; st.boom = -1; st.boomPrev = null; dead = false; showAll = false; showWrong = false;
    dirty = true; placeOverlays();
    const rc = cellRect(i), d = L.dpr, cs = S.cs, v = ((i * 2654435761) >>> 28) & 3;
    add(0, 420, (g, f) => { const e = ease.back(f); g.save(); g.translate(rc.x * d + cs / 2, rc.y * d + cs / 2); g.scale(e, e); g.globalAlpha = Math.min(1, f * 2); g.drawImage(S.tiles[v], -cs / 2, -cs / 2); g.restore(); });
    if (opts.sound && opts.sound.undo) opts.sound.undo();
    return true;
  };
  // giving up: every mushroom shows, wrong flags are crossed (one by one, nearest first)
  B.giveUp = () => {
    if (!P) return; dead = true; showWrong = true; dirty = true;
    const hit = st.boom >= 0 ? st.boom : P.s, [hc, hr] = cellXY(hit);
    const ms = []; for (let i = 0; i < P.N; i++) if (P.mines[i] && !st.flag[i] && i !== st.boom) ms.push(i);
    ms.sort((a, b) => { const [ac, ar] = cellXY(a), [bc, br] = cellXY(b); return Math.hypot(ac - hc, ar - hr) - Math.hypot(bc - hc, br - hr); });
    const d = L.dpr, cs = S.cs, step = Math.min(70, 1100 / Math.max(1, ms.length));
    ms.forEach((i, k) => { const rc = cellRect(i); add(k * step, 300, (g, f) => { const e = ease.back(f); g.save(); g.translate(rc.x * d + cs / 2, rc.y * d + cs / 2); g.scale(.84 * e, .84 * e); g.drawImage(S.mush, -cs / 2, -cs / 2); g.restore(); }, k === ms.length - 1 ? () => { showAll = true; dirty = true; } : null);
      if (k % 2 === 0 && opts.sound && opts.sound.pop) setTimeout(() => opts.sound.pop(k), k * step); });
    if (!ms.length) { showAll = true; }
    frame();
  };
  // ---- the clear: the last mushrooms get their flags, a wash of sunlight runs out from the start, leaves lift from the flags, the mushrooms sleep calmly
  function checkDone() {
    if (opts.lesson) { if (opts.onChange) opts.onChange({ type: 'check' }); return; }
    if (!E.solved(P, st)) return;
    cleared = true; started = true; placeOverlays();
    const left = []; for (let i = 0; i < P.N; i++) if (P.mines[i] && !st.flag[i]) left.push(i);
    const d = L.dpr, cs = S.cs, [sc, sr] = cellXY(P.s), K2 = L.hex ? 1 / 1.73 : 1;   // (hex: centres are √3 apart)
    left.forEach((i, k) => setTimeout(() => { if (!P || !cleared) return; st.flag[i] = 1; flagIn(i); }, 420 + k * 45));
    // the wave: every cell brightens as it passes (one draw per cell, distance from the start)
    const T0 = 520 + left.length * 45;
    let maxR = Math.hypot(L.cols, L.rows); if (L.hex) { maxR = 0; for (let i = 0; i < P.N; i++) if (live(i)) { const [c, r] = cellXY(i); maxR = Math.max(maxR, Math.hypot(c - sc, r - sr) * K2); } }
    add(T0, 1300, (g, f) => {
      g.save();
      const R = f * (maxR + 3);
      for (let i = 0; i < P.N; i++) {
        if (!live(i)) continue;
        const [c, r] = cellXY(i), dd = Math.hypot(c - sc, r - sr) * K2, k = 1 - Math.abs(dd - R) / 1.6;
        if (k <= 0) continue;
        const rc = cellRect(i); g.globalAlpha = k * .5; g.drawImage(S.spore, rc.x * d - cs * .3, rc.y * d - cs * .3, cs * 1.6, cs * 1.6);
      }
      g.restore();
    });
    // leaves (the hive: petals) lift from the flags and drift down
    for (let i = 0; i < P.N; i++) if (P.mines[i]) { const rc = cellRect(i), [c, r] = cellXY(i), dd = Math.hypot(c - sc, r - sr) * K2; burst(rc.x + rc.s / 2, rc.y + rc.s * .4, 3, S.leaf2, { delay: T0 + dd / (maxR + 3) * 1300, dur: 1500, s: .22, up: 1.2, v: .35, g: .35, a: .95 }); }
    if (opts.sound && opts.sound.clear) setTimeout(() => { if (cleared) opts.sound.clear(!!(P && P.hex)); }, T0 - 80);
    if (opts.haptics && opts.haptics() && navigator.vibrate) setTimeout(() => { try { navigator.vibrate([14, 50, 22, 50, 40]); } catch (e) {} }, T0);
    if (opts.onDone) setTimeout(() => { if (cleared && P) opts.onDone(); }, T0 + 1700);   // (独立レビュー「クリアカードが演出を隠す」) the card comes after the sunlight and the leaves have run their course
  }
  // ---- hint
  function clearHint() { if (hintH) { hintH = null; placeOverlays(); } }
  B.clearHint = clearHint;
  // (変わり種) the cells a special number counts, shown for a while (the hint that reads it)
  B.peek = (i, ms) => { peekT = i; dirty = true; frame(); clearTimeout(peekTm); peekTm = setTimeout(() => { peekT = -1; dirty = true; frame(); }, ms || 1600); };
  B.showHint = h => { hintH = { from: h.from || [], safe: h.safe || [], mines: h.mines || [], wrongFlag: h.wrongFlag }; placeOverlays(); };
  // ---- input
  let ptr = null, lpT = 0;
  const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    if (!P || opts.readOnly) return;
    const [x, y] = pos(e), i = cellAt(x, y); if (i < 0) return;
    if (opts.sound && opts.sound.wake) opts.sound.wake();
    const touch = e.pointerType !== 'mouse';
    ptr = { id: e.pointerId, i, x, y, touch, btn: e.button, t0: performance.now(), done: false, both: e.buttons === 3 };
    try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
    if (!st.open[i]) { press = i; dirty = true; frame(); }
    if (touch && !st.open[i]) { clearTimeout(lpT); lpT = setTimeout(() => { if (!ptr || ptr.i !== i || ptr.done) return; ptr.done = true; press = -1; dirty = true; doFlag(i); }, (typeof opts.longPress === 'function' ? opts.longPress() : opts.longPress) || 340); }
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => {
    if (!P) return;
    const [x, y] = pos(e);
    if (ptr && ptr.id === e.pointerId) { if (Math.hypot(x - ptr.x, y - ptr.y) > Math.max(10, L ? L.cs * .45 : 10)) { clearTimeout(lpT); if (press >= 0) { press = -1; dirty = true; frame(); } ptr.moved = true; } return; }
    if (e.pointerType === 'mouse') { const i = cellAt(x, y), h = i >= 0 && !st.open[i] && !cleared && !dead ? i : -1; if (h !== hover) { hover = h; dirty = true; frame(); }
      const pv = i >= 0 && st.open[i] && P.mk && P.mk[i] >= 3 ? i : -1; if (pv !== peek) { peek = pv; dirty = true; frame(); } }
  });
  const up = e => {
    if (!ptr || ptr.id !== e.pointerId) return;
    clearTimeout(lpT); const p = ptr; ptr = null; if (press >= 0) { press = -1; dirty = true; frame(); }
    if (p.done || p.moved || e.type === 'pointercancel') return;
    const i = p.i;
    if (!p.touch && (p.btn === 2)) { doFlag(i); return; }
    if (!p.touch && (p.btn === 1 || p.both)) { if (st.open[i]) doChord(i); return; }
    if (st.open[i]) { if (P.mk && P.mk[i] >= 3) { peekT = i; dirty = true; frame(); clearTimeout(peekTm); peekTm = setTimeout(() => { peekT = -1; dirty = true; frame(); }, 1600); } doChord(i); return; }
    if (flagMode) { doFlag(i); return; }
    doReveal(i);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { if (hover >= 0 || peek >= 0) { hover = -1; peek = -1; dirty = true; frame(); } });
  // keyboard (PC): arrows move a focus ring, Space / Enter opens, F flags
  let kf = -1;
  B.key = k => {
    if (!P) return false;
    if (kf < 0) kf = P.s;
    if (L && L.hex && /^Arrow/.test(k)) {   // the hive: the nearest cell in that direction (within a 60° cone)
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; let best = -1, bd = 1e9;
      for (let i = 0; i < P.N; i++) { if (!live(i) || i === kf) continue; const dx = L.cx[i] - L.cx[kf], dy = L.cy[i] - L.cy[kf], along = dx * dir[0] + dy * dir[1], side = Math.abs(dx * dir[1] - dy * dir[0]); if (along <= 0 || side > along * 1.2) continue; const dd = along + side * 1.5; if (dd < bd) { bd = dd; best = i; } }
      if (best >= 0) kf = best; hover = st.open[kf] ? -1 : kf; dirty = true; frame(); return true;
    }
    let [c, r] = cellXY(kf);
    if (k === 'ArrowLeft') c = Math.max(0, c - 1); else if (k === 'ArrowRight') c = Math.min(L.cols - 1, c + 1); else if (k === 'ArrowUp') r = Math.max(0, r - 1); else if (k === 'ArrowDown') r = Math.min(L.rows - 1, r + 1);
    else if (k === 'open') { if (st.open[kf]) doChord(kf); else doReveal(kf); return true; } else if (k === 'flag') { doFlag(kf); return true; } else return false;
    kf = L.rot ? c * P.w + r : r * P.w + c; hover = st.open[kf] ? -1 : kf; dirty = true; frame(); return true;
  };
  // ---- load / reset
  B.load = (P0, st0) => {
    P = P0; st = st0 || E.newState(P); started = !!(st0 && st0.opened); cleared = false; dead = false; hintH = null; showWrong = false; showAll = false;
    anim.length = 0; hold.clear(); flagHold.clear(); hover = -1; press = -1; kf = -1; peek = -1; peekT = -1;
    if (st.boom >= 0) { st.boom = -1; }
    layout();
  };
  B.reset = () => { if (!P) return; B.load(P); if (opts.onChange) opts.onChange({ type: 'reset' }); };
  addEventListener('nectabee', () => { SPR.clear(); if (L && P) { S = L.hex ? sprites(Math.round(L.cs * L.dpr), hpal(), L.ho) : sprites(Math.round(L.cs * L.dpr), pal); dirty = true; frame(); } });
  B.setSkin = p => { pal = Object.assign({ id: 'moss' }, PAL.moss, p || {}); if (L && P) { S = L.hex ? sprites(Math.round(L.cs * L.dpr), hpal(), L.ho) : sprites(Math.round(L.cs * L.dpr), pal); dirty = true; frame(); } };
  B.resize = () => layout();
  // the frame's box on the host (css px): the page lines its other bands up with it (quality-bar 2026-12-05: the control tray as wide as the board)
  B.frame = () => L && P ? fRect() : null;
  // for the hero's demo and the lessons: act as the player would
  B.act = (kind, i) => kind === 'flag' ? doFlag(i) : kind === 'chord' ? doChord(i) : doReveal(i);
  B.destroy = () => { cancelAnimationFrame(raf); raf = 0; P = null; ovl.remove(); };
  if (window.ResizeObserver && !opts.noObserve) { let rT = 0; new ResizeObserver(() => { clearTimeout(rT); rT = setTimeout(() => { if (P) layout(); }, 30); }).observe(host); }
  return B;
}

// ---------------------------------------------------------------- a still thumbnail (stage tiles, daily cards, lists)
function thumb(cv, P, pal, o) {
  o = o || {}; pal = Object.assign({ id: 'moss' }, PAL.moss, pal || {});
  const at = o.at; let g, W, H, d;
  if (at) { g = cv.getContext('2d'); d = at.d || 1; W = at.w * d; H = at.h * d; g.save(); g.translate(at.x * d, at.y * d); }
  else { const r = cv.getBoundingClientRect(); d = window.devicePixelRatio || 1; W = Math.round(Math.max(20, r.width) * d); H = Math.round(Math.max(20, r.height) * d); cv.width = W; cv.height = H; g = cv.getContext('2d'); g.save(); }
  if (P.hex) { thumbHive(g, W, H, P, o, Object.assign({}, PAL.honey, pal.hive || {})); g.restore(); return; }
  const rot = P.h > P.w && W / H > 1.12, cols = rot ? P.h : P.w, rows = rot ? P.w : P.h;
  const cs0 = Math.min(W / (cols + .6), H / (rows + .6)), cs = cs0 >= 6 ? Math.floor(cs0) : cs0, x0 = Math.round((W - cs * cols) / 2), y0 = Math.round((H - cs * rows) / 2);   // whole device px per cell: no seams
  // which cells show opened: the start's opening, or a share of the board (by distance from the start), or all
  const open = new Uint8Array(P.N);
  if (o.mask) open.set(o.mask);
  else if (o.open === 1) open.fill(1);
  else { const st = E.newState(P); E.reveal(P, st, P.s); open.set(st.open); if (o.open > 0) { const sx = P.s % P.w, sy = (P.s / P.w) | 0, ord = []; for (let i = 0; i < P.N; i++) if (!P.mines[i] && !open[i]) ord.push([Math.hypot(i % P.w - sx, ((i / P.w) | 0) - sy), i]); ord.sort((a, b) => a[0] - b[0]); ord.slice(0, Math.round(ord.length * o.open)).forEach(([, i]) => { open[i] = 1; }); } }
  g.fillStyle = pal.rim[1]; rr(g, x0 - cs * .22, y0 - cs * .22, cs * cols + cs * .44, cs * rows + cs * .44, cs * .4); g.fill();
  for (let i = 0; i < P.N; i++) {
    const x = i % P.w, y = (i / P.w) | 0, c = rot ? y : x, r = rot ? x : y, px = x0 + c * cs, py = y0 + r * cs;
    if (open[i]) { g.fillStyle = pal.soil[0]; g.fillRect(px, py, cs, cs); const n = P.num[i]; if (n && cs >= 7) { g.fillStyle = pal.nums ? pal.nums[n] : NUMC[n]; g.font = `700 ${Math.round(cs * .62)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, px + cs / 2, py + cs * .55); } else if (n) { g.fillStyle = rgba(NUMC[n], .7); g.fillRect(px + cs * .3, py + cs * .3, cs * .4, cs * .4); } continue; }
    const gr = g.createLinearGradient(0, py, 0, py + cs); gr.addColorStop(0, pal.tile[0]); gr.addColorStop(1, pal.tile[2]); g.fillStyle = gr;
    rr(g, px + cs * .06, py + cs * .06, cs * .88, cs * .88, cs * .22); g.fill();
    if ((o.open === 1 && P.mines[i]) || (o.flags && o.flags[i])) { g.fillStyle = PAL.honey.petal[1]; g.beginPath(); g.arc(px + cs / 2, py + cs / 2, cs * .3, 0, 6.283); g.fill(); g.fillStyle = '#ffc82a'; g.beginPath(); g.arc(px + cs / 2, py + cs / 2, cs * .13, 0, 6.283); g.fill(); }
  }
  if (o.ring) o.ring.forEach(i => { const x = i % P.w, y = (i / P.w) | 0, c = rot ? y : x, r = rot ? x : y; g.strokeStyle = rgba(pal.glow, .95); g.lineWidth = Math.max(1.5, cs * .1); rr(g, x0 + c * cs + cs * .06, y0 + r * cs + cs * .06, cs * .88, cs * .88, cs * .2); g.stroke(); });
  if (!at && !o.open && !o.mask && cs >= 8) { const x = P.s % P.w, y = (P.s / P.w) | 0, c = rot ? y : x, r = rot ? x : y; g.strokeStyle = rgba(pal.glow, .8); g.lineWidth = Math.max(1, cs * .08); g.beginPath(); g.arc(x0 + (c + .5) * cs, y0 + (r + .5) * cs, cs * .62, 0, 6.283); g.stroke(); }
  g.restore();
}
function thumbHive(g, W, H, P, o, hp) {
  hp = hp || PAL.honey; const S3 = Math.sqrt(3), U = [];
  for (let i = 0; i < P.N; i++) { if (!P.on[i]) { U.push(null); continue; } const x = i % P.w, y = (i / P.w) | 0; U.push([(x + (y & 1) * .5) * S3, y * 1.5]); }
  const box = rot => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; U.forEach(u => { if (!u) return; const X = rot ? u[1] : u[0], Y = rot ? u[0] : u[1]; a = Math.min(a, X - 1); b = Math.max(b, X + 1); c = Math.min(c, Y - 1); d = Math.max(d, Y + 1); }); return { x0: a, w: b - a, y0: c, h: d - c }; };
  const f = bx => Math.min(W / (bx.w + .4), H / (bx.h + .4)), b0 = box(false), b1 = box(true), rot = f(b1) > f(b0) * 1.08, bx = rot ? b1 : b0, r = f(bx), ho = rot ? 2 : 1;
  const ox = (W - bx.w * r) / 2 - bx.x0 * r, oy = (H - bx.h * r) / 2 - bx.y0 * r, C = i => { const u = U[i]; return [ox + (rot ? u[1] : u[0]) * r, oy + (rot ? u[0] : u[1]) * r]; };
  const open = new Uint8Array(P.N);
  if (o.mask) open.set(o.mask); else if (o.open === 1) open.fill(1); else { const st = E.newState(P); E.reveal(P, st, P.s); open.set(st.open); if (o.open > 0) { const s0 = C(P.s), ord = []; for (let i = 0; i < P.N; i++) if (U[i] && !P.mines[i] && !open[i]) { const c = C(i); ord.push([Math.hypot(c[0] - s0[0], c[1] - s0[1]), i]); } ord.sort((a, b) => a[0] - b[0]); ord.slice(0, Math.round(ord.length * o.open)).forEach(([, i]) => { open[i] = 1; }); } }
  g.fillStyle = hp.comb[1]; g.beginPath(); for (let i = 0; i < P.N; i++) { if (!U[i]) continue; const [x, y] = C(i); hexPts(x, y, r * 1.14, ho).forEach(([a, b], k) => k ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); } g.fill();
  for (let i = 0; i < P.N; i++) {
    if (!U[i]) continue; const [x, y] = C(i);
    if (open[i] && !P.mines[i]) { hexPath(g, x, y, r * .9, ho); g.fillStyle = hp.soil[0]; g.fill(); const n = P.num[i], k = P.mk ? P.mk[i] : 0;
      if (k >= 3) { hexPath(g, x, y, r * .62, ho); g.fillStyle = { 3: '#e8a514', 4: '#f3a6c9', 5: '#9fd4ee', 6: '#30357a', 7: '#a5dcbf', 8: '#d6c6f2', 10: '#f6c4ad', 11: '#c6cdf0' }[k]; g.fill(); if (k === 3) { g.fillStyle = '#5a3414'; g.beginPath(); g.arc(x, y, r * .4, 0, 6.283); g.fill(); } }
      if ((n || k >= 3) && r >= 4) { g.fillStyle = { 3: '#fff4d6', 4: '#a3226a', 5: '#0d5f8c', 6: '#ffd95a', 7: '#146b45', 8: '#56399e', 10: '#b5471f', 11: '#3d4e9c' }[k] || NUMC_HEX[n] || '#3a2a12'; g.font = `800 ${Math.round(r * (n > 9 ? .85 : 1.15))}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x, y + r * .06); } continue; }
    const gr = g.createRadialGradient(x - r * .3, y - r * .3, 0, x, y, r); gr.addColorStop(0, hp.tile[0]); gr.addColorStop(1, hp.tile[2]); hexPath(g, x, y, r * .88, ho); g.fillStyle = gr; g.fill();
    if ((o.open === 1 && P.mines[i]) || (o.flags && o.flags[i])) { g.fillStyle = hp.petal[1]; g.beginPath(); g.arc(x, y, r * .45, 0, 6.283); g.fill(); g.fillStyle = '#ffc82a'; g.beginPath(); g.arc(x, y, r * .2, 0, 6.283); g.fill(); }
  }
  if (o.ring) o.ring.forEach(i => { const [x, y] = C(i); hexPath(g, x, y, r * .9, ho); g.strokeStyle = rgba(hp.glow, .95); g.lineWidth = Math.max(1.5, r * .18); g.stroke(); });
  if (!o.open && !o.mask && r >= 4) { const [x, y] = C(P.s); hexPath(g, x, y, r * 1.05, ho); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = Math.max(1, r * .16); g.stroke(); }
}
// the cell a board area of W×H css px gives this board (the same rules as layout()/hexLayout() on a wide area, not a phone): app.js
// compares the PC layouts (the bands beside the board or above and under it) and takes the one with the bigger cells
function fitFor(P, W, H, cap, padU = .5) {
  // → { cs: the cell (css px), w, h: the board area that holds this board at that cell — the board and its margin, no more (PC sizes its
  // board area to it: the frame is cut to the board's own shape, 2026-12-05 ユーザー「盤面のサイズを大きくできるはず」) }
  if (P.hex) {
    const S3 = Math.sqrt(3), U = [];
    for (let i = 0; i < P.N; i++) { if (!P.on[i]) continue; const x = i % P.w, y = (i / P.w) | 0; U.push([(x + (y & 1) * .5) * S3, y * 1.5]); }
    const box = rot => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; const hx = rot ? 1 : S3 / 2, hy = rot ? S3 / 2 : 1; U.forEach(u => { const X = rot ? u[1] : u[0], Y = rot ? u[0] : u[1]; a = Math.min(a, X - hx); b = Math.max(b, X + hx); c = Math.min(c, Y - hy); d = Math.max(d, Y + hy); }); return { w: b - a, h: d - c }; };
    const fit = bx => Math.min((W - 8) / (bx.w + padU * 2), (H - 8) / (bx.h + padU * 2), cap > 0 ? cap / S3 : 1e9);
    const b0 = box(false), b1 = box(true), f0 = fit(b0), f1 = fit(b1), rot = f1 > f0 * 1.08, r = rot ? f1 : f0, bx = rot ? b1 : b0;
    return { cs: 2 * r, w: Math.ceil((bx.w + padU * 2) * r + 8), h: Math.ceil((bx.h + padU * 2) * r + 8) };
  }
  const rot = P.h > P.w && W / Math.max(1, H) > 1.12, cols = rot ? P.h : P.w, rows = rot ? P.w : P.h;
  const cs = Math.min((W - 8) / (cols + .64), (H - 8) / (rows + .64), cap > 0 ? cap : 1e9);
  return { cs, w: Math.ceil((cols + .64) * cs + 8), h: Math.ceil((rows + .64) * cs + 8) };
}
window.MineBoard = { create, thumb, PAL, NUMC, NUMC_HEX, sprites, fitFor };
})();
