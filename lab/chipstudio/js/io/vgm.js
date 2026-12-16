/* BIT8YTE — VGM export: the register writes the sequencer makes, frame by frame, as a VGM file (the log format most
   players and hardware loggers read for these chips). The same writes the page plays, so the file sounds as heard.
   A looping song keeps its loop (the file's loop offset); one that ends gets 1.5 seconds to ring out.
   The title, the module's name and the author go in the GD3 tag (UTF-16, so any letters are kept).
   Per hardware: the header's version and clock, and the command a write becomes. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const RATE = 44100;
const HW = {
  // GB: VGM 1.61, DMG clock at 0x80, 0xB3 aa dd (aa: the register from $FF10)
  gb: { ver: 0x161, clocks: [[0x80, 4194304]], sys: 'GB (DMG)', cmd: (a, v, o) => { if (a >= 0xFF10 && a <= 0xFF3F) o.push(0xB3, a - 0xFF10, v & 255); } },
  // PC Engine: VGM 1.61, HuC6280 clock at 0xA4, 0xB9 aa dd (aa: the register, $0800 + aa); the sequencer's channel
  // writes (0x40000 | ch << 4 | r) select the channel first, when it is not the one selected
  pce: { ver: 0x161, clocks: [[0xA4, 3579545]], sys: 'PCE / TG-16', cmd: (a, v, o, st) => {
    if (a < 0x40000) return; const k = (a >> 4) & 15, r = a & 15;
    if (k < 6 && st.sel !== k) { o.push(0xB9, 0, k); st.sel = k; }
    o.push(0xB9, r, v & 255); if (r === 0) st.sel = v & 7;
  } },
  // MSX: VGM 1.61, AY-3-8910 at 0x74 (type 0 at 0x78) → 0xA0 aa dd; SCC (K051649) at 0x9C → 0xD2 pp aa dd
  // (port 0 wave 00-7F, 1 period, 2 volume, 3 key bits); FM (YM2413) at 0x10 → 0x51 aa dd. Only the chips that are on get a clock.
  msx: { ver: 0x161, clocks: p => [[0x74, 1789772], [0x78, 0]].concat(p.chips && p.chips.SCC ? [[0x9C, 1789772]] : [], p.chips && p.chips.OPLL ? [[0x10, 3579545]] : []),
    sys: 'MSX', cmd: (a, v, o) => {
      const k = a >> 16, r = a & 0xFFFF;
      if (k === 6) { if (r < 16) o.push(0xA0, r, v & 255); }
      else if (k === 7) {
        if (r < 0x80) o.push(0xD2, 0, r, v & 255);
        else if (r < 0x8A) o.push(0xD2, 1, r - 0x80, v & 255);
        else if (r < 0x8F) o.push(0xD2, 2, r - 0x8A, v & 15);
        else if (r === 0x8F) o.push(0xD2, 3, 0, v & 31);
      } else if (k === 5) { if (r < 0x40) o.push(0x51, r, v & 255); }
    } },
  // MD / GEN: YM2612 at 0x2C → 0x52 / 0x53 aa dd (its two ports), the DAC's samples as a data block read by 0x8n;
  // SN76489 at 0x0C (the Sega type: feedback 0x0009, a 16-bit shift register) → 0x50 dd
  md: { ver: 0x161, clocks: p => [[0x2C, 7670453]].concat(p.chips && p.chips.SN76489 === false ? [] : [[0x0C, 3579545]]), sys: 'MD / GEN', sega: true,
    cmd: (a, v, o, st) => { const k = a >> 16, r = a & 0xFFFF; if (k === 8) snCmd(r, v, o, 0); else if (k === 9 || k === 0xA) o.push(0x51 + k - 8, r & 255, v & 255); else if (k === 0xB) dacCmd(v, st); } },
  // SMS / GG: SN76489 at 0x0C → 0x50 dd (the GG's stereo 0x4F dd); the FM unit (YM2413) at 0x10 → 0x51 aa dd
  sms: { ver: 0x161, clocks: p => [[0x0C, 3579545]].concat(p.chips && p.chips.OPLL ? [[0x10, 3579545]] : []), sys: 'SMS / GG', sega: true,
    cmd: (a, v, o) => { const k = a >> 16, r = a & 0xFFFF; if (k === 8) snCmd(r, v, o, 0); else if (k === 5 && r < 0x40) o.push(0x51, r, v & 255); } },
  // the OPN family (opn.js writes the chips' own ports): PC-88 YM2203 at 0x44 → 0x55 aa dd; PC-98 YM2608 at 0x48 →
  // 0x56 / 0x57 (its ADPCM RAM as a 0x81 block); AES YM2610 at 0x4C → 0x58 / 0x59 (its ADPCM-A and -B ROMs, 0x82 / 0x83)
  pc88: { ver: 0x161, clocks: [[0x44, 3993600]], sys: 'PC-88 (OPN)', cmd: (a, v, o) => { if (a >> 16 === 9) o.push(0x55, a & 255, v & 255); } },
  pc98: { ver: 0x161, clocks: [[0x48, 7987200]], sys: 'PC-98 (OPNA)', roms: { b: 0x81 }, cmd: (a, v, o) => { const k = a >> 16; if (k === 9 || k === 0xA) o.push(0x56 + k - 9, a & 255, v & 255); } },
  aes: { ver: 0x161, clocks: [[0x4C, 8000000]], sys: 'AES (OPNB)', roms: { a: 0x82, b: 0x83 }, cmd: (a, v, o) => { const k = a >> 16; if (k === 9 || k === 0xA) o.push(0x58 + k - 9, a & 255, v & 255); } },
  // the X68K: the YM2151 at 0x30 (4 MHz) → 0x54 aa dd; the PCM driver's mix as the MSM6258 gets it (its clock at 0x90,
  // 8 MHz ÷ 512 = 15.625 kHz, flags at 0x94) → 0xB7 01 dd, a byte (two nibbles, the low first) every two samples
  x68k: { ver: 0x161, clocks: p => [[0x30, 4000000]].concat(p.chips && p.chips.PCM8 ? [[0x90, 8000000]] : []), sys: 'X68K (OPM)', x68k: true,
    cmd: (a, v, o, st) => { const k = a >> 16, r = a & 0xFFFF; if (k === 0xD) { if (r < 256) o.push(0x54, r, v & 255); else if (r === 0x119) o.push(0x54, 0x19, v & 255); } else if (k === 0xE && st.p8) st.p8.write(r, v); } },
};
/* the X68K's ADPCM: the driver (x68k.js's PCM8) run here, its encoded mix written to the MSM6258 a byte at a time,
   each a little before the chip reads its first nibble (the chip keeps reading the last byte: an unchanged one is
   not written again). Events: [sample time, byte] */
const P8_STEP = RATE / 15625;
function p8Frame(st, end, ev) {
  const P = st.p8; if (!P) return;
  while (st.pk * 2 * P8_STEP - 1.1 < end) {
    const at = Math.max(0, Math.round(st.pk * 2 * P8_STEP - 1.1)); P.step(); const lo = P.nib; P.step(); const b = lo | (P.nib << 4);
    if (b !== st.pb) { ev.push([at, b]); st.pb = b; }
    st.pk++;
  }
}
// the ADPCM memories as VGM data blocks: 0x67 0x66 tt, the size (+ 8; bit 31 the second chip's), the memory's
// whole size, the start, the bytes (the PC-98's RAM is 256 KB)
function romBlocks(hw, proj, o, second) {
  const H = HW[hw], R = H && H.roms; if (!R) return;
  const list = CS.pcmOf(proj), M = CS.pcmMaps(hw, list); if (!M) return;
  for (const k of ['a', 'b']) {
    if (!R[k] || !M[k]) continue; const rom = CS.pcmRom(list, M[k], k); if (!rom.length) continue;
    const n = rom.length + 8, whole = hw === 'pc98' ? 0x40000 : rom.length;
    o.push(0x67, 0x66, R[k], n & 255, (n >> 8) & 255, (n >> 16) & 255, ((n >>> 24) & 0x7F) | (second ? 0x80 : 0));
    for (const v of [whole, 0]) o.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255);
    for (const b of rom) o.push(b);
  }
}
CS.VGM_HW = HW;
// the SN76489's pseudo registers (sn76489.js) as the bytes the chip takes: a tone's latch and data, the noise, an
// attenuation; the GG's stereo has its own command (the second chip: 0x30 / 0x3F)
function snCmd(r, v, o, slot) {
  const c = slot ? 0x30 : 0x50;
  if (r < 3) o.push(c, 0x80 | (r << 5) | (v & 15), c, (v >> 4) & 0x3F);
  else if (r === 3) o.push(c, 0xE0 | (v & 7));
  else if (r < 8) o.push(c, 0x90 | ((r - 4) << 5) | (v & 15));
  else if (r === 8) o.push(slot ? 0x3F : 0x4F, v & 255);
}
// the DAC: a sample's start (0xB0000 = its number, 0xFFFF stops); its bytes are written frame by frame (dacFrame)
function dacCmd(v, st) { const b = st.bank; if (!b) return; const s = v === 0xFFFF ? null : b.list[v]; st.ds = s && s.len ? { s, i: 0, at: st.now } : null; }
// the PCM library as one data block (each sample's bytes and a 0x80 after it, for the stop) and where each starts
function dacBank(proj) {
  const list = [], parts = []; let n = 0;
  for (const e of CS.pcmOf(proj)) { const b = CS.pcmU8(e); list.push({ off: n, len: b.length, loop: e.loop != null ? e.loop : -1, sr: e.sr || 22050, b }); parts.push(b, [0x80]); n += b.length + 1; }
  const mem = new Uint8Array(n); let at = 0; for (const p of parts) { mem.set(p, at); at += p.length; }
  return { list, mem };
}
// this frame's DAC bytes, as md.js streams them: [sample time, slot, offset in the bank (-1: 0x80), byte]
function dacFrame(st, slot, end, ev) {
  const d = st.ds; if (!d) return;
  while (d.at < end) {
    if (d.i >= d.s.len) { if (d.s.loop >= 0 && d.s.loop < d.s.len) d.i = d.s.loop; else { ev.push([d.at, slot, d.s.off + d.s.len, 0x80]); st.ds = null; return; } }
    ev.push([d.at, slot, d.s.off + d.i, d.s.b[d.i]]); d.i++; d.at += RATE / d.s.sr;
  }
}
const fits = proj => !!HW[CS.hwOf(proj)] || CS.isMulti(proj);

/* a stack: every unit's writes, each chip VGM knows in its slot (the first or the second of its type: VGM holds two
   of a chip, the second's writes marked and its clock's bit 30 set). The Famicom's 2A03 (with the FDS: bit 31 of its
   clock, its registers as 0x20-0x3E and its wave at 0x40-0x7F, the DPCM samples as a RAM block at $C000) and the 5B
   (as a YM2149) are written; its VRC6, VRC7, MMC5 and N163 have no VGM chip and are left out (CS.vgm.omits). */
const SLOT = {   // the header's clock for each chip type, and its clock
  nes: [0x84, 1789772], gb: [0x80, 4194304], pce: [0xA4, 3579545], ay: [0x74, 1789772], scc: [0x9C, 1789772], opll: [0x10, 3579545], ym2612: [0x2C, 7670453], sn: [0x0C, 3579545],
  ym2203: [0x44, 3993600], ym2608: [0x48, 7987200], ym2610: [0x4C, 8000000], ym2151: [0x30, 4000000], oki6258: [0x90, 8000000],
};
const OPN_SLOT = { pc88: 'ym2203', pc98: 'ym2608', aes: 'ym2610' }, OPN_CMD = { pc88: 0x55, pc98: 0x56, aes: 0x58 };
// the VGM chips a unit plays on (the order of its writes), and the chips it has that VGM has none of
function unitNeeds(u) {
  const C = u.chips || {};
  if (u.hw === 'fc') return { need: (C['2A03'] || C.FDS ? ['nes'] : []).concat(C['5B'] ? ['ay'] : []), none: ['VRC6', 'VRC7', 'MMC5', 'N163'].filter(k => C[k]) };
  if (u.hw === 'gb') return { need: C.DMG ? ['gb'] : [], none: [] };
  if (u.hw === 'pce') return { need: C.HuC6280 ? ['pce'] : [], none: [] };
  if (u.hw === 'msx') return { need: (C.PSG ? ['ay'] : []).concat(C.SCC ? ['scc'] : [], C.OPLL ? ['opll'] : []), none: [] };
  if (u.hw === 'md') return { need: (C.YM2612 ? ['ym2612'] : []).concat(C.SN76489 ? ['sn'] : []), none: [] };
  if (u.hw === 'sms') return { need: (C.SN76489 !== false ? ['sn'] : []).concat(C.OPLL ? ['opll'] : []), none: [] };
  if (OPN_SLOT[u.hw]) return { need: [OPN_SLOT[u.hw]], none: [] };
  if (u.hw === 'x68k') return { need: (C.YM2151 ? ['ym2151'] : []).concat(C.PCM8 ? ['oki6258'] : []), none: [] };
  if (u.hw === 'c64') return { need: [], none: C.SID ? ['SID'] : [] };   // (VGM has no SID)
  if (u.hw === 'sfc') return { need: [], none: ['S-DSP'] };   // (VGM has no S-DSP)
  if (u.hw === 'amiga') return { need: [], none: ['Paula'] };   // (VGM has no Paula)
  if (u.hw === 'bubble') return { need: [], none: ['AY8910', 'K005289'] };
  if (u.hw === 'ps1') return { need: [], none: ['SPU'] };   // (VGM has no PS1 SPU)   // (VGM has no K005289; the two AYs are left out with it)
  return { need: [], none: [] };
}
// a write of a unit as VGM: idx[type] is its chip's slot (0 / 1; none: not written)
function unitCmd(hw, a, v, o, idx, st) {
  const hi = k => (idx[k] ? 0x80 : 0);
  if (hw === 'fc') {
    if (idx.nes != null) {
      if (a >= 0x4000 && a <= 0x401F) { o.push(0xB4, (a - 0x4000) | hi('nes'), v & 255); return; }
      if (a >= 0x4040 && a <= 0x407F) { o.push(0xB4, (a - 0x4000) | hi('nes'), v & 255); return; }   // the FDS wave
      if (a >= 0x4080 && a <= 0x409E) { o.push(0xB4, (0x20 + a - 0x4080) | hi('nes'), v & 255); return; }
    }
    if (idx.ay != null && a >= 0x30000 && a < 0x30010) o.push(0xA0, (a & 15) | hi('ay'), v & 255);
    return;
  }
  if (hw === 'gb') { if (idx.gb != null && a >= 0xFF10 && a <= 0xFF3F) o.push(0xB3, (a - 0xFF10) | hi('gb'), v & 255); return; }
  if (hw === 'pce') {
    if (idx.pce == null || a < 0x40000) return; const k = (a >> 4) & 15, r = a & 15;
    if (k < 6 && st.sel !== k) { o.push(0xB9, 0 | hi('pce'), k); st.sel = k; }
    o.push(0xB9, r | hi('pce'), v & 255); if (r === 0) st.sel = v & 7; return;
  }
  if (hw === 'msx') {
    const k = a >> 16, r = a & 0xFFFF;
    if (k === 6) { if (idx.ay != null && r < 16) o.push(0xA0, r | hi('ay'), v & 255); }
    else if (k === 7) {
      if (idx.scc == null) return; const h = hi('scc');
      if (r < 0x80) o.push(0xD2, 0 | h, r, v & 255);
      else if (r < 0x8A) o.push(0xD2, 1 | h, r - 0x80, v & 255);
      else if (r < 0x8F) o.push(0xD2, 2 | h, r - 0x8A, v & 15);
      else if (r === 0x8F) o.push(0xD2, 3 | h, 0, v & 31);
    } else if (k === 5) { if (idx.opll != null && r < 0x40) o.push(idx.opll ? 0xA1 : 0x51, r, v & 255); }
    return;
  }
  if (OPN_SLOT[hw]) {   // (a second chip: the command + 0x50, the YM2203's 0x55 → 0xA5)
    const k = a >> 16, x = idx[OPN_SLOT[hw]]; if (x == null || (k !== 9 && k !== 0xA) || (hw === 'pc88' && k !== 9)) return;
    o.push(OPN_CMD[hw] + (k - 9) + (x ? 0x50 : 0), a & 255, v & 255); return;
  }
  if (hw === 'x68k') {   // (a second YM2151: 0xA4; a second MSM6258: its register's bit 7)
    const k = a >> 16, r = a & 0xFFFF;
    if (k === 0xD && idx.ym2151 != null) { if (r < 256) o.push(idx.ym2151 ? 0xA4 : 0x54, r, v & 255); else if (r === 0x119) o.push(idx.ym2151 ? 0xA4 : 0x54, 0x19, v & 255); }
    else if (k === 0xE && idx.oki6258 != null && st.p8) st.p8.write(r, v);
    return;
  }
  if (hw === 'md' || hw === 'sms') {
    const k = a >> 16, r = a & 0xFFFF;
    if (k === 8) { if (idx.sn != null) snCmd(r, v, o, idx.sn); }
    else if (k === 5) { if (hw === 'sms' && idx.opll != null && r < 0x40) o.push(idx.opll ? 0xA1 : 0x51, r, v & 255); }
    else if (k === 9 || k === 0xA) { if (idx.ym2612 != null) o.push((idx.ym2612 ? 0xA1 : 0x51) + k - 8, r & 255, v & 255); }
    else if (k === 0xB) { if (idx.ym2612 != null) dacCmd(v, st); }
  }
}
// what a stack's VGM leaves out: [chip name …] (the chips VGM has no type for, and a third of a type)
function omits(proj) { return plan(proj).omit; }
function plan(proj) {
  const U = CS.unitsOf(proj) || [], used = {}, omit = [];
  const units = U.map(u => {
    const N = unitNeeds(u), idx = {};
    for (const k of N.need) { const n = used[k] || 0; if (n < 2) { idx[k] = n; used[k] = n + 1; } else omit.push(k === 'ay' ? (u.hw === 'fc' ? '5B' : 'PSG') : k === 'sn' ? 'SN76489' : k === 'oki6258' ? 'PCM8' : k.toUpperCase()); }
    for (const c of N.none) omit.push(c);
    return { u, idx };
  });
  return { units, used, omit: Array.from(new Set(omit)) };
}

// the Sega PSG's header: feedback 0x0009, a 16-bit shift register, a period of 0 as 0x400 (and the GG's stereo on)
function segaPsg(out) { out[0x28] = 0x09; out[0x29] = 0x00; out[0x2A] = 16; out[0x2B] = 0x01; }
function u32(b, at, v) { b[at] = v & 255; b[at + 1] = (v >>> 8) & 255; b[at + 2] = (v >>> 16) & 255; b[at + 3] = (v >>> 24) & 255; }
function waitCmd(o, n) {
  while (n > 0) {
    if (n === 735) { o.push(0x62); return; }
    if (n === 882) { o.push(0x63); return; }
    if (n <= 16) { o.push(0x70 + n - 1); return; }
    const k = Math.min(65535, n); o.push(0x61, k & 255, k >> 8); n -= k;
  }
}
function gd3(f) {
  const strs = [f.track, f.track, f.game, f.game, f.sys, f.sys, f.author, f.author, f.date || '', 'BIT8YTE', ''];
  const body = []; for (const s of strs) { for (const ch of String(s || '')) { const c = ch.codePointAt(0); if (c > 0xFFFF) { const d = c - 0x10000; body.push(0xD800 + (d >> 10), 0xDC00 + (d & 1023)); } else body.push(c); } body.push(0); }
  const b = new Uint8Array(12 + body.length * 2); b.set([0x47, 0x64, 0x33, 0x20], 0); u32(b, 4, 0x100); u32(b, 8, body.length * 2);
  body.forEach((c, i) => { b[12 + i * 2] = c & 255; b[13 + i * 2] = c >> 8; });
  return b;
}
// proj, song → Uint8Array (a .vgm file)
function render(proj, song) {
  const multi = CS.isMulti(proj), H = multi ? { ver: 0x161, sys: 'BIT8YTE STACK' } : HW[CS.hwOf(proj)]; if (!H) throw new Error('VGM: not for this hardware');
  const C = CS.compile(proj, song), dmap = CS.dmcLayout(proj.samples);
  // the players: one sequencer (a stack: one for each unit, with its chips' slots)
  const PL = multi ? plan(proj) : null, seqs = [];
  const mk = (p, Cc) => { const sq = new CS.Sequencer(); sq.setChips(p.chips, p); sq.setSamples(dmap.map); sq.setPcm(CS.pcmOf(proj).length, CS.pcmOf(proj)); sq.load(Cc); sq.start(0); return sq; };
  if (multi) PL.units.forEach((x, k) => seqs.push({ sq: mk(CS.unitProj(proj, x.u), C.units[k]), hw: x.u.hw, idx: x.idx, st: {} }));
  else seqs.push({ sq: mk(proj, C), st: {}, hw: CS.hwOf(proj), idx: { ym2612: 0 } });
  // the MD's DAC: the PCM library as a data block, when a YM2612 plays the DAC
  const dacOn = q => q.hw === 'md' && q.idx.ym2612 != null && (multi ? q.u : proj).chips && (multi ? q.u : proj).chips.YM2612 === 'd';
  if (multi) PL.units.forEach((x, k) => { seqs[k].u = x.u; });
  const bank = seqs.some(dacOn) ? dacBank(proj) : null; for (const q of seqs) if (bank && dacOn(q)) q.st.bank = bank;
  // the X68K's PCM driver, for each unit with its MSM6258 written (the chip started first: 0xB7 00 02, both sides on)
  for (const q of seqs) if (q.hw === 'x68k' && (multi ? q.idx.oki6258 != null : proj.chips && proj.chips.PCM8)) { q.st.p8 = new CS.PCM8(); q.st.p8.setPcm(CS.pcmOf(proj)); q.st.pk = 0; q.st.pb = -1; q.st.okh = multi && q.idx.oki6258 ? 0x80 : 0; }
  const loop = C.loop >= 0 && C.loop < C.len ? C.loop : -1, frames = loop >= 0 ? C.len : C.len + 90;
  const o = []; let acc = 0, done = 0, loopAt = -1, loopSmp = 0;
  // the DPCM samples (a stack's 2A03s): a RAM write of $C000 for each, before the first command
  if (multi) for (const x of PL.units) if (x.u.hw === 'fc' && x.idx.nes != null && dmap.used) {
    const n = dmap.used + 2, d = [0x67, 0x66, 0xC2, n & 255, (n >> 8) & 255, (n >> 16) & 255, ((n >>> 24) & 0x7F) | (x.idx.nes ? 0x80 : 0), 0x00, 0xC0];
    for (let i = 0; i < dmap.used; i++) d.push(dmap.mem[i]); for (const b of d) o.push(b);
  }
  // the ADPCM machines' sample memories
  if (multi) PL.units.forEach(x => { const k = OPN_SLOT[x.u.hw]; if (k && x.idx[k] != null) romBlocks(x.u.hw, proj, o, x.idx[k] === 1); });
  else romBlocks(CS.hwOf(proj), proj, o, false);
  if (bank && bank.mem.length && seqs.some(q => q.st.bank && !q.idx.ym2612)) {   // the first YM2612's data block (its 0x8n reads it)
    const n = bank.mem.length; o.push(0x67, 0x66, 0x00, n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255); for (const b of bank.mem) o.push(b);
  }
  for (const q of seqs) if (q.st.p8) o.push(0xB7, 0x02 | q.st.okh, 0x00, 0xB7, 0x00 | q.st.okh, 0x02);
  let dacPtr = -1;
  for (let f = 0; f < frames; f++) {
    if (f === loop) { loopAt = o.length; loopSmp = done; for (const q of seqs) { q.sq.full = true; q.st.sel = -1; } dacPtr = -1;
      // the MSM6258 started again where the loop starts (its decoder back to rest, as the encoder here)
      for (const q of seqs) if (q.st.p8) { q.st.p8.st = { v: -2, i: 0 }; q.st.pb = -1; o.push(0xB7, q.st.okh, 0x01, 0xB7, q.st.okh, 0x02); } }   // every register written again where the loop starts (and the channel selected again)
    for (const q of seqs) { q.st.now = done; const w = q.sq.frame([]); for (let i = 0; i < w.length; i += 2) { if (multi) unitCmd(q.hw, w[i], w[i + 1], o, q.idx, q.st); else H.cmd(w[i], w[i + 1], o, q.st); } }
    acc += RATE / CS.FPS; const n = Math.round(acc) - done;
    // the DAC bytes of this frame, at their moments (the first YM2612 reads its block: 0xE0 seeks, 0x8n writes and waits)
    const ev = []; for (const q of seqs) if (q.st.ds) dacFrame(q.st, q.idx.ym2612, done + n, ev);
    for (const q of seqs) if (q.st.p8) { const e2 = []; p8Frame(q.st, done + n, e2); for (const [t, b] of e2) ev.push([t, -1 - (q.st.okh ? 1 : 0), 0, b]); }
    if (ev.length) {
      ev.sort((a, b) => a[0] - b[0]); let cur = done;
      for (const [t, slot, off, b] of ev) {
        const at = Math.max(cur, Math.min(done + n, Math.round(t)));
        if (at > cur) { const last = o.length - 1; if (o[last] === 0x80 && o.lastDac === last && at - cur <= 15) o[last] = 0x80 | (at - cur); else waitCmd(o, at - cur); cur = at; }
        if (slot < 0) o.push(0xB7, 0x01 | (slot === -2 ? 0x80 : 0), b);
        else if (slot) o.push(0xA2, 0x2A, b);
        else { if (dacPtr !== off) o.push(0xE0, off & 255, (off >> 8) & 255, (off >> 16) & 255, (off >>> 24) & 255); o.push(0x80); o.lastDac = o.length - 1; dacPtr = off + 1; }
      }
      const rest = done + n - cur; if (rest > 0) { const last = o.length - 1; if (o[last] === 0x80 && o.lastDac === last && rest <= 15) o[last] = 0x80 | rest; else waitCmd(o, rest); }
    } else waitCmd(o, n);
    done += n;
  }
  o.push(0x66);
  const tag = gd3({ track: CS.songTitle(song), game: proj.title || '', sys: H.sys, author: proj.author || '' });
  const HEAD = 0x100, out = new Uint8Array(HEAD + o.length + tag.length);
  out.set([0x56, 0x67, 0x6D, 0x20], 0); u32(out, 4, out.length - 4); u32(out, 8, H.ver);
  u32(out, 0x14, HEAD + o.length - 0x14); u32(out, 0x18, done);
  if (loopAt >= 0) { u32(out, 0x1C, HEAD + loopAt - 0x1C); u32(out, 0x20, done - loopSmp); }
  u32(out, 0x24, 60); u32(out, 0x34, HEAD - 0x34);
  // the master fader as the header's volume modifier (0x7C: the player's volume × 2^(v/32), v −63…192)
  const mv = CS.masterOf(proj) / 100; if (mv !== 1) { const v = mv <= 0 ? -63 : Math.max(-63, Math.min(192, Math.round(32 * Math.log2(mv)))); out[0x7C] = v & 255; }
  if (multi) {   // each chip type used: its clock, bit 30 for a second one, the 2A03's bit 31 with an FDS; a YM2149 for a 5B alone
    for (const k in PL.used) { const [at, clk] = SLOT[k]; let c = clk; if (PL.used[k] > 1) c |= 0x40000000; if (k === 'nes' && PL.units.some(x => x.u.hw === 'fc' && x.idx.nes != null && x.u.chips.FDS)) c |= 0x80000000; u32(out, at, c >>> 0); }
    if (PL.used.ay) out[0x78] = PL.units.some(x => x.u.hw === 'msx' && x.idx.ay != null) ? 0x00 : 0x10;
    if (PL.used.sn) segaPsg(out);
    if (PL.used.oki6258) out[0x94] = 0x0A;
  } else if (H.sega) segaPsg(out);
  if (!multi) for (const [at, clk] of (typeof H.clocks === 'function' ? H.clocks(proj) : H.clocks)) u32(out, at, clk);
  if (!multi && H.x68k && proj.chips && proj.chips.PCM8) out[0x94] = 0x0A;   // (the MSM6258: ÷ 512, 4-bit ADPCM, 12-bit output)
  out.set(o, HEAD); out.set(tag, HEAD + o.length);
  return out;
}
CS.vgm = { render, fits, omits, RATE };
})(typeof globalThis !== 'undefined' ? globalThis : this);
