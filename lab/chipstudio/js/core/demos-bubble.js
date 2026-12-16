/* BIT8YTE — the demo of the bubble-memory arcade board (CS.DEMOS.bubble): electronica in the line of Saitone and toriena
   (こあ 2026-12-16), like the other machines' demos, on the board's own sound: the K005289's two 4-bit wave channels
   (two jagged waves swapped every frame for the lead, a glass wave that stutters, a wave bass that jumps octaves), the
   first AY's noise drums, and the second AY behind its ≈ 4 kHz low pass (the song switches it in): the lead's echo and
   the chords as soft squares.
     BBL  DOMAIN WALL  chiptronica, D minor, ≈ 129 BPM: stuttering glass pings, the lead of two waves a frame each,
                       its echo a dulled square on the other chip, chord arpeggios under the filter, an octave bass.
   Written with the tools of js/core/demos.js (CS.demoSong, CS.demoCell) and demos-fc.js (CS.demoPat). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const Song = CS.demoSong, chordOf = CS.demoChord, pat = CS.demoPat, tones = CS.demoTones, cellLine = CS.demoCell;
function eset(list) { const I = [], K = {}; for (const [key, o] of list) { K[key] = I.length; I.push(Object.assign({ color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); } return { I, K }; }
const vib = (wait, depth) => { const d = depth || 1, c = [2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2].map(x => x * d); return M(Array(wait).fill(0).concat(c), wait); };
// a wave of 32 steps, 0-15, from f over one cycle (-1 … 1)
const W = f => Array.from({ length: 32 }, (_, i) => Math.max(0, Math.min(15, Math.round(7.5 + 7.5 * f((i + 0.5) / 32)))));
const SIN = x => Math.sin(2 * Math.PI * x);

/* =====================================================================================================================
   BBL 1. DOMAIN WALL — chiptronica, D minor, straight 16ths at ≈ 129 BPM (7 frames a 16th), mono.
   E1 pings, the lead, grains · E2 the wave bass · B1 kick · B2 snare, clap · B3 hats · B4 the lead's echo, stabs (under
   the low pass) · B5 the chord's arpeggio (under the low pass) · B6 high grains, a noise rise.
   ===================================================================================================================== */
function domainWall() {
  const STUT = [15, 15, 15, 0, 12, 12, 0, 9, 9, 0, 6, 0, 0];
  const glass = W(x => SIN(x) * 0.8 + SIN(2 * x) * 0.3 + SIN(3 * x) * 0.12), jagA = W(x => (1 - 2 * x) * 0.7 + (x < 0.5 ? 0.3 : -0.3)), jagB = W(x => (x < 0.375 ? 0.9 : -0.9) * 0.75 + SIN(2 * x) * 0.25);
  const tri = W(x => (x < 0.5 ? 4 * x - 1 : 3 - 4 * x)), sq = W(x => (x < 0.5 ? 1 : -1)), soft = W(x => SIN(x) * 0.85 + SIN(3 * x) * 0.15);
  const A = o => Ly(Object.assign({ curve: 0.4 }, o));
  const { I, K } = eset([
    // the lead: two jagged waves swapped every frame (the duty macro picks the bank), a late vibrato
    ['LEAD', { kind: 'kwave', name: 'Lead', layers: [Ly({ vol: M([15, 14, 14, 13, 13, 12, 12, 12, 11, 11, 11, 10, 10, 10, 10, 7, 4, 2, 0], 14, 15), nw: [jagA, jagB], duty: M([0, 1], 0), pit: vib(16, 1) }),
      Ly({ from: 116, name: 'Accent', vol: M([15, 15, 14, 14, 13, 13, 12, 12, 12, 11, 11, 11, 11, 7, 4, 2, 0], 12, 13), nw: [jagA, jagB], duty: M([0, 1], 0), arp: M([12, 0]), pit: vib(14, 1) })] }],
    ['PING', { kind: 'kwave', name: 'Stutter ping', layers: [Ly({ vol: M(STUT), nw: [glass] }), Ly({ from: 116, name: 'Flick', vol: M(STUT), nw: [glass], arp: M([12, 12, 0]) })] }],
    ['GRAIN', { kind: 'kwave', name: 'Octave grain', layers: [Ly({ vol: M([14, 12, 9, 6, 4, 2, 1, 0]), nw: [glass, soft], duty: M([0, 1], 0), arp: M([0, 12], 0) })] }],
    ['BASS', { kind: 'kwave', name: 'Wave bass', layers: [Ly({ vol: M([15, 15, 14, 13, 12, 10, 8, 6, 4, 2, 0]), nw: [tri, sq], duty: M([1, 0]) }),
      Ly({ from: 116, name: 'Blip', vol: M([15, 15, 14, 13, 12, 10, 8, 6, 4, 2, 0]), nw: [sq, tri], duty: M([0, 1]), arp: M([12, 0]) })] }],
    ['KICK', { kind: 'ay', name: 'PSG kick', layers: [A({ ay: 1, vol: M([15, 15, 14, 13, 12, 10, 8, 6, 4, 2, 0]), pit: M([96, -40, -32, -28, -24, -20, -16, -12]) })] }],
    ['SNARE', { kind: 'ay', name: 'PSG snare', layers: [A({ ay: 3, np: 7, vol: M([15, 13, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), pit: M([24, -16, -12]), duty: M([3, 2]) })] }],
    ['CLAP', { kind: 'ay', name: 'PSG clap', layers: [A({ ay: 2, np: 9, vol: M([14, 0, 13, 0, 12, 10, 8, 6, 5, 4, 3, 2, 1, 0]) })] }],
    ['HAT', { kind: 'ay', name: 'PSG hat', layers: [A({ ay: 2, np: 1, vol: M([12, 8, 5, 2, 0]) }), A({ from: 112, name: 'Open', ay: 2, np: 1, vol: M([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) })] }],
    ['ECHO', { kind: 'ay', name: 'Echo square', layers: [A({ ay: 1, vol: M([12, 12, 11, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 5, 3, 1, 0], 12, 13), pit: vib(16, 1) })] }],
    ['ARP', { kind: 'ay', name: 'Soft arp', layers: [A({ ay: 1, vol: M([13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) })] }],
    ['STAB', { kind: 'ay', name: 'Stutter stab', layers: [A({ ay: 1, vol: M(STUT) })] }],
    ['RISE', { kind: 'ay', name: 'Noise rise', layers: [A({ ay: 2, np: 3, vol: M([8, 11, 13, 15]) })] }],
  ]);
  const S = Song({ name: 'domain', title: 'Domain Wall', t16: 7 });
  const PR = 'Dm9 | Bbmaj7 | Fmaj7 | C6 | Gm9 | Bbmaj7 | Dm9 | Asus4 A7';
  S.chords(`Dm9 | Bbmaj7 | Gm9 | Asus4 A7 | ${PR} | ${PR} | Bbmaj7 | Bbmaj7 | Gm9 | Asus4 A7 | ${PR} | Dm9 | Bbmaj7 | Gm9 | Asus4 A7`);
  const BARS = 36, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  const fillBar = b => b === 11 || b === 19 || b === 31 || b === 35;
  const add = (id, t, p, v, i, l) => S.add(id, t, { s: 0, l: l || 1, ps: [p], v, slur: false, port: 0, gate: 1, pan: null }, { i });
  // ---- B1 / B2 / B3: the drums on the first AY. K kick · S snare · C clap · h hat · o open hat ----
  const drums = (b, grid) => {
    const g = grid.replace(/\s+/g, '');
    for (let k = 0; k < 16; k++) {
      const c = g[k];
      if (c === 'K') add('B1', b * 16 + k, 40, 120, K.KICK);
      else if (c === 'S') add('B2', b * 16 + k, 62, 112, K.SNARE);
      else if (c === 'C') add('B2', b * 16 + k, 62, 108, K.CLAP);
      else if (c === 'h' || c === 'o') add('B3', b * 16 + k, 90, c === 'o' ? 116 : (k % 4 === 2 ? 104 : 88), K.HAT);
    }
  };
  const DR = ['KhohShoKKhohSho.', 'KhohShoKhoKhSohK', 'KhohShoKKhohShoh', 'KhohShKoKhohSKoK'];
  const DC = ['KhohChoKKhohCho.', 'KhohChoKhoKhCohK', 'KhohChoKKhohChoh', 'KhohChKoKhohCKoK'];
  drums(0, '..h...h...h...h.'); drums(1, '..h...h...h..hhh'); drums(2, 'K.h...h.K.h...h.'); drums(3, 'K.h...h.K.h.SSSS');
  for (let b = 4; b < BARS; b++) {
    const s = sec(b);
    if (s === 3) { drums(b, b === 23 ? 'K...K...K.K.KCCC' : '..h.C.....h.C...'); continue; }
    drums(b, fillBar(b) ? 'KhohShoKK.S.SSSS' : (s === 4 || s === 5 ? DC : DR)[b % 4]);
  }
  // ---- E2: the wave bass, jumping octaves. R root · O octave · F fifth · N the next chord's root · - held ----
  const root = (b, h) => { let r = chordOf(S.chordAt(b, h)).pc; while (r < 33) r += 12; while (r >= 45) r -= 12; return r; };
  const bass = (b, grid, o) => {
    const g = grid.replace(/\s+/g, ''); o = o || {};
    for (let k = 0; k < 16; k++) {
      const c = g[k]; if (c === '.' || c === '-') continue;
      let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
      const h = k >= 8, r = root(b, h), n = root(b + 1, false);
      const p = { R: r, O: r + 12, F: r + 7, B: r + 10, N: n }[c.toUpperCase()]; if (p == null) continue;
      add('E2', b * 16 + k, p, c === c.toLowerCase() ? (o.v || 100) : (o.acc || 120), K.BASS, l);
    }
  };
  const BS = ['R.O.r.oRr.O.f.oR', 'R.o.R.O.r.OrF.oN', 'R.O.r.oRr.OBr.oO', 'R.o.R.OrR.O.f.oN'];
  bass(2, 'R-......R-...O..'); bass(3, 'R-..O...R-..O.oN');
  for (let b = 4; b < BARS; b++) {
    const s = sec(b);
    if (s === 3) { bass(b, b === 23 ? 'R.......R...R.oN' : 'R-......r-......', { v: 92 }); continue; }
    bass(b, fillBar(b) ? 'R.O.r.oRO.o.O.oN' : BS[b % 4]);
  }
  // ---- B5: the chord's arpeggio in 16ths, cycles of 7 against the bar (under the low pass) ----
  pat(S, 'B5', 0, 4, { tones: (b, h) => tones(S.chordAt(b, h), 62, 5), ord: [0, 2, 4, 1, 3], mask: 'x.x.x.x.', vel: [100, 88], i: K.ARP, l: [2] });
  pat(S, 'B5', 4, 20, { tones: (b, h) => tones(S.chordAt(b, h), 62, 6), ord: [0, 2, 4, 1, 3, 5, 2], mask: 'x.xx.x.', vel: [104, 90, 96], i: K.ARP, l: [1] });
  pat(S, 'B5', 24, 36, { tones: (b, h) => tones(S.chordAt(b, h), 64, 6), ord: [0, 3, 1, 4, 2, 5, 3], mask: 'x.xx.xx.x.x', vel: [104, 92, 98], i: K.ARP, l: [1] });
  // ---- E1: pings in cycles of 11, the lead in the Theme and the Return, octave grains in the Drift ----
  const ping = (a, b, mask, o) => pat(S, 'E1', a, b, Object.assign({ tones: (bar, h) => tones(S.chordAt(bar, h), 76, 6), ord: [0, 2, 4, 1, 3], oct: [0, 12, 0, 0, 12, 0], mask, vel: [100, 90, 118], i: K.PING, l: [1, 2, 1] }, o || {}));
  ping(0, 4, 'x.....x...x.....', { ord: [0, 2, 1, 3], oct: null, l: [2] });
  ping(4, 12, 'x.xX.x..x.x');
  const LD = ['a5/2 c6/2 d6/4 f6/1 e6/1 d6/2 a5/4', '. /2 f5/2 a5/2 d6/2 c6/6 a5/2', 'c6/2 a5/2 c6/4 e6/1 f6/1 c6/2 a5/4', '. /2 g5/2 a5/2 c6/2 e6/6 d6/2',
    'bb5/2 d6/2 f6/4 g6/1 f6/1 d6/2 bb5/4', '. /2 a5/2 bb5/2 d6/2 f6/6 d6/2', 'f6/2 e6/2 d6/4 c6/1 a5/1 g5/2 f5/4', '. /2 e5/2 g5/2 a5/2 c#6/4 e6/4'];
  S.bars('E1', 12, LD, { i: K.LEAD, v: 112, acc: 122 });
  S.echo('E1', 'B4', 12, 20, 3, { vs: 0.85, i: K.ECHO });
  cellLine(S, 'E1', 20, 24, 'x..x.x.', ['9', 'R+', '5+', '3+'], { lo: 74, i: K.GRAIN, v: 100, acc: 118 });
  pat(S, 'B4', 20, 24, { tones: (b, h) => tones(S.chordAt(b, h), 65, 4), ord: [0, 2, 1, 3], mask: 'X.......x...X...', vel: [118, 100], i: K.STAB, l: [4] });
  S.bars('E1', 24, LD.map((t, k) => (k === 7 ? '. /2 e5/2 g5/2 a5/2 c#6/2 e6/2 g6/2 a6/2' : t)), { i: K.LEAD, v: 112, acc: 124 });
  S.echo('E1', 'B4', 24, 32, 3, { vs: 0.85, i: K.ECHO });
  ping(32, 36, 'x.xX.x..x.x', { ord: [0, 3, 1, 4, 2], oct: [0, 12, 0, 12, 0, 0, 12] });
  pat(S, 'B4', 32, 36, { tones: (b, h) => tones(S.chordAt(b, h), 62, 4), ord: [0, 2, 1, 3], mask: 'X.....x...X.x...', vel: [116, 100], i: K.STAB, l: [2] });
  // ---- B6: high grains in cycles of 7 (fewer under the theme), a noise rise before the Return ----
  const grain = (a, b, mask, vel) => pat(S, 'B6', a, b, { tones: (bar, h) => tones(S.chordAt(bar, h), 81, 5), ord: [4, 2, 0, 3, 1], mask, vel, i: K.STAB, l: [1] });
  grain(4, 12, '..x..x.', [92, 80, 100]);
  grain(12, 20, '......x.....x...', [84, 76]);
  for (let k = 0; k < 16; k++) add('B6', 23 * 16 + k, 48 + k * 2, 52 + k * 4, K.RISE);
  grain(24, 32, '.x..x..', [90, 78, 98]);
  const song = S.done(BARS, 4, [[0, 'Domain', 4], [4, 'Grid', 0], [12, 'Theme', 1], [20, 'Drift', 6], [24, 'Return', 5], [32, 'Wall', 3]]);
  song.tracks.E1.mix = 84; song.tracks.E2.mix = 72;   // (the kit and the second AY in front of the wave chip's full scale)
  song.bflt = 1;   // the second AY (the echo, the arpeggio, the stabs) behind its low pass
  return { v: 1, av: 2, hw: 'bubble', title: 'Domain Wall', author: 'BIT8YTE', copyright: '', chips: { K005289: true }, master: 135, insts: I, samples: [], songs: [song] };
}

CS.DEMOS = CS.DEMOS || {};
CS.DEMOS.bubble = [{ id: 'domain', title: 'Domain Wall', genre: 'chiptronica', key: 'Dm', chip: 'K005289', make: domainWall }];
})(typeof globalThis !== 'undefined' ? globalThis : this);
