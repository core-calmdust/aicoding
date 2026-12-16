// GHOST TRAIN (SFC): a small SPC700 assembler for the sound driver (src/spc/driver.spc), our own (claude/sfc-ghost-spec.md §10).
//   const A = require('./spcasm'); const r = A.assemble(text, { org: 0x200, syms: { NAME: value } }) → { bytes, syms }
// Syntax (one statement a line, ';' comments):
//   label:                 NAME = expr            .org expr     .db expr, …     .dw expr, …     .ds n
//   mov a,#imm    mov a,dp    mov a,!abs    mov a,dp+x    mov a,!abs+x    mov a,!abs+y    mov a,[dp]+y    mov a,[dp+x]
//   mov a,(x)    mov (x),a    mov dp,#imm    mov dp,dp    movw ya,dp    set1 dp.b    bbs dp.b,label    cbne dp,label …
// '!' marks an absolute (16-bit) address; a plain number is a direct-page address. Expressions are JavaScript over the
// symbols (labels, '=' constants and opts.syms); '<expr' is the low byte, '>expr' the high byte.
'use strict';

const T = {};   // 'mnem pattern' → [opcode, kind of the operand bytes]
const def = (k, op, ...args) => { T[k] = [op, args]; };
// operand kinds: 'd' dp byte, 'i' imm, 'w' abs word, 'r' rel, 'dd' (src dp, dst dp) as written dst,src → bytes src,dst
// ---- mov
def('mov a,#', 0xE8, 'i'); def('mov a,(x)', 0xE6); def('mov a,(x)+', 0xBF); def('mov a,d', 0xE4, 'd'); def('mov a,d+x', 0xF4, 'd');
def('mov a,!w', 0xE5, 'w'); def('mov a,!w+x', 0xF5, 'w'); def('mov a,!w+y', 0xF6, 'w'); def('mov a,[d+x]', 0xE7, 'd'); def('mov a,[d]+y', 0xF7, 'd');
def('mov x,#', 0xCD, 'i'); def('mov x,d', 0xF8, 'd'); def('mov x,d+y', 0xF9, 'd'); def('mov x,!w', 0xE9, 'w');
def('mov y,#', 0x8D, 'i'); def('mov y,d', 0xEB, 'd'); def('mov y,d+x', 0xFB, 'd'); def('mov y,!w', 0xEC, 'w');
def('mov (x),a', 0xC6); def('mov (x)+,a', 0xAF); def('mov d,a', 0xC4, 'd'); def('mov d+x,a', 0xD4, 'd'); def('mov !w,a', 0xC5, 'w');
def('mov !w+x,a', 0xD5, 'w'); def('mov !w+y,a', 0xD6, 'w'); def('mov [d+x],a', 0xC7, 'd'); def('mov [d]+y,a', 0xD7, 'd');
def('mov d,x', 0xD8, 'd'); def('mov d+y,x', 0xD9, 'd'); def('mov !w,x', 0xC9, 'w'); def('mov d,y', 0xCB, 'd'); def('mov d+x,y', 0xDB, 'd'); def('mov !w,y', 0xCC, 'w');
def('mov a,x', 0x7D); def('mov a,y', 0xDD); def('mov x,a', 0x5D); def('mov y,a', 0xFD); def('mov x,sp', 0x9D); def('mov sp,x', 0xBD);
def('mov d,d', 0xFA, 'dd'); def('mov d,#', 0x8F, 'id');
// ---- arithmetic and logic: a with #, d, !w, d+x, !w+x, !w+y, (x), [d]+y; also d,d and d,#
for (const [m, b] of [['or', 0x00], ['and', 0x20], ['eor', 0x40], ['cmp', 0x60], ['adc', 0x80], ['sbc', 0xA0]]) {
  def(m + ' a,#', b + 0x08, 'i'); def(m + ' a,(x)', b + 0x06); def(m + ' a,d', b + 0x04, 'd'); def(m + ' a,d+x', b + 0x14, 'd');
  def(m + ' a,!w', b + 0x05, 'w'); def(m + ' a,!w+x', b + 0x15, 'w'); def(m + ' a,!w+y', b + 0x16, 'w'); def(m + ' a,[d]+y', b + 0x17, 'd'); def(m + ' a,[d+x]', b + 0x07, 'd');
  def(m + ' d,d', b + 0x09, 'dd'); def(m + ' d,#', b + 0x18, 'id');
}
def('cmp x,#', 0xC8, 'i'); def('cmp x,d', 0x3E, 'd'); def('cmp x,!w', 0x1E, 'w'); def('cmp y,#', 0xAD, 'i'); def('cmp y,d', 0x7E, 'd'); def('cmp y,!w', 0x5E, 'w');
// ---- 16-bit, shifts, inc / dec
def('movw ya,d', 0xBA, 'd'); def('movw d,ya', 0xDA, 'd'); def('incw d', 0x3A, 'd'); def('decw d', 0x1A, 'd');
def('addw ya,d', 0x7A, 'd'); def('subw ya,d', 0x9A, 'd'); def('cmpw ya,d', 0x5A, 'd');
for (const [m, b] of [['asl', 0x00], ['rol', 0x20], ['lsr', 0x40], ['ror', 0x60]]) { def(m + ' a', b + 0x1C); def(m + ' d', b + 0x0B, 'd'); def(m + ' d+x', b + 0x1B, 'd'); def(m + ' !w', b + 0x0C, 'w'); }
def('inc a', 0xBC); def('dec a', 0x9C); def('inc x', 0x3D); def('dec x', 0x1D); def('inc y', 0xFC); def('dec y', 0xDC);
def('inc d', 0xAB, 'd'); def('dec d', 0x8B, 'd'); def('inc d+x', 0xBB, 'd'); def('dec d+x', 0x9B, 'd'); def('inc !w', 0xAC, 'w'); def('dec !w', 0x8C, 'w');
def('xcn a', 0x9F); def('mul ya', 0xCF); def('div ya,x', 0x9E);
// ---- flags, stack, control
def('clrc', 0x60); def('setc', 0x80); def('clrp', 0x20); def('setp', 0x40); def('di', 0xC0); def('ei', 0xA0); def('nop', 0x00); def('clrv', 0xE0);
def('push a', 0x2D); def('push x', 0x4D); def('push y', 0x6D); def('push psw', 0x0D); def('pop a', 0xAE); def('pop x', 0xCE); def('pop y', 0xEE); def('pop psw', 0x8E);
for (const [m, b] of [['bpl', 0x10], ['bmi', 0x30], ['bvc', 0x50], ['bvs', 0x70], ['bcc', 0x90], ['bcs', 0xB0], ['bne', 0xD0], ['beq', 0xF0], ['bra', 0x2F]]) def(m + ' r', b, 'r');
def('cbne d,r', 0x2E, 'd', 'r'); def('cbne d+x,r', 0xDE, 'd', 'r'); def('dbnz y,r', 0xFE, 'r'); def('dbnz d,r', 0x6E, 'd', 'r');
def('jmp !w', 0x5F, 'w'); def('jmp [!w+x]', 0x1F, 'w'); def('call !w', 0x3F, 'w'); def('ret', 0x6F);
for (let b = 0; b < 8; b++) { def(`set1 d.${b}`, 0x02 + b * 32, 'd'); def(`clr1 d.${b}`, 0x12 + b * 32, 'd'); def(`bbs d.${b},r`, 0x03 + b * 32, 'd', 'r'); def(`bbc d.${b},r`, 0x13 + b * 32, 'd', 'r'); }

const REGS = new Set(['a', 'x', 'y', 'ya', 'sp', 'psw', '(x)', '(x)+', '(y)']);
// an operand → [pattern, expressions]
function pat(o) {
  o = o.trim(); const l = o.toLowerCase();
  if (REGS.has(l)) return [l, []];
  let m;
  if (o[0] === '#') return ['#', [o.slice(1)]];
  if ((m = o.match(/^\[(!?)(.+)\+x\]$/i))) return [m[1] ? '[!w+x]' : '[d+x]', [m[2]]];
  if ((m = o.match(/^\[(.+)\]\+y$/i))) return ['[d]+y', [m[1]]];
  if ((m = o.match(/^(!?)(.+)\+([xy])$/i))) return [(m[1] ? '!w+' : 'd+') + m[3].toLowerCase(), [m[2]]];
  if ((m = o.match(/^(!?)(.+)\.([0-7])$/))) return [(m[1] ? '!w.' : 'd.') + m[3], [m[2]]];
  if (o[0] === '!') return ['!w', [o.slice(1)]];
  return ['d', [o]];
}
function splitOps(s) { const o = []; let d = 0, cur = ''; for (const c of s) { if (c === '[' || c === '(') d++; if (c === ']' || c === ')') d--; if (c === ',' && !d) { o.push(cur); cur = ''; } else cur += c; } if (cur.trim()) o.push(cur); return o; }

function assemble(text, opts = {}) {
  const syms = Object.assign({}, opts.syms || {});
  const lines = text.split('\n');
  const ev = (e, pass, pc) => {
    e = e.trim(); let lo = false, hi = false;
    if (e[0] === '<') { lo = true; e = e.slice(1); } else if (e[0] === '>') { hi = true; e = e.slice(1); }
    const js = e.replace(/\$([0-9a-fA-F]+)/g, '0x$1').replace(/%([01]+)/g, '0b$1').replace(/^\*/, '(' + pc + ')')
      .replace(/0x[0-9a-f]+|0b[01]+|\d+|[A-Za-z_@.][\w.@]*/gi, (n) => { if (/^\d/.test(n)) return n; if (n in syms) return '(' + syms[n] + ')'; if (pass === 2) throw new Error('unknown symbol ' + n); return '0'; });
    let v = Function('return (' + js + ')')();
    if (lo) v &= 255; if (hi) v = (v >> 8) & 255; return v;
  };
  let out = [], pc = 0, scope = '';
  for (const pass of [1, 2]) {
    out = []; pc = opts.org || 0; const org0 = pc; scope = '';
    const put = (b) => { out[pc - org0] = b & 255; pc++; };
    lines.forEach((raw, ln) => {
      try {
        let s = raw.replace(/;.*/, '').trim(); if (!s) return;
        let m;
        while ((m = s.match(/^([A-Za-z_@.][\w.@]*):\s*/))) { let n = m[1]; if (n[0] === '@') n = scope + n; else scope = n; if (pass === 1) { if (n in syms && syms[n] !== pc) throw new Error('label twice: ' + n); syms[n] = pc; } s = s.slice(m[0].length); }
        if (!s) return;
        const local = (e) => e.replace(/@[\w]+/g, (n) => scope + n);
        if ((m = s.match(/^([A-Za-z_][\w]*)\s*=\s*(.+)$/))) { syms[m[1]] = ev(local(m[2]), 1, pc); return; }
        if ((m = s.match(/^\.org\s+(.+)$/i))) { const v = ev(m[1], pass, pc); while (pc < v) put(0); return; }
        if ((m = s.match(/^\.ds\s+(.+)$/i))) { const v = ev(m[1], pass, pc); for (let i = 0; i < v; i++) put(0); return; }
        if ((m = s.match(/^\.(db|dw)\s+(.+)$/i))) { for (const e of splitOps(m[2])) { const v = ev(local(e), pass, pc); put(v); if (m[1].toLowerCase() === 'dw') put(v >> 8); } return; }
        const sp = s.search(/\s/), mn = (sp < 0 ? s : s.slice(0, sp)).toLowerCase(), rest = sp < 0 ? '' : s.slice(sp + 1);
        const ops = splitOps(rest).map((o) => pat(local(o)));
        // a branch's target (the last operand of b.., cbne, dbnz, bbs, bbc) is 'r'
        if (/^(b(pl|mi|vc|vs|cc|cs|ne|eq|ra)|cbne|dbnz|bbs|bbc)$/.test(mn)) ops[ops.length - 1][0] = 'r';
        if ((mn === 'call' || mn === 'jmp') && ops.length === 1 && ops[0][0] === 'd') ops[0][0] = '!w';   // (a label: absolute)
        const key = mn + (ops.length ? ' ' + ops.map((o) => o[0]).join(',') : '');
        const t = T[key];
        if (!t) throw new Error('no such instruction: ' + key);
        const [op, kinds] = t; put(op);
        const exprs = ops.flatMap((o) => o[1]);
        if (kinds[0] === 'dd') { put(ev(exprs[1], pass, pc)); put(ev(exprs[0], pass, pc)); return; }
        if (kinds[0] === 'id') { put(ev(exprs[1], pass, pc)); put(ev(exprs[0], pass, pc)); return; }
        let ei = 0;
        for (const k of kinds) {
          const v = ev(exprs[ei++], pass, pc);
          if (k === 'd') { if (pass === 2 && (v < 0 || v > 255)) throw new Error('not a direct-page address: ' + v); put(v); }
          else if (k === 'i') { if (pass === 2 && (v < -128 || v > 255)) throw new Error('immediate out of range: ' + v); put(v); }
          else if (k === 'w') { put(v); put(v >> 8); }
          else if (k === 'r') { const d = v - (pc + 1); if (pass === 2 && (d < -128 || d > 127)) throw new Error('branch out of range: ' + d); put(d); }
        }
      } catch (e) { throw new Error(`line ${ln + 1}: ${raw.trim()}: ${e.message}`); }
    });
  }
  return { bytes: Buffer.from(out.map((b) => b || 0)), syms };
}
module.exports = { assemble };
