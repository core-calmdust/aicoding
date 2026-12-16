/* RETRO PLAYER — PC Engine / TurboGrafx-16 core (CALMDUST, written from scratch for this site).
   CPU HuC6280 (65C02 core with the HuC6280's own instructions: the block transfers, ST0-2, TAM/TMA, the T flag, the
   bit instructions, CSL/CSH; the 8 KB page MMU; the 7-bit timer; the interrupt controller), VDC HuC6270 (background,
   sprites with the 16-per-line limit, raster and vblank interrupts, VRAM-VRAM and VRAM-SATB DMA, per-line scroll
   latching), VCE HuC6260 (the 512-colour palette) and the PSG (6 wave channels, noise on 5-6, DDA, LFO).
   HuCARDs up to 2.5 MB (the Street Fighter II mapper above 1 MB) and the 2 KB backup RAM (Tennokoe / Duo).
   Output: 320×240 (or the VDC's own width) RGBA frame + stereo samples at the host rate.
   No code from other emulators: written from the hardware documentation.                                      */
(function (root) {
  'use strict';

  const FL_C = 1, FL_Z = 2, FL_I = 4, FL_D = 8, FL_B = 16, FL_T = 32, FL_V = 64, FL_N = 128;
  const LINES = 263, LINE_CY = 455;            // CPU cycles (7.16 MHz) per line
  const LATCH = 114;   // the cycle (from the raster interrupt at the start of the line) where the scroll is taken and the line drawn
  const W = 512, H = 256;                      // frame buffer (the shown part is the VDC's active area)

  function PCE(romBytes, opts) {
    opts = opts || {};
    let rom = romBytes instanceof Uint8Array ? romBytes : new Uint8Array(romBytes);
    if ((rom.length & 0x1FFF) === 512) rom = rom.subarray(512);
    this.rom = rom;
    this.romMap = new Int32Array(128);
    this.sf2 = rom.length > 0x100000; this.sf2Bank = 0;
    this.mapRom();
    this.ram = new Uint8Array(8192);
    this.bram = new Uint8Array(2048); this.bramOn = false; this.bramDirty = false;
    this.bram.set([0x48, 0x55, 0x42, 0x4D, 0x00, 0x88, 0x10, 0x80]);   // a formatted backup RAM ("HUBM", end 0x8800, first free 0x8010)
    this.mpr = new Uint8Array(8);
    this.cpu = { a: 0, x: 0, y: 0, s: 0xFF, p: FL_I, pc: 0, fast: false };
    this.cyc = 0;            // CPU cycles (7.16 MHz units) into the current line
    this.irqMask = 0; this.irqPend = 0;   // bit0 IRQ2, bit1 IRQ1 (VDC), bit2 timer
    this.timer = { reload: 0, count: 0, on: false, div: 0 };
    this.pad = [0xFF, 0xFF]; this.padSel = 1; this.padClr = 0; this.padIdx = 0; this.pads = [0, 0, 0, 0, 0];
    this.ioBuf = 0xFF;
    // VDC
    this.vram = new Uint16Array(0x8000);
    this.satb = new Uint16Array(256);
    this.vr = new Uint16Array(32);     // VDC registers
    this.vAR = 0; this.vStat = 0; this.vReadLatch = 0; this.vWriteLatch = 0;
    this.vLine = 0; this.bgY = 0; this.bgYCount = 0; this.satbPend = false; this.satbTimer = 0; this.dmaPend = false;
    this.frameDone = false;
    // VCE
    this.vce = new Uint16Array(512); this.vceA = 0; this.vceCtrl = 0;
    this.rgb = new Uint32Array(512); this.updAllRgb();
    // frame
    this.fb = new Uint32Array(W * H); this.image = this.fb; this.width = 320; this.height = 240;
    this.lineBuf = new Uint16Array(W + 64);   // per-pixel colour index (bit 8 = sprite) and priority info
    this.sprLine = new Uint16Array(W + 64); this.sprPri = new Uint8Array(W + 64);
    this.noLimit = !!opts.noSpriteLimit;
    // PSG
    this.rate = opts.sampleRate || 48000;
    this.psg = new PSG(this.rate);
    this.speedAdj = 1; this.skip = 0;
    this.reset(true);
  }

  PCE.prototype.mapRom = function () {
    const n = this.rom.length, banks = Math.max(1, n >> 13);
    for (let b = 0; b < 128; b++) {
      let o;
      if (n === 0x60000) o = b < 64 ? (b & 31) : 32 + (b & 15);       // 384 KB (3 Mbit): 256 KB + 128 KB
      else if (this.sf2) o = b < 64 ? b : 64 + this.sf2Bank * 64 + (b - 64);
      else o = b % banks;
      this.romMap[b] = (o % banks) << 13;
    }
  };

  PCE.prototype.reset = function (hard) {
    const c = this.cpu;
    if (hard) { this.ram.fill(0); this.vram.fill(0); this.satb.fill(0); this.vr.fill(0); this.vce.fill(0); this.updAllRgb(); }
    this.mpr[7] = 0; c.p = FL_I; c.fast = false;
    this.irqMask = 0; this.irqPend = 0; this.timer.on = false;
    this.sf2Bank = 0; if (this.sf2) this.mapRom();
    c.pc = this.rd(0xFFFE) | (this.rd(0xFFFF) << 8);
    this.vLine = 0; this.cyc = 0;
    this.psg.reset();
  };

  // ---------------- memory ----------------
  PCE.prototype.rdPhys = function (page, off) {
    if (page < 0x80) return this.rom[this.romMap[page] | off];
    if (page >= 0xF8 && page <= 0xFB) return this.ram[off];
    if (page === 0xFF) return this.ioRead(off);
    if (page === 0xF7) return this.bramOn && off < 2048 ? this.bram[off] : 0xFF;
    return 0xFF;
  };
  PCE.prototype.wrPhys = function (page, off, v) {
    if (page >= 0xF8 && page <= 0xFB) { this.ram[off] = v; return; }
    if (page === 0xFF) { this.ioWrite(off, v); return; }
    if (page < 0x80) { if (this.sf2 && (off & 0x1FF0) === 0x1FF0 && page < 0x40 && (off & 0xF) < 4) { this.sf2Bank = off & 3; this.mapRom(); } return; }
    if (page === 0xF7) { if (this.bramOn && off < 2048) { if (this.bram[off] !== v) this.bramDirty = true; this.bram[off] = v; } }
  };
  PCE.prototype.rd = function (a) { return this.rdPhys(this.mpr[a >> 13], a & 0x1FFF); };
  PCE.prototype.wr = function (a, v) { this.wrPhys(this.mpr[a >> 13], a & 0x1FFF, v); };

  PCE.prototype.ioRead = function (off) {
    switch (off & 0x1C00) {
      case 0x0000: { this.cyc++; return this.vdcRead(off & 3); }
      case 0x0400: { this.cyc++; return this.vceRead(off & 7); }
      case 0x0800: return this.ioBuf;
      case 0x0C00: { const v = (this.ioBuf & 0x80) | (this.timer.count & 0x7F); this.ioBuf = v; return v; }
      case 0x1000: {
        let v = 0xB0;   // bit 6: 1 = Japanese console... (0x40 set = not CD); keep 0xB0 | data
        const p = this.pads[this.padIdx] || 0;
        if (this.padIdx < 5) {
          if (this.padSel) v |= (~((p & 0x10 ? 1 : 0) | (p & 0x80 ? 2 : 0) | (p & 0x20 ? 4 : 0) | (p & 0x40 ? 8 : 0))) & 15;
          else v |= (~((p & 1 ? 1 : 0) | (p & 2 ? 2 : 0) | (p & 4 ? 4 : 0) | (p & 8 ? 8 : 0))) & 15;
        } else v |= 15;
        this.ioBuf = v; return v;
      }
      case 0x1400: {
        const r = off & 3;
        if (r === 2) { const v = (this.ioBuf & 0xF8) | (this.irqMask & 7); this.ioBuf = v; return v; }
        if (r === 3) { const v = (this.ioBuf & 0xF8) | (this.irqPend & 7); this.ioBuf = v; return v; }
        return this.ioBuf;
      }
      case 0x1800: if ((off & 0x1FFF) === 0x1803) { this.bramOn = false; } return 0xFF;
    }
    return 0xFF;
  };
  PCE.prototype.ioWrite = function (off, v) {
    switch (off & 0x1C00) {
      case 0x0000: this.cyc++; this.vdcWrite(off & 3, v); return;
      case 0x0400: this.cyc++; this.vceWrite(off & 7, v); return;
      case 0x0800: this.ioBuf = v; this.psg.write(off & 15, v, this.psgTime()); return;
      case 0x0C00: this.ioBuf = v;
        if ((off & 1) === 0) this.timer.reload = v & 0x7F;
        else { const on = !!(v & 1); if (on && !this.timer.on) { this.timer.count = this.timer.reload; this.timer.div = 0; } this.timer.on = on; }
        return;
      case 0x1000: {
        this.ioBuf = v;
        const sel = v & 1, clr = (v >> 1) & 1;
        if (clr) this.padIdx = 0;
        else if (sel && !this.padSel && !this.padClr) this.padIdx = Math.min(5, this.padIdx + 1);
        // single pad without a multitap: the first port only. (the index walks 5 ports like a multitap; 1-4 read empty)
        if (clr && sel) this.padIdx = 0;
        this.padSel = sel; this.padClr = clr; return;
      }
      case 0x1400: this.ioBuf = v;
        if ((off & 3) === 2) this.irqMask = v & 7;
        else if ((off & 3) === 3) this.irqPend &= ~4;   // acknowledge the timer
        return;
      case 0x1800: if ((off & 0x1FFF) === 0x1807 && (v & 0x80)) this.bramOn = true; if ((off & 0x1FFF) === 0x1800 && this.onMark) this.onMark(v, this.frameCyc + this.cyc); return;
    }
  };

  // ---------------- VCE ----------------
  PCE.prototype.updRgb = function (i) {
    const c = this.vce[i], g = (c >> 6) & 7, r = (c >> 3) & 7, b = c & 7;
    const k = (x) => (x * 255 / 7) | 0;
    this.rgb[i] = (255 << 24) | (k(b) << 16) | (k(g) << 8) | k(r);
  };
  PCE.prototype.updAllRgb = function () { for (let i = 0; i < 512; i++) this.updRgb(i); };
  PCE.prototype.vceRead = function (r) {
    if (r === 4) return this.vce[this.vceA] & 0xFF;
    if (r === 5) { const v = 0xFE | (this.vce[this.vceA] >> 8); this.vceA = (this.vceA + 1) & 511; return v; }
    return 0xFF;
  };
  PCE.prototype.vceWrite = function (r, v) {
    switch (r) {
      case 0: this.vceCtrl = v; return;
      case 2: this.vceA = (this.vceA & 0x100) | v; return;
      case 3: this.vceA = (this.vceA & 0xFF) | ((v & 1) << 8); return;
      case 4: this.vce[this.vceA] = (this.vce[this.vceA] & 0x100) | v; this.updRgb(this.vceA); return;
      case 5: this.vce[this.vceA] = (this.vce[this.vceA] & 0xFF) | ((v & 1) << 8); this.updRgb(this.vceA); this.vceA = (this.vceA + 1) & 511; return;
    }
  };

  // ---------------- VDC ----------------
  PCE.prototype.vdcRead = function (r) {
    if (r === 0) { const v = this.vStat; this.vStat &= 0x40; this.irqPend &= ~2; return v; }
    if (r === 2) return this.vReadLatch & 0xFF;
    if (r === 3) { const v = this.vReadLatch >> 8; if (this.vAR === 2) { this.vr[1] = (this.vr[1] + this.incr()) & 0xFFFF; this.vReadLatch = this.vram[this.vr[1] & 0x7FFF]; } return v; }
    return 0;
  };
  PCE.prototype.incr = function () { return [1, 32, 64, 128][(this.vr[5] >> 11) & 3]; };
  PCE.prototype.vdcWrite = function (r, v) {
    if (r === 0) { this.vAR = v & 31; return; }
    const a = this.vAR;
    if (r === 2) {
      if (a === 2) { this.vWriteLatch = v; return; }
      this.vr[a] = (this.vr[a] & 0xFF00) | v;
    } else if (r === 3) {
      if (a === 2) {
        const addr = this.vr[0]; if (addr < 0x8000) this.vram[addr] = this.vWriteLatch | (v << 8);
        this.vr[0] = (addr + this.incr()) & 0xFFFF; return;
      }
      this.vr[a] = (this.vr[a] & 0x00FF) | (v << 8);
    } else return;
    this.vdcReg(a, r);
  };
  PCE.prototype.vdcReg = function (a, half) {
    if (a === 1 && half === 3) { this.vReadLatch = this.vram[this.vr[1] & 0x7FFF]; }
    else if (a === 8) { this.bgY = this.vr[8]; }     // BYR: the next line shows BYR + 1
    else if (a === 0x12 && half === 3) this.vramDma();
    else if (a === 0x13 && half === 3) this.satbPend = true;
  };
  PCE.prototype.vramDma = function () {
    const dcr = this.vr[0xF]; let s = this.vr[0x10], d = this.vr[0x11], n = this.vr[0x12];
    const ds = dcr & 4 ? -1 : 1, dd = dcr & 8 ? -1 : 1;
    for (let i = 0; i <= n; i++) { if (d < 0x8000) this.vram[d] = this.vram[s & 0x7FFF]; s = (s + ds) & 0xFFFF; d = (d + dd) & 0xFFFF; }
    this.vr[0x10] = s; this.vr[0x11] = d; this.vr[0x12] = 0xFFFF;
    this.vStat |= 0x10; if (dcr & 2) this.irqPend |= 2;
  };
  PCE.prototype.satbDma = function () {
    const s = this.vr[0x13];
    for (let i = 0; i < 256; i++) this.satb[i] = this.vram[(s + i) & 0x7FFF];
    this.vStat |= 0x08; if (this.vr[0xF] & 1) this.irqPend |= 2;
  };

  // display geometry from the registers
  PCE.prototype.geom = function () {
    const vr = this.vr;
    const vsw = vr[0xC] & 31, vds = (vr[0xC] >> 8) & 0xFF, vdw = (vr[0xD] & 0x1FF) + 1;
    const hdw = ((vr[0xB] & 0x7F) + 1) * 8;
    return { top: vsw + 1 + vds + 2, lines: vdw, width: Math.min(W, hdw) };
  };

  // ---------------- rendering one line ----------------
  PCE.prototype.renderLine = function (y, ln) {
    const vr = this.vr, cr = vr[5], width = this.curW, out = this.fb, o = y * W;
    const lb = this.lineBuf;
    const bgOn = cr & 0x80, spOn = cr & 0x40;
    // background
    if (bgOn) {
      const mwr = vr[9], sz = (mwr >> 4) & 7;
      const mw = [32, 64, 128, 128, 32, 64, 128, 128][sz], mh = sz & 4 ? 64 : 32;
      const by = this.bgYCount & (mh * 8 - 1), row = by >> 3, fy = by & 7;
      let bx = this.bxLatch & (mw * 8 - 1);
      const vram = this.vram;
      for (let x = 0; x < width;) {
        const col = (bx >> 3) & (mw - 1), fx = bx & 7;
        const e = vram[row * mw + col], t = (e & 0x7FF) << 4, pal = (e >> 12) << 4;
        const w0 = vram[(t + fy) & 0x7FFF], w1 = vram[(t + 8 + fy) & 0x7FFF];
        for (let px = fx; px < 8 && x < width; px++, x++, bx++) {
          const sh = 7 - px;
          const c = ((w0 >> sh) & 1) | (((w0 >> (8 + sh)) & 1) << 1) | (((w1 >> sh) & 1) << 2) | (((w1 >> (8 + sh)) & 1) << 3);
          lb[x] = c ? pal | c : 0;
        }
      }
    } else for (let x = 0; x < width; x++) lb[x] = 0;
    // sprites
    if (spOn) {
      const sl = this.sprLine, sp = this.sprPri; sl.fill(0, 0, width); sp.fill(0, 0, width);
      const satb = this.satb, vram = this.vram;
      let cells = 0;
      const sy = ln + 64;
      for (let i = 0; i < 64; i++) {
        const b = i * 4, yy = satb[b] & 0x3FF, at = satb[b + 3];
        const cgy = (at >> 12) & 3, hgt = cgy === 0 ? 16 : cgy === 1 ? 32 : 64;
        const dy = sy - yy; if (dy < 0 || dy >= hgt) continue;
        const wide = at & 0x100, wd = wide ? 32 : 16;
        cells += wide ? 2 : 1;
        if (cells > 16) { this.vStat |= 2; if (cr & 2) this.irqPend |= 2; if (!this.noLimit) break; }
        const xx = (satb[b + 1] & 0x3FF) - 32;
        let pat = (satb[b + 2] >> 1) & 0x3FF;
        if (wide) pat &= ~1; if (cgy === 1) pat &= ~2; else if (cgy === 3) pat &= ~6;
        const yf = at & 0x8000, xf = at & 0x800;
        const ry = yf ? hgt - 1 - dy : dy, cy = ry >> 4, fy = ry & 15;
        const pal = 0x100 | ((at & 15) << 4), front = at & 0x80 ? 1 : 0;
        for (let cx = 0; cx < (wide ? 2 : 1); cx++) {
          const cell = pat + cy * 2 + (xf ? (wide ? 1 - cx : 0) : cx), base = (cell << 6) & 0x7FFF;
          const p0 = vram[base + fy], p1 = vram[base + 16 + fy], p2 = vram[base + 32 + fy], p3 = vram[base + 48 + fy];
          for (let px = 0; px < 16; px++) {
            const sx = xx + cx * 16 + px; if (sx < 0 || sx >= width) continue;
            if (sl[sx]) continue;
            const sh = xf ? px : 15 - px;
            const c = ((p0 >> sh) & 1) | (((p1 >> sh) & 1) << 1) | (((p2 >> sh) & 1) << 2) | (((p3 >> sh) & 1) << 3);
            if (!c) continue;
            if (i === 0) this.spr0 = true; else if (this.spr0Line && this.spr0Line[sx]) { this.vStat |= 1; if (cr & 1) this.irqPend |= 2; }
            sl[sx] = pal | c; sp[sx] = front;
          }
        }
      }
      if (this.skip !== 1) for (let x = 0; x < width; x++) { const s = sl[x]; if (s && (sp[x] || !lb[x])) lb[x] = s; }
    }
    if (this.skip === 1) return;
    const rgb = this.rgb;
    for (let x = 0; x < width; x++) out[o + x] = rgb[lb[x]];
  };

  // ---------------- timing ----------------
  PCE.prototype.psgTime = function () { return this.frameCyc + this.cyc; };
  PCE.prototype.runCpu = function (until) {
    while (this.cyc < until) {
      // interrupts
      if (!(this.cpu.p & FL_I)) {
        const pend = this.irqPend & ~this.irqMask;
        if (pend & 2) this.irq(0xFFF8); else if (pend & 4) this.irq(0xFFFA); else if (pend & 1) this.irq(0xFFF6);
      }
      const c0 = this.cyc;
      this.exec();
      const d = this.cyc - c0;
      // the timer counts at 7.16 MHz / 1024
      if (this.timer.on) { this.timer.div += d; while (this.timer.div >= 1024) { this.timer.div -= 1024; if (this.timer.count === 0) { this.timer.count = this.timer.reload; this.irqPend |= 4; } else this.timer.count--; } }
    }
  };
  PCE.prototype.irq = function (vec) {
    const c = this.cpu;
    this.push(c.pc >> 8); this.push(c.pc & 0xFF); this.push((c.p & ~FL_B) & ~FL_T);
    c.p = (c.p | FL_I) & ~(FL_D | FL_T);
    c.pc = this.rd(vec) | (this.rd(vec + 1) << 8);
    this.cyc += 8;
  };

  PCE.prototype.runFrame = function (skip) {
    this.skip = skip | 0;
    const g = this.geom(); this.curW = g.width; this.width = g.width; this.height = Math.min(H, g.lines);
    this.frameCyc = 0;
    for (let ln = 0; ln < LINES; ln++) {
      this.cyc = this.cyc > LINE_CY ? this.cyc - LINE_CY : 0;   // (an instruction past the line's end, a block transfer: its time is the next line's)
      const act = ln - g.top;       // the active display line, 0 at the first shown line
      const vis = act >= 0 && act < g.lines;
      // raster compare: the counter is 64 at the first active line; a match raises the interrupt at the start of that
      // line's horizontal blank, so a scroll written at once shows on that line (as mednafen: RCR = 64 + line)
      if (vis) {
        if ((this.vr[5] & 4) && (this.vr[6] & 0x3FF) === act + 64) { this.vStat |= 4; this.irqPend |= 2; }
      }
      if (act === g.lines) {   // vblank begins
        this.vStat |= 0x20; if (this.vr[5] & 8) this.irqPend |= 2;
        if (this.satbPend || (this.vr[0xF] & 0x10)) { this.satbPend = false; this.satbDma(); }
      }
      // the horizontal blank: the CPU runs before the line is drawn (the scroll is latched at the line's start)
      this.runCpu(LATCH);
      if (vis) {
        if (act === 0) this.bgYCount = this.bgY = this.vr[8];
        else { this.bgYCount = (this.bgY + 1) & 0x1FF; this.bgY = this.bgYCount; }
        this.bxLatch = this.vr[7];
        if (this.skip !== 1 || true) this.renderLine(act, act);
      }
      this.runCpu(LINE_CY);
      this.psg.advanceTo(this.frameCyc + LINE_CY, this.skip === 2);
      this.frameCyc += LINE_CY;
    }
    this.psg.endFrame(this.frameCyc, this.speedAdj);
    this.frameDone = true; this.skip = 0;
  };

  // ---------------- CPU ----------------
  PCE.prototype.push = function (v) { const c = this.cpu; this.wr(0x2100 | c.s, v); c.s = (c.s - 1) & 0xFF; };
  PCE.prototype.pull = function () { const c = this.cpu; c.s = (c.s + 1) & 0xFF; return this.rd(0x2100 | c.s); };

  PCE.prototype.exec = function () {
    const c = this.cpu;
    const fetch = () => { const v = this.rd(c.pc); c.pc = (c.pc + 1) & 0xFFFF; return v; };
    const f16 = () => { const lo = fetch(); return lo | (fetch() << 8); };
    const zp = (z) => 0x2000 | (z & 0xFF);
    const rdz16 = (z) => this.rd(zp(z)) | (this.rd(zp(z + 1)) << 8);
    const nz = (v) => { c.p = (c.p & ~(FL_N | FL_Z)) | (v & 0x80) | (v ? 0 : FL_Z); return v; };
    const tflag = c.p & FL_T;
    c.p &= ~FL_T;
    const op = fetch();
    let cy = 2;
    // addressing helpers (return an address)
    const aZp = () => zp(fetch());
    const aZpX = () => zp(fetch() + c.x);
    const aZpY = () => zp(fetch() + c.y);
    const aAbs = () => f16();
    const aAbsX = () => (f16() + c.x) & 0xFFFF;
    const aAbsY = () => (f16() + c.y) & 0xFFFF;
    const aIndX = () => rdz16(fetch() + c.x);
    const aIndY = () => (rdz16(fetch()) + c.y) & 0xFFFF;
    const aInd = () => rdz16(fetch());
    const adc = (v) => {
      if (tflag) { const ta = zp(c.x); const a = this.rd(ta); const r = this.adcv(a, v); this.wr(ta, r); cy += 3; return; }
      c.a = this.adcv(c.a, v);
    };
    const logic = (v, f) => {
      if (tflag) { const ta = zp(c.x); const r = nz(f(this.rd(ta), v)); this.wr(ta, r); cy += 3; return; }
      c.a = nz(f(c.a, v));
    };
    const AND = (a, b) => a & b, ORA = (a, b) => a | b, EOR = (a, b) => a ^ b;
    const cmp = (r, v) => { const t = r - v; c.p = (c.p & ~(FL_N | FL_Z | FL_C)) | (t & 0x80) | ((t & 0xFF) ? 0 : FL_Z) | (t >= 0 ? FL_C : 0); };
    const bit = (v) => { c.p = (c.p & ~(FL_N | FL_V | FL_Z)) | (v & 0xC0) | ((c.a & v) ? 0 : FL_Z); };
    const asl = (v) => { c.p = (c.p & ~FL_C) | (v >> 7); return nz((v << 1) & 0xFF); };
    const lsr = (v) => { c.p = (c.p & ~FL_C) | (v & 1); return nz(v >> 1); };
    const rol = (v) => { const r = ((v << 1) | (c.p & FL_C)) & 0xFF; c.p = (c.p & ~FL_C) | (v >> 7); return nz(r); };
    const ror = (v) => { const r = (v >> 1) | ((c.p & FL_C) << 7); c.p = (c.p & ~FL_C) | (v & 1); return nz(r); };
    const rmw = (a, f) => { this.wr(a, f(this.rd(a))); };
    const br = (cond) => { const d = fetch(); if (cond) { c.pc = (c.pc + ((d << 24) >> 24)) & 0xFFFF; cy += 2; } };
    const blk = (mode) => {
      let s = f16(), d = f16(), n = f16() || 0x10000;
      this.push(c.y); this.push(c.a); this.push(c.x);
      let alt = 0;
      cy = 17;
      for (let i = 0; i < n; i++) {
        this.wr(d, this.rd(s));
        if (mode === 0) { s = (s + 1) & 0xFFFF; d = (d + 1) & 0xFFFF; }          // TII
        else if (mode === 1) { s = (s - 1) & 0xFFFF; d = (d - 1) & 0xFFFF; }     // TDD
        else if (mode === 2) { s = (s + 1) & 0xFFFF; }                           // TIN
        else if (mode === 3) { s = (s + 1) & 0xFFFF; d = alt ? (d - 1) & 0xFFFF : (d + 1) & 0xFFFF; alt ^= 1; }   // TIA
        else { d = (d + 1) & 0xFFFF; s = alt ? (s - 1) & 0xFFFF : (s + 1) & 0xFFFF; alt ^= 1; }                     // TAI
        cy += 6;
      }
      c.x = this.pull(); c.a = this.pull(); c.y = this.pull();
    };
    let a, v;
    switch (op) {
      // ---- loads / stores ----
      case 0xA9: c.a = nz(fetch()); break;
      case 0xA5: c.a = nz(this.rd(aZp())); cy = 4; break;
      case 0xB5: c.a = nz(this.rd(aZpX())); cy = 4; break;
      case 0xAD: c.a = nz(this.rd(aAbs())); cy = 5; break;
      case 0xBD: c.a = nz(this.rd(aAbsX())); cy = 5; break;
      case 0xB9: c.a = nz(this.rd(aAbsY())); cy = 5; break;
      case 0xA1: c.a = nz(this.rd(aIndX())); cy = 7; break;
      case 0xB1: c.a = nz(this.rd(aIndY())); cy = 7; break;
      case 0xB2: c.a = nz(this.rd(aInd())); cy = 7; break;
      case 0xA2: c.x = nz(fetch()); break;
      case 0xA6: c.x = nz(this.rd(aZp())); cy = 4; break;
      case 0xB6: c.x = nz(this.rd(aZpY())); cy = 4; break;
      case 0xAE: c.x = nz(this.rd(aAbs())); cy = 5; break;
      case 0xBE: c.x = nz(this.rd(aAbsY())); cy = 5; break;
      case 0xA0: c.y = nz(fetch()); break;
      case 0xA4: c.y = nz(this.rd(aZp())); cy = 4; break;
      case 0xB4: c.y = nz(this.rd(aZpX())); cy = 4; break;
      case 0xAC: c.y = nz(this.rd(aAbs())); cy = 5; break;
      case 0xBC: c.y = nz(this.rd(aAbsX())); cy = 5; break;
      case 0x85: this.wr(aZp(), c.a); cy = 4; break;
      case 0x95: this.wr(aZpX(), c.a); cy = 4; break;
      case 0x8D: this.wr(aAbs(), c.a); cy = 5; break;
      case 0x9D: this.wr(aAbsX(), c.a); cy = 5; break;
      case 0x99: this.wr(aAbsY(), c.a); cy = 5; break;
      case 0x81: this.wr(aIndX(), c.a); cy = 7; break;
      case 0x91: this.wr(aIndY(), c.a); cy = 7; break;
      case 0x92: this.wr(aInd(), c.a); cy = 7; break;
      case 0x86: this.wr(aZp(), c.x); cy = 4; break;
      case 0x96: this.wr(aZpY(), c.x); cy = 4; break;
      case 0x8E: this.wr(aAbs(), c.x); cy = 5; break;
      case 0x84: this.wr(aZp(), c.y); cy = 4; break;
      case 0x94: this.wr(aZpX(), c.y); cy = 4; break;
      case 0x8C: this.wr(aAbs(), c.y); cy = 5; break;
      case 0x64: this.wr(aZp(), 0); cy = 4; break;
      case 0x74: this.wr(aZpX(), 0); cy = 4; break;
      case 0x9C: this.wr(aAbs(), 0); cy = 5; break;
      case 0x9E: this.wr(aAbsX(), 0); cy = 5; break;
      // ---- arithmetic ----
      case 0x69: adc(fetch()); break;
      case 0x65: adc(this.rd(aZp())); cy = 4; break;
      case 0x75: adc(this.rd(aZpX())); cy = 4; break;
      case 0x6D: adc(this.rd(aAbs())); cy = 5; break;
      case 0x7D: adc(this.rd(aAbsX())); cy = 5; break;
      case 0x79: adc(this.rd(aAbsY())); cy = 5; break;
      case 0x61: adc(this.rd(aIndX())); cy = 7; break;
      case 0x71: adc(this.rd(aIndY())); cy = 7; break;
      case 0x72: adc(this.rd(aInd())); cy = 7; break;
      case 0xE9: c.a = this.sbcv(c.a, fetch()); break;
      case 0xE5: c.a = this.sbcv(c.a, this.rd(aZp())); cy = 4; break;
      case 0xF5: c.a = this.sbcv(c.a, this.rd(aZpX())); cy = 4; break;
      case 0xED: c.a = this.sbcv(c.a, this.rd(aAbs())); cy = 5; break;
      case 0xFD: c.a = this.sbcv(c.a, this.rd(aAbsX())); cy = 5; break;
      case 0xF9: c.a = this.sbcv(c.a, this.rd(aAbsY())); cy = 5; break;
      case 0xE1: c.a = this.sbcv(c.a, this.rd(aIndX())); cy = 7; break;
      case 0xF1: c.a = this.sbcv(c.a, this.rd(aIndY())); cy = 7; break;
      case 0xF2: c.a = this.sbcv(c.a, this.rd(aInd())); cy = 7; break;
      case 0x29: logic(fetch(), AND); break;
      case 0x25: logic(this.rd(aZp()), AND); cy = 4; break;
      case 0x35: logic(this.rd(aZpX()), AND); cy = 4; break;
      case 0x2D: logic(this.rd(aAbs()), AND); cy = 5; break;
      case 0x3D: logic(this.rd(aAbsX()), AND); cy = 5; break;
      case 0x39: logic(this.rd(aAbsY()), AND); cy = 5; break;
      case 0x21: logic(this.rd(aIndX()), AND); cy = 7; break;
      case 0x31: logic(this.rd(aIndY()), AND); cy = 7; break;
      case 0x32: logic(this.rd(aInd()), AND); cy = 7; break;
      case 0x09: logic(fetch(), ORA); break;
      case 0x05: logic(this.rd(aZp()), ORA); cy = 4; break;
      case 0x15: logic(this.rd(aZpX()), ORA); cy = 4; break;
      case 0x0D: logic(this.rd(aAbs()), ORA); cy = 5; break;
      case 0x1D: logic(this.rd(aAbsX()), ORA); cy = 5; break;
      case 0x19: logic(this.rd(aAbsY()), ORA); cy = 5; break;
      case 0x01: logic(this.rd(aIndX()), ORA); cy = 7; break;
      case 0x11: logic(this.rd(aIndY()), ORA); cy = 7; break;
      case 0x12: logic(this.rd(aInd()), ORA); cy = 7; break;
      case 0x49: logic(fetch(), EOR); break;
      case 0x45: logic(this.rd(aZp()), EOR); cy = 4; break;
      case 0x55: logic(this.rd(aZpX()), EOR); cy = 4; break;
      case 0x4D: logic(this.rd(aAbs()), EOR); cy = 5; break;
      case 0x5D: logic(this.rd(aAbsX()), EOR); cy = 5; break;
      case 0x59: logic(this.rd(aAbsY()), EOR); cy = 5; break;
      case 0x41: logic(this.rd(aIndX()), EOR); cy = 7; break;
      case 0x51: logic(this.rd(aIndY()), EOR); cy = 7; break;
      case 0x52: logic(this.rd(aInd()), EOR); cy = 7; break;
      case 0xC9: cmp(c.a, fetch()); break;
      case 0xC5: cmp(c.a, this.rd(aZp())); cy = 4; break;
      case 0xD5: cmp(c.a, this.rd(aZpX())); cy = 4; break;
      case 0xCD: cmp(c.a, this.rd(aAbs())); cy = 5; break;
      case 0xDD: cmp(c.a, this.rd(aAbsX())); cy = 5; break;
      case 0xD9: cmp(c.a, this.rd(aAbsY())); cy = 5; break;
      case 0xC1: cmp(c.a, this.rd(aIndX())); cy = 7; break;
      case 0xD1: cmp(c.a, this.rd(aIndY())); cy = 7; break;
      case 0xD2: cmp(c.a, this.rd(aInd())); cy = 7; break;
      case 0xE0: cmp(c.x, fetch()); break;
      case 0xE4: cmp(c.x, this.rd(aZp())); cy = 4; break;
      case 0xEC: cmp(c.x, this.rd(aAbs())); cy = 5; break;
      case 0xC0: cmp(c.y, fetch()); break;
      case 0xC4: cmp(c.y, this.rd(aZp())); cy = 4; break;
      case 0xCC: cmp(c.y, this.rd(aAbs())); cy = 5; break;
      case 0x89: v = fetch(); c.p = (c.p & ~(FL_N | FL_V | FL_Z)) | (v & 0xC0) | ((c.a & v) ? 0 : FL_Z); break;
      case 0x24: bit(this.rd(aZp())); cy = 4; break;
      case 0x34: bit(this.rd(aZpX())); cy = 4; break;
      case 0x2C: bit(this.rd(aAbs())); cy = 5; break;
      case 0x3C: bit(this.rd(aAbsX())); cy = 5; break;
      // ---- inc / dec / shifts ----
      case 0x1A: c.a = nz((c.a + 1) & 0xFF); break;
      case 0x3A: c.a = nz((c.a - 1) & 0xFF); break;
      case 0xE8: c.x = nz((c.x + 1) & 0xFF); break;
      case 0xCA: c.x = nz((c.x - 1) & 0xFF); break;
      case 0xC8: c.y = nz((c.y + 1) & 0xFF); break;
      case 0x88: c.y = nz((c.y - 1) & 0xFF); break;
      case 0xE6: rmw(aZp(), (x) => nz((x + 1) & 0xFF)); cy = 6; break;
      case 0xF6: rmw(aZpX(), (x) => nz((x + 1) & 0xFF)); cy = 6; break;
      case 0xEE: rmw(aAbs(), (x) => nz((x + 1) & 0xFF)); cy = 7; break;
      case 0xFE: rmw(aAbsX(), (x) => nz((x + 1) & 0xFF)); cy = 7; break;
      case 0xC6: rmw(aZp(), (x) => nz((x - 1) & 0xFF)); cy = 6; break;
      case 0xD6: rmw(aZpX(), (x) => nz((x - 1) & 0xFF)); cy = 6; break;
      case 0xCE: rmw(aAbs(), (x) => nz((x - 1) & 0xFF)); cy = 7; break;
      case 0xDE: rmw(aAbsX(), (x) => nz((x - 1) & 0xFF)); cy = 7; break;
      case 0x0A: c.a = asl(c.a); break;
      case 0x06: rmw(aZp(), asl); cy = 6; break;
      case 0x16: rmw(aZpX(), asl); cy = 6; break;
      case 0x0E: rmw(aAbs(), asl); cy = 7; break;
      case 0x1E: rmw(aAbsX(), asl); cy = 7; break;
      case 0x4A: c.a = lsr(c.a); break;
      case 0x46: rmw(aZp(), lsr); cy = 6; break;
      case 0x56: rmw(aZpX(), lsr); cy = 6; break;
      case 0x4E: rmw(aAbs(), lsr); cy = 7; break;
      case 0x5E: rmw(aAbsX(), lsr); cy = 7; break;
      case 0x2A: c.a = rol(c.a); break;
      case 0x26: rmw(aZp(), rol); cy = 6; break;
      case 0x36: rmw(aZpX(), rol); cy = 6; break;
      case 0x2E: rmw(aAbs(), rol); cy = 7; break;
      case 0x3E: rmw(aAbsX(), rol); cy = 7; break;
      case 0x6A: c.a = ror(c.a); break;
      case 0x66: rmw(aZp(), ror); cy = 6; break;
      case 0x76: rmw(aZpX(), ror); cy = 6; break;
      case 0x6E: rmw(aAbs(), ror); cy = 7; break;
      case 0x7E: rmw(aAbsX(), ror); cy = 7; break;
      case 0x04: a = aZp(); v = this.rd(a); c.p = (c.p & ~FL_Z) | ((v & c.a) ? 0 : FL_Z) | (c.p & 0); c.p = (c.p & ~(FL_N | FL_V)) | (v & 0xC0); this.wr(a, v | c.a); cy = 6; break;   // TSB
      case 0x0C: a = aAbs(); v = this.rd(a); c.p = (c.p & ~(FL_Z | FL_N | FL_V)) | ((v & c.a) ? 0 : FL_Z) | (v & 0xC0); this.wr(a, v | c.a); cy = 7; break;
      case 0x14: a = aZp(); v = this.rd(a); c.p = (c.p & ~(FL_Z | FL_N | FL_V)) | ((v & c.a) ? 0 : FL_Z) | (v & 0xC0); this.wr(a, v & ~c.a); cy = 6; break;   // TRB
      case 0x1C: a = aAbs(); v = this.rd(a); c.p = (c.p & ~(FL_Z | FL_N | FL_V)) | ((v & c.a) ? 0 : FL_Z) | (v & 0xC0); this.wr(a, v & ~c.a); cy = 7; break;
      // ---- transfers ----
      case 0xAA: c.x = nz(c.a); break;
      case 0x8A: c.a = nz(c.x); break;
      case 0xA8: c.y = nz(c.a); break;
      case 0x98: c.a = nz(c.y); break;
      case 0xBA: c.x = nz(c.s); break;
      case 0x9A: c.s = c.x; break;
      case 0x22: v = c.a; c.a = c.x; c.x = v; cy = 3; break;   // SAX
      case 0x42: v = c.a; c.a = c.y; c.y = v; cy = 3; break;   // SAY
      case 0x02: v = c.x; c.x = c.y; c.y = v; cy = 3; break;   // SXY
      case 0x62: c.a = 0; break;   // CLA
      case 0x82: c.x = 0; break;   // CLX
      case 0xC2: c.y = 0; break;   // CLY
      // ---- stack ----
      case 0x48: this.push(c.a); cy = 3; break;
      case 0xDA: this.push(c.x); cy = 3; break;
      case 0x5A: this.push(c.y); cy = 3; break;
      case 0x08: this.push(c.p | FL_B); cy = 3; break;
      case 0x68: c.a = nz(this.pull()); cy = 4; break;
      case 0xFA: c.x = nz(this.pull()); cy = 4; break;
      case 0x7A: c.y = nz(this.pull()); cy = 4; break;
      case 0x28: c.p = this.pull() & ~FL_B; cy = 4; c.p &= ~FL_T; return this.post(cy);   // (T is never restored by PLP-as-pending)
      // ---- flags ----
      case 0x18: c.p &= ~FL_C; break;
      case 0x38: c.p |= FL_C; break;
      case 0x58: c.p &= ~FL_I; break;
      case 0x78: c.p |= FL_I; break;
      case 0xB8: c.p &= ~FL_V; break;
      case 0xD8: c.p &= ~FL_D; break;
      case 0xF8: c.p |= FL_D; break;
      case 0xF4: c.p |= FL_T; return this.post(2);    // SET: the next instruction works on (X)
      case 0x54: c.fast = false; cy = 3; break;       // CSL
      case 0xD4: c.fast = true; cy = 3; break;        // CSH
      // ---- jumps / branches ----
      case 0x4C: c.pc = f16(); cy = 4; break;
      case 0x6C: a = f16(); c.pc = this.rd(a) | (this.rd((a + 1) & 0xFFFF) << 8); cy = 7; break;
      case 0x7C: a = (f16() + c.x) & 0xFFFF; c.pc = this.rd(a) | (this.rd((a + 1) & 0xFFFF) << 8); cy = 7; break;
      case 0x20: a = f16(); v = (c.pc - 1) & 0xFFFF; this.push(v >> 8); this.push(v & 0xFF); c.pc = a; cy = 7; break;
      case 0x44: { const d = fetch(); v = (c.pc - 1) & 0xFFFF; this.push(v >> 8); this.push(v & 0xFF); c.pc = (c.pc + ((d << 24) >> 24)) & 0xFFFF; cy = 8; break; }   // BSR
      case 0x60: v = this.pull(); v |= this.pull() << 8; c.pc = (v + 1) & 0xFFFF; cy = 7; break;
      case 0x40: c.p = this.pull() & ~FL_B; v = this.pull(); v |= this.pull() << 8; c.pc = v; cy = 7; return this.post(cy);
      case 0x00: { v = (c.pc + 1) & 0xFFFF; this.push(v >> 8); this.push(v & 0xFF); this.push(c.p | FL_B); c.p = (c.p | FL_I) & ~(FL_D | FL_T); c.pc = this.rd(0xFFF6) | (this.rd(0xFFF7) << 8); cy = 8; break; }
      case 0x10: br(!(c.p & FL_N)); break;
      case 0x30: br(c.p & FL_N); break;
      case 0x50: br(!(c.p & FL_V)); break;
      case 0x70: br(c.p & FL_V); break;
      case 0x90: br(!(c.p & FL_C)); break;
      case 0xB0: br(c.p & FL_C); break;
      case 0xD0: br(!(c.p & FL_Z)); break;
      case 0xF0: br(c.p & FL_Z); break;
      case 0x80: br(true); cy = 4; break;
      // ---- HuC6280 ----
      case 0x03: this.wrPhys(0xFF, 0, fetch()); cy = 5; break;   // ST0
      case 0x13: this.wrPhys(0xFF, 2, fetch()); cy = 5; break;   // ST1
      case 0x23: this.wrPhys(0xFF, 3, fetch()); cy = 5; break;   // ST2
      case 0x53: v = fetch(); for (let i = 0; i < 8; i++) if (v & (1 << i)) this.mpr[i] = c.a; cy = 5; break;   // TAM
      case 0x43: v = fetch(); for (let i = 0; i < 8; i++) if (v & (1 << i)) { c.a = this.mpr[i]; break; } cy = 4; break;   // TMA
      case 0x83: v = fetch(); a = aZp(); { const m = this.rd(a); c.p = (c.p & ~(FL_N | FL_V | FL_Z)) | (m & 0xC0) | ((m & v) ? 0 : FL_Z); } cy = 7; break;   // TST
      case 0x93: v = fetch(); a = aAbs(); { const m = this.rd(a); c.p = (c.p & ~(FL_N | FL_V | FL_Z)) | (m & 0xC0) | ((m & v) ? 0 : FL_Z); } cy = 8; break;
      case 0xA3: v = fetch(); a = aZpX(); { const m = this.rd(a); c.p = (c.p & ~(FL_N | FL_V | FL_Z)) | (m & 0xC0) | ((m & v) ? 0 : FL_Z); } cy = 7; break;
      case 0xB3: v = fetch(); a = aAbsX(); { const m = this.rd(a); c.p = (c.p & ~(FL_N | FL_V | FL_Z)) | (m & 0xC0) | ((m & v) ? 0 : FL_Z); } cy = 8; break;
      case 0x73: blk(0); break;   // TII
      case 0xC3: blk(1); break;   // TDD
      case 0xD3: blk(2); break;   // TIN
      case 0xE3: blk(3); break;   // TIA
      case 0xF3: blk(4); break;   // TAI
      case 0xEA: break;           // NOP
      default:
        // RMBn / SMBn / BBRn / BBSn
        if ((op & 0x0F) === 0x07) { const bitn = (op >> 4) & 7; a = aZp(); v = this.rd(a); this.wr(a, op & 0x80 ? v | (1 << bitn) : v & ~(1 << bitn)); cy = 7; break; }
        if ((op & 0x0F) === 0x0F) { const bitn = (op >> 4) & 7; v = this.rd(aZp()); const set = (v >> bitn) & 1; cy = 6; br(op & 0x80 ? set : !set); break; }
        break;   // the other opcodes are NOPs on the HuC6280
    }
    return this.post(cy);
  };
  PCE.prototype.post = function (cy) { this.cyc += this.cpu.fast ? cy : cy * 4; };
  PCE.prototype.adcv = function (a, v) {
    const c = this.cpu, ci = c.p & FL_C;
    let r;
    if (c.p & FL_D) {
      let lo = (a & 15) + (v & 15) + ci, hi = (a >> 4) + (v >> 4);
      if (lo > 9) { lo += 6; hi++; }
      if (hi > 9) hi += 6;
      r = ((hi << 4) | (lo & 15)) & 0xFF;
      c.p = (c.p & ~(FL_C | FL_N | FL_Z | FL_V)) | (hi > 15 ? FL_C : 0) | (r & 0x80) | (r ? 0 : FL_Z);
      this.cyc += c.fast ? 1 : 4;
      return r;
    }
    const s = a + v + ci; r = s & 0xFF;
    c.p = (c.p & ~(FL_C | FL_N | FL_Z | FL_V)) | (s > 255 ? FL_C : 0) | (r & 0x80) | (r ? 0 : FL_Z) | ((~(a ^ v) & (a ^ r) & 0x80) ? FL_V : 0);
    return r;
  };
  PCE.prototype.sbcv = function (a, v) {
    const c = this.cpu, bi = (c.p & FL_C) ? 0 : 1;
    if (c.p & FL_D) {
      let lo = (a & 15) - (v & 15) - bi, hi = (a >> 4) - (v >> 4);
      if (lo < 0) { lo -= 6; hi--; }
      const cf = hi >= 0;
      if (hi < 0) hi -= 6;
      const r = ((hi << 4) | (lo & 15)) & 0xFF;
      c.p = (c.p & ~(FL_C | FL_N | FL_Z | FL_V)) | (cf ? FL_C : 0) | (r & 0x80) | (r ? 0 : FL_Z);
      this.cyc += c.fast ? 1 : 4;
      return r;
    }
    const s = a - v - bi, r = s & 0xFF;
    c.p = (c.p & ~(FL_C | FL_N | FL_Z | FL_V)) | (s >= 0 ? FL_C : 0) | (r & 0x80) | (r ? 0 : FL_Z) | (((a ^ v) & (a ^ r) & 0x80) ? FL_V : 0);
    return r;
  };

  // ---------------- PSG ----------------
  // 6 channels: 32 × 5-bit wave each; ch 5-6 noise; DDA; LFO (channel 2 modulating channel 1's frequency).
  // clock 3.579545 MHz; a channel steps its wave every `period` clocks (output f = clock / 32 / period).
  // Volume: 1.5 dB a step for the channel's 5 bits; 3 dB a step for the 4-bit balance and main volume.
  function PSG(rate) {
    this.rate = rate; this.sel = 0; this.mainL = 0; this.mainR = 0; this.lfoF = 0; this.lfoC = 0;
    this.ch = []; for (let i = 0; i < 6; i++) this.ch.push({ f: 0, ctl: 0, bal: 0xFF, wave: new Uint8Array(32), wi: 0, pos: 0, acc: 0, dda: 0, nz: 0, nacc: 0, lfsr: 1, nout: 0 });
    this.db = new Float32Array(92); for (let i = 0; i < 92; i++) this.db[i] = Math.pow(10, -i * 1.5 / 20);
    this.t = 0; this.buf = new Float32Array(8192); this.len = 0; this.frac = 0; this.hpL = 0; this.hpR = 0; this.hxL = 0; this.hxR = 0;
    this.hpA = Math.exp(-2 * Math.PI * 20 / rate);
  }
  PSG.prototype.reset = function () { for (const c of this.ch) { c.ctl = 0; c.f = 0; } this.mainL = this.mainR = 0; };
  PSG.prototype.write = function (r, v, t) {
    this.pending = this.pending || []; this.pending.push(t, r, v);
  };
  PSG.prototype.apply = function (r, v) {
    const c = this.ch[this.sel];
    switch (r) {
      case 0: this.sel = v & 7; if (this.sel > 5) this.sel = 5; break;
      case 1: this.mainL = v >> 4; this.mainR = v & 15; break;
      case 2: c.f = (c.f & 0xF00) | v; break;
      case 3: c.f = (c.f & 0xFF) | ((v & 15) << 8); break;
      case 4: if ((c.ctl & 0x40) && !(v & 0x40)) {} if ((v & 0xC0) === 0x40) c.wi = 0; c.ctl = v; break;
      case 5: c.bal = v; break;
      case 6: if (c.ctl & 0x40) c.dda = v & 31; else if (!(c.ctl & 0x80)) { c.wave[c.wi] = v & 31; c.wi = (c.wi + 1) & 31; } break;
      case 7: c.nz = v; break;
      case 8: this.lfoF = v; break;
      case 9: this.lfoC = v; break;
    }
  };
  // run the channels from the last time to `t` (CPU cycles at 7.16 MHz in this frame), mixing into a 3.58 MHz / 2 stream
  // that is box-averaged down to the host rate
  PSG.prototype.advanceTo = function (tEnd, mute) {
    const pend = this.pending || [];
    let i = 0;
    while (this.t < tEnd) {
      while (i < pend.length && pend[i] <= this.t) { this.apply(pend[i + 1], pend[i + 2]); i += 3; }
      const next = i < pend.length ? Math.min(tEnd, pend[i]) : tEnd;
      this.mix(next - this.t, mute);
      this.t = next;
    }
    while (i < pend.length) { this.apply(pend[i + 1], pend[i + 2]); i += 3; }
    this.pending = [];
  };
  PSG.prototype.endFrame = function (tFrame, speedAdj) { this.t -= tFrame; this.speed = speedAdj; };
  PSG.prototype.mix = function (cy7, mute) {
    // in steps of 8 CPU cycles (~0.9 MHz), plenty to box-filter down to 48 kHz
    const step = 8, clk = 3579545, cpuHz = 7159090;
    const perOut = cpuHz / this.rate * (this.speed || 1);
    this.rem = (this.rem || 0) + cy7;
    const db = this.db;
    while (this.rem >= step) {
      this.rem -= step;
      let l = 0, r = 0;
      for (let k = 0; k < 6; k++) {
        const c = this.ch[k];
        if (!(c.ctl & 0x80)) continue;
        let s;
        if (c.ctl & 0x40) s = c.dda;
        else if (k >= 4 && (c.nz & 0x80)) {
          const np = ((c.nz & 31) ^ 31) * 64 || 32;
          c.nacc += step / 2; while (c.nacc >= np) { c.nacc -= np; const b = ((c.lfsr >> 0) ^ (c.lfsr >> 1) ^ (c.lfsr >> 11) ^ (c.lfsr >> 12) ^ (c.lfsr >> 17)) & 1; c.lfsr = ((c.lfsr >> 1) | (b << 17)) & 0x3FFFF; c.nout = c.lfsr & 1 ? 31 : 0; }
          s = c.nout;
        } else {
          let per = c.f || 0x1000;
          if (k === 0 && (this.lfoC & 3) && !(this.lfoC & 0x80)) { const m = this.ch[1]; const mv = m.wave[m.pos] - 16; per = Math.max(1, per + (mv << (((this.lfoC & 3) - 1) * 2))); }
          c.acc += step / 2; while (c.acc >= per) { c.acc -= per; c.pos = (c.pos + 1) & 31; }
          s = c.wave[c.pos];
          if (k === 1 && (this.lfoC & 3)) continue;   // the modulator is silent while it modulates
        }
        const vol = c.ctl & 31;
        const al = (31 - vol) + (15 - (c.bal >> 4)) * 2 + (15 - this.mainL) * 2, ar = (31 - vol) + (15 - (c.bal & 15)) * 2 + (15 - this.mainR) * 2;
        const x = (s - 15.5) / 15.5;
        if (al < 91) l += x * db[al]; if (ar < 91) r += x * db[ar];
      }
      this.sumL = (this.sumL || 0) + l; this.sumR = (this.sumR || 0) + r; this.cnt = (this.cnt || 0) + 1;
      this.frac += step;
      if (this.frac >= perOut) {
        this.frac -= perOut;
        if (!mute) {
          let L = this.sumL / this.cnt / 6 * 1.6, R = this.sumR / this.cnt / 6 * 1.6;
          const yl = this.hpA * (this.hpL + L - this.hxL); this.hxL = L; this.hpL = yl;
          const yr = this.hpA * (this.hpR + R - this.hxR); this.hxR = R; this.hpR = yr;
          if (this.len < this.buf.length - 1) { this.buf[this.len++] = yl; this.buf[this.len++] = yr; }
        }
        this.sumL = this.sumR = 0; this.cnt = 0;
      }
    }
  };
  PCE.prototype.takeSamples = function () { const p = this.psg, out = p.buf.slice(0, p.len); p.len = 0; return out; };   // interleaved stereo

  // ---------------- input ----------------
  // buttons: I=1 II=2 SELECT=4 RUN=8 UP=16 DOWN=32 LEFT=64 RIGHT=128
  PCE.BTN = { I: 1, II: 2, SELECT: 4, RUN: 8, UP: 16, DOWN: 32, LEFT: 64, RIGHT: 128 };
  PCE.prototype.setButtons = function (pad, mask) { this.pads[pad] = mask & 0xFF; };
  PCE.prototype.setSpriteLimit = function (on) { this.noLimit = !on; };
  PCE.prototype.hasBattery = function () { return true; };
  PCE.prototype.getSram = function () { return this.bram; };
  PCE.prototype.setSram = function (b) { this.bram.set(b.subarray(0, 2048)); };

  // ---------------- snapshots ----------------
  const SKIP = { rom: 1, romMap: 0, fb: 1, image: 1, lineBuf: 1, sprLine: 1, sprPri: 1, rgb: 1 };
  function capV(v) {
    if (v === null || typeof v !== 'object') return v;
    if (ArrayBuffer.isView(v)) return v.slice();
    if (Array.isArray(v)) return v.map(capV);
    const o = {}; for (const k of Object.keys(v)) { if (typeof v[k] === 'function') continue; o[k] = capV(v[k]); } return o;
  }
  function put(o, sn) {
    for (const k in sn) {
      const v = sn[k], cur = o[k];
      if (v !== null && typeof v === 'object' && cur !== null && typeof cur === 'object') {
        if (ArrayBuffer.isView(v)) cur.set(v);
        else if (Array.isArray(v)) { if (Array.isArray(cur) && cur.length === v.length) v.forEach((e, i) => { if (e !== null && typeof e === 'object' && !ArrayBuffer.isView(e)) put(cur[i], e); else if (ArrayBuffer.isView(e)) cur[i].set(e); else cur[i] = e; }); else o[k] = capV(v); }
        else put(cur, v);
      } else o[k] = capV(v);
    }
  }
  PCE.prototype.snap = function () {
    const out = {};
    for (const k of Object.keys(this)) { if (SKIP[k] || typeof this[k] === 'function') continue; out[k] = capV(this[k]); }
    return out;
  };
  PCE.prototype.unsnap = function (sn) { put(this, sn); this.updAllRgb(); };
  PCE.prototype.saveState = function () {
    const s = this.snap();
    const enc = (v) => ArrayBuffer.isView(v) ? { $t: v.constructor.name, d: Array.from(v) } : Array.isArray(v) ? v.map(enc) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) : v;
    return JSON.stringify({ v: 1, s: enc(s) });
  };
  PCE.prototype.loadState = function (json) {
    const st = JSON.parse(json);
    const dec = (v) => v && typeof v === 'object' && v.$t ? new root[v.$t](v.d) : Array.isArray(v) ? v.map(dec) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dec(x)])) : v;
    this.unsnap(dec(st.s)); this.mapRom(); return true;
  };

  PCE.W = W;
  root.RetroPCE = PCE;
  if (typeof module !== 'undefined') module.exports = PCE;
})(typeof window !== 'undefined' ? window : globalThis);
