/* =====================================================================
   モグラたたきリバーシ (Mole Whack Reversi) — rules, mole spawner and AI. No DOM: shared by the 3D table play
   (atlas/games/molereversi.js), the rules course (atlas/rules/molereversi.js) and the balance tools (molereversi/tools/).
   Real time, no turns. Spec: claude/molereversi-spec.md.

   · The board is reversi's (8×8, the usual four discs in the middle). Black = 1, white = 2.
   · Moles pop out of the holes of empty squares where somebody can play (legal for black, white or both). The helmet says who
     may whack it: black, white, or half-and-half (both). One pops every SPAWN seconds and stays up LIFE seconds.
   · Whack a mole you may play there → your disc goes in and the flanked discs turn, as in reversi.
     Whack a mole of the other colour only → it ducks (you took it away) but your hammer is stunned for STUN seconds.
   · One-move lead (the game's tempo rule): after a hit that puts you a move ahead of the other side (your hits − theirs ≥ LEAD),
     your hammer is locked until the other side hits, or has had a mole of its own up for REL seconds (the lock waits for the
     other side's real chance: a raw timer let a quick player wipe the other out in the opening, two hits in a row). A side with
     no move at all does not hold the other's hammer.
   · A mole whose square changes (it is no longer legal for its helmet, or becomes legal for the other colour) ducks at once.
   · Neither colour can play → the game ends; more discs wins.
   Times are in seconds of game time; the page calls step(G, dt) every frame (performance.now based: it freezes with the page).
   ===================================================================== */
(function (root) {
  'use strict';
  // WAVE > 0: the waves (2026-12-10 ユーザー「ただただ慌ただしいだけ」→ 案A): every WAVE seconds WN moles come up together and
  // stay LIFE seconds; each side may whack once a wave (a put, or a whack at the other side's mole). WAVE 0: the old free
  // spawner (a mole every SPAWN seconds) with the one-move lead lock (LEAD / REL).
  const RULE = { OPEN: 4, SPAWN: .35, LIFE: 1.8, RISE: .12, STUN: .6, LEAD: 1, REL: 1, SWING: .22, COOL: .35, MAXUP: 5, WAVE: 2.6, WN: 4, WMIN: 2, AUTO: 1, KEEP: 1, REFILL: 2 };

  function rng(seed) { let s = (seed >>> 0) || 1; const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.state = () => s; f.set = v => { s = v >>> 0; }; return f; }

  const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  function flips(b, sq, c) {
    if (b[sq]) return [];
    const o = 3 - c, r0 = sq >> 3, c0 = sq & 7, out = [];
    for (let d = 0; d < 8; d++) {
      const dr = DIRS[d][0], dc = DIRS[d][1]; let r = r0 + dr, k = c0 + dc, n = 0;
      while (r >= 0 && r < 8 && k >= 0 && k < 8 && b[r * 8 + k] === o) { r += dr; k += dc; n++; }
      if (n && r >= 0 && r < 8 && k >= 0 && k < 8 && b[r * 8 + k] === c) { let rr = r0 + dr, kk = c0 + dc; for (let i = 0; i < n; i++) { out.push(rr * 8 + kk); rr += dr; kk += dc; } }
    }
    return out;
  }
  function canPlay(b, sq, c) {
    if (b[sq]) return false;
    const o = 3 - c, r0 = sq >> 3, c0 = sq & 7;
    for (let d = 0; d < 8; d++) {
      const dr = DIRS[d][0], dc = DIRS[d][1]; let r = r0 + dr, k = c0 + dc, n = 0;
      while (r >= 0 && r < 8 && k >= 0 && k < 8 && b[r * 8 + k] === o) { r += dr; k += dc; n++; }
      if (n && r >= 0 && r < 8 && k >= 0 && k < 8 && b[r * 8 + k] === c) return true;
    }
    return false;
  }
  function legal(b, c) { const m = []; for (let s = 0; s < 64; s++) if (!b[s] && canPlay(b, s, c)) m.push(s); return m; }
  const kindAt = (b, sq) => (canPlay(b, sq, 1) ? 1 : 0) | (canPlay(b, sq, 2) ? 2 : 0);   // 1 black, 2 white, 3 both
  const count = (b, c) => { let n = 0; for (let i = 0; i < 64; i++) if (b[i] === c) n++; return n; };
  function startBoard() { const b = new Int8Array(64); b[27] = b[36] = 2; b[28] = b[35] = 1; return b; }

  /* ---------- the game ---------- */
  // o: { seed, board (64 values), hits: [b, w], t, rule: {…overrides} }
  function create(o) {
    o = o || {};
    const R = Object.assign({}, RULE, o.rule || {});
    const G = {
      R, rnd: rng(o.seed || (Math.random() * 4294967296) >>> 0), board: o.board ? Int8Array.from(o.board) : startBoard(),
      t: +o.t || 0, hits: [0, (o.hits && +o.hits[0]) || 0, (o.hits && +o.hits[1]) || 0], lockAcc: 0, last: -1, lastBy: 0,
      moles: [], nextSpawn: (+o.t || 0) + .7, wave: 0, used: [-1, -1, -1], denied: [null, [], []], stun: [0, 0, 0], swing: [0, 0, 0], cool: new Float64Array(64), over: false, id: 0, kinds: null, n: 0,
    };
    G.n = 64 - G.board.reduce((a, x) => a + (x ? 0 : 1), 0) - 4;
    refresh(G);
    return G;
  }
  // the legal squares of both colours (after every change of the board)
  function refresh(G) {
    const k = new Int8Array(64); let any = false;
    for (let s = 0; s < 64; s++) if (!G.board[s]) { k[s] = kindAt(G.board, s); if (k[s]) any = true; }
    G.kinds = k; if (!any) G.over = true;
    return any;
  }
  const lead = (G, c) => G.hits[c] - G.hits[3 - c];
  // locked: a move ahead, and the other side has not yet had its REL seconds of chances (or has no move at all)
  const oppMoves = (G, c) => { const o = 3 - c; for (let s = 0; s < 64; s++) if (G.kinds[s] & o) return true; return false; };
  // waves: locked = this wave's whack is spent (until the next wave)
  const locked = (G, c) => G.R.WAVE ? G.used[c] === G.wave : lead(G, c) >= G.R.LEAD && (G.lockAcc < G.R.REL || G.n < G.R.OPEN) && oppMoves(G, c);
  const lockLeft = (G, c) => !locked(G, c) ? 0 : G.R.WAVE ? Math.max(0, G.nextSpawn - G.t) : Math.max(0, G.R.REL - G.lockAcc);   // (seconds)
  const lockFrac = (G, c) => !locked(G, c) ? 0 : Math.min(1, lockLeft(G, c) / (G.R.WAVE || G.R.REL));
  const lockOf = G => G.R.WAVE ? 0 : G.hits[1] - G.hits[2] >= G.R.LEAD ? 1 : G.hits[2] - G.hits[1] >= G.R.LEAD ? 2 : 0;
  // the wave's clock: 1 as it starts → 0 as the next one comes (waves only)
  const waveFrac = G => G.R.WAVE ? Math.max(0, Math.min(1, (G.nextSpawn - G.t) / G.R.WAVE)) : 0;
  function popMole(G, sq, ev) { const m = { id: ++G.id, sq, k: G.kinds[sq], t0: G.t, gone: null, t1: 0 }; G.moles.push(m); if (ev) ev.push({ e: 'up', m }); return m; }
  // a wave: WN moles at once, at least WMIN of each side's own (when it has that many squares), the rest at random
  function startWave(G, ev) {
    if (G.R.AUTO && G.wave > 0) {   // the wave is over: a late mole (one that came up for the slower side) goes now, so nobody gets two moves in before the other's one
      const downs = [];
      for (const m of G.moles) if (!m.gone) { m.gone = 'down'; m.t1 = G.t; ev.push({ e: 'down', m }); downs.push(m); }
      autoPut(G, downs, ev, true);
      if (G.over) return;
    }
    G.wave++; G.nextSpawn += G.R.WAVE; G.denied = [null, [], []];
    const cand = []; for (let s = 0; s < 64; s++) if (G.kinds[s] && !moleAt(G, s)) cand.push(s);
    for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(G.rnd() * (i + 1)); const x = cand[i]; cand[i] = cand[j]; cand[j] = x; }
    const pick = [], has = c => pick.filter(s => G.kinds[s] & c).length;
    for (const c of [1, 2]) for (const s of cand) { if (has(c) >= G.R.WMIN) break; if ((G.kinds[s] & c) && !pick.includes(s)) pick.push(s); }
    for (const s of cand) { if (pick.length >= G.R.WN) break; if (!pick.includes(s)) pick.push(s); }
    pick.forEach(s => popMole(G, s, ev));
    if (pick.length) ev.push({ e: 'wave', n: pick.length });
  }
  const ready = (G, c) => !G.over && G.t >= G.stun[c] && G.t >= G.swing[c] && !locked(G, c);
  const moleAt = (G, sq) => G.moles.find(m => m.sq === sq && !m.gone) || null;
  // a mole can be whacked from RISE after it shows until it starts going down
  const hittable = (G, m) => !m.gone && G.t >= m.t0 + G.R.RISE * .5 && G.t <= m.t0 + G.R.LIFE;

  // advance the clock: moles go down, new ones come up. Returns the events [{e:'up'|'down'|'duck', m}]
  function step(G, dt) {
    const ev = [];
    if (G.over) return ev;
    G.t += dt;
    // the lock's clock runs only while the trailing side has a mole of its own to whack
    if (G.R.WAVE) {
      const downs = [];
      for (const m of G.moles) if (!m.gone && G.t > m.t0 + G.R.LIFE) { m.gone = 'down'; m.t1 = G.t; ev.push({ e: 'down', m }); downs.push(m); }
      if (G.R.AUTO && downs.length && G.wave > 0) autoPut(G, downs, ev);
      G.moles = G.moles.filter(m => !m.gone || G.t - m.t1 < .5);
      if (G.t >= G.nextSpawn) { if (G.nextSpawn < G.t - G.R.WAVE) G.nextSpawn = G.t; startWave(G, ev); }
      return ev;
    }
    const lk = lockOf(G);
    if (lk && G.lockAcc < G.R.REL) { const o = 3 - lk; if (G.moles.some(m => !m.gone && (m.k & o) && hittable(G, m))) G.lockAcc += dt; }
    for (const m of G.moles) if (!m.gone && G.t > m.t0 + G.R.LIFE) { m.gone = 'down'; m.t1 = G.t; G.cool[m.sq] = G.t + G.R.COOL; ev.push({ e: 'down', m }); }
    G.moles = G.moles.filter(m => !m.gone || G.t - m.t1 < .5);
    while (G.t >= G.nextSpawn) {
      G.nextSpawn += G.R.SPAWN;
      const up = G.moles.filter(m => !m.gone).length;
      if (up >= G.R.MAXUP) continue;
      const cand = [];
      for (let s = 0; s < 64; s++) if (G.kinds[s] && !moleAt(G, s) && G.cool[s] <= G.t) cand.push(s);
      if (!cand.length) continue;
      const sq = cand[Math.floor(G.rnd() * cand.length)];
      const m = { id: ++G.id, sq, k: G.kinds[sq], t0: G.t, gone: null, t1: 0 };
      G.moles.push(m); ev.push({ e: 'up', m });
    }
    return ev;
  }

  // AUTO: a side that let its last mole of the wave go without whacking: one of those moles puts the stone itself
  // (waiting for a better square is then never better than the best mole shown, and nobody can stall the game)
  function autoPut(G, downs, ev, final) {
    const order = G.rnd() < .5 ? [1, 2] : [2, 1];
    for (const c of order) {
      if (G.over || G.used[c] === G.wave) continue;
      if (G.moles.some(x => !x.gone && (x.k & c))) continue;   // it still has a mole of its own up
      let sqs = downs.filter(m => (m.k & c) && (G.kinds[m.sq] & c)).map(m => m.sq);
      // the end of the wave and still no move (the other side whacked its moles away): any square but the whacked ones
      if (!sqs.length && final) {
        const all = legal(G.board, c), d = G.denied[c] || [];
        sqs = all.filter(s => !d.includes(s)); if (!sqs.length) sqs = all;
      }
      if (!sqs.length) continue;
      const sq = sqs[Math.floor(G.rnd() * sqs.length)], m = downs.find(x => x.sq === sq) || null;
      const r = place(G, c, sq); if (m) { m.gone = 'auto'; m.by = c; }
      ev.push({ e: 'auto', c, sq, m, flips: r.flips, ducks: r.ducks });
    }
  }
  function place(G, c, sq) {
    const fl = flips(G.board, sq, c);
    G.board[sq] = c; for (const x of fl) G.board[x] = c;
    G.hits[c]++; G.n++; G.last = sq; G.lastBy = c;
    if (G.R.WAVE) G.used[c] = G.wave;
    refresh(G);
    const ducks = [];
    const morph = [];
    for (const x of G.moles) if (!x.gone && G.kinds[x.sq] !== x.k) {
      const k = G.R.KEEP ? x.k & G.kinds[x.sq] : 0;   // KEEP: a mole still legal for (one of) its side(s) stays (a half one turns into that side's)
      if (k) { if (k !== x.k) { x.k = k; morph.push(x); } continue; }
      x.gone = 'duck'; x.t1 = G.t; G.cool[x.sq] = G.t + G.R.COOL * .5; ducks.push(x);
    }
    return { flips: fl, ducks, morph };
  }
  // a whack by colour c at square sq. Returns { r: 'put'|'stun'|'locked'|'busy'|'miss', flips, m, ducks: [moles] }
  function hit(G, c, sq) {
    if (G.over) return { r: 'over' };
    if (G.t < G.stun[c] || G.t < G.swing[c]) return { r: 'busy' };
    const m = moleAt(G, sq);
    if (!m || !hittable(G, m)) { G.swing[c] = G.t + G.R.SWING * .6; return { r: 'miss' }; }
    if (locked(G, c)) return { r: 'locked', m };
    G.swing[c] = G.t + G.R.SWING;
    if (!(m.k & c)) {   // not yours: it ducks, your hammer is stunned (waves: this wave's whack is spent on it)
      m.gone = 'bonk'; m.t1 = G.t; m.by = c; G.cool[sq] = G.t + G.R.COOL;
      if (G.R.WAVE) { G.used[c] = G.wave; if (G.denied) G.denied[m.k].push(sq); } else G.stun[c] = G.t + G.R.STUN;
      return { r: 'stun', m, flips: [] };
    }
    const fl = flips(G.board, sq, c);
    if (!fl.length) { m.gone = 'bonk'; m.t1 = G.t; G.stun[c] = G.t + G.R.STUN; return { r: 'stun', m, flips: [] }; }   // (cannot happen: moles follow the board)
    m.gone = 'hit'; m.t1 = G.t; m.by = c;
    const { ducks, morph } = place(G, c, sq);
    if (!G.R.WAVE && lead(G, c) >= G.R.LEAD) G.lockAcc = 0;   // a move ahead: locked (until the other side hits, or has had its chances)
    // waves: the other side, its whack not yet spent, has lost every mole of its own to this put → one comes up for it
    // (so the quicker side does not take the slower one's move away: each side gets its move in every wave)
    const ups = [];
    if (G.R.WAVE && G.wave > 0 && !G.over) {
      const o = 3 - c;
      if (G.R.REFILL === 2 && G.used[o] !== G.wave) for (const x of G.moles) if (!x.gone && x.k === o) { x.gone = 'duck'; x.t1 = G.t; ducks.push(x); }   // RESHUFFLE: a fresh hand for the new board
      const want = G.R.REFILL ? G.R.WMIN : 1, have = G.moles.filter(x => !x.gone && (x.k & o)).length;
      if (G.used[o] !== G.wave && have < want && (G.R.REFILL || !have)) {
        const cs = []; for (let s = 0; s < 64; s++) if ((G.kinds[s] & o) && !moleAt(G, s)) cs.push(s);
        for (let i = have; i < want && cs.length; i++) ups.push(popMole(G, cs.splice(Math.floor(G.rnd() * cs.length), 1)[0]));
      }
    }
    return { r: 'put', m, flips: fl, ducks, ups, morph };
  }
  function result(G) { const b = count(G.board, 1), w = count(G.board, 2); return { b, w, win: b > w ? 1 : w > b ? 2 : 0 }; }

  /* ---------- evaluation (the AI and the hints) ---------- */
  const PW = [
    120, -25, 20, 6, 6, 20, -25, 120,
    -25, -45, -4, -2, -2, -4, -45, -25,
    20, -4, 3, 2, 2, 3, -4, 20,
    6, -2, 2, 0, 0, 2, -2, 6,
    6, -2, 2, 0, 0, 2, -2, 6,
    20, -4, 3, 2, 2, 3, -4, 20,
    -25, -45, -4, -2, -2, -4, -45, -25,
    120, -25, 20, 6, 6, 20, -25, 120];
  const CORNER = [0, 7, 56, 63], XSQ = { 9: 0, 14: 7, 49: 56, 54: 63 }, CSQ = { 1: 0, 8: 0, 6: 7, 15: 7, 48: 56, 57: 56, 55: 63, 62: 63 };
  // the board from colour c's side (bigger = better for c). w: { pos, mob, disc }
  function evalB(b, c, w) {
    const o = 3 - c; let s = 0, empt = 0;
    for (let i = 0; i < 64; i++) {
      const x = b[i]; if (!x) { empt++; continue; }
      let v = PW[i];
      // an X / C square next to a taken corner is no longer a liability
      if ((i in XSQ && b[XSQ[i]]) || (i in CSQ && b[CSQ[i]])) v = 4;
      s += x === c ? v : -v;
    }
    let m1 = 0, m2 = 0;
    for (let i = 0; i < 64; i++) if (!b[i]) { if (canPlay(b, i, c)) m1++; if (canPlay(b, i, o)) m2++; }
    // mobility = more of your own moles: it counts more here than in reversi
    const late = empt < 14 ? (14 - empt) / 14 : 0;
    const d = count(b, c) - count(b, o);
    if (!m1 && !m2) return (d > 0 ? 1e4 : d < 0 ? -1e4 : 0) + d * 50;
    return s * w.pos * (1 - late * .6) + (m1 - m2) * w.mob + d * w.disc * (late * 6 + .15);
  }
  const W_EVAL = { pos: 1, mob: 9, disc: 2 };
  function put(b, sq, c) { const nb = Int8Array.from(b), fl = flips(b, sq, c); nb[sq] = c; for (const x of fl) nb[x] = c; return nb; }
  // the value of playing sq for c: depth 1 = the board after it; deeper = the other side answers (the usual alternation:
  // the one-move lead makes the next move almost always theirs)
  function search(b, c, me, depth, al, be) {
    if (depth === 0) return evalB(b, me, W_EVAL);
    const ms = legal(b, c);
    if (!ms.length) { if (!legal(b, 3 - c).length) return evalB(b, me, W_EVAL); return search(b, 3 - c, me, depth - 1, al, be); }
    // order: by square weight
    ms.sort((x, y) => PW[y] - PW[x]);
    if (c === me) { let v = -1e9; for (const m of ms) { v = Math.max(v, search(put(b, m, c), 3 - c, me, depth - 1, al, be)); al = Math.max(al, v); if (al >= be) break; } return v; }
    let v = 1e9; for (const m of ms) { v = Math.min(v, search(put(b, m, c), 3 - c, me, depth - 1, al, be)); be = Math.min(be, v); if (al >= be) break; } return v;
  }
  // values of every legal square for colour c (and how much each would help the other side, for denial)
  function values(b, c, depth) {
    const out = {};
    for (const sq of legal(b, c)) out[sq] = depth <= 1 ? evalB(put(b, sq, c), c, W_EVAL) : search(put(b, sq, c), 3 - c, c, depth - 1, -1e9, 1e9);
    return out;
  }

  /* ---------- the AI player ----------
     One knob s (0 … 1) makes a whole player: react (mean seconds from seeing a mole to the whack), jit (spread), look (how it
     judges a square: 0 at random, 1 by the discs it turns, 2+ = search depth − 1 with the evaluation above), noise (how much its
     judgement wobbles, a share of the spread between its best and worst square), skip (how far below the best it still lets a
     mole go, 0 = whacks anything), err (chance of whacking a mole that is not its colour by mistake), deny (whacks the other
     side's corner moles, taking the stun). The levels 1–20 are points on s, placed so that each level beats the one below
     about 62 % of the time (molereversi/tools/ladder.js, claude/molereversi-spec.md).                                       */
  const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
  function prof(s) {
    s = Math.max(0, Math.min(1, s));
    return {
      react: lerp(1.15, .34, Math.pow(s, .9)), jit: lerp(.32, .06, s), attn: lerp(.45, 1, s / .6),
      look: .3 + s * 3.7,   // (fractional: 2.4 = depth 2 on 60 % of the positions, depth 3 on the rest)
      noise: 1.2 * Math.pow(1 - s, 1.5), skip: lerp(0, 1, (s - .05) / .7), err: lerp(.2, 0, s / .8), deny: lerp(0, 1, (s - .4) / .4),
    };
  }
  // level → s (fitted: tools/ladder.js)
  const LVS = [0, 0, .323, .385, .46, .518, .548, .57, .591, .656, .683, .715, .751, .777, .806, .847, .888, .915, .935, .961, 1];  // 2026-12-11 波制＋見送りの自動の一手（AUTO）で取り直し（93組×180局、隣のレベルに約55%）
  function lvS(level) { const L = Math.max(1, Math.min(20, +level || 1)), i = Math.min(19, Math.floor(L)), f = L - i; return lerp(LVS[i], LVS[Math.min(20, i + 1)], f); }
  const LV = [null]; for (let n = 1; n <= 20; n++) LV.push(prof(lvS(n)));
  function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  // ai(level, colour, seed) → { tick(G) → sq to whack now, or -1 }. Call tick every frame; it plans a mole and whacks it after
  // its reaction time (the plan is dropped when the board changes or the mole goes).
  function ai(level, c, seed, over) {
    const P = Object.assign({}, over && over.s != null ? prof(over.s) : prof(lvS(level)), over || {});
    const r = rng(seed || 7);
    let plan = null, noticed = {}, cacheN = -1, vals = null, best = 0, worst = 0, oppV = null, seen = {}, waitFrom = 0;
    function look(G) {
      if (cacheN === G.n && vals) return;
      cacheN = G.n; seen = {};
      const b = G.board;
      const lk = Math.floor(P.look) + (r() < P.look - Math.floor(P.look) ? 1 : 0);
      if (lk >= 2) vals = values(b, c, lk - 1);
      else { vals = {}; for (const sq of legal(b, c)) vals[sq] = lk === 1 ? flips(b, sq, c).length : r(); }
      let vs = Object.values(vals); best = vs.length ? Math.max(...vs) : 0; worst = vs.length ? Math.min(...vs) : 0;
      if (P.noise && vs.length > 1) { const sp = Math.max(1, best - worst) * P.noise; for (const k in vals) vals[k] += gauss(r) * sp; vs = Object.values(vals); best = Math.max(...vs); worst = Math.min(...vs); }
      oppV = P.deny ? (() => { const o = {}; for (const sq of legal(b, 3 - c)) if (CORNER.includes(sq)) o[sq] = 1; return o; })() : null;
      waitFrom = G.t;
    }
    return {
      P,
      tick(G) {
        if (G.over) return -1;
        if (plan) {
          const m = moleAt(G, plan.sq);
          if (!m || m.id !== plan.id || G.n !== plan.n) plan = null;
          else if (G.t >= plan.at) { plan = null; if (ready(G, c)) return m.sq; return -1; }
          else return -1;
        }
        if (!ready(G, c)) return -1;
        if (G.R.WAVE && P.late && G.used[3 - c] !== G.wave && G.t - (G.nextSpawn - G.R.WAVE) < P.late) return -1;   // (tools: waits to see the other side's move)
        if (P.idle) return -1;   // (tools: never whacks)
        look(G);
        // the moles it has noticed (each is seen once: a new one is considered when it shows up)
        let pick = null, pv = -1e18;
        const span = Math.max(1e-6, best - worst), waited = G.t - waitFrom;
        // what is still acceptable: from (best − skip × span) down to anything after ~2 s of waiting
        const floor = best - span * (1 - P.skip) - span * Math.min(1, waited / 2.2) * P.skip;
        for (const m of G.moles) {
          if (m.gone || !hittable(G, m) || seen[m.id] || m.t0 + G.R.LIFE < G.t + P.react * .8) continue;
          if (P.attn < 1) { if (noticed[m.id] == null) noticed[m.id] = r() < P.attn; if (!noticed[m.id]) continue; }   // (a mole it never noticed)
          if (m.k & c) {
            const v = vals[m.sq]; if (v == null) continue;
            if (P.skip && !G.R.WAVE && v < floor) continue;
            if (G.R.WAVE && P.hold != null && v < best - P.hold) continue;   // (tools: a player who holds out for a better square — rule-hole tests)
            if (v > pv) { pv = v; pick = m; }
          } else if (oppV && oppV[m.sq] && r() < P.deny) { if (1e17 > pv) { pv = 1e17; pick = m; } }
          else if (P.err && r() < P.err * .25) { pick = m; pv = 1e18; }   // (a slip: whacks the wrong colour)
        }
        if (P.passby != null && G.R.WAVE && (!pick || pv < best - P.passby) && pv < 1e17) {   // (tools: passes by whacking one of the other side's moles)
          const o = G.moles.find(m => !m.gone && hittable(G, m) && !(m.k & c) && m.t0 + G.R.LIFE > G.t + P.react);
          if (o) { pick = o; pv = 1e17; } else if (pick && pv < best - P.passby) pick = null;
        }
        if (!pick) return -1;
        const rt = Math.max(.22, P.react + gauss(r) * P.jit);
        // a mole that will be gone before its hammer lands is not worth the swing
        if (pick.t0 + G.R.LIFE < G.t + rt) return -1;
        plan = { sq: pick.sq, id: pick.id, at: G.t + rt, n: G.n };
        return -1;
      },
      reset() { plan = null; cacheN = -1; },
    };
  }

  // a whole game between two AIs (the balance tools): returns { win, b, w, t, hits }
  function selfplay(lvB, lvW, seed, o) {
    o = o || {};
    const G = create({ seed, rule: o.rule });
    const A = [null, ai(lvB, 1, seed * 7 + 1, o.overB), ai(lvW, 2, seed * 13 + 5, o.overW)], dt = 1 / 30;
    while (!G.over && G.t < 400) {
      step(G, dt);
      const order = G.rnd() < .5 ? [1, 2] : [2, 1];
      for (const c of order) { const sq = A[c].tick(G); if (sq >= 0) hit(G, c, sq); }
    }
    return Object.assign(result(G), { t: G.t, hits: G.hits.slice(1) });
  }

  // the save (途中セーブ): the board, the hits, the clock, the spawner's state
  function snap(G) { return { board: Array.from(G.board), hits: G.hits.slice(1), t: G.t, lockAcc: G.lockAcc, last: G.last, rs: G.rnd.state(), wave: G.wave }; }
  function restore(o, rule) { const G = create({ board: o.board, hits: o.hits, t: o.t, seed: 1, rule }); if (o.rs) G.rnd.set(o.rs); G.lockAcc = +o.lockAcc || 0; G.last = o.last == null ? -1 : +o.last; G.wave = +o.wave || 0; G.nextSpawn = G.t + .8; return G; }

  const API = { RULE, LV, LVS, prof, lvS, lockOf, lockFrac, waveFrac, startWave, create, step, hit, result, legal, flips, canPlay, kindAt, count, startBoard, lead, locked, lockLeft, ready, moleAt, hittable, refresh, evalB, values, ai, selfplay, snap, restore, rng, PW };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.MoleEngine = API;
})(typeof self !== 'undefined' ? self : this);
