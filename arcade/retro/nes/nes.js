/* RETRO PLAYER — Famicom / NES core (CALMDUST, written from scratch for this site).
   CPU 2A03 (6502 with every official and the stable unofficial opcodes, cycle-stepped: every bus access
   advances the PPU three dots and the APU one cycle), PPU 2C02 (dot-based background pipeline, per-line
   sprite evaluation, sprite-0 hit, odd-frame skip), APU (2 pulses, triangle, noise, DMC with DMA, frame
   counter and IRQs) and cartridge mappers 0/1/2/3/4/7 and VRC6 (24/26, with its 2 pulses + sawtooth and
   its scanline/cycle IRQ). Output: 256×240 RGBA frame + mono samples at the host rate.
   No code from other emulators: written from the hardware documentation (nesdev wiki).                    */
(function (root) {
  'use strict';

  // ---------- palette: synthesised from the 2C02's NTSC signal (YIQ) ----------
  function makePalette() {
    // the composite levels of the 2C02 (low/high for luma rows 0-3), normalised black=0 white=1
    const lo = [0.228, 0.312, 0.552, 0.880], hi = [0.616, 0.840, 1.100, 1.100];
    const black = 0.312, white = 1.100;
    const out = new Uint32Array(64 * 8);
    for (let emph = 0; emph < 8; emph++) {
      for (let p = 0; p < 64; p++) {
        const hue = p & 15, lum = (p >> 4) & 3;
        let y = 0, i = 0, q = 0;
        // integrate the 12-phase square wave like a TV decoder would
        for (let ph = 0; ph < 12; ph++) {
          const inColor = (h) => (h + ph) % 12 < 6;
          let v;
          if (hue === 0) v = hi[lum]; else if (hue === 13) v = lo[lum]; else if (hue > 13) v = black;
          else v = inColor(hue) ? hi[lum] : lo[lum];
          // colour emphasis attenuates the signal during the matching phases
          if (emph && hue < 14) {
            const att = ((emph & 1) && inColor(4)) || ((emph & 2) && inColor(0)) || ((emph & 4) && inColor(8));
            if (att) v *= 0.746;
          }
          v = (v - black) / (white - black);
          y += v / 12;
          const a = Math.PI * (ph + 1.0 - 3.0) / 6 + Math.PI; // reference phase: hue 1 decodes as blue, 6 as red, 10 as green
          i += v * Math.cos(a) / 12 * 2;
          q += v * Math.sin(a) / 12 * 2;
        }
        const sat = 0.95;
        i *= sat; q *= sat;
        const g = (c) => { c = Math.max(0, Math.min(1, c)); return Math.round(255 * Math.pow(c, 2.2 / 2.2)); };
        let r = y + 0.956 * i + 0.621 * q, gg = y - 0.272 * i - 0.647 * q, b = y - 1.106 * i + 1.703 * q;
        out[emph * 64 + p] = (255 << 24) | (g(b) << 16) | (g(gg) << 8) | g(r);
      }
    }
    return out;
  }

  // ---------- cartridge ----------
  function parseINES(bytes) {
    if (bytes[0] !== 0x4E || bytes[1] !== 0x45 || bytes[2] !== 0x53 || bytes[3] !== 0x1A) throw new Error('not an iNES file');
    const prgBanks = bytes[4], chrBanks = bytes[5], f6 = bytes[6], f7 = bytes[7];
    const nes2 = (f7 & 0x0C) === 0x08;
    let mapper = (f6 >> 4) | (f7 & 0xF0);
    if (nes2) mapper |= (bytes[8] & 0x0F) << 8;
    let off = 16 + ((f6 & 4) ? 512 : 0);
    let prgSize = prgBanks * 16384, chrSize = chrBanks * 8192;
    if (nes2) { prgSize = (((bytes[9] & 0x0F) << 8) | prgBanks) * 16384; chrSize = (((bytes[9] >> 4) << 8) | chrBanks) * 8192; }
    const prg = bytes.slice(off, off + prgSize); off += prgSize;
    const chr = chrSize ? bytes.slice(off, off + chrSize) : new Uint8Array(8192);
    return { mapper, prg, chr, chrRam: chrSize === 0, battery: !!(f6 & 2), fourScreen: !!(f6 & 8), vertical: !!(f6 & 1) };
  }

  // mirroring helpers: return the 1KB CIRAM page (0/1) for nametable n (0..3)
  const MIR = { H: [0, 0, 1, 1], V: [0, 1, 0, 1], A: [0, 0, 0, 0], B: [1, 1, 1, 1] };

  function makeMapper(nes, cart) {
    const prg = cart.prg, chr = cart.chr, prgN8 = prg.length >> 13, chrN1 = chr.length >> 10;
    const m = {
      prgMap: new Int32Array(4),   // 8KB banks for $8000/$A000/$C000/$E000 (byte offsets)
      chrMap: new Int32Array(8),   // 1KB banks (byte offsets)
      mir: cart.vertical ? MIR.V : MIR.H,
      ram: new Uint8Array(8192), ramOn: true,
      irq: false,
      read(a) { return prg[this.prgMap[(a >> 13) & 3] + (a & 0x1FFF)]; },
      write() {},
      chrRead(a) { return chr[this.chrMap[a >> 10] + (a & 0x3FF)]; },
      chrWrite(a, v) { if (cart.chrRam) chr[this.chrMap[a >> 10] + (a & 0x3FF)] = v; },
      cpuClock: null, ppuLine: null, audio: null,
      setPrg8(slot, bank) { bank %= prgN8; if (bank < 0) bank += prgN8; this.prgMap[slot] = bank << 13; },
      setPrg16(slot, bank) { this.setPrg8(slot * 2, bank * 2); this.setPrg8(slot * 2 + 1, bank * 2 + 1); },
      setPrg32(bank) { for (let i = 0; i < 4; i++) this.setPrg8(i, bank * 4 + i); },
      setChr1(slot, bank) { bank %= chrN1; if (bank < 0) bank += chrN1; this.chrMap[slot] = bank << 10; },
      setChr2(slot, bank) { this.setChr1(slot * 2, bank * 2); this.setChr1(slot * 2 + 1, bank * 2 + 1); },
      setChr4(slot, bank) { for (let i = 0; i < 4; i++) this.setChr1(slot * 4 + i, bank * 4 + i); },
      setChr8(bank) { for (let i = 0; i < 8; i++) this.setChr1(i, bank * 8 + i); },
      saveState() { return {}; }, loadState() {},
    };
    m.setPrg32(0); m.setPrg8(2, -2); m.setPrg8(3, -1); m.setPrg16(0, 0); m.setChr8(0);
    if (prgN8 <= 2) { m.setPrg16(0, 0); m.setPrg16(1, 0); } else if (prgN8 === 4) m.setPrg32(0);
    const id = cart.mapper;
    if (id === 0) {
      /* NROM */
    } else if (id === 2) {
      m.setPrg16(0, 0); m.setPrg16(1, -1);
      m.write = function (a, v) { this.setPrg16(0, v); };
    } else if (id === 3) {
      m.write = function (a, v) { this.setChr8(v & 3); };
    } else if (id === 7) {
      m.setPrg32(0); m.mir = MIR.A;
      m.write = function (a, v) { this.setPrg32(v & 7); this.mir = (v & 0x10) ? MIR.B : MIR.A; };
    } else if (id === 1) {
      const s = { sh: 0x10, ctrl: 0x0C, c0: 0, c1: 0, p: 0, lastW: -9 };
      const apply = () => {
        const c = s.ctrl; m.mir = [MIR.A, MIR.B, MIR.V, MIR.H][c & 3];
        if (c & 0x10) { m.setChr4(0, s.c0); m.setChr4(1, s.c1); } else { m.setChr4(0, s.c0 & ~1); m.setChr4(1, s.c0 | 1); }
        const pm = (c >> 2) & 3, p = s.p & 15;
        if (pm < 2) { m.setPrg16(0, p & ~1); m.setPrg16(1, p | 1); }
        else if (pm === 2) { m.setPrg16(0, 0); m.setPrg16(1, p); }
        else { m.setPrg16(0, p); m.setPrg16(1, -1); }
        m.ramOn = !(s.p & 0x10);
      };
      apply();
      m.write = function (a, v) {
        if (nes.cpu.cycles - s.lastW < 2) { s.lastW = nes.cpu.cycles; return; } // consecutive-cycle writes are ignored
        s.lastW = nes.cpu.cycles;
        if (v & 0x80) { s.sh = 0x10; s.ctrl |= 0x0C; apply(); return; }
        const done = s.sh & 1; s.sh = (s.sh >> 1) | ((v & 1) << 4);
        if (done) {
          const r = (a >> 13) & 3, val = s.sh; s.sh = 0x10;
          if (r === 0) s.ctrl = val; else if (r === 1) s.c0 = val; else if (r === 2) s.c1 = val; else s.p = val;
          apply();
        }
      };
      m.saveState = () => Object.assign({}, s); m.loadState = (o) => { Object.assign(s, o); apply(); };
    } else if (id === 4) {
      const s = { sel: 0, r: [0, 2, 4, 5, 6, 7, 0, 1], latch: 0, cnt: 0, reload: false, en: false };
      const apply = () => {
        const inv = (s.sel & 0x80) ? 4 : 0;
        m.setChr1(0 ^ inv, s.r[0] & ~1); m.setChr1(1 ^ inv, s.r[0] | 1);
        m.setChr1(2 ^ inv, s.r[1] & ~1); m.setChr1(3 ^ inv, s.r[1] | 1);
        m.setChr1(4 ^ inv, s.r[2]); m.setChr1(5 ^ inv, s.r[3]); m.setChr1(6 ^ inv, s.r[4]); m.setChr1(7 ^ inv, s.r[5]);
        if (s.sel & 0x40) { m.setPrg8(0, -2); m.setPrg8(2, s.r[6]); } else { m.setPrg8(0, s.r[6]); m.setPrg8(2, -2); }
        m.setPrg8(1, s.r[7]); m.setPrg8(3, -1);
      };
      apply();
      m.write = function (a, v) {
        const odd = a & 1;
        if (a < 0xA000) { if (odd) s.r[s.sel & 7] = v; else s.sel = v; apply(); }
        else if (a < 0xC000) { if (!odd) { if (!cart.fourScreen) m.mir = (v & 1) ? MIR.H : MIR.V; } else m.ramOn = !!(v & 0x80); }
        else if (a < 0xE000) { if (odd) { s.cnt = 0; s.reload = true; } else s.latch = v; }
        else { if (odd) s.en = true; else { s.en = false; m.irq = false; } }
      };
      // approximation of the A12 rise: once per rendered line, near dot 260
      m.ppuLine = function () {
        if (s.cnt === 0 || s.reload) { s.cnt = s.latch; s.reload = false; } else s.cnt--;
        if (s.cnt === 0 && s.en) m.irq = true;
      };
      m.saveState = () => JSON.parse(JSON.stringify(s)); m.loadState = (o) => { Object.assign(s, o); apply(); };
    } else if (id === 24 || id === 26) {
      makeVRC6(nes, m, id === 26);
    } else {
      throw new Error('mapper ' + id + ' is not supported');
    }
    if (cart.fourScreen) m.mir = null;
    return m;
  }

  // ---------- Konami VRC6 ----------
  function makeVRC6(nes, m, swap) {
    const s = {
      chr: [0, 0, 0, 0, 0, 0, 0, 0], ppuMode: 0, prg16: 0, prg8: 0,
      irqLatch: 0, irqCnt: 0, irqEnA: false, irqEn: false, irqCycle: false, presc: 341,
    };
    const A = new VRC6Audio();
    m.audio = A;
    m.ramOn = false;
    const apply = () => {
      m.setPrg16(0, s.prg16); m.setPrg8(2, s.prg8); m.setPrg8(3, -1);
      const mode = s.ppuMode & 3, r = s.chr;
      if (mode === 0) { for (let i = 0; i < 8; i++) m.setChr1(i, r[i]); }
      else if (mode === 1) { for (let i = 0; i < 4; i++) { m.setChr1(i * 2, r[i] & ~1); m.setChr1(i * 2 + 1, r[i] | 1); } }
      else { for (let i = 0; i < 4; i++) m.setChr1(i, r[i]); m.setChr1(4, r[4] & ~1); m.setChr1(5, r[4] | 1); m.setChr1(6, r[5] & ~1); m.setChr1(7, r[5] | 1); }
      const mb = (s.ppuMode >> 2) & 3;
      m.mir = [MIR.V, MIR.H, MIR.A, MIR.B][mb];
      m.ramOn = !!(s.ppuMode & 0x80);
    };
    apply();
    m.write = function (a, v) {
      let lo = a & 3;
      if (swap) lo = ((lo & 1) << 1) | ((lo & 2) >> 1);
      const reg = (a & 0xF000) | lo;
      switch (reg & 0xF000) {
        case 0x8000: s.prg16 = v & 0x0F; apply(); break;
        case 0x9000: case 0xA000: case 0xB000:
          if (reg === 0xB003) { s.ppuMode = v; apply(); } else A.write(reg, v);
          break;
        case 0xC000: s.prg8 = v & 0x1F; apply(); break;
        case 0xD000: s.chr[lo] = v; apply(); break;
        case 0xE000: s.chr[4 + lo] = v; apply(); break;
        case 0xF000:
          if (lo === 0) s.irqLatch = v;
          else if (lo === 1) {
            s.irqEnA = !!(v & 1); s.irqEn = !!(v & 2); s.irqCycle = !!(v & 4);
            if (s.irqEn) { s.irqCnt = s.irqLatch; s.presc = 341; }
            m.irq = false;
          } else if (lo === 2) { m.irq = false; s.irqEn = s.irqEnA; }
          break;
      }
    };
    const clockCounter = () => {
      if (s.irqCnt === 0xFF) { s.irqCnt = s.irqLatch; m.irq = true; } else s.irqCnt++;
    };
    m.cpuClock = function () {
      A.clock();
      if (!s.irqEn) return;
      if (s.irqCycle) { clockCounter(); return; }
      s.presc -= 3;
      if (s.presc <= 0) { s.presc += 341; clockCounter(); }
    };
    m.saveState = () => ({ s: JSON.parse(JSON.stringify(s)), a: A.save() });
    m.loadState = (o) => { Object.assign(s, o.s); A.load(o.a); apply(); };
  }

  function VRC6Audio() {
    this.p = [0, 1].map(() => ({ vol: 0, duty: 0, mode: false, per: 0, en: false, t: 0, step: 15 }));
    this.s = { rate: 0, per: 0, en: false, t: 0, step: 0, acc: 0 };
    this.halt = false; this.shift = 0;
  }
  VRC6Audio.prototype.write = function (reg, v) {
    const ch = reg >> 12;
    if (reg === 0x9003) { this.halt = !!(v & 1); this.shift = (v & 4) ? 8 : (v & 2) ? 4 : 0; return; }
    if (ch === 9 || ch === 10) {
      const p = this.p[ch - 9], r = reg & 3;
      if (r === 0) { p.vol = v & 15; p.duty = (v >> 4) & 7; p.mode = !!(v & 0x80); }
      else if (r === 1) p.per = (p.per & 0xF00) | v;
      else if (r === 2) { p.per = (p.per & 0xFF) | ((v & 15) << 8); p.en = !!(v & 0x80); if (!p.en) p.step = 15; }
    } else if (ch === 11) {
      const s = this.s, r = reg & 3;
      if (r === 0) s.rate = v & 0x3F;
      else if (r === 1) s.per = (s.per & 0xF00) | v;
      else if (r === 2) { s.per = (s.per & 0xFF) | ((v & 15) << 8); s.en = !!(v & 0x80); if (!s.en) { s.acc = 0; s.step = 0; } }
    }
  };
  VRC6Audio.prototype.clock = function () {
    if (this.halt) return;
    const sh = this.shift;
    for (let i = 0; i < 2; i++) {
      const p = this.p[i];
      if (!p.en) continue;
      if (--p.t < 0) { p.t = p.per >> sh; p.step = (p.step - 1) & 15; }
    }
    const s = this.s;
    if (s.en && --s.t < 0) {
      s.t = s.per >> sh;
      s.step++;
      if (s.step >= 14) { s.step = 0; s.acc = 0; } else if (!(s.step & 1)) s.acc = (s.acc + s.rate) & 0xFF;
    }
  };
  VRC6Audio.prototype.out = function () {
    let o = 0;
    for (let i = 0; i < 2; i++) {
      const p = this.p[i];
      if (p.en && (p.mode || p.step <= p.duty)) o += p.vol;
    }
    const sw = this.s.en ? (this.s.acc >> 3) : 0;
    // same balance as the site's VRC6 synth (bitbox/js/chip-worklet.js)
    return o * 0.00752 + sw * 0.00752 * 0.5;
  };
  VRC6Audio.prototype.save = function () { return JSON.parse(JSON.stringify({ p: this.p, s: this.s, h: this.halt, sh: this.shift })); };
  VRC6Audio.prototype.load = function (o) { this.p = o.p; this.s = o.s; this.halt = o.h; this.shift = o.sh; };

  // ---------- APU ----------
  const LEN = [10, 254, 20, 2, 40, 4, 80, 6, 160, 8, 60, 10, 14, 12, 26, 14, 12, 16, 24, 18, 48, 20, 96, 22, 192, 24, 72, 26, 16, 28, 32, 30];
  const DUTY = [[0, 1, 0, 0, 0, 0, 0, 0], [0, 1, 1, 0, 0, 0, 0, 0], [0, 1, 1, 1, 1, 0, 0, 0], [1, 0, 0, 1, 1, 1, 1, 1]];
  const TRI = [15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
  const NOISE_P = [4, 8, 16, 32, 64, 96, 128, 160, 202, 254, 380, 508, 762, 1016, 2034, 4068];
  const DMC_P = [428, 380, 340, 320, 286, 254, 226, 214, 190, 160, 142, 128, 106, 84, 72, 54];
  const PULSE_T = new Float32Array(31), TND_T = new Float32Array(203);
  for (let i = 1; i < 31; i++) PULSE_T[i] = 95.52 / (8128 / i + 100);
  for (let i = 1; i < 203; i++) TND_T[i] = 163.67 / (24329 / i + 100);

  function Pulse(second) {
    this.second = second; this.en = false; this.duty = 0; this.halt = false; this.cv = false; this.vol = 0;
    this.len = 0; this.per = 0; this.t = 0; this.seq = 0;
    this.envStart = false; this.envDiv = 0; this.envDecay = 0;
    this.swEn = false; this.swP = 0; this.swNeg = false; this.swSh = 0; this.swDiv = 0; this.swReload = false;
  }
  Pulse.prototype.target = function () {
    const c = this.per >> this.swSh;
    return this.swNeg ? this.per - c - (this.second ? 0 : 1) : this.per + c;
  };
  Pulse.prototype.muted = function () { return this.per < 8 || this.target() > 0x7FF; };
  Pulse.prototype.clockTimer = function () { if (--this.t < 0) { this.t = this.per; this.seq = (this.seq + 7) & 7; } };
  Pulse.prototype.clockEnv = function () {
    if (this.envStart) { this.envStart = false; this.envDecay = 15; this.envDiv = this.vol; }
    else if (--this.envDiv < 0) { this.envDiv = this.vol; if (this.envDecay) this.envDecay--; else if (this.halt) this.envDecay = 15; }
  };
  Pulse.prototype.clockLen = function () {
    if (this.len && !this.halt) this.len--;
    if (this.swDiv === 0 && this.swEn && this.swSh && !this.muted()) this.per = this.target();
    if (this.swDiv === 0 || this.swReload) { this.swDiv = this.swP; this.swReload = false; } else this.swDiv--;
  };
  Pulse.prototype.out = function () {
    if (!this.len || this.muted() || !DUTY[this.duty][this.seq]) return 0;
    return this.cv ? this.vol : this.envDecay;
  };

  function APU(nes) {
    this.nes = nes;
    this.p1 = new Pulse(false); this.p2 = new Pulse(true);
    this.tri = { en: false, ctl: false, lin: 0, linR: 0, linReload: false, len: 0, per: 0, t: 0, seq: 0 };
    this.noi = { en: false, halt: false, cv: false, vol: 0, mode: false, per: 4, t: 0, sr: 1, len: 0, envStart: false, envDiv: 0, envDecay: 0 };
    this.dmc = { en: false, irqEn: false, loop: false, per: 428, t: 0, out: 0, addr0: 0xC000, len0: 1, addr: 0xC000, rem: 0, buf: -1, sh: 0, bits: 0, silent: true, irq: false };
    this.frameMode = 0; this.frameIrqInhibit = false; this.frameIrq = false; this.frameCycle = 0; this.resetDelay = -1; this.pending4017 = 0;
    this.cycle = 0;
  }
  APU.prototype.write = function (a, v) {
    const p = a < 0x4004 ? this.p1 : this.p2;
    switch (a) {
      case 0x4000: case 0x4004: p.duty = v >> 6; p.halt = !!(v & 0x20); p.cv = !!(v & 0x10); p.vol = v & 15; break;
      case 0x4001: case 0x4005: p.swEn = !!(v & 0x80); p.swP = (v >> 4) & 7; p.swNeg = !!(v & 8); p.swSh = v & 7; p.swReload = true; break;
      case 0x4002: case 0x4006: p.per = (p.per & 0x700) | v; break;
      case 0x4003: case 0x4007: p.per = (p.per & 0xFF) | ((v & 7) << 8); if (p.en) p.len = LEN[v >> 3]; p.seq = 0; p.envStart = true; break;
      case 0x4008: this.tri.ctl = !!(v & 0x80); this.tri.linR = v & 0x7F; break;
      case 0x400A: this.tri.per = (this.tri.per & 0x700) | v; break;
      case 0x400B: this.tri.per = (this.tri.per & 0xFF) | ((v & 7) << 8); if (this.tri.en) this.tri.len = LEN[v >> 3]; this.tri.linReload = true; break;
      case 0x400C: this.noi.halt = !!(v & 0x20); this.noi.cv = !!(v & 0x10); this.noi.vol = v & 15; break;
      case 0x400E: this.noi.mode = !!(v & 0x80); this.noi.per = NOISE_P[v & 15]; break;
      case 0x400F: if (this.noi.en) this.noi.len = LEN[v >> 3]; this.noi.envStart = true; break;
      case 0x4010: { const d = this.dmc; d.irqEn = !!(v & 0x80); d.loop = !!(v & 0x40); d.per = DMC_P[v & 15]; if (!d.irqEn) d.irq = false; break; }
      case 0x4011: this.dmc.out = v & 0x7F; break;
      case 0x4012: this.dmc.addr0 = 0xC000 | (v << 6); break;
      case 0x4013: this.dmc.len0 = (v << 4) | 1; break;
      case 0x4015: {
        this.p1.en = !!(v & 1); if (!this.p1.en) this.p1.len = 0;
        this.p2.en = !!(v & 2); if (!this.p2.en) this.p2.len = 0;
        this.tri.en = !!(v & 4); if (!this.tri.en) this.tri.len = 0;
        this.noi.en = !!(v & 8); if (!this.noi.en) this.noi.len = 0;
        const d = this.dmc; d.irq = false;
        if (v & 16) { if (!d.rem) { d.addr = d.addr0; d.rem = d.len0; } } else d.rem = 0;
        break;
      }
      case 0x4017:
        this.frameMode = (v >> 7) & 1; this.frameIrqInhibit = !!(v & 0x40);
        if (this.frameIrqInhibit) this.frameIrq = false;
        this.resetDelay = (this.cycle & 1) ? 4 : 3;
        break;
    }
  };
  APU.prototype.status = function () {
    const d = this.dmc;
    const v = (this.p1.len ? 1 : 0) | (this.p2.len ? 2 : 0) | (this.tri.len ? 4 : 0) | (this.noi.len ? 8 : 0) |
      (d.rem ? 16 : 0) | (this.frameIrq ? 0x40 : 0) | (d.irq ? 0x80 : 0);
    this.frameIrq = false;
    return v;
  };
  APU.prototype.quarter = function () {
    this.p1.clockEnv(); this.p2.clockEnv();
    const n = this.noi;
    if (n.envStart) { n.envStart = false; n.envDecay = 15; n.envDiv = n.vol; }
    else if (--n.envDiv < 0) { n.envDiv = n.vol; if (n.envDecay) n.envDecay--; else if (n.halt) n.envDecay = 15; }
    const t = this.tri;
    if (t.linReload) t.lin = t.linR; else if (t.lin) t.lin--;
    if (!t.ctl) t.linReload = false;
  };
  APU.prototype.half = function () {
    this.p1.clockLen(); this.p2.clockLen();
    if (this.tri.len && !this.tri.ctl) this.tri.len--;
    if (this.noi.len && !this.noi.halt) this.noi.len--;
  };
  APU.prototype.clock = function () {
    // frame sequencer (in CPU cycles)
    const fc = ++this.frameCycle;
    if (this.resetDelay >= 0 && --this.resetDelay < 0) {
      this.frameCycle = 0;
      if (this.frameMode) { this.quarter(); this.half(); }
    } else if (this.frameMode === 0) {
      if (fc === 7456) this.quarter();
      else if (fc === 14912) { this.quarter(); this.half(); }
      else if (fc === 22370) this.quarter();
      else if (fc === 29827) { if (!this.frameIrqInhibit) this.frameIrq = true; }
      else if (fc === 29828) { this.quarter(); this.half(); if (!this.frameIrqInhibit) this.frameIrq = true; }
      else if (fc === 29829) { if (!this.frameIrqInhibit) this.frameIrq = true; }
      else if (fc === 29830) this.frameCycle = 0;
    } else {
      if (fc === 7456) this.quarter();
      else if (fc === 14912) { this.quarter(); this.half(); }
      else if (fc === 22370) this.quarter();
      else if (fc === 37280) { this.quarter(); this.half(); }
      else if (fc === 37282) this.frameCycle = 0;
    }
    // triangle: every CPU cycle
    const t = this.tri;
    if (--t.t < 0) { t.t = t.per; if (t.len && t.lin && t.per > 1) t.seq = (t.seq + 1) & 31; }
    // pulses, noise: every APU cycle (2 CPU cycles)
    if (this.cycle & 1) {
      this.p1.clockTimer(); this.p2.clockTimer();
      const n = this.noi;
      if (--n.t < 0) { n.t = (n.per >> 1) - 1; const fb = (n.sr & 1) ^ ((n.sr >> (n.mode ? 6 : 1)) & 1); n.sr = (n.sr >> 1) | (fb << 14); }
    }
    // DMC
    const d = this.dmc;
    if (--d.t < 0) {
      d.t = d.per - 1;
      if (!d.silent) {
        if (d.sh & 1) { if (d.out <= 125) d.out += 2; } else if (d.out >= 2) d.out -= 2;
      }
      d.sh >>= 1;
      if (--d.bits <= 0) {
        d.bits = 8;
        if (d.buf < 0) d.silent = true; else { d.silent = false; d.sh = d.buf; d.buf = -1; }
      }
    }
    if (d.buf < 0 && d.rem) {
      d.buf = this.nes.dmcFetch(d.addr);
      d.addr = d.addr === 0xFFFF ? 0x8000 : d.addr + 1;
      if (--d.rem === 0) { if (d.loop) { d.addr = d.addr0; d.rem = d.len0; } else if (d.irqEn) d.irq = true; }
    }
    this.cycle++;
  };
  APU.prototype.sample = function () {
    const p = this.p1.out() + this.p2.out();
    const n = this.noi, t = this.tri;
    const no = (n.len && !(n.sr & 1)) ? (n.cv ? n.vol : n.envDecay) : 0;
    const to = TRI[t.seq];
    const tnd = 3 * to + 2 * no + this.dmc.out;
    return PULSE_T[p] + TND_T[tnd];
  };
  APU.prototype.irq = function () { return this.frameIrq || this.dmc.irq; };

  // ---------- PPU ----------
  function PPU(nes) {
    this.nes = nes;
    this.ciram = new Uint8Array(4096); this.pal = new Uint8Array(32); this.oam = new Uint8Array(256);
    this.ctrl = 0; this.mask = 0; this.status = 0; this.oamAddr = 0;
    this.v = 0; this.t = 0; this.x = 0; this.w = 0; this.buf = 0; this.bus = 0;
    this.dot = 0; this.line = 0; this.frame = 0; this.odd = false;
    this.nmiOut = false; // NMI line (vblank && enable)
    this.bgLo = 0; this.bgHi = 0; this.atLo = 0; this.atHi = 0;
    this.nt = 0; this.at = 0; this.pLo = 0; this.pHi = 0;
    this.spN = 0; this.spX = new Int32Array(8); this.spLo = new Uint8Array(8); this.spHi = new Uint8Array(8); this.spAt = new Uint8Array(8); this.spZero = false;
    this.lineSprites = new Uint8Array(256 * 2); // per-x: colour index (0=transparent) | flags
    this.fb = new Uint8Array(256 * 240); this.fbE = new Uint8Array(256 * 240);
    this.frameDone = false; this.suppress = false; this.nextZero = false; this.curZero = false; this.nN = 0; this.noDots = false;
    // catch-up (こあ2 2026-12-13「スマホはまだ熱くなる」): the CPU clocks the PPU 3 dots a cycle, but the dots are only run
    // when something can see them — a PPU register, OAM DMA, a mapper write, a snapshot, the end of the frame, or one of
    // the two dots that move the NMI line (vblank set on 241/1, cleared on 261/1, run exactly). pend: dots owed;
    // evDist: dots from where the PPU stands to the nearer of those two (at most that, never more)
    this.pend = 0; this.evDist = 0;
  }
  PPU.prototype.ntAddr = function (a) {
    const m = this.nes.mapper.mir; a &= 0xFFF;
    if (!m) return a; // four-screen
    return (m[a >> 10] << 10) | (a & 0x3FF);
  };
  PPU.prototype.rd = function (a) {
    a &= 0x3FFF;
    if (a < 0x2000) return this.nes.mapper.chrRead(a);
    if (a < 0x3F00) return this.ciram[this.ntAddr(a)];
    return this.pal[palIdx(a)];
  };
  function palIdx(a) { a &= 0x1F; if ((a & 0x13) === 0x10) a &= 0x0F; return a; }
  PPU.prototype.wr = function (a, v) {
    a &= 0x3FFF;
    if (a < 0x2000) this.nes.mapper.chrWrite(a, v);
    else if (a < 0x3F00) this.ciram[this.ntAddr(a)] = v;
    else this.pal[palIdx(a)] = v & 0x3F;
  };
  PPU.prototype.rendering = function () { return (this.mask & 0x18) !== 0; };
  const EV1 = 241 * 341 + 1, EV2 = 261 * 341 + 1, FRAME = 262 * 341;
  PPU.prototype.evd = function () {
    // (going round the end of the frame, one less for the dot an odd frame may skip: the distance errs short, and a
    // short one only means running exactly a little early)
    const pos = this.line * 341 + this.dot;
    const a = pos <= EV1 ? EV1 - pos : FRAME - pos + EV1 - 1, b = pos <= EV2 ? EV2 - pos : FRAME - pos + EV2 - 1;
    this.evDist = a < b ? a : b;
  };
  PPU.prototype.flush = function () { const n = this.pend; this.pend = 0; if (n) this.run(n); this.evd(); };
  // run n dots: the same as n step()s. The stretches where the dots do the same thing every time go in a tight loop
  // (the visible dots of a line with rendering on: seg) or are jumped over (vblank, the idle dots 258–320)
  PPU.prototype.run = function (n) {
    while (n > 0) {
      const line = this.line, dot = this.dot;
      if (line < 240) {
        if (dot >= 1 && dot < 256 && (this.mask & 0x18)) { const k = n < 256 - dot ? n : 256 - dot; this.seg(k); n -= k; continue; }
        if (dot >= 258 && dot <= 320) { const k = n < 321 - dot ? n : 321 - dot; this.dot = dot + k; n -= k; continue; }
      } else if (line > 241 && line < 261 || (line === 241 && dot > 1)) {
        const left = (261 - line) * 341 - dot, k = n < left ? n : left, d = dot + k;
        this.line = line + Math.floor(d / 341); this.dot = d % 341; n -= k; continue;
      }
      this.step(); n--;
    }
  };
  // k dots of a visible line, each one of 1–255, rendering on: pixel(), the shift, the fetch, as step() does them
  PPU.prototype.seg = function (k) {
    const m = this.mask, fx = 15 - this.x, ls = this.lineSprites, pal = this.pal, fb = this.fb, fe = this.fbE;
    const showBg = (m & 8) !== 0, showSp = (m & 0x10) !== 0, bgL = (m & 2) !== 0, spL = (m & 4) !== 0;
    const gm = (m & 1) ? 0x30 : 0x3F, em = m >> 5, dots = !this.noDots;
    let bgLo = this.bgLo, bgHi = this.bgHi, atLo = this.atLo, atHi = this.atHi, dot = this.dot;
    const row = this.line * 256 - 1;
    for (const end = dot + k; dot < end; dot++) {
      const x = dot - 1;
      let bg = 0;
      if (showBg && (x >= 8 || bgL)) {
        bg = ((bgLo >> fx) & 1) | (((bgHi >> fx) & 1) << 1);
        if (bg) bg |= (((atLo >> fx) & 1) | (((atHi >> fx) & 1) << 1)) << 2;
      }
      let c = bg;
      if (showSp && (x >= 8 || spL)) {
        const sp = ls[x];
        if (sp) {
          const fl = ls[256 + x];
          if ((fl & 2) && bg && x !== 255) this.status |= 0x40;
          if (!bg || !(fl & 1)) c = sp;
        }
      }
      if (dots) { fb[row + dot] = pal[(c & 3) ? c : 0] & gm; fe[row + dot] = em; }
      bgLo = (bgLo << 1) & 0xFFFF; bgHi = (bgHi << 1) & 0xFFFF; atLo = (atLo << 1) & 0xFFFF; atHi = (atHi << 1) & 0xFFFF;
      const ph = dot & 7;
      if (ph === 0) {
        this.incX();
        bgLo = (bgLo & 0xFF00) | this.pLo; bgHi = (bgHi & 0xFF00) | this.pHi;
        atLo = (atLo & 0xFF00) | ((this.at & 1) ? 0xFF : 0); atHi = (atHi & 0xFF00) | ((this.at & 2) ? 0xFF : 0);
      } else if (ph & 1) this.fetchBg(ph);
    }
    this.bgLo = bgLo; this.bgHi = bgHi; this.atLo = atLo; this.atHi = atHi; this.dot = dot;
  };
  PPU.prototype.readReg = function (r) {
    if (this.pend) this.flush();
    switch (r & 7) {
      case 2: {
        let v = (this.status & 0xE0) | (this.bus & 0x1F);
        if (this.line === 241 && this.dot === 1) { v &= 0x7F; this.suppress = true; } // read on the set dot: flag never seen, no NMI
        this.status &= 0x7F; this.w = 0; this.updNmi();
        this.bus = v; return v;
      }
      case 4: this.bus = this.oam[this.oamAddr]; return this.bus;
      case 7: {
        const a = this.v & 0x3FFF;
        let v;
        if (a >= 0x3F00) { v = (this.pal[palIdx(a)] & 0x3F) | (this.bus & 0xC0); this.buf = this.rd(a - 0x1000); }
        else { v = this.buf; this.buf = this.rd(a); }
        this.incV();
        this.bus = v; return v;
      }
    }
    return this.bus;
  };
  PPU.prototype.incV = function () {
    if (this.rendering() && (this.line < 240 || this.line === 261)) { this.incX(); this.incY(); }
    else this.v = (this.v + ((this.ctrl & 4) ? 32 : 1)) & 0x7FFF;
  };
  PPU.prototype.updNmi = function () { this.nmiOut = !!((this.status & 0x80) && (this.ctrl & 0x80)); };
  PPU.prototype.writeReg = function (r, v) {
    if (this.pend) this.flush();
    this.bus = v;
    switch (r & 7) {
      case 0: this.ctrl = v; this.t = (this.t & 0x73FF) | ((v & 3) << 10); this.updNmi(); break;
      case 1: this.mask = v; break;
      case 3: this.oamAddr = v; break;
      case 4: this.oam[this.oamAddr] = v; this.oamAddr = (this.oamAddr + 1) & 0xFF; break;
      case 5:
        if (!this.w) { this.t = (this.t & 0x7FE0) | (v >> 3); this.x = v & 7; }
        else this.t = (this.t & 0x0C1F) | ((v & 7) << 12) | ((v & 0xF8) << 2);
        this.w ^= 1; break;
      case 6:
        if (!this.w) this.t = (this.t & 0x00FF) | ((v & 0x3F) << 8);
        else { this.t = (this.t & 0x7F00) | v; this.v = this.t; }
        this.w ^= 1; break;
      case 7: this.wr(this.v, v); this.incV(); break;
    }
  };
  PPU.prototype.incX = function () {
    if ((this.v & 0x1F) === 31) { this.v &= ~0x1F; this.v ^= 0x400; } else this.v++;
  };
  PPU.prototype.incY = function () {
    let v = this.v;
    if ((v & 0x7000) !== 0x7000) v += 0x1000;
    else {
      v &= ~0x7000; let y = (v & 0x3E0) >> 5;
      if (y === 29) { y = 0; v ^= 0x800; } else if (y === 31) y = 0; else y++;
      v = (v & ~0x3E0) | (y << 5);
    }
    this.v = v;
  };
  PPU.prototype.fetchBg = function (phase) {
    const v = this.v;
    switch (phase) {
      case 1: this.nt = this.rd(0x2000 | (v & 0xFFF)); break;
      case 3: {
        const a = this.rd(0x23C0 | (v & 0x0C00) | ((v >> 4) & 0x38) | ((v >> 2) & 7));
        this.at = (a >> (((v >> 4) & 4) | (v & 2))) & 3; break;
      }
      case 5: this.pLo = this.rd(((this.ctrl & 0x10) << 8) + this.nt * 16 + ((v >> 12) & 7)); break;
      case 7: this.pHi = this.rd(((this.ctrl & 0x10) << 8) + this.nt * 16 + ((v >> 12) & 7) + 8); break;
    }
  };
  PPU.prototype.reload = function () {
    this.bgLo = (this.bgLo & 0xFF00) | this.pLo; this.bgHi = (this.bgHi & 0xFF00) | this.pHi;
    this.atLo = (this.atLo & 0xFF00) | ((this.at & 1) ? 0xFF : 0); this.atHi = (this.atHi & 0xFF00) | ((this.at & 2) ? 0xFF : 0);
  };
  PPU.prototype.evalSprites = function (y) {
    // sprites for line y+1 (evaluated during line y), fetched in one go
    const h = (this.ctrl & 0x20) ? 16 : 8; let n = 0; this.nextZero = false;
    const oam = this.oam;
    for (let i = 0; i < 64; i++) {
      const sy = oam[i * 4], row = y - sy;
      if (row < 0 || row >= h) continue;
      // the 9th sprite on a line sets the overflow flag; the real PPU stops there. With the limit lifted
      // (option, こあ 2026-12-11) the rest are drawn too, so nothing flickers or vanishes.
      if (n >= 8) { if (n === 8) this.status |= 0x20; if (!this.noLimit || n >= this.nX.length) break; }
      if (i === 0) this.nextZero = true;
      const tile = oam[i * 4 + 1], at = oam[i * 4 + 2], sx = oam[i * 4 + 3];
      let r = (at & 0x80) ? h - 1 - row : row, addr;
      if (h === 16) addr = ((tile & 1) << 12) + ((tile & 0xFE) + (r >> 3)) * 16 + (r & 7);
      else addr = ((this.ctrl & 8) << 9) + tile * 16 + r;
      let lo = this.rd(addr), hi = this.rd(addr + 8);
      if (at & 0x40) { lo = REV[lo]; hi = REV[hi]; }
      this.nX[n] = sx; this.nLo[n] = lo; this.nHi[n] = hi; this.nAt[n] = at; n++;
    }
    // with fewer than 8 sprites the hardware still fetches tile $FF patterns (matters for some mappers only)
    this.nN = n;
  };
  const REV = new Uint8Array(256);
  for (let i = 0; i < 256; i++) { let r = 0; for (let b = 0; b < 8; b++) if (i & (1 << b)) r |= 0x80 >> b; REV[i] = r; }
  PPU.prototype.prepLine = function () {
    // move the evaluated sprites into the line buffer for this line
    const buf = this.lineSprites; buf.fill(0);
    for (let k = this.nN - 1; k >= 0; k--) {
      const x0 = this.nX[k], lo = this.nLo[k], hi = this.nHi[k], at = this.nAt[k];
      for (let b = 0; b < 8; b++) {
        const x = x0 + b; if (x > 255) break;
        const c = ((lo >> (7 - b)) & 1) | (((hi >> (7 - b)) & 1) << 1);
        if (!c) continue;
        buf[x] = 0x10 | ((at & 3) << 2) | c; // palette 4-7
        buf[256 + x] = ((at & 0x20) ? 1 : 0) | ((k === 0 && this.curZero) ? 2 : 0);
      }
    }
  };
  PPU.prototype.step = function () {
    const line = this.line, dot = this.dot;
    if (line > 240 && line < 261) {   // vblank (241–260): nothing but the flag on line 241, dot 1
      if (line === 241 && dot === 1) {
        if (!this.suppress) this.status |= 0x80;
        this.suppress = false;
        this.updNmi(); this.frameDone = true;
      }
      if (++this.dot > 340) { this.dot = 0; ++this.line; }
      return;
    }
    const rend = (this.mask & 0x18) !== 0;
    if (line < 240 || line === 261) {
      if (rend) {
        if (line < 240 && dot >= 1 && dot <= 256) this.pixel(dot - 1, line);
        if ((dot >= 1 && dot <= 256) || (dot >= 321 && dot <= 336)) {
          // shift
          this.bgLo = (this.bgLo << 1) & 0xFFFF; this.bgHi = (this.bgHi << 1) & 0xFFFF;
          this.atLo = (this.atLo << 1) & 0xFFFF; this.atHi = (this.atHi << 1) & 0xFFFF;
          const ph = dot & 7;
          if (ph === 0) { this.incX(); this.reload(); } else if (ph & 1) this.fetchBg(ph);   // (fetches on the odd dots only)
        }
        if (dot === 256) this.incY();
        else if (dot === 257) {
          this.v = (this.v & ~0x41F) | (this.t & 0x41F);
          if (line < 240) this.evalSprites(line); else this.nN = 0;
          if (this.nes.mapper.ppuLine && (this.ctrl & 0x18)) this.nes.mapper.ppuLine();
        }
        else if (line === 261 && dot >= 280 && dot <= 304) this.v = (this.v & ~0x7BE0) | (this.t & 0x7BE0);
        if (line === 261 && dot === 339 && this.odd) { this.dot = 340; this.curZero = false; this.nN = 0; this.lineSprites.fill(0); }
      } else if (line < 240 && dot >= 1 && dot <= 256) {
        // rendering off: backdrop (or the palette entry v points at)
        const c = (this.v & 0x3F00) === 0x3F00 ? this.pal[palIdx(this.v)] : this.pal[0];
        if (!this.noDots) { const i = line * 256 + dot - 1; this.fb[i] = c & ((this.mask & 1) ? 0x30 : 0x3F); this.fbE[i] = this.mask >> 5; }
      }
      if (line === 261 && dot === 1) { this.status &= 0x1F; this.updNmi(); }
      if (dot === 340) { this.curZero = this.nextZero; if (rend) this.prepLine(); else { this.nN = 0; this.lineSprites.fill(0); } }
    } else if (line === 241 && dot === 1) {
      if (!this.suppress) this.status |= 0x80;
      this.suppress = false;
      this.updNmi(); this.frameDone = true;
    }
    if (++this.dot > 340) {
      this.dot = 0;
      if (++this.line > 261) { this.line = 0; this.odd = !this.odd; this.frame++; }
    }
  };
  PPU.prototype.pixel = function (x, y) {
    const m = this.mask;
    let bg = 0;
    if ((m & 8) && (x >= 8 || (m & 2))) {
      const sh = 15 - this.x;
      bg = ((this.bgLo >> sh) & 1) | (((this.bgHi >> sh) & 1) << 1);
      if (bg) bg |= (((this.atLo >> sh) & 1) | (((this.atHi >> sh) & 1) << 1)) << 2;
    }
    let c = bg;
    if ((m & 0x10) && (x >= 8 || (m & 4))) {
      const sp = this.lineSprites[x];
      if (sp) {
        const fl = this.lineSprites[256 + x];
        if ((fl & 2) && bg && x !== 255) this.status |= 0x40;
        if (!bg || !(fl & 1)) c = sp;
      }
    }
    if (this.noDots) return;
    const i = y * 256 + x;
    this.fb[i] = this.pal[(c & 3) ? c : 0] & ((m & 1) ? 0x30 : 0x3F);
    this.fbE[i] = m >> 5;
  };

  // ---------- CPU ----------
  const C = 1, Z = 2, I = 4, D = 8, B = 16, U = 32, V = 64, N = 128;

  function NES(romBytes, opts) {
    opts = opts || {};
    this.cart = parseINES(romBytes);
    this.ram = new Uint8Array(2048);
    this.cpu = { a: 0, x: 0, y: 0, s: 0xFD, p: I | U, pc: 0, cycles: 0 };
    this.ppu = new PPU(this);
    this.ppu.nX = new Int32Array(64); this.ppu.nLo = new Uint8Array(64); this.ppu.nHi = new Uint8Array(64); this.ppu.nAt = new Uint8Array(64); this.ppu.nN = 0;
    this.ppu.noLimit = !!opts.noSpriteLimit;
    this.apu = new APU(this);
    this.mapper = makeMapper(this, this.cart);
    this.lazy = !this.mapper.ppuLine;   // a mapper that counts the PPU's lines needs every dot on time
    this.pads = [0, 0]; this.padSh = [0, 0]; this.strobe = 0;
    this.openBus = 0;
    this.nmiPrev = false; this.nmiPendNow = false; this.nmiEdge = false; this.irqPoll = false; this.irqPollPrev = false; this.nmiLinePrev = false;
    this.dmcStall = 0; this.sramDirty = false;
    this.palette = makePalette();
    this.image = new Uint32Array(256 * 240);
    // audio
    this.rate = opts.sampleRate || 48000;
    this.cpuHz = 1789773;
    this.sAcc = 0; this.sSum = 0; this.sCnt = 0; this.ratio = this.cpuHz / this.rate; this.sPos = 0;
    this.sBuf = new Float32Array(4096); this.sLen = 0;
    this.hp1 = 0; this.hp1x = 0; this.lp = 0;
    this.hpA = Math.exp(-2 * Math.PI * 37 / this.rate); this.lpA = 1 - Math.exp(-2 * Math.PI * 14000 / this.rate);
    this.speedAdj = 1; this.skip = 0;
    this.step = buildStep(this);
    this.reset(true);
  }
  NES.prototype.reset = function (hard) {
    const c = this.cpu;
    if (hard) { this.ram.fill(0); c.a = c.x = c.y = 0; c.s = 0xFD; c.p = I | U; }
    else { c.s = (c.s - 3) & 0xFF; c.p |= I; this.apu.write(0x4015, 0); }
    c.pc = this.rd16raw(0xFFFC);
    for (let i = 0; i < 7; i++) this.tick();
  };
  NES.prototype.rd16raw = function (a) { return this.peek(a) | (this.peek(a + 1) << 8); };
  NES.prototype.peek = function (a) {
    if (a < 0x2000) return this.ram[a & 0x7FF];
    if (a >= 0x8000) return this.mapper.read(a);
    if (a >= 0x6000) return this.mapper.ramOn ? this.mapper.ram[a & 0x1FFF] : this.openBus;
    return 0;
  };
  NES.prototype.tick = function () {
    const p = this.ppu;
    if (this.lazy && p.pend + 3 < p.evDist) p.pend += 3;   // (the NMI line cannot move in these dots: run them later)
    else {
      if (p.pend) p.flush();
      p.step();
      // NMI edge: what the CPU acts on at an instruction's end includes the first dot of its last cycle
      const nl = p.nmiOut;
      if (nl && !this.nmiLinePrev) this.nmiEdge = true;
      this.nmiLinePrev = nl;
      this.nmiPrev = this.nmiPendNow; this.nmiPendNow = this.nmiEdge;
      p.step(); p.step();
      p.evd();
      this.tock(); return;
    }
    const nl = p.nmiOut;
    if (nl && !this.nmiLinePrev) this.nmiEdge = true;
    this.nmiLinePrev = nl;
    this.nmiPrev = this.nmiPendNow; this.nmiPendNow = this.nmiEdge;
    this.tock();
  };
  NES.prototype.tock = function () {
    this.apu.clock();
    if (this.mapper.cpuClock) this.mapper.cpuClock();
    this.cpu.cycles++;
    // audio: box-filter the mixer output into host samples (not on a run-ahead look-ahead frame, skip 2: its sound is
    // thrown away and the filter state rolled back with the snapshot; the channels themselves still run above)
    if (this.skip !== 2) {
      if (this.cpu.cycles & 1) {
        let s = this.apu.sample();
        if (this.mapper.audio) s += this.mapper.audio.out();
        this.sSum += s; this.sCnt++;
      }
      this.sPos += 1;
      if (this.sPos >= this.ratio * this.speedAdj) { this.sPos -= this.ratio * this.speedAdj; this.emit(this.sCnt ? this.sSum / this.sCnt : 0); this.sSum = 0; this.sCnt = 0; }
    }
    // interrupt lines are sampled every cycle; the CPU acts on what it saw before the last cycle of an instruction
    this.irqPollPrev = this.irqPoll;
    this.irqPoll = (this.apu.irq() || this.mapper.irq) && !(this.cpu.p & I);
  };
  NES.prototype.emit = function (x) {
    // output stage like the site's synth: 37 Hz high-pass, 14 kHz low-pass
    const y = this.hpA * (this.hp1 + x - this.hp1x); this.hp1x = x; this.hp1 = y;
    this.lp += (y - this.lp) * this.lpA;
    if (this.sLen < this.sBuf.length) this.sBuf[this.sLen++] = this.lp;
  };
  NES.prototype.takeSamples = function () { const out = this.sBuf.slice(0, this.sLen); this.sLen = 0; return out; };
  NES.prototype.dmcFetch = function (a) {
    // DMA steals the bus for a few cycles
    this.dmcStall = (this.dmcStall || 0) + 4;
    return this.peek(a);
  };
  NES.prototype.rd = function (a) {
    if (this.dmcStall) { const n = this.dmcStall; this.dmcStall = 0; for (let i = 0; i < n - 1; i++) this.tick(); }
    this.tick();
    let v;
    if (a < 0x2000) v = this.ram[a & 0x7FF];
    else if (a < 0x4000) v = this.ppu.readReg(a);
    else if (a < 0x4020) {
      if (a === 0x4015) v = this.apu.status() | (this.openBus & 0x20);
      else if (a === 0x4016 || a === 0x4017) {
        const i = a & 1;
        v = (this.openBus & 0xE0) | (this.strobe ? (this.pads[i] & 1) : (this.padSh[i] & 1));
        if (!this.strobe) this.padSh[i] = (this.padSh[i] >> 1) | 0x80;
      } else v = this.openBus;
    } else if (a < 0x6000) v = this.openBus;
    else if (a < 0x8000) v = this.mapper.ramOn ? this.mapper.ram[a & 0x1FFF] : this.openBus;
    else v = this.mapper.read(a);
    this.openBus = v;
    return v;
  };
  NES.prototype.wr = function (a, v) {
    this.tick();
    this.openBus = v;
    if (a < 0x2000) this.ram[a & 0x7FF] = v;
    else if (a < 0x4000) this.ppu.writeReg(a, v);
    else if (a < 0x4020) {
      if (a === 0x4014) this.oamDma(v);
      else if (a === 0x4016) { this.strobe = v & 1; if (this.strobe) { this.padSh[0] = this.pads[0]; this.padSh[1] = this.pads[1]; } }
      else this.apu.write(a, v);
    } else if (a < 0x6000) { /* expansion */ }
    else if (a < 0x8000) { if (this.mapper.ramOn) { this.mapper.ram[a & 0x1FFF] = v; this.sramDirty = true; } }
    else { if (this.ppu.pend) this.ppu.flush(); this.mapper.write(a, v); }   // (banks, mirroring: the owed dots first)
  };
  NES.prototype.oamDma = function (page) {
    this.tick(); if (this.cpu.cycles & 1) this.tick();
    const base = page << 8, p = this.ppu;
    for (let i = 0; i < 256; i++) { const v = this.rd(base + i); this.tick(); if (p.pend) p.flush(); p.oam[p.oamAddr] = v; p.oamAddr = (p.oamAddr + 1) & 0xFF; }
  };
  NES.prototype.push = function (v) { this.wr(0x100 | this.cpu.s, v); this.cpu.s = (this.cpu.s - 1) & 0xFF; };
  NES.prototype.pop = function () { this.cpu.s = (this.cpu.s + 1) & 0xFF; return this.rd(0x100 | this.cpu.s); };
  NES.prototype.interrupt = function (vec, brk) {
    const c = this.cpu;
    this.push(c.pc >> 8); this.push(c.pc & 0xFF);
    // an NMI arriving during the push hijacks the vector
    if (this.nmiEdge && vec !== 0xFFFA) { vec = 0xFFFA; this.nmiEdge = false; this.nmiPendNow = false; }
    this.push(c.p | U | (brk ? B : 0));
    c.p |= I;
    c.pc = this.rd(vec) | (this.rd(vec + 1) << 8);
  };

  // set N and Z
  function nz(c, v) { c.p = (c.p & ~(N | Z)) | (v & 0x80) | (v ? 0 : Z); return v; }

  // the CPU core is built once per machine so the addressing helpers are not re-created every instruction
  function buildStep(self) {
    const c = self.cpu;
    const imm = () => { const a = c.pc; c.pc = (c.pc + 1) & 0xFFFF; return a; };
    const zp = () => { const a = self.rd(c.pc); c.pc = (c.pc + 1) & 0xFFFF; return a; };
    const zpx = () => { const a = self.rd(c.pc); c.pc = (c.pc + 1) & 0xFFFF; self.rd(a); return (a + c.x) & 0xFF; };
    const zpy = () => { const a = self.rd(c.pc); c.pc = (c.pc + 1) & 0xFFFF; self.rd(a); return (a + c.y) & 0xFF; };
    const abs = () => { const lo = self.rd(c.pc), hi = self.rd((c.pc + 1) & 0xFFFF); c.pc = (c.pc + 2) & 0xFFFF; return lo | (hi << 8); };
    // indexed: w=true always does the dummy read (writes / RMW)
    const absi = (r, w) => {
      const lo = self.rd(c.pc), hi = self.rd((c.pc + 1) & 0xFFFF); c.pc = (c.pc + 2) & 0xFFFF;
      const base = lo | (hi << 8), a = (base + r) & 0xFFFF;
      if (w || ((base ^ a) & 0x100)) self.rd((base & 0xFF00) | (a & 0xFF));
      return a;
    };
    const izx = () => {
      let p = self.rd(c.pc); c.pc = (c.pc + 1) & 0xFFFF; self.rd(p); p = (p + c.x) & 0xFF;
      return self.rd(p) | (self.rd((p + 1) & 0xFF) << 8);
    };
    const izy = (w) => {
      const p = self.rd(c.pc); c.pc = (c.pc + 1) & 0xFFFF;
      const base = self.rd(p) | (self.rd((p + 1) & 0xFF) << 8), a = (base + c.y) & 0xFFFF;
      if (w || ((base ^ a) & 0x100)) self.rd((base & 0xFF00) | (a & 0xFF));
      return a;
    };
    const branch = (cond) => {
      const off = self.rd(c.pc); c.pc = (c.pc + 1) & 0xFFFF;
      if (!cond) return;
      // a taken branch without page cross does not delay interrupt polling by one cycle; keep the poll from before
      const keepI = self.irqPollPrev, keepN = self.nmiPrev;
      self.rd(c.pc);
      const np = (c.pc + ((off ^ 0x80) - 0x80)) & 0xFFFF;
      if ((np ^ c.pc) & 0xFF00) self.rd((c.pc & 0xFF00) | (np & 0xFF));
      else { self.irqPollPrev = keepI; if (!keepN) self.nmiPrev = false; }
      c.pc = np;
    };
    const adc = (m) => {
      const r = c.a + m + (c.p & C);
      c.p = (c.p & ~(C | V)) | (r > 0xFF ? C : 0) | ((~(c.a ^ m) & (c.a ^ r) & 0x80) ? V : 0);
      c.a = nz(c, r & 0xFF);
    };
    const sbc = (m) => adc(m ^ 0xFF);
    const cmp = (r, m) => { const d = r - m; c.p = (c.p & ~C) | (d >= 0 ? C : 0); nz(c, d & 0xFF); };
    const asl = (m) => { c.p = (c.p & ~C) | (m >> 7); return nz(c, (m << 1) & 0xFF); };
    const lsr = (m) => { c.p = (c.p & ~C) | (m & 1); return nz(c, m >> 1); };
    const rol = (m) => { const r = ((m << 1) | (c.p & C)) & 0xFF; c.p = (c.p & ~C) | (m >> 7); return nz(c, r); };
    const ror = (m) => { const r = (m >> 1) | ((c.p & C) << 7); c.p = (c.p & ~C) | (m & 1); return nz(c, r); };
    const rmw = (a, f) => { let m = self.rd(a); self.wr(a, m); m = f(m); self.wr(a, m); return m; };
    const ld = (a) => self.rd(a);

    return function step() {
    // interrupts seen before the previous instruction's last cycle
    if (self.nmiPrev) {
      self.nmiEdge = false; self.nmiPendNow = false; self.nmiPrev = false;
      self.rd(c.pc); self.rd(c.pc);
      self.interrupt(0xFFFA, false); return;
    }
    if (self.irqPollPrev) {
      self.rd(c.pc); self.rd(c.pc);
      self.interrupt(0xFFFE, false); return;
    }
    const op = self.rd(c.pc); c.pc = (c.pc + 1) & 0xFFFF;
    let v = 0;
    switch (op) {
      // ---- loads / stores ----
      case 0xA9: c.a = nz(c, ld(imm())); break; case 0xA5: c.a = nz(c, ld(zp())); break; case 0xB5: c.a = nz(c, ld(zpx())); break;
      case 0xAD: c.a = nz(c, ld(abs())); break; case 0xBD: c.a = nz(c, ld(absi(c.x))); break; case 0xB9: c.a = nz(c, ld(absi(c.y))); break;
      case 0xA1: c.a = nz(c, ld(izx())); break; case 0xB1: c.a = nz(c, ld(izy())); break;
      case 0xA2: c.x = nz(c, ld(imm())); break; case 0xA6: c.x = nz(c, ld(zp())); break; case 0xB6: c.x = nz(c, ld(zpy())); break;
      case 0xAE: c.x = nz(c, ld(abs())); break; case 0xBE: c.x = nz(c, ld(absi(c.y))); break;
      case 0xA0: c.y = nz(c, ld(imm())); break; case 0xA4: c.y = nz(c, ld(zp())); break; case 0xB4: c.y = nz(c, ld(zpx())); break;
      case 0xAC: c.y = nz(c, ld(abs())); break; case 0xBC: c.y = nz(c, ld(absi(c.x))); break;
      case 0x85: self.wr(zp(), c.a); break; case 0x95: self.wr(zpx(), c.a); break; case 0x8D: self.wr(abs(), c.a); break;
      case 0x9D: self.wr(absi(c.x, true), c.a); break; case 0x99: self.wr(absi(c.y, true), c.a); break;
      case 0x81: self.wr(izx(), c.a); break; case 0x91: self.wr(izy(true), c.a); break;
      case 0x86: self.wr(zp(), c.x); break; case 0x96: self.wr(zpy(), c.x); break; case 0x8E: self.wr(abs(), c.x); break;
      case 0x84: self.wr(zp(), c.y); break; case 0x94: self.wr(zpx(), c.y); break; case 0x8C: self.wr(abs(), c.y); break;
      // ---- transfers ----
      case 0xAA: self.rd(c.pc); c.x = nz(c, c.a); break; case 0xA8: self.rd(c.pc); c.y = nz(c, c.a); break;
      case 0x8A: self.rd(c.pc); c.a = nz(c, c.x); break; case 0x98: self.rd(c.pc); c.a = nz(c, c.y); break;
      case 0xBA: self.rd(c.pc); c.x = nz(c, c.s); break; case 0x9A: self.rd(c.pc); c.s = c.x; break;
      // ---- stack ----
      case 0x48: self.rd(c.pc); self.push(c.a); break;
      case 0x08: self.rd(c.pc); self.push(c.p | B | U); break;
      case 0x68: self.rd(c.pc); self.rd(0x100 | c.s); c.a = nz(c, self.pop()); break;
      case 0x28: self.rd(c.pc); self.rd(0x100 | c.s); c.p = (self.pop() & ~B) | U; break;
      // ---- arithmetic ----
      case 0x69: adc(ld(imm())); break; case 0x65: adc(ld(zp())); break; case 0x75: adc(ld(zpx())); break;
      case 0x6D: adc(ld(abs())); break; case 0x7D: adc(ld(absi(c.x))); break; case 0x79: adc(ld(absi(c.y))); break;
      case 0x61: adc(ld(izx())); break; case 0x71: adc(ld(izy())); break;
      case 0xE9: case 0xEB: sbc(ld(imm())); break; case 0xE5: sbc(ld(zp())); break; case 0xF5: sbc(ld(zpx())); break;
      case 0xED: sbc(ld(abs())); break; case 0xFD: sbc(ld(absi(c.x))); break; case 0xF9: sbc(ld(absi(c.y))); break;
      case 0xE1: sbc(ld(izx())); break; case 0xF1: sbc(ld(izy())); break;
      case 0x29: c.a = nz(c, c.a & ld(imm())); break; case 0x25: c.a = nz(c, c.a & ld(zp())); break; case 0x35: c.a = nz(c, c.a & ld(zpx())); break;
      case 0x2D: c.a = nz(c, c.a & ld(abs())); break; case 0x3D: c.a = nz(c, c.a & ld(absi(c.x))); break; case 0x39: c.a = nz(c, c.a & ld(absi(c.y))); break;
      case 0x21: c.a = nz(c, c.a & ld(izx())); break; case 0x31: c.a = nz(c, c.a & ld(izy())); break;
      case 0x09: c.a = nz(c, c.a | ld(imm())); break; case 0x05: c.a = nz(c, c.a | ld(zp())); break; case 0x15: c.a = nz(c, c.a | ld(zpx())); break;
      case 0x0D: c.a = nz(c, c.a | ld(abs())); break; case 0x1D: c.a = nz(c, c.a | ld(absi(c.x))); break; case 0x19: c.a = nz(c, c.a | ld(absi(c.y))); break;
      case 0x01: c.a = nz(c, c.a | ld(izx())); break; case 0x11: c.a = nz(c, c.a | ld(izy())); break;
      case 0x49: c.a = nz(c, c.a ^ ld(imm())); break; case 0x45: c.a = nz(c, c.a ^ ld(zp())); break; case 0x55: c.a = nz(c, c.a ^ ld(zpx())); break;
      case 0x4D: c.a = nz(c, c.a ^ ld(abs())); break; case 0x5D: c.a = nz(c, c.a ^ ld(absi(c.x))); break; case 0x59: c.a = nz(c, c.a ^ ld(absi(c.y))); break;
      case 0x41: c.a = nz(c, c.a ^ ld(izx())); break; case 0x51: c.a = nz(c, c.a ^ ld(izy())); break;
      case 0xC9: cmp(c.a, ld(imm())); break; case 0xC5: cmp(c.a, ld(zp())); break; case 0xD5: cmp(c.a, ld(zpx())); break;
      case 0xCD: cmp(c.a, ld(abs())); break; case 0xDD: cmp(c.a, ld(absi(c.x))); break; case 0xD9: cmp(c.a, ld(absi(c.y))); break;
      case 0xC1: cmp(c.a, ld(izx())); break; case 0xD1: cmp(c.a, ld(izy())); break;
      case 0xE0: cmp(c.x, ld(imm())); break; case 0xE4: cmp(c.x, ld(zp())); break; case 0xEC: cmp(c.x, ld(abs())); break;
      case 0xC0: cmp(c.y, ld(imm())); break; case 0xC4: cmp(c.y, ld(zp())); break; case 0xCC: cmp(c.y, ld(abs())); break;
      case 0x24: case 0x2C: { v = ld(op === 0x24 ? zp() : abs()); c.p = (c.p & ~(N | V | Z)) | (v & (N | V)) | ((c.a & v) ? 0 : Z); break; }
      // ---- inc / dec ----
      case 0xE6: rmw(zp(), (m) => nz(c, (m + 1) & 0xFF)); break; case 0xF6: rmw(zpx(), (m) => nz(c, (m + 1) & 0xFF)); break;
      case 0xEE: rmw(abs(), (m) => nz(c, (m + 1) & 0xFF)); break; case 0xFE: rmw(absi(c.x, true), (m) => nz(c, (m + 1) & 0xFF)); break;
      case 0xC6: rmw(zp(), (m) => nz(c, (m - 1) & 0xFF)); break; case 0xD6: rmw(zpx(), (m) => nz(c, (m - 1) & 0xFF)); break;
      case 0xCE: rmw(abs(), (m) => nz(c, (m - 1) & 0xFF)); break; case 0xDE: rmw(absi(c.x, true), (m) => nz(c, (m - 1) & 0xFF)); break;
      case 0xE8: self.rd(c.pc); c.x = nz(c, (c.x + 1) & 0xFF); break; case 0xC8: self.rd(c.pc); c.y = nz(c, (c.y + 1) & 0xFF); break;
      case 0xCA: self.rd(c.pc); c.x = nz(c, (c.x - 1) & 0xFF); break; case 0x88: self.rd(c.pc); c.y = nz(c, (c.y - 1) & 0xFF); break;
      // ---- shifts ----
      case 0x0A: self.rd(c.pc); c.a = asl(c.a); break; case 0x06: rmw(zp(), asl); break; case 0x16: rmw(zpx(), asl); break;
      case 0x0E: rmw(abs(), asl); break; case 0x1E: rmw(absi(c.x, true), asl); break;
      case 0x4A: self.rd(c.pc); c.a = lsr(c.a); break; case 0x46: rmw(zp(), lsr); break; case 0x56: rmw(zpx(), lsr); break;
      case 0x4E: rmw(abs(), lsr); break; case 0x5E: rmw(absi(c.x, true), lsr); break;
      case 0x2A: self.rd(c.pc); c.a = rol(c.a); break; case 0x26: rmw(zp(), rol); break; case 0x36: rmw(zpx(), rol); break;
      case 0x2E: rmw(abs(), rol); break; case 0x3E: rmw(absi(c.x, true), rol); break;
      case 0x6A: self.rd(c.pc); c.a = ror(c.a); break; case 0x66: rmw(zp(), ror); break; case 0x76: rmw(zpx(), ror); break;
      case 0x6E: rmw(abs(), ror); break; case 0x7E: rmw(absi(c.x, true), ror); break;
      // ---- jumps ----
      case 0x4C: c.pc = abs(); break;
      case 0x6C: { const p = abs(); c.pc = self.rd(p) | (self.rd((p & 0xFF00) | ((p + 1) & 0xFF)) << 8); break; }
      case 0x20: {
        const lo = self.rd(c.pc); c.pc = (c.pc + 1) & 0xFFFF;
        self.rd(0x100 | c.s); self.push(c.pc >> 8); self.push(c.pc & 0xFF);
        c.pc = lo | (self.rd(c.pc) << 8); break;
      }
      case 0x60: self.rd(c.pc); self.rd(0x100 | c.s); c.pc = self.pop() | (self.pop() << 8); self.rd(c.pc); c.pc = (c.pc + 1) & 0xFFFF; break;
      case 0x40: self.rd(c.pc); self.rd(0x100 | c.s); c.p = (self.pop() & ~B) | U; c.pc = self.pop() | (self.pop() << 8); break;
      case 0x00: self.rd(c.pc); c.pc = (c.pc + 1) & 0xFFFF; self.interrupt(0xFFFE, true); break;
      // ---- branches ----
      case 0x10: branch(!(c.p & N)); break; case 0x30: branch(c.p & N); break;
      case 0x50: branch(!(c.p & V)); break; case 0x70: branch(c.p & V); break;
      case 0x90: branch(!(c.p & C)); break; case 0xB0: branch(c.p & C); break;
      case 0xD0: branch(!(c.p & Z)); break; case 0xF0: branch(c.p & Z); break;
      // ---- flags ----
      case 0x18: self.rd(c.pc); c.p &= ~C; break; case 0x38: self.rd(c.pc); c.p |= C; break;
      case 0x58: self.rd(c.pc); c.p &= ~I; break; case 0x78: self.rd(c.pc); c.p |= I; break;
      case 0xB8: self.rd(c.pc); c.p &= ~V; break; case 0xD8: self.rd(c.pc); c.p &= ~D; break; case 0xF8: self.rd(c.pc); c.p |= D; break;
      // ---- NOPs (official + unofficial) ----
      case 0xEA: case 0x1A: case 0x3A: case 0x5A: case 0x7A: case 0xDA: case 0xFA: self.rd(c.pc); break;
      case 0x80: case 0x82: case 0x89: case 0xC2: case 0xE2: ld(imm()); break;
      case 0x04: case 0x44: case 0x64: ld(zp()); break;
      case 0x14: case 0x34: case 0x54: case 0x74: case 0xD4: case 0xF4: ld(zpx()); break;
      case 0x0C: ld(abs()); break;
      case 0x1C: case 0x3C: case 0x5C: case 0x7C: case 0xDC: case 0xFC: ld(absi(c.x)); break;
      // ---- unofficial: LAX SAX DCP ISC SLO RLA SRE RRA ANC ALR ARR AXS ----
      case 0xA7: c.a = c.x = nz(c, ld(zp())); break; case 0xB7: c.a = c.x = nz(c, ld(zpy())); break;
      case 0xAF: c.a = c.x = nz(c, ld(abs())); break; case 0xBF: c.a = c.x = nz(c, ld(absi(c.y))); break;
      case 0xA3: c.a = c.x = nz(c, ld(izx())); break; case 0xB3: c.a = c.x = nz(c, ld(izy())); break;
      case 0xAB: c.a = c.x = nz(c, ld(imm())); break;
      case 0x87: self.wr(zp(), c.a & c.x); break; case 0x97: self.wr(zpy(), c.a & c.x); break;
      case 0x8F: self.wr(abs(), c.a & c.x); break; case 0x83: self.wr(izx(), c.a & c.x); break;
      case 0x0B: case 0x2B: c.a = nz(c, c.a & ld(imm())); c.p = (c.p & ~C) | (c.a >> 7); break;
      case 0x4B: c.a = lsr(c.a & ld(imm())); break;
      case 0x6B: { c.a = nz(c, ((c.a & ld(imm())) >> 1) | ((c.p & C) << 7)); const b6 = (c.a >> 6) & 1, b5 = (c.a >> 5) & 1; c.p = (c.p & ~(C | V)) | (b6 ? C : 0) | ((b6 ^ b5) ? V : 0); break; }
      case 0xCB: { const m = ld(imm()), r = (c.a & c.x) - m; c.p = (c.p & ~C) | (r >= 0 ? C : 0); c.x = nz(c, r & 0xFF); break; }
      // SHY / SHX / AHX / TAS / LAS: the stored value is ANDed with (high byte of the base + 1)
      case 0x9C: case 0x9E: case 0x9F: case 0x93: case 0x9B: {
        let base, a;
        if (op === 0x93) { const p = self.rd(c.pc); c.pc = (c.pc + 1) & 0xFFFF; base = self.rd(p) | (self.rd((p + 1) & 0xFF) << 8); a = (base + c.y) & 0xFFFF; }
        else { const lo = self.rd(c.pc), hi = self.rd((c.pc + 1) & 0xFFFF); c.pc = (c.pc + 2) & 0xFFFF; base = lo | (hi << 8); a = (base + (op === 0x9C ? c.x : c.y)) & 0xFFFF; }
        self.rd((base & 0xFF00) | (a & 0xFF));
        const h1 = ((base >> 8) + 1) & 0xFF;
        let val;
        if (op === 0x9C) val = c.y & h1; else if (op === 0x9E) val = c.x & h1;
        else if (op === 0x9B) { c.s = c.a & c.x; val = c.s & h1; } else val = c.a & c.x & h1;
        if ((base ^ a) & 0x100) a = (a & 0xFF) | (val << 8);
        self.wr(a, val); break;
      }
      case 0x8B: c.a = nz(c, (c.a | 0xEE) & c.x & ld(imm())); break;
      case 0xBB: { const m = ld(absi(c.y)) & c.s; c.a = c.x = c.s = nz(c, m); break; }
      default: {
        // read-modify-write unofficials by addressing mode
        const grp = op & 0xE3, mode = op & 0x1C;
        const fns = {
          0x03: (m) => { m = asl(m); c.a = nz(c, c.a | m); return m; },
          0x23: (m) => { m = rol(m); c.a = nz(c, c.a & m); return m; },
          0x43: (m) => { m = lsr(m); c.a = nz(c, c.a ^ m); return m; },
          0x63: (m) => { m = ror(m); adc(m); return m; },
          0xC3: (m) => { m = (m - 1) & 0xFF; cmp(c.a, m); return m; },
          0xE3: (m) => { m = (m + 1) & 0xFF; sbc(m); return m; },
        };
        const f = fns[grp];
        if (f) {
          let a;
          switch (mode) {
            case 0x00: a = izx(); break; case 0x04: a = zp(); break; case 0x0C: a = abs(); break;
            case 0x10: a = izy(true); break; case 0x14: a = zpx(); break; case 0x18: a = absi(c.y, true); break; case 0x1C: a = absi(c.x, true); break;
            default: a = -1;
          }
          if (a >= 0) { rmw(a, f); break; }
        }
        // unstable / KIL: treat as 2-cycle NOP so a stray byte never hangs the page
        self.rd(c.pc);
      }
    }
  };
  }

  // skip (run-ahead, as the Mega Drive core's md_set_skip; こあ2 2026-12-13「スマホはまだ熱くなる」): 1 = a frame whose
  // picture is never shown (the real frame before the look-ahead one): the PPU works as ever (sprite 0, the scroll, the
  // fetches) but writes no dots and nothing is converted; 2 = the look-ahead frame: no sound mixed. The frame shown and
  // the sound kept are the same, bit for bit (every visible dot is written again by the next shown frame)
  NES.prototype.runFrame = function (skip) {
    const p = this.ppu; p.frameDone = false;
    this.skip = skip | 0; p.noDots = this.skip === 1;
    let guard = 40000;
    while (!p.frameDone && guard-- > 0) this.step();
    if (p.pend) p.flush();
    p.noDots = false;
    if (this.skip !== 1) {
      // convert to RGBA (crop is the front end's job)
      const img = this.image, fb = p.fb, fe = p.fbE, pal = this.palette;
      for (let i = 0; i < 61440; i++) img[i] = pal[(fe[i] << 6) | fb[i]];
    }
    this.skip = 0;
  };
  NES.prototype.setButtons = function (pad, mask) { this.pads[pad] = mask & 0xFF; };
  // buttons: A=1 B=2 Select=4 Start=8 Up=16 Down=32 Left=64 Right=128
  NES.BTN = { A: 1, B: 2, SELECT: 4, START: 8, UP: 16, DOWN: 32, LEFT: 64, RIGHT: 128 };
  NES.prototype.hasBattery = function () { return this.cart.battery; };
  NES.prototype.getSram = function () { return this.mapper.ram; };
  NES.prototype.setSram = function (b) { this.mapper.ram.set(b.subarray(0, 8192)); };

  // ---- save states ----
  NES.prototype.saveState = function () {
    const p = this.ppu, a = this.apu;
    if (p.pend) p.flush();
    const st = {
      v: 1, cpu: Object.assign({}, this.cpu), ram: Array.from(this.ram), sram: Array.from(this.mapper.ram),
      chr: this.cart.chrRam ? Array.from(this.cart.chr) : null,
      ppu: {
        ciram: Array.from(p.ciram), pal: Array.from(p.pal), oam: Array.from(p.oam),
        r: [p.ctrl, p.mask, p.status, p.oamAddr, p.v, p.t, p.x, p.w, p.buf, p.bus, p.dot, p.line, p.frame, p.odd ? 1 : 0],
      },
      apu: JSON.parse(JSON.stringify({ p1: a.p1, p2: a.p2, tri: a.tri, noi: a.noi, dmc: a.dmc, f: [a.frameMode, a.frameIrqInhibit, a.frameIrq, a.frameCycle, a.resetDelay, a.cycle] })),
      map: { s: this.mapper.saveState(), prg: Array.from(this.mapper.prgMap), chr: Array.from(this.mapper.chrMap), mir: this.mapper.mir, ramOn: this.mapper.ramOn, irq: this.mapper.irq },
      io: [this.strobe, this.pads[0], this.pads[1], this.padSh[0], this.padSh[1]],
    };
    return JSON.stringify(st);
  };
  NES.prototype.loadState = function (json) {
    const st = JSON.parse(json), p = this.ppu, a = this.apu;
    Object.assign(this.cpu, st.cpu); this.ram.set(st.ram); this.mapper.ram.set(st.sram);
    if (st.chr) this.cart.chr.set(st.chr);
    p.ciram.set(st.ppu.ciram); p.pal.set(st.ppu.pal); p.oam.set(st.ppu.oam);
    [p.ctrl, p.mask, p.status, p.oamAddr, p.v, p.t, p.x, p.w, p.buf, p.bus, p.dot, p.line, p.frame] = st.ppu.r; p.odd = !!st.ppu.r[13];
    Object.assign(a.p1, st.apu.p1); Object.assign(a.p2, st.apu.p2); Object.assign(a.tri, st.apu.tri); Object.assign(a.noi, st.apu.noi); Object.assign(a.dmc, st.apu.dmc);
    [a.frameMode, a.frameIrqInhibit, a.frameIrq, a.frameCycle, a.resetDelay, a.cycle] = st.apu.f;
    this.mapper.loadState(st.map.s); this.mapper.prgMap.set(st.map.prg); this.mapper.chrMap.set(st.map.chr);
    this.mapper.mir = st.map.mir; this.mapper.ramOn = st.map.ramOn; this.mapper.irq = st.map.irq;
    [this.strobe, this.pads[0], this.pads[1], this.padSh[0], this.padSh[1]] = st.io;
    p.updNmi(); this.nmiLinePrev = p.nmiOut; p.pend = 0; p.evd();
  };

  // ---- fast in-memory snapshots (run-ahead: emulate a frame ahead, show it, roll back) ----
  // copies every piece of mutable machine state; skips ROM, frame buffers and the host-side buffers
  const SKIP = { nes: 1, cart: 1, palette: 1, image: 1, sBuf: 1, fb: 1, fbE: 1, step: 1 };
  function cap(o) {
    const out = {};
    for (const k of Object.keys(o)) {
      if (SKIP[k]) continue;
      const v = o[k];
      if (typeof v === 'function') continue;
      out[k] = capV(v);
    }
    return out;
  }
  function capV(v) {
    if (v === null || typeof v !== 'object') return v;
    if (ArrayBuffer.isView(v)) return v.slice();
    if (Array.isArray(v)) return v.map(capV);
    return cap(v);
  }
  function put(o, sn) {
    for (const k in sn) {
      const v = sn[k], cur = o[k];
      if (v !== null && typeof v === 'object') {
        if (ArrayBuffer.isView(v)) cur.set(v);
        else if (Array.isArray(v)) { o[k] = v.every(e => e === null || typeof e !== 'object') ? v.slice() : putArr(cur, v); }
        else put(cur, v);
      } else o[k] = v;
    }
  }
  function putArr(cur, v) { if (!Array.isArray(cur)) return v.map(capV); v.forEach((e, i) => { if (e !== null && typeof e === 'object' && !ArrayBuffer.isView(e)) put(cur[i], e); else cur[i] = ArrayBuffer.isView(e) ? e.slice() : e; }); return cur; }
  NES.prototype.setSpriteLimit = function (on) { this.ppu.noLimit = !on; };
  NES.prototype.snap = function () {
    if (this.ppu.pend) this.ppu.flush();
    return { m: cap(this), ms: this.mapper.saveState(), chr: this.cart.chrRam ? this.cart.chr.slice() : null };
  };
  NES.prototype.unsnap = function (sn) {
    put(this, sn.m); this.mapper.loadState(sn.ms);
    if (sn.chr) this.cart.chr.set(sn.chr);
  };

  root.RetroNES = NES;
  if (typeof module !== 'undefined') module.exports = NES;
})(typeof window !== 'undefined' ? window : globalThis);
