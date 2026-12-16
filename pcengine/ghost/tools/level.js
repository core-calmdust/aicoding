// GHOST TRAIN (PC Engine): a level's course and contents for the game (src/level.h reads it), from the browser version's
// own stages.js / physics.js. Levels: 0-15 the stages (stages.js DEFS order), 16-25 the tutorial's lessons, 26 the bonus.
//   node pcengine/ghost/tools/level.js [level...] -> build/l<N>.bin
// Layout (little-endian; u16 unless said): see HEAD below for the header words. Then:
//   rails: nrails × 16 bytes { s16 x0, s16 x1, s16 y0, s16 y1, u16 seg (offset of its first segment), u8 nseg, u8 main,
//          u8 nnext, u8 up, u8 down, u8 def }  (the rail that carries on from its end: ↑ / ↓ / neither; 255 = none)
//   segments: 12 bytes { s16 xa, s16 ya, s16 dy, u16 w, u16 inv (65536 / w, 65535 at most), s16 k (dy·π/2/w · 4096) }
//     a rail's height at x in segment [xa, xa + w): ya + dy·(1 − cos πt)/2, its slope k·sin(πt)/4096, t = (x − xa)/w
//   waves: 8 bytes { u16 x, u8 kind (WAVES), u8 gi0 (the stage's number of its first ghost, 255 none), s16 y, s16 p }
//          p: sheet fix + dx·2, pop n, imp route (1 = down), balloon dx, splash h, comet dy · 100, hand dx, spider ph
//   items: 6 bytes { u8 kind (ITEMS), u8 0, u16 x, s16 y }
//   gaps: 4 bytes { u16 x, u16 w };  cps: u16 x;  signs: 4 bytes { u16 x, s16 y };  tups: 4 bytes { u16 x, s16 y } (the tutorial's upper road)
//   dash: 4 bytes { u16 x, s16 y } (the BIG JUMP signs: L.dashes, physics.js Track.big)
'use strict';
const fs = require('fs'), path = require('path');
const GB = path.join(__dirname, '../../../bitbox/games/ghost');
require(path.join(GB, 'physics.js')); require(path.join(GB, 'stages.js'));
const Ph = globalThis.GhostPhys, ST = globalThis.GhostStages;
const WAVES = ['sheet', 'pop', 'peek', 'bal', 'splash', 'comet', 'frame', 'spider', 'cog', 'shell', 'hand', 'balloon', 'imp'];
const ITEMS = ['tk', 'bat', 'candy', 'apple'];
const BOSS = [undefined, 'ring', 'clock', 'storm', 'manor'];
const MUSIC = ['st1', 'st2', 'st3', 'st4', 'st5', 'boss', 'ending', 'story', 'start', 'clear', 'title'];
const HEAD = ['nrails', 'H', 'goal', 'x1', 'bossX', 'lap', 'boss', 'flags', 'music', 'ncps', 'nwaves', 'nitems', 'ngaps', 'tkMax', 'total',
  'nsigns', 'oRails', 'oSegs', 'oWaves', 'oItems', 'oGaps', 'oCps', 'oSigns', 'nseg', 'tut', 'theme', 'ntups', 'oTups', 'ndash', 'oDash'];
const THEMES = ['midway', 'carousel', 'mirror', 'circus', 'lake', 'tunnel', 'clock', 'belfry', 'ferris', 'stars', 'pier', 'storm', 'grave', 'halls', 'attic', 'manor'];
function levelOf(n) {
  if (n < 16) return ST.build(n);
  if (n < 16 + ST.TUT.length) return ST.buildTut(n - 16);
  return ST.buildBonus();
}
function build(n) {
  const L = levelOf(n);
  const u16 = (v) => { if (!Number.isFinite(v)) throw new Error('bad value ' + v); return Math.round(v) & 0xFFFF; };
  const rails = [], segs = [];
  L.rails.forEach((r) => {
    const nx = Ph.nexts(L, r).map((q) => L.rails.indexOf(q));
    const pickI = (inp) => (nx.length ? L.rails.indexOf(Ph.pick(nx.map((i) => L.rails[i]), inp)) : 255);
    rails.push({ x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1, seg: segs.length, nseg: r.pts.length - 1, main: r.main ? 1 : 0, nnext: nx.length,
      up: pickI({ u: 1 }), down: pickI({ d: 1 }), def: pickI({}) });
    for (let i = 0; i + 1 < r.pts.length; i++) {
      const [xa, ya] = r.pts[i], [xb, yb] = r.pts[i + 1], w = xb - xa, dy = yb - ya;
      if (w <= 0 || w !== Math.round(w) || xa !== Math.round(xa) || ya !== Math.round(ya) || yb !== Math.round(yb)) throw new Error('segment ' + [xa, ya, xb, yb]);
      segs.push({ xa, ya, dy, w, inv: Math.min(65535, Math.floor(65536 / w)), k: Math.round(dy * Math.PI / 2 / w * 4096) });
    }
  });
  const waves = L.waves.map((w, i) => {
    const [x, k, y, o] = w, kind = WAVES.indexOf(k); if (kind < 0) throw new Error('wave ' + k);
    const p = !o ? 0 : k === 'sheet' ? (o.fix ? 1 : 0) + (o.dx || 0) * 2 : k === 'pop' ? (o.n || 4) : k === 'imp' ? (o.route === 'down' ? 1 : 0) : k === 'balloon' || k === 'hand' ? (o.dx || 0)
      : k === 'splash' ? (o.h || 62) : k === 'comet' ? Math.round((o.dy || 0.45) * 100) : k === 'spider' ? (o.ph || 0) : 0;
    if (o) for (const key of Object.keys(o)) if (!{ sheet: ['fix', 'dx'], pop: ['n'], imp: ['route'], balloon: ['dx'], hand: ['dx'], splash: ['h'], comet: ['dy'], spider: ['ph'] }[k]?.includes(key)) throw new Error('wave option ' + k + '.' + key);
    return { x, kind, gi: L.gi0 && L.gi0[i] != null ? L.gi0[i] : 255, y: y == null ? 0 : y, p };
  });
  const items = L.items.map((it) => { const k = ITEMS.indexOf(it.k); if (k < 0) throw new Error('item ' + it.k); return { k, x: it.x, y: it.y }; })
  items.sort((a, b) => a.x - b.x);   // by x: the ROM looks only at the items from it_lo on (S.got's bits follow this order)

  const gaps = L.marks.filter((m) => m.k === 'gap').sort((a, b) => a.x - b.x);   // (in x order: pred.c near_gap walks them)
  const H = { nrails: rails.length, H: L.H, goal: L.goal || 0, x1: L.x1, bossX: L.bossX || 0, lap: L.lap || 0, boss: BOSS.indexOf(L.boss),
    flags: (L.dark ? 1 : 0) | (L.attic ? 2 : 0) | (L.bonus ? 4 : 0), music: MUSIC.indexOf(L.music), ncps: L.cps.length, nwaves: waves.length,
    nitems: items.length, ngaps: gaps.length, tkMax: L.tkMax || 0, total: L.total || 0, nsigns: (L.signs || []).length, nseg: segs.length,
    tut: L.tut ? n - 15 : 0, theme: THEMES.indexOf(L.theme), ntups: (L.tups || []).length, ndash: (L.dashes || []).length };
  if (H.music < 0 || H.theme < 0 || H.boss < 0) throw new Error('level ' + n + ' music/theme/boss');
  const hb = HEAD.length * 2;
  H.oRails = hb; H.oSegs = H.oRails + rails.length * 16; H.oWaves = H.oSegs + segs.length * 12; H.oItems = H.oWaves + waves.length * 8;
  H.oGaps = H.oItems + items.length * 6; H.oCps = H.oGaps + gaps.length * 4; H.oSigns = H.oCps + L.cps.length * 2;
  H.oTups = H.oSigns + H.nsigns * 4; H.oDash = H.oTups + H.ntups * 4;
  const size = H.oDash + H.ndash * 4, b = Buffer.alloc(size);
  HEAD.forEach((k, i) => b.writeUInt16LE(u16(H[k]), i * 2));
  rails.forEach((r, i) => { const o = H.oRails + i * 16; [r.x0, r.x1, r.y0, r.y1, r.seg * 12 + H.oSegs].forEach((v, j) => b.writeUInt16LE(u16(v), o + j * 2)); [r.nseg, r.main, r.nnext, r.up, r.down, r.def].forEach((v, j) => { b[o + 10 + j] = v; }); });
  segs.forEach((s, i) => { const o = H.oSegs + i * 12; [s.xa, s.ya, s.dy, s.w, s.inv, s.k].forEach((v, j) => b.writeUInt16LE(u16(v), o + j * 2)); });
  waves.forEach((w, i) => { const o = H.oWaves + i * 8; b.writeUInt16LE(u16(w.x), o); b[o + 2] = w.kind; b[o + 3] = w.gi; b.writeUInt16LE(u16(w.y), o + 4); b.writeUInt16LE(u16(w.p), o + 6); });
  items.forEach((it, i) => { const o = H.oItems + i * 6; b[o] = it.k; b.writeUInt16LE(u16(it.x), o + 2); b.writeUInt16LE(u16(it.y), o + 4); });
  gaps.forEach((g, i) => { b.writeUInt16LE(u16(g.x), H.oGaps + i * 4); b.writeUInt16LE(u16(g.w), H.oGaps + i * 4 + 2); });
  L.cps.forEach((x, i) => b.writeUInt16LE(u16(x), H.oCps + i * 2));
  (L.signs || []).forEach((s, i) => { b.writeUInt16LE(u16(s.x), H.oSigns + i * 4); b.writeUInt16LE(u16(s.y), H.oSigns + i * 4 + 2); });
  (L.tups || []).forEach((u, i) => { b.writeUInt16LE(u16(u.x), H.oTups + i * 4); b.writeUInt16LE(u16(u.y), H.oTups + i * 4 + 2); });
  (L.dashes || []).forEach((u, i) => { b.writeUInt16LE(u16(Math.round(u.x)), H.oDash + i * 4); b.writeUInt16LE(u16(Math.round(u.y)), H.oDash + i * 4 + 2); });
  if (size > 2048) throw new Error('level over 2 KB: ' + size);
  return { b, L, H };
}
module.exports = { build, levelOf, WAVES, ITEMS, HEAD, MUSIC, THEMES, count: 16 + ST.TUT.length + 1 };
if (require.main === module) {
  const all = [...Array(16 + ST.TUT.length + 1).keys()];
  const list = process.argv.slice(2).map(Number); const ns = list.length ? list : all;
  for (const n of ns) { const { b, L, H } = build(n); fs.writeFileSync(path.join(__dirname, `../build/l${n}.bin`), b); console.log(n, L.name, 'bytes', b.length, 'rails', H.nrails, 'segs', H.nseg, 'waves', H.nwaves, H.bossX ? 'boss ' + H.bossX + ' lap ' + H.lap : ''); }
}
