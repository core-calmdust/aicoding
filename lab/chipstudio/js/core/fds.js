/* BIT8YTE — the Famicom Disk System's sound: one 64-step, 6-bit wavetable voice with a frequency modulator
   (a 64-step table of 3-bit deltas that walks a 7-bit signed counter), volume and modulation envelopes, master
   volume, and the console's RC low-pass (~2 kHz, applied by render.js to this chip's own Blip).
   The unit is clocked every 16 CPU cycles: the wave accumulator adds the (modulated) pitch and steps the table every
   4096; f = CPU × pitch / 2^22. The pitch modulation is the hardware's integer formula as nesdev documents it.
   Level: at full volume the FDS swings ~2.4× a full 2A03 square (nesdev). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const MVOL = [30, 20, 15, 12];        // ÷30: 1, 2/3, 2/4, 2/5
const MODD = [0, 1, 2, 4, 0, -4, -2, -1];
const K = 2.4 * (95.88 / (8128 / 15 + 100)) / (63 * 32 * 30);
CS.FDS_MODD = MODD;

class FDS {
  constructor(bus) { this.bus = bus; this.mute = 0; this.lv = new Float32Array(1); this.reset(); }
  reset() {
    this.wave = new Uint8Array(64); this.wm = null; this.mtab = new Uint8Array(32); this.mw = 0;
    this.pitch = 0; this.halt = true; this.envOff = false; this.wacc = 0; this.wpos = 0;
    this.vDirect = true; this.vUp = false; this.vSpd = 0; this.vGain = 0; this.vT = 0;
    this.mDirect = true; this.mUp = false; this.mSpd = 0; this.mGain = 0; this.mT = 0;
    this.cnt = 0; this.mf = 0; this.mHalt = true; this.macc = 0; this.mpos = 0;
    this.wren = false; this.mvol = 0; this.espd = 0xE8; this.next = 0; this.out = 0; this.hold = 0;
  }
  // the modulated pitch (nesdev, "FDS audio": frequency modulation)
  modPitch() {
    if (this.mGain === 0) return this.pitch;
    const c = this.cnt >= 64 ? this.cnt - 128 : this.cnt;
    let t = c * this.mGain; const r = t & 15; t >>= 4;
    if (r > 0 && !(t & 0x80)) t += c < 0 ? -1 : 2;
    if (t >= 192) t -= 256; else if (t < -64) t += 256;
    t = this.pitch * t; const r2 = t & 0x3F; t >>= 6; if (r2 >= 32) t += 1;
    return Math.max(0, this.pitch + t);
  }
  envTick() {
    const per = 8 * (this.espd + 1);
    if (!this.envOff && this.espd) {
      if (!this.vDirect && --this.vT <= 0) { this.vT = per * (this.vSpd + 1) / 16; if (this.vUp) { if (this.vGain < 32) this.vGain++; } else if (this.vGain > 0) this.vGain--; }
      if (!this.mDirect && --this.mT <= 0) { this.mT = per * (this.mSpd + 1) / 16; if (this.mUp) { if (this.mGain < 32) this.mGain++; } else if (this.mGain > 0) this.mGain--; }
    }
  }
  level() {
    if (this.wren) return this.hold;
    const g = Math.min(32, this.vGain);
    return this.wave[this.wpos] * g * MVOL[this.mvol];
  }
  // the declick's centre: the wave's average at the volume while it plays; halted or being written, its level now
  mean(L) {
    if (this.wren || this.halt || !this.pitch) return L;
    if (this.wm == null) { let m = 0; for (let j = 0; j < 64; j++) m += this.wave[j]; this.wm = m / 64; }
    return this.wm * Math.min(32, this.vGain) * MVOL[this.mvol];
  }
  emit(t) {
    const L = this.level(); this.hold = L; this.lv[0] = L / (63 * 32 * 30);
    const o = this.mute & 1 ? 0 : (this.dc ? L - this.mean(L) : L) * K * this.g;
    if (o !== this.out) { this.bus.add(t, o - this.out); this.out = o; }
  }
  run(tEnd) {
    while (this.next < tEnd) {
      const t = this.next; this.next += 16;
      this.envTick();
      if (!this.mHalt && this.mf) {
        this.macc += this.mf;
        while (this.macc >= 4096) { this.macc -= 4096; const d = this.mtab[this.mpos >> 1]; this.mpos = (this.mpos + 1) & 63; this.cnt = d === 4 ? 0 : (this.cnt + MODD[d]) & 0x7F; }
      }
      if (this.halt || this.wren) continue;
      const p = this.modPitch(); if (!p) continue;
      this.wacc += p; let moved = false;
      while (this.wacc >= 4096) { this.wacc -= 4096; this.wpos = (this.wpos + 1) & 63; moved = true; }
      if (moved || this.vGain !== this.lastG) { this.lastG = this.vGain; this.emit(t); }
    }
  }
  write(a, v, t) {
    this.run(t);
    if (a >= 0x4040 && a <= 0x407F) { if (this.wren) { this.wave[a - 0x4040] = v & 63; this.wm = null; } return; }
    const per = 8 * (this.espd + 1);
    switch (a) {
      case 0x4080: this.vDirect = !!(v & 0x80); this.vUp = !!(v & 0x40); this.vSpd = v & 63; if (this.vDirect) this.vGain = v & 63; this.vT = per * (this.vSpd + 1) / 16; break;
      case 0x4082: this.pitch = (this.pitch & 0xF00) | v; break;
      case 0x4083: this.pitch = (this.pitch & 0xFF) | ((v & 15) << 8); this.halt = !!(v & 0x80); this.envOff = !!(v & 0x40); if (this.halt) { this.wacc = 0; this.wpos = 0; } break;
      case 0x4084: this.mDirect = !!(v & 0x80); this.mUp = !!(v & 0x40); this.mSpd = v & 63; if (this.mDirect) this.mGain = v & 63; this.mT = per * (this.mSpd + 1) / 16; break;
      case 0x4085: this.cnt = v & 0x7F; break;
      case 0x4086: this.mf = (this.mf & 0xF00) | v; break;
      case 0x4087: this.mf = (this.mf & 0xFF) | ((v & 15) << 8); this.mHalt = !!(v & 0x80); if (this.mHalt) this.macc = 0; break;
      case 0x4088: if (this.mHalt) { this.mtab[this.mw] = v & 7; this.mw = (this.mw + 1) & 31; this.mpos = (this.mw * 2) & 63; } break;
      case 0x4089: this.wren = !!(v & 0x80); this.mvol = v & 3; break;
      case 0x408A: this.espd = v; break;
    }
    this.emit(t);
  }
  end(len) { this.run(len); this.next -= len; }
}
FDS.prototype.g = 1;   // the bus fader's gain (Renderer.setBus)
CS.FDS = FDS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
