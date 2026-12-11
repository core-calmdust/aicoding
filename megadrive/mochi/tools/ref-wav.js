// PETTANTAN! (Mega Drive): render a song the way the browser plays it (bitbox/js/chip-worklet.js run in Node), as a WAV
// to compare with the ROM's sound.   node megadrive/mochi/tools/ref-wav.js <song> <seconds> out.wav [solo-channel 0-7]
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
global.window = global;
require(path.join(ROOT, 'bitbox/js/chip.js'));
require(path.join(ROOT, 'bitbox/games/mochi/music.js'));
const M = window.MochiMusic, C = window.Chip; C.defineBank(M.insts); C.addSongs(M.songs); C.addSfx(M.sfx);
const SR = 48000;
global.sampleRate = SR;
global.AudioWorkletProcessor = class { constructor() { this.port = { postMessage() {}, onmessage: null }; } };
let Proc = null; global.registerProcessor = (n, c) => { Proc = c; };
require(path.join(ROOT, 'bitbox/js/chip-worklet.js'));
const [name, secs, out, solo] = process.argv.slice(2);
const p = new Proc();
p.msg({ type: 'insts', insts: M.insts, samples: C.SAMPLES });
const song = JSON.parse(JSON.stringify(C.songs[name]));
if (solo != null) song.ch = song.ch.map((c, i) => i === +solo ? c : []);
p.msg({ type: 'play', song, tempo: 1 });
const N = Math.round(SR * +secs), buf = Buffer.alloc(44 + N * 2);
const L = new Float32Array(128), R = new Float32Array(128);
for (let i = 0; i < N; i += 128) {
  p.process([], [[L, R]]);
  for (let k = 0; k < 128 && i + k < N; k++) buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[k] * 32767))), 44 + (i + k) * 2);
}
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 2, 40);
fs.writeFileSync(out, buf);
