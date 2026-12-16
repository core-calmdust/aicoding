/* BIT8YTE — the demo of the SFC / SNES (CS.DEMOS.sfc): electronica in the line of Saitone and toriena (こあ 2026-12-16),
   like the other machines' demos, on the S-DSP's eight sample voices and its echo — the machine's own sound: short
   sampled instruments played from the sound RAM, a drum kit of samples, and the echo (its delay, feedback and FIR filter)
   that every song of the machine leaned on.
     SFC  GLASS ATRIUM  chiptronica, F minor, ≈ 129 BPM: glass pings high up that stutter (the volume let go and taken
                        again inside a note), an octave-jumping synth bass, chopped electric piano and choir in the gaps,
                        pumped strings under the theme, a grain that flips its octave every frame, a sampled kit, and the
                        echo (its delay 192 ms, the soft FIR) — the samples and the echo within the 64 KB of sound RAM.
   Written with the tools of js/core/demos.js (CS.demoSong, CS.demoCell) and demos-fc.js (CS.demoPat). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const Song = CS.demoSong, chordOf = CS.demoChord, pat = CS.demoPat, tones = CS.demoTones, cellLine = CS.demoCell;
function eset(list) { const I = [], K = {}; for (const [key, o] of list) { K[key] = I.length; I.push(Object.assign({ kind: 'brr', color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); } return { I, K }; }
const vib = (wait, depth) => { const d = depth || 1, c = [2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2].map(x => x * d); return M(Array(wait).fill(0).concat(c), wait); };
// the chord's colour over its root at or above lo: its 3rd, its 7th (a 6th chord's 6th; a sus or a triad a flat 7th), its 9th
const colour = (S, b, h, lo) => { const c = chordOf(S.chordAt(b, h)); let r = c.pc; while (r < lo) r += 12; const sev = c.iv[3] != null && c.iv[3] < 12 ? c.iv[3] : 10; return [r + c.iv[1], r + sev, r + 14]; };

/* =====================================================================================================================
   SFC 1. GLASS ATRIUM — chiptronica, F minor, straight 16ths at ≈ 129 BPM (7 frames a 16th), stereo.
   D1 pings, the lead, grains · D2 plucks, the lead's echo, a choir stutter · D3 / D4 the chord's 3rd and 7th: chopped
   electric piano, pumped strings, choir · D5 the synth bass · D6 the octave grain, a noise rise · D7 the kick, snare,
   clap and rim · D8 hats, shaker and toms.
   ===================================================================================================================== */
function glassAtrium() {
  const lib = CS.sfcKit(), at = k => lib.findIndex(e => e.kit === k);
  const P = o => Object.assign({}, CS.SPC_DEF, o);
  const V = (s, o) => Ly(Object.assign({ spc: P(s), vol: M([15]) }, o || {}));
  const STUT = [15, 15, 15, 0, 12, 12, 0, 9, 9, 0, 6, 0, 0];
  const { I, K } = eset([
    ['LEAD', { name: 'Lead', layers: [V({ smp: at('sfc_p25'), a: 15, d: 6, sl: 5, sr: 0, rel: 18 }, { pit: vib(16, 1) }),
      Ly({ from: 116, name: 'Accent', spc: P({ smp: at('sfc_p25'), a: 15, d: 5, sl: 6, sr: 0, rel: 18 }), vol: M([15]), pit: vib(14, 1) })] }],
    ['ECHO', { name: 'Echo', layers: [V({ smp: at('sfc_p12'), a: 13, d: 5, sl: 4, sr: 8, rel: 19 }, { pit: vib(16, 1) })] }],
    // the ping: a glass pluck whose volume is let go and taken again inside the note (a stutter); a flick an octave up on the accent
    ['PING', { name: 'Stutter ping', layers: [V({ smp: at('sfc_gls'), a: 15, d: 2, sl: 2, sr: 17, rel: 22 }, { vol: M(STUT) }),
      Ly({ from: 116, name: 'Flick', spc: P({ smp: at('sfc_gls'), a: 15, d: 2, sl: 2, sr: 17, rel: 22 }), vol: M(STUT), arp: M([12, 12, 0]) })] }],
    // the grain: a glass tick that flips an octave every frame
    ['GRAIN', { name: 'Octave grain', layers: [V({ smp: at('sfc_gls'), a: 15, d: 3, sl: 1, sr: 21, rel: 24 }, { arp: M([0, 12], 0) })] }],
    ['PLUCK', { name: 'Pluck', layers: [V({ smp: at('sfc_plk'), a: 15, d: 3, sl: 2, sr: 16, rel: 21 })] }],
    // chopped keys: the electric piano short; on the accent its volume stutters
    ['EP', { name: 'E.Piano chop', layers: [V({ smp: at('sfc_ep'), a: 15, d: 4, sl: 3, sr: 14, rel: 20 }),
      Ly({ from: 116, name: 'Stutter', spc: P({ smp: at('sfc_ep'), a: 15, d: 4, sl: 4, sr: 12, rel: 20 }), vol: M([15, 15, 0, 15, 13, 0, 11, 0, 9, 0, 0]) })] }],
    // pumped strings: taken again each beat, their swell cut short (the sidechain of the genre)
    ['STR', { name: 'Pump strings', layers: [V({ smp: at('sfc_str'), a: 13, d: 6, sl: 6, sr: 9, rel: 21 }, { vol: M([5, 8, 10, 12, 13, 14, 15]) })] }],
    ['VOX', { name: 'Choir chop', layers: [V({ smp: at('sfc_vox'), a: 13, d: 5, sl: 5, sr: 12, rel: 21 }, { pit: vib(10, 1) }),
      Ly({ from: 116, name: 'Stutter', spc: P({ smp: at('sfc_vox'), a: 14, d: 5, sl: 6, sr: 10, rel: 21 }), vol: M(STUT) })] }],
    ['BASS', { name: 'Synth bass', layers: [V({ smp: at('sfc_bas'), a: 15, d: 5, sl: 4, sr: 14, rel: 23, echo: 0 }),
      Ly({ from: 116, name: 'Blip', spc: P({ smp: at('sfc_bas'), a: 15, d: 5, sl: 5, sr: 13, rel: 23, echo: 0 }), vol: M([15]), arp: M([12, 0]) })] }],
    ['KIT', { name: 'Drum kit', layers: [V({ smp: at('kick'), kit: 1, a: 15, d: 7, sl: 7, sr: 0, echo: 0 })] }],
    ['KITE', { name: 'Kit (echo)', layers: [V({ smp: at('kick'), kit: 1, a: 15, d: 7, sl: 7, sr: 0, echo: 1 })] }],
    ['RISE', { name: 'Noise rise', layers: [V({ noi: 1, a: 15, d: 4, sl: 2, sr: 20, rel: 24 }, { vol: M([8, 11, 13, 15]) })] }],
  ]);
  const S = Song({ name: 'atrium', title: 'Glass Atrium', t16: 7 });
  const PR = 'Fm9 | Dbmaj7 | Abmaj7 | Eb6 | Fm9 | Dbmaj7 | Bbm9 | Csus4 C7';
  S.chords(`Fm9 | Fm9 | Dbmaj7 | Csus4 C7 | ${PR} | ${PR} | Dbmaj7 | Dbmaj7 | Bbm9 | Csus4 C7 | ${PR} | Fm9 | Dbmaj7 | Abmaj7 | Eb6 | Bbm9 | Dbmaj7 | Csus4 | C7`);
  const BARS = 40, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  const fillBar = b => b === 11 || b === 19 || b === 31 || b === 39;
  const add = (id, t, p, v, i, l, pan) => S.add(id, t, { s: 0, l: l || 1, ps: [p], v, slur: false, port: 0, gate: 1, pan: pan == null ? null : pan }, { i });
  // ---- D7 / D8: the kit (a note picks the sample: 36 the library's first) ----
  const KN = { K: 36, S: 38, C: 39, r: 40, h: 41, o: 42, s: 43 };   // (the punch and the toms left out: their RAM is the echo's)
  const kit = (id, b, grid, o) => {
    const g = grid.replace(/\s+/g, ''); o = o || {};
    for (let k = 0; k < g.length; k++) {
      const c = g[k]; if (!(c in KN) && c !== 'y') continue;
      if (c === 'y') { for (const h of [0, 0.5]) S.add(id, b * 16 + k + h, { s: 0, l: 0.5, ps: [KN.h], v: h ? 80 : 108, slur: false, port: 0, gate: 1, pan: null }, { i: K.KIT }); continue; }
      const v = { K: 116, S: 104, C: 102, r: 88, h: 100, o: 108, s: 92 }[c];
      add(id, b * 16 + k, KN[c], k % 4 ? v * 0.9 : v, o.i != null ? o.i : K.KIT);
    }
  };
  const D7 = ['K...S..KK.K.S..r', 'K..rS..K..K.S.Kr', 'K...S..KK.K.S.r.', 'K..rS.K.K.K.S..K'];
  const D7C = ['K...C..KK.K.C..r', 'K..rC..K..K.C.Kr', 'K...C..KK.K.C.r.', 'K..rC.K.K.K.C.KK'];
  const D8 = ['h.h.h.hoh.h.h.hs', 'hshsh.hohshsh.ho', 'h.hyh.hoh.hsh.ho', 'hshsh.hoh.hyhsho'];
  kit('D7', 0, 'r.......r.....r.', { i: K.KITE }); kit('D7', 1, 'r.....r.r.....r.', { i: K.KITE });
  kit('D7', 2, 'K.......r.....r.'); kit('D7', 3, 'K.....r.K.r.SSSS');
  kit('D8', 0, 's.s.s.s.s.s.s.ss'); kit('D8', 1, 's.s.s.s.s.s.s.ss'); kit('D8', 2, 'h.s.h.s.h.s.h.so'); kit('D8', 3, 'h.s.h.s.h.s.hyhy');
  for (let b = 4; b < BARS; b++) {
    const s = sec(b);
    if (s === 3) {   // the Drift: the rim and the clap in the echo, the kick back in its last bar
      kit('D7', b, b === 23 ? 'K...K...K.K.KCCC' : 'r.....C.r.....C.', { i: b === 23 ? K.KIT : K.KITE });
      kit('D8', b, b === 23 ? 's.s.s.s.ssssssss' : '..s...s...s...s.');
      continue;
    }
    const grid = s === 4 || s === 5 ? D7C : D7;
    kit('D7', b, fillBar(b) ? 'K...S..KK.S.SSSS' : grid[b % 4]);
    kit('D8', b, fillBar(b) ? 'h.h.h.hoyhyhsoso' : s === 2 ? D8[(b % 2) * 2 + 1] : D8[b % 4]);
  }
  // ---- D5: the synth bass, jumping octaves. R root · O octave · F fifth · B flat 7th · N the next chord's root · - held ----
  const root = (b, h) => { let r = chordOf(S.chordAt(b, h)).pc; while (r < 29) r += 12; while (r >= 41) r -= 12; return r; };
  const bass = (b, grid, o) => {
    const g = grid.replace(/\s+/g, ''); o = o || {};
    for (let k = 0; k < 16; k++) {
      const c = g[k]; if (c === '.' || c === '-') continue;
      let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
      const h = k >= 8, r = root(b, h), n = h || (S.ch[b] || []).length < 2 ? root(b + 1, false) : root(b, true);
      const p = { R: r, O: r + 12, F: r + 7, B: r + 10, N: n }[c.toUpperCase()]; if (p == null) continue;
      add('D5', b * 16 + k, p, c === c.toLowerCase() ? (o.v || 100) : (o.acc || 120), K.BASS, l);
    }
  };
  const BS = ['R.O.r.oRr.O.f.oR', 'R.o.R.O.r.OrF.oN', 'R.O.r.oRr.OBr.oO', 'R.o.R.OrR.O.f.oN'];
  bass(2, 'R-......R-...O..'); bass(3, 'R-..O...R-..O.oN');
  for (let b = 4; b < BARS; b++) {
    const s = sec(b);
    if (s === 3) { bass(b, b === 23 ? 'R.......R...R.oN' : 'R-......r-......', { v: 92 }); continue; }
    bass(b, fillBar(b) ? 'R.O.r.oRO.o.O.oN' : BS[b % 4]);
  }
  // ---- D3 / D4: the chord's 3rd and 7th. x hit · X stutter (the accent) · - held ----
  const two = (b, grid, inst, o) => {
    const g = grid.replace(/\s+/g, ''); o = o || {};
    for (let k = 0; k < 16; k++) {
      const c = g[k]; if (c !== 'x' && c !== 'X') continue;
      let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
      const t = colour(S, b, k >= 8, o.lo || 58), v = c === 'X' ? 120 : (o.v || 100);
      add('D3', b * 16 + k, t[0], v, inst, l); add('D4', b * 16 + k, t[o.top ? 2 : 1], v * 0.94, inst, l);
    }
  };
  const EPG = ['x-.x-.x.-x.x-.X-', '.x-.x-.xx-.x-.x.', 'x-.x-.x.-x.X--..', '.x-.x-.xx-.x-.X-'];
  two(0, 'x-------x-------', K.EP, { v: 92 }); two(1, 'x-----x-----x---', K.EP, { v: 92 }); two(2, 'x-.x-.x.x-.x-.x.', K.EP); two(3, 'x-.x-.x.X--.X---', K.EP);
  for (let b = 4; b < BARS; b++) {
    const s = sec(b);
    if (s === 1) two(b, EPG[b % 4], K.EP);
    else if (s === 2) two(b, fillBar(b) ? 'x---x---x-x-XXXX' : 'x---x---x---x---', K.STR, { v: 96 });   // under the theme: pumped strings
    else if (s === 3) two(b, b === 23 ? 'X---X---X-X-X-X-' : 'x-----X-----x-X-', K.VOX, { lo: 60, top: 1 });
    else if (s === 4) two(b, EPG[(b + 1) % 4], K.EP, { top: b % 2 });
    else two(b, fillBar(b) ? 'x---x---x-x-XXXX' : 'x---x---x---x---', K.STR, { v: 100, top: 1 });
  }
  // ---- D1: pings in cycles of 11, the lead in the Theme and the Return, glass grains in the Drift ----
  const ping = (a, b, mask, o) => pat(S, 'D1', a, b, Object.assign({ tones: (bar, h) => tones(S.chordAt(bar, h), 67, 6), ord: [0, 2, 4, 1, 3], oct: [0, 12, 0, 0, 12, 0], mask, vel: [100, 90, 112], i: K.PING, l: [1, 2, 1] }, o || {}));
  ping(0, 4, 'x.....x...x.....', { ord: [0, 2, 1, 3], oct: null, l: [2] });
  ping(4, 12, 'x.xX.x..x.x');
  const LD = ['c5/2 eb5/2 g5/4 ab5/1 g5/1 eb5/2 c5/4', '. /2 f5/2 ab5/2 c6/2 ab5/6 f5/2', 'eb5/2 g5/2 c6/4 bb5/1 c6/1 g5/2 eb5/4', '. /2 g5/2 bb5/2 eb6/2 c6/6 bb5/2',
    'ab5/2 c6/2 eb6/4 f6/1 eb6/1 c6/2 g5/4', '. /2 ab5/2 f5/2 db5/2 c5/6 f5/2', 'db5/2 f5/2 ab5/4 bb5/1 ab5/1 f5/2 c5/4', '. /2 g5/2 f5/2 c5/2 e5/6 g5/2'];
  S.bars('D1', 12, LD, { i: K.LEAD, v: 112, acc: 122 });
  cellLine(S, 'D1', 20, 24, 'x..x.x.', ['9', 'R+', '5+', '3+'], { lo: 62, i: K.GRAIN, v: 96, acc: 116, pan: k => (k % 2 ? 50 : -50) });
  S.bars('D1', 24, LD.map((t, k) => (k === 7 ? '. /2 g5/2 f5/2 c5/2 e5/2 g5/2 bb5/2 c6/2' : t)), { i: K.LEAD, v: 112, acc: 124 });
  ping(32, 40, 'x.xX.x..x.x', { ord: [0, 3, 1, 4, 2], oct: [0, 12, 0, 12, 0, 0, 12] });
  // ---- D2: plucks (cycles of 5 against the bar), the lead's echo two 16ths behind, a choir stutter in the Drift ----
  pat(S, 'D2', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 62, 5), ord: [0, 2, 4, 1, 3, 2], mask: 'x.x.X', vel: [98, 88, 104, 92], i: K.PLUCK, l: [2, 1, 2] });
  S.echo('D1', 'D2', 12, 20, 3, { vs: 0.78, i: K.ECHO });
  pat(S, 'D2', 20, 24, { tones: (b, h) => tones(S.chordAt(b, h), 65, 4), ord: [0, 2, 1, 3], mask: 'X.......x...X...', vel: [118, 100], i: K.VOX, l: [4] });
  S.echo('D1', 'D2', 24, 32, 3, { vs: 0.8, i: K.ECHO });
  pat(S, 'D2', 32, 40, { tones: (b, h) => tones(S.chordAt(b, h), 62, 5), ord: [0, 3, 1, 4, 2], mask: 'x.xX.x.', vel: [100, 88, 108], i: K.PLUCK, l: [2, 1] });
  // ---- D6: the octave grain in cycles of 7 (fewer under the theme), a noise rise before the Return ----
  const grain = (a, b, mask, vel) => pat(S, 'D6', a, b, { tones: (bar, h) => tones(S.chordAt(bar, h), 76, 5), ord: [4, 2, 0, 3, 1], mask, vel, i: K.GRAIN, l: [1] });
  grain(4, 12, '..x..x.', [92, 80, 100]);
  grain(12, 20, '......x.....x...', [84, 76]);
  for (let k = 0; k < 16; k++) add('D6', 23 * 16 + k, 48 + k * 2, 52 + k * 4, K.RISE);
  grain(24, 32, '.x..x..', [90, 78, 98]);
  grain(32, 40, '..x.x..x.', [96, 84, 104]);
  const song = S.done(BARS, 4, [[0, 'Atrium', 4], [4, 'Grain', 0], [12, 'Theme', 1], [20, 'Drift', 6], [24, 'Return', 5], [32, 'Prism', 3]],
    { D2: 35, D3: -45, D4: 45, D6: -30, D8: 20 });
  song.dspEcho = { on: 1, edl: 12, efb: 72, evl: 40, evr: 46, fir: CS.FIR_PRESETS.crisp.slice() };
  return { v: 1, av: 2, hw: 'sfc', title: 'Glass Atrium', author: 'BIT8YTE', copyright: '', chips: {}, master: 100, insts: I, samples: [], pcm: lib, songs: [song] };
}

CS.DEMOS = CS.DEMOS || {};
CS.DEMOS.sfc = [{ id: 'atrium', title: 'Glass Atrium', genre: 'chiptronica', key: 'Fm', chip: 'S-DSP', make: glassAtrium }];
})(typeof globalThis !== 'undefined' ? globalThis : this);
