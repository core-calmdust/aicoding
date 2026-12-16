/* BIT8YTE — the Famicom's own sound (RP2A03): pulse ×2, triangle, noise, DPCM, as the hardware does it.
   Event driven: every channel keeps the CPU-cycle time of its next timer clock, and only clocks that can change the
   output are run (a silent channel's phase is brought up to date by arithmetic when it wakes). The frame counter
   (4/5-step) drives the envelopes, length counters, the triangle's linear counter and the sweeps. Phase reset on a
   $4003/$4007 write, sweep muting, the DMC's sample buffer and its memory reads are all as on nesdev.
   The two groups go through the console's non-linear mixer (95.88/(8128/(p1+p2)+100), 159.79/(1/(t/8227+n/12241+d/22638)+100)).
   Output: steps into a Blip (blip.js), in units where a full-volume pulse is ~0.15. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const LEN = [10, 254, 20, 2, 40, 4, 80, 6, 160, 8, 60, 10, 14, 12, 26, 14, 12, 16, 24, 18, 48, 20, 96, 22, 192, 24, 72, 26, 16, 28, 32, 30];
const DUTY = [[0, 1, 0, 0, 0, 0, 0, 0], [0, 1, 1, 0, 0, 0, 0, 0], [0, 1, 1, 1, 1, 0, 0, 0], [1, 0, 0, 1, 1, 1, 1, 1]];
const DUTYM = [0.125, 0.25, 0.5, 0.75];   // each duty's share of high steps: a sounding pulse's mean level is vol × this
const TRI = []; for (let i = 0; i < 32; i++) TRI.push(i < 16 ? 15 - i : i - 16);
const NOISE = [4, 8, 16, 32, 64, 96, 128, 160, 202, 254, 380, 508, 762, 1016, 2034, 4068];
const DMC = [428, 380, 340, 320, 286, 254, 226, 214, 190, 160, 142, 128, 106, 84, 72, 54];
const FC4 = [7457, 14913, 22371, 29829], FC5 = [7457, 14913, 22371, 29829, 37281];
CS.NOISE_P = NOISE; CS.DMC_RATES = DMC; CS.LENGTHS = LEN;

// a timer that ticks every `per` cycles; next = time of the next tick (block-relative)
function wake(c, t) { if (c.next < t) { const n = Math.floor((t - c.next) / c.per) + 1; c.lazy(n); c.next += n * c.per; } }

class Pulse {
  constructor(second) { this.second = second; this.reset(); }
  reset() {
    this.duty = 0; this.step = 0; this.timer = 0; this.per = 2; this.next = 0; this.en = false;
    this.halt = false; this.cvol = false; this.V = 0; this.len = 0; this.es = false; this.ed = 0; this.decay = 0;
    this.swE = false; this.swP = 0; this.swN = false; this.swS = 0; this.swD = 0; this.swR = false; this.act = false;
  }
  target() { const c = this.timer >> this.swS; return this.swN ? this.timer - c - (this.second ? 0 : 1) : this.timer + c; }
  muted() { return this.timer < 8 || (!this.swN && this.target() > 0x7FF); }
  vol() { return this.cvol ? this.V : this.decay; }
  active() { return this.len > 0 && !this.muted() && this.vol() > 0; }
  level() { return this.len > 0 && !this.muted() && DUTY[this.duty][this.step] ? this.vol() : 0; }
  // the declick's centre, as [its high level, the share of the time it is high] while it sounds (null: silent, level 0)
  mean() { return this.active() ? [this.vol(), DUTYM[this.duty]] : null; }
  clock() { this.step = (this.step + 1) & 7; }
  lazy(n) { this.step = (this.step + n) & 7; }
  setTimer(v) { this.timer = v; this.per = (v + 1) * 2; }
  quarter() { if (this.es) { this.es = false; this.decay = 15; this.ed = this.V; } else if (this.ed === 0) { this.ed = this.V; if (this.decay > 0) this.decay--; else if (this.halt) this.decay = 15; } else this.ed--; }
  half() {
    if (!this.halt && this.len > 0) this.len--;
    if (this.swD === 0 && this.swE && this.swS > 0 && !this.muted()) { const t = this.target(); if (t >= 0) this.setTimer(t); }
    if (this.swD === 0 || this.swR) { this.swD = this.swP; this.swR = false; } else this.swD--;
  }
}
class Triangle {
  constructor() { this.reset(); }
  reset() { this.step = 0; this.timer = 0; this.per = 1; this.next = 0; this.en = false; this.len = 0; this.ctl = false; this.lr = 0; this.lin = 0; this.lrf = false; this.act = false; }
  active() { return this.lin > 0 && this.len > 0 && this.timer >= 2; }
  level() { return this.timer < 2 && this.lin > 0 && this.len > 0 ? 7.5 : TRI[this.step]; }
  clock() { this.step = (this.step + 1) & 31; }
  lazy(n) { if (this.active()) this.step = (this.step + n) & 31; }
  setTimer(v) { this.timer = v; this.per = v + 1; }
  quarter() { if (this.lrf) this.lin = this.lr; else if (this.lin > 0) this.lin--; if (!this.ctl) this.lrf = false; }
  half() { if (!this.ctl && this.len > 0) this.len--; }
}
class Noise {
  constructor() { this.reset(); }
  reset() { this.lfsr = 1; this.mode = false; this.per = 4; this.next = 0; this.en = false; this.len = 0; this.halt = false; this.cvol = false; this.V = 0; this.es = false; this.ed = 0; this.decay = 0; this.act = false; }
  vol() { return this.cvol ? this.V : this.decay; }
  active() { return this.len > 0 && this.vol() > 0; }
  level() { return this.len > 0 && !(this.lfsr & 1) ? this.vol() : 0; }
  mean() { return this.active() ? [this.vol(), 0.5] : null; }
  clock() { const fb = (this.lfsr & 1) ^ ((this.lfsr >> (this.mode ? 6 : 1)) & 1); this.lfsr = (this.lfsr >> 1) | (fb << 14); }
  lazy() {}
  quarter() { Pulse.prototype.quarter.call(this); }
  half() { if (!this.halt && this.len > 0) this.len--; }
}
class Dmc {
  constructor(apu) { this.apu = apu; this.reset(); }
  reset() { this.per = DMC[0]; this.next = 0; this.rate = 0; this.loop = false; this.dac = 0; this.a0 = 0xC000; this.l0 = 1; this.addr = 0xC000; this.left = 0; this.buf = -1; this.shift = 0; this.bits = 8; this.sil = true; this.act = false; }
  active() { return !(this.sil && this.buf < 0 && this.left === 0); }
  level() { return this.dac; }
  fetch() {
    if (this.buf >= 0 || this.left === 0) return;
    this.buf = this.apu.read(this.addr); this.addr = this.addr === 0xFFFF ? 0x8000 : this.addr + 1;
    if (--this.left === 0 && this.loop) { this.addr = this.a0; this.left = this.l0; }
  }
  clock() {
    if (!this.sil) { if (this.shift & 1) { if (this.dac <= 125) this.dac += 2; } else if (this.dac >= 2) this.dac -= 2; }
    this.shift >>= 1;
    if (--this.bits === 0) { this.bits = 8; if (this.buf < 0) this.sil = true; else { this.sil = false; this.shift = this.buf; this.buf = -1; this.fetch(); } }
  }
  lazy() {}
  quarter() {} half() {}
}

class APU {
  // bus: a Blip; read(addr): the cartridge memory the DMC fetches from
  constructor(bus, read) {
    this.bus = bus; this.read = read || (() => 0x55);
    this.p1 = new Pulse(false); this.p2 = new Pulse(true); this.tri = new Triangle(); this.noi = new Noise(); this.dmc = new Dmc(this);
    this.ch = [this.p1, this.p2, this.tri, this.noi, this.dmc];
    this.lv = new Float32Array(5);   // last levels (for scopes)
    this.mute = 0;   // bit per channel: kept out of the mix (solo / mute in the editor)
    this.reset();
  }
  reset() { for (const c of this.ch) c.reset(); this.fcMode = 0; this.fcStep = 0; this.fcNext = FC4[0]; this.fcBase = 0; this.now = 0; this.out = 0; this.lv.fill(0); }
  mixNow() {
    const m = this.mute, L = this.lv;
    const p = (m & 1 ? 0 : L[0]) + (m & 2 ? 0 : L[1]);
    const tnd = (m & 4 ? 0 : L[2]) / 8227 + (m & 8 ? 0 : L[3]) / 12241 + (m & 16 ? 0 : L[4]) / 22638;
    let o = (p > 0 ? 95.88 / (8128 / p + 100) : 0) + (tnd > 0 ? 159.79 / (1 / tnd + 100) : 0);
    if (this.dc) {   // the declick (Renderer.setDeclick): what the pulses and the noise give on average, through the same curves, taken off
      const FP = x => x > 0 ? 95.88 / (8128 / x + 100) : 0, FT = x => x > 0 ? 159.79 / (1 / x + 100) : 0;
      const a = m & 1 ? 0 : this.p1.mean(), b = m & 2 ? 0 : this.p2.mean();   // [high, its share]
      const pa = a ? a[1] : 0, pb = b ? b[1] : 0, ha = a ? a[0] : 0, hb = b ? b[0] : 0;
      o -= pa * pb * FP(ha + hb) + pa * (1 - pb) * FP(ha) + (1 - pa) * pb * FP(hb);
      const nm = m & 8 ? 0 : this.noi.mean();
      if (nm) { const r = (m & 4 ? 0 : L[2]) / 8227 + (m & 16 ? 0 : L[4]) / 22638; o -= nm[1] * (FT(r + nm[0] / 12241) - FT(r)); }   // the noise's share over the triangle and DPCM as they stand
    }
    return o;
  }
  emit(t) {
    for (let i = 0; i < 5; i++) this.lv[i] = this.ch[i].level();
    const o = this.mixNow() * this.g; if (o !== this.out) { this.bus.add(t, o - this.out); this.out = o; }
  }
  refresh(t) { for (const c of this.ch) { const a = c.active(); if (a && !c.act) wake(c, t); c.act = a; } }
  fcTick(t) {
    const seq = this.fcMode ? FC5 : FC4, k = this.fcStep;
    const q = !(this.fcMode && k === 3), h = this.fcMode ? (k === 1 || k === 4) : (k === 1 || k === 3);
    if (q) for (const c of this.ch) c.quarter();
    if (h) for (const c of this.ch) c.half();
    this.fcStep++;
    if (this.fcStep >= seq.length) { this.fcStep = 0; this.fcBase += this.fcMode ? 37282 : 29830; }
    this.fcNext = this.fcBase + seq[this.fcStep];
    this.refresh(t);
  }
  run(tEnd) {
    const C = this.ch;
    for (;;) {
      let tn = this.fcNext, w = null;
      for (let i = 0; i < 5; i++) { const c = C[i]; if (c.act && c.next < tn) { tn = c.next; w = c; } }
      if (tn >= tEnd) break;
      if (w) { w.clock(); w.next += w.per; if (w === this.dmc) { if (!w.active()) w.act = false; } }
      else this.fcTick(tn);
      this.emit(tn);
    }
    this.now = tEnd;
  }
  write(a, v, t) {
    this.run(t);
    const ch = a < 0x4004 ? this.p1 : a < 0x4008 ? this.p2 : null;
    if (ch) {
      wake(ch, t);
      switch (a & 3) {
        case 0: ch.duty = v >> 6; ch.halt = !!(v & 0x20); ch.cvol = !!(v & 0x10); ch.V = v & 15; break;
        case 1: ch.swE = !!(v & 0x80); ch.swP = (v >> 4) & 7; ch.swN = !!(v & 8); ch.swS = v & 7; ch.swR = true; break;
        case 2: ch.setTimer((ch.timer & 0x700) | v); break;
        case 3: ch.setTimer((ch.timer & 0xFF) | ((v & 7) << 8)); if (ch.en) ch.len = LEN[v >> 3]; ch.step = 0; ch.es = true; break;
      }
    } else switch (a) {
      case 0x4008: this.tri.ctl = !!(v & 0x80); this.tri.lr = v & 0x7F; break;
      case 0x400A: wake(this.tri, t); this.tri.setTimer((this.tri.timer & 0x700) | v); break;
      case 0x400B: wake(this.tri, t); this.tri.setTimer((this.tri.timer & 0xFF) | ((v & 7) << 8)); if (this.tri.en) this.tri.len = LEN[v >> 3]; this.tri.lrf = true; break;
      case 0x400C: this.noi.halt = !!(v & 0x20); this.noi.cvol = !!(v & 0x10); this.noi.V = v & 15; break;
      case 0x400E: wake(this.noi, t); this.noi.mode = !!(v & 0x80); this.noi.per = NOISE[v & 15]; break;
      case 0x400F: if (this.noi.en) this.noi.len = LEN[v >> 3]; this.noi.es = true; break;
      case 0x4010: { const d = this.dmc; wake(d, t); d.loop = !!(v & 0x40); d.rate = v & 15; d.per = DMC[v & 15]; break; }
      case 0x4011: this.dmc.dac = v & 0x7F; break;
      case 0x4012: this.dmc.a0 = 0xC000 + v * 64; break;
      case 0x4013: this.dmc.l0 = v * 16 + 1; break;
      case 0x4015: {
        const C = [this.p1, this.p2, this.tri, this.noi];
        C.forEach((c, i) => { c.en = !!(v & (1 << i)); if (!c.en) c.len = 0; });
        const d = this.dmc;
        if (!(v & 16)) d.left = 0;
        else if (d.left === 0) { wake(d, t); d.addr = d.a0; d.left = d.l0; d.fetch(); }
        break;
      }
      case 0x4017: this.fcMode = v & 0x80 ? 1 : 0; this.fcStep = 0; this.fcBase = t; this.fcNext = t + (this.fcMode ? FC5 : FC4)[0];
        if (this.fcMode) { for (const c of this.ch) { c.quarter(); c.half(); } }
        break;
    }
    this.refresh(t); this.emit(t);
  }
  end(len) {   // the block is over: times move back by its length
    this.run(len);
    for (const c of this.ch) c.next -= len;
    this.fcNext -= len; this.fcBase -= len; this.now = 0;
  }
}
APU.prototype.g = 1;   // the bus fader's gain (Renderer.setBus)
CS.APU = APU; CS.APU_Pulse = Pulse; CS.APU_wake = wake;
})(typeof globalThis !== 'undefined' ? globalThis : this);
