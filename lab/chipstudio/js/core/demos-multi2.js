/* BIT8YTE — more demos for the stack (CS.DEMOS.multi, after js/core/demos-multi.js). Electronica as the other demos
   (こあ 2026-12-16): patterns more than melodies, no long held tones, no metal, no bare FM; a hard synth arpeggiator is
   welcome; the Radix-like song stays moist and mid-tempo. Written to Parallel Rooms' level (こあ「あのレベルの極めて高度な
   もの」): each song has a sung theme with slides and a late vibrato, doubled by another machine a few cents apart, echoed
   or answered by a third, a harmony when it returns; chords voiced (3rd, 7th, 9th) and spun at 60 Hz; cells of five and
   seven 16ths drifting against each other; every part with its own set of voices; fills, crashes and a break.
     FC × 2      TWIN RELAY      glitch electro, A minor, ≈ 138 BPM: two Famicoms, one with the VRC6 and one with the FDS.
                                 The VRC6 sings the theme with a pulse-width sweep, the other machine's pulse doubles it
                                 an octave down, the VRC6's second pulse echoes it (at the return the relay comes back
                                 there and a third below takes over); the FDS a hard arpeggiator, the saw an acid bass, a
                                 kick in three layers (DPCM, a pulse click, a triangle drop), the second triangle's toms.
     PCE × 2     SLOW MERIDIAN   Radix-like, D♭, ≈ 106 BPM half-time: twelve wave channels, the first machine left of
                                 centre, the second right of it. A tremolo EP over both, the theme left and its chorus
                                 right (at the return a canon a bar later, and a sixth below), glass arpeggios, a pad
                                 that morphs from saw to sine in the hollow, a two-step return.
     FC+GB+MSX   CROSS SIGNAL    IDM, E minor, ≈ 138 BPM: one arpeggio hopping from machine to machine note by note
                                 (the N163, the GB's pulse left, the SCC, the 2A03, the PSG, the GB's pulse right); the
                                 N163's voice sings the theme, the GB's wave doubles it, the PSG echoes it (at the
                                 return a third below); vocal chops, the SCC's bass and gate, a broken beat over three chips.
   Written with the tools of js/core/demos.js (CS.demoSong) and js/core/demos-fc.js (CS.demoPat, CS.demoKick). */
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
const pcw = f => wave(32, 31, f), scw = f => wave(32, 255, f), nw = f => wave(32, 15, f), gbw = f => wave(32, 15, f), fdw = f => wave(64, 63, f);
const resSaw = (K, q) => x => { let s = 0; for (let k = 1; k <= K; k++) s += SIN(k * x) / k * (k === K ? q : 1); return s; };
const SAWF = x => 1 - 2 * x, SQF = x => (x < 0.5 ? 1 : -1);
// a late vibrato (the pitch macro adds up to nothing over a cycle)
const vib = (wait, depth) => { const d = depth || 1, c = [2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2].map(x => x * d); return M(Array(wait).fill(0).concat(c), wait); };
const project = (title, I, song, units, samples) => ({ v: 1, av: 2, hw: 'multi', title, author: 'BIT8YTE', copyright: '', chips: {}, insts: I, samples: samples || [], songs: [song], units });
const note = (S, id, at, p, v, i, l, pan, fx) => S.add(id, at, { s: 0, l: l || 1, ps: [p], v, slur: false, port: 0, gate: 1, pan: pan == null ? null : pan, fx }, { i });
// the chord's colour: its 3rd, 7th (a 6th chord's 6th; a triad or sus a flat 7th) and 9th over the root at or above lo
const colour = (S, b, h, lo) => { const c = chordOf(S.chordAt(b, h)); let r = c.pc; while (r < lo) r += 12; const sev = c.iv[3] != null && c.iv[3] < 12 ? c.iv[3] : 10; return [r + c.iv[1], r + sev, r + 14]; };
// a grid of voiced chords on one channel (X accent, x hit, - held on): with a chord instrument (cspd 1) spun at 60 Hz
const voiced = (S, id, b, grid, o) => {
  const g = grid.replace(/\s+/g, '');
  for (let k = 0; k < 16; k++) {
    if (g[k] !== 'X' && g[k] !== 'x') continue;
    let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
    S.add(id, b * 16 + k, { s: 0, l, ps: colour(S, b, k >= 8, o.lo || 62), v: (g[k] === 'X' ? o.acc : o.v) * (o.fade || 1), slur: false, port: 0, gate: o.gate || 0.85, pan: o.pan == null ? null : o.pan }, { i: o.i });
  }
};
// the same grid spread over several channels, a voice each
const spread = (S, ids, b, grid, o) => {
  const g = grid.replace(/\s+/g, '');
  for (let k = 0; k < 16; k++) {
    if (g[k] !== 'X' && g[k] !== 'x') continue;
    let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
    const ps = colour(S, b, k >= 8, o.lo || 58);
    ids.forEach((id, j) => note(S, id, b * 16 + k, ps[j % 3], (g[k] === 'X' ? o.acc : o.v) * (o.fade || 1), o.i, l, o.pans ? o.pans[j] : null));
  }
};

/* =====================================================================================================================
   1. TWIN RELAY — FC × 2: the first with the VRC6, the second with the FDS. Glitch electro, A minor, swung 16ths ≈ 138 BPM.
   ===================================================================================================================== */
function twinRelay() {
  const TRI = Array(8).fill(1).concat(Array(16).fill(7), Array(8).fill(1));
  const { I, K } = eset([
    ['DK', { name: 'DPCM kit', layers: [Ly({ vol: M([0]) })] }],
    // the VRC6's lead: the width sweeps from square to thin and back while the note sings, the vibrato comes late
    ['LEAD', { kind: 'vpulse', name: 'Sweep lead', layers: [
      Ly({ name: 'Sing', vol: M([10, 12, 13, 13, 13, 12, 12, 12, 11, 11, 11, 10, 10, 10, 9, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 15), duty: M([7, 7, 6, 5, 4, 3, 2, 2, 3, 4, 5, 6], 2), pit: vib(22, 1) }),
      Ly({ from: 116, name: 'Lift', vol: M([13, 14, 14, 14, 13, 13, 12, 12, 12, 11, 11, 10, 10, 9, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 14), duty: M([5, 6, 7, 6, 5, 4, 3, 2, 2, 3, 4], 3), pit: vib(18, 1) }),
    ] }],
    ['ECHO', { kind: 'vpulse', name: 'Lead echo', layers: [Ly({ vol: M([8, 9, 9, 9, 8, 8, 8, 7, 7, 6, 6, 5, 4, 3, 2, 1, 0], -1, 10), duty: M([3, 3, 2, 2, 1, 1, 2, 3], 2), pit: vib(24, 1) })] }],
    // the relay: a pluck whose width opens in the note (a little wah), the accent rings longer
    ['CELL', { kind: 'vpulse', name: 'Relay cell', layers: [
      Ly({ name: 'Tick', vol: M([14, 13, 11, 9, 7, 5, 3, 1, 0]), duty: M([1, 2, 3, 4, 5, 6, 7]) }),
      Ly({ from: 112, name: 'Ring', vol: M([15, 14, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([0, 1, 2, 3, 4, 5, 6, 7]) }),
    ] }],
    ['GATE', { kind: 'vpulse', name: 'Gate chop', layers: [Ly({ vol: M([13, 12, 10, 7, 4, 0]) })] }],
    ['ACID', { kind: 'saw', name: 'Acid saw', layers: [
      Ly({ name: 'Pluck', vol: M([15, 14, 12, 11, 10, 9, 8, 8, 7, 0]) }),
      Ly({ from: 116, name: 'Slide', vol: M([15, 15, 14, 13, 12, 11, 10, 9, 0]), pit: M([-48, 16, 16, 16, 0]) }),
    ] }],
    // the FDS arpeggiator: a gated saw, a square, a growl on the accents (a 1:1 modulator: whole ratios, no metal)
    ['ARP', { kind: 'fds', name: 'FDS arp', layers: [
      Ly({ name: 'Saw', vol: M([15, 15, 13, 11, 8, 4, 0]), curve: 0.5, fdsw: [fdw(SAWF)] }),
      Ly({ from: 100, name: 'Square', vol: M([15, 15, 14, 12, 9, 5, 0]), curve: 0.5, fdsw: [fdw(SQF)] }),
      Ly({ from: 118, name: 'Growl', vol: M([15, 15, 15, 14, 12, 10, 7, 3, 0]), curve: 0.5, fdsw: [fdw(SAWF)], fmod: { tab: TRI.slice(), depth: 30, rate: 16, rel: true, delay: 0 } }),
    ] }],
    // the 2A03s
    ['CLICK', { kind: 'pulse', name: 'Kick click', layers: [Ly({ vol: M([15, 13, 9, 5, 2, 0]), duty: M([2, 1, 0]), pit: M([0, -112, -112, -112, -112]) })] }],
    ['SPIN', { kind: 'pulse', name: '60 Hz chord', layers: [Ly({ vol: M([12, 12, 11, 11, 10, 9, 8, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([2, 2, 1, 1, 2, 2, 1, 1, 0], 4), cspd: 1, cdir: 2 })] }],
    ['DOUBLE', { kind: 'pulse', name: 'Octave double', layers: [Ly({ vol: M([10, 11, 11, 11, 10, 10, 10, 9, 9, 9, 8, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 12), duty: M([2, 2, 1]), pit: vib(24, 1) })] }],
    ['HARM', { kind: 'pulse', name: 'Third below', layers: [Ly({ vol: M([9, 10, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 6, 5, 4, 3, 2, 1, 0], -1, 12), duty: M([1]), pit: vib(26, 1) })] }],
    ['CELL7', { kind: 'pulse', name: 'Seven cell', layers: [Ly({ vol: M([13, 12, 10, 8, 6, 4, 2, 0]), duty: M([0, 1, 2, 2]) })] }],
    ['ANS', { kind: 'pulse', name: 'Answer', layers: [Ly({ vol: M([11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([1, 0]) })] }],
    ['KICK', { kind: 'tri', name: 'Kick drop', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 0]), pit: M([128, -48, -48, -40, -36, -32, -28]) })] }],
    ['SUB', { kind: 'tri', name: 'Sub', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 15, 15, 0]) })] }],
    ['TOM', { kind: 'tri', name: 'Tom', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 15, 0]), pit: M([32, -6, -6, -6, -8, -8, -10, -10]) })] }],
    ['HAT', { kind: 'noise', name: 'Hat', layers: [Ly({ vol: M([8, 4, 2, 0]) })] }],
    ['OHAT', { kind: 'noise', name: 'Open hat', layers: [Ly({ vol: M([8, 8, 7, 6, 5, 4, 3, 2, 1, 0]) })] }],
    ['CLAP', { kind: 'noise', name: 'Clap', layers: [Ly({ vol: M([12, 3, 11, 3, 11, 9, 7, 5, 4, 3, 2, 1, 0]) })] }],
    ['ROLL', { kind: 'noise', name: 'Roll', layers: [Ly({ vol: M([12, 6, 3, 0]) })] }],
    ['CRASH', { kind: 'noise', name: 'Crash', layers: [Ly({ vol: M([13, 12, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] }],
  ]);
  const samples = [
    { name: 'Kick', data: CS.demoKick({ f0: 50, f1: 190, tp: 0.02, dk: 0.13, len: 0.24, gain: 50 }), rate: 15 },
    { name: 'Snare', data: CS.demoSnare({ tone: 200, dk: 0.07, gain: 52 }), rate: 15 },
  ];
  const S = Song({ name: 'twin', title: 'Twin Relay', groove: [7, 6] });
  const A = 'Am9 | Am9 Gsus4 | Fmaj7 | Fmaj7 Em7 | Dm9 | Dm9 G6 | Esus4 | E7';
  const B = 'Fmaj7 | G6 | Em7 | Am9 | Dm9 | G6 | Cmaj7 | Esus4 E7';
  S.chords(`Am9 | Am9 | Fmaj7 | Esus4 E7 | ${A} | ${B} | Dm9 | Dm9 | Fmaj7 | Esus4 E7 | ${B} | Am9 | Am9 | Fmaj7 | Am9`);
  const BARS = 36, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  // FDS (the second machine): the arpeggiator, the chord's five tones up and down, an octave jump on a cycle of three;
  // it thins out under the theme and climbs through the gate
  const arp = { tones: (b, h) => tones(S.chordAt(b, h), 57, 5), ord: [0, 1, 2, 3, 4, 3, 2, 1], oct: [0, 0, 12], vel: [124, 92, 104, 96, 112], i: K.ARP, l: [1] };
  let o = pat(S, 'FDS_2', 0, 4, Object.assign({}, arp, { mask: 'x.x.x.x.x.x.xxxx', fade: b => 0.72 + 0.08 * b }));
  o = pat(S, 'FDS_2', 4, 12, Object.assign({}, arp, o, { mask: 'xxx.xx.xxx.xx.xx', fade: () => 0.9 }));
  o = pat(S, 'FDS_2', 12, 20, Object.assign({}, arp, o, { mask: 'x.xx.xx.', fade: () => 0.64 }));
  o = pat(S, 'FDS_2', 20, 24, Object.assign({}, arp, o, { tones: (b, h) => tones(S.chordAt(b, h), 57 + 3 * (b - 20), 5), mask: 'x', oct: [0, 12], vel: [127, 100, 124, 104], fade: b => 0.8 + 0.06 * (b - 20) }));
  o = pat(S, 'FDS_2', 24, 32, Object.assign({}, arp, o, { mask: 'xxxxxxx.', ord: [0, 2, 4, 1, 3, 4, 2, 0], fade: () => 0.7 }));
  pat(S, 'FDS_2', 32, 35, Object.assign({}, arp, o, { mask: 'x.x.x.x.x.x.....', fade: b => [0.8, 0.66, 0.5][b - 32] }));
  // the theme (VRC6 V1): sung, a slide into its high notes; the other machine's pulse doubles it an octave down a few
  // cents apart; the first time the VRC6's second pulse echoes it, at the return a third below answers on P2_2
  const TH = ['. /2 a5/2 c6/2 e6/3 ^f6/3 e6/2 c6/2', 'd6/3 b5/1 . /2 g5/2 a5/2 b5/2 d6/4', 'e6/3 d6/1 b5/2 g5/2 . /2 e5/2 g5/2 b5/2', 'c6/6 b5/2 a5/4 . /4',
    '. /2 a5/2 d6/2 f6/3 ^g6/3 f6/2 e6/2', 'd6/3 e6/1 . /2 d6/2 b5/2 g5/2 b5/4', 'e6/2 g6/2 b6/3 a6/1 g6/2 e6/2 c6/2 b5/2', 'a5/3 b5/1 . /2 e5/2 g#5/4 b5/4'];
  S.bars('V1', 12, TH, { i: K.LEAD, v: 104, acc: 122 });
  S.bars('V1', 24, TH.map((t, k) => (k === 7 ? 'a5/3 b5/1 . /2 e6/2! g#6/4 b6/4' : t)), { i: K.LEAD, v: 110, acc: 124 });
  S.bars('V1', 32, ['. /2 a5/2 c6/2 e6/3 ^g6/3 e6/2 c6/2', 'b5/6 a5/2 e5/4 . /4'], { i: K.LEAD, v: 92 });
  S.echo('V1', 'V2', 12, 20, 3, { vs: 0.55, i: K.ECHO, fx: { fine: 2 }, spill: 3 });
  for (const [a, b] of [[12, 20], [24, 32]]) S.echo('V1', 'P1_2', a, b, 0, { vs: 0.66, tr: -12, i: K.DOUBLE, fx: { fine: 3 } });
  S.harm('V1', 'P2_2', 24, 32, [0, 2, 4, 5, 7, 9, 11], -2, { vs: 0.64, i: K.HARM, chrom: -4 });
  // the relay: five 16ths on the VRC6's second pulse against seven on the other machine's first (the Relay and the
  // return); the gate chops the chord's top on both VRC6 pulses
  let c5 = cellLine(S, 'V2', 4, 12, 'x.xx.', ['R', '5', '9', '3+', '7'], { lo: 64, i: K.CELL, v: 90, acc: 114 });
  cellLine(S, 'V2', 24, 32, 'x.xx.x.x', ['R', '5', '9', '3+', '7', '5+'], { lo: 64, i: K.CELL, v: 88, acc: 112, k0: c5 });
  let c7 = cellLine(S, 'P1_2', 4, 12, 'x..x.x.', ['3', '7', '9', '5+'], { lo: 60, i: K.CELL7, v: 92, acc: 106 });
  cellLine(S, 'P1_2', 32, 35, 'x..x.x.', ['3', '7', '9', '5+'], { lo: 60, i: K.CELL7, v: 84, acc: 98, k0: c7 });
  for (let b = 20; b < 24; b++) {
    const g = b === 23 ? 'xxxxxxxxxxxxxxxx' : 'x.xxx.xx.xx.x.xx', T = colour(S, b, false, 64);
    for (let j = 0; j < 16; j++) if (g[j] === 'x') { const f = 0.8 + 0.06 * (b - 20) + (b === 23 ? j * 0.01 : 0); note(S, 'V1', b * 16 + j, T[(j >> 1) % 3] + 12, 108 * f, K.GATE, 1, null, { duty: [1, 3, 5, 7][j % 4] }); note(S, 'V2', b * 16 + j, T[(j >> 1) % 3], 100 * f, K.GATE, 1, null, { duty: [7, 5, 3, 1][j % 4] }); }
  }
  // P2: chords voiced and spun at 60 Hz — sparse in the Relay, on the offbeats under the theme, swelling in the gate
  const SPG = ['..x-....x-..x-..', 'x-....x-..x-....', '..x-..x-.x-...x-', 'x-..x-...x-.x-..'];
  for (let b = 6; b < 12; b++) voiced(S, 'P2', b, SPG[b % 2], { i: K.SPIN, v: 86, acc: 100 });
  for (let b = 12; b < 20; b++) voiced(S, 'P2', b, SPG[2 + (b % 2)], { i: K.SPIN, v: 80, acc: 96 });
  for (let b = 20; b < 24; b++) voiced(S, 'P2', b, b === 23 ? 'x-x-x-x-xxxxxxxx' : 'x-------x-------', { i: K.SPIN, v: 76 + 8 * (b - 20), acc: 110, gate: 1 });
  for (let b = 24; b < 32; b++) voiced(S, 'P2', b, SPG[b % 4], { i: K.SPIN, v: 88, acc: 104 });
  voiced(S, 'P2', 35, 'X---------------', { i: K.SPIN, v: 100, acc: 108, gate: 1 });
  // P2_2 in the Relay: a short answer high up at the end of every bar
  pat(S, 'P2_2', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 76, 3), ord: [2, 1, 0, 1], mask: '..........x...x.', vel: [96, 86], i: K.ANS, l: [1] });
  // the acid saw: 16ths from the root, the accents sliding up (the Slide layer); octaves climbing in the gate
  const ac = ['R/1 R/1 O/1? R/1 . /1 R/1 F/1! R/1 R/1 . /1 O/1! R/1 B/1? R/1 O/1 R/1', 'R/1 R/1 O/1? R/1 . /1 R/1 T/1! R/1 R/1 . /1 O/1! R/1 F/1? O/1 N/1! R/1'];
  for (let b = 4; b < 32; b++) {
    if (sec(b) === 3) { if (b >= 22) S.line('SAW', b, b === 23 ? 'R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 O/1 O/1 O/1 O/1' : 'R/2 R/2 R/2 R/2 R/1 R/1 R/1 R/1 O/1 O/1 O/1 O/1', { i: K.ACID, v: 104 + 8 * (b - 22), acc: 124, lo: 33 }); continue; }
    S.line('SAW', b, ac[b % 2], { i: K.ACID, v: sec(b) === 2 ? 84 : 100, acc: sec(b) === 2 ? 112 : 124, soft: sec(b) === 2 ? 74 : 84, lo: 33 });
  }
  S.line('SAW', 32, 'R/1 R/1 O/1? R/1 . /1 R/1 F/1! R/1 R/1 . /7', { i: K.ACID, v: 100, acc: 120, soft: 82, lo: 33 });
  // the kick in three: DPCM body, the pulse's click (P1), the triangle's drop (TRI)
  const kick = (b, g) => { for (let j = 0; j < 16; j++) if (g[j] === 'K') { const t = b * 16 + j; note(S, 'DPCM', t, 0, 127, K.DK); note(S, 'P1', t, 84, 120, K.CLICK); note(S, 'TRI', t, 40, 127, K.KICK); } };
  kick(2, 'K.......K.......'); kick(3, 'K.......K...K.KK');
  for (let b = 4; b < 20; b++) kick(b, b % 4 === 3 ? 'K...K...K...K.K.' : b % 4 === 1 ? 'K...K...K..KK...' : 'K...K...K...K...');
  kick(22, 'K.......K.......'); kick(23, 'K...K...K.K.KKKK');
  for (let b = 24; b < 32; b++) kick(b, b % 4 === 3 ? 'K...K...K..KK.K.' : b % 4 === 1 ? 'K...K...K..KK...' : 'K...K...K...K...');
  for (let b = 32; b < 35; b++) kick(b, b === 34 ? 'K...............' : 'K...K...K...K...');
  kick(35, 'K...............');
  // the second triangle: an offbeat sub, the toms in the fills
  const subL = '. /2 R/2 . /2 R/2 . /2 R/2 . /2 R/2', subF = '. /2 R/2 . /2 R/2 . /2 R/2 . /4';
  const toms = b => [52, 48, 45, 40].forEach((p, j) => note(S, 'TRI_2', b * 16 + 12 + j, p, 120, K.TOM));
  for (let b = 4; b < 34; b++) {
    if (sec(b) === 3) { S.line('TRI_2', b, b < 22 ? 'R/1 . /15' : 'R/1 . /3 R/1 . /3 R/1 . /3 R/1 . /3', { i: K.SUB, v: 120, lo: 28 }); continue; }
    const fill = b % 8 === 3 || b === 31;
    S.line('TRI_2', b, fill ? subF : subL, { i: K.SUB, v: 120, lo: 28 }); if (fill) toms(b);
  }
  // noise: the first machine the hats, the second the clap, open hats, rolls and crashes (DPCM_2 the clap's body)
  const D = { h: [K.HAT, 1, 72], H: [K.HAT, 0, 100], o: [K.OHAT, 1, 90], X: [K.CLAP, 3, 110], r: [K.ROLL, 2, 100], C: [K.CRASH, 3, 112] };
  for (let b = 0; b < 35; b++) {
    const g = b < 2 ? '..h...h...h...h.' : b < 4 ? 'h.hHh.hHh.hHh.hH' : sec(b) === 3 ? (b < 22 ? '................' : 'h.h.h.h.hhhhHHHH') : b === 34 ? 'h.h.h.h.........' : sec(b) === 2 ? 'h.hHh.hHh.hHh.hH' : 'hhHhhhHhhhHhhhHh';
    S.drums('NOI', b, g, D);
  }
  for (let b = 4; b < 35; b++) {
    let g = sec(b) === 3 ? (b === 20 ? 'C...............' : b === 23 ? 'X...X...XXXXrrrr' : b === 22 ? '....X.......X...' : '................')
      : b === 34 ? '....X...........' : b % 4 === 3 ? '..o.X.o...o.X.rr' : '..o.X.o...o.X.o.';
    if ([4, 12, 24, 32].includes(b)) g = 'C' + g.slice(1);
    S.drums('NOI_2', b, g, D);
    for (let j = 0; j < 16; j++) if (g[j] === 'X') note(S, 'DPCM_2', b * 16 + j, 1, 127, K.DK);
  }
  const song = S.done(BARS, 4, [[0, 'Ignition', 4], [4, 'Relay', 0], [12, 'Twin', 5], [20, 'Gate', 6], [24, 'Overdrive', 1], [32, 'Off', 3]]);
  song.tracks.FDS_2.mix = 62; song.tracks.SAW.mix = 78;
  return project('Twin Relay', I, song, [{ hw: 'fc', copy: 1, chips: { '2A03': true, VRC6: true } }, { hw: 'fc', copy: 2, chips: { '2A03': true, FDS: true } }], samples);
}

/* =====================================================================================================================
   2. SLOW MERIDIAN — PCE × 2, twelve wave channels. Radix-like: moist, mid-tempo, D♭, swung 16ths ≈ 106 BPM half-time.
   The first machine sits left of centre, the second right of it. Nothing is held long: the EP chords tremble and
   stop, the lead sings short phrases, its chorus and its canon come from the other machine.
   ===================================================================================================================== */
function slowMeridian() {
  const EPW = [pcw(x => SIN(x) + 0.32 * SIN(2 * x) + 0.1 * SIN(3 * x)), pcw(x => SIN(x) + 0.18 * SIN(2 * x)), pcw(SIN)];
  const LEADW = [pcw(x => SIN(x) + 0.55 * SIN(2 * x) + 0.3 * SIN(3 * x)), pcw(x => SIN(x) + 0.35 * SIN(2 * x) + 0.12 * SIN(3 * x)), pcw(x => SIN(x) + 0.15 * SIN(2 * x))];
  const GLW = [pcw(x => SIN(x) + 0.3 * SIN(2 * x) + 0.15 * SIN(3 * x)), pcw(x => SIN(x) + 0.12 * SIN(2 * x))];
  const MORPH = [pcw(resSaw(8, 1.5)), pcw(resSaw(6, 1.35)), pcw(resSaw(4, 1.2)), pcw(resSaw(3, 1.1)), pcw(resSaw(2, 1.05)), pcw(SIN)];
  const MD = []; for (let k = 0; k < 6; k++) for (let j = 0; j < 6; j++) MD.push(k);
  const { I, K } = eset([
    // a tremolo electric piano: the volume swings every 4 frames, the wave rounds off
    ['EP', { kind: 'pcewave', name: 'Tremolo EP', layers: [Ly({ vol: M([12, 12, 11, 10, 9, 10, 11, 10, 9, 8, 9, 10, 9, 8, 7, 8, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: EPW, duty: M([0, 0, 0, 1, 1, 1, 1, 2], 7) })] }],
    // the lead: the wave opens and rounds as it sings, a late vibrato; a softer copy for the chorus and the canon
    ['LEAD', { kind: 'pcewave', name: 'Sung lead', layers: [
      Ly({ name: 'Sing', vol: M([8, 10, 11, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 9, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 13), nw: LEADW, duty: M([0, 0, 1, 1, 1, 2], 5), pit: vib(18, 1) }),
      Ly({ from: 116, name: 'Lift', vol: M([11, 12, 13, 13, 12, 12, 12, 11, 11, 11, 10, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 11), nw: LEADW, duty: M([0, 0, 0, 1, 1, 2], 5), pit: vib(14, 1) }),
    ] }],
    ['CHORUS', { kind: 'pcewave', name: 'Chorus lead', layers: [Ly({ vol: M([6, 8, 9, 10, 10, 10, 9, 9, 9, 9, 8, 8, 8, 7, 7, 6, 5, 4, 3, 2, 1, 0], -1, 13), nw: LEADW, duty: M([1, 1, 2]), pit: vib(22, 1) })] }],
    ['SIXTH', { kind: 'pcewave', name: 'Sixth below', layers: [Ly({ vol: M([6, 8, 9, 9, 9, 9, 8, 8, 8, 8, 7, 7, 6, 5, 4, 3, 2, 1, 0], -1, 11), nw: [LEADW[2]], pit: vib(24, 1) })] }],
    ['ANSWER', { kind: 'pcewave', name: 'Answer', layers: [Ly({ vol: M([7, 9, 10, 10, 10, 9, 9, 8, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: LEADW, duty: M([1]), pit: vib(16, 1) })] }],
    ['PAD', { kind: 'pcewave', name: 'Morph pad', layers: [Ly({ vol: M([3, 5, 7, 8, 9, 10, 10, 11, 11, 11, 11, 10, 10, 10, 10, 9, 9, 9, 9, 8, 8, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]), nw: MORPH, duty: M(MD), pit: vib(26, 1) })] }],
    ['GLASS', { kind: 'pcewave', name: 'Glass arp', layers: [Ly({ vol: M([10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: GLW, duty: M([0, 1]) })] }],
    ['SPIN', { kind: 'pcewave', name: 'Glass 60 Hz chord', layers: [Ly({ vol: M([9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 1, 0]), nw: GLW, duty: M([0, 1, 1, 1]), cspd: 1, cdir: 2 })] }],
    ['PLUCK', { kind: 'pcewave', name: 'Pluck', layers: [Ly({ vol: M([12, 10, 8, 6, 5, 4, 3, 2, 1, 0]), nw: [pcw(x => SIN(x) + 0.4 * SIN(2 * x))] })] }],
    ['BASS', { kind: 'pcewave', name: 'Round bass', layers: [Ly({ vol: M([14, 14, 13, 13, 12, 12, 11, 11, 10, 10, 9, 8, 6, 4, 2, 0]), nw: [pcw(x => SIN(x) + 0.22 * SIN(2 * x))] })] }],
    ['KICK', { kind: 'pcewave', name: 'Kick', layers: [Ly({ vol: M([15, 15, 15, 14, 12, 10, 8, 6, 4, 2, 0]), nw: [pcw(SIN)], pit: M([128, -48, -32, -24, -24, -16, -16, -12, -12]) })] }],
    ['SNARE', { kind: 'pcewave', name: 'Snare', layers: [Ly({ noi: true, vol: M([13, 11, 9, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([0, 0, -3, -5]) })] }],
    ['GHOST', { kind: 'pcewave', name: 'Ghost snare', layers: [Ly({ noi: true, vol: M([6, 4, 2, 1, 0]) })] }],
    ['HAT', { kind: 'pcewave', name: 'Hat', layers: [Ly({ noi: true, vol: M([7, 3, 1, 0]) })] }],
    ['OHAT', { kind: 'pcewave', name: 'Open hat', layers: [Ly({ noi: true, vol: M([7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] }],
    ['SHK', { kind: 'pcewave', name: 'Shaker', layers: [Ly({ noi: true, vol: M([2, 4, 5, 3, 2, 1, 0]) })] }],
  ]);
  const S = Song({ name: 'meridian', title: 'Slow Meridian', groove: [9, 8] });
  const A = 'Dbmaj7 | Fm7 | Bbm9 | Gbmaj7 Ab6 | Dbmaj7 | Fm7 | Ebm9 | Absus4 Ab';
  const B = 'Gbmaj7 | Fm7 | Ebm9 | Ab6 | Gbmaj7 | Fm7 Bbm9 | Ebm9 | Absus4 Ab';
  S.chords(`Dbmaj7 | Dbmaj7 | Gbmaj7 | Absus4 Ab | ${A} | ${B} | Gbmaj7 | Fm7 | Ebm9 | Absus4 Ab | ${B} | Dbmaj7 | Gbmaj7 | Dbmaj7 | Dbmaj7`);
  const BARS = 36, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  const L = -35, R = 35;
  // the tremolo EP, three voices over both machines (H2, H3 left; H2_2 right): a syncopated comp, short chords
  const EPG = ['x--.....x-..x-..', '..x--...x--.....', 'x--...x--...x-..', '..x--.....x--.x.'];
  for (let b = 0; b < 35; b++) {
    if (sec(b) === 3) continue;
    const g = sec(b) === 0 ? (b % 2 ? '........x--.....' : 'x--.............') : sec(b) === 5 ? (b % 2 ? '........x--.....' : 'x--.....x-......') : EPG[b % 4];
    spread(S, ['H2', 'H3', 'H2_2'], b, g, { i: K.EP, v: sec(b) === 0 || sec(b) === 5 ? 84 : sec(b) === 2 ? 90 : 98, acc: 104, lo: 58, pans: [L, L - 15, R] });
  }
  // the hollow: a pad over the same three voices, a half bar a chord, the wave rounding from saw to sine as it swells
  for (let b = 20; b < 24; b++) spread(S, ['H2', 'H3', 'H2_2'], b, b === 23 ? 'x-------x-----x-' : 'x-------x-------', { i: K.PAD, v: 104, acc: 104, lo: 58, pans: [L, L - 15, R] });
  // the theme: sung on the first machine (left); the other machine doubles it a few cents apart (right) the first
  // time, and at the return answers a bar later as a canon while a sixth below follows it
  const TH = ['. /2 bb5/2 db6/2 f6/3 ^gb6/3 f6/2 db6/2', 'eb6/3 c6/1 . /2 ab5/2 bb5/2 c6/2 eb6/4', 'f6/3 eb6/1 db6/2 bb5/2 . /2 gb5/2 bb5/2 db6/2', 'c6/6 bb5/2 ab5/4 . /4',
    '. /2 bb5/2 db6/2 f6/3 ^ab6/3 f6/2 eb6/2', 'eb6/3 f6/1 . /2 eb6/2 db6/2 bb5/2 db6/4', 'gb6/2 bb6/2 db7/3 bb6/1 gb6/2 f6/2 eb6/2 db6/2', 'db6/3 eb6/1 . /2 ab5/2 c6/4 eb6/4'];
  S.bars('H1', 12, TH, { i: K.LEAD, v: 106, acc: 120, pan: L, tr: -12 });
  S.bars('H1', 24, TH.map((t, k) => (k === 7 ? 'db6/3 eb6/1 . /2 ab5/2 c6/2! eb6/2 ab6/4' : t)), { i: K.LEAD, v: 110, acc: 124, pan: L, tr: -12 });
  S.bars('H1', 32, ['. /2 ab4/2 c5/2 f5/3 ^gb5/3 f5/2 c5/2', 'db5/3 bb4/1 . /2 ab4/2 f4/4 . /4'], { i: K.LEAD, v: 96, pan: L });
  S.echo('H1', 'H1_2', 12, 20, 0, { vs: 0.62, i: K.CHORUS, pan: R + 25, fx: { fine: 3 } });
  S.echo('H1', 'H1_2', 24, 32, 16, { vs: 0.58, i: K.CHORUS, pan: R + 30, fx: { fine: 2 }, spill: 16 });
  S.harm('H1', 'H4_2', 24, 32, [0, 1, 3, 5, 6, 8, 10], -5, { vs: 0.6, i: K.SIXTH, pan: R });
  // the Meridian: the second machine's answer alone, short phrases on the chord's tones
  pat(S, 'H1_2', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 63, 4), ord: [3, 1, 2, 0], mask: '......x.....x...', vel: [96, 88], i: K.ANSWER, l: [2] });
  for (const e of S.raw.H1_2) if (e.s < 12 * 16) e.pan = R + 20;
  // glass arpeggios rolling in 16ths on the second machine; in the hollow and the intro, chords spun at 60 Hz instead
  const gl = { tones: (b, h) => tones(S.chordAt(b, h), 72, 5), ord: [0, 2, 4, 1, 3, 4, 2, 1], mask: 'xx.xx.xx', vel: [92, 76, 84, 72, 88], i: K.GLASS, l: [1] };
  let g = pat(S, 'H3_2', 4, 20, Object.assign({}, gl, { fade: b => (b < 6 ? 0.8 : b >= 12 ? 0.86 : 1) }));
  g = pat(S, 'H3_2', 24, 32, Object.assign({}, gl, g, { mask: 'xxxxx.xx' }));
  pat(S, 'H3_2', 32, 34, Object.assign({}, gl, g, { mask: 'xx.xx.xx', fade: b => (b === 32 ? 0.8 : 0.6) }));
  for (const b of [0, 1, 2, 3]) voiced(S, 'H3_2', b, b === 3 ? '......x-..x-x-x-' : '......x-......x-', { i: K.SPIN, v: 80, acc: 90, lo: 65, pan: R + 15 });
  for (let b = 20; b < 24; b++) voiced(S, 'H3_2', b, b === 23 ? '..x-..x-x-x-x-x-' : '..x-.....x-...x-', { i: K.SPIN, v: 84, acc: 96, lo: 65, pan: R + 15 });
  voiced(S, 'H3_2', 35, 'x-------........', { i: K.SPIN, v: 86, acc: 86, lo: 65, pan: R });
  for (const e of S.raw.H3_2) if (e.pan == null) e.pan = R + 10;
  // plucks on the off-beats (the second machine, far right), away from the return where H4_2 sings the sixth
  for (let b = 0; b < 35; b++) if (sec(b) !== 4) pat(S, 'H4_2', b, b + 1, { tones: (bb, h) => tones(S.chordAt(bb, h), 79, 3), ord: [2, 0, 1], mask: b < 4 || sec(b) === 3 ? '..........x.....' : '...x......x...x.', vel: [88, 80, 84], i: K.PLUCK, l: [1] });
  for (const e of S.raw.H4_2) if (e.pan == null) e.pan = R + 45;
  // the bass (centre): rolling, short, sliding into the turns; in the hollow a note a half bar
  const bA = 'R/3 . /1 R/2 . /4 O/1 R/1 . /2 ^F/2', bB = 'R/3 . /1 R/2 . /2 F/2 . /2 R/1 . /1 ^N/2';
  for (let b = 4; b < 32; b++) S.line('H4', b, sec(b) === 3 ? (b === 23 ? 'R/2 . /6 R/2 . /2 R/1 R/1 ^N/2' : 'R/2 . /6 R/2 . /6') : b % 2 ? bB : bA, { i: K.BASS, v: 112, lo: 37, pan: 0 });
  S.line('H4', 32, bA, { i: K.BASS, v: 106, lo: 37, pan: 0 }); S.line('H4', 33, 'R/3 . /1 R/2 . /10', { i: K.BASS, v: 100, lo: 37, pan: 0 }); S.line('H4', 35, 'R/4 . /12', { i: K.BASS, v: 100, lo: 37, pan: 0 });
  // drums: half time; the return goes two-step
  const KD = { K: [K.KICK, 40, 116], k: [K.KICK, 40, 86], S: [K.SNARE, 76, 100], g: [K.GHOST, 90, 70], h: [K.HAT, 100, 64], H: [K.HAT, 100, 86], o: [K.OHAT, 100, 80], s: [K.SHK, 96, 70] };
  for (let b = 2; b < 35; b++) {
    const s = sec(b), two = ['K.....K...K.....', 'K.........K..k..', 'K.....K...K.....', 'K...K.....K..k.k'];
    S.drums('H5', b, s === 0 ? (b === 3 ? 'K.......K.....k.' : 'K...............') : s === 3 ? (b === 23 ? 'K.......K...K.KK' : 'K...............') : s === 5 ? (b === 34 ? 'K...............' : 'K.....K.........') : s === 4 ? two[b % 4] : b % 4 === 3 ? 'K.....K...k...k.' : 'K.....K.........', KD, { pan: 0 });
    S.drums('H6', b, s === 0 ? '................' : s === 3 ? (b === 23 ? '........S...SgSS' : b === 22 ? '........S.......' : '................') : s === 5 ? (b === 34 ? '................' : '........S.......') : b % 8 === 7 ? '..g.....S..gS.SS' : b % 2 ? '..g.....S..g..g.' : '........S..g....', KD, { pan: L + 15 });
  }
  for (let b = 0; b < 35; b++) {
    let gh = sec(b) === 0 || sec(b) === 5 ? 's.s.s.s.s.s.s.s.' : sec(b) === 3 ? 'h...h...h...h...' : sec(b) === 4 ? 'h.hHh.hoh.hHh.hH' : 'h.hHh.hHh.hHh.hH';
    if ([4, 12, 24].includes(b)) gh = 'o' + gh.slice(1);
    S.drums('H5_2', b, gh, KD, { pan: R + 15 });
    S.drums('H6_2', b, sec(b) === 0 ? '..s...s...s...s.' : sec(b) === 3 ? '......s.......s.' : b % 2 ? '..s..s.s..s..s.s' : '..s...s...s..s.s', KD, { pan: R + 50 });
  }
  const song = S.done(BARS, 4, [[0, 'Dusk', 4], [4, 'Meridian', 0], [12, 'Voices', 5], [20, 'Hollow', 6], [24, 'Return', 1], [32, 'Night', 3]]);
  const P = project('Slow Meridian', I, song, [{ hw: 'pce', copy: 1, chips: { HuC6280: true } }, { hw: 'pce', copy: 2, chips: { HuC6280: true } }]);
  P.master = 130;   // (twelve soft wave channels: brought up to the other demos' loudness)
  return P;
}

/* =====================================================================================================================
   3. CROSS SIGNAL — FC (2A03 + N163 on two channels) + GB + MSX (PSG + SCC). IDM, E minor, swung 16ths ≈ 138 BPM.
   ===================================================================================================================== */
function crossSignal() {
  const HARD = nw(x => (x < 0.5 ? 1 : 0.2 - 1.6 * (x - 0.5)));
  // the N163's voice: two vowels (an open "a" with a strong 2nd and 3rd, a rounder "o") it moves between as it sings
  const VA = nw(x => SIN(x) + 0.7 * SIN(2 * x + 0.4) + 0.45 * SIN(3 * x + 0.2) + 0.12 * SIN(5 * x)), VO = nw(x => SIN(x) + 0.35 * SIN(2 * x + 0.3) + 0.1 * SIN(3 * x));
  const { I, K } = eset([
    ['DK', { name: 'DPCM kit', layers: [Ly({ vol: M([0]) })] }],
    // the hop: five chips, one timbre each, all gated short
    ['HN', { kind: 'n163', name: 'Hop N163', layers: [Ly({ vol: M([15, 14, 12, 10, 7, 4, 0]), nw: [HARD, nw(resSaw(6, 2.4))], duty: M([0, 1]) })] }],
    ['HG', { kind: 'pulse', name: 'Hop pulse', layers: [Ly({ vol: M([14, 13, 11, 9, 6, 3, 0]), duty: M([0, 1]) })] }],
    ['HK', { kind: 'sccwave', name: 'Hop saw', layers: [Ly({ vol: M([15, 15, 13, 11, 8, 4, 0]), nw: [scw(resSaw(8, 1.8)), scw(resSaw(4, 1.4))], duty: M([0, 0, 1]) })] }],
    ['HA', { kind: 'ay', name: 'Hop square', layers: [Ly({ ay: 1, curve: 0.4, vol: M([15, 14, 13, 11, 8, 4, 0]) })] }],
    // the theme's voice, its double and its echo / harmony
    ['VOICE', { kind: 'n163', name: 'Voice', layers: [
      Ly({ name: 'Sing', vol: M([10, 13, 15, 15, 14, 14, 13, 13, 13, 12, 12, 12, 11, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 14), nw: [VA, VO], duty: M([0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1], 4), pit: vib(18, 1) }),
      Ly({ from: 118, name: 'Cry', vol: M([14, 15, 15, 15, 14, 14, 14, 13, 13, 12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 12), nw: [VA, VO], duty: M([0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0], 6), pit: vib(14, 1) }),
    ] }],
    ['VDBL', { kind: 'gbwave', name: 'Wave double', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 15, 15, 11, 11, 11, 11, 11, 11, 7, 7, 7, 7, 4, 4, 4, 0], -1, 14), nw: [gbw(x => SIN(x) + 0.3 * SIN(2 * x) + 0.12 * SIN(3 * x))], pit: vib(22, 1) })] }],
    ['VECHO', { kind: 'ay', name: 'PSG echo', layers: [Ly({ ay: 1, curve: 0.4, vol: M([12, 12, 11, 11, 10, 10, 9, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 10), pit: vib(24, 1) })] }],
    // the rest
    ['SPIN', { kind: 'pulse', name: '60 Hz chord', layers: [Ly({ vol: M([11, 11, 10, 10, 9, 8, 7, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([2, 2, 1, 1, 2, 2, 1], 3), cspd: 1, cdir: 2 })] }],
    ['STAB', { kind: 'pulse', name: 'Stab', layers: [Ly({ vol: M([12, 11, 9, 7, 5, 3, 1, 0]), duty: M([2, 1]) })] }],
    ['BLIP', { kind: 'pulse', name: 'Blip', layers: [Ly({ vol: M([10, 8, 5, 3, 1, 0]), duty: M([0]) })] }],
    ['HOOK', { kind: 'gbwave', name: 'Hook wave', layers: [Ly({ vol: M([15, 15, 15, 11, 11, 11, 7, 7, 4, 4, 0]), nw: [gbw(x => SIN(x) + 0.45 * SIN(2 * x) + 0.2 * SIN(3 * x))] })] }],
    ['CHOP', { kind: 'n163', name: 'Chop', layers: [Ly({ vol: M([13, 15, 14, 12, 10, 8, 5, 2, 0]), nw: [VA, VO], duty: M([0, 0, 1]) })] }],
    ['GATE', { kind: 'sccwave', name: 'Gate', layers: [Ly({ vol: M([11, 10, 8, 6, 3, 0]), nw: [scw(x => SIN(x) + 0.35 * SIN(2 * x) + 0.15 * SIN(3 * x))] })] }],
    ['BASS', { kind: 'sccwave', name: 'Bass', layers: [Ly({ vol: M([15, 15, 14, 14, 13, 12, 11, 10, 8, 0]), nw: [scw(x => SIN(x) + 0.5 * SIN(2 * x) + 0.25 * SIN(3 * x))] })] }],
    ['GHOSTB', { kind: 'sccwave', name: 'Bass ghost', layers: [Ly({ vol: M([9, 8, 6, 4, 2, 0]) })] }],
    ['ZAP', { kind: 'ay', name: 'Zap', layers: [Ly({ ay: 1, curve: 0.4, vol: M([13, 12, 10, 8, 5, 2, 0]), pit: M([0, -48, -48, -48, -48, -48]) })] }],
    ['KICK', { kind: 'tri', name: 'Kick drop', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 0]), pit: M([128, -48, -48, -40, -36, -32, -28]) })] }],
    ['TOM', { kind: 'tri', name: 'Tom', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 15, 0]), pit: M([32, -6, -6, -6, -8, -8, -10, -10]) })] }],
    ['HAT', { kind: 'noise', name: 'Hat', layers: [Ly({ vol: M([8, 4, 2, 0]) })] }],
    ['CRASH', { kind: 'noise', name: 'Crash', layers: [Ly({ vol: M([13, 12, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] }],
    ['SNR', { kind: 'noise', name: 'Snare', layers: [Ly({ vol: M([13, 11, 10, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([2, 1, 0]) })] }],
    ['TICK', { kind: 'noise', name: 'Tick', layers: [Ly({ vol: M([11, 5, 2, 0]), duty: M([1]) })] }],
  ]);
  const samples = [{ name: 'Kick', data: CS.demoKick({ f0: 52, f1: 170, tp: 0.022, dk: 0.12, len: 0.22, gain: 54 }), rate: 15 }];
  const S = Song({ name: 'cross', title: 'Cross Signal', groove: [7, 6] });
  const A = 'Em9 | Em9 D6 | Cmaj7 | Cmaj7 Bm7 | Am9 | Am9 D6 | Gmaj7 | Bsus4 B7';
  const B = 'Cmaj7 | D6 | Bm7 | Em9 | Am9 | D6 | Gmaj7 | Bsus4 B7';
  S.chords(`Em9 | Em9 | Cmaj7 | Bsus4 B7 | ${A} | ${B} | Am9 | Am9 | Cmaj7 | Bsus4 B7 | ${B} | Em9 | Cmaj7 | Em9 | Em9`);
  const BARS = 36, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  // the hop: one arpeggio, each note on the next machine's channel (its own timbre; the GB's notes left and right in turn)
  const HOP = [['N1', K.HN, null], ['G1', K.HG, -100], ['K1', K.HK, null], ['P1', K.HG, null], ['A1', K.HA, null], ['G1', K.HG, 100]];
  const ORD = [0, 2, 4, 1, 3, 5, 3, 1], OCT = [0, 12, 0, 0, 12, 0, 12];
  let n = 0;
  const hop = (a, b, mask, o) => {
    o = o || {};
    for (let bar = a; bar < b; bar++) for (let j = 0; j < 16; j++) {
      if (mask[j % mask.length] !== 'x') continue;
      const T = tones(S.chordAt(bar, j >= 8), (o.lo || 59) + (o.climb ? o.climb(bar) : 0), 6), [id, i, pan] = HOP[n % HOP.length];
      const v = [124, 98, 110, 102, 116][n % 5] * (o.fade ? o.fade(bar) : 1);
      note(S, id, bar * 16 + j, T[ORD[n % ORD.length] % T.length] + OCT[n % OCT.length], v, i, 1, pan); n++;
    }
  };
  hop(0, 4, 'x.x.x.x.x.x.x.x.', { fade: b => 0.76 + 0.06 * b });
  hop(4, 12, 'xxx.xx.xxx.xx.xx');
  hop(12, 20, 'x.xx.x.x', { fade: () => 0.82 });
  hop(20, 24, 'x', { climb: b => 3 * (b - 20), fade: b => 0.84 + 0.05 * (b - 20) });
  hop(24, 32, 'xxxxxxx.');
  hop(32, 35, 'x.x.x.x.x.x.....', { fade: b => [0.8, 0.66, 0.52][b - 32] });
  // the theme: the N163's voice; the GB's wave doubles it a few cents apart, the PSG echoes it a dotted eighth later,
  // and at the return sings a third below instead
  const TH = ['. /2 e5/2 g5/2 b5/3 ^c6/3 b5/2 g5/2', 'a5/3 f#5/1 . /2 d5/2 e5/2 f#5/2 a5/4', 'b5/3 a5/1 f#5/2 d5/2 . /2 b4/2 d5/2 f#5/2', 'g5/6 f#5/2 e5/4 . /4',
    '. /2 e5/2 a5/2 c6/3 ^d6/3 c6/2 b5/2', 'a5/3 b5/1 . /2 a5/2 f#5/2 d5/2 f#5/4', 'b5/2 d6/2 f#6/3 e6/1 d6/2 b5/2 g5/2 f#5/2', 'e5/3 f#5/1 . /2 b4/2 d#5/4 f#5/4'];
  S.bars('N2', 12, TH, { i: K.VOICE, v: 106, acc: 122 });
  S.bars('N2', 24, TH.map((t, k) => (k === 7 ? 'e5/3 f#5/1 . /2 b5/2! d#6/4 f#6/4' : t)), { i: K.VOICE, v: 110, acc: 124 });
  for (const [a, b] of [[12, 20], [24, 32]]) S.echo('N2', 'GW', a, b, 0, { vs: 0.8, i: K.VDBL, fx: { fine: 3 }, pan: 0 });
  S.echo('N2', 'A2', 12, 20, 3, { vs: 0.62, i: K.VECHO, spill: 3 });
  S.harm('N2', 'A2', 24, 32, [0, 2, 4, 6, 7, 9, 11], -2, { vs: 0.7, i: K.VECHO, chrom: -4 });
  // the N163's second channel before the theme: vowel chops (Cross), the break's stutter, the last word
  pat(S, 'N2', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 64, 4), ord: [0, 0, 2, 1, 3], mask: '....x..x..x.....', vel: [110, 100, 116], i: K.CHOP, l: [1, 1, 2] });
  for (let b = 20; b < 24; b++) S.put('N2', b, b === 23 ? 'e5/1 e5/1 g5/1 g5/1 b5/1 b5/1 e6/1 e6/1 g6/1 g6/1 b6/1 b6/1 d#7/4!' : b % 2 ? '. /4 a5/1 a5/1 . /2 c6/2 . /2 b5/1 a5/1 . /2' : 'e5/2 . /2 e5/1 e5/1 . /2 g5/2 . /6', { i: K.CHOP, v: 112, acc: 127, fx: { rtg: 3 } });
  S.put('N2', 32, '. /2 e5/2 g5/2 b5/3 ^c6/3 b5/2 g5/2', { i: K.VOICE, v: 96 }); S.put('N2', 33, 'g5/6 f#5/2 e5/4 . /4', { i: K.VOICE, v: 90 });
  // the SCC bass (K4) and its ghost an octave up (K5 reads K4's wave), from the first part
  const bA = 'R/2 . /1 R/1 . /2 O/1 R/1 . /2 R/1 . /1 F/2 N/2', bB = 'R/2 . /1 R/1 . /2 R/1 . /1 T/2 . /2 F/1 O/1 N/2';
  for (let b = 4; b < 32; b++) {
    S.line('K4', b, sec(b) === 3 ? (b < 22 ? 'R/1 . /15' : 'R/1 . /7 R/1 . /3 R/1 R/1 R/1 R/1') : b % 2 ? bB : bA, { i: K.BASS, v: 116, lo: 28 });
    if (sec(b) !== 3) S.line('K5', b, b % 2 ? '. /6 O/1 . /9' : '. /11 O/1 . /4', { i: K.GHOSTB, v: 96, lo: 28 });
  }
  S.line('K4', 32, bA, { i: K.BASS, v: 110, lo: 28 }); S.line('K4', 33, 'R/2 . /1 R/1 . /12', { i: K.BASS, v: 104, lo: 28 }); S.line('K4', 35, 'R/2 . /14', { i: K.BASS, v: 100, lo: 28 });
  S.line('K5', 21, '. /12 O/1 . /3', { i: K.GHOSTB, v: 90, lo: 28 });
  // the SCC gate: the chord's 3rd and 7th chopped (K2, K3) under the theme, the return and the build
  const gate = (a, b, mask) => { for (let bar = a; bar < b; bar++) { const m = typeof mask === 'function' ? mask(bar) : mask; for (let j = 0; j < 16; j++) { if (m[j] !== 'x') continue; const T = colour(S, bar, j >= 8, 62); note(S, 'K2', bar * 16 + j, T[0], 96, K.GATE); note(S, 'K3', bar * 16 + j, T[1], 92, K.GATE); } } };
  gate(2, 4, '..........x...x.'); gate(12, 20, 'x.xx.x.xx.x.xx.x'); gate(22, 24, b => (b === 23 ? 'xxxxxxxxxxxxxxxx' : 'x.x.x.x.x.x.x.x.')); gate(24, 32, 'x.xx.xx.x.xx.xxx');
  // GB: stabs on the second pulse, left and right (the Cross and the return), the wave's hook before the theme
  pat(S, 'G2', 4, 32, { tones: (b, h) => tones(S.chordAt(b, h), 67, 4).slice(1), ord: [0, 2, 1], mask: '..x...x...x..x..', vel: [100, 90, 106], i: K.STAB, l: [1], skip: b => sec(b) === 2 || sec(b) === 3 });
  for (const e of S.raw.G2) e.pan = (e.s % 8 < 4) ? -60 : 60;
  const HK = ['e5/1 . /1 g5/1 b5/2 . /1 a5/1 g5/1 . /2 e5/1 d5/1 . /4', '. /2 b5/1 d6/1 . /1 b5/1 a5/2 . /2 g5/1 . /1 e5/2 . /2'];
  for (let b = 4; b < 12; b++) if (b % 2 === 0 || b === 11) S.put('GW', b, HK[(b >> 1) % 2], { i: K.HOOK, v: 100, acc: 118, pan: 0 });
  for (let b = 20; b < 24; b++) pat(S, 'GW', b, b + 1, { tones: (bb, h) => tones(S.chordAt(bb, h), 71, 3), ord: [2, 1, 0], mask: '..............x.', vel: [92], i: K.HOOK, l: [1] });
  // the 2A03's second pulse: chords spun at 60 Hz (the Cross, the build, the return), blips under the theme
  const SPG = ['..x-....x-..x-..', 'x-....x-..x-....', '..x-..x-.x-...x-', 'x-..x-...x-.x-..'];
  for (let b = 4; b < 12; b++) voiced(S, 'P2', b, SPG[b % 2], { i: K.SPIN, v: 86, acc: 100, lo: 64 });
  pat(S, 'P2', 12, 20, { tones: (b, h) => tones(S.chordAt(b, h), 79, 3), ord: [2, 0, 1], mask: '............x.x.', vel: [96, 84], i: K.BLIP, l: [1] });
  for (let b = 22; b < 24; b++) voiced(S, 'P2', b, b === 23 ? 'x-x-x-x-xxxxxxxx' : 'x-------x-------', { i: K.SPIN, v: 88, acc: 110, lo: 64, gate: 1 });
  for (let b = 24; b < 32; b++) voiced(S, 'P2', b, SPG[b % 4], { i: K.SPIN, v: 88, acc: 104, lo: 64 });
  voiced(S, 'P2', 35, 'X---------------', { i: K.SPIN, v: 100, acc: 104, lo: 64, gate: 1 });
  // the PSG: the chops' echo before the theme; zaps at the turns
  S.echo('N2', 'A2', 4, 12, 3, { vs: 0.55, i: K.VECHO });
  for (const b of [3, 11, 19, 23, 27, 31]) S.put('A3', b, '. /12 c6/1 . /1 g6/1 c7/1', { i: K.ZAP, v: 108 });
  // drums: the kick on DPCM and the 2A03 triangle (its toms in the fills), hats and crashes on the 2A03 noise, the snare
  // on the GB's noise (left / right)
  const kick = (b, g) => { for (let j = 0; j < 16; j++) if (g[j] === 'K') { note(S, 'DPCM', b * 16 + j, 0, 127, K.DK); note(S, 'TRI', b * 16 + j, 40, 127, K.KICK); } };
  const brk = ['K.....K...K.....', 'K.K.......K..K..', 'K.....KK..K.....', 'K.K..K....K.....'];
  for (let b = 3; b < 36; b++) {
    const g = b === 3 ? '........K.K.K.KK' : sec(b) === 3 ? (b < 22 ? '................' : b === 23 ? 'K.K.K.K.KKKKKKKK' : 'K.......K.......') : b === 35 ? 'K...............' : b === 34 ? 'K.....K.........' : brk[b % 4];
    kick(b, g);
    if (b % 4 === 3 && sec(b) !== 3 && b > 3 && b < 32) [55, 52, 48, 45].forEach((p, j) => note(S, 'TRI', b * 16 + 12 + j, p, 120, K.TOM));
  }
  const D = { h: [K.HAT, 1, 70], H: [K.HAT, 0, 98], t: [K.TICK, 4, 90], S: [K.SNR, 4, 110], s: [K.SNR, 4, 70], C: [K.CRASH, 3, 112] };
  const hat = ['h.hth.hHh.hth.hH', 'hhhth.hHh.hthhhH', 'h.hth.hHh.hth.hH', 'hthth.hHhthththt'];
  for (let b = 0; b < 35; b++) {
    let g = b < 3 ? 't...t...t...t.t.' : sec(b) === 3 ? (b < 22 ? '..t...t...t...t.' : 'h.h.h.h.hhhhHHHH') : b === 34 ? 'h.h.h.h.........' : hat[b % 4];
    if ([4, 12, 24, 32].includes(b)) g = 'C' + g.slice(1);
    S.drums('NOI', b, g, D);
  }
  const sn = ['....S.......S...', '....S..s....S.s.', '....S.......S...', '....S..s..s.S...'];
  for (let b = 4; b < 35; b++) S.drums('GN', b, sec(b) === 3 ? (b === 23 ? '....S...S.S.SSSS' : b === 22 ? '........S.......' : '................') : b === 34 ? '....S...........' : sn[b % 4], D, { pan: b % 2 ? 40 : -40 });
  const song = S.done(BARS, 4, [[0, 'Scan', 4], [4, 'Cross', 0], [12, 'Signal', 5], [20, 'Static', 6], [24, 'Crossfire', 1], [32, 'Off', 3]]);
  return project('Cross Signal', I, song, [{ hw: 'fc', copy: 1, chips: { '2A03': true, N163: 2 } }, { hw: 'gb', copy: 1, chips: { DMG: true } }, { hw: 'msx', copy: 1, chips: { SCC: true, PSG: true } }], samples);
}

CS.DEMOS = CS.DEMOS || {};
(CS.DEMOS.multi = CS.DEMOS.multi || []).push(
  { id: 'twin', title: 'Twin Relay', genre: 'glitch', key: 'Am', chip: 'FC (VRC6) + FC (FDS)', make: twinRelay },
  { id: 'meridian', title: 'Slow Meridian', genre: 'demoscene', key: 'Db', chip: 'PCE × 2', make: slowMeridian },
  { id: 'cross', title: 'Cross Signal', genre: 'idm', key: 'Em', chip: 'FC (N163) + GB + MSX (PSG + SCC)', make: crossSignal },
);
})(typeof globalThis !== 'undefined' ? globalThis : this);
