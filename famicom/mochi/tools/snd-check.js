// PETTANTAN! (Famicom) — listen to and check the ROM's sound against the browser version.
//   node tools/snd-check.js render <log> <out.wav>        the ROM's sound: a register log from FCEUX (shots.lua "L file")
//                                                         played through the browser's own chip synth (chip-worklet.js)
//   node tools/snd-check.js ref <song> <out.wav> [secs]    the browser version of a song, for comparison
//   node tools/snd-check.js cmp <log> <song> [frames]      frame by frame: every channel's level, duty and period, ROM vs
//                                                         the browser's sequencer (they must agree; the period within 1 %)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
global.window = global;
require(path.join(ROOT, 'bitbox/js/chip.js'));
require(path.join(ROOT, 'bitbox/games/mochi/music.js'));
const M = window.MochiMusic, Chip = window.Chip;
Chip.defineBank(M.insts); Chip.addSongs(M.songs); Chip.addSfx(M.sfx);
// the worklet, outside a browser
let Proc = null;
global.sampleRate = 44100;
global.AudioWorkletProcessor = class { constructor() { this.port = { postMessage() {}, onmessage: null }; } };
global.registerProcessor = (n, c) => { Proc = c; };
require(path.join(ROOT, 'bitbox/js/chip-worklet.js'));
const CPU = 1789773, SR = 44100;
const NOISE_P = [4, 8, 16, 32, 64, 96, 128, 160, 202, 254, 380, 508, 762, 1016, 2034, 4068];

function wav(file, data) {
  const n = data.length, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(data[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, b);
}
function newChip() {
  const c = new Proc();
  c.msg({ type: 'insts', insts: Chip.bank.list, samples: Chip.SAMPLES });
  return c;
}
// the output stage of the worklet, sample by sample
function outStage(c, x) { const hy = c.hpA * (c.hpY + x - c.hpX); c.hpX = x; c.hpY = hy; c.lp += c.lpA * (hy - c.lp); return c.lp * 1.5; }

// ---- the ROM: register log → per-frame states ----
function readLog(file) {
  const frames = [];
  const R = {};
  let dmcStart = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = /^(\d+) ([0-9A-F]{4}) ([0-9A-F]{2})/.exec(line); if (!m) continue;
    const f = +m[1], a = parseInt(m[2], 16), v = parseInt(m[3], 16);
    while (frames.length <= f) frames.push(null);
    if (!frames[f]) frames[f] = [];
    frames[f].push([a, v]);
  }
  // DPCM sample addresses → index (labels of the build)
  const lab = {}; for (const l of fs.readFileSync(path.join(__dirname, '../build/labels.txt'), 'utf8').split('\n')) { const m = /^al ([0-9A-F]+) \.(dpcm\d)$/.exec(l); if (m) lab[((parseInt(m[1], 16) - 0xC000) >> 6) & 255] = +m[2].slice(4); }
  const st = []; const reg = new Map();
  for (let f = 0; f < frames.length; f++) {
    let dmc = -1;
    for (const [a, v] of frames[f] || []) { reg.set(a, v); if (a === 0x4015 && (v & 0x10)) dmc = lab[reg.get(0x4012)]; if (a === 0x4015 && !(v & 0x10)) dmc = dmc >= 0 ? dmc : -2; }
    const g = a => reg.get(a) || 0;
    const s = {
      P1: { vol: g(0x4000) & 15, duty: g(0x4000) >> 6, per: g(0x4002) | ((g(0x4003) & 7) << 8) },
      P2: { vol: g(0x4004) & 15, duty: g(0x4004) >> 6, per: g(0x4006) | ((g(0x4007) & 7) << 8) },
      T: { vol: (g(0x4008) & 0x7F) ? 1 : 0, per: g(0x400A) | ((g(0x400B) & 7) << 8) },
      N: { vol: g(0x400C) & 15, per: g(0x400E) & 15, mode: g(0x400E) >> 7 },
      V1: { vol: (g(0x9001) & 0x80) ? g(0x9000) & 15 : 0, duty: (g(0x9000) >> 4) & 7, per: g(0x9002) | ((g(0x9001) & 15) << 8) },
      V2: { vol: (g(0xA001) & 0x80) ? g(0xA000) & 15 : 0, duty: (g(0xA000) >> 4) & 7, per: g(0xA002) | ((g(0xA001) & 15) << 8) },
      S: { vol: (g(0xB001) & 0x80) ? g(0xB000) & 63 : 0, per: g(0xB002) | ((g(0xB001) & 15) << 8) },
      dmc,
    };
    st.push(s);
  }
  return st;
}
function renderLog(file, out) {
  const st = readLog(file), c = newChip(), v = c.mus, data = [];
  const spf = SR / 60; let acc = 0;
  for (const s of st) {
    const pul = (vo, x, div) => { vo.outVol = x.vol; vo.duty = x.duty || 0; vo.freq = x.per ? CPU / (div * (x.per + 1)) : 0; };
    pul(v[0], s.P1, 16); pul(v[1], s.P2, 16);
    v[2].outVol = s.T.vol; v[2].freq = CPU / (32 * (s.T.per + 1));
    v[3].outVol = s.N.vol; v[3].nper = NOISE_P[s.N.per]; v[3].shortMode = !!s.N.mode;
    if (s.dmc >= 0) { const smp = Chip.SAMPLES[s.dmc]; v[4].dmc = smp; v[4].dpos = 0; v[4].dacc = 0; v[4].dlevel = 64; v[4].drate = CPU / 54; }
    else if (s.dmc === -2) v[4].dmc = null;
    pul(v[5], s.V1, 16); pul(v[6], s.V2, 16);
    v[7].outVol = s.S.vol * 15 / 42; v[7].freq = s.S.per ? CPU / (14 * (s.S.per + 1)) : 0;
    acc += spf; const n = Math.floor(acc); acc -= n;
    for (let i = 0; i < n; i++) data.push(outStage(c, c.mix(v) * 0.9));
  }
  wav(out, data); console.log(out + ': ' + (data.length / SR).toFixed(1) + ' s');
}
// ---- the browser: a song through the worklet ----
function refStates(song, frames) {
  const c = newChip(); c.msg({ type: 'play', song: Chip.songs[song], tempo: 1 });
  const out = [];
  for (let f = 0; f < frames; f++) {
    c.stepMusic();
    const v = c.mus, per = (vo, div) => vo.freq ? Math.round(CPU / (div * vo.freq) - 1) : 0;
    out.push({
      P1: { vol: v[0].outVol, duty: v[0].duty & 3, per: per(v[0], 16) }, P2: { vol: v[1].outVol, duty: v[1].duty & 3, per: per(v[1], 16) },
      T: { vol: v[2].outVol > 0 ? 1 : 0, per: per(v[2], 32) }, N: { vol: v[3].outVol, per: NOISE_P.indexOf(v[3].nper), mode: v[3].shortMode ? 1 : 0 },
      V1: { vol: v[5].outVol, duty: v[5].duty & 7, per: per(v[5], 16) }, V2: { vol: v[6].outVol, duty: v[6].duty & 7, per: per(v[6], 16) },
      S: { vol: Math.round(v[7].outVol * 42 / 15), per: per(v[7], 14) },
      playing: c.playing,
    });
  }
  return out;
}
function renderRef(song, out, secs) {
  const c = newChip(); c.msg({ type: 'play', song: Chip.songs[song], tempo: 1 });
  const L = new Float32Array(SR * secs), o = [L];
  for (let i = 0; i < L.length; i += 128) { const a = new Float32Array(128); c.process([], [[a]]); L.set(a.subarray(0, Math.min(128, L.length - i)), i); }
  wav(out, L); console.log(out);
}
function compare(file, song, frames) {
  const rom = readLog(file);
  // the song starts on the first frame the ROM's P1/P2/T/V1/S makes a sound after the request
  let f0 = rom.findIndex(s => s.P1.vol || s.P2.vol || s.T.vol || s.V1.vol || s.V2.vol || s.S.vol || s.N.vol);
  const ref = refStates(song, frames || 600);
  const r0 = ref.findIndex(s => s.P1.vol || s.P2.vol || s.T.vol || s.V1.vol || s.V2.vol || s.S.vol || s.N.vol);
  f0 -= r0;
  let bad = 0, shown = 0; const per = {};
  for (let i = 0; i < ref.length && f0 + i < rom.length; i++) {
    const a = rom[f0 + i], b = ref[i];
    for (const ch of ['P1', 'P2', 'T', 'N', 'V1', 'V2', 'S']) {
      const x = a[ch], y = b[ch];
      let ok = x.vol === y.vol;
      if (ok && y.vol > 0) {
        if (ch === 'N') ok = x.per === y.per && x.mode === y.mode;
        else ok = Math.abs(x.per - y.per) <= Math.max(1, y.per * 0.004) && (x.duty == null || x.duty === y.duty);
      }
      if (!ok) { bad++; per[ch] = (per[ch] || 0) + 1; if (shown++ < 25) console.log('frame ' + i + ' ' + ch + ' rom ' + JSON.stringify(x) + ' ref ' + JSON.stringify(y)); }
    }
  }
  console.log(song + ': ' + bad + ' mismatches over ' + ref.length + ' frames ' + JSON.stringify(per) + ' (rom starts at frame ' + f0 + ')');
}
// effects: the worklet's three effect voices → VRC6 pulse 1, VRC6 pulse 2, noise
function compareSfx(file, name, frames) {
  const rom = readLog(file);
  const c = newChip(); c.msg({ type: 'sfx', sfx: Chip.sfxs[name], pri: Chip.sfxs[name].pri });
  const ref = [];
  const per = (vo, div) => vo.freq ? Math.round(CPU / (div * vo.freq) - 1) : 0;
  const VD = [1, 3, 7, 3];
  for (let f = 0; f < frames; f++) {
    c.stepSfx(); const v = c.sfx;
    ref.push({ V1: { vol: v[0].outVol, duty: VD[v[0].duty & 3], per: per(v[0], 16) }, V2: { vol: v[1].outVol, duty: VD[v[1].duty & 3], per: per(v[1], 16) }, N: { vol: v[2].outVol, per: NOISE_P.indexOf(v[2].nper), mode: v[2].shortMode ? 1 : 0 } });
  }
  const on = s => s.V1.vol || s.V2.vol || s.N.vol;
  const f0 = rom.findIndex(on) - ref.findIndex(on);
  let bad = 0;
  for (let i = 0; i < frames && f0 + i < rom.length; i++) for (const ch of ['V1', 'V2', 'N']) {
    const x = rom[f0 + i][ch], y = ref[i][ch];
    let ok = x.vol === y.vol;
    if (ok && y.vol > 0) ok = ch === 'N' ? x.per === y.per && x.mode === y.mode : Math.abs(x.per - y.per) <= Math.max(1, y.per * 0.004) && x.duty === y.duty;
    if (!ok) { if (bad++ < 6) console.log('  frame ' + i + ' ' + ch + ' rom ' + JSON.stringify(x) + ' ref ' + JSON.stringify(y)); }
  }
  console.log('sfx ' + name + ': ' + bad + ' mismatches');
}
const [cmd, a1, a2, a3] = process.argv.slice(2);
if (cmd === 'cmpsfx') compareSfx(a1, a2, +(a3 || 60));
if (cmd === 'render') renderLog(a1, a2);
else if (cmd === 'ref') renderRef(a1, a2, +(a3 || 20));
else if (cmd === 'cmp') compare(a1, a2, +(a3 || 600));
