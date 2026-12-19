// PETTANTAN! (Mega Drive): the music and sound effects, compiled from the browser version's own sources
// (bitbox/games/mochi/music.js through bitbox/js/chip.js's MML compiler), so the ROM plays the same notes, instruments
// and envelopes as the browser's Famicom+VRC6 worklet (bitbox/js/chip-worklet.js), on the Mega Drive's chips:
//   arranged for FM (こあ 2026-12-11「FM音源丸出しな感じでアレンジしていいですよ」): the same notes, the YM2612's own voices
//   (tools/fmvoices.js) with their hardware envelopes:
//   FM 1 = lead (2A03 pulse 1) · FM 2 = accompaniment (pulse 2) · FM 3 = bass (triangle) · FM 4 = VRC6 pulse 2 · FM 5 = saw
//   FM 6   = DAC: the drum kit as 8-bit samples, played by the Z80 (tools/zdriver.js)
//   PSG    = tone 3: VRC6 pulse 1 (mostly the echo), noise: hats and cymbals (music) / SFX noise; tone 1-2 = the SFX pulses
//   node megadrive/mochi/tools/music.js   -> megadrive/mochi/data/music.c, music.h
// Streams (src/snd.c plays them), per channel:
//   $00-$7F note (pitch, or noise period index, or drum sample) with the running attributes, then wait `delay` ticks
//   $80 i instrument · $81 v volume · $82 d s vibrato · $83 g gate · $84 lo hi delay · $85 lo hi wait (no note)
//   $86 end · $87 lo hi jump (byte offset within the song's data) · $88 v voice override (255 = the instrument's own)
// and per song, the arrangement's timed changes (fmvoices.js AUTO; see autoEvents below)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
global.window = global;
require(path.join(ROOT, 'bitbox/js/chip.js'));
require(path.join(ROOT, 'bitbox/games/mochi/music.js'));
const M = window.MochiMusic, C = window.Chip;
// the BITBOX boot jingle (bitbox/js/bootsnd.js, the sound logo under the BITBOX mark as the ROM starts: src/boot.c), song 'logo'
{ const B = require(path.join(ROOT, 'bitbox/js/bootsnd.js')); for (const i of B.insts) if (!M.insts.some(j => j.name === i.name)) M.insts.push(i); M.songs.logo = B.song; }
C.defineBank(M.insts); C.addSongs(M.songs); C.addSfx(M.sfx);
require('./opslice.js')(C, M);   // the opening's song as its four panels' phrases, op1..op4
const ZD = require('./zdriver.js').build();
const FV = require('./fmvoices.js');

// song numbers: data/stages.h MU_*; effects: src/snd.h SFX_* (the order of music.js's sfx)
const SONGS = ['title', 'start', 'st1', 'st2', 'st3', 'shrine', 'palace', 'bonus', 'clear', 'miss', 'over', 'entry', 'allclear', 'logo', 'op1', 'op2', 'op3', 'op4'];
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
  const st0 = () => ({ inst: -1, vol: -1, vib: '', G: -1, D: -1, vo: -1 });
  function evBytes(e, D, s, full) {
    const b = [];
    if (full || e[3] !== s.inst) { b.push(0x80, e[3]); s.inst = e[3]; }
    if (full || e[4] !== s.vol) { b.push(0x81, e[4]); s.vol = e[4]; }
    { const vo = e[10] == null ? 255 : e[10]; if (full || vo !== s.vo) { b.push(0x88, vo); s.vo = vo; } }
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
h += 'typedef struct { const u8 *data; u16 len; s16 loop; u16 ch[10]; u8 t16; const u8 *au; u16 au_lp; } SndSong;\n';   /* ch: offsets, 0xFFFF = silent · t16: ticks per 16th (the hurry tempo) · au: the timed changes (autoEvents) */
h += 'typedef struct { const u8 *data; u16 ch[3]; u8 pri; } SndSfx;\n';
h += 'typedef struct { u8 algfb; u8 op[4][6]; u8 car, lfo; } FmPatch;\n';
c += `const u8 SND_SEQ[${seqBytes.length}] = {${seqBytes.join(',')}};\n`;
c += `const SndInst SND_INST[${INST.length}] = {${INST.map(i => `{${i.vol},${i.arp},${i.pit},${i.duty},${i.d},${i.mode},${i.rel},${i.arpX}}`).join(',')}};\n`;
h += `extern const u8 SND_SEQ[];\nextern const SndInst SND_INST[];\n`;
let total = 0;
const NOISE_DROP = new Set(['dkick', 'dsnare', 'dsnareL', 'drim'].map(n => M.insts.findIndex(i => i.name === n)));
for (const name of SONGS) C.songs[name].ch[3] = C.songs[name].ch[3].filter(e => !NOISE_DROP.has(e[3]));
// melody / accompaniment / counter-voice instruments by section (tools/fmvoices.js SECTIONS)
{ const VNames = Object.keys(FV.V), CH = { P1: 0, P2: 1, V2: 6 };
  for (const name of SONGS) { const sec = FV.SECTIONS[name]; if (!sec) continue; const s = C.songs[name], bar = 16 * (M.songs[name].t16 || 6), lp = Math.max(0, s.loop);
    for (const part in sec) for (const e of s.ch[CH[part]]) { if (FV.voiceOf((M.insts[e[3]] || {}).name || '')[0] === 'chord') { e[10] = 255; continue; }   /* the fast chord arpeggios keep their own voice */
      const k = Math.max(0, Math.floor((e[0] - lp) / (8 * bar))), vn = sec[part][k % sec[part].length]; e[10] = vn ? VNames.indexOf(vn) : 255; } } }
// ---- two more parts on the PSG tones that the effects leave free most of the time (こあ 2026-12-12「情報量が足りなく
// 感じます。効果音を割り込みとかにしてパートを増やしたり」): an effect takes its tone only while it sounds.
//   ch 8 (PSG tone 1): a second voice under the melody — for each melody note, the chord tone a third (else a sixth,
//        a fourth) below it; the chord of each half bar is read from the accompaniment (with its arpeggio intervals)
//        and the bass. ch 9 (PSG tone 2): a 16th-note broken-chord figure up high, in the sections whose
//        accompaniment is not already the fast chord arpeggios (fmvoices.js EXTRA says which songs, the levels).
{ const FX_ = FV.EXTRA || {};
  for (const name of SONGS) { const s = C.songs[name]; s.ch[8] = []; s.ch[9] = []; const cfg = FX_[name]; if (!cfg) continue;
    const t16 = M.songs[name].t16 || 6, bar = 16 * t16, win = 8 * t16, lp = Math.max(0, s.loop), nwin = Math.ceil(s.len / win);
    const ii = n => { const k = M.insts.findIndex(i => i.name === n); if (k < 0) throw new Error('no instrument ' + n); return k; };
    const W = Array.from({ length: nwin }, () => new Array(12).fill(0));
    const add = (ch, w) => { for (const e of s.ch[ch]) { const ins = M.insts[e[3]] || {}, a = Math.floor(e[0] / win); if (a >= nwin) continue;
      for (const d of new Set(ins.arp || [0])) W[a][((e[1] + d) % 12 + 12) % 12] += w * Math.max(1, Math.min(e[2], win)); } };
    add(1, 1); add(2, 2);
    const chord = t => { const p = W[Math.min(nwin - 1, Math.floor(t / win))], mx = Math.max(...p); if (!mx) return null;
      return p.map((v, i) => [v, i]).filter(x => x[0] >= mx * 0.3).sort((a, b) => b[0] - a[0]).slice(0, 4).map(x => x[1]); };
    const sec = t => Math.max(0, Math.floor((t - lp) / (8 * bar)));
    const fast = new Set(); for (const e of s.ch[1]) if (FV.voiceOf((M.insts[e[3]] || {}).name || '')[0] === 'chord') fast.add(sec(e[0]));
    if (cfg.harm) { const hi = ii(cfg.harm[0]);
      const bassAt = t => { let b = null; for (const x of s.ch[2]) { if (x[0] > t) break; if (x[0] + x[2] > t) b = x[1]; } return b; };
      for (const e of s.ch[0]) { const ch = chord(e[0]), b = bassAt(e[0]); let ok = false;
        if (ch) for (const d of [3, 4, 8, 9, 5]) { const h = e[1] - d, iv = b == null ? 0 : ((h - b) % 12 + 12) % 12;
          if (h >= 52 && ch.includes(h % 12) && iv !== 1 && iv !== 6 && iv !== 11) { s.ch[8].push([e[0], h, e[2], hi, cfg.harm[1], e[5], e[6], 0, -1, 0]); ok = true; break; } }
        // a passing note with no chord tone under it: the second voice holds its last note through it
        const pv = s.ch[8][s.ch[8].length - 1];
        if (!ok && pv && pv[0] + pv[2] >= e[0] && e[0] + e[2] - pv[0] <= 255) pv[2] = e[0] + e[2] - pv[0]; } }
    if (cfg.spark) { const si_ = ii(cfg.spark[0]), lo = cfg.spark[2] || 72, FIG = [0, 1, 2, 3, 2, 1];
      for (let t = 0, j = 0; t + t16 <= s.len; t += t16, j++) { if (fast.has(sec(t))) continue; const ch = chord(t); if (!ch) continue;
        const tones = []; for (let p = lo; p < lo + 15; p++) if (ch.includes(p % 12)) tones.push(p);
        if (tones.length < 2) continue; const f = FIG[j % FIG.length] % tones.length;
        s.ch[9].push([t, tones[f], Math.max(2, t16 - 1), si_, cfg.spark[1], 0, 0, 0, -1, 0]); } } } }
// ---- the fast chord arpeggios → arpeggio phrases (fmvoices.js PHRASE; こあ 2026-12-12「美しいアルペジオフレーズに」
// 「フレージングはもっと Donut Dodo レベルに」): phrased like an arcade FM arrangement rather than a chord machine —
//   · voice leading: every chord is voiced inside one register window (20 semitones from L, set by the song's roots),
//     so a chord change moves each finger the least instead of jumping back to the root
//   · figures in bars, not per chord: a 4-bar cycle of 16-step shapes (a roll, a leaping zig-zag, the roll again, a
//     falling cascade) that a chord change re-voices in place, so the line keeps flowing across the changes
//   · accents: beats full, 8ths a step down, the 16ths between two down (FM total level)
//   · an echo: the line again 3 16ths later, an octave up, quiet, on PSG tone 2 (the figure part rests in these bars)
{ const HARP = Object.keys(FV.V).indexOf('harp'), ACC = M.insts.findIndex(i => i.name === 'acc'), PL = M.insts.findIndex(i => i.name === 'vpluck');
  const FIG = [[0, 1, 2, 3, 2, 1, 2, 3, 4, 3, 2, 3, 4, 5, 4, 3], [0, 2, 1, 3, 2, 4, 3, 5, 4, 2, 3, 1, 2, 0, 1, 2],
    [0, 1, 2, 3, 2, 1, 2, 3, 4, 3, 2, 3, 4, 5, 4, 3], [5, 4, 3, 2, 4, 3, 2, 1, 3, 2, 1, 0, 2, 1, 0, 1]];
  for (const name of SONGS) { if (FV.PHRASE[name] == null) continue; const g = Math.pow(10, FV.PHRASE[name] / 20), s = C.songs[name], t16 = M.songs[name].t16 || 6, ev = s.ch[1], out = [], echo = [];
    const ch = ev.filter(e => FV.voiceOf((M.insts[e[3]] || {}).name || '')[0] === 'chord'); if (!ch.length) continue;
    const L = Math.max(60, Math.min(70, Math.round(ch.reduce((a, e) => a + e[1], 0) / ch.length) + 5)), ev_ = (FV.EXTRA[name] || {}).spark;
    ev.forEach((e, i) => { const ins = M.insts[e[3]] || {};
      if (FV.voiceOf(ins.name || '')[0] !== 'chord') { out.push(e); return; }
      const end = Math.min(i + 1 < ev.length ? ev[i + 1][0] : s.len, e[0] + Math.max(e[2], t16)), pcs = new Set((ins.arp || [0]).map(v => (((e[1] + v) % 12) + 12) % 12));
      const tones = []; for (let p = L; p <= L + 20; p++) if (pcs.has(p % 12)) tones.push(p);
      const n = tones.length;
      for (let t = Math.ceil(e[0] / t16) * t16; t < end; t += t16) { const st = Math.round(t / t16), f = FIG[Math.floor(st / 16) % 4][st % 16];
        const k = f < n ? f : Math.max(0, 2 * (n - 1) - f), v = Math.max(1, Math.min(15, Math.round(e[4] * g * (st % 4 === 0 ? 1 : st % 2 === 0 ? 0.85 : 0.72))));
        out.push([t, tones[k], Math.min(t16, end - t), ACC, v, 0, 0, 0, -1, 0, HARP]);
        if (PL >= 0 && t + 3 * t16 < s.len) echo.push([t + 3 * t16, tones[k] + 12, t16, PL, ev_ ? Math.max(1, ev_[1] - 2) : 5, 0, 0, 0, -1, 0]); } });
    s.ch[1] = out;
    // the echo takes PSG tone 2 from the figure part wherever the two meet
    const busy = new Set(echo.map(e => e[0])), keep = s.ch[9].filter(e => !busy.has(e[0]) && !echo.some(x => x[0] < e[0] + e[2] && e[0] < x[0] + x[2]));
    s.ch[9] = keep.concat(echo).sort((a, b) => a[0] - b[0]); } }
// the songs that sit behind the drum samples, in the last 32 KB bank's free tail (src/link.ld .zbank): the ROM in front
// of the bank is full (the opening's own song came in, こあ2 2026-12-19). The 68000 reads them there as anywhere else
const TAIL = new Set(['op1', 'op2', 'op3', 'op4']), ZTAIL = '__attribute__((section(".ztail"), aligned(2)))';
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
  c += `static const u8 SONG_${si}[${bytes.length}]${TAIL.has(name) ? ' ' + ZTAIL : ''} = {${bytes.join(',')}};\n`;
});
// ---- the arrangement's motion over time (fmvoices.js AUTO / autoSection): per song a list of timed changes,
// 4 bytes each: tick (big-endian), FM channel << 4 | op, value; ends with tick 0xFFFF. Each section starts with every
// channel's full state, so the loop comes back to the same sound.
function autoEvents(name) {
  const I = FV.AUTO[name]; if (!I) return null;
  const s = C.songs[name], t16 = M.songs[name].t16 || 6, bar = 16 * t16, lp = Math.max(0, s.loop), secT = 8 * bar, ev = [];
  const sec = FV.SECTIONS[name] || {};
  const put = (t, ch, op, v) => ev.push([t, ch, op, v & 255]);
  const emit = (T, S, k) => {
    const voice = {}; for (const part in sec) voice[part] = sec[part][k % sec[part].length];
    const A = FV.autoSection(I[k % I.length], voice);
    put(T, 7, 0, A.lfo);
    A.ch.forEach((c, ch) => {
      const w = c.wah, r = w || c.ramp || [0, 0], span = w ? Math.min(S, w[2] * bar) : S;
      const rate = r[0] === r[1] ? 1 : Math.max(1, Math.min(255, Math.floor(span / Math.abs(r[0] - r[1]))));
      put(T, ch, 0, r[0]); put(T, ch, 1, rate); put(T, ch, 2, r[1]);
      put(T, ch, 3, c.fb || 0); put(T, ch, 5, c.sens == null ? 255 : c.sens); put(T, ch, 6, c.ssg || 0); put(T, ch, 7, c.vd || 0);
      put(T, ch, 8, c.ard || 0); put(T, ch, 9, c.drd || 0);
      const pan = Array.isArray(c.pan) ? c.pan : [c.pan || 0];
      for (let b = 0; b * bar < S; b++) {
        const t = T + b * bar;
        if (b === 0 || pan.length > 1) put(t, ch, 4, pan[b % pan.length]);
        if (w && b && b % w[2] === 0) { put(t, ch, 0, w[0]); put(t, ch, 2, w[1]); }
      }
    });
  };
  if (lp > 0) emit(0, lp, 0);
  for (let T = lp, k = 0; T < s.len; T += secT, k++) emit(T, Math.min(secT, s.len - T), k);
  ev.sort((a, b) => a[0] - b[0]);   // stable: a tick's changes keep their order
  const bytes = []; for (const [t, ch, op, v] of ev) bytes.push(t >> 8, t & 255, (ch << 4) | op, v);
  bytes.push(255, 255, 0, 0);
  const lpi = s.loop < 0 ? 0 : ev.findIndex(e => e[0] >= s.loop);
  return { bytes, lp: lpi < 0 ? 0 : lpi };
}
const AUTOS = SONGS.map(n => process.env.NOAUTO ? null : autoEvents(n));
AUTOS.forEach((a, si) => { if (a) { c += `static const u8 AUTO_${si}[${a.bytes.length}]${TAIL.has(SONGS[si]) ? ' ' + ZTAIL : ''} = {${a.bytes.join(',')}};\n`; total += a.bytes.length; } });
c += `const SndSong SND_SONG[${SONGS.length}] = {${SONGS.map((n, si) => { const s = C.songs[n]; const offs = []; let base = 0;
  s.ch.forEach((ev, k) => { if (!ev.length) offs.push(0xFFFF); else { offs.push(base); base += encode(ev, s.len, s.loop, '').bytes.length; } });
  return `{SONG_${si},${s.len},${s.loop},{${offs.join(',')}},${M.songs[n].t16 || 6},${AUTOS[si] ? 'AUTO_' + si : '0'},${AUTOS[si] ? AUTOS[si].lp : 0}}`; }).join(',')}};\n`;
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
for (const t of [FNUM, PSGP]) if (Math.max(...t) > 65535) throw new Error('table overflow');
c += `const u16 SND_FNUM[192] = {${FNUM.join(',')}};\nconst u16 SND_PSGP[192] = {${PSGP.join(',')}};\n`;
h += 'extern const u16 SND_FNUM[192], SND_PSGP[192];\n';
// NES noise periods (CPU cycles) → PSG noise from tone 3: shift rate 3579545 / (32 N) vs 1789773 / period
const NOISE_P = [4, 8, 16, 32, 64, 96, 128, 160, 202, 254, 380, 508, 762, 1016, 2034, 4068];
c += `const u16 SND_NOISE[16] = {${NOISE_P.map(p => Math.max(1, Math.min(1023, Math.round(p * 3579545 / (32 * 1789773))))).join(',')}};\n`;
h += 'extern const u16 SND_NOISE[16];\n';
// volume (0..15, linear amplitude as the Famicom) → FM total-level steps (0.75 dB) and PSG attenuation (2 dB)
const PSG_ATT = 0;   // the PSG noise measured ~4× louder than the browser's, relative to the rest (2 dB steps)
const db = v => v > 0 ? -20 * Math.log10(v / 15) : 200;
c += `const u8 SND_TLV[16] = {${Array.from({ length: 16 }, (_, v) => Math.min(127, Math.round(db(v) / 0.75))).join(',')}};\n`;
c += `const u8 SND_PSGV[16] = {${Array.from({ length: 16 }, (_, v) => Math.min(15, Math.round(db(v) / 2) + (v ? PSG_ATT : 0))).join(',')}};\n`;
c += `const u8 SND_PSGT[16] = {${Array.from({ length: 16 }, (_, v) => Math.min(15, Math.round(db(v) / 2))).join(',')}};\n`;
h += 'extern const u8 SND_TLV[16], SND_PSGV[16], SND_PSGT[16];\n';
// sine for vibrato: sin(2πi/256) × 127
c += `const s8 SND_SIN[256] = {${Array.from({ length: 256 }, (_, i) => Math.round(Math.sin(2 * Math.PI * i / 256) * 127)).join(',')}};\n`;
h += 'extern const s8 SND_SIN[256];\n';
// vibrato offsets for the depths the songs use (0..3): trunc(sin × d / 127), the driver's divs.w without the divide
c += `const s8 SND_VIB[4][256] = {${[0, 1, 2, 3].map(d => '{' + Array.from({ length: 256 }, (_, i) => Math.trunc(Math.round(Math.sin(2 * Math.PI * i / 256) * 127) * d / 127)).join(',') + '}').join(',')}};\n`;
h += 'extern const s8 SND_VIB[4][256];\n';

// ---- FM voices: SND_PATCH (registers) and SND_IPATCH (browser instrument -> voice, level) ----
const VN = Object.keys(FV.V);
const regs = v => { const out = [(v.fb << 3) | v.alg]; v.ops.forEach((o, k) => { const [dt, mul, tl, ar, d1r, d2r, d1l, rr, rs] = o; out.push((dt << 4) | mul, tl, (rs << 6) | ar, ((v.am || []).includes(k) ? 0x80 : 0) | d1r, d2r, (d1l << 4) | rr); }); let m = 0; for (const k of FV.CARRIERS[v.alg]) m |= 1 << k; out.push(m, (v.pan || 0) | ((v.ams || 0) << 4) | (v.pms || 0)); return out; };
c += `const FmPatch SND_PATCH[${VN.length}] = {${VN.map(n => `{${regs(FV.V[n]).join(',')}}`).join(',\n')}};\n`;
c += `const s8 SND_IPATCH[${M.insts.length}][2] = {${M.insts.map(i => { const [vn, lv] = FV.voiceOf(i.name); return `{${VN.indexOf(vn)},${lv}}`; }).join(',')}};\n`;
c += `const s8 SND_VLV[${VN.length}] = {${VN.map(n => FV.VLV[n] || 0).join(',')}};\n`;
h += `extern const FmPatch SND_PATCH[${VN.length}];\nextern const s8 SND_IPATCH[][2];\nextern const s8 SND_VLV[];\n`;

// ---- the Z80 program, its triangle table and the drum samples ----
c += `const u8 SND_Z80[${ZD.bytes.length}] = {${[...ZD.bytes].join(',')}};\n`;
h += `#define Z80_VARS 0x${ZD.VARS.toString(16)}\n#define Z80_QPAGE 0x${ZD.QPAGE.toString(16)}\nextern const u8 SND_Z80[${ZD.bytes.length}];\n`;
// the 2A03 mixer: triangle step t adds t/8227, a DPCM level d adds d/22638 (same nonlinear stage): in DAC units the
// triangle step is worth 22638/8227 ≈ 2.75 DPCM levels. The DAC: 1 DPCM level = KD units around 0x80.
const KD = 0.9, KT = KD * 22638 / 8227, DK = 96;   /* headroom (こあ「全体の音量が少し大きいのか音割れ」) */   /* the drums' peak on the DAC (of ±127) */
void KT;   /* the bass is on FM now: the Z80 has no triangle path */
// the drum kit as 8-bit PCM at the Z80's rate: the browser kit's pieces (bitbox/js/chip.js SAMPLES: kick, snare, low tom,
// high tom, taiko, clap), rebuilt punchier for the Mega Drive arrangement (driven a little less since こあ「ちょっと重すぎる」) — driven through a soft clip, a click on the
// kick, a ringing body and a gated-room tail on the snare and clap — and played near the DAC's full scale
let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
const sweep = (t, f1, f0, k) => 2 * Math.PI * (f0 * t + (f1 - f0) * (1 - Math.exp(-t * k)) / k);   // phase of f0 + (f1-f0)e^-kt
const clip = (x, d) => Math.tanh(x * d) / Math.tanh(d);
let hp = 0, hpx = 0; const hpf = x => { hp = 0.75 * (hp + x - hpx); hpx = x; return hp; };    // brightens the noise
const KIT = [
  [0.26, t => clip(Math.sin(sweep(t, 210, 46, 30)) * Math.exp(-t * 9) + (t < 0.003 ? (rnd() * 2 - 1) * 0.6 : 0), 1.6), 1],
  [0.30, t => { const body = (Math.sin(2 * Math.PI * 186 * t) * 0.55 + Math.sin(2 * Math.PI * 332 * t) * 0.25) * Math.exp(-t * 26);
    const n = hpf(rnd() * 2 - 1); return clip(body + n * (0.9 * Math.exp(-t * 20) + 0.22 * Math.exp(-t * 6) * (t < 0.2 ? 1 : 0)), 1.5); }, 777],
  [0.30, t => clip(Math.sin(sweep(t, 160, 88, 18)) * Math.exp(-t * 9) + (t < 0.002 ? 0.5 : 0), 1.8)],
  [0.24, t => clip(Math.sin(sweep(t, 240, 146, 18)) * Math.exp(-t * 10) + (t < 0.002 ? 0.5 : 0), 1.8)],
  [0.44, t => clip(Math.sin(sweep(t, 120, 58, 12)) * Math.exp(-t * 6) + (t < 0.005 ? (rnd() * 2 - 1) * 0.5 : 0), 2.0)],
  [0.24, t => { const b = (t < 0.008 || (t > 0.012 && t < 0.02) || (t > 0.024 && t < 0.032) || t > 0.036) ? 1 : 0.15;
    return clip(hpf(rnd() * 2 - 1) * b * (Math.exp(-t * 26) + 0.18 * Math.exp(-t * 7)), 1.6); }, 99],
];
const SMP = [], SOFF = [];
for (const [secs, fn, sd] of KIT) {
  if (sd) seed = sd; hp = hpx = 0;
  const n = Math.round(secs * ZD.RATE), out = [];
  for (let i = 0; i < n; i++) { const t = i / ZD.RATE, fade = Math.min(1, (n - i) / (ZD.RATE * 0.01)); out.push(fn(t) * fade * DK); }
  SOFF.push([SMP.length, out.length]); for (const v of out) SMP.push(Math.max(-127, Math.min(127, Math.round(v))) & 255);
}
if (SMP.length > 32768) throw new Error('drum samples > 32 KB');
c += `const u8 SND_DRUMS[${SMP.length}] __attribute__((section(".zbank"), aligned(32768))) = {${SMP.join(',')}};\n`;
c += `const u16 SND_DRUM_OFF[${SOFF.length}][2] = {${SOFF.map(o => `{${o[0]},${o[1]}}`).join(',')}};\n`;
h += 'extern const u8 SND_DRUMS[];\nextern const u16 SND_DRUM_OFF[][2];\n';
h += '#endif\n';
// (neogeo/mochi/tools/ngmusic.js requires this file for the same songs, arranged for the YM2610: it writes nothing then)
module.exports = { M, C, SONGS, SFX, INST, seqBytes, encode, AUTOS, FV, VN, regs, KIT, NOISE_P };
if (require.main === module) {
fs.writeFileSync(path.join(__dirname, '../data/music.c'), c); fs.writeFileSync(path.join(__dirname, '../data/music.h'), h);
console.log('songs', total, 'bytes; sequences', seqBytes.length, '; drums', SMP.length, 'bytes at', ZD.RATE.toFixed(0), 'Hz; voices', VN.join(','));
}
