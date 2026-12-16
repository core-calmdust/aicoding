/* =====================================================================
   モグラたたきリバーシ (Mole Whack Reversi) — rules, mole spawner and AI. No DOM: shared by the 3D table play
   (atlas/games/molereversi.js), the rules course (atlas/rules/molereversi.js) and the balance tools (molereversi/tools/).
   Real time, no turns. Spec: claude/molereversi-spec.md.

   · The board is reversi's (8×8, the usual four discs in the middle). Black = 1, white = 2, 3 = a square nobody plays (a
     scarecrow of the 畑 board, or the outer ring of the 6×6 game: 2026-12-16). A 3 is neither colour, so it stops a line.
   · Moles pop out of the holes of empty squares where somebody can play (legal for black, white or both). The helmet says who
     may whack it: black, white, or half-and-half (both). One pops every SPAWN seconds and stays up LIFE seconds.
   · Whack a mole you may play there → your disc goes in and the flanked discs turn, as in reversi.
     Whack a mole of the other colour only → it ducks (you took it away) but your hammer is stunned for STUN seconds.
   · One-move lead (the game's tempo rule): after a hit that puts you a move ahead of the other side (your hits − theirs ≥ LEAD),
     your hammer is locked until the other side hits, or has had a mole of its own up for REL seconds (the lock waits for the
     other side's real chance: a raw timer let a quick player wipe the other out in the opening, two hits in a row). A side with
     no move at all does not hold the other's hammer.
   · A side with no square of its own to play passes: its hammer does nothing (not even whack the other side's moles).
   · A mole whose square changes (it is no longer legal for its helmet, or becomes legal for the other colour) ducks at once.
   · Neither colour can play → the game ends; more discs wins.
   Times are in seconds of game time; the page calls step(G, dt) every frame (performance.now based: it freezes with the page).
   ===================================================================== */
(function (root) {
  'use strict';
  // WAVE > 0: the waves (2026-12-10 ユーザー「ただただ慌ただしいだけ」→ 案A): every WAVE seconds WN moles come up together and
  // stay LIFE seconds; each side may whack once a wave (a put, or a whack at the other side's mole). WAVE 0: the old free
  // spawner (a mole every SPAWN seconds) with the one-move lead lock (LEAD / REL).
  const RULE = { GOLD: 0, BIG: 0, CHEST: 3, MELT: [8, 14], OPEN: 4, SPAWN: .35, LIFE: 1.8, RISE: .12, STUN: .6, LEAD: 1, REL: 1, SWING: .22, COOL: .35, MAXUP: 5, WAVE: 2.6, WN: 4, WMIN: 2, AUTO: 1, KEEP: 1, REFILL: 2 };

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
  function startBoard(n) { const b = new Int8Array(64); if (n === 6) for (let i = 0; i < 64; i++) { const r = i >> 3, k = i & 7; if (!r || !k || r === 7 || k === 7) b[i] = 3; } b[27] = b[36] = 2; b[28] = b[35] = 1; return b; }
  // the 畑 board's scarecrows (2026-12-16 ユーザー「盤ごとにルール違いになったりすると面白いかも」): pairs of squares nobody plays,
  // placed point-symmetrically (the opening is symmetric that way, colours included: fair to both sides) and never side by
  // side. 8×8: two pairs, on the ring next to the edge (not the X squares) or on the edge (not a corner or a C square);
  // 6×6: one pair on its edge
  const CROW8 = [10, 11, 12, 13, 17, 22, 25, 30, 33, 38, 41, 46, 50, 51, 52, 53, 2, 3, 4, 5, 16, 24, 32, 40, 23, 31, 39, 47, 58, 59, 60, 61];
  const CROW6 = [11, 12, 25, 33, 52, 51, 38, 30];
  // pairs of squares for a board's twist, point-symmetric and never side by side (scarecrows, snowmen, chests)
  function pairsOf(b, pairs, r, cand) {
    const out = [];
    const near = (a, c) => Math.abs((a >> 3) - (c >> 3)) <= 1 && Math.abs((a & 7) - (c & 7)) <= 1;
    for (let tries = 0; out.length < pairs * 2 && tries < 200; tries++) {
      const s = cand[Math.floor(r() * cand.length)], t = 63 - s;
      if (b[s] || b[t] || out.some(x => near(x, s) || near(x, t)) || near(s, t)) continue;
      out.push(s, t);
    }
    return out;
  }
  function crows(b, pairs, r) { const out = pairsOf(b, pairs, r, b[0] === 3 ? CROW6 : CROW8); for (const s of out) b[s] = 3; return out; }
  // the 宝島 board's chests (2026-12-16 ユーザー「全部で6種になるようにしましょう」): squares worth CHEST more discs to whoever holds
  // them at the end — any square but a corner, an X square or the four in the middle
  function chestCand(b) {
    const six = b[0] === 3, a = [], lo = six ? 1 : 0, hi = six ? 6 : 7;
    for (let s = 0; s < 64; s++) {
      const r = s >> 3, k = s & 7; if (r < lo || r > hi || k < lo || k > hi || b[s]) continue;
      const er = r === lo || r === hi, ek = k === lo || k === hi, xr = r === lo + 1 || r === hi - 1, xk = k === lo + 1 || k === hi - 1;
      if ((er && ek) || (xr && xk)) continue;
      a.push(s);
    }
    return a;
  }

  /* ---------- the game ---------- */
  // o: { seed, board (64 values), hits: [b, w], t, rule: {…overrides} }
  function create(o) {
    o = o || {};
    const R = Object.assign({}, RULE, o.rule || {});
    const G = {
      R, rnd: rng(o.seed || (Math.random() * 4294967296) >>> 0), board: o.board ? Int8Array.from(o.board) : startBoard(o.size),
      t: +o.t || 0, hits: [0, (o.hits && +o.hits[0]) || 0, (o.hits && +o.hits[1]) || 0], lockAcc: 0, last: -1, lastBy: 0,
      moles: [], nextSpawn: (+o.t || 0) + .7, wave: 0, used: [-1, -1, -1], denied: [null, [], []], stun: [0, 0, 0], swing: [0, 0, 0], cool: new Float64Array(64), over: false, id: 0, kinds: null, n: 0,
    };
    if (!o.board && o.crows) crows(G.board, o.crows, G.rnd);
    // 雪の庭: snowmen — squares nobody plays that melt (become empty) at the waves in R.MELT, a pair at a time
    if (!o.board && o.snow) { const sq = pairsOf(G.board, o.snow, G.rnd, G.board[0] === 3 ? CROW6 : CROW8); for (const x of sq) G.board[x] = 3; G.melt = []; for (let i = 0; i < sq.length; i += 2) G.melt.push({ at: (G.R.MELT || [8, 14])[i / 2] || 99, sqs: [sq[i], sq[i + 1]] }); }
    else if (o.melt) G.melt = o.melt.map(x => ({ at: x.at, sqs: x.sqs.slice() }));
    // 宝島: the chests
    if (o.chests && !o.board) G.chest = pairsOf(G.board, o.chests, G.rnd, chestCand(G.board));
    else if (o.chest) G.chest = o.chest.slice();
    G.extra = [0, 0, 0]; G.big = false;
    G.n = G.board.reduce((a, x) => a + (x === 1 || x === 2 ? 1 : 0), 0) - 4;
    G.size = G.board[0] === 3 ? 6 : 8;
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
    if (G.melt) for (const x of G.melt) if (x.at === G.wave) { for (const s of x.sqs) if (G.board[s] === 3) G.board[s] = 0; refresh(G); ev.push({ e: 'melt', sqs: x.sqs.slice() }); }   // (雪の庭: a pair of snowmen melts)
    // 海辺: every BIG-th wave is a big wave — more moles, and each side may whack twice
    G.big = !!(G.R.BIG && G.wave % G.R.BIG === 0); G.extra = [0, 0, 0];
    const WN = G.big ? G.R.WN + 2 : G.R.WN, WMIN = G.big ? G.R.WMIN + 1 : G.R.WMIN;
    const cand = []; for (let s = 0; s < 64; s++) if (G.kinds[s] && !moleAt(G, s)) cand.push(s);
    for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(G.rnd() * (i + 1)); const x = cand[i]; cand[i] = cand[j]; cand[j] = x; }
    const pick = [], has = c => pick.filter(s => G.kinds[s] & c).length;
    for (const c of [1, 2]) for (const s of cand) { if (has(c) >= WMIN) break; if ((G.kinds[s] & c) && !pick.includes(s)) pick.push(s); }
    for (const s of cand) { if (pick.length >= WN) break; if (!pick.includes(s)) pick.push(s); }
    // the 遊園地 board's gold mole (GOLD = its chance a wave): a half-and-half one (both sides may race for it); whoever whacks
    // it puts their disc and keeps the whack of the wave — one more move. One of the wave's halves turns gold, or a half
    // square comes up gold besides them; none when no square is open to both
    let gold = -1;
    if (G.R.GOLD && G.rnd() < G.R.GOLD) {
      const hs = pick.filter(s => G.kinds[s] === 3);
      if (hs.length) gold = hs[Math.floor(G.rnd() * hs.length)];
      else { const o3 = cand.filter(s => G.kinds[s] === 3 && !pick.includes(s)); if (o3.length) { gold = o3[Math.floor(G.rnd() * o3.length)]; pick.push(gold); } }
    }
    pick.forEach(s => { const m = popMole(G, s, null); if (s === gold) m.gold = true; ev.push({ e: 'up', m }); });
    if (pick.length) ev.push({ e: 'wave', n: pick.length, gold: gold >= 0, big: G.big });
  }
  // no square of its own to play: a pass. Its hammer does nothing then, not even whack the other side's moles away
  // (2026-12-12 ユーザー「自分が取れない場合も妨害は出来ますが、無意味な行為なので行動不能に」: the other side is put down
  // at the wave's end anyway, so the whack only moved its disc — and a side with no move could stall the board with it)
  const noMove = (G, c) => { if (!G.kinds || G.over) return false; for (let s = 0; s < 64; s++) if (G.kinds[s] & c) return false; return true; };
  const ready = (G, c) => !G.over && G.t >= G.stun[c] && G.t >= G.swing[c] && !locked(G, c) && !noMove(G, c);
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
  // the whack of the wave is spent (a big wave: the first of two only uses up the extra one)
  function spend(G, c) { if (!G.R.WAVE) return; if (G.big && !G.extra[c]) G.extra[c] = 1; else G.used[c] = G.wave; }
  function place(G, c, sq, free) {
    const fl = flips(G.board, sq, c);
    G.board[sq] = c; for (const x of fl) G.board[x] = c;
    G.hits[c]++; G.n++; G.last = sq; G.lastBy = c;
    if (!free) spend(G, c);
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
  // a whack by colour c at square sq. Returns { r: 'put'|'stun'|'locked'|'pass'|'busy'|'miss', flips, m, ducks: [moles] }
  function hit(G, c, sq) {
    if (G.over) return { r: 'over' };
    if (G.t < G.stun[c] || G.t < G.swing[c]) return { r: 'busy' };
    if (noMove(G, c)) return { r: 'pass', m: moleAt(G, sq) };   // (no move of its own: it passes, and cannot whack the other side's moles)
    const m = moleAt(G, sq);
    if (!m || !hittable(G, m)) { G.swing[c] = G.t + G.R.SWING * .6; return { r: 'miss' }; }
    if (locked(G, c)) return { r: 'locked', m };
    G.swing[c] = G.t + G.R.SWING;
    if (!(m.k & c)) {   // not yours: it ducks, your hammer is stunned (waves: this wave's whack is spent on it)
      m.gone = 'bonk'; m.t1 = G.t; m.by = c; G.cool[sq] = G.t + G.R.COOL;
      if (G.R.WAVE) { spend(G, c); if (G.denied) G.denied[m.k].push(sq); } else G.stun[c] = G.t + G.R.STUN;
      return { r: 'stun', m, flips: [] };
    }
    const fl = flips(G.board, sq, c);
    if (!fl.length) { m.gone = 'bonk'; m.t1 = G.t; G.stun[c] = G.t + G.R.STUN; return { r: 'stun', m, flips: [] }; }   // (cannot happen: moles follow the board)
    m.gone = 'hit'; m.t1 = G.t; m.by = c;
    const { ducks, morph } = place(G, c, sq, m.gold && G.R.WAVE);   // (the gold mole: the whack of the wave is not spent)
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
    return { r: 'put', m, flips: fl, ducks, ups, morph, gold: !!m.gold };
  }
  // the score: the discs, and on 宝島 CHEST more for each chest square held
  const chestOf = (G, c) => G.chest ? G.chest.filter(s => G.board[s] === c).length : 0;
  function score(G, c) { return count(G.board, c) + chestOf(G, c) * G.R.CHEST; }
  function result(G) { const b = score(G, 1), w = score(G, 2); return { b, w, cb: chestOf(G, 1), cw: chestOf(G, 2), win: b > w ? 1 : w > b ? 2 : 0 }; }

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
    const o = 3 - c, Q = geoOf(b); let s = 0, empt = 0;
    for (let i = 0; i < 64; i++) {
      const x = b[i]; if (!x) { empt++; continue; } if (x === 3) continue;
      let v = Q.PW[i];
      // an X / C square next to a taken corner is no longer a liability
      if ((i in Q.XSQ && b[Q.XSQ[i]]) || (i in Q.CSQ && b[Q.CSQ[i]])) v = 4;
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
    const Q = geoOf(b); ms.sort((x, y) => Q.PW[y] - Q.PW[x]);
    if (c === me) { let v = -1e9; for (const m of ms) { v = Math.max(v, search(put(b, m, c), 3 - c, me, depth - 1, al, be)); al = Math.max(al, v); if (al >= be) break; } return v; }
    let v = 1e9; for (const m of ms) { v = Math.min(v, search(put(b, m, c), 3 - c, me, depth - 1, al, be)); be = Math.min(be, v); if (al >= be) break; } return v;
  }
  // values of every legal square for colour c (and how much each would help the other side, for denial)
  function values(b, c, depth) {
    const out = {};
    for (const sq of legal(b, c)) out[sq] = depth <= 1 ? evalB(put(b, sq, c), c, W_EVAL) : search(put(b, sq, c), 3 - c, c, depth - 1, -1e9, 1e9);
    return out;
  }


  /* ---------- the stronger reading (v1.3, 2026-12-11) ----------
     ユーザー「待ち寄りの戦術で Lv15 に簡単に勝てる」「叩いたのを見て角やそれに繋がる手を狙い撃ち、嫌なところは伸ばさない」:
     the old evaluation (square weights + mobility, 2–3 plies) lost 80 % of plain reversi games to the one below at the same
     depth and handed corners over. This one adds corner ownership, the X / C squares next to an empty corner, frontier discs,
     stable edge runs and the disc count late; negamax with make / unmake, and an exact finish with few empty squares.        */
  const SQV = [20, -3, 11, 8, 8, 11, -3, 20, -3, -7, -4, 1, 1, -4, -7, -3, 11, -4, 2, 2, 2, 2, -4, 11, 8, 1, 2, -3, -3, 2, 1, 8,
    8, 1, 2, -3, -3, 2, 1, 8, 11, -4, 2, 2, 2, 2, -4, 11, -3, -7, -4, 1, 1, -4, -7, -3, 20, -3, 11, 8, 8, 11, -3, 20];
  const XS2 = [[9, 0], [14, 7], [49, 56], [54, 63]], CS2 = [[1, 0], [8, 0], [6, 7], [15, 7], [48, 56], [57, 56], [55, 63], [62, 63]];
  const EDGES = [[0, 1], [0, 8], [7, -1], [7, 8], [56, 1], [56, -8], [63, -1], [63, -8]];
  const NB = []; for (let i = 0; i < 64; i++) { const l = []; for (const [dr, dc] of DIRS) { const r = (i >> 3) + dr, k = (i & 7) + dc; if (r >= 0 && r < 8 && k >= 0 && k < 8) l.push(r * 8 + k); } NB.push(l); }
  // the 6×6 game (2026-12-16 オプション「盤の大きさ」) is the 8×8 board with its outer ring shut (3): the same squares, so the
  // tables for the evaluation are laid out again on the inner 6×6 — its corners, X / C squares and edges
  const G8 = { n: 8, SQV, PW, CORNER, XSQ, CSQ, XS2, CS2, EDGES };
  const G6 = (() => {
    const at = (r, k) => (r + 1) * 8 + k + 1, SQ6 = [20, -3, 11, 11, -3, 20, -3, -7, -4, -4, -7, -3, 11, -4, 2, 2, -4, 11, 11, -4, 2, 2, -4, 11, -3, -7, -4, -4, -7, -3, 20, -3, 11, 11, -3, 20];
    const PW6 = [120, -25, 20, 20, -25, 120, -25, -45, -4, -4, -45, -25, 20, -4, 3, 3, -4, 20, 20, -4, 3, 3, -4, 20, -25, -45, -4, -4, -45, -25, 120, -25, 20, 20, -25, 120];
    const sqv = new Array(64).fill(0), pw = new Array(64).fill(0);
    for (let r = 0; r < 6; r++) for (let k = 0; k < 6; k++) { sqv[at(r, k)] = SQ6[r * 6 + k]; pw[at(r, k)] = PW6[r * 6 + k]; }
    const C = [at(0, 0), at(0, 5), at(5, 0), at(5, 5)], xs = {}, cs = {}, X2 = [], C2 = [], ED = [];
    for (const [cr, ck, dr, dk] of [[0, 0, 1, 1], [0, 5, 1, -1], [5, 0, -1, 1], [5, 5, -1, -1]]) {
      const c = at(cr, ck), x = at(cr + dr, ck + dk), c1 = at(cr, ck + dk), c2 = at(cr + dr, ck);
      xs[x] = c; cs[c1] = c; cs[c2] = c; X2.push([x, c]); C2.push([c1, c], [c2, c]); ED.push([c, dk], [c, dr * 8]);
    }
    return { n: 6, SQV: sqv, PW: pw, CORNER: C, XSQ: xs, CSQ: cs, XS2: X2, CS2: C2, EDGES: ED };
  })();
  const geoOf = b => b[0] === 3 ? G6 : G8;   // (a scarecrow is never on a corner: a 3 there is the 6×6 ring)
  function stableRuns(b, c, Q) { let n = 0; for (const [s, d] of Q.EDGES) { if (b[s] !== c) continue; let p = s; for (let i = 0; i < Q.n - 1 && b[p] === c; i++) { n++; p += d; } } return n; }
  // 宝島: the chest squares of the game being read (set by the AI's tick): each counts CHEST more discs, and the square is worth
  // holding (a bonus on its square value)
  let BON = null, BONW = 3;
  function evalK(b, c) {
    const o = 3 - c, Q = geoOf(b), SQ = Q.SQV; let my = 0, op = 0, d = 0, mf = 0, of = 0, empt = 0;
    if (BON) for (const s of BON) { if (b[s] === c) { my += BONW; d += 6; } else if (b[s] === o) { op += BONW; d -= 6; } }
    for (let i = 0; i < 64; i++) {
      const x = b[i]; if (!x) { empt++; continue; } if (x === 3) continue;
      if (x === c) { my++; d += SQ[i]; } else { op++; d -= SQ[i]; }
      for (const q of NB[i]) if (!b[q]) { if (x === c) mf++; else of++; break; }
    }
    if (!my) return -1e5; if (!op) return 1e5;
    let m1 = 0, m2 = 0; for (let i = 0; i < 64; i++) if (!b[i]) { if (canPlay(b, i, c)) m1++; if (canPlay(b, i, o)) m2++; }
    if (!m1 && !m2) return (my > op ? 1e4 : my < op ? -1e4 : 0) + (my - op) * 50;
    const late = empt < 16 ? (16 - empt) / 16 : 0;
    const p = my > op ? 100 * my / (my + op) : my < op ? -100 * op / (my + op) : 0;
    const f = mf > of ? -100 * mf / (mf + of) : mf < of ? 100 * of / (mf + of) : 0;
    let cm = 0; for (const s of Q.CORNER) { if (b[s] === c) cm++; else if (b[s] === o) cm--; }
    let l = 0; for (const [x, k] of Q.XS2) if (!b[k]) { if (b[x] === c) l -= 2; else if (b[x] === o) l += 2; }
    for (const [x, k] of Q.CS2) if (!b[k]) { if (b[x] === c) l--; else if (b[x] === o) l++; }
    const m = m1 > m2 ? 100 * m1 / (m1 + m2) : m1 < m2 ? -100 * m2 / (m1 + m2) : 0;
    // a corner the other side may take: without turns it gets it as soon as the mole shows (the moles' twist), so it weighs
    // most of a corner already
    let ca = 0; for (const k of Q.CORNER) if (!b[k]) { if (canPlay(b, k, o)) ca--; if (canPlay(b, k, c)) ca++; }
    return 9000 * ca + 10 * p * (.2 + late * 2) + 20043 * cm + 4775 * l + 79 * m + 74 * f + 10 * d + 30 * (stableRuns(b, c, Q) - stableRuns(b, o, Q));
  }
  const FL = []; for (let i = 0; i < 80; i++) FL.push([]);
  function doMove(b, sq, c, out) { out.length = 0; const o = 3 - c, r0 = sq >> 3, c0 = sq & 7;
    for (let d = 0; d < 8; d++) { const dr = DIRS[d][0], dc = DIRS[d][1]; let r = r0 + dr, k = c0 + dc, n = 0;
      while (r >= 0 && r < 8 && k >= 0 && k < 8 && b[r * 8 + k] === o) { r += dr; k += dc; n++; }
      if (n && r >= 0 && r < 8 && k >= 0 && k < 8 && b[r * 8 + k] === c) { let rr = r0 + dr, kk = c0 + dc; for (let i = 0; i < n; i++) { out.push(rr * 8 + kk); rr += dr; kk += dc; } } }
    b[sq] = c; for (const x of out) b[x] = c; return out; }
  function undoMove(b, sq, c, fl) { b[sq] = 0; for (const x of fl) b[x] = 3 - c; }
  const final = (b, c) => { let my = 0, op = 0; for (let i = 0; i < 64; i++) { if (b[i] === c) my++; else if (b[i] === 3 - c) op++; } if (BON) for (const s of BON) { if (b[s] === c) my += BONW; else if (b[s] === 3 - c) op += BONW; } return (my > op ? 1e4 : my < op ? -1e4 : 0) + (my - op) * 50; };
  let NODES = 0;
  // negamax from c's side; ply = the stack slot for the flips
  function nega(b, c, depth, al, be, passed, ply) {
    NODES++;
    if (depth <= 0) return evalK(b, c);
    const ms = []; for (let s = 0; s < 64; s++) if (!b[s] && canPlay(b, s, c)) ms.push(s);
    if (!ms.length) { if (passed) return final(b, c); return -nega(b, 3 - c, depth, -be, -al, true, ply + 1); }
    const SQ = geoOf(b).SQV; ms.sort((x, y) => SQ[y] - SQ[x]);
    let best = -1e9; const fl = FL[ply];
    for (const m of ms) {
      doMove(b, m, c, fl); const keep = fl.slice();
      const v = -nega(b, 3 - c, depth - 1, -be, -al, false, ply + 1);
      undoMove(b, m, c, keep);
      if (v > best) best = v; if (best > al) al = best; if (al >= be) break;
    }
    return best;
  }
  const empties = b => { let n = 0; for (let i = 0; i < 64; i++) if (!b[i]) n++; return n; };
  // c's value of each of sqs (all legal squares when omitted): depth plies including the move; exact at ≤ exact empties
  function valuesK(b0, c, depth, sqs, exact) {
    const b = Int8Array.from(b0), d = empties(b) <= (exact || 0) ? 64 : depth, out = {}, fl = [];
    for (const m of (sqs || legal(b, c))) { doMove(b, m, c, fl); const keep = fl.slice(); out[m] = -nega(b, 3 - c, d - 1, -1e9, 1e9, false, 1); undoMove(b, m, c, keep); }
    return out;
  }
  // the moles' twist: after my put, the other side (if its whack is not spent) answers from a fresh hand — the halves still
  // up for it plus WMIN squares at random. c's value of the put = a blend of the other side's best answer and its expected
  // answer from such a hand. Returns { sq: value }.
  function handValues(G, c, sqs, depth, exact, trust) {
    const b = Int8Array.from(G.board), o = 3 - c, out = {}, fl = [], fl2 = [];
    const d = empties(b) <= (exact || 0) - 2 ? 64 : depth, oppFree = G.R.WAVE && G.used[o] !== G.wave;
    for (const m of sqs) {
      doMove(b, m, c, fl); const k1 = fl.slice();
      const rep = []; for (let s = 0; s < 64; s++) if (!b[s] && canPlay(b, s, o)) rep.push(s);
      let v;
      if (!rep.length) v = d <= 1 ? evalK(b, c) : nega(b, c, d - 1, -1e9, 1e9, true, 1);
      else {
        const w = rep.map(y => { doMove(b, y, o, fl2); const k2 = fl2.slice(); const x = d <= 1 ? evalK(b, c) : d === 2 ? evalK(b, c) : nega(b, c, d - 2, -1e9, 1e9, false, 2); undoMove(b, y, o, k2); return { y, x }; });
        const worst = Math.min(...w.map(z => z.x));
        if (!oppFree || trust >= 1) v = worst;
        else {
          // the halves (moles up for both of us that stay up for it) are always in its hand; the rest is WMIN at random
          const half = new Set(G.moles.filter(x => !x.gone && x.k === 3 && x.sq !== m).map(x => x.sq)); for (const k of geoOf(b).CORNER) half.add(k);   // (a corner it can take stays open until it shows up in a hand: count it as in the hand)
          let hmin = 1e18; const rest = [];
          for (const z of w) if (half.has(z.y)) hmin = Math.min(hmin, z.x); else rest.push(z.x);
          rest.sort((a, b) => a - b);
          const n = rest.length, k = Math.min(G.R.WMIN, n); let e;
          if (!n) e = hmin;
          else if (k >= n) e = Math.min(hmin, rest[0]);
          else { // the expected minimum of k = 2 (or 1) drawn without replacement
            e = 0; const tot = k === 1 ? n : n * (n - 1) / 2;
            for (let i = 0; i < n; i++) { const p = k === 1 ? 1 / n : (n - 1 - i) / tot; e += p * Math.min(hmin, rest[i]); }
          }
          v = trust * worst + (1 - trust) * e;
        }
      }
      undoMove(b, m, c, k1); out[m] = v;
    }
    return out;
  }
  // c whacks the other side's mole at x (a pass for c this wave): the other side then has only its other moles up (no fresh
  // hand comes after a whack), or a random square at the end of the wave. c's value of that.
  function denyValue(G, c, x, depth, exact) {
    const b = Int8Array.from(G.board), o = 3 - c, fl = [];
    const d = empties(b) <= (exact || 0) ? 64 : depth;
    let hand = G.moles.filter(m => !m.gone && m.sq !== x && (m.k & o) && G.t < m.t0 + G.R.LIFE - .35).map(m => m.sq);
    let avg = false;
    if (!hand.length) { hand = legal(b, o).filter(s => s !== x); avg = true; if (!hand.length) hand = legal(b, o); }
    if (!hand.length) return nega(b, c, Math.max(1, d - 1), -1e9, 1e9, true, 1);
    const xs = hand.map(y => { doMove(b, y, o, fl); const k = fl.slice(); const v = d <= 2 ? evalK(b, c) : nega(b, c, d - 2, -1e9, 1e9, false, 1); undoMove(b, y, o, k); return v; });
    return avg ? xs.reduce((a, v) => a + v, 0) / xs.length : Math.min(...xs);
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
      look: .3 + s * 3.7 + 2 * Math.max(0, (s - .75) / .25),   // (fractional: 2.4 = depth 2 on 60 % of the positions, depth 3 on the rest)
      noise: 1.2 * Math.pow(1 - s, 1.5), skip: lerp(0, 1, (s - .05) / .7), err: lerp(.2, 0, s / .8), deny: lerp(0, 1, (s - .4) / .4),
      // v1.3: the hand reading (handValues / denyValue) from s .6, deeper and an exact finish at the top
      hand: lerp(0, 1, (s - .5) / .2),   // (the share of positions read with the hand: phased in, a step at one s split the ladder)
      fastK: lerp(1, .5, (s - .3) / .7), gold: lerp(.35, 1, s / .7), trust: .5, passM: 6000, exact: s >= .75 ? Math.round(lerp(6, 10, (s - .75) / .25)) : 0,
    };
  }
  // level → s (fitted: tools/ladder.js)
  const LVS = [0, 0, .3, .37, .41, .44, .47, .505, .539, .565, .594, .626, .661, .706, .752, .798, .848, .893, .934, .968, 1];  // 2026-12-16 ユーザー「Lv10から急に強くなる印象」：隣のレベルへの勝率が Lv8〜11 で 65〜68% あったので、Lv9〜12 の刻みを細かく（約58〜62%）、Lv13 以上で詰め直した（Lv20 は同じ）。前の表は [0, 0, .3, .37, .41, .44, .47, .505, .539, .577, .62, .667, .714, .758, .797, .838, .891, .926, .954, .978, 1]
  // 2026-12-12 ユーザー「調整でだいぶ強くなったので、今のLv5をLv8にするくらいの感じで」：v1.3 の表の Lv5（s .539）を Lv8 に。Lv1〜8 は s 0〜.539 に広げ、Lv8〜20 は旧 Lv5〜20 を詰めた（Lv20 は同じ）。s 0〜.3 はほぼでたらめ打ちで差が出ない（見送っても自動で置かれるため、それより弱くはできない）
  function lvS(level) { const L = Math.max(1, Math.min(20, +level || 1)), i = Math.min(19, Math.floor(L)), f = L - i; return lerp(LVS[i], LVS[Math.min(20, i + 1)], f); }
  const LV = [null]; for (let n = 1; n <= 20; n++) LV.push(prof(lvS(n)));
  function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  // ai(level, colour, seed) → { tick(G) → sq to whack now, or -1 }. Call tick every frame; it plans a mole and whacks it after
  // its reaction time (the plan is dropped when the board changes or the mole goes).
  function ai(level, c, seed, over) {
    const P = Object.assign({}, over && over.s != null ? prof(over.s) : prof(lvS(level)), over || {});
    const r = rng(seed || 7), o = 3 - c;
    let plan = null, noticed = {}, goldK = {}, cacheK = '', vals = null, best = 0, worst = 0, oppV = null, waitFrom = 0, lk = 0, dv = {}, nz = {}, hd = false;
    // key of what the values depend on: the board, and (the hand reading) the wave and whether the other side has moved in it
    const keyOf = G => G.n + '/' + (P.hand > 0 ? G.wave + '/' + (G.used[o] === G.wave ? 1 : 0) : '');
    function look(G) {
      const key = keyOf(G);
      if (cacheK === key && vals) return;
      const sameBoard = cacheK.split('/')[0] === String(G.n);
      cacheK = key; dv = {};
      if (!sameBoard) { waitFrom = G.t; nz = {}; lk = Math.floor(P.look) + (r() < P.look - Math.floor(P.look) ? 1 : 0); hd = P.hand > 0 && r() < P.hand && lk >= 2; }
      const b = G.board;
      if (hd) { vals = {}; best = worst = 0; }   // (filled per mole as they show: handValues is the dear part)
      else {
        if (lk >= 2) vals = valuesK(b, c, lk - 1, null, P.exact);
        else { vals = {}; for (const sq of legal(b, c)) vals[sq] = lk === 1 ? flips(b, sq, c).length : r(); }
        let vs = Object.values(vals); best = vs.length ? Math.max(...vs) : 0; worst = vs.length ? Math.min(...vs) : 0;
        if (P.noise && vs.length > 1) { const sp = Math.max(1, best - worst) * P.noise; for (const k in vals) vals[k] += gauss(r) * sp; vs = Object.values(vals); best = Math.max(...vs); worst = Math.min(...vs); }
      }
      oppV = P.deny && !hd ? (() => { const q = {}, CN = geoOf(b).CORNER; for (const sq of legal(b, o)) if (CN.includes(sq)) q[sq] = 1; return q; })() : null;
    }
    // the hand reading: the values of the moles up now (own: put there; the other side's: whack it away, a pass for me)
    function handFill(G, ms) {
      const need = ms.filter(m => (m.k & c) && vals[m.sq] == null).map(m => m.sq);
      if (need.length) {
        const hv = handValues(G, c, need, lk - 1, P.exact, P.trust);
        for (const sq in hv) { if (nz[sq] == null) nz[sq] = gauss(r); vals[sq] = hv[sq] + nz[sq] * P.noise * 2500; }
      }
    }
    return {
      P,
      tick(G) {
        if (G.over) return -1;
        BON = G.chest && G.chest.length ? G.chest : null; BONW = G.R.CHEST;
        if (plan) {
          const m = moleAt(G, plan.sq);
          if (!m || m.id !== plan.id || G.n !== plan.n || (hd && plan.u !== (G.used[o] === G.wave))) plan = null;
          else if (G.t >= plan.at) { plan = null; if (ready(G, c)) return m.sq; return -1; }
          else return -1;
        }
        if (!ready(G, c)) return -1;
        if (G.R.WAVE && P.late && G.used[o] !== G.wave && G.t - (G.nextSpawn - G.R.WAVE) < P.late) return -1;   // (tools: waits to see the other side's move)
        if (P.idle) return -1;   // (tools: never whacks)
        look(G);
        // the moles it has noticed
        const up = [];
        for (const m of G.moles) {
          if (m.gone || !hittable(G, m) || m.t0 + G.R.LIFE < G.t + P.react * .8) continue;
          if (P.attn < 1) { if (noticed[m.id] == null) noticed[m.id] = r() < P.attn; if (!noticed[m.id]) continue; }   // (a mole it never noticed)
          up.push(m);
        }
        if (hd) handFill(G, up);
        let pick = null, pv = -1e18;
        const span = Math.max(1e-6, best - worst), waited = G.t - waitFrom;
        const floor = best - span * (1 - P.skip) - span * Math.min(1, waited / 2.2) * P.skip;
        for (const m of up) {
          if (m.k & c) {
            const v = vals[m.sq]; if (v == null) continue;
            if (P.skip && !G.R.WAVE && v < floor) continue;
            if (G.R.WAVE && P.hold != null && v < best - P.hold) continue;   // (tools: a player who holds out for a better square — rule-hole tests)
            if (m.gold && G.R.WAVE && (goldK[m.id] != null ? goldK[m.id] : (goldK[m.id] = r() < P.gold))) { if (1e16 > pv) { pv = 1e16; pick = m; } continue; }   // (the gold mole: one more move — it races for it)
            if (v > pv) { pv = v; pick = m; }
          } else if (oppV && oppV[m.sq] && G.used[o] !== G.wave && r() < P.deny) { if (1e17 > pv) { pv = 1e17; pick = m; } }   // (the weaker levels: a corner of the other side's — not once it has moved: then it is a wasted whack)
          else if (P.err && r() < P.err * .25) { pick = m; pv = 1e18; }   // (a slip: whacks the wrong colour)
        }
        // the hand reading: whacking one of the other side's moles away (a pass for me) beats my best put — e.g. every mole of
        // mine hands it a corner, or its hand holds a corner I cannot take away otherwise
        if (hd && G.R.WAVE && G.used[o] !== G.wave && pv < 1e17) {
          for (const m of up) {
            if ((m.k & c) || !geoOf(G.board).CORNER.includes(m.sq) || m.t0 + G.R.LIFE < G.t + P.react + .1) continue;   // (corners only: a pass reads too well at a fixed depth — fewer discs, more room — and was taken every other wave)
            if (dv[m.sq] == null) dv[m.sq] = denyValue(G, c, m.sq, lk - 1, P.exact);
            if (dv[m.sq] > pv + P.passM) { pv = dv[m.sq]; pick = m; }
          }
        }
        if (P.passby != null && G.R.WAVE && (!pick || pv < best - P.passby) && pv < 1e17) {   // (tools: passes by whacking one of the other side's moles)
          const q = G.moles.find(m => !m.gone && hittable(G, m) && !(m.k & c) && m.t0 + G.R.LIFE > G.t + P.react);
          if (q) { pick = q; pv = 1e17; } else if (pick && pv < best - P.passby) pick = null;
        }
        if (!pick) return -1;
        // a mole worth a race (a corner, or a half one: the other side may take it first) is struck at once — a player who
        // watches for the corners hits them as soon as they show (v1.3: the waiting player won every corner race)
        const hot = pick.gold || geoOf(G.board).CORNER.includes(pick.sq) || pick.k === 3;
        const rt = Math.max(.18, (hot ? P.fastK : 1) * P.react + gauss(r) * P.jit * (hot ? .5 : 1));
        // a mole that will be gone before its hammer lands is not worth the swing
        if (pick.t0 + G.R.LIFE < G.t + rt) return -1;
        plan = { sq: pick.sq, id: pick.id, at: G.t + rt, n: G.n, u: G.used[o] === G.wave };
        return -1;
      },
      reset() { plan = null; cacheK = ''; },
    };
  }

  // a whole game between two AIs (the balance tools): returns { win, b, w, t, hits }
  function selfplay(lvB, lvW, seed, o) {
    o = o || {};
    const G = create({ seed, rule: o.rule, size: o.size, crows: o.crows, snow: o.snow, chests: o.chests });
    const A = [null, ai(lvB, 1, seed * 7 + 1, o.overB), ai(lvW, 2, seed * 13 + 5, o.overW)], dt = 1 / 30;
    while (!G.over && G.t < 400) {
      step(G, dt);
      const order = G.rnd() < .5 ? [1, 2] : [2, 1];
      for (const c of order) { const sq = A[c].tick(G); if (sq >= 0) hit(G, c, sq); }
    }
    return Object.assign(result(G), { t: G.t, hits: G.hits.slice(1) });
  }

  // a full copy of a game, clock and dice included (the online play's rollback: board/molereversi/sync.js)
  function clone(G) { const r = G.rnd; G.rnd = null; let C; try { C = structuredClone(G); } finally { G.rnd = r; } C.rnd = rng(1); C.rnd.set(r.state()); return C; }
  // the save (途中セーブ): the board, the hits, the clock, the spawner's state
  function snap(G) { return { board: Array.from(G.board), hits: G.hits.slice(1), t: G.t, lockAcc: G.lockAcc, last: G.last, rs: G.rnd.state(), wave: G.wave, rule: { WAVE: G.R.WAVE, LIFE: G.R.LIFE, GOLD: G.R.GOLD, BIG: G.R.BIG }, melt: G.melt || null, chest: G.chest || null }; }
  function restore(o, rule) { const G = create({ board: o.board, hits: o.hits, t: o.t, seed: 1, rule: Object.assign({}, o.rule || {}, rule || {}), melt: o.melt, chest: o.chest }); if (o.rs) G.rnd.set(o.rs); G.lockAcc = +o.lockAcc || 0; G.last = o.last == null ? -1 : +o.last; G.wave = +o.wave || 0; G.nextSpawn = G.t + .8; return G; }

  // the speeds (2026-12-16 オプション「速さ」): the waves' interval and how long the moles stay up
  const SPEEDS = { slow: { WAVE: 3.4, LIFE: 2.4 }, normal: {}, fast: { WAVE: 2.0, LIFE: 1.4 } };
  const API = { SPEEDS, geoOf, crows, score, chestOf, RULE, LV, LVS, prof, lvS, lockOf, lockFrac, waveFrac, startWave, create, step, hit, result, legal, flips, canPlay, kindAt, count, startBoard, lead, locked, lockLeft, ready, noMove, moleAt, hittable, refresh, evalB, values, evalK, valuesK, handValues, denyValue, nodes: () => NODES, ai, selfplay, snap, restore, clone, rng, PW };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.MoleEngine = API;
})(typeof self !== 'undefined' ? self : this);
