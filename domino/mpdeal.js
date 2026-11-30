/* ドミノ — dealing hidden tiles between two players with no trusted server (domino/mpdeal.js; window.DominoMP).
   For the online game (claude/domino-spec.md「オンライン対戦」): the Realtime Database only relays messages, and nobody — not
   the other player, not a reader of the database, not DevTools on either side — sees a tile before its owner plays it.
   Method: "mental poker" with commutative (SRA / Pohlig–Hellman) encryption, E_k(m) = m^k mod p.
     · p: the 2048-bit safe prime of RFC 3526 (group 14); a tile t is the square (t + 2)² mod p (a quadratic residue, so the
       known SRA leak — whether a value is a residue — tells nothing).
     · keys: k odd, gcd(k, p − 1) = 1; the inverse d = k⁻¹ mod (p − 1) undoes it: (m^k)^d = m.
   Protocol (seat A = the room's creator, B = the joiner):
     1. A encrypts every tile with kA and shuffles → deck1 (sends).  2. B encrypts every deck1 card with kB and shuffles → deck2
        (sends). Each card is now m^(kA·kB) and neither player knows the order.
     3. Positions 0..h−1 are A's hand, h..2h−1 B's, the rest the boneyard in order. To show A its cards, B strips its layer from
        A's positions (peel: c^dB = m^kA) and sends them; A strips its own (m) and reads its tiles. The same the other way.
     4. A draw from boneyard position j: the other player peels position j for the drawer only.
     5. A play names the tile and its deck position; the opponent can check it at the end: when the hand is over both publish
        their keys and each side replays everything (deck1, deck2, every peel and every play) — a wrong card or a forged peel is
        caught (audit) and the hand is void. During the hand nobody can tell a card it was not shown.
   API: group() · keygen(rnd) · tileVal(t) · enc(m, k) · dec(c, d) · shuffle(a, rnd) · Party(n, rnd): the per-player state machine
   (makeDeck1, makeDeck2, peelFor, readMine, ...) · audit(log, keys) */
(function (root) {
  'use strict';
  // RFC 3526 group 14 (2048-bit MODP, a safe prime)
  const P = BigInt('0x' + ('FFFFFFFFFFFFFFFFC90FDAA22168C234C4C6628B80DC1CD129024E088A67CC74020BBEA63B139B22514A08798E3404DD'
    + 'EF9519B3CD3A431B302B0A6DF25F14374FE1356D6D51C245E485B576625E7EC6F44C42E9A637ED6B0BFF5CB6F406B7EDEE386BFB5A899FA5AE9F24117C4B1FE6'
    + '49286651ECE45B3DC2007CB8A163BF0598DA48361C55D39A69163FA8FD24CF5F83655D23DCA3AD961C62F356208552BB9ED529077096966D670C354E4ABC9804'
    + 'F1746C08CA18217C32905E462E36CE3BE39E772C180E86039B2783A2EC07A28FB5C55DF06F4C52C9DE2BCBF6955817183995497CEA956AE515D2261898FA0510'
    + '15728E5A8AACAA68FFFFFFFFFFFFFFFF'));
  const P1 = P - 1n;
  function modpow(b, e, m) { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = r * b % m; b = b * b % m; e >>= 1n; } return r; }
  function egcd(a, b) { let [x0, x1, y0, y1] = [1n, 0n, 0n, 1n]; while (b) { const q = a / b; [a, b] = [b, a % b]; [x0, x1] = [x1, x0 - q * x1]; [y0, y1] = [y1, y0 - q * y1]; } return [a, x0, y0]; }
  const inv = (a, m) => { const [g, x] = egcd(((a % m) + m) % m, m); if (g !== 1n) throw new Error('no inverse'); return ((x % m) + m) % m; };
  // random bigints: crypto.getRandomValues when there is one (browsers, Node ≥ 19), else the given rnd (tests only)
  function randBig(bits, rnd) {
    const n = Math.ceil(bits / 8), b = new Uint8Array(n);
    const C = root.crypto || (typeof require !== 'undefined' ? (() => { try { return require('crypto').webcrypto; } catch (e) { return null; } })() : null);
    if (C && C.getRandomValues && !rnd) C.getRandomValues(b); else for (let i = 0; i < n; i++) b[i] = Math.floor((rnd || Math.random)() * 256);
    let x = 0n; for (const v of b) x = (x << 8n) | BigInt(v); return x;
  }
  function keygen(rnd) {
    for (;;) { let k = randBig(256, rnd) | 1n; if (k < 3n) continue; const [g] = egcd(k, P1); if (g === 1n) return { k, d: inv(k, P1) }; }
  }
  const tileVal = t => { const x = BigInt(t + 2); return x * x % P; };
  const enc = (m, k) => modpow(m, k, P), dec = (c, d) => modpow(c, d, P);
  function shuffle(a, rnd) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Number(randBig(32, rnd) % BigInt(i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const hex = x => x.toString(16), big = s => BigInt('0x' + s);

  /* one player's side: n tiles in the set (28 / 91), the deal positions given by the game */
  function Party(n, rnd) {
    const key = keygen(rnd), V = []; for (let t = 0; t < n; t++) V.push(tileVal(t));
    const byVal = new Map(V.map((v, t) => [v.toString(16), t]));
    let deck = null;   // the final deck (deck2), hex strings
    const mine = new Map();   // position → tile
    return {
      key,
      makeDeck1() { return shuffle(V.map(v => hex(enc(v, key.k))), rnd); },                                   // A
      makeDeck2(deck1) { deck = shuffle(deck1.map(c => hex(enc(big(c), key.k))), rnd); return deck.slice(); },  // B
      setDeck(d) { deck = d.slice(); },
      deck: () => deck,
      // strip my layer from the given positions (for the other player's eyes only)
      peelFor(pos) { return pos.map(i => hex(dec(big(deck[i]), key.d))); },
      // read my cards: the other player peeled them, I strip my own layer
      readMine(pos, peeled) { const out = []; pos.forEach((i, j) => { const m = dec(big(peeled[j]), key.d), t = byVal.get(m.toString(16)); if (t == null) throw new Error('bad card at ' + i); mine.set(i, t); out.push(t); }); return out; },
      mine: () => new Map(mine),
      posOf(t) { for (const [i, x] of mine) if (x === t) return i; return -1; },
      reveal() { return { k: hex(key.k), d: hex(key.d) }; },
    };
  }
  /* the audit at the end of a hand: both keys published. log: { deck1, deck2, peels: [{ by, pos, vals }], plays: [{ by, t, pos }] }
     → { ok, why } — every peel is right, every played tile sat at the position its player claimed, deck2 is deck1 re-encrypted */
  function audit(n, log, keys) {
    const kA = big(keys.A.k), kB = big(keys.B.k), dA = big(keys.A.d), dB = big(keys.B.d);
    if ((kA * dA) % P1 !== 1n || (kB * dB) % P1 !== 1n) return { ok: false, why: 'keys' };
    const V = []; for (let t = 0; t < n; t++) V.push(tileVal(t));
    const want1 = new Set(V.map(v => hex(enc(v, kA)))); if (log.deck1.length !== n || !log.deck1.every(c => want1.has(c))) return { ok: false, why: 'deck1' };
    const want2 = new Set(log.deck1.map(c => hex(enc(big(c), kB)))); if (log.deck2.length !== n || !log.deck2.every(c => want2.has(c))) return { ok: false, why: 'deck2' };
    const plain = log.deck2.map(c => { const m = dec(dec(big(c), dA), dB); return V.findIndex(v => v === m); });
    for (const p of log.peels) { const d = p.by === 'A' ? dA : dB; for (let j = 0; j < p.pos.length; j++) if (hex(dec(big(log.deck2[p.pos[j]]), d)) !== p.vals[j]) return { ok: false, why: 'peel ' + p.by + ' @' + p.pos[j] }; }
    const owned = { A: new Set(), B: new Set() }; for (const p of log.peels) p.pos.forEach(i => owned[p.by === 'A' ? 'B' : 'A'].add(i));   // (a peel by A is for B's eyes)
    for (const q of log.plays) { if (!owned[q.by].has(q.pos)) return { ok: false, why: 'not dealt ' + q.by + ' @' + q.pos }; if (plain[q.pos] !== q.t) return { ok: false, why: 'play ' + q.by + ' ' + q.t + ' @' + q.pos }; }
    return { ok: true, plain };
  }
  /* the same audit with only the public keys k (256-bit exponents, about 8× faster than decrypting with d): deck1 is every tile
     under kA, deck2 every deck1 card under kB, a peel by X is right when re-encrypting it with kX gives the deck2 card back.
     keys: { A: { k }, B: { k } } (hex). Catches bad strings (→ ok false), never throws. */
  function fastAudit(n, log, keys) {
    try {
      const kA = big(keys.A.k), kB = big(keys.B.k);
      if (kA < 3n || kB < 3n || egcd(kA, P1)[0] !== 1n || egcd(kB, P1)[0] !== 1n) return { ok: false, why: 'keys' };
      const t1 = new Map(); for (let t = 0; t < n; t++) t1.set(hex(enc(tileVal(t), kA)), t);
      const d1 = log.deck1, d2 = log.deck2;
      if (!Array.isArray(d1) || d1.length !== n || new Set(d1).size !== n || !d1.every(c => t1.has(c))) return { ok: false, why: 'deck1' };
      const t2 = new Map(); d1.forEach(c => t2.set(hex(enc(big(c), kB)), t1.get(c)));
      if (!Array.isArray(d2) || d2.length !== n || new Set(d2).size !== n || !d2.every(c => t2.has(c))) return { ok: false, why: 'deck2' };
      const plain = d2.map(c => t2.get(c));
      for (const p of log.peels) { const k = p.by === 'A' ? kA : kB; for (let j = 0; j < p.pos.length; j++) if (hex(enc(big(p.vals[j]), k)) !== d2[p.pos[j]]) return { ok: false, why: 'peel ' + p.by + ' @' + p.pos[j] }; }
      const owned = { A: new Set(), B: new Set() }; for (const p of log.peels) p.pos.forEach(i => owned[p.by === 'A' ? 'B' : 'A'].add(i));
      for (const q of log.plays) { if (!owned[q.by].has(q.pos)) return { ok: false, why: 'not dealt ' + q.by + ' @' + q.pos }; if (plain[q.pos] !== q.t) return { ok: false, why: 'play ' + q.by + ' ' + q.t + ' @' + q.pos }; }
      return { ok: true, plain };
    } catch (e) { return { ok: false, why: 'bad data' }; }
  }
  const api = { P, modpow, inv, keygen, tileVal, enc, dec, shuffle, Party, audit, fastAudit, hex, big };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.DominoMP = api;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
