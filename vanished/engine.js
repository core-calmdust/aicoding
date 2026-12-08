/* 消えた所蔵品 The Missing Exhibit — rules and the deduction engine (vanished/engine.js)
   A hand-elimination deduction game (the "who / what / where" family). One night a treasure vanished from the museum:
   the case file holds one suspect, one exhibit and one room (where it was hidden). The other 18 cards are dealt to the
   detectives (you and 3–5 computer detectives). On a turn you walk to a neighbouring room of the museum and ask about it:
   "I think <suspect> took <exhibit> and hid it here, in <this room>". Going round from your left, the first detective who
   holds one of the three cards shows you one of them, in secret; the others only see that a card was shown. Accuse when
   you are sure: right — you solved the case; wrong — you are out (you still show cards).
   Pure functions, no DOM. Runs in node too (tools/quick.js, tools/arena.js, tools/duel.js): window.VN / globalThis.VN.

   The deduction core (Know): a grid card × owner (players 0..n-1, the case file = n) with yes / no / unknown, the hand
   sizes, "the case file holds exactly one card of each kind", and the clauses "player p holds at least one of S"
   (someone showed a card you did not see). solve() propagates, and (deep) probes every unknown cell both ways. */
(function (root) {
'use strict';

/* ---------------- the cards ---------------- */
const SUSPECTS = ['curator', 'guard', 'restorer', 'janitor', 'donor', 'director'];
const ITEMS = ['ur', 'senet', 'lewis', 'shosoin', 'ottoman', 'goose'];
// the museum: a 3 × 3 floor round the great hall, two secret passages between opposite corners
const ROOMS = ['library', 'maps', 'office', 'cafe', 'hall', 'garden', 'vault', 'workshop', 'shop'];
const KIND = { s: 0, i: 1, r: 2 };
const CARDS = [].concat(SUSPECTS.map(id => ({ id, k: 0 })), ITEMS.map(id => ({ id, k: 1 })), ROOMS.map(id => ({ id, k: 2 })));
const NC = CARDS.length;                    // 21
const CID = {}; CARDS.forEach((c, i) => { CID[c.id] = i; });
const OF = [[0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11], [12, 13, 14, 15, 16, 17, 18, 19, 20]];   // card indexes of each kind
const kindOf = c => c < 6 ? 0 : c < 12 ? 1 : 2;
const roomCard = r => 12 + r;               // room index 0..8 → card index
const cardRoom = c => c - 12;
const HALL = 4;
const PASSAGES = [[0, 8], [2, 6]];          // library ↔ shop, office ↔ vault
const ADJ = (() => { const a = ROOMS.map(() => []);
  for (let r = 0; r < 9; r++) { const x = r % 3, y = (r / 3) | 0;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const X = x + dx, Y = y + dy; if (X >= 0 && X < 3 && Y >= 0 && Y < 3) a[r].push(Y * 3 + X); }); }
  PASSAGES.forEach(([p, q]) => { a[p].push(q); a[q].push(p); });
  a.forEach(l => l.sort((p, q) => p - q)); return a; })();
const isPassage = (a, b) => PASSAGES.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
// steps between rooms (passages count as one step)
const DIST = (() => { const d = ROOMS.map(() => ROOMS.map(() => 99));
  for (let s = 0; s < 9; s++) { d[s][s] = 0; const q = [s]; while (q.length) { const u = q.shift(); ADJ[u].forEach(v => { if (d[s][v] > d[s][u] + 1) { d[s][v] = d[s][u] + 1; q.push(v); } }); } }
  return d; })();

/* ---------------- random numbers (seeded) ---------------- */
function rng(seed) { let a = (seed >>> 0) || 0x9e3779b9; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffle(a, R) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

/* ---------------- the game ----------------
   G = { n, env: [s, i, r] (card indexes), hands: [[cards]] (sorted), sizes, pos: [room], turn, first, phase, out: [bool],
         log: [events], no (turn count), winner (-1 none yet / -2 nobody), over } */
function newGame(o) {
  o = o || {};
  const n = Math.max(3, Math.min(6, o.players || 4)), R = o.rand || rng(o.seed == null ? (Math.random() * 2 ** 32) >>> 0 : o.seed);
  const env = o.env ? o.env.slice() : OF.map(l => l[Math.floor(R() * l.length)]);
  const rest = shuffle([...Array(NC).keys()].filter(c => !env.includes(c)), R);
  const first = o.first != null ? o.first : Math.floor(R() * n);
  const hands = Array.from({ length: n }, () => []);
  if (o.hands) o.hands.forEach((h, p) => { hands[p] = h.slice(); });
  else rest.forEach((c, k) => hands[(first + k) % n].push(c));   // dealing starts with the first player
  hands.forEach(h => h.sort((a, b) => a - b));
  return { n, env, hands, sizes: hands.map(h => h.length), pos: Array(n).fill(HALL), turn: first, first, phase: 'move',
    out: Array(n).fill(false), log: [], no: 1, winner: -1, over: false, moved: false };
}
const active = (G, p) => !G.out[p];
function nextActive(G, p) { for (let k = 1; k <= G.n; k++) { const q = (p + k) % G.n; if (!G.out[q]) return q; } return -1; }
const nActive = G => G.out.filter(x => !x).length;
// where the player at turn may walk: the neighbouring rooms (moving is required every turn)
function moves(G, p) { return ADJ[G.pos[p == null ? G.turn : p]].slice(); }
function move(G, room) {
  const p = G.turn; if (G.over || G.phase !== 'move' || !ADJ[G.pos[p]].includes(room)) return false;
  const from = G.pos[p]; G.pos[p] = room; G.phase = 'suggest';
  G.log.push({ t: 'move', p, from, to: room, no: G.no }); return true;
}
// the order the others are asked in: from the suggester's left, round the table (players who are out still answer)
function askOrder(G, p) { const o = []; for (let k = 1; k < G.n; k++) o.push((p + k) % G.n); return o; }
function matching(hand, trio) { return hand.filter(c => trio.includes(c)); }
/* suggest(G, s, i, choose): choose(q, cards, p) → the card player q shows to p (one of cards). Returns the event. */
function suggest(G, s, i, choose) {
  const p = G.turn; if (G.over || G.phase !== 'suggest') return null;
  const trio = [s, i, roomCard(G.pos[p])], passed = [];
  let by = -1, shown = -1;
  for (const q of askOrder(G, p)) {
    const m = matching(G.hands[q], trio);
    if (!m.length) { passed.push(q); continue; }
    by = q; shown = m.length === 1 ? m[0] : (choose ? choose(q, m.slice(), p) : m[0]);
    if (!m.includes(shown)) shown = m[0];
    break;
  }
  const ev = { t: 'suggest', p, trio, passed, by, shown, no: G.no };
  G.log.push(ev); G.phase = 'after';
  return ev;
}
/* accuse(G, s, i, r): at any point of your own turn. Right → the game ends; wrong → you are out. */
function accuse(G, s, i, r) {
  const p = G.turn; if (G.over) return null;
  const ok = s === G.env[0] && i === G.env[1] && r === G.env[2];
  const ev = { t: 'accuse', p, trio: [s, i, r], ok, no: G.no };
  G.log.push(ev);
  if (ok) { G.winner = p; G.over = true; G.phase = 'over'; }
  else { G.out[p] = true; if (!nActive(G)) { G.winner = -2; G.over = true; G.phase = 'over'; } else endTurn(G); }
  return ev;
}
function endTurn(G) {
  if (G.over) return;
  const q = nextActive(G, G.turn);
  if (q < 0) { G.winner = -2; G.over = true; G.phase = 'over'; return; }
  if (q <= G.turn || nActive(G) === 1 && q === G.turn) G.no++;
  G.turn = q; G.phase = 'move';
}

/* ---------------- the deduction core ----------------
   Know(n, sizes): own[c * (n + 1) + o] ∈ {0 unknown, 1 yes, -1 no}; o = n is the case file (exactly one card of each kind).
   clauses: [p, [cards]] — p holds at least one of them. */
function Know(n, sizes) {
  this.n = n; this.W = n + 1; this.sizes = sizes.slice(); this.g = new Int8Array(NC * this.W); this.cl = []; this.wrong = []; this.bad = false;
}
Know.prototype.clone = function () { const k = new Know(this.n, this.sizes); k.g.set(this.g); k.cl = this.cl.map(([p, s]) => [p, s.slice()]); k.wrong = this.wrong; k.bad = this.bad; k.noSizes = this.noSizes; return k; };
Know.prototype.get = function (c, o) { return this.g[c * this.W + o]; };
Know.prototype.owner = function (c) { for (let o = 0; o < this.W; o++) if (this.g[c * this.W + o] === 1) return o; return -1; };
// set a cell; returns false on a contradiction
Know.prototype.set = function (c, o, v) {
  const k = c * this.W + o, cur = this.g[k];
  if (cur === v) return true;
  if (cur !== 0) { this.bad = true; return false; }
  this.g[k] = v; this.dirty = true; return true;
};
Know.prototype.has = function (p, c) { return this.set(c, p, 1); };
Know.prototype.hasNot = function (p, c) { return this.set(c, p, -1); };
Know.prototype.oneOf = function (p, cards) { this.cl.push([p, cards.slice()]); this.dirty = true; };
// the capacity of an owner: its hand size, or one per kind for the case file
Know.prototype.cap = function (o) { return o === this.n ? 3 : this.sizes[o]; };
/* propagate to a fixed point (no guessing). Returns false on a contradiction. */
Know.prototype.prop = function () {
  const n = this.n, W = this.W, g = this.g;
  for (let it = 0; it < 60; it++) {
    this.dirty = false;
    // each card has exactly one owner
    for (let c = 0; c < NC; c++) {
      let yes = -1, unk = 0, lastU = -1, ny = 0;
      for (let o = 0; o < W; o++) { const v = g[c * W + o]; if (v === 1) { yes = o; ny++; } else if (v === 0) { unk++; lastU = o; } }
      if (ny > 1) { this.bad = true; return false; }
      if (yes >= 0) { for (let o = 0; o < W; o++) if (o !== yes && g[c * W + o] === 0 && !this.set(c, o, -1)) return false; }
      else if (unk === 0) { this.bad = true; return false; }
      else if (unk === 1 && !this.set(c, lastU, 1)) return false;
    }
    // the case file: exactly one card of each kind
    for (const list of OF) {
      let yes = -1, unk = 0, lastU = -1, ny = 0;
      for (const c of list) { const v = g[c * W + n]; if (v === 1) { yes = c; ny++; } else if (v === 0) { unk++; lastU = c; } }
      if (ny > 1) { this.bad = true; return false; }
      if (yes >= 0) { for (const c of list) if (c !== yes && g[c * W + n] === 0 && !this.set(c, n, -1)) return false; }
      else if (unk === 0) { this.bad = true; return false; }
      else if (unk === 1 && !this.set(lastU, n, 1)) return false;
    }
    // hand sizes
    if (!this.noSizes) for (let p = 0; p < n; p++) {
      let yes = 0, unk = 0;
      for (let c = 0; c < NC; c++) { const v = g[c * W + p]; if (v === 1) yes++; else if (v === 0) unk++; }
      const cap = this.sizes[p];
      if (yes > cap || yes + unk < cap) { this.bad = true; return false; }
      if (yes === cap && unk) { for (let c = 0; c < NC; c++) if (g[c * W + p] === 0 && !this.set(c, p, -1)) return false; }
      else if (yes + unk === cap && unk) { for (let c = 0; c < NC; c++) if (g[c * W + p] === 0 && !this.set(c, p, 1)) return false; }
    }
    // clauses: at least one of S
    for (const [p, S] of this.cl) {
      let sat = false, unk = 0, lastU = -1;
      for (const c of S) { const v = g[c * W + p]; if (v === 1) { sat = true; break; } if (v === 0) { unk++; lastU = c; } }
      if (sat) continue;
      if (!unk) { this.bad = true; return false; }
      if (unk === 1 && !this.set(lastU, p, 1)) return false;
    }
    // a wrong accusation: the three are not all in the case file
    for (const tr of this.wrong) {
      let yes = 0, unk = -1, nu = 0;
      for (const c of tr) { const v = g[c * W + n]; if (v === 1) yes++; else if (v === 0) { nu++; unk = c; } }
      if (yes === 3) { this.bad = true; return false; }
      if (yes === 2 && nu === 1 && !this.set(unk, n, -1)) return false;
    }
    if (!this.dirty) break;
  }
  // drop the clauses that are settled
  this.cl = this.cl.filter(([p, S]) => !S.some(c => g[c * W + p] === 1));
  return !this.bad;
};
/* solve(deep): propagate; deep = also try each unknown cell both ways (a contradiction settles it), to a fixed point. */
Know.prototype.solve = function (deep) {
  if (!this.prop()) return false;
  if (!deep) return true;
  for (let round = 0; round < 8; round++) {
    let changed = false;
    for (let c = 0; c < NC; c++) for (let o = 0; o < this.W; o++) {
      if (this.g[c * this.W + o] !== 0) continue;
      const a = this.clone(); a.set(c, o, 1);
      if (!a.prop()) { if (!this.set(c, o, -1) || !this.prop()) return false; changed = true; continue; }
      const b = this.clone(); b.set(c, o, -1);
      if (!b.prop()) { if (!this.set(c, o, 1) || !this.prop()) return false; changed = true; }
    }
    if (!changed) break;
  }
  return true;
};
// the free places of an owner (for a card of kind k): hand size − cards known, or 1 / 0 for the case file's place of that kind
Know.prototype.free = function (o, k) {
  if (o === this.n) { for (const c of OF[k]) if (this.get(c, o) === 1) return 0; return 1; }
  let y = 0; for (let c = 0; c < NC; c++) if (this.get(c, o) === 1) y++; return Math.max(.001, this.sizes[o] - y);
};
// the case file as far as it is known: [s, i, r] with -1 where unknown
Know.prototype.envKnown = function () { return OF.map(list => { for (const c of list) if (this.get(c, this.n) === 1) return c; return -1; }); };
// the cards of a kind that may still be in the case file
Know.prototype.envCands = function (k) { return OF[k].filter(c => this.get(c, this.n) !== -1); };
/* sample(R, tries): one full assignment consistent with what is known (random, by backtracking with propagation).
   Returns owners[c] or null. Not exactly uniform; good enough for the computer's estimates. */
Know.prototype.sample = function (R, tries) {
  for (let t = 0; t < (tries || 6); t++) {
    const st = [this.clone()];
    let ok = true;
    for (let guard = 0; guard < 200; guard++) {
      const k = st[st.length - 1];
      // the next unknown card: the one with the fewest possible owners
      let best = -1, bestN = 99;
      for (let c = 0; c < NC; c++) { if (k.owner(c) >= 0) continue; let m = 0; for (let o = 0; o < k.W; o++) if (k.get(c, o) === 0) m++; if (m < bestN) { bestN = m; best = c; } }
      if (best < 0) break;
      // owners weighted by their free places (close to a uniform deal: a hand of five takes a card more often than the
      // case file's single place of that kind)
      const opts = [], wt = [];
      for (let o = 0; o < k.W; o++) if (k.get(best, o) === 0) { opts.push(o); wt.push(k.free(o, kindOf(best))); }
      let placed = false;
      while (opts.length && !placed) {
        let sum = 0; wt.forEach(w => { sum += w; }); let x = R() * sum, j = 0; while (j < wt.length - 1 && x >= wt[j]) { x -= wt[j]; j++; }
        const o = opts[j]; opts.splice(j, 1); wt.splice(j, 1);
        const a = k.clone(); a.set(best, o, 1); if (a.prop()) { st.push(a); placed = true; }
      }
      if (!placed) { ok = false; break; }
    }
    if (!ok) continue;
    const k = st[st.length - 1], own = new Int8Array(NC);
    for (let c = 0; c < NC; c++) { own[c] = k.owner(c); if (own[c] < 0) { ok = false; break; } }
    if (ok) return own;
  }
  return null;
};

/* what a player learns from an event (the public part and, for the suggester / the shower, the private part)
   learn(K, me, ev): ev.t === 'suggest' — passed players hold none of the trio; the shower holds one (a clause, or the card
   itself when me is the suggester); 'accuse' wrong — the trio is not the case file (one of the three is not in it). */
function learn(K, me, ev, o) {
  o = o || {};
  if (ev.t === 'suggest') {
    if (o.passes !== false || ev.p === me) for (const q of ev.passed) if (q !== me) for (const c of ev.trio) K.hasNot(q, c);
    if (ev.by >= 0 && ev.by !== me) {
      if (ev.p === me) K.has(ev.by, ev.shown);
      else if (o.clauses !== false) K.oneOf(ev.by, ev.trio);
    }
  } else if (ev.t === 'accuse' && !ev.ok && o.accuse !== false) K.wrong.push(ev.trio.slice());
}
/* a player's own knowledge at the start: their hand */
function knowStart(G, me) {
  const K = new Know(G.n, G.sizes);
  for (let c = 0; c < NC; c++) { if (G.hands[me].includes(c)) K.has(me, c); else K.hasNot(me, c); }
  K.prop(); return K;
}

const VN = { SUSPECTS, ITEMS, ROOMS, CARDS, NC, CID, OF, KIND, HALL, ADJ, DIST, PASSAGES, isPassage, kindOf, roomCard, cardRoom,
  rng, shuffle, newGame, active, nextActive, nActive, moves, move, askOrder, matching, suggest, accuse, endTurn, Know, learn, knowStart };
root.VN = VN;
if (typeof module !== 'undefined' && module.exports) module.exports = VN;
})(typeof window !== 'undefined' ? window : globalThis);
