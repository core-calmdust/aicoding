// GHOST TRAIN (SFC): the ghosts' palettes, and their extras as 8×8 tiles, for tools/pack.js.
//   ghostPals()  OBJ palettes 4 (A) and 5 (B) of the ghosts; ARM_PAL OBJ palette 3 (the arm's, and the extras' colours)
//   extras()     per kind (course.js KINDS: 3 peek … 8 spider, 9 cog, 10 shell, 11 hand) the pictures drawGhost /
//                drawShot draw besides the face (tools/sprites.js 'gx', and the plain ones made here), cut into 8×8
//                tiles (deduped, flips too) in OBJ palettes 4-7 and 3: a frame is n, then n × (dx, dy, attr, tile), then m,
//                attr = OBJ palette (4-7, or 3) << 1 | h flip $40 | v flip $80 (the OAM attribute's high byte, less the
//                priority), tile = the kind's tile number; a dynamic frame (DYN: the cog turning, the hand rising, the
//                splasher's ripples) has its own m tiles after it (m = 0: none), sent to a turning buffer when it changes.
const SP = require('./sprpack'), MI = require('./misc'), fs = require('fs'), path = require('path');

function ghostPals() { return SP.packGroup(SP.load('ghosts')).palKeys; }
// OBJ palette 3: the arm's six colours, then the extras' own (not lit by the flashlight's colour math, which only
// reaches palettes 4-7: the balloon's body, the portrait, the hand, the cog)
const ARM_PAL = [...'1m8n9l', ...'uwpsFfrBC'];

// a dark stage's palettes 4-7: palette 4 with 'E' → 'u' (the dark balloon's pink: the ghosts on a dark stage never use
// 'E', checked here and in pack.js)
const DK_SWAP = ['E', 'u'];
function DK_PALS() { const g = ghostPals(), a = g[0].slice(), i = a.indexOf(DK_SWAP[0]); if (i < 0) throw new Error('gx: no ' + DK_SWAP[0] + ' in palette 4'); a[i] = DK_SWAP[1]; return [a, g[1], MI.PAL6, MI.PAL7]; }

// plain pictures: { k, px: { 'x,y': key } } about the actor's origin
const P = (k, f) => { const px = {}; f((x, y, w, h, c) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) px[xx + ',' + yy] = c; }); return { k, px }; };
function plain() {
  const out = [];
  // the peeker's eyes glinting in the dark (x ± 3, y − 2)
  out.push(P('peek|eyes', R => { R(-3, -2, 1, 2, 'x'); R(2, -2, 1, 2, 'x'); }));
  // the splasher under the water: the ripples' dots ('x' the first ring, 'y' the others), its eyes (about x, y − 34)
  // (the three rings depend on t % 45 only: one picture per phase, its own tiles sent as it changes — 30 dots as
  // sprites would overrun a line's 32)
  out.push(P('splash|dotx', R => R(0, 0, 1, 1, 'x')));
  for (let p = 0; p < 45; p++) out.push(P('splash|rip' + p, R => { for (let r = 2; r >= 0; r--) { const rr = ((p + r * 15) % 45) / 45 * 14 + 2; for (let a = 1; a < 20; a += 2) { const t = a / 20 * Math.PI * 2; R(Math.round(Math.cos(t) * rr), Math.round(Math.sin(t) * rr * 0.3), 1, 1, r === 0 ? 'x' : 'y'); } } }));
  out.push(P('splash|eyes', R => { R(-3, 3, 1, 1, 'B'); R(2, 3, 1, 1, 'B'); }));
  // the sitter's eyes in its portrait (about the portrait's centre)
  out.push(P('frame|eyes', R => { R(-4, -3, 2, 2, 'p'); R(2, -3, 2, 2, 'p'); }));
  // the dangler's thread: a dot every 2 lines
  out.push(P('spider|thread', R => { for (let y = 0; y < 8; y += 2) R(0, y, 1, 1, '8'); }));
  // a cog's light bar (about its centre: the browser's x − 5, y − 20), filled n of 10
  for (let n = 0; n <= 10; n++) out.push(P('cog|bar' + n, R => { R(-5, -11, 10, 2, '1'); R(-5, -11, n, 2, 'l'); }));
  // the firework shell: rising (its trail under it, about its head), the warning under its spot (dashes of 2 × 1 every
  // 4, the posts at ± 45; about the rail's y − 2), the burst's dots (2 × 2) and the embers (a 3 × 3 coal, its white heart, a spark over it)
  out.push(P('shell|rocket', R => { for (let i = 0; i < 10; i++) R(i & 1, i * 3, 1, 2, i < 3 ? 'l' : i < 6 ? 'n' : 'o'); for (let dy = -2; dy <= 2; dy++) { const w = Math.floor(Math.sqrt(4 - dy * dy)); R(-w, dy, w * 2 + 1, 1, '7'); } }));
  for (const on of [0, 1]) { const c = on ? 'p' : 'n';
    out.push(P('shell|warn' + on, R => { for (let i = -44; i <= 44; i += 4) R(i, 0, 2, 1, c); R(-45, -3, 1, 4, c); R(45, -3, 1, 4, c); })); }
  for (const c of 'pmxC') out.push(P('shell|burst' + c, R => R(0, 0, 2, 2, c)));
  for (const c of 'pmxC') for (const lit of [0, 1]) for (const sp of [0, 1]) out.push(P('shell|em' + c + lit + sp, R => { R(-1, -1, 3, 3, lit ? '7' : c); R(0, 0, 1, 1, '7'); if (sp) R(0, -3, 1, 2, c); }));
  out.push(P('shell|tail', R => R(0, 0, 1, 1, 'l')));
  // the hand: the cracks (|i| ≤ m of the 13 over the rail, and two marks), and the hand at height hh (clipped at the
  // rail), cold or hot (lit), its first finger at −1, 0, 1 (game.js drawShot 'hand', about x, the rail's y)
  for (let m = -1; m <= 5; m++) out.push(P('hand|crack' + m, R => { for (let i = -6; i <= 6; i++) if (Math.abs(i) <= m) R(i, -1 + (i & 1), 1, 1, '1'); R(-2, -3, 1, 2, '1'); R(3, -2, 1, 1, '1'); }));
  for (const hh of HAND_H) for (const hot of [0, 1]) for (const wv of (hh === 16 ? [-1, 0, 1] : [0])) out.push(handPic(hh, hot, wv));
  return out;
}
// the heights the hand shows: rising min(16, (t − 50) × 3), sinking (126 − t) × 2
const HAND_H = [2, 3, 4, 6, 8, 9, 10, 12, 14, 15, 16];
function handPic(hh, hot, wv) {
  const c0 = hot ? 'l' : 'B', c1 = hot ? 'm' : 'C';
  return P('hand|h' + hh + '_' + hot + '_' + (wv + 1), R0 => {
    const R = (x, y, w, h, c) => { const y1 = Math.min(y + h, 0); if (y1 > y) R0(x, y, w, y1 - y, c); };   // (clipped at the rail: y < 0)
    const by = -hh;
    R(-3, by + 7, 7, hh, '1'); R(-2, by + 7, 5, hh, c1); R(-2, by + 7, 1, hh, c0);
    R(-5, by + 1, 11, 8, '1'); R(-4, by + 2, 9, 6, c0); R(-4, by + 6, 9, 2, c1);
    for (let i = 0; i < 4; i++) { const fx = -4 + i * 3 + (i === 0 ? wv : 0), d = i === 0 || i === 3 ? 2 : 0; R(fx, by - 4 + d, 2, 6, '1'); R(fx, by - 3 + d, 1, 4, c0); }
    R(5, by + 3, 3, 2, '1'); R(5, by + 3, 2, 1, c0);
  });
}

// a picture → { k, pix: Map 'x,y' → key } (browser pictures snapped to the game palette)
function pixels(f) {
  if (f.px) return new Map(Object.entries(f.px));
  const m = new Map(), d = Buffer.from(f.b64, 'base64');
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const o = (y * f.w + x) * 4; if (d[o + 3] >= 128) m.set((x - f.ox) + ',' + (y - f.oy), SP.snap(d[o], d[o + 1], d[o + 2])); }
  return m;
}

// colours a kind's browser pictures are snapped into (the cog's smooth shading in its own four)
const SNAP = { cog: [...'1mln'] };
const DYN = /^(cog\|cog|hand\|h|splash\|rip)\d/;
const KN = { peek: 3, bal: 4, splash: 5, comet: 6, frame: 7, spider: 8, cog: 9, shell: 10, hand: 11 };
// → { kinds: { k: { tiles: [Buffer 32], frames: [{ name, buf }] } }, pals }
function extras() {
  const pals0 = ghostPals().concat([MI.PAL6, MI.PAL7, ARM_PAL]), all = SP.load('gx').concat(plain());
  // a dark stage's balloon (unlit): drawn in palettes 4-7 only, the ones the dark's colour math reaches (palette 3 stays
  // bright: its 'u' and 'w' glowed in the dark). Palette 4's 'E' (only the sitter's, which no dark stage has) is 'u' on
  // a dark stage (pack.js SPR_GHOSTS_PAL_DK); frames 'dk0'-'dk7' after the 16 'top' ones
  for (const f of SP.load('gx')) { const m = /^bal\|top(\d)0$/.exec(f.k); if (m) all.push(Object.assign({}, f, { k: 'bal|dk' + m[1], pals: DK_PALS() })); }
  const nearest = (k, pl) => { const c = SP.PAL[k]; let best = pl[0], bd = 1e9; for (const q of pl) { const p = SP.PAL[q], d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < bd) { bd = d; best = q; } } return best; };
  const kinds = {};
  for (const f of all) {
    const pals = f.pals || pals0, [kn, name] = f.k.split('|'), K0 = kinds[kn] || (kinds[kn] = { tiles: [], keys: new Map(), frames: [] });
    const dyn = DYN.test(f.k), K = dyn ? { tiles: [], keys: new Map() } : K0;
    const pix = pixels(f); if (SNAP[kn]) for (const [p, k] of pix) pix.set(p, nearest(k, SNAP[kn]));
    if (!pix.size) { K0.frames.push({ name, buf: Buffer.from([0, 0]) }); continue; }
    const pts = [...pix.keys()].map(s => s.split(',').map(Number)), x0 = Math.min(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1]));
    // the grid phase with the fewest tiles
    let best = null;
    for (let gy = 0; gy < 8; gy++) for (let gx = 0; gx < 8; gx++) {
      const cells = new Map();
      for (const [x, y] of pts) { const cx = Math.floor((x - x0 + gx) / 8), cy = Math.floor((y - y0 + gy) / 8), key = cx + ',' + cy; if (!cells.has(key)) cells.set(key, [x0 - gx + cx * 8, y0 - gy + cy * 8]); }
      if (!best || cells.size < best.length) best = [...cells.values()];
    }
    const ents = [];
    for (const [tx, ty] of best) {
      // the tile's colours → a palette that holds them all, else the one that holds most (the rest drawn by a second
      // sprite in another palette when it has them, or snapped)
      const cols = new Map(); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const k = pix.get((tx + x) + ',' + (ty + y)); if (k) cols.set(x + ',' + y, k); }
      const set = new Set(cols.values()), parts = [];
      let left = new Set(set);
      while (left.size) {
        let pi = -1, n = 0; pals.forEach((pl, i) => { const c = [...left].filter(k => pl.includes(k)).length; if (c > n) { n = c; pi = i; } });
        if (pi < 0) { // colours in no palette: snapped into the palette of the tile's main part
          if (f.pals) throw new Error('gx ' + f.k + ': colours ' + [...left] + ' in none of its palettes');
          const into = parts.length ? parts[0].pi : 0; for (const k of left) { const s = nearest(k, pals[into]); console.log('gx: ' + f.k + ' colour ' + k + ' → ' + s); for (const [p, q] of cols) if (q === k) cols.set(p, s); parts.length ? parts[0].ks.add(s) : parts.push({ pi: into, ks: new Set([s]) }); }
          break; }
        const ks = new Set([...left].filter(k => pals[pi].includes(k))); parts.push({ pi, ks }); for (const k of ks) left.delete(k);
      }
      for (const { pi, ks } of parts) {
        const idx = Array.from({ length: 64 }, (_, i) => { const k = cols.get((i & 7) + ',' + (i >> 3)); return k && ks.has(k) ? pals[pi].indexOf(k) + 1 : 0; });
        // dedupe with flips
        let tn = -1, fl = 0;
        for (const [h, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const key = idx.map((_, i) => { const x = i & 7, y = i >> 3; return idx[(v ? 7 - y : y) * 8 + (h ? 7 - x : x)]; }).join(','); if (K.keys.has(key)) { tn = K.keys.get(key); fl = (h ? 0x40 : 0) | (v ? 0x80 : 0); break; } }
        if (tn < 0) { tn = K.tiles.length; K.keys.set(idx.join(','), tn); K.tiles.push(MI.tile((x, y) => idx[y * 8 + x])); }
        ents.push([tx, ty, ((pi === 4 ? 3 : 4 + pi) << 1) | fl, tn]);
      }
    }
    const buf = Buffer.alloc(2 + ents.length * 4); buf[0] = ents.length; buf[1 + ents.length * 4] = dyn ? K.tiles.length : 0;
    // (as src/enemy.s GxGo reads them: dx, dy + 128; a set's tile t already as its place in the set's VRAM,
    // (t >> 2) × 2 + [0, 1, 16, 17][t & 3]; a frame's own tiles as they are)
    const SUBT = [0, 1, 16, 17];
    ents.forEach(([x, y, a, t], i) => { buf[1 + i * 4] = x + 128; buf[2 + i * 4] = y + 128; buf[3 + i * 4] = a; buf[4 + i * 4] = dyn ? t : (t >> 2) * 2 + SUBT[t & 3]; });
    K0.frames.push(dyn ? { name, buf, tiles: K.tiles } : { name, buf });
    if (dyn && K.tiles.length > 16) throw new Error('gx ' + f.k + ': over 16 tiles');
  }
  for (const k in kinds) if (kinds[k].tiles.length > 255) throw new Error('gx ' + k + ': ' + kinds[k].tiles.length + ' tiles');
  return { kinds, pals: pals0, KN };
}
// does any face (tools/sprites.js 'ghosts') or extra of these kinds use colour key? (KN's names; 'bal' for the balloon)
function usesKey(ks, key) {
  const of = k => ks.includes(k.split(/[|_\d]/)[0]);
  for (const f of SP.load('ghosts')) if (of(f.k) && [...pixels(f).values()].includes(key)) return f.k;
  for (const f of SP.load('gx').concat(plain())) if (of(f.k) && [...pixels(f).values()].includes(key)) return f.k;
  return null;
}
module.exports = { ghostPals, extras, KN, HAND_H, ARM_PAL, DK_SWAP, usesKey };
if (require.main === module) { const r = extras(); for (const k in r.kinds) { const K = r.kinds[k]; console.log(k, 'tiles', K.tiles.length, 'dyn tiles max', Math.max(0, ...K.frames.map(f => f.tiles ? f.tiles.length : 0)), 'frames', K.frames.length, 'sprites max', Math.max(...K.frames.map(f => f.buf[0]))); } }
