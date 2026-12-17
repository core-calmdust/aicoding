// GHOST TRAIN (SFC): the sprite frames tools/sprites.js drew → OBJ tiles in 16×16 pieces, for tools/pack.js.
// A group has one 15-colour palette. A frame is stored as
//   n (pieces), then n × (dx, dy, palette 0/1) (dx, dy signed: the piece's top-left from the actor's origin),
//   then the tile data by double rows of 8 pieces: the top halves (2 tiles each) of the row's pieces, then the bottom halves.
// The game DMAs a double row's two halves into its VRAM rows (16 tiles apart) and points piece k at tile base + 2k.
const fs = require('fs'), path = require('path');
const C = require('./conv');
const CORE = fs.readFileSync(path.join(__dirname, '../../../bitbox/js/core.js'), 'utf8');
const PAL = {}; for (const m of CORE.slice(CORE.indexOf('const PAL = {'), CORE.indexOf('};', CORE.indexOf('const PAL = {'))).matchAll(/'?(\w)'?: '#(\w{6})'/g)) PAL[m[1]] = [parseInt(m[2].slice(0, 2), 16), parseInt(m[2].slice(2, 4), 16), parseInt(m[2].slice(4, 6), 16)];
const PK = Object.keys(PAL);
const snap = (r, g, b) => { let best = null, bd = 1e9; for (const k of PK) { const p = PAL[k], d = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2; if (d < bd) { bd = d; best = k; } } return best; };

function load(name) { return JSON.parse(fs.readFileSync(path.join(__dirname, '../build/spr', name + '.json'))); }

// frames → { pal: [15-bit colours, index 1..], frames: [Buffer] }
function packGroup(frames, opts) {
  opts = opts || {};
  // snap to the game palette and collect the colours
  const used = new Map();
  const pix = frames.map(f => {
    if (f.px) { f.px.forEach(k => { if (k) used.set(k, (used.get(k) || 0) + 1); }); return f.px; }   // already palette keys
    const d = Buffer.from(f.b64, 'base64'), p = new Array(f.w * f.h).fill(null);
    for (let i = 0; i < f.w * f.h; i++) if (d[i * 4 + 3] >= 128) { const k = snap(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); p[i] = k; used.set(k, (used.get(k) || 0) + 1); }
    return p;
  });
  // one palette if the colours fit, else two: A = the commonest 15, B = the rest plus the colours that most often sit
  // beside them in a piece; a piece takes the palette that holds all its colours, or is drawn twice (A part, B part)
  const keys = [...used.keys()].sort((a, b) => used.get(b) - used.get(a));
  let pals = [keys.slice(0, 15)];
  const rest = opts.pals ? [] : keys.slice(15);
  if (opts.pals) { pals = opts.pals; for (const k of keys) if (!pals.some(pl => pl.includes(k))) throw new Error('colour ' + k + ' in no palette'); }
  if (rest.length) {
    if (rest.length > 15) throw new Error('sprite group has ' + keys.length + ' colours: ' + keys.join(''));
    const co = new Map();
    frames.forEach((f, fi) => { const p = pix[fi]; for (let y = 0; y < f.h; y += 8) for (let x = 0; x < f.w; x += 8) { const s = new Set(); for (let yy = y; yy < Math.min(f.h, y + 16); yy++) for (let xx = x; xx < Math.min(f.w, x + 16); xx++) if (p[yy * f.w + xx]) s.add(p[yy * f.w + xx]); if ([...s].some(k => rest.includes(k))) for (const k of s) if (!rest.includes(k)) co.set(k, (co.get(k) || 0) + 1); } });
    pals.push(rest.concat([...co.keys()].sort((a, b) => co.get(b) - co.get(a)).slice(0, 15 - rest.length)));
  }
  const idxs = pals.map(pl => { const o = {}; pl.forEach((k, i) => o[k] = i + 1); return o; });
  const pal = pals.map(pl => pl.map(k => C.c15(...PAL[k])));
  const out = frames.map((f, fi) => {
    const p = pix[fi];
    const has = (x, y) => !(x < 0 || y < 0 || x >= f.w || y >= f.h) && p[y * f.w + x];
    // the 16×16 grid phase that needs the fewest pieces
    let best = null;
    for (const [gx, gy] of [[0, 0], [8, 0], [0, 8], [8, 8], [4, 4], [4, 0], [0, 4], [12, 12]]) {
      const pcs = [];
      for (let y = -gy; y < f.h; y += 16) for (let x = -gx; x < f.w; x += 16) {
        const s = new Set(); for (let yy = 0; yy < 16; yy++) for (let xx = 0; xx < 16; xx++) { const k = has(x + xx, y + yy); if (k) s.add(k); }
        if (!s.size) continue;
        const pi = idxs.findIndex(ix => [...s].every(k => ix[k]));
        if (pi >= 0) pcs.push([x, y, pi, null]);
        else if (idxs.length < 3) { const inA = k => !!idxs[0][k]; pcs.push([x, y, 0, inA], [x, y, 1, k => !inA(k)]); }
        else {   // (3+ palettes) drawn once per palette:
          const left = new Set(s), own = new Map();   // the palette that holds the most of what is left, again and again
          while (left.size) { let q = 0, n = -1; idxs.forEach((ix, i) => { const m = [...left].filter(k => ix[k]).length; if (m > n) { n = m; q = i; } });
            for (const k of [...left]) if (idxs[q][k]) { own.set(k, q); left.delete(k); } }
          for (const q of [...new Set(own.values())].sort()) pcs.push([x, y, q, k => own.get(k) === q]);
        }
      }
      if (!best || pcs.length < best.length) best = pcs;
    }
    if (best.length > (opts.maxPieces || 16)) throw new Error('frame ' + f.k + ' needs ' + best.length + ' pieces');
    const tile = (x0, y0, pi, keep) => { const t = Buffer.alloc(32); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const k = has(x0 + x, y0 + y); if (!k || (keep && !keep(k))) continue; const c = idxs[pi][k]; for (let b = 0; b < 4; b++) if (c >> b & 1) t[(b >> 1) * 16 + y * 2 + (b & 1)] |= 0x80 >> x; } return t; };
    // header: n, then (dx, dy, palette) per piece
    const head = Buffer.alloc(1 + best.length * 3); head[0] = best.length;
    best.forEach(([x, y, pi], i) => {
      // (DrawFrame's fast way for an actor well inside the screen counts on pieces within −64 … +47 of the origin)
      if (x - f.ox < -64 || x - f.ox > 47 || y - f.oy < -64 || y - f.oy > 47) throw new Error('frame ' + f.k + ': a piece beyond −64 … +47');
      head.writeInt8(x - f.ox, 1 + i * 3); head.writeInt8(y - f.oy, 2 + i * 3); head[3 + i * 3] = pi; });
    const parts = [head];
    for (let r = 0; r < best.length; r += 8) {
      const row = best.slice(r, r + 8);
      for (const [x, y, pi, k] of row) parts.push(tile(x, y, pi, k), tile(x + 8, y, pi, k));
      for (const [x, y, pi, k] of row) parts.push(tile(x, y + 8, pi, k), tile(x + 8, y + 8, pi, k));
    }
    return Buffer.concat(parts);
  });
  return { pal, palKeys: pals, idxs, frames: out, maxPieces: Math.max(...out.map(b => b[0])) };
}
module.exports = { load, packGroup, PAL, snap };
if (require.main === module) for (const g of process.argv.slice(2)) { const r = packGroup(load(g)); console.log(g, 'palettes', r.pal.map(p => p.length), 'frames', r.frames.length, 'max pieces', r.maxPieces, 'bytes', r.frames.reduce((a, b) => a + b.length, 0)); }
