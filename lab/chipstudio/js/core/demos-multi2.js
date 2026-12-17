/* BIT8YTE — more demos for the stack (CS.DEMOS.multi, after js/core/demos-multi.js), in the line of Saitone and
   toriena (こあ 2026-12-16: electronica, not game music). Taken from こあ's own edits (Micro Signal, Copper Rain): straight
   16ths, harmony that moves slowly, short bright sparkle high up, waves that are jagged or change every frame,
   envelopes that stutter inside the note, a tight bass jumping octaves; every part its own set of voices.
     FC + PCE     SUGAR TILES     glitch pop, D minor / F, 128 BPM: the PC Engine's jagged cut stabs, pings and grains,
                                  a sine bass; the VRC6 a toy lead (its echo on the 2A03) and tiles stepping through
                                  its eight duties; the saw's zaps; a kick on the wave, the triangle and the DPCM.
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
   SUGAR TILES — FC (2A03 + VRC6) + PCE. Glitch pop in Saitone's line, D minor / F major, straight 16ths at 128 BPM.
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

CS.DEMOS = CS.DEMOS || {};
(CS.DEMOS.multi = CS.DEMOS.multi || []).push(
  { id: 'sugar', title: 'Sugar Tiles', genre: 'glitch', key: 'Dm', chip: 'FC (VRC6) + PCE', make: sugarTiles },
);
})(typeof globalThis !== 'undefined' ? globalThis : this);
