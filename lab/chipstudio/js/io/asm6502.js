/* CHIP STUDIO — a small two-pass 6502 assembler, enough for the NSF player (io/nsf.js) to be written as source here
   instead of as a hex string. Syntax: `label:`, `NAME = $1F`, `lda #$0F`, `sta $4015`, `lda tbl,x`, `lda (ptr),y`,
   `bne label`, `asl` (accumulator), `.byte 1,2,$FF`, `; comment`. Zero-page operands are used whenever the value fits
   and the instruction has a zero-page form. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
// opcode table: mode → opcode (imp, acc, imm, zp, zpx, zpy, abs, absx, absy, indx, indy, ind, rel)
const OP = {
  adc: { imm: 0x69, zp: 0x65, zpx: 0x75, abs: 0x6D, absx: 0x7D, absy: 0x79, indx: 0x61, indy: 0x71 },
  and: { imm: 0x29, zp: 0x25, zpx: 0x35, abs: 0x2D, absx: 0x3D, absy: 0x39, indx: 0x21, indy: 0x31 },
  asl: { acc: 0x0A, zp: 0x06, zpx: 0x16, abs: 0x0E, absx: 0x1E },
  lsr: { acc: 0x4A, zp: 0x46, zpx: 0x56, abs: 0x4E, absx: 0x5E },
  rol: { acc: 0x2A, zp: 0x26, zpx: 0x36, abs: 0x2E, absx: 0x3E }, ror: { acc: 0x6A, zp: 0x66, zpx: 0x76, abs: 0x6E, absx: 0x7E },
  bcc: { rel: 0x90 }, bcs: { rel: 0xB0 }, beq: { rel: 0xF0 }, bmi: { rel: 0x30 }, bne: { rel: 0xD0 }, bpl: { rel: 0x10 },
  clc: { imp: 0x18 }, sec: { imp: 0x38 }, cld: { imp: 0xD8 }, sei: { imp: 0x78 },
  cmp: { imm: 0xC9, zp: 0xC5, zpx: 0xD5, abs: 0xCD, absx: 0xDD, absy: 0xD9, indy: 0xD1 },
  cpx: { imm: 0xE0, zp: 0xE4, abs: 0xEC }, cpy: { imm: 0xC0, zp: 0xC4, abs: 0xCC },
  dec: { zp: 0xC6, zpx: 0xD6, abs: 0xCE, absx: 0xDE }, inc: { zp: 0xE6, zpx: 0xF6, abs: 0xEE, absx: 0xFE },
  dex: { imp: 0xCA }, dey: { imp: 0x88 }, inx: { imp: 0xE8 }, iny: { imp: 0xC8 },
  eor: { imm: 0x49, zp: 0x45, zpx: 0x55, abs: 0x4D, absx: 0x5D, absy: 0x59, indy: 0x51 },
  bit: { zp: 0x24, abs: 0x2C },
  ora: { imm: 0x09, zp: 0x05, zpx: 0x15, abs: 0x0D, absx: 0x1D, absy: 0x19, indy: 0x11 },
  jmp: { abs: 0x4C, ind: 0x6C }, jsr: { abs: 0x20 }, rts: { imp: 0x60 }, rti: { imp: 0x40 }, nop: { imp: 0xEA },
  lda: { imm: 0xA9, zp: 0xA5, zpx: 0xB5, abs: 0xAD, absx: 0xBD, absy: 0xB9, indx: 0xA1, indy: 0xB1 },
  ldx: { imm: 0xA2, zp: 0xA6, zpy: 0xB6, abs: 0xAE, absy: 0xBE },
  ldy: { imm: 0xA0, zp: 0xA4, zpx: 0xB4, abs: 0xAC, absx: 0xBC },
  sta: { zp: 0x85, zpx: 0x95, abs: 0x8D, absx: 0x9D, absy: 0x99, indx: 0x81, indy: 0x91 },
  stx: { zp: 0x86, zpy: 0x96, abs: 0x8E }, sty: { zp: 0x84, zpx: 0x94, abs: 0x8C },
  sbc: { imm: 0xE9, zp: 0xE5, abs: 0xED, absx: 0xFD, absy: 0xF9 },
  tax: { imp: 0xAA }, tay: { imp: 0xA8 }, txa: { imp: 0x8A }, tya: { imp: 0x98 }, tsx: { imp: 0xBA }, txs: { imp: 0x9A },
  pha: { imp: 0x48 }, pla: { imp: 0x68 }, php: { imp: 0x08 }, plp: { imp: 0x28 },
};
const SIZE = { imp: 1, acc: 1, imm: 2, zp: 2, zpx: 2, zpy: 2, abs: 3, absx: 3, absy: 3, indx: 2, indy: 2, ind: 3, rel: 2 };

function assemble(src, org, defs) {
  const sym = Object.assign({}, defs || {});
  const lines = src.split('\n').map(l => l.replace(/;.*$/, '').trim()).filter(Boolean);
  const val = (e, pass) => {
    e = e.trim();
    const lo = /^<(.*)$/.exec(e), hi = /^>(.*)$/.exec(e);
    if (lo) return val(lo[1], pass) & 255; if (hi) return (val(hi[1], pass) >> 8) & 255;
    const pm = /^(.+?)([+-])(\$?[0-9A-Fa-f]+|\d+)$/.exec(e);
    if (pm && !/^\$/.test(e)) { const a = val(pm[1], pass), b = val(pm[3], pass); return pm[2] === '+' ? a + b : a - b; }
    if (/^\$[0-9A-Fa-f]+$/.test(e)) return parseInt(e.slice(1), 16);
    if (/^%[01]+$/.test(e)) return parseInt(e.slice(1), 2);
    if (/^\d+$/.test(e)) return +e;
    if (e in sym) return sym[e];
    if (pass === 2) throw new Error('asm: unknown symbol ' + e);
    return 0xFFFF;   // a forward label (first pass): assume absolute
  };
  let out = [];
  for (let pass = 1; pass <= 2; pass++) {
    let pc = org; out = [];
    for (const raw of lines) {
      let l = raw;
      const lab = /^([A-Za-z_]\w*):\s*(.*)$/.exec(l); if (lab) { if (pass === 1) sym[lab[1]] = pc; l = lab[2]; if (!l) continue; }
      const eq = /^([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(l); if (eq) { sym[eq[1]] = val(eq[2], 2); continue; }
      if (/^\.byte\s/i.test(l)) { for (const b of l.slice(5).split(',')) { out.push(val(b, pass) & 255); pc++; } continue; }
      if (/^\.word\s/i.test(l)) { for (const b of l.slice(5).split(',')) { const v = val(b, pass); out.push(v & 255, (v >> 8) & 255); pc += 2; } continue; }
      const m = /^([a-z]{3})\s*(.*)$/i.exec(l); if (!m) throw new Error('asm: ' + raw);
      const mn = m[1].toLowerCase(), arg = m[2].trim(), O = OP[mn]; if (!O) throw new Error('asm: no ' + mn);
      let mode, v = 0;
      if (!arg) mode = O.imp != null ? 'imp' : 'acc';
      else if (arg.toLowerCase() === 'a') mode = 'acc';
      else if (arg[0] === '#') { mode = 'imm'; v = val(arg.slice(1), pass); }
      else if (/^\(.*\),\s*y$/i.test(arg)) { mode = 'indy'; v = val(arg.replace(/^\(|\),\s*y$/gi, ''), pass); }
      else if (/^\(.*,\s*x\)$/i.test(arg)) { mode = 'indx'; v = val(arg.replace(/^\(|,\s*x\)$/gi, ''), pass); }
      else if (/^\(.*\)$/.test(arg)) { mode = 'ind'; v = val(arg.slice(1, -1), pass); }
      else if (O.rel != null) { mode = 'rel'; v = val(arg, pass); }
      else {
        const ix = /^(.*),\s*([xy])$/i.exec(arg); const e = ix ? ix[1] : arg; v = val(e, pass);
        const r = ix ? ix[2].toLowerCase() : '';
        const zp = v < 256 && O['zp' + r] != null;
        mode = (zp ? 'zp' : 'abs') + r;
      }
      if (O[mode] == null) throw new Error('asm: ' + mn + ' has no ' + mode + ' (' + raw + ')');
      out.push(O[mode]);
      if (mode === 'rel') { const d = v - (pc + 2); if (pass === 2 && (d < -128 || d > 127)) throw new Error('asm: branch too far ' + raw); out.push(d & 255); }
      else if (SIZE[mode] === 2) out.push(v & 255);
      else if (SIZE[mode] === 3) out.push(v & 255, (v >> 8) & 255);
      pc += SIZE[mode];
    }
  }
  return { bytes: Uint8Array.from(out), sym };
}
CS.assemble = assemble;
})(typeof globalThis !== 'undefined' ? globalThis : this);
