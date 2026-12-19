/* BIT8YTE — the chips, the sequencer and the output stage put together: render(out, n) fills n samples.
   The same code runs in the AudioWorklet (worklet.js), for the WAV export and for the tests in node.
   Register writes land at the exact cycle of their frame; the Famicom's output stage is a 37 Hz high-pass and a
   14 kHz low-pass (NES: 90 Hz / 440 Hz high-pass, switchable). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
// the output stages: high-pass, a second high-pass, low-pass (Hz). GB: the DMG's output capacitor (≈ 28 Hz)
const STAGES = { fc: [37, 0, 14000], nes: [90, 440, 14000], flat: [5, 0, 20000], gb: [28, 0, 18000], pce: [16, 0, 18000], msx: [20, 0, 16000],
  // the MD: the model 2's output (≈ 7.5 kHz) and the first model's softer one (its RC low-pass near 3.4 kHz); the SMS, the GG's speaker-less line out
  md2: [16, 0, 7600], md: [16, 0, 3390], sms: [18, 0, 12000], gg: [24, 0, 16000],
  // the OPN machines' line outputs: the PC-88's (its mixer's low-pass), the PC-98 86 board's, the AES's
  pc88: [20, 0, 10500], pc98: [16, 0, 15500], aes: [18, 0, 14000],
  // the X68K's line out (its ADPCM's low-pass near the OPM's top end)
  x68k: [16, 0, 13000],
  // the C64's audio out (its 6581 / 8580 output stage, a gentle low-pass)
  c64: [16, 0, 15000],
  // the SFC's audio out (after the DSP's own interpolation, which already rounds the top off)
  sfc: [12, 0, 16000],
  // the Amiga: the A500's output (its RC low-pass, 360 Ω × 0.1 µF ≈ 4.4 kHz; the coupling capacitor ≈ 5 Hz) and the
  // A1200's (its low-pass ≈ 34 kHz, above the band); the LED filter is Paula's machine's (paula.js), switched by the song
  a500: [5, 0, 4421], a1200: [5, 0, 34000],
  // the bubble-memory arcade board's amplifier (the second AY's own switchable low pass is the machine's, bubble.js)
  bubble: [14, 0, 12000],
  // the PS1's line out (its DAC's own filter near the top of the band)
  ps1: [10, 0, 20000] };
CS.STAGES = STAGES;
// a stage key ("fc", "fc@0.6") → { k, a, tail }; a stage's corners at amount a (flat's at 0, its own at 1)
CS.stageSplit = key => { const m = /^(.*)@([\d.]+)$/.exec(String(key || '')); if (!m) return { k: key, a: 1, tail: '' }; const a = Math.max(0, Math.min(1, +m[2])); return { k: m[1], a, tail: a < 1 ? '@' + a : '' }; };
CS.stageAt = (k, a) => {
  const s = STAGES[k] || STAGES.fc, f = STAGES.flat; if (a == null || a >= 1 || k === 'flat') return s;
  const lg = (x, y) => Math.exp(Math.log(x) * (1 - a) + Math.log(y) * a);
  return [lg(f[0], s[0]), s[1] ? (lg(1, s[1]) < 2 ? 0 : lg(1, s[1])) : 0, lg(f[2], s[2])];
};
/* the other hardware: each a stereo chip at its own clock (writes come timed in Famicom CPU cycles and are scaled),
   stepped into a left and a right Blip. ids: its channels in the order of the chip's mute bits */
CS.MACHINES = {
  gb: { clock: () => CS.GB_CLOCK, make: (L, R) => new CS.GBAPU(L, R), ids: ['G1', 'G2', 'GW', 'GN'] },
  pce: { clock: () => CS.PCE_CLOCK, make: (L, R) => new CS.PCEPSG(L, R), ids: ['H1', 'H2', 'H3', 'H4', 'H5', 'H6'] },
  // the MSX: mono, its chips at the Famicom's CPU clock (the PSG and SCC at 3.58 MHz / 2, the OPLL a step every 36)
  msx: { clock: () => CS.CPU, make: L => new CS.MSX(L), ids: ['A1', 'A2', 'A3', 'K1', 'K2', 'K3', 'K4', 'K5', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'LR'] },
  // the MD (stereo: the YM2612's left / right, the PSG in the middle) and the SMS / GG, in the Famicom's CPU cycles
  md: { clock: () => CS.CPU, make: (L, R) => new CS.MD(L, R), ids: ['Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y6', 'YD', 'Q1', 'Q2', 'Q3', 'QN'] },
  sms: { clock: () => CS.CPU, make: (L, R) => new CS.SMS(L, R), ids: ['T1', 'T2', 'T3', 'TN', 'U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'UR'] },
  // the OPN family (opn.js): FM, the SSG, then the rhythm or ADPCM-A, and the ADPCM-B
  pc88: { clock: () => CS.CPU, make: (L, R) => new CS.OPNM('YM2203', L, R), ids: ['O1', 'O2', 'O3', 'OS1', 'OS2', 'OS3'] },
  pc98: { clock: () => CS.CPU, make: (L, R) => new CS.OPNM('YM2608', L, R), ids: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'WS1', 'WS2', 'WS3', 'WR', 'WB'] },
  aes: { clock: () => CS.CPU, make: (L, R) => new CS.OPNM('YM2610', L, R), ids: ['Z1', 'Z2', 'Z3', 'Z4', 'ZS1', 'ZS2', 'ZS3', 'ZA1', 'ZA2', 'ZA3', 'ZA4', 'ZA5', 'ZA6', 'ZB'] },
  // the X68K (x68k.js): the OPM's eight channels, then the PCM driver's eight
  x68k: { clock: () => CS.CPU, make: (L, R) => new CS.X68M(L, R), ids: ['X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'X7', 'X8', 'XP1', 'XP2', 'XP3', 'XP4', 'XP5', 'XP6', 'XP7', 'XP8'] },
  // the C64 (sid.js): the SID's three voices, mono
  c64: { clock: () => CS.CPU, make: L => new CS.C64M(L), ids: ['C1', 'C2', 'C3'] },
  // the SFC (spc.js): the S-DSP's eight voices
  sfc: { clock: () => CS.CPU, make: (L, R) => new CS.SFCM(L, R), ids: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'] },
  // the Amiga (paula.js): Paula's four channels, at the PAL colour clock
  amiga: { clock: () => CS.PAULA_CLOCK, make: (L, R) => new CS.AmigaM(L, R), ids: ['J1', 'J2', 'J3', 'J4'] },
  // the bubble-memory arcade board (bubble.js): the two AYs' six channels, the K005289's two; mono
  bubble: { clock: () => CS.CPU, make: (L, R) => new CS.BubbleM(L, R), ids: ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'E1', 'E2'] },
  // the PS1 (psx.js): the SPU's twenty-four voices
  ps1: { clock: () => CS.CPU, make: (L, R) => new CS.PSXM(L, R), ids: Array.from({ length: 24 }, (_, i) => 'R' + (i + 1)) },
};
/* each hardware's level against the Famicom's, so a song sounds about as loud whichever it is made on (the handheld
   and the PC Engine come out of their chips some 5 dB quieter); the master fader (CS.masterOf) goes on top */
// each machine's bus faders as the engine numbers them (render.c G_M0 …: the machine itself '.', or its chip)
const MACH_G = { gb: ['.'], pce: ['.'], msx: ['psg', 'scc', 'opll'], md: ['fm', 'psg'], sms: [null, 'psg', 'opll'], pc88: ['fm', 'ssg'], pc98: ['fm', 'ssg'], aes: ['fm', 'ssg'],
  x68k: ['fm', 'pcm'], c64: ['sid'], sfc: ['dsp'], amiga: ['p'], bubble: ['ay1', 'ay2', 'k'], ps1: ['spu'] };
/* the same slots' bus keys (CS.busKey's chip): a slot is a chip's own output buffers (its own Blips), so its bus can
   go through its DAC model (dac.js) alone. The Famicom's: 2A03, VRC6, VRC7, FDS, MMC5, N163, 5B (slots 0 - 6) */
const FC_K = ['2A03', 'VRC6', 'VRC7', 'FDS', 'MMC5', 'N163', '5B'];
const OPN_K = c => [c, c];
const MACH_K = { gb: ['DMG'], pce: ['HuC6280'], msx: ['PSG', 'SCC', 'OPLL'], md: ['YM2612', 'SN76489'], sms: [null, 'SN76489', 'OPLL'], pc88: OPN_K('YM2203'), pc98: OPN_K('YM2608'), aes: OPN_K('YM2610'),
  x68k: ['YM2151', 'PCM8'], c64: ['SID'], sfc: ['S-DSP'], amiga: ['Paula'], bubble: ['AY8910', 'AY8910', 'K005289'], ps1: ['SPU'] };
CS.MACH_K = MACH_K; CS.FC_K = FC_K;
/* each machine's chips onto their slots' buffers (S[i] = [left, right]; a mono machine's right is null). A chip
   that writes both sides of a mono source (the SMS's FM unit, the OPN's SSG) gets a splitter */
const both = (L, R) => (R ? { add: (t, d) => { L.add(t, d); R.add(t, d); }, imp: (t, v, per) => { L.imp(t, v, per); R.imp(t, v, per); } } : L);
const ROUTE = {
  gb: (M, S) => { M.L = S[0][0]; M.R = S[0][1]; },
  pce: (M, S) => { M.L = S[0][0]; M.R = S[0][1]; },
  msx: (M, S) => { M.psg.bus = S[0][0]; M.scc.bus = S[1][0]; if (M.opll) M.opll.bus = S[2][0]; },
  md: (M, S) => { M.fm.L = S[0][0]; M.fm.R = S[0][1]; M.psg.L = S[1][0]; M.psg.R = S[1][1]; },
  sms: (M, S) => { M.psg.L = S[1][0]; M.psg.R = S[1][1]; if (M.opll) M.opll.bus = both(S[2][0], S[2][1]); },
  opn: (M, S) => { M.fm.L = S[0][0]; if (!M.mono) M.fm.R = S[0][1]; M.ssg.bus = M.mono ? S[1][0] : both(S[1][0], S[1][1]); },
  x68k: (M, S) => { M.fm.L = S[0][0]; M.fm.R = S[0][1]; M.L = S[1][0]; M.R = S[1][1]; },
  c64: (M, S) => { M.sid.L = S[0][0]; },
  sfc: (M, S) => { M.dsp.L = S[0][0]; M.dsp.R = S[0][1]; },
  ps1: (M, S) => { M.spu.L = S[0][0]; M.spu.R = S[0][1]; },
  amiga: (M, S) => { M.p.L = S[0][0]; M.p.R = S[0][1]; },
  bubble: (M, S) => { M.ay1.bus = S[0][0]; M.ay2.bus = S[1][0]; M.k.bus = S[2][0]; },
};
ROUTE.pc88 = ROUTE.pc98 = ROUTE.aes = ROUTE.opn;
/* the channels whose chip's own envelope rings on after the note (the sequencer's level stands still there): for the
   mixer's meters, each machine channel's (CS.MACHINES ids order) chip and its channel there — 1 the OPLL, 2 the
   four-operator FM, 3 the SID, 4 the S-DSP, 5 the SPU (the FC's VRC7 is 0) */
const LV = { msx: i => (i >= 8 && i < 17 ? [1, i - 8] : null), sms: i => (i >= 4 && i < 13 ? [1, i - 4] : null), md: i => (i < 6 ? [2, i] : null),
  pc88: i => (i < 3 ? [2, i] : null), pc98: i => (i < 6 ? [2, i] : null), aes: i => (i < 4 ? [2, [1, 2, 4, 5][i]] : null), x68k: i => (i < 8 ? [2, i] : null),
  c64: i => [3, i], sfc: i => [4, i], ps1: i => [5, i] };
const OPLL_LV = (C, ch) => { const S = C && C.slot[(ch << 1) | 1]; return !S || S.egOut > 123 ? 0 : Math.pow(10, -S.egOut * 0.375 / 20); };
const FM4_LV = (F, ch) => { if (!F || ch >= F.n) return 0; const O = F.opsOf(ch), A = CS.FM4_CARRIERS[F.ch[ch].alg & 7]; let e = 0x3FF; for (let j = 0; j < 4; j++) if (A[j] && O[j].env < e) e = O[j].env; return e > 0x380 ? 0 : Math.pow(10, -e * 0.09375 / 20); };
const HW_GAIN = { fc: 1.12, gb: 1.75, pce: 1.85, msx: 1.25, md: 0.8, sms: 1.6, pc88: 1, pc98: 0.8, aes: 0.8, x68k: 0.8, c64: 1, sfc: 1, amiga: 1, bubble: 1.2, ps1: 1 };
/* a stack's transport: what the page (worklet.js) does to one sequencer, done to each unit's, with every channel under
   its name in the project (a second copy's G1 is G1_2) */
const NOSONG = { len: 0, loop: -1, ch: {}, insts: [], auto: {}, pan: null };
/* a compiled song with only what sounds the same for any track (the S-DSP's echo, the SPU's reverb, the LED filter, the
   bubble's filter): no notes, no pan, no bus, no lines. The library's preset heard on chips of its own (worklet audR) */
CS.songSound = C => {
  if (!C) return null;
  const one = u => Object.assign({}, NOSONG, { bus: null, busA: null, echo: u.echo || null, rev: u.rev || null, led: u.led || 0, bflt: u.bflt || 0 });
  return C.units ? Object.assign({}, NOSONG, { bus: null, busA: null, units: C.units.map(u => one(u || {})) }) : one(C);
};
class MultiSeq {
  constructor(r) { this.r = r; this._song = null; }
  get subs() { return this.r.subs || []; }
  // unit k's song (the loop playback's range goes to every unit, so they all turn back together)
  part(C, k) { if (!C) return null; const u = (C.units && C.units[k]) || Object.assign({}, NOSONG, { len: C.len }); if (C.range) u.range = C.range; else delete u.range; return u; }
  get song() { return this._song; }
  set song(C) { this._song = C; this.subs.forEach((r, k) => { r.seq.song = this.part(C, k); }); }
  get tick() { const s = this.subs[0]; return s ? s.seq.tick : 0; }
  get playing() { return this.subs.some(r => r.seq.playing); }
  set playing(v) { for (const r of this.subs) r.seq.playing = v; }
  get ended() { const S = this.subs; return S.length > 0 && S.every(r => r.seq.ended); }
  set ended(v) { for (const r of this.subs) r.seq.ended = v; }
  set full(v) { for (const r of this.subs) r.seq.full = v; }
  // each unit's own channels only (a unit's sequencer has a voice for every channel of every machine, the others idle)
  mine(k, id) { const c = CS.chan(id), u = this.r.units && this.r.units[k]; return !!(c && u && c.hw === u.hw); }
  get live() { const o = {}; this.subs.forEach((r, k) => { for (const id in r.seq.live) if (this.mine(k, id)) o[this.r.idOf(k, id)] = r.seq.live[id]; }); return o; }
  load(C) { this._song = C; this.subs.forEach((r, k) => r.seq.load(this.part(C, k))); }
  seek(t) { for (const r of this.subs) r.seq.seek(t); }
  start(at) { for (const r of this.subs) r.seq.start(at); }
  stop() { for (const r of this.subs) r.seq.stop(); }
  setLive(id, ev, insts) { const w = this.r.where(id); if (w) w.r.seq.setLive(w.nid, ev, insts); }
  state() { const o = {}; this.subs.forEach((r, k) => { const st = r.seq.state(); for (const id in st) if (this.mine(k, id)) o[this.r.idOf(k, id)] = st[id]; }); return o; }
  setChips() {} setSamples() {}
}
class Renderer {
  constructor(sr, block) {
    this.sr = sr; this.block = block || 1024;
    this.blip = new CS.Blip(CS.CPU, sr, this.block);
    this.dmem = new Uint8Array(0x4000).fill(0x55);
    this.apu = new CS.APU(this.blip, a => a >= 0xC000 ? this.dmem[a - 0xC000] : 0x55);
    this.vrc6 = new CS.VRC6(this.blip);
    // the other expansion chips (each file may be absent in an old page; the sequencer only writes chips that are on)
    this.vrc7 = CS.VRC7 ? new CS.VRC7(this.blip) : null;
    this.blipF = new CS.Blip(CS.CPU, sr, this.block); this.fds = CS.FDS ? new CS.FDS(this.blipF) : null;   // FDS: own buffer, own RC low-pass
    this.fdsA = 1 - Math.exp(-2 * Math.PI * 2000 / sr); this.fdsLp = 0; this.tmpF = new Float32Array(this.block);
    this.mmc5 = CS.MMC5 ? new CS.MMC5(this.blip) : null;
    this.n163 = CS.N163 ? new CS.N163(this.blip) : null;
    this.s5b = CS.S5B ? new CS.S5B(this.blip) : null;
    // each expansion chip its own buffer (its bus's slot: the 2A03's is this.blip, the FDS's blipF)
    this.fcB = FC_K.map((k, i) => (i === 0 ? this.blip : i === 3 ? this.blipF : new CS.Blip(CS.CPU, sr, this.block)));
    [null, this.vrc6, this.vrc7, null, this.mmc5, this.n163, this.s5b].forEach((c, i) => { if (c) c.bus = this.fcB[i]; });
    this.dacs = []; this.dacK = ''; this.slA = new Float32Array(this.block); this.slB = new Float32Array(this.block);
    this.seq = this.seq0 = new CS.Sequencer();
    this.subs = null; this.raw = false;   // a stack: a renderer per unit (raw: its output before the master and the knee)
    this.fx = null; this.dry = false;   // the master's inserts (js/core/mfx.js, setFx); dry: the output before the master and the knee, for them
    this.chips = { VRC6: true };
    this.nextFrame = 0; this.frames = 0; this.tmp = new Float32Array(this.block);
    // the handheld: its APU at its own clock, into a left and a right buffer (made when a GB project is loaded)
    this.hw = 'fc'; this.mach = null; this.stereo = false; this.tmpR = new Float32Array(this.block);
    this.gain = 1.35; this.hwG = HW_GAIN.fc; this.master = this.master0 = 1; this.setStage('fc');
    this.peak = [0, 0];   // the loudest sample before the soft knee, each side (the master's peak display)
    this.log = null;   // when an array: every frame's writes are kept (tests)
    // the engine in WebAssembly (wasm.js) when it is ready: the same samples, faster. The scripts' chips above stay
    // (they are what it falls back to), told everything, but not run. A stack's renderer uses its units' instead.
    this.w = CS.W && !CS.noWasm ? new CS.W.Core(sr, this.block) : null;
    if (this.w) { this.w.stage(this.h1, this.h2, this.lpA, true); this.wSt = [this.h1, this.h2, this.lpA]; }
    this.setl = 0; this.settle();   // (the Famicom's chips at rest: the DMC's level is 0.37 of full)
  }
  // the engine's memory given back now (it is also when the renderer is collected)
  free() { if (this.w) { this.w.free(); this.w = null; } if (this.subs) for (const r of this.subs) r.free(); }
  /* k: a stage's name, with "@amount" (0 – 1) when the master's OUT window sets how much of it is heard
     ([12-19 こあ「DAC のようにウインドウを開いて、かかり具合（比率）を調整」]): its corners move from flat's toward its
     own on a log scale (CS.stageAt), so 0 is flat and 1 the machine's line out */
  setStage(k) {
    const at = CS.stageSplit(k);
    if (this.subs) { this.stage = k; for (const r of this.subs) r.setStage(at.k === 'flat' ? 'flat' : CS.HW[r.hw].stages[0] + at.tail); return; }   // a stack: each unit's own stage, or all flat
    const s = CS.stageAt(at.k, at.a); this.stage = k; this.stageB = at.k;
    const sr = this.sr; this.h1 = 1 / (1 + 2 * Math.PI * s[0] / sr); this.h2 = s[1] ? 1 / (1 + 2 * Math.PI * s[1] / sr) : 0;
    this.lpA = 1 - Math.exp(-2 * Math.PI * s[2] / sr);
    /* each side's filter state: made once, kept when the stage changes ([12-18 こあ「起動時にブツ音」] made new it dropped
       what the output was at to 0: a thump, each time a stack's project came, while it played too) */
    if (!this.fl) this.fl = [new Float64Array(5), new Float64Array(5)];
    if (this.w) { this.w.stage(this.h1, this.h2, this.lpA, false); this.wSt = [this.h1, this.h2, this.lpA]; }
  }
  // a stack: a renderer per unit, made again when the units change (their order or hardware)
  setMulti(proj) {
    const U = CS.unitsOf(proj), key = U.map(u => u.hw + (u.copy || 1)).join();
    if (!this.subs || this.subsKey !== key) {
      const was = this.seq && this.seq.song, play = this.seq && this.seq.playing, at = this.seq ? this.seq.tick : 0;
      if (this.subs) for (const r of this.subs) r.free();
      this.subs = U.map(u => { const r = new Renderer(this.sr, this.block); r.raw = true; return r; }); this.subsKey = key; this.units = U.map(u => ({ hw: u.hw, copy: u.copy || 1 }));
      if (this.subs[0]) this.subs[0].onFrame = () => { this.frames = this.subs[0].frames; if (this.onFrame) this.onFrame(); };
      this.seq = new MultiSeq(this); this.hw = 'multi'; this.stereo = true; this.hwG = 1; this.mach = null;
      if (!this.tmpA || this.tmpA.length < this.block) { this.tmpA = new Float32Array(this.block); this.tmpB = new Float32Array(this.block); }
      this.subs.forEach((r, k) => r.setProject(CS.unitProj(proj, U[k])));
      if (this.muteSet) this.setMute(this.muteSet);
      if (this.part && !this.part.has(-1)) this.setPart(this.part);
      // what was playing goes on (the page sends the song compiled for the new stack right after)
      if (was && was.units && was.units.length === U.length) this.seq.load(was);
      if (play) { for (const r of this.subs) { r.seq.playing = true; r.seq.full = true; r.seq.tick = at; } this.seq.seek(at); }
    } else this.subs.forEach((r, k) => r.setProject(CS.unitProj(proj, U[k])));
    this.master = this.master0 = CS.masterOf(proj) / 100;
    this.setStage(this.stage === 'flat' ? 'flat' : 'auto');
  }
  // a channel's unit and its name there (G1_2 → the second handheld's G1), and back
  where(id) { const c = CS.chan(id); if (!c || !this.units) return null; const k = this.units.findIndex(u => u.hw === c.hw && u.copy === c.copy); return k < 0 ? null : { r: this.subs[k], k, nid: c.nid }; }
  idOf(k, nid) { const u = this.units[k]; return u && u.copy > 1 ? nid + '_' + u.copy : nid; }
  setProject(proj) {
    const hw = CS.hwOf(proj); this.busB = this.busM = undefined;   // (the chips may be new: the bus gains go again)
    if (hw === 'multi') { this.setMulti(proj); return; }
    if (this.subs) { for (const r of this.subs) r.free(); this.subs = null; this.units = null; this.seq = this.seq0; this.hw = null; this.hwG = 1; }
    if (hw !== this.hw) {
      this.hw = hw; this.settle(); this.stereo = !!CS.HW[hw].stereo; this.hwG = HW_GAIN[hw] || 1;
      const M = CS.MACHINES[hw];
      if (M) {
        const clk = M.clock(); this.mF = clk / CS.CPU; this.blipL = new CS.Blip(clk, this.sr, this.block); this.blipR = new CS.Blip(clk, this.sr, this.block);
        this.mach = M.make(this.blipL, this.blipR); this.machIds = M.ids;
        // each chip its own slot (the first slot is blipL / blipR)
        const mono = !CS.HW[hw].stereo || this.mach.mono;
        this.sbs = MACH_K[hw].map((k, i) => (!k ? null : i === 0 ? [this.blipL, mono ? null : this.blipR] : [new CS.Blip(clk, this.sr, this.block), mono ? null : new CS.Blip(clk, this.sr, this.block)]));
        this.sbMono = mono; ROUTE[hw](this.mach, this.sbs);
        this.dacs = []; this.dacK = ''; this.busB = undefined;
        if (this.muteSet) this.setMute(this.muteSet);
      } else { this.mach = null; this.sbs = null; this.dacs = []; this.dacK = ''; }
      if (this.w) { this.w.hw(this.mach ? hw : 'fc', this.stereo, this.hwG); this.wPcm = null; if (this.muteSet) this.setMute(this.muteSet); }
      if (CS.HW[hw].stages.indexOf(this.stageB || this.stage) < 0) this.setStage(CS.HW[hw].stages[0]);
    }
    this.master = this.master0 = CS.masterOf(proj) / 100;
    const was = this.chips; this.chips = Object.assign({}, proj.chips || {}); this.seq.setChips(this.chips, proj);
    if (this.mach && this.mach.setChips) this.mach.setChips(this.chips);
    // a chip switched on starts from power-on (its timers had stood still while it was off)
    for (const [k, c] of [['VRC7', this.vrc7], ['FDS', this.fds], ['MMC5', this.mmc5], ['N163', this.n163], ['5B', this.s5b]]) if (c && this.chips[k] && !was[k]) { c.reset(); c.next = 0; }
    const L = CS.dmcLayout(proj.samples); this.dmem.set(L.mem); this.seq.setSamples(L.map);
    if (this.mach && this.mach.setPcm) this.mach.setPcm(CS.pcmOf(proj)); this.seq.setPcm(CS.pcmOf(proj).length, CS.pcmOf(proj));
    if (this.w) { this.wChips(); this.w.dmem(this.dmem); this.wSamples(); }
    this.setDeclick(proj.declick !== false);
  }
  /* [12-18 こあ「起動時にブツ音が出ることがある（Abyssal を読んでる時とか）」] chips just made are not at 0 at rest: the
     2A03's DMC level, the MD's YM2612 (its DAC's crossover step, +3 / 256 a channel), others' DC. From the output's 0
     that is a step and the high-pass makes it a thump. So a machine just made is not heard for its first 20 ms (its
     first writes, the Blip's delay) and the output stage takes the level it comes to as its rest. Not while something
     sounds: a song started or a key played in that time ends it at once (the chips themselves are not touched). */
  settle() { this.setl = Math.round(this.sr * 0.02); if (this.w) this.w.settle(this.setl); }
  // the block's share of it (sk: samples from the block's start the output stage only follows)
  settling(n) {
    const S = this.seq;
    if (this.setl > 0 && (S.playing || (S.live && Object.keys(S.live).some(id => S.live[id] === true)))) { this.setl = 0; if (this.w) this.w.settle(0); }
    this.sk = Math.min(n, this.setl); this.setl -= this.sk;
  }
  /* the engine told what the scripts' chips were told: the chips switched on (render.c C_… bits; the Amiga's
     separation), and the sample data the machine made of the library (each machine's own form, sent again only when
     it is new: the same objects the scripts' machine plays) */
  wChips() {
    const C = this.chips, f = (C.VRC6 ? 1 : 0) | (C.VRC7 ? 2 : 0) | (C.FDS ? 4 : 0) | (C.MMC5 ? 8 : 0) | (C.N163 ? 16 : 0) | (C['5B'] ? 32 : 0) |
      (C.SCC ? 64 : 0) | (C.OPLL ? 128 : 0) | (C.SN76489 ? 256 : 0) | (C.SID === '8580' ? 512 : 0);
    this.w.chips(f, CS.paulaSep ? CS.paulaSep(C) : 100);
  }
  wSamples() {
    const M = this.mach, W = this.w; if (!M) return;
    const P = this.wPcm || (this.wPcm = {}), was = k => P[k], now = (k, x) => { const n = P[k] !== x; P[k] = x; return n; };
    if (CS.MD && M instanceof CS.MD) { if (now('l', M.pcm)) { W.pcmClear(); for (const e of M.pcm) W.pcm(1, e.b, e.sr, e.loop); } }
    else if (CS.OPNM && M instanceof CS.OPNM) {
      if (M.ada && now('a', M.ada.rom)) W.pcm(10, M.ada.rom);
      if (M.ada && M.ada.tab && now('t', M.ada.tab)) W.pcm(12, Int32Array.from([].concat(...M.ada.tab)));
      if (M.adb && now('b', M.adb.rom)) W.pcm(11, M.adb.rom);
    }
    else if (CS.X68M && M instanceof CS.X68M) { if (now('l', M.pcm.wav)) { W.pcmClear(); for (const e of M.pcm.wav) W.pcm(20, e.d, e.rate); } }
    else if (CS.SFCM && M instanceof CS.SFCM) { if (now('l', M.dsp.smp)) { W.pcmClear(); for (const e of M.dsp.smp) W.pcm(30, e ? e.d : null, e ? e.loopB : 0); } }
    else if (CS.PSXM && M instanceof CS.PSXM) { if (now('l', M.spu.smp)) { W.pcmClear(); for (const e of M.spu.smp) W.pcm(50, e ? e.d : null, e ? e.blocks : 0); } }
    else if (CS.AmigaM && M instanceof CS.AmigaM) { if (now('l', M.p.smp)) { W.pcmClear(); for (const e of M.p.smp) W.pcm(40, e ? e.d : null, e ? e.ls : 0, e ? e.le : 0); } }
    void was;
  }
  /* the declick (proj.declick, on unless false): every chip takes each channel's mean level off its output (its level
     averaged over a cycle while it sounds; silent, its level now), so a note starting, stopping or changing volume
     makes no DC step, the click the speaker hears. The waves themselves are not changed. */
  setDeclick(on) {
    const M = this.mach, L = [this.apu, this.vrc6, this.mmc5, this.n163, this.s5b, this.fds, M, M && M.psg, M && M.scc, M && M.fm];
    for (const c of L) if (c) c.dc = on;
    if (this.w) this.w.dc(on);
  }
  setMute(mask) {   // mask: set of channel ids kept silent
    if (this.subs) { this.muteSet = mask; this.subs.forEach((r, k) => { const m = new Set(); for (const id of mask) { const w = this.where(id); if (w && w.k === k) m.add(w.nid); } r.setMute(m); }); return; }
    const b = ids => ids.reduce((m, id, i) => m | (mask.has(id) ? 1 << i : 0), 0);
    this.muteSet = mask; if (this.mach) this.mach.mute = b(this.machIds);
    this.apu.mute = b(['P1', 'P2', 'TRI', 'NOI', 'DPCM']); this.vrc6.mute = b(['V1', 'V2', 'SAW']);
    if (this.vrc7) this.vrc7.mute = b(['F1', 'F2', 'F3', 'F4', 'F5', 'F6']);
    if (this.fds) this.fds.mute = b(['FDS']);
    if (this.mmc5) this.mmc5.mute = b(['M1', 'M2']);
    if (this.n163) this.n163.mute = b(['N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N8']);
    if (this.s5b) this.s5b.mute = b(['S1', 'S2', 'S3']);
    const W = this.w;
    if (W) { W.mute(0, this.apu.mute); W.mute(1, this.vrc6.mute); if (this.vrc7) W.mute(2, this.vrc7.mute); if (this.fds) W.mute(3, this.fds.mute); if (this.mmc5) W.mute(4, this.mmc5.mute); if (this.n163) W.mute(5, this.n163.mute); if (this.s5b) W.mute(6, this.s5b.mute); if (this.mach) W.mute(7, b(this.machIds)); }
  }
  // a write as the CPU makes it (the 6502 address), or one of the sequencer's pseudo addresses for chips written
  // through an address / data pair: 0x10000|r VRC7 register, 0x20000|a N163 RAM, 0x30000|r 5B register
  write(a, v, t) {
    if (this.mach) { this.mach.write(a, v, t * this.mF); return; }
    const C = this.chips;
    if (a >= 0x10000) {
      const k = a >> 16, r = a & 0xFFFF;
      if (k === 1 && C.VRC7 && this.vrc7) this.vrc7.writeReg(r, v, t);
      else if (k === 2 && C.N163 && this.n163) this.n163.writeRam(r, v, t);
      else if (k === 3 && C['5B'] && this.s5b) this.s5b.setReg(r, v, t);
      return;
    }
    if (a >= 0x4000 && a <= 0x4017) this.apu.write(a, v, t);
    else if (a >= 0x4040 && a <= 0x408A) { if (C.FDS && this.fds) this.fds.write(a, v, t); }
    else if (a >= 0x5000 && a <= 0x5015) { if (C.MMC5 && this.mmc5) this.mmc5.write(a, v, t); }
    else if (a === 0x9010 || a === 0x9030) { if (C.VRC7 && this.vrc7) this.vrc7.write(a, v, t); }
    else if (a >= 0x9000 && a <= 0xB003 && C.VRC6 && (a & 0xFFF) <= 3) this.vrc6.write(a, v, t);
    else if (a === 0xF800 || a === 0x4800) { if (C.N163 && this.n163) this.n163.write(a, v, t); }
    else if (a === 0xC000 || a === 0xE000) { if (C['5B'] && this.s5b) this.s5b.write(a, v, t); }
  }
  // the chips that run: the 2A03 always, an expansion only while it is on (an idle chip costs nothing)
  ends(len) {
    if (this.mach) { this.mach.end(len * this.mF); return; }
    const C = this.chips; this.apu.end(len); this.vrc6.end(len);
    if (C.VRC7 && this.vrc7) this.vrc7.end(len); else if (this.vrc7) this.vrc7.next = 0;
    if (C.FDS && this.fds) this.fds.end(len); else if (this.fds) this.fds.next = 0;
    if (C.MMC5 && this.mmc5) this.mmc5.end(len);
    if (C.N163 && this.n163) this.n163.end(len); else if (this.n163) this.n163.next = 0;
    if (C['5B'] && this.s5b) this.s5b.end(len); else if (this.s5b) this.s5b.next = 0;
  }
  /* n samples into out[off ..]; with outR the right side goes there (a mono machine copies), else stereo hardware
     is folded to mono */
  /* the bus faders: each chip's gain from the song (compile's bus, CS.busOf) and the buses kept silent (busMute: the
     mixer's bus M / S, a set of keys). A stack hands each unit its chips' (a second copy's keys end in _2). */
  busGains() {
    const C = this.seq.song, B = (C && C.bus) || null, M = this.busMute || null, A = (C && C.busA) || null, vk = this.busLine(A);
    if (B === this.busB && M === this.busM && vk === this.busV) return null; this.busB = B; this.busM = M; this.busV = vk;
    return this.busNow();
  }
  // the bus tracks' lines (CS.busAutoOf): the fader's value at the song's tick, again each block while they move
  busLine(A) {
    let vk = ''; this.busL = null;
    if (A) { const t = this.seq.tick; for (const k in A) if (k !== CS.BUS_M) { const v = Math.max(0, Math.min(CS.BUS_MAX, CS.autoAt(A[k], t))) / 100; (this.busL || (this.busL = {}))[k] = v; vk += k + v + ','; } }
    return vk;
  }
  // every bus's gain now: the fader, its line, its M / S
  busNow() {
    const C = this.seq.song, B = (C && C.bus) || null, M = this.busMute || null, V = this.busL;
    const G = {}; for (const k in B || {}) G[k] = B[k]; for (const k in V || {}) G[k] = V[k]; for (const k of M || []) G[k] = 0; return G;
  }
  /* each slot's chip (its gain g is the bus fader), its bus key, its number in the engine (render.c core_gain) */
  slotChips() {
    const M = this.mach;
    if (!M) return [this.apu, this.vrc6, this.vrc7, this.fds, this.mmc5, this.n163, this.s5b].map((c, i) => ({ c, k: FC_K[i], w: i }));
    return (MACH_G[this.hw] || []).map((g, i) => ({ c: g === '.' ? M : g ? M[g] : null, k: MACH_K[this.hw][i], w: 7 + i }));
  }
  setBus(G, sfx) {
    const W = this.w, D = this.dacs;
    this.slotChips().forEach((o, i) => {
      if (!o.c || !o.k) return; const v = G[o.k + sfx] != null ? G[o.k + sfx] : 1, d = D[i];
      // a slot through its DAC: the chip at its own level, the fader after the model
      if (d) { o.c.g = 1; d.gT = v; } else o.c.g = v;
      if (W) { W.gain(o.w, o.c.g); if (d) W.dacGain(i, v); }
    });
  }
  /* the DAC models (dac.js) of this renderer's buses: compile's dac (CS.dacOf: the buses switched on, by key; sfx a
     stack's copy's '_2'). A model switched on starts from the chip as it was (its ratio from 0), switched off it fades
     back in a block and the slot goes back to the chip's gain (dacDone). The N163's multiplexing is the chip's own. */
  setDac(D, sfx) {
    const key = D ? JSON.stringify(D) + sfx : sfx; if (key === this.dacK) return; this.dacK = key;
    const hw = this.mach ? this.hw : 'fc', W = this.w;
    this.slotChips().forEach((o, i) => {
      if (!o.k) return; const s = D && D[o.k + sfx], d = this.dacs[i];
      if (s) {
        const C = CS.dacCoefs(s, o.k, this.sr, i, hw), fresh = !d;
        const x = d || (this.dacs[i] = new CS.DacFx(i * 7919 + 17)); x.set(C); x.on = true; x.fast = !!this.dacF;
        if (fresh) { x.gT = x.gC = o.c ? o.c.g : 1; this.busB = undefined; }
        if (W) W.dac(i, C, true, fresh, x.gC);
      } else if (d) { d.on = false; if (W) W.dac(i, null, false, false); }
      if (o.k === 'N163' && this.n163) { const m = !!(s && s.mux); this.n163.mux = m; if (W) W.n163mux(m); }
    });
  }
  // after a block: the models faded out go (their slots' gains back to the chips: the bus faders are set again)
  dacDone() { const D = this.dacs, W = this.w; for (let i = 0; i < D.length; i++) if (D[i] && (W ? !D[i].on && W.dacIsDone(i) : D[i].done)) { D[i] = null; if (this.w) this.w.dacOff(i); this.busB = undefined; } }
  /* the master's inserts (EQ, compressor, limiter: CS.MasterChain) on this renderer's own output (the exports; the page's
     worklet runs its own chain on the song and the hand-played notes together). opt.inline: the linear-phase EQ's
     kernel made here. After a start, prime() lets the chain's delay go by, so the output lines up with the song. */
  setFx(proj, opt) {
    const m = CS.mfxHas && CS.mfxHas(proj) ? CS.mfxOf(proj) : null;
    if (!m) { this.fx = null; this.dry = false; return; }
    if (this.fx && this.fx.same(m)) this.fx.set(m); else this.fx = new CS.MasterChain(this.sr, m, opt || { inline: true });
    this.fxM = m; this.fxS = { key: '' };   // (the settings the lines move from, CS.mfxAutoRun)
    this.dry = true;
  }
  prime() {
    if (!this.fx) return; const B = this.block, a = new Float32Array(B), b = new Float32Array(B);
    for (let left = this.fx.lat; left > 0; left -= B) this.render(a, Math.min(B, left), 0, b);
  }
  render(out, n, off, outR) {
    if (this.fx && !this.raw) {   // the inserts: the dry output both sides, through the chain, then the master
      off = off || 0; if (!this.fxL || this.fxL.length < n) { this.fxL = new Float32Array(n); this.fxR = new Float32Array(n); }
      const L = this.fxL, R = this.fxR, pk = this.peak, keep = [pk[0], pk[1]], C = this.seq.song;
      CS.mfxAutoRun(this.fx, this.fxM, C && C.mfxA, this.seq.tick, this.fxS);   // the MASTER row's lines on the inserts' knobs
      this.render1(L, n, 0, R); pk[0] = keep[0]; pk[1] = keep[1];
      CS.fxOut(this.fx, L, R, n, this.master, pk);
      if (outR) { out.set(L.subarray(0, n), off); outR.set(R.subarray(0, n), off); }
      else for (let i = 0; i < n; i++) out[off + i] = (L[i] + R[i]) * 0.5;
      return;
    }
    this.render1(out, n, off, outR);
  }
  // a block's start: the bus faders and the master's line at the song's tick (a stack's unit: its parent does it)
  pre() {
    if (this.raw) return;
    const C = this.seq.song, MA = C && C.busA && C.busA[CS.BUS_M], D = (C && C.dac) || null, sfx = k => { const c = this.units[k].copy || 1; return c > 1 ? '_' + c : ''; };
    this.master = MA ? Math.max(0, Math.min(CS.MASTER_MAX, CS.autoAt(MA, this.seq.tick))) / 100 : this.master0;
    // the DAC models first: one switched on or gone wants the bus gains set again (a stack's units say so by busB)
    if (this.subs) this.subs.forEach((r, k) => r.setDac(D, sfx(k))); else this.setDac(D, '');
    let BG = this.busGains();
    if (!BG && this.subs && this.subs.some(r => r.busB === undefined)) { this.busLine(C && C.busA); BG = this.busNow(); }
    if (BG) { if (this.subs) this.subs.forEach((r, k) => { r.busB = null; r.setBus(BG, sfx(k)); }); else this.setBus(BG, ''); }
  }
  render1(out, n, off, outR) {
    off = off || 0;
    this.pre();
    if (this.subs) {   // a stack: every unit (both sides), summed, then the master and the knee
      const L = this.tmp, R = this.tmpR, a = this.tmpA, b = this.tmpB; L.fill(0, 0, n); R.fill(0, 0, n);
      for (const r of this.subs) { r.render(a, n, 0, b); for (let i = 0; i < n; i++) { L[i] += a[i]; R[i] += b[i]; } }
      if (!this.subs.length && this.onFrame) this.onFrame();
      this.stackOut(L, R, out, off, n, outR);
      return;
    }
    if (this.seqOnly) { this.seqRun(n); out.fill(0, off, off + n); if (outR) outR.fill(0, off, off + n); return; }
    const len = n / this.blip.f, W = this.w; this.settling(n);
    // the DAC models' noise lets go fast while the song is stopped (dac.js fast)
    const fast = !this.seq.playing; if (fast !== this.dacF) { this.dacF = fast; for (const d of this.dacs) if (d) d.fast = fast; if (W && W.dacFast) W.dacFast(fast); }
    while (this.nextFrame < len) {
      const t = this.nextFrame, w = this.seq.frame([]);
      if (W) for (let i = 0; i < w.length; i += 2) W.write(w[i], w[i + 1], t);
      else for (let i = 0; i < w.length; i += 2) this.write(w[i], w[i + 1], t);
      if (this.log) this.log.push(w);
      this.nextFrame += CS.FRAME; this.frames++;
      if (this.onFrame) this.onFrame();
    }
    if (W) {   // the engine: the chips to the block's end, its buffers, the machine's filters and the output stage
      const St = this.wSt; if (St[0] !== this.h1 || St[1] !== this.h2 || St[2] !== this.lpA) { W.stage(this.h1, this.h2, this.lpA, false); this.wSt = [this.h1, this.h2, this.lpA]; }
      W.master(this.master, this.raw || this.dry);
      const pk = W.render(len, n, out, off, outR || null); this.nextFrame -= len;
      if (pk[0] > this.peak[0]) this.peak[0] = pk[0]; if (pk[1] > this.peak[1]) this.peak[1] = pk[1];
      this.dacDone();
      return;
    }
    this.ends(len); this.nextFrame -= len;
    const T = this.tmp; T.fill(0, 0, n);
    if (this.mach) {
      const mono = this.sbMono, R = this.tmpR; if (!mono) R.fill(0, 0, n);
      this.slots(T, mono ? null : R, n);
      if (mono) { if (this.mach.filter) this.mach.filter(T, n, 0, this.sr); this.post(T, out, off, n, this.fl[0]); if (outR) outR.set(out.subarray(off, off + n), off); this.dacDone(); return; }
      if (this.mach.filter) { this.mach.filter(T, n, 0, this.sr); this.mach.filter(R, n, 1, this.sr); }   // (the Amiga's LED filter)
      if (outR) { this.post(T, out, off, n, this.fl[0]); this.post(R, outR, off, n, this.fl[1]); }
      else { for (let i = 0; i < n; i++) T[i] = (T[i] + R[i]) * 0.5; this.post(T, out, off, n, this.fl[0]); }
      this.dacDone(); return;
    }
    // the Famicom: the 2A03 and each expansion's own buffer (in the slots' order), the FDS after its RC low-pass
    if (this.slA.length < n) { this.slA = new Float32Array(n); this.slB = new Float32Array(n); }
    const D = this.dacs, A = this.slA;
    for (let i = 0; i < 7; i++) {
      if (i === 3) continue; const d = D[i], b = this.fcB[i];
      if (!d) { b.read(T, n, 1); continue; }
      A.fill(0, 0, n); b.read(A, n, 1); d.run(A, null, n); for (let j = 0; j < n; j++) T[j] += A[j];
    }
    if (this.chips.FDS && this.fds) {   // the FDS's RC low-pass, then into the mix
      const F = this.tmpF; F.fill(0, 0, n); this.blipF.read(F, n, 1); const a = this.fdsA; let y = this.fdsLp;
      if (!D[3]) { for (let i = 0; i < n; i++) { y += a * (F[i] - y); T[i] += y; } }
      else { for (let i = 0; i < n; i++) { y += a * (F[i] - y); F[i] = y; } D[3].run(F, null, n); for (let i = 0; i < n; i++) T[i] += F[i]; }
      this.fdsLp = y;
    }
    this.post(T, out, off, n, this.fl[0]);
    if (outR) outR.set(out.subarray(off, off + n), off);
    this.dacDone();
  }
  /* a machine's slots into T (and R): each chip's own buffers, through its DAC model when it has one (the bubble's
     second AY through its switchable low pass, slotFilter, first) */
  slots(T, R, n) {
    if (this.slA.length < n) { this.slA = new Float32Array(n); this.slB = new Float32Array(n); }
    const S = this.sbs, D = this.dacs, M = this.mach, A = this.slA, B = this.slB;
    for (let i = 0; i < S.length; i++) {
      const s = S[i]; if (!s) continue; const d = D[i], f = M.slotF && M.slotF[i];
      if (!d && !f) { s[0].read(T, n, 1); if (R) s[1].read(R, n, 1); continue; }
      A.fill(0, 0, n); s[0].read(A, n, 1); if (R) { B.fill(0, 0, n); s[1].read(B, n, 1); }
      if (f) M.slotFilter(i, A, n, this.sr);
      if (d) d.run(A, R ? B : null, n);
      for (let j = 0; j < n; j++) T[j] += A[j]; if (R) for (let j = 0; j < n; j++) R[j] += B[j];
    }
  }
  /* the levels of the channels whose chip rings on by itself (LV), 0 - 1, by channel id: the mixer's meters follow
     them after the note */
  levels() {
    const o = {};
    if (this.subs) { this.subs.forEach((r, k) => { if (r.seqOnly) return; const L = r.levels(); for (const id in L) if (this.seq.mine(k, id)) o[this.idOf(k, id)] = L[id]; }); return o; }
    if (this.seqOnly) return o;
    const W = this.w, M = this.mach;
    if (M) { const f = LV[this.hw]; if (!f) return o; this.machIds.forEach((id, i) => { const q = f(i); if (!q) return; const x = W ? W.lv(q[0], q[1]) : this.lvJS(q[0], q[1]); if (x >= 0) o[id] = x; }); }
    else if (this.chips.VRC7 && this.vrc7) ['F1', 'F2', 'F3', 'F4', 'F5', 'F6'].forEach((id, i) => { o[id] = W ? W.lv(0, i) : OPLL_LV(this.vrc7, i); });
    return o;
  }
  lvJS(kind, ch) {
    const M = this.mach;
    if (kind === 1) return OPLL_LV(M.opll, ch);
    if (kind === 2) return FM4_LV(M.fm, ch);
    if (kind === 3) { const v = M.sid && M.sid.v[ch]; return v ? (v.ctrl >> 4 ? v.env / 255 : 0) : -1; }
    if (kind === 4) { const v = M.dsp && M.dsp.v[ch]; return v ? v.env / 2047 : -1; }
    if (kind === 5) { const v = M.spu && M.spu.v[ch]; return v ? v.env / 32767 : -1; }
    return -1;
  }
  // a stack's end: the master, the soft knee, the peak (each side)
  knee1(x, sd) { let o = x * this.master; const ab = o < 0 ? -o : o; if (ab > this.peak[sd]) this.peak[sd] = ab; if (o > 0.8 || o < -0.8) { const m = ab - 0.8; o = Math.sign(o) * (0.8 + 0.2 * Math.tanh(m / 0.2)); } return o; }
  knee(T, out, off, n, sd) { for (let i = 0; i < n; i++) out[off + i] = this.knee1(T[i], sd); }
  // a stack's units summed (L, R), out: dry (the master's inserts take it), else the master and the knee
  stackOut(L, R, out, off, n, outR) {
    if (this.dry) { out.set(L.subarray(0, n), off); if (outR) outR.set(R.subarray(0, n), off); else for (let i = 0; i < n; i++) out[off + i] = (out[off + i] + R[i]) * 0.5; return; }
    this.knee(L, out, off, n, 0); if (outR) this.knee(R, outR, off, n, 1); else for (let i = 0; i < n; i++) out[off + i] = (out[off + i] + this.knee1(R[i], 1)) * 0.5;
  }
  /* the parallel playback (par.js): a helper thread renders the units it is given (part: a set of their indices) and
     only steps the others' sequencers (seqOnly), so every helper knows where every unit's song is. outs[k] = [L, R]:
     unit k's raw output, as render1 sums them (the page's thread sums them in order and ends it with stackOut) */
  setPart(part) {
    if (!this.subs) { const was = this.seqOnly; this.part = part; this.seqOnly = !!part && !part.has(-1); if (was && !this.seqOnly) this.seq.full = true; return; }
    this.part = part; this.seqOnly = false;
    this.subs.forEach((r, k) => { const own = !part || part.has(k); if (own && r.seqOnly) r.seq.full = true; r.seqOnly = !own; });   // (a unit taken over: its chips told every register again)
  }
  renderUnits(outs, n) {
    this.pre();
    this.subs.forEach((r, k) => { const o = outs[k]; if (o) r.render(o[0], n, 0, o[1]); else if (!r.idle) r.seqRun(n); });   // (idle: not even its sequencer — CS.wav.part)
    if (!this.subs.length && this.onFrame) this.onFrame();
  }
  // only the sequencer, for n samples (its frames' writes go nowhere)
  seqRun(n) {
    const len = n / this.blip.f;
    while (this.nextFrame < len) { this.seq.frame([]); this.nextFrame += CS.FRAME; this.frames++; if (this.onFrame) this.onFrame(); }
    this.nextFrame -= len;
  }
  // the output stage: the high-pass(es), the low-pass, the gain and a soft knee, so many chips at once bend instead of clipping
  post(T, out, off, n, F) {
    const h1 = this.h1, h2 = this.h2, a = this.lpA, raw = this.raw || this.dry, g = this.gain * this.hwG * (raw ? 1 : this.master);
    let x1 = F[0], y1 = F[1], x2 = F[2], y2 = F[3], lp = F[4], pk = 0, i = 0;
    for (const k = this.sk | 0; i < k; i++) { x1 = T[i]; out[off + i] = 0; }   // (settling: the input followed, nothing out)
    if (i) y1 = x2 = y2 = lp = 0;
    for (; i < n; i++) {
      const x = T[i]; let y = h1 * (y1 + x - x1); x1 = x; y1 = y;
      if (h2) { const z = h2 * (y2 + y - x2); x2 = y; y2 = z; y = z; }
      lp += a * (y - lp); let o = lp * g; const ab = o < 0 ? -o : o; if (ab > pk) pk = ab;
      if (!raw && (o > 0.8 || o < -0.8)) { const m = Math.abs(o) - 0.8; o = Math.sign(o) * (0.8 + 0.2 * Math.tanh(m / 0.2)); }
      out[off + i] = o;
    }
    F[0] = x1; F[1] = y1; F[2] = x2; F[3] = y2; F[4] = lp;
    const sd = F === this.fl[1] ? 1 : 0; if (pk > this.peak[sd]) this.peak[sd] = pk; if (!sd && !this.stereo && pk > this.peak[1]) this.peak[1] = pk;
  }
  // a whole song offline (WAV export, tests): seconds, or the song once through plus its loop `loops` times
  renderSong(song, secs) {
    this.seq.load(song); this.seq.start(0); this.prime();
    const N = Math.round(secs * this.sr), out = new Float32Array(N);
    for (let i = 0; i < N; i += this.block) this.render(out, Math.min(this.block, N - i), i);
    return out;
  }
  // the same, both sides: [left, right]
  renderSong2(song, secs) {
    this.seq.load(song); this.seq.start(0); this.prime();
    const N = Math.round(secs * this.sr), L = new Float32Array(N), R = new Float32Array(N);
    for (let i = 0; i < N; i += this.block) this.render(L, Math.min(this.block, N - i), i, R);
    return [L, R];
  }
}
CS.Renderer = Renderer;
})(typeof globalThis !== 'undefined' ? globalThis : this);
