/* BIT8YTE — the handheld's sound (GB, the DMG's APU), written for this project from the hardware's documented
   behaviour (Pan Docs): two pulses (the first with a frequency sweep), a 32-step 4-bit wave, a noise LFSR (15 or 7
   bits), each with its length counter, the pulses and noise with a volume envelope, all stepped by the 512 Hz frame
   sequencer. Each channel's 4-bit output goes through its DAC (0-15 → +1 … -1, 0 when the DAC is off) to the left
   and / or right side (NR51), times the master volume (NR50). Clocked at 4194304 Hz; event driven like apu.js: every
   channel keeps the cycle of its next timer tick, and the output is stepped into two Blips (left, right) only when
   it changes. Registers at their addresses $FF10-$FF3F. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const CLOCK = 4194304;
CS.GB_CLOCK = CLOCK;
const DUTY = [[0, 0, 0, 0, 0, 0, 0, 1], [1, 0, 0, 0, 0, 0, 0, 1], [1, 0, 0, 0, 0, 1, 1, 1], [0, 1, 1, 1, 1, 1, 1, 0]];
const DUTYM = [1 / 8, 2 / 8, 4 / 8, 6 / 8];
const NDIV = [8, 16, 32, 48, 64, 80, 96, 112];
const FS = 8192;   // the frame sequencer's step (512 Hz)
const GAIN = 0.075;   // one channel at full swing ≈ the Famicom's pulse at full volume

class Chan {
  constructor(k) { this.k = k; this.reset(); }   // k: 0, 1 pulses · 2 wave · 3 noise
  reset() {
    this.en = false; this.dac = false; this.per = 8192; this.next = 0; this.step = 0; this.x = 0; this.duty = 0;
    this.len = 0; this.lenOn = false; this.vol = 0; this.env0 = 0; this.envUp = false; this.pace = 0; this.envT = 0;
    this.lfsr = 0x7FFF; this.short = false; this.stopped = false; this.shift = 4; this.samp = 0;
    this.swPace = 0; this.swDown = false; this.swStep = 0; this.swT = 0; this.swOn = false; this.shadow = 0;
  }
  setPer() {
    if (this.k < 2) this.per = (2048 - this.x) * 4;
    else if (this.k === 2) this.per = (2048 - this.x) * 2;
  }
}

class GBAPU {
  // busL, busR: Blips at CLOCK
  constructor(busL, busR) {
    this.L = busL; this.R = busR; this.ch = [new Chan(0), new Chan(1), new Chan(2), new Chan(3)];
    this.wave = new Uint8Array(16); this.mute = 0; this.reset();
  }
  reset() {
    for (const c of this.ch) c.reset();
    this.on = false; this.nr50 = 0x77; this.nr51 = 0xFF; this.fsNext = FS; this.fsStep = 0; this.outL = 0; this.outR = 0;
    this.lv = new Int8Array(4); for (let i = 0; i < 16; i++) this.wave[i] = i & 1 ? 0x00 : 0xFF; this.next = 0; this.wmS = -1;
  }
  // the channel's 4-bit output now
  digital(c) {
    if (!c.en) return 0;
    if (c.k < 2) return DUTY[c.duty][c.step] ? c.vol : 0;
    if (c.k === 2) return c.samp >> c.shift;
    return c.lfsr & 1 ? 0 : c.vol;
  }
  /* the declick's centre: a channel's 4-bit output averaged over its cycle while it sounds (the pulse's duty, the wave's
     32 steps, the noise half the time); stopped, its output now, so a DAC left on with the channel quiet adds nothing */
  dmean(c) {
    if (!c.en) return this.digital(c);
    if (c.k < 2) return c.vol * DUTYM[c.duty];
    if (c.k === 3) return c.stopped ? this.digital(c) : c.vol / 2;   // (a clock past 13 stands: its level now)
    if (this.wmS !== c.shift) { let m = 0; for (let j = 0; j < 16; j++) m += (this.wave[j] >> 4 >> c.shift) + ((this.wave[j] & 15) >> c.shift); this.wmS = c.shift; this.wmV = m / 32; }
    return this.wmV;
  }
  emit(t) {
    let l = 0, r = 0; const m = this.mute, s = this.nr51;
    for (let i = 0; i < 4; i++) {
      const c = this.ch[i]; if (!c.dac || (m >> i) & 1) continue;
      const a = (this.dc ? this.dmean(c) - this.digital(c) : 7.5 - this.digital(c)) / 7.5;
      if (s & (0x10 << i)) l += a; if (s & (1 << i)) r += a;
    }
    l *= GAIN * (((this.nr50 >> 4) & 7) + 1) / 8; r *= GAIN * ((this.nr50 & 7) + 1) / 8;
    l *= this.g; r *= this.g;   // the bus fader
    if (l !== this.outL) { this.L.add(t, l - this.outL); this.outL = l; }
    if (r !== this.outR) { this.R.add(t, r - this.outR); this.outR = r; }
  }
  // a timer tick of one channel
  clock(c) {
    if (c.k < 2) c.step = (c.step + 1) & 7;
    else if (c.k === 2) { c.step = (c.step + 1) & 31; const b = this.wave[c.step >> 1]; c.samp = c.step & 1 ? b & 15 : b >> 4; }
    else { const fb = (c.lfsr ^ (c.lfsr >> 1)) & 1; c.lfsr = (c.lfsr >> 1) | (fb << 14); if (c.short) c.lfsr = (c.lfsr & ~0x40) | (fb << 6); }
  }
  ticking(c) { return c.en && !(c.k === 3 && c.stopped); }
  sweepCalc(c) { const d = c.shadow >> c.swStep, n = c.swDown ? c.shadow - d : c.shadow + d; if (n > 2047) c.en = false; return n; }
  fsTick() {
    const k = this.fsStep;
    if (!(k & 1)) for (const c of this.ch) if (c.lenOn && c.len > 0 && --c.len === 0) c.en = false;   // 256 Hz
    if (k === 2 || k === 6) {   // 128 Hz: the first pulse's sweep
      const c = this.ch[0];
      if (c.swT > 0 && --c.swT === 0) {
        c.swT = c.swPace || 8;
        if (c.swOn && c.swPace) { const n = this.sweepCalc(c); if (n <= 2047 && c.swStep) { c.shadow = n; c.x = n; c.setPer(); this.sweepCalc(c); } }
      }
    }
    if (k === 7) for (const c of this.ch) {   // 64 Hz: the envelopes
      if (c.k === 2 || !c.pace) continue;
      if (c.envT > 0 && --c.envT === 0) { c.envT = c.pace; if (c.envUp && c.vol < 15) c.vol++; else if (!c.envUp && c.vol > 0) c.vol--; }
    }
    this.fsStep = (k + 1) & 7;
  }
  run(tEnd) {
    const C = this.ch;
    for (;;) {
      let tn = this.fsNext, w = null;
      for (let i = 0; i < 4; i++) { const c = C[i]; if (this.ticking(c) && c.next < tn) { tn = c.next; w = c; } }
      if (tn >= tEnd) break;
      if (w) { this.clock(w); w.next += w.per; } else { this.fsTick(); this.fsNext += FS; }
      this.emit(tn);
    }
  }
  trigger(c, t) {
    c.en = c.dac;
    if (c.len === 0) c.len = c.k === 2 ? 256 : 64;
    c.next = t + c.per;
    if (c.k === 2) { c.step = 0; c.samp = this.wave[0] >> 4; }
    else { c.vol = c.env0; c.envT = c.pace; }
    if (c.k === 3) c.lfsr = 0x7FFF;
    if (c.k === 0) { c.shadow = c.x; c.swT = c.swPace || 8; c.swOn = !!(c.swPace || c.swStep); if (c.swStep) this.sweepCalc(c); }
  }
  write(a, v, t) {
    if (a < 0xFF10 || a > 0xFF3F) return;
    this.run(t);
    const r = a - 0xFF10;
    if (a >= 0xFF30 && a <= 0xFF3F) { this.wave[a - 0xFF30] = v; this.wmS = -1; this.emit(t); return; }
    if (a === 0xFF26) {
      const on = !!(v & 0x80);
      if (!on && this.on) { for (const c of this.ch) c.reset(); this.nr50 = 0; this.nr51 = 0; }
      if (on && !this.on) { this.fsStep = 0; this.fsNext = t + FS; }
      this.on = on; this.emit(t); return;
    }
    if (!this.on || r < 0 || r > 0x15) return;
    const k = r < 5 ? 0 : r < 10 ? 1 : r < 15 ? 2 : r < 20 ? 3 : -1, c = k >= 0 ? this.ch[k] : null;
    if (c) {
      const j = r - k * 5;
      if (c.k === 3 && j === 3) {   // NR43: the clock (it takes effect from the next tick)
        const s = v >> 4, d = NDIV[v & 7]; c.short = !!(v & 8); c.stopped = s >= 14; c.per = d << s;
        if (c.next > t + c.per) c.next = t + c.per;
      } else if (j === 0) {
        if (c.k === 0) { c.swPace = (v >> 4) & 7; c.swDown = !!(v & 8); c.swStep = v & 7; }
        else if (c.k === 2) { c.dac = !!(v & 0x80); if (!c.dac) c.en = false; }
      } else if (j === 1) {
        if (c.k < 2) { c.duty = v >> 6; c.len = 64 - (v & 63); } else if (c.k === 2) c.len = 256 - v; else c.len = 64 - (v & 63);
      } else if (j === 2) {
        if (c.k === 2) c.shift = [4, 0, 1, 2][(v >> 5) & 3];
        else { c.env0 = v >> 4; c.envUp = !!(v & 8); c.pace = v & 7; c.dac = (v & 0xF8) !== 0; if (!c.dac) c.en = false; }
      } else if (j === 3) { c.x = (c.x & 0x700) | v; c.setPer(); }
      else if (j === 4) {
        if (c.k < 3) { c.x = (c.x & 0xFF) | ((v & 7) << 8); c.setPer(); }
        c.lenOn = !!(v & 0x40);
        if (v & 0x80) this.trigger(c, t);
      }
    } else if (a === 0xFF24) this.nr50 = v;
    else if (a === 0xFF25) this.nr51 = v;
    this.emit(t);
  }
  end(len) {   // the block is over: times move back by its length
    this.run(len);
    for (const c of this.ch) { if (this.ticking(c)) c.next -= len; else c.next = Math.max(0, c.next - len); }
    this.fsNext -= len;
  }
}
GBAPU.prototype.g = 1;
CS.GBAPU = GBAPU;
})(typeof globalThis !== 'undefined' ? globalThis : this);
