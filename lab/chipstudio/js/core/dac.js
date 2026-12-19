/* BIT8YTE — the buses' DAC (12-18 こあ「それぞれのバスにそれぞれの音源DACを模したプラグイン」): a fixed insert on each
   chip's bus, off by default, that puts the chip's output through a model of the hardware it came out of: its
   converter, the analog circuit after it and the noise that came with it. The chips themselves (apu.js, fm4.js …) are
   the digital part, exact; this is what a recording of the real machine adds. The output stage (render.js STAGES, the
   "output" menu) stays the machine's line out after the mix; a model here is the chip's own path up to that mix.

   The way through (per side, at the output rate):
     1 CONVERT  the chip's level against its full scale (DAC_FS), a 3 Hz DC block, then
                · HOLD: the converter's own sample rate (a zero-order hold, box-integrated where a step falls inside
                  an output sample, so it is the hold's own images that fold, not a jitter), and
                · BITS / TYPE: its resolution — LINEAR (an n-bit ladder), FLOAT (Yamaha's YM3012 / YM3014 / YM3016:
                  a 10-bit mantissa and a 3-bit exponent over 16 bits, so the step grows with the level), LADDER (a
                  crossover gap of half a step at zero, as the YM2612's) or R-2R (a resistor ladder whose 2R / R is not
                  2 and that is not terminated, as the 6581 SID's: its bit weights solved from the network, so codes
                  bend and skip as the real one's do; MISMATCH sets 2R / R from 2.0 to 2.4).
                · MUX (the N163 only): the chip's own time multiplexing instead of its averaged channels — at eight
                  channels the 14.9 kHz switching is heard (nesdev "Namco 163 audio"). It is the chip's (n163.js mux).
     2 CIRCUIT  a coupling capacitor (LOW CUT, one pole), the amplifier (DRIVE: a tanh stage with a bias, ASYM, for
                the even harmonics of a single transistor), its low pass (HIGH CUT, two poles with RESONANCE) and, for
                the stereo machines, CROSSTALK between the sides.
     3 NOISE    HISS (white, before the low pass, so it is coloured as the hardware's is) and HUM / BUZZ (the mains or
                the video's 50 / 60 Hz and its harmonics, BUZZ from a sine toward a buzz), both following the chip: in
                when it sounds, gone 1.5 s after it falls silent (the exports' tails end, the stop is silent).
     4 OUTPUT   MIX (the ratio: 0 % the chip as it was, 100 % the model), OUT (the model's level, the wet side only),
                then the bus fader (applied here, after the converter, as a desk's fader comes after the machine).
   Switched on, the chip's bus fader moves from the chip (its gain) to after the model; switched off the model fades
   out in one block. song.dac[busKey] = { on, m (the model), and the parameters below }; only what differs from the
   model's own values needs to be stored, but the whole is kept (CS.dacNorm). The sound: render.js Renderer (dac*),
   the engine native/src/dac.c (the same samples: the coefficients are made here and handed over). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const num = (v, d, a, b) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };

/* the parameters: [key, default, min, max] (QT: the converter's types; hf: the hum's 50 / 60 Hz) */
CS.DAC_QT = ['lin', 'flt', 'lad', 'r2r'];
const PAR = [['bits', 0, 0, 16], ['mm', 0, 0, 100], ['rate', 0, 0, 96000], ['hp', 0, 0, 500], ['lp', 20000, 1000, 20000], ['res', 0, 0, 100],
  ['drive', 0, 0, 100], ['asym', 0, -100, 100], ['xt', 0, 0, 30], ['hiss', -120, -120, -30], ['hum', -120, -120, -30], ['buzz', 0, 0, 100],
  ['mix', 100, 0, 100], ['out', 0, -12, 12]];
CS.DAC_PAR = PAR;
const P0 = { qt: 'lin', mux: false, hf: 60 }; for (const p of PAR) P0[p[0]] = p[1];

/* the models, by chip (CS.busKey's chip): each { id, n (its name: the machine's short name, as the hardware cards
   give them), hw (the machines it is the first choice on), p (what differs from P0) }. The first of a chip's models
   that lists the project's machine is the default. Values from the boards' published circuits and recordings where
   there are any (nesdev for the Famicom carts, the data sheets for Yamaha's DACs), else by ear against recordings. */
const M = (id, n, p, hw) => ({ id, n, p, hw: hw || null });
CS.DAC_MODELS = {
  '2A03': [
    M('fc-rf', 'FC · RF', { lp: 9000, res: 8, drive: 14, asym: 25, hiss: -64, hum: -62, buzz: 70 }),
    M('fc-av', 'FC · AV', { lp: 16000, res: 4, drive: 8, asym: 15, hiss: -74, hum: -80, buzz: 40 }),
    M('nes', 'NES', { hp: 90, lp: 14000, res: 6, drive: 10, asym: 10, hiss: -70, hum: -70, buzz: 60 }),
    M('pal', 'PAL', { lp: 12000, res: 6, drive: 12, asym: 20, hiss: -68, hum: -66, buzz: 60, hf: 50 })],
  VRC6: [M('vrc6', 'VRC6', { lp: 12000, res: 6, drive: 18, asym: 25, hiss: -72, hum: -84, buzz: 40 })],
  VRC7: [M('vrc7', 'VRC7', { bits: 9, lp: 11000, res: 6, drive: 10, asym: 15, hiss: -66, hum: -82, buzz: 40 })],
  FDS: [M('fds', 'FDS', { lp: 12000, res: 4, drive: 15, asym: 20, hiss: -68, hum: -66, buzz: 80 })],
  MMC5: [M('mmc5', 'MMC5', { lp: 14000, res: 4, drive: 8, asym: 10, hiss: -74, hum: -84, buzz: 40 })],
  N163: [M('n163', 'N163 · RF', { mux: true, lp: 11000, res: 6, drive: 10, asym: 15, hiss: -66, hum: -78, buzz: 50 }),
    M('n163-av', 'N163 · AV', { mux: true, lp: 20000, drive: 6, asym: 10, hiss: -72, hum: -84, buzz: 40 })],
  '5B': [M('5b', '5B', { lp: 12000, res: 6, drive: 45, asym: 30, hiss: -70, hum: -84, buzz: 40 })],
  DMG: [
    M('dmg', 'GB · DMG', { lp: 9500, res: 18, drive: 20, asym: 25, xt: 8, hiss: -58, hum: -66, buzz: 90 }),
    M('gbp', 'GB · POCKET', { lp: 11000, res: 12, drive: 16, asym: 20, xt: 6, hiss: -62, hum: -72, buzz: 80 }),
    M('cgb', 'GB · COLOR', { lp: 13000, res: 8, drive: 12, asym: 15, xt: 4, hiss: -66, hum: -76, buzz: 70 }),
    M('gba', 'GB · ADVANCE', { bits: 9, rate: 32768, lp: 15000, res: 4, drive: 8, asym: 10, xt: 3, hiss: -68, hum: -84, buzz: 50 })],
  HuC6280: [
    M('pce', 'PCE · RF', { lp: 10000, res: 8, drive: 12, asym: 20, xt: 4, hiss: -64, hum: -66, buzz: 70 }),
    M('pce-av', 'PCE · AV', { lp: 16000, res: 4, drive: 8, asym: 12, xt: 2, hiss: -70, hum: -80, buzz: 50 })],
  PSG: [M('msx', 'MSX', { lp: 12000, res: 6, drive: 15, asym: 20, hiss: -64, hum: -68, buzz: 60 }),
    M('msx-pal', 'MSX · PAL', { lp: 12000, res: 6, drive: 15, asym: 20, hiss: -64, hum: -68, buzz: 60, hf: 50 })],
  SCC: [M('scc', 'SCC', { lp: 14000, res: 4, drive: 15, asym: 20, hiss: -68, hum: -84, buzz: 40 })],
  OPLL: [M('fmpac', 'OPLL · MSX', { bits: 9, lp: 12000, res: 6, drive: 12, asym: 15, hiss: -60, hum: -72, buzz: 50 }, ['msx']),
    M('smsfm', 'OPLL · SMS', { bits: 9, lp: 11000, res: 6, drive: 12, asym: 15, hiss: -62, hum: -68, buzz: 60 }, ['sms'])],
  YM2612: [
    M('md1', 'MD · 1', { lp: 12000, res: 6, drive: 20, asym: 15, xt: 3, hiss: -62, hum: -70, buzz: 60 }),
    M('md2', 'MD · 2', { lp: 14000, res: 4, drive: 10, asym: 10, xt: 2, hiss: -68, hum: -78, buzz: 50 }),
    M('md-pal', 'MD · PAL', { lp: 12000, res: 6, drive: 20, asym: 15, xt: 3, hiss: -62, hum: -70, buzz: 60, hf: 50 })],
  SN76489: [
    M('md-psg', 'MD · PSG', { lp: 12000, res: 6, drive: 10, asym: 10, xt: 3, hiss: -64, hum: -72, buzz: 60 }, ['md']),
    M('sms', 'SMS', { lp: 11000, res: 8, drive: 14, asym: 20, hiss: -64, hum: -64, buzz: 70 }, ['sms']),
    M('gg', 'GG', { lp: 13000, res: 10, drive: 20, asym: 25, xt: 10, hiss: -58, hum: -74, buzz: 80 })],
  YM2203: [M('pc88', 'PC-88 · YM3014', { qt: 'flt', bits: 10, lp: 12000, res: 6, drive: 10, asym: 10, hiss: -66, hum: -70, buzz: 50 })],
  YM2608: [M('pc98', 'PC-98 · YM3016', { qt: 'flt', bits: 10, lp: 16000, res: 4, drive: 8, asym: 10, xt: 2, hiss: -70, hum: -78, buzz: 40 })],
  YM2610: [
    M('aes', 'AES · YM3016', { qt: 'flt', bits: 10, lp: 14000, res: 4, drive: 14, asym: 15, xt: 3, hiss: -66, hum: -70, buzz: 50 }),
    M('mvs', 'MVS · CAB', { qt: 'flt', bits: 10, lp: 12000, res: 8, drive: 30, asym: 20, xt: 6, hiss: -60, hum: -60, buzz: 80 })],
  YM2151: [
    M('x68k', 'X68K · YM3012', { qt: 'flt', bits: 10, lp: 15000, res: 4, drive: 8, asym: 10, xt: 2, hiss: -68, hum: -76, buzz: 40 }),
    M('opm-cab', 'ARCADE · YM3012', { qt: 'flt', bits: 10, lp: 12000, res: 8, drive: 30, asym: 20, xt: 5, hiss: -60, hum: -62, buzz: 80 })],
  PCM8: [M('msm', 'X68K · MSM6258', { bits: 10, lp: 6500, res: 10, drive: 10, asym: 10, hiss: -60, hum: -76, buzz: 40 })],
  SID: [
    M('6581', 'C64 · 6581', { qt: 'r2r', bits: 12, mm: 50, lp: 14000, res: 4, drive: 20, asym: 30, hiss: -58, hum: -66, buzz: 60 }),
    M('8580', 'C64C · 8580', { qt: 'r2r', bits: 12, mm: 0, lp: 16000, res: 2, drive: 8, asym: 10, hiss: -70, hum: -76, buzz: 50 }),
    M('6581-pal', 'C64 · PAL', { qt: 'r2r', bits: 12, mm: 50, lp: 14000, res: 4, drive: 20, asym: 30, hiss: -58, hum: -66, buzz: 60, hf: 50 })],
  'S-DSP': [
    M('sfc', 'SFC', { bits: 16, rate: 32000, lp: 16000, res: 2, drive: 6, asym: 8, xt: 1, hiss: -78, hum: -82, buzz: 40 }),
    M('sfc-jr', 'SFC · JR', { bits: 16, rate: 32000, lp: 15000, res: 4, drive: 10, asym: 12, xt: 3, hiss: -70, hum: -72, buzz: 60 })],
  SPU: [
    M('ps1', 'PS1', { bits: 16, rate: 44100, lp: 20000, drive: 4, asym: 5, xt: 1, hiss: -80, hum: -84, buzz: 40 }),
    M('ps1-late', 'PS1 · LATE', { bits: 16, rate: 44100, lp: 18000, res: 2, drive: 8, asym: 10, xt: 2, hiss: -74, hum: -80, buzz: 50 })],
  Paula: [
    M('a500', 'A500', { drive: 10, asym: 12, xt: 2, hiss: -70, hum: -76, buzz: 50, hf: 50 }),
    M('a1200', 'A1200', { drive: 6, asym: 8, xt: 1, hiss: -74, hum: -82, buzz: 40, hf: 50 })],
  AY8910: [M('bubble', 'ARCADE · CAB', { lp: 10000, res: 8, drive: 30, asym: 20, hiss: -60, hum: -60, buzz: 80 })],
  K005289: [M('k005289', 'ARCADE · CAB', { lp: 10000, res: 8, drive: 25, asym: 20, hiss: -62, hum: -62, buzz: 80 })],
};
// a chip's models, its default one for the machine, a model by id
CS.dacModels = chip => CS.DAC_MODELS[chip] || [];
CS.dacModel = (chip, id, hw) => { const L = CS.dacModels(chip); return L.find(m => m.id === id) || (hw && L.find(m => m.hw && m.hw.indexOf(hw) >= 0)) || L[0] || null; };
// a model's whole parameter set
CS.dacPreset = m => Object.assign({}, P0, m ? m.p : null, { m: m ? m.id : '' });
/* a bus's DAC settings, complete: the model's values under what is stored. chip: the bus's chip, hw: its machine */
CS.dacNorm = (o, chip, hw) => {
  const m = CS.dacModel(chip, o && o.m, hw), d = CS.dacPreset(m), r = { on: !!(o && o.on), m: d.m };
  r.qt = o && CS.DAC_QT.indexOf(o.qt) >= 0 ? o.qt : d.qt;
  r.mux = o && o.mux != null ? !!o.mux : d.mux;
  r.hf = o && (o.hf === 50 || o.hf === 60) ? o.hf : d.hf;
  for (const [k, , a, b] of PAR) r[k] = num(o && o[k] != null ? o[k] : d[k], d[k], a, b);
  r.bits = Math.round(r.bits);
  return r;
};
CS.dacKeys = ['m', 'qt', 'mux', 'hf'].concat(PAR.map(p => p[0]));
// a bus's settings as stored (song.dac[key]), or null; the chip of a bus key ('<chip>' or '<chip>_2')
CS.dacChip = k => String(k).replace(/_\d+$/, '');
CS.dacGet = (song, k) => (song && song.dac && song.dac[k]) || null;
/* the compiled song's (engine.js compile): every bus with a DAC switched on, complete; a stack's units' each under its
   own keys (their copies' end in _2) */
CS.dacOf = (song, proj) => {
  const D = song && song.dac; if (!D) return null; let o = null;
  for (const k in D) { const s = D[k]; if (s && s.on) (o || (o = {}))[k] = CS.dacNorm(s, CS.dacChip(k), CS.dacHw(proj, k)); }
  return o;
};
// the machine a bus key's chip is on (a stack: the unit that has the chip, the copy its suffix names)
CS.dacHw = (proj, k) => {
  if (!proj) return null; if (!CS.isMulti(proj)) return CS.hwOf(proj);
  const chip = CS.dacChip(k), m = /_(\d+)$/.exec(k), cp = m ? +m[1] : 1;
  const u = (CS.unitsOf(proj) || []).find(u => (u.copy || 1) === cp && (u.hw === 'fc' ? CS.FC_K : (CS.MACH_K[u.hw] || [])).indexOf(chip) >= 0);
  return u ? u.hw : null;
};
/* each chip's full scale in the renderer's units (before the output stage's gain): its loudest output over the demo
   songs with headroom (the 2A03's its mixer's whole range; VRC7, MMC5 and 5B, with no demo, from their kin), measured by tools/dactest.js --fs (the converter's bits and the noise's levels are against it) */
CS.DAC_FS = { '2A03': 1, VRC6: 0.4, VRC7: 0.5, FDS: 0.2, MMC5: 0.35, N163: 0.3, '5B': 0.4, DMG: 0.4, HuC6280: 0.4, PSG: 0.35, SCC: 0.35, OPLL: 0.7,
  YM2612: 0.65, SN76489: 0.3, YM2203: 0.65, YM2608: 0.75, YM2610: 0.85, YM2151: 0.7, PCM8: 0.35, SID: 0.7, 'S-DSP': 0.45, SPU: 0.45, Paula: 0.75, AY8910: 0.2, K005289: 0.25 };

/* ---------------- the coefficients (the engine's, render.c / dac.c, are these numbers) ---------------- */
/* an R-2R ladder of n bits, its legs ρ·R (2R ideally) and its rungs R, terminated at the LSB end by a leg to ground
   or not: each bit's weight at the MSB node (its voltage with that bit at 1 and the rest at 0), by nodal analysis */
function r2r(n, rho, term) {
  const W = new Float64Array(n), gl = 1 / rho, gr = 1;   // conductances: a leg, a rung (R = 1)
  for (let b = 0; b < n; b++) {
    // the tridiagonal system G v = I (node i: its leg to its bit, its rungs to i ± 1, the termination at 0)
    const a = new Float64Array(n), d = new Float64Array(n), c = new Float64Array(n), r = new Float64Array(n);
    for (let i = 0; i < n; i++) { d[i] = gl + (i > 0 ? gr : 0) + (i < n - 1 ? gr : 0) + (i === 0 && term ? gl : 0); a[i] = i > 0 ? -gr : 0; c[i] = i < n - 1 ? -gr : 0; r[i] = i === b ? gl : 0; }
    for (let i = 1; i < n; i++) { const m = a[i] / d[i - 1]; d[i] -= m * c[i - 1]; r[i] -= m * r[i - 1]; }
    const v = new Float64Array(n); v[n - 1] = r[n - 1] / d[n - 1]; for (let i = n - 2; i >= 0; i--) v[i] = (r[i] - c[i] * v[i + 1]) / d[i];
    W[b] = v[n - 1];
  }
  return W;
}
CS.dacR2R = r2r;
/* the layout (dac.c's C_… indices): 0 1/FS, 1 FS, 2 mix (target, 0 – 1), 3 out (the wet side's gain), 4 the DC block's
   coefficient, 5 the converter (0 none, 1 linear, 2 float, 3 ladder, 4 R-2R), 6 its steps (2^(bits-1) or the
   mantissa's), 7 the hold's step (rate / sr; 0 none), 8 the low cut's coefficient (0 none), 9 drive k (0 none),
   10 the bias, 11 tanh(k·bias), 12 the normaliser, 13 the low pass on, 14-18 its b0 b1 b2 a1 a2, 19 crosstalk,
   20 hiss (its rms ×√3, uniform noise), 21 hum (its scale), 22 the hum's harmonics, 23 the gate's attack, 24 release,
   25 its threshold's inverse, 26 the R-2R's bits, 27 its full weight, 28-43 its weights, 44-55 the hum's harmonics'
   cos / sin of a sample's turn, 56-61 their amplitudes */
const NC = 64;
CS.DAC_NC = NC;
CS.dacCoefs = (s, chip, sr, slot, hw) => {
  const C = new Float64Array(NC), FS = (CS.DAC_FS[chip] || 0.5), PI = Math.PI;
  C[0] = 1 / FS; C[1] = FS; C[2] = s.mix / 100; C[3] = Math.pow(10, s.out / 20);
  C[4] = 1 / (1 + 2 * PI * 3 / sr);
  // the converter: the OPN family's float DAC is the FM's only (the SSG joins after it, in the analog mix)
  const cv = s.bits > 0 && !(slot === 1 && (hw === 'pc88' || hw === 'pc98' || hw === 'aes'));
  const q = cv ? CS.DAC_QT.indexOf(s.qt) + 1 : 0; C[5] = q;
  C[6] = q === 2 ? Math.pow(2, Math.max(2, s.bits) - 1) : Math.pow(2, s.bits - 1);
  C[7] = s.rate > 0 && s.rate < sr ? s.rate / sr : 0;
  C[8] = s.hp > 0 ? 1 / (1 + 2 * PI * s.hp / sr) : 0;
  const k = s.drive / 100 * 6, b = s.asym / 100 * 0.5;
  if (k > 1e-3) { const t = Math.tanh(k * b); C[9] = k; C[10] = b; C[11] = t; C[12] = 1 / (k * (1 - t * t)); }
  if (s.lp < 20000 && s.lp < 0.45 * sr) {
    const w = 2 * PI * s.lp / sr, Q = 0.5 + s.res / 100 * 2.5, al = Math.sin(w) / (2 * Q), cw = Math.cos(w), a0 = 1 + al;
    C[13] = 1; C[14] = (1 - cw) / 2 / a0; C[15] = (1 - cw) / a0; C[16] = C[14]; C[17] = -2 * cw / a0; C[18] = (1 - al) / a0;
  }
  C[19] = s.xt / 100 / 2;
  C[20] = s.hiss > -120 ? Math.pow(10, s.hiss / 20) * Math.sqrt(3) : 0;
  C[23] = 1 - Math.exp(-1 / (0.01 * sr)); C[24] = Math.exp(-1 / (1.5 * sr)); C[25] = Math.pow(10, 50 / 20);
  if (q === 4) {
    const n = Math.min(16, Math.max(2, s.bits)), W = r2r(n, 2 + s.mm / 100 * 0.4, s.mm <= 0); let t = 0;
    C[26] = n; for (let i = 0; i < n; i++) { C[28 + i] = W[i]; t += W[i]; } C[27] = t;
  }
  if (s.hum > -120) {
    // the harmonics: 1 and, with BUZZ, the rest falling as 1/h (a buzz's sawtooth-like spectrum), at the hum's rms
    const H = 6; let e = 0; const A = [];
    for (let h = 1; h <= H; h++) { const a = h === 1 ? 1 : s.buzz / 100 / h; A.push(a); e += a * a / 2; }
    const sc = Math.pow(10, s.hum / 20) / Math.sqrt(e);
    C[21] = sc; C[22] = H;
    for (let h = 1; h <= H; h++) { const w = 2 * PI * s.hf * h / sr; C[44 + (h - 1) * 2] = Math.cos(w); C[45 + (h - 1) * 2] = Math.sin(w); C[56 + h - 1] = A[h - 1]; }
  }
  return C;
};

/* ---------------- the processor (one bus slot: a chip's own buffers) ---------------- */
// the state's layout per side (dac.c the same): the DC block's x, y, the hold's phase, value, the low cut's x, y,
// the low pass's z1, z2, the gate's level
class DacFx {
  constructor(seed) {
    this.C = new Float64Array(NC); this.S = [new Float64Array(9), new Float64Array(9)];
    this.rng = new Uint32Array([0x9E3779B9 ^ (seed | 0), 0x85EBCA6B ^ (seed | 0)]); if (!this.rng[0]) this.rng[0] = 1; if (!this.rng[1]) this.rng[1] = 1;
    this.hc = new Float64Array(6); this.hs = new Float64Array(6); this.hc.fill(1);   // the hum's harmonics (cos, sin)
    this.mixC = 0; this.gC = 1; this.gT = 1; this.on = false; this.fast = false;
  }
  set(C) { this.C.set(C); }
  // one side's sample: the converter, the circuit, the noise (the hum is added by the caller)
  q(x) {
    const C = this.C, t = C[5], s = C[6];
    if (t === 1 || t === 3) {   // linear (n bits) / the ladder's crossover
      let v = Math.floor(x * s + 0.5); if (v > s - 1) v = s - 1; else if (v < -s) v = -s;
      let o = v / s; if (t === 3) o += (v >= 0 ? 0.5 : -0.5) / s; return o;
    }
    if (t === 2) {   // float: 16 bits, the mantissa signed in s × 2 steps, up to 6 shifts
      let v = Math.floor(x * 32768); if (v > 32767) v = 32767; else if (v < -32768) v = -32768;
      let sh = 0; while ((v >= s || v < -s) && sh < 6) { v = Math.floor(v / 2); sh++; }
      return v * Math.pow(2, sh) / 32768;
    }
    if (t === 4) {   // R-2R: the code (offset binary), each bit's weight
      const n = C[26], N = Math.pow(2, n); let c = Math.floor((x + 1) * 0.5 * N); if (c > N - 1) c = N - 1; else if (c < 0) c = 0;
      let w = 0; for (let i = 0; i < n; i++) if ((c >> i) & 1) w += C[28 + i];
      return w / C[27] * 2 - 1;
    }
    return x;
  }
  noise(sd) { const R = this.rng; let x = R[sd]; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; R[sd] = x; return (x >>> 0) / 4294967296 * 2 - 1; }
  /* n samples of the slot's buffers in place (B: the right side, or null for a mono slot): the model at the ratio,
     the bus fader after it (both ramped over the block from where they were) */
  run(A, B, n) {
    const C = this.C, mT = this.on ? C[2] : 0, m0 = this.mixC, g0 = this.gC, gT = this.gT;
    const inv = C[0], FS = C[1], og = C[3], dcA = C[4], t = C[5], hr = C[7], hpA = C[8], k = C[9], bb = C[10], tb = C[11], kn = C[12], lp = C[13];
    const b0 = C[14], b1 = C[15], b2 = C[16], a1 = C[17], a2 = C[18], xt = C[19], hiss = C[20], hum = C[21], H = C[22], atk = C[23], gk = C[25];
    /* [12-19 こあ「再生停止中にも DAC が機能してる？微弱の信号が出てる」] the noise's gate lets go in 1.5 s while a song
       plays (the hiss stays through its rests) and in 0.1 s when it is stopped (fast: the renderer's), so the hiss and
       the hum end with the last sound instead of seconds after it */
    const rel = this.fast ? Math.pow(C[24], 15) : C[24];
    const hc = this.hc, hs = this.hs;
    for (let i = 0; i < n; i++) {
      const u = (i + 1) / n, mix = m0 + (mT - m0) * u, g = g0 + (gT - g0) * u;
      // the hum (one for both sides): each harmonic turned by a sample
      let hm = 0;
      if (hum) { for (let h = 0; h < H; h++) { const c = hc[h], s = hs[h], cw = C[44 + h * 2], sw = C[45 + h * 2]; hc[h] = c * cw - s * sw; hs[h] = s * cw + c * sw; hm += hs[h] * C[56 + h]; } hm *= hum; }
      let d0 = 0, d1 = 0, w0 = 0, w1 = 0;
      for (let sd = 0; sd < (B ? 2 : 1); sd++) {
        const X = sd ? B : A, S = this.S[sd], x = X[i] * inv;
        if (sd) d1 = x; else d0 = x;
        let y = dcA * (S[1] + x - S[0]); S[0] = x; S[1] = y;
        // the gate follows the chip's sound (past the DC block: a chip's standing offset does not open it)
        const ab = y < 0 ? -y : y; let e = S[8]; e = ab > e ? e + (ab - e) * atk : e * rel; S[8] = e;
        const g0 = e * gk > 1 ? 1 : e * gk, gate = g0 * g0 * g0;   // (full at −50 dBFS, falling three times as fast below: an idle chip's own faint stir keeps it shut)
        if (hr) {
          let ph = S[2] + hr;
          if (ph >= 1) { ph -= 1; const old = S[3], nw = t ? this.q(y) : y, tau = 1 - ph / hr; S[3] = nw; y = old * tau + nw * (1 - tau); } else y = S[3];
          S[2] = ph;
        } else if (t) y = this.q(y);
        if (hiss) y += hiss * gate * this.noise(sd);
        if (hpA) { const z = hpA * (S[5] + y - S[4]); S[4] = y; S[5] = z; y = z; }
        if (k) y = (Math.tanh(k * (y + bb)) - tb) * kn;
        if (lp) { const o = b0 * y + S[6]; S[6] = b1 * y - a1 * o + S[7]; S[7] = b2 * y - a2 * o; y = o; }
        if (hum) y += hm * gate;
        if (sd) w1 = y; else w0 = y;
      }
      // crosstalk (the stereo slots), then the ratio and the fader
      if (B) {
        const l = w0, r = w1, wl = l + xt * (r - l), wr = r + xt * (l - r);
        A[i] = (d0 * (1 - mix) + wl * og * mix) * FS * g; B[i] = (d1 * (1 - mix) + wr * og * mix) * FS * g;
      } else A[i] = (d0 * (1 - mix) + w0 * og * mix) * FS * g;
    }
    this.mixC = mT; this.gC = gT;
    // (the hum's turns kept on the circle: rounding would grow or shrink them over minutes)
    if (hum) for (let h = 0; h < H; h++) { const r = Math.sqrt(hc[h] * hc[h] + hs[h] * hs[h]); hc[h] /= r; hs[h] /= r; }
  }
  // the model has faded out after being switched off: the slot goes back to the chip's own gain
  get done() { return !this.on && this.mixC === 0; }
}
CS.DacFx = DacFx;
})(typeof globalThis !== 'undefined' ? globalThis : this);
