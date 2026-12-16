/* BIT8YTE — the MSX demos: three songs, three set-ups of the machine, so each combination can be heard on its own —
   the SCC cartridge with the PSG every MSX has, the FM cartridge (OPLL and its rhythm section) with the PSG, and all
   fifteen channels at once. Electronica rather than game music (こあ 2026-12-16: as the Famicom's expansion demos, the
   line of Saitone, toriena, Aoki Takamasa), built from patterns more than melodies (CS.demoPat, js/core/demos-fc.js).
     SCC + PSG   Copper Rain     chiptronica: SCC waves rewritten while a note sounds (a filter closing, a breathing
                                 pad), the wave the bass and its ghost share (CH4/CH5 read one wave memory), PSG drums,
                                 hats and blips.
     FM + PSG    Velvet Signal   deep house: soft-EP stabs over three FM voices (the cartridge's own instrument, patch
                                 0), a flute shaped into a mallet, a round bass, the rhythm section;
                                 the PSG plays the stab's echo on its squares and a shaker.
     all 15 ch   Lumen Array     liquid drum'n'bass: OPLL soft-EP chords and flute mallets, SCC waves in chorus and a sub on the shared
                                 wave, the OPLL's breakbeat with PSG hats and glitches over it.
   Each song is a project of its own; written with the tools of js/core/demos.js (CS.demoSong). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const Song = CS.demoSong, chordOf = CS.demoChord, pat = CS.demoPat, tones = CS.demoTones;
function eset(list) { const I = [], K = {}; for (const [key, o] of list) { K[key] = I.length; I.push(Object.assign({ color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); } return { I, K }; }
function msxProject(title, chips, insts, song) {
  return { v: 1, av: 2, hw: 'msx', title, author: 'BIT8YTE', copyright: '', chips, insts, samples: [], songs: [song] };
}
// a delayed vibrato on the pitch macro (1/16 semitones, back to 0 each cycle)
const vib = (wait, depth) => { const d = depth || 1, c = [2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2].map(x => x * d); return M(Array(wait).fill(0).concat(c), wait); };
// SCC waves: 32 samples of 0..255 (a signed byte + 128)
const sn = x => Math.sin(2 * Math.PI * x);
const nz = f => { let m = 0; for (let i = 0; i < 64; i++) m = Math.max(m, Math.abs(f(i / 64))); return x => f(x) / (m || 1); };
const sw = f => { const g = nz(f); return Array.from({ length: 32 }, (_, i) => Math.max(0, Math.min(255, Math.round(127.5 + 127.5 * g(i / 32))))); };
const resSaw = (K, q) => sw(x => { let s = 0; for (let k = 1; k <= K; k++) s += sn(k * x) / k * (k === K ? q : 1); return s; });
const TILES = [resSaw(13, 3), resSaw(11, 2.8), resSaw(9, 2.5), resSaw(7, 2.2), resSaw(6, 2), resSaw(5, 1.8), resSaw(4, 1.6), resSaw(3, 1.4), resSaw(2, 1.2), resSaw(1, 1)];
// the OPLL's drums: a character → the rows struck together (0 HH · 1 CYM · 2 TOM · 3 SD · 4 BD) and the velocity
const RHY = { K: [[4], 120], k: [[4], 88], S: [[3], 118], s: [[3], 66], h: [[0], 62], H: [[0], 90], c: [[1], 92], C: [[1, 4], 124],
  X: [[0, 4], 116], x: [[0, 4], 92], Y: [[0, 3], 116], T: [[2], 112], t: [[2], 88] };
function rhythm(S, id, bar, grid, i) {
  const g = grid.replace(/\s+/g, ''); if (g.length % S.s.bar) S.long.push(id + ' rhythm bar ' + (bar + 1));
  for (let k = 0; k < g.length; k++) { const d = RHY[g[k]]; if (d) S.add(id, bar * S.s.bar + k, { s: 0, l: 1, ps: d[0], v: d[1], slur: false, port: 0, gate: 1 }, { i }); }
}
// a chord over several channels, one tone each (X accent, x hit, - held): the 3rd, 5th, 7th (9th) of a seventh chord
function spread(S, ids, bar, grid, o) {
  const g = grid.replace(/\s+/g, ''), half = S.s.bar / 2;
  for (let k = 0; k < g.length; k++) {
    if (g[k] !== 'X' && g[k] !== 'x') continue;
    let l = 1; while (k + l < g.length && g[k + l] === '-') l++;
    const c = chordOf(S.chordAt(bar + Math.floor(k / S.s.bar), (k % S.s.bar) >= half)); let r = c.pc; while (r < (o.lo || 57)) r += 12;
    const tn = c.iv.length > 3 ? c.iv.slice(1) : c.iv;
    ids.forEach((id, j) => { const iv = tn[j % tn.length] + 12 * Math.floor(j / tn.length); S.add(id, bar * S.s.bar + k + (o.at || 0), { s: 0, l, ps: [r + iv], v: (g[k] === 'X' ? (o.acc || 116) : (o.v || 92)) * (o.vs || 1), slur: false, port: 0, gate: o.gate || 1 }, o); });
  }
}
// the PSG's own drums and noises (one noise generator: the period is the last one written)
const PSG_DRUMS = () => [
  ['PKICK', { kind: 'ay', name: 'PSG kick', layers: [Ly({ curve: 0.4, ay: 3, np: 22, vol: M([15, 15, 14, 12, 10, 8, 6, 4, 2, 0]), pit: M([64, -32, -32, -28, -24, -20, -16]), duty: M([3, 1]) })] }],
  ['PSNARE', { kind: 'ay', name: 'PSG snare', layers: [Ly({ curve: 0.4, ay: 3, np: 7, vol: M([15, 13, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), pit: M([24, -16, -12]), duty: M([3, 2]) })] }],
  ['PHAT', { kind: 'ay', name: 'PSG hat', layers: [Ly({ curve: 0.4, ay: 2, np: 1, vol: M([13, 10, 7, 4, 0]) })] }],
  ['POHAT', { kind: 'ay', name: 'PSG open hat', layers: [Ly({ curve: 0.4, ay: 2, np: 1, vol: M([13, 12, 12, 11, 11, 10, 10, 9, 9, 8, 7, 6, 5, 4, 2, 0]) })] }],
  ['PSHK', { kind: 'ay', name: 'PSG shaker', layers: [Ly({ curve: 0.4, ay: 2, np: 2, vol: M([9, 12, 13, 11, 8, 4, 0]) })] }],
  ['PBLIP', { kind: 'ay', name: 'PSG blip', layers: [Ly({ curve: 0.4, ay: 1, vol: M([14, 13, 11, 9, 6, 0]), pit: M([0, 32, 32]) })] }],
];

/* =====================================================================================================================
   1. COPPER RAIN — the SCC cartridge with the PSG. Chiptronica, G minor, ≈ 129 BPM.
   SCC1 the tiles: six chord tones in an order of seven over a rhythm of eleven, each note a resonant saw that closes to
   a sine in ten frames (the accents open wider); SCC2 answers three 16ths later an octave up on a glass wave; SCC3 a
   gate: the chord chopped in 16ths on four waves that breathe in a loop (in the middle part, mallets in dotted 8ths); SCC4 the bass, a
   wave that darkens after its slap, SCC5 its ghost an octave up — the two play the one wave the chip gives them. PSG:
   the kick and snare (tone and noise), hats on the second, blips on the third. At the build the tiles stutter and the bass pumps.
   ===================================================================================================================== */
function copperRain() {
  const GLASS = [sw(x => sn(x) + 0.35 * sn(3 * x) + 0.2 * sn(5 * x)), sw(x => sn(x) + 0.15 * sn(3 * x)), sw(sn)];
  const PAD = [0, 0.12, 0.25, 0.12].map(d => sw(x => sn(x) + 0.5 * sn(2 * x + d) + 0.3 * sn(3 * x + 2 * d) + 0.12 * sn(5 * x + 3 * d)));
  const BELL = [sw(x => sn(x) + 0.3 * sn(2 * x) + 0.12 * sn(3 * x)), sw(x => sn(x) + 0.26 * sn(2 * x + 0.25) + 0.16 * sn(3 * x + 0.5))];   // a soft mallet (no metal)
  const SLAP = [sw(x => 0.6 * (1 - 2 * x) + (x < 0.5 ? 0.6 : -0.6)), sw(x => sn(x) + 0.45 * sn(2 * x) + 0.25 * sn(3 * x)), sw(x => sn(x) + 0.18 * sn(2 * x))];
  const { I, K } = eset([
    ['TILE', { kind: 'sccwave', name: 'Tiles', layers: [
      Ly({ name: 'Closed', vol: M([15, 14, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: TILES, duty: M([4, 5, 6, 7, 8, 9]) }),
      Ly({ from: 118, name: 'Open', vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: TILES, duty: M([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) }),
    ] }],
    ['GLASS', { kind: 'sccwave', name: 'Glass', layers: [Ly({ vol: M([11, 10, 9, 8, 7, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]), nw: GLASS, duty: M([0, 1, 2]) })] }],
    ['PAD', { kind: 'sccwave', name: 'Gate', layers: [Ly({ vol: M([14, 13, 12, 10, 8, 5, 2, 0]), nw: PAD, duty: M([0, 1, 2, 3], 0) })] }],
    ['BELL', { kind: 'sccwave', name: 'Mallet', layers: [Ly({ vol: M([14, 12, 11, 10, 9, 8, 8, 7, 7, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0]), nw: BELL, duty: M([0, 1], 0) })] }],
    ['BASS', { kind: 'sccwave', name: 'Slap bass', layers: [
      Ly({ name: 'Ghost', vol: M([10, 9, 8, 7, 6, 5, 4]), nw: SLAP, duty: M([1, 2]) }),
      Ly({ from: 90, name: 'Slap', vol: M([15, 15, 14, 13, 12, 12, 11, 11, 10]), nw: SLAP, duty: M([0, 0, 1, 1, 1, 2]) }),
    ] }],
    ...PSG_DRUMS(),
  ]);
  const S = Song({ name: 'copper', title: 'Copper Rain', t16: 7 });
  const A = 'Gm9 | Gm9 | Ebmaj7 | Ebmaj7 | Cm9 | Cm9 | Dm7 | Dm7';
  S.chords(`Gm9 | Gm9 | Gm9 | Gm9 | ${A} | Ebmaj7 | Ebmaj7 | F6 | F6 | Gm9 | Gm9 | Cm9 | Dm7 |
    Ebmaj7 | Ebmaj7 | Cm9 | Dm7 | ${A} | Ebmaj7 | F6 | Gm9 | Gm9 | Gm9 | Gm9 | Gm9 | Gm9`);
  const BARS = 40;
  const tile = { tones: (b, h) => tones(S.chordAt(b, h), 67, 6), ord: [0, 3, 1, 4, 2, 5, 3], mask: 'x.xx.xx.x.x', vel: [112, 100, 116, 104, 124], i: K.TILE };
  let t = pat(S, 'K1', 0, 20, Object.assign({}, tile, { fade: b => (b < 2 ? 0.85 : 1) }));
  t = pat(S, 'K1', 20, 24, Object.assign({}, tile, t, { step: 2, mask: 'x.xxx.x', vel: [104, 96, 112, 92], fx: { rtg: 3 } }));
  t = pat(S, 'K1', 24, 36, Object.assign({}, tile, t, { ord: [5, 2, 4, 1, 3, 0, 2], mask: 'x.xx.xx.x.xx.' }));
  pat(S, 'K1', 36, BARS, Object.assign({}, tile, t, { fade: b => [0.9, 0.78, 0.66, 0.54][b - 36] }));
  S.echo('K1', 'K2', 4, 20, 3, { vs: 0.85, tr: 12, i: K.GLASS });
  S.echo('K1', 'K2', 24, 36, 3, { vs: 0.85, tr: 12, i: K.GLASS });
  // SCC3 the gate: the chord's upper tones chopped in 16ths (a trance gate) on waves that breathe
  const gate = { tones: (b, h) => tones(S.chordAt(b, h), 62, 4).slice(1), ord: [0, 1, 2, 1, 2, 0], mask: 'x.xx.xx.x.xx.x.x', vel: [112, 100, 108, 104, 118], i: K.PAD, l: [1] };
  let gq = pat(S, 'K3', 0, 4, Object.assign({}, gate, { mask: 'x.......x.....x.', fade: b => 0.8 + 0.05 * b }));
  gq = pat(S, 'K3', 4, 12, Object.assign({}, gate, gq));
  // bells in dotted 8ths (3 against the bar's 16), in the middle part and the last
  const bells = (a, b) => { for (let bar = a; bar < b; bar++) for (let j = 0; j < 15; j += 3) { const T = tones(S.chordAt(bar, j >= 8), 79, 4), n = bar * 5 + j / 3; S.add('K3', bar * 16 + j, { s: 0, l: 3, ps: [T[[3, 1, 2, 0, 2][n % 5] % 4]], v: [120, 102, 112][n % 3], slur: false, port: 0, gate: 1 }, { i: K.BELL }); } };
  bells(12, 20);
  gq = pat(S, 'K3', 20, 24, Object.assign({}, gate, gq, { mask: 'x.x.x.x.xxxxxxxx', vel: [104, 110, 116, 122] }));
  bells(24, 32);
  pat(S, 'K3', 32, BARS - 1, Object.assign({}, gate, gq, { mask: 'x.xx.xx.x.xx.xxx', fade: b => (b >= 36 ? 1 - 0.1 * (b - 35) : 1) }));
  // the bass and its ghost (one wave)
  const bA = 'R/3! . /1 O/2? R/2! . /2 R/2 F/2? O/2?', bB = 'R/3! . /1 O/2? R/2! . /2 R/1 R/1? B/2? N/2';
  const gA = '. /2 O/1 . /5 O/1 . /3 O/1 . /3', gB = '. /2 O/1 . /5 O/1 . /1 O/1 . /5';
  for (const [a, b] of [[4, 20], [24, 36]]) for (let bar = a; bar < b; bar++) {
    S.line('K4', bar, bar % 2 ? bB : bA, { i: K.BASS, v: 112, acc: 124, soft: 76, lo: 31 });
    if (bar >= 12) S.line('K5', bar, bar % 2 ? gB : gA, { i: K.BASS, v: 100, lo: 43 });
  }
  for (let b = 20; b < 24; b++) S.line('K4', b, b === 23 ? 'R/1! O/1 R/1 O/1 R/1! O/1 R/1 O/1 R/1! R/1 R/1 R/1 R/1! R/1 R/1 R/1' : 'R/2! O/2? R/2 O/2? R/2! O/2? R/2 O/2?', { i: K.BASS, v: 108, acc: 122, soft: 84, lo: 31 });
  S.line('K4', 36, 'R/3! . /13', { i: K.BASS, v: 116, lo: 31 });
  // PSG: the kick and snare (A), hats and shakers (B), blips (C)
  const D = { K: [K.PKICK, 36, 124], k: [K.PKICK, 36, 96], S: [K.PSNARE, 60, 120], s: [K.PSNARE, 60, 72] };
  const H = { h: [K.PHAT, 60, 88], H: [K.PHAT, 60, 116], O: [K.POHAT, 60, 108], s: [K.PSHK, 60, 96] };
  const brk = ['K.....K.S..K..S.', 'K.K...K.S.....Sk', 'K.....KKS..K.S..', 'K.K..K..S.K.SsSS'];
  const hat = ['h.hsh.hsh.hsh.hO', 'hhhsh.hsh.hsh.hs', 'h.hsh.hsh.hsh.hO', 'hshsh.Hsh.hsHhHH'];
  ['', '', '', 'K.......K...K.KK'].forEach((g, j) => g && S.drums('A1', j, g, D));
  ['s.s.s.s.s.s.s.s.', 's.s.s.s.s.s.s.s.', 'h.hsh.hsh.hsh.hs', 'h.hsh.hsh.hsHhHH'].forEach((g, j) => S.drums('A2', j, g, H));
  for (const [a, b] of [[4, 20], [24, 36]]) for (let bar = a; bar < b; bar++) { S.drums('A1', bar, brk[bar % 4], D); S.drums('A2', bar, hat[bar % 4], H); }
  ['s.......s.......', 's.......s...s...', 's...s...s...s...', 's.s.s.s.ssssHHHH'].forEach((g, j) => S.drums('A2', 20 + j, g, H));
  S.drums('A1', 23, '........K...KKKK', D);
  ['K.....K.S.......', 'K.......', 'K...............', ''].forEach((g, j) => g && S.drums('A1', 36 + j, g.padEnd(16, '.'), D));
  ['h.hsh.hsh.hsh.hs', 'h.hsh.hs........', 's.......s.......', 's...............'].forEach((g, j) => S.drums('A2', 36 + j, g, H));
  pat(S, 'A3', 12, 20, { tones: (b, h) => tones(S.chordAt(b, h), 86, 4), ord: [3, 1, 2, 0], mask: 'x....x..x..', vel: [104, 88, 96], i: K.PBLIP, l: [1] });
  pat(S, 'A3', 24, 36, { tones: (b, h) => tones(S.chordAt(b, h), 86, 4), ord: [0, 2, 3, 1, 3], mask: 'x...x..x....x..', vel: [108, 90, 100, 86], i: K.PBLIP, l: [1] });
  S.done(BARS, 4, [[0, 'Drizzle', 4], [4, 'Tiles', 0], [12, 'Mallets', 5], [20, 'Build', 6], [24, 'Copper', 1], [36, 'Dry', 3]]);
  return msxProject('Copper Rain', { SCC: true, OPLL: false }, I, S.s);
}

/* =====================================================================================================================
   2. VELVET SIGNAL — the FM cartridge with the PSG. Deep house, F minor, swung ≈ 120 BPM.
   Soft electric-piano stabs (the cartridge's own instrument) over three FM voices on the offbeats; their echo on the
   PSG's three squares three 16ths later, quieter (a dub delay played by another chip); a flute shaped into a mallet
   on a pattern of five tones over seven slots, the EP answering it high; a round acoustic bass; the OPLL's rhythm
   section: the kick on every beat, hats on the
   offbeats, the snare as a clap. In the middle a build: the stabs and the squares
   quicken, the bass pumps 16ths, the snare doubles up.
   ===================================================================================================================== */
function velvetSignal() {
  /* the sound (こあ 2026-12-16: the bare FM presets were tiring, metal not wanted): one soft electric piano of our own
     (modulator and carrier ×1, the modulator decaying away so a bright touch settles into a near sine) plays the stabs
     and the answers; the flute — the OPLL's purest voice — shaped by the volume macro into a mallet plays the pattern;
     the acoustic bass, round, for the bass. No bells, no vibraphone, no organ. */
  const EP = [0x01, 0x01, 0x5C, 0x41, 0xF5, 0xE3, 0xF5, 0x37];
  const { I, K } = eset([
    ['STAB', { kind: 'fm', name: 'Soft EP stab', layers: [Ly({ patch: 0, custom: EP, vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 0]), curve: 0.5 })] }],
    ['GLASS', { kind: 'fm', name: 'Flute mallet', layers: [Ly({ patch: 4, vol: M([15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), curve: 0.55 })] }],
    ['VIBE', { kind: 'fm', name: 'EP answer', layers: [Ly({ patch: 0, custom: EP, vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), curve: 0.5 })] }],
    ['BASS', { kind: 'fm', name: 'Round bass', layers: [Ly({ patch: 14, vol: M([13, 13, 13, 12, 12, 11, 11, 10, 10, 9]), curve: 0.5 })] }],
    ['KIT', { kind: 'opllr', name: 'Kit', layers: [Ly({ vol: M([14]) })] }],
    ['ECHO', { kind: 'ay', name: 'Stab echo', layers: [Ly({ ay: 1, vol: M([13, 13, 12, 11, 10, 8, 5, 0]), curve: 0.4 })] }],
    ['TAIL', { kind: 'ay', name: 'Echo tail', layers: [Ly({ ay: 1, vol: M([12, 12, 11, 10, 8, 5, 0]), curve: 0.4 })] }],
    ...PSG_DRUMS().filter(x => x[0] === 'PSHK' || x[0] === 'POHAT'),
  ]);
  const S = Song({ name: 'velvet', title: 'Velvet Signal', groove: [8, 7] });
  const A = 'Fm9 | Fm9 | Dbmaj7 | Dbmaj7 | Bbm9 | Bbm9 | Cm7 | Cm7';
  S.chords(`Fm9 | Fm9 | Fm9 | Fm9 | ${A} | ${A} | Dbmaj7 | Dbmaj7 | Ebmaj7 | Ebmaj7 | Bbm9 | Bbm9 | Cm7 | Cm7 | ${A} | Fm9 | Fm9 | Fm9 | Fm9`);
  const BARS = 40, sec = b => (b < 4 ? 0 : b < 20 ? 1 : b < 28 ? 2 : b < 36 ? 3 : 4);
  // the stabs and their echo on the PSG
  const stab = ['...x..x....x..x.', '...x..x.....x...'];
  for (let b = 4; b < 36; b++) {
    if (sec(b) === 2) { spread(S, ['L1', 'L2', 'L3'], b, b === 27 ? 'x.x.x.x.xxxxxxxx' : b < 24 ? 'x..x..x...x..x.x' : 'x.xx.x.xx.xx.x.x', { i: K.STAB, v: 104 + (b - 20) * 2, acc: 120, lo: 56 }); continue; }
    spread(S, ['L1', 'L2', 'L3'], b, stab[b % 2], { i: K.STAB, v: 108, acc: 120, lo: 56 });
    spread(S, ['A1', 'A2', 'A3'], b, stab[b % 2], { i: K.ECHO, v: 104, lo: 68, at: 3 });
  }
  for (let b = 20; b < 28; b++) spread(S, ['A1', 'A2', 'A3'], b, b < 24 ? '..x...x...x...x.' : '.x.x.x.x.x.x.x.x', { i: K.TAIL, v: 104, lo: 68 });   // the build: the squares tick the offbeats
  // the mallet pattern, the EP answering it high
  const gl = { tones: (b, h) => tones(S.chordAt(b, h), 65, 5), ord: [0, 2, 4, 1, 3], mask: 'x.xx.x.', vel: [116, 100, 108, 94, 124, 104], i: K.GLASS, l: [2] };
  let g = pat(S, 'L5', 0, 20, Object.assign({}, gl, { fade: b => (b < 4 ? 0.8 : 1) }));
  g = pat(S, 'L5', 20, 28, Object.assign({}, gl, g, { mask: 'x...x..', vel: [100, 88, 96] }));
  g = pat(S, 'L5', 28, 36, Object.assign({}, gl, g, { ord: [4, 1, 3, 0, 2, 3], mask: 'x.xx.xx.x' }));
  pat(S, 'L5', 36, BARS, Object.assign({}, gl, g, { fade: b => [0.9, 0.78, 0.66, 0.54][b - 36] }));
  pat(S, 'L6', 12, 20, { tones: (b, h) => tones(S.chordAt(b, h), 72, 4), ord: [3, 1, 2, 0, 2], mask: '..x....x..x', vel: [104, 92, 98], i: K.VIBE, l: [3] });
  pat(S, 'L6', 28, 36, { tones: (b, h) => tones(S.chordAt(b, h), 72, 4), ord: [0, 3, 1, 2], mask: '..x....x.x..', vel: [108, 94, 100], i: K.VIBE, l: [3] });
  // the bass: the offbeat and a push before the bar
  const bA = '. /2 R/2 . /2 R/1 O/1? . /2 R/2 . /2 F/1? N/1', bB = '. /2 R/2 . /2 R/2 . /2 R/1 O/1? . /1 R/1? B/1 N/1';
  for (let b = 4; b < 36; b++) S.line('L4', b, sec(b) === 2 ? (b < 24 ? '. /2 R/2 . /2 R/2 . /2 R/2 . /2 R/2' : 'R/1 O/1? R/1 R/1? R/1 O/1? R/1 R/1? R/1 O/1? R/1 R/1? R/1 O/1? N/1 N/1?') : b % 2 ? bB : bA, { i: K.BASS, v: 116, soft: 90, lo: 29 });
  S.line('L4', 36, '. /2 R/2 . /2 R/2 . /8', { i: K.BASS, v: 110, lo: 29 });
  // the rhythm section, the PSG has no voice free for the shaker: the open hat rides the OPLL's hats instead
  for (let b = 0; b < BARS; b++) {
    const s = sec(b), last = b % 8 === 7;
    const grid = s === 0 ? (b < 2 ? 'K...K...K...K...' : b === 3 ? 'K..hK..hK..hK.tt' : 'K.h.K.h.K.h.K.h.')
      : s === 2 ? (b === 27 ? 'X.SsY.SsYSYSYSYS' : b < 24 ? 'K.h.K.h.K.h.K.h.' : 'K.hhY.hhK.hhY.hh')
      : s === 4 ? ['X.h.Y.h.X.h.Y.h.', 'K.h.K.h.K.h.K...', 'K.......K.......', 'K...............'][b - 36]
      : last ? 'X.hkY.h.X.hKYtYt' : b % 2 ? 'X.h.Y.hkX.h.Y.hh' : 'X.h.Y.h.X.hkY.h.';
    rhythm(S, 'LR', b, grid, K.KIT);
  }
  S.done(BARS, 4, [[0, 'Pulse', 4], [4, 'Stabs', 0], [12, 'Vibes', 5], [20, 'Build', 6], [28, 'Signal', 1], [36, 'Off', 3]]);
  return msxProject('Velvet Signal', { SCC: false, OPLL: 'r' }, I, S.s);
}

/* =====================================================================================================================
   3. LUMEN ARRAY — all fifteen channels: the PSG, the SCC and the FM cartridge with its rhythm section. Liquid
   drum'n'bass, D minor, ≈ 172 BPM.
   The OPLL plays syncopated soft-EP chords (its own instrument) over three voices and runs a flute-mallet pattern with
   the EP answering a 16th behind an octave up; its round bass rolls under the break. The SCC plays the tiles in chorus (two channels a
   few cents apart), a glass arpeggio, and the sub on the shared wave with its octave ghost. The OPLL's drums play the
   break (kick, snare, toms, cymbal), the PSG the fast hats, the ghost snares and the glitches over it.
   ===================================================================================================================== */
function lumenArray() {
  const EP = [0x01, 0x01, 0x5C, 0x41, 0xF5, 0xE3, 0xF5, 0x37];   // Velvet Signal's soft EP: the chords and the high answers (no bells, no metal)
  const SUB = [sw(sn), sw(x => sn(x) + 0.25 * sn(2 * x))];
  const GLASS = [sw(x => sn(x) + 0.35 * sn(3 * x) + 0.2 * sn(5 * x)), sw(x => sn(x) + 0.15 * sn(3 * x)), sw(sn)];
  const { I, K } = eset([
    ['PAD', { kind: 'fm', name: 'Soft EP', layers: [Ly({ patch: 0, custom: EP, vol: M([15, 15, 14, 14, 13, 12, 11, 10, 9, 8, 7, 0]), curve: 0.5 })] }],
    ['BELL', { kind: 'fm', name: 'Flute mallet', layers: [Ly({ patch: 4, vol: M([15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), curve: 0.55 })] }],
    ['VIBE', { kind: 'fm', name: 'EP answer', layers: [Ly({ patch: 0, custom: EP, vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), curve: 0.5 })] }],
    ['FBASS', { kind: 'fm', name: 'Round bass', layers: [Ly({ patch: 14, vol: M([13, 13, 13, 12, 12, 11, 11, 10, 10, 9]), curve: 0.5 })] }],
    ['KIT', { kind: 'opllr', name: 'Kit', layers: [Ly({ vol: M([15]) })] }],
    ['TILE', { kind: 'sccwave', name: 'Tiles', layers: [
      Ly({ name: 'Closed', vol: M([14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: TILES, duty: M([3, 4, 5, 6, 7, 8, 9]) }),
      Ly({ from: 118, name: 'Open', vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: TILES, duty: M([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) }),
    ] }],
    ['GLASS', { kind: 'sccwave', name: 'Glass arp', layers: [Ly({ vol: M([10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: GLASS, duty: M([0, 1, 2]) })] }],
    ['SUB', { kind: 'sccwave', name: 'Sub', layers: [Ly({ vol: M([15, 15, 15, 14, 14, 14, 13], -1, -1), nw: SUB, duty: M([1, 1, 0]) })] }],
    ...PSG_DRUMS(),
    ['ZAP', { kind: 'ay', name: 'Glitch', layers: [Ly({ curve: 0.4, ay: 1, vol: M([12, 11, 9, 7, 5, 3, 1, 0]), pit: M([0, -48, -48, -48, -48, -48]) })] }],
  ]);
  const S = Song({ name: 'lumen', title: 'Lumen Array', t16: 5 });
  // (16ths at 5 frames: 180 BPM — a bar is the break's one bar; the chords change every two)
  const A = 'Dm9 | Dm9 | Bbmaj7 | Bbmaj7 | Gm9 | Gm9 | A7 | A7';
  S.chords(`Dm9 | Dm9 | Bbmaj7 | Bbmaj7 | ${A} | ${A} | Bbmaj7 | Bbmaj7 | C6 | C6 | Am7 | Am7 | Dm9 | Dm9 |
    Gm9 | Gm9 | Bbmaj7 | Bbmaj7 | C6 | C6 | A7 | A7 | ${A} | ${A} | Dm9 | Dm9 | Dm9 | Dm9`);
  const BARS = 48, part = b => (b < 4 ? 0 : b < 20 ? 1 : b < 28 ? 2 : b < 32 ? 3 : b < 44 ? 4 : 5);
  // the EP: the chord over three voices, syncopated against the break
  const stab = ['x.....x...x.....', '..x.....x.....x.', 'x.....x...x...x.', '..x...x...x.x.x.'];
  for (let b = 0; b < BARS - 2; b++) spread(S, ['L1', 'L2', 'L3'], b, part(b) === 0 ? 'x.........x.....' : part(b) === 3 ? (b === 31 ? 'x.x.x.x.xxxxxxxx' : 'x.x.x.x.x.x.x.x.') : stab[b % 4], { i: K.PAD, v: b < 4 ? 92 : 108, acc: 118, lo: 60 });
  // the mallets: five tones over a rhythm of nine slots (8ths), the EP a 16th behind an octave up
  const bl = { tones: (b, h) => tones(S.chordAt(b, h), 67, 5), ord: [0, 3, 1, 4, 2], mask: 'x.xx.x.x.', step: 2, vel: [116, 102, 110, 124, 104], i: K.BELL, l: [2] };
  let q = pat(S, 'L4', 4, 28, bl);
  q = pat(S, 'L4', 28, 32, Object.assign({}, bl, q, { step: 4, mask: 'x', l: [4] }));
  pat(S, 'L4', 32, 46, Object.assign({}, bl, q, { ord: [4, 1, 3, 0, 2, 3], fade: b => (b >= 44 ? [0.8, 0.6][b - 44] : 1) }));
  S.echo('L4', 'L5', 20, 28, 1, { vs: 0.95, tr: 12, i: K.VIBE });
  S.echo('L4', 'L5', 32, 44, 1, { vs: 0.95, tr: 12, i: K.VIBE });
  // the FM bass: half time, rolling (under the break only, the SCC has the sub)
  const fb = 'R/4 . /2 R/2 . /4 O/1 R/1 . /2', fb2 = 'R/3 . /3 R/2 . /2 F/2 . /1 N/3';
  for (const [a, b] of [[12, 28], [32, 44]]) for (let bar = a; bar < b; bar++) S.line('L6', bar, bar % 2 ? fb2 : fb, { i: K.FBASS, v: 112, lo: 29 });
  // SCC: the tiles in chorus (K1 and K2 a few cents sharp), the glass arpeggio, the sub and its ghost (one wave)
  const tl = { tones: (b, h) => tones(S.chordAt(b, h), 69, 6), ord: [0, 2, 5, 1, 4, 3, 2], mask: 'x.xx.x.xx.x', vel: [110, 98, 114, 102, 124], i: K.TILE };
  let r = pat(S, 'K1', 12, 28, tl);
  r = pat(S, 'K1', 28, 32, Object.assign({}, tl, r, { step: 2, mask: 'x.x', fx: { rtg: 2 }, l: [2] }));
  pat(S, 'K1', 32, 44, Object.assign({}, tl, r, { ord: [5, 1, 3, 0, 4, 2] }));
  S.echo('K1', 'K2', 12, 44, 0, { vs: 0.7, fx: { fine: 3 } });
  pat(S, 'K3', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 74, 4), ord: [0, 1, 2, 3, 2, 1], mask: 'x', vel: [96, 80, 88, 84], i: K.GLASS, l: [1], fade: b => 0.6 + 0.05 * (b - 4) });
  pat(S, 'K3', 20, 28, { tones: (b, h) => tones(S.chordAt(b, h), 74, 4), ord: [0, 1, 2, 3, 2, 1], mask: 'x.xx', vel: [100, 84, 92], i: K.GLASS, l: [1] });
  pat(S, 'K3', 36, 44, { tones: (b, h) => tones(S.chordAt(b, h), 74, 4), ord: [3, 2, 0, 1, 2], mask: 'x.xx', vel: [104, 86, 96], i: K.GLASS, l: [1] });
  const sub = 'R/6 . /2 R/4 . /2 R/2', sub2 = 'R/6 . /2 R/2 F/2 . /2 N/2';
  for (const [a, b] of [[4, 28], [32, 44]]) for (let bar = a; bar < b; bar++) {
    S.line('K4', bar, bar % 2 ? sub2 : sub, { i: K.SUB, v: 120, lo: 26 });
    if (bar >= 12) S.line('K5', bar, bar % 2 ? '. /6 O/1 . /9' : '. /12 O/1 . /3', { i: K.SUB, v: 88, lo: 26 });
  }
  S.line('K4', 28, 'R/16', { i: K.SUB, v: 116, lo: 26 }); S.line('K4', 30, 'R/16', { i: K.SUB, v: 116, lo: 26 });
  // drums: the OPLL's break (K kick, S snare, T/t toms; no cymbal: its ring is too metallic), the PSG's hats, ghost snares, glitches
  const brk = ['K.........S.....', '..K.......S..K..', 'K.........S.....', '..K..K....S..S.t'];
  const intro = ['K...............', '................', 'K.........S.....', '..K.......S.STTt'];
  for (let b = 0; b < BARS; b++) {
    const p = part(b);
    const g = p === 0 ? intro[b] : p === 3 ? ['K...............', '................', 'K.........S.....', 'K.K.S.K.SSSSTTtt'][b - 28]
      : p === 5 ? ['K.........S.....', '..K.......S.....', 'K...............', '................'][b - 44]
      : (b === 4 || b === 20 || b === 32) ? 'K.K.......S.....' : brk[b % 4];
    rhythm(S, 'LR', b, g, K.KIT);
  }
  const D = { h: [K.PHAT, 60, 84], H: [K.PHAT, 60, 112], O: [K.POHAT, 60, 100], s: [K.PSNARE, 60, 64] };
  const hats = ['h.hhH.hhh.hhH.hO', 'h.hhH.hsh.hhH.hh', 'h.hhH.hhh.hhH.hO', 'h.hhH.hsh.hhHhHH'];
  for (let b = 4; b < 44; b++) if (part(b) !== 3) S.drums('A1', b, b < 12 ? 'h...h...h...h...' : hats[b % 4], D);
  S.drums('A1', 31, 'h.h.h.h.hhhhHHHH', D);
  pat(S, 'A2', 12, 28, { tones: (b, h) => tones(S.chordAt(b, h), 81, 4), ord: [3, 0, 2, 1], mask: 'x......x....x..', vel: [104, 90, 96], i: K.PBLIP, l: [1] });
  pat(S, 'A2', 32, 44, { tones: (b, h) => tones(S.chordAt(b, h), 81, 4), ord: [0, 3, 1, 2, 3], mask: 'x....x..x......', vel: [108, 92, 100], i: K.PBLIP, l: [1] });
  for (const b of [11, 19, 27, 35, 39, 43]) S.put('A3', b, '. /12 c6/1 . /1 g6/1 c7/1', { i: K.ZAP, v: 104 });
  S.done(BARS, 4, [[0, 'Dawn', 4], [4, 'Bells', 0], [12, 'Array', 5], [20, 'Lumen', 1], [28, 'Rush', 6], [32, 'Flow', 2], [44, 'Fade', 3]]);
  return msxProject('Lumen Array', { SCC: true, OPLL: 'r' }, I, S.s);
}

CS.DEMOS = CS.DEMOS || {};
CS.DEMOS.msx = [
  { id: 'copper', title: 'Copper Rain', genre: 'chiptronica', key: 'Gm', chip: 'SCC + PSG', make: copperRain },
  { id: 'velvet', title: 'Velvet Signal', genre: 'deephouse', key: 'Fm', chip: 'FM + PSG', make: velvetSignal },
  { id: 'lumen', title: 'Lumen Array', genre: 'dnb', key: 'Dm', chip: 'PSG + SCC + FM', make: lumenArray },
];
})(typeof globalThis !== 'undefined' ? globalThis : this);
