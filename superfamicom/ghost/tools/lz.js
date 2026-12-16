// GHOST TRAIN (SFC): our own LZ for data unpacked once at a screen's start (src/lz.s LzUnpack → WRAM $7F8000, then DMA).
// The format (claude/sfc-ghost-spec.md §18): u16 the unpacked length, then groups of a flag byte (bit 0 first:
// 0 a literal byte, 1 a match) and its 8 items. A match: b0 = n << 4 | hi with n = 1..15 → length n + 2 (3..17),
// distance ((hi << 8) | b1) + 1 (1..4096); n = 0 → a long one: hi = 0..14 → length hi + 3, hi = 15 → a byte e,
// length e + 18 (18..273); then the distance − 1 as a word (1..65536). The unpacker stops at the length.
// Optimal parse (cost in bits: literal 9, short 17, long 25 / 33).
const LZMAX = 0x6000;   // the unpacking buffer (24 KB: $7F8000-$7FDFFF)

function pack(buf) {
  const n = buf.length;
  if (n > LZMAX) throw new Error('lz: over ' + LZMAX + ': ' + n);
  const cost = new Float64Array(n + 1).fill(Infinity), how = new Array(n);
  cost[n] = 0;
  const head = new Map(), prev = new Int32Array(n).fill(-1);
  for (let i = 0; i + 2 < n; i++) { const k = buf[i] | (buf[i + 1] << 8) | (buf[i + 2] << 16); if (head.has(k)) prev[i] = head.get(k); head.set(k, i); }
  for (let i = n - 1; i >= 0; i--) {
    cost[i] = 9 + cost[i + 1]; how[i] = null;
    let j = prev[i], t = 0, done = 2;   // (nearest first: a farther match costs no less for the same length)
    while (j >= 0 && t++ < 512 && done < 273) {
      const d = i - j; if (d > 65536) break;
      let l = 0; while (i + l < n && l < 273 && buf[j + l] === buf[i + l]) l++;
      for (let q = done + 1; q <= l; q++) {
        const c = (d <= 4096 && q <= 17 ? 17 : q <= 17 ? 25 : 33) + cost[i + q];
        if (c < cost[i]) { cost[i] = c; how[i] = [q, d]; }
      }
      if (l > done) done = l;
      j = prev[j];
    }
  }
  const out = [n & 255, n >> 8];
  let i = 0, fpos = -1, bit = 8;
  while (i < n) {
    if (bit === 8) { fpos = out.length; out.push(0); bit = 0; }
    const h = how[i];
    if (!h) { out.push(buf[i]); i++; }
    else {
      out[fpos] |= 1 << bit;
      const [q, d] = h;
      if (d <= 4096 && q <= 17) out.push(((q - 2) << 4) | ((d - 1) >> 8), (d - 1) & 255);
      else { if (q <= 17) out.push(q - 3); else out.push(15, q - 18); out.push((d - 1) & 255, (d - 1) >> 8); }
      i += q;
    }
    bit++;
  }
  const r = Buffer.from(out);
  if (Buffer.compare(unpack(r), buf)) throw new Error('lz: round trip');
  return r;
}

function unpack(z) {
  const n = z[0] | (z[1] << 8), o = Buffer.alloc(n);
  let p = 2, x = 0;
  while (x < n) {
    const f = z[p++];
    for (let b = 0; b < 8 && x < n; b++) {
      if (!(f & (1 << b))) { o[x++] = z[p++]; continue; }
      const b0 = z[p++]; let len, d;
      if (b0 >> 4) { len = (b0 >> 4) + 2; d = (((b0 & 15) << 8) | z[p++]) + 1; }
      else { const L = b0 & 15; len = L < 15 ? L + 3 : z[p++] + 18; d = (z[p] | (z[p + 1] << 8)) + 1; p += 2; }
      for (let k = 0; k < len; k++, x++) o[x] = o[x - d];
    }
  }
  return o;
}

module.exports = { pack, unpack, LZMAX };
