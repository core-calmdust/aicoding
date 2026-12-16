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
  // (opts.kmerge: [[key pattern, { key: key }], …] merges for some poses only)
  const pix = frames.map(f => { const km = (opts.kmerge || []).filter(([re]) => re.test(f.k)).reduce((o, [, m]) => Object.assign(o, m), {});
    return keysOf(f).map(k => k && (km[k] || mg[k] || k)); });
  // palette B: every colour not in A, then the A colours that most often share a piece with them
  const used = new Map();
  pix.forEach(p => p.forEach(k => { if (k) used.set(k, (used.get(k) || 0) + 1); }));
  if (!opts.palB && used.size <= 15) palA = [];        // all in the boss's own palette: no piece drawn twice
  const only = [...used.keys()].filter(k => !palA.includes(k)).sort((a, b) => used.get(b) - used.get(a));
  if (!opts.palB && only.length > 15) throw new Error('boss: ' + only.length + ' colours outside palette A: ' + only.join(''));
  // the grid: the phase (relative to the boss's origin) that needs the fewest pieces over all poses
  const at = (f, p, x, y) => (x < 0 || y < 0 || x >= f.w || y >= f.h) ? null : p[y * f.w + x];
  // (opts.perPose: each pose on the grid phase that needs the fewest sprites for it: small parts drawn on their own)
  const cells = (gx, gy, fn, only1) => frames.forEach((f, fi) => {
    if (only1 != null && fi !== only1) return;
    if (opts.perPose && ph) { gx = ph[fi][0]; gy = ph[fi][1]; }
    const x0 = Math.floor((-f.ox - gx) / 16) * 16 + gx + f.ox, y0 = Math.floor((-f.oy - gy) / 16) * 16 + gy + f.oy;
    for (let y = y0 - 16; y < f.h; y += 16) for (let x = x0 - 16; x < f.w; x += 16) {
      if (x + 16 <= 0 || y + 16 <= 0) continue;
      const s = new Set(); for (let yy = 0; yy < 16; yy++) for (let xx = 0; xx < 16; xx++) { const k = at(f, pix[fi], x + xx, y + yy); if (k) s.add(k); }
      if (s.size) fn(fi, x, y, s);
    }
  });
  let ph = null;
  // (opts.bottom: poses whose pieces end at the picture's bottom edge: THE MANOR's mouth, kept off the lines below it)
  if (opts.perPose) ph = frames.map((f, fi) => { let b = null; const bot = opts.bottom && opts.bottom.test(f.k) ? (((f.h - f.oy) % 16) + 16) % 16 : -1;
    for (let gy = 0; gy < 16; gy++) for (let gx = 0; gx < 16; gx++) { if (bot >= 0 && gy !== bot) continue; let n = 0; cells(gx, gy, () => n++, fi); if (!b || n < b[2]) b = [gx, gy, n]; } return b; });
  const co = new Map();
  cells(0, 0, (fi, x, y, s) => { if ([...s].some(k => only.includes(k))) for (const k of s) if (palA.includes(k)) co.set(k, (co.get(k) || 0) + 1); });
  const lead = (opts.lead || []).filter(k => used.has(k)), head = lead.concat(only.filter(k => !lead.includes(k)));
  for (const k of opts.extra || []) if (!head.includes(k)) head.push(k);   // (colours only the small parts use)
  const palB = opts.palB || head.concat([...co.keys()].sort((a, b) => co.get(b) - co.get(a)).filter(k => !head.includes(k)).slice(0, 15 - head.length));
  // (opts.pin: colours at a fixed index of palette B: THE MANOR's 'q' where the ghosts' own palette B has it, so that the
  // one red pixel of the sheet ghosts it lets out shows right while palette 5 is the boss's)
  for (const [k, i] of Object.entries(opts.pin || {})) { const j = palB.indexOf(k); if (j >= 0 && j !== i - 1) { while (palB.length < i) palB.push(palB[palB.length - 1]); [palB[i - 1], palB[j]] = [palB[j], palB[i - 1]]; } }
  const pals = [palA, palB], idx = pals.map(pl => { const o = {}; pl.forEach((k, i) => o[k] = i + 1); return o; });
  let best = null;
  for (let gy = 0; gy < 16; gy += 4) for (let gx = 0; gx < 16; gx += 4) {
    const pieces = new Map(), poses = {};
    cells(gx, gy, (fi, x, y, s) => {
      const f = frames[fi], p = pix[fi];
      const pi = [1, 0].find(i => [...s].every(k => idx[i][k]));
      if (pi == null && !palA.length) throw new Error('boss: colour not in palette');   // (B first: the boss's own)
      for (const k of s) if (!idx[0][k] && !idx[1][k]) throw new Error('boss: colour ' + k + ' in neither palette (' + f.k + ')');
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
const MERGE = { ring: { 0: '1', D: '7', w: '5' }, clock: { 0: '1', 2: '1', I: '1', o: 'd', j: 'i' }, storm: { 0: '1', D: '7' },
  manor: { 0: '1', h: 'i', F: 'e', 4: 'H', 3: 'H', D: '7', B: 'x', p: 'q', c: 'n', d: 'e' } };
// per boss: colours put first in palette B (KING CUCKOO: its outline at index 1 as in palette A, so that one white
// palette with index 1 = 'E' flashes the pieces of both)
const LEAD = { clock: ['1'] }, EXTRA = { clock: ['9'], storm: ['p', '8'], manor: ['7', 'q'] }, PERPOSE = { clock: 1, storm: 1, manor: 1 };   // (PERPOSE: small parts each on its own grid phase)
// THE MANOR: its body's own merges (the light post and the one white pixel; the panes keep '6'), and the poses drawn
// as another half a turn on (the furniture's turns 4-7: 0-3 flipped both ways)
const BMERGE = { manor: { 6: '8', 7: '8' } }, PIN = { manor: { q: 3 } }, BOTTOM = { manor: /^(dm|lit)/ }, KMERGE = { manor: [[/^p[oh]$/, { q: 't', p: 't' }], [/^du/, { 9: '8' }]] }, ROT180 = { manor: k => /^f[cr][4-7]$/.test(k) ? k.slice(0, 2) + (+k[2] - 4) : null };
module.exports = { pack, keysOf, MERGE, LEAD, EXTRA, PERPOSE, BMERGE, ROT180, PIN, BOTTOM, KMERGE };

if (require.main === module) {
  const fs = require('fs'), path = require('path'), SP = require('./sprpack');
  const palA = SP.packGroup(SP.load('ghosts')).palKeys[0];
  for (const k of process.argv.slice(2)) {
    const fr = JSON.parse(fs.readFileSync(path.join(__dirname, '../build/spr/boss-' + k + '.json')));
    const body = k.endsWith('-sm') ? pack(JSON.parse(fs.readFileSync(path.join(__dirname, '../build/spr/boss-' + k.replace(/-sm$/, '') + '.json'))), palA, { merge: MERGE[k.replace(/-sm$/, '')], lead: LEAD[k.replace(/-sm$/, '')], extra: EXTRA[k.replace(/-sm$/, '')] }) : null;
    const r = pack(fr, palA, { merge: MERGE[k.replace(/-sm$/, '')], lead: LEAD[k.replace(/-sm$/, '')], extra: EXTRA[k.replace(/-sm$/, '')], perPose: body && PERPOSE[k.replace(/-sm$/, '')], palB: body && body.palB });
    const n = Object.values(r.poses).map(p => p.length);
    console.log(k, 'palette B', r.palB.join(''), 'pieces', r.pieces.length, 'per pose', Math.min(...n), '-', Math.max(...n), 'grid', r.gx, r.gy);
  }
}
