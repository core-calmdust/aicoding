/* BIT8YTE — more demos for the stack (CS.DEMOS.multi, after js/core/demos-multi.js). Electronica as the other demos
   (こあ 2026-12-16): patterns more than melodies, no long held tones, no metal, no bare FM; a hard synth arpeggiator is
   welcome; the Radix-like song stays moist and mid-tempo. Each song stacks another set of machines, for a sound only
   the stack can make:
     FC × 2      TWIN RELAY      glitch electro, A minor, ≈ 138 BPM: two Famicoms, one with the VRC6 and one with the FDS —
                                 the FDS a hard arpeggiator, the VRC6's pulses relaying cells, its saw an acid bass, a
                                 kick in four layers across both machines (two DPCM bodies, a pulse click, a triangle drop).
     PCE × 2     SLOW MERIDIAN   Radix-like, D♭, ≈ 106 BPM half-time: twelve wave channels, the first machine left of
                                 centre and the second right of it — a tremolo EP spread over both, the lead and its
                                 answer from the other machine, rolling glass arpeggios, soft breaks.
     FC+GB+MSX   CROSS SIGNAL    IDM, E minor, ≈ 138 BPM: one arpeggio hopping from machine to machine note by note
                                 (the N163, the GB's pulse, the SCC, the 2A03's pulse, the PSG), so its timbre and its
                                 side change on every 16th; the SCC bass and its ghost, a broken beat over three chips.
   Written with the tools of js/core/demos.js (CS.demoSong) and js/core/demos-fc.js (CS.demoPat, CS.demoKick). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const Song = CS.demoSong, chordOf = CS.demoChord, pat = CS.demoPat, tones = CS.demoTones;
function eset(list) { const I = [], K = {}; for (const [key, o] of list) { K[key] = I.length; I.push(Object.assign({ color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); } return { I, K }; }
const SIN = x => Math.sin(2 * Math.PI * x);
const norm = f => { let m = 0; for (let i = 0; i < 64; i++) m = Math.max(m, Math.abs(f(i / 64))); return x => f(x) / (m || 1); };
const wave = (n, top, f) => { const g = norm(f); return Array.from({ length: n }, (_, i) => Math.max(0, Math.min(top, Math.round(top / 2 + top / 2 * g(i / n))))); };
const pcw = f => wave(32, 31, f), scw = f => wave(32, 255, f), nw = f => wave(32, 15, f), gbw = f => wave(32, 15, f), fdw = f => wave(64, 63, f);
const resSaw = (K, q) => x => { let s = 0; for (let k = 1; k <= K; k++) s += SIN(k * x) / k * (k === K ? q : 1); return s; };
const SAWF = x => 1 - 2 * x, SQF = x => (x < 0.5 ? 1 : -1);
const project = (title, I, song, units, samples) => ({ v: 1, av: 2, hw: 'multi', title, author: 'BIT8YTE', copyright: '', chips: {}, insts: I, samples: samples || [], songs: [song], units });
const note = (S, id, at, p, v, i, l, pan) => S.add(id, at, { s: 0, l: l || 1, ps: [p], v, slur: false, port: 0, gate: 1, pan: pan == null ? null : pan }, { i });
const rootOf = (S, b, h, lo) => { let r = chordOf(S.chordAt(b, h)).pc; while (r < lo) r += 12; while (r >= lo + 12) r -= 12; return r; };

/* =====================================================================================================================
   1. TWIN RELAY — FC × 2: the first with the VRC6, the second with the FDS. Electro, A minor, swung 16ths ≈ 138 BPM.
   ===================================================================================================================== */
function twinRelay() {
  const TRI = Array(8).fill(1).concat(Array(16).fill(7), Array(8).fill(1));
  const { I, K } = eset([
    ['DK', { name: 'DPCM kit', layers: [Ly({ vol: M([0]) })] }],
    // the FDS arpeggiator: a gated saw, a square, a growl on the accents (a 1:1 modulator: whole ratios, no metal)
    ['ARP', { kind: 'fds', name: 'FDS arp', layers: [
      Ly({ name: 'Saw', vol: M([15, 15, 13, 11, 8, 4, 0]), curve: 0.5, fdsw: [fdw(SAWF)] }),
      Ly({ from: 100, name: 'Square', vol: M([15, 15, 14, 12, 9, 5, 0]), curve: 0.5, fdsw: [fdw(SQF)] }),
      Ly({ from: 118, name: 'Growl', vol: M([15, 15, 15, 14, 12, 10, 7, 3, 0]), curve: 0.5, fdsw: [fdw(SAWF)], fmod: { tab: TRI.slice(), depth: 30, rate: 16, rel: true, delay: 0 } }),
    ] }],
    // the VRC6: relay cells stepping through the eight duties, the saw an acid bass (the accent slides up into the note)
    ['RELAY', { kind: 'vpulse', name: 'Relay', layers: [
      Ly({ name: 'Tick', vol: M([15, 13, 11, 9, 7, 5, 3, 1, 0]) }),
      Ly({ from: 116, name: 'Ring', vol: M([15, 14, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) }),
    ] }],
    ['ACID', { kind: 'saw', name: 'Acid saw', layers: [
      Ly({ name: 'Pluck', vol: M([15, 14, 12, 11, 10, 9, 8, 8, 7, 0]) }),
      Ly({ from: 116, name: 'Slide', vol: M([15, 15, 14, 13, 12, 11, 10, 9, 0]), pit: M([-48, 16, 16, 16, 0]) }),
    ] }],
    // the 2A03s
    ['CLICK', { kind: 'pulse', name: 'Kick click', layers: [Ly({ vol: M([15, 13, 9, 5, 2, 0]), duty: M([2, 1, 0]), pit: M([0, -112, -112, -112, -112]) })] }],
    ['STAB', { kind: 'pulse', name: 'Offbeat stab', layers: [Ly({ vol: M([12, 11, 9, 7, 5, 3, 1, 0]), duty: M([1, 0]) })] }],
    ['HOOK', { kind: 'pulse', name: 'Hook', layers: [
      Ly({ name: 'Pluck', vol: M([14, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([2, 1, 1, 2]) }),
      Ly({ from: 120, name: 'Bite', vol: M([15, 15, 14, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([2, 2, 1]), arp: M([12, 0]) }),
    ] }],
    ['ECHO', { kind: 'pulse', name: 'Hook echo', layers: [Ly({ vol: M([9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([1, 0]) })] }],
    ['KICK', { kind: 'tri', name: 'Kick drop', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 0]), pit: M([128, -48, -48, -40, -36, -32, -28]) })] }],
    ['SUB', { kind: 'tri', name: 'Sub', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 15, 15, 0]) })] }],
    ['HAT', { kind: 'noise', name: 'Hat', layers: [Ly({ vol: M([8, 4, 2, 0]) })] }],
    ['OHAT', { kind: 'noise', name: 'Open hat', layers: [Ly({ vol: M([8, 8, 7, 6, 5, 4, 3, 2, 1, 0]) })] }],
    ['CLAP', { kind: 'noise', name: 'Clap', layers: [Ly({ vol: M([12, 3, 11, 3, 11, 9, 7, 5, 4, 3, 2, 1, 0]) })] }],
    ['ROLL', { kind: 'noise', name: 'Roll', layers: [Ly({ vol: M([12, 6, 3, 0]) })] }],
  ]);
  const samples = [
    { name: 'Kick', data: CS.demoKick({ f0: 50, f1: 190, tp: 0.02, dk: 0.13, len: 0.24, gain: 50 }), rate: 15 },
    { name: 'Snare', data: CS.demoSnare({ tone: 200, dk: 0.07, gain: 52 }), rate: 15 },
  ];
  const S = Song({ name: 'twin', title: 'Twin Relay', groove: [7, 6] });
  const A = 'Am9 | Am9 | Fmaj7 | Fmaj7 | Dm9 | Dm9 | Em7 | Em7';
  S.chords(`Am9 | Am9 | Am9 | Am9 | ${A} | ${A} | Fmaj7 | Fmaj7 | G6 | G6 | ${A} | Am9 | Am9`);
  const BARS = 34, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  // FDS (the second machine): the arpeggiator, the chord's five tones up and down, an octave jump on a cycle of three
  const arp = { tones: (b, h) => tones(S.chordAt(b, h), 57, 5), ord: [0, 1, 2, 3, 4, 3, 2, 1], oct: [0, 0, 12], vel: [124, 92, 104, 96, 112], i: K.ARP, l: [1] };
  let o = pat(S, 'FDS_2', 0, 4, Object.assign({}, arp, { mask: 'x.x.x.x.x.x.xxxx', fade: b => 0.78 + 0.06 * b }));
  o = pat(S, 'FDS_2', 4, 20, Object.assign({}, arp, o, { mask: 'xxx.xx.xxx.xx.xx' }));
  o = pat(S, 'FDS_2', 20, 24, Object.assign({}, arp, o, { tones: (b, h) => tones(S.chordAt(b, h), 57 + 3 * (b - 20), 5), mask: 'x', oct: [0, 12], vel: [127, 100, 124, 104] }));
  o = pat(S, 'FDS_2', 24, 32, Object.assign({}, arp, o, { mask: 'xxxxxxx.', ord: [0, 2, 4, 1, 3, 4, 2, 0] }));
  pat(S, 'FDS_2', 32, BARS, Object.assign({}, arp, o, { mask: 'x.x.x.x.x.......', fade: b => [0.8, 0.6][b - 32] }));
  // VRC6: two relay cells — five 16ths on V1, seven on V2 — the duty a step wider every note (fx.duty, 0-7)
  const rel1 = { tones: (b, h) => tones(S.chordAt(b, h), 69, 4), ord: [0, 2, 1, 3, 2], mask: 'x.xx.', duty: [0, 1, 2, 3, 4, 5, 6, 7], vel: [110, 96, 104, 118], i: K.RELAY };
  const rel2 = { tones: (b, h) => tones(S.chordAt(b, h), 64, 4), ord: [3, 1, 2, 0], mask: '..x.x.x', duty: [7, 5, 3, 1, 2, 4, 6], vel: [100, 92, 116], i: K.RELAY };
  let r1 = pat(S, 'V1', 4, 20, rel1), r2 = pat(S, 'V2', 12, 20, rel2);
  r1 = pat(S, 'V1', 24, 32, Object.assign({}, rel1, r1, { mask: 'x.xx.xx' }));
  pat(S, 'V2', 24, 32, Object.assign({}, rel2, r2));
  // the gate (bars 20-24): the relay chops the chord's top in 16ths, a little louder each bar
  pat(S, 'V2', 20, 24, { tones: (b, h) => tones(S.chordAt(b, h), 69, 3), ord: [0, 1, 2, 1], mask: 'x.xxx.xx', vel: [96, 104, 112, 120], duty: [1, 3], i: K.RELAY, fade: b => 0.85 + 0.05 * (b - 20) });
  // the acid saw: 16ths from the root, the accents sliding up (the Slide layer)
  const ac = ['R/1 R/1 O/1? R/1 . /1 R/1 F/1! R/1 R/1 . /1 O/1! R/1 B/1? R/1 O/1 R/1', 'R/1 R/1 O/1? R/1 . /1 R/1 T/1! R/1 R/1 . /1 O/1! R/1 F/1? O/1 N/1! R/1'];
  for (let b = 4; b < 32; b++) { if (sec(b) === 3) { S.line('SAW', b, 'R/2 R/2 R/2 R/2 R/1 R/1 R/1 R/1 O/1 O/1 O/1 O/1', { i: K.ACID, v: 100 + 4 * (b - 20), acc: 124, lo: 33 }); continue; } S.line('SAW', b, ac[b % 2], { i: K.ACID, v: 100, acc: 124, soft: 84, lo: 33 }); }
  S.line('SAW', 32, 'R/2 . /14', { i: K.ACID, v: 110, lo: 33 });
  // the kick in four: DPCM body, the pulse's click (P1), the triangle's drop (TRI); the second machine's triangle a sub
  const kick = (b, g) => { for (let j = 0; j < 16; j++) if (g[j] === 'K') { const t = b * 16 + j; note(S, 'DPCM', t, 0, 127, K.DK); note(S, 'P1', t, 84, 120, K.CLICK); note(S, 'TRI', t, 40, 127, K.KICK); } };
  for (let b = 2; b < 4; b++) kick(b, b === 3 ? 'K...K...K...K.KK' : 'K.......K.......');
  for (let b = 4; b < 20; b++) kick(b, b % 4 === 3 ? 'K...K...K...K.K.' : 'K...K...K...K...');
  for (let b = 20; b < 24; b++) kick(b, b === 23 ? 'K.K.K.K.KKKKKKKK' : 'K.......K.......');
  for (let b = 24; b < 32; b++) kick(b, b % 4 === 3 ? 'K...K...K..KK.K.' : 'K...K...K...K...');
  kick(32, 'K...............');
  for (let b = 4; b < 32; b++) if (sec(b) !== 3) S.line('TRI_2', b, '. /2 R/2 . /2 R/2 . /2 R/2 . /2 R/2', { i: K.SUB, v: 120, lo: 28 });
  for (let b = 20; b < 24; b++) S.line('TRI_2', b, 'R/1 . /3 R/1 . /3 R/1 . /3 R/1 . /3', { i: K.SUB, v: 120, lo: 28 });
  // P2: offbeat stabs (the chord's 3rd, 7th, 9th in turn) from the second part
  pat(S, 'P2', 12, 20, { tones: (b, h) => tones(S.chordAt(b, h), 64, 4).slice(1), ord: [0, 2, 1], mask: '..x.', vel: [104, 96, 110], i: K.STAB, l: [1] });
  pat(S, 'P2', 24, 32, { tones: (b, h) => tones(S.chordAt(b, h), 64, 4).slice(1), ord: [0, 2, 1, 2], mask: '..x...xx..x...x.', vel: [108, 96, 112], i: K.STAB, l: [1] });
  // the second machine's pulses: a staccato hook (Twin, Overdrive) and its echo three 16ths later
  const HK = ['a5/1 . /1 c6/1 e6/1! . /2 d6/1 . /1 c6/1 . /1 a5/1 . /3 g5/1', '. /2 a5/1 c6/1 . /1 e6/1 g6/1! . /1 e6/1 . /3 d6/1 c6/1 . /1',
    'a5/1 . /1 c6/1 f6/1! . /2 e6/1 . /1 c6/1 . /1 a5/1 . /3 f5/1', '. /2 g5/1 b5/1 . /1 d6/1 e6/1! . /1 d6/1 . /1 b5/1 . /1 g5/1 e5/1 . /1'];
  for (const a of [12, 24]) for (let k = 0; k < 8; k++) S.put('P1_2', a + k, HK[(Math.floor(k / 2) * 2 + (k % 2)) % 4], { i: K.HOOK, v: 108, acc: 124 });
  S.echo('P1_2', 'P2_2', 12, 20, 3, { vs: 0.7, i: K.ECHO }); S.echo('P1_2', 'P2_2', 24, 32, 3, { vs: 0.7, i: K.ECHO });
  pat(S, 'P2_2', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 76, 3), ord: [2, 1, 0], mask: '......x.......x.', vel: [92, 84], i: K.ECHO, l: [1] });
  // noise: the first machine the hats, the second the clap, open hats and rolls (DPCM_2 the snare's body)
  const D = { h: [K.HAT, 1, 72], H: [K.HAT, 0, 100], o: [K.OHAT, 1, 90], X: [K.CLAP, 3, 110], r: [K.ROLL, 2, 100] };
  for (let b = 0; b < 33; b++) S.drums('NOI', b, b < 2 ? '..h...h...h...h.' : sec(b) === 3 ? 'h.h.h.h.hhhhHHHH' : b === 32 ? 'h.h.h.h.........' : 'hhHhhhHhhhHhhhHh', D);
  for (let b = 4; b < 32; b++) {
    const g = sec(b) === 3 ? (b === 23 ? 'X...X...XXXXrrrr' : '........X.......') : b % 4 === 3 ? '..o.X.o...o.X.rr' : '..o.X.o...o.X.o.';
    S.drums('NOI_2', b, g, D);
    const sn = g.replace(/[^X]/g, '.').replace(/X/g, 'S'); for (let j = 0; j < 16; j++) if (sn[j] === 'S') note(S, 'DPCM_2', b * 16 + j, 1, 127, K.DK);
  }
  S.drums('NOI_2', 32, '....X...........', D);
  const song = S.done(BARS, 4, [[0, 'Ignition', 4], [4, 'Relay', 0], [12, 'Twin', 5], [20, 'Gate', 6], [24, 'Overdrive', 1], [32, 'Off', 3]]);
  song.tracks.FDS_2.mix = 76; song.tracks.SAW.mix = 86;
  return project('Twin Relay', I, song, [{ hw: 'fc', copy: 1, chips: { '2A03': true, VRC6: true } }, { hw: 'fc', copy: 2, chips: { '2A03': true, FDS: true } }], samples);
}

/* =====================================================================================================================
   2. SLOW MERIDIAN — PCE × 2, twelve wave channels. Radix-like: moist, mid-tempo, D♭, swung 16ths ≈ 106 BPM half-time.
   The first machine sits left of centre, the second right of it. Nothing is held long: the EP chords tremble and
   stop, the lead sings short phrases and the other machine answers.
   ===================================================================================================================== */
function slowMeridian() {
  const EPW = [pcw(x => SIN(x) + 0.32 * SIN(2 * x) + 0.1 * SIN(3 * x)), pcw(x => SIN(x) + 0.18 * SIN(2 * x)), pcw(SIN)];
  const LEADW = [pcw(x => SIN(x) + 0.5 * SIN(2 * x) + 0.25 * SIN(3 * x)), pcw(x => SIN(x) + 0.3 * SIN(2 * x) + 0.1 * SIN(3 * x))];
  const GLW = [pcw(x => SIN(x) + 0.3 * SIN(2 * x) + 0.15 * SIN(3 * x)), pcw(x => SIN(x) + 0.12 * SIN(2 * x))];
  const vib = (w, d) => M(Array(w).fill(0).concat([2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2].map(x => x * (d || 1))), w);
  const { I, K } = eset([
    // a tremolo electric piano: the volume swings every 4 frames, the wave rounds off
    ['EP', { kind: 'pcewave', name: 'Tremolo EP', layers: [Ly({ vol: M([12, 12, 11, 10, 9, 10, 11, 10, 9, 8, 9, 10, 9, 8, 7, 8, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: EPW, duty: M([0, 0, 0, 1, 1, 1, 1, 2], 7) })] }],
    ['LEAD', { kind: 'pcewave', name: 'Soft lead', layers: [Ly({ vol: M([9, 11, 12, 12, 12, 11, 11, 11, 10, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: LEADW, duty: M([0, 0, 1]), pit: vib(14, 1) })] }],
    ['ANSWER', { kind: 'pcewave', name: 'Answer', layers: [Ly({ vol: M([7, 9, 10, 10, 10, 9, 9, 8, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: LEADW, duty: M([1]), pit: vib(16, 1) })] }],
    ['GLASS', { kind: 'pcewave', name: 'Glass arp', layers: [Ly({ vol: M([10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: GLW, duty: M([0, 1]) })] }],
    ['PLUCK', { kind: 'pcewave', name: 'Pluck', layers: [Ly({ vol: M([12, 10, 8, 6, 5, 4, 3, 2, 1, 0]), nw: [pcw(x => SIN(x) + 0.4 * SIN(2 * x))] })] }],
    ['BASS', { kind: 'pcewave', name: 'Round bass', layers: [Ly({ vol: M([14, 14, 13, 13, 12, 12, 11, 11, 10, 10, 9, 8, 6, 4, 2, 0]), nw: [pcw(x => SIN(x) + 0.22 * SIN(2 * x))] })] }],
    ['KICK', { kind: 'pcewave', name: 'Kick', layers: [Ly({ vol: M([15, 15, 15, 14, 12, 10, 8, 6, 4, 2, 0]), nw: [pcw(SIN)], pit: M([128, -48, -32, -24, -24, -16, -16, -12, -12]) })] }],
    ['SNARE', { kind: 'pcewave', name: 'Snare', layers: [Ly({ noi: true, vol: M([13, 11, 9, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([0, 0, -3, -5]) })] }],
    ['GHOST', { kind: 'pcewave', name: 'Ghost snare', layers: [Ly({ noi: true, vol: M([6, 4, 2, 1, 0]) })] }],
    ['HAT', { kind: 'pcewave', name: 'Hat', layers: [Ly({ noi: true, vol: M([7, 3, 1, 0]) })] }],
    ['SHK', { kind: 'pcewave', name: 'Shaker', layers: [Ly({ noi: true, vol: M([2, 4, 5, 3, 2, 1, 0]) })] }],
  ]);
  const S = Song({ name: 'meridian', title: 'Slow Meridian', groove: [9, 8] });
  const A = 'Dbmaj7 | Bbm9 | Gbmaj7 | Ab6 | Fm7 | Bbm9 | Ebm9 | Ab6';
  S.chords(`Dbmaj7 | Dbmaj7 | Gbmaj7 | Gbmaj7 | ${A} | ${A} | Gbmaj7 | Fm7 | Ebm9 | Ab6 | ${A} | Dbmaj7 | Dbmaj7`);
  const BARS = 34, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  const L = -35, R = 35;
  // the tremolo EP, three voices over both machines (H2, H3 left; H2_2 right): a syncopated comp, short chords
  const EPG = ['x--.....x-..x-..', '..x--...x--.....', 'x--...x--...x-..', '..x--.....x--.x.'];
  for (let b = 0; b < BARS - 1; b++) {
    const g = sec(b) === 0 ? (b % 2 ? '........x--.....' : 'x--.............') : sec(b) === 5 ? 'x--.............' : EPG[b % 4];
    for (let k = 0; k < 16; k++) {
      if (g[k] !== 'x') continue; let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
      const c = chordOf(S.chordAt(b, k >= 8)); let r = c.pc; while (r < 58) r += 12;
      const tn = c.iv.length > 3 ? [c.iv[1], c.iv[3], 14] : [c.iv[1], c.iv[2], 14];
      ['H2', 'H3', 'H2_2'].forEach((id, j) => note(S, id, b * 16 + k, r + tn[j], sec(b) === 0 ? 84 : 98, K.EP, l, j < 2 ? L : R));
    }
  }
  // the lead: short sung phrases (A and the return); the other machine answers a bar later, a sixth lower, right
  const TH = ['. /4 f5/2 ab5/2 bb5/3 ab5/1 f5/2 eb5/2', 'f5/3 db5/1 . /4 eb5/2 f5/2 . /4', '. /4 bb5/2 db6/2 eb6/3 db6/1 bb5/2 ab5/2', 'ab5/3 f5/1 . /2 eb5/2 f5/2 . /6',
    '. /4 ab5/2 c6/2 eb6/3 c6/1 ab5/2 f5/2', 'f5/3 db5/1 . /4 f5/2 ab5/2 . /4', '. /4 gb5/2 bb5/2 db6/3 bb5/1 ab5/2 gb5/2', 'f5/3 eb5/1 . /2 c5/2 eb5/2 . /6'];
  S.bars('H1', 12, TH, { i: K.LEAD, v: 110, acc: 120, pan: L }); S.bars('H1', 24, TH, { i: K.LEAD, v: 114, acc: 124, pan: L });
  S.echo('H1', 'H1_2', 12, 20, 6, { vs: 0.8, tr: -12, i: K.ANSWER, pan: R + 30, spill: 6 });
  S.echo('H1', 'H1_2', 24, 32, 6, { vs: 0.85, tr: -12, i: K.ANSWER, pan: R + 30, spill: 6 });
  // the intro and the break: the second machine's answer alone, on the chord's tones
  pat(S, 'H1_2', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 63, 4), ord: [3, 1, 2, 0], mask: '......x.....x...', vel: [96, 88], i: K.ANSWER, l: [2], fx: {} });
  pat(S, 'H1', 20, 24, { tones: (b, h) => tones(S.chordAt(b, h), 72, 4), ord: [0, 2, 3, 1], mask: 'x.....x.........', vel: [92, 84], i: K.LEAD, l: [3] });
  // glass arpeggios rolling in 16ths on the second machine (from A), a pluck answering on the off-beats
  const gl = { tones: (b, h) => tones(S.chordAt(b, h), 72, 5), ord: [0, 2, 4, 1, 3, 4, 2, 1], mask: 'xx.xx.xx', vel: [92, 76, 84, 72, 88], i: K.GLASS, l: [1] };
  let g = pat(S, 'H3_2', 4, 20, Object.assign({}, gl, { fade: b => (b < 6 ? 0.8 : 1) }));
  g = pat(S, 'H3_2', 20, 24, Object.assign({}, gl, g, { mask: 'x.x.x.xx', fade: () => 0.9 }));
  pat(S, 'H3_2', 24, 33, Object.assign({}, gl, g, { mask: 'xxxxx.xx', fade: b => (b === 32 ? 0.6 : 1) }));
  for (let b = 0; b < BARS - 1; b++) pat(S, 'H4_2', b, b + 1, { tones: (bb, h) => tones(S.chordAt(bb, h), 79, 3), ord: [2, 0, 1], mask: b < 4 ? '..........x.....' : '...x......x...x.', vel: [88, 80, 84], i: K.PLUCK, l: [1] });
  // the bass (left machine): rolling, short; the kick on 1 and the "and" of 2, the snare on 3 (half time)
  const bA = 'R/3 . /1 R/2 . /4 O/1 R/1 . /2 F/2', bB = 'R/3 . /1 R/2 . /2 F/2 . /2 R/1 . /1 N/2';
  for (let b = 4; b < 32; b++) S.line('H4', b, sec(b) === 3 ? 'R/2 . /6 R/2 . /6' : b % 2 ? bB : bA, { i: K.BASS, v: 112, lo: 37, pan: 0 });
  S.line('H4', 32, 'R/2 . /14', { i: K.BASS, v: 104, lo: 37 });
  const KD = { K: [K.KICK, 40, 116], k: [K.KICK, 40, 86], S: [K.SNARE, 76, 100], g: [K.GHOST, 90, 70], h: [K.HAT, 100, 64], H: [K.HAT, 100, 86], s: [K.SHK, 96, 70] };
  for (let b = 2; b < 33; b++) {
    const s = sec(b);
    S.drums('H5', b, s === 0 ? (b === 3 ? 'K.......K.....k.' : 'K...............') : s === 3 ? 'K...............' : s === 5 ? 'K...............' : b % 4 === 3 ? 'K.....K...k...k.' : 'K.....K.........', KD, { pan: 0 });
    S.drums('H6', b, s === 0 ? '................' : s === 3 ? (b === 23 ? '........S...S.SS' : '........S.......') : s === 5 ? '........S.......' : b % 2 ? '..g.....S..g..g.' : '........S..g....', KD, { pan: L + 10 });
  }
  for (let b = 0; b < 33; b++) {
    S.drums('H5_2', b, sec(b) === 0 || sec(b) === 5 ? 's.s.s.s.s.s.s.s.' : sec(b) === 3 ? 'h...h...h...h...' : 'h.hHh.hHh.hHh.hH', KD, { pan: R + 15 });
    S.drums('H6_2', b, sec(b) === 0 ? '..s...s...s...s.' : b % 2 ? '..s..s.s..s..s.s' : '..s...s...s..s.s', KD, { pan: R + 50 });
  }
  const song = S.done(BARS, 4, [[0, 'Dusk', 4], [4, 'Meridian', 0], [12, 'Voices', 5], [20, 'Hollow', 6], [24, 'Return', 1], [32, 'Night', 3]]);
  return project('Slow Meridian', I, song, [{ hw: 'pce', copy: 1, chips: { HuC6280: true } }, { hw: 'pce', copy: 2, chips: { HuC6280: true } }]);
}

/* =====================================================================================================================
   3. CROSS SIGNAL — FC (2A03 + N163 on two channels) + GB + MSX (PSG + SCC). IDM, E minor, swung 16ths ≈ 138 BPM.
   ===================================================================================================================== */
function crossSignal() {
  const HARD = nw(x => (x < 0.5 ? 1 : 0.2 - 1.6 * (x - 0.5)));
  const { I, K } = eset([
    ['DK', { name: 'DPCM kit', layers: [Ly({ vol: M([0]) })] }],
    // the hop: five chips, one timbre each, all gated short
    ['HN', { kind: 'n163', name: 'Hop N163', layers: [Ly({ vol: M([15, 14, 12, 10, 7, 4, 0]), nw: [HARD, nw(resSaw(6, 2.4))], duty: M([0, 1]) })] }],
    ['HG', { kind: 'pulse', name: 'Hop pulse', layers: [Ly({ vol: M([14, 13, 11, 9, 6, 3, 0]), duty: M([0, 1]) })] }],
    ['HK', { kind: 'sccwave', name: 'Hop saw', layers: [Ly({ vol: M([15, 15, 13, 11, 8, 4, 0]), nw: [scw(resSaw(8, 1.8)), scw(resSaw(4, 1.4))], duty: M([0, 0, 1]) })] }],
    ['HA', { kind: 'ay', name: 'Hop square', layers: [Ly({ ay: 1, curve: 0.4, vol: M([15, 14, 13, 11, 8, 4, 0]) })] }],
    // the rest
    ['STAB', { kind: 'pulse', name: 'Stab', layers: [Ly({ vol: M([12, 11, 9, 7, 5, 3, 1, 0]), duty: M([2, 1]) })] }],
    ['BLIP', { kind: 'pulse', name: 'Blip', layers: [Ly({ vol: M([10, 8, 5, 3, 1, 0]), duty: M([0]) })] }],
    ['HOOK', { kind: 'gbwave', name: 'Hook wave', layers: [Ly({ vol: M([15, 15, 15, 11, 11, 11, 7, 7, 4, 4, 0]), nw: [gbw(x => SIN(x) + 0.45 * SIN(2 * x) + 0.2 * SIN(3 * x))] })] }],
    ['CHOP', { kind: 'n163', name: 'Chop', layers: [Ly({ vol: M([13, 15, 14, 12, 10, 8, 5, 2, 0]), nw: [nw(x => SIN(x) + 0.9 * SIN(2 * x + 0.3) + 0.2 * SIN(3 * x)), nw(x => SIN(x) + 0.3 * SIN(3 * x))], duty: M([0, 0, 1]) })] }],
    ['GATE', { kind: 'sccwave', name: 'Gate', layers: [Ly({ vol: M([11, 10, 8, 6, 3, 0]), nw: [scw(x => SIN(x) + 0.35 * SIN(2 * x) + 0.15 * SIN(3 * x))] })] }],
    ['BASS', { kind: 'sccwave', name: 'Bass', layers: [Ly({ vol: M([15, 15, 14, 14, 13, 12, 11, 10, 8, 0]), nw: [scw(x => SIN(x) + 0.5 * SIN(2 * x) + 0.25 * SIN(3 * x))] })] }],
    ['GHOSTB', { kind: 'sccwave', name: 'Bass ghost', layers: [Ly({ vol: M([9, 8, 6, 4, 2, 0]) })] }],
    ['ECHO', { kind: 'ay', name: 'PSG echo', layers: [Ly({ ay: 1, curve: 0.4, vol: M([12, 11, 10, 8, 6, 3, 0]) })] }],
    ['ZAP', { kind: 'ay', name: 'Zap', layers: [Ly({ ay: 1, curve: 0.4, vol: M([13, 12, 10, 8, 5, 2, 0]), pit: M([0, -48, -48, -48, -48, -48]) })] }],
    ['KICK', { kind: 'tri', name: 'Kick drop', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 0]), pit: M([128, -48, -48, -40, -36, -32, -28]) })] }],
    ['HAT', { kind: 'noise', name: 'Hat', layers: [Ly({ vol: M([8, 4, 2, 0]) })] }],
    ['SNR', { kind: 'noise', name: 'Snare', layers: [Ly({ vol: M([13, 11, 10, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([2, 1, 0]) })] }],
    ['TICK', { kind: 'noise', name: 'Tick', layers: [Ly({ vol: M([11, 5, 2, 0]), duty: M([1]) })] }],
  ]);
  const samples = [{ name: 'Kick', data: CS.demoKick({ f0: 52, f1: 170, tp: 0.022, dk: 0.12, len: 0.22, gain: 54 }), rate: 15 }];
  const S = Song({ name: 'cross', title: 'Cross Signal', groove: [7, 6] });
  const A = 'Em9 | Em9 | Cmaj7 | Cmaj7 | Am9 | Am9 | D6 | B7';
  S.chords(`Em9 | Em9 | Cmaj7 | Cmaj7 | ${A} | ${A} | Cmaj7 | Cmaj7 | Am9 | B7 | ${A} | Em9 | Em9`);
  const BARS = 34, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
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
  hop(0, 4, 'x.x.x.x.x.x.x.x.', { fade: b => 0.8 + 0.05 * b });
  hop(4, 20, 'xxx.xx.xxx.xx.xx');
  hop(20, 24, 'x', { climb: b => 3 * (b - 20) });
  hop(24, 32, 'xxxxxxx.');
  hop(32, 33, 'x.x.x.x.........', { fade: () => 0.7 });
  // the SCC bass (K4) and its ghost an octave up (K5 reads K4's wave), from the first part
  const bA = 'R/2 . /1 R/1 . /2 O/1 R/1 . /2 R/1 . /1 F/2 N/2', bB = 'R/2 . /1 R/1 . /2 R/1 . /1 T/2 . /2 F/1 O/1 N/2';
  for (let b = 4; b < 32; b++) {
    S.line('K4', b, sec(b) === 3 ? 'R/1 . /7 R/1 . /3 R/1 R/1 R/1 R/1' : b % 2 ? bB : bA, { i: K.BASS, v: 116, lo: 28 });
    if (sec(b) !== 3) S.line('K5', b, b % 2 ? '. /6 O/1 . /9' : '. /11 O/1 . /4', { i: K.GHOSTB, v: 96, lo: 28 });
  }
  S.line('K4', 32, 'R/2 . /14', { i: K.BASS, v: 110, lo: 28 }); S.line('K5', 20, '. /12 O/1 . /3', { i: K.GHOSTB, v: 90, lo: 28 });
  // the SCC gate: the chord's 3rd and 7th chopped (K2, K3) in the middle and the return
  const gate = (a, b, mask) => { for (let bar = a; bar < b; bar++) for (let j = 0; j < 16; j++) { if (mask[j] !== 'x') continue; const T = tones(S.chordAt(bar, j >= 8), 62, 4); note(S, 'K2', bar * 16 + j, T[1], 96, K.GATE); note(S, 'K3', bar * 16 + j, T[3] || T[2], 92, K.GATE); } };
  gate(12, 20, 'x.xx.x.xx.x.xx.x'); gate(24, 32, 'x.xx.xx.x.xx.xxx'); gate(2, 4, '..........x...x.');
  // GB: stabs on the second pulse (left and right), the wave a short hook (the middle and the return)
  pat(S, 'G2', 4, 32, { tones: (b, h) => tones(S.chordAt(b, h), 67, 4).slice(1), ord: [0, 2, 1], mask: '..x...x...x..x..', vel: [100, 90, 106], i: K.STAB, l: [1], skip: (b) => sec(b) === 3 });
  for (const e of S.raw.G2) e.pan = (e.s % 8 < 4) ? -60 : 60;
  const HK = ['e5/1 . /1 g5/1 b5/2 . /1 a5/1 g5/1 . /2 e5/1 d5/1 . /4', '. /2 b5/1 d6/1 . /1 b5/1 a5/2 . /2 g5/1 . /1 e5/2 . /2', 'c6/1 . /1 b5/1 g5/2 . /1 e5/1 g5/1 . /2 a5/1 b5/1 . /4', '. /2 d6/1 b5/1 . /1 a5/1 f#5/2 . /2 d#5/1 . /1 b4/2 . /2'];
  for (const a of [12, 24]) for (let k = 0; k < 8; k++) S.put('GW', a + k, HK[k % 4], { i: K.HOOK, v: 108, acc: 122, pan: 0 });
  pat(S, 'GW', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 71, 3), ord: [2, 1], mask: '..............x.', vel: [96], i: K.HOOK, l: [1], fx: {} });
  // the PSG: the hook's echo (A2) three 16ths later; zaps at the turns (A3)
  S.echo('GW', 'A2', 12, 20, 3, { vs: 0.75, i: K.ECHO }); S.echo('GW', 'A2', 24, 32, 3, { vs: 0.75, i: K.ECHO });
  pat(S, 'A2', 20, 24, { tones: (b, h) => tones(S.chordAt(b, h), 64, 4), ord: [0, 3, 1, 2], mask: '..x...x.', vel: [100, 90], i: K.ECHO, l: [1] });
  for (const b of [3, 11, 19, 23, 27, 31]) S.put('A3', b, '. /12 c6/1 . /1 g6/1 c7/1', { i: K.ZAP, v: 108 });
  // the 2A03's second pulse: a thin blip answering high on the bar's last beat (the hop's own machine, an octave above)
  pat(S, 'P2', 2, 32, { tones: (b, h) => tones(S.chordAt(b, h), 79, 3), ord: [2, 0, 1], mask: '............x.x.', vel: [96, 84], i: K.BLIP, l: [1], skip: b => sec(b) === 3 });
  // N163's second channel: vocal-ish chops answering the hook (Signal, the return), the break's stutter
  pat(S, 'N2', 12, 20, { tones: (b, h) => tones(S.chordAt(b, h), 64, 4), ord: [0, 0, 2, 1, 3], mask: '....x..x..x.....', vel: [110, 100, 116], i: K.CHOP, l: [1, 1, 2] });
  pat(S, 'N2', 24, 32, { tones: (b, h) => tones(S.chordAt(b, h), 64, 4), ord: [0, 2, 1, 3], mask: '....x..x..x..x..', vel: [112, 102, 118], i: K.CHOP, l: [1] });
  for (let b = 20; b < 24; b++) S.put('N2', b, b === 23 ? 'e5/1 e5/1 g5/1 g5/1 b5/1 b5/1 e6/1 e6/1 g6/1 g6/1 b6/1 b6/1 e7/4!' : 'e5/2 . /2 e5/1 e5/1 . /2 g5/2 . /6', { i: K.CHOP, v: 112, acc: 127, fx: { rtg: 3 } });
  // drums: the kick on DPCM and the 2A03 triangle, hats on the 2A03 noise, the snare on the GB's noise (left / right)
  const kick = (b, g) => { for (let j = 0; j < 16; j++) if (g[j] === 'K') { note(S, 'DPCM', b * 16 + j, 0, 127, K.DK); note(S, 'TRI', b * 16 + j, 40, 127, K.KICK); } };
  const brk = ['K.....K...K.....', 'K.K.......K..K..', 'K.....KK..K.....', 'K.K..K....K..K.K'];
  for (let b = 3; b < 33; b++) kick(b, b === 3 ? '........K.K.K.KK' : sec(b) === 3 ? (b === 23 ? 'K.K.K.K.KKKKKKKK' : 'K.......K.......') : b === 32 ? 'K...............' : brk[b % 4]);
  const D = { h: [K.HAT, 1, 70], H: [K.HAT, 0, 98], t: [K.TICK, 4, 90], S: [K.SNR, 4, 110], s: [K.SNR, 4, 70] };
  const hat = ['h.hth.hHh.hth.hH', 'hhhth.hHh.hthhhH', 'h.hth.hHh.hth.hH', 'hthth.hHhthththT'];
  for (let b = 0; b < 33; b++) S.drums('NOI', b, b < 3 ? 't...t...t...t.t.' : sec(b) === 3 ? 'h.h.h.h.hhhhHHHH' : b === 32 ? 'h.h.h.h.........' : hat[b % 4].replace('T', 't'), D);
  const sn = ['....S.......S...', '....S..s....S.s.', '....S.......S...', '....S..s..s.S.SS'];
  for (let b = 4; b < 32; b++) S.drums('GN', b, sec(b) === 3 ? (b === 23 ? '....S...S.S.SSSS' : '........S.......') : sn[b % 4], D, { pan: b % 2 ? 40 : -40 });
  S.drums('GN', 32, '....S...........', D);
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
