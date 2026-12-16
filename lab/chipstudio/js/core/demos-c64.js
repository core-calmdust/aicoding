/* BIT8YTE — the demo of the C64 (CS.DEMOS.c64): electronica in the line of Saitone and toriena (こあ 2026-12-16), like the
   other machines' demos, on the SID's three voices only — so, as the C64's own musicians did, a voice plays several
   parts by turns: the drums cut into the bass line (the kick and the snare a 16th each, the wave table: noise, then a
   falling pulse or triangle), the hats into the chords' gaps, the lead's echo into the second voice when the chords
   rest. Chords are spun at 60 Hz on one voice, the pulse width swept, the filter swept by the bass and the pad.
     C64  PAPER SATELLITE  chiptronica, D minor, ≈ 129 BPM: pings high up that stutter (the gate let go and taken again),
                           a filter bass jumping octaves with the drums in its gaps, 60 Hz chords with hats between,
                           a pulse-swept lead with its echo, a resonant pad in the drift.
   Written with the tools of js/core/demos.js (CS.demoSong, CS.demoCell) and demos-fc.js (CS.demoPat). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const Song = CS.demoSong, chordOf = CS.demoChord, pat = CS.demoPat, tones = CS.demoTones, cellLine = CS.demoCell;
function eset(list) { const I = [], K = {}; for (const [key, o] of list) { K[key] = I.length; I.push(Object.assign({ color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); } return { I, K }; }
const vib = (wait, depth) => { const d = depth || 1, c = [2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2].map(x => x * d); return M(Array(wait).fill(0).concat(c), wait); };
const sid = o => Object.assign({}, CS.SID_DEF, o);
const V = (s, o) => Ly(Object.assign({ sid: sid(s), vol: M([15]) }, o || {}));
// the chord's colour over its root at or above lo: its 3rd, its 7th (a 6th chord's 6th; a sus or a triad a flat 7th), its 9th
const colour = (S, b, h, lo) => { const c = chordOf(S.chordAt(b, h)); let r = c.pc; while (r < lo) r += 12; const sev = c.iv[3] != null && c.iv[3] < 12 ? c.iv[3] : 10; return [r + c.iv[1], r + sev, r + 14]; };

/* =====================================================================================================================
   C64 1. PAPER SATELLITE — chiptronica, D minor, straight 16ths at ≈ 129 BPM (7 frames a 16th), mono.
   C1 pings, then the lead · C2 60 Hz chords with the hats in their gaps, the lead's echo in the Return · C3 the filter
   bass with the kick and the snare cut into it, a resonant pad in the Drift.
   ===================================================================================================================== */
function paperSatellite() {
  const { I, K } = eset([
    ['LEAD', { kind: 'sid', name: 'Lead', layers: [V({ w: 4, a: 0, d: 8, s: 11, r: 6, pw: 1500, pwd: 800, pws: 90 }, { pit: vib(16, 1) }), Ly({ from: 116, name: 'Accent', sid: sid({ w: 4, a: 0, d: 8, s: 13, r: 6, pw: 1500, pwd: 800, pws: 90 }), vol: M([15]), arp: M([12, 0]), pit: vib(14, 1) })] }],
    ['ECHO', { kind: 'sid', name: 'Echo', layers: [V({ w: 4, a: 2, d: 8, s: 7, r: 6, pw: 2600, pwd: 500, pws: 70 }, { pit: vib(16, 1) })] }],
    // the ping: a short pulse pluck whose gate is let go and taken again (a stutter), a flick an octave up on the accent
    ['PING', { kind: 'sid', name: 'Stutter ping', layers: [V({ w: 4, a: 0, d: 5, s: 6, r: 4, pw: 700 }, { vol: M([15, 15, 15, 0, 15, 15, 0, 15, 0, 0]) }), Ly({ from: 116, name: 'Flick', sid: sid({ w: 4, a: 0, d: 5, s: 6, r: 4, pw: 700 }), vol: M([15, 15, 15, 0, 15, 15, 0, 15, 0, 0]), arp: M([12, 12, 0]) })] }],
    ['GLASS', { kind: 'sid', name: 'Glass', layers: [V({ w: 1, a: 0, d: 6, s: 0, r: 6 }, { duty: M([4, 1]) })] }],
    // the 60 Hz chord: the pulse swept; on the accent the gate stutters
    ['CHORD', { kind: 'sid', name: '60 Hz chord', layers: [V({ w: 4, a: 0, d: 7, s: 8, r: 4, pw: 1100, pwd: 600, pws: 120 }, { cspd: 1, cdir: 2 }), Ly({ from: 116, name: 'Stutter', sid: sid({ w: 4, a: 0, d: 5, s: 11, r: 2, pw: 1100, pwd: 600, pws: 120 }), vol: M([15, 15, 0, 15, 15, 0, 15, 0, 15, 0, 0]), cspd: 1, cdir: 2 })] }],
    ['HAT', { kind: 'sid', name: 'Hat', layers: [V({ w: 8, a: 0, d: 3, s: 0, r: 0 }, { arp: M([48]) }), Ly({ from: 112, name: 'Open', sid: sid({ w: 8, a: 0, d: 6, s: 0, r: 0 }), vol: M([15]), arp: M([48]) })] }],
    ['BASS', { kind: 'sid', name: 'Filter bass', layers: [V({ w: 2, a: 0, d: 8, s: 8, r: 2, flt: 1, fmode: 1, fc: 520, fcs: -10, res: 11 }), Ly({ from: 116, name: 'Open', sid: sid({ w: 2, a: 0, d: 8, s: 9, r: 2, flt: 1, fmode: 1, fc: 900, fcs: -22, res: 13 }), vol: M([15]) })] }],
    ['KICK', { kind: 'sid', name: 'Kick', layers: [V({ w: 4, a: 0, d: 7, s: 0, r: 0, pw: 2048 }, { duty: M([8, 4]), arp: M([24, 0, -5, -9, -12, -14, -16, -18], -1) })] }],
    ['SNARE', { kind: 'sid', name: 'Snare', layers: [V({ w: 8, a: 0, d: 8, s: 0, r: 0 }, { duty: M([8, 4, 8]), arp: M([24, 6, 30]) })] }],
    ['PAD', { kind: 'sid', name: 'Resonant pad', layers: [V({ w: 2, a: 8, d: 8, s: 12, r: 7, flt: 1, fmode: 1, fc: 160, fcs: 4, res: 12 }, { pit: vib(24, 1) })] }],
    ['RISE', { kind: 'sid', name: 'Noise rise', layers: [V({ w: 8, a: 0, d: 4, s: 0, r: 0 }, { arp: M([30]) })] }],
  ]);
  const S = Song({ name: 'paper', title: 'Paper Satellite', t16: 7 });
  const P = 'Dm9 | Bbmaj7 | Fmaj7 | C6 | Dm9 | Bbmaj7 | Gm9 | Asus4 A7';
  S.chords(`Dm9 | Dm9 | Bbmaj7 | Asus4 A7 | ${P} | ${P} | Bbmaj7 | Bbmaj7 | Gm9 | Asus4 A7 | ${P} | Dm9 | Bbmaj7 | Fmaj7 | C6 | Gm9 | Bbmaj7 | Asus4 | A7`);
  const BARS = 40, sec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 20 ? 2 : b < 24 ? 3 : b < 32 ? 4 : 5);
  const fillBar = b => b === 11 || b === 19 || b === 31 || b === 39;
  const add = (id, at, p, v, i, l) => S.add(id, at, { s: 0, l: l || 1, ps: [p], v, slur: false, port: 0, gate: 1, pan: null }, { i });
  // ---- C3: the bass with the drums cut into it. K kick · S snare · R root · O octave · F fifth · B flat 7th · N the
  // next chord's root · - held ----
  const root = (b, h) => { let r = chordOf(S.chordAt(b, h)).pc; while (r < 26) r += 12; while (r >= 38) r -= 12; return r; };
  const bd = (b, grid, o) => {
    const g = grid.replace(/\s+/g, ''); o = o || {};
    for (let k = 0; k < 16; k++) {
      const c = g[k]; if (c === '.' || c === '-') continue;
      if (c === 'K') { add('C3', b * 16 + k, 36, 120, K.KICK); continue; }
      if (c === 'S') { add('C3', b * 16 + k, 48, 116, K.SNARE); continue; }
      let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
      const h = k >= 8, r = root(b, h), n = h || (S.ch[b] || []).length < 2 ? root(b + 1, false) : root(b, true);
      const p = { R: r, O: r + 12, F: r + 7, B: r + 10, N: n }[c.toUpperCase()]; if (p == null) continue;
      add('C3', b * 16 + k, p, c === c.toLowerCase() ? (o.v || 100) : (o.acc || 120), K.BASS, l);
    }
  };
  const BD = ['K.O-S.RoK.ROS.FO', 'K.O-S.RoK.RBS.ON', 'K.ROS.O-K.ORS.Fn', 'K.O-S.RoKOR.S.ON'];
  bd(2, 'R---------------'); bd(3, 'R-------R---O-RN');
  for (let b = 4; b < BARS; b++) {
    const s = sec(b);
    if (s === 3) continue;   // (the Drift: the pad has the voice)
    bd(b, fillBar(b) ? 'K.O-S.RoK.S.SSSS' : (b === 4 || b === 12 || b === 24 || b === 32) ? 'K.O-S.RoK.ROS.FO' : BD[b % 4]);
  }
  // the Drift: the resonant pad, its filter opening; the drums come back in its last bar
  for (let b = 20; b < 23; b++) add('C3', b * 16, colour(S, b, false, 50)[0] - 12, 104, K.PAD, 16);
  bd(23, 'K...K...K.K.KSSS');
  // ---- C2: the 60 Hz chords (x hit, X stutter, - held) with the hats (h, H open) in their gaps ----
  const ch2 = (b, grid, v) => {
    const g = grid.replace(/\s+/g, '');
    for (let k = 0; k < 16; k++) {
      const c = g[k];
      if (c === 'h' || c === 'H') { add('C2', b * 16 + k, 60, c === 'H' ? 118 : 90, K.HAT); continue; }
      if (c !== 'x' && c !== 'X') continue;
      let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
      S.add('C2', b * 16 + k, { s: 0, l, ps: colour(S, b, k >= 8, 62), v: c === 'X' ? 120 : (v || 100), slur: false, port: 0, gate: 1, pan: null }, { i: K.CHORD });
    }
  };
  const C2 = ['x-hx-hHhx-hx-hHh', 'x-hx-hHhX--hx-hH', 'hhx-hx-HhhX--hHh', 'x-hx-hHhx-hhX---'];
  ch2(0, 'x-------x-------', 96); ch2(1, 'x-------x---x---', 96); ch2(2, 'x---h-h-x---h-hh'); ch2(3, 'x---h-H-x-h-hhHh');
  for (let b = 4; b < BARS; b++) {
    const s = sec(b);
    if (s === 4) continue;   // (the Return: the echo has the voice)
    if (s === 3) { ch2(b, b === 23 ? 'X--hX--hX-hhHhHH' : 'x-------h---h---'); continue; }
    if (s === 2) { ch2(b, b % 2 ? 'h-h-x---h-hHx---' : 'x---h-hHh-h-x-hH'); continue; }   // (under the lead: fewer)
    ch2(b, fillBar(b) ? 'x-hx-hHhhhhhHHHH' : C2[b % 4]);
  }
  // ---- C1: pings (stuttering) in cycles of 11 slots; glass in the Drift; the lead in the Bloom and the Return ----
  pat(S, 'C1', 0, 4, { tones: (b, h) => tones(S.chordAt(b, h), 81, 4), ord: [0, 2, 1, 3], mask: 'x.....x...x.....', vel: [100, 92, 118], i: K.PING, l: [2] });
  pat(S, 'C1', 4, 12, { tones: (b, h) => tones(S.chordAt(b, h), 79, 6), ord: [0, 2, 4, 1, 3], oct: [0, 12, 0, 0, 12, 0], mask: 'x.xX.x..x.x', vel: [100, 92, 110], i: K.PING, l: [1, 2, 1] });
  cellLine(S, 'C1', 20, 23, 'x..x.x.', ['9', 'R+', '5+', '3+'], { lo: 74, i: K.GLASS, v: 100, acc: 118 });
  for (let k = 0; k < 16; k++) add('C1', 23 * 16 + k, 50 + k * 2, 60 + k * 4, K.RISE);
  pat(S, 'C1', 32, 40, { tones: (b, h) => tones(S.chordAt(b, h), 79, 6), ord: [0, 2, 4, 1, 3], oct: [0, 12, 0, 0, 12, 0], mask: 'x.xX.x..x.x', vel: [100, 92, 110], i: K.PING, l: [1, 2, 1] });
  // the lead: long notes on chord tones, quick turns between
  const LD = ['a5/2 c6/2 e6/4 f6/1 e6/1 c6/2 a5/4', '. /2 d6/2 f6/2 a6/2 f6/6 e6/2', 'c6/2 e6/2 g6/4 a6/1 g6/1 e6/2 c6/4', '. /2 e6/2 g6/2 c7/2 a6/6 g6/2',
    'f6/2 a6/2 c7/4 d7/1 c7/1 a6/2 e6/4', '. /2 f6/2 d6/2 bb5/2 a5/6 d6/2', 'bb5/2 d6/2 f6/4 g6/1 f6/1 d6/2 a5/4', '. /2 e6/2 d6/2 a5/2 c#6/6 e6/2'];
  S.bars('C1', 12, LD, { i: K.LEAD, v: 108, acc: 120 });
  S.bars('C1', 24, LD.map((t, k) => (k === 7 ? '. /2 e6/2 d6/2 a5/2 c#6/2 e6/2 g6/2 a6/2' : t)), { i: K.LEAD, v: 110, acc: 122 });
  // the echo on C2 in the Return, three 16ths behind
  S.echo('C1', 'C2', 24, 32, 3, { vs: 0.8, i: K.ECHO });
  const song = S.done(BARS, 4, [[0, 'Launch', 4], [4, 'Orbit', 0], [12, 'Signal', 1], [20, 'Drift', 6], [24, 'Return', 5], [32, 'Paper', 3]]);
  return { v: 1, av: 2, hw: 'c64', title: 'Paper Satellite', author: 'BIT8YTE', copyright: '', chips: { SID: '8580' }, master: 125, insts: I, samples: [], songs: [song] };
}

CS.DEMOS = CS.DEMOS || {};
CS.DEMOS.c64 = [{ id: 'paper', title: 'Paper Satellite', genre: 'chiptronica', key: 'Dm', chip: 'SID', make: paperSatellite }];
})(typeof globalThis !== 'undefined' ? globalThis : this);
