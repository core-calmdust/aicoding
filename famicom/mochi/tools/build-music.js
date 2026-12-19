// PETTANTAN! (Famicom) — the music and sound effects, compiled from the browser version's own sources
// (bitbox/games/mochi/music.js through bitbox/js/chip.js's MML compiler), so the ROM plays the very same notes and
// instruments. Writes src/gen/music.inc (the sound driver's shared tables and the songs, bank by bank) and
// src/gen/dpcm.inc (the drum samples as 1-bit delta streams).
// Stream commands (src/driver.s plays them):
//   $00-$7F note · $80+v volume · $90+i delay = dtab[i] · $A0+i gate = dtab[i] · $B0 i instrument · $B1 d s vibrato
//   $B2 n delay · $B3 w delay (16-bit) · $B4 n gate · $B5 gate follows the delay · $B6 w wait (no note)
//   $B7 a jump · $B8 end · $B9 a call · $BA return
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
global.window = global;
require(path.join(ROOT, 'bitbox/js/chip.js'));
require(path.join(ROOT, 'bitbox/games/mochi/music.js'));
const M = window.MochiMusic, C = window.Chip;
// the BITBOX boot jingle (bitbox/js/bootsnd.js: the sound logo under the BITBOX mark as the ROM starts, src/boot.s), song 'logo'
{ const B = require(path.join(ROOT, 'bitbox/js/bootsnd.js')); for (const i of B.insts) if (!M.insts.some(j => j.name === i.name)) M.insts.push(i); M.songs.logo = B.song; }
C.defineBank(M.insts); C.addSongs(M.songs); C.addSfx(M.sfx);
require(path.join(ROOT, 'megadrive/mochi/tools/opslice.js'))(C, M);   // the opening's song as its four panels' phrases, op1..op4
const GEN = path.join(__dirname, '../src/gen');

// ---- songs in the order of sound.s's MUS_* numbers, effects in the order of SFX_* ----
const SONGS = ['title', 'start', 'st1', 'shrine', 'st2', 'st3', 'palace', 'miss', 'clear', 'over', 'bonus', 'entry', 'allclear', 'logo', 'op1', 'op2', 'op3', 'op4'];
const SFX = ['jump', 'land', 'spring', 'climb', 'oneup', 'tick', 'bonk', 'fan', 'item', 'door', 'warn', 'moon', 'kick', 'stun', 'throw', 'die', 'move', 'select', 'coin']
  .concat(Array.from({ length: 12 }, (_, i) => 'dango' + i)).concat(['pause'])
  .concat(['stamp', 'bead', 'scroll'])
  .concat(['flick', 'paid', 'burn', 'flutter', 'laugh', 'slam']);   // CONTINUE? / GAME OVER as the arcade tells them (src/between.s)   // the scenes between stages: the seals (card, PAID!, the paw), the soroban, the card unrolling

// ---- instruments: deduplicated sequences [n, values × n, next index before key-off × n, after key-off × n] ----
// The next index is worked out here with the worklet's own rule (seq() in chip-worklet.js), so the driver only looks it up.
function nextIdx(len, loop, rel, i, released) {
  let nx = i + 1;
  if (!released && rel != null && rel >= 0 && rel < len) { if (nx >= rel) nx = loop != null && loop >= 0 && loop < rel ? loop : rel - 1; }
  else if (nx >= len) nx = loop != null && loop >= 0 && (rel == null || rel < 0 || loop >= rel) ? loop : len - 1;
  return Math.max(0, nx);
}
const seqs = new Map(); const seqList = [];
// The boot jingle's own instruments (song 'logo' alone plays them) keep the sequences no other instrument shares in the
// logo's bank only (labels mseqL<n>; the other banks define them as 0, "no sequence"): every bank carries the shared part,
// and it has no room to spare. LOCAL is set while those instruments are worked out.
const seqsL = new Map(), seqListL = []; let LOCAL = false;
const lab = id => typeof id === 'string' ? id : 'mseq' + id;
function seqAdd(k, row) {
  if (seqs.has(k)) return seqs.get(k);
  if (!LOCAL) { seqs.set(k, seqList.length); seqList.push(row); return seqs.get(k); }
  if (!seqsL.has(k)) { seqsL.set(k, 'mseqL' + seqListL.length); seqListL.push(row); }
  return seqsL.get(k);
}
function seqId(vals, loop, rel) {
  if (!vals || !vals.length) return -1;
  const n = vals.length;
  const row = [n].concat(vals.map(v => v & 255));
  for (const r of [false, true]) for (let i = 0; i < n; i++) row.push(nextIdx(n, loop, rel, i, r));
  return seqAdd(row.join(','), row);
}
// pitch envelopes: [n, steps × n, next × n] where next = n means it has run out (and stops adding)
function pitId(vals, loop) {
  if (!vals || !vals.length) return -1;
  const n = vals.length, row = [n].concat(vals.map(v => v & 255));
  for (let i = 0; i < n; i++) row.push(i + 1 < n ? i + 1 : loop != null && loop >= 0 ? loop : n);
  return seqAdd('p' + row.join(','), row);
}
// instruments this ROM never plays (the effects it leaves out: the King's laugh, the fireworks...) keep their slot but carry no
// sequences, so their envelopes don't take room in every music bank's shared part
const USED = new Set();
for (const n of SONGS) for (const ev of C.songs[n].ch) for (const e of ev) USED.add(e[3]);
for (const n of SFX) for (const ev of C.sfxs[n].ch) if (ev) for (const e of ev) USED.add(e[3]);
const LOGO_ONLY = new Set(M.insts.map((i, k) => k).filter(k => C.songs.logo.ch.some(ev => ev.some(e => e[3] === k)) && !SONGS.some(n => n !== 'logo' && C.songs[n].ch.some(ev => ev.some(e => e[3] === k))) && !SFX.some(n => C.sfxs[n].ch.some(ev => ev && ev.some(e => e[3] === k)))));
const INST = M.insts.map((i, k) => (LOCAL = LOGO_ONLY.has(k), 0) || !USED.has(k) ? { name: i.name, vol: -1, arp: -1, pit: -1, duty: -1, d: 2, mode: 0, rel: 255 } : ({
  name: i.name,
  vol: seqId(i.vol, i.loop, i.rel), arp: seqId(i.arp, i.arpLoop, -1), pit: pitId(i.pit, i.pitLoop),
  duty: seqId(i.duty, i.dutyLoop, -1), d: i.d != null ? i.d : 2, mode: i.mode ? 1 : 0,
  rel: i.vol && i.rel != null && i.rel >= 0 && i.rel < i.vol.length ? i.rel : 255,
}));
LOCAL = false;
const LOCAL_BYTES = seqListL.reduce((n, r) => n + r.length, 0);
for (const i of M.insts) for (const v of (i.pit || [])) if (Math.abs(v) > 127) throw new Error('pit step too big ' + i.name);

// ---- a channel's events → stream bytes ----
// events: [tick, pitch, gate, inst, vol, vibD, vibS, port, duty, slur]
function encode(ev, len, loop, ch, dtab, label) {
  const out = []; let st = { inst: -1, vol: -1, vib: '', D: -1, G: -1, follow: false };
  const isD = ch === 4;
  for (const e of ev) if (e[7] || e[9] || e[8] >= 0) throw new Error('port/slur/duty override not supported');
  const delayCmd = (D) => { const k = dtab.indexOf(D); if (k >= 0) return [0x90 + k]; if (D < 256) return [0xB2, D]; return [0xB3, D & 255, D >> 8]; };
  const gateCmd = (G) => { if (G > 255) throw new Error('gate > 255'); const k = dtab.indexOf(G); return k >= 0 ? [0xA0 + k] : [0xB4, G]; };
  function evBytes(e, D, s, full) {      // the commands for one event given the running state s (mutated)
    const b = [];
    if (!isD) {
      if (full || e[3] !== s.inst) { b.push(0xB0, e[3]); s.inst = e[3]; }
      if (full || e[4] !== s.vol) { b.push(0x80 + e[4]); s.vol = e[4]; }
      const vib = e[5] + ',' + e[6]; if (full || vib !== s.vib) { b.push(0xB1, e[5], e[6]); s.vib = vib; }
    }
    if (full || D !== s.D) { b.push(...delayCmd(D)); s.D = D; }
    if (!isD) {
      const G = e[2];
      if (G > 255) throw new Error(label + ': gate > 255');
      if (G === D) { if (full || !s.follow) { b.push(0xB5); s.follow = true; s.G = -1; } }
      else if (full || s.follow || G !== s.G) { b.push(...gateCmd(G)); s.follow = false; s.G = G; }
    }
    b.push(e[1]);
    return b;
  }
  const wait = w => w > 0 ? [0xB6, w & 255, w >> 8] : [];
  const pos = [];                         // byte offset of each event's note
  if (!ev.length) {
    out.push(...wait(len));
  } else {
    out.push(...wait(ev[0][0]));
    ev.forEach((e, i) => {
      const D = (i + 1 < ev.length ? ev[i + 1][0] : len) - e[0];
      const b = evBytes(e, D, st, false);
      out.push(...b); pos.push(out.length - 1);
    });
  }
  const fix = [];                         // [offset of a 16-bit operand, target offset within this stream]
  if (loop < 0) out.push(0xB8);
  else {
    out.push(0xB7); fix.push([out.length, out.length + 2]); out.push(0, 0);
    // the loop block: the wait from the loop point to the next event, then that event's whole state, then on into the stream
    let p = 0; while (p < ev.length && ev[p][0] < loop) p++;
    if (p >= ev.length) { const at = out.length; out.push(...wait(len - loop)); out.push(0xB7); fix.push([out.length, at]); out.push(0, 0); }
    else {
      out.push(...wait(ev[p][0] - loop));
      const s2 = { inst: -1, vol: -1, vib: '', D: -1, G: -1, follow: false };
      const D = (p + 1 < ev.length ? ev[p + 1][0] : len) - ev[p][0];
      const b = evBytes(ev[p], D, s2, true); b.pop();   // the state only: the note itself is played from the stream
      // the state commands must leave the stream's own running state as it was after event p's commands: they do,
      // because evBytes(full) sets every field that the stream's later deltas compare against
      if (!isD) { /* follow/G as the stream had them after event p */ }
      out.push(...b); out.push(0xB7); fix.push([out.length, pos[p]]); out.push(0, 0);
      // check: the stream's state just after event p equals the full state
      const sA = replay(ev, len, dtab, p, isD), sB = s2;
      if (JSON.stringify(sA) !== JSON.stringify(sB)) throw new Error(label + ': loop state mismatch ' + JSON.stringify(sA) + ' ' + JSON.stringify(sB));
    }
  }
  return { bytes: out, fix };
  function replay(ev, len, dtab, p) { const s = { inst: -1, vol: -1, vib: '', D: -1, G: -1, follow: false }; for (let i = 0; i <= p; i++) evBytes(ev[i], (i + 1 < ev.length ? ev[i + 1][0] : len) - ev[i][0], s, false); return s; }
}
function dtabOf(chs, len) {
  const cnt = new Map(); const add = v => cnt.set(v, (cnt.get(v) || 0) + 1);
  chs.forEach(ev => ev.forEach((e, i) => { add((i + 1 < ev.length ? ev[i + 1][0] : len) - e[0]); add(e[2]); }));
  return [...cnt.entries()].filter(([v]) => v < 256).sort((a, b) => b[1] - a[1]).slice(0, 16).map(([v]) => v);
}

// ---- assemble ----
const L = []; const put = s => L.push(s);
const bytes = (lab, b) => { if (lab) put(lab + ':'); for (let j = 0; j < b.length; j += 24) put('  .byte ' + b.slice(j, j + 24).map(v => '$' + (v & 255).toString(16).padStart(2, '0')).join(',')); };
function streamAsm(lab, r) {
  // the operands of jumps are written as label+offset
  const b = r.bytes.slice(); const fx = new Map(r.fix.map(([o, t]) => [o, t]));
  put(lab + ':'); let line = [];
  const flush = () => { if (line.length) put('  .byte ' + line.join(',')); line = []; };
  for (let i = 0; i < b.length; i++) {
    if (fx.has(i)) { flush(); put('  .word ' + lab + '+' + fx.get(i)); i++; continue; }
    line.push('$' + b[i].toString(16).padStart(2, '0')); if (line.length >= 24) flush();
  }
  flush();
}
// shared part (every music bank carries it at the same address)
const SH = [];
{
  const S0 = L.length;
  put('; generated by tools/build-music.js — do not edit');
  put('NINST = ' + INST.length);
  for (const f of ['vol', 'arp', 'pit', 'duty']) {
    put('inst_' + f + '_lo: .byte ' + INST.map(i => i[f] < 0 ? '0' : '<' + lab(i[f])).join(','));
    put('inst_' + f + '_hi: .byte ' + INST.map(i => i[f] < 0 ? '0' : '>' + lab(i[f])).join(','));
  }
  put('inst_d: .byte ' + INST.map(i => i.d).join(','));
  put('inst_mode: .byte ' + INST.map(i => i.mode).join(','));
  put('inst_rel: .byte ' + INST.map(i => i.rel).join(','));
  seqList.forEach((s, k) => bytes('mseq' + k, s));
  // period tables (CPU 1.789773 MHz): pulse (2A03 and VRC6) CPU/16f-1, triangle CPU/32f-1, saw CPU/14f-1; 129 notes
  const CPU = 1789773, mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const per = (div, lo, hi) => Array.from({ length: 129 }, (_, m) => Math.max(lo, Math.min(hi, Math.round(CPU / (div * mtof(m)) - 1))));
  [['p', per(16, 8, 4095)], ['t', per(32, 2, 2047)], ['s', per(14, 1, 4095)]].forEach(([k, t]) => {
    bytes('per_' + k + '_lo', t.map(v => v & 255)); bytes('per_' + k + '_hi', t.map(v => v >> 8));
  });
  // out = ceil(instrument level × channel volume / 15), at least 1 when both are on
  bytes('voltab', Array.from({ length: 256 }, (_, i) => { const a = i >> 4, b = i & 15; return a > 0 && b > 0 ? Math.max(1, Math.ceil(a * b / 15)) : 0; }));
  bytes('sawtab', Array.from({ length: 16 }, (_, v) => Math.round(v * 42 / 15)));
  bytes('sintab', Array.from({ length: 64 }, (_, i) => Math.round(Math.sin(i / 64 * 2 * Math.PI) * 64) & 255));
  // effects: per effect its priority and the three streams (pulse A → VRC6 pulse 1, pulse B → VRC6 pulse 2, noise)
  const sfxLab = [];
  SFX.forEach((name, k) => {
    const s = C.sfxs[name]; if (!s) throw new Error('no sfx ' + name);
    const labs = s.ch.map((ev, c) => {
      if (!ev || !ev.length) return null;
      const len = Math.max(...ev.map(e => e[0] + 1));
      const r = encode(ev, len, -1, c === 2 ? 3 : 0, [], 'sfx ' + name);
      const lab = 'sfx_' + name + '_' + c; streamAsm(lab, r); return lab;
    });
    sfxLab.push([s.pri, labs]);
  });
  put('sfx_pri: .byte 0,' + sfxLab.map(s => s[0]).join(','));
  for (let c = 0; c < 3; c++) {
    put('sfx_s' + c + '_lo: .byte 0,' + sfxLab.map(s => s[1][c] ? '<' + s[1][c] : '0').join(','));
    put('sfx_s' + c + '_hi: .byte 0,' + sfxLab.map(s => s[1][c] ? '>' + s[1][c] : '0').join(','));
  }
}
const shared = L.splice(0);
// songs, packed into banks
const BUDGET = +(process.env.MUS_BUDGET || 7800);   // (the shared part grew with the scenes' effects, 2026-12-13: 9000 overflowed the third bank)
const banks = [[]]; const bankSize = [0];
const songAsm = {};
let total = 0;
SONGS.forEach((name, k) => {
  const s = C.songs[name];
  const dtab = dtabOf(s.ch, s.len);
  const parts = []; let size = 16 + 8 * 2 + 1;
  const keep = L.splice(0);
  bytes('song_' + name + '_dt', dtab.concat(Array(16 - dtab.length).fill(0)));
  s.ch.forEach((ev, c) => { const r = encode(ev, s.len, s.loop, c, dtab, name + ' ch' + c); size += r.bytes.length; streamAsm('song_' + name + '_' + c, r); });
  songAsm[name] = L.splice(0); L.push(...keep);
  if (name === 'logo') size += LOCAL_BYTES;   // (its instruments' own sequences go with it)
  total += size;
  if (bankSize[bankSize.length - 1] + size > BUDGET) { banks.push([]); bankSize.push(0); }
  banks[banks.length - 1].push(name); bankSize[bankSize.length - 1] += size;
  console.error('  ' + name + ': ' + size + ' bytes');
});
const MUSB0 = 10;
const out = [];
out.push('; generated by tools/build-music.js — do not edit');
out.push('.macro MUS_SHARED'); out.push(...shared); out.push('.endmacro');
banks.forEach((b, n) => {
  out.push('.macro MUS_SONGS' + n);
  out.push('mus_songs:');
  out.push('song_loop: .byte ' + b.map(nm => C.songs[nm].loop >= 0 ? 1 : 0).join(','));
  out.push('song_dt_lo: .byte ' + b.map(nm => '<song_' + nm + '_dt').join(','));
  out.push('song_dt_hi: .byte ' + b.map(nm => '>song_' + nm + '_dt').join(','));
  out.push('song_ch_lo: .byte ' + b.map(nm => [0, 1, 2, 3, 4, 5, 6, 7].map(c => '<song_' + nm + '_' + c).join(',')).join(','));
  out.push('song_ch_hi: .byte ' + b.map(nm => [0, 1, 2, 3, 4, 5, 6, 7].map(c => '>song_' + nm + '_' + c).join(',')).join(','));
  for (const nm of b) out.push(...songAsm[nm]);
  if (b.includes('logo')) seqListL.forEach((r, k) => { for (let j = 0; j < r.length; j += 24) out.push((j ? '' : 'mseqL' + k + ':') + '  .byte ' + r.slice(j, j + 24).map(v => '$' + (v & 255).toString(16).padStart(2, '0')).join(',')); });
  else seqListL.forEach((r, k) => out.push('mseqL' + k + ' = 0'));
  out.push('.endmacro');
});
out.push('NMUSBANK = ' + banks.length);
out.push('.macro MUS_INDEX');
out.push('mus_bank: .byte 0,' + SONGS.map(nm => MUSB0 + banks.findIndex(b => b.includes(nm))).join(','));
out.push('mus_local: .byte 0,' + SONGS.map(nm => banks.find(b => b.includes(nm)).indexOf(nm)).join(','));
out.push('.endmacro');
fs.writeFileSync(path.join(GEN, 'music.inc'), out.join('\n') + '\n');

// ---- DPCM samples ----
const D = []; D.push('; generated by tools/build-music.js — do not edit'); D.push('.segment "DPCM"');
let dsz = 0;
// only the drums PETTANTAN! plays (0-5): later samples belong to other BITBOX games (IRON ZEPPELIN's 6-7) and would
// not fit the ROM's DPCM area
const FC_SAMPLES = C.SAMPLES.slice(0, 6);
FC_SAMPLES.forEach((s, k) => {
  // the length register counts 16-byte blocks + 1 byte
  let n = s.bits.length; const L16 = Math.ceil((n - 1) / 16); const want = L16 * 16 + 1;
  const b = Array.from(s.bits); while (b.length < want) b.push(0x55);   // pad with a level-neutral pattern
  D.push('.align 64'); bytes('dpcm' + k, b); D.push(...L.splice(0)); dsz += want;
  D.push('DPCM' + k + '_LEN = ' + L16);
  if (s.start !== 64 || s.rate !== 15) throw new Error('sample format');
});
D.push('.segment "FIXED"');
D.push('dpcm_addr: .byte ' + FC_SAMPLES.map((_, k) => '<((dpcm' + k + '-$C000)/64)').join(','));
D.push('dpcm_len: .byte ' + FC_SAMPLES.map((_, k) => 'DPCM' + k + '_LEN').join(','));
fs.writeFileSync(path.join(GEN, 'dpcm.inc'), D.join('\n') + '\n');
console.error('music: songs ' + total + ' bytes in ' + banks.length + ' banks (' + bankSize.join('/') + '), ' + seqList.length + ' sequences, dpcm ' + dsz + ' bytes');
