// GHOST TRAIN (PC Engine): our own LZ for data the ROM unpacks straight into VRAM (src/fronta.s lzv), in 16-bit words
// (VRAM's own): u16 the number of words, then items:
//   c 0x00-0x7E   c + 1 words as they are (1-127)
//   c 0x80-0xBF   one word, then it (c & 0x3F) + 1 more times (2-65 in all)
//   c 0xC0-0xFF   (c & 0x3F) + 2 words (2-65) copied from u16 d words back (d ≥ 4: VRAM reads ahead a word)
// Optimal parse (fewest bytes); the unpacker below checks the round trip.
'use strict';
const MAXL = 65, MIND = 4;
// (ref: words already in VRAM before the data, as if just before it (its last word 1 back), each match's distance
// then given + shift (mod 65536): a second set of cells elsewhere, tools/front.js)
function pack(buf, noMatch, ref, shift) {
  if (buf.length & 1) throw new Error('lzw: odd length');
  const r = ref ? ref.length >> 1 : 0, n0 = buf.length >> 1, n = r + n0, w = new Uint16Array(n);
  for (let i = 0; i < r; i++) w[i] = ref.readUInt16LE(i * 2);
  for (let i = 0; i < n0; i++) w[r + i] = buf.readUInt16LE(i * 2);
  // matches: positions by the pair of words there
  const heads = new Map(), prev = new Int32Array(n).fill(-1);
  const best = []; for (let i = 0; i < n; i++) best.push(null);
  for (let i = 0; i < n; i++) {
    if (i + 1 < n) {
      const key = w[i] * 65536 + w[i + 1]; let j = heads.get(key), bl = 0, bd = 0, tries = 0;
      if (i >= r) while (j !== undefined && j >= 0 && tries < 512) {
        if (i - j >= MIND && i - j <= 65535) { let l = 0; while (l < MAXL && i + l < n && w[j + l] === w[i + l]) l++; if (l > bl) { bl = l; bd = i - j; if (l === MAXL) break; } }
        j = prev[j]; tries++;
      }
      if (bl >= 2) best[i] = [bl, bd];
      prev[i] = heads.has(key) ? heads.get(key) : -1; heads.set(key, i);
    }
  }
  // the cheapest way from each position to the end
  const cost = new Float64Array(n + 1), how = new Array(n + 1); cost[n] = 0;
  for (let i = n - 1; i >= r; i--) {
    let bc = Infinity, bh = null;
    let q = 1; while (i + q < n && q < 65 && w[i + q] === w[i]) q++;
    for (let l = 2; l <= q; l++) { const c = 3 + cost[i + l]; if (c < bc) { bc = c; bh = ['r', l]; } }
    if (best[i] && !noMatch) for (let l = 2; l <= best[i][0]; l++) { const c = 3 + cost[i + l]; if (c < bc) { bc = c; bh = ['m', l, best[i][1]]; } }
    for (let l = 1; l <= 127 && i + l <= n; l++) { const c = 1 + 2 * l + cost[i + l]; if (c < bc) { bc = c; bh = ['l', l]; } }
    cost[i] = bc; how[i] = bh;
  }
  const out = [n0 & 255, n0 >> 8];
  for (let i = r; i < n;) { const h = how[i];
    if (h[0] === 'l') { out.push(h[1] - 1); for (let k = 0; k < h[1]; k++) out.push(w[i + k] & 255, w[i + k] >> 8); i += h[1]; }
    else if (h[0] === 'r') { out.push(0x80 | (h[1] - 2), w[i] & 255, w[i] >> 8); i += h[1]; }
    else { const d = (h[2] + (h[2] > i - r ? (shift || 0) : 0)) & 0xFFFF; out.push(0xC0 | (h[1] - 2), d & 255, d >> 8); i += h[1]; } }
  const b = Buffer.from(out);
  if (!ref && !unpack(b).equals(buf)) throw new Error('lzw: round trip');
  if (ref && !unpack(b, ref, shift).equals(buf)) throw new Error('lzw: round trip (ref)');
  return b;
}
function unpack(b, ref, shift) {
  const r = ref ? ref.length >> 1 : 0, n = b[0] | (b[1] << 8), w = new Uint16Array(r + n); let i = 2, o = r;
  for (let k = 0; k < r; k++) w[k] = ref.readUInt16LE(k * 2);
  while (o < r + n) { const c = b[i++];
    if (c < 0x80) { for (let k = 0; k <= c; k++) { w[o++] = b[i] | (b[i + 1] << 8); i += 2; } }
    else if (c < 0xC0) { const v = b[i] | (b[i + 1] << 8); i += 2; for (let k = 0; k < (c & 0x3F) + 2; k++) w[o++] = v; }
    else { let d = b[i] | (b[i + 1] << 8); i += 2; if (ref && d >= 32768) d = (d - (shift || 0)) & 0xFFFF; for (let k = 0; k < (c & 0x3F) + 2; k++) { w[o] = w[o - d]; o++; } } }
  return Buffer.from(w.buffer, r * 2);
}
// the cycles the 6280 takes to unpack it (scenea.s sc_lzv: a literal's words by a block transfer 12 a word, a run's 24, a
// match's 26, and each item's own; the call's setting up)
function cost(b) {
  const n = b[0] | (b[1] << 8); let i = 2, o = 0, c = 140;
  while (o < n) { const k = b[i++];
    if (k < 0x80) { const m = k + 1; c += 160 + m * 12; i += m * 2; o += m; }
    else if (k < 0xC0) { const m = (k & 0x3F) + 2; c += 90 + m * 24; i += 2; o += m; }
    else { const m = (k & 0x3F) + 2; c += 150 + m * 26; i += 2; o += m; } }
  return c;
}
module.exports = { pack, unpack, cost };
