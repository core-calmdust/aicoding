/* BIT8YTE — the MSX's sound, written for this project from the chips' documented behaviour:
     PSG   the AY-3-8910 every MSX has: three square-wave tone channels, one noise generator (a 17-bit LFSR) and one
           envelope generator, at 1789773 Hz. Tone f = clock / (16 × period), the noise steps every 16 × period, the
           envelope's 16-step ramp moves a step every 16 × period cycles. Its 16 levels are the AY's DAC as measured
           (ayumi's table, MIT). Register 7: a 0 bit lets tone / noise through.
     SCC   Konami's wave chip (K051649) in its cartridges: five channels, each a 32-step wave of signed 8-bit samples
           played at 3579545 / (32 × (period + 1)) Hz (the cartridge slot's clock; 12-bit period, below 9 it stands),
           a 4-bit volume (linear) and a key-on bit. Channels 4 and 5 read the same wave RAM. A write to a period
           starts the step under way again (its place in the wave stays), as openMSX and libvgm have it.
     OPLL  the YM2413 (vrc7.js), the FM sound cartridge: 9 FM channels or 6 and the rhythm section.
   All three are mono. Time here is in the Famicom's CPU cycles (1.79 MHz = the PSG's clock, 3.58 MHz / 2); the SCC
   and the OPLL run at 3.58 MHz, twice that. The sequencer writes 0x60000 | r (PSG), 0x70000 | a (SCC, a as in its
   $9800 window: 00-7F waves, 80-89 periods, 8A-8E volumes, 8F key-on) and 0x50000 | r (OPLL).

   The PSG's 16 DAC levels (DAC below) are the values of ayumi (https://github.com/true-grue/ayumi), under the MIT
   License; no other code of it is used:

     Copyright (c) Peter Sovietov, http://sovietov.com
     Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
     documentation files (the "Software"), to deal in the Software without restriction, including without limitation
     the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
     permit persons to whom the Software is furnished to do so, subject to the following conditions:
     The above copyright notice and this permission notice shall be included in all copies or substantial portions of
     the Software.
     THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
     WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
     COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
     OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
CS.MSX_CLOCK = 3579545;

/* ---------------- PSG (AY-3-8910) ---------------- */
const DAC = [0, 0.00999465934234, 0.0144502937362, 0.0210574502174, 0.0307011520562, 0.0455481803616, 0.0644998855573, 0.107362478065,
  0.126588845655, 0.20498970016, 0.292210269322, 0.372838941024, 0.492530708782, 0.635324635691, 0.805584802014, 1.0];
const DAC_AVG = DAC.reduce((a, b) => a + b) / 16;
const K_PSG = 95.88 / (8128 / 15 + 100);   // a channel at full volume ≈ a full 2A03 square
class AYPSG {
  // clock: the chip's (the MSX's 1.79 MHz unless given: the OPN family's SSG runs at its own); the counters step every
  // 8 of its cycles, `st` of the caller's units (CS.CPU)
  constructor(bus, clock) { this.bus = bus; this.mute = 0; this.lv = new Float32Array(3); this.st = clock ? 8 * CS.CPU / clock : 8; this.reset(); }
  reset() {
    this.reg = new Uint8Array(16); this.reg[7] = 0xBF; this.tc = [0, 0, 0]; this.tb = [0, 0, 0];
    this.nc = 0; this.nh = false; this.lfsr = 1; this.nb = 0; this.ec = 0; this.eh = false; this.es = 0; this.ehold = false;
    this.next = 0; this.out = 0; this.lv.fill(0);
  }
  per(k) { return Math.max(1, ((this.reg[k * 2 + 1] & 15) << 8) | this.reg[k * 2]); }
  envLevel() {   // the 16-step ramp: attack (bit 2) up, else down; continue (8) · alternate (2) · hold (1)
    const sh = this.reg[13];
    if (this.ehold) { if (!(sh & 8)) return 0; const att = !!(sh & 4), alt = !!(sh & 2); return (att !== alt) ? 15 : 0; }
    return (!!(sh & 4)) !== this.eh ? this.es : 15 - this.es;
  }
  level(k) {
    const r7 = this.reg[7], v = this.reg[8 + k];
    const tone = (r7 >> k & 1) || this.tb[k], noise = (r7 >> (k + 3) & 1) || this.nb;
    if (!(tone && noise)) return 0;
    return DAC[v & 16 ? this.envLevel() : v & 15];
  }
  /* the declick's centre for a channel: its level averaged over the tone / noise (each high half the time); a
     repeating envelope at its ramp's average. With neither tone nor noise let through the level is the sound itself
     (the volume / envelope as a waveform), so it is left as it is. */
  mean(k) {
    const r7 = this.reg[7], v = this.reg[8 + k], f = (r7 >> k & 1 ? 1 : 0.5) * (r7 >> (k + 3) & 1 ? 1 : 0.5);
    if (!(v & 16)) return f === 1 ? 0 : DAC[v & 15] * f;
    const sh = this.reg[13]; const rep = !this.ehold && (sh & 8) && !(sh & 1); return rep ? f * DAC_AVG : f === 1 ? 0 : f * DAC[this.envLevel()];
  }
  emit(t) {
    let o = 0; const m = this.mute;
    for (let k = 0; k < 3; k++) { const L = this.level(k); this.lv[k] = L; if (!(m >> k & 1)) o += this.dc ? L - this.mean(k) : L; }
    o *= K_PSG * this.g * this.kk; if (o !== this.out) { this.bus.add(t, o - this.out); this.out = o; }
  }
  // the counters move every 8 cycles: tone half-period 8 × P, noise 16 × P, an envelope step 16 × P
  run(tEnd) {
    while (this.next < tEnd) {
      const t = this.next; this.next += this.st; let ch = false;
      for (let k = 0; k < 3; k++) if (++this.tc[k] >= this.per(k)) { this.tc[k] = 0; this.tb[k] ^= 1; ch = true; }
      this.nh = !this.nh;
      if (this.nh) {
        if (++this.nc >= Math.max(1, this.reg[6] & 31)) { this.nc = 0; const b = (this.lfsr ^ (this.lfsr >> 3)) & 1; this.lfsr = (this.lfsr >> 1) | (b << 16); const nb = this.lfsr & 1; if (nb !== this.nb) { this.nb = nb; ch = true; } }
        const ep = Math.max(1, (this.reg[12] << 8) | this.reg[11]);
        if (!this.ehold && ++this.ec >= ep) {
          this.ec = 0; this.es++; ch = true;
          if (this.es > 15) { const sh = this.reg[13]; if (!(sh & 8) || (sh & 1)) { this.ehold = true; this.es = 15; } else { this.es = 0; if (sh & 2) this.eh = !this.eh; } }
        }
      }
      if (ch) this.emit(t);
    }
  }
  setReg(r, v, t) {
    this.run(t); if (r > 15) return;
    this.reg[r] = v;
    if (r === 13) { this.es = 0; this.ec = 0; this.eh = false; this.ehold = false; }
    this.emit(t);
  }
  end(len) { this.run(len); this.next -= len; }
}
AYPSG.prototype.g = 1; AYPSG.prototype.kk = 1;   // kk: the machine's balance (the bus gain g is the mixer's)
CS.AYPSG = AYPSG;

/* ---------------- SCC (K051649) ---------------- */
const K_SCC = (95.88 / (8128 / 15 + 100)) / 255;   // a full-swing wave at volume 15 ≈ a full 2A03 square
class SCC {
  constructor(bus) { this.bus = bus; this.mute = 0; this.lv = new Float32Array(5); this.reset(); }
  reset() {
    this.wave = new Int8Array(128); this.wm = [null, null, null, null]; this.freq = new Uint16Array(5); this.vol = new Uint8Array(5); this.keys = 0;
    this.idx = new Uint8Array(5); this.nx = new Float64Array(5); this.out = 0; this.lv.fill(0);
  }
  per(k) { return ((this.freq[k] & 0xFFF) + 1) / 2; }   // in 1.79 MHz cycles: the chip steps every period + 1 of its 3.58 MHz
  sample(k) { return this.wave[(k < 4 ? k : 3) * 32 + this.idx[k]]; }
  emit(t) {
    let o = 0; const m = this.mute;
    for (let k = 0; k < 5; k++) {
      if (!(this.keys >> k & 1)) { this.lv[k] = 0; continue; }
      const s = this.sample(k) * this.vol[k] / 15; this.lv[k] = Math.abs(s) / 128;
      if (!(m >> k & 1)) o += this.dc && this.live(k) ? s - this.wmean(k) * this.vol[k] / 15 : this.dc ? 0 : s;   // the declick: the wave's mean off (a channel that stands holds its level: nothing)
    }
    o *= K_SCC * this.g; if (o !== this.out) { this.bus.add(t, o - this.out); this.out = o; }
  }
  // the declick's centre: a wave's average (cached until its RAM is written; 4 and 5 share one)
  wmean(k) {
    const w = k < 4 ? k : 3;
    if (this.wm[w] == null) { let m = 0; for (let j = 0; j < 32; j++) m += this.wave[w * 32 + j]; this.wm[w] = m / 32; }
    return this.wm[w];
  }
  // a channel below period 9 plays nothing on the chip (too fast for it)
  live(k) { return (this.keys >> k & 1) && this.freq[k] >= 9; }
  run(tEnd) {
    for (;;) {
      let tn = tEnd, w = -1;
      for (let k = 0; k < 5; k++) if (this.live(k) && this.nx[k] < tn) { tn = this.nx[k]; w = k; }
      if (w < 0) break;
      this.idx[w] = (this.idx[w] + 1) & 31; this.nx[w] += this.per(w); this.emit(tn);
    }
  }
  // a write into the chip's $9800 window (a: 00-8F)
  writeReg(a, v, t) {
    this.run(t);
    if (a < 0x80) { this.wave[a] = (v << 24) >> 24; this.wm[a >> 5] = null; }
    else if (a < 0x8A) {
      const k = (a - 0x80) >> 1;
      this.freq[k] = a & 1 ? (this.freq[k] & 0xFF) | ((v & 15) << 8) : (this.freq[k] & 0xF00) | v;
      if (this.live(k)) this.nx[k] = t + this.per(k);   // the step under way starts again
    } else if (a < 0x8F) this.vol[a - 0x8A] = v & 15;
    else if (a === 0x8F) {
      const old = this.keys; this.keys = v & 31;
      for (let k = 0; k < 5; k++) if (!(old >> k & 1) && (this.keys >> k & 1)) this.nx[k] = t + this.per(k);
    }
    this.emit(t);
  }
  end(len) { this.run(len); for (let k = 0; k < 5; k++) this.nx[k] = Math.max(0, this.nx[k] - len); }
}
SCC.prototype.g = 1;
CS.SCC = SCC;

/* ---------------- the machine: the three into one (mono) buffer ---------------- */
class MSX {
  constructor(bus) {
    this.bus = bus; this.mono = true; this.psg = new AYPSG(bus); this.scc = new SCC(bus); this.opll = CS.OPLL ? new CS.OPLL(bus) : null;
    this.chips = {}; this._mute = 0;
  }
  setChips(C) {
    const was = this.chips; this.chips = Object.assign({}, C || {});
    if (this.chips.SCC && !was.SCC) this.scc.reset();
    if (this.opll && this.chips.OPLL && !was.OPLL) this.opll.reset();
  }
  // mute bits: PSG A-C 0-2, SCC 1-5 3-7, FM 1-9 8-16, the rhythm section 17 (CS.MACHINES.msx.ids)
  set mute(m) { this._mute = m; this.psg.mute = m & 7; this.scc.mute = (m >> 3) & 31; if (this.opll) this.opll.mute = ((m >> 8) & 511) | (((m >> 17) & 1) << 9); }
  get mute() { return this._mute; }
  write(a, v, t) {
    const k = a >> 16, r = a & 0xFFFF;
    if (k === 6) this.psg.setReg(r, v, t);
    else if (k === 7) { if (this.chips.SCC) this.scc.writeReg(r, v, t); }
    else if (k === 5) { if (this.opll && this.chips.OPLL) this.opll.writeReg(r, v, t); }
  }
  end(len) {
    this.psg.end(len);
    if (this.chips.SCC) this.scc.end(len);
    if (this.opll) { if (this.chips.OPLL) this.opll.end(len); else this.opll.next = 0; }
  }
}
CS.MSX = MSX;
})(typeof globalThis !== 'undefined' ? globalThis : this);
