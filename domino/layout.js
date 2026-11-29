/* ドミノ — where the tiles of the layout lie (domino/layout.js), shared by the 2D page and the 3D table. No DOM.
   Units: a tile is 1 wide and 2 long. The root tile sits at (0, 0); arm 0 runs left (−x), arm 1 right (+x); a spinner's side
   arms 2 / 3 leave from its two long ends. A tile goes on straight while it fits in the bounds (w × h, centred) and touches no
   other tile; otherwise the arm turns a corner (outward first: the right arm goes down, the left arm up) and runs back the
   other way one row further out — a snake. Doubles lie across the line (the spinner too). The placement is incremental: adding
   a tile never moves the ones already down (the same bounds give the same places).
   DominoLayout.place(G, { w, h }) → [{ id, k, i, cx, cy, ax, ay (unit vector of the long axis), a (pips on the half at −axis),
     b (pips on the half at +axis), d, h1: [x, y, v] the half joined to the line, h2: [x, y, v] the open half }],
     plus .ends: [{ k, x, y, dx, dy }] where the next tile of each open end would start (for the marks), and .box {x0,y0,x1,y1} */
(function (root) {
  'use strict';
  const EPS = 0.04;
  const rectOf = (cx, cy, ax, ay, len, wid) => { const hx = Math.abs(ax) * len / 2 + Math.abs(ay) * wid / 2, hy = Math.abs(ay) * len / 2 + Math.abs(ax) * wid / 2; return [cx - hx, cy - hy, cx + hx, cy + hy]; };
  const hit = (r, R) => r[0] < R[2] - EPS && r[2] > R[0] + EPS && r[1] < R[3] - EPS && r[3] > R[1] + EPS;
  const cw = (dx, dy) => [-dy, dx];    // turn clockwise (y down)
  const ccw = (dx, dy) => [dy, -dx];

  function place(G, o) {
    o = o || {};
    const W = o.w || 22, H = o.h || 15, bx0 = -W / 2, bx1 = W / 2, by0 = -H / 2, by1 = H / 2;
    const out = [], rects = [], E = root.DominoEngine || (typeof require !== 'undefined' ? require('./engine.js') : null);
    if (!G.root) { out.ends = [{ k: -1, x: 0, y: 0, dx: 1, dy: 0 }]; out.box = { x0: -1, y0: -1, x1: 1, y1: 1 }; return out; }
    const inB = r => r[0] >= bx0 - EPS && r[2] <= bx1 + EPS && r[1] >= by0 - EPS && r[3] <= by1 + EPS;
    const free = r => !rects.some(R => hit(r, R));
    const put = (t, cx, cy, ax, ay, len, wid) => { const r = rectOf(cx, cy, ax, ay, len, wid); rects.push(r); out.push(Object.assign(t, { cx, cy, ax, ay })); return r; };
    // the root: a double lies across the line (long axis up–down)
    const rt = G.root, rd = rt.d;
    // with a spinner (All Fives) the arms wheel round clockwise along the edges (a pinwheel) instead of snaking back
    const PIN = !!(E && E.RULES[G.rule] && E.RULES[G.rule].spinner);
    const R0 = { id: rt.id, k: -1, i: -1, d: rd };
    if (rd) put(Object.assign(R0, { a: rt.a, b: rt.b, h1: [0, -.5, rt.a], h2: [0, .5, rt.b] }), 0, 0, 0, 1, 2, 1);
    else put(Object.assign(R0, { a: rt.a, b: rt.b, h1: [-.5, 0, rt.a], h2: [.5, 0, rt.b] }), 0, 0, 1, 0, 2, 1);
    // the arms' cursors: where the line goes on (the centre line's end point) and the way it runs
    // arm 0 (left): from the root's left end; arm 1 (right)
    const half = rd ? .5 : 1;
    const cur = [{ x: -half, y: 0, dx: -1, dy: 0, out: [0, -1], n: 0, leg: false }, { x: half, y: 0, dx: 1, dy: 0, out: [0, 1], n: 0, leg: false }, null, null];   // (cw(−1,0) = up, cw(1,0) = down: the same for the pinwheel)
    let spinAt = null;   // { x, y, px, py }: the spinner's centre and its long axis (the side arms leave along it)
    if (G.spin && G.spin.k < 0) spinAt = { x: 0, y: 0, px: 0, py: 1 };
    const openSide = () => { if (!spinAt || cur[2]) return; cur[2] = { x: spinAt.x - spinAt.px * 1, y: spinAt.y - spinAt.py * 1, dx: -spinAt.px, dy: -spinAt.py, out: cw(-spinAt.px, -spinAt.py), n: 0, leg: false }; cur[3] = { x: spinAt.x + spinAt.px * 1, y: spinAt.y + spinAt.py * 1, dx: spinAt.px, dy: spinAt.py, out: cw(spinAt.px, spinAt.py), n: 0, leg: false }; };
    // place the arms' tiles in play order (the log), so the snake grows the way it was played
    const order = [];
    G.arms.forEach((A, k) => A.forEach((t, i) => order.push({ k, i, t })));
    const seq = (G.log || []).filter(x => x.t === 'play' && x.k >= 0).map(x => x.id);
    const pos = id => { const j = seq.indexOf(id); return j < 0 ? 1e9 : j; };
    order.sort((p, q) => pos(p.t.id) - pos(q.t.id) || p.k - q.k || p.i - q.i);
    for (const { k, i, t } of order) {
      if (k >= 2) openSide();
      const c = cur[k]; if (!c) continue;
      const d = t.d, len = d ? 1 : 2, wid = d ? 2 : 1;
      // options: straight, then a corner outward, then the other way
      const tryDir = (dx, dy, corner) => {
        let cx, cy, ax, ay, ex, ey;
        if (!corner) { cx = c.x + dx * len / 2; cy = c.y + dy * len / 2; ax = d ? -dy : dx; ay = d ? dx : dy; ex = c.x + dx * len; ey = c.y + dy * len; }
        else if (!d) { cx = c.x + c.dx * .5 + dx * .5; cy = c.y + c.dy * .5 + dy * .5; ax = dx; ay = dy; ex = c.x + c.dx * .5 + dx * 1.5; ey = c.y + c.dy * .5 + dy * 1.5; }
        else { cx = c.x + c.dx * .5 + dx * 1; cy = c.y + c.dy * .5 + dy * 1; ax = c.dx; ay = c.dy; ex = c.x + c.dx * .5 + dx * 1.5; ey = c.y + c.dy * .5 + dy * 1.5; }   // (a double at a corner: across the new way, just past the turn)
        const r = rectOf(cx, cy, ax, ay, 2, 1);
        return { cx, cy, ax, ay, r, ok: inB(r) && free(r), ex, ey, dx, dy };
      };
      // the main runs keep 1 unit spare toward the bounds (room for a double or a corner); a corner turns outward, and the
      // short outward leg turns back (the opposite of the last main run) as soon as the row beyond is free
      const S = tryDir(c.dx, c.dy, false);
      const roomy = q => { const m = 1.5; const r = q.r; return r[0] >= bx0 + (q.dx < 0 ? m : 0) - EPS && r[2] <= bx1 - (q.dx > 0 ? m : 0) + EPS && r[1] >= by0 + (q.dy < 0 ? m : 0) - EPS && r[3] <= by1 - (q.dy > 0 ? m : 0) + EPS; };
      let pick = null;
      if (c.leg && c.n >= 1 && !PIN) { const B = tryDir(-c.prev[0], -c.prev[1], true); if (B.ok) { pick = B; c.leg = false; c.n = 0; } }
      if (!pick && S.ok && (c.leg || roomy(S))) pick = S;
      if (!pick) for (const O of [c.out, [-c.out[0], -c.out[1]]]) { const T = tryDir(O[0], O[1], true); if (T.ok) { pick = T; c.prev = [c.dx, c.dy]; c.leg = true; c.n = 0; break; } }
      if (!pick && S.ok) pick = S;
      if (!pick) for (const q of [S, tryDir(c.out[0], c.out[1], true), tryDir(-c.out[0], -c.out[1], true)]) if (free(q.r)) { pick = q; if (q !== S) { c.prev = [c.dx, c.dy]; c.leg = true; c.n = 0; } break; }
      // crowded (four arms round a spinner): step the cursor on a little (a small gap in the line) and look again
      for (let g = 1; !pick && g <= 6; g++) { const sx = c.x, sy = c.y; c.x += c.dx * .5 * g; c.y += c.dy * .5 * g;
        for (const [q, turn] of [[tryDir(c.dx, c.dy, false), 0], [tryDir(c.out[0], c.out[1], true), 1], [tryDir(-c.out[0], -c.out[1], true), 1]]) if (free(q.r)) { pick = q; if (turn) { c.prev = [c.dx, c.dy]; c.leg = true; c.n = 0; } break; }
        if (!pick) { c.x = sx; c.y = sy; } }
      if (!pick) pick = S;   // (no room anywhere: straight on — the view zooms out)
      if (PIN && pick !== S) { c.leg = false; c.out = cw(pick.dx, pick.dy); }
      const r = pick.r; rects.push(r);
      // the joined half is the one nearer the cursor before this tile
      let hx1 = pick.cx - pick.ax * .5, hy1 = pick.cy - pick.ay * .5, hx2 = pick.cx + pick.ax * .5, hy2 = pick.cy + pick.ay * .5;
      if (!d && (hx1 - c.x) ** 2 + (hy1 - c.y) ** 2 > (hx2 - c.x) ** 2 + (hy2 - c.y) ** 2) { [hx1, hx2] = [hx2, hx1]; [hy1, hy2] = [hy2, hy1]; }
      out.push({ id: t.id, k, i, d, cx: pick.cx, cy: pick.cy, ax: pick.ax, ay: pick.ay, a: d ? t.o : t.o, b: d ? t.x : t.x, h1: [hx1, hy1, t.o], h2: [hx2, hy2, t.x], dir: [pick.dx, pick.dy] });
      c.x = pick.ex; c.y = pick.ey; c.dx = pick.dx; c.dy = pick.dy; c.n++;
      if (G.spin && G.spin.k === k && G.spin.i === i) spinAt = { x: pick.cx, y: pick.cy, px: pick.ax, py: pick.ay };
    }
    if (G.spin && E && E.spinOpen(G)) openSide();
    // where each open end goes on (for the marks): the cursor and its way; a turn is shown where the next tile would turn
    out.ends = [];
    const EN = E ? E.ends(G) : [];
    for (const e of EN) { const c = e.k >= 2 ? (openSide(), cur[e.k]) : cur[e.k]; if (c) out.ends.push({ k: e.k, x: c.x, y: c.y, dx: c.dx, dy: c.dy, v: e.v }); }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; rects.forEach(r => { x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[2]); y1 = Math.max(y1, r[3]); });
    out.box = { x0, y0, x1, y1 }; out.rects = rects;
    return out;
  }
  // do any two tiles overlap? (the tests)
  function overlaps(L) { const R = L.rects || []; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) if (hit(R[i], R[j])) return [i, j]; return null; }
  const api = { place, overlaps };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.DominoLayout = api;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
