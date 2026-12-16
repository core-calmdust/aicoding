/* BIT8YTE — the demos of the OPN machines (CS.DEMOS.pc88, CS.DEMOS.pc98, CS.DEMOS.aes), electronica in the line of
   Saitone and toriena (こあ 2026-12-16), after the ones こあ edited (Micro Signal, Copper Rain): straight 16ths, harmony that
   moves slowly, short bright pings high up, envelopes that stutter inside a note, a tight bass jumping octaves, sections
   that change the set of voices. No metallic bells (integer ratios only), no bare FM organ or piano, no long held notes.
     PC-88  AMBER PHOSPHOR  microhouse, F minor, ≈ 129 BPM, mono: three FM channels and the SSG — glass pings, a stutter
                            stab, a bass with a bite, the SSG's chords spun at 60 Hz, its glitter and its drums; a sung lead
                            at the end with its echo on the SSG.
     PC-98  LILAC WINDOW    chiptronica, E♭ major, ≈ 129 BPM: six FM channels (stabs left, middle and right, glass
                            bouncing between the sides), the rhythm section, a punch kick and a reversed cymbal on the
                            ADPCM; a lead with its harmony a third below and its echo.
     AES    PETAL ENGINE    liquid breakbeat, E minor, 150 BPM: four FM channels, the SSG, the six ADPCM-A channels for
                            a broken beat, and on the ADPCM-B chords sampled and chopped (made here: one sample a chord).
   Written with the tools of js/core/demos.js (CS.demoSong, CS.demoCell) and js/core/demos-fc.js (CS.demoPat). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const Song = CS.demoSong, chordOf = CS.demoChord, pat = CS.demoPat, tones = CS.demoTones, cellLine = CS.demoCell;
function eset(list) { const I = [], K = {}; for (const [key, o] of list) { K[key] = I.length; I.push(Object.assign({ color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); } return { I, K }; }
const vib = (wait, depth) => { const d = depth || 1, c = [2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2].map(x => x * d); return M(Array(wait).fill(0).concat(c), wait); };
const note = (S, id, at, p, v, i, l, fx, pan) => S.add(id, at, { s: 0, l: l || 1, ps: [p], v, slur: false, port: 0, gate: 1, pan: pan == null ? null : pan, fx }, { i });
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
// the grid on one FM channel, its hits walking through the colour (3rd, 7th, 9th, 7th …)
const walk = (S, id, b, grid, o) => {
  const g = grid.replace(/\s+/g, ''); let n = o.n || 0;
  for (let k = 0; k < 16; k++) {
    if (g[k] !== 'X' && g[k] !== 'x') continue;
    let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
    const ps = colour(S, b, k >= 8, o.lo || 62), w = [0, 1, 2, 1][n++ % 4];
    note(S, id, b * 16 + k, ps[w], g[k] === 'X' ? o.acc : o.v, o.i, l, o.fx, o.pan ? o.pan(n) : null);
  }
  return n;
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
// a drum grid where a character is several drums at once (the rhythm section: rows struck together, one velocity)
const hits = (S, id, b, grid, kit, i) => {
  const g = grid.replace(/\s+/g, '');
  for (let k = 0; k < 16; k++) { const d = kit[g[k]]; if (d) S.add(id, b * 16 + k, { s: 0, l: 1, ps: d[0], v: d[1], slur: false, port: 0, gate: 1, pan: null }, { i }); }
};
// an operator: attack, first decay, second decay, release, sustain level, total level, multiple, detune, key scale
const op = (ar, dr, sr, rr, sl, tl, ml, dt, ks) => ({ ar, dr, sr, rr, sl, tl, ml, dt: dt || 0, ks: ks || 0, dt2: 0, am: 0, ssg: 0 });
const fm = (alg, fb, ops, x) => Object.assign({ alg, fb, ams: 0, pms: 0, lfo: 0, ops }, x || {});
// the SSG (an AY: a logarithmic DAC, so a softer curve and fuller volumes)
const ssg = (o) => Ly(Object.assign({ curve: 0.4, ay: 1 }, o));
// the bass line's bars: octave bounces with pickups
const BA = ['R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 R/1 F/1 . /1 O/1 N/1', 'R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 B/1 O/1 . /1 F/1 N/1'];
const FILL = 'R/1! R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 O/1 O/1 O/1 N/1 N/1 N/1 N/1';

/* =====================================================================================================================
   PC-88 1. AMBER PHOSPHOR — microhouse, F minor, straight 16ths at ≈ 129 BPM (7 frames a 16th), mono.
   O1 glass, then pings, the grain in the Drop and the lead · O2 the bass · O3 the stutter stab · OS1 60 Hz chords ·
   OS2 glitter, then the lead's echo · OS3 the drums (a kick of tone and noise, a snare, hats).
   ===================================================================================================================== */
function amberPhosphor() {
  const F = {
    // glass: two pairs, each a carrier with its modulator at twice its rate, the second pair an octave up (2:1, 1:2)
    glass: fm(4, 3, [op(31, 16, 8, 8, 8, 32, 2, 0, 2), op(31, 12, 6, 9, 6, 4, 1, 1, 2), op(31, 18, 10, 8, 9, 42, 1, 0, 2), op(31, 13, 7, 9, 6, 14, 2, -1, 2)]),
    // the stab: soft keys, the second pair a hair apart and an octave up, a quick fall in brightness
    stab: fm(4, 2, [op(31, 12, 4, 8, 5, 38, 1, 0, 1), op(31, 9, 4, 9, 3, 6, 1, 1, 1), op(31, 14, 6, 9, 7, 46, 2, 0, 1), op(31, 9, 4, 9, 3, 16, 1, -1, 1)]),
    // the bass: a fundamental with a bite at the start, an octave pair underneath
    sub: fm(4, 5, [op(31, 15, 6, 10, 6, 28, 1, 0, 1), op(31, 6, 3, 10, 2, 4, 1, 0, 1), op(31, 10, 4, 10, 4, 52, 2, 0, 1), op(31, 6, 3, 10, 2, 14, 1, 1, 1)]),
    // the grain: bright and held; its brightness flips every frame
    grain: fm(4, 6, [op(31, 4, 0, 10, 1, 28, 1, 0, 1), op(31, 6, 2, 10, 2, 6, 1, 0, 1), op(31, 4, 0, 10, 1, 34, 2, 1, 1), op(31, 6, 2, 10, 2, 12, 1, -1, 1)]),
    // the lead: a reedy voice of two pairs, a little feedback
    lead: fm(4, 5, [op(31, 6, 1, 8, 2, 30, 1, 0, 1), op(31, 3, 0, 8, 1, 6, 1, 1, 1), op(31, 7, 1, 8, 2, 36, 1, 0, 1), op(31, 3, 0, 8, 1, 10, 1, -1, 1)]),
  };
  const { I, K } = eset([
    ['LEAD', { kind: 'fm4', name: 'Lead', layers: [Ly({ fm: F.lead, vol: M([15]), duty: M([6, 5, 4, 3, 2, 1, 0], -1, -1), pit: vib(18, 1) })] }],
    ['GLASS', { kind: 'fm4', name: 'Glass ping', layers: [Ly({ fm: F.glass, vol: M([15]) }), Ly({ from: 116, name: 'Flick', fm: F.glass, vol: M([15]), arp: M([12, 12, 0]) })] }],
    ['STAB', { kind: 'fm4', name: 'Stutter stab', layers: [Ly({ fm: F.stab, vol: M([15, 9, 14, 8, 12, 7, 10, 6, 7, 4, 5, 2, 3, 1, 0]), duty: M([5, 3, 2, 1, 0], -1, -1) })] }],
    ['BASS', { kind: 'fm4', name: 'Bite bass', layers: [Ly({ fm: F.sub, vol: M([15, 15, 15, 14, 14, 13, 13, 12], -1, -1) }), Ly({ from: 116, name: 'Punch', fm: F.sub, vol: M([15, 15, 15, 14, 14, 13, 13, 12], -1, -1), duty: M([8, 5, 3, 1, 0], -1, -1) })] }],
    ['GRAIN', { kind: 'fm4', name: 'Grain', layers: [Ly({ fm: F.grain, vol: M([13, 6, 11, 5, 9, 4, 7, 3, 5, 2, 3, 1, 0]), duty: M([0, 6], 0) })] }],
    ['ARP', { kind: 'ay', name: '60 Hz chord', layers: [ssg({ vol: M([14, 11, 13, 10, 12, 9, 10, 8, 7, 8, 6, 4, 5, 2, 0]), cspd: 1, cdir: 2 })] }],
    ['GLIT', { kind: 'ay', name: 'Glitter', layers: [ssg({ vol: M([13, 7, 11, 6, 9, 5, 6, 2, 3, 0]) })] }],
    ['ECHO', { kind: 'ay', name: 'Echo', layers: [ssg({ vol: M([12, 12, 11, 11, 10, 9, 9, 8, 7, 5, 3, 0], -1, 8), pit: vib(18, 1) })] }],
    ['KICK', { kind: 'ay', name: 'SSG kick', layers: [ssg({ curve: 0.45, ay: 3, np: 24, vol: M([15, 15, 14, 12, 10, 8, 6, 4, 2, 0]), pit: M([64, -32, -32, -28, -24, -20, -16]), duty: M([3, 1]) })] }],
    ['SNARE', { kind: 'ay', name: 'SSG snare', layers: [ssg({ curve: 0.45, ay: 3, np: 7, vol: M([15, 13, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), pit: M([24, -16, -12]), duty: M([3, 2]) })] }],
    ['HAT', { kind: 'ay', name: 'SSG hat', layers: [ssg({ curve: 0.45, ay: 2, np: 1, vol: M([12, 8, 4, 1, 0]) })] }],
    ['OHAT', { kind: 'ay', name: 'SSG open hat', layers: [ssg({ curve: 0.45, ay: 2, np: 1, vol: M([12, 11, 11, 10, 10, 9, 8, 7, 6, 4, 2, 0]) })] }],
    ['TICK', { kind: 'ay', name: 'SSG tick', layers: [ssg({ curve: 0.45, ay: 2, np: 3, vol: M([10, 4, 1, 0]) })] }],
  ]);
  const S = Song({ name: 'amber', title: 'Amber Phosphor', t16: 7 });
  const P = 'Fm9 | Dbmaj7 | Abmaj7 | Eb6 | Fm9 | Dbmaj7 | Bbm9 | Csus4 C7';
  S.chords(`Fm9 | Fm9 | Dbmaj7 | Csus4 C7 | ${P} | ${P} | Dbmaj7 | Dbmaj7 | Bbm9 | Csus4 C7 | ${P}`);
  const BARS = 32, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : 4);
  // ---- O1: glass in cells of five 16ths, then pings over cycles of 13 slots, the grain in the Drop, the lead ----
  const g1 = cellLine(S, 'O1', 0, 12, 'x.xx.', ['9', '5', 'R+', '3+', '7'], { lo: 72, i: K.GLASS, v: 96, acc: 118 });
  pat(S, 'O1', 12, 20, { tones: (b, h) => tones(S.chordAt(b, h), 69, 6), ord: [0, 2, 4, 1, 3], oct: [0, 0, 12, 0, 0, 0, 12], mask: 'x.xX.x.xx.X.x', vel: [94, 86, 102, 90], i: K.GLASS, l: [1, 2, 1], k: g1 });
  for (let b = 20; b < 24; b++) pat(S, 'O1', b, b + 1, { tones: (bb, h) => tones(S.chordAt(bb, h), 60, 4), ord: [0, 2, 1, 3, 2], mask: b === 23 ? 'x.x.x.x.xxxxxxxx' : 'x..x..x...x..x..', vel: [104, 92, 112], i: K.GRAIN, l: [2, 1, 3] });
  const LD = ['c6/2 eb6/1 f6/3 g6/2 ab6/2 g6/2 eb6/4', 'f6/6 ab6/2 . /2 c7/2 bb6/2 ab6/2', 'eb6/2 c6/1 ab5/3 bb5/2 c6/2 eb6/2 g6/4', 'bb6/6 g6/2 . /2 f6/2 eb6/2 c6/2',
    'ab6/2 g6/1 f6/3 eb6/2 f6/2 ab6/2 c7/4', 'db7/6 c7/2 . /2 ab6/2 f6/2 ab6/2', 'f6/2 ab6/1 bb6/3 c7/2 db7/2 c7/2 ab6/4', 'g6/4 ^f6/4 e6/2 g6/2 bb6/2 c7/2'];
  S.bars('O1', 24, LD, { i: K.LEAD, v: 110, acc: 124 });
  // ---- O2: the bass, from the third bar; half time in the Drop ----
  S.line('O2', 2, 'R/2! . /14', { i: K.BASS, v: 104, acc: 120, lo: 29 });
  S.line('O2', 3, 'R/2! . /6 R/1 . /3 O/1 R/1 F/1 N/1', { i: K.BASS, v: 104, acc: 120, lo: 29 });
  for (let b = 4; b < 32; b++) {
    const s = sec(b);
    S.line('O2', b, s === 3 ? (b === 23 ? 'R/1! . /3 R/1! . /3 R/1 R/1 O/1 O/1 R/1 O/1 N/1 N/1' : 'R/2! . /6 R/2! . /3 O/1 . /2') : b === 11 || b === 31 ? FILL : BA[b % 2], { i: K.BASS, v: 104, acc: 124, lo: 29 });
  }
  // ---- O3: the stab, its hits walking through the chord's colour (two in a bar in the Drop) ----
  const ST = ['..X-..x-.x-..x-.', '.x-..x-..X-..x-.', '..X-..x-..x-.x-x', '.x-..x-.x-..x-..'];
  let n3 = walk(S, 'O3', 3, '..........x-.x-x', { i: K.STAB, v: 84, acc: 100, lo: 62 });
  for (let b = 4; b < 32; b++) {
    const s = sec(b);
    n3 = walk(S, 'O3', b, s === 3 ? (b === 23 ? '..x-..x-..x-x-x-' : 'X-.......x-.....') : b === 11 || b === 31 ? '..X-..x-..x-x-x-' : ST[(b + (s === 2 ? 1 : 0)) % 4], { i: K.STAB, v: s === 4 ? 86 : 94, acc: 110, lo: 62, n: n3 });
  }
  // ---- OS1: 60 Hz chords from the Scan; in the Drop a held chord that stutters ----
  const AR = ['x-.x-..x-.x-..x-', '..x-.x-..x-.x-x-'];
  for (let b = 8; b < 32; b++) {
    if (sec(b) === 3) { voiced(S, 'OS1', b, b === 23 ? 'x.x.x.x.xxxxxxxx' : 'x-------x-------', { i: K.ARP, v: 96, acc: 104, lo: 72, fx: b === 23 ? {} : { rtg: 4 } }); continue; }
    voiced(S, 'OS1', b, b < 12 ? '..x-......x-....' : AR[b % 2], { i: K.ARP, v: b < 12 ? 84 : 94, acc: 106, lo: 72 });
  }
  // ---- OS2: glitter high up, then the lead's echo three 16ths behind ----
  let g2 = cellLine(S, 'OS2', 6, 12, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 81, i: K.GLIT, v: 84, acc: 100 });
  g2 = cellLine(S, 'OS2', 12, 20, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 81, i: K.GLIT, v: 92, acc: 108, k0: g2 });
  pat(S, 'OS2', 20, 24, { tones: (b, h) => tones(S.chordAt(b, h), 84, 4), ord: [0, 2, 1, 3], mask: 'x.....x...x.....', vel: [96, 86, 104], i: K.GLIT, l: [2], fx: { rtg: 3 } });
  S.echo('O1', 'OS2', 24, 32, 3, { vs: 0.82, i: K.ECHO });
  // ---- OS3: the drums on one SSG channel (a kick, a snare, hats: one at a time) ----
  const D = { K: [K.KICK, 36, 120], k: [K.KICK, 36, 90], S: [K.SNARE, 60, 112], s: [K.SNARE, 60, 64], h: [K.HAT, 0, 84], H: [K.HAT, 0, 112], o: [K.OHAT, 1, 100], t: [K.TICK, 0, 88] };
  for (let b = 0; b < 32; b++) {
    const s = sec(b);
    const g = b < 2 ? 't...t...t...t.t.' : b === 2 ? 'K.h.h.h.K.h.h.hh' : b === 3 ? 'K.h.h.h.K.h.K.KK'
      : s === 3 ? (b === 23 ? 'K.......S.S.SSSS' : b === 22 ? 'K.......S.....t.' : 'K.......t.....t.')
      : b === 11 || b === 19 || b === 31 ? 'K.HoS.HkK.S.S.SS'
      : s === 1 ? (b % 2 ? 'K.HoS.HhK.HoS.Hs' : 'K.HoS.HhK.HhS.Ho') : (b % 2 ? 'K.HoS.HkK.HoS.Hs' : 'KhHoS.HhKhHhS.Ho');
    S.drums('OS3', b, g, D);
  }
  const song = S.done(BARS, 4, [[0, 'Boot', 4], [4, 'Phosphor', 0], [12, 'Scan', 1], [20, 'Drop', 6], [24, 'Return', 5]]);
  Object.assign(song.tracks.OS1, { mix: 88 }); Object.assign(song.tracks.OS2, { mix: 86 }); Object.assign(song.tracks.OS3, { mix: 88 });
  return { v: 1, av: 2, hw: 'pc88', title: 'Amber Phosphor', author: 'BIT8YTE', copyright: '', chips: { YM2203: true }, insts: I, samples: [], songs: [song] };
}

/* =====================================================================================================================
   PC-98 1. LILAC WINDOW — chiptronica, E♭ major, straight 16ths at ≈ 129 BPM (7 frames a 16th), stereo.
   W1 pings, then the lead · W2 / W3 / W4 the stabs left, right, middle (W4 the lead's harmony at the end) · W5 glass
   bouncing between the sides · W6 the bass · WS1 60 Hz chords · WS2 glitter, then the lead's echo · WS3 a shaker ·
   WR the rhythm section · WB the ADPCM: a punch under the kick, a reversed cymbal into the sections.
   ===================================================================================================================== */
function lilacWindow() {
  const F = {
    glass: fm(4, 2, [op(31, 15, 8, 8, 8, 34, 2, 0, 2), op(31, 11, 6, 9, 6, 6, 1, 1, 2), op(31, 18, 10, 8, 9, 44, 1, 0, 2), op(31, 12, 7, 9, 6, 16, 2, -1, 2)]),
    // the stab: a soft electric keys (no tine), the brightness falling within a 16th
    stab: fm(4, 3, [op(31, 14, 5, 8, 5, 36, 1, 0, 1), op(31, 9, 4, 8, 3, 6, 1, 1, 1), op(31, 16, 6, 8, 7, 44, 1, 0, 1), op(31, 9, 4, 8, 3, 14, 2, -1, 1)]),
    // the bass: round, with a short click of feedback at the start
    sub: fm(4, 4, [op(31, 16, 6, 10, 6, 30, 1, 0, 1), op(31, 5, 3, 10, 2, 4, 1, 0, 1), op(31, 12, 5, 10, 5, 50, 2, 0, 1), op(31, 5, 3, 10, 2, 16, 1, 1, 1)]),
    // the lead: a breathy flute-like voice (a soft modulator at the same rate, a quiet octave pair)
    lead: fm(4, 4, [op(28, 5, 1, 7, 2, 34, 1, 0, 1), op(26, 3, 0, 7, 1, 6, 1, 1, 1), op(31, 8, 2, 7, 3, 40, 2, 0, 1), op(26, 3, 0, 7, 1, 18, 2, -1, 1)], { pms: 1, lfo: 4 }),
  };
  const { I, K } = eset([
    ['LEAD', { kind: 'fm4', name: 'Lead', layers: [Ly({ fm: F.lead, vol: M([15]), duty: M([5, 4, 3, 2, 1, 0], -1, -1), pit: vib(20, 1) })] }],
    ['HARM', { kind: 'fm4', name: 'Harmony', layers: [Ly({ fm: F.lead, vol: M([13]), duty: M([3]), pit: vib(22, 1) })] }],
    ['GLASS', { kind: 'fm4', name: 'Glass ping', layers: [Ly({ fm: F.glass, vol: M([15]) }), Ly({ from: 116, name: 'Flick', fm: F.glass, vol: M([15]), arp: M([12, 12, 0]) })] }],
    ['STAB', { kind: 'fm4', name: 'Stutter keys', layers: [Ly({ fm: F.stab, vol: M([15, 10, 14, 9, 12, 8, 10, 7, 8, 5, 6, 3, 3, 1, 0]), duty: M([4, 3, 2, 1, 0], -1, -1) })] }],
    ['BASS', { kind: 'fm4', name: 'Round bass', layers: [Ly({ fm: F.sub, vol: M([15, 15, 15, 14, 14, 13, 13, 12], -1, -1) }), Ly({ from: 116, name: 'Punch', fm: F.sub, vol: M([15, 15, 15, 14, 14, 13, 13, 12], -1, -1), duty: M([7, 4, 2, 0], -1, -1) })] }],
    ['ARP', { kind: 'ay', name: '60 Hz chord', layers: [ssg({ vol: M([14, 11, 13, 10, 12, 9, 10, 8, 7, 8, 6, 4, 5, 2, 0]), cspd: 1, cdir: 2 })] }],
    ['GLIT', { kind: 'ay', name: 'Glitter', layers: [ssg({ vol: M([13, 7, 11, 6, 9, 5, 6, 2, 3, 0]) })] }],
    ['ECHO', { kind: 'ay', name: 'Echo', layers: [ssg({ vol: M([12, 12, 11, 11, 10, 9, 9, 8, 7, 5, 3, 0], -1, 8), pit: vib(20, 1) })] }],
    ['BUZZ', { kind: 'ay', name: 'Buzz', layers: [ssg({ ay: 4, env: 10, envX: 0, vol: M([15, 15, 15, 15, 15, 15, 15, 15, 0]) })] }],
    ['SHK', { kind: 'ay', name: 'SSG shaker', layers: [ssg({ curve: 0.45, ay: 2, np: 2, vol: M([8, 11, 12, 10, 7, 3, 0]) })] }],
    ['TICK', { kind: 'ay', name: 'SSG tick', layers: [ssg({ curve: 0.45, ay: 2, np: 1, vol: M([11, 5, 2, 0]) })] }],
    ['RHY', { kind: 'opnar', name: 'Rhythm', layers: [Ly({ vol: M([15]) })] }],
    ['PCM', { name: 'ADPCM', layers: [Ly({ vol: M([0]) })] }],
  ]);
  const S = Song({ name: 'lilac', title: 'Lilac Window', t16: 7 });
  const P = 'Abmaj7 | Gm7 | Cm9 | Bbsus4 Bb | Abmaj7 | Gm7 | Fm9 | Bbsus4 Bb7';
  S.chords(`Abmaj7 | Abmaj7 | Gm7 | Bbsus4 Bb7 | ${P} | ${P} | Fm9 | Fm9 | Gm7 | Bbsus4 Bb7 | ${P}`);
  const BARS = 32, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : 4);
  // ---- W5: glass, cells of five 16ths, each note on the other side ----
  const side = k => (k % 2 ? 100 : -100);
  let g5 = cellLine(S, 'W5', 0, 12, 'x.xx.', ['9', '5', 'R+', '3+', '7'], { lo: 72, i: K.GLASS, v: 94, acc: 116, pan: side });
  g5 = cellLine(S, 'W5', 12, 20, 'x.x.xx.', ['9', '5', 'R+', '3+', '7', '5+'], { lo: 72, i: K.GLASS, v: 96, acc: 116, k0: g5, pan: side });
  cellLine(S, 'W5', 24, 32, 'x.xx.', ['9', '5', 'R+', '3+', '7'], { lo: 72, i: K.GLASS, v: 88, acc: 110, k0: g5, pan: side });
  // ---- W1: pings before the lead ----
  pat(S, 'W1', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 67, 6), ord: [0, 3, 1, 4, 2], oct: [0, 12, 0, 0, 12], mask: 'x..x.X..x.x', vel: [90, 82, 98], i: K.GLASS, l: [1, 2] });
  for (let b = 20; b < 24; b++) pat(S, 'W1', b, b + 1, { tones: (bb, h) => tones(S.chordAt(bb, h), 72, 4), ord: [0, 2, 1, 3], mask: b === 23 ? 'x.x.x.x.xxxxxxxx' : 'x.....x...x.....', vel: [96, 88, 104], i: K.GLASS, l: [2] });
  // ---- the lead (W1) in the Bloom and the Return; in the Return its harmony a third below (W4) and its echo (WS2) ----
  const LD = ['. /1 eb6/1 g6/2 ab6/4 g6/2 eb6/2 c6/4', 'd6/3 f6/3 g6/2 bb6/3 a6/3 f6/2', '. /1 g6/1 bb6/2 d7/4 c7/2 bb6/2 g6/4', 'f6/3 eb6/3 c6/2 d6/3 f6/3 bb6/2',
    '. /1 c7/1 bb6/2 ab6/4 g6/2 eb6/2 g6/4', 'f6/3 d6/3 bb5/2 d6/3 f6/3 a6/2', '. /1 ab6/1 g6/2 f6/4 eb6/2 c6/2 eb6/4', 'f6/6 ^eb6/2 d6/2 f6/2 ab6/2 bb6/2'];
  S.bars('W1', 12, LD, { i: K.LEAD, v: 106, acc: 120 });
  S.bars('W1', 24, LD.map((t, k) => (k === 7 ? 'f6/6 ^eb6/2 d6/2 f6/2 ab6/2 c7/2' : t)), { i: K.LEAD, v: 112, acc: 124 });
  S.harm('W1', 'W4', 24, 32, [0, 2, 3, 5, 7, 8, 10], -2, { i: K.HARM, vs: 0.84, pan: 0 });
  S.echo('W1', 'WS2', 12, 20, 3, { vs: 0.7, i: K.ECHO, pan: 100 });
  S.echo('W1', 'WS2', 24, 32, 3, { vs: 0.78, i: K.ECHO, pan: 100 });
  // ---- the stabs: the colour over W2 (left), W4 (middle), W3 (right); without the middle under the lead's harmony ----
  const ST = ['X-..x-..x-.x-.x.', '..x-..x-.x-..x-.', 'x-.x-..x-.x-..x-', '..x-.x-..x-.x-x-'];
  spread(S, ['W2', null, 'W3'], 3, '..........x-.x-x', { i: K.STAB, v: 84, acc: 100, lo: 62 });
  for (let b = 4; b < 32; b++) {
    const s = sec(b);
    if (s === 3) { spread(S, ['W2', 'W4', 'W3'], b, b === 23 ? '..x-..x-..x-x-x-' : 'X-..........x-..', { i: K.STAB, v: 90, acc: 104, lo: 62 }); continue; }
    spread(S, s === 4 ? ['W2', null, 'W3'] : ['W2', 'W4', 'W3'], b, b === 11 || b === 19 ? '..X-..x-..x-x-x-' : ST[(b + (s === 2 ? 2 : 0)) % 4], { i: K.STAB, v: s === 2 ? 86 : 94, acc: 110, lo: 62 });
  }
  // ---- W6: the bass; in the Drift the SSG's buzz takes the low end ----
  S.line('W6', 2, 'R/2! . /14', { i: K.BASS, v: 104, acc: 120, lo: 31 });
  S.line('W6', 3, 'R/2! . /6 R/1 . /3 O/1 R/1 F/1 N/1', { i: K.BASS, v: 104, acc: 120, lo: 31 });
  for (let b = 4; b < 32; b++) {
    if (sec(b) === 3) { S.line('W6', b, b === 23 ? 'R/1! . /3 R/1! . /3 R/1 R/1 O/1 O/1 R/1 O/1 N/1 N/1' : 'R/2! . /14', { i: K.BASS, v: 100, acc: 118, lo: 31 }); continue; }
    S.line('W6', b, b === 11 || b === 31 ? FILL : BA[(b + 1) % 2], { i: K.BASS, v: 104, acc: 124, lo: 31 });
  }
  for (let b = 20; b < 23; b++) S.line('WS3', b, 'R/1! . /2 R/1 . /2 R/1 . /1 O/1 . /2 R/1 . /1 F/1 O/1 N/1', { i: K.BUZZ, v: 104, acc: 120, lo: 43 });
  // ---- WS1: 60 Hz chords; WS2 glitter before the lead ----
  const AR = ['x-.x-..x-.x-..x-', '..x-.x-..x-.x-x-'];
  for (let b = 4; b < 32; b++) {
    if (sec(b) === 3) { voiced(S, 'WS1', b, b === 23 ? 'x.x.x.x.xxxxxxxx' : 'x-------x-------', { i: K.ARP, v: 94, acc: 104, lo: 72, fx: b === 23 ? {} : { rtg: 4 }, pan: -100 }); continue; }
    voiced(S, 'WS1', b, AR[b % 2], { i: K.ARP, v: sec(b) === 1 ? 84 : 92, acc: 104, lo: 72, pan: -100 });
  }
  cellLine(S, 'WS2', 6, 12, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 81, i: K.GLIT, v: 86, acc: 102, pan: k => (k % 3 ? 100 : -100) });
  pat(S, 'WS2', 20, 24, { tones: (b, h) => tones(S.chordAt(b, h), 84, 4), ord: [0, 2, 1, 3], mask: '..x.....x.....x.', vel: [94, 84, 102], i: K.GLIT, l: [2], fx: { rtg: 3 } });
  // ---- WS3: a shaker (not in the Drift: the buzz bass is there) ----
  for (let b = 0; b < 32; b++) {
    const s = sec(b); if (s === 3 && b < 23) continue;
    S.drums('WS3', b, b < 2 ? 't.......t.....t.' : b === 23 ? '..........t.t.tt' : s === 2 ? '.s.s.s.s.s.s.s.s' : '.s..s..s.s..s..s', { s: [K.SHK, 0, 88], t: [K.TICK, 0, 84] });
  }
  // ---- WR: the rhythm section (HH 0 · TOP 1 · TOM 2 · RIM 3 · SD 4 · BD 5; a character strikes one or more) ----
  const R = { B: [[5], 120], X: [[5, 0], 116], S: [[4], 112], Z: [[4, 0], 108], s: [[4], 66], r: [[3], 96], h: [[0], 76], H: [[0], 104], t: [[1], 92], T: [[2], 104], C: [[5, 1], 124] };
  for (let b = 0; b < 32; b++) {
    const s = sec(b);
    const g = b < 2 ? 'h...h...h...h.h.' : b === 2 ? 'X.h.h.h.X.h.h.hh' : b === 3 ? 'X.h.h.h.X.h.B.BB'
      : s === 3 ? (b === 23 ? 'B.......S.S.SSSS' : b === 22 ? 'B.......S.....r.' : 'B.......r.....r.')
      : b === 11 || b === 19 || b === 31 ? 'X.hrZ.hrX.S.S.SS'
      : (b === 4 || b === 12 || b === 24) ? 'C.HhZ.HrX.HhZ.Hs'
      : s === 2 ? (b % 2 ? 'X.HtZ.HrX.HtZ.Hs' : 'X.HhZ.HrXrHhZ.Ht') : (b % 2 ? 'X.HhZ.HrX.HhZ.Hs' : 'X.HhZ.HhX.HrZ.Ht');
    hits(S, 'WR', b, g, R, K.RHY);
  }
  // ---- WB: the ADPCM: the punch under the main kicks, a reversed cymbal swelling into bars 4, 12, 20 and 24 ----
  const kit = CS.pcmKit(), crash = CS.pcmFloat(kit[10]), rev = Float32Array.from(crash).reverse(), sr = kit[10].sr;
  const swell = Math.min(15, Math.round(rev.length / sr / (7 / 60)));
  const pcm = kit.concat([{ name: 'Reverse cymbal', d: CS.pcmEncode(rev), sr, loop: -1, g: 0.7 }]);
  pcm[1].g = 0.9;
  for (let b = 4; b < 32; b++) {
    const s = sec(b); if (s === 3) continue;
    S.drums('WB', b, b === 11 || b === 19 ? (swell > 7 ? 'P...............' : 'P.......P.......') : b === 31 ? 'P.......P.......' : 'P.......P.....p.', { P: [K.PCM, 1, 116], p: [K.PCM, 1, 80] });
  }
  for (const b of [3, 11, 19, 23]) S.add('WB', b * 16 + 16 - swell, { s: 0, l: swell, ps: [11], v: 110, slur: false, port: 0, gate: 1, pan: null }, { i: K.PCM });
  const song = S.done(BARS, 4, [[0, 'Window', 4], [4, 'Lilac', 0], [12, 'Bloom', 1], [20, 'Drift', 6], [24, 'Return', 5]], { W2: -100, W3: 100, WS1: -100, WS2: 100 });
  Object.assign(song.tracks.WS1, { mix: 86 }); Object.assign(song.tracks.W5, { mix: 88 }); Object.assign(song.tracks.WB, { mix: 90 }); Object.assign(song.tracks.W6, { mix: 88 });
  return { v: 1, av: 2, hw: 'pc98', title: 'Lilac Window', author: 'BIT8YTE', copyright: '', chips: { YM2608: true }, insts: I, samples: [], pcm, songs: [song] };
}

/* =====================================================================================================================
   AES 1. PETAL ENGINE — liquid breakbeat, E minor, straight 16ths at 150 BPM (6 frames a 16th), stereo.
   Z1 pings, then the lead · Z2 glass arpeggios, then the lead's harmony · Z3 the stutter stab · Z4 the bass ·
   ZS1 60 Hz chords · ZS2 glitter, then the lead's echo · ZS3 blips an octave apart · ZA1-6 the broken beat
   (kick, snare and clap, hats, open hat and shaker, rim and toms, crash) · ZB chords sampled here and chopped.
   ===================================================================================================================== */
// a chord as a sample: each tone a few harmonics, the upper ones dying first (a soft pluck of a pad), two voices a
// few cents apart; the tones in the octave from G3
function chordSample(sym, sr) {
  const c = chordOf(sym); let r = c.pc; while (r < 55) r += 12;
  const ps = c.iv.map(x => r + (x >= 12 ? x - 12 : x)).concat([r - 12]), n = Math.round(sr * 0.5), x = new Float32Array(n);
  ps.forEach((p, j) => {
    for (const det of [-0.0018, 0.0018]) {
      const f = 440 * Math.pow(2, (p - 69) / 12) * (1 + det), a0 = j === ps.length - 1 ? 0.6 : 1;
      for (let h = 1; h <= 7 && f * h < sr / 2.4; h++) {
        const w = 2 * Math.PI * f * h / sr, ah = a0 * Math.pow(h, -1.25), dk = 1 / sr * (4 + 9 * (h - 1)), ph = (j * 1.7 + h * 0.9 + det * 400) % (2 * Math.PI);
        for (let i = 0; i < n; i++) x[i] += ah * Math.sin(w * i + ph) * Math.exp(-dk * i);
      }
    }
  });
  let pk = 0; for (let i = 0; i < n; i++) { const t = i / sr, e = Math.min(1, t / 0.003) * Math.exp(-t / 0.3) * Math.min(1, (n - i) / (sr * 0.02)); x[i] *= e; pk = Math.max(pk, Math.abs(x[i])); }
  for (let i = 0; i < n; i++) x[i] = x[i] / pk * 0.95;
  return x;
}
CS.demoChordSample = chordSample;
function petalEngine() {
  const F = {
    glass: fm(4, 3, [op(31, 16, 9, 9, 8, 32, 2, 0, 2), op(31, 13, 7, 9, 6, 5, 1, 1, 2), op(31, 18, 10, 9, 9, 42, 1, 0, 2), op(31, 14, 8, 9, 6, 14, 2, -1, 2)]),
    stab: fm(4, 2, [op(31, 12, 4, 8, 5, 38, 1, 0, 1), op(31, 9, 4, 9, 3, 6, 1, 1, 1), op(31, 14, 6, 9, 7, 46, 2, 0, 1), op(31, 9, 4, 9, 3, 16, 1, -1, 1)]),
    // the bass: a deep round body, a growl that opens with the accent (the brightness macro)
    sub: fm(4, 5, [op(31, 12, 5, 10, 5, 30, 1, 0, 1), op(31, 5, 2, 10, 2, 4, 1, 0, 1), op(31, 10, 4, 10, 4, 50, 2, 0, 1), op(31, 5, 2, 10, 2, 14, 1, 1, 1)]),
    // the lead: bright and singing, a third of feedback, the chip's LFO under the late vibrato
    lead: fm(4, 5, [op(31, 5, 1, 8, 2, 29, 1, 0, 1), op(31, 3, 0, 8, 1, 6, 1, 1, 1), op(31, 6, 1, 8, 2, 37, 2, 0, 1), op(31, 3, 0, 8, 1, 12, 1, -1, 1)], { pms: 1, lfo: 5 }),
  };
  const { I, K } = eset([
    ['LEAD', { kind: 'fm4', name: 'Lead', layers: [Ly({ fm: F.lead, vol: M([15]), duty: M([6, 5, 4, 3, 2, 1, 0], -1, -1), pit: vib(16, 1) })] }],
    ['HARM', { kind: 'fm4', name: 'Harmony', layers: [Ly({ fm: F.lead, vol: M([13]), duty: M([3]), pit: vib(18, 1) })] }],
    ['GLASS', { kind: 'fm4', name: 'Glass ping', layers: [Ly({ fm: F.glass, vol: M([15]) }), Ly({ from: 116, name: 'Flick', fm: F.glass, vol: M([15]), arp: M([12, 12, 0]) })] }],
    ['STAB', { kind: 'fm4', name: 'Stutter stab', layers: [Ly({ fm: F.stab, vol: M([15, 9, 14, 8, 12, 7, 10, 6, 7, 4, 5, 2, 3, 1, 0]), duty: M([5, 3, 2, 1, 0], -1, -1) })] }],
    ['BASS', { kind: 'fm4', name: 'Growl bass', layers: [Ly({ fm: F.sub, vol: M([15, 15, 15, 14, 14, 13, 13, 12], -1, -1), duty: M([2, 1, 0], -1, -1) }), Ly({ from: 116, name: 'Growl', fm: F.sub, vol: M([15, 15, 15, 14, 14, 13, 13, 12], -1, -1), duty: M([9, 7, 5, 4, 3, 2, 1, 0], -1, -1) })] }],
    ['ARP', { kind: 'ay', name: '60 Hz chord', layers: [ssg({ vol: M([14, 11, 13, 10, 12, 9, 10, 8, 7, 8, 6, 4, 5, 2, 0]), cspd: 1, cdir: 2 })] }],
    ['GLIT', { kind: 'ay', name: 'Glitter', layers: [ssg({ vol: M([13, 7, 11, 6, 9, 5, 6, 2, 3, 0]) })] }],
    ['ECHO', { kind: 'ay', name: 'Echo', layers: [ssg({ vol: M([12, 12, 11, 11, 10, 9, 9, 8, 7, 5, 3, 0], -1, 8), pit: vib(16, 1) })] }],
    ['BLIP', { kind: 'ay', name: 'Blip', layers: [ssg({ vol: M([13, 12, 10, 8, 5, 2, 0]), pit: M([0, 0, 24, 24]) })] }],
    ['RISE', { kind: 'ay', name: 'Noise rise', layers: [ssg({ ay: 2, np: 1, vol: M([13, 9, 6, 3, 1, 0]) })] }],
    ['PCM', { name: 'ADPCM', layers: [Ly({ vol: M([0]) })] }],
  ]);
  const S = Song({ name: 'petal', title: 'Petal Engine', t16: 6 });
  const P = 'Em9 | Cmaj7 | Gmaj7 | D6 | Em9 | Cmaj7 | Am9 | Bsus4 B7';
  S.chords(`Em9 | Em9 | Cmaj7 | Bsus4 B7 | ${P} | ${P} | Cmaj7 | Cmaj7 | Am9 | Bsus4 B7 | ${P} | Em9 | Cmaj7 | Gmaj7 | D6 | Am9 | Cmaj7 | Bsus4 | B7`);
  const BARS = 40, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  // ---- the chopped chords (ZB): one sample a chord, after the kit ----
  const SR = 16000, kit = CS.pcmKit(), syms = [...new Set(S.ch.flat())], cIx = {};
  const pcm = kit.concat(syms.map((sym, k) => { cIx[sym] = kit.length + k; return { name: 'Chord ' + sym, d: CS.pcmEncode(chordSample(sym, SR)), sr: SR, loop: -1 }; }));
  pcm[7].g = 0.8; pcm[4].g = 0.9;
  const chop = (b, grid, v, fx) => { const g = grid.replace(/\s+/g, ''); for (let k = 0; k < 16; k++) if (g[k] === 'x' || g[k] === 'X') S.add('ZB', b * 16 + k, { s: 0, l: 1, ps: [cIx[S.chordAt(b, k >= 8)]], v: g[k] === 'X' ? v + 14 : v, slur: false, port: 0, gate: 1, pan: null, fx }, { i: K.PCM }); };
  const CH = ['X..x..x...x..x..', 'X..x..x.x..x.x..', '..x..x..X..x..x.', 'X..x..x...x.xxxx'];
  for (let b = 0; b < 40; b++) {
    const s = sec(b);
    if (s === 3) { chop(b, b === 23 ? 'X.x.x.x.xxxxxxxx' : b === 22 ? 'X..x..x.X..x..x.' : 'X.........x.....', 96, b === 20 || b === 21 ? { rtg: 3 } : null); continue; }
    if (s === 2 || s === 4) { if (b % 4 === 3) chop(b, '........X..x.x..', 88); continue; }   // under the lead: a few
    chop(b, b < 2 ? 'X.......x.......' : CH[b % 4], s === 0 ? 92 : 100);
  }
  // ---- Z1: pings over cycles of 11 slots; the lead in the Bloom and the Rush ----
  pat(S, 'Z1', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 71, 6), ord: [0, 2, 4, 1, 3], oct: [0, 12, 0, 0, 12, 0], mask: 'x.xX.x..x.x', vel: [92, 84, 100], i: K.GLASS, l: [1, 2, 1] });
  pat(S, 'Z1', 20, 24, { tones: (b, h) => tones(S.chordAt(b, h), 76, 4), ord: [0, 2, 1, 3], mask: 'x.....x...x.....', vel: [96, 88, 104], i: K.GLASS, l: [2] });
  pat(S, 'Z1', 32, 40, { tones: (b, h) => tones(S.chordAt(b, h), 71, 6), ord: [0, 2, 4, 1, 3], oct: [0, 12, 0, 0, 12, 0], mask: 'x.xX.x..x.x', vel: [92, 84, 100], i: K.GLASS, l: [1, 2, 1] });
  const LD = ['e6/1 f#6/1 g6/2 b6/4 a6/1 g6/1 f#6/2 d6/4', 'e6/4 g6/2 b6/2 . /2 c7/2 b6/2 g6/2', 'd6/1 e6/1 f#6/2 a6/4 g6/1 f#6/1 d6/2 b5/4', 'f#6/4 a6/2 b6/2 . /2 a6/2 f#6/2 e6/2',
    'g6/1 a6/1 b6/2 d7/4 c7/1 b6/1 g6/2 e6/4', 'g6/4 e6/2 g6/2 . /2 b6/2 c7/2 d7/2', 'e7/1 d7/1 c7/2 b6/4 a6/1 g6/1 e6/2 c6/4', 'f#6/4 e6/2 f#6/2 . /2 a6/2 b6/2 d#7/2'];
  S.bars('Z1', 12, LD, { i: K.LEAD, v: 108, acc: 122 });
  S.bars('Z1', 24, LD.map((t, k) => (k === 7 ? 'f#6/4 e6/2 f#6/2 . /2 b6/2 d#7/2 f#7/2' : t)), { i: K.LEAD, v: 112, acc: 124 });
  S.harm('Z1', 'Z2', 24, 32, [0, 2, 4, 6, 7, 9, 11], -2, { i: K.HARM, vs: 0.82, pan: 0 });
  S.echo('Z1', 'ZS2', 12, 20, 3, { vs: 0.72, i: K.ECHO, pan: 100 });
  S.echo('Z1', 'ZS2', 24, 32, 3, { vs: 0.78, i: K.ECHO, pan: 100 });
  // ---- Z2: glass arpeggios in cells of seven against the bar (left and right) ----
  const side = k => (k % 2 ? 100 : -100);
  let g2 = cellLine(S, 'Z2', 0, 12, 'x.xx.x.', ['R', '5', '9', '3+', '7', '5+'], { lo: 64, i: K.GLASS, v: 90, acc: 112, pan: side });
  g2 = cellLine(S, 'Z2', 12, 20, 'x..x..x', ['9', '5', 'R+', '3+'], { lo: 64, i: K.GLASS, v: 84, acc: 104, k0: g2, pan: side });
  cellLine(S, 'Z2', 32, 40, 'x.xx.x.', ['R', '5', '9', '3+', '7', '5+'], { lo: 64, i: K.GLASS, v: 90, acc: 112, k0: g2, pan: side });
  // ---- Z3: the stab, walking the colour ----
  const ST = ['..X-..x-.x-..x-.', '.x-..x-..X-..x-.', '..X-..x-..x-.x-x', '.x-..x-.x-..x-..'];
  let n3 = 0;
  for (let b = 4; b < 40; b++) {
    const s = sec(b); if (s === 3 && b < 23) continue;
    n3 = walk(S, 'Z3', b, b === 23 || b === 31 ? '..X-..x-..x-x-x-' : ST[(b + (s >= 4 ? 1 : 0)) % 4], { i: K.STAB, v: s === 2 ? 84 : 92, acc: 108, lo: 62, n: n3, pan: k => (k % 2 ? 60 : -60) });
  }
  // ---- Z4: the bass — long-short rolls of the breakbeat, octave leaps; held in the Break ----
  const BB = ['R/3! . /1 O/1 R/1 . /2 . /2 R/1 O/1 . /1 F/1 N/2', 'R/3! . /1 O/1 R/1 . /2 . /2 R/1 . /1 O/1 B/1 O/1 N/1'];
  S.line('Z4', 2, 'R/2! . /14', { i: K.BASS, v: 104, acc: 120, lo: 28 });
  S.line('Z4', 3, 'R/2! . /6 R/1 . /3 O/1 R/1 F/1 N/1', { i: K.BASS, v: 104, acc: 120, lo: 28 });
  for (let b = 4; b < 40; b++) {
    const s = sec(b);
    S.line('Z4', b, s === 3 ? (b === 23 ? 'R/1! . /3 R/1! . /3 R/1 R/1 O/1 O/1 R/1 O/1 N/1 N/1' : 'R/2! . /6 R/1! . /1 O/1 . /5') : b === 11 || b === 19 || b === 31 || b === 39 ? FILL : BB[b % 2], { i: K.BASS, v: 104, acc: 124, lo: 28 });
  }
  // ---- ZS1: 60 Hz chords (left); ZS2 glitter (right) outside the lead; ZS3 blips, a riser into the Rush ----
  const AR = ['x-.x-..x-.x-..x-', '..x-.x-..x-.x-x-'];
  for (let b = 4; b < 40; b++) {
    if (sec(b) === 3) { if (b === 23) voiced(S, 'ZS1', b, 'x.x.x.x.xxxxxxxx', { i: K.ARP, v: 94, acc: 104, lo: 72, pan: -100 }); continue; }
    voiced(S, 'ZS1', b, AR[b % 2], { i: K.ARP, v: sec(b) === 1 ? 86 : 92, acc: 104, lo: 72, pan: -100 });
  }
  cellLine(S, 'ZS2', 6, 12, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 83, i: K.GLIT, v: 86, acc: 102 });
  cellLine(S, 'ZS2', 32, 40, 'x..x.x.', ['9', '5', '3+', '7', 'R+'], { lo: 83, i: K.GLIT, v: 86, acc: 102 });
  pat(S, 'ZS3', 0, 20, { tones: (b, h) => tones(S.chordAt(b, h), 52, 3), ord: [0, 1, 0, 2], oct: [0, 12, 0, 12, 24], mask: '..x...x...x..x..', vel: [92, 80, 100], i: K.BLIP, l: [1] });
  for (let k = 0; k < 32; k++) S.add('ZS3', 22 * 16 + k, { s: 0, l: 1, ps: [60], v: 36 + Math.round(k * 2.8), slur: false, port: 0, gate: 1, pan: null }, { i: K.RISE });
  pat(S, 'ZS3', 24, 40, { tones: (b, h) => tones(S.chordAt(b, h), 52, 3), ord: [0, 1, 0, 2], oct: [0, 12, 0, 12, 24], mask: '..x...x...x..x..', vel: [92, 80, 100], i: K.BLIP, l: [1] });
  // ---- the broken beat on the ADPCM-A: one drum a channel, so they ring over each other ----
  const A = { K: [K.PCM, 0, 122], k: [K.PCM, 0, 92], P: [K.PCM, 1, 118], S: [K.PCM, 2, 116], s: [K.PCM, 2, 70], C: [K.PCM, 3, 108], h: [K.PCM, 5, 86], H: [K.PCM, 5, 114], o: [K.PCM, 6, 96], z: [K.PCM, 7, 84], r: [K.PCM, 4, 96], T: [K.PCM, 8, 108], t: [K.PCM, 9, 108], X: [K.PCM, 10, 112] };
  for (let b = 0; b < 40; b++) {
    const s = sec(b), f = b === 11 || b === 19 || b === 31 || b === 39, odd = b % 2;
    if (b < 2) { S.drums('ZA4', b, 'z.z.z.z.z.z.zz.z', A); continue; }
    if (s === 3) {
      if (b === 23) { S.drums('ZA1', b, 'K.......K.K.K.KK', A); S.drums('ZA2', b, '....S...S.S.SSSS', A); }
      else if (b === 22) { S.drums('ZA1', b, 'K.........K.....', A); S.drums('ZA5', b, '....r.......r...', A); S.drums('ZA4', b, 'z.z.z.z.z.z.z.z.', A); }
      else S.drums('ZA5', b, '....r.......r..r', A);
      continue;
    }
    S.drums('ZA1', b, b < 4 ? (b === 3 ? 'K.........K.K.KK' : 'K.........K.....') : f ? 'K.........K.....' : odd ? 'K.........K..k..' : 'K.k.......K.....', A);
    S.drums('ZA2', b, b < 4 ? (b === 3 ? '....S.......S.SS' : '....S.......S...') : f ? '....S..s.sS.SSSS' : odd ? '....S..s.s..S...' : '....S.......S..s', A);
    S.drums('ZA3', b, s === 5 ? 'h.H.h.H.h.H.h.H.' : f ? 'hhHhhhHh........' : odd ? 'h.Hhh.H.h.Hhh.Hh' : 'h.Hh.hH.h.Hh.hHh', A);
    S.drums('ZA4', b, b < 4 ? '..............o.' : s === 2 ? '..z...z...z...o.' : s === 4 ? '..o...o...o...o.' : '..z...z...z.z.z.', A);
    if (s >= 4) S.drums('ZA6', b, (b === 24 || b === 32 ? 'X' : '.') + '...C.......C...', A);
    else if (b === 4 || b === 12) S.drums('ZA6', b, 'X...............', A);
    if (f) S.drums('ZA5', b, '........t.t.T.T.', A); else if (s === 2) S.drums('ZA5', b, odd ? '.......r.....r..' : '...r.......r....', A);
  }
  const song = S.done(BARS, 4, [[0, 'Seed', 4], [4, 'Liquid', 0], [12, 'Bloom', 1], [20, 'Break', 6], [24, 'Rush', 5], [32, 'Petals', 3]], { ZS1: -100, ZS2: 100 });
  Object.assign(song.tracks.ZS1, { mix: 86 }); Object.assign(song.tracks.ZS3, { mix: 84 }); Object.assign(song.tracks.ZB, { mix: 92 });
  return { v: 1, av: 2, hw: 'aes', title: 'Petal Engine', author: 'BIT8YTE', copyright: '', chips: { YM2610: true }, insts: I, samples: [], pcm, songs: [song] };
}

CS.DEMOS = CS.DEMOS || {};
CS.DEMOS.pc88 = [{ id: 'amber', title: 'Amber Phosphor', genre: 'microhouse', key: 'Fm', chip: 'YM2203', make: amberPhosphor }];
CS.DEMOS.pc98 = [{ id: 'lilac', title: 'Lilac Window', genre: 'chiptronica', key: 'E♭', chip: 'YM2608', make: lilacWindow }];
CS.DEMOS.aes = [{ id: 'petal', title: 'Petal Engine', genre: 'liquid breaks', key: 'Em', chip: 'YM2610', make: petalEngine }];
})(typeof globalThis !== 'undefined' ? globalThis : this);
