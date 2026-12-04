/* =====================================================================
   チャトラジ（Chaturaji, 4人制チャトランガ）engine.
   Works as a plain <script> (window.ChaturajiEngine), as a Node module and inside a Worker (chaturaji/worker.js).
   Sources and the readings chosen (claude/chaturaji-spec.md): al-Bīrūnī, Kitāb fī taḥqīq mā li-l-Hind (c. 1030) as read by
   H. J. R. Murray, A History of Chess (1913); en.wikipedia「Chaturaji」; H. Bodlaender, chessvariants.com「Chaturanga for
   four players」(the starting squares, partnerships, the king exchange, the throne, Murray's promotion table).

   BOARD: 8×8, square i = r * 8 + c (c 0..7 = files a..h, r 0..7 = ranks 1..8; rank 1 at the bottom).
   SEATS (clockwise round the table, the order of play): 0 South (a1–d1, pawns a2–d2, moving up) · 1 West (a5–a8, pawns
     b5–b8, moving right) · 2 North (e8–h8, pawns e7–h7, moving down) · 3 East (h1–h4, pawns g1–g4, moving left).
     Each army is the previous one turned a quarter (c, r) → (r, 7 − c). Colours (the reference picture): 0 black ·
     1 green · 2 yellow · 3 red. Partners sit opposite: 0 + 2 against 1 + 3.
   PIECES: 1 king (raja, moves like the chess king) · 2 elephant (gaja, like the rook) · 3 horse (aśva, like the knight) ·
     4 boat (nauka, two squares diagonally, jumping the square between — the shatranj alfil) · 5 pawn (one square
     forward, takes one square diagonally forward, no double step). House option em 'swap': the boat moves like the rook
     and the elephant jumps like the alfil (the boat is called "rukh" in some sources). Piece code v = seat * 8 + type.
     No check: a king is taken like any other piece.
   DICE (rule.dice): 'stick' — two four-sided long dice (pāśaka) marked 2 3 4 5: 2 boat · 3 horse · 4 elephant · 5 king
     or pawn (Murray); 'cube' — two six-sided dice: 1 / 5 king or pawn · 2 boat · 3 horse · 4 / 6 elephant (al-Bīrūnī as
     Wikipedia and Bodlaender read him); 'none' — no dice, one move of any piece a turn (the diceless game still played in
     India at the end of the 19th century). With dice each die gives one move of a piece of its kind (the same piece may
     move twice); a die may be left unused; a die that cannot be used is lost.
   SPECIAL RULES: · Vrihannauka (the boat triumph): a boat move that completes a 2×2 square of four boats takes the other
     boats in it (o.boat). · Simhasana (the throne): a king that steps on the starting square of an enemy king scores a
     throne (once per throne); one that steps on its partner's throne while the partner's king is lost takes command of
     the partner's army (o.throne). · The king exchange (o.swap, the partnership game): when each side holds a king of
     the other, the two kings are exchanged and go back to their thrones (or the nearest empty square); a king taken a
     second time is gone for good. · Promotion (o.promo) on the far edge, to the piece whose starting square is on that
     line (a/h boat, b/g horse, c/f elephant, d/e king): 'captured' — only to a kind the army has lost (Wikipedia);
     'murray' — Murray's table: no promotion with three or four pawns, horse or elephant only with one or two, any piece
     when the army is down to king, boat and one pawn (śatpada); 'free' — elephant, horse or boat by choice. A pawn
     that may not promote waits on the edge (and promotes as soon as it may).
   A player whose king is lost (and not commanded through the throne) sits out; the army stays on the board.
   WINNING: team (the partnership game) — both enemy kings lost; ffa (four alone, points) — the last king standing, with
     the points (pawn 1, boat 2, horse 3, elephant 4, king 5) for the order of the others; the turn limit (o.cap rounds)
     ends the game on points.
   STATE s: { b Int8Array(64), rule, o, turn, ph 'roll'|'move', dice [a,b]|null, used [0,0], ctrl [4] (who commands the
     army: −1 out), kc [4] (times the king was taken), held [{k, by}], thr [4] bitmask of enemy thrones stepped on, pts [4],
     nt turns played, done }.
   AI (think): the plans of a turn (0–2 moves) scored by an evaluation (material, the dice-weighted threats of the seats
     that play next, the pawns, the boats, the kings), the best few looked at again with an expectimax over the next
     enemy's throws (its plan picked greedily; diceless: the next seats' greedy replies). Levels 1..LV_MAX (LEVELS).
   ===================================================================== */
(function (root) {
  'use strict';
  const K = 1, EL = 2, HO = 3, BO = 4, PA = 5;
  const VAL = [0, 5, 4, 3, 2, 1];   // the points of a capture (Wikipedia / al-Bīrūnī's stakes)
  const NAME = ['', 'K', 'E', 'H', 'B', 'P'];
  const rc = i => [i & 7, i >> 3];
  const sq = (c, r) => r * 8 + c;
  const on = (c, r) => c >= 0 && c < 8 && r >= 0 && r < 8;
  const rot1 = (c, r) => [r, 7 - c];
  const rotK = (c, r, k) => { for (let i = 0; i < k; i++) [c, r] = rot1(c, r); return [c, r]; };
  const team = x => x & 1;          // 0: seats 0 + 2, 1: seats 1 + 3
  const partner = x => (x + 2) & 3;
  const seatOf = v => v ? (v >> 3) : -1;
  const typeOf = v => v & 7;
  const PC = (seat, t) => seat * 8 + t;

  // the starting squares (seat 0, then turned): K d1, E c1, H b1, B a1, pawns a2–d2
  const START0 = [[3, 0, K], [2, 0, EL], [1, 0, HO], [0, 0, BO], [0, 1, PA], [1, 1, PA], [2, 1, PA], [3, 1, PA]];
  const START = [0, 1, 2, 3].map(k => START0.map(([c, r, t]) => { const [cc, rr] = rotK(c, r, k); return [sq(cc, rr), t]; }));
  const THRONE = [0, 1, 2, 3].map(k => START[k][0][0]);   // the king's starting square
  const FWD = [0, 1, 2, 3].map(k => { const [a, b] = rotK(0, 1, k), [o0, o1] = rotK(0, 0, k); return [a - o0, b - o1]; });
  // the far edge of each seat and the position along it (0..7, for the promotion table)
  const edgeOf = (k, i) => { const [c, r] = rc(i); return k === 0 ? (r === 7 ? c : -1) : k === 1 ? (c === 7 ? 7 - r : -1) : k === 2 ? (r === 0 ? 7 - c : -1) : (c === 0 ? r : -1); };
  const PROMO = [BO, HO, EL, K, K, EL, HO, BO];

  const DIR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const ORTH = DIR8.slice(0, 4), KN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], ALF = [[2, 2], [2, -2], [-2, 2], [-2, -2]];
  // the steps of the leapers from every square
  const LEAP = { K: [], H: [], A: [] };
  for (let i = 0; i < 64; i++) { const [c, r] = rc(i); for (const [key, ds] of [['K', DIR8], ['H', KN], ['A', ALF]]) LEAP[key].push(ds.map(([dc, dr]) => on(c + dc, r + dr) ? sq(c + dc, r + dr) : -1).filter(x => x >= 0)); }
  const RAYS = []; for (let i = 0; i < 64; i++) { const [c, r] = rc(i); RAYS.push(ORTH.map(([dc, dr]) => { const a = []; let x = c + dc, y = r + dr; while (on(x, y)) { a.push(sq(x, y)); x += dc; y += dr; } return a; })); }

  /* ---------- rules ---------- */
  const RULES = {
    biruni: { id: 'biruni', team: 1, o: { dice: 'stick', promo: 'captured', swap: 1, throne: 1, boat: 1, em: 'std', cap: 150 } },
    cube: { id: 'cube', team: 1, o: { dice: 'cube', promo: 'murray', swap: 1, throne: 1, boat: 1, em: 'std', cap: 150 } },
    nodice: { id: 'nodice', team: 1, o: { dice: 'none', promo: 'free', swap: 0, throne: 1, boat: 1, em: 'std', cap: 150 } },
    ffa: { id: 'ffa', team: 0, o: { dice: 'stick', promo: 'captured', swap: 0, throne: 1, boat: 1, em: 'std', cap: 150 } },
  };
  const RULE_ORDER = ['biruni', 'cube', 'nodice', 'ffa'];
  const HOUSE = { promo: ['captured', 'murray', 'free'], em: ['std', 'swap'], cap: [100, 150, 200] };
  // die value → the kinds it moves
  const DIE = { stick: { 2: [BO], 3: [HO], 4: [EL], 5: [K, PA] }, cube: { 1: [K, PA], 2: [BO], 3: [HO], 4: [EL], 5: [K, PA], 6: [EL] } };
  const FACES = { stick: [2, 3, 4, 5], cube: [1, 2, 3, 4, 5, 6] };
  // every unordered throw of two dice with its probability (for the AI)
  const COMBOS = {};
  for (const d of ['stick', 'cube']) { const F = FACES[d], m = new Map(); for (const a of F) for (const b of F) { const k = Math.min(a, b) * 10 + Math.max(a, b); m.set(k, (m.get(k) || 0) + 1 / (F.length * F.length)); } COMBOS[d] = [...m].map(([k, p]) => ({ d: [Math.floor(k / 10), k % 10], p })); }
  // P(a throw lets a kind move) — for the threats in the evaluation
  const PKIND = {};
  for (const d of ['stick', 'cube']) { PKIND[d] = [0, 0, 0, 0, 0, 0]; for (const { d: [a, b], p } of COMBOS[d]) for (let t = 1; t <= 5; t++) if (DIE[d][a].includes(t) || DIE[d][b].includes(t)) PKIND[d][t] += p; }
  PKIND.none = [0, 1, 1, 1, 1, 1];

  function opts(rule) { return Object.assign({}, (RULES[rule] || RULES.biruni).o); }
  function newGame(rule, house, seed) {
    rule = RULES[rule] ? rule : 'biruni';
    const o = opts(rule); if (house) for (const k of Object.keys(house)) if (house[k] !== undefined && house[k] !== null) o[k] = house[k];
    const b = new Int8Array(64);
    for (let k = 0; k < 4; k++) for (const [i, t] of START[k]) b[i] = PC(k, t);
    const s = { b, rule, team: RULES[rule].team, o, turn: 0, ph: o.dice === 'none' ? 'move' : 'roll', dice: null, used: [0, 0], ctrl: [0, 1, 2, 3], kc: [0, 0, 0, 0], held: [], thr: [0, 0, 0, 0], pts: [0, 0, 0, 0], nt: 0, done: null, seed: (seed >>> 0) || ((Math.random() * 2 ** 31) >>> 0) || 1, last: null };
    return s;
  }
  function clone(s) { return { b: Int8Array.from(s.b), rule: s.rule, team: s.team, o: s.o, turn: s.turn, ph: s.ph, dice: s.dice ? s.dice.slice() : null, used: s.used.slice(), ctrl: s.ctrl.slice(), kc: s.kc.slice(), held: s.held.map(h => ({ k: h.k, by: h.by })), thr: s.thr.slice(), pts: s.pts.slice(), nt: s.nt, done: s.done, seed: s.seed, last: s.last }; }
  function toJSON(s) { return { b: Array.from(s.b), rule: s.rule, o: s.o, turn: s.turn, ph: s.ph, dice: s.dice, used: s.used, ctrl: s.ctrl, kc: s.kc, held: s.held, thr: s.thr, pts: s.pts, nt: s.nt, done: s.done, seed: s.seed, last: s.last }; }
  function fromJSON(j) { const s = clone(Object.assign({}, j, { b: Int8Array.from(j.b), team: (RULES[j.rule] || RULES.biruni).team, o: Object.assign(opts(j.rule), j.o || {}), used: j.used || [0, 0], ctrl: j.ctrl || [0, 1, 2, 3], kc: j.kc || [0, 0, 0, 0], held: j.held || [], thr: j.thr || [0, 0, 0, 0], pts: j.pts || [0, 0, 0, 0] })); s.done = j.done || null; return s; }

  const kingSq = (s, k) => { for (let i = 0; i < 64; i++) if (s.b[i] === PC(k, K)) return i; return -1; };
  const kingOn = (s, k) => kingSq(s, k) >= 0;
  const friend = (s, a, b) => a === b || (s.team && team(a) === team(b));
  const count = (s, k, t) => { let n = 0; for (let i = 0; i < 64; i++) if (s.b[i] === PC(k, t)) n++; return n; };
  // the seat whose turn it is moves the army of s.turn; mover(s) = who commands it
  const mover = s => s.ctrl[s.turn];
  // the kinds a die moves (diceless: all)
  const kindsOf = (o, v) => o.dice === 'none' ? [K, EL, HO, BO, PA] : (DIE[o.dice][v] || []);

  /* ---------- moves ---------- */
  // attacks / moves of the piece on i (no regard to the dice): pushes target squares
  function targets(s, i, out, capOnly) {
    const v = s.b[i], k = seatOf(v), t = typeOf(v), b = s.b;
    const em = s.o.em === 'swap';
    const rookLike = t === EL && !em || t === BO && em, alfLike = t === BO && !em || t === EL && em;
    const ok = j => { const w = b[j]; if (!w) { if (!capOnly) out.push(j); return; } if (!friend(s, seatOf(w), k)) out.push(j); };
    if (t === K) LEAP.K[i].forEach(ok);
    else if (t === HO) LEAP.H[i].forEach(ok);
    else if (alfLike) LEAP.A[i].forEach(ok);
    else if (rookLike) { for (const ray of RAYS[i]) for (const j of ray) { const w = b[j]; if (!w) { if (!capOnly) out.push(j); continue; } if (!friend(s, seatOf(w), k)) out.push(j); break; } }
    else if (t === PA) {
      const [c, r] = rc(i), [dc, dr] = FWD[k];
      if (!capOnly && on(c + dc, r + dr) && !b[sq(c + dc, r + dr)] && edgeOf(k, i) < 0) out.push(sq(c + dc, r + dr));
      const side = dc ? [[dc, 1], [dc, -1]] : [[1, dr], [-1, dr]];
      for (const [x, y] of side) if (on(c + x, r + y)) { const j = sq(c + x, r + y), w = b[j]; if (w && !friend(s, seatOf(w), k)) out.push(j); }
    }
    return out;
  }
  // the squares a piece attacks (for the evaluation): pawns only their two diagonals
  function attacks(s, i, out) {
    const v = s.b[i], k = seatOf(v), t = typeOf(v);
    if (t !== PA) return targets(s, i, out, true);
    const [c, r] = rc(i), [dc, dr] = FWD[k], side = dc ? [[dc, 1], [dc, -1]] : [[1, dr], [-1, dr]];
    for (const [x, y] of side) if (on(c + x, r + y)) { const j = sq(c + x, r + y), w = s.b[j]; if (w && !friend(s, seatOf(w), k)) out.push(j); }
    return out;
  }
  // the promotion kinds a pawn of army k arriving on j may take now ([] = it waits)
  function promoKinds(s, k, j, pawnFrom) {
    const e = edgeOf(k, j); if (e < 0) return null;
    const o = s.o, want = PROMO[e];
    if (o.promo === 'free') return [EL, HO, BO];
    const has = t => { let n = 0; for (let i = 0; i < 64; i++) if (s.b[i] === PC(k, t) && i !== pawnFrom) n++; return n; };
    const kingLost = !kingOn(s, k);
    if (o.promo === 'captured') { if (want === K) return kingLost ? [K] : []; return has(want) === 0 ? [want] : []; }
    // murray: count the pawns (this one included)
    let pawns = 1; for (let i = 0; i < 64; i++) if (s.b[i] === PC(k, PA) && i !== pawnFrom) pawns++;
    if (pawns >= 3) return [];
    const others = has(EL) + has(HO), boats = has(BO);
    const shat = pawns === 1 && others === 0 && boats <= 1;
    if (shat) return want === K && !kingLost ? [] : [want];
    return want === HO || want === EL ? [want] : [];
  }
  // legal moves for the side to move: { f, t, d (die index, −1 diceless), pr (promotion kind or 0) }
  function moves(s) {
    if (s.done || s.ph !== 'move') return [];
    const k = s.turn; if (s.ctrl[k] < 0) return [];
    const out = [], o = s.o, dice = o.dice !== 'none';
    const allowed = new Array(6).fill(-1);   // kind → the die index that moves it (the first unused)
    if (!dice) for (let t = 1; t <= 5; t++) allowed[t] = -1;
    else for (let d = 0; d < 2; d++) if (!s.used[d]) for (const t of kindsOf(o, s.dice[d])) if (allowed[t] < 0 || allowed[t] === undefined) allowed[t] = d;
    const tmp = [];
    for (let i = 0; i < 64; i++) {
      const v = s.b[i]; if (!v || seatOf(v) !== k) continue; const t = typeOf(v);
      if (dice && allowed[t] < 0) continue;
      const d = dice ? allowed[t] : -1;
      tmp.length = 0; targets(s, i, tmp, false);
      for (const j of tmp) {
        if (t === PA) { const pk = promoKinds(s, k, j, i); if (pk && pk.length > 1) { for (const p of pk) out.push({ f: i, t: j, d, pr: p }); continue; } out.push({ f: i, t: j, d, pr: pk && pk.length ? pk[0] : 0 }); continue; }
        out.push({ f: i, t: j, d, pr: 0 });
      }
    }
    return out;
  }
  // can a die be used at all (one die index)
  function dieUsable(s, d) {
    if (s.used[d] || !s.dice) return false; const k = s.turn, tmp = [], kinds = kindsOf(s.o, s.dice[d]);
    for (let i = 0; i < 64; i++) { const v = s.b[i]; if (!v || seatOf(v) !== k || kinds.indexOf(typeOf(v)) < 0) continue; tmp.length = 0; if (targets(s, i, tmp, false).length) return true; }
    return false;
  }

  /* ---------- playing ---------- */
  function rng(s) { let x = s.seed | 0; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; s.seed = x >>> 0 || 1; return (s.seed % 1000003) / 1000003; }
  function roll(s, d) {
    if (s.done || s.ph !== 'roll') return null;
    const F = FACES[s.o.dice];
    s.dice = d ? d.slice() : [F[Math.floor(rng(s) * F.length)], F[Math.floor(rng(s) * F.length)]]; s.used = [0, 0]; s.ph = 'move';
    s.last = null;
    // a die no piece can use is lost
    for (let i = 0; i < 2; i++) if (!dieUsable(s, i)) s.used[i] = 2;
    if (s.used[0] && s.used[1]) endTurn(s);
    return s.dice;
  }
  function capture(s, j, by) {
    const w = s.b[j]; if (!w) return 0; const k = seatOf(w), t = typeOf(w);
    s.pts[by] += VAL[t]; s.b[j] = 0;
    if (t === K) {
      s.kc[k]++;
      if (s.kc[k] === 1 && s.o.swap && s.team) s.held.push({ k, by });
      s.ctrl[k] = -1;
      // an army this king commanded through the throne falls silent too
      for (let x = 0; x < 4; x++) if (x !== k && s.ctrl[x] === k) s.ctrl[x] = -1;
    }
    return VAL[t];
  }
  function nearestEmpty(s, i) { if (!s.b[i]) return i; let best = -1, bd = 99; const [c, r] = rc(i); for (let j = 0; j < 64; j++) if (!s.b[j]) { const [x, y] = rc(j), d = Math.max(Math.abs(x - c), Math.abs(y - r)) * 10 + Math.abs(x - c) + Math.abs(y - r); if (d < bd) { bd = d; best = j; } } return best; }
  function exchange(s) {
    // each side holds a king of the other → the earliest pair goes home
    let did = null;
    for (let a = 0; a < s.held.length && !did; a++) for (let c = a + 1; c < s.held.length && !did; c++) {
      const A = s.held[a], C = s.held[c];
      if (team(A.k) !== team(C.k) && team(A.by) === team(C.k) && team(C.by) === team(A.k)) did = [A, C];
    }
    if (!did) return null;
    for (const h of did) { s.held.splice(s.held.indexOf(h), 1); const j = nearestEmpty(s, THRONE[h.k]); s.b[j] = PC(h.k, K); s.ctrl[h.k] = h.k; s.pts[h.by] -= VAL[K]; }
    return did.map(h => h.k);
  }
  // apply a move; returns the events { cap: [squares], boat: [squares], promo, throne, cmd, swap }
  function apply(s, m) {
    const ev = {}; const v = s.b[m.f], k = seatOf(v), t = typeOf(v), by = s.ctrl[s.turn] >= 0 ? s.turn : k;
    if (s.b[m.t]) { ev.cap = [m.t]; ev.capv = [s.b[m.t]]; capture(s, m.t, by); }
    s.b[m.t] = v; s.b[m.f] = 0;
    // promotion
    if (t === PA && m.pr) { s.b[m.t] = PC(k, m.pr); ev.promo = m.pr; if (m.pr === K) { s.held = s.held.filter(h => h.k !== k); s.ctrl[k] = k; } }
    // the boat triumph
    if (s.o.boat && (t === BO || t === PA && m.pr === BO)) {
      const [c, r] = rc(m.t);
      for (const [dc, dr] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) {
        const c0 = c + dc, r0 = r + dr; if (!on(c0, r0) || !on(c0 + 1, r0 + 1)) continue;
        const cells = [sq(c0, r0), sq(c0 + 1, r0), sq(c0, r0 + 1), sq(c0 + 1, r0 + 1)];
        if (cells.every(j => s.b[j] && typeOf(s.b[j]) === BO)) {
          const hit = cells.filter(j => j !== m.t && !friend(s, seatOf(s.b[j]), k));
          if (hit.length) { ev.boat = hit; ev.boatv = hit.map(j => s.b[j]); hit.forEach(j => capture(s, j, by)); }
          break;
        }
      }
    }
    // the throne
    if (t === K && s.o.throne) {
      for (let x = 0; x < 4; x++) if (x !== k && THRONE[x] === m.t) {
        if (s.team && x === partner(k)) { if (!kingOn(s, x) && s.ctrl[x] < 0) { s.ctrl[x] = k; ev.cmd = x; } }
        else if (!friend(s, x, k) && !(s.thr[k] & (1 << x))) { s.thr[k] |= 1 << x; ev.throne = x; }
      }
    }
    if (ev.cap || ev.boat) { const sw = s.o.swap && s.team ? exchange(s) : null; if (sw) ev.swap = sw; }
    // waiting pawns of this army promote as soon as they may
    for (let i = 0; i < 64; i++) if (s.b[i] === PC(k, PA)) { const pk = promoKinds(s, k, i, i); if (pk && pk.length) { s.b[i] = PC(k, pk[0]); (ev.late = ev.late || []).push(i); if (pk[0] === K) { s.held = s.held.filter(h => h.k !== k); s.ctrl[k] = k; } } }
    s.last = { f: m.f, t: m.t };
    if (s.o.dice === 'none') { judge(s); if (!s.done) endTurn(s); return ev; }
    s.used[m.d] = 1;
    judge(s);
    if (!s.done) { for (let d = 0; d < 2; d++) if (!s.used[d] && !dieUsable(s, d)) s.used[d] = 2; if (s.used[0] && s.used[1]) endTurn(s); }
    return ev;
  }
  function pass(s) { if (s.done) return; if (s.ph === 'move') endTurn(s); }
  function endTurn(s) {
    s.nt++; s.dice = null; s.used = [0, 0];
    judge(s); if (s.done) return;
    for (let n = 0; n < 4; n++) { s.turn = (s.turn + 1) & 3; if (s.ctrl[s.turn] >= 0) break; }
    if (s.ctrl[s.turn] < 0) { judge(s, true); return; }
    s.ph = s.o.dice === 'none' ? 'move' : 'roll';
    if (s.ph === 'move' && !moves(s).length) endTurn(s);
  }
  // the end of the game
  function judge(s, stuck) {
    if (s.done) return s.done;
    const alive = [0, 1, 2, 3].map(k => kingOn(s, k));
    if (s.team) {
      for (const tm of [0, 1]) {
        const en = [1 - tm, 3 - tm];   // the enemy seats of team tm (0 → 1,3; 1 → 0,2)
        if (!alive[en[0]] && !alive[en[1]] && (alive[tm] || alive[tm + 2] || s.ctrl[tm] >= 0)) { s.done = { win: tm, why: 'kings' }; return s.done; }
      }
    } else {
      const left = alive.map((a, k) => a ? k : -1).filter(k => k >= 0);
      if (left.length <= 1) { s.done = { win: left.length ? left[0] : -1, why: 'kings', rank: ranking(s) }; return s.done; }
    }
    if (stuck || s.nt >= s.o.cap * 4) {
      const sc = score(s);
      if (s.team) { const a = sc[0] + sc[2], b = sc[1] + sc[3]; s.done = a === b ? { win: -1, draw: 1, why: 'cap' } : { win: a > b ? 0 : 1, why: 'cap' }; }
      else { const rk = ranking(s); s.done = { win: rk[0], why: 'cap', rank: rk, draw: sc[rk[0]] === sc[rk[1]] ? 1 : 0 }; if (s.done.draw) s.done.win = -1; }
    }
    return s.done;
  }
  // points: captures + the kings still standing count 5 for the order at the end (four alone)
  function score(s) { return s.pts.map((p, k) => p + (kingOn(s, k) ? 0 : 0)); }
  function ranking(s) { const alive = [0, 1, 2, 3].map(k => kingOn(s, k)); return [0, 1, 2, 3].sort((a, b) => (alive[b] - alive[a]) || (s.pts[b] - s.pts[a]) || a - b); }
  // the material of an army (piece values)
  function material(s, k) { let n = 0; for (let i = 0; i < 64; i++) if (seatOf(s.b[i]) === k && s.b[i]) n += VAL[typeOf(s.b[i])]; return n; }
  // play a plan (list of moves) or a whole thing; for tests and tools
  function play(s, m) { return apply(s, m); }

  /* ---------- AI ---------- */
  // evaluation from the point of view of seat me (its team in the partnership game)
  const W = [0, 11, 5.2, 3.3, 2.6, 1.15];   // the playing values (a king is the life of its army)
  const TUNE = { v: 2, gain: .5, loss: .8, ex: .8, flee: .75 };   // the threat terms (v 1: the first evaluation)
  function evaluate(s, me) {
    if (s.done) { const d = s.done; if (d.draw) return 0; if (s.team) return d.win === team(me) ? 1000 : -1000; return d.win === me ? 1000 : -1000 + (d.rank ? (3 - d.rank.indexOf(me)) * 100 : 0); }
    const b = s.b, o = s.o, PK = PKIND[o.dice], mine = x => s.team ? team(x) === team(me) : x === me;
    const act = [0, 1, 2, 3].map(k => s.ctrl[k] >= 0);
    let sc = 0, cover = null; const tmp = [];
    // threat per target: the largest expected loss from the next three seats (nearer seats count more)
    const thr = new Float32Array(64), order = [];
    for (let n = 0; n < 4; n++) order.push((s.turn + n + (s.ph === 'roll' ? 0 : 1)) & 3);
    const near = [1, .85, .72, .6];
    for (let i = 0; i < 64; i++) {
      const v = b[i]; if (!v) continue; const k = seatOf(v), t = typeOf(v);
      let w = W[t];
      if (t === PA) { const [c, r] = rc(i), [dc, dr] = FWD[k], adv = dc > 0 ? c - 1 : dc < 0 ? 6 - c : dr > 0 ? r - 1 : 6 - r; w += adv * .09; }
      if (!act[k]) w *= .45;
      sc += mine(k) ? w : -w;
      if (!act[k]) continue;
      const pos = order.indexOf(k), wt = near[pos];
      tmp.length = 0; attacks(s, i, tmp);
      const pk = PK[t] * wt;
      if (TUNE.v < 2) { for (const j of tmp) { const tv = W[typeOf(b[j])] * (act[seatOf(b[j])] ? 1 : .45), e = tv * pk; if (e > Math.abs(thr[j])) thr[j] = mine(k) ? e : -e; } continue; }
      // v2: a threat is sure when the attacker plays before the owner of the target (or the owner sits out); otherwise the owner
      // may move the piece away if its throw lets it. A defended target costs the attacker its own piece (an exchange).
      if (!cover) cover = covers(s, act);
      for (const j of tmp) {
        const u = b[j], kv = seatOf(u), tv = W[typeOf(u)] * (act[kv] ? 1 : .45), pv = act[kv] ? order.indexOf(kv) : 9;
        let e = tv - (cover[j] & (team(kv) + 1) && s.team || !s.team && cover[j] & (1 << (kv + 2)) ? W[t] * TUNE.ex : 0); if (e <= 0) continue;
        e *= pk * (pos < pv ? 1 : 1 - PK[typeOf(u)] * TUNE.flee);
        if (e > Math.abs(thr[j])) thr[j] = mine(k) ? e : -e;
      }
    }
    // a threat against my side is a loss (weighted), one of my side against them a gain (less certain)
    for (let i = 0; i < 64; i++) if (thr[i]) sc += thr[i] > 0 ? thr[i] * TUNE.gain : thr[i] * TUNE.loss;
    // kings: lost ones (exchangeable ones count half), thrones, points (ffa)
    for (let k = 0; k < 4; k++) {
      const s1 = mine(k) ? 1 : -1;
      if (s.held.some(h => h.k === k)) sc += s1 * 3.5;   // a king that may come back
      sc += s1 * .9 * popc(s.thr[k]);
      if (!s.team) sc += s1 * s.pts[k] * .35 * (k === me ? 1 : 1 / 3);
    }
    // boats: a 2×2 corner with three boats and the fourth one jump away
    if (o.boat) sc += boatThreat(s, me);
    return sc;
  }
  // the squares each side covers (could take back on): bit 1 team 0, bit 2 team 1 (partnership); bit 4 << seat (four alone)
  function covers(s, act) {
    const c = new Uint8Array(64), b = s.b, out = [];
    for (let i = 0; i < 64; i++) {
      const v = b[i]; if (!v) continue; const k = seatOf(v), t = typeOf(v); if (!act[k]) continue;
      const bit = s.team ? team(k) + 1 : 1 << (k + 2); out.length = 0;
      const em = s.o.em === 'swap', rookLike = t === EL && !em || t === BO && em;
      if (t === K) LEAP.K[i].forEach(j => out.push(j)); else if (t === HO) LEAP.H[i].forEach(j => out.push(j));
      else if (rookLike) { for (const ray of RAYS[i]) for (const j of ray) { out.push(j); if (b[j]) break; } }
      else if (t === PA) { const [cc, r] = rc(i), [dc, dr] = FWD[k], side = dc ? [[dc, 1], [dc, -1]] : [[1, dr], [-1, dr]]; for (const [x, y] of side) if (on(cc + x, r + y)) out.push(sq(cc + x, r + y)); }
      else LEAP.A[i].forEach(j => out.push(j));
      for (const j of out) c[j] |= bit;
    }
    return c;
  }
  const popc = x => (x & 1) + (x >> 1 & 1) + (x >> 2 & 1) + (x >> 3 & 1);
  function boatThreat(s, me) {
    let sc = 0; const b = s.b;
    for (let c0 = 0; c0 < 7; c0++) for (let r0 = 0; r0 < 7; r0++) {
      const cells = [sq(c0, r0), sq(c0 + 1, r0), sq(c0, r0 + 1), sq(c0 + 1, r0 + 1)]; let n = 0, emp = -1;
      for (const j of cells) { const w = b[j]; if (w && typeOf(w) === BO) n++; else if (!w) emp = j; }
      if (n !== 3 || emp < 0) continue;
      // who has a boat one jump from the empty corner
      const tmp = [];
      for (let i = 0; i < 64; i++) { const w = b[i]; if (!w || typeOf(w) !== BO || cells.includes(i) || s.ctrl[seatOf(w)] < 0) continue; tmp.length = 0; targets(s, i, tmp, false); if (tmp.includes(emp)) { const k = seatOf(w); sc += (s.team ? team(k) === team(me) : k === me) ? 2.2 : -2.2; } }
    }
    return sc;
  }
  // the plans of a turn: every sequence of 0–2 moves the dice allow (diceless: one move)
  function plans(s, cap) {
    const out = [{ ms: [], s }];
    const m1 = moves(s);
    for (const a of m1) {
      const s1 = clone(s); apply(s1, a);
      out.push({ ms: [a], s: s1 });
      if (s1.done || s1.turn !== s.turn || s1.ph !== 'move' || s.o.dice === 'none') continue;
      for (const b2 of moves(s1)) { const s2 = clone(s1); apply(s2, b2); out.push({ ms: [a, b2], s: s2 }); if (cap && out.length > cap) return out; }
    }
    return out;
  }
  // a quick greedy plan for a seat (the model of the others): best first move, then the best second
  function greedy(s, me) {
    let cur = s, ms = [];
    for (let n = 0; n < 2; n++) {
      if (cur.done || cur.turn !== s.turn || cur.ph !== 'move') break;
      const mv = moves(cur); if (!mv.length) break;
      let best = null, bv = evaluate(cur, me) - .05, bs = null;
      for (const m of mv) { const c = clone(cur); apply(c, m); const v = evaluate(c, me); if (v > bv) { bv = v; best = m; bs = c; } }
      if (!best) break; ms.push(best); cur = bs;
      if (s.o.dice === 'none') break;
    }
    if (cur === s) { cur = clone(s); pass(cur); } else if (!cur.done && cur.turn === s.turn) pass(cur);
    return { ms, s: cur };
  }
  // after my plan: the next seat throws (all throws, weighted), plays greedily; the value for me
  function expectNext(s, me, depth, t0, lim) {
    if (s.done || depth <= 0 || Date.now() - t0 > lim) return evaluate(s, me);
    if (s.ph === 'move' && s.o.dice !== 'none') { const c = clone(s); pass(c); s = c; if (s.done) return evaluate(s, me); }
    const k = s.turn;
    if (s.o.dice === 'none') { const g = greedy(s, k); return depth > 1 ? expectNext(g.s, me, depth - 1, t0, lim) : evaluate(g.s, me); }
    let sum = 0;
    for (const { d, p } of COMBOS[s.o.dice]) {
      const c = clone(s); roll(c, d);
      let after = c;
      if (!c.done && c.turn === k && c.ph === 'move') after = greedy(c, k).s;
      sum += p * (depth > 1 ? expectNext(after, me, depth - 1, t0, lim) : evaluate(after, me));
    }
    return sum;
  }
  // the levels: noise (σ in pawns), lookahead (seats after mine), candidates looked at again, time (ms)
  // (2026-12-04 2回目) one knob from the strongest down, spaced by self-play (claude/chaturaji-quality.md): Lv.15 reads the next seat's
  // every throw; Lv.14 the evaluation as it is; Lv.9–13 the evaluation with growing noise (σ in pawns); Lv.1–8 a random plan
  // more and more often (and noise σ 3 otherwise). Measured against Lv.14 (200 games): σ 1.3 −35 Elo, σ 2 −56, σ 3 −115, σ 4.5 −139,
  // random 25% −191, 50% −315, 75% −512; Lv.15 +42.
  const LEVELS = [null,
    { rnd: .96, noise: 3 }, { rnd: .84, noise: 3 }, { rnd: .7, noise: 3 }, { rnd: .57, noise: 3 }, { rnd: .5, noise: 3 },
    { rnd: .4, noise: 3 }, { rnd: .31, noise: 3 }, { rnd: .22, noise: 3 }, { noise: 4.7 }, { noise: 3 },
    { noise: 2.4 }, { noise: 1.8 }, { noise: 1.1 }, {}, { look: 1, top: 8, ms: 2500 },
  ];
  const LV_MAX = LEVELS.length - 1;
  function think(s, lv, opt) {
    opt = opt || {}; lv = Math.max(1, Math.min(LV_MAX, lv | 0)); const L = opt.L || LEVELS[lv], me = s.turn, t0 = Date.now(), lim = opt.ms || L.ms || 1800;
    if (s.done || s.ph !== 'move') return null;
    const rnd = opt.rnd || Math.random;
    let ps = plans(s, 2500);
    if (L.rnd && rnd() < L.rnd) { const p = ps[1 + Math.floor(rnd() * (ps.length - 1))] || ps[0]; return { plan: p.ms, v: 0 }; }
    const evalMe = x => L.nothr ? simple(x, me) : evaluate(x.done || x.ph !== 'move' ? x : passed(x), me);
    const gauss = () => { let u = 0; for (let i = 0; i < 4; i++) u += rnd(); return (u - 2) * 1.7; };
    const sc = ps.map(p => ({ p, v: evalMe(p.s) + (L.noise ? gauss() * L.noise : 0) + (p.ms.length ? 0 : -.02) }));
    sc.sort((a, b) => b.v - a.v);
    if (L.roll) return rollPick(s, sc.slice(0, L.top), me, L, t0, lim, rnd, gauss);
    if (L.look) {
      const top = sc.slice(0, L.top);
      for (const x of top) { if (Date.now() - t0 > lim) break; const st = x.p.s.done ? x.p.s : passed(x.p.s); x.v = expectNext(st, me, L.look, t0, lim) + (L.noise ? gauss() * L.noise : 0); }
      top.sort((a, b) => b.v - a.v); return { plan: top[0].p.ms, v: top[0].v };
    }
    return { plan: sc[0].p.ms, v: sc[0].v };
  }
  // rollouts (Lv with L.roll): every candidate plan is played on for L.roll turns by a quick policy, again and again with the same
  // throws for every candidate (common random numbers: the seeds of the k-th rollout are the same), round-robin until the time is up;
  // the candidates are ranked by the mean evaluation at the end (+ a little of their own evaluation, which settles near-ties)
  function quickPlan(c) {
    for (let n = 0; n < 2; n++) {
      if (c.done || c.ph !== 'move') return;
      const ms = moves(c); if (!ms.length) break;
      let best = null, bv = -1e9;
      for (const m of ms) { const u = c.b[m.t]; let v = u ? W[typeOf(u)] * (c.ctrl[seatOf(u)] >= 0 ? 1 : .45) * 10 : 0; if (m.pr) v += W[m.pr] * 8; v += (m.f * 7 + m.t * 13 + c.nt * 5) % 11 * .01; if (v > bv) { bv = v; best = m; } }
      if (bv <= 0 && n === 1) break;
      apply(c, best); if (c.o.dice === 'none') return;
    }
    if (!c.done && c.ph === 'move') pass(c);
  }
  function rollout(s0, me, turns, seed) {
    const c = clone(s0); c.seed = seed >>> 0 || 1;
    for (let n = 0; n < turns && !c.done; n++) { if (c.ph === 'roll') roll(c); if (c.done) break; if (c.ph === 'move') quickPlan(c); }
    return evaluate(c.done || c.ph !== 'move' ? c : passed(c), me);
  }
  function rollPick(s, top, me, L, t0, lim, rnd, gauss) {
    const R = L.roll, st = top.map(x => ({ x, s0: x.p.s.done ? x.p.s : passed(x.p.s), sum: 0, n: 0, own: x.v }));
    const seed0 = Math.floor(rnd() * 1e9) + 1;
    for (let k = 0; k < (R.max || 4000); k++) {
      for (const o of st) { o.sum += rollout(o.s0, me, R.turns, seed0 + k * 7919); o.n++; }
      if (Date.now() - t0 > lim && k >= (R.min || 4)) break;
    }
    for (const o of st) o.v = o.sum / Math.max(1, o.n) + o.own * (R.own || .3) + (L.noise ? gauss() * L.noise : 0);
    st.sort((a, b) => b.v - a.v); return { plan: st[0].x.p.ms, v: st[0].v, n: st[0].n };
  }
  function passed(s) { if (s.done || s.ph !== 'move') return s; const c = clone(s); pass(c); return c; }
  function simple(s, me) { let v = 0; for (let i = 0; i < 64; i++) { const w = s.b[i]; if (!w) continue; const k = seatOf(w), x = W[typeOf(w)] * (s.ctrl[k] >= 0 ? 1 : .45); v += (s.team ? team(k) === team(me) : k === me) ? x : -x; } if (s.done) v += evaluate(s, me); return v; }
  // the win chance of seat me's side (for the bar): a logistic of the evaluation
  function winProb(s, me) { if (s.done) { const d = s.done; if (d.draw) return .5; return (s.team ? d.win === team(me) : d.win === me) ? 1 : 0; } const v = evaluate(s.ph === 'move' ? passed(s) : s, me); return 1 / (1 + Math.exp(-v / (s.team ? 6 : 5))); }

  const API = {
    K, EL, HO, BO, PA, VAL, NAME, RULES, RULE_ORDER, HOUSE, DIE, FACES, COMBOS, PKIND, START, THRONE, FWD, PROMO, LEVELS, LV_MAX,
    rc, sq, team, partner, seatOf, typeOf, PC, edgeOf, kingOn, kingSq, count, friend, mover, kindsOf,
    opts, newGame, clone, toJSON, fromJSON, moves, targets, attacks, promoKinds, dieUsable, roll, apply, pass, play, judge, score, ranking, material,
    evaluate, plans, greedy, think, winProb, TUNE,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.ChaturajiEngine = API;
})(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : globalThis);
