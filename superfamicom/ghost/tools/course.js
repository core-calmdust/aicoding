// GHOST TRAIN (SFC): a stage's course (build/art/stage<i>.json, from the browser game's stages.js) → ROM tables.
// Rails are sampled at every whole x from the same cosine ease as physics.js at(): y × 64 and the slope × 256.
const KINDS = { sheet: 0, pop: 1, imp: 2, peek: 3, balloon: 4, splash: 5, comet: 6, frame: 7, spider: 8, cog: 9, shell: 10, hand: 11 };
const ITEMS = { tk: 0, bat: 1, candy: 2, apple: 3 };
const RAIL_SZ = 24;

function prep(r) { r.x0 = r.pts[0][0]; r.x1 = r.pts[r.pts.length - 1][0]; r.y0 = r.pts[0][1]; r.y1 = r.pts[r.pts.length - 1][1]; return r; }
function at(r, x) {
  if (x <= r.x0) return { y: r.y0, s: 0 };
  if (x >= r.x1) return { y: r.y1, s: 0 };
  const p = r.pts; let lo = 0, hi = p.length - 2;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (p[m][0] <= x) lo = m; else hi = m - 1; }
  const a = p[lo], b = p[lo + 1], w = b[0] - a[0], t = (x - a[0]) / w, dy = b[1] - a[1];
  return { y: a[1] + dy * (1 - Math.cos(Math.PI * t)) / 2, s: dy * Math.PI / 2 * Math.sin(Math.PI * t) / w };
}
const s16 = v => { v = Math.round(v); if (v < -32768 || v > 32767) throw new Error('out of range ' + v); return v & 0xFFFF; };

// → { rails: Buffer (count word + records), tables: [Buffer per rail: y, s], spawns, ... } ; put(buf) → 24-bit address
function course(st, put) {
  const rails = st.rails.map(r => prep({ pts: r.pts, main: r.main }));
  const join = 1.5;
  const nexts = r => rails.filter(q => q !== r && Math.abs(q.x0 - r.x1) < join && Math.abs(q.y0 - r.y1) < join);
  for (const r of rails) if (r.x0 !== Math.round(r.x0) || r.x1 !== Math.round(r.x1)) throw new Error('rail ends off whole pixels');
  const tabs = rails.map(r => {
    // (no slope table: cart.s RailSlope takes it from y's differences, within 2 / 256 of the browser's)
    const n = r.x1 - r.x0 + 2, y = Buffer.alloc(n * 2);
    for (let i = 0; i < n; i++) { const a = at(r, r.x0 + i); y.writeUInt16LE(s16(a.y * 64), i * 2); }
    const ya = put(y); return { y: ya, s: ya };
  });
  const rb = Buffer.alloc(2 + rails.length * RAIL_SZ); rb.writeUInt16LE(rails.length, 0);
  rails.forEach((r, i) => {
    const o = 2 + i * RAIL_SZ, nx = nexts(r).map(q => rails.indexOf(q));
    if (nx.length > 3) throw new Error('more than 3 rails go on from one end');
    rb.writeUInt16LE(s16(r.x0), o); rb.writeUInt16LE(s16(r.x1), o + 2);
    rb.writeUInt16LE(s16(r.y0 * 64), o + 4); rb.writeUInt16LE(s16(r.y1 * 64), o + 6);
    rb[o + 8] = (r.main ? 1 : 0) | (nx.length ? 0 : 2); rb[o + 9] = nx.length;
    nx.forEach((q, k) => rb[o + 10 + k] = q);
    rb.writeUInt16LE(s16((at(r, r.x0 + 24).y - r.y0) * 64), o + 13);   // pick(): how much it climbs (−) or drops (+)
    rb.writeUIntLE(tabs[i].y, o + 15, 3); rb.writeUIntLE(tabs[i].s, o + 18, 3);
    rb.writeUInt16LE(s16(r.y1 * 64), o + 21);
  });
  // the cart's start and checkpoints (physics.js newCart): rail and x
  const under = x => rails.filter(q => q.x0 <= x && q.x1 > x + 24).sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0))[0];
  const spawn = x0 => { let x = x0, r = under(x); if (!r) { r = under(x - 64) || rails[0]; x = Math.max(r.x0, Math.min(x, r.x1 - 40)); } x = Math.max(r.x0, x); return [rails.indexOf(r), Math.round(x)]; };
  // (a boss stage: one more, the straight just before the station past every lap, where a miss after the boss fell
  // starts again: game.js spawnAt; src/flow.s SpawnAt)
  const sp = [-200].concat(st.cps, st.boss && st.lap ? [st.goal ? st.goal - 90 : st.bossX + 5 * st.lap + 16] : []).map(spawn);
  const spb = Buffer.alloc(1 + sp.length * 4); spb[0] = sp.length; sp.forEach(([r, x], i) => { spb.writeUInt16LE(r, 1 + i * 4); spb.writeUInt16LE(s16(x), 3 + i * 4); });
  // checkpoints: x and the rail y under it (for the pole)
  const railBelow = (x, y) => { let by = 1e9; for (const r of rails) { if (x < r.x0 || x >= r.x1) continue; const ry = at(r, x).y; if (ry >= y - 1 && ry < by) by = ry; } return by < 1e9 ? by : null; };
  const cpb = Buffer.alloc(1 + st.cps.length * 4); cpb[0] = st.cps.length; st.cps.forEach((x, i) => { cpb.writeUInt16LE(s16(x), 1 + i * 4); cpb.writeUInt16LE(s16(railBelow(x, -999)), 3 + i * 4); });
  // then the warning lamps by the broken rails (game.js: the disc at gap.x − 5, the rail under gap.x − 6, less 24):
  // a count and x, y of each lamp's centre
  const lamps = (st.gaps || []).map(gp => { const rb = railBelow(gp.x - 6, -999); return rb == null ? null : [Math.round(gp.x - 5), Math.round(rb - 24)]; }).filter(Boolean);
  const lpb = Buffer.alloc(1 + lamps.length * 4); lpb[0] = lamps.length; lamps.forEach(([x, y], i) => { lpb.writeUInt16LE(s16(x), 1 + i * 4); lpb.writeUInt16LE(s16(y), 3 + i * 4); });
  // items: x, y, kind (sorted by x as stages.js makes them)
  const items = st.items.slice().map((it, i) => Object.assign({ i }, it));
  const ib = Buffer.alloc(2 + items.length * 6); ib.writeUInt16LE(items.length, 0);
  items.forEach((it, i) => { ib.writeUInt16LE(s16(it.x), 2 + i * 6); ib.writeUInt16LE(s16(it.y), 4 + i * 6); ib[6 + i * 6] = ITEMS[it.k]; ib[7 + i * 6] = Math.floor(it.i * 7 * 1043 / 256) & 255; });   // + the bob's phase (game.js: sin((frame + i × 7) / 10))
  // waves: x, kind, y, a (n / dx / h / dy×256 / route), flags (fix, ph), ghost number (gi0) — 10 bytes
  const wb = Buffer.alloc(2 + st.waves.length * 10); wb.writeUInt16LE(st.waves.length, 0);
  st.waves.forEach((w, i) => {
    const [x, k, y, o] = w, b = 2 + i * 10, op = o || {};
    if (KINDS[k] == null) throw new Error('wave kind ' + k);
    wb.writeUInt16LE(s16(x), b); wb[b + 2] = KINDS[k]; wb.writeUInt16LE(s16(y || 0), b + 3);
    const a = op.n != null ? op.n : op.dx != null ? op.dx : op.h != null ? op.h : op.dy != null ? op.dy * 256 : op.route === 'down' ? 1 : 0;
    wb.writeUInt16LE(s16(a), b + 5); wb[b + 7] = (op.fix ? 1 : 0) | ((op.ph || 0) << 1);
    wb.writeUInt16LE(st.gi0 && st.gi0[i] != null ? st.gi0[i] : 0xFFFF, b + 8);
  });
  // then the gaps (L.gaps: x, w; the bosses keep their throws and popcorn away from them): a count byte, x and x + w
  const gaps = st.gaps || [], gpb = Buffer.alloc(1 + gaps.length * 4); gpb[0] = gaps.length;
  gaps.forEach((gp, i) => { gpb.writeUInt16LE(s16(Math.round(gp.x)), 1 + i * 4); gpb.writeUInt16LE(s16(Math.round(gp.x + gp.w)), 3 + i * 4); });
  // then the BIG JUMP signs (L.dashes: the foot of the sign, on the rail under it): a count byte, x and y
  const ds = st.dashes || [], dsb = Buffer.alloc(1 + ds.length * 4); dsb[0] = ds.length;
  ds.forEach((d, i) => { dsb.writeUInt16LE(s16(Math.round(d.x)), 1 + i * 4); dsb.writeUInt16LE(s16(Math.round(d.y)), 3 + i * 4); });
  return { rails: rb, spawns: spb, cps: Buffer.concat([cpb, lpb, gpb, dsb]), items: ib, waves: wb, nRails: rails.length };
}
module.exports = { course, KINDS, ITEMS, RAIL_SZ };
