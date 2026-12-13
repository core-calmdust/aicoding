/* CHIP STUDIO — Konami VRC7: the OPLL (YM2413 family) FM core with the VRC7's own 15 instruments, 6 melodic channels.
   Register access as on the cart: $9010 picks a register, $9030 writes it. The core runs at 3.58 MHz / 72 = 49716 Hz
   (one output every 36 CPU cycles); each output is a step into the Blip.

   The FM core is a JavaScript port of the melodic part of emu2413 v1.5.9 (envelope generator, phase generator,
   log-sine / exp tables, AM / PM LFOs, key scaling, feedback), which is under the MIT License:

     emu2413 — https://github.com/digital-sound-antiques/emu2413 — Copyright (c) 2001-2019 Mitsutaka Okazaki
     Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
     documentation files (the "Software"), to deal in the Software without restriction, including without limitation
     the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
     permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright
     notice and this permission notice shall be included in all copies or substantial portions of the Software.
     THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
     THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
     AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
     TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
     SOFTWARE.

   The VRC7 instrument ROM is Nuke.YKT's dump (as in emu2413). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});

// the VRC7's built-in instruments 1-15 (8 bytes each, OPLL patch format); 0 is the user instrument
const ROM = [
  [0x03, 0x21, 0x05, 0x06, 0xE8, 0x81, 0x42, 0x27], [0x13, 0x41, 0x14, 0x0D, 0xD8, 0xF6, 0x23, 0x12],
  [0x11, 0x11, 0x08, 0x08, 0xFA, 0xB2, 0x20, 0x12], [0x31, 0x61, 0x0C, 0x07, 0xA8, 0x64, 0x61, 0x27],
  [0x32, 0x21, 0x1E, 0x06, 0xE1, 0x76, 0x01, 0x28], [0x02, 0x01, 0x06, 0x00, 0xA3, 0xE2, 0xF4, 0xF4],
  [0x21, 0x61, 0x1D, 0x07, 0x82, 0x81, 0x11, 0x07], [0x23, 0x21, 0x22, 0x17, 0xA2, 0x72, 0x01, 0x17],
  [0x35, 0x11, 0x25, 0x00, 0x40, 0x73, 0x72, 0x01], [0xB5, 0x01, 0x0F, 0x0F, 0xA8, 0xA5, 0x51, 0x02],
  [0x17, 0xC1, 0x24, 0x07, 0xF8, 0xF8, 0x22, 0x12], [0x71, 0x23, 0x11, 0x06, 0x65, 0x74, 0x18, 0x16],
  [0x01, 0x02, 0xD3, 0x05, 0xC9, 0x95, 0x03, 0x02], [0x61, 0x63, 0x0C, 0x00, 0x94, 0xC0, 0x33, 0xF6],
  [0x21, 0x72, 0x0D, 0x00, 0xC1, 0xD5, 0x56, 0x06],
];
CS.VRC7_ROM = ROM;
CS.VRC7_NAMES = ['Custom', 'Bell', 'Guitar', 'Piano', 'Flute', 'Clarinet', 'Rattling Bell', 'Trumpet', 'Reed Organ', 'Soft Bell', 'Xylophone', 'Vibraphone', 'Brass', 'Bass Guitar', 'Synthesizer', 'Chorus'];

/* ---------------- tables ---------------- */
const PG_BITS = 10, PG_WIDTH = 1 << PG_BITS, DP_BITS = 19, DP_WIDTH = 1 << DP_BITS, DP_BASE_BITS = DP_BITS - PG_BITS;
const EG_STEP = 0.375, EG_BITS = 7, EG_MUTE = (1 << EG_BITS) - 1, EG_MAX = EG_MUTE - 4;
const DAMPER_RATE = 12;
const EXP = new Uint16Array(256); for (let x = 0; x < 256; x++) EXP[x] = Math.round((Math.pow(2, x / 256) - 1) * 1024);
const FULLSIN = new Uint16Array(PG_WIDTH), HALFSIN = new Uint16Array(PG_WIDTH);
for (let x = 0; x < PG_WIDTH / 4; x++) FULLSIN[x] = Math.round(-Math.log2(Math.sin((x + 0.5) * Math.PI / (PG_WIDTH / 4) / 2)) * 256);
for (let x = 0; x < PG_WIDTH / 4; x++) FULLSIN[PG_WIDTH / 4 + x] = FULLSIN[PG_WIDTH / 4 - x - 1];
for (let x = 0; x < PG_WIDTH / 2; x++) FULLSIN[PG_WIDTH / 2 + x] = 0x8000 | FULLSIN[x];
for (let x = 0; x < PG_WIDTH / 2; x++) HALFSIN[x] = FULLSIN[x];
for (let x = PG_WIDTH / 2; x < PG_WIDTH; x++) HALFSIN[x] = 0xFFF;
const WAVES = [FULLSIN, HALFSIN];
const PM = [[0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0, -1, 0], [0, 1, 2, 1, 0, -1, -2, -1], [0, 1, 3, 1, 0, -1, -3, -1],
  [0, 2, 4, 2, 0, -2, -4, -2], [0, 2, 5, 2, 0, -2, -5, -2], [0, 3, 6, 3, 0, -3, -6, -3], [0, 3, 7, 3, 0, -3, -7, -3]];
const AM = []; { for (let v = 0; v <= 12; v++) for (let i = 0; i < 8; i++) AM.push(v); AM.length = 104; AM.push(13, 13, 13); for (let v = 12; v >= 0; v--) for (let i = 0; i < 8; i++) AM.push(v); AM.length = 210; }
const EGS = [[0, 1, 0, 1, 0, 1, 0, 1], [0, 1, 0, 1, 1, 1, 0, 1], [0, 1, 1, 1, 0, 1, 1, 1], [0, 1, 1, 1, 1, 1, 1, 1]];
const ML = [1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 20, 24, 24, 30, 30];
const KL = [0, 9, 12, 13.875, 15, 16.125, 16.875, 17.625, 18, 18.75, 19.125, 19.5, 19.875, 20.25, 20.625, 21].map(x => x * 2);
// total level + key scale level → attenuation in EG steps: TLL[(block<<4)|fnum>>5][TL][KL]
const TLL = []; for (let bf = 0; bf < 128; bf++) { const fn = bf & 15, blk = bf >> 4, row = [];
  for (let tl = 0; tl < 64; tl++) { const r = []; for (let kl = 0; kl < 4; kl++) {
    if (kl === 0) r.push(tl << 1); else { const tmp = Math.trunc(KL[fn] - 6 * (7 - blk)); r.push(tmp <= 0 ? tl << 1 : Math.trunc((tmp >> (3 - kl)) / EG_STEP) + (tl << 1)); } }
    row.push(r); } TLL.push(row); }
const ATTACK = 0, DECAY = 1, SUSTAIN = 2, RELEASE = 3, DAMP = 4;
const NULL_PATCH = { AM: 0, PM: 0, EG: 0, KR: 0, ML: 0, KL: 0, TL: 0, FB: 0, WS: 0, AR: 0, DR: 0, SL: 0, RR: 0 };
function dumpToPatch(d) {
  const m = { AM: d[0] >> 7 & 1, PM: d[0] >> 6 & 1, EG: d[0] >> 5 & 1, KR: d[0] >> 4 & 1, ML: d[0] & 15, KL: d[2] >> 6 & 3, TL: d[2] & 63, FB: d[3] & 7, WS: d[3] >> 3 & 1, AR: d[4] >> 4, DR: d[4] & 15, SL: d[6] >> 4, RR: d[6] & 15 };
  const c = { AM: d[1] >> 7 & 1, PM: d[1] >> 6 & 1, EG: d[1] >> 5 & 1, KR: d[1] >> 4 & 1, ML: d[1] & 15, KL: d[3] >> 6 & 3, TL: 0, FB: 0, WS: d[3] >> 4 & 1, AR: d[5] >> 4, DR: d[5] & 15, SL: d[7] >> 4, RR: d[7] & 15 };
  return [m, c];
}
const lookupExp = i => { const t = EXP[(i & 0xFF) ^ 0xFF] + 1024, res = t >> ((i & 0x7F00) >> 8); return ((i & 0x8000) ? ~res : res) << 1; };

class Slot {
  constructor(n) { this.type = n & 1; this.reset(); }
  reset() {
    this.wave = FULLSIN; this.phase = 0; this.o0 = 0; this.o1 = 0; this.eg = RELEASE; this.egShift = 0; this.rks = 0; this.tll = 0;
    this.key = 0; this.sus = 0; this.bf = 0; this.blk = 0; this.fnum = 0; this.volume = 0; this.pgOut = 0; this.egOut = EG_MUTE;
    this.p = NULL_PATCH; this.upd = 0; this.rh = 0; this.rl = 0;
  }
  rate() {
    if (!(this.type & 1) && !this.key) return 0;
    const p = this.p;
    switch (this.eg) { case ATTACK: return p.AR; case DECAY: return p.DR; case SUSTAIN: return p.EG ? 0 : p.RR;
      case RELEASE: return this.sus ? 5 : p.EG ? p.RR : 7; case DAMP: return DAMPER_RATE; default: return 0; }
  }
  commit() {
    const u = this.upd, p = this.p;
    if (u & 1) this.wave = WAVES[p.WS];
    if (u & 2) this.tll = TLL[this.bf >> 5][this.type & 1 ? this.volume : p.TL][p.KL];
    if (u & 4) { const k = this.bf >> 8; this.rks = p.KR ? k : k >> 2; }
    if (u & 12) {
      const r = this.rate();
      if (r === 0) { this.egShift = 0; this.rh = 0; this.rl = 0; this.upd = 0; return; }
      this.rh = Math.min(15, r + (this.rks >> 2)); this.rl = this.rks & 3;
      this.egShift = this.eg === ATTACK ? (this.rh > 0 && this.rh < 12 ? 13 - this.rh : 0) : (this.rh < 13 ? 13 - this.rh : 0);
    }
    this.upd = 0;
  }
  attackStep(c) {
    switch (this.rh) { case 12: return 4 - EGS[this.rl][(c & 0xC) >> 1]; case 13: return 3 - EGS[this.rl][(c & 0xC) >> 1];
      case 14: return 2 - EGS[this.rl][(c & 0xC) >> 1]; case 0: case 15: return 0; default: return EGS[this.rl][(c >> this.egShift) & 7] ? 4 : 0; }
  }
  decayStep(c) {
    switch (this.rh) { case 0: return 0; case 13: return EGS[this.rl][((c & 0xC) >> 1) | (c & 1)]; case 14: return EGS[this.rl][(c & 0xC) >> 1] + 1;
      case 15: return 2; default: return EGS[this.rl][(c >> this.egShift) & 7]; }
  }
  start() { if (Math.min(15, this.p.AR + (this.rks >> 2)) === 15) { this.eg = DECAY; this.egOut = 0; } else this.eg = ATTACK; this.upd |= 8; }
  envelope(buddy, c) {
    const mask = (1 << this.egShift) - 1;
    if (this.eg === ATTACK) {
      if (this.egOut > 0 && this.rh > 0 && (c & mask & ~3) === 0) { const s = this.attackStep(c); if (s > 0) this.egOut = Math.max(0, this.egOut - (this.egOut >> s) - 1); }
    } else if (this.rh > 0 && (c & mask) === 0) this.egOut = Math.min(EG_MUTE, this.egOut + this.decayStep(c));
    switch (this.eg) {
      case DAMP: if (this.egOut >= EG_MAX && (c & mask) === 0) { this.start(); if (this.type & 1) { this.phase = 0; if (buddy) buddy.phase = 0; } } break;
      case ATTACK: if (this.egOut === 0) { this.eg = DECAY; this.upd |= 8; } break;
      case DECAY: if ((this.egOut >> 3) === this.p.SL) { this.eg = SUSTAIN; this.upd |= 8; } break;
    }
  }
  phaseStep(pmPhase) {
    const pm = this.p.PM ? PM[(this.fnum >> 6) & 7][(pmPhase >> 10) & 7] : 0;
    this.phase = (this.phase + ((((this.fnum & 0x1FF) * 2 + pm) * ML[this.p.ML]) << this.blk >> 2)) & (DP_WIDTH - 1);
    this.pgOut = this.phase >> DP_BASE_BITS;
  }
  lin(h, am) { if (this.egOut > EG_MAX) return 0; return lookupExp(h + (Math.min(EG_MUTE, this.egOut + this.tll + am) << 4)); }
}

/* ---------------- the chip ---------------- */
const STEP = 36;                    // CPU cycles per OPLL output (1789773 × 72 / 3579545)
const K = 0.15 / 2047;              // one channel's full swing ≈ twice a full 2A03 square's (see claude/chipstudio-spec.md)
class VRC7 {
  constructor(bus) { this.bus = bus; this.mute = 0; this.lv = new Float32Array(6); this.reset(); }
  reset() {
    this.reg = new Uint8Array(0x40); this.adr = 0; this.slot = []; for (let i = 0; i < 12; i++) this.slot.push(new Slot(i));
    this.patch = [NULL_PATCH, NULL_PATCH]; for (const d of ROM) this.patch.push(...dumpToPatch(d));
    this.patch[0] = Object.assign({}, NULL_PATCH); this.patch[1] = Object.assign({}, NULL_PATCH);
    this.pn = new Uint8Array(6); this.keys = 0; this.egc = 0; this.pmP = 0; this.amP = 0; this.lfoAm = 0;
    this.next = 0; this.out = 0; this.chOut = new Int32Array(6); this.act = false; this.idle = 0;
    for (let c = 0; c < 6; c++) this.setPatch(c, 0);
  }
  mod(c) { return this.slot[c << 1]; } car(c) { return this.slot[(c << 1) | 1]; }
  setPatch(c, n) { this.pn[c] = n; this.mod(c).p = this.patch[n * 2]; this.car(c).p = this.patch[n * 2 + 1]; this.mod(c).upd |= 255; this.car(c).upd |= 255; }
  userChanged(slotSel, flags) { for (let c = 0; c < 6; c++) if (this.pn[c] === 0) (slotSel ? this.car(c) : this.mod(c)).upd |= flags; }
  keyStatus() {
    let k = 0; for (let c = 0; c < 6; c++) if (this.reg[0x20 + c] & 0x10) k |= 3 << (c * 2);
    const ch = this.keys ^ k;
    for (let i = 0; i < 12; i++) if (ch >> i & 1) {
      const s = this.slot[i];
      if (k >> i & 1) { s.key = 1; s.eg = DAMP; s.upd |= 8; } else { s.key = 0; if (s.type & 1) { s.eg = RELEASE; s.upd |= 8; } }
    }
    this.keys = k;
  }
  setReg(r, d) {
    if (r >= 0x40) return;
    this.reg[r] = d; const P0 = this.patch[0], P1 = this.patch[1];
    switch (r) {
      case 0: case 1: { const p = r ? P1 : P0; p.AM = d >> 7 & 1; p.PM = d >> 6 & 1; p.EG = d >> 5 & 1; p.KR = d >> 4 & 1; p.ML = d & 15; this.userChanged(r, 12); break; }
      case 2: P0.KL = d >> 6 & 3; P0.TL = d & 63; this.userChanged(0, 2); break;
      case 3: P1.KL = d >> 6 & 3; P1.WS = d >> 4 & 1; P0.WS = d >> 3 & 1; P0.FB = d & 7; this.userChanged(0, 1); this.userChanged(1, 3); break;
      case 4: case 5: { const p = r === 4 ? P0 : P1; p.AR = d >> 4; p.DR = d & 15; this.userChanged(r - 4, 8); break; }
      case 6: case 7: { const p = r === 6 ? P0 : P1; p.SL = d >> 4; p.RR = d & 15; this.userChanged(r - 6, 8); break; }
      default:
        if (r >= 0x10 && r <= 0x15) { const c = r - 0x10; this.setFnum(c, d + ((this.reg[0x20 + c] & 1) << 8)); }
        else if (r >= 0x20 && r <= 0x25) {
          const c = r - 0x20; this.setFnum(c, ((d & 1) << 8) + this.reg[0x10 + c]);
          for (const s of [this.mod(c), this.car(c)]) { s.blk = (d >> 1) & 7; s.bf = (s.blk << 9) | (s.bf & 0x1FF); s.upd |= 14; }
          const car = this.car(c); car.sus = (d >> 5) & 1; car.upd |= 8;
          this.keyStatus();
        } else if (r >= 0x30 && r <= 0x35) { const c = r - 0x30; this.setPatch(c, d >> 4); const car = this.car(c); car.volume = (d & 15) << 2; car.upd |= 2; }
    }
  }
  setFnum(c, f) { for (const s of [this.mod(c), this.car(c)]) { s.fnum = f; s.bf = (s.bf & 0xE00) | (f & 0x1FF); s.upd |= 14; } }
  // one output of the core (emu2413 update_output for channels 1-6)
  tick() {
    this.pmP = (this.pmP + 1) | 0; this.amP = (this.amP + 1) | 0; this.lfoAm = AM[(this.amP >>> 6) % 210];
    this.egc = (this.egc + 1) & 0xFFFF;
    const S = this.slot;
    for (let i = 0; i < 12; i++) { const s = S[i], b = S[i ^ 1]; if (s.upd) s.commit(); s.envelope(b, this.egc); s.phaseStep(this.pmP); }
    let sum = 0; const m = this.mute;
    for (let c = 0; c < 6; c++) {
      const md = S[c << 1], cr = S[(c << 1) | 1];
      const fb = md.p.FB > 0 ? (md.o1 + md.o0) >> (9 - md.p.FB) : 0;
      md.o1 = md.o0; md.o0 = md.lin(md.wave[(md.pgOut + fb) & (PG_WIDTH - 1)], md.p.AM ? this.lfoAm : 0);
      const fm = md.o0;
      cr.o1 = cr.o0; cr.o0 = cr.lin(cr.wave[(cr.pgOut + 2 * (fm >> 1)) & (PG_WIDTH - 1)], cr.p.AM ? this.lfoAm : 0);
      const o = -(cr.o0) >> 1; this.chOut[c] = o; this.lv[c] = Math.abs(o) / 2047;
      if (!(m >> c & 1)) sum += o;
    }
    return sum;
  }
  run(tEnd) {
    while (this.next < tEnd) {
      const o = this.tick() * K;
      if (o !== this.out) { this.bus.add(this.next, o - this.out); this.out = o; }
      this.next += STEP;
    }
  }
  write(a, v, t) { this.run(t); if (a === 0x9010) this.adr = v; else if (a === 0x9030) this.setReg(this.adr, v); }
  // a register by number (the sequencer's pseudo address 0x10000 | r)
  writeReg(r, v, t) { this.run(t); this.setReg(r, v); }
  end(len) { this.run(len); this.next -= len; }
}
CS.VRC7 = VRC7;
})(typeof globalThis !== 'undefined' ? globalThis : this);
