/* BIT8YTE — a 6502 (the NES's 2A03 core, no decimal mode) to run an NSF's own driver when a file is read (io/nsfin.js).
   Every official instruction and the stable unofficial ones that sound drivers are known to use (NOPs of each size,
   LAX, SAX, DCP, ISC, SLO, RLA, SRE, RRA, ANC, ALR, ARR, AXS, SBC $EB). Memory goes through rd(a) / wr(a, v); cycles are
   counted so a play call can be cut off if a driver never returns. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
// addressing modes: 0 imp/acc, 1 imm, 2 zp, 3 zpx, 4 zpy, 5 abs, 6 abx, 7 aby, 8 ind, 9 izx, 10 izy, 11 rel
const MODE = [], OP = [], CYC = [];
function def(op, name, mode, cyc) { OP[op] = name; MODE[op] = mode; CYC[op] = cyc; }
// [name, [opcode, mode, cycles]…]
const T = {
  ADC: [[0x69, 1, 2], [0x65, 2, 3], [0x75, 3, 4], [0x6D, 5, 4], [0x7D, 6, 4], [0x79, 7, 4], [0x61, 9, 6], [0x71, 10, 5]],
  AND: [[0x29, 1, 2], [0x25, 2, 3], [0x35, 3, 4], [0x2D, 5, 4], [0x3D, 6, 4], [0x39, 7, 4], [0x21, 9, 6], [0x31, 10, 5]],
  ASL: [[0x0A, 0, 2], [0x06, 2, 5], [0x16, 3, 6], [0x0E, 5, 6], [0x1E, 6, 7]],
  BCC: [[0x90, 11, 2]], BCS: [[0xB0, 11, 2]], BEQ: [[0xF0, 11, 2]], BMI: [[0x30, 11, 2]], BNE: [[0xD0, 11, 2]], BPL: [[0x10, 11, 2]], BVC: [[0x50, 11, 2]], BVS: [[0x70, 11, 2]],
  BIT: [[0x24, 2, 3], [0x2C, 5, 4]], BRK: [[0x00, 0, 7]],
  CLC: [[0x18, 0, 2]], CLD: [[0xD8, 0, 2]], CLI: [[0x58, 0, 2]], CLV: [[0xB8, 0, 2]], SEC: [[0x38, 0, 2]], SED: [[0xF8, 0, 2]], SEI: [[0x78, 0, 2]],
  CMP: [[0xC9, 1, 2], [0xC5, 2, 3], [0xD5, 3, 4], [0xCD, 5, 4], [0xDD, 6, 4], [0xD9, 7, 4], [0xC1, 9, 6], [0xD1, 10, 5]],
  CPX: [[0xE0, 1, 2], [0xE4, 2, 3], [0xEC, 5, 4]], CPY: [[0xC0, 1, 2], [0xC4, 2, 3], [0xCC, 5, 4]],
  DEC: [[0xC6, 2, 5], [0xD6, 3, 6], [0xCE, 5, 6], [0xDE, 6, 7]], DEX: [[0xCA, 0, 2]], DEY: [[0x88, 0, 2]],
  EOR: [[0x49, 1, 2], [0x45, 2, 3], [0x55, 3, 4], [0x4D, 5, 4], [0x5D, 6, 4], [0x59, 7, 4], [0x41, 9, 6], [0x51, 10, 5]],
  INC: [[0xE6, 2, 5], [0xF6, 3, 6], [0xEE, 5, 6], [0xFE, 6, 7]], INX: [[0xE8, 0, 2]], INY: [[0xC8, 0, 2]],
  JMP: [[0x4C, 5, 3], [0x6C, 8, 5]], JSR: [[0x20, 5, 6]],
  LDA: [[0xA9, 1, 2], [0xA5, 2, 3], [0xB5, 3, 4], [0xAD, 5, 4], [0xBD, 6, 4], [0xB9, 7, 4], [0xA1, 9, 6], [0xB1, 10, 5]],
  LDX: [[0xA2, 1, 2], [0xA6, 2, 3], [0xB6, 4, 4], [0xAE, 5, 4], [0xBE, 7, 4]],
  LDY: [[0xA0, 1, 2], [0xA4, 2, 3], [0xB4, 3, 4], [0xAC, 5, 4], [0xBC, 6, 4]],
  LSR: [[0x4A, 0, 2], [0x46, 2, 5], [0x56, 3, 6], [0x4E, 5, 6], [0x5E, 6, 7]],
  ORA: [[0x09, 1, 2], [0x05, 2, 3], [0x15, 3, 4], [0x0D, 5, 4], [0x1D, 6, 4], [0x19, 7, 4], [0x01, 9, 6], [0x11, 10, 5]],
  PHA: [[0x48, 0, 3]], PHP: [[0x08, 0, 3]], PLA: [[0x68, 0, 4]], PLP: [[0x28, 0, 4]],
  ROL: [[0x2A, 0, 2], [0x26, 2, 5], [0x36, 3, 6], [0x2E, 5, 6], [0x3E, 6, 7]],
  ROR: [[0x6A, 0, 2], [0x66, 2, 5], [0x76, 3, 6], [0x6E, 5, 6], [0x7E, 6, 7]],
  RTI: [[0x40, 0, 6]], RTS: [[0x60, 0, 6]],
  SBC: [[0xE9, 1, 2], [0xE5, 2, 3], [0xF5, 3, 4], [0xED, 5, 4], [0xFD, 6, 4], [0xF9, 7, 4], [0xE1, 9, 6], [0xF1, 10, 5], [0xEB, 1, 2]],
  STA: [[0x85, 2, 3], [0x95, 3, 4], [0x8D, 5, 4], [0x9D, 6, 5], [0x99, 7, 5], [0x81, 9, 6], [0x91, 10, 6]],
  STX: [[0x86, 2, 3], [0x96, 4, 4], [0x8E, 5, 4]], STY: [[0x84, 2, 3], [0x94, 3, 4], [0x8C, 5, 4]],
  TAX: [[0xAA, 0, 2]], TAY: [[0xA8, 0, 2]], TSX: [[0xBA, 0, 2]], TXA: [[0x8A, 0, 2]], TXS: [[0x9A, 0, 2]], TYA: [[0x98, 0, 2]],
  NOP: [[0xEA, 0, 2], [0x1A, 0, 2], [0x3A, 0, 2], [0x5A, 0, 2], [0x7A, 0, 2], [0xDA, 0, 2], [0xFA, 0, 2],
        [0x80, 1, 2], [0x82, 1, 2], [0x89, 1, 2], [0xC2, 1, 2], [0xE2, 1, 2], [0x04, 2, 3], [0x44, 2, 3], [0x64, 2, 3],
        [0x14, 3, 4], [0x34, 3, 4], [0x54, 3, 4], [0x74, 3, 4], [0xD4, 3, 4], [0xF4, 3, 4], [0x0C, 5, 4],
        [0x1C, 6, 4], [0x3C, 6, 4], [0x5C, 6, 4], [0x7C, 6, 4], [0xDC, 6, 4], [0xFC, 6, 4]],
  LAX: [[0xA7, 2, 3], [0xB7, 4, 4], [0xAF, 5, 4], [0xBF, 7, 4], [0xA3, 9, 6], [0xB3, 10, 5], [0xAB, 1, 2]],
  SAX: [[0x87, 2, 3], [0x97, 4, 4], [0x8F, 5, 4], [0x83, 9, 6]],
  DCP: [[0xC7, 2, 5], [0xD7, 3, 6], [0xCF, 5, 6], [0xDF, 6, 7], [0xDB, 7, 7], [0xC3, 9, 8], [0xD3, 10, 8]],
  ISC: [[0xE7, 2, 5], [0xF7, 3, 6], [0xEF, 5, 6], [0xFF, 6, 7], [0xFB, 7, 7], [0xE3, 9, 8], [0xF3, 10, 8]],
  SLO: [[0x07, 2, 5], [0x17, 3, 6], [0x0F, 5, 6], [0x1F, 6, 7], [0x1B, 7, 7], [0x03, 9, 8], [0x13, 10, 8]],
  RLA: [[0x27, 2, 5], [0x37, 3, 6], [0x2F, 5, 6], [0x3F, 6, 7], [0x3B, 7, 7], [0x23, 9, 8], [0x33, 10, 8]],
  SRE: [[0x47, 2, 5], [0x57, 3, 6], [0x4F, 5, 6], [0x5F, 6, 7], [0x5B, 7, 7], [0x43, 9, 8], [0x53, 10, 8]],
  RRA: [[0x67, 2, 5], [0x77, 3, 6], [0x6F, 5, 6], [0x7F, 6, 7], [0x7B, 7, 7], [0x63, 9, 8], [0x73, 10, 8]],
  ANC: [[0x0B, 1, 2], [0x2B, 1, 2]], ALR: [[0x4B, 1, 2]], ARR: [[0x6B, 1, 2]], AXS: [[0xCB, 1, 2]],
};
for (const k in T) for (const [op, m, c] of T[k]) def(op, k, m, c);

class CPU {
  constructor(rd, wr) { this.rd = rd; this.wr = wr; this.a = 0; this.x = 0; this.y = 0; this.s = 0xFD; this.p = 0x24; this.pc = 0; this.cyc = 0; this.bad = 0; }
  push(v) { this.wr(0x100 | this.s, v & 255); this.s = (this.s - 1) & 255; }
  pull() { this.s = (this.s + 1) & 255; return this.rd(0x100 | this.s); }
  nz(v) { v &= 255; this.p = (this.p & 0x7D) | (v & 0x80) | (v ? 0 : 2); return v; }
  /* calls the routine at addr with A and X set and returns when it does (RTS to the sentinel), or after `limit` cycles.
     Returns true when it returned. */
  call(addr, a, x, limit) {
    this.a = a & 255; this.x = x & 255; this.y = 0;
    const back = 0x5FF5;   // a sentinel return address no driver runs code at (the NSF bank registers sit just above)
    this.push((back - 1) >> 8); this.push((back - 1) & 255);
    this.pc = addr; const end = this.cyc + (limit || 4e6);
    while (this.cyc < end) { if (this.pc === back) return true; this.step(); }
    return false;
  }
  adc(v) { const c = this.p & 1, r = this.a + v + c; this.p = (this.p & 0x3C) | (r > 255 ? 1 : 0) | ((~(this.a ^ v) & (this.a ^ r) & 0x80) ? 0x40 : 0); this.a = this.nz(r); this.p |= 0; }
  cmp(r, v) { const d = r - v; this.p = (this.p & 0x7C) | (d >= 0 ? 1 : 0); this.nz(d); }
  step() {
    const rd = this.rd, op = rd(this.pc), m = MODE[op], name = OP[op];
    this.pc = (this.pc + 1) & 0xFFFF;
    if (!name) { this.bad++; this.cyc += 2; return; }   // a jam / unknown opcode: skipped
    let ad = -1, c = CYC[op];
    const b1 = () => { const v = rd(this.pc); this.pc = (this.pc + 1) & 0xFFFF; return v; };
    const w16 = () => { const lo = b1(); return lo | (b1() << 8); };
    switch (m) {
      case 1: ad = this.pc; this.pc = (this.pc + 1) & 0xFFFF; break;
      case 2: ad = b1(); break;
      case 3: ad = (b1() + this.x) & 255; break;
      case 4: ad = (b1() + this.y) & 255; break;
      case 5: ad = w16(); break;
      case 6: { const b = w16(); ad = (b + this.x) & 0xFFFF; if ((b ^ ad) & 0x100 && c === 4) c++; break; }
      case 7: { const b = w16(); ad = (b + this.y) & 0xFFFF; if ((b ^ ad) & 0x100 && c === 4) c++; break; }
      case 8: { const p = w16(); ad = rd(p) | (rd((p & 0xFF00) | ((p + 1) & 255)) << 8); break; }
      case 9: { const z = (b1() + this.x) & 255; ad = rd(z) | (rd((z + 1) & 255) << 8); break; }
      case 10: { const z = b1(), b = rd(z) | (rd((z + 1) & 255) << 8); ad = (b + this.y) & 0xFFFF; if ((b ^ ad) & 0x100 && c === 5) c++; break; }
      case 11: { const o = b1(); ad = (this.pc + (o < 128 ? o : o - 256)) & 0xFFFF; break; }
    }
    this.cyc += c;
    const R = () => rd(ad), W = v => this.wr(ad, v & 255);
    const br = f => { if (f) { this.cyc += ((this.pc ^ ad) & 0xFF00) ? 2 : 1; this.pc = ad; } };
    const asl = v => { this.p = (this.p & 0xFE) | (v >> 7); return this.nz(v << 1); };
    const lsr = v => { this.p = (this.p & 0xFE) | (v & 1); return this.nz(v >> 1); };
    const rol = v => { const r = (v << 1) | (this.p & 1); this.p = (this.p & 0xFE) | (v >> 7); return this.nz(r); };
    const ror = v => { const r = (v >> 1) | ((this.p & 1) << 7); this.p = (this.p & 0xFE) | (v & 1); return this.nz(r); };
    switch (name) {
      case 'ADC': this.adc(R()); break;
      case 'SBC': this.adc(R() ^ 255); break;
      case 'AND': this.a = this.nz(this.a & R()); break;
      case 'ORA': this.a = this.nz(this.a | R()); break;
      case 'EOR': this.a = this.nz(this.a ^ R()); break;
      case 'ASL': if (m === 0) this.a = asl(this.a); else W(asl(R())); break;
      case 'LSR': if (m === 0) this.a = lsr(this.a); else W(lsr(R())); break;
      case 'ROL': if (m === 0) this.a = rol(this.a); else W(rol(R())); break;
      case 'ROR': if (m === 0) this.a = ror(this.a); else W(ror(R())); break;
      case 'BCC': br(!(this.p & 1)); break; case 'BCS': br(this.p & 1); break;
      case 'BNE': br(!(this.p & 2)); break; case 'BEQ': br(this.p & 2); break;
      case 'BPL': br(!(this.p & 0x80)); break; case 'BMI': br(this.p & 0x80); break;
      case 'BVC': br(!(this.p & 0x40)); break; case 'BVS': br(this.p & 0x40); break;
      case 'BIT': { const v = R(); this.p = (this.p & 0x3D) | (v & 0xC0) | ((v & this.a) ? 0 : 2); break; }
      case 'BRK': { this.pc = (this.pc + 1) & 0xFFFF; this.push(this.pc >> 8); this.push(this.pc & 255); this.push(this.p | 0x30); this.p |= 4; this.pc = rd(0xFFFE) | (rd(0xFFFF) << 8); break; }
      case 'CLC': this.p &= ~1; break; case 'SEC': this.p |= 1; break;
      case 'CLD': this.p &= ~8; break; case 'SED': this.p |= 8; break;
      case 'CLI': this.p &= ~4; break; case 'SEI': this.p |= 4; break;
      case 'CLV': this.p &= ~0x40; break;
      case 'CMP': this.cmp(this.a, R()); break; case 'CPX': this.cmp(this.x, R()); break; case 'CPY': this.cmp(this.y, R()); break;
      case 'DEC': W(this.nz(R() - 1)); break; case 'INC': W(this.nz(R() + 1)); break;
      case 'DEX': this.x = this.nz(this.x - 1); break; case 'DEY': this.y = this.nz(this.y - 1); break;
      case 'INX': this.x = this.nz(this.x + 1); break; case 'INY': this.y = this.nz(this.y + 1); break;
      case 'JMP': this.pc = ad; break;
      case 'JSR': { const r = (this.pc - 1) & 0xFFFF; this.push(r >> 8); this.push(r & 255); this.pc = ad; break; }
      case 'RTS': { const lo = this.pull(); this.pc = (((this.pull() << 8) | lo) + 1) & 0xFFFF; break; }
      case 'RTI': { this.p = (this.pull() & 0xEF) | 0x20; const lo = this.pull(); this.pc = (this.pull() << 8) | lo; break; }
      case 'LDA': this.a = this.nz(R()); break; case 'LDX': this.x = this.nz(R()); break; case 'LDY': this.y = this.nz(R()); break;
      case 'STA': W(this.a); break; case 'STX': W(this.x); break; case 'STY': W(this.y); break;
      case 'PHA': this.push(this.a); break; case 'PHP': this.push(this.p | 0x30); break;
      case 'PLA': this.a = this.nz(this.pull()); break; case 'PLP': this.p = (this.pull() & 0xEF) | 0x20; break;
      case 'TAX': this.x = this.nz(this.a); break; case 'TAY': this.y = this.nz(this.a); break;
      case 'TXA': this.a = this.nz(this.x); break; case 'TYA': this.a = this.nz(this.y); break;
      case 'TSX': this.x = this.nz(this.s); break; case 'TXS': this.s = this.x; break;
      case 'NOP': if (m !== 0 && m !== 1) R(); break;
      case 'LAX': this.a = this.x = this.nz(R()); break;
      case 'SAX': W(this.a & this.x); break;
      case 'DCP': { const v = (R() - 1) & 255; W(v); this.cmp(this.a, v); break; }
      case 'ISC': { const v = (R() + 1) & 255; W(v); this.adc(v ^ 255); break; }
      case 'SLO': { const v = asl(R()); W(v); this.a = this.nz(this.a | v); break; }
      case 'RLA': { const v = rol(R()); W(v); this.a = this.nz(this.a & v); break; }
      case 'SRE': { const v = lsr(R()); W(v); this.a = this.nz(this.a ^ v); break; }
      case 'RRA': { const v = ror(R()); W(v); this.adc(v); break; }
      case 'ANC': this.a = this.nz(this.a & R()); this.p = (this.p & 0xFE) | (this.a >> 7); break;
      case 'ALR': this.a = lsr(this.a & R()); break;
      case 'ARR': { this.a = ror(this.a & R()); this.p = (this.p & 0xBE) | ((this.a >> 6) & 1) | (((this.a >> 6) ^ (this.a >> 5)) & 1 ? 0x40 : 0); break; }
      case 'AXS': { const v = (this.a & this.x) - R(); this.p = (this.p & 0xFE) | (v >= 0 ? 1 : 0); this.x = this.nz(v); break; }
    }
  }
}
CS.CPU6502 = CPU;
})(typeof globalThis !== 'undefined' ? globalThis : this);
