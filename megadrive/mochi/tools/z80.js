// PETTANTAN! (Mega Drive): a very small Z80 assembler — only what the sound driver (tools/zdriver.js) uses.
// asm(source) -> { bytes: Uint8Array, labels }. Syntax: one instruction per line, "label:" before it, ";" comments,
// numbers 0x.. or decimal, symbols defined with "NAME equ value". Two passes, so labels may be used before they appear.
'use strict';
const R8 = { b: 0, c: 1, d: 2, e: 3, h: 4, l: 5, '(hl)': 6, a: 7 };
const R16 = { bc: 0, de: 1, hl: 2, sp: 3 };
const CC = { nz: 0, z: 1, nc: 2, c: 3 };
function asm(src) {
  const lines = src.split('\n').map(l => l.replace(/;.*/, '').trim());
  const sym = {};
  let out = [];
  const val = (s, pass) => {
    s = s.trim();
    const m = /^(.*?)([+-])(\d+|0x[0-9a-f]+)$/i.exec(s);
    if (m && !/^0x/i.test(s)) return val(m[1], pass) + (m[2] === '+' ? 1 : -1) * Number(m[3]);
    if (/^-?(0x[0-9a-f]+|\d+)$/i.test(s)) return Number(s);
    if (s in sym) return sym[s];
    if (pass === 2) throw new Error('z80: unknown symbol ' + s);
    return 0;
  };
  for (let pass = 1; pass <= 2; pass++) {
    out = []; let pc = 0;
    for (const raw of lines) {
      let l = raw; if (!l) continue;
      const lab = /^([A-Za-z_]\w*):\s*(.*)$/.exec(l);
      if (lab) { if (pass === 1) { if (lab[1] in sym) throw new Error('z80: label twice ' + lab[1]); } sym[lab[1]] = pc; l = lab[2]; if (!l) continue; }
      const eq = /^([A-Za-z_]\w*)\s+equ\s+(.+)$/i.exec(l);
      if (eq) { sym[eq[1]] = val(eq[2], pass); continue; }
      const [op, rest] = [l.split(/\s+/)[0].toLowerCase(), l.slice(l.split(/\s+/)[0].length).trim()];
      const a = rest ? rest.split(',').map(s => s.trim()) : [];
      const A0 = (a[0] || '').toLowerCase(), A1 = (a[1] || '').toLowerCase();
      const b = [];
      const n8 = s => b.push(val(s, pass) & 255);
      const n16 = s => { const v = val(s, pass); b.push(v & 255, (v >> 8) & 255); };
      const mem = s => /^\(.*\)$/.test(s) ? s.slice(1, -1) : null;
      const rel = s => { const d = val(s, pass) - (pc + 2); if (pass === 2 && (d < -128 || d > 127)) throw new Error('z80: jr out of range ' + s); b.push(d & 255); };
      switch (op) {
        case 'org': pc = val(rest, pass); while (out.length < pc) out.push(0); continue;
        case 'db': for (const x of a) n8(x); break;
        case 'ds': for (let i = 0; i < val(rest, pass); i++) b.push(0); break;
        case 'nop': b.push(0x00); break;
        case 'di': b.push(0xF3); break;
        case 'ei': b.push(0xFB); break;
        case 'halt': b.push(0x76); break;
        case 'im': b.push(0xED, [0x46, 0x56, 0x5E][val(rest, pass)]); break;
        case 'ret': b.push(0xC9); break;
        case 'exx': b.push(0xD9); break;
        case 'call': b.push(0xCD); n16(a[0]); break;
        case 'jp': if (a.length === 2) { b.push(0xC2 | (CC[A0] << 3)); n16(a[1]); } else { b.push(0xC3); n16(a[0]); } break;
        case 'jr': if (a.length === 2) { b.push(0x20 | (CC[A0] << 3)); rel(a[1]); } else { b.push(0x18); rel(a[0]); } break;
        case 'djnz': b.push(0x10); rel(a[0]); break;
        case 'push': b.push(A0 === 'af' ? 0xF5 : 0xC5 | (R16[A0] << 4)); break;
        case 'pop': b.push(A0 === 'af' ? 0xF1 : 0xC1 | (R16[A0] << 4)); break;
        case 'inc': case 'dec': {
          if (A0 in R16) b.push((op === 'inc' ? 0x03 : 0x0B) | (R16[A0] << 4));
          else if (A0 in R8) b.push((op === 'inc' ? 0x04 : 0x05) | (R8[A0] << 3));
          else throw new Error('z80: ' + l);
          break;
        }
        case 'add': case 'adc': case 'sub': case 'sbc': case 'and': case 'xor': case 'or': case 'cp': {
          const ALU = { add: 0, adc: 1, sub: 2, sbc: 3, and: 4, xor: 5, or: 6, cp: 7 }[op];
          if (op === 'add' && A0 === 'hl') { b.push(0x09 | (R16[A1] << 4)); break; }
          const s = a.length === 2 ? A1 : A0, so = a.length === 2 ? a[1] : a[0];
          if (s in R8) b.push(0x80 | (ALU << 3) | R8[s]); else { b.push(0xC6 | (ALU << 3)); n8(so); }
          break;
        }
        case 'rrca': b.push(0x0F); break;
        case 'rlca': b.push(0x07); break;
        case 'rra': b.push(0x1F); break;
        case 'srl': case 'rr': case 'rl': case 'sla': case 'sra': {
          const S = { rl: 2, rr: 3, sla: 4, sra: 5, srl: 7 }[op]; b.push(0xCB, (S << 3) | R8[A0]); break;
        }
        case 'ld': {
          const m0 = mem(a[0] || ''), m1 = mem(a[1] || ''); const l0 = m0 && m0.toLowerCase(), l1 = m1 && m1.toLowerCase();
          if (A0 in R8 && A1 in R8) { if (A0 === '(hl)' && A1 === '(hl)') throw new Error('z80: ld (hl),(hl)'); b.push(0x40 | (R8[A0] << 3) | R8[A1]); }
          else if (A0 in R8 && !m1) { b.push(0x06 | (R8[A0] << 3)); n8(a[1]); }
          else if (A0 === 'a' && m1 && (l1 === 'bc' || l1 === 'de')) b.push(l1 === 'bc' ? 0x0A : 0x1A);
          else if (m0 && (l0 === 'bc' || l0 === 'de') && A1 === 'a') b.push(l0 === 'bc' ? 0x02 : 0x12);
          else if (A0 === 'a' && m1) { b.push(0x3A); n16(m1); }
          else if (m0 && A1 === 'a' && !/^iy/.test(l0)) { b.push(0x32); n16(m0); }
          else if (A0 === 'hl' && m1) { b.push(0x2A); n16(m1); }
          else if (m0 && A1 === 'hl') { b.push(0x22); n16(m0); }
          else if (A0 in R16 && m1) { b.push(0xED, 0x4B | (R16[A0] << 4)); n16(m1); }
          else if (m0 && A1 in R16) { b.push(0xED, 0x43 | (R16[A1] << 4)); n16(m0); }
          else if (A0 in R16 && !m1) { b.push(0x01 | (R16[A0] << 4)); n16(a[1]); }
          else if (A0 === 'iy' && !m1) { b.push(0xFD, 0x21); n16(a[1]); }
          else if (m0 && /^iy/.test(l0)) { const d = val(m0.slice(2) || '0', pass); if (A1 in R8) b.push(0xFD, 0x70 | R8[A1], d & 255); else { b.push(0xFD, 0x36, d & 255); n8(a[1]); } }
          else throw new Error('z80: ' + l);
          break;
        }
        default: throw new Error('z80: unknown ' + l);
      }
      if (pass === 2) out.push(...b); else out.push(...b);
      pc += b.length;
    }
  }
  return { bytes: Uint8Array.from(out), labels: sym };
}
module.exports = { asm };
