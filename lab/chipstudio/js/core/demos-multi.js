/* BIT8YTE — the stack's demo (CS.DEMOS.multi): three machines in one song, each doing what it does best.
   PARALLEL ROOMS — chiptronica, C minor, swung 16ths ≈ 120 BPM (12-16 こあ「マルチ音源モード」).
     GB    the two pulses spin chord-tone cells of five and seven 16ths, one hard left, one hard right (its NR51), the
           wave channel a glass arpeggio an octave up, the noise the hats that hop from side to side;
     PCE   a round lead that slides and sings with a late vibrato, its echo a dotted eighth later on the right (at the
           end a third below instead), glassy chord stabs spun at 60 Hz, a wave kick and a noise snare, ticks placed
           anywhere between the sides;
     MSX   the FM cartridge's bass and a soft electric piano voiced over three channels, flute mallets answering with
           their echo an octave up, its rhythm section for the fills; the SCC's bells (the fifth voice ringing the
           fourth's wave a 16th later) and in the break a pad that morphs from a saw to a sine on three voices.
   Written like the others (js/core/demos.js: CS.demoSong, the chord-driven helpers). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const Song = CS.demoSong, chordOf = CS.demoChord, pat = CS.demoPat, tones = CS.demoTones, cellLine = CS.demoCell;
const vib = (wait, depth) => { const d = depth || 1, c = [2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2].map(x => x * d); return M(Array(wait).fill(0).concat(c), wait); };
function eset(list) { const I = [], K = {}; for (const [key, o] of list) { K[key] = I.length; I.push(Object.assign({ color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); } return { I, K }; }
// waves: the GB's 32 × 0-15, the PC Engine's 32 × 0-31, the SCC's 32 × 0-255
const SIN = x => Math.sin(2 * Math.PI * x);
const norm = f => { let m = 0; for (let i = 0; i < 64; i++) m = Math.max(m, Math.abs(f(i / 64))); return x => f(x) / (m || 1); };
const wave = (top, f) => { const g = norm(f); return Array.from({ length: 32 }, (_, i) => Math.max(0, Math.min(top, Math.round(top / 2 + top / 2 * g(i / 32))))); };
const gbw = f => wave(15, f), pcw = f => wave(31, f), scw = f => wave(255, f);
const resSaw = (K, q) => x => { let s = 0; for (let k = 1; k <= K; k++) s += SIN(k * x) / k * (k === K ? q : 1); return s; };

function parallelRooms() {
  const EP = [0x01, 0x01, 0x5C, 0x41, 0xF5, 0xE3, 0xF5, 0x37];   // the OPLL's soft electric piano (a user instrument)
  const ROUND = [pcw(x => (x < 0.25 ? 1 : -1)), pcw(x => (x < 0.3 ? 0.8 : -0.8) + 0.5 * SIN(x)), pcw(x => SIN(x) + 0.3 * SIN(3 * x) + 0.12 * SIN(2 * x))];
  const GLASS = [pcw(x => (x < 0.125 ? 1 : -1)), pcw(x => (x < 0.25 ? 1 : -0.85)), pcw(x => (x < 0.33 ? 0.9 : -0.7) + 0.35 * SIN(2 * x)), pcw(x => SIN(x) + 0.35 * SIN(2 * x) + 0.2 * SIN(4 * x))];
  const MORPH = [scw(resSaw(9, 1.6)), scw(resSaw(7, 1.4)), scw(resSaw(5, 1.3)), scw(resSaw(3, 1.15)), scw(resSaw(2, 1.05)), scw(SIN)];
  const BELLW = [scw(x => SIN(x) + 0.5 * SIN(5 * x) + 0.18 * SIN(9 * x)), scw(x => SIN(x) + 0.25 * SIN(5 * x)), scw(SIN)];
  const { I, K } = eset([
    // the GB
    ['CELL', { kind: 'pulse', name: 'Cell pulse', layers: [
      Ly({ name: 'Soft', vol: M([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([0, 1, 1, 2]) }),
      Ly({ from: 110, name: 'Accent', vol: M([15, 14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([0, 0, 1, 1, 2, 2]) }),
    ] }],
    ['GLASSW', { kind: 'gbwave', name: 'Glass wave', layers: [Ly({ vol: M([15, 15, 11, 11, 7, 7, 4, 4, 0]), nw: [gbw(x => SIN(x) + 0.4 * SIN(3 * x)), gbw(SIN)], duty: M([0, 0, 0, 1]) })] }],
    ['HAT', { kind: 'noise', name: 'Hat', layers: [Ly({ vol: M([10, 6, 3, 1, 0]) })] }],
    ['OHAT', { kind: 'noise', name: 'Open hat', layers: [Ly({ vol: M([9, 8, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] }],
    // the PC Engine
    ['LEAD', { kind: 'pcewave', name: 'Round lead', layers: [
      Ly({ name: 'Soft', vol: M([8, 10, 11, 12, 12, 12, 11, 11, 11, 10, 10, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 9), nw: ROUND, duty: M([0, 1, 1, 2]), pit: vib(24, 1) }),
      Ly({ from: 112, name: 'Lift', vol: M([12, 13, 13, 13, 12, 12, 12, 11, 11, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 9), nw: ROUND, duty: M([0, 0, 1, 1, 2]), pit: vib(20, 1) }),
    ] }],
    ['STAB', { kind: 'pcewave', name: 'Glass 60 Hz chord', layers: [Ly({ vol: M([9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 1, 0]), nw: GLASS, duty: M([1, 2, 2, 3, 3, 3, 2, 2, 3, 3], 2), cspd: 1, cdir: 2 })] }],
    ['KICK', { kind: 'pcewave', name: 'Kick', layers: [Ly({ vol: M([15, 15, 15, 14, 12, 10, 8, 6, 4, 2, 0]), nw: [pcw(SIN)], pit: M([128, -48, -32, -24, -24, -16, -16, -12, -12]) })] }],
    ['SNARE', { kind: 'pcewave', name: 'Snare', layers: [Ly({ noi: true, vol: M([14, 12, 10, 8, 6, 5, 4, 3, 2, 1, 0]), arp: M([0, 0, -3, -5]) })] }],
    ['TICK', { kind: 'pcewave', name: 'Tick', layers: [Ly({ noi: true, vol: M([10, 4, 1, 0]) })] }],
    ['CLICK', { kind: 'pcewave', name: 'Click', layers: [Ly({ vol: M([15, 6, 0]), nw: [pcw(x => (x < 0.12 ? 1 : x < 0.5 ? -0.3 : 0.2))] })] }],
    ['SUB', { kind: 'pcewave', name: 'Sub', layers: [Ly({ vol: M([13, 13, 12, 12, 11]), nw: [pcw(x => SIN(x) + 0.2 * SIN(2 * x))] })] }],
    // the MSX: FM
    ['FBASS', { kind: 'fm', name: 'FM bass', layers: [Ly({ patch: 14, vol: M([14, 14, 13, 13, 12, 12, 11, 11, 10]), curve: 0.5 })] }],
    ['EPIANO', { kind: 'fm', name: 'Soft EP', layers: [Ly({ patch: 0, custom: EP, vol: M([15, 15, 14, 14, 13, 12, 11, 10, 9, 8, 7, 0]), curve: 0.5 })] }],
    ['MALLET', { kind: 'fm', name: 'Flute mallet', layers: [Ly({ patch: 4, vol: M([15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), curve: 0.55 })] }],
    ['ANSWER', { kind: 'fm', name: 'EP answer', layers: [Ly({ patch: 0, custom: EP, vol: M([14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), curve: 0.5 })] }],
    ['KIT', { kind: 'opllr', name: 'FM kit', layers: [Ly({ vol: M([15]) })] }],
    // the MSX: SCC
    ['PAD', { kind: 'sccwave', name: 'Morph pad', layers: [Ly({ vol: M([3, 5, 7, 8, 9, 10, 10, 11, 11, 11, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0, 0], -1, 10), nw: MORPH, duty: M([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 4, 4, 4, 4, 4, 4, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1], 0), pit: vib(30, 1) })] }],
    ['BELL', { kind: 'sccwave', name: 'Bell', layers: [Ly({ vol: M([13, 11, 10, 9, 8, 7, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]), nw: BELLW, duty: M([0, 0, 1, 1, 2]) })] }],
  ]);
  const S = Song({ name: 'rooms', title: 'Parallel Rooms', groove: [8, 7] });
  const A = 'Cm9 | Abmaj7 | Ebmaj7 | Bbsus4 Bb | Cm9 | Abmaj7 | Fm9 | Gsus4 G7';
  S.chords(`Cm9 | Abmaj7 | Ebmaj7 | Bbsus4 Bb | ${A} | ${A} | Abmaj7 | Gm7 | Fm9 | Gsus4 G7 | ${A}`);
  const BARS = 32, part = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : 4);
  // GB: the cells, five 16ths on the left against seven on the right; the break leaves them out
  const L5 = { lo: 60, i: K.CELL, v: 88, acc: 112, pan: () => -100 }, R7 = { lo: 67, i: K.CELL, v: 84, acc: 108, pan: () => 100 };
  let c1 = cellLine(S, 'G1', 0, 20, 'x.xx.', ['R', '5', '9', '3+', '7'], L5);
  let c2 = cellLine(S, 'G2', 2, 20, 'x..x.x.', ['3', '7', '9', '5+'], R7);
  cellLine(S, 'G1', 24, 32, 'x.xx.x.x', ['R', '5', '9', '3+', '7', '5+'], Object.assign({}, L5, { k0: c1, v: 92 }));
  cellLine(S, 'G2', 24, 32, 'x..x.xx', ['3', '7', '9', '5+', '9+'], Object.assign({}, R7, { k0: c2, v: 88 }));
  // the glass wave: an arpeggio high and soft, in the middle (A2 and the return)
  for (const [a, b] of [[12, 20], [24, 32]]) pat(S, 'GW', a, b, { tones: (bar, h) => tones(S.chordAt(bar, h), 79, 4), ord: [0, 2, 1, 3, 2], mask: 'x.x...x.', step: 1, vel: [92, 78, 86], i: K.GLASSW, l: [1] });
  // hats on the GB's noise, hopping between the sides (none in the break)
  const HD = { h: [K.HAT, 1, 74, -100], H: [K.HAT, 1, 96, 100], c: [K.HAT, 1, 64, 0], O: [K.OHAT, 2, 84, 100] };
  for (let b = 0; b < BARS; b++) { if (part(b) === 3) continue; S.drums('GN', b, b < 4 ? 'h...H...h...H...' : b % 4 === 3 ? 'h.Hh.cH.h.HhO.Hh' : 'h.Hh.cH.h.Hh.cH.', HD); }
  // PCE: kick and snare, ticks and clicks anywhere between the sides
  const PD = { K: [K.KICK, 40, 108], k: [K.KICK, 40, 80], S: [K.SNARE, 76, 96], s: [K.SNARE, 76, 54],
    t: [K.TICK, 100, 58, -45], T: [K.TICK, 100, 84, 45], c: [K.CLICK, 72, 92, -20], C: [K.CLICK, 72, 80, 60] };
  for (let b = 4; b < BARS; b++) {
    if (part(b) === 3) continue;
    S.drums('H5', b, b === 31 ? 'K.....K.S..k.SsS' : b % 4 === 3 ? 'K.....K.S..k..Ss' : b % 2 ? 'K..k..K.S.....k.' : 'K.....K.S.......', PD);
  }
  for (let b = 0; b < BARS; b++) S.drums('H6', b, part(b) === 3 ? 't.....T...t...C.' : b < 4 ? 't.T...c.t.T...C.' : 't.Tt.cT.t.Tt.cTC', PD);
  // PCE: the theme, its echo a dotted eighth later on the right (A2); at the return a third below
  const TH = ['. /2 g5/2 bb5/2 c6/6 d6/2 eb6/2', 'c6/6 g5/2 ab5/2 bb5/4 c6/2', 'bb5/3 g5/3 eb5/2 d5/8', '. /2 f5/2 bb5/4 ~d6/6 c6/2',
    '. /2 g5/2 bb5/2 c6/4 eb6/2 d6/2 c6/2', 'eb6/6 c6/2 ^g6/4 eb6/4', 'f6/3 eb6/3 c6/2 ab5/8', 'g5/4 c6/2 b5/2 ~d6/8'];
  const LO = { i: K.LEAD, v: 104, acc: 120, pan: -20 };
  S.bars('H1', 12, TH, LO); S.bars('H1', 24, TH, LO);
  S.echo('H1', 'H2', 12, 20, 3, { vs: 0.45, pan: 60, fx: { fine: 2 }, spill: 3 });
  S.harm('H1', 'H2', 24, 32, [0, 2, 3, 5, 7, 8, 10], -2, { vs: 0.62, pan: 55 });
  for (const e of S.raw.H2) if (e.s >= 24 * 16) e.fx = { fine: 2 };
  // PCE: glass stabs (A2, the return), the sub doubling the FM bass an octave down at the return
  const STAB = ['..x-..x-.x-..x-.', 'X-..x-...x-.x-..'];
  const voiced = (b, grid, o) => {
    const g = grid.replace(/\s+/g, '');
    for (let k = 0; k < 16; k++) {
      if (g[k] !== 'X' && g[k] !== 'x') continue;
      let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
      const c = chordOf(S.chordAt(b, k >= 8)); let r = c.pc; while (r < 62) r += 12;
      const sev = c.iv[3] != null && c.iv[3] < 12 ? c.iv[3] : 12, ps = [r + c.iv[1], r + sev, r + 14];
      S.add('H3', b * 16 + k, { s: 0, l, ps, v: g[k] === 'X' ? o.acc : o.v, slur: false, port: 0, gate: 0.85, pan: 30 }, { i: o.i });
    }
  };
  for (let b = 12; b < 20; b++) voiced(b, STAB[b % 2], { i: K.STAB, v: 78, acc: 94 });
  for (let b = 24; b < 32; b++) voiced(b, STAB[b % 2], { i: K.STAB, v: 82, acc: 98 });
  for (let b = 24; b < 32; b++) S.line('H4', b, b % 2 ? 'R/6 . /2 R/4 N/4' : 'R/6 . /2 R/8', { i: K.SUB, v: 100, lo: 24 });
  S.line('H4', 20, 'R/16', { i: K.SUB, v: 96, lo: 24 }); S.line('H4', 22, 'R/16', { i: K.SUB, v: 96, lo: 24 });
  // MSX FM: the bass (from A1), the EP over three voices, the mallets and their answer
  const fb = 'R/3 . /1 R/2 O/1 R/1 . /2 F/2 . /2 N/2?', fb2 = 'R/3 . /1 R/1 . /1 ^O/2 . /2 R/2 T/2 -/2?';
  for (let b = 4; b < BARS; b++) S.line('L1', b, part(b) === 3 ? 'R/12 F/4' : b % 2 ? fb2 : fb, { i: K.FBASS, v: 112, soft: 88, lo: 31 });
  const spread = (b, grid, o) => {
    const g = grid.replace(/\s+/g, '');
    for (let k = 0; k < g.length; k++) {
      if (g[k] !== 'X' && g[k] !== 'x') continue;
      let l = 1; while (k + l < g.length && g[k + l] === '-') l++;
      const c = chordOf(S.chordAt(b, k >= 8)); let r = c.pc; while (r < 55) r += 12;
      const tn = c.iv.length > 3 ? c.iv.slice(1, 4) : c.iv;
      ['L2', 'L3', 'L4'].forEach((id, j) => S.add(id, b * 16 + k, { s: 0, l, ps: [r + tn[j % tn.length]], v: g[k] === 'X' ? o.acc : o.v, slur: false, port: 0, gate: 1 }, { i: K.EPIANO }));
    }
  };
  const EPG = ['x-----x---x-----', '--x-----x-----x-', 'x-----x---x---x-', '--x---x---x-x-x-'];
  for (let b = 4; b < BARS; b++) spread(b, part(b) === 3 ? 'x---------------' : EPG[b % 4], { v: part(b) === 3 ? 84 : 96, acc: 110 });
  let q = pat(S, 'L5', 4, 12, { tones: (bar, h) => tones(S.chordAt(bar, h), 72, 5), ord: [0, 3, 1, 4, 2], mask: 'x.xx.x.x.', step: 2, vel: [100, 88, 96, 108, 90], i: K.MALLET, l: [2] });
  pat(S, 'L5', 20, 24, Object.assign({ tones: (bar, h) => tones(S.chordAt(bar, h), 72, 5), ord: [4, 1, 3, 0, 2], mask: 'x..x..x.', step: 2, vel: [96, 84, 90], i: K.MALLET, l: [2] }, q));
  S.echo('L5', 'L6', 4, 24, 1, { vs: 0.8, tr: 12, i: K.ANSWER });
  // the FM rhythm section: fills and the crash where a part begins
  const RH = { K: [[4], 110], C: [[1, 4], 118], T: [[2], 108], t: [[2], 84], h: [[0], 70] };
  const rh = (b, grid) => { const g = grid.replace(/\s+/g, ''); for (let k = 0; k < 16; k++) { const d = RH[g[k]]; if (d) S.add('LR', b * 16 + k, { s: 0, l: 1, ps: d[0], v: d[1], slur: false, port: 0, gate: 1 }, { i: K.KIT }); } };
  for (const b of [4, 12, 24]) rh(b, 'C...............');
  for (const b of [11, 19, 27]) rh(b, '............TTtt');
  rh(23, '........t.t.TTTT'); rh(31, '..........T.TtTt');
  // SCC: bells over A1 and the break (the fifth voice rings the fourth's wave a 16th later, an octave up), the pad in the break
  pat(S, 'K4', 4, 12, { tones: (bar, h) => tones(S.chordAt(bar, h), 74, 4), ord: [0, 2, 1, 3], mask: '......x.......x.', step: 1, vel: [96, 84, 90], i: K.BELL, l: [2] });
  pat(S, 'K4', 20, 24, { tones: (bar, h) => tones(S.chordAt(bar, h), 74, 5), ord: [0, 2, 4, 1, 3], mask: 'x..x..x.x..x..x.', step: 1, vel: [100, 86, 92], i: K.BELL, l: [3] });
  pat(S, 'K4', 28, 32, { tones: (bar, h) => tones(S.chordAt(bar, h), 79, 4), ord: [3, 1, 2, 0], mask: '......x.......x.', step: 1, vel: [92, 80], i: K.BELL, l: [2] });
  S.echo('K4', 'K5', 4, 32, 1, { vs: 0.6, tr: 12 });
  for (let b = 20; b < 24; b++) {   // the pad: the chord's third, seventh and ninth held a bar, swelling as the wave rounds off
    const c = chordOf(S.chordAt(b)); let r = c.pc; while (r < 60) r += 12;
    const sev = c.iv[3] != null && c.iv[3] < 12 ? c.iv[3] : 10;
    [r + c.iv[1], r + sev, r + 14].forEach((p, j) => S.add('K' + (j + 1), b * 16, { s: 0, l: 16, ps: [p], v: 104, slur: false, port: 0, gate: 1 }, { i: K.PAD }));
  }
  for (let b = 28; b < 32; b++) { const c = chordOf(S.chordAt(b)); let r = c.pc; while (r < 60) r += 12; [r + c.iv[1], r + c.iv[2], r + 14].forEach((p, j) => S.add('K' + (j + 1), b * 16, { s: 0, l: 16, ps: [p], v: 84, slur: false, port: 0, gate: 1 }, { i: K.PAD })); }
  const song = S.done(BARS, 4, [[0, 'Rooms', 4], [4, 'Doors', 0], [12, 'Theme', 1], [20, 'Between', 6], [24, 'Together', 5]], { H1: -20, H2: 55, H3: 30, H4: 0, H5: 0, H6: 0, G1: -100, G2: 100, GW: 0, GN: 0 });
  return {
    v: 1, av: 2, hw: 'multi', title: 'Parallel Rooms', author: 'BIT8YTE', copyright: '', chips: {}, insts: I, samples: [], songs: [song],
    units: [{ hw: 'gb', copy: 1, chips: { DMG: true } }, { hw: 'pce', copy: 1, chips: { HuC6280: true } }, { hw: 'msx', copy: 1, chips: { SCC: true, OPLL: 'r' } }],
  };
}

CS.DEMOS = CS.DEMOS || {};
CS.DEMOS.multi = [
  { id: 'rooms', title: 'Parallel Rooms', genre: 'chiptronica', key: 'Cm', chip: 'GB + PCE + SCC + FM', make: parallelRooms },
];
})(typeof globalThis !== 'undefined' ? globalThis : this);
