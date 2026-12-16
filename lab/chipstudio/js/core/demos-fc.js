/* BIT8YTE — the Famicom's expansion-chip demos: one song for each of VRC6, N163 and FDS (after IRON ZEPPELIN in
   CS.DEMOS.fc). Electronica rather than game music (こあ 2026-12-16: the line of Saitone, toriena, Aoki Takamasa): the
   songs are built from patterns more than from melodies. A pattern here is several cycles of different lengths turning
   at once over the bar's chord — which chord tone, which rhythm slot, which velocity, which duty or wave — so the line
   keeps changing while every note stays in the harmony (pat()).
     VRC6  Relay Grid   glitch / minimal: the VRC6 pulses' eight duties stepped note by note, a funk saw bass, ticks
                        of the triangle, a DPCM kick drawn for the song; a sudden shift a minor third up.
     N163  Tile Garden  IDM: two wavetable channels (two, not four: each twice as loud) whose waves change while a note
                        sounds (hard tiles, a filter that closes, vowels), the gate on the pulses, breakbeats on DPCM.
     FDS   Soft Orbit   microhouse: FM plucks on the FDS's modulator whose ratio and depth follow the velocity (the
                        timbre walks on its own cycle), a dub chord, a three-layer kick (DPCM, pulse, triangle) and offbeat bass;
                        a VRC6 talker (chibi-tech-like syllables from duty, volume and pitch macros) from the Clap on.
   Written with the GB / PCE demos' tools (CS.demoSong, js/core/demos.js). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const Song = CS.demoSong, chordOf = CS.demoChord;
function eset(list) { const I = [], K = {}; for (const [key, o] of list) { K[key] = I.length; I.push(Object.assign({ color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); } return { I, K }; }
function fcProject(title, chips, insts, song, samples) {
  return { v: 1, av: 2, hw: 'fc', title, author: 'BIT8YTE', copyright: '', chips, insts, samples: samples || [], songs: [song] };
}
// the chord's tones from `lo` up: n of them
function tones(sym, lo, n) {
  const c = chordOf(sym), pcs = c.iv.map(x => (c.pc + x) % 12), out = [];
  for (let p = lo; out.length < n && p < lo + 48; p++) if (pcs.includes(p % 12)) out.push(p);
  return out;
}
/* a pattern over bars a..b: each slot of `step` 16ths reads the rhythm cycle (o.mask: x a note, X an accent, . a rest);
   each note reads its own cycles — o.ord (which of the chord's tones), o.vel, o.duty (fx.duty: a pulse's width, a wave),
   o.oct (octave shifts), o.l (lengths). Cycles of different lengths drift against each other: the line repeats only
   after their product. Returns the counters, so a later call goes on where this one stopped. */
function pat(S, id, a, b, o) {
  const st = o.step || 1, mask = o.mask.replace(/\s+/g, ''), half = S.s.bar / 2, cyc = (A, n, d) => (A ? A[n % A.length] : d);
  let k = o.k || 0, n = o.n || 0;
  for (let bar = a; bar < b; bar++) for (let j = 0; j < S.s.bar; j += st) {
    const m = mask[k % mask.length]; k++;
    if (m === '.' || (o.skip && o.skip(bar, j))) continue;
    const T = o.tones(bar, j >= half), p = T[cyc(o.ord, n, n) % T.length] + cyc(o.oct, n, 0);
    const v = cyc(o.vel, n, 96) * (m === 'X' ? (o.accK || 1.22) : 1) * (o.fade ? o.fade(bar, j) : 1);
    const fx = Object.assign({}, o.fx || {}); if (o.duty) fx.duty = cyc(o.duty, n);
    S.add(id, bar * S.s.bar + j, { s: 0, l: cyc(o.l, n, st), ps: [p], v, slur: false, port: 0, gate: 1, pan: null, fx }, { i: Array.isArray(o.i) ? cyc(o.i, n) : o.i });
    n++;
  }
  return { k, n };
}
CS.demoPat = pat; CS.demoTones = tones;
// cut a channel's events in a span (16ths from the song's start): a gap, a drop
const cut = (S, id, A, B, keep) => { if (S.raw[id]) S.raw[id] = S.raw[id].filter(e => e.s < A || e.s >= B || (keep && keep(e))); };
// a velocity fade over the events of a span
const shape = (S, id, A, B, f) => { for (const e of S.raw[id] || []) if (e.s >= A && e.s < B) e.v = Math.max(1, Math.min(127, Math.round(e.v * f((e.s - A) / (B - A))))); };

/* ---------------- DPCM drums drawn for these songs (1-bit delta at rate 15, 33.1 kHz) ---------------- */
function dpcm(sec, f, gain) {
  const R = 1789773 / 54, N = Math.round(sec * R), bytes = []; let c = 64, acc = 0, nb = 0;
  for (let i = 0; i < N; i++) {
    const tgt = 64 + (gain || 58) * Math.max(-1, Math.min(1, f(i / R))), up = tgt > c;
    if (up) { if (c <= 125) c += 2; } else if (c >= 2) c -= 2;
    acc |= (up ? 1 : 0) << nb; if (++nb === 8) { bytes.push(acc); acc = 0; nb = 0; }
  }
  if (nb) bytes.push(acc);
  return bytes;
}
// a tiny noise of our own (the samples are the same on every load)
const rnd = (seed => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff * 2 - 1; });
function kickSample(o) {
  o = o || {}; let ph = 0, last = 0; const f0 = o.f0 || 52, f1 = o.f1 || 150, tp = o.tp || 0.028, dk = o.dk || 0.13, R = 1789773 / 54;
  return dpcm(o.len || 0.24, t => {
    ph += (f0 + f1 * Math.exp(-t / tp)) / R; const env = Math.min(1, t / 0.0015) * Math.exp(-t / dk);
    const x = Math.sin(2 * Math.PI * ph) * env + (t < 0.004 ? 0.35 * (1 - t / 0.004) : 0); last = x; return x;
  }, o.gain || 60);
}
function snareSample(o) {
  o = o || {}; const n = rnd(o.seed || 7), R = 1789773 / 54; let ph = 0, lp = 0;
  return dpcm(o.len || 0.2, t => {
    ph += (o.tone || 196) * (1 + 0.6 * Math.exp(-t / 0.01)) / R; lp += 0.55 * (n() - lp);
    return 0.55 * Math.sin(2 * Math.PI * ph) * Math.exp(-t / 0.045) + 0.9 * lp * Math.exp(-t / (o.dk || 0.07));
  }, o.gain || 56);
}
function clickSample() {
  const n = rnd(31), R = 1789773 / 54; let ph = 0;
  return dpcm(0.05, t => { ph += 1250 / R; return Math.sin(2 * Math.PI * ph) * Math.exp(-t / 0.006) + 0.3 * n() * Math.exp(-t / 0.003); }, 60);
}
CS.demoKick = kickSample; CS.demoSnare = snareSample;
const DRUM_INST = () => ['DK', { name: 'DPCM kit', layers: [Ly({ vol: M([0]) })] }];

/* =====================================================================================================================
   1. RELAY GRID — VRC6. Glitch / minimal funk, E minor (aeolian), swung 16ths ≈ 120 BPM.
   The first VRC6 pulse runs the relay: a five-tone order over a seven-slot rhythm, its duty stepping through eight
   widths on a six-step cycle, so the same notes come back thin, hollow, nasal; the second pulse answers three 16ths
   later an octave up (a delay that is played, not a reverb). The saw is a dry funk bass with slides; the triangle ticks
   (a high note with its pitch thrown down in two frames: a woodblock), the noise is clicks and claps; the kick is a
   DPCM sample drawn for the song. The shift: half a bar of silence with only the saw sliding up, then everything a
   minor third higher (G minor) and twice as busy — four on the floor, a 16th saw line, a staccato hook on the second
   pulse shadowed by the 2A03 — until a stutter brings it home to E minor with the hook.
   ===================================================================================================================== */
function relayGrid() {
  const { I, K } = eset([
    DRUM_INST(),
    ['RELAY', { kind: 'vpulse', name: 'Relay', layers: [
      Ly({ name: 'Tick', vol: M([15, 13, 11, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) }),
      Ly({ from: 118, name: 'Ring', vol: M([15, 13, 11, 10, 9, 8, 7, 6, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) }),
    ] }],
    ['ECHO', { kind: 'vpulse', name: 'Echo', layers: [Ly({ vol: M([12, 11, 9, 8, 7, 6, 5, 4, 3, 3, 2, 2, 1, 1, 0]), duty: M([0, 1, 2, 1]) })] }],
    ['HOOK', { kind: 'vpulse', name: 'Hook', layers: [
      Ly({ name: 'Pluck', vol: M([14, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([3, 2, 1, 1, 2, 3]) }),
      Ly({ from: 124, name: 'Bite', vol: M([15, 15, 14, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([7, 5, 3, 1, 1, 2, 3]), arp: M([12, 0]) }),
    ] }],
    ['FUNK', { kind: 'saw', name: 'Funk saw', layers: [
      Ly({ name: 'Ghost', vol: M([9, 8, 7, 6, 5, 5, 4, 4, 3]), arp: M([0]) }),
      Ly({ from: 80, name: 'Pluck', vol: M([15, 14, 12, 11, 10, 10, 9, 9, 8, 8, 8, 7]) }),
      Ly({ from: 112, name: 'Pop', vol: M([15, 15, 14, 13, 12, 11, 10, 10, 9, 9, 9, 8]), arp: M([12, 0]) }),
    ] }],
    ['STAB', { kind: 'pulse', name: 'Stab', layers: [Ly({ vol: M([12, 10, 7, 5, 3, 2, 1, 0]), duty: M([2, 1]), cspd: 1 })] }],
    ['BLIP', { kind: 'pulse', name: 'Blip', layers: [Ly({ vol: M([10, 8, 5, 3, 1, 0]), duty: M([0]), pit: M([0, 24, 24, 24]) })] }],
    ['BLIP2', { kind: 'pulse', name: 'Shadow', layers: [Ly({ vol: M([9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([1, 0]) })] }],
    ['TICK', { kind: 'tri', name: 'Tick', layers: [Ly({ vol: M([15, 15, 0]), pit: M([0, -160]) })] }],
    ['SUB', { kind: 'tri', name: 'Sub drop', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 0]), pit: M([24, -2, -2, -2, -2, -2, -2, -2, -2, -2, -2, -2, -2], -1) })] }],
    ['HAT', { kind: 'noise', name: 'Hat', layers: [Ly({ vol: M([8, 4, 2, 0]) })] }],
    ['MHAT', { kind: 'noise', name: 'Metal click', layers: [Ly({ vol: M([10, 6, 3, 1, 0]), duty: M([1]) })] }],
    ['OHAT', { kind: 'noise', name: 'Open hat', layers: [Ly({ vol: M([8, 8, 7, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] }],
    ['CLAP', { kind: 'noise', name: 'Clap', layers: [Ly({ vol: M([13, 4, 12, 4, 12, 10, 8, 6, 5, 4, 3, 2, 1, 0]) })] }],
    ['CRUSH', { kind: 'noise', name: 'Crush', layers: [Ly({ vol: M([12, 11, 9, 7, 5, 3, 1, 0]), arp: M([0, 3, 6, 9]), duty: M([1, 0, 1]) })] }],
  ]);
  const samples = [{ name: 'Kick', data: kickSample({ f0: 50, f1: 160, dk: 0.12, gain: 46 }), rate: 15 }, { name: 'Click', data: clickSample(), rate: 15 }];
  const S = Song({ name: 'relay', title: 'Relay Grid', groove: [8, 7] });
  const A = 'Em9 | Em9 | Cmaj7 | Cmaj7 | Am9 | Am9 | Bm7 | Bm7';
  // the shift (bars 20-28): half a bar of silence, then the whole grid a minor third up, in G minor, twice as busy
  S.chords(`Em9 | Em9 | Em9 | Em9 | ${A} | Cmaj7 | Cmaj7 | D6 | D6 | Em9 | Em9 | Am9 | Bm7 |
    Gm9 | Gm9 | Ebmaj7 | Ebmaj7 | Cm9 | Cm9 | D7 | D7 | ${A} | Em9 | Em9 | Em9 | Em9`);
  const BARS = 40;
  // the relay: five chord tones (from E4 up), a seven-slot rhythm, the duty on a six-step cycle, an accent every 11th
  const relay = { tones: (b, h) => tones(S.chordAt(b, h), 64, 5), ord: [0, 2, 4, 1, 3], mask: 'x.xx.x.', duty: [1, 3, 5, 7, 4, 2], vel: [108, 98, 112, 96, 104, 114, 100, 110, 96, 112, 122], i: K.RELAY };
  let r = pat(S, 'V1', 0, 20, relay);
  // the shift: the relay fills its slots (a rhythm of five with one rest), its duty sweeping all eight widths
  r = pat(S, 'V1', 20, 28, Object.assign({}, relay, r, { mask: 'xxx.x', duty: [0, 2, 4, 6, 7, 5, 3, 1], vel: [116, 100, 108, 98, 122, 104, 112] }));
  r = pat(S, 'V1', 28, 36, Object.assign({}, relay, r, { ord: [0, 3, 1, 4, 2, 4], vel: [110, 98, 116, 96, 106, 124, 100] }));
  pat(S, 'V1', 36, BARS, Object.assign({}, relay, r, { fade: b => [0.9, 0.8, 0.68, 0.55][b - 36] }));
  // the answer: three 16ths later, an octave up, softer, thinner
  S.echo('V1', 'V2', 4, 20, 3, { vs: 0.78, tr: 12, i: K.ECHO });
  // the hook (the shift and the return): a staccato call on the second VRC6 pulse, the 2A03's first two 16ths behind it
  const hookG = ['g5/1 . /1 bb5/1 . /1 d6/2 . /1 c6/1 . /2 bb5/1 . /1 g5/2 . /2', 'f5/1 . /1 g5/1 . /1 bb5/2 . /1 d6/1 . /2 f6/1 d6/1 bb5/2 . /2',
    'g5/1 . /1 bb5/1 . /1 eb6/2 . /1 d6/1 . /2 bb5/1 . /1 g5/2 . /2', 'bb5/1 . /1 d6/1 . /1 g6/2 . /1 f6/1 . /2 d6/1 bb5/1 g5/2 . /2',
    'c6/1 . /1 eb6/1 . /1 g6/2 . /1 f6/1 . /2 eb6/1 . /1 c6/2 . /2', 'bb5/1 . /1 c6/1 . /1 eb6/2 . /1 g6/1 . /2 bb6/1 g6/1 eb6/2 . /2',
    'f#5/1 . /1 a5/1 . /1 c6/2 . /1 d6/1 . /2 c6/1 . /1 a5/2 . /2', 'a5/1 c6/1 d6/1 f#6/1 a6/2 . /1 f#6/1 d6/1 c6/1 a5/1 f#5/1 d5/4'];
  const hookE = hookG.slice(0, 6).map(x => x.replace(/([a-g](?:#|b)?)(\d)/g, (m, n, o) => CS.noteName(CS.demoPhrase(m).ev[0].ps[0] - 3).toLowerCase().replace('-', '')))
    .concat(['f#5/1 . /1 a5/1 . /1 b5/2 . /1 d6/1 . /2 a5/1 . /1 f#5/2 . /2', 'a5/1 b5/1 d6/1 f#6/1 a6/2 . /1 f#6/1 d6/1 b5/1 a5/1 f#5/1 b4/4']);
  S.bars('V2', 20, hookG, { i: K.HOOK, v: 118, acc: 127 });
  S.bars('V2', 28, hookE, { i: K.HOOK, v: 114, acc: 127 });
  S.echo('V2', 'P1', 20, 36, 2, { vs: 0.8, tr: -12, i: K.BLIP2 });
  // the saw: dry funk; ! a pop (an octave flick), ? a ghost; in the shift, a 16th line that never rests (with slides)
  const fA = 'R/2! . /1 R/1? . /2 O/1? R/1 . /2 R/1! . /1 F/1? . /1 N/2', fB = 'R/3! R/1? . /2 R/1 O/1? . /2 B/2 . /1 O/1? R/2';
  const fC = 'R/2! . /1 R/1? O/1! . /1 R/1? R/1 . /2 R/1! R/1? . /1 F/1! ^N/2';
  const fS = 'R/1! O/1? R/1 R/1? F/1! R/1? O/1 R/1? R/1! B/1? R/1 O/1! R/1? F/1 ^O/1? N/1', fS2 = 'R/1! R/1? O/1! R/1? R/1 F/1? O/1! R/1? B/1! R/1? O/1 R/1? F/1! O/1? ^R/1 N/1';
  for (let b = 4; b < 20; b++) S.line('SAW', b, b % 4 === 3 ? fC : b % 2 ? fB : fA, { i: K.FUNK, v: 100, acc: 118, soft: 70, lo: 31 });
  for (let b = 20; b < 28; b++) S.line('SAW', b, b % 2 ? fS2 : fS, { i: K.FUNK, v: 104, acc: 124, soft: 74, lo: 31 });
  for (let b = 28; b < 36; b++) S.line('SAW', b, b % 4 === 3 ? fC : b % 2 ? fB : fA, { i: K.FUNK, v: 104, acc: 122, soft: 72, lo: 31 });
  S.line('SAW', 36, 'R/2! . /14', { i: K.FUNK, v: 110, lo: 31 });
  // stabs on the second pulse: the chord, short, on the offbeats (in the shift on every offbeat 8th)
  for (let b = 12; b < 20; b++) S.comp('P2', b, b % 2 ? '......x.....x...' : '...x......x.....', { i: K.STAB, v: 106, acc: 120, lo: 60 });
  for (let b = 20; b < 28; b++) S.comp('P2', b, '..x...x...x...x.', { i: K.STAB, v: 104, acc: 120, lo: 60 });
  for (let b = 28; b < 36; b++) S.comp('P2', b, b % 2 ? '......x..x..x...' : '...x......x.....', { i: K.STAB, v: 110, acc: 124, lo: 60 });
  // blips: single high notes that chirp up an octave, on a five-slot cycle (section B)
  pat(S, 'P1', 12, 19, { tones: (b, h) => tones(S.chordAt(b, h), 84, 4), ord: [3, 1, 2, 0], mask: 'x....x..x..', vel: [118, 100, 110], i: K.BLIP, l: [1] });
  // the triangle: ticks on a seven-slot cycle (high woodblocks), a sub drop at the turns
  pat(S, 'TRI', 4, 20, { tones: () => [84, 91, 88], ord: [0, 1, 2, 1, 0, 2], mask: '..x.x..', i: K.TICK, l: [1], skip: (b, j) => b % 4 === 3 && j >= 12 });
  pat(S, 'TRI', 20, 36, { tones: () => [84, 91, 88, 96], ord: [0, 1, 2, 3, 1], mask: '..x.x..x.', i: K.TICK, l: [1], skip: (b, j) => b % 4 === 3 && j >= 12 });
  for (const b of [7, 11, 15, 23, 31, 35]) S.put('TRI', b, '. /12 e2/4', { i: K.SUB });
  S.put('TRI', 27, '. /12 g2/4', { i: K.SUB });
  // drums: the kick (DPCM), clicks and claps (noise); four on the floor in the shift
  const D = { h: [K.HAT, 1, 64], H: [K.HAT, 0, 92], m: [K.MHAT, 3, 80], M: [K.MHAT, 6, 96], O: [K.OHAT, 1, 90], X: [K.CLAP, 3, 116], x: [K.CLAP, 3, 60], z: [K.CRUSH, 2, 100] };
  const P = { K: [K.DK, 0, 127], c: [K.DK, 1, 127] };
  const kA = 'K.....K...K.....', kB = 'K.....K...K..K..', kC = 'K..K..K...K...K.', kD = 'K.....K.c.K..c.c', kF = 'K...K...K...K...', kF2 = 'K...K...K...K.KK';
  const nA = 'h.m.X.hmh.Mhx.hm', nB = 'hhm.X.hMh.mhX.Oh', nC = 'h.m.X.hmh.Mh.zXz', nI = 'm..m...m..m..m..', nF = 'hhOhXhOhhhOhXhOM', nF2 = 'hhOhXhOhhhOhXXzz';
  for (let b = 0; b < 4; b++) S.drums('NOI', b, b < 2 ? nI : 'm..m...m..m.hmhm', D);
  S.drums('DPCM', 3, '........K..K.KKK', P);
  for (let b = 4; b < 20; b++) {
    S.drums('DPCM', b, b === 19 ? 'K.....K.' + '........' : b % 4 === 3 ? kD : b >= 12 ? (b % 2 ? kC : kB) : (b % 2 ? kB : kA), P);
    S.drums('NOI', b, b === 19 ? 'h.m.X.hm' + '........' : b % 4 === 3 ? nC : b >= 12 ? nB : nA, D);
  }
  for (let b = 20; b < 28; b++) { S.drums('DPCM', b, b % 4 === 3 ? kF2 : kF, P); S.drums('NOI', b, b === 27 ? 'hhOhXhOhzzzzzzzz' : b % 4 === 3 ? nF2 : nF, D); }
  for (let b = 28; b < 36; b++) { S.drums('DPCM', b, b % 4 === 3 ? kD : b % 2 ? kC : kB, P); S.drums('NOI', b, b % 4 === 3 ? nC : nB, D); }
  ['K.....K...K.....', 'K.....K.........', 'K...............', ''].forEach((g, j) => g && S.drums('DPCM', 36 + j, g, P));
  ['h.m.X.hmh.Mhx.hm', 'h.m...hmh.m.....', 'm.......m.......', 'm...............'].forEach((g, j) => S.drums('NOI', 36 + j, g, D));
  // the drop before the shift: half a bar where everything stops but the saw, which slides up into the new key
  for (const id of ['V1', 'V2', 'P1', 'P2', 'TRI', 'SAW']) cut(S, id, 19 * 16 + 8, 20 * 16);
  S.put('SAW', 19, '. /8 d2/4 ^g2/4', { i: K.FUNK, v: 120 });
  // and back home: the last beat of the shift stutters
  cut(S, 'V1', 27 * 16 + 12, 28 * 16); S.put('V1', 27, '. /12 d5/4', { i: K.RELAY, v: 124, fx: { rtg: 2, duty: 1 } });
  S.done(BARS, 4, [[0, 'Relay', 4], [4, 'Grid', 0], [12, 'Stabs', 5], [20, 'Shift', 6], [28, 'Return', 1], [36, 'Off', 3]]);
  const s = S.s; s.tracks.TRI.mix = 100; s.tracks.V2.mix = 92; s.tracks.P1.mix = 80; s.tracks.P2.mix = 78;
  return fcProject('Relay Grid', { VRC6: true }, I, s, samples);
}

/* =====================================================================================================================
   2. TILE GARDEN — N163 (four channels). IDM, F major / D minor, 150 BPM.
   Every N163 voice has waves that change while the note sounds: the tiles (a resonant saw closing into a sine in ten
   frames: a filter envelope), the mallets (two soft waves swapped each frame), the gate (the chord chopped in
   16ths on four waves that breathe in a loop), the voice (vowel waves, a/i/u/o, one for each note: chopped syllables that stutter). Breakbeats on the
   DPCM (a kick and a snare drawn for the song) and the noise (hats, 32nd rolls); the triangle is the bass. The
   build: the tiles climb a minor third a bar on every 16th, the snare doubles up to the drop.
   ===================================================================================================================== */
const nw = f => Array.from({ length: 32 }, (_, i) => Math.max(0, Math.min(15, Math.round(7.5 + 7.5 * f(i / 32)))));
const nz = f => { let m = 0; for (let i = 0; i < 64; i++) m = Math.max(m, Math.abs(f(i / 64))); return x => f(x) / (m || 1); };
const sn = x => Math.sin(2 * Math.PI * x);
// a saw of K harmonics with the last raised: the resonant filter, open (many) to shut (one)
const resSaw = (K, q) => nw(nz(x => { let s = 0; for (let k = 1; k <= K; k++) s += sn(k * x) / k * (k === K ? q : 1); return s; }));
// a vowel: a few harmonics around the formants (the voice waves)
const vowel = h => nw(nz(x => h.reduce((s, a, k) => s + a * sn((k + 1) * x + k * 0.3), 0)));
function tileGarden() {
  // hard tiles (こあ 2026-12-16「強烈に」): a square-saw, then a resonant saw closing from sharp to round; the accent bites on
  // a folded sine (a drive) against a 1/8 pulse, swapped each frame
  const HARD = nw(nz(x => (x < 0.5 ? 1 : 0.2 - 1.6 * (x - 0.5)))), FOLD = nw(nz(x => Math.sin(3.4 * sn(x)))), THIN = nw(x => (x < 0.125 ? 1 : -1));
  const TILE = [HARD, resSaw(12, 4), resSaw(10, 3.6), resSaw(8, 3.2), resSaw(6, 2.8), resSaw(5, 2.4), resSaw(4, 2), resSaw(3, 1.6), resSaw(2, 1.2)];
  const BELL = [nw(nz(x => sn(x) + 0.3 * sn(2 * x) + 0.12 * sn(3 * x))), nw(nz(x => sn(x) + 0.26 * sn(2 * x + 0.25) + 0.16 * sn(3 * x + 0.5)))];   // a soft mallet (low, whole harmonics: no metal, こあ 2026-12-16)
  const VOX = [vowel([1, 0.9, 0.2, 0.1, 0.05]), vowel([1, 0.1, 0.05, 0.1, 0.25, 0.4, 0.3]), vowel([1, 0.3, 0.05]), vowel([1, 0.7, 0.4, 0.1])];   // a i u o
  const { I, K } = eset([
    DRUM_INST(),
    ['TILE', { kind: 'n163', name: 'Tiles', layers: [
      Ly({ name: 'Closed', vol: M([15, 15, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: TILE, duty: M([1, 2, 3, 4, 5, 6, 7, 8]) }),
      Ly({ from: 118, name: 'Open', vol: M([15, 15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: TILE, duty: M([0, 0, 0, 1, 1, 2, 3, 4, 5, 6]) }),
      Ly({ from: 125, name: 'Bite', vol: M([15, 15, 15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: [FOLD, THIN, HARD], duty: M([0, 1, 0, 1, 0, 1, 2], 6), arp: M([12, 12, 0]) }),
    ] }],
    ['STAB', { kind: 'n163', name: 'Stab', layers: [Ly({ vol: M([15, 13, 10, 7, 4, 2, 0]), nw: TILE, duty: M([0, 0, 1, 2, 3, 4, 5, 6], 7) })] }],
    ['BELL', { kind: 'n163', name: 'Mallet', layers: [Ly({ vol: M([14, 12, 11, 10, 9, 8, 8, 7, 7, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0]), nw: BELL, duty: M([0, 1], 0) })] }],
    ['GATE', { kind: 'pulse', name: 'Gate', layers: [Ly({ vol: M([15, 13, 10, 7, 4, 1, 0]), duty: M([1]) }), Ly({ from: 116, name: 'Hit', vol: M([15, 15, 12, 9, 6, 3, 0]), duty: M([2, 1]) })] }],
    ['GATE2', { kind: 'pulse', name: 'Gate low', layers: [Ly({ vol: M([13, 11, 9, 6, 3, 1, 0]), duty: M([2]) })] }],
    ['VOX', { kind: 'n163', name: 'Voice chop', layers: [
      Ly({ name: 'Chop', vol: M([12, 14, 13, 12, 11, 10, 8, 5, 2, 0]), nw: VOX }),
      Ly({ from: 122, name: 'Call', vol: M([13, 15, 15, 14, 14, 13, 13, 12, 12, 11, 11, 10, 9, 7, 4, 2, 0]), nw: VOX, pit: M([-8, 4, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, -1, -1, 0], 14) }),
    ] }],
    ['SUB', { kind: 'tri', name: 'Bass', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 15, 15, 15, 0]) })] }],
    ['GLASS', { kind: 'pulse', name: 'Glass', layers: [Ly({ vol: M([6, 5, 4, 3, 3, 2, 2, 1, 1, 0]), duty: M([0]) })] }],
    ['ZIP', { kind: 'pulse', name: 'Zip', layers: [Ly({ vol: M([9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([0, 1]), pit: M([0, -40, -40, -40, -40, -40, -40, -40]) })] }],
    ['HAT', { kind: 'noise', name: 'Hat', layers: [Ly({ vol: M([9, 5, 2, 0]) })] }],
    ['OHAT', { kind: 'noise', name: 'Open hat', layers: [Ly({ vol: M([10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) })] }],
    ['TICK', { kind: 'noise', name: 'Tick', layers: [Ly({ vol: M([11, 5, 2, 0]), duty: M([1]) })] }],
    ['SHK', { kind: 'noise', name: 'Shaker', layers: [Ly({ vol: M([3, 6, 7, 5, 3, 1, 0]) })] }],
    ['SNR', { kind: 'noise', name: 'Snare tail', layers: [Ly({ vol: M([11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([2, 1, 0]) })] }],
    ['ROLL', { kind: 'noise', name: 'Roll', layers: [Ly({ vol: M([12, 6, 3, 0]) })] }],
  ]);
  const samples = [{ name: 'Kick', data: kickSample({ f0: 52, f1: 170, tp: 0.022, dk: 0.12, len: 0.22, gain: 56 }), rate: 15 }, { name: 'Snare', data: snareSample({ tone: 210, dk: 0.07, gain: 54 }), rate: 15 }];
  const S = Song({ name: 'tiles', title: 'Tile Garden', t16: 6 });
  /* each section its own sound (こあ 2026-12-16: the same sound all the way through was tiring):
     Seed (dark closed tiles alone) → Tiles (the tiles over a broken beat) → Mallets (the tiles out: a house four-on-the-
     floor, mallets, the trance gate and offbeat stabs, the harmony turned to D♭) → Voices (half-time: vocal chops lead,
     sparse dark tiles, a syncopated sub) → Build → Garden (everything, the busiest break) → Dew. */
  const A = 'Fmaj7 | Fmaj7 | Am7 | Am7 | Dm9 | Dm9 | Bbmaj7 | C6';
  S.chords(`Fmaj7 | Fmaj7 | Am7 | Am7 | ${A} |
    Dbmaj7 | Dbmaj7 | Ebmaj7 | Ebmaj7 | Bbm9 | Bbm9 | Cm7 | C7 |
    Bbmaj7 | Bbmaj7 | Am7 | Am7 | Gm7 | Gm7 | Bbmaj7 | C6 |
    Dm9 | Dm9 | Bbmaj7 | C6 | ${A} | Dm9 | Bbmaj7 | Gm7 | C6 | Fmaj7 | Fmaj7 | Fmaj7 | Fmaj7`);
  const BARS = 48;
  // N1 the tiles: six tones, an order of seven, a rhythm of eleven slots (the open accent on every 5th note)
  const tile = { tones: (b, h) => tones(S.chordAt(b, h), 65, 6), ord: [0, 3, 1, 4, 2, 5, 3], mask: 'x.xx.xx.x.x', vel: [116, 104, 120, 108, 127], i: K.TILE };
  // Seed: closed and dark, growing
  let t = pat(S, 'N1', 0, 4, Object.assign({}, tile, { vel: [92, 84, 96, 88, 100], fade: b => 0.75 + 0.08 * b }));
  t = pat(S, 'N1', 4, 12, Object.assign({}, tile, t));
  // Bells: offbeat stabs (two chord tones a step apart in turn, bright and short)
  pat(S, 'N1', 12, 20, { tones: (b, h) => tones(S.chordAt(b, h), 62, 4), ord: [0, 2, 1, 3], mask: '..x.', vel: [116, 104, 110], i: K.STAB, l: [2] });
  // Voices: the tiles come back sparse and dark (closed only)
  t = pat(S, 'N1', 20, 28, Object.assign({}, tile, t, { mask: 'x.....x..x......x..x...', vel: [100, 92, 104, 96, 108] }));
  // the build: every 16th, the tiles climbing a minor third a bar, the open layer more and more often
  t = pat(S, 'N1', 28, 32, Object.assign({}, tile, t, { tones: (b, h) => tones(S.chordAt(b, h), 65 + 3 * (b - 28), 6), mask: 'x', vel: [104, 96, 110, 100, 122, 108, 124] }));
  // Garden: open and bright, a busier rhythm and a new order
  t = pat(S, 'N1', 32, 44, Object.assign({}, tile, t, { ord: [5, 2, 4, 1, 3, 0, 2], mask: 'x.xx.xx.x.xx.', vel: [120, 110, 126, 118, 127] }));
  pat(S, 'N1', 44, 47, Object.assign({}, tile, t, { mask: 'x..x..x.', vel: [96, 88, 100], fade: b => [0.9, 0.75, 0.6][b - 44] }));
  // N2 the mallets (then the voice): four high tones in dotted 8ths (3 against the bar's 16)
  const bell = { tones: (b, h) => tones(S.chordAt(b, h), 77, 4), ord: [3, 1, 2, 0, 2], vel: [118, 100, 110] };
  // (a 3-step slot walks across the bar line: the pattern runs bar by bar on its own grid)
  const bells = (a, b, o) => { for (let bar = a; bar < b; bar++) for (let j = 0; j < 16; j += 3) { if (j === 15) continue; const T = bell.tones(bar, j >= 8), n = bar * 5 + j / 3; S.add('N2', bar * 16 + j, { s: 0, l: 3, ps: [T[bell.ord[n % 5] % T.length]], v: bell.vel[n % 3] * (o && o.vs ? o.vs(bar) : 1), slur: false, port: 0, gate: 1, pan: null }, { i: K.BELL }); } };
  bells(12, 20); bells(44, 47, { vs: b => [0.9, 0.75, 0.6][b - 44] });
  // the gate on the 2A03's pulses: the chord's upper tones chopped in 16ths (a trance gate), P1 the top, P2 under it —
  // the Mallets, the Build and the Garden only (the N163 keeps two channels: each one twice as loud as with four)
  const gate = { tones: (b, h) => tones(S.chordAt(b, h), 60, 4).slice(1), ord: [0, 1, 2, 1, 2, 0], mask: 'x.xx.xx.x.xx.x.x', vel: [116, 102, 110, 106, 122], i: K.GATE, l: [1] };
  const low = (o) => Object.assign({}, o, { tones: (b, h) => tones(S.chordAt(b, h), 55, 3), ord: [0, 1, 0, 2], i: K.GATE2, vel: (o.vel || gate.vel).map(v => v - 6) });
  let gq = pat(S, 'P1', 12, 20, gate); pat(S, 'P2', 12, 20, low(gate));
  const gB = Object.assign({}, gate, { mask: 'x.x.x.x.xxxxxxxx', vel: [104, 110, 116, 122, 127] });
  gq = pat(S, 'P1', 28, 32, Object.assign({}, gB, gq)); pat(S, 'P2', 28, 32, low(gB));
  const gG = Object.assign({}, gate, { mask: 'x.xx.xx.x.xx.xxx', vel: [114, 102, 110, 106, 120] });
  pat(S, 'P1', 32, 44, Object.assign({}, gG, gq)); pat(S, 'P2', 32, 44, low(gG));
  // N2 the voice: chopped syllables (a vowel per note, cycling a-i-u-o against a rhythm of nine) — the Voices lead
  const vox = { tones: (b, h) => tones(S.chordAt(b, h), 69, 4), ord: [0, 0, 2, 1, 3, 2], mask: 'x.x..xx.x', duty: [0, 1, 2, 3, 1], vel: [116, 108, 122, 112, 127], i: K.VOX, l: [1, 1, 2] };
  let v = pat(S, 'N2', 20, 28, vox);
  // the stutter: in the break, a syllable caught and repeated (a retrigger every 2 frames, then 4)
  S.bars('N2', 28, ['a5/4 . /4 a5/2 a5/2 . /4', 'c6/4 . /4 c6/2 c6/2 . /4', 'bb5/4 . /4 bb5/2 bb5/2 . /2 d6/2', 'c6/2 d6/2 e6/2 g6/2 a6/2 c7/2 e7/4!'], { i: K.VOX, v: 120, acc: 127, fx: { rtg: 4, duty: 1 } });
  pat(S, 'N2', 32, 44, Object.assign({}, vox, v, { mask: 'x.x..xx.x.x', vel: [108, 98, 112, 102, 118] }));
  // the triangle bass: rolling 8ths (Tiles, Garden), offbeats (Bells), a syncopated sub (Voices)
  const bA = 'R/3 . /1 O/2 R/2 . /2 R/2 F/2 O/2', bB = 'R/3 . /1 O/2 R/2 . /2 R/1 R/1 B/2 N/2';
  for (let b = 4; b < 12; b++) S.line('TRI', b, b % 2 ? bB : bA, { i: K.SUB, lo: 36 });
  for (let b = 12; b < 20; b++) S.line('TRI', b, b % 4 === 3 ? '. /2 R/2 . /2 R/2 . /2 O/2 R/1 O/1 R/2' : '. /2 R/2 . /2 R/2 . /2 O/2 . /2 R/2', { i: K.SUB, lo: 36 });
  for (let b = 20; b < 28; b++) S.line('TRI', b, b % 2 ? 'R/3 R/3 . /2 R/2 F/2 . /2 O/2' : 'R/3 . /3 R/2 . /4 O/1 R/3', { i: K.SUB, lo: 36 });
  for (let b = 28; b < 32; b++) S.line('TRI', b, b === 31 ? 'R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 . /8' : 'R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1 R/1 O/1', { i: K.SUB, lo: 36 });
  for (let b = 32; b < 44; b++) S.line('TRI', b, b % 2 ? bB : bA, { i: K.SUB, lo: 36 });
  S.line('TRI', 44, 'R/4 . /12', { i: K.SUB, lo: 36 });
  // the pulses: glass dust (12.5 %, very soft, the tiles two octaves up, a 16th late) and zips at the turns
  S.echo('N1', 'P1', 4, 12, 1, { vs: 0.6, tr: 12, i: K.GLASS });
  S.echo('N2', 'P1', 20, 28, 3, { vs: 0.55, tr: 12, i: K.GLASS });
  for (const b of [7, 11, 19, 23, 27, 35, 39, 43]) cut(S, 'P2', b * 16 + 12, b * 16 + 16);
  for (const b of [7, 11, 19, 23, 27, 35, 39, 43]) S.put('P2', b, '. /12 c7/1 . /1 g6/1 c7/1', { i: K.ZIP, v: 100 });
  // the drums (DPCM: K kick, S snare; noise: hats, open hats, ticks, shaker, the snare's tail, 32nd rolls)
  const P = { K: [K.DK, 0, 127], S: [K.DK, 1, 127] };
  const D = { h: [K.HAT, 0, 70], H: [K.HAT, 0, 100], o: [K.OHAT, 1, 96], t: [K.TICK, 4, 92], T: [K.TICK, 7, 100], s: [K.SHK, 1, 80], n: [K.SNR, 4, 76] };
  const roll = b => S.put('NOI', b, '. /12 v56 n2/0.5 v64 n2/0.5 v72 n2/0.5 v80 n2/0.5 v88 n2/0.5 v96 n2/0.5 v104 n2/0.5 v116 n2/0.5', { i: K.ROLL });
  const run = (a, b, dp, nz) => { for (let bar = a; bar < b; bar++) { S.drums('DPCM', bar, dp[bar % dp.length], P); if (bar % 4 === 3 && bar < 44) { S.drums('NOI', bar, nz[bar % nz.length].slice(0, 12) + '....', D); roll(bar); } else S.drums('NOI', bar, nz[bar % nz.length], D); } };
  // Seed: a shaker and, at the end, the kick coming in
  ['s.s.s.s.s.s.s.s.', 's.s.s.s.s.s.s.s.', 'h.hsh.hsh.hsh.hs', 'h.hsh.hsh.hs....'].forEach((g, j) => S.drums('NOI', j, g, D));
  roll(3); S.drums('DPCM', 3, '........K.K.K.KK', P);
  // Tiles: the broken beat
  run(4, 12, ['K.....K.S..K..S.', 'K.K...K.S.....SK', 'K.....KKS..K.S..', 'K.K..K..S.K...S.'], ['h.hsh.hsn.hsh.hT', 'hhhsh.hsnshsh.ht', 'h.hsh.hsn.hsh.hT', 'hthsh.Hsn.hsthtT']);
  // Bells: four on the floor, the snare on 2 and 4, open hats on the offbeats
  run(12, 20, ['K...S...K...S...', 'K...S...K...S..K', 'K...S...K...S...', 'K...S...K...SKSS'],
    ['h.o.h.o.h.o.h.o.', 'h.o.h.o.h.o.hho.', 'h.o.h.o.h.o.h.o.', 'h.o.h.o.h.o.h.o.']);
  // Voices: half-time, ticks scattering
  run(20, 28, ['K.......S.......', 'K..K....S.....K.', 'K.......S..K....', 'K..K....S...K.K.'], ['t...s.t.n...s.t.', '..t.s...n.t.s..t', 't...s.t.n...s.tt', '.t..s.t.n.t.s...']);
  ['h.h.h.h.h.h.h.h.', 'hhhhhhhhhhhhhhhh', 'hthththththththt', 'HHHHHHHHHHHH....'].forEach((g, j) => S.drums('NOI', 28 + j, g, D));
  roll(31); ['K...K...K...K...', 'K.S.K.S.K.S.K.S.', 'KSKSKSKSKSKSKSKS', 'SSSSSSSSKSKSSSSS'].forEach((g, j) => S.drums('DPCM', 28 + j, g, P));
  // Garden: the busiest break
  run(32, 44, ['K.K...K.S..K.KS.', 'K..K..K.S.K..SKS', 'K.K..KK.S..K.S.S', 'K.K..K..S.KKS.SS'], ['hhhsh.hsnshsh.hT', 'hthsh.Hsn.hsthtT', 'hhhsh.hsnshshhht', 'hthsHhHsn.hsthtT']);
  S.drums('DPCM', 44, 'K.....K.S.......', P); S.drums('NOI', 44, 'h.hsh.hsn.hsh.hs', D); S.drums('NOI', 45, 's.s.s.s.s.s.s.s.', D); S.drums('NOI', 46, 's...s...s.......', D);
  S.done(BARS, 4, [[0, 'Seed', 4], [4, 'Tiles', 0], [12, 'Mallets', 5], [20, 'Voices', 1], [28, 'Build', 6], [32, 'Garden', 2], [44, 'Dew', 3]]);
  const s = S.s; s.tracks.P1.mix = 88; s.tracks.P2.mix = 80;
  return fcProject('Tile Garden', { N163: 2 }, I, s, samples);
}

/* =====================================================================================================================
   3. SOFT ORBIT — FDS. Microhouse, B minor, swung ≈ 129 BPM.
   One FDS voice plays the whole pattern: FM plucks on its modulator, the velocity picking the layer, and each layer
   another modulator — a sine with an octave above (glass), the same pitch (wood), 3 times it (reed; whole ratios only, no metal). The velocity
   turns on a cycle of seven while the tones turn on five and the rhythm on six, so the timbre walks across the line.
   P1 plays a dub chord; the kick hits hard in three layers (こあ 2026-12-16: the kick was weak) — a DPCM body, a click
   on P2 (a pulse falling an octave in four frames), the triangle's drop — and the triangle plays the bass on the
   offbeat (one voice, as house plays it); the noise keeps to hats and a clap (the middle was cluttered: no echoes, no
   rims). The VRC6 talks. In the middle the rush: the FDS on every 16th climbing bar by bar, the chord on every
   offbeat, the kick doubling up into the return.
   ===================================================================================================================== */
const fw = f => { const g = nz(f); return Array.from({ length: 64 }, (_, i) => Math.max(0, Math.min(63, Math.round(31.5 + 31.5 * g(i / 64))))); };
function softOrbit() {
  const SINE = fw(sn), EDGE = fw(x => (x < 0.5 ? 0.75 : -0.75) + 0.25 * (1 - 2 * x)), WOOD = fw(x => sn(x) + 0.35 * sn(3 * x) + 0.12 * sn(5 * x));
  const TRI = Array(8).fill(1).concat(Array(16).fill(7), Array(8).fill(1));   // the modulator's counter: a triangle
  const pl = (pk, n) => M(Array.from({ length: n }, (_, i) => Math.round(pk * Math.pow(1 - i / n, 1.4))).concat([0]));
  const { I, K } = eset([
    ['ORBIT', { kind: 'fds', name: 'Orbit FM', layers: [
      Ly({ name: 'Edge', vol: pl(14, 14), curve: 0.55, fdsw: [EDGE], fmod: { tab: TRI.slice(), depth: 10, rate: 16, rel: true, delay: 0 } }),   // solid, not round (こあ 2026-12-16)
      Ly({ from: 76, name: 'Wood', vol: pl(15, 18), curve: 0.55, fdsw: [WOOD], fmod: { tab: TRI.slice(), depth: 44, rate: 16, rel: true, delay: 0 } }),
      Ly({ from: 102, name: 'Reed', vol: pl(15, 26), curve: 0.55, fdsw: [SINE], fmod: { tab: TRI.slice(), depth: 34, rate: 48, rel: true, delay: 0 } }),
    ] }],
    ['DUB', { kind: 'pulse', name: 'Dub chord', layers: [Ly({ vol: M([14, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([2, 1, 1, 0]), cspd: 1 })] }],
    DRUM_INST(),
    ['CLICK', { kind: 'pulse', name: 'Kick click', layers: [Ly({ vol: M([15, 13, 9, 5, 2, 0]), duty: M([2, 1, 0]), pit: M([0, -112, -112, -112, -112]) })] }],
    ['KICK', { kind: 'tri', name: 'Kick', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 0]), pit: M([128, -48, -48, -40, -36, -32, -28]) })] }],
    ['BASS', { kind: 'tri', name: 'Offbeat bass', layers: [Ly({ vol: M([15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 0]) })] }],
    /* the talker (こあ 2026-12-16: chibi-tech-like talking on the VRC6): a syllable per velocity band. A consonant is the
       first frames — a pitch kick and a duty that jumps, or a dip in the volume — and the vowel the duty it settles on
       (thin 1/16-2/16 ≈ i, 4/16-5/16 ≈ a, the hollow 8/16 ≈ o/u); a glide of the pitch gives the word its intonation.
       The pitch macro is a slide (1/16 semitone a frame), so each one sums back to 0. */
    ['TALK', { kind: 'vpulse', name: 'Talk', layers: [
      Ly({ name: 'ta', vol: M([15, 4, 14, 13, 12, 12, 11, 10, 9, 7, 5, 3, 1, 0]), duty: M([0, 0, 4, 4, 4, 4, 3, 3, 3]), pit: M([40, -20, -20, 0]) }),
      Ly({ from: 104, name: 'ni', vol: M([10, 12, 14, 15, 14, 13, 12, 11, 9, 7, 5, 3, 1, 0]), duty: M([7, 7, 6, 2, 1, 1, 1, 1, 1]), pit: M([-24, 8, 8, 8, 0]) }),
      Ly({ from: 111, name: 'yo', vol: M([13, 15, 15, 14, 13, 12, 11, 10, 9, 7, 5, 3, 1, 0]), duty: M([1, 2, 3, 5, 6, 7, 7, 7, 7]), pit: M([0, 0, 0, 0, -6, -6, -6, -6, 6, 6, 6, 6, 0]) }),
      Ly({ from: 118, name: 'wa', vol: M([7, 10, 13, 15, 15, 14, 13, 12, 11, 9, 7, 5, 3, 1, 0]), duty: M([7, 7, 6, 5, 4, 4, 4, 4, 4]), pit: M([-48, 12, 12, 12, 12, 0]) }),
      Ly({ from: 124, name: 'ya', vol: M([15, 15, 14, 14, 13, 12, 11, 10, 8, 6, 4, 2, 0]), duty: M([1, 7, 1, 7, 2, 6, 3, 5, 4], 7), pit: M([16, 0, 0, -4, -4, -4, -4, 0]) }),
    ] }],
    ['MUMBLE', { kind: 'saw', name: 'Wow', layers: [Ly({ vol: M([3, 6, 9, 12, 14, 15, 14, 12, 10, 8, 6, 4, 2, 0]), pit: M([-40, 8, 8, 8, 8, 8, 0, 0, 0, 0, -4, -4, -4, -4, 4, 4, 4, 4, 0]) })] }],
    ['HAT', { kind: 'noise', name: 'Hat', layers: [Ly({ vol: M([7, 4, 2, 0]) })] }],
    ['OHAT', { kind: 'noise', name: 'Open hat', layers: [Ly({ vol: M([7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] }],
    ['RIM', { kind: 'noise', name: 'Rim', layers: [Ly({ vol: M([12, 6, 2, 0]), duty: M([1]) })] }],
    ['CLAP', { kind: 'noise', name: 'Clap', layers: [Ly({ vol: M([11, 3, 10, 3, 10, 9, 7, 6, 5, 4, 3, 2, 1, 0]) })] }],
    ['SHK', { kind: 'noise', name: 'Shaker', layers: [Ly({ vol: M([2, 4, 5, 3, 2, 1, 0]) })] }],
  ]);
  const S = Song({ name: 'orbit', title: 'Soft Orbit', groove: [8, 6] });
  const A = 'Bm9 | Bm9 | Gmaj7 | Gmaj7 | Bm9 | Bm9 | Em9 | F#m7';
  S.chords(`Bm9 | Bm9 | Bm9 | Bm9 | ${A} | ${A} | Gmaj7 | Gmaj7 | Em9 | Em9 | Gmaj7 | Gmaj7 | A6 | A6 | ${A} | Bm9 | Bm9 | Bm9 | Bm9`);
  const BARS = 40;
  // the FDS pattern: five tones, a six-slot rhythm, velocities (so layers) on seven
  const orb = { tones: (b, h) => tones(S.chordAt(b, h), 59, 5), ord: [0, 2, 4, 1, 3], mask: 'x.xx.x', vel: [64, 88, 112, 70, 92, 60, 104], i: K.ORBIT, l: [2, 1, 2, 1, 1] };
  let o = pat(S, 'FDS', 0, 24, Object.assign({}, orb, { fade: (b, j) => (b < 4 ? 0.85 : 1) }));
  // the rush (bars 24-28): every 16th, the tones climbing a bar at a time, the reed layer coming in more and more
  o = pat(S, 'FDS', 24, 28, Object.assign({}, orb, o, { tones: (b, h) => tones(S.chordAt(b, h), 59 + 4 * (b - 24), 5), mask: 'x', l: [1], vel: [92, 110, 84, 104, 118, 96, 124] }));
  o = pat(S, 'FDS', 28, 36, Object.assign({}, orb, o, { mask: 'x.xxx.', ord: [0, 3, 1, 4, 2, 4] }));
  pat(S, 'FDS', 36, BARS, Object.assign({}, orb, o, { fade: b => [0.9, 0.78, 0.66, 0.54][b - 36] }));
  // dub chords: P1 the chord on the 'and' of 2, P2 its echoes 3 and 6 16ths later (softer, thinner)
  const dub = (a, b) => { for (let bar = a; bar < b; bar++) S.comp('P1', bar, bar % 2 ? '......x.......x.' : '......x.........', { i: K.DUB, v: 116, lo: 62 }); };
  dub(4, 24); dub(28, 36);
  // in the rush the chord hits every offbeat, and sparks run down from it on the second pulse
  for (let b = 24; b < 28; b++) S.comp('P1', b, b === 27 ? '..x...x...x.x.x.' : '..x...x...x...x.', { i: K.DUB, v: 112 + 4 * (b - 24), lo: 62 });
  // the talker (V1): sentences — words of syllables (the velocity picks ta / ni / yo / wa / ya) then a breath; V2 answers
  // an octave down three 16ths later, and the saw says "wow" at the end of every other bar
  const ta = 96, ni = 106, yo = 114, wa = 121, ya = 126;
  const talk = { tones: (b, h) => tones(S.chordAt(b, h), 66, 5), ord: [2, 2, 3, 1, 4, 3, 0, 2, 1], vel: [ta, yo, ni, wa, ta, ni, yo, ya, wa], i: K.TALK, l: [1, 1, 2, 1, 1, 2, 1, 2] };
  let tk = pat(S, 'V1', 12, 24, Object.assign({}, talk, { mask: 'x.xx.x.x......x.xxx.x..x.......' }));
  // the rush: the talker shouts — every 8th, then 16ths, climbing with the FDS
  tk = pat(S, 'V1', 24, 28, Object.assign({}, talk, tk, { tones: (b, h) => tones(S.chordAt(b, h), 66 + 4 * (b - 24), 5), mask: 'x.x.x.xxx.x.xxxx', vel: [ya, wa, ya, yo, ya, wa, ni, ya], l: [1] }));
  // the return: the talk on a new rhythm, the answer a third above (another word), the two speaking at once
  tk = pat(S, 'V1', 28, 36, Object.assign({}, talk, tk, { mask: 'xx.x.xx.x.......xx.xx.x.x.x....', ord: [3, 2, 1, 2, 4, 3, 2, 0] }));
  pat(S, 'V2', 28, 36, Object.assign({}, talk, { tones: (b, h) => tones(S.chordAt(b, h), 59, 5), mask: '........x.x.xx..........x..x.x..', vel: [wa, ni, yo, ta, ya], ord: [4, 3, 2, 3, 1] }));
  pat(S, 'V1', 36, 38, Object.assign({}, talk, tk, { mask: 'x.xx.x.x........', fade: b => [0.85, 0.7][b - 36] }));
  for (const b of [15, 19, 23, 31, 35]) {
    const c = chordOf(S.chordAt(b, true)); let r = c.pc; while (r < 47) r += 12;
    S.add('SAW', b * 16 + 12, { s: 0, l: 4, ps: [r], v: 118, slur: false, port: 0, gate: 1, pan: null }, { i: K.MUMBLE });
  }
  // the triangle: the kick on the beat, the bass on the offbeat (the bass rests where the kick rolls)
  const kb = (bar, tpl) => {
    const g = tpl.replace(/\s+/g, '');
    for (let j = 0; j < 16; j++) {
      if (g[j] === 'K') {   // the kick in three: the DPCM's body, the pulse's click, the triangle's drop
        S.add('TRI', bar * 16 + j, { s: 0, l: 1, ps: [40], v: 127, slur: false, port: 0, gate: 1, pan: null }, { i: K.KICK });
        S.add('DPCM', bar * 16 + j, { s: 0, l: 1, ps: [0], v: 127, slur: false, port: 0, gate: 1, pan: null }, { i: K.DK });
        S.add('P2', bar * 16 + j, { s: 0, l: 1, ps: [84], v: 120, slur: false, port: 0, gate: 1, pan: null }, { i: K.CLICK });
      }
      else if (g[j] === 'b' || g[j] === 'o') {
        const c = chordOf(S.chordAt(bar, j >= 8)); let r = c.pc; while (r < 35) r += 12; while (r >= 47) r -= 12;
        S.add('TRI', bar * 16 + j, { s: 0, l: 2, ps: [g[j] === 'o' ? r + 12 : r], v: 100, slur: false, port: 0, gate: 1, pan: null }, { i: K.BASS });
      }
    }
  };
  for (let b = 2; b < 4; b++) kb(b, 'K...K...K...K...');
  for (let b = 4; b < 24; b++) kb(b, b % 8 === 7 ? 'K.b.K.o.K.b.K.KK' : b % 2 ? 'K.b.K.bbK.b.K.o.' : 'K.b.K.b.K.b.K.b.');
  for (let b = 24; b < 28; b++) kb(b, b === 27 ? 'K.K.K.K.KKKKKKKK' : 'K.o.K.o.K.o.K.o.');
  for (let b = 28; b < 36; b++) kb(b, b % 8 === 7 ? 'K.b.K.o.K.b.K.KK' : b % 2 ? 'K.b.K.bbK.b.K.o.' : 'K.b.K.b.K.b.K.b.');
  for (let b = 36; b < 39; b++) kb(b, b === 38 ? 'K...............' : 'K...K...K...K...');
  // the noise: a shuffle (the groove swings it), rims on a cycle of five, a clap on 2 and 4 from bar 12
  const D = { h: [K.HAT, 1, 70], H: [K.HAT, 0, 96], O: [K.OHAT, 1, 90], r: [K.RIM, 5, 92], X: [K.CLAP, 3, 104], s: [K.SHK, 1, 76] };
  ['s.s.s.s.s.s.s.s.', 's.s.s.s.s.s.s.s.', 'ssH.ssH.ssH.ssH.', 'ssH.ssH.ssH.sHHH'].forEach((g, j) => S.drums('NOI', j, g, D));
  for (let b = 4; b < 24; b++) S.drums('NOI', b, b >= 12 ? (b % 2 ? 'h.O.X.h.h.O.X.hs' : 'h.O.X.h.h.O.X.h.') : (b % 2 ? 'hsOshsrshsOrhshs' : 'hsOshrhshsOshshr'), D);
  ['h.O.X.O.h.O.X.O.', 'h.O.X.O.h.O.X.O.', 'hHhHXHhHhHhHXHhH', 'HHHHXHHHXXXXXXXX'].forEach((g, j) => S.drums('NOI', 24 + j, g, D));
  for (let b = 28; b < 36; b++) S.drums('NOI', b, b % 2 ? 'h.O.X.h.h.O.X.hs' : 'h.O.X.h.h.O.X.h.', D);
  ['hsOshsrshsOrhshs', 'hsOshrhshs......', 's.......s.......', 's...............'].forEach((g, j) => S.drums('NOI', 36 + j, g, D));
  S.done(BARS, 4, [[0, 'Launch', 4], [4, 'Orbit', 0], [12, 'Clap', 5], [24, 'Rush', 6], [28, 'Return', 1], [36, 'Fade', 3]]);
  const s = S.s; s.tracks.P2.mix = 100; s.tracks.NOI.mix = 92; s.tracks.V1.mix = 80; s.tracks.V2.mix = 72; s.tracks.SAW.mix = 80; s.tracks.FDS.mix = 82;
  return fcProject('Soft Orbit', { FDS: true, VRC6: true }, I, s, [{ name: 'Kick', data: kickSample({ f0: 50, f1: 190, tp: 0.02, dk: 0.13, len: 0.24, gain: 57 }), rate: 15 }]);
}

CS.DEMOS = CS.DEMOS || {};
CS.DEMOS.fc = (CS.DEMOS.fc || []).filter(d => !/^(relay|tiles|orbit)$/.test(d.id)).concat([
  { id: 'relay', title: 'Relay Grid', genre: 'glitch', key: 'Em', chip: 'VRC6', make: relayGrid },
  { id: 'tiles', title: 'Tile Garden', genre: 'idm', key: 'F', chip: 'N163', make: tileGarden },
  { id: 'orbit', title: 'Soft Orbit', genre: 'microhouse', key: 'Bm', chip: 'FDS', make: softOrbit },
]);
})(typeof globalThis !== 'undefined' ? globalThis : this);
