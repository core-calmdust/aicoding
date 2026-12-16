// GHOST TRAIN (PC Engine): the browser version's music and sound effects (bitbox/games/ghost/music.js, played by
// bitbox/js/chip-worklet.js) turned into register streams for the PSG's 6 channels: build/music.bin + build/music.h.
//   node tools/music.js [--wav song out.wav]    (--stat: sizes and how often a voice had no channel)
// The browser's own sequencer runs here, tick by tick (60 Hz), so every envelope, arpeggio, vibrato, slide and release is
// the browser's. Its 8 voices (2A03 pulse ×2, triangle, noise, DPCM, VRC6 pulse ×2, saw) go onto the 6 PSG channels each
// tick: a voice has a home channel; one with none free takes another free one; when more than 6 sound, the least
// important (the echo, then the saw stabs, the pad) waits. The DPCM drums become a sine swept like the sample's formula
// (chip.js SAMPLES); the noise maps to the PSG's noise (channels 5-6) by its rate. Levels go by each voice's swing in the
// browser's mixer, 1.5 dB a PSG step.
// The streams (one per channel per song; the effects' A/B/N lines play on channels 5/4/6 over the music) are bytes:
//   00-1F vol                 20-3F vol, period delta (s8)        40-5F vol, period (u16)
//   60-7F vol, wave, period   80-BF hold (n & 63) + 1 more ticks
//   C0 off                    C1 delta                C2 period              C3 wave, vol             C4 half (u16): the
//   second half of this tick's period (the 120 Hz arpeggio)                    C5 bank, lo, hi, n: play n tokens from there
//   C6 end (the song's header says where it loops)
// A token is one tick unless it is a hold. Wave bytes 80+f: noise at frequency f. Periods count 3.58 MHz / 32.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
global.window = global;
require(path.join(ROOT, 'bitbox/js/chip.js'));
require(path.join(ROOT, 'bitbox/games/ghost/music.js'));
const M = window.GhostMusic, Chip = window.Chip;
Chip.defineBank(M.insts); Chip.addSongs(M.songs); Chip.addSfx(M.sfx);
global.AudioWorkletProcessor = class { constructor() { this.port = { postMessage() {}, onmessage: null }; } };
global.registerProcessor = (n, c) => { global.ChipW = c; }; global.sampleRate = 48000;
require(path.join(ROOT, 'bitbox/js/chip-worklet.js'));

const SONGS = ['st1', 'st2', 'st3', 'st4', 'st5', 'boss', 'ending', 'story', 'start', 'clear', 'title', 'miss', 'over', 'entry'];   // snd.h MUS_*
const SFXN = ['jump', 'land', 'clack', 'clack2', 'fork', 'click', 'dud', 'hum', 'low', 'freeze', 'catch0', 'catch1', 'catch2', 'catch3', 'catch4',
  'battery', 'item', 'cp', 'tier', 'oneup', 'boing', 'fizz', 'toss', 'cape', 'hat', 'bosshit', 'bossdie', 'roar', 'spit', 'chomp', 'thud', 'creak',
  'glass', 'scream', 'fall', 'tally', 'move', 'select', 'coin', 'pause', 'tick'];
for (let i = 0; i < 12; i++) SFXN.push('tk' + i);                  // snd.h SFX_* (SFX_TK0 + n)
const VN = ['P1', 'P2', 'T', 'N', 'D', 'V1', 'V2', 'S'];

/* ---------------- levels ---------------- */
const CPU = 1789773, PSGCLK = 3579545;
const TN0 = 64 / 22638, TG = 159.79 / Math.pow(1 + 100 * TN0, 2);   // the triangle/noise/DPCM mixer's slope at the DPCM's rest level
const REF = 0.42;                                                   // the swing that is PSG volume 31 with a full-swing wave
const swing = {
  p: o => o > 0 ? 95.88 / (8128 / o + 100) : 0,
  t: o => o > 0 ? 15 * TG / 8227 : 0,
  n: o => o * TG / 12241,
  nS: o => o > 0 ? 159.79 / (12241 / o + 100) : 0,                  // the effects' noise (their own mixer, no DPCM under it)
  v: o => o * 0.00752,
  s: o => ((6 * Math.round(o * 42 / 15)) >> 3) * 0.00376,
  d: a => 2 * a * TG / 22638,
};
function psgVol(sw, wavePP) {
  if (sw <= 0) return -1;
  const v = Math.round(31 + 20 * Math.log10(sw / REF * 31 / wavePP) / 1.5);
  return v < 1 ? -1 : Math.min(31, v);
}
const perOf = f => Math.max(1, Math.min(4095, Math.round(PSGCLK / (32 * f))));

/* ---------------- waves ---------------- */
const WAVES = [], WKEY = new Map();
function wave(key, fn) {
  if (WKEY.has(key)) return WKEY.get(key);
  const w = []; for (let i = 0; i < 32; i++) w.push(Math.max(0, Math.min(31, Math.round(fn(i)))));
  const s = w.join(','); let id = WAVES.findIndex(x => x.join(',') === s);
  if (id < 0) { id = WAVES.length; WAVES.push(w); }
  WKEY.set(key, id); return id;
}
const pulseW = hi => i => i < hi ? 31 : 0;
const W = {
  p: d => wave('p' + d, pulseW([4, 8, 16, 8][d & 3])),                // (75 % is 25 % upside down: the same sound)
  v: d => { const n = 2 * ((d & 7) + 1); return wave('v' + (d & 7), pulseW(n > 16 ? 32 - n : n)); },
  t: () => wave('t', i => 2 * (i < 16 ? 15 - i : i - 16)),
  s: () => wave('s', i => Math.floor(i * 7 / 32) * 31 / 6),
  sin: () => wave('sin', i => 15.5 + 15.5 * Math.sin(2 * Math.PI * i / 32)),
  short: () => { let l = 1; const b = []; for (let i = 0; i < 93; i++) { const fb = (l & 1) ^ ((l >> 6) & 1); l = (l >> 1) | (fb << 14); b.push(l & 1); }
    return wave('short', i => b[Math.floor(i * 93 / 32)] ? 0 : 31); },
};
const WPP = id => Math.max(...WAVES[id]) - Math.min(...WAVES[id]);

/* ---------------- the DPCM drums as swept sines (chip.js SAMPLES) ---------------- */
// [f(t), amplitude(t) in DAC steps, length s]
const DRUM = [
  [t => 50 + 140 * Math.exp(-t * 38), t => 62 * Math.exp(-t * 16), 0.2],
  [t => 190, t => 30 * Math.exp(-t * 30), 0.18],
  [t => 90 + 60 * Math.exp(-t * 20), t => 58 * Math.exp(-t * 11), 0.28],
  [t => 150 + 90 * Math.exp(-t * 20), t => 56 * Math.exp(-t * 12), 0.22],
  [t => 62 + 40 * Math.exp(-t * 14), t => 62 * Math.exp(-t * 7), 0.42],
  null,                                                               // the clap: the noise line plays it
  [t => 165 + 65 * Math.exp(-t * 40), t => 44 * Math.exp(-t * 13), 0.3],
  [t => 42 + 128 * Math.exp(-t * 26), t => 63 * Math.exp(-t * 9), 0.34],
];
// (the instantaneous frequency of a sweep is the derivative of its phase: 50 + 140 e^-38t for the kick)

/* ---------------- one voice's request for a channel ---------------- */
function request(v, tick, sfx) {
  if (v.kind === 'd') {
    if (v._s == null) return null;
    const dr = DRUM[v._s], t = (tick - v._t0) / 60; if (!dr || t >= dr[2]) return null;
    const wv = W.sin(), vol = psgVol(swing.d(dr[1](t)), WPP(wv)); if (vol < 0) return null;
    return { w: wv, per: perOf(dr[0](t)), vol, sw: swing.d(dr[1](t)) };
  }
  if (!v.on && v.outVol <= 0) return null;
  if (v.outVol <= 0) return null;
  if (v.kind === 'n') {
    const rate = CPU / (v.nper || 4);
    if (v.shortMode) { const wv = W.short(); const sw = (sfx ? swing.nS : swing.n)(v.outVol); const vol = psgVol(sw, WPP(wv)); return vol < 0 ? null : { w: wv, per: perOf(rate / 93), vol, sw }; }
    const nf = Math.max(0, Math.min(31, 31 - Math.round(PSGCLK / 64 / rate)));
    const sw = (sfx ? swing.nS : swing.n)(v.outVol), vol = psgVol(sw, 31);
    return vol < 0 ? null : { w: 0x80 | nf, per: 0, vol, sw, noise: true };
  }
  const wv = v.kind === 'p' ? W.p(v.duty) : v.kind === 'v' ? W.v(v.duty) : v.kind === 't' ? W.t() : W.s();
  const sw = swing[v.kind](v.outVol), vol = psgVol(sw, WPP(wv)); if (vol < 0) return null;
  const r = { w: wv, per: perOf(v.freq), vol, sw };
  if (v.arpF && v.arpF.length > 1) r.half = perOf(v.arpF[1]);
  return r;
}

function worklet() {
  const w = new ChipW(); w.insts = Chip.bank.list; w.samples = Chip.SAMPLES;
  const trig = w.trigger.bind(w);
  w.trigger = (v, n) => { trig(v, n); if (v.kind === 'd') { v._s = n[1]; v._t0 = w._tick; } };
  return w;
}

/* ---------------- a song, tick by tick, onto the channels ---------------- */
// The voices' periods are taken without vibrato (Math.sin is 0 while the browser's frame() runs): the driver adds it
// (vib(): its phase is the browser's vibP in 1/256 turns), so a phrase played again is the same bytes again.
const SINT = []; for (let k = 0; k < 64; k++) SINT.push(Math.round(-Math.sin(2 * Math.PI * k / 64) * 4096 * Math.LN2 / 192));
const vibPer = (per, d, ph) => { const m = SINT[ph >> 2] * d, r = ((per >> 4) * Math.abs(m)) >> 8; return per + (m < 0 ? -r : r); };   // (as sndrv.s vib)
function worklet2() {
  const w = worklet(), fr = w.frame.bind(w);
  w.frame = v => { const s = Math.sin; Math.sin = () => 0; fr(v); Math.sin = s; };
  return w;
}
function voiceState(v, t, sfx) {
  const r = request(v, t, sfx); if (!r) return null;
  if (v.kind !== 'd' && v.vibD > 0) { r.vd = v.vibD; r.vs = v.vibS; r.ph = Math.round(v.vibP * 256) & 255; }
  return r;
}
function songStates(name) {
  const s = Chip.songs[name], def = M.songs[name], w = worklet2();
  w.msg({ type: 'play', song: s, name });
  const echoTo = new Set((def.echo || []).map(e => e[0]));
  const home = { P1: 0, P2: 1, T: 2, V2: 3, V1: 4, S: 4, N: 5, D: 5 };
  if (echoTo.has('P1')) { home.P1 = 4; home.V1 = 0; }
  const pri = { P1: 100, V1: 100, T: 90, P2: 80, N: 70, D: 70, V2: 60, S: 50 };
  for (const k of echoTo) pri[k] = 40;
  const owner = [-1, -1, -1, -1, -1, -1], voices = VN.map(() => []), alloc = [], miss = {};
  for (let t = 0; t < s.len; t++) {
    w._tick = t; w.stepMusic();
    const reqs = [];
    w.mus.forEach((v, i) => { const r = voiceState(v, t, false); voices[i].push(r); if (r) { r.v = i; r.p = pri[VN[i]] + (i === 3 || i === 4 ? r.sw * 20 : 0); reqs.push(r); } });
    reqs.sort((a, b) => b.p - a.p);
    const chosen = []; let nn = 0;
    for (const r of reqs) { if (chosen.length === 6 || (r.noise && nn === 2)) { miss[VN[r.v]] = (miss[VN[r.v]] || 0) + 1; continue; } if (r.noise) nn++; chosen.push(r); }
    const prev = owner.slice(), now = [-1, -1, -1, -1, -1, -1];
    for (const r of chosen.filter(r => r.noise)) { const p = prev.indexOf(r.v); now[[p, home[VN[r.v]], 4, 5].find(c => (c === 4 || c === 5) && now[c] < 0)] = r.v; }
    for (const r of chosen.filter(r => !r.noise)) { const p = prev.indexOf(r.v); now[[home[VN[r.v]], p, 2, 1, 0, 3, 5, 4].find(c => c >= 0 && now[c] < 0)] = r.v; }
    // a channel nobody new wants stays with its voice while it is silent (fewer owner changes to store)
    for (let c = 0; c < 6; c++) if (now[c] < 0 && prev[c] >= 0 && !now.includes(prev[c])) now[c] = prev[c];
    for (let c = 0; c < 6; c++) owner[c] = now[c];
    alloc.push(now);
  }
  return { voices, alloc, len: s.len, loop: s.loop, miss };
}
function sfxStates(name) {
  const d = Chip.sfxs[name], w = worklet2();
  w.msg({ type: 'sfx', sfx: d, pri: d.pri });
  const out = [[], [], []], done = [0, 0, 0];
  for (let i = 0; i < 3; i++) if (!d.ch[i] || !d.ch[i].length) done[i] = 1;
  for (let t = 0; t < 900 && done.some(x => !x); t++) {
    w._tick = t; w.stepSfx();
    for (let i = 0; i < 3; i++) {
      if (done[i]) continue;
      const v = w.sfx[i];
      if (!w.sfxQ[i] && !v.on && v.outVol === 0) { done[i] = 1; continue; }
      out[i].push(voiceState(v, t, true));
    }
  }
  return out;
}

/* ---------------- tokens ---------------- */
function tokens(seq, loop) {
  // seq: per tick a voice's state (null = silent). Returns tokens [{b: bytes, ticks}] and the index of the loop's first token.
  // The driver's vibrato is modelled here (vd, vs, ph) and put right with C7 / C8 where the browser's differs.
  const out = []; let cur = undefined, off = true, loopTok = -1, hold = 0, vd = 0, vs = 0, ph = 0;
  const flush = () => { while (hold > 0) { const n = Math.min(64, hold); out.push({ b: [0x80 | (n - 1)], ticks: n }); hold -= n; } };
  for (let t = 0; t < seq.length; t++) {
    const s = seq[t], key = t === loop;
    const b = [];
    if (key) { flush(); loopTok = out.length; cur = undefined; off = true; }   // (the loop's first tick tells all: the song's end came before it)
    if (key) { vd = vs = 0; ph = 0; b.push(0xC7, 0, 0); }   // (the loop starts the driver's vibrato afresh: C7 0 sets the phase to 0)
    if (s) {
      const wd = s.vd || 0, ws = wd ? s.vs : 0;
      if (wd !== vd || ws !== vs) { b.push(0xC7, wd, ws); vd = wd; vs = ws; if (!wd) ph = 0; }
      if (vd) { let nx = (ph + vs * 4) & 255; if (nx !== s.ph) { b.push(0xC8, (s.ph - vs * 4) & 255); nx = s.ph; } ph = nx; }
    }
    const same = !key && cur !== undefined && (s === null ? off : !off && s.w === cur.w && s.per === cur.per && s.vol === cur.vol && !s.half && !cur.half);
    if (same && !b.length) { hold++; continue; }
    flush();
    if (s && s.half) b.push(0xC4, s.half & 255, s.half >> 8);
    // (after C0 the voice keeps its wave, period and volume: the next note is told as a change from them)
    if (s === null) { if (!off || key) b.push(0xC0); }
    else if (key || !cur || s.w !== cur.w) { if (!key && cur && s.per === cur.per) b.push(0xC3, s.w, s.vol); else b.push(0x60 | s.vol, s.w, s.per & 255, s.per >> 8); }
    else {
      const dv = s.vol !== cur.vol || off, dp = s.per - cur.per;
      if (dp === 0) b.push(s.vol);
      else if (dp >= -128 && dp < 128) b.push(dv ? 0x20 | s.vol : 0xC1, dp & 255);
      else b.push(dv ? 0x40 | s.vol : 0xC2, s.per & 255, s.per >> 8);
    }
    if (!b.length) { hold++; continue; }
    out.push({ b, ticks: 1 }); if (s) cur = s; off = !s;
  }
  flush();
  out.push({ b: [0xC6], ticks: 0 });
  return { out, loopTok };
}
// the channels' owners: 00-7F channel (b >> 4) plays voice (b & 15) from this tick (15: none); a tick's changes end
// with a hold 80-BF ((b & 63) + 1 ticks); C6 end
function allocTokens(alloc, loop) {
  const out = []; let prev = null, loopTok = -1, hold = 0;
  const flush = () => { while (hold > 0) { const n = Math.min(64, hold); out.push({ b: [0x80 | (n - 1)], ticks: n }); hold -= n; } };
  for (let t = 0; t < alloc.length; t++) {
    const a = alloc[t], key = t === loop, b = [];
    if (key) { flush(); loopTok = out.length; }
    for (let c = 0; c < 6; c++) if (key || !prev || a[c] !== prev[c]) b.push((c << 4) | (a[c] < 0 ? 15 : a[c]));
    prev = a;
    if (!b.length) { hold++; continue; }
    flush(); b.push(0x80); out.push({ b, ticks: 1 });
  }
  flush(); out.push({ b: [0xC6], ticks: 0 });
  return { out, loopTok };
}
// back-references: a run of tokens that stands earlier in the data (plainly or itself through references, at most
// MAXD deep: the driver's stack) is played from there: C5 bank, lo, hi, n plays the n items (tokens or references) at
// that offset. Items of every stream so far count (an effect may borrow from a song).
const MAXD = 5;
const LZ = { items: [], idx: new Map() };
function lz(toks, base, protect) {
  const I = LZ.items, res = [];
  let pos = base, i = 0;
  const key = t => t.b.join(',');
  const keys = toks.map(key);
  while (i < toks.length) {
    let best = null;
    if (toks[i].b[0] !== 0xC6) {
      const cand = LZ.idx.get(keys[i]) || [];
      for (let ci = cand.length - 1, tries = 0; ci >= 0 && tries < 3000; ci--, tries++) {
        const g = cand[ci]; let j = i, k = g, bytes = 0, depth = 0, n = 0;
        while (k < I.length && n < 255 && I[k].stream === I[g].stream) {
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
      item = { b: best.n <= 47 ? [0xD0 + best.n, at & 255, at >> 8] : [0xC5, at & 255, at >> 8, best.n], exp: keys.slice(i, best.j), depth: best.depth + 1, from: i, ref: true };
      i = best.j;
    } else { item = { b: toks[i].b, exp: [keys[i]], depth: 0, from: i }; i++; }
    item.off = pos; item.len = item.b.length; item.stream = LZ.stream; pos += item.len;
    const fk = item.exp[0]; if (!LZ.idx.has(fk)) LZ.idx.set(fk, []); LZ.idx.get(fk).push(I.length); I.push(item);
    res.push(item);
  }
  LZ.stream = (LZ.stream || 0) + 1;
  return res;
}

/* ---------------- build ---------------- */
function build() {
  const data = []; const hdr = []; let stats = [];
  const emit = (toks, plain) => {
    const base = data.length;
    const r = plain ? toks.out.map((t, i) => Object.assign({ from: i }, t)) : lz(toks.out, base, toks.loopTok);
    let loopOff = -1, off = base;
    for (const t of r) { if (t.from === toks.loopTok) loopOff = off; data.push(...t.b); off += t.b.length; }
    if (toks.loopTok >= 0 && loopOff < 0) throw new Error('loop token lost');
    return { start: base, loop: loopOff };
  };
  const songsOut = [];
  for (const name of SONGS) {
    const S = songStates(name), L = S.loop >= 0 ? S.loop : -1;
    const chans = S.voices.map(seq => emit(tokens(seq, L)));
    chans.push(emit(allocTokens(S.alloc, L)));
    songsOut.push({ name, chans, loop: S.loop >= 0 });
    stats.push(`${name.padEnd(7)} ticks ${S.len} miss ${JSON.stringify(S.miss)} bytes ${data.length}`);
  }
  const sfxOut = [];
  for (const name of SFXN) {
    const d = M.sfx[name], st = sfxStates(name), ch = [];
    for (let i = 0; i < 3; i++) {
      if (!st[i].length) { ch.push(null); continue; }
      const tk = tokens(st[i], -1); ch.push(emit(tk, true));
    }
    sfxOut.push({ name, ch, pri: d.pri || 1 });
  }
  return { data, songsOut, sfxOut, stats };
}

if (require.main === module) {
  const B = build();
  if (B.data.length > 0xFF00) throw new Error('music data over 64 KB');
  for (const n of SONGS) for (const v of songStates(n).voices) for (const x of v) if (x && x.vd > 6) throw new Error('vibrato deeper than 6: the driver\'s table (qsl) is too short');
  const bin = Buffer.from(B.data);
  const w16 = v => [v & 255, (v >> 8) & 255];
  const L = ['; generated by tools/music.js: the tables of the sound driver (sndrv.s), in its bank', '.section .rom_bank10.rodata,"a",@progbits',
    '.global mus_tab, sfx_tab, snd_tab', 'snd_tab:'];
  L.push('mus_tab:'); B.songsOut.forEach((x, i) => L.push(`  .short mus_h${i}`));
  B.songsOut.forEach((x, i) => L.push(`mus_h${i}:   ; ${x.name}`, '  .byte ' + x.chans.map(c => [...w16(c.start), ...w16(c.loop < 0 ? 0xFFFF : c.loop)]).flat().join(',')));
  L.push('sfx_tab:'); B.sfxOut.forEach((x, i) => L.push(`  .short sfx_h${i}`));
  B.sfxOut.forEach((x, i) => L.push(`sfx_h${i}:   ; ${x.name}`, '  .byte ' + x.ch.map(c => w16(c ? c.start : 0xFFFF)).flat().concat([x.pri]).join(',')));
  const QS = []; for (let x = 0; x < 256 + 15 * 6; x++) QS.push(Math.floor(x * x / 4));   // (period >> 4 up to 255, |m| up to 15 × depth 6)
  L.push('.global qsl, qsh', 'qsl:', '  .byte ' + QS.map(v => v & 255).join(','), 'qsh:', '  .byte ' + QS.map(v => v >> 8).join(','));
  L.push('.global sint', 'sint:', '  .byte ' + SINT.map(v => v & 255).join(','));
  L.push('.global wave_ld', 'wave_ld:'); WAVES.forEach((w, i) => L.push(`  .short wl${i}`));
  WAVES.forEach((w, i) => L.push(`wl${i}:`, `  .byte 0xD3`, `  .short wave${i}, 0x0806, 16`, `  .byte 0xD3`, `  .short wave${i}+16, 0x0806, 16`, '  rts'));
  WAVES.forEach((w, i) => L.push(`wave${i}:`, '  .byte ' + w.join(',')));
  L.push('.global snd_tab_end', 'snd_tab_end:');
  const h = ['/* generated by tools/music.js */', '#pragma once', `#define MUS_N ${SONGS.length}`, `#define SFX_N ${SFXN.length}`];
  const OUT = path.join(__dirname, '../build');
  fs.writeFileSync(path.join(OUT, 'music.bin'), bin);
  fs.writeFileSync(path.join(OUT, 'sndtab.s'), L.join('\n') + '\n');
  fs.writeFileSync(path.join(OUT, 'music.h'), h.join('\n') + '\n');
  if (process.argv.includes('--stat')) { console.log(B.stats.join('\n')); console.log('bytes', bin.length, 'waves', WAVES.length); }
}
module.exports = { build, songStates, sfxStates, tokens, allocTokens, vibPer, SINT, SONGS, SFXN, WAVES, VN };
