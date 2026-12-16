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
  const EPW = [sw(x => sn(x) + 0.45 * sn(2 * x) + 0.12 * sn(3 * x)), sw(x => sn(x) + 0.2 * sn(2 * x)), sw(sn)];
  const ROUND = [sw(x => sq(0.3)(x) * 0.7 + 0.5 * sn(x)), sw(x => sn(x) + 0.3 * sn(3 * x) + 0.15 * sn(2 * x))];
  const I = [], K = {};
  const add = (key, o) => { K[key] = I.length; I.push(Object.assign({ color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); };
  add('LEAD', { kind: 'sccwave', name: 'Hollow lead', layers: [
    Ly({ name: 'Soft', vol: M([9, 11, 12, 12, 12, 11, 11, 11, 10, 10, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 8), nw: ROUND, duty: M([0, 0, 1]), pit: vib(18, 1) }),
    Ly({ from: 112, name: 'Lift', vol: M([12, 13, 13, 12, 12, 12, 11, 11, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 8), nw: ROUND, duty: M([0, 0, 0, 1]), pit: vib(14, 1) }),
  ] });
  // the electric piano: held two-note voicings (third and seventh) with a slow tremolo, one note a channel (no 60 Hz spin)
  add('EP', { kind: 'sccwave', name: 'Tremolo EP', layers: [Ly({ vol: M([13, 12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 9, 9, 9, 8, 8, 7, 7, 7, 8, 8, 8, 7, 7, 6, 6, 6, 7, 7, 7, 6, 6], 20), nw: EPW, duty: M([0, 0, 0, 1, 1, 1, 1, 2]) })] });
  add('COUNTER', { kind: 'sccwave', name: 'Counter line', layers: [Ly({ vol: M([8, 9, 10, 10, 10, 9, 9, 9, 8, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 7), nw: EPW, duty: M([1, 1, 2]), pit: vib(20, 1) })] });
  add('BASS', { kind: 'sccwave', name: 'Thumb bass', layers: [Ly({ vol: M([15, 14, 13, 12, 12, 11, 11, 10, 10, 9]), nw: [sw(x => sn(x) + 0.5 * sn(2 * x) + 0.25 * sn(3 * x))] })] });
  add('PKICK', { kind: 'ay', name: 'PSG kick', layers: [Ly({ curve: 0.45, ay: 3, np: 24, vol: M([15, 15, 14, 12, 10, 8, 6, 4, 2, 0]), pit: M([64, -32, -32, -28, -24, -20, -16]), duty: M([3, 1]) })] });
  add('PSNARE', { kind: 'ay', name: 'PSG brush snare', layers: [Ly({ curve: 0.45, ay: 2, np: 6, vol: M([12, 12, 11, 10, 10, 9, 8, 8, 7, 6, 5, 4, 3, 2, 1, 0]) })] });
  add('PRIM', { kind: 'ay', name: 'PSG rim', layers: [Ly({ curve: 0.45, ay: 3, np: 2, vol: M([13, 8, 3, 0]), pit: M([0]), duty: M([3, 1]) })] });
  add('PTICK', { kind: 'ay', name: 'PSG tick', layers: [Ly({ curve: 0.45, ay: 2, np: 1, vol: M([10, 6, 3, 1, 0]) })] });
  add('PSHK', { kind: 'ay', name: 'PSG shaker', layers: [Ly({ curve: 0.45, ay: 2, np: 2, vol: M([6, 9, 10, 8, 5, 2, 0]) })] });
  add('PARP', { kind: 'ay', name: 'PSG arpeggio', layers: [Ly({ curve: 0.45, ay: 1, vol: M([12, 11, 9, 8, 6, 5, 4, 3, 2, 1, 0]) })] });

  // E minor, a laid-back half-time ≈ 100 BPM
  const S = Song({ name: 'silk', title: 'Silk Parallax', groove: [10, 8] });
  const A = 'Em9 | Am9 | D | Gmaj7 | Cmaj7 | Am9 | B7 | B7';
  S.chords(`Em9 | Am9 | Em9 | B7 | ${A} |
    Cmaj7 | Bm7 | Em9 | Em9 | Am9 | D | Gmaj7 | B7 |
    Am9 | D | Gmaj7 | B7 | ${A}`);
  const brk = b => b >= 20 && b < 24, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : 4);

  // SCC2 + SCC3: the EP, third and seventh held across the bar in a lazy rhythm (SCC2 leaves for the canon in the second part)
  const dyad = (b, grid, ids, v) => {
    const g = grid.replace(/\s+/g, '');
    for (let k = 0; k < 16; k++) {
      if (g[k] !== 'X' && g[k] !== 'x') continue;
      let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
      const c = chordOf(S.chordAt(b, k >= 8)); let r = c.pc; while (r < 52) r += 12;
      const sev = c.iv[3] != null && c.iv[3] < 12 ? c.iv[3] : 12, ts = [r + c.iv[1], r + sev];
      ids.forEach((id, j) => S.add(id, b * 16 + k, { s: 0, l, ps: [ts[ids.length === 1 ? 1 : j]], v: g[k] === 'X' ? v + 12 : v, slur: false, port: 0, gate: 0.95, pan: null }, { i: K.EP }));
    }
  };
  const COMP = ['X-------..x-----', '...x-----..x----', 'X-----x-------..', '..x-----X-------'];
  for (let b = 0; b < 32; b++) dyad(b, brk(b) ? 'X---------------' : b < 2 ? 'X---------------' : COMP[b % 4], sec(b) === 2 ? ['K3'] : ['K2', 'K3'], 96);

  // SCC4: the thumb bass with its ghost notes; SCC5 a soft octave pop on the same wave
  const bA = 'R/2 . /1 R/1? . /2 O/1? R/1 . /2 R/1 T/1 F/2 N/2', bB = 'R/3 R/1? . /2 F/2 . /2 O/1? R/1 B/2 R/2';
  for (let b = 2; b < 32; b++) S.line('K4', b, brk(b) ? (b % 2 ? 'R/6 . /2 F/4 N/4' : 'R/8 . /4 O/2 R/2') : b % 2 ? bB : bA, { i: K.BASS, v: 112, soft: 80, lo: 28 });
  for (let b = 4; b < 32; b++) if (!brk(b)) S.line('K5', b, '. /4 O/1 . /11', { i: K.BASS, v: 70, lo: 28 });

  // PSG: A1 half-time (the snare on three) with a rim; A2 ticks and a shaker; A3 a slow arpeggio in the intro and the break,
  // the lead doubled softly an octave up the last time round
  const D = { K: [K.PKICK, 36, 112], k: [K.PKICK, 36, 82], S: [K.PSNARE, 60, 104], s: [K.PSNARE, 60, 56], r: [K.PRIM, 48, 92] };
  for (let b = 4; b < 32; b++) {
    if (brk(b)) { if (b === 23) S.drums('A1', b, '........S.....ss', D); continue; }
    S.drums('A1', b, b % 4 === 3 ? 'K.....r.S..k..rs' : b % 2 ? 'K..k..r.S.....r.' : 'K.....r.S...k...', D);
  }
  const Hh = { t: [K.PTICK, 60, 60], T: [K.PTICK, 60, 88], h: [K.PSHK, 60, 74] };
  for (let b = 2; b < 32; b++) S.drums('A2', b, brk(b) ? 't...t...t...t...' : b < 4 ? 't.t.t.t.t.t.t.t.' : 'T.th.tT.T.th.tTt', Hh);
  pat(S, 'A3', 0, 4, { tones: (b, h) => tones(S.chordAt(b, h), 64, 5), ord: [0, 2, 4, 1, 3], mask: 'x..x..x.', vel: [96, 82, 88], i: K.PARP, l: [2] });
  pat(S, 'A3', 20, 24, { tones: (b, h) => tones(S.chordAt(b, h), 64, 5), ord: [0, 1, 2, 3, 4, 3, 2, 1], mask: 'x.x.', vel: [100, 84, 92, 86], i: K.PARP, l: [2] });

  // SCC1: the theme, with slides; in the second part SCC2 follows it in canon half a bar later, an octave down
  const TA = ['b4/3 d5/1 e5/2 g5/4 f#5/2 e5/2 d5/2', '^e5/6 c5/2 b4/2 c5/2 e5/4', 'f#5/3 e5/1 d5/2 ^a5/6 f#5/4', 'g5/2 f#5/2 d5/4 b4/8',
    'e5/3 g5/1 b5/4 a5/2 g5/2 e5/4', '^c6/6 b5/2 a5/4 e5/4', 'd#5/3 f#5/3 a5/2 b5/8', 'a5/2 f#5/2 d#5/4 b4/8'];
  const TB = ['g5/3 b5/3 c6/2! b5/4 g5/4', '^f#5/6 d5/2 a5/4 b5/4', 'g5/2 f#5/2 e5/4! b4/4 d5/4', 'e5/12 . /4',
    'c6/3 b5/3 a5/2 ^e6/8!', 'd6/6 a5/2 f#5/4 a5/4', 'b5/4 d6/4 ^f#6/8!', 'd#6/4 b5/4 f#5/8'];
  const LO = { i: K.LEAD, v: 104, acc: 120 };
  S.bars('K1', 4, TA, LO); S.bars('K1', 12, TB, LO); S.bars('K1', 24, TA, LO);
  S.echo('K1', 'K2', 12, 20, 8, { vs: 0.62, tr: -12, i: K.COUNTER });
  S.echo('K1', 'A3', 24, 32, 0, { vs: 0.5, tr: 12, i: K.PARP });
  S.done(32, 4, [[0, 'Haze', 4], [4, 'Silk', 0], [12, 'Canon', 1], [20, 'Hush', 6], [24, 'Return', 5]]);
  return { v: 1, av: 2, hw: 'msx', title: 'Silk Parallax', author: 'BIT8YTE', copyright: '', chips: { SCC: true, OPLL: false }, insts: I, samples: [], songs: [S.s] };
}

CS.DEMOS = CS.DEMOS || {};
(CS.DEMOS.msx = CS.DEMOS.msx || []).push({ id: 'silk', title: 'Silk Parallax', genre: 'demoscene', key: 'Em', chip: 'SCC + PSG', make: silkParallax });
})(typeof globalThis !== 'undefined' ? globalThis : this);
