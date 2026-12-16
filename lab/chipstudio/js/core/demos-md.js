/* BIT8YTE — the demos of the Sega machines (CS.DEMOS.md, CS.DEMOS.sms), electronica in the line of Saitone and toriena
   (こあ 2026-12-16), after the ones こあ edited (Micro Signal, Copper Rain): straight 16ths, harmony that moves slowly, short
   bright pings high up, envelopes that stutter inside a note, a tight bass jumping octaves, sections that change the
   set of voices. No metallic bells (integer ratios only), no bare FM organ or piano, no long held notes.
     MD   CHROME TIDE   glitch house, D minor, ≈ 129 BPM: glass pings of two operators an octave apart, soft FM stabs
                        spread over three channels (left, middle, right), a sub bass with a bite, a grain that flips
                        between two timbres every frame, a sung lead with slides and a late vibrato (its echo on the
                        PSG); the drums on the DAC from the built-in kit, the hats on the PSG's noise.
     SMS  MINT CIRCUIT  chiptronica, A minor, 150 BPM: the PSG alone, the GG's stereo — a hook that bounces across
                        left and right, chords spun at 60 Hz, a bass of octave leaps, noise drums with a pitched kick.
   Written with the tools of js/core/demos.js (CS.demoSong, CS.demoCell) and js/core/demos-fc.js (CS.demoPat). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const Song = CS.demoSong, chordOf = CS.demoChord, pat = CS.demoPat, tones = CS.demoTones, cellLine = CS.demoCell;
function eset(list) { const I = [], K = {}; for (const [key, o] of list) { K[key] = I.length; I.push(Object.assign({ color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); } return { I, K }; }
const vib = (wait, depth) => { const d = depth || 1, c = [2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2].map(x => x * d); return M(Array(wait).fill(0).concat(c), wait); };
const note = (S, id, at, p, v, i, l, fx) => S.add(id, at, { s: 0, l: l || 1, ps: [p], v, slur: false, port: 0, gate: 1, pan: null, fx }, { i });
// the chord's colour over its root at or above lo: its 3rd, its 7th (a 6th chord's 6th; a sus or a triad a flat 7th), its 9th
const colour = (S, b, h, lo) => { const c = chordOf(S.chordAt(b, h)); let r = c.pc; while (r < lo) r += 12; const sev = c.iv[3] != null && c.iv[3] < 12 ? c.iv[3] : 10; return [r + c.iv[1], r + sev, r + 14]; };
// a chord grid (X accent, x hit, - held) voiced over channels, one tone each (an FM channel plays one note)
const spread = (S, ids, b, grid, o) => {
  const g = grid.replace(/\s+/g, '');
  for (let k = 0; k < 16; k++) {
    if (g[k] !== 'X' && g[k] !== 'x') continue;
    let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
    const ps = colour(S, b, k >= 8, o.lo || 62);
    ids.forEach((id, j) => { if (id) note(S, id, b * 16 + k, ps[j], (g[k] === 'X' ? o.acc : o.v) * (j === 1 ? 0.92 : 1), o.i, l, o.fx); });
  }
};
// the same grid as one chord on one channel (a chord instrument spins it at 60 Hz)
const voiced = (S, id, b, grid, o) => {
  const g = grid.replace(/\s+/g, '');
  for (let k = 0; k < 16; k++) {
    if (g[k] !== 'X' && g[k] !== 'x') continue;
    let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
    S.add(id, b * 16 + k, { s: 0, l, ps: colour(S, b, k >= 8, o.lo || 62), v: g[k] === 'X' ? o.acc : o.v, slur: false, port: 0, gate: 1, pan: o.pan == null ? null : o.pan, fx: o.fx }, { i: o.i });
  }
};
// an operator: attack, first decay, second decay, release, sustain level, total level, multiple, detune, key scale
const op = (ar, dr, sr, rr, sl, tl, ml, dt, ks) => ({ ar, dr, sr, rr, sl, tl, ml, dt: dt || 0, ks: ks || 0, dt2: 0, am: 0, ssg: 0 });
const fm = (alg, fb, ops, x) => Object.assign({ alg, fb, ams: 0, pms: 0, lfo: 0, ops }, x || {});

/* =====================================================================================================================
   MD 1. CHROME TIDE — glitch house, D minor, straight 16ths at ≈ 129 BPM (7 frames a 16th).
   Y1 the stabs' middle, the pings' pattern, then the lead · Y2 / Y3 the stabs left and right · Y4 the bass · Y5 glass and
   grain · YD the drums (DAC) · Q1 60 Hz chords · Q2 glitter · Q3 the lead's echo · QN hats.
   ===================================================================================================================== */
function chromeTide() {
  const F = {
    // glass: two pairs, each a carrier with a modulator at twice its rate, the second pair an octave up (2:1, 1:2 — no bells)
    glass: fm(4, 3, [op(31, 16, 8, 8, 8, 30, 2, 0, 2), op(31, 12, 6, 9, 6, 4, 1, 1, 2), op(31, 18, 10, 8, 9, 40, 1, 0, 2), op(31, 13, 7, 9, 6, 14, 2, -1, 2)]),
    // the stab: soft keys, a third harmonic's tine fading fast, the two carriers a hair apart
    stab: fm(4, 2, [op(31, 10, 3, 8, 4, 42, 1, 0, 1), op(31, 9, 4, 9, 3, 6, 1, 1, 1), op(31, 15, 6, 9, 7, 50, 3, 0, 1), op(31, 9, 4, 9, 3, 14, 1, -1, 1)]),
    // the bass: a fundamental with a bite at the start (feedback on the first modulator), an octave pair underneath
    sub: fm(4, 4, [op(31, 14, 6, 10, 6, 30, 1, 0, 1), op(31, 6, 3, 10, 2, 4, 1, 0, 1), op(31, 10, 4, 10, 4, 54, 2, 0, 1), op(31, 6, 3, 10, 2, 14, 1, 1, 1)]),
    // the grain: bright, held; its brightness flips every frame (two timbres, one jagged sound)
    grain: fm(4, 6, [op(31, 4, 0, 10, 1, 30, 1, 0, 1), op(31, 6, 2, 10, 2, 6, 1, 0, 1), op(31, 4, 0, 10, 1, 34, 2, 1, 1), op(31, 6, 2, 10, 2, 12, 1, -1, 1)]),
    // the lead: a reedy two-pair voice, the chip's LFO adding a slow shimmer under the late vibrato
    lead: fm(4, 5, [op(31, 5, 1, 8, 2, 31, 1, 0, 1), op(31, 3, 0, 8, 1, 6, 1, 1, 1), op(31, 6, 1, 8, 2, 35, 1, 0, 1), op(31, 3, 0, 8, 1, 10, 1, -1, 1)], { pms: 1, lfo: 5 }),
  };
  const { I, K } = eset([
    ['LEAD', { kind: 'fm4', name: 'Lead', layers: [Ly({ fm: F.lead, vol: M([15]), duty: M([6, 5, 4, 3, 2, 1, 0], -1, -1), pit: vib(16, 1) })] }],
    ['GLASS', { kind: 'fm4', name: 'Glass ping', layers: [Ly({ fm: F.glass, vol: M([15]) }), Ly({ from: 116, name: 'Flick', fm: F.glass, vol: M([15]), arp: M([12, 12, 0]) })] }],
    ['STAB', { kind: 'fm4', name: 'Stutter stab', layers: [Ly({ fm: F.stab, vol: M([15, 10, 14, 9, 12, 8, 10, 7, 8, 6, 6, 4, 4, 3, 2, 1, 0]), duty: M([4, 3, 2, 1, 0], -1, -1) })] }],
    ['BASS', { kind: 'fm4', name: 'Bite bass', layers: [Ly({ fm: F.sub, vol: M([15, 15, 15, 14, 14, 13, 13, 12], -1, -1) }), Ly({ from: 116, name: 'Punch', fm: F.sub, vol: M([15, 15, 15, 14, 14, 13, 13, 12], -1, -1), duty: M([7, 5, 3, 1, 0], -1, -1) })] }],
    ['GRAIN', { kind: 'fm4', name: 'Grain', layers: [Ly({ fm: F.grain, vol: M([13, 6, 11, 5, 9, 4, 7, 3, 5, 2, 3, 1, 0]), duty: M([0, 6], 0) })] }],
    ['ARP', { kind: 'pulse', name: '60 Hz chord', layers: [Ly({ vol: M([12, 9, 11, 8, 10, 7, 8, 6, 5, 6, 4, 2, 3, 1, 0]), cspd: 1, cdir: 2 })] }],
    ['GLIT', { kind: 'pulse', name: 'Glitter', layers: [Ly({ vol: M([12, 5, 9, 4, 7, 3, 4, 1, 2, 0]) })] }],
    ['ECHO', { kind: 'pulse', name: 'Echo', layers: [Ly({ vol: M([9, 8, 8, 7, 6, 6, 5, 4, 3, 2, 1, 0], -1, 8), pit: vib(16, 1) })] }],
    ['HAT', { kind: 'noise', name: 'Hat', layers: [Ly({ vol: M([11, 5, 2, 0]) })] }],
    ['OHAT', { kind: 'noise', name: 'Open hat', layers: [Ly({ vol: M([10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) })] }],
    ['TICK', { kind: 'noise', name: 'Tick', layers: [Ly({ vol: M([9, 2, 0]) })] }],
    ['DAC', { name: 'DAC kit', layers: [Ly({ vol: M([0]) })] }],
  ]);
  const S = Song({ name: 'tide', title: 'Chrome Tide', t16: 7 });
  const P1 = 'Dm9 | Dm9 | Bbmaj7 | Bbmaj7 | Gm9 | Gm9 | Asus4 | A7', P2 = 'Dm9 | Fmaj7 | Bbmaj7 | C6 | Gm9 | Bbmaj7 | Asus4 | A7';
  S.chords(`Dm9 | Dm9 | Bbmaj7 | Bbmaj7 | ${P1} | ${P2} | Bbmaj7 | Bbmaj7 | Gm9 | Asus4 A7 | ${P2}`);
  const BARS = 32, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : 4);
  // the DAC's kit (CS.PCM_KIT: kick 0, punch 1, snare 2, clap 3, rim 4, hat 5, open hat 6, shaker 7, toms 8 / 9, crash 10)
  const KIT = { K: [K.DAC, 0, 120], P: [K.DAC, 1, 120], S: [K.DAC, 2, 110], C: [K.DAC, 3, 110], r: [K.DAC, 4, 100], s: [K.DAC, 7, 90], t: [K.DAC, 9, 100], T: [K.DAC, 8, 100], X: [K.DAC, 10, 100] };
  const D = { h: [K.HAT, 0, 88], H: [K.HAT, 0, 112], o: [K.OHAT, 1, 96], t: [K.TICK, 0, 84] };
  // ---- glass (Y5): cells of five 16ths walking up the chord, high; in the Drop the grain takes its place ----
  let g5 = cellLine(S, 'Y5', 0, 12, 'x.xx.', ['9', '5', 'R+', '3+', '7'], { lo: 74, i: K.GLASS, v: 96, acc: 118 });
  g5 = cellLine(S, 'Y5', 12, 20, 'x.x.xx.', ['9', '5', 'R+', '3+', '7', '5+'], { lo: 74, i: K.GLASS, v: 100, acc: 120, k0: g5 });
  for (let b = 20; b < 24; b++) pat(S, 'Y5', b, b + 1, { tones: (bb, h) => tones(S.chordAt(bb, h), 62, 4), ord: [0, 2, 1, 3, 2], mask: b === 23 ? 'x.x.x.x.xxxxxxxx' : 'x..x..x...x..x..', vel: [104, 92, 112], i: K.GRAIN, l: [2, 1, 3] });
  cellLine(S, 'Y5', 24, 32, 'x.xx.', ['9', '5', 'R+', '3+', '7'], { lo: 74, i: K.GLASS, v: 92, acc: 116, k0: g5 });
  // ---- the stabs: three tones over Y2 (left), Y1 (middle), Y3 (right); two of them while Y1 plays the pings / the lead ----
  const ST = ['..X-..x-.x-..x-.', '.x-..x-..X-..x-.', '..X-..x-..x-.x-x', '.x-..x-.x-..x-..'];
  spread(S, ['Y2', null, 'Y3'], 3, '..........x-.x-x', { i: K.STAB, v: 84, acc: 100, lo: 62 });
  for (let b = 4; b < 32; b++) {
    const s = sec(b); if (s === 3) continue;
    spread(S, s === 1 ? ['Y2', 'Y1', 'Y3'] : ['Y2', null, 'Y3'], b, b === 11 || b === 31 ? '..X-..x-..x-x-x-' : ST[(b + (s === 2 ? 1 : 0)) % 4], { i: K.STAB, v: s === 2 ? 88 : 96, acc: 112, lo: 62 });
  }
  // ---- the pings (Y1, Pings): a pattern of chord tones over cycles of 13 slots and 5 tones, octave leaps every seventh ----
  pat(S, 'Y1', 12, 20, { tones: (b, h) => tones(S.chordAt(b, h), 69, 6), ord: [0, 2, 4, 1, 3], oct: [0, 0, 12, 0, 0, 0, 12], mask: 'x.xX.x.xx.X.x', vel: [92, 84, 100, 88], i: K.GLASS, l: [1, 2, 1] });
  // ---- the lead (Y1, Return) and its echo on the PSG (Q3), three 16ths later ----
  const LD = ['a5/3 c6/1 . /1 d6/2 e6/2 f6/3 e6/2 c6/2', 'a5/2 c6/2 e6/4 ^f6/4 e6/2 c6/2', 'd6/3 c6/1 . /1 a5/2 bb5/2 d6/3 f6/2 a6/2', 'g6/4 ^e6/4 . /2 c6/2 d6/2 e6/2',
    'f6/3 d6/1 . /1 bb5/2 a5/2 bb5/3 d6/2 f6/2', 'a6/4 ^f6/4 . /2 d6/2 f6/2 a6/2', 'g6/3 e6/1 . /1 d6/2 e6/2 a5/3 d6/2 e6/2', 'c#6/4 ^e6/4 g6/2 e6/2 c#6/2 a5/2'];
  S.bars('Y1', 24, LD, { i: K.LEAD, v: 108, acc: 122 });
  S.echo('Y1', 'Q3', 24, 32, 3, { vs: 0.8, i: K.ECHO });
  // ---- the bass (Y4): octave bounces with pickups; half time in the Drop ----
  const BA = ['R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 R/1 F/1 . /1 O/1 N/1', 'R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 B/1 O/1 . /1 F/1 N/1'];
  S.line('Y4', 2, 'R/2! . /14', { i: K.BASS, v: 104, acc: 120, lo: 33 });
  S.line('Y4', 3, 'R/2! . /6 R/1 . /3 O/1 R/1 F/1 N/1', { i: K.BASS, v: 104, acc: 120, lo: 33 });
  for (let b = 4; b < 32; b++) {
    const s = sec(b);
    S.line('Y4', b, s === 3 ? (b === 23 ? 'R/1! . /3 R/1! . /3 R/1 R/1 O/1 O/1 R/1 O/1 N/1 N/1' : 'R/2! . /6 R/2! . /3 O/1 . /2') : b === 31 ? 'R/1! R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 O/1 O/1 O/1 N/1 N/1 N/1 N/1' : BA[b % 2], { i: K.BASS, v: 104, acc: 124, lo: 33 });
  }
  // ---- the PSG: 60 Hz chords (Q1) through the Pings and the Return, glitter (Q2), stutters in the Drop ----
  const AR = ['x-.x-..x-.x-..x-', '..x-.x-..x-.x-x-'];
  for (let b = 12; b < 32; b++) {
    if (sec(b) === 3) { voiced(S, 'Q1', b, b === 23 ? 'x.x.x.x.xxxxxxxx' : 'x-------x-------', { i: K.ARP, v: 96, acc: 104, lo: 74, fx: b === 23 ? {} : { rtg: 4 } }); continue; }
    voiced(S, 'Q1', b, AR[b % 2], { i: K.ARP, v: 92, acc: 104, lo: 74 });
  }
  let g7 = cellLine(S, 'Q2', 8, 12, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 81, i: K.GLIT, v: 84, acc: 100 });
  g7 = cellLine(S, 'Q2', 12, 20, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 81, i: K.GLIT, v: 92, acc: 108, k0: g7 });
  cellLine(S, 'Q2', 28, 32, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 81, i: K.GLIT, v: 84, acc: 100, k0: g7 });
  // ---- the drums: kick, snare and clap on the DAC, hats on the noise ----
  for (let b = 0; b < 4; b++) S.drums('YD', b, b < 2 ? '..s...s...s...s.' : b === 2 ? 'K.s...s...s...s.' : 'K.s...s.K.s.K.KK', KIT);
  for (let b = 4; b < 32; b++) {
    const s = sec(b);
    const g = s === 3 ? (b === 23 ? 'K.......S.S.SSSS' : b === 22 ? 'K.......S.......' : 'K.......r.....s.')
      : b === 11 || b === 19 ? 'K..rK.S.K.rKS.tT' : b === 31 ? 'K..rS..rK.S.S.SS'
      : s === 4 ? (b % 2 ? 'K..rC..rK.s.C..r' : 'K..rC..rK.r.C.s.') : s === 2 ? (b % 2 ? 'K..rS..rK.s.S..r' : 'K..rS..rK.r.S.s.') : (b % 2 ? 'K...S...K.s.S...' : 'K...S...K...S..s');
    S.drums('YD', b, b === 4 ? 'X' + g.slice(1) : b === 24 ? 'X' + g.slice(1) : g, KIT);
  }
  for (let b = 0; b < 32; b++) {
    const s = sec(b);
    S.drums('QN', b, b < 2 ? 't...t...t...t.t.' : b < 4 ? 'h.h.h.h.h.h.h.hh' : s === 3 ? (b === 23 ? 'h.h.h.h.hhhhHHHH' : 't.....t.....t...') : s === 1 ? 'h.Hoh.Hhh.Hoh.Hh' : 'hhHohhHhhhHohhHH', D);
  }
  const song = S.done(BARS, 4, [[0, 'Boot', 4], [4, 'Signal', 0], [12, 'Pings', 1], [20, 'Drop', 6], [24, 'Return', 5]], { Y2: -100, Y3: 100 });
  // the balance: the PSG under the FM, the glass a step back, the lead in front
  Object.assign(song.tracks.Q1, { mix: 90 }); Object.assign(song.tracks.Q2, { mix: 80 }); Object.assign(song.tracks.Y5, { mix: 88 });
  const pcm = CS.pcmKit(); pcm[7].g = 0.8; pcm[4].g = 0.85;
  return { v: 1, av: 2, hw: 'md', title: 'Chrome Tide', author: 'BIT8YTE', copyright: '', chips: { YM2612: 'd', SN76489: true }, insts: I, samples: [], pcm, songs: [song] };
}

/* =====================================================================================================================
   SMS 1. MINT CIRCUIT — chiptronica, A minor, straight 16ths at 150 BPM (6 frames a 16th), the PSG alone in the GG's
   stereo. T1 the hook (bouncing left / right), T2 60 Hz chords and runs, T3 the bass, TN the drums.
   ===================================================================================================================== */
function mintCircuit() {
  const { I, K } = eset([
    ['LEAD', { kind: 'pulse', name: 'Lead', layers: [
      Ly({ name: 'Bounce', vol: M([15, 12, 14, 12, 11, 10, 10, 9, 9, 8, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 10), pit: vib(10, 1) }),
      Ly({ from: 118, name: 'Bite', vol: M([15, 15, 13, 15, 13, 12, 11, 11, 10, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 11), arp: M([12, 0]), pit: vib(8, 1) }),
    ] }],
    ['SPIN', { kind: 'pulse', name: '60 Hz chord', layers: [Ly({ vol: M([13, 10, 6, 12, 9, 8, 9, 7, 5, 6, 4, 2, 3, 1, 0]), cspd: 1, cdir: 2 })] }],
    ['RUN', { kind: 'pulse', name: 'Run', layers: [Ly({ vol: M([13, 10, 11, 8, 6, 4, 2, 1, 0]) })] }],
    ['GLIT', { kind: 'pulse', name: 'Glitter', layers: [Ly({ vol: M([12, 5, 9, 4, 7, 3, 4, 1, 2, 0]) })] }],
    ['BASS', { kind: 'pulse', name: 'Bass', layers: [Ly({ vol: M([15, 15, 14, 14, 13, 12, 11, 9, 7, 4, 0]) }), Ly({ from: 116, name: 'Punch', vol: M([15, 15, 15, 14, 14, 13, 12, 11, 9, 7, 4, 0]), arp: M([12, 0]) })] }],
    ['KICK', { kind: 'noise', name: 'Kick', layers: [Ly({ vol: M([15, 13, 10, 7, 4, 2, 0]), arp: M([8, 10, 12, 13, 14]) })] }],
    ['SNARE', { kind: 'noise', name: 'Snare', layers: [Ly({ vol: M([15, 13, 6, 12, 10, 9, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([2, 1, 0, 0, 1, 1, 2]) })] }],
    ['HAT', { kind: 'noise', name: 'Hat', layers: [Ly({ vol: M([12, 5, 2, 0]) })] }],
    ['OHAT', { kind: 'noise', name: 'Open hat', layers: [Ly({ vol: M([11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) })] }],
    ['ZIP', { kind: 'noise', name: 'Zip', layers: [Ly({ vol: M([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6]) })] }],
  ]);
  const S = Song({ name: 'mint', title: 'Mint Circuit', t16: 6 });
  const P = 'Am9 | Fmaj7 | Cmaj7 | G6 | Am9 | Fmaj7 | Dm9 | Esus4 E7';
  S.chords(`Am9 | Am9 | Fmaj7 | Esus4 E7 | ${P} | ${P} | Fmaj7 | Fmaj7 | Dm9 | Esus4 E7 | ${P} | Am9 | Am9`);
  const BARS = 34, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  const LR = e => (Math.floor(e.s / 2) % 2 ? 100 : -100);
  // the hook (T1): bouncing 16ths and octave leaps, each pair of 16ths on the other side
  const HK = ['e6/1 . /1 a6/1 b6/2 a6/1 e6/1 . /1 c6/1 d6/1 e6/2 a6/2 c7/2', 'c7/2 a6/1 . /1 g6/1 e6/1 . /2 f6/1 g6/1 a6/2 ^c7/4',
    'b6/1 . /1 g6/1 e6/2 d6/1 e6/1 . /1 g6/1 . /1 b6/2 g6/1 e6/1 d6/2', 'g6/3 e6/1 . /2 d6/1 e6/1 g6/2 b6/2 d7/2 b6/2',
    'e6/1 . /1 a6/1 b6/2 a6/1 e6/1 . /1 c6/1 d6/1 e6/2 c7/2 b6/2', 'a6/2 g6/1 . /1 e6/1 c6/1 . /2 f6/1 g6/1 a6/2 c7/2 e7/2',
    'f7/1 . /1 e7/1 c7/2 a6/1 f6/1 . /1 e6/1 . /1 f6/2 a6/2 c7/2', 'b6/2 a6/1 . /1 a6/1 b6/1 . /2 b6/1 . /1 g#6/1 e6/1 d6/2 b5/2'];
  S.bars('T1', 12, HK, { i: K.LEAD, v: 108, acc: 124 });
  S.bars('T1', 24, HK.map((t, k) => (k === 7 ? 'b6/2 a6/1 . /1 a6/1 b6/1 . /2 b6/1! d7/1 e7/2 g#7/2 b7/2' : t)), { i: K.LEAD, v: 112, acc: 126 });
  // before the hook, runs of five 16ths against the bar (T1); after it the Twin's runs on T2
  cellLine(S, 'T1', 4, 12, 'x.xx.', ['R', '5', '9', '3+', '7'], { lo: 69, i: K.RUN, v: 96, acc: 116, pan: k => (k % 2 ? 100 : -100) });
  pat(S, 'T1', 20, 24, { tones: (b, h) => tones(S.chordAt(b, h), 76, 4), ord: [0, 2, 1, 3], mask: 'x.....x...x.....', vel: [100, 90, 110], i: K.GLIT, l: [2], fx: { rtg: 3 } });
  for (const e of S.raw.T1) if (e.pan == null) e.pan = LR(e);
  // the chords (T2): spun at 60 Hz, syncopated, in the middle; through the Freeze a held, stuttering chord
  const SPG = ['X-..x-..x-.x-.x.', '..x-..x-.x-..x-.', 'x-.x-..x-.x-..x-', '..x-.x-..x-.x-x-'];
  for (const b of [0, 1, 2, 3]) voiced(S, 'T2', b, b === 3 ? '..x-..x-..x-x-x-' : '..x-......x-....', { i: K.SPIN, v: 80 + 4 * b, acc: 100, lo: 64 });
  for (let b = 4; b < 32; b++) {
    if (sec(b) === 3) { voiced(S, 'T2', b, b === 23 ? 'x.x.x.x.xxxxxxxx' : 'x-------x-------', { i: K.SPIN, v: 96, acc: 108, lo: 64, fx: b === 23 ? {} : { rtg: 4 } }); continue; }
    if (sec(b) === 4 && b % 4 === 3) { cellLine(S, 'T2', b, b + 1, 'x.x', ['R+', '9', '5', '3+', '7'], { lo: 69, i: K.RUN, v: 92, acc: 112 }); continue; }
    voiced(S, 'T2', b, SPG[(b + (sec(b) === 1 ? 0 : 2)) % 4], { i: K.SPIN, v: sec(b) === 1 ? 96 : 88, acc: 110, lo: 64 });
  }
  cellLine(S, 'T2', 32, 34, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 76, i: K.GLIT, v: 88, acc: 104 });
  for (const e of S.raw.T2) if (e.pan == null && e.i === K.GLIT) e.pan = LR(e);
  // the bass (T3): octave bounces; half time in the Freeze
  const BA = ['R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 R/1 F/1 . /1 O/1 N/1', 'R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 B/1 O/1 . /1 F/1 N/1'];
  for (let b = 2; b < 4; b++) S.line('T3', b, b === 2 ? 'R/2! . /14' : 'R/2! . /6 R/1 . /3 O/1 R/1 F/1 N/1', { i: K.BASS, v: 100, acc: 120, lo: 45 });
  for (let b = 4; b < 34; b++) {
    const s = sec(b);
    S.line('T3', b, s === 3 ? (b === 23 ? 'R/1! . /3 R/1! . /3 R/1 R/1 O/1 O/1 R/1 O/1 R/1 O/1' : 'R/2! . /6 R/2! . /6') : b === 31 ? 'R/1! R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 O/1 O/1 O/1 N/1 N/1 N/1 N/1' : b === 33 ? 'R/2! . /14' : BA[b % 2], { i: K.BASS, v: 104, acc: 124, lo: 45 });
  }
  // the drums (TN): kick, snare, hats on one noise, the hats panned out
  const D = { K: [K.KICK, 0, 124], S: [K.SNARE, 2, 116], s: [K.SNARE, 2, 70], h: [K.HAT, 0, 88, -100], H: [K.HAT, 0, 112, 100], o: [K.OHAT, 1, 96, 100], z: [K.ZIP, 3, 100] };
  for (let b = 0; b < 34; b++) {
    const s = sec(b);
    const g = b < 2 ? 'h...h...h...h.h.' : b < 4 ? (b === 3 ? 'K.h.h.h.K.h.K.zz' : 'K.h.h.h.h.h.h.hh')
      : s === 3 ? (b === 23 ? 'K.......S.S.SSSS' : 'K...........z...') : b === 31 ? 'K.HoS.HhK.S.S.SS' : b >= 32 ? (b === 33 ? 'K...............' : 'K.h.S.h.K.h.S.h.')
      : b % 4 === 3 ? 'K.HoS.HsK.HsS.Hs' : b % 2 ? 'K.HoS.HhK.HoS.Hs' : 'K.HoS.HhK.HhS.Ho';
    S.drums('TN', b, g, D);
  }
  for (const e of S.raw.TN) if (e.i === K.SNARE && e.v < 80) e.fx = Object.assign({}, e.fx, { rtg: 2 });   // the ghost notes a flam
  const song = S.done(BARS, 4, [[0, 'Boot', 4], [4, 'Run', 0], [12, 'Hook', 5], [20, 'Freeze', 6], [24, 'Twin', 1], [32, 'Mint', 3]], { T3: 0 });
  return { v: 1, av: 2, hw: 'sms', title: 'Mint Circuit', author: 'BIT8YTE', copyright: '', chips: {}, insts: I, samples: [], songs: [song] };
}

CS.DEMOS = CS.DEMOS || {};
CS.DEMOS.md = [{ id: 'tide', title: 'Chrome Tide', genre: 'microhouse', key: 'Dm', chip: 'YM2612', make: chromeTide }];
CS.DEMOS.sms = [{ id: 'mint', title: 'Mint Circuit', genre: 'chiptronica', key: 'Am', chip: 'SN76489', make: mintCircuit }];
})(typeof globalThis !== 'undefined' ? globalThis : this);
