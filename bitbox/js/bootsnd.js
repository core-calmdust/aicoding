/* BITBOX boot jingle — the sound logo every BITBOX game plays under the BITBOX mark as it starts (こあ2 2026-12-13「移植盤と
   含めた各ゲーム、bitboxロゴとサウンドロゴを起動時につけてください」). Plain data, no page needed: the arcade (bitbox/js/bootlogo.js
   adds the instruments to whichever game's bank is in) and the console versions' music tools (famicom/mochi/tools/build-music.js,
   megadrive/mochi/tools/music.js → neogeo) all read this one file, so the jingle is the same tune on every machine.
   The tune follows the picture frame by frame (60 Hz; t16 2 = a sixteenth is 2 frames, a whole note 32):
     f12–40  the cube falls from the top: a whistle that drops two octaves (P2)
     f40     it lands: a heavy kick and a triangle thump that drops
     f44–60  the pill opens out of it to the right: a noise swoosh rising
     f64–88  the letters B i T B O X pop in, one every 4 frames: a plucked D major arpeggio climbing (P1)
     f92     the i's pink dot drops in: a bell ping two octaves up (VRC6) and the pick-up note of the hook
     f96     "BIT-BOX!": the lead lands on D with the VRC6 harmony, the saw bass, a wide fast arpeggio and the crash
     f96–144 the chord rings out (the picture holds, then fades).
   Instrument names start bb_ so they never meet a game's own. */
(function () {
'use strict';
const dec = (n, top) => { const a = []; for (let i = 0; i < n; i++) a.push(Math.max(0, Math.round(top * Math.pow(1 - i / n, 1.25)))); a.push(0); return a; };
const insts = [
  // the falling whistle: a thin pulse whose pitch slides down faster and faster (16 units a semitone)
  { name: 'bb_fall', vol: [11, 12, 12, 11, 11, 11, 10, 10, 10, 10, 9, 9, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 5, 5, 4, 3, 2, 1, 0], duty: [0, 0, 1, 1],
    dutyLoop: 0, pit: [0, 0, -6, -8, -10, -11, -12, -13, -14, -15, -16, -17, -18, -19, -20, -21, -22, -23, -24, -24, -25, -25, -26, -26, -27, -27, -28, -28] },
  // the landing: a triangle that starts four semitones up and drops an octave and more in a few frames
  { name: 'bb_thump', vol: [15, 15, 15, 15, 15, 15, 15, 0], pit: [64, -24, -24, -24, -24, -24, -16] },
  // the swoosh: noise, each step a frame or two
  { name: 'bb_sw', vol: [15, 13, 0] },
  // the letters: a short bright pluck
  { name: 'bb_pl', vol: [15, 13, 11, 9, 8, 7, 6, 5, 4, 3, 3, 2, 2, 1, 1, 0], duty: [1, 2, 2] },
  // the hook's lead: a scoop up into the note, then the duty breathes 50 → 25 → 12.5 → back as it rings away (48 frames)
  { name: 'bb_ld', vol: [12, 15, 15, 14, 14, 13, 13, 13, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 9, 9, 9, 9, 8, 8, 8, 8, 7, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 1, 1, 1, 0],
    duty: [2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 1, 1, 1, 0, 0, 0, 1, 1, 1], dutyLoop: 6, pit: [-20, 8, 6, 4, 2] },
  // the pick-up note
  { name: 'bb_up', vol: [14, 15, 14, 13, 12, 11, 10, 0], duty: [2, 1] },
  // the dot's ping (VRC6 pulse, duty in sixteenths)
  { name: 'bb_bell', vol: [15, 14, 12, 11, 10, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0], duty: [1] },
  // the harmony under the hook (VRC6 pulse)
  { name: 'bb_vh', vol: dec(46, 12), duty: [3, 3, 3, 5, 5, 5, 7, 7, 7, 5, 5, 5], dutyLoop: 0 },
  // the saw bass under the chord
  { name: 'bb_saw', vol: dec(48, 13) },
  // the chord: a wide fast arpeggio, two steps a frame (root fifth octave tenth twelfth double octave)
  { name: 'bb_fw', vol: dec(48, 11), arp: [0, 7, 12, 16, 19, 24], arpLoop: 0, arpX: 2, duty: [2, 2, 1] },
  // the triangle bass (no volume: cut by the gate)
  { name: 'bb_tb', vol: [15] },
  // noise: the letters' ticks, the snare's rattle, the crash
  { name: 'bb_hat', vol: [9, 5, 3, 1, 0] },
  { name: 'bb_sn', vol: [15, 13, 11, 9, 7, 5, 3, 1, 0] },
  { name: 'bb_cr', vol: [14, 13, 12, 11, 11, 10, 10, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0] },
];
// rests to a frame: r1 32 · r2 16 · r4 8 · r8 4 · r16 2 · r32 1
const song = {
  t16: 2, loop: false,
  P2: 'r4 r8 @bb_fall v12 o6 a2^4^8 r1 r2 r4 @bb_fw v10 =62 1^2',
  T: 'r1 r4 @bb_thump o3 d8 r1 r2 r8 @bb_tb q6 o2 d1^2',
  N: 'r1 r4 r8 @bb_sw v8 #12 16 v9 #11 16 v10 #10 16 v10 #9 16 v9 #8 16 v8 #7 16 v6 #6 16 v4 #5 16 r8 @bb_hat v7 #0 8 #0 8 #0 8 #0 8 #0 8 #0 8 r8 @bb_sn v12 #6 16 #6 16 @bb_cr v13 #3 1',
  // DPCM (the drum samples of bitbox/js/chip.js: 0 kick, 1 snare) — the landing, the flam before the hook, the hook
  D: 'r1 r4 =0 8 r1 r2 =1 16 =1 16 =0 2',
  P1: 'r1 r1 @bb_pl v12 o5 d8 f+8 a8 o6 d8 f+8 a8 r8 @bb_up v14 o5 a8 @bb_ld v15 ~2,5 o6 d1^2',
  V1: 'r1 r1 r2 r4 r8 @bb_bell v14 o7 d2',
  V2: 'r1 r1 r2 r4 r8 @bb_vh v8 o5 e8 v12 f+1^2',
  S: 'r1 r1 r1 @bb_saw v12 o3 d1^2',
};
const BOOTSND = { insts, song, len: 150 };
if (typeof window !== 'undefined') window.BB_BOOTSND = BOOTSND;
if (typeof module !== 'undefined') module.exports = BOOTSND;
})();
