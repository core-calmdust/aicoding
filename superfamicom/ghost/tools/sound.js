// GHOST TRAIN (SFC): the browser version's music and sound effects (bitbox/games/ghost/music.js, played by
// bitbox/js/chip-worklet.js) for the S-DSP: the SPC700 driver (src/spc/driver.spc, our own, assembled by tools/spcasm.js),
// its BRR waves and drums and the voice streams, as one image for SPC RAM ($0200 on) that SpcBoot uploads once.
//   node tools/sound.js [--stat]    → build/spc.bin, build/snd.inc (song / effect numbers)     (claude/sfc-ghost-spec.md §10)
// The browser's own sequencer runs here, tick by tick (60 Hz), so every envelope, arpeggio, slide and release is the
// browser's. Its 8 voices (2A03 pulse ×2, triangle, noise, DPCM, VRC6 pulse ×2, saw) are the DSP's 8 voices in that
// order; the effects' lines A, B, N borrow voices 6, 7, 3 while they sound. Waves are one cycle of BRR (64, 32 or 16
// samples, chosen per note so the wave's own rate stays under 32 kHz), the 2A03 noise is the DSP's noise, the DPCM drums
// are the browser's 1-bit streams played back and resampled. Levels go by each voice's swing in the browser's mixer:
// a token's level (0-127) is the DSP voice's GAIN, the wave's volume table entry is its VOL.
// Streams, one per voice (8 a song, 3 an effect), a token a tick:
//   00-7F level         80-BF hold (n & 63) + 1 ticks      C0 off       C1 d: pitch + d (s8)       C2 lo hi: pitch
//   C3 w g: wave, level (key-on after off)                  C4 lo hi: this tick's second half's pitch (prefix: the 120 Hz arpeggio)
//   C5 lo hi n: play the n items at lo hi (a back-reference) C6 end      C7 d s: vibrato depth, speed (prefix)
//   C8 p: vibrato phase (prefix)       C9 g d: level, pitch + d       CA g lo hi: level, pitch      CB w g lo hi: wave, level, pitch
//   CC w: drum w (key-on, level 127, its pitch)              D1-FF lo hi: play (b - D0) items at lo hi
// The pitch of a noise "wave" (NW) is the DSP's noise clock (0-31).
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
const A = require('./spcasm');
global.window = global;
require(path.join(ROOT, 'bitbox/js/chip.js'));
require(path.join(ROOT, 'bitbox/games/ghost/music.js'));
const M = window.GhostMusic, Chip = window.Chip;
// (the BITBOX sound logo, bitbox/js/bootsnd.js: its instruments join the bank, its tune is the song 'bblogo': src/boot.s)
const BOOT = require(path.join(ROOT, 'bitbox/js/bootsnd.js'));
Chip.defineBank(M.insts.concat(BOOT.insts.filter(i => !M.insts.some(j => j.name === i.name)))); Chip.addSongs(M.songs); Chip.addSfx(M.sfx);
Chip.addSongs({ bblogo: BOOT.song });
global.AudioWorkletProcessor = class { constructor() { this.port = { postMessage() {}, onmessage: null }; } };
global.registerProcessor = (n, c) => { global.ChipW = c; }; global.sampleRate = 48000;
require(path.join(ROOT, 'bitbox/js/chip-worklet.js'));

const SONGS = ['st1', 'st2', 'st3', 'st4', 'st5', 'boss', 'ending', 'story', 'start', 'clear', 'title', 'miss', 'over', 'entry', 'bblogo', 'again', 'fin'];   // (again: the restart's short jingle; fin: the ending tune closing with the ending's panels and THE END)
const SFXN = ['jump', 'land', 'clack', 'clack2', 'fork', 'click', 'dud', 'hum', 'low', 'freeze', 'catch0', 'catch1', 'catch2', 'catch3', 'catch4',
  'battery', 'item', 'cp', 'tier', 'oneup', 'boing', 'fizz', 'toss', 'cape', 'hat', 'bosshit', 'bossdie', 'roar', 'spit', 'chomp', 'thud', 'creak',
  'glass', 'scream', 'fall', 'tally', 'move', 'select', 'coin', 'pause', 'tick'];
for (let i = 0; i < 12; i++) SFXN.push('tk' + i);
const CPU = 1789773;

/* ---------------- levels: the browser's mixer → the DSP ---------------- */
const G = 1.0;                                    // the whole mix: as loud as the browser (the DSP adds the voices linearly; no song clips)
const K = 1.5 * 32767 * 0.9 * G;                  // a swing of 1 in the browser's output (×1.5, volume 0.9) in DSP units
const TN0 = 64 / 22638, TG = 159.79 / Math.pow(1 + 100 * TN0, 2);   // the triangle/noise/DPCM mixer's slope at the DPCM's rest level
const swing = {
  p: o => o > 0 ? 95.88 / (8128 / o + 100) : 0,
  t: o => o > 0 ? 15 * TG / 8227 : 0,
  n: o => o * TG / 12241,
  nS: o => o > 0 ? 159.79 / (12241 / o + 100) : 0,
  v: o => o * 0.00752,
  s: o => ((6 * Math.round(o * 42 / 15)) >> 3) * 0.00376,
};
// the loudest swing of each kind of wave: that is level 127
const SWMAX = { p: swing.p(15), v: swing.v(15), t: swing.t(1), s: swing.s(15), n: Math.max(swing.n(15), swing.nS(15)) };
SWMAX.short = SWMAX.n;
const WPP = 16384;                                // a wave's peak-to-peak in the DSP's sample units
// the DSP noise's loudness as a binary wave's peak-to-peak (2 × its RMS)
const NOISE_PP = (() => { let n = 0x4000, s = 0; for (let i = 0; i < 32767; i++) { const fb = ((n << 13) ^ (n << 14)) & 0x4000; n = fb ^ (n >> 1); const o = ((n * 2) << 16) >> 16; s += o * o; } return 2 * Math.sqrt(s / 32767); })();
// VOL for a wave of kind k (GAIN 127 × VOL ≈ the swing at its top): out ≈ sample × GAIN/128 × VOL/128
const volOf = (k) => Math.round(SWMAX[k] * K * 128 * 128 / 127 / (k === 'n' ? NOISE_PP / 1.3 : WPP));   // (the DSP's noise is darker than the 2A03's: +2.3 dB keeps the effects' clacks as loud)

/* ---------------- BRR ---------------- */
const clamp16 = (v) => v < -32768 ? -32768 : v > 32767 ? 32767 : v;
function brrDec(nib, shift, filter, p1, p2h) {       // (the S-DSP's decoder, as blargg's: p1 the last sample, p2h the one before / 2)
  let s = (nib << shift) >> 1; if (shift >= 13) s = nib < 0 ? -2048 : 0;
  if (filter === 1) { s += p1 >> 1; s += (-p1) >> 5; }
  else if (filter === 2) { s += p1; s -= p2h; s += p2h >> 4; s += (p1 * -3) >> 6; }
  else if (filter === 3) { s += p1; s -= p2h; s += (p1 * -13) >> 7; s += (p2h * 3) >> 4; }
  s = clamp16(s); return (s * 2) << 16 >> 16;
}
function brrBlock(x, p1, p2, filters) {
  let best = null;
  for (const f of filters) for (let sh = 0; sh <= 12; sh++) {
    let a = p1, b = p2, err = 0; const nib = [], out = [];
    for (let i = 0; i < 16; i++) {
      let bn = 0, be = Infinity, bv = 0;
      for (let n = -8; n < 8; n++) { const v = brrDec(n, sh, f, a, b >> 1), e = (v - x[i]) * (v - x[i]); if (e < be) { be = e; bn = n; bv = v; } }
      err += be; nib.push(bn); out.push(bv); b = a; a = bv;
      if (best && err >= best.err) break;
    }
    if (nib.length === 16 && (!best || err < best.err)) best = { err, f, sh, nib, out };
  }
  return best;
}
// x: samples (a multiple of 16); loop: the whole thing loops (from the start). Returns the bytes and the decoded samples.
function brr(x, loop) {
  const nb = x.length >> 4; let h = loop ? [x[x.length - 1], x[x.length - 2]] : [0, 0], res;
  for (let it = 0; it < (loop ? 4 : 1); it++) {
    let p1 = h[0], p2 = h[1]; res = [];
    for (let k = 0; k < nb; k++) {
      const b = brrBlock(x.slice(k * 16, k * 16 + 16), p1, p2, k === 0 && !loop ? [0] : [0, 1, 2, 3]);
      res.push(b); p1 = b.out[15]; p2 = b.out[14];
    }
    if (h[0] === p1 && h[1] === p2) break;
    h = [p1, p2];
  }
  const bytes = [];
  res.forEach((b, k) => {
    bytes.push((b.sh << 4) | (b.f << 2) | (loop ? 2 : 0) | (k === nb - 1 ? 1 : 0));
    for (let i = 0; i < 16; i += 2) bytes.push(((b.nib[i] & 15) << 4) | (b.nib[i + 1] & 15));
  });
  return { bytes, dec: res.flatMap(b => b.out), err: Math.sqrt(res.reduce((s, b) => s + b.err, 0) / x.length) };
}

/* ---------------- the waves (one cycle each, zero mean) ---------------- */
const LENS = [64, 32, 16];
const SHORT = (() => { let l = 1; const b = []; for (let i = 0; i < 93; i++) { const fb = (l & 1) ^ ((l >> 6) & 1); l = (l >> 1) | (fb << 14); b.push(l & 1); } return b; })();
const SHAPE = {        // phase 0..1 → 0..1 (the chip's own steps)
  p0: t => t < 0.125 ? 1 : 0, p1: t => t < 0.25 ? 1 : 0, p2: t => t < 0.5 ? 1 : 0,
  t: t => { const i = Math.floor(t * 32); return (i < 16 ? 15 - i : i - 16) / 15; },
  s: t => Math.floor(t * 7) / 6,
  short: t => SHORT[Math.floor(t * 93)] ? 0 : 1,
};
for (let d = 0; d < 8; d++) SHAPE['v' + d] = t => t < (d + 1) / 16 ? 1 : 0;
const WAVES = [], WIX = new Map();     // {key, kind, L, bytes}
function waveId(type, L) {
  const key = type + ':' + L; if (WIX.has(key)) return WIX.get(key);
  // the 2A03's 25 % and the VRC6's 4/16 are one wave; likewise 12.5 % / 2/16 and 50 % / 8/16
  const same = { v1: 'p0', v3: 'p1', v7: 'p2' }[type];
  if (same) { const id = waveId(same, L); WIX.set(key, id); return id; }
  const f = SHAPE[type], x = [];
  for (let i = 0; i < L; i++) { let s = 0; for (let j = 0; j < 8; j++) s += f((i + (j + 0.5) / 8) / L); x.push(s / 8); }   // (box-filtered)
  const mean = x.reduce((a, b) => a + b, 0) / L, lo = Math.min(...x), hi = Math.max(...x);
  const y = x.map(v => Math.round((v - mean) / (hi - lo || 1) * WPP));
  const id = WAVES.length; WAVES.push({ key, kind: type[0] === 'p' ? 'p' : type === 'short' ? 'short' : type[0], L, bytes: brr(y, true).bytes, loop: true });
  WIX.set(key, id); return id;
}
const NOISE_RATES = [0, 16, 21, 25, 31, 42, 50, 63, 83, 100, 125, 167, 200, 250, 333, 400, 500, 667, 800, 1000, 1300, 1600, 2000, 2700, 3200, 4000, 5300, 6400, 8000, 10700, 16000, 32000];
const noiseClock = (r) => { let b = 1, be = Infinity; for (let i = 1; i < 32; i++) { const e = Math.abs(Math.log(NOISE_RATES[i] / r)); if (e < be) { be = e; b = i; } } return b; };

/* ---------------- the DPCM drums, played as the browser plays them, at their own rate ---------------- */
const DRUM_RATE = [16000, 22050, 16000, 16000, 12000, 22050, 22050, 16000];
const DRUMS = Chip.SAMPLES.map((smp, i) => {
  if (!smp) return null;
  const r0 = CPU / 54, n = smp.bits.length * 8, lv = []; let l = 64;
  for (let k = 0; k < n; k++) { const bit = (smp.bits[k >> 3] >> (k & 7)) & 1; if (bit) { if (l <= 125) l += 2; } else if (l >= 2) l -= 2; lv.push(l); }
  // output: the triangle/noise/DPCM mixer around the rest level, then low-passed (windowed sinc) to the new rate
  const R = DRUM_RATE[i], fc = Math.min(R / 2 * 0.9, 14000), m = Math.ceil(lv.length * R / r0), x = [];
  const amp = TG / 22638 * K * 128 * 128 / 127 / 100;           // (played at GAIN 127, VOL 100)
  for (let j = 0; j < m; j++) {
    const c = j * r0 / R; let s = 0, w = 0;
    for (let k = Math.floor(c) - 24; k <= Math.ceil(c) + 24; k++) {
      if (k < 0 || k >= lv.length) continue;
      const d = k - c, win = 0.5 + 0.5 * Math.cos(Math.PI * d / 25), sinc = d === 0 ? 1 : Math.sin(2 * Math.PI * fc / r0 * d) / (2 * Math.PI * fc / r0 * d);
      s += (lv[k] - 64) * sinc * win; w += sinc * win;
    }
    x.push(Math.round(clamp16(s / (w || 1) * amp)));
  }
  while (x.length % 16) x.push(0);
  for (let k = 0; k < 16; k++) x.push(0);                       // (a silent block at the end)
  const b = brr(x, false);
  return { rate: R, bytes: b.bytes, pitch: Math.round(R * 4096 / 32000), err: b.err };
});

/* ---------------- the browser's voices, tick by tick ---------------- */
function worklet() {
  const w = new ChipW(); w.insts = Chip.bank.list; w.samples = Chip.SAMPLES;
  const trig = w.trigger.bind(w);
  w.trigger = (v, n) => { trig(v, n); if (v.kind === 'd') v._hit = n[1]; };
  const fr = w.frame.bind(w);
  w.frame = v => { const s = Math.sin; Math.sin = () => 0; fr(v); Math.sin = s; };   // (no vibrato: the driver adds it)
  return w;
}
// one tick of a voice: {type, f, f2 (the second half), g, vd, vs, ph} or null (silent); drums {drum: n}
function vstate(v, sfx) {
  if (v.kind === 'd') { const h = v._hit; v._hit = undefined; return h != null && DRUMS[h] ? { drum: h } : null; }
  if (!v.on || v.outVol <= 0) return null;
  let r;
  if (v.kind === 'n') {
    const rate = CPU / (v.nper || 4), sw = (sfx ? swing.nS : swing.n)(v.outVol);
    r = v.shortMode ? { type: 'short', f: rate / 93, k: 'short', sw } : { type: 'noise', clk: noiseClock(rate), k: 'n', sw };
  } else {
    const type = v.kind === 'p' ? 'p' + [0, 1, 2, 1][v.duty & 3] : v.kind === 'v' ? 'v' + (v.duty & 7) : v.kind;
    r = { type, f: v.freq, k: v.kind === 'p' || v.kind === 'v' ? (v.kind === 'p' ? 'p' : 'v') : v.kind, sw: swing[v.kind](v.outVol) };
    if (v.arpF && v.arpF.length > 1) r.f2 = v.arpF[1];
  }
  // a VRC6 pulse plays the pulse waves too: its level is measured against them
  const km = r.k === 'v' ? 'p' : r.k;
  r.g = Math.max(1, Math.min(127, Math.round(127 * r.sw * (SWMAX[r.k] / SWMAX[km]) / SWMAX[r.k])));
  r.km = km;
  if (v.vibD > 0) { r.vd = v.vibD; r.vs = v.vibS; r.ph = Math.round(v.vibP * 256) & 255; }
  return r;
}
// the waves and pitches: one wave length a sounding run (so a duty change never jumps an octave), noise as the DSP's
function place(seq) {
  let i = 0;
  while (i < seq.length) {
    if (!seq[i] || seq[i].drum != null) { i++; continue; }
    let j = i, fmax = 0; const noise = seq[i].type === 'noise';
    while (j < seq.length && seq[j] && seq[j].drum == null && (seq[j].type === 'noise') === noise) { fmax = Math.max(fmax, seq[j].f || 0, seq[j].f2 || 0); j++; }
    const lens = (seq[i].type === 'short') ? [192, 96, 48, 16] : LENS;
    const L = lens.find(l => fmax * l <= 32000) || lens[lens.length - 1];
    for (let k = i; k < j; k++) {
      const s = seq[k];
      if (noise) { s.w = 'NW'; s.p = s.clk; continue; }
      s.w = waveId(s.type, L); s.p = Math.min(0x3FFF, Math.round(s.f * L * 4096 / 32000));
      if (s.f2) s.half = Math.min(0x3FFF, Math.round(s.f2 * L * 4096 / 32000));
    }
    i = j;
  }
  return seq;
}
function songStates(name) {
  const s = Chip.songs[name], w = worklet();
  w.msg({ type: 'play', song: s, name });
  const voices = w.mus.map(() => []);
  for (let t = 0; t < s.len; t++) { w.stepMusic(); w.mus.forEach((v, i) => voices[i].push(vstate(v, false))); }
  return { voices: voices.map(place), len: s.len, loop: s.loop };
}
function sfxStates(name) {
  const d = Chip.sfxs[name], w = worklet();
  w.msg({ type: 'sfx', sfx: d, pri: d.pri });
  const out = [[], [], []], done = [0, 0, 0];
  for (let i = 0; i < 3; i++) if (!d.ch[i] || !d.ch[i].length) done[i] = 1;
  for (let t = 0; t < 900 && done.some(x => !x); t++) {
    w.stepSfx();
    for (let i = 0; i < 3; i++) {
      if (done[i]) continue;
      const v = w.sfx[i];
      if (!w.sfxQ[i] && !v.on && v.outVol === 0) { done[i] = 1; continue; }
      out[i].push(vstate(v, true));
    }
  }
  return out.map(place);
}

/* ---------------- tokens ---------------- */
let NW = -1;      // the noise "wave" number (set when the waves are known)
const wnum = (w) => w === 'NW' ? NW : w;
function tokens(seq, loop) {
  const out = []; let cur, off = true, loopTok = -1, hold = 0, vd = 0, vs = 0, ph = 0;
  const flush = () => { while (hold > 0) { const n = Math.min(64, hold); out.push({ b: [0x80 | (n - 1)], ticks: n }); hold -= n; } };
  for (let t = 0; t < seq.length; t++) {
    const s = seq[t], key = t === loop, b = [];
    if (key) { flush(); loopTok = out.length; cur = undefined; off = true; vd = vs = 0; ph = 0; b.push(0xC7, 0, 0); }
    if (s && s.drum != null) { flush(); b.push(0xCC, s.w); out.push({ b, ticks: 1 }); continue; }
    if (s) {
      const wd = s.vd || 0, ws = wd ? s.vs : 0;
      if (wd !== vd || ws !== vs) { b.push(0xC7, wd, ws); vd = wd; vs = ws; if (!wd) ph = 0; }
      if (vd) { let nx = (ph + vs * 4) & 255; if (nx !== s.ph) { b.push(0xC8, (s.ph - vs * 4) & 255); nx = s.ph; } ph = nx; }
    }
    const same = !key && cur !== undefined && (s === null ? off : !off && s.w === cur.w && s.p === cur.p && s.g === cur.g && !s.half && !cur.half);
    if (same && !b.length) { hold++; continue; }
    flush();
    if (s && s.half != null) b.push(0xC4, s.half & 255, s.half >> 8);
    if (s === null) { if (!off || key) b.push(0xC0); }
    else if (key || !cur || off || s.w !== cur.w) {
      if (!key && cur && s.p === cur.p) b.push(0xC3, wnum(s.w), s.g); else b.push(0xCB, wnum(s.w), s.g, s.p & 255, s.p >> 8);
    } else {
      const dp = s.p - cur.p, dg = s.g !== cur.g;
      if (dp === 0) b.push(s.g);
      else if (dp >= -128 && dp < 128) b.push(dg ? 0xC9 : 0xC1, ...(dg ? [s.g] : []), dp & 255);
      else b.push(...(dg ? [0xCA, s.g] : [0xC2]), s.p & 255, s.p >> 8);
    }
    if (!b.length) { hold++; continue; }
    out.push({ b, ticks: 1 }); if (s) cur = s; off = !s;
  }
  flush();
  out.push({ b: [0xC6], ticks: 0 });
  return { out, loopTok };
}
// back-references (as the PC Engine's tools/music.js): a run of items that stands earlier is played from there,
// at most MAXD deep (the driver's stack)
const MAXD = 5;
function makeLZ() {
  const I = [], idx = new Map(); let stream = 0;
  return function lz(toks, base, protect) {
    const res = []; let pos = base, i = 0;
    const keys = toks.map(t => t.b.join(','));
    while (i < toks.length) {
      let best = null;
      if (toks[i].b[0] !== 0xC6) {
        const cand = idx.get(keys[i]) || [];
        for (let ci = cand.length - 1, tries = 0; ci >= 0 && tries < 3000; ci--, tries++) {
          const g = cand[ci]; let j = i, k = g, bytes = 0, depth = 0, n = 0;
          while (k < I.length && n < 255 && I[k].stream === I[g].stream && I[k].b[0] !== 0xC6) {
            const e = I[k].exp; if (j + e.length > toks.length) break;
            let ok = true; for (let q = 0; q < e.length; q++) if (e[q] !== keys[j + q] || (j + q === protect && j + q !== i)) { ok = false; break; }
            if (!ok) break;
            j += e.length; bytes += I[k].len; depth = Math.max(depth, I[k].depth); k++; n++;
          }
          const cost = n <= 47 ? 3 : 4; if (n && depth < MAXD && bytes - cost > (best ? best.save : 0)) best = { g, n, j, save: bytes - cost, depth };
        }
      }
      let item;
      if (best) {
        const at = I[best.g].off;
        item = { b: best.n <= 47 ? [0xD0 + best.n, at & 255, at >> 8] : [0xC5, at & 255, at >> 8, best.n], exp: keys.slice(i, best.j), depth: best.depth + 1, from: i };
        i = best.j;
      } else { item = { b: toks[i].b, exp: [keys[i]], depth: 0, from: i }; i++; }
      item.off = pos; item.len = item.b.length; item.stream = stream; pos += item.len;
      const fk = item.exp[0]; if (!idx.has(fk)) idx.set(fk, []); idx.get(fk).push(I.length); I.push(item);
      res.push(item);
    }
    stream++;
    return res;
  };
}

/* ---------------- the token reader (as the driver reads): a check that the streams say what the browser played ---------------- */
function decode(mem, start, loop, ticks) {
  const st = []; let p = start, hold = 0; const out = [];
  let w = -1, g = 0, pit = 0, off = true, vd = 0, vs = 0, ph = 0, half = null;
  const rd = () => mem(p++);
  const pop = () => { while (st.length) { const t = st[st.length - 1]; if (--t.n) break; p = t.ret; st.pop(); } };
  for (let t = 0; t < ticks; t++) {
    half = null; let kon = false;
    if (hold) hold--;
    else for (;;) {
      const b = rd();
      if (b < 0x80) { g = b; off = false; pop(); break; }
      if (b < 0xC0) { hold = b & 63; pop(); break; }
      if (b >= 0xD1) { const lo = rd(), hi = rd(); st.push({ ret: p, n: b - 0xD0 }); p = lo | hi << 8; continue; }
      const sx = (v) => v << 24 >> 24;
      if (b === 0xC0) { off = true; pop(); break; }
      if (b === 0xC1) { pit += sx(rd()); off = false; pop(); break; }
      if (b === 0xC2) { pit = rd() | rd() << 8; off = false; pop(); break; }
      if (b === 0xC3) { const nw = rd(); if (off) kon = true; w = nw; g = rd(); off = false; pop(); break; }
      if (b === 0xC4) { half = rd() | rd() << 8; continue; }
      if (b === 0xC5) { const lo = rd(), hi = rd(), n = rd(); st.push({ ret: p, n }); p = lo | hi << 8; continue; }
      if (b === 0xC6) { if (loop < 0) return out; p = loop; st.length = 0; continue; }
      if (b === 0xC7) { vd = rd(); vs = rd(); if (!vd) ph = 0; continue; }
      if (b === 0xC8) { ph = rd(); continue; }
      if (b === 0xC9) { g = rd(); pit += sx(rd()); off = false; pop(); break; }
      if (b === 0xCA) { g = rd(); pit = rd() | rd() << 8; off = false; pop(); break; }
      if (b === 0xCB) { const nw = rd(); if (off) kon = true; w = nw; g = rd(); pit = rd() | rd() << 8; off = false; pop(); break; }
      if (b === 0xCC) { w = rd(); kon = true; g = 127; off = false; pop(); out.push({ drum: w }); break; }
      throw new Error('bad token ' + b.toString(16) + ' at ' + (p - 1).toString(16));
    }
    if (!off && vd) ph = (ph + vs * 4) & 255;
    if (out.length === t) out.push(off ? null : { w, g, p: pit, half, vd, ph: vd ? ph : 0 });
  }
  return out;
}

/* ---------------- build: the driver, its tables, the streams, the directory and the samples ---------------- */
function build() {
  const songs = SONGS.map(songStates), sfxs = SFXN.map(sfxStates);
  // waves first (the noise wave number comes after them), then the drums
  const nWave = WAVES.length, drumId = []; NW = nWave;
  const SRC = WAVES.map(w => ({ bytes: w.bytes, loop: true, vol: volOf(w.kind === 'p' || w.kind === 'v' ? 'p' : w.kind), pitch: 0 }));
  SRC.push({ noise: true, vol: volOf('n'), pitch: 0 });                     // NW: plays wave 0 under the DSP's noise
  DRUMS.forEach((d, i) => { if (!d) return; drumId[i] = SRC.length; SRC.push({ bytes: d.bytes, loop: false, vol: 100, pitch: d.pitch }); });
  for (const S of songs) for (const v of S.voices) for (const s of v) if (s && s.drum != null) s.w = drumId[s.drum];
  for (const v of songs.flatMap(S => S.voices).concat(sfxs.flat())) for (const s of v) if (s && s.vd > 17) throw new Error('vibrato deeper than 17');
  if (SRC.some(s => s.vol > 127)) throw new Error('a wave\'s VOL over 127: ' + SRC.map(s => s.vol));

  const drvSrc = fs.readFileSync(path.join(__dirname, '../src/spc/driver.spc'), 'utf8');
  const nS = SRC.length;
  const tabs = (o) => ({ SONGTAB: o, SFXTAB: o + SONGS.length * 2, VOLTAB: o + (SONGS.length + SFXN.length) * 2, DRPL: o + (SONGS.length + SFXN.length) * 2 + nS, DRPH: o + (SONGS.length + SFXN.length) * 2 + nS * 2 });
  const syms0 = { NW, NSONG: SONGS.length, NSFX: SFXN.length, DIRPG: 0, ...tabs(0) };
  const size0 = A.assemble(drvSrc, { org: 0x200, syms: syms0 }).bytes.length;
  const tOrg = 0x200 + size0, hOrg = tOrg + (SONGS.length + SFXN.length) * 2 + nS * 3;
  const songHdr = hOrg, sfxHdr = songHdr + SONGS.length * 32, dOrg = sfxHdr + SFXN.length * 7;

  const data = [], lz = makeLZ();
  const emit = (tk, plain) => {
    const base = dOrg + data.length;
    const r = plain ? tk.out.map((t, i) => Object.assign({ from: i }, t)) : lz(tk.out, base, tk.loopTok);
    let loopOff = -1, off = base;
    for (const t of r) { if (t.from === tk.loopTok) loopOff = off; data.push(...t.b); off += t.b.length; }
    if (tk.loopTok >= 0 && loopOff < 0) throw new Error('loop token lost');
    return { start: base, loop: loopOff };
  };
  const songOut = songs.map(S => S.voices.map(seq => emit(tokens(seq, S.loop >= 0 ? S.loop : -1))));
  const sfxOut = sfxs.map(st => st.map(seq => seq.length ? emit(tokens(seq, -1), true) : null));
  let end = dOrg + data.length;
  const dir = (end + 255) & ~255; end = dir + nS * 4;
  const srcAt = [];
  for (const s of SRC) { if (s.noise) { srcAt.push(null); continue; } srcAt.push(end); end += s.bytes.length; }
  srcAt[NW] = srcAt[0];
  if (end > 0xFFC0) throw new Error('SPC RAM over: $' + end.toString(16));

  const syms = { NW, NSONG: SONGS.length, NSFX: SFXN.length, DIRPG: dir >> 8, ...tabs(tOrg) };
  const drv = A.assemble(drvSrc, { org: 0x200, syms });
  if (drv.bytes.length !== size0) throw new Error('driver size changed');
  const img = Buffer.alloc(end - 0x200);
  const put = (a, bytes) => { for (let i = 0; i < bytes.length; i++) img[a - 0x200 + i] = bytes[i]; };
  const w16 = (a, v) => put(a, [v & 255, (v >> 8) & 255]);
  put(0x200, drv.bytes);
  SONGS.forEach((n, i) => { const h = songHdr + i * 32; w16(tOrg + i * 2, h); songOut[i].forEach((c, k) => { w16(h + k * 4, c.start); w16(h + k * 4 + 2, c.loop < 0 ? 0xFFFF : c.loop); }); });
  SFXN.forEach((n, i) => { const h = sfxHdr + i * 7; w16(syms.SFXTAB + i * 2, h); sfxOut[i].forEach((c, k) => w16(h + k * 2, c ? c.start : 0xFFFF)); put(h + 6, [M.sfx[n].pri || 0]); });
  SRC.forEach((s, i) => { put(syms.VOLTAB + i, [s.vol]); put(syms.DRPL + i, [s.pitch & 255]); put(syms.DRPH + i, [s.pitch >> 8]); });
  put(dOrg, data);
  SRC.forEach((s, i) => { w16(dir + i * 4, srcAt[i]); w16(dir + i * 4 + 2, srcAt[i]); if (!s.noise) put(srcAt[i], s.bytes); });

  // the check: every stream read back as the driver reads it says what the browser played
  const mem = (a) => img[a - 0x200];
  const same = (s, d) => (s === null) === (d === null) && (!s || (s.drum != null ? d.drum === s.w : wnum(s.w) === d.w && s.g === d.g && s.p === d.p && (s.half == null ? d.half === null : s.half === d.half) && (s.vd || 0) === d.vd && (!s.vd || s.ph === d.ph)));
  songs.forEach((S, i) => S.voices.forEach((seq, k) => {
    const c = songOut[i][k], n = S.loop >= 0 ? S.len + (S.len - S.loop) : S.len, d = decode(mem, c.start, c.loop, n);
    if (k === 4) for (let t = 0; t < n; t++) if (d[t] && d[t].drum == null) d[t] = null;   // (a drum rings on by itself)
    for (let t = 0; t < n; t++) { const s = t < S.len ? seq[t] : seq[S.loop + t - S.len]; if (!same(s, d[t] === undefined ? null : d[t])) throw new Error(`${SONGS[i]} voice ${k} tick ${t}: ${JSON.stringify(s)} read ${JSON.stringify(d[t])}`); }
  }));
  sfxs.forEach((st, i) => st.forEach((seq, k) => { if (!seq.length) return; const d = decode(mem, sfxOut[i][k].start, -1, seq.length);
    for (let t = 0; t < seq.length; t++) if (!same(seq[t], d[t] === undefined ? null : d[t])) throw new Error(`${SFXN[i]} line ${k} tick ${t}`); }));

  const stat = { driver: size0, data: data.length, waves: nWave, wbytes: WAVES.reduce((a, w) => a + w.bytes.length, 0),
    drums: DRUMS.filter(Boolean).map(d => d.bytes.length), end: '$' + end.toString(16), vol: SRC.map(s => s.vol).join(','), noisePP: Math.round(NOISE_PP) };
  return { img, syms: Object.assign({}, drv.syms, syms), stat };
}

function writeOut() {
  const B = build(), OUT = path.join(__dirname, '../build');
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'spc.bin'), B.img);
  const L = ['; generated by tools/sound.js: song and effect numbers for SndPlay / SndSfx (src/snd.s)'];
  SONGS.forEach((n, i) => L.push(`MUS_${n.toUpperCase()} = ${i}`));
  SFXN.forEach((n, i) => L.push(`SFX_${n.toUpperCase()} = ${i}`));
  fs.writeFileSync(path.join(OUT, 'snd.inc'), L.join('\n') + '\n');
  return B;
}
if (require.main === module) { const B = writeOut(); console.log(JSON.stringify(B.stat)); }
module.exports = { build, writeOut, SONGS, SFXN };
