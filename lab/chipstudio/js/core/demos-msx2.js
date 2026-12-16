/* BIT8YTE — the MSX's fourth demo: SILK PARALLAX, the SCC cartridge with the PSG. Demoscene chiptune, D major, swung 16ths
   ≈ 112 BPM (こあ 2026-12-16: "Radix-like" — his calmer, groovy tunes, as Vector Bloom on the PC Engine).
   SCC1 a round lead that slides and sings with a late vibrato; SCC2 its echo a dotted eighth later a few cents sharp (the
   MSX is mono: the echo is in time, not in space), in the last part a third below; SCC3 the chords — now spun softly at
   60 Hz in rootless voicings, now handed to an arpeggiator (single notes up, down, skipping, in 32nd flourishes), now a
   slow spin that swells; SCC4 the bass, SCC5 its octave ghost on the same wave (the two read one wave memory).
   PSG: the kick and snare (tone and noise), ticks and an open hat, a soft square answering the arpeggiator.
   Written with the tools of js/core/demos.js (CS.demoSong) and js/core/demos-fc.js (CS.demoPat). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const Song = CS.demoSong, chordOf = CS.demoChord, pat = CS.demoPat, tones = CS.demoTones;
const vib = (wait, depth) => { const d = depth || 1, c = [2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2].map(x => x * d); return M(Array(wait).fill(0).concat(c), wait); };
const sn = x => Math.sin(2 * Math.PI * x);
const nz = f => { let m = 0; for (let i = 0; i < 64; i++) m = Math.max(m, Math.abs(f(i / 64))); return x => f(x) / (m || 1); };
const sw = f => { const g = nz(f); return Array.from({ length: 32 }, (_, i) => Math.max(0, Math.min(255, Math.round(127.5 + 127.5 * g(i / 32))))); };
const sq = d => x => (x < d ? 1 : -1);

function silkParallax() {
  const ROUND = [sw(x => sq(0.25)(x) * 0.8 + 0.4 * sn(x)), sw(x => sq(0.35)(x) * 0.6 + 0.6 * sn(x)), sw(x => sn(x) + 0.3 * sn(3 * x) + 0.12 * sn(2 * x))];
  const GLASS = [sw(sq(0.125)), sw(x => sq(0.25)(x) * 0.9 + 0.1 * sn(x)), sw(x => sq(0.33)(x) * 0.8 + 0.35 * sn(2 * x)), sw(x => sn(x) + 0.35 * sn(2 * x) + 0.2 * sn(4 * x))];
  const I = [], K = {};
  const add = (key, o) => { K[key] = I.length; I.push(Object.assign({ color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); };
  add('LEAD', { kind: 'sccwave', name: 'Round lead', layers: [
    Ly({ name: 'Soft', vol: M([8, 10, 11, 12, 12, 12, 11, 11, 11, 10, 10, 10, 9], -1, 9), nw: ROUND, duty: M([0, 1, 1, 2]), pit: vib(24, 1) }),
    Ly({ from: 112, name: 'Lift', vol: M([12, 13, 13, 13, 12, 12, 12, 11, 11, 11, 10], -1, 9), nw: ROUND, duty: M([0, 0, 1, 1, 2]), pit: vib(20, 1) }),
  ] });
  add('CHORD', { kind: 'sccwave', name: 'Glass 60 Hz chord', layers: [
    Ly({ name: 'Ring', vol: M([8, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3]), nw: GLASS, duty: M([2, 2, 3, 3, 3, 3, 2, 2, 3, 3], 2), cspd: 1, cdir: 2 }),
    Ly({ from: 100, name: 'Bright', vol: M([10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4]), nw: GLASS, duty: M([1, 2, 2, 3, 3, 3, 2, 2, 3, 3], 2), cspd: 1, cdir: 2 }),
  ] });
  add('SWELL', { kind: 'sccwave', name: 'Slow-spin chord', layers: [Ly({ vol: M([4, 6, 8, 9, 10, 10, 11, 11, 11, 10], -1, 9), nw: GLASS, duty: M([3, 3, 2, 2, 1, 1, 2, 2], 0), cspd: 3, pit: vib(24, 1) })] });
  add('ARP', { kind: 'sccwave', name: 'Arpeggiator', layers: [
    Ly({ name: 'Pluck', vol: M([13, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: GLASS, duty: M([0, 1, 2, 3]) }),
    Ly({ from: 108, name: 'Accent', vol: M([15, 14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: GLASS, duty: M([0, 0, 1, 2, 3]) }),
  ] });
  add('BASS', { kind: 'sccwave', name: 'Round bass', layers: [Ly({ vol: M([15, 15, 14, 14, 13, 13, 12, 12, 11]), nw: [sw(x => sn(x) + 0.4 * sn(2 * x) + 0.15 * sn(3 * x))] })] });
  add('PKICK', { kind: 'ay', name: 'PSG kick', layers: [Ly({ curve: 0.45, ay: 3, np: 24, vol: M([15, 15, 14, 12, 10, 8, 6, 4, 2, 0]), pit: M([64, -32, -32, -28, -24, -20, -16]), duty: M([3, 1]) })] });
  add('PSNARE', { kind: 'ay', name: 'PSG snare', layers: [Ly({ curve: 0.45, ay: 3, np: 8, vol: M([13, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), pit: M([24, -16, -12]), duty: M([3, 2]) })] });
  add('PTICK', { kind: 'ay', name: 'PSG tick', layers: [Ly({ curve: 0.45, ay: 2, np: 1, vol: M([11, 7, 4, 2, 0]) })] });
  add('POHAT', { kind: 'ay', name: 'PSG open hat', layers: [Ly({ curve: 0.45, ay: 2, np: 1, vol: M([11, 10, 10, 9, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) })] });
  add('PANS', { kind: 'ay', name: 'PSG answer', layers: [Ly({ curve: 0.45, ay: 1, vol: M([13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), pit: vib(10, 1) })] });

  const S = Song({ name: 'silk', title: 'Silk Parallax', groove: [9, 7] });
  const A = 'Gmaj7 | F#m7 | Em9 | Asus4 A | Gmaj7 | F#m7 | Bm9 | Em9 A';
  S.chords(`Gmaj7 | F#m7 | Em9 | Asus4 A | ${A} |
    Bm9 | Gmaj7 | Em9 | F#m7 | Bm9 | Gmaj7 | Cmaj7 | Asus4 A |
    Gmaj7 | F#m7 | Em9 | Asus4 A | ${A}`);

  // SCC3: the chords. Voiced stabs (third, seventh, ninth, the fifth above), the arpeggiator, the swells
  const voiced = (b, grid, o) => {
    const g = grid.replace(/\s+/g, '');
    for (let k = 0; k < 16; k++) {
      if (g[k] !== 'X' && g[k] !== 'x') continue;
      let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
      const c = chordOf(S.chordAt(b, k >= 8)); let r = c.pc; while (r < 54) r += 12;
      const sev = c.iv[3] != null && c.iv[3] < 12 ? c.iv[3] : 12;
      S.add('K3', b * 16 + k, { s: 0, l, ps: [r + c.iv[1], r + sev, r + 14, r + c.iv[2] + 12], v: g[k] === 'X' ? o.acc : o.v, slur: false, port: 0, gate: o.gate || 1, pan: null }, { i: o.i });
    }
  };
  // the arpeggiator: chord tones from low to high (R 5 9 3+ 7+ 9+ …), read in an order, over a rhythm
  const arpT = (b, h) => { const c = chordOf(S.chordAt(b, h)); let r = c.pc; while (r < 54) r += 12; const sev = c.iv[3] != null && c.iv[3] < 12 ? c.iv[3] : 12;
    return [r, r + c.iv[2], r + 14, r + 12 + c.iv[1], r + 12 + sev, r + 26, r + 24 + c.iv[2]]; };
  const UP = [0, 1, 2, 3, 4, 5], DOWN = [5, 4, 3, 2, 1, 0], SKIP = [0, 2, 1, 3, 2, 4, 3, 5], WAVE = [0, 1, 2, 3, 4, 3, 2, 1];
  const arp = (a, b, mask, ord, o) => pat(S, 'K3', a, b, Object.assign({ tones: arpT, ord, mask, vel: [104, 88, 94, 86], i: K.ARP, l: [1] }, o));
  const arp32 = (b, ord, v, from) => { const T0 = arpT(b, false), T1 = arpT(b, true); for (let j = (from || 0) * 2; j < 32; j++) { const T = j < 16 ? T0 : T1; S.add('K3', b * 16 + j / 2, { s: 0, l: 0.5, ps: [T[ord[j % ord.length]]], v: v - (j % 4 ? 14 : 0), slur: false, port: 0, gate: 1, pan: null }, { i: K.ARP }); } };
  const STAB = ['X-..x-...x-.x-..', '..x-..x-.x-..x-.'];
  arp(0, 2, 'x..x..x.x.x..x..', [1, 4, 2, 5, 2, 4], { vel: [84, 70, 76] });                        // Haze: a slow phrase
  arp(2, 4, 'x.x.xxx.x.x.xx.x', UP, { vel: [94, 78, 84] });                                            // the arpeggiator wakes
  for (let b = 4; b < 12; b++) {
    if (b === 7) arp(7, 8, 'xxxxxxxxxxxx....', DOWN);
    else if (b === 11) { arp(11, 12, 'xxxxxxxx........', UP); arp32(11, WAVE, 108, 8); }
    else voiced(b, STAB[b % 2], { i: K.CHORD, v: 86, acc: 104, gate: 0.85 });
  }
  arp(12, 15, 'x', UP, { vel: [110, 90, 98, 88] }); voiced(15, 'X---------------', { i: K.SWELL, v: 108, acc: 112 });
  arp(16, 18, 'xx.xx.xx', SKIP, { vel: [110, 90, 98, 88] }); voiced(18, 'x-x-..x-.x-.X-..', { i: K.CHORD, v: 90, acc: 106, gate: 0.85 });
  voiced(19, 'X-------x-------', { i: K.SWELL, v: 108, acc: 112 });
  arp(20, 24, 'x.....x...x.....', [1, 3, 2, 4], { vel: [86, 74, 80] });                               // Hush: a few notes, far apart
  for (let b = 24; b < 32; b++) {
    const ph = Math.floor((b - 24) / 2);
    if (b === 31) arp32(31, DOWN, 112);
    else if (b === 30) arp(30, 31, 'x', WAVE, { vel: [112, 92, 100, 90] });
    else if (ph % 2) arp(b, b + 1, b % 2 ? 'x.xx.xx.x.xx.x..' : 'xx.xx.xx', b % 2 ? DOWN : SKIP, { vel: [108, 90, 96, 88] });
    else voiced(b, STAB[b % 2], { i: K.CHORD, v: 88, acc: 106, gate: 0.85 });
  }

  // SCC4: the bass, walking and sliding; SCC5: its octave ghost on the off-beats (the same wave)
  const bA = 'R/3 . /1 R/2 O/1 R/1 . /2 F/2 B/2 N/2?', bB = 'R/3 . /1 R/1 . /1 ^O/2 . /2 R/2 T/2 -/2?';
  for (let b = 2; b < 32; b++) S.line('K4', b, b >= 20 && b < 24 ? (b % 2 ? 'R/12 F/4' : 'R/16') : b % 2 ? bB : bA, { i: K.BASS, v: 112, soft: 88, lo: 31 });
  for (let b = 4; b < 32; b++) if (b < 20 || b >= 24) S.line('K5', b, b % 2 ? '. /6 O/1 . /5 O/1 . /3' : '. /2 O/1 . /7 O/1 . /5', { i: K.BASS, v: 72, lo: 31 });

  // PSG: A1 the kick and snare, A2 ticks and an open hat, A3 a soft square answering
  const D = { K: [K.PKICK, 36, 112], k: [K.PKICK, 36, 84], S: [K.PSNARE, 60, 104], s: [K.PSNARE, 60, 60] };
  for (let b = 4; b < 32; b++) {
    if (b >= 20 && b < 23) continue;
    S.drums('A1', b, b === 23 ? '........S...SsSS' : b % 4 === 3 ? 'K.....K.S..k..Ss' : b % 2 ? 'K..k..K.S.....k.' : 'K.....K.S.......', D);
  }
  const H = { t: [K.PTICK, 60, 64], T: [K.PTICK, 60, 92], O: [K.POHAT, 60, 84] };
  for (let b = 2; b < 32; b++) S.drums('A2', b, b >= 20 && b < 24 ? 't..T..t.t..T..t.' : b % 4 === 3 ? 't.Tt.tT.tOTt.tTt' : 't.Tt.tT.t.Tt.tT.', H);
  const ans = { tones: (b, h) => tones(S.chordAt(b, h), 74, 4), i: K.PANS, l: [2] };
  pat(S, 'A3', 12, 20, Object.assign({ ord: [3, 1, 2, 0, 2], mask: '..x....x..x.....', vel: [96, 84, 90] }, ans));
  pat(S, 'A3', 20, 24, Object.assign({ ord: [0, 2, 3, 1], mask: '......x.........', vel: [92, 80], l: [6] }, { tones: ans.tones, i: K.PANS }));
  pat(S, 'A3', 24, 32, Object.assign({ ord: [0, 3, 1, 2, 3], mask: '..x....x.x......', vel: [100, 86, 92] }, ans));

  // SCC1: the theme; SCC2 its echo (sharp), and a third below the last time
  const TA = ['. /2 d5/2 f#5/2 b5/6 a5/2 f#5/2', 'a5/6 e5/2 f#5/2 a5/4 c#6/2', 'b5/3 g5/3 e5/2 f#5/8', '. /2 e5/2 d5/4 c#5/6 e5/2',
    '. /2 d5/2 f#5/2 b5/4 d6/2 c#6/2 b5/2', 'c#6/6 a5/2 ^e6/4 c#6/4', 'd6/3 c#6/3 b5/2 f#5/8', 'g5/4 f#5/2 e5/2 ~c#5/8'];
  const TB = ['f#5/2 a5/2 b5/4! a5/2 f#5/2 d5/4', 'b5/6 a5/2 f#5/4 d5/4', 'g5/2 b5/2 ^d6/4! c#6/2 b5/2 g5/4', 'a5/6 f#5/2 e5/4 c#5/4',
    'f#5/2 a5/2 b5/4! c#6/2 d6/2 f#6/4', 'f#6/6 d6/2 b5/4 g5/4', 'e6/4 c6/4 g5/8', 'd6/4 e6/4 c#6/8'];
  const LO = { i: K.LEAD, v: 104, acc: 120 };
  S.bars('K1', 4, TA, LO); S.bars('K1', 12, TB, LO); S.bars('K1', 24, TA, LO);
  S.echo('K1', 'K2', 4, 20, 3, { vs: 0.45, fx: { fine: 3 }, spill: 3 });
  S.harm('K1', 'K2', 24, 32, [2, 4, 6, 7, 9, 11, 1], -2, { vs: 0.6 });
  for (const e of S.raw.K2) if (e.s >= 24 * 16) e.fx = { fine: 3 };
  S.done(32, 4, [[0, 'Haze', 4], [4, 'Silk', 0], [12, 'Parallax', 1], [20, 'Hush', 6], [24, 'Return', 5]]);
  return { v: 1, av: 2, hw: 'msx', title: 'Silk Parallax', author: 'BIT8YTE', copyright: '', chips: { SCC: true, OPLL: false }, insts: I, samples: [], songs: [S.s] };
}

CS.DEMOS = CS.DEMOS || {};
(CS.DEMOS.msx = CS.DEMOS.msx || []).push({ id: 'silk', title: 'Silk Parallax', genre: 'demoscene', key: 'D', chip: 'SCC + PSG', make: silkParallax });
})(typeof globalThis !== 'undefined' ? globalThis : this);
