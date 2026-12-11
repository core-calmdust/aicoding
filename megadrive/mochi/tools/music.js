// PETTANTAN! (Mega Drive): the music and sound effects, compiled from the browser version's own sources
// (bitbox/games/mochi/music.js through bitbox/js/chip.js's MML compiler), so the ROM plays the same notes, instruments
// and envelopes as the browser's Famicom+VRC6 worklet (bitbox/js/chip-worklet.js), on the Mega Drive's chips:
//   FM 1-5 = 2A03 pulse 1, pulse 2, VRC6 pulse 1, pulse 2, VRC6 saw (patches from tools/fmpatches.json, made by fmfit.js)
//   FM 6   = DAC: the triangle and the drum samples, mixed by the Z80 (tools/zdriver.js)
//   PSG    = noise (music and SFX), tone 1-2 = the two SFX pulses
//   node megadrive/mochi/tools/music.js   -> megadrive/mochi/data/music.c, music.h
// Streams (src/snd.c plays them), per channel:
//   $00-$7F note (pitch, or noise period index, or drum sample) with the running attributes, then wait `delay` ticks
//   $80 i instrument · $81 v volume · $82 d s vibrato · $83 g gate · $84 lo hi delay · $85 lo hi wait (no note)
//   $86 end · $87 lo hi jump (byte offset within the song's data)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
global.window = global;
require(path.join(ROOT, 'bitbox/js/chip.js'));
require(path.join(ROOT, 'bitbox/games/mochi/music.js'));
const M = window.MochiMusic, C = window.Chip;
C.defineBank(M.insts); C.addSongs(M.songs); C.addSfx(M.sfx);
const ZD = require('./zdriver.js').build();
const PATCH = require('./fmpatches.json');

// song numbers: data/stages.h MU_*; effects: src/snd.h SFX_* (the order of music.js's sfx)
const SONGS = ['title', 'start', 'st1', 'st2', 'st3', 'shrine', 'palace', 'bonus', 'clear', 'miss', 'over', 'entry', 'allclear'];
const SFX = Object.keys(M.sfx);

// ---- instruments: sequences [n, loop, rel, values × n, next-before-release × n, next-after-release × n] ----
function nextIdx(len, loop, rel, i, released) {
  let nx = i + 1;
  if (!released && rel != null && rel >= 0 && rel < len) { if (nx >= rel) nx = loop != null && loop >= 0 && loop < rel ? loop : rel - 1; }
  else if (nx >= len) nx = loop != null && loop >= 0 && (rel == null || rel < 0 || loop >= rel) ? loop : len - 1;
  return Math.max(0, nx);
}
const seqs = new Map(), seqBytes = []; const seqOff = [];
function seqId(vals, loop, rel) {
  if (!vals || !vals.length) return 0xFFFF;
  const n = vals.length, row = [n].concat(vals.map(v => v & 255));
  for (const r of [false, true]) for (let i = 0; i < n; i++) row.push(nextIdx(n, loop, rel, i, r));
  const k = row.join(',');
  if (!seqs.has(k)) { seqs.set(k, seqBytes.length); seqBytes.push(...row); }
  return seqs.get(k);
}
function pitId(vals, loop) {   // [n, steps × n, next × n]; next = n: it has run out
  if (!vals || !vals.length) return 0xFFFF;
  const n = vals.length, row = [n].concat(vals.map(v => v & 255));
  for (let i = 0; i < n; i++) row.push(i + 1 < n ? i + 1 : loop != null && loop >= 0 ? loop : n);
  const k = 'p' + row.join(',');
  if (!seqs.has(k)) { seqs.set(k, seqBytes.length); seqBytes.push(...row); }
  return seqs.get(k);
}
const INST = M.insts.map(i => ({
  vol: seqId(i.vol, i.loop, i.rel), arp: seqId(i.arp, i.arpLoop, -1), pit: pitId(i.pit, i.pitLoop), duty: seqId(i.duty, i.dutyLoop, -1),
  d: i.d != null ? i.d : 2, mode: i.mode ? 1 : 0, rel: i.vol && i.rel != null && i.rel >= 0 && i.rel < i.vol.length ? i.rel : 255, arpX: i.arpX || 1,
}));
if (seqBytes.length > 65000) throw new Error('sequences too long');

// ---- a channel's events → stream bytes ----
// events: [tick, pitch, gate, inst, vol, vibD, vibS, port, duty, slur]
function encode(ev, len, loop, label) {
  for (const e of ev) if (e[7] || e[9] || e[8] >= 0) throw new Error(label + ': portamento / slur / duty override are not supported');
  const out = [], pos = [];
  const st0 = () => ({ inst: -1, vol: -1, vib: '', G: -1, D: -1 });
  function evBytes(e, D, s, full) {
    const b = [];
    if (full || e[3] !== s.inst) { b.push(0x80, e[3]); s.inst = e[3]; }
    if (full || e[4] !== s.vol) { b.push(0x81, e[4]); s.vol = e[4]; }
    const vib = e[5] + ',' + e[6]; if (full || vib !== s.vib) { b.push(0x82, e[5], e[6]); s.vib = vib; }
    if (full || e[2] !== s.G) { if (e[2] > 255) throw new Error(label + ': gate > 255'); b.push(0x83, e[2]); s.G = e[2]; }
    if (full || D !== s.D) { b.push(0x84, D & 255, D >> 8); s.D = D; }
    b.push(e[1]);
    return b;
  }
  const wait = w => w > 0 ? [0x85, w & 255, w >> 8] : [];
  const st = st0();
  out.push(...wait(ev.length ? ev[0][0] : len));
  ev.forEach((e, i) => { const D = (i + 1 < ev.length ? ev[i + 1][0] : len) - e[0]; out.push(...evBytes(e, D, st, false)); pos.push(out.length); });
  const fix = [];
  if (loop < 0) out.push(0x86);
  else {
    let p = 0; while (p < ev.length && ev[p][0] < loop) p++;
    out.push(0x87); fix.push([out.length, out.length + 2]); out.push(0, 0);
    if (p >= ev.length) { const at = out.length; out.push(...wait(len - loop)); out.push(0x87); fix.push([out.length, at]); out.push(0, 0); }
    else {
      out.push(...wait(ev[p][0] - loop));
      const D = (p + 1 < ev.length ? ev[p + 1][0] : len) - ev[p][0];
      out.push(...evBytes(ev[p], D, st0(), true));
      out.push(0x87); fix.push([out.length, pos[p]]); out.push(0, 0);
    }
  }
  return { bytes: out, fix };
}

let c = '/* generated by megadrive/mochi/tools/music.js — do not edit */\n#include "md.h"\n#include "music.h"\n';
let h = '/* generated by megadrive/mochi/tools/music.js */\n#ifndef MUSIC_H\n#define MUSIC_H\n#include "md.h"\n';
h += 'typedef struct { u16 vol, arp, pit, duty; u8 d, mode, rel, arpx; } SndInst;\n';
h += 'typedef struct { const u8 *data; u16 len; s16 loop; u16 ch[8]; } SndSong;\n';   /* ch: offsets, 0xFFFF = silent */
h += 'typedef struct { const u8 *data; u16 ch[3]; u8 pri; } SndSfx;\n';
h += 'typedef struct { u8 fb, m1, t1, m2, t2, m3, t3, m4, t4, lvl; } FmPatch;\n';
c += `const u8 SND_SEQ[${seqBytes.length}] = {${seqBytes.join(',')}};\n`;
c += `const SndInst SND_INST[${INST.length}] = {${INST.map(i => `{${i.vol},${i.arp},${i.pit},${i.duty},${i.d},${i.mode},${i.rel},${i.arpX}}`).join(',')}};\n`;
h += `extern const u8 SND_SEQ[];\nextern const SndInst SND_INST[];\n`;
let total = 0;
SONGS.forEach((name, si) => {
  const s = C.songs[name]; if (!s) throw new Error('no song ' + name);
  const bytes = [], offs = [];
  s.ch.forEach((ev, k) => {
    if (!ev.length) { offs.push(0xFFFF); return; }
    const r = encode(ev, s.len, s.loop, name + '/' + k), base = bytes.length;
    for (const [at, to] of r.fix) { r.bytes[at] = (base + to) & 255; r.bytes[at + 1] = (base + to) >> 8; }
    offs.push(base); bytes.push(...r.bytes);
  });
  if (bytes.length > 65535) throw new Error(name + ' too long');
  total += bytes.length;
  c += `static const u8 SONG_${si}[${bytes.length}] = {${bytes.join(',')}};\n`;
});
c += `const SndSong SND_SONG[${SONGS.length}] = {${SONGS.map((n, si) => { const s = C.songs[n]; const offs = []; let base = 0;
  s.ch.forEach((ev, k) => { if (!ev.length) offs.push(0xFFFF); else { offs.push(base); base += encode(ev, s.len, s.loop, '').bytes.length; } });
  return `{SONG_${si},${s.len},${s.loop},{${offs.join(',')}}}`; }).join(',')}};\n`;
h += `#define N_SONGS ${SONGS.length}\nextern const SndSong SND_SONG[];\n`;
SFX.forEach((name, i) => {
  const s = C.sfxs[name], bytes = [], offs = [];
  s.ch.forEach((ev, k) => {
    if (!ev || !ev.length) { offs.push(0xFFFF); return; }
    const L = ev[ev.length - 1][0] + ev[ev.length - 1][2] + 1;
    const r = encode(ev, L, -1, 'sfx ' + name); offs.push(bytes.length); bytes.push(...r.bytes);
  });
  c += `static const u8 SFX_${i}[${bytes.length}] = {${bytes.join(',')}};\n`;
  s._offs = offs;
});
c += `const SndSfx SND_SFX[${SFX.length}] = {${SFX.map((n, i) => `{SFX_${i},{${C.sfxs[n]._offs.join(',')}},${C.sfxs[n].pri}}`).join(',')}};\n`;
h += `#define N_SFXS ${SFX.length}\nextern const SndSfx SND_SFX[];\n`;

// ---- pitch tables, in 1/16 semitone steps over the octave above MIDI 60 (C4) ----
// FM: f = fnum × 2^(block-1) × 7670453 / 144 / 2^20 ; fnum for block 4 (the driver shifts for other octaves)
const MCLK = 7670453, fmF = (fnum, block) => fnum * Math.pow(2, block - 1) * MCLK / 144 / Math.pow(2, 20);
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const FNUM = []; for (let i = 0; i < 192; i++) { const f = mtof(60 + i / 16); FNUM.push(Math.round(f / fmF(1, 4))); }
// PSG: period = 3579545 / (32 f) at C4..B4 × 16 (u16, the driver shifts right per octave up / left down)
const PSGP = []; for (let i = 0; i < 192; i++) { const f = mtof(60 + i / 16); PSGP.push(Math.round(3579545 / (32 * f) * 16)); }
// triangle: the Z80's 16-bit phase over 32 steps → inc = f × 65536 / rate (C4 octave × 16; the driver shifts)
const TRINC = []; for (let i = 0; i < 192; i++) { const f = mtof(60 + i / 16); TRINC.push(Math.round(f * 65536 / ZD.RATE * 16)); }
for (const t of [FNUM, PSGP, TRINC]) if (Math.max(...t) > 65535) throw new Error('table overflow');
c += `const u16 SND_FNUM[192] = {${FNUM.join(',')}};\nconst u16 SND_PSGP[192] = {${PSGP.join(',')}};\nconst u16 SND_TRINC[192] = {${TRINC.join(',')}};\n`;
h += 'extern const u16 SND_FNUM[192], SND_PSGP[192], SND_TRINC[192];\n';
// NES noise periods (CPU cycles) → PSG noise from tone 3: shift rate 3579545 / (32 N) vs 1789773 / period
const NOISE_P = [4, 8, 16, 32, 64, 96, 128, 160, 202, 254, 380, 508, 762, 1016, 2034, 4068];
c += `const u16 SND_NOISE[16] = {${NOISE_P.map(p => Math.max(1, Math.min(1023, Math.round(p * 3579545 / (32 * 1789773))))).join(',')}};\n`;
h += 'extern const u16 SND_NOISE[16];\n';
// volume (0..15, linear amplitude as the Famicom) → FM total-level steps (0.75 dB) and PSG attenuation (2 dB)
const PSG_ATT = 6;   // the PSG noise measured ~4× louder than the browser's, relative to the rest (2 dB steps)
const db = v => v > 0 ? -20 * Math.log10(v / 15) : 200;
c += `const u8 SND_TLV[16] = {${Array.from({ length: 16 }, (_, v) => Math.min(127, Math.round(db(v) / 0.75))).join(',')}};\n`;
c += `const u8 SND_PSGV[16] = {${Array.from({ length: 16 }, (_, v) => Math.min(15, Math.round(db(v) / 2) + (v ? PSG_ATT : 0))).join(',')}};\n`;
h += 'extern const u8 SND_TLV[16], SND_PSGV[16];\n';
// sine for vibrato: sin(2πi/256) × 127
c += `const s8 SND_SIN[256] = {${Array.from({ length: 256 }, (_, i) => Math.round(Math.sin(2 * Math.PI * i / 256) * 127)).join(',')}};\n`;
h += 'extern const s8 SND_SIN[256];\n';

// ---- FM patches and levels ----
// Loudness: the worklet's mixer, at volume 15: a 2A03 pulse ≈ 0.149 peak-to-peak (its RMS by duty), a VRC6 pulse 0.113,
// the saw 0.117 (a 7-step ramp). The Mega Drive scale: RMS 0.0745 (the 2A03 50 % pulse) = an FM channel at TL 9
// below full. lvl = the carriers' extra attenuation that brings each patch's own RMS there.
const nesRms = (k, duty) => k === 'p' ? 0.149 * Math.sqrt(duty * (1 - duty)) : k === 'v' ? 0.113 * Math.sqrt(duty * (1 - duty)) : 0.117 / Math.sqrt(12) * 1.08;
const REF = 0.0745, REF_TL = 18;   // 16: measured against the DAC (triangle, drums), which cannot go louder (tools/ref-wav.js, solo channels)
const PNAMES = ['p0', 'p1', 'p2', 'p3', 'v0', 'v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'saw'];
const PD = { p0: 0.125, p1: 0.25, p2: 0.5, p3: 0.75 }; for (let d = 0; d < 8; d++) PD['v' + d] = (d + 1) / 16; PD.saw = 0;
const LV = PNAMES.map(n => { const p = PATCH[n], want = nesRms(n[0], PD[n]) / REF, have = p.rms; return Math.max(0, Math.round(REF_TL + -20 * Math.log10(want / have) / 0.75)); });
c += `const FmPatch SND_PATCH[${PNAMES.length}] = {${PNAMES.map((n, i) => { const p = PATCH[n]; return `{${p.fb},${p.m1},${p.t1},${p.m2},${p.t2},${p.m3},${p.t3},${p.m4},${p.t4},${LV[i]}}`; }).join(',')}};\n`;
h += 'extern const FmPatch SND_PATCH[13];\n#define PATCH_V 4\n#define PATCH_SAW 12\n';

// ---- the Z80 program, its triangle table and the drum samples ----
c += `const u8 SND_Z80[${ZD.bytes.length}] = {${[...ZD.bytes].join(',')}};\n`;
h += `#define Z80_VARS 0x${ZD.VARS.toString(16)}\n#define Z80_TRIPAGE 0x${ZD.TRIPAGE.toString(16)}\nextern const u8 SND_Z80[${ZD.bytes.length}];\n`;
// the 2A03 mixer: triangle step t adds t/8227, a DPCM level d adds d/22638 (same nonlinear stage): in DAC units the
// triangle step is worth 22638/8227 ≈ 2.75 DPCM levels. The DAC: 1 DPCM level = KD units around 0x80.
const KD = 0.9, KT = KD * 22638 / 8227;
const TRI = []; for (let i = 0; i < 256; i++) { const st = i >> 3, v = st < 16 ? 15 - st : st - 16; TRI.push(Math.round((v - 7.5) * KT) & 255); }
c += `const u8 SND_TRI[256] = {${TRI.join(',')}};\n`;
h += 'extern const u8 SND_TRI[256];\n';
// DPCM: replay the 1-bit deltas at 33144 Hz (rate 15) from level 64, then resample to the Z80's rate (box filter)
const SMP = [], SOFF = [];
for (const s of C.SAMPLES) {
  const bits = s.bits, n = bits.length * 8, lv = new Float64Array(n); let l = 64;
  for (let i = 0; i < n; i++) { const b = (bits[i >> 3] >> (i & 7)) & 1; if (b) { if (l <= 125) l += 2; } else if (l >= 2) l -= 2; lv[i] = l - 64; }
  const step = 33144 / ZD.RATE, m = Math.floor(n / step), out = [];
  for (let j = 0; j < m; j++) { const a = j * step, b = a + step; let s2 = 0, w = 0; for (let i = Math.floor(a); i < Math.ceil(b) && i < n; i++) { const ww = Math.min(b, i + 1) - Math.max(a, i); s2 += lv[i] * ww; w += ww; } out.push(s2 / w); }
  // let the end come back to the middle over 4 ms (the worklet's DAC drifts back slowly; a step here would click)
  const tail = Math.round(ZD.RATE * 0.004), last = out[out.length - 1]; for (let j = 1; j <= tail; j++) out.push(last * (1 - j / tail));
  SOFF.push([SMP.length, out.length]); for (const v of out) SMP.push(Math.max(-127, Math.min(127, Math.round(v * KD))) & 255);
}
if (SMP.length > 32768) throw new Error('drum samples > 32 KB');
c += `const u8 SND_DRUMS[${SMP.length}] __attribute__((section(".zbank"), aligned(32768))) = {${SMP.join(',')}};\n`;
c += `const u16 SND_DRUM_OFF[${SOFF.length}][2] = {${SOFF.map(o => `{${o[0]},${o[1]}}`).join(',')}};\n`;
h += 'extern const u8 SND_DRUMS[];\nextern const u16 SND_DRUM_OFF[][2];\n';
h += '#endif\n';
fs.writeFileSync(path.join(__dirname, '../data/music.c'), c); fs.writeFileSync(path.join(__dirname, '../data/music.h'), h);
console.log('songs', total, 'bytes; sequences', seqBytes.length, '; drums', SMP.length, 'bytes at', ZD.RATE.toFixed(0), 'Hz; patch levels', LV.join(','));
