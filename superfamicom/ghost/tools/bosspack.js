// GHOST TRAIN (SFC): a boss's poses (tools/extract-boss.js) → 16×16 OBJ pieces on one grid fixed to the boss, shared
// between poses (claude/sfc-ghost-spec.md §14). Two palettes: A = the ghosts' first palette as it is (the popcorn and
// the boss share it), B = the boss's own (OBJ palette 5 while the boss is on). A piece whose colours are not all in one
// of them is drawn twice (the A part and the B part).
//   pack(frames, palA) → { palB: [keys], pal15B: [15-bit colours], pieces: [Buffer 128 (4 tiles: TL TR BL BR)],
//                          poses: { key: [[dx, dy, piece, pal 0/1], …] }, gx, gy }
const C = require('./conv');
const { PAL, snap } = require('./sprpack');

function keysOf(f) {
  const d = Buffer.from(f.b64, 'base64'), p = new Array(f.w * f.h).fill(null);
  for (let i = 0; i < f.w * f.h; i++) if (d[i * 4 + 3] >= 128) p[i] = snap(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  return p;
}

// opts.merge: { key: key } colours drawn as another (a boss over 15 colours brought into its own palette alone)
function pack(frames, palA, opts) {
  opts = opts || {};
  const mg = opts.merge || {};
  const pix = frames.map(f => keysOf(f).map(k => k && (mg[k] || k)));
  // palette B: every colour not in A, then the A colours that most often share a piece with them
  const used = new Map();
  pix.forEach(p => p.forEach(k => { if (k) used.set(k, (used.get(k) || 0) + 1); }));
  if (!opts.palB && used.size <= 15) palA = [];        // all in the boss's own palette: no piece drawn twice
  const only = [...used.keys()].filter(k => !palA.includes(k)).sort((a, b) => used.get(b) - used.get(a));
  if (!opts.palB && only.length > 15) throw new Error('boss: ' + only.length + ' colours outside palette A: ' + only.join(''));
  // the grid: the phase (relative to the boss's origin) that needs the fewest pieces over all poses
  const at = (f, p, x, y) => (x < 0 || y < 0 || x >= f.w || y >= f.h) ? null : p[y * f.w + x];
  const cells = (gx, gy, fn) => frames.forEach((f, fi) => {
    const x0 = Math.floor((-f.ox - gx) / 16) * 16 + gx + f.ox, y0 = Math.floor((-f.oy - gy) / 16) * 16 + gy + f.oy;
    for (let y = y0 - 16; y < f.h; y += 16) for (let x = x0 - 16; x < f.w; x += 16) {
      if (x + 16 <= 0 || y + 16 <= 0) continue;
      const s = new Set(); for (let yy = 0; yy < 16; yy++) for (let xx = 0; xx < 16; xx++) { const k = at(f, pix[fi], x + xx, y + yy); if (k) s.add(k); }
      if (s.size) fn(fi, x, y, s);
    }
  });
  const co = new Map();
  cells(0, 0, (fi, x, y, s) => { if ([...s].some(k => only.includes(k))) for (const k of s) if (palA.includes(k)) co.set(k, (co.get(k) || 0) + 1); });
  const palB = opts.palB || only.concat([...co.keys()].sort((a, b) => co.get(b) - co.get(a)).slice(0, 15 - only.length));
  const pals = [palA, palB], idx = pals.map(pl => { const o = {}; pl.forEach((k, i) => o[k] = i + 1); return o; });
  let best = null;
  for (let gy = 0; gy < 16; gy += 4) for (let gx = 0; gx < 16; gx += 4) {
    const pieces = new Map(), poses = {};
    cells(gx, gy, (fi, x, y, s) => {
      const f = frames[fi], p = pix[fi];
      const pi = [1, 0].find(i => [...s].every(k => idx[i][k]));
      if (pi == null && !palA.length) throw new Error('boss: colour not in palette');   // (B first: the boss's own)
      const parts = pi != null ? [[pi, null]] : [[0, k => !!idx[0][k] && !idx[1][k]], [1, k => !!idx[1][k]]];
      for (const [pl, keep] of parts) {
        const b = Buffer.alloc(128);
        for (let q = 0; q < 4; q++) for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) {
          const k = at(f, p, x + (q & 1) * 8 + xx, y + (q >> 1) * 8 + yy); if (!k || (keep && !keep(k))) continue;
          const c = idx[pl][k]; for (let bit = 0; bit < 4; bit++) if (c >> bit & 1) b[q * 32 + (bit >> 1) * 16 + yy * 2 + (bit & 1)] |= 0x80 >> xx;
        }
        if (b.every(v => !v)) continue;
        const h = b.toString('hex') + pl; if (!pieces.has(h)) pieces.set(h, { b, i: pieces.size });
        (poses[f.k] = poses[f.k] || []).push([x - f.ox, y - f.oy, pieces.get(h).i, pl]);
      }
    });
    if (!best || pieces.size < best.pieces.size) best = { pieces, poses, gx, gy };
  }
  const pieces = [...best.pieces.values()].sort((a, b) => a.i - b.i).map(o => o.b);
  return { palB, pal15B: palB.map(k => C.c15(...PAL[k])), pieces, poses: best.poses, gx: best.gx, gy: best.gy };
}
// per boss: the colours folded into others so that the boss fits its own palette (OBJ 5) alone
const MERGE = { ring: { 0: '1', D: '7', w: '5' } };
module.exports = { pack, keysOf, MERGE };

if (require.main === module) {
  const fs = require('fs'), path = require('path'), SP = require('./sprpack');
  const palA = SP.packGroup(SP.load('ghosts')).palKeys[0];
  for (const k of process.argv.slice(2)) {
    const fr = JSON.parse(fs.readFileSync(path.join(__dirname, '../build/spr/boss-' + k + '.json')));
    const body = k.endsWith('-sm') ? pack(JSON.parse(fs.readFileSync(path.join(__dirname, '../build/spr/boss-' + k.replace(/-sm$/, '') + '.json'))), palA, { merge: MERGE[k.replace(/-sm$/, '')] }) : null;
    const r = pack(fr, palA, { merge: MERGE[k.replace(/-sm$/, '')], palB: body && body.palB });
    const n = Object.values(r.poses).map(p => p.length);
    console.log(k, 'palette B', r.palB.join(''), 'pieces', r.pieces.length, 'per pose', Math.min(...n), '-', Math.max(...n), 'grid', r.gx, r.gy);
  }
}
