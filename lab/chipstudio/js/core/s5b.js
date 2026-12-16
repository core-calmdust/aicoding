/* BIT8YTE — Sunsoft 5B (a YM2149F inside the FME-7): three square-wave tone channels, one noise generator and
   one envelope generator. $C000 selects a register, $E000 writes it.
   Tone f = CPU / (32 × period); noise steps a 17-bit LFSR every 32 × period cycles; the envelope's 32-step ramp
   moves one step every 16 × period cycles (nesdev). Levels are the YM2149's 32 steps of 1.5 dB; a channel's 4-bit
   volume v sits at step 2v + 1, so v moves 3 dB a step. Register 7: a 0 bit lets tone / noise through.
   Level: very loud next to the 2A03; a full channel is mixed at twice a full 2A03 square here (Game_Music_Emu: ~3.4×; the real amplifier also distorts when driven hard), so three of them leave headroom. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const LV = new Float32Array(32); for (let i = 1; i < 32; i++) LV[i] = Math.pow(10, -(31 - i) * 1.5 / 20);
const LV_AVG = LV.reduce((a, b) => a + b) / 32;
const K = 2.0 * (95.88 / (8128 / 15 + 100));

class S5B {
  constructor(bus) { this.bus = bus; this.mute = 0; this.lv = new Float32Array(3); this.reset(); }
  reset() {
    this.reg = new Uint8Array(16); this.adr = 0; this.tc = [0, 0, 0]; this.tb = [0, 0, 0];
    this.nc = 0; this.lfsr = 1; this.nb = 0; this.ec = 0; this.es = 0; this.eh = false; this.ehold = false;
    this.next = 0; this.out = 0; this.lv.fill(0);
  }
  per(k) { return Math.max(1, ((this.reg[k * 2 + 1] & 15) << 8) | this.reg[k * 2]); }
  envLevel() {
    const sh = this.reg[13], s = this.es;   // s: 0..31 through the current ramp
    const att = !!(sh & 4);
    if (this.ehold) { const alt = !!(sh & 2), hold = !!(sh & 1); if (!(sh & 8)) return 0; return (att !== (hold && alt)) ? 31 : 0; }
    return att !== this.eh ? s : 31 - s;
  }
  level(k) {
    const r7 = this.reg[7], v = this.reg[8 + k];
    const tone = (r7 >> k & 1) || this.tb[k], noise = (r7 >> (k + 3) & 1) || this.nb;
    if (!(tone && noise)) return 0;
    const L = v & 16 ? this.envLevel() : (v & 15 ? (v & 15) * 2 + 1 : 0);
    return LV[L];
  }
  // the declick's centre (as the MSX's PSG, msx.js AYPSG.mean)
  mean(k) {
    const r7 = this.reg[7], v = this.reg[8 + k], f = (r7 >> k & 1 ? 1 : 0.5) * (r7 >> (k + 3) & 1 ? 1 : 0.5);
    if (!(v & 16)) return f === 1 ? 0 : LV[v & 15 ? (v & 15) * 2 + 1 : 0] * f;
    const sh = this.reg[13]; const rep = !this.ehold && (sh & 8) && !(sh & 1); return rep ? f * LV_AVG : f === 1 ? 0 : f * LV[this.envLevel()];
  }
  emit(t) {
    let o = 0; const m = this.mute;
    for (let k = 0; k < 3; k++) { const L = this.level(k); this.lv[k] = L; if (!(m >> k & 1)) o += this.dc ? L - this.mean(k) : L; }
    o *= K * this.g; if (o !== this.out) { this.bus.add(t, o - this.out); this.out = o; }
  }
  // the generators move every 16 CPU cycles (tone: half-period 16 × P; noise: 32 × P; envelope step: 16 × P)
  run(tEnd) {
    while (this.next < tEnd) {
      const t = this.next; this.next += 16; let ch = false;
      for (let k = 0; k < 3; k++) if (++this.tc[k] >= this.per(k)) { this.tc[k] = 0; this.tb[k] ^= 1; ch = true; }
      this.nh = !this.nh;
      if (this.nh && ++this.nc >= Math.max(1, this.reg[6] & 31)) { this.nc = 0; const b = (this.lfsr ^ (this.lfsr >> 3)) & 1; this.lfsr = (this.lfsr >> 1) | (b << 16); const nb = this.lfsr & 1; if (nb !== this.nb) { this.nb = nb; ch = true; } }
      const ep = Math.max(1, (this.reg[12] << 8) | this.reg[11]);
      if (!this.ehold && ++this.ec >= ep) {
        this.ec = 0; this.es++; ch = true;
        if (this.es > 31) { const sh = this.reg[13]; if (!(sh & 8) || (sh & 1)) { this.ehold = true; this.es = 31; } else { this.es = 0; if (sh & 2) this.eh = !this.eh; } }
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
  write(a, v, t) { if (a === 0xC000) this.adr = v & 15; else if (a === 0xE000) this.setReg(this.adr, v, t); }
  end(len) { this.run(len); this.next -= len; }
}
S5B.prototype.g = 1;
CS.S5B = S5B;
})(typeof globalThis !== 'undefined' ? globalThis : this);
