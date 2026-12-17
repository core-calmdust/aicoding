/* BIT8YTE — quantize (Q). [12-17 こあ「クオンタイズ機能を追加。Q キーでノートやリージョンを選択した状態で反映、
   詳細はピアノロール上に」]
   The settings (kept in the browser, the same for every song): the grid it pulls to (`q`: the edit grid's own, or one
   of its own values), how far a note goes there (`str` %), the swing (`sw` %, 50 = straight: the second step of each
   pair is put at sw % of the pair, 66 ≈ triplet, 75 = dotted, as on a drum machine), which notes it takes (`rng` %:
   only those within that much of half a step from their point; 100 = all) and whether the ends go to the grid too
   (`end`). Positions are worked out in 16ths through the song's tempo map (CS.TM), so tempo changes and grooves keep
   their grid.
   (Named qplan.js, not quant.js: ad blockers' privacy lists block any "/quant.js" — Quantcast's tag — and the app
   then started without it, 12-18.) */
(function (G) {
const CS = G.CS || (G.CS = {});
// the values offered: [key, 16ths] ('grid': the edit grid's own)
CS.QVALS = [['grid', 0], ['2', 8], ['4', 4], ['8', 2], ['8t', 4 / 3], ['16', 1], ['16t', 2 / 3], ['32', 0.5]];
CS.QDEF = { q: 'grid', str: 100, sw: 50, rng: 100, end: 1 };
CS.qNorm = o => {
  const d = CS.QDEF, r = Object.assign({}, d), num = (v, lo, hi, f) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : f);
  if (o && typeof o === 'object') {
    if (CS.QVALS.some(x => x[0] === o.q)) r.q = o.q;
    r.str = num(o.str, 0, 100, d.str); r.sw = num(o.sw, 50, 75, d.sw); r.rng = num(o.rng, 0, 100, d.rng); r.end = o.end ? 1 : 0;
  }
  return r;
};
// grid point k (in 16ths) of a grid of g 16ths with swing sw: the odd ones put back toward the next even one
const pt = (k, g, sw) => (k & 1) ? (k - 1) * g + 2 * g * sw / 100 : k * g;
// the grid point nearest to x (16ths): [its place, the step from it to the next point]
const near = (x, g, sw) => {
  const k0 = Math.floor(x / (2 * g)) * 2; let best = null, bd = Infinity;
  for (let k = k0 - 2; k <= k0 + 3; k++) { const p = pt(k, g, sw), dd = Math.abs(p - x); if (dd < bd - 1e-9) { bd = dd; best = k; } }
  return [pt(best, g, sw), pt(best + 1, g, sw) - pt(best, g, sw)];
};
/* where each note goes: [{ n, t, d }] for the notes that move or change length. tm: the song's tempo map, g: the
   grid in 16ths (> 0), o: the settings (CS.qNorm). */
CS.qPlan = (notes, tm, g, o) => {
  o = CS.qNorm(o); const out = []; if (!(g > 0)) return out;
  const f = o.str / 100, cap = o.rng >= 100 ? Infinity : o.rng / 100 * g / 2;
  for (const n of notes) {
    if (!n) continue;
    const x = tm.step(n.t), [p, step] = near(x, g, o.sw);
    const go = Math.abs(p - x) <= cap + 1e-9;
    const t = Math.max(0, go ? tm.at(x + (p - x) * f) : n.t);
    let d = n.d;
    if (o.end) {
      const xe = tm.step(n.t + n.d), [pe] = near(xe, g, o.sw), ge = Math.abs(pe - xe) <= cap + 1e-9;
      let e = ge ? tm.at(xe + (pe - xe) * f) : n.t + n.d;
      // an end pulled onto (or before) its start: the note keeps one step of the grid
      if (e <= t) e = go && f >= 1 ? tm.at(p + step) : t + Math.max(1, n.d);
      d = Math.max(1, e - t);
    } else if (t !== n.t) d = n.d;
    if (t !== n.t || d !== n.d) out.push({ n, t, d });
  }
  return out;
};
// the plan done on the notes themselves: how many changed
CS.quantize = (notes, tm, g, o) => { const P = CS.qPlan(notes, tm, g, o); for (const m of P) { m.n.t = m.t; m.n.d = m.d; } return P.length; };
})(typeof globalThis !== 'undefined' ? globalThis : this);
