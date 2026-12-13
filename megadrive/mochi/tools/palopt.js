// PETTANTAN! (Mega Drive): fit pictures drawn in the browser palette (45 letters, bitbox/js/core.js BB.PAL) into the
// Mega Drive's four 16-colour palettes (9-bit colour, index 0 transparent). Each item (an 8×8 tile or a sprite strip)
// uses one palette; some palette slots are fixed, the rest are chosen to make the total error small.
let PAL = null;
const md = {};   // letter -> [r,g,b] on the Mega Drive's 3-bit scale (0..7)
function setPal(p) { PAL = p; for (const k in p) { const h = p[k]; md[k] = [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) / 255 * 7)); } }
const mdWord = l => { const [r, g, b] = md[l]; return (b << 9) | (g << 5) | (r << 1); };
const rgb8 = l => md[l].map(v => Math.round(v * 255 / 7));
// redmean distance on 8-bit values
const D = new Map();
function dist(a, b) {
  if (a === b) return 0;
  const k = a < b ? a + b : b + a; let v = D.get(k); if (v != null) return v;
  const A = rgb8(a), B = rgb8(b), rm = (A[0] + B[0]) / 2, dr = A[0] - B[0], dg = A[1] - B[1], db = A[2] - B[2];
  v = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
  D.set(k, v); return v;
}
// error of an item (histogram letter->count) on a palette (array of letters, null = unused); 0 when all colours exist
function itemErr(hist, pal) {
  let e = 0;
  for (const l in hist) { let best = Infinity; for (const p of pal) if (p != null) { const d = dist(l, p); if (d < best) best = d; if (!d) break; } e += best * hist[l]; }
  return e;
}
function nearest(l, pal) { let bi = 1, best = Infinity; for (let i = 1; i < pal.length; i++) { const p = pal[i]; if (p == null) continue; const d = dist(l, p); if (d < best) { best = d; bi = i; } } return bi; }
// pals: [{ slots: [16 letters or null], free: [slot indexes the optimiser may set] }]; items: [{ hist, w, allow: [palette indexes] }]
function optimise(pals, items, iters) {
  iters = iters || 12;
  const assign = () => {
    let tot = 0;
    for (const it of items) { let be = Infinity, bp = it.allow[0]; for (const p of it.allow) { const e = itemErr(it.hist, pals[p].slots); if (e < be) { be = e; bp = p; } } it.pal = bp; it.err = be; tot += be * it.w; }
    return tot;
  };
  // initial fill of the free slots: the most-used colours not already present, palette by palette
  const fill = (pi, pool) => {
    const P = pals[pi]; const have = new Set(P.slots.filter((l, i) => l != null && !P.free.includes(i)));
    const cnt = {}; for (const it of pool) for (const l in it.hist) if (!have.has(l)) cnt[l] = (cnt[l] || 0) + it.hist[l] * it.w;
    const order = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]);
    P.free.forEach((s, k) => { P.slots[s] = order[k] != null ? order[k] : null; });
  };
  const freeP = pals.map((p, i) => i).filter(i => pals[i].free.length);
  // seed: palette after palette takes the colours the earlier ones serve worst
  for (const pi of freeP) { pals[pi].free.forEach(s => { pals[pi].slots[s] = null; }); }
  for (const pi of freeP) { assign(); const pool = items.filter(it => it.allow.includes(pi) && it.err > 0); fill(pi, pool.length ? pool : items.filter(it => it.allow.includes(pi))); }
  let tot = assign();
  for (let k = 0; k < iters; k++) {
    for (const pi of freeP) { const pool = items.filter(it => it.pal === pi); if (pool.length) fill(pi, pool); }
    const t2 = assign(); if (t2 >= tot - 1e-6) { tot = t2; break; } tot = t2;
  }
  // local search: swap a free slot for any other colour if that lowers the total
  const letters = [...new Set(items.flatMap(it => Object.keys(it.hist)))];
  for (let round = 0; round < 3; round++) {
    let improved = false;
    for (const pi of freeP) for (const s of pals[pi].free) {
      const old = pals[pi].slots[s]; let best = tot, bl = old;
      for (const l of letters.concat([null])) { if (l === old || (l != null && pals[pi].slots.includes(l))) continue; pals[pi].slots[s] = l; const t = assign(); if (t < best - 1e-6) { best = t; bl = l; } }
      pals[pi].slots[s] = bl; tot = assign(); if (bl !== old) improved = true;
    }
    if (!improved) break;
  }
  // a palette left with empty slots while some items still miss colours (a local optimum: one colour at a time does not
  // pay until a whole item's set is there): move the worst item's missing colours in at once, keep it if the total drops
  for (let round = 0; round < 40; round++) {
    let done = false;
    const worst = items.filter(it => it.err > 0).sort((a, b) => b.err * b.w - a.err * a.w);
    for (const it of worst.slice(0, 12)) {
      for (const pi of freeP) {
        if (!it.allow.includes(pi)) continue;
        const P = pals[pi], empty = P.free.filter(s => P.slots[s] == null), miss = Object.keys(it.hist).filter(l => !P.slots.includes(l));
        if (!miss.length || miss.length > empty.length) continue;
        miss.forEach((l, k) => { P.slots[empty[k]] = l; });
        const t = assign(); if (t < tot - 1e-6) { tot = t; done = true; break; }
        miss.forEach((l, k) => { P.slots[empty[k]] = null; }); assign();
      }
      if (done) break;
    }
    if (!done) break;
  }
  return tot;
}
module.exports = { setPal, md, mdWord, dist, itemErr, nearest, optimise, rgb8 };
