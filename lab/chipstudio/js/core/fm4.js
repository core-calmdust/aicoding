/* BIT8YTE — the four-operator FM chips: the OPN family (YM2612 / YM3438 of the MD, YM2203 of the PC-88, YM2608 of
   the PC-98, YM2610 of the AES) and the OPM (YM2151 of the X68K). One core, the register maps of each.

   The core follows ymfm (https://github.com/aaronsgiles/ymfm, BSD-3-Clause, Copyright (c) 2021 Aaron Giles): the
   operator's log-sine and exponent tables (4.8 fixed point, as on the die), the envelope generator (rates with key
   scaling, the increment table, attack as att += (~att × inc) >> 4, clocked every third sample), SSG-EG, detune,
   multiple, the eight algorithms with operator 1's feedback, the OPN LFO (AM triangle, PM by the fnum shifts) and the
   OPM LFO (four waveforms, depths, sensitivities) and its noise. Written here in JavaScript for this project; the BSD
   licence of ymfm:

     Copyright (c) 2021, Aaron Giles. All rights reserved.
     Redistribution and use in source and binary forms, with or without modification, are permitted provided that the
     following conditions are met: 1. Redistributions of source code must retain the above copyright notice, this list
     of conditions and the following disclaimer. 2. Redistributions in binary form must reproduce the above copyright
     notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided
     with the distribution. 3. Neither the name of the copyright holder nor the names of its contributors may be used
     to endorse or promote products derived from this software without specific prior written permission.
     THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES,
     INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
     DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
     SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
     SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY,
     WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
     OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

   Time is in the caller's units (the Famicom's CPU cycles, CS.CPU): an output every `step` of them, each a step into the
   Blip(s). Operators are numbered as the algorithms count them (OP1 … OP4: the OPN's S1 S2 S3 S4, the OPM's M1 C1 M2
   C2); the register slots are in the chips' own order (OPN S1 S3 S2 S4, OPM M1 M2 C1 C2): op k sits at slot SLOT[k]. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});

/* ---------------- tables ---------------- */
// |sin| as attenuation for a quarter wave, 4.8 fixed point; the waveform: 10-bit phase → attenuation, bit 15 the sign
const SIN = new Uint16Array(256); for (let i = 0; i < 256; i++) SIN[i] = Math.min(0xFFF, Math.round(-Math.log2(Math.sin((i + 0.5) * Math.PI / 512)) * 256));
const WAVE = new Uint16Array(1024);
for (let i = 0; i < 1024; i++) { const q = i & 0x100 ? ~i & 0xFF : i & 0xFF; WAVE[i] = SIN[q] | (i & 0x200 ? 0x8000 : 0); }
// 2^-x mantissas (10 bits, the leading 1 implied)
const POW = new Uint16Array(256); for (let i = 0; i < 256; i++) POW[i] = Math.round(2048 * Math.pow(2, -(i + 1) / 256)) - 1024;
const att2vol = a => (((POW[a & 0xFF] | 0x400) << 2) >> (a >> 8));
// the envelope's increments: 8 per rate, picked by the counter's bits
const INC = [0x00000000, 0x00000000, 0x10101010, 0x10101010, 0x10101010, 0x10101010, 0x11101110, 0x11101110];
for (let r = 8; r < 48; r += 4) INC.push(0x10101010, 0x10111010, 0x11101110, 0x11111110);
INC.push(0x11111111, 0x21112111, 0x21212121, 0x22212221, 0x22222222, 0x42224222, 0x42424242, 0x44424442,
  0x44444444, 0x84448444, 0x84848484, 0x88848884, 0x88888888, 0x88888888, 0x88888888, 0x88888888);
const incOf = (rate, i) => (INC[rate] >>> (4 * i)) & 15;
// detune: the phase step's offset by key code (32) and DT 0-3
const DT = [[0, 0, 1, 2], [0, 0, 1, 2], [0, 0, 1, 2], [0, 0, 1, 2], [0, 1, 2, 2], [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3],
  [0, 1, 2, 4], [0, 1, 3, 4], [0, 1, 3, 4], [0, 1, 3, 5], [0, 2, 4, 5], [0, 2, 4, 6], [0, 2, 4, 6], [0, 2, 5, 7],
  [0, 2, 5, 8], [0, 3, 6, 8], [0, 3, 6, 9], [0, 3, 7, 10], [0, 4, 8, 11], [0, 4, 8, 12], [0, 4, 9, 13], [0, 5, 10, 14],
  [0, 5, 11, 16], [0, 6, 12, 17], [0, 6, 13, 19], [0, 7, 14, 20], [0, 8, 16, 22], [0, 8, 16, 22], [0, 8, 16, 22], [0, 8, 16, 22]];
const dtOf = (dt, kc) => { const d = DT[kc & 31][dt & 3]; return dt & 4 ? -d : d; };
// the algorithms: where operators 2, 3, 4 take their modulation (index into the outputs: 0 none, 1 op1, 2 op2, 3 op3,
// 5 op1+op2, 6 op1+op3, 7 op2+op3) and which operators are heard
const ALG = [[1, 2, 3, 0, 0, 0, 1], [0, 5, 3, 0, 0, 0, 1], [0, 2, 6, 0, 0, 0, 1], [1, 0, 7, 0, 0, 0, 1],
  [1, 0, 3, 0, 1, 0, 1], [1, 1, 1, 0, 1, 1, 1], [1, 0, 0, 0, 1, 1, 1], [0, 0, 0, 1, 1, 1, 1]];
CS.FM4_CARRIERS = ALG.map(a => [a[3], a[4], a[5], a[6]]);   // per algorithm: which of OP1-4 are heard
// OPN LFO: samples per step for each of the 8 rates, and the PM shifts by sensitivity × |pm| (ymfm)
const LFO_MAX = [109, 78, 72, 68, 63, 45, 9, 6];
const PM_SH = [[0x77, 0x77, 0x77, 0x77, 0x77, 0x77, 0x77, 0x77], [0x77, 0x77, 0x77, 0x77, 0x72, 0x72, 0x72, 0x72], [0x77, 0x77, 0x77, 0x72, 0x72, 0x72, 0x17, 0x17], [0x77, 0x77, 0x72, 0x72, 0x17, 0x17, 0x12, 0x12],
  [0x77, 0x77, 0x72, 0x17, 0x17, 0x17, 0x12, 0x07], [0x77, 0x77, 0x17, 0x12, 0x07, 0x07, 0x02, 0x01], [0x77, 0x77, 0x17, 0x12, 0x07, 0x07, 0x02, 0x01], [0x77, 0x77, 0x17, 0x12, 0x07, 0x07, 0x02, 0x01]];
// OPN key code: block (3) · fnum bit 10 · the "N3" bit from fnum bits 7-10
const opnKc = bf => { const f = (bf >> 7) & 15, n3 = (f & 8) ? ((f & 7) ? 1 : 0) : (f === 7 ? 1 : 0); return ((bf >> 10) & 15) << 1 | n3; };
// OPM: the 12 notes of an octave as the key code writes them (C# D D# · E F F# · G G# A · A# B C), A4 = KC 0x4A at
// 3.58 MHz; the phase step for a 1/64-semitone index from C#0, in the core's 20-bit phase at the chip's rate (clock/64)
const OPM_NOTE = [0, 1, 2, 2, 3, 4, 5, 5, 6, 7, 8, 8, 9, 10, 11, 11];
const opmStep = idx => 440 * Math.pow(2, (idx / 64 - (4 * 12 + 8)) / 12) * 64 * 1048576 / 3579545;
// OPM LFO waves (x 0-255): [am 0-255, pm -128..127]
const LW = [[], [], [], []]; for (let x = 0; x < 256; x++) {
  LW[0].push([255 - x, x < 128 ? x : x - 256]);
  LW[1].push([x < 128 ? 255 : 0, x < 128 ? 127 : -128]);
  LW[2].push([x < 128 ? 255 - 2 * x : 2 * x - 256, x < 64 ? 2 * x : x < 192 ? 255 - 2 * x : 2 * x - 512]);
}
const ATT = 0, DEC = 1, SUS = 2, REL = 3;

/* an operator at rest: released and at the envelope's floor, where the clocks leave it (SSG-EG too: it puts a released
   operator back at the floor) and it puts out nothing */
const silent = o => o.st === REL && o.env === 0x3FF;
class Op {
  constructor() { this.reset(); }
  reset() {
    this.dt = 0; this.mul = 1; this.tl = 127; this.ks = 0; this.ar = 0; this.am = 0; this.d1r = 0; this.d2r = 0; this.sl = 0; this.rr = 0; this.ssg = 0; this.dt2 = 0;
    this.phase = 0; this.env = 0x3FF; this.st = REL; this.key = false; this.inv = false; this.rates = [0, 0, 0, 0]; this.sus = 0; this.stepC = 0; this.kc = 0;
  }
  // the cached rates and sustain level for a key code
  update(kc) {
    this.kc = kc; const ksr = kc >> (this.ks ^ 3), eff = r => (r === 0 ? 0 : Math.min(63, r + ksr));
    this.rates[ATT] = eff(this.ar * 2); this.rates[DEC] = eff(this.d1r * 2); this.rates[SUS] = eff(this.d2r * 2); this.rates[REL] = eff(this.rr * 4 + 2);
    this.sus = (this.sl | ((this.sl + 1) & 0x10)) << 5;
  }
  /* restart: the SSG-EG's loop. A key-on is the key's edge only, as the chip's: one written again while the key is
     held does nothing ([12-18] the driver writes every register again when the project comes while it plays: the
     held notes had started over, their phase at 0) */
  attack(restart) {
    if (restart ? this.st === ATT : this.st !== REL) return;
    this.st = ATT;
    if (!restart) { this.inv = !!(this.ssg & 8) && !!(this.ssg & 4); this.phase = 0; }
    if (this.rates[ATT] >= 62) this.env = 0;
  }
  release() {
    if (this.st >= REL) return;
    this.st = REL;
    if (this.inv) { this.env = (0x200 - this.env) & 0x3FF; this.inv = false; }
  }
  ssgClock() {
    if (!(this.env & 0x200)) return;
    const m = this.ssg & 7;
    if (m & 1) { this.inv = !!((m >> 2 ^ m >> 1) & 1); if (this.st !== ATT) this.env = this.inv ? 0x200 : 0x3FF; }
    else { if (m & 2) this.inv = !this.inv; if (this.st === DEC || this.st === SUS) this.attack(true); if (!(m & 2)) this.phase = 0; }
    if (this.st === REL) this.env = 0x3FF;
  }
  envClock(cnt) {
    if (this.st === ATT && this.env === 0) this.st = DEC;
    if (this.st === DEC && this.env >= this.sus) this.st = SUS;
    const rate = this.rates[this.st], sh = rate >> 2; let c = cnt * Math.pow(2, sh);   // (no overflow: kept as a double)
    if (c % 2048) return;
    const rel = Math.floor(c / Math.pow(2, sh <= 11 ? 11 : sh)) & 7, inc = incOf(rate, rel);
    if (this.st === ATT) { if (rate < 62) this.env += (~this.env * inc) >> 4; if (this.env < 0) this.env = 0; }
    else {
      if (!(this.ssg & 8)) this.env += inc; else if (this.env < 0x200) this.env += 4 * inc;
      if (this.env >= 0x400) this.env = 0x3FF;
    }
  }
  // the attenuation the envelope gives (10 bits), with the total level and AM
  envAtt(am) {
    let r = this.env; if (this.inv) r = (0x200 - r) & 0x3FF;
    if (this.am) r += am;
    r += this.tl << 3;
    return r > 0x3FF ? 0x3FF : r;
  }
  vol(ph, am) {
    if (this.env > 0x380) return 0;
    const s = WAVE[ph & 0x3FF], v = att2vol((s & 0x7FFF) + (this.envAtt(am) << 2));
    return s & 0x8000 ? -v : v;
  }
}

/* type: 'opn2' (YM2612, MD: 6 channels, the DAC on channel 6, a 9-bit output with its ladder), 'opn' (YM2203: 3
   channels, mono, no LFO), 'opna' (YM2608: 6 channels after the mode bit, stereo, LFO), 'opnb' (YM2610: channels
   2 3 5 6 of the six), 'opm' (YM2151: 8 channels, stereo, its own LFO and noise). clock: the chip's input clock;
   unit: the caller's time unit in Hz (CS.CPU). */
const FS_DIV = { opn2: 144, opn: 72, opna: 144, opnb: 144, opm: 64 };
const NCH = { opn2: 6, opn: 3, opna: 6, opnb: 6, opm: 8 };
CS.FM4_DIV = FS_DIV;
class FM4 {
  constructor(type, clock, unit, L, R) {
    this.type = type; this.opm = type === 'opm'; this.L = L; this.R = R || null; this.clock = clock; this.n = NCH[type];
    this.step = unit * FS_DIV[type] / clock; this.mute = 0; this.lv = new Float32Array(this.n + 1); this.reset();
  }
  reset() {
    const n = this.n; this.op = []; for (let i = 0; i < n * 4; i++) this.op.push(new Op());
    this.ch = []; for (let c = 0; c < n; c++) this.ch.push({ fnum: 0, blk: 0, kc: 0, kf: 0, alg: 0, fb: 0, l: 1, r: 1, ams: 0, pms: 0, fb0: 0, fb1: 0, hi: 0 });
    this.next = 0; this.oL = 0; this.oR = 0; this.ecnt = 0; this.lfoC = 0; this.lfoAm = 0; this.lfoPm = 0; this.lfoRate = 0;
    this.lfrq = 0; this.amd = 0; this.pmd = 0; this.lw = 0; this.noise = 0; this.noiseLfsr = 1; this.noiseCnt = 0; this.noiseOut = 0;
    this.dacOn = false; this.dac = 0; this.mode6 = this.type !== 'opna';   // the YM2608 starts in its YM2203 mode (3 channels)
    this.lv.fill(0);
  }
  // the op at register slot s of channel c (OPN: 0x30 + slot*4 + c within a port; OPM: 0x40 + slot*8 + c)
  opAt(c, s) { return this.op[c * 4 + s]; }
  // OP1-4 of a channel, as the algorithms count them
  opsOf(c) { const b = c * 4, O = this.op; return [O[b], O[b + 2], O[b + 1], O[b + 3]]; }
  /* ---- register writes ---- */
  // OPN: port 0 (channels 1-3, the globals) or 1 (channels 4-6); OPM: port ignored
  writeReg(port, r, v, t) { this.run(t); if (this.opm) this.setOPM(r, v); else this.setOPN(port, r, v); }
  setOPN(port, r, v) {
    if (r < 0x30) {
      if (port) return;
      if (r === 0x22) { if (this.type === 'opn') return; this.lfoRate = v & 15; if (!(v & 8)) { this.lfoC = 0; this.lfoAm = 0; } }
      else if (r === 0x28) {
        let c = v & 3; if (c === 3) return; if (v & 4) c += 3; if (c >= this.n) return;
        if (this.type === 'opn' && (v & 4)) return;
        const O = this.opsOf(c); for (let k = 0; k < 4; k++) { if (v & (0x10 << k)) O[k].attack(false); else O[k].release(); }
      }
      else if (r === 0x29 && this.type === 'opna') this.mode6 = !!(v & 0x80);
      else if (r === 0x2A) this.dac = (v & 0xFF) - 0x80;
      else if (r === 0x2B) this.dacOn = !!(v & 0x80);
      return;
    }
    const c = (r & 3) === 3 ? -1 : (r & 3) + (port ? 3 : 0); if (c < 0 || c >= this.n) return;
    if (r < 0xA0) {
      const o = this.opAt(c, (r >> 2) & 3), C = this.ch[c];
      switch (r & 0xF0) {
        case 0x30: o.dt = (v >> 4) & 7; o.mul = v & 15; break;
        case 0x40: o.tl = v & 127; break;
        case 0x50: o.ks = v >> 6; o.ar = v & 31; break;
        case 0x60: o.am = v >> 7; o.d1r = v & 31; break;
        case 0x70: o.d2r = v & 31; break;
        case 0x80: o.sl = v >> 4; o.rr = v & 15; break;
        case 0x90: o.ssg = v & 15; break;
      }
      o.update(C.kc); return;
    }
    const C = this.ch[c];
    switch (r & 0xFC) {
      case 0xA4: C.hi = v & 0x3F; break;
      case 0xA0: C.fnum = ((C.hi & 7) << 8) | v; C.blk = (C.hi >> 3) & 7; C.kc = opnKc((C.blk << 11) | C.fnum); for (const o of this.opsOf(c)) o.update(C.kc); break;
      case 0xB0: C.fb = (v >> 3) & 7; C.alg = v & 7; break;
      case 0xB4: if (this.type === 'opn') break; C.l = v >> 7 & 1; C.r = v >> 6 & 1; C.ams = (v >> 4) & 3; C.pms = v & 7; break;
    }
  }
  setOPM(r, v) {
    if (r < 0x20) {
      if (r === 0x08) { const c = v & 7, O = this.opsOf(c); const bit = [0x08, 0x10, 0x20, 0x40]; for (let k = 0; k < 4; k++) { if (v & bit[k]) O[k].attack(false); else O[k].release(); } }
      else if (r === 0x0F) { this.noise = v; }
      else if (r === 0x18) this.lfrq = v;
      else if (r === 0x19) { if (v & 0x80) this.pmd = v & 127; else this.amd = v & 127; }
      else if (r === 0x1B) this.lw = v & 3;
      else if (r === 0x01 && (v & 2)) this.lfoC = 0;
      return;
    }
    const c = r & 7;
    if (r < 0x40) {
      const C = this.ch[c];
      switch (r & 0xF8) {
        case 0x20: C.r = v >> 7 & 1; C.l = v >> 6 & 1; C.fb = (v >> 3) & 7; C.alg = v & 7; break;
        case 0x28: C.kc = v & 0x7F; for (const o of this.opsOf(c)) o.update(C.kc >> 2); break;
        case 0x30: C.kf = v >> 2; break;
        case 0x38: C.pms = (v >> 4) & 7; C.ams = v & 3; break;
      }
      return;
    }
    const o = this.opAt(c, (r >> 3) & 3), C = this.ch[c];
    switch (r & 0xE0) {
      case 0x40: o.dt = (v >> 4) & 7; o.mul = v & 15; break;
      case 0x60: o.tl = v & 127; break;
      case 0x80: o.ks = v >> 6; o.ar = v & 31; break;
      case 0xA0: o.am = v >> 7; o.d1r = v & 31; break;
      case 0xC0: o.dt2 = v >> 6; o.d2r = v & 31; break;
      case 0xE0: o.sl = v >> 4; o.rr = v & 15; break;
    }
    o.update(C.kc >> 2);
  }
  /* ---- one output ---- */
  stepOf(C, o) {
    if (this.opm) {
      let idx = (C.kc >> 4) * 768 + OPM_NOTE[C.kc & 15] * 64 + C.kf + [0, 384, 500, 608][o.dt2];
      if (C.pms) idx += C.pms < 6 ? this.lfoPm >> (6 - C.pms) : this.lfoPm << (C.pms - 5);
      let s = Math.floor(opmStep(idx)) + dtOf(o.dt, C.kc >> 2);
      if (s < 0) s += 0x20000; s &= 0x1FFFF;
      return o.mul ? s * o.mul : s >> 1;
    }
    let f = C.fnum << 1;
    if (C.pms && this.lfoRate & 8) {
      const pm = this.lfoPm, ab = pm < 0 ? -pm : pm, sh = PM_SH[C.pms][ab & 7], f7 = (C.fnum >> 4) & 127;
      let adj = (f7 >> (sh & 15)) + (f7 >> (sh >> 4)); if (C.pms > 5) adj <<= C.pms - 5; adj >>= 2;
      f = (f + (pm < 0 ? -adj : adj)) & 0xFFF;
    }
    let s = ((f << C.blk) >> 2) + dtOf(o.dt, C.kc); s &= 0x1FFFF;
    return o.mul ? s * o.mul : s >> 1;
  }
  lfo() {
    if (this.opm) {
      const L = this.lfrq; this.lfoC = (this.lfoC + ((16 | (L & 15)) << (L >> 4))) % 1073741824;
      const x = Math.floor(this.lfoC / 4194304) & 255;
      let am, pm;
      if (this.lw === 3) { if (x !== this.lfoX) { this.lfoN = (Math.random() * 256) | 0; this.lfoX = x; } am = this.lfoN | 0; pm = am - 128; }
      else { const w = LW[this.lw][x]; am = w[0]; pm = w[1]; }
      this.lfoAm = (am * this.amd) >> 7; this.lfoPm = (pm * this.pmd) >> 7;
      return;
    }
    if (!(this.lfoRate & 8)) { this.lfoC = 0; this.lfoAm = 0; this.lfoPm = 0; return; }
    const sub = this.lfoC & 0xFF; this.lfoC++;
    if (sub >= LFO_MAX[this.lfoRate & 7]) this.lfoC = (this.lfoC & ~0xFF) + 0x100;
    let am = (this.lfoC >> 8) & 127; if (am & 64) am ^= 63; this.lfoAm = am << 1;
    let pm = (this.lfoC >> 10) & 31; if (pm & 8) pm ^= 7; this.lfoPm = pm & 16 ? -(pm & 7) : pm & 7;
  }
  amOf(C) {
    if (!C.ams) return 0;
    return this.opm ? this.lfoAm << (C.ams - 1) : this.lfoAm >> [8, 3, 1, 0][C.ams];
  }
  tick() {
    this.ecnt++; if ((this.ecnt & 3) === 3) this.ecnt++;
    const eg = (this.ecnt & 3) === 0, ec = this.ecnt >> 2;
    this.lfo();
    if (this.opm && this.noise & 0x80) {   // OPM noise: a 17-bit LFSR clocked every (32 - NFRQ) outputs
      if (++this.noiseCnt >= 32 - (this.noise & 31)) { this.noiseCnt = 0; const b = (this.noiseLfsr ^ (this.noiseLfsr >> 3)) & 1; this.noiseLfsr = (this.noiseLfsr >> 1) | (b << 16); }
    }
    let sL = 0, sR = 0; const m = this.mute, n = this.n, opn2 = this.type === 'opn2';
    for (let c = 0; c < n; c++) {
      if (this.type === 'opnb' && (c === 0 || c === 3)) continue;
      if (this.type === 'opna' && !this.mode6 && c >= 3) continue;
      const C = this.ch[c], O = this.opsOf(c);
      if (C.fb0 === 0 && C.fb1 === 0 && silent(O[0]) && silent(O[1]) && silent(O[2]) && silent(O[3])) {
        /* a channel at rest (every operator released to the floor): it would put out 0 till a key-on, which starts each
           operator it keys from phase 0 (what the skipped ticks would have moved does not reach the output) */
        const res = opn2 && c === 5 && this.dacOn ? this.dac << 6 : 0; let v;
        if (opn2) { v = res >> 5; v += v < 0 ? -2 : 3; v /= 256; } else v = res / 8192;
        this.lv[c] = Math.min(1, Math.abs(res) / 8192);
        if (m >> c & 1) continue;
        if (C.l) sL += v; if (C.r) sR += v;
        continue;
      }
      const am = this.amOf(C), A = ALG[C.alg];
      for (let k = 0; k < 4; k++) {
        const o = O[k];
        if (!this.opm) { if (o.ssg & 8) o.ssgClock(); else o.inv = false; }
        if (eg) o.envClock(ec);
        o.phase = (o.phase + this.stepOf(C, o)) % 1048576;
      }
      const fbm = C.fb ? (C.fb0 + C.fb1) >> (10 - C.fb) : 0;
      const o1 = O[0].vol((O[0].phase >> 10) + fbm, am);
      C.fb0 = C.fb1; C.fb1 = o1;
      const out = [0, o1, 0, 0, 0, 0, 0, 0];
      out[2] = O[1].vol((O[1].phase >> 10) + (out[A[0]] >> 1), am); out[5] = out[1] + out[2];
      out[3] = O[2].vol((O[2].phase >> 10) + (out[A[1]] >> 1), am); out[6] = out[1] + out[3]; out[7] = out[2] + out[3];
      let res;
      if (this.opm && c === 7 && this.noise & 0x80) { const o4 = O[3]; const a = o4.env > 0x380 ? 0 : att2vol(o4.envAtt(am) << 2); res = this.noiseLfsr & 1 ? a : -a; }
      else res = O[3].vol((O[3].phase >> 10) + (out[A[2]] >> 1), am);
      if (A[3]) res += o1 * 1;
      if (A[4]) res += out[2];
      if (A[5]) res += out[3];
      res = res > 8191 ? 8191 : res < -8192 ? -8192 : res;
      if (opn2 && c === 5 && this.dacOn) res = this.dac << 6;
      let v;
      if (opn2) { v = res >> 5; v += v < 0 ? -2 : 3; v /= 256; }   // the YM2612's 9-bit DAC and its crossover step ("ladder")
      else v = res / 8192;
      this.lv[c] = Math.min(1, Math.abs(res) / 8192);
      if (m >> c & 1) continue;
      if (C.l) sL += v; if (C.r) sR += v;
    }
    if (this.ext) { const e = this.ext(); sL += e[0]; sR += e[1]; }   // what the chip mixes in before its DAC (the OPNA's / OPNB's ADPCM)
    return [sL, sR];
  }
  // each output a sample of the chip's rate, put into the output band-limited (Blip.imp: no held-step droop, the images
  // above the chip's Nyquist cut before they can fold back), as the OPLL (vrc7.js)
  run(tEnd) {
    const st = this.step, h = st / 2;
    while (this.next < tEnd) {
      const o = this.tick(), g = this.K * this.g;
      if (this.R) { this.L.imp(this.next + h, o[0] * g, st); this.R.imp(this.next + h, o[1] * g, st); }
      else this.L.imp(this.next + h, (this.type === 'opn' ? o[0] : (o[0] + o[1]) * 0.5) * g, st);
      this.next += st;
    }
  }
  end(len) { this.run(len); this.next -= len; }
}
FM4.prototype.g = 1;
FM4.prototype.K = 0.16;   // a channel's full swing against a full 2A03 square (render.js's balance)
CS.FM4 = FM4;
CS.FM4_SLOT = [0, 2, 1, 3];   // OP k → register slot
})(typeof globalThis !== 'undefined' ? globalThis : this);
