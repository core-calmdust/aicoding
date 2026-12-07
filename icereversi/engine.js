/* =====================================================================
   氷上リバーシ (Ice Reversi) — rules, physics and AI. Shared by the page (app.js), the AI worker (worker.js) and the
   tools (Node). No DOM.
   Units: cells. The field is the 8 × 8 board, x to the right 0..8, y downwards 0..8; cell (r, c) has its centre at
   (c + .5, r + .5). The rim (rink boards) is the field edge: discs bounce off it.
   A turn: the player throws one disc of their colour onto the ice from outside the boards — anywhere along any of the
   four sides, in any direction into the field, with the strength of their pull. It slides with constant friction and
   bounces off the boards and off the discs already on the board, which are frozen to the ice and never move. Where it
   comes to rest it settles into the nearest empty cell; if a disc there sandwiches some of the opponent's discs (the
   normal reversi rule) it stays and flips them. If it sandwiches nothing, or bounces back out over the boards, the
   throw fails: it is taken away and the player throws again — three throws a turn. After the third miss the OPPONENT picks
   the cell for the player's disc (any cell where it flips something — the worst one for the player, of course).
   A player with no empty cell where a disc would flip something passes without throwing; when neither has one the game
   is over (as in reversi): more discs wins — black, who throws first, counts KOMI discs more (see KOMI).
   (A miss that passed the turn at once let the opponent move twice and wipe out the start in three throws. 2026-12-08: a
   third miss that only passed the turn was a free pass — the AI threw out on purpose whenever every move was bad, both sides
   did, and twelve misses in a row ended the game; with the opponent choosing, missing on purpose never pays.)
   (2026-12-08, tried and dropped: discs that are knocked away like curling stones — a knock scatters the four discs of
   the start and the first throw often leaves the opponent without a disc or a move; "a disc stays wherever it stops" —
   everyone grabs the corners and nothing is ever sandwiched.)
   ===================================================================== */
(function (root) {
  'use strict';
  const N = 8;
  const R = 0.42,                 // disc radius
    DECEL = 6.0,                  // cells / s² (polished ice)
    VMAX = 14.0,                  // cells / s, a full pull (≈ 16 cells of glide on open ice)
    E_DD = 0.9,                   // disc–disc restitution
    E_WALL = 0.55,                // boards
    DT = 1 / 240, TMAX = 12, FRAME = 1 / 60,
    VSTOP = 0.02,
    ANG_MAX = 80 * Math.PI / 180; // a throw leaves the edge at most 80° off square
  const DIM = { N, R, DECEL, VMAX, ANG_MAX };
  // power p in 0..1 → launch speed (a square law: fine control of the soft throws)
  // (the weakest throw still glides a cell and a half, so a soft throw onto open ice always gets in)
  const V0 = Math.sqrt(2 * DECEL * 1.5);
  const speedOf = p => V0 + (VMAX - V0) * Math.max(0, Math.min(1, p)) ** 1.6;
  const powerOf = v => Math.max(0, Math.min(1, Math.max(0, (v - V0) / (VMAX - V0)) ** (1 / 1.6)));
  const glideOf = v => v * v / (2 * DECEL);

  /* ---------- the board ---------- */
  function start() { const b = new Int8Array(64); b[27] = 2; b[36] = 2; b[28] = 1; b[35] = 1; return b; }
  const DIRS8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  function flipsAt(b, sq, p) {
    const o = 3 - p, r0 = sq >> 3, c0 = sq & 7, out = [];
    for (const [dr, dc] of DIRS8) {
      const t = []; let r = r0 + dr, c = c0 + dc;
      while (r >= 0 && r < N && c >= 0 && c < N && b[r * N + c] === o) { t.push(r * N + c); r += dr; c += dc; }
      if (t.length && r >= 0 && r < N && c >= 0 && c < N && b[r * N + c] === p) out.push(...t);
    }
    return out;
  }
  function count(b) { let x = 0, o = 0; for (let i = 0; i < 64; i++) { if (b[i] === 1) x++; else if (b[i] === 2) o++; } return [x, o]; }
  const full = b => { for (let i = 0; i < 64; i++) if (!b[i]) return false; return true; };
  // can p flip anything anywhere (an empty cell with a normal reversi move)?
  function canMove(b, p) { for (let i = 0; i < 64; i++) if (!b[i] && flipsAt(b, i, p).length) return true; return false; }
  function targets(b, p) { const o = []; for (let i = 0; i < 64; i++) if (!b[i] && flipsAt(b, i, p).length) o.push(i); return o; }
  const TRIES = 3;
  // komi: black (who throws first) counts 4 discs more at the end. Measured 2026-12-08 (tools/selfplay.js, AI against the same
  // level, its opening varied): without it white won 54 % and black 43 % over about 1,000 games, alike at every level (Lv1 51/47,
  // Lv2 57/39, Lv3 56/42, Lv5 50/48, Lv7 54/44, Lv10 54/40 — white/black %), black 2.7 discs short on average; with 4 it was
  // 49 / 49 (draws ~2 %)
  const KOMI = 3;   // measured CPU vs CPU (same level, 1000 games over Lv1–10): black 50.0%; without komi white 54% / black 43%
  // the score: black's discs + KOMI against white's — { b, w, diff (black − white, komi in), winner 1 / 2 / 0 }
  function score(b) { const [x, o] = count(b), d = x + KOMI - o; return { b: x, w: o, diff: d, winner: d > 0 ? 1 : d < 0 ? 2 : 0 }; }
  // after a throw by p: { p: who acts next (0 = the game is over), tr: their throw number in the turn (1..3), pick: true when the
  // opponent of p is to pick the cell of p's disc (p missed three times) }. tr = the throw just made (1..3), ok = it succeeded
  function nextTurn(b, p, ok, tr) {
    if (!ok) { if (!canMove(b, p)) return after(b, p); return tr < TRIES ? { p, tr: tr + 1, pick: false } : { p, tr, pick: true }; }
    return after(b, p);
  }
  // after p's disc is down: the opponent, else p again, else the end. A player whose every cell that would flip something is
  // shut in by discs (no throw can get there: reach() below) does not throw: the opponent picks the cell at once, as after
  // three misses (2026-12-08: late in a game the last empty cells are often walled in, and three throws out over the rim,
  // turn after turn, were only a wait)
  function after(b, p) { const q = 3 - p; if (canMove(b, q)) return { p: q, tr: 1, pick: !reach(b, q).length }; if (canMove(b, p)) return { p, tr: 1, pick: !reach(b, p).length }; return { p: 0, tr: 1, pick: false }; }
  // the cells where p would flip something that a throw can get to. First the free space of a disc's centre (at least two radii
  // from every disc, inside the boards) on a fine grid, filled from the four sides: a cell none of whose points the fill got to
  // (points that have it as their nearest empty cell, where simulate() settles the disc) is walled in. Then each cell left must
  // be hit by a real throw: a straight throw aimed at it from somewhere along a side (shotsTo). Only cells hit that way count —
  // the same throws are among the AI's candidates, so whatever counts as reachable, the AI can reach too.
  // (2026-12-08: with the free-space test alone, late in a game cells it let through needed a winding path no straight throw
  //  takes: three throws out over the rim, again and again)
  const RG = 0.04, RN = Math.round((N - 2 * R) / RG) + 1;
  function reach(b, p) {
    const tg = targets(b, p); if (!tg.length) return tg;
    const free = new Uint8Array(RN * RN), seen = new Uint8Array(RN * RN), D2 = (2 * R * 0.98) ** 2;
    for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) {
      const x = R + i * RG, y = R + j * RG, c0 = Math.floor(x), r0 = Math.floor(y); let ok = 1;
      for (let r = Math.max(0, r0 - 1); r <= Math.min(N - 1, r0 + 1) && ok; r++) for (let c = Math.max(0, c0 - 1); c <= Math.min(N - 1, c0 + 1); c++) {
        if (!b[r * N + c]) continue; const dx = c + .5 - x, dy = r + .5 - y; if (dx * dx + dy * dy < D2) { ok = 0; break; }
      }
      free[j * RN + i] = ok;
    }
    const st = [];
    for (let k = 0; k < RN; k++) for (const id of [k, (RN - 1) * RN + k, k * RN, k * RN + RN - 1]) if (free[id] && !seen[id]) { seen[id] = 1; st.push(id); }
    while (st.length) {
      const id = st.pop(), i = id % RN, j = (id - i) / RN;
      if (i > 0 && free[id - 1] && !seen[id - 1]) { seen[id - 1] = 1; st.push(id - 1); }
      if (i < RN - 1 && free[id + 1] && !seen[id + 1]) { seen[id + 1] = 1; st.push(id + 1); }
      if (j > 0 && free[id - RN] && !seen[id - RN]) { seen[id - RN] = 1; st.push(id - RN); }
      if (j < RN - 1 && free[id + RN] && !seen[id + RN]) { seen[id + RN] = 1; st.push(id + RN); }
    }
    // nearest empty cell of each reached point
    const em = []; for (let i = 0; i < 64; i++) if (!b[i]) em.push(i);
    const hit = new Set(), want = new Set(tg);
    for (let id = 0; id < RN * RN && hit.size < want.size; id++) {
      if (!seen[id]) continue;
      const i = id % RN, j = (id - i) / RN, x = R + i * RG, y = R + j * RG;
      let bd = Infinity, bq = -1; for (const q of em) { const d = (cx(q) - x) ** 2 + (cy(q) - y) ** 2; if (d < bd) { bd = d; bq = q; } }
      if (want.has(bq)) hit.add(bq);
    }
    return tg.filter(q => hit.has(q) && shotsTo(b, p, q, 1).length);
  }
  // straight throws by p that end on cell q (successful), at most max: from every side, the starts nearest to the cell first,
  // aimed at its centre with the strength to stop there and a little more (to stop against a disc behind it)
  const SHOT_T = Array.from({ length: 57 }, (_, k) => R + (N - 2 * R) * k / 56);
  function shotsTo(b, p, q, max) {
    const X = cx(q), Y = cy(q), out = [], list = [];
    for (let s = 0; s < 4; s++) { const along = s === 0 || s === 2 ? X : Y; for (const t of SHOT_T) list.push({ s, t, d: Math.abs(t - along) }); }
    list.sort((u, v) => u.d - v.d);
    for (const L of list) {
      const th = { s: L.s, t: L.t, a: 0, p: 0 };
      const [x0, y0] = startOf(th), ex = X - x0, ey = Y - y0, d = Math.hypot(ex, ey);
      const [ix, iy] = dirOf({ s: L.s, a: 0 }), a = Math.atan2(ix * ey - iy * ex, ix * ex + iy * ey);
      if (Math.abs(a) > ANG_MAX) continue;
      th.a = a;
      const p0 = powerOf(Math.sqrt(2 * DECEL * d));
      for (const dp of [0, 0.03, 0.08]) {
        const t2 = { s: th.s, t: th.t, a, p: Math.min(1, p0 + dp) }, r = simulate(b, p, t2);
        if (r.ok && r.stop === q) { out.push(t2); if (out.length >= max) return out; break; }
      }
    }
    return out;
  }
  // the disc of p put on cell q (a normal reversi move; the pick after three misses)
  function play(b, p, q) { const nb = b.slice(); nb[q] = p; for (const f of flipsAt(b, q, p)) nb[f] = p; return nb; }
  const cx = sq => (sq & 7) + 0.5, cy = sq => (sq >> 3) + 0.5;

  /* ---------- a throw: { s: side 0 T / 1 R / 2 B / 3 L, t: position along the side 0..8 (from the left / top),
                          a: angle off square (radians, + = clockwise as seen from the thrower… see dirOf), p: power 0..1 } ---------- */
  // where the disc starts (its centre one radius inside the boards) and the unit vector it travels along
  function startOf(th) {
    const t = Math.max(R, Math.min(N - R, th.t));
    return th.s === 0 ? [t, -R] : th.s === 1 ? [N + R, t] : th.s === 2 ? [t, N + R] : [-R, t];
  }
  function dirOf(th) {
    const a = Math.max(-ANG_MAX, Math.min(ANG_MAX, th.a || 0));
    const inX = [0, -1, 0, 1][th.s], inY = [1, 0, -1, 0][th.s];          // square into the field
    const c = Math.cos(a), s = Math.sin(a);
    return [inX * c - inY * s, inX * s + inY * c];
  }
  /* ---------- physics ---------- */
  // simulate a throw on board b by p. o.frames: keep the disc's position every FRAME (for the animation).
  // returns { ok, board (after the throw; b itself if it failed), stop (cell it settled in, -1 if it bounced out), flips,
  //   hits (cells of the discs it bounced off, in order), walls (bounces off the boards), frames, rest: [x, y] where it stopped,
//   events (with o.frames: [{ f: frame index, k: 'wall' | 'disc', v: speed into it, i: the disc's cell }], for the sounds) }
  const E_PIN = 0.42, TAN_PIN = 0.86;
  function simulate(b, p, th, o) {
    o = o || {};
    const [x0, y0] = startOf(th), [dx, dy] = dirOf(th), v0 = speedOf(th.p);
    let x = x0, y = y0, vx = dx * v0, vy = dy * v0, t = 0, nextF = 0, entering = true, out = false, walls = 0;
    const frames = o.frames ? [[x, y]] : null, hits = [], lo = R, hi = N - R, ev = o.frames ? [] : null;
    const inward = () => th.s === 0 ? vy : th.s === 1 ? -vx : th.s === 2 ? -vy : vx;
    // the discs it can touch: every disc on the board (frozen)
    const pins = []; for (let i = 0; i < 64; i++) if (b[i]) pins.push(i);
    if (frames) nextF = FRAME;
    while ((vx || vy) && t < TMAX) {
      t += DT;
      const sp = Math.hypot(vx, vy), ns = sp - DECEL * DT;
      if (ns <= VSTOP) { vx = vy = 0; } else { vx *= ns / sp; vy *= ns / sp; }
      x += vx * DT; y += vy * DT;
      if (entering) {
        if (x >= lo - 1e-9 && x <= hi + 1e-9 && y >= lo - 1e-9 && y <= hi + 1e-9) entering = false;
        else if (inward() <= 0) { out = true; vx = vy = 0; }
      }
      if (!entering) {
        const w0 = walls;
        if (x < lo) { if (ev) ev.push({ f: frames.length, k: 'wall', v: -vx }); x = lo + (lo - x) * E_WALL; vx = -vx * E_WALL; vy *= 0.92; walls++; }
        else if (x > hi) { if (ev) ev.push({ f: frames.length, k: 'wall', v: vx }); x = hi - (x - hi) * E_WALL; vx = -vx * E_WALL; vy *= 0.92; walls++; }
        if (y < lo) { if (ev && walls === w0) ev.push({ f: frames.length, k: 'wall', v: -vy }); y = lo + (lo - y) * E_WALL; vy = -vy * E_WALL; vx *= 0.92; walls++; }
        else if (y > hi) { if (ev && walls === w0) ev.push({ f: frames.length, k: 'wall', v: vy }); y = hi - (y - hi) * E_WALL; vy = -vy * E_WALL; vx *= 0.92; walls++; }
      }
      for (const i of pins) {
        const ex = cx(i) - x, ey = cy(i) - y, d2 = ex * ex + ey * ey;
        if (d2 >= 4 * R * R) continue;
        const dd = Math.sqrt(d2) || 1e-6, nx = ex / dd, ny = ey / dd;
        x -= nx * (2 * R - dd); y -= ny * (2 * R - dd);
        const vn = vx * nx + vy * ny; if (vn <= 0) continue;
        if (ev) ev.push({ f: frames.length, k: 'disc', v: vn, i });
        const tx = vx - vn * nx, ty = vy - vn * ny;
        vx = tx * TAN_PIN - vn * E_PIN * nx; vy = ty * TAN_PIN - vn * E_PIN * ny;
        if (hits[hits.length - 1] !== i) hits.push(i);
      }
      if (frames && t >= nextF) { frames.push([x, y]); nextF += FRAME; }
    }
    if (frames) frames.push([x, y]);
    let stop = -1;
    if (!out && !entering) {
      let bd = Infinity; for (let i = 0; i < 64; i++) if (!b[i]) { const d = (cx(i) - x) ** 2 + (cy(i) - y) ** 2; if (d < bd) { bd = d; stop = i; } }
    }
    const fl = stop >= 0 ? flipsAt(b, stop, p) : [];
    const ok = fl.length > 0;
    let nb = b;
    if (ok) { nb = b.slice(); nb[stop] = p; for (const f of fl) nb[f] = p; }
    return { ok, board: nb, stop, lost: stop < 0, flips: fl, hits, walls, frames, events: ev, rest: [x, y] };
  }

  /* ---------- AI ---------- */
  // positional value of a cell for the evaluation (corners dear, the cells next to an empty corner risky)
  const W = [
    100, -20, 10, 5, 5, 10, -20, 100,
    -20, -40, -2, -2, -2, -2, -40, -20,
    10, -2, 1, 1, 1, 1, -2, 10,
    5, -2, 1, 0, 0, 1, -2, 5,
    5, -2, 1, 0, 0, 1, -2, 5,
    10, -2, 1, 1, 1, 1, -2, 10,
    -20, -40, -2, -2, -2, -2, -40, -20,
    100, -20, 10, 5, 5, 10, -20, 100];
  const CORN = [[0, 1, 8, 9], [7, 6, 15, 14], [56, 57, 48, 49], [63, 62, 55, 54]];
  // value of board b for player p (higher = better), late in the game it is the disc count
  function evaluate(b, p) {
    const [x, o] = count(b), filled = x + o, me = p === 1 ? x : o, op = p === 1 ? o : x;
    if (filled >= 64 || (!canMove(b, 1) && !canMove(b, 2))) return final(b, p);
    let pos = 0;
    for (let i = 0; i < 64; i++) { if (!b[i]) continue; let w = W[i]; pos += b[i] === p ? w : -w; }
    for (const [c, a1, a2, xs] of CORN) if (b[c]) {   // next to a taken corner the cells are no longer risky
      for (const q of [a1, a2, xs]) if (b[q]) pos += (b[q] === p ? 1 : -1) * (q === xs ? 40 : 20) + (b[q] === b[c] ? (b[q] === p ? 8 : -8) : 0);
    }
    const late = Math.max(0, (filled - 20) / 44);
    const mob = targets(b, p).length - targets(b, 3 - p).length;
    return (me - op) * (6 + 30 * late * late) + pos * (1.2 - late) + mob * 6 * (1 - late);
  }
  // throws to try for p: aimed at each cell where a disc would flip something — from every side, square and at angles,
  // with the strength to stop right there on open ice, and harder ones that stop against a disc — plus random throws
  function candidates(b, p, rnd, nRand, sub) {
    const out = [], tg = targets(b, p);
    for (const q of tg) {
      const X = cx(q), Y = cy(q);
      for (let s = 0; s < 4; s++) {
        const along = s === 0 || s === 2 ? X : Y;
        for (const off of [0, -1.5, 1.5, -3, 3]) {
          const t = along + off; if (t < R || t > N - R) continue;
          const th = { s, t, a: 0, p: 0 };
          const [x0, y0] = startOf(th), ex = X - x0, ey = Y - y0, d = Math.hypot(ex, ey);
          // the angle off square that points at the target
          const [ix, iy] = dirOf({ s, a: 0 }), cr = ix * ey - iy * ex, dt = ix * ex + iy * ey, a = Math.atan2(cr, dt);
          if (Math.abs(a) > ANG_MAX) continue;
          const p0 = powerOf(Math.sqrt(2 * DECEL * d));
          for (const dp of [0, 0.05, 0.15, 0.35]) if (sub >= 1 || rnd() < sub) out.push({ s, t, a, p: Math.min(1, p0 + dp) });
        }
      }
    }
    for (let i = 0; i < nRand; i++) out.push({ s: rnd() * 4 | 0, t: R + rnd() * (N - 2 * R), a: (rnd() * 2 - 1) * ANG_MAX * 0.85, p: rnd() });
    return out;
  }
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  // the levels: aim noise (angle in radians, position along the side, power) and how much it looks at.
  //   sub: share of the aimed throws it considers; nRand: random throws; top: the best few re-judged with their own aim noise
  //   (k tries each); d: plies of reversi search behind each cell (as if every throw hit); ex: empty cells from which it searches
  //   to the end of the game
  // (2026-12-08: with d = 1 — judging only the board right after the throw — Lv10 against itself let white win 70 % of 80 games;
  //  the same one-ply judging in plain reversi gives white 74 %: the bias was the AI's, not the game's)
  const LEVELS = [null,
    { na: .12, nt: .25, np: .14, sub: .25, nRand: 0, top: 0, k: 0, d: 1, ex: 0 },
    { na: .10, nt: .20, np: .11, sub: .35, nRand: 0, top: 0, k: 0, d: 1, ex: 0 },
    { na: .08, nt: .16, np: .09, sub: .5, nRand: 0, top: 3, k: 4, d: 1, ex: 0 },
    { na: .065, nt: .13, np: .075, sub: .7, nRand: 20, top: 4, k: 5, d: 2, ex: 0 },
    { na: .05, nt: .10, np: .06, sub: 1, nRand: 40, top: 5, k: 6, d: 2, ex: 6 },
    { na: .04, nt: .08, np: .048, sub: 1, nRand: 60, top: 6, k: 6, d: 3, ex: 8 },
    { na: .03, nt: .06, np: .036, sub: 1, nRand: 80, top: 8, k: 8, d: 3, ex: 8 },
    { na: .022, nt: .045, np: .027, sub: 1, nRand: 100, top: 8, k: 8, d: 4, ex: 10 },
    { na: .015, nt: .03, np: .018, sub: 1, nRand: 120, top: 10, k: 8, d: 4, ex: 10 },
    { na: .008, nt: .016, np: .01, sub: 1, nRand: 160, top: 12, k: 10, d: 5, ex: 12 },
  ];
  const LV_MAX = LEVELS.length - 1;
  // plain reversi search (every throw assumed to land where it is aimed): value of b for p, p to move
  const ORDER = Array.from({ length: 64 }, (_, i) => i).sort((u, v) => W[v] - W[u]);
  function negamax(b, p, d, al, be, passed) {
    const exact = d > 60;
    if (d <= 0) return evaluate(b, p);
    let any = false, best = -Infinity;
    for (const q of ORDER) {
      if (b[q] || !flipsAt(b, q, p).length) continue;
      any = true;
      const v = -negamax(play(b, p, q), 3 - p, d - 1, -be, -al, false);
      if (v > best) { best = v; if (v > al) { al = v; if (al >= be) break; } }
    }
    if (any) return best;
    if (passed || !canMove(b, 3 - p)) return final(b, p);
    return -negamax(b, 3 - p, exact ? d : d - 1, -be, -al, true);
  }
  function final(b, p) { const dd = score(b).diff, d = p === 1 ? dd : -dd; return d * 1000 + Math.sign(d) * 50000; }
  const empties = b => { let n = 0; for (let i = 0; i < 64; i++) if (!b[i]) n++; return n; };
  // pick a throw for p on b at a level; tr = the throw of the turn (1..3: a miss before the third is thrown again).
  // returns { th (what it aims at), shot (what it actually throws, with its noise), v }
  function think(b, p, lv, seed, tr) {
    const L = LEVELS[Math.max(1, Math.min(LV_MAX, lv | 0))], rnd = rng(seed || (Date.now() & 0xffffffff));
    tr = Math.max(1, Math.min(TRIES, tr | 0 || 1));
    const n0 = empties(b), d = L.ex && n0 <= L.ex ? 99 : L.d;
    // the value of each cell it can take (and of losing the turn)
    const V = new Map();
    // (in the opening each cell's value gets a little random push, so that a game is not the same game every time: without it
    //  Lv10 against itself played one line from the start again and again — and that line was a white win, 2026-12-08)
    const J = n0 >= 52 ? 30 : n0 >= 44 ? 12 : n0 >= 38 ? 5 : 0;
    for (const q of targets(b, p)) V.set(q, -negamax(play(b, p, q), 3 - p, d - 1, -Infinity, Infinity, false) + (J ? (rnd() * 2 - 1) * J : 0));
    // three misses: the opponent puts the disc on the worst cell for p
    let passV = Infinity; for (const v of V.values()) passV = Math.min(passV, v);
    if (passV === Infinity) passV = evaluate(b, p);
    const val = r => r.ok ? V.get(r.stop) : null;   // null: a miss (its value depends on the throws left)
    const cands = candidates(b, p, rnd, L.nRand, L.sub);
    for (const q of V.keys()) for (const th of shotsTo(b, p, q, 2)) cands.push(th);
    if (!cands.length) cands.push({ s: 0, t: 4, a: 0, p: 0.5 });
    // the value of the turn with n throws left, if each throw is judged by its outcomes: W[0] = the turn lost
    const left = TRIES - tr + 1;
    const scored = cands.map(th => { const r = simulate(b, p, th); return { th, o: [val(r)], nom: r.ok }; });
    const mean = (e, w) => { let s = 0; for (const v of e.o) s += v === null ? w : v; return s / e.o.length; };
    // a first pass with nothing left to lose: misses worth losing the turn
    scored.sort((u, v) => mean(v, passV) - mean(u, passV));
    let pool = scored.slice(0, Math.max(1, L.top || 1));
    if (L.top) {
      // a little search around each, then each judged by its outcomes under this level's own aim noise
      const extra = [];
      for (const e of pool) for (let k = 0; k < 8; k++) { const th = { s: e.th.s, t: e.th.t + (rnd() - .5) * .2, a: e.th.a + (rnd() - .5) * .05, p: Math.max(0, Math.min(1, e.th.p + (rnd() - .5) * .04)) }; const r = simulate(b, p, th); extra.push({ th, o: [val(r)], nom: r.ok }); }
      pool = pool.concat(extra).sort((u, v) => mean(v, passV) - mean(u, passV)).slice(0, L.top);
      for (const e of pool) { e.o = []; for (let k = 0; k < L.k; k++) e.o.push(val(simulate(b, p, noisy(e.th, L, rnd)))); }
    }
    // (a miss is worth a hair less than the same value thrown in: at equal values it throws to hit, never out on purpose)
    let w = passV - 1, best = pool[0];
    for (let n = 1; n <= left; n++) {
      let bv = -Infinity, be = pool[0];
      // (a throw that would hit if thrown true wins a tie: with no hope of hitting it still aims at a cell, not out over the rim)
      for (const e of pool) { const v = mean(e, w) + (e.nom ? .5 : 0); if (v > bv) { bv = v; be = e; } }
      w = mean(be, w) - 1; best = be;
    }
    return { th: best.th, shot: noisy(best.th, L, rnd), v: w };
  }
  const noisy = (th, L, rnd) => ({ s: th.s, t: Math.max(R, Math.min(N - R, th.t + gauss(rnd) * L.nt)), a: th.a + gauss(rnd) * L.na, p: Math.max(0, Math.min(1, th.p + gauss(rnd) * L.np)) });
  function gauss(rnd) { let u = 0, v = 0; while (!u) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  // the opponent of p picks the cell for p's disc (after p's three misses): the one worst for p. Returns the cell.
  function pickFor(b, p, lv) {
    const L = LEVELS[Math.max(1, Math.min(LV_MAX, lv | 0))], d = L.ex && empties(b) <= L.ex ? 99 : L.d;
    let best = -1, bv = Infinity;
    for (const q of targets(b, p)) { const v = -negamax(play(b, p, q), 3 - p, d - 1, -Infinity, Infinity, false); if (v < bv) { bv = v; best = q; } }
    return best;
  }

  /* ---------- a game ---------- */
  // replay a list of actions from the start: a throw { s, t, a, p } or a pick { q } (the cell the opponent chose after three
  // misses). Returns { board, turn (0 = over), tr, pick, n, hist: [{ th, p, tr, ok, stop, lost, flips, q }] }
  function replay(list) {
    let b = start(), p = 1, tr = 1, pick = false; const hist = [];
    for (const a of list) {
      if (!p) break;
      if (pick) {
        if (a.q == null || b[a.q] || !flipsAt(b, a.q, p).length) break;
        const fl = flipsAt(b, a.q, p); b = play(b, p, a.q); hist.push({ q: a.q, p, tr, ok: true, stop: a.q, flips: fl, pick: true });
        const nx = after(b, p); p = nx.p; tr = nx.tr; pick = false; continue;
      }
      if (a.q != null) break;
      const r = simulate(b, p, a); hist.push({ th: a, p, tr, ok: r.ok, stop: r.stop, lost: r.lost, flips: r.flips }); b = r.board;
      const nx = nextTurn(b, p, r.ok, tr); p = nx.p; tr = nx.tr; pick = nx.pick;
    }
    if (!list.length && !canMove(b, p)) p = canMove(b, 3 - p) ? 3 - p : 0;
    return { board: b, turn: p, tr, pick, n: hist.length, hist, over: !p };
  }
  const sqName = sq => 'abcdefgh'[sq & 7] + ((sq >> 3) + 1);
  const ICE = { TRIES, KOMI, score, DIM, N, R, start, flipsAt, count, full, canMove, targets, reach, shotsTo, nextTurn, after, play, pickFor, startOf, dirOf, speedOf, powerOf, glideOf, simulate, evaluate, think, LEVELS, LV_MAX, replay, sqName, cellX: cx, cellY: cy, rng };
  if (typeof module !== 'undefined') module.exports = ICE; else root.ICE = ICE;
})(typeof self !== 'undefined' ? self : this);
