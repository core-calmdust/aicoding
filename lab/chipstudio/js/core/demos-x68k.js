/* BIT8YTE — the demo of the X68K (CS.DEMOS.x68k): electronica in the line of Saitone and toriena (こあ 2026-12-16), like
   the other machines' demos: straight 16ths, harmony that moves slowly, short bright pings high up, envelopes that stutter
   inside a note, a bass jumping octaves, sections that change the set of voices. No metallic bells, no long held notes.
     X68K  QUARTZ GARDEN  glitch house, B♭ minor, ≈ 129 BPM: the OPM's eight channels (pings, a stab spread left, middle
                          and right, glass bouncing between the sides, a bass, chords spun at 60 Hz, the noise of channel 8
                          for the hats) and the PCM8 driver's eight ADPCM channels (the drums, chords sampled here and
                          chopped, a reversed cymbal); a sequenced line with its harmony and its echo.
   Written with the tools of js/core/demos.js (CS.demoSong, CS.demoCell), demos-fc.js (CS.demoPat) and demos-opn.js
   (CS.demoChordSample). */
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
// a chord grid (X accent, x hit, - held) voiced over channels, one tone each
const spread = (S, ids, b, grid, o) => {
  const g = grid.replace(/\s+/g, '');
  for (let k = 0; k < 16; k++) {
    if (g[k] !== 'X' && g[k] !== 'x') continue;
    let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
    const ps = colour(S, b, k >= 8, o.lo || 62);
    ids.forEach((id, j) => { if (id) note(S, id, b * 16 + k, ps[j], (g[k] === 'X' ? o.acc : o.v) * (j === 1 ? 0.92 : 1), o.i, l, o.fx); });
  }
};
// the grid on one channel, its hits walking through the colour (3rd, 7th, 9th, 7th …)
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
// an operator: attack, first decay, second decay, release, sustain level, total level, multiple, detune, key scale
const op = (ar, dr, sr, rr, sl, tl, ml, dt, ks) => ({ ar, dr, sr, rr, sl, tl, ml, dt: dt || 0, ks: ks || 0, dt2: 0, am: 0, ssg: 0 });
const fm = (alg, fb, ops, x) => Object.assign({ alg, fb, ams: 0, pms: 0, lfo: 0, ops }, x || {});
// channel 8's noise: OP4 alone sounding, the noise generator in its place (ne: its rate, 1-32)
const noise = (ne, dr, sr, rr) => fm(7, 0, [op(31, 0, 0, 15, 0, 127, 1), op(31, 0, 0, 15, 0, 127, 1), op(31, 0, 0, 15, 0, 127, 1), op(31, dr, sr, rr, 4, 4, 1)], { ne });
const FILL = 'R/1! R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 O/1 O/1 O/1 N/1 N/1 N/1 N/1';

/* =====================================================================================================================
   X68K 1. QUARTZ GARDEN — glitch house, B♭ minor, straight 16ths at ≈ 129 BPM (7 frames a 16th), stereo (the OPM's
   left, both, right; the PCM8 in the middle).
   X1 pings, then the sequence · X2 X3 X4 the stab spread right, middle, left, X2 the sequence's harmony in the Return ·
   X5 glass bouncing between the sides · X6 the bass · X7 60 Hz chords, then the sequence's echo · X8 the hats (noise) ·
   XP1 kick · XP2 snare and clap · XP3 shaker · XP4 rim and toms · XP5 crash and the reversed cymbal ·
   XP6 chords sampled here and chopped (one sample a chord) · XP7 a second chop a 16th late, an octave of grain.
   ===================================================================================================================== */
function quartzGarden() {
  const F = {
    // glass: two pairs at 1:2 and 1:1 (no bell), the brightness dying in a few frames
    glass: fm(4, 3, [op(31, 16, 9, 9, 8, 34, 2, 0, 2), op(31, 13, 7, 9, 6, 6, 1, 1, 2), op(31, 18, 10, 9, 9, 44, 1, 0, 2), op(31, 14, 8, 9, 6, 15, 2, -1, 2)]),
    // the ping: a short pluck an octave up, a touch of feedback
    ping: fm(4, 4, [op(31, 18, 10, 10, 9, 30, 1, 0, 2), op(31, 15, 9, 10, 8, 5, 2, 1, 2), op(31, 20, 12, 10, 10, 40, 2, 0, 2), op(31, 15, 9, 10, 8, 12, 4, -1, 2)]),
    // the stab: soft electric keys, the brightness falling within a 16th (the duty macro)
    stab: fm(4, 2, [op(31, 12, 4, 8, 5, 38, 1, 0, 1), op(31, 9, 4, 9, 3, 6, 1, 1, 1), op(31, 14, 6, 9, 7, 46, 2, 0, 1), op(31, 9, 4, 9, 3, 16, 1, -1, 1)]),
    // the bass: a deep round body, a growl that opens with the accent
    sub: fm(4, 5, [op(31, 12, 5, 10, 5, 30, 1, 0, 1), op(31, 5, 2, 10, 2, 4, 1, 0, 1), op(31, 10, 4, 10, 4, 50, 2, 0, 1), op(31, 5, 2, 10, 2, 14, 1, 1, 1)]),
    // the lead: bright and singing, a third of feedback, the OPM's LFO under the late vibrato
    lead: fm(4, 5, [op(31, 5, 1, 8, 2, 29, 1, 0, 1), op(31, 3, 0, 8, 1, 6, 1, 1, 1), op(31, 6, 1, 8, 2, 37, 2, 0, 1), op(31, 3, 0, 8, 1, 12, 1, -1, 1)], { pms: 1, lfo: 5 }),
    // the 60 Hz chord: a soft sustaining square-ish tone (1:1 with feedback), the stutter in the volume macro
    pad: fm(4, 6, [op(31, 8, 2, 9, 3, 34, 1, 0, 1), op(31, 4, 1, 9, 2, 8, 1, 1, 1), op(31, 8, 2, 9, 3, 44, 1, -1, 1), op(31, 4, 1, 9, 2, 14, 1, 0, 1)]),
  };
  const { I, K } = eset([
    // the sequence (the Bloom and the Return): the lead's voice cut short, its brightness falling within a 16th; the accent brighter and an octave flick
    ['SEQ', { kind: 'fm4', name: 'Sequence', layers: [Ly({ fm: F.lead, vol: M([15, 14, 12, 10, 8, 6, 4, 2, 0]), duty: M([5, 3, 2, 1, 0], -1, -1) }),
      Ly({ from: 116, name: 'Accent', fm: F.lead, vol: M([15, 15, 13, 11, 9, 7, 5, 3, 1, 0]), duty: M([8, 6, 4, 2, 1, 0], -1, -1), arp: M([12, 0]) })] }],
    ['HARM', { kind: 'fm4', name: 'Harmony', layers: [Ly({ fm: F.lead, vol: M([13, 12, 10, 8, 6, 4, 2, 0]), duty: M([3, 2, 1, 0], -1, -1) })] }],
    ['ECHO', { kind: 'fm4', name: 'Echo', layers: [Ly({ fm: F.lead, vol: M([12, 11, 9, 7, 5, 3, 1, 0]), duty: M([2, 1, 0], -1, -1) })] }],
    ['PING', { kind: 'fm4', name: 'Quartz ping', layers: [Ly({ fm: F.ping, vol: M([15, 9, 13, 7, 10, 5, 6, 2, 3, 0]) }), Ly({ from: 116, name: 'Flick', fm: F.ping, vol: M([15, 9, 13, 7, 10, 5, 6, 2, 3, 0]), arp: M([12, 12, 0]) })] }],
    ['GLASS', { kind: 'fm4', name: 'Glass', layers: [Ly({ fm: F.glass, vol: M([15]) }), Ly({ from: 116, name: 'Flick', fm: F.glass, vol: M([15]), arp: M([12, 12, 0]) })] }],
    ['STAB', { kind: 'fm4', name: 'Stutter stab', layers: [Ly({ fm: F.stab, vol: M([15, 9, 14, 8, 12, 7, 10, 6, 7, 4, 5, 2, 3, 1, 0]), duty: M([5, 3, 2, 1, 0], -1, -1) })] }],
    ['BASS', { kind: 'fm4', name: 'Growl bass', layers: [Ly({ fm: F.sub, vol: M([15, 15, 15, 14, 14, 13, 13, 12], -1, -1), duty: M([2, 1, 0], -1, -1) }), Ly({ from: 116, name: 'Growl', fm: F.sub, vol: M([15, 15, 15, 14, 14, 13, 13, 12], -1, -1), duty: M([9, 7, 5, 4, 3, 2, 1, 0], -1, -1) })] }],
    ['ARP', { kind: 'fm4', name: '60 Hz chord', layers: [Ly({ fm: F.pad, vol: M([14, 11, 13, 10, 12, 9, 10, 8, 7, 8, 6, 4, 5, 2, 0]), cspd: 1, cdir: 2 })] }],
    ['HAT', { kind: 'fm4', name: 'Noise hat', layers: [Ly({ fm: noise(29, 20, 14, 13), vol: M([15]) }), Ly({ from: 112, name: 'Open', fm: noise(27, 10, 6, 9), vol: M([15]) })] }],
    ['PCM', { name: 'PCM8', layers: [Ly({ vol: M([0]) })] }],
  ]);
  const S = Song({ name: 'quartz', title: 'Quartz Garden', t16: 7 });
  const P = 'Bbm9 | Gbmaj7 | Dbmaj7 | Ab6 | Bbm9 | Gbmaj7 | Ebm9 | Fsus4 F7';
  S.chords(`Bbm9 | Bbm9 | Gbmaj7 | Fsus4 F7 | ${P} | ${P} | Gbmaj7 | Gbmaj7 | Ebm9 | Fsus4 F7 | ${P} | Bbm9 | Gbmaj7 | Dbmaj7 | Ab6 | Ebm9 | Gbmaj7 | Fsus4 | F7`);
  const BARS = 40, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  const fillBar = b => b === 11 || b === 19 || b === 31 || b === 39;
  // ---- the PCM8's samples: the kit, a reversed cymbal, one chord a sample (at the driver's top rate) ----
  const SR = 15600, kit = CS.pcmKit(), crash = CS.pcmFloat(kit[10]), rev = Float32Array.from(crash).reverse(), csr = kit[10].sr;
  const swell = Math.min(15, Math.round(rev.length / csr / (7 / 60)));
  const syms = [...new Set(S.ch.flat())], cIx = {};
  const pcm = kit.concat([{ name: 'Reverse cymbal', d: CS.pcmEncode(rev), sr: csr, loop: -1, g: 0.7 }])
    .concat(syms.map((sym, k) => { cIx[sym] = kit.length + 1 + k; return { name: 'Chord ' + sym, d: CS.pcmEncode(CS.demoChordSample(sym, SR)), sr: SR, loop: -1 }; }));
  pcm[7].g = 0.8; pcm[4].g = 0.9;
  // ---- XP6 / XP7: the chopped chords; a second chop a 16th later (the stereo of a mono driver: a short delay) ----
  const chop = (id, b, grid, v, fx) => { const g = grid.replace(/\s+/g, ''); for (let k = 0; k < 16; k++) if (g[k] === 'x' || g[k] === 'X') S.add(id, b * 16 + k, { s: 0, l: 1, ps: [cIx[S.chordAt(b, k >= 8)]], v: g[k] === 'X' ? v + 14 : v, slur: false, port: 0, gate: 1, pan: null, fx }, { i: K.PCM }); };
  const CHP = ['X..x..x...x..x..', 'X..x..x.x..x.x..', '..x..x..X..x..x.', 'X..x..x...x.xxxx'];
  for (let b = 0; b < BARS; b++) {
    const s = sec(b);
    if (s === 3) { chop('XP6', b, b === 23 ? 'X.x.x.x.xxxxxxxx' : b === 22 ? 'X..x..x.X..x..x.' : 'X.........x.....', 96, b === 20 || b === 21 ? { rtg: 3 } : null); continue; }
    if (s === 2 || s === 4) { if (b % 4 === 3) chop('XP6', b, '........X..x.x..', 86); continue; }   // under the lead: a few
    chop('XP6', b, b < 2 ? 'X.......x.......' : CHP[b % 4], s === 0 ? 90 : 100);
    if (s === 1 || s === 5) chop('XP7', b, '.x.......x....x.', 72);
  }
  // ---- X1: pings in cycles of 11 slots; the sequence in the Bloom and the Return ----
  pat(S, 'X1', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 75, 6), ord: [0, 2, 4, 1, 3], oct: [0, 12, 0, 0, 12, 0], mask: 'x.xX.x..x.x', vel: [92, 84, 104], i: K.PING, l: [1, 2, 1] });
  pat(S, 'X1', 20, 24, { tones: (b, h) => tones(S.chordAt(b, h), 80, 4), ord: [0, 2, 1, 3], mask: 'x.....x...x.....', vel: [96, 88, 108], i: K.PING, l: [2] });
  pat(S, 'X1', 32, 40, { tones: (b, h) => tones(S.chordAt(b, h), 75, 6), ord: [0, 2, 4, 1, 3], oct: [0, 12, 0, 0, 12, 0], mask: 'x.xX.x..x.x', vel: [92, 84, 104], i: K.PING, l: [1, 2, 1] });
  /* the sequence in the Bloom and the Return (こあ 2026-12-16「Bloom と Return のメロをシーケンスパターンに」): a 16-step
     rhythm, the chord's tones taken in a cycle of seven and the octaves in a cycle of five, so the line turns over
     against the bar and never repeats the same bar twice; the Return's steps busier and an octave of accents higher */
  const seqT = lo => (b, h) => tones(S.chordAt(b, h), lo, 5);
  pat(S, 'X1', 12, 20, { tones: seqT(70), ord: [0, 2, 4, 1, 3, 4, 2], oct: [0, 0, 12, 0, 12], mask: 'X.xx.x.xX.x.xx.x', vel: [104, 92, 98, 88], i: K.SEQ, l: [1, 1, 2] });
  pat(S, 'X1', 24, 32, { tones: seqT(70), ord: [0, 3, 1, 4, 2, 4, 3], oct: [0, 12, 0, 12, 24], mask: 'X.xxX.xxX.xx.xXx', vel: [106, 94, 100, 90], i: K.SEQ, l: [1, 1, 2, 1] });
  // the harmony a third below in B♭ minor (the scale's pitch classes from C upwards: C D♭ E♭ F G♭ A♭ B♭)
  S.harm('X1', 'X2', 24, 32, [0, 1, 3, 5, 6, 8, 10], -2, { i: K.HARM, vs: 0.8, pan: 0 });
  S.echo('X1', 'X7', 12, 20, 3, { vs: 0.72, i: K.ECHO, pan: 100 });
  S.echo('X1', 'X7', 24, 32, 3, { vs: 0.76, i: K.ECHO, pan: 100 });
  // ---- X2 X3 X4: the stab spread right, middle, left in the Grid and the Garden; one walking stab under the lead ----
  const ST = ['..X-..x-.x-..x-.', '.x-..x-..X-..x-.', '..X-..x-..x-.x-x', '.x-..x-.x-..x-..'];
  for (let b = 4; b < BARS; b++) {
    const s = sec(b);
    if (s === 1 || s === 5) spread(S, ['X2', 'X3', 'X4'], b, fillBar(b) ? '..X-..x-..x-x-x-' : ST[b % 4], { i: K.STAB, v: 90, acc: 106, lo: 62 });
  }
  let n3 = 0;
  for (let b = 12; b < 32; b++) {
    const s = sec(b); if (s === 3 && b < 23) continue;
    n3 = walk(S, 'X3', b, b === 23 || b === 31 ? '..X-..x-..x-x-x-' : ST[(b + 1) % 4], { i: K.STAB, v: 82, acc: 100, lo: 62, n: n3, pan: k => (k % 2 ? 100 : -100) });
  }
  // ---- X5: glass in cells of seven against the bar, bouncing left and right ----
  const side = k => (k % 2 ? 100 : -100);
  let g5 = cellLine(S, 'X5', 0, 12, 'x.xx.x.', ['R', '5', '9', '3+', '7', '5+'], { lo: 68, i: K.GLASS, v: 88, acc: 110, pan: side });
  g5 = cellLine(S, 'X5', 12, 20, 'x..x..x', ['9', '5', 'R+', '3+'], { lo: 68, i: K.GLASS, v: 80, acc: 100, k0: g5, pan: side });
  g5 = cellLine(S, 'X5', 20, 24, 'x.x..x.', ['9', 'R+', '5+', '3+'], { lo: 72, i: K.GLASS, v: 84, acc: 104, k0: g5, pan: side });
  cellLine(S, 'X5', 32, 40, 'x.xx.x.', ['R', '5', '9', '3+', '7', '5+'], { lo: 68, i: K.GLASS, v: 88, acc: 110, k0: g5, pan: side });
  // ---- X6: the bass — octave bounces with pickups, held in the Drift ----
  const BA = ['R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 R/1 F/1 . /1 O/1 N/1', 'R/1! . /1 O/1 R/1 . /1 R/1 O/1 . /1 R/1! . /1 O/1 B/1 O/1 . /1 F/1 N/1'];
  S.line('X6', 2, 'R/2! . /14', { i: K.BASS, v: 104, acc: 120, lo: 29 });
  S.line('X6', 3, 'R/2! . /6 R/1 . /3 O/1 R/1 F/1 N/1', { i: K.BASS, v: 104, acc: 120, lo: 29 });
  for (let b = 4; b < BARS; b++) {
    const s = sec(b);
    S.line('X6', b, s === 3 ? (b === 23 ? 'R/1! . /3 R/1! . /3 R/1 R/1 O/1 O/1 R/1 O/1 N/1 N/1' : 'R/2! . /6 R/1! . /1 O/1 . /5') : fillBar(b) ? FILL : BA[b % 2], { i: K.BASS, v: 104, acc: 124, lo: 29 });
  }
  // ---- X7: 60 Hz chords (left) in the Grid, the Drift and the Garden ----
  const AR = ['x-.x-..x-.x-..x-', '..x-.x-..x-.x-x-'];
  for (let b = 4; b < BARS; b++) {
    const s = sec(b); if (s === 2 || s === 4) continue;
    if (s === 3) { voiced(S, 'X7', b, b === 23 ? 'x.x.x.x.xxxxxxxx' : AR[b % 2], { i: K.ARP, v: 90, acc: 102, lo: 72, pan: -100 }); continue; }
    voiced(S, 'X7', b, AR[b % 2], { i: K.ARP, v: s === 1 ? 86 : 92, acc: 104, lo: 72, pan: -100 });
  }
  // ---- X8: the OPM's noise for the hats (a closed hat, an open one on the off-beats) ----
  const HT = { h: [K.HAT, 60, 84], H: [K.HAT, 60, 106], o: [K.HAT, 60, 118] };
  for (let b = 0; b < BARS; b++) {
    const s = sec(b);
    if (b < 2) continue;
    S.drums('X8', b, s === 3 ? (b === 23 ? 'hhHhhhHhhhHhHhHH' : '..h...h...h...h.') : fillBar(b) ? 'h.Hhh.Hhh.HhHHHH' : s === 2 ? 'h.o.h.o.h.o.h.oh' : b % 2 ? 'hhHhhhohhhHhhhoh' : 'hhHhhhohhhHhhhHh', HT);
  }
  // ---- the drums on the PCM8: one sound a channel, so they ring over each other ----
  const A = { K: [K.PCM, 0, 122], k: [K.PCM, 0, 92], P: [K.PCM, 1, 116], S: [K.PCM, 2, 114], s: [K.PCM, 2, 70], C: [K.PCM, 3, 110], z: [K.PCM, 7, 84], Z: [K.PCM, 7, 104], r: [K.PCM, 4, 96], T: [K.PCM, 8, 108], t: [K.PCM, 9, 108], X: [K.PCM, 10, 112] };
  for (let b = 0; b < BARS; b++) {
    const s = sec(b), f = fillBar(b);
    S.drums('XP3', b, b < 2 ? 'z.z.z.z.z.zZz.z.' : s === 3 ? 'z...z...z...z...' : 'z.Zz.zZ.z.Zz.zZz', A);
    if (b < 2) continue;
    if (s === 3) {
      if (b === 23) { S.drums('XP1', b, 'K.......K.K.K.KK', A); S.drums('XP2', b, '....S...S.S.SSSS', A); }
      else if (b === 22) { S.drums('XP1', b, 'K...........K...', A); S.drums('XP4', b, '....r.......r...', A); }
      else S.drums('XP4', b, '....r.......r..r', A);
      continue;
    }
    S.drums('XP1', b, b < 4 ? (b === 3 ? 'K...K...K...K.KK' : 'K...K...K...K...') : f ? 'K...K...K...K...' : b % 4 === 3 ? 'K...K...K...K.k.' : 'K...K...K...K...', A);
    if (b >= 4) S.drums('XP2', b, f ? '....S...S.s.CSSS' : s === 2 ? '....C.......C...' : b % 2 ? '....S.......S..s' : '....S.......S...', A);
    if (s === 2 || s === 4) S.drums('XP4', b, b % 2 ? '.......r.....r..' : '...r.......r....', A);
    if (f) S.drums('XP4', b, '........t.t.T.T.', A);
    if (b === 4 || b === 12 || b === 24 || b === 32) S.drums('XP5', b, 'X...............', A);
  }
  for (const b of [3, 11, 23, 31]) S.add('XP5', b * 16 + 16 - swell, { s: 0, l: swell, ps: [11], v: 110, slur: false, port: 0, gate: 1, pan: null }, { i: K.PCM });
  const song = S.done(BARS, 4, [[0, 'Seed', 4], [4, 'Grid', 0], [12, 'Bloom', 1], [20, 'Drift', 6], [24, 'Return', 5], [32, 'Garden', 3]], { X2: 100, X4: -100, X7: -100 });
  Object.assign(song.tracks.X7, { mix: 88 }); Object.assign(song.tracks.X8, { mix: 86 }); Object.assign(song.tracks.XP6, { mix: 92 }); Object.assign(song.tracks.XP7, { mix: 80 });
  return { v: 1, av: 2, hw: 'x68k', title: 'Quartz Garden', author: 'BIT8YTE', copyright: '', chips: { PCM8: true }, insts: I, samples: [], pcm, songs: [song] };
}

CS.DEMOS = CS.DEMOS || {};
CS.DEMOS.x68k = [{ id: 'quartz', title: 'Quartz Garden', genre: 'glitch house', key: 'B♭m', chip: 'YM2151', make: quartzGarden }];
})(typeof globalThis !== 'undefined' ? globalThis : this);
