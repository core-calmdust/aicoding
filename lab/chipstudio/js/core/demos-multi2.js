/* BIT8YTE — more demos for the stack (CS.DEMOS.multi, after js/core/demos-multi.js), in the line of Saitone and
   toriena (こあ 2026-12-16: electronica, not game music). Taken from こあ's own edits (Micro Signal, Copper Rain): straight
   16ths, harmony that moves slowly, short bright sparkle high up, waves that are jagged or change every frame,
   envelopes that stutter inside the note, a tight bass jumping octaves; every part its own set of voices.
     GB × 2       POCKET STATIC   chiptune electronica, F♯ minor, 150 BPM: two Game Boys, LSDJ-like — a wave kick, a
                                  pulse hook that bounces and flutters, its echo ping-ponging on the other machine,
                                  chords spun at 60 Hz, glitter cells of five and seven 16ths, stutter breaks, a
                                  double-time Overload.
     FC + PCE     SUGAR TILES     glitch pop, D minor / F, 128 BPM: the PC Engine's jagged cut stabs, pings and grains,
                                  a sine bass; the VRC6 a toy lead (its echo on the 2A03) and tiles stepping through
                                  its eight duties; the saw's zaps; a kick on the wave, the triangle and the DPCM.
     FC+GB+SCC    CLOUD LATTICE   IDM, C♯ minor, ≈ 138 BPM: the SCC's tiles morphing every frame, glass and a slap
                                  bass; the N163's vocal chops and a sung hook (its echo on the GB's wave, at the return
                                  a third below on the 2A03), GB glitter ping-ponging left and right, a broken beat.
   Written with the tools of js/core/demos.js (CS.demoSong, CS.demoCell) and js/core/demos-fc.js (CS.demoPat). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const Song = CS.demoSong, chordOf = CS.demoChord, pat = CS.demoPat, tones = CS.demoTones, cellLine = CS.demoCell;
function eset(list) { const I = [], K = {}; for (const [key, o] of list) { K[key] = I.length; I.push(Object.assign({ color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); } return { I, K }; }
const SIN = x => Math.sin(2 * Math.PI * x);
const norm = f => { let m = 0; for (let i = 0; i < 64; i++) m = Math.max(m, Math.abs(f(i / 64))); return x => f(x) / (m || 1); };
const wave = (n, top, f) => { const g = norm(f); return Array.from({ length: n }, (_, i) => Math.max(0, Math.min(top, Math.round(top / 2 + top / 2 * g(i / n))))); };
const pcw = f => wave(32, 31, f), scw = f => wave(32, 255, f), nw = f => wave(32, 15, f), gbw = f => wave(32, 15, f);
const resSaw = (K, q) => x => { let s = 0; for (let k = 1; k <= K; k++) s += SIN(k * x) / k * (k === K ? q : 1); return s; };
// a jagged wave: a shape with a seeded jitter (the grit of こあ's cut stab), the same every time it is made
const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const jag = (n, top, f, amt, seed) => { const r = rng(seed), g = norm(f); return Array.from({ length: n }, (_, i) => Math.max(0, Math.min(top, Math.round(top / 2 + top / 2 * (g(i / n) * (1 - amt) + (r() * 2 - 1) * amt))))); };
const vib = (wait, depth) => { const d = depth || 1, c = [2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2].map(x => x * d); return M(Array(wait).fill(0).concat(c), wait); };
const project = (title, I, song, units, samples) => ({ v: 1, av: 2, hw: 'multi', title, author: 'BIT8YTE', copyright: '', chips: {}, insts: I, samples: samples || [], songs: [song], units });
const note = (S, id, at, p, v, i, l, pan, fx) => S.add(id, at, { s: 0, l: l || 1, ps: [p], v, slur: false, port: 0, gate: 1, pan: pan == null ? null : pan, fx }, { i });
// the chord's colour (3rd, 7th — a 6th chord's 6th, a sus or triad a flat 7th — and 9th) over the root at or above lo
const colour = (S, b, h, lo) => { const c = chordOf(S.chordAt(b, h)); let r = c.pc; while (r < lo) r += 12; const sev = c.iv[3] != null && c.iv[3] < 12 ? c.iv[3] : 10; return [r + c.iv[1], r + sev, r + 14]; };
// a grid of voiced chords (X accent, x hit, - held on) on one channel: a chord instrument spins it (cspd)
const voiced = (S, id, b, grid, o) => {
  const g = grid.replace(/\s+/g, '');
  for (let k = 0; k < 16; k++) {
    if (g[k] !== 'X' && g[k] !== 'x') continue;
    let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
    S.add(id, b * 16 + k, { s: 0, l, ps: colour(S, b, k >= 8, o.lo || 62), v: (g[k] === 'X' ? o.acc : o.v) * (o.fade || 1), slur: false, port: 0, gate: o.gate || 1, pan: o.pan == null ? null : o.pan, fx: o.fx }, { i: o.i });
  }
};
const panAll = (S, id, f) => { for (const e of S.raw[id] || []) if (e.pan == null) e.pan = f(e); };

/* =====================================================================================================================
   1. POCKET STATIC — GB × 2. Chiptune electronica in toriena's line, F♯ minor, straight 16ths at 150 BPM.
   The first machine: the hook (G1), the chords (G2, left), the wave kick (GW), the hats (GN).
   The second: the hook's echo ping-ponging (G1_2), glitter cells (G2_2, right), the bass (GW_2), snares and glitches (GN_2).
   ===================================================================================================================== */
function pocketStatic() {
  const { I, K } = eset([
    // the hook: a pluck that flutters back up once before it fades, the width bouncing, a late quick vibrato
    ['HOOK', { kind: 'pulse', name: 'Bounce hook', layers: [
      Ly({ name: 'Bounce', vol: M([15, 12, 14, 12, 11, 10, 10, 9, 9, 8, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 10), duty: M([2, 2, 1, 1, 2, 2, 1, 1, 2], 1), pit: vib(10, 1) }),
      Ly({ from: 118, name: 'Bite', vol: M([15, 15, 13, 15, 13, 12, 11, 11, 10, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 11), duty: M([3, 2, 2, 1, 1, 2], 2), arp: M([12, 0]), pit: vib(8, 1) }),
    ] }],
    ['ECHO', { kind: 'pulse', name: 'Ping-pong echo', layers: [Ly({ vol: M([9, 7, 8, 7, 6, 6, 5, 5, 4, 3, 2, 1, 0], -1, 7), duty: M([1, 1, 0]), pit: vib(12, 1) })] }],
    ['RUN', { kind: 'pulse', name: 'Run', layers: [Ly({ vol: M([14, 11, 12, 9, 7, 5, 3, 1, 0]), duty: M([2, 1, 0, 1]) })] }],
    // chords spun at 60 Hz, the envelope stuttering (a flam inside every stab)
    ['SPIN', { kind: 'pulse', name: '60 Hz chord', layers: [Ly({ vol: M([13, 11, 6, 12, 10, 8, 9, 7, 5, 6, 4, 2, 3, 1, 0]), duty: M([2, 2, 1, 1], 0), cspd: 1, cdir: 2 })] }],
    ['GLIT', { kind: 'pulse', name: 'Glitter', layers: [Ly({ vol: M([12, 5, 9, 4, 7, 3, 4, 1, 2, 0]), duty: M([0, 1, 2, 3], 0) })] }],
    ['KICK', { kind: 'gbwave', name: 'Wave kick', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 11, 11, 7, 7, 4, 0]), nw: [gbw(x => SIN(x) + 0.15 * SIN(2 * x))], pit: M([160, -64, -40, -32, -24, -20, -16, -12, -12, -8]) })] }],
    ['BASS', { kind: 'gbwave', name: 'Square bass', layers: [
      Ly({ name: 'Pluck', vol: M([15, 15, 15, 15, 11, 11, 11, 7, 7, 4, 0]), nw: [gbw(x => (x < 0.3 ? 1 : -1) + 0.3 * SIN(x))] }),
      Ly({ from: 116, name: 'Punch', vol: M([15, 15, 15, 15, 15, 11, 11, 11, 7, 7, 4, 0]), nw: [gbw(x => (x < 0.45 ? 1 : -1) + 0.25 * SIN(2 * x))], pit: M([48, -16, -16, -16]) }),
    ] }],
    ['WLEAD', { kind: 'gbwave', name: 'Wave lead', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 11, 11, 11, 11, 7, 7, 7, 4, 4, 0], -1, 9), nw: [gbw(x => SIN(x) + 0.5 * SIN(2 * x) + 0.2 * SIN(3 * x))], pit: vib(14, 1) })] }],
    ['HAT', { kind: 'noise', name: 'Hat', layers: [Ly({ vol: M([13, 6, 3, 1, 0]) })] }],
    ['OHAT', { kind: 'noise', name: 'Open hat', layers: [Ly({ vol: M([12, 11, 10, 9, 8, 6, 5, 4, 3, 2, 1, 0]) })] }],
    ['TICK', { kind: 'noise', name: 'Tick', layers: [Ly({ vol: M([11, 3, 0]), duty: M([1]) })] }],
    ['SNARE', { kind: 'noise', name: 'Snare', layers: [Ly({ vol: M([15, 13, 6, 12, 10, 9, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([4, 2, 0, 0, 1, 1, 2]) })] }],
    ['ZIP', { kind: 'noise', name: 'Zip', layers: [Ly({ vol: M([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6]) })] }],
  ]);
  const S = Song({ name: 'pocket', title: 'Pocket Static', t16: 6 });
  const P = 'F#m9 | Dmaj7 | E6 | C#m7 | F#m9 | Dmaj7 | Bm9 | C#sus4 C#7';
  S.chords(`F#m9 | F#m9 | Dmaj7 | C#sus4 C#7 | ${P} | ${P} | Dmaj7 | Dmaj7 | Bm9 | C#sus4 C#7 | ${P} | Dmaj7 | E6 | F#m9 | C#sus4 C#7 | F#m9 | Dmaj7 | F#m9 | F#m9`);
  const BARS = 40, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : b < 36 ? 5 : 6);
  // the hook (G1): bouncing 16ths, octave leaps, a slide into the long notes
  const HK = ['c#6/1 . /1 e6/1 f#6/2 e6/1 c#6/1 . /1 a5/1 b5/1 c#6/2 e6/2 g#6/2', 'a6/2 f#6/1 . /1 e6/1 c#6/1 . /2 d6/1 e6/1 f#6/2 ^a6/4',
    'g#6/1 . /1 e6/1 b5/2 c#6/1 e6/1 . /1 g#6/1 . /1 b6/2 g#6/1 e6/1 c#6/2', 'e6/3 c#6/1 . /2 b5/1 c#6/1 e6/2 g#6/2 b6/2 g#6/2',
    'c#6/1 . /1 e6/1 f#6/2 e6/1 c#6/1 . /1 a5/1 b5/1 c#6/2 a6/2 g#6/2', 'f#6/2 e6/1 . /1 c#6/1 a5/1 . /2 d6/1 e6/1 f#6/2 a6/2 c#7/2',
    'd7/1 . /1 c#7/1 a6/2 f#6/1 d6/1 . /1 c#6/1 . /1 d6/2 f#6/2 a6/2', 'g#6/2 f#6/1 . /1 f#6/1 g#6/1 . /2 g#6/1 . /1 f6/1 c#6/1 b5/2 g#5/2'];
  S.bars('G1', 12, HK, { i: K.HOOK, v: 108, acc: 124 });
  S.bars('G1', 24, HK.map((t, k) => (k === 7 ? 'g#6/2 f#6/1 . /1 f#6/1 g#6/1 . /2 g#6/1! b6/1 c#7/2 f7/2 g#7/2' : t)), { i: K.HOOK, v: 112, acc: 126 });
  // its echo on the other machine, three 16ths later, hopping left and right; at the return a third below instead
  S.echo('G1', 'G1_2', 12, 20, 3, { vs: 0.85, i: K.ECHO, spill: 3 });
  panAll(S, 'G1_2', e => (Math.floor(e.s / 2) % 2 ? 100 : -100));
  S.harm('G1', 'G1_2', 24, 32, [1, 2, 4, 6, 8, 9, 11], -2, { vs: 0.72, i: K.ECHO, chrom: -4, pan: 100 });
  // before the hook: runs on G1 — five 16ths a cell against the glitter's seven
  const r5 = cellLine(S, 'G1', 4, 12, 'x.xx.', ['R', '5', '9', '3+', '7'], { lo: 66, i: K.RUN, v: 96, acc: 116 });
  // the Overload: both pulses race up and down the chord, the first up, the second down (contrary motion)
  const race = (id, a, b, up, pan) => { for (let bar = a; bar < b; bar++) for (let j = 0; j < 16; j++) { const T = tones(S.chordAt(bar, j >= 8), 66, 8), k = up ? j % 8 : 7 - (j % 8); note(S, id, bar * 16 + j, T[k], (j % 4 ? 100 : 122) * (bar === b - 1 ? 0.9 + j * 0.008 : 1), up ? K.RUN : K.GLIT, 1, pan); } };
  race('G1', 32, 36, true, 0); race('G1_2', 32, 36, false, null);
  panAll(S, 'G1_2', e => (e.s % 2 ? 100 : -100));
  cellLine(S, 'G1', 36, 38, 'x.xx.', ['R', '5', '9', '3+', '7'], { lo: 66, i: K.RUN, v: 90, acc: 108, k0: r5 });
  // glitter cells (G2_2, right): seven 16ths, high; through the Freeze they stutter on the retrigger
  let g7 = cellLine(S, 'G2_2', 2, 20, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 76, i: K.GLIT, v: 92, acc: 110, pan: () => 100 });
  for (let b = 20; b < 24; b++) pat(S, 'G2_2', b, b + 1, { tones: (bb, h) => tones(S.chordAt(bb, h), 76, 4), ord: [0, 2, 1, 3], mask: b === 23 ? 'x.x.x.x.xxxxxxxx' : 'x.....x...x.....', vel: [100, 90, 110], i: K.GLIT, l: b === 23 ? [1] : [2], fx: b === 23 ? {} : { rtg: 3 } });
  g7 = cellLine(S, 'G2_2', 24, 32, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 76, i: K.GLIT, v: 96, acc: 114, k0: g7, pan: () => 100 });
  cellLine(S, 'G2_2', 36, 39, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 76, i: K.GLIT, v: 84, acc: 100, k0: g7, pan: () => 100 });
  panAll(S, 'G2_2', () => 100);
  // the chords (G2, left): syncopated stabs, stuttering in the Freeze, every 16th at the end of the Overload
  const SPG = ['X-..x-..x-.x-.x.', '..x-..x-.x-..x-.', 'x-.x-..x-.x-..x-', '..x-.x-..x-.x-x-'];
  for (const b of [0, 1, 2, 3]) voiced(S, 'G2', b, b === 3 ? '..x-..x-..x-x-x-' : '..x-......x-....', { i: K.SPIN, v: 76 + 4 * b, acc: 96, lo: 64, pan: -100 });
  for (let b = 4; b < 32; b++) {
    if (sec(b) === 3) { voiced(S, 'G2', b, b === 23 ? 'x.x.x.x.xxxxxxxx' : 'x-------x-------', { i: K.SPIN, v: 92, acc: 104, lo: 64, pan: -100, fx: b === 23 ? {} : { rtg: 4 } }); continue; }
    voiced(S, 'G2', b, SPG[(b + (sec(b) === 1 ? 0 : 2)) % 4], { i: K.SPIN, v: sec(b) === 1 ? 96 : 88, acc: 108, lo: 64, pan: -100 });
  }
  for (let b = 32; b < 36; b++) voiced(S, 'G2', b, b === 35 ? 'xxxxxxxxxxxxxxxx' : 'x-.x-.x-x-.x-.x-', { i: K.SPIN, v: 96, acc: 110, lo: 64, pan: -100 });
  voiced(S, 'G2', 39, 'X---------------', { i: K.SPIN, v: 100, acc: 100, lo: 64, pan: -100 });
  // the bass (GW_2): octave bounces with pickups, punch on the accents; half time in the Freeze
  const BA = ['R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 R/1 F/1 . /1 O/1 N/1', 'R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 B/1 O/1 . /1 F/1 N/1'];
  for (let b = 4; b < 36; b++) S.line('GW_2', b, sec(b) === 3 ? (b === 23 ? 'R/1! . /3 R/1! . /3 R/1 R/1 O/1 O/1 R/1 O/1 R/1 O/1' : 'R/2! . /6 R/2! . /6') : b === 35 ? 'R/1! R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 O/1 O/1 O/1 N/1 N/1 N/1 N/1' : BA[b % 2], { i: K.BASS, v: 104, acc: 124, lo: 30 });
  for (let b = 36; b < 39; b++) S.line('GW_2', b, b === 38 ? 'R/2! . /14' : BA[b % 2], { i: K.BASS, v: 96, acc: 116, lo: 30 });
  // the wave kick (GW), and in the Freeze the wave sings a slide over the half-time kick
  const kick = (b, g) => { for (let j = 0; j < 16; j++) if (g[j] === 'K' || g[j] === 'k') note(S, 'GW', b * 16 + j, 36, g[j] === 'K' ? 127 : 96, K.KICK); };
  kick(3, 'K.......K...K.KK');
  for (let b = 4; b < 36; b++) {
    if (sec(b) === 3) continue;
    kick(b, b === 35 ? 'K.K.K.K.KKKKKKKK' : b % 4 === 3 ? 'K...K...K...K.k.' : b % 2 ? 'K...K..kK...K...' : 'K...K...K...K...');
  }
  for (let b = 36; b < 39; b++) kick(b, b === 38 ? 'K...............' : 'K...K...K...K...');
  const WL = ['. /4 c#6/2 e6/2 f#6/6 . /2', '. /4 a6/2 f#6/2 ^e6/6 . /2', '. /4 d6/2 f#6/2 a6/4 ^b6/2 . /2', '. /4 g#6/2 f6/2 . /8'];
  for (let b = 20; b < 24; b++) { kick(b, b === 23 ? 'K.......K...K.K.' : 'K...............'); S.put('GW', b, WL[b - 20], { i: K.WLEAD, v: 110 }); }
  // noise: hats on the first machine (closed, open on the off-beats), the snare and the glitches on the second
  const D = { h: [K.HAT, 0, 92, -100], H: [K.HAT, 0, 118, 100], o: [K.OHAT, 1, 100, 100], t: [K.TICK, 2, 96, -100], S: [K.SNARE, 4, 112], s: [K.SNARE, 4, 64], z: [K.ZIP, 3, 100] };
  for (let b = 0; b < 39; b++) {
    const s = sec(b);
    S.drums('GN', b, b < 2 ? 't...t...t...t.t.' : b < 4 ? 'h.h.h.h.h.h.h.hh' : s === 3 ? (b === 23 ? 'h.h.h.h.hhhhHHHH' : 't.....t.....t...') : s === 5 ? 'hHhHhHhHhHhHhHhH' : b === 38 ? 'h.h.h.h.........' : b % 2 ? 'h.Hoh.Hhh.Hoh.HH' : 'h.Hoh.Hhh.Hoh.Hh', D);
  }
  for (let b = 3; b < 39; b++) {
    const s = sec(b);
    const g = b === 3 ? '............z...' : s === 3 ? (b === 23 ? '....S...S.S.SSSS' : b === 22 ? '....S.......S...' : '............z...')
      : s === 5 ? (b === 35 ? 'S.S.S.S.SSSSSSSS' : '....S..s....S.s.') : b === 38 ? '....S...........' : b % 4 === 3 ? '....S..s..s.S.Ss' : b % 2 ? '....S..s....S...' : '....S.......S..s';
    S.drums('GN_2', b, g, D);
  }
  for (const e of S.raw.GN_2) if (e.i === K.SNARE && e.v < 70) e.fx = Object.assign({}, e.fx, { rtg: 2 });   // the ghost notes a flam
  const song = S.done(BARS, 4, [[0, 'Boot', 4], [4, 'Run', 0], [12, 'Hook', 5], [20, 'Freeze', 6], [24, 'Twin', 1], [32, 'Overload', 2], [36, 'Static', 3]]);
  song.tracks.GW_2.mix = 82;
  return project('Pocket Static', I, song, [{ hw: 'gb', copy: 1, chips: { DMG: true } }, { hw: 'gb', copy: 2, chips: { DMG: true } }]);
}

/* =====================================================================================================================
   2. SUGAR TILES — FC (2A03 + VRC6) + PCE. Glitch pop in Saitone's line, D minor / F major, straight 16ths at 128 BPM.
   ===================================================================================================================== */
function sugarTiles() {
  // the PC Engine's cut stab: two jagged waves taking turns every frame (grit), spun as a chord every two frames
  const CUT = [jag(32, 31, x => SIN(x) + 0.5 * SIN(2 * x) + 0.3 * SIN(3 * x), 0.28, 7), jag(32, 31, x => (x < 0.5 ? 1 : -1) * 0.7 + 0.4 * SIN(x), 0.4, 19)];
  const PING = pcw(x => SIN(x) + 0.25 * SIN(2 * x) + 0.08 * SIN(3 * x));
  const { I, K } = eset([
    ['DK', { name: 'DPCM kit', layers: [Ly({ vol: M([0]) })] }],
    // the PC Engine
    ['CUT', { kind: 'pcewave', name: 'Cut stab', layers: [
      Ly({ name: 'Cut', vol: M([15, 7, 9, 6, 4, 5, 3, 2, 1, 0]), nw: CUT, duty: M([0, 1], 0), cspd: 2 }),
      Ly({ from: 116, name: 'Long cut', vol: M([15, 8, 11, 9, 7, 8, 6, 5, 6, 4, 3, 2, 1, 0]), nw: CUT, duty: M([0, 1], 0), cspd: 2 }),
    ] }],
    ['PING', { kind: 'pcewave', name: 'Ping', layers: [Ly({ vol: M([13, 11, 9, 8, 7, 6, 5, 4, 3, 3, 2, 1, 0]), nw: [PING] })] }],
    ['GRAIN', { kind: 'pcewave', name: 'Grain', layers: [Ly({ vol: M([12, 5, 0]), nw: [pcw(x => (x < 0.07 ? 1 : x < 0.3 ? -0.9 : 0.05))] })] }],
    ['SBASS', { kind: 'pcewave', name: 'Sine bass', layers: [Ly({ vol: M([15, 15, 14, 14, 13, 13, 12, 11, 9, 6, 0]), nw: [pcw(x => SIN(x) + 0.1 * SIN(2 * x))] })] }],
    ['KICK', { kind: 'pcewave', name: 'Kick', layers: [Ly({ vol: M([15, 15, 15, 14, 12, 10, 8, 6, 4, 2, 0]), nw: [pcw(SIN)], pit: M([128, -48, -32, -24, -24, -16, -16, -12, -12]) })] }],
    ['SNARE', { kind: 'pcewave', name: 'Snare', layers: [Ly({ noi: true, vol: M([14, 12, 6, 11, 9, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([0, 0, -3, -5]) })] }],
    ['TICK', { kind: 'pcewave', name: 'Tick', layers: [Ly({ noi: true, vol: M([10, 4, 1, 0]) })] }],
    ['OHAT', { kind: 'pcewave', name: 'Open hat', layers: [Ly({ noi: true, vol: M([9, 8, 7, 6, 5, 4, 3, 3, 2, 2, 1, 1, 0]) })] }],
    ['CLICK', { kind: 'pcewave', name: 'Click', layers: [Ly({ vol: M([15, 6, 0]), nw: [pcw(x => (x < 0.12 ? 1 : x < 0.5 ? -0.3 : 0.2))] })] }],
    // the VRC6: a toy lead (the width hops, a late vibrato), tiles stepping through its eight duties, the saw's zaps
    ['TOY', { kind: 'vpulse', name: 'Toy lead', layers: [
      Ly({ name: 'Toy', vol: M([12, 14, 13, 12, 12, 11, 11, 11, 10, 10, 9, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 12), duty: M([1, 1, 3, 3, 2, 2], 2), pit: vib(16, 1) }),
      Ly({ from: 118, name: 'Squeak', vol: M([15, 15, 14, 13, 13, 12, 12, 11, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 11), duty: M([0, 1, 3, 3, 2, 2], 2), arp: M([12, 12, 0]), pit: vib(12, 1) }),
    ] }],
    ['TILE', { kind: 'vpulse', name: 'Tile', layers: [Ly({ vol: M([14, 9, 11, 7, 5, 6, 3, 2, 1, 0]) })] }],
    ['ZAP', { kind: 'saw', name: 'Saw zap', layers: [Ly({ vol: M([15, 14, 13, 11, 9, 7, 5, 3, 1, 0]) })] }],
    ['CHOP', { kind: 'saw', name: 'Saw chop', layers: [Ly({ vol: M([12, 13, 11, 6, 3, 0]) })] }],
    // the 2A03: the lead's echo, a harmony at the return, blips; the triangle under the kick; the noise's air
    ['ECHO', { kind: 'pulse', name: 'Toy echo', layers: [Ly({ vol: M([8, 9, 9, 8, 8, 7, 7, 6, 6, 5, 4, 3, 2, 1, 0], -1, 9), duty: M([0, 0, 1]), pit: vib(18, 1) })] }],
    ['HARM', { kind: 'pulse', name: 'Third below', layers: [Ly({ vol: M([9, 10, 10, 9, 9, 8, 8, 8, 7, 7, 6, 5, 4, 3, 2, 1, 0], -1, 10), duty: M([1]), pit: vib(20, 1) })] }],
    ['BLIP', { kind: 'pulse', name: 'Blip', layers: [Ly({ vol: M([11, 6, 8, 4, 2, 0]), duty: M([0, 1]) })] }],
    ['TKICK', { kind: 'tri', name: 'Kick drop', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 0]), pit: M([128, -48, -48, -40, -36, -32]) })] }],
    ['SHK', { kind: 'noise', name: 'Shaker', layers: [Ly({ vol: M([3, 6, 7, 5, 3, 1, 0]) })] }],
    ['NOH', { kind: 'noise', name: 'Air hat', layers: [Ly({ vol: M([7, 7, 6, 5, 4, 3, 2, 1, 0]) })] }],
  ]);
  const samples = [{ name: 'Snare', data: CS.demoSnare({ tone: 220, dk: 0.06, gain: 46 }), rate: 15 }];
  const S = Song({ name: 'sugar', title: 'Sugar Tiles', t16: 7 });
  const P = 'Bbmaj7 | C6 | Am7 | Dm9 | Gm9 | C6 | Fmaj7 | Asus4 A7';
  S.chords(`Bbmaj7 | C6 | Am7 | Dm9 | ${P} | ${P} | Gm9 | Gm9 | Bbmaj7 | Asus4 A7 | ${P} | Bbmaj7 | C6 | Dm9 | Dm9`);
  const BARS = 36, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  // the cut stabs (H1, left of centre): the chord's tones at once, a two-bar rhythm; out in the Melt
  const CG = ['..x...x.....x...', '....x.x....x....', '..x...x.....x.x.', '....x.x....x..x.'];
  const cut = (b, g, v) => { for (let j = 0; j < 16; j++) if (g[j] === 'x' || g[j] === 'X') { const c = chordOf(S.chordAt(b, j >= 8)); let r = c.pc; while (r < 55) r += 12; S.add('H1', b * 16 + j, { s: 0, l: 1, ps: c.iv.slice(0, 5).map(x => r + x), v: g[j] === 'X' ? 124 : v, slur: false, port: 0, gate: 1, pan: -40 }, { i: K.CUT }); } };
  for (let b = 2; b < 4; b++) cut(b, b === 3 ? '..x...x...x.x.x.' : '..x...x.........', 104);
  for (let b = 4; b < 32; b++) if (sec(b) !== 3) { const g = CG[(b % 2) + (sec(b) === 1 ? 0 : 2)]; cut(b, b % 8 === 0 ? g.replace('x', 'X') : g, 112); }
  for (let b = 32; b < 35; b++) cut(b, CG[b % 2], 100);
  // pings (H2, right): the chord's tones high up, a cycle of five over the rhythm's seven
  let pg = pat(S, 'H2', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 74, 5), ord: [4, 1, 3, 0, 2], mask: 'x..x.x.', vel: [114, 100, 106, 100, 108], i: K.PING, l: [2] });
  pg = pat(S, 'H2', 20, 24, Object.assign({ tones: (b, h) => tones(S.chordAt(b, h), 74, 5), ord: [0, 2, 4, 1, 3], mask: 'x..x..x.', vel: [116, 102, 108], i: K.PING, l: [3] }, pg));
  pat(S, 'H2', 24, 35, Object.assign({ tones: (b, h) => tones(S.chordAt(b, h), 79, 5), ord: [4, 1, 3, 0, 2], mask: 'x..x.x.', vel: [110, 96, 102], i: K.PING, l: [2] }, pg));
  panAll(S, 'H2', () => 50);
  // grains (H3): ticks of a tone two octaves up, each a little to another side, an echo on the half 16th
  let gn = 0;
  const gr = (a, b, mask) => { for (let bar = a; bar < b; bar++) for (let j = 0; j < 16; j++) { if (mask[j] !== 'x') continue; const T = tones(S.chordAt(bar, j >= 8), 86, 3), p = T[gn % 3], pan = [-70, 60, -20, 80, -50][gn % 5]; S.add('H3', bar * 16 + j, { s: 0, l: 0.5, ps: [p], v: [96, 80, 88][gn % 3], slur: false, port: 0, gate: 1, pan }, { i: K.GRAIN }); S.add('H3', bar * 16 + j + 0.5, { s: 0, l: 0.5, ps: [p], v: 60, slur: false, port: 0, gate: 1, pan: -pan }, { i: K.GRAIN }); gn++; } };
  gr(0, 4, 'x...x..x...x..x.'); gr(4, 12, 'x..x...x..x...x.'); gr(20, 24, 'x...x..x...x..x.'); gr(32, 35, 'x...x..x...x..x.');
  // the sine bass (H4): octave jumps, a fifth and the next chord's root as pickups
  const SB = ['R/3 R/3 O/1 R/3 . /1 R/1 F/1 . /1 O/2', 'R/3 . /1 R/2 O/1 R/3 . /1 B/1 F/2 N/2'];
  for (let b = 4; b < 32; b++) S.line('H4', b, sec(b) === 3 ? (b === 23 ? 'R/2 . /6 R/1 R/1 O/1 R/1 O/1 R/1 O/1 N/1' : 'R/2 . /6 O/2 . /6') : SB[b % 2], { i: K.SBASS, v: 116, lo: 33, pan: 0 });
  for (let b = 32; b < 35; b++) S.line('H4', b, b === 34 ? 'R/2 . /14' : SB[b % 2], { i: K.SBASS, v: 110, lo: 33, pan: 0 });
  // the kick on two chips (the PCE's wave, the triangle's drop), the snare on the PCE's noise and the DPCM
  const KD = { K: [K.KICK, 40, 120], k: [K.KICK, 40, 86], S: [K.SNARE, 76, 100], s: [K.SNARE, 76, 58] };
  const drum = (b, g) => { S.drums('H5', b, g, KD, { pan: 0 }); for (let j = 0; j < 16; j++) { if (g[j] === 'K') note(S, 'TRI', b * 16 + j, 40, 127, K.TKICK); if (g[j] === 'S') note(S, 'DPCM', b * 16 + j, 0, 127, K.DK); } };
  const DG = ['K.....K.S.....k.', 'K..k..K.S.....K.', 'K.....K.S..k....', 'K..k..K.S..k.SsS'];
  for (let b = 3; b < 35; b++) drum(b, b === 3 ? '........S...S.SS' : sec(b) === 3 ? (b === 23 ? 'K.......S.S.SSSS' : b === 22 ? 'K.......S.......' : 'K...............') : b === 34 ? 'K...............' : DG[b % 4]);
  // ticks and clicks (H6), hopping between the sides; the 2A03's noise a shaker and an air hat
  const TD = { t: [K.TICK, 100, 64, -45], T: [K.TICK, 100, 90, 45], c: [K.CLICK, 72, 92, -20], C: [K.CLICK, 72, 80, 60], o: [K.OHAT, 100, 80, 30] };
  for (let b = 0; b < 35; b++) S.drums('H6', b, b < 4 ? (b < 2 ? 't.T.....t.T.....' : 't.T...c.t.T...C.') : sec(b) === 3 ? 't.....T.....c...' : b % 2 ? 't.Tt.cT.t.Tt.oTC' : 't.Tt.cT.t.Tt.cT.', TD);
  const ND = { s: [K.SHK, 5, 80], h: [K.NOH, 2, 84] };
  for (let b = 4; b < 35; b++) S.drums('NOI', b, sec(b) === 1 || sec(b) === 3 ? '..s...s...s...s.' : '..h...h...h...h.', ND);
  // the VRC6 toy lead (Pop, the return), its echo on the 2A03 a dotted eighth later; at the return a third below
  const TL = ['d6/2 f6/1 a6/2 f6/1 d6/2 . /2 c6/1 d6/1 f6/2 a6/2', 'g6/3 e6/1 . /2 c6/1 d6/1 e6/2 g6/2 a6/4', 'e6/2 c6/1 a5/2 c6/1 e6/2 . /2 g6/1 e6/1 d6/2 c6/2', 'd6/3 e6/1 f6/2 a6/2 . /2 e6/2 c6/2 a5/2',
    'bb5/2 d6/1 f6/2 a6/1 bb6/2 . /2 a6/1 f6/1 d6/2 f6/2', 'e6/3 g6/1 . /2 a6/1 g6/1 e6/2 c6/2 d6/4', 'c6/2 e6/1 a6/2 e6/1 c6/2 . /2 a5/1 c6/1 e6/2 f6/2', 'e6/2 d6/1 . /1 d6/1 e6/1 . /2 c#6/2 e6/2 g6/2 a6/2'];
  S.bars('V1', 12, TL, { i: K.TOY, v: 106, acc: 122 });
  S.bars('V1', 24, TL.map((t, k) => (k === 7 ? 'e6/2 d6/1 . /1 d6/1 e6/1 . /2 c#6/2! e6/2 a6/2 c#7/2' : t)), { i: K.TOY, v: 110, acc: 124 });
  S.put('V1', 32, 'd6/2 f6/1 a6/2 f6/1 d6/2 . /8', { i: K.TOY, v: 96 });
  S.echo('V1', 'P1', 12, 20, 3, { vs: 0.66, i: K.ECHO, spill: 3 });
  S.harm('V1', 'P2', 24, 32, [0, 2, 4, 5, 7, 9, 10], -2, { vs: 0.66, i: K.HARM, chrom: -4 });
  // VRC6 tiles (V2): chord tones a 16th each, the duty a step wider every note, velocities in a cycle of three
  const tl = { tones: (b, h) => tones(S.chordAt(b, h), 62, 5), ord: [0, 3, 1, 4, 2, 4], mask: 'x.xx.xx.x.xx.x.x', vel: [112, 94, 104], duty: [0, 1, 2, 3, 4, 5, 6, 7], i: K.TILE };
  let t2 = pat(S, 'V2', 4, 12, tl);
  t2 = pat(S, 'V2', 12, 20, Object.assign({}, tl, t2, { mask: 'x..x.x..x..x.x..', fade: () => 0.85 }));
  pat(S, 'V2', 24, 32, Object.assign({}, tl, t2, { mask: 'x.xx.xx.x.xx.xxx' }));
  // blips on the 2A03 (Sugar, Crumbs): the bar's last beat, high
  pat(S, 'P2', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 81, 3), ord: [2, 0, 1], mask: '............x.x.', vel: [100, 86], i: K.BLIP, l: [1] });
  pat(S, 'P1', 32, 35, { tones: (b, h) => tones(S.chordAt(b, h), 81, 3), ord: [2, 0, 1], mask: '............x.x.', vel: [96, 84], i: K.BLIP, l: [1] });
  // the saw: zaps falling into the parts, chops stuttering through the Melt
  for (const b of [3, 11, 19, 31]) note(S, 'SAW', b * 16 + 14, 72, 116, K.ZAP, 2, null, { ns: -24, nss: 40 });
  for (let b = 20; b < 24; b++) {
    const T = colour(S, b, false, 57), g = b === 23 ? 'x.x.x.x.xxxxxxxx' : 'x..x..x...x..x..';
    for (let j = 0; j < 16; j++) if (g[j] === 'x') note(S, 'SAW', b * 16 + j, T[j % 3], 100 + (b - 20) * 6, K.CHOP, 1, null, b === 23 ? null : { rtg: 3 });
  }
  const song = S.done(BARS, 4, [[0, 'Wrap', 4], [4, 'Sugar', 0], [12, 'Pop', 5], [20, 'Melt', 6], [24, 'Tiles', 1], [32, 'Crumbs', 3]]);
  song.tracks.H4.mix = 76; song.tracks.H1.mix = 124;
  const Pj = project('Sugar Tiles', I, song, [{ hw: 'fc', copy: 1, chips: { '2A03': true, VRC6: true } }, { hw: 'pce', copy: 1, chips: { HuC6280: true } }], samples);
  Pj.master = 125;   // (short plucks and a quiet PCE: up to the other demos' loudness)
  return Pj;
}

/* =====================================================================================================================
   3. CLOUD LATTICE — FC (2A03 + N163 × 2) + GB + MSX (SCC). IDM, C♯ minor, a light shuffle at ≈ 138 BPM.
   ===================================================================================================================== */
function cloudLattice() {
  // the SCC's tiles: six resonant saws, one a frame, the resonance wandering (a filter that never sits still)
  const TILEW = [scw(resSaw(5, 2.2)), scw(resSaw(6, 2.6)), scw(resSaw(7, 3.0)), scw(resSaw(6, 2.4)), scw(resSaw(5, 1.9)), scw(resSaw(4, 1.6))];
  const GLASSW = [scw(x => SIN(x) + 0.35 * SIN(2 * x) + 0.12 * SIN(3 * x)), scw(x => SIN(x) + 0.12 * SIN(2 * x)), scw(SIN)];
  const SLAPW = [scw(x => (x < 0.5 ? 1 - 2 * x : 0) * 1.6 - 0.6), scw(x => SIN(x) + 0.45 * SIN(2 * x) + 0.2 * SIN(3 * x)), scw(x => SIN(x) + 0.15 * SIN(2 * x))];
  // the N163's vowels ("a", "e", "o")
  const VA = nw(x => SIN(x) + 0.7 * SIN(2 * x + 0.4) + 0.45 * SIN(3 * x + 0.2) + 0.12 * SIN(5 * x)), VE = nw(x => SIN(x) + 0.25 * SIN(2 * x) + 0.55 * SIN(4 * x + 0.5)), VO = nw(x => SIN(x) + 0.35 * SIN(2 * x + 0.3) + 0.1 * SIN(3 * x));
  const { I, K } = eset([
    ['DK', { name: 'DPCM kit', layers: [Ly({ vol: M([0]) })] }],
    // the SCC
    ['TILE', { kind: 'sccwave', name: 'Morph tile', layers: [
      Ly({ name: 'Closed', vol: M([15, 11, 6, 5, 5, 4, 10, 5, 4, 3, 3, 2, 6, 2, 2, 1, 1, 0]), nw: TILEW, duty: M([0, 1, 2, 3, 4, 5], 0) }),
      Ly({ from: 118, name: 'Open', vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: TILEW, duty: M([0, 1, 2, 3, 4, 5, 4, 3, 2, 1], 0) }),
    ] }],
    ['GLASS', { kind: 'sccwave', name: 'Glass', layers: [Ly({ vol: M([11, 10, 9, 8, 7, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]), nw: GLASSW, duty: M([0, 1, 2]) })] }],
    ['GATE', { kind: 'sccwave', name: 'Gate', layers: [Ly({ vol: M([15, 5, 2, 6, 2, 1, 2, 0]), nw: [scw(x => SIN(x) + 0.4 * SIN(2 * x) + 0.25 * SIN(3 * x + 0.5)), scw(x => SIN(x) + 0.2 * SIN(3 * x))], duty: M([0, 1], 0) })] }],
    ['SLAP', { kind: 'sccwave', name: 'Slap bass', layers: [
      Ly({ name: 'Ghost', vol: M([10, 9, 8, 7, 6, 5, 4, 0]), nw: SLAPW, duty: M([1, 2]) }),
      Ly({ from: 96, name: 'Slap', vol: M([15, 15, 14, 13, 12, 12, 11, 11, 10, 8, 5, 0]), nw: SLAPW, duty: M([0, 0, 1, 1, 1, 2]) }),
    ] }],
    // the N163
    ['CHOP', { kind: 'n163', name: 'Vocal chop', layers: [Ly({ vol: M([13, 15, 14, 12, 10, 8, 5, 2, 0]), nw: [VA, VE, VO], duty: M([0, 1, 2]) })] }],
    ['VOICE', { kind: 'n163', name: 'Voice', layers: [
      Ly({ name: 'Sing', vol: M([10, 13, 15, 15, 14, 14, 13, 13, 13, 12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 12), nw: [VA, VO, VE], duty: M([0, 0, 0, 1, 1, 1, 0, 0, 2, 2], 3), pit: vib(14, 1) }),
      Ly({ from: 118, name: 'Cry', vol: M([14, 15, 15, 15, 14, 14, 14, 13, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 11), nw: [VA, VE], duty: M([0, 0, 0, 0, 1, 1, 0, 0], 4), arp: M([12, 0]), pit: vib(10, 1) }),
    ] }],
    // the GB: glitter ping-pong, the wave's echo of the voice, the noise's hats
    ['GLIT', { kind: 'pulse', name: 'Glitter', layers: [Ly({ vol: M([12, 5, 9, 4, 7, 3, 4, 1, 2, 0]), duty: M([0, 1, 2, 3], 0) })] }],
    ['GLIT2', { kind: 'pulse', name: 'Glitter 2', layers: [Ly({ vol: M([11, 9, 7, 5, 3, 2, 1, 0]), duty: M([2, 1, 0]) })] }],
    ['WECHO', { kind: 'gbwave', name: 'Wave echo', layers: [Ly({ vol: M([15, 15, 15, 11, 11, 11, 11, 7, 7, 7, 4, 4, 0], -1, 7), nw: [gbw(x => SIN(x) + 0.3 * SIN(2 * x) + 0.1 * SIN(3 * x))], pit: vib(18, 1) })] }],
    ['HAT', { kind: 'noise', name: 'Hat', layers: [Ly({ vol: M([9, 4, 2, 0]) })] }],
    ['SHK', { kind: 'noise', name: 'Shaker', layers: [Ly({ vol: M([3, 7, 8, 5, 3, 1, 0]) })] }],
    // the 2A03: the kick's click and drop, the toms, the snare and crash on its noise, the voice's harmony
    ['CLICK', { kind: 'pulse', name: 'Kick click', layers: [Ly({ vol: M([15, 13, 9, 5, 2, 0]), duty: M([2, 1, 0]), pit: M([0, -112, -112, -112, -112]) })] }],
    ['HARM', { kind: 'pulse', name: 'Third below', layers: [Ly({ vol: M([9, 10, 10, 9, 9, 8, 8, 8, 7, 7, 6, 5, 4, 3, 2, 1, 0], -1, 10), duty: M([1, 1, 2]), pit: vib(16, 1) })] }],
    ['BLIP', { kind: 'pulse', name: 'Blip', layers: [Ly({ vol: M([11, 6, 8, 4, 2, 0]), duty: M([0, 1]) })] }],
    ['KICK', { kind: 'tri', name: 'Kick drop', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 0]), pit: M([128, -48, -48, -40, -36, -32, -28]) })] }],
    ['TOM', { kind: 'tri', name: 'Tom', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 15, 0]), pit: M([32, -6, -6, -6, -8, -8, -10, -10]) })] }],
    ['SNR', { kind: 'noise', name: 'Snare', layers: [Ly({ vol: M([14, 12, 6, 11, 9, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([2, 1, 0]) })] }],
    ['CRASH', { kind: 'noise', name: 'Crash', layers: [Ly({ vol: M([13, 12, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] }],
  ]);
  const samples = [{ name: 'Kick', data: CS.demoKick({ f0: 52, f1: 180, tp: 0.02, dk: 0.12, len: 0.22, gain: 44 }), rate: 15 }];
  const S = Song({ name: 'cloud', title: 'Cloud Lattice', groove: [7, 6] });
  const P = 'C#m9 | C#m9 | Amaj7 | Amaj7 | F#m9 | F#m9 | G#sus4 | G#7';
  const Q = 'Amaj7 | B6 | G#m7 | C#m9 | F#m9 | B6 | Emaj7 | G#sus4 G#7';
  S.chords(`C#m9 | C#m9 | Amaj7 | G#sus4 G#7 | ${P} | ${Q} | Amaj7 | Amaj7 | F#m9 | G#sus4 G#7 | ${Q} | C#m9 | Amaj7 | C#m9 | C#m9`);
  const BARS = 36, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  // SCC tiles (K1): the chord's tones in a cycle of six against a rhythm of ten, velocities in a cycle of five
  const tile = { tones: (b, h) => tones(S.chordAt(b, h), 61, 5), ord: [1, 3, 0, 4, 2, 0], mask: '.xx.xx.x.x', vel: [100, 116, 104, 124, 112], i: K.TILE };
  let tk = pat(S, 'K1', 2, 20, Object.assign({}, tile, { fade: b => (b < 4 ? 0.8 : 1) }));
  tk = pat(S, 'K1', 20, 24, Object.assign({}, tile, tk, { mask: 'x.x.x.xxx.x.x.xx' }));
  tk = pat(S, 'K1', 24, 32, Object.assign({}, tile, tk));
  pat(S, 'K1', 32, 35, Object.assign({}, tile, tk, { fade: b => [0.9, 0.78, 0.66][b - 32] }));
  // SCC glass (K2): an octave up, seven 16ths a cell
  const gk = cellLine(S, 'K2', 4, 20, 'x.xx.x.', ['5', 'R+', '9', '3+', '7'], { lo: 73, i: K.GLASS, v: 92, acc: 104 });
  cellLine(S, 'K2', 24, 35, 'x.xx.x.', ['5', 'R+', '9', '3+', '7'], { lo: 73, i: K.GLASS, v: 96, acc: 108, k0: gk });
  // SCC gate (K3): the chord's colour chopped in 16ths, a ghost inside the envelope
  for (let b = 4; b < 32; b++) {
    if (sec(b) === 3) continue;
    const T = colour(S, b, false, 60), g = sec(b) === 2 ? 'x..x..x.x..x..x.' : 'x.xx.x.xx.xx.x.x';
    for (let j = 0; j < 16; j++) if (g[j] === 'x') note(S, 'K3', b * 16 + j, T[j % 3], [112, 100, 106][j % 3], K.GATE);
  }
  // the slap bass (K4) and its octave ghost (K5)
  const BA = ['R/2! . /1 R/1? . /2 O/1? R/1! . /2 R/1? . /1 F/1? O/1? R/2!', 'R/2! . /1 R/1? . /2 O/1? R/1! . /1 T/1? . /1 F/1! . /1 O/1? N/2!'];
  for (let b = 4; b < 32; b++) S.line('K4', b, sec(b) === 3 ? (b === 23 ? 'R/1! . /3 R/1! . /3 R/1! R/1? O/1! R/1? O/1! R/1? N/1! N/1?' : 'R/2! . /14') : BA[b % 2], { i: K.SLAP, v: 80, acc: 122, soft: 80, lo: 25 });
  for (let b = 32; b < 35; b++) S.line('K4', b, b === 34 ? 'R/2! . /14' : BA[b % 2], { i: K.SLAP, v: 80, acc: 116, soft: 76, lo: 25 });
  for (let b = 4; b < 32; b++) if (sec(b) !== 3) S.line('K5', b, b % 2 ? '. /6 O/1 . /9' : '. /11 O/1 . /4', { i: K.SLAP, v: 100, lo: 37 });
  // the N163: vocal chops before the hook and in the Rain, the voice's hook (Cloud, the return)
  pat(S, 'N1', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 64, 4), ord: [0, 0, 2, 1, 3], mask: '....x..x..x.....', vel: [110, 100, 116], i: K.CHOP, l: [1, 1, 2], duty: [0, 1, 2, 0, 2] });
  pat(S, 'N1', 12, 20, { tones: (b, h) => tones(S.chordAt(b, h), 64, 4), ord: [0, 2, 1, 3], mask: '..........x...x.', vel: [104, 96], i: K.CHOP, l: [1], duty: [1, 2] });
  for (let b = 20; b < 24; b++) S.put('N1', b, b === 23 ? 'c#5/1 c#5/1 e5/1 e5/1 g#5/1 g#5/1 c#6/1 c#6/1 e6/1 e6/1 g#6/1 g#6/1 c7/4!' : b % 2 ? '. /4 a5/1 a5/1 . /2 c#6/2 . /2 b5/1 a5/1 . /2' : 'c#5/2 . /2 c#5/1 c#5/1 . /2 e5/2 . /6', { i: K.CHOP, v: 112, acc: 127, fx: { rtg: 3 } });
  pat(S, 'N1', 24, 32, { tones: (b, h) => tones(S.chordAt(b, h), 64, 4), ord: [0, 2, 1, 3], mask: '....x..x..x..x..', vel: [112, 102, 118], i: K.CHOP, l: [1], duty: [0, 2, 1] });
  const VH = ['c#6/1 . /1 e6/1 g#6/2 e6/1 c#6/1 . /1 b5/1 c#6/1 e6/2 a5/2 b5/2', 'd#6/2 b5/1 . /1 f#5/1 g#5/1 . /2 b5/1 d#6/1 f#6/2 ^g#6/4',
    'f#6/1 . /1 d#6/1 b5/2 g#5/1 b5/1 . /1 d#6/1 . /1 f#6/2 d#6/1 b5/1 g#5/2', 'e6/3 d#6/1 . /2 c#6/1 b5/1 g#5/2 b5/2 d#6/2 e6/2',
    'c#6/1 . /1 e6/1 g#6/2 e6/1 c#6/1 . /1 a5/1 . /1 c#6/2 e6/2 f#6/2', 'd#6/2 f#6/1 . /1 g#6/1 f#6/1 . /2 d#6/1 b5/1 g#5/2 b5/4',
    'b5/1 . /1 d#6/1 e6/2 g#6/1 b6/1 . /1 g#6/1 . /1 e6/2 d#6/1 b5/1 g#5/2', 'c#6/2 d#6/1 . /1 c#6/1 d#6/1 . /2 c6/2 d#6/2 f#6/2 g#6/2'];
  S.bars('N2', 12, VH, { i: K.VOICE, v: 106, acc: 122 });
  S.bars('N2', 24, VH.map((t, k) => (k === 7 ? 'c#6/2 d#6/1 . /1 c#6/1 d#6/1 . /2 c6/2! d#6/2 g#6/2 c7/2' : t)), { i: K.VOICE, v: 110, acc: 124 });
  S.put('N2', 32, 'c#6/1 . /1 e6/1 g#6/2 e6/1 c#6/1 . /1 b5/1 c#6/1 e6/2 . /4', { i: K.VOICE, v: 96 });
  S.echo('N2', 'GW', 12, 20, 3, { vs: 0.8, i: K.WECHO, spill: 3, pan: 0 });
  S.echo('N2', 'GW', 24, 32, 3, { vs: 0.8, i: K.WECHO, spill: 3, pan: 0 });
  S.harm('N2', 'P2', 24, 32, [1, 3, 4, 6, 8, 9, 11], -2, { vs: 0.66, i: K.HARM, chrom: -4 });
  // GB glitter: five 16ths on the left pulse against seven on the right, through the parts without the voice
  let l5 = cellLine(S, 'G1', 2, 12, 'x.xx.', ['R+', '5', '9', '3+', '7'], { lo: 73, i: K.GLIT, v: 90, acc: 108, pan: () => -100 });
  const r7 = cellLine(S, 'G2', 4, 12, 'x..x.x.', ['9', '5+', '3+', '7', 'R+'], { lo: 76, i: K.GLIT2, v: 86, acc: 104, pan: () => 100 });
  for (let b = 20; b < 24; b++) pat(S, 'G1', b, b + 1, { tones: (bb, h) => tones(S.chordAt(bb, h), 76, 4), ord: [0, 2, 1, 3], mask: b === 23 ? 'xxxxxxxxxxxxxxxx' : 'x.....x...x.....', vel: [100, 90, 110], i: K.GLIT, l: [1], fx: b === 23 ? {} : { rtg: 3 } });
  l5 = cellLine(S, 'G1', 24, 35, 'x.xx.', ['R+', '5', '9', '3+', '7'], { lo: 73, i: K.GLIT, v: 84, acc: 100, pan: () => -100, k0: l5 });
  cellLine(S, 'G2', 24, 35, 'x..x.x.', ['9', '5+', '3+', '7', 'R+'], { lo: 76, i: K.GLIT2, v: 82, acc: 98, pan: () => 100, k0: r7 });
  panAll(S, 'G1', e => (e.s % 2 ? 100 : -100));
  // blips on the 2A03 under the hook
  pat(S, 'P2', 12, 20, { tones: (b, h) => tones(S.chordAt(b, h), 81, 3), ord: [2, 0, 1], mask: '............x.x.', vel: [96, 84], i: K.BLIP, l: [1] });
  // drums: the kick on three layers (DPCM, the pulse's click, the triangle's drop), toms in the fills; the snare and
  // crash on the 2A03's noise; hats and a shaker on the GB's noise, hopping between the sides
  const kick = (b, g) => { for (let j = 0; j < 16; j++) if (g[j] === 'K') { const t = b * 16 + j; note(S, 'DPCM', t, 0, 127, K.DK); note(S, 'P1', t, 84, 118, K.CLICK); note(S, 'TRI', t, 40, 127, K.KICK); } };
  const brk = ['K.....K...K.....', 'K.K.......K..K..', 'K.....KK..K.....', 'K.K..K....K.....'];
  for (let b = 3; b < 35; b++) {
    kick(b, b === 3 ? '........K.K.K.KK' : sec(b) === 3 ? (b === 23 ? 'K.K.K.K.KKKKKKKK' : b === 22 ? 'K.......K.......' : 'K...............') : b === 34 ? 'K...............' : brk[b % 4]);
    if (b % 4 === 3 && sec(b) !== 3 && b > 3 && b < 32) [55, 52, 48, 45].forEach((p, j) => note(S, 'TRI', b * 16 + 12 + j, p, 120, K.TOM));
  }
  const D = { S: [K.SNR, 4, 112], s: [K.SNR, 4, 66], C: [K.CRASH, 3, 112], h: [K.HAT, 0, 70, -100], H: [K.HAT, 0, 100, 100], k: [K.SHK, 2, 86, 0] };
  const sn = ['....S.......S...', '....S..s....S.s.', '....S.......S...', '....S..s..s.S...'];
  for (let b = 4; b < 35; b++) {
    let g = sec(b) === 3 ? (b === 23 ? '....S...S.S.SSSS' : b === 22 ? '........S.......' : '................') : b === 34 ? '....S...........' : sn[b % 4];
    if ([4, 12, 24].includes(b)) g = 'C' + g.slice(1);
    S.drums('NOI', b, g, D);
  }
  for (const e of S.raw.NOI) if (e.i === K.SNR && e.v < 70) e.fx = Object.assign({}, e.fx, { rtg: 2 });
  for (let b = 0; b < 35; b++) S.drums('GN', b, b < 4 ? '..k...k...k...k.' : sec(b) === 3 ? 'h...h...h...h...' : b % 2 ? 'h.hHk.hHh.hHk.HH' : 'h.hHk.hHh.hHk.hH', D);
  const song = S.done(BARS, 4, [[0, 'Mist', 4], [4, 'Lattice', 0], [12, 'Cloud', 5], [20, 'Rain', 6], [24, 'Lattice II', 1], [32, 'Clear', 3]]);
  return project('Cloud Lattice', I, song, [{ hw: 'fc', copy: 1, chips: { '2A03': true, N163: 2 } }, { hw: 'gb', copy: 1, chips: { DMG: true } }, { hw: 'msx', copy: 1, chips: { SCC: true } }], samples);
}

CS.DEMOS = CS.DEMOS || {};
(CS.DEMOS.multi = CS.DEMOS.multi || []).push(
  { id: 'pocket', title: 'Pocket Static', genre: 'chiptronica', key: 'F#m', chip: 'GB × 2', make: pocketStatic },
  { id: 'sugar', title: 'Sugar Tiles', genre: 'glitch', key: 'Dm', chip: 'FC (VRC6) + PCE', make: sugarTiles },
  { id: 'cloud', title: 'Cloud Lattice', genre: 'idm', key: 'C#m', chip: 'FC (N163) + GB + SCC', make: cloudLattice },
);
})(typeof globalThis !== 'undefined' ? globalThis : this);
