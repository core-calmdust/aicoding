/* BIT8YTE — the sequencer. Once a frame (the NSF play call, 16639 µs) it steps every channel's note, instrument
   macros (volume · arpeggio · pitch · duty, with loop and release points), vibrato and portamento, and turns the result
   into register writes for the chips. The page plays those writes through the emulators (render.js); the NSF export
   stores the very same writes and a 6502 player replays them (io/nsf.js), so what is heard while editing is the NSF.
   The note / macro semantics are BITBOX's (bitbox/js/chip-worklet.js frame()), so a BITBOX song imported here plays
   exactly as in the game: pitch macro and vibrato in 1/16 semitones, gate in frames, slur, slide speed in 1/16 st a frame.
   What this adds: an instrument holds articulation layers chosen by the note's velocity (each layer its own macros),
   and the velocity sets the note's volume through the layer's curve. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const CPU = 1789773;
CS.CPU = CPU;
CS.FRAME = CPU * 16639 / 1e6;   // CPU cycles a frame (NSF NTSC play rate)
CS.FPS = 1e6 / 16639;

/* ---------------- channels ---------------- */
// kind: what the channel's voice is; the instrument editor shows the macros that kind has
const CH = [
  { id: 'P1', chip: '2A03', kind: 'pulse', base: 0x4000, short: 'PU1' },
  { id: 'P2', chip: '2A03', kind: 'pulse', base: 0x4004, short: 'PU2' },
  { id: 'TRI', chip: '2A03', kind: 'tri', short: 'TRI' },
  { id: 'NOI', chip: '2A03', kind: 'noise', short: 'NOI' },
  { id: 'DPCM', chip: '2A03', kind: 'dpcm', short: 'DMC' },
  { id: 'V1', chip: 'VRC6', kind: 'vpulse', base: 0x9000, short: 'VP1' },
  { id: 'V2', chip: 'VRC6', kind: 'vpulse', base: 0xA000, short: 'VP2' },
  { id: 'SAW', chip: 'VRC6', kind: 'saw', short: 'SAW' },
];
for (let i = 0; i < 6; i++) CH.push({ id: 'F' + (i + 1), chip: 'VRC7', kind: 'fm', idx: i, short: 'FM' + (i + 1) });
CH.push({ id: 'FDS', chip: 'FDS', kind: 'fds', short: 'FDS' });
CH.push({ id: 'M1', chip: 'MMC5', kind: 'mpulse', base: 0x5000, short: 'MP1' }, { id: 'M2', chip: 'MMC5', kind: 'mpulse', base: 0x5004, short: 'MP2' });
for (let i = 0; i < 8; i++) CH.push({ id: 'N' + (i + 1), chip: 'N163', kind: 'n163', idx: i, short: 'N' + (i + 1) });
for (let i = 0; i < 3; i++) CH.push({ id: 'S' + (i + 1), chip: '5B', kind: 'ay', idx: i, short: '5B' + 'ABC'[i] });
for (const c of CH) c.hw = 'fc';
// the handheld (GB): two pulses (the first with a hardware sweep), a 32-step 4-bit wave, noise. The pulses and the
// noise read the same instruments as the Famicom's (the same four duties, the noise's 16 rows), the wave its own.
CH.push({ id: 'G1', chip: 'DMG', kind: 'pulse', hw: 'gb', idx: 0, short: 'SQ1' }, { id: 'G2', chip: 'DMG', kind: 'pulse', hw: 'gb', idx: 1, short: 'SQ2' },
  { id: 'GW', chip: 'DMG', kind: 'gbwave', hw: 'gb', idx: 2, short: 'WAV' }, { id: 'GN', chip: 'DMG', kind: 'noise', hw: 'gb', idx: 3, short: 'NOI' });
// the PC Engine / TurboGrafx-16: six 32-step 5-bit wave channels, the last two can play noise
for (let i = 0; i < 6; i++) CH.push({ id: 'H' + (i + 1), chip: 'HuC6280', kind: 'pcewave', hw: 'pce', idx: i, short: 'CH' + (i + 1) });
// the MSX: the PSG (AY-3-8910) every one has, the SCC cartridge (five 32-step 8-bit waves) and the FM cartridge (OPLL:
// nine FM channels, or six and the rhythm section, one channel LR whose rows are its five drums)
for (let i = 0; i < 3; i++) CH.push({ id: 'A' + (i + 1), chip: 'PSG', kind: 'ay', hw: 'msx', idx: i, short: 'PSG' + (i + 1), label: 'PSG' });
for (let i = 0; i < 5; i++) CH.push({ id: 'K' + (i + 1), chip: 'SCC', kind: 'sccwave', hw: 'msx', idx: i, short: 'SCC' + (i + 1) });
for (let i = 0; i < 9; i++) CH.push({ id: 'L' + (i + 1), chip: 'OPLL', kind: 'fm', hw: 'msx', idx: i, short: 'FM' + (i + 1), label: 'OPLL FM' });
CH.push({ id: 'LR', chip: 'OPLL', kind: 'opllr', hw: 'msx', idx: 9, short: 'RHY' });
// the MD / GEN: the YM2612's six four-operator FM channels (the sixth gives way to the DAC when it plays samples) and
// the SN76489's three tones and noise
for (let i = 0; i < 6; i++) CH.push({ id: 'Y' + (i + 1), chip: 'YM2612', kind: 'fm4', hw: 'md', idx: i, short: 'FM' + (i + 1) });
CH.push({ id: 'YD', chip: 'YM2612', kind: 'dpcm', hw: 'md', idx: 6, short: 'DAC', label: 'DAC' });
for (let i = 0; i < 3; i++) CH.push({ id: 'Q' + (i + 1), chip: 'SN76489', kind: 'sn', hw: 'md', idx: i, short: 'PSG' + (i + 1) });
CH.push({ id: 'QN', chip: 'SN76489', kind: 'noise', hw: 'md', idx: 3, short: 'NOI', label: 'PSG Noise' });
// the SMS / GG: the SN76489 (the GG's stereo) and the FM unit (the YM2413: nine channels, or six and the drums)
for (let i = 0; i < 3; i++) CH.push({ id: 'T' + (i + 1), chip: 'SN76489', kind: 'sn', hw: 'sms', idx: i, short: 'PSG' + (i + 1) });
CH.push({ id: 'TN', chip: 'SN76489', kind: 'noise', hw: 'sms', idx: 3, short: 'NOI', label: 'PSG Noise' });
for (let i = 0; i < 9; i++) CH.push({ id: 'U' + (i + 1), chip: 'OPLL', kind: 'fm', hw: 'sms', idx: i, short: 'FM' + (i + 1), label: 'OPLL FM' });
CH.push({ id: 'UR', chip: 'OPLL', kind: 'opllr', hw: 'sms', idx: 9, short: 'RHY' });
// the OPN family (opn.js). The SSG (ssg) is the AY's three channels inside the chip, at the chip's port 0 registers 00-0F.
// PC-88: the YM2203's three FM channels and the SSG
for (let i = 0; i < 3; i++) CH.push({ id: 'O' + (i + 1), chip: 'YM2203', kind: 'fm4', hw: 'pc88', idx: i, short: 'FM' + (i + 1) });
for (let i = 0; i < 3; i++) CH.push({ id: 'OS' + (i + 1), chip: 'YM2203', kind: 'ay', hw: 'pc88', idx: i, ssg: true, short: 'SSG' + (i + 1), label: 'SSG' });
// PC-98: the YM2608's six FM channels, the SSG, the rhythm section (one channel, a row per drum) and the ADPCM-B
for (let i = 0; i < 6; i++) CH.push({ id: 'W' + (i + 1), chip: 'YM2608', kind: 'fm4', hw: 'pc98', idx: i, short: 'FM' + (i + 1) });
for (let i = 0; i < 3; i++) CH.push({ id: 'WS' + (i + 1), chip: 'YM2608', kind: 'ay', hw: 'pc98', idx: i, ssg: true, short: 'SSG' + (i + 1), label: 'SSG' });
CH.push({ id: 'WR', chip: 'YM2608', kind: 'opnar', hw: 'pc98', idx: 9, short: 'RHY' });
CH.push({ id: 'WB', chip: 'YM2608', kind: 'dpcm', hw: 'pc98', idx: 10, pcm: 'b', lvl: true, short: 'ADPCM', label: 'ADPCM-B' });
// AES: the YM2610's four FM channels (the chip's 2, 3, 5, 6: idx is the chip's channel), the SSG, six ADPCM-A and the ADPCM-B
[1, 2, 4, 5].forEach((ci, i) => CH.push({ id: 'Z' + (i + 1), chip: 'YM2610', kind: 'fm4', hw: 'aes', idx: ci, short: 'FM' + (i + 1) }));
for (let i = 0; i < 3; i++) CH.push({ id: 'ZS' + (i + 1), chip: 'YM2610', kind: 'ay', hw: 'aes', idx: i, ssg: true, short: 'SSG' + (i + 1), label: 'SSG' });
for (let i = 0; i < 6; i++) CH.push({ id: 'ZA' + (i + 1), chip: 'YM2610', kind: 'dpcm', hw: 'aes', idx: 10 + i, pcm: 'a', pj: i, lvl: true, short: 'PCM' + (i + 1), label: 'ADPCM-A' });
CH.push({ id: 'ZB', chip: 'YM2610', kind: 'dpcm', hw: 'aes', idx: 16, pcm: 'b', lvl: true, short: 'ADPCM', label: 'ADPCM-B' });
// the X68K (x68k.js): the OPM's eight FM channels; the eight PCM channels of the driver (one MSM6258, mono)
for (let i = 0; i < 8; i++) CH.push({ id: 'X' + (i + 1), chip: 'YM2151', kind: 'fm4', hw: 'x68k', idx: i, short: 'FM' + (i + 1) });
for (let i = 0; i < 8; i++) CH.push({ id: 'XP' + (i + 1), chip: 'PCM8', kind: 'dpcm', hw: 'x68k', idx: 8 + i, pcm: 'p', pj: i, lvl: true, short: 'PCM' + (i + 1), label: 'PCM8' });
// the C64 (sid.js): the SID's three voices
for (let i = 0; i < 3; i++) CH.push({ id: 'C' + (i + 1), chip: 'SID', kind: 'sid', hw: 'c64', idx: i, short: 'V' + (i + 1) });
// the SFC (spc.js): the S-DSP's eight sample voices
for (let i = 0; i < 8; i++) CH.push({ id: 'D' + (i + 1), chip: 'S-DSP', kind: 'brr', hw: 'sfc', idx: i, short: 'V' + (i + 1) });
// the Amiga (paula.js): Paula's four sample channels (0 and 3 on the left, 1 and 2 on the right)
for (let i = 0; i < 4; i++) CH.push({ id: 'J' + (i + 1), chip: 'Paula', kind: 'paula', hw: 'amiga', idx: i, side: i === 0 || i === 3 ? 'L' : 'R', short: 'CH' + (i + 1) });
// the Bubble System's sound board (bubble.js): two AY-3-8910 (B1-3 the first, B4-6 the second: its outputs through the
// switchable low pass) and the K005289's two wave channels (E1-2: their wave bank and volume from the second AY's ports)
for (let i = 0; i < 6; i++) CH.push({ id: 'B' + (i + 1), chip: 'AY8910', kind: 'ay', hw: 'bubble', idx: i % 3, bub: i < 3 ? 0 : 1, short: (i < 3 ? 'A' : 'B') + (i % 3 + 1), label: 'PSG' });
for (let i = 0; i < 2; i++) CH.push({ id: 'E' + (i + 1), chip: 'K005289', kind: 'kwave', hw: 'bubble', idx: i, short: 'WAV' + (i + 1) });
// the PS1 (psx.js): the SPU's twenty-four sample voices
for (let i = 0; i < 24; i++) CH.push({ id: 'R' + (i + 1), chip: 'SPU', kind: 'vag', hw: 'ps1', idx: i, short: 'V' + (i + 1) });
CS.CH = CH;
/* A stacked project (hw 'multi', proj.units) may hold the same hardware twice: the second copy's channels are these,
   named <id>_2 (G1_2 …) with a ² on their short name. CS.CH keeps the one copy every single-hardware project uses. */
for (const c of CH) { c.copy = 1; c.nid = c.id; }
const CHX = CH.slice(); for (const c of CH) CHX.push(Object.assign({}, c, { id: c.id + '_2', copy: 2, short: c.short + '\u00B2' }));
const CHM = new Map(CHX.map(c => [c.id, c]));
CS.CHX = CHX; CS.chan = id => CHM.get(id) || null;
// what a channel is called by its kind (a channel may name its own: the MSX's FM is not the VRC7's)
CS.kindLabel = c => c.label || CS.KIND[c.kind].label;
// the rhythm section's drums, top row first: each one's key bit in register $0E is 1 << row
CS.RHY = ['HH', 'CYM', 'TOM', 'SD', 'BD'];
// channels whose rows are named, not keyed (the piano roll draws a lane per row): noise periods, DPCM samples, the OPLL's drums
CS.ROWK = { noise: 1, dpcm: 1, opllr: 1, opnar: 1 };
// the OPNA's rhythm section, top row first (opn.js; its key bit in register $10: CS.RHY6_BIT[row])
CS.RHY6 = ['HH', 'TOP', 'TOM', 'RIM', 'SD', 'BD'];
CS.RHY6_BIT = [3, 2, 4, 5, 1, 0];
// a drum channel's rows: how many, and each one's name
CS.isDrumK = k => k === 'opllr' || k === 'opnar';
CS.drumN = k => (k === 'opnar' ? 6 : 5);
CS.drumKeys = k => (k === 'opnar' ? CS.RHY6 : CS.RHY);
CS.drumName = (k, r) => { const key = CS.drumKeys(k)[r], T = typeof G !== 'undefined' && G.T, n = T ? T('rhy') : null; return (n && typeof n === 'object' && n[key]) || key || '#' + r; };
// a General MIDI drum key → a drum row of the channel's kind; and back
CS.gmDrum = (k, key) => (k === 'opnar' ? CS.gmRhy6(key) : CS.gmRhy(key));
CS.gmRhy6 = k => k === 35 || k === 36 ? 5 : k === 38 || k === 40 ? 4 : k === 37 || k === 39 ? 3 : k === 42 || k === 44 || k === 46 ? 0 : k === 49 || k === 51 || k === 52 || k === 55 || k === 57 || k === 53 || k === 59 ? 1 : k >= 41 && k <= 50 ? 2 : [5, 3, 4, 3, 4, 2, 0, 2, 0, 2, 0, 1][((k % 12) + 12) % 12];
CS.drumGM = (k, r) => (k === 'opnar' ? [42, 49, 45, 37, 38, 36] : [42, 49, 45, 38, 36])[r] || 42;
// a General MIDI drum key → the OPLL drum row it is nearest to (a MIDI keyboard or file playing the rhythm part)
CS.gmRhy = k => k === 35 || k === 36 ? 4 : k >= 37 && k <= 40 ? 3 : k === 42 || k === 44 || k === 51 || k === 53 || k === 59 ? 0 : k === 46 || k === 49 || k === 52 || k === 55 || k === 57 ? 1 : k >= 41 && k <= 50 ? 2 : [4, 1, 3, 1, 2, 2, 0, 2, 0, 2, 0, 1][((k % 12) + 12) % 12];
CS.rhyName = r => { const T = typeof G !== 'undefined' && G.T, n = T ? T('rhy') : null; return (n && typeof n === 'object' && n[CS.RHY[r]]) || CS.RHY[r] || '#' + r; };
/* The hardware a project is made for (proj.hw, chosen when it is made): its chips (the first always on, the others
   switched per project), whether it is stereo (a pan per channel), its output stages and its exports. */
CS.HW = {
  fc: { chips: ['2A03', 'VRC6', 'VRC7', 'FDS', 'MMC5', 'N163', '5B'], stereo: false, stages: ['fc', 'nes', 'flat'],
    midi: { order: ['P1', 'P2', 'V1', 'V2', 'SAW', 'M1', 'M2', 'FDS', 'N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N8', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'S1', 'S2', 'S3'], bass: 'TRI', drum: 'NOI' } },
  gb: { chips: ['DMG'], stereo: true, pan: 'lcr', stages: ['gb', 'flat'], midi: { order: ['G1', 'G2', 'GW'], bass: 'GW', drum: 'GN' } },
  pce: { chips: ['HuC6280'], stereo: true, pan: 'fine', stages: ['pce', 'flat'], midi: { order: ['H1', 'H2', 'H3', 'H5', 'H4'], bass: 'H4', drum: 'H6' } },
  msx: { chips: ['PSG', 'SCC', 'OPLL'], stereo: false, stages: ['msx', 'flat'],
    midi: { order: ['K1', 'K2', 'K3', 'K4', 'K5', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'A1', 'A2'], bass: 'A3', drum: 'LR' } },
  // the MD / GEN: chips.YM2612 'd' plays the DAC in place of FM6 (the new project's), true six FM channels
  md: { chips: ['YM2612', 'SN76489'], stereo: true, pan: 'lcr', stages: ['md2', 'md', 'flat'], pcm: true, base: ['YM2612', 'SN76489'],
    midi: { order: ['Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y6', 'Q1', 'Q2', 'Q3'], bass: 'Y4', drum: 'YD' } },
  // the SMS / GG: the PSG, and the FM unit (chips.OPLL as the MSX's); the pan is the GG's (left, both, right)
  sms: { chips: ['SN76489', 'OPLL'], stereo: true, pan: 'lcr', stages: ['sms', 'gg', 'flat'],
    midi: { order: ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'T1', 'T2'], bass: 'T3', drum: 'TN' } },
  // the OPN family (opn.js): the PC-88 (mono), the PC-98 and the AES (stereo: each FM channel left, both, right)
  pc88: { chips: ['YM2203'], stereo: false, stages: ['pc88', 'flat'], midi: { order: ['O1', 'O2', 'OS1', 'OS2'], bass: 'O3', drum: 'OS3' } },
  pc98: { chips: ['YM2608'], stereo: true, pan: 'lcr', stages: ['pc98', 'flat'], pcm: true,
    midi: { order: ['W1', 'W2', 'W3', 'W4', 'W5', 'WS1', 'WS2', 'WS3'], bass: 'W6', drum: 'WR' } },
  aes: { chips: ['YM2610'], stereo: true, pan: 'lcr', stages: ['aes', 'flat'], pcm: true,
    midi: { order: ['Z1', 'Z2', 'Z3', 'ZS1', 'ZS2', 'ZS3'], bass: 'Z4', drum: 'ZA1' } },
  // the X68K: the OPM (stereo: each channel left, both, right) and the PCM driver's eight channels (in the middle)
  x68k: { chips: ['YM2151', 'PCM8'], stereo: true, pan: 'lcr', stages: ['x68k', 'flat'], pcm: true,
    midi: { order: ['X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'X7'], bass: 'X8', drum: 'XP1' } },
  // the C64: the SID (chips.SID '8580' the later chip, else the 6581), mono
  c64: { chips: ['SID'], stereo: false, stages: ['c64', 'flat'], midi: { order: ['C1'], bass: 'C2', drum: 'C3' } },
  // the SFC: the S-DSP (eight voices of BRR samples from the PCM library, each its own volume left and right; the echo)
  sfc: { chips: ['S-DSP'], stereo: true, pan: 'fine', stages: ['sfc', 'flat'], pcm: 'sfc', midi: { order: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'], bass: 'D7', drum: 'D8' } },
  // the Amiga: Paula (four channels of samples from the PCM library, each fixed to its side: no pan; chips.Paula the
  // separation, 100 the hardware's own); the A500's output (its fixed low-pass) or the A1200's; the song's LED filter
  bubble: { chips: ['AY8910', 'K005289'], stereo: false, stages: ['bubble', 'flat'], midi: { order: ['E1', 'E2', 'B1', 'B2', 'B4', 'B5'], bass: 'B3', drum: 'B6' } },
  amiga: { chips: ['Paula'], stereo: true, pan: 'none', stages: ['a500', 'a1200', 'flat'], pcm: 'sfc', midi: { order: ['J1', 'J2'], bass: 'J3', drum: 'J4' } },
  // the PS1: the SPU (twenty-four voices of ADPCM samples from the PCM library at 44.1 kHz, each its own volume left and
  // right and its ADSR; the reverb)
  ps1: { chips: ['SPU'], stereo: true, pan: 'fine', stages: ['ps1', 'flat'], pcm: 'ps1', midi: { order: ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10', 'R11', 'R12'], bass: 'R13', drum: 'R14' } },
};
/* the stack (12-16 こあ「マルチ音源モード」「使いたい音源をスタック」): any of the hardware above, each with the chips it
   has switched on (its first one too), up to CS.MAX_COPY of each. proj.units = [{ hw, copy, chips }]; every unit is
   played by its own chips (render.js), the units side by side. Stereo: a stereo unit's channels have their pan. */
CS.HW.multi = { chips: [], stereo: true, pan: 'fine', stages: ['auto', 'flat'], multi: true, midi: null };
CS.HW_LIST = ['fc', 'gb', 'pce', 'msx', 'md', 'sms', 'sfc', 'pc88', 'pc98', 'aes', 'x68k', 'c64', 'amiga', 'bubble', 'ps1'];
// whether a hardware's channels can be panned (stereo, and not fixed to their sides as the Amiga's)
CS.hwPans = hw => !!CS.HW[hw] && !!CS.HW[hw].stereo && CS.HW[hw].pan !== 'none';
/* the channels a stereo machine plays in the middle, as the hardware does (no pan of their own): the MD's PSG, the SSG of the
   OPNA / OPNB (its three squares go to both sides), the X68K's PCM driver (the one MSM6258 behind its eight voices) and the
   SMS's FM unit. Their panner is not shown, a pan left in an older file is not played (it never was). */
CS.MONO_CH = { md: c => c.chip === 'SN76489', pc98: c => c.kind === 'ay', aes: c => c.kind === 'ay', x68k: c => c.chip === 'PCM8', sms: c => c.chip === 'OPLL' };
// whether a channel can be panned: stereo hardware, and not one of the channels it plays in the middle
CS.chPans = c => !!c && CS.hwPans(c.hw) && !(CS.MONO_CH[c.hw] && CS.MONO_CH[c.hw](c));
CS.HW_PICK = CS.HW_LIST.concat(['multi']);   // what a new project can be made for
CS.MAX_COPY = 2;
// a unit's chips when it is put on the stack: its first one (the MD's YM2612 with the DAC, and its PSG)
CS.unitChips = hw => (hw === 'md' ? { YM2612: 'd', SN76489: true } : hw === 'x68k' ? { YM2151: true, PCM8: true } : hw === 'bubble' ? { AY8910: true, K005289: true } : { [CS.HW[hw].chips[0]]: true });
CS.hwOf = proj => (proj && CS.HW[proj.hw] ? proj.hw : 'fc');
CS.isMulti = proj => CS.hwOf(proj) === 'multi';
CS.unitsOf = proj => (CS.isMulti(proj) ? (proj.units || []).filter(u => u && CS.HW[u.hw] && !CS.HW[u.hw].multi) : null);
// the unit a channel belongs to in a stacked project (null: not in it)
CS.unitOf = (proj, c) => { const U = CS.unitsOf(proj); return U ? U.find(u => u.hw === c.hw && (u.copy || 1) === c.copy) || null : null; };
// the chips switched on where a channel is (a unit's own in a stack)
CS.chipsOf = (proj, c) => { const u = CS.unitOf(proj, c); return u ? u.chips : proj.chips; };
// every chip of a project, in order: [{ hw, copy, chip, on, unit }] (a stack: each unit's chips)
CS.chipList = proj => {
  const U = CS.unitsOf(proj);
  if (!U) return CS.hwChips(proj).map(chip => ({ hw: CS.hwOf(proj), copy: 1, chip, on: CS.chipOn(proj, chip), unit: null }));
  const o = []; for (const u of U) for (const chip of CS.HW[u.hw].chips) o.push({ hw: u.hw, copy: u.copy || 1, chip, on: !!u.chips[chip], unit: u }); return o;
};
// a unit as a project of its own hardware (what its chips are told), and a song with its channels under their own names
CS.unitProj = (proj, u) => ({ hw: u.hw, chips: Object.assign({}, u.chips), insts: proj.insts, samples: proj.samples, pcm: proj.pcm, declick: proj.declick });
CS.unitSong = (proj, song, u) => {
  const tracks = {}, cp = u.copy || 1;
  for (const c of CS.channels(proj)) if (c.hw === u.hw && c.copy === cp) { const tr = song.tracks[c.id]; if (tr) tracks[c.nid] = Object.assign({}, tr, { notes: CS.playNotes(song, c.id), echo: null }); }
  return Object.assign({}, song, { tracks });
};
CS.hwChips = proj => (CS.isMulti(proj) ? Array.from(new Set(CS.chipList(proj).filter(x => x.on).map(x => x.chip))) : CS.HW[CS.hwOf(proj)].chips);
CS.CHIPS = CS.HW.fc.chips;
CS.chipOn = (proj, chip) => { const C = CS.hwChips(proj), i = C.indexOf(chip); return i === 0 || (i > 0 && !!(proj.chips && proj.chips[chip])); };
CS.baseChip = proj => CS.hwChips(proj)[0];
// a channel's place left to right (stereo hardware): track.pan -100 (left) … 100 (right); GB has left, both, right
CS.panOf = (song, id) => { const tr = song && song.tracks && song.tracks[id]; return tr && tr.pan ? Math.max(-100, Math.min(100, tr.pan)) : 0; };
// N163: chips.N163 is the number of channels (1-8; true from an older file = 4)
CS.n163Count = chips => { const n = chips && chips.N163; return !n ? 0 : n === true ? 4 : Math.max(1, Math.min(8, n | 0)); };
// the FM cartridge's rhythm section: chips.OPLL 'r' (on, channels 7-9 are the drums), true (nine FM channels)
CS.opllRhythm = chips => !!chips && chips.OPLL === 'r';
// whether a channel of a chip that is on is there: the N163's count, the OPLL's rhythm section in place of FM 7-9
// the MD's DAC: chips.YM2612 'd' (FM6 gives way to it)
CS.mdDac = chips => !!chips && chips.YM2612 === 'd';
CS.chanOn = (chips, c) => (c.chip !== 'N163' || c.idx < CS.n163Count(chips)) && (c.chip !== 'OPLL' || (c.idx < 6 ? true : c.idx < 9 ? !CS.opllRhythm(chips) : CS.opllRhythm(chips)))
  && (c.chip !== 'YM2612' || (c.idx < 5 ? true : c.idx === 5 ? !CS.mdDac(chips) : CS.mdDac(chips)));
// a sample channel's library: the Famicom's DPCM samples, the others' PCM (pcm.js)
CS.isPcmCh = c => !!c && c.kind === 'dpcm' && c.chip !== '2A03';
CS.smpOf = (proj, c) => (CS.isPcmCh(c) ? (proj.pcm || (proj.pcm = [])) : (proj.samples || (proj.samples = [])));
CS.channels = proj => {
  const U = CS.unitsOf(proj); if (!U) { const hw = CS.hwOf(proj); return CH.filter(c => c.hw === hw && CS.chipOn(proj, c.chip) && CS.chanOn(proj.chips, c)); }
  const o = []; for (const u of U) for (const c of CHX) if (c.hw === u.hw && c.copy === (u.copy || 1) && u.chips[c.chip] && CS.chanOn(u.chips, c)) o.push(c); return o;
};
// whether a channel is in a project (on a chip that is switched on)
CS.chOn = (proj, c) => { if (!c) return false; if (CS.isMulti(proj)) { const u = CS.unitOf(proj, c); return !!u && !!u.chips[c.chip] && CS.chanOn(u.chips, c); } return c.copy === 1 && c.hw === CS.hwOf(proj) && CS.chipOn(proj, c.chip) && CS.chanOn(proj.chips, c); };
// what MIDI import / export maps parts to: the melodic channels in order, the bass and the drums (a stack: each unit's in turn)
CS.midiPlan = proj => {
  const U = CS.unitsOf(proj); if (!U) return CS.HW[CS.hwOf(proj)].midi;
  const sx = (u, id) => ((u.copy || 1) > 1 ? id + '_' + u.copy : id), on = new Set(CS.channels(proj).map(c => c.id));
  let order = [], bass = null, drum = null;
  for (const u of U) { const M = CS.HW[u.hw].midi; order = order.concat(M.order.map(id => sx(u, id))); if (!bass && on.has(sx(u, M.bass))) bass = sx(u, M.bass); if (!drum && on.has(sx(u, M.drum))) drum = sx(u, M.drum); }
  return { order: order.filter(id => id !== bass && id !== drum), bass: bass || order[0], drum: drum || '' };
};
// the hardware an instrument of a family is heard on (the FM's built-in sounds, the PSG / 5B): the project's; in a
// stack the channel's when it is of that family, else the first channel of the family there
CS.hwFor = (proj, fam, c) => {
  if (!CS.isMulti(proj)) return CS.hwOf(proj);
  if (c && CS.famOf && CS.famOf(c.kind) === fam) return c.hw;
  const d = CS.channels(proj).find(x => CS.famOf && CS.famOf(x.kind) === fam); return d ? d.hw : 'fc';
};
// a channel's pan kind: 'lcr' (GB), 'fine', or null where it plays in the middle (mono hardware, or a mono chip of a stereo one)
CS.panKind = c => (CS.chPans(c) ? CS.HW[c.hw].pan || 'fine' : null);
// the range of each macro, per channel kind
CS.KIND = {
  pulse: { duty: [0, 3], vol: 15, label: 'Pulse' },
  tri: { duty: null, vol: 15, label: 'Triangle' },
  noise: { duty: [0, 1], vol: 15, label: 'Noise', noise: true },
  dpcm: { duty: null, vol: 0, label: 'DPCM', drum: true },
  vpulse: { duty: [0, 7], vol: 15, label: 'VRC6 Pulse' },
  saw: { duty: null, vol: 15, label: 'Sawtooth' },
  fm: { duty: [0, 15], vol: 15, label: 'VRC7 FM', fm: true },        // duty macro: instrument (patch) number
  fds: { duty: [0, 15], vol: 15, label: 'FDS', wave: 'fds' },       // duty macro: which of the layer's waves
  mpulse: { duty: [0, 3], vol: 15, label: 'MMC5 Pulse' },
  n163: { duty: [0, 15], vol: 15, label: 'N163', wave: 'n163' },
  ay: { duty: [0, 7], vol: 15, label: '5B', ay: true },              // duty macro: bit 0 tone · 1 noise · 2 envelope
  gbwave: { duty: [0, 15], vol: 15, label: 'GB Wave', wave: 'gbwave' }, // duty macro: which of the layer's waves (32 × 0-15)
  pcewave: { duty: [0, 15], vol: 15, label: 'PCE Wave', wave: 'pcewave' }, // the same, 32 × 0-31; the layer's noi: noise (CH5-6)
  sccwave: { duty: [0, 15], vol: 15, label: 'SCC Wave', wave: 'sccwave' }, // the same, 32 × 0-255 (a signed sample + 128)
  opllr: { duty: null, vol: 15, label: 'Rhythm', drum: true },        // the OPLL's drums: a note's row picks the drum (CS.RHY)
  opnar: { duty: null, vol: 15, label: 'Rhythm', drum: true },        // the OPNA's six drums (CS.RHY6), each struck at the note's level
  fm4: { duty: [0, 15], vol: 15, label: 'FM', fm4: true },           // four operators (fm4.js); duty macro: brightness (the modulators' level down)
  sn: { duty: null, vol: 15, label: 'PSG' },                         // the SN76489's square: no duty (reads the pulse instruments)
  sid: { duty: [0, 15], vol: 15, label: 'SID', sid: true },          // the SID's voice (sid.js); duty macro: the waves (1 tri · 2 saw · 4 pulse · 8 noise)
  brr: { duty: null, vol: 15, label: 'S-DSP', brr: true },           // the S-DSP's sample voice (spc.js)
  paula: { duty: null, vol: 15, label: 'Paula', brr: true },
  vag: { duty: null, vol: 15, label: 'SPU', brr: true },             // the PS1 SPU's voice (psx.js): the layer's spc (smp, kit, noi, pmod, echo = reverb) and psx (the ADSR)
  kwave: { duty: [0, 7], vol: 15, label: 'K005289', wave: 'kwave' },  // the K005289's wave (32 × 0-15); duty macro: which of the layer's waves (its PROM's eight banks)         // Paula's sample channel (paula.js): the layer's spc (smp, kit) names the sample
};
/* the four-operator patch (fm4: the OPN family and the OPM), a layer's `fm`: { alg 0-7, fb 0-7, ams 0-3, pms 0-7,
   lfo (0 off, 1-8 the OPN's eight rates; the OPM reads it as its own), ops: OP1-4 (the algorithms' numbering) each
   { ar 0-31, dr 0-31 (D1R), sr 0-31 (D2R), rr 0-15, sl 0-15, tl 0-127, ks 0-3, ml 0-15, dt -3..3, dt2 0-3 (OPM),
   am 0/1, ssg 0 or 8-15 (OPN's SSG-EG) } } */
CS.FM4_DEF = { alg: 4, fb: 5, ams: 0, pms: 0, lfo: 0, ops: [
  { ar: 31, dr: 9, sr: 0, rr: 7, sl: 2, tl: 32, ks: 0, ml: 1, dt: 0, dt2: 0, am: 0, ssg: 0 },
  { ar: 31, dr: 6, sr: 3, rr: 7, sl: 3, tl: 0, ks: 1, ml: 1, dt: 0, dt2: 0, am: 0, ssg: 0 },
  { ar: 31, dr: 11, sr: 0, rr: 7, sl: 3, tl: 44, ks: 0, ml: 4, dt: 0, dt2: 0, am: 0, ssg: 0 },
  { ar: 31, dr: 6, sr: 3, rr: 7, sl: 3, tl: 8, ks: 1, ml: 2, dt: 1, dt2: 0, am: 0, ssg: 0 },
] };
const FM4_RANGE = { ar: 31, dr: 31, sr: 31, rr: 15, sl: 15, tl: 127, ks: 3, ml: 15, dt2: 3, am: 1 };
CS.FM4_RANGE = FM4_RANGE;
// a patch with every field in range (a hand-written or older one)
CS.fm4Norm = function (F) {
  if (!F || typeof F !== 'object') return CS.FM4_DEF;
  const cl = (v, lo, hi, d) => (v == null || !isFinite(v) ? d : Math.max(lo, Math.min(hi, Math.round(v))));
  const o = { alg: cl(F.alg, 0, 7, 4), fb: cl(F.fb, 0, 7, 0), ams: cl(F.ams, 0, 3, 0), pms: cl(F.pms, 0, 7, 0), lfo: cl(F.lfo, 0, 8, 0), ops: [] };
  for (let k = 0; k < 4; k++) {
    const a = (F.ops && F.ops[k]) || {}, d = CS.FM4_DEF.ops[k], q = {};
    for (const key in FM4_RANGE) q[key] = cl(a[key], 0, FM4_RANGE[key], d[key]);
    q.dt = cl(a.dt, -3, 3, 0); q.ssg = a.ssg >= 8 ? cl(a.ssg, 8, 15, 0) : 0;
    o.ops.push(q);
  }
  if (F.ne) o.ne = cl(F.ne, 0, 32, 0);   // the OPM's noise in channel 8's OP4 (0 off, 1-32 its rate)
  return o;
};
/* the SID voice (sid: the C64), a layer's `sid`: { w the waves (1 triangle · 2 sawtooth · 4 pulse · 8 noise; the duty
   macro overrides it frame by frame), ring, sync (from the voice before), a d s r 0-15 (the chip's envelope), pw the
   pulse width 0-4095 (2048 square), pwd pws a sweep about it (depth, frames a round; 0 none), flt through the filter,
   fmode (1 low · 2 band · 4 high pass, added), fc the cutoff 0-2047, fcs its change a frame, fld flr the cutoff's LFO
   (a triangle from the note's start, closed first: its height 0-2047 above the cutoff and frames a round; 0 none — the
   wobble), res 0-15, hr a hard restart before each note } */
CS.SID_DEF = { w: 4, ring: 0, sync: 0, a: 0, d: 9, s: 0, r: 4, pw: 2048, pwd: 0, pws: 0, flt: 0, fmode: 1, fc: 1024, fcs: 0, fld: 0, flr: 0, res: 0, hr: 1 };
CS.sidNorm = function (S) {
  if (!S || typeof S !== 'object') return CS.SID_DEF;
  const cl = (v, lo, hi, d) => (v == null || !isFinite(v) ? d : Math.max(lo, Math.min(hi, Math.round(v)))), D = CS.SID_DEF;
  return { w: cl(S.w, 0, 15, D.w), ring: S.ring ? 1 : 0, sync: S.sync ? 1 : 0, a: cl(S.a, 0, 15, D.a), d: cl(S.d, 0, 15, D.d), s: cl(S.s, 0, 15, D.s), r: cl(S.r, 0, 15, D.r),
    pw: cl(S.pw, 0, 4095, D.pw), pwd: cl(S.pwd, 0, 2047, 0), pws: cl(S.pws, 0, 255, 0), flt: S.flt ? 1 : 0, fmode: cl(S.fmode, 0, 7, 1) || 1,
    fc: cl(S.fc, 0, 2047, D.fc), fcs: cl(S.fcs, -64, 64, 0), fld: cl(S.fld, 0, 2047, 0), flr: cl(S.flr, 0, 255, 0), res: cl(S.res, 0, 15, 0), hr: S.hr === 0 || S.hr === false ? 0 : 1 };
};
/* the S-DSP voice (brr: the SFC), a layer's `spc`: { smp the sample (the PCM library's number), kit (the note picks
   the sample: C2 plays smp, each semitone up the next, at its own rate), adsr (1: the chip's ADSR — a 0-15 attack,
   d 0-7 decay, sl 0-7 the level it decays to (sl + 1) / 8, sr 0-31 the slope while held; 0: a fixed level, gain
   0-127), rel (0: the chip's release, 8 ms; 1-31: a bent fade at that rate, the GAIN's), echo (into the echo),
   noi (the chip's noise in place of the sample: the note sets its rate, one for all voices), pmod (its pitch moved
   by the voice before's output), sur (the right side inverted: the "surround" of the machine's games) } */
CS.SPC_DEF = { smp: 10, kit: 0, adsr: 1, a: 15, d: 7, sl: 7, sr: 0, gain: 127, rel: 0, echo: 1, noi: 0, pmod: 0, sur: 0 };
CS.spcNorm = function (S) {
  if (!S || typeof S !== 'object') return CS.SPC_DEF;
  const cl = (v, lo, hi, d) => (v == null || !isFinite(v) ? d : Math.max(lo, Math.min(hi, Math.round(v)))), D = CS.SPC_DEF, b = (v, d) => (v == null ? d : v ? 1 : 0);
  return { smp: cl(S.smp, 0, 255, D.smp), kit: b(S.kit, 0), adsr: b(S.adsr, 1), a: cl(S.a, 0, 15, D.a), d: cl(S.d, 0, 7, D.d), sl: cl(S.sl, 0, 7, D.sl), sr: cl(S.sr, 0, 31, D.sr),
    gain: cl(S.gain, 0, 127, D.gain), rel: cl(S.rel, 0, 31, 0), echo: b(S.echo, 1), noi: b(S.noi, 0), pmod: b(S.pmod, 0), sur: b(S.sur, 0) };
};
// the OPM's LFRQ nearest one of the OPN's eight LFO rates (Hz: 3.98 … 72.2); the OPM's LFO: f = rate × (16 + lo) × 2^hi / 2^30
CS.OPN_LFO_HZ = [3.98, 5.56, 6.02, 6.37, 6.88, 9.63, 48.1, 72.2];
CS.opmLfrq = lfo => { const f = CS.OPN_LFO_HZ[Math.max(1, Math.min(8, lfo)) - 1], fs = 4000000 / 64; let best = 0, bd = 1e9; for (let r = 0; r < 256; r++) { const g = fs * (16 + (r & 15)) * Math.pow(2, r >> 4) / 1073741824, d = Math.abs(Math.log(g / f)); if (d < bd) { bd = d; best = r; } } return best; };
CS.FM4_SLOT_OF = [0, 2, 1, 3];   // OP k → the chip's register slot (OPN S1 S3 S2 S4, OPM M1 M2 C1 C2)
// default waves: a sine (FDS 64 × 0-63, N163 32 × 0-15)
CS.sineWave = (n, top) => Array.from({ length: n }, (_, i) => Math.max(0, Math.min(top, Math.round(top / 2 + (top / 2) * Math.sin(2 * Math.PI * i / n)))));
CS.FDS_WAVE = CS.sineWave(64, 63); CS.N163_WAVE = CS.sineWave(32, 15);
// the GB wave's default: a triangle (the handheld's usual bass)
CS.GB_WAVE = Array.from({ length: 32 }, (_, i) => (i < 16 ? i : 31 - i));
// the PC Engine's default: a sine of 0-31
CS.PCE_WAVE = CS.sineWave(32, 31);
// the SCC's default: a sine of 0-255 (128 the middle)
CS.SCC_WAVE = CS.sineWave(32, 255);
// a gentle triangle LFO for the FDS modulator: the counter climbs 8, falls 16, climbs 8 (entries are 0..7: 0 +1 +2 +4 reset -4 -2 -1)
CS.FDS_MOD = [...Array(8).fill(1), ...Array(16).fill(7), ...Array(8).fill(1)];

/* ---------------- instruments ---------------- */
const seqOf = m => m && m.v && m.v.length ? m : null;
// one flat instrument per (instrument, layer): the shape the voice reads
function resolve(inst) {
  return (inst.layers || []).map(L => ({
    vol: seqOf(L.vol), arp: seqOf(L.arp), pit: seqOf(L.pit), duty: seqOf(L.duty),
    d: L.d != null ? L.d : 2, mode: L.mode || 0, arpX: L.arpX || 1, vv: L.velVol !== false, curve: L.curve || 1,
    // expansion chips: VRC7 instrument, FDS / N163 waves and the FDS modulator, 5B mixer / noise / envelope
    patch: L.patch != null ? L.patch : 1, custom: L.custom || null, sus: !!L.sus,
    fdsw: L.fdsw && L.fdsw.length ? L.fdsw : [CS.FDS_WAVE], fmod: L.fmod || null, fmv: L.fmv || 0,
    nw: L.nw && L.nw.length ? L.nw : null,
    ay: L.ay != null ? L.ay : 1, noi: !!L.noi, np: L.np != null ? L.np : 8, env: L.env || 0, envX: L.envX || 0,
    // a chord on one channel plays as a fast arpeggio: frames a step, and the order (0 up, 1 down, 2 up-down, 3 as written low first then …)
    cspd: Math.max(1, L.cspd || 1), cdir: L.cdir || 0,
    fm: L.fm ? CS.fm4Norm(L.fm) : CS.FM4_DEF,   // the four-operator patch (fm4)
    sid: L.sid ? CS.sidNorm(L.sid) : CS.SID_DEF,   // the SID voice (sid)
    spc: L.spc ? CS.spcNorm(L.spc) : CS.SPC_DEF,   // the S-DSP voice (brr), the sample of Paula's and the SPU's
    psx: L.psx && CS.psxNorm ? CS.psxNorm(L.psx) : CS.PSX_DEF || null,   // the SPU's envelope (vag)
  }));
}
// the layer a velocity picks: the last one that starts at or below it
function layerOf(inst, vel) { const Ls = inst.layers || []; let k = 0; for (let i = 0; i < Ls.length; i++) if (vel >= (Ls[i].from || 0)) k = i; return k; }
// velocity 0..127 → volume 0..15 (curve 1 = linear; >1 bends toward soft, <1 toward loud)
function velVol(vel, curve) { const x = Math.max(0, Math.min(127, vel)) / 127; return Math.round(15 * (curve === 1 ? x : Math.pow(x, curve))); }
CS.resolve = resolve; CS.layerOf = layerOf; CS.velVol = velVol;

/* ---------------- DPCM memory ---------------- */
// samples sit from $C000, 64-byte aligned, each padded to 16n+1 bytes (what $4012/$4013 can address)
function dmcLayout(samples) {
  const mem = new Uint8Array(0x4000).fill(0x55), map = [], seen = new Map(); let at = 0;
  for (const s of samples || []) {
    let b = Array.from(s.data || []); while ((b.length - 1) % 16) b.push(0x55);
    if (b.length > 4081) b.length = 4081;
    // the same bytes at another rate (a sample played at several pitches) share one copy
    const key = b.join(','), m0 = { l: (b.length - 1) >> 4, rate: s.rate != null ? s.rate : 15, loop: !!s.loop, dac: s.dac };
    if (seen.has(key)) { map.push(Object.assign({ a: seen.get(key) }, m0)); continue; }
    if (at + b.length > 0x4000) { map.push(null); continue; }
    mem.set(b, at); seen.set(key, at >> 6); map.push(Object.assign({ a: at >> 6 }, m0));
    at += b.length; while (at % 64) at++;
  }
  return { mem, map, used: at };
}
CS.dmcLayout = dmcLayout;

/* ---------------- compiling a song ---------------- */
// events per channel: [tick, pitch, gate, layer-instrument index, vol, vibD, vibS, slide, duty, slur, chord offsets | null,
// more effects | null]. The more effects (CS.fxMore): vsl volume slide (1/8 a step a frame, ±), fine pitch (1/16
// semitone, ±), ns / nss a slide from the note by ns semitones at nss/16 a frame, sw the 2A03 pulse's hardware sweep
// ($4001), doff / dz the DPCM sample's start (64-byte steps) and its delta counter, dcut
// the DPCM sample stopped where its note ends (else it plays on), rtg a retrigger every rtg frames.
function compile(proj, song) {
  if (CS.isMulti(proj)) {   // a stack: each unit compiled as its own hardware; ch keeps every channel under its own name
    const U = CS.unitsOf(proj), units = U.map(u => compile(CS.unitProj(proj, u), CS.unitSong(proj, song, u))), ch = {};
    U.forEach((u, k) => { const sx = (u.copy || 1) > 1 ? '_' + u.copy : ''; for (const id in units[k].ch) if (units[k].ch[id].length) ch[id + sx] = units[k].ch[id]; });
    return { len: song.len, loop: song.loop != null ? song.loop : 0, ch, insts: [], auto: {}, pan: null, units, multi: true, bus: CS.busOf(song), busA: CS.busAutoOf(song), mfxA: CS.mfxAutoOf ? CS.mfxAutoOf(song) : null, dac: CS.dacOf ? CS.dacOf(song, proj) : null };
  }
  const flat = [], key = new Map();
  const fi = (ii, li) => { const k = ii * 64 + li; if (!key.has(k)) { key.set(k, flat.length); flat.push(resolve(proj.insts[ii] || { layers: [{}] })[li] || {}); } return key.get(k); };
  const ch = {}, hw = CS.hwOf(proj);
  for (const c of CH) {
    if (c.hw !== hw) { ch[c.id] = []; continue; }
    const notes = CS.playNotes(song, c.id), va = CS.autoPts(song, c.id, 'vol'), fader = va ? 1 : CS.mixOf(song, c.id); if (!notes.length || fader <= 0) { ch[c.id] = []; continue; }
    const ev = [];
    // notes that start on the same tick form a chord: one event on the lowest note, the others as offsets (CS.chordOf)
    for (const g of CS.chordGroups(notes, c.kind === 'dpcm')) {
      const n = g[0], top = g.reduce((a, b) => (b.v > a.v ? b : a), n), d = g.reduce((a, b) => Math.max(a, b.d), 0);
      const inst = proj.insts[n.i] || null, li = inst ? layerOf(inst, top.v) : 0, L = inst ? inst.layers[li] : null;
      const vol = CS.noteVol(c.kind === 'dpcm' && !c.lvl, L, top) * fader;   // (the mixer's fader: a finer step than 0-15 here; with volume automation it moves frame by frame instead)
      const fx = n.fx || {};
      ev.push([n.t, n.p, Math.max(1, d), inst ? fi(n.i, li) : fi(0, 0), vol, fx.vd || 0, fx.vs || 0, fx.port || 0, fx.duty != null ? fx.duty : -1, fx.slur ? 1 : 0, g.length > 1 ? g.map(m => m.p - n.p) : null, CS.fxMore(fx, c.kind, c.id)]);
    }
    ev.sort((a, b) => a[0] - b[0]);
    ch[c.id] = ev;
  }
  // the automation lines a channel plays (CS.AUTO_KEYS), with its modulation and pitch bend settings
  const auto = {};
  for (const c of CH) {
    if (!ch[c.id].length) continue; const tr = song.tracks[c.id]; let o = null;
    for (const k of CS.AUTO_KEYS) { const P = CS.autoPts(song, c.id, k); if (P && CS.autoFits(k, c.id)) (o || (o = {}))[k] = P.map(q => (q[2] ? [q[0], q[1], q[2]] : [q[0], q[1]])); }
    // the parameter lines: [path, points, step, lo, hi] (the voice's instrument with their values in, Sequencer.frame)
    if (tr && tr.auto) for (const k in tr.auto) { const D = CS.isPar(k) && CS.parDef(k, c.id), P = D && CS.autoPts(song, c.id, k); if (P) ((o || (o = {})).par || (o.par = [])).push([D.p.split('.').map(x => (/^\d+$/.test(x) ? +x : x)), P.map(q => (q[2] ? [q[0], q[1], q[2]] : [q[0], q[1]])), D.st, D.lo, D.hi]); }
    if (o && o.vol && (c.kind === 'tri' || c.kind === 'dpcm')) o.vol = o.vol.map(q => [q[0], q[1] > 0 ? 100 : 0]);
    if (o && o.mod) { o.mr = CS.modRate(tr); o.md = CS.modDepth(tr); }
    if (o && o.pb) { o.pr = CS.pbRange(tr); o.ps = !!(tr && tr.pbs); }
    if (o) auto[c.id] = o;
  }
  // stereo hardware: each channel's pan (-100 … 100), where it is not the middle
  let pan = null;
  if (CS.hwPans(CS.hwOf(proj))) for (const c of CH) { const p = CS.panOf(song, c.id); if (p && ch[c.id].length && CS.chPans(c)) (pan || (pan = {}))[c.id] = p; }
  return { len: song.len, loop: song.loop != null ? song.loop : 0, ch, insts: flat, auto, pan, bus: CS.busOf(song), busA: CS.busAutoOf(song), dac: CS.dacOf ? CS.dacOf(song, proj) : null, mfxA: CS.mfxAutoOf ? CS.mfxAutoOf(song) : null, echo: hw === 'sfc' && CS.echoOf ? CS.echoOf(song) : null, rev: hw === 'ps1' && CS.psxRevOf ? CS.psxRevOf(song) : null, led: hw === 'amiga' && song.led ? 1 : 0, bflt: hw === 'bubble' && song.bflt ? 1 : 0 };
}
CS.compile = compile;
/* the bus faders (12-16 こあ「音源ごとにバストラック」): a fader for each sound chip of the song (a stack's second copy
   its own: '<chip>_2'), song.bus[key] in % (100 = 0 dB, 0 … CS.BUS_MAX; 100 not stored). It is the chip's output
   level (Renderer.setBus: each chip's gain), so the playback, the WAV and the video follow; the NSF, VGM and ROM
   carry the chips' registers and keep their level (as the master fader). */
CS.BUS_MAX = 200;
CS.busKey = c => c.chip + ((c.copy || 1) > 1 ? '_' + c.copy : '');
CS.busVal = (song, k) => { const v = song && song.bus && song.bus[k]; return v != null ? Math.max(0, Math.min(CS.BUS_MAX, +v || 0)) : 100; };
CS.busOf = song => { const B = song && song.bus; if (!B) return null; let o = null; for (const k in B) { const v = CS.busVal(song, k); if (v !== 100) (o || (o = {}))[k] = v / 100; } return o; };
/* the bus tracks' automation (12-17 こあ「バストラックも用意して欲しい、オートメーション用」): a volume line for each
   chip's bus and the master, song.busAuto[key | 'master'] = [[tick, %, bend?], ...] (as a track's vol line: sorted,
   whole ticks, 0 … CS.BUS_MAX / CS.MASTER_MAX). Where a bus has a line it sets the bus's fader over time (the fader's
   own value stands where it has none); the master's line sets the master fader. The playback, the WAV and the video
   follow (Renderer.busGains, frame by frame on the song's tick); the NSF, VGM and ROM keep their level, as the faders. */
CS.BUS_M = 'master';
CS.busMax = k => (k === CS.BUS_M ? CS.MASTER_MAX : CS.BUS_MAX);
/* a bus track's row in the arrangement (12-17): id '@' + the bus key ('@master' the master). Its one line is 'vol' (the
   bus fader's, kept in song.busAuto), so the automation editor works on it as on a channel's volume line */
CS.isBusId = id => typeof id === 'string' && id.charCodeAt(0) === 64;
CS.busKeyOf = id => id.slice(1);
CS.busPts = (song, k) => { const P = song && song.busAuto && song.busAuto[k]; return P && P.length ? P : null; };
CS.busAutoOf = song => { const B = song && song.busAuto; if (!B) return null; let o = null; for (const k in B) { const P = CS.busPts(song, k); if (P) (o || (o = {}))[k] = P; } return o; };
// the fader's value at a tick: its line where it has one, else the fader (k: a bus key or 'master'; p the project)
CS.busAt = (song, k, t, p) => { const P = CS.busPts(song, k); if (P) return Math.max(0, Math.min(CS.busMax(k), CS.autoAt(P, t))); return k === CS.BUS_M ? CS.masterOf(p) : CS.busVal(song, k); };
CS.busClean = function (song) {
  const B = song.busAuto; if (!B) return; const o = {};
  for (const k in B) { const P = (B[k] || []).filter(q => Array.isArray(q) && isFinite(q[0]) && isFinite(q[1])).map(q => { const r = [Math.max(0, Math.round(q[0])), Math.max(0, Math.min(CS.busMax(k), Math.round(q[1] * 10) / 10))]; const c = Math.max(-1, Math.min(1, +q[2] || 0)); if (c) r.push(Math.round(c * 100) / 100); return r; }).sort((a, b) => a[0] - b[0]); const Q = []; for (const q of P) { if (Q.length && Q[Q.length - 1][0] === q[0]) Q[Q.length - 1] = q; else Q.push(q); } if (Q.length) o[k] = Q; }
  if (Object.keys(o).length) song.busAuto = o; else delete song.busAuto;
};
CS.FX_MORE = ['vsl', 'fine', 'ns', 'nss', 'sw', 'doff', 'dz', 'dcut', 'rtg', 'pan'];
// the effects a channel kind can play: the sweep is the 2A03 pulses' own, the sample start and delta the DPCM's
CS.fxFits = function (k, kind, id) {
  if (k === 'sw') return kind === 'pulse' && id !== 'G2';   // the GB's second pulse has no sweep
  if (k === 'pan') return CS.chPans(CS.chan(id));   // a note's own pan: stereo hardware (not the Amiga's fixed sides)
  if (k === 'doff' || k === 'dz') return kind === 'dpcm' && !CS.isPcmCh(CS.chan(id));   // the 2A03's DPCM only
  if (k === 'dcut') return kind === 'dpcm';
  if (kind === 'dpcm') return k === 'rtg';
  if (kind === 'noise' && k === 'fine') return false;
  return true;
};
CS.fxMore = function (fx, kind, id) {
  let o = null;
  for (const k of CS.FX_MORE) if (fx[k] != null && (fx[k] !== 0 || k === 'dz' || k === 'pan') && CS.fxFits(k, kind, id)) (o || (o = {}))[k] = fx[k];   // Z00 is a delta of 0
  if (o && o.ns && !o.nss) o.nss = 16;
  if (o && o.nss && !o.ns) delete o.nss;
  return o;
};
// the mixer: a channel's fader (track.mix, % — 100 as written, 0 silent, up to 150), applied where the notes become the
// chip's volume, so the NSF, the ROM and every export play the same balance. The triangle and DPCM have no volume:
// for them it is on or off.
CS.MIX_MAX = 150;
/* the master fader (proj.master, % like a channel's: 100 as made, 0 silent, up to MASTER_MAX ≈ +6 dB): a gain on the
   whole mix before the output stage's soft knee (render.js), so the WAV / video exports, the preview and the VGM's
   volume field follow it. The NSF, the ROM and MIDI are the chip's own registers or notes: they keep their level. */
CS.MASTER_MAX = 200;
CS.masterOf = p => (p && p.master != null ? Math.max(0, Math.min(CS.MASTER_MAX, +p.master || 0)) : 100);
CS.masterDb = v => (v <= 0 ? '−∞ dB' : (v >= 100 ? '+' : '−') + Math.abs(20 * Math.log10(v / 100)).toFixed(1) + ' dB');
CS.mixOf = function (song, id) {
  const tr = song && song.tracks && song.tracks[id], m = tr && tr.mix != null ? Math.max(0, Math.min(CS.MIX_MAX, tr.mix)) / 100 : 1;
  const c = CS.chan(id); return c && (c.kind === 'tri' || c.kind === 'dpcm') ? (m > 0 ? 1 : 0) : m;
};
/* Volume automation: a line drawn over time on a channel (track.auto.vol = [[tick, %], ...], sorted, 0-150 with 100
   as written), a gain on top of the fader that changes while a note sounds (a fade, a swell). Straight lines between
   the points, the first value before the first point, the last after the last. The triangle and DPCM have no volume:
   above 0 they play, at 0 they are silent (a DPCM sample starting there is not played). */
CS.AUTO_MAX = 150;
/* The lines a channel can draw (track.auto[k]):
   vol  the channel's volume, the mixer's fader moving over time (% like track.mix; while it has a line the fader
        follows it and the line, not the fader, sets the level),
   exp  expression, a gain on top of the fader that leaves the fader alone (100 as written),
   mod  modulation 0-127: a vibrato whose depth goes with it (track.modR its speed, track.modD the depth in semitones
        at 127),
   pb   pitch bend -100..100 % of the bend range (track.pbr semitones, 1-24); track.pbs bends in whole semitones (steps),
   pan  the pan, -100 (left) … 100 (right), on stereo hardware only (CS.autoFits): the mixer's panner moving over time
        (while it has a line the panner follows it; the GB has left, both and right, so the line is read in thirds).
        A note's own pan (fx.pan) still wins while it holds. */
CS.AUTO_KEYS = ['vol', 'exp', 'mod', 'pb', 'pan'];
CS.AUTO = { vol: { lo: 0, hi: 150 }, exp: { lo: 0, hi: 150 }, mod: { lo: 0, hi: 127 }, pb: { lo: -100, hi: 100 }, pan: { lo: -100, hi: 100 } };
/* [12-17 こあ「任意のパラメータをオートメーション」] a line for any of the sound's knobs: track.auto['p:<path>'], the path
   into the instrument's zone as the voice reads it (resolve: 'sid.fc', 'fm.ops.1.tl', 'np' …). While the channel has
   such a line its value stands in for the instrument's own, frame by frame, for every note the channel plays (the
   instrument itself is not changed; another channel playing it keeps its own value). Picked by clicking the knob
   (the lane's list → "pick a parameter"); a line keeps its points until it is taken out with the list's −. The
   registry: which knobs can be moved so (the voice reads them every frame), their range, step and name; `kinds` the
   channel kinds whose panel shows the knob. Live notes played by hand keep the instrument's values. */
const PAR = [];
const par = (p, kinds, lo, hi, n, o) => PAR.push(Object.assign({ p, kinds, lo, hi, n, st: 1 }, o || {}));
{
  const sg = v => (v > 0 ? '+' : '') + v, pc = d => v => Math.round(v / d * 100) + '%';
  par('d', ['pulse', 'mpulse'], 0, 3, 'DUTY', { g: 'voice', f: v => ['12.5%', '25%', '50%', '75%'][v] });
  par('d', ['vpulse'], 0, 7, 'DUTY', { g: 'voice', f: v => (v + 1) + '/16' });
  par('mode', ['noise'], 0, 1, 'MODE', { g: 'voice' });
  par('cspd', ['pulse', 'mpulse', 'vpulse', 'tri', 'saw', 'fm', 'fds', 'n163', 'ay', 'gbwave', 'pcewave', 'sccwave', 'kwave', 'fm4', 'sid', 'brr', 'paula', 'vag', 'sn'], 1, 8, '@chordSpd', { g: 'chord', f: v => v + 'f' });
  par('np', ['ay'], 0, 31, 'N', { g: 'ay' });
  par('envX', ['ay'], -2, 4, 'E', { g: 'ay', f: sg });
  par('fmod.depth', ['fds'], 0, 63, '@modDepth', { g: 'fds' });
  par('fmod.delay', ['fds'], 0, 60, '@modDelay', { g: 'fds', f: v => v + 'f' });
  par('fmod.rate', ['fds'], 0, 4095, '@modRate', { g: 'fds' });   // (the rate in Hz-like steps; the ratio mode's knob is not offered)
  par('fm.alg', ['fm4'], 0, 7, 'ALG', { g: 'fm4' });
  par('fm.fb', ['fm4'], 0, 7, 'FB', { g: 'fm4' });
  par('fm.lfo', ['fm4'], 0, 8, 'LFO', { g: 'fm4' });
  par('fm.pms', ['fm4'], 0, 7, 'PMS', { g: 'fm4' });
  par('fm.ams', ['fm4'], 0, 3, 'AMS', { g: 'fm4' });
  par('fm.ne', ['fm4'], 0, 32, 'NOISE', { g: 'fm4', f: v => (v ? String(v) : 'OFF') });
  for (let k = 0; k < 4; k++) for (const [key, hi, n, lo, f] of [['ar', 31, 'AR'], ['dr', 31, 'DR'], ['sr', 31, 'SR'], ['rr', 15, 'RR'], ['sl', 15, 'SL'], ['tl', 127, 'TL'], ['ml', 15, 'MUL', 0, v => (v ? '×' + v : '×½')], ['dt', 3, 'DT', -3, sg], ['ks', 3, 'KS'], ['dt2', 3, 'DT2']])
    par('fm.ops.' + k + '.' + key, ['fm4'], lo || 0, hi, 'OP' + (k + 1) + ' ' + n, { g: 'fm4', f });
  for (const [key, hi, n] of [['a', 15, 'A'], ['d', 15, 'D'], ['s', 15, 'S'], ['r', 15, 'R'], ['res', 15, 'RES']]) par('sid.' + key, ['sid'], 0, hi, n, { g: key === 'res' ? 'sidFlt' : 'sid' });
  par('sid.pw', ['sid'], 0, 4095, 'PW', { g: 'sid', st: 16, f: pc(4095) });
  par('sid.pwd', ['sid'], 0, 2047, 'PWM', { g: 'sid', st: 16, f: v => (v ? pc(4095)(v) : 'OFF') });
  par('sid.pws', ['sid'], 0, 255, 'PWM RATE', { g: 'sid', f: v => (v ? v + 'f' : 'OFF') });
  par('sid.fc', ['sid'], 0, 2047, 'CUT', { g: 'sidFlt', st: 8 });
  par('sid.fcs', ['sid'], -64, 64, 'SWEEP', { g: 'sidFlt', f: sg });
  par('sid.fld', ['sid'], 0, 2047, 'LFO', { g: 'sidFlt', st: 8, f: v => (v ? '+' + v : 'OFF') });
  par('sid.flr', ['sid'], 0, 255, 'LFO RATE', { g: 'sidFlt', f: v => (v ? v + 'f' : 'OFF') });
  for (const [key, hi, n] of [['a', 15, 'A'], ['d', 7, 'D'], ['sl', 7, 'SL'], ['sr', 31, 'SR'], ['rel', 31, 'REL']]) par('spc.' + key, ['brr'], 0, hi, n, { g: 'spc' });
  par('spc.gain', ['brr'], 0, 127, 'GAIN', { g: 'spc', f: pc(127) });
  for (const [key, hi, n] of [['ar', 127, 'AR'], ['dr', 15, 'DR'], ['sl', 15, 'SL'], ['sr', 127, 'SR'], ['rr', 31, 'RR']]) par('psx.' + key, ['vag'], 0, hi, n, { g: 'psx' });
}
CS.PARAMS = PAR;
CS.isPar = k => typeof k === 'string' && k.startsWith('p:');
// the registry's entry for line k on channel id (its kind's: a path can mean a different range on another kind)
CS.parDef = function (k, id) {
  if (!CS.isPar(k)) return null;
  if (k.startsWith('p:mfx.')) return CS.mfxPar && (!id || id === '@' + CS.BUS_M) ? CS.mfxPar(k.slice(2)) : null;   // (the master's inserts, mfx.js)
  const p = k.slice(2), c = id ? CS.chan(id) : null;
  return PAR.find(e => e.p === p && (!c || e.kinds.includes(c.kind))) || null;
};
// a line's range: the built-in lines', or the parameter's
CS.autoR = (k, id) => (k === 'vol' && CS.isBusId(id) ? { lo: 0, hi: CS.busMax(CS.busKeyOf(id)) } : CS.AUTO[k] || CS.parDef(k, id) || CS.parDef(k) || null);
// the lines a channel's track holds, the built-in ones first
CS.autoKeysOf = function (tr, more) {
  const o = CS.AUTO_KEYS.slice(); for (const A of [tr && tr.auto, more]) if (A) for (const k in A) if (CS.isPar(k) && !o.includes(k) && CS.parDef(k)) o.push(k);
  return o;
};
// a parameter's value as its knob reads it
CS.parFmt = (k, v, id) => { const D = CS.parDef(k, id); if (!D) return String(v); const r = Math.round(v / D.st) * D.st; return D.f ? D.f(r) : String(r); };
// a parameter line's resting value: where it starts (the value the knob had when it was picked); a built-in line's own
CS.autoDef = (k, tr) => {
  if (CS.isPar(k)) { const P = tr && tr.auto && tr.auto[k]; if (P && P.length) return P[0][1]; const D = CS.parDef(k); return D ? Math.max(D.lo, Math.min(D.hi, D.d != null ? D.d : 0)) : 0; }
  return k === 'vol' ? (tr && tr.mix != null ? tr.mix : 100) : k === 'exp' ? 100 : k === 'pan' ? (tr && tr.pan ? Math.max(-100, Math.min(100, tr.pan)) : 0) : 0;
};
// whether channel id can have line k: the pan only where the channel can be panned (CS.chPans); a parameter where its knob is
CS.autoFits = (k, id) => (CS.isBusId(id) ? k === 'vol' || (id === '@' + CS.BUS_M && !!CS.parDef(k, id)) : CS.isPar(k) ? !!CS.parDef(k, id) && !!CS.chan(id) : k !== 'pan' || CS.chPans(CS.chan(id)));
/* [12-17 こあ「オートメーションに MIDI の CC も好きにセット、定番のものは標準でその通りに」] each line's MIDI
   controller: track.cc[k] = 0-119 (a control change number), 128 (the pitch bend wheel) or -1 (none); not set, the
   standard one (CS.CC_STD: the volume CC 7, expression 11, modulation 1, pan 10, the bend the wheel, and on the sounds
   the GM2 sound controllers: the cutoff 74, resonance 71, attack 73, decay 75, release 72, vibrato rate / depth / delay
   76-78). A controller moved while automation is recorded writes every line set to it (autorec.js); the MIDI file
   export writes each line as its controller (smf.js). 120-127 are the channel mode messages, not offered. */
CS.CC_PB = 128;
CS.CC_STD = { vol: 7, exp: 11, mod: 1, pan: 10, pb: 128,
  'p:sid.fc': 74, 'p:sid.res': 71, 'p:sid.a': 73, 'p:sid.d': 75, 'p:sid.r': 72,
  'p:spc.a': 73, 'p:spc.d': 75, 'p:spc.rel': 72, 'p:psx.ar': 73, 'p:psx.dr': 75, 'p:psx.rr': 72,
  'p:fmod.rate': 76, 'p:fmod.depth': 77, 'p:fmod.delay': 78 };
CS.ccOk = v => v === -1 || v === 128 || (Number.isInteger(v) && v >= 0 && v < 120);
CS.ccDef = k => (Object.prototype.hasOwnProperty.call(CS.CC_STD, k) ? CS.CC_STD[k] : -1);
CS.ccOf = (tr, k) => { const v = tr && tr.cc ? tr.cc[k] : null; return v != null && CS.ccOk(v) ? v : CS.ccDef(k); };
// the standard names (the MIDI 1.0 / GM2 table, as DAWs show them)
CS.CC_NAMES = { 0: 'Bank Select', 1: 'Modulation', 2: 'Breath', 4: 'Foot Pedal', 5: 'Portamento Time', 6: 'Data Entry', 7: 'Volume', 8: 'Balance', 10: 'Pan', 11: 'Expression', 12: 'Effect 1', 13: 'Effect 2',
  16: 'General 1', 17: 'General 2', 18: 'General 3', 19: 'General 4', 32: 'Bank Select LSB', 38: 'Data Entry LSB', 64: 'Sustain', 65: 'Portamento', 66: 'Sostenuto', 67: 'Soft Pedal', 68: 'Legato', 69: 'Hold 2',
  70: 'Sound Variation', 71: 'Resonance', 72: 'Release Time', 73: 'Attack Time', 74: 'Cutoff', 75: 'Decay Time', 76: 'Vibrato Rate', 77: 'Vibrato Depth', 78: 'Vibrato Delay', 79: 'Sound Ctrl 10',
  80: 'General 5', 81: 'General 6', 82: 'General 7', 83: 'General 8', 84: 'Portamento Ctrl', 88: 'Hi-Res Velocity', 91: 'Reverb', 92: 'Tremolo', 93: 'Chorus', 94: 'Detune', 95: 'Phaser',
  96: 'Data +1', 97: 'Data −1', 98: 'NRPN LSB', 99: 'NRPN MSB', 100: 'RPN LSB', 101: 'RPN MSB' };
CS.ccName = v => (v === 128 ? 'Pitch Bend' : v < 0 ? '' : CS.CC_NAMES[v] || (v >= 33 && v <= 63 ? 'LSB ' + (v - 32) : ''));   // ('' : undefined in the table)
CS.ccLabel = v => (v === 128 ? 'PB' : v < 0 ? '—' : String(v));
/* a controller's value onto line k's range (0-127; the bend wheel: 0-16383, bend true) and back (the MIDI file):
   lines that swing both ways (the pan, the bend, a ±knob) from the middle, the volume as CC 7 reads it (100 = as
   written, up to 127), the expression 127 = 100 %, the rest across the range in the knob's steps */
CS.ccIn = function (k, id, v, bend) {
  const R = CS.autoR(k, id); if (!R) return null; const u = bend ? v / 16383 : v / 127, mid = bend ? 8192 : 64, top = bend ? 8191 : 63;
  if (R.lo < 0 && R.hi > 0 && R.lo === -R.hi) return (v - mid) / (v >= mid ? top : mid) * R.hi;
  if (k === 'vol' && !CS.isBusId(id)) return Math.min(R.hi, u * 127);
  if (k === 'exp') return u * 100;
  const x = R.lo + u * (R.hi - R.lo); return Math.max(R.lo, Math.min(R.hi, R.st ? Math.round(x / R.st) * R.st : x));
};
CS.ccOut = function (k, id, x, bend) {
  const R = CS.autoR(k, id); if (!R) return bend ? 8192 : 0; const top = bend ? 16383 : 127, mid = bend ? 8192 : 64;
  let u;
  if (R.lo < 0 && R.hi > 0 && R.lo === -R.hi) { const s = Math.max(-1, Math.min(1, x / R.hi)); return Math.max(0, Math.min(top, Math.round(mid + s * (s < 0 ? mid : top - mid)))); }
  if (k === 'vol' && !CS.isBusId(id)) u = x / 127; else if (k === 'exp') u = x / 100; else u = (x - R.lo) / ((R.hi - R.lo) || 1);
  return Math.max(0, Math.min(top, Math.round(u * top)));
};
/* an instrument (the voice's flat zone) with the parameter lines' values standing in: copied only along the paths
   (the rest shared, so the waves and tables keep their identity), a path through nothing (no FDS modulator) skipped */
CS.parInst = function (base, paths, vals) {
  const o = Object.assign({}, base), made = new Set([o]);
  for (let j = 0; j < paths.length; j++) {
    const P = paths[j]; let x = o, ok = true;
    for (let i = 0; i < P.length - 1; i++) {
      const y = x[P[i]]; if (y == null || typeof y !== 'object') { ok = false; break; }
      let z = y; if (!made.has(y)) { z = Array.isArray(y) ? y.slice() : Object.assign({}, y); made.add(z); x[P[i]] = z; }
      x = z;
    }
    if (ok) x[P[P.length - 1]] = vals[j];
    if (P.length === 1 && P[0] === 'd') o.duty = null;   // (the duty line moves the duty itself: the zone's duty macro gives way to it)
  }
  return o;
};
// a pan as the panner reads it: C, L50, R100
CS.panLabel = v => { v = Math.round(v); return v === 0 ? 'C' : (v < 0 ? 'L' : 'R') + Math.abs(v); };
// the pan at a tick: its pan line where it has one, else track.pan
CS.panAt = function (song, id, t) { const P = CS.autoPts(song, id, 'pan'); return P ? Math.max(-100, Math.min(100, CS.autoAt(P, t, 0))) : CS.panOf(song, id); };
CS.modRate = tr => (tr && tr.modR > 0 ? Math.min(32, tr.modR) : 6);
CS.modDepth = tr => (tr && tr.modD > 0 ? Math.min(2, tr.modD) : 0.5);
CS.pbRange = tr => (tr && tr.pbr > 0 ? Math.min(24, Math.round(tr.pbr)) : 2);
// a bend value (-100..100) on the range's whole semitones, where the bend goes in steps
CS.pbSnap = (v, range) => Math.round(v / 100 * range) / range * 100;
CS.autoPts = function (song, id, k) { if (CS.isBusId(id)) { if (k === 'vol') return CS.busPts(song, CS.busKeyOf(id)); const M = id === '@' + CS.BUS_M && song && song.mfxAuto, P = M && M[k]; return P && P.length ? P : null; } const tr = song && song.tracks && song.tracks[id], P = tr && tr.auto && tr.auto[k || 'exp']; return P && P.length ? P : null; };
CS.autoAt = function (P, t, def) {
  if (!P || !P.length) return def == null ? 100 : def; if (t <= P[0][0]) return P[0][1]; const n = P.length; if (t >= P[n - 1][0]) return P[n - 1][1];
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m][0] <= t) lo = m; else hi = m; }
  const a = P[lo], b = P[hi]; return b[0] === a[0] ? b[1] : a[1] + (b[1] - a[1]) * CS.autoBend((t - a[0]) / (b[0] - a[0]), a[2] || 0);
};
/* a segment's curve: the point that starts it may carry a bend c (-1..1, third value of the point). 0 is a straight
   line; above 0 the change comes late (slow, then fast), below 0 early (fast, then slow) */
CS.autoBend = (u, c) => (!c ? u : c > 0 ? Math.pow(u, 1 + 4 * c) : 1 - Math.pow(1 - u, 1 - 4 * c));
/* the line with a point at t: a straight segment just gets one; a curved one becomes short straight pieces (every
   2 ticks), so it keeps its shape when it is cut there (the arrangement's block edits) */
CS.autoCut = function (P, t) {
  if (!P || !P.length || t <= P[0][0] || t >= P[P.length - 1][0] || P.some(q => q[0] === t)) return P;
  const k = P.findIndex(q => q[0] > t) - 1, a = P[k], b = P[k + 1], out = P.slice(0, k);
  if (!a[2]) out.push(a, [t, CS.autoAt(P, t)]);
  else { out.push([a[0], a[1]]); for (let x = a[0] + 2; x < b[0]; x += 2) out.push([x, Math.round(CS.autoAt(P, x) * 10) / 10]); if (!out.some(q => q[0] === t)) out.push([t, CS.autoAt(P, t)]); out.sort((p, q) => p[0] - q[0]); }
  return out.concat(P.slice(k + 1));
};
// the fader and the automation together at a tick, as a gain (where one number a note is wanted: BITBOX, the tracker)
CS.gainAt = function (song, id, t) {
  const V = CS.autoPts(song, id, 'vol'), m = V ? Math.max(0, Math.min(CS.MIX_MAX, CS.autoAt(V, t))) / 100 : CS.mixOf(song, id), P = CS.autoPts(song, id, 'exp');
  const c = CS.chan(id), oo = c && (c.kind === 'tri' || c.kind === 'dpcm'); if (oo && V) return m > 0 ? 1 : 0;
  if (!P || m <= 0) return m; const g = CS.autoAt(P, t) / 100; return oo ? (g > 0 ? m : 0) : m * g;
};
// the fader at a tick: its volume line where it has one, else track.mix (%)
CS.faderAt = function (song, id, t) { const V = CS.autoPts(song, id, 'vol'); if (V) return Math.max(0, Math.min(CS.MIX_MAX, CS.autoAt(V, t))); const tr = song && song.tracks[id]; return tr && tr.mix != null ? tr.mix : 100; };
// a channel's automation cleaned: points sorted, ticks whole and >= 0, values 0-150, one point a tick (the last kept)
CS.autoClean = function (tr) {
  if (!tr) return;
  if (tr.modR != null) { const r = Math.round(+tr.modR); if (r > 0 && r !== 6) tr.modR = Math.min(32, r); else delete tr.modR; }
  if (tr.modD != null) { const d = Math.round(+tr.modD * 100) / 100; if (d > 0 && d !== 0.5) tr.modD = Math.min(2, d); else delete tr.modD; }
  if (tr.pbr != null) { const r = Math.round(+tr.pbr); if (r > 0 && r !== 2) tr.pbr = Math.min(24, r); else delete tr.pbr; }
  if (tr.pbs != null) { if (tr.pbs) tr.pbs = true; else delete tr.pbs; }
  if (tr.cc) { for (const k in tr.cc) { const v = tr.cc[k]; if (!CS.ccOk(v) || v === CS.ccDef(k) || !CS.autoR(k)) delete tr.cc[k]; } if (!Object.keys(tr.cc).length) delete tr.cc; }
  if (!tr.auto) return;
  for (const k in tr.auto) {
    const R = CS.autoR(k); if (!R) { delete tr.auto[k]; continue; } const P = Array.isArray(tr.auto[k]) ? tr.auto[k] : [];
    const val = v => Math.max(R.lo, Math.min(R.hi, R.st ? Math.round(v / R.st) * R.st : Math.round(v * 10) / 10));   // (a parameter: its knob's steps)
    const by = new Map(); for (const q of P) { if (!Array.isArray(q) || !isFinite(q[0]) || !isFinite(q[1])) continue; const c = isFinite(q[2]) ? Math.max(-1, Math.min(1, Math.round(q[2] * 100) / 100)) : 0; by.set(Math.max(0, Math.round(q[0])), c ? [val(q[1]), c] : [val(q[1])]); }
    const out = [...by.entries()].sort((a, b) => a[0] - b[0]).map(([t, v]) => [t, ...v]);
    if (out.length) tr.auto[k] = out; else delete tr.auto[k];
  }
  if (!Object.keys(tr.auto).length) delete tr.auto;
};
// the 0-15 a fader leaves of a note's volume, where a whole number is wanted (the tracker's column, BITBOX's v)
CS.mixVol = (vol, g) => (g === 1 || vol <= 0 ? vol : g <= 0 ? 0 : Math.max(1, Math.min(15, Math.round(vol * g))));
// a note's volume 0-15: the velocity through the layer's curve, then an echo's fade (n.ea)
CS.noteVol = function (dpcm, L, n) {
  if (dpcm) return 15;
  const v = L && L.velVol === false ? 15 : velVol(n.v, (L && L.curve) || 1);
  return n.ea != null ? Math.max(1, Math.round(v * n.ea)) : v;
};
/* An echo channel: a free channel that plays another channel's notes later and softer, the chiptune way to a delay
   (one repeat) or a reverb-like tail (several repeats close together, each fading). track.echo = { src: channel id,
   delay: ticks, taps: 1-4 repeats, fade: % of the volume kept each repeat, tr: semitones, inst: -1 or the instrument
   to play them with }. The channel's own notes are kept but not played while it echoes. The channel is one voice, so a
   repeat cuts the one before it; repeats that land on the same tick keep the earlier (louder) one, and nothing spills
   past the song's end. */
CS.echoOK = function (kindA, kindB) { const m = k => (k === 'noise' || k === 'dpcm' ? k : 'tone'); return m(kindA) === m(kindB); };
CS.trackNotes = function (song, id, seen) {
  const tr = song.tracks && song.tracks[id]; if (!tr) return [];
  const E = tr.echo; if (!E || !E.src || E.src === id) return CS.regApply(song, id, tr.notes || []);
  seen = seen || new Set([id]); if (seen.has(E.src)) return []; seen.add(E.src);
  const cA = CS.chan(id), cB = CS.chan(E.src); if (!cA || !cB || !CS.echoOK(cA.kind, cB.kind)) return [];
  const src = CS.playNotes(song, E.src, seen); if (!src.length) return [];
  const taps = Math.max(1, Math.min(4, E.taps || 1)), delay = Math.max(1, E.delay || 1), fade = Math.max(0.05, Math.min(1, (E.fade != null ? E.fade : 50) / 100));
  const tone = cA.kind !== 'noise' && cA.kind !== 'dpcm', tr2 = tone ? (E.tr || 0) : 0, len = song.len, byT = new Map();
  for (let k = 1; k <= taps; k++) for (const n of src) {
    const t = n.t + delay * k; if (t >= len) continue;
    const p = Math.max(0, Math.min(127, n.p + tr2));
    const m = Object.assign({}, n, { t, p, ea: (n.ea != null ? n.ea : 1) * Math.pow(fade, k), tap: k });
    if (E.inst != null && E.inst >= 0) m.i = E.inst;
    const g = byT.get(t); if (!g || g[0].tap > k) byT.set(t, [m]); else if (g[0].tap === k) g.push(m);
  }
  const ts = [...byT.keys()].sort((a, b) => a - b), out = [];
  ts.forEach((t, j) => { const end = j + 1 < ts.length ? ts[j + 1] : len; for (const m of byT.get(t)) { m.d = Math.max(1, Math.min(m.d, end - t)); delete m.tap; out.push(m); } });
  return out;
};
/* [12-17 こあ] the region parameters (Logic's region inspector): a hand-drawn region (song.regions = [{ ch, at, n }],
   bars) may carry tr (semitones), ft (fine tune, 1/16 semitone), dl (delay, frames: + later, − earlier) and lp (loop:
   the region repeats until the channel's next region or the song's end). They are applied where the notes are played
   (playback and every export read CS.playNotes), so the notes stay where they are written in the editors. */
CS.RP_KEYS = ['tr', 'ft', 'dl', 'lp'];
CS.RP_LIM = { tr: 48, ft: 16, dl: 48 };
// what a channel takes: no transpose where a note is a sample or a drum (DPCM, the rhythm rows), no fine tune on noise
CS.rpCan = (c, k) => !!c && (k === 'tr' ? c.kind !== 'dpcm' && !(CS.isDrumK && CS.isDrumK(c.kind)) : k === 'ft' ? CS.fxFits('fine', c.kind, c.id) : true);
CS.rpHas = R => !!R && !!(R.tr || R.ft || R.dl || R.lp);
// the bar where a looped region's repeats stop: the channel's next region (a hand region, a linked place, a note), else
// the song's end
CS.regLoopEnd = function (song, id, R, tm) {
  tm = tm || CS.TM(song); const bar = song.bar, e = R.at + R.n, eF = tm.at(e * bar), bOf = t => Math.floor(tm.step(t) / bar + 1e-9);
  let nx = Math.max(e, Math.ceil(tm.step(song.len) / bar - 1e-9));
  for (const Q of song.regions || []) if (Q.ch === id && Q.at >= e && Q.at < nx) nx = Q.at;
  for (const L of song.links || []) if (L.ch === id) for (const t of L.at) { const b = bOf(t); if (b >= e && b < nx) nx = b; }
  const tr = song.tracks && song.tracks[id];
  if (tr) for (const n of tr.notes || []) if (n.t >= eF) { const b = bOf(n.t); if (b < nx) nx = b; }
  return nx;
};
CS.regApply = function (song, id, N) {
  const RR = (song.regions || []).filter(R => R.ch === id && CS.rpHas(R)); if (!RR.length || !CS.TM || !N.length) return N;
  const tm = CS.TM(song), bar = song.bar, len = song.len, c = CS.chan(id), kind = c ? c.kind : '';
  const canTr = CS.rpCan(c, 'tr'), hi = kind === 'noise' ? 15 : 127, canFt = CS.rpCan(c, 'ft');
  const spans = RR.map(R => ({ R, a: tm.at(R.at * bar), e: tm.at((R.at + R.n) * bar) })).sort((p, q) => p.a - q.a);
  const out = [];
  const put = (n, t, d, R) => {
    if (R.dl) t += R.dl;
    if (t < 0) { d += t; t = 0; } if (d < 1 || t >= len) return;
    const m = Object.assign({}, n, { t, d });
    if (R.tr && canTr) m.p = Math.max(0, Math.min(hi, n.p + R.tr));
    if (R.ft && canFt) { const f = Object.assign({}, n.fx || {}); f.fine = Math.max(-64, Math.min(63, (f.fine || 0) + R.ft)); if (!f.fine) delete f.fine; m.fx = f; }
    out.push(m);
  };
  for (const n of N) {
    const S = spans.find(q => n.t >= q.a && n.t < q.e); if (!S) { out.push(n); continue; }
    put(n, n.t, n.d, S.R);
    if (!S.R.lp) continue;
    const w = S.e - S.a, end = tm.at(CS.regLoopEnd(song, id, S.R, tm) * bar);
    for (let k = 1; w > 0 && n.t + k * w < end; k++) put(n, n.t + k * w, Math.min(n.d, end - (n.t + k * w)), S.R);
  }
  out.sort((p, q) => p.t - q.t);
  return out;
};
/* [12-17 こあ] the notes a channel plays: its notes (or its echoes) but the muted ones (note.mu: M on picked notes or
   regions). Playback and the exports read this; the editors still show the muted notes, greyed */
CS.playNotes = function (song, id, seen) { const N = CS.trackNotes(song, id, seen); return N.some(n => n.mu) ? N.filter(n => !n.mu) : N; };
// a channel's notes grouped by start tick (sorted by pitch inside a group; the same pitch twice counts once)
CS.chordGroups = function (notes, mono) {
  const N = notes.slice().sort(mono ? (a, b) => a.t - b.t : (a, b) => a.t - b.t || a.p - b.p), out = [];   // mono: the last written wins
  for (const n of N) {
    const g = out.length ? out[out.length - 1] : null;
    if (g && g[0].t === n.t) { if (!mono && !g.some(m => m.p === n.p)) g.push(n); else if (mono) g[0] = n; }
    else out.push([n]);
  }
  return out;
};
// the order a chord's notes are played in: offsets from the lowest, by the layer's direction
CS.chordSeq = function (off, dir) {
  const up = off.slice().sort((a, b) => a - b);
  if (dir === 1) return up.reverse();
  if (dir === 2) return up.length > 2 ? up.concat(up.slice(1, -1).reverse()) : up;
  if (dir === 3) return up.slice().reverse().concat(up.slice(1, -1));
  return up;
};

/* ---------------- the voice ---------------- */
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function seq(m, i, released) {   // FamiTracker-style step: [value, next index]
  const arr = m.v, len = arr.length, loop = m.loop != null ? m.loop : -1, rel = m.rel != null ? m.rel : -1;
  const val = arr[Math.min(i, len - 1)];
  let nx = i + 1;
  if (!released && rel >= 0 && rel < len) { if (nx >= rel) nx = loop >= 0 && loop < rel ? loop : rel - 1; }
  else if (nx >= len) nx = loop >= 0 && (rel < 0 || loop >= rel) ? loop : len - 1;
  return [val, Math.max(0, nx)];
}
const VRC7_RATE = 3579545 / 72;   // the OPLL's sample rate: f = fnum × rate / 2^(19 - block)
function sameArr(a, b) { if (a === b) return true; if (!a || !b || a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
// an N163 wave fitted to the room its channel has: a multiple of 4 samples, at most `max`
function fitWave(w, max) {
  let L = Math.max(4, Math.min(max, w.length)) & ~3; if (L === w.length) return w;
  const o = []; for (let i = 0; i < L; i++) o.push(w[Math.floor(i * w.length / L)] & 15); return o;
}
CS.fitWave = fitWave;
// a GB wave: always 32 samples of 0-15
function fit32(w, top) { if (w.length === 32) return w; const o = []; for (let i = 0; i < 32; i++) o.push(Math.min(top || 15, w[Math.floor(i * w.length / 32)] | 0)); return o; }
/* GB noise: the 16 rows a noise channel has (0 the highest) on the nearest of the DMG's clock settings (NR43: the
   divider r and the shift s, 262144 / r / 2^s Hz, r 0 = ½), so a drum written for one plays alike on the other */
CS.NOISE_NP = [4, 8, 16, 32, 64, 96, 128, 160, 202, 254, 380, 508, 762, 1016, 2034, 4068];   // the 2A03 noise's periods, by row
const GB_NOISE = (function () {
  const NP = CS.NOISE_NP;
  return NP.map(p => { const want = Math.log2(CPU / p); let best = 0, bd = 1e9; for (let r = 0; r < 8; r++) for (let sh = 0; sh < 14; sh++) { const d = Math.abs(Math.log2(262144 / (r || 0.5) / (1 << sh)) - want); if (d < bd - 1e-9) { bd = d; best = (sh << 4) | r; } } return best; });
})();
CS.GB_NOISE = GB_NOISE;
class Voice {
  constructor(c) { this.c = c; this.kind = c.kind; this.nC = 1; this.reset(); }
  reset() {
    this.inst = null; this.instB = null; this.parI = null; this.parK = null; this.on = false; this.gate = 0; this.vol = 15; this.pitch = 60; this.target = 60; this.slide = 0;
    this.iv = 0; this.ia = 0; this.ip = 0; this.id = 0; this.pacc = 0; this.rel = false; this.vibD = 0; this.vibS = 0; this.vibP = 0;
    this.dutyO = -1; this.outVol = 0; this.duty = 2; this.per = 0; this.nidx = 0; this.mode = 0; this.dmc = -1; this.note = -1;
    // expansion chips
    this.key = false; this.retrig = false; this.blk = -1; this.fnum = 0; this.patch = 1; this.custPend = false;
    this.wave = null; this.wLoaded = null; this.ph = 0; this.pcOn = false; this.phPer = 0; this.modLoaded = null; this.modReset = false; this.age = 0; this.envPend = false; this.dirty = true;
    this.cseq = null; this.cAge = 0; this.ag = 1; this.bend = 0; this.modD = 0; this.modS = 0; this.modP = 0;
    this.x = null; this.vacc = 0; this.rtgAt = 0; this.sw = 0; this.swPend = false; this.perForce = false; this.retrigDmc = false;
    this.drums = 0; this.dtrig = false; this.dat = null;   // the OPLL's rhythm section: the drums struck, their attenuations
    this.gtrig = false; this.gv = -1; this.panO = null; this.panA = null;   // GB: a trigger is due; the volume the channel was last started at
  }
  trigger(n, insts) {
    const inst = insts[n[3]] || insts[0] || {};
    const wasOn = this.on && this.outVol > 0;
    this.inst = this.instB = inst; this.parK = null; this.gate = n[2]; this.vol = n[4]; this.vibD = n[5]; this.vibS = n[6]; this.dutyO = n[8]; this.note = n[1];
    this.cseq = n[10] && n[10].length > 1 ? CS.chordSeq(n[10], inst.cdir || 0) : null; this.cAge = 0;
    const x = this.x = n[11] || null; this.vacc = 0; this.rtgAt = 0;
    this.panO = x && x.pan != null ? x.pan : null;   // a note's own pan (fx.pan) holds until the next note
    if (this.kind === 'pulse') { const sw = x && x.sw ? x.sw | 0x80 : 0; if (sw || this.sw) { this.perForce = true; this.swPend = true; } this.sw = sw; }
    if (this.kind === 'dpcm') { this.dmc = n[1]; this.on = true; this.dAge = 0; return; }
    // a slur keeps the macros running; with a slide too it glides there (a legato portamento), else it jumps
    if (n[9] && wasOn) { this.rel = false; this.wrap = false; if (this.kind === 'pulse' && this.sw) this.gtrig = true; if (n[7] > 0) { this.target = n[1]; this.slide = n[7]; } else { this.pitch = this.target = n[1]; this.slide = 0; } if (this.kind === 'fm' || this.kind === 'fm4' || this.kind === 'sid' || this.kind === 'brr' || this.kind === 'vag') this.key = true; return; }
    this.rel = false; this.wrap = false; this.iv = 0; this.ia = 0; this.ip = 0; this.id = 0; this.pacc = 0; this.on = true; this.age = 0; this.gtrig = true;
    if (n[7] > 0 && wasOn) { this.target = n[1]; this.slide = n[7]; } else { this.pitch = this.target = n[1]; this.slide = 0; }
    if (x && x.ns) { this.target = this.target + x.ns; this.slide = x.nss || 16; }
    if (this.kind === 'noise') this.mode = inst.mode ? 1 : 0;
    if (this.kind === 'fm') { this.key = true; this.retrig = !(n[7] > 0 && wasOn); if (inst.patch === 0 && inst.custom) this.custPend = true; if (!this.slide) this.blk = -1; }
    if (this.kind === 'fm4') { this.key = true; this.retrig = !(n[7] > 0 && wasOn); if (!this.slide) this.blk = -1; }
    if (this.kind === 'sid' || this.kind === 'brr' || this.kind === 'paula' || this.kind === 'vag') { this.key = true; this.retrig = !(n[7] > 0 && wasOn); this.trigAt = ++Voice.trigN; }
    if (this.kind === 'fds') this.modReset = true;
    if (this.kind === 'ay' && inst.env) this.envPend = true;
    if (CS.isDrumK(this.kind)) { this.cseq = null; const N = CS.drumN(this.kind); let b = 0; for (const o of n[10] || [0]) { const r = n[1] + o; if (r >= 0 && r < N) b |= 1 << r; } this.drums = b; this.dtrig = true; }
  }
  release() {
    const v = this.inst && this.inst.vol;
    if (CS.isDrumK(this.kind)) { this.on = false; this.outVol = 0; return; }   // the drum rings on by itself
    if (this.kind === 'fm' || this.kind === 'fm4' || this.kind === 'sid' || this.kind === 'brr' || this.kind === 'vag') { this.key = false; if (v && v.rel != null && v.rel >= 0 && v.rel < v.v.length) { this.rel = true; this.iv = v.rel; } return; }   // the chip's own release rings on
    if (v && v.rel != null && v.rel >= 0 && v.rel < v.v.length) { this.rel = true; this.iv = v.rel; }
    else { this.on = false; this.outVol = 0; }
  }
  frame() {
    const x = this.x;
    if (x && x.rtg && this.on) {   // the retrigger: the note starts over every rtg frames while its gate lasts
      if (this.rtgAt >= x.rtg) {
        this.rtgAt = 0;
        if (this.kind === 'dpcm') { this.retrigDmc = true; this.dAge = 0; }
        else if (!this.rel) { this.iv = 0; this.ia = 0; this.ip = 0; this.id = 0; this.pacc = 0; this.cAge = 0; this.vacc = 0; this.age = 0; this.gtrig = true; if (this.kind === 'fm' || this.kind === 'fm4' || this.kind === 'sid' || this.kind === 'brr' || this.kind === 'paula' || this.kind === 'vag') { this.key = true; this.retrig = true; } if (this.kind === 'fds') this.modReset = true; if (this.kind === 'ay' && this.inst && this.inst.env) this.envPend = true; }
      }
      this.rtgAt++;
    }
    if (this.kind === 'dpcm') {   // a sample plays on past its note, unless the note cuts it (dcut: the tracker's --- on DPCM)
      this.dAge = (this.dAge || 0) + 1;
      if (this.gate > 0 && --this.gate === 0 && x && x.dcut && this.on) { this.on = false; this.dmcStop = true; }
      return;
    }
    if (!this.on) { this.outVol = 0; return; }
    const inst = this.inst || {}, k = this.kind;
    this.age++;
    if (this.gate > 0) { this.gate--; if (this.gate === 0) { this.release(); if (!this.on) return; } }
    let iv = 15;
    if (inst.vol) {
      const [val, nx] = seq(inst.vol, this.iv, this.rel); iv = val;
      if (this.rel && nx === this.iv && (val === 0 || this.wrap) && k !== 'fm' && k !== 'fm4' && k !== 'sid' && k !== 'brr' && k !== 'vag') { this.on = false; this.outVol = 0; return; }   // wrap: let go at the loop playback's turn, a release that holds a level ends there too (Sequencer.cycle)
      this.iv = nx;
    }
    let vol = this.vol;
    if (x && x.vsl) { vol = Math.max(0, Math.min(Math.max(15, this.vol), this.vol + Math.trunc(this.vacc / 8))); this.vacc = Math.max(-128, Math.min(128, this.vacc + x.vsl)); }
    vol *= this.ag;   // the volume automation (CS.autoAt): a gain on the note's volume, frame by frame
    const out = iv > 0 && vol > 0 ? Math.min(15, Math.max(1, Math.ceil(iv * vol / 15 - 1e-9))) : 0;
    let arp = 0;
    if (inst.arp) { const [val, nx] = seq(inst.arp, this.ia, this.rel); arp = val; this.ia = nx; }
    if (this.cseq) { arp += this.cseq[Math.floor(this.cAge / (inst.cspd || 1)) % this.cseq.length]; this.cAge++; }
    if (inst.pit) {
      const p = inst.pit, L = p.v.length;
      if (this.ip < L) { this.pacc += p.v[this.ip]; this.ip++; if (this.ip >= L && p.loop != null && p.loop >= 0) this.ip = p.loop; }
    }
    // the duty macro: pulse width, noise mode, the VRC7 instrument, the FDS / N163 wave, the 5B mixer
    const dflt = k === 'fm' ? inst.patch : k === 'fm4' ? 0 : k === 'sid' ? inst.sid.w : k === 'fds' || k === 'n163' || k === 'gbwave' || k === 'pcewave' || k === 'sccwave' || k === 'kwave' ? 0 : k === 'ay' ? inst.ay : (inst.d != null ? inst.d : 2);
    if (inst.duty) { const [val, nx] = seq(inst.duty, this.id, this.rel); this.duty = val; this.id = nx; }
    else this.duty = dflt;
    if (this.dutyO >= 0) this.duty = this.dutyO;
    if (k === 'noise') { this.mode = this.duty & 1 && inst.duty ? 1 : inst.mode ? 1 : 0; }
    if (this.slide > 0 && this.pitch !== this.target) {
      const d = this.target - this.pitch, st = this.slide / 16;
      this.pitch = Math.abs(d) <= st ? this.target : this.pitch + Math.sign(d) * st;
    }
    let vib = 0;
    if (this.vibD > 0) { this.vibP += this.vibS / 64; vib = Math.sin(this.vibP * 2 * Math.PI) * this.vibD / 16; }
    // the channel's modulation (a vibrato its automation sets the depth of) and pitch bend
    if (this.modD > 0) { this.modP += this.modS / 64; vib += Math.sin(this.modP * 2 * Math.PI) * this.modD; } else this.modP = 0;
    if (k === 'noise') { this.nidx = Math.max(0, Math.min(15, Math.round(this.pitch + this.bend) + arp)); this.outVol = out; return; }
    if (CS.isDrumK(k)) { this.outVol = out; return; }
    const f = mtof(this.pitch + arp + this.pacc / 16 + vib + this.bend + (x && x.fine ? x.fine / 16 : 0));
    this.fHz = f;
    if (k === 'tri') this.per = Math.max(2, Math.min(2047, Math.round(CPU / (32 * f) - 1)));
    else if (k === 'saw') this.per = Math.max(1, Math.min(4095, Math.round(CPU / (14 * f) - 1)));
    else if (k === 'fm') {
      this.patch = this.duty & 15;
      // the block (octave) is picked for the note and kept while the fnum fits, so slides and vibrato stay smooth
      const fn = b => f * Math.pow(2, 19 - b) / VRC7_RATE;
      if (this.blk < 0) { let b = 0; while (b < 7 && fn(b) > 511) b++; this.blk = b; }
      while (this.blk < 7 && fn(this.blk) > 511.5) this.blk++;
      while (this.blk > 0 && fn(this.blk) < 128) this.blk--;
      this.fnum = Math.max(0, Math.min(511, Math.round(fn(this.blk))));
    } else if (k === 'fm4' && this.c.chip === 'YM2151') {
      // the OPM's key code and fraction: 64ths of a semitone from its C#0 (at 3.58 MHz: A4 = KC 0x4A, KF 0), the
      // X68K's 4 MHz clock taken back out
      const NC = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14];
      let idx = Math.round(64 * (56 + 12 * Math.log2(Math.max(1, f) * 3579545 / CS.OPM_CLOCK / 440)));
      idx = Math.max(0, Math.min(8 * 768 - 1, idx)); const oc = Math.floor(idx / 768), w = idx % 768;
      this.kc = (oc << 4) | NC[w >> 6]; this.kf = w & 63;
    } else if (k === 'fm4') {
      // the OPN's fnum (11 bits) and block: f = fnum × 2^block × rate / 2^21; the block kept while the fnum fits
      const fs = CS.FM4_FS[this.c.chip] || 53267, fn = b => f * 2097152 / (fs * Math.pow(2, b));
      if (this.blk < 0) { let b = 0; while (b < 7 && fn(b) > 2047) b++; this.blk = b; }
      while (this.blk < 7 && fn(this.blk) > 2047.5) this.blk++;
      while (this.blk > 0 && fn(this.blk) < 1000) this.blk--;
      this.fnum = Math.max(0, Math.min(2047, Math.round(fn(this.blk))));
    } else if (k === 'sid') {
      // the SID's 16-bit frequency: f = reg × clock / 2^24 (its top ≈ 3.99 kHz, B7)
      this.per = Math.max(0, Math.min(65535, Math.round(f * 16777216 / CS.SID_CLOCK)));
      const S = inst.sid; let pw = S.pw;
      if (S.pws > 0 && S.pwd > 0) { const ph = (this.age / S.pws) % 1; pw += S.pwd * (ph < 0.5 ? 4 * ph - 1 : 3 - 4 * ph); }
      this.pw = Math.max(0, Math.min(4095, Math.round(pw)));
      this.svol = Math.max(0, Math.min(15, Math.round(this.vol * this.ag)));
    } else if (k === 'brr') {
      // the S-DSP: the sample (a kit: the note's), its pitch register (0x1000 its own rate at 32 kHz: the sample's rate
      // and root note give the rest; 14 bits, so a sample goes at most two octaves above its root at 32 kHz), the level
      const S = inst.spc, lib = this.lib || [], si = S.kit ? S.smp + this.note - CS.SFC_KIT_BASE : S.smp;
      this.srcn = si >= 0 && si < 256 ? si : 0; this.smpOk = si >= 0 && si < lib.length;
      if (S.noi) {   // the noise: its clock nearest the note (an octave a few steps of the chip's 32 rates)
        const want = f * 8; let best = 1, bd = 1e9; for (let r = 1; r < 32; r++) { const d = Math.abs(Math.log(CS.SDSP_RATE / CS.SDSP_ENV_RATE[r] / want)); if (d < bd) { bd = d; best = r; } }
        this.nrate = best; this.per = 0x1000;
      } else {
        const B = this.smpOk && CS.brrOf ? CS.brrOf(lib[si]) : null;
        if (B) { const base = S.kit ? mtof(B.root) * f / mtof(this.note) : f; this.per = Math.max(0, Math.min(0x3FFF, Math.round(4096 * B.sr / CS.SDSP_RATE * base / mtof(B.root)))); }
        else { this.per = 0; this.smpOk = false; }
      }
      this.spv = Math.max(0, Math.min(1, (iv / 15) * (vol / 15)));
    } else if (k === 'vag') {
      // the SPU: the sample (a kit: the note's) and its pitch register (0x1000 its own rate at 44.1 kHz: the sample's rate
      // and root note give the rest; at most 0x4000, so a sample goes two octaves above its root at 44.1 kHz), the level;
      // the noise: the clock (the ATTR's shift and step) nearest the note
      const S = inst.spc, lib = this.lib || [], si = S.kit ? S.smp + this.note - CS.PSX_KIT_BASE : S.smp;
      this.srcn = si >= 0 && si < 65536 ? si : 0; this.smpOk = si >= 0 && si < lib.length;
      if (S.noi) {
        const want = f * 8; let best = 0, bd = 1e9; for (let r = 0; r < 64; r++) { const hz = CS.SPU_RATE * ((r & 3) + 4) / (0x20000 >> (r >> 2)), d = Math.abs(Math.log(hz / want)); if (d < bd) { bd = d; best = r; } }
        this.nclk = best; this.per = 0x1000;
      } else {
        // (a note above what the sample reaches at its own rate: its copy an octave or two down in rate, CS.psxBank)
        let B = this.smpOk && CS.vagOf ? CS.vagOf(lib[si]) : null;
        if (B) {
          const base = S.kit ? mtof(B.root) * f / mtof(this.note) : f, fr = base / mtof(B.root);
          // (chosen by the note, not the moment's pitch: the sample is taken at the key on, a vibrato does not move it)
          if (!S.kit) { const oct = CS.psxOct(lib[si], this.note + 0.5), at = oct ? CS.psxUpAt(lib, si, oct) : -1; if (at >= 0) { this.srcn = at; B = CS.vagOf(CS.psxUpOf(lib[si], oct)); } }
          this.per = Math.max(0, Math.min(0x3FFF, Math.round(4096 * B.sr / CS.SPU_RATE * fr)));
        } else { this.per = 0; this.smpOk = false; }
      }
      this.spv = Math.max(0, Math.min(1, (iv / 15) * (vol / 15)));
    } else if (k === 'paula') {
      // Paula: the sample (a kit: the note's) and its period (colour clock ticks a byte: the sample's rate and root note
      // give it; 124 its shortest, so a sample goes up to ≈ 28.6 kHz), the volume 0-64 from the macro and the velocity
      const S = inst.spc, lib = this.lib || [], si = S.kit ? S.smp + this.note - CS.AMIGA_KIT_BASE : S.smp;
      this.srcn = si >= 0 && si < 256 ? si : 0; this.smpOk = si >= 0 && si < lib.length;
      const P = this.smpOk && CS.paulaOf ? CS.paulaOf(lib[si]) : null;
      if (P) { const base = S.kit ? mtof(P.root) * f / mtof(this.note) : f; this.per = Math.max(CS.PAULA_MINPER, Math.min(65535, Math.round(CS.PAULA_CLOCK / (P.sr * base / mtof(P.root))))); }
      else { this.per = 0; this.smpOk = false; }
      this.pv = Math.max(0, Math.min(64, Math.round(64 * (iv / 15) * (vol / 15))));
    } else if (k === 'sn') {
      // the SN76489: f = clock / (32 × period), a 10-bit period (below its lowest note an octave up, as drivers do)
      let P = CS.SN_CLOCK / (32 * Math.max(1, f)); while (P > 1023.5) P /= 2; this.per = Math.max(2, Math.round(P));
    } else if (k === 'fds') {
      const W = inst.fdsw; this.wave = W[Math.min(W.length - 1, Math.max(0, this.duty))];
      this.per = Math.max(1, Math.min(4095, Math.round(f * 4194304 / CPU)));
    } else if (k === 'n163') {
      const W = inst.nw || [CS.N163_WAVE]; this.wave = fitWave(W[Math.min(W.length - 1, Math.max(0, this.duty))], this.room());
      this.per = Math.max(0, Math.min(0x3FFFF, Math.round(f * 15 * 65536 * this.nC * this.wave.length / CPU)));
    } else if (k === 'gbwave' || k === 'pcewave' || k === 'sccwave' || k === 'kwave') {
      const W = inst.nw || [k === 'gbwave' || k === 'kwave' ? CS.GB_WAVE : k === 'pcewave' ? CS.PCE_WAVE : CS.SCC_WAVE]; this.wave = fit32(W[Math.min(W.length - 1, Math.max(0, this.duty))], k === 'gbwave' || k === 'kwave' ? 15 : k === 'pcewave' ? 31 : 255);
      // the K005289: a step every (pitch + 1) of its 3.58 MHz, 32 steps a cycle; the latch the board writes is 4095 - pitch
      if (k === 'kwave') { this.kbank = Math.min(W.length - 1, Math.max(0, this.duty)) & 7; this.kw = W; this.per = 4095 - Math.max(0, Math.min(4095, Math.round(CS.K5289_CLOCK / (32 * f)) - 1)); }
      if (k === 'sccwave') this.per = Math.max(9, Math.min(4095, Math.round(CS.MSX_CLOCK / (32 * f) - 1)));   // the SCC counts at the slot's 3.58 MHz
    } else if (k === 'ay') this.per = Math.max(1, Math.min(4095, Math.round(this.c.ssg ? CS.SSG_CLOCK[this.c.chip] / (16 * f) : CPU / ((this.c.chip === 'PSG' || this.c.chip === 'AY8910' ? 16 : 32) * f))));
    else this.per = Math.max(8, Math.min(k === 'vpulse' ? 4095 : 2047, Math.round(CPU / (16 * f) - 1)));
    this.outVol = k === 'tri' ? (out > 0 ? 1 : 0) : out;
  }
  // N163: the bytes of sound RAM this channel's wave may use, and where they start
  room() { const per = Math.floor((128 - 8 * this.nC) / this.nC) & ~1; return Math.max(4, per * 2) & ~3; }
  ramAt() { return this.c.idx * (Math.floor((128 - 8 * this.nC) / this.nC) & ~1); }
  // this voice's registers as they should stand now; wf writes even when the value is unchanged
  regs(w, wf, ws) {
    if (this.kind === 'dpcm') return;   // (the MD's DAC: its sample streams, the sequencer starts it)
    if (this.kind === 'fm4') return this.c.chip === 'YM2151' ? this.regsOPM(w, wf) : this.regsFM4(w, wf);
    if (this.c.chip === 'SN76489') return this.regsSN(w, wf);
    if (this.kind === 'sid') return this.regsSID(w, wf);
    if (this.kind === 'brr') return this.regsSDSP(w, wf);
    if (this.kind === 'paula') return this.regsPaula(w, wf);
    if (this.kind === 'vag') return this.regsSPU(w, wf);
    if (this.kind === 'kwave') return this.regsKW(w, wf);
    if (this.c.chip === 'DMG') return this.regsGB(w, wf, ws);
    if (this.c.chip === 'HuC6280') return this.regsPCE(w, wf);
    if (this.kind === 'sccwave') return this.regsSCC(w, wf);
    if (this.kind === 'opllr') return this.regsRhy(w, wf);
    if (this.kind === 'opnar') return this.regsRhy6(w, wf);
    const c = this.c, v = this.outVol, p = this.per, inst = this.inst || {}, full = this.dirty; this.dirty = false;
    switch (this.kind) {
      case 'pulse': {
        w(c.base, ((this.duty & 3) << 6) | 0x30 | (v > 0 && p ? v : 0));
        // the hardware sweep moves the period by itself: its note's period is written once, at the start
        if (this.swPend) { wf(c.base + 1, this.sw || 0x08); this.swPend = false; } else w(c.base + 1, this.sw || 0x08);
        if (p && this.perForce) { wf(c.base + 2, p & 255); wf(c.base + 3, (p >> 8) | 0xF8); this.perForce = false; }
        else if (p && !this.sw) { w(c.base + 2, p & 255); w(c.base + 3, (p >> 8) | 0xF8); }
        break;
      }
      case 'tri': w(0x4008, v > 0 && p ? 0xFF : 0x80); if (p) { w(0x400A, p & 255); w(0x400B, (p >> 8) | 0xF8); } break;
      case 'noise': w(0x400C, 0x30 | (v > 0 ? v : 0)); w(0x400E, (this.mode ? 0x80 : 0) | this.nidx); w(0x400F, 0xF8); break;
      case 'vpulse': w(c.base, ((this.duty & 7) << 4) | (v > 0 && p ? v : 0)); if (p) { w(c.base + 1, p & 255); w(c.base + 2, 0x80 | (p >> 8)); } break;
      case 'saw': w(0xB000, v > 0 && p ? Math.round(v * 42 / 15) : 0); if (p) { w(0xB001, p & 255); w(0xB002, 0x80 | (p >> 8)); } break;
      case 'mpulse': w(c.base, ((this.duty & 3) << 6) | 0x30 | (v > 0 && p ? v : 0));
        if (p) { w(c.base + 2, p & 255); w(c.base + 3, (p >> 8) | 0xF8); } break;
      case 'fm': {
        const R = c.chip === 'OPLL' ? 0x50000 : 0x10000, i = c.idx;
        if (this.custPend || (full && this.patch === 0 && inst.custom)) { const C = inst.custom || []; for (let r = 0; r < 8; r++) w(R | r, C[r] | 0); this.custPend = false; }
        w(R | (0x30 + i), (this.patch << 4) | (15 - Math.max(0, Math.min(15, this.on ? v : 0))));
        w(R | (0x10 + i), this.fnum & 255);
        const hi = (inst.sus ? 0x20 : 0) | (Math.max(0, this.blk) << 1) | (this.fnum >> 8);
        if (this.retrig) { wf(R | (0x20 + i), hi); this.retrig = false; }
        w(R | (0x20 + i), hi | (this.key && this.on ? 0x10 : 0));
        break;
      }
      case 'fds': {
        const W = this.wave;
        if (W && (full || W !== this.wLoaded)) { wf(0x4089, 0x80); for (let j = 0; j < 64; j++) w(0x4040 + j, (W[j] | 0) & 63); wf(0x4089, 0x00); this.wLoaded = W; }
        const m = inst.fmod, on = this.on && v > 0;
        if (m && m.tab && (full || m.tab !== this.modLoaded)) { wf(0x4087, 0x80); for (let j = 0; j < 32; j++) wf(0x4088, m.tab[j] & 7); wf(0x4085, 0); this.modLoaded = m.tab; this.modReset = false; }
        w(0x4080, 0x80 | (on ? Math.round(v * 32 / 15) : 0));
        w(0x4082, p & 255); w(0x4083, (p >> 8) & 15);
        const depth = m && on && this.age > (m.delay || 0) ? Math.max(0, Math.min(63, m.depth | 0)) : 0;
        const mf = m ? Math.max(0, Math.min(4095, m.rel ? Math.round(p * (m.rate || 16) / 16) : (m.rate | 0))) : 0;
        if (depth && mf) {
          if (this.modReset && m.reset !== false) { wf(0x4087, 0x80 | (mf >> 8)); wf(0x4085, 0); }
          w(0x4084, 0x80 | depth); w(0x4086, mf & 255); w(0x4087, mf >> 8);
        } else { w(0x4084, 0x80); w(0x4087, 0x80); }
        this.modReset = false;
        break;
      }
      case 'n163': {
        const R = 0x20000, b = 0x78 - 8 * c.idx, W = this.wave || fitWave(CS.N163_WAVE, this.room()), L = W.length, at = this.ramAt();
        if (full || W !== this.wLoaded) { for (let j = 0; j < L / 2; j++) w(R | (at + j), (W[2 * j] & 15) | ((W[2 * j + 1] & 15) << 4)); this.wLoaded = W; }
        w(R | b, p & 255); w(R | (b + 2), (p >> 8) & 255); w(R | (b + 4), ((256 - L) & 0xFC) | ((p >> 16) & 3));
        w(R | (b + 6), (at * 2) & 255);
        w(R | (b + 7), (c.idx === 0 ? (this.nC - 1) << 4 : 0) | (this.on && p ? v : 0));
        break;
      }
      case 'ay': {
        // the 5B (0x30000), the MSX's PSG (0x60000) and the OPN family's SSG (its chip's port 0, 0x90000): the same
        // registers; the noise period scaled by the clock, so a noise sounds alike on each (the 5B's runs at 0.89 MHz)
        // (the Bubble System's two: 0x110000 | r and 0x110100 | r, at 1.79 MHz as the MSX's)
        const ssg = !!c.ssg, bub = c.bub != null, msx = c.chip === 'PSG', R = ssg ? 0x90000 : bub ? 0x110000 | (c.bub << 8) : msx ? 0x60000 : 0x30000, i = c.idx, mode = this.on && v > 0 ? this.duty & 7 : 0;
        const clk = ssg ? CS.SSG_CLOCK[c.chip] : msx || bub ? CPU : 0;
        w(R | (2 * i), p & 255); w(R | (2 * i + 1), (p >> 8) & 15);
        if (mode & 2) w(R | 6, clk ? Math.max(1, Math.min(31, Math.round(((inst.np | 0) & 31) * clk / (CPU / 2)))) : (inst.np | 0) & 31);
        if (mode & 4 && inst.env) {
          // a ramp as long as the note's period (the PSG's: 256 × EP cycles; the 5B's: 16 × its tone period)
          const ep = Math.max(1, Math.min(65535, Math.round((clk ? clk / (256 * Math.max(1, this.fHz || 1)) : p / 16) / Math.pow(2, inst.envX || 0))));
          w(R | 11, ep & 255); w(R | 12, ep >> 8);
          if (this.envPend || full) { wf(R | 13, inst.env & 15); this.envPend = false; }
          w(R | (8 + i), 16);
        } else w(R | (8 + i), mode ? v : 0);
        this.ayMode = mode;
        break;
      }
    }
  }
  /* The YM2612's registers, as 0x90000 | r (port 0: channels 1-3 and the globals) and 0xA0000 | r (port 1: 4-6).
     The patch goes to the four operators (OP k at slot CS.FM4_SLOT_OF[k]); the note's volume lowers the carriers'
     total level (0.75 dB a step), the brightness (the duty macro) the modulators'. The block / fnum pair is written
     A4 then A0 every time either changes (the chip latches A4 for the next A0, one latch for the port). A new note
     lets the operators go and strikes them again in the same moment; a slur keeps them sounding. */
  regsFM4(w, wf) {
    const c = this.c, i = c.idx, P = i < 3 ? 0x90000 : 0xA0000, ch = i % 3, inst = this.inst || {}, F = inst.fm || CS.FM4_DEF, full = this.dirty; this.dirty = false;
    const v = this.on && this.outVol > 0 ? Math.min(15, this.outVol) : 0, car = CS.FM4_CARRIERS[F.alg & 7];
    const att = v ? Math.round(-20 * Math.log10(v / 15) / 0.75) : 127, br = (this.duty | 0) * 3;
    for (let k = 0; k < 4; k++) {
      const o = F.ops[k], r = CS.FM4_SLOT_OF[k] * 4 + ch;
      w(P | (0x30 + r), ((o.dt < 0 ? 4 - o.dt : o.dt) << 4) | (o.ml & 15));
      w(P | (0x40 + r), Math.min(127, (o.tl | 0) + (car[k] ? att : br)));
      w(P | (0x50 + r), ((o.ks & 3) << 6) | (o.ar & 31));
      w(P | (0x60 + r), (o.am ? 0x80 : 0) | (o.dr & 31));
      w(P | (0x70 + r), o.sr & 31);
      w(P | (0x80 + r), ((o.sl & 15) << 4) | (o.rr & 15));
      w(P | (0x90 + r), o.ssg ? 8 | (o.ssg & 7) : 0);
    }
    w(P | (0xB0 + ch), ((F.fb & 7) << 3) | (F.alg & 7));
    const pan = this.pan || 0;
    w(P | (0xB4 + ch), (pan <= 33 ? 0x80 : 0) | (pan >= -33 ? 0x40 : 0) | ((F.ams & 3) << 4) | (F.pms & 7));
    const hi = (Math.max(0, this.blk) << 3) | (this.fnum >> 8), lo = this.fnum & 255;
    if (full || hi !== this.fHi || lo !== this.fLo) { wf(P | (0xA4 + ch), hi); wf(P | (0xA0 + ch), lo); this.fHi = hi; this.fLo = lo; }
    const code = ch | (i >= 3 ? 4 : 0), kon = this.key && this.on ? 0xF0 : 0;
    if (this.retrig) { wf(0x90028, code); this.kOn = 0; this.retrig = false; }
    if (full || kon !== this.kOn) { wf(0x90028, kon | code); this.kOn = kon; }
  }
  /* The OPM (YM2151, the X68K's), as 0xD0000 | r: the patch to the four operators (40 + slot × 8: DT1 MUL, 60 TL,
     80 KS AR, A0 AMS-EN D1R, C0 DT2 D2R, E0 D1L RR), 20 the sides, feedback and algorithm, 38 PMS AMS, 28 the key
     code, 30 its fraction, 08 the key (the channel and its four operators' bits). Channel 8's OP4 may be the noise. */
  regsOPM(w, wf) {
    const c = this.c, ch = c.idx, R = 0xD0000, inst = this.inst || {}, F = inst.fm || CS.FM4_DEF, full = this.dirty; this.dirty = false;
    const v = this.on && this.outVol > 0 ? Math.min(15, this.outVol) : 0, car = CS.FM4_CARRIERS[F.alg & 7];
    const att = v ? Math.round(-20 * Math.log10(v / 15) / 0.75) : 127, br = (this.duty | 0) * 3;
    for (let k = 0; k < 4; k++) {
      const o = F.ops[k], r = CS.FM4_SLOT_OF[k] * 8 + ch;
      w(R | (0x40 + r), ((o.dt < 0 ? 4 - o.dt : o.dt) << 4) | (o.ml & 15));
      w(R | (0x60 + r), Math.min(127, (o.tl | 0) + (car[k] ? att : br)));
      w(R | (0x80 + r), ((o.ks & 3) << 6) | (o.ar & 31));
      w(R | (0xA0 + r), (o.am ? 0x80 : 0) | (o.dr & 31));
      w(R | (0xC0 + r), ((o.dt2 & 3) << 6) | (o.sr & 31));
      w(R | (0xE0 + r), ((o.sl & 15) << 4) | (o.rr & 15));
    }
    const pan = this.pan || 0;
    w(R | (0x20 + ch), (pan >= -33 ? 0x80 : 0) | (pan <= 33 ? 0x40 : 0) | ((F.fb & 7) << 3) | (F.alg & 7));
    w(R | (0x38 + ch), ((F.pms & 7) << 4) | (F.ams & 3));
    if (ch === 7) w(R | 0x0F, F.ne ? 0x80 | ((F.ne - 1) & 31) : 0);
    if (full || this.kc !== this.kcW || this.kf !== this.kfW) { wf(R | (0x28 + ch), this.kc & 127); wf(R | (0x30 + ch), (this.kf & 63) << 2); this.kcW = this.kc; this.kfW = this.kf; }
    const kon = this.key && this.on ? 0x78 : 0;
    if (this.retrig) { wf(R | 0x08, ch); this.kOn = 0; this.retrig = false; }
    if (full || kon !== this.kOn) { wf(R | 0x08, kon | ch); this.kOn = kon; }
  }
  /* The SID, as 0xF0000 | r (sid.js): a voice's frequency, pulse width, control (its waves, ring, sync, gate), AD and SR.
     The SID has no volume of its own for a voice: the note's level scales the sustain, a volume of 0 (the volume
     macro) lets the gate go and a level after it takes it again (a stutter). A new note restarts the envelope from zero
     first (the hard restart, sid.hr), else the gate goes off and on again. */
  regsSID(w, wf) {
    const c = this.c, R = 0xF0000 + c.idx * 7, S = (this.inst && this.inst.sid) || CS.SID_DEF, full = this.dirty; this.dirty = false;
    const g = this.key && this.on && this.outVol > 0 ? 1 : 0, sus = Math.round(S.s * (this.svol == null ? 15 : this.svol) / 15);
    w(R, this.per & 255); w(R + 1, this.per >> 8); w(R + 2, this.pw & 255); w(R + 3, this.pw >> 8);
    w(R + 5, (S.a << 4) | S.d); w(R + 6, (sus << 4) | S.r);
    const ctl = ((this.duty & 15) << 4) | (S.ring ? 4 : 0) | (S.sync ? 2 : 0);
    if (g && (this.retrig || (this.gW === 0 && this.sidStut))) {
      if (S.hr) wf(0xF0100 | c.idx, 0); else wf(R + 4, ctl);
      this.retrig = false;
    }
    this.sidStut = !g && this.key && this.on;   // (the gate let go by the volume: a level again starts the note over)
    w(R + 4, ctl | g); if (full) wf(R + 4, ctl | g); this.gW = g;
  }
  /* The S-DSP, as 0xB0000 | r (spc.js): a voice's volume left and right (its pan, the right inverted for the surround),
     pitch, sample, ADSR or GAIN. The keys go together after every voice (the sequencer: key off, then key on). A note
     let go: the chip's release, or with spc.rel the GAIN's bent fade from where the envelope is. */
  regsSDSP(w, wf) {
    const c = this.c, R = 0xB0000 | (c.idx << 4), S = (this.inst && this.inst.spc) || CS.SPC_DEF; this.dirty = false;
    const v = this.on ? this.spv || 0 : 0, pan = this.pan || 0, VM = 80;
    const l = Math.round(VM * v * Math.min(1, (100 - pan) / 100)), r = Math.round(VM * v * Math.min(1, (100 + pan) / 100));
    w(R, l & 255); w(R | 1, (S.sur ? -r : r) & 255);
    const p = this.per | 0; w(R | 2, p & 255); w(R | 3, p >> 8); w(R | 4, this.srcn | 0);
    const relG = !this.key && S.rel > 0;
    if (S.adsr && !relG) { w(R | 5, 0x80 | (S.d << 4) | S.a); w(R | 6, (S.sl << 5) | S.sr); }
    else { w(R | 5, 0x00); w(R | 7, relG ? 0xA0 | S.rel : S.gain & 0x7F); }
    if (this.on && this.retrig) { this.kon = this.smpOk || !!S.noi; this.retrig = false; }   // (a note shorter than a frame still keys on)
    this.koff = !this.on || (!this.key && !relG);
  }
  /* the SPU's voice, as 0x130000 | voice << 4 | r (psx.js): its volume left and right (the register's 15 bits; the right
     inverted for the "surround"), the pitch, the sample, ADSR1 and ADSR2; its key on and key off go with the others' */
  regsSPU(w, wf) {
    const c = this.c, R = 0x130000 | (c.idx << 4), S = (this.inst && this.inst.spc) || CS.SPC_DEF, P = (this.inst && this.inst.psx) || CS.PSX_DEF; this.dirty = false;
    const v = this.on ? this.spv || 0 : 0, pan = this.pan || 0, VM = CS.PSX_VM;
    const l = Math.round(VM * v * Math.min(1, (100 - pan) / 100)), r = Math.round(VM * v * Math.min(1, (100 + pan) / 100));
    w(R, l); w(R | 1, S.sur ? -r : r);
    w(R | 2, this.per | 0); w(R | 3, this.srcn | 0); w(R | 4, CS.psxAdsr1(P)); w(R | 5, CS.psxAdsr2(P));
    if (this.on && this.retrig) { this.kon = this.smpOk || !!S.noi; this.retrig = false; }   // (a note shorter than a frame still keys on)
    this.koff = !this.on || !this.key;
  }
  /* Paula, as 0xC0000 | ch << 4 | r (paula.js): the sample, the period, the volume; a new note starts the sample from its
     beginning (a slur goes on with it), a note let go (its release over) stops the channel. */
  /* The K005289 (bubble.js): its wave PROM (0x120000 | ch << 8 | bank << 5 | step: the instrument's waves, up to eight,
     written when the instrument changes — on the board a PROM burnt for the game), the pitch latch (0x121000 | ch << 1:
     its low byte, then its top four bits, which also load it: LD and TG), and the wave bank and volume, which come from
     the second AY's port A (channel 1) or B (channel 2): bank << 5 | volume. */
  regsKW(w, wf) {
    const c = this.c, i = c.idx, W = this.kw || [CS.GB_WAVE], full = this.dirty; this.dirty = false;
    if (full || W !== this.kwLoaded) { for (let b = 0; b < Math.min(8, W.length); b++) { const x = fit32(W[b], 15); for (let j = 0; j < 32; j++) wf(0x120000 | (i << 8) | (b << 5) | j, x[j] & 15); } this.kwLoaded = W; }
    const v = this.on && this.outVol > 0 ? Math.min(15, this.outVol) : 0, p = this.per | 0;
    w(0x121000 | (i << 1), p & 255); w(0x121001 | (i << 1), (p >> 8) & 15);
    w(0x11010E + i, ((this.kbank | 0) << 5) | v);
  }
  regsPaula(w, wf) {
    const R = 0xC0000 | (this.c.idx << 4), full = this.dirty; this.dirty = false;
    const on = this.on && this.smpOk;
    if (on) { w(R, this.srcn | 0); const p = this.per | 0; w(R | 2, p & 255); w(R | 3, p >> 8); }
    if (this.on && this.retrig) { this.retrig = false; if (on) { wf(R | 4, this.pv | 0); wf(R | 6, 1); this.pOn = true; return; } }
    if (on && this.pOn) { w(R | 4, this.pv | 0); if (full) wf(R | 4, this.pv | 0); }
    else if (this.pOn) { wf(R | 7, 1); this.pOn = false; w(R | 4, 0); }
  }
  /* The SN76489, as 0x80000 | r: a tone's period and attenuation (2 dB a step, 15 silent); the noise's register (white
     or periodic, its rate) and attenuation. The noise's 16 rows: where tone 3 has no part in the song the noise runs at
     tone 3's rate (as games did: 16 distinct pitches, tone 3 kept silent), else at the nearest of its three own rates.
     A new noise hit writes its register again (that restarts the LFSR: each hit alike). */
  regsSN(w, wf) {
    const c = this.c, R = 0x80000, i = c.idx, full = this.dirty; this.dirty = false;
    const v = this.on && this.outVol > 0 ? Math.min(15, this.outVol) : 0, at = v ? Math.min(14, Math.round(-20 * Math.log10(v / 15) / 2)) : 15;
    if (i < 3) { if (i === 2 && this.snOwn) return; if (this.per) w(R | i, this.per); w(R | (4 + i), at); return; }
    const fr = CS.CPU / CS.NOISE_NP[this.nidx & 15], white = this.mode ? 0 : 4; let ctl;
    if (this.snOwn) { ctl = white | 3; w(R | 2, Math.max(1, Math.min(1023, Math.round(CS.SN_CLOCK / (32 * fr))))); w(R | 6, 15); }
    else { let best = 0, bd = 1e9; for (let k = 0; k < 3; k++) { const d = Math.abs(Math.log2(CS.SN_CLOCK / (512 << k) / fr)); if (d < bd) { bd = d; best = k; } } ctl = white | best; }
    if ((this.gtrig || full) && v) { wf(R | 3, ctl); this.gtrig = false; } else w(R | 3, ctl);
    w(R | 7, at);
  }
  /* GB (DMG) registers, at their addresses ($FF10-$FF3F). The chip has no volume register: a level is the envelope's
     start, taken at a trigger, so a change of level starts the channel again (what GB trackers do). A new note
     triggers; a slur or a pitch change only rewrites the frequency. The wave is rewritten with its DAC off. */
  regsGB(w, wf, ws) {
    const c = this.c, i = c.idx, inst = this.inst || {}, full = this.dirty; this.dirty = false;
    const v = this.on && this.outVol > 0 ? Math.min(15, this.outVol) : 0, f = this.fHz || 0;
    let trig = this.gtrig; this.gtrig = false;
    if (this.kind === 'pulse' || this.kind === 'noise') {
      const B = this.kind === 'noise' ? 0xFF1F : i === 0 ? 0xFF10 : 0xFF15;   // NRx0 (only the first pulse has one: its sweep)
      if (this.kind === 'pulse') {
        if (i === 0) { const sw = this.sw; w(B, sw ? (Math.min(7, ((sw >> 4) & 7) + 1) << 4) | (sw & 8 ? 0 : 8) | (sw & 7) : 0); }
        w(B + 1, (this.duty & 3) << 6);
      } else w(B + 1, 0);
      if (!v) { w(B + 2, 0); this.gv = 0; return; }   // the DAC off: silent until the next trigger
      if (v !== this.gv) trig = true;
      w(B + 2, v << 4);
      if (this.kind === 'noise') {
        w(B + 3, GB_NOISE[this.nidx & 15] | (this.mode ? 8 : 0));
        if (trig || full) { wf(B + 4, 0x80); ws(B + 4, 0); this.gv = v; }
        return;
      }
      const x = Math.max(0, Math.min(2047, Math.round(2048 - 131072 / Math.max(1, f))));
      if (trig || full) { wf(B + 3, x & 255); wf(B + 4, 0x80 | (x >> 8)); ws(B + 4, x >> 8); this.gv = v; }
      else if (!(i === 0 && this.sw)) { w(B + 3, x & 255); w(B + 4, x >> 8); }   // a sweep moves the pitch itself
      return;
    }
    // the wave channel: NR30 DAC, NR32 level (mute / 100 / 50 / 25 %), NR33-34 frequency, $FF30 the wave
    const W = this.wave || fit32(CS.GB_WAVE);
    if (full || W !== this.wLoaded) {
      wf(0xFF1A, 0x00); for (let j = 0; j < 16; j++) w(0xFF30 + j, ((W[2 * j] & 15) << 4) | (W[2 * j + 1] & 15)); this.wLoaded = W; trig = this.on;
    }
    const lv = v === 0 ? 0 : v <= 5 ? 3 : v <= 10 ? 2 : 1;
    w(0xFF1B, 0); w(0xFF1C, lv << 5);
    const x = Math.max(0, Math.min(2047, Math.round(2048 - 65536 / Math.max(1, f))));
    if (trig && this.on) { wf(0xFF1A, 0x00); wf(0xFF1A, 0x80); wf(0xFF1D, x & 255); wf(0xFF1E, 0x80 | (x >> 8)); ws(0xFF1E, x >> 8); }   // the DAC off and on first: no wave-RAM corruption on a playing channel
    else { w(0xFF1A, 0x80); w(0xFF1D, x & 255); w(0xFF1E, x >> 8); }
  }
  /* SCC registers, as 0x70000 | its $9800 window: 32 bytes of wave each (CH5 reads CH4's: it writes them only when
     CH4 has no part in the song, sccOwn), the period, the volume; the key-on bits are one register (the sequencer's) */
  regsSCC(w, wf) {
    const c = this.c, R = 0x70000, i = c.idx, full = this.dirty; this.dirty = false;
    const v = this.on && this.outVol > 0 ? Math.min(15, this.outVol) : 0, W = this.wave || CS.SCC_WAVE;
    if ((i < 4 || this.sccOwn) && (full || W !== this.wLoaded)) { const at = Math.min(3, i) * 32; for (let j = 0; j < 32; j++) w(R | (at + j), (W[j] - 128) & 255); this.wLoaded = W; }
    const p = this.per || 0; w(R | (0x80 + 2 * i), p & 255); w(R | (0x81 + 2 * i), (p >> 8) & 15);
    w(R | (0x8A + i), v); this.key = v > 0 && p > 0;
  }
  /* the OPLL's rhythm section: each drum's volume (an attenuation: $36 BD · $37 HH | SD · $38 TOM | CYM) and the key
     bits in $0E; a new hit lets its drums go and strikes them again in the same moment */
  regsRhy(w, wf) {
    const R = 0x50000, v = this.on && this.outVol > 0 ? Math.min(15, this.outVol) : 0, at = 15 - v, A = this.dat || (this.dat = [15, 15, 15, 15, 15]);
    for (let r = 0; r < 5; r++) if (this.drums >> r & 1) A[r] = at;
    w(R | 0x36, A[4]); w(R | 0x37, (A[0] << 4) | A[3]); w(R | 0x38, (A[2] << 4) | A[1]);
    const keys = v > 0 ? this.drums & 31 : 0;
    if (this.dtrig && keys) { wf(R | 0x0E, 0x20); wf(R | 0x0E, 0x20 | keys); this.dtrig = false; } else w(R | 0x0E, 0x20 | keys);
  }
  /* The OPNA's rhythm section, at its port 0 registers: 11 the total level (kept full), 18-1D each drum's sides and
     level (0-31, 0.75 dB a step: the note's 0-15 to the step nearest its loudness), 10 the key (one write strikes the
     drums its bits name; each rings on by itself). */
  regsRhy6(w, wf) {
    const R = 0x90000, v = this.on && this.outVol > 0 ? Math.min(15, this.outVol) : 0, il = v ? Math.max(0, 31 - Math.round(-20 * Math.log10(v / 15) / 0.75)) : 0;
    const pan = this.pan || 0, lr = (pan <= 33 ? 0x80 : 0) | (pan >= -33 ? 0x40 : 0);
    w(R | 0x11, 0x3F);
    let keys = 0;
    for (let r = 0; r < 6; r++) if (this.drums >> r & 1) { const b = CS.RHY6_BIT[r]; keys |= 1 << b; w(R | (0x18 + b), lr | il); }
    if (this.dtrig) { if (keys && v) wf(R | 0x10, keys); this.dtrig = false; }
  }
  /* PC Engine registers, as 0x40000 | channel << 4 | register (the chip selects the channel). The volume is an
     attenuation in 1.5 dB steps: the note's 0-15 becomes the step nearest its loudness. A new wave is written with the
     channel off (DDA on and off resets its position), then the channel plays again. Noise (CH5-6, the layer's noi)
     runs at 32 × the note's frequency, the rate a wave of the note would step at. */
  regsPCE(w, wf) {
    const c = this.c, P = 0x40000 | (c.idx << 4), inst = this.inst || {}, full = this.dirty; this.dirty = false;
    const v = this.on && this.outVol > 0 ? Math.min(15, this.outVol) : 0, f = this.fHz || 0;
    const al = v ? Math.max(0, Math.min(31, 31 - Math.round(-20 * Math.log10(v / 15) / 1.5))) : 0;
    const W = this.wave || CS.PCE_WAVE;
    // where the wave is playing: the driver counts the steps as the chip makes them (one each period while the channel
    // plays its wave; a new period takes over after the step under way)
    if (this.pcCtl && !this.pcNoi) {
      let F = CS.FRAME * CS.PCE_CLOCK / CS.CPU;
      if (this.pRem > F) this.pRem -= F;
      else { F -= this.pRem; const P0 = this.pPer || 4096, n = Math.floor(F / P0); this.pIdx = (this.pIdx + 1 + n) & 31; this.pRem = P0 - (F - n * P0); }
    }
    if (full || !this.wLoaded) { wf(P | 4, 0x40); wf(P | 4, 0x00); for (let j = 0; j < 32; j++) wf(P | 6, W[j] & 31); this.wLoaded = W; this.pIdx = 0; this.pcCtl = false; }
    else if (W !== this.wLoaded) {
      // a new wave while the note goes on: written with the channel off from the step it stopped on, each sample in its
      // place, so the note keeps its phase (a DDA reset restarts the wave: a click each time a wave macro moves)
      wf(P | 4, 0x00); for (let j = 0; j < 32; j++) wf(P | 6, W[(this.pIdx + j) & 31] & 31);
      this.wLoaded = W; this.pcCtl = false;
    }
    const per = Math.max(1, Math.min(4095, Math.round(CS.PCE_CLOCK / (32 * Math.max(1, f)))));
    w(P | 2, per & 255); w(P | 3, per >> 8);
    // the pan: each side's balance, in 3 dB steps from the middle (both 15) down as the channel moves away
    const pan = this.pan || 0, bal = g => (g >= 1 ? 15 : g <= 0 ? 0 : Math.max(0, 15 - Math.round(-20 * Math.log10(g) / 3)));
    w(P | 5, (bal((100 - Math.max(0, pan)) / 100) << 4) | bal((100 + Math.min(0, pan)) / 100));
    const noi = !!(c.idx >= 4 && v && inst.noi);
    if (c.idx >= 4) { const st = Math.max(1, Math.min(31, Math.round(CS.PCE_CLOCK / (64 * 32 * Math.max(1, f))))); w(P | 7, noi ? 0x80 | (st ^ 31) : 0); }
    if (this.pcCtl && this.pcNoi && !noi) this.pRem = 1;   // noise off on a playing channel: the wave steps at once
    w(P | 4, v ? 0x80 | al : 0);
    if (v && !this.pcCtl) this.pRem = per;   // switched on: a fresh period
    this.pcCtl = !!v; this.pcNoi = noi; this.pPer = per;
  }
}
Voice.trigN = 0;   // (the SID filter goes with the newest note that asks for it)

/* ---------------- the sequencer ---------------- */
class Sequencer {
  constructor() {
    this.voices = {}; for (const c of CH) this.voices[c.id] = new Voice(c);
    this.song = null; this.tick = 0; this.ptr = {}; this.playing = false; this.shadow = new Map(); this.full = true;
    this.dmap = []; this.chips = { VRC6: true }; this.live = {}; this.liveInsts = []; this.init = true;
  }
  setChips(chips, proj) {
    this.chips = Object.assign({}, chips || {}); this.full = true; this.init = true; this.hw = CS.hwOf(proj); this.base = CS.hwChips(proj)[0];
    const n = CS.n163Count(this.chips); for (const id in this.voices) if (this.voices[id].kind === 'n163') { this.voices[id].nC = n || 1; this.voices[id].wLoaded = null; }
  }
  setSamples(map) { this.dmap = map || []; }
  // the PCM library: its size, and (the ADPCM machines) where each sample is in the chip's memory (CS.pcmMaps)
  setPcm(n, list) { this.npcm = n | 0; this.pcmList = list || null; for (const id in this.voices) this.voices[id].lib = list || null; this.pcmMap = list && CS.pcmMaps ? CS.pcmMaps(this.hw || 'fc', list) : null; }
  /* a sample struck on an ADPCM channel: its place in memory, its level and side, then the key (ADPCM-A: one of six,
     the OPNB's port 1; ADPCM-B: the OPNB's port 0 10-1B, the OPNA's port 1 00-0B, its RAM read as 8-bit units). A
     sample that is not there (none, or past the memory's end) stops the channel. */
  pcmKey(v, out) {
    if (v.c.pcm === 'p') {   // the X68K's PCM driver: the sample's number, its volume, the key (one without a sample stops)
      const P = 0xE0000 | (v.c.pj << 4), n = v.dmc, ok = n >= 0 && n < ((this.pcmList || []).length), vol = Math.max(0, Math.min(15, v.vol == null ? 15 : v.vol));
      if (!ok || !vol) { out.push(P | 3, 0); return; }
      out.push(P, n & 255, P | 1, (n >> 8) & 255, P | 2, vol, P | 3, 1); return;
    }
    const c = v.c, M = this.pcmMap, m = M && M[c.pcm] && v.dmc >= 0 ? M[c.pcm][v.dmc] : null;
    const vol = Math.max(0, Math.min(15, v.vol == null ? 15 : v.vol)), pan = v.panO != null ? v.panO : v.panA != null ? v.panA : ((this.song && this.song.pan) || {})[c.id] || 0, lr = (pan <= 33 ? 0x80 : 0) | (pan >= -33 ? 0x40 : 0);
    if (c.pcm === 'a') {
      const j = c.pj, P = 0xA0000;
      if (!m) { out.push(P, 0x80 | (1 << j)); return; }
      const il = vol ? Math.max(0, 31 - Math.round(-20 * Math.log10(vol / 15) / 0.75)) : 0;
      out.push(P | (0x10 + j), m.s & 255, P | (0x18 + j), m.s >> 8, P | (0x20 + j), m.e & 255, P | (0x28 + j), m.e >> 8, P | (0x08 + j), lr | il, P, 1 << j);
      return;
    }
    const opna = c.chip === 'YM2608', P = opna ? 0xA0000 : 0x90010, smp = (this.pcmList || [])[v.dmc] || {};
    out.push(P, 0x01);
    if (!m || !vol) { out.push(P, 0x00); return; }
    const lv = Math.round(255 * vol / 15);
    out.push(P | 1, lr | (opna ? 0x02 : 0), P | 2, m.s & 255, P | 3, m.s >> 8, P | 4, m.e & 255, P | 5, m.e >> 8, P | 9, m.dn & 255, P | 10, m.dn >> 8, P | 11, lv, P, (opna ? 0xA0 : 0x80) | (smp.loop >= 0 ? 0x10 : 0));
  }
  load(song) { this.song = song; this.seek(0); }
  seek(t) {
    const s = this.song; if (!s) return;
    if (t >= s.len && s.loop >= 0 && s.len > s.loop) t = s.loop + (t - s.loop) % (s.len - s.loop);
    this.tick = t; for (const id in s.ch) { const ev = s.ch[id]; let i = 0; while (i < ev.length && ev[i][0] < t) i++; this.ptr[id] = i; }
  }
  // the loop playback (song.cyc, the range dragged on the ruler; compile's `range` [a, b] in frames): at b the song
  // goes back to a, and a note that sounds across a starts again there with what is left of it
  cycle(a) {
    const s = this.song; this.seek(a); this.full = true;
    for (const id in s.ch) {
      if (this.live[id] && this.live[id] !== 'off') continue;
      const v = this.voices[id], ev = s.ch[id], q = (this.ptr[id] || 0) - 1, n = q >= 0 ? ev[q] : null;
      if (n && v.kind !== 'dpcm' && n[0] + n[2] > a) { const m = n.slice(); m[2] = n[0] + n[2] - a; m[7] = 0; m[9] = 0; v.trigger(m, s.insts); }
      else if (v.on && v.kind !== 'dpcm') { if (!v.rel) v.release(); v.wrap = true; }   // its tail plays out, then ends
    }
  }
  start(at) { for (const id in this.voices) this.voices[id].reset(); this.seek(at || 0); this.playing = true; this.full = true; this.init = true; this.ended = false; this.lfoKeep = 0; }
  stop() { this.playing = false; for (const id in this.voices) { const v = this.voices[id]; v.on = false; v.outVol = 0; } }
  // a note played by hand (the keyboard, a click on the roll): [pitch, vel→vol, layer instrument]; null lets it go
  setLive(id, ev, insts) {
    const v = this.voices[id]; if (!v) return;
    if (ev) { this.live[id] = true; this.liveInsts = insts; v.trigger(ev, insts); v.gate = ev[2] || 0; this.livePend = this.livePend || []; if (v.kind === 'dpcm') this.livePend.push(id); }
    else if (this.live[id]) { if (v.on && v.kind !== 'dpcm') v.release(); this.live[id] = 'off'; }
  }
  // one frame: steps the song and every voice, and lists the register writes ([addr, value, ...]) it takes
  frame(out) {
    out = out || []; const s = this.song, trig = [];
    if (this.playing && s) {
      const R = s.range;
      if (R && R[1] > R[0] && this.tick === R[1]) this.cycle(R[0]);
      else if (this.tick >= s.len) {
        if (s.loop < 0) { this.stop(); this.ended = true; }
        else { this.seek(s.loop); this.full = true; }
      }
      if (this.playing) for (const id in s.ch) {
        const ev = s.ch[id]; let p = this.ptr[id] || 0; const v = this.voices[id], A = s.auto && s.auto[id];
        if (A && (!this.live[id] || this.live[id] === 'off')) {
          const tk = this.tick; v.ag = (A.vol ? Math.max(0, CS.autoAt(A.vol, tk)) / 100 : 1) * (A.exp ? CS.autoAt(A.exp, tk) / 100 : 1);
          let b = A.pb ? CS.autoAt(A.pb, tk, 0) / 100 * A.pr : 0; if (A.ps) b = Math.round(b); v.bend = b;
          v.modD = A.mod ? CS.autoAt(A.mod, tk, 0) / 127 * A.md : 0; v.modS = A.mr || 6;
          v.panA = A.pan ? Math.max(-100, Math.min(100, CS.autoAt(A.pan, tk, 0))) : null;
        } else { v.ag = 1; v.bend = 0; v.modD = 0; v.panA = null; }
        while (p < ev.length && ev[p][0] <= this.tick) {
          if (!this.live[id] || this.live[id] === 'off') { if (ev[p][1] < 0) v.release(); else if (v.kind === 'dpcm' && v.ag <= 0) { /* automation at 0: the sample is not played */ } else { v.trigger(ev[p], s.insts); if (v.kind === 'dpcm') trig.push(v); } }
          p++;
        }
        this.ptr[id] = p;
        // the parameter lines: the instrument the voice reads, with their values at this frame (made again only when one changes)
        if (A && A.par && (!this.live[id] || this.live[id] === 'off') && v.instB) {
          const tk = this.tick, vals = A.par.map(L => Math.max(L[3], Math.min(L[4], Math.round(CS.autoAt(L[1], tk) / L[2]) * L[2]))), key = vals.join();
          if (key !== v.parK || v.parB !== v.instB) { v.parK = key; v.parB = v.instB; v.parI = CS.parInst(v.instB, A.par.map(L => L[0]), vals); }
          v.inst = v.parI;
        } else if (v.instB && v.inst !== v.instB) { v.inst = v.instB; v.parK = null; }
      }
    }
    if (!this.playing || !s) for (const id in this.voices) { const v = this.voices[id]; v.ag = 1; v.bend = 0; v.modD = 0; v.panA = null; }
    if (this.livePend) { for (const id of this.livePend) trig.push(this.voices[id]); this.livePend = null; }
    for (const id in this.voices) { const v = this.voices[id]; v.frame(); if (v.retrigDmc) { v.retrigDmc = false; if (!trig.includes(v)) trig.push(v); } if (this.live[id] === 'off' && !v.on) delete this.live[id]; }
    // DPCM: a cut stops the sample, a trigger restarts it
    for (const id in this.voices) { const v = this.voices[id]; if (v.dmcStop) { v.dmcStop = false; if (!trig.includes(v)) { if (v.c.chip === 'YM2612') out.push(0xB0000, 0xFFFF); else if (v.c.pcm === 'a') out.push(0xA0000, 0x80 | (1 << v.c.pj)); else if (v.c.pcm === 'p') out.push(0xE0003 | (v.c.pj << 4), 0); else if (v.c.pcm) out.push(v.c.chip === 'YM2608' ? 0xA0000 : 0x90010, 0x01); else out.push(0x4015, 0x0F); } } }
    for (const v of trig) {
      if (v.c.chip === 'YM2612') { out.push(0xB0000, v.dmc >= 0 && v.dmc < (this.npcm | 0) ? v.dmc : 0xFFFF); continue; }   // the MD's DAC: its sample streams from the library
      if (v.c.pcm) { this.pcmKey(v, out); continue; }
      const m = this.dmap[v.dmc]; if (!m) continue; const x = v.x || {}, off = Math.max(0, Math.min(m.l >> 2, x.doff | 0));
      out.push(0x4015, 0x0F, 0x4010, (m.loop ? 0x40 : 0) | m.rate, 0x4012, (m.a + off) & 255, 0x4013, Math.max(0, m.l - off * 4));
      if (x.dz != null) out.push(0x4011, x.dz & 127); else if (m.dac != null) out.push(0x4011, m.dac);
      out.push(0x4015, 0x1F);
    }
    const hw = this.hw || 'fc', base = this.base || '2A03';
    if (this.init) { this.init = false; if (hw === 'gb') out.unshift(0xFF26, 0x80, 0xFF24, 0x77); else if (hw === 'pce') out.unshift(0x400F1, 0xFF, 0x400F9, 0x00); else if (hw === 'msx') out.unshift(0x60007, 0xBF, 0x7008F, 0x00); else if (hw === 'md') out.unshift(0x90022, 0x00, 0x90027, 0x00); else if (hw === 'sms') out.unshift(0x80008, 0xFF); else if (hw === 'pc88') out.unshift(0x90027, 0x00, 0x90007, 0xBF); else if (hw === 'pc98') out.unshift(0x90029, 0x80, 0x90022, 0x00, 0x90027, 0x00, 0x90007, 0xBF, 0x90011, 0x3F, 0xA0000, 0x01, 0xA0001, 0xC2); else if (hw === 'x68k') out.unshift(0xD0001, 0x00, 0xD001B, 0x02); else if (hw === 'c64') out.unshift(0xF0018, 0x0F); else if (hw === 'sfc') out.unshift(0xB006C, 0x20, 0xB005C, 0xFF, 0xB000C, 0x7F, 0xB001C, 0x7F); else if (hw === 'bubble') out.unshift(0x110007, 0x3F, 0x110107, 0xFF); else if (hw === 'amiga') { /* (Paula: nothing to set) */ } else if (hw === 'aes') out.unshift(0x90022, 0x00, 0x90027, 0x00, 0x90007, 0xBF, 0xA0001, 0x3F, 0x90010, 0x01, 0x90011, 0xC0); else out.unshift(0x4017, 0x40, 0x4015, 0x0F); }
    const full = this.full; this.full = false; const sh = this.shadow, C = this.chips;
    const w = (a, val) => { if (!full && sh.get(a) === val) return; sh.set(a, val); out.push(a, val); };
    const wf = (a, val) => { sh.set(a, val); out.push(a, val); };
    const ws = (a, val) => { sh.set(a, val); };   // what a register holds after a write whose trigger bit does not stay
    if (hw === 'gb') {   // NR51: each channel to the left, the right or both, from its pan
      const pan = (s && s.pan) || {}; let r51 = 0;
      for (const c of CH) if (c.hw === 'gb') { const vo = this.voices[c.id], p = vo.panO != null ? vo.panO : vo.panA != null ? vo.panA : pan[c.id] || 0; if (p <= 33) r51 |= 0x10 << c.idx; if (p >= -33) r51 |= 1 << c.idx; }
      w(0xFF25, r51);
    }
    if (hw === 'sms') {   // the GG's stereo register: each channel left, right or both (the FM unit is in the middle)
      const pan = (s && s.pan) || {}; let st = 0;
      for (const c of CH) if (c.hw === 'sms' && c.chip === 'SN76489') { const vo = this.voices[c.id], p = vo.panO != null ? vo.panO : vo.panA != null ? vo.panA : pan[c.id] || 0; if (p <= 33) st |= 0x10 << c.idx; if (p >= -33) st |= 1 << c.idx; }
      w(0x80008, st);
    }
    if (hw === 'md' || hw === 'sms') {   // the noise on tone 3's rate where tone 3 has no part
      const T3 = hw === 'md' ? 'Q3' : 'T3', TN = hw === 'md' ? 'QN' : 'TN', own = !((s && s.ch[T3]) || []).length && !this.live[T3];
      this.voices[T3].snOwn = own; this.voices[TN].snOwn = own;
    }
    if (hw === 'md') {   // the DAC in place of FM6; the LFO at the rate the sounding patches ask (the fastest)
      w(0x9002B, CS.mdDac(C) ? 0x80 : 0x00);
      let lf = 0; for (let i = 1; i <= 6; i++) { const vo = this.voices['Y' + i]; if (vo.on && vo.inst && vo.inst.fm && vo.inst.fm.lfo > lf) lf = vo.inst.fm.lfo; }
      if (lf) this.lfoKeep = lf; w(0x90022, this.lfoKeep ? 0x08 | (this.lfoKeep - 1) : 0x00);
    }
    if (hw === 'pc98' || hw === 'aes') {   // the LFO, as the MD's
      let lf = 0; for (const c of CH) if (c.hw === hw && c.kind === 'fm4') { const vo = this.voices[c.id]; if (vo.on && vo.inst && vo.inst.fm && vo.inst.fm.lfo > lf) lf = vo.inst.fm.lfo; }
      if (lf) this.lfoKeep = lf; w(0x90022, this.lfoKeep ? 0x08 | (this.lfoKeep - 1) : 0x00);
    }
    if (hw === 'x68k') {   // the OPM's LFO: the rate the sounding patches ask (the OPN's eight, as the OPM's nearest), a triangle
      let lf = 0; for (const c of CH) if (c.hw === hw && c.kind === 'fm4') { const vo = this.voices[c.id]; if (vo.on && vo.inst && vo.inst.fm && vo.inst.fm.lfo > lf) lf = vo.inst.fm.lfo; }
      if (lf) this.lfoKeep = lf; const r = this.lfoKeep ? CS.opmLfrq(this.lfoKeep) : 0;
      w(0xD0018, r); w(0xD0019, this.lfoKeep ? 0x40 : 0); w(0xD0119, this.lfoKeep ? 0xC0 : 0x80);
    }
    if (hw === 'c64') {   // the SID's filter: the voices whose instrument asks for it; the cutoff, resonance and mode of the newest such note
      let own = null, route = 0;
      for (const c of CH) if (c.hw === 'c64') { const vo = this.voices[c.id]; if (vo.on && vo.inst && vo.inst.sid && vo.inst.sid.flt) { route |= 1 << c.idx; if (!own || vo.trigAt > own.trigAt) own = vo; } }
      if (own) {
        const F = own.inst.sid, ph = F.fld > 0 && F.flr > 0 ? (own.age / F.flr) % 1 : 0, lfo = F.fld > 0 && F.flr > 0 ? F.fld * (ph < 0.5 ? 2 * ph : 2 - 2 * ph) : 0;
        this.sidF = { fc: Math.max(0, Math.min(2047, Math.round(F.fc + F.fcs * own.age + lfo))), res: F.res, mode: F.fmode };
      }
      const F = this.sidF || { fc: 1024, res: 0, mode: 1 };
      w(0xF0015, F.fc & 7); w(0xF0016, F.fc >> 3); w(0xF0017, (F.res << 4) | route); w(0xF0018, (F.mode << 4) | 15);
    }
    if (hw === 'pce' || hw === 'md' || hw === 'pc98' || hw === 'aes' || hw === 'x68k' || hw === 'sfc' || hw === 'ps1') { const pan = (s && s.pan) || {}; for (const c of CH) if (c.hw === hw) { const vo = this.voices[c.id]; vo.pan = vo.panO != null ? vo.panO : vo.panA != null ? vo.panA : pan[c.id] || 0; } }
    if (hw === 'md' && CS.mdDac(C)) { const p = this.voices.YD.pan || 0; w(0xA00B6, (p <= 33 ? 0x80 : 0) | (p >= -33 ? 0x40 : 0)); }   // the DAC plays through FM6's left / right bits
    if ((hw === 'msx' || hw === 'sms') && C.OPLL) {   // the rhythm section on or off; its drums' pitches (the YM2413's application notes)
      const rh = CS.opllRhythm(C), R = 0x50000;
      if (rh) { w(R | 0x16, 0x20); w(R | 0x26, 0x05); w(R | 0x17, 0x50); w(R | 0x27, 0x05); w(R | 0x18, 0xC0); w(R | 0x28, 0x01); }
      else w(R | 0x0E, 0x00);
    }
    if (hw === 'msx' && C.SCC) { const own = !((s && s.ch.K4) || []).length; this.voices.K5.sccOwn = own; }
    if (full && hw === 'fc') {   // the chips' own setup, and every voice writes all it holds (waves, the VRC7 user instrument …)
      if (C.MMC5) w(0x5015, 0x03);
      if (C.FDS) { w(0x4089, 0x00); w(0x408A, 0xE8); w(0x4083, 0x00); }
    }
    if (full) for (const id in this.voices) this.voices[id].dirty = true;
    for (const c of CH) {
      if (c.hw !== hw || (c.chip !== base && !C[c.chip])) continue;
      if (!CS.chanOn(C, c)) continue;   // (the N163's count, the OPLL's rhythm, the YM2612's DAC)
      this.voices[c.id].regs(w, wf, ws);
    }
    if (hw === 'fc' && C['5B']) {   // the 5B mixer is one register for all three channels: 0 lets tone / noise through
      let r7 = 0x3F;
      for (let i = 0; i < 3; i++) { const m = this.voices['S' + (i + 1)].ayMode | 0; if (m & 1) r7 &= ~(1 << i); if (m & 2) r7 &= ~(8 << i); }
      w(0x30007, r7);
    }
    if (hw === 'pc88' || hw === 'pc98' || hw === 'aes') {   // the SSG's mixer (its I/O ports' bits as the machines keep them)
      let r7 = 0xBF;
      for (const c of CH) if (c.hw === hw && c.ssg) { const m = this.voices[c.id].ayMode | 0; if (m & 1) r7 &= ~(1 << c.idx); if (m & 2) r7 &= ~(8 << c.idx); }
      w(0x90007, r7);
    }
    if (hw === 'msx') {   // the PSG's mixer (bit 7: its port B an output, as the MSX keeps it) and the SCC's key-on bits
      let r7 = 0xBF;
      for (let i = 0; i < 3; i++) { const m = this.voices['A' + (i + 1)].ayMode | 0; if (m & 1) r7 &= ~(1 << i); if (m & 2) r7 &= ~(8 << i); }
      w(0x60007, r7);
      if (C.SCC) { let k = 0; for (let i = 0; i < 5; i++) if (this.voices['K' + (i + 1)].key) k |= 1 << i; w(0x7008F, k); }
    }
    if (hw === 'sfc') {   // the S-DSP: the voices' echo, noise and pitch modulation bits, the keys; the song's echo
      let kon = 0, koff = 0, eon = 0, non = 0, pm = 0, own = null;
      for (const c of CH) if (c.hw === 'sfc') {
        const vo = this.voices[c.id], S = (vo.inst && vo.inst.spc) || CS.SPC_DEF, bit = 1 << c.idx;
        if (vo.kon) { kon |= bit; vo.kon = false; } else if (vo.koff) koff |= bit;
        if (S.echo) eon |= bit; if (S.pmod && c.idx) pm |= bit;
        if (S.noi) { non |= bit; if (vo.on && vo.key && (!own || vo.trigAt > own.trigAt)) own = vo; }
      }
      if (own) this.nrate = own.nrate;
      const E = (s && s.echo) || (CS.echoOf ? CS.echoOf(null) : null);
      if (E) {
        w(0xB007D, E.on ? E.edl : 0); w(0xB000D, E.efb & 255); w(0xB002C, (E.on ? E.evl : 0) & 255); w(0xB003C, (E.on ? E.evr : 0) & 255);
        for (let i = 0; i < 8; i++) w(0xB000F | (i << 4), E.fir[i] & 255);
      }
      w(0xB003D, non); w(0xB002D, pm); w(0xB004D, E && E.on ? eon : 0); w(0xB006C, (E && E.on ? 0 : 0x20) | (this.nrate || 16));
      w(0xB005C, koff); if (kon) wf(0xB004C, kon);
    }
    if (hw === 'amiga') w(0xC00F0, s && s.led ? 1 : 0);   // the LED filter (the song's)
    if (hw === 'ps1') {   // the SPU: the voices' reverb sends, noise and pitch modulation bits, the keys; the song's reverb
      let kon = 0, koff = 0, eon = 0, non = 0, pm = 0, own = null;
      for (const c of CH) if (c.hw === 'ps1') {
        const vo = this.voices[c.id], S = (vo.inst && vo.inst.spc) || CS.SPC_DEF, bit = 1 << c.idx;
        if (vo.kon) { kon |= bit; vo.kon = false; } else if (vo.koff) koff |= bit;
        if (S.echo) eon |= bit; if (S.pmod && c.idx) pm |= bit;
        if (S.noi) { non |= bit; if (vo.on && vo.key && (!own || vo.trigAt > own.trigAt)) own = vo; }
      }
      if (own) this.nclk = own.nclk;
      const E = (s && s.rev) || (CS.psxRevOf ? CS.psxRevOf(null) : null), RV = E && CS.PSX_REV[E.type];
      if (RV) {
        for (let k = 0; k < 32; k++) w(0x132000 | k, RV[1][k]);
        w(0x132020, (0x80000 - RV[0]) >> 3);
        w(0x131002, E.on ? CS.psxEvol(E.vl) : 0); w(0x131003, E.on ? CS.psxEvol(E.vr) : 0);
      }
      w(0x131000, 0x3FFF); w(0x131001, 0x3FFF);
      const nc = this.nclk != null ? this.nclk : 40;
      w(0x13100E, 0xC000 | (nc << 8) | (E && E.on ? 0x80 : 0));
      w(0x131008, pm & 0xFFFF); w(0x131009, pm >> 16); w(0x13100A, non & 0xFFFF); w(0x13100B, non >> 16);
      w(0x13100C, E && E.on ? eon & 0xFFFF : 0); w(0x13100D, E && E.on ? eon >> 16 : 0);
      w(0x131006, koff & 0xFFFF); w(0x131007, koff >> 16);
      if (kon) { if (kon & 0xFFFF) wf(0x131004, kon & 0xFFFF); if (kon >> 16) wf(0x131005, kon >> 16); }
    }
    if (hw === 'bubble') {   // the two AYs' mixers (the second's I/O ports outputs: they drive the K005289), the low pass on the second's outputs
      for (const b of [0, 1]) {
        let r7 = b ? 0xFF : 0x3F;
        for (let i = 0; i < 3; i++) { const m = this.voices['B' + (b * 3 + i + 1)].ayMode | 0; if (m & 1) r7 &= ~(1 << i); if (m & 2) r7 &= ~(8 << i); }
        w(0x110007 | (b << 8), r7);
      }
      w(0x122000, s && s.bflt ? 1 : 0);
    }
    if (this.playing && s) this.tick++;
    return out;
  }
  // what the editor shows per channel: volume, pitch (for the meters and the keyboard)
  // what the page shows of each channel: [level, pitch (noise: period index), on, frequency Hz, duty, wave (N163 / FDS),
  // DPCM sample, frames since the DPCM sample started]
  state() { const o = {}; for (const id in this.voices) { const v = this.voices[id]; o[id] = [v.outVol, v.kind === 'noise' ? v.nidx : CS.isDrumK(v.kind) ? v.drums | 0 : v.pitch, v.on ? 1 : 0, v.fHz || 0, v.duty | 0, v.kind === 'n163' || v.kind === 'fds' || v.kind === 'gbwave' || v.kind === 'pcewave' || v.kind === 'sccwave' || v.kind === 'kwave' ? v.wave : null, v.kind === 'dpcm' ? v.dmc : v.kind === 'brr' || v.kind === 'vag' ? (v.inst && v.inst.spc && v.inst.spc.noi ? -2 : v.srcn | 0) : v.kind === 'paula' ? v.srcn | 0 : -1, v.kind === 'brr' || v.kind === 'paula' || v.kind === 'vag' ? v.age : v.dAge || 0]; } return o; }
}
CS.Sequencer = Sequencer;
})(typeof globalThis !== 'undefined' ? globalThis : this);
