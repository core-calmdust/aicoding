// GHOST TRAIN (NEOGEO): the songs and effects compiled from the browser version's own sources (bitbox/games/ghost/
// music.js through bitbox/js/chip.js's MML compiler), with the FM arrangement of the PETTANTAN! Mega Drive version
// (megadrive/mochi/tools/music.js, of which this is a copy for the ghost's songs): tools/gtvoices.js says which FM voice
// plays each browser instrument. tools/ngmusic.js puts it on the YM2610. Below, the Mega Drive's notes as they were:
// (the Mega Drive's: the browser's music.js through chip.js's MML compiler), so the ROM plays the same notes, instruments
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
require(path.join(ROOT, 'bitbox/games/ghost/music.js'));
const M = window.GhostMusic, C = window.Chip;
// the BITBOX boot jingle (bitbox/js/bootsnd.js, the sound logo under the BITBOX mark as the ROM starts: src/boot.c), song 'logo'
{ const B = require(path.join(ROOT, 'bitbox/js/bootsnd.js')); for (const i of B.insts) if (!M.insts.some(j => j.name === i.name)) M.insts.push(i); M.songs.logo = B.song; }
C.defineBank(M.insts); C.addSongs(M.songs); C.addSfx(M.sfx);
const FV = require('./gtvoices.js');

// song numbers: data/stages.h MU_*; effects: src/snd.h SFX_* (the order of music.js's sfx)
const SONGS = ['title', 'story', 'start', 'st1', 'st2', 'st3', 'st4', 'st5', 'boss', 'clear', 'miss', 'over', 'entry', 'ending', 'logo', 'again', 'fin'];   // src/snd.h SONG_*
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
  for (const e of ev) if (e[9] || e[8] >= 0) throw new Error(label + ': slur / duty override are not supported');
  const port = ev.some(e => e[7]);   // portamento ($89 speed): the ghost's theremin and organ glides (z80/snd.c)
  const out = [], pos = [];
  const st0 = () => ({ inst: -1, vol: -1, vib: '', G: -1, D: -1, vo: -1, sl: 0 });
  function evBytes(e, D, s, full) {
    const b = [];
    if (full || e[3] !== s.inst) { b.push(0x80, e[3]); s.inst = e[3]; }
    if (full || e[4] !== s.vol) { b.push(0x81, e[4]); s.vol = e[4]; }
    { const vo = e[10] == null ? 255 : e[10]; if (full || vo !== s.vo) { b.push(0x88, vo); s.vo = vo; } }
    const vib = e[5] + ',' + e[6]; if (full || vib !== s.vib) { b.push(0x82, e[5], e[6]); s.vib = vib; }
    { const sl = e[7] || 0; if ((full && port) || sl !== s.sl) { if (sl > 255) throw new Error(label + ': slide > 255'); b.push(0x89, sl); s.sl = sl; } }
    // a gate past 255 ticks (the waltz's long pads): held (0: the driver never releases it) when it lasts to the next
    // note anyway, else cut at 255
    const G = e[2] > 255 ? (e[2] >= D ? 0 : 255) : e[2];
    if (full || G !== s.G) { b.push(0x83, G); s.G = G; }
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
  for (const name of SONGS) { const s = C.songs[name]; s.ch[8] = s.ch[8] || []; s.ch[9] = s.ch[9] || [];   /* (the ghost's songs bring their own)*/ const cfg = FX_[name]; if (!cfg) continue;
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
module.exports = { M, C, SONGS, SFX, INST, seqBytes, encode, AUTOS, FV, VN: Object.keys(FV.V), regs: v => { const out = [(v.fb << 3) | v.alg]; v.ops.forEach((o, k) => { const [dt, mul, tl, ar, d1r, d2r, d1l, rr, rs] = o; out.push((dt << 4) | mul, tl, (rs << 6) | ar, ((v.am || []).includes(k) ? 0x80 : 0) | d1r, d2r, (d1l << 4) | rr); }); let m = 0; for (const k of FV.CARRIERS[v.alg]) m |= 1 << k; out.push(m, (v.pan || 0) | ((v.ams || 0) << 4) | (v.pms || 0)); return out; } };
