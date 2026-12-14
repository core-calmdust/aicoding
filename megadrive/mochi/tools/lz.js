// PETTANTAN! (Mega Drive): the word LZ the 68000 unpacks with lz_dec (src/sel68k.s). Used by tools/modesel.js (the
// mode select's tiles) and tools/gfx.js (each stage's backdrop tiles, unpacked by play_screen).
'use strict';
// word LZ (src/sel68k.s lz_dec): a flag word for 16 items, 1 = a literal word, 0 = a word: offset - 1 (12 bits, in
// words) << 4 | length - 2 (2..17 words)
function lz(words, win) {
  win = win || 4096;
  const out = [], n = words.length, head = new Map(), chains = new Int32Array(n).fill(-1); let i = 0;
  const key = p => words[p] * 65536 + words[p + 1];
  const ins = p => { if (p + 1 >= n) return; const k = key(p); const h = head.get(k); chains[p] = h == null ? -1 : h; head.set(k, p); };
  while (i < n) {
    const fpos = out.length; out.push(0); let flags = 0;
    for (let b = 0; b < 16 && i < n; b++) {
      let bl = 0, bo = 0;
      if (i + 1 < n) { let p = head.get(key(i)), tries = 0; while (p != null && p >= 0 && i - p <= win && tries++ < 512) { let l = 0; while (l < 17 && i + l < n && words[p + l] === words[i + l]) l++; if (l > bl) { bl = l; bo = i - p; if (l === 17) break; } p = chains[p]; } }
      if (bl >= 2) { out.push(((bo - 1) << 4) | (bl - 2)); for (let q = 0; q < bl; q++) ins(i + q); i += bl; }
      else { flags |= 0x8000 >> b; out.push(words[i]); ins(i); i++; }
    }
    out[fpos] = flags;
  }
  return out;
}
module.exports = { lz };
