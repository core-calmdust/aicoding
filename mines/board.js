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
  moss: { bg: '#dfe3cc', rim: ['#b88a58', '#8a6238'], grainW: '#6e4b2a', tile: ['#a9c98a', '#85ad66', '#5f8a48'], speck: ['#cfe3a8', '#4f7a3c'], tuft: '#d3e8b0', soil: ['#dcc59b', '#cdb083'], grain: ['#a8855a', '#f2e4c6'], glow: '#c08a3e', cap: ['#c96b82', '#8e3f57'], spot: '#fbf1de', cloth: ['#f0c46e', '#c98a3a'], wave: '#fff4d6' },
};
// numbers: inks of the forest — moss, lake, rust, violet, ochre, teal, berry, bark (muted, never primary), read on the light earth
const NUMC = ['', '#2f6f4c', '#2f6584', '#a8472f', '#6a4c8a', '#93651f', '#2d7672', '#8a3b55', '#4a3f33'];
const FONT = '"Jost","Zen Maru Gothic",system-ui,sans-serif';
function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
const rgba = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
function prng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const ease = { out: t => 1 - Math.pow(1 - t, 3), inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, back: t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };

// ---------------------------------------------------------------- sprites (per cell size in device px and per palette)
const SPR = new Map();
function sprites(cs, pal) {
  const key = cs + '|' + pal.id + '|' + pal.tile.join() + '|' + (pal.style || 'moss');
  if (SPR.has(key)) return SPR.get(key);
  if (SPR.size > 6) SPR.clear();
  const S = { cs, tiles: [], soils: [], nums: [] };
  const m = Math.round(cs * .05), sty = pal.style || 'moss', R = cs * (sty === 'pebble' ? .3 : sty === 'crystal' ? .12 : .2);
  // the mossy tile: a soft cushion with a bevel, speckles and tufts (four variants so the field is not a grid of copies)
  for (let v = 0; v < 4; v++) {
    const c = canvasOf(cs, cs), g = c.getContext('2d'), r = prng(17 + v * 131 + cs);
    rr(g, m, m, cs - 2 * m, cs - 2 * m, R); g.save(); g.clip();
    const gr = g.createLinearGradient(0, m, 0, cs - m); gr.addColorStop(0, pal.tile[0]); gr.addColorStop(.55, pal.tile[1]); gr.addColorStop(1, pal.tile[2]);
    g.fillStyle = gr; g.fillRect(0, 0, cs, cs);
    // a slight tilt of tone per variant
    g.fillStyle = v % 2 ? rgba(pal.speck[0], .07) : rgba(pal.speck[1], .08); g.fillRect(0, 0, cs, cs);
    // speckles (moss texture): many tiny soft dots light and dark
    const nS = Math.round(cs * cs / 26);
    for (let k = 0; k < nS; k++) { const x = r() * cs, y = r() * cs, s = (.5 + r() * 1.3) * cs / 40; g.fillStyle = rgba(r() < .55 ? pal.speck[0] : pal.speck[1], .12 + r() * .22); g.beginPath(); g.arc(x, y, s, 0, 6.283); g.fill(); }
    // clumps: a few larger soft blobs of lighter moss
    for (let k = 0; k < (sty === 'moss' || sty === 'fern' ? 5 : 2); k++) { const x = m + r() * (cs - 2 * m), y = m + r() * (cs * .6), s = cs * (.08 + r() * .1); const rg = g.createRadialGradient(x, y, 0, x, y, s); rg.addColorStop(0, rgba(pal.speck[0], .22)); rg.addColorStop(1, rgba(pal.speck[0], 0)); g.fillStyle = rg; g.fillRect(x - s, y - s, 2 * s, 2 * s); }
    decorate(g, sty, pal, cs, m, R, r, v);
    // the light from above (the top bevel) and the shade underneath
    const hl = g.createLinearGradient(0, m, 0, m + cs * .42); hl.addColorStop(0, 'rgba(255,255,240,.30)'); hl.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = hl; g.fillRect(0, 0, cs, cs);
    const sh = g.createLinearGradient(0, cs * .62, 0, cs - m); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(30,40,10,.3)'); g.fillStyle = sh; g.fillRect(0, 0, cs, cs);
    const sl = g.createLinearGradient(m, 0, cs - m, 0); sl.addColorStop(0, 'rgba(255,255,240,.08)'); sl.addColorStop(.25, 'rgba(255,255,240,0)'); sl.addColorStop(.8, 'rgba(0,0,0,0)'); sl.addColorStop(1, 'rgba(0,0,0,.16)'); g.fillStyle = sl; g.fillRect(0, 0, cs, cs);
    g.restore();
    // tufts of moss along the top edge (little arcs that stick out of the cushion)
    g.strokeStyle = rgba(pal.tuft, .55); g.lineCap = 'round'; g.lineWidth = Math.max(1, cs / 46);
    for (let k = 0; k < (sty === 'moss' || sty === 'fern' ? 4 + v : 0); k++) { const x = m + R * .6 + r() * (cs - 2 * m - R * 1.2), y = m + 1 + r() * cs * .08, hgt = cs * (.035 + r() * .05), lean = (r() - .5) * cs * .05; g.beginPath(); g.moveTo(x, y + hgt * .6); g.quadraticCurveTo(x + lean * .4, y, x + lean, y - hgt * .4); g.stroke(); }
    // the rim: a fine darker edge and a thin bright lip on top
    rr(g, m + .5, m + .5, cs - 2 * m - 1, cs - 2 * m - 1, R); g.strokeStyle = 'rgba(40,46,16,.42)'; g.lineWidth = Math.max(1, cs / 60); g.stroke();
    g.save(); rr(g, m + 1.5, m + 1.5, cs - 2 * m - 3, cs - 2 * m - 3, R * .9); g.clip(); g.strokeStyle = 'rgba(255,255,235,.18)'; g.lineWidth = Math.max(1, cs / 50); g.beginPath(); g.moveTo(m + R, m + 1.5); g.lineTo(cs - m - R, m + 1.5); g.stroke(); g.restore();
    S.tiles.push(c);
  }
  // the tile's shadow on the soil (one soft sprite, a little larger than the cell)
  { const pad = Math.round(cs * .22), c = canvasOf(cs + pad * 2, cs + pad * 2), g = c.getContext('2d');
    g.shadowColor = 'rgba(60,40,15,.42)'; g.shadowBlur = cs * .12; g.shadowOffsetY = cs * .06; g.fillStyle = 'rgba(60,40,15,.36)';
    rr(g, pad + m + 1, pad + m + 2, cs - 2 * m - 2, cs - 2 * m - 2, R); g.fill(); S.shadow = c; S.pad = pad; }
  // the soil of an opened cell: warm light earth with grain and a little scattered litter
  for (let v = 0; v < 4; v++) {
    const c = canvasOf(cs, cs), g = c.getContext('2d'), r = prng(901 + v * 77 + cs);
    const gr = g.createLinearGradient(0, 0, cs, cs); gr.addColorStop(0, pal.soil[0]); gr.addColorStop(1, pal.soil[1]); g.fillStyle = gr; g.fillRect(0, 0, cs, cs);
    const nG = Math.round(cs * cs / 18);
    for (let k = 0; k < nG; k++) { const x = r() * cs, y = r() * cs, s = (.35 + r() * 1.1) * cs / 44; g.fillStyle = rgba(r() < .5 ? pal.grain[0] : pal.grain[1], .18 + r() * .3); g.beginPath(); g.arc(x, y, s, 0, 6.283); g.fill(); }
    // a few tiny pebbles / needles
    for (let k = 0; k < 2; k++) { const x = r() * cs, y = r() * cs, a = r() * 3.14, l = cs * (.05 + r() * .07); g.strokeStyle = rgba(pal.grain[0], .35); g.lineWidth = Math.max(1, cs / 70); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    // a little life on some of the soil: a pebble with a glint, or a tiny clover low in a corner (soft, never over the number)
    if (v === 2) { const x = cs * .2, y = cs * .78, rp = cs * .055; g.fillStyle = rgba(pal.grain[0], .9); g.beginPath(); g.ellipse(x, y, rp * 1.3, rp, 0, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,245,230,.22)'; g.beginPath(); g.ellipse(x - rp * .4, y - rp * .35, rp * .5, rp * .3, 0, 0, 6.283); g.fill(); }
    if (v === 3) { const x = cs * .8, y = cs * .8, rl = cs * .045; g.fillStyle = rgba(pal.tuft, .32); [0, 2.1, 4.2].forEach(a => { g.beginPath(); g.ellipse(x + Math.cos(a) * rl, y + Math.sin(a) * rl, rl, rl * .75, a, 0, 6.283); g.fill(); }); }
    // the faint grid of the cells: a soft groove at the right and bottom
    g.fillStyle = rgba(pal.grain[0], .38); g.fillRect(cs - Math.max(1, cs / 40), 0, Math.max(1, cs / 40), cs); g.fillRect(0, cs - Math.max(1, cs / 40), cs, Math.max(1, cs / 40));
    g.fillStyle = 'rgba(255,250,235,.35)'; g.fillRect(0, 0, cs, Math.max(1, cs / 40)); g.fillRect(0, 0, Math.max(1, cs / 40), cs);
    S.soils.push(c);
  }
  // the numbers: inked into the earth — a pale lip below (pressed in), the figure in its ink, a faint darker edge; no glow
  for (let n = 1; n <= 8; n++) {
    const c = canvasOf(cs, cs), g = c.getContext('2d'), col = pal.nums ? pal.nums[n] : NUMC[n];
    g.font = `700 ${Math.round(cs * .6)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const y = cs * .53;
    g.fillStyle = 'rgba(255,248,230,.55)'; g.fillText(n, cs / 2, y + Math.max(1, cs * .025));
    g.fillStyle = mix(col, '#1c140c', .35); g.fillText(n, cs / 2, y - Math.max(.5, cs * .01));
    g.fillStyle = col; g.fillText(n, cs / 2, y);
    S.nums[n] = c;
  }
  S.flag = flagSprite(cs, pal); S.mush = mushSprite(cs, pal, false); S.mushHit = mushSprite(cs, pal, true); S.mushCalm = mushSprite(cs, pal, false, true);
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
  // a small mushroom stamp on the cloth (what the flag marks)
  g.fillStyle = 'rgba(70,35,25,.55)'; g.beginPath(); g.arc(66 * u, 33 * u, 5 * u, Math.PI, 0); g.fill(); g.fillRect(64.5 * u, 33 * u, 3 * u, 5 * u);
  // moss mound at the foot
  const mo = g.createLinearGradient(0, 72 * u, 0, 84 * u); mo.addColorStop(0, pal.tuft); mo.addColorStop(1, pal.tile[2]);
  g.fillStyle = mo; g.beginPath(); g.ellipse(45.5 * u, 79 * u, 13 * u, 5.5 * u, 0, 0, 6.283); g.fill();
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
  let raf = 0, dirty = true, hover = -1, press = -1;
  const ovl = document.createElement('div'); ovl.className = 'mb-ovl'; host.appendChild(ovl);

  const B = {
    get state() { return st; }, get puzzle() { return P; }, get started() { return started; }, get cleared() { return cleared; }, get dead() { return dead; },
    get busy() { return !!ptr; }, get flagMode() { return flagMode; }, set flagMode(v) { flagMode = !!v; },
    get layout() { return L; },
  };
  // ---- layout
  function layout() {
    const r = host.getBoundingClientRect(), W = Math.max(40, r.width), H = Math.max(40, r.height);
    if ((r.width < 60 || r.height < 60) && P) { clearTimeout(layout.t); layout.t = setTimeout(layout, 60); }   // not on screen yet (a screen still opening): measure again
    // the full device ratio (an iPhone's 3 too: a cap made the board soft there), and the canvas on whole device pixels: its size is
    // a whole number of device px, its CSS size exactly that / dpr, and a sub-pixel offset of the host is taken back by a translate
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = canvas.width / dpr + 'px'; canvas.style.height = canvas.height / dpr + 'px';
    { const fx = (r.left * dpr) % 1, fy = (r.top * dpr) % 1, sx = fx > .001 && fx < .999 ? -fx / dpr : 0, sy = fy > .001 && fy < .999 ? -fy / dpr : 0; canvas.style.transform = sx || sy ? `translate(${sx}px,${sy}px)` : ''; }
    buf.width = canvas.width; buf.height = canvas.height;
    if (!P) { L = null; return; }
    const top = opts.topGap ? opts.topGap() : 0;
    const rot = !opts.noRot && P.h > P.w && W / Math.max(1, H - top) > 1.12;
    const cols = rot ? P.h : P.w, rows = rot ? P.w : P.h;
    // (2026-12-04 押しやすさ) on a phone the board takes the whole width: a thin frame and no margin, so a 10-wide board gets ~37 px
    // cells on a 390 px screen (it was 35) and a 9-wide one ~41 px
    const narrow = !opts.mini && W < 520, padK = opts.mini ? .18 : narrow ? .14 : .32, gap = narrow ? 2 : 8;
    const cs = Math.floor(Math.min((W - gap) / (cols + padK * 2), (H - top - gap) / (rows + padK * 2)) * dpr) / dpr;
    const bw = cs * cols, bh = cs * rows;
    L = { cs, dpr, cols, rows, rot, W, H, x0: Math.round((W - bw) / 2 * dpr) / dpr, y0: Math.round((top + (H - top - bh) / 2) * dpr) / dpr, pad: cs * padK, narrow };
    S = sprites(Math.round(cs * dpr), pal);
    placeOverlays();
    dirty = true; frame();
  }
  const cellXY = i => { const x = i % P.w, y = (i / P.w) | 0; return L.rot ? [y, x] : [x, y]; };
  const cellAt = (px, py) => { if (!L) return -1; const c = Math.floor((px - L.x0) / L.cs), r = Math.floor((py - L.y0) / L.cs); if (c < 0 || r < 0 || c >= L.cols || r >= L.rows) return -1; return L.rot ? c * P.w + r : r * P.w + c; };
  const cellRect = i => { const [c, r] = cellXY(i); return { x: L.x0 + c * L.cs, y: L.y0 + r * L.cs, s: L.cs }; };
  B.cellRect = i => L && P ? cellRect(i) : null;
  // ---- the still buffer
  function drawBuffer() {
    const g = bctx, d = L.dpr, cs = S.cs;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, buf.width, buf.height);
    const bx = Math.round(L.x0 * d), by = Math.round(L.y0 * d), bw = L.cols * cs, bh = L.rows * cs, pad = Math.round(L.pad * d * (L.narrow ? .9 : .62));
    // the frame: a tray of warm wood (grain lines, a lit top edge), a soft shadow under it on the page, the inner shade
    g.save(); g.shadowColor = 'rgba(70,50,20,.35)'; g.shadowBlur = cs * .45; g.shadowOffsetY = cs * .14;
    const fr = g.createLinearGradient(0, by - pad, 0, by + bh + pad); fr.addColorStop(0, pal.rim[0]); fr.addColorStop(1, pal.rim[1]);
    g.fillStyle = fr; rr(g, bx - pad, by - pad, bw + pad * 2, bh + pad * 2, cs * .42); g.fill(); g.restore();
    g.save(); rr(g, bx - pad, by - pad, bw + pad * 2, bh + pad * 2, cs * .42); g.clip();
    { const rn = prng(77 + bw + bh), gw = pal.grainW || mix(pal.rim[1], '#000000', .3); g.strokeStyle = rgba(gw, .22); g.lineWidth = Math.max(1, d * .8);
      for (let k = 0; k < 26; k++) { const yy = by - pad + rn() * (bh + pad * 2), xx = bx - pad + rn() * (bw + pad * 2), ln = cs * (1.5 + rn() * 4), wv = cs * (.04 + rn() * .08);
        g.beginPath(); g.moveTo(xx, yy); g.bezierCurveTo(xx + ln * .33, yy - wv, xx + ln * .66, yy + wv, xx + ln, yy); g.stroke(); }
      const vv = g.createLinearGradient(bx - pad, 0, bx + bw + pad, 0); vv.addColorStop(0, 'rgba(255,240,210,.1)'); vv.addColorStop(.5, 'rgba(255,240,210,0)'); vv.addColorStop(1, 'rgba(60,30,10,.1)'); g.fillStyle = vv; g.fillRect(bx - pad, by - pad, bw + pad * 2, bh + pad * 2); }
    g.restore();
    g.strokeStyle = 'rgba(255,244,215,.45)'; g.lineWidth = Math.max(1, d); rr(g, bx - pad + .5, by - pad + .5, bw + pad * 2 - 1, bh + pad * 2 - 1, cs * .42); g.stroke();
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
      add(delay, 340, (g, f) => {
        // the tile: a small lift, then it shrinks away upward and fades (like a leaf blown off)
        const up = f < .22 ? ease.out(f / .22) : 1, k2 = f < .22 ? 0 : ease.inOut((f - .22) / .78), sc = 1 + .07 * up - .75 * k2;
        g.save(); g.globalAlpha = 1 - k2; g.translate(x + cs / 2 + dx * k2, y + cs / 2 - cs * .25 * k2 - cs * .04 * up); g.rotate(rot * k2); g.scale(sc, sc);
        g.drawImage(S.tiles[v], -cs / 2, -cs / 2); g.restore();
      });
      // the number settles into the earth
      const n = P.num[i];
      add(delay + 150, 360, (g, f) => {
        const e = ease.back(f), s = .55 + .45 * e;
        if (n) { g.save(); g.globalAlpha = Math.min(1, f * 2.2); g.translate(x + cs / 2, y + cs / 2); g.scale(s, s); g.drawImage(S.nums[n], -cs / 2, -cs / 2); g.restore(); }
        // the earth settles: a faint ring of dust where the tile was
        g.save(); g.globalAlpha = (1 - f) * .22; const rs = cs * (.4 + f * .5); g.drawImage(S.crumb, x + cs / 2 - rs, y + cs / 2 - rs, rs * 2, rs * 2); g.restore();
      }, () => { hold.delete(i); dirty = true; });
      if (!many || k % 2 === 0) burst(rc.x + rc.s / 2, rc.y + rc.s / 2, many ? 1 : 2, k % 3 ? S.sporeTuft : k % 2 ? S.leaf2 : S.crumb, { delay: delay + 90, dur: 680, s: k % 3 ? .2 : .1, up: .9, v: .5, a: .9 });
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
    const put = (i, cls, extra) => { const r = cellRect(i), e = document.createElement('i'); e.className = 'mb-o ' + cls; e.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.s}px;height:${r.s}px`; if (extra) e.innerHTML = extra; ovl.appendChild(e); return e; };
    if (!started && !cleared && !opts.noStart && !st.open[P.s]) put(P.s, 'mb-start', '<svg viewBox="0 0 40 40"><path d="M20 31v-9"/><path d="M20 23c-6 1-10-2-11-8 6-1 10 2 11 8z"/><path d="M20 21c5-1 8-5 8-10-6 0-9 4-8 10z"/></svg>');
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
    if (opts.sound) { if (st.flag[i]) opts.sound.flag && opts.sound.flag(); else opts.sound.unflag && opts.sound.unflag(); }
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
    add(60, 520, (g, f) => { const s = f < .6 ? ease.back(f / .6) * 1.25 : 1.25 - .25 * ease.out((f - .6) / .4); g.save(); g.translate(rc.x * d + cs / 2, rc.y * d + cs / 2); g.scale(s, s); g.drawImage(S.mushHit, -cs / 2, -cs / 2); g.restore(); });
    burst(rc.x + rc.s / 2, rc.y + rc.s * .35, 30, S.sporeCap, { delay: 420, dur: 1200, s: .42, up: .4, v: 1, g: .15, a: .7 });
    burst(rc.x + rc.s / 2, rc.y + rc.s * .35, 10, S.crumb, { delay: 430, dur: 800, s: .1, up: .9, v: .9, a: .8 });
    add(420, 700, (g, f) => { g.save(); g.globalAlpha = (1 - f) * .4; const s = cs * (1 + f * 3.2); g.drawImage(S.sporeCap, rc.x * d + cs / 2 - s, rc.y * d + cs / 2 - s, s * 2, s * 2); g.restore(); });
    setTimeout(() => { shake = { t0: performance.now(), dur: 420, a: cs / d * .07 }; frame(); }, 420);
    if (opts.sound && opts.sound.boom) opts.sound.boom();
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
    const d = L.dpr, cs = S.cs, [sc, sr] = cellXY(P.s);
    left.forEach((i, k) => setTimeout(() => { if (!P || !cleared) return; st.flag[i] = 1; flagIn(i); }, 420 + k * 45));
    // the wave: every cell brightens as it passes (one draw per cell, distance from the start)
    const T0 = 520 + left.length * 45;
    const maxR = Math.hypot(L.cols, L.rows);
    add(T0, 1300, (g, f) => {
      g.save();
      const R = f * (maxR + 3);
      for (let i = 0; i < P.N; i++) {
        const [c, r] = cellXY(i), dd = Math.hypot(c - sc, r - sr), k = 1 - Math.abs(dd - R) / 1.6;
        if (k <= 0) continue;
        g.globalAlpha = k * .5; g.drawImage(S.spore, (L.x0 + c * L.cs) * d - cs * .3, (L.y0 + r * L.cs) * d - cs * .3, cs * 1.6, cs * 1.6);
      }
      g.restore();
    });
    // leaves lift from the flags and drift down
    for (let i = 0; i < P.N; i++) if (P.mines[i]) { const rc = cellRect(i), [c, r] = cellXY(i), dd = Math.hypot(c - sc, r - sr); burst(rc.x + rc.s / 2, rc.y + rc.s * .4, 3, S.leaf2, { delay: T0 + dd / (maxR + 3) * 1300, dur: 1500, s: .22, up: 1.2, v: .35, g: .35, a: .95 }); }
    if (opts.sound && opts.sound.clear) setTimeout(() => { if (cleared) opts.sound.clear(); }, T0 - 80);
    if (opts.haptics && opts.haptics() && navigator.vibrate) setTimeout(() => { try { navigator.vibrate([14, 50, 22, 50, 40]); } catch (e) {} }, T0);
    if (opts.onDone) setTimeout(() => { if (cleared && P) opts.onDone(); }, T0 + 1700);   // (独立レビュー「クリアカードが演出を隠す」) the card comes after the sunlight and the leaves have run their course
  }
  // ---- hint
  function clearHint() { if (hintH) { hintH = null; placeOverlays(); } }
  B.clearHint = clearHint;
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
    if (e.pointerType === 'mouse') { const i = cellAt(x, y), h = i >= 0 && !st.open[i] && !cleared && !dead ? i : -1; if (h !== hover) { hover = h; dirty = true; frame(); } }
  });
  const up = e => {
    if (!ptr || ptr.id !== e.pointerId) return;
    clearTimeout(lpT); const p = ptr; ptr = null; if (press >= 0) { press = -1; dirty = true; frame(); }
    if (p.done || p.moved || e.type === 'pointercancel') return;
    const i = p.i;
    if (!p.touch && (p.btn === 2)) { doFlag(i); return; }
    if (!p.touch && (p.btn === 1 || p.both)) { if (st.open[i]) doChord(i); return; }
    if (st.open[i]) { doChord(i); return; }
    if (flagMode) { doFlag(i); return; }
    doReveal(i);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { if (hover >= 0) { hover = -1; dirty = true; frame(); } });
  // keyboard (PC): arrows move a focus ring, Space / Enter opens, F flags
  let kf = -1;
  B.key = k => {
    if (!P) return false;
    if (kf < 0) kf = P.s;
    let [c, r] = cellXY(kf);
    if (k === 'ArrowLeft') c = Math.max(0, c - 1); else if (k === 'ArrowRight') c = Math.min(L.cols - 1, c + 1); else if (k === 'ArrowUp') r = Math.max(0, r - 1); else if (k === 'ArrowDown') r = Math.min(L.rows - 1, r + 1);
    else if (k === 'open') { if (st.open[kf]) doChord(kf); else doReveal(kf); return true; } else if (k === 'flag') { doFlag(kf); return true; } else return false;
    kf = L.rot ? c * P.w + r : r * P.w + c; hover = st.open[kf] ? -1 : kf; dirty = true; frame(); return true;
  };
  // ---- load / reset
  B.load = (P0, st0) => {
    P = P0; st = st0 || E.newState(P); started = !!(st0 && st0.opened); cleared = false; dead = false; hintH = null; showWrong = false; showAll = false;
    anim.length = 0; hold.clear(); flagHold.clear(); hover = -1; press = -1; kf = -1;
    if (st.boom >= 0) { st.boom = -1; }
    layout();
  };
  B.reset = () => { if (!P) return; B.load(P); if (opts.onChange) opts.onChange({ type: 'reset' }); };
  B.setSkin = p => { pal = Object.assign({ id: 'moss' }, PAL.moss, p || {}); if (L && P) { S = sprites(Math.round(L.cs * L.dpr), pal); dirty = true; frame(); } };
  B.resize = () => layout();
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
    if ((o.open === 1 && P.mines[i]) || (o.flags && o.flags[i])) { g.fillStyle = pal.cloth[0]; g.beginPath(); g.moveTo(px + cs * .42, py + cs * .22); g.lineTo(px + cs * .78, py + cs * .36); g.lineTo(px + cs * .42, py + cs * .5); g.fill(); g.fillStyle = '#8a6444'; g.fillRect(px + cs * .38, py + cs * .2, cs * .07, cs * .6); }
  }
  if (o.ring) o.ring.forEach(i => { const x = i % P.w, y = (i / P.w) | 0, c = rot ? y : x, r = rot ? x : y; g.strokeStyle = rgba(pal.glow, .95); g.lineWidth = Math.max(1.5, cs * .1); rr(g, x0 + c * cs + cs * .06, y0 + r * cs + cs * .06, cs * .88, cs * .88, cs * .2); g.stroke(); });
  if (!at && !o.open && !o.mask && cs >= 8) { const x = P.s % P.w, y = (P.s / P.w) | 0, c = rot ? y : x, r = rot ? x : y; g.strokeStyle = rgba(pal.glow, .8); g.lineWidth = Math.max(1, cs * .08); g.beginPath(); g.arc(x0 + (c + .5) * cs, y0 + (r + .5) * cs, cs * .62, 0, 6.283); g.stroke(); }
  g.restore();
}
window.MineBoard = { create, thumb, PAL, NUMC, sprites };
})();
