/* BIT8YTE — the demo of the Amiga (CS.DEMOS.amiga): electronica in the line of Saitone and toriena (こあ 2026-12-16),
   like the other machines' demos, on Paula's four sample channels — the machine's own sound as its trackers made it:
   8-bit samples of a few dozen bytes a cycle, the chord played as a fast arpeggio (one channel, the tracker's 0xy),
   the lead's echo written into a second channel, the drums sharing one channel, and the sides fixed (1 and 4 left,
   2 and 3 right).
     AMG  BITPLANE GARDEN  chiptronica, A minor, ≈ 129 BPM: square-sample arpeggios of the 7th chords cycling every frame,
                           glass pings that stutter, an octave-jumping bass, the lead with its echo two 16ths behind on
                           the other side, choir and piano chops in the gaps, the kit on the left.
   Written with the tools of js/core/demos.js (CS.demoSong, CS.demoCell) and demos-fc.js (CS.demoPat). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const Song = CS.demoSong, chordOf = CS.demoChord, pat = CS.demoPat, tones = CS.demoTones, cellLine = CS.demoCell;
function eset(list) { const I = [], K = {}; for (const [key, o] of list) { K[key] = I.length; I.push(Object.assign({ kind: 'paula', color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); } return { I, K }; }
const vib = (wait, depth) => { const d = depth || 1, c = [2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2].map(x => x * d); return M(Array(wait).fill(0).concat(c), wait); };

/* =====================================================================================================================
   AMG 1. BITPLANE GARDEN — chiptronica, A minor, straight 16ths at ≈ 129 BPM (7 frames a 16th).
   J1 (left) pings, the lead, octave grains · J2 (right) the chord's arpeggio, the lead's echo, a choir stutter, piano
   chops · J3 (right) the bass · J4 (left) the kit.
   ===================================================================================================================== */
function bitplaneGarden() {
  const lib = CS.amigaKit(), at = k => lib.findIndex(e => e.kit === k);
  const P = o => Object.assign({}, CS.SPC_DEF, o);
  const V = (s, vol, o) => Ly(Object.assign({ spc: P(s), vol }, o || {}));
  const STUT = [15, 15, 15, 0, 12, 12, 0, 9, 9, 0, 6, 0, 0];
  const ARPV = M([14, 13, 12, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 4, 3, 2, 1, 0]);
  const { I, K } = eset([
    ['LEAD', { name: 'Lead', layers: [V({ smp: at('sfc_p25') }, M([15, 14, 13, 13, 12, 12, 11, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 6, 4, 2, 1, 0], 16, 17), { pit: vib(16, 1) }),
      Ly({ from: 116, name: 'Accent', spc: P({ smp: at('sfc_p25') }), vol: M([15, 15, 14, 14, 13, 13, 12, 12, 11, 11, 10, 10, 10, 9, 9, 9, 9, 6, 4, 2, 1, 0], 16, 17), arp: M([12, 0]), pit: vib(14, 1) })] }],
    ['ECHO', { name: 'Echo', layers: [V({ smp: at('sfc_p12') }, M([11, 10, 10, 9, 9, 8, 8, 7, 7, 7, 6, 6, 6, 6, 4, 2, 1, 0], 13, 14), { pit: vib(16, 1) })] }],
    // the ping: a glass pluck whose volume is let go and taken again inside the note; a flick an octave up on the accent
    ['PING', { name: 'Stutter ping', layers: [V({ smp: at('sfc_gls') }, M(STUT)), Ly({ from: 116, name: 'Flick', spc: P({ smp: at('sfc_gls') }), vol: M(STUT), arp: M([12, 12, 0]) })] }],
    ['GRAIN', { name: 'Octave grain', layers: [V({ smp: at('sfc_gls') }, M([14, 12, 9, 6, 4, 2, 1, 0]), { arp: M([0, 12], 0) })] }],
    // the chord as the trackers played it: the root, 3rd, 5th and 7th a frame each (0xy), the minor and the major 7th
    ['ARPm', { name: 'Arp m7', layers: [V({ smp: at('sfc_sq') }, ARPV, { arp: M([0, 3, 7, 10], 0) }),
      Ly({ from: 116, name: 'Wide', spc: P({ smp: at('sfc_sq') }), vol: ARPV, arp: M([0, 7, 12, 15, 19, 22], 0) })] }],
    ['ARPM', { name: 'Arp maj7', layers: [V({ smp: at('sfc_sq') }, ARPV, { arp: M([0, 4, 7, 11], 0) }),
      Ly({ from: 116, name: 'Wide', spc: P({ smp: at('sfc_sq') }), vol: ARPV, arp: M([0, 7, 12, 16, 19, 23], 0) })] }],
    ['EP', { name: 'E.Piano chop', layers: [V({ smp: at('sfc_ep') }, M([15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0])),
      Ly({ from: 116, name: 'Stutter', spc: P({ smp: at('sfc_ep') }), vol: M([15, 15, 0, 15, 13, 0, 11, 0, 9, 0, 0]) })] }],
    ['VOX', { name: 'Choir chop', layers: [V({ smp: at('sfc_vox') }, M([8, 11, 13, 14, 14, 13, 12, 11, 10, 9, 7, 5, 3, 1, 0]), { pit: vib(10, 1) }),
      Ly({ from: 116, name: 'Stutter', spc: P({ smp: at('sfc_vox') }), vol: M(STUT) })] }],
    ['BASS', { name: 'Synth bass', layers: [V({ smp: at('sfc_bas') }, M([15, 15, 14, 13, 12, 11, 9, 7, 5, 3, 1, 0])),
      Ly({ from: 116, name: 'Blip', spc: P({ smp: at('sfc_bas') }), vol: M([15, 15, 14, 13, 12, 11, 9, 7, 5, 3, 1, 0]), arp: M([12, 0]) })] }],
    ['KIT', { name: 'Drum kit', layers: [V({ smp: at('kick'), kit: 1 }, M([15]))] }],
  ]);
  const S = Song({ name: 'garden', title: 'Bitplane Garden', t16: 7 });
  const PR = 'Am7 | Fmaj7 | Cmaj7 | Em7 | Dm7 | Fmaj7 | Am7 | Em7';
  S.chords(`Am7 | Fmaj7 | Dm7 | Em7 | ${PR} | ${PR} | Fmaj7 | Fmaj7 | Dm7 | Em7 | ${PR} | Am7 | Fmaj7 | Dm7 | Em7`);
  const BARS = 36, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  const fillBar = b => b === 11 || b === 19 || b === 31 || b === 35;
  const add = (id, t, p, v, i, l) => S.add(id, t, { s: 0, l: l || 1, ps: [p], v, slur: false, port: 0, gate: 1, pan: null }, { i });
  // ---- J4: the kit (a note picks the sample: 36 the library's first); one channel, so one sound at a time ----
  const KN = { K: 36, P: 37, S: 38, C: 39, r: 40, h: 41, o: 42, s: 43, l: 44, t: 45 };
  const kit = (b, grid) => {
    const g = grid.replace(/\s+/g, '');
    for (let k = 0; k < g.length; k++) {
      const c = g[k]; if (!(c in KN)) continue;
      const v = { K: 120, P: 118, S: 110, C: 106, r: 92, h: 98, o: 104, s: 90, l: 108, t: 104 }[c];
      add('J4', b * 16 + k, KN[c], k % 4 ? Math.round(v * 0.9) : v, K.KIT);
    }
  };
  const J4 = ['KhshShsKKhKhShso', 'KhshShsKhsKhShKr', 'KhshShsKKhKhShro', 'KhsrShKhKhKhShKo'];
  const J4C = ['KhshChsKKhKhChso', 'KhshChsKhsKhChKr', 'KhshChsKKhKhChro', 'KhsrChKhKhKhChKo'];
  kit(0, 'h.s.h.s.h.s.h.ss'); kit(1, 'h.s.h.s.h.s.h.so'); kit(2, 'K.s.h.s.r.s.h.s.'); kit(3, 'K.s.h.s.K.r.SrSS');
  for (let b = 4; b < BARS; b++) {
    const s = sec(b);
    if (s === 3) { kit(b, b === 23 ? 'K.h.K.h.K.K.KlSt' : 'r.s.h.C.r.s.h.C.'); continue; }
    kit(b, fillBar(b) ? 'K.S.h.SKK.SlStSS' : (s === 4 || s === 5 ? J4C : J4)[b % 4]);
  }
  // ---- J3: the bass, jumping octaves. R root · O octave · F fifth · B flat 7th · N the next chord's root · - held ----
  const root = (b, h) => { let r = chordOf(S.chordAt(b, h)).pc; while (r < 33) r += 12; while (r >= 45) r -= 12; return r; };
  const bass = (b, grid, o) => {
    const g = grid.replace(/\s+/g, ''); o = o || {};
    for (let k = 0; k < 16; k++) {
      const c = g[k]; if (c === '.' || c === '-') continue;
      let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
      const h = k >= 8, r = root(b, h), n = root(b + 1, false);
      const p = { R: r, O: r + 12, F: r + 7, B: r + 10, N: n }[c.toUpperCase()]; if (p == null) continue;
      add('J3', b * 16 + k, p, c === c.toLowerCase() ? (o.v || 100) : (o.acc || 120), K.BASS, l);
    }
  };
  const BS = ['R.O.r.oRr.O.f.oR', 'R.o.R.O.r.OrF.oN', 'R.O.r.oRr.OBr.oO', 'R.o.R.OrR.O.f.oN'];
  bass(2, 'R-......R-...O..'); bass(3, 'R-..O...R-..O.oN');
  for (let b = 4; b < BARS; b++) {
    const s = sec(b);
    if (s === 3) { bass(b, b === 23 ? 'R.......R...R.oN' : 'R-......r-......', { v: 92 }); continue; }
    bass(b, fillBar(b) ? 'R.O.r.oRO.o.O.oN' : BS[b % 4]);
  }
  // ---- J2: the arpeggio (the chord's root, its quality picks the instrument), the lead's echo in the Theme, a choir
  // stutter in the Drift, piano chops at the end. x hit · X the wide accent · - held ----
  const arp = (b, grid) => {
    const g = grid.replace(/\s+/g, '');
    for (let k = 0; k < 16; k++) {
      const c = g[k]; if (c !== 'x' && c !== 'X') continue;
      let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
      const ch = chordOf(S.chordAt(b, k >= 8)); let r = ch.pc; while (r < 57) r += 12; while (r >= 69) r -= 12;
      add('J2', b * 16 + k, r, c === 'X' ? 120 : 100, ch.iv[1] === 3 ? K.ARPm : K.ARPM, l);
    }
  };
  const AG = ['x--x--x-x--x--X-', 'x--x--x-x-x--x--', 'x--x--x-x--x--X-', 'x--x-x--x--X--x-'];
  arp(0, 'x-------x-------'); arp(1, 'x-----x-----x---'); arp(2, 'x--x--x-x--x--x-'); arp(3, 'x--x--x-X---X---');
  for (let b = 4; b < 12; b++) arp(b, fillBar(b) ? 'x-x-x-x-X-X-XXXX' : AG[b % 4]);
  // ---- J1: pings in cycles of 11, the lead in the Theme and the Return, glass grains in the Drift ----
  const ping = (a, b, mask, o) => pat(S, 'J1', a, b, Object.assign({ tones: (bar, h) => tones(S.chordAt(bar, h), 76, 6), ord: [0, 2, 4, 1, 3], oct: [0, 12, 0, 0, 12, 0], mask, vel: [100, 90, 112], i: K.PING, l: [1, 2, 1] }, o || {}));
  ping(0, 4, 'x.....x...x.....', { ord: [0, 2, 1, 3], oct: null, l: [2] });
  ping(4, 12, 'x.xX.x..x.x');
  const LD = ['e5/2 g5/2 a5/4 c6/1 b5/1 a5/2 e5/4', '. /2 f5/2 a5/2 c6/2 e6/6 c6/2', 'g5/2 e5/2 g5/4 b5/1 c6/1 g5/2 e5/4', '. /2 d5/2 e5/2 g5/2 b5/6 a5/2',
    'f5/2 a5/2 c6/4 d6/1 c6/1 a5/2 f5/4', '. /2 e5/2 f5/2 a5/2 c6/6 e6/2', 'e6/2 d6/2 c6/4 b5/1 a5/1 g5/2 e5/4', '. /2 b4/2 d5/2 e5/2 g5/4 b5/4'];
  S.bars('J1', 12, LD, { i: K.LEAD, v: 112, acc: 122 });
  S.echo('J1', 'J2', 12, 20, 3, { vs: 0.8, i: K.ECHO });
  cellLine(S, 'J1', 20, 24, 'x..x.x.', ['9', 'R+', '5+', '3+'], { lo: 72, i: K.GRAIN, v: 100, acc: 118 });
  pat(S, 'J2', 20, 24, { tones: (b, h) => tones(S.chordAt(b, h), 62, 4), ord: [0, 2, 1, 3], mask: 'X.......x...X...', vel: [118, 100], i: K.VOX, l: [4] });
  S.bars('J1', 24, LD.map((t, k) => (k === 7 ? '. /2 b4/2 d5/2 e5/2 g5/2 b5/2 d6/2 e6/2' : t)), { i: K.LEAD, v: 112, acc: 124 });
  for (let b = 24; b < 32; b++) arp(b, fillBar(b) ? 'x-x-x-x-X-X-XXXX' : AG[(b + 1) % 4].replace(/X/g, 'x'));   // under the theme: the arpeggio, not the echo
  ping(32, 36, 'x.xX.x..x.x', { ord: [0, 3, 1, 4, 2], oct: [0, 12, 0, 12, 0, 0, 12] });
  pat(S, 'J2', 32, 36, { tones: (b, h) => tones(S.chordAt(b, h), 60, 5), ord: [0, 3, 1, 4, 2], mask: 'x.xX.x.', vel: [104, 92, 120], i: K.EP, l: [2, 1] });
  // nothing past Paula's top (the glass reaches 105 at its rate here): the grains' octave and the flick an octave down
  for (const e of S.raw.J1) if ((e.i === K.GRAIN && e.ps[0] + 12 > 105) || (e.i === K.PING && e.v >= 116 && e.ps[0] + 12 > 105)) e.ps = e.ps.map(p => p - 12);
  const song = S.done(BARS, 4, [[0, 'Garden', 4], [4, 'Arps', 0], [12, 'Theme', 1], [20, 'Drift', 6], [24, 'Return', 5], [32, 'Bitplane', 3]]);
  song.tracks.J4.mix = 74; song.tracks.J3.mix = 84;   // (the lead and the arpeggio in front of the kit and the bass)
  return { v: 1, av: 2, hw: 'amiga', title: 'Bitplane Garden', author: 'BIT8YTE', copyright: '', chips: {}, master: 96, insts: I, samples: [], pcm: lib, songs: [song] };
}

CS.DEMOS = CS.DEMOS || {};
CS.DEMOS.amiga = [{ id: 'garden', title: 'Bitplane Garden', genre: 'chiptronica', key: 'Am', chip: 'Paula', make: bitplaneGarden }];
})(typeof globalThis !== 'undefined' ? globalThis : this);
