/* BIT8YTE — the OPN family's machines, put together from fm4.js (the FM), msx.js (the SSG: the AY-3-8910's three
   squares, noise and envelope, inside every OPN) and the sample players here:
     PC-88  the YM2203 (OPN): three FM channels and the SSG, mono. 3.9936 MHz.
     PC-98  the YM2608 (OPNA, the 86 board): six FM channels (stereo, the LFO), the SSG, the rhythm section (six drums
            of ADPCM-A in the chip's own ROM) and the ADPCM-B channel (Yamaha's delta-T ADPCM: one sample at any rate,
            from the board's 256 KB of RAM). 7.9872 MHz.
     AES    the YM2610 (OPNB): four FM channels (the chip's 2, 3, 5, 6), the SSG, six ADPCM-A channels (a fixed
            18.5 kHz) and the ADPCM-B channel, both from the cartridge's sample ROM. 8 MHz.
   The rhythm ROM is not Yamaha's (it is not ours to copy): its six drums are made here (pcm.js's kit, encoded to
   ADPCM-A as the chip stores them), so they play alike everywhere but are not the chip's own sounds.

   The codecs follow ymfm (BSD-3-Clause, see fm4.js): ADPCM-A (the OKI-like 4-bit ADPCM with a 12-bit accumulator that
   wraps, 49 steps) and ADPCM-B (the delta-T: 16-bit accumulator, the step scaled by 57-153/64, read at delta-N/65536 of
   the FM's rate with the last two values interpolated). The encoders choose, sample by sample, the nibble that lands
   nearest (so what plays is what the chip would play of that ROM).

   Time is in the Famicom's CPU cycles. Writes: 0x90000 | r (the chip's port 0: the SSG 00-0F, the rhythm 10-1D on the
   OPNA, the ADPCM-B 10-1C on the OPNB, the FM) and 0xA0000 | r (port 1: the ADPCM-B 00-10 on the OPNA, the ADPCM-A
   00-2D on the OPNB, FM 4-6), the chips' own register map, so the VGM is the very same writes. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
CS.OPN_CLOCK = { YM2203: 3993600, YM2608: 7987200, YM2610: 8000000 };
CS.FM4_FS = Object.assign(CS.FM4_FS || {}, { YM2203: 3993600 / 72, YM2608: 7987200 / 144, YM2610: 8000000 / 144 });
// the SSG as an AY-3-8910's clock (the chip's / 4: tone f = clock / (16 × period))
CS.SSG_CLOCK = { YM2203: 3993600 / 4, YM2608: 7987200 / 4, YM2610: 8000000 / 4 };
// the ADPCM-A rate (the chip's clock / 432: a third of the FM's)
const RATE_A = chip => CS.OPN_CLOCK[chip] / 432;

/* ---------------- the codecs ---------------- */
const A_STEPS = [16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307,
  337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552];
const A_INC = [-1, -1, -1, -1, 2, 5, 7, 9];
const sx12 = v => (v & 0x800 ? v - 0x1000 : v);
// one ADPCM-A nibble: the accumulator (12 bits, wrapping) and the step index
function decA(st, d) {
  let delta = ((2 * (d & 7) + 1) * A_STEPS[st.si]) >> 3; if (d & 8) delta = -delta;
  st.acc = (st.acc + delta) & 0xFFF; st.si = Math.max(0, Math.min(48, st.si + A_INC[d & 7]));
}
function encA(x) {
  const n = x.length, o = new Uint8Array((n + 1) >> 1), st = { acc: 0, si: 0 }, tr = { acc: 0, si: 0 };
  for (let i = 0; i < n; i++) {
    const want = Math.max(-2047, Math.min(2047, Math.round(x[i] * 2047)));
    let best = 0, be = 1e9;
    for (let d = 0; d < 16; d++) { tr.acc = st.acc; tr.si = st.si; decA(tr, d); const e = Math.abs(sx12(tr.acc) - want); if (e < be) { be = e; best = d; } }
    decA(st, best); o[i >> 1] |= i & 1 ? best : best << 4;
  }
  return o;
}
const B_SCALE = [57, 57, 57, 57, 77, 102, 128, 153];
function decB(st, d) {
  let delta = ((2 * (d & 7) + 1) * st.step) >> 3; if (d & 8) delta = -delta;
  st.acc = Math.max(-32768, Math.min(32767, st.acc + delta)); st.step = Math.max(127, Math.min(24576, (st.step * B_SCALE[d & 7]) >> 6));
}
function encB(x) {
  const n = x.length, o = new Uint8Array((n + 1) >> 1), st = { acc: 0, step: 127 }, tr = { acc: 0, step: 127 };
  for (let i = 0; i < n; i++) {
    const want = Math.max(-32767, Math.min(32767, Math.round(x[i] * 32767)));
    let best = 0, be = 1e18;
    // the error now and a little of the step it leaves (a step too large rings on as hiss)
    for (let d = 0; d < 16; d++) { tr.acc = st.acc; tr.step = st.step; decB(tr, d); const e = Math.abs(tr.acc - want); if (e < be) { be = e; best = d; } }
    decB(st, best); o[i >> 1] |= i & 1 ? best : best << 4;
  }
  return o;
}
CS.adpcm = { encA, encB, decA, decB, sx12 };
// a sound at another rate: windowed sinc (cut below the lower Nyquist), for the fixed-rate players
function resample(x, from, to) {
  if (!x.length || Math.abs(from - to) < 1e-6) return Float32Array.from(x);
  const r = to / from, n = Math.max(1, Math.round(x.length * r)), o = new Float32Array(n), fc = Math.min(1, r) * 0.94, H = Math.ceil(10 / fc);
  for (let i = 0; i < n; i++) {
    const c = i / r, i0 = Math.floor(c); let s = 0;
    for (let k = i0 - H + 1; k <= i0 + H; k++) {
      if (k < 0 || k >= x.length) continue;
      const d = c - k, a = Math.PI * d * fc, w = 0.5 + 0.5 * Math.cos(Math.PI * d / H);
      s += x[k] * (d === 0 ? 1 : Math.sin(a) / a) * w;
    }
    o[i] = s * fc;
  }
  return o;
}
CS.pcmResampleSinc = resample;

/* ---------------- where the samples go ---------------- */
/* The library (proj.pcm) laid out in a machine's sample memory: per entry { s, e (first and last unit), rate, dn (the
   ADPCM-B's delta-N), n (bytes) } or null (it does not fit). a: the ADPCM-A ROM (the AES: 256-byte units, every
   sample at the fixed rate); b: the ADPCM-B memory (the AES's ROM in 256-byte units; the PC-98's 256 KB of RAM in
   32-byte units, each sample at its own rate up to the FM's). */
const B_MEM = { YM2608: { sh: 5, max: 262144 }, YM2610: { sh: 8, max: 16777216 } };
CS.PCM_CHIP = { pc98: 'YM2608', aes: 'YM2610' };
CS.pcmMaps = function (hw, list) {
  const chip = CS.PCM_CHIP[hw]; if (!chip || !list) return null;
  const fs = CS.FM4_FS[chip], o = {};
  const mk = (rateOf, sh, max) => {
    let at = 0; const unit = 1 << sh;
    return list.map(e => {
      const x = CS.pcmFloat(e), sr = (e && e.sr) || 22050, rate = rateOf(sr), len = Math.max(1, Math.round(x.length * rate / sr)), n = (len + 1) >> 1;
      const s = Math.ceil(at / unit), bytes = Math.ceil(n / unit) * unit;
      if (!x.length || (s + bytes / unit) * unit > max) return null;
      at = (s + bytes / unit) * unit;
      return { s, e: s + bytes / unit - 1, rate, n, len, sh, dn: Math.max(1, Math.min(65535, Math.round(rate / fs * 65536))) };
    });
  };
  if (hw === 'aes') o.a = mk(() => RATE_A(chip), 8, 16777216);
  const B = B_MEM[chip]; o.b = mk(sr => Math.min(sr, fs), B.sh, B.max);
  return o;
};
// a map's bytes: each entry's sound (with its gain), at its rate, encoded
function romOf(list, map, enc) {
  let top = 0; for (const m of map) if (m) top = Math.max(top, (m.e + 1) << m.sh);
  const rom = new Uint8Array(top);
  map.forEach((m, k) => {
    if (!m) return; const e = list[k], g = e.g != null ? e.g : 1, x = CS.pcmFloat(e), sr = e.sr || 22050;
    let y = resample(x, sr, m.rate); if (y.length > m.len) y = y.subarray(0, m.len);
    const z = new Float32Array(y.length); for (let i = 0; i < y.length; i++) z[i] = Math.max(-1, Math.min(1, y[i] * g));
    rom.set(enc(z).subarray(0, m.n), m.s << m.sh);
  });
  return rom;
}
// (cached by the list's content and the map: a project sent again, or by the page's helper, js/ui/prep.js, is not encoded again)
const romCache = new Map(); (CS.SCACHE = CS.SCACHE || {}).rom = romCache;
CS.pcmRom = (list, map, kind) => {
  const key = kind + JSON.stringify(map) + JSON.stringify(list.map(e => e && [e.kit, e.sr, e.g, e.dec, e.d ? e.d.length + e.d.slice(0, 48) + e.d.slice(e.d.length >> 1, (e.d.length >> 1) + 48) + e.d.slice(-48) : 0]));
  let r = romCache.get(key); if (!r) { r = romOf(list, map, kind === 'a' ? encA : encB); if (romCache.size > 32) romCache.clear(); romCache.set(key, r); }
  return r;
};
/* the rhythm section's ROM (ours): the six drums in the chip's order (BD SD TOP HH TOM RIM), each at the ADPCM-A rate,
   256-byte aligned. A table of [start, end] units like the AES's ADPCM-A. */
CS.OPNA_RHY = ['BD', 'SD', 'TOP', 'HH', 'TOM', 'RIM'];
const RHY_KIT = [['kick', 0.36], ['snare', 0.26], ['crash', 0.8], ['hat', 0.08], ['ltom', 0.38], ['rim', 0.07]];
let rhyRom = null;
CS.opnaRhythm = function () {
  if (rhyRom) return rhyRom;
  const rate = RATE_A('YM2608'), parts = [], tab = []; let at = 0;
  for (const [k, secs] of RHY_KIT) {
    const x = CS.pcmFloat({ kit: k, sr: Math.round(rate) }), n = Math.min(x.length, Math.round(secs * rate)), y = new Float32Array(n);
    for (let i = 0; i < n; i++) y[i] = x[i] * 0.92 * Math.min(1, (n - i) / (0.02 * rate));   // (a short fade where it is cut)
    const b = encA(y), units = Math.ceil(b.length / 256); parts.push([at, b]); tab.push([at >> 8, (at >> 8) + units - 1]); at += units * 256;
  }
  const rom = new Uint8Array(at); for (const [a, b] of parts) rom.set(b, a);
  return (rhyRom = { rom, tab });
};

/* ---------------- ADPCM-A: six channels (the OPNB's, or the OPNA's drums from its ROM) ---------------- */
class AdpcmA {
  constructor(n) { this.n = n; this.rom = new Uint8Array(0); this.tab = null; this.mute = 0; this.reset(); }
  reset() {
    this.tl = 0; this.ch = []; for (let i = 0; i < this.n; i++) this.ch.push({ on: false, a: 0, end: 0, acc: 0, si: 0, il: 0, l: 1, r: 1, s: 0, e: 0, out: 0 });
  }
  key(bits, off) {
    for (let i = 0; i < this.n; i++) {
      if (!(bits >> i & 1)) continue; const C = this.ch[i];
      if (off) { C.on = false; C.out = 0; continue; }
      const s = this.tab ? this.tab[i][0] : C.s, e = this.tab ? this.tab[i][1] : C.e;
      C.on = true; C.a = s << 9; C.end = (e + 1) << 9; C.acc = 0; C.si = 0; C.out = 0;   // (in nibbles)
    }
  }
  // one sample at the ADPCM-A rate: every playing channel's next nibble, its level and its side
  step() {
    let l = 0, r = 0; const tl = this.tl ^ 0x3F, R = this.rom;
    for (let i = 0; i < this.n; i++) {
      const C = this.ch[i]; if (!C.on) continue;
      if (C.a >= C.end || (C.a >> 1) >= R.length) { C.on = false; C.out = 0; continue; }
      const b = R[C.a >> 1], d = C.a & 1 ? b & 15 : b >> 4; C.a++;
      decA(C, d);
      const vol = (C.il ^ 0x1F) + tl;
      C.out = vol >= 63 ? 0 : (((sx12(C.acc) << 4) * (15 - (vol & 7))) >> (5 + (vol >> 3))) & ~3;
      if (this.mute >> i & 1) continue;
      if (C.l) l += C.out; if (C.r) r += C.out;
    }
    return [l, r];
  }
}
/* ---------------- ADPCM-B (delta-T): one channel ---------------- */
class AdpcmB {
  constructor(sh) { this.sh = sh; this.rom = new Uint8Array(0); this.mute = 0; this.reset(); }
  reset() { this.on = false; this.rep = false; this.s = 0; this.e = 0; this.dn = 0; this.lv = 0; this.l = 1; this.r = 1; this.a = 0; this.end = 0; this.pos = 0; this.acc = 0; this.prev = 0; this.step = 127; this.out = 0; }
  start() { this.on = true; this.a = (this.s << this.sh) * 2; this.end = ((this.e + 1) << this.sh) * 2; this.pos = 0; this.acc = 0; this.prev = 0; this.step = 127; }
  // one sample at the FM's rate
  tick() {
    if (!this.on) return [0, 0];
    this.pos += this.dn;
    while (this.pos >= 0x10000) {
      this.pos -= 0x10000;
      if (this.a >= this.end || (this.a >> 1) >= this.rom.length) { if (this.rep) { this.a = (this.s << this.sh) * 2; this.acc = 0; this.prev = 0; this.step = 127; } else { this.on = false; return [0, 0]; } }
      const b = this.rom[this.a >> 1], d = this.a & 1 ? b & 15 : b >> 4; this.a++;
      this.prev = this.acc; decB(this, d);
    }
    const v = (this.prev * (0x10000 - this.pos) + this.acc * this.pos) / 0x10000, o = (v * this.lv) / 256;
    this.out = o; if (this.mute) return [0, 0];
    return [this.l ? o : 0, this.r ? o : 0];
  }
}

/* ---------------- the machine ---------------- */
const TYPE = { YM2203: 'opn', YM2608: 'opna', YM2610: 'opnb' };
class OPNM {
  constructor(chip, L, R) {
    const clk = CS.OPN_CLOCK[chip], type = TYPE[chip]; this.chip = chip; this.type = type;
    this.mono = type === 'opn';
    this.fm = new CS.FM4(type, clk, CS.CPU, L, this.mono ? null : R);
    const both = this.mono ? L : { add: (t, d) => { L.add(t, d); R.add(t, d); } };
    this.ssg = new CS.AYPSG(both, CS.SSG_CLOCK[chip]); this.ssg.kk = 2;   // (the SSG about as loud as an FM voice, as the boards mix it)
    this.ada = type === 'opnb' ? new AdpcmA(6) : type === 'opna' ? new AdpcmA(6) : null;
    if (type === 'opna') { const R0 = CS.opnaRhythm(); this.ada.rom = R0.rom; this.ada.tab = R0.tab; }
    this.adb = type === 'opn' ? null : new AdpcmB(B_MEM[chip].sh);
    this.sub = 0; this.aL = 0; this.aR = 0; this.chips = {}; this._mute = 0;
    // the samples go in with the FM's outputs (the chip mixes them before its DAC): ADPCM-A held over three outputs
    this.fm.ext = () => {
      let l = 0, r = 0;
      if (this.ada) { if (this.sub === 0) { const o = this.ada.step(); this.aL = o[0]; this.aR = o[1]; } this.sub = (this.sub + 1) % 3; l += this.aL; r += this.aR; }
      if (this.adb) { const o = this.adb.tick(); l += o[0] * 0.5; r += o[1] * 0.5; }   // (its 16 bits against the ADPCM-A's 12 and the FM's 14)
      return [l / 16384, r / 16384];
    };
    this.lastPcm = null;
  }
  setChips(C) { this.chips = Object.assign({}, C || {}); }
  setPcm(list) {
    const hw = this.type === 'opnb' ? 'aes' : 'pc98', key = JSON.stringify((list || []).map(e => [e.name, e.kit, e.sr, e.g, e.d ? e.d.length + e.d.slice(0, 32) : 0]));
    if (this.type === 'opn' || key === this.lastPcm) return; this.lastPcm = key;
    const M = CS.pcmMaps(hw, list || []);
    if (M.a && this.type === 'opnb') this.ada.rom = CS.pcmRom(list, M.a, 'a');
    if (M.b) this.adb.rom = CS.pcmRom(list, M.b, 'b');
  }
  /* mute bits, in CS.MACHINES' order: FM (the chip's channels the machine has), the SSG's three, then the rhythm or
     the ADPCM-A's six, and the ADPCM-B */
  set mute(m) {
    this._mute = m; const t = this.type;
    if (t === 'opn') { this.fm.mute = m & 7; this.ssg.mute = (m >> 3) & 7; return; }
    if (t === 'opna') { this.fm.mute = m & 63; this.ssg.mute = (m >> 6) & 7; this.ada.mute = (m >> 9) & 1 ? 63 : 0; this.adb.mute = (m >> 10) & 1; return; }
    this.fm.mute = ((m & 3) << 1) | ((m >> 2 & 3) << 4); this.ssg.mute = (m >> 4) & 7; this.ada.mute = (m >> 7) & 63; this.adb.mute = (m >> 13) & 1;
  }
  get mute() { return this._mute; }
  write(a, v, t) {
    const k = a >> 16, r = a & 0xFFFF, port = k - 9; if (port < 0 || port > 1) return;
    if (port === 0 && r < 0x10) { this.ssg.setReg(r, v, t); return; }
    const T = this.type;
    if (T === 'opna' && port === 0 && r >= 0x10 && r < 0x20) { this.fm.run(t); this.rhyReg(r, v); return; }
    if (T === 'opna' && port === 1 && r < 0x11) { this.fm.run(t); this.bReg(r, v, true); return; }
    if (T === 'opnb' && port === 0 && r >= 0x10 && r < 0x1D) { this.fm.run(t); this.bReg(r - 0x10, v, false); return; }
    if (T === 'opnb' && port === 1 && r < 0x30) { this.fm.run(t); this.aReg(r, v); return; }
    this.fm.writeReg(port, r, v, t);
  }
  // the OPNA's rhythm: 10 key (bit 7: let go), 11 the total level, 18-1D each drum's sides and level
  rhyReg(r, v) {
    const A = this.ada;
    if (r === 0x10) A.key(v & 63, !!(v & 0x80));
    else if (r === 0x11) A.tl = v & 63;
    else if (r >= 0x18 && r < 0x1E) { const C = A.ch[r - 0x18]; C.l = v >> 7 & 1; C.r = v >> 6 & 1; C.il = v & 31; }
  }
  // the OPNB's ADPCM-A: 00 key, 01 total level, 08-0D sides / level, 10-15 · 18-1D start, 20-25 · 28-2D end (256-byte units)
  aReg(r, v) {
    const A = this.ada, i = r & 7, C = A.ch[i];
    if (r === 0x00) A.key(v & 63, !!(v & 0x80));
    else if (r === 0x01) A.tl = v & 63;
    else if (i > 5) return;
    else if (r >= 0x08 && r < 0x10) { C.l = v >> 7 & 1; C.r = v >> 6 & 1; C.il = v & 31; }
    else if (r >= 0x10 && r < 0x18) C.s = (C.s & 0xFF00) | v;
    else if (r >= 0x18 && r < 0x20) C.s = (C.s & 0xFF) | (v << 8);
    else if (r >= 0x20 && r < 0x28) C.e = (C.e & 0xFF00) | v;
    else if (r >= 0x28 && r < 0x30) C.e = (C.e & 0xFF) | (v << 8);
  }
  /* the ADPCM-B, by its register's place in the OPNA's map (the OPNB's is the same less its unused ones): 00 control
     (bit 7 start, 4 repeat, 0 reset), 01 sides, 02-03 start, 04-05 end, 09-0A delta-N, 0B level. On the OPNB its
     control is 10, sides 11, start 12-13, end 14-15, delta-N 19-1A, level 1B: the same less 0x10 */
  bReg(r, v, opna) {
    const B = this.adb;
    if (!opna && r >= 2) r = { 2: 2, 3: 3, 4: 4, 5: 5, 9: 9, 10: 10, 11: 11 }[r] != null ? r : -1;
    switch (r) {
      case 0: if (v & 1 || !(v & 0x80)) { B.on = false; B.out = 0; } else { B.rep = !!(v & 0x10); B.start(); } break;
      case 1: B.l = v >> 7 & 1; B.r = v >> 6 & 1; break;
      case 2: B.s = (B.s & 0xFF00) | v; break;
      case 3: B.s = (B.s & 0xFF) | (v << 8); break;
      case 4: B.e = (B.e & 0xFF00) | v; break;
      case 5: B.e = (B.e & 0xFF) | (v << 8); break;
      case 9: B.dn = (B.dn & 0xFF00) | v; break;
      case 10: B.dn = (B.dn & 0xFF) | (v << 8); break;
      case 11: B.lv = v; break;
    }
  }
  end(len) {
    this.fm.end(len); this.ssg.end(len);
  }
}
CS.OPNM = OPNM;
})(typeof globalThis !== 'undefined' ? globalThis : this);
